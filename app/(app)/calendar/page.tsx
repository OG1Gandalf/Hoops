import type { Metadata } from "next";
import { ComingSoon } from "@/components/fun/coming-soon";

export const metadata: Metadata = { title: "Calendar" };

export default function CalendarPage() {
  return (
    <ComingSoon
      emoji="📅"
      title="Calendar"
      phase={5}
      blurb="The content calendar by publish date, plus the team's weekly schedule."
    />
  );
}
