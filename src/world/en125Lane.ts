// The EN125's red cycle lane (Av. Fernando Salgueiro Maia and on west to Monte Gordo's roundabout; 8 Dec 2026, Street
// View road sweep rd022 / rd044 / rd047 / rd048 / rd058 / rd061 / rd062: a continuous red lane on the road's SOUTH
// side, right beside the carriageway, the pavement beyond). The game drew none: in town OSM's cycleway lies 3-8 m off
// the centre line, half under the asphalt and the rest under the raised pavement slab (kerbs.ts); out west OSM has
// no lane at all. Here a red ribbon 2 m wide, 0.3 m outside the EN125's south edge, from x -809 to the western
// roundabout, broken at the roundabouts; on the town's pavement slab (its top) inside the town box, on the ground out
// west. lanePolys() also tells the lamp placement where the lane is (poles moved off it).
import * as THREE from 'three';
import type { World } from './data';
import type { Terrain } from './ground';
import { islandRings } from './roundaboutIslands';

const X0 = -3115, X1 = -809, W = 2.0, GAP = 0.3, SLAB = 0.16;
/** Where a paver strip with the street trees and lamp posts runs between the road and the lane (Street View pairs every
 *  25 m + the 2023 photo, 8 Dec 2026: x -1944 .. -2232, ~2 m of pavers): the lane starts that far out. */
export const STRIPS: { x0: number; x1: number; gap: number }[] = [{ x0: -2232, x1: -1944, gap: 2.0 }];
const gapAt = (x: number) => STRIPS.find((q) => x >= q.x0 && x <= q.x1)?.gap ?? GAP;
const MUNICIPIO: { dir: [number, number]; z0: number; z1: number }[] = [{ dir: [1, 0], z0: -15, z1: 60 }, { dir: [-1, 0], z0: -250, z1: -190 }];
const isEn125 = (r: World['roads'][number]) => r.drivable && r.cls === 'primary' && !r.roundabout && (r.name === 'Avenida Fernando Salgueiro Maia' || r.name === null)
  && Array.from({ length: r.pts.length / 2 }, (_, k) => r.pts[k * 2]).every((x) => x > X0 - 30 && x < X1 + 30)
  && Array.from({ length: r.pts.length / 2 }, (_, k) => r.pts[k * 2 + 1]).every((z) => z > 150 && z < 900);

/** The lane's centre lines (x, z pairs) and its width. */
export function lanePolys(worlds: World[]): { pts: number[][]; w: number } {
  const rings = islandRings(worlds);
  const out: number[][] = [];
  const lanes: { test: (r: World['roads'][number]) => boolean; dir: [number, number]; keep: (x: number, z: number) => boolean }[] = [
    { test: isEn125, dir: [0, 1], keep: (x) => x >= X0 && x <= X1 },
    // Av. Municipio de Playa (Street View rd008, Mapillary 2023 every 25 m): the red lane on the EAST side round rd008
    // (z 60 .. -15); past rd043 (z -190 .. -250) on the WEST side; elsewhere the photos don't settle it (rd007 shows it west)
    ...MUNICIPIO.map((m) => ({ test: (r: World['roads'][number]) => r.drivable && r.name === 'Avenida Municipio de Playa', dir: m.dir, keep: (_x: number, z: number) => z <= m.z1 && z >= m.z0 })),
  ];
  for (const Ln of lanes) for (const Wd of worlds) for (const r of Wd.roads) {
    if (!Ln.test(r)) continue;
    const p = r.pts, n = p.length / 2;
    let cur: number[] = [];
    for (let i = 0; i < n; i++) {
      // the node's normal (mean of its segments'), turned south (+z)
      let nx = 0, nz = 0;
      for (const [a, b] of [[i - 1, i], [i, i + 1]]) { if (a < 0 || b >= n) continue; const dx = p[b * 2] - p[a * 2], dz = p[b * 2 + 1] - p[a * 2 + 1], L = Math.hypot(dx, dz) || 1; nx += -dz / L; nz += dx / L; }
      const L = Math.hypot(nx, nz) || 1; nx /= L; nz /= L; if (nx * Ln.dir[0] + nz * Ln.dir[1] < 0) { nx = -nx; nz = -nz; }
      const off = r.width / 2 + gapAt(p[i * 2]) + W / 2, x = p[i * 2] + nx * off, z = p[i * 2 + 1] + nz * off;
      const atRing = rings.some((q) => Math.hypot(x - q.cx, z - q.cz) < q.R + 16) || !Ln.keep(x, z);
      if (atRing) { if (cur.length >= 4) out.push(cur); cur = []; continue; }
      cur.push(x, z);
    }
    if (cur.length >= 4) out.push(cur);
  }
  return { pts: out, w: W };
}

export function buildEn125Lane(worlds: World[], terrain: Terrain): THREE.Mesh | null {
  const { pts } = lanePolys(worlds); if (!pts.length) return null;
  const nb = terrain.box, inTown = (x: number, z: number) => x > nb.minx + 3 && x < nb.maxx - 3 && z > nb.minz + 3 && z < nb.maxz - 3;
  const pos: number[] = [], idx: number[] = [];
  for (const p of pts) {
    // resampled every 2 m so the ribbon follows the ground
    const S: number[] = [];
    for (let i = 0; i + 3 < p.length; i += 2) { const ax = p[i], az = p[i + 1], bx = p[i + 2], bz = p[i + 3], L = Math.hypot(bx - ax, bz - az), k = Math.max(1, Math.ceil(L / 2)); for (let j = 0; j < k; j++) S.push(ax + (bx - ax) * j / k, az + (bz - az) * j / k); }
    S.push(p[p.length - 2], p[p.length - 1]);
    const m = S.length / 2, base = pos.length / 3;
    for (let i = 0; i < m; i++) {
      const a = Math.max(0, i - 1), b = Math.min(m - 1, i + 1), dx = S[b * 2] - S[a * 2], dz = S[b * 2 + 1] - S[a * 2 + 1], L = Math.hypot(dx, dz) || 1, nx = -dz / L * W / 2, nz = dx / L * W / 2;
      for (const sg of [1, -1]) { const x = S[i * 2] + nx * sg, z = S[i * 2 + 1] + nz * sg; pos.push(x, terrain.heightAt(x, z) + (inTown(x, z) ? SLAB + 0.015 : 0.035), z); }
      if (i) { const q = base + (i - 1) * 2; idx.push(q, q + 2, q + 1, q + 1, q + 2, q + 3); }
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
  g.setAttribute('normal', new THREE.Float32BufferAttribute(new Float32Array(pos.length).map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
  // (faces may wind either way along a way: normals straight up, lit as the ground, drawn both sides)
  const mat = new THREE.MeshStandardMaterial({ color: 0x8f3b33, roughness: 0.82, metalness: 0, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const m = new THREE.Mesh(g, mat); m.name = 'en125-lane'; m.receiveShadow = true;
  return m;
}

/** Moves a point that stands on the lane to 0.6 m beyond its outer (south) edge; null if it isn't on it. */
export function offLane(lane: { pts: number[][]; w: number }, x: number, z: number): [number, number] | null {
  let best: { d: number; px: number; pz: number; nx: number; nz: number } | null = null;
  for (const p of lane.pts) for (let i = 2; i < p.length; i += 2) {
    const ax = p[i - 2], az = p[i - 1], ex = p[i] - ax, ez = p[i + 1] - az, L2 = ex * ex + ez * ez || 1, t = Math.max(0, Math.min(1, ((x - ax) * ex + (z - az) * ez) / L2));
    const px = ax + ex * t, pz = az + ez * t, d = Math.hypot(x - px, z - pz);
    if (!best || d < best.d) { const L = Math.sqrt(L2); let nx = -ez / L, nz = ex / L; if (nz < 0) { nx = -nx; nz = -nz; } best = { d, px, pz, nx, nz }; }
  }
  if (!best || best.d > lane.w / 2 + 0.3) return null;
  const o = lane.w / 2 + 0.6;
  return [best.px + best.nx * o, best.pz + best.nz * o];
}
