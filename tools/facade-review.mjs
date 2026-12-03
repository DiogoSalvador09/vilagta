// Facade review sheets: for each real building, find the best cached Mapillary photos of its
// street-facing walls and write a sheet of rectified crops with the projected wall outlined, so a
// human (or Claude) can read the real facade layout (doors, windows, balconies, storeys).
//   node tools/facade-review.mjs [--area=riverfront|all] [--ids=1,2,3] [--limit=N] [--out=name]
// Outputs (data/ is gitignored):
//   data/review/<area>/<buildingId>.jpg   one sheet per building (rows = walls, 2-3 photos each)
//   data/review/<area>/index.json         [{id, wall, len, height, ridge, levels, photos, sheet, walls}]
//   data/review/<area>/index.html         contact page with every sheet
// Camera maths (toLocal, ground, edge grid, ray cast, OpenSfM projection) copied from
// tools/bake-mapillary-facades.mjs (that file runs its bake at import, so it is not imported).
// Every photo is resampled into a virtual LEVEL pinhole camera aimed at the wall: fisheye and
// spherical (equirect) photos come out rectified, and verticals stay vertical.
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Z]:)/, '$1')), '..');
const MLY = path.join(ROOT, 'data/raw/mapillary');
const CAM_H = 2.2; // camera height above ground, metres (same as the bake)
const arg = (k, d) => { const a = process.argv.find((s) => s.startsWith('--' + k + '=')); return a ? a.slice(k.length + 3) : d; };
const IDS = arg('ids', '') ? arg('ids', '').split(',').map((s) => s.trim()).filter(Boolean) : null;
const AREA = arg('area', IDS ? 'ids' : 'riverfront');
const LIMIT = +arg('limit', 0) || Infinity;
const OUTNAME = arg('out', AREA);
const OUT = path.join(ROOT, 'data/review', OUTNAME);
const MIN_WALL = 4, PHOTOS_PER_WALL = 3, MAX_WALLS = 3, MAX_ROWS = 5, PANEL = 22, SHEET_W = 1600, ROW_H = 520;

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
const groundENU = (x, y) => ground(x, -y);
const toLocal = (lon, lat) => [(lon + 7.41563) * 88708.0, -(lat - 37.19463) * 110985.0];

// Buildings in ENU (E = x, N = -z).
const B = new Map();
for (const b of world.buildings) {
  const n = b.p.length / 2, pts = [];
  for (let i = 0; i < n; i++) pts.push([b.p[2 * i] / 10, -b.p[2 * i + 1] / 10]);
  let a = 0, cx = 0, cy = 0;
  for (let i = 0; i < n; i++) { const [x0, y0] = pts[i], [x1, y1] = pts[(i + 1) % n]; a += x0 * y1 - x1 * y0; cx += x0; cy += y0; }
  B.set(String(b.id), { b, pts, area: Math.abs(a) / 2, cx: cx / n, cy: cy / n });
}
function inRing(pts, x, y) {
  let c = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i], [xj, yj] = pts[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c;
  }
  return c;
}

// Edges indexed on a 20 m grid (as in the bake).
const edges = [];
const GRID = 20, grid = new Map();
for (const [bid, o] of B) {
  const n = o.pts.length;
  for (let i = 0; i < n; i++) {
    const [ax, ay] = o.pts[i], [bx, by] = o.pts[(i + 1) % n];
    const e = { b: bid, i, ax, ay, bx, by, small: o.area < 40 };
    const k = edges.push(e) - 1;
    const x0 = Math.floor(Math.min(ax, bx) / GRID), x1 = Math.floor(Math.max(ax, bx) / GRID);
    const y0 = Math.floor(Math.min(ay, by) / GRID), y1 = Math.floor(Math.max(ay, by) / GRID);
    for (let gx = x0; gx <= x1; gx++) for (let gy = y0; gy <= y1; gy++) {
      const key = gx + ',' + gy; if (!grid.has(key)) grid.set(key, []); grid.get(key).push(k);
    }
  }
}
// Edges near the segment (x0,y0)->(x1,y1): walk the grid cells of its bounding box.
function edgesAlong(x0, y0, x1, y1) {
  const s = new Set();
  for (let gx = Math.floor(Math.min(x0, x1) / GRID); gx <= Math.floor(Math.max(x0, x1) / GRID); gx++)
    for (let gy = Math.floor(Math.min(y0, y1) / GRID); gy <= Math.floor(Math.max(y0, y1) / GRID); gy++)
      for (const k of grid.get(gx + ',' + gy) || []) s.add(k);
  return s;
}
// First wall hit of the 2D ray (ox,oy)+t(dx,dy), t in [tmin,tmax]; dx,dy unit. Same maths as the bake's castRay.
function firstHit(ox, oy, dx, dy, tmin, tmax, skip) {
  let best = null;
  for (const k of edgesAlong(ox, oy, ox + dx * tmax, oy + dy * tmax)) {
    const e = edges[k]; if (skip && skip(e)) continue;
    const ex = e.bx - e.ax, ey = e.by - e.ay;
    const den = dx * ey - dy * ex; if (Math.abs(den) < 1e-9) continue;
    const t = ((e.ax - ox) * ey - (e.ay - oy) * ex) / den;
    const u = ((e.ax - ox) * dy - (e.ay - oy) * dx) / den;
    if (u < 0 || u > 1 || t < tmin || t > tmax) continue;
    if (!best || t < best.t) best = { t, e };
  }
  return best;
}

// ---------- camera (OpenSfM, from the bake) ----------
function rodrigues([rx, ry, rz]) {
  const th = Math.hypot(rx, ry, rz);
  if (th < 1e-12) return [1, 0, 0, 0, 1, 0, 0, 0, 1];
  const kx = rx / th, ky = ry / th, kz = rz / th, c = Math.cos(th), s = Math.sin(th), v = 1 - c;
  return [c + kx * kx * v, kx * ky * v - kz * s, kx * kz * v + ky * s,
    ky * kx * v + kz * s, c + ky * ky * v, ky * kz * v - kx * s,
    kz * kx * v - ky * s, kz * ky * v + kx * s, c + kz * kz * v];
}
// Direction d (world ENU, from the camera centre) -> pixel [u,v] in a W x H image, unbounded; null if outside the model.
function projectDir(cam, d0, d1, d2, W, H) {
  const R = cam.R;
  const X = R[0] * d0 + R[1] * d1 + R[2] * d2;
  const Y = R[3] * d0 + R[4] * d1 + R[5] * d2;
  const Z = R[6] * d0 + R[7] * d1 + R[8] * d2;
  const S = Math.max(W, H);
  let u, v;
  if (cam.type === 'spherical') {
    const lon = Math.atan2(X, Z), lat = Math.atan2(-Y, Math.hypot(X, Z));
    u = lon / (2 * Math.PI); v = -lat / (2 * Math.PI);
  } else {
    if (Z <= 0.1 * Math.hypot(X, Y, Z) * 0.1) return null;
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
  return [u * S - 0.5 + W / 2, v * S - 0.5 + H / 2];
}
// The bake's project(): world point -> pixel, null when off-image.
function project(cam, P, W, H) {
  const px = projectDir(cam, P[0] - cam.C[0], P[1] - cam.C[1], P[2] - cam.C[2], W, H);
  if (!px || px[0] < 2 || px[1] < 2 || px[0] > W - 3 || px[1] > H - 3) return null;
  return px;
}

// ---------- target buildings + walls ----------
const [pminx, pminz, pmaxx, pmaxz] = world.play;
const inPlay = (o) => o.cx > pminx && o.cx < pmaxx && -o.cy > pminz && -o.cy < pmaxz;
// The Guadiana: the big water polygons (bbox > 300 m), in ENU, with holes.
const rivers = world.areas.filter((a) => a.k === 'water').map((a) => {
  const ring = (p) => { const r = []; for (let i = 0; i < p.length; i += 2) r.push([p[i] / 10, -p[i + 1] / 10]); return r; };
  const outer = ring(a.p), xs = outer.map((p) => p[0]), ys = outer.map((p) => p[1]);
  return { outer, holes: (a.h || []).map(ring), span: Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)) };
}).filter((w) => w.span > 300);
const inRiver = (x, y) => rivers.some((w) => inRing(w.outer, x, y) && !w.holes.some((h) => inRing(h, x, y)));

// A wall = a run of consecutive, nearly collinear footprint edges (OSM often splits one facade into
// short pieces). `i` = the index of its first edge (as in facades.json `walls`), `edges` = all of them.
function wallGeom(o, i, k = 1) {
  const n = o.pts.length, [ax, ay] = o.pts[i], [bx, by] = o.pts[(i + k) % n];
  const len = Math.hypot(bx - ax, by - ay);
  let nx = (by - ay) / len, ny = -(bx - ax) / len; // right-hand normal; flip if it points inside
  const mx = (ax + bx) / 2, my = (ay + by) / 2;
  if (inRing(o.pts, mx + nx * 0.3, my + ny * 0.3)) { nx = -nx; ny = -ny; }
  const edges = []; for (let j = 0; j < k; j++) edges.push((i + j) % n);
  return { i, edges, ax, ay, bx, by, len, nx, ny, mx, my };
}
// Long walls are reviewed in panels of <= ~16 m so a photo can show each part whole.
function panels(w) {
  if (w.len <= PANEL) return [w];
  const N = Math.ceil(w.len / 16), out = [];
  for (let k = 0; k < N; k++) {
    const u0 = k / N, u1 = (k + 1) / N;
    const ax = w.ax + (w.bx - w.ax) * u0, ay = w.ay + (w.by - w.ay) * u0, bx = w.ax + (w.bx - w.ax) * u1, by = w.ay + (w.by - w.ay) * u1;
    out.push({ ...w, ax, ay, bx, by, len: w.len / N, mx: (ax + bx) / 2, my: (ay + by) / 2, part: (k + 1) + '/' + N, from: w.len * u0, full: w.len });
  }
  return out;
}
function wallsOf(o) {
  const n = o.pts.length, dir = (j) => { const [ax, ay] = o.pts[j], [bx, by] = o.pts[(j + 1) % n]; return Math.atan2(by - ay, bx - ax); };
  const same = (a, b) => Math.abs(((a - b + 3 * Math.PI) % (2 * Math.PI)) - Math.PI) < 0.2; // < ~11 deg
  // start at a corner (an edge whose direction differs from the previous one)
  let s = 0; while (s < n && same(dir(s), dir((s - 1 + n) % n))) s++;
  if (s === n) s = 0;
  const out = [];
  for (let c = 0; c < n;) {
    const i = (s + c) % n; let k = 1;
    while (c + k < n && same(dir((i + k) % n), dir(i))) k++;
    out.push(wallGeom(o, i, k)); c += k;
  }
  return out;
}
// Street-facing: nothing (other than a kiosk) within 6 m straight out from the wall's middle third.
function streetFacing(o, w) {
  for (const u of [0.3, 0.5, 0.7]) {
    const x = w.ax + (w.bx - w.ax) * u + w.nx * 0.05, y = w.ay + (w.by - w.ay) * u + w.ny * 0.05;
    if (firstHit(x, y, w.nx, w.ny, 0.01, 6, (e) => e.small)) return false;
  }
  return true;
}
// River-facing: a ray straight out of the wall (at 20/50/80 % of its length) reaches the river without
// crossing another building. Kiosks (< 40 m2) and low quay pavilions (eave < 8 m, > 20 m away, across
// the avenue) do not count as blockers: the building behind them still fronts the river.
const avenue = world.roads.filter((r) => world.names[r.n] === 'Avenida da República').map((r) => {
  const pts = []; for (let i = 0; i < r.p.length; i += 2) pts.push([r.p[i] / 10, -r.p[i + 1] / 10]); return pts;
});
function segX(ax, ay, bx, by, cx, cy, dx, dy) {
  const d = (bx - ax) * (dy - cy) - (by - ay) * (dx - cx); if (Math.abs(d) < 1e-9) return false;
  const t = ((cx - ax) * (dy - cy) - (cy - ay) * (dx - cx)) / d, u = ((cx - ax) * (by - ay) - (cy - ay) * (bx - ax)) / d;
  return t >= 0 && t <= 1 && u >= 0 && u <= 1;
}
const crossesAvenue = (ax, ay, bx, by) => avenue.some((pl) => pl.some((p, k) => k > 0 && segX(ax, ay, bx, by, pl[k - 1][0], pl[k - 1][1], p[0], p[1])));
const eaveOf = (bid) => (heights[bid] ? heights[bid][0] : B.get(bid).b.h || 6);
function riverFacing(o, w, bid) {
  if (w.nx < 0.2) return false; // the river is east of town
  for (const u of [0.2, 0.5, 0.8]) {
    const ox = w.ax + (w.bx - w.ax) * u, oy = w.ay + (w.by - w.ay) * u;
    let reach = 260, t0 = 0.05;
    for (;;) {
      const hit = firstHit(ox, oy, w.nx, w.ny, t0, 260, (e) => e.small || e.b === bid);
      if (!hit) break;
      // low pavilion on the quay side of Av. da República: look past it
      if (eaveOf(hit.e.b) < 8 && crossesAvenue(ox, oy, ox + w.nx * hit.t, oy + w.ny * hit.t)) { t0 = hit.t + 0.05; continue; }
      reach = hit.t; break;
    }
    for (let t = 2; t < reach; t += 2) if (inRiver(ox + w.nx * t, oy + w.ny * t)) return true;
  }
  return false;
}

const targets = []; // {bid, o, walls:[wallGeom], primary}
for (const [bid, o] of B) {
  if (IDS && !IDS.includes(bid)) continue;
  if (!IDS && !inPlay(o)) continue;
  if (!IDS && o.area < 40) continue;
  if (AREA === 'riverfront' && !IDS && (o.cx < 0 || o.cx > 700)) continue;
  const all = wallsOf(o).filter((w) => w.len >= MIN_WALL);
  const street = all.filter((w) => streetFacing(o, w));
  let primary;
  if (AREA === 'riverfront' && !IDS) {
    // main wall = the river-facing wall that faces most east, weighted by length
    const river = street.filter((w) => riverFacing(o, w, bid)).sort((a, b) => b.len * (0.5 + b.nx) - a.len * (0.5 + a.nx));
    if (!river.length || river[0].len < 5) continue;
    primary = river[0];
  } else {
    if (!street.length) continue;
    primary = [...street].sort((a, b) => b.len - a.len)[0];
  }
  const others = street.filter((w) => w !== primary && w.len >= 6).sort((a, b) => b.len - a.len);
  targets.push({ bid, o, walls: [primary, ...others].slice(0, MAX_WALLS) });
}
targets.sort((a, b) => b.o.cy - a.o.cy); // north to south along the river front
const todo = targets.slice(0, LIMIT);
console.log(`area ${AREA}: ${targets.length} target buildings, processing ${todo.length}`);

// ---------- photos ----------
const meta = JSON.parse(fs.readFileSync(path.join(MLY, 'meta.json'), 'utf8'));
const imgs = [];
const igrid = new Map(), IG = 20, seqStats = new Map();
function insideBuilding(x, y) {
  for (const k of edgesAlong(x, y, x, y)) {
    const e = edges[k], o = B.get(e.b);
    if (!o.small && o.area >= 40 && inRing(o.pts, x, y)) return true;
  }
  return false;
}
for (const r of meta) {
  if (!r.computed_rotation || !r.computed_geometry) continue;
  const file = path.join(MLY, 'img', r.id + '.jpg');
  if (!fs.existsSync(file)) continue;
  const [lx, lz] = toLocal(...r.computed_geometry.coordinates);
  const cam = { r, file, type: r.camera_type, params: r.camera_parameters, R: rodrigues(r.computed_rotation), C: [lx, -lz, ground(lx, lz) + CAM_H] };
  // thumbnail size: 1024 px on the long side (2048 for spherical); exact size is read on load
  const S = r.camera_type === 'spherical' ? 2048 : 1024, k = S / Math.max(r.width || S, r.height || S);
  cam.W = Math.round((r.width || S) * k); cam.H = Math.round((r.height || S * 0.75) * k);
  if (cam.type === 'spherical') { cam.W = 2048; cam.H = 1024; }
  cam.inside = insideBuilding(cam.C[0], cam.C[1]);
  const sq = seqStats.get(r.sequence) || { n: 0, inside: 0 }; sq.n++; if (cam.inside) sq.inside++; seqStats.set(r.sequence, sq);
  imgs.push(cam);
}
// A camera inside a footprint = a bad SfM position. Drop it, and trust its whole sequence less
// (sequences with many such images are often shifted or rotated).
for (const cam of imgs) {
  if (cam.inside) continue;
  const sq = seqStats.get(cam.r.sequence); cam.seqW = Math.max(0.2, 1 - 4 * sq.inside / sq.n);
  const key = Math.floor(cam.C[0] / IG) + ',' + Math.floor(cam.C[1] / IG);
  if (!igrid.has(key)) igrid.set(key, []); igrid.get(key).push(cam);
}
console.log('photos with thumbnails + pose:', imgs.length, 'inside a building (dropped):', imgs.filter((c) => c.inside).length);
function camsNear(x, y, r) {
  const out = [];
  for (let gx = Math.floor((x - r) / IG); gx <= Math.floor((x + r) / IG); gx++)
    for (let gy = Math.floor((y - r) / IG); gy <= Math.floor((y + r) / IG); gy++)
      for (const c of igrid.get(gx + ',' + gy) || []) out.push(c);
  return out;
}

// Wall quad in 3D: ground at each end (just outside the wall), up to eave and eave + 2 m.
function wallQuad(bid, o, w) {
  const h = heights[bid], eave = h ? h[0] : o.b.h || (o.b.lv ? o.b.lv * 3 + 1 : 6);
  const ga = groundENU(w.ax + w.nx * 1.5, w.ay + w.ny * 1.5), gb = groundENU(w.bx + w.nx * 1.5, w.by + w.ny * 1.5);
  return { eave, ridge: h ? h[1] : null, ga, gb,
    A0: [w.ax, w.ay, ga], B0: [w.bx, w.by, gb], A1: [w.ax, w.ay, ga + eave], B1: [w.bx, w.by, gb + eave],
    A2: [w.ax, w.ay, ga + eave + 2], B2: [w.bx, w.by, gb + eave + 2] };
}
const lerp3 = (P, Q, t) => [P[0] + (Q[0] - P[0]) * t, P[1] + (Q[1] - P[1]) * t, P[2] + (Q[2] - P[2]) * t];
function perimeter(q, n = 8) { // points around the quad ground -> eave + 2
  const out = [];
  for (const [P, Q] of [[q.A0, q.B0], [q.B0, q.B2], [q.B2, q.A2], [q.A2, q.A0]]) for (let k = 0; k < n; k++) out.push(lerp3(P, Q, k / n));
  return out;
}

const Y2022 = Date.parse('2022-01-01');
function scorePhoto(cam, bid, w, q) {
  const vx = cam.C[0] - w.mx, vy = cam.C[1] - w.my, d = Math.hypot(vx, vy);
  if (d < 4 || d > 30) return null;
  const cosA = (vx * w.nx + vy * w.ny) / d;
  if (cosA < 0.5) return null; // > 60 deg off the wall normal (or behind it)
  const mid = lerp3(lerp3(q.A0, q.B0, 0.5), lerp3(q.A1, q.B1, 0.5), 0.5);
  if (!project(cam, mid, cam.W, cam.H)) return null; // wall centre must be in the photo
  // occlusion: 2D rays from the camera to 7 points along the wall
  let vis = 0;
  for (let k = 0; k < 7; k++) {
    const u = 0.05 + 0.9 * k / 6, px = w.ax + (w.bx - w.ax) * u, py = w.ay + (w.by - w.ay) * u;
    const dx = px - cam.C[0], dy = py - cam.C[1], L = Math.hypot(dx, dy);
    const hit = firstHit(cam.C[0], cam.C[1], dx / L, dy / L, 0.3, L + 0.2, (e) => e.small);
    if (!hit || hit.t >= L - 0.3 || (hit.e.b === bid && w.edges.includes(hit.e.i))) vis++;
  }
  vis /= 7;
  if (vis < 0.45) return null;
  const per = perimeter(q, 6);
  const fit = per.filter((P) => project(cam, P, cam.W, cam.H)).length / per.length;
  if (fit < 0.3) return null;
  const dS = d < 8 ? 0.6 + 0.4 * (d - 4) / 4 : d > 18 ? Math.max(0.35, 1 - (d - 18) / 20) : 1;
  const typeW = cam.type === 'fisheye' ? 0.7 : 1;
  const date = cam.r.captured_at || 0;
  const yearW = date >= Y2022 ? 1 + Math.min(0.15, (date - Y2022) / (3.15e10 * 20)) : 0.7;
  // horizontal angle the wall spans from the camera: > 100 deg = too close / too long to read
  const span = Math.abs(Math.atan2((w.ax - cam.C[0]) * (w.by - cam.C[1]) - (w.ay - cam.C[1]) * (w.bx - cam.C[0]), (w.ax - cam.C[0]) * (w.bx - cam.C[0]) + (w.ay - cam.C[1]) * (w.by - cam.C[1]))) * 180 / Math.PI;
  if (span > 120) return null;
  const spanW = span > 100 ? 0.5 : span > 80 ? 0.8 : 1;
  const score = Math.pow(cosA, 0.7) * vis * Math.pow(0.15 + 0.85 * fit, 1.5) * dS * typeW * yearW * spanW * cam.seqW;
  return { cam, score, d, ang: Math.acos(Math.min(1, cosA)) * 180 / Math.PI, fit, vis, span };
}
// Look at the pixels where the wall should be: blue sky or foliage there means a wrong pose or a
// tree in front. Sampled on a grid over the wall from 1 m to the eave.
async function contentCheck(c, q) {
  const img = await loadRaw(c.cam);
  let n = 0, sky = 0, veg = 0, flat = 0; const lums = [];
  for (let a = 0; a < 9; a++) for (let b = 0; b < 6; b++) {
    const u = 0.08 + 0.84 * a / 8, P0 = lerp3(q.A0, q.B0, u), P1 = lerp3(q.A1, q.B1, u);
    const h = (1 + (Math.max(1.5, q.eave - 0.4) - 1) * b / 5) / Math.max(0.1, q.eave);
    const px = project(c.cam, lerp3(P0, P1, Math.min(1, h)), img.W, img.H); if (!px) continue;
    const o = (Math.round(px[1]) * img.W + Math.round(px[0])) * 3, R = img.data[o], G = img.data[o + 1], Bc = img.data[o + 2];
    n++; lums.push((R + G + Bc) / 3);
    const at = (dx, dy) => { const xx = Math.min(img.W - 1, Math.max(0, Math.round(px[0]) + dx)), yy = Math.min(img.H - 1, Math.max(0, Math.round(px[1]) + dy)), k = (yy * img.W + xx) * 3; return img.data[k] + img.data[k + 1] + img.data[k + 2]; };
    const grad = (Math.abs(at(3, 0) - at(-3, 0)) + Math.abs(at(0, 3) - at(0, -3))) / 3;
    if ((R + G + Bc) / 3 > 140 && Math.max(R, G, Bc) - Math.min(R, G, Bc) < 30 && grad < 6) flat++;
    if (Bc > R + 22 && Bc >= G - 4 && R + G + Bc > 330) sky++;
    else if (G > R * 1.1 && G > Bc * 1.05) veg++;
  }
  c.sky = n ? sky / n : 1; c.veg = n ? veg / n : 0; c.flat = n ? flat / n : 1;
  const mean = lums.reduce((a, b) => a + b, 0) / Math.max(1, n); c.std = Math.sqrt(lums.reduce((a, b) => a + (b - mean) ** 2, 0) / Math.max(1, n));
  if (process.env.FR_DEBUG) console.log('  cc', c.cam.r.id, c.cam.type, 'sky', c.sky.toFixed(2), 'veg', c.veg.toFixed(2), 'flat', c.flat.toFixed(2), 'std', c.std.toFixed(1), 'score', c.score.toFixed(3));
  // a real facade has windows/doors/shadows: a near-uniform patch (std < 10) is sky, ground or a wrong pose
  c.score *= Math.pow(1 - c.sky, 2) * (1 - 0.6 * c.veg) * (1 - 0.5 * c.flat) * Math.min(1, c.std / 25);
}
async function pickPhotos(bid, o, w, q) {
  let cands = [];
  for (const cam of camsNear(w.mx, w.my, 31)) { if (cam.seqW < 0.4) continue; const s = scorePhoto(cam, bid, w, q); if (s) cands.push(s); }
  cands.sort((a, b) => b.score - a.score);
  const total = cands.length;
  cands = cands.slice(0, 14);
  for (const c of cands) await contentCheck(c, q);
  cands = cands.filter((c) => c.sky < 0.5 && c.std >= 10).sort((a, b) => b.score - a.score);
  const picked = [];
  for (const c of cands) {
    if (picked.length >= PHOTOS_PER_WALL) break;
    if (picked.some((p) => Math.hypot(p.cam.C[0] - c.cam.C[0], p.cam.C[1] - c.cam.C[1]) < 3)) continue;
    if (picked.some((p) => p.cam.r.sequence === c.cam.r.sequence && Math.hypot(p.cam.C[0] - c.cam.C[0], p.cam.C[1] - c.cam.C[1]) < 8)) continue;
    picked.push(c);
  }
  return { picked, n: total };
}

// ---------- rendering ----------
const rawCache = new Map();
async function loadRaw(cam) {
  if (rawCache.has(cam.r.id)) return rawCache.get(cam.r.id);
  const { data, info } = await sharp(cam.file).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const v = { data, W: info.width, H: info.height };
  if (rawCache.size > 40) rawCache.delete(rawCache.keys().next().value);
  rawCache.set(cam.r.id, v);
  return v;
}
const TAN_MAX = 2.2;
// Render the wall in a virtual level pinhole camera at the photo's centre, aimed at the wall.
async function renderCrop(pick, q) {
  const cam = pick.cam, img = await loadRaw(cam), C = cam.C;
  const mid = lerp3(lerp3(q.A0, q.B0, 0.5), lerp3(q.A2, q.B2, 0.5), 0.5);
  let fx = mid[0] - C[0], fy = mid[1] - C[1]; const fl = Math.hypot(fx, fy); fx /= fl; fy /= fl;
  const F = [fx, fy, 0], Rt = [fy, -fx, 0], Dn = [0, 0, -1]; // forward, right, down (ENU)
  const toTan = (P) => { const d = [P[0] - C[0], P[1] - C[1], P[2] - C[2]]; const z = d[0] * F[0] + d[1] * F[1]; return z < 0.2 ? null : [(d[0] * Rt[0] + d[1] * Rt[1]) / z, -d[2] / z]; };
  const corners = [q.A0, q.B0, q.A2, q.B2].map(toTan).filter(Boolean);
  let x0 = Math.min(...corners.map((c) => c[0])), x1 = Math.max(...corners.map((c) => c[0]));
  let y0 = Math.min(...corners.map((c) => c[1])), y1 = Math.max(...corners.map((c) => c[1]));
  let mx = (x1 - x0) * 0.15 + 0.05; const my = (y1 - y0) * 0.08 + 0.05;
  // keep some neighbours in view: at least 0.75 wide per 1 high
  const need = 0.75 * (y1 - y0 + 2 * my) - (x1 - x0); if (need > 2 * mx) mx = need / 2;
  x0 = Math.max(-TAN_MAX, x0 - mx); x1 = Math.min(TAN_MAX, x1 + mx); y0 = Math.max(-TAN_MAX, y0 - my); y1 = Math.min(TAN_MAX, y1 + my);
  let H = ROW_H, W = Math.round(H * (x1 - x0) / (y1 - y0));
  if (W > 900) { W = 900; H = Math.round(W * (y1 - y0) / (x1 - x0)); }
  if (W < 380) W = 380;
  const out = Buffer.alloc(W * H * 3);
  const { data, W: SW, H: SH } = img;
  for (let py = 0; py < H; py++) {
    const ty = y0 + (py + 0.5) / H * (y1 - y0);
    for (let px = 0; px < W; px++) {
      const tx = x0 + (px + 0.5) / W * (x1 - x0);
      const d0 = F[0] + tx * Rt[0], d1 = F[1] + tx * Rt[1], d2 = -ty;
      const s = projectDir(cam, d0, d1, d2, SW, SH);
      const o = (py * W + px) * 3;
      if (!s) { out[o] = out[o + 1] = out[o + 2] = 40; continue; }
      let sx = s[0], sy = s[1];
      if (cam.type === 'spherical') { sx = ((sx % SW) + SW) % SW; }
      if ((cam.type !== 'spherical' && (sx < 0 || sx > SW - 1)) || sy < 0 || sy > SH - 1) { out[o] = out[o + 1] = out[o + 2] = 40; continue; }
      const ix = Math.min(SW - 1, Math.floor(sx)), iy = Math.floor(sy), ax = sx - ix, ay = sy - iy;
      const ix1 = cam.type === 'spherical' ? (ix + 1) % SW : Math.min(SW - 1, ix + 1), iy1 = Math.min(SH - 1, iy + 1);
      const i00 = (iy * SW + ix) * 3, i10 = (iy * SW + ix1) * 3, i01 = (iy1 * SW + ix) * 3, i11 = (iy1 * SW + ix1) * 3;
      for (let c = 0; c < 3; c++) out[o + c] = (data[i00 + c] * (1 - ax) + data[i10 + c] * ax) * (1 - ay) + (data[i01 + c] * (1 - ax) + data[i11 + c] * ax) * ay;
    }
  }
  const toPx = (P) => { const t = toTan(P); return t ? [((t[0] - x0) / (x1 - x0) * W).toFixed(1), ((t[1] - y0) / (y1 - y0) * H).toFixed(1)] : null; };
  const pl = (arr) => arr.map(toPx).filter(Boolean).map((p) => p.join(',')).join(' ');
  const date = cam.r.captured_at ? new Date(cam.r.captured_at).toISOString().slice(0, 10) : '?';
  const label = `${date} · ${cam.type} · ${pick.d.toFixed(0)} m · ${pick.ang.toFixed(0)}° · ${cam.r.id}`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">
<polygon points="${pl([q.A0, q.B0, q.B1, q.A1])}" fill="none" stroke="#ff2bd6" stroke-width="2" stroke-linejoin="round"/>
<polyline points="${pl([q.A1, q.A2, q.B2, q.B1])}" fill="none" stroke="#ff2bd6" stroke-width="1" stroke-dasharray="5 4"/>
<rect x="0" y="${H - 22}" width="${W}" height="22" fill="#000" fill-opacity="0.65"/>
<text x="6" y="${H - 6}" font-family="Segoe UI, Arial, sans-serif" font-size="13" fill="#fff">${label}</text></svg>`;
  return { buf: await sharp(out, { raw: { width: W, height: H, channels: 3 } }).composite([{ input: Buffer.from(svg) }]).png().toBuffer(), W, H };
}

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
async function buildSheet(t, rows, file) {
  const CAP = 34, SUB = 22, GAP = 6;
  const laid = []; let y = CAP;
  for (const row of rows) {
    const sumW = row.crops.reduce((s, c) => s + c.W, 0) + GAP * (row.crops.length - 1);
    const k = Math.min(1, SHEET_W / sumW);
    const items = [];
    let x = 0, rh = 0;
    for (const c of row.crops) {
      const w = Math.round(c.W * k), h = Math.round(c.H * k);
      items.push({ input: await sharp(c.buf).resize(w, h).png().toBuffer(), left: x, top: y + SUB });
      x += w + GAP; rh = Math.max(rh, h);
    }
    laid.push({ row, y, items, w: x - GAP });
    y += SUB + rh + GAP;
  }
  const W = Math.max(...laid.map((l) => l.w), 900), H = y;
  const o = t.o, h = heights[t.bid];
  const head = `building ${t.bid} · ${o.b.t || 'building'} · eave ${h ? h[0].toFixed(1) : '?'} m · ridge ${h ? h[1].toFixed(1) : '?'} m (LiDAR) · OSM levels ${o.b.lv || '?'} · centroid x ${o.cx.toFixed(0)}, z ${(-o.cy).toFixed(0)}`;
  const subs = laid.map((l) => `<text x="4" y="${l.y + 16}" font-family="Segoe UI, Arial, sans-serif" font-size="14" fill="#ffd84d">wall ${l.row.w.i}${l.row.main ? ' (main)' : ''}${l.row.w.part ? ' · part ' + l.row.w.part + ' (' + l.row.w.from.toFixed(0) + '-' + (l.row.w.from + l.row.w.len).toFixed(0) + ' m of ' + l.row.w.full.toFixed(1) + ')' : ''} · ${l.row.w.len.toFixed(1)} m · faces ${compass(l.row.w)} · ${l.row.n} candidate photos</text>`).join('');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><rect width="100%" height="${CAP}" fill="#111"/>
<text x="8" y="23" font-family="Segoe UI, Arial, sans-serif" font-size="17" fill="#fff">${esc(head)}</text>${subs}</svg>`;
  await sharp({ create: { width: W, height: H, channels: 3, background: '#1b1b1b' } })
    .composite([{ input: Buffer.from(svg), left: 0, top: 0 }, ...laid.flatMap((l) => l.items)])
    .jpeg({ quality: 84 }).toFile(file);
}
function compass(w) {
  const a = (Math.atan2(w.nx, w.ny) * 180 / Math.PI + 360) % 360;
  return ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'][Math.round(a / 45) % 8];
}

// ---------- main ----------
fs.mkdirSync(OUT, { recursive: true });
const index = [];
let nSheets = 0, noPhoto = 0;
const t0 = Date.now();
for (const t of todo) {
  const rows = [];
  const wallsOut = [];
  for (const wall of t.walls) {
    const wo = { wall: wall.i, edges: wall.edges, len: +wall.len.toFixed(1), faces: compass(wall), photos: [], candidates: 0 };
    const parts = panels(wall);
    if (parts.length > 1) wo.parts = [];
    for (const w of parts) {
      if (rows.length >= MAX_ROWS) break;
      const q = wallQuad(t.bid, t.o, w);
      const { picked, n } = await pickPhotos(t.bid, t.o, w, q);
      const ids = picked.map((p) => p.cam.r.id);
      wo.photos.push(...ids.filter((id) => !wo.photos.includes(id))); wo.candidates += n;
      if (wo.parts) wo.parts.push({ part: w.part, from: +w.from.toFixed(1), to: +(w.from + w.len).toFixed(1), photos: ids });
      if (!picked.length) continue;
      const crops = [];
      for (const p of picked) crops.push(await renderCrop(p, q));
      rows.push({ w, crops, n, main: wall === t.walls[0] });
    }
    wallsOut.push(wo);
  }
  const h = heights[t.bid];
  const main = wallsOut[0];
  const entry = { id: t.bid, wall: main.wall, len: main.len, height: h ? +h[0].toFixed(1) : null, ridge: h ? +h[1].toFixed(1) : null,
    levels: t.o.b.lv || null, x: +t.o.cx.toFixed(1), z: +(-t.o.cy).toFixed(1), photos: main.photos, sheet: null, walls: wallsOut };
  if (rows.length) {
    await buildSheet(t, rows, path.join(OUT, t.bid + '.jpg'));
    entry.sheet = t.bid + '.jpg'; nSheets++;
  } else noPhoto++;
  if (!main.photos.length) entry.note = 'no usable photo of the main wall';
  index.push(entry);
  if (index.length % 10 === 0) console.log(`  ${index.length}/${todo.length} buildings, ${((Date.now() - t0) / 1000).toFixed(0)} s`);
}
fs.writeFileSync(path.join(OUT, 'index.json'), JSON.stringify(index, null, 1));
const cards = index.map((e) => `<figure id="b${e.id}"><figcaption><b>${e.id}</b> · wall ${e.wall} · ${e.len} m · eave ${e.height ?? '?'} m · levels ${e.levels ?? '?'} · ${e.photos.length} photos${e.sheet ? '' : ' · <i>no photo</i>'}</figcaption>${e.sheet ? `<a href="${e.sheet}"><img loading="lazy" src="${e.sheet}"></a>` : ''}</figure>`).join('\n');
fs.writeFileSync(path.join(OUT, 'index.html'), `<!doctype html><meta charset="utf-8"><title>Facade review · ${esc(OUTNAME)}</title>
<style>body{background:#111;color:#ddd;font:14px Segoe UI,Arial,sans-serif;margin:16px}figure{margin:0 0 28px}img{max-width:100%;display:block;margin-top:4px}b{color:#fff}</style>
<h1>Facade review · ${esc(OUTNAME)} · ${index.length} buildings, ${nSheets} sheets</h1>
<p>Magenta = projected wall (ground to LiDAR eave); dashed = +2 m for roof/dormers. Photos: Mapillary contributors, CC BY-SA 4.0.</p>
${cards}`);
{ // overview map: targets in yellow, main wall in magenta, picked camera spots in cyan
  const xs = todo.map((t) => t.o.cx), ys = todo.map((t) => t.o.cy);
  const x0 = Math.min(...xs) - 120, x1 = Math.max(...xs) + 120, y0 = Math.min(...ys) - 80, y1 = Math.max(...ys) + 80;
  const sc = Math.min(2, 1800 / Math.max(x1 - x0, y1 - y0)), MW = Math.round((x1 - x0) * sc), MH = Math.round((y1 - y0) * sc);
  const P = ([x, y]) => `${((x - x0) * sc).toFixed(1)},${((y1 - y) * sc).toFixed(1)}`;
  const tset = new Set(todo.map((t) => t.bid));
  const s = [`<svg xmlns="http://www.w3.org/2000/svg" width="${MW}" height="${MH}"><rect width="100%" height="100%" fill="#222"/>`];
  for (const w of rivers) s.push(`<polygon points="${w.outer.map(P).join(' ')}" fill="#24466b"/>`);
  for (const [bid, o] of B) {
    if (o.cx < x0 - 50 || o.cx > x1 + 50 || o.cy < y0 - 50 || o.cy > y1 + 50) continue;
    s.push(`<polygon points="${o.pts.map(P).join(' ')}" fill="${tset.has(bid) ? '#e8c84a' : '#776'}"/>`);
  }
  for (const t of todo) {
    const w = t.walls[0]; s.push(`<line x1="${P([w.ax, w.ay]).split(',')[0]}" y1="${P([w.ax, w.ay]).split(',')[1]}" x2="${P([w.bx, w.by]).split(',')[0]}" y2="${P([w.bx, w.by]).split(',')[1]}" stroke="#ff2bd6" stroke-width="3"/>`);
    const e = index.find((i) => i.id === t.bid);
    for (const id of e.photos) { const c = imgs.find((m) => m.r.id === id); const [cx, cy] = P([c.C[0], c.C[1]]).split(','); s.push(`<circle cx="${cx}" cy="${cy}" r="3" fill="#3ee0ff"/>`); }
  }
  s.push('</svg>');
  await sharp(Buffer.from(s.join(''))).png().toFile(path.join(OUT, '_map.png'));
}
console.log(`done: ${index.length} buildings, ${nSheets} sheets, ${noPhoto} without photos -> ${path.relative(ROOT, OUT)} (${((Date.now() - t0) / 1000).toFixed(0)} s)`);
