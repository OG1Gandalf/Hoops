export type SendEmailInput = {
  to: string;
  subject: string;
  html: string;
  text: string;
  replyTo?: string | null;
  tags?: { name: string; value: string }[];
};

export type SendEmailResult =
  | { ok: true; messageId: string }
  | { ok: false; retryable: boolean; error: string };

/** Small provider interface so Resend can be swapped later. */
export interface EmailProvider {
  send(input: SendEmailInput): Promise<SendEmailResult>;
}
