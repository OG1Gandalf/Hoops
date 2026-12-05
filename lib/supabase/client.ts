import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { getPublicEnv } from "@/lib/env";
import type { Database } from "./database.types";

export type Supabase = SupabaseClient<Database>;

/**
 * Who is acting right now (a profile id). Sent as `x-actor-id` on every request so
 * database triggers can attribute changes in the activity log while the app has no
 * login. Set from the browser by the identity picker. Once login is on, the database
 * uses the signed-in user instead and this header is ignored.
 */
let actorId: string | null = null;

export function setActorId(id: string | null) {
  actorId = id;
}

const fetchWithActor: typeof fetch = (input, init) => {
  if (!actorId) return fetch(input, init);
  const headers = new Headers(init?.headers);
  headers.set("x-actor-id", actorId);
  return fetch(input, { ...init, headers });
};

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
    global: { fetch: fetchWithActor },
  });
}
