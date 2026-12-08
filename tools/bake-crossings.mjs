// Zebra crossings where the paint really is (8 Dec 2026, Diogo: "crosswalks placed wrongly"). The game placed each
// OSM crossing node's zebra on its road and pushed it out of the junction; checked against the DGT 2023 aerial photo
// (30 cm), most real zebras were 3-8 m away, and some streets had two where the game drew one between them.
//  1. around every OSM crossing node inside the photo: the best zebra within 12 m (every position, every 10 deg;
//     lib-zebra-search.mjs), kept at score >= 0.5;
//  2. every street of the game (its LiDAR-aligned roads, from data/audit/dump.json: tools/map-audit-dump.mjs) scanned
//     every 0.75 m for the zebra rhythm, hits refined the same way: the crossings OSM doesn't have;
// grouped within 4 m. Writes public/world/crossings.json { coverage (game metres), list: [x, z, ux, uz, score] }
// (x, z metres = the middle of the bars; u = the bars' direction, along the road). roads.ts uses these inside
// `coverage`; outside it (Ayamonte: Spain, no DGT photo) the OSM nodes as before.
// Writes data/audit/crossings-review.json (OSM nodes the photo couldn't confirm) for a look.
// Usage: node tools/map-audit-dump.mjs (once), then node tools/bake-crossings.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { zebraScore, coverage } from './lib-ortho.mjs';
import { search, refine } from './lib-zebra-search.mjs';
const D = JSON.parse(readFileSync('data/audit/dump.json', 'utf8'));
const NODES = readFileSync('src/world/ground/osmNodes.ts', 'utf8').match(/CROSSINGS: readonly number\[\] = \[([^\]]+)\]/)[1].split(',').map(Number);
const CLS = new Set(['primary', 'secondary', 'tertiary', 'residential', 'unclassified', 'living_street', 'trunk', 'primary_link', 'secondary_link', 'tertiary_link']);
const C = coverage, inside = (x, z) => x > C.minx + 20 && x < C.maxx - 20 && z > C.minz + 20 && z < C.maxz - 20;
const found = [], review = [], keep = [];
// OSM nodes the photo couldn't confirm were all looked at on Street View (May 2026, 8 Dec, tools/sv-look.mjs, both
// approaches): 18 have a zebra (faded / under trees in 2023), kept; these 2 have none (a cobbled square; a road with
// no markings), dropped.
const SV_NONE = [[181.4, 228], [-417.3, 294.1]];
// on a drivable carriageway (the game's roads, their mapped width)
const CAR = D.roads.filter((r) => r.d && r.c !== 'service' && r.p.length >= 4);
const dSeg = (x, z, ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz || 1e-9; let t = ((x - ax) * dx + (z - az) * dz) / L2; t = Math.max(0, Math.min(1, t)); return Math.hypot(x - ax - t * dx, z - az - t * dz); };
const ANY = D.roads.filter((r) => r.d && r.p.length >= 4);
const onRoad = (x, z) => ANY.some((r) => { for (let i = 0; i + 3 < r.p.length; i += 2) if (dSeg(x, z, r.p[i], r.p[i + 1], r.p[i + 2], r.p[i + 3]) < r.w / 2 + 2) return true; return false; });
const onCar = (x, z) => CAR.some((r) => { for (let i = 0; i + 3 < r.p.length; i += 2) if (dSeg(x, z, r.p[i], r.p[i + 1], r.p[i + 2], r.p[i + 3]) < r.w / 2 + 0.5) return true; return false; });

// --outside: only the crossings outside the photo box (Castro Marim's side, Ayamonte), measured on the 64 m crops of
// tools/fetch-xing-crops.mjs (DGT / IGN PNOA) and added to the existing crossings.json (list + replaced: the OSM nodes
// they stand for, which the game then skips)
if (process.argv.includes('--outside')) {
  const J = JSON.parse(readFileSync('public/world/crossings.json', 'utf8')), cov = J.coverage, add = [], replaced = [];
  const inCov = (x, z) => x > cov.minx && x < cov.maxx && z > cov.minz && z < cov.maxz;
  for (let i = 0; i < NODES.length; i += 2) {
    const x = NODES[i], z = NODES[i + 1]; if (inCov(x, z)) continue;
    const b = await search(x, z, 12);
    if (b.score >= 0.42 && onRoad(b.x, b.z) && (b.score >= 0.5 || Math.hypot(b.x - x, b.z - z) < 6)) { const f = await refine(b); add.push([f.x, f.z, f.ux, f.uz, f.score, 1]); replaced.push([x, z]); }
  }
  J.list = J.list.filter((c) => inCov(c[0], c[1])).concat(add); J.replaced = replaced;
  J.note += ' Outside coverage: crossings measured on 64 m crops (DGT OrtoSat 2023 / IGN PNOA, CC BY 4.0) replace the OSM nodes in `replaced`.';
  writeFileSync('public/world/crossings.json', JSON.stringify(J));
  console.log(`outside the photo box: ${add.length} OSM crossings measured`);
  process.exit(0);
}
// 1. OSM nodes
let n = 0;
for (let i = 0; i < NODES.length; i += 2) {
  const x = NODES[i], z = NODES[i + 1]; if (!inside(x, z)) continue;
  if (++n % 20 === 0) process.stdout.write(`\rOSM nodes ${n}`);
  const b = await search(x, z, 12);
  // OSM says a crossing is here: a fainter zebra counts, if it's on a road (not roof tiles or a tree's leaves) and,
  // when faint, close to the node; otherwise the node is kept as OSM has it (roads.ts places it the old way)
  const ok = b.score >= 0.42 && onRoad(b.x, b.z) && (b.score >= 0.5 || Math.hypot(b.x - x, b.z - z) < 6);
  if (ok) found.push({ ...b, from: 'osm' }); else { review.push({ x, z, best: b }); if (!SV_NONE.some(([a, c]) => Math.hypot(a - x, c - z) < 0.5)) keep.push([x, z]); }   // OSM says a crossing is here: a fainter zebra counts
}
console.log(`\rOSM nodes in the photo: ${n}, zebra found near ${n - review.length}`);

// 2. street scan for the rest
const roads = D.roads.filter((r) => r.d && CLS.has(r.c) && !r.ra && r.w >= 4);
let k = 0;
for (const r of roads) {
  if (++k % 50 === 0) process.stdout.write(`\rscan ${k}/${roads.length}`);
  const L = Math.min(4.5, Math.max(2.2, r.w / 2 - 0.3));
  for (let i = 0; i + 3 < r.p.length; i += 2) {
    const ax = r.p[i], az = r.p[i + 1], bx = r.p[i + 2], bz = r.p[i + 3], Ls = Math.hypot(bx - ax, bz - az); if (Ls < 0.5) continue;
    const ux = (bx - ax) / Ls, uz = (bz - az) / Ls;
    for (let t = 0.3; t < Ls; t += 0.75) {
      const x = ax + ux * t, z = az + uz * t; if (!inside(x, z) || found.some((f) => Math.hypot(f.x - x, f.z - z) < 5)) continue;
      const s = await zebraScore(x, z, ux, uz, L);
      if (s.score >= 0.55) { const b = await search(x, z, 3); if (b.score >= 0.62 && onCar(b.x, b.z)) found.push({ ...b, from: 'photo' }); }   // photo only: clear paint, on a carriageway (not a roof, a tree, a car park)
    }
  }
}
console.log(`\rscan done: ${found.filter((f) => f.from === 'photo').length} crossings OSM doesn't have`);

// each one's middle from its bars (the search's 6 m window can sit off-centre on a narrow zebra)
for (let i = 0; i < found.length; i++) found[i] = await refine(found[i]);
// group within 4 m (keep the best)
found.sort((a, b) => b.score - a.score);
const list = [];
for (const f of found) if (!list.some((q) => Math.hypot(q[0] - f.x, q[1] - f.z) < 4)) list.push([f.x, f.z, f.ux, f.uz, f.score, f.from === 'osm' ? 1 : 0]);
writeFileSync('public/world/crossings.json', JSON.stringify({ v: 1, note: 'Zebra crossings measured on the DGT 2023 aerial photo (CC BY 4.0) by tools/bake-crossings.mjs: [x, z, ux, uz, score, osm (1 = an OSM crossing node confirmed it)], metres (middle of the bars; u = the bars\' direction). Inside coverage the game uses these instead of the OSM crossing nodes; osmKept = OSM nodes the photo could not confirm (no zebra visible: trees, shade, faded), placed from OSM as before.', coverage: { minx: +(C.minx + 20).toFixed(1), minz: +(C.minz + 20).toFixed(1), maxx: +(C.maxx - 20).toFixed(1), maxz: +(C.maxz - 20).toFixed(1) }, list, osmKept: keep }));
writeFileSync('data/audit/crossings-review.json', JSON.stringify(review));
console.log(`${list.length} crossings written; ${review.length} OSM nodes not confirmed (data/audit/crossings-review.json)`);
