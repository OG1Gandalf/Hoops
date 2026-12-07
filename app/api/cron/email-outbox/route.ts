import { NextResponse } from "next/server";
import { processPendingOutbox } from "@/lib/email/outbox";

/**
 * Optional cron endpoint. Not registered in vercel.json (Hobby-safe).
 * Call manually or from an external scheduler with Authorization: Bearer CRON_SECRET.
 */
function authorized(request: Request): boolean {
  const secret = process.env.CRON_SECRET?.trim();
  if (!secret) return process.env.NODE_ENV !== "production";
  return request.headers.get("authorization") === `Bearer ${secret}`;
}

export async function GET(request: Request) {
  if (!authorized(request)) {
    return NextResponse.json({ ok: false, error: "unauthorized" }, { status: 401 });
  }
  try {
    const result = await processPendingOutbox(50);
    return NextResponse.json({ ok: true, ...result });
  } catch (error) {
    console.error("email-outbox cron", error);
    return NextResponse.json(
      { ok: false, error: error instanceof Error ? error.message : "failed" },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  return GET(request);
}
