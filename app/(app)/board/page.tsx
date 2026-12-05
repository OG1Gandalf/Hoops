import type { Metadata } from "next";
import { ComingSoon } from "@/components/fun/coming-soon";

export const metadata: Metadata = { title: "Board" };

export default function BoardPage() {
  return (
    <ComingSoon
      emoji="🗂️"
      title="Board"
      phase={2}
      blurb="Your Kanban boards: drag cards across Ideas → Shoot → Editing → Published, with live updates and confetti."
    />
  );
}
