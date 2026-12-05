import type { Metadata } from "next";
import { ComingSoon } from "@/components/fun/coming-soon";

export const metadata: Metadata = { title: "Standups" };

export default function StandupsPage() {
  return (
    <ComingSoon
      emoji="💬"
      title="Standups"
      phase={4}
      blurb="Daily Yesterday / Today / Blockers check-ins for the whole crew."
    />
  );
}
