// Dual carriageways keep their median (8 Dec 2026, Diogo: roads 1:1 with Street View). OSM maps Av. das Comunidades
// Portuguesas, Av. Eng. Sebastiao Ramirez and the like as two one-way ways 6-10 m apart, each with a cycle track
// beside it; the LiDAR kerb widths (align.json) measured each across the whole thing (median included), so the two
// carriageways overlapped into one wide road over the planted median and the cycle tracks (Street View: one lane each
// way, a 4-5 m planted median, a red cycle track). Here a one-way drivable way whose opposite twin runs alongside
// (parallel, the other way, centres 5-14 m apart over most of its length) is narrowed so a median of MEDIAN m stays
// between them, and so it stays off a cycle track beside it. Runs after align.json and the photo road fixes (align.ts).
import type { RawWorld } from './data';

const MEDIAN = 4.5, MIN_W = 3.4;
const dSeg = (x: number, z: number, ax: number, az: number, bx: number, bz: number) => {
  const dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz || 1e-9; let t = ((x - ax) * dx + (z - az) * dz) / L2; t = Math.max(0, Math.min(1, t));
  return { d: Math.hypot(x - ax - t * dx, z - az - t * dz), tx: dx / Math.sqrt(L2), tz: dz / Math.sqrt(L2) };
};

export function applyDualCarriageways(r: RawWorld): void {
  const roads = r.roads;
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
    let w = Math.min(q.w, Math.max(MIN_W, gap - MEDIAN));   // (widths in metres, points in dm)
    if (cyc.length > S.length * 0.5) { cyc.sort((a, b) => a - b); w = Math.min(w, Math.max(MIN_W, 2 * (cyc[Math.floor(cyc.length / 2)] - 1.4))); }
    if (w < q.w - 0.2) { q.w = Math.round(w * 10) / 10; n++; }
  }
  if (n) console.info('[roads] dual carriageways narrowed to keep their medians:', n);
}
