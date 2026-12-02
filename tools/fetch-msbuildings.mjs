// Downloads Microsoft's Global ML Building Footprints over the near box (same box as fetch-ortho.mjs).
// Source: https://github.com/microsoft/GlobalMLBuildingFootprints (Microsoft, ODbL). Footprints traced from
// satellite imagery: they fill the buildings OpenStreetMap doesn't have yet (see bake-extra-buildings.mjs).
// Output: data/raw/msbuildings/<Region>-<quadkey>.geojsonl.gz
import { writeFileSync, mkdirSync, existsSync } from 'node:fs';

const LINKS = 'https://minedbuildings.z5.web.core.windows.net/global-buildings/dataset-links.csv';
const BOX = { minLon: -7.4365, minLat: 37.1792, maxLon: -7.4047, maxLat: 37.2088 };
const REGIONS = ['Portugal'];
const UA = { 'User-Agent': 'vila-game-bake/0.1' };

// The dataset is split by level-9 Bing quadkeys.
function quadkey(lon, lat, z) {
  const s = Math.sin((lat * Math.PI) / 180);
  const x = Math.floor(((lon + 180) / 360) * 2 ** z);
  const y = Math.floor((0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * 2 ** z);
  let q = '';
  for (let i = z; i > 0; i--) q += ((x >> (i - 1)) & 1) + 2 * ((y >> (i - 1)) & 1);
  return q;
}
const keys = new Set();
for (const lon of [BOX.minLon, BOX.maxLon]) for (const lat of [BOX.minLat, BOX.maxLat]) keys.add(quadkey(lon, lat, 9));

const csv = await (await fetch(LINKS, { headers: UA })).text();
const rows = csv.trim().split(/\r?\n/).slice(1).map((l) => l.split(','));
mkdirSync('data/raw/msbuildings', { recursive: true });
for (const [region, qk, url] of rows) {
  if (!REGIONS.includes(region) || !keys.has(qk)) continue;
  const file = `data/raw/msbuildings/${region}-${qk}.geojsonl.gz`;
  if (existsSync(file)) { console.log(`have ${file}`); continue; }
  const r = await fetch(url, { headers: UA });
  if (!r.ok) throw new Error(`${r.status} ${url}`);
  const buf = Buffer.from(await r.arrayBuffer());
  writeFileSync(file, buf);
  console.log(`${file} ${(buf.length / 1e6).toFixed(1)} MB`);
}
