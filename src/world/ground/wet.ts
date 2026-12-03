// The street in the rain (ground, sidewalks, kerbs, roads, road paint, Teófilo Braga's paving).
// - Wetness comes in over ~20 s, in spots first; porous stone and asphalt darken most, everything turns glossy.
// - Puddles grow over a minute where water collects (road gutters, flat sunken patches, never on slopes) and
//   ripple with rings where the drops land.
// - What wet ground mirrors: the rain clouds; the town itself, found by marching the mirrored ray through the
//   rain's top-down map of roofs, walls and balconies (rain/occlusion.ts) and shaded with last frame's picture
//   of that spot (sharp in puddles, blurred on the film); and the street lamps (GGX from each lamp head, which
//   stretches into the long streaks of a wet street at night).
// - Ground under roofs, arcades, balconies, awnings and café umbrellas stays dry (the same map).
// - Under the clouds the sun has no sharp highlight (its specular is widened while it rains).
// Uniforms: nightUniforms.uWet (the film, bound by bindNight) and rainUniforms (bindWet). Needs LAMP_GLSL first.
import * as THREE from 'three';
import { RAIN_LAMPS, rainUniforms } from '../rain/shared';

interface Shader { uniforms: Record<string, THREE.IUniform>; vertexShader: string; fragmentShader: string }

export function bindWet(s: Shader) {
  const r = rainUniforms;
  Object.assign(s.uniforms, {
    uPuddle: r.uPuddle, uRainTime: r.uRainTime, uRain: r.uRain,
    tRainOcc: r.tRainOcc, uRainOcc: r.uRainOcc, uRainOccFar: r.uRainOccFar,
    uRainLampP: r.uRainLampP, uRainLampC: r.uRainLampC,
    uRainSkyZ: r.uRainSkyZ, uRainSkyH: r.uRainSkyH, uRainWall: r.uRainWall,
    tRainPrev: r.tRainPrev, uRainPrevVP: r.uRainPrevVP, uRainPrevK: r.uRainPrevK,
  });
}

export const WET_GLSL = /* glsl */ `
#define WET_LAMPS ${RAIN_LAMPS}
uniform float uPuddle; uniform float uRainTime; uniform float uRain;
uniform highp sampler2D tRainOcc; uniform vec4 uRainOcc; uniform float uRainOccFar;
uniform vec3 uRainLampP[WET_LAMPS]; uniform vec3 uRainLampC[WET_LAMPS];
uniform vec3 uRainSkyZ; uniform vec3 uRainSkyH; uniform vec3 uRainWall;
uniform sampler2D tRainPrev; uniform mat4 uRainPrevVP; uniform float uRainPrevK;
// Set by a surface() where water gathers (road gutters along the kerb, the paving's drain): -1..1.
float gPuddleBias = 0.0;
// Set by a surface() on the joints between stones (calçada): they fill with water first.
float gJoint = 0.0;
// What wetSurface() made of this fragment: the water film (0..1) and standing water (0..1).
float gWetK = 0.0; float gPudK = 0.0;
// The flat (geometric) normal and how fast the shading normal turns across a pixel (wetSurface), so the lamps'
// highlight can ignore the stones' bumps and widen where a pixel spans many of them instead of sparkling.
vec3 gWetNg = vec3(0.0, 1.0, 0.0); float gWetNVar = 0.0;

vec2 wetH(vec2 p) { vec3 p3 = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973)); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.xx + p3.yz) * p3.zy); }
float wetN(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(wetH(i).x, wetH(i + vec2(1.0, 0.0)).x, f.x), mix(wetH(i + vec2(0.0, 1.0)).x, wetH(i + vec2(1.0, 1.0)).x, f.x), f.y);
}

// The rain map: uv of a world point, and the height of the highest thing there (roof, awning, ground).
vec2 wetUv(vec2 xz) { return vec2(0.5 + (xz.x - uRainOcc.x) / uRainOcc.z, 0.5 - (xz.y - uRainOcc.y) / uRainOcc.z); }
float wetTop(vec2 uv) { return uRainOcc.w - textureLod(tRainOcc, uv, 0.0).r * uRainOccFar; }

// 1 under a roof / awning / umbrella, 0 in the open (bilinear over the map's 0.375 m texels).
float wetCover(vec3 wp) {
  vec2 uv = wetUv(wp.xz);
  vec2 e = min(uv, 1.0 - uv);
  float inMap = smoothstep(0.0, 0.05, min(e.x, e.y));
  if (inMap <= 0.0) return 0.0;
  vec2 ts = vec2(textureSize(tRainOcc, 0));
  vec2 st = uv * ts - 0.5, i0 = floor(st), f = st - i0;
  vec2 b = (i0 + 0.5) / ts, o = 1.0 / ts;
  float c00 = smoothstep(0.4, 1.0, wetTop(b) - wp.y), c10 = smoothstep(0.4, 1.0, wetTop(b + vec2(o.x, 0.0)) - wp.y);
  float c01 = smoothstep(0.4, 1.0, wetTop(b + vec2(0.0, o.y)) - wp.y), c11 = smoothstep(0.4, 1.0, wetTop(b + o) - wp.y);
  return inMap * mix(mix(c00, c10, f.x), mix(c01, c11, f.x), f.y);
}

// Rings from drops landing on standing water at random times and places: two layers of cells, one drop per
// cell at a time, each ring a front and two crests fading as it spreads. Returns a slope (world x, z).
vec2 wetRipples(vec2 p, float t) {
  vec2 acc = vec2(0.0);
  for (int L = 0; L < 2; L++) {
    float sc = L == 0 ? 2.4 : 3.9;               // cells per metre
    vec2 q = p * sc + float(L) * 17.31;
    vec2 ip = floor(q);
    for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
      vec2 c = ip + vec2(float(i), float(j));
      vec2 h = wetH(c * 1.37 + float(L) * 5.1);
      float tt = t * (1.1 + 0.7 * h.x) + h.y;
      float ph = fract(tt);
      vec2 d = q - (c + 0.2 + 0.6 * wetH(c + floor(tt) * 3.17));
      float r = length(d);
      float x = (r - ph * 0.6) * 42.0;
      float env = (1.0 - ph) * (1.0 - ph) * smoothstep(-12.5, -6.0, x) * (1.0 - smoothstep(0.0, 1.6, x));
      acc += d / max(r, 1e-3) * sin(x) * env;
    }
  }
  return acc * 0.3;
}

// Darken, gloss, puddle and ripple a surface. wp world position, Ng geometric world normal, n shading world normal.
void wetSurface(vec3 wp, vec3 Ng, inout vec3 alb, inout float rough, inout vec3 n) {
  gWetK = 0.0; gPudK = 0.0;
  if (uWet < 0.002 && uPuddle < 0.002) return;
  vec2 p = wp.xz;
  float fp = max(length(dFdx(p)), length(dFdy(p)));
  float open = 1.0 - wetCover(wp);
  // Spots first, then the whole street; dries the same way.
  float spot = wetN(p * 1.9) * 0.6 + wetN(p * 6.1 + 4.0) * 0.4;
  float wet = smoothstep(spot * 0.5, spot * 0.5 + 0.3, uWet) * open;
  // Water fills the pores: rough stone and asphalt darken most (dark ones relatively more); a glossy film
  // that keeps a little of the stones' shape.
  float lum = dot(alb, vec3(0.2126, 0.7152, 0.0722));
  float por = smoothstep(0.3, 0.8, rough);
  alb *= mix(1.0, mix(0.58, 0.42, por) * mix(0.8, 1.0, smoothstep(0.05, 0.25, lum)), wet);
  rough = mix(rough, 0.13 + 0.14 * smoothstep(0.45, 1.0, rough), wet);
  n = normalize(mix(n, Ng, wet * 0.2));
  // The joints between the stones fill first: little dark mirrors around every stone.
  float jw = gJoint * wet;
  alb *= 1.0 - 0.35 * jw;
  rough = mix(rough, 0.08, jw);
  n = normalize(mix(n, Ng, jw));
  // Standing water: flat ground, in the low patches of a slow noise, more along gutters; grows while it rains.
  float flatG = smoothstep(0.985, 0.996, Ng.y);
  float lvl = wetN(p * 0.21 + 3.7) * 0.55 + wetN(p * 0.83 - 2.3) * 0.3 + wetN(p * 3.3) * 0.15 + gPuddleBias * 0.32;
  float th = 1.0 - 0.46 * uPuddle;
  float pud = smoothstep(th, th + 0.03, lvl) * flatG * open;
  float deep = smoothstep(th + 0.02, th + 0.14, lvl);
  alb *= mix(1.0, mix(0.72, 0.42, deep), pud);
  rough = mix(rough, 0.02, pud);
  n = normalize(mix(n, Ng, pud));
  // Rings where the drops land (only while it rains; gone where they'd be smaller than a pixel).
  float rip = uRain * pud * (1.0 - smoothstep(0.012, 0.045, fp));
  if (rip > 0.01) {
    vec2 r = wetRipples(p, uRainTime) * rip;
    n = normalize(n + vec3(r.x, 0.0, r.y));
  }
  gWetK = wet; gPudK = pud;
  gWetNg = Ng; gWetNVar = length(fwidth(n));
}

// What the wet ground mirrors along world direction R: the clouds instead of the clear photographed sky, and
// the town (last frame's picture of the spot the mirrored ray runs into, blurred by roughness).
vec3 wetReflect(vec3 env, vec3 wp, vec3 R, float rough, float NV) {
  vec3 lid = mix(uRainSkyZ, uRainSkyH, 1.0 - smoothstep(0.0, 0.55, max(R.y, 0.0)));
  vec3 c = mix(env, lid, uRain);
  // Looking down at it (a few % reflected, and mostly sky up there) the town needn't be traced.
  if (gWetK + gPudK < 0.02 || R.y < 0.003 || NV > 0.75) return c;
  float t = 0.35, tPrev = 0.0, hit = 0.0;
  for (int i = 0; i < 14; i++) {
    vec3 q = wp + R * t;
    vec2 uv = wetUv(q.xz);
    if (uv.x < 0.0 || uv.y < 0.0 || uv.x > 1.0 || uv.y > 1.0) break;
    if (q.y < wetTop(uv) - 0.2) { hit = 1.0; break; }
    tPrev = t; t *= 1.45;
  }
  vec3 q;
  if (hit > 0.5) {
    float a = tPrev, b = t;
    for (int i = 0; i < 4; i++) { float m = 0.5 * (a + b); vec3 qm = wp + R * m; if (qm.y < wetTop(wetUv(qm.xz)) - 0.2) b = m; else a = m; }
    q = wp + R * b;
  } else q = wp + R * 400.0;
  vec3 seen = hit > 0.5 ? uRainWall : c;
  vec4 cp = uRainPrevVP * vec4(q, 1.0);
  if (uRainPrevK > 0.5 && cp.w > 0.05) {
    vec2 su = cp.xy / cp.w * 0.5 + 0.5;
    vec2 e = min(su, 1.0 - su);
    float on = smoothstep(0.0, 0.06, min(e.x, e.y));
    // (lamp heads capped low in the mirror: with a lamp every 25 m a wet street at night was all glare)
    if (on > 0.0) seen = mix(seen, min(textureLod(tRainPrev, su, clamp(rough * 9.0, 0.0, 4.0)).rgb, vec3(1.3)), on);
  }
  return seen;
}

// Street lamps mirrored in the wet ground: GGX from each lamp head (a 0.25 m sphere), world space.
vec3 wetLamps(vec3 wp, vec3 N, vec3 V, float rough, vec3 f0) {
  vec3 acc = vec3(0.0);
  float NV = max(dot(N, V), 1e-3);
  // never sharper than a wet film (puddles a little sharper), and wider where the normal varies within the pixel
  float rs = max(rough, mix(0.24, 0.12, gPudK));
  rs = sqrt(rs * rs + min(0.2, 2.0 * gWetNVar * gWetNVar));
  float a0 = rs * rs;
  for (int i = 0; i < WET_LAMPS; i++) {
    vec3 C = uRainLampC[i];
    if (C.r + C.g + C.b <= 0.0) continue;
    vec3 L = uRainLampP[i] - wp;
    float d2 = dot(L, L), id = inversesqrt(d2);
    vec3 l = L * id;
    float NL = dot(N, l);
    if (NL <= 0.0) continue;
    float a = min(a0 + 0.125 * id, 1.0), a2 = a * a;
    vec3 H = normalize(l + V);
    float NH = max(dot(N, H), 0.0), VH = max(dot(V, H), 0.0);
    float dd = NH * NH * (a2 - 1.0) + 1.0;
    float D = a2 / (3.14159265 * dd * dd);
    float Vis = 0.5 / (NL * sqrt(NV * NV * (1.0 - a2) + a2) + NV * sqrt(NL * NL * (1.0 - a2) + a2));
    vec3 F = f0 + (1.0 - f0) * pow(1.0 - VH, 5.0);
    acc += C * (NL / d2) * D * Vis * F;
  }
  return acc;
}
`;

/** Code after #include <lights_fragment_maps>: what the wet ground mirrors, and the lamps in it. wp / nW are
 *  the GLSL names of the world position and the shading world normal. */
export function wetLights(wp: string, nW: string): string {
  return /* glsl */ `
#if defined( RE_IndirectSpecular )
if (gWetK + gPudK > 0.002 || uRain > 0.002) {
  vec3 wV = normalize(cameraPosition - ${wp});
  // mirrored off a smoothed normal: the stones' bumps and the ripples would break each lamp into glitter
  vec3 wNs = normalize(mix(${nW}, gWetNg, 0.6));
  vec3 wR = reflect(-wV, wNs);
  wR = normalize(mix(wR, wNs, pow4(material.roughness)));
  radiance = wetReflect(radiance, ${wp}, wR, material.roughness, dot(${nW}, wV));
  if (gWetK + gPudK > 0.002) reflectedLight.directSpecular += wetLamps(${wp}, normalize(mix(${nW}, gWetNg, 0.65)), wV, material.roughness, material.specularColorBlended) * 0.26 * smoothstep(0.0, 0.3, gWetK + gPudK);
}
#endif
`;
}

/** three's lights_fragment_begin with the sun's (and moon's) highlight widened while it rains: under the clouds
 *  there is no sharp sun to mirror. The street lamps' point lights and headlights light wet ground through a
 *  smoothed normal and no sharper than a wet film, so they lay a soft streak instead of a hot spot full of
 *  glitter (the stones' bumps and the ripples at puddle roughness made every lamp sparkle). Puddles keep their
 *  sharp mirror for the reflected town (wetLights, after this). */
export function wetLightsBegin(): string {
  const src = THREE.ShaderChunk.lights_fragment_begin;
  const n = 'vec3 geometryNormal = normal;';
  const a = '#if ( NUM_SUN_LIGHTS > 0 ) && defined( RE_Direct )', b = '#if ( NUM_RECT_AREA_LIGHTS > 0 ) && defined( RE_Direct_RectArea )';
  if (!src.includes(n) || !src.includes(a) || !src.includes(b)) return src;
  return src
    .replace(n, `float wetDK = clamp(gWetK + gPudK, 0.0, 1.0);
vec3 geometryNormal = normalize(mix(normal, normalize((viewMatrix * vec4(gWetNg, 0.0)).xyz), 0.6 * wetDK));
float wetRD0 = material.roughness;
material.roughness = mix(wetRD0, max(wetRD0, 0.22), wetDK);`)
    .replace(a, `float wetR0 = material.roughness;\nmaterial.roughness = mix(wetR0, max(wetR0, 0.6), uRain);\n${a}`)
    .replace(b, `material.roughness = wetRD0;\n${b}`);
}
