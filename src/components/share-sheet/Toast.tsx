"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/** Minimal iOS-style toast. `show(msg)` displays for 2s; announced via aria-live. */
export function useToast() {
  const [message, setMessage] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const show = useCallback((msg: string) => {
    clearTimeout(timer.current);
    setMessage(msg);
    timer.current = setTimeout(() => setMessage(null), 2000);
  }, []);

  useEffect(() => () => clearTimeout(timer.current), []);

  const node = (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 bottom-0 z-[60] flex justify-center pb-safe"
    >
      {message && (
        <div className="glass mb-6 rounded-full bg-neutral-900/85 px-5 py-3 text-sm font-medium text-white shadow-lg transition-opacity motion-reduce:transition-none dark:bg-white/85 dark:text-neutral-900">
          {message}
        </div>
      )}
    </div>
  );

  return { show, node };
}
