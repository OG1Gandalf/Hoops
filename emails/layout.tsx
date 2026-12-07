import {
  Body,
  Container,
  Head,
  Hr,
  Html,
  Link,
  Preview,
  Section,
  Text,
} from "@react-email/components";
import type { ReactNode } from "react";

const brand = {
  bg: "#0f172a",
  card: "#ffffff",
  ink: "#0f172a",
  muted: "#64748b",
  accent: "#ea580c",
  border: "#e2e8f0",
};

export function EmailLayout({
  preview,
  children,
  footerReason,
  settingsUrl,
}: {
  preview: string;
  children: ReactNode;
  footerReason: string;
  settingsUrl?: string;
}) {
  return (
    <Html>
      <Head />
      <Preview>{preview}</Preview>
      <Body style={{ backgroundColor: "#f1f5f9", fontFamily: "ui-sans-serif, system-ui, sans-serif", margin: 0 }}>
        <Container style={{ margin: "32px auto", maxWidth: 520, padding: "0 16px" }}>
          <Section style={{ backgroundColor: brand.bg, borderRadius: "16px 16px 0 0", padding: "20px 24px" }}>
            <Text style={{ color: "#fff", fontSize: 20, fontWeight: 800, margin: 0 }}>Hoops</Text>
            <Text style={{ color: "#fdba74", fontSize: 12, margin: "4px 0 0" }}>Plan · Ship · Celebrate</Text>
          </Section>
          <Section
            style={{
              backgroundColor: brand.card,
              borderRadius: "0 0 16px 16px",
              border: `1px solid ${brand.border}`,
              borderTop: "none",
              padding: "28px 24px",
            }}
          >
            {children}
            <Hr style={{ borderColor: brand.border, margin: "28px 0 16px" }} />
            <Text style={{ color: brand.muted, fontSize: 12, lineHeight: "18px", margin: 0 }}>
              Hoops · {footerReason}
              {settingsUrl ? (
                <>
                  {" "}
                  ·{" "}
                  <Link href={settingsUrl} style={{ color: brand.accent }}>
                    Notification settings
                  </Link>
                </>
              ) : null}
            </Text>
          </Section>
        </Container>
      </Body>
    </Html>
  );
}

export function CtaButton({ href, label }: { href: string; label: string }) {
  return (
    <Section style={{ margin: "24px 0" }}>
      <Link
        href={href}
        style={{
          backgroundColor: brand.accent,
          borderRadius: 12,
          color: "#fff",
          display: "inline-block",
          fontSize: 14,
          fontWeight: 700,
          padding: "12px 20px",
          textDecoration: "none",
        }}
      >
        {label}
      </Link>
    </Section>
  );
}

export function escapeText(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
