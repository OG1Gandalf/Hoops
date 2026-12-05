import { Card, CardContent } from "@/components/ui/card";

export function StandupCard({ posted }: { posted: boolean }) {
  return (
    <Card className={posted ? "bg-done/10 ring-1 ring-done/30" : "bg-gradient-to-br from-violet-500/10 via-card to-pink-500/10"}>
      <CardContent className="flex items-center gap-4">
        <div aria-hidden className="text-4xl">
          {posted ? "✅" : "📝"}
        </div>
        <div className="leading-snug">
          <p className="font-extrabold">{posted ? "Today's standup is posted" : "Today's standup isn't posted yet"}</p>
          <p className="text-sm text-muted-foreground">
            {posted
              ? "Nice, your team can see what you're up to."
              : "The quick Yesterday / Today / Blockers form arrives in Phase 4."}
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
