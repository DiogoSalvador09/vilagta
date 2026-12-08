// The game's building footprints (yellow, the named ids red) and its roads' carriageways (blue edge) over the DGT
// photo, for checking buildings against reality. Usage: node tools/footprint-sheet.mjs out.jpg x,z,half[,id,id...] ...
import { readFileSync } from 'node:fs';
import sharp from 'sharp';
import { rgb } from './lib-ortho.mjs';
const D = JSON.parse(readFileSync('data/audit/dump.json', 'utf8'));
const [out, ...specs] = process.argv.slice(2);
const inPoly = (x, z, p) => { let c = false; const n = p.length / 2; for (let i = 0, j = n - 1; i < n; j = i++) { const xi = p[i * 2], zi = p[i * 2 + 1], xj = p[j * 2], zj = p[j * 2 + 1]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c; } return c; };
const dSeg = (x, z, ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz || 1e-9; let t = ((x - ax) * dx + (z - az) * dz) / L; t = Math.max(0, Math.min(1, t)); return Math.hypot(x - ax - t * dx, z - az - t * dz); };
const comps = []; let X = 0;
for (const sp of specs) {
  const [x, z, half, ...ids] = sp.split(',').map(Number), S = Math.max(2, Math.round(300 / (half * 2))), N = Math.round(half * 2 * S), buf = Buffer.alloc(N * N * 3), buf0 = Buffer.alloc(N * N * 3);
  const B = D.buildings.filter((b) => { for (let i = 0; i < b.p.length; i += 2) if (Math.abs(b.p[i] - x) < half + 40 && Math.abs(b.p[i + 1] - z) < half + 40) return true; return false; });
  const R = D.roads.filter((r) => r.d && r.c !== 'path' && r.c !== 'footway').filter((r) => { for (let i = 0; i < r.p.length; i += 2) if (Math.abs(r.p[i] - x) < half + 80 && Math.abs(r.p[i + 1] - z) < half + 80) return true; return false; });
  const e = 0.6 / S * 2;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const wx = x - half + (i + 0.5) / S, wz = z - half + (j + 0.5) / S, o = (j * N + i) * 3; let [r, g, b] = (await rgb(wx, wz)) ?? [0, 0, 0]; buf0[o] = r; buf0[o + 1] = g; buf0[o + 2] = b;
    let edgeB = null; for (const bd of B) { const inn = inPoly(wx, wz, bd.p); if (!inn) continue; let near = false; for (const [dx, dz] of [[e, 0], [-e, 0], [0, e], [0, -e]]) if (!inPoly(wx + dx, wz + dz, bd.p)) near = true; if (near) edgeB = bd; }
    if (edgeB) { if (ids.includes(edgeB.id)) { r = 255; g = 40; b = 40; } else { r = 255; g = 220; b = 0; } }
    for (const rd of R) for (let k = 0; k + 3 < rd.p.length; k += 2) { const d = dSeg(wx, wz, rd.p[k], rd.p[k + 1], rd.p[k + 2], rd.p[k + 3]); if (Math.abs(d - rd.w / 2) < 0.12) { r = 40; g = 140; b = 255; } }
    buf[o] = r; buf[o + 1] = g; buf[o + 2] = b;
  }
  comps.push({ input: await sharp(buf0, { raw: { width: N, height: N, channels: 3 } }).png().toBuffer(), left: X, top: 0 }, { input: await sharp(buf, { raw: { width: N, height: N, channels: 3 } }).png().toBuffer(), left: X, top: N + 4 });
  X += N + 6;
}
await sharp({ create: { width: X, height: 610, channels: 3, background: '#222' } }).composite(comps).jpeg({ quality: 85 }).toFile(out);
