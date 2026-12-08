// Ground cover for the west strip (8 Dec 2026, Diogo: "do the floor and surroundings also ... polyhaven"): Street View
// along the EN125 and Estrada da Mata shows the verges and the pinewood floor covered in summer-dry grass clumps; the
// game drew them as flat photo. This bakes where the clumps grow, from the data:
//  - public/world/oeste-verge.png: 1 m grid over the west box (tools/oeste-box.mjs), R = clump density 0..255 (G = paved, B = car park,
//    see 'pavements' below),
//    from the 2023 photo (oeste.webp) and the class mask (oeste-mask.png): full on vegetation and on dry beige ground,
//    thin on bright bare sand, none on anything grey or red (asphalt, roofs, cycle lanes), on tracks, on roads (OSM
//    width + 0.4 m), on cycle tracks, in buildings (+0.7 m) and inside the town's own ground (x > -1831, z < 1713);
//  - public/assets/vegetation/dry_grass_cards.webp + .json: the five dry grass clumps of Poly Haven's "Grass Medium 01"
//    (CC0; its dry colour map + alpha), cut out of its atlas (fetch: node tools/fetch-polyhaven.mjs 1k grass_medium_01,
//    then its 2k Alpha / dry_diff jpgs from api.polyhaven.com/files/grass_medium_01 into the same textures folder).
// src/world/vegetation/verges.ts scatters the clumps round the camera from the grid.
// Usage: node tools/bake-oeste-verges.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import sharp from 'sharp';
import { OESTE } from './oeste-box.mjs';

const read = (f) => JSON.parse(readFileSync(f, 'utf8'));
const W = Math.round(OESTE.maxx - OESTE.minx), H = Math.round(OESTE.maxz - OESTE.minz);
// ---- the clump cards
{
  const T = 'data/polyhaven/grass_medium_01/textures';
  // boxes in the 2k atlas (x0, y0, x1, y1): the five pre-rendered clumps along its bottom
  const BOX = [[417, 1524, 1017, 1802], [1211, 1546, 1682, 1758], [66, 1783, 410, 1992], [497, 1824, 1017, 2011], [1182, 1766, 1609, 2011]];
  const CW = 512, CH = 256, cards = [];
  const col = await sharp(`${T}/dry_diff_2k.jpg`).removeAlpha().raw().toBuffer(), al = await sharp(`${T}/Alpha_2k.jpg`).greyscale().raw().toBuffer();
  const out = Buffer.alloc(CW * 2 * CH * 3 * 4);
  BOX.forEach(([x0, y0, x1, y1], k) => {
    const w = x1 - x0, h = y1 - y0, s = Math.min(CW / w, CH / h), dw = Math.round(w * s), dh = Math.round(h * s);
    const ox = (k % 2) * CW + Math.round((CW - dw) / 2), oy = Math.floor(k / 2) * CH + (CH - dh);   // bottom-aligned
    for (let y = 0; y < dh; y++) for (let x = 0; x < dw; x++) {
      const sx = Math.min(2047, Math.floor(x0 + x / s)), sy = Math.min(2047, Math.floor(y0 + y / s)), si = sy * 2048 + sx, di = ((oy + y) * CW * 2 + ox + x) * 4;
      out[di] = col[si * 3]; out[di + 1] = col[si * 3 + 1]; out[di + 2] = col[si * 3 + 2]; out[di + 3] = al[si];
    }
    cards.push({ u0: (ox) / (CW * 2), v0: oy / (CH * 3), u1: (ox + dw) / (CW * 2), v1: (oy + dh) / (CH * 3), aspect: +(dw / dh).toFixed(3) });
  });
  // (bleed the colour into the transparent texels so mipmaps don't fringe dark)
  for (let p = 0; p < 4; p++) for (let i = 0; i < CW * 2 * CH * 3; i++) if (out[i * 4 + 3] < 8) {
    for (const d of [1, -1, CW * 2, -CW * 2]) { const j = i + d; if (j >= 0 && j < CW * 2 * CH * 3 && out[j * 4 + 3] >= 8) { out[i * 4] = out[j * 4]; out[i * 4 + 1] = out[j * 4 + 1]; out[i * 4 + 2] = out[j * 4 + 2]; out[i * 4 + 3] = 7; break; } } }
  for (let i = 0; i < CW * 2 * CH * 3; i++) if (out[i * 4 + 3] === 7) out[i * 4 + 3] = 0;
  await sharp(out, { raw: { width: CW * 2, height: CH * 3, channels: 4 } }).webp({ quality: 86, alphaQuality: 90 }).toFile('public/assets/vegetation/dry_grass_cards.webp');
  writeFileSync('public/assets/vegetation/dry_grass_cards.json', JSON.stringify({ cards, source: 'Poly Haven "Grass Medium 01" (CC0), dry colour map + alpha, clumps cut by tools/bake-oeste-verges.mjs' }));
  console.log('cards', cards.length);
}
// ---- the density grid
const ph = await sharp('public/world/oeste.webp').removeAlpha().raw().toBuffer({ resolveWithObject: true });
const mk = await sharp('public/world/oeste-mask.png').removeAlpha().raw().toBuffer({ resolveWithObject: true });
const sample = (img, x, z) => { const { width: w, height: h } = img.info, i = Math.min(w - 1, Math.max(0, Math.floor((x - OESTE.minx) / (OESTE.maxx - OESTE.minx) * w))), j = Math.min(h - 1, Math.max(0, Math.floor((z - OESTE.minz) / (OESTE.maxz - OESTE.minz) * h))), k = (j * w + i) * 3; return [img.data[k], img.data[k + 1], img.data[k + 2]]; };
// roads, cycle tracks and buildings drawn at 1 m (exact OSM widths), from the west's and the town's worlds
const OW = read('public/world/oeste-world.json'), TW = read('public/world/world.json'), XF = read('public/world/oeste-extra.json');
const P = (x, z) => `${(x - OESTE.minx).toFixed(2)},${(z - OESTE.minz).toFixed(2)}`;
let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><rect width="${W}" height="${H}" fill="black"/>`;
for (const r of [...OW.roads, ...TW.roads]) {
  const pts = Array.from({ length: r.p.length / 2 }, (_, k) => P(r.p[k * 2] / 10, r.p[k * 2 + 1] / 10)).join(' ');
  // (the EN125's primary: + its red lane on the south side, src/world/en125Lane.ts, 0.3 + 2 m beyond the edge: both
  //  sides cut, the north's pavement band starts there anyway)
  const w = r.c === 'cycleway' ? Math.max(1.8, r.w) + 0.4 : r.d && r.c === 'primary' ? r.w + 5 : r.d ? r.w + 0.8 : Math.max(1.5, r.w);
  svg += `<polyline points="${pts}" fill="none" stroke="white" stroke-width="${w.toFixed(2)}" stroke-linecap="round" stroke-linejoin="round"/>`;
}
for (const b of [...OW.buildings, ...XF.buildings, ...TW.buildings]) {
  const pts = Array.from({ length: b.p.length / 2 }, (_, k) => P(b.p[k * 2] / 10, b.p[k * 2 + 1] / 10)).join(' ');
  svg += `<polygon points="${pts}" fill="white" stroke="white" stroke-width="1.4"/>`;
}
const block = await sharp(Buffer.from(svg + '</svg>'), { limitInputPixels: false }).greyscale().raw().toBuffer();
// ---- pavements (8 Dec 2026: Street View / Mapillary along the built-up EN125 and its side streets: ochre concrete
//      pavers from the kerb to the walls; the grid had read them as dry ground and grown grass there). Drivable roads
//      (not tracks) at their exact width and the buildings, then distance fields (chamfer, m): a 2.6 m pavement where
//      a building stands within 22 m of the road edge, and the whole forecourt where a building's wall is within 14 m
//      of the road (on the line between them).
let rs = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><rect width="${W}" height="${H}" fill="black"/>`, bs = rs;
for (const r of [...OW.roads, ...TW.roads]) if (r.d && r.c !== 'track' && r.c !== 'cycleway') rs += `<polyline points="${Array.from({ length: r.p.length / 2 }, (_, k) => P(r.p[k * 2] / 10, r.p[k * 2 + 1] / 10)).join(' ')}" fill="none" stroke="white" stroke-width="${r.w.toFixed(2)}" stroke-linecap="round" stroke-linejoin="round"/>`;
// (the EN125's red cycle lane on its south side, src/world/en125Lane.ts: 0.3 + 2 m beyond the edge (STRIPS: further
//  out, past a paver strip), counted as road so the pavement begins behind it, as on Street View)
// STRIPS (8 Dec 2026, Street View pairs + the photo's profile across the road, x -1944 .. -2232): the paver strip between
// the road and the lane, and a 3.5 m paver pavement on the north side, whether or not a building stands near
// SECTIONS (the whole road from Street View, 8 Dec 2026): where the red lane runs (en125Lane.ts LANE_X: keep the same),
// the paver strip between road and lane (STRIPS), and the paver pavements' widths north / south of the road (south: beyond
// the lane where there is one)
const STRIPS = [{ x0: -2232, x1: -1944, gap: 2.0 }], LANE_X = [[-2245, -1936], [-3115, -2835]];   // (east of -1936 the lane is paint inside the road)
const SECTIONS = [{ x0: -1935, x1: -1800, north: 3.0, south: 3.0 }, { x0: -2244, x1: -1944, north: 3.5, south: 0 }, { x0: -2835, x1: -2245, north: 2.8, south: 2.8 }, { x0: -3115, x1: -2836, north: 2.0, south: 0 }];
const onLane = (x) => LANE_X.some(([a, b]) => x >= a && x <= b);
let ps = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><rect width="${W}" height="${H}" fill="black"/>`;
for (const r of OW.roads) {
  if (!r.d || r.c !== 'primary' || r.ra) continue;
  const q = r.p.map((v) => v / 10), p = []; for (let i = 0; i + 3 < q.length; i += 2) { const L = Math.hypot(q[i + 2] - q[i], q[i + 3] - q[i + 1]), m = Math.max(1, Math.ceil(L / 2)); for (let j = 0; j < m; j++) p.push(q[i] + (q[i + 2] - q[i]) * j / m, q[i + 1] + (q[i + 3] - q[i + 1]) * j / m); } p.push(q[q.length - 2], q[q.length - 1]);   // (every 2 m)
  const n = p.length / 2, pts = [], nPts = [], sPts = [], sPv = [], lanes = [];
  for (let k = 0; k < n; k++) {
    let nx = 0, nz = 0;
    for (const [a, b] of [[k - 1, k], [k, k + 1]]) { if (a < 0 || b >= n) continue; const dx = p[b * 2] - p[a * 2], dz = p[b * 2 + 1] - p[a * 2 + 1], l = Math.hypot(dx, dz) || 1; nx += -dz / l; nz += dx / l; }
    const l = Math.hypot(nx, nz) || 1; nx /= l; nz /= l; if (nz < 0) { nx = -nx; nz = -nz; }
    const x = p[k * 2], z = p[k * 2 + 1], strip = STRIPS.find((q) => x >= q.x0 && x <= q.x1), gap = strip?.gap ?? 0.3, off = r.w / 2 + gap + 1;
    if (onLane(x)) pts.push(P(x + nx * off, z + nz * off)); else if (pts.length) { lanes.push(pts.splice(0)); }
    if (strip) sPts.push(P(x + nx * (r.w / 2 + gap / 2), z + nz * (r.w / 2 + gap / 2)));
    const sec = SECTIONS.find((q) => x >= q.x0 && x <= q.x1);
    if (sec) { const so = r.w / 2 + sec.south / 2; nPts.push([P(x - nx * (r.w / 2 + sec.north / 2), z - nz * (r.w / 2 + sec.north / 2)), sec.north]); if (sec.south) sPv.push([P(x + nx * so, z + nz * so), sec.south]); }
  }
  if (pts.length) lanes.push(pts);
  for (const L of lanes) if (L.length > 1) rs += `<polyline points="${L.join(' ')}" fill="none" stroke="white" stroke-width="2.6" stroke-linejoin="round"/>`;
  if (sPts.length > 1) ps += `<polyline points="${sPts.join(' ')}" fill="none" stroke="white" stroke-width="${STRIPS[0].gap}" stroke-linejoin="round"/>`;
  // (each pavement band per pair of nodes, at the section's width)
  for (const B of [nPts, sPv]) for (let k = 1; k < B.length; k++) ps += `<polyline points="${B[k - 1][0]} ${B[k][0]}" fill="none" stroke="white" stroke-width="${B[k][1]}" stroke-linecap="round"/>`;
}
const strips = await sharp(Buffer.from(ps + '</svg>'), { limitInputPixels: false }).greyscale().raw().toBuffer();
for (const b of [...OW.buildings, ...XF.buildings]) bs += `<polygon points="${Array.from({ length: b.p.length / 2 }, (_, k) => P(b.p[k * 2] / 10, b.p[k * 2 + 1] / 10)).join(' ')}" fill="white"/>`;
// OSM's car parks (amenity=parking areas): a plain concrete / asphalt lot (B), no grass
let ls = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><rect width="${W}" height="${H}" fill="black"/>`;
for (const a of OW.areas) if (a.k === 'parking') ls += `<polygon points="${Array.from({ length: a.p.length / 2 }, (_, k) => P(a.p[k * 2] / 10, a.p[k * 2 + 1] / 10)).join(' ')}" fill="white"/>`;
const lot = await sharp(Buffer.from(ls + '</svg>'), { limitInputPixels: false }).greyscale().raw().toBuffer();
const rr = await sharp(Buffer.from(rs + '</svg>'), { limitInputPixels: false }).greyscale().raw().toBuffer(), br = await sharp(Buffer.from(bs + '</svg>'), { limitInputPixels: false }).greyscale().raw().toBuffer();
const dist = (src) => { const d = new Float32Array(W * H).fill(1e6); for (let k = 0; k < W * H; k++) if (src[k] > 127) d[k] = 0;
  const D2 = Math.SQRT2;
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const k = j * W + i; let v = d[k]; if (i) v = Math.min(v, d[k - 1] + 1); if (j) { v = Math.min(v, d[k - W] + 1); if (i) v = Math.min(v, d[k - W - 1] + D2); if (i < W - 1) v = Math.min(v, d[k - W + 1] + D2); } d[k] = v; }
  for (let j = H - 1; j >= 0; j--) for (let i = W - 1; i >= 0; i--) { const k = j * W + i; let v = d[k]; if (i < W - 1) v = Math.min(v, d[k + 1] + 1); if (j < H - 1) { v = Math.min(v, d[k + W] + 1); if (i < W - 1) v = Math.min(v, d[k + W + 1] + D2); if (i) v = Math.min(v, d[k + W - 1] + D2); } d[k] = v; }
  return d; };
const dR = dist(rr), dB = dist(br);
const PAVE = Buffer.alloc(W * H); let np = 0;
for (let k = 0; k < W * H; k++) {
  if (rr[k] > 127 || br[k] > 127) continue;
  const x = OESTE.minx + (k % W) + 0.5, z = OESTE.minz + Math.floor(k / W) + 0.5;
  if (x > -1831 && z < 1713) continue;
  const m = sample(mk, x, z); if (m[1] > 90) continue;   // the cycle lanes keep their paint
  const band = (dR[k] <= 2.6 && dB[k] < 22) || strips[k] > 127, fore = dR[k] < 14 && dB[k] < 14 && dR[k] + dB[k] < 15.5;
  if (band || fore) { PAVE[k] = 255; np++; }
}
console.log(`pavements: ${(np / 1e3).toFixed(0)}k m2`);
const D = Buffer.alloc(W * H);
let n = 0;
for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
  const x = OESTE.minx + i + 0.5, z = OESTE.minz + j + 0.5, k = j * W + i;
  if (block[k] > 100 || PAVE[k] || lot[k] > 127 || (x > -1831 && z < 1713)) continue;
  const m = sample(mk, x, z); if (m[2] > 60 || m[1] > 90) continue;   // road / track / cycle lane on the mask
  const [r, g, b] = sample(ph, x, z), mx = Math.max(r, g, b), mn = Math.min(r, g, b), lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  const sat = mx === 0 ? 0 : (mx - mn) / mx;
  if (r > g + 22 && r > b + 30) continue;           // red: roofs, cycle lanes, tennis courts
  if (b > g + 6 || (b > r && lum > 90)) continue;   // blue / blue-grey: water, pools, glass
  let d;
  if (m[0] > 128) d = 0.85;                          // vegetation (infrared)
  else if (sat < 0.12) d = lum < 70 ? 0.35 : 0;      // grey: paved / roofs (dark grey: shade under trees)
  else if (lum > 185) d = 0.12;                      // bright bare sand
  else d = 0.7;                                      // dry beige ground: summer grass
  D[k] = Math.round(d * 255); if (d) n++;
}
// R = grass density, G = pavement
const RGB = Buffer.alloc(W * H * 3); for (let k = 0; k < W * H; k++) { RGB[k * 3] = D[k]; RGB[k * 3 + 1] = PAVE[k]; RGB[k * 3 + 2] = lot[k] > 127 && !PAVE[k] && !(block[k] > 100) ? 255 : 0; }
await sharp(RGB, { raw: { width: W, height: H, channels: 3 } }).png({ compressionLevel: 9 }).toFile('public/world/oeste-verge.png');
console.log(`oeste-verge.png ${W} x ${H}: ${(n / 1e6).toFixed(2)} km2 with cover`);
