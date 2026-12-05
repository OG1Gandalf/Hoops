import type { PostgrestError } from "@supabase/supabase-js";
import { createSupabase, type Supabase } from "@/lib/supabase/client";

/** A data problem the user can fix (missing env vars, migrations not applied...). */
export class SetupError extends Error {
  constructor(
    message: string,
    readonly kind: "env" | "database",
  ) {
    super(message);
    this.name = "SetupError";
  }
}

export function requireSupabase(): Supabase {
  const supabase = createSupabase();
  if (!supabase) {
    throw new SetupError("Supabase keys are missing from .env.local.", "env");
  }
  return supabase;
}

/** Unwraps a Supabase response, turning errors into typed exceptions. */
export function unwrap<T>(res: { data: T | null; error: PostgrestError | null }, what: string): T {
  if (res.error) {
    // PGRST205 / 42P01 = table not found: migrations haven't been applied yet.
    if (res.error.code === "PGRST205" || res.error.code === "42P01") {
      throw new SetupError(`Could not find ${what}. Have the database migrations been applied?`, "database");
    }
    throw new Error(`Failed to load ${what}: ${res.error.message}`);
  }
  if (res.data === null) throw new Error(`Failed to load ${what}: empty response`);
  return res.data;
}
