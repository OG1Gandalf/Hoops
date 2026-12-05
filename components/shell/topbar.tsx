"use client";

import { Bell, Search } from "lucide-react";
import { toast } from "sonner";
import { openCommandPalette } from "@/components/command/command-palette";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { IdentitySwitcher } from "./identity-switcher";
import { Logo } from "./logo";
import { ThemeToggle } from "./theme-toggle";

export function Topbar() {
  return (
    <header className="sticky top-0 z-30 flex h-16 items-center gap-2 border-b border-border bg-background/80 px-4 backdrop-blur md:px-8">
      <Logo showName={false} className="md:hidden" />

      <button
        type="button"
        onClick={openCommandPalette}
        className="ml-1 flex h-10 min-w-0 flex-1 items-center gap-2 rounded-xl border border-input bg-card px-3 text-sm text-muted-foreground outline-none transition-colors hover:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 md:w-96 md:max-w-md md:flex-none"
      >
        <Search className="size-4 shrink-0" aria-hidden />
        <span className="truncate">Search or jump to…</span>
        <kbd className="ml-auto hidden rounded-md border border-border bg-muted px-1.5 py-0.5 font-sans text-[0.7rem] font-semibold md:block">
          ⌘K
        </kbd>
      </button>

      <div className="ml-auto flex items-center gap-1">
        <Tooltip>
          <TooltipTrigger
            render={
              <Button
                variant="ghost"
                size="icon"
                aria-label="Notifications"
                onClick={() => toast("Notifications arrive in a later phase 🔔")}
              />
            }
          >
            <Bell className="size-[1.15rem]" />
          </TooltipTrigger>
          <TooltipContent>Notifications</TooltipContent>
        </Tooltip>
        <ThemeToggle />
        <IdentitySwitcher />
      </div>
    </header>
  );
}
