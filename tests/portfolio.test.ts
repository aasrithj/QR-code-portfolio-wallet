import { existsSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { LINKS } from "@/config/links";
import { ARENAS, JOURNEY, PROJECTS, SKILLS } from "@/config/portfolio";
import { frameBust, frameShot } from "@/lib/framing";

describe("portfolio content", () => {
  it("covers every project link exactly once", () => {
    const linked = LINKS.filter((l) => l.section === "projects").map((l) => l.id);
    expect(PROJECTS.map((p) => p.id).sort()).toEqual([...linked].sort());
  });

  it("has a screenshot file for every project", () => {
    for (const p of PROJECTS) expect(existsSync(path.join("public", p.image)), p.image).toBe(true);
  });

  it("fits seven 44px timeline steps on the narrowest phone", () => {
    expect(JOURNEY.length).toBeLessThanOrEqual(7);
  });

  it("lists the full set of awards", () => {
    const count = (id: string) => ARENAS.find((a) => a.id === id)!.awards.length;
    expect([count("mun"), count("fbla"), count("tsa"), count("debate"), count("vex"), count("innovation")]).toEqual([6, 1, 4, 1, 3, 4]);
  });

  it("lists only skills that at least one project uses", () => {
    for (const s of SKILLS) expect(PROJECTS.some((p) => p.stack.includes(s)), s).toBe(true);
  });
});

describe("frameShot", () => {
  const shot = { at: [0.5, 2, -0.5], w: 1.7, h: 1.2 } as const;
  const fov = 26;

  // [name, width, height, insets]
  it.each([
    ["iPhone SE in Safari", 375, 553, { top: 12, right: 0, bottom: 370, left: 0 }],
    ["iPhone 16 Pro Max", 440, 956, { top: 12, right: 0, bottom: 360, left: 0 }],
    ["landscape", 844, 390, { top: 12, right: 430, bottom: 12, left: 0 }],
    ["desktop", 1440, 900, { top: 12, right: 460, bottom: 12, left: 300 }],
  ])("keeps the subject inside the free area: %s", (_name, width, height, insets) => {
    const [x, y, z] = frameShot(shot, width, height, insets, fov);
    const pxPerUnit = height / (2 * Math.tan((fov * Math.PI) / 360) * (z - shot.at[2]));
    const cx = width / 2 + (shot.at[0] - x) * pxPerUnit;
    const cy = height / 2 - (shot.at[1] - y) * pxPerUnit;
    const [halfW, halfH] = [(shot.w / 2) * pxPerUnit, (shot.h / 2) * pxPerUnit];
    expect(cx - halfW).toBeGreaterThanOrEqual(insets.left - 0.5);
    expect(cx + halfW).toBeLessThanOrEqual(width - insets.right + 0.5);
    expect(cy - halfH).toBeGreaterThanOrEqual(insets.top - 0.5);
    expect(cy + halfH).toBeLessThanOrEqual(height - insets.bottom + 0.5);
  });
});

describe("frameBust", () => {
  const bust = { top: 1, bottom: -1.66, w: 1.56 };
  const fov = 24;

  it.each([
    [1440, 900, 107],
    [850, 900, 145],
    [844, 390, 72],
    [375, 812, 143],
    [375, 553, 143],
    [270, 600, 134],
  ])("cuts him at the same height at %ix%i, below the heading", (width, height, inset) => {
    const [x, y, z] = frameBust(bust, width, height, inset, fov);
    const viewH = 2 * z * Math.tan((fov * Math.PI) / 360);
    expect(x).toBe(0);
    expect(y - viewH / 2).toBeCloseTo(bust.bottom);
    expect(((y + viewH / 2 - bust.top) / viewH) * height).toBeGreaterThanOrEqual(inset - 0.5);
    expect((viewH / height) * width).toBeGreaterThanOrEqual(bust.w - 0.001);
  });
});
