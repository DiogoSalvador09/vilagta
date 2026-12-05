// O Forte de São Sebastião, Castro Marim: the 17th-century bastioned fort on the hill south of the village, facing the
// castle across it. Built from OSM's outline of its ramparts (way 113598514, a ribbon round the walls' footprint that
// sits on the Esri / Maxar photo within a metre), that photo for the buildings inside (read at 0.2 m / px) and the
// Wikimedia Commons photos (Castro Marim Fort 01-03, Forte de São Sebastião (1)-(3), ... : local only):
//  - the ramparts: battered walls of ochre rubble, partly re-rendered pale beige, a rounded cordon a little under the
//    top, a parapet with embrasures on every face that drops to the hillside; the terreplein on top, level with the
//    fort's yard; the long single wall that runs down the hill's north-east side to the village.
//  - on the west bastion: the long barrack range along the wall (grey roof on the photo) and the gate block beside it,
//    taller than the walls, with merlons, the arched gate in its outer face and the bell gable (a pierced arch under a
//    curved pediment) standing over it.
//  - the yard: the hill's own ground (paths and dry grass on the aerial photo).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { World } from './data';
import type { Terrain } from './ground';
import { phMat } from './landmarks/ref/phTex';

type P = [number, number];
export const FORTE_WAY = 113598514;

/** The barrack range (grey roof on the photo) and the gate block, read off the Esri photo. */
const BARRACKS: P[] = [[-2526.3, -2418.5], [-2522.3, -2421.5], [-2500.2, -2403.0], [-2503.0, -2399.5]];
const GATE: P[] = [[-2499.0, -2399.5], [-2487.8, -2397.8], [-2488.8, -2388.3], [-2500.2, -2389.8]];

let RIBBON: P[] | null = null;
/** The yard inside the ramparts, traced on the Esri photo (OSM only has the walls). */
const YARD: P[] = [[-2532.3, -2432.2], [-2428.9, -2498.4], [-2366.5, -2472.4], [-2314.8, -2460.0], [-2317.7, -2408.4], [-2322.0, -2378.9],
  [-2361.2, -2374.6], [-2434.2, -2356.1], [-2461.0, -2381.7], [-2477.0, -2388.8], [-2505.5, -2399.5], [-2525.1, -2408.4]];
const BB = { x0: -2595, x1: -2245, z0: -2505, z1: -2315 };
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
/** In the fort's walls or its yard (no scrub or trees there). */
export function inForteZone(x: number, z: number): boolean {
  if (x < BB.x0 - 4 || x > BB.x1 + 4 || z < BB.z0 - 4 || z > BB.z1 + 4) return false;
  return inPoly(YARD, x, z) || (!!RIBBON && (inPoly(RIBBON, x, z) || distLoop(RIBBON, x, z) < 4));
}
let PLATEAU = 0;
/**
 * The hill under the fort, on the north's ground grid (before anything is laid on it). Copernicus' 30 m model smooths
 * it to a dome; the photos show a level yard at the ramparts' top and the walls standing 8-9 m over the slopes. So:
 * the yard level at the hilltop's height, and outside the walls the ground brought down 8 m at their foot, back onto
 * the old ground 45 m out. Never raised outside (the village at the foot keeps its ground).
 */
export function shapeForteHill(t: Terrain) {
  const R = RIBBON;
  if (!R) return;
  const orig = t.h.slice();
  const hs: number[] = [];
  const i0 = Math.max(0, Math.floor((BB.x0 - 50 - t.box.minx) / t.step)), i1 = Math.min(t.nx - 1, Math.ceil((BB.x1 + 50 - t.box.minx) / t.step));
  const j0 = Math.max(0, Math.floor((BB.z0 - 50 - t.box.minz) / t.step)), j1 = Math.min(t.nz - 1, Math.ceil((BB.z1 + 50 - t.box.minz) / t.step));
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
    const x = t.box.minx + i * t.step, z = t.box.minz + j * t.step;
    if (inPoly(YARD, x, z)) hs.push(orig[j * t.nx + i]);
  }
  if (!hs.length) return;
  hs.sort((a, b) => a - b);
  PLATEAU = hs[Math.floor(hs.length * 0.75)];
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
    const x = t.box.minx + i * t.step, z = t.box.minz + j * t.step, k = j * t.nx + i;
    if (inPoly(YARD, x, z)) { t.h[k] = PLATEAU - 0.3 + (orig[k] - PLATEAU) * 0.15; continue; }
    if (inPoly(R, x, z)) { t.h[k] = Math.min(orig[k], PLATEAU - 8.5); continue; }   // (under the walls: their foot's level, no ramps up their faces)
    const d = distLoop(R, x, z);
    if (d > 45) continue;
    const want = PLATEAU - 8.5 + (orig[k] - (PLATEAU - 8.5)) * smooth(6, 45, d);
    t.h[k] = Math.min(orig[k], want);
  }
}


/** The fort's OSM way becomes a landmark (on the map, not extruded): its outline is kept for the build. */
export function forteTakesOver(world: World) {
  for (const b of world.buildings) if (b.id === FORTE_WAY) {
    b.landmark = true;
    const p: P[] = [];
    for (let i = 0; i < b.pts.length; i += 2) p.push([b.pts[i], b.pts[i + 1]]);
    RIBBON = p;
  }
}

class Geo {
  p: number[] = []; n: number[] = []; u: number[] = [];
  /** A planar polygon (corners in order) turned to face `want`, uv per corner. */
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
type Key = 'rubble' | 'render' | 'top' | 'ashlar' | 'roof' | 'dark' | 'door';

/** A box (centre, width along `ax`, height, depth), stone UVs in metres. */
function box(list: THREE.BufferGeometry[], c: THREE.Vector3, ax: THREE.Vector3, w: number, h: number, d: number) {
  const g = new THREE.BoxGeometry(w, h, d).toNonIndexed();
  const x = ax.clone().setY(0).normalize(), z = x.clone().cross(UP).negate();
  const m = new THREE.Matrix4().makeBasis(x, UP, z).setPosition(c);
  const pos = g.getAttribute('position'), nor = g.getAttribute('normal'), uv = g.getAttribute('uv');
  for (let k = 0; k < pos.count; k++) {
    const px = pos.getX(k), py = pos.getY(k), pz = pos.getZ(k), nx = Math.abs(nor.getX(k)), ny = Math.abs(nor.getY(k));
    uv.setXY(k, nx > 0.5 ? pz + py * 0 : px, ny > 0.5 ? pz : py);
    if (nx > 0.5) uv.setXY(k, pz, py);
  }
  g.applyMatrix4(m);
  list.push(g);
}

export interface Forte { group: THREE.Group; collider: { verts: Float32Array; idx: Uint32Array } }

export function buildForte(heightAt: (x: number, z: number) => number): Forte {
  const group = new THREE.Group(); group.name = 'forte';
  const empty: Forte = { group, collider: { verts: new Float32Array(0), idx: new Uint32Array(0) } };
  const R = RIBBON;
  if (!R || R.length < 4) return empty;
  const L = new Map<Key, THREE.BufferGeometry[]>();
  const list = (k: Key) => { let l = L.get(k); if (!l) L.set(k, (l = [])); return l; };
  const geo = new Map<Key, Geo>();
  const G = (k: Key) => { let g = geo.get(k); if (!g) geo.set(k, (g = new Geo())); return g; };

  // ---- the terreplein's level: the hilltop round each point (the highest ground within 11 m), a metre over it
  const level = (x: number, z: number) => {
    let h = heightAt(x, z);
    for (let a = 0; a < 12; a++) for (const r of [5, 11]) h = Math.max(h, heightAt(x + Math.cos(a * 0.5236) * r, z + Math.sin(a * 0.5236) * r));
    return (PLATEAU ? Math.max(h, PLATEAU - 0.3) : h) + 1.0;
  };
  const n = R.length;
  let a2 = 0; for (let i = 0; i < n; i++) { const [ax, az] = R[i], [bx, bz] = R[(i + 1) % n]; a2 += ax * bz - bx * az; }
  const sgn = a2 > 0 ? 1 : -1;
  const top = R.map(([x, z]) => level(x, z));
  // smooth the tops along the ribbon a little (no steps between neighbours)
  const topS = top.map((_, i) => (top[(i + n - 1) % n] + 2 * top[i] + top[(i + 1) % n]) / 4);
  // each edge's outward normal (away from the wall's footprint) and whether it is an outer face (the hill drops away)
  const edge = R.map(([ax, az], i) => {
    const [bx, bz] = R[(i + 1) % n], len = Math.hypot(bx - ax, bz - az) || 1;
    const tx = (bx - ax) / len, tz = (bz - az) / len, nx = tz * sgn, nz = -tx * sgn;
    const mx = (ax + bx) / 2, mz = (az + bz) / 2, yt = (topS[i] + topS[(i + 1) % n]) / 2;
    const outer = heightAt(mx + nx * 5, mz + nz * 5) < yt - 2.6;
    return { len, tx, tz, nx, nz, outer };
  });
  // per corner: the mitred outward normal; the foot batters out on outer faces (1 in 8)
  const foot = R.map(([x, z]) => heightAt(x, z) - 1.2);
  const corner = R.map(([x, z], i) => {
    const a = edge[(i + n - 1) % n], b = edge[i];
    let mx = a.nx + b.nx, mz = a.nz + b.nz; const l = Math.hypot(mx, mz) || 1; mx /= l; mz /= l;
    const c = Math.max(0.4, mx * b.nx + mz * b.nz);
    const bat = a.outer || b.outer ? 0.12 * (topS[i] - foot[i]) : 0;
    return { x, z, ox: (mx / c) * bat, oz: (mz / c) * bat };
  });

  // the walls' faces
  let s = 0;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, e = edge[i], A = corner[i], B = corner[j];
    const want = V(e.nx, 0, e.nz);
    const c = [V(A.x + A.ox, foot[i], A.z + A.oz), V(B.x + B.ox, foot[j], B.z + B.oz), V(B.x, topS[j], B.z), V(A.x, topS[i], A.z)];
    const uv = [[s, foot[i]], [s + e.len, foot[j]], [s + e.len, topS[j]], [s, topS[i]]].map(([u, v]) => [u / 2, v / 2]);
    // the old ochre rubble below, the pale render of the restorations above the cordon on the outer faces
    G(e.outer ? 'rubble' : 'render').face(c, uv, want);
    if (e.outer && e.len > 0.8) {
      const ax = V(e.tx, 0, e.tz), mid = (t: number, y: number) => V(A.x + (B.x - A.x) * t + e.nx * 0.12, y, A.z + (B.z - A.z) * t + e.nz * 0.12);
      // the cordon, 1.6 m under the top
      // (in pieces of ~2 m that follow the top down a sloping wall)
      const kp = Math.max(1, Math.ceil(e.len / 2)), yAt = (t: number) => topS[i] + (topS[j] - topS[i]) * t;
      for (let q = 0; q < kp; q++) { const tm = (q + 0.5) / kp; box(list('ashlar'), mid(tm, yAt(tm) - 1.6), ax, e.len / kp + 0.06, 0.32, 0.34); }
      // the parapet on the outer edge, embrasures every ~7 m
      const k = Math.max(1, Math.round(e.len / 7)), seg = e.len / k;
      for (let q = 0; q < k; q++) {
        const t0 = (q * seg) / e.len, t1 = ((q + 1) * seg - (k > 1 || e.len > 4 ? 1.0 : 0)) / e.len;
        if (t1 <= t0) continue;
        const kk = Math.max(1, Math.ceil(((t1 - t0) * e.len) / 2));
        for (let r = 0; r < kk; r++) {
          const tm = t0 + ((r + 0.5) / kk) * (t1 - t0), yb = yAt(tm);
          const cc = V(A.x + (B.x - A.x) * tm - e.nx * 0.4, yb + 0.5, A.z + (B.z - A.z) * tm - e.nz * 0.4);
          box(list('render'), cc, ax, ((t1 - t0) * e.len) / kk + 0.03, 1.0, 0.85);
        }
      }
      // the embrasures' sills
      for (let q = 0; q < kp; q++) { const tm = (q + 0.5) / kp; box(list('render'), V(A.x + (B.x - A.x) * tm - e.nx * 0.4, yAt(tm) + 0.2, A.z + (B.z - A.z) * tm - e.nz * 0.4), ax, e.len / kp + 0.04, 0.4, 0.85); }
    }
    s += e.len;
  }
  // the terreplein on top
  {
    const tri = THREE.ShapeUtils.triangulateShape(R.map(([x, z]) => new THREE.Vector2(x, z)), []);
    for (const [a, b, c] of tri) G('top').face([a, b, c].map((k) => V(R[k][0], topS[k], R[k][1])), [a, b, c].map((k) => [R[k][0] / 3, R[k][1] / 3]), UP);
  }

  // ---- the barrack range: rendered walls, a low grey gable roof
  const yardAt = (pts: P[]) => Math.min(...pts.map(([x, z]) => heightAt(x, z)));
  {
    const [p0, p1, p2, p3] = BARRACKS;
    const c0: P = [(p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2], c1: P = [(p2[0] + p3[0]) / 2, (p2[1] + p3[1]) / 2];
    const len = Math.hypot(c1[0] - c0[0], c1[1] - c0[1]), wd = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) + 1.2;
    const ax = V(c1[0] - c0[0], 0, c1[1] - c0[1]).normalize(), y0 = Math.min(...BARRACKS.map(([x, z]) => level(x, z))) - 1.5, H = 4.4;
    const cx = (c0[0] + c1[0]) / 2, cz = (c0[1] + c1[1]) / 2;
    box(list('render'), V(cx, y0 + (H + 0.5) / 2, cz), ax, len, H + 0.5, wd);
    // windows and doors on the yard side
    const side = V(-ax.z, 0, ax.x);
    const toYard = heightAt(cx + side.x * 8, cz + side.z * 8) > heightAt(cx - side.x * 8, cz - side.z * 8) ? 1 : -1;
    for (let q = 0; q < 6; q++) {
      const t = -len / 2 + (q + 0.5) * (len / 6), door = q % 2 === 0;
      box(list('dark'), V(cx + ax.x * t + side.x * toYard * (wd / 2 + 0.01), y0 + 0.5 + (door ? 1.1 : 1.6), cz + ax.z * t + side.z * toYard * (wd / 2 + 0.01)), ax, door ? 1.1 : 0.9, door ? 2.2 : 1.1, 0.04);
    }
    const roof = new THREE.BufferGeometry();
    const r = wd / 2 + 0.35, ridge = 1.1, yE = y0 + H + 0.5, e0 = -len / 2 - 0.3, e1 = len / 2 + 0.3;
    const at = (t: number, o: number, y: number) => V(cx + ax.x * t + side.x * o, y, cz + ax.z * t + side.z * o);
    const g = new Geo();
    for (const o of [-1, 1]) g.face([at(e0, o * r, yE - 0.15), at(e1, o * r, yE - 0.15), at(e1, 0, yE + ridge), at(e0, 0, yE + ridge)], [[0, 0], [len, 0], [len, r], [0, r]], V(side.x * o, 1, side.z * o));
    for (const t of [e0 + 0.3, e1 - 0.3]) g.face([at(t, -wd / 2, yE), at(t, wd / 2, yE), at(t, 0, yE + ridge - 0.1)], [[0, 0], [wd, 0], [wd / 2, ridge]], V(ax.x * Math.sign(t), 0, ax.z * Math.sign(t)));
    const gg = g.build(); if (gg) { list('roof').push(gg); void roof; }
  }

  // ---- the gate block: over the walls, merlons, the arched gate in its outer face and the bell gable over it
  {
    let y0 = yardAt(GATE) - 1.0; const tw = Math.max(...GATE.map(([x, z]) => level(x, z)));
    let cx = GATE.reduce((s2, p) => s2 + p[0], 0) / 4, cz = GATE.reduce((s2, p) => s2 + p[1], 0) / 4;
    const ax = V(GATE[1][0] - GATE[0][0], 0, GATE[1][1] - GATE[0][1]).normalize();
    const w = Math.hypot(GATE[1][0] - GATE[0][0], GATE[1][1] - GATE[0][1]); let d = Math.hypot(GATE[3][0] - GATE[0][0], GATE[3][1] - GATE[0][1]);
    // the outer face: the side whose ground lies lowest
    const nrm = V(-ax.z, 0, ax.x);
    const out = heightAt(cx + nrm.x * (d / 2 + 6), cz + nrm.z * (d / 2 + 6)) < heightAt(cx - nrm.x * (d / 2 + 6), cz - nrm.z * (d / 2 + 6)) ? 1 : -1;
    const o = nrm.clone().multiplyScalar(out);
    // (the photos: its outer face stands in the outer wall's line, the gate at the foot of it) push that face out
    // through the rampart onto the hillside
    {
      let ext = 0;
      for (let t2 = 0.5; t2 < 12; t2 += 0.5) {
        const x = cx + o.x * (d / 2 + t2), z = cz + o.z * (d / 2 + t2);
        if (inPoly(R, x, z)) ext = t2 + 0.3;
        else if (t2 > ext + 3) break;
      }
      cx += o.x * ext / 2; cz += o.z * ext / 2; d += ext;
    }
    y0 = Math.min(y0, heightAt(cx + o.x * (d / 2 + 1.5), cz + o.z * (d / 2 + 1.5)) - 1.0);
    const H = tw - y0 + 4.2;
    box(list('rubble'), V(cx, y0 + H / 2, cz), ax, w, H, d);
    const yT = y0 + H;
    box(list('render'), V(cx, yT + 0.1, cz), ax, w - 0.3, 0.2, d - 0.3);   // its roof terrace
    // merlons all round
    const ring: [THREE.Vector3, THREE.Vector3, number][] = [[ax, o, d], [ax, o.clone().negate(), d], [o, ax, w], [o, ax.clone().negate(), w]];
    for (const [dir, nn, span] of ring) {
      const lenS = dir === ax ? w : d, k = Math.max(2, Math.round(lenS / 1.6));
      for (let q = 0; q < k; q++) {
        if (q % 2) continue;
        const t = -lenS / 2 + (q + 0.5) * (lenS / k);
        box(list('render'), V(cx + dir.x * t + nn.x * (span / 2 - 0.3), yT + 0.7, cz + dir.z * t + nn.z * (span / 2 - 0.3)), dir, lenS / k, 1.0, 0.6);
      }
    }
    // the cordon round it
    for (const [dir, nn, span] of ring) box(list('ashlar'), V(cx + nn.x * (span / 2 + 0.1), yT - 1.6, cz + nn.z * (span / 2 + 0.1)), dir, (dir === ax ? w : d) + 0.4, 0.3, 0.3);
    // the gate: a round-arched opening, dark inside, ashlar round it, the doors standing open
    const gx = cx + o.x * (d / 2 + 0.02) + ax.x * (w * 0.22), gz = cz + o.z * (d / 2 + 0.02) + ax.z * (w * 0.22);
    const gy = heightAt(gx + o.x * 2, gz + o.z * 2);
    const arch = new THREE.Shape();
    const gw = 1.7, gh = 2.6;
    arch.moveTo(-gw, 0); arch.lineTo(gw, 0); arch.lineTo(gw, gh); arch.absarc(0, gh, gw, 0, Math.PI, false); arch.lineTo(-gw, 0);
    const surround = new THREE.Shape();
    surround.moveTo(-gw - 0.45, 0); surround.lineTo(gw + 0.45, 0); surround.lineTo(gw + 0.45, gh); surround.absarc(0, gh, gw + 0.45, 0, Math.PI, false); surround.lineTo(-gw - 0.45, 0);
    surround.holes.push(arch);
    const place = (g: THREE.BufferGeometry, off: number) => {
      const m = new THREE.Matrix4().makeBasis(ax.clone().multiplyScalar(out), UP, o).setPosition(gx + o.x * off, gy - 0.2, gz + o.z * off);
      g.applyMatrix4(m); return g;
    };
    list('ashlar').push(place(new THREE.ExtrudeGeometry(surround, { depth: 0.25, bevelEnabled: false, curveSegments: 16 }).toNonIndexed(), 0));
    list('dark').push(place(new THREE.ShapeGeometry(arch, 16).toNonIndexed(), 0.01));
    // the bell gable over the outer face: a pierced round arch under a curved pediment, a little cross on top
    const bw = 1.9, bh = 3.4, hole = new THREE.Path();
    hole.moveTo(-0.6, 0.6); hole.lineTo(0.6, 0.6); hole.lineTo(0.6, 1.9); hole.absarc(0, 1.9, 0.6, 0, Math.PI, false); hole.lineTo(-0.6, 0.6);
    const bell = new THREE.Shape();
    bell.moveTo(-bw, 0); bell.lineTo(bw, 0); bell.lineTo(bw, 1.2);
    bell.quadraticCurveTo(bw * 0.55, 1.3, bw * 0.6, bh - 0.6); bell.quadraticCurveTo(0.6, bh - 0.4, 0.35, bh);
    bell.lineTo(-0.35, bh); bell.quadraticCurveTo(-0.6, bh - 0.4, -bw * 0.6, bh - 0.6); bell.quadraticCurveTo(-bw * 0.55, 1.3, -bw, 1.2); bell.lineTo(-bw, 0);
    bell.holes.push(hole);
    const bg = new THREE.ExtrudeGeometry(bell, { depth: 0.6, bevelEnabled: false, curveSegments: 12 }).toNonIndexed();
    const bx = cx + o.x * (d / 2 - 0.6), bz = cz + o.z * (d / 2 - 0.6);
    bg.applyMatrix4(new THREE.Matrix4().makeBasis(ax, UP, o).setPosition(bx, yT, bz));
    list('render').push(bg);
    box(list('ashlar'), V(bx + o.x * 0.3, yT + bh + 0.25, bz + o.z * 0.3), ax, 0.12, 0.5, 0.12);
    box(list('ashlar'), V(bx + o.x * 0.3, yT + bh + 0.32, bz + o.z * 0.3), ax, 0.34, 0.1, 0.12);
    // and the bell in its arch
    const bellG = new THREE.CylinderGeometry(0.16, 0.3, 0.45, 14).toNonIndexed();
    bellG.translate(bx + o.x * 0.3, yT + 1.4, bz + o.z * 0.3);
    list('door').push(bellG);
  }

  // ---- materials (Poly Haven scans, as the castle's), meshes and the collider
  const M: Record<Key, THREE.Material> = {
    rubble: phMat('plaster_stone_wall_01', 1, { color: '#e6d3ae' }),
    render: phMat('plaster_stone_wall_01', 1, { color: '#f1e7d2' }),
    top: phMat('old_sandstone_02', 1, { color: '#e9dcc2' }),
    ashlar: phMat('old_sandstone_02', 1, { color: '#fff1d6' }),
    roof: new THREE.MeshStandardMaterial({ color: '#7a7d80', roughness: 0.85, side: THREE.DoubleSide }),
    dark: new THREE.MeshStandardMaterial({ color: '#1d1a17', roughness: 0.95, side: THREE.DoubleSide }),
    door: new THREE.MeshStandardMaterial({ color: '#5b4a32', roughness: 0.5, metalness: 0.6 }),
  };
  const colV: number[] = [], colI: number[] = [];
  for (const [k, g] of geo) { const b = g.build(); if (b) list(k).push(b); }
  for (const [k, gs] of L) {
    if (!gs.length) continue;
    for (const g of gs) for (const a of Object.keys(g.attributes)) if (a !== 'position' && a !== 'normal' && a !== 'uv') g.deleteAttribute(a);
    const m = mergeGeometries(gs, false);
    if (!m) { console.warn('[forte] merge failed', k); continue; }
    m.computeBoundingSphere();
    const mesh = new THREE.Mesh(m, M[k]);
    mesh.name = `forte-${k}`; mesh.castShadow = k !== 'top'; mesh.receiveShadow = true;
    group.add(mesh);
    if (k === 'dark' || k === 'door') continue;
    const p = m.getAttribute('position'), base = colV.length / 3;
    for (let i = 0; i < p.count; i++) colV.push(p.getX(i), p.getY(i), p.getZ(i));
    for (let i = 0; i < p.count; i++) colI.push(base + i);
  }
  return { group, collider: { verts: Float32Array.from(colV), idx: Uint32Array.from(colI) } };
}
