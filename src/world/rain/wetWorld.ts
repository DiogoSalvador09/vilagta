// Everything else in the rain (facades, roofs, landmarks, furniture, the car): rain-darkened, glossier surfaces where
// the rain reaches them (tops fully, walls in streaky runs, nothing under eaves, balconies or awnings: the rain's
// top-down map, rain/occlusion.ts), and reflections of the grey cloud deck instead of the clear photographed sky.
// The ground (ground/wet.ts) and materials that already get wet themselves are left alone.
// Patched once, before the shaders compile (rain.attach): dry, it costs one uniform branch per pixel.
import * as THREE from 'three';
import { nightUniforms } from '../lighting';
import { rainUniforms } from './shared';

const GLSL = /* glsl */ `
uniform float uWWet; uniform float uWWRain;
uniform highp sampler2D tWWOcc; uniform vec4 uWWOcc; uniform float uWWFar;
uniform vec3 uWWSkyZ; uniform vec3 uWWSkyH;
float wwH(vec2 p) { vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
float wwN(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(wwH(i), wwH(i + vec2(1.0, 0.0)), f.x), mix(wwH(i + vec2(0.0, 1.0)), wwH(i + vec2(1.0, 1.0)), f.x), f.y); }
// 1 where the rain falls on point p, 0 under something (outside the map: in the open). On walls (vert 1) only a
// cover close above shelters (a balcony, an awning): the wind drives the rain in under high eaves.
float wwOpen(vec3 p, float vert) {
  vec2 uv = vec2(0.5 + (p.x - uWWOcc.x) / uWWOcc.z, 0.5 - (p.z - uWWOcc.y) / uWWOcc.z);
  vec2 e = min(uv, 1.0 - uv);
  if (min(e.x, e.y) <= 0.0) return 1.0;
  float d = uWWOcc.w - textureLod(tWWOcc, uv, 0.0).r * uWWFar - p.y;
  return 1.0 - smoothstep(0.3, 0.9, d) * (1.0 - vert * smoothstep(1.8, 3.2, d));
}
`;

const SURFACE = /* glsl */ `
if (uWWet > 0.002) {
  vec3 wwNw = inverseTransformDirection(normalize(cross(dFdx(vViewPosition), dFdy(vViewPosition))), viewMatrix);
  vec3 wwP = cameraPosition + (vec4(-vViewPosition, 0.0) * viewMatrix).xyz;
  float wwUp = wwNw.y;
  // Tops take all the rain, walls most of it, undersides none; looked up half a metre out from the face, so
  // eaves, balconies and awnings keep the wall under them dry.
  float wwVert = 1.0 - smoothstep(0.5, 0.9, abs(wwUp));
  float wwEx = smoothstep(-0.6, -0.25, wwUp) * (0.8 + 0.2 * max(wwUp, 0.0));
  if (wwEx > 0.0) wwEx *= wwOpen(wwP + wwNw * 0.5, wwVert);
  // On walls the water runs down in streaks.
  float wwRuns = wwN(vec2((wwP.x + wwP.z) * 3.1, wwP.y * 0.35)) * 0.7 + wwN(vec2((wwP.x - wwP.z) * 9.0, wwP.y * 1.3)) * 0.3;
  float wwK = uWWet * wwEx * mix(1.0, 0.35 + 0.65 * smoothstep(0.2, 0.65, wwRuns), wwVert);
  // Porous stone and plaster drink the water (darker); paint and metal just get a film.
  float wwPor = smoothstep(0.35, 0.9, roughnessFactor);
  diffuseColor.rgb *= 1.0 - wwK * mix(0.12, 0.4, wwPor);
  roughnessFactor = mix(roughnessFactor, min(roughnessFactor, mix(0.16, 0.38, wwPor)), wwK);
}
`;

const SKY = /* glsl */ `
#if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular )
if (uWWRain > 0.002) {
  vec3 wwR = inverseTransformDirection(reflect(-geometryViewDir, geometryNormal), viewMatrix);
  vec3 wwLid = mix(uWWSkyZ, uWWSkyH, 1.0 - smoothstep(0.0, 0.55, max(wwR.y, 0.0))) * envMapIntensity;
  radiance = mix(radiance, wwLid, uWWRain);
#ifdef USE_CLEARCOAT
  clearcoatRadiance = mix(clearcoatRadiance, wwLid, uWWRain);
#endif
}
#endif
`;

const TAG = '|rain-ww1';
const baseKey = THREE.Material.prototype.customProgramCacheKey;
const R1 = '#include <roughnessmap_fragment>', R2 = '#include <lights_fragment_maps>';

function patch(m: THREE.MeshStandardMaterial) {
  if (m.userData.rainWet) return;
  m.userData.rainWet = true;
  const prev = m.onBeforeCompile;
  // The program cache keys on customProgramCacheKey, which by default is onBeforeCompile's source: keep the
  // original's (frozen now, before it is wrapped) so materials with different patches never share a program.
  const own = m.customProgramCacheKey !== baseKey ? m.customProgramCacheKey.bind(m) : null;
  const k0 = own ? '' : prev.toString();
  m.customProgramCacheKey = () => (own ? own() : k0) + TAG;
  m.onBeforeCompile = (s, r) => {
    prev.call(m, s, r);
    const f = s.fragmentShader;
    // Ground (puddles, its own reflections) and anything that already gets wet by itself: leave alone.
    if ('uPuddle' in s.uniforms || (f.match(/\buWet\b/g)?.length ?? 0) > 1) return;
    if (!f.includes(R1) || !f.includes('vViewPosition')) return;
    const u = rainUniforms;
    Object.assign(s.uniforms, {
      uWWet: nightUniforms.uWet, uWWRain: u.uRain, tWWOcc: u.tRainOcc, uWWOcc: u.uRainOcc, uWWFar: u.uRainOccFar,
      uWWSkyZ: u.uRainSkyZ, uWWSkyH: u.uRainSkyH,
    });
    s.fragmentShader = f
      .replace('#include <common>', `#include <common>\n${GLSL}`)
      .replace(R1, `${R1}\n${SURFACE}`)
      .replace(R2, `${R2}\n${SKY}`);
  };
}

/** Wet every lit standard material under these roots (not skinned characters). Call before the first compile. */
export function wetWorld(roots: THREE.Object3D[]) {
  let n = 0;
  for (const root of roots) root.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh || (o as THREE.SkinnedMesh).isSkinnedMesh) return;
    for (const m of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) {
      if ((m as THREE.MeshStandardMaterial).isMeshStandardMaterial && !m.userData.rainWet) { patch(m as THREE.MeshStandardMaterial); n++; }
    }
  });
  return n;
}
