import type { ReactNode } from "react";
import { LINKS, type LinkId } from "@/config/links";
import { resolveOutbound } from "@/lib/links";

/** Link to a registry entry. Renders nothing if the URL fails the allowlist. */
export function OutLink({ id, className = "", children }: { id: LinkId; className?: string; children: ReactNode }) {
  const href = resolveOutbound(LINKS.find((l) => l.id === id)!);
  if (!href) return null;
  return (
    <a
      href={href}
      className={`min-h-[44px] min-w-[44px] ${className}`}
      {...(href.startsWith("https:") ? { target: "_blank", rel: "noopener noreferrer" } : {})}
    >
      {children}
    </a>
  );
}
