"use client";

import { Canvas, useFrame } from "@react-three/fiber";
import { Suspense, useCallback, useState, type RefObject } from "react";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { AvatarErrorBoundary } from "./AvatarErrorBoundary";
import { AvatarFallback, AvatarSkeleton } from "./AvatarFallback";
import { AvatarModel } from "./AvatarModel";
import { requestMotionPermission, useLookTarget, type LookTarget } from "./useLookTarget";

const LOOK_AT: [number, number, number] = [0, 1.3, 0];
const CAMERA_POS: [number, number, number] = [0, 1.45, 2.6];

function hasWebGL(): boolean {
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") ?? c.getContext("webgl"));
  } catch {
    return false;
  }
}

/** Slow camera drift toward the look target for parallax. Off with reduced motion. */
function CameraRig({ look, enabled }: { look: RefObject<LookTarget>; enabled: boolean }) {
  useFrame(({ camera }, dt) => {
    if (!enabled) return;
    const k = 1 - Math.exp(-dt * 2);
    camera.position.x += (look.current.x * 0.18 - camera.position.x) * k;
    camera.position.y += (CAMERA_POS[1] + look.current.y * 0.08 - camera.position.y) * k;
    camera.lookAt(...LOOK_AT);
  });
  return null;
}

/** Lazy-loaded R3F stage. Import through next/dynamic with ssr: false. */
export default function AvatarCanvas() {
  const reducedMotion = useReducedMotion();
  const look = useLookTarget(!reducedMotion);
  const [webgl] = useState(hasWebGL);
  const [lost, setLost] = useState(false);
  const [ready, setReady] = useState(false);
  const [waveCount, setWaveCount] = useState(0);
  const onReady = useCallback(() => setReady(true), []);

  const triggerWave = () => {
    void requestMotionPermission();
    if (!reducedMotion) setWaveCount((n) => n + 1);
  };

  if (!webgl || lost) return <AvatarFallback reason="no-webgl" />;

  return (
    <div className="relative h-full w-full">
      <AvatarErrorBoundary>
        <Canvas
          dpr={[1, 2]}
          frameloop={reducedMotion ? "demand" : "always"}
          camera={{ position: CAMERA_POS, fov: 28, near: 0.1, far: 20 }}
          gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
          onCreated={({ camera, gl }) => {
            camera.lookAt(...LOOK_AT);
            gl.domElement.addEventListener("webglcontextlost", () => setLost(true), { once: true });
          }}
          onClick={triggerWave}
          className="touch-pan-y"
          aria-label="3D avatar of Aasrith. Tap to wave."
        >
          <hemisphereLight args={["#ffffff", "#3b3355", 1.2]} />
          <directionalLight position={[2, 4, 3]} intensity={2.2} />
          <directionalLight position={[-3, 2, -2]} intensity={0.8} color="#a5b4fc" />
          <Suspense fallback={null}>
            <AvatarModel reducedMotion={reducedMotion} look={look} waveCount={waveCount} onReady={onReady} />
          </Suspense>
          <CameraRig look={look} enabled={!reducedMotion} />
        </Canvas>
        {!ready && (
          <div className="pointer-events-none absolute inset-0">
            <AvatarSkeleton />
          </div>
        )}
        {ready && !reducedMotion && (
          <button
            type="button"
            onClick={triggerWave}
            className="glass absolute right-4 top-4 flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full px-4 text-sm font-medium text-neutral-900 dark:text-white"
          >
            <span aria-hidden="true">👋</span>
            <span className="sr-only">Wave</span>
          </button>
        )}
      </AvatarErrorBoundary>
    </div>
  );
}
