import type { Metadata } from "next";
import { ComingSoon } from "@/components/fun/coming-soon";

export const metadata: Metadata = { title: "Settings" };

export default function SettingsPage() {
  return (
    <ComingSoon
      emoji="⚙️"
      title="Settings"
      phase={5}
      blurb="Workspace, workflow columns, clients, projects and trash."
    />
  );
}
