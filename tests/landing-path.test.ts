import { describe, expect, test } from "bun:test";
import { landingPathSchema, pathOnly } from "../src/lib/landing-path";

describe("pathOnly", () => {
  test("drops the query string and fragment", () => {
    expect(pathOnly("/en?utm_source=survey&fbclid=abc")).toBe("/en");
    expect(pathOnly("/es#waitlist")).toBe("/es");
    expect(pathOnly("/sr?gtm_debug=1#faq")).toBe("/sr");
  });

  test("keeps a plain path", () => {
    expect(pathOnly("/en")).toBe("/en");
    expect(pathOnly("/en/privacy")).toBe("/en/privacy");
  });
});

describe("landingPathSchema", () => {
  test("strips the query on the server", () => {
    expect(landingPathSchema.parse("/en?gclid=x&qa=1")).toBe("/en");
  });

  test("keeps null, and turns an empty path into null", () => {
    expect(landingPathSchema.parse(null)).toBeNull();
    expect(landingPathSchema.parse("?qa=1")).toBeNull();
  });
});
