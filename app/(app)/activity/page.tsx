import type { Metadata } from "next";
import { Activity } from "lucide-react";
import { ComingSoon } from "@/components/fun/coming-soon";

export const metadata: Metadata = { title: "Activity" };

export default function ActivityPage() {
  return (
    <ComingSoon
      icon={Activity}
      title="Activity"
      phase={5}
      blurb="A permanent log of who did what and when."
    />
  );
}
