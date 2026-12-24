"use client";

import { useEffect, useRef, type RefObject } from "react";

export interface LookTarget {
  /** -1 (left) .. 1 (right) */
  x: number;
  /** -1 (down) .. 1 (up) */
  y: number;
}

const clamp = (v: number) => Math.max(-1, Math.min(1, v));

/**
 * Pointer + DeviceOrientation look target, written to a ref (no re-renders).
 * Disabled entirely when `enabled` is false (reduced motion). Motion events are only
 * subscribed to when `motionAllowed` is true (on iOS, after the user grants access).
 */
export function useLookTarget(enabled: boolean, motionAllowed: boolean): RefObject<LookTarget> {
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
    if (motionAllowed) window.addEventListener("deviceorientation", onOrientation, { passive: true });
    return () => {
      window.removeEventListener("pointermove", onPointer);
      window.removeEventListener("deviceorientation", onOrientation);
    };
  }, [enabled, motionAllowed]);

  return target;
}
