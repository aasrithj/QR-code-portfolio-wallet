import { asset } from "@/lib/asset";

/** Kept free of three.js imports so the page shell never pulls in the 3D bundle. */

/** Built by scripts/build-character.mjs. */
export const CHARACTER_URL = asset("/models/character.glb?v=b3e89e45");
export const PORTRAIT_URL = asset("/images/aasrith.png");

/**
 * To use a rigged model instead of the sculpted character, export it to
 * public/models/aasrith-avatar.glb (docs/avatar-pipeline.md) and set this to true.
 */
export const MODEL_URL = asset("/models/aasrith-avatar.glb");
export const USE_GLB_AVATAR: boolean = false;
