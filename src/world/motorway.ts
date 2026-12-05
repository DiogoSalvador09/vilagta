// The motorways (the A22 to the Ponte Internacional do Guadiana and the A-49 beyond it, world/norte.ts), dressed as
// the reference drives show them (ref-norte/REFERENCE.md §8, KartaView 2021): per carriageway 2 lanes (3 at the merges)
// of 3.5 m between solid edge lines, a 3 m hard shoulder on the right, a narrow strip by the median; a concrete New
// Jersey median between the carriageways; galvanised W-beam guardrails on posts where the verge falls away or the
// cutting's foot comes close, their ends ramped down into the ground; white delineator posts every 50 m. Within 150 m
// of the Ponte the section narrows to its deck's (landmarks/ponteGuadiana.ts: edge lines 0.75 and 6.2 m from the
// median, no hard shoulder), so the lanes run on across the joint.
// OSM draws the A22's carriageways 7-8 m apart: they're pushed apart where they'd overlap (the links joined to them
// come along), until each one's inner edge line is 0.75 m from the median.
import * as THREE from 'three';
import type { Road, World } from './data';

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const smooth = (a: number, b: number, v: number) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

const LANE = 3.5, HARD = 3.0;
/** The Ponte's deck: inner edge line 0.75 m from the median, lanes 5.45 m to the outer one, 0.75 m on to the kerb. */
const DECK_IN = 0.75, DECK_LANES = 5.45, DECK_SH = 0.75;
const NJ_HALF = 0.305;           // the jersey's foot
const TAPER = 150;               // m over which the section widens from the deck's
const LIFT = 0.04;               // the ribbons' (ground/network.ts LIFT default)
const NJ: [number, number][] = [[-0.305, 0], [-0.28, 0.075], [-0.2, 0.33], [-0.075, 0.81], [0.075, 0.81], [0.2, 0.33], [0.28, 0.075], [0.305, 0]];
/** W-beam: 0.31 m of corrugated sheet from 0.405 m up, its two crests bulging 8 cm towards the road. */
const WB: [number, number][] = [];
for (let k = 0; k <= 8; k++) WB.push([-0.04 * (1 + Math.cos((k / 8) * Math.PI * 4)), 0.405 + (0.31 * k) / 8]);

export interface Joint { x: number; z: number }

interface Seg { ri: number; ax: number; az: number; bx: number; bz: number; tx: number; tz: number }

/** Nearest point on another carriageway running the other way (within maxD): segment grid search. */
function partners(cw: Road[]) {
  const segs: Seg[] = [];
  cw.forEach((r, ri) => {
    const p = r.pts, sg = Math.sign(r.oneway);
    for (let i = 0; i + 3 < p.length; i += 2) {
      const dx = p[i + 2] - p[i], dz = p[i + 3] - p[i + 1], L = Math.hypot(dx, dz);
      if (L < 1e-3) continue;
      segs.push({ ri, ax: p[i], az: p[i + 1], bx: p[i + 2], bz: p[i + 3], tx: (dx / L) * sg, tz: (dz / L) * sg });
    }
  });
  const C = 24, grid = new Map<number, Seg[]>(), key = (cx: number, cz: number) => cx * 92821 + cz;
  for (const s of segs) {
    for (let cx = Math.floor((Math.min(s.ax, s.bx) - 20) / C); cx <= Math.floor((Math.max(s.ax, s.bx) + 20) / C); cx++)
      for (let cz = Math.floor((Math.min(s.az, s.bz) - 20) / C); cz <= Math.floor((Math.max(s.az, s.bz) + 20) / C); cz++) {
        const k = key(cx, cz); let l = grid.get(k); if (!l) grid.set(k, (l = [])); l.push(s);
      }
  }
  return (ri: number, x: number, z: number, tx: number, tz: number, maxD: number) => {
    let best: { qx: number; qz: number; d: number; ri: number } | null = null;
    for (const s of grid.get(key(Math.floor(x / C), Math.floor(z / C))) ?? []) {
      if (s.ri === ri || s.tx * tx + s.tz * tz > -0.5) continue;
      const dx = s.bx - s.ax, dz = s.bz - s.az, L2 = dx * dx + dz * dz;
      const t = clamp(((x - s.ax) * dx + (z - s.az) * dz) / L2, 0, 1);
      const qx = s.ax + dx * t, qz = s.az + dz * t, d = Math.hypot(x - qx, z - qz);
      if (d < maxD && (!best || d < best.d)) best = { qx, qz, d, ri: s.ri };
    }
    return best;
  };
}

/** Unit travel direction at point i of a carriageway. */
function tangent(r: Road, i: number): [number, number] {
  const p = r.pts, n = p.length / 2, a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1);
  const dx = p[b * 2] - p[a * 2], dz = p[b * 2 + 1] - p[a * 2 + 1], L = Math.hypot(dx, dz) || 1, sg = Math.sign(r.oneway);
  return [(dx / L) * sg, (dz / L) * sg];
}

/** Where on a road's points (x, z) lies: distance along them, and their unit direction there. */
function project(r: Road, x: number, z: number): { s: number; tx: number; tz: number; L: number } {
  const p = r.pts;
  let acc = 0, best = Infinity, bs = 0, btx = 1, btz = 0;
  for (let i = 0; i + 3 < p.length; i += 2) {
    const ax = p[i], az = p[i + 1], dx = p[i + 2] - ax, dz = p[i + 3] - az, L2 = dx * dx + dz * dz, L = Math.sqrt(L2);
    if (L < 1e-3) continue;
    const t = clamp(((x - ax) * dx + (z - az) * dz) / L2, 0, 1), d = Math.hypot(ax + dx * t - x, az + dz * t - z);
    if (d < best) { best = d; bs = acc + L * t; btx = dx / L; btz = dz / L; }
    acc += L;
  }
  return { s: bs, tx: btx, tz: btz, L: acc };
}

export interface Motorways {
  cw: Road[];
  /** The median by (x, z) on carriageway r heading (tx, tz): the middle between it and the one running the other way
   *  (null where there's none within 16 m). */
  median: (r: Road, x: number, z: number, tx: number, tz: number) => [number, number] | null;
}

/**
 * Sets each motorway carriageway's section (Road.motorway, drawn by roads.ts) and pushes paired ones apart to clear
 * the median. Call before anything reads the roads' points (the beds, the bridges' decks, the road network).
 * The polyline is the middle of the two through lanes: a third or fourth (OSM's lanes, at the merges and the old border
 * plaza) is added on the right, tapering in or out over 90 m where the next piece has fewer and no slip road meets it.
 * Where the pair runs further apart than the jersey needs, the strip by it widens to reach it.
 */
export function dressMotorways(world: World, joints: Joint[]): Motorways {
  const cw = world.roads.filter((r) => r.cls === 'motorway' && r.oneway !== 0 && r.drivable && r.pts.length >= 4);
  const index = new Map(cw.map((r, i) => [r, i]));
  const jt = (x: number, z: number) => { let d = Infinity; for (const j of joints) d = Math.min(d, Math.hypot(x - j.x, z - j.z)); return smooth(0, TAPER, d); };
  /** The two through lanes' width (the deck's within 150 m of the Ponte). */
  const baseW = (x: number, z: number) => lerp(DECK_LANES, 2 * LANE, jt(x, z));
  /** How far the carriageway's line (the middle of its through lanes) should be from the median. */
  const inner = (x: number, z: number) => DECK_IN + baseW(x, z) / 2;

  // ---- push apart: per point, half of what its pair lacks, away from the other carriageway
  const near0 = partners(cw);
  const key = (x: number, z: number) => `${Math.round(x * 20)},${Math.round(z * 20)}`;
  const disp = new Map<string, [number, number]>();
  cw.forEach((r, ri) => {
    const p = r.pts;
    for (let i = 0; i < p.length / 2; i++) {
      const x = p[i * 2], z = p[i * 2 + 1], [tx, tz] = tangent(r, i);
      const q = near0(ri, x, z, tx, tz, 16);
      if (!q || q.d < 0.5) continue;
      const sep = inner(x, z) + inner(q.qx, q.qz);
      if (q.d >= sep) continue;
      const k = (sep - q.d) / 2;
      disp.set(key(x, z), [((x - q.qx) / q.d) * k, ((z - q.qz) / q.d) * k]);
    }
  });
  for (const r of world.roads) {
    const p = r.pts;
    for (let i = 0; i < p.length; i += 2) { const d = disp.get(key(p[i], p[i + 1])); if (d) { p[i] += d[0]; p[i + 1] += d[1]; } }
  }
  const near = partners(cw);
  const median: Motorways['median'] = (r, x, z, tx, tz) => {
    const ri = index.get(r);
    const q = ri === undefined ? null : near(ri, x, z, tx, tz, 16);
    return q ? [(x + q.qx) / 2, (z + q.qz) / 2] : null;
  };

  // ---- the pieces' ends: the lanes each end has (a slip road meeting it keeps its own, else the fewer of the two)
  const travelEnd = (r: Road, end: 0 | 1) => { const p = r.pts, i = (end === 1) === (r.oneway > 0) ? p.length - 2 : 0; return key(p[i], p[i + 1]); };
  const others = new Set<string>();
  for (const r of world.roads) {
    if (index.has(r) || !r.drivable) continue;
    for (let i = 0; i < r.pts.length; i += 2) others.add(key(r.pts[i], r.pts[i + 1]));
  }
  const starts = new Map<string, Road>(), ends = new Map<string, Road>();
  for (const r of cw) { starts.set(travelEnd(r, 0), r); ends.set(travelEnd(r, 1), r); }
  const endLanes = (r: Road, end: 0 | 1) => {
    const k = travelEnd(r, end), nb = end === 0 ? ends.get(k) : starts.get(k);
    return others.has(k) || !nb ? r.lanes : Math.min(r.lanes, nb.lanes);
  };

  // ---- the section
  for (const r of cw) {
    const sg = Math.sign(r.oneway), ri = index.get(r)!;
    const own = Math.max(0, r.lanes - 2), e0 = Math.max(0, endLanes(r, 0) - 2), e1 = Math.max(0, endLanes(r, 1) - 2);
    r.motorway = (x, z) => {
      const P = project(r, x, z), s = sg > 0 ? P.s : P.L - P.s, T = Math.min(90, P.L / 2);
      const extra = Math.min(e0 + (own - e0) * smooth(0, T, s), e1 + (own - e1) * smooth(0, T, P.L - s));
      // the strip by the jersey: out to its foot where the pair runs wider apart (mean of three spots along)
      const tx = P.tx * sg, tz = P.tz * sg, inn = inner(x, z);
      let gap = 0, ng = 0;
      if (!r.bridge) for (const o of [-6, 0, 6]) {
        const q = near(ri, x + tx * o, z + tz * o, tx, tz, 16);
        if (q) { gap += clamp(q.d / 2 - inn, 0, 2.6) * (1 - smooth(2 * inn + 3, 2 * inn + 5.2, q.d)); ng++; }
      }
      gap = ng ? gap / 3 : 0;
      const bw = baseW(x, z), lanes = 2 + extra, sh = lerp(DECK_SH, HARD, jt(x, z));
      const l0 = -bw / 2, l1 = l0 + (bw / 2) * lanes, left = l0 - (DECK_IN - NJ_HALF) - gap, right = l1 + sh;
      return sg > 0 ? [left, l0, l1, right, lanes] : [-right, -l1, -l0, -left, lanes];
    };
    const S = r.motorway(r.pts[0], r.pts[1]);
    r.width = S[3] - S[0];
  }
  console.info(`[motorway] ${cw.length} carriageways, ${disp.size} points pushed apart`);
  return { cw, median };
}

// ------------------------------------------------------------------------------------------------ barriers
class Acc {
  pos: number[] = []; nrm: number[] = []; uv: number[] = []; idx: number[] = [];
  get nv() { return this.pos.length / 3; }
  v(x: number, y: number, z: number, nx: number, ny: number, nz: number, u: number, w: number) { this.pos.push(x, y, z); this.nrm.push(nx, ny, nz); this.uv.push(u, w); return this.nv - 1; }
  /** Quad a-b-c-d, wound to face along (nx, ny, nz). */
  quad(a: number, b: number, c: number, d: number, nx: number, ny: number, nz: number) {
    const P = this.pos;
    const ux = P[b * 3] - P[a * 3], uy = P[b * 3 + 1] - P[a * 3 + 1], uz = P[b * 3 + 2] - P[a * 3 + 2];
    const vx = P[c * 3] - P[a * 3], vy = P[c * 3 + 1] - P[a * 3 + 1], vz = P[c * 3 + 2] - P[a * 3 + 2];
    if ((uy * vz - uz * vy) * nx + (uz * vx - ux * vz) * ny + (ux * vy - uy * vx) * nz >= 0) this.idx.push(a, b, c, a, c, d);
    else this.idx.push(a, c, b, a, d, c);
  }
  geometry(): THREE.BufferGeometry | null {
    if (!this.idx.length) return null;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nrm, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.setIndex(this.idx);
    g.computeBoundingSphere();
    return g;
  }
}

/** A frame along a path: point, outward unit (lateral), ground height, distance along. */
interface Frame { x: number; z: number; ox: number; oz: number; y: number; s: number }

/** Sweep a profile [lateral, up] (clockwise: up its left side, over, down its right) along frames: flat across
 *  each profile segment, smooth along the path. */
function sweepFlat(A: Acc, prof: [number, number][], F: Frame[]) {
  for (let k = 0; k + 1 < prof.length; k++) {
    const [l0, h0] = prof[k], [l1, h1] = prof[k + 1], L = Math.hypot(l1 - l0, h1 - h0) || 1;
    const nl = -(h1 - h0) / L, nh = (l1 - l0) / L;   // the segment's outward normal in the profile plane
    const base = A.nv;
    for (const f of F) {
      const nx = f.ox * nl, ny = nh, nz = f.oz * nl;
      A.v(f.x + f.ox * l0, f.y + h0, f.z + f.oz * l0, nx, ny, nz, f.s / 2, 0);
      A.v(f.x + f.ox * l1, f.y + h1, f.z + f.oz * l1, nx, ny, nz, f.s / 2, L / 2);
    }
    for (let i = 0; i + 1 < F.length; i++) {
      const a = base + i * 2, n = A.nrm;
      A.quad(a, a + 2, a + 3, a + 1, n[a * 3], n[a * 3 + 1], n[a * 3 + 2]);
    }
  }
}
/** Close a swept profile's end at frame f with a flat face looking along (dx, dz): a fan from the profile's middle. */
function capFlat(A: Acc, prof: [number, number][], f: Frame, dx: number, dz: number) {
  let cl = 0, ch = 0;
  for (const [l, h] of prof) { cl += l; ch += h; }
  cl /= prof.length; ch /= prof.length;
  const c = A.v(f.x + f.ox * cl, f.y + ch, f.z + f.oz * cl, dx, 0, dz, 0.5, 0.5);
  const ids = prof.map(([l, h]) => A.v(f.x + f.ox * l, f.y + h, f.z + f.oz * l, dx, 0, dz, 0.5 + l, h));
  for (let k = 0; k < ids.length; k++) {
    const a = ids[k], b = ids[(k + 1) % ids.length];
    // one triangle (the quad's 4th corner repeats the middle)
    A.quad(c, a, b, c, dx, 0, dz);
  }
}

/** Sweep a smooth profile (shared normals across it): the W-beam's sheet. */
function sweepSmooth(A: Acc, prof: [number, number][], F: Frame[], drop?: (i: number) => [number, number]) {
  const base = A.nv, n = prof.length;
  F.forEach((f, i) => {
    const [dl, dy] = drop ? drop(i) : [0, 0];
    for (let k = 0; k < n; k++) {
      const a = prof[Math.max(0, k - 1)], b = prof[Math.min(n - 1, k + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      const nl = -(b[1] - a[1]) / L, nh = (b[0] - a[0]) / L;   // facing the road (-lateral)
      const [l, h] = prof[k];
      A.v(f.x + f.ox * (l + dl), f.y + h + dy, f.z + f.oz * (l + dl), f.ox * nl, nh, f.oz * nl, f.s / 4, k / (n - 1));
    }
  });
  for (let i = 0; i + 1 < F.length; i++) for (let k = 0; k + 1 < n; k++) {
    const a = base + i * n + k, N = A.nrm;
    A.quad(a, a + n, a + n + 1, a + 1, N[a * 3], N[a * 3 + 1], N[a * 3 + 2]);
  }
}
/** A box (posts, delineators): centre on the ground frame f at lateral l, sizes along / up / across. */
function box(A: Acc, f: Frame, tx: number, tz: number, l: number, y0: number, sa: number, h: number, sc: number) {
  const cx = f.x + f.ox * l, cz = f.z + f.oz * l;
  const P = (a: number, c: number, y: number): [number, number, number] => [cx + tx * a * sa / 2 + f.ox * c * sc / 2, y, cz + tz * a * sa / 2 + f.oz * c * sc / 2];
  const faces: [[number, number], [number, number], [number, number], [number, number], [number, number, number]][] = [
    [[1, -1], [1, 1], [1, 1], [1, -1], [tx, 0, tz]], [[-1, 1], [-1, -1], [-1, -1], [-1, 1], [-tx, 0, -tz]],
    [[-1, 1], [1, 1], [1, 1], [-1, 1], [f.ox, 0, f.oz]], [[1, -1], [-1, -1], [-1, -1], [1, -1], [-f.ox, 0, -f.oz]],
  ];
  for (const [a, b, c, d, n] of faces) {
    const i0 = A.v(...P(a[0], a[1], y0), ...n, 0, 0), i1 = A.v(...P(b[0], b[1], y0), ...n, 1, 0);
    const i2 = A.v(...P(c[0], c[1], y0 + h), ...n, 1, 1), i3 = A.v(...P(d[0], d[1], y0 + h), ...n, 0, 1);
    A.quad(i0, i1, i2, i3, ...n);
  }
  const t0 = A.v(...P(-1, -1, y0 + h), 0, 1, 0, 0, 0), t1 = A.v(...P(1, -1, y0 + h), 0, 1, 0, 1, 0), t2 = A.v(...P(1, 1, y0 + h), 0, 1, 0, 1, 1), t3 = A.v(...P(-1, 1, y0 + h), 0, 1, 0, 0, 1);
  A.quad(t0, t1, t2, t3, 0, 1, 0);
}

/** Rows every <= 2 m along a polyline: point, unit direction, right normal, distance. */
type RowPt = { x: number; z: number; tx: number; tz: number; nx: number; nz: number; s: number };
function rows(p: Float32Array, sg: number): RowPt[] {
  const out: RowPt[] = [];
  let acc = 0;
  for (let i = 0; i + 3 < p.length; i += 2) {
    const ax = p[i], az = p[i + 1], dx = p[i + 2] - ax, dz = p[i + 3] - az, L = Math.hypot(dx, dz);
    if (L < 1e-3) continue;
    const tx = dx / L, tz = dz / L, k = Math.max(1, Math.ceil(L / 2));
    for (let j = out.length ? 1 : 0; j <= k; j++) {
      const t = j / k;
      // right of travel: (-tz, tx) for the points' direction (roads.ts / network.ts mitres), flipped when travel runs against them
      out.push({ x: ax + dx * t, z: az + dz * t, tx: tx * sg, tz: tz * sg, nx: -tz * sg, nz: tx * sg, s: acc + L * t });
    }
    acc += L;
  }
  return out;
}

/** Distance (m) from a point to the nearest asphalt of `roads` (negative inside; flat ends), 99 past 30 m. */
export function asphaltDistance(roads: Road[]): (x: number, z: number) => number {
  const CELL = 16, grid = new Map<number, number[]>(), segs: number[] = [];   // ax az bx bz half capA capB
  const ck = (cx: number, cz: number) => cx * 100003 + cz;
  for (const r of roads) for (let i = 0; i + 3 < r.pts.length; i += 2) {
    const s = segs.length / 7, ax = r.pts[i], az = r.pts[i + 1], bx = r.pts[i + 2], bz = r.pts[i + 3], pad = r.width / 2 + 30;
    segs.push(ax, az, bx, bz, r.width / 2, i === 0 ? 1 : 0, i + 4 >= r.pts.length ? 1 : 0);
    for (let cx = Math.floor((Math.min(ax, bx) - pad) / CELL); cx <= Math.floor((Math.max(ax, bx) + pad) / CELL); cx++)
      for (let cz = Math.floor((Math.min(az, bz) - pad) / CELL); cz <= Math.floor((Math.max(az, bz) + pad) / CELL); cz++) {
        const k = ck(cx, cz); let l = grid.get(k); if (!l) grid.set(k, (l = [])); l.push(s);
      }
  }
  return (x, z) => {
    const l = grid.get(ck(Math.floor(x / CELL), Math.floor(z / CELL)));
    let best = 99;
    if (l) for (const s of l) {
      const o = s * 7, ax = segs[o], az = segs[o + 1], dx = segs[o + 2] - ax, dz = segs[o + 3] - az, len = Math.hypot(dx, dz);
      if (len < 1e-3) continue;
      const ux = dx / len, uz = dz / len, px = x - ax, pz = z - az, t = px * ux + pz * uz;
      const lat = Math.abs(-px * uz + pz * ux) - segs[o + 4];
      let d: number;
      if (t < 0 && segs[o + 5]) d = lat > 0 ? Math.hypot(-t, lat) : Math.max(-t, lat);
      else if (t > len && segs[o + 6]) d = lat > 0 ? Math.hypot(t - len, lat) : Math.max(t - len, lat);
      else if (t < 0) d = Math.hypot(px, pz) - segs[o + 4];
      else if (t > len) d = Math.hypot(px - dx, pz - dz) - segs[o + 4];
      else d = lat;
      if (d < best) best = d;
    }
    return best;
  };
}

export interface MotorwayBarriers { group: THREE.Group; collider: { verts: Float32Array; idx: Uint32Array } | null }

/**
 * The jersey median, the guardrails and the delineator posts along the dressed carriageways. `roadY` is the ribbons'
 * own height (a bridge's deck or the ground); `ground` the ground beside them; `land` the land before the roads were
 * bedded into it (world/roadbed.ts: where it falls away the bed is an embankment). `joints` are where the Ponte's own
 * deck (with its own barriers) takes over: guardrails run right up to them.
 */
export function buildMotorwayBarriers(cw: Road[], roadY: (r: Road, x: number, z: number) => number, ground: (x: number, z: number) => number,
  land: (x: number, z: number) => number, joints: Joint[], others: Road[] = []): MotorwayBarriers {
  const conc = new Acc(), steel = new Acc(), white = new Acc(), black = new Acc(), walls = new Acc();
  const near = partners(cw);
  // the other roads' asphalt at grade (ramps joining and leaving, side roads): no guardrail or post on it or within
  // 2 m of it. They ran straight across the on-ramps' merges (the user, 6 Dec: "theres this fence").
  const offRoad = asphaltDistance(others.filter((o) => o.drivable && !o.bridge && !cw.includes(o)));
  const nearJoint = (x: number, z: number) => { let d = Infinity; for (const j of joints) d = Math.min(d, Math.hypot(x - j.x, z - j.z)); return d; };
  // the ends of the OSM bridges' decks (their own parapets): guardrails lead onto them
  const bridgeEnds: Joint[] = [];
  for (const r of cw) if (r.bridge) bridgeEnds.push({ x: r.pts[0], z: r.pts[1] }, { x: r.pts[r.pts.length - 2], z: r.pts[r.pts.length - 1] });
  const nearBridge = (x: number, z: number) => { let d = Infinity; for (const j of bridgeEnds) d = Math.min(d, Math.hypot(x - j.x, z - j.z)); return d; };
  let runs = 0, njLen = 0, grLen = 0;

  cw.forEach((r, ri) => {
    const sg = Math.sign(r.oneway), sec = r.motorway!;
    const R = rows(r.pts, sg);
    if (R.length < 2) return;

    // ---- the jersey median: drawn from the carriageway heading east (or south) of each pair, at the middle between them
    const primary = (t: { tx: number; tz: number }) => t.tx > 0.2 || (Math.abs(t.tx) <= 0.2 && t.tz > 0);
    if (!r.bridge) {
      let run: Frame[] = [];
      const flush = () => {
        if (run.length >= 3) {
          // outward = the median line's own left-of-travel normal, from neighbouring points
          for (let i = 0; i < run.length; i++) {
            const a = run[Math.max(0, i - 1)], b = run[Math.min(run.length - 1, i + 1)], L = Math.hypot(b.x - a.x, b.z - a.z) || 1;
            run[i].ox = -(b.z - a.z) / L; run[i].oz = (b.x - a.x) / L;
          }
          sweepFlat(conc, NJ, run);
          // the precast run's square ends
          const a = run[0], b = run[run.length - 1];
          // (o = (-dz, dx) of the run's direction: back at its start, ahead at its end)
          capFlat(conc, NJ, a, -a.oz, a.ox);
          capFlat(conc, NJ, b, b.oz, -b.ox);
          sweepFlat(walls, [[-0.3, -0.1], [-0.3, 0.85], [0.3, 0.85], [0.3, -0.1]], run);
          njLen += run[run.length - 1].s - run[0].s;
        }
        run = [];
      };
      for (const w of R) {
        if (!primary(w)) { flush(); continue; }
        const S = sec(w.x, w.z), q = near(ri, w.x, w.z, w.tx, w.tz, 16);
        const want = (sg > 0 ? -S[1] : S[2]) + DECK_IN;   // this side's line-to-median distance
        // (as far apart as the strip by it reaches: world/motorway.ts dressMotorways)
        if (!q || cw[q.ri].bridge || q.d > 2 * want + 3) { flush(); continue; }
        const mx = (w.x + q.qx) / 2, mz = (w.z + q.qz) / 2;
        run.push({ x: mx, z: mz, ox: 0, oz: 0, y: Math.min(roadY(r, mx, mz), roadY(cw[q.ri], mx, mz)) + LIFT - 0.02, s: w.s });
      }
      flush();
    }

    // ---- guardrails on the right: along the embankments (the land 6 m out from the edge > 1.5 m under the road) and
    // leading onto the bridges; posts every 4 m; ends ramped down into the ground over 8 m (but not onto a bridge)
    if (r.bridge) return;
    const need = R.map((w) => {
      const S = sec(w.x, w.z), e = sg > 0 ? S[3] : -S[0];   // the ribbon's edge on the right of travel
      const ex = w.x + w.nx * e, ez = w.z + w.nz * e;
      const yR = roadY(r, ex, ez), yO = Math.min(land(w.x + w.nx * (e + 6), w.z + w.nz * (e + 6)), land(w.x + w.nx * (e + 10), w.z + w.nz * (e + 10)));
      // (no embankment where a ramp's asphalt lies within 8 m out: the ground there is its bed, level with this one)
      const bank = yR - yO > 1.5 && offRoad(ex + w.nx * 4, ez + w.nz * 4) > 4;
      return bank || nearJoint(w.x, w.z) < 90 || nearBridge(w.x, w.z) < 40;
    });
    // close gaps under 30 m, drop runs under 24 m
    const step = R.length > 1 ? (R[R.length - 1].s - R[0].s) / (R.length - 1) : 2;
    const fill = Math.round(30 / step), minRun = Math.round(24 / step);
    for (let i = 0; i < need.length;) {
      if (need[i]) { i++; continue; }
      let j = i; while (j < need.length && !need[j]) j++;
      if (i > 0 && j < need.length && j - i < fill) for (let k = i; k < j; k++) need[k] = true;
      i = j;
    }
    // (after the gaps are closed: a merge's opening stays open)
    const blocked = R.map((w) => {
      const S = sec(w.x, w.z), e = (sg > 0 ? S[3] : -S[0]) + 0.5;
      return offRoad(w.x + w.nx * e, w.z + w.nz * e) < 2;
    });
    for (let k = 0; k < need.length; k++) if (blocked[k]) need[k] = false;
    for (let i = 0; i < need.length;) {
      if (!need[i]) { i++; continue; }
      let j = i; while (j < need.length && need[j]) j++;
      if (j - i < minRun) for (let k = i; k < j; k++) need[k] = false;
      i = j;
    }
    let lastDelin = -Infinity;
    for (let i = 0; i < need.length;) {
      if (!need[i]) {
        // no guardrail: a standalone delineator post on the verge every 50 m
        const w = R[i];
        if (w.s - lastDelin >= 50 && !blocked[i]) {
          lastDelin = w.s;
          const S = sec(w.x, w.z), e = (sg > 0 ? S[3] : -S[0]) + 0.7;
          const f: Frame = { x: w.x, z: w.z, ox: w.nx, oz: w.nz, y: ground(w.x + w.nx * e, w.z + w.nz * e) - 0.05, s: w.s };
          box(white, f, w.tx, w.tz, e, f.y, 0.1, 1.05, 0.12);
          box(black, f, w.tx, w.tz, e, f.y + 0.78, 0.104, 0.2, 0.124);
        }
        i++; continue;
      }
      let j = i; while (j < need.length && need[j]) j++;
      const F: Frame[] = [];
      for (let k = i; k < j; k++) {
        const w = R[k], S = sec(w.x, w.z), e = (sg > 0 ? S[3] : -S[0]) + 0.5;
        // frame on the guardrail's face line: lateral = outward (right of travel)
        F.push({ x: w.x + w.nx * e, z: w.z + w.nz * e, ox: w.nx, oz: w.nz, y: roadY(r, w.x + w.nx * (e - 0.5), w.z + w.nz * (e - 0.5)) + LIFT, s: w.s });
      }
      if (F.length >= 2) {
        const len = F[F.length - 1].s - F[0].s;
        const openStart = nearJoint(F[0].x, F[0].z) > 12 && nearBridge(F[0].x, F[0].z) > 12;
        const openEnd = nearJoint(F[F.length - 1].x, F[F.length - 1].z) > 12 && nearBridge(F[F.length - 1].x, F[F.length - 1].z) > 12;
        // the buried ends: the beam drops 0.8 m and flares 1 m out over 8 m
        const drop = (k: number): [number, number] => {
          const s = F[k].s - F[0].s, d = Math.min(openStart ? s : Infinity, openEnd ? len - s : Infinity), t = 1 - smooth(0, 8, d);
          return [t * 1.0, -t * 0.8];
        };
        sweepSmooth(steel, WB, F, drop);   // (one sheet: the steel is double-sided)
        sweepFlat(walls, [[0, -0.1], [0, 0.85]], F);
        for (let k = 0; k < F.length; k++) {
          const s = F[k].s - F[0].s;
          if (Math.abs(s - Math.round(s / 4) * 4) > 1.01 || drop(k)[1] < -0.2) continue;
          const w = R[i + k];
          // a post every 4 m behind the beam, down into the verge's slope
          box(steel, F[k], w.tx, w.tz, 0.16, F[k].y - 1.0, 0.1, 1.82, 0.14);
          if (w.s - lastDelin >= 50) {
            lastDelin = w.s;
            box(white, F[k], w.tx, w.tz, 0.1, F[k].y + 0.73, 0.035, 0.5, 0.13);
            box(black, F[k], w.tx, w.tz, 0.1, F[k].y + 1.08, 0.037, 0.14, 0.132);
          }
        }
        runs++; grLen += len;
      }
      i = j;
    }
  });

  const group = new THREE.Group();
  group.name = 'motorway-barriers';
  const tl = new THREE.TextureLoader(), tex = (f: string, srgb: boolean) => {
    const t = tl.load(`/assets/tex/concrete/${f}.jpg`);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };
  const add = (A: Acc, m: THREE.Material, name: string, shadow: boolean) => {
    const g = A.geometry();
    if (!g) return;
    const mesh = new THREE.Mesh(g, m);
    mesh.name = name; mesh.castShadow = shadow; mesh.receiveShadow = true;
    group.add(mesh);
  };
  // pale precast concrete (#C9C8C2), galvanised steel (#A9AEB0), the delineators' white and black
  add(conc, new THREE.MeshStandardMaterial({ map: tex('color', true), normalMap: tex('normal', false), roughnessMap: tex('rough', false), color: 0xd2d0ca, roughness: 1, metalness: 0 }), 'motorway-jersey', true);
  add(steel, new THREE.MeshStandardMaterial({ color: 0xa9aeb0, roughnessMap: tex('rough', false), roughness: 0.55, metalness: 0.85, side: THREE.DoubleSide }), 'motorway-guardrails', true);
  add(white, new THREE.MeshStandardMaterial({ color: 0xe6e6e1, roughness: 0.55, metalness: 0 }), 'motorway-delineators', true);
  add(black, new THREE.MeshStandardMaterial({ color: 0x161616, roughness: 0.6, metalness: 0 }), 'motorway-delineator-bands', false);
  console.info(`[motorway] jersey ${Math.round(njLen)} m, guardrails ${Math.round(grLen)} m in ${runs} runs`);
  const g = walls.geometry();
  return { group, collider: g ? { verts: Float32Array.from(walls.pos), idx: Uint32Array.from(walls.idx) } : null };
}
