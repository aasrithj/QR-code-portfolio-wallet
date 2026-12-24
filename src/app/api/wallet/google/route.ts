import { NextResponse } from "next/server";
import { WalletConfigError } from "@/server/env";
import { GoogleJwtTooLongError, createGoogleWalletSaveUrl } from "@/server/wallet/google-wallet";
import { WalletRequestError, validateGoogleRequest } from "@/server/wallet/validation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const fail = (error: string, status: number) =>
  NextResponse.json({ error }, { status, headers: { "Cache-Control": "no-store" } });

/**
 * Returns { url } for "Add to Google Wallet".
 * Pass content and barcode are fixed server-side, so a body with any field is rejected.
 */
export async function POST(req: Request) {
  try {
    await validateGoogleRequest(req);
    const url = await createGoogleWalletSaveUrl();
    return NextResponse.json({ url }, { headers: { "Cache-Control": "no-store" } });
  } catch (err) {
    if (err instanceof WalletRequestError) return fail(err.message, 400);
    if (err instanceof WalletConfigError) {
      console.warn(err.message); // variable names only
      return fail("Google Wallet is not configured", 503);
    }
    if (err instanceof GoogleJwtTooLongError) {
      console.error(err.message); // lengths only
      return fail("Google Wallet pass is too large", 500);
    }
    console.error("google wallet signing failed:", err instanceof Error ? err.name : "unknown");
    return fail("Could not create pass", 500);
  }
}
