"use server";

import { processEmailOutbox } from "@/lib/email/process-outbox";

/** Best-effort nudge so invites/welcome go out within seconds (cron still runs every minute). */
export async function nudgeEmailOutbox() {
  try {
    return { ok: true as const, ...(await processEmailOutbox(30)) };
  } catch (error) {
    console.error("nudgeEmailOutbox", error);
    return { ok: false as const };
  }
}
