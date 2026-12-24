import "server-only";
import { z } from "zod";

/** Turns literal "\n" sequences (common in single-line env vars) into newlines. */
const pem = (s: string) => s.replace(/\\n/g, "\n").trim();

const nonEmpty = z.string().trim().min(1);

const googleSchema = z.object({
  GOOGLE_WALLET_ISSUER_ID: z.string().regex(/^\d+$/, "issuer ID must be numeric"),
  GOOGLE_WALLET_CLASS_ID: z.string().regex(/^[\w.-]+$/, "class ID may only contain letters, digits, _ . -"),
  GOOGLE_SERVICE_ACCOUNT_EMAIL: z.email(),
  GOOGLE_WALLET_PRIVATE_KEY: nonEmpty.transform(pem),
});

const base64Pem = nonEmpty.transform((v) => Buffer.from(v, "base64").toString("utf8"));

const appleSchema = z.object({
  APPLE_PASS_TYPE_ID: z.string().regex(/^pass\.[\w.-]+$/, "must start with pass."),
  APPLE_TEAM_ID: z.string().regex(/^[A-Z0-9]{10}$/, "must be 10 uppercase alphanumerics"),
  APPLE_WWDR_CERT_BASE64: base64Pem,
  APPLE_SIGNER_CERT_BASE64: base64Pem,
  APPLE_SIGNER_KEY_BASE64: base64Pem,
  APPLE_SIGNER_KEY_PASSPHRASE: z.string().optional(),
});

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
  const result = schema.safeParse(process.env);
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
    google: googleSchema.safeParse(process.env).success,
    apple: appleSchema.safeParse(process.env).success,
  };
}
