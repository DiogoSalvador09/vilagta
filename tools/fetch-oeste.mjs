// Downloads the west region's sources (tools/oeste-box.mjs): node tools/fetch-oeste.mjs [osm|ortho|lidar]
//  - OSM (main API, 4x4 tiles, multipolygons whole) -> data/raw/oeste-osm.json (bake.mjs reads its boxes.town)
//  - DGT OrtoSat 2023, 30 cm, true colour + infrared (CC BY 4.0) -> data/raw/ortho-oeste (fetch-ortho.mjs's layout)
//  - DGT LiDAR 2024 MDS/MDT 50 cm (CC BY 4.0; ~/.dgt login) -> data/raw/lidar-oeste (fetch-lidar.mjs with a box)
// Files already there are kept; one request at a time (gentle on the services and on Diogo's PC).
import { writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { OESTE, lonOf, latOf, llBox } from './oeste-box.mjs';
const what = process.argv[2] ?? 'all', UA = { 'User-Agent': 'vila-game-bake/0.1' };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function get(url, kind = 'json', tries = 5) {
  for (let i = 0; i < tries; i++) {
    try { const r = await fetch(url, { headers: UA }); if (r.ok) return kind === 'json' ? await r.json() : Buffer.from(await r.arrayBuffer()); console.warn(`  ${r.status} ${url.slice(0, 100)}`); }
    catch (e) { console.warn(`  ${e.message}`); }
    await sleep(3000 * (i + 1));
  }
  throw new Error(`failed: ${url}`);
}
mkdirSync('data/raw', { recursive: true });

if (what === 'all' || what === 'osm') {
  const API = 'https://api.openstreetmap.org/api/0.6', all = new Map(), add = (els) => { for (const e of els) all.set(`${e.type}/${e.id}`, e); };
  const NX = 4, NZ = 4, W = (OESTE.maxx - OESTE.minx) / NX, H = (OESTE.maxz - OESTE.minz) / NZ;
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
    const x0 = OESTE.minx + i * W, z0 = OESTE.minz + j * H, b = [lonOf(x0), latOf(z0 + H), lonOf(x0 + W), latOf(z0)].map((v) => v.toFixed(6));
    console.log(`osm tile ${i},${j}`); add((await get(`${API}/map.json?bbox=${b.join(',')}`)).elements);
  }
  for (const r of [...all.values()].filter((e) => e.type === 'relation' && e.tags?.type === 'multipolygon' && !e.tags.building)) {
    try { add((await get(`${API}/relation/${r.id}/full.json`)).elements); } catch (e) { console.warn('  skipped relation', r.id); }
  }
  const [minLon, minLat, maxLon, maxLat] = llBox(OESTE);
  // bake.mjs takes the play box from boxes.town (lat/lon)
  writeFileSync('data/raw/oeste-osm.json', JSON.stringify({ fetched: new Date().toISOString(), boxes: { town: [minLon, minLat, maxLon, maxLat] }, elements: [...all.values()] }));
  console.log(`data/raw/oeste-osm.json: ${all.size} elements`);
}

if (what === 'all' || what === 'ortho') {
  const OUT = 'data/raw/ortho-oeste', MPP = 0.3, PX = 2000; mkdirSync(OUT, { recursive: true });
  const [minLon, minLat, maxLon, maxLat] = llBox(OESTE, 30), mLon = 111412.84 * Math.cos(((minLat + maxLat) / 2) * Math.PI / 180), tLon = (PX * MPP) / mLon, tLat = (PX * MPP) / 111132.92;
  const cols = Math.ceil((maxLon - minLon) / tLon), rows = Math.ceil((maxLat - minLat) / tLat), index = { mpp: MPP, tilePx: PX, cols, rows, tiles: [] };
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const a = minLon + c * tLon, d = maxLat - r * tLat, t = { c, r, minLon: a, minLat: d - tLat, maxLon: a + tLon, maxLat: d }; index.tiles.push(t);
    for (const kind of ['rgb', 'irg']) { const file = `${OUT}/${kind}_${c}_${r}.png`; if (existsSync(file)) continue;
      const buf = await get(`https://ogcapi.dgterritorio.gov.pt/collections/ortos-${kind}/map?bbox=${[t.minLon, t.minLat, t.maxLon, t.maxLat].join(',')}&width=${PX}&height=${PX}&f=png`, 'buf');
      if (buf.length > 5000) writeFileSync(file, buf); console.log(`  ${file} ${(buf.length / 1e6).toFixed(1)} MB`); }
  }
  writeFileSync(`${OUT}/index.json`, JSON.stringify(index)); console.log(`ortho ${cols}x${rows}`);
}

if (what === 'all' || what === 'lidar') {
  execFileSync('node', ['tools/fetch-lidar.mjs'], { stdio: 'inherit', env: { ...process.env, LIDAR_BBOX: JSON.stringify(llBox(OESTE, 50)), LIDAR_OUT: 'data/raw/lidar-oeste' } });
}
