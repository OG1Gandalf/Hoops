import "server-only";

import { Resend } from "resend";
import type { EmailProvider, SendEmailInput, SendEmailResult } from "./provider";

export function createResendProvider(apiKey: string, from: string): EmailProvider {
  const resend = new Resend(apiKey);

  return {
    async send(input: SendEmailInput): Promise<SendEmailResult> {
      try {
        const { data, error } = await resend.emails.send({
          from,
          to: input.to,
          subject: input.subject,
          html: input.html,
          text: input.text,
          replyTo: input.replyTo || undefined,
          tags: input.tags,
        });

        if (error) {
          const msg = error.message || "Resend error";
          const retryable = !/invalid|forbidden|validation|api key/i.test(msg);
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
