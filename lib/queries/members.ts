import type { MemberRole } from "@/lib/types";
import type { Supabase } from "@/lib/supabase/client";
import { unwrap } from "./errors";

export type Member = {
  id: string;
  fullName: string;
  avatarUrl: string | null;
  roleTitle: string | null;
  emojiStatus: string | null;
  bio: string | null;
  xp: number;
  currentStreak: number;
  longestStreak: number;
  isActive: boolean;
  joinedAt: string;
  createdAt: string;
  role: MemberRole;
};

function asRole(value: string | null | undefined): MemberRole {
  if (value === "owner" || value === "admin" || value === "member") return value;
  return "member";
}

/** Everyone who has ever been in the workspace, active or not. */
export async function fetchMembers(supabase: Supabase, workspaceId: string): Promise<Member[]> {
  const memberships = unwrap(
    await supabase
      .from("workspace_members")
      .select("user_id, is_active, joined_at, role")
      .eq("workspace_id", workspaceId),
    "workspace members",
  );
  if (memberships.length === 0) return [];
  const profiles = unwrap(
    await supabase
      .from("profiles")
      .select("id, full_name, avatar_url, role_title, emoji_status, bio, xp, current_streak, longest_streak, created_at")
      .in(
        "id",
        memberships.map((m) => m.user_id),
      ),
    "profiles",
  );
  const byId = new Map(memberships.map((m) => [m.user_id, m]));
  return profiles
    .map((p) => ({
      id: p.id,
      fullName: p.full_name,
      avatarUrl: p.avatar_url,
      roleTitle: p.role_title,
      emojiStatus: p.emoji_status,
      bio: p.bio,
      xp: p.xp,
      currentStreak: p.current_streak,
      longestStreak: p.longest_streak,
      isActive: byId.get(p.id)?.is_active ?? false,
      joinedAt: byId.get(p.id)?.joined_at ?? "",
      createdAt: p.created_at,
      role: asRole(byId.get(p.id)?.role),
    }))
    .sort((a, b) => a.fullName.localeCompare(b.fullName));
}

export async function setMemberActive(supabase: Supabase, workspaceId: string, userId: string, isActive: boolean) {
  const { error } = await supabase
    .from("workspace_members")
    .update({ is_active: isActive })
    .eq("workspace_id", workspaceId)
    .eq("user_id", userId);
  if (error) throw new Error(error.message);
}

export type Invite = { id: string; email: string; invitedBy: string | null; createdAt: string };

export async function fetchInvites(supabase: Supabase, workspaceId: string): Promise<Invite[]> {
  const rows = unwrap(
    await supabase
      .from("workspace_invites")
      .select("id, email, invited_by, created_at")
      .eq("workspace_id", workspaceId)
      .is("accepted_at", null)
      .order("created_at", { ascending: false }),
    "invites",
  );
  return rows.map((r) => ({ id: r.id, email: r.email, invitedBy: r.invited_by, createdAt: r.created_at }));
}

export async function createInvite(
  supabase: Supabase,
  workspaceId: string,
  email: string,
  _invitedBy: string | null,
  role: "owner" | "admin" | "member" = "member",
) {
  const normalized = email.trim().toLowerCase();
  const { data, error } = await supabase.rpc("create_workspace_invite", {
    p_workspace_id: workspaceId,
    p_email: normalized,
    p_role: role,
  });
  if (error) throw new Error(error.message);
  const payload = data as { ok?: boolean; error?: string; token?: string } | null;
  if (!payload?.ok) {
    if (payload?.error === "already_member") throw new Error(`${normalized} is already on this team`);
    if (payload?.error === "forbidden") throw new Error("Only owners can invite people");
    if (payload?.error === "invalid_email") throw new Error("Enter a valid email address");
    throw new Error("Couldn't create the invite");
  }

  return payload;
}

export async function revokeInvite(supabase: Supabase, id: string) {
  const { error } = await supabase.from("workspace_invites").delete().eq("id", id);
  if (error) throw new Error(error.message);
}

export async function renameWorkspace(supabase: Supabase, workspaceId: string, name: string) {
  const trimmed = name.trim();
  if (trimmed.length < 2) throw new Error("Name must be at least 2 characters");
  const { error } = await supabase.from("workspaces").update({ name: trimmed }).eq("id", workspaceId);
  if (error) throw new Error(error.message);
}

export async function createWorkspace(supabase: Supabase, name: string) {
  const { data, error } = await supabase.rpc("create_workspace", { p_name: name.trim() });
  if (error) throw new Error(error.message);
  const payload = data as { ok?: boolean; error?: string; workspace_id?: string } | null;
  if (!payload?.ok) {
    throw new Error(payload?.error === "invalid_name" ? "Enter a workspace name (2–80 characters)" : "Couldn't create the workspace");
  }
  return payload.workspace_id as string;
}
