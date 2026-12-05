import { Skeleton } from "@/components/ui/skeleton";
import { LoadingMessage } from "@/components/fun/loading-message";

export function ShellSkeleton() {
  return (
    <div className="bg-blobs flex min-h-dvh">
      <div className="hidden w-64 shrink-0 space-y-3 border-r border-border bg-sidebar p-4 md:block">
        <Skeleton className="h-9 w-40" />
        {Array.from({ length: 8 }, (_, i) => (
          <Skeleton key={i} className="h-11 w-full rounded-xl" />
        ))}
      </div>
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex h-16 items-center gap-3 border-b border-border px-4 md:px-8">
          <Skeleton className="h-10 w-64 rounded-xl" />
          <Skeleton className="ml-auto h-9 w-24 rounded-xl" />
        </div>
        <div className="grid flex-1 place-items-center">
          <LoadingMessage />
        </div>
      </div>
    </div>
  );
}
