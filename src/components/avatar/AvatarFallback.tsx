/* eslint-disable @next/next/no-img-element -- static fallback must not depend on the image optimizer */
import { PORTRAIT_URL } from "@/config/avatar";

/** Portrait shown when WebGL is unavailable or the 3D scene fails. */
export function AvatarFallback() {
  return (
    <img
      src={PORTRAIT_URL}
      alt="Aasrith Jangala in a black suit and red tie"
      width={800}
      height={1004}
      data-portrait
      className="h-full w-full object-cover object-[50%_20%] motion-safe:animate-[fade-in_300ms_ease-out]"
      decoding="async"
    />
  );
}
