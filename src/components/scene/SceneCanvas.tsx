"use client";

import { Environment, Lightformer } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Suspense, lazy, useEffect, useRef, useState, type RefObject } from "react";
import { MathUtils } from "three";
import { USE_GLB_AVATAR } from "@/config/avatar";
import type { SectionId, Skill } from "@/config/portfolio";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { frameBust, frameShot, type Insets, type Shot } from "@/lib/framing";
import { needsMotionPermission, requestMotionPermission } from "@/lib/motion-permission";
import { springTo } from "@/lib/spring";
import { Character } from "../avatar/Character";
import { useLookTarget, type LookTarget } from "../avatar/useLookTarget";
import { SectionProps } from "./SectionProps";
import { TechBalls } from "./TechBalls";

// Loaded only when enabled: importing it starts downloading the GLB.
const AvatarModel = lazy(() => import("../avatar/AvatarModel").then((m) => ({ default: m.AvatarModel })));

const FOV = 24;
const GLIDE = 0.42;

/** Home, on every screen: the bottom edge always cuts him at the upper arms, and his ears always fit. */
const HOME = { top: 1, bottom: -1.66, w: 1.56 };
/** Each section leaves room for what floats around him, or on his right. */
const SHOTS: Record<SectionId, Shot> = {
  about: { at: [0, 0.14, 0], w: 2.65, h: 1.72 },
  journey: { at: [-0.46, 0.14, 0], w: 2.56, h: 1.72 },
  awards: { at: [-0.36, -0.2, 0], w: 2.36, h: 2.42 }, // down to the medal
  work: { at: [-0.58, 0.14, 0], w: 2.8, h: 1.72 },
  contact: { at: [-0.49, 0.14, 0], w: 2.62, h: 1.72 },
};
/** Less free height than this (the longest list on the smallest phones) fits his face and nothing else. */
const TIGHT = 110;
const FACE: Shot = { at: [0, 0.14, 0], w: 1.6, h: 1.72 };
/** Towards the code blocks. */
const AT_CODE: LookTarget = { x: -0.8, y: 0.05 };

/** On load the camera starts this far off (x, y, log distance) and glides in. */
const ENTER = [0, 0.12, 0.3] as const;

function hasWebGL(): boolean {
  try {
    const c = document.createElement("canvas");
    const gl = c.getContext("webgl2") ?? c.getContext("webgl");
    gl?.getExtension("WEBGL_lose_context")?.loseContext(); // iOS caps live contexts; free the probe
    return !!gl;
  } catch {
    return false;
  }
}

interface RigProps {
  section: SectionId | null;
  insets: Insets;
  look: RefObject<LookTarget>;
  reducedMotion: boolean;
  onReady: () => void;
}

/** Glides the camera so he always fills the part of the screen the UI leaves free. */
function Rig({ section, insets, look, reducedMotion, onReady }: RigProps) {
  const { camera, size, invalidate } = useThree();
  const state = useRef({ x: { value: 0, velocity: 0 }, y: { value: 0, velocity: 0 }, zoom: { value: 0, velocity: 0 }, px: 0, py: 0, frames: 0 });

  useEffect(() => invalidate(), [section, insets, size, reducedMotion, invalidate]);

  useFrame((_, rawDt) => {
    const s = state.current;
    const dt = Math.min(rawDt, 0.05);
    const shot = section !== null && (size.height - insets.top - insets.bottom < TIGHT ? FACE : SHOTS[section]);
    const [x, y, z] = shot ? frameShot(shot, size.width, size.height, insets, FOV) : frameBust(HOME, size.width, size.height, insets.top, FOV);
    // Distance is eased as a logarithm, so zooming in and out look equally fast.
    const goal = [x, y, Math.log(z)] as const;
    [s.x, s.y, s.zoom].forEach((axis, i) => {
      if (s.frames < 2 || reducedMotion) Object.assign(axis, { value: goal[i]! + (reducedMotion ? 0 : ENTER[i]!), velocity: 0 });
      else springTo(axis, goal[i]!, GLIDE, dt);
    });
    const target = reducedMotion ? { x: 0, y: 0 } : look.current;
    s.px = MathUtils.damp(s.px, target.x * 0.06, 3, dt);
    s.py = MathUtils.damp(s.py, target.y * 0.03, 3, dt);
    camera.position.set(s.x.value + s.px, s.y.value + s.py, Math.exp(s.zoom.value));
    camera.rotation.set(0, 0, 0); // R3F aims new cameras at the origin
    if (++s.frames === 2) onReady();
    else if (s.frames < 2) invalidate();
  });
  return null;
}

export interface SceneProps {
  section: SectionId | null;
  skill: Skill;
  onSkill: (s: Skill) => void;
  insets: Insets;
  onReady: () => void;
  /** WebGL is missing, or its context was lost. */
  onUnavailable: () => void;
}

/** The 3D stage. Import through next/dynamic with ssr: false. */
export default function SceneCanvas({ section, skill, onSkill, insets, onReady, onUnavailable }: SceneProps) {
  const reducedMotion = useReducedMotion();
  const wide = useMediaQuery("(min-width: 600px) and (min-aspect-ratio: 1/1)"); // as isWide()
  const [webgl] = useState(hasWebGL);
  const [motionAllowed, setMotionAllowed] = useState(() => !needsMotionPermission());
  const motionAsked = useRef(false);
  const look = useLookTarget(!reducedMotion, motionAllowed);
  const [greet, setGreet] = useState(0);

  useEffect(() => {
    if (!webgl) onUnavailable();
  }, [webgl, onUnavailable]);

  const tapCharacter = () => {
    if (reducedMotion) return; // nothing would use motion data, so don't prompt for it
    if (!motionAllowed && !motionAsked.current) {
      motionAsked.current = true;
      void requestMotionPermission().then(setMotionAllowed);
    }
    if (section === null) setGreet((n) => n + 1);
  };

  if (!webgl) return null;

  return (
    <Canvas
      dpr={[1, 2]}
      frameloop={reducedMotion ? "demand" : "always"}
      camera={{ position: [0, 0, 8], fov: FOV, near: 0.1, far: 60 }}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      onCreated={({ gl }) => {
        const canvas = gl.domElement;
        // R3F also drops the context when it unmounts; only a loss on a live canvas counts.
        canvas.addEventListener("webglcontextlost", () => canvas.isConnected && onUnavailable());
      }}
      aria-hidden="true"
    >
      {/* Soft key from the upper left; the coloured back-light is in rim.ts. */}
      <hemisphereLight args={["#d9c8ff", "#1a0f2c", 0.55]} />
      {/* Warm fill from below, so the underside of his chin isn't a black band above the neck. */}
      <directionalLight position={[0, -4, 1.6]} intensity={1.5} color="#ffd9c4" />
      <directionalLight position={[-2.2, 3.2, 4.5]} intensity={2.6} color="#fff6f0" />
      <directionalLight position={[4, 0.5, -0.5]} intensity={2} color="#ff5fae" />
      <directionalLight position={[-4, 0, -0.8]} intensity={2} color="#8a5cff" />
      <Environment resolution={64} frames={1} environmentIntensity={0.4}>
        <Lightformer intensity={4} position={[-2, 4, 3]} scale={[4, 2, 1]} />
        <Lightformer intensity={3} position={[4, 1, -1]} scale={[1.5, 5, 1]} color="#ff8fc8" />
        <Lightformer intensity={3} position={[-4, 0, -1]} scale={[1.5, 5, 1]} color="#9a78ff" />
      </Environment>

      <Suspense fallback={null}>
        <group
          onClick={(e) => {
            e.stopPropagation();
            if (e.delta < 8) tapCharacter();
          }}
        >
          {USE_GLB_AVATAR ? (
            <group position={[0, -5.4, 0]} scale={3.35}>
              <AvatarModel reducedMotion={reducedMotion} look={look} waveCount={greet} />
            </group>
          ) : (
            <Character reducedMotion={reducedMotion} look={look} greet={greet} pinHigh={!wide} medal={section === "awards"} gaze={section === "work" ? AT_CODE : null} />
          )}
        </group>
        <TechBalls visible={section === "about"} active={skill} onPick={onSkill} reducedMotion={reducedMotion} />
        <SectionProps section={section} insets={insets} minHeight={TIGHT} reducedMotion={reducedMotion} />
        <Rig {...{ section, insets, look, reducedMotion, onReady }} />
      </Suspense>
    </Canvas>
  );
}
