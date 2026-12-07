import "server-only";

import { render } from "@react-email/render";
import { InviteEmail, inviteEmailText, type InviteEmailProps } from "@/emails/invite";
import {
  TaskAssignedEmail,
  taskAssignedEmailText,
  type TaskAssignedEmailProps,
} from "@/emails/task-assigned";
import { WelcomeEmail, welcomeEmailText, type WelcomeEmailProps } from "@/emails/welcome";
import { getEmailConfig } from "./config";

export type RenderedEmail = { subject: string; html: string; text: string };

export async function renderWelcomeEmail(firstName: string): Promise<RenderedEmail> {
  const { siteUrl } = getEmailConfig();
  const props: WelcomeEmailProps = {
    firstName: firstName || "there",
    homeUrl: `${siteUrl}/home`,
  };
  return {
    subject: `Welcome to Hoops, ${props.firstName}!`,
    html: await render(WelcomeEmail(props)),
    text: welcomeEmailText(props),
  };
}

export async function renderInviteEmail(input: {
  inviterName: string;
  workspaceName: string;
  role: string;
  token: string;
  expiresAtLabel?: string;
}): Promise<RenderedEmail> {
  const { siteUrl } = getEmailConfig();
  const props: InviteEmailProps = {
    inviterName: input.inviterName,
    workspaceName: input.workspaceName,
    role: input.role,
    inviteUrl: `${siteUrl}/invite/${input.token}`,
    expiresAtLabel: input.expiresAtLabel ?? "in 7 days",
  };
  return {
    subject: `${props.inviterName} invited you to join ${props.workspaceName} on Hoops`,
    html: await render(InviteEmail(props)),
    text: inviteEmailText(props),
  };
}

export async function renderTaskAssignedEmail(input: {
  assignerName: string;
  taskKey: string;
  title: string;
  projectName: string;
  clientName?: string;
  type: string;
  priority: string;
  dueLabel?: string | null;
  publishLabel?: string | null;
  descriptionPreview?: string;
}): Promise<RenderedEmail> {
  const { siteUrl } = getEmailConfig();
  const props: TaskAssignedEmailProps = {
    assignerName: input.assignerName,
    taskKey: input.taskKey,
    title: input.title,
    projectName: input.projectName,
    clientName: input.clientName ?? "",
    type: input.type,
    priority: input.priority,
    dueLabel: input.dueLabel ?? null,
    publishLabel: input.publishLabel ?? null,
    descriptionPreview: (input.descriptionPreview ?? "").slice(0, 200),
    taskUrl: `${siteUrl}/home?task=${encodeURIComponent(input.taskKey)}`,
    settingsUrl: `${siteUrl}/profile`,
  };
  return {
    subject: `New task: ${props.taskKey} · ${props.title}`.slice(0, 120),
    html: await render(TaskAssignedEmail(props)),
    text: taskAssignedEmailText(props),
  };
}

export async function renderTestEmail(fullName: string): Promise<RenderedEmail> {
  const { siteUrl } = getEmailConfig();
  const name = fullName || "there";
  const subject = "Hoops test email";
  const text = `Hi ${name},\n\nThis is a test email from Hoops. If you can read this, email is working.\n\nOpen Hoops: ${siteUrl}/home\n`;
  const html = `<p>Hi ${escapeHtml(name)},</p><p>This is a test email from Hoops. If you can read this, email is working.</p><p><a href="${siteUrl}/home">Open Hoops</a></p>`;
  return { subject, html, text };
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}
