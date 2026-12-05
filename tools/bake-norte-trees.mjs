// The north's trees from the DGT 2023 photos (CC BY 4.0), like the Mata's in tools/bake-ponta.mjs: the olive and carob
// groves on the hills, the trees round the farms and along the roads. At 1 m: crown pixels are dark and green in the
// infrared; local maxima of the blurred crown map, radius where it falls off, a shadow north of them (low scrub casts
// none), kept apart; off the water, the salt marsh, the roads and the buildings, and outside the near box (its trees
// come from the LiDAR). Out to public/world/norte-trees.json in trees.json's format:
//   [x dm, z dm, r dm, forest 0, -10 (no LiDAR height), 2 = grove (olive / carob)]
// Needs tools/bake-norte.mjs's outputs and data/raw/ortho-norte (tools/fetch-norte.mjs). node tools/bake-norte-trees.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import sharp from 'sharp';
import { NORTE } from './norte-box.mjs';

const t0 = Date.now(), log = (...a) => console.log(`[${((Date.now() - t0) / 1000).toFixed(1)}s]`, ...a);
const B = NORTE, W = B.maxx - B.minx, H = B.maxz - B.minz, N = W * H;   // 1 m pixels
const idx = JSON.parse(readFileSync('data/raw/ortho-norte/index.json', 'utf8'));
async function mosaic(prefix) {
  const T = idx.tile, comps = [];   // 600 m tiles -> 600 px
  for (const t of idx.tiles) comps.push({ input: await sharp(`data/raw/ortho-norte/${prefix}_${t.c}_${t.r}.png`).removeAlpha().resize(T, T, { kernel: 'lanczos3' }).toBuffer(), left: t.c * T, top: t.r * T });
  // (composite keeps an alpha channel whatever comes after it in the same pipeline: read info.channels)
  const { data, info } = await sharp({ create: { width: idx.cols * T, height: idx.rows * T, channels: 3, background: '#000' }, limitInputPixels: false })
    .composite(comps).raw().toBuffer({ resolveWithObject: true });
  const C = info.channels, out = Buffer.alloc(N * 3);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const s = (j * info.width + i) * C, d = (j * W + i) * 3;
    out[d] = data[s]; out[d + 1] = data[s + 1]; out[d + 2] = data[s + 2];
  }
  return out;
}
const rgb = await mosaic('rgb'), irg = await mosaic('irg');
log(`photos ${W} x ${H}`);

// ---------------------------------------------------------------- exclusions (rasters at 1 m)
const meta = JSON.parse(readFileSync('public/world/norte.json', 'utf8'));
const hb = readFileSync('public/world/norte.bin'), hgt = new Int16Array(hb.buffer, hb.byteOffset, meta.nx * meta.nz);
const groundY = (x, z) => hgt[Math.min(meta.nz - 1, Math.max(0, Math.round((z - B.minz) / meta.step))) * meta.nx + Math.min(meta.nx - 1, Math.max(0, Math.round((x - B.minx) / meta.step)))] / 100;
const maskImg = await sharp('public/world/norte-mask.png').raw().toBuffer({ resolveWithObject: true });
const marshAt = (x, z) => { const i = Math.floor(((x - B.minx) / W) * maskImg.info.width), j = Math.floor(((z - B.minz) / H) * maskImg.info.height); return i < 0 || j < 0 || i >= maskImg.info.width || j >= maskImg.info.height ? 0 : maskImg.data[(j * maskImg.info.width + i) * maskImg.info.channels + 1] / 255; };
const dm = (a) => a.map((v) => v / 10);
const worlds = [JSON.parse(readFileSync('public/world/world.json', 'utf8')), JSON.parse(readFileSync('public/world/norte-world.json', 'utf8'))];
const line = (p) => { let s = `M${p[0].toFixed(1)} ${p[1].toFixed(1)}`; for (let i = 2; i < p.length; i += 2) s += `L${p[i].toFixed(1)} ${p[i + 1].toFixed(1)}`; return s; };
let roadsSvg = '', bldSvg = '';
for (const w of worlds) {
  for (const r of w.roads) { const p = dm(r.p); roadsSvg += `<path d="${line(p)}" stroke="#fff" stroke-width="${(Math.max(r.w, r.c === 'track' || r.c === 'path' ? 3 : 4) + 4).toFixed(1)}" fill="none" stroke-linecap="round"/>`; }
  for (const b of w.buildings) { const p = dm(b.p); bldSvg += `<path d="${line(p)}Z" fill="#fff"/>`; }
}
const rasterSvg = async (body) => sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="${B.minx} ${B.minz} ${W} ${H}">${body}</svg>`), { limitInputPixels: false }).ensureAlpha().extractChannel(3).raw().toBuffer();
const roadMask = await rasterSvg(roadsSvg), bldMask = await rasterSvg(bldSvg);
log('exclusions');

// ---------------------------------------------------------------- crowns
// A tree in the dry country is a dark blob on pale ground (its crown and its shadow): darkness against the
// neighbourhood's mean (a 15 m box), smoothed to a bump per tree; green enough in the infrared to be a plant.
const lum = new Float32Array(N), ndvi = new Float32Array(N);
for (let i = 0; i < N; i++) {
  lum[i] = (0.2126 * rgb[i * 3] + 0.7152 * rgb[i * 3 + 1] + 0.0722 * rgb[i * 3 + 2]) / 255;
  const nir = irg[i * 3] / 255, red = irg[i * 3 + 1] / 255;
  ndvi[i] = (nir - red) / (nir + red + 1e-3);
}
/** Separable box blur of radius R (running sums), `passes` times. */
function boxBlur(src, R, passes = 1) {
  let a = src;
  for (let p = 0; p < passes; p++) {
    const tmp = new Float32Array(N), out = new Float32Array(N);
    for (let j = 0; j < H; j++) {
      let s = 0; const row = j * W;
      for (let i = -R; i <= R; i++) s += a[row + Math.min(W - 1, Math.max(0, i))];
      for (let i = 0; i < W; i++) { tmp[row + i] = s / (2 * R + 1); s += a[row + Math.min(W - 1, i + R + 1)] - a[row + Math.max(0, i - R)]; }
    }
    for (let i = 0; i < W; i++) {
      let s = 0;
      for (let j = -R; j <= R; j++) s += tmp[Math.min(H - 1, Math.max(0, j)) * W + i];
      for (let j = 0; j < H; j++) { out[j * W + i] = s / (2 * R + 1); s += tmp[Math.min(H - 1, j + R + 1) * W + i] - tmp[Math.max(0, j - R) * W + i]; }
    }
    a = out;
  }
  return a;
}
const mean = boxBlur(lum, 7), dark = new Float32Array(N);
for (let i = 0; i < N; i++) dark[i] = Math.max(0, mean[i] - lum[i]);
const D = boxBlur(dark, 1, 2), green = boxBlur(ndvi, 2);
const bldF = new Float32Array(N); for (let i = 0; i < N; i++) bldF[i] = bldMask[i] > 100 ? 1 : 0;
const built = boxBlur(bldF, 8);   // the share of roofs within ~8 m: in town, a dark patch is mostly a shadow
const hash = (x, z, s) => { let h = (x * 374761393 + z * 668265263 + s * 2147483647) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const nearBox = { minx: -1831, minz: -1573, maxx: 966, maxz: 1713 };
const DARK = Number(process.env.TREE_DARK ?? 0.045), GREEN = Number(process.env.TREE_GREEN ?? 0.08);
const cand = [];
for (let j = 3; j < H - 3; j++) for (let i = 3; i < W - 3; i++) {
  const k = j * W + i, v = D[k];
  if (v < DARK || green[k] < GREEN) continue;
  let isMax = true;
  for (let dj = -2; dj <= 2 && isMax; dj++) for (let di = -2; di <= 2; di++) if ((di || dj) && D[k + dj * W + di] > v) { isMax = false; break; }
  if (!isMax) continue;
  // radius: where the darkness falls under half its peak, 8 directions
  let acc = 0;
  for (let a = 0; a < 8; a++) {
    const ca = Math.cos((a * Math.PI) / 4), sa = Math.sin((a * Math.PI) / 4);
    let d = 0.5; for (; d < 6; d += 0.5) { const ii = Math.round(i + ca * d), jj = Math.round(j + sa * d); if (ii < 0 || jj < 0 || ii >= W || jj >= H || D[jj * W + ii] < v * 0.5) break; }
    acc += d;
  }
  const r = acc / 8;
  if (r < 1.2) continue;
  cand.push([B.minx + i + 0.5, B.minz + j + 0.5, Math.min(4.5, r * 1.1 + 0.4) * (0.8 + 0.2 * hash(i, j, 5)), v, i, j]);
}
log(`${cand.length} crown candidates`);
cand.sort((a, b) => b[3] - a[3] || b[2] - a[2]);
const G = 8, grid = new Map(), gk = (x, z) => Math.floor(x / G) * 100003 + Math.floor(z / G);
const trees = [];
// (debug) what each tree's pixel says: infrared greenness, darkness, ground, wet share around, local brightness
const wetShare = (x, z) => { let n = 0, w = 0; for (const R of [10, 18]) for (let a = 0; a < 8; a++) { const px = x + R * Math.cos(a * Math.PI / 4), pz = z + R * Math.sin(a * Math.PI / 4); n++; if (marshAt(px, pz) > 0.3 || groundY(px, pz) < -2.7) w++; } return w / n; };
const cs0 = (i, j) => { const k = j * W + i, x = B.minx + i + 0.5, z = B.minz + j + 0.5; return [Math.round(green[k] * 1000) / 1000, Math.round(D[k] * 1000) / 1000, Math.round(groundY(x, z) * 10) / 10, Math.round(wetShare(x, z) * 100) / 100, Math.round(mean[k] * 1000) / 1000, Math.round(ndvi[k] * 1000) / 1000]; };
let skip = { near: 0, water: 0, marsh: 0, lowland: 0, road: 0, building: 0, town: 0, close: 0 };
const bldAt = (x, z) => { const i = Math.round(x - B.minx - 0.5), j = Math.round(z - B.minz - 0.5); return i >= 0 && j >= 0 && i < W && j < H && bldMask[j * W + i] > 100; };
for (const [x, z, r, , i, j] of cand) {
  if (x > nearBox.minx - 10 && x < nearBox.maxx + 10 && z > nearBox.minz - 10 && z < nearBox.maxz + 10) { skip.near++; continue; }
  // the tidal marsh and the salt pans (under ~1.7 m over the sea, in a marsh polygon or not): no trees there
  const y = groundY(x, z), k = j * W + i;
  if (y < -3.0) { skip.water++; continue; }
  if (y < -2.0 || (marshAt(x, z) > 0.3 && y < -1.2)) { skip.marsh++; continue; }
  // down at the salt pans' level (their dikes' saltbush shows up as dark bands): only the pines and
  // eucalyptus by the A22 are green enough there to be trees
  if (y < -1.3 && (green[k] < 0.3 || wetShare(x, z) > 0.25)) { skip.lowland++; continue; }
  if (roadMask[k] > 40) { skip.road++; continue; }
  // the crown clear of the walls
  let hit = bldAt(x, z);
  for (let a = 0; a < 8 && !hit; a++) for (const f of [0.5, 0.85]) if (bldAt(x + Math.cos(a * Math.PI / 4) * r * f, z + Math.sin(a * Math.PI / 4) * r * f)) { hit = true; break; }
  if (hit) { skip.building++; continue; }
  // among the houses a dark patch is mostly a yard's shadow: only clearly green ones are trees
  if (built[k] > 0.12 && green[k] < 0.22) { skip.town++; continue; }
  let ok = true;
  for (let dx = -1; dx <= 1 && ok; dx++) for (let dz = -1; dz <= 1 && ok; dz++) {
    for (const q of grid.get(gk(x + dx * G, z + dz * G)) ?? []) if (Math.hypot(q[0] - x, q[1] - z) < Math.max(3, 0.8 * (q[2] + r))) { ok = false; break; }
  }
  if (!ok) { skip.close++; continue; }
  // a tree casts a deep shadow (the carobs and olives: darkness 0.08-0.19); the hills' scrub of lentisk, rockrose
  // and dwarf palm a light one (0.05-0.08) and is less green in the infrared: a bush clump. Very green belts
  // (the A22's verges) are pines.
  const v = D[k], tree = v >= 0.085 || (v >= 0.065 && ndvi[k] >= 0.3) || green[k] >= 0.44;
  const t = [x, z, r, tree ? (green[k] >= 0.44 ? 3 : 2) : 0, cs0(i, j)];
  const g = gk(x, z); if (!grid.has(g)) grid.set(g, []); grid.get(g).push(t);
  trees.push(t);
}
const real = trees.filter((t) => t[3]), bushes = trees.filter((t) => !t[3]);
log(`trees ${real.length} (pines ${real.filter((t) => t[3] === 3).length}), bush clumps ${bushes.length}`, JSON.stringify(skip));
if (process.env.TREE_DEBUG) writeFileSync(process.env.TREE_DEBUG, JSON.stringify(trees.map((t) => [Math.round(t[0] * 10) / 10, Math.round(t[1] * 10) / 10, Math.round(t[2] * 10) / 10, ...t[4], t[3]])));
writeFileSync('public/world/norte-trees.json', JSON.stringify({
  note: 'The north\'s trees from the DGT 2023 photos (CC BY 4.0), tools/bake-norte-trees.mjs: [x dm, z dm, r dm, forest 0, -10 = no LiDAR height, 2 = carob / olive country, 3 = pines]',
  trees: real.map(([x, z, r, c]) => [Math.round(x * 10), Math.round(z * 10), Math.round(r * 10), 0, -10, c]),
}));
writeFileSync('public/world/norte-shrubs.json', JSON.stringify({
  note: 'The north\'s bush clumps (lentisk, rockrose, rosemary...) from the DGT 2023 photos (CC BY 4.0), tools/bake-norte-trees.mjs: [x dm, z dm, r dm]',
  shrubs: bushes.map(([x, z, r]) => [Math.round(x * 10), Math.round(z * 10), Math.round(r * 10)]),
}));
