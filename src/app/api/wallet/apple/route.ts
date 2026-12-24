import { NextResponse } from "next/server";
import { WalletConfigError } from "@/server/env";
import { PKPASS_FILENAME, PKPASS_MIME, createApplePass } from "@/server/wallet/apple-wallet";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const pkpass = await createApplePass();
    return new Response(new Uint8Array(pkpass), {
      headers: {
        "Content-Type": PKPASS_MIME,
        "Content-Disposition": `attachment; filename="${PKPASS_FILENAME}"`,
        "Content-Length": String(pkpass.length),
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    if (err instanceof WalletConfigError) {
      console.warn(err.message); // variable names only
      return NextResponse.json({ error: "Apple Wallet is not configured" }, { status: 503 });
    }
    console.error("apple pass signing failed:", err instanceof Error ? err.name : "unknown");
    return NextResponse.json({ error: "Could not create pass" }, { status: 500 });
  }
}
