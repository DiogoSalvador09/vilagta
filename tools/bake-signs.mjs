#!/usr/bin/env node
// Street signs and street-name plates where they really stand -> public/world/signs.json (read by src/world/signs.ts).
//
// Portuguese Regulamento de Sinalização do Trânsito (Decreto Regulamentar 22-A/98) sign codes. Positions come from
// OpenStreetMap (one-way roads, roundabouts, crossings, parking areas), through
// world.json + data/raw/osm.json. The placement rules were checked against street-level views and Wikimedia Commons
// photos of VRSA. Those were only looked at; no imagery is copied. What the views showed:
//  - Pombaline grid: every one-way street has a C1 "sentido proibido" at the end where traffic leaves it. It stands on
//    the corner the turning traffic reaches: the right-hand corner (seen from the junction) if anyone turns right or
//    goes straight into it, otherwise the left-hand one. That matched all 8 arms checked (R. José Barão, R. Cons.
//    Frederico Ramirez, R. Gen. Humberto Delgado, R. Dom Pedro V, R. 1º de Maio, Av. Min. Duarte Pacheco, R. 25 de Abril).
//  - Roundabout entries: D4 "rotunda" over B1 "cedência de passagem" on one post, on the right; B7 "aproximação de
//    rotunda" at the Praça de Touros roundabout; at the Rotunda do Encalhe the D4 stands on the central island, over a
//    yellow chevron board, facing each entry.
//  - H7 "passagem para peões" at the zebra crossings of the avenues and of the newer streets, on the right of each
//    approach. None on the narrow cobbled grid streets.
//  - Street names: dark slate plates with white serif capitals ("RUA / DR. SOUSA / MARTINS") on corner buildings, ~3 m up.
//
// node tools/bake-signs.mjs [--osm data/raw/osm.json] [--region all|centre] [--out public/world/signs.json]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const OSM = arg('--osm', path.join(ROOT, 'data/raw/osm.json'));
const REGION = arg('--region', 'all');
const OUT = arg('--out', path.join(ROOT, 'public/world/signs.json'));

// --world / --crossings: another region's world and measured zebras (8 Dec 2026: the west strip, oeste-world.json +
// oeste-crossings.json -> oeste-signs.json, with --keep-west: only what stands out of the town's own box)
const W = JSON.parse(fs.readFileSync(path.join(ROOT, arg('--world', 'public/world/world.json')), 'utf8'));
const XING = arg('--crossings', 'public/world/crossings.json');
const KEEP_WEST = process.argv.includes('--keep-west');
const osm = JSON.parse(fs.readFileSync(OSM, 'utf8'));
const readOpt = (f) => { try { return JSON.parse(fs.readFileSync(path.join(ROOT, 'public/world', f), 'utf8')); } catch { return null; } };
const ghosts = new Set(readOpt('ghosts.json') || []);
const extra = readOpt('extra-buildings.json');

const phi = (W.origin.lat * Math.PI) / 180;
const M_LAT = 111132.92 - 559.82 * Math.cos(2 * phi) + 1.175 * Math.cos(4 * phi);
const M_LON = 111412.84 * Math.cos(phi) - 93.5 * Math.cos(3 * phi);
const proj = (lat, lon) => [(lon - W.origin.lon) * M_LON, -(lat - W.origin.lat) * M_LAT];

const PLAY = { minx: W.play[0], minz: W.play[1], maxx: W.play[2], maxz: W.play[3] };
// Phase 1: the Pombaline grid, Av. da República (whole riverfront), Av. Ministro Duarte Pacheco and Rua Teófilo Braga.
const CENTRE = { minx: -480, minz: -800, maxx: 330, maxz: 830 };
const BOX = REGION === 'centre' ? CENTRE : PLAY;
const inBox = (x, z, b = BOX) => x > b.minx && x < b.maxx && z > b.minz && z < b.maxz;
/** Narrow cobbled grid streets around the praça: no zebra signs there (only the avenues have them). */
const CORE_R = 330;

// ------------------------------------------------------------------------------------------------- spatial grid
class Grid {
  constructor(cell) { this.cell = cell; this.m = new Map(); }
  add(minx, minz, maxx, maxz, v) {
    const c = this.cell;
    for (let ix = Math.floor(minx / c); ix <= Math.floor(maxx / c); ix++)
      for (let iz = Math.floor(minz / c); iz <= Math.floor(maxz / c); iz++) {
        const k = ix + ',' + iz;
        let a = this.m.get(k);
        if (!a) this.m.set(k, (a = []));
        a.push(v);
      }
  }
  near(x, z, r, out = new Set()) {
    const c = this.cell;
    for (let ix = Math.floor((x - r) / c); ix <= Math.floor((x + r) / c); ix++)
      for (let iz = Math.floor((z - r) / c); iz <= Math.floor((z + r) / c); iz++) {
        const a = this.m.get(ix + ',' + iz);
        if (a) for (const v of a) out.add(v);
      }
    return out;
  }
}
function segDist(px, pz, ax, az, bx, bz) {
  const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz;
  let t = l2 > 0 ? ((px - ax) * dx + (pz - az) * dz) / l2 : 0;
  t = Math.max(0, Math.min(1, t));
  return { d: Math.hypot(px - ax - dx * t, pz - az - dz * t), t };
}
const norm = (x, z) => { const l = Math.hypot(x, z) || 1; return [x / l, z / l]; };
/** Geographic right of a heading (x east, z south). */
const right = (u) => [-u[1], u[0]];
/** Yaw (radians about +y) that turns a +z-facing quad to face direction n. */
const yawDeg = (n) => Math.round((Math.atan2(n[0], n[1]) * 180) / Math.PI);

// ------------------------------------------------------------------------------------------------- roads
const roads = W.roads.map((r) => {
  const p = new Float64Array(r.p.length);
  for (let i = 0; i < p.length; i++) p[i] = r.p[i] / 10;
  return { name: r.n >= 0 ? W.names[r.n] : null, cls: r.c, w: r.w, o: r.o, d: r.d === 1, ra: r.ra === 1, br: r.br === 1, p, raw: r.p };
});
const TRAFFIC = new Set(['primary', 'secondary', 'tertiary', 'trunk', 'residential', 'unclassified', 'living_street']);
const segs = new Grid(16);
roads.forEach((r, ri) => {
  if (!r.d) return;
  for (let i = 2; i < r.p.length; i += 2) {
    const s = { ri, i: i / 2 - 1, ax: r.p[i - 2], az: r.p[i - 1], bx: r.p[i], bz: r.p[i + 1], hw: r.w / 2 };
    segs.add(Math.min(s.ax, s.bx) - 2, Math.min(s.az, s.bz) - 2, Math.max(s.ax, s.bx) + 2, Math.max(s.az, s.bz) + 2, s);
  }
});
const onRoad = (x, z, margin) => {
  for (const s of segs.near(x, z, 12)) if (roads[s.ri].cls !== 'track' && segDist(x, z, s.ax, s.az, s.bx, s.bz).d < s.hw + margin) return true;
  return false;
};
/** Nearest drivable segment (optionally filtered) within maxD. */
function nearestSeg(x, z, maxD, ok = () => true) {
  let best = null;
  for (const s of segs.near(x, z, maxD + 2)) {
    if (!ok(roads[s.ri])) continue;
    const q = segDist(x, z, s.ax, s.az, s.bx, s.bz);
    if (q.d <= maxD && (!best || q.d < best.d)) best = { ...s, d: q.d, t: q.t };
  }
  return best;
}

// ------------------------------------------------------------------------------------------------- buildings
// Wall height as the game builds it (buildings.ts): the LiDAR wall height when there is one, else the OSM height.
const lidarH = readOpt('heights.json') || {};
const wallH = (b) => { const l = lidarH[b.id]; return l && l[0] > 2 ? l[0] : b.h; };
const buildings = [];
for (const b of W.buildings) if (!ghosts.has(b.id)) buildings.push({ id: b.id, h: wallH(b), p: b.p.map((v) => v / 10) });
if (extra) for (const b of extra.buildings) buildings.push({ id: b.id, h: wallH(b), p: b.p.map((v) => v / 10) });
// Shop fascias (tools/bake-shop-signs.mjs -> shop-signs.json, drawn by buildings.ts): the plates keep clear of them.
const NO_FASCIA = new Set(['building', 'house', 'yes', 'lighthouse', 'information', 'caravan site', 'park', 'garden', 'monument', 'artwork',
  'attraction', 'viewpoint', 'place of worship', 'memorial', 'fountain', 'playground', 'pitch', 'sports centre', 'stadium', 'school', 'townhall', 'courthouse', 'fire station', 'police']);
const fascias = new Map(); // "buildingId:edge" -> [{ text, t }]
for (const sg of readOpt('shop-signs.json')?.signs ?? []) {
  if (NO_FASCIA.has(sg.kind)) continue;
  const k = sg.id + ':' + sg.edge;
  if (!fascias.has(k)) fascias.set(k, []);
  fascias.get(k).push(sg);
}
/** Fascias on this wall as [along0, along1, y0, y1] (same sizes as buildings.ts). */
function fasciaBoxes(b, ei, len) {
  const out = [];
  if (len < 2.5) return out;
  for (const sg of fascias.get(b.id + ':' + ei) ?? []) {
    const w = Math.min(len - 0.3, Math.max(1.8, sg.text.length * 0.27), 5.5);
    const c = Math.min(Math.max(sg.t * len, w / 2 + 0.1), len - w / 2 - 0.1);
    const h = Math.min(Math.max(w / 7.3, 0.32), 0.6), y = Math.min(3.15, b.h - 0.6);
    out.push([c - w / 2, c + w / 2, y - h / 2, y + h / 2]);
  }
  return out;
}
const edges = new Grid(8), foot = new Grid(16);
buildings.forEach((b, bi) => {
  const p = b.p, n = p.length / 2;
  if (n < 3) return;
  let minx = Infinity, minz = Infinity, maxx = -Infinity, maxz = -Infinity;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    const e = { ax: p[i * 2], az: p[i * 2 + 1], bx: p[j * 2], bz: p[j * 2 + 1], bi, ei: i };
    edges.add(Math.min(e.ax, e.bx), Math.min(e.az, e.bz), Math.max(e.ax, e.bx), Math.max(e.az, e.bz), e);
    minx = Math.min(minx, p[i * 2]); maxx = Math.max(maxx, p[i * 2]); minz = Math.min(minz, p[i * 2 + 1]); maxz = Math.max(maxz, p[i * 2 + 1]);
  }
  foot.add(minx, minz, maxx, maxz, bi);
});
const insideBuilding = (x, z, pad) => {
  for (const bi of foot.near(x, z, pad)) {
    const p = buildings[bi].p, n = p.length / 2;
    let inside = false;
    for (let i = 0, j = n - 1; i < n; j = i++) {
      const xi = p[i * 2], zi = p[i * 2 + 1], xj = p[j * 2], zj = p[j * 2 + 1];
      if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) inside = !inside;
    }
    if (inside) return true;
    for (let i = 0, j = n - 1; i < n; j = i++) if (segDist(x, z, p[j * 2], p[j * 2 + 1], p[i * 2], p[i * 2 + 1]).d < pad) return true;
  }
  return false;
};
/** First facade crossed by the ray (x,z)+t·(dx,dz), tmin<=t<=tmax, whose wall runs across the ray. */
function rayFacade(x, z, dx, dz, tmin, tmax) {
  const set = new Set();
  for (let t = 0; t <= tmax + 4; t += 4) edges.near(x + dx * t, z + dz * t, 4, set);
  let best = null;
  for (const e of set) {
    const ex = e.bx - e.ax, ez = e.bz - e.az, el = Math.hypot(ex, ez);
    const den = dx * ez - dz * ex;
    if (Math.abs(den) < 1e-6 || el < 1.6) continue;
    const wx = e.ax - x, wz = e.az - z;
    const t = (wx * ez - wz * ex) / den, u = (wx * dz - wz * dx) / den;
    if (u < 0 || u > 1 || t < tmin || t > tmax) continue;
    if (Math.abs(den) / el < 0.8) continue; // wall roughly square to the ray = parallel to the street
    if (!best || t < best.t) best = { t, e, u, el };
  }
  return best;
}

// ------------------------------------------------------------------------------------------------- junctions
// Arms: each road leaving a shared vertex. flow: 'in' = traffic comes toward the vertex, 'out' = leaves, 'both'.
const key = (r, i) => r.raw[i * 2] + ',' + r.raw[i * 2 + 1];
const at = new Map(), armCount = new Map();
roads.forEach((r, ri) => {
  const n = r.p.length / 2;
  for (let i = 0; i < n; i++) {
    const k = key(r, i);
    let a = at.get(k);
    if (!a) at.set(k, (a = []));
    a.push({ ri, i });
    armCount.set(k, (armCount.get(k) || 0) + (i > 0 ? 1 : 0) + (i < n - 1 ? 1 : 0));
  }
});
/** A real junction: three or more road arms meet (two ways joined end to end are just one street). */
const isJunctionKey = (k) => (armCount.get(k) || 0) >= 3;
function armsAt(k) {
  const out = [];
  for (const { ri, i } of at.get(k)) {
    const r = roads[ri], n = r.p.length / 2;
    for (const step of [-1, 1]) {
      const j0 = i + step;
      if (j0 < 0 || j0 >= n) continue;
      // direction: ~7 m along; length: to the next junction or the road's end
      const x0 = r.p[i * 2], z0 = r.p[i * 2 + 1];
      let len = 0, dirx = 0, dirz = 0, px = x0, pz = z0;
      for (let j = j0; j >= 0 && j < n; j += step) {
        const x = r.p[j * 2], z = r.p[j * 2 + 1];
        len += Math.hypot(x - px, z - pz);
        px = x; pz = z;
        if (len <= 7 || (dirx === 0 && dirz === 0)) { dirx = x - x0; dirz = z - z0; }
        if (isJunctionKey(key(r, j))) break;
      }
      let flow = 'both';
      if (r.o) flow = (r.o > 0) === (step > 0) ? 'out' : 'in';
      out.push({ ri, r, u: norm(dirx, dirz), len, flow, hw: r.w / 2, heading: ((Math.atan2(dirx, -dirz) * 180) / Math.PI + 360) % 360 });
    }
  }
  return out;
}
const junctions = [];
for (const [k, list] of at) {
  if (!isJunctionKey(k)) continue;
  const { ri, i } = list[0];
  const x = roads[ri].p[i * 2], z = roads[ri].p[i * 2 + 1];
  if (!inBox(x, z)) continue;
  const arms = armsAt(k);
  if (arms.length < 3) continue;
  junctions.push({ k, x, z, arms });
}

// ------------------------------------------------------------------------------------------------- output + spacing
const posts = []; // { x, z, yaw, s: 'C1' | 'D4+B1' | ..., why, wall?: heading of the wall from the sign (bracket) }
const taken = new Grid(4);
const stats = {};
const count = (k) => (stats[k] = (stats[k] || 0) + 1);
const angDiff = (a, b) => Math.abs((((a - b) % 360) + 540) % 360 - 180);
/** Place a sign post unless it would stand on a road, inside a building or on top of another post. A post that
 *  faces another way may share a pole already standing within 0.9 m (corner posts carry two signs). */
function post(x, z, n, s, why, { minGap = 1.1, pad = 0.25, force = false, wall = null } = {}) {
  if (!inBox(x, z)) return false;
  const yaw = yawDeg(n);
  if (!force) {
    if (wall === null && onRoad(x, z, 0.12)) { count('try-road ' + why); return false; }
    if (wall === null && insideBuilding(x, z, pad)) { count('try-building ' + why); return false; }
    let share = null;
    for (const p of taken.near(x, z, minGap)) {
      const d = Math.hypot(p.x - x, p.z - z);
      if (d >= minGap) continue;
      if (wall === null && p.wall === null && !share && d < 0.9 && angDiff(p.yaw, yaw) > 40) { share = p; continue; }
      count('try-near ' + why);
      return false;
    }
    if (share) { x = share.x; z = share.z; count('shared-pole'); }
  }
  const p = { x, z, yaw, s, why, wall };
  posts.push(p);
  taken.add(x, z, x, z, p);
  count(why);
  return true;
}
/** Try a few kerb offsets (sidewalks are narrow in the grid) before giving up. */
function postAtKerb(cx, cz, side, hw, n, s, why, offs = [0.55, 0.35, 0.85]) {
  for (const o of offs) if (post(cx + side[0] * (hw + o), cz + side[1] * (hw + o), n, s, why)) return true;
  return false;
}
/** No room for a pole: hang the sign on a bracket from the facade beside it (the old grid does this a lot). */
function wallMount(cx, cz, side, hw, n, s, why) {
  const hit = rayFacade(cx, cz, side[0], side[1], Math.max(0.3, hw - 1.2), hw + 3.2);
  if (!hit || buildings[hit.e.bi].h < 3) return false;
  const t = hit.t - 0.42;
  return post(cx + side[0] * t, cz + side[1] * t, n, s, why + '-wall', { wall: Math.round((Math.atan2(side[0], side[1]) * 180) / Math.PI) });
}

// ------------------------------------------------------------------------------------------------- manual (verified)
// Signs read off the street-level views that no rule produces. Each is pinned to a junction + arm heading.
const MANUAL = [
  // R. Cons. Frederico Ramirez × R. José Barão: the south-east corner post carries a C1 for the east arm and, toward
  // the pedestrian end of R. José Barão, C16 + "EXCEPTO CARGAS E DESCARGAS / MÁX: 30 MIN. / 1 LUGAR".
  { j: [14.7, -95.4], hdg: 75, side: 1, along: 1.2, off: 0.6, s: 'C1', also: { hdg: 165, s: 'C16+XCD' }, why: 'manual' },
  // Same junction: the "zona" parking sign on a wall bracket, 6 m into the west arm, south side.
  { j: [14.7, -95.4], hdg: 255, side: -1, along: 6, s: 'H1Z', wall: true, why: 'manual' },
  // Rotunda dos Atúns, west approach (Av. Eng. Sebastião Ramirez): the direction-sign stack on the right-hand verge,
  // ~8.7 m from the street-level camera at heading 109° (panel size vs. focal length), for traffic heading 87°.
  { at: [261.6, 737.1], travel: 87, s: 'DIR0+DIR1+DIR2+DIR3+DIR4', why: 'manual-direction' },
  // Av. Min. Duarte Pacheco northbound, ~25 m before R. São Gonçalo de Lagos / R. de Santo António de Arenilha: A14
  // "crianças" on the right-hand sidewalk at the café corner (bearing + size from the street-level view, registered on
  // the C1 and H7 ahead).
  { at: [-164.2, 450], travel: 347.5, s: 'A14', why: 'manual' },
  // Town entrance on Av. Fernando Salgueiro Maia (eastbound): "50" over the "Vila Real de / Santo António" plate on the
  // south sidewalk beyond the cycle lane, ~11 m before the zebra's H7 (the OSM city_limit node is ~15 m further west).
  // The end-of-town plate is on its back.
  { at: [-962.5, 243.2], travel: 74.9, s: 'C13_50+N1/N2', why: 'manual-city-limit' },
  // Rotunda dos Atúns, same approach: the "cais ou margem" warning on its own pole just in front of the direction stack.
  { at: [261.0, 737.3], travel: 87, s: 'CAIS', gap: 0.4, why: 'manual' },
  // Rotunda junto ao Auchan (R. Prof. Egas Moniz, northbound): the white direction stack on the corner by the
  // supermarket. Four panels read on the street-level view; the fifth (faded, "... industrial") can't be read and is
  // left out, as are the small pictograms.
  { at: [-455, 85], travel: 15, s: 'DIR5+DIR6+DIR7+DIR8', why: 'manual-direction' },
  // C1 the street-level views show where the corner rule found no room (kerb-edge posts):
  { j: [114.3, 766.3], hdg: 64, side: -1, along: 1.0, off: 0.35, s: 'C1', why: 'manual-C1' }, // Av. Eng. Sebastião Ramirez, left corner by the fence
  // R. da Princesa, ~11 m in where the old wall starts: on the narrow strip between the kerb and the wall (the wall is
  // only 0.55 m behind the kerb on the map).
  { j: [147.0, 274.2], hdg: 345, side: 1, along: 8, off: 0.2, s: 'C1', why: 'manual-C1' },
];
const PANELS = [
  { t: 'terminal rodoviário', a: 'L', c: 'w', i: 'bus' },
  { t: 'câmara municipal', a: 'L', c: 'w', i: 'crest' },
  { t: 'capitania', a: 'L', c: 'w' },
  { t: 'Av. República|marina', a: 'L', c: 'b' },
  { t: 'hotel', a: 'L', c: 'b', i: 'bed' },
  { t: 'estação|ferroviária', a: 'L', c: 'w' },
  { t: 'escola|secundária', a: 'L', c: 'w' },
  { t: 'repartição de|finanças', a: 'L', c: 'w' },
  { t: 'Instituto do Emprego|Formação Profissional', a: 'L', c: 'w' },
];
function findJunction(x, z, r = 3) {
  let best = null, bd = r;
  for (const j of junctions) { const d = Math.hypot(j.x - x, j.z - z); if (d < bd) { bd = d; best = j; } }
  return best;
}
for (const m of MANUAL) {
  if (m.at) {
    const t = (m.travel * Math.PI) / 180, n = [-Math.sin(t), Math.cos(t)], rgt = [Math.cos(t), Math.sin(t)];
    let ok = false;
    for (const o of [0, 0.5, 1.0, 1.6, 2.4]) if (!ok) ok = post(m.at[0] + rgt[0] * o, m.at[1] + rgt[1] * o, n, m.s, m.why, { minGap: m.gap ?? 1.1 });
    if (!ok) console.warn('manual: no room at', m.at);
  } else if (m.j) {
    const J = findJunction(m.j[0], m.j[1]);
    if (!J) { console.warn('manual: no junction at', m.j); continue; }
    const arm = J.arms.find((a) => angDiff(a.heading, m.hdg) < 25);
    if (!arm) { console.warn('manual: no arm', m.hdg, 'at', m.j); continue; }
    const cross = Math.max(...J.arms.filter((a) => a.ri !== arm.ri).map((a) => a.hw));
    const rr = right(arm.u), side = [rr[0] * m.side, rr[1] * m.side];
    const cx = J.x + arm.u[0] * (cross + m.along), cz = J.z + arm.u[1] * (cross + m.along);
    if (m.wall) {
      if (!wallMount(cx, cz, side, arm.hw, [-arm.u[0], -arm.u[1]], m.s, m.why)) console.warn('manual: no wall for', m.s, 'at', m.j);
      continue;
    }
    const x = cx + side[0] * (arm.hw + m.off), z = cz + side[1] * (arm.hw + m.off);
    post(x, z, [-arm.u[0], -arm.u[1]], m.s, m.why, { force: true });
    if (m.also) {
      const a2 = J.arms.find((a) => angDiff(a.heading, m.also.hdg) < 25);
      if (a2) post(x, z, [-a2.u[0], -a2.u[1]], m.also.s, m.why, { force: true });
    }
  } else if (m.ring) {
    let done = false;
    for (const J of junctions) {
      if (Math.hypot(J.x - m.ring[0], J.z - m.ring[1]) > 45 || !J.arms.some((a) => a.r.ra)) continue;
      const arm = J.arms.find((a) => !a.r.ra && a.r.name === m.road && a.flow !== 'out');
      if (!arm || done) continue;
      const ring = J.arms.find((a) => a.r.ra);
      const along = ring.hw + m.along, side = right(arm.u).map((v) => -v); // right of the traffic driving in (along -u)
      const cx = J.x + arm.u[0] * along, cz = J.z + arm.u[1] * along;
      done = postAtKerb(cx, cz, side, arm.hw, arm.u, m.s, m.why, [m.off, m.off + 0.7, m.off + 1.5, m.off + 2.4]);
    }
    if (!done) console.warn('manual: ring entry not found', m.road);
  }
}

// ------------------------------------------------------------------------------------------------- roundabouts
const ringName = (J) => { const a = J.arms.find((v) => v.r.ra && v.r.name); return a ? a.r.name : null; };
// Roundabouts whose D4 stands on the central island, facing each entry, over a yellow chevron board, with nothing at
// the right of the entry (street-level views of all four entries of the Rotunda do Encalhe).
const ISLAND_D4 = new Set(['Rotunda do Encalhe']);
const ringShape = new Map(); // name -> { cx, cz, r, hw }
for (const name of ISLAND_D4) {
  const pts = [];
  let hw = 0;
  for (const r of roads) if (r.ra && r.name === name) { hw = Math.max(hw, r.w / 2); for (let i = 0; i < r.p.length; i += 2) pts.push([r.p[i], r.p[i + 1]]); }
  if (pts.length < 4) continue;
  // Least-squares circle (the named way may be only part of the ring): x² + z² + D x + E z + F = 0.
  const ox = pts[0][0], oz = pts[0][1];
  let sxx = 0, sxz = 0, szz = 0, sx = 0, sz = 0, sxw = 0, szw = 0, sw = 0;
  for (const [px, pz] of pts) {
    const x = px - ox, z = pz - oz, w = x * x + z * z;
    sxx += x * x; sxz += x * z; szz += z * z; sx += x; sz += z; sxw += x * w; szw += z * w; sw += w;
  }
  const n = pts.length, A = [[sxx, sxz, sx], [sxz, szz, sz], [sx, sz, n]], b = [-sxw, -szw, -sw];
  const det = (m) => m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) - m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) + m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0]);
  const D0 = det(A), col = (k) => A.map((row, i) => row.map((v, j) => (j === k ? b[i] : v)));
  const D = det(col(0)) / D0, E = det(col(1)) / D0, F = det(col(2)) / D0;
  const cx = ox - D / 2, cz = oz - E / 2;
  ringShape.set(name, { cx, cz, r: Math.sqrt((D * D + E * E) / 4 - F), hw });
}
const ringEntries = [];
for (const J of junctions) {
  const ring = J.arms.find((a) => a.r.ra);
  if (!ring) continue;
  const b7 = /Praça de Touros/.test(ringName(J) || '');
  const island = ringShape.get(ringName(J));
  for (const arm of J.arms) {
    if (arm.r.ra || !arm.r.d || !TRAFFIC.has(arm.r.cls) || arm.flow === 'out' || arm.len < 8) continue;
    if (island) {
      // On the island edge straight ahead of the entering traffic, facing it.
      const d = norm(J.x - island.cx, J.z - island.cz);
      let ok = false;
      for (const back of [0.9, 1.4, 2.0]) {
        if (ok) break;
        const rr = island.r - island.hw - back;
        ok = post(island.cx + d[0] * rr, island.cz + d[1] * rr, d, 'D4+CHV', 'roundabout-island');
      }
      if (ok) ringEntries.push([J.x + arm.u[0] * (ring.hw + 3), J.z + arm.u[1] * (ring.hw + 3)]);
      continue;
    }
    const side = [-right(arm.u)[0], -right(arm.u)[1]];
    // 3 m back from the ring; nearer or farther when a slip road or a narrow island leaves no room there.
    for (const extra of [3, 1.5, 5]) {
      const along = ring.hw + extra, cx = J.x + arm.u[0] * along, cz = J.z + arm.u[1] * along;
      if (postAtKerb(cx, cz, side, arm.hw, arm.u, b7 ? 'B7' : 'D4+B1', 'roundabout', [0.7, 0.45, 1.1])) { ringEntries.push([cx, cz]); break; }
    }
  }
}

// ------------------------------------------------------------------------------------------------- C1 sentido proibido
for (const J of junctions) {
  if (J.arms.some((a) => a.r.ra)) continue;
  for (const X of J.arms) {
    if (X.flow !== 'in' || !TRAFFIC.has(X.r.cls) || X.len < 10) continue;
    let rightTurn = false, leftTurn = false;
    for (const Y of J.arms) {
      if (Y === X || Y.flow === 'out' || !Y.r.d || !TRAFFIC.has(Y.r.cls)) continue;
      const d = [-Y.u[0], -Y.u[1]]; // travel direction of the traffic arriving along Y
      const dot = d[0] * X.u[0] + d[1] * X.u[1];
      const crs = d[0] * X.u[1] - d[1] * X.u[0]; // > 0: a right turn
      if (dot < -0.75) continue; // U-turn
      if (dot > 0.7 || crs > 0) rightTurn = true;
      else leftTurn = true;
    }
    if (!rightTurn && !leftTurn) continue;
    count('C1 wanted');
    const cross = Math.max(0, ...J.arms.filter((a) => a.ri !== X.ri && a.r.d).map((a) => a.hw));
    const mouth = [J.x + X.u[0] * (cross + 1), J.z + X.u[1] * (cross + 1)];
    if (posts.some((p) => p.why === 'manual-C1' && Math.hypot(p.x - mouth[0], p.z - mouth[1]) < X.hw + 3)) { count('C1 placed by hand'); continue; }
    const rr = right(X.u), sd = rightTurn ? 1 : -1, side = [rr[0] * sd, rr[1] * sd], face = [-X.u[0], -X.u[1]];
    let ok = false;
    for (const along of [cross + 1.0, cross + 2.2]) {
      const cx = J.x + X.u[0] * along, cz = J.z + X.u[1] * along;
      if ((ok = postAtKerb(cx, cz, side, X.hw, face, 'C1', 'C1'))) break;
    }
    for (const along of [cross + 1.2, cross + 2.4]) {
      if (ok) break;
      ok = wallMount(J.x + X.u[0] * along, J.z + X.u[1] * along, side, X.hw, face, 'C1', 'C1');
    }
    if (!ok) count('C1 not placed');
  }
}

// ------------------------------------------------------------------------------------------------- OSM nodes
const nodes = new Map();
for (const e of osm.elements) if (e.type === 'node') nodes.set(e.id, e);
let crossingsSeen = 0;
// The zebras measured on the DGT 2023 photo (tools/bake-crossings.mjs, 8 Dec 2026): inside its coverage the H7s go with
// those (the OSM nodes were 3-8 m off the paint; roads.ts draws the zebras there), outside it with the OSM nodes.
const PHOTO = fs.existsSync(XING) ? JSON.parse(fs.readFileSync(XING, 'utf8')) : null;
const inPhoto = (x, z) => !!PHOTO && x > PHOTO.coverage.minx && x < PHOTO.coverage.maxx && z > PHOTO.coverage.minz && z < PHOTO.coverage.maxz;
const crossingAt = [];
for (const e of nodes.values()) {
  const t = e.tags;
  if (!t || t.highway !== 'crossing') continue;
  if (t.crossing === 'no' || t['crossing:markings'] === 'no' || t.crossing === 'unmarked' || t.crossing === 'informal') continue;
  const [x, z] = proj(e.lat, e.lon);
  // (outside the photo box: measured on a crop round it = crossings.json `replaced`: the measured spot below instead)
  if (inBox(x, z) && !inPhoto(x, z) && !(PHOTO?.replaced ?? []).some((q) => Math.abs(q[0] - x) < 0.5 && Math.abs(q[1] - z) < 0.5)) crossingAt.push([x, z, 3]);
}
if (PHOTO) for (const c of PHOTO.list) if (inBox(c[0], c[1])) crossingAt.push([c[0], c[1], 8]);
// the OSM crossings the photo couldn't confirm but Street View shows (crossings.json osmKept): their signs too
if (PHOTO) for (const [x, z] of PHOTO.osmKept ?? []) if (inBox(x, z)) crossingAt.push([x, z, 3]);
for (const [x, z, reach] of crossingAt) {
  {
    crossingsSeen++;
    const s = nearestSeg(x, z, reach, (r) => TRAFFIC.has(r.cls) && !r.ra);
    if (!s) { count('crossing-no-road'); continue; }
    const r = roads[s.ri];
    const avenue = /^Avenida/.test(r.name || '') || ['primary', 'secondary', 'tertiary', 'trunk'].includes(r.cls);
    if (Math.hypot(x, z) < CORE_R && !avenue) { count('crossing-core-skip'); continue; }
    const u = norm(s.bx - s.ax, s.bz - s.az);
    const dirs = r.o === 0 ? [u, [-u[0], -u[1]]] : [r.o > 0 ? u : [-u[0], -u[1]]];
    const cx = s.ax + (s.bx - s.ax) * s.t, cz = s.az + (s.bz - s.az) * s.t;
    for (const d of dirs) {
      const bx = cx - d[0] * 2.2, bz = cz - d[1] * 2.2;
      postAtKerb(bx, bz, right(d), s.hw, [-d[0], -d[1]], 'H7', 'H7', [0.6, 0.35, 1.0]);
    }
  }
}
for (const e of nodes.values()) {
  const t = e.tags;
  if (!t) continue;
  if (t.traffic_sign === 'city_limit') {
    // The only one in the play area (Av. Fernando Salgueiro Maia) stands ~15 m east of its OSM node: placed by MANUAL.
    count('city_limit node (post placed by hand)');
  }
}
// The OSM give_way nodes in town are all roundabout entries: check they agree with the roundabout rule.
let gwNear = 0, gwAll = 0;
const gwMiss = [];
for (const e of nodes.values()) {
  if (!e.tags || e.tags.highway !== 'give_way') continue;
  const [x, z] = proj(e.lat, e.lon);
  if (!inBox(x, z)) continue;
  gwAll++;
  if (ringEntries.some(([a, b]) => Math.hypot(a - x, b - z) < 14)) gwNear++;
  else gwMiss.push(`${x.toFixed(0)},${z.toFixed(0)}`);
}
stats['osm give_way matched by a roundabout entry'] = `${gwNear}/${gwAll}`;
if (gwMiss.length) stats['osm give_way unmatched at'] = gwMiss.join(' ');

// ------------------------------------------------------------------------------------------------- parking + schools
const ringPts = [];
for (const J of junctions) if (J.arms.some((a) => a.r.ra)) ringPts.push([J.x, J.z]);
for (const a of W.areas) {
  if (a.k !== 'parking') continue;
  const p = a.p.map((v) => v / 10), n = p.length / 2;
  let area = 0, cx = 0, cz = 0;
  for (let i = 0, j = n - 1; i < n; j = i++) { area += p[j * 2] * p[i * 2 + 1] - p[i * 2] * p[j * 2 + 1]; cx += p[i * 2]; cz += p[i * 2 + 1]; }
  area = Math.abs(area) / 2; cx /= n; cz /= n;
  if (area < 250 || !inBox(cx, cz)) continue;
  // The polygon point nearest a street = the entrance side.
  let best = null;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    for (const f of [0, 0.5]) {
      const x = p[i * 2] + (p[j * 2] - p[i * 2]) * f, z = p[i * 2 + 1] + (p[j * 2 + 1] - p[i * 2 + 1]) * f;
      const s = nearestSeg(x, z, 18, (r) => TRAFFIC.has(r.cls) && !r.ra);
      if (s && (!best || s.d < best.s.d)) best = { x, z, s };
    }
  }
  if (!best) { count('parking-no-street'); continue; }
  const { s } = best;
  const qx = s.ax + (s.bx - s.ax) * s.t, qz = s.az + (s.bz - s.az) * s.t;
  const toRoad = norm(qx - best.x, qz - best.z);
  const kerb = Math.max(0, s.d - s.hw);
  // On the kerb line in front of the lot, turned 45° toward the traffic of the near lane.
  const px = qx - toRoad[0] * (s.hw + Math.min(0.7, kerb * 0.5 + 0.4)), pz = qz - toRoad[1] * (s.hw + Math.min(0.7, kerb * 0.5 + 0.4));
  const dNear = [-toRoad[1], toRoad[0]];
  const nf = norm(toRoad[0] - dNear[0], toRoad[1] - dNear[1]);
  post(px, pz, nf, 'H1', 'parking', { minGap: 6 });
}
// No rule for A14 "crianças": none of the school approaches checked on street-level views has one (Escola Secundária,
// EB 2,3 D. José I, EB Prof. Caldeira Alexandre, EB Santo António). The one seen is placed by hand (MANUAL).

// ------------------------------------------------------------------------------------------------- street-name plates
const TYPES = new Set(['Rua', 'Avenida', 'Largo', 'Praça', 'Travessa', 'Beco', 'Estrada', 'Caminho', 'Alameda', 'Urbanização', 'Calçada', 'Praceta', 'Bairro', 'Cais', 'Escadinhas', 'Passeio', 'Jardim', 'Parque']);
const FIX = [[/Barâo/g, 'Barão']];
function plateText(name) {
  let n = name;
  for (const [a, b] of FIX) n = n.replace(a, b);
  n = n.replace(/\bDoutora\b/g, 'Dra.').replace(/\bDoutor\b/g, 'Dr.');
  const words = n.split(/\s+/).filter(Boolean);
  const head = TYPES.has(words[0]) && words.length > 1 ? words.shift() : null;
  const lines = [];
  let cur = '';
  for (const w of words) {
    const t = cur ? cur + ' ' + w : w;
    if (t.length > 15 && cur) { lines.push(cur); cur = w; } else cur = t;
  }
  if (cur) lines.push(cur);
  // Don't leave "de / da / do" dangling at the end of a line.
  for (let i = 0; i < lines.length - 1; i++) {
    const m = lines[i].match(/^(.*) (de|da|do|dos|das|e)$/i);
    if (m && m[1]) { lines[i] = m[1]; lines[i + 1] = m[2] + ' ' + lines[i + 1]; }
  }
  return (head ? [head] : []).concat(lines).map((s) => s.toLocaleUpperCase('pt-PT')).join('|');
}
const names = [], nameIdx = new Map();
const plates = [];
const plateTaken = new Grid(6);
const PLATE_CLS = new Set([...TRAFFIC, 'pedestrian', 'service']);
for (const J of junctions) {
  const seen = new Set();
  for (const X of J.arms) {
    const nm = X.r.name;
    if (!nm || X.r.ra || !PLATE_CLS.has(X.r.cls) || X.len < 8) continue;
    // One plate per street per junction (on the first corner that has a wall).
    if (seen.has(nm)) continue;
    const cross = Math.max(0, ...J.arms.filter((a) => a.ri !== X.ri && a.r.name !== nm).map((a) => a.hw));
    const rr = right(X.u);
    let placed = false;
    for (const sd of [1, -1]) {
      if (placed) break;
      const s = [rr[0] * sd, rr[1] * sd];
      for (const extraAlong of [2.6, 3.8, 5.2]) {
        const along = cross + extraAlong;
        if (along > X.len - 1.5) break;
        const qx = J.x + X.u[0] * along, qz = J.z + X.u[1] * along;
        const hit = rayFacade(qx, qz, s[0], s[1], Math.max(0.3, X.hw - 1.2), X.hw + 7.5);
        if (!hit || hit.el < 1.3) continue;
        const b = buildings[hit.e.bi];
        let y = Math.min(2.55, b.h - 0.95); // clear of the frieze and cornice of a one-storey house
        if (y < 2.3) continue;
        const ex = hit.e.bx - hit.e.ax, ez = hit.e.bz - hit.e.az, el = hit.el;
        let nx = ez / el, nz = -ex / el;
        if (nx * s[0] + nz * s[1] > 0) { nx = -nx; nz = -nz; }
        // On the corner, like the real ones: centred 0.5 m from the end of the wall nearest the junction (clear of
        // the openings), standing 7 cm proud so the corner pilasters and plinths don't swallow it.
        const da = (hit.e.ax - J.x) * X.u[0] + (hit.e.az - J.z) * X.u[1], db = (hit.e.bx - J.x) * X.u[0] + (hit.e.bz - J.z) * X.u[1];
        const [cx0, cz0, tx, tz] = da < db ? [hit.e.ax, hit.e.az, ex / el, ez / el] : [hit.e.bx, hit.e.bz, -ex / el, -ez / el];
        if (Math.min(da, db) > cross + 6 || Math.min(da, db) < cross - 1.5) continue;
        // A shop fascia near the corner (its awning hangs under it): the plate goes above it, between the fascia and
        // the first-floor windows; on a one-storey shop, just under it; else not on this wall.
        const u = da < db ? 0.5 : el - 0.5;
        const fb = fasciaBoxes(b, hit.e.ei, el).filter(([a0, a1]) => u + 0.8 > a0 && u - 0.8 < a1);
        if (fb.length) {
          const top = Math.max(...fb.map((f) => f[3])), bottom = Math.min(...fb.map((f) => f[2]));
          if (top + 0.3 + 0.225 <= b.h - 0.9) { y = top + 0.3; count('plate-above-fascia'); }
          else if (bottom - 0.265 >= 2.05) { y = Math.min(y, bottom - 0.265); count('plate-under-fascia'); }
          else { count('plate-fascia-in-the-way'); continue; }
        }
        const wx = cx0 + tx * 0.5 + nx * 0.07, wz = cz0 + tz * 0.5 + nz * 0.07;
        let clash = false;
        for (const p of plateTaken.near(wx, wz, 2.5)) if (Math.hypot(p.x - wx, p.z - wz) < 2.5 && p.name === nm) clash = true;
        if (clash) { placed = true; break; }
        if (!nameIdx.has(nm)) { nameIdx.set(nm, names.length); names.push(plateText(nm)); }
        const pl = { x: wx, z: wz, y, yaw: yawDeg([nx, nz]), name: nm };
        plates.push(pl);
        plateTaken.add(wx, wz, wx, wz, pl);
        placed = true;
        break;
      }
    }
    if (placed) seen.add(nm);
    count(placed ? 'plate' : 'plate-no-wall');
  }
}

// The crossing signs follow the road lines the game slides onto the measured zebra paint (public/world/zebra-shifts.json,
// src/world/zebraShifts.ts: the same shift, eased to nothing 35 m away), so they stay beside their zebra on the pavement.
if (fs.existsSync(path.join(ROOT, 'public/world/zebra-shifts.json'))) {
  const SH = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/world/zebra-shifts.json'), 'utf8')).list ?? [];
  for (const p of posts) { if (p.s !== 'H7') continue; let mx = 0, mz = 0;
    for (const [x, z, dx, dz] of SH) { const d = Math.hypot(p.x - x, p.z - z); if (d < 35) { const w = 0.5 * (1 + Math.cos((Math.PI * d) / 35)); mx += dx * w; mz += dz * w; } }
    p.x += mx; p.z += mz; }
}

// ------------------------------------------------------------------------------------------------- write
const r1 = (v) => Math.round(v * 10);
if (KEEP_WEST) {   // the town box draws its own (signs.json)
  const west = (q) => !(q.x > -1831 && q.z < 1713);
  for (const L of [posts, plates]) { const k = L.filter(west); L.length = 0; L.push(...k); }
}
const out = {
  v: 1,
  note: 'Street signs (Portuguese RST codes, top to bottom; "a/b" = a on the front, b on the back) and street-name plates; baked by tools/bake-signs.mjs from OSM. x,z in decimetres; yaw in degrees (quad +z normal turned to face the traffic); optional 5th post field = heading of the wall the sign hangs from on a bracket (no pole).',
  region: REGION,
  posts: posts.map((p) => (p.wall === null ? [r1(p.x), r1(p.z), p.yaw, p.s] : [r1(p.x), r1(p.z), p.yaw, p.s, p.wall])),
  plates: plates.map((p) => [r1(p.x), r1(p.z), Math.round(p.y * 100), p.yaw, nameIdx.get(p.name)]),
  names,
  panels: PANELS,
};
fs.writeFileSync(OUT, JSON.stringify(out));
const kinds = {};
for (const p of posts) for (const s of p.s.split(/[+/]/)) kinds[s] = (kinds[s] || 0) + 1;
console.log(`signs.json: ${posts.length} posts, ${plates.length} plates (${names.length} street names), region ${REGION}, ${junctions.length} junctions, ${crossingsSeen} OSM crossings`);
console.log('sign faces by kind:', JSON.stringify(kinds));
console.log('placement:', JSON.stringify(stats));
console.log('bytes', fs.statSync(OUT).size);
