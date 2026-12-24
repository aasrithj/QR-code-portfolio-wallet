import "server-only";
import { randomBytes } from "node:crypto";
import { SignJWT, importPKCS8 } from "jose";
import { CARD } from "@/config/card";
import { SITE_URL } from "@/config/links";
import { isCanonicalSiteUrl } from "@/lib/links";
import { getGoogleWalletEnv, type GoogleWalletEnv } from "@/server/env";
import { assertAllowedUrls } from "@/server/wallet/validation";
import type { GenericClass, GenericObject, GoogleSaveJwtClaims, LocalizedString } from "@/types/wallet";

export const GOOGLE_SAVE_URL_PREFIX = "https://pay.google.com/gp/v/save/";
export const GOOGLE_BARCODE_TYPE = "QR_CODE" as const;
/** Google's documented safe length; browsers may truncate longer save links. */
export const GOOGLE_JWT_MAX_CHARS = 1800;

/** The signed JWT is too long for a save link. The message holds lengths only, never the token. */
export class GoogleJwtTooLongError extends Error {
  constructor(public readonly length: number) {
    super(`google wallet JWT is ${length} characters (limit ${GOOGLE_JWT_MAX_CHARS})`);
    this.name = "GoogleJwtTooLongError";
  }
}

const en = (value: string): LocalizedString => ({ defaultValue: { language: "en-US", value } });

function assertCanonical(url: string): string {
  if (!isCanonicalSiteUrl(url)) throw new Error(`Pass URL must be on ${SITE_URL}`);
  return url;
}

export function classIdFor(env: Pick<GoogleWalletEnv, "GOOGLE_WALLET_ISSUER_ID" | "GOOGLE_WALLET_CLASS_ID">): string {
  const prefix = `${env.GOOGLE_WALLET_ISSUER_ID}.`;
  return env.GOOGLE_WALLET_CLASS_ID.startsWith(prefix) ? env.GOOGLE_WALLET_CLASS_ID : prefix + env.GOOGLE_WALLET_CLASS_ID;
}

/** ID only: a custom card template would push the JWT past GOOGLE_JWT_MAX_CHARS. */
export function buildGenericClass(classId: string): GenericClass {
  return { id: classId };
}

export function buildGenericObject(issuerId: string, classId: string, objectSuffix: string = randomBytes(9).toString("base64url")): GenericObject {
  const site = assertCanonical(CARD.barcodeValue);
  return {
    // Google links a saved object to one user, so each save gets a unique ID.
    id: `${issuerId}.card-${objectSuffix}`,
    classId,
    state: "ACTIVE",
    cardTitle: en(CARD.name),
    header: en(CARD.role),
    subheader: en("Digital Business Card"),
    hexBackgroundColor: CARD.backgroundHex,
    logo: { sourceUri: { uri: assertCanonical(`${CARD.assetsBaseUrl}/logo.png`) } },
    linksModuleData: { uris: [{ id: "site", description: "Portfolio", uri: site }] },
    barcode: {
      type: GOOGLE_BARCODE_TYPE,
      value: site,
      alternateText: CARD.barcodeAltText,
    },
  };
}

export function buildSaveClaims(env: GoogleWalletEnv, objectSuffix?: string): GoogleSaveJwtClaims {
  const classId = classIdFor(env);
  return {
    iss: env.GOOGLE_SERVICE_ACCOUNT_EMAIL,
    aud: "google",
    typ: "savetowallet",
    origins: [SITE_URL],
    payload: {
      genericClasses: [buildGenericClass(classId)],
      genericObjects: [buildGenericObject(env.GOOGLE_WALLET_ISSUER_ID, classId, objectSuffix)],
    },
  };
}

/** Signs an RS256 "savetowallet" JWT and returns the Add to Google Wallet URL. */
export async function createGoogleWalletSaveUrl(env: GoogleWalletEnv = getGoogleWalletEnv()): Promise<string> {
  const key = await importPKCS8(env.GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY, "RS256");
  const claims = buildSaveClaims(env);
  assertAllowedUrls(claims);
  const jwt = await new SignJWT({ ...claims })
    .setProtectedHeader({ alg: "RS256", typ: "JWT" })
    .setIssuedAt()
    .sign(key);
  if (jwt.length > GOOGLE_JWT_MAX_CHARS) throw new GoogleJwtTooLongError(jwt.length);
  return GOOGLE_SAVE_URL_PREFIX + jwt;
}
