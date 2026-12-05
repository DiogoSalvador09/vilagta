// The north's main roads on beds of their own. Its ground is a 6 m grid (world/norte.ts) and the asphalt ribbons lie
// on it at three points across (world/roads.ts): wherever the grid creases between them - a hillside reaching a
// carriageway's edge, the 6 m steps of the land a motorway was cut through - the ground came up through the asphalt
// (the A22 short of the Ponte, 5 Dec). So each road gets a bed, as roads are built: level across, its rise and fall
// the land's smoothed along it (a local line fit, so it holds its grade to its ends and meets the roads it joins), the
// ground cut or filled to it under the road and a grid cell's diagonal either side (no triangle under the asphalt keeps
// a corner on the slope), then a 1:1.5 slope back to the land. The ground here is the physics' heightfield too: the
// cars ride the beds.
import type { Road } from './data';
import type { Terrain } from './ground';

const BED = new Set(['motorway', 'motorway_link', 'trunk', 'trunk_link', 'primary', 'primary_link', 'secondary', 'secondary_link', 'tertiary', 'tertiary_link', 'unclassified']);
/** Smoothing along (m, the line fit's gaussian sigma): a motorway's grade changes slowest. */
const SIGMA: Record<string, number> = { motorway: 18, trunk: 14, motorway_link: 9, trunk_link: 9, primary: 12, secondary: 10 };
/** Flat past the ribbon's edge before the slope: a motorway's a full cell's diagonal, the others' most of it. */
const VERGE: Record<string, number> = { motorway: 8.5, trunk: 8.5 };
const VERGE_DEF = 6.5, SLOPE = 1.5, SLOPE_MAX = 24, BLEND_END = 30;

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const smooth = (a: number, b: number, v: number) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

/** A height the beds of one class of road (`cls`, motorways by default) must reach at a point (a bridge deck's end),
 *  blended in over `r` m. */
export interface Pin { x: number; z: number; y: number; r: number; cls?: string }
export interface BedOpts {
  /** The land before: what the beds follow (the near box's LiDAR inside it, the grid round it). */
  land: (x: number, z: number) => number;
  /** Grid points left as they are (under the near box). */
  keep: (x: number, z: number) => boolean;
  /** A dual carriageway's middle by (x, z) on one of its carriageways heading (tx, tz): both then follow the land
   *  there, and lie level with each other. */
  median?: (r: Road, x: number, z: number, tx: number, tz: number) => [number, number] | null;
  /** A built road's own height where it has one (an embankment between decks), else null: the bed there exactly. */
  deck?: (x: number, z: number) => number | null;
  pins?: Pin[];
  /** The highest the beds may raise the ground at a point (under a bridge's deck: its flat runs past a road's end
   *  would come up through it). */
  ceil?: (x: number, z: number) => number;
}

interface Row { x: number; z: number; tx: number; tz: number; s: number; hl: number; hr: number; y: number; vert: boolean; built?: boolean }

/** Rows every <= 2 m along a road: its points' direction, the ribbon's reach left and right (a motorway's lopsided). */
function roadRows(r: Road): Row[] {
  const p = r.pts, out: Row[] = [];
  let acc = 0;
  for (let i = 0; i + 3 < p.length; i += 2) {
    const ax = p[i], az = p[i + 1], dx = p[i + 2] - ax, dz = p[i + 3] - az, L = Math.hypot(dx, dz);
    if (L < 1e-3) continue;
    const tx = dx / L, tz = dz / L, k = Math.max(1, Math.ceil(L / 2));
    for (let j = out.length ? 1 : 0; j <= k; j++) {
      const t = j / k, x = ax + dx * t, z = az + dz * t;
      const S = r.motorway ? r.motorway(x, z) : null;
      out.push({ x, z, tx, tz, s: acc + L * t, hl: S ? -S[0] : r.width / 2, hr: S ? S[3] : r.width / 2, y: 0, vert: j === 0 || j === k });
    }
    acc += L;
  }
  return out;
}

/** Triangle-split sampling of a height grid laid out like a Terrain's (the mesh's own diagonal). */
export function gridSampler(h: ArrayLike<number>, t: Terrain): (x: number, z: number) => number {
  const { box, step, nx, nz } = t;
  return (x, z) => {
    const fx = clamp((x - box.minx) / step, 0, nx - 1.001), fz = clamp((z - box.minz) / step, 0, nz - 1.001);
    const ix = Math.floor(fx), iz = Math.floor(fz), tx = fx - ix, tz = fz - iz, i = iz * nx + ix;
    const a = h[i], b = h[i + 1], c = h[i + nx], d = h[i + nx + 1];
    return tx + tz <= 1 ? a + (b - a) * tx + (c - a) * tz : d + (c - d) * (1 - tx) + (b - d) * (1 - tz);
  };
}

/**
 * Beds the roads (those of the classes above that aren't bridges) into the terrain's grid, in place. Returns the
 * land as it was (for what must know the drop beside a road: the guardrails).
 */
export function bedRoads(roads: Road[], terrain: Terrain, o: BedOpts): (x: number, z: number) => number {
  const t0 = performance.now();
  const land0 = gridSampler(Float32Array.from(terrain.h), terrain);
  const { box, step, nx, nz } = terrain;
  const inGrid = (x: number, z: number, m: number) => x > box.minx - m && x < box.maxx + m && z > box.minz - m && z < box.maxz + m;
  const beds: { r: Road; R: Row[]; verge: number }[] = [];

  // ---- the beds: the land under each row (or its carriageways' middle), five samples 3 m apart, line-fit along
  for (const r of roads) {
    if (!r.drivable || r.bridge || !BED.has(r.cls) || r.pts.length < 4) continue;
    const R = roadRows(r);
    if (R.length < 2 || !R.some((w) => inGrid(w.x, w.z, 40))) continue;
    const sg = r.oneway < 0 ? -1 : 1;
    const g = R.map((w) => {
      const m = o.median ? o.median(r, w.x, w.z, w.tx * sg, w.tz * sg) : null;
      const cx = m ? m[0] : w.x, cz = m ? m[1] : w.z;
      return (o.land(cx, cz) + o.land(cx + w.tx * 3, cz + w.tz * 3) + o.land(cx - w.tx * 3, cz - w.tz * 3) + o.land(cx - w.tz * 3, cz + w.tx * 3) + o.land(cx + w.tz * 3, cz - w.tx * 3)) / 5;
    });
    const sig = SIGMA[r.cls] ?? 8, win = sig * 2.5;
    let lo = 0;
    for (let i = 0; i < R.length; i++) {
      while (R[lo].s < R[i].s - win) lo++;
      let sw = 0, sd = 0, sdd = 0, sy = 0, syd = 0;
      for (let j = lo; j < R.length && R[j].s <= R[i].s + win; j++) {
        const d = R[j].s - R[i].s, w = Math.exp((-d * d) / (2 * sig * sig));
        sw += w; sd += w * d; sdd += w * d * d; sy += w * g[j]; syd += w * g[j] * d;
      }
      // y = a + b d by weighted least squares; a is the bed here
      const det = sw * sdd - sd * sd;
      R[i].y = Math.abs(det) > 1e-6 ? (sy * sdd - syd * sd) / det : sy / sw;
    }
    if (o.deck) for (const w of R) { const y = o.deck(w.x, w.z); if (y !== null) { w.y = y; w.built = true; } }
    beds.push({ r, R, verge: VERGE[r.cls] ?? VERGE_DEF });
  }

  // ---- the decks' ends the motorways' beds must meet
  for (const p of o.pins ?? []) for (const { r, R } of beds) if (r.cls === (p.cls ?? 'motorway')) for (const w of R) {
    const d = Math.hypot(w.x - p.x, w.z - p.z);
    if (d < p.r) w.y += (p.y - w.y) * (1 - smooth(0, p.r, d));
  }

  // ---- where roads meet, one height: a road ending on another's middle takes that one's, roads ending together their
  // mean, each blended in over its last 30 m
  const key = (x: number, z: number) => `${Math.round(x * 10)},${Math.round(z * 10)}`;
  const at = new Map<string, { y: number; end: boolean }[]>();
  for (const { R } of beds) R.forEach((w, i) => {
    if (!w.vert) return;
    const k = key(w.x, w.z); let l = at.get(k); if (!l) at.set(k, (l = []));
    l.push({ y: w.y, end: i === 0 || i === R.length - 1 });
  });
  for (const { R } of beds) {
    const total = R[R.length - 1].s;
    for (const [i0, dir] of [[0, 1], [R.length - 1, -1]] as const) {
      const l = at.get(key(R[i0].x, R[i0].z));
      if (!l || l.length < 2) continue;
      const mids = l.filter((e) => !e.end);
      const src = mids.length ? mids : l;
      const target = src.reduce((a, e) => a + e.y, 0) / src.length, dy = target - R[i0].y;
      const L = Math.min(BLEND_END, total / 2);
      for (let i = i0; i >= 0 && i < R.length && Math.abs(R[i].s - R[i0].s) < L; i += dir) R[i].y += dy * (1 - smooth(0, L, Math.abs(R[i].s - R[i0].s)));
    }
  }

  // ---- the ground: every grid point within reach takes the bed of the ribbon it's deepest in (or nearest the edge of)
  const n = nx * nz, bestE = new Float32Array(n).fill(Infinity), bestY = new Float32Array(n), bestV = new Float32Array(n), bestB = new Uint8Array(n);
  for (const { R, verge } of beds) {
    for (const w of R) {
      const ext = Math.max(w.hl, w.hr) + verge + SLOPE_MAX;
      if (!inGrid(w.x, w.z, ext)) continue;
      const ix0 = Math.max(0, Math.ceil((w.x - ext - box.minx) / step)), ix1 = Math.min(nx - 1, Math.floor((w.x + ext - box.minx) / step));
      const iz0 = Math.max(0, Math.ceil((w.z - ext - box.minz) / step)), iz1 = Math.min(nz - 1, Math.floor((w.z + ext - box.minz) / step));
      for (let iz = iz0; iz <= iz1; iz++) for (let ix = ix0; ix <= ix1; ix++) {
        const vx = box.minx + ix * step - w.x, vz = box.minz + iz * step - w.z;
        const along = vx * w.tx + vz * w.tz, lat = vz * w.tx - vx * w.tz;   // + = right of the points' direction
        const e = Math.max(Math.abs(lat) - (lat >= 0 ? w.hr : w.hl), Math.abs(along) - 1.2);
        const v = iz * nx + ix;
        if (e < bestE[v]) { bestE[v] = e; bestY[v] = w.y; bestV[v] = verge; bestB[v] = w.built ? 1 : 0; }
      }
    }
  }
  let carved = 0;
  for (let iz = 0; iz < nz; iz++) for (let ix = 0; ix < nx; ix++) {
    const v = iz * nx + ix, e = bestE[v];
    if (!(e < bestV[v] + SLOPE_MAX)) continue;
    const x = box.minx + ix * step, z = box.minz + iz * step;
    if (o.keep(x, z)) continue;
    const h0 = terrain.h[v], dy = bestY[v] - h0;
    if (dy > 0 && terrain.water[v] > 0.3 && !bestB[v]) continue;   // no filling into the water (but a built embankment)
    const W = clamp(Math.abs(dy) * SLOPE, 2, SLOPE_MAX), k = 1 - smooth(bestV[v], bestV[v] + W, e);
    if (k <= 0) continue;
    let h = h0 + dy * k;
    if (o.ceil && h > h0) h = Math.max(h0, Math.min(h, o.ceil(x, z)));
    terrain.h[v] = h;
    carved++;
  }
  console.info(`[roadbed] ${beds.length} roads, ${carved} ground points cut or filled, ${(performance.now() - t0).toFixed(0)} ms`);
  return land0;
}
