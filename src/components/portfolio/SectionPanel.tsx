"use client";

/* eslint-disable @next/next/no-img-element -- small pre-sized WebP files */
import { useEffect, useRef, useState, type ReactNode, type Ref } from "react";
import type { LinkId } from "@/config/links";
import { ABOUT, JOURNEY, JOURNEY_YEAR, PROJECTS, SECTIONS, SKILLS, type SectionId, type Skill } from "@/config/portfolio";
import { Icon, type IconName } from "./Icon";
import { OutLink } from "./OutLink";

const CHIP = "rounded-full px-4 text-[15px] font-semibold transition-colors motion-reduce:transition-none";
const chip = (on: boolean) => `${CHIP} ${on ? "bg-ink text-paper" : "bg-ink/8 text-ink"}`;
const PRIMARY = "flex items-center justify-center gap-2 rounded-2xl bg-tie px-5 py-3 text-[16px] font-bold text-white active:opacity-80";

function About() {
  const [i, setI] = useState(0);
  return (
    <>
      <p className="text-[16px] leading-snug">{ABOUT.text}</p>
      <div className="mt-3 grid grid-cols-2 gap-2">
        {ABOUT.arenas.map((a, n) => (
          <button key={a.name} type="button" aria-pressed={i === n} onClick={() => setI(n)} className={`min-h-[44px] min-w-[44px] ${chip(i === n)}`}>
            {a.name}
          </button>
        ))}
      </div>
      <p className="mt-3 min-h-[4.2em] text-[15px] leading-snug text-soft" aria-live="polite">
        {ABOUT.arenas[i]!.note}
      </p>
    </>
  );
}

interface JourneyProps {
  stop: number;
  onStop: (n: number) => void;
  onProject: (id: LinkId) => void;
}

function Journey({ stop, onStop, onProject }: JourneyProps) {
  const s = JOURNEY[stop]!;
  const project = PROJECTS.find((p) => p.id === s.project)!;
  return (
    <>
      <div className="relative -mx-1 grid grid-cols-6">
        <div className="absolute top-[22px] right-[8.33%] left-[8.33%] h-1 -translate-y-1/2 rounded-full bg-ink/15" aria-hidden="true">
          <div
            className="h-full rounded-full bg-tie transition-[width] duration-300 motion-reduce:transition-none"
            style={{ width: `${(stop / (JOURNEY.length - 1)) * 100}%` }}
          />
        </div>
        {JOURNEY.map((j, n) => (
          <button
            key={j.event}
            type="button"
            onClick={() => onStop(n)}
            aria-current={n === stop ? "step" : undefined}
            aria-label={`${j.when} ${JOURNEY_YEAR}: ${j.event}`}
            className="relative flex min-h-[44px] min-w-[44px] flex-col items-center"
          >
            <span className="grid h-[44px] place-items-center">
              <span
                className={`block rounded-full border-[3px] transition-all motion-reduce:transition-none ${
                  n === stop ? "size-6 border-white bg-tie shadow-[0_0_0_4px_rgb(227_23_47/0.3)]" : n < stop ? "size-4 border-tie bg-tie" : "size-4 border-ink/30 bg-paper"
                }`}
              />
            </span>
            <span className={`-mt-1 text-center text-[13px] leading-tight ${n === stop ? "font-bold" : "text-soft"}`}>{j.when}</span>
          </button>
        ))}
      </div>
      <div className="mt-3 min-h-[7.4em]" aria-live="polite">
        <p className="text-[14px] font-semibold text-soft">
          {s.when} {JOURNEY_YEAR}
        </p>
        <h3 className="font-display text-[20px] leading-tight font-bold">{s.event}</h3>
        <p className="mt-1 text-[15px] leading-snug text-soft">{s.detail}</p>
      </div>
      <button
        type="button"
        onClick={() => onProject(s.project)}
        className="flex min-h-[44px] min-w-[44px] w-full items-center gap-3 rounded-2xl bg-ink/8 p-2 pr-4 text-left active:bg-ink/15"
      >
        <img src={project.image} alt="" width={1024} height={640} className="h-11 w-[70px] rounded-lg object-cover" />
        <span className="flex-1 text-[16px] font-semibold">See {project.name}</span>
        <Icon name="next" />
      </button>
    </>
  );
}

interface WorkProps {
  index: number;
  onIndex: (n: number) => void;
  /** Without WebGL there is no monitor, so the panel shows the picture itself. */
  showImage: boolean;
}

function Work({ index, onIndex, showImage }: WorkProps) {
  const p = PROJECTS[index]!;
  const go = (d: number) => onIndex((index + d + PROJECTS.length) % PROJECTS.length);
  const startX = useRef<number | null>(null);
  return (
    <div
      className="touch-pan-y"
      onPointerDown={(e) => (startX.current = e.clientX)}
      onPointerUp={(e) => {
        const dx = startX.current === null ? 0 : e.clientX - startX.current;
        startX.current = null;
        if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1);
      }}
      onPointerCancel={() => (startX.current = null)}
    >
      {showImage && <img src={p.image} alt={`Screenshot of ${p.name}`} width={1024} height={640} className="mb-3 h-[22dvh] w-full rounded-2xl object-cover object-top" />}
      <div className="min-h-[8.6em]" aria-live="polite">
        <div className="flex items-baseline justify-between gap-3">
          <h3 className="font-display text-[22px] leading-tight font-bold">{p.name}</h3>
          <span className="text-[14px] text-soft">
            {index + 1} of {PROJECTS.length}
          </span>
        </div>
        <p className="text-[14px] font-semibold text-soft">{p.kind}</p>
        <p className="mt-1.5 text-[15px] leading-snug">{p.blurb}</p>
        <p className="mt-1.5 text-[14px] text-soft">{p.stack.join(", ")}</p>
      </div>
      <div className="mt-3 flex gap-2">
        <button type="button" onClick={() => go(-1)} aria-label="Previous project" className="grid min-h-[44px] min-w-[44px] w-12 place-items-center rounded-2xl bg-ink/8 active:bg-ink/15">
          <Icon name="prev" />
        </button>
        <OutLink id={p.id} className={`${PRIMARY} flex-1`}>
          {p.cta} <Icon name="out" />
        </OutLink>
        <button type="button" onClick={() => go(1)} aria-label="Next project" className="grid min-h-[44px] min-w-[44px] w-12 place-items-center rounded-2xl bg-ink/8 active:bg-ink/15">
          <Icon name="next" />
        </button>
      </div>
    </div>
  );
}

function Skills({ skill, onSkill, onProject }: { skill: Skill; onSkill: (s: Skill) => void; onProject: (id: LinkId) => void }) {
  const used = PROJECTS.filter((p) => p.stack.includes(skill));
  return (
    <>
      <div className="grid grid-cols-3 gap-2">
        {SKILLS.map((s) => (
          <button key={s} type="button" aria-pressed={s === skill} onClick={() => onSkill(s)} className={`min-h-[44px] min-w-[44px] px-2! ${chip(s === skill)}`}>
            {s}
          </button>
        ))}
      </div>
      <p className="mt-3 text-[15px] text-soft" aria-live="polite">
        {skill} is in {used.length === PROJECTS.length ? `all ${used.length}` : used.length} of my projects{used.length ? ":" : "."}
      </p>
      <ul className="mt-2 grid grid-cols-6 gap-1.5">
        {PROJECTS.map((p) => {
          const on = used.includes(p);
          return (
            <li key={p.id}>
              <button
                type="button"
                disabled={!on}
                onClick={() => onProject(p.id)}
                aria-label={`See ${p.name}`}
                className={`min-h-[44px] min-w-[44px] h-14 w-full overflow-hidden rounded-xl transition-opacity motion-reduce:transition-none ${on ? "active:opacity-70" : "opacity-15"}`}
              >
                <img src={p.image} alt="" width={1024} height={640} className="h-full w-full object-cover" />
              </button>
            </li>
          );
        })}
      </ul>
    </>
  );
}

const CONTACTS: { id: LinkId; label: string; icon: IconName }[] = [
  { id: "email", label: "Email", icon: "mail" },
  { id: "linkedin", label: "LinkedIn", icon: "linkedin" },
  { id: "github", label: "GitHub", icon: "code" },
  { id: "linktree", label: "Linktree", icon: "tree" },
  { id: "newsletter", label: "Newsletter", icon: "news" },
  { id: "portfolio", label: "Full site", icon: "out" },
];

function Contact() {
  return (
    <>
      <p className="text-[16px] leading-snug">Got an idea to build together, or just a question? I&apos;m happy to help.</p>
      <OutLink id="coffee-chat" className={`${PRIMARY} mt-3`}>
        <Icon name="calendar" /> Schedule a chat
      </OutLink>
      <div className="mt-2 grid grid-cols-3 gap-2">
        {CONTACTS.map((c) => (
          <OutLink key={c.id} id={c.id} className="flex flex-col items-center justify-center gap-1 rounded-2xl bg-ink/8 py-2.5 text-[14px] font-semibold active:bg-ink/15">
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
  onSection: (s: SectionId) => void;
  onClose: () => void;
  project: number;
  onProject: (n: number) => void;
  stop: number;
  onStop: (n: number) => void;
  skill: Skill;
  onSkill: (s: Skill) => void;
  has3d: boolean;
}

/** The open section. Sized to its content, so nothing here scrolls on a phone. */
export function SectionPanel({ ref, section, onSection, onClose, project, onProject, stop, onStop, skill, onSkill, has3d }: SectionPanelProps) {
  const heading = useRef<HTMLHeadingElement>(null);
  const i = SECTIONS.findIndex((s) => s.id === section);
  const next = SECTIONS[(i + 1) % SECTIONS.length]!;

  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
  }, [section]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && !document.querySelector("dialog[open]") && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const openProject = (id: LinkId) => {
    onProject(PROJECTS.findIndex((p) => p.id === id));
    onSection("work");
  };
  const body: Record<SectionId, ReactNode> = {
    about: <About />,
    journey: <Journey stop={stop} onStop={onStop} onProject={openProject} />,
    work: <Work index={project} onIndex={onProject} showImage={!has3d} />,
    skills: <Skills skill={skill} onSkill={onSkill} onProject={openProject} />,
    contact: <Contact />,
  };

  return (
    <section
      ref={ref}
      aria-labelledby="panel-title"
      className="panel glass text-ink bg-white/75 dark:bg-neutral-900/75 motion-safe:animate-[panel-in_380ms_cubic-bezier(0.2,0.9,0.3,1)]"
    >
      <div className="mb-2 flex items-center gap-1">
        <h2 id="panel-title" ref={heading} tabIndex={-1} className="font-display flex-1 text-[26px] leading-none font-extrabold tracking-tight outline-none">
          {SECTIONS[i]!.label}
        </h2>
        <button type="button" onClick={() => onSection(next.id)} className="flex min-h-[44px] min-w-[44px] items-center gap-1 rounded-full px-3 text-[15px] font-semibold active:bg-ink/10">
          {next.label} <Icon name="next" className="size-4" />
        </button>
        <button type="button" onClick={onClose} aria-label="Back to the desk" className="grid min-h-[44px] min-w-[44px] place-items-center rounded-full bg-ink/8 active:bg-ink/15">
          <Icon name="close" />
        </button>
      </div>
      {body[section]}
    </section>
  );
}
