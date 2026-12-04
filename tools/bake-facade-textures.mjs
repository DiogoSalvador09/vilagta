// Facade materials from photo-scanned Poly Haven textures (CC0): lime render, weathered render, peeling paint,
// dressed stone. Downloads the 2k sources into data/ph-facade/<id>/ (raw, gitignored), then bakes per material:
//   public/assets/textures/facade/<key>_d.jpg  luminance detail around 1.0 (linear light, x0.5: 128 = the mean),
//                                              the scan's AO folded in, the largest blotches of the tile damped
//                                              (they'd repeat on a long wall; the shader adds non-repeating ones)
//   public/assets/textures/facade/<key>_n.jpg  R, G = normal x, y (OpenGL), B = roughness
// The game packs them into one texture array (src/world/facadeTextures.ts): the facade shader has no free units.
//   node tools/bake-facade-textures.mjs
import { mkdirSync, writeFileSync, existsSync } from 'node:fs';
import sharp from 'sharp';

const SIZE = 1024;
/** key, Poly Haven id, how much of the tile's large-scale light/shade to take out (0 none .. 1 all), AO weight. */
const MATS = [
  ['plaster', 'painted_plaster_wall', 0.55, 0.6],   // painted lime render, soft stains, a few hairline cracks (2 m)
  ['weathered', 'concrete_wall_003', 0.75, 0.5],    // old whitewash: mould, rust-yellow runs, cracks (3 m)
  ['peel', 'white_rough_plaster', 0.2, 0.7],        // white paint flaking off the grey render (1 m)
  ['stone', 'rough_concrete', 0.6, 0.6],            // fine-grained dressed stone, no joints (1.23 m)
  ['render', 'white_stucco', 0.6, 0.6],             // smoother cement render of the 1960-2000s blocks (2 m)
];
const MAPS = { Diffuse: 'Diffuse', nor_gl: 'nor_gl', Rough: 'Rough', AO: 'AO' };
const UA = { headers: { 'User-Agent': 'vila-asset-fetch/1.0' } };
const OUT = 'public/assets/textures/facade';
mkdirSync(OUT, { recursive: true });

async function fetchSet(id) {
  const dir = `data/ph-facade/${id}`;
  mkdirSync(dir, { recursive: true });
  let files = null;
  for (const m of Object.keys(MAPS)) {
    const to = `${dir}/${m}_2k.jpg`;
    if (existsSync(to)) continue;
    files ??= await (await fetch(`https://api.polyhaven.com/files/${id}`, UA)).json();
    const f = files[m]?.['2k']?.jpg;
    if (!f) throw new Error(`${id}: no 2k ${m}`);
    const r = await fetch(f.url, UA);
    if (!r.ok) throw new Error(`${f.url}: ${r.status}`);
    writeFileSync(to, Buffer.from(await r.arrayBuffer()));
  }
  return dir;
}

const raw = async (path, ch) => (await sharp(path).resize(SIZE, SIZE, { kernel: 'lanczos3' }).removeAlpha().toColourspace(ch === 1 ? 'b-w' : 'srgb').raw().toBuffer());
const toLin = (v) => { const c = v / 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); };

/** Box blur, wrapping (the textures tile), radius r, in place via a scratch row. */
function boxWrap(a, n, r) {
  const t = new Float32Array(n * n), w = 2 * r + 1;
  for (let y = 0; y < n; y++) {
    let s = 0;
    for (let k = -r; k <= r; k++) s += a[y * n + ((k + n) % n)];
    for (let x = 0; x < n; x++) { t[y * n + x] = s / w; s += a[y * n + ((x + r + 1) % n)] - a[y * n + ((x - r + n) % n)]; }
  }
  for (let x = 0; x < n; x++) {
    let s = 0;
    for (let k = -r; k <= r; k++) s += t[((k + n) % n) * n + x];
    for (let y = 0; y < n; y++) { a[y * n + x] = s / w; s += t[((y + r + 1) % n) * n + x] - t[((y - r + n) % n) * n + x]; }
  }
}

for (const [key, id, hp, aoK] of MATS) {
  const dir = await fetchSet(id);
  const [d, nm, ro, ao] = await Promise.all([raw(`${dir}/Diffuse_2k.jpg`, 3), raw(`${dir}/nor_gl_2k.jpg`, 3), raw(`${dir}/Rough_2k.jpg`, 1), raw(`${dir}/AO_2k.jpg`, 1)]);
  const px = SIZE * SIZE;
  const lum = new Float32Array(px);
  let sum = 0;
  for (let i = 0; i < px; i++) {
    const l = 0.2126 * toLin(d[i * 3]) + 0.7152 * toLin(d[i * 3 + 1]) + 0.0722 * toLin(d[i * 3 + 2]);
    lum[i] = l * (1 - aoK + aoK * (ao[i] / 255));
    sum += lum[i];
  }
  const mean = sum / px;
  const low = Float32Array.from(lum);
  for (let k = 0; k < 3; k++) boxWrap(low, SIZE, 96);   // ~ gaussian, sigma ~ 1/6 of the tile
  const det = Buffer.alloc(px), nrm = Buffer.alloc(px * 3);
  let lo = 9, hi = 0;
  for (let i = 0; i < px; i++) {
    const v = lum[i] / (mean * Math.pow(Math.max(low[i], 1e-5) / mean, hp));
    lo = Math.min(lo, v); hi = Math.max(hi, v);
    det[i] = Math.max(0, Math.min(255, Math.round(v * 0.5 * 255)));
    // renormalise the resized normal, keep x / y
    let x = nm[i * 3] / 127.5 - 1, y = nm[i * 3 + 1] / 127.5 - 1, z = nm[i * 3 + 2] / 127.5 - 1;
    const L = Math.hypot(x, y, z) || 1; x /= L; y /= L; z /= L;
    nrm[i * 3] = Math.round((x * 0.5 + 0.5) * 255); nrm[i * 3 + 1] = Math.round((y * 0.5 + 0.5) * 255); nrm[i * 3 + 2] = ro[i];
  }
  await sharp(det, { raw: { width: SIZE, height: SIZE, channels: 1 } }).jpeg({ quality: 90, mozjpeg: true }).toFile(`${OUT}/${key}_d.jpg`);
  await sharp(nrm, { raw: { width: SIZE, height: SIZE, channels: 3 } }).jpeg({ quality: 92, chromaSubsampling: '4:4:4', mozjpeg: true }).toFile(`${OUT}/${key}_n.jpg`);
  console.log(`${key} (${id}): mean ${mean.toFixed(3)}, detail ${lo.toFixed(2)}..${hi.toFixed(2)}`);
}
