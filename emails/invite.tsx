import { Text } from "@react-email/components";
import { CtaButton, EmailLayout, escapeText } from "./layout";

export type InviteEmailProps = {
  inviterName: string;
  workspaceName: string;
  role: string;
  inviteUrl: string;
  expiresAtLabel: string;
};

export function InviteEmail(props: InviteEmailProps) {
  const inviter = escapeText(props.inviterName);
  const workspace = escapeText(props.workspaceName);
  const role = escapeText(props.role);
  return (
    <EmailLayout
      preview={`${props.inviterName} invited you to join ${props.workspaceName} on Hoops`}
      footerReason="You received this because someone invited this email to Hoops."
    >
      <Text style={{ color: "#0f172a", fontSize: 18, fontWeight: 800, margin: "0 0 12px" }}>
        You&apos;re invited to {workspace}
      </Text>
      <Text style={{ color: "#334155", fontSize: 14, lineHeight: "22px", margin: "0 0 8px" }}>
        <strong>{inviter}</strong> invited you to join <strong>{workspace}</strong> on Hoops as a{" "}
        <strong>{role}</strong>.
      </Text>
      <Text style={{ color: "#64748b", fontSize: 13, margin: "0 0 8px" }}>
        This link expires on {escapeText(props.expiresAtLabel)}.
      </Text>
      <CtaButton href={props.inviteUrl} label="Join the team" />
      <Text style={{ color: "#64748b", fontSize: 12, margin: 0 }}>
        If you weren&apos;t expecting this, you can ignore this email.
      </Text>
    </EmailLayout>
  );
}

export function inviteEmailText(props: InviteEmailProps): string {
  return [
    `${props.inviterName} invited you to join ${props.workspaceName} on Hoops as a ${props.role}.`,
    "",
    `Join the team: ${props.inviteUrl}`,
    `This link expires on ${props.expiresAtLabel}.`,
    "",
    "If you weren't expecting this, you can ignore this email.",
  ].join("\n");
}
