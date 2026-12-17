// Run with `bun test`.
import { describe, expect, test } from "bun:test";
import { retryOnJwtClockSkew } from "../src/lib/supabase-retry";

const skew = { error: { code: "PGRST303" } };
const ok = { error: null };

describe("retryOnJwtClockSkew", () => {
  test("retries PGRST303 until it succeeds", async () => {
    const replies = [skew, ok];
    let calls = 0;
    const result = await retryOnJwtClockSkew("test", async () => replies[calls++] ?? ok);
    expect(result).toBe(ok);
    expect(calls).toBe(2);
  });

  test("gives up after three attempts", async () => {
    let calls = 0;
    const result = await retryOnJwtClockSkew("test", async () => (calls++, skew));
    expect(result).toBe(skew);
    expect(calls).toBe(3);
  });

  test("does not retry other errors", async () => {
    let calls = 0;
    const other = { error: { code: "23505" } };
    await retryOnJwtClockSkew("test", async () => (calls++, other));
    expect(calls).toBe(1);
  });
});
