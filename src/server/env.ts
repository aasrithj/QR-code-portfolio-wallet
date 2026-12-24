import "server-only";
import { z } from "zod";

/** Accepts a PEM (real or literal "\n" newlines) or base64 of a PEM file, and returns the PEM. */
const pem = z
  .string()
  .trim()
  .min(1)
  .transform((v) => (v.includes("-----BEGIN ") ? v.replace(/\\n/g, "\n") : Buffer.from(v, "base64").toString("utf8")).trim())
  .refine((v) => v.includes("-----BEGIN "), "must be a PEM or base64-encoded PEM");

const googleSchema = z.object({
  GOOGLE_WALLET_ISSUER_ID: z.string().regex(/^\d+$/, "issuer ID must be numeric"),
  /** Not a secret. Only needs setting to use a different class. */
  GOOGLE_WALLET_CLASS_ID: z.string().regex(/^[\w.-]+$/, "class ID may only contain letters, digits, _ . -").default("aasrith_business_card"),
  GOOGLE_SERVICE_ACCOUNT_EMAIL: z.email(),
  GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY: pem,
});

const appleSchema = z.object({
  APPLE_PASS_TYPE_ID: z.string().regex(/^pass\.[\w.-]+$/, "must start with pass."),
  APPLE_TEAM_ID: z.string().regex(/^[A-Z0-9]{10}$/, "must be 10 uppercase alphanumerics"),
  APPLE_WWDR_CERT_PEM: pem,
  APPLE_PASS_CERT_PEM: pem,
  APPLE_PASS_KEY_PEM: pem,
  APPLE_PASS_KEY_PASSPHRASE: z.string().optional(),
});

/** Names used before the move to Claude Code. Still read so existing deployments keep working. */
const LEGACY_NAMES: Record<string, string> = {
  GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY: "GOOGLE_WALLET_PRIVATE_KEY",
  APPLE_WWDR_CERT_PEM: "APPLE_WWDR_CERT_BASE64",
  APPLE_PASS_CERT_PEM: "APPLE_SIGNER_CERT_BASE64",
  APPLE_PASS_KEY_PEM: "APPLE_SIGNER_KEY_BASE64",
  APPLE_PASS_KEY_PASSPHRASE: "APPLE_SIGNER_KEY_PASSPHRASE",
};

/** Blank values (as in a copied .env.example) count as unset. */
function readEnv(): Record<string, string | undefined> {
  const env = Object.fromEntries(Object.entries(process.env).map(([k, v]) => [k, v?.trim() ? v : undefined]));
  for (const [name, legacy] of Object.entries(LEGACY_NAMES)) env[name] ??= env[legacy];
  return env;
}

export type GoogleWalletEnv = z.infer<typeof googleSchema>;
export type AppleWalletEnv = z.infer<typeof appleSchema>;

export class WalletConfigError extends Error {
  constructor(
    public readonly provider: "google" | "apple",
    public readonly missing: string[],
  ) {
    // Only variable names are reported, never values.
    super(`${provider} wallet is not configured (check: ${missing.join(", ")})`);
    this.name = "WalletConfigError";
  }
}

function load<T extends z.ZodType>(provider: "google" | "apple", schema: T): z.infer<T> {
  const result = schema.safeParse(readEnv());
  if (!result.success) {
    const keys = [...new Set(result.error.issues.map((i) => String(i.path[0])))];
    throw new WalletConfigError(provider, keys);
  }
  return result.data;
}

export const getGoogleWalletEnv = (): GoogleWalletEnv => load("google", googleSchema);
export const getAppleWalletEnv = (): AppleWalletEnv => load("apple", appleSchema);

/** Booleans only; safe to return to clients. */
export function walletStatus(): { google: boolean; apple: boolean } {
  return {
    google: googleSchema.safeParse(readEnv()).success,
    apple: appleSchema.safeParse(readEnv()).success,
  };
}
