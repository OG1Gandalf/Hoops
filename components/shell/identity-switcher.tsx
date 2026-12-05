"use client";

import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Skeleton } from "@/components/ui/skeleton";
import { useIdentity } from "@/components/identity/identity-provider";
import { PersonAvatar } from "@/components/identity/person-avatar";

/** Stand-in for login while the app is open: pick who you are. */
export function IdentitySwitcher() {
  const { team, me, ready, setMe } = useIdentity();

  if (!ready || !me) return <Skeleton className="size-10 rounded-full" />;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button variant="ghost" className="h-10 gap-2 rounded-full px-0.5 sm:pr-3" aria-label="Switch person" />
        }
      >
        <PersonAvatar person={me} className="size-10" />
        <span className="hidden min-w-0 text-left leading-tight lg:block">
          <span className="block truncate text-sm font-semibold">{me.full_name.split(" ")[0]}</span>
          <span className="block truncate text-xs text-muted-foreground">{me.emoji_status ?? me.role_title}</span>
        </span>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64">
        <DropdownMenuGroup>
          <p className="px-2 py-1.5 text-xs font-semibold text-muted-foreground">Who are you? 👋</p>
          {team.map((member) => (
            <DropdownMenuItem key={member.id} onClick={() => setMe(member.id)} className="gap-2.5">
              <PersonAvatar person={member} size="sm" />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-medium">{member.full_name}</span>
                <span className="block truncate text-xs text-muted-foreground">{member.role_title}</span>
              </span>
              {member.id === me.id ? <Check className="size-4 text-primary" /> : null}
            </DropdownMenuItem>
          ))}
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <p className="px-2 py-1.5 text-xs text-muted-foreground">
          No login yet: this just tells the app whose day to show.
        </p>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
