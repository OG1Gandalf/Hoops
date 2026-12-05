import type { Metadata } from "next";
import { Users } from "lucide-react";
import { ComingSoon } from "@/components/fun/coming-soon";

export const metadata: Metadata = { title: "Team" };

export default function TeamPage() {
  return (
    <ComingSoon
      icon={Users}
      title="Team"
      phase={5}
      blurb="Everyone on the crew, what they're working on, streaks and badges."
    />
  );
}
