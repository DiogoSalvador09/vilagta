// Tree materials: MeshStandardMaterial patched in onBeforeCompile, so fog, shadows, the environment map
// and the tone mapping all behave like the rest of the town.
//  - wind: trunk bend (low frequency, gusts travelling across town) + leaf flutter (high frequency)
//  - foliage: spherical normals kept on both faces, wrap + back-light translucency, alpha that survives
//    mipmapping (alpha scaled by mip level), screen-door crossfade between near trees and impostors
//  - SSAO: postprocessing's NormalPass renders with an override material that would turn alpha cards into
//    solid quads. Tree materials opt out of the override and write their own normals in that pass.
import * as THREE from 'three';
import { LAMP_GLSL, bindNight } from '../lighting';
import { ATLAS } from './textures';

export const treeUniforms = {
  uTime: { value: 0 },
  /** xy = wind direction (world xz), z = strength, w = unused */
  uWind: { value: new THREE.Vector4(0.8, 0.6, 1, 0) },
  /** near trees fade out over [x, y] metres; impostors fade in over the same band */
  uFade: { value: new THREE.Vector2(150, 180) },
  uNormalPass: { value: 0 },
  uTexSize: { value: ATLAS },
  uTransl: { value: 0.55 },
};
{
  const d = new THREE.Vector2(0.8, 0.6).normalize();
  treeUniforms.uWind.value.set(d.x, d.y, 1, 0);
}

const COMMON_V = /* glsl */`
attribute vec3 aWind;
uniform float uTime; uniform vec4 uWind; uniform vec2 uFade;
varying float vFade;
varying vec3 vTreeWorld;
float treeHash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
`;

// Runs right after <begin_vertex>: displaces `transformed` in the instance's local space.
const WIND_V = /* glsl */`
{
#ifdef USE_INSTANCING
  vec3 tOrigin = instanceMatrix[3].xyz;
  mat3 tIM = mat3(instanceMatrix);
#else
  vec3 tOrigin = vec3(0.0);
  mat3 tIM = mat3(1.0);
#endif
  float tH = treeHash(tOrigin.xz);
  vec2 wd = uWind.xy;
  // gust fronts rolling across the town along the wind
  float wave = dot(tOrigin.xz, wd) * 0.016 - uTime * 0.9;
  float gust = 0.5 + 0.5 * sin(wave) * (0.6 + 0.4 * sin(wave * 0.43 + 1.7));
  gust *= gust;
  float sway = uWind.z * (0.25 + 1.1 * gust);
  float osc = sin(uTime * (0.9 + tH * 0.5) + tH * 6.283) * 0.45 + sin(uTime * 2.1 + tH * 3.0) * 0.15;
  vec3 wl = transpose(tIM) * vec3(wd.x, 0.0, wd.y);
  wl.y = 0.0;
  wl = normalize(wl + vec3(1e-5));
  vec3 perp = vec3(-wl.z, 0.0, wl.x);
  float bend = aWind.x;
  transformed += (wl * (sway * 0.85 + osc * 0.35) + perp * osc * 0.25) * bend;
  transformed.y -= bend * bend * sway * 0.1;
  // flutter: leaves shiver along their normal, a little up and down
  float fl = aWind.y * (0.35 + gust * 0.9) * uWind.z;
  float ph = aWind.z * 6.283 + tH * 17.0;
  transformed += objectNormal * sin(uTime * 7.5 + ph) * 0.045 * fl;
  transformed.y += sin(uTime * 5.3 + ph * 1.7) * 0.03 * fl;
#ifndef TREE_DEPTH
  vFade = clamp((distance(tOrigin.xz, cameraPosition.xz) - uFade.x) / (uFade.y - uFade.x), 0.0, 1.0);
#endif
}
`;

const COMMON_F = /* glsl */`
uniform float uNormalPass; uniform float uTexSize; uniform float uTransl;
varying float vFade;
varying vec3 vTreeWorld;
float ign(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
`;

// Alpha that keeps its coverage as the texture minifies (otherwise distant crowns go see-through).
const MAP_F = /* glsl */`
#ifdef USE_MAP
  vec4 sampledDiffuseColor = texture2D(map, vMapUv);
  {
    vec2 tdx = dFdx(vMapUv * uTexSize), tdy = dFdy(vMapUv * uTexSize);
    float tMip = max(0.0, 0.5 * log2(max(dot(tdx, tdx), dot(tdy, tdy))));
    sampledDiffuseColor.a *= 1.0 + tMip * 0.3;
  }
  diffuseColor *= sampledDiffuseColor;
#endif
`;

const DITHER_NEAR_F = /* glsl */`
if (ign(gl_FragCoord.xy) < vFade) discard;
`;

// Translucent leaves: sun seen through them, plus a soft wrap so the shaded side isn't dead.
export const LEAF_LIGHT = /* glsl */`
void RE_Direct_Leaf(const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight) {
  RE_Direct_Physical(directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight);
  float nl = dot(geometryNormal, directLight.direction);
  float wrap = max(0.0, (nl + 0.6) / 1.6) - max(0.0, nl);
  float back = pow(max(0.0, dot(-geometryViewDir, directLight.direction)), 4.0);
  float through = back * (0.35 + 0.65 * max(0.0, -nl));
  reflectedLight.directDiffuse += directLight.color * material.diffuseColor * (wrap * 0.3 + through * 0.9) * uTransl;
}
#undef RE_Direct
#define RE_Direct RE_Direct_Leaf
`;

export interface TreeMatOpts { leaf: boolean; near: boolean }

function patchVertex(s: { vertexShader: string }, depth: boolean) {
  s.vertexShader = s.vertexShader
    .replace('#include <common>', `#include <common>\n${depth ? '#define TREE_DEPTH\n' : ''}${COMMON_V}`)
    .replace('#include <begin_vertex>', `#include <begin_vertex>\n${depth ? 'vec3 objectNormal = vec3(normal);\n' : ''}${WIND_V}`)
    .replace('#include <project_vertex>', `#include <project_vertex>
#ifndef TREE_DEPTH
#ifdef USE_INSTANCING
  vTreeWorld = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz;
#else
  vTreeWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;
#endif
  if (vFade >= 0.999) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
#endif
`);
}

/** Near-tree material (bark or leaves). */
export function treeMaterial(o: TreeMatOpts, params: THREE.MeshStandardMaterialParameters): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, ...params });
  m.defines = { ...(m.defines ?? {}), TREE: '', ...(o.leaf ? { TREE_LEAF: '' } : {}) };
  m.allowOverride = false;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, treeUniforms);
    bindNight(s);
    patchVertex(s, false);
    let f = s.fragmentShader
      .replace('#include <common>', `#include <common>\n${COMMON_F}\n${LAMP_GLSL}`)
      .replace('#include <alphatest_fragment>', `#include <alphatest_fragment>\n${o.near ? DITHER_NEAR_F : ''}`);
    if (o.leaf) {
      f = f
        .replace('#include <map_fragment>', MAP_F)
        .replace('#include <normal_fragment_begin>', `float faceDirection = gl_FrontFacing ? 1.0 : -1.0;
vec3 normal = normalize(vNormal);
vec3 nonPerturbedNormal = normal;`)
        .replace('#include <lights_physical_pars_fragment>', `#include <lights_physical_pars_fragment>\n${LEAF_LIGHT}`)
        .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
reflectedLight.indirectSpecular *= 0.25; reflectedLight.directSpecular *= 0.5;`);
    }
    f = f
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
totalEmissiveRadiance += diffuseColor.rgb * lampLight(vTreeWorld) * ${o.leaf ? '0.5' : '0.7'};`)
      .replace(/}\s*$/, `
  if (uNormalPass > 0.5) gl_FragColor = vec4(normalize(normal) * 0.5 + 0.5, 1.0);
}`);
    s.fragmentShader = f;
  };
  return m;
}

/** Shadow-depth material that sways with the tree and cuts the leaf alpha the same way. */
export function treeDepthMaterial(leaf: boolean, map: THREE.Texture | null): THREE.MeshDepthMaterial {
  const m = new THREE.MeshDepthMaterial({ map: leaf ? map : null, alphaTest: leaf ? 0.5 : 0, side: THREE.DoubleSide });
  m.defines = { ...(m.defines ?? {}), TREE: '', ...(leaf ? { TREE_LEAF: '' } : {}) };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, treeUniforms);
    patchVertex(s, true);
    if (leaf) {
      s.fragmentShader = s.fragmentShader
        .replace('#include <common>', `#include <common>\nuniform float uTexSize;`)
        .replace('#include <map_fragment>', MAP_F);
    }
  };
  return m;
}

/** Plain textured material used to bake the impostor atlas (albedo × vertex AO, no lighting). */
export function bakeMaterial(map: THREE.Texture, leaf: boolean): THREE.MeshBasicMaterial {
  const m = new THREE.MeshBasicMaterial({ map, vertexColors: true, alphaTest: leaf ? 0.5 : 0, side: leaf ? THREE.DoubleSide : THREE.FrontSide, alphaToCoverage: leaf });
  m.defines = { TREE_BAKE: '', ...(leaf ? { TREE_LEAF: '' } : {}) };
  if (leaf) {
    m.onBeforeCompile = (s) => {
      s.uniforms.uTexSize = treeUniforms.uTexSize;
      s.fragmentShader = s.fragmentShader
        .replace('#include <common>', `#include <common>\nuniform float uTexSize;`)
        .replace('#include <map_fragment>', MAP_F);
    };
  }
  return m;
}

/**
 * Far impostors: one camera-facing (cylindrical) quad per tree, drawn from a baked atlas of the real
 * models. Lit with a pseudo-spherical normal built from the quad uv so they shade like the near crowns.
 * Instanced attributes: iPos (x, y, z, hash), iSize (width, height, atlas cell, forest flag), iTint (rgb).
 */
export function impostorMaterial(atlas: THREE.Texture, cols: number): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ map: atlas, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.9, metalness: 0 });
  m.defines = { TREE_IMPOSTOR: '' };
  m.allowOverride = false;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, treeUniforms, { uCols: { value: cols } });
    bindNight(s);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', `#include <common>
attribute vec4 iPos; attribute vec4 iSize; attribute vec3 iTint;
uniform vec2 uFade; uniform float uCols; uniform float uTime; uniform vec4 uWind;
varying float vFade; varying vec2 vLocal; varying vec3 vRightV; varying vec3 vUpV; varying vec3 vFwdV; varying vec3 vTint; varying vec3 vTreeWorld;`)
      .replace('#include <uv_vertex>', `#include <uv_vertex>
  vec2 qUv = uv;
  if (iPos.w > 0.5) qUv.x = 1.0 - qUv.x;
  vLocal = vec2(uv.x, uv.y);
  float cell = iSize.z;
  vMapUv = (vec2(mod(cell, uCols), floor(cell / uCols)) + qUv) / uCols;`)
      .replace('#include <beginnormal_vertex>', `
  vec3 bbC = iPos.xyz;
  vec3 toC = cameraPosition - bbC; toC.y = 0.0;
  float bbD = length(toC);
  vec3 bbF = toC / max(bbD, 1e-3);
  vec3 bbR = vec3(bbF.z, 0.0, -bbF.x);
  vec3 objectNormal = bbF;`)
      .replace('#include <begin_vertex>', `
  // forest thinning with distance: drop a growing share, enlarge the rest a little
  float thin = iSize.w > 0.5 ? smoothstep(450.0, 1600.0, bbD) * 0.6 : 0.0;
  float keep = step(thin, fract(iPos.w * 7.31));
  float grow = 1.0 + thin * 0.35;
  float sway = sin(uTime * 0.9 + iPos.w * 6.283) * 0.012 * uWind.z * position.y * position.y;
  vec3 transformed = bbC + bbR * (position.x * iSize.x * grow + sway * iSize.y) + vec3(0.0, position.y * iSize.y * grow, 0.0);
  vFade = clamp((bbD - uFade.x) / (uFade.y - uFade.x), 0.0, 1.0);
  vTint = iTint;
  vTreeWorld = transformed;`)
      .replace('#include <project_vertex>', `
  vec4 mvPosition = viewMatrix * vec4(transformed, 1.0);
  gl_Position = projectionMatrix * mvPosition;
  if (vFade <= 0.0 || keep < 0.5) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
  vRightV = (viewMatrix * vec4(bbR, 0.0)).xyz;
  vUpV = (viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz;
  vFwdV = (viewMatrix * vec4(bbF, 0.0)).xyz;`)
      .replace('#include <defaultnormal_vertex>', 'vec3 transformedNormal = (viewMatrix * vec4(objectNormal, 0.0)).xyz;')
      .replace('#include <worldpos_vertex>', `
#if defined( USE_ENVMAP ) || defined( DISTANCE ) || defined ( USE_SHADOWMAP ) || defined ( USE_TRANSMISSION ) || NUM_SPOT_LIGHT_COORDS > 0
  vec4 worldPosition = vec4(transformed, 1.0);
#endif`);
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>
uniform float uNormalPass; uniform float uTexSize; uniform float uTransl;
varying float vFade; varying vec2 vLocal; varying vec3 vRightV; varying vec3 vUpV; varying vec3 vFwdV; varying vec3 vTint; varying vec3 vTreeWorld;
float ign(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
${LAMP_GLSL}`)
      .replace('#include <map_fragment>', `
  vec4 bbTex = texture2D(map, vMapUv);
  // The atlas is premultiplied by coverage (cleared to transparent black): un-premultiply.
  diffuseColor.rgb *= bbTex.rgb / max(bbTex.a, 0.004) * vTint * 1.12;
  {
    vec2 tdx = dFdx(vMapUv * 2048.0), tdy = dFdy(vMapUv * 2048.0);
    float tMip = max(0.0, 0.5 * log2(max(dot(tdx, tdx), dot(tdy, tdy))));
    diffuseColor.a *= clamp(bbTex.a * (1.0 + tMip * 0.25) * 1.15, 0.0, 1.0);
  }`)
      .replace('#include <alphatest_fragment>', `#include <alphatest_fragment>
  if (ign(gl_FragCoord.xy) >= vFade) discard;`)
      .replace('#include <normal_fragment_begin>', `
  float faceDirection = 1.0;
  vec2 q = vLocal - vec2(0.5, 0.62);
  vec3 normal = normalize(normalize(vRightV) * q.x * 1.5 + normalize(vUpV) * (q.y * 1.3 + 0.12) + normalize(vFwdV) * 0.75);
  vec3 nonPerturbedNormal = normal;`)
      .replace('#include <lights_physical_pars_fragment>', `#include <lights_physical_pars_fragment>\n${LEAF_LIGHT}`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
reflectedLight.indirectSpecular *= 0.25; reflectedLight.directSpecular *= 0.5;`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
totalEmissiveRadiance += diffuseColor.rgb * lampLight(vTreeWorld) * 0.5;`)
      .replace(/}\s*$/, `
  if (uNormalPass > 0.5) gl_FragColor = vec4(normalize(normal) * 0.5 + 0.5, 1.0);
}`);
  };
  return m;
}
