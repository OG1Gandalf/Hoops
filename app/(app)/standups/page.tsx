import type { Metadata } from "next";
import { MessagesSquare } from "lucide-react";
import { ComingSoon } from "@/components/fun/coming-soon";

export const metadata: Metadata = { title: "Standups" };

export default function StandupsPage() {
  return (
    <ComingSoon
      icon={MessagesSquare}
      title="Standups"
      phase={4}
      blurb="Daily Yesterday / Today / Blockers check-ins for the whole crew."
    />
  );
}
