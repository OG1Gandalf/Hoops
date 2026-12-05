import type { Metadata } from "next";
import { ComingSoon } from "@/components/fun/coming-soon";

export const metadata: Metadata = { title: "Time" };

export default function TimePage() {
  return (
    <ComingSoon
      emoji="⏱️"
      title="Time"
      phase={4}
      blurb="Timers, manual logs and the weekly timesheet."
    />
  );
}
