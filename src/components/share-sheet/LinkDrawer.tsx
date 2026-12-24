"use client";

import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { LINKS, SECTION_TITLES, type LinkSection } from "@/config/links";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { resolveOutbound } from "@/lib/links";

const PEEK = 148; // px visible when collapsed
const SNAPS = ["collapsed", "half", "full"] as const;
type Snap = (typeof SNAPS)[number];

function useViewportHeight(): number {
  const [h, setH] = useState(800);
  useEffect(() => {
    const update = () => setH(window.visualViewport?.height ?? window.innerHeight);
    update();
    window.addEventListener("resize", update);
    window.visualViewport?.addEventListener("resize", update);
    return () => {
      window.removeEventListener("resize", update);
      window.visualViewport?.removeEventListener("resize", update);
    };
  }, []);
  return h;
}

function snapHeights(vh: number): Record<Snap, number> {
  return { collapsed: PEEK, half: Math.round(vh * 0.52), full: Math.round(vh * 0.9) };
}

interface LinkDrawerProps {
  onShare: () => void;
}

const SECTIONS: LinkSection[] = ["portfolio", "projects", "connect"];

/** Apple-style draggable bottom sheet with collapsed / half / full snap points. */
export function LinkDrawer({ onShare }: LinkDrawerProps) {
  const reducedMotion = useReducedMotion();
  const vh = useViewportHeight();
  const heights = snapHeights(vh);
  const [snap, setSnap] = useState<Snap>("collapsed");
  const [dragHeight, setDragHeight] = useState<number | null>(null);
  const drag = useRef<{ startY: number; startH: number; lastY: number; lastT: number; v: number } | null>(null);

  const visible = dragHeight ?? heights[snap];

  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest("button:not([data-drag-handle]), a")) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { startY: e.clientY, startH: heights[snap], lastY: e.clientY, lastT: e.timeStamp, v: 0 };
  };

  const onPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d) return;
    const dt = Math.max(1, e.timeStamp - d.lastT);
    d.v = (d.lastY - e.clientY) / dt; // px/ms, positive = up
    d.lastY = e.clientY;
    d.lastT = e.timeStamp;
    const next = d.startH + (d.startY - e.clientY);
    setDragHeight(Math.min(heights.full, Math.max(PEEK * 0.8, next)));
  };

  const onPointerUp = () => {
    const d = drag.current;
    drag.current = null;
    if (!d || dragHeight === null) {
      setDragHeight(null);
      return;
    }
    const moved = Math.abs(dragHeight - d.startH) > 6;
    let target: Snap;
    if (moved && Math.abs(d.v) > 0.5) {
      // Flick: move one snap in the flick direction.
      const i = SNAPS.indexOf(snap) + (d.v > 0 ? 1 : -1);
      target = SNAPS[Math.max(0, Math.min(SNAPS.length - 1, i))]!;
    } else {
      target = SNAPS.reduce((best, s) => (Math.abs(heights[s] - dragHeight) < Math.abs(heights[best] - dragHeight) ? s : best));
    }
    setSnap(target);
    setDragHeight(null);
  };

  const cycle = () => setSnap((s) => (s === "full" ? "collapsed" : SNAPS[SNAPS.indexOf(s) + 1]!));

  const tap = "min-h-[44px] min-w-[44px]";
  const transition = dragHeight !== null || reducedMotion ? "" : "transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)]";

  return (
    <section
      aria-label="Links"
      className={`glass fixed inset-x-0 bottom-0 z-40 mx-auto flex max-w-xl flex-col rounded-t-[28px] bg-white/75 text-neutral-900 shadow-[0_-8px_40px_rgba(0,0,0,0.2)] dark:bg-neutral-900/75 dark:text-white ${transition}`}
      style={{ height: heights.full, transform: `translateY(${heights.full - visible}px)` }}
    >
      <div
        className="shrink-0 touch-none cursor-grab select-none px-5 pt-2 active:cursor-grabbing"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
      >
        <button
          type="button"
          data-drag-handle
          onClick={cycle}
          aria-expanded={snap !== "collapsed"}
          aria-label={snap === "full" ? "Collapse links" : "Expand links"}
          className={`${tap} mx-auto flex w-24 items-center justify-center`}
        >
          <span className="h-1.5 w-10 rounded-full bg-neutral-400/70" aria-hidden="true" />
        </button>
        <div className="flex items-center justify-between gap-3 pb-3">
          <div className="min-w-0">
            <h2 className="truncate text-xl font-semibold tracking-tight">Aasrith Jangala</h2>
            <p className="truncate text-sm text-neutral-500 dark:text-neutral-400">Projects · Socials · Contact</p>
          </div>
          <button
            type="button"
            onClick={onShare}
            className={`${tap} shrink-0 rounded-full bg-indigo-500 px-5 text-[15px] font-semibold text-white active:opacity-80`}
          >
            Save &amp; Share
          </button>
        </div>
      </div>

      <nav
        aria-label="Outbound links"
        className={`flex-1 overscroll-contain px-4 pb-safe ${snap === "collapsed" && dragHeight === null ? "overflow-hidden" : "overflow-y-auto"}`}
      >
        {SECTIONS.map((section) => (
          <div key={section} className="mb-5">
            <h3 className="mb-2 px-2 text-xs font-semibold uppercase tracking-wide text-neutral-500 dark:text-neutral-400">
              {SECTION_TITLES[section]}
            </h3>
            <ul className="divide-y divide-neutral-300/50 overflow-hidden rounded-2xl bg-white/60 dark:divide-white/10 dark:bg-white/5">
              {LINKS.filter((l) => l.section === section).map((link) => {
                const href = resolveOutbound(link);
                const content = (
                  <>
                    <span className="text-xl" aria-hidden="true">
                      {link.icon}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[15px] font-medium">{link.label}</span>
                      <span className="block truncate text-[13px] text-neutral-500 dark:text-neutral-400">
                        {link.description}
                      </span>
                    </span>
                    <span className="text-neutral-400" aria-hidden="true">
                      ›
                    </span>
                  </>
                );
                const row = "min-h-[44px] min-w-[44px] flex items-center gap-3 px-4 py-3";
                return (
                  <li key={link.id}>
                    {href ? (
                      <a
                        href={href}
                        className={`${row} active:bg-neutral-200/60 dark:active:bg-white/10`}
                        {...(href.startsWith("https:") ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                      >
                        {content}
                      </a>
                    ) : (
                      <span className={`${row} opacity-40`} aria-disabled="true">
                        {content}
                      </span>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>
    </section>
  );
}
