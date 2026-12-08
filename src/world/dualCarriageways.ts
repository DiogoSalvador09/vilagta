// Dual carriageways keep their median (8 Dec 2026, Diogo: roads 1:1 with Street View). OSM maps Av. das Comunidades
// Portuguesas, Av. Eng. Sebastiao Ramirez and the like as two one-way ways 6-10 m apart, each with a cycle track
// beside it; the LiDAR kerb widths (align.json) measured each across the whole thing (median included), so the two
// carriageways overlapped into one wide road over the planted median and the cycle tracks (Street View: one lane each
// way, a 4-5 m planted median, a red cycle track). Here a one-way drivable way whose opposite twin runs alongside
// (parallel, the other way, centres 5-14 m apart over most of its length) is narrowed so a median of MEDIAN m stays
// between them, and so it stays off a cycle track beside it. Runs after align.json and the photo road fixes (align.ts).
import type { RawWorld } from './data';

// (Diogo, 8 Dec 2026, Av. das Comunidades Portuguesas: "the lanes are wider, look in Street View": a 4.5 m median and a cap
//  keeping off OSM's cycle track squeezed each carriageway to 3.4 m; Street View rd037 / rd038 / rd040 shows a wide
//  single lane (~5 m) each way, a ~3.5 m planted median, the red cycle track outside the carriageway)
const MEDIAN = 3.6, MIN_W = 4.2;
const dSeg = (x: number, z: number, ax: number, az: number, bx: number, bz: number) => {
  const dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz || 1e-9; let t = ((x - ax) * dx + (z - az) * dz) / L2; t = Math.max(0, Math.min(1, t));
  return { d: Math.hypot(x - ax - t * dx, z - az - t * dz), tx: dx / Math.sqrt(L2), tz: dz / Math.sqrt(L2) };
};

/** Avenues whose two OSM lines sit inside the median (both ~3 m off its middle): spread apart onto the carriageways the
 *  photo shows. Av. Eng. Sebastião Ramirez (Street View rd034, DGT 2023 photo at (205, 745): carriageways' middles ~11 m
 *  apart round a 5 m palm median; OSM's lines 6 m apart, so the game drew one road). Each of its one-way ways moves
 *  `out` m away from its twin, width `w`; nodes shared with other ways move with them. */
// (north side 1.2 m, not 2.8: the inconsistency audit's 2nd pass saw the north carriageway's edge on the building
//  fronts 263080949 / 705786706, 184 m2 under it)
const SPREAD: { name: string; out: number; outN?: number; w: number }[] = [{ name: 'Avenida Engenheiro Sebastião Ramirez', out: 2.8, outN: 1.2, w: 6 }];

export function applyDualCarriageways(r: RawWorld): void {
  const roads = r.roads;
  for (const S of SPREAD) {
    const ni = r.names.indexOf(S.name); if (ni < 0) continue;
    const ways = roads.filter((q) => q.n === ni && q.d === 1 && q.o !== 0 && !q.ra && q.p.length >= 4);
    const moves = new Map<string, [number, number]>();
    for (const q of ways) {
      for (let i = 0; i < q.p.length; i += 2) {
        const x = q.p[i], z = q.p[i + 1];
        // the twin's nearest point: move away from it
        let best: { d: number; px: number; pz: number } | null = null;
        for (const t of ways) { if (t === q) continue; for (let k = 2; k < t.p.length; k += 2) { const ax = t.p[k - 2], az = t.p[k - 1], ex = t.p[k] - ax, ez = t.p[k + 1] - az, L2 = ex * ex + ez * ez || 1, tt = Math.max(0, Math.min(1, ((x - ax) * ex + (z - az) * ez) / L2)); const px = ax + ex * tt, pz = az + ez * tt, d = Math.hypot(x - px, z - pz); if (!best || d < best.d) best = { d, px, pz }; } }
        if (!best || best.d < 5 || best.d > 140) continue;   // (dm: 0.5-14 m apart)
        const ux = (x - best.px) / best.d, uz = (z - best.pz) / best.d, o = uz < 0 && S.outN !== undefined ? S.outN : S.out;
        const k = `${x},${z}`; if (!moves.has(k)) moves.set(k, [ux * o * 10, uz * o * 10]);
      }
      q.w = S.w;
    }
    for (const q of roads) for (let i = 0; i < q.p.length; i += 2) { const m = moves.get(`${q.p[i]},${q.p[i + 1]}`); if (m) { q.p[i] = Math.round(q.p[i] + m[0]); q.p[i + 1] = Math.round(q.p[i + 1] + m[1]); } }
    if (moves.size) console.info('[roads] spread onto their carriageways:', S.name, moves.size, 'nodes');
  }
  const oneway = roads.filter((q) => q.d === 1 && q.o !== 0 && !q.ra && q.p.length >= 4);
  const cycles = roads.filter((q) => q.c === 'cycleway' && q.p.length >= 4);
  // samples every 6 m along a way (metres), with its direction of travel
  const samples = (q: RawWorld['roads'][number]) => { const out: number[][] = []; const sg = q.o < 0 ? -1 : 1;
    for (let i = 0; i + 3 < q.p.length; i += 2) { const ax = q.p[i] / 10, az = q.p[i + 1] / 10, bx = q.p[i + 2] / 10, bz = q.p[i + 3] / 10, L = Math.hypot(bx - ax, bz - az); if (L < 1) continue;
      for (let s = L / 2 % 6; s < L; s += 6) out.push([ax + (bx - ax) * s / L, az + (bz - az) * s / L, sg * (bx - ax) / L, sg * (bz - az) / L]); }
    return out; };
  const nearest = (x: number, z: number, list: RawWorld['roads'], self: RawWorld['roads'][number]) => { let best: { d: number; tx: number; tz: number; q: RawWorld['roads'][number] } | null = null;
    for (const q of list) { if (q === self) continue; const sg = q.o < 0 ? -1 : 1;
      for (let i = 0; i + 3 < q.p.length; i += 2) { const s = dSeg(x, z, q.p[i] / 10, q.p[i + 1] / 10, q.p[i + 2] / 10, q.p[i + 3] / 10); if (!best || s.d < best.d) best = { d: s.d, tx: s.tx * sg, tz: s.tz * sg, q }; } }
    return best; };
  let n = 0;
  for (const q of oneway) {
    const S = samples(q); if (S.length < 3) continue;
    const gaps: number[] = [], cyc: number[] = [];
    for (const [x, z, tx, tz] of S) {
      const t = nearest(x, z, oneway, q);
      if (t && t.d > 5 && t.d < 14 && t.tx * tx + t.tz * tz < -0.85) gaps.push(t.d);
      const c = nearest(x, z, cycles, q);
      if (c && c.d < q.w / 2 + 1.6) cyc.push(c.d);
    }
    if (gaps.length < S.length * 0.6) continue;   // not a twin over most of its length
    gaps.sort((a, b) => a - b); const gap = gaps[Math.floor(gaps.length / 2)];
    const w = Math.min(q.w, Math.max(MIN_W, gap - MEDIAN));   // (widths in metres, points in dm)
    if (w < q.w - 0.2) { q.w = Math.round(w * 10) / 10; n++; }
    // the cycle track beside it goes outside the carriageway, not under it: its nodes within the new edge + its half
    // width are moved out (on the side away from the twin) to 0.3 m beyond the edge
    if (cyc.length > S.length * 0.3) for (const c of cycles) {
      const half = Math.max(1.2, c.w / 2);
      for (let i = 0; i < c.p.length; i += 2) {
        const x = c.p[i] / 10, z = c.p[i + 1] / 10; let bst: { d: number; px: number; pz: number } | null = null;
        for (let k = 2; k < q.p.length; k += 2) { const ax = q.p[k - 2] / 10, az = q.p[k - 1] / 10, ex = q.p[k] / 10 - ax, ez = q.p[k + 1] / 10 - az, L2 = ex * ex + ez * ez || 1, t = Math.max(0, Math.min(1, ((x - ax) * ex + (z - az) * ez) / L2)); if (t <= 0 || t >= 1) continue; const px = ax + ex * t, pz = az + ez * t, d = Math.hypot(x - px, z - pz); if (!bst || d < bst.d) bst = { d, px, pz }; }
        if (!bst || bst.d < 0.3 || bst.d >= q.w / 2 + 0.3 + half - 0.05) continue;
        const o = q.w / 2 + 0.3 + half, nx = (x - bst.px) / bst.d, nz = (z - bst.pz) / bst.d;
        c.p[i] = Math.round((bst.px + nx * o) * 10); c.p[i + 1] = Math.round((bst.pz + nz * o) * 10);
      }
    }
  }
  if (n) console.info('[roads] dual carriageways narrowed to keep their medians:', n);
}
