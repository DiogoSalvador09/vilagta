// Grass on the real lawns (vegetation/green.ts), around the camera, made of photoscanned tufts: Poly Haven's
// "Bermuda Grass 01" (CC0), repacked by tools/bake-vegetation.mjs into 8 cards of 30 x 15 cm (6 green, 2 with
// dried-out tufts for the summer-yellowed parts of a lawn).
// The lawns are cut into 4 m tiles; every frame the tiles near the camera that hold lawn and are in view are
// listed, and two instanced draws cover them: dense tiles (< 13 m, a card every 14 cm, half turned to the
// camera, bending in the middle) and sparse tiles (to 34 m, one card in four, wider, straight). Inside a dense tile the
// cards the sparse tiles do not have thin out on the way to 13 m while the others widen, so the hand-over is
// seamless; past ~27 m the cards sink into the painted lawn of the ground shader. Round the player (tiles
// < 9 m from the camera) a third draw adds a second, offset layer of cards, longer and turned further to the
// camera, so the lawn at your feet is twice as full; it shortens away to nothing between 6 and 9 m.
// Each card stands on the walkable surface (interact.ts height map: terrain, raised sidewalks, kerbs), only
// where the lawn map says lawn: its half-width never reaches past the lawn's edge (the card shows its middle
// part instead), so not one tuft overhangs a path, a kerb or a wall. Cards sway with the same gusts as the
// trees and are pressed down and aside by feet and wheels (interact.ts trample field).
import * as THREE from 'three';
import type { Terrain } from '../ground';
import type { GreenMap } from './green';
import { vegUniforms, VEG_VERT } from './interact';
import { treeUniforms, LEAF_LIGHT } from '../trees/materials';
import { LAMP_GLSL, bindNight } from '../lighting';

const T = 4;               // tile size (m)
const SP = 0.14;           // card spacing in dense tiles (m)
export const GRASS_R0 = 13, GRASS_R1 = 34;
const WIDEN = 1.6;         // sparse cards stand for four: this much wider
/** The near layer: tiles this close to the camera (m) get a second set of cards between the first. */
export const GRASS_NEAR = 9;
const MAX_DENSE = 128, MAX_SPARSE = 640, MAX_NEAR = 48;
/** Card size (m) and atlas layout: public/assets/vegetation/lawn_cards.json. */
export const CARD_W = 0.3, CARD_H = 0.15;
const CARDS_GREEN = 6;
/** A card's half-width stays this far inside the lawn's edge (m). */
export const GRASS_EDGE = 0.04;
/** Smallest half-width drawn (m): below it the card is culled. */
export const GRASS_MIN_HW = 0.02;
/** Lawn SDF a tile must reach to be listed (m). */
export const GRASS_SDF = -(GRASS_EDGE + GRASS_MIN_HW);

export function hash3(i: number, j: number, k: number): number {
  let h = Math.imul(i, 374761393) + Math.imul(j, 668265263) + Math.imul(k, 2147483647);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** Tile-local card positions (x, z in 0..T) and yaw seeds, identical for both levels: the sparse set is a subset. */
export function cardLayout(): { x: Float32Array; z: Float32Array; sub: Uint8Array; r: Float32Array } {
  const n = Math.round(T / SP);
  const x = new Float32Array(n * n), z = new Float32Array(n * n), sub = new Uint8Array(n * n), r = new Float32Array(n * n);
  for (let iz = 0; iz < n; iz++) for (let ix = 0; ix < n; ix++) {
    const k = iz * n + ix;
    x[k] = (ix + 0.5 + (hash3(ix, iz, 1) - 0.5) * 0.9) * SP;
    z[k] = (iz + 0.5 + (hash3(ix, iz, 2) - 0.5) * 0.9) * SP;
    sub[k] = ix % 2 === 0 && iz % 2 === 0 ? 1 : 0;
    r[k] = hash3(k, 7, 3);
  }
  return { x, z, sub, r };
}

/** The near layer's cards: one per cell like cardLayout, but round the cells' corners (between the first layer's
 * cards), wrapped into the tile. */
export function nearLayout(): { x: Float32Array; z: Float32Array; sub: Uint8Array; r: Float32Array } {
  const n = Math.round(T / SP), s = T / n;
  const x = new Float32Array(n * n), z = new Float32Array(n * n), sub = new Uint8Array(n * n), r = new Float32Array(n * n);
  for (let iz = 0; iz < n; iz++) for (let ix = 0; ix < n; ix++) {
    const k = iz * n + ix;
    x[k] = ((ix + 1 + (hash3(ix, iz, 21) - 0.5) * 0.8) * s) % T;
    z[k] = ((iz + 1 + (hash3(ix, iz, 22) - 0.5) * 0.8) * s) % T;
    r[k] = hash3(k, 17, 5);
  }
  return { x, z, sub, r };
}

/** level 0 = dense, 1 = sparse, 2 = near */
function tileGeometry(level: number, max: number): THREE.InstancedBufferGeometry {
  const sparse = level === 1;
  const L = level === 2 ? nearLayout() : cardLayout();
  const pos: number[] = [], card: number[] = [], idx: number[] = [];
  const rows = sparse ? [0, 1] : [0, 0.5, 1];
  for (let k = 0; k < L.x.length; k++) {
    if (sparse && !L.sub[k]) continue;
    const b = pos.length / 3;
    for (const t of rows) for (const s of [-1, 1]) { pos.push(s, t, 0); card.push(L.x[k], L.z[k], L.sub[k], L.r[k]); }
    for (let j = 0; j + 1 < rows.length; j++) {
      const a = b + j * 2;
      idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
  }
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  // Not read (the shader builds the normals), but without a normal attribute three.js shades flat.
  g.setAttribute('normal', new THREE.Float32BufferAttribute(new Float32Array(pos.length), 3));
  g.setAttribute('aCard', new THREE.Float32BufferAttribute(card, 4));
  g.setIndex(idx);
  const tiles = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4);
  tiles.setUsage(THREE.DynamicDrawUsage);
  g.setAttribute('iTile', tiles);
  g.instanceCount = 0;
  return g;
}

const GRASS_V_PARS = /* glsl */ `
attribute vec4 aCard;      // tile-local x, z (m), in the sparse subset, random
attribute vec4 iTile;      // tile origin x, z, variant 0..7
uniform sampler2D tGreen; uniform vec4 uGBox;
uniform float uTime; uniform vec4 uWind;
uniform vec4 uGrassLod;    // dense range, sparse range, level (0 dense, 1 sparse, 2 near), widen
varying vec3 vGTint; varying float vGAo; varying vec3 vGWorld; varying vec2 vCardUv;
float gH(vec2 p) { vec3 p3 = fract(vec3(p.xyx) * .1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
${VEG_VERT}
`;

const GRASS_V_MAIN = /* glsl */ `
vec3 gPos; vec3 objectNormal; float gCull = 0.0;
{
  // tile variant: mirror + quarter turns, so neighbouring tiles never repeat
  vec2 lp = aCard.xy;
  float v = iTile.z;
  if (v >= 4.0) lp.x = ${T.toFixed(1)} - lp.x;
  vec2 c = lp - ${(T / 2).toFixed(1)};
  float rot = mod(v, 4.0);
  if (rot > 0.5 && rot < 1.5) c = vec2(-c.y, c.x); else if (rot > 1.5 && rot < 2.5) c = -c; else if (rot > 2.5) c = vec2(c.y, -c.x);
  vec2 wp = iTile.xy + ${(T / 2).toFixed(1)} + c;
  float r1 = gH(wp * 7.31), r2 = gH(wp * 3.17 + 11.0), r3 = gH(wp * 1.73 + 5.0);
  vec4 gr = textureLod(tGreen, (wp - uGBox.xy) / uGBox.zw, 0.0);
  float sdf = (gr.r * 255.0 - 128.0) / 32.0;
  float lush = gr.g;
  float hOk;
  float base = vegHeight(wp, hOk);
  float dist = distance(vec3(wp.x, base, wp.y), cameraPosition);
  float nearL = step(1.5, uGrassLod.z);
  float far = 1.0 - smoothstep(uGrassLod.y - 7.0, uGrassLod.y, dist);
  float thin = smoothstep(uGrassLod.x - 5.0, uGrassLod.x - 0.5, dist);
  // the near layer's cards shorten away to nothing on the way out of their ring
  float keep = mix(mix(1.0, aCard.z, thin), 1.0 - smoothstep(${(GRASS_NEAR - 3).toFixed(1)}, ${(GRASS_NEAR - 0.2).toFixed(1)}, dist), nearL);
  // ...and are the lawn's longer tufts
  float scale = mix(0.85, 1.15, r1) * mix(0.85, 1.08, lush) * mix(1.0, mix(1.02, 1.38, r2), nearL);
  // half-width: the card's, wider for the sparse stand-ins, but never past the lawn's edge (the card then
  // shows its middle part)
  float hw = ${(CARD_W / 2).toFixed(3)} * scale * mix(1.0, uGrassLod.w, thin * aCard.z);
  float hwc = min(hw, max(0.0, -sdf - ${GRASS_EDGE.toFixed(3)}));
  float crop = hwc / hw;
  // mown edge: shorter towards the kerb
  float size = far * keep * hOk * step(${GRASS_MIN_HW.toFixed(3)}, hwc);
  float H = ${CARD_H.toFixed(3)} * scale * mix(0.6, 1.0, smoothstep(0.0, 0.35, -sdf)) * size;
  // facing: random, half way to the camera (more cover per card, no rows); the near layer further
  float yaw = aCard.w * 6.2831853;
  vec2 rs = vec2(cos(yaw), sin(yaw));
  vec2 vd = normalize(wp - cameraPosition.xz + 1e-4);
  vec2 sd2 = normalize(mix(rs, vec2(-vd.y, vd.x) * sign(dot(rs, vec2(-vd.y, vd.x)) + 1e-4), mix(0.5, 0.72, nearL)));
  vec3 side = vec3(sd2.x, 0.0, sd2.y);
  vec2 fwd = vec2(-sd2.y, sd2.x);
  // bend: own lean + the trees' gust fronts + a flicker + feet and wheels
  vec2 lean = fwd * mix(0.1, 0.45, r3) * H * sign(r2 - 0.5);
  vec2 wd = uWind.xy;
  float wave = dot(wp, wd) * 0.016 - uTime * 0.9;
  float gust = 0.5 + 0.5 * sin(wave) * (0.6 + 0.4 * sin(wave * 0.43 + 1.7));
  gust *= gust;
  float flick = sin(uTime * (2.4 + r1 * 1.6) + r2 * 6.283 + dot(wp, vec2(0.71, 0.43)) * 2.3);
  vec2 wind = wd * uWind.z * (0.05 + 0.22 * gust + flick * 0.05) * H * 2.0;
  vec2 P = vegTrample(wp);
  // a foot bends the tufts over, it doesn't mow them: the trail behind you stays a lawn (tips >= 0.55 H up)
  vec2 bend = lean + wind + P * H * 1.15;
  float bl = length(bend), maxB = H * 0.83;
  if (bl > maxB) { bend *= maxB / bl; bl = maxB; }
  float tipY = sqrt(max(H * H - bl * bl, H * H * 0.03));
  float t = position.y;
  vec3 P0 = vec3(wp.x, base, wp.y);
  vec3 P1 = P0 + vec3(bend.x * 0.15, tipY * 0.6, bend.y * 0.15);
  vec3 P2 = P0 + vec3(bend.x, tipY, bend.y);
  vec3 cp = mix(mix(P0, P1, t), mix(P1, P2, t), t);
  vec3 tang = normalize(mix(P1 - P0, P2 - P1, t) + vec3(0.0, 1e-4, 0.0));
  gPos = cp + side * position.x * hwc;
  vec3 fn = normalize(cross(side, tang));
  if (dot(fn.xz, cameraPosition.xz - wp) < 0.0) fn = -fn;
  // a lawn shades like the lawn it is: normals mostly up, a little rounded across the card
  objectNormal = normalize(fn * 0.4 + vec3(0.0, 0.85, 0.0) + side * position.x * 0.2);
  // atlas: 2 x 4 cards; the dried-out ones where the lawn is less lush
  float dryP = 0.08 + 0.75 * smoothstep(0.55, 0.12, lush);
  float id = r3 < dryP ? ${CARDS_GREEN.toFixed(1)} + step(0.5, r2) : floor(fract(r2 * 7.7 + r1 * 3.1) * ${CARDS_GREEN.toFixed(1)});
  float col = mod(id, 2.0), row = floor(id / 2.0);
  vCardUv = vec2((col + 0.5 + position.x * 0.5 * crop) * 0.5, 1.0 - (row + 1.0 - t) * 0.25);
  // tint: lushness, patches of a lawn watered unevenly
  vec3 tint = mix(vec3(1.06, 0.98, 0.8), vec3(0.9, 1.04, 0.9), smoothstep(0.1, 0.6, lush));
  tint *= mix(0.84, 1.12, gH(floor(wp * 1.3) + 0.5)) * mix(0.93, 1.07, r1);
  vGTint = tint;
  vGAo = mix(0.6, 1.0, smoothstep(0.0, 0.75, t)) * mix(0.85, 1.0, 1.0 - length(P) * 0.6);
  vGWorld = gPos;
  gCull = size < 0.03 ? 1.0 : 0.0;
}
`;

let cardsTex: THREE.Texture | null = null;
function cardsTexture(): THREE.Texture {
  if (cardsTex) return cardsTex;
  const t = new THREE.TextureLoader().load('/assets/vegetation/lawn_cards.webp');
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  cardsTex = t;
  return t;
}

const LEVEL_NAME = ['dense', 'sparse', 'near'];

function grassMaterial(green: GreenMap, level: number, normalPass: { value: number }): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8, metalness: 0, side: THREE.DoubleSide, alphaTest: 0.5 });
  m.allowOverride = false;
  m.defines = { GRASS: '' };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, vegUniforms, {
      uTime: treeUniforms.uTime, uWind: treeUniforms.uWind, uTransl: treeUniforms.uTransl, uNormalPass: normalPass,
      tGreen: { value: green.tex }, uGBox: { value: new THREE.Vector4(green.box.minx, green.box.minz, green.w, green.h) },
      uGrassLod: { value: new THREE.Vector4(GRASS_R0, GRASS_R1, level, WIDEN) },
      tCards: { value: cardsTexture() },
    });
    bindNight(s);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', `#include <common>\n${GRASS_V_PARS}`)
      .replace('#include <beginnormal_vertex>', GRASS_V_MAIN)
      .replace('#include <begin_vertex>', 'vec3 transformed = gPos;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nif (gCull > 0.5) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>
uniform float uTransl; uniform float uNormalPass; uniform sampler2D tCards;
varying vec3 vGTint; varying float vGAo; varying vec3 vGWorld; varying vec2 vCardUv;
${LAMP_GLSL}`)
      .replace('#include <map_fragment>', `{
  vec4 tc = texture2D(tCards, vCardUv);
  // keep the tufts' coverage in the small mip levels (alpha-tested foliage thins out with distance otherwise)
  vec2 du = dFdx(vCardUv * 1024.0), dv = dFdy(vCardUv * 1024.0);
  float lod = 0.5 * log2(max(max(dot(du, du), dot(dv, dv)), 1e-8));
  tc.a *= 1.0 + max(0.0, lod) * 0.28;
  diffuseColor *= tc;
}`)
      .replace('#include <color_fragment>', 'diffuseColor.rgb *= vGTint * vGAo;')
      .replace('#include <normal_fragment_begin>', `float faceDirection = gl_FrontFacing ? 1.0 : -1.0;
vec3 normal = normalize(vNormal);
vec3 nonPerturbedNormal = normal;`)
      .replace('#include <lights_physical_pars_fragment>', `#include <lights_physical_pars_fragment>\n${LEAF_LIGHT}`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
reflectedLight.indirectSpecular *= 0.3; reflectedLight.directSpecular *= 0.6;`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
totalEmissiveRadiance += diffuseColor.rgb * lampLight(vGWorld) * 0.6;`)
      .replace(/}\s*$/, `
  if (uNormalPass > 0.5) gl_FragColor = vec4(normalize(normal) * 0.5 + 0.5, 1.0);
}`);
  };
  m.customProgramCacheKey = () => `grass-cards-${LEVEL_NAME[level]}`;
  return m;
}

export interface Grass {
  group: THREE.Group;
  update(camera: THREE.Camera): void;
  /** Tiles and cards drawn last frame. */
  stats(): { dense: number; sparse: number; near: number; cards: number };
  /** For the placement tests: is (tx, tz) a lawn tile, and the tile size. */
  tiles: { has: Uint8Array; tw: number; th: number; size: number };
}

export function buildGrass(green: GreenMap, terrain: Terrain): Grass {
  const group = new THREE.Group();
  group.name = 'grass';
  const box = green.box;
  // ---- which 4 m tiles hold lawn deep enough for a card (a texel within one texel of a tile's border also
  // marks the neighbour)
  const tw = Math.ceil(green.w / T), th = Math.ceil(green.h / T);
  const has = new Uint8Array(tw * th);
  const thr = 128 + 32 * (GRASS_SDF + 0.05);
  for (let z = 0; z < green.h; z++) for (let x = 0; x < green.w; x++) {
    if (green.data[(z * green.w + x) * 4] >= thr) continue;
    const tx = Math.floor(x / T), tz = Math.floor(z / T), fx = x - tx * T, fz = z - tz * T;
    for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
      if ((dx < 0 && fx > 0) || (dx > 0 && fx < T - 1) || (dz < 0 && fz > 0) || (dz > 0 && fz < T - 1)) continue;
      const ax = tx + dx, az = tz + dz;
      if (ax >= 0 && az >= 0 && ax < tw && az < th) has[az * tw + ax] = 1;
    }
  }
  const tileY = new Float32Array(tw * th).fill(NaN);

  const normalPass = { value: 0 };
  const onBefore = (_r: THREE.WebGLRenderer, scene: THREE.Scene) => { normalPass.value = scene.overrideMaterial ? 1 : 0; };
  const mk = (level: number, max: number) => {
    const g = tileGeometry(level, max);
    const m = new THREE.Mesh(g, grassMaterial(green, level, normalPass));
    m.frustumCulled = false;
    m.castShadow = false; m.receiveShadow = true;
    m.name = `grass-${LEVEL_NAME[level]}`;
    if (level === 2) {
      // The second layer only adds colour: it leaves the depth buffer to the first (drawn after every opaque
      // object, it is still hidden behind feet, kerbs and the first layer's tufts). The screen-space AO reads
      // that depth, and a second set of camera-facing cards in it read as a deep crevice: the whole lawn round
      // the player went 40% darker and muddy.
      m.material.depthWrite = false;
      m.renderOrder = 1;
    }
    m.onBeforeRender = onBefore as unknown as THREE.Object3D['onBeforeRender'];
    group.add(m);
    // cards per tile: one quad per card, (rows - 1) * 2 triangles
    const perTile = g.index!.count / 3 / (level === 1 ? 2 : 4);
    return { mesh: m, geo: g, attr: g.getAttribute('iTile') as THREE.InstancedBufferAttribute, max, perTile };
  };
  const dense = mk(0, MAX_DENSE), sparse = mk(1, MAX_SPARSE), near = mk(2, MAX_NEAR);

  const frustum = new THREE.Frustum(), pv = new THREE.Matrix4(), b3 = new THREE.Box3();
  const list: { tx: number; tz: number; d: number }[] = [];
  let last = { dense: 0, sparse: 0, near: 0, cards: 0 };
  return {
    group,
    tiles: { has, tw, th, size: T },
    stats: () => last,
    update(camera: THREE.Camera) {
      const c = camera.position;
      pv.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
      frustum.setFromProjectionMatrix(pv);
      const R1 = GRASS_R1;
      const t0x = Math.max(0, Math.floor((c.x - R1 - box.minx) / T)), t1x = Math.min(tw - 1, Math.floor((c.x + R1 - box.minx) / T));
      const t0z = Math.max(0, Math.floor((c.z - R1 - box.minz) / T)), t1z = Math.min(th - 1, Math.floor((c.z + R1 - box.minz) / T));
      list.length = 0;
      for (let tz = t0z; tz <= t1z; tz++) for (let tx = t0x; tx <= t1x; tx++) {
        const k = tz * tw + tx;
        if (!has[k]) continue;
        const x0 = box.minx + tx * T, z0 = box.minz + tz * T;
        let y = tileY[k];
        if (Number.isNaN(y)) y = tileY[k] = terrain.heightAt(x0 + T / 2, z0 + T / 2);
        const dx = Math.max(x0 - c.x, 0, c.x - x0 - T), dz = Math.max(z0 - c.z, 0, c.z - z0 - T), dy = Math.max(0, c.y - y - 1.5);
        const d = Math.hypot(dx, dz, dy);
        if (d > R1) continue;
        b3.min.set(x0, y - 1.5, z0); b3.max.set(x0 + T, y + 1.8, z0 + T);
        if (!frustum.intersectsBox(b3)) continue;
        list.push({ tx, tz, d });
      }
      list.sort((a, b) => a.d - b.d);   // front to back: the near cards hide the far ones early
      let nd = 0, ns = 0, nn = 0;
      const da = dense.attr.array as Float32Array, sa = sparse.attr.array as Float32Array, na = near.attr.array as Float32Array;
      for (const t of list) {
        const v = Math.floor(hash3(t.tx, t.tz, 9) * 8);
        const x0 = box.minx + t.tx * T, z0 = box.minz + t.tz * T;
        if (t.d < GRASS_R0) {
          if (nd < dense.max) { da.set([x0, z0, v, 0], nd * 4); nd++; }
          if (t.d < GRASS_NEAR && nn < near.max) { na.set([x0, z0, (v + 3) % 8, 0], nn * 4); nn++; }
        } else if (ns < sparse.max) { sa.set([x0, z0, v, 0], ns * 4); ns++; }
      }
      for (const [L, n] of [[dense, nd], [sparse, ns], [near, nn]] as const) {
        L.geo.instanceCount = n;
        L.mesh.visible = n > 0;
        if (n > 0) { L.attr.clearUpdateRanges(); L.attr.addUpdateRange(0, n * 4); L.attr.needsUpdate = true; }
      }
      last = { dense: nd, sparse: ns, near: nn, cards: nd * dense.perTile + ns * sparse.perTile + nn * near.perTile };
    },
  };
}
