// House outlines that run into the lane in front of them (8 Dec 2026, logical check of buildings over a carriageway,
// read on the DGT 2023 photo): on Travessa da Cegonha (705784415, 705784414) and the street at (-1622, 195)
// (1300296287) the roofs start ~1-1.5 m behind where OSM's outlines begin, the lane itself in its place. Each listed
// outline is cut straight along the edge of the lane in front of it (the road segment nearest its middle, + 0.15 m):
// corners on the lane's side are moved back to that line along its normal. Listed ids only: the other footprints over
// a road are canopies over service lanes (fuel stations), which really are over it. Raw world (dm), after the road
// widths are final (align.ts).
import type { RawWorld } from './data';

const IDS = new Set([705784415, 705784414, 1300296287]);

/** Outlines that duplicate part of another: 281278056, a 'garage' drawn inside house 281278055's outline at the house's
 *  own LiDAR height (9.6 m, no lower roof there on the photo). */
const DROP = new Set([281278056]);

export function applyFootprintTrims(r: RawWorld): void {
  for (let i = r.buildings.length - 1; i >= 0; i--) if (DROP.has(r.buildings[i].id)) r.buildings.splice(i, 1);
  const roads = r.roads.filter((q) => q.d === 1);
  let n = 0;
  for (const b of r.buildings) {
    if (!IDS.has(b.id)) continue;
    const m = b.p.length / 2; let cx = 0, cz = 0; for (let i = 0; i < m; i++) { cx += b.p[i * 2] / 10; cz += b.p[i * 2 + 1] / 10; } cx /= m; cz /= m;
    // the lane in front: the segment that overlaps the outline most (sampled), its line and half-width
    let best: { ax: number; az: number; tx: number; tz: number; hw: number; hits: number } | null = null;
    for (const q of roads) for (let k = 2; k < q.p.length; k += 2) {
      const ax = q.p[k - 2] / 10, az = q.p[k - 1] / 10, bx = q.p[k] / 10, bz = q.p[k + 1] / 10, L = Math.hypot(bx - ax, bz - az); if (L < 1) continue;
      const tx = (bx - ax) / L, tz = (bz - az) / L, hw = q.w / 2;
      let hits = 0;
      for (let i = 0; i < m; i++) { const x = b.p[i * 2] / 10, z = b.p[i * 2 + 1] / 10, s = (x - ax) * tx + (z - az) * tz, o = Math.abs((x - ax) * -tz + (z - az) * tx); if (s > -1 && s < L + 1 && o < hw + 0.15) hits++; }
      if (hits && (!best || hits > best.hits)) best = { ax, az, tx, tz, hw, hits };
    }
    if (!best) continue;
    let nx = -best.tz, nz = best.tx; if ((cx - best.ax) * nx + (cz - best.az) * nz < 0) { nx = -nx; nz = -nz; }   // toward the house
    const lim = best.hw + 0.15;
    for (let i = 0; i < m; i++) {
      const x = b.p[i * 2] / 10, z = b.p[i * 2 + 1] / 10, o = (x - best.ax) * nx + (z - best.az) * nz;
      if (o < lim) { b.p[i * 2] = Math.round((x + nx * (lim - o)) * 10); b.p[i * 2 + 1] = Math.round((z + nz * (lim - o)) * 10); n++; }
    }
  }
  if (n) console.info('[buildings] outline corners moved out of the lane:', n);
}

/** The same straight cut for machine-detected (LiDAR) outlines, which join the world after the alignment and may sit
 *  against the west strip's roads: -37 (-1302, 268), -412 (-1820, 287), -202 (-1717, 251) reach 1-2 m into the street
 *  in front of them on the DGT 2023 photo (inconsistency audit, 8 Dec 2026). World level (metres), every world's roads. */
const EXTRA_IDS = new Set([-37, -412, -202]);
export function trimExtraFootprints(buildings: { id: number; pts: Float32Array }[], roadSets: { drivable: boolean; width: number; pts: Float32Array }[][]): void {
  const roads = roadSets.flat().filter((q) => q.drivable);
  for (const b of buildings) {
    if (!EXTRA_IDS.has(b.id)) continue;
    const p = b.pts, m = p.length / 2; let cx = 0, cz = 0; for (let i = 0; i < m; i++) { cx += p[i * 2]; cz += p[i * 2 + 1]; } cx /= m; cz /= m;
    let best: { ax: number; az: number; tx: number; tz: number; hw: number; hits: number } | null = null;
    for (const q of roads) for (let k = 2; k < q.pts.length; k += 2) {
      const ax = q.pts[k - 2], az = q.pts[k - 1], bx = q.pts[k], bz = q.pts[k + 1], L = Math.hypot(bx - ax, bz - az); if (L < 1) continue;
      const tx = (bx - ax) / L, tz = (bz - az) / L, hw = q.width / 2;
      let hits = 0; for (let i = 0; i < m; i++) { const x = p[i * 2], z = p[i * 2 + 1], s = (x - ax) * tx + (z - az) * tz, o = Math.abs((x - ax) * -tz + (z - az) * tx); if (s > -1 && s < L + 1 && o < hw + 0.15) hits++; }
      if (hits && (!best || hits > best.hits)) best = { ax, az, tx, tz, hw, hits };
    }
    if (!best) continue;
    let nx = -best.tz, nz = best.tx; if ((cx - best.ax) * nx + (cz - best.az) * nz < 0) { nx = -nx; nz = -nz; }
    const lim = best.hw + 0.15;
    for (let i = 0; i < m; i++) { const x = p[i * 2], z = p[i * 2 + 1], o = (x - best.ax) * nx + (z - best.az) * nz; if (o < lim) { p[i * 2] = x + nx * (lim - o); p[i * 2 + 1] = z + nz * (lim - o); } }
  }
}
