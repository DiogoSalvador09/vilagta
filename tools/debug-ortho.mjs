// Debug overlay: draws baked trees (circles) and roof kinds (outlines) over ortho.jpg for a box.
// Usage: node tools/debug-ortho.mjs minx minz maxx maxz out.png
import { readFileSync } from 'node:fs';
import sharp from 'sharp';

const [minx, minz, maxx, maxz] = process.argv.slice(2, 6).map(Number);
const out = process.argv[6] ?? 'data/playtest/ortho_debug.png';
const world = JSON.parse(readFileSync('public/world/world.json', 'utf8'));
const roofs = JSON.parse(readFileSync('public/world/roofs.json', 'utf8'));
const { trees } = JSON.parse(readFileSync('public/world/trees.json', 'utf8'));
const near = { minx: world.play[0] - 200, minz: world.play[1] - 200 };
const W = maxx - minx, H = maxz - minz, S = 2; // 2 px per metre
const crop = await sharp('public/world/ortho.jpg').extract({ left: Math.round(minx - near.minx), top: Math.round(minz - near.minz), width: W, height: H }).resize(W * S, H * S).toBuffer();
const X = (x) => ((x - minx) * S).toFixed(1), Z = (z) => ((z - minz) * S).toFixed(1);
let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W * S}" height="${H * S}">`;
const col = { tile: '#ff5a1f', flat: '#25d0ff', metal: '#c040ff' };
for (const b of world.buildings) {
  const r = roofs[b.id];
  const p = b.p.map((v) => v / 10);
  if (p.every((v, i) => (i % 2 ? v < minz || v > maxz : v < minx || v > maxx))) continue;
  const pts = []; for (let i = 0; i < p.length; i += 2) pts.push(`${X(p[i])},${Z(p[i + 1])}`);
  svg += `<polygon points="${pts.join(' ')}" fill="none" stroke="${r ? col[r.k] : '#ffff00'}" stroke-width="1.5"/>`;
}
for (const [x, z, r] of trees) {
  const xm = x / 10, zm = z / 10;
  if (xm < minx || xm > maxx || zm < minz || zm > maxz) continue;
  svg += `<circle cx="${X(xm)}" cy="${Z(zm)}" r="${((r / 10) * S).toFixed(1)}" fill="none" stroke="#39ff14" stroke-width="2"/>`;
}
svg += '</svg>';
await sharp(crop).composite([{ input: Buffer.from(svg) }]).png().toFile(out);
console.log('wrote', out);
