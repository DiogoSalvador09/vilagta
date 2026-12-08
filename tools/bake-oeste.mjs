// Bakes the west region (tools/oeste-box.mjs; sources from tools/fetch-oeste.mjs, world from bake.mjs + oeste-cut.mjs):
//  - public/world/oeste.json + oeste.bin: the ground, game y (altitude - 3.7) as Float32 on a 2 m grid, from the DGT
//    LiDAR 2024 bare earth (MDT 50 cm, CC BY 4.0), mean of each 2 m cell;
//  - public/world/oeste.webp: the DGT OrtoSat 2023 photo (CC BY 4.0) at 0.6 m;
//  - public/world/oeste-mask.png (3 m): R vegetation (infrared NDVI), G 0, B paved road 0.9 / track 0.4;
//  - public/world/oeste-heights.json + oeste-roofs.json: each oeste-world building's LiDAR wall / ridge height
//    (bake-lidar.mjs's rule) and its roof colour / kind from the photo (bake-extra-buildings.mjs's rule);
//  - public/world/oeste-trees.json: tree crowns (trees.json's format) from the LiDAR surface + infrared: the Mata's
//    pines along Estrada da Mata, the orchards and street trees along the EN125.
// node --max-old-space-size=6000 tools/bake-oeste.mjs
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import sharp from 'sharp';
import { fromFile } from 'geotiff';
import proj4 from 'proj4';
import { OESTE, OESTE_STEP, lonOf, latOf } from './oeste-box.mjs';

const ALT0 = 3.7, S = OESTE_STEP, nx = Math.floor((OESTE.maxx - OESTE.minx) / S) + 1, nz = Math.floor((OESTE.maxz - OESTE.minz) / S) + 1;
const t0 = Date.now(), log = (...a) => console.log(`[${((Date.now() - t0) / 1000).toFixed(0)}s]`, ...a);
proj4.defs('EPSG:3763', '+proj=tmerc +lat_0=39.66825833333333 +lon_0=-8.133108333333334 +k=1 +x_0=0 +y_0=0 +ellps=GRS80 +towgs84=0,0,0,0,0,0,0 +units=m +no_defs');
const toTM = proj4('EPSG:4326', 'EPSG:3763');

// ---------------------------------------------------------------- LiDAR (town tiles too: the strip by x -1631 overlaps)
const raw = { MDS: new Map(), MDT: new Map() };
for (const dir of ['data/raw/lidar-oeste', 'data/raw/lidar']) for (const f of readdirSync(dir).filter((f) => f.endsWith('.tiff'))) {
  const kind = f.startsWith('MDS') ? 'MDS' : 'MDT'; const img = await (await fromFile(`${dir}/${f}`)).getImage(); const [x0, y0] = img.getBoundingBox(), k = `${x0},${y0}`;
  if (raw[kind].has(k)) continue;
  raw[kind].set(k, { x0, y0, w: img.getWidth(), h: img.getHeight(), data: Float32Array.from(await img.readRasters({ interleave: true })) });
}
log('LiDAR tiles', raw.MDS.size, raw.MDT.size);
const at = (kind, x, z) => { const [E, N] = toTM.forward([lonOf(x), latOf(z)]); const t = raw[kind].get(`${Math.floor(E / 1000) * 1000},${Math.floor(N / 1000) * 1000}`); if (!t) return NaN;
  const c = Math.floor((E - t.x0) / 0.5), r = Math.floor((t.y0 + 1000 - N) / 0.5); if (c < 0 || r < 0 || c >= t.w || r >= t.h) return NaN; const v = t.data[r * t.w + c]; return v < -100 ? NaN : v; };
const nd = (x, z) => at('MDS', x, z) - at('MDT', x, z);

// ---------------------------------------------------------------- ground
const H = new Float32Array(nx * nz);
for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
  const x = OESTE.minx + i * S, z = OESTE.minz + j * S; let s = 0, n = 0;
  for (let a = -0.75; a <= 0.76; a += 0.5) for (let b = -0.75; b <= 0.76; b += 0.5) { const v = at('MDT', x + a, z + b); if (!Number.isNaN(v)) { s += v; n++; } }
  H[j * nx + i] = n ? s / n - ALT0 : NaN;
}
// holes (no LiDAR): the nearest known value along the row, then the column
let holes = 0; for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const k = j * nx + i; if (!Number.isNaN(H[k])) continue; holes++;
  for (let d = 1; d < Math.max(nx, nz); d++) { const c = [[i - d, j], [i + d, j], [i, j - d], [i, j + d]].find(([a, b]) => a >= 0 && b >= 0 && a < nx && b < nz && !Number.isNaN(H[b * nx + a])); if (c) { H[k] = H[c[1] * nx + c[0]]; break; } } }
writeFileSync('public/world/oeste.bin', Buffer.from(H.buffer));
writeFileSync('public/world/oeste.json', JSON.stringify({ note: 'The west strip to Monte Gordo\'s roundabouts (tools/bake-oeste.mjs): DGT LiDAR 2024 bare earth and OrtoSat 2023 (CC BY 4.0), OpenStreetMap (ODbL); game metres, y = altitude - 3.7', box: OESTE, step: S, nx, nz }));
log('ground', nx, 'x', nz, 'holes', holes);

// ---------------------------------------------------------------- photo + infrared
const IDX = JSON.parse(readFileSync('data/raw/ortho-oeste/index.json', 'utf8')), tiles = new Map();
const tile = async (kind, t) => { const k = kind + t.c + ',' + t.r; if (!tiles.has(k)) tiles.set(k, (await sharp(`data/raw/ortho-oeste/${kind}_${t.c}_${t.r}.png`).removeAlpha().raw().toBuffer({ resolveWithObject: true }))); return tiles.get(k); };
const px = async (kind, x, z) => { const lon = lonOf(x), lat = latOf(z), t = IDX.tiles.find((q) => lon >= q.minLon && lon < q.maxLon && lat <= q.maxLat && lat > q.minLat); if (!t) return null;
  const T = await tile(kind, t), u = Math.min(T.info.width - 1, Math.floor(((lon - t.minLon) / (t.maxLon - t.minLon)) * T.info.width)), v = Math.min(T.info.height - 1, Math.floor(((t.maxLat - lat) / (t.maxLat - t.minLat)) * T.info.height)), o = (v * T.info.width + u) * 3;
  return [T.data[o], T.data[o + 1], T.data[o + 2]]; };
{
  const M = 0.6, W = Math.round((OESTE.maxx - OESTE.minx) / M), Hh = Math.round((OESTE.maxz - OESTE.minz) / M), buf = Buffer.alloc(W * Hh * 3);
  for (let j = 0; j < Hh; j++) for (let i = 0; i < W; i++) { const c = await px('rgb', OESTE.minx + (i + 0.5) * M, OESTE.minz + (j + 0.5) * M); if (c) { const o = (j * W + i) * 3; buf[o] = c[0]; buf[o + 1] = c[1]; buf[o + 2] = c[2]; } }
  await sharp(buf, { raw: { width: W, height: Hh, channels: 3 } }).webp({ quality: 80 }).toFile('public/world/oeste.webp');
  log('photo', W, 'x', Hh);
}
const ndvi = async (x, z) => { const c = await px('irg', x, z); return c ? (c[0] - c[1]) / (c[0] + c[1] + 1) : 0; };   // irg: R = near infrared, G = red

// ---------------------------------------------------------------- mask (3 m)
const OW = JSON.parse(readFileSync('public/world/oeste-world.json', 'utf8')), TW = JSON.parse(readFileSync('public/world/world.json', 'utf8'));
{
  const M = 3, W = Math.round((OESTE.maxx - OESTE.minx) / M), Hh = Math.round((OESTE.maxz - OESTE.minz) / M), buf = Buffer.alloc(W * Hh * 3);
  for (let j = 0; j < Hh; j++) for (let i = 0; i < W; i++) { const v = await ndvi(OESTE.minx + (i + 0.5) * M, OESTE.minz + (j + 0.5) * M); buf[(j * W + i) * 3] = Math.round(255 * Math.min(1, Math.max(0, (v - 0.05) / 0.3))); }
  // roads (both worlds' drivable / tracks), as strokes
  const P = (x, z) => `${((x - OESTE.minx) / M).toFixed(1)},${((z - OESTE.minz) / M).toFixed(1)}`;
  let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${Hh}">`;
  for (const r of [...OW.roads, ...TW.roads]) { const track = r.c === 'track' || r.c === 'path'; if (!r.d && !track) continue;
    svg += `<polyline points="${Array.from({ length: r.p.length / 2 }, (_, k) => P(r.p[k * 2] / 10, r.p[k * 2 + 1] / 10)).join(' ')}" fill="none" stroke="rgb(0,0,${track ? 102 : 230})" stroke-width="${(r.w / M).toFixed(2)}" stroke-linecap="round"/>`; }
  svg += '</svg>';
  const roads = await sharp(Buffer.from(svg)).removeAlpha().raw().toBuffer();
  for (let k = 0; k < W * Hh; k++) buf[k * 3 + 2] = roads[k * 3 + 2];
  // G: cycle tracks: OSM's cycleways (Estrada da Mata's is tagged use_sidepath, the track beside it) and the red cycle
  // lane surface the photo shows within 8 m of a drivable road (Salgueiro Maia's has no OSM tag; Street View sweep)
  let cy = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${Hh}">`;
  // (only where the photo shows a paved track along it: OSM's Estrada da Mata has one each side, the north one traced
  //  off old Bing imagery; the 2023 photo and Street View show a dirt path there)
  const paved = async (r) => { let n = 0, ok = 0; const p = r.p.map((v) => v / 10);
    for (let i = 0; i + 3 < p.length; i += 2) { const L = Math.hypot(p[i + 2] - p[i], p[i + 3] - p[i + 1]); for (let t = 0; t < L; t += 3) { const x = p[i] + (p[i + 2] - p[i]) * t / L, z = p[i + 1] + (p[i + 3] - p[i + 1]) * t / L; if (x > OESTE.maxx || x < OESTE.minx || z < OESTE.minz || z > OESTE.maxz) continue; const c = await px('rgb', x, z); if (!c) continue; n++;
      const mx = Math.max(...c), mn = Math.min(...c), l = (mx + mn) / 510, sat = mx === mn ? 0 : (mx - mn) / 255 / (1 - Math.abs(2 * l - 1));
      if ((c[0] > c[1] + 30 && c[0] > c[2] + 30) || (sat < 0.15 && l < 0.55)) ok++; } }
    return n < 5 || ok / n >= 0.3; };
  // (not OSM's cycleways along the EN125: src/world/en125Lane.ts draws its lane as a clean 2 m ribbon; at this mask's
  //  3 m the OSM line came out as a wavy red smear into the forecourts, headless drive 8 Dec 2026)
  const EN = [...OW.roads, ...TW.roads].filter((r) => r.d && r.c === 'primary').map((r) => r.p.map((v) => v / 10));
  const alongEN = (r) => { const p = r.p.map((v) => v / 10); let n = 0, k = 0;
    for (let i = 0; i < p.length; i += 2) { k++; let b = 1e9; for (const e of EN) for (let j = 2; j < e.length; j += 2) { const ax = e[j - 2], az = e[j - 1], ex = e[j] - ax, ez = e[j + 1] - az, L2 = ex * ex + ez * ez || 1, t = Math.max(0, Math.min(1, ((p[i] - ax) * ex + (p[i + 1] - az) * ez) / L2)); b = Math.min(b, Math.hypot(p[i] - ax - ex * t, p[i + 1] - az - ez * t)); } if (b < 14) n++; }
    return k && n / k > 0.6; };
  const CYC = []; for (const r of [...OW.roads, ...TW.roads]) if (r.c === 'cycleway' && !alongEN(r) && (await paved(r))) CYC.push(r);
  log('cycleways painted', CYC.length, 'of', [...OW.roads, ...TW.roads].filter((r) => r.c === 'cycleway').length);
  for (const r of CYC) cy += `<polyline points="${Array.from({ length: r.p.length / 2 }, (_, k) => P(r.p[k * 2] / 10, r.p[k * 2 + 1] / 10)).join(' ')}" fill="none" stroke="rgb(0,255,0)" stroke-width="${(Math.max(1.8, r.w) / M).toFixed(2)}" stroke-linecap="round"/>`;
  let near = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${Hh}">`;
  // (photo detection only along the EN125, which OSM gives no cycle lane: red soil on the forest verges read as lane)
  for (const r of [...OW.roads, ...TW.roads]) if (r.d && r.c === 'primary') near += `<polyline points="${Array.from({ length: r.p.length / 2 }, (_, k) => P(r.p[k * 2] / 10, r.p[k * 2 + 1] / 10)).join(' ')}" fill="none" stroke="rgb(0,255,0)" stroke-width="${((r.w + 10) / M).toFixed(2)}"/>`;
  const cyc = await sharp(Buffer.from(cy + '</svg>')).removeAlpha().raw().toBuffer(), nr = await sharp(Buffer.from(near + '</svg>')).removeAlpha().raw().toBuffer();
  let red = 0;
  for (let j = 0; j < Hh; j++) for (let i = 0; i < W; i++) { const k = j * W + i; let g = cyc[k * 3 + 1];
    if (!g && nr[k * 3 + 1] > 128 && roads[k * 3 + 2] < 60) { const c = await px('rgb', OESTE.minx + (i + 0.5) * M, OESTE.minz + (j + 0.5) * M); if (c && c[0] > c[1] + 40 && c[0] > c[2] + 45 && c[0] > 110 && c[0] < 200 && c[1] < 120) { g = 200; red++; } }
    buf[k * 3 + 1] = g; }
  log('cycle lanes: OSM tracks + photo red pixels', red);
  await sharp(buf, { raw: { width: W, height: Hh, channels: 3 } }).png().toFile('public/world/oeste-mask.png');
  log('mask', W, 'x', Hh);
}

// ---------------------------------------------------------------- buildings: LiDAR heights, photo roofs
const pip = (x, z, p) => { let c = false; for (let i = 0, j = p.length / 2 - 1; i < p.length / 2; j = i++) { const xi = p[i * 2], zi = p[i * 2 + 1], xj = p[j * 2], zj = p[j * 2 + 1]; if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) c = !c; } return c; };
const edgeD = (x, z, p) => { let d = 1e9; for (let i = 0, n = p.length / 2; i < n; i++) { const j = (i + 1) % n, ax = p[i * 2], az = p[i * 2 + 1], dx = p[j * 2] - ax, dz = p[j * 2 + 1] - az, L2 = dx * dx + dz * dz || 1e-9; let t = ((x - ax) * dx + (z - az) * dz) / L2; t = Math.max(0, Math.min(1, t)); d = Math.min(d, Math.hypot(x - ax - t * dx, z - az - t * dz)); } return d; };
const pct = (a, q) => a[Math.min(a.length - 1, Math.max(0, Math.floor(q * (a.length - 1))))];
const hsl = (r, g, b) => { r /= 255; g /= 255; b /= 255; const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2; if (mx === mn) return [0, 0, l]; const d = mx - mn, s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn); const h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; return [h * 60, s, l]; };
const heights = {}, roofs = {}, bpolys = [];
for (const b of OW.buildings) {
  const p = b.p.map((v) => v / 10); bpolys.push(p);
  let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9; for (let i = 0; i < p.length; i += 2) { x0 = Math.min(x0, p[i]); x1 = Math.max(x1, p[i]); z0 = Math.min(z0, p[i + 1]); z1 = Math.max(z1, p[i + 1]); }
  const vals = []; let n = 0, tile = 0, metal = 0, sr = 0, sg = 0, sb = 0, sl = 0, sl2 = 0;
  for (let z = z0; z <= z1; z += 0.5) for (let x = x0; x <= x1; x += 0.5) {
    if (!pip(x, z, p) || edgeD(x, z, p) < 0.6) continue;
    const v = nd(x, z); if (!Number.isNaN(v)) vals.push(v);
    const c = await px('rgb', x, z); if (!c || (c[1] > c[0] + 4 && c[1] > c[2] + 4)) continue;   // (a tree over the roof: green on the photo, not the infrared: terracotta reads green in the infrared and every tile pixel was dropped, so tiled roofs came out flat)
    const [h, s, l] = hsl(c[0], c[1], c[2]); n++; sr += c[0]; sg += c[1]; sb += c[2]; sl += l; sl2 += l * l;
    if ((h < 42 || h > 340) && s > 0.2 && l > 0.15 && l < 0.8) tile++; else if (!(s < 0.14 && l > 0.62) && s < 0.12) metal++;
  }
  if (n >= 6) { const m = sl / n, sd = Math.sqrt(Math.max(0, sl2 / n - m * m)), hex = (v) => Math.round(v / n).toString(16).padStart(2, '0');
    roofs[b.id] = { c: `#${hex(sr)}${hex(sg)}${hex(sb)}`, k: tile / n > 0.33 ? 'tile' : metal / n > 0.55 && b.t !== 'house' ? 'metal' : 'flat', t: +(tile / n).toFixed(2), u: +Math.min(1, sd * 4).toFixed(2) }; }
  if (vals.length >= 8) {
    vals.sort((a, c) => a - c);
    const roofVals = vals.filter((v) => v > 2); const use = roofVals.length >= Math.max(8, vals.length * 0.25) ? roofVals : vals;
    const k = roofs[b.id]?.k ?? 'flat', h = k === 'tile' ? pct(use, 0.18) : pct(use, 0.55) - 0.2;
    if (h > 2) heights[b.id] = [+h.toFixed(1), +Math.max(h, pct(use, 0.96)).toFixed(1)];
  }
}
writeFileSync('public/world/oeste-heights.json', JSON.stringify(heights));
writeFileSync('public/world/oeste-roofs.json', JSON.stringify(roofs));
log('buildings', OW.buildings.length, 'heights', Object.keys(heights).length, 'roofs', Object.keys(roofs).length);

// ---------------------------------------------------------------- trees: LiDAR crowns (local highs 3 m+) that the infrared calls green
const G = 1, gw = Math.round((OESTE.maxx - OESTE.minx) / G), gh = Math.round((OESTE.maxz - OESTE.minz) / G), C = new Float32Array(gw * gh);
for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) { const v = nd(OESTE.minx + i + 0.5, OESTE.minz + j + 0.5); C[j * gw + i] = Number.isNaN(v) ? 0 : v; }
const inB = (x, z) => bpolys.some((p) => pip(x, z, p));
const trees = [];
for (let j = 3; j < gh - 3; j++) for (let i = 3; i < gw - 3; i++) {
  const h = C[j * gw + i]; if (h < 3 || h > 30) continue;
  let top = true; for (let b = -2; b <= 2 && top; b++) for (let a = -2; a <= 2; a++) if ((a || b) && C[(j + b) * gw + i + a] > h) { top = false; break; }
  if (!top) continue;
  const x = OESTE.minx + i + 0.5, z = OESTE.minz + j + 0.5;
  // a crown is rough on top, a roof smooth (terracotta tiles read a little green in the infrared: houses became trees)
  let m = 0, m2 = 0; for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) { const v = C[(j + b) * gw + i + a]; m += v; m2 += v * v; }
  m /= 25; const sd = Math.sqrt(Math.max(0, m2 / 25 - m * m)), lap = Math.abs(4 * h - C[j * gw + i - 1] - C[j * gw + i + 1] - C[(j - 1) * gw + i] - C[(j + 1) * gw + i]) / 4;
  if (sd < 0.35 && lap < 0.25) continue;
  if ((await ndvi(x, z)) < 0.18 || inB(x, z)) continue;
  // and its colour: a canopy is green-to-dark on the photo; clearly redder than green is a tiled roof
  { let r = 0, g = 0; for (const [ox, oz] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) { const c = await px('rgb', x + ox, z + oz); if (c) { r += c[0]; g += c[1]; } } if (r > g * 1.12 + 25) continue; }
  // crown radius: where the canopy falls under 55% of the top, 8 directions, median
  const rs = []; for (let k = 0; k < 8; k++) { const ux = Math.cos((k * Math.PI) / 4), uz = Math.sin((k * Math.PI) / 4); let r = 1; for (; r < 9; r++) { const ii = Math.round(i + ux * r), jj = Math.round(j + uz * r); if (ii < 0 || jj < 0 || ii >= gw || jj >= gh || C[jj * gw + ii] < h * 0.55) break; } rs.push(r); }
  rs.sort((a, c) => a - c); const r = Math.max(1.2, rs[4]);
  if (trees.some((t) => Math.hypot(t[0] - x, t[1] - z) < Math.max(2, r * 0.8))) continue;
  trees.push([x, z, r, h]);
}
// trees.json format: [x dm, z dm, crown radius dm, in pine forest 0|1, height dm]; the Mata = south of the EN125 strip
writeFileSync('public/world/oeste-trees.json', JSON.stringify({ note: 'tools/bake-oeste.mjs: DGT LiDAR 2024 crowns + OrtoSat 2023 infrared', trees: trees.map(([x, z, r, h]) => [Math.round(x * 10), Math.round(z * 10), Math.round(r * 10), z > 760 ? 1 : 0, Math.round(h * 10)]) }));
log('trees', trees.length);
