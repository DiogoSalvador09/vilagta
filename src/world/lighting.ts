// Shared night-lighting contract. Street lamps (lamps.ts) paint a "lamp map": a texture over the near box
// holding the light that lamps throw on the ground (rgb, linear, can exceed 1 via the intensity uniform).
// Any shader (ground, roads, facades) adds `lampLight(worldPos)` to its emissive term at night.
//
// Texture convention: a CanvasTexture/DataTexture with flipY = true whose canvas row 0 is z = box.minz,
// column 0 is x = box.minx. uLampBox = (minx, minz, sizeX, sizeZ).
// Two cascades (both painted on the GPU by lamps.ts, same convention): tLampMap covers the whole near
// box coarsely (2 m/px); tLampMapNear is a sharp 0.4 m/px window that follows the camera. lampLight()
// blends between them, so callers only ever call lampLight(worldPos).
import * as THREE from 'three';

const black = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1);
black.needsUpdate = true;

export const nightUniforms = {
  /** 0 = day, 1 = full night (set by the sky presets). */
  uNight: { value: 0 },
  /** Daylight reaching interiors / general day factor (1 day, ~0.05 night). */
  uDay: { value: 1 },
  tLampMap: { value: black as THREE.Texture },
  uLampBox: { value: new THREE.Vector4(0, 0, 1, 1) },
  /** Sharp cascade around the camera (same convention as tLampMap). */
  tLampMapNear: { value: black as THREE.Texture },
  uLampBoxNear: { value: new THREE.Vector4(-1e6, -1e6, 1, 1) },
  /** Overall lamp brightness multiplier. */
  uLampGain: { value: 0.55 },
  /** 0 dry .. 1 soaked (rain). */
  uWet: { value: 0 },
  /** World direction towards the light that casts the shadows (the sun, or the moon at night). */
  uSunDir: { value: new THREE.Vector3(0.4, 0.8, 0.45).normalize() },
};

/** Declarations + function; inject after `#include <common>` in a fragment shader, then bind the uniforms. */
export const LAMP_GLSL = /* glsl */ `
uniform float uNight; uniform float uDay; uniform float uWet; uniform sampler2D tLampMap; uniform vec4 uLampBox; uniform float uLampGain;
uniform sampler2D tLampMapNear; uniform vec4 uLampBoxNear; uniform vec3 uSunDir;
vec3 lampLight(vec3 wp) {
  if (uNight < 0.01) return vec3(0.0);
  vec2 uv = (wp.xz - uLampBox.xy) / uLampBox.zw;
  vec2 un = (wp.xz - uLampBoxNear.xy) / uLampBoxNear.zw;
  // Metres to the edge of the sharp window: fade to the coarse map over the last 40 m.
  vec2 en = min(un, 1.0 - un) * uLampBoxNear.zw;
  float wn = clamp(min(en.x, en.y) / 40.0, 0.0, 1.0);
  float inF = step(0.0, uv.x) * step(0.0, uv.y) * step(uv.x, 1.0) * step(uv.y, 1.0);
  vec3 cf = texture2D(tLampMap, vec2(uv.x, 1.0 - uv.y)).rgb * inF;
  vec3 cn = texture2D(tLampMapNear, vec2(clamp(un.x, 0.0, 1.0), 1.0 - clamp(un.y, 0.0, 1.0))).rgb;
  vec3 c = mix(cf, cn, wn);
  // Light pools are painted for the ground; walls get less the higher up they are.
  float hf = exp(-max(wp.y, 0.0) * 0.16);
  return c * hf * uNight * uLampGain;
}`;

/** Bind the shared uniforms into a material's shader (call inside onBeforeCompile). */
export function bindNight(shader: { uniforms: Record<string, THREE.IUniform> }) {
  Object.assign(shader.uniforms, nightUniforms);
}

export function setLampMap(tex: THREE.Texture, box: { minx: number; minz: number; maxx: number; maxz: number }) {
  nightUniforms.tLampMap.value = tex;
  nightUniforms.uLampBox.value.set(box.minx, box.minz, box.maxx - box.minx, box.maxz - box.minz);
}

/** The sharp camera-following cascade (lamps.ts). */
export function setLampMapNear(tex: THREE.Texture, box: { minx: number; minz: number; maxx: number; maxz: number }) {
  nightUniforms.tLampMapNear.value = tex;
  nightUniforms.uLampBoxNear.value.set(box.minx, box.minz, box.maxx - box.minx, box.maxz - box.minz);
}
