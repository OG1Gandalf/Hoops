"use client";

import { format, parseISO } from "date-fns";
import { useIdentity } from "@/components/identity/identity-provider";
import { Skeleton } from "@/components/ui/skeleton";
import type { MyDayData } from "@/lib/queries/my-day";
import { greetingFor } from "@/lib/utils/dates";
import { MyTasks } from "./my-tasks";
import { StandupCard } from "./standup-card";
import { TeamPulse } from "./team-pulse";
import { ThisWeek } from "./this-week";

export function MyDayView({ data }: { data: MyDayData }) {
  const { me, team, ready } = useIdentity();

  if (!ready || !me) return <MyDaySkeleton />;

  const greeting = greetingFor(data.hour);
  const myTasks = data.tasks.filter((t) => t.assigneeId === me.id);

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight md:text-3xl">
            {greeting.text}, {me.full_name.split(" ")[0]} <span aria-hidden>{greeting.emoji}</span>
          </h1>
          <p className="mt-1 text-sm font-medium text-muted-foreground">
            {format(parseISO(data.today), "EEEE, d MMMM")}
          </p>
        </div>
        <p
          className="rounded-full bg-card px-3.5 py-1.5 text-sm font-bold shadow-xs ring-1 ring-border"
          title="Consecutive workdays with a standup"
        >
          <span aria-hidden>🔥</span> {me.current_streak}-day streak
        </p>
      </header>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <StandupCard posted={data.standupUserIds.includes(me.id)} />
          <section aria-labelledby="my-tasks-heading" className="space-y-3">
            <h2 id="my-tasks-heading" className="text-lg font-extrabold">
              My tasks
            </h2>
            <MyTasks tasks={myTasks} data={data} />
          </section>
        </div>
        <div className="space-y-6">
          <ThisWeek data={data} myMinutes={data.minutesThisWeek[me.id] ?? 0} />
          <TeamPulse team={team} standupUserIds={data.standupUserIds} />
        </div>
      </div>
    </div>
  );
}

export function MyDaySkeleton() {
  return (
    <div className="mx-auto max-w-6xl space-y-6" aria-busy="true">
      <div className="space-y-2">
        <Skeleton className="h-9 w-72" />
        <Skeleton className="h-4 w-40" />
      </div>
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <Skeleton className="h-24 rounded-xl" />
          {Array.from({ length: 4 }, (_, i) => (
            <Skeleton key={i} className="h-16 rounded-xl" />
          ))}
        </div>
        <div className="space-y-6">
          <Skeleton className="h-56 rounded-xl" />
          <Skeleton className="h-64 rounded-xl" />
        </div>
      </div>
    </div>
  );
}
