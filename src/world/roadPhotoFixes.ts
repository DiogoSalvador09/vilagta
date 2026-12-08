// Roads put back on the asphalt the DGT 2023 photo shows (8 Dec 2026, inconsistency audit: trees in the road). Where a
// way is drawn far wider than its asphalt and off its line, the tree rows beside the real road ended up under the game's
// road (trees.ts then pushed them to its edge, crowns over the lanes):
//  - Av. de Castro Marim (x -971 .. -281): 12 m drawn, ~6-7 m of asphalt between its two tree rows, the line ~2.5 m
//    south of the asphalt's middle: 7 m, moved 2.5 m north;
//  - the paved lane OSM calls a track at (-1690, -46): ~6 m of asphalt drawn 3.2 m wide and 2.6 m south of it: a
//    residential road 5.5 m wide, moved 2.6 m north.
// Each fix moves every node of the matched ways along the way's local normal (the side given), nodes shared with other
// ways moving with them (junctions stay joined). Raw world (dm), after the road widths are final (align.ts).
import type { RawWorld } from './data';

type Fix = { name?: string; at?: [number, number]; w: number; cls?: string; shift: number; toward: [number, number] };
/** One way (the one through `at`) moved onto the middle of the photo's asphalt band: `off` m along its left normal (the
 *  audit's measurement: 9-18 samples each, spread <= 0.5 m; data/audit/agent/findings.json road-offset-from-photo):
 *  Av. das Comunidades Portuguesas' carriageways (its west one ~3-4 m out on the verge) and Rua do Exército (3 m onto
 *  the house fronts). Narrow grid streets the photo misreads (shadow, parked cars) are not on this list, nor the
 *  avenue's south end (-560, 870 .. 910): moved there, the Street View camera on the real carriageway (rd040) stood
 *  on the game's median (the photo read the light median as asphalt). */
const ONTO: [number, number, number][] = [[-604.5, 761.7, -2], [-666.2, 599.1, -2.5], [-727.9, 444.1, -3], [-733.9, 248, -3], [-409.1, -176.2, -3]];
const FIXES: Fix[] = [
  { name: 'Avenida de Castro Marím', w: 7, shift: 2.5, toward: [0, -1] },
  { at: [-1690, -46], w: 5.5, cls: 'residential', shift: 2.6, toward: [0, -1] },
];

export function applyRoadPhotoFixes(r: RawWorld): void {
  const moves = new Map<string, [number, number]>();
  for (const F of FIXES) {
    const ni = F.name ? r.names.indexOf(F.name) : -1;
    const ways = r.roads.filter((q) => {
      if (q.d !== 1) return false;
      if (F.name) return q.n === ni;
      if (!F.at) return false;
      for (let i = 2; i < q.p.length; i += 2) { const ax = q.p[i - 2] / 10, az = q.p[i - 1] / 10, ex = q.p[i] / 10 - ax, ez = q.p[i + 1] / 10 - az, L2 = ex * ex + ez * ez || 1, t = Math.max(0, Math.min(1, ((F.at[0] - ax) * ex + (F.at[1] - az) * ez) / L2)); if (Math.hypot(F.at[0] - ax - ex * t, F.at[1] - az - ez * t) < 3) return true; }
      return false;
    });
    for (const q of ways) {
      q.w = F.w; if (F.cls) q.c = F.cls;
      const n = q.p.length / 2;
      for (let i = 0; i < n; i++) {
        let nx = 0, nz = 0;
        for (const [a, b] of [[i - 1, i], [i, i + 1]]) { if (a < 0 || b >= n) continue; const dx = q.p[b * 2] - q.p[a * 2], dz = q.p[b * 2 + 1] - q.p[a * 2 + 1], L = Math.hypot(dx, dz) || 1; nx += -dz / L; nz += dx / L; }
        const L = Math.hypot(nx, nz) || 1; nx /= L; nz /= L; if (nx * F.toward[0] + nz * F.toward[1] < 0) { nx = -nx; nz = -nz; }
        const k = `${q.p[i * 2]},${q.p[i * 2 + 1]}`; if (!moves.has(k)) moves.set(k, [nx * F.shift * 10, nz * F.shift * 10]);
      }
    }
    if (ways.length) console.info('[roads] put on the photo\'s asphalt:', F.name ?? F.at, ways.length, 'ways');
  }
  for (const [x, z, off] of ONTO) {
    let best: { q: RawWorld['roads'][number]; d: number } | null = null;
    for (const q of r.roads) { if (q.d !== 1) continue; for (let i = 2; i < q.p.length; i += 2) { const ax = q.p[i - 2] / 10, az = q.p[i - 1] / 10, ex = q.p[i] / 10 - ax, ez = q.p[i + 1] / 10 - az, L2 = ex * ex + ez * ez || 1, t = Math.max(0, Math.min(1, ((x - ax) * ex + (z - az) * ez) / L2)), d = Math.hypot(x - ax - ex * t, z - az - ez * t); if (d < 2 && (!best || d < best.d)) best = { q, d }; } }
    if (!best) continue;
    const q = best.q, n = q.p.length / 2;
    for (let i = 0; i < n; i++) {
      let nx = 0, nz = 0;
      for (const [a, b] of [[i - 1, i], [i, i + 1]]) { if (a < 0 || b >= n) continue; const dx = q.p[b * 2] - q.p[a * 2], dz = q.p[b * 2 + 1] - q.p[a * 2 + 1], L = Math.hypot(dx, dz) || 1; nx += -dz / L; nz += dx / L; }
      const L = Math.hypot(nx, nz) || 1, k = `${q.p[i * 2]},${q.p[i * 2 + 1]}`;
      if (!moves.has(k)) moves.set(k, [nx / L * off * 10, nz / L * off * 10]);
    }
  }
  for (const q of r.roads) for (let i = 0; i < q.p.length; i += 2) { const m = moves.get(`${q.p[i]},${q.p[i + 1]}`); if (m) { q.p[i] = Math.round(q.p[i] + m[0]); q.p[i + 1] = Math.round(q.p[i + 1] + m[1]); } }
}
