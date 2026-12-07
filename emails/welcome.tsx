import { Text } from "@react-email/components";
import { CtaButton, EmailLayout, escapeText } from "./layout";

export type WelcomeEmailProps = {
  firstName: string;
  homeUrl: string;
};

export function WelcomeEmail({ firstName, homeUrl }: WelcomeEmailProps) {
  const name = escapeText(firstName || "there");
  return (
    <EmailLayout
      preview={`Welcome to Hoops, ${firstName || "there"}!`}
      footerReason="You received this because you created a Hoops account."
    >
      <Text style={{ color: "#0f172a", fontSize: 18, fontWeight: 800, margin: "0 0 12px" }}>
        Hi {name}, welcome to Hoops
      </Text>
      <Text style={{ color: "#334155", fontSize: 14, lineHeight: "22px", margin: "0 0 16px" }}>
        Hoops is where your team plans, ships and celebrates work together.
      </Text>
      <Text style={{ color: "#334155", fontSize: 14, lineHeight: "24px", margin: 0 }}>
        📋 See every task on the board
        <br />
        ☀️ Plan your day on My Day
        <br />
        🔥 Post a daily standup to keep your streak
      </Text>
      <CtaButton href={homeUrl} label="Open Hoops" />
      <Text style={{ color: "#64748b", fontSize: 13, margin: 0 }}>Questions? Just reply to this email.</Text>
    </EmailLayout>
  );
}

export function welcomeEmailText({ firstName, homeUrl }: WelcomeEmailProps): string {
  return [
    `Hi ${firstName || "there"}, welcome to Hoops — the place where your team plans, ships and celebrates work together.`,
    "",
    "Quick tips:",
    "- See every task on the board",
    "- Plan your day on My Day",
    "- Post a daily standup to keep your streak",
    "",
    `Open Hoops: ${homeUrl}`,
    "",
    "Questions? Just reply to this email.",
  ].join("\n");
}
