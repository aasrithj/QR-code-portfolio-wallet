"use client";

/* eslint-disable @next/next/no-img-element -- QR images are generated SVG/data URLs */
import { useEffect, useRef, useState } from "react";
import { CARD } from "@/config/card";
import { SITE_URL } from "@/config/links";
import { SHARE_URL } from "@/lib/links";
import { qrDataUrl } from "@/lib/qr";
import type { Platform } from "@/types/wallet";
import { WalletButtons } from "./WalletButtons";

type QrMode = "site" | "pass";

/** QR that opens the wallet-save flow on the scanner's phone. */
export const PASS_SAVE_URL = `${SITE_URL}/card?save=1`;

interface WalletShareModalProps {
  open: boolean;
  onClose: () => void;
  platform: Platform;
  toast: (message: string) => void;
}

async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand("copy");
    ta.remove();
    return ok;
  }
}

export function WalletShareModal({ open, onClose, platform, toast }: WalletShareModalProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [mode, setMode] = useState<QrMode>("site");
  const [passQr, setPassQr] = useState<string | null>(null);

  useEffect(() => {
    const d = dialog.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  useEffect(() => {
    if (mode !== "pass" || passQr) return;
    let alive = true;
    qrDataUrl(PASS_SAVE_URL).then((url) => alive && setPassQr(url));
    return () => {
      alive = false;
    };
  }, [mode, passQr]);

  const share = async () => {
    if (typeof navigator.share === "function") {
      try {
        await navigator.share({ title: CARD.name, text: `${CARD.name} · ${CARD.role}`, url: SHARE_URL });
        return;
      } catch (e) {
        if (e instanceof DOMException && e.name === "AbortError") return;
      }
    }
    await copy();
  };

  const copy = async () => {
    toast((await copyText(SHARE_URL)) ? "Link copied" : "Couldn't copy link");
  };

  const tap = "min-h-[44px] min-w-[44px]";
  const qrSrc = mode === "site" ? "/api/qr?format=svg" : passQr;

  return (
    <dialog
      ref={dialog}
      onClose={onClose}
      onClick={(e) => e.target === e.currentTarget && onClose()}
      aria-labelledby="share-title"
      className="m-0 mt-auto w-full max-w-none bg-transparent p-0 backdrop:bg-black/40 backdrop:backdrop-blur-sm sm:m-auto sm:max-w-md"
    >
      <div className="glass mx-auto w-full rounded-t-[28px] bg-white/75 px-5 pt-3 pb-safe text-neutral-900 shadow-2xl sm:rounded-[28px] dark:bg-neutral-900/75 dark:text-white">
        <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-neutral-400/60" aria-hidden="true" />
        <div className="mb-4 flex items-center justify-between">
          <h2 id="share-title" className="text-lg font-semibold">
            Save &amp; Share
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className={`${tap} flex items-center justify-center rounded-full text-xl text-neutral-500`}
          >
            ✕
          </button>
        </div>

        <WalletButtons platform={platform} onError={toast} />

        <div className="mt-5 rounded-2xl bg-white p-4 shadow-inner">
          <div role="tablist" aria-label="QR code type" className="mb-3 grid grid-cols-2 rounded-xl bg-neutral-200 p-1 text-sm">
            {(["site", "pass"] as const).map((m) => (
              <button
                key={m}
                type="button"
                role="tab"
                aria-selected={mode === m}
                onClick={() => setMode(m)}
                className={`${tap} rounded-lg font-medium text-neutral-900 ${mode === m ? "bg-white shadow" : ""}`}
              >
                {m === "site" ? "Website QR" : "Pass-save QR"}
              </button>
            ))}
          </div>
          <div className="flex aspect-square w-full items-center justify-center">
            {qrSrc ? (
              <img
                src={qrSrc}
                alt={mode === "site" ? `QR code for ${SITE_URL}` : "QR code to save the wallet pass"}
                className="h-full w-full"
              />
            ) : (
              <div className="h-full w-full rounded-lg bg-neutral-100 motion-safe:animate-pulse" />
            )}
          </div>
          <p className="mt-2 text-center text-sm font-medium text-neutral-600">
            {mode === "site" ? CARD.barcodeAltText : "Scan to add the pass to a wallet"}
          </p>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={share}
            className={`${tap} rounded-xl bg-indigo-500 px-4 py-3 font-semibold text-white active:opacity-80`}
          >
            Share
          </button>
          <button
            type="button"
            onClick={copy}
            className={`${tap} rounded-xl bg-neutral-200 px-4 py-3 font-semibold text-neutral-900 active:opacity-80 dark:bg-neutral-800 dark:text-white`}
          >
            Copy link
          </button>
          <a
            href="/api/qr?format=png&download=1"
            download
            className={`${tap} flex items-center justify-center rounded-xl bg-neutral-200 px-4 py-3 text-sm font-medium dark:bg-neutral-800`}
          >
            Download PNG
          </a>
          <a
            href="/api/qr?format=svg&download=1"
            download
            className={`${tap} flex items-center justify-center rounded-xl bg-neutral-200 px-4 py-3 text-sm font-medium dark:bg-neutral-800`}
          >
            Download SVG
          </a>
        </div>
      </div>
    </dialog>
  );
}
