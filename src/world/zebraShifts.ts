// Road lines slid sideways onto the real zebra paint (8 Dec 2026, Diogo: "move the roads" under the zebras still off
// the paint). public/world/zebra-shifts.json (tools/bake-zebra-shifts.mjs): [x, z, dx, dz] metres, a point on a road's
// line and how far the measured zebra's middle sits to its side. That road's line moves by it there, eased to nothing
// 35 m each way (its long segments get extra points so the bend stays local); a node it shares with another road moves
// with it, so junctions stay joined. Runs after align.json and the photo road fixes (align.ts).
import type { RawWorld } from './data';

// (35 m bent a straight street into an S, Street View sweep 8 Dec: a short way now moves whole, a long one eases over
//  120 m)
const R = 120, WHOLE = 0;   // (whole-way moves lost six zebras whose streets moved under them: not used)

export async function applyZebraShifts(r: RawWorld): Promise<void> {
  let list: number[][] = [];
  try { const res = await fetch('/world/zebra-shifts.json'); if (!res.ok) return; list = ((await res.json()) as { list: number[][] }).list ?? []; } catch { return; }
  if (!list.length) return;
  const moves = new Map<string, [number, number]>();   // node "x,z" (dm, before) -> move (dm)
  for (const [sx, sz, dx, dz] of list) {
    const X = sx * 10, Z = sz * 10;
    // the drivable road whose line passes through the point
    let rd: RawWorld['roads'][number] | null = null, bd = 1e9;
    for (const q of r.roads) {
      if (!q.d) continue;
      for (let i = 0; i + 3 < q.p.length; i += 2) {
        const ax = q.p[i], az = q.p[i + 1], ex = q.p[i + 2] - ax, ez = q.p[i + 3] - az, L2 = ex * ex + ez * ez || 1;
        const t = Math.max(0, Math.min(1, ((X - ax) * ex + (Z - az) * ez) / L2)), d = Math.hypot(X - ax - ex * t, Z - az - ez * t);
        if (d < bd) { bd = d; rd = q; }
      }
    }
    if (!rd || bd > 15) continue;   // (1.5 m)
    let len = 0; for (let i = 0; i + 3 < rd.p.length; i += 2) len += Math.hypot(rd.p[i + 2] - rd.p[i], rd.p[i + 3] - rd.p[i + 1]) / 10;
    if (len < WHOLE) {   // the whole way moves (its ends with it: the cross streets' last metre follows)
      for (let i = 0; i < rd.p.length; i += 2) { const k = `${rd.p[i]},${rd.p[i + 1]}`, m = moves.get(k) ?? [0, 0]; m[0] += dx * 10; m[1] += dz * 10; moves.set(k, m); }
      continue;
    }
    // extra points every 8 m within reach, so the shift bends the line here and not along a 100 m segment
    const p: number[] = [rd.p[0], rd.p[1]];
    for (let i = 0; i + 3 < rd.p.length; i += 2) {
      const ax = rd.p[i], az = rd.p[i + 1], bx = rd.p[i + 2], bz = rd.p[i + 3], L = Math.hypot(bx - ax, bz - az);
      const n = Math.ceil(L / 80);
      for (let k = 1; k < n; k++) {
        const x = ax + ((bx - ax) * k) / n, z = az + ((bz - az) * k) / n;
        if (Math.hypot(x - X, z - Z) < (R + 10) * 10) p.push(Math.round(x), Math.round(z));
      }
      p.push(bx, bz);
    }
    rd.p = p;
    for (let i = 0; i < p.length; i += 2) {
      const d = Math.hypot(p[i] - X, p[i + 1] - Z) / 10; if (d >= R) continue;
      const w = 0.5 * (1 + Math.cos((Math.PI * d) / R)), k = `${p[i]},${p[i + 1]}`, m = moves.get(k) ?? [0, 0];
      m[0] += dx * 10 * w; m[1] += dz * 10 * w; moves.set(k, m);
    }
  }
  // every road's nodes at those points (shared junctions included) move the same
  for (const q of r.roads) for (let i = 0; i < q.p.length; i += 2) {
    const m = moves.get(`${q.p[i]},${q.p[i + 1]}`); if (!m) continue;
    q.p[i] = Math.round(q.p[i] + m[0]); q.p[i + 1] = Math.round(q.p[i + 1] + m[1]);
  }
}
