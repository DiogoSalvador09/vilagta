// Bakes the Atlantic coast south of the town for the sea (src/world/sea.ts) from OpenStreetMap's coastline
// (tools/fetch-coast.mjs -> data/raw/coast-osm.json; COAST_OSM overrides the path):
//   line    the coastline from Monte Gordo past the Guadiana's breakwaters to Isla Canela, in game metres,
//           sea on the right of its direction (OSM's rule), both ends carried on 30 km along the coast so the
//           sea reaches the horizon
//   beaches the stretches of it that are sand beach (not the breakwaters, nor the line OSM draws across the
//           river mouth): the shore, foam and wet sand are drawn along these
// Output: public/world/coast.json.   node tools/bake-coast.mjs
import { readFileSync, writeFileSync } from 'node:fs';

const SRC = process.env.COAST_OSM ?? 'data/raw/coast-osm.json';
const osm = JSON.parse(readFileSync(SRC, 'utf8'));
// the game's projection (tools/fetch-ortho.mjs, data.ts): x east, z south, metres from the praça
const LAT0 = 37.19463, LON0 = -7.41563;
const mLon = 111412.84 * Math.cos((LAT0 * Math.PI) / 180), mLat = 111132.92;
const P = (n) => [(n.lon - LON0) * mLon, (LAT0 - n.lat) * mLat];

const nodes = new Map();
for (const e of osm.elements) if (e.type === 'node') nodes.set(e.id, e);
const ways = osm.elements.filter((e) => e.type === 'way' && e.tags?.natural === 'coastline').map((w) => ({ id: w.id, nodes: w.nodes }));
// The Guadiana's mouth: OSM's coastline runs out along the Portuguese breakwater (molhe), across the river and
// back along the Spanish one. Not beach: no shore there (game metres box round the two molhes).
const MOUTH = { minx: 1125, maxx: 1870, minz: 1995, maxz: 3600 };
const inMouth = (p) => p[0] > MOUTH.minx && p[0] < MOUTH.maxx && p[1] > MOUTH.minz && p[1] < MOUTH.maxz;

// chain the ways end to start
const byStart = new Map(ways.map((w) => [w.nodes[0], w]));
const ends = new Set(ways.map((w) => w.nodes[w.nodes.length - 1]));
let head = ways.find((w) => !ends.has(w.nodes[0]));
if (!head) throw new Error('coastline is a loop?');
const chain = [];
const seen = new Set();
for (let w = head; w && !seen.has(w.id); w = byStart.get(w.nodes[w.nodes.length - 1])) {
  seen.add(w.id);
  for (let i = chain.length ? 1 : 0; i < w.nodes.length; i++) chain.push({ id: w.nodes[i], way: w.id });
}
console.log(`chained ${seen.size}/${ways.length} coastline ways, ${chain.length} nodes`);
const pts = chain.map((c) => P(nodes.get(c.id)));

const beachSeg = [];
for (let i = 0; i < pts.length - 1; i++) beachSeg.push(!(inMouth(pts[i]) && inMouth(pts[i + 1])));
const beaches = [];
let cur = null;
for (let i = 0; i < beachSeg.length; i++) {
  if (beachSeg[i]) { if (!cur) { cur = [pts[i]]; beaches.push(cur); } cur.push(pts[i + 1]); } else cur = null;
}

// Douglas-Peucker, 1.5 m
const simplify = (p, eps) => {
  if (p.length < 3) return p;
  const keep = new Uint8Array(p.length); keep[0] = keep[p.length - 1] = 1;
  const st = [[0, p.length - 1]];
  while (st.length) {
    const [a, b] = st.pop();
    let md = 0, mi = -1;
    const dx = p[b][0] - p[a][0], dz = p[b][1] - p[a][1], L = Math.hypot(dx, dz) || 1;
    for (let i = a + 1; i < b; i++) {
      const d = Math.abs((p[i][0] - p[a][0]) * dz - (p[i][1] - p[a][1]) * dx) / L;
      if (d > md) { md = d; mi = i; }
    }
    if (md > eps) { keep[mi] = 1; st.push([a, mi], [mi, b]); }
  }
  return p.filter((_, i) => keep[i]);
};
// carry the ends on along the coast's general direction (the chord over the last ~3 km)
const along = (p, fromEnd) => {
  const q = fromEnd ? p.slice().reverse() : p;
  let k = 1, s = 0;
  while (k < q.length - 1 && s < 3000) { s += Math.hypot(q[k][0] - q[k - 1][0], q[k][1] - q[k - 1][1]); k++; }
  const dx = q[0][0] - q[k][0], dz = q[0][1] - q[k][1], L = Math.hypot(dx, dz);
  return [q[0][0] + (dx / L) * 30000, q[0][1] + (dz / L) * 30000];
};
const line = simplify(pts, 1.5);
const full = [along(line, false), ...line, along(line, true)];
const r1 = (v) => Math.round(v * 10) / 10;
// the mouth: the two breakwaters, root to tip and tip to root, and the water between them (closed across the
// river from the Spanish root back to the Portuguese one)
const mouth = pts.filter(inMouth);
// the crossing: the first long segment after the Portuguese breakwater's tip (the southernmost point)
let tip = 0;
for (let i = 0; i < mouth.length; i++) if (mouth[i][1] > mouth[tip][1]) tip = i;
let cut = tip, cutLen = 0;
for (let i = tip; i < mouth.length - 1; i++) {
  const L = Math.hypot(mouth[i + 1][0] - mouth[i][0], mouth[i + 1][1] - mouth[i][1]);
  if (L > 200) { cut = i; cutLen = L; break; }
}
const out = {
  note: 'Atlantic coastline (OpenStreetMap, ODbL) in game metres, sea on the right of the line; baked by tools/bake-coast.mjs',
  line: full.flat().map(r1),
  beaches: beaches.map((b) => simplify(b, 1.5).flat().map(r1)),
  mouth: mouth.flat().map(r1),
  jetties: [mouth.slice(0, cut + 1), mouth.slice(cut + 1)].map((j) => j.flat().map(r1)),
};
console.log(`mouth ${mouth.length} points, jetties ${out.jetties.map((j) => j.length / 2).join(' + ')} (river crossing ${cutLen.toFixed(0)} m)`);
writeFileSync('public/world/coast.json', JSON.stringify(out));
const len = (b) => { let s = 0; for (let i = 2; i < b.length; i += 2) s += Math.hypot(b[i] - b[i - 2], b[i + 1] - b[i - 1]); return s; };
console.log(`line ${full.length} points; beaches: ${out.beaches.map((b) => `${b.length / 2} pts ${(len(b) / 1000).toFixed(1)} km from ${b[0].toFixed(0)},${b[1].toFixed(0)}`).join(' | ')}`);
