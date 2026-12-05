"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/button";

export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="bg-blobs grid min-h-dvh place-items-center p-6 text-center">
      <div className="max-w-md space-y-4">
        <div aria-hidden className="text-6xl">🎞️</div>
        <h1 className="text-2xl font-extrabold tracking-tight">Oops, our editor dropped the footage</h1>
        <p className="text-muted-foreground">Something went wrong on our side. Give it another try.</p>
        {error instanceof Error ? (
          <p className="rounded-lg bg-muted p-3 text-left text-xs text-muted-foreground">{error.message}</p>
        ) : null}
        <Button onClick={() => retry()}>Try again</Button>
      </div>
    </div>
  );
}
