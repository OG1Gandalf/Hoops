import type { StatusCategory, TaskPriority, TaskType } from "@/lib/types";
import { nowInTimeZone, weekRange } from "@/lib/utils/dates";
import { requireSupabase, unwrap } from "./errors";
import { getWorkspaceAndTeam } from "./team";

export type MyDayTask = {
  id: string;
  key: string; // e.g. VEGA-12
  title: string;
  type: TaskType;
  priority: TaskPriority;
  statusName: string;
  statusEmoji: string | null;
  statusCategory: StatusCategory;
  assigneeId: string | null;
  dueDate: string | null;
  cycleId: string | null;
  color: string; // client brand colour (falls back to project colour)
};

export type MyDayCycle = {
  id: string;
  name: string;
  goal: string | null;
  endDate: string;
  done: number;
  total: number;
};

export type MyDayData = {
  today: string; // YYYY-MM-DD in the workspace timezone
  hour: number;
  tasks: MyDayTask[];
  cycle: MyDayCycle | null;
  standupUserIds: string[]; // who has posted today's standup
  minutesThisWeek: Record<string, number>; // profile id -> minutes
};

export async function getMyDayData(): Promise<MyDayData> {
  const supabase = requireSupabase();
  const { workspace } = await getWorkspaceAndTeam();
  const { today, hour } = nowInTimeZone(workspace.timezone);
  const week = weekRange(today, workspace.week_starts_on);

  const [statuses, projects, clients, tasks, cycles, standups, timeLogs] = await Promise.all([
    supabase.from("workflow_statuses").select("id, name, emoji, category").eq("workspace_id", workspace.id),
    supabase.from("projects").select("id, key, color, client_id").eq("workspace_id", workspace.id),
    supabase.from("clients").select("id, brand_color").eq("workspace_id", workspace.id),
    supabase
      .from("tasks")
      .select("id, project_id, number, title, type, status_id, priority, assignee_id, cycle_id, due_date")
      .eq("workspace_id", workspace.id)
      .is("deleted_at", null),
    supabase
      .from("cycles")
      .select("id, name, goal, end_date")
      .eq("workspace_id", workspace.id)
      .eq("status", "active")
      .is("deleted_at", null)
      .limit(1),
    supabase.from("standups").select("user_id").eq("workspace_id", workspace.id).eq("date", today),
    supabase
      .from("time_logs")
      .select("user_id, minutes")
      .eq("workspace_id", workspace.id)
      .gte("date", week.start)
      .lte("date", week.end),
  ]);

  const statusById = new Map(unwrap(statuses, "workflow statuses").map((s) => [s.id, s]));
  const clientColor = new Map(unwrap(clients, "clients").map((c) => [c.id, c.brand_color]));
  const projectById = new Map(
    unwrap(projects, "projects").map((p) => [
      p.id,
      { key: p.key, color: (p.client_id && clientColor.get(p.client_id)) || p.color },
    ]),
  );

  const myDayTasks: MyDayTask[] = unwrap(tasks, "tasks").flatMap((t) => {
    const status = statusById.get(t.status_id);
    const project = projectById.get(t.project_id);
    if (!status || !project) return [];
    return [
      {
        id: t.id,
        key: `${project.key}-${t.number}`,
        title: t.title,
        type: t.type as TaskType,
        priority: t.priority as TaskPriority,
        statusName: status.name,
        statusEmoji: status.emoji,
        statusCategory: status.category as StatusCategory,
        assigneeId: t.assignee_id,
        dueDate: t.due_date,
        cycleId: t.cycle_id,
        color: project.color,
      },
    ];
  });

  const activeCycle = unwrap(cycles, "the active cycle")[0];
  const cycle: MyDayCycle | null = activeCycle
    ? {
        id: activeCycle.id,
        name: activeCycle.name,
        goal: activeCycle.goal,
        endDate: activeCycle.end_date,
        total: myDayTasks.filter((t) => t.cycleId === activeCycle.id).length,
        done: myDayTasks.filter((t) => t.cycleId === activeCycle.id && t.statusCategory === "done").length,
      }
    : null;

  const minutesThisWeek: Record<string, number> = {};
  for (const log of unwrap(timeLogs, "time logs")) {
    minutesThisWeek[log.user_id] = (minutesThisWeek[log.user_id] ?? 0) + log.minutes;
  }

  return {
    today,
    hour,
    tasks: myDayTasks,
    cycle,
    standupUserIds: unwrap(standups, "standups").map((s) => s.user_id),
    minutesThisWeek,
  };
}
