/**
 * Single source of truth for every outbound URL in the app.
 * Only `https://` and `mailto:` are permitted (enforced by src/lib/links.ts,
 * tests/links.test.ts, and scripts/check-ui.mjs).
 * URLs match the ones published on aasrithjangala.xyz.
 */

export const SITE_URL = "https://aasrithjangala.xyz" as const;
export const SITE_HOST = "aasrithjangala.xyz" as const;
export const CONTACT_EMAIL = "aasrithj2012@gmail.com" as const;

export type LinkSection = "portfolio" | "projects" | "connect";

export interface LinkEntry {
  id: string;
  label: string;
  description: string;
  href: string;
  section: LinkSection;
  /** Emoji used as a lightweight icon. */
  icon: string;
}

export const LINKS = [
  {
    id: "portfolio",
    label: "Portfolio",
    description: "aasrithjangala.xyz",
    href: "https://aasrithjangala.xyz",
    section: "portfolio",
    icon: "🌐",
  },

  // Featured projects
  {
    id: "healthsync",
    label: "HealthSync",
    description: "Outdoor health planning",
    href: "https://aasrithj.github.io/congressional_app_challenge/",
    section: "projects",
    icon: "🩺",
  },
  {
    id: "space-lifespan",
    label: "Space LifeSpan",
    description: "Satellites and space weather, live",
    href: "https://aasrithj.github.io/Space-LifeSpan-HIC-2026/",
    section: "projects",
    icon: "🚀",
  },
  {
    id: "calmweb-ai",
    label: "CalmWeb AI",
    description: "Calmer, more readable websites",
    href: "https://github.com/aasrithj/CalmWeb-AI-MCF-AI-Project",
    section: "projects",
    icon: "🧘",
  },
  {
    id: "real-ai-ze",
    label: "Real-AI-ze",
    description: "What everyday AI use really costs",
    href: "https://knxper7.github.io/804_hacks_real-ai-ze/www/index.html",
    section: "projects",
    icon: "🔍",
  },
  {
    id: "left-aboard",
    label: "Left Aboard",
    description: "Ship safety checks for seafarers",
    href: "https://aasrithj.github.io/2026-Blind-Spot-Hackathon-Byte-Bandits/",
    section: "projects",
    icon: "⛵",
  },
  {
    id: "nocturnenight",
    label: "NocturneNight",
    description: "Browser horror game",
    href: "https://aasrithj.github.io/kiroween-hackathon-project/",
    section: "projects",
    icon: "🌙",
  },

  // Connect & socials
  {
    id: "github",
    label: "GitHub",
    description: "Code and open source",
    href: "https://github.com/aasrithj",
    section: "connect",
    icon: "💻",
  },
  {
    id: "github-2",
    label: "Alternate GitHub",
    description: "github.com/aasrithjangala",
    href: "https://github.com/aasrithjangala",
    section: "connect",
    icon: "💻",
  },
  {
    id: "youtube",
    label: "YouTube",
    description: "Demos and videos",
    href: "https://www.youtube.com/@AasrithJ",
    section: "connect",
    icon: "▶️",
  },
  {
    id: "dribbble",
    label: "Dribbble",
    description: "Design work",
    href: "https://dribbble.com/aasrithj",
    section: "connect",
    icon: "🏀",
  },
  {
    id: "linkedin",
    label: "LinkedIn",
    description: "Professional profile",
    href: "https://www.linkedin.com/in/aasrith-jangala-406137386/",
    section: "connect",
    icon: "💼",
  },
  {
    id: "email",
    label: "Email",
    description: CONTACT_EMAIL,
    href: `mailto:${CONTACT_EMAIL}`,
    section: "connect",
    icon: "✉️",
  },
  {
    id: "linktree",
    label: "Linktree",
    description: "Everything in one place",
    href: "https://linktr.ee/aasrithj",
    section: "connect",
    icon: "🌳",
  },
  {
    id: "coffee-chat",
    label: "Coffee Chat",
    description: "Schedule a chat",
    href: "https://cal.com/aasrith.j",
    section: "connect",
    icon: "☕",
  },
  {
    id: "newsletter",
    label: "Weekly Newsletter",
    description: "Sign up: one email a week on what I'm building",
    href: "https://aasrithjangala.xyz/#contact",
    section: "connect",
    icon: "📬",
  },
] as const satisfies readonly LinkEntry[];

export type LinkId = (typeof LINKS)[number]["id"];

export const SECTION_TITLES: Record<LinkSection, string> = {
  portfolio: "Portfolio",
  projects: "Featured Projects",
  connect: "Connect & Socials",
};

export const UTM_SOURCE = "wallet_qr" as const;
