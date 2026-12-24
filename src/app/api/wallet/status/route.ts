import { NextResponse } from "next/server";
import { walletStatus } from "@/server/env";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Which wallets are configured (booleans only, no values). */
export function GET() {
  return NextResponse.json(walletStatus(), { headers: { "Cache-Control": "no-store" } });
}
