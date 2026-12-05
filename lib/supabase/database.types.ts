/**
 * Hand-written subset of the database types, covering only the tables the app
 * reads so far. Once the Supabase project is linked, replace this file with the
 * generated version:
 *
 *   npx supabase gen types typescript --linked > lib/supabase/database.types.ts
 */

type Table<Row> = {
  Row: Row;
  Insert: Partial<Row>;
  Update: Partial<Row>;
  Relationships: [];
};

export type WorkspaceRow = {
  id: string;
  name: string;
  logo_url: string | null;
  timezone: string;
  week_starts_on: number;
  settings: Record<string, unknown>;
};

export type ProfileRow = {
  id: string;
  auth_user_id: string | null;
  full_name: string;
  avatar_url: string | null;
  email: string | null;
  role_title: string | null;
  emoji_status: string | null;
  xp: number;
  current_streak: number;
  longest_streak: number;
};

export type WorkspaceMemberRow = {
  workspace_id: string;
  user_id: string;
  is_active: boolean;
};

export type ClientRow = {
  id: string;
  workspace_id: string;
  name: string;
  brand_color: string;
  deleted_at: string | null;
};

export type ProjectRow = {
  id: string;
  workspace_id: string;
  client_id: string | null;
  name: string;
  key: string;
  color: string;
  emoji: string;
  deleted_at: string | null;
};

export type StatusCategory = "todo" | "in_progress" | "review" | "done";

export type WorkflowStatusRow = {
  id: string;
  workspace_id: string;
  project_id: string | null;
  name: string;
  emoji: string | null;
  color: string;
  position: number;
  category: StatusCategory;
};

export type CycleRow = {
  id: string;
  workspace_id: string;
  name: string;
  goal: string | null;
  start_date: string;
  end_date: string;
  status: "planned" | "active" | "completed";
  deleted_at: string | null;
};

export type TaskType =
  | "reel" | "post" | "carousel" | "story" | "ad_campaign" | "shoot"
  | "edit" | "design" | "copywriting" | "meeting" | "admin" | "other";

export type TaskPriority = "urgent" | "high" | "medium" | "low";

export type TaskRow = {
  id: string;
  workspace_id: string;
  project_id: string;
  number: number;
  title: string;
  type: TaskType;
  status_id: string;
  priority: TaskPriority;
  assignee_id: string | null;
  reporter_id: string | null;
  cycle_id: string | null;
  due_date: string | null;
  publish_date: string | null;
  completed_at: string | null;
  deleted_at: string | null;
};

export type StandupRow = {
  id: string;
  workspace_id: string;
  user_id: string;
  date: string;
  mood: string | null;
};

export type TimeLogRow = {
  id: string;
  workspace_id: string;
  task_id: string;
  user_id: string;
  date: string;
  minutes: number;
};

export type Database = {
  public: {
    Tables: {
      workspaces: Table<WorkspaceRow>;
      profiles: Table<ProfileRow>;
      workspace_members: Table<WorkspaceMemberRow>;
      clients: Table<ClientRow>;
      projects: Table<ProjectRow>;
      workflow_statuses: Table<WorkflowStatusRow>;
      cycles: Table<CycleRow>;
      tasks: Table<TaskRow>;
      standups: Table<StandupRow>;
      time_logs: Table<TimeLogRow>;
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};
