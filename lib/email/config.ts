import "server-only";

export type EmailConfig = {
  enabled: boolean;
  apiKey: string | null;
  from: string | null;
  replyTo: string | null;
  siteUrl: string;
};

export function getEmailConfig(): EmailConfig {
  const apiKey = process.env.RESEND_API_KEY?.trim() || null;
  const from = process.env.EMAIL_FROM?.trim() || null;
  const replyTo = process.env.EMAIL_REPLY_TO?.trim() || null;
  const enabledFlag = process.env.EMAIL_ENABLED === "true";
  const siteUrl =
    process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") ||
    (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "http://localhost:3000");

  return {
    enabled: enabledFlag && Boolean(apiKey) && Boolean(from),
    apiKey,
    from,
    replyTo,
    siteUrl,
  };
}
