// Asphalt ribbons for drivable roads, one draw call for the whole town. The surface is all in the shader:
// PBR asphalt (ambientCG detail), sun-bleached macro variation, polished tyre tracks, patch repairs,
// sealed cracks, oil drips, manholes and kerb drains, worn paint (centre/edge lines, zebra crossings at
// town junctions) and granite setts for streets OSM tags as cobbled.
// Ways are split into strips at junction vertices so every strip knows how far it is from a junction.
import * as THREE from 'three';
import type { Road, World } from './data';
import type { Terrain } from './ground';
import { patchStandard } from './ground/glsl';
import { analyseNetwork, LIFT, mitres, type Network } from './ground/network';
import { hash01 } from './data';
import { CROSSINGS, GIVE_WAYS } from './ground/osmNodes';

const SETT = /^(sett|cobblestone|unhewn_cobblestone|paving_stones)$/;
const ZEBRA_CLS = new Set(['residential', 'tertiary', 'secondary', 'primary', 'unclassified', 'trunk']);

const nets = new WeakMap<World, Network>();
/** The road network analysis (computed once per world, shared with the kerbs; world/norte.ts has a second world). */
export function roadNetwork(world: World): Network {
  let n = nets.get(world);
  if (!n) nets.set(world, (n = analyseNetwork(world)));
  return n;
}

export function buildRoads(world: World, terrain: Terrain): THREE.Mesh {
  const net = roadNetwork(world);
  const pos: number[] = [], uv: number[] = [], info: number[] = [], info2: number[] = [], info3: number[] = [], idx: number[] = [];
  net.roads.forEach((r, ri) => ribbon(r, ri, net, terrain, pos, uv, info, info2, info3, idx));
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setAttribute('roadInfo', new THREE.Float32BufferAttribute(info, 4));
  geo.setAttribute('roadInfo2', new THREE.Float32BufferAttribute(info2, 4));
  geo.setAttribute('roadInfo3', new THREE.Float32BufferAttribute(info3, 4));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, roadMaterial());
  mesh.receiveShadow = true;
  mesh.name = 'roads';
  const zebras = buildZebras(net, terrain);
  if (zebras) mesh.add(zebras);
  return mesh;
}

// Zebra crossings are their own painted geometry (like the pitch lines in ground/decals.ts), not paint in the road
// shader. The shader painted them per strip (one road between two junctions), in that strip's own across-the-road
// coordinates: every OSM crossing node was copied onto each strip within reach and moved to that strip's junction
// mouth, and on a street mapped as two one-way ways side by side the halves came out at different places and angles
// (by the lighthouse, Rua Dom Pedro V / Dr. Sousa Martins / João de Deus, Diogo 4 Dec: six patches for two crossings,
// then half crossings, then bars that didn't meet). Now each node makes ONE zebra: placed on the strip it lies on
// (nudged out of the junction box), square to it, and as wide as the carriageway there, across every road piece
// side by side, kerb to kerb.
const stripCuts = (p: ArrayLike<number>, net: Network): number[] => {
  const n = p.length / 2, cuts = [0];
  for (let i = 1; i < n - 1; i++) if (net.junctionAt(p[i * 2], p[i * 2 + 1])) cuts.push(i);
  cuts.push(n - 1);
  return cuts;
};
interface Strip { p: ArrayLike<number>; i0: number; i1: number; total: number; w: number; lift: number; zebra: boolean; lo: number; hi: number; box: [number, number, number, number] }
/** Point and unit direction at distance `a` along a strip. */
function stripAt(s: Strip, a: number): [number, number, number, number] {
  const p = s.p; let acc = 0;
  for (let i = s.i0; i < s.i1; i++) {
    const dx = p[i * 2 + 2] - p[i * 2], dz = p[i * 2 + 3] - p[i * 2 + 1], L = Math.hypot(dx, dz);
    if (acc + L >= a || i === s.i1 - 1) { const t = L > 0 ? Math.max(0, Math.min(1, (a - acc) / L)) : 0; return [p[i * 2] + dx * t, p[i * 2 + 1] + dz * t, dx / (L || 1), dz / (L || 1)]; }
    acc += L;
  }
  return [p[s.i0 * 2], p[s.i0 * 2 + 1], 1, 0];
}
const ZEBRA_DEPTH = 4, BAR = 0.5, PITCH = 1.0, KERB_GAP = 0.45;

function buildZebras(net: Network, terrain: Terrain): THREE.Mesh | null {
  const strips: Strip[] = [];
  net.roads.forEach((r) => {
    if (!r.drivable || r.pts.length < 4) return;
    const p = r.pts, cuts = stripCuts(p, net);
    for (let c = 0; c < cuts.length - 1; c++) {
      const i0 = cuts[c], i1 = cuts[c + 1];
      let total = 0, x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
      for (let i = i0; i <= i1; i++) {
        if (i > i0) total += Math.hypot(p[i * 2] - p[i * 2 - 2], p[i * 2 + 1] - p[i * 2 - 1]);
        x0 = Math.min(x0, p[i * 2]); x1 = Math.max(x1, p[i * 2]); z0 = Math.min(z0, p[i * 2 + 1]); z1 = Math.max(z1, p[i * 2 + 1]);
      }
      const js = net.junctionAt(p[i0 * 2], p[i0 * 2 + 1]), je = net.junctionAt(p[i1 * 2], p[i1 * 2 + 1]);
      strips.push({ p, i0, i1, total, w: r.width, lift: LIFT[r.cls] ?? 0.04, zebra: ZEBRA_CLS.has(r.cls) && !r.roundabout && r.width >= 4,
        lo: (js ? js.maxHalf + 0.6 : 0) + ZEBRA_DEPTH / 2 + 0.2, hi: total - (je ? je.maxHalf + 0.6 : 0) - ZEBRA_DEPTH / 2 - 0.2,
        box: [x0 - r.width, z0 - r.width, x1 + r.width, z1 + r.width] });
    }
  });
  // 1. each OSM crossing node -> the strip it lies on (nearest; ties: room clear of the junction boxes, furthest from
  //    the ends, widest; strips shorter than a zebra skipped)
  const best = new Map<number, { s: Strip; d: number; fits: boolean; inner: number; a: number }>();
  for (const s of strips) {
    if (!s.zebra || s.total < ZEBRA_DEPTH + 0.4) continue;
    const fits = s.lo <= s.hi;
    for (const [k, a, d] of nodeHits(CROSSINGS, s.p, s.i0, s.i1, s.w / 2 + 1.5)) {
      const inner = Math.min(a, s.total - a), b = best.get(k);
      const tie = b && Math.abs(d - b.d) <= 0.25;
      if (!b || d < b.d - 0.25 || (tie && fits && !b.fits) || (tie && fits === b.fits && (inner > b.inner + 0.25 || (Math.abs(inner - b.inner) <= 0.25 && s.w > b.s.w))))
        best.set(k, { s, d, fits, inner, a });
    }
  }
  // 2. one zebra per node, square to its strip, across the whole carriageway there
  const onRoad = (x: number, z: number, near: Strip[]): number => {   // road surface lift at (x, z), or -1 off every road
    let lift = -1;
    for (const o of near) {
      const h = nodeHits([x, z], o.p, o.i0, o.i1, o.w / 2 - KERB_GAP)[0];
      if (h) lift = Math.max(lift, o.lift);
    }
    return lift;
  };
  const pos: number[] = [], idx: number[] = [];
  const done: { x: number; z: number; tx: number; tz: number; l: number; r: number }[] = [];
  for (const { s, a } of best.values()) {
    const m = s.lo <= s.hi ? Math.min(s.hi, Math.max(s.lo, a)) : Math.min(s.total - ZEBRA_DEPTH / 2 - 0.2, Math.max(ZEBRA_DEPTH / 2 + 0.2, a));
    const [cx, cz, tx, tz] = stripAt(s, m), nx = -tz, nz = tx;
    // a second node of the same crossing (one per one-way half) lands inside a zebra already laid: skip it
    if (done.some((q) => { const dx = cx - q.x, dz = cz - q.z, al = dx * q.tx + dz * q.tz, la = -dx * q.tz + dz * q.tx; return Math.abs(al) < ZEBRA_DEPTH && la > -q.l - 1 && la < q.r + 1; })) continue;
    const near = strips.filter((o) => cx > o.box[0] - 20 && cx < o.box[2] + 20 && cz > o.box[1] - 20 && cz < o.box[3] + 20);
    let lift = onRoad(cx, cz, near);
    if (lift < 0) continue;
    // walk out to each side along the zebra's centre and both of its ends; stop at the first point off the road
    const reach = (sg: number) => {
      let e = 0;
      for (let u = 0.25; u <= 24; u += 0.25) {
        let ok = true;
        for (const v of [-ZEBRA_DEPTH / 2 + 0.3, 0, ZEBRA_DEPTH / 2 - 0.3]) {
          const L = onRoad(cx + nx * u * sg + tx * v, cz + nz * u * sg + tz * v, near);
          if (L < 0) { ok = false; break; }
          lift = Math.max(lift, L);
        }
        if (!ok) break;
        e = u;
      }
      return e;
    };
    const l = reach(-1), r = reach(1);
    if (l + r < 2.5) continue;
    done.push({ x: cx, z: cz, tx, tz, l, r });
    // bars every PITCH m across, centred on the middle of the carriageway; only whole bars
    const mid = (r - l) / 2, nBars = Math.floor((l + r + PITCH - BAR) / PITCH);
    const first = mid - ((nBars - 1) * PITCH) / 2;
    for (let b = 0; b < nBars; b++) {
      const u0 = first + b * PITCH - BAR / 2, u1 = u0 + BAR;
      const base = pos.length / 3;
      for (const v of [-ZEBRA_DEPTH / 2, 0, ZEBRA_DEPTH / 2]) for (const u of [u0, u1]) {
        const x = cx + nx * u + tx * v, z = cz + nz * u + tz * v;
        pos.push(x, terrain.heightAt(x, z) + lift + 0.012, z);
      }
      for (let k = 0; k < 2; k++) { const q = base + k * 2; idx.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); }   // facing up (N is left of T)
    }
  }
  if (!idx.length) return null;
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.62, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
  // the road shader's paint colour and wear (eroded speckle), so they read as the same paint as the lane lines
  mat.onBeforeCompile = (sh) => patchStandard(sh, /* glsl */ `
void surface() {
  vec2 p = vWp.xz;
  gDx = dFdx(p); gDy = dFdy(p); gFp = max(length(gDx), length(gDy));
  float wear = smoothstep(0.22, 0.62, vn(p * 2.2) * 0.55 + vn(p * 9.0) * 0.3 + 0.25);
  if (wear < 0.35 && gFp < 0.2) discard;
  gAlb = vec3(0.62, 0.61, 0.57) * (0.9 + 0.1 * wear);
  gN = normalize(vNw); gRough = 0.62; gMetal = 0.0;
}`);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true;
  mesh.name = 'zebras';
  return mesh;
}

function ribbon(r: Road, ri: number, net: Network, terrain: Terrain, pos: number[], uv: number[], info: number[], info2: number[], info3: number[], idx: number[]) {
  const p = r.pts, n = p.length / 2;
  if (n < 2) return;
  const half = r.width / 2;
  const lift = LIFT[r.cls] ?? 0.04;
  const marking = r.motorway ? 4 : r.roundabout ? 3 : r.oneway !== 0 || r.lanes < 2 || r.cls === 'service' || r.cls === 'living_street' ? 0 : r.cls === 'residential' || r.cls === 'unclassified' ? 1 : 2;
  const sec = r.motorway;
  const urban = net.urban[ri];
  const sett = r.surface !== null && SETT.test(r.surface);
  const mt = mitres(p);
  // Split points: road ends + interior junction vertices.
  const cuts = stripCuts(p, net);
  for (let c = 0; c < cuts.length - 1; c++) {
    const i0 = cuts[c], i1 = cuts[c + 1];
    let total = 0;
    for (let i = i0 + 1; i <= i1; i++) total += Math.hypot(p[i * 2] - p[i * 2 - 2], p[i * 2 + 1] - p[i * 2 - 1]);
    const js = net.junctionAt(p[i0 * 2], p[i0 * 2 + 1]), je = net.junctionAt(p[i1 * 2], p[i1 * 2 + 1]);
    const seed = hash01(ri * 131 + c * 7 + 1);
    let flags = (urban ? 1 : 0) + (sett ? 8 : 0);
    const cs = js ? js.maxHalf + 0.6 : 0, ce = je ? je.maxHalf + 0.6 : 0;
    // Zebras are geometry now (buildZebras): the shader's zebra slots stay empty. Give-way teeth only where OSM maps
    // give_way/stop.
    const mids: number[] = [];
    let gwS = -1, gwE = -1;
    if (!r.roundabout && !sett) for (const a of nodesOnStrip(GIVE_WAYS, p, i0, i1, half + 3)) {
      const full = r.oneway !== 0 ? 2 : 1;
      if (js && a < cs + 15) gwS = full; else if (je && a > total - ce - 15) gwE = full;
    }
    const m0 = mids[0] ?? -1, m1 = mids[1] ?? -1, m2 = mids[2] ?? -1;
    // both give-way ends in one float (each -1 / 1 / 2 -> code 0 / 1 / 2): frees the slot for a third mid-block zebra
    const gwCode = (g: number) => (g < 0 ? 0 : g), gw = gwCode(gwS) * 3 + gwCode(gwE);
    const base = pos.length / 3;
    // Rows every <= 2 m (the terrain is a 2 m grid), three vertices across (edges + crown).
    let dist = 0, rows = 0;
    const row = (x: number, z: number, ox: number, oz: number) => {
      // a motorway: its own section here, lat in metres (its lanes' and ribbon's edges take the mid-block crossing
      // slots and the width: it has no crossings)
      const S = sec ? sec(x, z) : null;
      for (const s of [-1, 0, 1]) {
        const lat = S ? (s < 0 ? S[0] : s > 0 ? S[3] : 0) : half * s;
        const vx = x + ox * lat, vz = z + oz * lat;
        pos.push(vx, (r.deck ? r.deck(vx, vz) : terrain.heightAt(vx, vz)) + lift, vz);
        uv.push(S ? lat : s, dist);
        info.push(S ? S[3] : r.width, marking, total, S ? S[4] : r.lanes);
        info2.push(cs, ce, flags, seed);
        if (S) info3.push(S[1], S[2], S[0], gw); else info3.push(m0, m1, m2, gw);
      }
      rows++;
    };
    for (let i = i0; i <= i1; i++) {
      const x = p[i * 2], z = p[i * 2 + 1];
      const m = mt[i];
      if (i > i0) {
        const px = p[i * 2 - 2], pz = p[i * 2 - 1], pm = mt[i - 1];
        const len = Math.hypot(x - px, z - pz), n = Math.ceil(len / 2);
        for (let k = 1; k < n; k++) {
          const t = k / n;
          dist += len / n;
          row(px + (x - px) * t, pz + (z - pz) * t, pm.nx * pm.k + (m.nx * m.k - pm.nx * pm.k) * t, pm.nz * pm.k + (m.nz * m.k - pm.nz * pm.k) * t);
        }
        dist += len / n;
      }
      row(x, z, m.nx * m.k, m.nz * m.k);
    }
    for (let i = 0; i < rows - 1; i++) for (let j = 0; j < 2; j++) {
      const a = base + i * 3 + j, b = a + 1, cc = a + 3, d = a + 4;
      idx.push(a, b, cc, b, d, cc);
    }
  }
}

/** [node index, distance along, distance off] for every node (flat x,z list) lying within `maxD` of p[i0..i1]. */
function nodeHits(nodes: readonly number[], p: ArrayLike<number>, i0: number, i1: number, maxD: number): [number, number, number][] {
  const out: [number, number, number][] = [];
  for (let k = 0; k < nodes.length; k += 2) {
    const nx = nodes[k], nz = nodes[k + 1];
    let acc = 0, best = maxD, bestA = -1;
    for (let i = i0; i < i1; i++) {
      const ax = p[i * 2], az = p[i * 2 + 1], dx = p[i * 2 + 2] - ax, dz = p[i * 2 + 3] - az;
      const L2 = dx * dx + dz * dz, L = Math.sqrt(L2);
      const t = L2 > 0 ? Math.max(0, Math.min(1, ((nx - ax) * dx + (nz - az) * dz) / L2)) : 0;
      const d = Math.hypot(ax + dx * t - nx, az + dz * t - nz);
      if (d < best) { best = d; bestA = acc + t * L; }
      acc += L;
    }
    if (bestA >= 0) out.push([k / 2, bestA, best]);
  }
  return out;
}

/** Distances along the polyline p[i0..i1] of every node (flat x,z list) lying within `maxD` of it. */
function nodesOnStrip(nodes: readonly number[], p: ArrayLike<number>, i0: number, i1: number, maxD: number): number[] {
  const out: number[] = [];
  let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
  for (let i = i0; i <= i1; i++) { x0 = Math.min(x0, p[i * 2]); x1 = Math.max(x1, p[i * 2]); z0 = Math.min(z0, p[i * 2 + 1]); z1 = Math.max(z1, p[i * 2 + 1]); }
  for (let k = 0; k < nodes.length; k += 2) {
    const nx = nodes[k], nz = nodes[k + 1];
    if (nx < x0 - maxD || nx > x1 + maxD || nz < z0 - maxD || nz > z1 + maxD) continue;
    let acc = 0, best = maxD, bestA = -1;
    for (let i = i0; i < i1; i++) {
      const ax = p[i * 2], az = p[i * 2 + 1], dx = p[i * 2 + 2] - ax, dz = p[i * 2 + 3] - az;
      const L2 = dx * dx + dz * dz, L = Math.sqrt(L2);
      const t = L2 > 0 ? Math.max(0, Math.min(1, ((nx - ax) * dx + (nz - az) * dz) / L2)) : 0;
      const d = Math.hypot(ax + dx * t - nx, az + dz * t - nz);
      if (d < best) { best = d; bestA = acc + t * L; }
      acc += L;
    }
    if (bestA >= 0) out.push(bestA);
  }
  return out;
}

const ROAD_SURFACE = /* glsl */ `
varying vec4 vRoad; varying vec4 vRoad2; varying vec4 vRoad3; varying vec2 vRuv;

float boxMask(vec2 d, vec2 h, float aa) { vec2 q = abs(d) - h; return 1.0 - smoothstep(-aa, aa, max(q.x, q.y)); }

void surface() {
  vec2 p = vWp.xz;
  gDx = dFdx(p); gDy = dFdy(p); gFp = max(length(gDx), length(gDy));
  float aa = gFp;
  vec3 Ng = normalize(vNw);
  float width = vRoad.x, kind = vRoad.y, total = vRoad.z, lanes = max(vRoad.w, 1.0);
  float cs = vRoad2.x, ce = vRoad2.y, flags = vRoad2.z, seed = vRoad2.w;
  bool kerbed = mod(flags, 2.0) > 0.5;
  bool zs = mod(floor(flags / 2.0), 2.0) > 0.5;
  bool ze = mod(floor(flags / 4.0), 2.0) > 0.5;
  bool sett = mod(floor(flags / 8.0), 2.0) > 0.5;
  float hw = width * 0.5;
  float lat = vRuv.x * hw;                 // metres from the centre line (left +)
  float along = vRuv.y;
  float edgeD = hw - abs(lat);
  // a motorway carriageway (kind 4, world/motorway.ts): lat comes in metres, its ribbon from vRoad3.z to width
  if (kind > 3.5) { lat = vRuv.x; edgeD = min(lat - vRoad3.z, width - lat); }
  // Direction of increasing 'along' in world xz, from screen derivatives (top level only).
  float dax = dFdx(along), day = dFdy(along);
  float det = gDx.x * gDy.y - gDx.y * gDy.x;
  vec2 grad = abs(det) > 1e-12 ? vec2(gDy.y * dax - gDx.y * day, -gDy.x * dax + gDx.x * day) / det : vec2(0.0, 1.0);
  vec2 roadDir = normalize(grad + vec2(1e-7, 0.0));

  vec3 alb; vec2 nrm; float rough; float metal = 0.0;
  float macro = fbm3(p * 0.05);
  // the lanes' span across the ribbon: all of it, but a motorway's (kind 4) between its shoulders
  float lane0 = -hw, lane1 = hw;
  if (kind > 3.5) { lane0 = vRoad3.x; lane1 = vRoad3.y; }
  float laneW = (lane1 - lane0) / lanes;
  float lp = mod(lat - lane0, laneW) - laneW * 0.5;     // position within lane
  float track = exp(-pow((abs(lp) - 0.82) / 0.32, 2.0));
  float centreLane = exp(-pow(lp / 0.45, 2.0));

  if (sett) {
    // Granite setts (~10 cm) in rows across the street, running bond.
    vec2 q = vec2(lat, along) / vec2(0.105, 0.115);
    float row = floor(q.y);
    q.x += 0.5 * mod(row, 2.0) + h12(vec2(row, seed)) * 0.3;
    vec2 id = vec2(floor(q.x), row);
    vec2 f = fract(q) - 0.5;
    vec2 hs = h22(id + seed * 91.0);
    float e = 0.5 - max(abs(f.x), abs(f.y));
    float sAA = gFp / 0.11;
    float stone = smoothstep(0.06 - sAA, 0.06 + sAA, e);
    float far = smoothstep(0.35, 0.9, sAA);
    vec3 granite = mix(vec3(0.13, 0.125, 0.12), vec3(0.24, 0.23, 0.215), hs.x) * (0.85 + 0.3 * h12(id * 3.7));
    vec3 joint = vec3(0.05, 0.047, 0.043);
    float t = clamp((e - 0.06) / 0.2, 0.0, 1.0);
    vec3 nearAlb = mix(joint, granite * mix(0.7, 1.0, t), stone);
    vec2 dir = abs(f.x) > abs(f.y) ? vec2(sign(f.x), 0.0) : vec2(0.0, sign(f.y));
    vec2 nl = dir * 2.0 * (1.0 - t) * 0.12 * stone + (hs - 0.5) * 0.08 * stone;
    vec3 farAlb = mix(vec3(0.17, 0.165, 0.155), joint, 0.15);
    alb = mix(nearAlb, farAlb, far) * (0.85 + 0.3 * macro);
    alb *= 1.0 - 0.15 * track;
    rough = mix(mix(0.95, 0.55 - 0.15 * track, stone), 0.7, far);
    // Road coords -> world: lateral axis is perpendicular to the strip direction.
    nrm = (1.0 - far) * (vec2(-roadDir.y, roadDir.x) * nl.x + roadDir * nl.y);
  } else {
    Det d = detAT(p, 3.2, L_ASPHALT);
    // Sun-bleached Algarve asphalt, darker and smoother in the wheel paths.
    vec3 base = vec3(0.088, 0.087, 0.085) * (0.82 + 0.36 * macro);
    // Older surfaces between resurfacings: broad blotches of greyer, more open aggregate.
    float aged = smoothstep(0.45, 0.75, fbm3(p * 0.11 + seed * 7.0));
    base = mix(base, base * vec3(1.12, 1.1, 1.06), aged);
    alb = base * d.rel;
    rough = mix(0.78, 0.96, d.rough);
    nrm = d.n * 0.7;
    // Tyre paths: rubber-darkened and polished, streaky along the lane.
    float streak = 0.75 + 0.5 * vn(vec2(lat * 6.0, along * 0.08 + seed * 3.0));
    alb *= 1.0 - 0.3 * track * streak; rough -= 0.14 * track;

    // Patch repairs: rectangles of fresher, darker asphalt with sealed seams.
    float cell = floor(along / 9.0);
    float hp = h12(vec2(cell, seed * 53.0 + floor((lat - lane0) / laneW)));
    if (hp < 0.16) {
      float lane = floor((lat - lane0) / laneW);
      float pl = 1.5 + 5.0 * h12(vec2(cell, seed + 3.0));
      vec2 c = vec2((lane + 0.5) * laneW + lane0 + (hp - 0.08) * 4.0, cell * 9.0 + 1.0 + pl * 0.5);
      vec2 hsz = vec2(laneW * (0.25 + 0.2 * h12(vec2(cell, 9.0 + seed))), pl * 0.5);
      vec2 dd = vec2(lat, along) - c;
      float m = boxMask(dd, hsz, aa);
      float seam = boxMask(dd, hsz + 0.05, aa) - m;
      alb = mix(alb, alb * 0.62, m);
      rough = mix(rough, rough - 0.08, m);
      alb = mix(alb, vec3(0.025), seam * 0.85);
      rough = mix(rough, 0.45, seam);
    }
    // Sealed cracks, the way they really run: a wobbling seam along the paving joint near the centre line and
    // occasional transverse cracks, 2-3 cm of dull bitumen. (The old free-form noise "squiggles" read as
    // metre-wide black snakes.) Faded out once a crack is sub-pixel, so they never band at distance.
    float crFade = 1.0 - smoothstep(0.012, 0.035, gFp);
    if (crFade > 0.0) {
      float cz = smoothstep(0.45, 0.65, vn(vec2(along * 0.035, seed * 17.0)));
      float wob = (vn(vec2(along * 0.55, seed * 5.0)) - 0.5) * 0.22 + (vn(vec2(along * 3.1, seed)) - 0.5) * 0.04;
      float seamL = 1.0 - smoothstep(0.012, 0.012 + aa, abs(lat - 0.35 * (seed - 0.5) - wob));
      float tc = floor(along / 6.5);
      float ht = h12(vec2(tc, seed * 29.0 + 4.0));
      float ta = tc * 6.5 + 3.25 + (vn(vec2(lat * 0.9, tc)) - 0.5) * 0.5 + (ht - 0.5) * 2.0;
      float tlen = hw * (0.4 + 0.6 * h12(vec2(tc, seed + 8.0)));
      float seamT = (1.0 - smoothstep(0.01, 0.01 + aa, abs(along - ta))) * step(ht, 0.22) * (1.0 - smoothstep(tlen - 0.3, tlen, abs(lat)));
      float cr = max(seamL * cz, seamT) * crFade;
      alb = mix(alb, alb * 0.45, cr * 0.8);
      rough = mix(rough, 0.55, cr);
    }
    // Oil drips down the middle of each lane.
    float oil = smoothstep(0.58, 0.82, fbm3(p * 0.9 + 4.0)) * centreLane;
    alb *= 1.0 - 0.45 * oil; rough -= 0.3 * oil;
    // Kerbed edges: a gutter band of dust and rubber; open roads crumble into the verge.
    if (kerbed) {
      float g = 1.0 - smoothstep(0.05, 0.5, edgeD);
      alb = mix(alb, alb * 0.75 + vec3(0.03, 0.027, 0.022), g);
      gPuddleBias = 1.0 - smoothstep(0.1, 0.9, edgeD);   // rain runs to the kerb (ground/wet.ts)
    } else {
      float g = 1.0 - smoothstep(0.0, 0.35, edgeD + (vn(p * 2.3) - 0.5) * 0.35);
      alb = mix(alb, vec3(0.16, 0.14, 0.11), g * 0.8);
      rough = mix(rough, 1.0, g);
    }
  }

  // ---- markings ----
  vec3 paint = vec3(0.62, 0.61, 0.57);
  float line = 0.0;
  float a0 = cs > 0.0 ? cs + 4.6 : -1.0;
  float a1 = ce > 0.0 ? total - ce - 4.6 : total + 1.0;
  float runM = smoothstep(a0, a0 + 0.3, along) * (1.0 - smoothstep(a1 - 0.3, a1, along));
  if (kind > 0.5 && kind < 2.5 && !sett) {
    float dash = kind < 1.5 ? step(fract(along / 9.0), 0.36) : 1.0;
    line = max(line, (1.0 - smoothstep(0.06, 0.06 + aa, abs(lat))) * dash * runM);
  }
  if (kind > 1.5 && kind < 2.5 && !sett) {
    float e = abs(abs(lat) - (hw - 0.3));
    line = max(line, (1.0 - smoothstep(0.06, 0.06 + aa, e)) * runM);
  }
  if (kind > 3.5) {
    // a motorway carriageway (as on the Ponte's deck): solid edge lines centred on the lanes' sides, 0.15 m by the
    // median and 0.2 m by the hard shoulder; dashed 0.15 m lines between the lanes, 4 m of every 14
    line = max(line, (1.0 - smoothstep(0.075, 0.075 + aa, abs(lat - lane0))) * runM);
    line = max(line, (1.0 - smoothstep(0.1, 0.1 + aa, abs(lat - lane1))) * runM);
    float k = (lat - lane0) / laneW, kb = floor(k + 0.5);
    float dk = abs(k - kb) * laneW;
    float f = fract(along / 14.0) * 14.0;
    float dash = smoothstep(-aa, aa, f) * (1.0 - smoothstep(4.0 - aa, 4.0 + aa, f));
    if (kb > 0.5 && kb < lanes - 0.5) line = max(line, (1.0 - smoothstep(0.075, 0.075 + aa, dk)) * dash * runM);
  }
  // Zebra crossings: 0.5 m bars across the road, 3.5 m long, just outside the junction box.
  float zebra = 0.0;
  if (zs || ze) {
    float zd = 9.0;
    if (zs) zd = along - (cs + 0.4);
    if (ze && along > total * 0.5) zd = (total - ce - 0.4) - along;
    float inZ = smoothstep(-aa, aa, zd) * (1.0 - smoothstep(3.5 - aa, 3.5 + aa, zd));
    float bars = smoothstep(0.25 + aa, 0.25 - aa, abs(fract(lat / 1.0) - 0.5));
    zebra = inZ * bars * (1.0 - smoothstep(hw - 0.55, hw - 0.45, abs(lat)));
    line = max(line, zebra);
  }
  // Mid-block crossings at their OSM position (4 m deep, centred on the node). (Not on a motorway: its shoulders.)
  for (int i = 0; i < 3; i++) {
    float m = i == 0 ? vRoad3.x : i == 1 ? vRoad3.y : vRoad3.z;
    if (m < 0.0 || kind > 3.5) continue;
    float inZ = 1.0 - smoothstep(2.0 - aa, 2.0 + aa, abs(along - m));
    float bars = smoothstep(0.25 + aa, 0.25 - aa, abs(fract(lat / 1.0) - 0.5));
    line = max(line, inZ * bars * (1.0 - smoothstep(hw - 0.55, hw - 0.45, abs(lat))));
  }
  // Give-way ("dentes de tubarão"): a row of white triangles across the approach lane(s), apex to the driver.
  // (both ends packed in vRoad3.w as start * 3 + end, codes 0 = none / 1 = own lane / 2 = full width; rounded first:
  // a varying arrives a few float steps off)
  float gwP = floor(vRoad3.w + 0.5), gwS = floor((gwP + 0.5) / 3.0), gwE = gwP - gwS * 3.0;
  for (int i = 0; i < 2; i++) {
    float g = i == 0 ? gwS : gwE;
    if (g < 0.5) continue;
    float d = i == 0 ? along - (cs + 0.3) : (total - ce - 0.3) - along;   // 0 at the junction mouth, + towards driver
    float side = i == 0 ? lat : -lat;                                      // drive on the right
    float onLane = g > 1.5 ? 1.0 : smoothstep(0.1, 0.2, side);
    float tq = abs(fract(lat / 0.75) - 0.5) * 2.0;                         // 0 at tooth centre, 1 between teeth
    float tooth = smoothstep(-aa, aa, d) * (1.0 - smoothstep(0.65 * (1.0 - tq) - aa, 0.65 * (1.0 - tq) + aa, d));
    line = max(line, tooth * onLane * (1.0 - smoothstep(hw - 0.35, hw - 0.25, abs(lat))));
  }
  // Worn paint: eroded speckle, gone in the wheel paths.
  float wear = smoothstep(0.22, 0.62, vn(p * 2.2) * 0.55 + vn(p * 9.0) * 0.3 + 0.25 + h12(floor(p * 40.0)) * 0.12);
  line *= wear * (1.0 - 0.55 * track) * mix(0.85, 1.0, macro);
  // Fade with distance a bit so thin lines do not shimmer.
  line *= 1.0 - smoothstep(0.12, 0.5, gFp) * 0.4;
  alb = mix(alb, paint, line);
  rough = mix(rough, 0.62, line);

  // ---- street furniture in the asphalt (none on a motorway) ----
  if (!sett && kind < 3.5) {
    // Manholes: one per ~23 m cell for some cells, in a lane.
    float mc = floor(along / 23.0);
    float hm = h12(vec2(mc, seed * 77.0 + 1.0));
    if (hm < 0.45) {
      float ca = mc * 23.0 + 4.0 + 15.0 * h12(vec2(mc, seed + 2.0));
      float cl = (h12(vec2(mc, seed + 5.0)) - 0.5) * max(width - 2.4, 0.0);
      vec2 dd = vec2(lat - cl, along - ca);
      float r = length(dd);
      if (r < 0.42) {
        float lid = 1.0 - smoothstep(0.31 - aa, 0.31 + aa, r);
        float rim = (1.0 - smoothstep(0.38 - aa, 0.38 + aa, r)) - lid;
        vec2 gq = dd / 0.06;
        float studs = step(0.5, fract(gq.x + 0.25 * step(0.5, fract(gq.y * 0.5)))) * step(0.4, fract(gq.y));
        vec3 iron = vec3(0.055, 0.05, 0.045) * (0.8 + 0.4 * vn(dd * 20.0));
        iron = mix(iron, iron * 1.6, studs * (1.0 - smoothstep(0.1, 0.4, gFp)));
        float ring = 1.0 - smoothstep(0.012, 0.012 + aa, abs(r - 0.31));
        alb = mix(alb, iron, lid); alb = mix(alb, iron * 1.4, rim); alb = mix(alb, vec3(0.01), ring);
        rough = mix(rough, 0.42 - studs * 0.1, lid); rough = mix(rough, 0.55, rim);
        metal = max(lid * 0.55, rim * 0.4);
        nrm = mix(nrm, vec2(0.0), lid + rim);
        nrm += normalize(dd + 1e-5) * ring * 0.3;
      }
    }
    // Kerb drains (sarjetas): grates against the kerb every ~28 m.
    if (kerbed) {
      float dc = floor(along / 28.0);
      float ha = h12(vec2(dc, seed * 31.0 + 9.0));
      if (ha < 0.7) {
        float side = ha < 0.35 ? 1.0 : -1.0;
        vec2 dd = vec2(lat - side * (hw - 0.22), along - (dc * 28.0 + 6.0 + 16.0 * ha));
        float m = boxMask(dd, vec2(0.18, 0.35), aa);
        if (m > 0.0) {
          float slot = smoothstep(0.3, 0.45, abs(fract(dd.y / 0.05) - 0.5));
          vec3 g = mix(vec3(0.004), vec3(0.06, 0.055, 0.05), slot);
          float frame = m - boxMask(dd, vec2(0.15, 0.32), aa);
          g = mix(g, vec3(0.07, 0.065, 0.06), frame);
          alb = mix(alb, g, m); rough = mix(rough, 0.5, m); metal = max(metal, m * 0.5 * slot);
          nrm *= 1.0 - m;
        }
      }
    }
  }

  gAlb = alb;
  gN = perturb(Ng, nrm);
  gRough = clamp(rough, 0.08, 1.0);
  gMetal = metal;
}
`;

function roadMaterial(): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, metalness: 0, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  m.onBeforeCompile = (s) => {
    patchStandard(s, ROAD_SURFACE,
      'attribute vec4 roadInfo;\nattribute vec4 roadInfo2;\nattribute vec4 roadInfo3;\nvarying vec4 vRoad; varying vec4 vRoad2; varying vec4 vRoad3; varying vec2 vRuv;\n',
      'vRoad = roadInfo; vRoad2 = roadInfo2; vRoad3 = roadInfo3; vRuv = uv;\n');
  };
  return m;
}
