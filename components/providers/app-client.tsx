"use client";

import { Suspense, type ReactNode } from "react";
import { CommandPalette } from "@/components/command/command-palette";
import { GlobalShortcuts } from "@/components/command/global-shortcuts";
import { XpFloater } from "@/components/fun/xp-floater";
import { IdentityProvider } from "@/components/identity/identity-provider";
import { NewTaskProvider } from "@/components/task/new-task-provider";
import { TaskDrawer } from "@/components/task/task-drawer";
import { TimerProvider } from "@/components/time/timer-provider";
import { useRealtimeSync } from "@/lib/hooks/use-realtime-sync";
import type { TeamMember, Workspace } from "@/lib/types";
import { QueryProvider } from "./query-provider";

function RealtimeMount() {
  useRealtimeSync();
  return null;
}

/** Everything interactive that wraps the app: data cache, identity, realtime, drawer, palette. */
export function AppClient({ workspace, team, children }: { workspace: Workspace; team: TeamMember[]; children: ReactNode }) {
  return (
    <QueryProvider>
      <IdentityProvider workspace={workspace} team={team}>
        <NewTaskProvider>
          <TimerProvider>
            <RealtimeMount />
            {children}
            <Suspense fallback={null}>
              <TaskDrawer />
              <CommandPalette />
            </Suspense>
            <GlobalShortcuts />
            <XpFloater />
          </TimerProvider>
        </NewTaskProvider>
      </IdentityProvider>
    </QueryProvider>
  );
}
