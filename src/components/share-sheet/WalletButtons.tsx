"use client";

import { useEffect, useState } from "react";
import { IS_STATIC } from "@/lib/asset";
import { walletOrder, type WalletId } from "@/lib/platform";
import type { Platform } from "@/types/wallet";

const GOOGLE_SAVE_PREFIX = "https://pay.google.com/gp/v/save/";

type Status = { google: boolean; apple: boolean } | null;

function useWalletStatus(): Status {
  const [status, setStatus] = useState<Status>(null);
  useEffect(() => {
    let alive = true;
    const none = { google: false, apple: false };
    // GitHub Pages can't sign passes.
    (IS_STATIC ? Promise.resolve(none) : fetch("/api/wallet/status")
      .then((r) => (r.ok ? r.json() : none)))
      .then((s: Status) => alive && setStatus(s))
      .catch(() => alive && setStatus(none));
    return () => {
      alive = false;
    };
  }, []);
  return status;
}

interface WalletButtonsProps {
  platform: Platform;
  onError: (message: string) => void;
}

/** Both wallet buttons, ordered for the current platform. */
export function WalletButtons({ platform, onError }: WalletButtonsProps) {
  const status = useWalletStatus();
  const [busy, setBusy] = useState(false);

  const addToGoogle = async () => {
    setBusy(true);
    try {
      const res = await fetch("/api/wallet/google", { method: "POST" });
      const data: { url?: string; error?: string } = await res.json();
      if (!res.ok || !data.url?.startsWith(GOOGLE_SAVE_PREFIX)) throw new Error(data.error ?? "Could not create pass");
      window.location.assign(data.url);
    } catch (e) {
      onError(e instanceof Error ? e.message : "Could not create pass");
      setBusy(false);
    }
  };

  const base =
    "flex min-h-[44px] min-w-[44px] w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-[15px] leading-tight short:px-2 short:py-1.5 short:text-[14px] font-semibold transition active:scale-[0.98] motion-reduce:transition-none disabled:opacity-40";

  const buttons: Record<WalletId, React.ReactNode> = {
    apple: status?.apple === false ? (
      <button key="apple" type="button" disabled className={`${base} bg-black text-white ring-1 ring-white/20`}>
        Apple Wallet not configured
      </button>
    ) : (
      <a
        key="apple"
        href="/api/wallet/apple"
        className={`${base} bg-black text-white ring-1 ring-white/20`}
        aria-disabled={status === null}
      >
        <span aria-hidden="true"></span> Add to Apple Wallet
      </a>
    ),
    google: (
      <button
        key="google"
        type="button"
        onClick={addToGoogle}
        disabled={busy || status?.google === false}
        className={`${base} bg-black text-white ring-1 ring-white/20`}
      >
        <span aria-hidden="true">G</span>
        {status?.google === false ? "Google Wallet not configured" : busy ? "Opening…" : "Add to Google Wallet"}
      </button>
    ),
  };

  return <div className="grid gap-2 short:grid-cols-2">{walletOrder(platform).map((id) => buttons[id])}</div>;
}
