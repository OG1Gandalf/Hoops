import { describe, expect, it } from "vitest";

/** Mirrors getWorkspaceAndTeam selection rules for unit coverage. */
function pickWorkspaceId(
  membershipIdsOldestFirst: string[],
  preferredCookie: string | null,
): string | null {
  if (membershipIdsOldestFirst.length === 0) return null;
  if (preferredCookie && membershipIdsOldestFirst.includes(preferredCookie)) {
    return preferredCookie;
  }
  return membershipIdsOldestFirst[0] ?? null;
}

describe("workspace selection", () => {
  it("keeps the original team when a newer empty team exists and no cookie is set", () => {
    const original = "00000000-0000-4000-8000-000000000001";
    const newer = "e6566923-4692-455f-957d-8cbb89dcc39e";
    expect(pickWorkspaceId([original, newer], null)).toBe(original);
  });

  it("honors an explicit switch cookie", () => {
    const original = "ws-old";
    const newer = "ws-new";
    expect(pickWorkspaceId([original, newer], newer)).toBe(newer);
  });

  it("ignores a stale cookie that is not a membership", () => {
    expect(pickWorkspaceId(["ws-a", "ws-b"], "ws-gone")).toBe("ws-a");
  });
});
