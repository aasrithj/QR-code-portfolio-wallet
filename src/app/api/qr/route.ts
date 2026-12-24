import { NextResponse, type NextRequest } from "next/server";
import { SITE_URL } from "@/config/links";
import { isQrFormat, qrPng, qrSvg } from "@/lib/qr";

export const runtime = "nodejs";

const cache = { "Cache-Control": "public, max-age=86400, s-maxage=604800" };

/** GET /api/qr?format=png|svg[&download=1]. Always encodes https://aasrithjangala.xyz. */
export async function GET(req: NextRequest) {
  const format = req.nextUrl.searchParams.get("format") ?? "svg";
  if (!isQrFormat(format)) {
    return NextResponse.json({ error: "format must be png or svg" }, { status: 400 });
  }
  const headers: Record<string, string> = {
    ...cache,
    "Content-Type": format === "svg" ? "image/svg+xml; charset=utf-8" : "image/png",
  };
  if (req.nextUrl.searchParams.get("download") === "1") {
    headers["Content-Disposition"] = `attachment; filename="aasrithjangala-qr.${format}"`;
  }

  const body = format === "svg" ? await qrSvg(SITE_URL) : new Uint8Array(await qrPng(SITE_URL));
  return new Response(body, { headers });
}
