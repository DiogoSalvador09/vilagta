// Tyre grip by surface and rain (W2). A multiplier on tyre friction, 1.0 = dry asphalt.
// Real tyre-road friction coefficients (peak mu, passenger tyres): dry asphalt ~0.8, wet asphalt ~0.5,
// sand / loose dirt ~0.45-0.5, grass ~0.35-0.45. ABS stops from 60 km/h: dry 14 m, wet 19 m, sandy 24 m,
// which fits braking distance d = V^2 / (254 f) (V km/h, d m): 3600 / (254 * 0.8) = 17.7 m dry.
// So: paving (calçada / footway) ~0.95, dirt 0.47/0.8 ~0.6, grass 0.4/0.8 = 0.5; wet paved 0.5/0.8 ~0.62,
// wet dirt / grass x0.85 (mud / wet grass is a bit worse, but loose surfaces were already low).
// Same classes the ground painter uses (world/ground/masks.ts): roads + verges, footways, areas.
import type { World } from '../world/data';
import { nightUniforms } from '../world/lighting';

export type SurfaceKind = 'asphalt' | 'paving' | 'dirt' | 'grass';

const DRY: Record<SurfaceKind, number> = { asphalt: 1.0, paving: 0.95, dirt: 0.6, grass: 0.5 };
const WET: Record<SurfaceKind, number> = { asphalt: 0.62, paving: 0.62, dirt: 0.85, grass: 0.85 };   // x at full wet

const GRASS = new Set(['park', 'pitch', 'field', 'forest', 'scrub', 'marsh']);
const DIRT = new Set(['sand', 'mud']);
const PAVED = new Set(['plaza', 'parking', 'industrial', 'court', 'track', 'pool']);

const B = 64;   // bucket size (m) of the spatial index
interface Seg { ax: number; az: number; bx: number; bz: number; r2: number; kind: SurfaceKind; pri: number }
interface Poly { a: { pts: Float32Array; holes: Float32Array[] }; kind: SurfaceKind; pri: number; minx: number; minz: number; maxx: number; maxz: number }
const segs = new Map<number, Seg[]>();
const polys = new Map<number, Poly[]>();
const cache = new Map<number, SurfaceKind>();
let ready = false;

const key = (i: number, j: number) => (i + 32768) * 65536 + (j + 32768);
const push = <T>(m: Map<number, T[]>, k: number, v: T) => { const l = m.get(k); if (l) l.push(v); else m.set(k, [v]); };

/** Builds the lookup index from the world data (call once after loadWorld). */
export function initSurface(world: World) {
  segs.clear(); polys.clear(); cache.clear();
  world.areas.forEach((a, n) => {
    const kind: SurfaceKind | null = GRASS.has(a.kind) ? 'grass' : DIRT.has(a.kind) ? 'dirt' : PAVED.has(a.kind) ? 'paving' : null;
    if (!kind) return;
    let minx = Infinity, minz = Infinity, maxx = -Infinity, maxz = -Infinity;
    for (let i = 0; i < a.pts.length; i += 2) { minx = Math.min(minx, a.pts[i]); maxx = Math.max(maxx, a.pts[i]); minz = Math.min(minz, a.pts[i + 1]); maxz = Math.max(maxz, a.pts[i + 1]); }
    const p: Poly = { a, kind, pri: n, minx, minz, maxx, maxz };
    for (let i = Math.floor(minx / B); i <= Math.floor(maxx / B); i++) for (let j = Math.floor(minz / B); j <= Math.floor(maxz / B); j++) push(polys, key(i, j), p);
  });
  for (const r of world.roads) {
    if (r.cls === 'ferry') continue;
    let kind: SurfaceKind, half: number, pri: number;
    const unpaved = !!r.surface && /unpaved|dirt|gravel|ground|sand|earth|grass|compacted/.test(r.surface);
    if (r.drivable) { kind = unpaved ? 'dirt' : 'asphalt'; half = r.width / 2; pri = 2; }
    else if (r.cls === 'path' || r.cls === 'track') { kind = r.surface && /asphalt|paved|concrete/.test(r.surface) ? 'paving' : 'dirt'; half = r.width / 2; pri = 1; }
    else { kind = unpaved ? 'dirt' : 'paving'; half = r.width / 2; pri = 1; }
    if (r.drivable) {   // the verge / pavement beside the asphalt
      const sv: number = half + 2.5;
      addLine(r.pts, sv * sv, 'paving', 0);
    }
    addLine(r.pts, half * half, kind, pri);
  }
  ready = true;
}

function addLine(p: Float32Array, r2: number, kind: SurfaceKind, pri: number) {
  const pad = Math.sqrt(r2);
  for (let k = 0; k + 3 < p.length; k += 2) {
    const s: Seg = { ax: p[k], az: p[k + 1], bx: p[k + 2], bz: p[k + 3], r2, kind, pri };
    const i0 = Math.floor((Math.min(s.ax, s.bx) - pad) / B), i1 = Math.floor((Math.max(s.ax, s.bx) + pad) / B);
    const j0 = Math.floor((Math.min(s.az, s.bz) - pad) / B), j1 = Math.floor((Math.max(s.az, s.bz) + pad) / B);
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) push(segs, key(i, j), s);
  }
}

function inRing(p: Float32Array, x: number, z: number): boolean {
  let c = false;
  for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) {
    const xi = p[i], zi = p[i + 1], xj = p[j], zj = p[j + 1];
    if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c;
  }
  return c;
}

function classify(x: number, z: number): SurfaceKind {
  const k = key(Math.floor(x / B), Math.floor(z / B));
  let best: SurfaceKind | null = null, bp = -1;
  for (const s of segs.get(k) ?? []) {
    if (s.pri <= bp) continue;
    const dx = s.bx - s.ax, dz = s.bz - s.az, l2 = dx * dx + dz * dz;
    const t = l2 > 0 ? Math.max(0, Math.min(1, ((x - s.ax) * dx + (z - s.az) * dz) / l2)) : 0;
    const ex = s.ax + dx * t - x, ez = s.az + dz * t - z;
    if (ex * ex + ez * ez <= s.r2) { best = s.kind; bp = s.pri; }
  }
  if (bp >= 1 && best) return best;   // road / footpath ribbons are painted over the areas
  let area: SurfaceKind | null = null, ap = -1;
  for (const p of polys.get(k) ?? []) {
    if (p.pri <= ap || x < p.minx || x > p.maxx || z < p.minz || z > p.maxz) continue;
    if (inRing(p.a.pts, x, z) && !p.a.holes.some((h) => inRing(h, x, z))) { area = p.kind; ap = p.pri; }
  }
  // verge / pavement beside a road wins over a park edge; otherwise the area, else bare (unpaved) ground
  return best ?? area ?? 'dirt';
}

/** What the ground is made of at (x, z), cached per 1 m cell. Before initSurface: asphalt. */
export function surfaceAt(x: number, z: number): SurfaceKind {
  if (!ready) return 'asphalt';
  const i = Math.floor(x), j = Math.floor(z), k = key(i, j);
  let s = cache.get(k);
  if (s === undefined) {
    if (cache.size > 200000) cache.clear();
    s = classify(i + 0.5, j + 0.5);
    cache.set(k, s);
  }
  return s;
}

/** How wet the ground is now (0 dry .. 1 soaked): the rain's wet-film level (world/rain.ts soaks / dries it). */
export function wetness(): number { return nightUniforms.uWet.value; }

/** Tyre grip multiplier at (x, z), 1.0 = dry asphalt; `wet` 0..1 (defaults to the rain's current wetness). */
export function gripAt(x: number, z: number, wet: number = wetness()): number {
  const s = surfaceAt(x, z);
  return DRY[s] * (1 + (WET[s] - 1) * Math.max(0, Math.min(1, wet)));
}
