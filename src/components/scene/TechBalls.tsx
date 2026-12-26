"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef, useState } from "react";
import { CanvasTexture, Vector3, MathUtils, SRGBColorSpace, SphereGeometry, type Group } from "three";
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

const RADIUS = 0.15;
/** Scratch vector for the hover test. */
const AT = new Vector3();

/** Projects the artwork straight onto the front, so the ball looks like the flat disc it came from. */
function ballGeometry() {
  const g = new SphereGeometry(RADIUS, 40, 28);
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

/** Skills orbit his head while the About section is open, each bobbing in its own time. The picked one grows; the one under the pointer swells and the ring slows for it. */
export function TechBalls({ visible, active, onPick, reducedMotion }: TechBallsProps) {
  const balls = useRef<(Group | null)[]>([]);
  const maps = useMemo(() => BALLS.map(ballTexture), []);
  const geometry = useMemo(() => ballGeometry(), []);
  const motion = useRef({ angle: 0.35, speed: 0.3 });
  const [over, setOver] = useState<Skill | null>(null);
  const hovered = visible ? over : null;

  /** Lets the glowing pointer react, as it does over buttons. */
  const hover = (canvas: EventTarget | null, skill: Skill | null) => {
    setOver(skill);
    if (canvas instanceof HTMLCanvasElement) canvas.toggleAttribute("data-hot", skill !== null && visible);
  };

  useFrame(({ camera, clock, gl, pointer, raycaster }, rawDt) => {
    const dt = Math.min(rawDt, 0.05);
    const m = motion.current;
    m.speed = MathUtils.damp(m.speed, hovered ? 0.07 : 0.3, 4, dt);
    if (!reducedMotion) m.angle += dt * m.speed;
    const t = reducedMotion ? 0 : clock.elapsedTime;
    // Pointer events only fire when the mouse moves, but the balls also drift away from a still one.
    const held = hovered && balls.current[BALLS.findIndex((b) => b.skill === hovered)];
    if (held) {
      raycaster.setFromCamera(pointer, camera);
      if (raycaster.ray.distanceToPoint(held.getWorldPosition(AT)) > RADIUS * held.scale.x * 1.05) hover(gl.domElement, null);
    }
    balls.current.forEach((b, i) => {
      if (!b) return;
      const a = m.angle + (i / BALLS.length) * Math.PI * 2;
      const size = visible ? (BALLS[i]!.skill === active ? 1.35 : 1) * (BALLS[i]!.skill === hovered ? 1.16 : 1) : 0.0001;
      const next = reducedMotion ? size : MathUtils.damp(b.scale.x, size, 7, dt);
      b.scale.setScalar(next);
      b.position.set(Math.cos(a) * 1.02, 0.1 + Math.sin(a + 0.6) * 0.2 + Math.sin(t * 1.3 + i * 2.1) * 0.045, Math.sin(a) * 1.02);
      b.lookAt(camera.position); // keeps the label centred, even out at the sides
      b.rotateZ(Math.sin(t * 0.9 + i * 1.7) * 0.09);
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
          onPointerOver={(e) => {
            e.stopPropagation();
            if (e.pointerType === "mouse") hover(e.nativeEvent.target, b.skill);
          }}
          onPointerOut={(e) => hover(e.nativeEvent.target, null)}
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
