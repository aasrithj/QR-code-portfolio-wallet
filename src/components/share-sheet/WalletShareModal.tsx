"use client";

/* eslint-disable @next/next/no-img-element -- QR images are generated SVG/data URLs */
import { useEffect, useRef, useState, type ReactNode } from "react";
import { CARD } from "@/config/card";
import { SITE_URL } from "@/config/links";
import { IS_STATIC } from "@/lib/asset";
import { SHARE_URL } from "@/lib/links";
import { qrDataUrl, qrSvg } from "@/lib/qr";
import { copyText, shareOrCopy } from "@/lib/share";
import type { Platform } from "@/types/wallet";
import { WalletButtons } from "./WalletButtons";

type QrMode = "site" | "pass";

/** QR that opens the wallet-save flow on the scanner's phone. */
export const PASS_SAVE_URL = `${SITE_URL}/card?save=1`;

const API_QR = { view: "/api/qr?format=svg", png: "/api/qr?format=png&download=1", svg: "/api/qr?format=svg&download=1" };

/** Website QR links. Without a server (GitHub Pages) the codes are drawn in the browser instead. */
function useSiteQr(open: boolean) {
  const [local, setLocal] = useState<typeof API_QR | null>(null);
  useEffect(() => {
    if (!IS_STATIC || !open) return;
    let alive = true;
    void Promise.all([qrDataUrl(SITE_URL, 1024), qrSvg(SITE_URL)]).then(([png, svg]) => {
      const vector = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
      if (alive) setLocal({ view: vector, png, svg: vector });
    });
    return () => {
      alive = false;
    };
  }, [open]);
  return IS_STATIC ? local : API_QR;
}

interface WalletShareModalProps {
  open: boolean;
  onClose: () => void;
  platform: Platform;
  toast: (message: string) => void;
  /** Rendered inside the dialog: anything outside is painted under the top layer. */
  toastNode: ReactNode;
}

export function WalletShareModal({ open, onClose, platform, toast, toastNode }: WalletShareModalProps) {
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
    const result = await shareOrCopy({ title: CARD.name, text: `${CARD.name} · ${CARD.role}`, url: SHARE_URL });
    if (result === "copied") toast("Link copied");
    if (result === "failed") toast("Couldn't copy link");
  };

  const copy = async () => {
    toast((await copyText(SHARE_URL)) ? "Link copied" : "Couldn't copy link");
  };

  const siteQr = useSiteQr(open);
  const tap = "min-h-[44px] min-w-[44px]";
  const qrSrc = mode === "site" ? siteQr?.view : passQr;

  return (
    <dialog
      ref={dialog}
      onClose={onClose}
      onClick={(e) => e.target === e.currentTarget && onClose()}
      aria-labelledby="share-title"
      className="m-0 mt-auto w-full max-w-none bg-transparent p-0 backdrop:bg-black/40 backdrop:backdrop-blur-sm sm:m-auto sm:max-w-md"
    >
      <div className="glass mx-auto w-full rounded-t-[28px] bg-[#15101f]/75 px-5 pt-3 pb-safe text-ink shadow-2xl sm:rounded-[28px]">
        <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-neutral-400/60 short:hidden" aria-hidden="true" />
        <div className="mb-4 flex short:mb-1 items-center justify-between">
          <h2 id="share-title" className="text-[26px] leading-none font-extrabold tracking-tight">
            Save my card
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className={`${tap} flex items-center justify-center rounded-full text-xl text-soft`}
          >
            ✕
          </button>
        </div>

        <WalletButtons platform={platform} onError={toast} />

        <div className="mt-4 rounded-2xl bg-white p-3 short:mt-2 short:p-2">
          <div role="tablist" aria-label="QR code type" className="mb-2 grid grid-cols-2 rounded-xl bg-neutral-200 p-1 text-sm">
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
          <div className="mx-auto flex aspect-square w-full max-w-[max(150px,calc(100dvh-510px))] items-center justify-center short:max-w-[max(130px,calc(100dvh-385px))]">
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
          <p className="text-center text-sm font-medium text-neutral-600 short:sr-only">
            {mode === "site" ? CARD.barcodeAltText : "Scan to add the pass to a wallet"}
          </p>
        </div>

        <div className="mt-3 grid grid-cols-2 gap-2 short:mt-2 short:gap-1.5 short:*:py-1.5">
          <button
            type="button"
            onClick={share}
            className={`${tap} rounded-xl bg-accent px-4 py-3 font-semibold text-black active:opacity-80`}
          >
            Share
          </button>
          <button
            type="button"
            onClick={copy}
            className={`${tap} rounded-xl bg-ink/10 px-4 py-3 font-semibold active:opacity-80`}
          >
            Copy link
          </button>
          <a
            href={siteQr?.png}
            download="aasrithjangala-qr.png"
            className={`${tap} flex items-center justify-center rounded-xl bg-ink/10 px-4 py-3 text-sm font-medium`}
          >
            Download PNG
          </a>
          <a
            href={siteQr?.svg}
            download="aasrithjangala-qr.svg"
            className={`${tap} flex items-center justify-center rounded-xl bg-ink/10 px-4 py-3 text-sm font-medium`}
          >
            Download SVG
          </a>
        </div>
      </div>
      {toastNode}
    </dialog>
  );
}
