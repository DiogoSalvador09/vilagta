// The marina's moored boats, built procedurally and drawn as ONE BatchedMesh (a single multi-draw call per pass,
// each boat frustum-culled on its own and switched between three levels of detail by distance).
// Every boat keeps the position, heading and length measured in the 2023 ortho (marinaData.ts); only the look is
// made here: lofted hulls from cross-section curves (sheer, flare, V or round bilge, raked stem, transom), decks
// lofted across the hull with cockpit wells and seats, bevelled cabin trunks and superstructures, stainless rails,
// masts with standing rigging, furled genoas and sail covers, outboards, fenders, canvas, and mooring lines run to
// the real pontoon edges. Materials: one shader-patched MeshStandardMaterial. Each vertex says which per-boat
// colour it takes (hull, stripe, canvas, antifouling, deck; per-boat colours live in a data texture) and its
// roughness/metalness; patterns (waterline grime and boot stripe, sheer stripes, teak, canvas, painted planking,
// windows) are drawn in the fragment shader, so they cost no triangles.
import * as THREE from 'three';
import { WATER_LEVEL } from '../ground';
import { hash01 } from '../data';
import { BOATS, PONTOON_AREAS, PONTOON_LINES } from './marinaData';

type P2 = [number, number];
type P3 = [number, number, number];

// ------------------------------------------------------------------ materials (per vertex)
/** slot: 0 = vertex colour, 1 = hull, 2 = accent (stripe), 3 = canvas, 4 = antifouling, 5 = trim (outboard), 6 = deck.
 *  pat: 0 plain, 1 hull paint, 2 teak, 3 non-skid, 4 cabin (windows), 5 canvas, 6 painted planking, 7 RIB tube,
 *  8 glass, 9 teak-or-non-skid (per boat). */
interface Mat { slot: number; rough: number; metal: number; pat: number; c: P3 }
const lin = (hex: string): P3 => { const c = new THREE.Color(hex); return [c.r, c.g, c.b]; };
const mat = (hex: string, rough: number, metal = 0, pat = 0, slot = 0): Mat => ({ slot, rough, metal, pat, c: lin(hex) });

const M = {
  hull: mat('#ffffff', 0.2, 0, 1, 1),
  wood: mat('#ffffff', 0.55, 0, 6, 1),
  deck: mat('#ffffff', 0.7, 0, 9, 6),
  nonskid: mat('#ffffff', 0.66, 0, 3, 6),
  gel: mat('#ffffff', 0.24, 0, 0, 6),
  cabin: mat('#ffffff', 0.22, 0, 4, 6),
  white: mat('#f1f0ec', 0.26, 0, 0, 0),
  glass: mat('#0a0d10', 0.04, 0, 8, 0),
  smoke: mat('#1d2328', 0.05, 0.35, 0, 0),
  steel: mat('#e4e6e8', 0.18, 1, 0, 0),
  alu: mat('#c3c7ca', 0.38, 1, 0, 0),
  mastAlu: mat('#d2d5d8', 0.3, 1, 0, 0),
  wire: mat('#a9adb1', 0.35, 1, 0, 0),
  black: mat('#151618', 0.55, 0, 0, 0),
  rubber: mat('#202224', 0.55, 0, 0, 0),
  canvas: mat('#ffffff', 0.9, 0, 5, 3),
  cushion: mat('#e7ddc8', 0.85, 0, 5, 0),
  cushionGrey: mat('#b9b6ae', 0.85, 0, 5, 0),
  teak: mat('#ffffff', 0.7, 0, 2, 0),
  trim: mat('#ffffff', 0.3, 0, 0, 5),
  accent: mat('#ffffff', 0.5, 0, 0, 2),
  interior: mat('#ffffff', 0.62, 0, 0, 3),
  tube: mat('#ffffff', 0.5, 0, 7, 3),
  fender: mat('#eeeeea', 0.42, 0, 0, 0),
  dark: mat('#0d0f11', 0.5, 0, 0, 0),
  crateBlue: mat('#2a5d8f', 0.55, 0, 0, 0),
  crateRed: mat('#a8322a', 0.55, 0, 0, 0),
  lamp: mat('#f3f0e2', 0.3, 0, 0, 0),
  prop: mat('#9aa0a5', 0.3, 1, 0, 0),
};

// ------------------------------------------------------------------ vector helpers
const sub = (a: P3, b: P3): P3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const addv = (a: P3, b: P3): P3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const scl = (a: P3, k: number): P3 => [a[0] * k, a[1] * k, a[2] * k];
const crs = (a: P3, b: P3): P3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a: P3, b: P3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const len3 = (a: P3) => Math.hypot(a[0], a[1], a[2]);
const nrm = (a: P3): P3 => { const l = len3(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const lerp3 = (a: P3, b: P3, t: number): P3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
const sstep = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

type Out = P3 | ((p: P3, row: number) => P3);

// ------------------------------------------------------------------ geometry accumulator
class Acc {
  P: number[] = []; N: number[] = []; C: number[] = []; S: number[] = []; U: number[] = []; I: number[] = [];
  private push(p: P3, n: P3, m: Mat, uv: P2) {
    this.P.push(p[0], p[1], p[2]); this.N.push(n[0], n[1], n[2]); this.C.push(m.c[0], m.c[1], m.c[2]);
    this.S.push(m.slot, m.rough, m.metal, m.pat); this.U.push(uv[0], uv[1]);
  }

  /** Quad grid over rows of points (all rows the same length), smooth normals inside the grid; faces are
   *  turned to agree with the `out` hint; zero-area triangles are dropped. */
  grid(rows: P3[][], m: Mat, out: Out, o: { wrap?: boolean; uv?: (p: P3, r: number, c: number) => P2 } = {}) {
    const R = rows.length;
    if (R < 2) return;
    const Cn = rows[0].length;
    const cols = o.wrap ? Cn : Cn - 1;
    const pts = rows.flat();
    const id = (r: number, c: number) => r * Cn + (c % Cn);
    const faces: number[] = [];
    let sg = 0;
    const tri = (a: number, b: number, c: number) => {
      const A = pts[a], B = pts[b], C = pts[c];
      const n = crs(sub(B, A), sub(C, A));
      if (len3(n) < 1e-10) return;
      const cen: P3 = [(A[0] + B[0] + C[0]) / 3, (A[1] + B[1] + C[1]) / 3, (A[2] + B[2] + C[2]) / 3];
      const ov = typeof out === 'function' ? out(cen, Math.floor(a / Cn)) : out;
      sg += dot(n, ov);
      faces.push(a, b, c);
    };
    for (let r = 0; r < R - 1; r++) for (let c = 0; c < cols; c++) {
      const a = id(r, c), b = id(r + 1, c), d = id(r + 1, c + 1), e = id(r, c + 1);
      tri(a, b, d); tri(a, d, e);
    }
    if (!faces.length) return;
    if (sg < 0) for (let f = 0; f < faces.length; f += 3) { const t = faces[f + 1]; faces[f + 1] = faces[f + 2]; faces[f + 2] = t; }
    const acc = new Float64Array(pts.length * 3);
    for (let f = 0; f < faces.length; f += 3) {
      const A = pts[faces[f]], B = pts[faces[f + 1]], C = pts[faces[f + 2]];
      const n = crs(sub(B, A), sub(C, A));
      for (let k = 0; k < 3; k++) { const v = faces[f + k] * 3; acc[v] += n[0]; acc[v + 1] += n[1]; acc[v + 2] += n[2]; }
    }
    // only the vertices the faces use
    const used = new Int32Array(pts.length).fill(-1);
    const base = this.P.length / 3;
    let next = 0;
    for (const f of faces) if (used[f] < 0) used[f] = next++;
    const order: number[] = new Array(next);
    used.forEach((u, i) => { if (u >= 0) order[u] = i; });
    for (const i of order) {
      const p = pts[i];
      let n: P3 = [acc[i * 3], acc[i * 3 + 1], acc[i * 3 + 2]];
      if (len3(n) < 1e-12) n = typeof out === 'function' ? out(p, Math.floor(i / Cn)) : out;
      this.push(p, nrm(n), m, o.uv ? o.uv(p, Math.floor(i / Cn), i % Cn) : [0, 0]);
    }
    for (const f of faces) this.I.push(base + used[f]);
  }

  /** Flat polygon (any simple outline), triangulated, facing `out`. */
  cap(loop: P3[], m: Mat, out: P3, uv?: (p: P3) => P2) {
    loop = loop.filter((p, i) => len3(sub(p, loop[(i + loop.length - 1) % loop.length])) > 1e-5);
    if (loop.length < 3) return;
    let n: P3 = [0, 0, 0];
    for (let i = 0; i < loop.length; i++) {
      const a = loop[i], b = loop[(i + 1) % loop.length];
      n = addv(n, [(a[1] - b[1]) * (a[2] + b[2]), (a[2] - b[2]) * (a[0] + b[0]), (a[0] - b[0]) * (a[1] + b[1])]);
    }
    if (len3(n) < 1e-8) return;
    n = nrm(n);
    if (dot(n, out) < 0) n = scl(n, -1);
    const t = nrm(Math.abs(n[1]) < 0.9 ? crs([0, 1, 0], n) : crs([1, 0, 0], n));
    const b = crs(n, t);
    const v2 = loop.map((p) => new THREE.Vector2(dot(p, t), dot(p, b)));
    const tris = THREE.ShapeUtils.triangulateShape(v2, []);
    const base = this.P.length / 3;
    loop.forEach((p) => this.push(p, n, m, uv ? uv(p) : [0, 0]));
    for (const [i0, i1, i2] of tris) {
      const f = crs(sub(loop[i1], loop[i0]), sub(loop[i2], loop[i0]));
      if (dot(f, n) >= 0) this.I.push(base + i0, base + i1, base + i2); else this.I.push(base + i0, base + i2, base + i1);
    }
  }

  /** Convex cap to a centre point (domed roofs, tube ends), smooth normals. */
  fan(loop: P3[], centre: P3, m: Mat, out: P3) {
    this.grid([loop, loop.map(() => centre)], m, out, { wrap: true });
  }

  /** Tube along a polyline: radius per point, elliptic section (ell[0] across, ell[1] in the "up" plane). */
  tube(path: P3[], r: number | ((i: number, n: number) => number), sides: number, m: Mat,
    o: { ell?: P2; up?: P3; caps?: boolean; uvh?: boolean; close?: boolean } = {}) {
    const n = path.length;
    if (n < 2) return;
    const rows: P3[][] = [];
    const centres: P3[] = [];
    for (let i = 0; i < n; i++) {
      const a = o.close ? path[(i - 1 + n) % n] : path[Math.max(0, i - 1)];
      const b = o.close ? path[(i + 1) % n] : path[Math.min(n - 1, i + 1)];
      const T = nrm(sub(b, a));
      let up = o.up ?? [0, 1, 0];
      if (Math.abs(dot(T, up)) > 0.97) up = Math.abs(T[0]) < 0.9 ? [1, 0, 0] : [0, 0, 1];
      const N = nrm(crs(T, up));
      const B = crs(N, T);
      const rr = typeof r === 'number' ? r : r(i, n);
      const ring: P3[] = [];
      for (let k = 0; k < sides; k++) {
        const ang = (k / sides) * Math.PI * 2 + Math.PI / sides;
        const cx = Math.cos(ang) * rr * (o.ell?.[0] ?? 1), cy = Math.sin(ang) * rr * (o.ell?.[1] ?? 1);
        ring.push(addv(path[i], addv(scl(N, cx), scl(B, cy))));
      }
      rows.push(ring); centres.push(path[i]);
    }
    if (o.close) { rows.push(rows[0]); centres.push(centres[0]); }
    this.grid(rows, m, (p, row) => sub(p, centres[Math.min(row, centres.length - 1)]), {
      wrap: true,
      uv: o.uvh ? (_p, ri, c) => [ri / (n - 1), Math.sin((c / sides) * Math.PI * 2 + Math.PI / sides)] : undefined,
    });
    if (o.caps) {
      this.fan(rows[0], path[0], m, sub(path[0], path[1]));
      this.fan(rows[n - 1], path[n - 1], m, sub(path[n - 1], path[n - 2]));
    }
  }

  /** Lathe round the y axis from a (radius, y) profile, then placed by `T`. */
  lathe(profile: P2[], segs: number, m: Mat, T: THREE.Matrix4) {
    this.xf(T, () => {
      const rows = profile.map(([r, y]) => {
        const ring: P3[] = [];
        for (let k = 0; k < segs; k++) { const a = (k / segs) * Math.PI * 2; ring.push([Math.cos(a) * r, y, Math.sin(a) * r]); }
        return ring;
      });
      this.grid(rows, m, (p) => [p[0], 0, p[2]], { wrap: true });
    });
  }

  /** Runs `f`, then moves what it added by `T`. */
  xf(T: THREE.Matrix4, f: () => void) {
    const v0 = this.P.length / 3, i0 = this.I.length;
    f();
    const nm = new THREE.Matrix3().getNormalMatrix(T);
    const v = new THREE.Vector3();
    for (let i = v0; i < this.P.length / 3; i++) {
      v.set(this.P[i * 3], this.P[i * 3 + 1], this.P[i * 3 + 2]).applyMatrix4(T);
      this.P[i * 3] = v.x; this.P[i * 3 + 1] = v.y; this.P[i * 3 + 2] = v.z;
      v.set(this.N[i * 3], this.N[i * 3 + 1], this.N[i * 3 + 2]).applyMatrix3(nm).normalize();
      this.N[i * 3] = v.x; this.N[i * 3 + 1] = v.y; this.N[i * 3 + 2] = v.z;
    }
    if (T.determinant() < 0) for (let i = i0; i < this.I.length; i += 3) { const t = this.I[i + 1]; this.I[i + 1] = this.I[i + 2]; this.I[i + 2] = t; }
  }

  both(f: (side: number) => void) { f(1); f(-1); }

  get tris() { return this.I.length / 3; }

  build(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.P, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.N, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.U, 2));
    g.setAttribute('bcol', new THREE.Float32BufferAttribute(this.C, 3));
    g.setAttribute('bsurf', new THREE.Float32BufferAttribute(this.S, 4));
    g.setIndex(new THREE.Uint32BufferAttribute(this.I, 1));
    g.computeBoundingSphere();
    return g;
  }
}

// ------------------------------------------------------------------ quality levels
/** lod 0 (near, every fitting), 1 (mid: rails, rig, fenders), 2 (far: hull, deck, cabins, mast, boom). */
interface Q { lod: 0 | 1 | 2; st: number; nbV: number; nbR: number; nt: number; det: boolean; mid: boolean; ts: number; nc: number; nn: number }
const Q0: Q = { lod: 0, st: 24, nbV: 3, nbR: 5, nt: 4, det: true, mid: true, ts: 4, nc: 3, nn: 6 };
const Q1: Q = { lod: 1, st: 12, nbV: 2, nbR: 3, nt: 2, det: false, mid: true, ts: 3, nc: 2, nn: 3 };
const Q2: Q = { lod: 2, st: 8, nbV: 1, nbR: 2, nt: 1, det: false, mid: false, ts: 3, nc: 1, nn: 2 };

// ------------------------------------------------------------------ shape helpers
/** Rounded rectangle loop in x/z centred on (cx, cz); y constant or a function of (x, z). */
function rrLoop(cx: number, cz: number, hx: number, hz: number, r: number, nc: number, y: number | ((x: number, z: number) => number)): P3[] {
  r = Math.max(0.001, Math.min(r, hx * 0.98, hz * 0.98));
  const pts: P3[] = [];
  const corners: P3[] = [[cx + hx - r, cz + hz - r, 0], [cx - hx + r, cz + hz - r, Math.PI / 2], [cx - hx + r, cz - hz + r, Math.PI], [cx + hx - r, cz - hz + r, Math.PI * 1.5]];
  for (const [ox, oz, a0] of corners) for (let i = 0; i <= nc; i++) {
    const a = a0 + (i / nc) * (Math.PI / 2);
    const x = ox + r * Math.cos(a), z = oz + r * Math.sin(a);
    pts.push([x, typeof y === 'number' ? y : y(x, z), z]);
  }
  return pts;
}

/** Cabin / superstructure plan: straight aft edge with rounded corners, parallel sides, a nose to the front tip. */
interface Plan { xa: number; xf: number; w: number; nose: number; ra: number; np: number }
const inset = (p: Plan, d: number): Plan => ({ xa: p.xa + d, xf: p.xf - d, w: Math.max(0.02, p.w - d), nose: Math.max(0.02, p.nose - d * 0.5), ra: Math.max(0.01, p.ra - d * 0.5), np: p.np });
function planLoop(p: Plan, q: Q, y: (x: number, z: number) => number): P3[] {
  const half: P2[] = [];
  const ra = Math.min(p.ra, p.w * 0.9);
  const xn = Math.max(p.xa + ra + 0.01, p.xf - p.nose);
  half.push([p.xa, 0]);
  half.push([p.xa, p.w - ra]);
  for (let i = 1; i <= q.nc; i++) { const a = Math.PI - (i / q.nc) * (Math.PI / 2); half.push([p.xa + ra + ra * Math.cos(a), p.w - ra + ra * Math.sin(a)]); }
  half.push([xn, p.w]);
  for (let i = 1; i <= q.nn; i++) { const a = (i / q.nn) * (Math.PI / 2); half.push([xn + (p.xf - xn) * Math.sin(a), p.w * Math.pow(Math.cos(a), p.np)]); }
  const loop: P3[] = half.map(([x, z]) => [x, y(x, z), z]);
  for (let i = half.length - 2; i >= 1; i--) loop.push([half[i][0], y(half[i][0], -half[i][1]), -half[i][1]]);
  return loop;
}
const centroid = (loop: P3[]): P3 => scl(loop.reduce((a, p) => addv(a, p), [0, 0, 0] as P3), 1 / loop.length);
const radial = (rings: P3[][]) => { const cs = rings.map(centroid); return (p: P3, r: number): P3 => { const c = cs[Math.min(r, cs.length - 1)]; return [p[0] - c[0], (p[1] - c[1]) * 0.2, p[2] - c[2]]; }; };

/** Lofted shell through horizontal rings; `mats[k]` is the band between ring k and k+1; domed cap on top. */
function shell(a: Acc, rings: P3[][], mats: Mat[], roof: Mat | null, dome = 0) {
  for (let k = 0; k < rings.length - 1; k++) {
    const pair = [rings[k], rings[k + 1]];
    a.grid(pair, mats[k], radial(pair), { wrap: true });
  }
  if (roof) {
    const top = rings[rings.length - 1];
    const c = centroid(top);
    const mid = top.map((p) => addv(lerp3(c, p, 0.6), [0, dome * 0.7, 0]));
    a.grid([top, mid], roof, [0, 1, 0], { wrap: true });
    a.fan(mid, addv(c, [0, dome, 0]), roof, [0, 1, 0]);
  }
}

/** Rounded box (cushions, consoles, lockers): bottom at y0, height h, rounded vertical edges, rounded top edge,
 *  `taper` shrinks the top. */
function rbox(a: Acc, q: Q, cx: number, y0: number, cz: number, hx: number, hz: number, h: number, r: number, m: Mat, top: Mat = m, bottom = false, taper = 0) {
  const nc = Math.max(1, q.nc - 1);
  const rt = Math.min(r, h * 0.45);
  const tx = hx * (1 - taper), tz = hz * (1 - taper);
  const rings = [
    rrLoop(cx, cz, hx, hz, r, nc, y0),
    rrLoop(cx, cz, tx, tz, r, nc, y0 + h - rt),
    rrLoop(cx, cz, tx - rt * 0.3, tz - rt * 0.3, r - rt * 0.3, nc, y0 + h - rt * 0.3),
    rrLoop(cx, cz, tx - rt, tz - rt, Math.max(0.005, r - rt), nc, y0 + h),
  ];
  a.grid([rings[0], rings[1]], m, radial([rings[0], rings[1]]), { wrap: true });
  if (q.lod === 2) a.fan(rings[1], [cx, y0 + h, cz], top, [0, 1, 0]);
  else {
    a.grid([rings[1], rings[2], rings[3]], top, radial([rings[1], rings[2], rings[3]]), { wrap: true });
    a.fan(rings[3], [cx, y0 + h, cz], top, [0, 1, 0]);
  }
  if (bottom) a.fan(rings[0], [cx, y0, cz], m, [0, -1, 0]);
}

const wire = (a: Acc, p: P3, q2: P3, r: number, m: Mat = M.wire) => a.tube([p, q2], r, 3, m);

// ------------------------------------------------------------------ hull
interface HullDef {
  L: number; B: number; x0: number;
  fs: number; fb: number; sag: number; sheerP: number;
  tr: number; maxAt: number; bowP: number;
  draft: number; aftRise: number; sff: number; stemP: number;
  dr0: number; dr1: number; fl0: number; fl1: number;
  chine: boolean; bilgeE: number; trRake: number; camber: number;
}
class Hull {
  constructor(public d: HullDef) {}
  X(s: number) { return this.d.x0 + s * this.d.L; }
  S(x: number) { return (x - this.d.x0) / this.d.L; }
  hb(s: number) {
    const d = this.d;
    s = clamp(s, 0, 1);
    let f: number;
    if (s <= d.maxAt) { const t = s / d.maxAt; f = d.tr + (1 - d.tr) * (1 - (1 - t) * (1 - t)); }
    else { const t = (s - d.maxAt) / (1 - d.maxAt); f = 1 - Math.pow(t, d.bowP); }
    return Math.max(0.006, (f * d.B) / 2);
  }
  sy(s: number) { const d = this.d; s = clamp(s, 0, 1); return d.fs + (d.fb - d.fs) * Math.pow(s, d.sheerP) - d.sag * Math.sin(Math.PI * s); }
  ky(s: number) {
    const d = this.d;
    if (s >= d.sff) return this.sy(1) * Math.pow((s - d.sff) / (1 - d.sff), d.stemP);
    const run = Math.min(0.42, d.sff);
    const t = clamp((s - (d.sff - run)) / run, 0, 1);
    const fwd = 1 - t * t * (3 - 2 * t);
    const aft = 1 - d.aftRise * Math.pow(1 - clamp(s / 0.3, 0, 1), 2);
    return -d.draft * fwd * aft;
  }
  deckY(s: number, z: number) {
    const hb = this.hb(s), u = clamp(Math.abs(z) / hb, 0, 1);
    return this.sy(s) + this.d.camber * (hb / (this.d.B / 2)) * (1 - u * u);
  }
  /** x with the transom's rake (only the aft few percent of the hull lean). */
  xAt(s: number, y: number) { const w = Math.max(0, 1 - s / 0.05); return this.X(s) - (this.sy(0) - y) * this.d.trRake * w; }
  /** Section from the keel (z = 0) to the sheer (z = hb) and the indices of hard edges (chine). */
  section(s: number, q: Q): { pts: P2[]; ci: number[] } {
    const d = this.d, nt = q.nt;
    const hb = this.hb(s), sy = this.sy(s), ky = Math.min(this.ky(s), sy - 0.003);
    const pts: P2[] = [];
    if (d.chine) {
      const nb = q.nbV;
      const dr = lerp(d.dr0, d.dr1, Math.pow(s, 1.5)), fl = lerp(d.fl0, d.fl1, s * s);
      const cb = hb * (1 - fl);
      const cy = Math.min(ky + cb * Math.tan(dr), ky + (sy - ky) * 0.6);
      for (let i = 0; i <= nb; i++) { const u = i / nb; pts.push([cb * u, ky + (cy - ky) * u - (cy - ky) * 0.08 * Math.sin(Math.PI * u)]); }
      const cw = Math.min((0.04 * d.L) / 8, (hb - cb) * 0.45 + 0.002);
      const cy2 = cy + cw * 0.12;
      pts.push([cb + cw, cy2]);
      for (let j = 1; j <= nt; j++) { const u = j / nt; pts.push([cb + cw + (hb - cb - cw) * Math.pow(u, 1 + fl * 2.5), cy2 + (sy - cy2) * u]); }
      return { pts, ci: [nb, nb + 1] };
    }
    const nb = q.nbR;
    const fl = lerp(d.fl0, d.fl1, s * s);
    const hw = hb * (1 - fl);
    const bf = clamp(((-ky) / Math.max(0.01, sy - ky)) * 0.9, 0.1, 0.6);
    const yb = ky + (sy - ky) * bf;
    const e = lerp(d.bilgeE, 1.15, sstep(d.sff - 0.35, 1.0, s));
    for (let i = 0; i <= nb; i++) {
      const f = (i / nb) * (Math.PI / 2);
      pts.push([hw * Math.pow(Math.sin(f), 2 / e), yb - (yb - ky) * Math.pow(Math.cos(f), 2 / e)]);
    }
    for (let j = 1; j <= nt; j++) { const u = j / nt; pts.push([hw + (hb - hw) * u, yb + (sy - yb) * u]); }
    return { pts, ci: [] };
  }
}

/** Stations along the hull (denser toward the bow) plus feature stations in ε-pairs (crisp cockpit ends). */
const EPS = 0.0015;
function stations(n: number, breaks: number[]): number[] {
  const s: number[] = [];
  for (let i = 0; i < n; i++) { const t = i / (n - 1); const v = 0.3 * t + 0.7 * Math.sin((t * Math.PI) / 2); if (i === 0 || i === n - 1 || breaks.every((b) => Math.abs(v - b) > 0.015)) s.push(v); }
  for (const b of breaks) s.push(b - EPS, b + EPS);
  return s.sort((a, b) => a - b).filter((v, i, arr) => v >= 0 && v <= 1 && (i === 0 || v - arr[i - 1] > 1e-6));
}

function buildHull(a: Acc, h: Hull, ss: number[], q: Q, hullM: Mat, rub: { m: Mat; r: number } | null) {
  const secs = ss.map((s) => h.section(s, q));
  const npt = secs[0].pts.length;
  const cuts = [0, ...secs[0].ci, npt - 1];
  const uv = (p: P3, r: number): P2 => [ss[r], p[1] / Math.max(0.05, h.sy(ss[r]))];
  a.both((side) => {
    for (let k = 0; k < cuts.length - 1; k++) {
      const rows = ss.map((s, i) => secs[i].pts.slice(cuts[k], cuts[k + 1] + 1).map(([z, y]) => [h.xAt(s, y), y, z * side] as P3));
      a.grid(rows, hullM, [0, 0, side], { uv });
    }
  });
  // Transom: the section both sides, closed over the top by the deck's camber.
  const t0 = secs[0].pts;
  const loop: P3[] = [];
  for (let i = t0.length - 1; i >= 0; i--) loop.push([h.xAt(0, t0[i][1]), t0[i][1], t0[i][0]]);
  for (let i = 1; i < t0.length; i++) loop.push([h.xAt(0, t0[i][1]), t0[i][1], -t0[i][0]]);
  const hb0 = h.hb(0);
  for (let k = 1; k < 6; k++) { const z = -hb0 + (2 * hb0 * k) / 6; const y = h.deckY(0, z); loop.push([h.xAt(0, y), y, z]); }
  a.cap(loop, hullM, [-1, 0, -0.0001], (p) => [0, p[1] / h.sy(0)]);
  if (rub && q.lod < 2) {
    const sd = q.det ? 4 : 3;
    const path = (side: number) => ss.filter((s) => s < 0.995 && (q.det || ss.indexOf(s) % 2 === 0 || s > 0.8)).map((s) => [h.X(s), h.sy(s) - rub.r * 0.7, side * (h.hb(s) + rub.r * 0.25)] as P3);
    a.both((side) => a.tube(path(side), rub.r, sd, rub.m, { ell: [0.55, 1] }));
    a.tube([[h.xAt(0, h.sy(0)) - rub.r * 0.25, h.sy(0) - rub.r * 0.7, hb0], [h.xAt(0, h.sy(0)) - rub.r * 0.25, h.sy(0) - rub.r * 0.7, -hb0]], rub.r, sd, rub.m, { ell: [0.55, 1] });
  }
}

// ------------------------------------------------------------------ deck (profile loft across the hull)
interface Well { s0: number; s1: number; floor: number; seatH: number; seatW: number; coam: number; coamW: number; side: number; floorM: Mat; wallM: Mat; seatM: Mat; coamM: Mat }
interface DeckDef { deckM: Mat; toe: { h: number; w: number; m: Mat } | null; wells: Well[] }

/** The cockpit profile at s (right half): floor, seat front, seat top, inner wall, coaming top, coaming outer
 *  face as polylines (z, y), plus the deck height function and the side-deck start. */
function wellProfile(h: Hull, D: DeckDef, W: Well, s: number, q: Q) {
  const hb = h.hb(s);
  const toeW = D.toe ? Math.min(D.toe.w, hb * 0.3) : 0;
  const ze = hb - toeW;
  const dy = (z: number) => h.deckY(s, z);
  const seatW = q.lod === 2 ? 0 : W.seatW, seatH = q.lod === 2 ? 0 : W.seatH;
  const zc = Math.max(0.04, ze - W.side - W.coamW);
  const zf = seatW > 0 ? Math.max(0.02, zc - seatW) : zc;
  const zo = Math.min(ze, zc + W.coamW);
  const fy = Math.min(W.floor, dy(0) - 0.02);
  const sty = seatH > 0 ? Math.min(fy + seatH, dy(zc) - 0.01) : fy;
  const cty = dy(zo) + W.coam;
  return {
    ze, dy, zo,
    segs: [
      { k: 'floor', pts: q.lod === 0 ? [[0, fy], [zf * 0.5, fy], [zf, fy]] : [[0, fy], [zf, fy]], out: [0, 1, 0] },
      { k: 'seatF', pts: [[zf, fy], [zf, sty]], out: [0, 0, -1] },
      { k: 'seatT', pts: [[zf, sty], [zc, sty]], out: [0, 1, 0] },
      { k: 'wall', pts: [[zc, sty], [zc, cty]], out: [0, 0, -1] },
      { k: 'coamT', pts: [[zc, cty], [zo, cty]], out: [0, 1, 0] },
      { k: 'coamO', pts: [[zo, cty], [zo, dy(zo)]], out: [0, 0, 1] },
    ] as { k: string; pts: P2[]; out: P3 }[],
  };
}

function buildDeck(a: Acc, h: Hull, ss: number[], D: DeckDef, q: Q) {
  const wellAt = (s: number) => D.wells.find((w) => s > w.s0 && s < w.s1) ?? null;
  // runs between ε-pairs (a cockpit end wall in each pair)
  const runs: [number, number][] = [];
  const pairs: number[] = [];
  let st = 0;
  for (let i = 0; i < ss.length - 1; i++) if (ss[i + 1] - ss[i] < EPS * 2.5) { runs.push([st, i]); pairs.push(i); st = i + 1; }
  runs.push([st, ss.length - 1]);
  const toeH = D.toe?.h ?? 0;
  const sideN = q.det ? 3 : q.lod === 1 ? 2 : 1;
  a.both((side) => {
    const P = (s: number, z: number, y: number): P3 => [h.X(s), y, z * side];
    const uv = (p: P3): P2 => [p[0], p[2]];
    for (const [r0, r1] of runs) {
      const W = wellAt(ss[Math.floor((r0 + r1) / 2)]);
      // side deck and toe rail run one station into the neighbouring ε-pairs (no slit at the cockpit ends)
      const e0 = Math.max(0, r0 - 1), e1 = Math.min(ss.length - 1, r1 + 1);
      const idx: number[] = [];
      for (let i = e0; i <= e1; i++) idx.push(i);
      const outer = (i: number) => {
        const s = ss[i], hb = h.hb(s), ze = hb - (D.toe ? Math.min(D.toe.w, hb * 0.3) : 0);
        const z0 = W ? wellProfile(h, D, W, s, q).zo : 0;
        const pts: P2[] = [];
        for (let k = 0; k <= sideN; k++) { const z = lerp(z0, ze, k / sideN); pts.push([z, h.deckY(s, z)]); }
        return { pts, ze, hb, s };
      };
      const os = idx.map(outer);
      a.grid(os.map((o) => o.pts.map(([z, y]) => P(o.s, z, y))), D.deckM, [0, 1, 0], { uv });
      if (D.toe && q.lod < 2) {
        const t = D.toe;
        a.grid(os.map((o) => [P(o.s, o.ze, h.deckY(o.s, o.ze)), P(o.s, o.ze, h.deckY(o.s, o.ze) + toeH)]), t.m, [0, 0, -side]);
        a.grid(os.map((o) => [P(o.s, o.ze, h.deckY(o.s, o.ze) + toeH), P(o.s, o.hb, h.sy(o.s) + toeH)]), t.m, [0, 1, 0]);
        a.grid(os.map((o) => [P(o.s, o.hb, h.sy(o.s) + toeH), P(o.s, o.hb, h.sy(o.s))]), t.m, [0, 0, side]);
      } else if (D.toe) {
        a.grid(os.map((o) => [P(o.s, o.ze, h.deckY(o.s, o.ze)), P(o.s, o.hb, h.sy(o.s))]), D.deckM, [0, 1, 0]);
      }
      if (!W || r1 <= r0) continue;
      const profs = [];
      for (let i = r0; i <= r1; i++) profs.push(wellProfile(h, D, W, ss[i], q));
      const mats: Record<string, Mat> = { floor: W.floorM, seatF: W.wallM, seatT: W.seatM, wall: W.wallM, coamT: W.coamM, coamO: W.wallM };
      for (let k = 0; k < profs[0].segs.length; k++) {
        const rows = profs.map((pr, j) => pr.segs[k].pts.map(([z, y]) => P(ss[r0 + j], z, y)));
        let ext = 0;
        for (const r of rows) ext = Math.max(ext, len3(sub(r[r.length - 1], r[0])));
        if (ext < 2e-3) continue;
        const o = profs[0].segs[k].out;
        a.grid(rows, mats[profs[0].segs[k].k], [o[0], o[1], o[2] * side], { uv });
      }
    }
    // cockpit end walls: flat caps between the deck line and the cockpit profile
    for (const i of pairs) {
      const inside = wellAt(ss[i + 1]) ? i + 1 : wellAt(ss[i]) ? i : -1;
      if (inside < 0) continue;
      const W = wellAt(ss[inside])!;
      const s = ss[inside];
      const pr = wellProfile(h, D, W, s, q);
      const dir = inside === i + 1 ? 1 : -1;
      const prof: P2[] = [];
      for (const sg of pr.segs.slice(0, 4)) for (const p of sg.pts) prof.push(p);
      // wall below the deck: floor → seat → inner wall up to the deck line, then back along the deck
      const zc = pr.segs[3].pts[0][0];
      const low: P2[] = prof.filter(([z, y]) => z <= zc + 1e-6 && y <= pr.dy(z) + 1e-6);
      low.push([zc, pr.dy(zc)]);
      const nb = q.det ? 4 : 2;
      for (let k = nb; k >= 0; k--) { const z = (zc * k) / nb; low.push([z, pr.dy(z)]); }
      a.cap(low.map(([z, y]) => P(s, z, y)), W.wallM, [dir, 0, 0]);
      // coaming end above the deck
      if (W.coam > 0 && W.coamW > 0 && q.lod < 2) {
        const zo = pr.zo, cty = pr.segs[4].pts[0][1];
        a.cap([[zc, pr.dy(zc)], [zc, cty], [zo, cty], [zo, pr.dy(zo)]].map(([z, y]) => P(s, z, y)), W.coamM, [dir, 0, 0]);
      }
    }
  });
}

// ------------------------------------------------------------------ fittings
function swimPlatform(a: Acc, h: Hull, q: Q, x0: number, y: number, t: number, w: number, topM: Mat) {
  const xa = x0, xb = h.xAt(0, y) + 0.05;
  const cx = (xa + xb) / 2, hx = (xb - xa) / 2;
  rbox(a, q, cx, y - t, 0, hx, w, t, Math.min(0.12, hx * 0.8), M.gel, topM, true);
}

function rail(a: Acc, q: Q, pts: P3[], r: number, m: Mat = M.steel) { a.tube(pts, r, q.ts, m); }

function pulpit(a: Acc, h: Hull, q: Q, s0: number, ht: number, r: number) {
  if (!q.mid) return;
  const pts: P3[] = [];
  const n = q.det ? 7 : 3;
  const inS = (s: number) => Math.min(0.06, h.hb(s) * 0.5);
  for (let i = 0; i <= n; i++) { const s = lerp(s0, 0.985, i / n); pts.push([h.X(s), h.deckY(s, 0) + ht, h.hb(s) - inS(s)]); }
  const tip = h.X(0.995);
  rail(a, q, [...pts, [tip, h.sy(1) + ht * 0.95, 0], ...pts.slice().reverse().map((p) => [p[0], p[1], -p[2]] as P3)], r);
  for (const s of [s0, (s0 + 0.97) / 2]) a.both((side) => rail(a, q, [[h.X(s), h.deckY(s, h.hb(s)) - 0.02, side * (h.hb(s) - inS(s))], [h.X(s), h.deckY(s, 0) + ht, side * (h.hb(s) - inS(s))]], r));
  rail(a, q, [[tip - 0.05, h.sy(1), 0], [tip, h.sy(1) + ht * 0.95, 0]], r);
}

function stanchions(a: Acc, h: Hull, q: Q, list: number[], ht: number, r: number, lifelines: [number, number] | null) {
  if (!q.mid) return;
  const top = (s: number, side: number, f = 1): P3 => [h.X(s), h.deckY(s, h.hb(s)) + ht * f, side * (h.hb(s) - 0.06)];
  a.both((side) => {
    for (const s of list) rail(a, q, [[h.X(s), h.deckY(s, h.hb(s)), side * (h.hb(s) - 0.06)], top(s, side)], r);
    if (lifelines) {
      const [sA, sB] = lifelines;
      for (const f of q.det ? [1, 0.55] : [1]) {
        const pts = [sA, ...list, sB].map((s) => top(s, side, f));
        for (let i = 0; i < pts.length - 1; i++) wire(a, pts[i], pts[i + 1], r * 0.3);
      }
    }
  });
}

function fenders(a: Acc, h: Hull, q: Q, list: number[], R: number, Lf: number, m: Mat) {
  if (!q.mid) return;
  const prof: P2[] = q.det
    ? [[0.001, -Lf / 2], [R * 0.62, -Lf / 2 + R * 0.15], [R, -Lf / 2 + R * 0.75], [R, Lf / 2 - R * 0.75], [R * 0.62, Lf / 2 - R * 0.15], [0.001, Lf / 2]]
    : [[0.001, -Lf / 2], [R, -Lf / 2 + R * 0.6], [R, Lf / 2 - R * 0.6], [0.001, Lf / 2]];
  a.both((side) => {
    for (const s of list) {
      const x = h.X(s), sy = h.sy(s);
      const yc = Math.max(Lf / 2 + 0.04, sy * 0.48);
      const z = side * (h.hb(s) + R * 0.9);
      a.lathe(prof, q.det ? 7 : 4, m, new THREE.Matrix4().makeTranslation(x, yc, z));
      if (q.det) wire(a, [x, yc + Lf / 2, z], [x, h.deckY(s, h.hb(s)) + 0.05, side * (h.hb(s) - 0.05)], 0.006, M.white);
    }
  });
}

/** Mooring cleats at the bow and quarters (near only). */
function cleats(a: Acc, h: Hull, q: Q, list: number[]) {
  if (!q.det) return;
  a.both((side) => {
    for (const s of list) {
      const z = side * (h.hb(s) - 0.12), y = h.deckY(s, h.hb(s) - 0.12);
      a.tube([[h.X(s) - 0.1, y + 0.05, z], [h.X(s) - 0.06, y + 0.06, z], [h.X(s) + 0.06, y + 0.06, z], [h.X(s) + 0.1, y + 0.05, z]], 0.016, 4, M.steel);
      a.tube([[h.X(s), y, z], [h.X(s), y + 0.06, z]], 0.02, 4, M.steel);
    }
  });
}

/** Outboard on the transom at (x, y) (y = transom top), `k` size (1 ≈ 150 hp), tilted up by `tilt` rad. */
function outboard(a: Acc, q: Q, x: number, y: number, z: number, k: number, tilt: number) {
  const T = new THREE.Matrix4().makeTranslation(x, y, z).multiply(new THREE.Matrix4().makeRotationZ(-tilt)).multiply(new THREE.Matrix4().makeScale(k, k, k));
  a.xf(T, () => {
    const nc = q.det ? 3 : q.mid ? 2 : 1;
    const cx = -0.36;
    const ring = (dx: number, hx: number, hz: number, r: number, yy: number) => rrLoop(cx + dx, 0, hx, hz, r, nc, yy);
    // cowling: a rounded, slightly wedge-shaped hood, widest at mid height, domed top
    shell(a, [ring(0.03, 0.22, 0.17, 0.13, -0.04), ring(0, 0.3, 0.245, 0.19, 0.18), ring(-0.01, 0.31, 0.25, 0.2, 0.4), ring(-0.02, 0.27, 0.215, 0.18, 0.55), ring(-0.035, 0.17, 0.13, 0.11, 0.63)],
      [M.trim, M.trim, M.trim, M.trim], M.trim, 0.02);
    // lower cowl and midsection
    shell(a, [ring(0.05, 0.16, 0.095, 0.08, -0.3), ring(0.04, 0.19, 0.12, 0.1, -0.04)], [M.trim], null);
    if (q.lod === 2) return;
    // leg (streamlined), anti-ventilation plate, gearcase torpedo, skeg, prop
    a.tube([[cx + 0.06, -0.3, 0], [cx + 0.07, -0.62, 0], [cx + 0.06, -0.84, 0]], (i) => [0.075, 0.06, 0.055][i], 6, M.trim, { ell: [0.45, 1], up: [1, 0, 0] });
    rbox(a, q, cx + 0.03, -0.63, 0, 0.21, 0.11, 0.016, 0.06, M.trim, M.trim, true);
    a.tube([[cx - 0.13, -0.87, 0], [cx + 0.05, -0.87, 0], [cx + 0.19, -0.87, 0]], (i) => [0.04, 0.056, 0.03][i], 6, M.trim, { caps: true });
    a.both((sd) => a.grid([[[cx + 0.02, -0.9, 0.006 * sd], [cx + 0.13, -0.9, 0.006 * sd]], [[cx - 0.0, -1.0, 0.004 * sd], [cx + 0.06, -0.99, 0.004 * sd]]], M.trim, [0, 0, sd]));
    if (q.det) {
      a.lathe([[0.001, 0], [0.04, 0.01], [0.035, 0.08], [0.001, 0.1]], 6, M.prop, new THREE.Matrix4().makeTranslation(cx - 0.13, -0.87, 0).multiply(new THREE.Matrix4().makeRotationZ(Math.PI / 2)));
      for (let b = 0; b < 3; b++) {
        const f = (b / 3) * Math.PI * 2;
        const dir: P3 = [0, Math.cos(f), Math.sin(f)], tw: P3 = [0, -Math.sin(f), Math.cos(f)];
        const c0: P3 = [cx - 0.18, -0.87, 0];
        const blade = [addv(c0, scl(dir, 0.03)), addv(addv(c0, scl(dir, 0.17)), [0.02, 0, 0])];
        a.both((sd) => a.grid([blade.map((p) => addv(p, scl(tw, 0.045))), blade.map((p) => addv(p, scl(tw, -0.045)))].map((r) => r.map((p) => addv(p, [0.004 * sd, 0, 0]))), M.prop, [sd, 0, 0]));
      }
      // clamp bracket on the transom, steering arm
      rbox(a, q, -0.06, -0.24, 0, 0.06, 0.13, 0.28, 0.02, M.dark, M.dark, true);
      a.tube([[cx + 0.2, 0.06, 0], [cx + 0.45, 0.08, 0]], 0.018, 4, M.dark);
    }
  });
}

/** Mast: an elliptical aluminium tube tapering at the top. */
function mast(a: Acc, q: Q, x: number, y0: number, y1: number, r: number) {
  a.tube([[x, y0 - 0.05, 0], [x, lerp(y0, y1, 0.6), 0], [x, y1, 0]], (i) => [r, r * 0.95, r * 0.6][i], q.det ? 8 : q.mid ? 5 : 4, M.mastAlu, { ell: [0.7, 1], caps: true });
}

// ------------------------------------------------------------------ windows (shader regions)
/** A dark window drawn by the shader: mode 0 = on the sides (x/y, |z| in [z0, z1]), 1 = on fronts/backs
 *  (z/y in [z0, z1], x in [x0, x1]); pat = which surfaces (1 hull, 4 cabin, 5 canvas). */
interface Win { x0: number; x1: number; y0: number; y1: number; z0: number; z1: number; mode: 0 | 1; pat: number; slant: number; r: number }
const sideWin = (x0: number, x1: number, y0: number, y1: number, pat: number, slant = 0, r = 0.05, z0 = 0.2): Win => ({ x0, x1, y0, y1, z0, z1: 50, mode: 0, pat, slant, r });
const frontWin = (x0: number, x1: number, z0: number, z1: number, y0: number, y1: number, pat: number, r = 0.04): Win => ({ x0, x1, y0, y1, z0, z1, mode: 1, pat, slant: 0, r });

/** What a boat type builds: geometry plus where its lines are made fast (template coordinates). */
interface Built { geo: THREE.BufferGeometry; wins: Win[]; tris: number; ends: { xs: number; ys: number; ws: number; xb: number; yb: number } }
const done = (a: Acc, wins: Win[], h: Hull): Built => {
  const geo = a.build();
  return { geo, wins, tris: a.tris, ends: { xs: h.X(0.03), ys: h.deckY(0.03, h.hb(0.03)) + 0.05, ws: h.hb(0.03) - 0.12, xb: h.X(0.93), yb: h.sy(0.93) + 0.05 } };
};

// ------------------------------------------------------------------ boat types
/** Cruising sloop (~9-10 m; over 11 m two spreaders and hull windows), optionally with a bimini. */
function sailboat(q: Q, L: number, bimini: boolean): Built {
  const a = new Acc();
  const big = L > 11;
  const B = L * 0.33;
  const fs = 0.35 + 0.068 * L, fb = fs + 0.16 + 0.012 * L;
  const h = new Hull({ L: L * 0.99, B, x0: -L / 2, fs, fb, sag: 0.03, sheerP: 1.6, tr: 0.82, maxAt: 0.45, bowP: 1.75, draft: 0.055 * L, aftRise: 0.8,
    sff: 0.965, stemP: 1.5, dr0: 0, dr1: 0, fl0: 0.03, fl1: 0.12, chine: false, bilgeE: 2.6, trRake: 0.12, camber: 0.05 });
  const cs0 = 0.025, cs1 = big ? 0.33 : 0.36, cabF = big ? 0.76 : 0.74;
  const ss = stations(q.st, [cs0, cs1]);
  buildHull(a, h, ss, q, M.hull, { m: M.white, r: 0.022 + 0.0015 * L });
  const floor = fs * 0.46;
  buildDeck(a, h, ss, {
    deckM: M.nonskid, toe: { h: 0.045, w: 0.045, m: M.alu },
    wells: [{ s0: cs0, s1: cs1, floor, seatH: fs * 0.4, seatW: 0.42 + 0.01 * L, coam: 0.12, coamW: 0.05, side: 0.3, floorM: M.deck, wallM: M.gel, seatM: M.deck, coamM: M.gel }],
  }, q);
  // cabin trunk
  const xa = h.X(cs1), xf = h.X(cabF);
  const w0 = h.hb(0.48) - 0.34 - 0.012 * L;
  const yTopA = h.sy(cs1) + 0.44 + 0.01 * L, yTopF = h.sy(cabF) + 0.3;
  const yTop = (x: number) => lerp(yTopA, yTopF, clamp((x - xa) / (xf - xa), 0, 1));
  const p0: Plan = { xa, xf, w: w0, nose: (xf - xa) * 0.55, ra: 0.12, np: 0.85 };
  const p1: Plan = { ...p0, xa: xa + 0.03, xf: xf - 0.24, w: w0 - 0.09, nose: (xf - xa) * 0.5 };
  const base = (x: number) => h.sy(h.S(x)) - 0.04;
  const rings = q.lod === 2
    ? [planLoop(p0, q, base), planLoop(p1, q, (x) => yTop(x))]
    : [planLoop(p0, q, base), planLoop(p1, q, (x) => yTop(x) - 0.045), planLoop(inset(p1, 0.03), q, (x) => yTop(x) - 0.012), planLoop(inset(p1, 0.065), q, (x) => yTop(x))];
  shell(a, rings, [M.cabin, M.cabin, M.cabin], M.nonskid, 0.03);
  const ym = h.sy(0.5), ymf = h.sy(cabF);
  const cl = xf - xa;
  const wins: Win[] = [
    sideWin(xa + 0.16, xa + cl * 0.6, ym + 0.17, ym + 0.31, 4, -0.9, 0.05),
    sideWin(xa + cl * 0.65, xa + cl * 0.78, ym + 0.19, ym + 0.29, 4, -0.5, 0.05),
    frontWin(xa - 0.1, xa + 0.06, -0.27, 0.27, ym - 0.02, yTopA - 0.02, 4, 0.03),
    frontWin(xf - 0.45, xf + 0.05, -w0 * 0.55, w0 * 0.55, ymf + 0.09, ymf + 0.2, 4, 0.04),
  ];
  if (big) wins.push(sideWin(h.X(0.45), h.X(0.6), fs * 0.62, fs * 0.74, 1, -0.6, 0.05, 0.5));
  const mx = h.X(0.6), mBase = yTop(mx), mTop = 1.36 * L + 0.4, mr = 0.0085 * L;
  // sprayhood over the companionway (clear panels in front)
  {
    const xs0 = xa + 0.6 + 0.02 * L, xs1 = xa - 0.2 - 0.01 * L;
    const W = w0 - 0.06, H = 0.62 + 0.012 * L;
    const n = q.det ? 8 : q.mid ? 4 : 2, m = q.det ? 10 : q.mid ? 6 : 4;
    const rowsS: P3[][] = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n, x = lerp(xs0, xs1, t);
      const hh = H * Math.pow(sstep(0, 1, t * 1.15), 0.55) + 0.02;
      const yb = yTop(Math.max(x, xa + 0.02)) - 0.01;
      const ring: P3[] = [];
      for (let k = 0; k <= m; k++) { const f = -Math.PI / 2 + (k / m) * Math.PI; const sz = Math.sin(f), cz = Math.cos(f); ring.push([x, yb + hh * Math.pow(Math.abs(cz), 0.7), W * Math.sign(sz) * Math.pow(Math.abs(sz), 0.6)]); }
      rowsS.push(ring);
    }
    a.grid(rowsS, M.canvas, (p) => [0.2, p[1] - yTopA, p[2]]);
    a.cap(rowsS[rowsS.length - 1], M.dark, [-1, 0, 0]);
    wins.push(frontWin(xs1 + 0.25, xs0, -W * 0.85, -0.05, yTopA + 0.14, yTopA + H * 0.8, 5, 0.05));
    wins.push(frontWin(xs1 + 0.25, xs0, 0.05, W * 0.85, yTopA + 0.14, yTopA + H * 0.8, 5, 0.05));
  }
  // mast, spreaders, rigging
  mast(a, q, mx, mBase, mTop, mr);
  const spr = big ? [0.36, 0.64] : [0.52];
  const cpZ = h.hb(0.58) - 0.1, cpX = mx - 0.12, cpY = h.deckY(0.58, cpZ) + 0.04;
  const tips: P3[][] = [[], []];
  const yFore = lerp(mBase, mTop, big ? 0.97 : 0.88);
  const wr = 0.004 + 0.0003 * L;
  const stem: P3 = [h.X(1) - 0.04, h.sy(1) + 0.08, 0];
  if (q.mid) {
    for (const f of spr) {
      const y = lerp(mBase, mTop, f), sl = (0.105 - (f - 0.36) * 0.1) * L;
      a.both((side) => {
        const tip: P3 = [mx - 0.18, y + 0.06, side * sl];
        a.tube([[mx, y, side * mr * 0.6], tip], 0.018 * (L / 9), 3, M.mastAlu, { ell: [0.4, 1] });
        tips[side > 0 ? 0 : 1].push(tip);
      });
    }
    a.both((side) => {
      const cp: P3 = [cpX, cpY, side * cpZ];
      const path: P3[] = [cp, ...tips[side > 0 ? 0 : 1], [mx, mTop - 0.25, side * 0.03]];
      for (let i = 0; i < path.length - 1; i++) wire(a, path[i], path[i + 1], wr);
      const yS = lerp(mBase, mTop, spr[0]);
      wire(a, [cpX + 0.4, cpY, side * (cpZ - 0.04)], [mx, yS, side * 0.03], wr);
      if (q.det) wire(a, [cpX - 0.45, cpY, side * (cpZ - 0.02)], [mx, yS, side * 0.03], wr);
    });
    wire(a, [mx - mr, mTop - 0.05, 0], [h.xAt(0, h.sy(0)) + 0.12, h.sy(0) + 0.06, 0], wr);
  }
  // furled genoa on the forestay (its UV strip outermost: the canvas colour)
  {
    const n = q.det ? 8 : 3;
    const pts: P3[] = [];
    for (let i = 0; i <= n; i++) pts.push(lerp3(stem, [mx + mr, yFore, 0], 0.035 + 0.9 * (i / n)));
    a.tube(pts, (i) => { const t = i / n; return (0.011 + 0.048 * Math.pow(1 - t, 1.8) * sstep(0, 0.05, t)) * (L / 9); }, q.det ? 6 : 3, M.canvas, { caps: q.det });
    if (q.mid) wire(a, stem, [mx + mr, yFore, 0], wr);
    if (q.det) a.tube([stem, pts[0]], 0.04 * (L / 9), 6, M.alu);
  }
  // boom with the stack-pack sail cover
  const by = mBase + 0.9 + 0.01 * L, bl = 0.42 * L;
  const bEnd: P3 = [mx - bl, by + 0.22, 0];
  a.tube([[mx - mr, by, 0], bEnd], 0.06 * (L / 9), q.det ? 6 : 4, M.mastAlu, { ell: [0.55, 1], caps: q.det });
  {
    const n = q.det ? 9 : q.mid ? 4 : 2, m = q.det ? 10 : q.mid ? 6 : 4;
    const rowsB: P3[][] = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      const p = lerp3([mx - mr - 0.1, by, 0], bEnd, 0.03 + 0.9 * t);
      const ww = (0.2 - 0.07 * t) * (L / 9), hh = (0.36 - 0.18 * t) * (L / 9);
      const ring: P3[] = [];
      for (let k = 0; k < m; k++) { const f = (k / m) * Math.PI * 2; const c = Math.cos(f), sn = Math.sin(f); ring.push([p[0], p[1] + 0.02 + hh * 0.5 + hh * 0.5 * Math.sign(c) * Math.pow(Math.abs(c), 0.7), ww * Math.sign(sn) * Math.pow(Math.abs(sn), 0.8)]); }
      rowsB.push(ring);
    }
    a.grid(rowsB, M.canvas, radial(rowsB), { wrap: true });
    a.fan(rowsB[0], centroid(rowsB[0]), M.canvas, [1, 0, 0]);
    a.fan(rowsB[n], centroid(rowsB[n]), M.canvas, [-1, 0, 0]);
    if (q.det) {
      a.both((side) => { for (const f of [0.35, 0.7]) wire(a, [mx, by + 2.2 * (L / 9), side * 0.03], lerp3([mx, by + 0.3, side * 0.12], [bEnd[0], bEnd[1] + 0.2, side * 0.1], f), 0.003); });
      wire(a, [mx - 0.05, mBase + 0.15, 0], [mx - 0.9, by - 0.02, 0], 0.016, M.alu);
      wire(a, [bEnd[0] + 0.5, bEnd[1] - 0.05, 0], [bEnd[0] + 0.45, h.sy(0.15) + 0.1, 0], 0.006, M.white);
      wire(a, [mx, mTop, 0], [mx - 0.05, mTop + 0.9, 0], 0.006, M.dark);
      wire(a, [mx, mTop + 0.05, 0], [mx + 0.25, mTop + 0.08, 0], 0.01, M.dark);
    }
  }
  // pulpit, pushpit, stanchions with lifelines
  const rr = 0.012 + 0.0006 * L;
  pulpit(a, h, q, 0.86, 0.62, rr);
  if (q.mid) a.both((side) => {
    const ht = 0.65;
    const pts: P3[] = [];
    for (const s of q.det ? [0.13, 0.08, 0.035, 0.012] : [0.13, 0.04, 0.012]) pts.push([h.X(s), h.deckY(s, h.hb(s)) + ht, side * (h.hb(s) - 0.06)]);
    pts.push([h.X(0.01), h.deckY(0, 0) + ht, side * h.hb(0) * 0.45]);
    rail(a, q, pts, rr);
    for (const p of [pts[0], pts[pts.length - 1]]) rail(a, q, [[p[0], h.deckY(h.S(p[0]), p[2]) - 0.02, p[2]], p], rr);
  });
  stanchions(a, h, q, big ? [0.24, 0.36, 0.48, 0.6, 0.72] : [0.25, 0.4, 0.55, 0.7], 0.62, rr, [0.13, 0.86]);
  // wheel, winches, hatches, handrails
  if (q.det) {
    const wx = h.X(0.11), wr2 = big ? 0.5 : 0.36, wy = floor + wr2 + 0.22;
    const ring: P3[] = [];
    for (let k = 0; k < 16; k++) { const f = (k / 16) * Math.PI * 2; ring.push([wx, wy + Math.sin(f) * wr2, Math.cos(f) * wr2]); }
    a.tube(ring, 0.014, 4, M.steel, { close: true, up: [1, 0, 0] });
    for (let k = 0; k < 3; k++) { const f = (k / 3) * Math.PI * 2 + 0.3; wire(a, [wx, wy, 0], [wx, wy + Math.sin(f) * wr2, Math.cos(f) * wr2], 0.01, M.steel); }
    a.tube([[wx + 0.25, floor, 0], [wx + 0.12, wy - 0.05, 0], [wx, wy, 0]], 0.07, 6, M.white);
    const winch = (x: number, y: number, z: number, k: number) => a.lathe([[0.001, 0], [0.07 * k, 0], [0.07 * k, 0.05 * k], [0.055 * k, 0.12 * k], [0.03 * k, 0.13 * k], [0.001, 0.135 * k]], 8, M.steel, new THREE.Matrix4().makeTranslation(x, y, z));
    a.both((side) => {
      const s = cs1 - 0.06, zc = h.hb(s) - 0.3 - 0.045 - 0.025;
      winch(h.X(s), h.deckY(s, zc) + 0.12, side * zc, 1);
      winch(xa + 0.15, yTop(xa + 0.15), side * (w0 - 0.25), 0.8);
      a.tube([[xa + 0.25, yTop(xa + 0.25), side * (w0 - 0.2)], [xa + 0.3, yTop(xa + 0.3) + 0.06, side * (w0 - 0.2)], [xa + cl * 0.6, yTop(xa + cl * 0.6) + 0.06, side * (w0 - 0.22)], [xa + cl * 0.65, yTop(xa + cl * 0.65), side * (w0 - 0.22)]], 0.018, 4, M.teak);
    });
    const hatch = (x: number, y: number, s: number) => { rbox(a, q, x, y - 0.02, 0, s, s, 0.06, 0.06, M.alu, M.glass); };
    hatch(xa + cl * 0.72, yTop(xa + cl * 0.72), 0.24);
    hatch(h.X(0.82), h.deckY(0.82, 0), 0.26);
  }
  if (bimini) {
    // bimini over the helm on a stainless frame
    const x0 = h.X(0.04), x1 = h.X(0.2), yb = floor + 1.95, W = h.hb(0.12) - 0.12;
    const n = q.det ? 6 : 2, m = q.det ? 9 : 4;
    const top: P3[][] = [];
    for (let i = 0; i <= n; i++) { const x = lerp(x0, x1, i / n); const ring: P3[] = []; for (let k = 0; k <= m; k++) { const z = lerp(-W, W, k / m); ring.push([x, yb + 0.12 * (1 - (z / W) ** 2) + 0.05 * Math.sin((i / n) * Math.PI), z]); } top.push(ring); }
    a.grid(top, M.canvas, [0, 1, 0]);
    a.grid(top.map((r) => r.map((p) => [p[0], p[1] - 0.02, p[2]] as P3)), M.canvas, [0, -1, 0]);
    if (q.mid) a.both((side) => { for (const x of [x0 + 0.05, x1 - 0.05]) rail(a, q, [[x, h.deckY(h.S(x), h.hb(h.S(x))), side * (h.hb(h.S(x)) - 0.08)], [x, yb - 0.02, side * W]], 0.012); });
  }
  cleats(a, h, q, [0.04, 0.95]);
  fenders(a, h, q, [0.32, 0.6], 0.09 + 0.004 * L, 0.5 + 0.015 * L, M.fender);
  return done(a, wins, h);
}

/** Sport cruiser ~9 m: deep-V hull, coachroof with a wraparound windscreen, aft cockpit, swim platform;
 *  with a radar arch or a hardtop. */
function cruiser(q: Q, L: number, hardtop: boolean): Built {
  const a = new Acc();
  const plat = 0.075 * L;
  const B = L * 0.33;
  const fs = 0.28 + 0.08 * L, fb = fs + 0.3;
  const h = new Hull({ L: L - plat, B, x0: -L / 2 + plat, fs, fb, sag: 0.02, sheerP: 2.2, tr: 0.92, maxAt: 0.36, bowP: 1.65, draft: 0.05 * L, aftRise: 0,
    sff: 0.86, stemP: 1.35, dr0: 0.34, dr1: 0.86, fl0: 0.06, fl1: 0.3, chine: true, bilgeE: 2, trRake: 0.18, camber: 0.07 });
  const cs0 = 0.03, cs1 = 0.42;
  const ss = stations(q.st, [cs0, cs1]);
  buildHull(a, h, ss, q, M.hull, { m: M.steel, r: 0.03 });
  const floor = 0.42 + 0.01 * L;
  buildDeck(a, h, ss, {
    deckM: M.nonskid, toe: null,
    wells: [{ s0: cs0, s1: cs1, floor, seatH: 0.42, seatW: 0.5, coam: 0, coamW: 0, side: 0.16, floorM: M.deck, wallM: M.gel, seatM: M.cushion, coamM: M.gel }],
  }, q);
  swimPlatform(a, h, q, -L / 2, 0.32, 0.1, h.hb(0) * 0.94, M.deck);
  // coachroof: white band, wraparound tinted windscreen, white roof
  const xa = h.X(cs1), xf = h.X(0.8);
  const w0 = h.hb(0.5) - 0.17;
  const dk = (x: number) => h.deckY(h.S(x), 0);
  const p0: Plan = { xa, xf, w: w0, nose: (xf - xa) * 0.62, ra: 0.1, np: 1.1 };
  const rings = [
    planLoop(p0, q, (x) => h.sy(h.S(x)) - 0.05),
    planLoop({ ...p0, xf: xf - 0.08, w: w0 - 0.02 }, q, (x) => dk(x) + 0.1),
    planLoop({ ...p0, xa: xa + 0.02, xf: xf - 0.75, w: w0 - 0.15, nose: (xf - xa) * 0.5 }, q, (x) => dk(xa) + 0.5 + (dk(x) - dk(xa)) * 0.3),
    planLoop({ ...p0, xa: xa + 0.03, xf: xf - 0.82, w: w0 - 0.17, nose: (xf - xa) * 0.47 }, q, (x) => dk(xa) + 0.55 + (dk(x) - dk(xa)) * 0.3),
    planLoop({ ...p0, xa: xa + 0.06, xf: xf - 0.88, w: w0 - 0.21, nose: (xf - xa) * 0.45 }, q, (x) => dk(xa) + 0.58 + (dk(x) - dk(xa)) * 0.3),
  ];
  shell(a, rings, [M.cabin, M.glass, M.white, M.white], M.gel, 0.03);
  const ymA = dk(xa);
  const wins: Win[] = [
    frontWin(xa - 0.1, xa + 0.06, -0.3, 0.3, ymA - 0.05, ymA + 0.48, 4, 0.05),
    sideWin(h.X(0.53), h.X(0.73), fs * 0.62, fs * 0.74, 1, -0.9, 0.035, 0.6),
  ];
  if (q.det) {
    // helm seat, aft bench back
    rbox(a, q, xa - 0.45, floor, -(w0 - 0.35), 0.28, 0.28, 0.5, 0.08, M.white, M.white, false, 0.05);
    rbox(a, q, xa - 0.45, floor + 0.5, -(w0 - 0.35), 0.3, 0.3, 0.12, 0.08, M.cushion);
    rbox(a, q, h.X(0.08), floor + 0.42, 0, 0.12, h.hb(0.08) - 0.25, 0.4, 0.06, M.cushion);
  }
  if (hardtop) {
    // hardtop over the helm on pillars, its front resting on the windscreen frame
    const x0 = xa - 1.5 - 0.05 * L, x1 = xa + 0.45, y = ymA + 1.72;
    const hp: Plan = { xa: x0, xf: x1, w: w0 - 0.05, nose: 0.6, ra: 0.2, np: 1.2 };
    const hr = [planLoop(hp, q, () => y), planLoop(inset(hp, 0.05), q, () => y + 0.1), planLoop(inset(hp, 0.12), q, () => y + 0.13)];
    shell(a, hr, [M.white, M.white], M.gel, 0.02);
    a.fan(hr[0], [lerp(x0, x1, 0.5), y + 0.01, 0], M.white, [0, -1, 0]);
    a.both((side) => {
      const xs = x0 + 0.2, zs = h.hb(h.S(xs)) - 0.14;
      a.tube([[xs - 0.05, h.deckY(h.S(xs), zs), side * zs], [xs, y + 0.02, side * (w0 - 0.22)]], 0.06, q.det ? 6 : 4, M.white, { ell: [0.6, 1] });
      a.tube([[x1 - 0.42, dk(x1 - 0.42) + 0.5, side * (w0 - 0.16)], [x1 - 0.2, y + 0.02, side * (w0 - 0.12)]], 0.05, q.det ? 6 : 4, M.white, { ell: [0.6, 1] });
    });
  } else {
    // radar arch over the cockpit: a flat, tapering inverted U
    const ax = h.X(0.16);
    const az = h.hb(0.16) - 0.12, ay = floor + 1.55;
    const pts: P3[] = [[ax - 0.3, h.deckY(0.16, az), az], [ax - 0.12, ay - 0.35, az * 0.94], [ax, ay - 0.05, az * 0.7], [ax + 0.02, ay, az * 0.3], [ax + 0.02, ay, -az * 0.3], [ax, ay - 0.05, -az * 0.7], [ax - 0.12, ay - 0.35, -az * 0.94], [ax - 0.3, h.deckY(0.16, az), -az]];
    a.tube(pts, (i) => [0.26, 0.24, 0.21, 0.2, 0.2, 0.21, 0.24, 0.26][i], q.det ? 8 : 4, M.white, { ell: [0.28, 1], up: [1, 0, 0] });
    a.lathe([[0.001, 0], [0.22, 0.02], [0.24, 0.12], [0.18, 0.22], [0.001, 0.25]], q.det ? 12 : 6, M.white, new THREE.Matrix4().makeTranslation(ax, ay + 0.05, 0));
  }
  pulpit(a, h, q, 0.6, 0.55, 0.014);
  if (q.det) {
    rbox(a, q, h.X(0.66), h.deckY(0.66, 0) - 0.02, 0, 0.45, w0 * 0.55, 0.12, 0.08, M.cushion);
    // anchor in its bow roller
    a.tube([[h.X(0.97), h.sy(1) + 0.02, 0], [h.X(1) + 0.12, h.sy(1) - 0.05, 0], [h.X(1) + 0.1, h.sy(1) - 0.25, 0]], 0.035, 4, M.steel);
  }
  cleats(a, h, q, [0.05, 0.92]);
  fenders(a, h, q, [0.3, 0.58], 0.1, 0.55, M.fender);
  return done(a, wins, h);
}

/** Flybridge motor yacht ~13.5 m: saloon with a glass band, flybridge with a bimini, hull windows. */
function flybridge(q: Q, L: number): Built {
  const a = new Acc();
  const plat = 0.06 * L;
  const B = L * 0.31;
  const fs = 0.35 + 0.075 * L, fb = fs + 0.45;
  const h = new Hull({ L: L - plat, B, x0: -L / 2 + plat, fs, fb, sag: 0.03, sheerP: 2.0, tr: 0.94, maxAt: 0.38, bowP: 1.6, draft: 0.055 * L, aftRise: 0,
    sff: 0.86, stemP: 1.3, dr0: 0.3, dr1: 0.82, fl0: 0.06, fl1: 0.27, chine: true, bilgeE: 2, trRake: 0.12, camber: 0.09 });
  const cs0 = 0.02, cs1 = 0.2;
  const ss = stations(q.st, [cs0, cs1]);
  buildHull(a, h, ss, q, M.hull, { m: M.steel, r: 0.04 });
  const floor = fs - 0.55;
  buildDeck(a, h, ss, {
    deckM: M.deck, toe: { h: 0.14, w: 0.08, m: M.gel },
    wells: [{ s0: cs0, s1: cs1, floor, seatH: 0, seatW: 0, coam: 0, coamW: 0, side: 0.05, floorM: M.deck, wallM: M.gel, seatM: M.gel, coamM: M.gel }],
  }, q);
  swimPlatform(a, h, q, -L / 2, 0.35, 0.12, h.hb(0) * 0.95, M.deck);
  const xa = h.X(cs1), xf = h.X(0.7);
  const w0 = h.hb(0.45) - 0.42;
  const dk = (x: number) => h.deckY(h.S(x), 0);
  const dA = dk(xa);
  const p0: Plan = { xa, xf, w: w0, nose: (xf - xa) * 0.45, ra: 0.15, np: 1.15 };
  const yb = (k: number) => (x: number) => dA + k + (dk(x) - dA) * (k < 0.9 ? 0.7 : 0.25);
  const rings = [
    planLoop(p0, q, (x) => h.sy(h.S(x)) - 0.06),
    planLoop({ ...p0, xf: xf - 0.1 }, q, yb(0.78)),
    planLoop({ ...p0, xa: xa + 0.03, xf: xf - 1.0, w: w0 - 0.12, nose: (xf - xa) * 0.4 }, q, yb(1.62)),
    planLoop({ ...p0, xa: xa + 0.03, xf: xf - 1.05, w: w0 - 0.1, nose: (xf - xa) * 0.4 }, q, yb(1.82)),
    planLoop({ ...p0, xa: xa + 0.08, xf: xf - 1.12, w: w0 - 0.15, nose: (xf - xa) * 0.38 }, q, yb(1.86)),
  ];
  shell(a, rings, [M.cabin, M.glass, M.white, M.white], M.gel, 0.02);
  const fy = dA + 1.86;
  // flybridge: coaming block (overhanging the cockpit), seating, helm, bimini, radar arch
  const fx0 = h.X(0.11), fx1 = h.X(0.55), fw = w0 - 0.05;
  const fp: Plan = { xa: fx0, xf: fx1, w: fw, nose: 1.2, ra: 0.25, np: 1.2 };
  const fr = q.lod === 2
    ? [planLoop(fp, q, () => fy - 0.02), planLoop(fp, q, () => fy + 0.48)]
    : [planLoop(fp, q, () => fy - 0.02), planLoop(fp, q, () => fy + 0.42), planLoop(inset(fp, 0.04), q, () => fy + 0.47), planLoop(inset(fp, 0.1), q, () => fy + 0.48)];
  shell(a, fr, [M.white, M.white, M.white], M.gel, 0.0);
  a.fan(fr[0], [lerp(fx0, fx1, 0.5), fy - 0.02, 0], M.white, [0, -1, 0]);
  if (q.mid) a.both((side) => rail(a, q, [[fx0 + 0.2, floor, side * (fw - 0.3)], [fx0 + 0.2, fy, side * (fw - 0.3)]], 0.04, M.steel));
  const wins: Win[] = [frontWin(xa - 0.1, xa + 0.08, -w0 + 0.25, w0 - 0.25, dA + 0.05, dA + 1.55, 4, 0.04)];
  for (const [s0, s1] of [[0.4, 0.5], [0.52, 0.62], [0.64, 0.7]]) wins.push(sideWin(h.X(s0), h.X(s1), fs * 0.56, fs * 0.7, 1, -0.6, 0.05, 0.8));
  const bx0 = h.X(0.16), bx1 = h.X(0.42), byy = fy + 2.0, bw = fw - 0.1;
  {
    const n = q.det ? 6 : 2, m = q.det ? 9 : 4;
    const top: P3[][] = [];
    for (let i = 0; i <= n; i++) { const x = lerp(bx0, bx1, i / n); const ring: P3[] = []; for (let k = 0; k <= m; k++) { const z = lerp(-bw, bw, k / m); ring.push([x, byy + 0.14 * (1 - (z / bw) ** 2) + 0.06 * Math.sin((i / n) * Math.PI), z]); } top.push(ring); }
    a.grid(top, M.canvas, [0, 1, 0]);
    a.grid(top.map((r) => r.map((p) => [p[0], p[1] - 0.02, p[2]] as P3)), M.canvas, [0, -1, 0]);
    if (q.mid) a.both((side) => { for (const x of [bx0 + 0.1, bx1 - 0.1]) rail(a, q, [[x, fy + 0.47, side * (bw - 0.05)], [x, byy - 0.02, side * (bw - 0.02)]], 0.02); });
  }
  if (q.det) {
    rbox(a, q, fx1 - 1.3, fy + 0.47, 0.5, 0.35, 0.45, 0.55, 0.08, M.white, M.white);
    a.grid([[[fx1 - 1.0, fy + 1.0, 0.92], [fx1 - 1.0, fy + 1.0, 0.08]], [[fx1 - 0.88, fy + 1.24, 0.92], [fx1 - 0.88, fy + 1.24, 0.08]]], M.smoke, [1, 0.5, 0]);
    rbox(a, q, fx0 + 0.5, fy + 0.47, 0, 0.3, fw - 0.3, 0.42, 0.08, M.cushion);
    a.both((side) => rbox(a, q, lerp(fx0, fx1, 0.38), fy + 0.47, side * (fw - 0.42), 0.8, 0.25, 0.42, 0.08, M.cushion));
    rbox(a, q, h.X(0.78), h.deckY(0.78, 0) - 0.02, 0, 0.6, w0 * 0.6, 0.13, 0.1, M.cushion);
    a.tube([[h.X(0.97), h.sy(1) + 0.03, 0], [h.X(1) + 0.15, h.sy(1) - 0.05, 0], [h.X(1) + 0.12, h.sy(1) - 0.3, 0]], 0.045, 4, M.steel);
  }
  const ax = h.X(0.3), ay = byy + 0.25;
  a.both((side) => a.tube([[ax, fy + 0.47, side * (bw - 0.15)], [ax + 0.15, ay - 0.1, side * 0.55], [ax + 0.2, ay, side * 0.3]], 0.06, q.ts + 1, M.white));
  a.tube([[ax + 0.2, ay, 0.35], [ax + 0.2, ay, -0.35]], 0.06, q.ts + 1, M.white);
  a.lathe([[0.001, 0], [0.28, 0.02], [0.3, 0.14], [0.22, 0.26], [0.001, 0.3]], q.det ? 12 : 6, M.white, new THREE.Matrix4().makeTranslation(ax + 0.2, ay + 0.05, 0));
  if (q.det) { wire(a, [ax + 0.3, ay, 0.4], [ax + 0.2, ay + 1.4, 0.45], 0.01, M.white); wire(a, [ax + 0.3, ay, -0.4], [ax + 0.2, ay + 1.1, -0.45], 0.01, M.white); }
  pulpit(a, h, q, 0.55, 0.7, 0.016);
  stanchions(a, h, q, [0.3, 0.42], 0.75, 0.016, null);
  cleats(a, h, q, [0.04, 0.9]);
  fenders(a, h, q, [0.25, 0.45, 0.65], 0.12, 0.65, M.fender);
  return done(a, wins, h);
}

/** Small cabin day-cruiser ~6.5 m: cuddy forward, wraparound windscreen, outboard; optionally a cockpit cover. */
function cuddy(q: Q, L: number, covered: boolean, tilt: number): Built {
  const a = new Acc();
  const ob = 0.075 * L;
  const B = L * 0.375;
  const fs = 0.3 + 0.075 * L, fb = fs + 0.27;
  const h = new Hull({ L: L - ob, B, x0: -L / 2 + ob, fs, fb, sag: 0.02, sheerP: 2.0, tr: 0.9, maxAt: 0.36, bowP: 1.6, draft: 0.05 * L, aftRise: 0,
    sff: 0.85, stemP: 1.35, dr0: 0.36, dr1: 0.85, fl0: 0.07, fl1: 0.3, chine: true, bilgeE: 2, trRake: -0.05, camber: 0.07 });
  const cs0 = 0.04, cs1 = 0.55;
  const ss = stations(q.st, [cs0, cs1]);
  buildHull(a, h, ss, q, M.hull, { m: M.rubber, r: 0.03 });
  const floor = 0.3;
  buildDeck(a, h, ss, {
    deckM: M.nonskid, toe: null,
    wells: [{ s0: cs0, s1: cs1, floor, seatH: 0, seatW: 0, coam: 0, coamW: 0, side: 0.15, floorM: M.deck, wallM: M.gel, seatM: M.gel, coamM: M.gel }],
  }, q);
  const xa = h.X(cs1), xf = h.X(0.86), w0 = h.hb(0.62) - 0.2;
  const dk = (x: number) => h.deckY(h.S(x), 0);
  const p0: Plan = { xa, xf, w: w0, nose: (xf - xa) * 0.7, ra: 0.08, np: 1.0 };
  const pT: Plan = { ...p0, xa: xa + 0.02, xf: xf - 0.25, w: w0 - 0.08 };
  shell(a, [planLoop(p0, q, (x) => h.sy(h.S(x)) - 0.04), planLoop(pT, q, (x) => dk(xa) + 0.26 + (dk(x) - dk(xa)) * 0.4), planLoop(inset(pT, 0.05), q, (x) => dk(xa) + 0.3 + (dk(x) - dk(xa)) * 0.4)], [M.cabin, M.cabin], M.nonskid, 0.02);
  const ym = dk(xa);
  const wins: Win[] = [sideWin(xa + 0.25, xa + 0.85, ym + 0.08, ym + 0.19, 4, -0.8, 0.04)];
  // wraparound windscreen (smoked) with a stainless top rail
  const n = q.det ? 7 : 3;
  const bot: P3[] = [], top: P3[] = [];
  for (let i = 0; i <= n; i++) {
    const f = -1 + (2 * i) / n;
    const z = f * (h.hb(cs1) - 0.12);
    const x = xa - 0.05 + 0.32 * (1 - f * f);
    bot.push([x, h.deckY(cs1, z) + 0.02, z]);
    top.push([x - 0.24, h.deckY(cs1, z) + 0.42 - 0.05 * f * f, z * 0.97]);
  }
  a.grid([bot, top], M.smoke, [1, 0.3, 0]);
  a.grid([bot, top].map((r) => r.map((p) => [p[0] - 0.012, p[1], p[2]] as P3)), M.smoke, [-1, 0, 0]);
  if (q.mid) rail(a, q, top, 0.014);
  if (q.det && !covered) {
    a.both((side) => rbox(a, q, xa - 0.75, floor, side * 0.42, 0.25, 0.24, 0.45, 0.08, M.white, M.cushion, false, 0.04));
    rbox(a, q, h.X(0.1), floor, 0, 0.25, h.hb(0.1) - 0.2, 0.45, 0.08, M.white, M.cushion);
  }
  if (covered) {
    // canvas cockpit cover from the windscreen to the transom
    const nx = q.det ? 7 : q.mid ? 3 : 2, m = q.det ? 9 : 4;
    const rows: P3[][] = [];
    for (let i = 0; i <= nx; i++) {
      const t = i / nx, s = lerp(cs1 - 0.03, cs0 - 0.03, t), x = h.X(s);
      const W = h.hb(s) - 0.06, yb2 = h.sy(s) + 0.03;
      const yt = lerp(top[0][1] + 0.04, yb2 + 0.18, Math.pow(t, 0.8));
      const ring: P3[] = [];
      for (let k = 0; k <= m; k++) { const f = -1 + (2 * k) / m; ring.push([x + (i === 0 ? -0.24 + 0.24 * f * f : 0), yb2 + (yt - yb2) * (1 - Math.pow(Math.abs(f), 3)), f * W]); }
      rows.push(ring);
    }
    a.grid(rows, M.canvas, (p) => [0, 1, p[2] * 0.2]);
  }
  outboard(a, q, h.xAt(0, h.sy(0)) - 0.02, h.sy(0) - 0.05, 0, 0.9 + 0.02 * L, tilt);
  pulpit(a, h, q, 0.62, 0.5, 0.013);
  cleats(a, h, q, [0.05, 0.92]);
  fenders(a, h, q, [0.3, 0.55], 0.09, 0.45, M.fender);
  return done(a, wins, h);
}

/** A centre console: rounded plan with a sloping top, small curved windscreen and a grab rail. */
function console(a: Acc, q: Q, cx: number, floor: number, hw: number, hl: number, ht: number) {
  // body: straight sides, rounded corners, the front face leaning forward a little; the dash (dark) slopes down
  // toward the helm behind it, the windscreen stands on its front edge
  const xa = cx - hl, xf = cx + hl;
  const p: Plan = { xa, xf, w: hw, nose: hl * 0.55, ra: 0.1, np: 1.4 };
  const dash = (x: number) => floor + ht - (xf - x) * 0.35;
  const rings = [planLoop(p, q, () => floor - 0.02), planLoop({ ...p, xf: xf + 0.03 }, q, (x) => dash(x) - 0.08), planLoop({ ...inset(p, 0.03), xf: xf - 0.01 }, q, dash)];
  shell(a, rings, [M.white, M.white], q.lod === 2 ? M.white : M.dark, 0.0);
  if (q.lod === 2) return;
  const n = q.det ? 6 : 3;
  const bot: P3[] = [], top: P3[] = [];
  for (let i = 0; i <= n; i++) {
    const f = -1 + (2 * i) / n;
    const x = xf - 0.1 - hl * 0.25 * f * f;
    bot.push([x, dash(x) + 0.005, f * (hw - 0.06)]);
    top.push([x - 0.11, dash(x) + 0.2 - 0.03 * f * f, f * (hw - 0.08)]);
  }
  a.grid([bot, top], M.glass, [1, 0.5, 0]);
  a.grid([bot, top].map((r) => r.map((pp) => [pp[0] - 0.006, pp[1], pp[2]] as P3)), M.glass, [-1, 0, 0]);
  if (q.det) {
    rail(a, q, top, 0.008, M.alu);
    rail(a, q, [bot[0], top[0]], 0.008, M.alu);
    rail(a, q, [bot[n], top[n]], 0.008, M.alu);
    // wheel on the dash, grab rail round the front
    const wx = xa - 0.08, wy = dash(xa) - 0.16;
    const ring: P3[] = [];
    for (let k = 0; k < 12; k++) { const f = (k / 12) * Math.PI * 2; ring.push([wx + 0.07 * Math.sin(f), wy + Math.sin(f) * 0.16, Math.cos(f) * 0.16]); }
    a.tube(ring, 0.013, 4, M.black, { close: true });
    a.tube([[xa + 0.01, wy + 0.01, 0], [wx, wy, 0]], 0.02, 4, M.black);
    rail(a, q, [[xf - 0.02, floor + 0.32, -hw - 0.02], [xf + 0.06, floor + 0.62, -hw - 0.02], [xf + 0.06, floor + 0.62, hw + 0.02], [xf - 0.02, floor + 0.32, hw + 0.02]], 0.012);
  }
}

/** Open runabout ~5 m with a centre console, leaning post, bow seats and an outboard. */
function runabout(q: Q, L: number, tilt: number): Built {
  const a = new Acc();
  const ob = 0.08 * L;
  const B = L * 0.4;
  const fs = 0.3 + 0.06 * L, fb = fs + 0.22;
  const h = new Hull({ L: L - ob, B, x0: -L / 2 + ob, fs, fb, sag: 0.02, sheerP: 2.0, tr: 0.88, maxAt: 0.38, bowP: 1.6, draft: 0.055 * L, aftRise: 0,
    sff: 0.86, stemP: 1.3, dr0: 0.34, dr1: 0.85, fl0: 0.06, fl1: 0.28, chine: true, bilgeE: 2, trRake: -0.06, camber: 0.04 });
  const cs0 = 0.05, cs1 = 0.82;
  const ss = stations(q.st, [cs0, cs1]);
  buildHull(a, h, ss, q, M.hull, { m: M.rubber, r: 0.025 });
  const floor = 0.2 + 0.01 * L;
  buildDeck(a, h, ss, {
    deckM: M.nonskid, toe: null,
    wells: [{ s0: cs0, s1: cs1, floor, seatH: 0, seatW: 0, coam: 0, coamW: 0, side: 0.11, floorM: M.nonskid, wallM: M.gel, seatM: M.gel, coamM: M.gel }],
  }, q);
  const cx = h.X(0.46);
  console(a, q, cx, floor, 0.3, 0.3, 0.88);
  if (q.det) {
    rbox(a, q, cx - 0.78, floor, 0, 0.2, 0.3, 0.6, 0.08, M.white, M.white, false, 0.06);
    rbox(a, q, cx - 0.78, floor + 0.6, 0, 0.24, 0.34, 0.1, 0.06, M.cushionGrey);
    rbox(a, q, h.X(0.16), floor, 0, 0.18, h.hb(0.16) - 0.3, 0.38, 0.06, M.white, M.cushionGrey);
    a.both((side) => rbox(a, q, h.X(0.72), floor + 0.25, side * (h.hb(0.72) * 0.45), 0.28, h.hb(0.72) * 0.35, 0.14, 0.06, M.cushionGrey));
  }
  outboard(a, q, h.xAt(0, h.sy(0)) - 0.02, h.sy(0) - 0.04, 0, 0.62 + 0.03 * L, tilt);
  pulpit(a, h, q, 0.7, 0.45, 0.012);
  cleats(a, h, q, [0.06, 0.9]);
  fenders(a, h, q, [0.35, 0.6], 0.075, 0.38, M.fender);
  return done(a, [], h);
}

/** RIB ~4.5 m: inflatable tubes round a deep-V hull, console, jockey seat, outboard. */
function rib(q: Q, L: number, tilt: number): Built {
  const a = new Acc();
  const B = L * 0.43;
  const R = 0.05 * L;
  const ob = 0.06 * L;
  const h = new Hull({ L: L - ob - R * 1.2, B: B - R * 1.6, x0: -L / 2 + ob + R * 0.6, fs: 0.22 + 0.03 * L, fb: 0.4 + 0.04 * L, sag: 0.0, sheerP: 2.0, tr: 0.92, maxAt: 0.4, bowP: 1.45,
    draft: 0.05 * L, aftRise: 0, sff: 0.84, stemP: 1.3, dr0: 0.38, dr1: 0.85, fl0: 0.03, fl1: 0.15, chine: true, bilgeE: 2, trRake: -0.05, camber: 0.02 });
  const ss = stations(q.st, [0.04, 0.86]);
  buildHull(a, h, ss, q, M.hull, null);
  const floor = 0.16 + 0.01 * L;
  buildDeck(a, h, ss, { deckM: M.nonskid, toe: null, wells: [{ s0: 0.04, s1: 0.86, floor, seatH: 0, seatW: 0, coam: 0, coamW: 0, side: 0.02, floorM: M.nonskid, wallM: M.gel, seatM: M.gel, coamM: M.gel }] }, q);
  // tubes: along both sides, round the bow, cones past the transom
  const sides = q.det ? 10 : q.mid ? 6 : 5;
  const tc = (s: number): P3 => [h.X(s), h.sy(s) + R * 0.35, h.hb(s) + R * 0.35];
  const right: P3[] = [[h.X(0) - R * 1.4, h.sy(0) + R * 0.45, h.hb(0) + R * 0.25]];
  for (const s of ss.filter((s) => s < 0.9)) right.push(tc(s));
  const cT = tc(0.9);
  const nArc = q.det ? 8 : 4;
  const arc: P3[] = [];
  for (let i = 1; i < nArc; i++) { const f = (i / nArc) * Math.PI; arc.push([cT[0] + Math.sin(f) * (h.X(1) + R * 0.2 - cT[0]), cT[1] + Math.sin(f) * 0.06, cT[2] * Math.cos(f)]); }
  const path = [...right, ...arc, ...right.slice().reverse().map((p) => [p[0], p[1], -p[2]] as P3)];
  const np = path.length;
  a.tube(path, (i) => { const e = Math.min(i, np - 1 - i); return R * (e === 0 ? 0.55 : e === 1 ? 0.92 : 1); }, sides, M.tube, { uvh: true, caps: true });
  const cx = h.X(0.5);
  console(a, q, cx, floor, 0.27, 0.25, 0.8);
  if (q.det) {
    rbox(a, q, cx - 0.65, floor, 0, 0.22, 0.2, 0.62, 0.08, M.white, M.white, false, 0.06);
    rbox(a, q, cx - 0.65, floor + 0.62, 0, 0.3, 0.22, 0.13, 0.07, M.cushionGrey);
    rbox(a, q, h.X(0.74), floor, 0, 0.3, 0.3, 0.32, 0.08, M.white, M.cushionGrey);
  }
  outboard(a, q, h.xAt(0, h.sy(0)) - 0.02, h.sy(0) - 0.02, 0, 0.5 + 0.03 * L, tilt);
  return done(a, [], h);
}

/** Traditional Algarve fishing boat (painted wood): strong sheer, flared bow, stem head, outboard or wheelhouse. */
function fisher(q: Q, L: number, house: boolean): Built {
  const a = new Acc();
  const ob = house ? 0.02 * L : 0.05 * L;
  const B = L * (house ? 0.34 : 0.37);
  const fs = house ? 0.35 + 0.075 * L : 0.25 + 0.07 * L;
  const h = new Hull({ L: L - ob, B, x0: -L / 2 + ob, fs, fb: fs + 0.3 + 0.04 * L, sag: 0.06, sheerP: 2.4, tr: 0.58, maxAt: 0.46, bowP: 1.55, draft: 0.06 * L, aftRise: 0.35,
    sff: 0.9, stemP: 0.85, dr0: 0, dr1: 0, fl0: 0.1, fl1: 0.2, chine: false, bilgeE: 1.7, trRake: -0.3, camber: 0 });
  const ws0 = 0.04, ws1 = house ? 0.86 : 0.88;
  const ss = stations(q.st, [ws0, ws1]);
  buildHull(a, h, ss, q, M.wood, { m: M.accent, r: 0.03 });
  const floor = 0.22 + 0.02 * L;
  buildDeck(a, h, ss, {
    deckM: M.interior, toe: { h: 0.05, w: 0.07, m: M.accent },
    wells: [{ s0: ws0, s1: ws1, floor, seatH: 0, seatW: 0, coam: 0, coamW: 0, side: 0.0, floorM: M.interior, wallM: M.interior, seatM: M.interior, coamM: M.interior }],
  }, q);
  // stem head rising above the sheer
  const st = [0.94, 0.97, 1].map((s) => [h.X(s) + 0.015, h.ky(s), 0] as P3);
  st.push([h.X(1) + 0.03, h.sy(1) + 0.16, 0]);
  a.tube(st, 0.035, q.ts, M.accent, { ell: [0.6, 1], caps: q.det });
  const wins: Win[] = [];
  const thw = (s: number) => { rbox(a, q, h.X(s), h.sy(s) - 0.2, 0, 0.13, h.hb(s) - 0.08, 0.05, 0.02, M.interior); };
  if (!house && q.lod < 2) { thw(0.35); thw(0.62); thw(0.1); }
  if (house) {
    // wheelhouse amidships-aft, painted, with windows; mast with a lamp
    const x0 = h.X(0.24), x1 = h.X(0.44), w = h.hb(0.34) - 0.3, y0 = floor - 0.02, y1 = h.sy(0.34) + 1.35;
    const hp: Plan = { xa: x0, xf: x1, w, nose: 0.15, ra: 0.06, np: 0.5 };
    const hr = [planLoop(hp, q, () => y0), planLoop(hp, q, () => y1 - 0.08), planLoop({ ...hp, xa: x0 - 0.12, xf: x1 + 0.12, w: w + 0.08 }, q, () => y1 - 0.06), planLoop({ ...hp, xa: x0 - 0.12, xf: x1 + 0.12, w: w + 0.08 }, q, () => y1)];
    shell(a, hr, [M.cabin, M.gel, M.accent], M.gel, 0.04);
    a.fan(hr[2], [lerp(x0, x1, 0.5), y1 - 0.06, 0], M.accent, [0, -1, 0]);
    const ym = h.sy(0.34);
    wins.push(frontWin(x1 - 0.2, x1 + 0.1, -w + 0.1, -0.06, ym + 0.55, y1 - 0.25, 4, 0.04));
    wins.push(frontWin(x1 - 0.2, x1 + 0.1, 0.06, w - 0.1, ym + 0.55, y1 - 0.25, 4, 0.04));
    wins.push(sideWin(x0 + 0.25, x1 - 0.12, ym + 0.55, y1 - 0.25, 4, 0, 0.04, w - 0.15));
    wins.push(frontWin(x0 - 0.1, x0 + 0.05, -0.25, 0.25, y0 + 0.1, y1 - 0.2, 4, 0.03));
    const mx = lerp(x0, x1, 0.6);
    a.tube([[mx, y1, 0], [mx, y1 + 1.8, 0]], 0.035, q.ts + 1, M.white);
    if (q.det) {
      a.tube([[mx, y1 + 1.4, -0.35], [mx, y1 + 1.4, 0.35]], 0.02, 4, M.white);
      a.lathe([[0.001, 0], [0.06, 0], [0.06, 0.12], [0.001, 0.14]], 8, M.lamp, new THREE.Matrix4().makeTranslation(mx, y1 + 1.8, 0));
      rbox(a, q, h.X(0.12), floor, 0.25, 0.25, 0.18, 0.28, 0.03, M.crateBlue);
      rbox(a, q, h.X(0.15), floor, -0.3, 0.22, 0.18, 0.28, 0.03, M.crateRed);
    }
  } else {
    outboard(a, q, h.xAt(0, h.sy(0)) - 0.02, h.sy(0) - 0.05, 0, 0.42 + 0.03 * L, 0);
    if (q.mid) {
      const mx = h.X(0.74);
      a.tube([[mx, floor, 0], [mx, h.sy(0.74) + 1.5, 0]], 0.025, q.ts + 1, M.white);
      if (q.det) {
        a.lathe([[0.001, 0], [0.05, 0], [0.05, 0.1], [0.001, 0.12]], 8, M.lamp, new THREE.Matrix4().makeTranslation(mx, h.sy(0.74) + 1.5, 0));
        rbox(a, q, h.X(0.48), floor, 0.15, 0.24, 0.17, 0.26, 0.03, M.crateBlue);
      }
    }
  }
  fenders(a, h, q, [0.45], 0.08, 0.4, M.fender);
  return done(a, wins, h);
}

// ------------------------------------------------------------------ shader
const VERT_HEAD = /* glsl */ `
attribute vec3 bcol; attribute vec4 bsurf;
uniform highp sampler2D uBoatData;
varying vec4 vbA; varying vec4 vbB; varying vec4 vbC; varying vec4 vbL; varying vec4 vbM; varying vec4 vbD;
vec4 boatData(float id, int k) { int j = int(id + 0.5) * 5 + k; int w = textureSize(uBoatData, 0).x; return texelFetch(uBoatData, ivec2(j % w, j / w), 0); }
`;
const VERT_BODY = /* glsl */ `
{
  float bid = getIndirectIndex(gl_DrawID);
  vec4 d0 = boatData(bid, 0), d1 = boatData(bid, 1), d2 = boatData(bid, 2), d3 = boatData(bid, 3), d4 = boatData(bid, 4);
  int slot = int(bsurf.x + 0.5);
  float fl = d3.w;
  vec3 trim = mod(floor(fl / 4.0), 2.0) > 0.5 ? vec3(0.72, 0.72, 0.7) : (mod(floor(fl / 8.0), 2.0) > 0.5 ? vec3(0.2, 0.21, 0.22) : vec3(0.016, 0.017, 0.018));
  vec3 sc = slot == 1 ? d0.rgb : slot == 2 ? d1.rgb : slot == 3 ? d2.rgb : slot == 4 ? d3.rgb : slot == 5 ? trim : slot == 6 ? d4.rgb : vec3(1.0);
  vbA = vec4(bcol * sc, bsurf.y);
  vbB = vec4(d1.rgb, bsurf.z);
  vbC = vec4(d3.rgb, bsurf.w);
  vbL = vec4(position, uv.y);
  vbM = vec4(normal, d0.w);
  vbD = vec4(d1.w, d2.w, fl, d4.w);
}
`;
const FRAG_HEAD = /* glsl */ `
varying vec4 vbA; varying vec4 vbB; varying vec4 vbC; varying vec4 vbL; varying vec4 vbM; varying vec4 vbD;
uniform highp sampler2D uBoatWin;
float bHash(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float bNoise(vec3 x) {
  vec3 i = floor(x); vec3 f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(bHash(i), bHash(i + vec3(1, 0, 0)), f.x), mix(bHash(i + vec3(0, 1, 0)), bHash(i + vec3(1, 1, 0)), f.x), f.y),
             mix(mix(bHash(i + vec3(0, 0, 1)), bHash(i + vec3(1, 0, 1)), f.x), mix(bHash(i + vec3(0, 1, 1)), bHash(i + vec3(1, 1, 1)), f.x), f.y), f.z);
}
float bBand(float v, float a, float b, float w) { return smoothstep(a - w, a + w, v) - smoothstep(b - w, b + w, v); }
float bRoundBox(vec2 p, vec2 b, float r) { vec2 q = abs(p) - b + r; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r; }
float bWindows(vec3 p, vec3 n, float pat, float aa, int kind) {
  float m = 0.0;
  for (int i = 0; i < 6; i++) {
    vec4 A = texelFetch(uBoatWin, ivec2(i * 3, kind), 0);
    vec4 B = texelFetch(uBoatWin, ivec2(i * 3 + 1, kind), 0);
    vec4 C = texelFetch(uBoatWin, ivec2(i * 3 + 2, kind), 0);
    if (A.y <= A.x || abs(C.y - pat) > 0.5) continue;
    vec2 q; vec2 lo; vec2 hi; float ok;
    if (C.x < 0.5) {
      q = p.xy; lo = vec2(A.x, A.z); hi = vec2(A.y, A.w);
      ok = step(B.x, abs(p.z)) * step(abs(p.z), B.y) * step(0.3, abs(n.z));
    } else {
      q = vec2(p.z, p.y); lo = vec2(B.x, A.z); hi = vec2(B.y, A.w);
      ok = step(A.x, p.x) * step(p.x, A.y) * step(0.3, abs(n.x));
    }
    vec2 c = 0.5 * (lo + hi); vec2 hs = 0.5 * (hi - lo);
    vec2 d = q - c; d.x -= C.z * d.y;
    float s = bRoundBox(d, hs, min(C.w, min(hs.x, hs.y)));
    m = max(m, ok * (1.0 - smoothstep(-aa, aa, s)));
  }
  return m;
}
`;
const FRAG_BODY = /* glsl */ `
{
  vec3 alb = vbA.rgb; float rough = vbA.w; float metal = vbB.w;
  int pat = int(vbC.w + 0.5);
  vec3 lp = vbL.xyz; float hv = vbL.w; vec3 ln = normalize(vbM.xyz); float seed = vbM.w;
  // (per-boat values arrive interpolated: 6.0 can be 5.9999995, so the bit flags are rounded first)
  float grime = vbD.x; float style = vbD.y; float fl = floor(vbD.z + 0.5); int kind = int(vbD.w + 0.5);
  float aaY = fwidth(lp.y) + 1e-5; float aaH = fwidth(hv) + 1e-5; float aaP = length(fwidth(lp)) + 1e-5;
  float aaZ = fwidth(lp.z) + 1e-5; float aaX = fwidth(lp.x) + 1e-5;
  float bump = 0.0;
  float n1 = bNoise(lp * 1.7 + seed * 13.1);
  if (pat == 9) pat = mod(fl, 2.0) > 0.5 ? 2 : 3;
  if (pat == 1 || pat == 6) {
    vec3 top = alb; vec3 acc = vbB.rgb; vec3 bot = vbC.rgb;
    float y = lp.y;
    float below = 1.0 - smoothstep(-aaY, aaY, y - 0.025);
    float boot = mod(floor(fl / 2.0), 2.0) > 0.5 ? smoothstep(-aaY, aaY, y - 0.025) - smoothstep(-aaY, aaY, y - 0.1) : 0.0;
    int s = int(style + 0.5);
    float st = 0.0;
    if (s == 1) st = bBand(hv, 0.8, 0.865, aaH);
    else if (s == 2) st = bBand(hv, 0.77, 0.8, aaH) + bBand(hv, 0.835, 0.865, aaH);
    else if (s == 3) st = bBand(hv, 0.66, 1.5, aaH);
    else if (s == 4) st = bBand(hv, 0.84, 1.5, aaH) + bBand(hv, 0.66, 0.7, aaH);
    vec3 c = mix(top, acc, clamp(st + boot, 0.0, 1.0));
    if (pat == 6) {
      // painted carvel planking: seams every strake, paint rubbed thin along them
      float pv = hv * 7.0; float fp = fract(pv);
      float seam = 1.0 - smoothstep(0.0, 0.06 + aaH * 7.0, fp) * smoothstep(1.0, 0.94 - aaH * 7.0, fp);
      seam *= 1.0 - smoothstep(0.08, 0.3, aaH * 7.0);
      c *= 1.0 - 0.35 * seam;
      bump += -seam * 0.004;
      float wear = smoothstep(0.62, 0.85, bNoise(lp * vec3(3.0, 9.0, 3.0) + seed));
      c = mix(c, c * 0.72 + vec3(0.02), wear * 0.5);
    }
    // waterline grime and faint streaks under the deck edge
    float g = grime * exp(-max(y - 0.025, 0.0) / 0.09) * (0.55 + 0.45 * bNoise(lp * vec3(1.3, 9.0, 1.3) + seed * 3.0));
    c = mix(c, c * vec3(0.66, 0.68, 0.55), clamp(g, 0.0, 1.0) * (1.0 - below));
    float sk = smoothstep(0.6, 0.95, bNoise(vec3(lp.x * 4.0 + seed * 31.0, lp.y * 0.3, lp.z * 4.0))) * smoothstep(0.3, 0.95, hv) * grime * 0.14;
    c *= 1.0 - sk;
    c = mix(c, bot * (0.8 + 0.35 * n1), below);
    alb = c;
    rough = pat == 6 ? mix(0.5 + 0.12 * n1, 0.85, below) : mix(0.13 + 0.09 * n1 + 0.25 * g, 0.8, below);
    bump += (n1 - 0.5) * 0.0006;
  } else if (pat == 2) {
    float u = lp.z / 0.07; float fu = fract(u); float id = floor(u);
    float aU = aaZ / 0.07;
    float seam = smoothstep(0.0, 0.1 + aU, fu) * smoothstep(1.0, 0.9 - aU, fu);
    float bx = fract(lp.x / 2.2 + bHash(vec3(id, 1.0, seed)));
    seam *= smoothstep(0.0, 0.006 + aaX / 2.2, bx);
    seam = mix(seam, 0.82, smoothstep(0.15, 0.5, aU));
    float tone = 0.78 + 0.34 * bHash(vec3(id, 3.0, seed));
    float grain = 0.86 + 0.14 * bNoise(vec3(lp.x * 2.5, lp.z * 30.0, seed));
    grain = mix(grain, 0.93, smoothstep(0.03, 0.12, aaZ * 30.0));
    vec3 teak = vec3(0.32, 0.17, 0.07) * tone * grain;
    if (mod(floor(fl / 16.0 + 0.01), 2.0) > 0.5) teak = mix(teak, vec3(0.36, 0.33, 0.28) * tone * grain, 0.8);
    alb = mix(vec3(0.025, 0.022, 0.02), teak, seam);
    rough = 0.72;
    bump += seam * 0.0015 * (1.0 - smoothstep(0.05, 0.2, aU));
  } else if (pat == 3) {
    alb *= 0.94 + 0.06 * n1;
    rough = 0.62 + 0.08 * n1;
  } else if (pat == 5) {
    float w = bNoise(lp * vec3(3.5, 5.0, 3.5) + seed);
    alb *= 0.88 + 0.18 * w;
    rough = 0.88;
    bump += w * 0.01;
  } else if (pat == 7) {
    float rs = bBand(hv, -0.22, 0.12, 0.03);
    alb = mix(alb, alb * 0.45, rs);
    rough = 0.55 - 0.1 * rs;
    bump += rs * 0.004;
  } else if (pat == 8) {
    alb = vec3(0.02, 0.026, 0.032);
    rough = 0.05;
    metal = 0.1;
  } else {
    rough += (n1 - 0.5) * 0.06;
  }
  if (pat == 1 || pat == 4 || pat == 5 || pat == 6) {
    float w = bWindows(lp, ln, float(pat), aaP * 0.8, kind);
    alb = mix(alb, vec3(0.018, 0.022, 0.028), w);
    rough = mix(rough, 0.05, w);
    metal = mix(metal, 0.1, w);
    bump *= 1.0 - w;
  }
  diffuseColor.rgb = alb;
  roughnessFactor = clamp(rough, 0.04, 1.0);
  metalnessFactor = clamp(metal, 0.0, 1.0);
  vec3 dpx = dFdx(-vViewPosition), dpy = dFdy(-vViewPosition);
  float bdx = dFdx(bump), bdy = dFdy(bump);
  vec3 r1 = cross(dpy, normal), r2 = cross(normal, dpx);
  float det = dot(dpx, r1);
  if (abs(det) > 1e-12) normal = normalize(abs(det) * normal - sign(det) * (bdx * r1 + bdy * r2));
}
`;

// ------------------------------------------------------------------ boats: types, colours, LOD, mooring lines
type Kind = 'rib' | 'runabout' | 'cuddy' | 'cuddyC' | 'cruiser' | 'cruiserH' | 'fly' | 'sail' | 'sailB' | 'sailL' | 'fisher' | 'fisherH';
interface TypeDef { L: number; make: (q: Q) => Built; beam: [number, number] }
const TYPES: Record<Kind, TypeDef> = {
  rib: { L: 4.5, make: (q) => rib(q, 4.5, 1.15), beam: [0.4, 0.46] },
  runabout: { L: 5, make: (q) => runabout(q, 5, 0), beam: [0.36, 0.42] },
  cuddy: { L: 6.5, make: (q) => cuddy(q, 6.5, false, 1.05), beam: [0.34, 0.4] },
  cuddyC: { L: 6.5, make: (q) => cuddy(q, 6.5, true, 0), beam: [0.34, 0.4] },
  cruiser: { L: 9, make: (q) => cruiser(q, 9, false), beam: [0.31, 0.36] },
  cruiserH: { L: 9.5, make: (q) => cruiser(q, 9.5, true), beam: [0.31, 0.36] },
  fly: { L: 13.5, make: (q) => flybridge(q, 13.5), beam: [0.29, 0.34] },
  sail: { L: 9, make: (q) => sailboat(q, 9, false), beam: [0.31, 0.36] },
  sailB: { L: 10, make: (q) => sailboat(q, 10, true), beam: [0.31, 0.35] },
  sailL: { L: 13, make: (q) => sailboat(q, 13, false), beam: [0.29, 0.34] },
  fisher: { L: 6, make: (q) => fisher(q, 6, false), beam: [0.34, 0.4] },
  fisherH: { L: 8, make: (q) => fisher(q, 8, true), beam: [0.32, 0.37] },
};
const KINDS = Object.keys(TYPES) as Kind[];

function pickKind(len: number, r: number, r2: number): Kind {
  if (len < 4.4) return r < 0.42 ? 'rib' : r < 0.82 ? 'runabout' : 'fisher';
  if (len < 5.6) return r < 0.22 ? 'rib' : r < 0.5 ? 'runabout' : r < 0.78 ? (r2 < 0.5 ? 'cuddy' : 'cuddyC') : 'fisher';
  if (len < 6.6) return r < 0.42 ? (r2 < 0.45 ? 'cuddy' : 'cuddyC') : r < 0.58 ? 'runabout' : r < 0.72 ? 'fisher' : len >= 6.2 ? 'sail' : 'cuddyC';
  if (len < 8.6) return r < 0.42 ? (r2 < 0.5 ? 'cruiser' : 'cruiserH') : r < 0.86 ? (r2 < 0.65 ? 'sail' : 'sailB') : 'fisherH';
  if (len < 11.5) return r < 0.48 ? (r2 < 0.5 ? 'cruiser' : 'cruiserH') : (r2 < 0.6 ? 'sail' : 'sailB');
  return r < 0.55 ? 'fly' : 'sailL';
}

const pick = <T,>(arr: T[], r: number) => arr[Math.min(arr.length - 1, Math.floor(r * arr.length))];
const WHITES = ['#f4f3ef', '#f2f1ec', '#f3f1ea', '#eeeee8', '#f1efe6', '#ecebe6'];
const DARKS = ['#1b2741', '#1f3459', '#2a3a52', '#203a31', '#4d1d22', '#383d44', '#c8c2b3', '#9eacb8', '#d6cfbc'];
const STRIPES = ['#1a2946', '#21457a', '#2d5d9c', '#3a4047', '#141618', '#8c2a2a', '#5a8dc0', '#28564a', '#9aa0a6'];
const CANVAS = ['#1d2c4a', '#273e6a', '#2d5187', '#6d7278', '#c6b998', '#5c2930', '#2b4939', '#26282b', '#a6a8a4', '#3a6d9c'];
const BOTTOMS = ['#5c2420', '#2a1c1a', '#1b2840', '#6a2121', '#26282a', '#38485a'];
const FISH_HULL = ['#f0efe9', '#e8edef', '#2b64a6', '#1e4e8a', '#2e785a', '#3d8dbe', '#f1ece0', '#f0efe9'];
const FISH_ACC = ['#b5302e', '#ddb137', '#1e4e8a', '#2e785a', '#de782c', '#c0392b', '#3d8dbe', '#2b2f33'];
const FISH_INT = ['#9db5c3', '#c6d1c0', '#d6d2c5', '#88a4b3', '#b7c5a4', '#e2ddd0'];
const TUBES = ['#5d6267', '#393c40', '#292b2d', '#888d91', '#d5d4cf', '#c8612c', '#5d6267'];

interface Boat { kind: Kind; x: number; z: number; h: number; len: number; beam: number; alongside: boolean; ph: number; data: number[]; lod: 0 | 1 | 2; inst: number }

export interface BoatsHandle { group: THREE.Group; update(t: number, cam?: THREE.Camera): void }

/** LOD distances (m) with hysteresis: [to 0, from 0, to 1, from 1]. */
const LOD_D = [38, 46, 105, 118];

export function buildBoats(): BoatsHandle {
  const group = new THREE.Group();
  group.name = 'boats';
  const white = new THREE.Color('#ffffff');
  const col = (hex: string) => new THREE.Color(hex);
  const list: Boat[] = BOATS.map(([x, z, h, len, bm, hi, lo, alongside], i) => {
    const r = hash01(i * 13 + 7), r2 = hash01(i * 31 + 5), r3 = hash01(i * 17 + 1), r4 = hash01(i * 7 + 11), r5 = hash01(i * 23 + 3), r6 = hash01(i * 41 + 9);
    const kind = pickKind(len, r, r2);
    const T = TYPES[kind];
    // the photo's beam where it is plausible for the type (small hulls were measured at the 2 m floor)
    const beam = clamp(bm, len * T.beam[0], len * T.beam[1]);
    const isSail = kind.startsWith('sail'), isFish = kind.startsWith('fisher');
    let hull: THREE.Color, acc: THREE.Color, canvas: THREE.Color, bottom: THREE.Color;
    let style = 0, boot = 0;
    // photo colours: deck tone (shaded in the photo: lifted toward white) and the cover colour when clearly coloured
    const deck = col(hi).lerp(white, 0.6);
    const loC = col(lo), hsl = { h: 0, s: 0, l: 0 };
    loC.getHSL(hsl);
    canvas = hsl.s > 0.18 && hsl.l > 0.15 ? loC.clone().multiplyScalar(1.1) : col(pick(CANVAS, r3));
    if (isFish) {
      hull = col(pick(FISH_HULL, r3)); acc = col(pick(FISH_ACC, r4)); canvas = col(pick(FISH_INT, r5)); bottom = col(pick(['#6a2121', '#5c2420', '#2a1c1a'], r6));
      style = 4;
      if (acc.getHex() === hull.getHex()) acc = col('#b5302e');
    } else {
      const dark = r4 < (isSail ? 0.17 : kind === 'rib' ? 0 : 0.08);
      hull = col(dark ? pick(DARKS, r5) : pick(WHITES, r5));
      acc = col(pick(STRIPES, r6));
      bottom = col(pick(BOTTOMS, r2 * 0.7 + r6 * 0.3));
      style = dark ? 0 : r5 < 0.3 ? 0 : r5 < 0.62 ? 1 : r5 < 0.8 ? 2 : 3;
      if (kind === 'rib' || kind === 'runabout') style = r5 < 0.6 ? 0 : 1;
      boot = r6 < 0.65 ? 1 : 0;
      if (kind === 'rib') canvas = col(pick(TUBES, r3));
    }
    const teak = (isSail || kind === 'fly') ? r4 > 0.45 : kind.startsWith('cruiser') ? r4 > 0.6 : false;
    const weathered = r3 > 0.55;
    const trim = r5 < 0.45 ? 0 : r5 < 0.8 ? 4 : 8;
    const flags = (teak ? 1 : 0) + boot * 2 + trim + (weathered ? 16 : 0);
    const data = [hull.r, hull.g, hull.b, r2 * 10, acc.r, acc.g, acc.b, 0.25 + 0.75 * r6, canvas.r, canvas.g, canvas.b, style, bottom.r, bottom.g, bottom.b, flags, deck.r, deck.g, deck.b, KINDS.indexOf(kind)];
    return { kind, x, z, h, len, beam, alongside: !!alongside, ph: r * 100, data, lod: 2, inst: -1 };
  });

  // Geometry: three levels of detail per type present, all in one BatchedMesh.
  const present = KINDS.filter((k) => list.some((b) => b.kind === k));
  const built = new Map<Kind, Built[]>();
  let nV = 0, nI = 0;
  const winTex = new Float32Array(18 * 4 * KINDS.length);
  for (const k of present) {
    const levels = [Q0, Q1, Q2].map((q) => TYPES[k].make(q));
    built.set(k, levels);
    for (const b of levels) { nV += b.geo.attributes.position.count; nI += b.geo.index!.count; }
    levels[0].wins.slice(0, 6).forEach((w, i) => {
      const o = (KINDS.indexOf(k) * 18 + i * 3) * 4;
      winTex.set([w.x0, w.x1, w.y0, w.y1, w.z0, w.z1, 0, 0, w.mode, w.pat, w.slant, w.r], o);
    });
  }
  const W = 80, H = Math.ceil((list.length * 5) / W);
  const dataArr = new Float32Array(W * H * 4);
  list.forEach((b, i) => dataArr.set(b.data, i * 20));
  const dataTex = new THREE.DataTexture(dataArr, W, H, THREE.RGBAFormat, THREE.FloatType);
  dataTex.needsUpdate = true;
  const wTex = new THREE.DataTexture(winTex, 18, KINDS.length, THREE.RGBAFormat, THREE.FloatType);
  wTex.needsUpdate = true;

  const material = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5, metalness: 0 });
  material.onBeforeCompile = (s) => {
    s.uniforms.uBoatData = { value: dataTex };
    s.uniforms.uBoatWin = { value: wTex };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + VERT_HEAD).replace('#include <begin_vertex>', '#include <begin_vertex>\n' + VERT_BODY);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + FRAG_HEAD).replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + FRAG_BODY);
  };
  material.customProgramCacheKey = () => 'vila-boats-2';

  const bm = new THREE.BatchedMesh(list.length, nV, nI, material);
  bm.name = 'boats-batched';
  bm.castShadow = true; bm.receiveShadow = true;
  bm.perObjectFrustumCulled = true; bm.sortObjects = true;
  const geoId = new Map<Kind, number[]>();
  for (const k of present) geoId.set(k, built.get(k)!.map((b) => bm.addGeometry(b.geo)));
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), p = new THREE.Vector3(), sc = new THREE.Vector3(), e = new THREE.Euler(), Y = new THREE.Vector3(0, 1, 0);
  const scaleOf = (b: Boat) => { const T = TYPES[b.kind]; const sx = b.len / T.L, sz = b.beam / (T.L * (T.beam[0] + T.beam[1]) * 0.5); return sc.set(sx, Math.sqrt(sx * sz), sz); };
  for (const b of list) b.inst = bm.addInstance(geoId.get(b.kind)![b.lod]);
  const place = (t: number) => {
    for (const b of list) {
      const sw = Math.min(1, 6 / b.len); // small boats move more
      q.setFromAxisAngle(Y, -b.h);
      e.set(Math.sin(t * 0.83 + b.ph * 1.7) * 0.025 * sw, 0, Math.sin(t * 1.1 + b.ph) * 0.01 * sw);
      q.multiply(q2.setFromEuler(e));
      p.set(b.x, WATER_LEVEL + Math.sin(t * 1.3 + b.ph * 2.3) * 0.03 * sw, b.z);
      bm.setMatrixAt(b.inst, m4.compose(p, q, scaleOf(b)));
    }
  };
  place(0);
  // One sphere for the whole marina: three's frustum test, the landmark culler and the river's mirror (which
  // leaves out meshes under 2.5 m) all see the batch as the marina it is.
  const box = new THREE.Box3();
  for (const b of list) box.expandByPoint(new THREE.Vector3(b.x, WATER_LEVEL, b.z));
  const sphere = box.getBoundingSphere(new THREE.Sphere());
  sphere.radius += 25;
  bm.boundingSphere = sphere.clone();
  bm.geometry.boundingSphere = sphere.clone();
  group.add(bm);
  group.add(mooringLines(list, built));

  let last = -1;
  const cp = new THREE.Vector3();
  group.userData.list = list;
  group.userData.tris = Object.fromEntries(present.map((k) => [k, built.get(k)!.map((b) => b.tris)]));
  return {
    group,
    update(t, cam) {
      if (t - last < 1 / 30) return; // bobbing at 30 Hz is plenty
      last = t;
      if (cam) {
        cam.getWorldPosition(cp);
        for (const b of list) {
          const d = Math.hypot(b.x - cp.x, b.z - cp.z, WATER_LEVEL - cp.y) - b.len * 0.5;
          let lod = b.lod;
          if (lod === 0 && d > LOD_D[1]) lod = 1;
          if (lod === 1) lod = d < LOD_D[0] ? 0 : d > LOD_D[3] ? 2 : 1;
          if (lod === 2 && d < LOD_D[2]) lod = d < LOD_D[0] ? 0 : 1;
          if (lod !== b.lod) { b.lod = lod; bm.setGeometryIdAt(b.inst, geoId.get(b.kind)![lod]); }
        }
      }
      place(t);
    },
  };
}

// ------------------------------------------------------------------ mooring lines
/** Lines from each boat's end (the one at a pontoon) to two points on the pontoon edge, sagging a little; boats
 *  moored alongside get bow and stern lines; the far end of a bow/stern-to boat a lazy line down into the water. */
function mooringLines(list: Boat[], built: Map<Kind, Built[]>): THREE.Mesh {
  const a = new Acc();
  const rope = mat('#e8e4d8', 0.85, 0, 0, 0), ropeB = mat('#26324a', 0.85, 0, 0, 0);
  const DECK = WATER_LEVEL + 0.35, CLEAT = DECK + 0.08;
  // pontoon edges as 2D segments
  const edges: [number, number, number, number][] = [];
  for (const Ln of PONTOON_LINES) {
    if (!Ln.floating) continue;
    const pts = Ln.pts;
    for (let i = 0; i < pts.length - 2; i += 2) {
      const ax = pts[i], az = pts[i + 1], bx = pts[i + 2], bz = pts[i + 3];
      const l = Math.hypot(bx - ax, bz - az), nx = -(bz - az) / l, nz = (bx - ax) / l, hw = Ln.w / 2;
      edges.push([ax + nx * hw, az + nz * hw, bx + nx * hw, bz + nz * hw], [ax - nx * hw, az - nz * hw, bx - nx * hw, bz - nz * hw]);
    }
  }
  for (const A of PONTOON_AREAS) {
    if (!A.floating) continue;
    const n = A.pts.length / 2;
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; edges.push([A.pts[i * 2], A.pts[i * 2 + 1], A.pts[j * 2], A.pts[j * 2 + 1]]); }
  }
  const nearest = (x: number, z: number) => {
    let best = { d: 1e9, x: 0, z: 0, tx: 1, tz: 0 };
    for (const [ax, az, bx, bz] of edges) {
      const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz;
      const t = clamp(((x - ax) * dx + (z - az) * dz) / l2, 0, 1);
      const px = ax + dx * t, pz = az + dz * t, d = Math.hypot(x - px, z - pz);
      if (d < best.d) { const l = Math.sqrt(l2); best = { d, x: px, z: pz, tx: dx / l, tz: dz / l }; }
    }
    return best;
  };
  const line = (p0: P3, p1: P3, sag: number, m: Mat) => {
    const n = 6, pts: P3[] = [];
    for (let i = 0; i <= n; i++) { const t = i / n; const pp = lerp3(p0, p1, t); pp[1] -= sag * 4 * t * (1 - t); pts.push(pp); }
    a.tube(pts, 0.011, 3, m);
  };
  const v = new THREE.Vector3(), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0);
  list.forEach((b, i) => {
    const T = TYPES[b.kind], E = built.get(b.kind)![0].ends;
    const sx = b.len / T.L, sz = b.beam / (T.L * (T.beam[0] + T.beam[1]) * 0.5);
    m4.compose(new THREE.Vector3(b.x, WATER_LEVEL, b.z), q.setFromAxisAngle(Y, -b.h), new THREE.Vector3(sx, Math.sqrt(sx * sz), sz));
    const W = (x: number, y: number, z: number): P3 => { v.set(x, y, z).applyMatrix4(m4); return [v.x, v.y, v.z]; };
    const m = hash01(i * 53 + 2) < 0.7 ? rope : ropeB;
    const bow = W(E.xb, E.yb, 0), stern = W(E.xs, E.ys, 0);
    if (b.alongside) {
      // bow and stern lines to the pontoon alongside
      const c = nearest(b.x, b.z);
      if (c.d > b.beam * 0.5 + 3) return;
      for (const [pt, dir] of [[bow, 1], [stern, -1]] as [P3, number][]) {
        const e2 = nearest(pt[0], pt[2]);
        const fx = Math.cos(b.h) * dir, fz = Math.sin(b.h) * dir;
        const along = Math.sign(fx * e2.tx + fz * e2.tz) || 1;
        const tgt: P3 = [e2.x + e2.tx * along * 1.6, CLEAT, e2.z + e2.tz * along * 1.6];
        line(pt, tgt, 0.12, m);
      }
      return;
    }
    const nb = nearest(bow[0], bow[2]), ns = nearest(stern[0], stern[2]);
    const atBow = nb.d < ns.d;
    const c = atBow ? nb : ns;
    if (c.d > 4) return;
    const fwd = atBow ? 1 : -1;
    const xEnd = atBow ? E.xb - 0.15 : E.xs, yEnd = atBow ? E.yb : E.ys;
    const zEnd = atBow ? 0.18 : E.ws;
    for (const side of [-1, 1]) {
      const p0 = W(xEnd, yEnd, side * zEnd);
      // two cleats on the pontoon edge, either side of the boat's axis
      const ox = -Math.sin(b.h) * side, oz = Math.cos(b.h) * side;
      const s = Math.sign(ox * c.tx + oz * c.tz) || side;
      const tgt: P3 = [c.x + c.tx * s * (b.beam * 0.45 + 0.4), CLEAT, c.z + c.tz * s * (b.beam * 0.45 + 0.4)];
      line(p0, tgt, 0.08 + 0.02 * Math.hypot(tgt[0] - p0[0], tgt[2] - p0[2]), m);
    }
    // lazy line from the other end, down into the water ahead
    const far = W(atBow ? E.xs : E.xb - 0.1, atBow ? E.ys : E.yb, 0);
    const dx = Math.cos(b.h) * -fwd, dz = Math.sin(b.h) * -fwd;
    line(far, [far[0] + dx * 2.6, WATER_LEVEL - 0.4, far[2] + dz * 2.6], 0.25, rope);
  });
  const geo = a.build();
  const lm = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85, metalness: 0, vertexColors: false });
  // (vertex colours are in 'bcol'; a tiny patch reads them)
  lm.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 bcol; varying vec3 vRope;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvRope = bcol;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vRope;').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= vRope;');
  };
  lm.customProgramCacheKey = () => 'vila-boat-lines';
  const mesh = new THREE.Mesh(geo, lm);
  mesh.name = 'boats-lines';
  mesh.castShadow = false; mesh.receiveShadow = true;
  return mesh;
}
