/** Screen edges covered by UI, in px. */
export interface Insets {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

/** The part of the scene to show: a box centred at `at`, `w` by `h` world units. */
export interface Shot {
  at: readonly [number, number, number];
  w: number;
  h: number;
}

/**
 * Camera position (looking straight down -z) that fits `shot` inside the part of the
 * viewport not covered by UI. This is what keeps every section on one screen at any size.
 */
export function frameShot(shot: Shot, width: number, height: number, insets: Insets, fovDeg: number): [number, number, number] {
  const freeW = Math.max(80, width - insets.left - insets.right);
  const freeH = Math.max(80, height - insets.top - insets.bottom);
  const unitsPerPx = Math.max(shot.h / freeH, shot.w / freeW);
  const distance = (unitsPerPx * height) / (2 * Math.tan((fovDeg * Math.PI) / 360));
  return [
    shot.at[0] - ((insets.left - insets.right) / 2) * unitsPerPx,
    shot.at[1] - ((insets.bottom - insets.top) / 2) * unitsPerPx,
    shot.at[2] + distance,
  ];
}
