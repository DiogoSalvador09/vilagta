// Shrubs where the real ground has them:
//  - the pinewoods and scrub (class map: the Mata Nacional das Dunas Litorais and its dunes): an understory of
//    lentisk, juniper, white broom and low cushions, in thickets and open stretches, denser where the 2023
//    infrared sees shrubs between the crowns, none on the bare sand it sees there (firebreaks, clearings,
//    blowouts) nor on tracks, paths, roads or round buildings. Leaf-card bushes from the trees' own foliage
//    atlas and material (trees/models.ts bush()), so they light, sway and shade like the pines above them.
//  - town, where the infrared sees shrub cover (vegetation/green.ts, B channel) off the lawns: dense hedge
//    bushes in the parks and gardens, with clumps of Poly Haven's photoscanned gazania (CC0, baked by
//    tools/bake-shrubs.mjs), the Algarve's bedding flower, in the sunny beds; low grey-green scrub on the
//    unpaved plots and the marsh's edge.
// Placed lazily per 32 m cell (deterministic: a cell always grows the same bushes) and drawn round the camera,
// shrinking away at the edge of their range.
import * as THREE from 'three';
import type { World } from '../data';
import type { Terrain } from '../ground';
import type { GreenMap } from './green';
import type { Trees } from '../trees';
import { paintClasses } from '../ground/masks';
import { treeMaterial, treeDepthMaterial, treeUniforms } from '../trees/materials';
import { bush, type BushParams } from '../trees/models';
import { Cell } from '../trees/textures';

interface Lod { verts: number; tris: number; pos: number; nrm: number; uv: number; aux: number; idx: number; count: number }
interface Variant { name: string; height: number; radius: number; lods: Lod[] }
interface Model { texture: string; credit: string; bendMax: number; variants: Variant[] }

const CELL = 32;
const MOVE = 3;            // m of camera travel before the instances are refilled
const FADE = 14;           // m over which a kind shrinks away at the end of its range
const WILD_STEP = 2.5, TOWN_STEP = 1.4;

/** The understory bushes (leaf cards from the foliage atlas). */
const BUSHES: { name: string; p: BushParams }[] = [
  { name: 'lentisk', p: { seed: 501, H: 1.3, R: 1.1, cards: 84, cardSize: 0.8, cells: [[Cell.Carob, 0.6], [Cell.Ficus, 0.4]], tint: [0.92, 0.96, 0.86] } },
  { name: 'juniper', p: { seed: 523, H: 1.8, R: 0.95, cards: 84, cardSize: 0.75, cells: [[Cell.StonePineDark, 0.7], [Cell.Carob, 0.3]] } },
  { name: 'broom', p: { seed: 547, H: 1.6, R: 1.15, cards: 68, cardSize: 0.85, cells: [[Cell.Olive, 1]], tint: [0.9, 0.94, 0.84] } },
  { name: 'cushion', p: { seed: 569, H: 0.55, R: 0.65, cards: 32, cardSize: 0.45, cells: [[Cell.Olive, 0.6], [Cell.Carob, 0.4]], tint: [0.88, 0.93, 0.82] } },
  // town beds and hedges: pittosporum / myrtle, dense and glossy
  { name: 'hedge', p: { seed: 587, H: 1.05, R: 0.75, cards: 64, cardSize: 0.6, cells: [[Cell.Ficus, 0.6], [Cell.Broad, 0.4]] } },
];
const LENTISK = 0, JUNIPER = 1, BROOM = 2, CUSHION = 3, HEDGE = 4;
/** Ponta da Areia's dunes (Commons photos of its boardwalk): tall weeping white broom (Retama monosperma), silver
 *  grey-green, with big junipers and lentisks; 2-4 m, seen from further off than the Mata's understory. */
const RETAMA_P: BushParams = { seed: 611, H: 2.2, R: 1.3, cards: 96, cardSize: 0.95, cells: [[Cell.Olive, 0.75], [Cell.MaritimePine, 0.25]], tint: [0.93, 0.98, 0.9] };
const DUNE_STEP = 2.6, DUNE_RANGE = 120;
/** The north's hills round Castro Marim and Ayamonte (world/norte.ts): the barrocal's scrub of lentisk, gum
 *  rockrose (esteva: dark, sticky, grey-green), rosemary and thyme cushions and the odd white broom. */
const ROCKROSE_P: BushParams = { seed: 631, H: 1.5, R: 0.95, cards: 80, cardSize: 0.7, cells: [[Cell.Olive, 0.7], [Cell.Carob, 0.3]], tint: [0.86, 0.9, 0.8] };
const HILL_STEP = 2.4, HILL_RANGE = 120;

/** Where else shrubs grow, with their own photo's shrub cover and ground: Ponta da Areia's dunes (world/ponta.ts)
 *  and, `hills`, the north's (world/norte.ts). */
export interface ShrubLand { box: { minx: number; minz: number; maxx: number; maxz: number }; veg(x: number, z: number): number; ground(x: number, z: number): number; hills?: boolean }

export interface Shrubs {
  group: THREE.Group;
  update(camera: THREE.Camera): void;
  /** Instances drawn at the last refill per kind name, and cells generated so far. */
  stats(): { drawn: Record<string, number>; cells: number };
  /** Test hook: the plants of the 32 m cell holding (x, z): [x, z, kind, scale]. */
  cellAt(x: number, z: number): number[][];
}

const hash = (a: number, b: number, c: number) => {
  let h = Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263) + Math.imul(c | 0, 2147483647);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
const vnoise = (x: number, z: number, seed: number) => {
  const ix = Math.floor(x), iz = Math.floor(z), fx = x - ix, fz = z - iz;
  const sx = fx * fx * (3 - 2 * fx), sz = fz * fz * (3 - 2 * fz);
  const a = hash(ix, iz, seed), b = hash(ix + 1, iz, seed), c = hash(ix, iz + 1, seed), d = hash(ix + 1, iz + 1, seed);
  return (a * (1 - sx) + b * sx) * (1 - sz) + (c * (1 - sx) + d * sx) * sz;
};

type Slot = { mesh: THREE.InstancedMesh; mat: Float32Array; col: Float32Array; n: number; cap: number };
/** One kind of plant: its levels of detail (1 or 2), where the lighter one takes over, and how far it shows. */
interface Kind { name: string; levels: Slot[]; lod1: number; range: number }

export async function buildShrubs(world: World, terrain: Terrain, green: GreenMap, trees: Trees, lands: ShrubLand[] = []): Promise<Shrubs | null> {
  const group = new THREE.Group();
  group.name = 'shrubs';
  const box = green.box;
  const onBefore = ((_r: THREE.WebGLRenderer, scene: THREE.Scene) => { treeUniforms.uNormalPass.value = scene.overrideMaterial ? 1 : 0; }) as unknown as THREE.Object3D['onBeforeRender'];
  const kinds: Kind[] = [];
  const slot = (geo: THREE.BufferGeometry, mat: THREE.Material, depth: THREE.Material, cap: number, name: string, shadow: boolean): Slot => {
    const mesh = new THREE.InstancedMesh(geo, mat, cap);
    const m = new Float32Array(cap * 16), c = new Float32Array(cap * 3).fill(1);
    mesh.instanceMatrix = new THREE.InstancedBufferAttribute(m, 16);
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.instanceColor = new THREE.InstancedBufferAttribute(c, 3);
    mesh.instanceColor.setUsage(THREE.DynamicDrawUsage);
    mesh.count = 0; mesh.visible = false;
    mesh.frustumCulled = false;
    mesh.castShadow = shadow; mesh.receiveShadow = true;
    mesh.customDepthMaterial = depth;
    mesh.onBeforeRender = onBefore;
    mesh.name = name;
    group.add(mesh);
    return { mesh, mat: m, col: c, n: 0, cap };
  };

  // ---- the understory: leaf-card bushes in the trees' own leaf material
  for (const B of BUSHES) {
    kinds.push({ name: B.name, levels: [slot(bush(B.p), trees.foliage.material, trees.foliage.depth, 2400, `shrubs-${B.name}`, true)], lod1: Infinity, range: 80 });
  }
  // ---- Ponta da Areia's dune scrub and the north's hill scrub (own kinds: bigger, drawn further)
  const wildKind = (name: string, p: BushParams, range: number) => { kinds.push({ name, levels: [slot(bush(p), trees.foliage.material, trees.foliage.depth, 2400, `shrubs-${name}`, true)], lod1: Infinity, range }); return kinds.length - 1; };
  let RETAMA = -1, JUN_D = -1, LEN_D = -1;
  if (lands.some((L) => !L.hills)) {
    RETAMA = wildKind('retama', RETAMA_P, DUNE_RANGE);
    JUN_D = wildKind('juniper-dune', BUSHES[JUNIPER].p, DUNE_RANGE);
    LEN_D = wildKind('lentisk-dune', BUSHES[LENTISK].p, DUNE_RANGE);
  }
  let LEN_H = -1, ROCK_H = -1, CUSH_H = -1, BROOM_H = -1;
  if (lands.some((L) => L.hills)) {
    LEN_H = wildKind('lentisk-hill', BUSHES[LENTISK].p, HILL_RANGE);
    ROCK_H = wildKind('rockrose', ROCKROSE_P, HILL_RANGE);
    CUSH_H = wildKind('cushion-hill', BUSHES[CUSHION].p, HILL_RANGE);
    BROOM_H = wildKind('broom-hill', BUSHES[BROOM].p, HILL_RANGE);
  }

  // ---- the town's flower beds: Poly Haven models
  let GAZ = -1, gazVariants = 0;
  try {
    const [j, b] = await Promise.all([fetch('/assets/vegetation/shrubs.json'), fetch('/assets/vegetation/shrubs.bin')]);
    if (!j.ok || !b.ok) throw new Error(`shrubs ${j.status} ${b.status}`);
    const man: { models: Record<string, Model> } = await j.json();
    const bin = await b.arrayBuffer();
    for (const [name, M] of Object.entries(man.models)) {
      const map = new THREE.TextureLoader().load(`/assets/vegetation/${M.texture}`);
      map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
      const leaf = treeMaterial({ leaf: true, near: false }, { map, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.82, metalness: 0 });
      const depth = treeDepthMaterial(true, map);
      const small = name === 'gazania';
      if (name === 'gazania') { GAZ = kinds.length; gazVariants = M.variants.length; }
      for (const v of M.variants) {
        const levels: Slot[] = [];
        for (let l = 0; l < (small ? 1 : 2); l++) {
          const L = v.lods[l];
          const g = new THREE.BufferGeometry();
          const nrm8 = new Int8Array(bin, L.nrm, L.verts * 4), uv16 = new Uint16Array(bin, L.uv, L.verts * 2), aux = new Uint8Array(bin, L.aux, L.verts * 4);
          const nrm = new Float32Array(L.verts * 3), uv = new Float32Array(L.verts * 2), col = new Float32Array(L.verts * 3), wind = new Float32Array(L.verts * 3);
          for (let i = 0; i < L.verts; i++) {
            nrm[i * 3] = nrm8[i * 4] / 127; nrm[i * 3 + 1] = nrm8[i * 4 + 1] / 127; nrm[i * 3 + 2] = nrm8[i * 4 + 2] / 127;
            uv[i * 2] = uv16[i * 2] / 65535; uv[i * 2 + 1] = uv16[i * 2 + 1] / 65535;
            col[i * 3] = col[i * 3 + 1] = col[i * 3 + 2] = aux[i * 4] / 255;
            wind[i * 3] = (aux[i * 4 + 1] / 255) * M.bendMax; wind[i * 3 + 1] = aux[i * 4 + 2] / 255; wind[i * 3 + 2] = aux[i * 4 + 3] / 255;
          }
          g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(bin, L.pos, L.verts * 3).slice(), 3));
          g.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
          g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
          g.setAttribute('color', new THREE.BufferAttribute(col, 3));
          g.setAttribute('aWind', new THREE.BufferAttribute(wind, 3));
          g.setIndex(new THREE.BufferAttribute(new Uint16Array(bin, L.idx, L.count).slice(), 1));
          g.computeBoundingSphere();
          levels.push(slot(g, leaf, depth, small ? 600 : l === 0 ? 400 : 1200, `shrubs-${name}-${v.name}-${l}`, l === 0));
        }
        kinds.push({ name: `${name}-${v.name}`, levels, lod1: small ? Infinity : 20, range: small ? 26 : 70 });
      }
    }
  } catch (e) {
    console.warn('[shrubs] no Poly Haven flower models, beds without gazanias', e);
  }
  const maxRange = Math.max(...kinds.map((k) => k.range));

  // ---- where the pinewood/scrub floor is (2 m/px): everything else painted over it (roads and tracks at their
  // widths, buildings with their 7 m halo, parks, water...)
  const MPP = 2;
  const wildCv = paintClasses(world, box, MPP, (c) => (c === 'forest' || c === 'scrub' ? '#fff' : '#000'), true);
  const ww = wildCv.width, wh = wildCv.height;
  const wpx = wildCv.getContext('2d', { willReadFrequently: true })!.getImageData(0, 0, ww, wh).data;
  const wild = new Uint8Array(ww * wh);
  for (let i = 0; i < ww * wh; i++) wild[i] = wpx[i * 4];
  const wildAt = (x: number, z: number) => {
    const i = Math.floor((x - box.minx) / MPP), j = Math.floor((z - box.minz) / MPP);
    return i < 0 || j < 0 || i >= ww || j >= wh ? 0 : wild[j * ww + i] / 255;
  };
  // where the town's beds and gardens can be: parks and unpaved plots within 60 m of a building; not on the
  // paving round the buildings (their 7 m halo), streets, squares, car parks, marshes, beaches or fields
  const townCv = paintClasses(world, box, MPP, (c) => (c === 'park' ? '#fff' : c === 'base' ? '#808080' : '#000'), true);
  const nearCv = document.createElement('canvas');
  nearCv.width = ww; nearCv.height = wh;
  {
    const g = nearCv.getContext('2d')!;
    g.setTransform(1 / MPP, 0, 0, 1 / MPP, -box.minx / MPP, -box.minz / MPP);
    g.fillStyle = '#000'; g.fillRect(box.minx, box.minz, box.maxx - box.minx, box.maxz - box.minz);
    g.fillStyle = g.strokeStyle = '#fff'; g.lineWidth = 120; g.lineJoin = 'round';
    for (const b of world.buildings) {
      g.beginPath(); g.moveTo(b.pts[0], b.pts[1]);
      for (let i = 2; i < b.pts.length; i += 2) g.lineTo(b.pts[i], b.pts[i + 1]);
      g.closePath(); g.fill(); g.stroke();
    }
  }
  const tpx = townCv.getContext('2d', { willReadFrequently: true })!.getImageData(0, 0, ww, wh).data;
  const npx = nearCv.getContext('2d', { willReadFrequently: true })!.getImageData(0, 0, ww, wh).data;
  const town = new Uint8Array(ww * wh);
  for (let i = 0; i < ww * wh; i++) town[i] = npx[i * 4] > 127 ? (tpx[i * 4] > 190 ? 2 : tpx[i * 4] > 64 ? 1 : 0) : 0;
  /** 2 = a park or garden, 1 = an unpaved plot, 0 = neither. */
  const townAt = (x: number, z: number) => {
    const i = Math.floor((x - box.minx) / MPP), j = Math.floor((z - box.minz) / MPP);
    return i >= 0 && j >= 0 && i < ww && j < wh ? town[j * ww + i] : 0;
  };
  // green map texels (1 m): G crown cover, B shrub cover
  const gAt = (x: number, z: number, ch: number) => {
    const i = Math.floor(x - box.minx), j = Math.floor(z - box.minz);
    return i < 0 || j < 0 || i >= green.w || j >= green.h ? -1 : green.data[(j * green.w + i) * 4 + ch];
  };
  // trunks on a 4 m hash grid
  const TG = 4, trunkGrid = new Map<number, number[]>();
  const tk = (cx: number, cz: number) => (cx * 73856093) ^ (cz * 19349663);
  const T = trees.trunks;
  for (let i = 0; i < T.n; i++) {
    const k = tk(Math.floor(T.x[i] / TG), Math.floor(T.z[i] / TG));
    let l = trunkGrid.get(k); if (!l) trunkGrid.set(k, (l = [])); l.push(i);
  }
  const nearTrunk = (x: number, z: number, r: number) => {
    const cx = Math.floor(x / TG), cz = Math.floor(z / TG);
    for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) for (const i of trunkGrid.get(tk(cx + dx, cz + dz)) ?? []) {
      const ex = T.x[i] - x, ez = T.z[i] - z;
      if (ex * ex + ez * ez < r * r) return true;
    }
    return false;
  };

  // ---- lazy placement per cell: [x, y, z, yaw, scale, height scale, kind, r, g, b]
  const STRIDE = 10;
  const cells = new Map<number, Float32Array>();
  const ck = (cx: number, cz: number) => cx * 92821 + cz;
  const gen = (cx: number, cz: number): Float32Array => {
    const out: number[] = [];
    const x0 = cx * CELL, z0 = cz * CELL;
    const push = (x: number, z: number, yaw: number, s: number, sy: number, k: number, r: number, g: number, b: number) =>
      out.push(x, terrain.heightAt(x, z) - 0.04 * s, z, yaw, s, sy, k, r, g, b);
    // pinewood / scrub understory (grid points whose corner lies in this cell belong to it)
    for (let iz = Math.ceil(z0 / WILD_STEP); iz * WILD_STEP < z0 + CELL; iz++) for (let ix = Math.ceil(x0 / WILD_STEP); ix * WILD_STEP < x0 + CELL; ix++) {
      const x = (ix + 0.1 + hash(ix, iz, 1) * 0.8) * WILD_STEP, z = (iz + 0.1 + hash(ix, iz, 2) * 0.8) * WILD_STEP;
      if (wildAt(x, z) < 0.5) continue;
      const crown = gAt(x, z, 1), shrub = gAt(x, z, 2);
      if (crown < 0) continue;
      // the bare sand the photo sees between the crowns: left bare
      if (crown < 70 && shrub < 40) continue;
      // thickets and open stretches; thick where the photo sees shrubs
      const patch = vnoise(x / 13, z / 13, 5) * 0.65 + vnoise(x / 5, z / 5, 6) * 0.35;
      const keep = shrub >= 40 ? 0.85 : 0.1 + 0.8 * Math.min(1, Math.max(0, (patch - 0.3) / 0.45));
      if (hash(ix, iz, 3) > keep) continue;
      if (nearTrunk(x, z, 1.2)) continue;
      const r = hash(ix, iz, 4);
      const k = shrub >= 40 ? (r < 0.4 ? LENTISK : r < 0.7 ? JUNIPER : BROOM) : (r < 0.28 ? LENTISK : r < 0.46 ? JUNIPER : r < 0.62 ? BROOM : CUSHION);
      const s = 0.7 + 0.6 * hash(ix, iz, 5) * (0.6 + 0.4 * patch);
      const t = 0.9 + 0.18 * hash(ix, iz, 8);
      push(x, z, hash(ix, iz, 6) * Math.PI * 2, s, 0.85 + 0.3 * hash(ix, iz, 7), k, t, t * (0.97 + 0.06 * hash(ix, iz, 9)), t * 0.96);
    }
    // gardens, beds and hedges in town: the infrared's shrub cover, off the lawns
    for (let iz = Math.ceil(z0 / TOWN_STEP); iz * TOWN_STEP < z0 + CELL; iz++) for (let ix = Math.ceil(x0 / TOWN_STEP); ix * TOWN_STEP < x0 + CELL; ix++) {
      const x = (ix + 0.2 + hash(ix, iz, 11) * 0.6) * TOWN_STEP, z = (iz + 0.2 + hash(ix, iz, 12) * 0.6) * TOWN_STEP;
      const shrub = gAt(x, z, 2);
      if (shrub < 100) continue;
      const where = townAt(x, z);
      if (!where || green.lawn(x, z) < 0.35 || nearTrunk(x, z, 0.8)) continue;
      const crown = gAt(x, z, 1), r = hash(ix, iz, 13);
      const t = 0.85 + 0.2 * hash(ix, iz, 18);
      if (where === 1) {
        // unpaved plots and the marsh's edge: low grey-green scrub, a bush here and there
        if (hash(ix, iz, 22) > 0.5) continue;
        const k = r < 0.55 ? CUSHION : r < 0.8 ? BROOM : HEDGE;
        const s = k === CUSHION ? 0.8 + 0.5 * hash(ix, iz, 17) : 0.55 + 0.35 * hash(ix, iz, 17);
        push(x, z, hash(ix, iz, 19) * 6.283, s, 0.85 + 0.3 * hash(ix, iz, 21), k, t, t, t * 0.95);
      } else if (GAZ >= 0 && crown < 60 && r < 0.3) {
        // a clump of gazanias in a sunny bed
        for (let k = 0; k < 3; k++) {
          const a = hash(ix, iz, 20 + k) * Math.PI * 2, d = 0.12 + 0.25 * hash(ix, iz, 30 + k);
          const s = 1.1 + 0.5 * hash(ix, iz, 50 + k);
          push(x + Math.cos(a) * d, z + Math.sin(a) * d, hash(ix, iz, 40 + k) * 6.283, s, 1, GAZ + (Math.floor(hash(ix, iz, 60 + k) * gazVariants) % gazVariants), 1, 1, 1);
        }
      } else {
        // garden beds and hedges
        const s = 0.6 + 0.5 * (shrub / 255) * (0.7 + 0.6 * hash(ix, iz, 17));
        push(x, z, hash(ix, iz, 19) * 6.283, s, 0.9 + 0.25 * hash(ix, iz, 21), HEDGE, t, t, t * 0.95);
      }
    }
    for (const L of lands) {
      const pb = L.box;
      if (!(x0 + CELL > pb.minx && x0 < pb.maxx && z0 + CELL > pb.minz && z0 < pb.maxz)) continue;
      if (!L.hills) {
        // Ponta da Areia: where its photo sees the dune scrub, thick in the thickets, single bushes at their edges
        for (let iz = Math.ceil(z0 / DUNE_STEP); iz * DUNE_STEP < z0 + CELL; iz++) for (let ix = Math.ceil(x0 / DUNE_STEP); ix * DUNE_STEP < x0 + CELL; ix++) {
          const x = (ix + 0.1 + hash(ix, iz, 41) * 0.8) * DUNE_STEP, z = (iz + 0.1 + hash(ix, iz, 42) * 0.8) * DUNE_STEP;
          const v = L.veg(x, z);
          if (v < 0.3) continue;
          const patch = vnoise(x / 9, z / 9, 43);
          const keep = Math.min(1, Math.max(0, (v - 0.3) / 0.45)) * (0.55 + 0.45 * patch);
          if (hash(ix, iz, 44) > keep) continue;
          const r = hash(ix, iz, 45);
          const k = r < 0.45 ? RETAMA : r < 0.75 ? JUN_D : LEN_D;
          const s = (k === RETAMA ? 0.9 : 1.1) + 0.9 * hash(ix, iz, 46) * (0.5 + 0.5 * v);
          const t = 0.88 + 0.2 * hash(ix, iz, 47);
          out.push(x, L.ground(x, z) - 0.06 * s, z, hash(ix, iz, 48) * 6.283, s, 0.85 + 0.3 * hash(ix, iz, 49), k, t, t * (0.97 + 0.06 * hash(ix, iz, 50)), t * 0.95);
        }
        continue;
      }
      // the north's hills: a clump of bushes on each patch of scrub the photo sees, bare ground between
      for (let iz = Math.ceil(z0 / HILL_STEP); iz * HILL_STEP < z0 + CELL; iz++) for (let ix = Math.ceil(x0 / HILL_STEP); ix * HILL_STEP < x0 + CELL; ix++) {
        const x = (ix + 0.1 + hash(ix, iz, 61) * 0.8) * HILL_STEP, z = (iz + 0.1 + hash(ix, iz, 62) * 0.8) * HILL_STEP;
        const v = L.veg(x, z);
        if (v < 0.2) continue;
        const keep = Math.min(1, (v - 0.2) / 0.5) * (0.6 + 0.4 * vnoise(x / 7, z / 7, 63));
        if (hash(ix, iz, 64) > keep || nearTrunk(x, z, 2.2)) continue;
        const r = hash(ix, iz, 65);
        const k = r < 0.36 ? LEN_H : r < 0.72 ? ROCK_H : r < 0.9 ? CUSH_H : BROOM_H;
        const s = (k === CUSH_H ? 1.15 : 0.8) + 0.6 * hash(ix, iz, 66) * (0.5 + 0.5 * v);
        const t = 0.86 + 0.2 * hash(ix, iz, 67);
        out.push(x, L.ground(x, z) - 0.06 * s, z, hash(ix, iz, 68) * 6.283, s, 0.85 + 0.3 * hash(ix, iz, 69), k, t, t * (0.97 + 0.05 * hash(ix, iz, 70)), t * 0.93);
      }
    }
    return Float32Array.from(out);
  };
  const cellOf = (cx: number, cz: number) => {
    const k = ck(cx, cz);
    let c = cells.get(k);
    if (!c) cells.set(k, (c = gen(cx, cz)));
    return c;
  };

  // ---- refill round the camera
  const last = new THREE.Vector3(1e9, 0, 1e9), cp = new THREE.Vector3();
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), pv = new THREE.Vector3(), sv = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  const drawn: Record<string, number> = {};
  const refill = (c: THREE.Vector3) => {
    last.copy(c);
    for (const K of kinds) for (const s of K.levels) s.n = 0;
    const c0x = Math.floor((c.x - maxRange) / CELL), c1x = Math.floor((c.x + maxRange) / CELL);
    const c0z = Math.floor((c.z - maxRange) / CELL), c1z = Math.floor((c.z + maxRange) / CELL);
    for (let cz = c0z; cz <= c1z; cz++) for (let cx = c0x; cx <= c1x; cx++) {
      const dx = Math.max(cx * CELL - c.x, 0, c.x - (cx + 1) * CELL), dz = Math.max(cz * CELL - c.z, 0, c.z - (cz + 1) * CELL);
      if (dx * dx + dz * dz > maxRange * maxRange) continue;
      const P = cellOf(cx, cz);
      for (let o = 0; o < P.length; o += STRIDE) {
        const x = P[o], y = P[o + 1], z = P[o + 2];
        const K = kinds[P[o + 6]];
        // distance on the ground, plus the camera's height above ~30 m (from the air they go sooner)
        const d = Math.hypot(x - c.x, z - c.z, Math.max(0, c.y - y - 30));
        if (d > K.range) continue;
        const sl = K.levels[d > K.lod1 ? 1 : 0];
        if (sl.n >= sl.cap) continue;
        const s = P[o + 4] * Math.min(1, (K.range - d) / FADE);
        m4.compose(pv.set(x, y, z), q.setFromAxisAngle(up, P[o + 3]), sv.set(s, s * P[o + 5], s));
        m4.toArray(sl.mat, sl.n * 16);
        sl.col[sl.n * 3] = P[o + 7]; sl.col[sl.n * 3 + 1] = P[o + 8]; sl.col[sl.n * 3 + 2] = P[o + 9];
        sl.n++;
      }
    }
    for (const K of kinds) {
      let n = 0;
      for (const s of K.levels) {
        n += s.n;
        s.mesh.count = s.n;
        s.mesh.visible = s.n > 0;
        if (s.n > 0) {
          s.mesh.instanceMatrix.clearUpdateRanges(); s.mesh.instanceMatrix.addUpdateRange(0, s.n * 16); s.mesh.instanceMatrix.needsUpdate = true;
          const ic = s.mesh.instanceColor!;
          ic.clearUpdateRanges(); ic.addUpdateRange(0, s.n * 3); ic.needsUpdate = true;
        }
      }
      drawn[K.name] = n;
    }
  };

  return {
    group,
    stats: () => ({ drawn: { ...drawn }, cells: cells.size }),
    cellAt(x, z) {
      const P = cellOf(Math.floor(x / CELL), Math.floor(z / CELL)), out: number[][] = [];
      for (let o = 0; o < P.length; o += STRIDE) out.push([P[o], P[o + 2], P[o + 6], P[o + 4]]);
      return out;
    },
    update(camera: THREE.Camera) {
      camera.getWorldPosition(cp);
      const dx = cp.x - last.x, dz = cp.z - last.z;
      if (dx * dx + dz * dz > MOVE * MOVE || Math.abs(cp.y - last.y) > 20) refill(cp);
    },
  };
}
