import type { Metadata } from "next";
import { ComingSoon } from "@/components/fun/coming-soon";

export const metadata: Metadata = { title: "Reports" };

export default function ReportsPage() {
  return (
    <ComingSoon
      emoji="📊"
      title="Reports"
      phase={5}
      blurb="Workload, delivery and hours per client, in colour."
    />
  );
}
