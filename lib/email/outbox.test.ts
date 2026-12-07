import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const insertMaybeSingle = vi.fn();
const updateEq = vi.fn();
const selectChain = {
  eq: vi.fn(),
  lt: vi.fn(),
  order: vi.fn(),
  limit: vi.fn(),
};

vi.mock("@/lib/supabase/server", () => ({
  createServiceSupabase: () => ({
    from: (table: string) => {
      if (table !== "email_outbox") throw new Error(`unexpected table ${table}`);
      return {
        insert: () => ({
          select: () => ({
            maybeSingle: insertMaybeSingle,
          }),
        }),
        update: () => ({
          eq: updateEq,
        }),
        select: () => selectChain,
      };
    },
  }),
}));

const sendMock = vi.fn();
vi.mock("./resend-provider", () => ({
  createResendProvider: () => ({ send: sendMock }),
}));

describe("enqueueAndAttemptSend", () => {
  beforeEach(() => {
    vi.resetModules();
    insertMaybeSingle.mockReset();
    updateEq.mockReset();
    sendMock.mockReset();
    selectChain.eq.mockReset();
    selectChain.lt.mockReset();
    selectChain.order.mockReset();
    selectChain.limit.mockReset();
    selectChain.eq.mockReturnValue(selectChain);
    selectChain.lt.mockReturnValue(selectChain);
    selectChain.order.mockReturnValue(selectChain);
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("does not crash when the outbox table is missing", async () => {
    vi.stubEnv("RESEND_API_KEY", "re_test");
    insertMaybeSingle.mockResolvedValue({
      data: null,
      error: { code: "PGRST205", message: "Could not find the table" },
    });
    const { enqueueAndAttemptSend } = await import("./outbox");
    const outcome = await enqueueAndAttemptSend({
      workspaceId: "ws",
      toEmail: "a@example.com",
      eventType: "test",
      subject: "Hi",
      html: "<p>Hi</p>",
      text: "Hi",
    });
    expect(outcome.queued).toBe(false);
    expect(outcome.skipped).toBe(true);
    expect(outcome.reason).toBe("table_missing");
    expect(sendMock).not.toHaveBeenCalled();
  });

  it("queues as pending and does not throw when no API key is configured", async () => {
    vi.stubEnv("RESEND_API_KEY", "");
    insertMaybeSingle.mockResolvedValue({ data: { id: "row-1", attempts: 0 }, error: null });
    const { enqueueAndAttemptSend } = await import("./outbox");
    const outcome = await enqueueAndAttemptSend({
      workspaceId: "ws",
      toEmail: "a@example.com",
      eventType: "invite",
      subject: "Invite",
      html: "<p>Invite</p>",
      text: "Invite",
    });
    expect(outcome.queued).toBe(true);
    expect(outcome.sent).toBe(false);
    expect(outcome.reason).toBe("not_configured");
    expect(sendMock).not.toHaveBeenCalled();
  });

  it("keeps the user flow successful when the provider fails", async () => {
    vi.stubEnv("RESEND_API_KEY", "re_test");
    insertMaybeSingle.mockResolvedValue({ data: { id: "row-2", attempts: 0 }, error: null });
    updateEq.mockResolvedValue({ data: null, error: null });
    sendMock.mockResolvedValue({ ok: false, retryable: true, error: "provider down" });
    const { enqueueAndAttemptSend } = await import("./outbox");
    const outcome = await enqueueAndAttemptSend({
      workspaceId: "ws",
      toEmail: "a@example.com",
      eventType: "task_assigned",
      subject: "Task",
      html: "<p>Task</p>",
      text: "Task",
    });
    expect(outcome.queued).toBe(true);
    expect(outcome.sent).toBe(false);
    expect(outcome.reason).toBe("provider down");
  });
});

describe("processPendingOutbox", () => {
  beforeEach(() => {
    vi.resetModules();
    selectChain.eq.mockReturnValue(selectChain);
    selectChain.lt.mockReturnValue(selectChain);
    selectChain.order.mockReturnValue(selectChain);
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("returns quietly when the table is missing", async () => {
    vi.stubEnv("RESEND_API_KEY", "re_test");
    selectChain.limit.mockResolvedValue({
      data: null,
      error: { code: "42P01", message: 'relation "email_outbox" does not exist' },
    });
    const { processPendingOutbox } = await import("./outbox");
    await expect(processPendingOutbox()).resolves.toEqual({ processed: 0, sent: 0 });
  });
});
