import "server-only";
import { z } from "zod";
import { UTM_SOURCE } from "@/config/links";
import { isAllowedUrl } from "@/lib/links";

/** The request itself is invalid. Routes answer 400. */
export class WalletRequestError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "WalletRequestError";
  }
}

const MAX_BODY_CHARS = 1024;

/** Pass content is fixed server-side, so the only valid body is an empty object. */
const googleBodySchema = z.strictObject({});

/** Only our own UTM tag is accepted; anything else is a mistake or an attempt to alter the pass. */
const appleQuerySchema = z.strictObject({ utm_source: z.literal(UTM_SOURCE).optional() });

/** Accepts no body or `{}`. Everything else throws. */
export async function validateGoogleRequest(req: Request): Promise<void> {
  if (Number(req.headers.get("content-length") ?? 0) > MAX_BODY_CHARS) throw new WalletRequestError("Request body is too large");
  const text = await req.text();
  if (text.trim() === "") return;
  if (text.length > MAX_BODY_CHARS) throw new WalletRequestError("Request body is too large");
  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    throw new WalletRequestError("Request body must be valid JSON");
  }
  if (!googleBodySchema.safeParse(body).success) throw new WalletRequestError("Request body must be empty");
}

export function validateAppleRequest(req: Request): void {
  const params = [...new URL(req.url).searchParams];
  const unique = new Set(params.map(([k]) => k)).size === params.length;
  if (!unique || !appleQuerySchema.safeParse(Object.fromEntries(params)).success) {
    throw new WalletRequestError("Unexpected query parameters");
  }
}

/** Throws unless every URL-like string anywhere in `value` passes the src/config/links.ts allowlist. */
export function assertAllowedUrls(value: unknown): void {
  if (typeof value === "string") {
    if (/^\s*([a-z][a-z0-9+.-]*:|\/\/)/i.test(value) && !isAllowedUrl(value)) {
      throw new Error("Pass contains a URL that is not in the link registry");
    }
  } else if (value && typeof value === "object") {
    Object.values(value).forEach(assertAllowedUrls);
  }
}
