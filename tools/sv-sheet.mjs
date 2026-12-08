// Street View pictures (data/sv-look/<prefix>NN.jpg, from tools/sv-look.mjs) in labelled contact sheets (local only).
import { readdirSync } from 'node:fs';
import sharp from 'sharp';
const [prefix, per = '24'] = process.argv.slice(2);
const files = readdirSync('data/sv-look').filter((f) => f.startsWith(prefix)).sort();
const W = 400, H = 225, cols = 4;
for (let s = 0; s * +per < files.length; s++) {
  const part = files.slice(s * +per, s * +per + +per), comps = [];
  for (let k = 0; k < part.length; k++) { const X = (k % cols) * (W + 4), Y = Math.floor(k / cols) * (H + 20);
    comps.push({ input: await sharp(`data/sv-look/${part[k]}`).resize(W, H, { fit: 'cover' }).toBuffer(), left: X, top: Y + 18 }, { input: Buffer.from(`<svg width="${W}" height="18"><text x="2" y="14" font-family="Arial" font-size="13" fill="#fff">${part[k].replace('.jpg', '')}</text></svg>`), left: X, top: Y }); }
  await sharp({ create: { width: cols * (W + 4), height: Math.ceil(part.length / cols) * (H + 20), channels: 3, background: '#222' } }).composite(comps).jpeg({ quality: 78 }).toFile(`data/sv-look/sheet-${prefix}-${s + 1}.jpg`);
}
console.log(files.length);
