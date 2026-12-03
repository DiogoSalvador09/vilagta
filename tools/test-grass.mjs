// Placement test for the grass cards (src/world/vegetation/grass.ts): replays, on the CPU, exactly where the
// vertex shader stands every card of every lawn tile (same layout, tile variants, lawn-SDF half-width rule)
// and checks the whole footprint of each card that would be drawn against the vector data, independent of the
// lawn map: buildings (OSM + extra), drivable asphalt, footways / paths / pedestrian streets (the game paves
// them), water and pools. Plazas are counted (lawn beds inside squares are real) but not failed.
//   node tools/test-grass.mjs            exit 1 on any violation
import { readFileSync } from 'node:fs';
import sharp from 'sharp';

// --- constants mirrored from src/world/vegetation/grass.ts (checked below against the source)
const T = 4, SP = 0.14, CARD_W = 0.3, GRASS_EDGE = 0.04, GRASS_MIN_HW = 0.02, WIDEN = 1.6;
const src = readFileSync('src/world/vegetation/grass.ts', 'utf8');
for (const [name, v] of Object.entries({ T, SP, CARD_W, GRASS_EDGE, GRASS_MIN_HW, WIDEN })) {
  const m = src.match(new RegExp(`\\b${name} = ([0-9.]+)`));
  if (!m || Number(m[1]) !== v) { console.error(`test-grass: ${name} is ${m?.[1]} in grass.ts, ${v} here: update the test`); process.exit(2); }
}
const GRASS_SDF = -(GRASS_EDGE + GRASS_MIN_HW);
const PATH_TOL = 0.5;
const HW_MAX = (CARD_W / 2) * 1.15 * 1.08 * WIDEN;   // largest half-width the shader can ask for

function hash3(i, j, k) {
  let h = Math.imul(i, 374761393) + Math.imul(j, 668265263) + Math.imul(k, 2147483647);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
const n = Math.round(T / SP);
const LX = [], LZ = [];
for (let iz = 0; iz < n; iz++) for (let ix = 0; ix < n; ix++) {
  LX.push((ix + 0.5 + (hash3(ix, iz, 1) - 0.5) * 0.9) * SP);
  LZ.push((iz + 0.5 + (hash3(ix, iz, 2) - 0.5) * 0.9) * SP);
}

const world = JSON.parse(readFileSync('public/world/world.json', 'utf8'));
let extra = [];
try { extra = JSON.parse(readFileSync('public/world/extra-buildings.json', 'utf8')).buildings; } catch { /* optional */ }
const near = { minx: world.play[0] - 200, minz: world.play[1] - 200 };
const { data, info } = await sharp('public/world/green.png').raw().toBuffer({ resolveWithObject: true });
const W = info.width, H = info.height, CH = info.channels;
const R = (c, r) => data[(Math.min(H - 1, Math.max(0, r)) * W + Math.min(W - 1, Math.max(0, c))) * CH];
/** GPU-style bilinear sample of the lawn SDF (m). */
function sdfAt(x, z) {
  const fx = x - near.minx - 0.5, fz = z - near.minz - 0.5;
  const c = Math.floor(fx), r = Math.floor(fz), u = fx - c, v = fz - r;
  // the texture is 8-bit: interpolate the stored bytes like the sampler does
  const a = R(c, r) * (1 - u) + R(c + 1, r) * u, b = R(c, r + 1) * (1 - u) + R(c + 1, r + 1) * u;
  return ((a * (1 - v) + b * v) - 128) / 32;
}

// --- vector data on an 8 m grid
const G = 8;
const grid = new Map();
const key = (gx, gz) => gx * 100003 + gz;
const add = (x0, z0, x1, z1, item) => {
  for (let gx = Math.floor(x0 / G); gx <= Math.floor(x1 / G); gx++) for (let gz = Math.floor(z0 / G); gz <= Math.floor(z1 / G); gz++) {
    const k = key(gx, gz);
    if (!grid.has(k)) grid.set(k, []);
    grid.get(k).push(item);
  }
};
const dm = (a) => a.map((v) => v / 10);
const bbox = (p) => { let a = Infinity, b = Infinity, c = -Infinity, d = -Infinity; for (let i = 0; i < p.length; i += 2) { a = Math.min(a, p[i]); c = Math.max(c, p[i]); b = Math.min(b, p[i + 1]); d = Math.max(d, p[i + 1]); } return [a, b, c, d]; };
for (const b of [...world.buildings, ...extra]) { const p = dm(b.p), bb = bbox(p); add(bb[0], bb[1], bb[2], bb[3], { kind: 'building', rings: [p] }); }
for (const a of world.areas) {
  const kind = a.k === 'water' || a.k === 'pool' ? 'water' : a.k === 'plaza' ? 'plaza' : null;
  if (!kind) continue;
  const rings = [dm(a.p), ...(a.h ?? []).map(dm)], bb = bbox(rings[0]);
  add(bb[0], bb[1], bb[2], bb[3], { kind, rings });
}
for (const r of world.roads) {
  if (r.c === 'ferry') continue;
  const p = dm(r.p), hw = (r.w ?? 3) / 2;
  const kind = r.d === 1 ? 'asphalt' : 'path';
  for (let i = 0; i + 3 < p.length; i += 2) {
    const s = { kind, ax: p[i], az: p[i + 1], bx: p[i + 2], bz: p[i + 3], hw, c: r.c };
    add(Math.min(s.ax, s.bx) - hw, Math.min(s.az, s.bz) - hw, Math.max(s.ax, s.bx) + hw, Math.max(s.az, s.bz) + hw, s);
  }
}
const pip = (rings, x, z) => {
  let c = false;
  for (const p of rings) for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) {
    const xi = p[i], zi = p[i + 1], xj = p[j], zj = p[j + 1];
    if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) c = !c;
  }
  return c;
};
function hits(x, z) {
  const out = new Set();
  for (const it of grid.get(key(Math.floor(x / G), Math.floor(z / G))) ?? []) {
    if (it.rings) { if (pip(it.rings, x, z)) out.add(it.kind); continue; }
    const dx = it.bx - it.ax, dz = it.bz - it.az, L = dx * dx + dz * dz;
    const u = L > 0 ? Math.max(0, Math.min(1, ((x - it.ax) * dx + (z - it.az) * dz) / L)) : 0;
    const ex = x - it.ax - u * dx, ez = z - it.az - u * dz;
    // Footways are mostly drawn with a default width (2.4 m) and sit up to half a metre off the photo: the
    // edge half-metre of a footway is the photo's call (the lawn map only keeps lawn the photo sees there).
    const hw = it.kind === 'path' && it.c !== 'pedestrian' ? Math.max(0.4, it.hw - PATH_TOL) : it.hw;
    if (ex * ex + ez * ez < hw * hw) out.add(it.kind === 'path' && it.c === 'pedestrian' ? 'pedestrian' : it.kind);
  }
  return out;
}

// --- every tile the game lists (same rule as buildGrass)
const tw = Math.ceil(W / T), th = Math.ceil(H / T);
const has = new Uint8Array(tw * th);
const thr = 128 + 32 * (GRASS_SDF + 0.05);
for (let z = 0; z < H; z++) for (let x = 0; x < W; x++) {
  if (data[(z * W + x) * CH] >= thr) continue;
  const tx = Math.floor(x / T), tz = Math.floor(z / T), fx = x - tx * T, fz = z - tz * T;
  for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
    if ((dx < 0 && fx > 0) || (dx > 0 && fx < T - 1) || (dz < 0 && fz > 0) || (dz > 0 && fz < T - 1)) continue;
    const ax = tx + dx, az = tz + dz;
    if (ax >= 0 && az >= 0 && ax < tw && az < th) has[az * tw + ax] = 1;
  }
}
let tiles = 0, cards = 0, onPlaza = 0;
const bad = { building: [], asphalt: [], path: [], pedestrian: [], water: [], outside: [] };
const RING = 8;
for (let tz = 0; tz < th; tz++) for (let tx = 0; tx < tw; tx++) {
  if (!has[tz * tw + tx]) continue;
  tiles++;
  const v = Math.floor(hash3(tx, tz, 9) * 8);
  const x0 = near.minx + tx * T, z0 = near.minz + tz * T;
  for (let k = 0; k < LX.length; k++) {
    let lx = LX[k], lz = LZ[k];
    if (v >= 4) lx = T - lx;
    let cx = lx - T / 2, cz = lz - T / 2;
    const rot = v % 4;
    if (rot === 1) [cx, cz] = [-cz, cx]; else if (rot === 2) [cx, cz] = [-cx, -cz]; else if (rot === 3) [cx, cz] = [cz, -cx];
    const x = x0 + T / 2 + cx, z = z0 + T / 2 + cz;
    const sdf = sdfAt(x, z);
    const hwc = Math.min(HW_MAX, Math.max(0, -sdf - GRASS_EDGE));
    if (hwc < GRASS_MIN_HW) continue;
    cards++;
    // the card can turn any way: its base is anywhere on the circle of radius hwc
    const found = new Set();
    for (let j = 0; j <= RING; j++) {
      const a = (j / RING) * Math.PI * 2, rr = j === RING ? 0 : hwc;
      const px = x + Math.cos(a) * rr, pz = z + Math.sin(a) * rr;
      for (const h of hits(px, pz)) found.add(h);
      // and the lawn map itself: the base must be on lawn texels (centre < 0) or within half a texel of one
      if (sdfAt(px, pz) > 0.05) found.add('outside');
    }
    if (found.has('plaza')) onPlaza++;
    for (const f of found) if (bad[f] && bad[f].length < 2000) bad[f].push([+x.toFixed(2), +z.toFixed(2), +hwc.toFixed(2)]);
  }
}
console.log(`grass placement: ${tiles} lawn tiles, ${cards} cards drawn at full density (${(cards * SP * SP).toFixed(0)} m2 of card cells), ${onPlaza} on mapped squares (lawn beds in squares: allowed)`);
let fail = 0;
for (const [k, list] of Object.entries(bad)) {
  console.log(`  ${k.padEnd(11)} ${String(list.length).padStart(6)}${list.length ? '  e.g. ' + list.slice(0, 6).map((p) => `(${p[0]}, ${p[1]}) hw ${p[2]}`).join('  ') : ''}`);
  fail += list.length;
}
console.log(fail ? `FAIL: ${fail} cards touch something that isn't lawn` : 'PASS: no card touches a building, asphalt, a footway, a pedestrian street, water or a non-lawn texel');
process.exit(fail ? 1 : 0);
