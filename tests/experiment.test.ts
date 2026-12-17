// Run with `bun test`. Vectors from docs/soft_launch_tracking_spec.md §4.
import { describe, expect, test } from "bun:test";
import { fnv1a32 } from "../src/lib/fnv1a";
import { assignVariant } from "../src/lib/experiment";

describe("fnv1a32", () => {
  test("reference values", () => {
    expect(fnv1a32("a")).toBe(0xe40c292c);
    expect(fnv1a32("foobar")).toBe(0xbf9cf968);
  });
});

describe("assignVariant (soft_launch_aa_v1)", () => {
  const vectors = [
    ["00000000-0000-4000-8000-000000000000", 568656982, 6982, "A2"],
    ["11111111-1111-4111-8111-111111111111", 48412224, 2224, "A1"],
    ["3f2a9c1e-5b7d-4e8a-9c21-7d4e5f6a8b90", 485320662, 662, "A1"],
  ] as const;

  for (const [visitorId, hash, bucket, variant] of vectors) {
    test(visitorId, () => {
      expect(fnv1a32(`soft_launch_aa_v1:${visitorId}`)).toBe(hash);
      expect(hash % 10000).toBe(bucket);
      expect(assignVariant("soft_launch_aa_v1", visitorId, ["A1", "A2"], 0.5)).toBe(variant);
    });
  }
});
