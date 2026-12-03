// Escola Secundária de Vila Real de Santo António: the tall fence round its whole block, open only at the gates.
// Line: the school grounds as OSM traces them (way 114290276), which runs on the fence seen on the 2023 DGT ortho
// (behind the parking bays on Rua de Angola and Rua Dr. José de Campos Coroa, at the back of the pavement on the
// north and west sides); where the game's pavement is wider than the real one the fence steps back behind it.
// Look and size (news photo of the main entrance, Postal do Algarve 2016 / Barlavento 2023; the 3D tiles show its
// ~2.4 m screen along Campos Coroa): dark green welded-mesh panels with V-folds on 2.5 m posts, over a low white
// plinth; the main entrance on Rua de Angola (DN, 2016: "em frente à principal entrada ... rua de Angola") opens
// between two white rendered pillars, in line with the zebra crossing and the motorbike bay; a second opening
// faces the crossing in front of the entrance hall's car park.
import * as THREE from 'three';
import type { Terrain } from '../ground';
import type { World } from '../data';
import type { Physics } from '../../sim/physics';
import { Batch, paintMat, plasterMat } from './kit';

type P = [number, number];

/** OSM 114290276, the school grounds (closed, counter-clockwise on the map). */
const OUTLINE: P[] = [[-412.7, -382.9], [-428.7, -387.1], [-584.4, -317.4], [-587.8, -307.6], [-552, -227.4], [-544.7, -222.9], [-389.9, -264.7], [-385.2, -273.1]];
/** Openings: centre (snapped onto the line), clear width, and whether white pillars frame it. */
const GATES: { x: number; z: number; w: number; pillars: boolean }[] = [
  { x: -483.0, z: -237.3, w: 6.0, pillars: true },   // main entrance (Rua de Angola), facing the zebra crossing
  { x: -431.0, z: -253.6, w: 4.0, pillars: false },  // in front of the entrance hall, facing the other crossing
];
const PLINTH = 0.25;        // white plinth above the ground
const PANEL = 2.1;          // mesh panel above the plinth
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

/** The fence's closed line: the OSM outline, pushed back behind the pavement of any road it comes too close to,
 *  and round any tree trunk standing on it (the trees' positions come from the LiDAR crowns, the fence's from the
 *  ortho: the trunk is always on one side or the other). */
export function schoolFenceLine(world: World, trunks?: Trunks): P[] {
  const near = (q: ArrayLike<number>) => { for (let i = 0; i < q.length; i += 2) if (q[i] > -640 && q[i] < -330 && q[i + 1] > -440 && q[i + 1] < -170) return true; return false; };
  const roads = world.roads.filter((r) => r.drivable && near(r.pts));
  const dense: P[] = [];
  for (let i = 0; i < OUTLINE.length; i++) {
    const [ax, az] = OUTLINE[i], [bx, bz] = OUTLINE[(i + 1) % OUTLINE.length];
    const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / 0.5));
    for (let k = 0; k < n; k++) dense.push([ax + ((bx - ax) * k) / n, az + ((bz - az) * k) / n]);
  }
  if (trunks) for (let t = 0; t < trunks.n; t++) {
    const tx = trunks.x[t], tz = trunks.z[t];
    if (tx < -600 || tx > -370 || tz < -400 || tz > -210) continue;
    // bend the line round the trunk: points within reach move out to the clearance, smoothly fading over 1.5 m
    let side = 0;
    for (let i = 0; i < dense.length; i++) {
      const a = dense[i], c = dense[(i + 1) % dense.length], [, , d] = closest(a[0], a[1], c[0], c[1], tx, tz);
      if (d < TRUNK_CLEAR) { side = (c[0] - a[0]) * (tz - a[1]) - (c[1] - a[1]) * (tx - a[0]) > 0 ? 1 : -1; break; }
    }
    if (!side) continue;
    for (const p of dense) {
      const d = Math.hypot(p[0] - tx, p[1] - tz);
      if (d > 1.5) continue;
      const i = dense.indexOf(p), q = dense[(i + 1) % dense.length], dx = q[0] - p[0], dz = q[1] - p[1], L = Math.hypot(dx, dz) || 1;
      // the normal pointing away from the trunk's side of the line
      const nx = (dz / L) * side, nz = (-dx / L) * side, k = TRUNK_CLEAR * Math.cos((Math.min(d, 1.5) / 1.5) * Math.PI / 2);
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
  dense.push([dense[0][0], dense[0][1]]);
  const s = simplify(dense, 0.12);
  s.pop();
  return s;
}

/** Arc-length helpers on a closed line. */
function loop(pts: P[]) {
  const n = pts.length, cum = [0];
  for (let i = 0; i < n; i++) { const a = pts[i], b = pts[(i + 1) % n]; cum.push(cum[i] + Math.hypot(b[0] - a[0], b[1] - a[1])); }
  const L = cum[n];
  const wrap = (s: number) => ((s % L) + L) % L;
  const at = (s: number): P => {
    s = wrap(s);
    let i = 0;
    while (i < n - 1 && cum[i + 1] < s) i++;
    const a = pts[i], b = pts[(i + 1) % n], t = (s - cum[i]) / Math.max(1e-9, cum[i + 1] - cum[i]);
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  };
  const project = (x: number, z: number) => {
    let best = Infinity, bs = 0;
    for (let i = 0; i < n; i++) {
      const a = pts[i], b = pts[(i + 1) % n], [qx, qz, d] = closest(a[0], a[1], b[0], b[1], x, z);
      if (d < best) { best = d; bs = cum[i] + Math.hypot(qx - a[0], qz - a[1]); }
    }
    return bs;
  };
  /** Points from s0 to s1 (s1 > s0, may run past L), with the corners in between. */
  const slice = (s0: number, s1: number): { p: P; s: number }[] => {
    const out = [{ p: at(s0), s: s0 }];
    for (let k = 0; k <= 2 * n; k++) {
      const lap = Math.floor(k / n), i = k % n, sv = cum[i] + lap * L;
      if (sv > s0 + 1e-6 && sv < s1 - 1e-6) out.push({ p: pts[i], s: sv });
    }
    out.sort((a, b) => a.s - b.s);
    out.push({ p: at(s1), s: s1 });
    return out;
  };
  return { L, at, project, slice, wrap };
}

/** Coverage of the welded mesh (5 mm wires: vertical every 5 cm, horizontal every 20 cm, three V-folds),
 *  filtered by the pixel footprint so it fades to its average density instead of shimmering. */
const WIRE_GLSL = /* glsl */ `
varying vec2 vFuv;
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
float fenceCover(vec2 uv) {
  float v = fenceWires(uv.x, 0.05, 0.005);
  float h = fenceWires(uv.y, 0.2, 0.005);
  float f = max(max(fenceBand(uv.y - 0.32, 0.045), fenceBand(uv.y - 1.05, 0.045)), fenceBand(uv.y - 1.78, 0.045));
  float edge = max(fenceBand(uv.y - 0.01, 0.02), fenceBand(uv.y - ${PANEL.toFixed(2)} + 0.01, 0.02));
  return 1.0 - (1.0 - v) * (1.0 - h) * (1.0 - f) * (1.0 - edge);
}
`;

function meshMaterial(): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ color: '#2c4535', roughness: 0.5, metalness: 0.35, transparent: true, side: THREE.DoubleSide, depthWrite: false });
  m.onBeforeCompile = (s) => {
    s.vertexShader = 'attribute vec2 fuv;\nvarying vec2 vFuv;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  vFuv = fuv;');
    s.fragmentShader = WIRE_GLSL + s.fragmentShader.replace('#include <alphamap_fragment>', '#include <alphamap_fragment>\n  diffuseColor.a *= fenceCover(vFuv);');
  };
  m.customProgramCacheKey = () => 'school-fence-mesh';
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

export function buildSchoolFence(world: World, terrain: Terrain, phys: Physics, trunks?: Trunks): THREE.Group {
  const line = schoolFenceLine(world, trunks);
  const lp = loop(line);
  const h = (p: P) => terrain.heightAt(p[0], p[1]);
  // Where a school building stands on the line its wall is the boundary: the fence stops at it.
  const walls = world.buildings.map((bd) => bd.pts).filter((q) => {
    for (let i = 0; i < q.length; i += 2) if (q[i] > -600 && q[i] < -370 && q[i + 1] > -400 && q[i + 1] < -210) return true;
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
  // Cut the gates out of the loop and walk the runs between them.
  const cuts = GATES.map((g) => {
    const s = lp.project(g.x, g.z), half = g.w / 2 + (g.pillars ? PILLAR.along : 0);
    return { g, s, a: s - half, b: s + half };
  }).sort((p, q) => p.s - q.s);
  const runs: [number, number][] = cuts.map((c, i) => {
    const next = cuts[(i + 1) % cuts.length];
    return [c.b, next.a + (i + 1 === cuts.length ? lp.L : 0)];
  });

  const b = new Batch();
  const white = plasterMat('#efede7'), green = paintMat('#2c4535', 0.5, 0.35);
  b.setUV(white, 1.6);
  const pos: number[] = [], uv: number[] = [], nor: number[] = [], idx: number[] = [];
  const R_ = phys.R;
  const cuboid = (a: P, c: P, y0: number, y1: number, thick: number) => {
    const len = Math.hypot(c[0] - a[0], c[1] - a[1]);
    if (len < 0.05) return;
    const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.atan2(-(c[1] - a[1]), c[0] - a[0]));
    phys.world.createCollider(R_.ColliderDesc.cuboid(len / 2, (y1 - y0) / 2, thick / 2)
      .setTranslation((a[0] + c[0]) / 2, (y0 + y1) / 2, (a[1] + c[1]) / 2).setRotation({ x: q.x, y: q.y, z: q.z, w: q.w }));
  };
  const post = (p: P, dir: P, w: number, d: number) => {
    const y = h(p), rot = Math.atan2(-dir[1], dir[0]);
    b.box(green, w, PLINTH + PANEL + 0.15, d, p[0], y - 0.1, p[1], rot);
  };

  for (const [s0, s1] of runs) {
    const pts = lp.slice(s0, s1);
    { // the run's last post, by a gate
      const e = pts[pts.length - 1].p, d = lp.at(s1 - 0.5);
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
        b.add(white, sloped(p0, p1, y0, y1, -0.3, PLINTH, 0.2));
        const base = pos.length / 3, nx = -dir[1], nz = dir[0];
        for (const [p, y, u] of [[p0, y0, u0], [p1, y1, u1]] as const) {
          pos.push(p[0], y + PLINTH + 0.02, p[1], p[0], y + PLINTH + 0.02 + PANEL, p[1]);
          uv.push(u, 0, u, PANEL);
          nor.push(nx, 0, nz, nx, 0, nz);
        }
        idx.push(base, base + 2, base + 1, base + 1, base + 2, base + 3);
        const first = i === 0 && k === 0;
        post(p0, dir, first ? 0.1 : 0.06, first ? 0.1 : 0.04);
        cuboid(p0, p1, Math.min(y0, y1) - 0.3, Math.max(y0, y1) + PLINTH + PANEL, 0.2);
      }
    }
  }
  // The main entrance's white pillars, in line with the fence on each side of the opening.
  for (const c of cuts) {
    if (!c.g.pillars) continue;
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

  const grp = b.build('escola-secundaria-vedacao');
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute('fuv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeBoundingSphere();
  const mesh = new THREE.Mesh(geo, meshMaterial());
  mesh.name = 'escola-secundaria-rede';
  mesh.receiveShadow = true;
  grp.add(mesh);
  return grp;
}
