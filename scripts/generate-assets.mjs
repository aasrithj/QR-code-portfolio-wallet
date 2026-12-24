#!/usr/bin/env node
/**
 * Generates placeholder PNGs (wallet icons and avatar fallback) and copies the
 * Draco decoder into public/draco. Existing files are kept unless --force is given,
 * so real artwork is never overwritten.
 *
 *   node scripts/generate-assets.mjs [--force]
 */
import { copyFileSync, existsSync, mkdirSync, readdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { crc32, deflateSync } from "node:zlib";

const root = path.resolve(import.meta.dirname, "..");
const force = process.argv.includes("--force");

function png(width, height, pixel) {
  const raw = Buffer.alloc((width * 4 + 1) * height);
  for (let y = 0; y < height; y++) {
    raw[y * (width * 4 + 1)] = 0; // filter: none
    for (let x = 0; x < width; x++) {
      const [r, g, b, a] = pixel(x / width, y / height);
      const i = y * (width * 4 + 1) + 1 + x * 4;
      raw[i] = r; raw[i + 1] = g; raw[i + 2] = b; raw[i + 3] = a;
    }
  }
  const chunk = (type, data) => {
    const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
    const td = Buffer.concat([Buffer.from(type), data]);
    const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td) >>> 0);
    return Buffer.concat([len, td, crc]);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0); ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; ihdr[9] = 6; // 8-bit RGBA
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr), chunk("IDAT", deflateSync(raw)), chunk("IEND", Buffer.alloc(0)),
  ]);
}

const mix = (a, b, t) => Math.round(a + (b - a) * t);
const gradient = (x, y) => [mix(99, 236, x * 0.6 + y * 0.4), mix(102, 72, x), mix(241, 153, y), 255];

/** Rounded-square badge with a white ring. */
const badge = (x, y) => {
  const d = Math.hypot(x - 0.5, y - 0.5);
  if (d > 0.27 && d < 0.36) return [255, 255, 255, 255];
  return gradient(x, y);
};

/** Wide logo strip: transparent background with a ring mark on the left. */
const logo = (x, y) => {
  const d = Math.hypot((x - 0.1) * 3.2, y - 0.5);
  return d < 0.4 && d > 0.25 ? [255, 255, 255, 255] : [0, 0, 0, 0];
};

/** Portrait placeholder: head and shoulders silhouette over a gradient. */
const portrait = (x, y) => {
  const head = Math.hypot(x - 0.5, (y - 0.38) * 0.8) < 0.16;
  const body = y > 0.6 && Math.hypot((x - 0.5) * 0.9, (y - 0.98) * 1.1) < 0.38;
  if (head || body) return [245, 245, 250, 235];
  return gradient(x, y);
};

const files = [
  ["public/wallet-assets/icon.png", 29, 29, badge],
  ["public/wallet-assets/icon@2x.png", 58, 58, badge],
  ["public/wallet-assets/icon@3x.png", 87, 87, badge],
  ["public/wallet-assets/logo.png", 160, 50, logo],
  ["public/wallet-assets/logo@2x.png", 320, 100, logo],
  ["public/wallet-assets/thumbnail.png", 90, 90, badge],
  ["public/wallet-assets/thumbnail@2x.png", 180, 180, badge],
  ["public/images/aasrith.png", 512, 640, portrait],
  ["public/icon.png", 512, 512, badge],
  ["public/apple-icon.png", 180, 180, badge],
];

for (const [rel, w, h, fn] of files) {
  const out = path.join(root, rel);
  if (existsSync(out) && !force) { console.log(`keep   ${rel}`); continue; }
  mkdirSync(path.dirname(out), { recursive: true });
  writeFileSync(out, png(w, h, fn));
  console.log(`write  ${rel}`);
}

// Draco decoder for compressed GLBs, served locally from /draco/.
const dracoSrc = path.join(root, "node_modules/three/examples/jsm/libs/draco/gltf");
const dracoDst = path.join(root, "public/draco");
if (existsSync(dracoSrc)) {
  mkdirSync(dracoDst, { recursive: true });
  for (const f of readdirSync(dracoSrc)) copyFileSync(path.join(dracoSrc, f), path.join(dracoDst, f));
  console.log("copy   public/draco/*");
}
