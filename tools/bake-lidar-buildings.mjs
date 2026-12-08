// Buildings the game was missing (8 Dec 2026, Diogo's roadmap 11): real roofs the 2024 DGT LiDAR sees (3 m+ over
// the bare earth, flat-ish, not green on the 2023 photo) that no OSM building, Microsoft footprint, landmark or tree
// covers in the game. Found by tools/map-audit-lidar.mjs (after tools/map-audit-dump.mjs), every one compared top
// down with the game and the photo by eye; EXCLUDED = the ones that are not a missing building (cemetery tombs,
// boats, stadium stands, ruins, trees, things the game already has).
// Each LiDAR block -> rectangles along its main direction (largest first, >= 12 m2, >= 2.5 m wide), each measured
// like bake-lidar.mjs (tiled: walls at the eaves; flat: terrace level) with its roof colour / kind from the photo
// (bake-extra-buildings.mjs's rule). Writes public/world/lidar-buildings.json (extra-buildings.json's format; ids
// from -2000 down), loaded by src/world/data.ts with the other extras.
// Usage: node tools/map-audit-dump.mjs; node tools/map-audit-lidar.mjs; node tools/bake-lidar-buildings.mjs
// (dump a build WITHOUT lidar-buildings.json, e.g. rename it first: once they are in the game they are no longer missing)
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { fromFile } from 'geotiff';
import proj4 from 'proj4';
import { rgb } from './lib-ortho.mjs';
const EXCLUDED = [[-193.1, -873.6], [-810.6, 281.6], [-231.8, -683], [211.9, 201.8], [-192.5, -663.6], [-176, -585.3], [-183.5, -629.1], [-227.6, -633.1],
  [414.3, 1269.4], [-353.6, 629.5], [-169.1, -964.8], [-71, -572.8], [-354.4, 621.5], [-1056.8, 419.8], [-22.1, -663.5], [-240.6, -708.1], [425.1, 1299.5],
  [-223, -655.6], [77.1, -789.3], [81.7, -205.7], [295.4, 806.8], [-50.5, -543.1], [-239.5, 603.8], [-199.3, -717.4], [-234.2, -685.1]];
// open canopies, not closed buildings (Street View, May 2026): a steel canopy over a yard, an open-fronted steel shed,
// the car-park shade sails by Rua Dr. José Campos Correia
const SV_OPEN = [[-131.5, -469.5], [-375, -478.7], [-1041.2, 222.4], [-1043.8, 217.8]];
const R = JSON.parse(readFileSync('data/audit/report-lidar.json', 'utf8')), CELLS = JSON.parse(readFileSync('data/audit/missing-cells.json', 'utf8'));
const W = JSON.parse(readFileSync('public/world/world.json', 'utf8')), O = W.origin, phi = (O.lat * Math.PI) / 180;
const M_LAT = 111132.92 - 559.82 * Math.cos(2 * phi) + 1.175 * Math.cos(4 * phi), M_LON = 111412.84 * Math.cos(phi) - 93.5 * Math.cos(3 * phi);
proj4.defs('EPSG:3763', '+proj=tmerc +lat_0=39.66825833333333 +lon_0=-8.133108333333334 +k=1 +x_0=0 +y_0=0 +ellps=GRS80 +towgs84=0,0,0,0,0,0,0 +units=m +no_defs');
const toTM = proj4('EPSG:4326', 'EPSG:3763');
const raw = { MDS: new Map(), MDT: new Map() };
for (const f of readdirSync('data/raw/lidar').filter((f) => f.endsWith('.tiff'))) { const img = await (await fromFile(`data/raw/lidar/${f}`)).getImage(); const [x0, y0] = img.getBoundingBox(); raw[f.startsWith('MDS') ? 'MDS' : 'MDT'].set(`${x0},${y0}`, { x0, y0, w: img.getWidth(), h: img.getHeight(), data: await img.readRasters({ interleave: true }) }); }
const ndAt = (x, z) => { const [E, N] = toTM.forward([O.lon + x / M_LON, O.lat - z / M_LAT]); const k = `${Math.floor(E / 1000) * 1000},${Math.floor(N / 1000) * 1000}`, s = raw.MDS.get(k), t = raw.MDT.get(k); if (!s || !t) return NaN; const c = Math.floor((E - t.x0) / 0.5), r = Math.floor((t.y0 + 1000 - N) / 0.5); if (c < 0 || r < 0 || c >= t.w || r >= t.h) return NaN; const a = s.data[r * t.w + c], b = t.data[r * t.w + c]; return a > -100 && b > -100 ? a - b : NaN; };
const pct = (a, q) => a[Math.min(a.length - 1, Math.max(0, Math.floor(q * (a.length - 1))))];
const hsl = (r, g, b) => { r /= 255; g /= 255; b /= 255; const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2; if (mx === mn) return [0, 0, l]; const d = mx - mn, sat = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn); const h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; return [h * 60, sat, l]; };

// never into a carriageway (the game's LiDAR-aligned roads, from the audit dump)
const ROADS = JSON.parse(readFileSync('data/audit/dump.json', 'utf8')).roads.filter((r) => r.d && r.p.length >= 4);
const dSeg = (x, z, ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz || 1e-9; let t = ((x - ax) * dx + (z - az) * dz) / L2; t = Math.max(0, Math.min(1, t)); return Math.hypot(x - ax - t * dx, z - az - t * dz); };
const BLD = JSON.parse(readFileSync('data/audit/dump.json', 'utf8')).buildings.filter((b) => b.id > -2000).map((b) => { let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9; for (let i = 0; i < b.p.length; i += 2) { x0 = Math.min(x0, b.p[i]); x1 = Math.max(x1, b.p[i]); z0 = Math.min(z0, b.p[i + 1]); z1 = Math.max(z1, b.p[i + 1]); } return { ...b, box: [x0, z0, x1, z1] }; });
const NEAR = (x, z, r) => BLD.filter((b) => b.box[0] < x + r && b.box[2] > x - r && b.box[1] < z + r && b.box[3] > z - r);
const pipP = (x, z, p) => { let c = false; for (let i = 0, j = p.length / 2 - 1; i < p.length / 2; j = i++) { const xi = p[i * 2], zi = p[i * 2 + 1], xj = p[j * 2], zj = p[j * 2 + 1]; if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) c = !c; } return c; };
const inBuilding = (x, z) => NEAR(x, z, 1).some((b) => pipP(x, z, b.p));
const inRoad = (x, z) => ROADS.some((r) => { for (let i = 0; i + 3 < r.p.length; i += 2) if (dSeg(x, z, r.p[i], r.p[i + 1], r.p[i + 2], r.p[i + 3]) < r.w / 2 + 1.2) return true; return false; });   // (+ the pavement)
const out = []; let id = -2000, blocks = 0, offRoad = 0;
const all = R.missing;
for (let bi = 0; bi < all.length; bi++) {
  const m = all[bi]; if (!(m.rough < 0.5 && m.green < 0.3)) continue;
  if (EXCLUDED.some(([x, z]) => Math.hypot(x - m.x, z - m.z) < 1.5)) continue;
  blocks++;
  const pts = CELLS[bi].map((c) => c.split(',').map(Number)).map(([x, z]) => [x + 0.5, z + 0.5]);
  // main direction: the neighbouring buildings' walls (length-weighted circular mean mod 90 deg); the min-area
  // rectangle only when nothing stands within 30 m (small blocks gave diagonal boxes in a square street grid)
  let sx4 = 0, sz4 = 0;
  for (const b of NEAR(m.x, m.z, 30)) { const p = b.p; for (let i = 0, n = p.length / 2; i < n; i++) { const j = (i + 1) % n, dx = p[j * 2] - p[i * 2], dz = p[j * 2 + 1] - p[i * 2 + 1], L = Math.hypot(dx, dz); if (L < 1.5) continue; const a4 = 4 * Math.atan2(dz, dx); sx4 += L * Math.cos(a4); sz4 += L * Math.sin(a4); } }
  let best = null;
  const fixed = Math.hypot(sx4, sz4) > 20 ? ((Math.atan2(sz4, sx4) / 4) * 180 / Math.PI + 180) % 90 : null;
  for (let d = 0; d < 90; d += 1) { if (fixed !== null && d !== Math.round(fixed) % 90) continue; const a = d * Math.PI / 180, c = Math.cos(a), s = Math.sin(a); let u0 = 1e9, u1 = -1e9, v0 = 1e9, v1 = -1e9; for (const [x, z] of pts) { const u = x * c + z * s, v = -x * s + z * c; u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v); } const A = (u1 - u0) * (v1 - v0); if (!best || A < best.A) best = { A, c, s, u0, v0, u1, v1 }; }
  const { c, s } = best, U0 = Math.floor(best.u0 - 0.5), V0 = Math.floor(best.v0 - 0.5), NU = Math.ceil(best.u1 + 0.5) - U0 + 1, NV = Math.ceil(best.v1 + 0.5) - V0 + 1;
  // occupancy in the rotated frame (each 1 m cell: its world point is a LiDAR block cell)
  const cs = new Set(CELLS[bi]), occ = new Uint8Array(NU * NV);
  for (let j = 0; j < NV; j++) for (let i = 0; i < NU; i++) { const u = U0 + i + 0.5, v = V0 + j + 0.5, x = u * c - v * s, z = u * s + v * c; if (cs.has(`${Math.floor(x)},${Math.floor(z)}`)) occ[j * NU + i] = 1; }
  // greedy largest rectangles
  const left = () => occ.reduce((a, b) => a + b, 0), total = left();
  for (let guard = 0; guard < 12 && left() > total * 0.1; guard++) {
    const H = new Int32Array(NU); let bestR = null;
    for (let j = 0; j < NV; j++) { for (let i = 0; i < NU; i++) H[i] = occ[j * NU + i] ? H[i] + 1 : 0;
      for (let i = 0; i < NU; i++) { let h = H[i]; for (let k = i; k < NU && H[k] > 0; k++) { h = Math.min(h, H[k]); const w = k - i + 1, A = w * h; if (Math.min(w, h) >= 2.5 && (!bestR || A > bestR.A)) bestR = { A, i0: i, i1: k, j0: j - h + 1, j1: j }; } } }
    if (!bestR || bestR.A < 12) break;
    for (let j = bestR.j0; j <= bestR.j1; j++) for (let i = bestR.i0; i <= bestR.i1; i++) occ[j * NU + i] = 0;
    const ua = U0 + bestR.i0, ub = U0 + bestR.i1 + 1, va = V0 + bestR.j0, vb = V0 + bestR.j1 + 1;
    const W2 = (u, v) => [u * c - v * s, u * s + v * c];
    let ring = [W2(ua, va), W2(ub, va), W2(ub, vb), W2(ua, vb)];
    let a2 = 0; for (let q = 0; q < 4; q++) { const [x1, z1] = ring[q], [x2, z2] = ring[(q + 1) % 4]; a2 += x1 * z2 - x2 * z1; } if (a2 < 0) ring = ring.reverse();
    // height + roof
    const vals = []; let n = 0, tile = 0, metal = 0, sr = 0, sg = 0, sb = 0, sl = 0, sl2 = 0;
    for (let u = ua + 0.6; u < ub - 0.5; u += 0.5) for (let v = va + 0.6; v < vb - 0.5; v += 0.5) { const [x, z] = W2(u, v), h = ndAt(x, z); if (!Number.isNaN(h)) vals.push(h);
      const q = await rgb(x, z); if (!q) continue; const [hh, sat, l] = hsl(q[0], q[1], q[2]); n++; sr += q[0]; sg += q[1]; sb += q[2]; sl += l; sl2 += l * l;
      if ((hh < 42 || hh > 340) && sat > 0.2 && l > 0.15 && l < 0.8) tile++; else if (!(sat < 0.14 && l > 0.62) && sat < 0.12) metal++; }
    if (vals.length < 8 || n < 6) continue;
    { const [mx, mz] = W2((ua + ub) / 2, (va + vb) / 2); if (SV_OPEN.some(([x, z]) => Math.hypot(x - mx, z - mz) < 3)) continue; }
    { let hit = false; for (let u = ua + 0.2; u <= ub - 0.2 + 1e-6 && !hit; u += Math.max(0.5, (ub - ua - 0.4) / 8)) for (let v = va + 0.2; v <= vb - 0.2 + 1e-6 && !hit; v += Math.max(0.5, (vb - va - 0.4) / 8)) { const [x, z] = W2(u, v); if (inRoad(x, z) || inBuilding(x, z)) hit = true; } if (hit) { offRoad++; continue; } }
    vals.sort((a, b) => a - b);
    const area = (ub - ua) * (vb - va), k = tile / n > 0.33 ? 'tile' : metal / n > 0.55 ? 'metal' : 'flat';
    const h = Math.min(30, k === 'tile' ? pct(vals, 0.18) : pct(vals, 0.55) - 0.2), ridge = k === 'tile' ? Math.max(h, pct(vals, 0.96)) : h;
    if (h < 2.2) continue;
    const mean = sl / n, sd = Math.sqrt(Math.max(0, sl2 / n - mean * mean)), hex = (v) => Math.round(v / n).toString(16).padStart(2, '0');
    out.push({ id: id--, t: area >= 250 && k !== 'tile' ? 'industrial' : 'yes', h: +h.toFixed(1), rr: +Math.min(4, ridge - h).toFixed(1), r: { c: `#${hex(sr)}${hex(sg)}${hex(sb)}`, k, t: +(tile / n).toFixed(2), u: +Math.min(1, sd * 4).toFixed(2) }, p: ring.flat().map((v) => Math.round(v * 10)) });
  }
}
writeFileSync('public/world/lidar-buildings.json', JSON.stringify({ note: 'Buildings no other layer had, measured from the DGT 2024 LiDAR (tools/bake-lidar-buildings.mjs): same format as extra-buildings.json (h wall m, rr roof rise, r roof from the DGT 2023 photo, p ring dm).', attribution: 'DGT LiDAR 2024 and OrtoSat 2023 (CC BY 4.0)', buildings: out }));
console.log(`${blocks} blocks -> ${out.length} buildings (${offRoad} rectangles skipped: on a road / pavement or an existing building), ${out.reduce((a, b) => { const p = b.p; let s = 0; for (let i = 0, n = p.length / 2; i < n; i++) { const j = (i + 1) % n; s += p[i * 2] * p[j * 2 + 1] - p[j * 2] * p[i * 2 + 1]; } return a + s / 200; }, 0).toFixed(0)} m2`);
