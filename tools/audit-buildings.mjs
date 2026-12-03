// Audit: buildings standing where they can't be (in a street, a lane, on a square).
// Checks every building the game draws (OSM world.json + extra-buildings.json) against every mapped street,
// lane, footway, path, steps and square: share of the footprint on a street (full width), whether a street's
// centreline runs through it, whether it is small and on a square. Flagged ones are listed and drawn on the
// 2023 aerial photo (footprint red, street centrelines cyan) so each can be checked by eye.
//   node tools/audit-buildings.mjs [outDir]          (default data/audit-buildings)
// Exit code 1 if anything is flagged.
import { readFileSync, mkdirSync, writeFileSync, existsSync } from 'node:fs';
import sharp from 'sharp';

const OUT = process.argv[2] ?? 'data/audit-buildings';
mkdirSync(OUT, { recursive: true });
const world = JSON.parse(readFileSync('public/world/world.json', 'utf8'));
const extra = existsSync('public/world/extra-buildings.json') ? JSON.parse(readFileSync('public/world/extra-buildings.json', 'utf8')).buildings : [];
const O = world.origin;
const phi = (O.lat * Math.PI) / 180;
const M_LAT = 111132.92 - 559.82 * Math.cos(2 * phi) + 1.175 * Math.cos(4 * phi);
const M_LON = 111412.84 * Math.cos(phi) - 93.5 * Math.cos(3 * phi);
const dm = (a) => a.map((v) => v / 10);

const pip = (x, z, p) => { let c = false; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) { const xi = p[i], zi = p[i + 1], xj = p[j], zj = p[j + 1]; if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) c = !c; } return c; };
const edgeDist = (x, z, p) => { let best = Infinity; const n = p.length / 2; for (let i = 0; i < n; i++) { const j = (i + 1) % n, ax = p[i * 2], az = p[i * 2 + 1], dx = p[j * 2] - ax, dz = p[j * 2 + 1] - az; const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); best = Math.min(best, Math.hypot(x - ax - dx * t, z - az - dz * t)); } return best; };
const bbox = (p) => { let a = Infinity, b = Infinity, c = -Infinity, d = -Infinity; for (let i = 0; i < p.length; i += 2) { a = Math.min(a, p[i]); c = Math.max(c, p[i]); b = Math.min(b, p[i + 1]); d = Math.max(d, p[i + 1]); } return [a, b, c, d]; };
const area = (p) => { let s = 0; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) s += p[j] * p[i + 1] - p[i] * p[j + 1]; return Math.abs(s) / 2; };

const streets = world.roads.filter((r) => r.c !== 'ferry').map((r) => ({ w: Math.max(r.w, 2), c: r.c, n: r.n, p: dm(r.p), bb: bbox(dm(r.p)) }));
const plazas = world.areas.filter((a) => a.k === 'plaza').map((a) => ({ p: dm(a.p), h: (a.h ?? []).map(dm), bb: bbox(dm(a.p)) }));
function streetAt(x, z) {
  for (const r of streets) {
    if (x < r.bb[0] - r.w || x > r.bb[2] + r.w || z < r.bb[1] - r.w || z > r.bb[3] + r.w) continue;
    for (let k = 0; k + 3 < r.p.length; k += 2) {
      const ax = r.p[k], az = r.p[k + 1], dx = r.p[k + 2] - ax, dz = r.p[k + 3] - az;
      const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
      if (Math.hypot(x - ax - dx * t, z - az - dz * t) < r.w / 2) return r;
    }
  }
  return null;
}
function crossing(p, bb) {
  for (const r of streets) {
    if (r.bb[2] < bb[0] || r.bb[0] > bb[2] || r.bb[3] < bb[1] || r.bb[1] > bb[3]) continue;
    for (let k = 0; k + 3 < r.p.length; k += 2) {
      const ax = r.p[k], az = r.p[k + 1], dx = r.p[k + 2] - ax, dz = r.p[k + 3] - az, L = Math.hypot(dx, dz);
      for (let s = 0; s <= L; s += 0.5) {
        const x = ax + (dx * s) / (L || 1), z = az + (dz * s) / (L || 1);
        if (x < bb[0] || x > bb[2] || z < bb[1] || z > bb[3]) continue;
        if (pip(x, z, p) && edgeDist(x, z, p) > 0.5) return r;
      }
    }
  }
  return null;
}
const inPlaza = (x, z) => plazas.some((a) => x >= a.bb[0] && x <= a.bb[2] && z >= a.bb[1] && z <= a.bb[3] && pip(x, z, a.p) && !a.h.some((h) => pip(x, z, h)));

const all = [
  ...world.buildings.map((b) => ({ src: 'osm', id: b.id, t: b.t, p: dm(b.p) })),
  ...extra.map((b) => ({ src: 'ml', id: b.id, t: b.t, p: dm(b.p) })),
];
const flagged = [];
for (const b of all) {
  const bb = bbox(b.p), a = area(b.p);
  let n = 0, on = 0; const names = new Set();
  const st = Math.max(0.4, Math.sqrt(((bb[2] - bb[0]) * (bb[3] - bb[1])) / 120));
  let cx = 0, cz = 0;
  for (let z = bb[1] + st / 2; z < bb[3]; z += st) for (let x = bb[0] + st / 2; x < bb[2]; x += st) {
    if (!pip(x, z, b.p)) continue;
    n++; cx += x; cz += z;
    const r = streetAt(x, z);
    if (r) { on++; names.add(`${r.c}${r.n ? ' ' + r.n : ''}`); }
  }
  if (!n) continue;
  cx /= n; cz /= n;
  const cr = crossing(b.p, bb);
  const why = [];
  if (on / n > 0.2) why.push(`${Math.round((on / n) * 100)}% on ${[...names].slice(0, 2).join(', ')}`);
  if (cr) why.push(`crossed by ${cr.c}${cr.n ? ' ' + cr.n : ''}`);
  if (a < 150 && inPlaza(cx, cz)) why.push('small, on a square');
  if (why.length) flagged.push({ ...b, a, cx, cz, bb, why });
}
flagged.sort((p, q) => (p.src === q.src ? q.a - p.a : p.src === 'ml' ? -1 : 1));
const lines = [`buildings: ${all.length} (${world.buildings.length} OSM + ${extra.length} ML); flagged ${flagged.length} (${flagged.filter((b) => b.src === 'ml').length} ML, ${flagged.filter((b) => b.src === 'osm').length} OSM)`];
for (const b of flagged) lines.push(`  ${b.src} ${b.id} ${b.t} (${b.cx.toFixed(0)}, ${b.cz.toFixed(0)}) ${b.a.toFixed(0)} m2: ${b.why.join('; ')}`);
writeFileSync(`${OUT}/report.txt`, lines.join('\n'));
writeFileSync(`${OUT}/flagged.json`, JSON.stringify(flagged.map(({ src, id, t, a, cx, cz, why }) => ({ src, id, t, a, cx, cz, why }))));
console.log(lines.join('\n'));

// ---------- contact sheets
const idx = JSON.parse(readFileSync('data/raw/ortho/index.json', 'utf8'));
const T = idx.tilePx, t0 = idx.tiles[0];
const tileLon = t0.maxLon - t0.minLon, tileLat = t0.maxLat - t0.minLat;
const minLon = Math.min(...idx.tiles.map((t) => t.minLon)), maxLat = Math.max(...idx.tiles.map((t) => t.maxLat));
const tiles = new Map();
async function tileAt(c, r) { const k = c * 100 + r; if (tiles.has(k)) return tiles.get(k); const t = idx.tiles.find((q) => q.c === c && q.r === r); const v = t ? { ...t, rgb: await sharp(`data/raw/ortho/rgb_${c}_${r}.png`).removeAlpha().raw().toBuffer() } : null; tiles.set(k, v); return v; }
async function sample(x, z, out) {
  const lon = O.lon + x / M_LON, lat = O.lat - z / M_LAT;
  const t = await tileAt(Math.floor((lon - minLon) / tileLon), Math.floor((maxLat - lat) / tileLat));
  if (!t) return false;
  const px = Math.min(T - 1, Math.max(0, Math.floor(((lon - t.minLon) / tileLon) * T))), py = Math.min(T - 1, Math.max(0, Math.floor(((t.maxLat - lat) / tileLat) * T)));
  const i = (py * T + px) * 3; out[0] = t.rgb[i]; out[1] = t.rgb[i + 1]; out[2] = t.rgb[i + 2]; return true;
}
const TS = 220, COLS = 5, ROWS = 4, PER = COLS * ROWS;
const q = new Uint8Array(3);
for (let s = 0; s * PER < flagged.length; s++) {
  const items = flagged.slice(s * PER, s * PER + PER), parts = [];
  for (let k = 0; k < items.length; k++) {
    const b = items[k];
    const span = Math.max(b.bb[2] - b.bb[0], b.bb[3] - b.bb[1]) + 24, x0 = (b.bb[0] + b.bb[2]) / 2 - span / 2, z0 = (b.bb[1] + b.bb[3]) / 2 - span / 2;
    const img = Buffer.alloc(TS * TS * 3);
    for (let r = 0; r < TS; r++) for (let c = 0; c < TS; c++) {
      const x = x0 + ((c + 0.5) / TS) * span, z = z0 + ((r + 0.5) / TS) * span, o = (r * TS + c) * 3;
      if (await sample(x, z, q)) { img[o] = q[0]; img[o + 1] = q[1]; img[o + 2] = q[2]; }
    }
    const px = (x, z) => [((x - x0) / span) * TS, ((z - z0) / span) * TS];
    const poly = (p) => { const pts = []; for (let i = 0; i < p.length; i += 2) pts.push(px(p[i], p[i + 1]).map((v) => v.toFixed(1)).join(',')); return pts.join(' '); };
    let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${TS}" height="${TS}">`;
    for (const r of streets) {
      if (r.bb[2] < x0 || r.bb[0] > x0 + span || r.bb[3] < z0 || r.bb[1] > z0 + span) continue;
      svg += `<polyline points="${poly(r.p)}" fill="none" stroke="#00e5ff" stroke-width="1.2" stroke-opacity="0.8"/>`;
    }
    svg += `<polygon points="${poly(b.p)}" fill="none" stroke="#ff2020" stroke-width="2"/></svg>`;
    const col = k % COLS, row = Math.floor(k / COLS);
    parts.push({ input: await sharp(img, { raw: { width: TS, height: TS, channels: 3 } }).composite([{ input: Buffer.from(svg) }]).png().toBuffer(), left: col * (TS + 8), top: row * (TS + 26) + 22 });
    const label = `${b.src} ${b.id} (${b.cx.toFixed(0)},${b.cz.toFixed(0)}) ${b.a.toFixed(0)}m2`;
    parts.push({ input: Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${TS}" height="20"><rect width="100%" height="100%" fill="#fff"/><text x="2" y="15" font-family="Consolas,monospace" font-size="12" fill="#000">${label}</text></svg>`), left: col * (TS + 8), top: row * (TS + 26) });
  }
  await sharp({ create: { width: COLS * (TS + 8), height: Math.ceil(items.length / COLS) * (TS + 26), channels: 3, background: { r: 255, g: 255, b: 255 } } }).composite(parts).jpeg({ quality: 88 }).toFile(`${OUT}/flagged_${String(s + 1).padStart(2, '0')}.jpg`);
}
process.exitCode = flagged.length ? 1 : 0;
