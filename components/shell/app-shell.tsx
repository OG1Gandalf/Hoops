import type { ReactNode } from "react";
import { MobileTabBar } from "./mobile-tab-bar";
import { TopNav } from "./top-nav";

export function AppShell({ children }: { workspaceName: string; children: ReactNode }) {
  return (
    <div className="min-h-dvh">
      <TopNav />
      <main className="mx-auto w-full max-w-[1800px] px-4 pb-28 pt-2 md:px-8 md:pb-8">{children}</main>
      <MobileTabBar />
    </div>
  );
}
