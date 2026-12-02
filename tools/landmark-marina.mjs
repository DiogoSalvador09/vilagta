// Bakes the marina (Porto de Recreio do Guadiana) from OSM piers + the 30 cm DGT ortho:
//  1. OSM pontoon lines/polygons, globally re-registered onto the photo (search dx,dz that best lands them on grey decking);
//  2. moored boats detected as bright blobs on the water, split per berth, measured (centre, heading, length, beam, colour).
// Output: src/world/landmarks/marinaData.ts (+ data/playtest/lm_marina_debug.png overlay).
// Usage: node tools/landmark-marina.mjs
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import sharp from 'sharp';

const MPP = 0.3;
const BOX = { minx: 80, minz: -330, maxx: 275, maxz: 145 };
const X = (lon) => (lon + 7.41563) * 88708, Z = (lat) => -(lat - 37.19463) * 110985;

// ---------- photo mosaic at 0.3 m/px over BOX ----------
const index = JSON.parse(readFileSync('data/raw/ortho/index.json', 'utf8'));
const W = Math.round((BOX.maxx - BOX.minx) / MPP), H = Math.round((BOX.maxz - BOX.minz) / MPP);
const comps = [];
for (const t of index.tiles) {
  const tx0 = X(t.minLon), tx1 = X(t.maxLon), tz0 = Z(t.maxLat), tz1 = Z(t.minLat);
  const ix0 = Math.max(BOX.minx, tx0), ix1 = Math.min(BOX.maxx, tx1), iz0 = Math.max(BOX.minz, tz0), iz1 = Math.min(BOX.maxz, tz1);
  if (ix1 <= ix0 || iz1 <= iz0) continue;
  const sx = index.tilePx / (tx1 - tx0), sz = index.tilePx / (tz1 - tz0);
  const left = Math.floor((ix0 - tx0) * sx), top = Math.floor((iz0 - tz0) * sz);
  const width = Math.min(index.tilePx - left, Math.ceil((ix1 - ix0) * sx)), height = Math.min(index.tilePx - top, Math.ceil((iz1 - iz0) * sz));
  const buf = await sharp(`data/raw/ortho/rgb_${t.c}_${t.r}.png`).extract({ left, top, width, height })
    .resize(Math.round((ix1 - ix0) / MPP), Math.round((iz1 - iz0) / MPP), { fit: 'fill' }).removeAlpha().toBuffer();
  comps.push({ input: buf, left: Math.round((ix0 - BOX.minx) / MPP), top: Math.round((iz0 - BOX.minz) / MPP) });
}
const mosaic = await sharp({ create: { width: W, height: H, channels: 3, background: '#000' } }).composite(comps).png().toBuffer();
const { data: px, info: pxInfo } = await sharp(mosaic).removeAlpha().raw().toBuffer({ resolveWithObject: true });
if (pxInfo.channels !== 3 || pxInfo.width !== W) throw new Error(`mosaic ${pxInfo.width}x${pxInfo.height}x${pxInfo.channels}, want ${W}x3`);
const rgb = (x, z) => {
  const i = Math.round((x - BOX.minx) / MPP), j = Math.round((z - BOX.minz) / MPP);
  if (i < 0 || j < 0 || i >= W || j >= H) return [0, 0, 0];
  const k = (j * W + i) * 3; return [px[k], px[k + 1], px[k + 2]];
};
const lum = (c) => 0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2];
const sat = (c) => { const mx = Math.max(...c), mn = Math.min(...c); return mx ? (mx - mn) / mx : 0; };

// ---------- OSM piers ----------
const osm = JSON.parse(readFileSync('data/raw/osm.json', 'utf8'));
const nodes = new Map();
for (const e of osm.elements) if (e.type === 'node') nodes.set(e.id, e);
const wayPts = (e) => e.nodes.map((id) => nodes.get(id)).filter(Boolean).map((n) => [X(n.lon), Z(n.lat)]);
let marinaPoly = null;
const lines = []; // {pts, w, kind}
const polys = []; // {pts, kind}
for (const e of osm.elements) {
  if (e.type !== 'way') continue;
  const t = e.tags || {};
  if (t.leisure === 'marina' && t.name === 'Porto de Recreio do Guadiana') marinaPoly = wayPts(e);
  if (t.man_made !== 'pier') continue;
  const p = wayPts(e);
  if (p.some(([x, z]) => x < BOX.minx || x > BOX.maxx || z < BOX.minz || z > BOX.maxz)) continue;
  if (t.area === 'yes') polys.push({ id: e.id, pts: p.slice(0, -1), floating: t.floating === 'yes', ferry: t.public_transport === 'platform' });
  else lines.push({ id: e.id, pts: p, w: e.id === 156546786 ? 2.6 : e.id === 185197593 ? 2.2 : 1.8, floating: t.floating === 'yes' });
}
console.log(`${lines.length} pier lines, ${polys.length} pier areas`);

// ---------- global registration of the marina pontoon lines onto the photo ----------
const deckScore = (c) => { const l = lum(c); return l > 85 && l < 185 && sat(c) < 0.3 ? 1 : 0; };
const samples = [];
for (const L of lines) {
  if (!L.floating) continue;
  for (let s = 0; s < L.pts.length - 1; s++) {
    const [ax, az] = L.pts[s], [bx, bz] = L.pts[s + 1];
    const len = Math.hypot(bx - ax, bz - az);
    for (let d = 1; d < len - 1; d += 0.6) samples.push([ax + ((bx - ax) * d) / len, az + ((bz - az) * d) / len]);
  }
}
let best = { s: -1, dx: 0, dz: 0 };
for (let dx = -1.5; dx <= 1.501; dx += 0.15) for (let dz = -1.5; dz <= 1.501; dz += 0.15) {
  let s = 0;
  for (const [x, z] of samples) s += deckScore(rgb(x + dx, z + dz));
  if (s > best.s) best = { s, dx, dz };
}
console.log(`registration: dx=${best.dx.toFixed(2)} dz=${best.dz.toFixed(2)} score=${(best.s / samples.length).toFixed(2)} (vs ${(samples.reduce((a, [x, z]) => a + deckScore(rgb(x, z)), 0) / samples.length).toFixed(2)} unshifted)`);
// Small bounded search: the OSM lines are within ~1 m of the decks already.
const DX = best.dx, DZ = best.dz;
const shift = (p) => p.map(([x, z]) => [x + DX, z + DZ]);
for (const L of lines) if (L.floating) L.pts = shift(L.pts);
for (const P of polys) if (P.floating && !P.ferry) P.pts = shift(P.pts);

// ---------- geometry helpers ----------
const segDist = (x, z, a, b) => {
  const dx = b[0] - a[0], dz = b[1] - a[1], l2 = dx * dx + dz * dz;
  const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / l2));
  return { d: Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t), t, dir: Math.atan2(dz, dx) };
};
const inPoly = (x, z, poly) => {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, zi] = poly[i], [xj, zj] = poly[j];
    if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) c = !c;
  }
  return c;
};
const nearestPier = (x, z) => {
  let r = { d: Infinity, dir: 0, w: 2 };
  for (const L of lines) for (let s = 0; s < L.pts.length - 1; s++) {
    const q = segDist(x, z, L.pts[s], L.pts[s + 1]);
    if (q.d < r.d) r = { d: q.d, dir: q.dir, w: L.w, id: L.id };
  }
  for (const P of polys) {
    if (inPoly(x, z, P.pts)) return { d: 0, dir: 0, w: 0, id: P.id };
    for (let s = 0; s < P.pts.length; s++) {
      const q = segDist(x, z, P.pts[s], P.pts[(s + 1) % P.pts.length]);
      if (q.d + 1 < r.d) r = { d: q.d + 1, dir: q.dir, w: 2, id: P.id };
    }
  }
  return r;
};

// ---------- boat mask ----------
const water = shift(marinaPoly);
// The river polygon the game's terrain is cut from: keeps slipways / hard-standing out of the boat search.
const worldJson = JSON.parse(readFileSync('public/world/world.json', 'utf8'));
const river = worldJson.areas.filter((a) => a.k === 'water').map((a) => { const r = []; for (let i = 0; i < a.p.length; i += 2) r.push([a.p[i] / 10, a.p[i + 1] / 10]); return r; });
const inRiver = (x, z) => river.some((r) => inPoly(x, z, r));
const mask = new Uint8Array(W * H);
for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
  const x = BOX.minx + i * MPP, z = BOX.minz + j * MPP;
  if (!inPoly(x, z, water) && !(x > 150 && x < 200 && z > -320 && z < -250)) continue; // marina basin (+ ferry berth)
  const k = (j * W + i) * 3, c = [px[k], px[k + 1], px[k + 2]];
  const l = lum(c);
  if (l < 125) continue;
  if (!inRiver(x, z)) continue;
  if (x > 86 && x < 104 && z > -184 && z < -173) continue; // reception / fuel pontoon at the basin's north-west corner
  const np = nearestPier(x, z);
  if (np.d < np.w / 2 + 0.25) continue; // on a pontoon
  mask[j * W + i] = 1;
}
// One erosion to cut the hairline joins between neighbouring hulls.
const er = new Uint8Array(W * H);
for (let j = 1; j < H - 1; j++) for (let i = 1; i < W - 1; i++) {
  const k = j * W + i;
  if (mask[k] && mask[k - 1] && mask[k + 1] && mask[k - W] && mask[k + W]) er[k] = 1;
}

// ---------- components ----------
const lab = new Int32Array(W * H).fill(-1);
const blobs = [];
for (let s = 0; s < W * H; s++) {
  if (!er[s] || lab[s] >= 0) continue;
  const stack = [s], cells = [];
  lab[s] = blobs.length;
  while (stack.length) {
    const k = stack.pop(); cells.push(k);
    const i = k % W, j = (k / W) | 0;
    for (const n of [i > 0 ? k - 1 : -1, i < W - 1 ? k + 1 : -1, j > 0 ? k - W : -1, j < H - 1 ? k + W : -1]) {
      if (n >= 0 && er[n] && lab[n] < 0) { lab[n] = blobs.length; stack.push(n); }
    }
  }
  blobs.push(cells);
}
console.log(`${blobs.length} raw blobs`);

const boats = [];
const debug = [];
const rej = {};
const OUTER = new Set([315984798, 315994451]); // the long breakwater pontoon: boats lie alongside it
const SOUTH_DECK = 315984800; // the south basin's concrete pontoon (reads as a white hull in the photo)
const polyDist = (x, z, id) => { const P = polys.find((q) => q.id === id); if (!P) return Infinity; if (inPoly(x, z, P.pts)) return 0; let d = Infinity; for (let s = 0; s < P.pts.length; s++) d = Math.min(d, segDist(x, z, P.pts[s], P.pts[(s + 1) % P.pts.length]).d); return d; };
// Fraction of dark water around a candidate hull (land/quay blobs have bright surroundings).
const waterRing = (x, z, h, len, beam) => {
  let dark = 0, n = 0;
  for (let t = 0; t < 1; t += 1 / 32) {
    const ang = t * Math.PI * 2;
    const a = Math.cos(ang) * (len / 2 + 1.3), b = Math.sin(ang) * (beam / 2 + 1.3);
    const c = rgb(x + a * Math.cos(h) - b * Math.sin(h), z + a * Math.sin(h) + b * Math.cos(h));
    n++; if (lum(c) < 100) dark++;
  }
  return dark / n;
};
for (const cells of blobs) {
  const area = cells.length * MPP * MPP;
  if (area < 2.5) continue;
  let cx = 0, cz = 0;
  for (const k of cells) { cx += k % W; cz += (k / W) | 0; }
  cx = BOX.minx + (cx / cells.length) * MPP; cz = BOX.minz + (cz / cells.length) * MPP;
  const np = nearestPier(cx, cz);
  // Pontoon-aligned axes: u along the pontoon, v across it.
  const ux = Math.cos(np.dir), uz = Math.sin(np.dir);
  const pts = cells.map((k) => { const x = BOX.minx + (k % W) * MPP - cx, z = BOX.minz + ((k / W) | 0) * MPP - cz; return [x * ux + z * uz, -x * uz + z * ux, k]; });
  let u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity;
  for (const [u, v] of pts) { u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v); }
  const ue = u1 - u0 + MPP * 2, ve = v1 - v0 + MPP * 2; // +erosion back
  const alongside = OUTER.has(np.id) ? ue > ve * 0.9 : ue > ve * 1.8 && ve < 4.6 && ue > 6;
  const pushBoat = (sub, heading) => {
    // Extents along/across the boat's own heading, about the blob centre.
    const hx = Math.cos(heading), hz = Math.sin(heading);
    const ab = sub.map(([u, v]) => { const x = u * ux - v * uz, z = u * uz + v * ux; return [x * hx + z * hz, -x * hz + z * hx]; });
    let a0 = Infinity, a1 = -Infinity, b0 = Infinity, b1 = -Infinity;
    for (const [a, b] of ab) { a0 = Math.min(a0, a); a1 = Math.max(a1, a); b0 = Math.min(b0, b); b1 = Math.max(b1, b); }
    const len = a1 - a0 + MPP * 2.2, beam = b1 - b0 + MPP * 2.2;
    if (len < 3 || beam < (alongside ? 1.9 : 1.3) || len > 26) { const k = len < 3 ? 'short' : beam < 1.3 ? 'thin' : 'long'; rej[k] = (rej[k] || 0) + 1; return; }
    // Bow = the narrower end of the blob.
    const endW = (lo, hi) => { let m0 = Infinity, m1 = -Infinity; for (const [a, b] of ab) if (a >= lo && a <= hi) { m0 = Math.min(m0, b); m1 = Math.max(m1, b); } return m1 - m0; };
    const q = (a1 - a0) * 0.2;
    if (endW(a1 - q, a1) > endW(a0, a0 + q) + 0.25) heading += Math.PI;
    const am = (a0 + a1) / 2, bm = (b0 + b1) / 2;
    const ox = am * hx - bm * hz, oz = am * hz + bm * hx;
    const wx = cx + ox, wz = cz + oz;
    const h2 = Math.atan2(Math.sin(heading), Math.cos(heading));
    if (polyDist(wx, wz, SOUTH_DECK) < 3) { rej.deck = (rej.deck || 0) + 1; return; }
    const ring = waterRing(wx, wz, h2, len, beam);
    if (ring < 0.2) { rej.land = (rej.land || 0) + 1; return; }
    // Colour: mean of brightest half (hull/deck) and of the darker half (cover / canvas / cockpit).
    const cols = sub.map((p) => { const k = p[2] * 3; return [px[k], px[k + 1], px[k + 2]]; }).sort((a, b) => lum(b) - lum(a));
    const mean = (arr) => arr.reduce((m, c) => [m[0] + c[0] / arr.length, m[1] + c[1] / arr.length, m[2] + c[2] / arr.length], [0, 0, 0]).map(Math.round);
    const hi = mean(cols.slice(0, Math.max(1, cols.length >> 1))), lo = mean(cols.slice(cols.length >> 1));
    boats.push({ x: wx, z: wz, h: h2, len: Math.min(len, 24), beam: Math.min(beam, Math.max(2, len * 0.42)), hi, lo, alongside: alongside ? 1 : 0 });
  };
  // Split a run of hulls along an axis at the valleys of its occupancy profile.
  const splitRun = (coord, lo, hi, nominal, minPiece) => {
    const bins = Math.max(1, Math.ceil((hi - lo) / MPP) + 1);
    const prof = new Float32Array(bins);
    for (const p of pts) prof[Math.min(bins - 1, Math.max(0, Math.floor((coord(p) - lo) / MPP)))]++;
    const sm = prof.map((_, i) => (prof[Math.max(0, i - 1)] + prof[i] * 2 + prof[Math.min(bins - 1, i + 1)]) / 4);
    const cuts = [];
    let last = 0;
    const win = Math.round(1.8 / MPP);
    for (let i = 2; i < bins - 2; i++) {
      if (!(sm[i] <= sm[i - 1] && sm[i] <= sm[i + 1])) continue;
      let ml = 0, mr = 0;
      for (let k = Math.max(0, i - win); k < i; k++) ml = Math.max(ml, sm[k]);
      for (let k = i + 1; k <= Math.min(bins - 1, i + win); k++) mr = Math.max(mr, sm[k]);
      if (sm[i] < 0.5 * Math.min(ml, mr) && (i - last) * MPP >= minPiece && (bins - i) * MPP >= minPiece) { cuts.push(lo + i * MPP); last = i; }
    }
    // Long runs with no clear valley: fall back to even berths.
    const pieces = [lo - 1, ...cuts, hi + 1];
    const out = [];
    for (let e = 0; e < pieces.length - 1; e++) {
      const a = Math.max(pieces[e], lo), b = Math.min(pieces[e + 1], hi), w = b - a;
      const n = w > nominal * 1.7 ? Math.round(w / nominal) : 1;
      for (let k = 0; k < n; k++) out.push([k === 0 ? pieces[e] : a + (w * k) / n, k === n - 1 ? pieces[e + 1] : a + (w * (k + 1)) / n]);
    }
    return out;
  };
  if (alongside) {
    for (const [a, b] of splitRun((p) => p[0], u0, u1, 11, 4)) {
      const sub = pts.filter(([u]) => u >= a && u < b);
      if (sub.length * MPP * MPP >= 2) pushBoat(sub, np.dir);
    }
  } else {
    // Perpendicular berths: bows across the pontoon.
    const side = Math.sign(-cx * uz + cz * ux - nearestSideV(np, cx, cz)) || 1;
    for (const [a, b] of splitRun((p) => p[0], u0, u1, 3.4, 1.5)) {
      const sub = pts.filter(([u]) => u >= a && u < b);
      if (sub.length * MPP * MPP < 2) continue;
      pushBoat(sub, np.dir + (side > 0 ? Math.PI / 2 : -Math.PI / 2));
    }
  }
  debug.push({ cx, cz, ue, ve, alongside });
}
function nearestSideV(np, x, z) {
  // v coordinate of the pontoon line itself at the blob: find the closest point and project.
  let r = { d: Infinity, px: x, pz: z };
  for (const L of lines) for (let s = 0; s < L.pts.length - 1; s++) {
    const a = L.pts[s], b = L.pts[s + 1];
    const q = segDist(x, z, a, b);
    if (q.d < r.d) r = { d: q.d, px: a[0] + (b[0] - a[0]) * q.t, pz: a[1] + (b[1] - a[1]) * q.t };
  }
  const ux = Math.cos(np.dir), uz = Math.sin(np.dir);
  return -r.px * uz + r.pz * ux;
}
console.log(`${boats.length} boats`, rej, 'big blobs', debug.length, debug.filter(d=>d.ue>20).map(d=>[d.cx.toFixed(0),d.cz.toFixed(0),d.ue.toFixed(1),d.ve.toFixed(1)].join(' ')).slice(0,20));

// ---------- output ----------
const r1 = (v) => Math.round(v * 10) / 10, r2 = (v) => Math.round(v * 100) / 100;
const hex = (c) => '#' + c.map((v) => v.toString(16).padStart(2, '0')).join('');
mkdirSync('src/world/landmarks', { recursive: true });
const out = `// GENERATED by tools/landmark-marina.mjs from OSM piers + the DGT 2023 30 cm ortho. Do not edit by hand.
// Pontoons re-registered onto the photo by (${DX.toFixed(2)}, ${DZ.toFixed(2)}) m.
export const PONTOON_LINES: { pts: number[]; w: number; floating: boolean }[] = ${JSON.stringify(lines.map((L) => ({ pts: L.pts.flat().map(r1), w: L.w, floating: L.floating })))};
export const PONTOON_AREAS: { pts: number[]; floating: boolean; ferry: boolean }[] = ${JSON.stringify(polys.map((P) => ({ pts: P.pts.flat().map(r1), floating: P.floating, ferry: P.ferry })))};
/** x, z, heading (rad, bow direction in x/z: atan2(dz, dx)), length, beam, hull colour, cover colour, alongside(0/1). */
export const BOATS: [number, number, number, number, number, string, string, number][] = ${JSON.stringify(boats.map((b) => [r1(b.x), r1(b.z), r2(b.h), r1(b.len), r1(b.beam), hex(b.hi), hex(b.lo), b.alongside]))};
`;
writeFileSync('src/world/landmarks/marinaData.ts', out);

// Debug overlay at 2x.
const S = 2 / MPP / 3.33 * 3.33; // ~6.7 px/m
const P = (x, z) => `${((x - BOX.minx) * S).toFixed(1)},${((z - BOX.minz) * S).toFixed(1)}`;
let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${Math.round(W * MPP * S)}" height="${Math.round(H * MPP * S)}">`;
for (const L of lines) svg += `<polyline points="${L.pts.map(([x, z]) => P(x, z)).join(' ')}" fill="none" stroke="#ff2020" stroke-width="${L.w * S * 0.5}" stroke-opacity="0.6"/>`;
for (const Pp of polys) svg += `<polygon points="${Pp.pts.map(([x, z]) => P(x, z)).join(' ')}" fill="none" stroke="#ff8020" stroke-width="2"/>`;
for (const b of boats) {
  const hx = Math.cos(b.h), hz = Math.sin(b.h);
  const c = [[b.len / 2, 0], [b.len * 0.2, b.beam / 2], [-b.len / 2, b.beam / 2], [-b.len / 2, -b.beam / 2], [b.len * 0.2, -b.beam / 2]]
    .map(([a, s]) => P(b.x + a * hx - s * hz, b.z + a * hz + s * hx));
  svg += `<polygon points="${c.join(' ')}" fill="none" stroke="${b.alongside ? '#00e5ff' : '#39ff14'}" stroke-width="1.5"/>`;
}
svg += '</svg>';
await sharp(mosaic).resize(Math.round(W * MPP * S), Math.round(H * MPP * S)).composite([{ input: Buffer.from(svg) }]).png().toFile('data/playtest/lm_marina_debug.png');
console.log('wrote src/world/landmarks/marinaData.ts + data/playtest/lm_marina_debug.png');
if (process.env.MASK) {
  const m = Buffer.alloc(W * H); for (let i = 0; i < W * H; i++) m[i] = er[i] ? 255 : mask[i] ? 120 : 0;
  await sharp(m, { raw: { width: W, height: H, channels: 1 } }).extract({ left: 60, top: 250, width: 300, height: 300 }).resize(900, 900, { kernel: 'nearest' }).png().toFile('data/playtest/lm_mask.png');
  await sharp(mosaic).extract({ left: 60, top: 250, width: 300, height: 300 }).resize(900, 900).png().toFile('data/playtest/lm_mask_src.png');
}
