import { Color, MeshPhysicalMaterial, type MeshPhysicalMaterialParameters } from "three";

interface Rim {
  strength?: number;
  power?: number;
}

/** Violet on his right, pink on his left: the two coloured lights just out of frame. */
const LEFT = new Color("#8a5cff");
const RIGHT = new Color("#ff6fb5");

/** Physical material with a coloured edge glow, which reads as studio back-light without extra lights. */
export function rimMaterial(params: MeshPhysicalMaterialParameters, { strength = 1, power = 3 }: Rim = {}): MeshPhysicalMaterial {
  const m = new MeshPhysicalMaterial({ vertexColors: true, ...params });
  m.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { rimL: { value: LEFT }, rimR: { value: RIGHT }, rimS: { value: strength }, rimP: { value: power } });
    shader.fragmentShader = shader.fragmentShader
      .replace("void main() {", "#if defined(USE_COLOR_ALPHA)\n#define RIM_AO (vColor.r * vColor.a)\n#elif defined(USE_COLOR)\n#define RIM_AO vColor.r\n#else\n#define RIM_AO 1.0\n#endif\nuniform vec3 rimL; uniform vec3 rimR; uniform float rimS; uniform float rimP;\nvoid main() {")
      .replace(
        "#include <lights_fragment_end>",
        `#include <lights_fragment_end>
        #ifdef USE_COLOR_ALPHA
          // Where the edge light is masked (inside the ears), side lights keep their brightness but not their colour.
          vec3 rimW = vec3(0.3, 0.6, 0.1);
          vec3 rimPlain = diffuseColor.rgb * dot(reflectedLight.directDiffuse, rimW) / max(dot(diffuseColor.rgb, rimW), 0.001);
          reflectedLight.directDiffuse = mix(rimPlain, reflectedLight.directDiffuse, vColor.a);
          reflectedLight.directSpecular *= mix(0.35, 1.0, vColor.a);
        #endif`,
      )
      .replace(
        "#include <emissivemap_fragment>",
        `#include <emissivemap_fragment>
        float rimF = pow(1.0 - saturate(dot(normal, normalize(vViewPosition))), rimP);
        float rimSide = smoothstep(0.1, 0.75, abs(normal.x)) + 0.45 * smoothstep(0.3, 1.0, normal.y);
        totalEmissiveRadiance += rimF * rimS * rimSide * mix(rimL, rimR, smoothstep(-0.35, 0.35, normal.x)) * RIM_AO;`,
      );
  };
  m.customProgramCacheKey = () => "rim";
  return m;
}

/**
 * Teeth, with the curved line where the two rows meet drawn per pixel so it stays sharp up close.
 * The curve must match SMILE in scripts/build-character.mjs. `scale` undoes the model's quantisation.
 */
export function teethMaterial(params: MeshPhysicalMaterialParameters, scale: number): MeshPhysicalMaterial {
  const m = rimMaterial(params, { strength: 0 });
  const rim = m.onBeforeCompile;
  m.onBeforeCompile = (shader, renderer) => {
    rim.call(m, shader, renderer);
    shader.uniforms.teethScale = { value: scale };
    shader.vertexShader = shader.vertexShader
      .replace("void main() {", "uniform float teethScale; varying vec2 vTeeth;\nvoid main() {\nvTeeth = position.xy * teethScale;");
    shader.fragmentShader = shader.fragmentShader.replace("void main() {", "varying vec2 vTeeth;\nvoid main() {").replace(
      "#include <color_fragment>",
      `#include <color_fragment>
      float biteU = vTeeth.x - 0.01;
      float bite = vTeeth.y + 0.283 - 0.95 * biteU * biteU - 0.05 * biteU + 0.076; // above 0: upper row
      float biteLine = clamp((0.0021 - abs(bite)) / fwidth(bite) + 0.5, 0.0, 1.0);
      // The upper row sits slightly in front and shades the top of the lower one.
      diffuseColor.rgb *= 1.0 - 0.3 * step(bite, 0.0) * exp(bite / 0.012);
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.13, 0.05, 0.07), 0.85 * biteLine);`,
    );
  };
  m.customProgramCacheKey = () => "teeth";
  return m;
}
