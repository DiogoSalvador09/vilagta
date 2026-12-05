// The north (tools/fetch-norte.mjs downloads its sources, tools/bake-norte.mjs bakes them): from VRSA's north edge up
// the EN122 past Castro Marim and along the A22 to the Ponte Internacional do Guadiana, and Ayamonte across the river.
//  - its own OpenStreetMap world (public/world/norte-world.json, tools/bake.mjs run with BAKE_*): roads, buildings,
//    areas; what the town's world.json already has is left out of it (Ayamonte's south, the river inside its wide box)
//  - its own ground on a 6 m grid (IGN's 5 m LiDAR model where it reaches, Copernicus elsewhere; the roads graded),
//    coloured by the DGT 2023 aerial photo with tiling detail by what the photo, the infrared and OSM say is there
//    (bare earth, scrub, salt marsh, tracks, paved lots); solid; laid under the near box's LiDAR where they overlap
//  - the far ring on real heights round it (Copernicus, not the near box's edge stretched out), and a second far ring
//    north of the town's that reaches past the bridge, so the Guadiana's valley has its hills on the horizon
//  - its small bridges: decks along the ways OSM marks as bridges (the roads ride them), parapets, piers. The
//    Ponte Internacional itself (the A22's access viaduct, the cable-stayed bridge, the A-49 to the Spanish bank)
//    is its own module: its ways are taken out here.
import * as THREE from 'three';
import type { Box, RawWorld, Road, World } from './data';
import { Terrain, WATER_LEVEL, groundMaterial, paintSurface } from './ground';
import { patchStandard } from './ground/glsl';
import { farCollider } from './ponta';
import type { Physics } from '../sim/physics';
import type { ShrubLand } from './vegetation/shrubs';
import { buildMotorwayBarriers, dressMotorways } from './motorway';
import { bedRoads, type Pin } from './roadbed';
import { buildA22Props } from './a22';
import { ponteDeckY } from './landmarks/ponteGuadiana';
import { buildCastelo, castleFloorAt, castleTakesOver, inCastleZone, shapeCastleHill } from './castelo';
import { buildForte, forteTakesOver, inForteZone, shapeForteHill } from './forte';

/** Under the Ponte's decks (its viaduct, its main bridge), 12 m either side of its axis. */
const underPonte = (x: number, z: number) =>
  ((x > -1176.3 && x < -815) || (x > -751.9 && x < -56.3)) && Math.abs(z + 4774.845 - (x + 1176.3) * (3.87 / 1120)) < 12;

const BED = WATER_LEVEL - 1.7;
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const smooth = (a: number, b: number, v: number) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
/** Distance from (x, z) to a box, 0 inside. */
const distOut = (b: Box, x: number, z: number) => Math.hypot(Math.max(b.minx - x, 0, x - b.maxx), Math.max(b.minz - z, 0, z - b.maxz));
/** How deep inside a box (x, z) is, <= 0 outside. */
const depthIn = (b: Box, x: number, z: number) => Math.min(x - b.minx, b.maxx - x, z - b.minz, b.maxz - z);
/** A grid's real extent (to its last vertices). */
const extent = (t: Terrain): Box => ({ minx: t.box.minx, minz: t.box.minz, maxx: t.box.minx + (t.nx - 1) * t.step, maxz: t.box.minz + (t.nz - 1) * t.step });
/** The Ponte Internacional's ways (bridge-tagged, x -1176..-56 along z -4774): world/ponteGuadiana.ts carries them. */
const PONTE_WAYS: Box = { minx: -1185, maxx: -45, minz: -4800, maxz: -4745 };
/** Where the A22 and the A-49 meet the Ponte's own decks (landmarks/ponteGuadiana.ts), y its road's height there
 *  (ponteDeckY): the access viaduct's west end (A0), either side of the earth embankment between the viaduct and the
 *  cable-stayed bridge (x -815 / -751.9: the world's road runs over it), and the Spanish end (A1). */
const PONTE_JOINTS = [
  { x: -1176.3, z: -4774.85, y: 10.81 }, { x: -815, z: -4773.6, y: 12.4 },
  { x: -751.9, z: -4773.38, y: 15.42 }, { x: -56.3, z: -4770.98, y: 17.15 },
];
/** The Ponte's road over the embankment: ponteDeckY's table (the 3D tiles' lane surface) from x -830 every 10 m. */
const EMBANK_Y = [11.98, 12.26, 12.55, 12.87, 13.25, 13.72, 14.28, 14.9, 15.54, 16.12];
const embankY = (x: number) => {
  const f = clamp((x + 830) / 10, 0, EMBANK_Y.length - 1.001), i = Math.floor(f);
  return EMBANK_Y[i] + (EMBANK_Y[i + 1] - EMBANK_Y[i]) * (f - i);
};

interface NorteMeta {
  box: Box; step: number; nx: number; nz: number;
  far: { box: Box; step: number; nx: number; nz: number };
}

export interface Norte {
  /** The north's own OSM world: draw its roads and buildings on the near terrain (whose fallback is the ground here). */
  world: World;
  terrain: Terrain;
  /** The far ring north of the town's (z < -3873). */
  farN: Terrain;
  group: THREE.Group;
  inside(x: number, z: number): boolean;
  heightAt(x: number, z: number): number;
  /** The hills' scrub for vegetation/shrubs.ts (null without its bake). */
  shrubLand: ShrubLand | null;
  /** In a motorway's verge, kept clear of trees and scrub (mown and fenced off). */
  verge(x: number, z: number): boolean;
  addColliders(phys: Physics): void;
  /** The Ponte Internacional's own ways (out of `world`: its landmark carries them), for the map and the GPS. */
  ponteRoads: Road[];
  /** A far ring's mesh (Terrain.mesh) without its cells across this ground's baked edge (its padding covers them). */
  trimFar(mesh: THREE.Mesh, t: Terrain): void;
}

/**
 * A far ring's grid mesh without its cells across the box `e` (the north's baked grid): neither out of it nor wholly in
 * it (sunk under it). The north's ground is padded out over them to the ring's next line, its rim on the ring's own;
 * where the two meet, coplanar, the north's wins (the ring's pushed back a hair in depth).
 */
function trimUnder(mesh: THREE.Mesh, t: Terrain, e: Box) {
  const { nx, nz, step, box } = t, idx: number[] = [];
  for (let iz = 0; iz < nz - 1; iz++) for (let ix = 0; ix < nx - 1; ix++) {
    const x0 = box.minx + ix * step, x1 = x0 + step, z0 = box.minz + iz * step, z1 = z0 + step;
    const out = x1 <= e.minx || x0 >= e.maxx || z1 <= e.minz || z0 >= e.maxz;
    const deep = x0 > e.minx && x1 < e.maxx && z0 > e.minz && z1 < e.maxz;
    if (!out && !deep) continue;
    const a = iz * nx + ix, c = a + nx;
    idx.push(a, c, a + 1, a + 1, c, c + 1);
  }
  mesh.geometry.setIndex(idx);
  const m = mesh.material as THREE.Material;
  m.polygonOffset = true; m.polygonOffsetFactor = 1; m.polygonOffsetUnits = 2;
}

// ------------------------------------------------------------------------------------------------ the world
const dm = (a: number[]) => { const o = new Float32Array(a.length); for (let i = 0; i < a.length; i++) o[i] = a[i] / 10; return o; };
const bx = (b: number[]): Box => ({ minx: b[0], minz: b[1], maxx: b[2], maxz: b[3] });

/** The north's OSM world (tools/bake.mjs over data/raw/norte-osm.json), or null when it isn't baked. */
export async function loadNorteWorld(): Promise<World | null> {
  try {
    const res = await fetch('/world/norte-world.json');
    if (!res.ok) return null;
    const r = (await res.json()) as RawWorld;
    const name = (i: number) => (i >= 0 ? r.names[i] : null);
    return {
      origin: r.origin, attribution: r.attribution, play: bx(r.play), wide: bx(r.wide),
      roads: r.roads.map((x) => ({
        name: name(x.n), cls: x.c, width: x.w, lanes: x.l, oneway: x.o, drivable: x.d === 1,
        roundabout: x.ra === 1, bridge: x.br === 1, surface: x.s, pts: dm(x.p), ...(x.bk ? { blocks: x.bk } : {}),
      })),
      buildings: r.buildings.map((b) => ({
        id: b.id, type: b.t, levels: b.lv, height: b.h, minHeight: b.mh, roofShape: b.rs,
        colour: b.c, roofColour: b.rc, name: name(b.n), pts: dm(b.p),
      })),
      areas: r.areas.map((a) => ({ kind: a.k, pts: dm(a.p), holes: a.h.map(dm) })),
      pois: r.pois.map((p) => ({ name: p.name, kind: p.k, x: p.x / 10, z: p.z / 10, height: p.h })),
      shops: r.shops.map((s) => ({ name: s.name, kind: s.k, x: s.x / 10, z: s.z / 10 })),
      props: r.props.map(([kind, x, z]) => ({ kind, x: x / 10, z: z / 10 })),
    };
  } catch (e) {
    console.warn('[norte] no north world', e);
    return null;
  }
}

// ------------------------------------------------------------------------------------------------ ground shader
const NORTE_SURFACE = /* glsl */ `
uniform sampler2D tPhoto; uniform sampler2D tPMask; uniform vec4 uPBox;
void surface() {
  vec2 p = vWp.xz;
  gDx = dFdx(p); gDy = dFdy(p);
  gFp = max(length(gDx), length(gDy));
  vec3 Ng = normalize(vNw);
  vec2 uv = (p - uPBox.xy) / uPBox.zw;
  vec3 ph = texture2D(tPhoto, uv).rgb;
  vec3 mk = texture2D(tPMask, uv).rgb;
  float veg = mk.r, marsh = mk.g, road = mk.b;
  float lum = dot(ph, vec3(0.2126, 0.7152, 0.0722));
  float macro = fbm3(p * 0.045);
  Det dd = detAT(p, 2.6, L_DIRT);
  Det dd2 = detAT(p, 0.9, L_DIRT);
  Det dg = detAT(p, 2.2, L_GRASS);
  Det df = detAT(p, 2.4, L_FOREST);
  Det dc = detAT(p, 4.0, L_CONCRETE);
  // the photo (2 m), broken up a little at mid frequency
  vec3 a = ph * 0.95 * (0.9 + 0.2 * vn(p * 0.6));
  vec2 n = vec2(0.0); float r = 0.95;
  // bare earth, stubble and dry fields: the photo's colour on soil grain, clods and pebbles
  float bare = (1.0 - veg) * (1.0 - marsh);
  a = mix(a, a * mix(1.0, dd.rel * mix(1.0, dd2.rel, 0.5), 0.65), bare);
  n += (dd.n * 0.6 + dd2.n * 0.3) * bare; r = mix(r, 0.95, bare);
  // scrub, olive groves, grass: herbs and leaf litter under the photo's green
  a = mix(a, a * mix(1.0, mix(dg.rel, df.rel, 0.4), 0.7), veg);
  n = mix(n, mix(dg.n, df.n, 0.4), veg); r = mix(r, mix(dg.rough, df.rough, 0.4), veg);
  // glasswort marsh: the photo's purple-brown, matted; dark mud and creeks glossy
  a = mix(a, ph * mix(1.0, dg.rel, 0.8) * 0.95, marsh);
  n = mix(n, dg.n * 0.8, marsh);
  float wet = marsh * (1.0 - smoothstep(0.035, 0.075, lum));
  r = mix(r, mix(0.85, 0.25, wet), marsh);
  // farm tracks (ruts and gravel), paved lots
  float sRoad = smoothstep(0.3, 0.5, road) * (1.0 - smoothstep(0.7, 0.9, road));
  float cRoad = smoothstep(0.75, 0.95, road);
  a = mix(a, ph * mix(1.0, dd.rel, 0.75), sRoad);
  n = mix(n, dd.n, sRoad); r = mix(r, 0.96, sRoad);
  a = mix(a, mix(ph, vec3(0.36, 0.345, 0.32), 0.3) * mix(1.0, dc.rel, 0.8), cRoad);
  n = mix(n, dc.n * 0.5, cRoad); r = mix(r, 0.86, cRoad);
  gAlb = a * (0.92 + 0.16 * macro);
  gN = perturb(Ng, n);
  gRough = clamp(r, 0.05, 1.0);
  gMetal = 0.0;
}
`;

function norteMaterial(photo: THREE.Texture, mask: THREE.Texture, box: Box): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95, metalness: 0 });
  m.onBeforeCompile = (s) => {
    s.uniforms.tPhoto = { value: photo };
    s.uniforms.tPMask = { value: mask };
    s.uniforms.uPBox = { value: new THREE.Vector4(box.minx, box.minz, box.maxx - box.minx, box.maxz - box.minz) };
    patchStandard(s, NORTE_SURFACE);
  };
  m.customProgramCacheKey = () => 'norte-ground';
  return m;
}

// ------------------------------------------------------------------------------------------------ bridges
/** A polyline's arclength at the point nearest (x, z), and its total. */
function along(p: Float32Array, x: number, z: number): { s: number; L: number } {
  let best = Infinity, s = 0, acc = 0;
  for (let i = 0; i + 3 < p.length; i += 2) {
    const ax = p[i], az = p[i + 1], dx = p[i + 2] - ax, dz = p[i + 3] - az, L = Math.hypot(dx, dz) || 1e-6;
    const t = clamp(((x - ax) * dx + (z - az) * dz) / (L * L), 0, 1);
    const d = Math.hypot(x - ax - dx * t, z - az - dz * t);
    if (d < best) { best = d; s = acc + t * L; }
    acc += L;
  }
  return { s, L: acc };
}

/** (x, z)'s distance to a way's centreline. */
function distTo(p: Float32Array, x: number, z: number): number {
  let best = Infinity;
  for (let i = 0; i + 3 < p.length; i += 2) {
    const ax = p[i], az = p[i + 1], dx = p[i + 2] - ax, dz = p[i + 3] - az, L2 = dx * dx + dz * dz || 1e-12;
    const t = clamp(((x - ax) * dx + (z - az) * dz) / L2, 0, 1);
    best = Math.min(best, Math.hypot(x - ax - dx * t, z - az - dz * t));
  }
  return best;
}

interface Geo { pos: number[]; nrm: number[]; uv: number[]; idx: number[] }
const quad = (g: Geo, a: number[], b: number[], c: number[], d: number[], n: number[], u0: number, u1: number, v0: number, v1: number) => {
  const k = g.pos.length / 3;
  g.pos.push(...a, ...b, ...c, ...d);
  for (let i = 0; i < 4; i++) g.nrm.push(...n);
  g.uv.push(u0, v0, u1, v0, u1, v1, u0, v1);
  g.idx.push(k, k + 1, k + 2, k, k + 2, k + 3);
};
/** An axis-free box between two points along a deck (piers): centre, half sizes along/across, from y0 up to y1. */
function pierBox(g: Geo, cx: number, cz: number, dx: number, dz: number, ha: number, hc: number, y0: number, y1: number) {
  const ox = -dz, oz = dx;
  const P = (sa: number, sc: number, y: number) => [cx + dx * ha * sa + ox * hc * sc, y, cz + dz * ha * sa + oz * hc * sc];
  const sides: [number, number, number, number, number[], number][] = [
    [1, -1, 1, 1, [dx, 0, dz], hc * 2], [-1, 1, -1, -1, [-dx, 0, -dz], hc * 2], [-1, 1, 1, 1, [ox, 0, oz], ha * 2], [1, -1, -1, -1, [-ox, 0, -oz], ha * 2],
  ];
  for (const [sa0, sa1, sc0, sc1, n, w] of sides) quad(g, P(sa0, sc0, y0), P(sa1, sc1, y0), P(sa1, sc1, y1), P(sa0, sc0, y1), n, 0, w / 3, y0 / 3, y1 / 3);
}

/** The small bridges: the deck under each bridge way's ribbon (its road rides `deck`), parapets, piers in the water. */
function buildBridges(roads: Road[], ground: (x: number, z: number) => number, need: Map<Road, number>): { mesh: THREE.Mesh | null; collider: { verts: Float32Array; idx: Uint32Array } | null } {
  const g: Geo = { pos: [], nrm: [], uv: [], idx: [] }, col: Geo = { pos: [], nrm: [], uv: [], idx: [] };
  const below = roads.filter((u) => u.drivable && !u.bridge && u.pts.length >= 4);
  /** (x, z) within `m` m of a road's ribbon (one not on a bridge). */
  const onRoad = (x: number, z: number, m: number) => below.some((u) => {
    const q = u.pts, reach = u.width / 2 + m;
    for (let j = 0; j + 3 < q.length; j += 2) {
      const ax = q[j], az = q[j + 1], dx = q[j + 2] - ax, dz = q[j + 3] - az, L2 = dx * dx + dz * dz || 1e-9;
      const t = clamp(((x - ax) * dx + (z - az) * dz) / L2, 0, 1);
      if (Math.hypot(x - ax - dx * t, z - az - dz * t) < reach) return true;
    }
    return false;
  });
  // a bridge way's twin alongside (OSM draws a dual carriageway's bridge as two ways, one per direction): one deck
  // between them, no parapet down its middle (the user, 6 Dec: a wall dividing the bridge, "this is confusing"); a
  // motorway's or trunk road's pair keeps a low median wall there instead
  // (a footway's or cycleway's bridge alongside counts too: the EN122's into Castro Marim had its cycle track's own
  // deck beside it, a wall down the middle and two on its far edge, the user 5 Dec: "remove them completely")
  const twins = roads.filter((u) => u.bridge && u.cls !== 'track' && u.pts.length >= 4);
  const ribbonHalf = (u: Road, x: number, z: number, side: number) => { if (!u.motorway) return u.width / 2; const S = u.motorway(x, z); return side > 0 ? S[3] : -S[0]; };
  /** Beside (x, z) heading (dx, dz), on `side` (+1 = to (-dz, dx)): a twin whose ribbon's within 4 m of this one's. */
  const twinAt = (r: Road, x: number, z: number, dx: number, dz: number, side: number, myHalf: number) => {
    let best: { lat: number; u: Road } | null = null;
    for (const u of twins) {
      if (u === r) continue;
      const q = u.pts;
      for (let j = 0; j + 3 < q.length; j += 2) {
        const ax = q[j], az = q[j + 1], ex = q[j + 2] - ax, ez = q[j + 3] - az, L = Math.hypot(ex, ez);
        if (L < 1e-3 || Math.abs((ex * dx + ez * dz) / L) < 0.85) continue;
        const t = clamp(((x - ax) * ex + (z - az) * ez) / (L * L), 0, 1), qx = ax + ex * t, qz = az + ez * t;
        const along = (qx - x) * dx + (qz - z) * dz, lat = ((qx - x) * -dz + (qz - z) * dx) * side;
        if (Math.abs(along) > 2 || lat <= 0) continue;
        if (lat - myHalf - ribbonHalf(u, qx, qz, -side * Math.sign((ex * dx + ez * dz) || 1)) < 4 && (!best || lat < best.lat)) best = { lat, u };
      }
    }
    return best;
  };
  let n = 0;
  for (const r of roads) {
    if (!r.bridge || r.pts.length < 4) continue;
    const p = r.pts, last = p.length - 2;
    const { L } = along(p, p[last], p[last + 1]);
    if (L < 4) continue;
    // (never from the water: a way's end OSM's river reaches under)
    const lo = Math.max(need.get(r) ?? -Infinity, WATER_LEVEL + 0.45), y0 = Math.max(lo, ground(p[0], p[1])), y1 = Math.max(lo, ground(p[last], p[last + 1]));
    const rise = L > 20 ? Math.min(1.2, L / 60) : 0;
    const deckAt = (s: number) => { const t = clamp(s / L, 0, 1); return y0 + (y1 - y0) * t + rise * 4 * t * (1 - t); };
    r.deck = (x, z) => deckAt(along(p, x, z).s);
    const road = r.drivable && r.cls !== 'track';
    // (a footway's alongside a road's bridge is that bridge's side: its edge, parapet and depth are the road's)
    const mi = (p.length >> 2) << 1;
    const byRoad = !road && r.cls !== 'track' && twins.some((u) => u !== r && u.drivable && u.cls !== 'track' && distTo(u.pts, p[mi], p[mi + 1]) < Math.max(1.2, r.width / 2) + u.width / 2 + 4);
    const roadLike = road || byRoad;
    const half = (roadLike ? r.width / 2 : Math.max(1.2, r.width / 2)) + (roadLike ? 0.7 : 0.25);
    const thick = roadLike ? (L > 40 ? 1.3 : 0.9) : 0.45, wallH = roadLike ? 0.95 : 1.05, wallW = roadLike ? 0.28 : 0.08;
    // along the way every <= 2 m: the deck's edges, its underside, the parapets (a motorway's section is lopsided: its
    // hard shoulder on the right, world/motorway.ts)
    let acc = 0;
    const rows: { x: number; z: number; ox: number; oz: number; dx: number; dz: number; y: number; s: number; hl: number; hr: number; twL: Road | null; twR: Road | null }[] = [];
    for (let i = 0; i + 3 < p.length; i += 2) {
      const ax = p[i], az = p[i + 1], bx2 = p[i + 2], bz = p[i + 3], seg = Math.hypot(bx2 - ax, bz - az) || 1e-6;
      const dx = (bx2 - ax) / seg, dz = (bz - az) / seg, k = Math.max(1, Math.ceil(seg / 2));
      for (let j = i === 0 ? 0 : 1; j <= k; j++) {
        const t = j / k, s = acc + seg * t, x = ax + (bx2 - ax) * t, z = az + (bz - az) * t;
        const S = r.motorway ? r.motorway(x, z) : null;
        let hl = S ? -S[0] + 0.7 : half, hr = S ? S[3] + 0.7 : half, twL: Road | null = null, twR: Road | null = null;
        if (roadLike) {
          // a twin alongside: this deck reaches the middle between them
          const tl = twinAt(r, x, z, dx, dz, -1, S ? -S[0] : r.width / 2), tr = twinAt(r, x, z, dx, dz, 1, S ? S[3] : r.width / 2);
          if (tl) { hl = tl.lat / 2; twL = tl.u; }
          if (tr) { hr = tr.lat / 2; twR = tr.u; }
        }
        rows.push({ x, z, ox: -dz, oz: dx, dx, dz, y: deckAt(s) - 0.02, s, hl, hr, twL, twR });
      }
      acc += seg;
    }
    for (let i = 0; i + 1 < rows.length; i++) {
      const A = rows[i], B = rows[i + 1], u0 = A.s / 3, u1 = B.s / 3;
      // a point `inset` m in from this side's edge of row R (its own half-width on each side), at height y
      const E = (R: typeof A, side: number, inset: number, y: number) => {
        const o = (side < 0 ? R.hl : R.hr) - inset;
        return [R.x + R.ox * o * side, y, R.z + R.oz * o * side];
      };
      const C = (R: typeof A, y: number) => [R.x, y, R.z];
      for (const side of [-1, 1]) {
        const on = [A.ox * side, 0, A.oz * side], hw = side < 0 ? A.hl : A.hr;
        const tw = side < 0 ? A.twL ?? B.twL : A.twR ?? B.twR;
        if (tw) {
          // the deck on to the middle between the twins; a motorway's / trunk road's: a low median wall there, from one
          // of the two (the one first in the list)
          quad(g, E(A, side, 0, A.y), E(B, side, 0, B.y), C(B, B.y), C(A, A.y), [0, 1, 0], u0, u1, 0, hw / 3);
          // (solid: no parapet holds a wheel out of the strip between the two ribbons any more)
          quad(col, E(A, side, 0, A.y), E(B, side, 0, B.y), C(B, B.y), C(A, A.y), [0, 1, 0], 0, 0, 0, 0);
          if ((r.cls === 'motorway' || r.cls === 'trunk') && roads.indexOf(r) < roads.indexOf(tw)) {
            const mh = 0.85;
            for (const [i0, f] of [[0.22, 1], [-0.22, -1]] as const) {
              quad(g, E(A, side, i0, A.y), E(B, side, i0, B.y), E(B, side, i0, B.y + mh), E(A, side, i0, A.y + mh), [-on[0] * f, 0, -on[2] * f], u0, u1, 0, mh / 3);
              quad(col, E(A, side, i0, A.y), E(B, side, i0, B.y), E(B, side, i0, B.y + mh), E(A, side, i0, A.y + mh), [-on[0] * f, 0, -on[2] * f], 0, 0, 0, 0);
            }
            quad(g, E(A, side, 0.22, A.y + mh), E(B, side, 0.22, B.y + mh), E(B, side, -0.22, B.y + mh), E(A, side, -0.22, A.y + mh), [0, 1, 0], u0, u1, 0, 0.15);
          }
          continue;
        }
        // the deck's outer face, its underside's strip on this side, the parapet's faces and top
        quad(g, E(A, side, 0, A.y - thick), E(B, side, 0, B.y - thick), E(B, side, 0, B.y + wallH), E(A, side, 0, A.y + wallH), on, u0, u1, 0, (thick + wallH) / 3);
        quad(g, E(A, side, wallW, A.y + wallH), E(B, side, wallW, B.y + wallH), E(B, side, wallW, B.y), E(A, side, wallW, A.y), [-on[0], 0, -on[2]], u0, u1, 0, wallH / 3);
        quad(g, E(A, side, 0, A.y + wallH), E(B, side, 0, B.y + wallH), E(B, side, wallW, B.y + wallH), E(A, side, wallW, A.y + wallH), [0, 1, 0], u0, u1, 0, wallW / 3);
        // the walkway between the carriageway and the parapet (under the ribbon's edge)
        quad(g, E(A, side, wallW, A.y), E(B, side, wallW, B.y), C(B, B.y), C(A, A.y), [0, 1, 0], u0, u1, 0, (hw - wallW) / 3);
        // solid: the parapet, and the deck itself where no ribbon carries the way (footbridges, tracks)
        quad(col, E(A, side, wallW, A.y), E(B, side, wallW, B.y), E(B, side, wallW, B.y + wallH), E(A, side, wallW, A.y + wallH), [-on[0], 0, -on[2]], 0, 0, 0, 0);
        if (!road) quad(col, E(A, side, wallW, A.y), E(B, side, wallW, B.y), C(B, B.y), C(A, A.y), [0, 1, 0], 0, 0, 0, 0);
      }
      quad(g, E(A, 1, 0, A.y - thick), E(B, 1, 0, B.y - thick), E(B, -1, 0, B.y - thick), E(A, -1, 0, A.y - thick), [0, -1, 0], u0, u1, 0, (A.hl + A.hr) / 3);
    }
    // piers every ~18 m where the deck is more than 2.5 m over what's under it (never on a road under it)
    if (L > 22) {
      const np = Math.floor(L / 18);
      for (let k = 1; k <= np; k++) {
        const s = (L * k) / (np + 1);
        const R = rows.reduce((a, b) => (Math.abs(b.s - s) < Math.abs(a.s - s) ? b : a));
        const under = ground(R.x, R.z), top = R.y - thick;
        if (top - under < 2.5) continue;
        // (centred under the deck: a motorway's is lopsided)
        const off = (R.hr - R.hl) / 2, hc = (R.hl + R.hr) / 2 * 0.55, px = R.x + R.ox * off, pz = R.z + R.oz * off;
        if ([-1, 0, 1].some((e) => onRoad(px + R.ox * hc * e, pz + R.oz * hc * e, 1.6))) continue;
        pierBox(g, px, pz, R.dx, R.dz, 0.6, hc, Math.min(under, WATER_LEVEL) - 1.5, top);
      }
    }
    n++;
  }
  if (!n) return { mesh: null, collider: null };
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(g.pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(g.nrm, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(g.uv, 2));
  geo.setIndex(g.idx);
  geo.computeBoundingSphere();
  const tl = new THREE.TextureLoader(), tex = (f: string, srgb: boolean) => {
    const t = tl.load(`/assets/tex/concrete/${f}.jpg`);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };
  const mat = new THREE.MeshStandardMaterial({ map: tex('color', true), normalMap: tex('normal', false), roughnessMap: tex('rough', false), color: 0xd8d4cc, roughness: 1, metalness: 0, side: THREE.DoubleSide });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'norte-bridges';
  mesh.castShadow = true; mesh.receiveShadow = true;
  console.info(`[norte] ${n} small bridges`);
  return { mesh, collider: { verts: Float32Array.from(col.pos), idx: Uint32Array.from(col.idx) } };
}

/**
 * Overpasses. A deck runs between the ground at its ends, and the DEM there is the road below's level (its embankments
 * aren't in it), so every bridge over a road came out ~1.5 m over it: through the cars under it at exit 18, at the
 * A-49's Ayamonte exit and on the EN122 by Castro Marim (5 Dec). A bridge crossing a road (no junction on it) gets its
 * ends pinned (world/roadbed.ts) CLEAR m plus its deck's depth over that road (`need`: buildBridges holds its deck's
 * ends to it), and the roads up to it rise to them on embankments (its own class's beds, over 200 m for a motorway or
 * trunk, 120 m for the rest). The 6 m ground grid can't stand an abutment wall: a bridge ending nearer than REACH m
 * to the road under it (the A-49's over the Ayamonte roundabout end 4.5 m from its kerb) is carried on along the road
 * up to it to that, its embankment's end sloping down under the deck.
 */
const CLEAR = 5.3, REACH = 12;
function overpassPins(roads: Road[], under: Road[], land: (x: number, z: number) => number): { pins: Pin[]; need: Map<Road, number> } {
  const pins: Pin[] = [], need = new Map<Road, number>();
  const atVertex = (r: Road, x: number, z: number) => { for (let i = 0; i < r.pts.length; i += 2) if (Math.hypot(r.pts[i] - x, r.pts[i + 1] - z) < 1.5) return true; return false; };
  for (const b of roads) {
    if (!b.bridge || !b.drivable || b.pts.length < 4) continue;
    // the roads it crosses, and the ground there
    const p = b.pts, xs: { u: Road; y: number }[] = [];
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    for (let i = 0; i < p.length; i += 2) { x0 = Math.min(x0, p[i]); x1 = Math.max(x1, p[i]); z0 = Math.min(z0, p[i + 1]); z1 = Math.max(z1, p[i + 1]); }
    for (const u of under) {
      if (u === b || u.bridge || !u.drivable) continue;
      const q = u.pts;
      for (let j = 0; j + 3 < q.length; j += 2) {
        const cx = q[j], cz = q[j + 1], dx = q[j + 2], dz = q[j + 3];
        if (Math.max(cx, dx) < x0 || Math.min(cx, dx) > x1 || Math.max(cz, dz) < z0 || Math.min(cz, dz) > z1) continue;
        for (let i = 0; i + 3 < p.length; i += 2) {
          const ax = p[i], az = p[i + 1], bx = p[i + 2], bz = p[i + 3], den = (bx - ax) * (dz - cz) - (bz - az) * (dx - cx);
          if (Math.abs(den) < 1e-9) continue;
          const t = ((cx - ax) * (dz - cz) - (cz - az) * (dx - cx)) / den, s = ((cx - ax) * (bz - az) - (cz - az) * (bx - ax)) / den;
          if (t < 0 || t > 1 || s < 0 || s > 1) continue;
          const x = ax + (bx - ax) * t, z = az + (bz - az) * t;
          if (atVertex(b, x, z) && atVertex(u, x, z)) continue;
          xs.push({ u, y: land(x, z) });
        }
      }
    }
    if (!xs.length) continue;
    // ends too near the road under it: carried on along the road up to it
    for (const atEnd of [false, true]) {
      const n = b.pts.length, ex = atEnd ? b.pts[n - 2] : b.pts[0], ez = atEnd ? b.pts[n - 1] : b.pts[1];
      const edge = Math.min(...xs.map(({ u }) => along2(u.pts, ex, ez) - u.width / 2));
      if (edge < REACH) stretchEnd(b, atEnd, REACH - edge, under);
    }
    const q = b.pts, last = q.length - 2, { L } = along(q, q[last], q[last + 1]);
    const y = Math.max(...xs.map((c) => c.y)) + CLEAR + (L > 40 ? 1.3 : 0.9);
    need.set(b, y);
    const r = b.cls === 'motorway' || b.cls === 'trunk' ? 200 : 120;
    for (const k of [0, last]) pins.push({ x: q[k], z: q[k + 1], y: Math.max(y, land(q[k], q[k + 1])) - 0.04, r, cls: b.cls });
  }
  return { pins, need };
}
/** Distance from (x, z) to a polyline. */
function along2(p: Float32Array, x: number, z: number): number {
  let best = Infinity;
  for (let i = 0; i + 3 < p.length; i += 2) {
    const ax = p[i], az = p[i + 1], dx = p[i + 2] - ax, dz = p[i + 3] - az, L2 = dx * dx + dz * dz || 1e-9;
    const t = clamp(((x - ax) * dx + (z - az) * dz) / L2, 0, 1);
    best = Math.min(best, Math.hypot(x - ax - dx * t, z - az - dz * t));
  }
  return best;
}
/** A bridge's start (or end) carried `ext` m on along the one road that meets it there (of its class, not a bridge, and
 *  nothing else there): that road's points up to it move onto the bridge, roadblocks along either kept in place. */
function stretchEnd(b: Road, atEnd: boolean, ext: number, roads: Road[]): void {
  const p = b.pts, n = p.length, ex = atEnd ? p[n - 2] : p[0], ez = atEnd ? p[n - 1] : p[1];
  const at = (q: Float32Array, i: number) => Math.abs(q[i] - ex) < 0.05 && Math.abs(q[i + 1] - ez) < 0.05;
  const meet = roads.filter((a) => a !== b && a.drivable && (() => { for (let i = 0; i < a.pts.length; i += 2) if (at(a.pts, i)) return true; return false; })());
  if (meet.length !== 1) return;
  const a = meet[0];
  if (a.bridge || a.cls !== b.cls || a.pts.length < 4) return;
  const head = at(a.pts, 0);
  if (!head && !at(a.pts, a.pts.length - 2)) return;
  // q: the road's points ending at the bridge
  const q: number[] = [];
  if (head) for (let i = a.pts.length - 2; i >= 0; i -= 2) q.push(a.pts[i], a.pts[i + 1]); else q.push(...a.pts);
  const total = along(Float32Array.from(q), q[q.length - 2], q[q.length - 1]).L;
  if (total < ext + 10) return;
  let acc = 0, j = q.length - 2;
  for (; j >= 2; j -= 2) {
    const L = Math.hypot(q[j] - q[j - 2], q[j + 1] - q[j - 1]);
    if (acc + L >= ext) break;
    acc += L;
  }
  const L = Math.hypot(q[j] - q[j - 2], q[j + 1] - q[j - 1]), t = L > 0 ? (ext - acc) / L : 0;
  const cx = q[j] + (q[j - 2] - q[j]) * t, cz = q[j + 1] + (q[j - 1] - q[j + 1]) * t;
  const keep = [...q.slice(0, j), cx, cz];                 // the road, now ending at the cut
  const moved = [cx, cz, ...q.slice(j, q.length - 2)];     // cut -> the bridge's old end (that point not repeated)
  // put both back in their own directions
  const rev = (v: number[]) => { const o: number[] = []; for (let i = v.length - 2; i >= 0; i -= 2) o.push(v[i], v[i + 1]); return o; };
  a.pts = Float32Array.from(head ? rev(keep) : keep);
  if (a.blocks) a.blocks = head ? a.blocks.map((s) => Math.max(1, s - ext)) : a.blocks.map((s) => Math.min(s, total - ext - 1));
  if (atEnd) b.pts = Float32Array.from([...p, ...rev(moved)]);
  else {
    b.pts = Float32Array.from([...moved, ...p]);
    if (b.blocks) b.blocks = b.blocks.map((s) => s + ext);
  }
}

// ------------------------------------------------------------------------------------------------ loading
async function bitmap(url: string): Promise<ImageBitmap> {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`${url} ${r.status}`);
  return createImageBitmap(await r.blob(), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' });
}

/**
 * The north's ground, fitted to the near box (under it where they overlap, onto its edges round it) and the far ring
 * (on real heights round it, under it inside), plus the second far ring north of the town's. Sets `near.fallback`
 * so everything placed with the near terrain's heights (roads, buildings, lamps) stands on this ground out here.
 * Call it before the far ring's mesh is built (its heights change here).
 */
export async function loadNorte(nworld: World, farWorld: World, near: Terrain, far: Terrain, maxAniso: number): Promise<Norte | null> {
  let meta: NorteMeta, hb: ArrayBuffer, fb: ArrayBuffer, photoBm: ImageBitmap, maskBm: ImageBitmap;
  let clumps: number[][] = [];
  try {
    const ok = (r: Response) => { if (!r.ok) throw new Error(`${r.url} ${r.status}`); return r; };
    [meta, hb, fb, photoBm, maskBm, clumps] = await Promise.all([
      fetch('/world/norte.json').then((r) => ok(r).json() as Promise<NorteMeta>),
      fetch('/world/norte.bin').then((r) => ok(r).arrayBuffer()),
      fetch('/world/norte-far.bin').then((r) => ok(r).arrayBuffer()),
      bitmap('/world/norte.webp'), bitmap('/world/norte-mask.png'),
      // (optional) the scrub's clumps: tools/bake-norte-trees.mjs
      fetch('/world/norte-shrubs.json').then((r) => (r.ok ? (r.json() as Promise<{ shrubs: number[][] }>) : { shrubs: [] })).then((j) => j.shrubs).catch(() => []),
    ]);
  } catch (e) {
    console.warn('[norte] not baked, no north', e);
    return null;
  }
  const box = meta.box, step = meta.step;
  // the far rings' land (Copernicus, 40 m: norte-far.bin), the water carved as the Terrain does
  const F = meta.far, fh = new Int16Array(fb);
  const farLand = (x: number, z: number) => {
    const fx = (x - F.box.minx) / F.step, fz = (z - F.box.minz) / F.step;
    const i = clamp(Math.floor(fx), 0, F.nx - 2), j = clamp(Math.floor(fz), 0, F.nz - 2), tx = clamp(fx - i, 0, 1), tz = clamp(fz - j, 0, 1), k = j * F.nx + i;
    return ((fh[k] * (1 - tx) + fh[k + 1] * tx) * (1 - tz) + (fh[k + F.nx] * (1 - tx) + fh[k + F.nx + 1] * tx) * tz) / 100;
  };
  // ---- the baked grid, padded out past its edges to the far rings' next grid line (both rings are on F's 40 m
  // lattice). Their cells across its edge used to slope down from its rim into the ground they sank under it, so it
  // stood over them in a step of metres (14 m where the N122 leaves it, 2 m on Isla Canela's road, 5 Dec): those cells
  // are left out of their meshes now (trimFar), this ground reaches over the gap, and its rim lies on theirs.
  const ext0: Box = { minx: box.minx, minz: box.minz, maxx: box.minx + (meta.nx - 1) * step, maxz: box.minz + (meta.nz - 1) * step };
  const lattice = (v: number, o: number, up: boolean) => o + F.step * (up ? Math.ceil((v - o) / F.step - 1e-6) : Math.floor((v - o) / F.step + 1e-6));
  const pad = (d: number) => Math.ceil((d + 0.5) / step);
  const pW = pad(ext0.minx - lattice(ext0.minx, F.box.minx, false)), pE = pad(lattice(ext0.maxx, F.box.minx, true) - ext0.maxx);
  const pN = pad(ext0.minz - lattice(ext0.minz, F.box.minz, false)), pS = pad(lattice(ext0.maxz, F.box.minz, true) - ext0.maxz);
  const pbox: Box = { minx: ext0.minx - pW * step, minz: ext0.minz - pN * step, maxx: ext0.maxx + pE * step + 0.01, maxz: ext0.maxz + pS * step + 0.01 };
  const terrain = new Terrain(farWorld, pbox, step);
  const hi = new Int16Array(hb);
  if (terrain.nx !== meta.nx + pW + pE || terrain.nz !== meta.nz + pN + pS || hi.length !== meta.nx * meta.nz) { console.warn('[norte] grid mismatch'); return null; }
  for (let iz = 0; iz < meta.nz; iz++) for (let ix = 0; ix < meta.nx; ix++) terrain.h[(iz + pN) * terrain.nx + ix + pW] = hi[iz * meta.nx + ix] / 100;
  const nb = extent(near), ext = extent(terrain);
  // (past it, till the rings are fitted: the far land. The beds' rows out there read it; they read 0 and pulled the
  // roads down into the ground where they leave the grid.)
  terrain.fallback = farLand;
  // the padding: from the baked rim out onto the far land (its own rim set onto the rings once they're fitted, below)
  for (let iz = 0; iz < terrain.nz; iz++) for (let ix = 0; ix < terrain.nx; ix++) {
    const x = pbox.minx + ix * step, z = pbox.minz + iz * step, d = distOut(ext0, x, z);
    if (d <= 0) continue;
    const i = iz * terrain.nx + ix, ye = terrain.heightAt(clamp(x, ext0.minx + 0.01, ext0.maxx - 0.01), clamp(z, ext0.minz + 0.01, ext0.maxz - 0.01));
    const L = farLand(x, z), y = L + (BED - L) * terrain.water[i];
    terrain.h[i] = ye + (y - ye) * smooth(0, 45, d);
  }

  // ---- the near box: its LiDAR wins where they overlap (this ground just under it), and round it this ground comes
  // onto its edges over 40 m
  for (let iz = 0; iz < terrain.nz; iz++) for (let ix = 0; ix < terrain.nx; ix++) {
    const x = pbox.minx + ix * step, z = pbox.minz + iz * step, i = iz * terrain.nx + ix;
    const dIn = depthIn(nb, x, z);
    if (dIn > 0) { terrain.h[i] = near.heightAt(x, z) - (dIn < 12 ? 0.3 : Math.min(2.5, 0.3 + (dIn - 12) * 0.1)); continue; }
    const d = distOut(nb, x, z);
    if (d < 40) {
      const ye = near.heightAt(clamp(x, nb.minx + 0.05, nb.maxx - 0.05), clamp(z, nb.minz + 0.05, nb.maxz - 0.05));
      terrain.h[i] = ye + (terrain.h[i] - ye) * smooth(0, 40, d);
    }
  }
  const inside = (x: number, z: number) => x >= ext.minx && x < ext.maxx && z >= ext.minz && z < ext.maxz;
  const heightAt = (x: number, z: number) => terrain.heightAt(x, z);
  // ---- the Castelo de Castro Marim (world/castelo.ts): its hill shaped under it, its OSM ways drawn by it, the
  // houses inside styled (they stand on its courtyard through near.fallback below)
  shapeCastleHill(terrain);
  castleTakesOver(nworld);
  forteTakesOver(nworld);
  shapeForteHill(terrain);

  // ---- the roads: the Ponte Internacional's ways out (its own module carries them), the motorways dressed (their
  // sections, pushed apart to clear the median: before anything reads their points), then every main road out here
  // bedded into this ground (world/roadbed.ts), the town's too where they run out of the near box. The A22 and A-49
  // meet the Ponte's decks at their ends; over the embankment between its two the A22's bed is its profile.
  const north0 = new Set(nworld.roads);
  const onPonte = (r: Road) => { if (!r.bridge) return false; for (let i = 0; i < r.pts.length; i += 2) if (distOut(PONTE_WAYS, r.pts[i], r.pts[i + 1]) > 0) return false; return true; };
  // (kept for the map and the GPS: the bridge across to Spain, ui/gtamap.ts)
  const ponteRoads = nworld.roads.filter(onPonte);
  nworld.roads = nworld.roads.filter((r) => !onPonte(r));
  const motorways = dressMotorways(nworld, PONTE_JOINTS);
  const kept = new Set(nworld.roads);
  const leaves = (r: Road) => { for (let i = 0; i < r.pts.length; i += 2) if (depthIn(nb, r.pts[i], r.pts[i + 1]) < 30) return true; return false; };
  const bedded = farWorld.roads.filter((r) => kept.has(r) || (!north0.has(r) && leaves(r)));
  // the town's bridges out here (Ayamonte's south is in world.json: Avenida de Ramón y Cajal's and its neighbours' over
  // the Ribera) get decks like the north's own; they lay on the ground with it coming up through them
  const outOfTown = (r: Road) => { for (let i = 0; i < r.pts.length; i += 2) if (depthIn(nb, r.pts[i], r.pts[i + 1]) > -2) return false; return true; };
  const townBridges = farWorld.roads.filter((r) => r.bridge && !north0.has(r) && r.pts.length >= 4 && outOfTown(r));
  const land = (x: number, z: number) => (depthIn(nb, x, z) > 0 ? near.heightAt(x, z) : terrain.heightAt(x, z));
  const overpasses = overpassPins([...nworld.roads, ...townBridges], bedded, land);
  const land0 = bedRoads(bedded, terrain, {
    land,
    // (and the padding's rim: it's set onto the far rings below)
    keep: (x, z) => depthIn(nb, x, z) > -1 || depthIn(ext, x, z) < 0.5,
    median: motorways.median,
    // (0.04: the ribbons' lift over their bed)
    deck: (x, z) => (x > -815.5 && x < -751.4 && Math.abs(z + 4773.5) < 14 ? embankY(x) - 0.04 : null),
    pins: [...[PONTE_JOINTS[0], PONTE_JOINTS[3]].map((j) => ({ x: j.x, z: j.z, y: j.y - 0.04, r: 140 })), ...overpasses.pins],
    // never up into the Ponte's decks (a bed's flat run past the embankment's end came through the viaduct's)
    ceil: (x, z) => (underPonte(x, z) ? ponteDeckY(x) - 0.6 : Infinity),
  });

  // ---- the far rings: the north's real land (Copernicus, 40 m), the water carved as the Terrain does, under this
  // ground inside the baked grid, on it in the padding (the line each reaches past it) and onto its rim round it (45 m)
  const fit = (t: Terrain, weight: (x: number, z: number) => number) => {
    for (let iz = 0; iz < t.nz; iz++) for (let ix = 0; ix < t.nx; ix++) {
      const x = t.box.minx + ix * t.step, z = t.box.minz + iz * t.step, i = iz * t.nx + ix;
      const w = weight(x, z);
      if (w > 0) { const L = farLand(x, z), y = L + (BED - L) * t.water[i]; t.h[i] += (y - t.h[i]) * w; }
      if (depthIn(ext0, x, z) > 0) { t.h[i] = Math.min(t.h[i], heightAt(x, z) - 2.5); continue; }
      if (distOut(nb, x, z) < 1) continue;   // under the near box: follow() keeps it there
      if (depthIn(ext, x, z) >= 0) { t.h[i] = heightAt(x, z); continue; }
      const d = distOut(ext, x, z);
      if (d < 45) {
        const ye = heightAt(clamp(x, ext.minx + 0.5, ext.maxx - 0.5), clamp(z, ext.minz + 0.5, ext.maxz - 0.5));
        t.h[i] = ye + (t.h[i] - ye) * smooth(0, 45, d);
      }
    }
  };
  // the town's far ring: real land north of VRSA's latitude, the near box's edge (follow) kept within 40 m of it
  fit(far, (x, z) => (1 - smooth(-150, F.box.maxz, z)) * smooth(40, 120, distOut(nb, x, z)));
  // the second ring, from the town's north edge (its first row = this one's last) to 2.5 km past the bridge
  const farN = new Terrain(farWorld, { minx: F.box.minx, minz: F.box.minz, maxx: F.box.maxx, maxz: far.box.minz }, F.step);
  fit(farN, () => 1);
  {
    const row = (farN.nz - 1) * farN.nx, off = Math.round((far.box.minx - farN.box.minx) / F.step);
    if (Math.abs(farN.box.minz + (farN.nz - 1) * F.step - far.box.minz) < 0.01 && Math.abs(far.box.minx - farN.box.minx - off * F.step) < 0.01)
      for (let ix = 0; ix < far.nx && off + ix < farN.nx; ix++) farN.h[row + off + ix] = far.h[ix];
    else console.warn('[norte] far rings not aligned: a seam at z', far.box.minz);
  }
  const farExt = extent(far), farNExt = extent(farN);
  const inB = (b: Box, x: number, z: number) => x >= b.minx && x < b.maxx && z >= b.minz && z < b.maxz;
  const farAt = (x: number, z: number) => (inB(farExt, x, z) ? far.heightAt(x, z) : farN.heightAt(x, z));
  // the padding's rim onto the rings' ground, the rings' points in the padding back onto it (twice: each moves the
  // other a hair). Round the near box its own blend holds both.
  for (let pass = 0; pass < 2; pass++) {
    const { nx, nz } = terrain;
    for (let iz = 0; iz < nz; iz++) for (let ix = 0; ix < nx; ix += iz === 0 || iz === nz - 1 ? 1 : nx - 1) {
      const x = pbox.minx + ix * step, z = pbox.minz + iz * step;
      if (distOut(nb, x, z) >= 40) terrain.h[iz * nx + ix] = farAt(x, z);
    }
    for (const t of [far, farN]) for (let iz = 0; iz < t.nz; iz++) for (let ix = 0; ix < t.nx; ix++) {
      const x = t.box.minx + ix * t.step, z = t.box.minz + iz * t.step;
      if (depthIn(ext0, x, z) <= 0 && depthIn(ext, x, z) >= 0 && distOut(nb, x, z) >= 1) t.h[iz * t.nx + ix] = heightAt(x, z);
    }
  }
  // the rings' points under the baked grid: a metre under its lowest ground round them (their cells' 40 m planes stood
  // over this 6 m ground's hollows and the beds' cuts, in flat sand-coloured wedges across Ayamonte's streets and over
  // the roads' lines: the user, 5 Dec, "the ground is going up the road")
  {
    const { nx, nz, h } = terrain;
    const lowest = (x: number, z: number, r: number) => {
      const i0 = Math.max(0, Math.floor((x - r - pbox.minx) / step)), i1 = Math.min(nx - 1, Math.ceil((x + r - pbox.minx) / step));
      const j0 = Math.max(0, Math.floor((z - r - pbox.minz) / step)), j1 = Math.min(nz - 1, Math.ceil((z + r - pbox.minz) / step));
      let m = Infinity;
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) m = Math.min(m, h[j * nx + i]);
      return m;
    };
    for (const t of [far, farN]) for (let iz = 0; iz < t.nz; iz++) for (let ix = 0; ix < t.nx; ix++) {
      const x = t.box.minx + ix * t.step, z = t.box.minz + iz * t.step, k = iz * t.nx + ix;
      if (depthIn(ext0, x, z) > 0) t.h[k] = Math.min(t.h[k], lowest(x, z, t.step) - 1);
    }
  }
  terrain.fallback = farAt;
  near.fallback = (x, z) => {
    if (inside(x, z)) return castleFloorAt(x, z) ?? terrain.heightAt(x, z);
    if (inB(farExt, x, z)) return far.heightAt(x, z);
    if (inB(farNExt, x, z)) return farN.heightAt(x, z);
    // past both rings (the A22 and the A-49 run on off the map): the ring's rim there, plus the real land's rise and
    // fall from it as far as the ring itself follows that land (fit above). It was 0 there, and the A22 west of the
    // castle dropped 43 m off the ring's edge.
    const [t, b] = z >= farExt.minz ? [far, farExt] : [farN, farNExt];
    const cx = clamp(x, b.minx, b.maxx - 0.01), cz = clamp(z, b.minz, b.maxz - 0.01);
    return t.heightAt(cx, cz) + (farLand(x, z) - farLand(cx, cz)) * (1 - smooth(-150, F.box.maxz, z));
  };
  const ground = (x: number, z: number) => near.heightAt(x, z);

  // ---- decks under the other bridges, then the motorways' median, guardrails and delineators
  const bridges = buildBridges([...nworld.roads, ...townBridges], ground, overpasses.need);
  const barriers = buildMotorwayBarriers(motorways.cw, (r, x, z) => (r.deck ? r.deck(x, z) : ground(x, z)), ground,
    (x, z) => (inside(x, z) && depthIn(nb, x, z) <= 0 ? land0(x, z) : ground(x, z)), PONTE_JOINTS, nworld.roads);
  // (no roadblocks where a road leaves the corridor: the user, 6 Dec, "these blockades look ugly": the map's edges get
  // a proper treatment later; where the roads leave it is in norte-world.json, each road's `blocks`)

  // ---- textures
  const photo = new THREE.Texture(photoBm as unknown as HTMLImageElement);
  photo.colorSpace = THREE.SRGBColorSpace; photo.flipY = false; photo.anisotropy = maxAniso;
  photo.minFilter = THREE.LinearMipmapLinearFilter; photo.generateMipmaps = true; photo.needsUpdate = true;
  const mask = new THREE.Texture(maskBm as unknown as HTMLImageElement);
  mask.colorSpace = THREE.NoColorSpace; mask.flipY = false; mask.anisotropy = maxAniso;
  mask.minFilter = THREE.LinearMipmapLinearFilter; mask.generateMipmaps = true; mask.needsUpdate = true;

  const group = new THREE.Group();
  group.name = 'norte';
  // the ground in 96-cell tiles (576 m), leaving out the ones wholly under the water or under the near box
  const tiles = terrain.meshTiles(norteMaterial(photo, mask, box), 96);
  for (const t of [...tiles.children]) {
    const p = (t as THREE.Mesh).geometry.getAttribute('position') as THREE.BufferAttribute;
    let top = -Infinity, hidden = true;
    for (let i = 0; i < p.count; i++) {
      top = Math.max(top, p.getY(i));
      if (hidden && depthIn(nb, p.getX(i), p.getZ(i)) < 12) hidden = false;
    }
    if (top < WATER_LEVEL - 0.6 || hidden) { tiles.remove(t); (t as THREE.Mesh).geometry.dispose(); }
  }
  tiles.name = 'norte-ground';
  group.add(tiles);
  // the second far ring, painted like the town's
  const cv = paintSurface(farWorld, farN.box, 8, true);
  const ft = new THREE.CanvasTexture(cv);
  ft.colorSpace = THREE.SRGBColorSpace; ft.anisotropy = maxAniso; ft.generateMipmaps = true; ft.minFilter = THREE.LinearMipmapLinearFilter;
  const farNMesh = farN.mesh(groundMaterial(ft));
  farNMesh.name = 'norte-far'; farNMesh.receiveShadow = false;
  trimUnder(farNMesh, farN, ext0);
  group.add(farNMesh);
  if (bridges.mesh) group.add(bridges.mesh);
  group.add(barriers.group);
  const a22 = buildA22Props(motorways.cw, ground);
  group.add(a22.group);
  const castelo = buildCastelo();
  group.add(castelo.group);
  const forte = buildForte((x, z) => terrain.heightAt(x, z));
  group.add(forte.group);

  // ---- the scrub the photo sees on the hills, for vegetation/shrubs.ts: 1 in a clump's middle, 0 past its edge
  const SC = 8, clumpGrid = new Map<number, number[]>();
  const sk = (cx: number, cz: number) => cx * 92821 + cz;
  for (const [xd, zd, rd] of clumps) {
    const x = xd / 10, z = zd / 10, r = rd / 10;
    for (let cx = Math.floor((x - r) / SC); cx <= Math.floor((x + r) / SC); cx++) for (let cz = Math.floor((z - r) / SC); cz <= Math.floor((z + r) / SC); cz++) {
      const k = sk(cx, cz); let l = clumpGrid.get(k); if (!l) clumpGrid.set(k, (l = [])); l.push(x, z, r);
    }
  }
  const scrub = (x: number, z: number) => {
    let v = 0;
    const l = clumpGrid.get(sk(Math.floor(x / SC), Math.floor(z / SC)));
    if (l) for (let i = 0; i < l.length; i += 3) v = Math.max(v, 1 - smooth(0.55 * l[i + 2], l[i + 2], Math.hypot(x - l[i], z - l[i + 1])));
    return v;
  };

  // ---- the motorways' verges, mown and fenced off: no trees or scrub within 12 m of a carriageway's line (its hard
  // shoulder's edge is 6.5 m out), or the exit signs stand in the bushes
  const VG = 32, vcell = new Map<number, number[]>();
  for (const r of motorways.cw) for (let i = 0; i + 3 < r.pts.length; i += 2) {
    const ax = r.pts[i], az = r.pts[i + 1], bx = r.pts[i + 2], bz = r.pts[i + 3];
    for (let cx = Math.floor((Math.min(ax, bx) - 12) / VG); cx <= Math.floor((Math.max(ax, bx) + 12) / VG); cx++)
      for (let cz = Math.floor((Math.min(az, bz) - 12) / VG); cz <= Math.floor((Math.max(az, bz) + 12) / VG); cz++) {
        const k = sk(cx, cz); let l = vcell.get(k); if (!l) vcell.set(k, (l = [])); l.push(ax, az, bx, bz);
      }
  }
  const verge = (x: number, z: number) => {
    if (inForteZone(x, z)) return true;   // (and no trees or scrub in the Forte de São Sebastião, world/forte.ts)
    const l = vcell.get(sk(Math.floor(x / VG), Math.floor(z / VG)));
    if (l) for (let i = 0; i < l.length; i += 4) {
      const ax = l[i], az = l[i + 1], dx = l[i + 2] - ax, dz = l[i + 3] - az, L2 = dx * dx + dz * dz;
      const t = L2 > 0 ? clamp(((x - ax) * dx + (z - az) * dz) / L2, 0, 1) : 0;
      if (Math.hypot(x - ax - dx * t, z - az - dz * t) < 12) return true;
    }
    return false;
  };

  return {
    world: nworld, ponteRoads, terrain, farN, group, inside, heightAt, verge,
    trimFar: (mesh, t) => trimUnder(mesh, t, ext0),
    shrubLand: clumps.length ? { box: ext, veg: (x, z) => (verge(x, z) || inCastleZone(x, z) ? 0 : scrub(x, z)), ground, hills: true } : null,
    addColliders(phys) {
      phys.addTerrain(terrain);
      const fc = farCollider(farN, [terrain]);
      phys.addStaticMesh(fc.verts, fc.idx);
      if (bridges.collider) phys.addStaticMesh(bridges.collider.verts, bridges.collider.idx);
      if (barriers.collider) phys.addStaticMesh(barriers.collider.verts, barriers.collider.idx);
      if (a22.collider) phys.addStaticMesh(a22.collider.verts, a22.collider.idx);
      phys.addStaticMesh(castelo.collider.verts, castelo.collider.idx);
      if (forte.collider.idx.length) phys.addStaticMesh(forte.collider.verts, forte.collider.idx);
    },
  };
}
