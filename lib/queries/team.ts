import { cache } from "react";
import type { ProfileRow, WorkspaceRow } from "@/lib/supabase/database.types";
import { requireSupabase, unwrap } from "./errors";

export type Workspace = Pick<WorkspaceRow, "id" | "name" | "timezone" | "week_starts_on">;

export type TeamMember = Pick<
  ProfileRow,
  "id" | "full_name" | "avatar_url" | "role_title" | "emoji_status" | "current_streak" | "xp"
>;

/** The (single) workspace plus its active members. Cached per request. */
export const getWorkspaceAndTeam = cache(async (): Promise<{ workspace: Workspace; team: TeamMember[] }> => {
  const supabase = requireSupabase();

  const workspaces = unwrap(
    await supabase.from("workspaces").select("id, name, timezone, week_starts_on").order("created_at").limit(1),
    "the workspace",
  );
  const workspace = workspaces[0];
  if (!workspace) {
    throw new Error("No workspace found. Did you run supabase/seed.sql?");
  }

  const members = unwrap(
    await supabase
      .from("workspace_members")
      .select("user_id")
      .eq("workspace_id", workspace.id)
      .eq("is_active", true),
    "workspace members",
  );

  const team = unwrap(
    await supabase
      .from("profiles")
      .select("id, full_name, avatar_url, role_title, emoji_status, current_streak, xp")
      .in("id", members.map((m) => m.user_id))
      .order("full_name"),
    "team profiles",
  );

  return { workspace, team };
});
