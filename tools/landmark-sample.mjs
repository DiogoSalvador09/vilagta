import sharp from 'sharp';
import { readFileSync } from 'node:fs';
process.chdir('C:/Users/diogo/projects/vila');
const index = JSON.parse(readFileSync('data/raw/ortho/index.json', 'utf8'));
const X = (lon) => (lon + 7.41563) * 88708, Z = (lat) => -(lat - 37.19463) * 110985;
const cache = {};
async function at(x, z) {
  for (const t of index.tiles) {
    const tx0 = X(t.minLon), tx1 = X(t.maxLon), tz0 = Z(t.maxLat), tz1 = Z(t.minLat);
    if (x < tx0 || x >= tx1 || z < tz0 || z >= tz1) continue;
    const key = t.c + '_' + t.r;
    if (!cache[key]) cache[key] = await sharp(`data/raw/ortho/rgb_${key}.png`).removeAlpha().raw().toBuffer();
    const i = Math.floor((x - tx0) / (tx1 - tx0) * 2000), j = Math.floor((z - tz0) / (tz1 - tz0) * 2000);
    const k = (j * 2000 + i) * 3; return [cache[key][k], cache[key][k + 1], cache[key][k + 2]];
  }
}
const [z, x0, x1] = process.argv.slice(2).map(Number);
const row = [];
for (let x = x0; x <= x1; x += 0.3) { const c = await at(x, z); row.push(x.toFixed(1) + ':' + c.join(',')); }
console.log(row.join('  '));
