#!/usr/bin/env node
/**
 * UI checks (run by .kiro/hooks/check-3d-and-links.json):
 *  - every href in src/config/links.ts is https:// or mailto:
 *  - every <button> and <a> in src/components has min-h-[44px] and min-w-[44px]
 *  - components that animate handle prefers-reduced-motion
 */
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const errors = [];

// 1. Link schemes
const links = readFileSync(path.join(root, "src/config/links.ts"), "utf8");
for (const m of links.matchAll(/href:\s*(["'`])(.*?)\1/g)) {
  const href = m[2];
  if (!/^(https:\/\/|mailto:)/.test(href)) errors.push(`src/config/links.ts: disallowed href "${href}"`);
}

// 2 & 3. Components
const compDir = path.join(root, "src/components");
const tsx = readdirSync(compDir, { recursive: true }).filter((f) => f.endsWith(".tsx"));

/** Returns each JSX opening tag (<button ...> / <a ...>), skipping over {...} expressions. */
function openingTags(src, name) {
  const tags = [];
  const re = new RegExp(`<${name}[\\s>]`, "g");
  for (const m of src.matchAll(re)) {
    let i = m.index + name.length + 1, depth = 0, quote = null;
    for (; i < src.length; i++) {
      const c = src[i];
      if (quote) { if (c === quote && src[i - 1] !== "\\") quote = null; continue; }
      if (c === '"' || c === "'" || c === "`") quote = c;
      else if (c === "{") depth++;
      else if (c === "}") depth--;
      else if (c === ">" && depth === 0) break;
    }
    tags.push({ text: src.slice(m.index, i + 1), line: src.slice(0, m.index).split("\n").length });
  }
  return tags;
}

for (const f of tsx) {
  const file = path.join(compDir, f);
  const rel = `src/components/${f.replaceAll("\\", "/")}`;
  const src = readFileSync(file, "utf8");
  // Shared class constants like `const tap = "min-h-[44px] min-w-[44px]"` count when the tag uses them.
  const tapVars = [...src.matchAll(/const (\w+)\s*=\s*["'`][^"'`]*min-h-\[44px\][^"'`]*min-w-\[44px\][^"'`]*["'`]/g)].map((m) => m[1]);
  const varUsed = (t) => tapVars.some((v) => new RegExp(`\\$\\{${v}\\}|className=\\{${v}\\}`).test(t));
  for (const name of ["button", "a"]) {
    for (const { text, line } of openingTags(src, name)) {
      const ok = (text.includes("min-h-[44px]") && text.includes("min-w-[44px]")) || varUsed(text) || /\$\{base\}/.test(text) && /const base\s*=[\s\S]*?min-h-\[44px\][\s\S]*?min-w-\[44px\]/.test(src);
      if (!ok) errors.push(`${rel}:${line}: <${name}> needs min-h-[44px] min-w-[44px]`);
    }
  }
  const animates = /useFrame|transition|animate-|crossFade/.test(src);
  const handles = /useReducedMotion|prefers-reduced-motion|motion-reduce:|motion-safe:|reducedMotion/.test(src);
  if (animates && !handles) errors.push(`${rel}: animates but does not handle prefers-reduced-motion`);
}

if (errors.length) {
  console.error("UI checks failed:\n" + errors.map((e) => `  - ${e}`).join("\n"));
  process.exit(1);
}
console.log(`UI checks passed (${tsx.length} components).`);
