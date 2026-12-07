export type EmailType = "invite" | "task_assigned" | "task_assigned_digest" | "welcome";

export type SendEmailInput = {
  to: string;
  subject: string;
  html: string;
  text: string;
  idempotencyKey: string;
  replyTo?: string | null;
  tags?: { name: string; value: string }[];
};

export type SendEmailResult =
  | { ok: true; messageId: string }
  | { ok: false; retryable: boolean; error: string };

export interface EmailService {
  send(input: SendEmailInput): Promise<SendEmailResult>;
}
