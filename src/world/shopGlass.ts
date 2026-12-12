// Real shops behind the glass of the photo-rebuilt and civic buildings (their glass is geometry with glassMat, not
// the generic facade shader, which does the same in buildings.ts shopRoom). A small map of the town says, every 2 m,
// which shop is there (its interior tile), the ground height and which way its front faces; the glass shader
// interior-maps a 4 m wide room behind ground-floor glass that faces the same way as a real shop at that spot.
// Interiors: open-licence photos baked by tools/bake-shop-interiors.mjs (credits in README).
import * as THREE from 'three';
import type { World } from './data';
import type { Terrain } from './ground';
import { nightUniforms } from './lighting';

/** The place list's kinds -> the interior atlas's kinds (tools/bake-shop-interiors.mjs). */
export const INTERIOR_KIND: Record<string, string> = {
  cafe: 'cafe', bakery: 'cafe', pastry: 'cafe', 'ice cream': 'cafe', confectionery: 'cafe',
  restaurant: 'restaurant', 'fast food': 'restaurant', 'food court': 'restaurant',
  bar: 'bar', pub: 'bar', nightclub: 'bar', wine: 'bar', alcohol: 'bar',
  clothes: 'clothes', shoes: 'clothes', boutique: 'clothes', fashion: 'clothes', bag: 'clothes', 'household linen': 'clothes', fabric: 'clothes',
  supermarket: 'supermarket', convenience: 'supermarket', greengrocer: 'supermarket', butcher: 'supermarket', deli: 'supermarket', kiosk: 'supermarket', 'frozen food': 'supermarket',
  hairdresser: 'hairdresser', beauty: 'hairdresser', cosmetics: 'hairdresser', massage: 'hairdresser',
  jewelry: 'jewelry', optician: 'jewelry', watches: 'jewelry', 'mobile phone': 'jewelry', electronics: 'jewelry', computer: 'jewelry',
  bank: 'bank', 'estate agent': 'bank', insurance: 'bank', 'travel agency': 'bank', 'post office': 'bank', office: 'bank', dentist: 'bank', doctors: 'bank', clinic: 'bank',
  pharmacy: 'pharmacy', chemist: 'pharmacy', 'medical supply': 'pharmacy',
  toys: 'toys', gift: 'toys', books: 'toys', stationery: 'toys', 'variety store': 'toys', newsagent: 'toys', tobacco: 'toys', sports: 'toys',
  furniture: 'furniture', hardware: 'furniture', doityourself: 'furniture', 'interior decoration': 'furniture', houseware: 'furniture',
};
/** Kinds a shop with no known trade may show (not the restaurant / bank rooms). */
const GENERIC_INTERIOR = ['clothes', 'supermarket', 'toys', 'furniture', 'pharmacy', 'jewelry', 'hairdresser'];

/** An atlas tile for a shop of this kind (h: 0..1 picks among the kind's photos); unknown trades pick a generic one. */
export function interiorTile(tiles: Record<string, number[]> | undefined, kind: string | undefined, h: number): number {
  if (!tiles) return 0;
  let list = kind ? tiles[INTERIOR_KIND[kind] ?? ''] : undefined;
  if (!list?.length) {
    const pool = GENERIC_INTERIOR.flatMap((k) => tiles[k] ?? []);
    list = pool.length ? pool : [0];
  }
  return list[Math.min(list.length - 1, Math.floor(h * list.length))];
}

const blank = new THREE.DataTexture(new Uint16Array(4), 1, 1, THREE.RGBAFormat, THREE.HalfFloatType);
blank.needsUpdate = true;
export const shopGlassUniforms = {
  tShopMap: { value: blank as THREE.Texture },
  /** minx, minz, size x, size z (m); size 0 = no map yet (the shader skips). */
  uShopBox: { value: new THREE.Vector4(0, 0, 0, 0) },
  tShopInt0: { value: blank as THREE.Texture },
  tShopInt1: { value: blank as THREE.Texture },
};

const CELL = 2;
let started = false;
/** Once: bakes the shop map from the place list and loads the interior atlas. Safe to call from several builders. */
export async function buildShopMap(world: World, terrain: Terrain): Promise<void> {
  if (started) return;
  started = true;
  const get = async <T>(u: string): Promise<T | null> => { try { const r = await fetch(u); return r.ok ? ((await r.json()) as T) : null; } catch { return null; } };
  const [signs, interiors] = await Promise.all([
    get<{ signs: { id: number; edge: number; t: number; kind: string; w?: number }[] }>('/world/shop-signs.json'),
    get<{ tiles: Record<string, number[]> }>('/assets/textures/facade/interiors.json'),
  ]);
  if (!signs || !interiors) return;
  const byId = new Map(world.buildings.map((b) => [b.id, b]));
  type Spot = { x: number; z: number; nx: number; nz: number; half: number; tile: number };
  const spots: Spot[] = [];
  for (const s of signs.signs) {
    if (!INTERIOR_KIND[s.kind]) continue;   // trades with a photo only (not civic places, houses, landmarks)
    const b = byId.get(s.id); if (!b) continue;
    const n = b.pts.length / 2; if (s.edge >= n) continue;
    const j = (s.edge + 1) % n;
    const ax = b.pts[s.edge * 2], az = b.pts[s.edge * 2 + 1], bx = b.pts[j * 2], bz = b.pts[j * 2 + 1];
    const len = Math.hypot(bx - ax, bz - az); if (len < 0.5) continue;
    let a2 = 0;
    for (let i = 0; i < n; i++) { const k = (i + 1) % n; a2 += b.pts[i * 2] * b.pts[k * 2 + 1] - b.pts[k * 2] * b.pts[i * 2 + 1]; }
    const sgn = a2 > 0 ? 1 : -1, tx = (bx - ax) / len, tz = (bz - az) / len;
    const h = (s.id % 9973) / 9973;
    spots.push({ x: ax + (bx - ax) * s.t, z: az + (bz - az) * s.t, nx: tz * sgn, nz: -tx * sgn, half: Math.min(len / 2, Math.max(2.5, (s.w ?? 5) / 2 + 1.5)), tile: interiorTile(interiors.tiles, s.kind, h) });
  }
  if (!spots.length) return;
  let minx = Infinity, minz = Infinity, maxx = -Infinity, maxz = -Infinity;
  for (const p of spots) { minx = Math.min(minx, p.x); minz = Math.min(minz, p.z); maxx = Math.max(maxx, p.x); maxz = Math.max(maxz, p.z); }
  minx -= 12; minz -= 12; maxx += 12; maxz += 12;
  const W = Math.ceil((maxx - minx) / CELL), H = Math.ceil((maxz - minz) / CELL);
  const f = new Float32Array(W * H * 4);
  const best = new Float32Array(W * H).fill(1e9);
  for (const p of spots) {
    // a strip along the shop's front: its width either side, 3 m out in front, 1 m into the building
    const r = p.half + 3;
    const i0 = Math.max(0, Math.floor((p.x - r - minx) / CELL)), i1 = Math.min(W - 1, Math.floor((p.x + r - minx) / CELL));
    const k0 = Math.max(0, Math.floor((p.z - r - minz) / CELL)), k1 = Math.min(H - 1, Math.floor((p.z + r - minz) / CELL));
    for (let k = k0; k <= k1; k++) for (let i = i0; i <= i1; i++) {
      const cx = minx + (i + 0.5) * CELL - p.x, cz = minz + (k + 0.5) * CELL - p.z;
      const out = cx * p.nx + cz * p.nz, along = Math.abs(-cx * p.nz + cz * p.nx);
      if (out < -1.5 || out > 3 || along > p.half) continue;
      const c = k * W + i, dist = along + Math.abs(out);
      if (dist >= best[c]) continue;
      best[c] = dist;
      f[c * 4] = p.tile + 1;
      f[c * 4 + 1] = terrain.heightAt(p.x, p.z);
      f[c * 4 + 2] = Math.atan2(p.nx, p.nz);
      f[c * 4 + 3] = 1;
    }
  }
  const half = new Uint16Array(f.length);
  for (let i = 0; i < f.length; i++) half[i] = THREE.DataUtils.toHalfFloat(f[i]);
  const tex = new THREE.DataTexture(half, W, H, THREE.RGBAFormat, THREE.HalfFloatType);
  tex.magFilter = tex.minFilter = THREE.NearestFilter;
  tex.needsUpdate = true;
  shopGlassUniforms.tShopMap.value = tex;
  shopGlassUniforms.uShopBox.value.set(minx, minz, W * CELL, H * CELL);
  const load = (u: string) => new THREE.TextureLoader().loadAsync(u).then((t) => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; });
  const [t0, t1] = await Promise.all([load('/assets/textures/facade/interior0.jpg'), load('/assets/textures/facade/interior1.jpg')]).catch(() => [null, null]);
  if (t0 && t1) { shopGlassUniforms.tShopInt0.value = t0; shopGlassUniforms.tShopInt1.value = t1; }
}

/** Adds the shop interiors to a glass material (once; the program is shared by every glass colour). */
export function withShopInteriors(mat: THREE.MeshStandardMaterial): THREE.MeshStandardMaterial {
  mat.customProgramCacheKey = () => 'shopglass';
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, shopGlassUniforms, { uDay: nightUniforms.uDay, uNight: nightUniforms.uNight });
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vSGw; varying vec3 vSGn;')
      .replace('#include <fog_vertex>', `#include <fog_vertex>
{
  vec4 sgw = vec4(transformed, 1.0);
  #ifdef USE_INSTANCING
  sgw = instanceMatrix * sgw;
  #endif
  vSGw = (modelMatrix * sgw).xyz;
  vSGn = normalize(mat3(modelMatrix) * objectNormal);
}`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
varying vec3 vSGw; varying vec3 vSGn;
uniform sampler2D tShopMap; uniform vec4 uShopBox; uniform sampler2D tShopInt0; uniform sampler2D tShopInt1;
uniform float uDay; uniform float uNight;
// q: metres along the wall from the room's centre / above the floor; d: view ray (x along, y up, z into the room)
vec3 sgRoom(vec2 q, vec3 d, float hw, float tile, float mpp) {
  float depth = 3.0, ceil_ = 2.9;
  float tx = ((d.x > 0.0 ? hw : -hw) - q.x) / d.x;
  float ty = ((d.y > 0.0 ? ceil_ : 0.0) - q.y) / d.y;
  float tz = depth / d.z;
  float t = min(min(tx, ty), tz);
  vec3 h = vec3(q, 0.0) + d * t;
  float k = mod(tile, 16.0);
  vec2 cell = vec2(mod(k, 4.0), floor(k / 4.0));
  vec2 cuv = vec2((cell.x + 0.5) / 4.0, 1.0 - (cell.y + 0.5) / 4.0);   // TextureLoader flips Y
  vec3 avg = tile < 15.5 ? textureLod(tShopInt0, cuv, 8.0).rgb : textureLod(tShopInt1, cuv, 8.0).rgb;
  vec3 c;
  if (t == tz) {
    vec2 uv = clamp(vec2(h.x / (2.0 * hw) + 0.5, 1.0 - h.y / ceil_), 0.0, 1.0);
    vec2 auv = (cell + (8.0 + uv * 240.0) / 256.0) / 4.0;
    auv.y = 1.0 - auv.y;   // TextureLoader flips Y
    float lod = clamp(log2(max(mpp * 2.2 * 240.0 / (2.0 * hw), 1e-3)), 0.0, 4.0);
    c = tile < 15.5 ? textureLod(tShopInt0, auv, lod).rgb : textureLod(tShopInt1, auv, lod).rgb;
  } else if (t == ty) {
    c = d.y > 0.0 ? vec3(0.42) + vec3(0.45) * (1.0 - smoothstep(0.08, 0.14, abs(fract(h.z * 0.5) - 0.5))) : avg * 0.5;
  } else {
    c = mix(avg, vec3(0.6), 0.2) * 0.6;
  }
  return c * exp(-h.z * 0.12);
}`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
if (uShopBox.z > 0.0) {
  vec2 st = (vSGw.xz - uShopBox.xy) / uShopBox.zw;
  if (st.x > 0.0 && st.y > 0.0 && st.x < 1.0 && st.y < 1.0) {
    vec4 sm = texture2D(tShopMap, st);
    vec3 N = normalize(vSGn);
    float tile = floor(sm.r + 0.5) - 1.0, y = vSGw.y - sm.g;
    vec2 sn = vec2(sin(sm.b), cos(sm.b));
    if (sm.a > 0.5 && tile >= 0.0 && y > -0.6 && y < 3.6 && abs(N.y) < 0.3 && dot(normalize(N.xz), sn) > 0.6) {
      vec3 T = normalize(vec3(-N.z, 0.0, N.x));
      vec3 V = normalize(vSGw - cameraPosition);
      vec3 d = vec3(dot(V, T), V.y, -dot(V, N));
      if (d.z > 0.02) {
        float x = dot(vSGw, T), cx = (floor(x / 4.0) + 0.5) * 4.0;
        float mpp = max(length(dFdx(vSGw)), length(dFdy(vSGw)));
        vec3 ic = sgRoom(vec2(x - cx, max(y, 0.0)), d, 2.0, tile, mpp);
        float far = smoothstep(0.035, 0.12, mpp);   // far off: dark glass with a hint of the lit shop
        diffuseColor.rgb *= 0.3;
        totalEmissiveRadiance += mix(ic, vec3(0.07, 0.065, 0.06), far) * (0.55 * uDay + 1.8 * uNight);
      }
    }
  }
}`);
  };
  return mat;
}
