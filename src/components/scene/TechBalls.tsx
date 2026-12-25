"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import { CanvasTexture, MathUtils, SRGBColorSpace, SphereGeometry, type Group } from "three";
import type { Skill } from "@/config/portfolio";
import { asset } from "@/lib/asset";

/** Artwork in public/skills; `color` is the disc colour of the same file. */
const BALLS: { skill: Skill; art: string; color: string }[] = [
  { skill: "HTML", art: asset("/skills/html.svg"), color: "#f06529" },
  { skill: "Python", art: asset("/skills/python.svg"), color: "#306998" },
  { skill: "JavaScript", art: asset("/skills/javascript.svg"), color: "#f0db4f" },
  { skill: "GSAP", art: asset("/skills/gsap.svg"), color: "#0ae448" },
  { skill: "CSS", art: asset("/skills/css.svg"), color: "#2965f1" },
  { skill: "Java", art: asset("/skills/java.svg"), color: "#ed1800" },
];

/** A plain ball in the right colour, until the artwork has loaded. */
function ballTexture({ art, color }: (typeof BALLS)[number]) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 512;
  const c = canvas.getContext("2d")!;
  c.fillStyle = color;
  c.fillRect(0, 0, 512, 512);
  const t = new CanvasTexture(canvas);
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 8;
  const img = new Image();
  img.onload = () => {
    c.drawImage(img, 0, 0, 512, 512);
    t.needsUpdate = true;
  };
  img.src = art;
  return t;
}

/** Projects the artwork straight onto the front, so the ball looks like the flat disc it came from. */
function ballGeometry() {
  const g = new SphereGeometry(0.15, 40, 28);
  const n = g.attributes.normal!;
  const uv = g.attributes.uv!;
  for (let i = 0; i < n.count; i++) uv.setXY(i, 0.5 + n.getX(i) * 0.49, 0.5 + n.getY(i) * 0.49);
  return g;
}

interface TechBallsProps {
  visible: boolean;
  active: Skill;
  onPick: (s: Skill) => void;
  reducedMotion: boolean;
}

/** Skills orbit his head while the About section is open. The picked one grows. */
export function TechBalls({ visible, active, onPick, reducedMotion }: TechBallsProps) {
  const balls = useRef<(Group | null)[]>([]);
  const maps = useMemo(() => BALLS.map(ballTexture), []);
  const geometry = useMemo(() => ballGeometry(), []);
  const angle = useRef(0.35);

  useFrame(({ camera }, rawDt) => {
    const dt = Math.min(rawDt, 0.05);
    if (!reducedMotion) angle.current += dt * 0.3;
    balls.current.forEach((b, i) => {
      if (!b) return;
      const a = angle.current + (i / BALLS.length) * Math.PI * 2;
      const size = visible ? (BALLS[i]!.skill === active ? 1.35 : 1) : 0.0001;
      const next = reducedMotion ? size : MathUtils.damp(b.scale.x, size, 6, dt);
      b.scale.setScalar(next);
      b.position.set(Math.cos(a) * 1.02, 0.1 + Math.sin(a + 0.6) * 0.2, Math.sin(a) * 1.02);
      b.lookAt(camera.position); // keeps the label centred, even out at the sides
    });
  });

  return (
    // Always drawn, only shrunk to nothing: showing them for the first time would stall the camera move.
    <group>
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
          <mesh geometry={geometry}>
            <meshPhysicalMaterial map={maps[i]} roughness={0.28} clearcoat={0.8} />
          </mesh>
        </group>
      ))}
    </group>
  );
}
