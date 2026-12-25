import { describe, expect, it } from "vitest";
import { LINKS, SITE_URL } from "@/config/links";
import { ALLOWED_HOSTS, SHARE_URL, isAllowedUrl, isCanonicalSiteUrl, resolveOutbound, withUtm } from "@/lib/links";

describe("link registry", () => {
  it("uses only https:// or mailto:", () => {
    for (const l of LINKS) expect(l.href, l.id).toMatch(/^(https:\/\/|mailto:)/);
  });

  it("has unique IDs", () => {
    expect(new Set(LINKS.map((l) => l.id)).size).toBe(LINKS.length);
  });

  it("contains every required destination", () => {
    const labels = LINKS.map((l) => l.label);
    for (const name of [
      "Portfolio", "HealthSync", "Space LifeSpan", "CalmWeb AI", "Real-AI-ze", "Left Aboard", "NocturneNight",
      "GitHub", "LinkedIn", "Email", "YouTube", "Dribbble", "Linktree", "Coffee Chat", "Weekly Newsletter",
    ]) expect(labels).toContain(name);
    expect(LINKS.find((l) => l.id === "email")?.href).toBe("mailto:aasrithj2012@gmail.com");
    expect(LINKS.find((l) => l.id === "portfolio")?.href).toBe("https://aasrithjangala.xyz");
  });

  it("passes validation for every entry", () => {
    for (const l of LINKS) expect(resolveOutbound(l), l.id).not.toBeNull();
  });
});

describe("isAllowedUrl", () => {
  it.each([
    "javascript:alert(1)",
    "data:text/html,<script>alert(1)</script>",
    "http://aasrithjangala.xyz",
    "https://evil.example.com",
    "https://aasrithjangala.xyz.evil.com",
    "https://user:pass@aasrithjangala.xyz",
    "https://aasrithjangala.xyz:8443",
    "mailto:someone@else.com",
    "mailto:aasrithj2012@gmail.com?bcc=someone@else.com",
    "mailto:aasrithj2012@gmail.com,someone@else.com",
    "https://github.com.evil.com/aasrithj",
    "  JAVASCRIPT:alert(1)",
    "//aasrithjangala.xyz",
    "not a url",
  ])("rejects %s", (url) => {
    expect(isAllowedUrl(url)).toBe(false);
  });

  it("accepts registry hosts and the registry email", () => {
    expect(isAllowedUrl("https://aasrithjangala.xyz/anything")).toBe(true);
    expect(isAllowedUrl("mailto:aasrithj2012@gmail.com")).toBe(true);
    expect(ALLOWED_HOSTS.has("aasrithjangala.xyz")).toBe(true);
  });
});

describe("resolveOutbound", () => {
  it.each(["javascript:alert(1)", "http://github.com/aasrithj", "https://evil.example.com"])("filters out %s", (href) => {
    expect(resolveOutbound({ href })).toBeNull();
  });
});

describe("withUtm", () => {
  it("adds utm_source=wallet_qr to https links", () => {
    expect(withUtm("https://aasrithjangala.xyz")).toBe("https://aasrithjangala.xyz/?utm_source=wallet_qr");
    expect(withUtm("https://github.com/a?tab=repos")).toBe("https://github.com/a?tab=repos&utm_source=wallet_qr");
  });

  it("overwrites an existing utm_source instead of duplicating", () => {
    expect(withUtm("https://aasrithjangala.xyz/?utm_source=x")).toBe("https://aasrithjangala.xyz/?utm_source=wallet_qr");
  });

  it("leaves mailto: unchanged", () => {
    expect(withUtm("mailto:aasrithj2012@gmail.com")).toBe("mailto:aasrithj2012@gmail.com");
  });

  it("tags the share URL", () => {
    expect(SHARE_URL).toBe(`${SITE_URL}/?utm_source=wallet_qr`);
  });
});

describe("isCanonicalSiteUrl", () => {
  it("accepts only the site origin", () => {
    expect(isCanonicalSiteUrl("https://aasrithjangala.xyz/wallet-assets/logo.png")).toBe(true);
    expect(isCanonicalSiteUrl("https://www.aasrithjangala.xyz")).toBe(false);
    expect(isCanonicalSiteUrl("http://aasrithjangala.xyz")).toBe(false);
  });
});
