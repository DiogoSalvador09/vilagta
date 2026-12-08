// Zebra crossings on the west strip where the paint really is (8 Dec 2026, Diogo: "be aware of logical
// inconsistencies"; Street View shows zebras along the EN125 out west, the game drew 2): tools/bake-crossings.mjs's
// street scan (lib-ortho / lib-zebra-search, same thresholds) run on the west's own DGT 2023 photo (30 cm,
// data/raw/ortho-oeste) along every drivable road of oeste-world.json -> public/world/oeste-crossings.json, the same
// format as crossings.json; roads.ts adds them to the town's list.
// Usage: ORTHO=data/raw/ortho-oeste node tools/bake-oeste-crossings.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { zebraScore, coverage } from './lib-ortho.mjs';
import { search, refine } from './lib-zebra-search.mjs';
if (!/oeste/.test(process.env.ORTHO ?? '')) { console.error('run with ORTHO=data/raw/ortho-oeste'); process.exit(1); }
const W = JSON.parse(readFileSync('public/world/oeste-world.json', 'utf8'));
const CLS = new Set(['primary', 'secondary', 'tertiary', 'residential', 'unclassified', 'living_street', 'trunk', 'primary_link', 'secondary_link', 'tertiary_link']);
const C = coverage, inside = (x, z) => x > C.minx + 20 && x < C.maxx - 20 && z > C.minz + 20 && z < C.maxz - 20 && !(x > -1831 && z < 1713);   // (the town box has its own)
const R = W.roads.map((r) => ({ c: r.c, d: r.d, ra: r.ra, w: r.w, p: r.p.map((v) => v / 10) }));
const dSeg = (x, z, ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz || 1e-9; let t = ((x - ax) * dx + (z - az) * dz) / L2; t = Math.max(0, Math.min(1, t)); return Math.hypot(x - ax - t * dx, z - az - t * dz); };
const CAR = R.filter((r) => r.d && r.c !== 'service' && r.p.length >= 4);
const onCar = (x, z) => CAR.some((r) => { for (let i = 0; i + 3 < r.p.length; i += 2) if (dSeg(x, z, r.p[i], r.p[i + 1], r.p[i + 2], r.p[i + 3]) < r.w / 2 + 0.5) return true; return false; });
const found = [];
const roads = R.filter((r) => r.d && CLS.has(r.c) && !r.ra && r.w >= 4);
let k = 0;
for (const r of roads) {
  if (++k % 20 === 0) process.stdout.write(`\rscan ${k}/${roads.length}`);
  const L = Math.min(4.5, Math.max(2.2, r.w / 2 - 0.3));
  for (let i = 0; i + 3 < r.p.length; i += 2) {
    const ax = r.p[i], az = r.p[i + 1], bx = r.p[i + 2], bz = r.p[i + 3], Ls = Math.hypot(bx - ax, bz - az); if (Ls < 0.5) continue;
    const ux = (bx - ax) / Ls, uz = (bz - az) / Ls;
    for (let t = 0.3; t < Ls; t += 0.75) {
      const x = ax + ux * t, z = az + uz * t; if (!inside(x, z) || found.some((f) => Math.hypot(f.x - x, f.z - z) < 5)) continue;
      const s = await zebraScore(x, z, ux, uz, L);
      if (s.score >= 0.55) { const b = await search(x, z, 3); if (b.score >= 0.62 && onCar(b.x, b.z)) found.push(b); }
    }
  }
}
// roundabout approaches: their zebras cross one flared carriageway right by the ring, where the street scan's profile
// (both halves of a straight road) reads poorly; a 2-D search round each ring at 6-20 m out, as for OSM nodes
const rings = [];
for (const r of R) { if (!r.ra || r.p.length < 6) continue; let cx = 0, cz = 0; const n = r.p.length / 2; for (let i = 0; i < n; i++) { cx += r.p[i * 2]; cz += r.p[i * 2 + 1]; } cx /= n; cz /= n;
  const g = rings.find((q) => Math.hypot(q.x - cx, q.z - cz) < 40); if (g) g.pts.push(...r.p); else rings.push({ x: cx, z: cz, pts: [...r.p] }); }
for (const g of rings) {
  let cx = 0, cz = 0; const n = g.pts.length / 2; for (let i = 0; i < n; i++) { cx += g.pts[i * 2]; cz += g.pts[i * 2 + 1]; } cx /= n; cz /= n;
  let rad = 0; for (let i = 0; i < n; i++) rad += Math.hypot(g.pts[i * 2] - cx, g.pts[i * 2 + 1] - cz); rad /= n;
  if (!inside(cx, cz)) continue;
  for (let a = 0; a < 360; a += 20) for (const d of [rad + 8, rad + 15]) {
    const x = cx + Math.cos(a * Math.PI / 180) * d, z = cz + Math.sin(a * Math.PI / 180) * d;
    if (!onCar(x, z) || found.some((f) => Math.hypot(f.x - x, f.z - z) < 5)) continue;
    const b = await search(x, z, 5); if (b.score >= 0.55 && onCar(b.x, b.z)) found.push(b);
  }
}
for (let i = 0; i < found.length; i++) found[i] = await refine(found[i]);
found.sort((a, b) => b.score - a.score);
const list = [];
for (const f of found) if (!list.some((q) => Math.hypot(q[0] - f.x, q[1] - f.z) < 4)) list.push([+f.x.toFixed(2), +f.z.toFixed(2), +f.ux.toFixed(4), +f.uz.toFixed(4), +f.score.toFixed(2), 0]);
writeFileSync('public/world/oeste-crossings.json', JSON.stringify({ v: 1, note: 'West strip zebra crossings measured on the DGT 2023 aerial photo (CC BY 4.0) by tools/bake-oeste-crossings.mjs; crossings.json format', coverage: { minx: C.minx, minz: C.minz, maxx: C.maxx, maxz: C.maxz }, list }));
console.log(`\r${list.length} west crossings written`);
