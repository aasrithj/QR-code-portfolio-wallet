"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { CARD } from "@/config/card";
import { JOURNEY, PROJECTS, SECTIONS, type SectionId, type Skill } from "@/config/portfolio";
import { usePlatform } from "@/hooks/usePlatform";
import type { Insets } from "@/lib/framing";
import { AvatarErrorBoundary } from "./avatar/AvatarErrorBoundary";
import { AvatarFallback } from "./avatar/AvatarFallback";
import { Icon } from "./portfolio/Icon";
import { OutLink } from "./portfolio/OutLink";
import { SectionPanel } from "./portfolio/SectionPanel";
import { useToast } from "./share-sheet/Toast";
import { WalletShareModal } from "./share-sheet/WalletShareModal";

// three.js stays out of the initial bundle.
const SceneCanvas = dynamic(() => import("./scene/SceneCanvas"), { ssr: false });

const noopSubscribe = () => () => {};

/** Pass-save QR lands on /card?save=1. Read without useSearchParams so the page stays statically rendered. */
function useSaveParam(): boolean {
  return useSyncExternalStore(
    noopSubscribe,
    () => new URLSearchParams(window.location.search).get("save") === "1",
    () => false,
  );
}

type Stage = "loading" | "3d" | "fallback";

export function CardExperience() {
  const platform = usePlatform();
  const autoOpen = useSaveParam();
  const [opened, setOpened] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const shareOpen = opened || (autoOpen && !dismissed);
  const setShareOpen = (open: boolean) => {
    setOpened(open);
    if (!open) setDismissed(true);
  };
  const toast = useToast();

  const [stage, setStage] = useState<Stage>("loading");
  const [section, setSection] = useState<SectionId | null>(null);
  const [project, setProject] = useState(PROJECTS.length - 1); // newest first on the monitor
  const [stop, setStop] = useState(0);
  const [skill, setSkill] = useState<Skill>("JavaScript");

  const onReady = useCallback(() => setStage((s) => (s === "loading" ? "3d" : s)), []);
  const onUnavailable = useCallback(() => setStage("fallback"), []);

  const pins = useRef<Partial<Record<SectionId, HTMLElement | null>>>({});
  const lastPin = useRef<SectionId | null>(null);
  const open = useCallback((id: SectionId) => {
    lastPin.current ??= id;
    setSection(id);
  }, []);
  const close = useCallback(() => {
    setSection(null);
    const id = lastPin.current;
    lastPin.current = null;
    if (id) requestAnimationFrame(() => pins.current[id]?.focus({ preventScroll: true }));
  }, []);

  // Tell the camera which part of the screen is free of UI.
  const main = useRef<HTMLElement>(null);
  const header = useRef<HTMLElement>(null);
  const dock = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLElement>(null);
  const [insets, setInsets] = useState<Insets>({ top: 120, right: 0, bottom: 100, left: 0 });
  useEffect(() => {
    const measure = () => {
      const box = main.current!.getBoundingClientRect();
      const wide = box.width >= 700;
      const next: Insets = { top: 12, right: 0, bottom: 12, left: 0 };
      if (panel.current) {
        // offset* ignores the slide-in transform, so the camera heads straight for the final position.
        if (wide) next.right = box.width - panel.current.offsetLeft;
        else next.bottom = box.height - panel.current.offsetTop + 8;
      } else if (wide) {
        next.left = dock.current!.offsetWidth;
      } else {
        next.top = header.current!.offsetHeight;
        next.bottom = dock.current!.offsetHeight;
      }
      setInsets((p) => (p.top === next.top && p.right === next.right && p.bottom === next.bottom && p.left === next.left ? p : next));
    };
    measure();
    const ro = new ResizeObserver(measure);
    for (const el of [main.current, header.current, dock.current, panel.current]) if (el) ro.observe(el);
    return () => ro.disconnect();
  }, [section]);

  const screen = section === "journey" ? PROJECTS.find((p) => p.id === JOURNEY[stop]!.project)!.image : PROJECTS[project]!.image;

  return (
    <main ref={main} data-stage={stage} data-section={section ?? "home"} className="stage text-ink">
      {stage === "fallback" ? (
        <div className="absolute inset-0">
          <AvatarFallback />
        </div>
      ) : (
        <div className="absolute inset-0 transition-opacity duration-500 motion-reduce:transition-none" style={{ opacity: stage === "loading" ? 0 : 1 }}>
          <AvatarErrorBoundary onError={onUnavailable}>
            <SceneCanvas
              section={section}
              onSection={(id) => (id === "work" && section === "work" ? setProject((p) => (p + 1) % PROJECTS.length) : open(id))}
              onCard={() => setShareOpen(true)}
              screen={screen}
              stop={stop}
              skill={section === "skills" ? skill : null}
              onSkill={setSkill}
              insets={insets}
              pins={pins}
              onReady={onReady}
              onUnavailable={onUnavailable}
            />
          </AvatarErrorBoundary>
        </div>
      )}

      <header ref={header} className="title pt-safe" inert={section !== null}>
        <h1 className="font-display font-extrabold">{CARD.name}</h1>
        <p>Full-stack developer.{stage !== "fallback" && " Tap anything on my desk."}</p>
      </header>

      <nav aria-label="Portfolio" className="pins" inert={section !== null}>
        {SECTIONS.map((s) => (
          <button
            key={s.id}
            type="button"
            ref={(el) => {
              pins.current[s.id] = el;
            }}
            onClick={() => open(s.id)}
            data-pin={s.id}
            className="pin min-h-[44px] min-w-[44px]"
          >
            <span>{s.label}</span>
          </button>
        ))}
      </nav>

      <div ref={dock} className="dock pb-safe" inert={section !== null}>
        <button
          type="button"
          onClick={() => setShareOpen(true)}
          className="flex h-[52px] min-h-[44px] min-w-[44px] flex-1 items-center justify-center gap-2 rounded-2xl bg-tie px-4 text-[17px] font-bold text-white active:opacity-80"
        >
          <Icon name="card" /> Save my card
        </button>
        <OutLink id="coffee-chat" className="glass flex items-center justify-center gap-2 rounded-2xl bg-white/75 px-4 text-[17px] font-bold active:opacity-80 dark:bg-neutral-900/75">
          <Icon name="calendar" /> Chat
        </OutLink>
      </div>

      {section && (
        <SectionPanel
          ref={panel}
          section={section}
          onSection={open}
          onClose={close}
          project={project}
          onProject={setProject}
          stop={stop}
          onStop={setStop}
          skill={skill}
          onSkill={setSkill}
          has3d={stage !== "fallback"}
        />
      )}

      <WalletShareModal open={shareOpen} onClose={() => setShareOpen(false)} platform={platform} toast={toast.show} toastNode={toast.node} />
    </main>
  );
}
