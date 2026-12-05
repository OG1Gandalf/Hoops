import { cn } from "@/lib/utils";

export function Logo({ showName = true, className }: { showName?: boolean; className?: string }) {
  return (
    <span className={cn("flex items-center gap-2.5", className)}>
      <span
        aria-hidden
        className="grid size-9 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-violet-500 to-pink-500 text-lg shadow-sm"
      >
        🎬
      </span>
      {showName ? <span className="text-base font-extrabold tracking-tight">Crew Board</span> : null}
    </span>
  );
}
