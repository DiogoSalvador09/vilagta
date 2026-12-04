// Soften an 8-bit PGM's grain (bake-stars' Milky Way): a separable blur, strong where the image is dark (sky
// background: its noise is invisible at night brightness, but costs megabytes of JPEG and shimmers under TAA)
// and light on the bright band (keeps the dust lanes and star clouds).
//   node tools/soften-pgm.mjs <in.pgm> <out.pgm>
import { readFileSync, writeFileSync } from 'node:fs';
const [inp, out] = process.argv.slice(2);
const buf = readFileSync(inp);
const m = /^P5\s+(\d+)\s+(\d+)\s+255\s/.exec(buf.subarray(0, 40).toString('latin1'));
const W = +m[1], H = +m[2], off = m[0].length;
const src = Float32Array.from(buf.subarray(off, off + W * H));
const blur = (a, r) => {
  const k = []; let s = 0;
  for (let i = -Math.ceil(r * 3); i <= Math.ceil(r * 3); i++) { const v = Math.exp(-(i * i) / (2 * r * r)); k.push(v); s += v; }
  const n = k.length >> 1, t = new Float32Array(W * H), o = new Float32Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let acc = 0; for (let i = -n; i <= n; i++) acc += a[y * W + ((x + i + W) % W)] * k[i + n]; t[y * W + x] = acc / s; }
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let acc = 0; for (let i = -n; i <= n; i++) acc += t[Math.min(H - 1, Math.max(0, y + i)) * W + x] * k[i + n]; o[y * W + x] = acc / s; }
  return o;
};
const light = blur(src, 0.7), heavy = blur(src, 2.2), level = blur(src, 6);
const res = Buffer.alloc(W * H);
for (let i = 0; i < W * H; i++) {
  const t = Math.min(1, Math.max(0, (level[i] - 30) / 50));   // 0 dark sky .. 1 the band
  res[i] = Math.round(heavy[i] + (light[i] - heavy[i]) * t);
}
writeFileSync(out, Buffer.concat([buf.subarray(0, off), res]));
console.log(`softened ${W}x${H}`);
