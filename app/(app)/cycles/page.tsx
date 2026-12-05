import type { Metadata } from "next";
import { ComingSoon } from "@/components/fun/coming-soon";

export const metadata: Metadata = { title: "Weekly Cycle" };

export default function WeeklyCyclePage() {
  return (
    <ComingSoon
      emoji="🚀"
      title="Weekly Cycle"
      phase={3}
      blurb="Plan the week, watch the burndown, and celebrate when it's shipped."
    />
  );
}
