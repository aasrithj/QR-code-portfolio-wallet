import { afterEach, describe, expect, it, vi } from "vitest";
import { b64, passCertChain, rsaKeyPair } from "../helpers/keys";

const SECRET_KEYS = [
  "GOOGLE_WALLET_ISSUER_ID",
  "GOOGLE_WALLET_CLASS_ID",
  "GOOGLE_SERVICE_ACCOUNT_EMAIL",
  "GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY",
  "APPLE_PASS_TYPE_ID",
  "APPLE_TEAM_ID",
  "APPLE_WWDR_CERT_PEM",
  "APPLE_PASS_CERT_PEM",
  "APPLE_PASS_KEY_PEM",
];

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

const post = (body?: string) => new Request("https://aasrithjangala.xyz/api/wallet/google", { method: "POST", body });
const get = (query = "") => new Request(`https://aasrithjangala.xyz/api/wallet/apple${query}`);

const clearEnv = () => SECRET_KEYS.forEach((k) => vi.stubEnv(k, ""));

describe("wallet routes without configuration", () => {
  it("POST /api/wallet/google returns 503 with no secrets", async () => {
    clearEnv();
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const { POST } = await import("@/app/api/wallet/google/route");
    const res = await POST(post());
    expect(res.status).toBe(503);
    expect(await res.json()).toEqual({ error: "Google Wallet is not configured" });
  });

  it("GET /api/wallet/apple returns 503", async () => {
    clearEnv();
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const { GET } = await import("@/app/api/wallet/apple/route");
    expect((await GET(get())).status).toBe(503);
  });

  it("GET /api/wallet/status reports false/false", async () => {
    clearEnv();
    const { GET } = await import("@/app/api/wallet/status/route");
    expect(await GET().json()).toEqual({ google: false, apple: false });
  });
});

describe("wallet routes with configuration", () => {
  it("POST /api/wallet/google returns a save URL", async () => {
    const { privateKey } = rsaKeyPair();
    vi.stubEnv("GOOGLE_WALLET_ISSUER_ID", "3388000000012345678");
    vi.stubEnv("GOOGLE_WALLET_CLASS_ID", "card");
    vi.stubEnv("GOOGLE_SERVICE_ACCOUNT_EMAIL", "s@p.iam.gserviceaccount.com");
    // Single-line form with literal \n, as stored in most hosting dashboards.
    vi.stubEnv("GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY", privateKey.replace(/\n/g, "\\n"));
    const { POST } = await import("@/app/api/wallet/google/route");
    const res = await POST(post());
    expect(res.status).toBe(200);
    const { url } = await res.json();
    expect(url).toMatch(/^https:\/\/pay\.google\.com\/gp\/v\/save\/[\w-]+\.[\w-]+\.[\w-]+$/);
  });

  it("GET /api/wallet/apple returns a pkpass with the right headers", async () => {
    const { wwdrPem, certPem, keyPem } = passCertChain();
    vi.stubEnv("APPLE_PASS_TYPE_ID", "pass.xyz.aasrithjangala.card");
    vi.stubEnv("APPLE_TEAM_ID", "ABCDE12345");
    vi.stubEnv("APPLE_WWDR_CERT_PEM", b64(wwdrPem));
    vi.stubEnv("APPLE_PASS_CERT_PEM", b64(certPem));
    vi.stubEnv("APPLE_PASS_KEY_PEM", keyPem.replace(/\n/g, "\\n"));
    const { GET } = await import("@/app/api/wallet/apple/route");
    const res = await GET(get());
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("application/vnd.apple.pkpass");
    expect(res.headers.get("content-disposition")).toBe('attachment; filename="aasrith-card.pkpass"');
    const body = Buffer.from(await res.arrayBuffer());
    expect(body.subarray(0, 2).toString()).toBe("PK"); // zip magic
  });
});

describe("request validation", () => {
  it.each(['{"barcode":{"value":"https://evil.example.com"}}', "[]", "null", "not json", `{"x":"${"a".repeat(2000)}"}`])(
    "POST /api/wallet/google rejects body %.40s",
    async (body) => {
      const { POST } = await import("@/app/api/wallet/google/route");
      expect((await POST(post(body))).status).toBe(400);
    },
  );

  it("POST /api/wallet/google accepts {}", async () => {
    clearEnv();
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const { POST } = await import("@/app/api/wallet/google/route");
    expect((await POST(post("{}"))).status).toBe(503); // past validation, then unconfigured
  });

  it.each(["?url=https://evil.example.com", "?utm_source=other", "?utm_source=wallet_qr&utm_source=wallet_qr"])(
    "GET /api/wallet/apple rejects %s",
    async (query) => {
      const { GET } = await import("@/app/api/wallet/apple/route");
      expect((await GET(get(query))).status).toBe(400);
    },
  );
});

describe("google JWT length", () => {
  it("returns a specific 500 without leaking the token", async () => {
    vi.stubEnv("GOOGLE_WALLET_ISSUER_ID", "3388000000012345678");
    vi.stubEnv("GOOGLE_WALLET_CLASS_ID", "c".repeat(1000));
    vi.stubEnv("GOOGLE_SERVICE_ACCOUNT_EMAIL", "s@p.iam.gserviceaccount.com");
    vi.stubEnv("GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY", rsaKeyPair().privateKey);
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    const { POST } = await import("@/app/api/wallet/google/route");
    const res = await POST(post());
    expect(res.status).toBe(500);
    expect(await res.json()).toEqual({ error: "Google Wallet pass is too large" });
    expect(log.mock.calls.flat().join(" ")).not.toContain("eyJ");
  });
});

describe("environment names", () => {
  it("still reads the names used before the rename", async () => {
    clearEnv();
    vi.stubEnv("GOOGLE_WALLET_ISSUER_ID", "3388000000012345678");
    vi.stubEnv("GOOGLE_SERVICE_ACCOUNT_EMAIL", "s@p.iam.gserviceaccount.com");
    vi.stubEnv("GOOGLE_WALLET_PRIVATE_KEY", rsaKeyPair().privateKey);
    const { getGoogleWalletEnv } = await import("@/server/env");
    expect(getGoogleWalletEnv().GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY).toContain("BEGIN PRIVATE KEY");
    expect(getGoogleWalletEnv().GOOGLE_WALLET_CLASS_ID).toBe("aasrith_business_card");
  });
});
