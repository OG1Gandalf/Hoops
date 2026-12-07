import "server-only";

const DEFAULT_FROM = "Hoops <onboarding@resend.dev>";

export type EmailConfig = {
  /** True whenever RESEND_API_KEY is set (no separate EMAIL_ENABLED flag). */
  configured: boolean;
  apiKey: string | null;
  from: string;
  replyTo: string | null;
  siteUrl: string;
  /** True when using Resend's shared sender (only delivers to the Resend account owner). */
  usingSharedSender: boolean;
};

export function getEmailConfig(): EmailConfig {
  const apiKey = process.env.RESEND_API_KEY?.trim() || null;
  const fromRaw = process.env.EMAIL_FROM?.trim() || DEFAULT_FROM;
  const replyTo = process.env.EMAIL_REPLY_TO?.trim() || null;
  const siteUrl =
    process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") ||
    (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "http://localhost:3000");

  const usingSharedSender = /onboarding@resend\.dev|beth\.t@example\.com/i.test(fromRaw);

  return {
    configured: Boolean(apiKey),
    apiKey,
    from: fromRaw,
    replyTo,
    siteUrl,
    usingSharedSender,
  };
}

export function getDefaultEmailFrom(): string {
  return DEFAULT_FROM;
}
