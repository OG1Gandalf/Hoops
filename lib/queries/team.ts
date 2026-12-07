import { cache } from "react";
import { cookies } from "next/headers";
import type { MemberRole, TeamMember, Workspace } from "@/lib/types";
import { WORKSPACE_COOKIE } from "@/lib/workspace/preference";
import { SetupError } from "./errors";
import { unwrap } from "./errors";
import { requireSupabase } from "./server";

export type { TeamMember, Workspace };

export type WorkspaceAndTeam = {
  workspace: Workspace;
  team: TeamMember[];
  myRole: MemberRole | null;
  /** All active memberships for the signed-in user (for the team switcher). */
  myWorkspaces: { id: string; name: string; role: MemberRole; joinedAt: string }[];
};

function asSetupOrThrow(error: { code?: string; message: string } | null, what: string) {
  if (!error) return;
  if (error.code === "PGRST205" || error.code === "42P01" || error.message.includes("role")) {
    throw new SetupError(`Could not find ${what}. Have the database migrations been applied?`, "database");
  }
  throw new Error(`Failed to load ${what}: ${error.message}`);
}

function asRole(value: string | null | undefined): MemberRole {
  if (value === "owner" || value === "admin" || value === "member") return value;
  return "member";
}

/**
 * Resolve the active workspace for the signed-in user.
 * Preference order:
 * 1. `hoops_workspace_id` cookie when it matches an active membership
 * 2. Oldest membership (preserves the original team with clients/projects)
 *
 * Creating a new team must NEVER delete old workspace data — and must not
 * silently switch the UI to an empty new workspace.
 */
export const getWorkspaceAndTeam = cache(async (): Promise<WorkspaceAndTeam> => {
  const supabase = await requireSupabase();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    throw new Error("Not signed in.");
  }

  const profileRes = await supabase
    .from("profiles")
    .select("id")
    .or(`id.eq.${user.id},auth_user_id.eq.${user.id}`)
    .is("deleted_at", null)
    .maybeSingle();
  asSetupOrThrow(profileRes.error, "your profile");
  if (!profileRes.data) {
    throw new Error("No profile found for the signed-in user.");
  }

  const membershipsRes = await supabase
    .from("workspace_members")
    .select("workspace_id, role, joined_at")
    .eq("user_id", profileRes.data.id)
    .eq("is_active", true)
    .order("joined_at", { ascending: true });
  asSetupOrThrow(membershipsRes.error, "your workspace membership");
  const memberships = membershipsRes.data ?? [];
  if (memberships.length === 0) {
    throw new Error("You are not a member of any workspace. Ask for an invite or create a team.");
  }

  const workspaceIds = memberships.map((m) => m.workspace_id);
  const workspacesRes = await supabase
    .from("workspaces")
    .select("id, name, timezone, week_starts_on, settings")
    .in("id", workspaceIds);
  asSetupOrThrow(workspacesRes.error, "the workspace");
  const workspaceRows = workspacesRes.data ?? [];
  const workspaceById = new Map(workspaceRows.map((w) => [w.id, w]));

  const jar = await cookies();
  const preferred = jar.get(WORKSPACE_COOKIE)?.value?.trim() ?? null;

  let selectedId =
    preferred && memberships.some((m) => m.workspace_id === preferred) ? preferred : memberships[0]!.workspace_id;

  // If preferred cookie pointed at a missing row, fall back to oldest membership.
  if (!workspaceById.has(selectedId)) {
    selectedId = memberships[0]!.workspace_id;
  }

  const selectedMembership = memberships.find((m) => m.workspace_id === selectedId)!;
  const row = workspaceById.get(selectedId);
  if (!row) {
    throw new Error("Workspace missing. Did you run supabase/seed.sql?");
  }

  const workspace: Workspace = {
    ...row,
    settings:
      row.settings && typeof row.settings === "object" && !Array.isArray(row.settings)
        ? (row.settings as Record<string, unknown>)
        : {},
  };

  const myRole = asRole(selectedMembership.role);

  const myWorkspaces = memberships
    .map((m) => {
      const ws = workspaceById.get(m.workspace_id);
      if (!ws) return null;
      return {
        id: ws.id,
        name: ws.name,
        role: asRole(m.role),
        joinedAt: m.joined_at,
      };
    })
    .filter((x): x is NonNullable<typeof x> => Boolean(x));

  const members = unwrap(
    await supabase
      .from("workspace_members")
      .select("user_id, role")
      .eq("workspace_id", workspace.id)
      .eq("is_active", true),
    "workspace members",
  );

  const profiles = unwrap(
    await supabase
      .from("profiles")
      .select("id, full_name, avatar_url, role_title, emoji_status, current_streak, xp")
      .in(
        "id",
        members.map((m) => m.user_id),
      )
      .order("full_name"),
    "team profiles",
  );

  const roleByUser = new Map(members.map((m) => [m.user_id, asRole(m.role)]));
  const team: TeamMember[] = profiles.map((p) => ({
    id: p.id,
    full_name: p.full_name,
    avatar_url: p.avatar_url,
    role_title: p.role_title,
    emoji_status: p.emoji_status,
    current_streak: p.current_streak,
    xp: p.xp,
    member_role: roleByUser.get(p.id) ?? "member",
  }));

  return { workspace, team, myRole, myWorkspaces };
});
