#!/usr/bin/env node
/**
 * Static checks for src/server/wallet (run by .claude/hooks/post-edit.mjs):
 *  - no PEM key/certificate material in source
 *  - every module imports "server-only"
 *  - Google barcode type is "QR_CODE" (not qrCode/qrcode)
 *  - Apple barcode format is "PKBarcodeFormatQR" with iso-8859-1, in `barcodes` (not `barcode`)
 *  - no key, certificate or service-account files are tracked by git
 */
import { execFileSync } from "node:child_process";
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const dir = path.join(root, "src/server/wallet");
const files = readdirSync(dir, { recursive: true }).filter((f) => /\.tsx?$/.test(f)).map((f) => path.join(dir, f));
const errors = [];
const rel = (f) => path.relative(root, f).replaceAll("\\", "/");

for (const file of files) {
  const src = readFileSync(file, "utf8");
  if (/-----BEGIN [A-Z ]*(PRIVATE KEY|CERTIFICATE)-----/.test(src)) errors.push(`${rel(file)}: contains PEM material`);
  if (!/^import "server-only";/m.test(src)) errors.push(`${rel(file)}: missing import "server-only"`);
  if (/["'](qrCode|qrcode|QRCODE)["']/.test(src)) errors.push(`${rel(file)}: deprecated barcode type (use "QR_CODE")`);
}

const google = readFileSync(path.join(dir, "google-wallet.ts"), "utf8");
if (!google.includes('"QR_CODE"')) errors.push('google-wallet.ts: barcode type must be "QR_CODE"');

const apple = readFileSync(path.join(dir, "apple-wallet.ts"), "utf8");
if (!apple.includes('"PKBarcodeFormatQR"')) errors.push('apple-wallet.ts: barcode format must be "PKBarcodeFormatQR"');
if (!apple.includes('"iso-8859-1"')) errors.push('apple-wallet.ts: messageEncoding must be "iso-8859-1"');

if (/\bbarcode:/.test(apple)) errors.push("apple-wallet.ts: `barcode` is deprecated; use `barcodes`");

const tracked = execFileSync("git", ["ls-files"], { cwd: root, encoding: "utf8" }).split("\n");
for (const f of tracked) if (/\.(key|pem|cer|p12)$|service-account.*\.json$/i.test(f)) errors.push(`${f}: secret file is tracked by git`);

// No client component may import the server wallet modules.
const srcDir = path.join(root, "src");
for (const f of readdirSync(srcDir, { recursive: true }).filter((f) => /\.tsx?$/.test(f))) {
  const src = readFileSync(path.join(srcDir, f), "utf8");
  if (/^["']use client["']/m.test(src) && /@\/server\//.test(src)) errors.push(`src/${f.replaceAll("\\", "/")}: client module imports @/server`);
}

if (errors.length) {
  console.error("Wallet checks failed:\n" + errors.map((e) => `  - ${e}`).join("\n"));
  process.exit(1);
}
console.log(`Wallet checks passed (${files.length} files).`);
