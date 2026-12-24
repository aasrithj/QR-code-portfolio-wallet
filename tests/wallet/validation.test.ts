import { describe, expect, it } from "vitest";
import { assertAllowedUrls } from "@/server/wallet/validation";

describe("assertAllowedUrls", () => {
  it("accepts registry URLs and plain text at any depth", () => {
    const pass = { a: [{ uri: "https://aasrithjangala.xyz/x" }], color: "rgb(1,2,3)", id: "338.card", n: 1, none: null };
    expect(() => assertAllowedUrls(pass)).not.toThrow();
    expect(() => assertAllowedUrls("mailto:aasrithj2012@gmail.com")).not.toThrow();
  });

  it.each(["https://evil.example.com", "http://aasrithjangala.xyz", "javascript:alert(1)", " data:text/html,x", "//evil.example.com"])(
    "rejects nested %s",
    (uri) => expect(() => assertAllowedUrls({ links: { uris: [{ uri }] } })).toThrow("not in the link registry"),
  );
});
