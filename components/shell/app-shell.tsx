import type { ReactNode } from "react";
import { MobileTabBar } from "./mobile-tab-bar";
import { Sidebar } from "./sidebar";
import { Topbar } from "./topbar";

export function AppShell({ workspaceName, children }: { workspaceName: string; children: ReactNode }) {
  return (
    <div className="bg-blobs flex min-h-dvh">
      <Sidebar workspaceName={workspaceName} />
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar />
        <main className="flex-1 px-4 pb-28 pt-6 md:px-8 md:pb-10">{children}</main>
      </div>
      <MobileTabBar />
    </div>
  );
}
