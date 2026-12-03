// Bakes Ponta da Areia: the spit of dunes, scrub and salt marsh between the Mata, the Guadiana's breakwater
// (the molhe: a road on a rubble training wall, then the jetty out to sea) and the beach, south of the near box.
// Run after tools/fetch-ponta.mjs (DGT 2023 aerial photos + OSM) and tools/bake-coast.mjs.
//
// There is no open bare-earth survey of it here (the DGT LiDAR the near box uses stops at z 1713), so the ground
// is modelled from what the photos and OpenStreetMap say is where, at the levels measured on the reference
// imagery (Google 3D tiles, compared only: nothing of them is baked in):
//  - salt marsh (the photo's purple-brown glasswort) flat ~1.2 m over mean sea level, its pools below the water
//  - dunes: hummocks where the infrared sees the shrubs (white broom, juniper, lentisk grow on them), open sand
//    flats and blowouts lower between them, and the foredune ridge behind the beach
//  - the beach: the same profile the far ground and the surf use (world/sea.ts)
//  - the molhe: its concrete road on the wall's crown (~4.3 m over mean sea level), the rocks down into the river
//  - the sand roads and tracks levelled across; the boardwalks to the beach stand on posts over the dunes
// The near box's last LiDAR row is the north edge (the game blends onto it, world/ponta.ts).
//
// Output (public/world/):
//   ponta.json      box, grid, features (molhe line, boardwalks, roads, pools) in game metres
//   ponta.bin       Float32 heights (game y), row-major nx * nz
//   ponta.webp      the aerial photo on the game grid (0.6 m/px), the ground's colour
//   ponta-mask.png  1 m/px: R shrub cover, G salt marsh, B road (128 sand, 255 concrete)
// node tools/bake-ponta.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import sharp from 'sharp';

const B = { minx: -319, minz: 1713, maxx: 1177, maxz: 3001 };   // x on the near grid (2 m), z = its last row
const STEP = 4;
const W = B.maxx - B.minx, H = B.maxz - B.minz;                  // the 1 m class grid
const NX = W / STEP + 1, NZ = H / STEP + 1;
const WL = -3.4, BED = WL - 1.7, MSL = -3.7;

// ---------------------------------------------------------------- the photos on the game grid
const idx = JSON.parse(readFileSync('data/raw/ortho-ponta/index.json', 'utf8'));
async function mosaic(kind, mpp) {
  const src = idx.tile / idx.tilePx;   // 0.3 m
  const w = Math.round(W / src), h = Math.round(H / src);
  const comps = [];
  for (const t of idx.tiles) {
    const left = Math.round((idx.x0 + t.c * idx.tile - B.minx) / src), top = Math.round((idx.z0 + t.r * idx.tile - B.minz) / src);
    const ex0 = Math.max(0, -left), ey0 = Math.max(0, -top), ex1 = Math.min(idx.tilePx, w - left), ey1 = Math.min(idx.tilePx, h - top);
    if (ex1 <= ex0 || ey1 <= ey0) continue;
    const input = await sharp(`data/raw/ortho-ponta/${kind}_${t.c}_${t.r}.png`).removeAlpha().extract({ left: ex0, top: ey0, width: ex1 - ex0, height: ey1 - ey0 }).toBuffer();
    comps.push({ input, left: left + ex0, top: top + ey0 });
  }
  const big = await sharp({ create: { width: w, height: h, channels: 3, background: '#000' }, limitInputPixels: false }).composite(comps).removeAlpha().raw().toBuffer();
  const ow = Math.round(W / mpp), oh = Math.round(H / mpp);
  const data = await sharp(big, { raw: { width: w, height: h, channels: 3 }, limitInputPixels: false }).resize(ow, oh, { kernel: 'lanczos3' }).removeAlpha().raw().toBuffer();
  return { data, w: ow, h: oh };
}
console.log('photosâ€¦');
const rgb = await mosaic('rgb', 1), irg = await mosaic('irg', 1);
{
  const p = await mosaic('rgb', 0.6);
  await sharp(p.data, { raw: { width: p.w, height: p.h, channels: 3 } }).webp({ quality: 72 }).toFile('public/world/ponta.webp');
}

// ---------------------------------------------------------------- OpenStreetMap
const O = { lat: 37.19463, lon: -7.41563 }, phi = (O.lat * Math.PI) / 180;
const M_LAT = 111132.92 - 559.82 * Math.cos(2 * phi) + 1.175 * Math.cos(4 * phi);
const M_LON = 111412.84 * Math.cos(phi) - 93.5 * Math.cos(3 * phi);
const P = (n) => [(n.lon - O.lon) * M_LON, (O.lat - n.lat) * M_LAT];
const osm = JSON.parse(readFileSync('data/raw/ponta-osm.json', 'utf8'));
const nodes = new Map();
for (const e of osm.elements) if (e.type === 'node') nodes.set(e.id, e);
const ways = osm.elements.filter((e) => e.type === 'way' && e.tags).map((e) => ({ id: e.id, tags: e.tags, pts: e.nodes.map((id) => nodes.get(id)).filter(Boolean).map(P) }));
const inBox = (pts, m) => pts.some(([x, z]) => x > B.minx - m && x < B.maxx + m && z > B.minz - m && z < B.maxz + m);
const sel = (f, m = 30) => ways.filter((w) => f(w.tags) && inBox(w.pts, m));
// the molhe: OSM's service road on the training wall (from the Grand Beach Club's roundabout to the beach), then
// the footway along the jetty's crown out to the tip
const molheRoad = sel((t) => t.highway === 'residential' && !t.name).filter((w) => w.pts.length >= 5).sort((a, b) => b.pts[b.pts.length - 1][1] - a.pts[a.pts.length - 1][1])[0];
const jettyWalk = ways.find((w) => w.tags.highway === 'footway' && !w.tags.bridge && w.pts.some(([x, z]) => z > 3400 && x > 1300));
if (!molheRoad || !jettyWalk) throw new Error('molhe road / jetty footway not found in OSM');
const jw = jettyWalk.pts[0][1] > jettyWalk.pts[jettyWalk.pts.length - 1][1] ? jettyWalk.pts.slice().reverse() : jettyWalk.pts;
const molhe = [...molheRoad.pts, ...jw];
const sandRoads = sel((t) => (t.highway === 'unclassified' || t.highway === 'track') && /dirt|sand|unpaved|ground|gravel|compacted/.test(t.surface ?? 'dirt'));
const boardwalks = sel((t) => t.highway === 'footway' && t.bridge === 'yes', 0);
const pools = sel((t) => t.natural === 'water', 0).filter((w) => w.pts.length > 3);
const world = JSON.parse(readFileSync('public/world/world.json', 'utf8'));
const river = world.areas.filter((a) => a.k === 'water').map((a) => { const p = []; for (let i = 0; i < a.p.length; i += 2) p.push([a.p[i] / 10, a.p[i + 1] / 10]); return p; }).filter((p) => inBox(p, 0));
console.log(`osm: molhe ${molhe.length} pts, ${sandRoads.length} sand roads, ${boardwalks.length} boardwalks, ${pools.length} pools, ${river.length} river polygons`);
const coast = JSON.parse(readFileSync('public/world/coast.json', 'utf8'));

// ---------------------------------------------------------------- geometry helpers
const inPoly = (p, x, z) => {
  let ins = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const [xi, zi] = p[i], [xj, zj] = p[j];
    if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) ins = !ins;
  }
  return ins;
};
/** Nearest point on a polyline: distance, arclength, signed offset (+ on the left of its direction). */
const onLine = (pl, x, z) => {
  let best = Infinity, s = 0, off = 0, acc = 0;
  for (let i = 0; i < pl.length - 1; i++) {
    const [ax, az] = pl[i], [bx, bz] = pl[i + 1];
    const dx = bx - ax, dz = bz - az, L = Math.hypot(dx, dz) || 1e-6;
    const t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (L * L)));
    const px = ax + dx * t, pz = az + dz * t, d = Math.hypot(x - px, z - pz);
    if (d < best) { best = d; s = acc + t * L; off = ((x - ax) * dz - (z - az) * dx) / L; }
    acc += L;
  }
  return { d: best, s, off, len: acc };
};
const lineLen = (pl) => { let s = 0; for (let i = 1; i < pl.length; i++) s += Math.hypot(pl[i][0] - pl[i - 1][0], pl[i][1] - pl[i - 1][1]); return s; };
const pointAt = (pl, s) => {
  for (let i = 0; i < pl.length - 1; i++) {
    const L = Math.hypot(pl[i + 1][0] - pl[i][0], pl[i + 1][1] - pl[i][1]);
    if (s <= L || i === pl.length - 2) { const t = Math.min(1, s / L); return [pl[i][0] + (pl[i + 1][0] - pl[i][0]) * t, pl[i][1] + (pl[i + 1][1] - pl[i][1]) * t]; }
    s -= L;
  }
  return pl[pl.length - 1];
};
const cl = coast.line, nCl = cl.length / 2;
/** Signed distance to the coastline, + toward the sea (as world/sea.ts). */
const seaD = (x, z) => {
  let best = Infinity, sign = 1;
  for (let i = 0; i < nCl - 1; i++) {
    const ax = cl[i * 2], az = cl[i * 2 + 1], bx = cl[i * 2 + 2], bz = cl[i * 2 + 3];
    const dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz || 1;
    const t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / L2));
    const px = ax + dx * t, pz = az + dz * t, d = Math.hypot(x - px, z - pz);
    if (d < best - 1e-6) {
      best = d;
      let nx = -dz, nz = dx;
      if (t >= 1 && i < nCl - 2) { nx += -(cl[i * 2 + 5] - bz); nz += cl[i * 2 + 4] - bx; }
      else if (t <= 0 && i > 0) { nx += -(az - cl[i * 2 - 1]); nz += ax - cl[i * 2 - 2]; }
      sign = (x - px) * nx + (z - pz) * nz >= 0 ? 1 : -1;
    }
  }
  return best * sign;
};
const profile = (d) => {   // world/sea.ts
  if (d < -22) return WL + 1.5 + (-22 - d) * 0.07;
  if (d < 0) return WL + 1.5 * (-d / 22);
  if (d < 50) return WL - 2.2 * (d / 50);
  if (d < 400) return WL - 2.2 - 5 * ((d - 50) / 350);
  return WL - 7.2;
};
const hash = (a, b, c) => { let h = Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263) + Math.imul(c | 0, 2147483647); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const vnoise = (x, z, seed) => {
  const ix = Math.floor(x), iz = Math.floor(z), fx = x - ix, fz = z - iz, sx = fx * fx * (3 - 2 * fx), sz = fz * fz * (3 - 2 * fz);
  return (hash(ix, iz, seed) * (1 - sx) + hash(ix + 1, iz, seed) * sx) * (1 - sz) + (hash(ix, iz + 1, seed) * (1 - sx) + hash(ix + 1, iz + 1, seed) * sx) * sz;
};
const smooth = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
/** Separable box blur (radius r px), repeated `n` times ~ gaussian. */
function blur(src, w, h, r, n = 2) {
  let a = Float32Array.from(src), b = new Float32Array(a.length);
  for (let k = 0; k < n; k++) {
    for (let j = 0; j < h; j++) { let acc = 0; const row = j * w; for (let i = -r; i <= r; i++) acc += a[row + Math.min(w - 1, Math.max(0, i))]; for (let i = 0; i < w; i++) { b[row + i] = acc / (2 * r + 1); acc += a[row + Math.min(w - 1, i + r + 1)] - a[row + Math.max(0, i - r)]; } }
    for (let i = 0; i < w; i++) { let acc = 0; for (let j = -r; j <= r; j++) acc += b[Math.min(h - 1, Math.max(0, j)) * w + i]; for (let j = 0; j < h; j++) { a[j * w + i] = acc / (2 * r + 1); acc += b[Math.min(h - 1, j + r + 1) * w + i] - b[Math.max(0, j - r) * w + i]; } }
  }
  return a;
}

// ---------------------------------------------------------------- what the photos see (1 m)
const N = W * H;
const vegPx = new Float32Array(N), marshPx = new Float32Array(N), waterPx = new Float32Array(N), darkWet = new Float32Array(N);
for (let i = 0; i < N; i++) {
  const r = rgb.data[i * 3] / 255, g = rgb.data[i * 3 + 1] / 255, b = rgb.data[i * 3 + 2] / 255;
  const nir = irg.data[i * 3] / 255, red = irg.data[i * 3 + 1] / 255;
  const ndvi = (nir - red) / (nir + red + 1e-3), lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  waterPx[i] = ndvi < -0.04 && lum < 0.4 ? 1 : 0;
  // shrubs and trees: green in the photo, bright in the infrared
  vegPx[i] = ndvi > 0.3 && g - r > -0.012 && lum < 0.36 ? 1 : 0;
  // glasswort marsh: purple-brown, a little green in the infrared, dark
  marshPx[i] = ndvi > 0.12 && r - g > 0.012 && lum < 0.32 ? 1 : 0;
  // wet mud and creeks in the marsh: the darkest, least red
  darkWet[i] = lum < 0.17 && ndvi < 0.28 ? 1 : 0;
}
const veg = blur(vegPx, W, H, 1, 1);
const marshArea = blur(marshPx, W, H, 6, 2);         // the marsh is a region, not pixels
const marsh = new Float32Array(N);
for (let i = 0; i < N; i++) marsh[i] = smooth(0.32, 0.55, marshArea[i]);
const marshS = blur(marsh, W, H, 3, 2);
const vegS = blur(veg, W, H, 4, 2), vegL = blur(veg, W, H, 12, 2);
const water1 = blur(waterPx, W, H, 2, 1);
const at1 = (f, x, z) => { const i = Math.min(W - 1, Math.max(0, Math.floor(x - B.minx))), j = Math.min(H - 1, Math.max(0, Math.floor(z - B.minz))); return f[j * W + i]; };

// ---------------------------------------------------------------- heights (4 m grid)
const hgt = new Float32Array(NX * NZ);
const molheLen = lineLen(molhe), roadLen = lineLen(molheRoad.pts);
// the wall's crown: the road at ~4.3 m over mean sea level, down to the beach at its end; the jetty's crest lower
const crown = (s) => (s < roadLen - 160 ? 0.6 : s < roadLen ? 0.6 - ((s - (roadLen - 160)) / 160) * 0.9 : -0.3);
const sandRoadLines = sandRoads.map((w) => ({ pts: w.pts, len: lineLen(w.pts), half: w.tags.highway === 'track' ? 2.2 : 3.6 }));
const ground = (x, z) => {
  // dunes: hummocks under the shrubs, sand flats between; a long swell
  const v = at1(vegS, x, z), vl = at1(vegL, x, z);
  let y = -1.35 + 1.25 * v + 0.7 * (vl - 0.35) + (vnoise(x / 28, z / 28, 3) - 0.5) * 0.9 + (vnoise(x / 9, z / 9, 4) - 0.5) * 0.35;
  // salt marsh: flat, ~1.2 m over mean sea level
  const m = at1(marshS, x, z);
  y = y + (MSL + 1.2 + (vnoise(x / 6, z / 6, 7) - 0.5) * 0.12 - y) * m;
  return y;
};
// the sand roads follow the ground, smoothed along their length
const roadTargets = sandRoadLines.map((r) => {
  const n = Math.max(2, Math.ceil(r.len / 4)), raw = [];
  for (let k = 0; k <= n; k++) { const [x, z] = pointAt(r.pts, (r.len * k) / n); raw.push(ground(x, z)); }
  const sm = raw.map((_, k) => { let a = 0, c = 0; for (let j = -12; j <= 12; j++) { const v = raw[Math.min(n, Math.max(0, k + j))]; a += v; c++; } return a / c; });
  return (s) => sm[Math.min(n, Math.max(0, Math.round((s / r.len) * n)))];
});
let minH = Infinity, maxH = -Infinity;
for (let iz = 0; iz < NZ; iz++) for (let ix = 0; ix < NX; ix++) {
  const x = B.minx + ix * STEP, z = B.minz + iz * STEP;
  let y = ground(x, z);
  const d = seaD(x, z);
  // the foredune ridge behind the beach, then the beach and the sea floor
  y += Math.exp(-(((d + 72) / 20) ** 2)) * 1.1;
  y = y + (profile(d) - y) * smooth(-95, -42, d);
  // the marsh's pools
  for (const p of pools) if (inPoly(p.pts, x, z)) { y = Math.min(y, WL - 0.8); break; }
  // sand roads: levelled across, blended at the edges
  sandRoadLines.forEach((r, k) => {
    const o = onLine(r.pts, x, z);
    const w = 1 - smooth(r.half, r.half + 5, o.d);
    if (w > 0) {
      let t = roadTargets[k](o.s);
      // ramp up onto the molhe road where the two meet
      const mo = onLine(molhe, x, z);
      t = t + (crown(mo.s) - t) * (1 - smooth(8, 45, mo.d));
      y = y + (t - y) * w;
    }
  });
  // the molhe: road on the crown (+ river side = left of its direction), rocks down into the river, a sand bank
  // on the land side; past the road's end the sand has buried the wall up to the beach
  const mo = onLine(molhe, x, z);
  const c = crown(mo.s), o = mo.off;
  if (o > 3.6) y = Math.max(BED, o < 6.5 ? c - (o - 3.6) * 0.12 : c - 0.35 - (o - 6.5) * 1.35);   // rocks, then the river
  else if (o > -4.2) y = c;                                                                         // the road / walkway
  else if (o > -16) y = c + (y - c) * smooth(4.2, 16, -o);                                          // the sand bank
  // east of the wall it is all river
  if (o > 12) y = Math.min(y, BED);
  hgt[iz * NX + ix] = y;
  minH = Math.min(minH, y); maxH = Math.max(maxH, y);
}
console.log(`heights ${minH.toFixed(2)}..${maxH.toFixed(2)}`);
writeFileSync('public/world/ponta.bin', Buffer.from(hgt.buffer));

// ---------------------------------------------------------------- the mask (1 m)
const mask = Buffer.alloc(N * 3);
const segs = (pl, half) => ({ pl, half });
const roadMask = [...sandRoadLines.map((r) => segs(r.pts, r.half)), segs(molheRoad.pts, 3.8)];
const roadKind = (x, z) => {
  let k = 0;
  roadMask.forEach((r, i) => {
    const o = onLine(r.pl, x, z);
    const w = 1 - smooth(r.half - 0.6, r.half + 0.6, o.d);
    if (w > 0) k = Math.max(k, (i === roadMask.length - 1 ? 255 : 128) * (w > 0.5 ? 1 : w * 2));
  });
  return k;
};
// coarse road lookup: only test pixels within 12 m of a road (4 m tiles)
const nearRoad = new Uint8Array(Math.ceil(W / 4) * Math.ceil(H / 4));
for (let j = 0; j < Math.ceil(H / 4); j++) for (let i = 0; i < Math.ceil(W / 4); i++) {
  const x = B.minx + i * 4 + 2, z = B.minz + j * 4 + 2;
  nearRoad[j * Math.ceil(W / 4) + i] = roadMask.some((r) => onLine(r.pl, x, z).d < r.half + 6) ? 1 : 0;
}
for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
  const k = j * W + i, x = B.minx + i + 0.5, z = B.minz + j + 0.5;
  mask[k * 3] = Math.round(Math.min(1, veg[k] * 1.1) * 255);
  mask[k * 3 + 1] = Math.round(marsh[k] * 255);
  mask[k * 3 + 2] = nearRoad[Math.floor(j / 4) * Math.ceil(W / 4) + Math.floor(i / 4)] ? Math.round(roadKind(x, z)) : 0;
}
await sharp(mask, { raw: { width: W, height: H, channels: 3 } }).png({ compressionLevel: 9 }).toFile('public/world/ponta-mask.png');

// ---------------------------------------------------------------- features
const r1 = (v) => Math.round(v * 10) / 10;
const flat = (pl) => pl.flat().map(r1);
const meta = {
  note: 'Ponta da Areia (tools/bake-ponta.mjs): DGT 2023 aerial photos (CC BY 4.0) and OpenStreetMap (ODbL); heights modelled, game metres',
  box: B, step: STEP, nx: NX, nz: NZ,
  molhe: flat(molhe), molheRoadLen: r1(roadLen), molheLen: r1(molheLen),
  boardwalks: boardwalks.map((w) => flat(w.pts)),
  sandRoads: sandRoadLines.map((r) => ({ pts: flat(r.pts), half: r.half })),
  pools: pools.map((w) => flat(w.pts)),
};
writeFileSync('public/world/ponta.json', JSON.stringify(meta));
console.log(`ponta: ${NX}x${NZ} grid, ${meta.boardwalks.length} boardwalks, ${meta.pools.length} pools, molhe ${r1(molheLen)} m (road ${r1(roadLen)} m)`);
