// Bakes DGT LiDAR 2024 (50 cm MDS surface + MDT terrain, EPSG:3763) into game data:
//  - public/world/heights.json : per building [eaveOrRoofHeight, ridgeHeight] above its ground (m)
//  - public/world/dtm.bin + dtm.json : bare-earth altitude grid (2 m) over the near box, Float32 row-major
//  - public/world/trees.json : adds each tree's real height (5th field, dm) from the canopy model
// Source: Direção-Geral do Território, LiDAR 2024 (CC BY 4.0).
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { fromFile } from 'geotiff';
import proj4 from 'proj4';

proj4.defs('EPSG:3763', '+proj=tmerc +lat_0=39.66825833333333 +lon_0=-8.133108333333334 +k=1 +x_0=0 +y_0=0 +ellps=GRS80 +towgs84=0,0,0,0,0,0,0 +units=m +no_defs');
const toTM = proj4('EPSG:4326', 'EPSG:3763');

const world = JSON.parse(readFileSync('public/world/world.json', 'utf8'));
// footprints registered to this LiDAR (tools/bake-align.mjs) when that file exists
try { const al = JSON.parse(readFileSync('public/world/align.json', 'utf8')); for (const b of world.buildings) if (al.b?.[b.id]?.length === b.p.length) b.p = al.b[b.id]; } catch { /* not baked yet */ }
const roofs = JSON.parse(readFileSync('public/world/roofs.json', 'utf8'));
const O = world.origin;
const phi = (O.lat * Math.PI) / 180;
const M_LAT = 111132.92 - 559.82 * Math.cos(2 * phi) + 1.175 * Math.cos(4 * phi);
const M_LON = 111412.84 * Math.cos(phi) - 93.5 * Math.cos(3 * phi);
const toEN = (x, z) => toTM.forward([O.lon + x / M_LON, O.lat - z / M_LAT]);

// ---------- load tiles ----------
const tiles = { MDS: new Map(), MDT: new Map() };
console.log('loading LiDAR tiles…');
for (const f of readdirSync('data/raw/lidar').filter((f) => f.endsWith('.tiff'))) {
  const kind = f.startsWith('MDS') ? 'MDS' : 'MDT';
  const img = await (await fromFile(`data/raw/lidar/${f}`)).getImage();
  const [x0, y0] = img.getBoundingBox();
  const data = (await img.readRasters({ interleave: true })) ;
  tiles[kind].set(`${x0},${y0}`, { x0, y0, w: img.getWidth(), h: img.getHeight(), data: Float32Array.from(data) });
}
console.log(`MDS ${tiles.MDS.size} tiles, MDT ${tiles.MDT.size} tiles`);

function at(kind, E, N) {
  const x0 = Math.floor(E / 1000) * 1000, y0 = Math.floor(N / 1000) * 1000;
  const t = tiles[kind].get(`${x0},${y0}`);
  if (!t) return NaN;
  const c = Math.floor((E - x0) / 0.5), r = Math.floor((y0 + 1000 - N) / 0.5);
  if (c < 0 || r < 0 || c >= t.w || r >= t.h) return NaN;
  const v = t.data[r * t.w + c];
  return v < -100 ? NaN : v;
}
const pct = (a, p) => a[Math.min(a.length - 1, Math.max(0, Math.floor(p * (a.length - 1))))];

function pip(x, z, p) {
  let inside = false;
  for (let i = 0, j = p.length / 2 - 1; i < p.length / 2; j = i++) {
    const xi = p[i * 2], zi = p[i * 2 + 1], xj = p[j * 2], zj = p[j * 2 + 1];
    if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) inside = !inside;
  }
  return inside;
}
function edgeDist(x, z, p) {
  let best = Infinity; const n = p.length / 2;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, ax = p[i * 2], az = p[i * 2 + 1], dx = p[j * 2] - ax, dz = p[j * 2 + 1] - az;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
    best = Math.min(best, Math.hypot(x - ax - dx * t, z - az - dz * t));
  }
  return best;
}

// ---------- buildings ----------
const near = { minx: world.play[0] - 200, minz: world.play[1] - 200, maxx: world.play[2] + 200, maxz: world.play[3] + 200 };
const heights = {};
const ghosts = [];
const polyArea = (p) => { let a = 0; for (let i = 0, n = p.length / 2; i < n; i++) { const j = (i + 1) % n; a += p[i * 2] * p[j * 2 + 1] - p[j * 2] * p[i * 2 + 1]; } return Math.abs(a) / 2; };
let done = 0, tall = 0;
for (const b of world.buildings) {
  const p = b.p.map((v) => v / 10);
  let mnx = Infinity, mnz = Infinity, mxx = -Infinity, mxz = -Infinity;
  for (let i = 0; i < p.length; i += 2) { mnx = Math.min(mnx, p[i]); mxx = Math.max(mxx, p[i]); mnz = Math.min(mnz, p[i + 1]); mxz = Math.max(mxz, p[i + 1]); }
  if (mxx < near.minx || mnx > near.maxx || mxz < near.minz || mnz > near.maxz) continue;
  const vals = [], grounds = [];
  for (let z = mnz; z <= mxz; z += 0.5) for (let x = mnx; x <= mxx; x += 0.5) {
    if (!pip(x, z, p) || edgeDist(x, z, p) < 0.6) continue;
    const [E, N] = toEN(x, z);
    const s = at('MDS', E, N), t = at('MDT', E, N);
    if (Number.isNaN(s) || Number.isNaN(t)) continue;
    vals.push(s - t); grounds.push(t);
  }
  // Small OSM footprints where the LiDAR sees nothing standing (e.g. café terrace enclosures mapped as 1-floor
  // "houses" on the riverfront pavement): the game must not draw them as boxes, nor let them blank the real
  // facade they touch.
  if (vals.length >= 3 && polyArea(p) < 30) {
    const s = [...vals].sort((a, c) => a - c);
    if (pct(s, 0.9) < 1.2) { ghosts.push(b.id); continue; }
  }
  if (vals.length < 8) continue;
  vals.sort((a, c) => a - c);
  // Pombaline blocks (and many others) have a courtyard inside the footprint: those samples are ground level and
  // dragged the eave percentile under 2 m, so the whole block lost its height (e.g. the riverfront row). Measure
  // the roof surface only, when it is a fair share of the footprint.
  const roofVals = vals.filter((v) => v > 2);
  if (roofVals.length >= Math.max(8, vals.length * 0.25) && roofVals.length < vals.length) { vals.length = 0; vals.push(...roofVals); }
  const kind = roofs[b.id]?.k ?? 'flat';
  // Tiled: walls end at the eaves (low percentile of the roof surface); the ridge is the top.
  // Flat: the terrace surface (median; the parapet is added by the renderer).
  let h = kind === 'tile' ? pct(vals, 0.18) : pct(vals, 0.55) - 0.2;
  const ridge = pct(vals, 0.96);
  if (!(h > 2)) continue; // trees, noise, demolished: keep the OSM height
  h = Math.min(h, 60);
  heights[b.id] = [Math.round(h * 10) / 10, Math.round(Math.max(h, ridge) * 10) / 10];
  done++; if (h > 12) tall++;
}
writeFileSync('public/world/heights.json', JSON.stringify(heights));
writeFileSync('public/world/ghosts.json', JSON.stringify(ghosts));
console.log(`ghost footprints (LiDAR sees nothing): ${ghosts.length}`);
console.log(`heights for ${done} buildings (${tall} over 12 m)`);

// ---------- terrain ----------
const STEP = 2;
const nx = Math.floor((near.maxx - near.minx) / STEP) + 1, nz = Math.floor((near.maxz - near.minz) / STEP) + 1;
const dtm = new Float32Array(nx * nz);
let mn = Infinity, mx = -Infinity, holes = 0;
for (let iz = 0; iz < nz; iz++) for (let ix = 0; ix < nx; ix++) {
  const [E, N] = toEN(near.minx + ix * STEP, near.minz + iz * STEP);
  const v = at('MDT', E, N);
  if (Number.isNaN(v)) { dtm[iz * nx + ix] = NaN; holes++; continue; }
  dtm[iz * nx + ix] = v; mn = Math.min(mn, v); mx = Math.max(mx, v);
}
// Fill holes (outside coverage / water voids) with the nearest valid value along the row.
for (let iz = 0; iz < nz; iz++) {
  let last = NaN;
  for (let ix = 0; ix < nx; ix++) { const i = iz * nx + ix; if (Number.isNaN(dtm[i])) dtm[i] = last; else last = dtm[i]; }
  last = NaN;
  for (let ix = nx - 1; ix >= 0; ix--) { const i = iz * nx + ix; if (Number.isNaN(dtm[i])) dtm[i] = last; else last = dtm[i]; }
}
for (let i = 0; i < dtm.length; i++) if (Number.isNaN(dtm[i])) dtm[i] = 0;
writeFileSync('public/world/dtm.bin', Buffer.from(dtm.buffer));
const [E0, N0] = toEN(0, 0);
writeFileSync('public/world/dtm.json', JSON.stringify({
  note: 'Bare-earth altitude (m, PT-TM06 heights) from DGT LiDAR 2024 MDT 50 cm, sampled every `step` m. Float32 row-major, row 0 = minz, col 0 = minx.',
  box: near, step: STEP, nx, nz, min: mn, max: mx, praca: at('MDT', E0, N0), holes,
}, null, 1));
console.log(`dtm ${nx}x${nz} @${STEP} m, altitude ${mn.toFixed(1)}..${mx.toFixed(1)} m, praça ${at('MDT', E0, N0).toFixed(2)} m, holes ${holes}`);

// ---------- trees: real heights from the canopy model ----------
const tj = JSON.parse(readFileSync('public/world/trees.json', 'utf8'));
let withH = 0;
tj.trees = tj.trees.map((t) => {
  const x = t[0] / 10, z = t[1] / 10, r = Math.max(1, t[2] / 10);
  let top = -Infinity;
  for (let dz = -r; dz <= r; dz += 0.5) for (let dx = -r; dx <= r; dx += 0.5) {
    if (dx * dx + dz * dz > r * r) continue;
    const [E, N] = toEN(x + dx, z + dz);
    const s = at('MDS', E, N), g = at('MDT', E, N);
    if (!Number.isNaN(s) && !Number.isNaN(g)) top = Math.max(top, s - g);
  }
  const h = top > 1.5 && top < 40 ? Math.round(top * 10) : 0;
  if (h) withH++;
  return [t[0], t[1], t[2], t[3], h];
});
tj.note = 'x,z,radius in dm; 4th = in pine forest; 5th = height from LiDAR in dm (0 = unknown / too low: likely a bush or lawn)';
writeFileSync('public/world/trees.json', JSON.stringify(tj));
console.log(`trees with LiDAR height: ${withH}/${tj.trees.length}`);
