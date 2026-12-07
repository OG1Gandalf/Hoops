import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const getUser = vi.fn();
const rpc = vi.fn();

vi.mock("@/lib/supabase/server", () => ({
  createServerSupabase: async () => ({
    auth: { getUser },
    rpc,
  }),
  createServiceSupabase: () => ({
    from: () => ({
      select: () => ({
        eq: () => ({
          maybeSingle: async () => ({ data: { id: "p1", email: "admin@example.com", full_name: "Admin" }, error: null }),
        }),
      }),
    }),
  }),
}));

vi.mock("@/lib/email/outbox", () => ({
  enqueueAndAttemptSend: vi.fn(async () => ({ queued: true, sent: true, skipped: false })),
  processPendingOutbox: vi.fn(async () => ({ processed: 0, sent: 0 })),
}));

vi.mock("@/lib/email/render", () => ({
  renderTestEmail: vi.fn(async () => ({ subject: "t", html: "<p>t</p>", text: "t" })),
  renderInviteEmail: vi.fn(),
  renderWelcomeEmail: vi.fn(),
  renderTaskAssignedEmail: vi.fn(),
}));

describe("email admin guards", () => {
  beforeEach(() => {
    vi.resetModules();
    getUser.mockReset();
    rpc.mockReset();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("rejects non-admin callers for the email panel", async () => {
    getUser.mockResolvedValue({ data: { user: { id: "u1" } } });
    rpc.mockImplementation(async (name: string) => {
      if (name === "is_workspace_admin") return { data: false, error: null };
      return { data: null, error: null };
    });
    const { getEmailAdminPanel } = await import("./email");
    const res = await getEmailAdminPanel("ws-1");
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.error).toMatch(/owners and admins/i);
  });

  it("rejects non-admin callers for send test email", async () => {
    getUser.mockResolvedValue({ data: { user: { id: "u1" } } });
    rpc.mockResolvedValue({ data: false, error: null });
    const { sendTestEmailToMe } = await import("./email");
    const res = await sendTestEmailToMe("ws-1");
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.error).toMatch(/owners and admins/i);
  });
});
