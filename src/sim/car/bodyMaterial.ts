// Car body material: clear-coated paint whose zones (glass, gloss-black trim, matte plastic, chrome,
// shut lines, head/tail lights, LED strips) come from per-vertex signed distances, turned into crisp,
// anti-aliased boundaries in the fragment shader. One draw call for the whole shell.
import * as THREE from 'three';

export interface BodyUniforms {
  uBrake: THREE.IUniform<number>;
  uTail: THREE.IUniform<number>;
  uHead: THREE.IUniform<number>;
  uDrl: THREE.IUniform<number>;
}

/** `instanced`: brake level comes from a per-instance `aBrake` attribute (traffic fleet). */
export function makeBodyMaterial(paint: THREE.Color, instanced = false): { mat: THREE.MeshPhysicalMaterial; uniforms: BodyUniforms } {
  const mat = new THREE.MeshPhysicalMaterial({
    color: paint, metalness: 0.05, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.035, envMapIntensity: 1.0,
  });
  if (!instanced) mat.transparent = true; // driver visible through the glass (alpha comes from the glass zone)
  const uniforms: BodyUniforms = { uBrake: { value: 0 }, uTail: { value: 0 }, uHead: { value: 0 }, uDrl: { value: 1 } };
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, uniforms);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec4 zoneA; attribute vec4 zoneB; varying vec4 vZA; varying vec4 vZB; varying vec3 vObj; varying float vBrake;' + (instanced ? ' attribute float aBrake;' : ''))
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvZA = zoneA; vZB = zoneB; vObj = position; vBrake = ' + (instanced ? 'aBrake;' : '0.0;'));
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
varying vec4 vZA; varying vec4 vZB; varying vec3 vObj;
varying float vBrake;
${instanced ? '#define uBrake vBrake' : 'uniform float uBrake;'}
uniform float uTail; uniform float uHead; uniform float uDrl;
float zoneMask(float d) { float w = max(fwidth(d), 1e-5) * 0.8; return 1.0 - smoothstep(-w, w, d); }
float zh(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }`)
      .replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>
float mGlass = zoneMask(vZA.x), mBlack = zoneMask(vZA.y), mPlast = zoneMask(vZA.z);
float lw = 0.0024 + fwidth(vZA.w) * 0.6;
float mLine = 1.0 - smoothstep(lw * 0.5, lw, abs(vZA.w));
float mTail = zoneMask(vZB.x), mHead = zoneMask(vZB.y), mLed = zoneMask(vZB.z), mChrome = zoneMask(vZB.w);
float isFront = step(0.0, vObj.z);
vec3 zc = diffuseColor.rgb; float zr = roughnessFactor; float zm = metalnessFactor; float zcc = 1.0;
// metallic flake: tiny per-cell roughness/brightness jitter in the paint only
vec2 fc = floor(vObj.zy * 900.0 + vObj.x * 600.0);
zc *= 0.985 + 0.03 * zh(fc);
zc = mix(zc, vec3(0.008), mBlack); zr = mix(zr, 0.12, mBlack); zm = mix(zm, 0.0, mBlack);
// matte textured plastic; the lower grilles get a honeycomb-ish pattern
vec2 hp = vObj.xy * vec2(55.0, 64.0);
float cell = abs(fract(hp.x + 0.5 * step(0.5, fract(hp.y * 0.5))) - 0.5) + abs(fract(hp.y) - 0.5);
float grille = (isFront * step(0.27, vObj.y) * step(vObj.y, 0.48) * step(2.0, vObj.z));
vec3 plastic = vec3(0.03) * (1.0 - grille * 0.8 * step(0.62, cell));
zc = mix(zc, plastic, mPlast); zr = mix(zr, 0.7, mPlast); zm = mix(zm, 0.0, mPlast); zcc = mix(zcc, 0.0, mPlast);
zc = mix(zc, vec3(0.92), mChrome); zm = mix(zm, 1.0, mChrome); zr = mix(zr, 0.1, mChrome);
// headlight: dark chrome reflector bowl behind a clear lens
vec2 hl = vObj.xy - vec2(sign(vObj.x) * 0.53, 0.676);
float proj = 1.0 - smoothstep(0.024, 0.028, length(hl));
vec3 headCol = mix(vec3(0.18), vec3(0.75), proj);
zc = mix(zc, headCol, mHead); zm = mix(zm, 1.0, mHead); zr = mix(zr, 0.16, mHead);
// tail light lens: deep red, glossy
vec3 tailCol = vec3(0.16, 0.004, 0.006);
zc = mix(zc, tailCol, mTail); zm = mix(zm, 0.0, mTail); zr = mix(zr, 0.08, mTail);
zc = mix(zc, isFront > 0.5 ? vec3(0.9) : vec3(0.5, 0.02, 0.02), mLed);
// glass: near-black tint, mirror smooth (reflections come from the env map + clearcoat)
zc = mix(zc, vec3(0.014, 0.018, 0.022), mGlass); zr = mix(zr, 0.02, mGlass); zm = mix(zm, 0.0, mGlass);
diffuseColor.a = mix(diffuseColor.a, ${instanced ? '1.0' : '0.62'}, mGlass); // tinted glass you can see the driver through
// panel gaps
zc *= 1.0 - 0.9 * mLine; zcc *= 1.0 - mLine; zr = mix(zr, 0.8, mLine);
diffuseColor.rgb = zc; roughnessFactor = zr; metalnessFactor = zm;`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
float tailGlow = (1.0 - isFront) * (mTail * (uTail * 0.6 + uBrake * 2.5) + mLed * (uTail * 2.0 + uBrake * 14.0 + 0.15));
totalEmissiveRadiance += vec3(1.0, 0.03, 0.02) * tailGlow;
totalEmissiveRadiance += vec3(1.0, 0.96, 0.9) * isFront * (mLed * uDrl * 6.0 + mHead * uHead * (0.5 + 6.0 * proj));`)
      .replace('#include <lights_physical_fragment>', `#include <lights_physical_fragment>
#ifdef USE_CLEARCOAT
material.clearcoat = zcc;
#endif`);
  };
  mat.customProgramCacheKey = () => 'vila-car-body-1' + (instanced ? 'i' : '');
  return { mat, uniforms };
}
