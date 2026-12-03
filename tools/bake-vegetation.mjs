// Bakes the lawn grass cards the game instances on the real lawns (src/world/vegetation/grass.ts) from Poly
// Haven's photoscanned "Bermuda Grass 01" (CC0; fetch with: node tools/fetch-polyhaven.mjs 1k grass_bermuda_01).
// Every tuft of the model is cut out of its texture atlas (diffuse + the separate alpha map) at its real size, and
// 10-16 tufts are packed side by side, roots on the bottom edge, into 30 cm x 15 cm cards: 8 cards in one RGBA atlas
// (2 columns x 4 rows), cards 0-5 green, 6-7 with dried-out tufts (summer patches).
//   public/assets/vegetation/lawn_cards.webp      1024x1024 RGBA (colour bled into the transparent texels)
//   public/assets/vegetation/lawn_cards.json      card size in metres
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import sharp from 'sharp';

const SRC = 'data/polyhaven/grass_bermuda_01';
const g = JSON.parse(readFileSync(`${SRC}/grass_bermuda_01.gltf`, 'utf8'));
const bin = readFileSync(`${SRC}/${g.buffers[0].uri}`);
const readAcc = (i) => {
  const a = g.accessors[i], v = g.bufferViews[a.bufferView];
  const n = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type];
  const off = (v.byteOffset ?? 0) + (a.byteOffset ?? 0), stride = v.byteStride ?? n * 4;
  const out = new Float32Array(a.count * n);
  for (let k = 0; k < a.count; k++) for (let c = 0; c < n; c++) out[k * n + c] = bin.readFloatLE(off + k * stride + c * 4);
  return out;
};
const readIdx = (i) => {
  const a = g.accessors[i], v = g.bufferViews[a.bufferView], off = (v.byteOffset ?? 0) + (a.byteOffset ?? 0);
  const out = new Uint32Array(a.count);
  for (let k = 0; k < a.count; k++) out[k] = a.componentType === 5125 ? bin.readUInt32LE(off + k * 4) : a.componentType === 5123 ? bin.readUInt16LE(off + k * 2) : bin[off + k];
  return out;
};
const S = 1024;
// Each mesh = one tuft: its UV rectangle in the atlas, the texels its own triangles use (neighbouring atlas
// elements reach into the rectangle) and its height in metres (named by the node using it).
const tufts = [];
const nodeName = new Map(g.nodes.filter((n) => n.mesh !== undefined).map((n) => [n.mesh, n.name]));
for (const [mi, m] of g.meshes.entries()) {
  const p = m.primitives[0];
  const pos = readAcc(p.attributes.POSITION), uv = readAcc(p.attributes.TEXCOORD_0), ix = readIdx(p.indices);
  let y0 = Infinity, y1 = -Infinity, u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity;
  for (let k = 0; k < pos.length / 3; k++) { y0 = Math.min(y0, pos[k * 3 + 1]); y1 = Math.max(y1, pos[k * 3 + 1]); }
  for (let k = 0; k < uv.length / 2; k++) { u0 = Math.min(u0, uv[k * 2]); u1 = Math.max(u1, uv[k * 2]); v0 = Math.min(v0, uv[k * 2 + 1]); v1 = Math.max(v1, uv[k * 2 + 1]); }
  // rasterise the UV triangles (2 px dilation for the texel footprint)
  const mask = new Uint8Array(S * S);
  for (let t = 0; t < ix.length; t += 3) {
    const P = [0, 1, 2].map((j) => [uv[ix[t + j] * 2] * S, uv[ix[t + j] * 2 + 1] * S]);
    const xa = Math.max(0, Math.floor(Math.min(P[0][0], P[1][0], P[2][0])) - 2), xb = Math.min(S - 1, Math.ceil(Math.max(P[0][0], P[1][0], P[2][0])) + 2);
    const ya = Math.max(0, Math.floor(Math.min(P[0][1], P[1][1], P[2][1])) - 2), yb = Math.min(S - 1, Math.ceil(Math.max(P[0][1], P[1][1], P[2][1])) + 2);
    const ed = (a, b, x, y) => ((b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0])) / (Math.hypot(b[0] - a[0], b[1] - a[1]) || 1);
    const sgn = Math.sign(ed(P[0], P[1], P[2][0], P[2][1])) || 1;
    for (let y = ya; y <= yb; y++) for (let x = xa; x <= xb; x++) {
      const cx = x + 0.5, cy = y + 0.5;
      if (sgn * ed(P[0], P[1], cx, cy) >= -2 && sgn * ed(P[1], P[2], cx, cy) >= -2 && sgn * ed(P[2], P[0], cx, cy) >= -2) mask[y * S + x] = 1;
    }
  }
  tufts.push({ name: nodeName.get(mi) ?? m.name, h: y1 - y0, u0, u1, v0, v1, mask });
}
const diff = await sharp(`${SRC}/textures/grass_bermuda_01_diff_1k.jpg`).removeAlpha().raw().toBuffer();
const alpha = await sharp(`${SRC}/textures/grass_bermuda_01_alpha_1k.png`).greyscale().raw().toBuffer();
// glTF UVs: v down from the top of the image.
const crops = [];
for (const t of tufts) {
  if (/single/.test(t.name)) continue;                   // lone stalks: no use in a mown lawn
  const x0 = Math.max(0, Math.floor(t.u0 * S) - 2), x1 = Math.min(S - 1, Math.ceil(t.u1 * S) + 2);
  const y0 = Math.max(0, Math.floor(t.v0 * S) - 2), y1 = Math.min(S - 1, Math.ceil(t.v1 * S) + 2);
  const w = x1 - x0 + 1, h = y1 - y0 + 1;
  const px = Buffer.alloc(w * h * 4);
  // tight vertical extent of the visible tuft (the roots are where the alpha ends at the bottom)
  let top = h, bot = -1;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y0 + y) * S + x0 + x, o = (y * w + x) * 4;
    const al = t.mask[i] ? alpha[i] : 0;
    px[o] = diff[i * 3]; px[o + 1] = diff[i * 3 + 1]; px[o + 2] = diff[i * 3 + 2]; px[o + 3] = al;
    if (al > 40) { top = Math.min(top, y); bot = Math.max(bot, y); }
  }
  if (bot < 0) continue;
  crops.push({ name: t.name, w, h, px, top, bot, hm: t.h, kind: /dead/.test(t.name) ? 'dead' : /seedling/.test(t.name) ? 'tall' : /small|flattened/.test(t.name) ? 'small' : 'medium' });
}
console.log('tufts:', crops.map((c) => `${c.name}(${c.hm.toFixed(3)}m ${c.w}x${c.h}px)`).join(' '));

const CW = 512, CH = 256, CARD_W = 0.30, CARD_H = 0.15, PPM = CW / CARD_W;   // 1707 px per metre
const atlas = Buffer.alloc(S * S * 4);
let seed = 7;
const rnd = () => ((seed = (Math.imul(seed ^ (seed >>> 15), 0x2c1b3c6d) + 0x9e3779b9) >>> 0) / 4294967296);
const pick = (kinds) => { const l = crops.filter((c) => kinds.includes(c.kind)); return l[Math.floor(rnd() * l.length)]; };
function paste(cx, cy, crop, xPx, scale, flip, tint) {
  // crop's visible rows [top, bot] map to `height` px, roots on the card's bottom edge
  const visH = crop.bot - crop.top + 1, target = crop.hm * PPM * scale;
  const k = target / visH, dw = Math.round(crop.w * k), dh = Math.round(visH * k);
  for (let y = 0; y < dh; y++) for (let x = 0; x < dw; x++) {
    const sx = Math.min(crop.w - 1, Math.floor((flip ? dw - 1 - x : x) / k)), sy = Math.min(crop.h - 1, crop.top + Math.floor(y / k));
    const s = (sy * crop.w + sx) * 4, a = crop.px[s + 3] / 255;
    if (a <= 0) continue;
    const xc = Math.max(dw / 2 + 2, Math.min(CW - dw / 2 - 2, xPx));      // whole tuft on the card: no cut edges
    const X = cx + Math.round(xc - dw / 2) + x, Y = cy + CH - dh + y;
    if (X < cx || X >= cx + CW || Y < cy || Y >= cy + CH) continue;
    const o = (Y * S + X) * 4, A = atlas[o + 3] / 255, outA = a + A * (1 - a);
    for (let c = 0; c < 3; c++) atlas[o + c] = Math.round((crop.px[s + c] * tint[c] * a + atlas[o + c] * A * (1 - a)) / (outA || 1));
    atlas[o + 3] = Math.round(outA * 255);
  }
}
for (let card = 0; card < 8; card++) {
  const cx = (card % 2) * CW, cy = Math.floor(card / 2) * CH;
  const dry = card >= 6;
  const n = 22 + Math.floor(rnd() * 8);
  for (let k = 0; k < n; k++) {
    const kinds = dry ? (rnd() < 0.45 ? ['dead'] : ['small', 'medium']) : rnd() < 0.06 ? ['tall'] : rnd() < 0.3 ? ['small'] : ['medium'];
    const crop = pick(kinds);
    // natural size (the scan is life size): flat runners and dead leaves stay flat; upright tufts vary a little,
    // the odd seed head the mower missed stands taller
    const scale = crop.kind === 'tall' ? 0.75 + rnd() * 0.15 : crop.kind === 'medium' ? 0.8 + rnd() * 0.3 : 0.85 + rnd() * 0.25;
    const tint = dry ? (crop.kind === 'dead' ? [1.0, 0.97, 0.86] : [1.06, 1.0, 0.8]) : [0.95 + rnd() * 0.1, 1.0, 0.9 + rnd() * 0.1];
    paste(cx, cy, crop, 18 + rnd() * (CW - 36), scale, rnd() < 0.5, tint);
  }
}
// Bleed colour into the transparent texels (no dark halo once mipmapped), alpha untouched.
for (let pass = 0; pass < 24; pass++) {
  const src = Buffer.from(atlas);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const o = (y * S + x) * 4;
    if (src[o + 3] > 0 || (src[o] | src[o + 1] | src[o + 2])) continue;
    let r = 0, gg = 0, b = 0, n = 0;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const X = x + dx, Y = y + dy;
      if (X < 0 || Y < 0 || X >= S || Y >= S) continue;
      const q = (Y * S + X) * 4;
      if (src[q + 3] > 0 || (src[q] | src[q + 1] | src[q + 2])) { r += src[q]; gg += src[q + 1]; b += src[q + 2]; n++; }
    }
    if (n) { atlas[o] = r / n; atlas[o + 1] = gg / n; atlas[o + 2] = b / n; }
  }
}
mkdirSync('public/assets/vegetation', { recursive: true });
await sharp(atlas, { raw: { width: S, height: S, channels: 4 } }).webp({ quality: 90, alphaQuality: 100, effort: 6 }).toFile('public/assets/vegetation/lawn_cards.webp');
writeFileSync('public/assets/vegetation/lawn_cards.json', JSON.stringify({ cards: 8, cols: 2, rows: 4, w: CARD_W, h: CARD_H, dry: [6, 7], source: 'Poly Haven "Bermuda Grass 01" (CC0), tufts repacked by tools/bake-vegetation.mjs' }));
// preview on grey
const prev = Buffer.alloc(S * S * 3);
for (let i = 0; i < S * S; i++) { const a = atlas[i * 4 + 3] / 255; for (let c = 0; c < 3; c++) prev[i * 3 + c] = Math.round(atlas[i * 4 + c] * a + 120 * (1 - a)); }
await sharp(prev, { raw: { width: S, height: S, channels: 3 } }).jpeg().toFile('data/lawn_cards_preview.jpg');
console.log('public/assets/vegetation/lawn_cards.webp written');
