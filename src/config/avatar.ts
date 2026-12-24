/** Kept free of three.js imports so the page shell never pulls in the 3D bundle. */
export const MODEL_URL = "/models/aasrith-avatar.glb";
export const PORTRAIT_URL = "/images/aasrith.png";

/**
 * The scene draws a built-in character. To use a rigged model instead, export it to
 * public/models/aasrith-avatar.glb (docs/avatar-pipeline.md) and set this to true.
 */
export const USE_GLB_AVATAR: boolean = false;
