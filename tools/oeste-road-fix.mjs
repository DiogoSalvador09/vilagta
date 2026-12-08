// The west strip's side streets to their real width and line (8 Dec 2026, Diogo: "be aware of logical inconsistencies"):
// OSM gives every residential lane its default 6.5 m, the 2023 photo measures many at 4-4.5 m, and the too-wide
// lanes ran over house corners (seven buildings by the EN125's hotel side street, Beco das Rosas...). From
// tools/audit-road-photo.mjs's measurements (data/audit/oeste-roads.json: per road the photo's asphalt band width
// and the line's sideways offset from it, with how well the samples agree):
//  - side streets (residential, unclassified, living street, service) whose band is clearly narrower: the band + 0.6 m
//    (its gutters read lighter than asphalt), at least 3.6 m;
//  - any non-primary road whose line sits >= 1.5 m off the band's middle, samples agreeing within 0.8 m: the whole
//    way moved onto it, its nodes shared with other ways moved with it (junctions stay joined).
// Rewrites public/world/oeste-world.json in place; idempotent (each fix is recorded in its `roadfix` list).
// Run after bake.mjs + oeste-cut.mjs and before tools/bake-oeste-verges.mjs.
// Usage: node tools/audit-road-photo.mjs public/world/oeste-world.json data/raw/ortho-oeste oeste && node tools/oeste-road-fix.mjs
import { readFileSync, writeFileSync } from 'node:fs';
const W = JSON.parse(readFileSync('public/world/oeste-world.json', 'utf8'));
const A = JSON.parse(readFileSync('data/audit/oeste-roads.json', 'utf8')).all;
const done = new Set((W.roadfix ?? []).map((f) => f.at.join(',')));
const SIDE = new Set(['residential', 'unclassified', 'living_street', 'service']);
const near = (q) => { let best = null;
  for (const r of W.roads) { if (!r.d || r.w !== q.gameW) continue;
    for (let i = 2; i < r.p.length; i += 2) { const ax = r.p[i - 2] / 10, az = r.p[i - 1] / 10, ex = r.p[i] / 10 - ax, ez = r.p[i + 1] / 10 - az, L2 = ex * ex + ez * ez || 1;
      const t = Math.max(0, Math.min(1, ((q.at[0] - ax) * ex + (q.at[1] - az) * ez) / L2)), d = Math.hypot(q.at[0] - ax - ex * t, q.at[1] - az - ez * t);
      if (d < 0.6 && (!best || d < best.d)) best = { r, d }; } }
  return best?.r ?? null; };
const moves = new Map(); let nw = 0, no = 0;
W.roadfix = W.roadfix ?? [];
for (const q of A) {
  if (done.has(q.at.join(','))) continue;
  const r = near(q); if (!r) continue;
  const fix = { at: q.at, name: q.name, cls: q.cls };
  if (SIDE.has(q.cls) && q.mad < 1.5 && q.n >= 4 && q.photoW >= 3 && q.photoW + 0.8 < r.w) { fix.w = [r.w, Math.round(Math.max(3.6, q.photoW + 0.6) * 10) / 10]; r.w = fix.w[1]; nw++; }
  // (not where the band is wider than the road: it took in parking or pavement, its middle isn't the road's; Rua dos
  //  Pinheiros' 2.3 m move onto its band put it over a house)
  if (q.cls !== 'primary' && Math.abs(q.off) >= 1.5 && q.mad < 0.8 && q.n >= 5 && q.photoW <= r.w + 0.5) {
    // each node moves by off along the left normal of its segment(s) (the audit's n = (-uz, ux), off toward +n)
    const p = r.p, n = p.length / 2;
    for (let i = 0; i < n; i++) {
      let nx = 0, nz = 0;
      for (const [a, b] of [[i - 1, i], [i, i + 1]]) { if (a < 0 || b >= n) continue; const dx = p[b * 2] - p[a * 2], dz = p[b * 2 + 1] - p[a * 2 + 1], L = Math.hypot(dx, dz) || 1; nx += -dz / L; nz += dx / L; }
      const L = Math.hypot(nx, nz) || 1, k = `${p[i * 2]},${p[i * 2 + 1]}`;
      if (!moves.has(k)) moves.set(k, [nx / L * q.off * 10, nz / L * q.off * 10]);
    }
    fix.off = q.off; no++;
  }
  if (fix.w || fix.off) W.roadfix.push(fix);
}
// read off the photo by hand where the audit's samples spread too much (mad >= 1.5):
//  - the lane north from the EN125 by the Rosa Linda hotel (-2525.5, 628): ~4 m of asphalt, the OSM line on its east
//    edge, the houses' footprints up to the line (7 of them under the 6.5 m road); 4 m, moved 1 m east (open plot)
//  - the street north from the EN125 at (-2762, 697): ~5 m between the houses, two buildings' fronts under the 6.5 m road
//  - the service lane at (-2478, 1660): its line on the small building's west wall; the ~4 m paved strip is 2 m west
//  - the service lane at (-1748, 381): ~6-7 m of paving, its line 3.2 m east of the middle, on the house row (the
//    inconsistency audit, building -537 over it): 6 m, moved 3.2 m west
const MANUAL = [{ at: [-2525.5, 628], w: 4, shift: [0.9, -0.43] }, { at: [-2762.3, 697], w: 4.8, shift: [0, 0] }, { at: [-2478.3, 1659.7], w: 4, shift: [-2, 0] }, { at: [-1748.1, 381.3], w: 6, shift: [-3.1, 0.55] }];
for (const q of MANUAL) {
  if (done.has(q.at.join(','))) continue;
  let best = null;
  for (const r of W.roads) { if (!r.d) continue; for (let i = 2; i < r.p.length; i += 2) { const ax = r.p[i - 2] / 10, az = r.p[i - 1] / 10, ex = r.p[i] / 10 - ax, ez = r.p[i + 1] / 10 - az, L2 = ex * ex + ez * ez || 1;
    const t = Math.max(0, Math.min(1, ((q.at[0] - ax) * ex + (q.at[1] - az) * ez) / L2)), d = Math.hypot(q.at[0] - ax - ex * t, q.at[1] - az - ez * t); if (d < 2 && (!best || d < best.d)) best = { r, d }; } }
  if (!best) continue;
  const fix = { at: q.at, name: best.r.n >= 0 ? W.names[best.r.n] : null, cls: best.r.c, w: [best.r.w, q.w], shift: q.shift, manual: true };
  best.r.w = q.w;
  for (let i = 0; i < best.r.p.length; i += 2) { const k = `${best.r.p[i]},${best.r.p[i + 1]}`; if (!moves.has(k)) moves.set(k, [q.shift[0] * 10, q.shift[1] * 10]); }
  W.roadfix.push(fix); nw++; no++;
}
// The EN125 between its first two roundabouts west of town (x -1944 .. -2232; 8 Dec 2026, Street View pairs every 25 m
// both ways, data/en125/before-*.jpg, + a colour profile across the road every 20-30 m on the 2023 photo): ~7 m of
// asphalt (two lanes and their edge lines), its middle ~0.5 m south of OSM's line; OSM's 9 m put the street-tree rows
// (LiDAR crowns 3-5.6 m off the line) on the asphalt and left no room for the paver strip south of it. Every primary
// way wholly inside the stretch: 7 m, moved 0.5 m south.
const EN125_STRETCH = { x0: -2232, x1: -1944, w: 7, south: 0.5 };
if (!done.has('en125,-2232,-1944')) {
  let k = 0;
  for (const r of W.roads) {
    if (!r.d || r.c !== 'primary' || r.ra) continue;
    const xs = Array.from({ length: r.p.length / 2 }, (_, i) => r.p[i * 2] / 10);
    if (!xs.every((x) => x >= EN125_STRETCH.x0 - 1 && x <= EN125_STRETCH.x1 + 1)) continue;
    r.w = EN125_STRETCH.w; k++;
    const p = r.p, n = p.length / 2;
    for (let i = 0; i < n; i++) {
      let nx = 0, nz = 0;
      for (const [a, b] of [[i - 1, i], [i, i + 1]]) { if (a < 0 || b >= n) continue; const dx = p[b * 2] - p[a * 2], dz = p[b * 2 + 1] - p[a * 2 + 1], L = Math.hypot(dx, dz) || 1; nx += -dz / L; nz += dx / L; }
      const L = Math.hypot(nx, nz) || 1; nx /= L; nz /= L; if (nz < 0) { nx = -nx; nz = -nz; }
      const key = `${p[i * 2]},${p[i * 2 + 1]}`; if (!moves.has(key)) moves.set(key, [nx * EN125_STRETCH.south * 10, nz * EN125_STRETCH.south * 10]);
    }
  }
  W.roadfix.push({ at: ['en125', -2232, -1944], name: 'Avenida Fernando Salgueiro Maia', cls: 'primary', w: [9, 7], shift: [0, EN125_STRETCH.south], manual: true, ways: k }); nw += k; no += k;
}
for (const r of W.roads) for (let i = 0; i < r.p.length; i += 2) { const m = moves.get(`${r.p[i]},${r.p[i + 1]}`); if (m) { r.p[i] = Math.round(r.p[i] + m[0]); r.p[i + 1] = Math.round(r.p[i + 1] + m[1]); } }
writeFileSync('public/world/oeste-world.json', JSON.stringify(W));
console.log(`west roads from the photo: ${nw} narrowed, ${no} moved onto their asphalt (${W.roadfix.length} fixes recorded)`);
for (const f of W.roadfix.slice(-40)) console.log(' ', JSON.stringify(f));
