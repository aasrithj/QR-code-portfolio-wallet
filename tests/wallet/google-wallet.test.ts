import { decodeProtectedHeader, importSPKI, jwtVerify } from "jose";
import { describe, expect, it } from "vitest";
import type { GoogleWalletEnv } from "@/server/env";
import {
  GOOGLE_JWT_MAX_CHARS,
  GOOGLE_SAVE_URL_PREFIX,
  GoogleJwtTooLongError,
  buildGenericClass,
  buildGenericObject,
  buildSaveClaims,
  classIdFor,
  createGoogleWalletSaveUrl,
} from "@/server/wallet/google-wallet";
import type { GoogleSaveJwtClaims } from "@/types/wallet";
import { rsaKeyPair } from "../helpers/keys";

const { privateKey, publicKey } = rsaKeyPair();
const env: GoogleWalletEnv = {
  GOOGLE_WALLET_ISSUER_ID: "3388000000012345678",
  GOOGLE_WALLET_CLASS_ID: "aasrith_business_card",
  GOOGLE_SERVICE_ACCOUNT_EMAIL: "signer@test-project.iam.gserviceaccount.com",
  GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY: privateKey,
};

describe("GenericClass / GenericObject", () => {
  it("prefixes the class ID with the issuer ID exactly once", () => {
    expect(classIdFor(env)).toBe("3388000000012345678.aasrith_business_card");
    expect(classIdFor({ ...env, GOOGLE_WALLET_CLASS_ID: "3388000000012345678.x" })).toBe("3388000000012345678.x");
  });

  it("builds a class with the given ID", () => {
    expect(buildGenericClass("1.c").id).toBe("1.c");
  });

  it("uses a QR_CODE barcode pointing at the site", () => {
    const obj = buildGenericObject("1", "1.c", "fixed");
    expect(obj.barcode).toEqual({
      type: "QR_CODE",
      value: "https://aasrithjangala.xyz",
      alternateText: "aasrithjangala.xyz",
    });
    expect(obj.id).toBe("1.card-fixed");
    expect(obj.classId).toBe("1.c");
    expect(obj.state).toBe("ACTIVE");
    expect(obj.cardTitle.defaultValue.value).toBe("Aasrith Jangala");
    expect(obj.logo?.sourceUri.uri.startsWith("https://aasrithjangala.xyz/")).toBe(true);
  });

  it("gives every save a unique object ID", () => {
    expect(buildGenericObject("1", "1.c").id).not.toBe(buildGenericObject("1", "1.c").id);
  });

  it("builds savetowallet claims", () => {
    const c = buildSaveClaims(env, "x");
    expect(c).toMatchObject({ iss: env.GOOGLE_SERVICE_ACCOUNT_EMAIL, aud: "google", typ: "savetowallet" });
    expect(c.origins).toEqual(["https://aasrithjangala.xyz"]);
    expect(c.payload.genericClasses).toHaveLength(1);
    expect(c.payload.genericObjects).toHaveLength(1);
  });
});

describe("createGoogleWalletSaveUrl", () => {
  it("returns a pay.google.com save URL with a verifiable RS256 JWT", async () => {
    const url = await createGoogleWalletSaveUrl(env);
    expect(url.startsWith(GOOGLE_SAVE_URL_PREFIX)).toBe(true);

    const jwt = url.slice(GOOGLE_SAVE_URL_PREFIX.length);
    expect(decodeProtectedHeader(jwt)).toMatchObject({ alg: "RS256", typ: "JWT" });

    const { payload } = await jwtVerify(jwt, await importSPKI(publicKey, "RS256"), { audience: "google", issuer: env.GOOGLE_SERVICE_ACCOUNT_EMAIL });
    const claims = payload as unknown as GoogleSaveJwtClaims & { iat: number };
    expect(claims.typ).toBe("savetowallet");
    expect(typeof claims.iat).toBe("number");
    expect(claims.payload.genericObjects[0]?.barcode.type).toBe("QR_CODE");
    expect(claims.payload.genericObjects[0]?.barcode.value).toBe("https://aasrithjangala.xyz");
  });

  it("stays under the length limit even with a long service account email", async () => {
    // 30 characters is Google Cloud's maximum for both the account name and the project ID.
    const email = `${"a".repeat(30)}@${"p".repeat(30)}.iam.gserviceaccount.com`;
    const url = await createGoogleWalletSaveUrl({ ...env, GOOGLE_SERVICE_ACCOUNT_EMAIL: email });
    expect(url.length - GOOGLE_SAVE_URL_PREFIX.length).toBeLessThanOrEqual(GOOGLE_JWT_MAX_CHARS);
  });

  it("throws instead of returning an over-long link", async () => {
    const long = { ...env, GOOGLE_WALLET_CLASS_ID: "c".repeat(1000) };
    await expect(createGoogleWalletSaveUrl(long)).rejects.toThrow(GoogleJwtTooLongError);
  });

  it("rejects a key signed by someone else", async () => {
    const url = await createGoogleWalletSaveUrl(env);
    const other = rsaKeyPair();
    await expect(jwtVerify(url.slice(GOOGLE_SAVE_URL_PREFIX.length), await importSPKI(other.publicKey, "RS256"))).rejects.toThrow();
  });
});
