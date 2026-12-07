"use server";

import { getEmailConnectionStatus } from "@/lib/email/connection-status";
import { isMissingRelation } from "@/lib/email/missing";
import { enqueueAndAttemptSend, processPendingOutbox } from "@/lib/email/outbox";
import {
  renderInviteEmail,
  renderTaskAssignedEmail,
  renderTestEmail,
  renderWelcomeEmail,
} from "@/lib/email/render";
import { createServerSupabase, createServiceSupabase } from "@/lib/supabase/server";

export type EmailAdminLogRow = {
  id: string;
  event_type: string;
  to_email: string;
  status: string;
  attempts: number;
  last_error: string | null;
  subject: string;
  sent_at: string | null;
  created_at: string;
};

/** Best-effort retry of pending rows. Never throws to callers. */
export async function nudgeEmailOutbox() {
  try {
    return { ok: true as const, ...(await processPendingOutbox(30)) };
  } catch (error) {
    console.error("nudgeEmailOutbox", error);
    return { ok: false as const };
  }
}

export async function getEmailAdminPanel(workspaceId: string): Promise<
  | {
      ok: true;
      status: ReturnType<typeof getEmailConnectionStatus>;
      rows: EmailAdminLogRow[];
    }
  | { ok: false; error: string }
> {
  try {
    const supabase = await createServerSupabase();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return { ok: false, error: "Sign in required" };

    const { data: isAdmin, error: adminError } = await supabase.rpc("is_workspace_admin", {
      ws: workspaceId,
    });
    if (adminError || !isAdmin) return { ok: false, error: "Only workspace owners and admins can view email settings" };

    const status = getEmailConnectionStatus();
    // Flush pending outbox whenever an admin opens Settings Email.
    void nudgeEmailOutbox();
    const { data, error } = await supabase.rpc("list_email_outbox_log", {
      p_workspace_id: workspaceId,
    });

    if (error) {
      if (isMissingRelation(error) || /list_email_outbox_log|function/i.test(error.message)) {
        return { ok: true, status, rows: [] };
      }
      if (/forbidden/i.test(error.message)) {
        return { ok: false, error: "Only workspace owners and admins can view email settings" };
      }
      console.error("list_email_outbox_log", error.message);
      return { ok: true, status, rows: [] };
    }

    return { ok: true, status, rows: (data ?? []) as EmailAdminLogRow[] };
  } catch (error) {
    console.error("getEmailAdminPanel", error);
    return { ok: false, error: "Couldn't load email settings" };
  }
}

export async function sendTestEmailToMe(workspaceId: string): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    const supabase = await createServerSupabase();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return { ok: false, error: "Sign in required" };

    const { data: isAdmin } = await supabase.rpc("is_workspace_admin", { ws: workspaceId });
    if (!isAdmin) return { ok: false, error: "Only workspace owners and admins can send a test email" };

    const service = createServiceSupabase();
    const { data: profile } = await service
      .from("profiles")
      .select("id, email, full_name")
      .eq("auth_user_id", user.id)
      .maybeSingle();

    const email = profile?.email?.trim();
    if (!email) return { ok: false, error: "Your profile has no email address" };

    const rendered = await renderTestEmail(profile?.full_name ?? "there");
    const outcome = await enqueueAndAttemptSend({
      workspaceId,
      toProfileId: profile?.id ?? null,
      toEmail: email,
      eventType: "test",
      subject: rendered.subject,
      html: rendered.html,
      text: rendered.text,
    });

    void nudgeEmailOutbox();

    if (outcome.reason === "table_missing") {
      return { ok: false, error: "Email table is not set up yet. Run supabase/EMAIL_SETUP.sql in Supabase first." };
    }
    if (outcome.reason === "not_configured") {
      return { ok: false, error: "Add RESEND_API_KEY in Vercel, then redeploy." };
    }
    if (outcome.sent || outcome.queued) return { ok: true };
    return { ok: false, error: outcome.reason ?? "Couldn't queue the test email" };
  } catch (error) {
    console.error("sendTestEmailToMe", error);
    return { ok: false, error: "Couldn't send test email" };
  }
}

export async function queueInviteEmail(input: {
  workspaceId: string;
  toEmail: string;
  token: string | null | undefined;
  role?: string;
}): Promise<void> {
  try {
    if (!input.token) {
      void nudgeEmailOutbox();
      return;
    }

    const service = createServiceSupabase();
    const supabase = await createServerSupabase();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    let inviterName = "A teammate";
    let workspaceName = "Hoops";
    if (user) {
      const { data: profile } = await service
        .from("profiles")
        .select("full_name")
        .eq("auth_user_id", user.id)
        .maybeSingle();
      if (profile?.full_name) inviterName = profile.full_name;
    }
    const { data: ws } = await service.from("workspaces").select("name").eq("id", input.workspaceId).maybeSingle();
    if (ws?.name) workspaceName = ws.name;

    const rendered = await renderInviteEmail({
      inviterName,
      workspaceName,
      role: input.role ?? "member",
      token: input.token,
    });

    await enqueueAndAttemptSend({
      workspaceId: input.workspaceId,
      toEmail: input.toEmail,
      eventType: "invite",
      subject: rendered.subject,
      html: rendered.html,
      text: rendered.text,
    });
    void nudgeEmailOutbox();
  } catch (error) {
    console.error("queueInviteEmail", error);
  }
}

export async function queueWelcomeEmail(input: { email: string; fullName?: string | null; profileId?: string | null }): Promise<void> {
  try {
    const firstName = (input.fullName ?? "").trim().split(/\s+/)[0] || input.email.split("@")[0] || "there";
    const rendered = await renderWelcomeEmail(firstName);
    await enqueueAndAttemptSend({
      workspaceId: null,
      toProfileId: input.profileId ?? null,
      toEmail: input.email,
      eventType: "welcome",
      subject: rendered.subject,
      html: rendered.html,
      text: rendered.text,
    });
    void nudgeEmailOutbox();
  } catch (error) {
    console.error("queueWelcomeEmail", error);
  }
}

export async function queueTaskAssignedEmail(input: {
  workspaceId: string;
  taskId: string;
  assigneeId: string;
  actorId: string | null;
}): Promise<void> {
  try {
    if (!input.assigneeId || input.assigneeId === input.actorId) {
      void nudgeEmailOutbox();
      return;
    }

    const service = createServiceSupabase();
    const { data: assignee } = await service
      .from("profiles")
      .select("id, email, full_name, notification_prefs")
      .eq("id", input.assigneeId)
      .maybeSingle();

    if (!assignee?.email) {
      void nudgeEmailOutbox();
      return;
    }

    const prefs = (assignee.notification_prefs ?? {}) as {
      assignments?: { email?: boolean };
    };
    if (prefs.assignments?.email === false) {
      void nudgeEmailOutbox();
      return;
    }

    const { data: task } = await service
      .from("tasks")
      .select("id, title, type, priority, due_date, publish_date, number, description, project_id, workspace_id")
      .eq("id", input.taskId)
      .maybeSingle();

    if (!task || task.workspace_id !== input.workspaceId) {
      void nudgeEmailOutbox();
      return;
    }

    const { data: project } = await service
      .from("projects")
      .select("name, key, client_id")
      .eq("id", task.project_id)
      .maybeSingle();

    let clientName = "";
    if (project?.client_id) {
      const { data: client } = await service.from("clients").select("name").eq("id", project.client_id).maybeSingle();
      clientName = client?.name ?? "";
    }

    let assignerName = "A teammate";
    if (input.actorId) {
      const { data: actor } = await service.from("profiles").select("full_name").eq("id", input.actorId).maybeSingle();
      if (actor?.full_name) assignerName = actor.full_name;
    }

    const taskKey = `${project?.key ?? "TASK"}-${task.number}`;
    const desc =
      typeof task.description === "string"
        ? task.description.replace(/<[^>]+>/g, "").slice(0, 200)
        : "";

    const rendered = await renderTaskAssignedEmail({
      assignerName,
      taskKey,
      title: task.title,
      projectName: project?.name ?? "",
      clientName,
      type: task.type,
      priority: task.priority,
      dueLabel: task.due_date,
      publishLabel: task.publish_date,
      descriptionPreview: desc,
    });

    await enqueueAndAttemptSend({
      workspaceId: input.workspaceId,
      toProfileId: assignee.id,
      toEmail: assignee.email,
      eventType: "task_assigned",
      subject: rendered.subject,
      html: rendered.html,
      text: rendered.text,
    });
    void nudgeEmailOutbox();
  } catch (error) {
    console.error("queueTaskAssignedEmail", error);
  }
}
