import { afterEach, describe, expect, it, vi } from "vitest";

describe("getEmailConfig / connection status", () => {
  afterEach(() => {
    vi.resetModules();
    vi.unstubAllEnvs();
  });

  it("treats email as off when RESEND_API_KEY is missing", async () => {
    vi.stubEnv("RESEND_API_KEY", "");
    vi.stubEnv("EMAIL_FROM", "");
    const { getEmailConfig } = await import("./config");
    const { getEmailConnectionStatus } = await import("./connection-status");
    const config = getEmailConfig();
    expect(config.configured).toBe(false);
    expect(config.from).toContain("onboarding@resend.dev");
    expect(getEmailConnectionStatus().status).toBe("not_connected");
    expect(getEmailConnectionStatus().label).toBe("Not connected");
  });

  it("auto-enables when RESEND_API_KEY is set and defaults to shared sender test mode", async () => {
    vi.stubEnv("RESEND_API_KEY", "re_test_key");
    vi.stubEnv("EMAIL_FROM", "");
    const { getEmailConfig } = await import("./config");
    const { getEmailConnectionStatus } = await import("./connection-status");
    expect(getEmailConfig().configured).toBe(true);
    expect(getEmailConfig().usingSharedSender).toBe(true);
    expect(getEmailConnectionStatus().status).toBe("test_mode");
  });

  it("reports connected when a custom EMAIL_FROM is set with a key", async () => {
    vi.stubEnv("RESEND_API_KEY", "re_test_key");
    vi.stubEnv("EMAIL_FROM", "Hoops <hello@mail.example.com>");
    const { getEmailConnectionStatus } = await import("./connection-status");
    expect(getEmailConnectionStatus().status).toBe("connected");
    expect(getEmailConnectionStatus().label).toBe("Connected");
  });
});
