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

const LIDAR = 'data/raw/lidar';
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
const [PX, PZ] = process.argv.slice(2).map(Number); en(PX, PZ); const PE = gE, PN = gN;
for (const f of readdirSync(LIDAR).filter((f) => f.endsWith('.tiff'))) {
  const kind = f.startsWith('MDS') ? 'MDS' : 'MDT';
  const img = await (await fromFile(`${LIDAR}/${f}`)).getImage();
  const [x0, y0] = img.getBoundingBox();
  if (PE < x0 - 50 || PE > x0 + 1050 || PN < y0 - 50 || PN > y0 + 1050) continue;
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


// ---------- probe: the bare-earth (DTM) and above-ground (DSM-DTM) profile straight across a street ----------
// node tools/kerb-probe.mjs x z headingDeg [halfLen=7]   (heading = the street's direction; the cut runs across it,
// from the left side (-) to the right (+), every 0.25 m, averaged over 1.5 m along the street)
const [px, pz, hd, hl = 7] = process.argv.slice(2).map(Number);
const a = (hd * Math.PI) / 180, tx = Math.sin(a), tz = -Math.cos(a), nx = -tz, nz = tx;
const row = [];
let h0 = null;
for (let d = -hl; d <= hl + 1e-6; d += 0.25) {
  let s = 0, k = 0, b = 0, kb = 0;
  for (let u = -0.75; u <= 0.751; u += 0.25) { const x = px + nx * d + tx * u, z = pz + nz * d + tz * u; const v = dtmAt(x, z); if (!isNaN(v)) { s += v; k++; } const o = ndAt(x, z); if (!isNaN(o)) { b += o; kb++; } }
  const g = k ? s / k : NaN; if (h0 === null && !isNaN(g)) h0 = g;
  row.push(`${d.toFixed(2).padStart(6)} ${(g - h0).toFixed(3).padStart(7)} ${kb ? (b / kb).toFixed(1).padStart(5) : '    -'}`);
}
console.log('  across  ground  above'); console.log(row.join('\n'));
