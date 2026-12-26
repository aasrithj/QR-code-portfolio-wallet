"use client";

import { useGLTF } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useMemo, useRef, type RefObject } from "react";
import { MathUtils, type Group, type Mesh } from "three";
import { CHARACTER_URL } from "@/config/avatar";
import { Medal } from "./Medal";
import { Pin } from "./Pin";
import { rimMaterial, teethMaterial } from "./rim";
import { withGrin } from "./smile";
import type { LookTarget } from "./useLookTarget";

/** Must match EYE in scripts/build-character.mjs. */
const EYE = { x: 0.212, y: 0.075, z: 0.35, r: 0.144 };
type Part = "face" | "ears" | "hair" | "brows" | "teeth" | "neck" | "sweater";

/** Slightly lowered is his resting look. More negative is wider open. */
const LID_REST = -0.66;
const LID_WIDE = -0.88;
/** Far enough to meet the lower lid. */
const LID_SHUT = 0.98;

/** How wide he is smiling, 0 to 1. One array shared by the face and teeth meshes, so they always agree. */
const GRIN = [0];

/** Seconds from the start of a nod to its top; coming back down takes as long. */
const NOD = 0.6;
/** Pause after a nod, while his eyelids settle, before a tap can start another. */
const NOD_REST = 0.5;

/** A blink, in seconds: lids drop quickly, touch, then lift more slowly. */
const CLOSE = 0.13;
const HOLD = 0.01;
const OPEN = 0.25;

/** How closed the lids are (0 to 1) `t` seconds into a blink. Eased at both ends so nothing snaps. */
function blinkAmount(t: number): number {
  if (t <= 0 || t >= CLOSE + HOLD + OPEN) return 0;
  if (t < CLOSE) return MathUtils.smoothstep(t, 0, CLOSE);
  return 1 - MathUtils.smoothstep(t, CLOSE + HOLD, CLOSE + HOLD + OPEN);
}

interface CharacterProps {
  look: RefObject<LookTarget>;
  reducedMotion: boolean;
  /** Increment for a raised-brow nod. */
  greet: number;
  /** Wears his logo pin up by the collar, clear of the text on tall screens. */
  pinHigh?: boolean;
  /** Wears his gold medal. */
  medal?: boolean;
  /** Something beside him to look at. He still follows the pointer a little. */
  gaze?: LookTarget | null;
}

/** Sculpted bust. The head is centred on the origin; the neck pivot is just below it. */
export function Character({ look, reducedMotion, greet, pinHigh = false, medal = false, gaze = null }: CharacterProps) {
  const { nodes } = useGLTF(CHARACTER_URL, false, false);
  const head = useRef<Group>(null);
  const body = useRef<Group>(null);
  const brows = useRef<Group>(null);
  const lids = useRef<(Group | null)[]>([]);
  const eyes = useRef<(Group | null)[]>([]);
  const glints = useRef<(Mesh | null)[]>([]);
  const state = useRef({ x: 0, y: 0, seen: greet, at: -9, lid: LID_REST, blink: 1.8, grin: 0 });

  const smiling = useMemo(() => ({ face: withGrin(nodes.face as Mesh), teeth: withGrin(nodes.teeth as Mesh) }), [nodes]);

  const mat = useMemo(() => {
    const skin = { color: "#b9774f", roughness: 0.55 };
    return {
      face: rimMaterial(skin, { strength: 0.8, power: 3 }),
      ears: rimMaterial(skin, { strength: 0.8, power: 3 }),
      lid: rimMaterial({ ...skin, vertexColors: false, color: "#a96a45" }, { strength: 0 }),
      neck: rimMaterial(skin, { strength: 0.5 }),
      hair: rimMaterial({ color: "#1a1416", roughness: 0.55, clearcoat: 0.15, clearcoatRoughness: 0.5 }, { strength: 1.2, power: 2.8 }),
      brows: rimMaterial({ color: "#110c0e", roughness: 0.35, clearcoat: 0.5, clearcoatRoughness: 0.35 }, { strength: 0.15 }),
      teeth: teethMaterial({ color: "#fffafa", roughness: 0.25, clearcoat: 0.6 }, (nodes.teeth as Mesh).scale.x),
      sweater: rimMaterial({ color: "#47434d", roughness: 0.8 }, { strength: 1.5, power: 2.3 }),
      white: rimMaterial({ color: "#efe9f5", roughness: 0.18, clearcoat: 1, vertexColors: false }, { strength: 0 }),
      iris: rimMaterial({ color: "#3b1d14", roughness: 0.2, clearcoat: 1, vertexColors: false }, { strength: 0 }),
    };
  }, [nodes]);

  useFrame(({ clock }, rawDt) => {
    const s = state.current;
    const dt = Math.min(rawDt, 0.05);
    const now = clock.elapsedTime;
    if (greet !== s.seen) {
      s.seen = greet;
      if (now - s.at >= 2 * NOD + NOD_REST) s.at = now; // earlier taps are ignored
    }
    const still = reducedMotion;
    const follow = still ? 0 : gaze ? 0.25 : 1;
    const x = (gaze?.x ?? 0) + look.current.x * follow;
    const y = (gaze?.y ?? 0) + look.current.y * follow;
    s.x = still ? x : MathUtils.damp(s.x, x, 5, dt);
    s.y = still ? y : MathUtils.damp(s.y, y, 5, dt);
    const hello = still ? 0 : Math.max(0, 1 - Math.abs(now - s.at - NOD) / NOD);
    const ease = hello * hello * (3 - 2 * hello);
    // The smile spreads just behind the nod and lingers a little on the way down.
    s.grin = still ? 0 : MathUtils.damp(s.grin, ease, ease > s.grin ? 9 : 4.5, dt);
    GRIN[0] = s.grin;
    const breath = still ? 0 : Math.sin(now * 1.6);

    head.current?.rotation.set(-s.y * 0.26 - ease * 0.09, s.x * 0.5, -s.x * 0.04 + ease * 0.05);
    if (body.current) {
      body.current.position.y = breath * 0.008;
      body.current.rotation.y = s.x * 0.07;
    }
    if (head.current) head.current.position.y = -0.55 + breath * 0.011;
    // Blinks come at uneven intervals, now and then two in a row.
    if (now > s.blink + CLOSE + HOLD + OPEN) s.blink = now + (Math.random() < 0.15 ? 0.08 : 2.4 + Math.random() * 3.2);
    const shut = still ? 0 : blinkAmount(now - s.blink);
    if (brows.current) brows.current.position.y = ease * 0.028 + Math.max(0, s.y) * 0.015 - shut * 0.008;
    for (const e of eyes.current) e?.rotation.set(-s.y * 0.3, s.x * 0.36, 0);
    const rest = LID_REST - s.y * 0.12;
    s.lid = MathUtils.damp(s.lid, MathUtils.lerp(rest, LID_WIDE, ease), 12, dt);
    const lid = MathUtils.lerp(s.lid, LID_SHUT, shut);
    // The sparkle sits proud of the eye, so it has to go as the lid passes over it.
    for (const g of glints.current) g?.scale.setScalar(Math.max(0.001, 1 - MathUtils.smoothstep(lid, -0.5, -0.25)));
    lids.current.forEach((l, i) => l?.rotation.set(lid, 0, i ? 0.08 : -0.08));
  });

  const part = (name: Part, extra?: { ref?: RefObject<Group | null> }) => {
    const src = nodes[name] as Mesh;
    const grins = name === "face" || name === "teeth";
    // The model's own scale undoes its 16-bit quantisation.
    return (
      <group ref={extra?.ref}>
        {grins ? (
          <mesh geometry={smiling[name]} material={mat[name]} scale={src.scale} morphTargetInfluences={GRIN} />
        ) : (
          <mesh geometry={src.geometry} material={mat[name]} scale={src.scale} />
        )}
      </group>
    );
  };

  return (
    <group>
      <group ref={body}>
        {part("sweater")}
        {part("neck")}
        <Pin high={pinHigh} />
        <Medal ribbon={nodes.ribbon as Mesh} visible={medal} reducedMotion={reducedMotion} />
      </group>
      {/* Pivot at the top of the neck. */}
      <group ref={head} position={[0, -0.55, 0]}>
        <group position={[0, 0.55, 0]}>
          {part("face")}
          {part("ears")}
          {part("hair")}
          {part("teeth")}
          {part("brows", { ref: brows })}
          {[-1, 1].map((side, i) => (
            <group key={side} position={[side * EYE.x, EYE.y, EYE.z]}>
              <group
                ref={(g) => {
                  eyes.current[i] = g;
                }}
              >
                <mesh material={mat.white}>
                  <sphereGeometry args={[EYE.r - 0.004, 40, 32]} />
                </mesh>
                {/* Iris and pupil are caps of slightly larger spheres, so they sit on the eyeball. */}
                <mesh material={mat.iris} rotation={[Math.PI / 2, 0, 0]}>
                  <sphereGeometry args={[EYE.r - 0.001, 36, 12, 0, Math.PI * 2, 0, 0.52]} />
                </mesh>
                <mesh rotation={[Math.PI / 2, 0, 0]}>
                  <sphereGeometry args={[EYE.r + 0.001, 32, 8, 0, Math.PI * 2, 0, 0.29]} />
                  <meshBasicMaterial color="#080406" />
                </mesh>
              </group>
              <mesh
                ref={(m) => {
                  glints.current[i] = m;
                }}
                position={[0.035, 0.03, EYE.r - 0.006]}
              >
                <sphereGeometry args={[0.017, 16, 12]} />
                <meshBasicMaterial color="#ffffff" toneMapped={false} />
              </mesh>
              <group
                ref={(g) => {
                  lids.current[i] = g;
                }}
                rotation={[LID_REST, 0, side * 0.08]}
              >
                <mesh material={mat.lid}>
                  <sphereGeometry args={[EYE.r + 0.012, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2]} />
                </mesh>
                <mesh material={mat.lid} rotation={[Math.PI / 2, 0, 0]}>
                  <torusGeometry args={[EYE.r + 0.006, 0.0095, 12, 48]} />
                </mesh>
              </group>
            </group>
          ))}
        </group>
      </group>
    </group>
  );
}

useGLTF.preload(CHARACTER_URL, false, false);
