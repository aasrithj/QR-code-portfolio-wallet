"use client";

import { useThree } from "@react-three/fiber";
import { useEffect, useMemo, useState } from "react";
import { CanvasTexture, SRGBColorSpace, Texture } from "three";
import { SITE_URL } from "@/config/links";
import { qrDataUrl } from "@/lib/qr";

const cache = new Map<string, Texture>();

/** Loads an image as a texture without suspending, so the scene never waits for (or fails on) a picture. */
export function useImageTexture(src: string | null): Texture | null {
  const [loaded, setLoaded] = useState<string | null>(null);
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => {
    if (!src || cache.has(src)) return;
    let alive = true;
    const img = new Image();
    img.onload = () => {
      const t = new Texture(img);
      t.colorSpace = SRGBColorSpace;
      t.anisotropy = 4;
      t.needsUpdate = true;
      cache.set(src, t);
      if (!alive) return;
      setLoaded(src);
      invalidate();
    };
    img.src = src;
    return () => {
      alive = false;
    };
  }, [src, invalidate]);
  return src ? (cache.get(src) ?? (loaded ? (cache.get(loaded) ?? null) : null)) : null;
}

/** A canvas-drawn texture. `draw` must be stable. */
export function useDrawnTexture(width: number, height: number, draw: (c: CanvasRenderingContext2D) => void): CanvasTexture {
  return useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    draw(canvas.getContext("2d")!);
    const t = new CanvasTexture(canvas);
    t.colorSpace = SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  }, [width, height, draw]);
}

/** The same QR code as the passes, so the little phone on the desk really scans. */
export function useSiteQr(): Texture | null {
  const [src, setSrc] = useState<string | null>(null);
  useEffect(() => {
    let alive = true;
    void qrDataUrl(SITE_URL, 256).then((url) => alive && setSrc(url));
    return () => {
      alive = false;
    };
  }, []);
  return useImageTexture(src);
}
