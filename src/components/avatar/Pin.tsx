"use client";

import { useMemo } from "react";
import { BufferGeometry, CanvasTexture, Euler, ExtrudeGeometry, LatheGeometry, Quaternion, Shape, SRGBColorSpace, Vector2, Vector3, type Path } from "three";

/**
 * Round enamel pin, modelled from public/images/pin-logo.png. The outlines are in the logo's own pixels
 * at 7x (1120 px square), so they can be compared with the image directly.
 */
const CENTER = { x: 560, y: 557 };
const OUTER = 540;
const FACE = 466 / OUTER;

/** The calls canvas paths and three.js paths have in common. */
type Pen = Pick<Path2D, "moveTo" | "lineTo" | "bezierCurveTo">;

const OUTLINES: ((p: Pen) => void)[] = [
  (p) => {
    p.moveTo(637, 147);
    p.lineTo(672, 220);
    p.bezierCurveTo(610, 222, 555, 235, 510, 255);
    p.bezierCurveTo(535, 272, 546, 302, 533, 331);
    p.lineTo(680, 273);
    p.lineTo(695, 312);
    p.bezierCurveTo(699, 330, 693, 341, 680, 347);
    p.lineTo(555, 400);
    p.lineTo(703, 815);
    p.bezierCurveTo(760, 790, 815, 755, 860, 718);
    p.lineTo(883, 800);
    p.bezierCurveTo(790, 860, 680, 925, 545, 925);
    p.bezierCurveTo(340, 925, 203, 740, 203, 535);
    p.bezierCurveTo(203, 330, 400, 165, 637, 147);
  },
  (p) => {
    p.moveTo(325, 415);
    p.bezierCurveTo(350, 365, 390, 315, 435, 292);
    p.bezierCurveTo(432, 320, 448, 348, 475, 353);
    p.lineTo(325, 415);
  },
  (p) => {
    p.moveTo(302, 498);
    p.lineTo(490, 425);
    p.lineTo(635, 838);
    p.bezierCurveTo(610, 845, 590, 848, 565, 848);
    p.bezierCurveTo(410, 840, 290, 690, 302, 498);
  },
];

/** Height of the gently domed face at a point, in pin radii. */
const dome = (x: number, y: number) => 0.13 - 0.09 * (x * x + y * y);

/** Draws in logo pixels on a three.js path centred on the pin, with y up. */
function inPinSpace(path: Path): Pen {
  const x = (v: number) => (v - CENTER.x) / OUTER;
  const y = (v: number) => (CENTER.y - v) / OUTER;
  return {
    moveTo: (a, b) => void path.moveTo(x(a), y(b)),
    lineTo: (a, b) => void path.lineTo(x(a), y(b)),
    bezierCurveTo: (a, b, c, d, e, f) => void path.bezierCurveTo(x(a), y(b), x(c), y(d), x(e), y(f)),
  };
}

function letters(): BufferGeometry {
  const [outline, ...holes] = OUTLINES.map((draw) => {
    const s = new Shape();
    draw(inPinSpace(s));
    return s;
  });
  outline!.holes.push(...holes);
  const g = new ExtrudeGeometry(outline, { depth: 0.05, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.012, bevelOffset: -0.008, bevelSegments: 3, curveSegments: 20 });
  const p = g.attributes.position!;
  for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) + dome(p.getX(i), p.getY(i)));
  g.computeVertexNormals();
  return g;
}

/** Spun profile of the face, with the logo laid flat across it. */
function face(): BufferGeometry {
  const g = new LatheGeometry(Array.from({ length: 13 }, (_, i) => new Vector2((FACE * (12 - i)) / 12, dome((FACE * (12 - i)) / 12, 0))), 64);
  g.rotateX(Math.PI / 2);
  const p = g.attributes.position!;
  const uv = g.attributes.uv!;
  for (let i = 0; i < p.count; i++) uv.setXY(i, 0.5 + p.getX(i) / 2, 0.5 + p.getY(i) / 2);
  return g;
}

/** Everything flat on the face: dark enamel, the sheen at the upper left, and the blue glow around the letters. */
function enamel(): CanvasTexture {
  const c = document.createElement("canvas");
  c.width = c.height = 512;
  const g = c.getContext("2d")!;
  g.scale(512 / (OUTER * 2), 512 / (OUTER * 2));
  g.translate(OUTER - CENTER.x, OUTER - CENTER.y);
  const dark = g.createRadialGradient(600, 560, 250, CENTER.x, CENTER.y, 466);
  dark.addColorStop(0, "#3d4746");
  dark.addColorStop(0.65, "#323b3a");
  dark.addColorStop(1, "#060a0a");
  g.fillStyle = dark;
  g.fillRect(0, 0, 1120, 1120);
  const sheen = g.createLinearGradient(330, 150, 480, 500);
  sheen.addColorStop(0, "rgb(215 218 215 / 0.8)");
  sheen.addColorStop(1, "rgb(120 128 150 / 0)");
  g.fillStyle = sheen;
  g.beginPath();
  g.ellipse(410, 310, 310, 150, -0.72, 0, Math.PI * 2);
  g.fill();
  const mark = new Path2D();
  for (const draw of OUTLINES) draw(mark);
  g.shadowColor = "#3a48c8";
  g.shadowBlur = 26; // in canvas pixels
  g.fillStyle = "#4450c4";
  for (let i = 0; i < 3; i++) g.fill(mark, "evenodd");
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/** On the sweater over his heart: a surface point and the direction the cloth faces there. */
const AT = new Vector3(0.29, -1.1, 0.306);
const FACING = new Quaternion().setFromUnitVectors(new Vector3(0, 0, 1), new Vector3(0.01, 0.33, 0.94).normalize());
const RADIUS = 0.115;

/** On tall screens the text covers his chest, so the pin moves up beside the collar. */
const HIGH = {
  at: new Vector3(0.375, -0.93, 0.22),
  facing: new Quaternion().setFromEuler(new Euler(-0.55, 0.16, 0)),
  radius: 0.1,
};

export function Pin({ high = false }: { high?: boolean }) {
  const parts = useMemo(() => ({ letters: letters(), face: face(), enamel: enamel() }), []);
  return (
    <group position={high ? HIGH.at : AT} quaternion={high ? HIGH.facing : FACING} scale={high ? HIGH.radius : RADIUS}>
      <mesh geometry={parts.face}>
        <meshPhysicalMaterial map={parts.enamel} roughness={0.35} clearcoat={1} clearcoatRoughness={0.12} />
      </mesh>
      <mesh geometry={parts.letters}>
        <meshStandardMaterial color="#ffffff" emissive="#ffffff" emissiveIntensity={0.35} roughness={0.35} />
      </mesh>
      {/* Rim, and the lavender edge light around it. */}
      <mesh position={[0, 0, 0.05]}>
        <torusGeometry args={[0.925, 0.078, 20, 72]} />
        <meshPhysicalMaterial color="#4c5ac0" emissive="#3a46c0" emissiveIntensity={0.35} roughness={0.25} metalness={0.3} clearcoat={1} />
      </mesh>
      <mesh position={[0, 0, 0.02]}>
        <torusGeometry args={[0.985, 0.045, 16, 72]} />
        <meshStandardMaterial color="#a9a6e0" emissive="#8f8ae0" emissiveIntensity={0.4} roughness={0.3} />
      </mesh>
    </group>
  );
}
