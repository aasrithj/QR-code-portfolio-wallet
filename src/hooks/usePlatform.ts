"use client";

import { useSyncExternalStore } from "react";
import { detectPlatform } from "@/lib/platform";
import type { Platform } from "@/types/wallet";

const noop = () => () => {};

/** Client platform. Returns "desktop" during SSR, which shows both wallets in default order. */
export function usePlatform(): Platform {
  return useSyncExternalStore(
    noop,
    () => detectPlatform(navigator.userAgent, navigator.maxTouchPoints),
    () => "desktop",
  );
}
