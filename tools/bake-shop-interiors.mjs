// Bakes the shop-interior atlas from the picked open-licence photos (tools/fetch-shop-interiors.mjs).
// Each photo: centre crop to its back-wall area, grey-world white balance, exposure matched to one target,
// 240 px tile + 8 px edge padding (mips don't bleed between tiles), packed 4 x 4 into 1024^2 layers.
//   in:  data/shop-interiors/candidates.json, data/shop-interiors/picks.json ({ kind: [n, ...] })
//   out: public/assets/textures/facade/interior0.jpg, interior1.jpg (sRGB colour; the shader linearises)
//        public/assets/textures/facade/interiors.json ({ tiles: { kind: [tileIndex, ...] }, credits: [...] })
// Usage: node tools/bake-shop-interiors.mjs
import fs from 'node:fs';
import sharp from 'sharp';

const DIR = 'data/shop-interiors', OUT = 'public/assets/textures/facade';
const TILE = 256, PAD = 8, INNER = TILE - 2 * PAD, PER_ROW = 4, PER_LAYER = 16, LAYERS = 2;
/** Photos left out: real brand logos (Diogo, 12 Dec 2026). */
const DROP = new Set(['clothes 3', 'phone 2']);
/** Per-photo crop (fractions of the photo: x0, y0, x1, y1): the back wall, without most of the floor and ceiling. */
const CROP = { default: [0.1, 0.12, 0.9, 0.85] };

const cands = JSON.parse(fs.readFileSync(`${DIR}/candidates.json`, 'utf8'));
const picks = JSON.parse(fs.readFileSync(`${DIR}/picks.json`, 'utf8'));
const list = [];
for (const [kind, ns] of Object.entries(picks)) for (const n of ns) {
  if (DROP.has(`${kind} ${n}`)) continue;
  const c = cands.find((r) => r.kind === kind && r.n === n);
  if (c) list.push(c);
}
if (list.length > PER_LAYER * LAYERS) throw new Error('too many tiles: ' + list.length);

async function tile(c) {
  const img = sharp(c.file);
  const { width: W, height: H } = await img.metadata();
  const [x0, y0, x1, y1] = CROP[`${c.kind} ${c.n}`] ?? CROP.default;
  const left = Math.round(W * x0), top = Math.round(H * y0);
  const raw = await img.extract({ left, top, width: Math.round(W * (x1 - x0)), height: Math.round(H * (y1 - y0)) })
    .resize(INNER, INNER, { fit: 'fill' }).removeAlpha().raw().toBuffer();
  // grey-world white balance (half strength: keep a shop's own warmth) + exposure to a common mean
  const sum = [0, 0, 0];
  for (let i = 0; i < raw.length; i += 3) { sum[0] += raw[i]; sum[1] += raw[i + 1]; sum[2] += raw[i + 2]; }
  const n = raw.length / 3, mean = sum.map((s) => s / n), grey = (mean[0] + mean[1] + mean[2]) / 3;
  const TARGET = 118;
  const gain = mean.map((m) => (TARGET / grey) * Math.pow(grey / Math.max(m, 1), 0.5));
  const out = Buffer.alloc(raw.length);
  for (let i = 0; i < raw.length; i++) out[i] = Math.max(0, Math.min(255, Math.round(raw[i] * gain[i % 3])));
  return sharp(out, { raw: { width: INNER, height: INNER, channels: 3 } })
    .extend({ top: PAD, bottom: PAD, left: PAD, right: PAD, extendWith: 'copy' }).raw().toBuffer();
}

const tiles = {};
const credits = [];
const layers = Array.from({ length: LAYERS }, () => []);
for (let i = 0; i < list.length; i++) {
  const c = list[i];
  const L = Math.floor(i / PER_LAYER), k = i % PER_LAYER;
  layers[L].push({ input: await tile(c), raw: { width: TILE, height: TILE, channels: 3 }, left: (k % PER_ROW) * TILE, top: Math.floor(k / PER_ROW) * TILE });
  (tiles[c.kind] ??= []).push(i);
  credits.push({ tile: i, kind: c.kind, title: c.title, page: c.page, author: c.author, licence: c.licence, licenceUrl: c.licenceUrl });
}
for (let L = 0; L < LAYERS; L++) {
  await sharp({ create: { width: TILE * PER_ROW, height: TILE * PER_ROW, channels: 3, background: { r: 118, g: 112, b: 104 } } })
    .composite(layers[L]).jpeg({ quality: 88, mozjpeg: true }).toFile(`${OUT}/interior${L}.jpg`);
}
fs.writeFileSync(`${OUT}/interiors.json`, JSON.stringify({ tiles, credits }, null, 1));
console.log(`${list.length} tiles:`, Object.entries(tiles).map(([k, v]) => `${k} ${v.length}`).join(', '));
