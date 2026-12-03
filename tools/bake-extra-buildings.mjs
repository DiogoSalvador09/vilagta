// Fills the gaps in OpenStreetMap's buildings with Microsoft's Global ML Building Footprints (ODbL): every
// footprint no OSM building covers becomes a game building (whole streets of houses, warehouses, the hotel
// school on Teófilo Braga, the stadium stand, the cemetery's tombs, the Lidl car-park canopies...).
// OSM (with Diogo's LiDAR heights) always wins: footprints mostly on an OSM building are dropped, and the thin
// slivers where one runs into an OSM building's wall are cut off along that wall.
//  - height: measured from the DGT LiDAR exactly like bake-lidar.mjs when data/raw/lidar is present;
//    otherwise the weighted median of the measured heights of the nearest similar buildings (est: 1),
//  - roof colour + kind: the 2023 aerial photo (data/raw/ortho), same rules as bake-ortho.mjs,
//  - kind: car-park canopy / cemetery tomb / water tank / industrial shed from the OSM land use around it.
// Run after bake.mjs, bake-ortho.mjs (needs data/raw/ortho) and fetch-msbuildings.mjs.
// Output: public/world/extra-buildings.json (loaded by src/world/data.ts after world.json).
import { readFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import sharp from 'sharp';

const world = JSON.parse(readFileSync('public/world/world.json', 'utf8'));
const heights = JSON.parse(readFileSync('public/world/heights.json', 'utf8'));
const roofsOsm = JSON.parse(readFileSync('public/world/roofs.json', 'utf8'));
const osm = existsSync('data/raw/osm.json') ? JSON.parse(readFileSync('data/raw/osm.json', 'utf8')).elements : [];
const O = world.origin;
const phi = (O.lat * Math.PI) / 180;
const M_LAT = 111132.92 - 559.82 * Math.cos(2 * phi) + 1.175 * Math.cos(4 * phi);
const M_LON = 111412.84 * Math.cos(phi) - 93.5 * Math.cos(3 * phi);
const proj = (lon, lat) => [(lon - O.lon) * M_LON, -(lat - O.lat) * M_LAT];
const toLL = (x, z) => [O.lon + x / M_LON, O.lat - z / M_LAT];
const near = { minx: world.play[0] - 200, minz: world.play[1] - 200, maxx: world.play[2] + 200, maxz: world.play[3] + 200 };

// Checked by eye on the aerial photo / oblique 3D imagery: footprints that are not buildings: an open yard of
// building materials; the cafés' awnings on the open paving of Praça Marquês de Pombal (two); parked cars in a
// courtyard; the 818 Centro Náutico's car park beside its hangar (open ground in the 3D imagery and the LiDAR).
const NOT_BUILDINGS = [[339, 1061], [-8.1, 3.8], [-3.9, 25.4], [33, 724], [440.9, 1417]];
// Checked against oblique 3D imagery (visual reference): footprints whose kind/height the estimate gets wrong.
//  - the hotel school on Rua Teófilo Braga (antiga escola primária): two storeys of tiled wings round a courtyard,
//  - the old cannery north of the centre: long low gabled sheds and roofless ruins, not a block of flats.
const CHECKED = [
  { at: [-270, 16], t: 'school', h: 7.8, rr: 2.6, courtyard: 9.5 },
  { at: [-37, -418], t: 'industrial', h: 6.5, rr: 2.2 },
  //  - the strip along the stadium pitch: the white perimeter wall and an open terrace, not a building.
  { at: [-939, 191], t: 'wall', h: 2.6, rr: 0 },
];

// ---------- geometry helpers ----------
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
const area2 = (p) => { let a = 0; const n = p.length / 2; for (let i = 0; i < n; i++) { const j = (i + 1) % n; a += p[i * 2] * p[j * 2 + 1] - p[j * 2] * p[i * 2 + 1]; } return a; };
/** The part of ring p on the side (x - a)·n >= off of a line. */
function clipHalf(p, ax, az, nx, nz, off) {
  const out = [], n = p.length / 2;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, x1 = p[i * 2], z1 = p[i * 2 + 1], x2 = p[j * 2], z2 = p[j * 2 + 1];
    const d1 = (x1 - ax) * nx + (z1 - az) * nz - off, d2 = (x2 - ax) * nx + (z2 - az) * nz - off;
    if (d1 >= 0) out.push(x1, z1);
    if ((d1 >= 0) !== (d2 >= 0)) { const t = d1 / (d1 - d2); out.push(x1 + (x2 - x1) * t, z1 + (z2 - z1) * t); }
  }
  return out;
}
/** Do two rings overlap (an edge crossing, or one inside the other)? Walls that only touch do not count. */
function overlaps(p, q) {
  const n = p.length / 2, m = q.length / 2;
  for (let i = 0; i < n; i++) {
    const ax = p[i * 2], az = p[i * 2 + 1], bx = p[((i + 1) % n) * 2], bz = p[((i + 1) % n) * 2 + 1];
    for (let j = 0; j < m; j++) {
      const cx = q[j * 2], cz = q[j * 2 + 1], dx = q[((j + 1) % m) * 2], dz = q[((j + 1) % m) * 2 + 1];
      const d1 = (dx - cx) * (az - cz) - (dz - cz) * (ax - cx), d2 = (dx - cx) * (bz - cz) - (dz - cz) * (bx - cx);
      const d3 = (bx - ax) * (cz - az) - (bz - az) * (cx - ax), d4 = (bx - ax) * (dz - az) - (bz - az) * (dx - ax);
      if (Math.abs(d1) > 1e-9 && Math.abs(d2) > 1e-9 && Math.abs(d3) > 1e-9 && Math.abs(d4) > 1e-9 && (d1 > 0) !== (d2 > 0) && (d3 > 0) !== (d4 > 0)) return true;
    }
  }
  return pip(q[0], q[1], p) || pip(p[0], p[1], q);
}
/** Ring p with OSM building q taken out, for the slivers where an ML footprint runs into a mapped wall: cut p
 *  5 cm outside the edge of q that keeps the most of it. */
function cutOut(p, q) {
  let best = null, bestA = -1;
  const n = q.length / 2;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, ax = q[i * 2], az = q[i * 2 + 1], dx = q[j * 2] - ax, dz = q[j * 2 + 1] - az, L = Math.hypot(dx, dz);
    if (L < 0.3) continue;
    let nx = dz / L, nz = -dx / L;                         // outward normal of q's edge
    if (pip(ax + dx * 0.5 + nx * 0.05, az + dz * 0.5 + nz * 0.05, q)) { nx = -nx; nz = -nz; }
    const c = clipHalf(p, ax, az, nx, nz, 0.05);
    if (c.length < 6) continue;
    const A = Math.abs(area2(c));
    if (A > bestA) { bestA = A; best = c; }
  }
  return best;
}
const bbox = (p) => { let a = Infinity, b = Infinity, c = -Infinity, d = -Infinity; for (let i = 0; i < p.length; i += 2) { a = Math.min(a, p[i]); c = Math.max(c, p[i]); b = Math.min(b, p[i + 1]); d = Math.max(d, p[i + 1]); } return [a, b, c, d]; };
/** Points on a grid inside the ring (about `target` of them). */
function samples(p, target = 160) {
  const [x0, z0, x1, z1] = bbox(p);
  const st = Math.max(0.5, Math.sqrt(((x1 - x0) * (z1 - z0)) / target));
  const out = [];
  for (let z = z0 + st / 2; z < z1; z += st) for (let x = x0 + st / 2; x < x1; x += st) if (pip(x, z, p)) out.push(x, z);
  return out;
}
class Grid {
  constructor(C) { this.C = C; this.m = new Map(); }
  add(item, [x0, z0, x1, z1]) { const C = this.C; for (let a = Math.floor(x0 / C); a <= Math.floor(x1 / C); a++) for (let b = Math.floor(z0 / C); b <= Math.floor(z1 / C); b++) { const k = `${a},${b}`; let l = this.m.get(k); if (!l) this.m.set(k, (l = [])); l.push(item); } }
  at(x, z) { return this.m.get(`${Math.floor(x / this.C)},${Math.floor(z / this.C)}`) ?? []; }
}

// ---------- what is already there ----------
const osmGrid = new Grid(20);
const osmRings = world.buildings.map((b) => b.p.map((v) => v / 10));
osmRings.forEach((p, i) => osmGrid.add(i, bbox(p)));
const inOsm = (x, z) => osmGrid.at(x, z).some((i) => pip(x, z, osmRings[i]));
const orientCCW = Math.sign(osmRings.reduce((s, p) => s + Math.sign(area2(p)), 0)) || 1;

const areaGrid = new Grid(50);
const areas = world.areas.map((a) => ({ k: a.k, p: a.p.map((v) => v / 10) }));
// From raw OSM (optional): the cemetery and the water tanks.
const nodes = new Map(osm.filter((e) => e.type === 'node').map((e) => [e.id, e]));
for (const e of osm) {
  if (e.type !== 'way' || !e.tags || e.nodes[0] !== e.nodes[e.nodes.length - 1]) continue;
  const k = e.tags.landuse === 'cemetery' || e.tags.amenity === 'grave_yard' ? 'cemetery' : /storage_tank|water_tower/.test(e.tags.man_made ?? '') ? 'tank' : null;
  if (!k) continue;
  const p = []; for (const id of e.nodes.slice(0, -1)) { const n = nodes.get(id); if (n) p.push(...proj(n.lon, n.lat)); }
  if (p.length >= 6) areas.push({ k, p, osm: e.id });
}
areas.forEach((a, i) => areaGrid.add(i, bbox(a.p)));
const areaAt = (x, z) => areaGrid.at(x, z).map((i) => areas[i]).filter((a) => pip(x, z, a.p));

const roads = world.roads.filter((r) => r.d === 1).map((r) => ({ w: r.w, p: r.p.map((v) => v / 10) }));
const roadGrid = new Grid(25);
roads.forEach((r, i) => roadGrid.add(i, (() => { const b = bbox(r.p); return [b[0] - r.w, b[1] - r.w, b[2] + r.w, b[3] + r.w]; })()));
function onCarriageway(x, z) {
  for (const i of roadGrid.at(x, z)) {
    const r = roads[i];
    for (let k = 0; k + 3 < r.p.length; k += 2) {
      const ax = r.p[k], az = r.p[k + 1], dx = r.p[k + 2] - ax, dz = r.p[k + 3] - az;
      const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
      if (Math.hypot(x - ax - dx * t, z - az - dz * t) < r.w / 2 - 0.4) return true;
    }
  }
  return false;
}

// Every mapped street, lane, footway and square, at its full width: what the ML model traces on them is a café
// awning, a parasol, a kiosk, a market stall or a parked lorry, never a building (the game drew them as small
// houses in the middle of Rua Teófilo Braga and the lanes round it; checked on the photo with
// tools/audit-extra-buildings.mjs).
const streets = world.roads.filter((r) => r.c !== 'ferry').map((r) => ({ w: Math.max(r.w, 2), c: r.c, p: r.p.map((v) => v / 10) }));
const streetGrid = new Grid(25);
streets.forEach((r, i) => streetGrid.add(i, (() => { const b = bbox(r.p); return [b[0] - r.w, b[1] - r.w, b[2] + r.w, b[3] + r.w]; })()));
function onStreet(x, z) {
  for (const i of streetGrid.at(x, z)) {
    const r = streets[i];
    for (let k = 0; k + 3 < r.p.length; k += 2) {
      const ax = r.p[k], az = r.p[k + 1], dx = r.p[k + 2] - ax, dz = r.p[k + 3] - az;
      const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
      if (Math.hypot(x - ax - dx * t, z - az - dz * t) < r.w / 2) return true;
    }
  }
  return false;
}
/** A street's centreline runs through the footprint (more than half a metre inside it). */
function crossedByStreet(p) {
  const [x0, z0, x1, z1] = bbox(p), cand = new Set();
  for (let gx = Math.floor(x0 / streetGrid.C); gx <= Math.floor(x1 / streetGrid.C); gx++)
    for (let gz = Math.floor(z0 / streetGrid.C); gz <= Math.floor(z1 / streetGrid.C); gz++) for (const i of streetGrid.m.get(`${gx},${gz}`) ?? []) cand.add(i);
  for (const i of cand) {
    const r = streets[i];
    for (let k = 0; k + 3 < r.p.length; k += 2) {
      const ax = r.p[k], az = r.p[k + 1], dx = r.p[k + 2] - ax, dz = r.p[k + 3] - az, L = Math.hypot(dx, dz);
      for (let s = 0; s <= L; s += 0.5) {
        const x = ax + (dx * s) / (L || 1), z = az + (dz * s) / (L || 1);
        if (x < x0 || x > x1 || z < z0 || z > z1) continue;
        if (pip(x, z, p) && edgeDist(x, z, p) > 0.5) return true;
      }
    }
  }
  return false;
}
const dropped = [];

// ---------- aerial photo (roof colour + kind), as bake-ortho.mjs ----------
let sample = null;
if (existsSync('data/raw/ortho/index.json')) {
  const idx = JSON.parse(readFileSync('data/raw/ortho/index.json', 'utf8'));
  const T = idx.tilePx, tiles = new Map();
  const load = async (kind, t) => (await sharp(`data/raw/ortho/${kind}_${t.c}_${t.r}.png`).removeAlpha().raw().toBuffer({ resolveWithObject: true })).data;
  console.log('loading aerial photo tiles…');
  for (const t of idx.tiles) tiles.set(`${t.c},${t.r}`, { ...t, rgb: await load('rgb', t), irg: await load('irg', t) });
  const t0 = idx.tiles[0], tileLon = t0.maxLon - t0.minLon, tileLat = t0.maxLat - t0.minLat;
  const minLon = Math.min(...idx.tiles.map((t) => t.minLon)), maxLat = Math.max(...idx.tiles.map((t) => t.maxLat));
  sample = (x, z, out) => {
    const [lon, lat] = toLL(x, z);
    const t = tiles.get(`${Math.floor((lon - minLon) / tileLon)},${Math.floor((maxLat - lat) / tileLat)}`);
    if (!t) return null;
    const px = Math.min(T - 1, Math.max(0, Math.floor(((lon - t.minLon) / tileLon) * T)));
    const py = Math.min(T - 1, Math.max(0, Math.floor(((t.maxLat - lat) / tileLat) * T)));
    const i = (py * T + px) * 3;
    out[0] = t.rgb[i]; out[1] = t.rgb[i + 1]; out[2] = t.rgb[i + 2]; out[3] = t.irg[i]; out[4] = t.irg[i + 1]; out[5] = t.irg[i + 2];
    return out;
  };
} else console.warn('no data/raw/ortho: roofs get no photo colour (run fetch-ortho.mjs)');
const hsl = (r, g, b) => {
  r /= 255; g /= 255; b /= 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2;
  if (mx === mn) return [0, 0, l];
  const d = mx - mn, sat = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
  const h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, sat, l];
};
function roofOf(p, type) {
  if (!sample) return null;
  const [x0, z0, x1, z1] = bbox(p), s = new Uint8Array(6);
  let n = 0, tile = 0, metal = 0, sr = 0, sg = 0, sb = 0, sl = 0, sl2 = 0;
  for (let z = z0; z <= z1; z += 0.4) for (let x = x0; x <= x1; x += 0.4) {
    if (!pip(x, z, p) || edgeDist(x, z, p) < 0.7) continue;
    const q = sample(x, z, s); if (!q) continue;
    if ((q[3] - q[4]) / (q[3] + q[4] + 1) > 0.25) continue; // a tree over the roof
    const [h, sat, l] = hsl(q[0], q[1], q[2]);
    n++; sr += q[0]; sg += q[1]; sb += q[2]; sl += l; sl2 += l * l;
    if ((h < 42 || h > 340) && sat > 0.2 && l > 0.15 && l < 0.8) tile++;
    else if (!(sat < 0.14 && l > 0.62) && sat < 0.12) metal++;
  }
  if (n < 6) return null;
  const mean = sl / n, sd = Math.sqrt(Math.max(0, sl2 / n - mean * mean));
  const k = tile / n > 0.33 ? 'tile' : metal / n > 0.55 && type !== 'house' ? 'metal' : 'flat';
  const hex = (v) => Math.round(v / n).toString(16).padStart(2, '0');
  return { c: `#${hex(sr)}${hex(sg)}${hex(sb)}`, k, t: Math.round((tile / n) * 100) / 100, u: Math.round(Math.min(1, sd * 4) * 100) / 100 };
}

// ---------- heights ----------
let lidarAt = null;
if (existsSync('data/raw/lidar') && readdirSync('data/raw/lidar').some((f) => f.endsWith('.tiff'))) {
  const { fromFile } = await import('geotiff');
  const proj4 = (await import('proj4')).default;
  proj4.defs('EPSG:3763', '+proj=tmerc +lat_0=39.66825833333333 +lon_0=-8.133108333333334 +k=1 +x_0=0 +y_0=0 +ellps=GRS80 +towgs84=0,0,0,0,0,0,0 +units=m +no_defs');
  const toTM = proj4('EPSG:4326', 'EPSG:3763');
  const tiles = { MDS: new Map(), MDT: new Map() };
  console.log('loading LiDAR tiles…');
  for (const f of readdirSync('data/raw/lidar').filter((f) => f.endsWith('.tiff'))) {
    const img = await (await fromFile(`data/raw/lidar/${f}`)).getImage();
    const [x0, y0] = img.getBoundingBox();
    tiles[f.startsWith('MDS') ? 'MDS' : 'MDT'].set(`${x0},${y0}`, { x0, y0, w: img.getWidth(), h: img.getHeight(), data: Float32Array.from(await img.readRasters({ interleave: true })) });
  }
  const at = (kind, E, N) => {
    const x0 = Math.floor(E / 1000) * 1000, y0 = Math.floor(N / 1000) * 1000, t = tiles[kind].get(`${x0},${y0}`);
    if (!t) return NaN;
    const c = Math.floor((E - x0) / 0.5), r = Math.floor((y0 + 1000 - N) / 0.5);
    if (c < 0 || r < 0 || c >= t.w || r >= t.h) return NaN;
    const v = t.data[r * t.w + c]; return v < -100 ? NaN : v;
  };
  lidarAt = (x, z) => { const [E, N] = toTM.forward(toLL(x, z)); return [at('MDS', E, N), at('MDT', E, N)]; };
}
const pct = (a, q) => a[Math.min(a.length - 1, Math.max(0, Math.floor(q * (a.length - 1))))];
/** bake-lidar.mjs's rule: tiled roofs end their walls at the eaves, flat roofs at the terrace. */
function measure(p, kind) {
  if (!lidarAt) return null;
  const [x0, z0, x1, z1] = bbox(p), vals = [];
  for (let z = z0; z <= z1; z += 0.5) for (let x = x0; x <= x1; x += 0.5) {
    if (!pip(x, z, p) || edgeDist(x, z, p) < 0.6) continue;
    const [s, t] = lidarAt(x, z);
    if (!Number.isNaN(s) && !Number.isNaN(t)) vals.push(s - t);
  }
  if (vals.length < 8) return null;
  vals.sort((a, b) => a - b);
  const h = Math.min(60, kind === 'tile' ? pct(vals, 0.18) : pct(vals, 0.55) - 0.2);
  return h > 2 ? [h, Math.max(h, pct(vals, 0.96))] : null;
}
// Measured neighbours for the estimate.
const measured = [];
const mGrid = new Grid(60);
world.buildings.forEach((b, i) => {
  const hh = heights[b.id]; if (!hh) return;
  const p = osmRings[i], n = p.length / 2;
  let cx = 0, cz = 0; for (let k = 0; k < n; k++) { cx += p[k * 2]; cz += p[k * 2 + 1]; }
  const m = { x: cx / n, z: cz / n, a: Math.abs(area2(p)) / 2, h: hh[0], rise: hh[1] - hh[0], tile: roofsOsm[b.id]?.k === 'tile', ind: ['industrial', 'warehouse', 'hangar', 'shed'].includes(b.t) };
  measured.push(m); mGrid.add(m, [m.x, m.z, m.x, m.z]);
});
function wmedian(list, key) {
  const s = list.filter((e) => Number.isFinite(e[key])).sort((a, b) => a[key] - b[key]);
  const tot = s.reduce((t, e) => t + e.w, 0); let acc = 0;
  for (const e of s) { acc += e.w; if (acc >= tot / 2) return e[key]; }
  return NaN;
}
/** Weighted quantile q of `key`. */
function wq(list, key, q) {
  const s = list.filter((e) => Number.isFinite(e[key])).sort((a, b) => a[key] - b[key]);
  const tot = s.reduce((t, e) => t + e.w, 0); let acc = 0;
  for (const e of s) { acc += e.w; if (acc >= tot * q) return e[key]; }
  return NaN;
}
/**
 * Height from measured neighbours of the same family only (OSM misses mostly minor buildings, and a row of
 * small houses merged into one footprint must not borrow the height of the block of flats next door):
 * tiled -> small tiled houses; industrial -> sheds and warehouses; flat -> flat roofs of a similar size.
 * The 40th percentile leans low on purpose.
 */
function estimate(cx, cz, a, kind, type) {
  const fam = type === 'industrial' ? 'ind' : kind === 'tile' ? 'house' : 'flat';
  const like = (m) => fam === 'ind' ? m.ind : fam === 'house' ? m.tile && !m.ind && m.a < 400 : !m.tile && !m.ind && m.a > a / 3 && m.a < a * 3;
  for (const R of [60, 120, 250, 600]) {
    const list = [];
    for (let gx = Math.floor((cx - R) / 60); gx <= Math.floor((cx + R) / 60); gx++) for (let gz = Math.floor((cz - R) / 60); gz <= Math.floor((cz + R) / 60); gz++)
      for (const m of mGrid.m.get(`${gx},${gz}`) ?? []) {
        const d = Math.hypot(m.x - cx, m.z - cz);
        if (d <= R && like(m)) list.push({ ...m, w: 1 / (1 + d / 20) });
      }
    if (list.length >= 5) {
      const rise = wq(list.filter((e) => e.tile), 'rise', 0.5);
      return [wq(list, 'h', 0.4), Number.isFinite(rise) ? rise : 1.6];
    }
  }
  return [fam === 'ind' ? 6 : 4.5, 1.6];
}
const CLAMP = { house: [3, 7.5], flat: [3, 18], ind: [4.5, 9] };
/** A rectangle with a courtyard -> its four wings (the game's footprints have no holes). */
function wings(p, depth) {
  if (p.length !== 8) return [p];
  const c = (i) => [p[(i % 4) * 2], p[(i % 4) * 2 + 1]];
  const out = [];
  for (let i = 0; i < 4; i++) {
    const [ax, az] = c(i), [bx, bz] = c(i + 1), [dx, dz] = c(i + 3);
    const L = Math.hypot(dx - ax, dz - az), ux = (dx - ax) / L, uz = (dz - az) / L; // towards the opposite side
    // wings i (full length) and the side wings stop short of them, so nothing overlaps
    const s = i % 2 === 0 ? 0 : depth, e = i % 2 === 0 ? 0 : depth;
    const tx = (bx - ax) / Math.hypot(bx - ax, bz - az), tz = (bz - az) / Math.hypot(bx - ax, bz - az);
    const a0 = [ax + tx * s, az + tz * s], b0 = [bx - tx * e, bz - tz * e];
    out.push([a0[0], a0[1], b0[0], b0[1], b0[0] + ux * depth, b0[1] + uz * depth, a0[0] + ux * depth, a0[1] + uz * depth]);
  }
  return out;
}

// ---------- the footprints ----------
const files = existsSync('data/raw/msbuildings') ? readdirSync('data/raw/msbuildings').filter((f) => f.endsWith('.gz')) : [];
if (!files.length) throw new Error('no data/raw/msbuildings: run tools/fetch-msbuildings.mjs');
const out = [];
const stats = { seen: 0, covered: 0, partial: 0, trimmed: 0, small: 0, road: 0, street: 0, water: 0, plaza: 0, excluded: 0, kept: 0, measured: 0 };
const usedTanks = new Set();
let nextId = -1;
for (const f of files) {
  for (const line of gunzipSync(readFileSync(`data/raw/msbuildings/${f}`)).toString('utf8').split('\n')) {
    if (!line.trim()) continue;
    const g = JSON.parse(line).geometry;
    if (g.type !== 'Polygon') continue;
    const ring = g.coordinates[0];
    let p = [];
    for (let i = 0; i < ring.length - (ring.length > 1 && ring[0][0] === ring[ring.length - 1][0] && ring[0][1] === ring[ring.length - 1][1] ? 1 : 0); i++) p.push(...proj(ring[i][0], ring[i][1]));
    const n = p.length / 2;
    if (n < 3) continue;
    let cx = 0, cz = 0; for (let k = 0; k < n; k++) { cx += p[k * 2]; cz += p[k * 2 + 1]; }
    cx /= n; cz /= n;
    if (cx < near.minx || cx > near.maxx || cz < near.minz || cz > near.maxz) continue;
    stats.seen++;
    let a = Math.abs(area2(p)) / 2;
    if (a < 12) { stats.small++; continue; }
    const s = samples(p);
    if (!s.length) continue;
    let cov = 0, road = 0, street = 0;
    for (let k = 0; k < s.length; k += 2) { if (inOsm(s[k], s[k + 1])) cov++; if (onCarriageway(s[k], s[k + 1])) road++; if (onStreet(s[k], s[k + 1])) street++; }
    const m = s.length / 2;
    if (cov / m >= 0.5) { stats.covered++; continue; }
    if (cov / m > 0.12) { stats.partial++; continue; }      // half on top of an OSM building: leave it
    if (road / m > 0.35) { stats.road++; continue; }          // a bus or a lorry, not a building
    if (street / m > 0.2 || crossedByStreet(p)) { stats.street++; dropped.push({ why: street / m > 0.2 ? `on a street ${Math.round((street / m) * 100)}%` : 'a street runs through it', a: Math.round(a), p: p.map((v) => Math.round(v * 10)) }); continue; }
    const bb = bbox(p), cand = new Set();
    for (let gx = Math.floor(bb[0] / osmGrid.C); gx <= Math.floor(bb[2] / osmGrid.C); gx++)
      for (let gz = Math.floor(bb[1] / osmGrid.C); gz <= Math.floor(bb[3] / osmGrid.C); gz++) for (const i of osmGrid.m.get(`${gx},${gz}`) ?? []) cand.add(i);
    const hits = [...cand].filter((i) => overlaps(p, osmRings[i]));
    if (hits.length) {
      // A sliver runs into a mapped (LiDAR-measured) building: cut it off along that building's wall.
      let q = p;
      for (const i of hits) { q = q && cutOut(q, osmRings[i]); }
      const qa = q ? Math.abs(area2(q)) / 2 : 0;
      if (!q || qa < a * 0.75 || qa < 12 || [...cand].some((i) => overlaps(q, osmRings[i]))) { stats.partial++; continue; }
      p = q; a = qa; stats.trimmed++;
      cx = 0; cz = 0; for (let k = 0; k < p.length / 2; k++) { cx += p[k * 2]; cz += p[k * 2 + 1]; }
      cx /= p.length / 2; cz /= p.length / 2;
    }
    const where = areaAt(cx, cz).map((x) => x.k);
    if (where.includes('water') || where.includes('pool')) { stats.water++; continue; }
    if (NOT_BUILDINGS.some(([x, z]) => Math.hypot(x - cx, z - cz) < 4)) { stats.excluded++; continue; }
    // A water tank: OSM has its real (round) outline.
    const tank = areaAt(cx, cz).find((x) => x.k === 'tank');
    let type = 'yes';
    if (tank) { if (usedTanks.has(tank.osm)) continue; usedTanks.add(tank.osm); p = tank.p.slice(); type = 'storage_tank'; }
    else if (where.includes('cemetery')) type = 'tomb';
    else if (where.includes('parking')) type = 'carport';
    else if (where.includes('industrial')) type = 'industrial';
    if (Math.sign(area2(p)) !== orientCCW) { const q = []; for (let k = p.length / 2 - 1; k >= 0; k--) q.push(p[k * 2], p[k * 2 + 1]); p = q; }
    const roof = type === 'carport' || type === 'tomb' || type === 'storage_tank' ? null : roofOf(p, a < 160 ? 'house' : type);
    // Small on a square: the cafés' awnings and umbrellas, kiosks and stalls, not a building.
    if (where.includes('plaza') && a < 150) { stats.plaza++; dropped.push({ why: 'small, on a square', a: Math.round(a), p: p.map((v) => Math.round(v * 10)) }); continue; }
    // Big, irregular and not clearly tiled: sheds (photos read rusty fibre-cement as tiles).
    if (type === 'yes' && roof && ((roof.k === 'metal' && a > 400) || (a > 1500 && roof.t < 0.45))) type = 'industrial';
    const checked = CHECKED.find((c) => Math.hypot(c.at[0] - cx, c.at[1] - cz) < 6);
    if (checked) type = checked.t;
    const tile = roof?.k === 'tile';
    let h, rise, est = 0;
    const lid = measure(p, roof?.k ?? 'flat');
    if (lid) { h = lid[0]; rise = lid[1] - lid[0]; stats.measured++; }
    else if (checked) { h = checked.h; rise = checked.rr; }
    else {
      est = 1;
      if (type === 'carport') { h = 2.8; rise = 0; }
      else if (type === 'tomb') { h = 2.9; rise = 0; }
      else if (type === 'storage_tank') { h = 7; rise = 0; }
      else {
        const fam = type === 'industrial' ? 'ind' : tile ? 'house' : 'flat';
        [h, rise] = estimate(cx, cz, a, roof?.k ?? 'flat', type);
        h = Math.min(Math.max(h, CLAMP[fam][0]), CLAMP[fam][1]);
      }
    }
    stats.kept++;
    const parts = checked?.courtyard ? wings(p, checked.courtyard) : [p];
    for (const q of parts) out.push({ id: nextId--, t: type, h: Math.round(h * 10) / 10, rr: tile || checked ? Math.round(Math.max(0.4, Math.min(rise, 4)) * 10) / 10 : 0, est, r: roof, p: q.map((v) => Math.round(v * 10)) });
  }
}
writeFileSync('public/world/extra-buildings.json', JSON.stringify({
  note: 'Buildings OpenStreetMap does not have yet, from Microsoft Global ML Building Footprints (ODbL). h = wall height (m), rr = tiled roof rise, est = 1 when the height is estimated from measured neighbours (re-run with data/raw/lidar to measure it). Roof r from the DGT 2023 aerial photo. p = ring in decimetres.',
  attribution: 'Building footprints © Microsoft (ODbL); roof colours © DGT OrtoSat 2023 (CC BY 4.0)',
  buildings: out,
}));
writeFileSync('data/extra-buildings-dropped.json', JSON.stringify(dropped));
const kinds = out.reduce((m, b) => ((m[b.t] = (m[b.t] ?? 0) + 1), m), {});
console.log(JSON.stringify(stats), JSON.stringify(kinds));
console.log(`extra buildings: ${out.length}, area ${(out.reduce((s, b) => s + Math.abs(area2(b.p.map((v) => v / 10))) / 2, 0) / 1e4).toFixed(1)} ha, roofs: ${out.filter((b) => b.r?.k === 'tile').length} tiled`);
