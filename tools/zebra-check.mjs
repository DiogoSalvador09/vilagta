// Do the game's zebras sit on real paint? For each zebra in a dump (tools/map-audit-dump.mjs), the photo's zebra
// score (lib-zebra-search.mjs) at its middle along its bars, and the best within 1 m (small slack). Inside the DGT photo only.
// Usage: node tools/zebra-check.mjs data/audit/dump.json
import { readFileSync } from 'node:fs';
import { coverage } from './lib-ortho.mjs';
import { raster, score } from './lib-zebra-search.mjs';
const D = JSON.parse(readFileSync(process.argv[2] ?? 'data/audit/dump.json', 'utf8'));
const T = D.zebraTris, n = T.length, par = Array.from({ length: n }, (_, i) => i), f = (i) => (par[i] === i ? i : (par[i] = f(par[i])));
const cen = T.map((t) => [(t[0] + t[2] + t[4]) / 3, (t[1] + t[3] + t[5]) / 3]);
for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) if (Math.abs(cen[i][0] - cen[j][0]) < 1.7 && Math.hypot(cen[j][0] - cen[i][0], cen[j][1] - cen[i][1]) < 1.7) par[f(j)] = f(i);
const G = new Map(); cen.forEach((_, i) => { const r = f(i); if (!G.has(r)) G.set(r, []); G.get(r).push(i); });
const C = coverage, res = [];
for (const ids of G.values()) {
  if (ids.length < 4) continue;
  let x = 0, z = 0; for (const i of ids) { x += cen[i][0]; z += cen[i][1]; } x /= ids.length; z /= ids.length;
  if (!(x > C.minx + 20 && x < C.maxx - 20 && z > C.minz + 20 && z < C.maxz - 20)) continue;
  // bar direction: the longest edge of the first triangle
  const t = T[ids[0]], e = [[t[2] - t[0], t[3] - t[1]], [t[4] - t[2], t[5] - t[3]], [t[0] - t[4], t[1] - t[5]]].sort((a, b) => Math.hypot(b[0], b[1]) - Math.hypot(a[0], a[1]))[0], L = Math.hypot(e[0], e[1]);
  const ux = e[0] / L, uz = e[1] / L, Rs = await raster(x, z, 6);
  let best = 0; for (let dx = -1; dx <= 1; dx += 0.5) for (let dz = -1; dz <= 1; dz += 0.5) best = Math.max(best, score(Rs, x + dx, z + dz, ux, uz, 2.5));
  res.push({ x: +x.toFixed(1), z: +z.toFixed(1), s: +best.toFixed(2) });
}
const on = res.filter((r) => r.s >= 0.45).length;
(await import('node:fs')).writeFileSync('data/audit/zebra-check.json', JSON.stringify(res));
console.log(`${process.argv[2]}: ${res.length} zebras inside the photo; on real paint (score >= 0.45 within 1 m): ${on} (${Math.round(100 * on / res.length)}%), median score ${res.map((r) => r.s).sort((a, b) => a - b)[Math.floor(res.length / 2)]}`);
// sheet of the ones off paint: photo | photo + the game's bars (red) + the nearest measured crossing (green ring)
if (process.argv[3] === 'sheet') {
  const { default: sharp } = await import('sharp'); const { rgb } = await import('./lib-ortho.mjs');
  const CR = JSON.parse(readFileSync('public/world/crossings.json', 'utf8'));
  const inTri = (x, z, t) => { const s = (ax, az, bx, bz, cx, cz) => (ax - cx) * (bz - cz) - (bx - cx) * (az - cz); const d1 = s(x, z, t[0], t[1], t[2], t[3]), d2 = s(x, z, t[2], t[3], t[4], t[5]), d3 = s(x, z, t[4], t[5], t[0], t[1]); return !((d1 < 0 || d2 < 0 || d3 < 0) && (d1 > 0 || d2 > 0 || d3 > 0)); };
  const bad = res.filter((r) => r.s < 0.45), half = 9, S = 6, N = half * 2 * S, cols = 6, comps = [];
  for (let k = 0; k < bad.length; k++) {
    const it = bad[k], tris = T.filter((t) => Math.hypot(t[0] - it.x, t[1] - it.z) < 14), b1 = Buffer.alloc(N * N * 3), b2 = Buffer.alloc(N * N * 3);
    const kept = (CR.osmKept ?? []).some((q) => Math.hypot(q[0] - it.x, q[1] - it.z) < 8);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const wx = it.x - half + (i + 0.5) / S, wz = it.z - half + (j + 0.5) / S, c = (await rgb(wx, wz)) ?? [0, 0, 0], o = (j * N + i) * 3; b1[o] = c[0]; b1[o + 1] = c[1]; b1[o + 2] = c[2]; let [r, g, b] = c; if (tris.some((t) => inTri(wx, wz, t))) { r = r * 0.5 + 127; g *= 0.5; b *= 0.5; } for (const q of CR.list) { const d = Math.hypot(wx - q[0], wz - q[1]); if (d > 0.6 && d < 0.9) { r = 0; g = 255; b = 0; } } b2[o] = r; b2[o + 1] = g; b2[o + 2] = b; }
    const X = (k % cols) * (N * 2 + 8), Y = Math.floor(k / cols) * (N + 26);
    comps.push({ input: await sharp(b1, { raw: { width: N, height: N, channels: 3 } }).png().toBuffer(), left: X, top: Y + 20 }, { input: await sharp(b2, { raw: { width: N, height: N, channels: 3 } }).png().toBuffer(), left: X + N, top: Y + 20 }, { input: Buffer.from(`<svg width="${N * 2}" height="20"><text x="2" y="15" font-family="Arial" font-size="13" fill="#fff">(${it.x}, ${it.z}) ${it.s}${kept ? ' OSM-kept' : ''}</text></svg>`), left: X, top: Y });
  }
  await sharp({ create: { width: cols * (N * 2 + 8), height: Math.ceil(bad.length / cols) * (N + 26), channels: 3, background: '#222' } }).composite(comps).jpeg({ quality: 80 }).toFile('data/audit/zebra-off-paint.jpg');
  console.log('sheet: data/audit/zebra-off-paint.jpg', bad.length);
}
