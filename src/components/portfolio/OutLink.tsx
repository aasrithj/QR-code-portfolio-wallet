import type { ReactNode } from "react";
import { LINKS, type LinkId } from "@/config/links";
import { resolveOutbound } from "@/lib/links";

interface OutLinkProps {
  id: LinkId;
  className?: string;
  /** Accessible name for icon-only links. */
  label?: string;
  children: ReactNode;
}

/** Link to a registry entry. Renders nothing if the URL fails the allowlist. */
export function OutLink({ id, className = "", label, children }: OutLinkProps) {
  const href = resolveOutbound(LINKS.find((l) => l.id === id)!);
  if (!href) return null;
  return (
    <a
      href={href}
      aria-label={label}
      className={`min-h-[44px] min-w-[44px] ${className}`}
      {...(href.startsWith("https:") ? { target: "_blank", rel: "noopener noreferrer" } : {})}
    >
      {children}
    </a>
  );
}
