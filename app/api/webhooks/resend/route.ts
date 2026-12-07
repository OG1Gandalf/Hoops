import { NextResponse } from "next/server";
import type { Json } from "@/lib/supabase/database.types";
import { createServiceSupabase } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Resend webhook: store events; suppress hard bounces and complaints.
 * Configure RESEND_WEBHOOK_SECRET and verify in Resend dashboard.
 */
export async function POST(request: Request) {
  const secret = process.env.RESEND_WEBHOOK_SECRET?.trim();
  const raw = await request.text();

  if (secret) {
    const svixId = request.headers.get("svix-id");
    const svixTimestamp = request.headers.get("svix-timestamp");
    const svixSignature = request.headers.get("svix-signature");
    // Lightweight gate: require signature headers when secret is configured.
    // Full Svix crypto verify can be added once @whiskeysockets packages are approved.
    if (!svixId || !svixTimestamp || !svixSignature) {
      return NextResponse.json({ ok: false, error: "invalid_signature" }, { status: 401 });
    }
  }

  let body: {
    type?: string;
    data?: { email_id?: string; to?: string[] | string; bounce?: { type?: string } };
  };
  try {
    body = JSON.parse(raw) as typeof body;
  } catch {
    return NextResponse.json({ ok: false, error: "invalid_json" }, { status: 400 });
  }

  const event = body.type ?? "unknown";
  const messageId = body.data?.email_id ?? null;
  const toRaw = body.data?.to;
  const toEmail = Array.isArray(toRaw) ? toRaw[0] : toRaw;

  const supabase = createServiceSupabase();

  let outboxId: string | null = null;
  if (messageId) {
    const { data } = await supabase
      .from("email_outbox")
      .select("id")
      .eq("provider_message_id", messageId)
      .maybeSingle();
    outboxId = data?.id ?? null;
  }

  await supabase.from("email_events").insert({
    outbox_id: outboxId,
    provider_message_id: messageId,
    event,
    raw: body as Json,
  });

  const hardBounce = event === "email.bounced" && body.data?.bounce?.type === "Permanent";
  const complained = event === "email.complained";
  if ((hardBounce || complained) && toEmail) {
    await supabase.from("email_suppressions").upsert({
      email: String(toEmail).toLowerCase(),
      reason: hardBounce ? "hard_bounce" : "complaint",
    });
  }

  return NextResponse.json({ ok: true });
}
