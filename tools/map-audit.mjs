// Map fidelity audit, step 2 (8 Dec 2026): finds the suspects in data/audit/dump.json (tools/map-audit-dump.mjs)
// against the real town, offline: the DGT 2023 aerial photo (30 cm, data/raw/ortho, CC BY 4.0) and the map's own
// logic.
//  - zebras: every zebra the game paints, scored for white paint under it in the photo; and painted crossings in
//    the photo (a ~1 m white/asphalt rhythm across the road) that the game has no zebra for;
//  - buildings standing in a drivable road (more than a sliver of footprint over the carriageway), and buildings
//    lying on top of each other;
//  - signs whose post stands in the carriageway.
// Writes data/audit/report.json and contact sheets data/audit/sheet-*.jpg (photo, and the game's zebra in red).
// Usage: node tools/map-audit.mjs [zebras|missing|buildings|signs|all]
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import sharp from 'sharp';
sharp.cache(false);
const what = process.argv[2] ?? 'all';
const D = JSON.parse(readFileSync('data/audit/dump.json', 'utf8'));
mkdirSync('data/audit', { recursive: true });
const report = {};

// ---- projection (tools/bake.mjs) and the photo ----
const O = { lat: 37.19463, lon: -7.41563 }, phi = O.lat * Math.PI / 180;
const M_LAT = 111132.92 - 559.82 * Math.cos(2 * phi) + 1.175 * Math.cos(4 * phi), M_LON = 111412.84 * Math.cos(phi) - 93.5 * Math.cos(3 * phi);
const toLL = (x, z) => [O.lat - z / M_LAT, O.lon + x / M_LON];
const IDX = JSON.parse(readFileSync('data/raw/ortho/index.json', 'utf8'));
const tiles = new Map();
async function tile(c, r) {
  const k = c + ',' + r; if (tiles.has(k)) return tiles.get(k);
  const t = IDX.tiles.find((q) => q.c === c && q.r === r); if (!t) { tiles.set(k, null); return null; }
  const { data, info } = await sharp(`data/raw/ortho/rgb_${c}_${r}.png`).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const v = { t, data, w: info.width, h: info.height }; tiles.set(k, v); return v;
}
const tLon = IDX.tiles[1].minLon - IDX.tiles[0].minLon, tLat = IDX.tiles[0].maxLat - IDX.tiles[0].minLat;
/** RGB of the photo at game x, z (bilinear), or null outside it. */
async function rgb(x, z) {
  const [lat, lon] = toLL(x, z);
  const c = Math.floor((lon - IDX.tiles[0].minLon) / tLon), r = Math.floor((IDX.tiles[0].maxLat - lat) / tLat);
  const T = await tile(c, r); if (!T) return null;
  const fx = (lon - T.t.minLon) / (T.t.maxLon - T.t.minLon) * T.w - 0.5, fy = (T.t.maxLat - lat) / (T.t.maxLat - T.t.minLat) * T.h - 0.5;
  const x0 = Math.max(0, Math.min(T.w - 2, Math.floor(fx))), y0 = Math.max(0, Math.min(T.h - 2, Math.floor(fy))), ax = Math.min(1, Math.max(0, fx - x0)), ay = Math.min(1, Math.max(0, fy - y0));
  const o = []; for (let ch = 0; ch < 3; ch++) { const g = (xx, yy) => T.data[(yy * T.w + xx) * 3 + ch]; o.push((g(x0, y0) * (1 - ax) + g(x0 + 1, y0) * ax) * (1 - ay) + (g(x0, y0 + 1) * (1 - ax) + g(x0 + 1, y0 + 1) * ax) * ay); }
  return o;
}
const lum = (c) => c ? 0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2] : NaN;

// ---- geometry helpers ----
const segs = (p, closed) => { const s = []; const n = p.length / 2; for (let i = 0; i < n - (closed ? 0 : 1); i++) { const j = (i + 1) % n; s.push([p[i * 2], p[i * 2 + 1], p[j * 2], p[j * 2 + 1]]); } return s; };
const dSeg = (x, z, [ax, az, bx, bz]) => { const dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz || 1e-9; let t = ((x - ax) * dx + (z - az) * dz) / L; t = Math.max(0, Math.min(1, t)); return Math.hypot(x - ax - t * dx, z - az - t * dz); };
const inPoly = (x, z, p) => { let c = false; const n = p.length / 2; for (let i = 0, j = n - 1; i < n; j = i++) { const xi = p[i * 2], zi = p[i * 2 + 1], xj = p[j * 2], zj = p[j * 2 + 1]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c; } return c; };
const bbox = (p) => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (let i = 0; i < p.length; i += 2) { a = Math.min(a, p[i]); b = Math.min(b, p[i + 1]); c = Math.max(c, p[i]); d = Math.max(d, p[i + 1]); } return [a, b, c, d]; };
// drivable carriageways (not footways, paths, cycleways, steps, tracks, the ferry)
const CAR = new Set(['primary', 'secondary', 'tertiary', 'residential', 'unclassified', 'living_street', 'service', 'trunk', 'motorway', 'primary_link', 'secondary_link', 'tertiary_link']);
const carRoads = D.roads.filter((r) => r.d && CAR.has(r.c) && r.p.length >= 4);
const grid = new Map(), G = 20, gk = (x, z) => Math.floor(x / G) + ',' + Math.floor(z / G);
for (const r of carRoads) for (const s of segs(r.p, false)) { const [a, b, c, d] = [Math.min(s[0], s[2]) - r.w, Math.min(s[1], s[3]) - r.w, Math.max(s[0], s[2]) + r.w, Math.max(s[1], s[3]) + r.w]; for (let gx = Math.floor(a / G); gx <= Math.floor(c / G); gx++) for (let gz = Math.floor(b / G); gz <= Math.floor(d / G); gz++) { const k = gx + ',' + gz; if (!grid.has(k)) grid.set(k, []); grid.get(k).push([s, r]); } }
/** How far inside the nearest carriageway (m, > 0 = on the asphalt; uses half the mapped width), and that road. */
const inRoad = (x, z) => { let best = -1e9, rr = null; for (const [s, r] of grid.get(gk(x, z)) ?? []) { const v = r.w / 2 - dSeg(x, z, s); if (v > best) { best = v; rr = r; } } return [best, rr]; };
const play = { minx: -1700, maxx: 1800, minz: -3200, maxz: 1800 };
const inPlay = (x, z) => x > play.minx && x < play.maxx && z > play.minz && z < play.maxz;

// ---- buildings in the road / on each other ----
if (what === 'all' || what === 'buildings') {
  const inroad = [], stacked = [];
  const B = D.buildings.filter((b) => b.p.length >= 6).map((b) => ({ ...b, bb: bbox(b.p) }));
  for (const b of B) {
    const [a, c, e, f] = b.bb; if (!inPlay((a + e) / 2, (c + f) / 2)) continue;
    let n = 0, hit = 0; const roadsHit = new Map();
    for (let x = a + 0.25; x < e; x += 0.5) for (let z = c + 0.25; z < f; z += 0.5) { if (!inPoly(x, z, b.p)) continue; n++; const [v, r] = inRoad(x, z); if (v > 0.6) { hit++; roadsHit.set(r.n ?? r.c, (roadsHit.get(r.n ?? r.c) ?? 0) + 1); } }
    const area = n * 0.25, over = hit * 0.25;
    if (over >= 4 && over / Math.max(area, 1) > 0.08) inroad.push({ id: b.id, t: b.t, n: b.n, x: +((a + e) / 2).toFixed(1), z: +((c + f) / 2).toFixed(1), area: +area.toFixed(0), overRoad: +over.toFixed(1), roads: [...roadsHit.keys()] });
  }
  // pairs: bounding boxes overlap, then a sample count
  const cell = new Map(); B.forEach((b, i) => { const [a, c, e, f] = b.bb; for (let gx = Math.floor(a / G); gx <= Math.floor(e / G); gx++) for (let gz = Math.floor(c / G); gz <= Math.floor(f / G); gz++) { const k = gx + ',' + gz; if (!cell.has(k)) cell.set(k, []); cell.get(k).push(i); } });
  const seen = new Set();
  for (const list of cell.values()) for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
    const A = B[list[i]], C = B[list[j]], key = Math.min(list[i], list[j]) + '-' + Math.max(list[i], list[j]); if (seen.has(key)) continue; seen.add(key);
    const x0 = Math.max(A.bb[0], C.bb[0]), z0 = Math.max(A.bb[1], C.bb[1]), x1 = Math.min(A.bb[2], C.bb[2]), z1 = Math.min(A.bb[3], C.bb[3]); if (x1 - x0 < 1 || z1 - z0 < 1) continue;
    let both = 0; for (let x = x0 + 0.25; x < x1; x += 0.5) for (let z = z0 + 0.25; z < z1; z += 0.5) if (inPoly(x, z, A.p) && inPoly(x, z, C.p)) both++;
    const ov = both * 0.25; if (ov < 6) continue;
    const ar = (P) => { let s = 0; for (let k = 0, n = P.length / 2; k < n; k++) { const m = (k + 1) % n; s += P[k * 2] * P[m * 2 + 1] - P[m * 2] * P[k * 2 + 1]; } return Math.abs(s / 2); };
    const small = Math.min(ar(A.p), ar(C.p)); if (ov / small < 0.25) continue;
    stacked.push({ a: A.id, b: C.id, ta: A.t, tb: C.t, x: +((x0 + x1) / 2).toFixed(1), z: +((z0 + z1) / 2).toFixed(1), overlap: +ov.toFixed(0), ofSmaller: +(ov / small).toFixed(2) });
  }
  inroad.sort((p, q) => q.overRoad - p.overRoad); stacked.sort((p, q) => q.overlap - p.overlap);
  report.buildingsInRoad = inroad; report.stackedBuildings = stacked;
  console.log('buildings over a carriageway:', inroad.length, ' stacked pairs:', stacked.length);
}

// ---- signs in the carriageway ----
if (what === 'all' || what === 'signs') {
  const S = JSON.parse(readFileSync('public/world/signs.json', 'utf8').replace(/^﻿/, ''));
  const bad = [];
  for (const p of S.posts) { const x = p[0] / 10, z = p[1] / 10; if (p[4] !== undefined) continue; const [v, r] = inRoad(x, z); if (v > 0.3) bad.push({ x, z, yaw: p[2], codes: p[3], inside: +v.toFixed(2), road: r.n ?? r.c, width: r.w }); }
  report.signsInRoad = bad; console.log('sign posts in a carriageway:', bad.length, 'of', S.posts.length);
}

// ---- zebras: the game's, scored against the photo ----
const zebras = [];
{
  const T = D.zebraTris, n = T.length, par = Array.from({ length: n }, (_, i) => i), f = (i) => (par[i] === i ? i : (par[i] = f(par[i])));
  const cen = T.map((t) => [(t[0] + t[2] + t[4]) / 3, (t[1] + t[3] + t[5]) / 3]);
  const cg = new Map(); cen.forEach(([x, z], i) => { const k = Math.floor(x / 3) + ',' + Math.floor(z / 3); if (!cg.has(k)) cg.set(k, []); cg.get(k).push(i); });
  cen.forEach(([x, z], i) => { const gx = Math.floor(x / 3), gz = Math.floor(z / 3); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const j of cg.get((gx + a) + ',' + (gz + b)) ?? []) if (j > i && Math.hypot(cen[j][0] - x, cen[j][1] - z) < 1.7) par[f(j)] = f(i); });
  const groups = new Map(); cen.forEach((_, i) => { const r = f(i); if (!groups.has(r)) groups.set(r, []); groups.get(r).push(i); });
  for (const ids of groups.values()) { if (ids.length < 4) continue; let x = 0, z = 0; for (const i of ids) { x += cen[i][0]; z += cen[i][1]; } zebras.push({ x: x / ids.length, z: z / ids.length, tris: ids.map((i) => T[i]) }); }
}
const inTri = (x, z, t) => { const s = (ax, az, bx, bz, cx, cz) => (ax - cx) * (bz - cz) - (bx - cx) * (az - cz); const d1 = s(x, z, t[0], t[1], t[2], t[3]), d2 = s(x, z, t[2], t[3], t[4], t[5]), d3 = s(x, z, t[4], t[5], t[0], t[1]); return !((d1 < 0 || d2 < 0 || d3 < 0) && (d1 > 0 || d2 > 0 || d3 > 0)); };
async function scoreZebra(zb) {
  // photo brightness under the painted bars vs a ring of road around it: white paint shows as much brighter
  let under = [], ring = [];
  const bb = [1e9, 1e9, -1e9, -1e9]; for (const t of zb.tris) for (let k = 0; k < 6; k += 2) { bb[0] = Math.min(bb[0], t[k]); bb[1] = Math.min(bb[1], t[k + 1]); bb[2] = Math.max(bb[2], t[k]); bb[3] = Math.max(bb[3], t[k + 1]); }
  for (let x = bb[0]; x <= bb[2]; x += 0.15) for (let z = bb[1]; z <= bb[3]; z += 0.15) if (zb.tris.some((t) => inTri(x, z, t))) under.push(lum(await rgb(x, z)));
  for (let a = 0; a < 48; a++) { const r = Math.max(bb[2] - bb[0], bb[3] - bb[1]) / 2 + 2.5, ang = a / 48 * Math.PI * 2; const x = zb.x + Math.cos(ang) * r, z = zb.z + Math.sin(ang) * r; if (inRoad(x, z)[0] > 0.5) ring.push(lum(await rgb(x, z))); }
  under = under.filter((v) => !isNaN(v)); ring = ring.filter((v) => !isNaN(v));
  const med = (a) => { const s = [...a].sort((p, q) => p - q); return s[Math.floor(s.length / 2)] ?? NaN; };
  const base = ring.length >= 6 ? med(ring) : med(under);
  const white = under.filter((v) => v > base + 45).length / Math.max(1, under.length);
  return { white: +white.toFixed(2), base: Math.round(base), bb };
}

async function crop(x, z, half, overlay) {
  const S = 6, N = Math.round(half * 2 * S), buf = Buffer.alloc(N * N * 3);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const wx = x - half + (i + 0.5) / S, wz = z - half + (j + 0.5) / S; const c = await rgb(wx, wz) ?? [0, 0, 0]; let [r, g, b] = c; if (overlay && overlay(wx, wz)) { r = r * 0.45 + 255 * 0.55; g *= 0.45; b *= 0.45; } const o = (j * N + i) * 3; buf[o] = r; buf[o + 1] = g; buf[o + 2] = b; }
  return sharp(buf, { raw: { width: N, height: N, channels: 3 } }).png().toBuffer();
}
async function sheet(items, name, half, overlayOf, label) {
  const cols = 6, cell = Math.round(half * 2 * 6), lab = 22;
  for (let s = 0; s * 30 < items.length; s++) {
    const part = items.slice(s * 30, s * 30 + 30), rows = Math.ceil(part.length / cols);
    const comps = [];
    for (let k = 0; k < part.length; k++) {
      const it = part[k], X = (k % cols) * (cell * 2 + 8), Y = Math.floor(k / cols) * (cell + lab + 8);
      comps.push({ input: await crop(it.x, it.z, half, null), left: X, top: Y + lab });
      comps.push({ input: await crop(it.x, it.z, half, overlayOf(it)), left: X + cell, top: Y + lab });
      comps.push({ input: Buffer.from(`<svg width="${cell * 2}" height="${lab}"><text x="4" y="16" font-family="Arial" font-size="15" fill="#fff">${label(it)}</text></svg>`), left: X, top: Y });
    }
    await sharp({ create: { width: cols * (cell * 2 + 8), height: rows * (cell + lab + 8), channels: 3, background: '#222' } }).composite(comps).jpeg({ quality: 82 }).toFile(`data/audit/${name}-${s + 1}.jpg`);
  }
}

if (what === 'all' || what === 'zebras') {
  for (const zb of zebras) Object.assign(zb, await scoreZebra(zb), { id: zebras.indexOf(zb) });
  const bad = zebras.filter((zb) => zb.white < 0.22).sort((p, q) => p.white - q.white);
  report.zebras = zebras.map(({ tris, ...z }) => ({ ...z, x: +z.x.toFixed(1), z: +z.z.toFixed(1) }));
  console.log('game zebras:', zebras.length, ' with little or no paint under them in the 2023 photo:', bad.length);
  await sheet(bad, 'zebra-doubt', 9, (it) => (x, z) => it.tris.some((t) => inTri(x, z, t)), (it) => `#${it.id} (${it.x.toFixed(0)}, ${it.z.toFixed(0)}) white ${it.white}`);
}

// ---- painted crossings in the photo the game doesn't have ----
/** How much the photo at (cx, cz) looks like a zebra across a road running along (ux, uz): the photo averaged along
 *  the bars (over 2.4 m) gives a profile across the road; its best normalised correlation with bars 0.5 m wide every
 *  0.9-1.2 m, over every phase. Also each half (along) alone, so a single white patch doesn't pass. */
export async function zebraScore(cx, cz, ux, uz, L) {
  const nx = -uz, nz = ux, Q = [], A = [], Bv = [];
  for (let q = -L; q <= L + 1e-6; q += 0.1) {
    let s = 0, sa = 0, sb = 0, k = 0;
    for (let v = -1.2; v <= 1.2 + 1e-6; v += 0.2) { const c = lum(await rgb(cx + nx * q + ux * v, cz + nz * q + uz * v)); if (isNaN(c)) return { score: 0 }; s += c; if (v < 0) sa += c; else sb += c; k++; }
    Q.push(q); A.push(s / k); Bv.push([sa, sb]);
  }
  const ncc = (P, T) => { const n = P.length, mp = P.reduce((a, b) => a + b, 0) / n, mt = T.reduce((a, b) => a + b, 0) / n; let c = 0, vp = 0, vt = 0; for (let i = 0; i < n; i++) { c += (P[i] - mp) * (T[i] - mt); vp += (P[i] - mp) ** 2; vt += (T[i] - mt) ** 2; } return vp > 1e-6 && vt > 1e-6 ? c / Math.sqrt(vp * vt) : 0; };
  let best = { score: 0 };
  const sd = Math.sqrt(A.reduce((a, b) => a + b * b, 0) / A.length - (A.reduce((a, b) => a + b, 0) / A.length) ** 2);
  if (sd < 9) return best;
  for (const pitch of [0.9, 1.0, 1.1, 1.2]) for (let ph = 0; ph < pitch; ph += 0.1) {
    const T = Q.map((q) => (((q + ph) % pitch + pitch) % pitch) < 0.5 ? 1 : 0);
    const s0 = ncc(A, T); if (s0 <= best.score) continue;
    const sa = ncc(Bv.map((b) => b[0]), T), sb = ncc(Bv.map((b) => b[1]), T);
    if (sa > 0.35 && sb > 0.35) best = { score: +s0.toFixed(2), pitch, ph: +ph.toFixed(1), sd: Math.round(sd) };
  }
  return best;
}
if (what === 'all' || what === 'missing') {
  const found = [];
  for (const r of carRoads) {
    for (const s of segs(r.p, false)) {
      const Ls = Math.hypot(s[2] - s[0], s[3] - s[1]); if (Ls < 1) continue;
      const ux = (s[2] - s[0]) / Ls, uz = (s[3] - s[1]) / Ls, L = Math.min(4.5, Math.max(2.2, r.w / 2 - 0.3));
      for (let t = 0.5; t < Ls; t += 1.0) {
        const cx = s[0] + ux * t, cz = s[1] + uz * t; if (!inPlay(cx, cz)) continue;
        const sc = await zebraScore(cx, cz, ux, uz, L);
        if (sc.score >= 0.55) found.push({ x: +cx.toFixed(1), z: +cz.toFixed(1), ux: +ux.toFixed(3), uz: +uz.toFixed(3), road: r.n ?? r.c, ...sc });
      }
    }
  }
  const merged = []; for (const f of found.sort((a, b) => b.score - a.score)) if (!merged.some((m) => Math.hypot(m.x - f.x, m.z - f.z) < 5)) merged.push(f);
  report.photoCrossings = merged;
  const missing = merged.filter((m) => !zebras.some((zb) => Math.hypot(zb.x - m.x, zb.z - m.z) < 7));
  report.photoCrossingsWithoutZebra = missing; console.log('painted crossings in the photo:', merged.length, ' with no game zebra within 7 m:', missing.length);
  await sheet(merged.slice(-36), 'photo-crossings-low', 9, (it) => (x, z) => Math.abs((x - it.x) * it.ux + (z - it.z) * it.uz) < 0.15 || Math.abs(-(x - it.x) * it.uz + (z - it.z) * it.ux) < 0.15, (it) => `(${it.x.toFixed(0)}, ${it.z.toFixed(0)}) ${it.score}`);
  await sheet(merged.slice(0, 60), 'photo-crossings', 9, (it) => (x, z) => Math.abs((x - it.x) * it.ux + (z - it.z) * it.uz) < 0.15 || Math.abs(-(x - it.x) * it.uz + (z - it.z) * it.ux) < 0.15, (it) => `(${it.x.toFixed(0)}, ${it.z.toFixed(0)}) ${it.score}`);
}
writeFileSync(`data/audit/report-${what}.json`, JSON.stringify(report, null, 1));

// ---- the signs as built (poles where the game put them, after its own kerb snapping) ----
if (what === 'all' || what === 'poles') {
  const bad = [];
  for (const [x, , z] of D.props['signs/sign-poles'] ?? []) { const [v, r] = inRoad(x, z); if (v > 0.25) bad.push({ x, z, inside: +v.toFixed(2), road: r.n ?? r.c, width: r.w }); }
  report.polesInRoad = bad.sort((a, b) => b.inside - a.inside); console.log('sign poles (as built) inside a carriageway:', bad.length, 'of', (D.props['signs/sign-poles'] ?? []).length);
  writeFileSync('data/audit/report-poles.json', JSON.stringify(report, null, 1));
}

// ---- landmark / photo-rebuilt geometry standing in a carriageway ----
if (what === 'all' || what === 'tall') {
  const cells = Object.entries(D.tall ?? {}).map(([k, n]) => { const [x, z] = k.split(',').map(Number); return { x, z, n }; }).filter((c) => inRoad(c.x, c.z)[0] > 1.0);
  const groups = []; for (const c of cells) { const g = groups.find((q) => q.some((p) => Math.hypot(p.x - c.x, p.z - c.z) < 3)); if (g) g.push(c); else groups.push([c]); }
  report.landmarksInRoad = groups.filter((g) => g.length >= 3).map((g) => ({ x: Math.round(g.reduce((a, c) => a + c.x, 0) / g.length), z: Math.round(g.reduce((a, c) => a + c.z, 0) / g.length), cells: g.length, names: [...new Set(g.map((c) => c.n))].slice(0, 4), road: inRoad(g[0].x, g[0].z)[1]?.n })).sort((a, b) => b.cells - a.cells);
  console.log('landmark geometry (2.5 m+ up) over a carriageway, clusters of 3+ m2:', report.landmarksInRoad.length);
  writeFileSync('data/audit/report-tall.json', JSON.stringify(report, null, 1));
}

// ---- buildings standing where a building makes no sense: water, a pool, a sports pitch / court, a car park, a square ----
if (what === 'all' || what === 'landuse') {
  const W = JSON.parse(readFileSync('public/world/world.json', 'utf8'));
  const BAD = new Set(['water', 'pool', 'pitch', 'court', 'parking', 'plaza', 'marsh', 'mud', 'track']);
  const areas = W.areas.filter((a) => BAD.has(a.k)).map((a) => ({ k: a.k, p: a.p.map((v) => v / 10) })).map((a) => ({ ...a, bb: bbox(a.p) }));
  const bad = [];
  for (const b of D.buildings) {
    if (b.p.length < 6) continue; const [a0, c0, e0, f0] = bbox(b.p); if (!inPlay((a0 + e0) / 2, (c0 + f0) / 2)) continue;
    let n = 0; const hit = {};
    for (let x = a0 + 0.5; x < e0; x += 1) for (let z = c0 + 0.5; z < f0; z += 1) { if (!inPoly(x, z, b.p)) continue; n++; for (const a of areas) if (x > a.bb[0] && x < a.bb[2] && z > a.bb[1] && z < a.bb[3] && inPoly(x, z, a.p)) { hit[a.k] = (hit[a.k] ?? 0) + 1; break; } }
    const tot = Object.values(hit).reduce((s, v) => s + v, 0);
    if (n >= 4 && tot / n > 0.6) bad.push({ id: b.id, t: b.t, h: b.h, area: n, x: +((a0 + e0) / 2).toFixed(1), z: +((c0 + f0) / 2).toFixed(1), on: hit });
  }
  report.buildingsOnLanduse = bad.sort((p, q) => q.area - p.area);
  console.log('buildings mostly on water / pool / pitch / court / car park / square / marsh:', bad.length, '(extras, id < 0:', bad.filter((b) => b.id < 0).length + ')');
  writeFileSync('data/audit/report-landuse.json', JSON.stringify(report, null, 1));
}

// ---- street furniture in a carriageway / on a zebra / blocking a doorway-wide pavement ----
if (what === 'all' || what === 'furniture') {
  const out = [];
  const zc = (D.zebraTris ?? []).map((t) => [(t[0] + t[2] + t[4]) / 3, (t[1] + t[3] + t[5]) / 3]);
  for (const kind of ['bin', 'eco', 'bench', 'planter', 'kiosk', 'phone', 'post', 'rack', 'shelter', 'table', 'parasol', 'chair', 'fountain', 'bollard']) {
    const L = D.life?.[kind] ?? [];
    for (let i = 0; i < L.length; i += 2) {
      const x = L[i], z = L[i + 1]; if (x > 1e8) continue; const [v, r] = inRoad(x, z);
      const onZebra = zc.some(([a, b]) => Math.hypot(a - x, b - z) < 1.2);
      if ((kind !== 'bollard' && v > 0.2) || (kind === 'bollard' && v > 0.6) || (onZebra && kind !== 'bollard')) out.push({ kind, x, z, inside: +v.toFixed(2), road: r?.n ?? r?.c, width: r?.w, onZebra });
    }
  }
  const by = {}; for (const o of out) by[o.kind] = (by[o.kind] ?? 0) + 1;
  report.furnitureInRoad = out.sort((a, b) => b.inside - a.inside);
  console.log('street furniture in a carriageway (or on a zebra):', JSON.stringify(by));
  writeFileSync('data/audit/report-furniture.json', JSON.stringify(report, null, 1));
}

// ---- signs that don't face the traffic they're for (right-hand traffic: a post on the traffic's right, its face
//      toward the oncoming cars, along the road; one-way: only for the allowed direction) ----
if (what === 'all' || what === 'facing') {
  const S = JSON.parse(readFileSync('public/world/signs.json', 'utf8').replace(/^\uFEFF/, ''));
  const bad = [];
  for (const p of S.posts) {
    const x = p[0] / 10, z = p[1] / 10, yaw = p[2] * Math.PI / 180, codes = p[3];
    if (p[4] !== undefined || /^DIR|CAIS|XCD|N1|N2/.test(codes)) continue;   // wall brackets, direction panels
    // the face's normal: quad +z turned by yaw
    const nx = Math.sin(yaw), nz = Math.cos(yaw);
    let best = null; for (const [s, r] of grid.get(gk(x, z)) ?? []) { const d = dSeg(x, z, s); if (!best || d < best.d) best = { d, s, r }; }
    if (!best || best.d > 12) { bad.push({ x, z, codes, why: 'no road within 12 m' }); continue; }
    const [ax, az, bx, bz] = best.s, L = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / L, uz = (bz - az) / L;
    const along = nx * ux + nz * uz;   // traffic seeing the sign moves along -normal
    if (Math.abs(along) < 0.5 && !/^H1|B7|D4/.test(codes)) { bad.push({ x, z, codes, why: 'face not along the road', along: +along.toFixed(2), road: best.r.n }); continue; }
    const tx = -nx, tz = -nz;              // the traffic it's for
    const side = (x - ax) * tz - (z - az) * tx;   // >0: the post is on the traffic's right (x east, z south: right of t is (-tz, tx)? checked below)
    const rx = -tz, rz = tx, onRight = ((x - ax) * rx + (z - az) * rz) > 0;
    if (best.r.o && Math.abs(along) >= 0.5) { const withFlow = (tx * ux + tz * uz) * (best.r.o > 0 ? 1 : -1) > 0; if (!withFlow && !/^C1/.test(codes)) bad.push({ x, z, codes, why: 'faces traffic against the one-way', road: best.r.n }); }
    if (Math.abs(along) >= 0.5 && !onRight && best.d > best.r.w / 2 - 0.5 && !/^C1|D4|B7/.test(codes)) bad.push({ x, z, codes, why: "on the traffic's left", road: best.r.n, side: +side.toFixed(1) });
  }
  const by = {}; for (const b of bad) by[b.why] = (by[b.why] ?? 0) + 1;
  report.signFacing = bad; console.log('signs facing wrongly:', JSON.stringify(by), 'of', S.posts.length);
  writeFileSync('data/audit/report-facing.json', JSON.stringify(report, null, 1));
}
