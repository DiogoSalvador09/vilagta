// Bakes the north region (tools/fetch-norte.mjs downloads its sources; tools/norte-box.mjs holds the box):
//  - public/world/norte.bin: the ground's heights (game y, Int16 centimetres) on a 6 m grid. Land is IGN MDT05,
//    the bare-earth model from Spain's PNOA LiDAR (CC BY 4.0, scne.es), which covers Portugal's side here too. The
//    WCS serves it in whole metres, so it is smoothed (σ 12 m) to take the 1 m terraces out. Under the water
//    polygons it is the river bed. The drivable roads are graded: each road's profile is smoothed along it and
//    held to a gradient, then laid into the ground with banked shoulders (bridges are left to their structures).
//  - public/world/norte.webp: the DGT OrtoSat 2023 photo (CC BY 4.0) at 1.5 m.
//  - public/world/norte-mask.png at 3 m: R vegetation (infrared NDVI), G salt marsh/mud (OSM), B tracks 0.4 / paved 0.9.
//  - public/world/norte.json: the grid's meta.
// Needs public/world/world.json and public/world/norte-world.json (tools/bake.mjs, see that file's header).
// node tools/bake-norte.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import sharp from 'sharp';
import { fromFile } from 'geotiff';
import { NORTE, NORTE_FAR, NORTE_STEP, NORTE_PHOTO_MPP, NORTE_MASK_MPP, lonOf, latOf } from './norte-box.mjs';

const WATER_LEVEL = -3.4, BED = WATER_LEVEL - 1.7, PRACA_ALT = 3.702;
const S = NORTE_STEP, nx = Math.floor((NORTE.maxx - NORTE.minx) / S) + 1, nz = Math.floor((NORTE.maxz - NORTE.minz) / S) + 1;
const t0 = Date.now(), log = (...a) => console.log(`[${((Date.now() - t0) / 1000).toFixed(1)}s]`, ...a);

// ---------------------------------------------------------------- the two worlds (decimetres)
const dm = (a) => a.map((v) => v / 10);
const town = JSON.parse(readFileSync('public/world/world.json', 'utf8'));
const north = JSON.parse(readFileSync('public/world/norte-world.json', 'utf8'));
const areas = [...town.areas, ...north.areas].map((a) => ({ k: a.k, p: dm(a.p), h: a.h.map(dm) }));
const roads = [...town.roads, ...north.roads].map((r) => ({ c: r.c, w: r.w, d: r.d, br: r.br, p: dm(r.p) }));

// ---------------------------------------------------------------- polygons -> rasters (sharp's SVG renderer)
const ring = (p) => { let s = `M${p[0].toFixed(1)} ${p[1].toFixed(1)}`; for (let i = 2; i < p.length; i += 2) s += `L${p[i].toFixed(1)} ${p[i + 1].toFixed(1)}`; return s + 'Z'; };
const line = (p) => { let s = `M${p[0].toFixed(1)} ${p[1].toFixed(1)}`; for (let i = 2; i < p.length; i += 2) s += `L${p[i].toFixed(1)} ${p[i + 1].toFixed(1)}`; return s; };
/** Rasterise (alpha 0..1) over the box at W x H; `body` in metres. Pixel centres, like the grid's vertices. */
async function raster(W, H, body, half = 0) {
  const vb = `${NORTE.minx - half} ${NORTE.minz - half} ${NORTE.maxx - NORTE.minx + 2 * half} ${NORTE.maxz - NORTE.minz + 2 * half}`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="${vb}" preserveAspectRatio="none">${body}</svg>`;
  const { data } = await sharp(Buffer.from(svg), { limitInputPixels: false }).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const out = new Float32Array(W * H);
  for (let i = 0; i < out.length; i++) out[i] = data[i * 4 + 3] / 255;
  return out;
}
const fillOf = (kinds) => areas.filter((a) => kinds.includes(a.k)).map((a) => `<path d="${ring(a.p)}${a.h.map(ring).join('')}" fill="#fff" fill-rule="evenodd"/>`).join('');

// ---------------------------------------------------------------- heights
log(`grid ${nx} x ${nz} at ${S} m`);
const parts = [];
for (const f of JSON.parse(readFileSync('data/raw/norte-dem/index.json', 'utf8')).mdt05) {
  const im = await (await fromFile(f)).getImage();
  const [x0, y0, x1, y1] = im.getBoundingBox();
  parts.push({ w: im.getWidth(), h: im.getHeight(), x0, y0, x1, y1, r: (await im.readRasters())[0] });
}
const sampleAlt = (lon, lat) => {
  for (const p of parts) {
    if (lon < p.x0 || lon > p.x1 || lat < p.y0 || lat > p.y1) continue;
    const fx = ((lon - p.x0) / (p.x1 - p.x0)) * p.w - 0.5, fy = ((p.y1 - lat) / (p.y1 - p.y0)) * p.h - 0.5;
    const i = Math.max(0, Math.min(p.w - 2, Math.floor(fx))), j = Math.max(0, Math.min(p.h - 2, Math.floor(fy)));
    const tx = Math.min(1, Math.max(0, fx - i)), ty = Math.min(1, Math.max(0, fy - j));
    const a = p.r[j * p.w + i], b = p.r[j * p.w + i + 1], c = p.r[(j + 1) * p.w + i], d = p.r[(j + 1) * p.w + i + 1];
    return (a * (1 - tx) + b * tx) * (1 - ty) + (c * (1 - tx) + d * tx) * ty;
  }
  return NaN;
};
// MDT05 only has the survey near the border: the rest of Portugal's side comes back as exact zeros. Zero patches
// smaller than 0.4 km² inside the survey are real (salt pans, creeks); the big ones are no data -> Copernicus there.
const mdt = new Float32Array(nx * nz), have = new Uint8Array(nx * nz);
for (let iz = 0; iz < nz; iz++) for (let ix = 0; ix < nx; ix++) {
  const a = sampleAlt(lonOf(NORTE.minx + ix * S), latOf(NORTE.minz + iz * S));
  mdt[iz * nx + ix] = Number.isFinite(a) ? a : 0;
  have[iz * nx + ix] = Number.isFinite(a) && Math.abs(a) > 0.01 ? 1 : 0;
}
{
  const seen = new Uint8Array(nx * nz), q = new Int32Array(nx * nz), maxCells = 0.4e6 / (S * S);
  for (let s = 0; s < nx * nz; s++) {
    if (have[s] || seen[s]) continue;
    let qh = 0, qt = 0; q[qt++] = s; seen[s] = 1;
    while (qh < qt) {
      const k = q[qh++], x = k % nx, z = (k / nx) | 0;
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const X = x + dx, Z = z + dz;
        if (X < 0 || Z < 0 || X >= nx || Z >= nz) continue;
        const n = Z * nx + X;
        if (!have[n] && !seen[n]) { seen[n] = 1; q[qt++] = n; }
      }
    }
    if (qt < maxCells) for (let i = 0; i < qt; i++) have[q[i]] = 2;   // a real low patch
  }
}
// Copernicus GLO-30 (a surface model: roofs and trees in it): a grey opening (3x3 min, then max) on its own 30 m
// grid takes off anything narrower than ~60 m, then it's sampled bilinearly
const cim = await (await fromFile(JSON.parse(readFileSync('data/raw/norte-dem/index.json', 'utf8')).copernicus)).getImage();
const [cx0, cy0, cx1, cy1] = cim.getBoundingBox(), CW = cim.getWidth(), CH = cim.getHeight();
const cpx = (lon) => ((lon - cx0) / (cx1 - cx0)) * CW - 0.5, cpy = (lat) => ((cy1 - lat) / (cy1 - cy0)) * CH - 0.5;
const wx0 = Math.floor(cpx(lonOf(NORTE_FAR.minx))) - 4, wx1 = Math.ceil(cpx(lonOf(NORTE_FAR.maxx))) + 4;
const wy0 = Math.floor(cpy(latOf(NORTE_FAR.minz))) - 4, wy1 = Math.ceil(cpy(latOf(NORTE_FAR.maxz))) + 4;
const cww = wx1 - wx0, cwh = wy1 - wy0;
let cop = Float32Array.from((await cim.readRasters({ window: [wx0, wy0, wx1, wy1] }))[0]);
const morph = (src, op) => {
  const out = new Float32Array(src.length);
  for (let y = 0; y < cwh; y++) for (let x = 0; x < cww; x++) {
    let v = src[y * cww + x];
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const X = Math.min(cww - 1, Math.max(0, x + dx)), Y = Math.min(cwh - 1, Math.max(0, y + dy));
      v = op(v, src[Y * cww + X]);
    }
    out[y * cww + x] = v;
  }
  return out;
};
cop = morph(morph(cop, Math.min), Math.max);
const copAt = (lon, lat) => {
  const fx = cpx(lon) - wx0, fy = cpy(lat) - wy0;
  const i = Math.max(0, Math.min(cww - 2, Math.floor(fx))), j = Math.max(0, Math.min(cwh - 2, Math.floor(fy)));
  const tx = Math.min(1, Math.max(0, fx - i)), ty = Math.min(1, Math.max(0, fy - j));
  return (cop[j * cww + i] * (1 - tx) + cop[j * cww + i + 1] * tx) * (1 - ty) + (cop[(j + 1) * cww + i] * (1 - tx) + cop[(j + 1) * cww + i + 1] * tx) * ty;
};
let copG = new Float32Array(nx * nz);
for (let iz = 0; iz < nz; iz++) for (let ix = 0; ix < nx; ix++) copG[iz * nx + ix] = copAt(lonOf(NORTE.minx + ix * S), latOf(NORTE.minz + iz * S));
// separable gaussian (sigma in cells): MDT05's whole-metre steps become even slopes, Copernicus' facets round off
function gauss(src, sigma) {
  const R = Math.ceil(sigma * 3), k = [];
  for (let i = -R; i <= R; i++) k.push(Math.exp(-(i * i) / (2 * sigma * sigma)));
  const ks = k.reduce((a, b) => a + b, 0), tmp = new Float32Array(src.length), out = new Float32Array(src.length);
  for (let z = 0; z < nz; z++) for (let x = 0; x < nx; x++) { let s = 0; for (let i = -R; i <= R; i++) s += src[z * nx + Math.min(nx - 1, Math.max(0, x + i))] * k[i + R]; tmp[z * nx + x] = s / ks; }
  for (let z = 0; z < nz; z++) for (let x = 0; x < nx; x++) { let s = 0; for (let i = -R; i <= R; i++) s += tmp[Math.min(nz - 1, Math.max(0, z + i)) * nx + x] * k[i + R]; out[z * nx + x] = s / ks; }
  return out;
}
// MDT05 smoothed only over its own data (normalised: no-data zeros don't drag the edge down), then feathered into
// Copernicus over ~30 m where the survey stops
const wHave = new Float32Array(nx * nz), mdtW = new Float32Array(nx * nz);
for (let k = 0; k < wHave.length; k++) { wHave[k] = have[k] ? 1 : 0; mdtW[k] = have[k] ? mdt[k] : 0; }
const gw = gauss(wHave, 2), gm = gauss(mdtW, 2), gc = gauss(copG, 3);
let land = new Float32Array(nx * nz), fromMdt = 0;
for (let k = 0; k < land.length; k++) {
  const m = gw[k] > 1e-3 ? gm[k] / gw[k] : 0, t = Math.min(1, Math.max(0, (gw[k] - 0.5) / 0.45)), w = t * t * (3 - 2 * t);
  land[k] = gc[k] + (m - gc[k]) * w - PRACA_ALT;
  if (w > 0.5) fromMdt++;
}
log(`heights: ${((fromMdt / land.length) * 100).toFixed(0)}% from the 5 m survey, the rest Copernicus`);

// ---------------------------------------------------------------- road grading
const DRIVE = new Set(['motorway', 'motorway_link', 'trunk', 'trunk_link', 'primary', 'primary_link', 'secondary', 'secondary_link', 'tertiary', 'tertiary_link', 'residential', 'unclassified', 'living_street', 'service']);
const SPEC = (c) => /motorway|trunk/.test(c) ? { win: 140, g: 0.04 } : /primary|secondary/.test(c) ? { win: 70, g: 0.07 } : { win: 26, g: 0.12 };
const landAt = (x, z) => {
  const fx = (x - NORTE.minx) / S, fz = (z - NORTE.minz) / S;
  const i = Math.max(0, Math.min(nx - 2, Math.floor(fx))), j = Math.max(0, Math.min(nz - 2, Math.floor(fz)));
  const tx = Math.min(1, Math.max(0, fx - i)), tz = Math.min(1, Math.max(0, fz - j));
  return (land[j * nx + i] * (1 - tx) + land[j * nx + i + 1] * tx) * (1 - tz) + (land[(j + 1) * nx + i] * (1 - tx) + land[(j + 1) * nx + i + 1] * tx) * tz;
};
const inBox = (x, z, m = 0) => x > NORTE.minx - m && x < NORTE.maxx + m && z > NORTE.minz - m && z < NORTE.maxz + m;
const bestD = new Float32Array(nx * nz).fill(1e9), bestY = new Float32Array(nx * nz), bestCore = new Float32Array(nx * nz), bestBand = new Float32Array(nx * nz);
let graded = 0;
for (const r of roads) {
  if (!r.d || r.br || !DRIVE.has(r.c)) continue;
  const p = r.p;
  let any = false;
  for (let i = 0; i < p.length; i += 2) if (inBox(p[i], p[i + 1], 60)) { any = true; break; }
  if (!any) continue;
  // the centreline every 3 m, its profile from the smoothed ground, smoothed along it, then held to a gradient
  const xs = [], zs = [];
  for (let i = 0; i + 3 < p.length; i += 2) {
    const ax = p[i], az = p[i + 1], bx = p[i + 2], bz = p[i + 3], L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.ceil(L / 3));
    for (let k = 0; k < n; k++) { xs.push(ax + ((bx - ax) * k) / n); zs.push(az + ((bz - az) * k) / n); }
  }
  xs.push(p[p.length - 2]); zs.push(p[p.length - 1]);
  const N = xs.length, prof = new Float32Array(N), { win, g } = SPEC(r.c), half = Math.max(2.5, r.w / 2);
  for (let i = 0; i < N; i++) prof[i] = Math.max(WATER_LEVEL + 0.8, landAt(xs[i], zs[i]));
  const hw = Math.max(1, Math.round(win / 6)), sm = new Float32Array(N);
  for (let i = 0; i < N; i++) { let s = 0, c = 0; for (let k = -hw; k <= hw; k++) { const j = Math.min(N - 1, Math.max(0, i + k)); s += prof[j]; c++; } sm[i] = s / c; }
  for (let i = 1; i < N; i++) sm[i] = Math.min(sm[i], sm[i - 1] + g * 3);
  for (let i = N - 2; i >= 0; i--) sm[i] = Math.min(sm[i], sm[i + 1] + g * 3);
  // into the grid: the carriageway plus 1 m flat, then a shoulder down/up to the ground (2:1, 3..14 m)
  for (let i = 0; i + 1 < N; i++) {
    const ax = xs[i], az = zs[i], bx = xs[i + 1], bz = zs[i + 1];
    const reach = half + 1 + 14;
    const i0 = Math.max(0, Math.floor((Math.min(ax, bx) - reach - NORTE.minx) / S)), i1 = Math.min(nx - 1, Math.ceil((Math.max(ax, bx) + reach - NORTE.minx) / S));
    const j0 = Math.max(0, Math.floor((Math.min(az, bz) - reach - NORTE.minz) / S)), j1 = Math.min(nz - 1, Math.ceil((Math.max(az, bz) + reach - NORTE.minz) / S));
    const dx = bx - ax, dz = bz - az, LL = dx * dx + dz * dz || 1e-9;
    for (let jz = j0; jz <= j1; jz++) for (let ix = i0; ix <= i1; ix++) {
      const x = NORTE.minx + ix * S, z = NORTE.minz + jz * S;
      const t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / LL));
      const d = Math.hypot(x - ax - dx * t, z - az - dz * t), k = jz * nx + ix;
      if (d - half < bestD[k] - bestCore[k]) { bestD[k] = d; bestY[k] = sm[i] + (sm[i + 1] - sm[i]) * t; bestCore[k] = half + 1; }
    }
  }
  graded++;
}
let touched = 0;
const h = new Float32Array(nx * nz);
for (let k = 0; k < h.length; k++) {
  let y = Math.max(WATER_LEVEL + 0.45, land[k]);
  if (bestD[k] < 1e8) {
    const core = bestCore[k], band = Math.min(14, Math.max(3, Math.abs(bestY[k] - y) * 2)), d = bestD[k];
    if (d < core + band) {
      const tt = d <= core ? 0 : (d - core) / band, s = tt * tt * (3 - 2 * tt);
      y = bestY[k] + (y - bestY[k]) * s; touched++;
    }
  }
  h[k] = y;
}
log(`graded ${graded} roads, ${touched} grid points`);

// ---------------------------------------------------------------- water: the river bed under the polygons
const water = await raster(nx, nz, fillOf(['water']), S / 2);
// keep land intact until well into the mask, then drop (quay walls, not beaches), as the town's ground does
let wet = 0;
for (let k = 0; k < h.length; k++) {
  const t = Math.min(1, Math.max(0, (water[k] - 0.35) / 0.4));
  if (t > 0) { h[k] = h[k] + (BED - h[k]) * t; wet++; }
}
log(`water cells ${wet}`);
const out = new Int16Array(nx * nz);
let mn = 1e9, mx = -1e9;
for (let k = 0; k < h.length; k++) { out[k] = Math.round(h[k] * 100); mn = Math.min(mn, h[k]); mx = Math.max(mx, h[k]); }
writeFileSync('public/world/norte.bin', Buffer.from(out.buffer));

// ---------------------------------------------------------------- the far ring round it (land only: the game carves the water)
const F = NORTE_FAR, fnx = Math.floor((F.maxx - F.minx) / F.step) + 1, fnz = Math.floor((F.maxz - F.minz) / F.step) + 1;
const farH = new Int16Array(fnx * fnz);
for (let j = 0; j < fnz; j++) for (let i = 0; i < fnx; i++)
  farH[j * fnx + i] = Math.round(Math.max(WATER_LEVEL + 0.45, copAt(lonOf(F.minx + i * F.step), latOf(F.minz + j * F.step)) - PRACA_ALT) * 100);
writeFileSync('public/world/norte-far.bin', Buffer.from(farH.buffer));
log(`far ring ${fnx} x ${fnz} at ${F.step} m`);

// ---------------------------------------------------------------- the photo and the class mask
const idx = JSON.parse(readFileSync('data/raw/ortho-norte/index.json', 'utf8'));
async function mosaic(prefix, mpp) {
  const T = Math.round(idx.tile / mpp), comps = [];
  for (const t of idx.tiles) comps.push({ input: await sharp(`data/raw/ortho-norte/${prefix}_${t.c}_${t.r}.png`).removeAlpha().resize(T, T, { kernel: 'lanczos3' }).toBuffer(), left: t.c * T, top: t.r * T });
  const W = Math.round((NORTE.maxx - NORTE.minx) / mpp), H = Math.round((NORTE.maxz - NORTE.minz) / mpp);
  const { data, info } = await sharp({ create: { width: idx.cols * T, height: idx.rows * T, channels: 3, background: '#000' }, limitInputPixels: false })
    .composite(comps).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  return sharp(data, { raw: { width: info.width, height: info.height, channels: info.channels }, limitInputPixels: false }).extract({ left: 0, top: 0, width: W, height: H }).removeAlpha();
}
const pw = Math.round((NORTE.maxx - NORTE.minx) / NORTE_PHOTO_MPP), ph = Math.round((NORTE.maxz - NORTE.minz) / NORTE_PHOTO_MPP);
await (await mosaic('rgb', NORTE_PHOTO_MPP)).webp({ quality: 80, effort: 5 }).toFile('public/world/norte.webp');
log(`photo ${pw} x ${ph}`);
const mw = Math.round((NORTE.maxx - NORTE.minx) / NORTE_MASK_MPP), mh = Math.round((NORTE.maxz - NORTE.minz) / NORTE_MASK_MPP);
const irg = await (await mosaic('irg', NORTE_MASK_MPP)).raw().toBuffer();
const marsh = await raster(mw, mh, fillOf(['marsh', 'mud']));
const tracks = await raster(mw, mh, roads.filter((r) => r.c === 'track' || r.c === 'path').map((r) => `<path d="${line(r.p)}" stroke="#fff" stroke-width="${Math.max(2.5, r.w)}" fill="none" stroke-linecap="round"/>`).join(''));
const paved = await raster(mw, mh, fillOf(['parking', 'plaza', 'industrial']));
const mask = Buffer.alloc(mw * mh * 3);
for (let k = 0; k < mw * mh; k++) {
  const nir = irg[k * 3], red = irg[k * 3 + 1], ndvi = (nir - red) / (nir + red + 1);
  mask[k * 3] = Math.round(255 * Math.min(1, Math.max(0, (ndvi - 0.12) / 0.3)));
  mask[k * 3 + 1] = Math.round(255 * marsh[k]);
  mask[k * 3 + 2] = Math.round(255 * Math.max(0.4 * tracks[k], 0.9 * paved[k]));
}
await sharp(mask, { raw: { width: mw, height: mh, channels: 3 } }).png({ compressionLevel: 9 }).toFile('public/world/norte-mask.png');
log(`mask ${mw} x ${mh}`);

writeFileSync('public/world/norte.json', JSON.stringify({
  note: 'North region (tools/bake-norte.mjs): heights = Int16 centimetres of game y, row-major, row 0 = minz. IGN MDT05 (CNIG, CC BY 4.0), DGT OrtoSat 2023 (CC BY 4.0), OpenStreetMap (ODbL).',
  box: NORTE, step: S, nx, nz, photo: { mpp: NORTE_PHOTO_MPP, w: pw, h: ph }, mask: { mpp: NORTE_MASK_MPP, w: mw, h: mh }, min: +mn.toFixed(2), max: +mx.toFixed(2),
  far: { box: { minx: F.minx, minz: F.minz, maxx: F.maxx, maxz: F.maxz }, step: F.step, nx: fnx, nz: fnz },
}, null, 1));
log(`done: heights ${mn.toFixed(1)}..${mx.toFixed(1)}`);
