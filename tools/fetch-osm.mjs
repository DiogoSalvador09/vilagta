// Downloads the raw OpenStreetMap data for the playable town and the Ayamonte backdrop.
// Output: data/raw/osm.json (merged elements, de-duplicated by type+id).
// Uses the main OSM API (Overpass mirrors refused us); each bbox stays under its 50k-node cap.
import { writeFileSync, mkdirSync } from 'node:fs';

const API = 'https://api.openstreetmap.org/api/0.6';
const UA = { 'User-Agent': 'vila-game-bake/0.1' };

// [minLon, minLat, maxLon, maxLat]
const BOXES = {
  town: [-7.434, 37.181, -7.407, 37.207],
  ayamonte: [-7.407, 37.196, -7.392, 37.222],
};

// Relations whose members cross the boxes: fetched in full so their polygons close.
const FULL_RELATIONS = [12502400 /* Guadiana water */, 1210366 /* Mata Nacional (pines) */, 6455027, 10953840 /* wetlands */, 8842650 /* scrub */];

async function get(url) {
  for (let i = 0; i < 4; i++) {
    const r = await fetch(url, { headers: UA });
    if (r.ok) return r.json();
    console.warn(`  ${r.status} on ${url}, retry ${i + 1}`);
    await new Promise((res) => setTimeout(res, 3000 * (i + 1)));
  }
  throw new Error(`failed: ${url}`);
}

const all = new Map();
const add = (els) => { for (const e of els) all.set(`${e.type}/${e.id}`, e); };

for (const [name, b] of Object.entries(BOXES)) {
  console.log(`fetching ${name} ${b.join(',')}`);
  add((await get(`${API}/map.json?bbox=${b.join(',')}`)).elements);
}
for (const id of FULL_RELATIONS) {
  console.log(`fetching relation ${id} (full)`);
  add((await get(`${API}/relation/${id}/full.json`)).elements);
}

mkdirSync('data/raw', { recursive: true });
const elements = [...all.values()];
writeFileSync('data/raw/osm.json', JSON.stringify({ fetched: new Date().toISOString(), boxes: BOXES, elements }));
console.log(`saved ${elements.length} elements`);
