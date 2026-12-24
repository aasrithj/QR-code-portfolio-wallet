"use client";

/* eslint-disable react-hooks/immutability -- the camera and labels are moved imperatively every frame; React state would re-render 60 times a second */
import { Environment, Lightformer } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Suspense, lazy, useEffect, useRef, useState, type RefObject } from "react";
import { MathUtils, Vector3 } from "three";
import { USE_GLB_AVATAR } from "@/config/avatar";
import type { SectionId, Skill } from "@/config/portfolio";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { frameShot, type Insets, type Shot } from "@/lib/framing";
import { needsMotionPermission, requestMotionPermission } from "@/lib/motion-permission";
import { Character } from "../avatar/Character";
import { useLookTarget, type LookTarget } from "../avatar/useLookTarget";
import { Desk, Monitor, Mug, PhoneStand, Tap, TechBalls, Trophy, Volleyball } from "./Props";

// Loaded only when enabled: importing it starts downloading the GLB.
const AvatarModel = lazy(() => import("../avatar/AvatarModel").then((m) => ({ default: m.AvatarModel })));

const FOV = 26;

const SHOTS: Record<SectionId | "home", Shot> = {
  home: { at: [0, 1.27, 0], w: 2.94, h: 4.35 },
  about: { at: [0, 1.42, 0.1], w: 1.7, h: 1.85 },
  journey: { at: [-0.98, 2.6, -0.5], w: 0.95, h: 0.95 },
  work: { at: [0.34, 2.86, -0.7], w: 1.74, h: 1.16 },
  skills: { at: [-0.97, 0.38, 0.42], w: 1.02, h: 0.92 },
  contact: { at: [1.02, 0.32, 0.42], w: 0.8, h: 0.86 },
};

/** Where the character looks while a section is open. */
const GLANCE: Partial<Record<SectionId, LookTarget>> = {
  journey: { x: -0.8, y: 0.9 },
  work: { x: 0.4, y: 1 },
  skills: { x: -0.9, y: -0.9 },
  contact: { x: 0.9, y: -0.9 },
};

/** World points the home-screen labels hang from. */
const PIN_POINTS: Record<SectionId, [number, number, number]> = {
  about: [0.82, 1.52, 0.2],
  journey: [-0.98, 2.14, -0.4],
  work: [0.42, 2.33, -0.6],
  skills: [-0.9, -0.26, 0.9],
  contact: [0.95, -0.26, 0.9],
};

export type PinRefs = RefObject<Partial<Record<SectionId, HTMLElement | null>>>;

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
  gaze: RefObject<LookTarget>;
  pins: PinRefs;
  reducedMotion: boolean;
  onReady: () => void;
}

/** Flies the camera between shots and keeps the HTML labels attached to their objects. */
function Rig({ section, insets, look, gaze, pins, reducedMotion, onReady }: RigProps) {
  const { camera, size, invalidate } = useThree();
  const state = useRef({ base: new Vector3(), px: 0, py: 0, frames: 0 });
  const point = useRef(new Vector3());

  useEffect(() => invalidate(), [section, insets, size, reducedMotion, invalidate]);

  useFrame((_, rawDt) => {
    const s = state.current;
    const dt = Math.min(rawDt, 0.05);
    const [x, y, z] = frameShot(SHOTS[section ?? "home"], size.width, size.height, insets, FOV);
    if (s.frames === 0 || reducedMotion) {
      s.base.set(x, y, z);
    } else {
      s.base.set(MathUtils.damp(s.base.x, x, 5, dt), MathUtils.damp(s.base.y, y, 5, dt), MathUtils.damp(s.base.z, z, 4.2, dt));
    }
    const target = reducedMotion ? { x: 0, y: 0 } : look.current;
    const reach = section ? 0.05 : 0.16;
    s.px = MathUtils.damp(s.px, target.x * reach, 3, dt);
    s.py = MathUtils.damp(s.py, target.y * reach * 0.5, 3, dt);
    camera.position.set(s.base.x + s.px, s.base.y + s.py, s.base.z);
    camera.rotation.set(0, 0, 0); // R3F aims new cameras at the origin
    camera.updateMatrixWorld();
    gaze.current = (section && GLANCE[section]) || look.current;

    for (const id of Object.keys(PIN_POINTS) as SectionId[]) {
      const el = pins.current[id];
      if (!el) continue;
      const p = point.current.set(...PIN_POINTS[id]).project(camera);
      // Keep every label fully on screen, however narrow it is.
      const half = el.offsetWidth / 2 + 8;
      const left = MathUtils.clamp(((p.x + 1) / 2) * size.width, half, size.width - half);
      el.style.transform = `translate3d(${left.toFixed(1)}px, ${(((1 - p.y) / 2) * size.height).toFixed(1)}px, 0) translate(-50%, -50%)`;
    }
    if (++s.frames === 2) onReady();
    else if (s.frames < 2) invalidate();
  });
  return null;
}

export interface SceneProps {
  section: SectionId | null;
  onSection: (s: SectionId) => void;
  onCard: () => void;
  screen: string;
  /** Journey step; turns the trophy. */
  stop: number;
  skill: Skill | null;
  onSkill: (s: Skill) => void;
  insets: Insets;
  pins: PinRefs;
  onReady: () => void;
  /** WebGL is missing, or its context was lost. */
  onUnavailable: () => void;
}

/** The whole 3D world. Import through next/dynamic with ssr: false. */
export default function SceneCanvas(props: SceneProps) {
  const { section, onSection, onCard, screen, stop, skill, onSkill, insets, pins, onReady, onUnavailable } = props;
  const reducedMotion = useReducedMotion();
  const night = useMediaQuery("(prefers-color-scheme: dark)");
  const [webgl] = useState(hasWebGL);
  const [motionAllowed, setMotionAllowed] = useState(() => !needsMotionPermission());
  const motionAsked = useRef(false);
  const look = useLookTarget(!reducedMotion, motionAllowed);
  const gaze = useRef<LookTarget>({ x: 0, y: 0 });
  const [waveCount, setWaveCount] = useState(0);

  useEffect(() => {
    if (!webgl) onUnavailable();
  }, [webgl, onUnavailable]);

  // Say hello once the scene has settled.
  useEffect(() => {
    if (reducedMotion) return;
    const t = setTimeout(() => setWaveCount((n) => n + 1), 900);
    return () => clearTimeout(t);
  }, [reducedMotion]);

  const tapCharacter = () => {
    onSection("about");
    if (reducedMotion) return; // nothing would use motion data, so don't prompt for it
    if (!motionAllowed && !motionAsked.current) {
      motionAsked.current = true;
      void requestMotionPermission().then(setMotionAllowed);
    }
    setWaveCount((n) => n + 1);
  };

  if (!webgl) return null;

  return (
    <Canvas
      dpr={[1, 2]}
      frameloop={reducedMotion ? "demand" : "always"}
      camera={{ position: [0, 1.3, 11], fov: FOV, near: 0.1, far: 60 }}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      onCreated={({ gl }) => {
        const canvas = gl.domElement;
        // R3F also drops the context when it unmounts; only a loss on a live canvas counts.
        canvas.addEventListener("webglcontextlost", () => canvas.isConnected && onUnavailable());
      }}
      aria-hidden="true"
    >
      <hemisphereLight args={night ? ["#7fb8ef", "#14263c", 0.7] : ["#ffffff", "#8fc0ea", 1.5]} />
      <directionalLight position={[2.5, 4, 5]} intensity={night ? 1.1 : 2.1} color={night ? "#dcebff" : "#fff6ea"} />
      {/* Rim lights: brand blue on one side, tie red on the other. */}
      <directionalLight position={[-4, 3, -2.5]} intensity={night ? 7 : 3} color={night ? "#4aa6ff" : "#ffffff"} />
      <directionalLight position={[4, 2, -2.5]} intensity={night ? 6 : 2} color={night ? "#ff3b55" : "#ffd9c9"} />
      <Environment resolution={64} frames={1} environmentIntensity={night ? 0.35 : 0.7}>
        <Lightformer intensity={3} position={[0, 4, 3]} scale={[6, 2, 1]} />
        <Lightformer intensity={1.5} position={[-4, 1, 2]} scale={[2, 5, 1]} color="#bfe0ff" />
        <Lightformer intensity={1.5} position={[4, 1, 2]} scale={[2, 5, 1]} color="#ffe3d6" />
      </Environment>

      <Tap onTap={tapCharacter} position={[0, 0, -0.38]}>
        {USE_GLB_AVATAR ? (
          <Suspense fallback={null}>
            <group position={[0, -1.45, 0]} scale={1.9}>
              <AvatarModel reducedMotion={reducedMotion} look={gaze} waveCount={waveCount} />
            </group>
          </Suspense>
        ) : (
          <Character reducedMotion={reducedMotion} look={gaze} waveCount={waveCount} />
        )}
      </Tap>
      <Desk />
      <Monitor image={screen} reducedMotion={reducedMotion} onTap={() => onSection("work")} />
      <Trophy step={stop} reducedMotion={reducedMotion} onTap={() => onSection("journey")} />
      <TechBalls active={skill} reducedMotion={reducedMotion} onTap={() => onSection("skills")} onPick={onSkill} />
      <Mug reducedMotion={reducedMotion} onTap={() => onSection("contact")} />
      <PhoneStand onTap={onCard} />
      <Volleyball reducedMotion={reducedMotion} />
      <Rig {...{ section, insets, look, gaze, pins, reducedMotion, onReady }} />
    </Canvas>
  );
}
