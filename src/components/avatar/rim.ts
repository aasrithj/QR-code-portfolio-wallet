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
      .replace("void main() {", "#if defined(USE_COLOR) || defined(USE_COLOR_ALPHA)\n#define RIM_AO vColor.r\n#else\n#define RIM_AO 1.0\n#endif\nuniform vec3 rimL; uniform vec3 rimR; uniform float rimS; uniform float rimP;\nvoid main() {")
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
