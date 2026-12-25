/** Set only by the GitHub Pages build, where the site lives in a subfolder and has no server. */
const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
export const IS_STATIC = process.env.NEXT_PUBLIC_STATIC_SITE === "1";

/** URL of a file in public/. */
export const asset = (path: `/${string}`): string => BASE_PATH + path;
