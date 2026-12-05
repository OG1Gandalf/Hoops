import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { getPublicEnv } from "@/lib/env";
import type { Database } from "./database.types";

export type Supabase = SupabaseClient<Database>;

/**
 * Anonymous Supabase client. The app runs without login for now, so there is no
 * session to persist or refresh. Returns null when env vars aren't configured.
 * Only the anon key is ever used here; never put the service-role key in this app.
 */
export function createSupabase(): Supabase | null {
  const env = getPublicEnv();
  if (!env) return null;
  return createClient<Database>(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_ANON_KEY, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}
