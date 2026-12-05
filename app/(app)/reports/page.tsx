import type { Metadata } from "next";
import { ChartColumn } from "lucide-react";
import { ComingSoon } from "@/components/fun/coming-soon";

export const metadata: Metadata = { title: "Reports" };

export default function ReportsPage() {
  return (
    <ComingSoon
      icon={ChartColumn}
      title="Reports"
      phase={5}
      blurb="Workload, delivery and hours per client, in colour."
    />
  );
}
