// Bake real facade colours from cached Mapillary thumbnails into public/world/facades.json.
//   node tools/bake-mapillary-facades.mjs [--debug]
// For each image: cast 2D rays from the camera, take the first building wall hit (3-35 m),
// lift points on that wall to 1.8 m .. eave-0.5 m, project them with the OpenSfM camera model
// (perspective / fisheye / spherical), sample pixels, normalise exposure per image, and
// aggregate per building and per wall with robust Lab statistics.
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Z]:)/, '$1')), '..');
const MLY = path.join(ROOT, 'data/raw/mapillary');
const DEBUG = process.argv.includes('--debug');
const CAM_H = 2.2; // camera height above ground (car roof / helmet), metres

// ---------- world ----------
const world = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/world/world.json'), 'utf8'));
const heights = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/world/heights.json'), 'utf8'));
const dtmMeta = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/world/dtm.json'), 'utf8'));
const dtmBuf = fs.readFileSync(path.join(ROOT, 'public/world/dtm.bin'));
const dtm = new Float32Array(dtmBuf.buffer, dtmBuf.byteOffset, dtmBuf.length / 4);
function ground(x, z) { // local x east, z south
  const i = Math.round((x - dtmMeta.box.minx) / dtmMeta.step), j = Math.round((z - dtmMeta.box.minz) / dtmMeta.step);
  if (i < 0 || j < 0 || i >= dtmMeta.nx || j >= dtmMeta.nz) return dtmMeta.praca;
  const v = dtm[j * dtmMeta.nx + i];
  return Number.isFinite(v) && v > -5 ? v : dtmMeta.praca;
}
const toLocal = (lon, lat) => [(lon + 7.41563) * 88708.0, -(lat - 37.19463) * 110985.0];

// Edges in ENU (E = x, N = -z), indexed on a 20 m grid.
const edges = [];
const GRID = 20, grid = new Map();
for (const b of world.buildings) {
  const p = b.p, n = p.length / 2;
  const eave = heights[b.id] ? heights[b.id][0] : b.h || 6;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    const e = { b: b.id, i, ax: p[2 * i] / 10, ay: -p[2 * i + 1] / 10, bx: p[2 * j] / 10, by: -p[2 * j + 1] / 10, eave };
    const k = edges.push(e) - 1;
    const x0 = Math.floor(Math.min(e.ax, e.bx) / GRID), x1 = Math.floor(Math.max(e.ax, e.bx) / GRID);
    const y0 = Math.floor(Math.min(e.ay, e.by) / GRID), y1 = Math.floor(Math.max(e.ay, e.by) / GRID);
    for (let gx = x0; gx <= x1; gx++) for (let gy = y0; gy <= y1; gy++) {
      const key = gx + ',' + gy; if (!grid.has(key)) grid.set(key, []); grid.get(key).push(k);
    }
  }
}
function nearEdges(x, y, r) {
  const s = new Set();
  for (let gx = Math.floor((x - r) / GRID); gx <= Math.floor((x + r) / GRID); gx++)
    for (let gy = Math.floor((y - r) / GRID); gy <= Math.floor((y + r) / GRID); gy++)
      for (const k of grid.get(gx + ',' + gy) || []) s.add(k);
  return [...s];
}
// First wall hit of a 2D ray (ox,oy)+t(dx,dy), t in [3,35].
function castRay(ox, oy, dx, dy, cand) {
  let best = null;
  for (const k of cand) {
    const e = edges[k];
    const ex = e.bx - e.ax, ey = e.by - e.ay;
    const den = dx * ey - dy * ex; if (Math.abs(den) < 1e-9) continue;
    const t = ((e.ax - ox) * ey - (e.ay - oy) * ex) / den;
    const u = ((e.ax - ox) * dy - (e.ay - oy) * dx) / den;
    if (u < 0 || u > 1 || t < 0.5) continue;
    if (!best || t < best.t) best = { t, e, len: Math.hypot(ex, ey), ex, ey };
  }
  return best && best.t >= 3 && best.t <= 35 ? best : null;
}

// ---------- camera ----------
function rodrigues([rx, ry, rz]) {
  const th = Math.hypot(rx, ry, rz);
  if (th < 1e-12) return [1, 0, 0, 0, 1, 0, 0, 0, 1];
  const kx = rx / th, ky = ry / th, kz = rz / th, c = Math.cos(th), s = Math.sin(th), v = 1 - c;
  return [c + kx * kx * v, kx * ky * v - kz * s, kx * kz * v + ky * s,
    ky * kx * v + kz * s, c + ky * ky * v, ky * kz * v - kx * s,
    kz * kx * v - ky * s, kz * ky * v + kx * s, c + kz * kz * v];
}
// Returns pixel [u,v] in an image of size W x H, or null.
function project(cam, P, W, H) {
  const d = [P[0] - cam.C[0], P[1] - cam.C[1], P[2] - cam.C[2]], R = cam.R;
  const X = R[0] * d[0] + R[1] * d[1] + R[2] * d[2];
  const Y = R[3] * d[0] + R[4] * d[1] + R[5] * d[2];
  const Z = R[6] * d[0] + R[7] * d[1] + R[8] * d[2];
  const S = Math.max(W, H);
  let u, v;
  if (cam.type === 'spherical') {
    const lon = Math.atan2(X, Z), lat = Math.atan2(-Y, Math.hypot(X, Z));
    u = lon / (2 * Math.PI); v = -lat / (2 * Math.PI);
  } else {
    if (Z <= 0.1) return null;
    const [f, k1 = 0, k2 = 0] = cam.params || [0.8];
    const xn = X / Z, yn = Y / Z, r2 = xn * xn + yn * yn;
    if (cam.type === 'fisheye') {
      const r = Math.sqrt(r2), th = Math.atan(r);
      if (th > 1.25) return null;
      const s = r < 1e-9 ? 1 : (th * (1 + k1 * th * th + k2 * th ** 4)) / r;
      u = f * s * xn; v = f * s * yn;
    } else {
      if (r2 > 1.5) return null;
      const dd = 1 + k1 * r2 + k2 * r2 * r2;
      u = f * dd * xn; v = f * dd * yn;
    }
  }
  const px = u * S - 0.5 + W / 2, py = v * S - 0.5 + H / 2;
  if (px < 2 || py < 2 || px > W - 3 || py > H - 3) return null;
  return [px, py];
}

// ---------- colour ----------
const lin = (c) => { c /= 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
const gam = (c) => Math.round(255 * Math.min(1, Math.max(0, c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055)));
function rgb2lab(r, g, b) {
  const R = lin(r), G = lin(g), B = lin(b);
  const x = (0.4124 * R + 0.3576 * G + 0.1805 * B) / 0.95047, y = 0.2126 * R + 0.7152 * G + 0.0722 * B, z = (0.0193 * R + 0.1192 * G + 0.9505 * B) / 1.08883;
  const f = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  return [116 * f(y) - 16, 500 * (f(x) - f(y)), 200 * (f(y) - f(z))];
}
function lab2hex(L, a, b) {
  const fy = (L + 16) / 116, fx = fy + a / 500, fz = fy - b / 200;
  const inv = (t) => (t ** 3 > 0.008856 ? t ** 3 : (t - 16 / 116) / 7.787);
  const x = inv(fx) * 0.95047, y = inv(fy), z = inv(fz) * 1.08883;
  const R = 3.2406 * x - 1.5372 * y - 0.4986 * z, G = -0.9689 * x + 1.8758 * y + 0.0415 * z, B = 0.0557 * x - 0.204 * y + 1.057 * z;
  return '#' + [R, G, B].map((c) => gam(c).toString(16).padStart(2, '0')).join('');
}
const median = (a) => { const s = [...a].sort((x, y) => x - y); return s.length ? s[s.length >> 1] : 0; };
const pct = (a, q) => { const s = [...a].sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(q * s.length))]; };

// ---------- main ----------
const meta = JSON.parse(fs.readFileSync(path.join(MLY, 'meta.json'), 'utf8'));
const imgs = meta.filter((r) => r.computed_rotation && fs.existsSync(path.join(MLY, 'img', r.id + '.jpg')));
console.log('images with thumbnails:', imgs.length);

const perWall = new Map(); // "bid|i" -> [[L,a,b,imgId]]
const perTrim = new Map(); // bid -> [[L,a,b]]
const debugPick = new Set(DEBUG ? pickDebug() : []);
const debugOut = [];
function pickDebug() { // 2 of each type, in the old town
  const out = [];
  for (const t of ['spherical', 'perspective', 'fisheye']) {
    const c = imgs.filter((r) => { const [lon, lat] = r.computed_geometry.coordinates; return r.camera_type === t && lon > -7.418 && lon < -7.412 && lat > 37.19 && lat < 37.198 && r.captured_at > Date.parse('2023-01-01'); });
    out.push(...c.slice(5, 7).map((r) => r.id));
  }
  return out;
}

let used = 0;
for (let n = 0; n < imgs.length; n++) {
  const r = imgs[n];
  let raw;
  try { raw = await sharp(path.join(MLY, 'img', r.id + '.jpg')).removeAlpha().raw().toBuffer({ resolveWithObject: true }); } catch { continue; }
  const { data, info } = raw; const W = info.width, H = info.height;
  const [lx, lz] = toLocal(...r.computed_geometry.coordinates);
  const cam = { type: r.camera_type, params: r.camera_parameters, R: rodrigues(r.computed_rotation), C: [lx, -lz, ground(lx, lz) + CAM_H] };
  const cand = nearEdges(lx, -lz, 36);
  if (!cand.length) continue;
  const samples = []; // {key, bid, lab, rgb, trim, px}
  for (let a = 0; a < 360; a += 1.5) {
    const dx = Math.sin(a * Math.PI / 180), dy = Math.cos(a * Math.PI / 180);
    const hit = castRay(lx, -lz, dx, dy, cand); if (!hit) continue;
    // reject grazing views (ray almost parallel to the wall)
    const cosInc = Math.abs(dx * hit.ey - dy * hit.ex) / hit.len; if (cosInc < 0.35) continue;
    const hx = lx + dx * (hit.t - 0.05), hy = -lz + dy * (hit.t - 0.05);
    const g = ground(hx, -hy), top = Math.max(2.4, hit.e.eave - 0.5);
    const hs = []; for (let h = 1.8; h <= top; h += 0.6) hs.push([h, false]);
    hs.push([0.35, true], [0.6, true]); // plinth "barra" band
    for (const [h, trim] of hs) {
      const px = project(cam, [hx, hy, g + h], W, H); if (!px) continue;
      let R = 0, G = 0, B = 0;
      for (let oy = -1; oy <= 1; oy++) for (let ox = -1; ox <= 1; ox++) {
        const o = ((Math.round(px[1]) + oy) * W + Math.round(px[0]) + ox) * 3; R += data[o]; G += data[o + 1]; B += data[o + 2];
      }
      R /= 9; G /= 9; B /= 9;
      if (G > R * 1.08 && G > B * 1.08) continue;          // vegetation
      if (Math.max(R, G, B) < 25) continue;               // deep shadow / glass
      if (B > R + 25 && B > 170 && !trim) continue;        // sky leaking past the eave
      samples.push({ key: hit.e.b + '|' + hit.e.i, bid: hit.e.b, rgb: [R, G, B], trim, px });
    }
  }
  if (samples.length < 6) continue;
  // Exposure / white balance: the bright near-neutral wall samples of this image -> standard white.
  const wall = samples.filter((s) => !s.trim);
  const lum = wall.map((s) => s.rgb[0] + s.rgb[1] + s.rgb[2]);
  const thr = pct(lum, 0.8);
  const ref = wall.filter((s, i) => lum[i] >= thr);
  const refRGB = [0, 1, 2].map((c) => median(ref.map((s) => s.rgb[c])));
  const refLab = rgb2lab(...refRGB);
  let gains = [1, 1, 1];
  const exp = Math.min(1.6, Math.max(0.75, 232 / Math.max(1, Math.max(...refRGB))));
  if (Math.hypot(refLab[1], refLab[2]) < 14) { // reference is neutral-ish: correct cast (capped)
    const m = (refRGB[0] + refRGB[1] + refRGB[2]) / 3;
    gains = refRGB.map((c) => Math.min(1.12, Math.max(0.88, m / Math.max(1, c))));
  }
  for (const s of samples) {
    const c = s.rgb.map((v, i) => Math.min(255, v * gains[i] * exp));
    const lab = rgb2lab(...c);
    if (s.trim) { if (!perTrim.has(s.bid)) perTrim.set(s.bid, []); perTrim.get(s.bid).push(lab); continue; }
    if (!perWall.has(s.key)) perWall.set(s.key, []); perWall.get(s.key).push([...lab, r.id]);
  }
  used++;
  if (debugPick.has(r.id)) debugOut.push({ r, W, H, data: Buffer.from(data), samples });
  if (n % 500 === 0) console.log(`  ${n}/${imgs.length} images, ${used} used`);
}

// ---------- aggregate ----------
// Albedo-ish: lightness from the 70th percentile (prefers sunlit samples), chroma from samples above median L.
function robust(list) {
  const Ls = list.map((s) => s[0]); const mL = median(Ls);
  const lit = list.filter((s) => s[0] >= mL);
  return [pct(Ls, 0.7), median(lit.map((s) => s[1])), median(lit.map((s) => s[2]))];
}
const byB = new Map();
for (const [key, list] of perWall) {
  const bid = key.split('|')[0];
  if (!byB.has(bid)) byB.set(bid, { all: [], walls: {} });
  const o = byB.get(bid); o.all.push(...list);
  if (list.length >= 8) o.walls[key.split('|')[1]] = lab2hex(...robust(list));
}
const out = { _attribution: 'Facade colours derived from Mapillary street-level imagery (CC BY-SA 4.0), contributors of mapillary.com. Generated by tools/bake-mapillary-facades.mjs.' };
let nB = 0;
for (const [bid, o] of byB) {
  if (o.all.length < 6) continue;
  const c = robust(o.all);
  const nImg = new Set(o.all.map((s) => s[3])).size;
  const spread = median(o.all.map((s) => Math.hypot(s[1] - c[1], s[2] - c[2])));
  const conf = Math.min(1, Math.min(1, nImg / 5) * Math.min(1, o.all.length / 40) * Math.max(0.2, 1 - spread / 25));
  const e = { c: lab2hex(...c), n: o.all.length, conf: +conf.toFixed(2) };
  if (Object.keys(o.walls).length > 1) e.walls = o.walls;
  const t = perTrim.get(+bid) || perTrim.get(bid);
  if (t && t.length >= 10) { // keep a plinth colour only if it clearly differs from the wall
    const tc = robust(t);
    if (Math.hypot(tc[0] - c[0], tc[1] - c[1], tc[2] - c[2]) > 25 && Math.hypot(tc[1], tc[2]) > 12) e.trim = lab2hex(...tc);
  }
  out[bid] = e; nB++;
}
fs.writeFileSync(path.join(ROOT, 'public/world/facades.json'), JSON.stringify(out));

// coverage
const [pminx, pminz, pmaxx, pmaxz] = world.play;
const inPlay = world.buildings.filter((b) => { const x = b.p[0] / 10, z = b.p[1] / 10; return x > pminx && x < pmaxx && z > pminz && z < pmaxz; });
const cov = inPlay.filter((b) => out[b.id]).length;
const hi = inPlay.filter((b) => out[b.id] && out[b.id].conf >= 0.5).length;
console.log(`images used ${used}; buildings coloured ${nB}; play area ${cov}/${inPlay.length} (${(100 * cov / inPlay.length).toFixed(1)}%), conf>=0.5: ${hi}; with trim: ${Object.values(out).filter((e) => e.trim).length}`);

// ---------- debug images ----------
const PT = path.join(ROOT, 'data/playtest'); fs.mkdirSync(PT, { recursive: true });
{ // top-down map of the old town, 1 px = 0.5 m
  const x0 = -560, z0 = -700, Wm = 1100, Hm = 1400, sc = 2, MW = Wm * sc, MH = Hm * sc;
  const svg = [`<svg xmlns="http://www.w3.org/2000/svg" width="${MW}" height="${MH}"><rect width="100%" height="100%" fill="#333"/>`];
  for (const b of world.buildings) {
    const pts = []; for (let i = 0; i < b.p.length; i += 2) pts.push(`${((b.p[i] / 10 - x0) * sc).toFixed(1)},${((b.p[i + 1] / 10 - z0) * sc).toFixed(1)}`);
    const e = out[b.id];
    svg.push(`<polygon points="${pts.join(' ')}" fill="${e ? e.c : '#555'}" stroke="${e && e.trim ? e.trim : '#222'}" stroke-width="${e && e.trim ? 3 : 0.5}"/>`);
  }
  svg.push('</svg>');
  await sharp(Buffer.from(svg.join(''))).png().toFile(path.join(PT, 'mly_facades_map.png'));
}
if (debugOut.length) { // photos with sampled points (dot colour = building's baked colour)
  const tiles = [];
  for (const d of debugOut.slice(0, 6)) {
    const dots = d.samples.map((s) => `<circle cx="${s.px[0]}" cy="${s.px[1]}" r="3" fill="${out[s.bid] ? out[s.bid].c : '#f0f'}" stroke="${s.trim ? '#f00' : '#000'}" stroke-width="1.5"/>`).join('');
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${d.W}" height="${d.H}">${dots}<text x="8" y="22" font-size="18" fill="#ff0" stroke="#000">${d.r.camera_type} ${d.r.id}</text></svg>`;
    const buf = await sharp(d.data, { raw: { width: d.W, height: d.H, channels: 3 } }).composite([{ input: Buffer.from(svg) }]).png().toBuffer();
    tiles.push(await sharp(buf).resize(1024, 512, { fit: 'contain', background: '#000' }).png().toBuffer()); continue;
    tiles.push(buf);
  }
  const cols = 2, rows = Math.ceil(tiles.length / cols);
  await sharp({ create: { width: 1024 * cols, height: 512 * rows, channels: 3, background: '#000' } })
    .composite(tiles.map((t, i) => ({ input: t, left: (i % cols) * 1024, top: Math.floor(i / cols) * 512 }))).png().toFile(path.join(PT, 'mly_samples.png'));
}
console.log('wrote public/world/facades.json, data/playtest/mly_facades_map.png' + (debugOut.length ? ', mly_samples.png' : ''));
