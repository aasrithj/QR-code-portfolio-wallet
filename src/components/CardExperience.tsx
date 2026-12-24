"use client";

import dynamic from "next/dynamic";
import { useState, useSyncExternalStore } from "react";
import { CARD } from "@/config/card";
import { usePlatform } from "@/hooks/usePlatform";
import { AvatarSkeleton } from "./avatar/AvatarFallback";
import { LinkDrawer } from "./share-sheet/LinkDrawer";
import { useToast } from "./share-sheet/Toast";
import { WalletShareModal } from "./share-sheet/WalletShareModal";

// three.js stays out of the initial bundle.
const AvatarCanvas = dynamic(() => import("./avatar/AvatarCanvas"), {
  ssr: false,
  loading: () => <AvatarSkeleton />,
});

const noopSubscribe = () => () => {};

/** Pass-save QR lands on /card?save=1. Read without useSearchParams so the page stays statically rendered. */
function useSaveParam(): boolean {
  return useSyncExternalStore(
    noopSubscribe,
    () => new URLSearchParams(window.location.search).get("save") === "1",
    () => false,
  );
}

export function CardExperience() {
  const platform = usePlatform();
  const autoOpen = useSaveParam();
  const [opened, setOpened] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const shareOpen = opened || (autoOpen && !dismissed);
  const setShareOpen = (open: boolean) => {
    setOpened(open);
    if (!open) setDismissed(true);
  };
  const toast = useToast();

  return (
    <main className="relative h-dvh overflow-hidden">
      <header className="pt-safe absolute inset-x-0 top-0 z-10 px-6 text-center">
        <h1 className="mt-2 text-3xl font-bold tracking-tight">{CARD.name}</h1>
        <p className="mt-1 text-sm text-neutral-600 dark:text-neutral-300">{CARD.role}</p>
        <p className="text-xs text-neutral-500 dark:text-neutral-400">{CARD.tagline}</p>
      </header>

      {/* Avatar fills the area above the collapsed drawer. */}
      <div className="absolute inset-x-0 top-24 bottom-[148px]">
        <AvatarCanvas />
      </div>

      <LinkDrawer onShare={() => setShareOpen(true)} />
      <WalletShareModal open={shareOpen} onClose={() => setShareOpen(false)} platform={platform} toast={toast.show} />
      {toast.node}
    </main>
  );
}
