"use client";

import { useMediaQuery } from "./useMediaQuery";

/** True when the user asked for reduced motion. Defaults to true on the server so SSR markup never animates. */
export function useReducedMotion(): boolean {
  return useMediaQuery("(prefers-reduced-motion: reduce)", true);
}
