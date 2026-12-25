#!/usr/bin/env node
/**
 * Sculpts the 3D character and writes public/models/character.glb.
 *
 *   node scripts/build-character.mjs
 *
 * Each part is a signed distance function (negative inside). Parts are blended with smooth unions, as in
 * digital clay, then meshed with surface nets. Normals come from the exact function and ambient occlusion is
 * baked into vertex colours, so a small mesh still shades like a render.
 *
 * Units: the head is about 1.2 tall and centred on the origin. +z faces the viewer.
 */
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

const { abs, min, max, hypot, sin, cos } = Math;
const clamp = (v, a, b) => max(a, min(b, v));
const mix = (a, b, t) => a + (b - a) * t;
const step = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const join = (a, b, k) => { const h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * k * 0.25; };
const both = (a, b, k) => -join(-a, -b, k);
const cut = (a, b, k) => both(a, -b, k);

/** Soft raised ridge, for adding to a distance without creasing it. */
const bump = (v, w) => Math.exp(-(v * v) / (w * w));

const box3 = (x, y, z, bx, by, bz, r) => {
  const qx = abs(x) - bx + r, qy = abs(y) - by + r, qz = abs(z) - bz + r;
  return hypot(max(qx, 0), max(qy, 0), max(qz, 0)) + min(max(qx, qy, qz), 0) - r;
};
const box2 = (x, y, bx, by, r) => {
  const qx = abs(x) - bx + r, qy = abs(y) - by + r;
  return hypot(max(qx, 0), max(qy, 0)) + min(max(qx, qy), 0) - r;
};
const egg = (x, y, z, rx, ry, rz) => {
  const k0 = hypot(x / rx, y / ry, z / rz), k1 = hypot(x / (rx * rx), y / (ry * ry), z / (rz * rz));
  return k1 < 1e-6 ? -min(rx, ry, rz) : (k0 * (k0 - 1)) / k1;
};
/** Capsule from a to b whose radius goes from r0 to r1. */
const cone = (x, y, z, a, b, r0, r1) => {
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2];
  const t = clamp(((x - a[0]) * dx + (y - a[1]) * dy + (z - a[2]) * dz) / (dx * dx + dy * dy + dz * dz), 0, 1);
  return hypot(x - a[0] - dx * t, y - a[1] - dy * t, z - a[2] - dz * t) - mix(r0, r1, t);
};

// ---------------------------------------------------------------- head
const EYE = { x: 0.212, y: 0.075, z: 0.35, r: 0.144 };

const skull = (x, y, z) => {
  const w = 1 - 0.1 * step(0, -0.6, y) - 0.03 * step(0.2, 0.6, y);
  let d = box3(x / w, y, z, 0.53, 0.61, 0.47, 0.41);
  d = join(d, hypot(hypot(x, 0.1) - 0.2, y + 0.16, z - 0.2) - 0.215, 0.22); // cheeks: big and soft, so no edge shows
  return join(d, egg(x, y + 0.49, z - 0.3, 0.2, 0.1, 0.15), 0.22); // chin
};

/** If this moves, move the line between the teeth in rim.ts too. The smile: a gently curved top edge over a full, round lower lip, with soft corners that turn up. */
const SMILE = { x: 0.01, top: -0.283, depth: 0.14, half: 0.235, lift: 0.95, tilt: 0.05 };
/** Height above the top edge of the smile. */
const overSmile = (x, y) => { const u = x - SMILE.x; return y - SMILE.top - SMILE.lift * u * u - SMILE.tilt * u; };
/** Outline of the smile in the xy plane. */
const mouth2 = (x, y) => {
  const v = overSmile(x, y);
  return both(v, egg(x - SMILE.x, v, 0, SMILE.half, SMILE.depth, 1), 0.06);
};

/** Ear space: u outwards, v up, w towards the viewer; q runs from 0 at the middle to 1 at the outline. */
const earSpace = (x, y, z) => {
  const px = abs(x) - 0.6, pz = z + 0.03, c = cos(0.5), n = sin(0.5);
  const u = px * c + pz * n, v = y, w = -px * n + pz * c;
  const rx = 0.155 * (1 - 0.24 * step(0.02, -0.19, v)); // narrows to the lobe
  return { u, v, w, rx, q: hypot(u / rx, v / 0.195) };
};
const ear = (x, y, z) => {
  const { u, v, w, rx, q } = earSpace(x, y, z);
  let d = egg(u, v, w, rx, 0.195, 0.062);
  const front = step(-0.01, 0.02, w), upper = step(-0.17, -0.07, v);
  d -= 0.02 * bump(q - 0.84, 0.15) * front * upper; // rolled outer rim
  d -= 0.011 * bump(q - 0.46, 0.13) * front * upper * step(-0.02, 0.04, u); // inner ridge
  d += 0.05 * Math.exp(-(((u + 0.035) / 0.055) ** 2) - ((v + 0.005) / 0.075) ** 2) * front; // bowl
  return join(d, egg(u + 0.098, v + 0.012, w - 0.045, 0.026, 0.036, 0.024), 0.035); // flap in front of the bowl
};

const face = (x, y, z) => join(faceOnly(x, y, z), ear(x, y, z), 0.05);
const faceOnly = (x, y, z) => {
  let d = skull(x, y, z);
  d = join(d, egg(x, y + 0.085, z - 0.52, 0.09, 0.08, 0.105), 0.055); // nose
  d = join(d, cone(x, y, z, [0, 0.18, 0.42], [0, -0.03, 0.49], 0.045, 0.05), 0.1); // bridge
  const ex = abs(x) - EYE.x;
  d = join(d, cone(abs(x), y, z, [0.1, 0.235, 0.4], [0.31, 0.24, 0.33], 0.07, 0.06), 0.09); // brow bone
  const rho = hypot(ex, y - EYE.y);
  if (z > 0.2) d -= 0.01 * bump(rho - EYE.r - 0.014, 0.03) * step(0.02, -0.08, y - EYE.y); // lower lids
  // Open the socket towards the viewer, or the skin covers the edge of the eyeball.
  d = cut(d, cone(abs(x), y, z, [EYE.x, EYE.y, EYE.z], [EYE.x, EYE.y, EYE.z + 0.3], EYE.r - 0.004, EYE.r - 0.004), 0.04);
  if (z > 0.1) {
    const m = mouth2(x, y);
    d -= 0.013 * bump(m - 0.026, 0.03); // lips
    d = cut(d, both(m, -skull(x, y, z) - 0.09, 0.02), 0.035);
  }
  return d;
};

const teeth = (x, y, z) => {
  if (z < 0) return 1;
  const s = skull(x, y, z);
  // One smooth surface: teethMaterial in rim.ts draws the line between the rows, sharper than this mesh could.
  return both(both(s + 0.022, -s - 0.1, 0.02), mouth2(x, y) - 0.02, 0.02);
};

const brows = (x, y, z) => {
  if (z < 0) return 1;
  const s = abs(x), u = s - 0.215, tilt = x > 0 ? 0.03 : -0.05; // one brow slightly raised
  const v = y - 0.3 - (x > 0 ? 0.016 : 0) - u * tilt + u * u * 0.9;
  return both(abs(skull(x, y, z) - 0.028) - 0.027, box2(u, v, 0.145, 0.025 - u * 0.04, 0.016), 0.016);
};

// ---------------------------------------------------------------- hair
const wobble = (n) => { const v = sin(n * 127.1 + 11.7) * 43758.5453; return (v - Math.floor(v)) * 2 - 1; };
/** Tousled locks: [root, bend, tip, radius]. Volume on top, fringe swept over the forehead. */
const LOCKS = [];
[
  // count, half width, root y, root z, rise, forward, tip drop, radius
  [7, 0.44, 0.54, 0.24, 0.12, 0.25, -0.1, 0.14],
  [7, 0.42, 0.58, 0.14, 0.24, 0.26, 0.15, 0.15],
  [6, 0.4, 0.6, -0.02, 0.28, 0.12, 0.27, 0.16],
  [6, 0.38, 0.56, -0.19, 0.22, -0.02, 0.2, 0.16],
  [5, 0.36, 0.46, -0.33, 0.14, -0.1, 0.05, 0.17],
].forEach(([n, half, y, z, rise, fwd, drop, r], row) => {
  for (let i = 0; i < n; i++) {
    const t = (i / (n - 1)) * 2 - 1, a = wobble(row * 13 + i), b = wobble(row * 29 + i * 5 + 3);
    const side = 1 - 0.45 * t * t, x = t * half, ry = y * (1 - 0.16 * t * t);
    LOCKS.push([
      [x, ry, z * side],
      [x * 1.1 + 0.03 + a * 0.04, ry + rise * side + b * 0.035, (z + fwd * 0.7) * side],
      [x * 1.05 - 0.07 - 0.07 * t + a * 0.05, ry + drop + b * 0.06, (z + fwd) * side + (row ? 0.05 : 0.02)],
      r * (1 + a * 0.14),
    ]);
  }
});

const hair = (x, y, z) => {
  const s = skull(x, y, z);
  // Hairline: high on the forehead, down the sideburns, low at the back.
  const front = step(0.02, 0.3, z), line = mix(mix(-0.35, -0.02, step(-0.35, 0.0, z)), 0.42, front);
  let d = both(s - 0.045, line - y, 0.06);
  d = max(d, -s - 0.08);
  for (const [a, b, c, r] of LOCKS) {
    if (hypot(x - b[0], y - b[1], z - b[2]) > 0.62) continue;
    d = join(d, min(cone(x, y, z, a, b, r, r * 0.92), cone(x, y, z, b, c, r * 0.92, r * 0.5)), 0.06);
  }
  return d;
};

// ---------------------------------------------------------------- body
/** The column of the neck: slimmest in the middle, flaring towards the jaw and the shoulders, leaning forward. */
const throat = (x, y, z) => {
  const r = 0.198 + 0.03 * step(-0.62, -0.42, y) + 0.045 * step(-0.68, -0.95, y);
  return (hypot(x / 1.06, z + 0.085 - 0.05 * step(-0.95, -0.45, y)) - r) * 0.9;
};
const neck = (x, y, z) => {
  const s = abs(x);
  const base = throat(x, y, z);
  let d = join(base, cone(s, y, z, [0.185, -0.46, 0], [0.05, -0.9, 0.1], 0.035, 0.034), 0.06); // muscle from ear to collarbone
  d += 0.008 * Math.exp(-((x / 0.05) ** 2) - ((y + 0.74) / 0.05) ** 2) * step(0, 0.1, z); // hollow of the throat
  return mix(base, d, step(-0.84, -0.7, y)); // plain and round where it meets the sweater, for an even neckline
};
/** The space scooped out of the sweater around the neck. */
const opening = (x, y, z) => cone(x, y, z, [0, -0.72, -0.03], [0, -0.3, 0.12], 0.264, 0.32);
const sweater = (x, y, z) => {
  const s = abs(x);
  let d = box3(x, y + 1.83, z + 0.06, 0.66, 0.95, 0.4, 0.38);
  d = join(d, cone(s, y, z, [0, -0.96, -0.08], [0.68, -1.13, -0.08], 0.27, 0.3), 0.16); // shoulders
  d = join(d, cone(s, y, z, [0.1, -0.86, -0.13], [0.5, -1.02, -0.11], 0.17, 0.2), 0.12); // slope up to the neck
  d = join(d, cone(s, y, z, [0.76, -1.17, -0.08], [1.17, -2.45, 0.06], 0.3, 0.27), 0.07); // arms
  return cut(d, opening(x, y, z), 0.07); // loose, round neckline
};

/** Ribbon of the medal (Awards section): a thin band lying on the sweater, from over the shoulders to a V on the chest. */
const ribbon = (x, y, z) => {
  const s = abs(x), a = [0.385, -0.66], b = [0.012, -1.13], dx = b[0] - a[0], dy = b[1] - a[1];
  const across = ((s - a[0]) * dy - (y - a[1]) * dx) / hypot(dx, dy);
  return max(both(abs(sweater(x, y, z) - 0.008) - 0.012, abs(across) - 0.036, 0.012), -1.13 - y, -0.32 - z);
};

/**
 * What shades the head. The neck and sweater are left out, so no dark patch forms around the neck. So are the brows:
 * they move, and a shadow baked under them stays behind like a second pair.
 */
const headParts = (x, y, z) => min(face(x, y, z), hair(x, y, z), teeth(x, y, z));
const nothing = () => 1;

// ---------------------------------------------------------------- meshing (surface nets)
function mesh(sdf, lo, hi, cell, shadedBy = headParts, retouch = (ao) => ao, rimless = () => 0) {
  const n = lo.map((v, i) => Math.ceil((hi[i] - v) / cell) + 1);
  const at = (i, j, k) => i + n[0] * (j + n[1] * k);
  const f = new Float32Array(n[0] * n[1] * n[2]);
  for (let k = 0; k < n[2]; k++) for (let j = 0; j < n[1]; j++) for (let i = 0; i < n[0]; i++) f[at(i, j, k)] = sdf(lo[0] + i * cell, lo[1] + j * cell, lo[2] + k * cell);
  const id = new Int32Array(f.length).fill(-1);
  const pos = [], tri = [];
  const grad = (x, y, z, e = 0.002) => {
    const g = [sdf(x + e, y, z) - sdf(x - e, y, z), sdf(x, y + e, z) - sdf(x, y - e, z), sdf(x, y, z + e) - sdf(x, y, z - e)];
    const l = hypot(...g) || 1;
    return [g[0] / l, g[1] / l, g[2] / l, l / (2 * e)];
  };
  const edges = [];
  for (let a = 0; a < 8; a++) for (const b of [1, 2, 4]) if (!(a & b)) edges.push([a, a | b]);
  for (let k = 0; k < n[2] - 1; k++) for (let j = 0; j < n[1] - 1; j++) for (let i = 0; i < n[0] - 1; i++) {
    const v = [];
    let inside = 0;
    for (let c = 0; c < 8; c++) { v[c] = f[at(i + (c & 1), j + ((c >> 1) & 1), k + (c >> 2))]; if (v[c] < 0) inside++; }
    if (inside === 0 || inside === 8) continue;
    const p = [0, 0, 0];
    let count = 0;
    for (const [a, b] of edges) if (v[a] < 0 !== v[b] < 0) {
      const t = v[a] / (v[a] - v[b]);
      for (let d = 0; d < 3; d++) p[d] += ((a >> d) & 1) + t * (((b >> d) & 1) - ((a >> d) & 1));
      count++;
    }
    let q = [i, j, k].map((c, d) => lo[d] + (c + p[d] / count) * cell);
    for (let it = 0; it < 2; it++) { // pull onto the true surface
      const g = grad(...q), s = clamp(sdf(...q) / max(g[3], 0.5), -cell / 2, cell / 2);
      q = q.map((c, d) => c - g[d] * s);
    }
    id[at(i, j, k)] = pos.length / 3;
    pos.push(...q);
  }
  for (let k = 1; k < n[2] - 1; k++) for (let j = 1; j < n[1] - 1; j++) for (let i = 1; i < n[0] - 1; i++) {
    const a = f[at(i, j, k)] < 0;
    const faces = [[f[at(i + 1, j, k)] < 0, [0, 1, 0], [0, 0, 1]], [f[at(i, j + 1, k)] < 0, [0, 0, 1], [1, 0, 0]], [f[at(i, j, k + 1)] < 0, [1, 0, 0], [0, 1, 0]]];
    for (const [b, u, w] of faces) if (a !== b) {
      const q = [[0, 0], [1, 0], [1, 1], [0, 1]].map(([s, t]) => id[at(i - s * u[0] - t * w[0], j - s * u[1] - t * w[1], k - s * u[2] - t * w[2])]);
      if (q.includes(-1)) continue;
      if (a) tri.push(q[0], q[1], q[2], q[0], q[2], q[3]); else tri.push(q[0], q[2], q[1], q[0], q[3], q[2]);
    }
  }
  const nor = [], ao = [], rim = [];
  for (let i = 0; i < pos.length; i += 3) {
    const [x, y, z] = pos.slice(i, i + 3), g = grad(x, y, z, 0.004);
    nor.push(g[0], g[1], g[2]);
    let occ = 0, w = 1;
    for (const h of [0.02, 0.05, 0.1, 0.18, 0.3]) { occ += w * max(0, h - shadedBy(x + g[0] * h, y + g[1] * h, z + g[2] * h)) / h; w *= 0.8; }
    rim.push(1 - rimless(x, y, z));
    ao.push(retouch(clamp(1 - occ * 0.33, 0.14, 1), x, y, z));
  }
  return { pos, nor, ao, rim, tri };
}
const merge = (a, b) => ({
  pos: [...a.pos, ...b.pos], nor: [...a.nor, ...b.nor], ao: [...a.ao, ...b.ao], rim: [...a.rim, ...b.rim],
  tri: [...a.tri, ...b.tri.map((i) => i + a.pos.length / 3)],
});

/** Lifts the baked shadow off the lower face. Ears use it too, so no seam shows where they meet the cheek. The inside of the mouth stays dark. */
const clearMouth = (ao, x, y, z) => {
  const near = step(0.56, 0.48, abs(x)) * step(0.06, -0.02, y) * step(0.1, 0.25, z) * step(-0.045, -0.015, skull(x, y, z));
  return mix(ao, 1, near);
};

/** Inside of the ear: only a hint of shadow, and no coloured edge light, which looked like blood in the folds. Fades out at the head. */
const inEar = (x, y, z) => { const e = earSpace(x, y, z); return step(1, 0.82, e.q) * step(-0.02, 0.01, e.w) * step(0.004, 0.035, skull(x, y, z)); };
/** Inside of the neckline: shaded fabric that the coloured edge light doesn't reach. */
const inCollar = (x, y, z) => step(0.025, 0.002, opening(x, y, z));
/** Drops triangles that only repeat the side of the head; two surfaces in one place flicker. */
const trimHead = (m) => {
  const keep = (i) => ear(...m.pos.slice(i * 3, i * 3 + 3)) < 0.05;
  const tri = [];
  for (let i = 0; i < m.tri.length; i += 3) { const t = m.tri.slice(i, i + 3); if (t.some(keep)) tri.push(...t); }
  const used = [...new Set(tri)], at = new Map(used.map((v, i) => [v, i]));
  return { pos: used.flatMap((v) => m.pos.slice(v * 3, v * 3 + 3)), nor: used.flatMap((v) => m.nor.slice(v * 3, v * 3 + 3)), ao: used.map((v) => m.ao[v]), rim: used.map((v) => m.rim[v]), tri: tri.map((v) => at.get(v)) };
};
const earBox = (side) => mesh(face, side > 0 ? [0.44, -0.27, -0.26] : [-0.84, -0.27, -0.26], side > 0 ? [0.84, 0.27, 0.24] : [-0.44, 0.27, 0.24], 0.0105, headParts, (ao, x, y, z) => mix(clearMouth(ao, x, y, z), 1, 0.6 * inEar(x, y, z)), inEar);

// ---------------------------------------------------------------- GLB
const parts = {
  face: mesh(faceOnly, [-0.85, -0.75, -0.6], [0.85, 0.75, 0.75], 0.017, headParts, clearMouth),
  ears: merge(trimHead(earBox(-1)), trimHead(earBox(1))),
  hair: mesh(hair, [-0.95, -0.5, -0.8], [0.9, 1.15, 0.9], 0.025),
  brows: mesh(brows, [-0.5, 0.1, 0.2], [0.5, 0.5, 0.65], 0.012),
  teeth: mesh(teeth, [-0.35, -0.5, 0.2], [0.35, -0.12, 0.62], 0.007, headParts, (ao) => mix(ao, 1, 0.45)),
  neck: mesh(neck, [-0.35, -1.35, -0.4], [0.35, -0.1, 0.25], 0.018, nothing),
  sweater: mesh(sweater, [-1.62, -2.6, -0.6], [1.62, -0.55, 0.5], 0.03, sweater, (ao, x, y, z) => ao * (1 - 0.35 * inCollar(x, y, z)), inCollar),
  ribbon: mesh(ribbon, [-0.5, -1.18, -0.36], [0.5, -0.55, 0.45], 0.01, nothing),
};

const chunks = [], views = [], accessors = [], meshes = [], nodes = [];
let offset = 0;
const add = (typed, target, extra) => {
  const buf = Buffer.from(typed.buffer, typed.byteOffset, typed.byteLength), padded = Buffer.concat([buf, Buffer.alloc((4 - (buf.length % 4)) % 4)]);
  views.push({ buffer: 0, byteOffset: offset, byteLength: buf.length, target, ...(extra.stride && { byteStride: extra.stride }) });
  delete extra.stride;
  accessors.push({ bufferView: views.length - 1, ...extra });
  chunks.push(padded);
  offset += padded.length;
  return accessors.length - 1;
};
for (const [name, m] of Object.entries(parts)) {
  const count = m.pos.length / 3;
  if (count > 65535) throw new Error(`${name} is too dense`);
  // Quantise: 16-bit positions, 8-bit normals and occlusion (KHR_mesh_quantization).
  const reach = max(...m.pos.map(abs)) * 1.0001;
  const p = new Int16Array(count * 4), nn = new Int8Array(count * 4), c = new Uint8Array(count * 4);
  for (let i = 0; i < count; i++) {
    for (let d = 0; d < 3; d++) { p[i * 4 + d] = Math.round((m.pos[i * 3 + d] / reach) * 32767); nn[i * 4 + d] = Math.round(m.nor[i * 3 + d] * 127); c[i * 4 + d] = Math.round(m.ao[i] * 255); }
    c[i * 4 + 3] = Math.round(m.rim[i] * 255); // alpha is how much edge light this spot takes (rim.ts)
  }
  const bound = (fn) => [0, 1, 2].map((d) => { let b = p[d]; for (let i = 0; i < count; i++) b = fn(b, p[i * 4 + d]); return b; });
  meshes.push({ name, primitives: [{
    attributes: {
      POSITION: add(p, 34962, { componentType: 5122, normalized: true, count, type: "VEC3", min: bound(min), max: bound(max), stride: 8 }),
      NORMAL: add(nn, 34962, { componentType: 5120, normalized: true, count, type: "VEC3", stride: 4 }),
      COLOR_0: add(c, 34962, { componentType: 5121, normalized: true, count, type: "VEC4", stride: 4 }),
    },
    indices: add(Uint16Array.from(m.tri), 34963, { componentType: 5123, count: m.tri.length, type: "SCALAR" }),
  }] });
  nodes.push({ name, mesh: meshes.length - 1, scale: [reach, reach, reach] });
  console.log(name.padEnd(8), count, "vertices", m.tri.length / 3, "triangles");
}
const json = {
  asset: { version: "2.0", generator: "scripts/build-character.mjs" }, extensionsUsed: ["KHR_mesh_quantization"], extensionsRequired: ["KHR_mesh_quantization"],
  scene: 0, scenes: [{ nodes: nodes.map((_, i) => i) }], nodes, meshes, accessors, bufferViews: views, buffers: [{ byteLength: offset }],
};
let head = Buffer.from(JSON.stringify(json));
head = Buffer.concat([head, Buffer.alloc((4 - (head.length % 4)) % 4, 32)]);
const u32 = (...v) => { const b = Buffer.alloc(v.length * 4); v.forEach((x, i) => b.writeUInt32LE(x, i * 4)); return b; };
const glb = Buffer.concat([u32(0x46546c67, 2, 28 + head.length + offset, head.length, 0x4e4f534a), head, u32(offset, 0x004e4942), ...chunks]);
const out = path.resolve(import.meta.dirname, "../public/models/character.glb");
mkdirSync(path.dirname(out), { recursive: true });
writeFileSync(out, glb);
// Browsers cache the model, so its URL carries a content hash.
const config = path.resolve(import.meta.dirname, "../src/config/avatar.ts");
const version = createHash("sha256").update(glb).digest("hex").slice(0, 8);
writeFileSync(config, readFileSync(config, "utf8").replace(/character\.glb(\?v=\w+)?"/, `character.glb?v=${version}"`));
console.log(`public/models/character.glb ${(glb.length / 1024).toFixed(0)} KB`);
