// Unpaved car parks (earth and sand lots that OSM maps as plain amenity=parking with no surface tag).
// The 2023 aerial can't tell them apart by itself: sunlit asphalt and compacted sand measure the same there
// (OSM's asphalt lot at (-187, 450): median rgb 161,152,140, NIR/red 1.12; the sand lot by the padel courts:
// 178,169,155, 1.09). So each lot is checked by eye on the Google 3D tiles / street level first and listed
// below by a point inside it; this tool finds its OSM area and measures the ground colour on the 30 cm photo
// (bright warm samples only, so the parked cars don't darken it).
// Writes public/world/unpaved-parking.json: each lot by the decimetre ints of its area's first two vertices in
// world.json, with the colour. data.ts flags those areas; the ground paints them as bare earth lots
// (ground/masks.ts) and leaves out the painted bays (ground/decals.ts).
//   VILA_RAW=<path to data/raw> node tools/bake-unpaved-parking.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import sharp from 'sharp';

/** Verified on the 3D tiles: [x, z, what]. */
const LOTS = [
  [-249, 835, 'Complexo Desportivo, west of the padel courts: compacted sand, cars parked loose along the fence'],
];

const world = JSON.parse(readFileSync('public/world/world.json', 'utf8'));
const RAW = process.env.VILA_RAW ?? 'data/raw';   // the raw downloads (gitignored), e.g. another checkout's
const idx = JSON.parse(readFileSync(`${RAW}/ortho/index.json`, 'utf8'));
const O = world.origin;
const phi = (O.lat * Math.PI) / 180;
const M_LAT = 111132.92 - 559.82 * Math.cos(2 * phi) + 1.175 * Math.cos(4 * phi);
const M_LON = 111412.84 * Math.cos(phi) - 93.5 * Math.cos(3 * phi);

const T = idx.tilePx, t0 = idx.tiles[0];
const tileLon = t0.maxLon - t0.minLon, tileLat = t0.maxLat - t0.minLat;
const minLon = Math.min(...idx.tiles.map((t) => t.minLon)), maxLat = Math.max(...idx.tiles.map((t) => t.maxLat));
const tiles = new Map();
async function load(c, r) {
  const k = c * 100 + r;
  if (tiles.has(k)) return;
  const t = idx.tiles.find((q) => q.c === c && q.r === r);
  tiles.set(k, t ? { ...t, rgb: await sharp(`${RAW}/ortho/rgb_${c}_${r}.png`).removeAlpha().raw().toBuffer() } : null);
}
const cellOf = (x, z) => {
  const lon = O.lon + x / M_LON, lat = O.lat - z / M_LAT;
  return [Math.floor((lon - minLon) / tileLon), Math.floor((maxLat - lat) / tileLat), lon, lat];
};
function sample(x, z) {
  const [c, r, lon, lat] = cellOf(x, z);
  const t = tiles.get(c * 100 + r);
  if (!t) return null;
  const px = Math.floor(((lon - t.minLon) / tileLon) * T), py = Math.floor(((t.maxLat - lat) / tileLat) * T);
  const i = (Math.min(T - 1, Math.max(0, py)) * T + Math.min(T - 1, Math.max(0, px))) * 3;
  return [t.rgb[i], t.rgb[i + 1], t.rgb[i + 2]];
}
const pip = (x, z, p) => {
  let inside = false;
  for (let i = 0, j = p.length / 2 - 1; i < p.length / 2; j = i++) {
    const xi = p[i * 2], zi = p[i * 2 + 1], xj = p[j * 2], zj = p[j * 2 + 1];
    if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) inside = !inside;
  }
  return inside;
};

const lots = [];
for (const [lx, lz, what] of LOTS) {
  const a = world.areas.find((q) => q.k === 'parking' && pip(lx, lz, q.p.map((v) => v / 10)));
  if (!a) { console.warn(`no car park at (${lx}, ${lz})`); continue; }
  const p = a.p.map((v) => v / 10);
  let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
  for (let i = 0; i < p.length; i += 2) { x0 = Math.min(x0, p[i]); x1 = Math.max(x1, p[i]); z0 = Math.min(z0, p[i + 1]); z1 = Math.max(z1, p[i + 1]); }
  for (let z = z0; z <= z1 + 30; z += 30) for (let x = x0; x <= x1 + 30; x += 30) { const [c, r] = cellOf(Math.min(x, x1), Math.min(z, z1)); await load(c, r); }
  const ground = [];
  for (let z = z0 + 0.25; z < z1; z += 0.5) for (let x = x0 + 0.25; x < x1; x += 0.5) {
    if (!pip(x, z, p)) continue;
    const s = sample(x, z);
    if (!s) continue;
    const lum = (0.2126 * s[0] + 0.7152 * s[1] + 0.0722 * s[2]) / 255;
    if (lum > 0.45 && s[0] - s[2] > 8) ground.push(s);   // the ground, not the cars and their shadows
  }
  const med = [0, 1, 2].map((ch) => { const v = ground.map((s) => s[ch]).sort((u, w) => u - w); return v[v.length >> 1]; });
  lots.push({ key: a.p.slice(0, 4), rgb: med, what });
  console.log(`(${lx}, ${lz}) ${what}: ${ground.length} ground samples, median rgb ${med.join(',')}`);
}
writeFileSync('public/world/unpaved-parking.json', JSON.stringify({
  note: 'OSM car parks that are bare earth / sand (verified on the 3D tiles; tools/bake-unpaved-parking.mjs). key = first two vertices of the area in world.json (dm); rgb = median ground colour on the DGT 2023 aerial.',
  lots,
}, null, 1) + '\n');
console.log(`${lots.length} unpaved car parks -> public/world/unpaved-parking.json`);
