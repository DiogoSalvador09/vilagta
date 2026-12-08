// The DGT 2023 aerial photo (30 cm, data/raw/ortho from tools/fetch-ortho.mjs, CC BY 4.0) sampled at game
// coordinates (metres, x east, z south, the bake's projection), and a zebra detector on it.
import { readFileSync, existsSync } from 'node:fs';
import sharp from 'sharp';
sharp.cache(false);
const O = { lat: 37.19463, lon: -7.41563 }, phi = O.lat * Math.PI / 180;
const M_LAT = 111132.92 - 559.82 * Math.cos(2 * phi) + 1.175 * Math.cos(4 * phi), M_LON = 111412.84 * Math.cos(phi) - 93.5 * Math.cos(3 * phi);
export const toLL = (x, z) => [O.lat - z / M_LAT, O.lon + x / M_LON];
export const toXZ = (lat, lon) => [(lon - O.lon) * M_LON, -(lat - O.lat) * M_LAT];
// (ORTHO=data/raw/ortho-oeste: the west strip's tiles, same layout; tools/bake-oeste-crossings.mjs)
const DIR = process.env.ORTHO ?? 'data/raw/ortho';
const IDX = JSON.parse(readFileSync(`${DIR}/index.json`, 'utf8'));
const T0 = IDX.tiles[0], tLon = IDX.tiles[1].minLon - T0.minLon, tLat = T0.maxLat - T0.minLat;
/** The photo's extent in game metres. */
export const coverage = (() => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const t of IDX.tiles) { const [x0, z0] = toXZ(t.maxLat, t.minLon), [x1, z1] = toXZ(t.minLat, t.maxLon); a = Math.min(a, x0); b = Math.min(b, z0); c = Math.max(c, x1); d = Math.max(d, z1); } return { minx: a, minz: b, maxx: c, maxz: d }; })();
const tiles = new Map();
// outside the photo box: the 64 m crops round the other crossings (tools/fetch-xing-crops.mjs: DGT or IGN PNOA)
const XI = existsSync('data/raw/ortho-xing/index.json') ? JSON.parse(readFileSync('data/raw/ortho-xing/index.json', 'utf8')) : [];
const crops = new Map();
async function crop(lat, lon) {
  const q = XI.find((t) => lat >= t.minLat && lat <= t.maxLat && lon >= t.minLon && lon <= t.maxLon); if (!q) return null;
  let C = crops.get(q.file);
  if (!C) { const { data, info } = await sharp(`data/raw/ortho-xing/${q.file}`).removeAlpha().raw().toBuffer({ resolveWithObject: true }); C = { data, w: info.width, h: info.height }; crops.set(q.file, C); }
  const fx = (lon - q.minLon) / (q.maxLon - q.minLon) * C.w - 0.5, fy = (q.maxLat - lat) / (q.maxLat - q.minLat) * C.h - 0.5;
  const x0 = Math.max(0, Math.min(C.w - 2, Math.floor(fx))), y0 = Math.max(0, Math.min(C.h - 2, Math.floor(fy))), ax = Math.min(1, Math.max(0, fx - x0)), ay = Math.min(1, Math.max(0, fy - y0));
  const o = []; for (let ch = 0; ch < 3; ch++) { const g = (xx, yy) => C.data[(yy * C.w + xx) * 3 + ch]; o.push((g(x0, y0) * (1 - ax) + g(x0 + 1, y0) * ax) * (1 - ay) + (g(x0, y0 + 1) * (1 - ax) + g(x0 + 1, y0 + 1) * ax) * ay); }
  return o;
}
async function tile(c, r) {
  const k = c + ',' + r; if (tiles.has(k)) return tiles.get(k);
  const t = IDX.tiles.find((q) => q.c === c && q.r === r); if (!t) { tiles.set(k, null); return null; }
  const { data, info } = await sharp(`${DIR}/rgb_${c}_${r}.png`).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const v = { t, data, w: info.width, h: info.height }; tiles.set(k, v); return v;
}
/** RGB at game (x, z), bilinear; null outside the photo. */
export async function rgb(x, z) {
  const [lat, lon] = toLL(x, z);
  const c = Math.floor((lon - T0.minLon) / tLon), r = Math.floor((T0.maxLat - lat) / tLat);
  const T = await tile(c, r); if (!T) return crop(lat, lon);
  const fx = (lon - T.t.minLon) / (T.t.maxLon - T.t.minLon) * T.w - 0.5, fy = (T.t.maxLat - lat) / (T.t.maxLat - T.t.minLat) * T.h - 0.5;
  const x0 = Math.max(0, Math.min(T.w - 2, Math.floor(fx))), y0 = Math.max(0, Math.min(T.h - 2, Math.floor(fy))), ax = Math.min(1, Math.max(0, fx - x0)), ay = Math.min(1, Math.max(0, fy - y0));
  const o = []; for (let ch = 0; ch < 3; ch++) { const g = (xx, yy) => T.data[(yy * T.w + xx) * 3 + ch]; o.push((g(x0, y0) * (1 - ax) + g(x0 + 1, y0) * ax) * (1 - ay) + (g(x0, y0 + 1) * (1 - ax) + g(x0 + 1, y0 + 1) * ax) * ay); }
  return o;
}
export const lum = (c) => c ? 0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2] : NaN;
/** How much the photo at (cx, cz) looks like a zebra across a road running along (ux, uz) (0..1): the photo averaged
 *  along the bars over 2.4 m gives a profile across the road; its best normalised correlation with bars 0.5 m wide
 *  every 0.9-1.2 m, over every phase; each half (along) must agree on its own (no single white patch). */
export async function zebraScore(cx, cz, ux, uz, L) {
  const nx = -uz, nz = ux, Q = [], A = [], H = [];
  for (let q = -L; q <= L + 1e-6; q += 0.1) {
    let s = 0, sa = 0, sb = 0, k = 0;
    for (let v = -1.2; v <= 1.2 + 1e-6; v += 0.2) { const c = lum(await rgb(cx + nx * q + ux * v, cz + nz * q + uz * v)); if (isNaN(c)) return { score: 0 }; s += c; if (v < 0) sa += c; else sb += c; k++; }
    Q.push(q); A.push(s / k); H.push([sa, sb]);
  }
  const ncc = (P, T) => { const n = P.length, mp = P.reduce((a, b) => a + b, 0) / n, mt = T.reduce((a, b) => a + b, 0) / n; let c = 0, vp = 0, vt = 0; for (let i = 0; i < n; i++) { c += (P[i] - mp) * (T[i] - mt); vp += (P[i] - mp) ** 2; vt += (T[i] - mt) ** 2; } return vp > 1e-6 && vt > 1e-6 ? c / Math.sqrt(vp * vt) : 0; };
  const m = A.reduce((a, b) => a + b, 0) / A.length, sd = Math.sqrt(A.reduce((a, b) => a + (b - m) ** 2, 0) / A.length);
  let best = { score: 0 };
  if (sd < 9) return best;
  for (const pitch of [0.9, 1.0, 1.1, 1.2]) for (let ph = 0; ph < pitch; ph += 0.1) {
    const T = Q.map((q) => (((q + ph) % pitch + pitch) % pitch) < 0.5 ? 1 : 0);
    const s0 = ncc(A, T); if (s0 <= best.score) continue;
    if (ncc(H.map((b) => b[0]), T) > 0.35 && ncc(H.map((b) => b[1]), T) > 0.35) best = { score: +s0.toFixed(2), pitch, ph: +ph.toFixed(1) };
  }
  return best;
}
