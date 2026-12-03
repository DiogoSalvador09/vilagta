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
//   ponta.webp      the aerial photo on the game grid (0.75 m/px), the ground's colour
//   ponta-mask.png  1 m/px: R shrub cover, G salt marsh, B road (128 sand, 255 concrete)
// node tools/bake-ponta.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import sharp from 'sharp';

const B = { minx: -1831, minz: 1713, maxx: 1177, maxz: 3001 };  // x on the near grid (2 m) from its west edge, z = its last row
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
  const p = await mosaic('rgb', 0.75);   // 4011 px wide: under the 4096 texture limit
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

// ---------------------------------------------------------------- the waterline: the photo's, not OSM's
// OSM's coastline here is the high-water line: in the 2023 photo the water's edge is 40-70 m further out and the beach
// that much wider. Over the box, move the coastline and the sand beaches on it out to the first solid water the photo
// sees along the seaward normal, tapering back to OSM's line at the box's ends; the groyne's spike (a vertex not
// facing the sea) goes, the sand has it. Always from OSM's line (kept as osmLine / osmBeaches), so a re-run gives
// the same coast; tools/bake-coast.mjs writes coast.json fresh from OSM (then re-run this).
{
  const sm = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
  const TAPER = 200, weight = (x, z) => (z > B.minz + 20 && z < B.maxz - 20 ? sm(B.minx, B.minx + TAPER, x) * (1 - sm(B.maxx - TAPER, B.maxx, x)) : 0);
  const isWater = (x, z) => {
    const i = Math.floor(x - B.minx), j = Math.floor(z - B.minz);
    if (i < 0 || j < 0 || i >= W || j >= H) return false;
    const k = (j * W + i) * 3, r = rgb.data[k] / 255, g = rgb.data[k + 1] / 255, b = rgb.data[k + 2] / 255;
    const nir = irg.data[k] / 255, red = irg.data[k + 1] / 255;
    return (nir - red) / (nir + red + 1e-3) < -0.04 && 0.2126 * r + 0.7152 * g + 0.0722 * b < 0.4;
  };
  /** Metres along the seaward normal to the first 5 m that are (4/5) water. */
  const shiftAt = (x, z, nx, nz) => {
    for (let s = -30; s <= 160; s++) {
      let n = 0;
      for (let k = 0; k < 5; k++) if (isWater(x + nx * (s + k), z + nz * (s + k))) n++;
      if (n >= 4) return s;
    }
    return 0;
  };
  const base = coast.osmLine ?? coast.line, baseB = coast.osmBeaches ?? coast.beaches;
  /** Resample the stretches in the box every 10 m and move each point out to the photo's water. `seaSign`: +1 when
   *  the sea is on the right of the polyline's direction, -1 on its left. */
  const fit = (pts, seaSign) => {
    const P = [], n = pts.length / 2;   // [x, z, nx, nz, weight]
    for (let i = 0; i < n - 1; i++) {
      const ax = pts[2 * i], az = pts[2 * i + 1], bx = pts[2 * i + 2], bz = pts[2 * i + 3], L = Math.hypot(bx - ax, bz - az) || 1;
      const touches = Math.max(ax, bx) > B.minx && Math.min(ax, bx) < B.maxx && Math.max(az, bz) > B.minz && Math.min(az, bz) < B.maxz;
      const k = touches ? Math.max(1, Math.ceil(L / 10)) : 1, tx = (bx - ax) / L, tz = (bz - az) / L;
      for (let q = 0; q < k; q++) {
        const x = ax + ((bx - ax) * q) / k, z = az + ((bz - az) * q) / k, w = weight(x, z), nx = -tz * seaSign, nz = tx * seaSign;
        if (w > 0 && nz < 0.5) continue;                      // not facing the open sea (the groyne's sides): drop
        P.push([x, z, nx, nz, w]);
      }
    }
    P.push([pts[pts.length - 2], pts[pts.length - 1], 0, 0, 0]);
    // the photo's shift per point, then a running median (waves, foam patches) and a mean along the coast
    const raw = P.map(([x, z, nx, nz, w]) => (w > 0 ? shiftAt(x, z, nx, nz) : 0));
    const med = raw.map((_, i) => { const a = raw.slice(Math.max(0, i - 4), i + 5).sort((p, q) => p - q); return a[a.length >> 1]; });
    const avg = med.map((_, i) => { const a = med.slice(Math.max(0, i - 3), i + 4); return a.reduce((p, q) => p + q, 0) / a.length; });
    const out = [];
    P.forEach(([x, z, nx, nz, w], i) => {
      const s = avg[i] * w, px = Math.round((x + nx * s) * 10) / 10, pz = Math.round((z + nz * s) * 10) / 10;
      if (out.length && Math.hypot(px - out[out.length - 2], pz - out[out.length - 1]) < 0.5) return;   // repeated vertex
      out.push(px, pz);
    });
    return out;
  };
  // which side of each beach the sea is on: the side of the coastline's sea at its middle
  const lineSide = (x, z) => {
    let best = Infinity, side = 1;
    for (let i = 0; i + 3 < base.length; i += 2) {
      const ax = base[i], az = base[i + 1], dx = base[i + 2] - ax, dz = base[i + 3] - az, L2 = dx * dx + dz * dz || 1;
      const t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / L2)), d = Math.hypot(x - ax - t * dx, z - az - t * dz);
      if (d < best) { best = d; side = dx * (z - az) - dz * (x - ax) >= 0 ? 1 : -1; }   // + on the right: the sea
    }
    return side;
  };
  const beachSea = (b) => {
    // probe 30 m either side of the beach's middle segment: the sea side is the one on the coastline's right
    const m = Math.floor(b.length / 4) * 2, ax = b[m], az = b[m + 1], bx = b[m + 2] ?? ax, bz = b[m + 3] ?? az, L = Math.hypot(bx - ax, bz - az) || 1;
    const cx = (ax + bx) / 2, cz = (az + bz) / 2, rx = -(bz - az) / L, rz = (bx - ax) / L;
    return lineSide(cx + rx * 30, cz + rz * 30) > 0 ? 1 : -1;
  };
  /** The groyne: OSM's line runs out round it and back (a detour > 60 m whose ends are < 1/3 of it apart): cut
   *  across (in the box only); the photo's sand reaches its end anyway. */
  const deSpike = (pts) => {
    const v = []; for (let i = 0; i < pts.length; i += 2) v.push([pts[i], pts[i + 1]]);
    const out = [];
    for (let i = 0; i < v.length; i++) {
      out.push(v[i]);
      if (weight(v[i][0], v[i][1]) <= 0) continue;
      let path = 0, cut = -1;
      for (let j = i + 1; j < Math.min(v.length, i + 16); j++) {
        path += Math.hypot(v[j][0] - v[j - 1][0], v[j][1] - v[j - 1][1]);
        if (path > 60 && Math.hypot(v[j][0] - v[i][0], v[j][1] - v[i][1]) < path / 3) cut = j;
      }
      if (cut > 0) i = cut - 1;
    }
    return out.flat();
  };
  const line = fit(deSpike(base), 1), beaches = baseB.map((b) => fit(deSpike(b), beachSea(b)));
  let moved = 0;
  for (let i = 0; i < line.length; i += 2) if (weight(line[i], line[i + 1]) > 0.99) moved++;
  writeFileSync('public/world/coast.json', JSON.stringify({ ...coast, line, beaches, osmLine: base, osmBeaches: baseB }));
  coast.line = line; coast.beaches = beaches;
  console.log(`coast: ${base.length / 2} -> ${line.length / 2} points, ${moved} fully on the photo's waterline`);
}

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

// ---------------------------------------------------------------- the pinewood's crowns (1 m)
// The Mata's stone and maritime pines carry on south of the near box (whose trees come from the LiDAR) down to the
// dunes. Their crowns in the photo: dark, green in the infrared, and big (r >= 2 m; the scrub's are 1-2 m), with a
// shadow north of them (the spit's dense scrub casts none). Local maxima of the blurred crown map, radius where it
// falls off, kept apart, off the beach, marsh, pools, roads and boardwalks. Out to public/world/ponta-trees.json in trees.json's format (forest = 1, height from the crown).
const crownPx = new Float32Array(N);
for (let i = 0; i < N; i++) {
  const r = rgb.data[i * 3] / 255, g = rgb.data[i * 3 + 1] / 255, b = rgb.data[i * 3 + 2] / 255;
  const nir = irg.data[i * 3] / 255, red = irg.data[i * 3 + 1] / 255;
  crownPx[i] = (nir - red) / (nir + red + 1e-3) > 0.28 && 0.2126 * r + 0.7152 * g + 0.0722 * b < 0.3 ? 1 : 0;
}
const crownS = blur(crownPx, W, H, 1, 2);
// a tree casts a shadow (the photo's sun is south: shadows fall north of the crown); the scrub's barely does
const shadowPx = new Float32Array(N);
for (let i = 0; i < N; i++) {
  const r = rgb.data[i * 3] / 255, g = rgb.data[i * 3 + 1] / 255, b = rgb.data[i * 3 + 2] / 255;
  shadowPx[i] = 0.2126 * r + 0.7152 * g + 0.0722 * b < 0.11 ? 1 : 0;
}
const shadowAt = (x, z, r) => {   // fraction of shadow in a disc north of the crown's middle
  let n = 0, s = 0;
  const cx = x - B.minx, cz = z - B.minz - (r + 2.5), R = 3;
  for (let j = Math.floor(cz - R); j <= cz + R; j++) for (let i = Math.floor(cx - R); i <= cx + R; i++) {
    if (i < 0 || j < 0 || i >= W || j >= H || Math.hypot(i - cx, j - cz) > R) continue;
    n++; s += shadowPx[j * W + i];
  }
  return n ? s / n : 0;
};
const pines = [];
{
  const cand = [];
  for (let j = 3; j < H - 3; j++) for (let i = 3; i < W - 3; i++) {
    const v = crownS[j * W + i];
    if (v < 0.6) continue;
    let isMax = true;
    for (let dj = -2; dj <= 2 && isMax; dj++) for (let di = -2; di <= 2; di++) if ((di || dj) && crownS[(j + dj) * W + i + di] > v) { isMax = false; break; }
    if (!isMax) continue;
    // radius: mean distance to where the crown map drops under 0.35, 8 directions
    let acc = 0;
    for (let a = 0; a < 8; a++) {
      const ca = Math.cos((a * Math.PI) / 4), sa = Math.sin((a * Math.PI) / 4);
      let d = 0.5; for (; d < 7; d += 0.5) { const ii = Math.round(i + ca * d), jj = Math.round(j + sa * d); if (ii < 0 || jj < 0 || ii >= W || jj >= H || crownS[jj * W + ii] < 0.5) break; }
      acc += d;
    }
    const r = acc / 8;
    if (r < 2) continue;
    // (in closed canopy the fall-off runs into the next crown: cap it, and vary it as the pines vary)
    cand.push([B.minx + i + 0.5, B.minz + j + 0.5, Math.min(4.8, r + 0.5) * (0.68 + 0.32 * hash(i, j, 21)), v]);
  }
  cand.sort((a, b) => b[3] - a[3] || b[2] - a[2]);
  const G = 8, grid = new Map(), gk = (x, z) => Math.floor(x / G) * 100003 + Math.floor(z / G);
  for (const [x, z, r] of cand) {
    if (seaD(x, z) > -55 || at1(marshS, x, z) > 0.3) continue;                                  // beach, marsh
    if (shadowAt(x, z, Math.min(r, 3.5)) < 0.12) continue;                                         // low scrub, not a tree
    if (pools.some((p) => inPoly(p.pts, x, z))) continue;
    if (sandRoads.some((w) => onLine(w.pts, x, z).d < (w.tags.highway === 'track' ? 2.2 : 3.6) + 1) || onLine(molhe, x, z).d < 14) continue;
    if (boardwalks.some((w) => onLine(w.pts, x, z).d < 2.5)) continue;
    let ok = true;
    for (let dx = -1; dx <= 1 && ok; dx++) for (let dz = -1; dz <= 1 && ok; dz++) {
      for (const q of grid.get(gk(x + dx * G, z + dz * G)) ?? []) if (Math.hypot(q[0] - x, q[1] - z) < Math.max(3.5, 0.75 * (q[2] + r))) { ok = false; break; }
    }
    if (!ok) continue;
    const t = [x, z, r];
    const k = gk(x, z); if (!grid.has(k)) grid.set(k, []); grid.get(k).push(t);
    pines.push(t);
  }
}
const pineCover = new Float32Array(N);   // 1 under a pine's crown: the scrub there is thin understory
for (const [x, z, r] of pines) {
  const i0 = Math.floor(x - B.minx), j0 = Math.floor(z - B.minz), R = Math.ceil(r);
  for (let j = j0 - R; j <= j0 + R; j++) for (let i = i0 - R; i <= i0 + R; i++) if (i >= 0 && j >= 0 && i < W && j < H && Math.hypot(i - i0, j - j0) <= r) pineCover[j * W + i] = 1;
}
writeFileSync('public/world/ponta-trees.json', JSON.stringify({
  note: 'Pine crowns of the Mata south of the near box (tools/bake-ponta.mjs, DGT 2023 photos CC BY 4.0): [x dm, z dm, r dm, forest 1, height dm (from the crown, no LiDAR)]',
  trees: pines.map(([x, z, r]) => [Math.round(x * 10), Math.round(z * 10), Math.round(r * 10), 1, Math.round(Math.min(14, Math.max(5, 2.1 * r + 2.5 + (hash(Math.round(x), Math.round(z), 9) - 0.5) * 3)) * 10)]),
}));
console.log(`pines: ${pines.length} crowns`);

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
  mask[k * 3] = Math.round(Math.min(1, veg[k] * 1.1) * (1 - 0.7 * pineCover[k]) * 255);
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
