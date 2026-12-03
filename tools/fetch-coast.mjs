// Downloads the coast south of the town from OpenStreetMap: the Atlantic coastline, the beaches and dunes, the
// breakwaters at the Guadiana's mouth. The town box (fetch-osm.mjs) stops ~1 km short of the sea.
// Output: data/raw/coast-osm.json (Overpass JSON: ways with their nodes, multipolygon relations in full).
import { writeFileSync, mkdirSync } from 'node:fs';

// [south, west, north, east]: from Monte Gordo's beach to the breakwaters, past the edge of the backdrop.
const BOX = [37.145, -7.475, 37.19, -7.37];
const Q = `[out:json][timeout:90];
(
  way["natural"="coastline"](${BOX});
  nwr["natural"~"^(beach|sand|dune|shoal|scrub|heath|grassland|wood|water|wetland|bare_rock)$"](${BOX});
  nwr["landuse"~"^(forest|grass|meadow)$"](${BOX});
  way["man_made"~"^(breakwater|groyne|pier)$"](${BOX});
  way["leisure"~"^(beach_resort|park)$"](${BOX});
);
out body;
>;
out skel qt;`;

const MIRRORS = ['https://overpass-api.de/api/interpreter', 'https://overpass.kumi.systems/api/interpreter', 'https://maps.mail.ru/osm/tools/overpass/api/interpreter'];
let data = null;
for (const url of MIRRORS) {
  try {
    console.log(`querying ${url}`);
    const r = await fetch(url, { method: 'POST', headers: { 'User-Agent': 'vila-game-bake/0.1', 'Content-Type': 'application/x-www-form-urlencoded' }, body: 'data=' + encodeURIComponent(Q) });
    if (!r.ok) { console.warn(`  ${r.status}`); continue; }
    data = await r.json();
    break;
  } catch (e) { console.warn(`  ${e.message}`); }
}
if (!data) throw new Error('every Overpass mirror refused');
mkdirSync('data/raw', { recursive: true });
writeFileSync('data/raw/coast-osm.json', JSON.stringify({ fetched: new Date().toISOString(), box: BOX, elements: data.elements }));
const n = (t) => data.elements.filter((e) => e.type === t).length;
console.log(`saved ${data.elements.length} elements (${n('node')} nodes, ${n('way')} ways, ${n('relation')} relations)`);
