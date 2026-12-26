/** Screen edges covered by UI, in px. */
export interface Insets {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

/** Him in the middle with words on both sides. Keep in step with the landscape rules in globals.css. */
export function isWide(width: number, height: number): boolean {
  return width >= 600 && width >= height;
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

/**
 * Camera position for the home screen. The bottom of the screen always cuts him at `bottom`, so no size or
 * shape of window shows more of his body. He is as large as fits below `insetTop` and within the width;
 * on a tall, narrow screen the spare height is left above his head.
 */
export function frameBust(bust: { top: number; bottom: number; w: number }, width: number, height: number, insetTop: number, fovDeg: number): [number, number, number] {
  const unitsPerPx = Math.max((bust.top - bust.bottom) / Math.max(80, height - insetTop), bust.w / width);
  const viewH = unitsPerPx * height;
  return [0, bust.bottom + viewH / 2, viewH / (2 * Math.tan((fovDeg * Math.PI) / 360))];
}
