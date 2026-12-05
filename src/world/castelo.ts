// O Castelo de Castro Marim, on its hill north of the town: the 13th-century castle (the Order of Christ's first seat,
// 1319) and the walls round the hilltop. Built from OpenStreetMap's outlines, which sit on the Esri / Maxar photo
// within a metre (the castle way 3843715 with its four round towers, the north wall 541697059 with the east bastion,
// the south wall 79428694, the ruins 541700606, the gate node), and Wikimedia Commons photos (data/refs/castelo,
// local only) for the rest:
//  - the hill: only Copernicus' 30 m surface model covers it (IGN's LiDAR stops short), and smoothed it was a round
//    dome. The raw cells show a level top at ~29-30 m with steep sides (north ~30 degrees), and the photos tall walls
//    all round. So: a level courtyard at game y 25.2 (the DGT survey pillar on the SE tower, 41.81 m, minus the pillar
//    and the tower), the walls' foot ~9 m under it, and the hillside down from there onto the old ground in 60 m.
//  - the enclosure walls: a battered rubble scarp, a cordon, the rendered wall over it and a parapet (merlons on the
//    north side), the gatehouse on the west over OSM's gate, a barbican behind it whose floor ramps up to the
//    courtyard's level, and the inner gate (OSM's footway) between the two houses on its east side.
//  - the castle: four walls ~9 m over the courtyard (wall-walks, merlons) between round towers, the SE one the highest
//    with the survey pillar on it; the gate in the south wall (the photos: a pointed arch in ochre ashlar, the arms
//    over it, the 1940 plaque and the name sign beside it, the white bench, the studded doors standing open).
//  - inside: the castle's ochre houses, the Igreja de Santiago, the porch house, the hall with the bleachers (the
//    generic buildings, styled here, standing on the courtyard through castleFloorAt), the ruins' low walls.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { World } from './data';
import type { Terrain } from './ground';
import { phMat } from './landmarks/ref/phTex';

type P = [number, number];

// ------------------------------------------------------------------------------------------------ 2D helpers
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const smooth = (a: number, b: number, v: number) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
function inPoly(p: P[], x: number, z: number): boolean {
  let c = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const [xi, zi] = p[i], [xj, zj] = p[j];
    if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) c = !c;
  }
  return c;
}
function distLoop(p: P[], x: number, z: number): number {
  let d = Infinity;
  for (let i = 0; i < p.length; i++) {
    const [ax, az] = p[i], [bx, bz] = p[(i + 1) % p.length];
    const dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz;
    const t = L2 > 0 ? clamp(((x - ax) * dx + (z - az) * dz) / L2, 0, 1) : 0;
    d = Math.min(d, Math.hypot(x - ax - dx * t, z - az - dz * t));
  }
  return d;
}
function area(p: P[]): number { let s = 0; for (let i = 0; i < p.length; i++) { const [ax, az] = p[i], [bx, bz] = p[(i + 1) % p.length]; s += ax * bz - bx * az; } return s / 2; }
/** Where two lines (point + direction) cross. */
function cross2(a: P, da: P, b: P, db: P): P {
  const den = da[0] * db[1] - da[1] * db[0];
  const t = ((b[0] - a[0]) * db[1] - (b[1] - a[1]) * db[0]) / den;
  return [a[0] + da[0] * t, a[1] + da[1] * t];
}
/** The part of a polygon on one side of the line z = c (Sutherland-Hodgman): `south` keeps z >= c. */
function clipZ(p: P[], c: number, south: boolean): P[] {
  const keep = (q: P) => (south ? q[1] >= c : q[1] <= c);
  const out: P[] = [];
  for (let i = 0; i < p.length; i++) {
    const a = p[i], b = p[(i + 1) % p.length], ka = keep(a), kb = keep(b);
    if (ka) out.push(a);
    if (ka !== kb) { const t = (c - a[1]) / (b[1] - a[1]); out.push([a[0] + (b[0] - a[0]) * t, c]); }
  }
  return out;
}

// ------------------------------------------------------------------------------------------------ the plan (OSM)
/** The enclosure's courtyard (game y; altitude 28.9 m). */
export const PLATEAU = 25.2;
/** The walls' foot outside; the castle's floor; its wall-walks; the outer gate's threshold. */
const FOOT = 16, CFLOOR = PLATEAU + 0.15, WALK = PLATEAU + 9, GY = 22.5;
const TILE = 2.6;     // metres per repeat of the stone textures
const BASE = import.meta.env.BASE_URL;

/** The enclosure's outer face, round: the north wall (541697059's outer line; [1] is where the barbican's inner wall
 *  meets it) and the east bastion, the south wall (79428694's), then the gatehouse's wall (through OSM's gate node)
 *  and the barbican's west wall back up to the north. */
const OUTER: P[] = [
  [-2441.3, -2689], [-2428.5, -2691.87], [-2398.5, -2698.6], [-2352.2, -2704.3], [-2327.7, -2703.4], [-2276.8, -2694],
  [-2266.7, -2690.8], [-2244, -2679], [-2235.9, -2676.6], [-2239.3, -2659.7], [-2246.4, -2661.7],
  [-2252.4, -2647.6], [-2283.7, -2606.6], [-2304.9, -2589.9], [-2325.9, -2580.3], [-2333.7, -2580.6], [-2344.5, -2585.1],
  [-2356.8, -2594.3], [-2385.7, -2628], [-2408.2, -2650.1], [-2427.3, -2666.7],
  [-2442.5, -2660.1],
];
/** Edges (from vertex i) with merlons: the north wall and the barbican's. */
const MERLONS = new Set([0, 1, 2, 3, 4, 20, 21]);
/** The barbican's walls (their inner faces come down to its floor). */
const BARB_EDGES = new Set([0, 20, 21]);
/** OSM's gate (the way up from the town), on edge 20; the gatehouse reaches GATE_IN m inside. */
const GATE: P = [-2432.6, -2664.4], GATE_EDGE = 20, GATE_HALF = 5, GATE_IN = 3;
/** The courtyard (closing along the barbican's inner wall) and the barbican. */
const COURT: P[] = OUTER.slice(1, 21);
const BARB: P[] = [OUTER[0], OUTER[1], OUTER[20], OUTER[21]];
/** The barbican's floor: level with the gate up to ZR0 (the gatehouse's back), up a ramp to the courtyard at ZR1. */
const ZR0 = -2667.2, ZR1 = -2676.2;
const barbY = (z: number) => GY + (PLATEAU - GY) * clamp((ZR0 - z) / (ZR0 - ZR1), 0, 1);
/** The inner gate (z from, to) in the barbican's inner wall, between the two houses OSM has there. */
const INNER_GAP: P = [-2682.8, -2676.6];

const OUT_SIGN = area(OUTER) > 0 ? 1 : -1;
/** An edge's outward normal (away from the courtyard). */
const outN = (a: P, b: P): P => { const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz) || 1; return OUT_SIGN > 0 ? [dz / L, -dx / L] : [-dz / L, dx / L]; };
const EDGE_N = OUTER.map((a, i) => outN(a, OUTER[(i + 1) % OUTER.length]));
const BB = (() => {
  let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
  for (const [x, z] of OUTER) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
  return { x0, x1, z0, z1 };
})();
const gateD = (x: number, z: number) => Math.hypot(x - GATE[0], z - GATE[1]);
/** The ground outside the walls at their foot: up to the gate's threshold at the gate (the way up to it is a ramp
 *  graded into the hill, shapeCastleHill). */
const footAt = (x: number, z: number) => FOOT + (GY - 0.1 - FOOT) * (1 - smooth(2, 9, gateD(x, z)));

/** The castle's four walls' outer faces (OSM 3843715 between its towers): N, E, S, W. */
const CLINES: [P, P][] = [
  [[-2310.9, -2696.2], [-2279.6, -2689]],
  [[-2281.1, -2686.3], [-2289.9, -2659.8]],
  [[-2292.9, -2658.6], [-2319.7, -2668]],
  [[-2320, -2670.9], [-2313, -2694.5]],
];
/** Its towers (OSM's arcs), NW NE SE SW; the SE carries the geodetic pillar. */
const TOWERS: { c: P; top: number; pillar?: boolean }[] = [
  { c: [-2313.4, -2696.8], top: WALK + 2 }, { c: [-2278.6, -2688.0], top: WALK + 2 },
  { c: [-2290.6, -2657.0], top: WALK + 2.5, pillar: true }, { c: [-2322.5, -2668.6], top: WALK + 1.6 },
];
const TOWER_R = 2.7, CWALL = 2.4;
/** The castle's corners (NW NE SE SW) on its outer faces and 2.4 m in, and each wall's inward normal. */
const CASTLE = (() => {
  const dirs: P[] = CLINES.map(([a, b]) => [b[0] - a[0], b[1] - a[1]]);
  let mx = 0, mz = 0; for (const [a] of CLINES) { mx += a[0] / 4; mz += a[1] / 4; }
  const inward = dirs.map(([dx, dz], i): P => {
    const l = Math.hypot(dx, dz), a = CLINES[i][0];
    let nx = -dz / l, nz = dx / l;
    if ((mx - a[0]) * nx + (mz - a[1]) * nz < 0) { nx = -nx; nz = -nz; }
    return [nx, nz];
  });
  const out: P[] = [], inn: P[] = [];
  for (let i = 0; i < 4; i++) {
    const j = (i + 3) % 4;   // corner i: the end of wall j, the start of wall i
    out.push(cross2(CLINES[j][0], dirs[j], CLINES[i][0], dirs[i]));
    const aj: P = [CLINES[j][0][0] + inward[j][0] * CWALL, CLINES[j][0][1] + inward[j][1] * CWALL];
    const ai: P = [CLINES[i][0][0] + inward[i][0] * CWALL, CLINES[i][0][1] + inward[i][1] * CWALL];
    inn.push(cross2(aj, dirs[j], ai, dirs[i]));
  }
  return { out, inn, inward };
})();
/** The castle's gate: this far along its south wall from the SW corner; half its section's width. */
const GS = 9.5, GW = 2.3;

/** The ruins west of the castle (OSM 541700606): their low walls. */
const RUINS: P[] = [[-2348.3, -2663.2], [-2342.9, -2661.6], [-2343.4, -2659.9], [-2332.5, -2656.5], [-2331, -2661.3], [-2322.8, -2658.8], [-2327.3, -2643.9], [-2351.9, -2651.4]];
/** OSM ways drawn here (kept on the map as landmarks). */
const DRAWN = new Set([3843715, 79428694, 541697059, 541700606]);
/** The buildings inside, as the photos show them: walls, eaves height, roof. */
const INSIDE: Record<number, { c: string; h: number; rc: string; k: 'tile' | 'metal' }> = {
  225897020: { c: '#e2b347', h: 4.6, rc: '#a9583a', k: 'tile' },    // the castle's houses (ochre, one floor)
  113598512: { c: '#f3f0e9', h: 6.2, rc: '#ad5f3e', k: 'tile' },    // Igreja de Santiago (white)
  1225898490: { c: '#f3f0e9', h: 5.2, rc: '#ad5f3e', k: 'tile' },
  113598511: { c: '#e2b347', h: 4.2, rc: '#a9583a', k: 'tile' },    // the ochre house with the porch
  113598515: { c: '#d8c8a6', h: 6.8, rc: '#a45a3b', k: 'tile' },    // the hall with the bleachers
  225897167: { c: '#e9e3d6', h: 3.2, rc: '#8e9396', k: 'metal' },
  225897166: { c: '#e2b347', h: 4.4, rc: '#a9583a', k: 'tile' },
  1225898487: { c: '#efe9dc', h: 3.6, rc: '#ad5f3e', k: 'tile' },
  1225898488: { c: '#efe9dc', h: 3.6, rc: '#ad5f3e', k: 'tile' },
};

// ------------------------------------------------------------------------------------------------ for the north
/** The castle's floors where (x, z) is inside its walls (the courtyard, the barbican's ramp, the castle), else null. */
export function castleFloorAt(x: number, z: number): number | null {
  if (x < BB.x0 || x > BB.x1 || z < BB.z0 || z > BB.z1 || !inPoly(OUTER, x, z)) return null;
  if (inPoly(CASTLE.out, x, z)) return CFLOOR;
  return inPoly(BARB, x, z) ? barbY(z) : PLATEAU;
}

/** In the castle's walls or its courtyard (no scrub; the footways under the courtyard go). */
export function inCastleZone(x: number, z: number): boolean {
  if (x < BB.x0 - 3 || x > BB.x1 + 3 || z < BB.z0 - 3 || z > BB.z1 + 3) return false;
  return inPoly(OUTER, x, z) || distLoop(OUTER, x, z) < 3;
}

/** The nearest point of the enclosure's outline: distance, the point, its edge's outward normal. */
function nearest(x: number, z: number) {
  let d = Infinity, cx = 0, cz = 0, k = 0;
  for (let i = 0; i < OUTER.length; i++) {
    const [ax, az] = OUTER[i], [bx, bz] = OUTER[(i + 1) % OUTER.length];
    const dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz;
    const t = L2 > 0 ? clamp(((x - ax) * dx + (z - az) * dz) / L2, 0, 1) : 0;
    const px = ax + dx * t, pz = az + dz * t, e = Math.hypot(x - px, z - pz);
    if (e < d) { d = e; cx = px; cz = pz; k = i; }
  }
  return { d, cx, cz, nx: EDGE_N[k][0], nz: EDGE_N[k][1] };
}

/**
 * The hill under the castle, on the north's ground grid (before anything is laid on it). Inside the walls: under the
 * castle's floors (they cover it, and the 6 m grid can't ramp up against the walls), level with the ground outside.
 * Outside: from the walls' foot down the hillside onto the old ground 60 m out, steep where that is low (north and
 * west), gentle where the hill goes on (east); where the old ground stays high the foot comes up with it.
 */
export function shapeCastleHill(t: Terrain) {
  const R = 60;
  const orig = t.h.slice();
  const at = (x: number, z: number) => {
    const fx = clamp((x - t.box.minx) / t.step, 0, t.nx - 1.001), fz = clamp((z - t.box.minz) / t.step, 0, t.nz - 1.001);
    const i = Math.floor(fx), j = Math.floor(fz), tx = fx - i, tz = fz - j, k = j * t.nx + i;
    return (orig[k] * (1 - tx) + orig[k + 1] * tx) * (1 - tz) + (orig[k + t.nx] * (1 - tx) + orig[k + t.nx + 1] * tx) * tz;
  };
  const i0 = Math.max(0, Math.floor((BB.x0 - R - t.box.minx) / t.step)), i1 = Math.min(t.nx - 1, Math.ceil((BB.x1 + R - t.box.minx) / t.step));
  const j0 = Math.max(0, Math.floor((BB.z0 - R - t.box.minz) / t.step)), j1 = Math.min(t.nz - 1, Math.ceil((BB.z1 + R - t.box.minz) / t.step));
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
    const x = t.box.minx + i * t.step, z = t.box.minz + j * t.step, k = j * t.nx + i;
    const inside = inPoly(OUTER, x, z), nr = nearest(x, z);
    if (!inside && nr.d >= R) continue;
    // outward: away from the outline outside, its edge's normal on it and inside
    let ux = nr.nx, uz = nr.nz;
    if (!inside && nr.d > 0.5) { ux = (x - nr.cx) / nr.d; uz = (z - nr.cz) / nr.d; }
    const toeH = at(nr.cx + ux * R, nr.cz + uz * R);
    const fe = Math.max(footAt(x, z), Math.min(toeH + 4, PLATEAU - 4));
    if (inside || (nr.d < 1 && gateD(x, z) > GATE_HALF + 2)) {
      const floor = inside && inPoly(BARB, x, z) ? barbY(z) : PLATEAU;
      t.h[k] = Math.min(floor - 0.3, fe - 0.8);
      continue;
    }
    const toe = Math.min(fe - 1.5, toeH), s = 1 - nr.d / R;
    const y = fe + (toe - fe) * (1 - s * s);
    t.h[k] = y + (orig[k] - y) * smooth(R * 0.7, R, nr.d);
  }
  // the way up to the gate (OSM's pedestrian way): one even slope from its foot to the threshold, cut into the hill
  const cum = [0];
  for (let i = 1; i < PATH.length; i++) cum.push(cum[i - 1] + Math.hypot(PATH[i][0] - PATH[i - 1][0], PATH[i][1] - PATH[i - 1][1]));
  const total = cum[cum.length - 1];
  const now = (x: number, z: number) => {
    const fx = clamp((x - t.box.minx) / t.step, 0, t.nx - 1.001), fz = clamp((z - t.box.minz) / t.step, 0, t.nz - 1.001);
    const i = Math.floor(fx), j = Math.floor(fz), tx = fx - i, tz = fz - j, k = j * t.nx + i;
    return (t.h[k] * (1 - tx) + t.h[k + 1] * tx) * (1 - tz) + (t.h[k + t.nx] * (1 - tx) + t.h[k + t.nx + 1] * tx) * tz;
  };
  const h0 = now(PATH[0][0], PATH[0][1]), h1 = GY - 0.1;
  const W = 13, pi0 = Math.floor((-2450 - t.box.minx) / t.step), pi1 = Math.ceil((-2400 - t.box.minx) / t.step);
  const pj0 = Math.floor((-2675 - t.box.minz) / t.step), pj1 = Math.ceil((-2600 - t.box.minz) / t.step);
  for (let j = pj0; j <= pj1; j++) for (let i = pi0; i <= pi1; i++) {
    const x = t.box.minx + i * t.step, z = t.box.minz + j * t.step, k = j * t.nx + i;
    if (inPoly(OUTER, x, z)) continue;
    let d = Infinity, s = 0;
    for (let m = 0; m + 1 < PATH.length; m++) {
      const [ax, az] = PATH[m], [bx, bz] = PATH[m + 1], dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz;
      const u = clamp(((x - ax) * dx + (z - az) * dz) / L2, 0, 1), e = Math.hypot(x - ax - dx * u, z - az - dz * u);
      if (e < d) { d = e; s = cum[m] + Math.sqrt(L2) * u; }
    }
    if (d >= W) continue;
    const ramp = h0 + ((h1 - h0) * s) / total;
    t.h[k] += (ramp - t.h[k]) * (1 - smooth(3.5, W, d));
  }
}
/** OSM's pedestrian way up to the gate, from where the town's streets reach it. */
const PATH: P[] = [[-2419.4, -2614.5], [-2421.7, -2621.5], [-2428.8, -2657.3], [-2429.6, -2659], [-2432.6, -2664.4]];

/** The OSM ways drawn here become landmarks (on the map, not extruded); the buildings inside get the photos' look;
 *  the footways inside the walls go (the courtyard is walkable everywhere). */
export function castleTakesOver(world: World) {
  for (const b of world.buildings) {
    if (DRAWN.has(b.id)) { b.landmark = true; continue; }
    const s = INSIDE[b.id];
    if (s) { b.colour = s.c; b.height = s.h; b.levels = 1; b.minHeight = 0; b.roof = { c: s.rc, k: s.k, t: 1, u: 0.25 }; }
  }
  world.roads = world.roads.filter((r) => {
    for (let i = 0; i < r.pts.length; i += 2) if (!inCastleZone(r.pts[i], r.pts[i + 1])) return true;
    return false;
  });
}

// ------------------------------------------------------------------------------------------------ geometry
type Key = 'rubble' | 'render' | 'cwall' | 'ashlar' | 'yard' | 'setts' | 'door' | 'white' | 'dark' | 'sign' | 'plaque' | 'band';
class Geo {
  p: number[] = []; n: number[] = []; u: number[] = [];
  /** A planar polygon (corners in order), turned to face `want`; uv per corner. */
  face(c: THREE.Vector3[], uv: number[][], want?: THREE.Vector3) {
    const nn = c[1].clone().sub(c[0]).cross(c[2].clone().sub(c[0]));
    if (nn.lengthSq() < 1e-10) return;
    nn.normalize();
    let o = c.map((_, i) => i);
    if (want && nn.dot(want) < 0) { o = o.reverse(); nn.negate(); }
    for (let k = 1; k + 1 < o.length; k++) for (const j of [o[0], o[k], o[k + 1]]) {
      this.p.push(c[j].x, c[j].y, c[j].z); this.n.push(nn.x, nn.y, nn.z); this.u.push(uv[j][0], uv[j][1]);
    }
  }
  build(): THREE.BufferGeometry | null {
    if (!this.p.length) return null;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2));
    return g;
  }
}
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const UP = V(0, 1, 0);

/** A box (centre, width along `ax`, height, depth) as non-indexed triangles, stone UVs in metres. */
function box(list: THREE.BufferGeometry[], c: THREE.Vector3, ax: THREE.Vector3, w: number, h: number, d: number) {
  const g = new THREE.BoxGeometry(w, h, d).toNonIndexed();
  const x = ax.clone().setY(0).normalize(), z = x.clone().cross(UP);
  g.applyMatrix4(new THREE.Matrix4().makeBasis(x, UP, z).setPosition(c));
  const pos = g.getAttribute('position'), nor = g.getAttribute('normal'), uv = g.getAttribute('uv');
  for (let i = 0; i < pos.count; i++) {
    const nx = Math.abs(nor.getX(i)), ny = Math.abs(nor.getY(i));
    uv.setXY(i, (nx > 0.7 ? pos.getZ(i) : pos.getX(i)) / TILE, (ny > 0.7 ? pos.getZ(i) : pos.getY(i)) / TILE);
  }
  list.push(g);
}

/** A shape (its x across, y = height) extruded `depth` into a wall from its face at `o` (outward normal `n`). */
function extrude(list: THREE.BufferGeometry[], shape: THREE.Shape, o: THREE.Vector3, n: THREE.Vector3, depth: number) {
  const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 14 }).toNonIndexed();
  const z = n.clone().negate().normalize(), x = UP.clone().cross(z).normalize();
  g.applyMatrix4(new THREE.Matrix4().makeBasis(x, UP, z).setPosition(o));
  const uv = g.getAttribute('uv');
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / TILE, uv.getY(i) / TILE);
  list.push(g);
}

/** A pointed (equilateral) arch's outline in a shape's coordinates: span 2w (+ grow each side), sides up to `spring`. */
function pointedArch(path: THREE.Path, w: number, y0: number, spring: number, grow = 0) {
  const R = 2 * w + grow, cy = y0 + spring, ax = Math.sqrt(R * R - w * w);
  const top = Math.atan2(ax, -w);   // the apex's angle from the right-hand centre
  path.moveTo(-w - grow, y0);
  path.lineTo(-w - grow, cy);
  path.absarc(w, cy, R, Math.PI, top, true);
  path.absarc(-w, cy, R, Math.PI - top, 0, true);
  path.lineTo(w + grow, y0);
}
function roundArch(path: THREE.Path, w: number, y0: number, spring: number) {
  path.moveTo(-w, y0); path.lineTo(-w, y0 + spring);
  path.absarc(0, y0 + spring, w, Math.PI, 0, true);
  path.lineTo(w, y0);
}

// ------------------------------------------------------------------------------------------------ textures
function canvasTex(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void): THREE.CanvasTexture {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}
/** The gate's doors: dark boards, rows of iron studs (the photos). */
const doorTex = () => canvasTex(256, 512, (g) => {
  g.fillStyle = '#2b2320'; g.fillRect(0, 0, 256, 512);
  for (let i = 0; i < 8; i++) {
    const x = i * 32, v = 30 + ((i * 37) % 17);
    g.fillStyle = `rgb(${v + 14},${v + 6},${v})`; g.fillRect(x + 1, 0, 30, 512);
    g.fillStyle = 'rgba(0,0,0,0.5)'; g.fillRect(x, 0, 1.5, 512);
    for (let y = 0; y < 512; y += 7) { g.fillStyle = `rgba(255,240,220,${0.02 + ((x * 13 + y * 7) % 11) / 300})`; g.fillRect(x + 3 + ((y * 5) % 23), y, 2, 5); }
  }
  for (let r = 0; r < 12; r++) for (let i = 0; i < 8; i++) {
    const x = i * 32 + 16, y = 28 + r * 41;
    g.fillStyle = '#121010'; g.beginPath(); g.arc(x, y, 3.6, 0, Math.PI * 2); g.fill();
    g.fillStyle = 'rgba(200,190,170,0.35)'; g.beginPath(); g.arc(x - 1, y - 1, 1.3, 0, Math.PI * 2); g.fill();
  }
});
/** The name sign by the gate (the photos show its title; its small print isn't legible in them, so it stays lines). */
const signTex = () => canvasTex(320, 220, (g) => {
  g.fillStyle = '#f7f6f2'; g.fillRect(0, 0, 320, 220);
  g.strokeStyle = '#2d3b4f'; g.lineWidth = 6; g.strokeRect(8, 8, 304, 204);
  g.fillStyle = '#1d2b44'; g.textAlign = 'center';
  g.font = 'bold 25px Arial'; g.fillText('CASTELO DE', 160, 52); g.fillText('CASTRO MARIM', 160, 84);
  g.fillStyle = 'rgba(29,43,68,0.45)';
  for (let i = 0; i < 4; i++) g.fillRect(40 + (i % 2) * 14, 110 + i * 18, 240 - (i % 2) * 28, 7);
  g.fillStyle = '#2d3b4f'; g.fillRect(8, 184, 304, 28);
});
/** The 1940 plaque (carved, on grey stone), as photographed. */
const plaqueTex = () => canvasTex(512, 200, (g) => {
  g.fillStyle = '#c9c6bf'; g.fillRect(0, 0, 512, 200);
  for (let i = 0; i < 900; i++) { const v = 170 + ((i * 97) % 60); g.fillStyle = `rgba(${v},${v - 4},${v - 10},0.25)`; g.fillRect((i * 131) % 512, (i * 71) % 200, 3, 2); }
  g.fillStyle = '#6d6a63'; g.textAlign = 'center'; g.font = 'bold 30px Georgia';
  ['A HISTÓRIA DESTE', 'CASTELO FOI RECORDADA', 'COM GRATIDÃO PELOS', 'PORTUGUESES DE 1940'].forEach((s, i) => g.fillText(s, 256, 44 + i * 42));
});

// ------------------------------------------------------------------------------------------------ the build
export interface Castelo { group: THREE.Group; collider: { verts: Float32Array; idx: Uint32Array } }

export function buildCastelo(): Castelo {
  const L = new Map<Key, THREE.BufferGeometry[]>();
  const list = (k: Key) => { let l = L.get(k); if (!l) L.set(k, (l = [])); return l; };
  const geo = new Map<Key, Geo>();
  const G = (k: Key) => { let g = geo.get(k); if (!g) geo.set(k, (g = new Geo())); return g; };
  const q = (p: P, y: number) => V(p[0], y, p[1]);

  // ---- the enclosure walls, round their outer face (mitred at the corners, limited at sharp ones)
  const n = OUTER.length;
  const mit = OUTER.map((_, i) => {
    const a = EDGE_N[(i + n - 1) % n], b = EDGE_N[i];
    let mx = a[0] + b[0], mz = a[1] + b[1]; const l = Math.hypot(mx, mz) || 1; mx /= l; mz /= l;
    const c = Math.max(0.35, mx * b[0] + mz * b[1]);
    return [mx / c, mz / c] as P;
  });
  const YC = PLATEAU - 4.2;          // the cordon
  const YP = PLATEAU + 1.1;          // the parapet's top
  const PT = 0.7, BATTER = 0.2;
  let s0 = 0;
  for (let i = 0; i < n; i++) {
    const A = OUTER[i], B = OUTER[(i + 1) % n];
    const len = Math.hypot(B[0] - A[0], B[1] - A[1]);
    const t: P = [(B[0] - A[0]) / len, (B[1] - A[1]) / len], N = EDGE_N[i];
    const floor = (p: P) => (BARB_EDGES.has(i) ? barbY(p[1] - N[1] * PT) : PLATEAU);
    const gs = i === GATE_EDGE ? (GATE[0] - A[0]) * t[0] + (GATE[1] - A[1]) * t[1] : -99;
    // pieces of <= 4 m, leaving the gatehouse out of its edge
    const spans: [number, number][] = i === GATE_EDGE ? [[0, gs - GATE_HALF], [gs + GATE_HALF, len]] : [[0, len]];
    for (const [u0, u1] of spans) {
      const k = Math.max(1, Math.ceil((u1 - u0) / 4));
      for (let m = 0; m < k; m++) {
        const ua = u0 + ((u1 - u0) * m) / k, ub = u0 + ((u1 - u0) * (m + 1)) / k;
        const offA: P = ua < 1e-6 ? mit[i] : N, offB: P = ub > len - 1e-6 ? mit[(i + 1) % n] : N;
        const pa: P = [A[0] + t[0] * ua, A[1] + t[1] * ua], pb: P = [A[0] + t[0] * ub, A[1] + t[1] * ub];
        const sa = s0 + ua, sb = s0 + ub;
        const ya = footAt(pa[0], pa[1]) - 2.5, yb = footAt(pb[0], pb[1]) - 2.5;
        const out = V(N[0], 0, N[1]);
        const at = (p: P, off: P, o: number, y: number) => V(p[0] + off[0] * o, y, p[1] + off[1] * o);
        // the scarp, battered out at its foot, and the cordon over it
        const fa = Math.min(ya, YC), fb = Math.min(yb, YC);
        if (fa < YC - 0.3 || fb < YC - 0.3) {
          G('rubble').face([at(pa, offA, BATTER * (YC - fa), fa), at(pb, offB, BATTER * (YC - fb), fb), at(pb, offB, 0, YC), at(pa, offA, 0, YC)],
            [[sa / TILE, fa / TILE], [sb / TILE, fb / TILE], [sb / TILE, YC / TILE], [sa / TILE, YC / TILE]], out);
          const ring = [[0, -0.13], [0.12, -0.08], [0.17, 0], [0.12, 0.08], [0, 0.13]];
          for (let r = 0; r + 1 < ring.length; r++) {
            const [o0, y0] = ring[r], [o1, y1] = ring[r + 1];
            G('ashlar').face([at(pa, offA, o0, YC + y0), at(pb, offB, o0, YC + y0), at(pb, offB, o1, YC + y1), at(pa, offA, o1, YC + y1)],
              [[sa / 0.8, 0], [sb / 0.8, 0], [sb / 0.8, 0.3], [sa / 0.8, 0.3]], out);
          }
        }
        // the rendered wall up to the parapet's top, the top, the inner face down to the courtyard / barbican
        const wa = Math.max(YC, ya), wb = Math.max(YC, yb);
        G('render').face([at(pa, offA, 0, wa), at(pb, offB, 0, wb), at(pb, offB, 0, YP), at(pa, offA, 0, YP)],
          [[sa / TILE, wa / TILE], [sb / TILE, wb / TILE], [sb / TILE, YP / TILE], [sa / TILE, YP / TILE]], out);
        G('render').face([at(pa, offA, 0, YP), at(pb, offB, 0, YP), at(pb, offB, -PT, YP), at(pa, offA, -PT, YP)],
          [[sa / TILE, 0], [sb / TILE, 0], [sb / TILE, PT / TILE], [sa / TILE, PT / TILE]], UP);
        const ia = floor(pa) - 0.5, ib = floor(pb) - 0.5;
        G('render').face([at(pa, offA, -PT, ia), at(pb, offB, -PT, ib), at(pb, offB, -PT, YP), at(pa, offA, -PT, YP)],
          [[sa / TILE, ia / TILE], [sb / TILE, ib / TILE], [sb / TILE, YP / TILE], [sa / TILE, YP / TILE]], out.clone().negate());
      }
    }
    if (MERLONS.has(i)) for (let u = 1.6; u < len - 1.6; u += 2.75) {
      if (Math.abs(u - gs) < GATE_HALF + 1) continue;
      box(list('render'), V(A[0] + t[0] * u - N[0] * PT / 2, YP + 0.38, A[1] + t[1] * u - N[1] * PT / 2), V(t[0], 0, t[1]), 1.75, 0.76, PT);
    }
    s0 += len;
  }

  // ---- the courtyard, and the barbican's floor (level, ramp, level: each band planar)
  const flat = (poly: P[], y: (z: number) => number) => {
    if (poly.length < 3) return;
    const tri = THREE.ShapeUtils.triangulateShape(poly.map(([x, z]) => new THREE.Vector2(x, z)), []);
    for (const [a, b, c] of tri) G('yard').face([a, b, c].map((j) => q(poly[j], y(poly[j][1]))), [a, b, c].map((j) => [poly[j][0] / 4, poly[j][1] / 4]), UP);
  };
  flat(COURT, () => PLATEAU);
  flat(clipZ(BARB, ZR0, true), () => GY);
  flat(clipZ(clipZ(BARB, ZR0, false), ZR1, true), barbY);
  flat(clipZ(BARB, ZR1, false), () => PLATEAU);
  // the barbican's inner wall: a parapet over the courtyard, a wall over the ramp, the inner gate through it
  {
    const a = OUTER[20], b = OUTER[1], len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const t: P = [(b[0] - a[0]) / len, (b[1] - a[1]) / len];
    const west: P = t[1] < 0 ? [t[1], -t[0]] : [-t[1], t[0]];   // into the barbican
    const W = V(west[0], 0, west[1]), TH = 0.8, top = PLATEAU + 1.0;
    const gapU = INNER_GAP.map((z) => (z - a[1]) / t[1]).sort((x, y) => x - y);
    for (const [u0, u1] of [[0, gapU[0]], [gapU[1], len]] as [number, number][]) {
      const k = Math.max(1, Math.ceil((u1 - u0) / 3));
      for (let m = 0; m < k; m++) {
        const ua = u0 + ((u1 - u0) * m) / k, ub = u0 + ((u1 - u0) * (m + 1)) / k;
        const pa: P = [a[0] + t[0] * ua, a[1] + t[1] * ua], pb: P = [a[0] + t[0] * ub, a[1] + t[1] * ub];
        const wa: P = [pa[0] + west[0] * TH, pa[1] + west[1] * TH], wb: P = [pb[0] + west[0] * TH, pb[1] + west[1] * TH];
        const ya = barbY(wa[1]) - 0.5, yb = barbY(wb[1]) - 0.5;
        G('render').face([q(pa, PLATEAU - 0.2), q(pb, PLATEAU - 0.2), q(pb, top), q(pa, top)], [[ua / TILE, 0], [ub / TILE, 0], [ub / TILE, 1.2 / TILE], [ua / TILE, 1.2 / TILE]], W.clone().negate());
        G('render').face([q(wa, ya), q(wb, yb), q(wb, top), q(wa, top)], [[ua / TILE, ya / TILE], [ub / TILE, yb / TILE], [ub / TILE, top / TILE], [ua / TILE, top / TILE]], W);
        G('render').face([q(pa, top), q(pb, top), q(wb, top), q(wa, top)], [[ua / TILE, 0], [ub / TILE, 0], [ub / TILE, TH / TILE], [ua / TILE, TH / TILE]], UP);
      }
      // its ends at the inner gate
      for (const u of [u0, u1]) {
        if (u <= 1e-6 || u >= len - 1e-6) continue;
        const p: P = [a[0] + t[0] * u, a[1] + t[1] * u], wp: P = [p[0] + west[0] * TH, p[1] + west[1] * TH];
        const dir = u === u1 ? V(t[0], 0, t[1]) : V(-t[0], 0, -t[1]);
        G('render').face([q(p, PLATEAU - 0.2), q(wp, barbY(wp[1]) - 0.2), q(wp, top), q(p, top)], [[0, 0], [TH / TILE, 0], [TH / TILE, 1.2 / TILE], [0, 1.2 / TILE]], dir);
      }
    }
  }

  // ---- the gatehouse over OSM's gate: the arch through it at the threshold, five small windows over it, merlons
  {
    const A = OUTER[GATE_EDGE], B = OUTER[(GATE_EDGE + 1) % n], N = EDGE_N[GATE_EDGE];
    const len = Math.hypot(B[0] - A[0], B[1] - A[1]), t: P = [(B[0] - A[0]) / len, (B[1] - A[1]) / len];
    const g = (GATE[0] - A[0]) * t[0] + (GATE[1] - A[1]) * t[1];
    const c: P = [A[0] + t[0] * g, A[1] + t[1] * g];
    const nv = V(N[0], 0, N[1]), yb = FOOT - 2.5, top = PLATEAU + 6.4;
    const o = V(c[0] + N[0] * 0.6, 0, c[1] + N[1] * 0.6);
    const sh = new THREE.Shape();
    sh.moveTo(-GATE_HALF, yb); sh.lineTo(GATE_HALF, yb); sh.lineTo(GATE_HALF, top); sh.lineTo(-GATE_HALF, top); sh.lineTo(-GATE_HALF, yb);
    const hole = new THREE.Path(); roundArch(hole, 1.5, GY, 2.6); hole.lineTo(-1.5, GY);
    sh.holes.push(hole);
    extrude(list('render'), sh, o, nv, GATE_IN + 0.6);
    // the ashlar ring round the arch, a touch proud of the face
    const ring = new THREE.Shape();
    ring.moveTo(-2.05, GY); ring.lineTo(-2.05, GY + 2.6); ring.absarc(0, GY + 2.6, 2.05, Math.PI, 0, true);
    ring.lineTo(2.05, GY); ring.lineTo(1.5, GY); ring.lineTo(1.5, GY + 2.6); ring.absarc(0, GY + 2.6, 1.5, 0, Math.PI, false);
    ring.lineTo(-1.5, GY); ring.lineTo(-2.05, GY);
    extrude(list('ashlar'), ring, o.clone().addScaledVector(nv, 0.07), nv, 0.08);
    const x = UP.clone().cross(nv.clone().negate()).normalize();
    for (let k = -2; k <= 2; k++) {
      const p = o.clone().addScaledVector(x, k * 1.45).addScaledVector(UP, PLATEAU + 5.0).addScaledVector(nv, 0.02);
      box(list('white'), p, x, 0.78, 0.92, 0.04);
      box(list('dark'), p.clone().addScaledVector(nv, 0.025), x, 0.56, 0.7, 0.03);
    }
    for (const k of [-3.9, -1.3, 1.3, 3.9]) box(list('render'), o.clone().addScaledVector(x, k).addScaledVector(nv, -0.35).setY(top + 0.4), x, 1.4, 0.8, 0.7);
    // the passage's floor (setts), out onto the path and in to the barbican
    const f0 = o.clone().addScaledVector(nv, 0.9), f1 = o.clone().addScaledVector(nv, -(GATE_IN + 0.6));
    const y = GY + 0.08;
    G('setts').face([f0.clone().addScaledVector(x, -1.5).setY(y), f0.clone().addScaledVector(x, 1.5).setY(y), f1.clone().addScaledVector(x, 1.5).setY(y), f1.clone().addScaledVector(x, -1.5).setY(y)],
      [[0, 0], [2.5, 0], [2.5, 4.3], [0, 4.3]], UP);
  }

  // ---- the castle: its walls between the corners, split round the gate in the south wall
  const { out: cOut, inn: cIn, inward } = CASTLE;
  const S0 = cOut[3], S1 = cOut[2];   // SW, SE
  const sLen = Math.hypot(S1[0] - S0[0], S1[1] - S0[1]), sT: P = [(S1[0] - S0[0]) / sLen, (S1[1] - S0[1]) / sLen];
  const lerpP = (a: P, b: P, f: number): P => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
  const wallPrism = (o0: P, o1: P, i0: P, i1: P, inw: P, sA: number) => {
    const outV = V(-inw[0], 0, -inw[1]), y0 = PLATEAU - 0.6, y1 = WALK, p1 = WALK + 1.0;
    const Lw = Math.hypot(o1[0] - o0[0], o1[1] - o0[1]), sB = sA + Lw;
    G('cwall').face([q(o0, y0), q(o1, y0), q(o1, y1), q(o0, y1)], [[sA / TILE, y0 / TILE], [sB / TILE, y0 / TILE], [sB / TILE, y1 / TILE], [sA / TILE, y1 / TILE]], outV);
    G('rubble').face([q(i0, y0), q(i1, y0), q(i1, y1), q(i0, y1)], [[sA / TILE, y0 / TILE], [sB / TILE, y0 / TILE], [sB / TILE, y1 / TILE], [sA / TILE, y1 / TILE]], outV.clone().negate());
    G('rubble').face([q(o0, y1), q(o1, y1), q(i1, y1), q(i0, y1)], [[o0[0] / TILE, o0[1] / TILE], [o1[0] / TILE, o1[1] / TILE], [i1[0] / TILE, i1[1] / TILE], [i0[0] / TILE, i0[1] / TILE]], UP);
    // the parapet on the outer edge, merlons on it
    const pi0: P = [o0[0] + inw[0] * 0.6, o0[1] + inw[1] * 0.6], pi1: P = [o1[0] + inw[0] * 0.6, o1[1] + inw[1] * 0.6];
    G('cwall').face([q(o0, y1), q(o1, y1), q(o1, p1), q(o0, p1)], [[sA / TILE, y1 / TILE], [sB / TILE, y1 / TILE], [sB / TILE, p1 / TILE], [sA / TILE, p1 / TILE]], outV);
    G('cwall').face([q(pi0, y1), q(pi1, y1), q(pi1, p1), q(pi0, p1)], [[sA / TILE, 0], [sB / TILE, 0], [sB / TILE, 1 / TILE], [sA / TILE, 1 / TILE]], outV.clone().negate());
    G('cwall').face([q(o0, p1), q(o1, p1), q(pi1, p1), q(pi0, p1)], [[sA / TILE, 0], [sB / TILE, 0], [sB / TILE, 0.6 / TILE], [sA / TILE, 0.6 / TILE]], UP);
    const tv = V((o1[0] - o0[0]) / Lw, 0, (o1[1] - o0[1]) / Lw);
    for (let u = 1.4; u < Lw - 1.4; u += 2.6) box(list('cwall'),V(o0[0] + tv.x * u + inw[0] * 0.3, p1 + 0.35, o0[1] + tv.z * u + inw[1] * 0.3), tv, 1.7, 0.7, 0.6);
  };
  for (let i = 0; i < 4; i++) {
    const a = cOut[i], b = cOut[(i + 1) % 4], ia = cIn[i], ib = cIn[(i + 1) % 4], inw = inward[i];
    if (i !== 2) { wallPrism(a, b, ia, ib, inw, 0); continue; }
    // the south wall runs SE -> SW: round the gate (measured from SW)
    const fA = (sLen - GS - GW) / sLen, fB = (sLen - GS + GW) / sLen;
    wallPrism(a, lerpP(a, b, fA), ia, lerpP(ia, ib, fA), inw, 0);
    wallPrism(lerpP(a, b, fB), b, lerpP(ia, ib, fB), ib, inw, fB * sLen);
  }
  // the gate section: the wall with its pointed arch through it, the ashlar round it, the arms over it
  {
    const gc: P = [S0[0] + sT[0] * GS, S0[1] + sT[1] * GS];
    const gOut = V(-inward[2][0], 0, -inward[2][1]);
    const o = V(gc[0], 0, gc[1]);
    const sh = new THREE.Shape();
    sh.moveTo(-GW, PLATEAU - 0.6); sh.lineTo(GW, PLATEAU - 0.6); sh.lineTo(GW, WALK); sh.lineTo(-GW, WALK); sh.lineTo(-GW, PLATEAU - 0.6);
    const hole = new THREE.Path(); pointedArch(hole, 1.15, CFLOOR, 2.6); hole.lineTo(-1.15, CFLOOR);
    sh.holes.push(hole);
    extrude(list('cwall'), sh, o, gOut, CWALL);
    const t = V(sT[0], 0, sT[1]);
    // its parapet, a merlon, and the wall-walk over the gate
    box(list('cwall'), o.clone().addScaledVector(gOut, -0.3).setY(WALK + 0.5), t, GW * 2, 1.0, 0.6);
    box(list('cwall'), o.clone().addScaledVector(gOut, -0.3).setY(WALK + 1.35), t, 1.7, 0.7, 0.6);
    const right = UP.clone().cross(gOut).normalize();   // to the right, facing the gate from outside
    const w0 = o.clone().addScaledVector(right, -GW), w1 = o.clone().addScaledVector(right, GW);
    G('rubble').face([w0.clone().setY(WALK), w1.clone().setY(WALK), w1.clone().addScaledVector(gOut, -CWALL).setY(WALK), w0.clone().addScaledVector(gOut, -CWALL).setY(WALK)],
      [[0, 0], [GW * 2 / TILE, 0], [GW * 2 / TILE, CWALL / TILE], [0, CWALL / TILE]], UP);
    // ashlar: the jambs and voussoirs round the opening
    const ring = new THREE.Shape();
    pointedArch(ring, 1.15, CFLOOR, 2.6, 0.5);
    ring.lineTo(1.15, CFLOOR);
    const R = 2.3, cy = CFLOOR + 2.6, ax = Math.sqrt(R * R - 1.15 * 1.15), topA = Math.atan2(ax, -1.15);
    ring.lineTo(1.15, cy); ring.absarc(-1.15, cy, R, 0, Math.PI - topA, false); ring.absarc(1.15, cy, R, topA, Math.PI, false);
    ring.lineTo(-1.15, CFLOOR); ring.lineTo(-1.65, CFLOOR);
    extrude(list('ashlar'), ring, o.clone().addScaledVector(gOut, 0.06), gOut, 0.07);
    // the royal arms in their frame, the inscription panel under it (~2 m over the apex)
    const fr = new THREE.Shape(); fr.moveTo(-0.62, CFLOOR + 5.6); fr.lineTo(0.62, CFLOOR + 5.6); fr.lineTo(0.62, CFLOOR + 7.1); fr.lineTo(0, CFLOOR + 7.45); fr.lineTo(-0.62, CFLOOR + 7.1); fr.lineTo(-0.62, CFLOOR + 5.6);
    extrude(list('ashlar'), fr, o.clone().addScaledVector(gOut, 0.07), gOut, 0.08);
    const shield = new THREE.Shape();
    shield.moveTo(-0.36, CFLOOR + 6.95); shield.lineTo(0.36, CFLOOR + 6.95); shield.lineTo(0.36, CFLOOR + 6.3);
    shield.absarc(0, CFLOOR + 6.3, 0.36, 0, Math.PI, true); shield.lineTo(-0.36, CFLOOR + 6.95);
    extrude(list('ashlar'), shield, o.clone().addScaledVector(gOut, 0.13), gOut, 0.07);
    const panel = new THREE.Shape(); panel.moveTo(-0.55, CFLOOR + 4.85); panel.lineTo(0.55, CFLOOR + 4.85); panel.lineTo(0.55, CFLOOR + 5.5); panel.lineTo(-0.55, CFLOOR + 5.5); panel.lineTo(-0.55, CFLOOR + 4.85);
    extrude(list('ashlar'), panel, o.clone().addScaledVector(gOut, 0.1), gOut, 0.1);
    // the name sign and the 1940 plaque to the right of the gate, the white bench under them
    const sgn = new THREE.PlaneGeometry(0.82, 0.56).toNonIndexed();
    sgn.applyMatrix4(new THREE.Matrix4().makeBasis(right, UP, gOut).setPosition(o.clone().addScaledVector(right, 2.2).addScaledVector(gOut, 0.04).setY(CFLOOR + 2.05)));
    list('sign').push(sgn);
    const plq = new THREE.PlaneGeometry(1.5, 0.6).toNonIndexed();
    plq.applyMatrix4(new THREE.Matrix4().makeBasis(right, UP, gOut).setPosition(o.clone().addScaledVector(right, 3.55).addScaledVector(gOut, 0.05).setY(CFLOOR + 2.2)));
    list('plaque').push(plq);
    box(list('white'), o.clone().addScaledVector(right, 2.75).addScaledVector(gOut, 0.32).setY(CFLOOR + 0.38), right, 2.3, 0.76, 0.6);
    // the doors, open: each leaf folded back against its side of the passage
    for (const side of [-1, 1]) {
      const leaf = new THREE.BoxGeometry(0.09, 3.9, 1.12).toNonIndexed();
      const c = o.clone().addScaledVector(right, side * (1.15 - 0.06)).addScaledVector(gOut, -0.75).setY(CFLOOR + 1.95);
      leaf.applyMatrix4(new THREE.Matrix4().makeBasis(right, UP, gOut).setPosition(c));
      const uv = leaf.getAttribute('uv'), nor = leaf.getAttribute('normal');
      for (let k = 0; k < uv.count; k++) if (Math.abs(nor.getX(k) * right.x + nor.getZ(k) * right.z) < 0.5) uv.setXY(k, uv.getX(k) * 0.1, uv.getY(k));
      list('door').push(leaf);
    }
    // setts through the passage and out in front
    const f0 = o.clone().addScaledVector(gOut, 3.2), f1 = o.clone().addScaledVector(gOut, -CWALL);
    const y = CFLOOR + 0.04;
    G('setts').face([f0.clone().addScaledVector(right, -1.6).setY(y), f0.clone().addScaledVector(right, 1.6).setY(y), f1.clone().addScaledVector(right, 1.6).setY(y), f1.clone().addScaledVector(right, -1.6).setY(y)],
      [[0, 0], [2.7, 0], [2.7, 4.7], [0, 4.7]], UP);
  }
  // the castle's own floor (setts, as in the photos of its yard)
  {
    const tri = THREE.ShapeUtils.triangulateShape(cIn.map(([x, z]) => new THREE.Vector2(x, z)), []);
    for (const [a, b, c] of tri) G('setts').face([a, b, c].map((k) => q(cIn[k], CFLOOR)), [a, b, c].map((k) => [cIn[k][0] / 1.2, cIn[k][1] / 1.2]), UP);
  }
  // the towers: battered round their foot, a parapet round the top; the SE one with the geodetic pillar
  for (const T of TOWERS) {
    const r = TOWER_R, pr: THREE.Vector2[] = [
      new THREE.Vector2(r + 0.5, PLATEAU - 0.6), new THREE.Vector2(r + 0.12, PLATEAU + 3.6), new THREE.Vector2(r, PLATEAU + 4.4),
      new THREE.Vector2(r, T.top + 1.05), new THREE.Vector2(r - 0.5, T.top + 1.05), new THREE.Vector2(r - 0.5, T.top), new THREE.Vector2(0.01, T.top),
    ];
    const g = new THREE.LatheGeometry(pr, 30).toNonIndexed();
    const pos = g.getAttribute('position'), uv = g.getAttribute('uv');
    for (let k = 0; k < pos.count; k++) { const rr = Math.hypot(pos.getX(k), pos.getZ(k)); uv.setXY(k, (uv.getX(k) * 2 * Math.PI * Math.max(rr, 0.5)) / TILE, pos.getY(k) / TILE); }
    g.translate(T.c[0], 0, T.c[1]);
    list('rubble').push(g);
    if (T.pillar) {
      const p = new THREE.CylinderGeometry(0.24, 0.36, 1.4, 14).toNonIndexed(); p.translate(T.c[0], T.top + 0.7, T.c[1]); list('white').push(p);
      const bnd = new THREE.CylinderGeometry(0.335, 0.345, 0.26, 14).toNonIndexed(); bnd.translate(T.c[0], T.top + 0.55, T.c[1]); list('band').push(bnd);
    }
  }
  // the ruins' low walls
  for (let i = 0; i < RUINS.length; i++) {
    const a = RUINS[i], b = RUINS[(i + 1) % RUINS.length], Lr = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const h = 0.9 + ((i * 37) % 7) / 10;
    box(list('rubble'), V((a[0] + b[0]) / 2, PLATEAU + h / 2 - 0.2, (a[1] + b[1]) / 2), V(b[0] - a[0], 0, b[1] - a[1]), Lr + 0.55, h + 0.4, 0.55);
  }

  // ---- materials, meshes (one per material) and the collider
  const dirt = (k: string, srgb: boolean) => {
    const t = new THREE.TextureLoader().load(`${BASE}assets/tex/dirt/${k}.jpg`);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };
  const M: Record<Key, THREE.Material> = {
    rubble: phMat('castle_wall_varriation', 1, { color: '#efe4d2' }),
    // (the photos: the enclosure's walls a light beige render, the castle's golden ashlar)
    render: phMat('plaster_stone_wall_01', 1, { color: '#f3ece0' }),
    cwall: phMat('old_sandstone_02', 1, { color: '#f4ecdc' }),
    ashlar: phMat('old_sandstone_02', 1, { color: '#fff4dc' }),
    yard: new THREE.MeshStandardMaterial({ map: dirt('color', true), normalMap: dirt('normal', false), roughnessMap: dirt('rough', false), color: '#dccfb8', roughness: 1 }),
    setts: phMat('cobblestone_05', 1, { color: '#d9cdb8' }),
    door: new THREE.MeshStandardMaterial({ map: doorTex(), roughness: 0.8 }),
    white: new THREE.MeshStandardMaterial({ color: '#f1efe8', roughness: 0.9 }),
    dark: new THREE.MeshStandardMaterial({ color: '#1b1916', roughness: 0.9 }),
    sign: new THREE.MeshStandardMaterial({ map: signTex(), roughness: 0.5 }),
    plaque: new THREE.MeshStandardMaterial({ map: plaqueTex(), roughness: 0.7 }),
    band: new THREE.MeshStandardMaterial({ color: '#202020', roughness: 0.7 }),
  };
  const group = new THREE.Group(); group.name = 'castelo';
  const colV: number[] = [], colI: number[] = [];
  for (const [k, g] of geo) { const b = g.build(); if (b) list(k).push(b); }
  for (const [k, gs] of L) {
    if (!gs.length) continue;
    for (const g of gs) for (const a of Object.keys(g.attributes)) if (a !== 'position' && a !== 'normal' && a !== 'uv') g.deleteAttribute(a);
    const m = mergeGeometries(gs, false);
    if (!m) { console.warn('[castelo] merge failed', k); continue; }
    m.computeBoundingSphere();
    const mesh = new THREE.Mesh(m, M[k]);
    mesh.name = `castelo-${k}`;
    mesh.castShadow = k !== 'yard' && k !== 'setts' && k !== 'sign' && k !== 'plaque';
    mesh.receiveShadow = true;
    group.add(mesh);
    if (k === 'sign' || k === 'plaque' || k === 'dark') continue;
    const p = m.getAttribute('position'), base = colV.length / 3;
    for (let i = 0; i < p.count; i++) colV.push(p.getX(i), p.getY(i), p.getZ(i));
    for (let i = 0; i < p.count; i++) colI.push(base + i);
  }
  return { group, collider: { verts: Float32Array.from(colV), idx: Uint32Array.from(colI) } };
}
