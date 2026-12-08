// Points over the DGT photo (a ring each), e.g. where the game puts its ecopontos / bins. Usage:
// node tools/points-sheet.mjs <kind> out-prefix   (kind from data/audit/dump.json life)
import { readFileSync } from 'node:fs';
import sharp from 'sharp';
import { rgb } from './lib-ortho.mjs';
const [kind, out] = process.argv.slice(2);
const D = JSON.parse(readFileSync('data/audit/dump.json', 'utf8')), L = D.life[kind], pts = [];
for (let i = 0; i < L.length; i += 2) if (L[i] < 1e8) pts.push([L[i], L[i + 1]]);
const half = 7, S = 8, N = half * 2 * S, cols = 8;
for (let s = 0; s * 48 < pts.length; s++) {
  const part = pts.slice(s * 48, s * 48 + 48), comps = [];
  for (let k = 0; k < part.length; k++) { const [x, z] = part[k], buf = Buffer.alloc(N * N * 3);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const wx = x - half + (i + 0.5) / S, wz = z - half + (j + 0.5) / S, d = Math.hypot(wx - x, wz - z); let [r, g, b] = (await rgb(wx, wz)) ?? [0, 0, 0]; if (d > 1.6 && d < 1.85) { r = 255; g = 0; b = 255; } const o = (j * N + i) * 3; buf[o] = r; buf[o + 1] = g; buf[o + 2] = b; }
    const X = (k % cols) * (N + 4), Y = Math.floor(k / cols) * (N + 20);
    comps.push({ input: await sharp(buf, { raw: { width: N, height: N, channels: 3 } }).png().toBuffer(), left: X, top: Y + 18 }, { input: Buffer.from(`<svg width="${N}" height="18"><text x="2" y="14" font-family="Arial" font-size="12" fill="#fff">${s * 48 + k} (${x.toFixed(0)},${z.toFixed(0)})</text></svg>`), left: X, top: Y }); }
  await sharp({ create: { width: cols * (N + 4), height: Math.ceil(part.length / cols) * (N + 20), channels: 3, background: '#222' } }).composite(comps).jpeg({ quality: 82 }).toFile(`data/audit/${out}-${s + 1}.jpg`);
}
console.log(kind, pts.length);
