import type { Metadata } from "next";
import { ListTodo } from "lucide-react";
import { ComingSoon } from "@/components/fun/coming-soon";

export const metadata: Metadata = { title: "Backlog" };

export default function BacklogPage() {
  return (
    <ComingSoon
      icon={ListTodo}
      title="Backlog"
      phase={3}
      blurb="Rank ideas and unplanned tasks, then pull them into a Weekly Cycle."
    />
  );
}
