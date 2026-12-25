"use client";

import { useEffect, useState, type Ref } from "react";
import { HERO } from "@/config/portfolio";
import { useReducedMotion } from "@/hooks/useReducedMotion";

/** Two job titles trade places letter by letter; the one behind fades into violet. */
export function RoleSwap({ ref }: { ref?: Ref<HTMLParagraphElement> }) {
  const reducedMotion = useReducedMotion();
  const [front, setFront] = useState(0);
  useEffect(() => {
    if (reducedMotion) return;
    const t = setInterval(() => setFront((n) => 1 - n), 3600);
    return () => clearInterval(t);
  }, [reducedMotion]);
  return (
    <p ref={ref} className="role">
      <span className="lead">{HERO.before}</span>
      <span className="sr-only"> developer and designer </span>
      <span className="swap" aria-hidden="true">
        {HERO.roles.map((r, i) => (
          <span key={r} className="word" data-front={i === front}>
            {[...r].map((ch, n) => (
              <span key={n} style={{ transitionDelay: `${n * 45}ms` }}>
                {ch}
              </span>
            ))}
          </span>
        ))}
      </span>
      <span className="after">{HERO.after}</span>
    </p>
  );
}
