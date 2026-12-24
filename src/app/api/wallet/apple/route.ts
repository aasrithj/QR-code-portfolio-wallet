import { NextResponse } from "next/server";
import { WalletConfigError } from "@/server/env";
import { PKPASS_FILENAME, PKPASS_MIME, createApplePass } from "@/server/wallet/apple-wallet";
import { WalletRequestError, validateAppleRequest } from "@/server/wallet/validation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const fail = (error: string, status: number) =>
  NextResponse.json({ error }, { status, headers: { "Cache-Control": "no-store" } });

export async function GET(req: Request) {
  try {
    validateAppleRequest(req);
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
    if (err instanceof WalletRequestError) return fail(err.message, 400);
    if (err instanceof WalletConfigError) {
      console.warn(err.message); // variable names and fixed hints only
      return fail("Apple Wallet is not configured", 503);
    }
    console.error("apple pass signing failed:", err instanceof Error ? err.name : "unknown");
    return fail("Could not create pass", 500);
  }
}
