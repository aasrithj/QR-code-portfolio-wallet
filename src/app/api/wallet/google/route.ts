import { NextResponse } from "next/server";
import { WalletConfigError } from "@/server/env";
import { createGoogleWalletSaveUrl } from "@/server/wallet/google-wallet";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const noStore = { "Cache-Control": "no-store" };

/**
 * Returns { url } for "Add to Google Wallet".
 * The request body is ignored: pass content and barcode are fixed server-side.
 */
export async function POST() {
  try {
    const url = await createGoogleWalletSaveUrl();
    return NextResponse.json({ url }, { headers: noStore });
  } catch (err) {
    if (err instanceof WalletConfigError) {
      console.warn(err.message); // variable names only
      return NextResponse.json({ error: "Google Wallet is not configured" }, { status: 503, headers: noStore });
    }
    console.error("google wallet signing failed:", err instanceof Error ? err.name : "unknown");
    return NextResponse.json({ error: "Could not create pass" }, { status: 500, headers: noStore });
  }
}
