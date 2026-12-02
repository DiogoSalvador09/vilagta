// Crops the 30 cm DGT ortho tiles over a world box (metres, x east / z south) for close inspection,
// optionally overlaying OSM piers / marina / water outlines and a 10 m grid.
// Usage: node tools/landmark-ortho.mjs minx minz maxx maxz pxPerMetre out.png [grid] [osm]
import { readFileSync } from 'node:fs';
import sharp from 'sharp';

const [minx, minz, maxx, maxz, ppm] = process.argv.slice(2, 7).map(Number);
const out = process.argv[7] ?? 'data/playtest/lm_ortho.png';
const flags = process.argv.slice(8);
const index = JSON.parse(readFileSync('data/raw/ortho/index.json', 'utf8'));
const lonOf = (x) => x / 88708 - 7.41563, latOf = (z) => 37.19463 - z / 110985;
const X = (lon) => (lon + 7.41563) * 88708, Z = (lat) => -(lat - 37.19463) * 110985;

const W = Math.round((maxx - minx) * ppm), H = Math.round((maxz - minz) * ppm);
const comps = [];
for (const t of index.tiles) {
  // Tile world box.
  const tx0 = X(t.minLon), tx1 = X(t.maxLon), tz0 = Z(t.maxLat), tz1 = Z(t.minLat);
  const ix0 = Math.max(minx, tx0), ix1 = Math.min(maxx, tx1), iz0 = Math.max(minz, tz0), iz1 = Math.min(maxz, tz1);
  if (ix1 <= ix0 || iz1 <= iz0) continue;
  const sx = index.tilePx / (tx1 - tx0), sz = index.tilePx / (tz1 - tz0);
  const left = Math.floor((ix0 - tx0) * sx), top = Math.floor((iz0 - tz0) * sz);
  const width = Math.max(1, Math.min(index.tilePx - left, Math.ceil((ix1 - ix0) * sx)));
  const height = Math.max(1, Math.min(index.tilePx - top, Math.ceil((iz1 - iz0) * sz)));
  const ow = Math.max(1, Math.round((ix1 - ix0) * ppm)), oh = Math.max(1, Math.round((iz1 - iz0) * ppm));
  const buf = await sharp(`data/raw/ortho/rgb_${t.c}_${t.r}.png`).extract({ left, top, width, height }).resize(ow, oh, { fit: 'fill' }).removeAlpha().toBuffer();
  comps.push({ input: buf, left: Math.round((ix0 - minx) * ppm), top: Math.round((iz0 - minz) * ppm) });
}
let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">`;
const px = (x) => ((x - minx) * ppm).toFixed(1), pz = (z) => ((z - minz) * ppm).toFixed(1);
if (flags.includes('grid')) {
  for (let x = Math.ceil(minx / 10) * 10; x <= maxx; x += 10) svg += `<line x1="${px(x)}" y1="0" x2="${px(x)}" y2="${H}" stroke="${x % 50 ? '#ffffff30' : '#ff0'}" stroke-width="1"/>` + (x % 50 ? '' : `<text x="${+px(x) + 2}" y="12" fill="#ff0" font-size="11">${x}</text>`);
  for (let z = Math.ceil(minz / 10) * 10; z <= maxz; z += 10) svg += `<line x1="0" y1="${pz(z)}" x2="${W}" y2="${pz(z)}" stroke="${z % 50 ? '#ffffff30' : '#ff0'}" stroke-width="1"/>` + (z % 50 ? '' : `<text x="2" y="${+pz(z) - 2}" fill="#ff0" font-size="11">${z}</text>`);
}
if (flags.includes('osm')) {
  const osm = JSON.parse(readFileSync('data/raw/osm.json', 'utf8'));
  const nodes = new Map();
  for (const e of osm.elements) if (e.type === 'node') nodes.set(e.id, e);
  for (const e of osm.elements) {
    const t = e.tags || {};
    if (e.type !== 'way' || !(t.man_made === 'pier' || t.leisure === 'marina' || t.building)) continue;
    const pts = e.nodes.map((id) => nodes.get(id)).filter(Boolean).map((n) => `${px(X(n.lon))},${pz(Z(n.lat))}`);
    const col = t.man_made === 'pier' ? '#ff3030' : t.leisure ? '#30a0ff' : '#ffff0080';
    svg += `<polyline points="${pts.join(' ')}" fill="none" stroke="${col}" stroke-width="1.5"/>`;
  }
}
svg += '</svg>';
comps.push({ input: Buffer.from(svg), left: 0, top: 0 });
await sharp({ create: { width: W, height: H, channels: 3, background: '#000' } }).composite(comps).png().toFile(out);
console.log('wrote', out, W, H);
