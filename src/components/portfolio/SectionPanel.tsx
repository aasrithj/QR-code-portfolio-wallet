"use client";

/* eslint-disable @next/next/no-img-element -- small pre-sized WebP files */
import { useEffect, useRef, useState, type ReactNode, type Ref } from "react";
import type { LinkId } from "@/config/links";
import { ABOUT, ARENAS, JOURNEY, PROJECTS, SKILLS, type SectionId, type Skill } from "@/config/portfolio";
import { asset } from "@/lib/asset";
import { Icon, type IconName } from "./Icon";
import { OutLink } from "./OutLink";

const chip = (on: boolean) =>
  `rounded-full px-2 text-[15px] tiny:px-0! tiny:text-[13px]! font-semibold transition-colors motion-reduce:transition-none ${on ? "bg-accent text-black" : "bg-ink/8 text-ink"}`;
const PRIMARY = "flex items-center justify-center gap-2 rounded-full bg-accent px-5 py-3 text-[16px] font-bold text-black active:opacity-80 tiny:px-2 tiny:text-[14px]";
const ROUND = "grid min-h-[44px] min-w-[44px] place-items-center rounded-full bg-ink/8 active:bg-ink/20";

function About({ skill, onSkill }: { skill: Skill; onSkill: (s: Skill) => void }) {
  const used = PROJECTS.filter((p) => p.stack.includes(skill));
  return (
    <>
      <p className="text-[16px] leading-snug tiny:text-[13px]">{ABOUT.text}</p>
      <p className="mt-2 text-[15px] leading-snug text-soft sideways:mt-1 tiny:text-[13px]">{ABOUT.extra}</p>
      <div className="mt-3 grid grid-cols-3 gap-2">
        {SKILLS.map((s) => (
          <button key={s} type="button" aria-pressed={s === skill} onClick={() => onSkill(s)} className={`min-h-[44px] min-w-[44px] ${chip(s === skill)}`}>
            {s}
          </button>
        ))}
      </div>
      <p className="mt-3 min-h-[2.7em] sideways:mt-2 sideways:min-h-0 text-[14px] leading-snug text-soft" aria-live="polite">
        {used.length === PROJECTS.length ? `I used ${skill} in all six projects here.` : `I used ${skill} in ${used.map((p) => p.name).join(" and ")}.`}
      </p>
    </>
  );
}

function Journey({ stop, onStop }: { stop: number; onStop: (n: number) => void }) {
  const s = JOURNEY[stop]!;
  const last = JOURNEY.length - 1;
  const half = `${50 / JOURNEY.length}%`;
  return (
    <>
      <div className="relative -mx-1 grid grid-cols-7">
        <div className="absolute top-[22px] h-[3px] -translate-y-1/2 rounded-full bg-ink/15" style={{ left: half, right: half }} aria-hidden="true">
          <div
            className="h-full rounded-full bg-linear-to-r from-[#6d3bff] to-accent transition-[width] duration-500 motion-reduce:transition-none"
            style={{ width: `${(stop / last) * 100}%` }}
          />
        </div>
        {JOURNEY.map((j, n) => (
          <button key={j.tick} type="button" onClick={() => onStop(n)} aria-current={n === stop ? "step" : undefined} aria-label={`${j.when}: ${j.title}`} className="stop relative flex min-h-[44px] min-w-[44px] tiny:min-w-0 flex-col items-center">
            <span className="grid h-[44px] place-items-center">
              <span className="stop-dot grid size-[26px] place-items-center rounded-full">
                <span
                  className={`block rounded-full transition-all duration-300 motion-reduce:transition-none ${
                    n === stop ? "size-5 bg-[#e6d5ff] shadow-[0_0_0_5px_rgb(159_106_255/0.35),0_0_24px_6px_rgb(159_106_255/0.8)]" : n < stop ? "size-3 bg-accent" : "size-3 bg-[#4a4256]"
                  }`}
                />
              </span>
            </span>
            <span className={`-mt-1 text-center text-[13px] leading-none whitespace-nowrap ${n === stop ? "font-bold" : "text-soft tiny:invisible"}`}>{j.tick}</span>
          </button>
        ))}
      </div>
      <div className="mt-4 min-h-[8.2em]" aria-live="polite">
        <p className="text-[14px] font-semibold text-accent">{s.when}</p>
        <h3 className="mt-0.5 text-[20px] leading-tight font-bold tiny:text-[17px]">{s.title}</h3>
        <p className="mt-1.5 text-[15px] leading-snug text-soft tiny:text-[13px]">{s.detail}</p>
      </div>
      <div className="flex items-center gap-2">
        <button type="button" onClick={() => onStop(Math.max(0, stop - 1))} disabled={stop === 0} aria-label="Earlier" className={`${ROUND} min-h-[44px] min-w-[44px] disabled:opacity-30`}>
          <Icon name="prev" />
        </button>
        <button type="button" onClick={() => onStop(stop === last ? 0 : stop + 1)} className={`${PRIMARY} min-h-[44px] min-w-[44px] flex-1 py-2.5!`}>
          {stop === last ? "Start over" : "What happened next"}
        </button>
      </div>
    </>
  );
}

function Awards() {
  const [id, setId] = useState(ARENAS[0]!.id);
  const arena = ARENAS.find((a) => a.id === id)!;
  return (
    <>
      <div className="grid grid-cols-3 gap-2 sideways:grid-cols-6 sideways:gap-1">
        {ARENAS.map((a) => (
          <button key={a.id} type="button" aria-pressed={a.id === id} onClick={() => setId(a.id)} className={`min-h-[44px] min-w-[44px] sideways:px-0! sideways:text-[13px]! ${chip(a.id === id)}`}>
            {a.name}
          </button>
        ))}
      </div>
      <div className="mt-3 min-h-[222px] short:min-h-[204px] sideways:mt-2 sideways:min-h-0" aria-live="polite">
        <p className="text-[14px] leading-snug text-soft">{arena.role}</p>
        <ul className="mt-1.5">
          {arena.awards.map((a) => (
            <li key={a.result + a.event + a.when} className="flex items-baseline gap-2 border-t border-ink/10 py-[5px] text-[14px] leading-[1.35] short:py-[3px] max-[310px]:flex-wrap max-[310px]:gap-y-0 tiny:text-[12px]">
              <span className={`shrink-0 font-bold max-[310px]:basis-full ${a.top ? "text-accent" : ""}`}>{a.result}</span>
              <span className="min-w-0 flex-1 text-ink/85">{a.event}</span>
              <span className="shrink-0 text-[13px] text-soft">{a.when}</span>
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}

function Work({ index, onIndex }: { index: number; onIndex: (n: number) => void }) {
  const p = PROJECTS[index]!;
  const last = PROJECTS.length - 1;
  const go = (d: number) => onIndex(Math.min(last, Math.max(0, index + d)));
  const startX = useRef<number | null>(null);
  return (
    <div
      className="touch-pan-y sideways:grid sideways:grid-cols-[38%_1fr] sideways:gap-x-4"
      onPointerDown={(e) => (startX.current = e.clientX)}
      onPointerUp={(e) => {
        const dx = startX.current === null ? 0 : e.clientX - startX.current;
        startX.current = null;
        if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1);
      }}
      onPointerCancel={() => (startX.current = null)}
    >
      <img
        key={p.id}
        src={asset(p.image)}
        alt={`Screenshot of ${p.name}`}
        width={1024}
        height={640}
        draggable={false}
        className="h-[clamp(104px,21dvh,230px)] w-full rounded-2xl object-cover object-top sideways:h-full motion-safe:animate-[fade-in_350ms_ease-out]"
      />
      <div className="mt-3 min-h-[8.4em] sideways:mt-0" aria-live="polite">
        <div className="flex items-baseline justify-between gap-3">
          <h3 className="text-[21px] leading-tight font-bold">{p.name}</h3>
          <span className="text-[14px] text-soft">
            {index + 1} of {PROJECTS.length}
          </span>
        </div>
        <p className="text-[14px] font-semibold text-accent">{p.event}</p>
        <p className="mt-1 text-[15px] leading-snug tiny:text-[13px]">{p.blurb}</p>
        <p className="mt-1 text-[14px] text-soft">{p.stack.join(", ")}</p>
      </div>
      <div className="mt-2 flex gap-2 sideways:col-span-2">
        <button type="button" onClick={() => go(-1)} disabled={index === 0} aria-label="Previous project" className={`${ROUND} min-h-[44px] min-w-[44px] disabled:opacity-30`}>
          <Icon name="prev" />
        </button>
        <OutLink id={p.id} className={`${PRIMARY} flex-1 py-2.5!`}>
          {p.cta} <Icon name="out" />
        </OutLink>
        <button type="button" onClick={() => go(1)} disabled={index === last} aria-label="Next project" className={`${ROUND} min-h-[44px] min-w-[44px] disabled:opacity-30`}>
          <Icon name="next" />
        </button>
      </div>
    </div>
  );
}

const CONTACTS: { id: LinkId; label: string; icon: IconName }[] = [
  { id: "email", label: "Email", icon: "mail" },
  { id: "linkedin", label: "LinkedIn", icon: "linkedin" },
  { id: "github", label: "GitHub", icon: "github" },
  { id: "github-2", label: "Alternate GitHub", icon: "github" },
  { id: "youtube", label: "YouTube", icon: "youtube" },
  { id: "dribbble", label: "Dribbble", icon: "dribbble" },
  { id: "linktree", label: "Linktree", icon: "linktree" },
  { id: "portfolio", label: "Full site", icon: "out" },
];

function Contact() {
  return (
    <>
      <p className="text-[16px] leading-snug tiny:text-[14px]">Got an idea to build together, or just a question? I&apos;m happy to help.</p>
      <OutLink id="coffee-chat" className={`${PRIMARY} mt-3`}>
        <Icon name="calendar" /> Schedule a chat
      </OutLink>
      <div className="mt-2 grid grid-cols-6 gap-2 sideways:grid-cols-4">
        {CONTACTS.map((c) => (
          <OutLink key={c.id} id={c.id} className="col-span-2 nth-[n+7]:col-span-3 sideways:col-span-1! flex flex-col items-center justify-center gap-1 rounded-2xl bg-ink/8 px-1 py-2 text-center text-[14px] tiny:text-[12px] leading-tight font-semibold active:bg-ink/20">
            <Icon name={c.icon} /> {c.label}
          </OutLink>
        ))}
      </div>
    </>
  );
}

interface SectionPanelProps {
  ref?: Ref<HTMLElement>;
  section: SectionId;
  /** Closed, but still sliding out. */
  leaving: boolean;
  onLeft: () => void;
  onClose: () => void;
  project: number;
  onProject: (n: number) => void;
  stop: number;
  onStop: (n: number) => void;
  skill: Skill;
  onSkill: (s: Skill) => void;
}

const TITLES: Record<SectionId, string> = { about: "About me", journey: "My journey", awards: "Awards", work: "My work", contact: "Reach out" };

/** The open section. Sized to its content, so nothing here scrolls on a phone. */
export function SectionPanel({ ref, section, leaving, onLeft, onClose, project, onProject, stop, onStop, skill, onSkill }: SectionPanelProps) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (!leaving) heading.current?.focus({ preventScroll: true });
  }, [section, leaving]);
  useEffect(() => {
    if (leaving) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && !document.querySelector("dialog[open]") && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, leaving]);

  const body: Record<SectionId, ReactNode> = {
    about: <About skill={skill} onSkill={onSkill} />,
    journey: <Journey stop={stop} onStop={onStop} />,
    awards: <Awards />,
    work: <Work index={project} onIndex={onProject} />,
    contact: <Contact />,
  };
  return (
    <section
      ref={ref}
      aria-labelledby="panel-title"
      inert={leaving}
      data-leaving={leaving || undefined}
      onAnimationEnd={(e) => leaving && e.target === e.currentTarget && onLeft()}
      className="panel glass motion-safe:animate-[panel-in_700ms_cubic-bezier(0.22,1,0.36,1)]"
    >
      <div className="mb-2 flex items-center justify-between gap-2">
        <h2 id="panel-title" ref={heading} tabIndex={-1} className="text-[25px] leading-none font-bold outline-none">
          {TITLES[section]}
        </h2>
        <button type="button" onClick={onClose} aria-label="Close" className={`${ROUND} min-h-[44px] min-w-[44px]`}>
          <Icon name="close" />
        </button>
      </div>
      <div key={section} className="motion-safe:animate-[fade-in_450ms_ease-out]">
        {body[section]}
      </div>
    </section>
  );
}
