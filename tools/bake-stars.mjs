// The night sky's sources, baked for the web.
//   node tools/bake-stars.mjs <bsc5.dat.gz> <milkyway_2020_8k.exr> <outdir>
// 1. Stars: the Yale Bright Star Catalogue (5th ed., bsc5.dat.gz, http://tdc-www.harvard.edu/catalogs/bsc5.html)
//    -> public/assets/sky/stars.bin: Float32 [ra, dec (rad, J2000), V mag, B-V] per star, brightest first.
// 2. Milky Way: NASA/Goddard SVS "Deep Star Maps 2020" milkyway_2020_8k.exr (the Milky Way without the Hipparcos /
//    Tycho stars, https://svs.gsfc.nasa.gov/4851; equatorial plate carree, RA 0h at the centre growing to the left),
//    cropped to the sky that rises over Vila Real (dec >= DEC_MIN) and split into
//      mw_luma.pgm  8192 wide: luminance, sqrt-encoded over [0, LMAX] (8 bit)
//      mw_chroma.ppm 1024 wide: colour / luminance (x0.5, 8 bit), the band's dust browns and core gold
//    then turned into JPEG / PNG (PowerShell System.Drawing; see the comment at the bottom).
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { pathToFileURL } from 'node:url';

const [bscPath, exrPath, out] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
export const DEC_MIN = -56;

// ---- 1. stars
{
  const txt = gunzipSync(readFileSync(bscPath)).toString('latin1');
  const rows = [];
  for (const line of txt.split('\n')) {
    if (line.length < 114) continue;
    const s = (a, b) => line.slice(a - 1, b).trim();
    const vm = parseFloat(s(103, 107));
    if (!s(76, 77) || Number.isNaN(vm)) continue;   // novae / non-stellar entries have no position or magnitude
    const ra = ((+s(76, 77)) + (+s(78, 79)) / 60 + (+s(80, 83)) / 3600) * 15 * Math.PI / 180;
    const dec = (s(84, 84) === '-' ? -1 : 1) * ((+s(85, 86)) + (+s(87, 88)) / 60 + (+s(89, 90)) / 3600) * Math.PI / 180;
    const bvs = s(110, 114), bv = bvs ? parseFloat(bvs) : 0.6;
    if (dec < (DEC_MIN - 2) * Math.PI / 180) continue;   // never rises here
    rows.push([ra, dec, vm, Number.isNaN(bv) ? 0.6 : bv]);
  }
  rows.sort((a, b) => a[2] - b[2]);
  writeFileSync(`${out}/stars.bin`, Buffer.from(new Float32Array(rows.flat()).buffer));
  console.log(`stars: ${rows.length} (brightest ${rows[0][2]}, faintest ${rows[rows.length - 1][2]})`);
}

// ---- 2. Milky Way
{
  const three = await import(pathToFileURL('node_modules/three/build/three.module.js').href);
  const { EXRLoader } = await import(pathToFileURL('node_modules/three/examples/jsm/loaders/EXRLoader.js').href);
  const L = new EXRLoader(); L.setDataType(three.HalfFloatType);
  const buf = readFileSync(exrPath);
  const t = L.parse(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength));
  const { width: W, height: H, data } = t;
  const ch = data.length / (W * H);
  const half = three.DataUtils.fromHalfFloat;
  const rowsKeep = Math.round(H * (90 - DEC_MIN) / 180);
  console.log(`exr ${W}x${H} ${ch}ch -> ${W}x${rowsKeep}`);
  // luminance, and its distribution (for the encoding range)
  const lum = new Float32Array(W * rowsKeep);
  const rgb = new Float32Array(W * rowsKeep * 3);
  for (let y = 0; y < rowsKeep; y++) for (let x = 0; x < W; x++) {
    const i = (y * W + x) * ch, o = y * W + x;
    const r = half(data[i]), g = half(data[i + 1]), b = half(data[i + 2]);
    rgb[o * 3] = r; rgb[o * 3 + 1] = g; rgb[o * 3 + 2] = b;
    lum[o] = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  }
  const sorted = Float32Array.from(lum).sort();
  const pc = (q) => sorted[Math.min(sorted.length - 1, Math.floor(q * sorted.length))];
  const LMAX = pc(0.9995);
  console.log(`lum p1 ${pc(0.01).toExponential(2)} p50 ${pc(0.5).toExponential(2)} p99 ${pc(0.99).toExponential(2)} p99.95 ${LMAX.toExponential(2)} max ${sorted[sorted.length - 1].toExponential(2)}`);
  const pgm = Buffer.alloc(W * rowsKeep);
  for (let i = 0; i < lum.length; i++) pgm[i] = Math.round(255 * Math.sqrt(Math.min(1, Math.max(0, lum[i] / LMAX))));
  writeFileSync(`${out}/mw_luma.pgm`, Buffer.concat([Buffer.from(`P5\n${W} ${rowsKeep}\n255\n`), pgm]));
  // chroma at 1/8: block sums, colour over luminance
  const cw = W / 8, chh = Math.floor(rowsKeep / 8);
  const ppm = Buffer.alloc(cw * chh * 3);
  for (let y = 0; y < chh; y++) for (let x = 0; x < cw; x++) {
    let r = 0, g = 0, b = 0;
    for (let v = 0; v < 8; v++) for (let u = 0; u < 8; u++) { const o = ((y * 8 + v) * W + x * 8 + u) * 3; r += rgb[o]; g += rgb[o + 1]; b += rgb[o + 2]; }
    const l = Math.max(1e-9, 0.2126 * r + 0.7152 * g + 0.0722 * b);
    const k = (c) => Math.round(255 * Math.min(1, (c / l) * 0.5));
    ppm[(y * cw + x) * 3] = k(r); ppm[(y * cw + x) * 3 + 1] = k(g); ppm[(y * cw + x) * 3 + 2] = k(b);
  }
  writeFileSync(`${out}/mw_chroma.ppm`, Buffer.concat([Buffer.from(`P6\n${cw} ${chh}\n255\n`), ppm]));
  writeFileSync(`${out}/mw_meta.json`, JSON.stringify({ decMin: DEC_MIN, lmax: LMAX, width: W, height: rowsKeep }));
  console.log('LMAX', LMAX);
}
// PGM/PPM -> JPEG/PNG: System.Drawing (Bitmap from the raw bytes, Save as Jpeg q90 / Png); see
// the VILA repo history (Dec 2026) for the exact commands.
