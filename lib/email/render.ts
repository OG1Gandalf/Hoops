import "server-only";

import { render } from "@react-email/render";
import { InviteEmail, inviteEmailText, type InviteEmailProps } from "@/emails/invite";
import {
  TaskAssignedDigestEmail,
  TaskAssignedEmail,
  taskAssignedDigestText,
  taskAssignedEmailText,
  type TaskAssignedDigestProps,
  type TaskAssignedEmailProps,
} from "@/emails/task-assigned";
import { WelcomeEmail, welcomeEmailText, type WelcomeEmailProps } from "@/emails/welcome";
import type { EmailType } from "./types";

export async function renderEmailTemplate(
  type: EmailType,
  payload: Record<string, unknown>,
  siteUrl: string,
): Promise<{ subject: string; html: string; text: string }> {
  const settingsUrl = `${siteUrl}/profile`;

  if (type === "welcome") {
    const props: WelcomeEmailProps = {
      firstName: String(payload.firstName ?? "there"),
      homeUrl: `${siteUrl}/home`,
    };
    return {
      subject: `Welcome to Hoops, ${props.firstName}! 🏀`,
      html: await render(WelcomeEmail(props)),
      text: welcomeEmailText(props),
    };
  }

  if (type === "invite") {
    const token = String(payload.token ?? "");
    const props: InviteEmailProps = {
      inviterName: String(payload.inviterName ?? "A teammate"),
      workspaceName: String(payload.workspaceName ?? "Hoops"),
      role: String(payload.role ?? "member"),
      inviteUrl: `${siteUrl}/invite/${token}`,
      expiresAtLabel: formatExpiry(payload.expiresAt),
    };
    return {
      subject: `${props.inviterName} invited you to join ${props.workspaceName} on Hoops`,
      html: await render(InviteEmail(props)),
      text: inviteEmailText(props),
    };
  }

  if (type === "task_assigned_digest") {
    const tasks = (Array.isArray(payload.tasks) ? payload.tasks : []) as TaskAssignedDigestProps["tasks"];
    const props: TaskAssignedDigestProps = {
      assignerName: String(payload.assignerName ?? "A teammate"),
      tasks,
      settingsUrl,
    };
    return {
      subject: `${props.assignerName} assigned you ${props.tasks.length} new tasks`,
      html: await render(TaskAssignedDigestEmail(props)),
      text: taskAssignedDigestText(props),
    };
  }

  // task_assigned
  const taskKey = String(payload.taskKey ?? "TASK");
  const title = String(payload.title ?? "Untitled");
  const props: TaskAssignedEmailProps = {
    assignerName: String(payload.assignerName ?? "A teammate"),
    taskKey,
    title,
    projectName: String(payload.projectName ?? ""),
    clientName: String(payload.clientName ?? ""),
    type: String(payload.type ?? "other"),
    priority: String(payload.priority ?? "medium"),
    dueLabel: payload.dueDate ? formatDateLabel(String(payload.dueDate)) : null,
    publishLabel: payload.publishDate ? formatDateLabel(String(payload.publishDate)) : null,
    descriptionPreview: String(payload.descriptionPreview ?? "").slice(0, 200),
    taskUrl: `${siteUrl}/home?task=${encodeURIComponent(taskKey)}`,
    settingsUrl,
  };

  return {
    subject: `New task: ${taskKey} · ${title}`.slice(0, 120),
    html: await render(TaskAssignedEmail(props)),
    text: taskAssignedEmailText(props),
  };
}

function formatExpiry(value: unknown): string {
  if (!value) return "in 7 days";
  const d = new Date(String(value));
  if (Number.isNaN(d.getTime())) return "in 7 days";
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

function formatDateLabel(isoDate: string): string {
  const d = new Date(isoDate);
  if (Number.isNaN(d.getTime())) return isoDate;
  return d.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });
}
