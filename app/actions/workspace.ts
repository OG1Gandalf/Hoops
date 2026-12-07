"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { createServerSupabase } from "@/lib/supabase/server";
import { WORKSPACE_COOKIE, workspaceCookieOptions } from "@/lib/workspace/preference";

/** Pin the active workspace for this browser session (must be an active membership). */
export async function switchWorkspace(workspaceId: string): Promise<{ ok: true } | { ok: false; error: string }> {
  const id = workspaceId.trim();
  if (!/^[0-9a-f-]{36}$/i.test(id)) {
    return { ok: false, error: "Invalid workspace" };
  }

  const supabase = await createServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Sign in required" };

  const { data: profile } = await supabase
    .from("profiles")
    .select("id")
    .or(`id.eq.${user.id},auth_user_id.eq.${user.id}`)
    .is("deleted_at", null)
    .maybeSingle();
  if (!profile) return { ok: false, error: "No profile" };

  const { data: membership } = await supabase
    .from("workspace_members")
    .select("workspace_id")
    .eq("workspace_id", id)
    .eq("user_id", profile.id)
    .eq("is_active", true)
    .maybeSingle();
  if (!membership) return { ok: false, error: "You are not a member of that team" };

  const jar = await cookies();
  jar.set(WORKSPACE_COOKIE, id, workspaceCookieOptions());
  revalidatePath("/", "layout");
  return { ok: true };
}
