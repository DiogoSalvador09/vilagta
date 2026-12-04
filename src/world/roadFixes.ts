// Road shapes fixed from Diogo's photos where the map's polylines are wrong in a way the LiDAR pass can't fix
// (applied to the raw world at load, after align.ts, so kerbs, pavements, markings and traffic all follow).
//  - The corner of Rua Dr. Teófilo Braga (drivable part) into Av. Ministro Duarte Pacheco, by A Económica: OSM has two
//    sharp bends ((-277.2, 48.9) and (-267.8, 55.6)) and a width step from 4.2 m to 5.5 m at the second, which drew a
//    jagged notch. The real road sweeps round one smooth curve at a constant width (Street View 2024-09 / 2026-05).
import type { RawWorld } from './data';

type P = [number, number];

/** The corner's centreline, traced from the Street View car's own positions (2023-08, 2024-09, 2026-05 runs:
 *  (-279.9,48.3) (-276,47.8) (-272,49.3) (-269.7,50.8) (-267.5,53.7) (-266,54.6)): the road keeps straight along
 *  Teófilo Braga until x = -272 and then turns tightly into the avenue. Ends on the existing junction node. */
export const ECONOMICA_CORNER = (() => {
  const K: P[] = [[-277.2, 48.9], [-273.6, 48.9], [-271.0, 49.7], [-269.2, 51.3], [-268.2, 53.4], [-267.8, 55.6]];
  // Catmull-Rom through the traced points, 4 steps per span
  const pts: P[] = [K[0]];
  for (let i = 0; i < K.length - 1; i++) {
    const p0 = K[Math.max(0, i - 1)], p1 = K[i], p2 = K[i + 1], p3 = K[Math.min(K.length - 1, i + 2)];
    for (let k = 1; k <= 4; k++) {
      const t = k / 4, t2 = t * t, t3 = t2 * t;
      const f = (a: number, b: number, c: number, d: number) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
      pts.push([f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])]);
    }
  }
  return { pts, width: 5.5 };
})();

/** Where the street is matched to photos: the generic bollard and invented-ecoponto passes leave these alone. */
const HAND_ZONES: [number, number, number][] = [
  [-268, 56, 15],     // the A Económica corner
  [-298, 62, 12],     // in front of Teófilo Braga 57 / 59 / WSZ (no bins or posts in any photo)
];
export const handPlaced = (x: number, z: number) => HAND_ZONES.some(([cx, cz, r]) => Math.hypot(x - cx, z - cz) < r);

/** Offset a polyline sideways (+ = to the left of travel), for kerb-side placements. */
export function offsetLine(pts: P[], d: number): P[] {
  return pts.map((p, i) => {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
    const tx = b[0] - a[0], tz = b[1] - a[1], L = Math.hypot(tx, tz) || 1;
    return [p[0] + (tz / L) * d, p[1] - (tx / L) * d] as P;
  });
}

export function applyRoadFixes(r: RawWorld): void {
  // Teófilo Braga's drivable way that ends at the avenue: cut it where the curve starts, add the curve as its own way
  const near = (x: number, z: number, p: P, tol = 1.6) => Math.hypot(x / 10 - p[0], z / 10 - p[1]) < tol;
  const C = ECONOMICA_CORNER;
  const i = r.roads.findIndex((rd) => rd.d && rd.n >= 0 && /Te[oó]filo Braga/.test(r.names[rd.n]) && near(rd.p[rd.p.length - 2], rd.p[rd.p.length - 1], C.pts[C.pts.length - 1]));
  if (i < 0) return;
  const rd = r.roads[i];
  // the vertex nearest the curve's start becomes the cut
  let cut = -1, best = 1e9;
  for (let k = 0; k < rd.p.length; k += 2) { const d = Math.hypot(rd.p[k] / 10 - C.pts[0][0], rd.p[k + 1] / 10 - C.pts[0][1]); if (d < best) { best = d; cut = k; } }
  if (best > 1 || cut <= 0) return;
  const head = rd.p.slice(0, cut + 2);
  const end: [number, number] = [rd.p[rd.p.length - 2], rd.p[rd.p.length - 1]];   // keep the exact junction node
  const curve: [number, number][] = [[head[head.length - 2], head[head.length - 1]]];
  for (let k = 1; k < C.pts.length - 1; k++) curve.push([Math.round(C.pts[k][0] * 10), Math.round(C.pts[k][1] * 10)]);
  curve.push(end);
  // one way at one width for the whole bend, starting back at the previous junction (Camilo Castelo Branco): a width
  // change mid-street draws a notch in the kerb, and splitting the bend into pieces draws a sawtooth (both tried)
  const flat = curve.flat();
  const prev = head.slice(0, head.length - 2);          // the straight up to the vertex before the bend
  const last = [prev[prev.length - 2], prev[prev.length - 1], ...flat];
  r.roads.splice(i, 1, ...(prev.length >= 4 ? [{ ...rd, p: prev }] : []), { ...rd, p: last, w: C.width });
  // and the avenue starts at the same width (no step at the junction)
  const av = r.roads.find((q) => q.d && q.n >= 0 && /Duarte Pacheco/.test(r.names[q.n]) && q.p[0] === end[0] && q.p[1] === end[1]);
  if (av) av.w = Math.max(av.w, C.width);
}
