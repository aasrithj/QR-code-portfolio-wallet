"use client";

import { RoundedBox } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { useMemo, useRef, type ReactNode } from "react";
import { CanvasTexture, CatmullRomCurve3, ExtrudeGeometry, LatheGeometry, MathUtils, Shape, SRGBColorSpace, TubeGeometry, Vector2, Vector3, type Group } from "three";
import type { SectionId } from "@/config/portfolio";
import type { Insets } from "@/lib/framing";
import { rimMaterial } from "../avatar/rim";
import { starShape } from "./shapes";

const GOLD = { color: "#f2b035", metalness: 0.45, roughness: 0.26, clearcoat: 1, clearcoatRoughness: 0.2, vertexColors: false };

function canvasTexture(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  draw(canvas.getContext("2d")!);
  const t = new CanvasTexture(canvas);
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

interface FloatProps {
  visible: boolean;
  still: boolean;
  /** Where it hangs; it also grows from this point. */
  at: readonly [number, number, number];
  /** Offsets the bobbing, so neighbours don't move together. */
  phase?: number;
  /** Seconds to wait before appearing. */
  delay?: number;
  children: ReactNode;
}

/** Pops its children in and out, and lets them hover. Always drawn, only shrunk: a first draw mid-glide would stutter. */
function Float({ visible, still, at, phase = 0, delay = 0, children }: FloatProps) {
  const group = useRef<Group>(null);
  const shown = useRef(0);
  useFrame(({ clock }, rawDt) => {
    const g = group.current;
    if (!g) return;
    const dt = Math.min(rawDt, 0.05);
    shown.current = visible ? shown.current + dt : 0;
    const size = visible && (still || shown.current > delay) ? 1 : 0.0001;
    g.scale.setScalar(still ? size : MathUtils.damp(g.scale.x, size, visible ? 6 : 12, dt));
    const t = still ? 0 : clock.elapsedTime + phase;
    g.position.set(at[0], at[1] + Math.sin(t * 1.3) * 0.022, at[2]);
    g.rotation.z = Math.sin(t * 0.9) * 0.03;
  });
  return (
    <group ref={group} scale={0.0001}>
      {children}
    </group>
  );
}

interface PartProps {
  still: boolean;
}

// ---------------------------------------------------------------- Journey
function dial() {
  return canvasTexture(512, 512, (c) => {
    const g = c.createRadialGradient(256, 220, 40, 256, 256, 256);
    g.addColorStop(0, "#3a2a63");
    g.addColorStop(1, "#140c28");
    c.fillStyle = g;
    c.fillRect(0, 0, 512, 512);
    c.translate(256, 256);
    c.fillStyle = "#cbb8ff";
    for (let i = 0; i < 48; i++) {
      const major = i % 12 === 0;
      if (!major) c.fillRect(-(i % 6 ? 1.5 : 3), -232, i % 6 ? 3 : 6, i % 6 ? 16 : 28);
      c.rotate(Math.PI / 24);
    }
    c.font = "700 74px system-ui, sans-serif";
    c.textAlign = "center";
    c.textBaseline = "middle";
    [["N", 0, -178], ["E", 180, 4], ["S", 0, 184], ["W", -178, 4]].forEach(([l, x, y]) => {
      c.fillStyle = l === "N" ? "#ff7ab8" : "#f3ecff";
      c.fillText(l as string, x as number, y as number);
    });
  });
}

function Compass({ still }: PartProps) {
  const needle = useRef<Group>(null);
  const parts = useMemo(() => {
    const half = new Shape([new Vector2(-0.042, 0), new Vector2(0, 0.215), new Vector2(0.042, 0)]);
    return {
      dial: dial(),
      half: new ExtrudeGeometry(half, { depth: 0.008, bevelEnabled: true, bevelSize: 0.004, bevelThickness: 0.006, bevelSegments: 2 }),
      gold: rimMaterial(GOLD, { strength: 0.5 }),
    };
  }, []);
  useFrame(({ clock }) => {
    // Swings like a real needle hunting for north.
    const t = clock.elapsedTime;
    if (needle.current) needle.current.rotation.z = still ? 0.5 : 0.5 + Math.sin(t * 0.7) * 0.45 + Math.sin(t * 2.3) * 0.1;
  });
  return (
    <group rotation={[-0.12, 0.32, 0]}>
      <mesh material={parts.gold} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.335, 0.31, 0.09, 64]} />
      </mesh>
      <mesh material={parts.gold} position={[0, 0, 0.045]}>
        <torusGeometry args={[0.318, 0.034, 20, 72]} />
      </mesh>
      <mesh position={[0, 0, 0.047]}>
        <circleGeometry args={[0.3, 64]} />
        <meshPhysicalMaterial map={parts.dial} roughness={0.4} clearcoat={1} clearcoatRoughness={0.15} />
      </mesh>
      {/* Crown and ring at the top. */}
      <mesh material={parts.gold} position={[0, 0.365, 0]}>
        <cylinderGeometry args={[0.035, 0.045, 0.07, 24]} />
      </mesh>
      <mesh material={parts.gold} position={[0, 0.445, 0]}>
        <torusGeometry args={[0.055, 0.015, 14, 36]} />
      </mesh>
      <group ref={needle} position={[0, 0, 0.066]}>
        <mesh geometry={parts.half}>
          <meshPhysicalMaterial color="#ff3f7f" roughness={0.3} clearcoat={1} />
        </mesh>
        <mesh geometry={parts.half} rotation={[0, 0, Math.PI]}>
          <meshPhysicalMaterial color="#f4efff" roughness={0.3} clearcoat={1} />
        </mesh>
        <mesh material={parts.gold} position={[0, 0, 0.012]}>
          <sphereGeometry args={[0.03, 24, 16]} />
        </mesh>
      </group>
    </group>
  );
}

// ---------------------------------------------------------------- Awards
/** Outside of the cup's wall, bottom to top: [radius, height]. */
const WALL: [number, number][] = [[0.12, 0.03], [0.18, 0.12], [0.21, 0.24], [0.222, 0.36]];

function wallRadius(y: number) {
  const i = MathUtils.clamp(WALL.findIndex((p) => p[1] >= y), 1, WALL.length - 1);
  const [a, b] = [WALL[i - 1]!, WALL[i]!];
  return MathUtils.mapLinear(y, a[1], b[1], a[0], b[0]);
}

/** A star wrapped around the cup, so no point sinks into the wall or sticks out from it. */
function cupStar(height: number) {
  const g = new ExtrudeGeometry(starShape(0.075, 0.034), { depth: 0.012, bevelEnabled: true, bevelSize: 0.006, bevelThickness: 0.008, bevelSegments: 3 });
  const p = g.attributes.position!;
  const n = g.attributes.normal!;
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i) + height;
    const wall = wallRadius(y);
    const angle = p.getX(i) / wall;
    const r = wall + p.getZ(i);
    p.setXYZ(i, Math.sin(angle) * r, y, Math.cos(angle) * r);
    // Turned with the surface rather than recomputed, which would show the triangles in the face.
    const [nx, nz] = [n.getX(i), n.getZ(i)];
    n.setX(i, nx * Math.cos(angle) + nz * Math.sin(angle));
    n.setZ(i, nz * Math.cos(angle) - nx * Math.sin(angle));
  }
  return g;
}

/** The right handle. Both ends stop inside the wall, which is 0.025 thick. */
function cupHandle() {
  const path = [[0.202, 0.322], [0.25, 0.328], [0.305, 0.305], [0.325, 0.245], [0.295, 0.18], [0.235, 0.15], [0.173, 0.146]];
  return new TubeGeometry(new CatmullRomCurve3(path.map(([x, y]) => new Vector3(x, y, 0))), 64, 0.021, 16);
}

function Trophy({ still }: PartProps) {
  const spin = useRef<Group>(null);
  const parts = useMemo(() => {
    const profile: [number, number][] = [
      [0, -0.02], [0.05, -0.015], ...WALL, [0.24, 0.375], [0.24, 0.395], [0.215, 0.4], [0.2, 0.37], [0.185, 0.24], [0.15, 0.12], [0, 0.06],
    ];
    const stem: [number, number][] = [[0.125, -0.22], [0.12, -0.195], [0.05, -0.17], [0.03, -0.12], [0.045, -0.085], [0.03, -0.055], [0.05, -0.01]];
    const lathe = (p: [number, number][]) => new LatheGeometry(p.map(([x, y]) => new Vector2(x, y)), 64);
    return {
      cup: lathe(profile),
      stem: lathe(stem),
      star: cupStar(0.235),
      handle: cupHandle(),
      gold: rimMaterial(GOLD, { strength: 0.6 }),
      pale: rimMaterial({ ...GOLD, color: "#fff0b8" }, { strength: 0.3 }),
      base: rimMaterial({ color: "#241a3a", roughness: 0.35, clearcoat: 0.8, vertexColors: false }, { strength: 0.9 }),
    };
  }, []);
  useFrame(({ clock }) => {
    if (spin.current) spin.current.rotation.y = still ? 0.25 : 0.15 + Math.sin(clock.elapsedTime * 0.8) * 0.45;
  });
  return (
    <group ref={spin} rotation={[0.08, 0.25, 0]}>
      <mesh geometry={parts.cup} material={parts.gold} />
      <mesh geometry={parts.stem} material={parts.gold} />
      <mesh geometry={parts.handle} material={parts.gold} />
      <mesh geometry={parts.handle} material={parts.gold} rotation={[0, Math.PI, 0]} />
      <mesh geometry={parts.star} material={parts.pale} />
      <mesh material={parts.base} position={[0, -0.28, 0]}>
        <cylinderGeometry args={[0.15, 0.17, 0.12, 48]} />
      </mesh>
      <mesh material={parts.gold} position={[0, -0.28, 0.158]} rotation={[-0.16, 0, 0]}>
        <boxGeometry args={[0.14, 0.05, 0.012]} />
      </mesh>
    </group>
  );
}

// ---------------------------------------------------------------- Work
type Token = [text: string, color: string];
const PINK = "#ff7ab8", VIOLET = "#b795ff", GREEN = "#8ff0b4", WHITE = "#efe9ff", GREY = "#9a8fc0", BLUE = "#7cc4ff";
const SCRIPT: Token[][] = [
  [["const ", PINK], ["me ", BLUE], ["= {", WHITE]],
  [["  name", VIOLET], [": ", WHITE], ['"Aasrith"', GREEN], [",", WHITE]],
  [["  role", VIOLET], [": ", WHITE], ['"Developer"', GREEN], [",", WHITE]],
  [["};", WHITE]],
  [["build", BLUE], ["(me);", WHITE]],
];
const MARKUP: Token[][] = [
  [["<", GREY], ["main", PINK], [">", GREY]],
  [["  <", GREY], ["h1", PINK], [">", GREY], ["Hello!", WHITE], ["</", GREY], ["h1", PINK], [">", GREY]],
  [["</", GREY], ["main", PINK], [">", GREY]],
];

/** An editor window with real, readable code. */
function codeTexture(file: string, lines: Token[][], w: number, h: number) {
  return canvasTexture(w, h, (c) => {
    c.fillStyle = "#160e2b";
    c.fillRect(0, 0, w, h);
    c.fillStyle = "#2a1c4d";
    c.fillRect(0, 0, w, 84);
    ["#ff5f57", "#febc2e", "#28c840"].forEach((color, i) => {
      c.fillStyle = color;
      c.beginPath();
      c.arc(52 + i * 42, 42, 13, 0, Math.PI * 2);
      c.fill();
    });
    const mono = "ui-monospace, Menlo, Consolas, monospace";
    c.textBaseline = "middle";
    c.font = `600 38px ${mono}`;
    c.fillStyle = "#c9bcf0";
    c.fillText(file, 190, 44);
    c.font = `700 70px ${mono}`;
    const step = (h - 84) / (lines.length + 0.6);
    lines.forEach((line, i) => {
      let x = 48;
      for (const [text, color] of line) {
        c.fillStyle = color;
        c.fillText(text, x, 84 + step * (i + 0.8));
        x += c.measureText(text).width;
      }
    });
  });
}

function CodeBlock({ w, h, map }: { w: number; h: number; map: CanvasTexture }) {
  const frame = useMemo(() => rimMaterial({ color: "#3a2670", roughness: 0.35, clearcoat: 0.8, vertexColors: false }, { strength: 1 }), []);
  return (
    <group>
      <RoundedBox args={[w, h, 0.07]} radius={0.03} smoothness={4} material={frame} />
      <mesh position={[0, 0, 0.0365]}>
        <planeGeometry args={[w - 0.05, h - 0.05]} />
        {/* Lit by itself, like a screen, so the code stays readable. */}
        <meshBasicMaterial map={map} toneMapped={false} />
      </mesh>
    </group>
  );
}

// ---------------------------------------------------------------- Contact
/** Oval speech bubble. Its tail drops from the lower right and ends at the origin. */
const BUBBLE = { x: -0.26, y: 0.4, rx: 0.4, ry: 0.273 };
function bubbleShape() {
  const { x, y, rx, ry } = BUBBLE;
  const from = MathUtils.degToRad(-49), to = MathUtils.degToRad(-80);
  const s = new Shape();
  s.absellipse(x, y, rx, ry, from, to + Math.PI * 2, false, 0);
  s.lineTo(-0.035, 0.012);
  s.quadraticCurveTo(0.004, -0.018, 0.006, 0.03); // rounded tip
  s.closePath();
  return s;
}

function Bubble({ still }: PartProps) {
  const dots = useRef<(Group | null)[]>([]);
  const parts = useMemo(
    () => ({
      shape: new ExtrudeGeometry(bubbleShape(), { depth: 0.07, bevelEnabled: true, bevelSize: 0.028, bevelThickness: 0.03, bevelSegments: 6, curveSegments: 64 }),
      violet: rimMaterial({ color: "#8f62ff", roughness: 0.32, clearcoat: 0.9, vertexColors: false }, { strength: 0.8 }),
      white: rimMaterial({ color: "#ffffff", roughness: 0.3, clearcoat: 0.6, vertexColors: false }, { strength: 0 }),
    }),
    [],
  );
  useFrame(({ clock }) => {
    dots.current.forEach((d, i) => {
      if (!d) return;
      // One wave rolls through the dots, like someone typing. Squaring it lets each rest longer than it rises,
      // and it has no corners, so nothing stops dead.
      const wave = still ? 0 : (0.5 + 0.5 * Math.sin(clock.elapsedTime * 3.6 - i * 0.95)) ** 2;
      d.position.y = BUBBLE.y - 0.022 + wave * 0.062;
      d.scale.setScalar(0.94 + wave * 0.14);
    });
  });
  return (
    <group rotation={[0, 0.18, 0]}>
      <mesh geometry={parts.shape} material={parts.violet} />
      {[0, 1, 2].map((i) => (
        <group
          key={i}
          ref={(g) => {
            dots.current[i] = g;
          }}
          position={[BUBBLE.x + (i - 1) * 0.165, BUBBLE.y, 0.115]}
        >
          <mesh material={parts.white}>
            <sphereGeometry args={[0.052, 24, 18]} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

interface SectionPropsProps {
  section: SectionId | null;
  insets: Insets;
  /** With less free height than this, in px, there is no room for them. */
  minHeight: number;
  reducedMotion: boolean;
}

/** What floats beside him in each section. About has its own skill balls, and the medal hangs on the character. */
export function SectionProps({ section, insets, minHeight, reducedMotion: still }: SectionPropsProps) {
  const room = useThree((s) => s.size.height) - insets.top - insets.bottom >= minHeight;
  const code = useMemo(() => ({ script: codeTexture("me.js", SCRIPT, 1024, 640), markup: codeTexture("index.html", MARKUP, 1024, 500) }), []);
  const on = (s: SectionId) => ({ visible: room && section === s, still });
  return (
    <group>
      <Float {...on("journey")} at={[-1.13, 0.12, 0.15]}>
        <Compass still={still} />
      </Float>
      <Float {...on("awards")} at={[-1.1, 0.1, 0.1]}>
        <Trophy still={still} />
      </Float>
      <Float {...on("work")} at={[-1.23, 0.4, 0.05]}>
        <group rotation={[0, 0.3, 0]}>
          <CodeBlock w={0.92} h={0.575} map={code.script} />
        </group>
      </Float>
      <Float {...on("work")} at={[-1.13, -0.24, 0.25]} phase={2} delay={0.15}>
        <group rotation={[0, 0.3, 0]}>
          <CodeBlock w={0.76} h={0.371} map={code.markup} />
        </group>
      </Float>
      <Float {...on("contact")} at={[-0.88, 0.17, 0.2]}>
        <Bubble still={still} />
      </Float>
    </group>
  );
}

