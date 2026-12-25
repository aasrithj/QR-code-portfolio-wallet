"use client";

import { useEffect, useRef } from "react";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import { useReducedMotion } from "@/hooks/useReducedMotion";

/** Glowing dot that trails the mouse. Only where there is a real pointer. */
export function CursorGlow() {
  const mouse = useMediaQuery("(hover: hover) and (pointer: fine)");
  const reducedMotion = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const on = mouse && !reducedMotion;
  useEffect(() => {
    if (!on) return;
    const at = { x: -100, y: -100 };
    const to = { x: -100, y: -100 };
    let raf = 0;
    const tick = () => {
      at.x += (to.x - at.x) * 0.16;
      at.y += (to.y - at.y) * 0.16;
      if (ref.current) ref.current.style.transform = `translate3d(${at.x}px, ${at.y}px, 0)`;
      raf = Math.abs(to.x - at.x) + Math.abs(to.y - at.y) > 0.3 ? requestAnimationFrame(tick) : 0;
    };
    const move = (e: PointerEvent) => {
      if (at.x < 0) Object.assign(at, { x: e.clientX, y: e.clientY });
      Object.assign(to, { x: e.clientX, y: e.clientY });
      if (ref.current) ref.current.dataset.hot = String(!!(e.target as Element).closest?.("a, button"));
      raf ||= requestAnimationFrame(tick);
    };
    window.addEventListener("pointermove", move, { passive: true });
    return () => {
      window.removeEventListener("pointermove", move);
      cancelAnimationFrame(raf);
    };
  }, [on]);
  return on ? <div ref={ref} className="cursor" style={{ transform: "translate3d(-100px, -100px, 0)" }} aria-hidden="true" /> : null;
}
