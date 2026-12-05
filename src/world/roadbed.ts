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
const THREE_DEG = Math.PI / 180;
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

  // ---- a road running alongside one it joins (an on-ramp's acceleration lane, a slip road, a fork): level with it
  // while their ground meets (within both verges of each other), then away from it no steeper than the side slope.
  // Each bed had followed its own land, so the A22's on-ramp at exit 18 ran up beside the carriageway 8 m below it
  // behind a wall of ground, and merged over a ridge (the user, 6 Dec: "a not so smooth mountain that's gonna make the
  // bike jump"). Bigger roads first; each takes the ones it's joined to that rank above it (or a longer one alike).
  {
    const RANK: Record<string, number> = { motorway: 9, trunk: 8, primary: 7, secondary: 6, tertiary: 5, unclassified: 3, motorway_link: 4, trunk_link: 4, primary_link: 4, secondary_link: 4, tertiary_link: 4 };
    const rank = (r: Road) => RANK[r.cls] ?? 2;
    // which beds share a point (a junction) with which
    const vk = (x: number, z: number) => `${Math.round(x)},${Math.round(z)}`;
    const byVert = new Map<string, Set<number>>();
    beds.forEach(({ r }, bi) => { for (let i = 0; i < r.pts.length; i += 2) for (const dx of [-0.5, 0.5]) for (const dz of [-0.5, 0.5]) {
      const k = vk(r.pts[i] + dx, r.pts[i + 1] + dz); let s = byVert.get(k); if (!s) byVert.set(k, (s = new Set())); s.add(bi);
    } });
    const joinedTo = (a: number) => { const out = new Set<number>(), r = beds[a].r; for (let i = 0; i < r.pts.length; i += 2) for (const b of byVert.get(vk(r.pts[i], r.pts[i + 1])) ?? []) if (b !== a) out.add(b); return out; };
    const length = beds.map(({ R }) => R[R.length - 1].s);
    const above = (a: number, b: number) => rank(beds[b].r) > rank(beds[a].r) || (rank(beds[b].r) === rank(beds[a].r) && length[b] > length[a] + 1);
    // the rows in 12 m cells
    const C = 12, cell = new Map<number, [number, number][]>(), ck = (x: number, z: number) => Math.floor(x / C) * 100003 + Math.floor(z / C);
    beds.forEach(({ R }, bi) => R.forEach((w, i) => { const k = ck(w.x, w.z); let l = cell.get(k); if (!l) cell.set(k, (l = [])); l.push([bi, i]); }));
    const order = beds.map((_, i) => i).sort((a, b) => rank(beds[b].r) - rank(beds[a].r) || length[b] - length[a]);
    const COS = Math.cos(THREE_DEG * 35);
    let moved = 0;
    for (const a of order) {
      const { R, verge: va } = beds[a];
      const parents = new Set<number>();
      for (const b of joinedTo(a)) if (above(a, b)) parents.add(b);
      if (!parents.size) continue;
      const dy = new Float32Array(R.length), hit = new Uint8Array(R.length);
      R.forEach((w, i) => {
        if (w.built) return;
        const ha = Math.max(w.hl, w.hr);
        let best: { y: number; lim: number } | null = null, bd = Infinity;
        for (let cx = -2; cx <= 2; cx++) for (let cz = -2; cz <= 2; cz++) {
          const l = cell.get(ck(w.x + cx * C, w.z + cz * C)); if (!l) continue;
          for (const [b, j] of l) {
            if (!parents.has(b)) continue;
            const q = beds[b].R[j], d = Math.hypot(w.x - q.x, w.z - q.z);
            if (d >= bd || d > 40 || Math.abs(w.tx * q.tx + w.tz * q.tz) < COS) continue;
            // beside it, not on past its end (a way that goes on as the other keeps its own grade)
            if (Math.abs((w.x - q.x) * q.tx + (w.z - q.z) * q.tz) > 2.5) continue;
            const lat = (w.z - q.z) * q.tx - (w.x - q.x) * q.tz;
            const gap = Math.abs(lat) - (lat >= 0 ? q.hr : q.hl) - ha;
            bd = d; best = { y: q.y, lim: Math.max(0, gap - va - beds[b].verge) / SLOPE };
          }
        }
        if (!best) return;
        const want = clamp(w.y, best.y - best.lim, best.y + best.lim);
        if (want !== w.y) { dy[i] = want - w.y; hit[i] = 1; }
      });
      if (!hit.some((h) => h)) continue;
      // the correction smoothed along the road (sigma 6 m), so it eases in and out of the level stretch
      const sm = new Float32Array(R.length);
      for (let i = 0; i < R.length; i++) {
        let sw = 0, s = 0;
        for (let j = i; j >= 0 && R[i].s - R[j].s < 15; j--) { const d = R[i].s - R[j].s, wt = Math.exp(-(d * d) / 72); sw += wt; s += wt * dy[j]; }
        for (let j = i + 1; j < R.length && R[j].s - R[i].s < 15; j++) { const d = R[j].s - R[i].s, wt = Math.exp(-(d * d) / 72); sw += wt; s += wt * dy[j]; }
        sm[i] = s / sw;
      }
      // where it must be level, exactly level
      for (let i = 0; i < R.length; i++) { if (R[i].built) continue; R[i].y += hit[i] && Math.abs(dy[i]) > Math.abs(sm[i]) ? dy[i] : sm[i]; }
      moved++;
    }
    console.info(`[roadbed] ${moved} roads levelled with the roads they join alongside`);
  }

  // ---- the ground: every grid point within reach takes the bed of the ribbon it's deepest in (or nearest the edge of),
  // at its own place along it: the row's height plus the grade times how far ahead of the row it is. (The row's height
  // alone made the ground a 2 m staircase under the asphalt: on the A22's 8 % climbs a grid point a metre off its row
  // stood 8 cm proud, through the 5 cm the asphalt lies above it, in blotches all along: the user, 6 Dec.)
  const n = nx * nz, bestE = new Float32Array(n).fill(Infinity), bestY = new Float32Array(n), bestV = new Float32Array(n), bestB = new Uint8Array(n);
  for (const { R, verge } of beds) {
    R.forEach((w, i) => {
      const a = R[Math.max(0, i - 1)], b = R[Math.min(R.length - 1, i + 1)];
      const grade = b.s - a.s > 1e-3 && !w.built ? clamp((b.y - a.y) / (b.s - a.s), -0.3, 0.3) : 0;
      const ext = Math.max(w.hl, w.hr) + verge + SLOPE_MAX;
      if (!inGrid(w.x, w.z, ext)) return;
      const ix0 = Math.max(0, Math.ceil((w.x - ext - box.minx) / step)), ix1 = Math.min(nx - 1, Math.floor((w.x + ext - box.minx) / step));
      const iz0 = Math.max(0, Math.ceil((w.z - ext - box.minz) / step)), iz1 = Math.min(nz - 1, Math.floor((w.z + ext - box.minz) / step));
      for (let iz = iz0; iz <= iz1; iz++) for (let ix = ix0; ix <= ix1; ix++) {
        const vx = box.minx + ix * step - w.x, vz = box.minz + iz * step - w.z;
        const along = vx * w.tx + vz * w.tz, lat = vz * w.tx - vx * w.tz;   // + = right of the points' direction
        const e = Math.max(Math.abs(lat) - (lat >= 0 ? w.hr : w.hl), Math.abs(along) - 1.2);
        const v = iz * nx + ix;
        if (e < bestE[v]) { bestE[v] = e; bestY[v] = w.y + grade * clamp(along, -1.5, 1.5); bestV[v] = verge; bestB[v] = w.built ? 1 : 0; }
      }
    });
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
