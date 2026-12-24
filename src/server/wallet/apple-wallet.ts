import "server-only";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { PKPass } from "passkit-generator";
import { CARD } from "@/config/card";
import { SITE_URL } from "@/config/links";
import { isCanonicalSiteUrl } from "@/lib/links";
import { getAppleWalletEnv, type AppleWalletEnv } from "@/server/env";
import type { AppleBarcode } from "@/types/wallet";

export const PKPASS_MIME = "application/vnd.apple.pkpass";
export const PKPASS_FILENAME = "aasrith-jangala.pkpass";
export const APPLE_BARCODE_FORMAT = "PKBarcodeFormatQR" as const;
export const PASS_IMAGES = ["icon.png", "icon@2x.png", "logo.png", "thumbnail.png"] as const;
/** Retina variants, included when present. */
const OPTIONAL_IMAGES = ["icon@3x.png", "logo@2x.png", "thumbnail@2x.png"] as const;

/** Statically scoped so file tracing only bundles public/wallet-assets. */
const assetPath = (name: string) => path.join(process.cwd(), "public", "wallet-assets", name);

export function buildAppleBarcode(): AppleBarcode {
  if (!isCanonicalSiteUrl(CARD.barcodeValue)) throw new Error(`Pass URL must be on ${SITE_URL}`);
  return {
    format: APPLE_BARCODE_FORMAT,
    message: CARD.barcodeValue,
    messageEncoding: "iso-8859-1",
    altText: CARD.barcodeAltText,
  };
}

export function buildPassJson(env: Pick<AppleWalletEnv, "APPLE_PASS_TYPE_ID" | "APPLE_TEAM_ID">) {
  return {
    formatVersion: 1,
    passTypeIdentifier: env.APPLE_PASS_TYPE_ID,
    teamIdentifier: env.APPLE_TEAM_ID,
    serialNumber: "aasrith-jangala-card",
    organizationName: CARD.name,
    description: `${CARD.name} digital business card`,
    logoText: CARD.name,
    foregroundColor: "rgb(255,255,255)",
    backgroundColor: "rgb(10,10,15)",
    labelColor: "rgb(160,160,180)",
    generic: {
      primaryFields: [{ key: "name", label: "NAME", value: CARD.name }],
      secondaryFields: [{ key: "role", label: "ROLE", value: CARD.role }],
      auxiliaryFields: [{ key: "site", label: "SITE", value: CARD.barcodeAltText }],
      backFields: [
        { key: "about", label: "ABOUT", value: CARD.tagline },
        { key: "web", label: "PORTFOLIO", value: CARD.barcodeValue },
      ],
    },
    barcodes: [buildAppleBarcode()],
  };
}

async function loadImages(): Promise<Record<string, Buffer>> {
  const files: Record<string, Buffer> = {};
  for (const name of PASS_IMAGES) files[name] = await readFile(assetPath(name));
  for (const name of OPTIONAL_IMAGES) {
    const buf = await readFile(assetPath(name)).catch(() => null);
    if (buf) files[name] = buf;
  }
  return files;
}

/** Builds and signs the .pkpass bundle. */
export async function createApplePass(env: AppleWalletEnv = getAppleWalletEnv()): Promise<Buffer> {
  const images = await loadImages();
  const pass = new PKPass(
    { "pass.json": Buffer.from(JSON.stringify(buildPassJson(env))), ...images },
    {
      wwdr: env.APPLE_WWDR_CERT_BASE64,
      signerCert: env.APPLE_SIGNER_CERT_BASE64,
      signerKey: env.APPLE_SIGNER_KEY_BASE64,
      signerKeyPassphrase: env.APPLE_SIGNER_KEY_PASSPHRASE || undefined,
    },
  );
  return pass.getAsBuffer();
}
