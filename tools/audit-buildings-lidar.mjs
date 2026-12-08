// Buildings against the DGT LiDAR 2024, for any world file (8 Dec 2026, Diogo: "buildings that don't make sense" in the
// new areas, Castro Marim): in a box,
//  - phantom: a footprint where under 10% of its 1 m cells stand 2 m+ over the bare earth (15 m2+);
//  - missing: blocks (40 m2+) of cells 2.4 m+ up that no footprint (1 m margin) covers, flat-ish (mean step < 0.9 m)
//    and not green on the photo (trees).
// Usage: node tools/audit-buildings-lidar.mjs <world.json> <lidar dir> <ortho dir> '<{"minx":..,"minz":..,"maxx":..,"maxz":..}>' <out>
// Writes data/audit/<out>-buildings.json and data/audit/<out>-buildings.jpg (photo + footprints yellow, phantoms red,
// missing blocks magenta). Look at every case on the photo / Street View before changing anything.
import { readFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs';
import { fromFile } from 'geotiff';
import proj4 from 'proj4';
import sharp from 'sharp';
const [WF, LD, OD, BOXS, OUT] = process.argv.slice(2), BOX = JSON.parse(BOXS);
const O = { lat: 37.19463, lon: -7.41563 }, phi = (O.lat * Math.PI) / 180;
const M_LAT = 111132.92 - 559.82 * Math.cos(2 * phi) + 1.175 * Math.cos(4 * phi), M_LON = 111412.84 * Math.cos(phi) - 93.5 * Math.cos(3 * phi);
const lonOf = (x) => O.lon + x / M_LON, latOf = (z) => O.lat - z / M_LAT;
proj4.defs('EPSG:3763', '+proj=tmerc +lat_0=39.66825833333333 +lon_0=-8.133108333333334 +k=1 +x_0=0 +y_0=0 +ellps=GRS80 +towgs84=0,0,0,0,0,0,0 +units=m +no_defs');
const toTM = proj4('EPSG:4326', 'EPSG:3763');
const raw = { MDS: new Map(), MDT: new Map() };
for (const f of readdirSync(LD).filter((f) => f.endsWith('.tiff'))) { const img = await (await fromFile(`${LD}/${f}`)).getImage(), [x0, y0] = img.getBoundingBox(); raw[f.startsWith('MDS') ? 'MDS' : 'MDT'].set(`${x0},${y0}`, { x0, y0, w: img.getWidth(), h: img.getHeight(), data: Float32Array.from(await img.readRasters({ interleave: true })) }); }
const at = (kind, x, z) => { const [E, N] = toTM.forward([lonOf(x), latOf(z)]); const t = raw[kind].get(`${Math.floor(E / 1000) * 1000},${Math.floor(N / 1000) * 1000}`); if (!t) return NaN; const c = Math.floor((E - t.x0) / 0.5), r = Math.floor((t.y0 + 1000 - N) / 0.5); if (c < 0 || r < 0 || c >= t.w || r >= t.h) return NaN; const v = t.data[r * t.w + c]; return v < -100 ? NaN : v; };
const nd = (x, z) => at('MDS', x, z) - at('MDT', x, z);
const IDX = JSON.parse(readFileSync(`${OD}/index.json`, 'utf8')), tiles = new Map();
const rgb = async (x, z) => { const lon = lonOf(x), lat = latOf(z), t = IDX.tiles.find((q) => lon >= q.minLon && lon < q.maxLon && lat <= q.maxLat && lat > q.minLat); if (!t) return null; const k = t.c + ',' + t.r;
  if (!tiles.has(k)) { const f = [`${OD}/rgb_${t.c}_${t.r}.png`, `${OD}/pnoa_${t.c}_${t.r}.jpg`].filter(existsSync); tiles.set(k, await Promise.all(f.map((p) => sharp(p).removeAlpha().raw().toBuffer({ resolveWithObject: true })))); }
  for (const T of tiles.get(k)) { const u = Math.min(T.info.width - 1, Math.floor(((lon - t.minLon) / (t.maxLon - t.minLon)) * T.info.width)), v = Math.min(T.info.height - 1, Math.floor(((t.maxLat - lat) / (t.maxLat - t.minLat)) * T.info.height)), o = (v * T.info.width + u) * 3; const c = [T.data[o], T.data[o + 1], T.data[o + 2]]; if (!(c[0] > 248 && c[1] > 248 && c[2] > 248)) return c; }
  return null; };
const W = JSON.parse(readFileSync(WF, 'utf8'));
const pip = (x, z, p) => { let c = false; for (let i = 0, j = p.length / 2 - 1; i < p.length / 2; j = i++) { const xi = p[i * 2], zi = p[i * 2 + 1], xj = p[j * 2], zj = p[j * 2 + 1]; if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) c = !c; } return c; };
const inBox = (x, z) => x > BOX.minx && x < BOX.maxx && z > BOX.minz && z < BOX.maxz;
const B = W.buildings.map((b) => ({ id: b.id, t: b.t, p: b.p.map((v) => v / 10) })).filter((b) => inBox(b.p[0], b.p[1]));
const GW = BOX.maxx - BOX.minx, GH = BOX.maxz - BOX.minz, cover = new Uint8Array(GW * GH), phantom = [];
for (const b of B) { let a = 1e9, c = 1e9, d = -1e9, e = -1e9; for (let i = 0; i < b.p.length; i += 2) { a = Math.min(a, b.p[i]); d = Math.max(d, b.p[i]); c = Math.min(c, b.p[i + 1]); e = Math.max(e, b.p[i + 1]); }
  let n = 0, hi = 0;
  for (let z = Math.floor(c) - 1; z <= e + 1; z++) for (let x = Math.floor(a) - 1; x <= d + 1; x++) { const i = x - BOX.minx, j = z - BOX.minz; if (i < 0 || j < 0 || i >= GW || j >= GH) continue;
    if ([[0.5, 0.5], [-0.5, 0.5], [1.5, 0.5], [0.5, -0.5], [0.5, 1.5]].some(([ox, oz]) => pip(x + ox, z + oz, b.p))) cover[j * GW + i] = 1;
    if (pip(x + 0.5, z + 0.5, b.p)) { const v = nd(x + 0.5, z + 0.5); if (!Number.isNaN(v)) { n++; if (v > 2) hi++; } } }
  if (n >= 15 && hi / n < 0.1) phantom.push({ id: b.id, t: b.t, x: +((a + d) / 2).toFixed(1), z: +((c + e) / 2).toFixed(1), area: n, hi: +(hi / n).toFixed(2) }); }
const hot = new Set();
for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) { if (cover[j * GW + i]) continue; const v = nd(BOX.minx + i + 0.5, BOX.minz + j + 0.5); if (v > 2.4 && v < 30) hot.add(j * GW + i); }
const seen = new Set(), missing = [];
for (const k of hot) { if (seen.has(k)) continue; const q = [k], cells = []; seen.add(k);
  while (q.length) { const c = q.pop(); cells.push(c); const i = c % GW, j = (c - i) / GW; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const n = (j + b) * GW + i + a; if (hot.has(n) && !seen.has(n)) { seen.add(n); q.push(n); } } }
  if (cells.length < 40) continue;
  let rough = 0, nr = 0, green = 0, ng = 0, sx = 0, sz = 0;
  for (const c of cells) { const i = c % GW, j = (c - i) / GW; sx += i; sz += j; if (hot.has(c + 1)) { rough += Math.abs(nd(BOX.minx + i + 0.5, BOX.minz + j + 0.5) - nd(BOX.minx + i + 1.5, BOX.minz + j + 0.5)); nr++; } }
  for (let n = 0; n < cells.length; n += 3) { const c = cells[n], i = c % GW, j = (c - i) / GW, q2 = await rgb(BOX.minx + i + 0.5, BOX.minz + j + 0.5); if (!q2) continue; ng++; if (q2[1] > q2[0] + 4 && q2[1] > q2[2] + 4) green++; }
  if (rough / (nr || 1) < 0.9 && green / (ng || 1) < 0.3) missing.push({ x: +(BOX.minx + sx / cells.length + 0.5).toFixed(1), z: +(BOX.minz + sz / cells.length + 0.5).toFixed(1), area: cells.length, cells });
}
writeFileSync(`data/audit/${OUT}-buildings.json`, JSON.stringify({ phantom, missing: missing.map(({ cells, ...m }) => m) }, null, 1));
console.log(`${B.length} buildings in the box: ${phantom.length} phantom, ${missing.length} missing blocks (${missing.reduce((a, m) => a + m.area, 0)} m2)`);
// overview sheet: the box at 0.6 px/m
const S = 0.6, Wd = Math.round(GW * S), Hd = Math.round(GH * S), buf = Buffer.alloc(Wd * Hd * 3);
for (let j = 0; j < Hd; j++) for (let i = 0; i < Wd; i++) { const c = (await rgb(BOX.minx + (i + 0.5) / S, BOX.minz + (j + 0.5) / S)) ?? [0, 0, 0], o = (j * Wd + i) * 3; buf[o] = c[0]; buf[o + 1] = c[1]; buf[o + 2] = c[2]; }
const P = (x, z) => `${((x - BOX.minx) * S).toFixed(1)},${((z - BOX.minz) * S).toFixed(1)}`;
let svg = `<svg width="${Wd}" height="${Hd}" xmlns="http://www.w3.org/2000/svg">`;
const ph = new Set(phantom.map((q) => q.id));
for (const b of B) svg += `<polygon points="${Array.from({ length: b.p.length / 2 }, (_, k) => P(b.p[k * 2], b.p[k * 2 + 1])).join(' ')}" fill="none" stroke="${ph.has(b.id) ? '#f22' : '#ff0'}" stroke-width="${ph.has(b.id) ? 2 : 0.8}"/>`;
for (const m of missing) for (const c of m.cells) { const i = c % GW, j = (c - i) / GW; svg += `<rect x="${(i * S).toFixed(1)}" y="${(j * S).toFixed(1)}" width="${S}" height="${S}" fill="#f0f"/>`; }
for (let x = Math.ceil(BOX.minx / 200) * 200; x < BOX.maxx; x += 200) svg += `<text x="${(x - BOX.minx) * S + 2}" y="12" font-size="11" fill="#fff">${x}</text>`;
for (let z = Math.ceil(BOX.minz / 200) * 200; z < BOX.maxz; z += 200) svg += `<text x="2" y="${(z - BOX.minz) * S}" font-size="11" fill="#fff">${z}</text>`;
await sharp(buf, { raw: { width: Wd, height: Hd, channels: 3 } }).composite([{ input: Buffer.from(svg + '</svg>') }]).jpeg({ quality: 76 }).toFile(`data/audit/${OUT}-buildings.jpg`);
