"use client";

import { useEffect, useRef, type RefObject } from "react";

export interface LookTarget {
  /** -1 (left) .. 1 (right) */
  x: number;
  /** -1 (down) .. 1 (up) */
  y: number;
}

const clamp = (v: number) => Math.max(-1, Math.min(1, v));

type OrientationCtor = typeof DeviceOrientationEvent & {
  requestPermission?: () => Promise<"granted" | "denied">;
};

/**
 * Pointer + DeviceOrientation look target, written to a ref (no re-renders).
 * Disabled entirely when `enabled` is false (reduced motion).
 */
export function useLookTarget(enabled: boolean): RefObject<LookTarget> {
  const target = useRef<LookTarget>({ x: 0, y: 0 });

  useEffect(() => {
    if (!enabled) {
      target.current = { x: 0, y: 0 };
      return;
    }
    const onPointer = (e: PointerEvent) => {
      target.current = {
        x: clamp((e.clientX / window.innerWidth) * 2 - 1),
        y: clamp(1 - (e.clientY / window.innerHeight) * 2),
      };
    };
    const onOrientation = (e: DeviceOrientationEvent) => {
      if (e.gamma == null || e.beta == null) return;
      // Phone held upright at ~45° is neutral.
      target.current = { x: clamp(e.gamma / 30), y: clamp((45 - e.beta) / 30) };
    };
    window.addEventListener("pointermove", onPointer, { passive: true });
    window.addEventListener("deviceorientation", onOrientation, { passive: true });
    return () => {
      window.removeEventListener("pointermove", onPointer);
      window.removeEventListener("deviceorientation", onOrientation);
    };
  }, [enabled]);

  return target;
}

let permissionAsked = false;

/** iOS 13+ needs a user gesture to grant motion access. Safe to call on every tap. */
export async function requestMotionPermission(): Promise<void> {
  if (permissionAsked || typeof window === "undefined" || !("DeviceOrientationEvent" in window)) return;
  const ctor = window.DeviceOrientationEvent as OrientationCtor;
  if (typeof ctor.requestPermission !== "function") return;
  permissionAsked = true;
  try {
    await ctor.requestPermission();
  } catch {
    // Denied or dismissed: pointer tracking still works.
  }
}
