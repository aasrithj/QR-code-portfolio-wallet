import { BufferAttribute, type BufferGeometry, type Mesh } from "three";

/** Around the mouth, in head space. Must match SMILE in scripts/build-character.mjs. */
const MOUTH = { x: 0.01, corner: 0.235, cornerY: -0.225, lip: -0.415 };

const bell = (d: number, width: number) => Math.exp(-((d / width) ** 2));

/** How far a point near the mouth travels when the smile is at its widest. */
function grin(x: number, y: number, z: number): [number, number, number] {
  if (z < 0.1) return [0, 0, 0];
  const u = x - MOUTH.x;
  const side = Math.sign(u);
  const a = Math.abs(u);
  // The corners pull out and up, the cheeks above them lift and fill, and the lower lip drops.
  const corner = bell(a - MOUTH.corner, 0.12) * bell(y - MOUTH.cornerY, 0.12);
  const cheek = bell(a - 0.29, 0.1) * bell(y + 0.13, 0.09);
  const lip = bell(u, 0.19) * bell(y - MOUTH.lip, 0.075);
  const dx = side * (0.026 * corner + 0.006 * cheek);
  return [dx, 0.034 * corner + 0.016 * cheek - 0.02 * lip, 0.014 * cheek - (x / 0.55) * dx];
}

/** Adds the wider smile as a morph target. The face and teeth share it, so lips and teeth stay together. */
export function withGrin(mesh: Mesh): BufferGeometry {
  const g = mesh.geometry.clone();
  const scale = mesh.scale.x; // undoes the model's quantisation
  const from = g.attributes.position!;
  const moves = new Float32Array(from.count * 3);
  const before = new Float32Array(from.count * 3);
  const after = new Float32Array(from.count * 3);
  for (let i = 0; i < from.count; i++) {
    const p = [from.getX(i), from.getY(i), from.getZ(i)] as const;
    const d = grin(p[0] * scale, p[1] * scale, p[2] * scale);
    for (let k = 0; k < 3; k++) {
      moves[i * 3 + k] = d[k]! / scale;
      before[i * 3 + k] = p[k]!;
      after[i * 3 + k] = p[k]! + d[k]! / scale;
    }
  }
  const normals = (points: Float32Array) => {
    const copy = g.clone();
    copy.morphAttributes = {};
    copy.setAttribute("position", new BufferAttribute(points, 3));
    copy.computeVertexNormals();
    return copy.attributes.normal!.array;
  };
  const [n0, n1] = [normals(before), normals(after)];
  g.morphAttributes = {
    position: [new BufferAttribute(moves, 3)],
    normal: [new BufferAttribute(Float32Array.from(n1, (v, i) => v - n0[i]!), 3)],
  };
  g.morphTargetsRelative = true;
  return g;
}
