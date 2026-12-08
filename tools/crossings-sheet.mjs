// Contact sheets of public/world/crossings.json on the DGT photo: each crossing's measured middle (circle) and
// its bars' direction (line). Also data/audit/crossings-review.json's unconfirmed OSM nodes. -> data/audit/xs-*.jpg
import { readFileSync } from 'node:fs';
import sharp from 'sharp';
import { rgb } from './lib-ortho.mjs';
const L = JSON.parse(readFileSync('public/world/crossings.json', 'utf8')).list.map((c, i) => ({ id: i, x: c[0], z: c[1], ux: c[2], uz: c[3], s: c[4] }));
const R = JSON.parse(readFileSync('data/audit/crossings-review.json', 'utf8')).map((c, i) => ({ id: 'osm' + i, x: c.x, z: c.z, ux: 0, uz: 0, s: c.best.score }));
async function cell(it, half = 9) {
  const S = 6, N = half * 2 * S, buf = Buffer.alloc(N * N * 3);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const wx = it.x - half + (i + 0.5) / S, wz = it.z - half + (j + 0.5) / S; let [r, g, b] = (await rgb(wx, wz)) ?? [0, 0, 0];
    const dx = wx - it.x, dz = wz - it.z, d = Math.hypot(dx, dz), al = dx * it.ux + dz * it.uz, ac = -dx * it.uz + dz * it.ux;
    if ((d > 0.7 && d < 0.95) || (it.ux || it.uz) && Math.abs(ac) < 0.08 && Math.abs(al) > 2.2 && Math.abs(al) < 5) { r = 255; g = 30; b = 30; }
    const o = (j * N + i) * 3; buf[o] = r; buf[o + 1] = g; buf[o + 2] = b;
  }
  return { img: await sharp(buf, { raw: { width: N, height: N, channels: 3 } }).png().toBuffer(), N };
}
async function sheet(items, name) {
  const cols = 8;
  for (let s = 0; s * 40 < items.length; s++) {
    const part = items.slice(s * 40, s * 40 + 40), comps = []; let N = 108;
    for (let k = 0; k < part.length; k++) { const it = part[k], c = await cell(it); N = c.N; const X = (k % cols) * (N + 6), Y = Math.floor(k / cols) * (N + 24);
      comps.push({ input: c.img, left: X, top: Y + 20 }, { input: Buffer.from(`<svg width="${N}" height="20"><text x="2" y="15" font-family="Arial" font-size="13" fill="#fff">${it.id} ${it.s}</text></svg>`), left: X, top: Y }); }
    await sharp({ create: { width: cols * (N + 6), height: Math.ceil(part.length / cols) * (N + 24), channels: 3, background: '#222' } }).composite(comps).jpeg({ quality: 80 }).toFile(`data/audit/${name}-${s + 1}.jpg`);
  }
}
await sheet(L, 'xs'); await sheet(R, 'xs-unconfirmed');
console.log('sheets:', Math.ceil(L.length / 40), '+', Math.ceil(R.length / 40));
