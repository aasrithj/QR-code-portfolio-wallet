import { describe, expect, it } from "vitest";
import { springTo } from "@/lib/spring";

function run(fps: number, seconds: number) {
  const s = { value: 0, velocity: 0 };
  return Array.from({ length: Math.round(fps * seconds) }, () => springTo(s, 1, 0.4, 1 / fps));
}

describe("springTo", () => {
  it("starts gently, speeds up, then settles without overshooting", () => {
    const path = run(60, 3);
    const steps = path.map((v, i) => v - (path[i - 1] ?? 0));
    const fastest = Math.max(...steps);
    expect(steps[0]).toBeLessThan(fastest / 4);
    expect(steps.indexOf(fastest)).toBeGreaterThan(5);
    expect(Math.max(...path)).toBeLessThanOrEqual(1);
    expect(path.at(-1)).toBeCloseTo(1, 3);
  });

  it("follows the same path at any frame rate", () => {
    expect(run(30, 0.5).at(-1)).toBeCloseTo(run(120, 0.5).at(-1)!, 6);
  });
});
