// Registers OSM to the DGT LiDAR 2024 (50 cm surface MDS + bare earth MDT, EPSG:3763) and writes
// public/world/align.json:
//   b:     { "<buildingId>": [x_dm, z_dm, ...] }  corrected ring (same vertices, same order: edge indices stay valid)
//   nodes: { "<x_dm>,<z_dm>": [dx_dm, dz_dm] }    road nodes moved onto the measured kerb midline (shared nodes move once)
//   w:     { "<roadKey>": width_m }                measured kerb-to-kerb width (roadKey = first + last node "x,z,x,z" in dm)
// Why: OSM outlines are slid ~1 m off the survey (tracing offset) and most streets carry the class default width on an
// off-centre line, so pavements come out too narrow on one side (Diogo, 4 Dec 2026: "the buildings are a little bit too
// big ... very little space in the sidewalk").
//  - Buildings: blocks of touching buildings are slid (pure translation, +-3 m) to best overlap the LiDAR building mask
//    (surface - bare earth > 2.5 m); then any outside edge that still sticks out > 0.4 m beyond everything the LiDAR sees
//    is pulled in to that line minus 0.3 m (eave / cornice).
//  - Roads: the bare-earth profile across each drivable town road every 4 m gives the kerb step (0.07-0.35 m) on each
//    side -> width and centre offset per road; every node gets one displacement (least squares over the roads meeting
//    there), so junctions stay connected.
// Not touched: hand-built landmarks (src/world: LANDMARK_BUILDINGS, decided at runtime), Rua Reinaldo (hand-tuned in
// landmarks/reinaldo.ts), low buildings (< 3 m), anything without LiDAR.
// Usage: node tools/bake-align.mjs [lidarDir]
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { fromFile } from 'geotiff';
import proj4 from 'proj4';

const LIDAR = process.argv[2] ?? 'data/raw/lidar';
proj4.defs('EPSG:3763', '+proj=tmerc +lat_0=39.66825833333333 +lon_0=-8.133108333333334 +k=1 +x_0=0 +y_0=0 +ellps=GRS80 +towgs84=0,0,0,0,0,0,0 +units=m +no_defs');
const toTM = proj4('EPSG:4326', 'EPSG:3763');
const world = JSON.parse(readFileSync('public/world/world.json', 'utf8'));
const heights = JSON.parse(readFileSync('public/world/heights.json', 'utf8'));
const O = world.origin, phi = (O.lat * Math.PI) / 180;
const M_LAT = 111132.92 - 559.82 * Math.cos(2 * phi) + 1.175 * Math.cos(4 * phi);
const M_LON = 111412.84 * Math.cos(phi) - 93.5 * Math.cos(3 * phi);
const toEN = (x, z) => toTM.forward([O.lon + x / M_LON, O.lat - z / M_LAT]);
// the game frame -> EPSG:3763 (not affine over the whole box: ~0.3 m off at its corners): exact on a 50 m lattice,
// bilinear in between (well under a centimetre)
const LX0 = world.wide[0] - 100, LZ0 = world.wide[1] - 100, LS = 50;
const LNX = Math.ceil((world.wide[2] - LX0 + 100) / LS) + 2, LNZ = Math.ceil((world.wide[3] - LZ0 + 100) / LS) + 2;
const LE = new Float64Array(LNX * LNZ), LN = new Float64Array(LNX * LNZ);
for (let j = 0; j < LNZ; j++) for (let i = 0; i < LNX; i++) { const [E, N] = toEN(LX0 + i * LS, LZ0 + j * LS); LE[j * LNX + i] = E; LN[j * LNX + i] = N; }
let gE = 0, gN = 0;
function en(x, z) {
  const fx = (x - LX0) / LS, fz = (z - LZ0) / LS, i = Math.max(0, Math.min(LNX - 2, Math.floor(fx))), j = Math.max(0, Math.min(LNZ - 2, Math.floor(fz))), u = fx - i, v = fz - j;
  const k = j * LNX + i;
  gE = (LE[k] * (1 - u) + LE[k + 1] * u) * (1 - v) + (LE[k + LNX] * (1 - u) + LE[k + LNX + 1] * u) * v;
  gN = (LN[k] * (1 - u) + LN[k + 1] * u) * (1 - v) + (LN[k + LNX] * (1 - u) + LN[k + LNX + 1] * u) * v;
}
for (const [x, z] of [[-1500, -1300], [700, 1500], [13.3, 27.7]]) { const [E, N] = toEN(x, z); en(x, z); const err = Math.hypot(E - gE, N - gN); if (err > 0.02) throw new Error(`lattice error ${err}`); }

// ---------- LiDAR tiles: building mask (Uint8) and bare earth (Float32) ----------
const tiles = new Map();
let tminX = Infinity, tminY = Infinity;
const raw = { MDS: new Map(), MDT: new Map() };
for (const f of readdirSync(LIDAR).filter((f) => f.endsWith('.tiff'))) {
  const kind = f.startsWith('MDS') ? 'MDS' : 'MDT';
  const img = await (await fromFile(`${LIDAR}/${f}`)).getImage();
  const [x0, y0] = img.getBoundingBox();
  raw[kind].set(`${x0},${y0}`, { x0, y0, w: img.getWidth(), h: img.getHeight(), data: Float32Array.from(await img.readRasters({ interleave: true })) });
}
for (const [k, t] of raw.MDT) {
  const s = raw.MDS.get(k); if (!s) continue;
  const nd = new Float32Array(t.w * t.h);
  for (let i = 0; i < nd.length; i++) { const a = s.data[i], b = t.data[i]; nd[i] = a > -100 && b > -100 ? a - b : NaN; }
  tiles.set(k, { x0: t.x0, y0: t.y0, w: t.w, h: t.h, dtm: t.data, nd });
  tminX = Math.min(tminX, t.x0); tminY = Math.min(tminY, t.y0);
}
raw.MDS.clear();
const tileArr = new Map([...tiles].map(([, t]) => [((t.x0 - tminX) / 1000) * 100 + (t.y0 - tminY) / 1000, t]));
function cell(x, z) {
  en(x, z); const E = gE, N = gN;
  const tx = Math.floor((E - tminX) / 1000), ty = Math.floor((N - tminY) / 1000);
  const t = tileArr.get(tx * 100 + ty); if (!t) return -1;
  const c = Math.floor((E - t.x0) / 0.5), r = Math.floor((t.y0 + 1000 - N) / 0.5);
  if (c < 0 || r < 0 || c >= t.w || r >= t.h) return -1;
  cell.t = t; return r * t.w + c;
}
const ndAt = (x, z) => { const i = cell(x, z); return i < 0 ? NaN : cell.t.nd[i]; };
const hiAt = (x, z) => { const v = ndAt(x, z); return Number.isNaN(v) ? -1 : v > 2.5 ? 1 : 0; };
const dtmAt = (x, z) => { const i = cell(x, z); if (i < 0) return NaN; const v = cell.t.dtm[i]; return v < -100 ? NaN : v; };
console.log(`LiDAR: ${tiles.size} tile pairs`);

// ---------- buildings ----------
const [px0, pz0, px1, pz1] = world.play;
const B = world.buildings.map((b) => {
  const p = b.p.map((v) => v / 10), n = p.length / 2;
  let a2 = 0, cx = 0, cz = 0, x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; a2 += p[i * 2] * p[j * 2 + 1] - p[j * 2] * p[i * 2 + 1]; cx += p[i * 2]; cz += p[i * 2 + 1];
    x0 = Math.min(x0, p[i * 2]); x1 = Math.max(x1, p[i * 2]); z0 = Math.min(z0, p[i * 2 + 1]); z1 = Math.max(z1, p[i * 2 + 1]); }
  return { id: b.id, p, n, sg: a2 > 0 ? 1 : -1, cx: cx / n, cz: cz / n, box: [x0, z0, x1, z1], h: heights[b.id]?.[0] ?? b.h, mh: b.mh };
});
const pip = (x, z, p) => { let c = false; for (let i = 0, j = p.length / 2 - 1; i < p.length / 2; j = i++) { const xi = p[i * 2], zi = p[i * 2 + 1], xj = p[j * 2], zj = p[j * 2 + 1]; if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) c = !c; } return c; };
const segDist = (x, z, ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz, t = L2 ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L2)) : 0; return Math.hypot(x - ax - dx * t, z - az - dz * t); };
const G = new Map(), gk = (x, z) => `${Math.floor(x / 30)},${Math.floor(z / 30)}`;
B.forEach((b, i) => { for (let gx = Math.floor(b.box[0] / 30); gx <= Math.floor(b.box[2] / 30); gx++) for (let gz = Math.floor(b.box[1] / 30); gz <= Math.floor(b.box[3] / 30); gz++) { const k = `${gx},${gz}`; (G.get(k) ?? G.set(k, []).get(k)).push(i); } });
const near = (x, z) => { const s = new Set(); for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const b of G.get(`${Math.floor(x / 30) + i},${Math.floor(z / 30) + j}`) ?? []) s.add(b); return s; };
const insideAny = (x, z, skip) => { for (const k of near(x, z)) if (!skip?.has(k) && pip(x, z, B[k].p)) return k; return -1; };

// blocks: union buildings that touch (a vertex within 0.35 m of the other's edge)
const par = B.map((_, i) => i), find = (i) => (par[i] === i ? i : (par[i] = find(par[i])));
B.forEach((a, i) => {
  for (const j of near(a.cx, a.cz)) {
    if (j <= i) continue; const b = B[j];
    if (a.box[0] > b.box[2] + 0.5 || b.box[0] > a.box[2] + 0.5 || a.box[1] > b.box[3] + 0.5 || b.box[1] > a.box[3] + 0.5) continue;
    let touch = false;
    for (let v = 0; v < a.n && !touch; v++) for (let e = 0; e < b.n && !touch; e++) { const f = (e + 1) % b.n; if (segDist(a.p[v * 2], a.p[v * 2 + 1], b.p[e * 2], b.p[e * 2 + 1], b.p[f * 2], b.p[f * 2 + 1]) < 0.35) touch = true; }
    if (touch) par[find(i)] = find(j);
  }
});
const blocks = new Map(); B.forEach((b, i) => { const r = find(i); (blocks.get(r) ?? blocks.set(r, []).get(r)).push(i); });

const inPlay = (x, z) => x > px0 - 100 && x < px1 + 100 && z > pz0 - 100 && z < pz1 + 100;
const shift = new Map();   // building index -> [dx, dz]
let tried = 0, moved = 0;
const mags = [];
for (const [, members] of blocks) {
  const bs = members.map((i) => B[i]);
  if (!bs.some((b) => inPlay(b.cx, b.cz))) continue;
  if (bs.every((b) => b.h < 3 || b.mh > 0.5)) continue;
  const set = new Set(members);
  // samples: inside the block (0.5 m grid), and a 1.5 m ring outside it that is not another building
  const ins = [], outs = [];
  for (const b of bs) {
    if (b.h < 3) continue;
    for (let x = b.box[0] + 0.25; x < b.box[2]; x += 0.5) for (let z = b.box[1] + 0.25; z < b.box[3]; z += 0.5) if (pip(x, z, b.p)) ins.push(x, z);
    for (let i = 0; i < b.n; i++) {
      const j = (i + 1) % b.n, ax = b.p[i * 2], az = b.p[i * 2 + 1], bx = b.p[j * 2], bz = b.p[j * 2 + 1], L = Math.hypot(bx - ax, bz - az); if (L < 0.5) continue;
      const tx = (bx - ax) / L, tz = (bz - az) / L, nx = tz * b.sg, nz = -tx * b.sg;
      for (let s = 0.25; s < L; s += 0.5) for (const d of [0.5, 1.0, 1.5]) { const x = ax + tx * s + nx * d, z = az + tz * s + nz * d; if (insideAny(x, z) < 0) outs.push(x, z); }
    }
  }
  if (ins.length < 40) continue;
  // thin out big blocks (keeps the search fast; 0.5 m grid -> random subset)
  const thin = (a, max) => { if (a.length / 2 <= max) return a; const k = Math.ceil(a.length / 2 / max), o = []; for (let i = 0; i < a.length; i += 2 * k) o.push(a[i], a[i + 1]); return o; };
  const I = thin(ins, 2500), Ou = thin(outs, 2500);
  const score = (dx, dz) => {
    let a = 0, na = 0, c = 0, nc = 0;
    for (let i = 0; i < I.length; i += 2) { const h = hiAt(I[i] + dx, I[i + 1] + dz); if (h >= 0) { a += h; na++; } }
    for (let i = 0; i < Ou.length; i += 2) { const h = hiAt(Ou[i] + dx, Ou[i + 1] + dz); if (h >= 0) { c += h; nc++; } }
    if (na < I.length / 4) return NaN;
    return a / na - (nc ? c / nc : 0);
  };
  tried++;
  const s0 = score(0, 0); if (isNaN(s0)) continue;
  let best = [0, 0, s0];
  for (let dx = -3; dx <= 3.001; dx += 0.5) for (let dz = -3; dz <= 3.001; dz += 0.5) { const s = score(dx, dz); if (s > best[2]) best = [dx, dz, s]; }
  const c = best;
  for (let dx = c[0] - 0.5; dx <= c[0] + 0.501; dx += 0.125) for (let dz = c[1] - 0.5; dz <= c[1] + 0.501; dz += 0.125) { const s = score(dx, dz); if (s > best[2]) best = [dx, dz, s]; }
  const [dx, dz, sb] = best, mag = Math.hypot(dx, dz);
  // accept a clear gain, not pinned at the search edge
  if (mag < 0.2 || sb - s0 < 0.04 || Math.abs(dx) > 2.9 || Math.abs(dz) > 2.9 || sb < 0.45) continue;
  for (const i of members) shift.set(i, [dx, dz]);
  moved++; mags.push(mag);
}
mags.sort((a, b) => a - b);
console.log(`blocks tried ${tried}, moved ${moved}; shift median ${mags[mags.length >> 1]?.toFixed(2)} p90 ${mags[Math.floor(mags.length * 0.9)]?.toFixed(2)}`);

// ---------- edges that still stick out beyond the LiDAR: pull them in ----------
const out = {}, grp = {};   // grp: block of each written building (the game skips whole blocks that hold a landmark)
let insets = 0;
const lineX = (p1, d1, p2, d2) => { const den = d1[0] * d2[1] - d1[1] * d2[0]; if (Math.abs(den) < 0.2) return null; const t = ((p2[0] - p1[0]) * d2[1] - (p2[1] - p1[1]) * d2[0]) / den; return [p1[0] + d1[0] * t, p1[1] + d1[1] * t]; };
B.forEach((b, bi) => {
  const [dx, dz] = shift.get(bi) ?? [0, 0];
  if (!inPlay(b.cx, b.cz)) return;
  const p = b.p.map((v, i) => v + (i % 2 ? dz : dx)), n = b.n;
  const blockSet = new Set(blocks.get(find(bi)));
  let changed = dx !== 0 || dz !== 0;
  if (b.h >= 3 && b.mh <= 0.5) {
    const inset = new Float64Array(n);
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, ax = p[i * 2], az = p[i * 2 + 1], bx = p[j * 2], bz = p[j * 2 + 1], L = Math.hypot(bx - ax, bz - az); if (L < 2.5) continue;
      const tx = (bx - ax) / L, tz = (bz - az) / L, nx = tz * b.sg, nz = -tx * b.sg;
      // party wall (another building right outside, moved the same way within its block)? leave it
      const mx = (ax + bx) / 2 + nx * 0.6, mz = (az + bz) / 2 + nz * 0.6;
      let party = false; for (const k of near(mx, mz)) { if (k === bi) continue; const [sx, sz] = shift.get(k) ?? [0, 0]; if (pip(mx - sx, mz - sz, B[k].p)) { party = true; break; } }
      if (party) continue;
      const es = [];
      for (let s = 0.5; s < L - 0.5; s += 0.5) {
        const x = ax + tx * s, z = az + tz * s;
        let e = NaN;
        for (let d = 1.0; d >= -3.0; d -= 0.25) { const h = hiAt(x + nx * d, z + nz * d); if (h < 0) { e = NaN; break; } if (h === 1) { e = d + 0.125; break; } }
        if (!isNaN(e)) es.push(e);
      }
      if (es.length < Math.max(3, (L - 1) / 0.5 * 0.5)) continue;
      es.sort((a, c) => a - c);
      const e = es[Math.floor(es.length * 0.7)];   // the outermost 30% (balconies, cornices) define the line
      if (e < -0.4) inset[i] = Math.min(2.0, -e + 0.3);
    }
    if (inset.some((v) => v > 0)) {
      // each vertex = intersection of its two (possibly moved) neighbouring edge lines
      const L = (i) => { const j = (i + 1) % n, ax = p[i * 2], az = p[i * 2 + 1], bx = p[j * 2], bz = p[j * 2 + 1], len = Math.hypot(bx - ax, bz - az) || 1, tx = (bx - ax) / len, tz = (bz - az) / len, nx = tz * b.sg, nz = -tx * b.sg;
        return { o: [ax - nx * inset[i], az - nz * inset[i]], d: [tx, tz] }; };
      const q = p.slice();
      for (let v = 0; v < n; v++) {
        const i = (v - 1 + n) % n; if (!inset[i] && !inset[v]) continue;
        const a = L(i), c = L(v), x = lineX(a.o, a.d, c.o, c.d);
        if (x) { q[v * 2] = x[0]; q[v * 2 + 1] = x[1]; }
        else { const k = inset[v] ? v : i, e = L(k); const t = (p[v * 2] - e.o[0]) * e.d[0] + (p[v * 2 + 1] - e.o[1]) * e.d[1]; q[v * 2] = e.o[0] + e.d[0] * t; q[v * 2 + 1] = e.o[1] + e.d[1] * t; }
      }
      // sanity: area must stay > 40% of the original
      const area = (r) => { let a = 0; for (let i = 0; i < n; i++) { const j = (i + 1) % n; a += r[i * 2] * r[j * 2 + 1] - r[j * 2] * r[i * 2 + 1]; } return Math.abs(a / 2); };
      if (area(q) > 0.4 * area(p)) { for (let i = 0; i < q.length; i++) p[i] = q[i]; insets++; changed = true; }
    }
  }
  if (changed) { out[b.id] = p.map((v) => Math.round(v * 10)); grp[b.id] = find(bi); }
});
console.log(`buildings written ${Object.keys(out).length} (insets on ${insets})`);

// ---------- heights of the moved buildings, re-measured where they really stand (bake-lidar.mjs's method) ----------
{
  const roofs = JSON.parse(readFileSync('public/world/roofs.json', 'utf8'));
  const pct = (a, q) => a[Math.min(a.length - 1, Math.max(0, Math.floor(q * (a.length - 1))))];
  const edgeDist = (x, z, p) => { let best = Infinity; const n = p.length / 2; for (let i = 0; i < n; i++) { const j = (i + 1) % n; best = Math.min(best, segDist(x, z, p[i * 2], p[i * 2 + 1], p[j * 2], p[j * 2 + 1])); } return best; };
  let changed = 0;
  const diffs = [];
  for (const [id, ring] of Object.entries(out)) {
    const p = ring.map((v) => v / 10);
    let mnx = Infinity, mnz = Infinity, mxx = -Infinity, mxz = -Infinity;
    for (let i = 0; i < p.length; i += 2) { mnx = Math.min(mnx, p[i]); mxx = Math.max(mxx, p[i]); mnz = Math.min(mnz, p[i + 1]); mxz = Math.max(mxz, p[i + 1]); }
    const vals = [];
    for (let z = mnz; z <= mxz; z += 0.5) for (let x = mnx; x <= mxx; x += 0.5) {
      if (!pip(x, z, p) || edgeDist(x, z, p) < 0.6) continue;
      const v = ndAt(x, z); if (!Number.isNaN(v)) vals.push(v);
    }
    if (vals.length < 8) continue;
    vals.sort((a, c) => a - c);
    const roofVals = vals.filter((v) => v > 2);
    if (roofVals.length >= Math.max(8, vals.length * 0.25) && roofVals.length < vals.length) { vals.length = 0; vals.push(...roofVals); }
    const kind = roofs[id]?.k ?? 'flat';
    let h = kind === 'tile' ? pct(vals, 0.18) : pct(vals, 0.55) - 0.2;
    const ridge = pct(vals, 0.96);
    if (!(h > 2)) continue;
    h = Math.min(h, 60);
    const nh = [Math.round(h * 10) / 10, Math.round(Math.max(h, ridge) * 10) / 10];
    if (heights[id]) diffs.push(nh[0] - heights[id][0]);
    heights[id] = nh; changed++;
  }
  diffs.sort((a, c) => a - c);
  console.log(`heights re-measured for ${changed} moved buildings; eave change p10 ${diffs[Math.floor(diffs.length * 0.1)]?.toFixed(2)} median ${diffs[diffs.length >> 1]?.toFixed(2)} p90 ${diffs[Math.floor(diffs.length * 0.9)]?.toFixed(2)}`);
  writeFileSync('public/world/heights.json', JSON.stringify(heights));
}

// ---------- roads: kerbs from the bare earth ----------
const CLS = new Set(['primary', 'secondary', 'tertiary', 'residential', 'unclassified', 'living_street']);
const PINNED = new Set(['Rua Reinaldo Manuel dos Santos']);
const roads = world.roads.map((r) => ({ ...r, q: r.p.map((v) => v / 10), name: r.n >= 0 ? world.names[r.n] : null }));
const movedB = Object.entries(out).map(([id, ring]) => ring.map((v) => v / 10));
const bAt = (x, z) => { for (const k of near(x, z)) { const ring = out[B[k].id] ? out[B[k].id].map((v) => v / 10) : B[k].p; if (pip(x, z, ring)) return true; } return false; };
void movedB;
const segOff = [];   // per road: per segment { nx, nz, off } (kerb midline offset along the segment normal) or null
const widthOut = {};   // roadKey -> width (one for the whole way) or [per segment widths]
let measured = 0, halfOnly = 0;
const med = (a) => { const s = [...a].sort((x, y) => x - y); return s[s.length >> 1]; };
const iqr = (a) => { const s = [...a].sort((x, y) => x - y); return s[Math.floor(s.length * 0.75)] - s[Math.floor(s.length * 0.25)]; };
roads.forEach((r, ri) => {
  segOff[ri] = null;
  if (!r.d || !CLS.has(r.c) || PINNED.has(r.name) || r.br) return;
  const q = r.q, segs = [];
  for (let i = 0; i + 3 < q.length; i += 2) {
    const ax = q[i], az = q[i + 1], bx = q[i + 2], bz = q[i + 3], L = Math.hypot(bx - ax, bz - az);
    const tx = (bx - ax) / (L || 1), tz = (bz - az) / (L || 1), nx = -tz, nz = tx;
    const full = [], half = [];   // [width, offset]
    for (let s = Math.min(2.5, L / 2); s < L - 2; s += 4) {
      const cx = ax + tx * s, cz = az + tz * s; if (!inPlay(cx, cz)) continue;
      // the bare-earth profile across, averaged over 3 m along the road (7 cuts), until a wall
      const wallD = {};
      const prof = (sg) => {
        const h = [];
        for (let d = 0; d <= 9; d += 0.25) {
          if (bAt(cx + nx * sg * d, cz + nz * sg * d)) break;
          let a = 0, k = 0;
          for (let u = -1.5; u <= 1.51; u += 0.5) { const v = dtmAt(cx + nx * sg * d + tx * u, cz + nz * sg * d + tz * u); if (!isNaN(v)) { a += v; k++; } }
          if (k < 4) break;
          h.push(a / k);
        }
        wallD[sg] = h.length < 37 ? (h.length - 1) * 0.25 : 99;
        return h;
      };
      // the kerb = the FIRST sustained rise out from the centre line (mean over the next 1 m minus the last 0.75 m,
      // 6-35 cm, sharp at the step); then the best-placed point of that rise (strongest local step within 0.5 m)
      const side = (sg) => {
        const h = prof(sg);
        const st = (k) => (h[k] + h[k + 1] + h[k + 2] + h[k + 3]) / 4 - (h[k - 3] + h[k - 2] + h[k - 1]) / 3;
        for (let k = 3; k + 4 < h.length; k++) {
          if (st(k) > 0.06 && st(k) < 0.35 && h[k + 1] - h[k - 1] > 0.03) {
            let bk = k; for (let m = k + 1; m <= k + 2 && m + 4 < h.length; m++) if (st(m) > st(bk)) bk = m;
            return bk * 0.25 - 0.125;
          }
        }
        return NaN;
      };
      let kl = side(-1), kr = side(1), isHalf = false;
      if (process.env.DEBUG_AT) { const [qx, qz] = process.env.DEBUG_AT.split(',').map(Number); if (Math.hypot(cx - qx, cz - qz) < 2.5) for (const sg of [-1, 1]) { const h = prof(sg); console.log(`  at ${cx.toFixed(1)},${cz.toFixed(1)} side ${sg} (w0 ${r.w}) k=${sg < 0 ? kl : kr}: ` + h.map((v, i) => `${(i * 0.25).toFixed(2)}:${(v - h[0]).toFixed(2)}`).join(' ')); } }
      // one kerb, a wall with no kerb on the other side: that edge 1.2 m off the wall (no wider than the default)
      if (isNaN(kl) !== isNaN(kr)) {
        const known = isNaN(kl) ? kr : kl, wall = isNaN(kl) ? wallD[-1] : wallD[1];
        if (wall < 20) { const other = Math.min(r.w - known, wall - 1.2); if (other + known >= 3.5) { if (isNaN(kl)) kl = other; else kr = other; isHalf = true; } }
      }
      if (process.env.DEBUG_ROAD && r.name === process.env.DEBUG_ROAD) console.log(`  dbg ${cx.toFixed(1)},${cz.toFixed(1)} kl ${kl} kr ${kr}${isHalf ? ' (half)' : ''}`);
      if (isNaN(kl) || isNaN(kr)) continue;
      const w = kl + kr; if (w < 3 || w > 14) continue;
      (isHalf ? half : full).push([w, (kr - kl) / 2]);
    }
    // this segment's reading: its full samples, else its half ones; consistent or nothing
    const use = full.length >= 2 ? full : half.length >= 2 ? half : null;
    segs.push(use && iqr(use.map((v) => v[0])) <= 1.5 ? { nx, nz, w: med(use.map((v) => v[0])), off: med(use.map((v) => v[1])), n: use.length, half: use === half } : { nx, nz, w: NaN, off: NaN, n: 0 });
  }
  if (!segs.some((g) => g.n)) return;
  measured++; if (segs.every((g) => !g.n || g.half)) halfOnly++;
  // unmeasured segments take the nearest measured neighbour's width (offset 0 = stay on the OSM line)
  const ws = segs.map((g) => g.w);
  for (let k = 0; k < ws.length; k++) if (isNaN(ws[k])) { let best = NaN, bd = 1e9; for (let m = 0; m < ws.length; m++) if (!isNaN(segs[m].w) && Math.abs(m - k) < bd) { bd = Math.abs(m - k); best = segs[m].w; } ws[k] = best; }
  // merge neighbours closer than 0.6 m into runs with one width (fewer splits)
  const cl = ws.map((w) => Math.round(Math.min(12, Math.max(3.5, w)) * 10) / 10);
  for (let k = 1; k < cl.length; k++) if (Math.abs(cl[k] - cl[k - 1]) < 0.6) cl[k] = cl[k - 1];
  widthOut[`${r.p[0]},${r.p[1]},${r.p[r.p.length - 2]},${r.p[r.p.length - 1]}`] = cl.every((w) => w === cl[0]) ? cl[0] : cl;
  segOff[ri] = segs.map((g) => ({ nx: g.nx, nz: g.nz, off: g.n ? Math.max(-2.5, Math.min(2.5, g.off)) : NaN }));
});
{ const cand = roads.filter((r) => r.d && CLS.has(r.c) && !PINNED.has(r.name) && !r.br && r.q.some((v, i) => i % 2 === 0 && inPlay(v, r.q[i + 1]))).length; console.log(`candidate town roads ${cand}, measured ${measured} (${halfOnly} only one-sided)`); }
// node displacements: least squares of d.n = off over the segments touching each node
const acc = new Map();   // key -> [Mxx, Mxz, Mzz, bx, bz]
roads.forEach((r, ri) => {
  const so = segOff[ri]; if (!so) return;
  so.forEach((s, k) => {
    if (isNaN(s.off)) return;
    for (const v of [k, k + 1]) {
      const key = `${r.p[v * 2]},${r.p[v * 2 + 1]}`;
      const a = acc.get(key) ?? acc.set(key, [0, 0, 0, 0, 0]).get(key);
      a[0] += s.nx * s.nx; a[1] += s.nx * s.nz; a[2] += s.nz * s.nz; a[3] += s.nx * s.off; a[4] += s.nz * s.off;
    }
  });
});
// nodes on pinned roads (and bridges) never move
const pinned = new Set();
roads.forEach((r) => { if (PINNED.has(r.name) || r.br) for (let i = 0; i < r.p.length; i += 2) pinned.add(`${r.p[i]},${r.p[i + 1]}`); });
const nodes = {};
const dm = [];
for (const [key, [mxx, mxz, mzz, bx, bz]] of acc) {
  if (pinned.has(key)) continue;
  const l = 0.08, a = mxx + l, c = mzz + l, det = a * c - mxz * mxz; if (det < 1e-6) continue;
  let dx = (c * bx - mxz * bz) / det, dz = (a * bz - mxz * bx) / det;
  const m = Math.hypot(dx, dz); if (m > 2.5) { dx *= 2.5 / m; dz *= 2.5 / m; }
  if (m < 0.1) continue;
  nodes[key] = [Math.round(dx * 10), Math.round(dz * 10)]; dm.push(Math.min(m, 2.5));
}
dm.sort((a, b) => a - b);
console.log(`widths ${Object.keys(widthOut).length} (split ways ${Object.values(widthOut).filter((v) => Array.isArray(v)).length}); nodes moved ${Object.keys(nodes).length} (median ${dm[dm.length >> 1]?.toFixed(2)} m)`);

writeFileSync('public/world/align.json', JSON.stringify({ src: 'DGT LiDAR 2024 50 cm (MDS/MDT), tools/bake-align.mjs', b: out, g: grp, nodes, w: widthOut }));
console.log('wrote public/world/align.json');
