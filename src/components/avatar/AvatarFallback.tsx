/* eslint-disable @next/next/no-img-element -- static fallback must not depend on the image optimizer */

interface AvatarFallbackProps {
  reason?: "no-webgl" | "error" | "reduced";
}

/** Static portrait shown when WebGL is unavailable or the 3D scene fails. */
export function AvatarFallback({ reason }: AvatarFallbackProps) {
  return (
    <div className="flex h-full w-full items-center justify-center" data-reason={reason}>
      <img
        src="/images/aasrith.png"
        alt="Aasrith Jangala"
        width={512}
        height={640}
        className="h-[78%] w-auto max-w-[85%] rounded-[2rem] object-cover shadow-2xl shadow-black/30"
        decoding="async"
      />
    </div>
  );
}

/** Skeleton shown while the 3D chunk and GLB load. */
export function AvatarSkeleton() {
  return (
    <div className="flex h-full w-full items-center justify-center" aria-hidden="true">
      <div className="h-[70%] w-[55%] max-w-xs rounded-[2rem] bg-white/10 motion-safe:animate-pulse" />
    </div>
  );
}
