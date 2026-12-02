// Downloads DGT OrtoSat 2023 (30 cm) aerial photos over the near box, true colour + false colour (infrared).
// Source: https://ogcapi.dgterritorio.gov.pt (Direção-Geral do Território, CC BY 4.0).
// Output: data/raw/ortho/{rgb,irg}_<col>_<row>.png + index.json (tile lon/lat bounds).
import { writeFileSync, mkdirSync, existsSync } from 'node:fs';

const API = 'https://ogcapi.dgterritorio.gov.pt/collections';
// Near box = playable town + 200 m (same as the game's near terrain), in lon/lat.
const BOX = { minLon: -7.4365, minLat: 37.1792, maxLon: -7.4047, maxLat: 37.2088 };
const MPP = 0.3; // metres per pixel requested
const TILE_PX = 2000;
const latMid = (BOX.minLat + BOX.maxLat) / 2;
const mLon = 111412.84 * Math.cos((latMid * Math.PI) / 180);
const mLat = 111132.92;
const tileLon = (TILE_PX * MPP) / mLon, tileLat = (TILE_PX * MPP) / mLat;
const cols = Math.ceil((BOX.maxLon - BOX.minLon) / tileLon), rows = Math.ceil((BOX.maxLat - BOX.minLat) / tileLat);

mkdirSync('data/raw/ortho', { recursive: true });
const index = { mpp: MPP, tilePx: TILE_PX, cols, rows, tiles: [] };
const jobs = [];
for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
  const minLon = BOX.minLon + c * tileLon, maxLon = minLon + tileLon;
  const maxLat = BOX.maxLat - r * tileLat, minLat = maxLat - tileLat;
  index.tiles.push({ c, r, minLon, minLat, maxLon, maxLat });
  for (const kind of ['rgb', 'irg']) jobs.push({ kind, c, r, bbox: [minLon, minLat, maxLon, maxLat] });
}
console.log(`${cols}x${rows} tiles, ${jobs.length} requests`);

async function get(job) {
  const file = `data/raw/ortho/${job.kind}_${job.c}_${job.r}.png`;
  if (existsSync(file)) return;
  const url = `${API}/ortos-${job.kind}/map?bbox=${job.bbox.join(',')}&width=${TILE_PX}&height=${TILE_PX}&f=png`;
  for (let i = 0; i < 5; i++) {
    try {
      const res = await fetch(url, { headers: { 'User-Agent': 'vila-game-bake/0.1' } });
      const buf = Buffer.from(await res.arrayBuffer());
      if (res.ok && buf.length > 5000) { writeFileSync(file, buf); console.log(`  ${file} ${(buf.length / 1e6).toFixed(1)} MB`); return; }
      console.warn(`  ${res.status} ${buf.length}B ${file}, retry`);
    } catch (e) { console.warn(`  ${e.message} ${file}, retry`); }
    await new Promise((r) => setTimeout(r, 4000 * (i + 1)));
  }
  throw new Error(`failed ${file}`);
}

// Small pool: the service is a public one, so stay gentle.
const pool = 3;
let next = 0;
await Promise.all(Array.from({ length: pool }, async () => { while (next < jobs.length) await get(jobs[next++]); }));
writeFileSync('data/raw/ortho/index.json', JSON.stringify(index, null, 1));
console.log('done');
