"use client";

import { useEffect, useRef, useState, type Ref } from "react";
import { SECTIONS, type SectionId } from "@/config/portfolio";
import { Icon } from "./Icon";

interface SiteNavProps {
  section: SectionId | null;
  /** Called with the tapped section, or null when the open one is tapped again. */
  onSection: (s: SectionId | null) => void;
  /** "Save card", which moves into the menu on screens too narrow for it in the top bar. */
  onSave: () => void;
  /** Focus returns here when a panel closes and its link is hidden inside the menu. */
  toggleRef: Ref<HTMLButtonElement>;
}

/**
 * Section links. Inline in the top bar on wide screens; a hamburger menu on small ones, where they drop
 * down one after another. The motion is CSS (.menu in globals.css) and is off with prefers-reduced-motion.
 */
export function SiteNav({ section, onSection, onSave, toggleRef }: SiteNavProps) {
  const [open, setOpen] = useState(false);
  const nav = useRef<HTMLElement>(null);

  const focusToggle = () => nav.current?.parentElement?.querySelector<HTMLElement>(".burger")?.focus();

  // Capture phase, so Escape closes the menu before it reaches an open panel.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.stopPropagation();
      setOpen(false);
      focusToggle();
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [open]);

  // Rotating or resizing swaps the two layouts; don't animate between them.
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const onResize = () => {
      if (!nav.current) return;
      nav.current.dataset.still = "";
      clearTimeout(timer);
      timer = setTimeout(() => delete nav.current?.dataset.still, 200);
    };
    window.addEventListener("resize", onResize);
    return () => {
      window.removeEventListener("resize", onResize);
      clearTimeout(timer);
    };
  }, []);

  return (
    <>
      <div className="scrim" data-open={open} onClick={() => setOpen(false)} aria-hidden="true" />
      <nav ref={nav} id="site-navigation" aria-label="Portfolio" className="menu" data-open={open}>
        {SECTIONS.map((s) => (
          <button
            key={s.id}
            type="button"
            data-tab={s.id}
            aria-expanded={section === s.id}
            onClick={() => {
              setOpen(false);
              onSection(section === s.id ? null : s.id);
            }}
            className="min-h-[44px] min-w-[44px]"
          >
            {s.label}
            <Icon name="next" className="go size-5" />
          </button>
        ))}
        <button
          type="button"
          onClick={() => {
            setOpen(false);
            focusToggle(); // closing the sheet returns focus here, and this button is hidden by then
            onSave();
          }}
          className="menu-save min-h-[44px] min-w-[44px] bg-accent text-black"
        >
          <Icon name="card" /> Save card
        </button>
      </nav>
      <button
        ref={toggleRef}
        type="button"
        aria-expanded={open}
        aria-controls="site-navigation"
        aria-label={open ? "Close navigation menu" : "Open navigation menu"}
        onClick={() => setOpen(!open)}
        className="burger min-h-[44px] min-w-[44px]"
      >
        <span />
        <span />
        <span />
      </button>
    </>
  );
}
