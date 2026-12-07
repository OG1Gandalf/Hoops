import "server-only";

import { createServiceSupabase } from "@/lib/supabase/server";
import { getEmailConfig } from "./config";
import { createDisabledEmailService, createResendEmailService } from "./resend-service";
import { renderEmailTemplate } from "./render";
import type { EmailType } from "./types";

const BACKOFF_MINUTES = [1, 5, 30, 120, 120];

type OutboxRow = {
  id: string;
  workspace_id: string | null;
  type: EmailType;
  to_email: string;
  to_user_id: string | null;
  payload: Record<string, unknown>;
  idempotency_key: string;
  attempts: number;
};

export async function processEmailOutbox(limit = 40): Promise<{ processed: number; sent: number; skipped: number; failed: number }> {
  const config = getEmailConfig();
  const service =
    config.enabled && config.apiKey && config.from
      ? createResendEmailService(config.apiKey, config.from)
      : createDisabledEmailService();

  const supabase = createServiceSupabase();
  const now = new Date().toISOString();

  const { data: claimed, error } = await supabase
    .from("email_outbox")
    .update({ status: "sending" })
    .eq("status", "pending")
    .lte("send_after", now)
    .order("created_at", { ascending: true })
    .limit(limit)
    .select("id, workspace_id, type, to_email, to_user_id, payload, idempotency_key, attempts");

  // PostgREST can't FOR UPDATE SKIP LOCKED; claim via optimistic update of pending rows
  // fetched first when the update+select pattern isn't supported — fallback select then update.
  let rows: OutboxRow[] = (claimed as OutboxRow[] | null) ?? [];

  if (error || rows.length === 0) {
    const { data: pending } = await supabase
      .from("email_outbox")
      .select("id, workspace_id, type, to_email, to_user_id, payload, idempotency_key, attempts")
      .eq("status", "pending")
      .lte("send_after", now)
      .order("created_at", { ascending: true })
      .limit(limit);

    rows = [];
    for (const row of (pending as OutboxRow[] | null) ?? []) {
      const { data: locked } = await supabase
        .from("email_outbox")
        .update({ status: "sending" })
        .eq("id", row.id)
        .eq("status", "pending")
        .select("id, workspace_id, type, to_email, to_user_id, payload, idempotency_key, attempts")
        .maybeSingle();
      if (locked) rows.push(locked as OutboxRow);
    }
  }

  // Merge task_assigned digests per recipient
  const digests = new Map<string, OutboxRow[]>();
  const singles: OutboxRow[] = [];

  for (const row of rows) {
    if (row.type === "task_assigned") {
      const list = digests.get(row.to_email) ?? [];
      list.push(row);
      digests.set(row.to_email, list);
    } else {
      singles.push(row);
    }
  }

  let sent = 0;
  let skipped = 0;
  let failed = 0;
  let processed = 0;

  for (const [email, group] of digests) {
    if (group.length === 1) {
      singles.push(group[0]!);
      continue;
    }

    processed += group.length;
    if (!config.enabled) {
      await markMany(supabase, group.map((g) => g.id), {
        status: "skipped",
        last_error: "disabled",
      });
      skipped += group.length;
      continue;
    }

    const assignerName = String(group[0]?.payload?.assignerName ?? "A teammate");
    const tasks = group.map((g) => ({
      taskKey: String(g.payload.taskKey ?? "TASK"),
      title: String(g.payload.title ?? "Untitled"),
      projectName: String(g.payload.projectName ?? ""),
      dueLabel: g.payload.dueDate ? String(g.payload.dueDate) : null,
      taskUrl: `${config.siteUrl}/home?task=${encodeURIComponent(String(g.payload.taskKey ?? ""))}`,
    }));

    const rendered = await renderEmailTemplate(
      "task_assigned_digest",
      { assignerName, tasks },
      config.siteUrl,
    );

    const digestKey = `digest:${email}:${group.map((g) => g.id).sort().join(",")}`;
    const result = await service.send({
      to: email,
      subject: rendered.subject,
      html: rendered.html,
      text: rendered.text,
      idempotencyKey: digestKey,
      replyTo: config.replyTo,
      tags: [{ name: "type", value: "task_assigned_digest" }],
    });

    if (result.ok) {
      await markMany(supabase, group.map((g) => g.id), {
        status: "sent",
        provider_message_id: result.messageId,
        sent_at: new Date().toISOString(),
        last_error: null,
      });
      sent += group.length;
    } else {
      await failMany(supabase, group, result);
      if (result.retryable) failed += group.length;
      else skipped += group.length;
    }
  }

  for (const row of singles) {
    processed += 1;
    if (!config.enabled) {
      await supabase
        .from("email_outbox")
        .update({ status: "skipped", last_error: "disabled", attempts: row.attempts + 1 })
        .eq("id", row.id);
      skipped += 1;
      continue;
    }

    const rendered = await renderEmailTemplate(row.type, row.payload ?? {}, config.siteUrl);
    const result = await service.send({
      to: row.to_email,
      subject: rendered.subject,
      html: rendered.html,
      text: rendered.text,
      idempotencyKey: row.idempotency_key,
      replyTo: config.replyTo,
      tags: [{ name: "type", value: row.type }],
    });

    if (result.ok) {
      await supabase
        .from("email_outbox")
        .update({
          status: "sent",
          provider_message_id: result.messageId,
          sent_at: new Date().toISOString(),
          attempts: row.attempts + 1,
          last_error: null,
        })
        .eq("id", row.id);

      if (row.type === "welcome" && row.to_user_id) {
        await supabase
          .from("profiles")
          .update({ welcome_email_sent_at: new Date().toISOString() })
          .eq("id", row.to_user_id)
          .is("welcome_email_sent_at", null);
      }
      sent += 1;
    } else {
      await failOne(supabase, row, result);
      if (result.retryable) failed += 1;
      else skipped += 1;
    }
  }

  return { processed, sent, skipped, failed };
}

async function markMany(
  supabase: ReturnType<typeof createServiceSupabase>,
  ids: string[],
  patch: {
    status: string;
    last_error?: string | null;
    provider_message_id?: string | null;
    sent_at?: string | null;
  },
) {
  if (ids.length === 0) return;
  await supabase.from("email_outbox").update(patch).in("id", ids);
}

async function failOne(
  supabase: ReturnType<typeof createServiceSupabase>,
  row: OutboxRow,
  result: { retryable: boolean; error: string },
) {
  const attempts = row.attempts + 1;
  if (!result.retryable || attempts >= 5) {
    await supabase
      .from("email_outbox")
      .update({
        status: result.retryable ? "failed" : "skipped",
        attempts,
        last_error: result.error,
      })
      .eq("id", row.id);
    return;
  }

  const delayMin = BACKOFF_MINUTES[Math.min(attempts - 1, BACKOFF_MINUTES.length - 1)]!;
  const sendAfter = new Date(Date.now() + delayMin * 60_000).toISOString();
  await supabase
    .from("email_outbox")
    .update({ status: "pending", attempts, last_error: result.error, send_after: sendAfter })
    .eq("id", row.id);
}

async function failMany(
  supabase: ReturnType<typeof createServiceSupabase>,
  rows: OutboxRow[],
  result: { retryable: boolean; error: string },
) {
  for (const row of rows) await failOne(supabase, row, result);
}
