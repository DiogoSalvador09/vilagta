// Small street trees the crown detector in bake-ortho.mjs misses: young trees in pits along sidewalks and
// the ring of orange trees round the Praça Marquês de Pombal (1-2 m crowns on bright calçada fail its
// "dark, textured canopy" test). Found here as compact infrared blobs (NDVI) on paved ground only:
// sidewalks, plazas, pedestrian streets; never in gardens, lawns or yards, and never where a crown is
// already listed in trees.json (that one has its own LiDAR verdict).
//   node tools/bake-street-trees.mjs            (reads data/raw/ortho; ORTHO_DIR=... to read another copy)
// Writes public/world/street-trees.json: { trees: [[x_dm, z_dm, crownRadius_dm]] }.
import { readFileSync, writeFileSync } from 'node:fs';
import sharp from 'sharp';

const DIR = (process.env.ORTHO_DIR ?? 'data/raw/ortho').replace(/\\/g, '/').replace(/\/?$/, '/');
const world = JSON.parse(readFileSync('public/world/world.json', 'utf8'));
const known = JSON.parse(readFileSync('public/world/trees.json', 'utf8')).trees;
const idx = JSON.parse(readFileSync(DIR + 'index.json', 'utf8'));
const O = world.origin;
const phi = (O.lat * Math.PI) / 180;
const M_LAT = 111132.92 - 559.82 * Math.cos(2 * phi) + 1.175 * Math.cos(4 * phi);
const M_LON = 111412.84 * Math.cos(phi) - 93.5 * Math.cos(3 * phi);
const near = { minx: world.play[0] - 200, minz: world.play[1] - 200, maxx: world.play[2] + 200, maxz: world.play[3] + 200 };

// ---------- where a street tree can stand: paved ground ----------
const dm = (a) => a.map((v) => v / 10);
const pip = (x, z, p) => {
  let inside = false;
  for (let i = 0, j = p.length / 2 - 1; i < p.length / 2; j = i++) {
    const xi = p[i * 2], zi = p[i * 2 + 1], xj = p[j * 2], zj = p[j * 2 + 1];
    if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) inside = !inside;
  }
  return inside;
};
const bbox = (p) => { let a = Infinity, b = Infinity, c = -Infinity, d = -Infinity; for (let i = 0; i < p.length; i += 2) { a = Math.min(a, p[i]); c = Math.max(c, p[i]); b = Math.min(b, p[i + 1]); d = Math.max(d, p[i + 1]); } return [a, b, c, d]; };
const polys = (kinds) => world.areas.filter((a) => kinds.includes(a.k)).map((a) => { const p = dm(a.p); return { p, b: bbox(p) }; });
const inAny = (list, x, z) => list.some(({ p, b }) => x >= b[0] && x <= b[2] && z >= b[1] && z <= b[3] && pip(x, z, p));
const plazas = polys(['plaza']);
const green = polys(['park', 'forest', 'scrub', 'marsh', 'mud', 'field', 'pitch', 'court', 'water', 'sand', 'pool']);
const C = 16, bgrid = new Map(), key = (cx, cz) => cx * 73856093 ^ cz * 19349663;
const buildings = world.buildings.map((b) => { const p = dm(b.p); return { p, b: bbox(p) }; });
buildings.forEach((B, i) => {
  for (let cx = Math.floor(B.b[0] / C); cx <= Math.floor(B.b[2] / C); cx++) for (let cz = Math.floor(B.b[1] / C); cz <= Math.floor(B.b[3] / C); cz++) {
    const k = key(cx, cz); let l = bgrid.get(k); if (!l) bgrid.set(k, (l = [])); l.push(i);
  }
});
/** Distance to the nearest building wall (capped at 6 m); 0 inside. */
function wallDist(x, z) {
  let best = 6;
  for (let cx = Math.floor((x - 6) / C); cx <= Math.floor((x + 6) / C); cx++) for (let cz = Math.floor((z - 6) / C); cz <= Math.floor((z + 6) / C); cz++)
    for (const i of bgrid.get(key(cx, cz)) ?? []) {
      const { p, b } = buildings[i];
      if (x < b[0] - 6 || x > b[2] + 6 || z < b[1] - 6 || z > b[3] + 6) continue;
      if (pip(x, z, p)) return 0;
      for (let k = 0, j = p.length / 2 - 1; k < p.length / 2; j = k++) {
        const ax = p[j * 2], az = p[j * 2 + 1], dx = p[k * 2] - ax, dz = p[k * 2 + 1] - az, L = dx * dx + dz * dz;
        const u = L > 0 ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L)) : 0;
        best = Math.min(best, Math.hypot(x - ax - u * dx, z - az - u * dz));
      }
    }
  return best;
}
// Road centrelines: drivable streets (sidewalk = beyond the asphalt) and pedestrian streets / footways.
const segs = [];
for (const r of world.roads) {
  if (r.c === 'ferry' || r.c === 'track' || r.c === 'path') continue;
  const p = dm(r.p), hw = r.w / 2, drive = r.d === 1;   // width in metres
  for (let i = 0; i + 3 < p.length; i += 2) segs.push({ ax: p[i], az: p[i + 1], bx: p[i + 2], bz: p[i + 3], hw, drive });
}
const SG = 24, sgrid = new Map();
for (const s of segs) {
  for (let cx = Math.floor((Math.min(s.ax, s.bx) - 12) / SG); cx <= Math.floor((Math.max(s.ax, s.bx) + 12) / SG); cx++)
    for (let cz = Math.floor((Math.min(s.az, s.bz) - 12) / SG); cz <= Math.floor((Math.max(s.az, s.bz) + 12) / SG); cz++) {
      const k = key(cx, cz); let l = sgrid.get(k); if (!l) sgrid.set(k, (l = [])); l.push(s);
    }
}
/** Nearest street edge: [distance beyond the asphalt edge (negative = on the asphalt), is drivable]. */
function streetEdge(x, z) {
  let best = Infinity, drive = false;
  for (const s of sgrid.get(key(Math.floor(x / SG), Math.floor(z / SG))) ?? []) {
    const dx = s.bx - s.ax, dz = s.bz - s.az, L = dx * dx + dz * dz;
    const u = L > 0 ? Math.max(0, Math.min(1, ((x - s.ax) * dx + (z - s.az) * dz) / L)) : 0;
    const d = Math.hypot(x - s.ax - u * dx, z - s.az - u * dz) - s.hw;
    if (d < best) { best = d; drive = s.drive; }
  }
  return [best, drive];
}
// Crowns already in trees.json (whatever their LiDAR verdict).
const KC = 8, kgrid = new Map();
for (const t of known) { const k = key(Math.floor(t[0] / 10 / KC), Math.floor(t[1] / 10 / KC)); let l = kgrid.get(k); if (!l) kgrid.set(k, (l = [])); l.push(t); }
function knownNear(x, z, r) {
  for (let cx = Math.floor((x - 10) / KC); cx <= Math.floor((x + 10) / KC); cx++) for (let cz = Math.floor((z - 10) / KC); cz <= Math.floor((z + 10) / KC); cz++)
    for (const t of kgrid.get(key(cx, cz)) ?? []) if (Math.hypot(t[0] / 10 - x, t[1] / 10 - z) < t[2] / 10 + r + 0.6) return true;
  return false;
}

// ---------- blobs of vegetation in the infrared, tile by tile ----------
const T = idx.tilePx;
const t0 = idx.tiles[0];
const tileLon = t0.maxLon - t0.minLon, tileLat = t0.maxLat - t0.minLat;
const mppX = (tileLon * M_LON) / T, mppZ = (tileLat * M_LAT) / T;
const out = [];
const stats = { blobs: 0, size: 0, shape: 0, zone: 0, known: 0, kept: 0 };
for (const t of idx.tiles) {
  const x0 = (t.minLon - O.lon) * M_LON, z0 = (O.lat - t.maxLat) * M_LAT;
  if (x0 > near.maxx || x0 + T * mppX < near.minx || z0 > near.maxz || z0 + T * mppZ < near.minz) continue;
  const irg = (await sharp(DIR + `irg_${t.c}_${t.r}.png`).removeAlpha().raw().toBuffer({ resolveWithObject: true })).data;
  const rgb = (await sharp(DIR + `rgb_${t.c}_${t.r}.png`).removeAlpha().raw().toBuffer({ resolveWithObject: true })).data;
  const veg = new Uint8Array(T * T);
  for (let i = 0; i < T * T; i++) {
    const nir = irg[i * 3], red = irg[i * 3 + 1];
    const ndvi = (nir - red) / (nir + red + 1);
    // green in the infrared, and not a sunlit lawn colour (lawns are bright yellow-green in the photo)
    if (ndvi > 0.2 && nir > 40) veg[i] = 1;
  }
  const lab = new Int32Array(T * T).fill(-1);
  const stack = [];
  for (let s0 = 0; s0 < T * T; s0++) {
    if (!veg[s0] || lab[s0] >= 0) continue;
    // flood fill (8-connected), with moments
    let n = 0, sx = 0, sz = 0, sxx = 0, szz = 0, sxz = 0, edge = false, lum = 0;
    lab[s0] = s0; stack.push(s0);
    while (stack.length) {
      const i = stack.pop(), px = i % T, pz = (i - px) / T;
      n++; sx += px; sz += pz; sxx += px * px; szz += pz * pz; sxz += px * pz;
      lum += rgb[i * 3] * 0.3 + rgb[i * 3 + 1] * 0.59 + rgb[i * 3 + 2] * 0.11;
      if (px === 0 || pz === 0 || px === T - 1 || pz === T - 1) edge = true;
      if (n > 6000) continue; // huge (park, field): stop growing, it is rejected anyway
      for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
        const qx = px + dx, qz = pz + dz;
        if (qx < 0 || qz < 0 || qx >= T || qz >= T) continue;
        const j = qz * T + qx;
        if (veg[j] && lab[j] < 0) { lab[j] = s0; stack.push(j); }
      }
    }
    stats.blobs++;
    const A = n * mppX * mppZ;                     // mÂ²
    if (edge || A < 1.2 || A > 30) { stats.size++; continue; }
    // second moments in metres â†’ equivalent ellipse
    const mx = sx / n, mz = sz / n;
    const cxx = (sxx / n - mx * mx) * mppX * mppX, czz = (szz / n - mz * mz) * mppZ * mppZ, cxz = (sxz / n - mx * mz) * mppX * mppZ;
    const tr = cxx + czz, det = cxx * czz - cxz * cxz, disc = Math.sqrt(Math.max(0, tr * tr / 4 - det));
    const l1 = tr / 2 + disc, l2 = Math.max(1e-6, tr / 2 - disc);
    const a = 2 * Math.sqrt(l1), b = 2 * Math.sqrt(l2);
    const fill = A / (Math.PI * a * b);
    if (a / b > 1.9 || fill < 0.55) { stats.shape++; continue; }   // hedges, verges, planter strips
    const x = x0 + (mx + 0.5) * mppX, z = z0 + (mz + 0.5) * mppZ;
    if (x < near.minx || x > near.maxx || z < near.minz || z > near.maxz) { stats.zone++; continue; }
    const r = Math.sqrt(A / Math.PI);
    // paved ground only: a plaza, or a sidewalk strip beside a street, clear of walls (yards, balconies)
    const [ed, drive] = streetEdge(x, z);
    const onPlaza = inAny(plazas, x, z);
    const onSidewalk = drive ? ed > -0.6 && ed < 4.5 : ed < 3;
    if ((!onPlaza && !onSidewalk) || inAny(green, x, z) || wallDist(x, z) < (onPlaza ? 0.4 : 1.2)) { stats.zone++; continue; }
    if (knownNear(x, z, r)) { stats.known++; continue; }
    // bright = sunlit lawn/weeds patch; crowns are mid-dark in the photo
    if (lum / n > 150) { stats.zone++; continue; }
    out.push([Math.round(x * 10), Math.round(z * 10), Math.round(Math.max(0.8, r) * 10)]);
    stats.kept++;
  }
  console.log(`tile ${t.c},${t.r}: ${out.length} so far`);
}
console.log(stats);
writeFileSync('public/world/street-trees.json', JSON.stringify({ note: 'small street trees found in the 2023 infrared ortho on paved ground (tools/bake-street-trees.mjs): x,z,crown radius in dm', trees: out }));
console.log(`street trees: ${out.length}`);
