import { describe, expect, it } from "vitest";
import { isMissingRelation } from "./missing";

describe("isMissingRelation", () => {
  it("detects PostgREST and Postgres missing-table codes", () => {
    expect(isMissingRelation({ code: "PGRST205" })).toBe(true);
    expect(isMissingRelation({ code: "42P01" })).toBe(true);
  });

  it("detects common missing-table messages", () => {
    expect(isMissingRelation({ message: 'relation "public.email_outbox" does not exist' })).toBe(true);
    expect(isMissingRelation({ message: "Could not find the table 'public.email_outbox' in the schema cache" })).toBe(
      true,
    );
  });

  it("returns false for unrelated errors", () => {
    expect(isMissingRelation(null)).toBe(false);
    expect(isMissingRelation({ code: "42501", message: "permission denied" })).toBe(false);
  });
});
