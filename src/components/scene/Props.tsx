"use client";

import { RoundedBox } from "@react-three/drei";
import { useFrame, type ThreeEvent } from "@react-three/fiber";
import { useCallback, useMemo, useRef, useState, type ReactNode } from "react";
import { CanvasTexture, LatheGeometry, MathUtils, SRGBColorSpace, Vector2, type Group, type MeshBasicMaterial } from "three";
import { PROJECTS, type Skill } from "@/config/portfolio";
import { useDrawnTexture, useImageTexture, useSiteQr } from "./textures";

const INK = "#0d1b2a";
const WHITE = "#ffffff";
const RED = "#e3172f";

interface TapProps {
  onTap: () => void;
  position?: [number, number, number];
  rotation?: [number, number, number];
  scale?: number;
  children: ReactNode;
}

/** A tappable object. Drags are ignored, and the tap does not reach things behind it. */
export function Tap({ onTap, children, ...rest }: TapProps) {
  const cursor = (value: string) => (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    document.body.style.cursor = value;
  };
  return (
    <group
      {...rest}
      onClick={(e) => {
        e.stopPropagation();
        if (e.delta < 8) onTap();
      }}
      onPointerOver={cursor("pointer")}
      onPointerOut={cursor("")}
    >
      {children}
    </group>
  );
}

const softSpot = (c: CanvasRenderingContext2D) => {
  const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, "rgba(8,19,31,0.55)");
  g.addColorStop(1, "rgba(8,19,31,0)");
  c.fillStyle = g;
  c.fillRect(0, 0, 128, 128);
};

/** Painted contact shadow: far cheaper on phones than a shadow map. */
export function Shadow({ position, size, upright = false }: { position: [number, number, number]; size: [number, number]; upright?: boolean }) {
  const map = useDrawnTexture(128, 128, softSpot);
  return (
    <mesh position={position} rotation={upright ? [0, 0, 0] : [-Math.PI / 2, 0, 0]} renderOrder={-1}>
      <planeGeometry args={size} />
      <meshBasicMaterial map={map} transparent depthWrite={false} toneMapped={false} />
    </mesh>
  );
}

/** Podium with the AJ mark on the front. The top surface is y = 0. */
export function Desk() {
  const logo = useImageTexture("/scene/logo.webp");
  return (
    <group>
      <RoundedBox args={[2.9, 0.13, 1.15]} radius={0.06} smoothness={5} position={[0, -0.065, 0.3]}>
        <meshPhysicalMaterial color={WHITE} roughness={0.35} clearcoat={0.5} />
      </RoundedBox>
      <RoundedBox args={[2.5, 2.4, 0.85]} radius={0.1} smoothness={5} position={[0, -1.3, 0.26]}>
        <meshStandardMaterial color="#e9f1f8" roughness={0.6} />
      </RoundedBox>
      <mesh position={[0, -0.135, 0.69]} rotation={[0, 0, 0]}>
        <planeGeometry args={[2.4, 0.09]} />
        <meshBasicMaterial color={INK} transparent opacity={0.12} />
      </mesh>
      {logo && (
        <mesh position={[0, -0.5, 0.692]}>
          <planeGeometry args={[0.46, 0.53]} />
          <meshBasicMaterial map={logo} transparent toneMapped={false} />
        </mesh>
      )}
    </group>
  );
}

/** Wall monitor that shows a project screenshot. */
export function Monitor({ image, onTap, reducedMotion }: { image: string; onTap: () => void; reducedMotion: boolean }) {
  const map = useImageTexture(image);
  const mat = useRef<MeshBasicMaterial>(null);
  const shown = useRef(map);
  useFrame((_, dt) => {
    if (!mat.current) return;
    if (shown.current !== map) {
      shown.current = map;
      if (!reducedMotion) mat.current.color.setScalar(0.15); // quick blink when the picture changes
    }
    mat.current.color.setScalar(reducedMotion ? 1 : MathUtils.damp(mat.current.color.r, 1, 7, dt));
  });
  return (
    <Tap onTap={onTap} position={[0.34, 2.86, -0.75]} rotation={[0.05, -0.12, 0]}>
      <RoundedBox args={[1.62, 1.05, 0.09]} radius={0.055} smoothness={5}>
        <meshPhysicalMaterial color={INK} roughness={0.35} clearcoat={0.6} />
      </RoundedBox>
      <mesh position={[0, 0.012, 0.047]}>
        <planeGeometry args={[1.52, 0.95]} />
        <meshBasicMaterial ref={mat} key={map?.uuid ?? "empty"} map={map} color={map ? WHITE : "#1d3650"} toneMapped={false} />
      </mesh>
    </Tap>
  );
}

const cup = () =>
  new LatheGeometry(
    [[0, 0], [0.13, 0], [0.14, 0.03], [0.05, 0.08], [0.035, 0.16], [0.06, 0.2], [0.15, 0.27], [0.19, 0.4], [0.2, 0.52], [0.18, 0.52], [0.16, 0.4], [0.1, 0.29], [0, 0.26]].map(
      ([x, y]) => new Vector2(x, y),
    ),
    40,
  );

/** Trophy on a wall shelf. Turns once each time `step` changes. */
export function Trophy({ onTap, step, reducedMotion }: { onTap: () => void; step: number; reducedMotion: boolean }) {
  const cupRef = useRef<Group>(null);
  const turn = useRef({ step, from: 0 });
  useFrame((_, dt) => {
    const t = turn.current;
    if (t.step !== step) {
      t.from += (step > t.step ? 1 : -1) * Math.PI;
      t.step = step;
    }
    if (cupRef.current) cupRef.current.rotation.y = reducedMotion ? 0 : MathUtils.damp(cupRef.current.rotation.y, t.from, 5, dt);
  });
  const geometry = useMemo(() => cup(), []);
  const gold = <meshPhysicalMaterial color="#ffb91f" metalness={0.75} roughness={0.22} clearcoat={0.4} />;
  return (
    <Tap onTap={onTap} position={[-0.98, 2.3, -0.55]}>
      <RoundedBox args={[0.72, 0.07, 0.42]} radius={0.03} smoothness={4} position={[0, -0.035, 0]}>
        <meshStandardMaterial color={WHITE} roughness={0.5} />
      </RoundedBox>
      <Shadow position={[0, 0.004, 0.02]} size={[0.6, 0.4]} />
      <RoundedBox args={[0.3, 0.12, 0.3]} radius={0.02} smoothness={3} position={[0, 0.06, 0]}>
        <meshStandardMaterial color={INK} roughness={0.4} />
      </RoundedBox>
      <group ref={cupRef} position={[0, 0.12, 0]}>
        <mesh geometry={geometry}>{gold}</mesh>
        {[-1, 1].map((s) => (
          <mesh key={s} position={[s * 0.2, 0.39, 0]}>
            <torusGeometry args={[0.085, 0.02, 12, 28]} />
            {gold}
          </mesh>
        ))}
      </group>
    </Tap>
  );
}

const BALLS: { skill: Skill; label: string; bg: string; fg: string; at: [number, number, number]; turn: number }[] = [
  { skill: "HTML", label: "HTML", bg: "#f0592b", fg: "#ffffff", at: [-0.27, 0.135, 0.06], turn: 0.2 },
  { skill: "CSS", label: "CSS", bg: "#2f74e8", fg: "#ffffff", at: [0, 0.135, 0.1], turn: -0.15 },
  { skill: "JavaScript", label: "JS", bg: "#f7df1e", fg: "#0d1b2a", at: [-0.135, 0.37, 0.05], turn: 0.05 },
  { skill: "GSAP", label: "GSAP", bg: "#0ae448", fg: "#0d1b2a", at: [0.27, 0.135, 0.06], turn: 0 },
  { skill: "Java", label: "Java", bg: "#ffffff", fg: "#c3392b", at: [0, 0.605, 0.02], turn: -0.3 },
  { skill: "Python", label: "Py", bg: "#ffffff", fg: "#2f6da3", at: [0.135, 0.37, 0.05], turn: -0.25 },
];

function Ball({ ball, hop, lit, onTap }: { ball: (typeof BALLS)[number]; hop: number; lit: boolean; onTap: () => void }) {
  const ref = useRef<Group>(null);
  const sim = useRef({ y: 0, v: 0, spin: 0, hop: 0 });
  const map = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 256;
    const c = canvas.getContext("2d")!;
    c.fillStyle = ball.bg;
    c.fillRect(0, 0, 512, 256);
    c.fillStyle = ball.fg;
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.font = `800 ${ball.label.length > 3 ? 46 : 60}px -apple-system, "Helvetica Neue", Arial, sans-serif`;
    for (const x of [128, 384]) c.fillText(ball.label, x, 128);
    const t = new CanvasTexture(canvas);
    t.colorSpace = SRGBColorSpace;
    return t;
  }, [ball]);
  useFrame((_, rawDt) => {
    const s = sim.current;
    const dt = Math.min(rawDt, 0.033);
    if (hop !== s.hop) {
      s.hop = hop;
      s.v = 2.6;
      s.spin = 7;
    }
    if (!ref.current || (s.y === 0 && s.v === 0)) return;
    s.v -= 9.8 * dt;
    s.y += s.v * dt;
    if (s.y <= 0) {
      s.y = 0;
      s.v = s.v < -0.9 ? -s.v * 0.45 : 0;
    }
    s.spin = s.v === 0 ? 0 : s.spin * 0.985;
    ref.current.position.y = ball.at[1] + s.y;
    ref.current.rotation.y = s.v === 0 ? ball.turn : ref.current.rotation.y + s.spin * dt;
  });
  return (
    <group ref={ref} position={ball.at} rotation={[0, ball.turn, 0]} onClick={(e) => (e.stopPropagation(), e.delta < 8 && onTap())}>
      <mesh rotation={[0.05, -Math.PI, 0]} scale={lit ? 1.12 : 1}>
        <sphereGeometry args={[0.135, 36, 28]} />
        <meshPhysicalMaterial map={map} roughness={0.28} clearcoat={0.8} clearcoatRoughness={0.2} />
      </mesh>
    </group>
  );
}

/** Pile of tech balls. Tapping one bounces it. */
export function TechBalls({ active, onTap, onPick, reducedMotion }: { active: Skill | null; onTap: () => void; onPick: (s: Skill) => void; reducedMotion: boolean }) {
  const [hops, setHops] = useState<Partial<Record<Skill, number>>>({});
  const [last, setLast] = useState<Skill | null>(null);
  if (active !== last) {
    setLast(active);
    if (active && !reducedMotion) setHops((h) => ({ ...h, [active]: (h[active] ?? 0) + 1 }));
  }
  return (
    <group position={[-0.97, 0, 0.42]}>
      <Shadow position={[0, 0.004, 0]} size={[1, 0.75]} />
      {BALLS.map((b) => (
        <Ball
          key={b.skill}
          ball={b}
          hop={hops[b.skill] ?? 0}
          lit={active === b.skill}
          onTap={() => {
            onTap();
            onPick(b.skill);
          }}
        />
      ))}
    </group>
  );
}

const steamTexture = (c: CanvasRenderingContext2D) => {
  const g = c.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, "rgba(255,255,255,0.7)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  c.fillStyle = g;
  c.fillRect(0, 0, 64, 64);
};

export function Mug({ onTap, reducedMotion }: { onTap: () => void; reducedMotion: boolean }) {
  const steam = useRef<Group>(null);
  const map = useDrawnTexture(64, 64, steamTexture);
  useFrame(({ clock }) => {
    if (reducedMotion) return;
    steam.current?.children.forEach((m, i) => {
      const t = (clock.elapsedTime * 0.35 + i / 3) % 1;
      m.position.set(Math.sin((t + i) * 5) * 0.03, 0.34 + t * 0.38, 0);
      m.scale.setScalar((0.1 + t * 0.14) * Math.sin(Math.PI * t));
    });
  });
  return (
    <Tap onTap={onTap} position={[1.02, 0, 0.42]}>
      <Shadow position={[0, 0.004, 0]} size={[0.62, 0.55]} />
      <mesh position={[0, 0.17, 0]}>
        <cylinderGeometry args={[0.16, 0.14, 0.34, 36, 1, true]} />
        <meshPhysicalMaterial color={RED} roughness={0.3} clearcoat={0.7} side={2} />
      </mesh>
      <mesh position={[0, 0.02, 0]}>
        <cylinderGeometry args={[0.14, 0.14, 0.03, 36]} />
        <meshStandardMaterial color={RED} />
      </mesh>
      <mesh position={[0, 0.28, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.15, 32]} />
        <meshStandardMaterial color="#3a1d10" roughness={0.3} />
      </mesh>
      <mesh position={[0.18, 0.17, 0]}>
        <torusGeometry args={[0.08, 0.024, 12, 28]} />
        <meshPhysicalMaterial color={RED} roughness={0.3} clearcoat={0.7} />
      </mesh>
      <group ref={steam}>
        {[0, 1, 2].map((i) => (
          <sprite key={i} scale={0.001}>
            <spriteMaterial map={map} transparent depthWrite={false} opacity={0.8} />
          </sprite>
        ))}
      </group>
    </Tap>
  );
}

/** Phone on a stand showing the real site QR. */
export function PhoneStand({ onTap }: { onTap: () => void }) {
  const qr = useSiteQr();
  return (
    <Tap onTap={onTap} position={[0.42, 0, 0.6]} rotation={[-0.2, -0.12, 0]}>
      <Shadow position={[0, 0.01, -0.02]} size={[0.6, 0.4]} />
      <RoundedBox args={[0.34, 0.6, 0.035]} radius={0.045} smoothness={5} position={[0, 0.32, 0]}>
        <meshPhysicalMaterial color={INK} roughness={0.25} clearcoat={0.8} />
      </RoundedBox>
      <RoundedBox args={[0.3, 0.56, 0.01]} radius={0.004} smoothness={2} position={[0, 0.32, 0.016]}>
        <meshBasicMaterial color={WHITE} toneMapped={false} />
      </RoundedBox>
      {qr && (
        <mesh position={[0, 0.35, 0.0225]}>
          <planeGeometry args={[0.28, 0.28]} />
          <meshBasicMaterial map={qr} toneMapped={false} />
        </mesh>
      )}
      <mesh position={[0, 0.13, 0.0225]}>
        <planeGeometry args={[0.18, 0.045]} />
        <meshBasicMaterial color={RED} toneMapped={false} />
      </mesh>
    </Tap>
  );
}

const volleyball = (c: CanvasRenderingContext2D) => {
  const bands = ["#ffffff", "#ffd23c", "#ffffff", "#2f74e8", "#ffffff", "#ffd23c", "#ffffff", "#2f74e8"];
  bands.forEach((color, i) => {
    c.fillStyle = color;
    c.fillRect(i * 64, 0, 64, 256);
  });
  c.strokeStyle = "rgba(13,27,42,0.45)";
  c.lineWidth = 3;
  for (let x = 0; x <= 512; x += 21.33) {
    c.beginPath();
    c.moveTo(x, 0);
    c.quadraticCurveTo(x + 24, 128, x, 256);
    c.stroke();
  }
};

/** A tap serves it. */
export function Volleyball({ reducedMotion }: { reducedMotion: boolean }) {
  const ref = useRef<Group>(null);
  const v = useRef({ y: 0, v: 0 });
  const map = useDrawnTexture(512, 256, volleyball);
  const serve = useCallback(() => {
    if (!reducedMotion) v.current.v = 3.4;
  }, [reducedMotion]);
  useFrame((_, rawDt) => {
    const s = v.current;
    if (!ref.current || (s.y === 0 && s.v === 0)) return;
    const dt = Math.min(rawDt, 0.033);
    s.v -= 9.8 * dt;
    s.y += s.v * dt;
    if (s.y <= 0) {
      s.y = 0;
      s.v = s.v < -0.8 ? -s.v * 0.6 : 0;
    }
    ref.current.position.y = 0.165 + s.y;
    ref.current.rotation.x -= dt * 5;
  });
  return (
    <group position={[-0.3, 0, 0.66]}>
      <Shadow position={[0, 0.004, 0]} size={[0.44, 0.38]} />
      <Tap onTap={serve}>
        <group ref={ref} position={[0, 0.165, 0]} rotation={[0.5, 0.4, 0.5]}>
          <mesh>
            <sphereGeometry args={[0.165, 36, 28]} />
            <meshStandardMaterial map={map} roughness={0.55} />
          </mesh>
        </group>
      </Tap>
    </group>
  );
}

export const DEFAULT_SCREEN = PROJECTS[PROJECTS.length - 1]!.image;
