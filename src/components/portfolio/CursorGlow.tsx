"use client";

import { useEffect, useRef } from "react";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import { useReducedMotion } from "@/hooks/useReducedMotion";

/**
 * Glowing dot that replaces the mouse pointer. Only where there is a real pointer; with reduced motion the
 * normal one stays. `raise` must change when a modal dialog opens, so the dot moves back above it.
 */
export function CursorGlow({ raise }: { raise: boolean }) {
  const mouse = useMediaQuery("(hover: hover) and (pointer: fine)");
  const reducedMotion = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const on = mouse && !reducedMotion;

  useEffect(() => {
    const dot = ref.current;
    if (!on || !dot?.showPopover) return;
    dot.showPopover();
    return () => dot.hidePopover();
  }, [on, raise]);

  useEffect(() => {
    const dot = ref.current;
    if (!on || !dot) return;
    const root = document.documentElement;
    const at = { x: 0, y: 0 };
    const to = { x: 0, y: 0 };
    let shown = false;
    let raf = 0;
    let last = 0;
    const tick = (now: number) => {
      const follow = 1 - Math.exp(-Math.min(now - last, 50) / 28);
      last = now;
      at.x += (to.x - at.x) * follow;
      at.y += (to.y - at.y) * follow;
      dot.style.transform = `translate3d(${at.x}px, ${at.y}px, 0)`;
      raf = Math.abs(to.x - at.x) + Math.abs(to.y - at.y) > 0.3 ? requestAnimationFrame(tick) : 0;
    };
    const show = (visible: boolean) => {
      shown = visible;
      dot.dataset.shown = String(visible);
      // Hidden only once the dot is on screen, so there is always something to aim with.
      root.classList.toggle("dot-cursor", visible);
    };
    const move = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      Object.assign(to, { x: e.clientX, y: e.clientY });
      if (!shown) {
        Object.assign(at, to);
        show(true);
      }
      dot.dataset.hot = String(!!(e.target as Element).closest?.("a, button:not(:disabled, .stop), .stop-dot"));
      if (!raf) {
        last = performance.now();
        raf = requestAnimationFrame(tick);
      }
    };
    const leave = () => show(false);
    window.addEventListener("pointermove", move, { passive: true });
    root.addEventListener("pointerleave", leave);
    return () => {
      window.removeEventListener("pointermove", move);
      root.removeEventListener("pointerleave", leave);
      root.classList.remove("dot-cursor");
      cancelAnimationFrame(raf);
    };
  }, [on]);

  return on ? <div ref={ref} popover="manual" className="cursor" aria-hidden="true" /> : null;
}
