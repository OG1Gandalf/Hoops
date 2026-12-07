import "server-only";

import { Resend } from "resend";
import type { EmailService, SendEmailInput, SendEmailResult } from "./types";

export function createResendEmailService(apiKey: string, from: string): EmailService {
  const resend = new Resend(apiKey);

  return {
    async send(input: SendEmailInput): Promise<SendEmailResult> {
      try {
        const { data, error } = await resend.emails.send(
          {
            from,
            to: input.to,
            subject: input.subject,
            html: input.html,
            text: input.text,
            replyTo: input.replyTo || undefined,
            tags: input.tags,
          },
          { idempotencyKey: input.idempotencyKey.slice(0, 256) },
        );

        if (error) {
          const msg = error.message || "Resend error";
          const retryable = !/invalid|forbidden|validation|suppress/i.test(msg);
          return { ok: false, retryable, error: msg };
        }

        return { ok: true, messageId: data?.id ?? "unknown" };
      } catch (error) {
        return {
          ok: false,
          retryable: true,
          error: error instanceof Error ? error.message : "Send failed",
        };
      }
    },
  };
}

export function createDisabledEmailService(): EmailService {
  return {
    async send() {
      return { ok: false, retryable: false, error: "email_disabled" };
    },
  };
}
