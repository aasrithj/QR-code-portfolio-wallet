"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef, type RefObject } from "react";
import {
  CatmullRomCurve3, DoubleSide, ExtrudeGeometry, MathUtils, Shape, ShapeGeometry, SphereGeometry, TubeGeometry, Vector3, type BufferGeometry, type Group,
} from "three";
import type { LookTarget } from "./useLookTarget";

const SKIN = "#bd7d55";
const SKIN_SHADE = "#a4663f";
const HAIR = "#17120f";
const SUIT = "#1b2029";
const SHIRT = "#0b0d12";
const TIE = "#d3081f";

/** Torso ellipsoid, shared by the jacket and everything laid on top of it. */
const CHEST = { x: 0.68, y: 0.86, z: 0.44, cy: 0.02 };
/** Head ellipsoid. */
const HEAD = { x: 0.47, y: 0.53, z: 0.45 };

/** Wraps flat geometry onto the front of an ellipsoid, keeping its thickness. */
function wrap(g: BufferGeometry, e: { x: number; y: number; z: number; cy?: number }, lift = 0): BufferGeometry {
  const p = g.attributes.position!;
  for (let i = 0; i < p.count; i++) {
    const nx = p.getX(i) / e.x;
    const ny = (p.getY(i) - (e.cy ?? 0)) / e.y;
    p.setZ(i, p.getZ(i) + lift + e.z * Math.sqrt(Math.max(0.02, 1 - nx * nx - ny * ny)));
  }
  g.computeVertexNormals();
  return g;
}

function plate(points: [number, number][], depth: number, bevel = 0.008): ExtrudeGeometry {
  const s = new Shape();
  points.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
  s.closePath();
  return new ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 3 });
}

const mirror = (pts: [number, number][]): [number, number][] => pts.map(([x, y]) => [-x, y] as [number, number]).reverse();

/** Curved, tapering lock of hair from `a` to `c`, bulging through `b`. */
function lock(a: number[], b: number[], c: number[], r: number): BufferGeometry {
  const curve = new CatmullRomCurve3([a, b, c].map((v) => new Vector3(v[0], v[1], v[2])));
  const g = new TubeGeometry(curve, 14, r, 9, false);
  const p = g.attributes.position!;
  const ring = 10;
  for (let i = 0; i < p.count; i++) {
    const t = Math.floor(i / ring) / 14;
    const k = Math.sin(Math.PI * Math.min(1, 0.2 + t * 0.8)) ** 0.75; // full at the root, pointed at the tip
    const o = curve.getPointAt(t);
    p.setXYZ(i, o.x + (p.getX(i) - o.x) * k, o.y + (p.getY(i) - o.y) * k, o.z + (p.getZ(i) - o.z) * k);
  }
  g.computeVertexNormals();
  return g;
}

/**
 * Tousled hair: rows of short locks, front to back. Each row lifts off the scalp and is swept
 * towards his right; the front row falls over the forehead. The jitter is fixed, so he always looks the same.
 */
const LOCKS = (() => {
  const out: [number[], number[], number[], number][] = [];
  const jitter = (n: number) => Math.sin(n * 127.1) * 0.5 + Math.sin(n * 311.7) * 0.5;
  // [count, half width, root y, root z, rise, forward, drop, radius]
  const rows = [
    [11, 0.4, 0.4, 0.24, 0.13, 0.24, -0.13, 0.085],
    [11, 0.4, 0.46, 0.16, 0.22, 0.26, 0.1, 0.095],
    [10, 0.38, 0.5, 0.04, 0.24, 0.14, 0.24, 0.1],
    [9, 0.36, 0.5, -0.1, 0.22, 0.02, 0.22, 0.1],
    [8, 0.34, 0.44, -0.24, 0.18, -0.1, 0.16, 0.1],
  ] as const;
  rows.forEach(([count, half, y, z, rise, forward, drop, r], row) => {
    for (let i = 0; i < count; i++) {
      const t = (i / (count - 1)) * 2 - 1;
      const n = jitter(row * 17 + i + 1);
      const m = jitter(row * 31 + i * 3 + 2);
      const x = t * half;
      const side = 1 - 0.5 * t * t; // lower and closer towards the temples
      const root = [x, y * (1 - 0.2 * t * t), z * side];
      const bend = [x * 1.14 - 0.02 + n * 0.03, root[1]! + rise * side + m * 0.03, z * side + forward * 0.75 * side];
      const tip = [x * 1.16 - 0.1 + n * 0.07, root[1]! + drop + m * 0.05, z * side + forward * side + (row === 0 ? 0.02 : 0.05)];
      out.push([root, bend, tip, r * (1 + n * 0.15)]);
    }
  });
  return out;
})();

interface CharacterProps {
  look: RefObject<LookTarget>;
  reducedMotion: boolean;
  /** Increment to wave. */
  waveCount: number;
}

/** Stylised Aasrith: dark suit, red tie, tousled hair. Origin is at desk height; the head is centred near y = 1.4. */
export function Character({ look, reducedMotion, waveCount }: CharacterProps) {
  const body = useRef<Group>(null);
  const head = useRef<Group>(null);
  const eyes = useRef<Group>(null);
  const lids = useRef<Group>(null);
  const shoulder = useRef<Group>(null);
  const elbow = useRef<Group>(null);
  const smooth = useRef({ x: 0, y: 0, wave: 0, until: 0, seen: 0 });

  const geo = useMemo(() => {
    const skull = new SphereGeometry(1, 48, 40);
    const p = skull.attributes.position!;
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i);
      const jaw = y < 0 ? 1 - 0.2 * y * y : 1; // taper to the chin
      p.setXYZ(i, p.getX(i) * HEAD.x * jaw, y * HEAD.y, p.getZ(i) * HEAD.z * (y < 0 ? 1 - 0.06 * y * y : 1));
    }
    skull.computeVertexNormals();

    const smile = new Shape();
    smile.moveTo(-0.14, -0.2);
    smile.quadraticCurveTo(0, -0.235, 0.14, -0.2);
    smile.quadraticCurveTo(0.1, -0.325, 0, -0.33);
    smile.quadraticCurveTo(-0.1, -0.325, -0.14, -0.2);
    const teeth = new Shape();
    teeth.moveTo(-0.118, -0.21);
    teeth.quadraticCurveTo(0, -0.24, 0.118, -0.21);
    teeth.quadraticCurveTo(0.075, -0.285, 0, -0.288);
    teeth.quadraticCurveTo(-0.075, -0.285, -0.118, -0.21);
    const face = (s: Shape, lift: number) => wrap(new ShapeGeometry(s, 24), HEAD, lift);

    const lapel: [number, number][] = [[0.13, 0.8], [0.29, 0.66], [0.33, 0.5], [0.25, 0.47], [0.27, 0.4], [0.03, 0.0], [0.05, 0.12]];
    const collar: [number, number][] = [[0.015, 0.74], [0.14, 0.86], [0.2, 0.74], [0.11, 0.62]];
    return {
      skull,
      mouth: face(smile, 0.012),
      teeth: face(teeth, 0.018),
      shirt: wrap(plate([[-0.17, 0.78], [-0.02, 0.0], [0.02, 0.0], [0.17, 0.78]], 0.01), CHEST, -0.012),
      lapelL: wrap(plate(lapel, 0.03), CHEST, 0),
      lapelR: wrap(plate(mirror(lapel), 0.03), CHEST, 0),
      collarL: wrap(plate(collar, 0.03), CHEST, 0.03),
      collarR: wrap(plate(mirror(collar), 0.03), CHEST, 0.03),
      knot: wrap(plate([[-0.065, 0.71], [0.065, 0.71], [0.042, 0.6], [-0.042, 0.6]], 0.05, 0.014), CHEST, 0.02),
      tie: wrap(plate([[-0.036, 0.59], [0.036, 0.59], [0.07, 0.3], [0.075, 0.1], [0, -0.02], [-0.075, 0.1], [-0.07, 0.3]], 0.025, 0.012), CHEST, 0.02),
      locks: LOCKS.map(([a, b, c, r]) => lock(a, b, c, r)),
    };
  }, []);

  useFrame(({ clock }, dt) => {
    const s = smooth.current;
    const now = clock.elapsedTime;
    if (waveCount !== s.seen) {
      s.seen = waveCount;
      s.until = now + 2.2;
    }
    const still = reducedMotion;
    const k = 1 - Math.exp(-dt * 6);
    s.x += ((still ? 0 : look.current.x) - s.x) * k;
    s.y += ((still ? 0 : look.current.y) - s.y) * k;
    s.wave = MathUtils.damp(s.wave, !still && now < s.until ? 1 : 0, 7, dt);

    const breath = still ? 0 : Math.sin(now * 1.7);
    if (body.current) {
      body.current.position.y = breath * 0.008;
      body.current.rotation.y = s.x * 0.1;
    }
    if (head.current) {
      head.current.rotation.set(-s.y * 0.28 + breath * 0.008, s.x * 0.55, -s.x * 0.05 + s.wave * 0.09);
    }
    eyes.current?.position.set(s.x * 0.028, s.y * 0.02, 0);
    if (lids.current) {
      lids.current.visible = !still && (now + 1.4) % 4.3 < 0.14;
    }
    if (shoulder.current && elbow.current) {
      const swing = Math.sin(now * 11) * 0.28 * s.wave;
      shoulder.current.rotation.set(MathUtils.lerp(-0.35, -0.25, s.wave), 0, MathUtils.lerp(-0.2, -1.0, s.wave));
      elbow.current.rotation.set(MathUtils.lerp(-1.25, -0.2, s.wave), 0, MathUtils.lerp(0.35, -1.75, s.wave) + swing);
    }
  });

  const suit = <meshStandardMaterial color={SUIT} roughness={0.72} side={DoubleSide} />;
  const skin = <meshPhysicalMaterial color={SKIN} roughness={0.5} clearcoat={0.15} clearcoatRoughness={0.6} />;
  const hair = <meshStandardMaterial color={HAIR} roughness={0.55} />;

  const forearm = (
    <>
      <mesh position={[0, -0.2, 0]}>
        <capsuleGeometry args={[0.115, 0.26, 8, 20]} />
        {suit}
      </mesh>
      <mesh position={[0, -0.385, 0]}>
        <cylinderGeometry args={[0.1, 0.1, 0.05, 20]} />
        <meshStandardMaterial color={SHIRT} roughness={0.8} />
      </mesh>
      <mesh position={[0, -0.48, 0]} scale={[0.1, 0.12, 0.075]}>
        <sphereGeometry args={[1, 24, 20]} />
        {skin}
      </mesh>
      {[-0.06, -0.02, 0.02, 0.06].map((x, i) => (
        <mesh key={x} position={[x, i === 0 || i === 3 ? -0.575 : -0.595, 0]} rotation={[0, 0, x * 3]}>
          <capsuleGeometry args={[0.025, 0.07, 6, 12]} />
          {skin}
        </mesh>
      ))}
    </>
  );

  return (
    <group ref={body}>
      <mesh position={[0, CHEST.cy, 0]} scale={[CHEST.x, CHEST.y, CHEST.z]}>
        <sphereGeometry args={[1, 48, 36]} />
        {suit}
      </mesh>
      <mesh geometry={geo.shirt}>
        <meshStandardMaterial color={SHIRT} roughness={0.85} />
      </mesh>
      {[geo.lapelL, geo.lapelR].map((g, i) => (
        <mesh key={i} geometry={g}>
          <meshStandardMaterial color="#262d39" roughness={0.6} />
        </mesh>
      ))}
      {[geo.collarL, geo.collarR].map((g, i) => (
        <mesh key={i} geometry={g}>
          <meshStandardMaterial color="#10131a" roughness={0.8} />
        </mesh>
      ))}
      {[geo.knot, geo.tie].map((g, i) => (
        <mesh key={i} geometry={g}>
          <meshStandardMaterial color={TIE} roughness={0.55} />
        </mesh>
      ))}
      <mesh position={[0, 0.86, 0]}>
        <cylinderGeometry args={[0.17, 0.2, 0.3, 28]} />
        <meshStandardMaterial color={SKIN_SHADE} roughness={0.6} />
      </mesh>

      {/* Resting arm */}
      <group position={[-0.58, 0.42, 0]} rotation={[-0.35, 0, -0.18]}>
        <mesh position={[0, -0.18, 0]}>
          <capsuleGeometry args={[0.15, 0.3, 8, 20]} />
          {suit}
        </mesh>
        <group position={[0, -0.38, 0]} rotation={[-1.25, 0, 0.45]}>
          {forearm}
        </group>
      </group>
      {/* Waving arm */}
      <group ref={shoulder} position={[0.58, 0.42, 0]} rotation={[-0.35, 0, -0.2]}>
        <group scale={[-1, 1, 1]}>
          <mesh position={[0, -0.18, 0]}>
            <capsuleGeometry args={[0.15, 0.3, 8, 20]} />
            {suit}
          </mesh>
          <group ref={elbow} position={[0, -0.38, 0]} rotation={[-1.25, 0, 0.35]}>
            {forearm}
          </group>
        </group>
      </group>

      <group ref={head} position={[0, 1.4, 0.04]}>
        <mesh geometry={geo.skull}>{skin}</mesh>
        {[-1, 1].map((s) => (
          <group key={s}>
            <mesh position={[s * 0.47, -0.03, -0.02]} rotation={[0, s * 0.35, s * 0.12]} scale={[0.06, 0.115, 0.085]}>
              <sphereGeometry args={[1, 24, 20]} />
              {skin}
            </mesh>
            <mesh position={[s * 0.165, 0.02, 0.375]} scale={[0.098, 0.108, 0.06]}>
              <sphereGeometry args={[1, 28, 24]} />
              <meshPhysicalMaterial color="#ffffff" roughness={0.2} clearcoat={1} />
            </mesh>
            {/* Heavy, level brows */}
            <mesh position={[s * 0.175, 0.175, 0.405]} rotation={[0.1, s * 0.35, Math.PI / 2 - s * 0.1]} scale={[1, 1, 0.6]}>
              <capsuleGeometry args={[0.027, 0.15, 8, 16]} />
              {hair}
            </mesh>
            {/* Short sides */}
            <mesh position={[s * 0.4, 0.16, -0.03]} rotation={[0, 0, s * -0.12]} scale={[0.1, 0.25, 0.3]}>
              <sphereGeometry args={[1, 24, 20]} />
              {hair}
            </mesh>
          </group>
        ))}
        <group ref={eyes}>
          {[-1, 1].map((s) => (
            <group key={s} position={[s * 0.16, 0.018, 0.42]}>
              <mesh scale={[0.056, 0.062, 0.03]}>
                <sphereGeometry args={[1, 24, 20]} />
                <meshPhysicalMaterial color="#2a1710" roughness={0.15} clearcoat={1} />
              </mesh>
              <mesh position={[0.018, 0.024, 0.027]}>
                <sphereGeometry args={[0.013, 12, 10]} />
                <meshBasicMaterial color="#ffffff" />
              </mesh>
            </group>
          ))}
        </group>
        <group ref={lids} position={[0, 0.02, 0]} visible={false}>
          {[-1, 1].map((s) => (
            <mesh key={s} position={[s * 0.165, 0, 0.38]} scale={[0.104, 0.114, 0.075]}>
              <sphereGeometry args={[1, 24, 20]} />
              <meshStandardMaterial color={SKIN_SHADE} roughness={0.6} />
            </mesh>
          ))}
        </group>
        <mesh position={[0, -0.09, 0.455]} scale={[0.06, 0.055, 0.055]}>
          <sphereGeometry args={[1, 24, 20]} />
          {skin}
        </mesh>
        <mesh geometry={geo.mouth}>
          <meshStandardMaterial color="#4a1714" roughness={0.6} />
        </mesh>
        <mesh geometry={geo.teeth}>
          <meshStandardMaterial color="#ffffff" roughness={0.35} />
        </mesh>
        <mesh position={[0, 0.18, -0.07]} scale={[0.485, 0.47, 0.45]}>
          <sphereGeometry args={[1, 40, 28]} />
          {hair}
        </mesh>
        {geo.locks.map((g, i) => (
          <mesh key={i} geometry={g}>
            {hair}
          </mesh>
        ))}
      </group>
    </group>
  );
}
