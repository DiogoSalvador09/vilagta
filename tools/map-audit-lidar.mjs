// Map audit, buildings that don't make sense (8 Dec 2026, Diogo, roadmap 11): the game's buildings (data/audit/dump.json,
// tools/map-audit-dump.mjs) against the 2024 DGT LiDAR (surface - bare earth, data/raw/lidar):
//   phantom = a game building where the LiDAR sees no building (under 25% of its footprint stands 2 m+ up);
//   missing = a LiDAR block 3 m+ up, 40 m2+, that no game building, landmark or tree crown covers.
// Writes data/audit/report-lidar.json; look at each on the photo / Street View before changing anything.
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { fromFile } from 'geotiff';
import proj4 from 'proj4';
import { rgb } from './lib-ortho.mjs';
proj4.defs('EPSG:3763', '+proj=tmerc +lat_0=39.66825833333333 +lon_0=-8.133108333333334 +k=1 +x_0=0 +y_0=0 +ellps=GRS80 +towgs84=0,0,0,0,0,0,0 +units=m +no_defs');
const toTM = proj4('EPSG:4326', 'EPSG:3763');
const W = JSON.parse(readFileSync('public/world/world.json', 'utf8')), D = JSON.parse(readFileSync('data/audit/dump.json', 'utf8'));
const O = W.origin, phi = (O.lat * Math.PI) / 180;
const M_LAT = 111132.92 - 559.82 * Math.cos(2 * phi) + 1.175 * Math.cos(4 * phi), M_LON = 111412.84 * Math.cos(phi) - 93.5 * Math.cos(3 * phi);
const raw = { MDS: new Map(), MDT: new Map() };
for (const f of readdirSync('data/raw/lidar').filter((f) => f.endsWith('.tiff'))) {
  const img = await (await fromFile(`data/raw/lidar/${f}`)).getImage(); const [x0, y0] = img.getBoundingBox();
  raw[f.startsWith('MDS') ? 'MDS' : 'MDT'].set(`${x0},${y0}`, { x0, y0, w: img.getWidth(), h: img.getHeight(), data: await img.readRasters({ interleave: true }) });
}
const tiles = [];
for (const [k, t] of raw.MDT) { const s = raw.MDS.get(k); if (!s) continue; const nd = new Float32Array(t.w * t.h); for (let i = 0; i < nd.length; i++) { const a = s.data[i], b = t.data[i]; nd[i] = a > -100 && b > -100 ? a - b : NaN; } tiles.push({ ...t, nd, data: null }); }
const ndAt = (x, z) => { const [E, N] = toTM.forward([O.lon + x / M_LON, O.lat - z / M_LAT]); for (const t of tiles) { const c = Math.floor((E - t.x0) / 0.5), r = Math.floor((t.y0 + t.h * 0.5 - N) / 0.5); if (c >= 0 && r >= 0 && c < t.w && r < t.h) return t.nd[r * t.w + c]; } return NaN; };
const pip = (x, z, p) => { let c = false; for (let i = 0, j = p.length / 2 - 1; i < p.length / 2; j = i++) { const xi = p[i * 2], zi = p[i * 2 + 1], xj = p[j * 2], zj = p[j * 2 + 1]; if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) c = !c; } return c; };
const [px0, pz0, px1, pz1] = W.play;
// 1. phantoms
const phantom = [], cover = new Map(), ck = (x, z) => `${Math.round(x)},${Math.round(z)}`;
for (const b of D.buildings) {
  const p = b.p; let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9; for (let i = 0; i < p.length; i += 2) { x0 = Math.min(x0, p[i]); x1 = Math.max(x1, p[i]); z0 = Math.min(z0, p[i + 1]); z1 = Math.max(z1, p[i + 1]); }
  let n = 0, hi = 0, nan = 0;
  for (let x = Math.floor(x0); x <= x1; x++) for (let z = Math.floor(z0); z <= z1; z++) { const cx = x + 0.5, cz = z + 0.5; if (!pip(cx, cz, p)) continue; cover.set(ck(cx, cz), 1); const v = ndAt(cx, cz); if (Number.isNaN(v)) { nan++; continue; } n++; if (v > 2) hi++; }
  if (n >= 15 && hi / n < 0.25 && x0 > px0 && x1 < px1 && z0 > pz0 && z1 < pz1) phantom.push({ id: b.id, t: b.t, n: b.n, area: n, hi: +(hi / n).toFixed(2), x: +((x0 + x1) / 2).toFixed(1), z: +((z0 + z1) / 2).toFixed(1), h: b.h });
}
console.log('phantoms', phantom.length);
// 2. missing: 1 m cells 3 m+ up, not a building, not a landmark wall, not a tree crown
const T = JSON.parse(readFileSync('public/world/trees.json', 'utf8')).trees, TG = new Map();
for (const t of T) { const x = t[0] / 10, z = t[1] / 10, r = t[2] / 10 + 1; for (let gx = Math.floor((x - r) / 10); gx <= Math.floor((x + r) / 10); gx++) for (let gz = Math.floor((z - r) / 10); gz <= Math.floor((z + r) / 10); gz++) { const k = gx + ',' + gz; (TG.get(k) ?? TG.set(k, []).get(k)).push([x, z, r]); } }
const inTree = (x, z) => (TG.get(Math.floor(x / 10) + ',' + Math.floor(z / 10)) ?? []).some(([a, b, r]) => Math.hypot(a - x, b - z) < r);
const tall = D.tall, near = (x, z) => { for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) { const k = `${Math.round(x) + dx},${Math.round(z) + dz}`; if (cover.has(k) || tall[k]) return true; } return false; };
const hot = new Set();
for (let x = px0; x < px1; x++) for (let z = pz0; z < pz1; z++) { const cx = x + 0.5, cz = z + 0.5, v = ndAt(cx, cz); if (!(v > 3)) continue; if (near(cx, cz) || inTree(cx, cz)) continue; hot.add(`${x},${z}`); }
const seen = new Set(), missing = [], cellsOf = [];
for (const k of hot) { if (seen.has(k)) continue; const q = [k], cells = []; seen.add(k);
  while (q.length) { const c = q.pop(); cells.push(c); const [x, z] = c.split(',').map(Number); for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const n = `${x + dx},${z + dz}`; if (hot.has(n) && !seen.has(n)) { seen.add(n); q.push(n); } } }
  if (cells.length < 40) continue;
  // a roof is flat-ish (neighbouring cells within ~0.6 m) and not green on the photo; tree crowns are rough and green
  let rough = 0, nr = 0; for (const c of cells) { const [x, z] = c.split(',').map(Number), v = ndAt(x + 0.5, z + 0.5), w = ndAt(x + 1.5, z + 0.5); if (!Number.isNaN(w) && hot.has(`${x + 1},${z}`)) { rough += Math.abs(v - w); nr++; } }
  let green = 0, ng = 0; for (let i = 0; i < cells.length; i += 3) { const [x, z] = cells[i].split(',').map(Number), c = await rgb(x + 0.5, z + 0.5); if (!c) continue; ng++; if (c[1] > c[0] + 4 && c[1] > c[2] + 4) green++; }
  cellsOf.push(cells);
  let sx = 0, sz = 0, mh = 0; for (const c of cells) { const [x, z] = c.split(',').map(Number); sx += x; sz += z; mh = Math.max(mh, ndAt(x + 0.5, z + 0.5)); }
  missing.push({ x: +(sx / cells.length + 0.5).toFixed(1), z: +(sz / cells.length + 0.5).toFixed(1), area: cells.length, maxH: +mh.toFixed(1), rough: +(rough / (nr || 1)).toFixed(2), green: +(green / (ng || 1)).toFixed(2), k: cellsOf.length - 1 });
}
missing.sort((a, b) => b.area - a.area);
console.log('missing blocks', missing.length);
writeFileSync('data/audit/report-lidar.json', JSON.stringify({ phantom, missing }, null, 1));
writeFileSync('data/audit/missing-cells.json', JSON.stringify(missing.map((m) => cellsOf[m.k])));
