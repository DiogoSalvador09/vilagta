// Downloads what tools/bake-norte.mjs needs for the north: the marsh and Castro Marim up the EN122 and the A22 to the
// Ponte Internacional do Guadiana, the bridge, and Ayamonte across the river (the NORTE box below, game metres).
//  - OpenStreetMap (ODbL), main API in tiles under its node cap, plus every multipolygon met (water, marsh, salt pans,
//    woods) in full so its rings close -> data/raw/norte-osm.json (same element format as data/raw/osm.json)
//  - DGT OrtoSat 2023 (30 cm, CC BY 4.0) true colour + false colour (infrared) on Portugal's side, and IGN PNOA
//    (CC BY 4.0, scne.es) true colour on Spain's: 600 m tiles at 1000 px -> data/raw/ortho-norte/
//  - Heights: Copernicus GLO-30 (30 m, ESA, free licence) for all of it and IGN MDT05 (5 m, from the PNOA LiDAR,
//    CC BY 4.0) for Spain's side -> data/raw/norte-dem/
// node tools/fetch-norte.mjs [osm|ortho|dem]   (no argument: all three; files already there are kept)
import { writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { NORTE, lonOf, latOf } from './norte-box.mjs';

const UA = { 'User-Agent': 'vila-game-bake/0.1' };
const NORTE_ORTHO = { x0: NORTE.minx, z0: NORTE.minz, tile: 600, px: 1000, cols: Math.ceil((NORTE.maxx - NORTE.minx) / 600), rows: Math.ceil((NORTE.maxz - NORTE.minz) / 600) };
const what = process.argv[2] ?? 'all';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function get(url, kind = 'json', tries = 5) {
  for (let i = 0; i < tries; i++) {
    try {
      const r = await fetch(url, { headers: UA });
      if (r.ok) return kind === 'json' ? await r.json() : Buffer.from(await r.arrayBuffer());
      console.warn(`  ${r.status} ${url.slice(0, 110)}, retry ${i + 1}`);
    } catch (e) { console.warn(`  ${e.message} ${url.slice(0, 110)}, retry ${i + 1}`); }
    await sleep(3000 * (i + 1));
  }
  throw new Error(`failed: ${url}`);
}

// ---------------------------------------------------------------- OSM
if (what === 'all' || what === 'osm') {
  const API = 'https://api.openstreetmap.org/api/0.6';
  const all = new Map();
  const add = (els) => { for (const e of els) all.set(`${e.type}/${e.id}`, e); };
  const NX = 4, NZ = 4, W = (NORTE.maxx - NORTE.minx) / NX, H = (NORTE.maxz - NORTE.minz) / NZ;
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
    const x0 = NORTE.minx + i * W, z0 = NORTE.minz + j * H;
    const b = [lonOf(x0), latOf(z0 + H), lonOf(x0 + W), latOf(z0)].map((v) => v.toFixed(6));
    console.log(`osm tile ${i},${j} ${b.join(',')}`);
    add((await get(`${API}/map.json?bbox=${b.join(',')}`)).elements);
  }
  // multipolygons met: fetched whole so their rings close (the Guadiana's water, the marsh, the salt pans)
  const rels = [...all.values()].filter((e) => e.type === 'relation' && e.tags?.type === 'multipolygon' && !e.tags.building);
  for (const r of rels) {
    console.log(`relation ${r.id} ${r.tags.name ?? r.tags.natural ?? r.tags.landuse ?? ''} (full)`);
    try { add((await get(`${API}/relation/${r.id}/full.json`)).elements); } catch (e) { console.warn('  skipped', e.message); }
  }
  mkdirSync('data/raw', { recursive: true });
  const elements = [...all.values()];
  writeFileSync('data/raw/norte-osm.json', JSON.stringify({ fetched: new Date().toISOString(), box: NORTE, elements }));
  console.log(`data/raw/norte-osm.json: ${elements.length} elements`);
}

// ---------------------------------------------------------------- aerial photos
if (what === 'all' || what === 'ortho') {
  const OUT = 'data/raw/ortho-norte';
  mkdirSync(OUT, { recursive: true });
  const { x0: X0, z0: Z0, tile: S, px: P, cols, rows } = NORTE_ORTHO;
  const index = { mpp: S / P, tilePx: P, cols, rows, x0: X0, z0: Z0, tile: S, tiles: [] };
  const jobs = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const x0 = X0 + c * S, z0 = Z0 + r * S;
    const t = { c, r, minLon: lonOf(x0), maxLon: lonOf(x0 + S), maxLat: latOf(z0), minLat: latOf(z0 + S) };
    index.tiles.push(t);
    for (const kind of ['rgb', 'irg']) jobs.push({ src: 'dgt', kind, t, file: `${OUT}/${kind}_${c}_${r}.png`, url: `https://ogcapi.dgterritorio.gov.pt/collections/ortos-${kind}/map?bbox=${[t.minLon, t.minLat, t.maxLon, t.maxLat].join(',')}&width=${P}&height=${P}&f=png` });
    // Spain's side (east of the border in the river, x > -700 here): IGN's PNOA; WMS 1.3.0 in EPSG:4326 is lat,lon
    if (x0 + S > -700) jobs.push({ src: 'pnoa', kind: 'pnoa', t, file: `${OUT}/pnoa_${c}_${r}.jpg`, url: `https://www.ign.es/wms-inspire/pnoa-ma?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=OI.OrthoimageCoverage&STYLES=&CRS=EPSG:4326&BBOX=${[t.minLat, t.minLon, t.maxLat, t.maxLon].join(',')}&WIDTH=${P}&HEIGHT=${P}&FORMAT=image/jpeg` });
  }
  writeFileSync(`${OUT}/index.json`, JSON.stringify(index));
  let done = 0;
  const run = async (job) => {
    if (existsSync(job.file)) { done++; return; }
    try {
      const buf = await get(job.url, 'buf');
      if (buf.length > 4000) writeFileSync(job.file, buf); else console.warn(`  tiny ${job.file} (${buf.length} B)`);
    } catch (e) { console.warn(`  ${job.file}: ${e.message}`); }
    if (++done % 20 === 0) console.log(`  photos ${done}/${jobs.length}`);
  };
  // four at a time, gently
  for (let i = 0; i < jobs.length; i += 4) await Promise.all(jobs.slice(i, i + 4).map(run));
  console.log(`photos: ${jobs.length} jobs`);
}

// ---------------------------------------------------------------- heights
if (what === 'all' || what === 'dem') {
  const OUT = 'data/raw/norte-dem';
  mkdirSync(OUT, { recursive: true });
  const cop = `${OUT}/copernicus_N37_W008.tif`;
  if (!existsSync(cop)) {
    console.log('Copernicus GLO-30 N37 W008 (~40 MB)');
    writeFileSync(cop, await get('https://copernicus-dem-30m.s3.amazonaws.com/Copernicus_DSM_COG_10_N37_00_W008_00_DEM/Copernicus_DSM_COG_10_N37_00_W008_00_DEM.tif', 'buf'));
  }
  // IGN MDT05 over the whole box in 4 pieces (the WCS caps a request's size); EPSG:4258 lat/lon subsets
  const parts = [];
  for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) {
    const x0 = NORTE.minx + ((NORTE.maxx - NORTE.minx) * i) / 2 - 60, x1 = NORTE.minx + ((NORTE.maxx - NORTE.minx) * (i + 1)) / 2 + 60;
    const z0 = NORTE.minz + ((NORTE.maxz - NORTE.minz) * j) / 2 - 60, z1 = NORTE.minz + ((NORTE.maxz - NORTE.minz) * (j + 1)) / 2 + 60;
    const file = `${OUT}/mdt05_${i}_${j}.tif`;
    parts.push(file);
    if (existsSync(file)) continue;
    const url = `https://servicios.idee.es/wcs-inspire/mdt?SERVICE=WCS&REQUEST=GetCoverage&VERSION=2.0.1&COVERAGEID=Elevacion4258_5&SUBSET=Lat(${latOf(z1).toFixed(6)},${latOf(z0).toFixed(6)})&SUBSET=Long(${lonOf(x0).toFixed(6)},${lonOf(x1).toFixed(6)})&FORMAT=image/tiff`;
    console.log(`IGN MDT05 part ${i},${j}`);
    const buf = await get(url, 'buf');
    writeFileSync(file, buf);
    console.log(`  ${file} ${(buf.length / 1e6).toFixed(1)} MB`);
  }
  writeFileSync(`${OUT}/index.json`, JSON.stringify({ copernicus: cop, mdt05: parts }, null, 1));
}
console.log('done');
