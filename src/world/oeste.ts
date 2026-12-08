// The west strip to Monte Gordo's roundabouts (Diogo, 8 Dec 2026: "finish the road that takes you to Monte Gordo, just
// the road and the buildings around it, don't build Monte Gordo"): the EN125 out to its eastern roundabout and Estrada
// da Mata through the pines to its roundabout, with the whole blocks between. Baked by tools/fetch-oeste.mjs ->
// bake.mjs (BAKE_*) -> oeste-cut.mjs (Monte Gordo left out) -> bake-oeste.mjs:
//  - its own OpenStreetMap world (public/world/oeste-world.json): roads, buildings (with the LiDAR heights and the
//    photo's roofs, oeste-heights.json / oeste-roofs.json), areas;
//  - its own ground: the DGT LiDAR 2024 bare earth on a 2 m grid (oeste.bin), the 2023 photo (oeste.webp) and a class
//    mask (oeste-mask.png: vegetation, tracks), blended onto the town's LiDAR edge and Ponta da Areia's over 40 m and
//    sunk under them where the boxes overlap (theirs win there);
//  - the near terrain's height fallback chained in front of the north's (world/norte.ts), so the town's roads that
//    leave its box (Estrada da Mata) and this world's roads and buildings stand on it;
//  - the far ring sunk under it and brought to its edges' heights round it.
import * as THREE from 'three';
import type { Box, RawWorld, World } from './data';
import { Terrain } from './ground';
import { patchStandard } from './ground/glsl';
import { refreshGridMesh } from './sea';
import type { Physics } from '../sim/physics';
import { REF_BUILDINGS } from './landmarks/ref';
/** Buildings rebuilt one by one from their photos (landmarks/ref/b_en125_*.ts): their generic box isn't drawn. */
const REF = new Set(REF_BUILDINGS);

export interface Oeste {
  world: World;
  terrain: Terrain;
  group: THREE.Group;
  box: Box;
  inside(x: number, z: number): boolean;
  heightAt(x: number, z: number): number;
  addColliders(phys: Physics): void;
  /** A grid loaded later that wins where it overlaps (Ponta da Areia): sunk under it, blended onto its edge, the
   *  ground's tiles rebuilt. (Only forest there: nothing stands on the strip's ground in that corner yet.) */
  fitTo(t: Terrain): void;
}

const smooth = (a: number, b: number, v: number) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const dm = (a: number[]) => { const o = new Float32Array(a.length); for (let i = 0; i < a.length; i++) o[i] = a[i] / 10; return o; };
const bx = (b: number[]): Box => ({ minx: b[0], minz: b[1], maxx: b[2], maxz: b[3] });
const json = async <T>(url: string): Promise<T | null> => { try { const r = await fetch(url); return r.ok ? ((await r.json()) as T) : null; } catch { return null; } };

/** OSM buildings that aren't there: nothing on the 2024 LiDAR and an empty lot (with a bus stop) on Street View (May
 *  2026) - the 3-storey 'house' on the EN125 by its eastern roundabout (tools/audit-buildings-lidar.mjs, 8 Dec). */
// + 1300740899 by the EN125's new stretch: an empty fenced lot on Street View, nothing on the LiDAR. (Seven others the
//   LiDAR flagged are real on Street View: new townhouses built after the 2024 survey, a ruin, houses.)
const GONE = new Set([375094306, 1300740899]);

/** The west's OSM world, its buildings carrying their LiDAR heights and photo roofs; null when it isn't baked. */
export async function loadOesteWorld(): Promise<World | null> {
  const [r, H, R, X] = await Promise.all([
    json<RawWorld>('/world/oeste-world.json'),
    json<Record<string, [number, number]>>('/world/oeste-heights.json'),
    json<Record<string, { c: string; k: 'tile' | 'flat' | 'metal'; t: number; u: number }>>('/world/oeste-roofs.json'),
    // the buildings OSM doesn't have, from the LiDAR (tools/bake-oeste-missing.mjs; extra-buildings.json's format)
    json<{ buildings: { id: number; t: string; h: number; rr: number; r: { c: string; k: 'tile' | 'flat' | 'metal'; t: number; u: number } | null; p: number[] }[] }>('/world/oeste-extra.json'),
  ]);
  if (!r) return null;
  const name = (i: number) => (i >= 0 ? r.names[i] : null);
  return {
    origin: r.origin, attribution: r.attribution, play: bx(r.play), wide: bx(r.wide),
    roads: r.roads.map((x) => ({
      name: name(x.n), cls: x.c, width: x.w, lanes: x.l, oneway: x.o, drivable: x.d === 1,
      roundabout: x.ra === 1, bridge: x.br === 1, surface: x.s, pts: dm(x.p),
    })),
    buildings: r.buildings.filter((b) => !GONE.has(b.id)).map((b) => ({
      id: b.id, type: b.t, levels: b.lv, height: b.h, minHeight: b.mh, roofShape: b.rs,
      colour: b.c, roofColour: b.rc, name: name(b.n), pts: dm(b.p),
      ...(H?.[b.id] ? { heights: H[b.id] } : {}), ...(R?.[b.id] ? { roof: R[b.id] } : {}), ...(REF.has(b.id) ? { landmark: true } : {}),
    })).concat((X?.buildings ?? []).map((b) => ({
      id: b.id, type: b.t, levels: Math.max(1, Math.round(b.h / 3)), height: b.h, minHeight: 0, roofShape: null,
      colour: null, roofColour: null, name: null, pts: dm(b.p), roof: b.r ?? undefined, heights: [b.h, b.h + b.rr] as [number, number],
    }))),
    areas: r.areas.map((a) => ({ kind: a.k, pts: dm(a.p), holes: a.h.map(dm) })),
    pois: r.pois.map((p) => ({ name: p.name, kind: p.k, x: p.x / 10, z: p.z / 10, height: p.h })),
    shops: r.shops.map((s) => ({ name: s.name, kind: s.k, x: s.x / 10, z: s.z / 10 })),
    props: r.props.map(([kind, x, z]) => ({ kind, x: x / 10, z: z / 10 })),
  };
}

// ------------------------------------------------------------------------------------------------ ground shader
const OESTE_SURFACE = /* glsl */ `
uniform sampler2D tPhoto; uniform sampler2D tPMask; uniform sampler2D tPave; uniform vec4 uPBox;
void surface() {
  vec2 p = vWp.xz;
  gDx = dFdx(p); gDy = dFdy(p);
  gFp = max(length(gDx), length(gDy));
  vec3 Ng = normalize(vNw);
  vec2 uv = (p - uPBox.xy) / uPBox.zw;
  vec3 ph = texture2D(tPhoto, uv).rgb;
  vec3 mk = texture2D(tPMask, uv).rgb;
  float veg = mk.r * (1.0 - step(0.35, mk.g)), road = mk.b;
  float macro = fbm3(p * 0.045);
  Det dg = detAT(p, 1.8, L_DRYGRASS);   // (verges and scrub: dry grass, Poly Haven grass_ground)
  Det df = detAT(p, 2.4, L_FOREST);
  Det dd = detAT(p, 3.0, L_DIRT);
  // the photo (0.6 m), broken up a little at mid frequency
  vec3 a = ph * 0.95 * (0.9 + 0.2 * vn(p * 0.6));
  vec2 n = vec2(0.0); float r = 0.95;
  // dry ground: dirt grain
  float bare = (1.0 - veg) * (1.0 - smoothstep(0.3, 0.5, road));
  a = mix(a, a * mix(1.0, dd.rel, 0.6), bare); n += dd.n * 0.5 * bare;
  // under the pines and in the orchards: needles and leaf litter, low herbs
  vec3 litter = mix(vec3(0.05, 0.052, 0.024), vec3(0.09, 0.068, 0.038), fbm3(p * 0.4)) * mix(1.0, df.rel, 0.85);
  a = mix(a, mix(a * mix(1.0, dg.rel, 0.7), litter, 0.45), veg);
  n = mix(n, mix(dg.n, df.n, 0.5), veg); r = mix(r, df.rough, veg);
  // tracks: sand and ruts
  float sRoad = smoothstep(0.3, 0.5, road) * (1.0 - smoothstep(0.7, 0.9, road));
  a = mix(a, ph * mix(1.0, dd.rel, 0.75), sRoad); n = mix(n, dd.n, sRoad); r = mix(r, 0.96, sRoad);
  // cycle tracks / lanes (the mask's G: OSM's cycleways and the photo's red lane surface): red asphalt, smooth
  float cyc = smoothstep(0.35, 0.6, mk.g);
  a = mix(a, vec3(0.42, 0.17, 0.14) * (0.95 + 0.1 * vn(p * 0.8)), cyc); n = mix(n, n * 0.2, cyc); r = mix(r, 0.7, cyc);
  // pavements and forecourts (oeste-verge.png G, tools/bake-oeste-verges.mjs; Street View along the built-up EN125):
  // ochre concrete pavers in running bond, 20 x 10 cm, each its own tone, the joints fading out with distance
  vec3 pvm = texture2D(tPave, uv).rgb;
  // car parks (OSM parking areas, the grid's B): worn pale concrete with tyre-darkened lanes
  float lotK = smoothstep(0.35, 0.65, pvm.b) * (1.0 - cyc);
  a = mix(a, vec3(0.30, 0.285, 0.26) * (0.82 + 0.3 * vn(p * 0.5)) * (0.9 + 0.12 * vn(p * 3.1)), lotK); n = mix(n, vec2(0.0), lotK); r = mix(r, 0.9, lotK);
  float pave = smoothstep(0.35, 0.65, pvm.g) * (1.0 - cyc);
  if (pave > 0.001) {
    vec2 q = p / vec2(0.2, 0.1); q.x += 0.5 * mod(floor(q.y), 2.0);
    vec2 f = fract(q), e = min(f, 1.0 - f) * vec2(0.2, 0.1);
    float fw = length(fwidth(p));
    float joint = (1.0 - smoothstep(0.004, 0.009, min(e.x, e.y))) * (1.0 - smoothstep(0.015, 0.05, fw));
    float tone = vn(floor(q) * 1.37 + 0.5);
    vec3 pc = vec3(0.47, 0.33, 0.21) * (0.86 + 0.24 * tone) * (0.92 + 0.16 * vn(p * 0.35)) * mix(1.0, 0.55, joint);
    pc = mix(pc, pc * (ph / max(dot(ph, vec3(0.333)), 0.05)) * 0.5 + pc * 0.5, 0.25);   // a little of the photo's stains
    a = mix(a, pc, pave); n = mix(n, vec2(0.0), pave); r = mix(r, mix(0.8, 0.95, joint), pave);
  }
  gAlb = a * (0.92 + 0.16 * macro);
  gN = perturb(Ng, n);
  gRough = clamp(r, 0.05, 1.0);
  gMetal = 0.0;
}
`;

function oesteMaterial(photo: THREE.Texture, mask: THREE.Texture, pave: THREE.Texture, box: Box): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95, metalness: 0 });
  m.onBeforeCompile = (s) => {
    s.uniforms.tPhoto = { value: photo };
    s.uniforms.tPMask = { value: mask };
    s.uniforms.tPave = { value: pave };
    s.uniforms.uPBox = { value: new THREE.Vector4(box.minx, box.minz, box.maxx - box.minx, box.maxz - box.minz) };
    patchStandard(s, OESTE_SURFACE);
  };
  m.customProgramCacheKey = () => 'oeste-ground';
  return m;
}

async function bitmap(url: string): Promise<ImageBitmap> {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`${url} ${r.status}`);
  return createImageBitmap(await r.blob(), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' });
}

/** The near terrain (the town's LiDAR) wins where they overlap; other grids loaded later: `fitTo`. */
export async function loadOeste(world: World, town: World, near: Terrain, maxAniso: number): Promise<Oeste | null> {
  let meta: { box: Box; step: number; nx: number; nz: number }, heights: Float32Array, photoBm: ImageBitmap, maskBm: ImageBitmap, paveBm: ImageBitmap | null;
  try {
    const [j, b, p, m, v] = await Promise.all([
      fetch('/world/oeste.json').then((r) => { if (!r.ok) throw new Error(`oeste.json ${r.status}`); return r.json(); }),
      fetch('/world/oeste.bin').then((r) => { if (!r.ok) throw new Error(`oeste.bin ${r.status}`); return r.arrayBuffer(); }),
      bitmap('/world/oeste.webp'), bitmap('/world/oeste-mask.png'), bitmap('/world/oeste-verge.png').catch(() => null),
    ]);
    meta = j; heights = new Float32Array(b); photoBm = p; maskBm = m; paveBm = v;
  } catch (e) {
    console.warn('[oeste] not baked, no west strip', e);
    return null;
  }
  const box = meta.box;
  const terrain = new Terrain(town, box, meta.step);
  if (terrain.nx !== meta.nx || terrain.nz !== meta.nz || heights.length !== meta.nx * meta.nz) { console.warn('[oeste] grid mismatch'); return null; }
  terrain.h = heights;
  // where another grid lies (the town's LiDAR, Ponta da Areia): sunk under it; within 40 m of its edge: blended onto it
  const ext = (t: Terrain): Box => ({ minx: t.box.minx, minz: t.box.minz, maxx: t.box.minx + (t.nx - 1) * t.step, maxz: t.box.minz + (t.nz - 1) * t.step });
  const grids: { t: Terrain; b: Box }[] = [];
  const fit = (add: Terrain) => {
    const g = { t: add, b: ext(add) }; grids.push(g);
    for (let iz = 0; iz < meta.nz; iz++) for (let ix = 0; ix < meta.nx; ix++) {
    const x = box.minx + ix * meta.step, z = box.minz + iz * meta.step, i = iz * meta.nx + ix;
    let best: { d: number; y: number } | null = null, under = false;
    for (const { t, b } of [g]) {
      if (x > b.minx && x < b.maxx && z > b.minz && z < b.maxz) { terrain.h[i] = Math.min(terrain.h[i], t.heightAt(x, z) - 2.5); under = true; break; }
      const d = Math.hypot(Math.max(b.minx - x, 0, x - b.maxx), Math.max(b.minz - z, 0, z - b.maxz));
      if (d < 40 && (!best || d < best.d)) best = { d, y: t.heightAt(Math.min(b.maxx - 0.01, Math.max(b.minx + 0.01, x)), Math.min(b.maxz - 0.01, Math.max(b.minz + 0.01, z))) };
    }
    if (!under && best) terrain.h[i] = best.y + (terrain.h[i] - best.y) * smooth(0, 40, best.d);
    }
  };
  fit(near);
  const inside = (x: number, z: number) => x >= box.minx && x < box.maxx && z >= box.minz && z < box.maxz;
  const heightAt = (x: number, z: number) => terrain.heightAt(x, z);
  // the near terrain's fallback: this strip first (outside the other grids), then whatever was there (the north's)
  const prev = near.fallback;
  near.fallback = (x: number, z: number) => (inside(x, z) && !grids.some(({ b }) => x > b.minx && x < b.maxx && z > b.minz && z < b.maxz) ? heightAt(x, z) : prev ? prev(x, z) : 0);

  const tex = (bm: ImageBitmap, srgb: boolean) => {
    const t = new THREE.Texture(bm as unknown as HTMLImageElement);
    t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.flipY = false; t.anisotropy = maxAniso;
    t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true;
    return t;
  };
  const group = new THREE.Group();
  group.name = 'oeste';
  const paveTex = paveBm ? tex(paveBm, false) : new THREE.DataTexture(new Uint8Array(4), 1, 1);
  if (!paveBm) paveTex.needsUpdate = true;
  const mat = oesteMaterial(tex(photoBm, true), tex(maskBm, false), paveTex, box);
  let tiles: THREE.Object3D | null = null;
  const build = () => {
    if (tiles) { group.remove(tiles); tiles.traverse((o) => (o as THREE.Mesh).geometry?.dispose()); }
    const tg = terrain.meshTiles(mat, 96);
    // tiles wholly under the other grids: dropped
    for (const t of [...tg.children]) {
      const g = (t as THREE.Mesh).geometry; g.computeBoundingBox(); const bb = g.boundingBox!;
      if (grids.some(({ b }) => bb.min.x >= b.minx && bb.max.x <= b.maxx && bb.min.z >= b.minz && bb.max.z <= b.maxz)) tg.remove(t);
    }
    tg.name = 'oeste-ground'; group.add(tg); tiles = tg;
  };
  build();
  return { world, terrain, group, box, inside, heightAt, addColliders(phys) { phys.addTerrain(terrain); }, fitTo(t) { fit(t); build(); } };
}

/** Sink the far ring under the strip and bring it to the strip's edge heights round it (its mesh too). */
export function fitFarOeste(far: Terrain, farMesh: THREE.Mesh, o: Oeste) {
  const b = o.box, M = 45, { nx, nz, step, h } = far;
  for (let iz = 0; iz < nz; iz++) for (let ix = 0; ix < nx; ix++) {
    const x = far.box.minx + ix * step, z = far.box.minz + iz * step, i = iz * nx + ix;
    if (x > b.minx && x < b.maxx && z > b.minz && z < b.maxz) { h[i] = Math.min(h[i], o.heightAt(x, z) - 2.5); continue; }
    const d = Math.hypot(Math.max(b.minx - x, 0, x - b.maxx), Math.max(b.minz - z, 0, z - b.maxz));
    if (d > M) continue;
    const ye = o.heightAt(Math.min(b.maxx - 0.5, Math.max(b.minx + 0.5, x)), Math.min(b.maxz - 0.5, Math.max(b.minz + 0.5, z)));
    h[i] = ye + (h[i] - ye) * smooth(0, M, d);
  }
  refreshGridMesh(far, farMesh);
}
