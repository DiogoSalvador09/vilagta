// Road lines against the aerial photo (8 Dec 2026, Diogo: "find all the inconsistencies in the roads"): along every
// paved road of a world file, every 8 m, a cross-section of the photo +-16 m: the grey asphalt band nearest the line
// (low saturation, mid luminance; the white paint inside it counts) -> its middle and width. Per road: the median
// sideways offset of the line from the band's middle and the median band width, where enough samples agree.
// Usage: node tools/audit-road-photo.mjs <world.json> <ortho dir> <out-prefix>
//   ortho dir: index.json { tiles: [{ c, r, minLon, maxLon, minLat, maxLat }] } + rgb_c_r.png (DGT) / pnoa_c_r.jpg (IGN)
// Writes data/audit/<out-prefix>-roads.json; the off ones in data/audit/<out-prefix>-roads.jpg (photo + line + band).
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import sharp from 'sharp';
const [WF, OD, OUT] = process.argv.slice(2);
const O = { lat: 37.19463, lon: -7.41563 }, phi = (O.lat * Math.PI) / 180;
const M_LAT = 111132.92 - 559.82 * Math.cos(2 * phi) + 1.175 * Math.cos(4 * phi), M_LON = 111412.84 * Math.cos(phi) - 93.5 * Math.cos(3 * phi);
const lonOf = (x) => O.lon + x / M_LON, latOf = (z) => O.lat - z / M_LAT;
const IDX = JSON.parse(readFileSync(`${OD}/index.json`, 'utf8')), tiles = new Map();
const tile = async (t) => { const k = t.c + ',' + t.r; if (tiles.has(k)) return tiles.get(k);
  const f = [`${OD}/rgb_${t.c}_${t.r}.png`, `${OD}/pnoa_${t.c}_${t.r}.jpg`].filter(existsSync);
  // both on the border: the one with real pixels there (DGT is white outside Portugal)
  const imgs = await Promise.all(f.map(async (p) => sharp(p).removeAlpha().raw().toBuffer({ resolveWithObject: true })));
  tiles.set(k, imgs); return imgs; };
async function rgb(x, z) {
  const lon = lonOf(x), lat = latOf(z), t = IDX.tiles.find((q) => lon >= q.minLon && lon < q.maxLon && lat <= q.maxLat && lat > q.minLat); if (!t) return null;
  for (const T of await tile(t)) { const u = Math.min(T.info.width - 1, Math.floor(((lon - t.minLon) / (t.maxLon - t.minLon)) * T.info.width)), v = Math.min(T.info.height - 1, Math.floor(((t.maxLat - lat) / (t.maxLat - t.minLat)) * T.info.height)), o = (v * T.info.width + u) * 3;
    const c = [T.data[o], T.data[o + 1], T.data[o + 2]]; if (!(c[0] > 248 && c[1] > 248 && c[2] > 248)) return c; }
  return null;
}
const asphalt = (c) => { if (!c) return 0; const r = c[0] / 255, g = c[1] / 255, b = c[2] / 255, mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, s = mx === mn ? 0 : (mx - mn) / (1 - Math.abs(2 * l - 1));
  if (l > 0.82) return 0.7;   // road paint
  return s < 0.16 && l > 0.12 && l < 0.62 ? 1 : 0; };
const W = JSON.parse(readFileSync(WF, 'utf8'));
const PAVED = new Set(['primary', 'secondary', 'tertiary', 'residential', 'unclassified', 'living_street', 'trunk', 'primary_link', 'secondary_link', 'tertiary_link', 'motorway', 'motorway_link']);
const res = [];
let k = 0;
for (const r of W.roads) {
  if (!r.d || !PAVED.has(r.c) || r.ra || r.br) continue;
  if (++k % 50 === 0) process.stdout.write(`\r${k}`);
  const p = r.p.map((v) => v / 10), S = [];
  for (let i = 0; i + 3 < p.length; i += 2) {
    const ax = p[i], az = p[i + 1], dx = p[i + 2] - ax, dz = p[i + 3] - az, L = Math.hypot(dx, dz); if (L < 4) continue;
    const ux = dx / L, uz = dz / L, nx = -uz, nz = ux;
    for (let s = 4; s < L - 4; s += 8) {
      const cx = ax + ux * s, cz = az + uz * s, prof = [];
      for (let o = -16; o <= 16; o += 0.5) { let a = 0; for (const v of [-1.5, 0, 1.5]) a += asphalt(await rgb(cx + nx * o + ux * v, cz + nz * o + uz * v)); prof.push(a / 3); }
      if (prof.every((v) => v === 0)) continue;
      // the band (>= 0.5) that contains the line or is nearest it
      const on = prof.map((v) => v >= 0.5); let best = null;
      for (let i0 = 0; i0 < on.length;) { if (!on[i0]) { i0++; continue; } let i1 = i0; while (i1 + 1 < on.length && on[i1 + 1]) i1++; const o0 = -16 + i0 * 0.5, o1 = -16 + i1 * 0.5, d = o0 <= 0 && o1 >= 0 ? 0 : Math.min(Math.abs(o0), Math.abs(o1)); if (o1 - o0 >= 3 && (!best || d < best.d)) best = { d, o0, o1 }; i0 = i1 + 1; }
      if (!best || best.d > 6 || best.o0 <= -15.5 || best.o1 >= 15.5) continue;   // (a band touching the profile's ends: a car park, a yard)
      S.push({ x: cx, z: cz, nx, nz, off: (best.o0 + best.o1) / 2, w: best.o1 - best.o0 });
    }
  }
  if (S.length < 3) continue;
  const med = (a) => { const s = [...a].sort((q, w) => q - w); return s[Math.floor(s.length / 2)]; };
  const off = med(S.map((q) => q.off)), mad = med(S.map((q) => Math.abs(q.off - off))), w = med(S.map((q) => q.w));
  res.push({ name: r.n >= 0 ? W.names[r.n] : null, cls: r.c, gameW: r.w, photoW: +w.toFixed(1), off: +off.toFixed(1), mad: +mad.toFixed(1), n: S.length, at: [+S[Math.floor(S.length / 2)].x.toFixed(1), +S[Math.floor(S.length / 2)].z.toFixed(1)], samples: S.map((q) => [+q.x.toFixed(1), +q.z.toFixed(1), +q.off.toFixed(1), +q.w.toFixed(1), +(q.x + q.nx * q.off).toFixed(1), +(q.z + q.nz * q.off).toFixed(1)]) });
}
// (motorways / dual carriageways: each OSM way is one carriageway and its light shoulders don't read as asphalt, so
//  their widths aren't comparable; STREETS=1 leaves them out)
const street = (q) => !/motorway|trunk/.test(q.cls) && !/Infante|Autov|Quinto/.test(q.name ?? '');
const bad0 = res.filter((q) => q.mad < 1.5 && q.n >= 4 && (process.env.STREETS ? street(q) && Math.abs(q.off) > 2 : (Math.abs(q.off) > 2 || Math.abs(q.photoW - q.gameW) > 3))).sort((a, b) => Math.abs(b.off) - Math.abs(a.off));
const bad = bad0;
writeFileSync(`data/audit/${OUT}-roads.json`, JSON.stringify({ all: res.map(({ samples, ...q }) => q), bad: bad.map(({ samples, ...q }) => q) }, null, 1));
console.log(`\r${res.length} roads measured; off the photo's asphalt: ${bad.filter((q) => Math.abs(q.off) > 2).length} (line > 2 m to the side), width off > 3 m: ${bad.filter((q) => Math.abs(q.photoW - q.gameW) > 3).length}`);
// sheet: each bad road's middle sample, photo 50 m square, the line (blue) and the band measured (red)
const N = 200, half = 25, comps = [];
for (let i = 0; i < Math.min(bad.length, 48); i++) {
  const q = bad[i], [x, z] = q.at, buf = Buffer.alloc(N * N * 3);
  for (let j = 0; j < N; j++) for (let ii = 0; ii < N; ii++) { const c = (await rgb(x - half + (ii + 0.5) / N * 2 * half, z - half + (j + 0.5) / N * 2 * half)) ?? [0, 0, 0], o = (j * N + ii) * 3; buf[o] = c[0]; buf[o + 1] = c[1]; buf[o + 2] = c[2]; }
  const P = (px, pz) => `${(((px - x + half) / (2 * half)) * N).toFixed(1)},${(((pz - z + half) / (2 * half)) * N).toFixed(1)}`, rd = W.roads.find((r) => (r.n >= 0 ? W.names[r.n] : null) === q.name && r.c === q.cls);
  let svg = `<svg width="${N}" height="${N + 18}" xmlns="http://www.w3.org/2000/svg"><text x="2" y="13" font-size="11" fill="#fff">${(q.name ?? q.cls).slice(0, 22)} off ${q.off} w ${q.photoW}/${q.gameW}</text><g transform="translate(0,18)">`;
  for (const [sx, sz, , , bx, bz] of q.samples) if (Math.hypot(sx - x, sz - z) < half) { const [a, b] = P(sx, sz).split(','), [c, d] = P(bx, bz).split(','); svg += `<circle cx="${a}" cy="${b}" r="2.5" fill="#3af"/><circle cx="${c}" cy="${d}" r="2.5" fill="#f33"/>`; }
  svg += '</g></svg>';
  comps.push({ input: await sharp(buf, { raw: { width: N, height: N, channels: 3 } }).png().toBuffer(), left: (i % 6) * (N + 4), top: Math.floor(i / 6) * (N + 22) + 18 }, { input: Buffer.from(svg), left: (i % 6) * (N + 4), top: Math.floor(i / 6) * (N + 22) });
}
if (comps.length) await sharp({ create: { width: 6 * (N + 4), height: Math.ceil(Math.min(bad.length, 48) / 6) * (N + 22) + 18, channels: 3, background: '#222' } }).composite(comps).jpeg({ quality: 78 }).toFile(`data/audit/${OUT}-roads.jpg`);
