import type { Metadata } from "next";
import { ComingSoon } from "@/components/fun/coming-soon";

export const metadata: Metadata = { title: "Team" };

export default function TeamPage() {
  return (
    <ComingSoon
      emoji="👯"
      title="Team"
      phase={5}
      blurb="Everyone on the crew, what they're working on, streaks and badges."
    />
  );
}
