// Road lines moved onto the real paint (8 Dec 2026, Diogo: "Both": move the roads under the zebras still off the
// paint). Where a measured zebra (crossings.json) sits 1 m+ to the side of the game's carriageway line, the line there
// (one road, 35 m each side, tapered) slides sideways by that much at runtime (src/world/zebraShifts.ts), so the zebra
// is laid on its paint with the road under it. Real zebras run kerb to kerb, so their middle is the carriageway's.
// Input: data/audit/dump.json (the game's roads as built, from tools/map-audit-dump.mjs) and the zebra check
// (tools/zebra-check.mjs writes data/audit/zebra-check.json). Output: public/world/zebra-shifts.json [[x, z, dx, dz]].
import { readFileSync, writeFileSync } from 'node:fs';
const D = JSON.parse(readFileSync('data/audit/dump.json', 'utf8')), R = JSON.parse(readFileSync('data/audit/zebra-check.json', 'utf8')), C = JSON.parse(readFileSync('public/world/crossings.json', 'utf8'));
const out = [];
for (const r of R) {
  if (r.s >= 0.45) continue;
  let best = null; for (const c of C.list) { const d = Math.hypot(c[0] - r.x, c[1] - r.z); if (!best || d < best.d) best = { d, c }; }
  if (!best || best.d > 4) continue;
  const [mx, mz, ux, uz] = best.c;
  // the drivable road whose line runs along the bars (|t.u| > 0.85) nearest the measured middle
  let rb = null;
  for (const rd of D.roads) { if (!rd.d || rd.p.length < 4) continue; for (let i = 0; i + 3 < rd.p.length; i += 2) {
    const ax = rd.p[i], az = rd.p[i + 1], dx = rd.p[i + 2] - ax, dz = rd.p[i + 3] - az, L = Math.hypot(dx, dz); if (L < 0.5) continue;
    if (Math.abs((dx * ux + dz * uz) / L) < 0.85) continue;
    let t = ((mx - ax) * dx + (mz - az) * dz) / (L * L); t = Math.max(0, Math.min(1, t)); const px = ax + dx * t, pz = az + dz * t, d = Math.hypot(mx - px, mz - pz);
    if (!rb || d < rb.d) rb = { d, px, pz, tx: dx / L, tz: dz / L, w: rd.w }; } }
  if (!rb || rb.d < 1 || rb.d > 4) continue;
  // the sideways part only (along the road changes nothing)
  const ox = mx - rb.px, oz = mz - rb.pz, al = ox * rb.tx + oz * rb.tz, sx = ox - al * rb.tx, sz = oz - al * rb.tz;
  out.push([+rb.px.toFixed(2), +rb.pz.toFixed(2), +sx.toFixed(2), +sz.toFixed(2)]);
}
writeFileSync('public/world/zebra-shifts.json', JSON.stringify({ note: 'Road lines slid sideways onto the measured zebra paint (tools/bake-zebra-shifts.mjs): [x, z, dx, dz] metres, at the road line point, applied 35 m each side tapered (src/world/zebraShifts.ts).', list: out }));
console.log(out.length, 'shifts', JSON.stringify(out));
