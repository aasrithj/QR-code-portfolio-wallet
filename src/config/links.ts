/**
 * Single source of truth for every outbound URL in the app.
 * Only `https://` and `mailto:` are permitted (enforced by src/lib/links.ts,
 * tests/links.test.ts, and scripts/check-ui.mjs).
 *
 * TODO(aasrith): confirm the project, social, coffee-chat and newsletter URLs below.
 * They follow the obvious handle pattern but have not been verified.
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
    description: "Connected health tracking",
    href: "https://aasrithjangala.xyz/projects/healthsync",
    section: "projects",
    icon: "🩺",
  },
  {
    id: "space-lifespan",
    label: "Space LifeSpan",
    description: "Astronaut health over long missions",
    href: "https://aasrithjangala.xyz/projects/space-lifespan",
    section: "projects",
    icon: "🚀",
  },
  {
    id: "calmweb-ai",
    label: "CalmWeb AI",
    description: "A calmer, safer web with AI",
    href: "https://aasrithjangala.xyz/projects/calmweb-ai",
    section: "projects",
    icon: "🧘",
  },
  {
    id: "real-ai-ze",
    label: "Real-AI-ze",
    description: "Spot what's real vs. AI-generated",
    href: "https://aasrithjangala.xyz/projects/real-ai-ze",
    section: "projects",
    icon: "🔍",
  },
  {
    id: "left-aboard",
    label: "Left Aboard",
    description: "Hackathon build",
    href: "https://aasrithjangala.xyz/projects/left-aboard",
    section: "projects",
    icon: "⛵",
  },
  {
    id: "nocturnenight",
    label: "NocturneNight",
    description: "Hackathon build",
    href: "https://aasrithjangala.xyz/projects/nocturnenight",
    section: "projects",
    icon: "🌙",
  },

  // Connect & socials
  {
    id: "github",
    label: "GitHub",
    description: "Code and open source",
    href: "https://github.com/aasrithjangala",
    section: "connect",
    icon: "💻",
  },
  {
    id: "linkedin",
    label: "LinkedIn",
    description: "Professional profile",
    href: "https://www.linkedin.com/in/aasrithjangala",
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
    href: "https://linktr.ee/aasrithjangala",
    section: "connect",
    icon: "🌳",
  },
  {
    id: "coffee-chat",
    label: "Coffee Chat",
    description: "Book a 15-minute call",
    href: "https://cal.com/aasrithjangala",
    section: "connect",
    icon: "☕",
  },
  {
    id: "newsletter",
    label: "Weekly Newsletter",
    description: "One email a week on what I'm building",
    href: "https://aasrithjangala.xyz/newsletter",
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
