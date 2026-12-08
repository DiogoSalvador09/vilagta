// The west strip's buildings OSM doesn't have (8 Dec 2026, Diogo: "all the buildings exactly the same"), as in the town
// (tools/bake-lidar-buildings.mjs): 1 m cells the DGT LiDAR 2024 puts 3 m+ over the bare earth that no OSM building
// covers (1 m margin), no tree crown (oeste-trees.json) holds, flat-ish and not green on the 2023 photo, east of the
// Monte Gordo cut (oeste-cut.mjs) and west of the town's grid; blocks of 30 m2+ as rectangles along the neighbouring
// buildings' grid, never on a road or its pavement, measured like bake-lidar.mjs, roofs as bake-extra-buildings.mjs.
// Writes public/world/oeste-extra.json (extra-buildings.json's format; ids from -3000 down; world/oeste.ts adds them)
// and data/audit/oeste-missing.json (the blocks, for the review sheet). EXCLUDED: blocks looked at and left out.
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { fromFile } from 'geotiff';
import proj4 from 'proj4';
import sharp from 'sharp';
import { OESTE, lonOf, latOf } from './oeste-box.mjs';
const EXCLUDED = JSON.parse(process.env.OESTE_EXCLUDED ?? '[]');   // [[x, z], ...] block middles looked at and left out
const CUT = [[-3133, -2000], [-3133, 829], [-2540, 1710], [-2540, 4000]];
const limit = (z) => { for (let i = 0; i + 1 < CUT.length; i++) { const [x0, z0] = CUT[i], [x1, z1] = CUT[i + 1]; if (z >= z0 && z <= z1) return x0 + ((x1 - x0) * (z - z0)) / (z1 - z0); } return CUT[0][0]; };
proj4.defs('EPSG:3763', '+proj=tmerc +lat_0=39.66825833333333 +lon_0=-8.133108333333334 +k=1 +x_0=0 +y_0=0 +ellps=GRS80 +towgs84=0,0,0,0,0,0,0 +units=m +no_defs');
const toTM = proj4('EPSG:4326', 'EPSG:3763');
const raw = { MDS: new Map(), MDT: new Map() };
for (const dir of ['data/raw/lidar-oeste', 'data/raw/lidar']) for (const f of readdirSync(dir).filter((f) => f.endsWith('.tiff'))) {
  const kind = f.startsWith('MDS') ? 'MDS' : 'MDT', img = await (await fromFile(`${dir}/${f}`)).getImage(), [x0, y0] = img.getBoundingBox(), k = `${x0},${y0}`;
  if (!raw[kind].has(k)) raw[kind].set(k, { x0, y0, w: img.getWidth(), h: img.getHeight(), data: Float32Array.from(await img.readRasters({ interleave: true })) });
}
const at = (kind, x, z) => { const [E, N] = toTM.forward([lonOf(x), latOf(z)]); const t = raw[kind].get(`${Math.floor(E / 1000) * 1000},${Math.floor(N / 1000) * 1000}`); if (!t) return NaN; const c = Math.floor((E - t.x0) / 0.5), r = Math.floor((t.y0 + 1000 - N) / 0.5); if (c < 0 || r < 0 || c >= t.w || r >= t.h) return NaN; const v = t.data[r * t.w + c]; return v < -100 ? NaN : v; };
const nd = (x, z) => at('MDS', x, z) - at('MDT', x, z);
const IDX = JSON.parse(readFileSync('data/raw/ortho-oeste/index.json', 'utf8')), tiles = new Map();
const px = async (kind, x, z) => { const lon = lonOf(x), lat = latOf(z), t = IDX.tiles.find((q) => lon >= q.minLon && lon < q.maxLon && lat <= q.maxLat && lat > q.minLat); if (!t) return null; const k = kind + t.c + ',' + t.r;
  if (!tiles.has(k)) tiles.set(k, await sharp(`data/raw/ortho-oeste/${kind}_${t.c}_${t.r}.png`).removeAlpha().raw().toBuffer({ resolveWithObject: true })); const T = tiles.get(k);
  const u = Math.min(T.info.width - 1, Math.floor(((lon - t.minLon) / (t.maxLon - t.minLon)) * T.info.width)), v = Math.min(T.info.height - 1, Math.floor(((t.maxLat - lat) / (t.maxLat - t.minLat)) * T.info.height)), o = (v * T.info.width + u) * 3; return [T.data[o], T.data[o + 1], T.data[o + 2]]; };
const ndvi = async (x, z) => { const c = await px('irg', x, z); return c ? (c[0] - c[1]) / (c[0] + c[1] + 1) : 0; };
const OW = JSON.parse(readFileSync('public/world/oeste-world.json', 'utf8')), TW = JSON.parse(readFileSync('public/world/world.json', 'utf8'));
// (a crown's radius walks onto a roof as tall as the tree beside it: capped, so a tree doesn't hide the house)
const TREES = JSON.parse(readFileSync('public/world/oeste-trees.json', 'utf8')).trees.map((t) => [t[0] / 10, t[1] / 10, Math.min(3, t[2] / 10 + 0.5)]);
const polys = [...OW.buildings, ...TW.buildings].map((b) => b.p.map((v) => v / 10));
const pip = (x, z, p) => { let c = false; for (let i = 0, j = p.length / 2 - 1; i < p.length / 2; j = i++) { const xi = p[i * 2], zi = p[i * 2 + 1], xj = p[j * 2], zj = p[j * 2 + 1]; if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) c = !c; } return c; };
// cover grid (1 m): buildings + 1 m, tree crowns
const X0 = OESTE.minx, Z0 = OESTE.minz, GW = OESTE.maxx - OESTE.minx, GH = OESTE.maxz - OESTE.minz, cover = new Uint8Array(GW * GH);
for (const p of polys) { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (let i = 0; i < p.length; i += 2) { a = Math.min(a, p[i]); c = Math.max(c, p[i]); b = Math.min(b, p[i + 1]); d = Math.max(d, p[i + 1]); }
  if (c < X0 || a > X0 + GW || d < Z0 || b > Z0 + GH) continue;
  for (let z = Math.floor(b) - 1; z <= d + 1; z++) for (let x = Math.floor(a) - 1; x <= c + 1; x++) { const i = x - X0, j = z - Z0; if (i < 0 || j < 0 || i >= GW || j >= GH) continue; if ([[0.5, 0.5], [-0.5, 0.5], [1.5, 0.5], [0.5, -0.5], [0.5, 1.5]].some(([ox, oz]) => pip(x + ox, z + oz, p))) cover[j * GW + i] = 1; } }
for (const [x, z, r] of TREES) for (let j = Math.floor(z - r - Z0); j <= z + r - Z0; j++) for (let i = Math.floor(x - r - X0); i <= x + r - X0; i++) if (i >= 0 && j >= 0 && i < GW && j < GH && Math.hypot(i + X0 + 0.5 - x, j + Z0 + 0.5 - z) < r) cover[j * GW + i] = 2;
// the lorry park west of the EN125's roundabout at (-1936, 505): its parked trailers read as roofs (photo, 8 Dec)
const YARDS = [[-2400, 620, -2300, 760]];
const inYard = (x, z) => YARDS.some(([a, b, c, d]) => x > a && x < c && z > b && z < d);
const hot = new Set();
for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) { const x = X0 + i + 0.5, z = Z0 + j + 0.5; if (x > -1831 || x < limit(z) || cover[j * GW + i]) continue; const v = nd(x, z); if (v > 2.4 && v < 30 && !inYard(x, z)) hot.add(j * GW + i); }
if (process.env.DEBUG_AT) { const [dx, dz] = JSON.parse(process.env.DEBUG_AT), i = Math.floor(dx) - X0, j = Math.floor(dz) - Z0; console.log('debug', dx, dz, 'cover', cover[j * GW + i], 'hot', hot.has(j * GW + i), 'nd', nd(dx, dz).toFixed(2), 'limit', limit(dz).toFixed(0)); }
// blocks
const seen = new Set(), blocks = [];
for (const k of hot) { if (seen.has(k)) continue; const q = [k], cells = []; seen.add(k);
  while (q.length) { const c = q.pop(); cells.push(c); const i = c % GW, j = (c - i) / GW; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const n = (j + b) * GW + i + a; if (hot.has(n) && !seen.has(n)) { seen.add(n); q.push(n); } } }
  if (cells.length < 30) continue;
  let rough = 0, nr = 0, green = 0, ng = 0, sx = 0, sz = 0;
  for (const c of cells) { const i = c % GW, j = (c - i) / GW; sx += i; sz += j; if (hot.has(c + 1)) { rough += Math.abs(nd(X0 + i + 0.5, Z0 + j + 0.5) - nd(X0 + i + 1.5, Z0 + j + 0.5)); nr++; } }
  for (let n = 0; n < cells.length; n += 3) { const c = cells[n], i = c % GW, j = (c - i) / GW, q = await px('rgb', X0 + i + 0.5, Z0 + j + 0.5); if (!q) continue; ng++; if (q[1] > q[0] + 4 && q[1] > q[2] + 4) green++; }   // photo colour, not infrared: terracotta reads green in the infrared
  const b = { x: +(X0 + sx / cells.length + 0.5).toFixed(1), z: +(Z0 + sz / cells.length + 0.5).toFixed(1), area: cells.length, rough: +(rough / (nr || 1)).toFixed(2), green: +(green / (ng || 1)).toFixed(2), cells };
  if (process.env.DEBUG_AT) { const [dx, dz] = JSON.parse(process.env.DEBUG_AT); if (Math.hypot(b.x - dx, b.z - dz) < 15) console.log('debug block', b.x, b.z, b.area, 'rough', b.rough, 'green', b.green); }
  if (b.rough < 0.9 && b.green < 0.3 && !EXCLUDED.some(([x, z]) => Math.hypot(x - b.x, z - b.z) < 2)) blocks.push(b);
}
blocks.sort((a, b) => b.area - a.area);
writeFileSync('data/audit/oeste-missing.json', JSON.stringify(blocks.map(({ cells, ...r }) => r)));
// rectangles along the neighbours' grid, off roads (+ pavement) and other buildings
// (the town's streets have pavements: +1.2 m; the strip's rural roads run along walls and verges: +0.5 m)
const ROADS = [...OW.roads.map((r) => ({ ...r, m: 0.5 })), ...TW.roads.map((r) => ({ ...r, m: 1.2 }))].filter((r) => r.d && r.p.length >= 4).map((r) => ({ w: r.w, m: r.m, p: r.p.map((v) => v / 10) }));
const dSeg = (x, z, ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz || 1e-9; let t = ((x - ax) * dx + (z - az) * dz) / L2; t = Math.max(0, Math.min(1, t)); return Math.hypot(x - ax - t * dx, z - az - t * dz); };
const inRoad = (x, z) => ROADS.some((r) => { for (let i = 0; i + 3 < r.p.length; i += 2) if (dSeg(x, z, r.p[i], r.p[i + 1], r.p[i + 2], r.p[i + 3]) < r.w / 2 + r.m) return true; return false; });
const pct = (a, q) => a[Math.min(a.length - 1, Math.max(0, Math.floor(q * (a.length - 1))))];
const hsl = (r, g, b) => { r /= 255; g /= 255; b /= 255; const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2; if (mx === mn) return [0, 0, l]; const d = mx - mn, s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn); const h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; return [h * 60, s, l]; };
const out = []; let id = -3000;
for (const B of blocks) {
  // direction: the neighbouring buildings' walls within 40 m (length-weighted, mod 90), else the min-area rectangle
  let s4x = 0, s4z = 0;
  for (const p of polys) { if (Math.abs(p[0] - B.x) > 60 || Math.abs(p[1] - B.z) > 60) continue; for (let i = 0, n = p.length / 2; i < n; i++) { const j = (i + 1) % n, dx = p[j * 2] - p[i * 2], dz = p[j * 2 + 1] - p[i * 2 + 1], L = Math.hypot(dx, dz); if (L < 1.5) continue; const a4 = 4 * Math.atan2(dz, dx); s4x += L * Math.cos(a4); s4z += L * Math.sin(a4); } }
  const pts = B.cells.map((c) => { const i = c % GW, j = (c - i) / GW; return [X0 + i + 0.5, Z0 + j + 0.5]; });
  const fixed = Math.hypot(s4x, s4z) > 20 ? ((Math.atan2(s4z, s4x) / 4) * 180 / Math.PI + 180) % 90 : null;
  let best = null;
  for (let d = 0; d < 90; d++) { if (fixed !== null && d !== Math.round(fixed) % 90) continue; const a = d * Math.PI / 180, c = Math.cos(a), s = Math.sin(a); let u0 = 1e9, u1 = -1e9, v0 = 1e9, v1 = -1e9; for (const [x, z] of pts) { const u = x * c + z * s, v = -x * s + z * c; u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v); } const A = (u1 - u0) * (v1 - v0); if (!best || A < best.A) best = { A, c, s, u0, v0, u1, v1 }; }
  const { c, s } = best, U0 = Math.floor(best.u0 - 0.5), V0 = Math.floor(best.v0 - 0.5), NU = Math.ceil(best.u1 + 0.5) - U0 + 1, NV = Math.ceil(best.v1 + 0.5) - V0 + 1;
  const cs = new Set(B.cells), occ = new Uint8Array(NU * NV), W2 = (u, v) => [u * c - v * s, u * s + v * c];
  for (let j = 0; j < NV; j++) for (let i = 0; i < NU; i++) { const [x, z] = W2(U0 + i + 0.5, V0 + j + 0.5), gi = Math.floor(x) - X0, gj = Math.floor(z) - Z0; if (cs.has(gj * GW + gi) && !inRoad(x, z) && !polys.some((p) => Math.abs(p[0] - x) < 80 && Math.abs(p[1] - z) < 80 && pip(x, z, p))) occ[j * NU + i] = 1; }   // (cells on a road or another building left out first: the rectangles fit round them)
  const total = occ.reduce((a, b) => a + b, 0);
  for (let guard = 0; guard < 12 && occ.reduce((a, b) => a + b, 0) > total * 0.1; guard++) {
    const H = new Int32Array(NU); let R = null;
    for (let j = 0; j < NV; j++) { for (let i = 0; i < NU; i++) H[i] = occ[j * NU + i] ? H[i] + 1 : 0; for (let i = 0; i < NU; i++) { let h = H[i]; for (let k = i; k < NU && H[k] > 0; k++) { h = Math.min(h, H[k]); const w = k - i + 1, A = w * h; if (Math.min(w, h) >= 2.5 && (!R || A > R.A)) R = { A, i0: i, i1: k, j0: j - h + 1, j1: j }; } } }
    if (!R || R.A < 12) break;
    for (let j = R.j0; j <= R.j1; j++) for (let i = R.i0; i <= R.i1; i++) occ[j * NU + i] = 0;
    const ua = U0 + R.i0, ub = U0 + R.i1 + 1, va = V0 + R.j0, vb = V0 + R.j1 + 1;
    let hit = false; for (let u = ua + 0.2; u <= ub - 0.2 + 1e-6 && !hit; u += Math.max(0.5, (ub - ua - 0.4) / 8)) for (let v = va + 0.2; v <= vb - 0.2 + 1e-6 && !hit; v += Math.max(0.5, (vb - va - 0.4) / 8)) { const [x, z] = W2(u, v); if (inRoad(x, z) || polys.some((p) => Math.abs(p[0] - x) < 80 && Math.abs(p[1] - z) < 80 && pip(x, z, p))) hit = true; }
    const dbg = process.env.DEBUG_AT && Math.hypot(B.x - JSON.parse(process.env.DEBUG_AT)[0], B.z - JSON.parse(process.env.DEBUG_AT)[1]) < 15;
    if (dbg) console.log('debug rect', ua, ub, va, vb, 'hit', hit);
    if (hit) continue;
    const vals = []; let n = 0, tile = 0, metal = 0, sr = 0, sg = 0, sb = 0, sl = 0, sl2 = 0;
    for (let u = ua + 0.6; u < ub - 0.5; u += 0.5) for (let v = va + 0.6; v < vb - 0.5; v += 0.5) { const [x, z] = W2(u, v), h = nd(x, z); if (!Number.isNaN(h)) vals.push(h);
      const q = await px('rgb', x, z); if (!q) continue; const [hh, sat, l] = hsl(q[0], q[1], q[2]); n++; sr += q[0]; sg += q[1]; sb += q[2]; sl += l; sl2 += l * l;
      if ((hh < 42 || hh > 340) && sat > 0.2 && l > 0.15 && l < 0.8) tile++; else if (!(sat < 0.14 && l > 0.62) && sat < 0.12) metal++; }
    if (dbg) console.log('debug vals', vals.length, 'n', n);
    if (vals.length < 8 || n < 6) continue;
    vals.sort((a, b) => a - b);
    const area = (ub - ua) * (vb - va), k = tile / n > 0.33 ? 'tile' : metal / n > 0.55 ? 'metal' : 'flat', h = Math.min(30, k === 'tile' ? pct(vals, 0.18) : pct(vals, 0.55) - 0.2), ridge = k === 'tile' ? Math.max(h, pct(vals, 0.96)) : h;
    if (dbg) console.log('debug h', h.toFixed(2), k);
    if (h < 2.2) continue;
    let ring = [W2(ua, va), W2(ub, va), W2(ub, vb), W2(ua, vb)]; let a2 = 0; for (let q = 0; q < 4; q++) { const [x1, z1] = ring[q], [x2, z2] = ring[(q + 1) % 4]; a2 += x1 * z2 - x2 * z1; } if (a2 < 0) ring = ring.reverse();
    const m = sl / n, sd = Math.sqrt(Math.max(0, sl2 / n - m * m)), hex = (v) => Math.round(v / n).toString(16).padStart(2, '0');
    out.push({ id: id--, t: area >= 250 && k !== 'tile' ? 'industrial' : 'yes', h: +h.toFixed(1), rr: +Math.min(4, ridge - h).toFixed(1), r: { c: `#${hex(sr)}${hex(sg)}${hex(sb)}`, k, t: +(tile / n).toFixed(2), u: +Math.min(1, sd * 4).toFixed(2) }, p: ring.flat().map((v) => Math.round(v * 10)) });
  }
}
writeFileSync('public/world/oeste-extra.json', JSON.stringify({ note: 'The west strip\'s buildings OSM does not have, from the DGT LiDAR 2024 + OrtoSat 2023 (tools/bake-oeste-missing.mjs): extra-buildings.json\'s format.', buildings: out }));
console.log(`${blocks.length} blocks -> ${out.length} buildings`);
