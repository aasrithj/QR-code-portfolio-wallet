import { LINKS, SITE_URL, UTM_SOURCE, type LinkEntry } from "@/config/links";

const ALLOWED_PROTOCOLS = new Set(["https:", "mailto:"]);

/** Hostnames derived from the link registry. */
export const ALLOWED_HOSTS: ReadonlySet<string> = new Set(
  LINKS.filter((l) => l.href.startsWith("https://")).map((l) => new URL(l.href).hostname),
);

/** Email addresses derived from the link registry. */
const ALLOWED_EMAILS: ReadonlySet<string> = new Set(
  LINKS.filter((l) => l.href.startsWith("mailto:")).map((l) => l.href.slice("mailto:".length).toLowerCase()),
);

function parse(raw: string): URL | null {
  try {
    return new URL(raw);
  } catch {
    return null;
  }
}

/** True when the URL uses https:/mailto: and points at a host or address in the registry. */
export function isAllowedUrl(raw: string): boolean {
  const url = parse(raw.trim());
  if (!url || !ALLOWED_PROTOCOLS.has(url.protocol)) return false;
  // No query: ?cc= / ?bcc= would add recipients that are not in the registry.
  if (url.protocol === "mailto:") return !url.search && ALLOWED_EMAILS.has(url.pathname.toLowerCase());
  if (url.username || url.password || url.port) return false;
  return ALLOWED_HOSTS.has(url.hostname);
}

/** Adds `utm_source=wallet_qr` to https URLs. mailto: links are returned unchanged. */
export function withUtm(raw: string, source: string = UTM_SOURCE): string {
  const url = parse(raw);
  if (!url || url.protocol !== "https:") return raw;
  url.searchParams.set("utm_source", source);
  return url.toString();
}

/** Validated, UTM-tagged href, or null if the link must not be followed. */
export function resolveOutbound(entry: Pick<LinkEntry, "href">): string | null {
  return isAllowedUrl(entry.href) ? withUtm(entry.href) : null;
}

/** True when `raw` is on the canonical site origin (https://aasrithjangala.xyz). */
export function isCanonicalSiteUrl(raw: string): boolean {
  const url = parse(raw);
  return !!url && url.origin === new URL(SITE_URL).origin;
}

/** Public share link: the site with UTM tagging. */
export const SHARE_URL = withUtm(SITE_URL);
