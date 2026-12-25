import type { LinkId } from "@/config/links";

/**
 * Portfolio content. Facts, awards and dates were supplied by Aasrith or come from
 * aasrithjangala.xyz and the public project repositories. Never add anything unconfirmed.
 */

export const SECTIONS = [
  { id: "about", label: "About" },
  { id: "journey", label: "Journey" },
  { id: "awards", label: "Awards" },
  { id: "work", label: "Work" },
  { id: "contact", label: "Contact" },
] as const;

export type SectionId = (typeof SECTIONS)[number]["id"];

/** Home screen: "I'm a determined 15-year-old web DEVELOPER / DESIGNER focused on ..." */
export const HERO = {
  before: "I'm a determined 15-year-old web",
  roles: ["Developer", "Designer"],
  after: "focused on full-stack technologies and creative design.",
} as const;

export const ABOUT = {
  text: "I'm 15, a freshman at the Center for Information Technology at Deep Run High School. I've been building websites since 7th grade, and I've competed in Model UN, FBLA, TSA, debate and robotics.",
  extra: "Off screen, you'll find me playing competitive volleyball.",
} as const;

export const SKILLS = ["HTML", "CSS", "JavaScript", "GSAP", "Java", "Python"] as const;
export type Skill = (typeof SKILLS)[number];

export interface Project {
  id: LinkId;
  name: string;
  /** What it was built for, with any placing. */
  event: string;
  blurb: string;
  /** 1024x640 screenshot, shown in the Work panel. */
  image: string;
  stack: readonly string[];
  cta: string;
}

export const PROJECTS: readonly Project[] = [
  {
    id: "healthsync",
    name: "HealthSync",
    event: "Congressional App Challenge 2026",
    blurb: "Tells people with asthma or heat sensitivity when it's safe to go outside, and plans their day around it.",
    image: "/scene/health-sync.webp",
    stack: ["HTML", "CSS", "JavaScript"],
    cta: "Open HealthSync",
  },
  {
    id: "real-ai-ze",
    name: "Real-AI-ze",
    event: "804 Hacks 2026, 1st place",
    blurb: "Estimates the energy, water and CO₂ cost of everyday AI use, and compares it to things you already do.",
    image: "/scene/real-ai-ze.webp",
    stack: ["HTML", "CSS", "JavaScript", "Java", "Swift"],
    cta: "Open Real-AI-ze",
  },
  {
    id: "nocturnenight",
    name: "NocturneNight",
    event: "Kiroween 2026",
    blurb: "A Halloween invite that pulls you into a haunted underside. Solve the puzzles and escape before 3:00 AM.",
    image: "/scene/nocturne-night.webp",
    stack: ["HTML", "CSS", "JavaScript", "GSAP"],
    cta: "Play NocturneNight",
  },
  {
    id: "calmweb-ai",
    name: "CalmWeb AI",
    event: "Mark Cuban Foundation AI Bootcamp 2026",
    blurb: "Turns overwhelming websites into calm, readable pages so neurodivergent learners can focus.",
    image: "/scene/calmweb-ai.webp",
    stack: ["HTML", "CSS", "JavaScript", "Python"],
    cta: "Get CalmWeb AI",
  },
  {
    id: "space-lifespan",
    name: "Space LifeSpan",
    event: "Henrico Innovation Challenge 2026",
    blurb: "Tracks satellite lifespans, space weather and natural hazards on a live map, using NASA and CelesTrak data.",
    image: "/scene/space-lifespan.webp",
    stack: ["HTML", "CSS", "JavaScript", "Java"],
    cta: "Open Space LifeSpan",
  },
  {
    id: "left-aboard",
    name: "Left Aboard",
    event: "Blind Spot Hackathon 2026",
    blurb: "Helps Indian seafarers check a ship against government, sanctions and abandonment data before they sign.",
    image: "/scene/left-aboard.webp",
    stack: ["HTML", "CSS", "JavaScript"],
    cta: "Open Left Aboard",
  },
];

export interface JourneyStop {
  /** Short timeline label. */
  tick: string;
  when: string;
  title: string;
  detail: string;
}

/** Oldest first. */
export const JOURNEY: readonly JourneyStop[] = [
  { tick: "Start", when: "7th grade", title: "Started coding on my own", detail: "Independent coding and web development ever since: HTML, CSS, JavaScript, GSAP, Python and Java." },
  { tick: "Mar 25", when: "March 2025", title: "2nd in Virginia, FBLA", detail: "Marketing Mix at the State Leadership Conference. The next year I was vice president of my school's chapter." },
  { tick: "Dec 25", when: "December 2025", title: "2nd at Henrico Innovation Challenge", detail: "Demo Day, middle school division. I came back to compete again in 2026." },
  { tick: "Mar 26", when: "March 2026", title: "Best Delegate, TUCMUN II", detail: "My sixth Model UN award, in the year I was Under-Secretary General for MMSMUN 14." },
  { tick: "Aug 26", when: "August 2026", title: "Runner-up, ForMed Future Science Innovators", detail: "One of 12 international finalists, chosen from about 500 submissions." },
  { tick: "Oct 26", when: "October 2026", title: "1st place, 804 Hacks", detail: "Won at Randolph-Macon College with Real-AI-ze, a cross-platform app." },
  { tick: "Now", when: "Today", title: "Freshman at Deep Run's CIT", detail: "Shipping projects, entering hackathons, and looking for people to build with." },
];

export interface Award {
  result: string;
  event: string;
  when: string;
  /** Shown in the accent colour. */
  top?: boolean;
}

export interface Arena {
  id: string;
  name: string;
  role?: string;
  awards: readonly Award[];
}

/** Best results first within each arena. */
export const ARENAS: readonly Arena[] = [
  {
    id: "mun",
    name: "Model UN",
    role: "Under-Secretary General of Specialized Agencies, MMSMUN 14",
    awards: [
      { result: "Best Delegate", event: "TUCMUN II", when: "Mar 2026", top: true },
      { result: "Outstanding Delegate", event: "DRMUN IV", when: "Jan 2026", top: true },
      { result: "Outstanding Delegate", event: "TUCMUN I", when: "Apr 2025", top: true },
      { result: "Honorable Mention", event: "GSMUN XXVII", when: "Mar 2025" },
      { result: "Verbal Commendation", event: "FreeMUN VI", when: "Dec 2025" },
      { result: "Verbal Commendation", event: "WilderMUN I", when: "Apr 2025" },
    ],
  },
  {
    id: "innovation",
    name: "Innovation",
    role: "Summit STEM Fellow 2026, from about 4,500 applicants",
    awards: [
      { result: "1st place", event: "804 Hacks", when: "Oct 2026", top: true },
      { result: "2nd place", event: "Henrico Innovation Challenge", when: "Dec 2025", top: true },
      { result: "Runner-up", event: "ForMed Future Science Innovators", when: "Aug 2026", top: true },
      { result: "Int'l finalist", event: "ForMed, 1 of 12", when: "Jul 2026" },
    ],
  },
  {
    id: "tsa",
    name: "TSA",
    role: "Four-time Virginia state finalist",
    awards: [
      { result: "4th in Virginia", event: "Chapter Team", when: "2026", top: true },
      { result: "6th in Virginia", event: "Off the Grid", when: "2026" },
      { result: "8th in Virginia", event: "Inventions & Innovations", when: "2025" },
      { result: "10th in Virginia", event: "Inventions & Innovations", when: "2026" },
    ],
  },
  {
    id: "fbla",
    name: "FBLA",
    role: "Vice President, Moody Middle School chapter, 2025-26",
    awards: [{ result: "2nd in Virginia", event: "Marketing Mix, State Leadership Conference", when: "Mar 2025", top: true }],
  },
  {
    id: "debate",
    name: "Debate",
    role: "Moody Middle School Debate Team, 2025-26",
    awards: [{ result: "4th place", event: "Public Forum, Brookland Cubs Invitational", when: "Oct 2025", top: true }],
  },
  {
    id: "vex",
    name: "Robotics",
    role: "Driver and builder, VEX IQ team 70484H, The VEXonauts",
    awards: [
      { result: "Judges Award", event: "Huguenot High School", when: "Feb 2026", top: true },
      { result: "7th place", event: "Deep Creek Winter Tide", when: "Feb 2026" },
      { result: "11th place", event: "Potomac School Winter Classic", when: "Jan 2026" },
    ],
  },
];
