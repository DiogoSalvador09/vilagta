// The north cut down to the road to Spain (the user, 5 Dec 2026: "we're supposed to have just the road to spain and
// some scenery", "blockades like gta 4"; Castro Marim stays as scenery, Monte Francisco goes). Run it after
// tools/bake.mjs has written public/world/norte-world.json for the north (BAKE_* env); it rewrites the north's files:
//  - Monte Francisco (the village by the A22 / IC27 junction, exit 18) out: its houses, streets, pools and lots, and
//    their imprint on the aerial photo (norte.webp) and on the ground mask's roads (norte-mask.png), filled in from
//    the fields round them;
//  - the minor roads out in the country (lanes, farm roads, tracks: the photo still shows them) out; the main roads
//    stay, Castro Marim's streets stay as scenery and Ayamonte's stay open;
//  - the route found on the road graph (EN122 -> IC27 -> the A22 at exit 18 -> Ponte -> A-49 -> Ayamonte, both ways)
//    and a roadblock on every other road where it leaves the route, clear of the route's lanes: `bk` on that road,
//    metres along its points (world/norte.ts builds them).
//   node tools/norte-corridor.mjs [--in raw.json] [--photo-in a.webp] [--mask-in a.png] [--map debug.jpg] [--root dir]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const args = process.argv.slice(2);
const opt = (f, d) => { const i = args.indexOf(f); return i < 0 ? d : args[i + 1]; };
const ROOT = opt('--root', path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'));
const W = path.join(ROOT, 'public/world') + '/';
const IN = opt('--in', W + 'norte-world.json');
const PHOTO_IN = opt('--photo-in', W + 'norte.webp');
const MASK_IN = opt('--mask-in', W + 'norte-mask.png');
const MAP = opt('--map', null);

const nw = JSON.parse(fs.readFileSync(IN, 'utf8'));
const meta = JSON.parse(fs.readFileSync(W + 'norte.json', 'utf8'));

// metres; x east, z south (the game's)
const MF = { x0: -3800, x1: -2750, z0: -5000, z1: -3950 };   // Monte Francisco: out
const CM = { x0: -3300, x1: -1700, z0: -3560, z1: -1900 };   // Castro Marim: scenery
const AY = { x0: 250, x1: 2400, z0: -4400, z1: -100 };       // Ayamonte: open
const START = [-2015, -2064];   // the EN122 where the town's world.json hands over (its north end)
const GOAL = [1200, -3950];     // Ayamonte, past the roundabout south of the A-49's exit
const MAJOR = new Set(['motorway', 'motorway_link', 'trunk', 'trunk_link', 'primary', 'primary_link', 'secondary', 'secondary_link']);
const NATURAL = new Set(['water', 'marsh', 'field', 'scrub', 'forest', 'sand', 'mud', 'wood', 'grass', 'meadow', 'wetland']);

const inB = (b, x, z) => x >= b.x0 && x <= b.x1 && z >= b.z0 && z <= b.z1;
const anyIn = (b, p) => { for (let i = 0; i < p.length; i += 2) if (inB(b, p[i] / 10, p[i + 1] / 10)) return true; return false; };
const cen = (p) => { let x = 0, z = 0; const n = p.length / 2; for (let i = 0; i < p.length; i += 2) { x += p[i]; z += p[i + 1]; } return [x / n / 10, z / n / 10]; };
const K = (p, i) => p[i] + ',' + p[i + 1];
const name = (r) => (r.n >= 0 ? nw.names[r.n] : '') || '';

// ---------------------------------------------------------------------------------------------- what goes
for (const r of nw.roads) delete r.bk;
const dropR = new Set();
for (const r of nw.roads) {
  if (MAJOR.has(r.c) || r.c === 'ferry') continue;
  if (anyIn(MF, r.p)) { dropR.add(r); continue; }
  if (anyIn(CM, r.p) || anyIn(AY, r.p)) continue;
  dropR.add(r);
}
// a roundabout a main road runs into stays whole (the A-49's exit is one, its ring on two bridges)
const majorNodes = new Set(), raAt = new Map();
for (const r of nw.roads) {
  if (MAJOR.has(r.c)) for (let i = 0; i < r.p.length; i += 2) majorNodes.add(K(r.p, i));
  if (r.ra) for (let i = 0; i < r.p.length; i += 2) { const k = K(r.p, i); if (!raAt.has(k)) raAt.set(k, []); raAt.get(k).push(r); }
}
const raKeep = new Set(nw.roads.filter((r) => r.ra && !anyIn(MF, r.p) && r.p.some((_, i) => i % 2 === 0 && majorNodes.has(K(r.p, i)))));
for (const stack = [...raKeep]; stack.length; ) {
  const r = stack.pop();
  for (let i = 0; i < r.p.length; i += 2) for (const o of raAt.get(K(r.p, i)) || []) if (!raKeep.has(o) && !anyIn(MF, o.p)) { raKeep.add(o); stack.push(o); }
}
for (const r of raKeep) dropR.delete(r);

const gone = { roads: [...dropR].filter((r) => anyIn(MF, r.p)), buildings: [], areas: [] };
const byCls = {};
for (const r of dropR) byCls[r.c] = (byCls[r.c] || 0) + 1;
nw.roads = nw.roads.filter((r) => !dropR.has(r));
nw.buildings = nw.buildings.filter((b) => { const [x, z] = cen(b.p); if (inB(MF, x, z)) { gone.buildings.push(b); return false; } return true; });
nw.areas = nw.areas.filter((a) => { const [x, z] = cen(a.p); if (inB(MF, x, z) && !NATURAL.has(a.k)) { gone.areas.push(a); return false; } return true; });
const ptIn = (x, z) => inB(MF, x / 10, z / 10);
const n0 = [nw.pois.length, nw.shops.length, nw.props.length];
nw.pois = nw.pois.filter((o) => !ptIn(o.x, o.z));
nw.shops = nw.shops.filter((o) => !ptIn(o.x, o.z));
nw.props = nw.props.filter((o) => o[0] === 'tree' || !ptIn(o[1], o[2]));
console.log(`out: ${dropR.size} roads ${JSON.stringify(byCls)}; Monte Francisco: ${gone.buildings.length} buildings, ${gone.roads.length} streets, ${gone.areas.length} lots, ${n0[0] - nw.pois.length} pois, ${n0[1] - nw.shops.length} shops, ${n0[2] - nw.props.length} props`);
console.log(`kept: ${nw.roads.length} roads, ${nw.buildings.length} buildings`);

// ---------------------------------------------------------------------------------------------- the route
const roads = nw.roads;
const node = new Map();   // key -> { k, x, z, at: [[road index, point index]] }
roads.forEach((r, ri) => {
  for (let j = 0; j < r.p.length / 2; j++) {
    const k = K(r.p, 2 * j);
    if (!node.has(k)) node.set(k, { k, x: r.p[2 * j] / 10, z: r.p[2 * j + 1] / 10, at: [] });
    node.get(k).at.push([ri, j]);
  }
});
const P = (r, j) => [r.p[2 * j] / 10, r.p[2 * j + 1] / 10];
const segLen = (r, j) => { const [ax, az] = P(r, j), [bx, bz] = P(r, j + 1); return Math.hypot(bx - ax, bz - az); };
const COST = { motorway: 0.5, trunk: 0.6, primary: 0.7, secondary: 0.8 };
const cost = (c) => COST[c] ?? (c.endsWith('_link') ? 0.9 : 2.5);
const moves = (n) => {
  const out = [];
  for (const [ri, j] of n.at) {
    const r = roads[ri];
    if (r.d !== 1) continue;
    if (j + 1 < r.p.length / 2 && r.o !== -1) out.push([K(r.p, 2 * (j + 1)), ri, j, segLen(r, j) * cost(r.c)]);
    if (j > 0 && r.o !== 1) out.push([K(r.p, 2 * (j - 1)), ri, j - 1, segLen(r, j - 1) * cost(r.c)]);
  }
  return out;
};
function route(from, to) {
  const dist = new Map([[from, 0]]), prev = new Map(), heap = [[0, from]];
  const up = (i) => { while (i > 0) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
  const pop = () => {
    const top = heap[0], last = heap.pop();
    if (heap.length) {
      heap[0] = last;
      for (let i = 0; ; ) {
        const l = 2 * i + 1, rr = l + 1; let m = i;
        if (l < heap.length && heap[l][0] < heap[m][0]) m = l;
        if (rr < heap.length && heap[rr][0] < heap[m][0]) m = rr;
        if (m === i) break;
        [heap[m], heap[i]] = [heap[i], heap[m]]; i = m;
      }
    }
    return top;
  };
  while (heap.length) {
    const [d, k] = pop();
    if (d > dist.get(k)) continue;
    if (k === to) break;
    for (const [nk, ri, j, c] of moves(node.get(k))) {
      const nd = d + c;
      if (nd < (dist.get(nk) ?? Infinity)) { dist.set(nk, nd); prev.set(nk, [k, ri, j]); heap.push([nd, nk]); up(heap.length - 1); }
    }
  }
  if (!prev.has(to)) return null;
  const segs = [];
  for (let k = to; k !== from; ) { const [pk, ri, j] = prev.get(k); segs.push([ri, j]); k = pk; }
  return segs.reverse();
}
const nearest = (x, z, ok) => {
  let best = null, bd = Infinity;
  for (const n of node.values()) {
    if (!n.at.some(([ri]) => ok(roads[ri]))) continue;
    const d = Math.hypot(n.x - x, n.z - z);
    if (d < bd) { bd = d; best = n; }
  }
  return [best, bd];
};
const [s0, ds] = nearest(START[0], START[1], (r) => r.c === 'primary' && r.d === 1);
const [g0, dg] = nearest(GOAL[0], GOAL[1], (r) => r.d === 1 && MAJOR.has(r.c));
console.log(`start (${s0.x}, ${s0.z}) ${ds.toFixed(1)} m off; goal (${g0.x}, ${g0.z}) ${dg.toFixed(1)} m off`);
const there = route(s0.k, g0.k), back = route(g0.k, s0.k);
if (!there || !back) { console.error('no route', !!there, !!back); process.exit(1); }
const describe = (segs) => {
  const out = [];
  for (const [ri, j] of segs) {
    const r = roads[ri], tag = `${r.c}${r.br ? '(bridge)' : ''}${r.ra ? '(ring)' : ''} ${name(r)}`.trim(), L = segLen(r, j);
    if (out.length && out[out.length - 1][0] === tag) out[out.length - 1][1] += L; else out.push([tag, L]);
  }
  return out.map(([t, L]) => `${t} ${Math.round(L)}m`).join(' > ');
};
console.log('there:', describe(there));
console.log('back: ', describe(back));

// ---------------------------------------------------------------------------------------------- open roads
const sid = (ri, j) => ri * 100000 + j;
const open = new Set();
for (const [ri, j] of [...there, ...back]) open.add(sid(ri, j));
const onRoute = new Set([...there, ...back].map(([ri]) => ri));
roads.forEach((r, ri) => {
  if ((r.ra && onRoute.has(ri)) || (r.d === 1 && anyIn(AY, r.p))) for (let j = 0; j + 1 < r.p.length / 2; j++) open.add(sid(ri, j));
});
const G = 25, grid = new Map();
for (const s of open) {
  const ri = Math.floor(s / 100000), j = s % 100000, r = roads[ri], [ax, az] = P(r, j), [bx, bz] = P(r, j + 1);
  for (let gx = Math.floor(Math.min(ax, bx) / G); gx <= Math.floor(Math.max(ax, bx) / G); gx++)
    for (let gz = Math.floor(Math.min(az, bz) / G); gz <= Math.floor(Math.max(az, bz) / G); gz++) {
      const k = gx * 7919 + gz;
      if (!grid.has(k)) grid.set(k, []);
      grid.get(k).push(s);
    }
}
const segDist = (px, pz, ax, az, bx, bz) => {
  const dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz;
  const t = L2 ? Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / L2)) : 0;
  return Math.hypot(ax + dx * t - px, az + dz * t - pz);
};
// metres from (x, z) to the nearest open road's edge
const clearOf = (x, z) => {
  let m = Infinity;
  const cx = Math.floor(x / G), cz = Math.floor(z / G);
  for (let gx = cx - 2; gx <= cx + 2; gx++) for (let gz = cz - 2; gz <= cz + 2; gz++) for (const s of grid.get(gx * 7919 + gz) || []) {
    const ri = Math.floor(s / 100000), j = s % 100000, r = roads[ri], [ax, az] = P(r, j), [bx, bz] = P(r, j + 1);
    m = Math.min(m, segDist(x, z, ax, az, bx, bz) - r.w / 2);
  }
  return m;
};

// ---------------------------------------------------------------------------------------------- roadblocks
const openNodes = new Set();
for (const s of open) { const ri = Math.floor(s / 100000), j = s % 100000; openNodes.add(K(roads[ri].p, 2 * j)); openNodes.add(K(roads[ri].p, 2 * (j + 1))); }
const arms = new Map();
for (const k of openNodes) for (const [ri, j] of node.get(k).at) {
  const r = roads[ri];
  if (r.d !== 1) continue;
  if (j + 1 < r.p.length / 2 && !open.has(sid(ri, j))) arms.set(`${ri}:${j}:1`, [ri, j, 1]);
  if (j > 0 && !open.has(sid(ri, j - 1))) arms.set(`${ri}:${j}:-1`, [ri, j, -1]);
}
const cum = roads.map((r) => { const c = [0]; for (let j = 0; j + 1 < r.p.length / 2; j++) c.push(c[j] + segLen(r, j)); return c; });
const at = (ri, s) => {
  const r = roads[ri], c = cum[ri];
  let j = 0;
  while (j + 2 < c.length && c[j + 1] < s) j++;
  const L = c[j + 1] - c[j], t = L ? (s - c[j]) / L : 0, [ax, az] = P(r, j), [bx, bz] = P(r, j + 1);
  return { x: ax + (bx - ax) * t, z: az + (bz - az) * t, j, dx: (bx - ax) / (L || 1), dz: (bz - az) / (L || 1) };
};
// where a way ends, the walk goes on along the way that carries on from there (not the route's, the straightest)
const carryOn = (ri, dir) => {
  const r = roads[ri], n = r.p.length / 2, j = dir > 0 ? n - 1 : 0, jb = dir > 0 ? n - 2 : 1;
  const [ex, ez] = P(r, j), [bx, bz] = P(r, jb), hx = ex - bx, hz = ez - bz, hl = Math.hypot(hx, hz) || 1;
  let best = null, bd = -0.3;
  for (const [oi, oj] of node.get(K(r.p, 2 * j)).at) {
    if (oi === ri) continue;
    const o = roads[oi], on = o.p.length / 2;
    if (o.d !== 1) continue;
    for (const od of [1, -1]) {
      if (od > 0 ? oj + 1 >= on : oj === 0) continue;
      if (open.has(sid(oi, od > 0 ? oj : oj - 1))) continue;
      const [nx, nz] = P(o, oj + od), dx = nx - ex, dz = nz - ez, dot = (dx * hx + dz * hz) / (hl * (Math.hypot(dx, dz) || 1));
      if (dot > bd) { bd = dot; best = [oi, oj, od]; }
    }
  }
  return best;
};
const blocks = [], unplaced = [];
for (const [ri0, j00, dir0] of arms.values()) {
  let ri = ri0, j0 = j00, dir = dir0, walked = 6, placed = null, fallback = null;
  for (let hop = 0; hop < 6 && placed === null; hop++) {
    const r = roads[ri], c = cum[ri], hw = r.w / 2, s0 = c[j0], end = dir > 0 ? c[c.length - 1] : 0;
    let back = false;
    for (let d = hop ? 0 : 6; walked <= 260; d += 1, walked += 1) {
      const s = s0 + dir * d;
      if (dir > 0 ? s > end : s < end) break;
      const q = at(ri, s);
      if (open.has(sid(ri, q.j))) { back = true; break; }   // back on the route
      const room = clearOf(q.x, q.z) - hw;
      if (room >= 2) { placed = [ri, s]; break; }
      if (room >= 0.3 && fallback === null) fallback = [ri, s];
    }
    if (placed || back || walked > 260) break;
    const next = carryOn(ri, dir);
    if (!next) break;
    [ri, j0, dir] = next;
  }
  const hit = placed ?? fallback;
  if (!hit) { const r = roads[ri0]; unplaced.push(`${r.c} ${name(r)} at (${P(r, j00).map((v) => v.toFixed(0))})`); continue; }
  const [bi, s] = hit, r = roads[bi], q = at(bi, s);
  if ((r.bk || []).some((v) => Math.abs(v - s) < 8)) continue;
  (r.bk ||= []).push(Math.round(s * 10) / 10);
  blocks.push({ x: q.x, z: q.z, dx: q.dx, dz: q.dz, w: r.w, c: r.c, n: name(r) });
}
for (const r of roads) if (r.bk) r.bk.sort((a, b) => a - b);
const bc = {};
for (const b of blocks) bc[b.c] = (bc[b.c] || 0) + 1;
console.log(`roadblocks: ${blocks.length} ${JSON.stringify(bc)}`);
for (const b of blocks.filter((b) => MAJOR.has(b.c))) console.log(`  ${b.c} ${b.n} (${b.x.toFixed(0)}, ${b.z.toFixed(0)})`);
if (unplaced.length) console.log('no room for a roadblock:', unplaced.join('; '));

fs.writeFileSync(W + 'norte-world.json', JSON.stringify(nw));
console.log('wrote', W + 'norte-world.json', (fs.statSync(W + 'norte-world.json').size / 1024).toFixed(0), 'KB');

// ---------------------------------------------------------------------------------------------- Monte Francisco's imprint
const B = meta.box, pm = meta.photo.mpp;
const photo = await sharp(PHOTO_IN).raw().toBuffer({ resolveWithObject: true });
const PW = photo.info.width, PH = photo.info.height, PC = photo.info.channels, px = photo.data;
const cx0 = Math.max(0, Math.floor((MF.x0 - 120 - B.minx) / pm)), cx1 = Math.min(PW, Math.ceil((MF.x1 + 120 - B.minx) / pm));
const cz0 = Math.max(0, Math.floor((MF.z0 - 120 - B.minz) / pm)), cz1 = Math.min(PH, Math.ceil((MF.z1 + 120 - B.minz) / pm));
const cw = cx1 - cx0, chh = cz1 - cz0, N = cw * chh;
const X = (x) => ((x - B.minx) / pm - cx0).toFixed(1), Z = (z) => ((z - B.minz) / pm - cz0).toFixed(1);
const ring = (p) => { let d = ''; for (let i = 0; i < p.length; i += 2) d += `${X(p[i] / 10)},${Z(p[i + 1] / 10)} `; return d; };
// the village as one patch: its houses and streets grown by 20 m and shrunk back by 14 (the yards between them in it),
// filled from the fields round it (their colour, a weighted blur, wider and wider until it reaches) with a grain on
// it; never over the roads that stay (nor taking their colour)
const svgOf = (body) => `<svg xmlns="http://www.w3.org/2000/svg" width="${cw}" height="${chh}"><rect width="100%" height="100%" fill="#000"/>${body}</svg>`;
const rast = async (body) => { const g = await sharp(Buffer.from(svgOf(body))).greyscale().raw().toBuffer(); const m = new Uint8Array(N); for (let i = 0; i < N; i++) m[i] = g[i] > 60 ? 1 : 0; return m; };
let vb = '';
for (const b of gone.buildings) vb += `<polygon points="${ring(b.p)}" fill="#fff" stroke="#fff" stroke-width="${(40 / pm).toFixed(1)}" stroke-linejoin="round"/>`;
for (const a of gone.areas) vb += `<polygon points="${ring(a.p)}" fill="#fff" stroke="#fff" stroke-width="${(40 / pm).toFixed(1)}" stroke-linejoin="round"/>`;
for (const r of gone.roads) vb += `<polyline points="${ring(r.p)}" fill="none" stroke="#fff" stroke-width="${((r.w + 40) / pm).toFixed(1)}" stroke-linecap="round" stroke-linejoin="round"/>`;
let kb = '';
for (const r of nw.roads) kb += `<polyline points="${ring(r.p)}" fill="none" stroke="#fff" stroke-width="${((r.w + 4) / pm).toFixed(1)}" stroke-linecap="round" stroke-linejoin="round"/>`;
const grown = await rast(vb), keptRd = await rast(kb);
// shrink by 7 px (14 m): a separable min filter
const shrink = (m, r) => {
  const t = new Uint8Array(N), o = new Uint8Array(N);
  for (let y = 0; y < chh; y++) for (let x = 0; x < cw; x++) { let v = 1; for (let d = -r; d <= r && v; d++) { const xx = x + d; if (xx >= 0 && xx < cw && !m[y * cw + xx]) v = 0; } t[y * cw + x] = v; }
  for (let y = 0; y < chh; y++) for (let x = 0; x < cw; x++) { let v = 1; for (let d = -r; d <= r && v; d++) { const yy = y + d; if (yy >= 0 && yy < chh && !t[yy * cw + x]) v = 0; } o[y * cw + x] = v; }
  return o;
};
const blob = shrink(grown, 7);
// box blur, 3 passes (~Gaussian)
const blur = (src, r) => {
  const a = Float32Array.from(src), b = new Float32Array(N);
  for (let pass = 0; pass < 3; pass++) {
    for (let y = 0; y < chh; y++) {
      let s = 0; const o = y * cw;
      for (let x = -r; x <= r; x++) s += a[o + Math.min(cw - 1, Math.max(0, x))];
      for (let x = 0; x < cw; x++) { b[o + x] = s / (2 * r + 1); s += a[o + Math.min(cw - 1, x + r + 1)] - a[o + Math.max(0, x - r)]; }
    }
    for (let x = 0; x < cw; x++) {
      let s = 0;
      for (let y = -r; y <= r; y++) s += b[Math.min(chh - 1, Math.max(0, y)) * cw + x];
      for (let y = 0; y < chh; y++) { a[y * cw + x] = s / (2 * r + 1); s += b[Math.min(chh - 1, y + r + 1) * cw + x] - b[Math.max(0, y - r) * cw + x]; }
    }
  }
  return a;
};
const ch3 = [0, 1, 2].map((c) => { const a = new Float32Array(N); for (let i = 0; i < N; i++) a[i] = px[((cz0 + Math.floor(i / cw)) * PW + cx0 + (i % cw)) * PC + c]; return a; });
const src = new Float32Array(N);
for (let i = 0; i < N; i++) src[i] = blob[i] || keptRd[i] ? 0 : 1;
const srcSoft = blur(src, 3);   // and not the field's own edge against the village (its shadows, walls)
for (let i = 0; i < N; i++) if (srcSoft[i] < 0.98) src[i] = 0;
const fill = [new Float32Array(N), new Float32Array(N), new Float32Array(N)], done = Uint8Array.from(src);
for (const r of [6, 12, 24, 48, 96]) {
  const den = blur(src, r), num = ch3.map((a) => blur(a.map((v, i) => v * src[i]), r));
  for (let i = 0; i < N; i++) if (!done[i] && den[i] > 0.12) { for (let c = 0; c < 3; c++) fill[c][i] = num[c][i] / den[i]; done[i] = 1; }
}
const hash = (x, y) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967295; };
const vn = (x, y) => {
  const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
  const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
  return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
};
const soft = blur(blob, 4);
let changed = 0;
for (let i = 0; i < N; i++) {
  const a = keptRd[i] ? 0 : Math.min(1, soft[i] * 1.4);
  if (a <= 0.002) continue;
  const x = i % cw, y = Math.floor(i / cw), gx = cx0 + x, gy = cz0 + y;
  const g = 1 + 0.24 * (0.5 * vn(gx / 2.5, gy / 2.5) + 0.3 * vn(gx / 6, gy / 6) + 0.2 * vn(gx / 15, gy / 15) - 0.5) + 0.07 * (hash(gx, gy) - 0.5);
  const o = (gy * PW + gx) * PC;
  for (let c = 0; c < 3; c++) px[o + c] = Math.max(0, Math.min(255, Math.round(ch3[c][i] * (1 - a) + fill[c][i] * g * a)));
  changed++;
}await sharp(px, { raw: { width: PW, height: PH, channels: PC } }).webp({ quality: 86, effort: 6 }).toFile(W + 'norte.webp');
console.log(`photo: ${changed} px filled; norte.webp ${(fs.statSync(W + 'norte.webp').size / 1024).toFixed(0)} KB`);
// the mask's road channel (blue) off where the village was
const mk = await sharp(MASK_IN).raw().toBuffer({ resolveWithObject: true });
const mm = meta.mask.mpp, MW = mk.info.width, MC = mk.info.channels;
let cleared = 0;
for (let y = 0; y < mk.info.height; y++) for (let x = 0; x < MW; x++) {
  const wx = B.minx + (x + 0.5) * mm, wz = B.minz + (y + 0.5) * mm;
  const hx = Math.floor((wx - B.minx) / pm) - cx0, hy = Math.floor((wz - B.minz) / pm) - cz0;
  if (hx < 1 || hy < 1 || hx >= cw - 1 || hy >= chh - 1) continue;
  if (soft[hy * cw + hx] > 0.05 && !keptRd[hy * cw + hx]) { const o = (y * MW + x) * MC; if (mk.data[o + 2]) { mk.data[o + 2] = 0; cleared++; } }
}
await sharp(mk.data, { raw: mk.info }).png({ compressionLevel: 9 }).toFile(W + 'norte-mask.png');
console.log(`mask: ${cleared} road px cleared; norte-mask.png ${(fs.statSync(W + 'norte-mask.png').size / 1024).toFixed(0)} KB`);

// ---------------------------------------------------------------------------------------------- the debug map
const VIEWS = { all: [B.minx, B.minz, B.maxx, B.maxz, 5], exit18: [-3250, -4400, -2450, -3650, 1], aya: [450, -5100, 1450, -4300, 1.1], cm: [-2800, -3150, -1850, -2000, 1.3] };
if (MAP) for (const [tag, [vx0, vz0, vx1, vz1, mpp]] of Object.entries(VIEWS)) {
  const OW = Math.round((vx1 - vx0) / mpp), OH = Math.round((vz1 - vz0) / mpp);
  const base = await sharp(px, { raw: { width: PW, height: PH, channels: PC } })
    .extract({ left: Math.round((vx0 - B.minx) / pm), top: Math.round((vz0 - B.minz) / pm), width: Math.round((vx1 - vx0) / pm), height: Math.round((vz1 - vz0) / pm) })
    .resize(OW, OH).modulate({ brightness: 0.75, saturation: 0.5 }).png().toBuffer();
  const mx = (x) => ((x - vx0) / mpp).toFixed(1), mz = (z) => ((z - vz0) / mpp).toFixed(1);
  const line = (r, col, w) => { let d = ''; for (let i = 0; i < r.p.length; i += 2) d += (i ? 'L' : 'M') + mx(r.p[i] / 10) + ' ' + mz(r.p[i + 1] / 10); return `<path d="${d}" fill="none" stroke="${col}" stroke-width="${w}"/>`; };
  let s = `<svg xmlns="http://www.w3.org/2000/svg" width="${OW}" height="${OH}">`;
  for (const r of dropR) s += line(r, '#777', 0.8);
  roads.forEach((r, ri) => { s += line(r, onRoute.has(ri) ? '#00e5ff' : MAJOR.has(r.c) ? '#ffb000' : '#ffffff', onRoute.has(ri) ? 2.4 : MAJOR.has(r.c) ? 1.6 : 0.9); });
  for (const b of blocks) {
    const hw = b.w / 2 + 1, nx = -b.dz, nz = b.dx;
    s += `<line x1="${mx(b.x + nx * hw)}" y1="${mz(b.z + nz * hw)}" x2="${mx(b.x - nx * hw)}" y2="${mz(b.z - nz * hw)}" stroke="#ff1744" stroke-width="3"/><circle cx="${mx(b.x)}" cy="${mz(b.z)}" r="5" fill="none" stroke="#ff1744" stroke-width="1.5"/>`;
  }
  for (const [b, col] of [[MF, '#ff1744'], [CM, '#7cff7c'], [AY, '#7cb8ff']]) s += `<rect x="${mx(b.x0)}" y="${mz(b.z0)}" width="${(b.x1 - b.x0) / mpp}" height="${(b.z1 - b.z0) / mpp}" fill="none" stroke="${col}" stroke-dasharray="6 4"/>`;
  s += '</svg>';
  const file = MAP.replace(/\.jpg$/, `_${tag}.jpg`);
  await sharp(base).composite([{ input: Buffer.from(s) }]).jpeg({ quality: 78 }).toFile(file);
  console.log('map', file, OW, OH);
}
