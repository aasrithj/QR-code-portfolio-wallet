import type { LinkId } from "@/config/links";

/**
 * Portfolio content. Facts come from aasrithjangala.xyz and the public project repositories;
 * journey months are when each repository was created.
 */

export const SECTIONS = [
  { id: "about", label: "About me" },
  { id: "journey", label: "My journey" },
  { id: "work", label: "Projects" },
  { id: "skills", label: "Skills" },
  { id: "contact", label: "Say hi" },
] as const;

export type SectionId = (typeof SECTIONS)[number]["id"];

export const ABOUT = {
  text: "I'm 15, a freshman at the Center for Information Technology at Deep Run High School, and I love math, web development and public speaking.",
  arenas: [
    { name: "Hackathons", note: "I build for real people: patients, seafarers, neurodivergent learners. Six projects shipped so far." },
    { name: "MUN & Debate", note: "I like standing up and making a case. I've earned awards for speaking as well as for what I build." },
    { name: "FBLA & TSA", note: "Business and technology competitions, where the building and the public speaking meet." },
    { name: "Volleyball", note: "Away from the keyboard I play competitive volleyball, or I'm out with friends." },
  ],
} as const;

export const SKILLS = ["HTML", "CSS", "JavaScript", "GSAP", "Java", "Python"] as const;
export type Skill = (typeof SKILLS)[number];

export interface Project {
  id: LinkId;
  name: string;
  kind: string;
  blurb: string;
  /** 1024x640 screenshot, shown on the 3D monitor. */
  image: string;
  stack: readonly string[];
  cta: string;
}

export const PROJECTS: readonly Project[] = [
  {
    id: "healthsync",
    name: "HealthSync",
    kind: "Environmental health",
    blurb: "Tells people with asthma or heat sensitivity when it's safe to go outside, and plans their day around it.",
    image: "/scene/health-sync.webp",
    stack: ["HTML", "CSS", "JavaScript"],
    cta: "Open HealthSync",
  },
  {
    id: "real-ai-ze",
    name: "Real-AI-ze",
    kind: "AI footprint tracker",
    blurb: "Estimates the energy, water and CO₂ cost of everyday AI use, and compares it to things you already do.",
    image: "/scene/real-ai-ze.webp",
    stack: ["HTML", "CSS", "JavaScript", "Java", "Swift"],
    cta: "Open Real-AI-ze",
  },
  {
    id: "nocturnenight",
    name: "NocturneNight",
    kind: "Browser horror game",
    blurb: "A Halloween invite that pulls you into a haunted underside. Solve the puzzles and escape before 3:00 AM.",
    image: "/scene/nocturne-night.webp",
    stack: ["HTML", "CSS", "JavaScript", "GSAP"],
    cta: "Play NocturneNight",
  },
  {
    id: "calmweb-ai",
    name: "CalmWeb AI",
    kind: "Accessibility extension",
    blurb: "Turns overwhelming websites into calm, readable pages so neurodivergent learners can focus.",
    image: "/scene/calmweb-ai.webp",
    stack: ["HTML", "CSS", "JavaScript", "Python"],
    cta: "Get CalmWeb AI",
  },
  {
    id: "space-lifespan",
    name: "Space LifeSpan",
    kind: "Orbital monitoring",
    blurb: "Tracks satellite lifespans, space weather and natural hazards on a live map, using NASA and CelesTrak data.",
    image: "/scene/space-lifespan.webp",
    stack: ["HTML", "CSS", "JavaScript", "Java"],
    cta: "Open Space LifeSpan",
  },
  {
    id: "left-aboard",
    name: "Left Aboard",
    kind: "Ship safety check",
    blurb: "Helps Indian seafarers check a ship against government, sanctions and abandonment data before they sign.",
    image: "/scene/left-aboard.webp",
    stack: ["HTML", "CSS", "JavaScript"],
    cta: "Open Left Aboard",
  },
];

export interface JourneyStop {
  when: string;
  event: string;
  detail: string;
  project: LinkId;
}

/** Oldest first. */
export const JOURNEY: readonly JourneyStop[] = [
  { when: "Aug", event: "Congressional App Challenge", detail: "Built HealthSync with a team of four.", project: "healthsync" },
  { when: "Oct", event: "804 Hacks", detail: "Built Real-AI-ze with a team of three.", project: "real-ai-ze" },
  { when: "Oct 31", event: "Kiroween", detail: "Turned a party invite into NocturneNight, a 3D horror game.", project: "nocturnenight" },
  { when: "Nov", event: "Mark Cuban AI Foundation Launchpad", detail: "Built CalmWeb AI on my own, with an AI model that runs in the browser.", project: "calmweb-ai" },
  { when: "Late Nov", event: "Henrico Innovation Challenge", detail: "Built Space LifeSpan with a team of four.", project: "space-lifespan" },
  { when: "Dec", event: "Blind Spot Hackathon", detail: "Built Left Aboard with team Byte Bandits.", project: "left-aboard" },
];

export const JOURNEY_YEAR = "2026";
