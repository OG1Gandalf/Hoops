import "server-only";

import { createServiceSupabase } from "@/lib/supabase/server";
import { getEmailConfig } from "./config";
import { isMissingRelation } from "./missing";
import type { EmailProvider } from "./provider";
import { createResendProvider } from "./resend-provider";

const MAX_ATTEMPTS = 5;

export type EnqueueEmailInput = {
  workspaceId: string | null;
  toProfileId?: string | null;
  toEmail: string;
  eventType: string;
  subject: string;
  html: string;
  text: string;
};

export type OutboxOutcome = {
  queued: boolean;
  sent: boolean;
  skipped: boolean;
  reason?: string;
};

function getProvider(): EmailProvider | null {
  const config = getEmailConfig();
  if (!config.configured || !config.apiKey) return null;
  return createResendProvider(config.apiKey, config.from);
}

/** Insert a row, then try to send immediately. Never throws for email failures. */
export async function enqueueAndAttemptSend(input: EnqueueEmailInput): Promise<OutboxOutcome> {
  const toEmail = input.toEmail.trim().toLowerCase();
  if (!toEmail || !toEmail.includes("@")) {
    return { queued: false, sent: false, skipped: true, reason: "invalid_email" };
  }

  let supabase;
  try {
    supabase = createServiceSupabase();
  } catch (error) {
    console.error("[email] service supabase unavailable", error);
    return { queued: false, sent: false, skipped: true, reason: "no_service_client" };
  }

  const insert = await supabase
    .from("email_outbox")
    .insert({
      workspace_id: input.workspaceId,
      to_profile_id: input.toProfileId ?? null,
      to_email: toEmail,
      event_type: input.eventType,
      subject: input.subject,
      html: input.html,
      text: input.text,
      status: "pending",
      attempts: 0,
    })
    .select("id, attempts")
    .maybeSingle();

  if (insert.error) {
    if (isMissingRelation(insert.error)) {
      console.warn("[email] email_outbox missing — skip quietly (run supabase/EMAIL_SETUP.sql)");
      return { queued: false, sent: false, skipped: true, reason: "table_missing" };
    }
    console.error("[email] enqueue failed", insert.error.message);
    return { queued: false, sent: false, skipped: true, reason: insert.error.message };
  }

  const rowId = insert.data?.id;
  if (!rowId) {
    return { queued: false, sent: false, skipped: true, reason: "no_row" };
  }

  const provider = getProvider();
  const config = getEmailConfig();
  if (!provider) {
    // Stay pending so a later retry can send once the key is added.
    return { queued: true, sent: false, skipped: false, reason: "not_configured" };
  }

  const result = await provider.send({
    to: toEmail,
    subject: input.subject,
    html: input.html,
    text: input.text,
    replyTo: config.replyTo,
    tags: [{ name: "event", value: input.eventType.slice(0, 40) }],
  });

  if (result.ok) {
    await supabase
      .from("email_outbox")
      .update({
        status: "sent",
        attempts: 1,
        sent_at: new Date().toISOString(),
        last_error: null,
      })
      .eq("id", rowId);
    return { queued: true, sent: true, skipped: false };
  }

  const attempts = 1;
  const status = result.retryable && attempts < MAX_ATTEMPTS ? "pending" : "failed";
  await supabase
    .from("email_outbox")
    .update({
      status,
      attempts,
      last_error: result.error,
    })
    .eq("id", rowId);

  return { queued: true, sent: false, skipped: false, reason: result.error };
}

type PendingRow = {
  id: string;
  to_email: string;
  event_type: string;
  subject: string;
  html: string;
  text: string;
  attempts: number;
};

/** Retry pending rows (max 5 attempts). Safe when table/key missing. */
export async function processPendingOutbox(limit = 20): Promise<{ processed: number; sent: number }> {
  let processed = 0;
  let sent = 0;

  let supabase;
  try {
    supabase = createServiceSupabase();
  } catch (error) {
    console.error("[email] processPending: no service client", error);
    return { processed, sent };
  }

  const { data, error } = await supabase
    .from("email_outbox")
    .select("id, to_email, event_type, subject, html, text, attempts")
    .eq("status", "pending")
    .lt("attempts", MAX_ATTEMPTS)
    .order("created_at", { ascending: true })
    .limit(limit);

  if (error) {
    if (isMissingRelation(error)) {
      console.warn("[email] email_outbox missing during retry — skip");
      return { processed, sent };
    }
    console.error("[email] list pending failed", error.message);
    return { processed, sent };
  }

  const rows = (data ?? []) as PendingRow[];
  if (rows.length === 0) return { processed, sent };

  const provider = getProvider();
  const config = getEmailConfig();
  if (!provider) {
    return { processed, sent };
  }

  for (const row of rows) {
    processed += 1;
    const result = await provider.send({
      to: row.to_email,
      subject: row.subject,
      html: row.html,
      text: row.text,
      replyTo: config.replyTo,
      tags: [{ name: "event", value: String(row.event_type).slice(0, 40) }],
    });
    const attempts = (row.attempts ?? 0) + 1;

    if (result.ok) {
      await supabase
        .from("email_outbox")
        .update({
          status: "sent",
          attempts,
          sent_at: new Date().toISOString(),
          last_error: null,
        })
        .eq("id", row.id);
      sent += 1;
      continue;
    }

    await supabase
      .from("email_outbox")
      .update({
        status: result.retryable && attempts < MAX_ATTEMPTS ? "pending" : "failed",
        attempts,
        last_error: result.error,
      })
      .eq("id", row.id);
  }

  return { processed, sent };
}
