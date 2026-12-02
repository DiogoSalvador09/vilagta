// Map labels for the GTA-style map: real named areas from OSM (neighbourhoods, the Pombaline town, the forest,
// the salt-marsh reserve, the river, Ayamonte) at their centroids. Output: public/world/labels.json
// [{ name, x, z, kind: 'district' | 'nature' | 'water' | 'town' }] in local metres (x east, z south).
import { readFileSync, writeFileSync } from 'node:fs';

const raw = JSON.parse(readFileSync('data/raw/osm.json', 'utf8'));
const world = JSON.parse(readFileSync('public/world/world.json', 'utf8'));
const O = world.origin;
const phi = (O.lat * Math.PI) / 180;
const M_LAT = 111132.92 - 559.82 * Math.cos(2 * phi) + 1.175 * Math.cos(4 * phi);
const M_LON = 111412.84 * Math.cos(phi) - 93.5 * Math.cos(3 * phi);
const proj = (lat, lon) => [(lon - O.lon) * M_LON, -(lat - O.lat) * M_LAT];

const nodes = new Map(), ways = new Map(), rels = [];
for (const e of raw.elements) { if (e.type === 'node') nodes.set(e.id, e); else if (e.type === 'way') ways.set(e.id, e); else rels.push(e); }
const wayPts = (w) => w.nodes.map((id) => nodes.get(id)).filter(Boolean).map((n) => proj(n.lat, n.lon));
const centroid = (pts) => { let x = 0, z = 0; for (const p of pts) { x += p[0]; z += p[1]; } return [x / pts.length, z / pts.length]; };
const inWide = ([x, z]) => x > world.wide[0] && x < world.wide[2] && z > world.wide[1] && z < world.wide[3];

const out = [];
const add = (name, pts, kind) => { if (!pts.length) return; const c = centroid(pts); if (inWide(c)) out.push({ name, x: Math.round(c[0]), z: Math.round(c[1]), kind }); };

for (const w of ways.values()) {
  const t = w.tags || {};
  if (t.place === 'neighbourhood' && t.name) add(t.name.replace(/\s*\(.*\)\s*/, ''), wayPts(w), 'district');
}
for (const r of rels) {
  const t = r.tags || {};
  const pts = r.members.filter((m) => m.type === 'way').flatMap((m) => (ways.get(m.ref) ? wayPts(ways.get(m.ref)) : []));
  if (r.id === 8552994) add('Cidade Pombalina', pts, 'district');
  else if (r.id === 1210366) add('Mata Nacional', pts, 'nature');
  else if (r.id === 9775640) add('Sapal de Castro Marim', pts, 'nature');
}
for (const n of nodes.values()) {
  const t = n.tags || {};
  if (t.place === 'town' && t.name === 'Ayamonte') add('Ayamonte', [proj(n.lat, n.lon)], 'town');
}
// The river label sits on the water east of the town centre.
out.push({ name: 'Rio Guadiana', x: 420, z: -150, kind: 'water' });
writeFileSync('public/world/labels.json', JSON.stringify(out));
console.log(out);
