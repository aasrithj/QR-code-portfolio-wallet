import type { Platform } from "@/types/wallet";

/**
 * iOS covers iPhone/iPod/iPad and iPadOS 13+, which reports a Mac user agent
 * but has touch points. All iOS browsers use WebKit and can open .pkpass.
 */
export function detectPlatform(userAgent: string, maxTouchPoints = 0): Platform {
  const ua = userAgent.toLowerCase();
  if (/iphone|ipad|ipod/.test(ua)) return "ios";
  if (ua.includes("macintosh") && maxTouchPoints > 1) return "ios";
  if (ua.includes("android")) return "android";
  return "desktop";
}

export type WalletId = "apple" | "google";

/** Wallet buttons in priority order. Both are always returned. */
export function walletOrder(platform: Platform): WalletId[] {
  return platform === "android" ? ["google", "apple"] : ["apple", "google"];
}
