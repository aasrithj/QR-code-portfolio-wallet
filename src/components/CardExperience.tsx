"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { PROJECTS, type SectionId, type Skill } from "@/config/portfolio";
import { useIntro } from "@/hooks/useIntro";
import { usePlatform } from "@/hooks/usePlatform";
import { asset } from "@/lib/asset";
import { isWide, type Insets } from "@/lib/framing";
import { AvatarErrorBoundary } from "./avatar/AvatarErrorBoundary";
import { AvatarFallback } from "./avatar/AvatarFallback";
import { CursorGlow } from "./portfolio/CursorGlow";
import { Icon } from "./portfolio/Icon";
import { OutLink } from "./portfolio/OutLink";
import { RoleSwap } from "./portfolio/RoleSwap";
import { SectionPanel } from "./portfolio/SectionPanel";
import { SiteNav } from "./portfolio/SiteNav";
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

const SOCIALS = [
  { id: "github", label: "GitHub" },
  { id: "linkedin", label: "LinkedIn" },
  { id: "youtube", label: "YouTube" },
  { id: "dribbble", label: "Dribbble" },
  { id: "linktree", label: "Linktree" },
] as const;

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
  const [leaving, setLeaving] = useState<SectionId | null>(null); // still sliding out
  const [project, setProject] = useState(PROJECTS.findIndex((p) => p.id === "real-ai-ze")); // the hackathon winner first
  const [stop, setStop] = useState(0);
  const [skill, setSkill] = useState<Skill>("HTML");

  const onReady = useCallback(() => setStage((s) => (s === "loading" ? "3d" : s)), []);
  const onUnavailable = useCallback(() => setStage("fallback"), []);

  const { rootRef: main, sceneRef: scene, finish: finishIntro } = useIntro(stage !== "loading");

  const top = useRef<HTMLElement>(null);
  const burger = useRef<HTMLButtonElement>(null);
  const close = useCallback(() => {
    // The section's link, or the hamburger when the link is folded away.
    const link = top.current?.querySelector<HTMLElement>("[data-tab][aria-expanded=true]");
    (burger.current?.offsetParent ? burger.current : link)?.focus({ preventScroll: true });
    setLeaving(section);
    setSection(null);
  }, [section]);
  const openSection = (s: SectionId) => {
    finishIntro();
    setLeaving(null);
    if (s === "about") setSkill("HTML"); // About always starts on HTML
    setSection(s);
  };

  // Tell the camera which part of the screen is free of UI.
  const hello = useRef<HTMLHeadingElement>(null);
  const panel = useRef<HTMLElement>(null);
  const [insets, setInsets] = useState<Insets>({ top: 170, right: 0, bottom: 0, left: 0 });
  useEffect(() => {
    const measure = () => {
      const box = main.current!.getBoundingClientRect();
      const wide = isWide(box.width, box.height);
      const bar = top.current!.offsetHeight;
      const next: Insets = { top: wide ? bar + box.height * 0.035 : hello.current!.offsetTop + hello.current!.offsetHeight + 10, right: 0, bottom: 0, left: 0 };
      if (section && panel.current) {
        // offset* ignores the slide-in transform, so the camera heads straight for the final position.
        next.top = bar * 0.8;
        if (wide) Object.assign(next, { right: box.width - panel.current.offsetLeft, bottom: box.height * 0.12 });
        else next.bottom = box.height - panel.current.offsetTop + 4;
      }
      setInsets((p) => ((Object.keys(p) as (keyof Insets)[]).every((k) => p[k] === next[k]) ? p : next));
    };
    measure();
    const ro = new ResizeObserver(measure);
    for (const el of [main.current, top.current, hello.current, panel.current]) if (el) ro.observe(el);
    return () => ro.disconnect();
  }, [main, section]);

  return (
    <main ref={main} onDragStart={(e) => e.preventDefault()} data-intro="wait" data-stage={stage} data-section={section ?? "home"} className="stage">
      <div className="halo" aria-hidden="true" />
      {stage === "fallback" ? (
        <div ref={scene} className="absolute inset-0">
          <AvatarFallback />
        </div>
      ) : (
        <div ref={scene} className="absolute inset-0" style={{ opacity: stage === "loading" ? 0 : 1 }}>
          <AvatarErrorBoundary onError={onUnavailable}>
            <SceneCanvas section={section} skill={skill} onSkill={setSkill} insets={insets} onReady={onReady} onUnavailable={onUnavailable} />
          </AvatarErrorBoundary>
        </div>
      )}

      <div className="shade" style={{ height: insets.bottom + 40 }} aria-hidden="true" />

      <header ref={top} className="topbar pt-safe">
        <button type="button" onClick={() => window.location.reload()} aria-label="Aasrith Jangala, reload the page" className="logo min-h-[44px] min-w-[44px]">
          {/* eslint-disable-next-line @next/next/no-img-element -- a small fixed-size PNG */}
          <img src={asset("/logo.png?v=4")} alt="" width={36} height={36} />
        </button>
        <SiteNav section={section} onSection={(s) => (s ? openSection(s) : close())} onSave={() => setShareOpen(true)} toggleRef={burger} />
        <button type="button" onClick={() => setShareOpen(true)} className="save flex shrink-0 min-h-[44px] min-w-[44px] items-center gap-2 rounded-full bg-accent px-[clamp(10px,4vw,16px)] whitespace-nowrap text-[15px] font-bold text-black active:opacity-80">
          <Icon name="card" /> Save card
        </button>
      </header>

      <h1 ref={hello} className="hello">
        <span className="lead">Hello! I&apos;m</span> <span className="name">Aasrith</span> <span className="name">Jangala</span>
      </h1>
      <RoleSwap />

      <div className="rail" inert={section !== null}>
        {SOCIALS.map((l) => (
          <OutLink key={l.id} id={l.id} label={l.label} className="grid place-items-center active:text-accent">
            <Icon name={l.id} className="size-[25px]" />
          </OutLink>
        ))}
      </div>

      {(section ?? leaving) && (
        <SectionPanel ref={panel} section={(section ?? leaving)!} leaving={section === null} onLeft={() => setLeaving(null)} onClose={close} project={project} onProject={setProject} stop={stop} onStop={setStop} skill={skill} onSkill={setSkill} />
      )}

      <WalletShareModal open={shareOpen} onClose={() => setShareOpen(false)} platform={platform} toast={toast.show} toastNode={toast.node} />
      <CursorGlow raise={shareOpen} />
    </main>
  );
}
