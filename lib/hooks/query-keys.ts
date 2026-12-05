export const queryKeys = {
  meta: (workspaceId: string) => ["meta", workspaceId] as const,
  tasks: (workspaceId: string) => ["tasks", workspaceId] as const,
  taskDetail: (workspaceId: string, key: string) => ["task-detail", workspaceId, key] as const,
  subtasks: (taskId: string) => ["task", taskId, "subtasks"] as const,
  comments: (taskId: string) => ["task", taskId, "comments"] as const,
  attachments: (taskId: string) => ["task", taskId, "attachments"] as const,
  activity: (taskId: string) => ["task", taskId, "activity"] as const,
  extras: (taskId: string) => ["task", taskId, "extras"] as const,
  timeLogs: (workspaceId: string, start: string, end: string) => ["time-logs", workspaceId, start, end] as const,
  timeLogsUser: (workspaceId: string, userId: string, start: string, end: string) =>
    ["time-logs", workspaceId, userId, start, end] as const,
  timeLogsTask: (taskId: string) => ["time-logs", "task", taskId] as const,
  blockers: (workspaceId: string, cycleId: string) => ["blockers", workspaceId, cycleId] as const,
  standups: (workspaceId: string, date: string) => ["standups", workspaceId, date] as const,
  standupHistory: (workspaceId: string, userId: string) => ["standup-history", workspaceId, userId] as const,
  plan: (workspaceId: string, userId: string, date: string) => ["plan", workspaceId, userId, date] as const,
  timer: (userId: string) => ["timer", userId] as const,
};
