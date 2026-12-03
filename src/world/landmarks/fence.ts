// School fences: welded-mesh screens on posts over a plinth, round the school blocks, open only at the gates.
// The lines are the school grounds as OSM traces them, which run on the fences seen on the 2023 DGT ortho; where
// the game's pavement is wider than the real one the fence steps back behind it, and it bends round tree trunks.
//
// Escola Secundária (OSM 114290276): behind the parking bays on Rua de Angola and Rua Dr. José de Campos Coroa, at
// the back of the pavement on the north and west sides. Look and size (news photo of the main entrance, Postal do
// Algarve 2016 / Barlavento 2023; the 3D tiles show its ~2.4 m screen along Campos Coroa): dark green mesh panels
// with V-folds on 2.5 m posts over a low white plinth; the main entrance on Rua de Angola (DN, 2016: "em frente à
// principal entrada ... rua de Angola") opens between two white rendered pillars, in line with the zebra crossing
// and the motorbike bay; a second opening faces the crossing in front of the entrance hall's car park.
//
// Agrupamento de Escolas D. José I: the block of the EB 2,3 D. José I (OSM 537767786) and the EB1/JI Professor
// Caldeira Alexandre (OSM 1273203166), fenced all round (the user, who knows it; Postal do Algarve's 2022 drone
// photo of the roof works). The photo shows the street side: the same green mesh over a yellow-painted low wall,
// and the main gate on the south street beside a small yellow gatehouse with a flat white roof, where the zebra
// crossing lands (gatehouse 4 x 3 m on the 2023 ortho, its back on the line). Between the two schools runs a taller
// plain mesh fence on a low concrete kerb. Caldeira Alexandre's own yard wall (white, pierced screens, blue base,
// its gate) is civic.ts's; this fence meets it. Where a school building stands on the line, its wall is the boundary.
import * as THREE from 'three';
import type { Terrain } from '../ground';
import type { World } from '../data';
import type { Physics } from '../../sim/physics';
import { Batch, paintMat, plasterMat } from './kit';

type P = [number, number];

interface Gate {
  /** The opening's centre (snapped onto the line), or the gatehouse's centre. */
  x: number; z: number;
  /** Clear width of the opening, or the gatehouse's length along the line. */
  w: number;
  pillars?: boolean;
  /** A small gatehouse standing on the line here (depth across it, wall colour). */
  lodge?: { depth: number; h: number; color: string };
}
interface FenceSpec {
  name: string;
  line: P[];
  closed: boolean;
  gates: Gate[];
  plinth: number; plinthThick: number; plinthColor: string;
  /** Mesh panel height above the plinth. */
  panel: number;
}

const FENCES: FenceSpec[] = [
  {
    name: 'escola-secundaria',
    // OSM 114290276, the school grounds (closed, counter-clockwise on the map)
    line: [[-412.7, -382.9], [-428.7, -387.1], [-584.4, -317.4], [-587.8, -307.6], [-552, -227.4], [-544.7, -222.9], [-389.9, -264.7], [-385.2, -273.1]],
    closed: true,
    gates: [
      { x: -483.0, z: -237.3, w: 6.0, pillars: true },   // main entrance (Rua de Angola), facing the zebra crossing
      { x: -431.0, z: -253.6, w: 4.0 },                  // in front of the entrance hall, facing the other crossing
    ],
    plinth: 0.25, plinthThick: 0.2, plinthColor: '#efede7', panel: 2.1,
  },
  {
    name: 'agrupamento-d-jose-i',
    // the street sides of OSM 537767786: from the Caldeira Alexandre yard wall (civic.ts) at the end of the access
    // street, up it to Rua Combatentes da Grande Guerra, along it, down the west street, round the corner and along
    // the south street to the Caldeira Alexandre building
    line: [[-258.4, 311.4], [-261.3, 311.4], [-276.4, 257.8], [-409.8, 292.9], [-369.4, 449.7], [-367.7, 452.8], [-364.5, 455], [-360.7, 456.6], [-356.7, 456.3], [-270.3, 434.2]],
    closed: false,
    gates: [
      { x: -316.2, z: 450.0, w: 6.0 },                                                    // main gate, where the zebra lands
      { x: -321.5, z: 446.0, w: 4.0, lodge: { depth: 3.0, h: 2.7, color: '#d9b134' } },   // the gatehouse beside it
    ],
    plinth: 0.5, plinthThick: 0.22, plinthColor: '#d9b134', panel: 1.55,
  },
  {
    name: 'd-jose-i-caldeira-alexandre',
    // between the two schools, from the south street up the Caldeira Alexandre building's west side to the corner of
    // its yard wall (civic.ts, which closes the rest of that school)
    line: [[-270.3, 434.2], [-255.6, 380.8], [-257.5, 373.5]],
    closed: false,
    gates: [],
    plinth: 0.15, plinthThick: 0.18, plinthColor: '#b9b5ab', panel: 2.6,
  },
];
const POST_GAP = 2.5;
const PILLAR = { along: 1.2, across: 0.6, h: 2.45 };
/** The fence keeps off the game's pavement: road half-width + the kerbs' 2.4 m slab + a hand. */
const CLEAR = 2.5;

function closest(ax: number, az: number, bx: number, bz: number, x: number, z: number): [number, number, number] {
  const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz;
  const u = l2 > 0 ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2)) : 0;
  const qx = ax + dx * u, qz = az + dz * u;
  return [qx, qz, Math.hypot(x - qx, z - qz)];
}

function simplify(pts: P[], tol: number): P[] {
  if (pts.length < 3) return pts;
  const keep = new Uint8Array(pts.length); keep[0] = keep[pts.length - 1] = 1;
  const stack: [number, number][] = [[0, pts.length - 1]];
  while (stack.length) {
    const [a, b] = stack.pop()!;
    let best = -1, bd = tol;
    for (let i = a + 1; i < b; i++) { const d = closest(pts[a][0], pts[a][1], pts[b][0], pts[b][1], pts[i][0], pts[i][1])[2]; if (d > bd) { bd = d; best = i; } }
    if (best > 0) { keep[best] = 1; stack.push([a, best], [best, b]); }
  }
  return pts.filter((_, i) => keep[i]);
}

export interface Trunks { n: number; x: Float32Array; z: Float32Array }
const TRUNK_CLEAR = 0.45;

type Box = [number, number, number, number];
function boxOf(line: P[], pad: number): Box {
  let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
  for (const [x, z] of line) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
  return [x0 - pad, x1 + pad, z0 - pad, z1 + pad];
}
const inBox = (b: Box, x: number, z: number) => x > b[0] && x < b[1] && z > b[2] && z < b[3];

/** A fence's line: the OSM outline, pushed back behind the pavement of any road it comes too close to, and round
 *  any tree trunk standing on it (the trees' positions come from the LiDAR crowns, the fence's from the ortho: the
 *  trunk is always on one side or the other). */
export function fenceLine(spec: FenceSpec, world: World, trunks?: Trunks): P[] {
  const box = boxOf(spec.line, 60), near = (q: ArrayLike<number>) => { for (let i = 0; i < q.length; i += 2) if (inBox(box, q[i], q[i + 1])) return true; return false; };
  const roads = world.roads.filter((r) => r.drivable && near(r.pts));
  const L = spec.line, segs = spec.closed ? L.length : L.length - 1;
  const dense: P[] = [];
  for (let i = 0; i < segs; i++) {
    const [ax, az] = L[i], [bx, bz] = L[(i + 1) % L.length];
    const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / 0.5));
    for (let k = 0; k < n; k++) dense.push([ax + ((bx - ax) * k) / n, az + ((bz - az) * k) / n]);
  }
  if (!spec.closed) dense.push([L[L.length - 1][0], L[L.length - 1][1]]);
  const next = (i: number) => (spec.closed ? (i + 1) % dense.length : Math.min(i + 1, dense.length - 1));
  const tb = boxOf(spec.line, 2);
  if (trunks) for (let t = 0; t < trunks.n; t++) {
    const tx = trunks.x[t], tz = trunks.z[t];
    if (!inBox(tb, tx, tz)) continue;
    // bend the line round the trunk: points within reach move out to the clearance, smoothly fading over 1.5 m
    let side = 0;
    for (let i = 0; i < dense.length; i++) {
      const a = dense[i], c = dense[next(i)], [, , d] = closest(a[0], a[1], c[0], c[1], tx, tz);
      if (d < TRUNK_CLEAR) { side = (c[0] - a[0]) * (tz - a[1]) - (c[1] - a[1]) * (tx - a[0]) > 0 ? 1 : -1; break; }
    }
    if (!side) continue;
    for (let i = 0; i < dense.length; i++) {
      const p = dense[i], d = Math.hypot(p[0] - tx, p[1] - tz);
      if (d > 1.5) continue;
      const q = dense[next(i)], r = i === next(i) ? dense[i - 1] : p;
      const dx = q[0] - r[0], dz = q[1] - r[1], Ld = Math.hypot(dx, dz) || 1;
      // the normal pointing away from the trunk's side of the line
      const nx = (dz / Ld) * side, nz = (-dx / Ld) * side, k = TRUNK_CLEAR * Math.cos((Math.min(d, 1.5) / 1.5) * Math.PI / 2);
      p[0] += nx * k; p[1] += nz * k;
    }
  }
  for (const p of dense) for (let it = 0; it < 3; it++) {
    let moved = false;
    for (const r of roads) {
      const q = r.pts, need = r.width / 2 + CLEAR;
      for (let j = 0; j + 3 < q.length; j += 2) {
        const [cx, cz, d] = closest(q[j], q[j + 1], q[j + 2], q[j + 3], p[0], p[1]);
        if (d < need && d > 1e-6) { p[0] = cx + ((p[0] - cx) / d) * need; p[1] = cz + ((p[1] - cz) / d) * need; moved = true; }
      }
    }
    if (!moved) break;
  }
  if (!spec.closed) return simplify(dense, 0.12);
  dense.push([dense[0][0], dense[0][1]]);
  const s = simplify(dense, 0.12);
  s.pop();
  return s;
}

/** Arc-length helpers on a line (closed: s wraps round). */
function path(pts: P[], closed: boolean) {
  const n = pts.length, segs = closed ? n : n - 1, cum = [0];
  for (let i = 0; i < segs; i++) { const a = pts[i], b = pts[(i + 1) % n]; cum.push(cum[i] + Math.hypot(b[0] - a[0], b[1] - a[1])); }
  const L = cum[segs];
  const wrap = (s: number) => (closed ? ((s % L) + L) % L : Math.max(0, Math.min(L, s)));
  const at = (s: number): P => {
    s = wrap(s);
    let i = 0;
    while (i < segs - 1 && cum[i + 1] < s) i++;
    const a = pts[i], b = pts[(i + 1) % n], t = (s - cum[i]) / Math.max(1e-9, cum[i + 1] - cum[i]);
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  };
  const project = (x: number, z: number) => {
    let best = Infinity, bs = 0;
    for (let i = 0; i < segs; i++) {
      const a = pts[i], b = pts[(i + 1) % n], [qx, qz, d] = closest(a[0], a[1], b[0], b[1], x, z);
      if (d < best) { best = d; bs = cum[i] + Math.hypot(qx - a[0], qz - a[1]); }
    }
    return bs;
  };
  /** Points from s0 to s1 (s1 > s0; on a closed line it may run past L), with the corners in between. */
  const slice = (s0: number, s1: number): { p: P; s: number }[] => {
    const out = [{ p: at(s0), s: s0 }];
    for (let k = 0; k <= 2 * segs; k++) {
      const lap = Math.floor(k / n), i = k % n, sv = cum[i] + lap * L;
      if (!closed && (lap > 0 || i > segs)) continue;
      if (sv > s0 + 1e-6 && sv < s1 - 1e-6) out.push({ p: pts[i], s: sv });
    }
    out.sort((a, b) => a.s - b.s);
    out.push({ p: at(s1), s: s1 });
    return out;
  };
  return { L, at, project, slice, wrap };
}

/** Coverage of the welded mesh (5 mm wires: vertical every 5 cm, horizontal every 20 cm, three V-folds at the same
 *  share of each panel's height), filtered by the pixel footprint so it fades to its average density instead of
 *  shimmering. fuv = (metres along, metres up the panel, panel height). */
const WIRE_GLSL = /* glsl */ `
varying vec3 vFuv;
// share of the pixel footprint [d - fw/2, d + fw/2] covered by a band [-w/2, w/2]
float fenceBox(float d, float w, float fw) {
  return clamp((min(d + 0.5 * fw, 0.5 * w) - max(d - 0.5 * fw, -0.5 * w)) / fw, 0.0, 1.0);
}
float fenceWires(float x, float s, float w) {
  float fw = max(fwidth(x), 1e-5);
  float c = fenceBox((fract(x / s + 0.5) - 0.5) * s, w, fw);
  return mix(c, w / s, smoothstep(0.3 * s, 0.9 * s, fw));
}
float fenceBand(float x, float w) {
  return fenceBox(x, w, max(fwidth(x), 1e-5));
}
float fenceCover(vec3 uv) {
  float v = fenceWires(uv.x, 0.05, 0.005);
  float h = fenceWires(uv.y, 0.2, 0.005);
  float f = max(max(fenceBand(uv.y - 0.152 * uv.z, 0.045), fenceBand(uv.y - 0.5 * uv.z, 0.045)), fenceBand(uv.y - 0.848 * uv.z, 0.045));
  float edge = max(fenceBand(uv.y - 0.01, 0.02), fenceBand(uv.y - uv.z + 0.01, 0.02));
  return 1.0 - (1.0 - v) * (1.0 - h) * (1.0 - f) * (1.0 - edge);
}
`;

function meshMaterial(): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ color: '#2c4535', roughness: 0.5, metalness: 0.35, transparent: true, side: THREE.DoubleSide, depthWrite: false });
  m.onBeforeCompile = (s) => {
    s.vertexShader = 'attribute vec3 fuv;\nvarying vec3 vFuv;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  vFuv = fuv;');
    s.fragmentShader = WIRE_GLSL + s.fragmentShader.replace('#include <alphamap_fragment>', '#include <alphamap_fragment>\n  diffuseColor.a *= fenceCover(vFuv);');
  };
  m.customProgramCacheKey = () => 'school-fence-mesh-v2';
  return m;
}

/** A box between two ground points whose bottom and top follow the ground at each end. */
function sloped(a: P, c: P, ya: number, yc: number, lo: number, hi: number, thick: number): THREE.BufferGeometry {
  const g = new THREE.BoxGeometry(1, 1, 1);
  const pos = g.attributes.position;
  const dx = c[0] - a[0], dz = c[1] - a[1], L = Math.hypot(dx, dz) || 1, nx = -dz / L, nz = dx / L;
  for (let i = 0; i < pos.count; i++) {
    const t = pos.getX(i) + 0.5, up = pos.getY(i) > 0, side = pos.getZ(i) * thick;
    const y = (ya + (yc - ya) * t) + (up ? hi : lo);
    pos.setXYZ(i, a[0] + dx * t + nx * side, y, a[1] + dz * t + nz * side);
  }
  g.computeVertexNormals();
  return g;
}

/** All the school fences: one batch for posts, plinths, pillars and gatehouses, one mesh for the wire panels. */
export function buildSchoolFence(world: World, terrain: Terrain, phys: Physics, trunks?: Trunks): THREE.Group {
  const b = new Batch();
  const green = paintMat('#2c4535', 0.5, 0.35);
  const plinths = new Map<string, THREE.MeshStandardMaterial>();
  const plinthMat = (c: string) => { let m = plinths.get(c); if (!m) { m = plasterMat(c); b.setUV(m, 1.6); plinths.set(c, m); } return m; };
  const white = plinthMat('#efede7'), glass = paintMat('#1e2a30', 0.15, 0.5);
  const pos: number[] = [], uv: number[] = [], nor: number[] = [], idx: number[] = [];
  const R_ = phys.R;
  const h = (p: P) => terrain.heightAt(p[0], p[1]);
  const cuboid = (a: P, c: P, y0: number, y1: number, thick: number) => {
    const len = Math.hypot(c[0] - a[0], c[1] - a[1]);
    if (len < 0.05) return;
    const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.atan2(-(c[1] - a[1]), c[0] - a[0]));
    phys.world.createCollider(R_.ColliderDesc.cuboid(len / 2, (y1 - y0) / 2, thick / 2)
      .setTranslation((a[0] + c[0]) / 2, (y0 + y1) / 2, (a[1] + c[1]) / 2).setRotation({ x: q.x, y: q.y, z: q.z, w: q.w }));
  };

  for (const spec of FENCES) {
    const line = fenceLine(spec, world, trunks);
    const lp = path(line, spec.closed);
    const PLINTH = spec.plinth, PANEL = spec.panel, plinth = plinthMat(spec.plinthColor);
    const post = (p: P, dir: P, w: number, d: number) => {
      const y = h(p), rot = Math.atan2(-dir[1], dir[0]);
      b.box(green, w, PLINTH + PANEL + 0.15, d, p[0], y - 0.1, p[1], rot);
    };
    // Where a school building stands on the line its wall is the boundary: the fence stops at it.
    const wb = boxOf(spec.line, 20);
    const walls = world.buildings.map((bd) => bd.pts).filter((q) => {
      for (let i = 0; i < q.length; i += 2) if (inBox(wb, q[i], q[i + 1])) return true;
      return false;
    });
    const inWall = (x: number, z: number) => walls.some((q) => {
      let c = false;
      for (let i = 0, j = q.length - 2; i < q.length; j = i, i += 2) {
        if ((q[i + 1] > z) !== (q[j + 1] > z) && x < ((q[j] - q[i]) * (z - q[i + 1])) / (q[j + 1] - q[i + 1]) + q[i]) c = !c;
      }
      return c;
    });
    /** The parts of p0 -> p1 outside the buildings, as [t0, t1] parameter ranges. */
    const outside = (p0: P, p1: P): [number, number][] => {
      const N = 10, ins: boolean[] = [];
      for (let k = 0; k <= N; k++) ins.push(inWall(p0[0] + ((p1[0] - p0[0]) * k) / N, p0[1] + ((p1[1] - p0[1]) * k) / N));
      const out: [number, number][] = [];
      let start = ins[0] ? -1 : 0;
      const edge = (k: number) => { // refine the crossing between samples k-1 and k
        let lo = (k - 1) / N, hi = k / N;
        const loIn = ins[k - 1];
        for (let it = 0; it < 8; it++) { const m = (lo + hi) / 2; if (inWall(p0[0] + (p1[0] - p0[0]) * m, p0[1] + (p1[1] - p0[1]) * m) === loIn) lo = m; else hi = m; }
        return (lo + hi) / 2;
      };
      for (let k = 1; k <= N; k++) {
        if (ins[k] === ins[k - 1]) continue;
        const t = edge(k);
        if (ins[k]) { if (start >= 0 && t - start > 0.02) out.push([start, t]); start = -1; } else start = t;
      }
      if (start >= 0 && 1 - start > 0.02) out.push([start, 1]);
      return out;
    };
    // Cut the gates (and gatehouses) out of the line and walk the runs between them.
    const cuts = spec.gates.map((g) => {
      const s = lp.project(g.x, g.z), half = g.w / 2 + (g.pillars ? PILLAR.along : 0);
      return { g, s, a: s - half, b: s + half };
    }).sort((p, q) => p.s - q.s);
    let runs: [number, number][];
    if (!cuts.length) runs = [[0, lp.L]];
    else if (spec.closed) runs = cuts.map((c, i) => { const nx = cuts[(i + 1) % cuts.length]; return [c.b, nx.a + (i + 1 === cuts.length ? lp.L : 0)]; });
    else runs = [[0, cuts[0].a], ...cuts.map((c, i): [number, number] => [c.b, i + 1 < cuts.length ? cuts[i + 1].a : lp.L])];
    runs = runs.filter(([s0, s1]) => s1 - s0 > 0.05);

    for (const [s0, s1] of runs) {
      const pts = lp.slice(s0, s1);
      { // the run's last post
        const e = pts[pts.length - 1].p, d = pts[pts.length - 2].p;
        post(e, [e[0] - d[0], e[1] - d[1]], 0.1, 0.1);
      }
      for (let i = 0; i + 1 < pts.length; i++) {
        const A = pts[i], C = pts[i + 1], segL = C.s - A.s;
        if (segL < 0.05) continue;
        const n = Math.max(1, Math.ceil(segL / POST_GAP));
        const dir: P = [(C.p[0] - A.p[0]) / segL, (C.p[1] - A.p[1]) / segL];
        for (let k = 0; k < n; k++) for (const [ta, tb] of outside(
          [A.p[0] + ((C.p[0] - A.p[0]) * k) / n, A.p[1] + ((C.p[1] - A.p[1]) * k) / n],
          [A.p[0] + ((C.p[0] - A.p[0]) * (k + 1)) / n, A.p[1] + ((C.p[1] - A.p[1]) * (k + 1)) / n])) {
          const t0 = (k + ta) / n, t1 = (k + tb) / n;
          const p0: P = [A.p[0] + (C.p[0] - A.p[0]) * t0, A.p[1] + (C.p[1] - A.p[1]) * t0];
          const p1: P = [A.p[0] + (C.p[0] - A.p[0]) * t1, A.p[1] + (C.p[1] - A.p[1]) * t1];
          const y0 = h(p0), y1 = h(p1), u0 = A.s + segL * t0, u1 = A.s + segL * t1;
          // plinth, the panel above it, the post at its start
          b.add(plinth, sloped(p0, p1, y0, y1, -0.3, PLINTH, spec.plinthThick));
          const base = pos.length / 3, nx = -dir[1], nz = dir[0];
          for (const [p, y, u] of [[p0, y0, u0], [p1, y1, u1]] as const) {
            pos.push(p[0], y + PLINTH + 0.02, p[1], p[0], y + PLINTH + 0.02 + PANEL, p[1]);
            uv.push(u, 0, PANEL, u, PANEL, PANEL);
            nor.push(nx, 0, nz, nx, 0, nz);
          }
          idx.push(base, base + 2, base + 1, base + 1, base + 2, base + 3);
          const first = i === 0 && k === 0;
          post(p0, dir, first ? 0.1 : 0.06, first ? 0.1 : 0.04);
          cuboid(p0, p1, Math.min(y0, y1) - 0.3, Math.max(y0, y1) + PLINTH + PANEL, Math.max(0.2, spec.plinthThick));
        }
      }
    }
    for (const c of cuts) {
      if (c.g.pillars) { // white rendered pillars, in line with the fence on each side of the opening
        for (const side of [-1, 1]) {
          const sm = c.s + side * (c.g.w / 2 + PILLAR.along / 2);
          const p = lp.at(sm), q = lp.at(sm + 0.5), dir: P = [q[0] - p[0], q[1] - p[1]];
          const y = h(p), rot = Math.atan2(-dir[1], dir[0]);
          b.box(white, PILLAR.along, PILLAR.h + 0.3, PILLAR.across, p[0], y - 0.3, p[1], rot);
          b.box(white, PILLAR.along + 0.04, 0.05, PILLAR.across + 0.04, p[0], y + PILLAR.h, p[1], rot);
          const a = lp.at(sm - PILLAR.along / 2), e = lp.at(sm + PILLAR.along / 2);
          cuboid(a, e, y - 0.3, y + PILLAR.h, PILLAR.across);
        }
      }
      const lg = c.g.lodge;
      if (lg) { // the gatehouse: rendered walls, a band of windows to the street and the gate, a flat white roof slab
        const p = lp.at(c.s - 0.5), q = lp.at(c.s + 0.5), dl = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
        const tx = (q[0] - p[0]) / dl, tz = (q[1] - p[1]) / dl, rot = Math.atan2(-tz, tx);
        const x = c.g.x, z = c.g.z, y = h([x, z]), W = c.g.w, D = lg.depth, wall = plinthMat(lg.color);
        b.box(wall, W, lg.h + 0.3, D, x, y - 0.3, z, rot);
        b.box(white, W + 0.5, 0.18, D + 0.5, x, y + lg.h, z, rot);
        // windows on all four faces (a gatehouse watches the street and the yard), a door on the gate side
        const nx = -tz, nz = tx;
        for (const s of [-1, 1]) {
          b.box(glass, W * 0.7, 1.0, 0.04, x + nx * s * (D / 2 + 0.01), y + 1.0, z + nz * s * (D / 2 + 0.01), rot);
          b.box(glass, 0.04, 1.0, D * 0.55, x + tx * s * (W / 2 + 0.01), y + 1.0, z + tz * s * (W / 2 + 0.01), rot);
        }
        const gs = Math.sign(cuts.find((o) => o !== c && !o.g.lodge) ? cuts.find((o) => o !== c && !o.g.lodge)!.s - c.s : 1) || 1;
        b.box(glass, 0.05, 2.05, 0.9, x + tx * gs * (W / 2 + 0.02) + nx * 0.6, y, z + tz * gs * (W / 2 + 0.02) + nz * 0.6, rot);
        const a: P = [x - tx * W / 2, z - tz * W / 2], e: P = [x + tx * W / 2, z + tz * W / 2];
        cuboid(a, e, y - 0.3, y + lg.h + 0.2, D);
      }
    }
  }

  const grp = b.build('vedacoes-escolas');
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute('fuv', new THREE.Float32BufferAttribute(uv, 3));
  geo.setIndex(idx);
  geo.computeBoundingSphere();
  const mesh = new THREE.Mesh(geo, meshMaterial());
  mesh.name = 'vedacoes-escolas-rede';
  mesh.receiveShadow = true;
  grp.add(mesh);
  return grp;
}
