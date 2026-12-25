"use client";

import gsap from "gsap";
import { SplitText } from "gsap/SplitText";
import { useCallback, useLayoutEffect, useRef } from "react";

const reduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * The entrance on page load: the glow blooms, his name flips up letter by letter, the rest drifts into focus,
 * and once the scene is ready the character is uncovered by light rising from the glow behind him.
 *
 * Put `rootRef` on the page and `sceneRef` on the character's layer. The page starts with data-intro="wait", which hides everything in globals.css until this runs. While it plays the
 * value is "play"; afterwards the attribute is gone and every inline style is cleared.
 *
 * `finish` jumps to the end, for when the visitor opens something straight away.
 */
export function useIntro(ready: boolean) {
  const rootRef = useRef<HTMLElement>(null);
  const sceneRef = useRef<HTMLDivElement>(null);
  const words = useRef<gsap.core.Timeline | null>(null);

  useLayoutEffect(() => {
    const el = rootRef.current!;
    if (reduced()) {
      delete el.dataset.intro;
      return;
    }
    gsap.registerPlugin(SplitText);
    // First, so the tweens below read the visible state as their end.
    el.dataset.intro = "play";
    const ctx = gsap.context(() => {
      const split = SplitText.create(".hello .name", { type: "words,chars", aria: "none" });
      const done = () => {
        split.revert();
        delete el.dataset.intro;
      };
      const soft = { opacity: 0, filter: "blur(12px)" };
      words.current = gsap
        .timeline({ defaults: { ease: "expo.out", duration: 1.3, clearProps: "transform,filter,opacity" }, onComplete: done })
        .from(".halo", { opacity: 0, scale: 0.35, duration: 2.4 }, 0)
        .from(".host, .menu button, .save, .burger", { ...soft, y: -26, stagger: 0.07 }, 0.15)
        .from(".hello .lead", { ...soft, y: 22 }, 0.3)
        .from(split.chars, { ...soft, yPercent: 90, rotateX: -95, transformPerspective: 500, transformOrigin: "50% 100%", stagger: 0.045 }, 0.4)
        .from(".role .lead, .role .swap, .role .after", { ...soft, y: 34, stagger: 0.13 }, 0.75)
        .from(".rail a", { opacity: 0, scale: 0.2, y: 24, ease: "back.out(2)", duration: 0.9, stagger: 0.08 }, 0.95);
    }, el);
    return () => {
      ctx.revert();
      words.current = null;
      el.dataset.intro = "wait"; // Strict Mode mounts twice
    };
  }, []);

  useLayoutEffect(() => {
    const el = sceneRef.current;
    if (!ready || !el || reduced()) return;
    const light = { r: 0 };
    const paint = () => {
      const mask = `radial-gradient(circle at 50% 104%, #000 ${light.r - 45}%, transparent ${light.r}%)`;
      el.style.setProperty("-webkit-mask-image", mask);
      el.style.setProperty("mask-image", mask);
    };
    const clear = () => {
      el.style.removeProperty("-webkit-mask-image");
      el.style.removeProperty("mask-image");
    };
    paint();
    const tween = gsap.to(light, { r: 150, duration: 1.9, ease: "power2.inOut", onUpdate: paint, onComplete: clear });
    return () => {
      tween.kill();
      clear();
    };
  }, [ready]);

  const finish = useCallback(() => void words.current?.progress(1), []);
  return { rootRef, sceneRef, finish };
}
