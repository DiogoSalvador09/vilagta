// Road ends that make no sense (8 Dec 2026, inconsistency audit, 2nd pass, data/audit/agent2): ways that stop 2-4 m
// short of the street they meet, leaving a strip of bare ground in the junction (Rua do Encalhe, Rua da Utopia, the
// EN125's west end and its slip road, ...), and a service road running 13 m out over the marina water.
//  - an end no other way touches, with a drivable way ahead of it (within 6 m and 45 degrees of its heading, or within
//    14 m nearly straight on) and no building in between, is carried onto that way's centreline;
//  - an end standing on water is cut back to the water's edge.
// World level (metres), every world's ways together, before the roads are built (main.ts).
import type { World } from './data';
import type { Terrain } from './ground';

const key = (x: number, z: number) => `${Math.round(x * 20)},${Math.round(z * 20)}`;

export function fixRoadEnds(worlds: World[], terrain: Terrain): void {
  const ways = worlds.flatMap((w) => w.roads).filter((r) => r.drivable && r.pts.length >= 4);
  // buildings, for the connector test (an end is never carried through a building)
  const blds = worlds.flatMap((w) => w.buildings).map((b) => { let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity; for (let i = 0; i < b.pts.length; i += 2) { x0 = Math.min(x0, b.pts[i]); x1 = Math.max(x1, b.pts[i]); z0 = Math.min(z0, b.pts[i + 1]); z1 = Math.max(z1, b.pts[i + 1]); } return { p: b.pts, x0, z0, x1, z1 }; });
  const inBld = (x: number, z: number) => blds.some((b) => { if (x < b.x0 || x > b.x1 || z < b.z0 || z > b.z1) return false; let c = false; for (let i = 0, j = b.p.length - 2; i < b.p.length; j = i, i += 2) { if ((b.p[i + 1] > z) !== (b.p[j + 1] > z) && x < ((b.p[j] - b.p[i]) * (z - b.p[i + 1])) / (b.p[j + 1] - b.p[i + 1]) + b.p[i]) c = !c; } return c; });
  const clear = (ax: number, az: number, bx: number, bz: number) => { const L = Math.hypot(bx - ax, bz - az); for (let t = 0.5; t < L; t += 1) { if (inBld(ax + (bx - ax) * t / L, az + (bz - az) * t / L)) return false; } return true; };
  const deg = new Map<string, number>();
  for (const r of ways) for (let i = 0; i < r.pts.length; i += 2) { const k = key(r.pts[i], r.pts[i + 1]); deg.set(k, (deg.get(k) ?? 0) + 1); }
  let snapped = 0, trimmed = 0;
  for (const r of ways) {
    for (const end of [0, 1]) {
      const n = r.pts.length / 2, i = end ? n - 1 : 0, j = end ? n - 2 : 1;
      const ex = r.pts[i * 2], ez = r.pts[i * 2 + 1];
      if ((deg.get(key(ex, ez)) ?? 0) > 1) continue;   // a junction already
      const dx = ex - r.pts[j * 2], dz = ez - r.pts[j * 2 + 1], dl = Math.hypot(dx, dz); if (dl < 0.5) continue;
      const ux = dx / dl, uz = dz / dl;
      let best: { d: number; x: number; z: number } | null = null;
      for (const q of ways) { if (q === r) continue;
        for (let k = 2; k < q.pts.length; k += 2) {
          const ax = q.pts[k - 2], az = q.pts[k - 1], sx = q.pts[k] - ax, sz = q.pts[k + 1] - az, L2 = sx * sx + sz * sz || 1, t = Math.max(0, Math.min(1, ((ex - ax) * sx + (ez - az) * sz) / L2));
          const px = ax + sx * t, pz = az + sz * t, vx = px - ex, vz = pz - ez, d = Math.hypot(vx, vz);
          if (d < 0.4 || d > 14) continue;
          const cos = (vx * ux + vz * uz) / d;
          if (cos < 0.7 || (d > 6 && cos < 0.9)) continue;   // not ahead of the end (further out: nearly straight ahead only)
          if (!best || d < best.d) best = { d, x: px, z: pz };
        } }
      if (best && clear(ex, ez, best.x, best.z)) { const p = Float32Array.from(r.pts); p[i * 2] = best.x; p[i * 2 + 1] = best.z; r.pts = p; snapped++; }
    }
    // ends on water: drop points standing on water, then bring the last one to the edge
    for (const end of [0, 1]) {
      let p = Array.from(r.pts);
      const at = (k: number) => (end ? p.length / 2 - 1 - k : k);
      if (!terrain.isWater(p[at(0) * 2], p[at(0) * 2 + 1])) continue;
      while (p.length > 4 && terrain.isWater(p[at(1) * 2], p[at(1) * 2 + 1])) { if (end) p = p.slice(0, -2); else p = p.slice(2); }
      if (p.length < 4 || terrain.isWater(p[at(1) * 2], p[at(1) * 2 + 1])) continue;
      let lx = p[at(1) * 2], lz = p[at(1) * 2 + 1], wx = p[at(0) * 2], wz = p[at(0) * 2 + 1];
      for (let it = 0; it < 18; it++) { const mx = (lx + wx) / 2, mz = (lz + wz) / 2; if (terrain.isWater(mx, mz)) { wx = mx; wz = mz; } else { lx = mx; lz = mz; } }
      p[at(0) * 2] = lx; p[at(0) * 2 + 1] = lz; r.pts = Float32Array.from(p); trimmed++;
    }
  }
  if (snapped || trimmed) console.info('[roads] ends carried to the street ahead:', snapped, ' cut back from the water:', trimmed);
}
