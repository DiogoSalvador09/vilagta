// Reads the DGT 2023 aerial photos (data/raw/ortho) and bakes what the game needs from them:
//  - public/world/ortho.jpg: the photo resampled onto the game's metre grid (1 m/px) for open land
//  - per-building roof colour + kind (tile / flat / metal) + unevenness -> public/world/roofs.json
//  - trees found from infrared (NDVI) + canopy texture -> public/world/trees.json
// Run after tools/bake.mjs (it reads world.json for footprints and land areas).
import { readFileSync, writeFileSync } from 'node:fs';
import sharp from 'sharp';

const world = JSON.parse(readFileSync('public/world/world.json', 'utf8'));
const idx = JSON.parse(readFileSync('data/raw/ortho/index.json', 'utf8'));
const O = world.origin;
const phi = (O.lat * Math.PI) / 180;
const M_LAT = 111132.92 - 559.82 * Math.cos(2 * phi) + 1.175 * Math.cos(4 * phi);
const M_LON = 111412.84 * Math.cos(phi) - 93.5 * Math.cos(3 * phi);
const toLL = (x, z) => [O.lon + x / M_LON, O.lat - z / M_LAT];

// ---------- load tiles ----------
const T = idx.tilePx;
const tiles = new Map();
async function load(kind, t) {
  const { data } = await sharp(`data/raw/ortho/${kind}_${t.c}_${t.r}.png`).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  return data;
}
console.log('loading tiles…');
for (const t of idx.tiles) tiles.set(`${t.c},${t.r}`, { ...t, rgb: await load('rgb', t), irg: await load('irg', t) });
const t0 = idx.tiles[0];
const tileLon = t0.maxLon - t0.minLon, tileLat = t0.maxLat - t0.minLat;
const minLon = Math.min(...idx.tiles.map((t) => t.minLon)), maxLat = Math.max(...idx.tiles.map((t) => t.maxLat));

/** Sample a pixel at local metres: returns [r,g,b, nir,red,green] or null outside the photos. */
function sample(x, z, out) {
  const [lon, lat] = toLL(x, z);
  const c = Math.floor((lon - minLon) / tileLon), r = Math.floor((maxLat - lat) / tileLat);
  const t = tiles.get(`${c},${r}`);
  if (!t) return null;
  const px = Math.min(T - 1, Math.max(0, Math.floor(((lon - t.minLon) / tileLon) * T)));
  const py = Math.min(T - 1, Math.max(0, Math.floor(((t.maxLat - lat) / tileLat) * T)));
  const i = (py * T + px) * 3;
  out[0] = t.rgb[i]; out[1] = t.rgb[i + 1]; out[2] = t.rgb[i + 2];
  out[3] = t.irg[i]; out[4] = t.irg[i + 1]; out[5] = t.irg[i + 2];
  return out;
}

// ---------- 1. ground photo on the game grid ----------
const near = { minx: world.play[0] - 200, minz: world.play[1] - 200, maxx: world.play[2] + 200, maxz: world.play[3] + 200 };
const MPP = 1;
const W = Math.ceil((near.maxx - near.minx) / MPP), H = Math.ceil((near.maxz - near.minz) / MPP);
const img = Buffer.alloc(W * H * 3);
const s = new Uint8Array(6);
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
  // Average a 3x3 of 0.3 m samples per metre so it isn't aliased.
  let r = 0, g = 0, b = 0, n = 0;
  for (let k = 0; k < 9; k++) {
    const p = sample(near.minx + (x + ((k % 3) + 0.5) / 3) * MPP, near.minz + (y + (Math.floor(k / 3) + 0.5) / 3) * MPP, s);
    if (p) { r += p[0]; g += p[1]; b += p[2]; n++; }
  }
  const i = (y * W + x) * 3;
  if (n) { img[i] = r / n; img[i + 1] = g / n; img[i + 2] = b / n; }
}
await sharp(img, { raw: { width: W, height: H, channels: 3 } }).jpeg({ quality: 82, mozjpeg: true }).toFile('public/world/ortho.jpg');
console.log(`ortho.jpg ${W}x${H}`);

// ---------- 2. roofs ----------
function pip(x, z, p) {
  let inside = false;
  for (let i = 0, j = p.length / 2 - 1; i < p.length / 2; j = i++) {
    const xi = p[i * 2], zi = p[i * 2 + 1], xj = p[j * 2], zj = p[j * 2 + 1];
    if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) inside = !inside;
  }
  return inside;
}
function edgeDist(x, z, p) {
  let best = Infinity;
  const n = p.length / 2;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    const ax = p[i * 2], az = p[i * 2 + 1], bx = p[j * 2], bz = p[j * 2 + 1];
    const dx = bx - ax, dz = bz - az;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
    best = Math.min(best, Math.hypot(x - ax - dx * t, z - az - dz * t));
  }
  return best;
}
const hsl = (r, g, b) => {
  r /= 255; g /= 255; b /= 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2;
  if (mx === mn) return [0, 0, l];
  const d = mx - mn, sat = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
  let h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, sat, l];
};
const roofs = {};
let nTile = 0, nFlat = 0, nMetal = 0;
for (const b of world.buildings) {
  const p = b.p.map((v) => v / 10);
  let mnx = Infinity, mnz = Infinity, mxx = -Infinity, mxz = -Infinity;
  for (let i = 0; i < p.length; i += 2) { mnx = Math.min(mnx, p[i]); mxx = Math.max(mxx, p[i]); mnz = Math.min(mnz, p[i + 1]); mxz = Math.max(mxz, p[i + 1]); }
  if (mxx < near.minx || mnx > near.maxx || mxz < near.minz || mnz > near.maxz) continue;
  const step = 0.4;
  let n = 0, tile = 0, flat = 0, metal = 0, veg = 0, sr = 0, sg = 0, sb = 0, sl = 0, sl2 = 0;
  for (let z = mnz; z <= mxz; z += step) for (let x = mnx; x <= mxx; x += step) {
    if (!pip(x, z, p) || edgeDist(x, z, p) < 0.7) continue; // skip the eaves: photos lean
    const q = sample(x, z, s);
    if (!q) continue;
    const ndvi = (q[3] - q[4]) / (q[3] + q[4] + 1);
    if (ndvi > 0.25) { veg++; continue; } // a tree over the roof
    const [h, sat, l] = hsl(q[0], q[1], q[2]);
    n++; sr += q[0]; sg += q[1]; sb += q[2]; sl += l; sl2 += l * l;
    if ((h < 42 || h > 340) && sat > 0.2 && l > 0.15 && l < 0.8) tile++;
    else if (sat < 0.14 && l > 0.62) flat++; // whitewashed terrace / membrane
    else if (sat < 0.12) metal++;
    else flat++;
  }
  if (n < 6) continue;
  const mean = sl / n, sd = Math.sqrt(Math.max(0, sl2 / n - mean * mean));
  let kind = tile / n > 0.33 ? 'tile' : metal / n > 0.55 && b.t !== 'house' ? 'metal' : 'flat';
  if (kind === 'tile') nTile++; else if (kind === 'flat') nFlat++; else nMetal++;
  const hex = (v) => Math.round(v / n).toString(16).padStart(2, '0');
  roofs[b.id] = { c: `#${hex(sr)}${hex(sg)}${hex(sb)}`, k: kind, t: Math.round((tile / n) * 100) / 100, u: Math.round(Math.min(1, sd * 4) * 100) / 100 };
}
writeFileSync('public/world/roofs.json', JSON.stringify(roofs));
console.log(`roofs: ${Object.keys(roofs).length} (tile ${nTile}, flat ${nFlat}, metal ${nMetal})`);

// ---------- 3. trees ----------
// Vegetation on a 0.6 m grid, outside buildings; trees = uneven canopy (high local contrast), lawns are smooth.
const G = 0.6;
const gw = Math.ceil((near.maxx - near.minx) / G), gh = Math.ceil((near.maxz - near.minz) / G);
const ndviG = new Float32Array(gw * gh), lumG = new Float32Array(gw * gh);
const inBuilding = new Uint8Array(gw * gh);
// Rasterise building footprints onto the grid (scanline, even-odd).
for (const b of world.buildings) {
  const p = b.p.map((v) => v / 10);
  let mnz = Infinity, mxz = -Infinity;
  for (let i = 1; i < p.length; i += 2) { mnz = Math.min(mnz, p[i]); mxz = Math.max(mxz, p[i]); }
  for (let gz = Math.max(0, Math.floor((mnz - near.minz) / G)); gz <= Math.min(gh - 1, Math.ceil((mxz - near.minz) / G)); gz++) {
    const z = near.minz + (gz + 0.5) * G;
    const xs = [];
    for (let i = 0, j = p.length / 2 - 1; i < p.length / 2; j = i++) {
      const zi = p[i * 2 + 1], zj = p[j * 2 + 1];
      if (zi > z !== zj > z) xs.push(p[i * 2] + ((p[j * 2] - p[i * 2]) * (z - zi)) / (zj - zi));
    }
    xs.sort((a, c) => a - c);
    for (let k = 0; k + 1 < xs.length; k += 2) {
      for (let gx = Math.max(0, Math.floor((xs[k] - near.minx) / G)); gx <= Math.min(gw - 1, Math.floor((xs[k + 1] - near.minx) / G)); gx++) inBuilding[gz * gw + gx] = 1;
    }
  }
}
for (let gz = 0; gz < gh; gz++) for (let gx = 0; gx < gw; gx++) {
  const q = sample(near.minx + (gx + 0.5) * G, near.minz + (gz + 0.5) * G, s);
  const i = gz * gw + gx;
  if (!q) continue;
  ndviG[i] = (q[3] - q[4]) / (q[3] + q[4] + 1);
  lumG[i] = (q[0] * 0.3 + q[1] * 0.59 + q[2] * 0.11) / 255;
}
// Cells within 1.8 m of a building: wall shadows and gardens hugging walls fool the canopy test.
const nearWall = new Uint8Array(gw * gh);
const WR = Math.round(1.8 / G);
for (let gz = 0; gz < gh; gz++) for (let gx = 0; gx < gw; gx++) {
  if (!inBuilding[gz * gw + gx]) continue;
  for (let dz = -WR; dz <= WR; dz++) for (let dx = -WR; dx <= WR; dx++) {
    const xx = gx + dx, zz = gz + dz;
    if (xx >= 0 && zz >= 0 && xx < gw && zz < gh) nearWall[zz * gw + xx] = 1;
  }
}
// Land where a green blob is not a tree.
const noTree = world.areas.filter((a) => ['marsh', 'mud', 'field', 'water', 'pitch', 'court', 'sand'].includes(a.k)).map((a) => a.p.map((v) => v / 10));
// Local stats in a 5x5 window (3 m): mean NDVI and luminance contrast.
const R = 2;
const treeScore = new Float32Array(gw * gh);
for (let gz = R; gz < gh - R; gz++) for (let gx = R; gx < gw - R; gx++) {
  const i = gz * gw + gx;
  if (inBuilding[i] || nearWall[i] || ndviG[i] < 0.3) continue;
  let sn = 0, sl = 0, sl2 = 0, c = 0;
  for (let dz = -R; dz <= R; dz++) for (let dx = -R; dx <= R; dx++) {
    const j = i + dz * gw + dx;
    sn += ndviG[j]; sl += lumG[j]; sl2 += lumG[j] * lumG[j]; c++;
  }
  const mN = sn / c, mL = sl / c, sd = Math.sqrt(Math.max(0, sl2 / c - mL * mL));
  // Canopy: green, darker than sunlit lawn, and textured (crowns self-shade).
  if (mN > 0.3 && sd > 0.045 && mL < 0.4) treeScore[i] = mN * (sd * 10) * (1.1 - mL);
}
// Non-maximum suppression: a tree per local peak, at least 4 m apart; radius from the green blob around it.
const trees = [];
const taken = new Uint8Array(gw * gh);
const order = [];
for (let i = 0; i < treeScore.length; i++) if (treeScore[i] > 0.12) order.push(i);
order.sort((a, b) => treeScore[b] - treeScore[a]);
const minSep = Math.round(4 / G);
const inArea = (x, z, kinds) => world.areas.some((a) => kinds.includes(a.k) && pip(x, z, a.p.map((v) => v / 10)));
const forestAreas = world.areas.filter((a) => a.k === 'forest').map((a) => a.p.map((v) => v / 10));
for (const i of order) {
  if (taken[i]) continue;
  const gx = i % gw, gz = Math.floor(i / gw);
  // Crown radius: walk out until the green stops (max 7 m).
  let rad = 1.5;
  for (let r = 2; r < 12; r++) {
    let green = 0, tot = 0;
    for (let a = 0; a < 8; a++) {
      const xx = Math.round(gx + Math.cos((a * Math.PI) / 4) * r), zz = Math.round(gz + Math.sin((a * Math.PI) / 4) * r);
      if (xx < 0 || zz < 0 || xx >= gw || zz >= gh) continue;
      tot++; if (ndviG[zz * gw + xx] > 0.2 && !inBuilding[zz * gw + xx]) green++;
    }
    if (green / Math.max(1, tot) < 0.6) break;
    rad = r * G;
  }
  const sep = Math.max(minSep, Math.round((rad * 1.3) / G));
  for (let dz = -sep; dz <= sep; dz++) for (let dx = -sep; dx <= sep; dx++) {
    const xx = gx + dx, zz = gz + dz;
    if (xx >= 0 && zz >= 0 && xx < gw && zz < gh && dx * dx + dz * dz <= sep * sep) taken[zz * gw + xx] = 1;
  }
  const x = near.minx + (gx + 0.5) * G, z = near.minz + (gz + 0.5) * G;
  if (noTree.some((p) => pip(x, z, p))) continue;
  trees.push([Math.round(x * 10), Math.round(z * 10), Math.round(rad * 10), forestAreas.some((p) => pip(x, z, p)) ? 1 : 0]);
}
writeFileSync('public/world/trees.json', JSON.stringify({ note: 'x,z,radius in dm; 4th = in pine forest', trees }));
console.log(`trees: ${trees.length}`);
void inArea;
