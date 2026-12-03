// Reads the DGT 2023 aerial (RGB + infrared, 30 cm) and bakes where the vegetation on the ground really is:
//   public/world/green.png, 1 m/px over the near box (play +- 200 m, same grid as ortho.jpg), RGB:
//     R = lawn signed distance, 128 + 32 * d (d in metres, negative inside a lawn), so bilinear filtering
//         recovers a lawn's edge to a few cm (like the asphalt SDF in the ground masks)
//     G = in and within ~1 m of lawns: lushness, NDVI 0.15..0.65 -> 0..255 (watered and green vs patchy and dry);
//         elsewhere: tree-crown cover (LiDAR-confirmed crowns), where the photo shows canopy, not the ground
//     B = shrub cover: share of the metre that is green and textured outside the tree crowns (undergrowth);
//         0 on roads, paths, paving, pitches, courts, car parks, water and lawns
// A lawn is green in infrared (NDVI) and smooth (mown grass has no crown texture), and never on a building,
// a drivable road, water or natural land (marsh, mud, fields, beach, pine forest, scrub, pitches). Under a
// tree crown the photo cannot see the ground: crown pixels ringed by lawn are filled as lawn, crowns over
// paving stay paving.
//
//   node tools/bake-green.mjs                                   bake public/world/green.png
//   node tools/bake-green.mjs --preview x0 z0 x1 z1 out.png     classification preview of a box (photo | classes)
import { readFileSync, writeFileSync } from 'node:fs';
import sharp from 'sharp';

const world = JSON.parse(readFileSync('public/world/world.json', 'utf8'));
const trees = JSON.parse(readFileSync('public/world/trees.json', 'utf8')).trees;
const idx = JSON.parse(readFileSync('data/raw/ortho/index.json', 'utf8'));
const O = world.origin;
const phi = (O.lat * Math.PI) / 180;
const M_LAT = 111132.92 - 559.82 * Math.cos(2 * phi) + 1.175 * Math.cos(4 * phi);
const M_LON = 111412.84 * Math.cos(phi) - 93.5 * Math.cos(3 * phi);

// ---------- tuning (calibrated on the riverside garden, the marina lawn beds and the praça; see DATA.md)
const G = 0.3;              // classification cell (m) = the photo's resolution
const NDVI_VEG = 0.2;       // green in infrared: crowns, shrubs, watered lawn
// Watered lawn vs wild summer green (measured on smooth green cells, `--stats`): lawns NDVI median 0.41-0.54,
// colour g - max(r, b) -0.05..+0.06; wasteland / verges / dry parks NDVI median 0.18-0.20, colour -0.08..-0.09.
const NDVI_LAWN = 0.3;
const LAWN_TINT = -0.07;    // (g - max(r, b)) / 255 above this: green, not straw or sand
const BED_GREEN = 0.2;      // a drawn bed is lawn when at least this share of its uncovered ground is lawn-green
const BED_DRY = 0.75;       // ...and less than this share is straw / sand / paving
const TEX_R = 2;            // texture window radius in cells (5x5 = 1.5 m)
const SMOOTH_SD = 0.034;    // luminance std-dev below this = mown lawn, above = crowns / shrubs
// Dense shrub / crown tops can be as smooth and green as lawn, but are darker (self-shadowed): smooth green
// cells of shrub masses measured lum median 0.23, lawns 0.30-0.39.
const LAWN_MIN_LUM = 0.25;
const FILL_R = 1.5;         // gaps (tree shadows, a bin) ringed by lawn within this radius are lawn (m)
const RING_IN = 0.3, RING_OUT = 2.0; // a tree whose surrounding ring (m beyond its crown) is...
const RING_LAWN = 0.7;      // ...at least this much lawn stands in the lawn: the edge of its footprint is lawn too
const UNDER_CROWN = 99;     // ...this far in from the crown's edge (all of it: real lawns run to the trunk)
const SEE_R = 0.6;          // any guessed lawn cell must have photo vegetation this close (m)
const HALO = 7;             // the game paves this far round every building (ground/masks.ts)
const VERGE = 3.2;          // ...and this far either side of town roads
// Every final lawn patch is re-checked on the photo cells it doesn't hide under crowns (2023 summer photo):
const PATCH_SEEN = 0.15;    // at least this share of the patch visible (gardens are mostly crowns and shade from above)
const PATCH_LAWN = 0.2;     // at least this share lawn-green
const PATCH_VEG = 0.45;     // at least this share vegetated
const PATCH_PAVE = 0.1;     // at most this share paving-like
const OPEN_R = 0.35;        // specks thinner than ~2x this are dropped (m)
const SMOOTH_R = 0.6;       // final close: lawn edges follow kerbs, not photo noise (m)
const MIN_LAWN = 3;         // smallest lawn kept (m2)
const BED_MAX = 6000;       // OSM park polygons smaller than this are lawn beds (bigger = a whole park)
const BED_PHOTO = 12;       // undrawn beds in squares / promenades: ground vegetation patches at least this big (m2)
const BED_BAND = 1.5;       // photo lawn this close outside a drawn bed is the photo bleeding, not lawn (m)
const ROAD_PAD = 0.3;       // keep lawns this far off the drivable asphalt (m)
// The game lays a 2.4 m calcada slab behind every town kerb (ground/kerbs.ts). In that band only lawn the photo
// itself sees (verges, roundabout islands) or a drawn bed the photo agrees with counts: no guessed fills.
const BAND = 2.2;           // m beyond the road pad (2.5 m from the asphalt edge)
const NO_LAWN = new Set(['marsh', 'mud', 'field', 'sand', 'pitch', 'court', 'track', 'forest', 'scrub', 'water', 'pool', 'parking']);
const NO_SHRUB = new Set(['pitch', 'court', 'track', 'parking', 'pool', 'water']);

// ---------- aerial tiles
const T = idx.tilePx;
const t0 = idx.tiles[0];
const tileLon = t0.maxLon - t0.minLon, tileLat = t0.maxLat - t0.minLat;
const minLon = Math.min(...idx.tiles.map((t) => t.minLon)), maxLat = Math.max(...idx.tiles.map((t) => t.maxLat));
const tiles = new Map();
async function tileAt(c, r) {
  const k = c * 100 + r;
  if (tiles.has(k)) return tiles.get(k);
  const t = idx.tiles.find((q) => q.c === c && q.r === r);
  let v = null;
  if (t) {
    const rgb = await sharp(`data/raw/ortho/rgb_${c}_${r}.png`).removeAlpha().raw().toBuffer();
    const irg = await sharp(`data/raw/ortho/irg_${c}_${r}.png`).removeAlpha().raw().toBuffer();
    v = { ...t, rgb, irg };
  }
  tiles.set(k, v);
  return v;
}
async function preloadFor(x0, z0, x1, z1) {
  for (const [x, z] of [[x0, z0], [x1, z0], [x0, z1], [x1, z1], [(x0 + x1) / 2, (z0 + z1) / 2]]) {
    const lon = O.lon + x / M_LON, lat = O.lat - z / M_LAT;
    await tileAt(Math.floor((lon - minLon) / tileLon), Math.floor((maxLat - lat) / tileLat));
  }
  // every tile the box touches
  const lonA = O.lon + x0 / M_LON, lonB = O.lon + x1 / M_LON, latA = O.lat - z1 / M_LAT, latB = O.lat - z0 / M_LAT;
  for (let c = Math.floor((lonA - minLon) / tileLon); c <= Math.floor((lonB - minLon) / tileLon); c++)
    for (let r = Math.floor((maxLat - latB) / tileLat); r <= Math.floor((maxLat - latA) / tileLat); r++) await tileAt(c, r);
}
/** Photo sample at local metres -> [r, g, b, nir, red] (0..255) or false outside the photos. */
function sample(x, z, out) {
  const lon = O.lon + x / M_LON, lat = O.lat - z / M_LAT;
  const c = Math.floor((lon - minLon) / tileLon), r = Math.floor((maxLat - lat) / tileLat);
  const t = tiles.get(c * 100 + r);
  if (!t) return false;
  const px = Math.min(T - 1, Math.max(0, Math.floor(((lon - t.minLon) / tileLon) * T)));
  const py = Math.min(T - 1, Math.max(0, Math.floor(((t.maxLat - lat) / tileLat) * T)));
  const i = (py * T + px) * 3;
  out[0] = t.rgb[i]; out[1] = t.rgb[i + 1]; out[2] = t.rgb[i + 2]; out[3] = t.irg[i]; out[4] = t.irg[i + 1];
  return true;
}

// ---------- vector data in metres
const dm = (a) => a.map((v) => v / 10);
const bboxOf = (p) => { let a = Infinity, b = Infinity, c = -Infinity, d = -Infinity; for (let i = 0; i < p.length; i += 2) { a = Math.min(a, p[i]); c = Math.max(c, p[i]); b = Math.min(b, p[i + 1]); d = Math.max(d, p[i + 1]); } return [a, b, c, d]; };
// OSM buildings plus the ones only the aerial/LiDAR know (extra-buildings.json, drawn by the game too).
let extraB = [];
try { extraB = JSON.parse(readFileSync('public/world/extra-buildings.json', 'utf8')).buildings; } catch { /* optional */ }
const buildings = [...world.buildings, ...extraB].map((b) => { const p = dm(b.p); return { rings: [p], bb: bboxOf(p) }; });
const areaRings = (a) => [dm(a.p), ...(a.h ?? []).map(dm)];
const noLawnAreas = world.areas.filter((a) => NO_LAWN.has(a.k)).map((a) => ({ rings: areaRings(a), bb: bboxOf(dm(a.p)) }));
const noShrubAreas = world.areas.filter((a) => NO_SHRUB.has(a.k)).map((a) => ({ rings: areaRings(a), bb: bboxOf(dm(a.p)) }));
const ringArea = (p) => { let s = 0; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) s += p[j] * p[i + 1] - p[i] * p[j + 1]; return Math.abs(s) / 2; };
const beds = world.areas.filter((a) => a.k === 'park').map((a) => ({ rings: areaRings(a), bb: bboxOf(dm(a.p)), area: ringArea(dm(a.p)) })).filter((a) => a.area < BED_MAX);
// Paving as OSM draws it (plazas with their lawn holes, pedestrian streets): crowns there stand on paving.
const pavedAreas = world.areas.filter((a) => a.k === 'plaza').map((a) => ({ rings: areaRings(a), bb: bboxOf(dm(a.p)) }));
const waterAreas = world.areas.filter((a) => a.k === 'water' || a.k === 'pool').map((a) => ({ rings: areaRings(a), bb: bboxOf(dm(a.p)) }));
const segs = (filter) => {
  const out = [];
  for (const r of world.roads) {
    if (!filter(r)) continue;
    const p = dm(r.p);
    for (let i = 0; i + 3 < p.length; i += 2) out.push({ ax: p[i], az: p[i + 1], bx: p[i + 2], bz: p[i + 3], hw: r.w / 2 });
  }
  return out;
};
const roadSegs = segs((r) => r.d === 1 && r.c !== 'ferry');                       // asphalt and dirt tracks
const pathSegs = segs((r) => r.d !== 1 && r.c !== 'ferry');                       // footways, paths, cycleways
const pedSegs = segs((r) => r.c === 'pedestrian');
// town roads get a painted 3.2 m verge either side in the game (ground/masks.ts isRuralRoad)
const RURAL = new Set(['primary', 'trunk', 'secondary', 'track']);
const vergeSegs = segs((r) => r.d === 1 && r.c !== 'ferry' && !RURAL.has(r.c));
const inRings = (rings, x, z) => {
  let c = false;
  for (const p of rings) for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) {
    const xi = p[i], zi = p[i + 1], xj = p[j], zj = p[j + 1];
    if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) c = !c;
  }
  return c;
};
/** Watered-lawn colour at one photo sample [r, g, b, nir, red]. */
const isLawnColour = (q) => (q[3] - q[4]) / (q[3] + q[4] + 1) > NDVI_LAWN && (q[1] - Math.max(q[0], q[2])) / 255 > LAWN_TINT;
/** Decide once, for the whole map, which drawn beds are really green (so chunks can't disagree). */
async function acceptBeds(box) {
  const q = new Uint8Array(5);
  let ok = 0;
  for (const b of beds) {
    if (box && !overlaps(b.bb, box[0] - 50, box[1] - 50, box[2] + 50, box[3] + 50)) continue;
    await preloadFor(b.bb[0], b.bb[1], b.bb[2], b.bb[3]);
    // Judge the ground the photo can see: skip points under LiDAR-confirmed crowns, on mapped footpaths (the
    // beds are often drawn across their paths) and in deep shadow (no reliable colour there).
    const cr = crowns.filter((t) => t.x + t.r > b.bb[0] && t.x - t.r < b.bb[2] && t.z + t.r > b.bb[1] && t.z - t.r < b.bb[3]);
    const ps = pathSegs.filter((s) => Math.max(s.ax, s.bx) + s.hw > b.bb[0] && Math.min(s.ax, s.bx) - s.hw < b.bb[2] && Math.max(s.az, s.bz) + s.hw > b.bb[1] && Math.min(s.az, s.bz) - s.hw < b.bb[3]);
    const onPath = (x, z) => ps.some((s) => {
      const dx = s.bx - s.ax, dz = s.bz - s.az, L = dx * dx + dz * dz;
      const u = L > 0 ? Math.max(0, Math.min(1, ((x - s.ax) * dx + (z - s.az) * dz) / L)) : 0;
      return (x - s.ax - u * dx) ** 2 + (z - s.az - u * dz) ** 2 <= (s.hw + 0.3) ** 2;
    });
    let n = 0, g = 0, dry = 0;
    for (let z = b.bb[1] + 0.3; z < b.bb[3]; z += 0.6) for (let x = b.bb[0] + 0.3; x < b.bb[2]; x += 0.6) {
      if (!inRings(b.rings, x, z) || cr.some((t) => (x - t.x) ** 2 + (z - t.z) ** 2 < t.r * t.r) || onPath(x, z) || !sample(x, z, q)) continue;
      if ((q[0] * 0.3 + q[1] * 0.59 + q[2] * 0.11) / 255 < 0.12) continue;
      n++;
      if (isLawnColour(q)) g++;
      else if ((q[3] - q[4]) / (q[3] + q[4] + 1) < NDVI_VEG || (q[1] - Math.max(q[0], q[2])) / 255 < LAWN_TINT) dry++; // straw, sand, paving
    }
    b.green = n ? g / n : 0;
    b.dry = n ? dry / n : 0;
    b.seen = n;
    // Mapped by hand as a lawn: only a hint, and only where the photo can see enough of it to agree. Summer
    // lawns are patchy: the riverside beds measured 23-42% lawn-green / 51-62% yellowed, a dry park 11% / 85%.
    // A bed only lends its outline: its cells still need the photo's vegetation (classify).
    b.ok = n >= 20 && b.green >= BED_GREEN && b.dry < BED_DRY;
    if (process.env.BEDS) console.log(`bed ${b.bb.map((v) => v.toFixed(0)).join(',')} area ${b.area.toFixed(0)} seen ${n} green ${b.green.toFixed(2)} dry ${b.dry.toFixed(2)} -> ${b.ok ? 'LAWN' : 'no'}`);
    ok += b.ok ? 1 : 0;
  }
  return ok;
}
// Tree crowns that LiDAR confirms (>= 1.8 m): their pixels are canopy, not shrubs.
const crowns = trees.filter((t) => !(t.length > 4 && t[4] < 18)).map((t) => ({ x: t[0] / 10, z: t[1] / 10, r: t[2] / 10 }));

// ---------- raster helpers on a chunk grid
function fillRings(mask, gw, gh, x0, z0, rings, val) {
  let mnz = Infinity, mxz = -Infinity;
  for (const p of rings) for (let i = 1; i < p.length; i += 2) { mnz = Math.min(mnz, p[i]); mxz = Math.max(mxz, p[i]); }
  const r0 = Math.max(0, Math.floor((mnz - z0) / G)), r1 = Math.min(gh - 1, Math.ceil((mxz - z0) / G));
  const xs = [];
  for (let r = r0; r <= r1; r++) {
    const z = z0 + (r + 0.5) * G;
    xs.length = 0;
    for (const p of rings) {
      const n = p.length / 2;
      for (let i = 0, j = n - 1; i < n; j = i++) {
        const zi = p[i * 2 + 1], zj = p[j * 2 + 1];
        if ((zi > z) !== (zj > z)) xs.push(p[i * 2] + ((p[j * 2] - p[i * 2]) * (z - zi)) / (zj - zi));
      }
    }
    xs.sort((a, b) => a - b);
    for (let k = 0; k + 1 < xs.length; k += 2) {
      const c0 = Math.max(0, Math.ceil((xs[k] - x0) / G - 0.5)), c1 = Math.min(gw - 1, Math.floor((xs[k + 1] - x0) / G - 0.5));
      for (let c = c0; c <= c1; c++) mask[r * gw + c] = val;
    }
  }
}
function strokeSegs(mask, gw, gh, x0, z0, list, pad, val) {
  for (const s of list) {
    const R = s.hw + pad;
    const c0 = Math.max(0, Math.floor((Math.min(s.ax, s.bx) - R - x0) / G)), c1 = Math.min(gw - 1, Math.ceil((Math.max(s.ax, s.bx) + R - x0) / G));
    const r0 = Math.max(0, Math.floor((Math.min(s.az, s.bz) - R - z0) / G)), r1 = Math.min(gh - 1, Math.ceil((Math.max(s.az, s.bz) + R - z0) / G));
    if (c0 > c1 || r0 > r1) continue;
    const dx = s.bx - s.ax, dz = s.bz - s.az, L = dx * dx + dz * dz;
    for (let r = r0; r <= r1; r++) {
      const z = z0 + (r + 0.5) * G;
      for (let c = c0; c <= c1; c++) {
        const x = x0 + (c + 0.5) * G;
        const u = L > 0 ? Math.max(0, Math.min(1, ((x - s.ax) * dx + (z - s.az) * dz) / L)) : 0;
        const ex = x - s.ax - u * dx, ez = z - s.az - u * dz;
        if (ex * ex + ez * ez <= R * R) mask[r * gw + c] = val;
      }
    }
  }
}
const overlaps = (bb, x0, z0, x1, z1) => bb[2] >= x0 && bb[0] <= x1 && bb[3] >= z0 && bb[1] <= z1;

/** Exact squared Euclidean distance transform (Felzenszwalb) to the cells where `src` is set; in cell units. */
function edt(src, gw, gh) {
  const INF = 1e20, n = Math.max(gw, gh);
  const f = new Float64Array(n), d = new Float64Array(n), v = new Int32Array(n), zz = new Float64Array(n + 1);
  const out = new Float64Array(gw * gh);
  const pass = (len) => {
    let k = 0; v[0] = 0; zz[0] = -INF; zz[1] = INF;
    for (let q = 1; q < len; q++) {
      let s = ((f[q] + q * q) - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]);
      while (s <= zz[k]) { k--; s = ((f[q] + q * q) - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]); }
      k++; v[k] = q; zz[k] = s; zz[k + 1] = INF;
    }
    k = 0;
    for (let q = 0; q < len; q++) { while (zz[k + 1] < q) k++; d[q] = (q - v[k]) * (q - v[k]) + f[v[k]]; }
  };
  for (let x = 0; x < gw; x++) {
    for (let y = 0; y < gh; y++) f[y] = src[y * gw + x] ? 0 : INF;
    pass(gh);
    for (let y = 0; y < gh; y++) out[y * gw + x] = d[y];
  }
  for (let y = 0; y < gh; y++) {
    for (let x = 0; x < gw; x++) f[x] = out[y * gw + x];
    pass(gw);
    for (let x = 0; x < gw; x++) out[y * gw + x] = d[x];
  }
  return out;
}
const not = (m) => { const o = new Uint8Array(m.length); for (let i = 0; i < m.length; i++) o[i] = m[i] ? 0 : 1; return o; };
/** Dilate / erode a binary mask by a disc of radius r metres. */
function dilate(m, gw, gh, r) { const d = edt(m, gw, gh), R2 = (r / G) ** 2, o = new Uint8Array(m.length); for (let i = 0; i < m.length; i++) o[i] = d[i] <= R2 ? 1 : 0; return o; }
function erode(m, gw, gh, r) { return not(dilate(not(m), gw, gh, r)); }

/** Drop 4-connected components smaller than minCells. */
function dropSmall(m, gw, gh, minCells) {
  const seen = new Uint8Array(m.length), stack = new Int32Array(m.length), comp = [];
  for (let i = 0; i < m.length; i++) {
    if (!m[i] || seen[i]) continue;
    let sp = 0; stack[sp++] = i; seen[i] = 1; comp.length = 0;
    while (sp) {
      const j = stack[--sp]; comp.push(j);
      const x = j % gw, y = (j - x) / gw;
      if (x > 0 && m[j - 1] && !seen[j - 1]) { seen[j - 1] = 1; stack[sp++] = j - 1; }
      if (x < gw - 1 && m[j + 1] && !seen[j + 1]) { seen[j + 1] = 1; stack[sp++] = j + 1; }
      if (y > 0 && m[j - gw] && !seen[j - gw]) { seen[j - gw] = 1; stack[sp++] = j - gw; }
      if (y < gh - 1 && m[j + gw] && !seen[j + gw]) { seen[j + gw] = 1; stack[sp++] = j + gw; }
    }
    if (comp.length < minCells) for (const j of comp) m[j] = 0;
  }
}

/**
 * Classify a box (metres). Returns per-cell layers on a G grid:
 * lawn (final), lawn0 (seen), veg, smooth, shrub, building, road, water, noLawn, sdf (metres, <0 inside lawn), ndvi.
 */
async function classify(x0, z0, x1, z1) {
  const gw = Math.ceil((x1 - x0) / G), gh = Math.ceil((z1 - z0) / G), N = gw * gh;
  await preloadFor(x0, z0, x1, z1);
  const ndvi = new Float32Array(N), lum = new Float32Array(N), seen = new Uint8Array(N);
  const rgb = new Uint8Array(N * 3);
  const q = new Uint8Array(5);
  for (let r = 0; r < gh; r++) for (let c = 0; c < gw; c++) {
    const i = r * gw + c;
    if (!sample(x0 + (c + 0.5) * G, z0 + (r + 0.5) * G, q)) continue;
    seen[i] = 1;
    rgb[i * 3] = q[0]; rgb[i * 3 + 1] = q[1]; rgb[i * 3 + 2] = q[2];
    ndvi[i] = (q[3] - q[4]) / (q[3] + q[4] + 1);
    lum[i] = (q[0] * 0.3 + q[1] * 0.59 + q[2] * 0.11) / 255;
  }
  // local luminance std-dev (box window via integral images)
  const S = new Float64Array((gw + 1) * (gh + 1)), S2 = new Float64Array((gw + 1) * (gh + 1));
  for (let r = 0; r < gh; r++) {
    let a = 0, b = 0;
    for (let c = 0; c < gw; c++) {
      const v = lum[r * gw + c]; a += v; b += v * v;
      S[(r + 1) * (gw + 1) + c + 1] = S[r * (gw + 1) + c + 1] + a;
      S2[(r + 1) * (gw + 1) + c + 1] = S2[r * (gw + 1) + c + 1] + b;
    }
  }
  const sd = new Float32Array(N), mean = new Float32Array(N);
  for (let r = 0; r < gh; r++) for (let c = 0; c < gw; c++) {
    const ra = Math.max(0, r - TEX_R), rb = Math.min(gh, r + TEX_R + 1), ca = Math.max(0, c - TEX_R), cb = Math.min(gw, c + TEX_R + 1);
    const n = (rb - ra) * (cb - ca), W1 = gw + 1;
    const s = S[rb * W1 + cb] - S[ra * W1 + cb] - S[rb * W1 + ca] + S[ra * W1 + ca];
    const s2 = S2[rb * W1 + cb] - S2[ra * W1 + cb] - S2[rb * W1 + ca] + S2[ra * W1 + ca];
    const m = s / n; mean[r * gw + c] = m; sd[r * gw + c] = Math.sqrt(Math.max(0, s2 / n - m * m));
  }
  const building = new Uint8Array(N), road = new Uint8Array(N), water = new Uint8Array(N), noLawn = new Uint8Array(N), path = new Uint8Array(N), crown = new Uint8Array(N);
  const noShrub = new Uint8Array(N);
  for (const b of buildings) if (overlaps(b.bb, x0, z0, x1, z1)) fillRings(building, gw, gh, x0, z0, b.rings, 1);
  for (const a of noLawnAreas) if (overlaps(a.bb, x0, z0, x1, z1)) fillRings(noLawn, gw, gh, x0, z0, a.rings, 1);
  for (const a of noShrubAreas) if (overlaps(a.bb, x0, z0, x1, z1)) fillRings(noShrub, gw, gh, x0, z0, a.rings, 1);
  for (const a of waterAreas) if (overlaps(a.bb, x0, z0, x1, z1)) fillRings(water, gw, gh, x0, z0, a.rings, 1);
  strokeSegs(road, gw, gh, x0, z0, roadSegs, ROAD_PAD, 1);
  strokeSegs(path, gw, gh, x0, z0, pathSegs, 0, 1);
  // The core of every mapped footway is never lawn, whatever the photo says (widths are mostly a 2.4 m
  // default and lines sit up to half a metre off: the outer half-metre is the photo's call).
  const pathCore = new Uint8Array(N);
  strokeSegs(pathCore, gw, gh, x0, z0, pathSegs.map((s) => ({ ...s, hw: Math.max(0.4, s.hw - 0.5) })), 0, 1);
  for (const t of crowns) {
    if (t.x + t.r < x0 || t.x - t.r > x1 || t.z + t.r < z0 || t.z - t.r > z1) continue;
    const c0 = Math.max(0, Math.floor((t.x - t.r - x0) / G)), c1 = Math.min(gw - 1, Math.ceil((t.x + t.r - x0) / G));
    const r0 = Math.max(0, Math.floor((t.z - t.r - z0) / G)), r1 = Math.min(gh - 1, Math.ceil((t.z + t.r - z0) / G));
    for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) {
      const dx = x0 + (c + 0.5) * G - t.x, dz = z0 + (r + 0.5) * G - t.z;
      if (dx * dx + dz * dz <= t.r * t.r) crown[r * gw + c] = 1;
    }
  }
  const banned = new Uint8Array(N);
  for (let i = 0; i < N; i++) banned[i] = building[i] | road[i] | water[i] | noLawn[i] | (seen[i] ? 0 : 1);
  // building edges: a lawn never touches a wall closer than half a cell (photos lean)
  const nearBuilding = dilate(building, gw, gh, 0.45);
  const band = dilate(road, gw, gh, BAND);
  const veg = new Uint8Array(N), smooth = new Uint8Array(N), lawn0 = new Uint8Array(N), shrub = new Uint8Array(N);
  const pave = new Uint8Array(N), lawnCol = new Uint8Array(N), vegGround = new Uint8Array(N);
  for (let i = 0; i < N; i++) {
    veg[i] = seen[i] && ndvi[i] > NDVI_VEG ? 1 : 0;
    vegGround[i] = veg[i] && !crown[i] ? 1 : 0;
    smooth[i] = sd[i] < SMOOTH_SD && mean[i] > LAWN_MIN_LUM ? 1 : 0;
    const R = rgb[i * 3], Gc = rgb[i * 3 + 1], B = rgb[i * 3 + 2];
    const tint = (Gc - Math.max(R, B)) / 255;
    const chroma = (Math.max(R, Gc, B) - Math.min(R, Gc, B)) / 255;
    lawnCol[i] = seen[i] && ndvi[i] > NDVI_LAWN && tint > LAWN_TINT ? 1 : 0;
    // no vegetation signal and grey / white stone, brick or bare earth: paving, a path, dirt, a roof
    pave[i] = seen[i] && !crown[i] && lum[i] >= 0.12 && ((ndvi[i] < 0.1 && (chroma < 0.12 || R > Gc + 18)) || (ndvi[i] < 0.15 && lum[i] > 0.55)) ? 1 : 0;
    lawn0[i] = lawnCol[i] && smooth[i] && !crown[i] && !banned[i] && !nearBuilding[i] ? 1 : 0;
    shrub[i] = veg[i] && !smooth[i] && !crown[i] && !building[i] && !road[i] && !water[i] && !path[i] && !noShrub[i] ? 1 : 0;
  }
  // Drawn lawn beds (OSM parks small enough to be beds, green in the photo) and drawn paving.
  const bed = new Uint8Array(N), paved = new Uint8Array(N);
  for (const b of beds) if (b.ok && overlaps(b.bb, x0, z0, x1, z1)) fillRings(bed, gw, gh, x0, z0, b.rings, 1);
  for (const a of pavedAreas) if (overlaps(a.bb, x0, z0, x1, z1)) fillRings(paved, gw, gh, x0, z0, a.rings, 1);
  strokeSegs(paved, gw, gh, x0, z0, pedSegs, 0, 1);
  for (let i = 0; i < N; i++) {
    if (paved[i]) shrub[i] = 0;
    // In the sidewalk band a drawn bed only counts where the photo sees open green ground.
    if (bed[i] && band[i] && !(ndvi[i] > NDVI_VEG && !crown[i])) bed[i] = 0;
  }
  // What the game paves (ground/masks.ts): a halo round every building, the 3.2 m verges of town roads,
  // plazas, pedestrian streets and footways. There only lawn the photo itself sees right there counts.
  const toBuilding = edt(building, gw, gh), halo2 = (HALO / G) ** 2;
  const verge = new Uint8Array(N);
  strokeSegs(verge, gw, gh, x0, z0, vergeSegs, VERGE, 1);
  const gamePaved = new Uint8Array(N);
  for (let i = 0; i < N; i++) gamePaved[i] = toBuilding[i] <= halo2 || verge[i] || paved[i] || path[i] ? 1 : 0;
  // open: drop specks and one-cell bridges -> the lawn actually seen
  const lawn = dilate(erode(lawn0, gw, gh, OPEN_R), gw, gh, OPEN_R);
  for (let i = 0; i < N; i++) lawn[i] &= lawn0[i];
  const nearSeen = dilate(lawn, gw, gh, SEE_R);       // the photo sees lawn within SEE_R
  const seeVeg = dilate(vegGround, gw, gh, SEE_R);    // the photo sees ground vegetation within SEE_R
  const allowed = (i) => !banned[i] && !nearBuilding[i];
  // A guessed lawn cell (a gap, a bed's outline, a smoothing notch): never on anything that looks paved, never
  // on a path, always with ground vegetation in sight, and on what the game paves only right next to seen lawn.
  const guessOk = (i) => allowed(i) && !pave[i] && !path[i] && !paved[i] && seeVeg[i] && (!gamePaved[i] || nearSeen[i]);
  // Inside a drawn bed the photo agreed with, the ground under the crowns is the bed's lawn too (the riverside
  // gardens on Av. da República: lawn right up to the trunks, checked on Google's 3D tiles).
  const bedOk = (i) => allowed(i) && !pave[i] && !path[i] && !paved[i] && (seeVeg[i] || crown[i]) && (!gamePaved[i] || nearSeen[i]);
  // Small gaps ringed by lawn (a tree's shadow, a bin, a lamp base) are lawn.
  const closed = erode(dilate(lawn, gw, gh, FILL_R), gw, gh, FILL_R);
  for (let i = 0; i < N; i++) if (closed[i] && !lawn[i] && !band[i] && ndvi[i] > NDVI_VEG && guessOk(i)) lawn[i] = 1;
  // Drawn beds lend their (kerb-straight) outline where the photo agrees: photo lawn just outside a bed is
  // misregistration; inside, the bed's cells are lawn where the ground is green or patchy-dry, never paving.
  const toBed = edt(bed, gw, gh), band2 = (BED_BAND / G) ** 2;
  for (let i = 0; i < N; i++) {
    if (bed[i]) { if (!lawn[i] && bedOk(i)) lawn[i] = 1; }
    else if (lawn[i] && toBed[i] <= band2) lawn[i] = 0;
  }
  // Planted beds the map doesn't draw (the lawn beds along the Av. da República promenade, lawn with a few
  // shrubs and palms: checked on Google's 3D tiles): inside squares and promenades, a patch of vegetation the
  // photo sees on the ground (not a crown: trees over the calçada never make a bed) of at least BED_PHOTO m2,
  // closed over its shrubs and with the crowns it rings filled in, is lawn.
  {
    const seed = new Uint8Array(N);
    for (let i = 0; i < N; i++) seed[i] = paved[i] && vegGround[i] && !path[i] && !banned[i] ? 1 : 0;
    dropSmall(seed, gw, gh, Math.round(BED_PHOTO / (G * G)));
    const pb = erode(dilate(seed, gw, gh, 0.9), gw, gh, 0.9);
    // fill holes: background components that don't reach the chunk border and are small (a palm, a shrub)
    const seenH = new Uint8Array(N), stack = new Int32Array(N), comp = [];
    for (let i = 0; i < N; i++) {
      if (pb[i] || seenH[i]) continue;
      let sp = 0, border = false; stack[sp++] = i; seenH[i] = 1; comp.length = 0;
      while (sp) {
        const j = stack[--sp]; comp.push(j);
        const x = j % gw, y = (j - x) / gw;
        if (x === 0 || y === 0 || x === gw - 1 || y === gh - 1) border = true;
        if (x > 0 && !pb[j - 1] && !seenH[j - 1]) { seenH[j - 1] = 1; stack[sp++] = j - 1; }
        if (x < gw - 1 && !pb[j + 1] && !seenH[j + 1]) { seenH[j + 1] = 1; stack[sp++] = j + 1; }
        if (y > 0 && !pb[j - gw] && !seenH[j - gw]) { seenH[j - gw] = 1; stack[sp++] = j - gw; }
        if (y < gh - 1 && !pb[j + gw] && !seenH[j + gw]) { seenH[j + gw] = 1; stack[sp++] = j + gw; }
      }
      if (!border && comp.length * G * G < 40) for (const j of comp) pb[j] = 1;
    }
    for (let i = 0; i < N; i++) if (pb[i] && paved[i] && !lawn[i] && allowed(i) && !pave[i] && !path[i]) { lawn[i] = 1; bed[i] = 1; }
  }
  // Under a crown the photo can't see the ground. A tree whose visible surroundings are lawn stands in the lawn
  // (the lawn runs to the trunk: riverside gardens, roundabouts); a tree ringed by paving or bare earth (a street
  // tree, a dry park) keeps what is around it. Other crowns in the ring abstain until they are decided (second
  // pass), so the middle of a clump follows its edge.
  const near = crowns.filter((t) => t.x + t.r > x0 && t.x - t.r < x1 && t.z + t.r > z0 && t.z - t.r < z1);
  const done = new Uint8Array(near.length);
  for (let pass = 0; pass < 2; pass++) {
    const fill = [];
    near.forEach((t, k) => {
      if (done[k]) return;
      const R1 = t.r + RING_IN, R2 = t.r + RING_OUT;
      const c0 = Math.max(0, Math.floor((t.x - R2 - x0) / G)), c1 = Math.min(gw - 1, Math.ceil((t.x + R2 - x0) / G));
      const r0 = Math.max(0, Math.floor((t.z - R2 - z0) / G)), r1 = Math.min(gh - 1, Math.ceil((t.z + R2 - z0) / G));
      let ring = 0, ringLawn = 0, all = 0;
      for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) {
        const dx = x0 + (c + 0.5) * G - t.x, dz = z0 + (r + 0.5) * G - t.z, d2 = dx * dx + dz * dz;
        if (d2 < R1 * R1 || d2 > R2 * R2) continue;
        const i = r * gw + c;
        if (banned[i] && !water[i]) continue;   // walls and roads around don't vote; water votes "not lawn"
        all++;
        if (crown[i] && !lawn[i]) continue;     // an undecided neighbouring crown abstains
        ring++; ringLawn += lawn[i];
      }
      // ...but a crown deep in a grove, whose ring is mostly other crowns, is not decided by the few canopy gaps
      // between them (pine groves on sand: the gaps look like lawn from above)
      if (ring >= 12 && ring >= 0.4 * all && ringLawn / ring >= RING_LAWN) { fill.push(t); done[k] = 1; }
    });
    for (const t of fill) {
      const c0 = Math.max(0, Math.floor((t.x - t.r - x0) / G)), c1 = Math.min(gw - 1, Math.ceil((t.x + t.r - x0) / G));
      const r0 = Math.max(0, Math.floor((t.z - t.r - z0) / G)), r1 = Math.min(gh - 1, Math.ceil((t.z + t.r - z0) / G));
      const rIn = Math.max(0, t.r - UNDER_CROWN);
      for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) {
        const i = r * gw + c, dx = x0 + (c + 0.5) * G - t.x, dz = z0 + (r + 0.5) * G - t.z, d2 = dx * dx + dz * dz;
        if (d2 <= t.r * t.r && d2 >= rIn * rIn && allowed(i) && !pave[i] && !path[i] && !paved[i] && !band[i] && (!gamePaved[i] || nearSeen[i])) lawn[i] = 1;
      }
    }
  }
  // Final shape: close small notches (only over green or drawn lawn), open away slivers, drop crumbs.
  const sm = erode(dilate(lawn, gw, gh, SMOOTH_R), gw, gh, SMOOTH_R);
  for (let i = 0; i < N; i++) if (sm[i] && !lawn[i] && (band[i] ? bed[i] : bed[i] || ndvi[i] > NDVI_VEG) && guessOk(i)) lawn[i] = 1;
  const op = dilate(erode(lawn, gw, gh, OPEN_R), gw, gh, OPEN_R);
  for (let i = 0; i < N; i++) { lawn[i] &= op[i]; if (path[i] && !lawn0[i]) lawn[i] = 0; if (pave[i] || pathCore[i]) lawn[i] = 0; }
  dropSmall(lawn, gw, gh, Math.round(MIN_LAWN / (G * G)));
  // Last check, per patch, on what the photo can see of it: mostly visible, green enough, vegetated, no paving.
  // (The same thresholds tools/audit-green.mjs checks the baked map against.)
  {
    const seenC = new Uint8Array(N), stack = new Int32Array(N), comp = [];
    for (let i = 0; i < N; i++) {
      if (!lawn[i] || seenC[i]) continue;
      let sp = 0; stack[sp++] = i; seenC[i] = 1; comp.length = 0;
      while (sp) {
        const j = stack[--sp]; comp.push(j);
        const x = j % gw, y = (j - x) / gw;
        if (x > 0 && lawn[j - 1] && !seenC[j - 1]) { seenC[j - 1] = 1; stack[sp++] = j - 1; }
        if (x < gw - 1 && lawn[j + 1] && !seenC[j + 1]) { seenC[j + 1] = 1; stack[sp++] = j + 1; }
        if (y > 0 && lawn[j - gw] && !seenC[j - gw]) { seenC[j - gw] = 1; stack[sp++] = j - gw; }
        if (y < gh - 1 && lawn[j + gw] && !seenC[j + gw]) { seenC[j + gw] = 1; stack[sp++] = j + gw; }
      }
      let vis = 0, lc = 0, vg = 0, pv = 0, open = 0;
      for (const j of comp) {
        if (crown[j]) continue;
        open++;
        if (lum[j] < 0.12) continue;
        vis++; lc += lawnCol[j]; vg += veg[j]; pv += pave[j];
      }
      // a small patch ringed by crowns is a gap in a canopy seen from above (pine groves on sand), not a lawn
      let edge = 0, edgeCrown = 0;
      if (comp.length * G * G < 25) for (const j of comp) {
        const x = j % gw, y = (j - x) / gw;
        for (const q of [x > 0 ? j - 1 : -1, x < gw - 1 ? j + 1 : -1, y > 0 ? j - gw : -1, y < gh - 1 ? j + gw : -1]) {
          if (q < 0 || lawn[q]) continue;
          edge++; edgeCrown += crown[q];
        }
      }
      const canopyGap = edge > 0 && edgeCrown > 0.6 * edge;
      // what lies under crowns was decided by the trees' rings; the rest must be mostly visible
      const ok = !canopyGap && vis >= 20 && vis >= PATCH_SEEN * open && lc >= PATCH_LAWN * vis && vg >= PATCH_VEG * vis && pv <= PATCH_PAVE * vis;
      if (!ok) for (const j of comp) lawn[j] = 0;
    }
  }
  // signed distance (metres): negative inside
  const dIn = edt(not(lawn), gw, gh), dOut = edt(lawn, gw, gh);
  const sdf = new Float32Array(N);
  for (let i = 0; i < N; i++) sdf[i] = lawn[i] ? -(Math.sqrt(dIn[i]) - 0.5) * G : (Math.sqrt(dOut[i]) - 0.5) * G;
  for (let i = 0; i < N; i++) if (lawn[i]) shrub[i] = 0;
  return { gw, gh, x0, z0, rgb, ndvi, lum, sd, seen, veg, smooth, lawn0, lawn, shrub, building, road, water, noLawn, path, crown, sdf, bed, paved, band };
}

// ---------- preview
const OSM_COL = { park: [70, 140, 60], pitch: [60, 150, 90], plaza: [215, 200, 170], parking: [120, 120, 130], forest: [40, 90, 40], scrub: [120, 130, 70], field: [170, 160, 90], marsh: [90, 120, 100], mud: [120, 100, 80], sand: [230, 210, 160], industrial: [150, 130, 150], court: [190, 120, 90], track: [190, 120, 90], water: [40, 60, 120], pool: [60, 140, 200] };
const AREA_ORDER = ['field', 'forest', 'scrub', 'marsh', 'mud', 'sand', 'industrial', 'park', 'plaza', 'parking', 'pitch', 'court', 'track', 'water', 'pool'];
async function preview(x0, z0, x1, z1, out) {
  await acceptBeds([x0, z0, x1, z1]);
  const C = await classify(x0, z0, x1, z1);
  const { gw, gh } = C;
  // what the game paints from OSM (same order as src/world/ground/masks.ts)
  const osm = new Uint8Array(gw * gh); // index+1 into AREA_ORDER
  AREA_ORDER.forEach((k, ki) => {
    for (const a of world.areas) if (a.k === k) { const rings = areaRings(a); const bb = bboxOf(rings[0]); if (overlaps(bb, x0, z0, x1, z1)) fillRings(osm, gw, gh, x0, z0, rings, ki + 1); }
  });
  const W3 = gw * 3;
  const img = Buffer.alloc(W3 * gh * 3);
  for (let r = 0; r < gh; r++) for (let c = 0; c < gw; c++) {
    const i = r * gw + c, o = (r * W3 + c) * 3, o2 = (r * W3 + 2 * gw + c) * 3, o3 = (r * W3 + gw + c) * 3;
    img[o] = C.rgb[i * 3]; img[o + 1] = C.rgb[i * 3 + 1]; img[o + 2] = C.rgb[i * 3 + 2];
    let oc = osm[i] ? OSM_COL[AREA_ORDER[osm[i] - 1]] : [150, 150, 150];
    if (C.building[i]) oc = [150, 50, 50]; else if (C.road[i]) oc = [60, 60, 66]; else if (C.path[i]) oc = [245, 245, 245];
    img[o3] = oc[0]; img[o3 + 1] = oc[1]; img[o3 + 2] = oc[2];
    const l = C.lum[i] * 255 * 0.55;
    let col = [l, l, l];
    if (C.building[i]) col = [90 + l * 0.3, 40, 40];
    else if (C.water[i]) col = [30, 50, 110];
    else if (C.road[i]) col = [70, 70, 78];
    else if (C.noLawn[i] && C.veg[i]) col = [120, 110, 40];
    if (C.lawn[i]) col = C.bed[i] ? [40, 170, 60] : C.lawn0[i] ? [90, 240, 90] : [170, 255, 160];
    else if (C.shrub[i]) col = [30, 120, 50];
    else if (C.veg[i] && C.crown[i]) col = [20, 70, 30];
    else if (C.band[i] && !C.road[i]) col = [col[0] * 0.8, col[1] * 0.85, Math.min(255, col[2] * 1.3 + 25)];
    img[o2] = col[0]; img[o2 + 1] = col[1]; img[o2 + 2] = col[2];
  }
  await sharp(img, { raw: { width: W3, height: gh, channels: 3 } }).png().toFile(out);
  let nl = 0, nv = 0; for (let i = 0; i < gw * gh; i++) { nl += C.lawn[i]; nv += C.veg[i]; }
  console.log(`${out}: ${W3}x${gh}, lawn ${(nl * G * G).toFixed(0)} m2, green ${(nv * G * G).toFixed(0)} m2`);
}

// ---------- bake
async function bake() {
  const near = { minx: world.play[0] - 200, minz: world.play[1] - 200, maxx: world.play[2] + 200, maxz: world.play[3] + 200 };
  const W = Math.ceil(near.maxx - near.minx), H = Math.ceil(near.maxz - near.minz);
  const img = Buffer.alloc(W * H * 3);
  for (let i = 0; i < W * H; i++) img[i * 3] = 255; // far outside any lawn
  const CH = 256, PAD = 40;
  let lawnM2 = 0, chunks = 0;
  const tStart = Date.now();
  await preloadFor(near.minx, near.minz, near.maxx, near.maxz);
  console.log(`beds: ${await acceptBeds(null)} of ${beds.length} drawn beds are green`);
  for (let cz = 0; cz < H; cz += CH) for (let cx = 0; cx < W; cx += CH) {
    const ax = near.minx + cx, az = near.minz + cz, bx = Math.min(near.maxx, ax + CH), bz = Math.min(near.maxz, az + CH);
    const C = await classify(ax - PAD, az - PAD, bx + PAD, bz + PAD);
    const { gw, gh } = C;
    // per-cell lushness: NDVI averaged over lawn cells in a 1.5 m window
    for (let ty = 0; ty < bz - az; ty++) for (let tx = 0; tx < bx - ax; tx++) {
      // texel centre in chunk-grid coordinates
      const fx = (ax + tx + 0.5 - C.x0) / G - 0.5, fz = (az + ty + 0.5 - C.z0) / G - 0.5;
      const ix = Math.max(0, Math.min(gw - 2, Math.floor(fx))), iz = Math.max(0, Math.min(gh - 2, Math.floor(fz)));
      const ux = fx - ix, uz = fz - iz, j = iz * gw + ix;
      const d = (C.sdf[j] * (1 - ux) + C.sdf[j + 1] * ux) * (1 - uz) + (C.sdf[j + gw] * (1 - ux) + C.sdf[j + gw + 1] * ux) * uz;
      let ln = 0, lc = 0, sh = 0, sc = 0, cr = 0;
      for (let dz = -2; dz <= 3; dz++) for (let dx = -2; dx <= 3; dx++) {
        const k = (iz + dz) * gw + ix + dx;
        if (iz + dz < 0 || iz + dz >= gh || ix + dx < 0 || ix + dx >= gw) continue;
        if (C.lawn[k]) { ln += C.ndvi[k]; lc++; }
        if (dz >= 0 && dz <= 2 && dx >= 0 && dx <= 2) { sh += C.shrub[k]; cr += C.crown[k]; sc++; }
      }
      const o = ((cz + ty) * W + cx + tx) * 3;
      img[o] = Math.max(0, Math.min(255, Math.round(128 + d * 32)));
      img[o + 1] = lc ? Math.max(1, Math.min(255, Math.round(((ln / lc - 0.15) / 0.5) * 255))) : sc ? Math.round((cr / sc) * 255) : 0;
      img[o + 2] = sc ? Math.round((sh / sc) * 255) : 0;
      if (d < 0) lawnM2++;
    }
    chunks++;
    if (chunks % 10 === 0) console.log(`  ${chunks} chunks, ${((Date.now() - tStart) / 1000).toFixed(0)} s`);
  }
  await sharp(img, { raw: { width: W, height: H, channels: 3 } }).png({ compressionLevel: 9, palette: false }).toFile('public/world/green.png');
  console.log(`green.png ${W}x${H}: ${lawnM2} m2 of lawn, ${chunks} chunks, ${((Date.now() - tStart) / 1000).toFixed(0)} s`);
  // Last step: the placement audit takes out of the map every patch it doesn't trust (same rules it then checks).
  const { execFileSync } = await import('node:child_process');
  execFileSync(process.execPath, ['tools/audit-green.mjs', 'data/audit-green', '--fix'], { stdio: 'inherit' });
}

/** Calibration: percentiles of NDVI / luminance / texture / colour over the smooth green cells of a box. */
async function stats(x0, z0, x1, z1, label) {
  await acceptBeds([x0, z0, x1, z1]);
  const C = await classify(x0, z0, x1, z1);
  const nd = [], lu = [], gr = [], uni = [];
  const R = 7; // 15x15 cells = 4.5 m: how uniformly green the surroundings are
  for (let r = R; r < C.gh - R; r++) for (let c = R; c < C.gw - R; c++) {
    const i = r * C.gw + c;
    if (!C.lawn0[i] || C.crown[i]) continue;
    let g = 0, n = 0;
    for (let dz = -R; dz <= R; dz += 2) for (let dx = -R; dx <= R; dx += 2) { n++; if (C.ndvi[i + dz * C.gw + dx] > NDVI_LAWN) g++; }
    nd.push(C.ndvi[i]); lu.push(C.lum[i]); gr.push((C.rgb[i * 3 + 1] - Math.max(C.rgb[i * 3], C.rgb[i * 3 + 2])) / 255); uni.push(g / n);
  }
  const pct = (a) => { const s = a.slice().sort((p, r) => p - r); return [0.1, 0.25, 0.5, 0.75, 0.9].map((f) => s[Math.floor(f * (s.length - 1))]?.toFixed(2)).join(' '); };
  console.log(`${label.padEnd(16)} n=${String(nd.length).padStart(6)}  ndvi ${pct(nd)} | lum ${pct(lu)} | g-max(r,b) ${pct(gr)} | green-around ${pct(uni)}`);
}

const args = process.argv.slice(2);
if (args[0] === '--preview') await preview(+args[1], +args[2], +args[3], +args[4], args[5]);
else if (args[0] === '--stats') await stats(+args[1], +args[2], +args[3], +args[4], args[5] ?? '');
else await bake();
