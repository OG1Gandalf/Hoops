"use client";

import { createSupabase, type Supabase } from "./client";

let instance: Supabase | null = null;

/** One shared browser client (keeps a single realtime socket). */
export function getBrowserSupabase(): Supabase {
  if (!instance) {
    const client = createSupabase();
    if (!client) throw new Error("Supabase keys are missing from .env.local.");
    instance = client;
  }
  return instance;
}
