"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { springTo } from "@/lib/spring";

const SHOWN_MS = 2400;
/** Matches the .toast fade in globals.css. */
const FADE_MS = 600;
/** Height of one place in the stack, in px. */
const STEP = 54;
/** Seconds the slide takes to settle, roughly. */
const SLIDE = 0.22;
/** Beyond this the oldest one leaves early, so the stack never runs off a small phone. */
const MAX = 5;

interface Item {
  id: number;
  message: string;
  /** Place in the stack, 0 at the bottom. */
  slot: number;
  leaving: boolean;
}

/** Starts fading one out where it is, and drops the ones above it down a place. */
function leave(all: Item[], id: number): Item[] {
  const gone = all.find((t) => t.id === id && !t.leaving);
  if (!gone) return all;
  return all.map((t) => (t === gone ? { ...t, leaving: true } : !t.leaving && t.slot > gone.slot ? { ...t, slot: t.slot - 1 } : t));
}

/** Puts a new toast on top of the stack. A full stack loses its oldest, at the bottom. */
function add(all: Item[], id: number, message: string): Item[] {
  const live = all.filter((t) => !t.leaving);
  const room = live.length < MAX ? all : leave(all, live[0]!.id);
  return [...room, { id, message, slot: Math.min(live.length, MAX - 1), leaving: false }];
}

/** One toast. It slides on a spring, so a stack that changes mid-slide carries its speed on instead of restarting. */
function Toast({ item, onDismiss }: { item: Item; onDismiss: (id: number) => void }) {
  const box = useRef<HTMLDivElement>(null);
  const y = useRef<{ value: number; velocity: number } | null>(null);
  const reducedMotion = useReducedMotion();
  const goal = item.slot * -STEP;

  useLayoutEffect(() => {
    const el = box.current!;
    const place = (v: number) => (el.style.transform = `translate3d(0, ${v}px, 0)`);
    if (!y.current || reducedMotion) {
      y.current = { value: goal, velocity: 0 };
      place(goal);
      return;
    }
    const axis = y.current;
    let last = performance.now();
    let raf = requestAnimationFrame(function tick(now) {
      springTo(axis, goal, SLIDE, Math.min(Math.max(now - last, 0) / 1000, 0.05));
      last = now;
      if (Math.abs(axis.value - goal) < 0.05 && Math.abs(axis.velocity) < 1) {
        Object.assign(axis, { value: goal, velocity: 0 });
        place(goal);
        return;
      }
      place(axis.value);
      raf = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(raf);
  }, [goal, reducedMotion]);

  return (
    <div ref={box} className="toast" data-leaving={item.leaving || undefined}>
      <span>{item.message}</span>
      <button type="button" aria-label="Dismiss" onClick={() => onDismiss(item.id)} className="toast-close grid min-h-[44px] min-w-[44px] place-items-center">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M7 7l10 10M17 7L7 17" />
        </svg>
      </button>
    </div>
  );
}

/**
 * Stacked toasts, announced via aria-live. `show(msg)` fades one in on top of the others; it fades out by
 * itself or when its x is pressed, and those above slide down. With prefers-reduced-motion they
 * appear, move and vanish at once.
 */
export function useToast() {
  const [items, setItems] = useState<Item[]>([]);
  const next = useRef(0);
  const timers = useRef(new Set<ReturnType<typeof setTimeout>>());

  const later = useCallback((run: () => void, ms: number) => {
    const t = setTimeout(() => {
      timers.current.delete(t);
      run();
    }, ms);
    timers.current.add(t);
  }, []);

  const dismiss = useCallback(
    (id: number) => {
      setItems((all) => leave(all, id));
      later(() => setItems((all) => all.filter((t) => t.id !== id)), FADE_MS);
    },
    [later],
  );

  const show = useCallback(
    (message: string) => {
      const id = next.current++;
      setItems((all) => add(all, id, message));
      later(() => dismiss(id), SHOWN_MS);
    },
    [dismiss, later],
  );

  useEffect(() => {
    const pending = timers.current;
    return () => pending.forEach(clearTimeout);
  }, []);

  const node = (
    <div role="status" aria-live="polite" aria-atomic="false" className="toasts">
      {items.map((t) => (
        <Toast key={t.id} item={t} onDismiss={dismiss} />
      ))}
    </div>
  );

  return { show, node };
}
