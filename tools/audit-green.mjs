// Audit of public/world/green.png: is there grass anywhere it shouldn't be?
// Checks every lawn texel (1 m) the game will grow grass on against:
//   - hard rules (must be 0): on a building (OSM + extra-buildings, 0.3 m margin), on drivable asphalt (0.2 m margin),
//     in water / pools;
//   - the aerial photo (DGT 2023, RGB + infrared, 30 cm): per texel the share of photo cells that are lawn-green
//     (NDVI > 0.3 and green), vegetated (NDVI > 0.2) and paving-like (no vegetation signal and grey / white / brick);
//   - the surfaces the game paves (src/world/ground/masks.ts): plazas and the promenade, pedestrian streets,
//     footways, the 3.2 m verges either side of town roads and the 7 m paved halo round buildings.
// Every lawn patch (connected component) gets a verdict; doubtful patches are listed and drawn on contact sheets
// (photo | photo with the lawn in magenta) so they can be checked by eye.
//
//   node tools/audit-green.mjs [outDir] [--fix]    (default data/audit-green)
// --fix (the last step of bake-green.mjs): takes every failing patch and texel out of green.png.
// Exit code 1 if any hard rule is broken or a patch fails (after --fix: never).
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import sharp from 'sharp';

const FIX = process.argv.includes('--fix');
const OUT = process.argv.slice(2).find((a) => !a.startsWith('--')) ?? 'data/audit-green';
mkdirSync(OUT, { recursive: true });
const world = JSON.parse(readFileSync('public/world/world.json', 'utf8'));
const trees = JSON.parse(readFileSync('public/world/trees.json', 'utf8')).trees;
const idx = JSON.parse(readFileSync('data/raw/ortho/index.json', 'utf8'));
let extraB = [];
try { extraB = JSON.parse(readFileSync('public/world/extra-buildings.json', 'utf8')).buildings; } catch { /* optional */ }
const O = world.origin;
const phi = (O.lat * Math.PI) / 180;
const M_LAT = 111132.92 - 559.82 * Math.cos(2 * phi) + 1.175 * Math.cos(4 * phi);
const M_LON = 111412.84 * Math.cos(phi) - 93.5 * Math.cos(3 * phi);

// ---------- the baked map
const near = { minx: world.play[0] - 200, minz: world.play[1] - 200, maxx: world.play[2] + 200, maxz: world.play[3] + 200 };
const { data: gp, info } = await sharp('public/world/green.png').raw().toBuffer({ resolveWithObject: true });
const W = info.width, H = info.height, CH = info.channels;
const lawn = new Uint8Array(W * H);
for (let i = 0; i < W * H; i++) lawn[i] = gp[i * CH] < 128 ? 1 : 0;   // texel centre inside a lawn

// ---------- photo
const T = idx.tilePx, t0 = idx.tiles[0];
const tileLon = t0.maxLon - t0.minLon, tileLat = t0.maxLat - t0.minLat;
const minLon = Math.min(...idx.tiles.map((t) => t.minLon)), maxLat = Math.max(...idx.tiles.map((t) => t.maxLat));
const tiles = new Map();
async function tileAt(c, r) {
  const k = c * 100 + r;
  if (tiles.has(k)) return tiles.get(k);
  const t = idx.tiles.find((q) => q.c === c && q.r === r);
  let v = null;
  if (t) v = { ...t, rgb: await sharp(`data/raw/ortho/rgb_${c}_${r}.png`).removeAlpha().raw().toBuffer(), irg: await sharp(`data/raw/ortho/irg_${c}_${r}.png`).removeAlpha().raw().toBuffer() };
  tiles.set(k, v);
  return v;
}
{
  const lonA = O.lon + near.minx / M_LON, lonB = O.lon + near.maxx / M_LON, latA = O.lat - near.maxz / M_LAT, latB = O.lat - near.minz / M_LAT;
  for (let c = Math.floor((lonA - minLon) / tileLon); c <= Math.floor((lonB - minLon) / tileLon); c++)
    for (let r = Math.floor((maxLat - latB) / tileLat); r <= Math.floor((maxLat - latA) / tileLat); r++) await tileAt(c, r);
}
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
const q = new Uint8Array(5);
/** Photo cell kinds: 1 lawn-green, 2 vegetated, 4 paving-like, 8 deep shadow. */
function photoKind(x, z) {
  if (!sample(x, z, q)) return 0;
  const ndvi = (q[3] - q[4]) / (q[3] + q[4] + 1);
  const tint = (q[1] - Math.max(q[0], q[2])) / 255;
  const lum = (q[0] * 0.3 + q[1] * 0.59 + q[2] * 0.11) / 255;
  const chroma = (Math.max(q[0], q[1], q[2]) - Math.min(q[0], q[1], q[2])) / 255;
  let k = 0;
  if (lum < 0.12) k |= 8;
  if (ndvi > 0.3 && tint > -0.07) k |= 1;
  if (ndvi > 0.2) k |= 2;
  // no vegetation signal and grey / white stone, or brick-red: paving, roofs, asphalt
  if (ndvi < 0.1 && (chroma < 0.12 || q[0] > q[1] + 18)) k |= 4;
  return k;
}

// ---------- vector context rasterised on the texel grid (1 m), sampled at texel centres
const dm = (a) => a.map((v) => v / 10);
const N = W * H;
function fillPoly(mask, rings, val) {
  let mnz = Infinity, mxz = -Infinity;
  for (const p of rings) for (let i = 1; i < p.length; i += 2) { mnz = Math.min(mnz, p[i]); mxz = Math.max(mxz, p[i]); }
  const r0 = Math.max(0, Math.floor(mnz - near.minz)), r1 = Math.min(H - 1, Math.ceil(mxz - near.minz));
  const xs = [];
  for (let r = r0; r <= r1; r++) {
    const z = near.minz + r + 0.5;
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
      const c0 = Math.max(0, Math.ceil(xs[k] - near.minx - 0.5)), c1 = Math.min(W - 1, Math.floor(xs[k + 1] - near.minx - 0.5));
      for (let c = c0; c <= c1; c++) mask[r * W + c] |= val;
    }
  }
}
/** Min distance field to segments (minus half width), capped at maxD. */
function segField(list, maxD) {
  const f = new Float32Array(N).fill(maxD);
  for (const s of list) {
    const R = s.hw + maxD;
    const c0 = Math.max(0, Math.floor(Math.min(s.ax, s.bx) - R - near.minx)), c1 = Math.min(W - 1, Math.ceil(Math.max(s.ax, s.bx) + R - near.minx));
    const r0 = Math.max(0, Math.floor(Math.min(s.az, s.bz) - R - near.minz)), r1 = Math.min(H - 1, Math.ceil(Math.max(s.az, s.bz) + R - near.minz));
    const dx = s.bx - s.ax, dz = s.bz - s.az, L = dx * dx + dz * dz;
    for (let r = r0; r <= r1; r++) {
      const z = near.minz + r + 0.5;
      for (let c = c0; c <= c1; c++) {
        const x = near.minx + c + 0.5;
        const u = L > 0 ? Math.max(0, Math.min(1, ((x - s.ax) * dx + (z - s.az) * dz) / L)) : 0;
        const d = Math.hypot(x - s.ax - u * dx, z - s.az - u * dz) - s.hw;
        if (d < f[r * W + c]) f[r * W + c] = d;
      }
    }
  }
  return f;
}
const segsOf = (filter, extra = 0) => {
  const out = [];
  for (const r of world.roads) {
    if (!filter(r)) continue;
    const p = dm(r.p);
    for (let i = 0; i + 3 < p.length; i += 2) out.push({ ax: p[i], az: p[i + 1], bx: p[i + 2], bz: p[i + 3], hw: r.w / 2 + extra });
  }
  return out;
};
const RURAL = new Set(['primary', 'trunk', 'secondary', 'track']);
const B_BUILD = 1, B_WATER = 2, B_PLAZA = 4, B_PROM = 8, B_PARKING = 16, B_PITCH = 32, B_SAND = 64;
const ctx = new Uint8Array(N);
const buildingsM = [...world.buildings, ...extraB].map((b) => dm(b.p));
for (const p of buildingsM) fillPoly(ctx, [p], B_BUILD);
const promenade = (p) => { let a = Infinity, b = -Infinity, c = Infinity, d = -Infinity; for (let i = 0; i < p.length; i += 2) { a = Math.min(a, p[i]); b = Math.max(b, p[i]); c = Math.min(c, p[i + 1]); d = Math.max(d, p[i + 1]); } return d - c > 250 && a > 20 && b < 260 && c > -400 && d < 400; };
for (const a of world.areas) {
  const rings = [dm(a.p), ...(a.h ?? []).map(dm)];
  if (a.k === 'water' || a.k === 'pool') fillPoly(ctx, rings, B_WATER);
  else if (a.k === 'plaza') fillPoly(ctx, rings, promenade(rings[0]) ? B_PROM : B_PLAZA);
  else if (a.k === 'parking') fillPoly(ctx, rings, B_PARKING);
  else if (a.k === 'pitch' || a.k === 'court' || a.k === 'track') fillPoly(ctx, rings, B_PITCH);
  else if (a.k === 'sand') fillPoly(ctx, rings, B_SAND);
}
// Where a lawn can be at all: parks and gardens, managed grounds (schools, churches, the stadium, hotels...),
// roundabout islands, the riverside promenade, and small gardens / verges right by a building or a street.
// The 2023 photo alone can't tell a watered lawn from spring weeds on a vacant lot, a vegetable plot or the
// green salt marsh: all are smooth and green from above.
const B_MANAGED = 128;
for (const a of world.areas) if (a.k === 'park') fillPoly(ctx, [dm(a.p), ...(a.h ?? []).map(dm)], B_MANAGED);
const MANAGED = {
  leisure: new Set(['park', 'garden', 'playground', 'sports_centre', 'stadium', 'dog_park', 'golf_course', 'fitness_station']),
  landuse: new Set(['grass', 'village_green', 'recreation_ground', 'religious', 'institutional']),
  amenity: new Set(['school', 'kindergarten', 'college', 'university', 'hospital', 'clinic', 'place_of_worship', 'townhall', 'courthouse', 'library', 'social_facility', 'community_centre', 'social_centre', 'music_school']),
  tourism: new Set(['hotel']),
};
let osmEls = [];
try { osmEls = JSON.parse(readFileSync('data/raw/osm.json', 'utf8')).elements; } catch { /* optional */ }
{
  const nodes = new Map(), ways = new Map();
  for (const e of osmEls) if (e.type === 'node') nodes.set(e.id, e); else if (e.type === 'way') ways.set(e.id, e);
  const ring = (w) => { const p = []; for (const id of w.nodes) { const n = nodes.get(id); if (n) p.push((n.lon - O.lon) * M_LON, -(n.lat - O.lat) * M_LAT); } return p; };
  const managed = (t) => t && Object.entries(MANAGED).some(([k, s]) => s.has(t[k]));
  for (const e of osmEls) {
    if (!managed(e.tags)) continue;
    if (e.type === 'way' && e.nodes[0] === e.nodes[e.nodes.length - 1]) { const p = ring(e); if (p.length >= 6) fillPoly(ctx, [p], B_MANAGED); }
    else if (e.type === 'relation') for (const m of e.members ?? []) {
      const w = m.type === 'way' && m.role !== 'inner' ? ways.get(m.ref) : null;
      if (w && w.nodes[0] === w.nodes[w.nodes.length - 1]) { const p = ring(w); if (p.length >= 6) fillPoly(ctx, [p], B_MANAGED); }
    }
  }
}
// Roundabout islands: the roundabout ways (often split in arcs) grouped by shared ends, their points ordered by
// angle round the group's centre.
const rbt = new Uint8Array(N);
{
  const ra = world.roads.filter((r) => r.ra).map((r) => dm(r.p));
  const group = ra.map((_, i) => i);
  const find = (i) => (group[i] === i ? i : (group[i] = find(group[i])));
  const ends = (p) => [[p[0], p[1]], [p[p.length - 2], p[p.length - 1]]];
  for (let i = 0; i < ra.length; i++) for (let j = i + 1; j < ra.length; j++)
    if (ends(ra[i]).some(([ax, az]) => ends(ra[j]).some(([bx, bz]) => Math.hypot(ax - bx, az - bz) < 0.5))) group[find(i)] = find(j);
  const groups = new Map();
  ra.forEach((p, i) => { const g = find(i); if (!groups.has(g)) groups.set(g, []); groups.get(g).push(p); });
  for (const ps of groups.values()) {
    const pts = []; for (const p of ps) for (let k = 0; k < p.length; k += 2) pts.push([p[k], p[k + 1]]);
    if (pts.length < 6) continue;
    const cx = pts.reduce((s, q) => s + q[0], 0) / pts.length, cz = pts.reduce((s, q) => s + q[1], 0) / pts.length;
    pts.sort((a, b) => Math.atan2(a[1] - cz, a[0] - cx) - Math.atan2(b[1] - cz, b[0] - cx));
    fillPoly(rbt, [pts.flat()], 1);
  }
}

// distance to the asphalt edge, to building walls, to footways / pedestrian streets, to town-road verges
const asphalt = segField(segsOf((r) => r.d === 1 && r.c !== 'ferry' && r.c !== 'track'), 8);
const footway = segField(segsOf((r) => r.d !== 1 && r.c !== 'ferry' && r.c !== 'pedestrian' && r.c !== 'cycleway'), 4);
const pedestrian = segField(segsOf((r) => r.c === 'pedestrian'), 4);
const verge = segField(segsOf((r) => r.d === 1 && r.c !== 'ferry' && !RURAL.has(r.c), 3.2), 4);
// building distance (for the 7 m halo and the wall margin): EDT over the building mask
function edt(src) {
  const INF = 1e20, n = Math.max(W, H);
  const f = new Float64Array(n), d = new Float64Array(n), v = new Int32Array(n), zz = new Float64Array(n + 1);
  const out = new Float64Array(N);
  const pass = (len) => {
    let k = 0; v[0] = 0; zz[0] = -INF; zz[1] = INF;
    for (let qq = 1; qq < len; qq++) {
      let s = ((f[qq] + qq * qq) - (f[v[k]] + v[k] * v[k])) / (2 * qq - 2 * v[k]);
      while (s <= zz[k]) { k--; s = ((f[qq] + qq * qq) - (f[v[k]] + v[k] * v[k])) / (2 * qq - 2 * v[k]); }
      k++; v[k] = qq; zz[k] = s; zz[k + 1] = INF;
    }
    k = 0;
    for (let qq = 0; qq < len; qq++) { while (zz[k + 1] < qq) k++; d[qq] = (qq - v[k]) * (qq - v[k]) + f[v[k]]; }
  };
  for (let x = 0; x < W; x++) { for (let y = 0; y < H; y++) f[y] = src(y * W + x) ? 0 : INF; pass(H); for (let y = 0; y < H; y++) out[y * W + x] = d[y]; }
  for (let y = 0; y < H; y++) { for (let x = 0; x < W; x++) f[x] = out[y * W + x]; pass(W); for (let x = 0; x < W; x++) out[y * W + x] = Math.sqrt(d[x]); }
  return out;
}
const toBuilding = edt((i) => ctx[i] & B_BUILD);
const crowns = trees.filter((t) => !(t.length > 4 && t[4] < 18)).map((t) => ({ x: t[0] / 10, z: t[1] / 10, r: t[2] / 10 }));
const crown = new Uint8Array(N);
for (const t of crowns) {
  const c0 = Math.max(0, Math.floor(t.x - t.r - near.minx)), c1 = Math.min(W - 1, Math.ceil(t.x + t.r - near.minx));
  const r0 = Math.max(0, Math.floor(t.z - t.r - near.minz)), r1 = Math.min(H - 1, Math.ceil(t.z + t.r - near.minz));
  for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) if ((near.minx + c + 0.5 - t.x) ** 2 + (near.minz + r + 0.5 - t.z) ** 2 <= t.r * t.r) crown[r * W + c] = 1;
}

// ---------- per lawn texel: photo kinds (3x3 cells) and what the game paints there
const sLawn = new Float32Array(N), sVeg = new Float32Array(N), sPave = new Float32Array(N);
const hard = { building: 0, asphalt: 0, water: 0 };
const hardList = [];
for (let r = 0; r < H; r++) for (let c = 0; c < W; c++) {
  const i = r * W + c;
  if (!lawn[i]) continue;
  const x = near.minx + c + 0.5, z = near.minz + r + 0.5;
  let nl = 0, nv = 0, np = 0, n = 0;
  for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
    const k = photoKind(x + a * 0.33, z + b * 0.33);
    if (!k || k & 8) continue;
    n++; if (k & 1) nl++; if (k & 2) nv++; if (k & 4) np++;
  }
  sLawn[i] = n ? nl / n : 0; sVeg[i] = n ? nv / n : 0; sPave[i] = n ? np / n : 0;
  let bad = '';
  if (ctx[i] & B_BUILD || toBuilding[i] < 0.3) { hard.building++; bad = 'building'; }
  if (asphalt[i] < 0.2) { hard.asphalt++; bad = 'asphalt'; }
  if (ctx[i] & B_WATER) { hard.water++; bad = 'water'; }
  if (bad && hardList.length < 50) hardList.push(`${bad} at (${x.toFixed(1)}, ${z.toFixed(1)})`);
  if (bad && FIX) { lawn[i] = 0; gp[i * CH] = 160; }
}

// ---------- components
const comp = new Int32Array(N).fill(-1);
const comps = [];
{
  const stack = new Int32Array(N);
  for (let i = 0; i < N; i++) {
    if (!lawn[i] || comp[i] >= 0) continue;
    const id = comps.length;
    const C = { id, n: 0, x0: 1e9, z0: 1e9, x1: -1e9, z1: -1e9, sx: 0, sz: 0, lawnG: 0, veg: 0, pave: 0, seenN: 0, crownN: 0, paved: 0, plaza: 0, prom: 0, pedfoot: 0, verge: 0, halo: 0, pitch: 0, parking: 0, sand: 0, managed: 0, near: 0 };
    let sp = 0; stack[sp++] = i; comp[i] = id;
    while (sp) {
      const j = stack[--sp];
      const c = j % W, r = (j - c) / W;
      const x = near.minx + c + 0.5, z = near.minz + r + 0.5;
      C.n++; C.sx += x; C.sz += z;
      C.x0 = Math.min(C.x0, x); C.x1 = Math.max(C.x1, x); C.z0 = Math.min(C.z0, z); C.z1 = Math.max(C.z1, z);
      if (crown[j]) C.crownN++;
      else { C.seenN++; C.lawnG += sLawn[j]; C.veg += sVeg[j]; C.pave += sPave[j]; }
      const onPlaza = !!(ctx[j] & B_PLAZA), onProm = !!(ctx[j] & B_PROM), onPF = pedestrian[j] < 0 || footway[j] < 0, onVerge = verge[j] < 0, onHalo = toBuilding[j] < 7;
      if (onPlaza) C.plaza++; if (onProm) C.prom++; if (onPF) C.pedfoot++; if (onVerge) C.verge++; if (onHalo) C.halo++;
      if (onPlaza || onProm || onPF || onVerge || onHalo) C.paved++;
      if (ctx[j] & B_PITCH) C.pitch++; if (ctx[j] & B_PARKING) C.parking++; if (ctx[j] & B_SAND) C.sand++;
      if (ctx[j] & (B_MANAGED | B_PROM) || rbt[j]) C.managed++;
      if (toBuilding[j] < 8 || asphalt[j] < 6) C.near++;
      for (const k of [c > 0 ? j - 1 : -1, c < W - 1 ? j + 1 : -1, r > 0 ? j - W : -1, r < H - 1 ? j + W : -1]) {
        if (k >= 0 && lawn[k] && comp[k] < 0) { comp[k] = id; stack[sp++] = k; }
      }
    }
    C.cx = C.sx / C.n; C.cz = C.sz / C.n;
    const s = Math.max(1, C.seenN);
    C.fLawn = C.lawnG / s; C.fVeg = C.veg / s; C.fPave = C.pave / s; C.fCrown = C.crownN / C.n; C.fPaved = C.paved / C.n;
    // verdict
    const why = [];
    if (C.n < 4) why.push('crumb');
    else if (C.seenN < 3) why.push('unseen (under crowns)');
    else {
      if (C.fVeg < 0.5) why.push(`little vegetation (${(C.fVeg * 100).toFixed(0)}% of the photo)`);
      if (C.fLawn < 0.25) why.push(`little lawn-green (${(C.fLawn * 100).toFixed(0)}%)`);
      if (C.fPave > 0.15) why.push(`paving-like photo (${(C.fPave * 100).toFixed(0)}%)`);
    }
    if (C.fPaved > 0.5 && C.fLawn < 0.45) why.push(`mostly on surfaces the game paves (${(C.fPaved * 100).toFixed(0)}%) without strong photo lawn`);
    if (!(C.managed / C.n >= 0.4 || (C.near / C.n >= 0.8 && C.n <= 400))) why.push(`not in a park, garden, managed grounds or roundabout, nor a small garden / verge (managed ${Math.round((C.managed / C.n) * 100)}%, by a building or street ${Math.round((C.near / C.n) * 100)}%): wild vegetation, a field or a vacant lot`);
    if (C.pitch / C.n > 0.3) why.push('on a sports pitch');
    if (C.parking / C.n > 0.1) why.push('in a car park');
    if (C.sand / C.n > 0.1) why.push('on sand');
    C.why = why;
    comps.push(C);
  }
}
const bad = comps.filter((c) => c.why.length).sort((a, b) => b.n - a.n);
const totalM2 = comps.reduce((s, c) => s + c.n, 0), badM2 = bad.reduce((s, c) => s + c.n, 0);
if (FIX) {
  // Out of the map: a failing patch's texels become "1 m outside a lawn" (bilinear filtering of the SDF then
  // never dips below 0 there, so the ground shader and the grass blades both skip it).
  const drop = new Set(bad.map((c) => c.id));
  let n = 0;
  for (let i = 0; i < N; i++) if (lawn[i] && drop.has(comp[i])) { gp[i * CH] = 160; n++; }
  await sharp(gp, { raw: { width: W, height: H, channels: CH } }).png({ compressionLevel: 9, palette: false }).toFile('public/world/green.png');
  console.log(`--fix: took ${n} m2 in ${bad.length} failing patches out of public/world/green.png`);
}
const lines = [];
lines.push(`lawn: ${totalM2} m2 in ${comps.length} patches`);
lines.push(`HARD: on buildings ${hard.building} m2, on asphalt ${hard.asphalt} m2, in water ${hard.water} m2`);
for (const h of hardList) lines.push('  ' + h);
lines.push(`doubtful patches: ${bad.length} (${badM2} m2)`);
for (const c of bad) lines.push(`  #${c.id} (${c.cx.toFixed(0)}, ${c.cz.toFixed(0)}) ${c.n} m2  lawn ${(c.fLawn * 100).toFixed(0)}% veg ${(c.fVeg * 100).toFixed(0)}% pave ${(c.fPave * 100).toFixed(0)}% crown ${(c.fCrown * 100).toFixed(0)}% gamePaved ${(c.fPaved * 100).toFixed(0)}% [plaza ${c.plaza} prom ${c.prom} foot ${c.pedfoot} verge ${c.verge} halo ${c.halo}] : ${c.why.join('; ')}`);
writeFileSync(`${OUT}/report.txt`, lines.join('\n'));
writeFileSync(`${OUT}/patches.json`, JSON.stringify(comps.map(({ id, n, cx, cz, x0, z0, x1, z1, fLawn, fVeg, fPave, fCrown, fPaved, why }) => ({ id, n, cx, cz, x0, z0, x1, z1, fLawn, fVeg, fPave, fCrown, fPaved, why }))));
console.log(lines.slice(0, 3 + hardList.length + 1).join('\n'));

// ---------- contact sheets: photo | photo + lawn (magenta) for each listed patch
async function sheet(list, name) {
  const TS = 180, COLS = 4, ROWS = 5, PER = COLS * ROWS;
  for (let s = 0; s * PER < list.length; s++) {
    const items = list.slice(s * PER, s * PER + PER);
    const parts = [];
    for (let k = 0; k < items.length; k++) {
      const C = items[k];
      const m = 6;
      const x0 = C.x0 - m, z0 = C.z0 - m, span = Math.max(C.x1 - C.x0, C.z1 - C.z0) + 2 * m;
      const res = TS;
      const ph = Buffer.alloc(res * res * 3), ov = Buffer.alloc(res * res * 3);
      for (let r = 0; r < res; r++) for (let c = 0; c < res; c++) {
        const x = x0 + (c + 0.5) / res * span, z = z0 + (r + 0.5) / res * span;
        const o = (r * res + c) * 3;
        if (sample(x, z, q)) { ph[o] = q[0]; ph[o + 1] = q[1]; ph[o + 2] = q[2]; }
        const gc = Math.floor(x - near.minx), gr = Math.floor(z - near.minz);
        const inL = gc >= 0 && gr >= 0 && gc < W && gr < H && lawn[gr * W + gc] && comp[gr * W + gc] === C.id;
        const inO = gc >= 0 && gr >= 0 && gc < W && gr < H && lawn[gr * W + gc] && comp[gr * W + gc] !== C.id;
        ov[o] = inL ? Math.min(255, ph[o] * 0.4 + 150) : inO ? ph[o] * 0.5 + 60 : ph[o];
        ov[o + 1] = inL ? ph[o + 1] * 0.3 : inO ? ph[o + 1] * 0.5 + 60 : ph[o + 1];
        ov[o + 2] = inL ? Math.min(255, ph[o + 2] * 0.4 + 150) : inO ? ph[o + 2] * 0.5 : ph[o + 2];
      }
      const col = k % COLS, row = Math.floor(k / COLS);
      const left = col * (2 * TS + 14), top = row * (TS + 30);
      parts.push({ input: await sharp(ph, { raw: { width: res, height: res, channels: 3 } }).png().toBuffer(), left, top: top + 22 });
      parts.push({ input: await sharp(ov, { raw: { width: res, height: res, channels: 3 } }).png().toBuffer(), left: left + TS + 2, top: top + 22 });
      const label = `#${C.id} (${C.cx.toFixed(0)},${C.cz.toFixed(0)}) ${C.n}m2 L${(C.fLawn * 100).toFixed(0)} V${(C.fVeg * 100).toFixed(0)} P${(C.fPave * 100).toFixed(0)} G${(C.fPaved * 100).toFixed(0)} ${span.toFixed(0)}m`;
      parts.push({ input: Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${2 * TS + 2}" height="20"><rect width="100%" height="100%" fill="#fff"/><text x="3" y="15" font-family="Consolas,monospace" font-size="13" fill="#000">${label}</text></svg>`), left, top });
    }
    const Wd = COLS * (2 * TS + 14), Hd = Math.ceil(items.length / COLS) * (TS + 30);
    await sharp({ create: { width: Wd, height: Hd, channels: 3, background: { r: 255, g: 255, b: 255 } } }).composite(parts).jpeg({ quality: 88 }).toFile(`${OUT}/${name}_${String(s + 1).padStart(2, '0')}.jpg`);
  }
}
await sheet(bad, 'doubtful');
// and a sample of the accepted patches, largest first, to eyeball what passes
await sheet(comps.filter((c) => !c.why.length).sort((a, b) => b.n - a.n).slice(0, 40), 'accepted');
console.log(`report: ${OUT}/report.txt; sheets: ${OUT}/doubtful_*.jpg, ${OUT}/accepted_*.jpg`);
process.exitCode = !FIX && hard.building + hard.asphalt + hard.water + bad.length > 0 ? 1 : 0;
