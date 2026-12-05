import type { MyDayData, MyDayTask } from "@/lib/queries/my-day";
import { cn } from "@/lib/utils";
import { TaskRow } from "./task-row";

type Group = { id: string; title: string; emoji: string; tone: string; tasks: MyDayTask[] };

function byDueDate(a: MyDayTask, b: MyDayTask) {
  return (a.dueDate ?? "9999").localeCompare(b.dueDate ?? "9999");
}

function groupTasks(tasks: MyDayTask[], data: MyDayData): Group[] {
  const open = tasks.filter((t) => t.statusCategory !== "done");
  const overdue = open.filter((t) => t.dueDate && t.dueDate < data.today);
  const dueToday = open.filter((t) => t.dueDate === data.today);
  const placed = new Set([...overdue, ...dueToday].map((t) => t.id));
  const thisCycle = open.filter((t) => !placed.has(t.id) && data.cycle && t.cycleId === data.cycle.id);
  thisCycle.forEach((t) => placed.add(t.id));
  const later = open.filter((t) => !placed.has(t.id));

  return [
    { id: "overdue", title: "Overdue", emoji: "🚨", tone: "text-overdue", tasks: overdue.sort(byDueDate) },
    { id: "today", title: "Due today", emoji: "⏰", tone: "text-soon", tasks: dueToday },
    { id: "cycle", title: "This cycle", emoji: "🚀", tone: "text-foreground", tasks: thisCycle.sort(byDueDate) },
    { id: "later", title: "Later", emoji: "🗓️", tone: "text-muted-foreground", tasks: later.sort(byDueDate) },
  ].filter((g) => g.tasks.length > 0);
}

export function MyTasks({ tasks, data }: { tasks: MyDayTask[]; data: MyDayData }) {
  const groups = groupTasks(tasks, data);

  if (groups.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-border bg-card/60 p-8 text-center">
        <div aria-hidden className="text-4xl">🤔</div>
        <p className="mt-2 font-bold">No tasks here… suspicious</p>
        <p className="text-sm text-muted-foreground">Nothing is assigned to you right now. Enjoy it while it lasts!</p>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {groups.map((group) => (
        <section key={group.id} aria-labelledby={`group-${group.id}`}>
          <h3 id={`group-${group.id}`} className={cn("mb-2 flex items-center gap-2 text-sm font-extrabold", group.tone)}>
            <span aria-hidden>{group.emoji}</span>
            {group.title}
            <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-bold tabular-nums text-muted-foreground">
              {group.tasks.length}
            </span>
          </h3>
          <ul className="space-y-2">
            {group.tasks.map((task) => (
              <TaskRow key={task.id} task={task} today={data.today} />
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
