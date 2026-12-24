import { afterEach, describe, expect, it, vi } from "vitest";
import { b64, rsaKeyPair, selfSignedCert } from "../helpers/keys";

const SECRET_KEYS = [
  "GOOGLE_WALLET_ISSUER_ID",
  "GOOGLE_WALLET_CLASS_ID",
  "GOOGLE_SERVICE_ACCOUNT_EMAIL",
  "GOOGLE_WALLET_PRIVATE_KEY",
  "APPLE_PASS_TYPE_ID",
  "APPLE_TEAM_ID",
  "APPLE_WWDR_CERT_BASE64",
  "APPLE_SIGNER_CERT_BASE64",
  "APPLE_SIGNER_KEY_BASE64",
];

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

const clearEnv = () => SECRET_KEYS.forEach((k) => vi.stubEnv(k, ""));

describe("wallet routes without configuration", () => {
  it("POST /api/wallet/google returns 503 with no secrets", async () => {
    clearEnv();
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const { POST } = await import("@/app/api/wallet/google/route");
    const res = await POST();
    expect(res.status).toBe(503);
    expect(await res.json()).toEqual({ error: "Google Wallet is not configured" });
  });

  it("GET /api/wallet/apple returns 503", async () => {
    clearEnv();
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const { GET } = await import("@/app/api/wallet/apple/route");
    expect((await GET()).status).toBe(503);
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
    vi.stubEnv("GOOGLE_WALLET_PRIVATE_KEY", privateKey.replace(/\n/g, "\\n"));
    const { POST } = await import("@/app/api/wallet/google/route");
    const res = await POST();
    expect(res.status).toBe(200);
    const { url } = await res.json();
    expect(url).toMatch(/^https:\/\/pay\.google\.com\/gp\/v\/save\/[\w-]+\.[\w-]+\.[\w-]+$/);
  });

  it("GET /api/wallet/apple returns a pkpass with the right headers", async () => {
    const { certPem, keyPem } = selfSignedCert();
    vi.stubEnv("APPLE_PASS_TYPE_ID", "pass.xyz.aasrithjangala.card");
    vi.stubEnv("APPLE_TEAM_ID", "ABCDE12345");
    vi.stubEnv("APPLE_WWDR_CERT_BASE64", b64(certPem));
    vi.stubEnv("APPLE_SIGNER_CERT_BASE64", b64(certPem));
    vi.stubEnv("APPLE_SIGNER_KEY_BASE64", b64(keyPem));
    const { GET } = await import("@/app/api/wallet/apple/route");
    const res = await GET();
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("application/vnd.apple.pkpass");
    expect(res.headers.get("content-disposition")).toBe('attachment; filename="aasrith-jangala.pkpass"');
    const body = Buffer.from(await res.arrayBuffer());
    expect(body.subarray(0, 2).toString()).toBe("PK"); // zip magic
  });
});
