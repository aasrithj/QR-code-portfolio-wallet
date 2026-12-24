import "server-only";
import { randomUUID } from "node:crypto";
import { SignJWT, importPKCS8 } from "jose";
import { CARD } from "@/config/card";
import { SITE_URL } from "@/config/links";
import { isCanonicalSiteUrl } from "@/lib/links";
import { getGoogleWalletEnv, type GoogleWalletEnv } from "@/server/env";
import type { GenericClass, GenericObject, GoogleSaveJwtClaims, LocalizedString } from "@/types/wallet";

export const GOOGLE_SAVE_URL_PREFIX = "https://pay.google.com/gp/v/save/";
export const GOOGLE_BARCODE_TYPE = "QR_CODE" as const;

const en = (value: string): LocalizedString => ({ defaultValue: { language: "en-US", value } });

function assertCanonical(url: string): string {
  if (!isCanonicalSiteUrl(url)) throw new Error(`Pass URL must be on ${SITE_URL}`);
  return url;
}

export function classIdFor(env: Pick<GoogleWalletEnv, "GOOGLE_WALLET_ISSUER_ID" | "GOOGLE_WALLET_CLASS_ID">): string {
  const prefix = `${env.GOOGLE_WALLET_ISSUER_ID}.`;
  return env.GOOGLE_WALLET_CLASS_ID.startsWith(prefix) ? env.GOOGLE_WALLET_CLASS_ID : prefix + env.GOOGLE_WALLET_CLASS_ID;
}

export function buildGenericClass(classId: string): GenericClass {
  return {
    id: classId,
    classTemplateInfo: {
      cardTemplateOverride: {
        cardRowTemplateInfos: [
          { oneItem: { item: { firstValue: { fields: [{ fieldPath: "object.textModulesData['site']" }] } } } },
        ],
      },
    },
  };
}

export function buildGenericObject(issuerId: string, classId: string, objectSuffix: string = randomUUID()): GenericObject {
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
    logo: {
      sourceUri: { uri: assertCanonical(`${CARD.assetsBaseUrl}/logo.png`) },
      contentDescription: en(`${CARD.name} logo`),
    },
    textModulesData: [{ id: "site", header: "Portfolio", body: CARD.barcodeAltText }],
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
  const key = await importPKCS8(env.GOOGLE_WALLET_PRIVATE_KEY, "RS256");
  const claims = buildSaveClaims(env);
  const jwt = await new SignJWT({ ...claims })
    .setProtectedHeader({ alg: "RS256", typ: "JWT" })
    .setIssuedAt()
    .sign(key);
  return GOOGLE_SAVE_URL_PREFIX + jwt;
}
