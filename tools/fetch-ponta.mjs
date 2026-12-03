// Downloads what tools/bake-ponta.mjs needs for Ponta da Areia (the spit between the Mata, the Guadiana's
// breakwater and the sea, south of the near box):
//  - DGT OrtoSat 2023 (30 cm, CC BY 4.0) true colour + false colour (infrared) tiles of 600 m on the game grid,
//    x -2120..2080, z 1400..3800 -> data/raw/ortho-ponta/{rgb,irg}_<col>_<row>.png + index.json
//  - OpenStreetMap (ODbL) roads, paths, boardwalks, breakwater, water, buildings there (Overpass)
//    -> data/raw/ponta-osm.json
// node tools/fetch-ponta.mjs
import { writeFileSync, mkdirSync, existsSync } from 'node:fs';

const OUT = 'data/raw/ortho-ponta';
const API = 'https://ogcapi.dgterritorio.gov.pt/collections';
const UA = { 'User-Agent': 'vila-game-bake/0.1' };
const O = { lat: 37.19463, lon: -7.41563 }, phi = (O.lat * Math.PI) / 180;
const M_LAT = 111132.92 - 559.82 * Math.cos(2 * phi) + 1.175 * Math.cos(4 * phi);
const M_LON = 111412.84 * Math.cos(phi) - 93.5 * Math.cos(3 * phi);
export const PONTA_ORTHO = { x0: -2120, z0: 1400, tile: 600, px: 2000, cols: 7, rows: 4 };
const { x0: X0, z0: Z0, tile: S, px: TILE, cols, rows } = PONTA_ORTHO;

mkdirSync(OUT, { recursive: true });
const index = { mpp: S / TILE, tilePx: TILE, cols, rows, x0: X0, z0: Z0, tile: S, tiles: [] };
const jobs = [];
for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
  const x0 = X0 + c * S, z0 = Z0 + r * S;
  const minLon = O.lon + x0 / M_LON, maxLon = O.lon + (x0 + S) / M_LON, maxLat = O.lat - z0 / M_LAT, minLat = O.lat - (z0 + S) / M_LAT;
  index.tiles.push({ c, r, minLon, minLat, maxLon, maxLat });
  for (const kind of ['rgb', 'irg']) jobs.push({ kind, c, r, bbox: [minLon, minLat, maxLon, maxLat] });
}
writeFileSync(`${OUT}/index.json`, JSON.stringify(index));
for (const job of jobs) {
  const file = `${OUT}/${job.kind}_${job.c}_${job.r}.png`;
  if (existsSync(file)) continue;
  const url = `${API}/ortos-${job.kind}/map?bbox=${job.bbox.join(',')}&width=${TILE}&height=${TILE}&f=png`;
  for (let i = 0; i < 5; i++) {
    try {
      const res = await fetch(url, { headers: UA });
      const buf = Buffer.from(await res.arrayBuffer());
      if (res.ok && buf.length > 5000) { writeFileSync(file, buf); console.log(`  ${file} ${(buf.length / 1e6).toFixed(1)} MB`); break; }
      console.warn(`  ${res.status} ${buf.length}B ${file}, retry`);
    } catch (e) { console.warn(`  ${e.message} ${file}, retry`); }
    await new Promise((r) => setTimeout(r, 4000 * (i + 1)));
  }
}

// OSM over the same area
const BOX = [O.lat - (Z0 + rows * S) / M_LAT, O.lon + X0 / M_LON, O.lat - Z0 / M_LAT, O.lon + (X0 + cols * S) / M_LON].map((v) => v.toFixed(5)).join(',');
const Q = `[out:json][timeout:90];
( way(${BOX})["highway"]; nwr(${BOX})["building"]; nwr(${BOX})["amenity"]; nwr(${BOX})["leisure"];
  nwr(${BOX})["natural"]; nwr(${BOX})["landuse"]; nwr(${BOX})["man_made"]; nwr(${BOX})["tourism"];
  way(${BOX})["barrier"]; nwr(${BOX})["seamark:type"]; );
out body; >; out skel qt;`;
if (!existsSync('data/raw/ponta-osm.json')) {
  for (const url of ['https://overpass-api.de/api/interpreter', 'https://overpass.private.coffee/api/interpreter', 'https://overpass.kumi.systems/api/interpreter', 'https://maps.mail.ru/osm/tools/overpass/api/interpreter']) {
    try {
      const r = await fetch(url, { method: 'POST', headers: { ...UA, 'Content-Type': 'application/x-www-form-urlencoded' }, body: 'data=' + encodeURIComponent(Q) });
      if (!r.ok) { console.warn(url, r.status); continue; }
      const j = await r.json();
      writeFileSync('data/raw/ponta-osm.json', JSON.stringify({ elements: j.elements }));
      console.log(`  data/raw/ponta-osm.json ${j.elements.length} elements`);
      break;
    } catch (e) { console.warn(url, e.message); }
  }
}
