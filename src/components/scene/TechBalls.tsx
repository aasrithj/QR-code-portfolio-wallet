"use client";

 

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import { CanvasTexture, MathUtils, SRGBColorSpace, type Group } from "three";
import type { Skill } from "@/config/portfolio";

const BALLS: { skill: Skill; label: string; bg: string; fg: string }[] = [
  { skill: "HTML", label: "HTML", bg: "#f0592b", fg: "#ffffff" },
  { skill: "Python", label: "Py", bg: "#f4eef6", fg: "#2f6da3" },
  { skill: "JavaScript", label: "JS", bg: "#f7df1e", fg: "#120d1a" },
  { skill: "GSAP", label: "GSAP", bg: "#0ae448", fg: "#120d1a" },
  { skill: "CSS", label: "CSS", bg: "#2f74e8", fg: "#ffffff" },
  { skill: "Java", label: "Java", bg: "#f4eef6", fg: "#c3392b" },
];

function ballTexture({ label, bg, fg }: (typeof BALLS)[number]) {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 256;
  const c = canvas.getContext("2d")!;
  c.fillStyle = bg;
  c.fillRect(0, 0, 512, 256);
  c.fillStyle = fg;
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.font = `800 ${label.length > 3 ? 46 : 60}px -apple-system, "Helvetica Neue", Arial, sans-serif`;
  for (const x of [128, 384]) c.fillText(label, x, 128);
  const t = new CanvasTexture(canvas);
  t.colorSpace = SRGBColorSpace;
  return t;
}

interface TechBallsProps {
  visible: boolean;
  active: Skill;
  onPick: (s: Skill) => void;
  reducedMotion: boolean;
}

/** Skills orbit his head while the About section is open. The picked one grows. */
export function TechBalls({ visible, active, onPick, reducedMotion }: TechBallsProps) {
  const group = useRef<Group>(null);
  const balls = useRef<(Group | null)[]>([]);
  const maps = useMemo(() => BALLS.map(ballTexture), []);
  const angle = useRef(0.35);

  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 0.05);
    if (!reducedMotion) angle.current += dt * 0.3;
    let shown = 0;
    balls.current.forEach((b, i) => {
      if (!b) return;
      const a = angle.current + (i / BALLS.length) * Math.PI * 2;
      const size = visible ? (BALLS[i]!.skill === active ? 1.35 : 1) : 0.0001;
      const next = reducedMotion ? size : MathUtils.damp(b.scale.x, size, 6, dt);
      b.scale.setScalar(next);
      b.position.set(Math.cos(a) * 1.02, 0.1 + Math.sin(a + 0.6) * 0.2, Math.sin(a) * 1.02);
      shown = Math.max(shown, next);
    });
    if (group.current) group.current.visible = shown > 0.01;
  });

  return (
    <group ref={group}>
      {BALLS.map((b, i) => (
        <group
          key={b.skill}
          ref={(g) => {
            balls.current[i] = g;
          }}
          scale={0.0001}
          onClick={(e) => {
            e.stopPropagation();
            onPick(b.skill);
          }}
        >
          <mesh rotation={[0, -Math.PI, 0]}>
            <sphereGeometry args={[0.15, 32, 24]} />
            <meshPhysicalMaterial map={maps[i]} roughness={0.28} clearcoat={0.8} />
          </mesh>
        </group>
      ))}
    </group>
  );
}
