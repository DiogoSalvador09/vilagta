// Ponte Internacional do Guadiana (1991; A22 / A-49): the cable-stayed border bridge 4.8 km up the river from the
// praça, its abutments and the Portuguese access viaduct. Measured 1:1: plan from the OSM ways; deck profile, pylons
// and piers from the Google 3D tiles (heights through the REDNAP benchmarks 155 and 628076); deck furniture from the
// 2021 KartaView drive and Commons photos (see the reference sheet in ref-norte/REFERENCE.md).
//   Spans 36 + 135 + 324 + 135 + 36 m: abutments x -739.5 / -73.5, end piers P1 -703.5 / P4 -109.5, pylons P2 -568.5
//   (on the sand of the Portuguese bank) and P3 -244.5 (on its island). Deck 18.04 m: 2 + 2 lanes, jersey median,
//   W-beam guardrails, stay anchors on a raised strip, white tubular railing. Inverted-Y pylons ~74 m over the deck,
//   two inclined planes x two semi-fans x 16 stays = 64 a pylon. Access viaduct x -1176.3 .. -815 in 12 spans of
//   30.1 m on single trumpet piers, lit by 12.6 m poles; on the cable-stayed span the lamps hang off the stays.
// Everything is built in a local frame (x = station along the axis, about the world x; y up; z = t, metres south of
// the axis), merged into one mesh per material (asphalt, concrete, steel, white paint, stays, lamp glass) and carried
// into the world by one rigid transform; the halos (road lamps, the pylons' red lights) are one more draw at night.
import * as THREE from 'three';
import type { Physics } from '../../sim/physics';
import { patchStandard } from '../ground/glsl';
import { buildHalos } from '../lamps/halos';
import { MODERN, type LampSpot } from '../lamps/place';
import { lampFog } from '../rain/shared';

const BASE = import.meta.env.BASE_URL;

// ---------- plan and profile ----------
/** The axis: a straight line from the access viaduct's west end to the end of the Spanish abutment (the OSM
 *  carriageway midlines fit it within 0.3 m). Eastbound runs at t = +3.5 (south), westbound at t = -3.5. */
const A0 = { x: -1176.3, z: -4774.845 };
const A1 = { x: -56.3, z: -4770.975 };
const LEN = Math.hypot(A1.x - A0.x, A1.z - A0.z);
const DX = (A1.x - A0.x) / LEN, DZ = (A1.z - A0.z) / LEN;
/** Local frame -> world. */
const FRAME = new THREE.Matrix4().set(
  DX, 0, -DZ, A0.x - DX * A0.x,
  0, 1, 0, 0,
  DZ, 0, DX, A0.z - DZ * A0.x,
  0, 0, 0, 1);
const toWorld = (x: number, y: number, t: number) => new THREE.Vector3(x, y, t).applyMatrix4(FRAME);

/** Road surface (game y) every 10 m from x -1180: the 3D tiles' lane surface smoothed (sigma 18 m), the strip where
 *  the tiles fold into P3 bridged by a quadratic through its neighbours. Crest 23.4 at x -320 (26.8 m over the river). */
const PROF_X0 = -1180, PROF_DX = 10;
const PROF = [
  10.81, 10.8, 10.78, 10.75, 10.7, 10.66, 10.64, 10.64, 10.64, 10.64, 10.61, 10.55, 10.47, 10.37, 10.27, 10.18, 10.1,
  10.02, 9.96, 9.93, 9.93, 9.99, 10.06, 10.15, 10.22, 10.29, 10.36, 10.44, 10.55, 10.69, 10.86, 11.05, 11.25, 11.47,
  11.72, 11.98, 12.26, 12.55, 12.87, 13.25, 13.72, 14.28, 14.9, 15.54, 16.12, 16.59, 16.94, 17.22, 17.45, 17.67, 17.89,
  18.14, 18.4, 18.65, 18.87, 19.06, 19.26, 19.46, 19.68, 19.9, 20.12, 20.34, 20.56, 20.79, 20.99, 21.19, 21.38, 21.58,
  21.77, 21.97, 22.15, 22.31, 22.46, 22.58, 22.67, 22.73, 22.8, 22.88, 22.99, 23.1, 23.2, 23.28, 23.33, 23.36, 23.37,
  23.38, 23.39, 23.4, 23.36, 23.25, 23.07, 22.86, 22.63, 22.4, 22.15, 21.87, 21.56, 21.23, 20.9, 20.59, 20.3, 20.04,
  19.79, 19.57, 19.37, 19.15, 18.91, 18.64, 18.35, 18.06, 17.79, 17.52, 17.25, 17,
];
/** Road height over the bridge at station x (Catmull-Rom through the table). */
export function ponteDeckY(x: number): number {
  const f = (x - PROF_X0) / PROF_DX;
  const i = Math.min(Math.max(Math.floor(f), 1), PROF.length - 3), u = f - i;
  const p0 = PROF[i - 1], p1 = PROF[i], p2 = PROF[i + 1], p3 = PROF[i + 2];
  return p1 + 0.5 * u * (p2 - p0 + u * (2 * p0 - 5 * p1 + 4 * p2 - p3 + u * (3 * (p1 - p2) + p3 - p0)));
}

// ---------- stations and cross-section ----------
const X_VIA0 = -1176.3, X_VIA1 = -815.0;               // access viaduct
const VIA_SPAN = (X_VIA1 - X_VIA0) / 12;
const X_MAIN0 = -751.9, X_MAIN1 = -56.3;               // cable-stayed bridge with its abutment blocks (OSM outline)
const X_ABUT_PT = -739.5, X_ABUT_ES = -73.5;           // abutment faces (expansion joints)
const X_P1 = -703.5, X_P4 = -109.5;                    // end piers
const PYLONS = [
  { x: -568.5, base: 1.2, top: 94.7 },                 // P2, on the sand of the Portuguese bank
  { x: -244.5, base: -0.6, top: 96.5 },                // P3, on its island (cap top 2.8 m over the water)
];
const HALF = 9.02, VHALF = 7.8;   // deck / viaduct half-widths (18.04 m official; 15.6 m OSM)
const CURB = 6.95;                // asphalt edge, the anchor strip's kerb
const WALK = 0.3;                 // anchor strip / service walk over the road
const RAIL_H = 1.25;              // white railing over the walk (its top ~1.55 m over the road)
const GR_FACE = 6.55;             // W-beam face
const ANCH_T = 8.0;               // stay anchors on the deck, between guardrail and railing
const LANE_T = 3.5;               // carriageway centres

type Col = [number, number, number];
type Prof = [number, number][];
const TEX_PAINT = new THREE.Color('#dcdedb');   // the baked concrete texture's paint colour
const tint = (hex: string, k = 1): Col => { const c = new THREE.Color(hex); return [k * c.r / TEX_PAINT.r, k * c.g / TEX_PAINT.g, k * c.b / TEX_PAINT.b]; };
const WHITE: Col = [1, 1, 1];
const C_PAINT = WHITE;                           // painted concrete since the 2021 rehabilitation
const C_SOFFIT = tint('#cdd0cd');                // the deck's underside, out of the weather's wash
const C_JERSEY = tint('#c9c8c2');
const C_CAP = tint('#b8a98a');                   // pile cap / footing: bare concrete, sand-stained
const C_ALGAE = tint('#4d4b38');
const C_NICHE = tint('#dcdedb', 0.3);
const C_JOINT = tint('#c9c8c2', 0.45);
const LED: Col = [1, 0.8, 0.6];                  // 2021 LED heads, neutral white
const RED: Col = [1, 0.05, 0.03];
const UP = new THREE.Vector3(0, 1, 0);

// ---------- geometry accumulator (local frame) ----------
class Acc {
  p: number[] = []; n: number[] = []; uv: number[] = []; c: number[] = []; g: number[] = []; i: number[] = [];
  get nv(): number { return this.p.length / 3; }
  v(x: number, y: number, z: number, nx: number, ny: number, nz: number, u: number, w: number, col: Col = WHITE, glow = 0): number {
    this.p.push(x, y, z); this.n.push(nx, ny, nz); this.uv.push(u, w); this.c.push(col[0], col[1], col[2]); this.g.push(glow);
    return this.nv - 1;
  }
  /** Triangle a-b-c, wound to face along (nx, ny, nz). */
  tri(a: number, b: number, c: number, nx: number, ny: number, nz: number) {
    const P = this.p;
    const ux = P[b * 3] - P[a * 3], uy = P[b * 3 + 1] - P[a * 3 + 1], uz = P[b * 3 + 2] - P[a * 3 + 2];
    const vx = P[c * 3] - P[a * 3], vy = P[c * 3 + 1] - P[a * 3 + 1], vz = P[c * 3 + 2] - P[a * 3 + 2];
    const fx = uy * vz - uz * vy, fy = uz * vx - ux * vz, fz = ux * vy - uy * vx;
    if (fx * nx + fy * ny + fz * nz < 0) this.i.push(a, c, b); else this.i.push(a, b, c);
  }
  quad(a: number, b: number, c: number, d: number, nx: number, ny: number, nz: number) { this.tri(a, b, c, nx, ny, nz); this.tri(a, c, d, nx, ny, nz); }
  /** Append a three.js geometry through m (colour col; a per-vertex 'glow' attribute is kept). */
  geo(src: THREE.BufferGeometry, m: THREE.Matrix4, col: Col = WHITE, glow = 0) {
    const pos = src.attributes.position, nor = src.attributes.normal, uv = src.attributes.uv, gl = src.attributes.glow;
    const nm = new THREE.Matrix3().getNormalMatrix(m), v = new THREE.Vector3(), w = new THREE.Vector3();
    const base = this.nv;
    for (let k = 0; k < pos.count; k++) {
      v.fromBufferAttribute(pos, k).applyMatrix4(m);
      if (nor) w.fromBufferAttribute(nor, k).applyMatrix3(nm).normalize(); else w.set(0, 1, 0);
      this.v(v.x, v.y, v.z, w.x, w.y, w.z, uv ? uv.getX(k) : 0, uv ? uv.getY(k) : 0, col, gl ? gl.getX(k) : glow);
    }
    if (src.index) for (let k = 0; k < src.index.count; k++) this.i.push(base + src.index.getX(k));
    else for (let k = 0; k < pos.count; k++) this.i.push(base + k);
  }
  /** World-space positions and indices (colliders). */
  world(): { v: Float32Array; i: Uint32Array } {
    const v = new Float32Array(this.p.length), t = new THREE.Vector3();
    for (let k = 0; k < this.nv; k++) {
      t.set(this.p[k * 3], this.p[k * 3 + 1], this.p[k * 3 + 2]).applyMatrix4(FRAME);
      v[k * 3] = t.x; v[k * 3 + 1] = t.y; v[k * 3 + 2] = t.z;
    }
    return { v, i: new Uint32Array(this.i) };
  }
  build(opts: { uv?: boolean; col?: boolean; glow?: boolean } = {}): THREE.BufferGeometry {
    const n = this.nv, { v: pos } = this.world(), nor = new Float32Array(n * 3);
    const nm = new THREE.Matrix3().getNormalMatrix(FRAME), t = new THREE.Vector3();
    for (let k = 0; k < n; k++) {
      t.set(this.n[k * 3], this.n[k * 3 + 1], this.n[k * 3 + 2]).applyMatrix3(nm).normalize();
      nor[k * 3] = t.x; nor[k * 3 + 1] = t.y; nor[k * 3 + 2] = t.z;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    if (opts.uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    if (opts.col) g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    if (opts.glow) g.setAttribute('glow', new THREE.Float32BufferAttribute(this.g, 1));
    g.setIndex(n > 65535 ? new THREE.Uint32BufferAttribute(this.i, 1) : new THREE.Uint16BufferAttribute(this.i, 1));
    g.computeBoundingSphere(); g.computeBoundingBox();
    return g;
  }
}

const stations = (x0: number, x1: number, step: number): number[] => {
  const n = Math.max(1, Math.ceil((x1 - x0) / step - 1e-9));
  return Array.from({ length: n + 1 }, (_, i) => x0 + ((x1 - x0) * i) / n);
};
const slopes = (xs: number[], ys: number[]) => xs.map((_, i) => {
  const a = Math.max(0, i - 1), b = Math.min(xs.length - 1, i + 1);
  return (ys[b] - ys[a]) / (xs[b] - xs[a]);
});

/** Sweep a cross-section (t, height over the road) along the bridge, following the road profile. Walk the profile with
 *  the solid on the right: each segment's left-hand normal then faces out. Each segment is a flat-shaded strip. */
function sweep(acc: Acc, prof: Prof, xs: number[], col: Col | ((k: number) => Col), closed = false) {
  const ys = xs.map(ponteDeckY), sl = slopes(xs, ys);
  const nSeg = closed ? prof.length : prof.length - 1;
  let vv = 0;
  for (let k = 0; k < nSeg; k++) {
    const [t0, d0] = prof[k], [t1, d1] = prof[(k + 1) % prof.length];
    const et = t1 - t0, ey = d1 - d0, L = Math.hypot(et, ey);
    if (L < 1e-6) continue;
    const nt = -ey / L, ny = et / L, c = typeof col === 'function' ? col(k) : col;
    const b0 = acc.nv;
    for (let j = 0; j < xs.length; j++) {
      const nx = -ny * sl[j], l = Math.hypot(nx, ny, nt);
      acc.v(xs[j], ys[j] + d0, t0, nx / l, ny / l, nt / l, xs[j], vv, c);
      acc.v(xs[j], ys[j] + d1, t1, nx / l, ny / l, nt / l, xs[j], vv + L, c);
    }
    for (let j = 0; j + 1 < xs.length; j++) { const a = b0 + j * 2; acc.quad(a, a + 1, a + 3, a + 2, -ny * sl[j], ny, nt); }
    vv += L;
  }
}

/** A round tube along the bridge (rails), smooth-shaded. */
function tubeSweep(acc: Acc, tc: number, dc: number, r: number, xs: number[], col: Col, seg = 6) {
  const ys = xs.map(ponteDeckY), b0 = acc.nv;
  for (let j = 0; j < xs.length; j++) for (let k = 0; k < seg; k++) {
    const a = (k / seg) * Math.PI * 2, ct = Math.cos(a), cy = Math.sin(a);
    acc.v(xs[j], ys[j] + dc + r * cy, tc + r * ct, 0, cy, ct, xs[j], k / seg, col);
  }
  for (let j = 0; j + 1 < xs.length; j++) for (let k = 0; k < seg; k++) {
    const k1 = (k + 1) % seg, a = b0 + j * seg, am = ((k + 0.5) / seg) * Math.PI * 2;
    acc.quad(a + k, a + k1, a + seg + k1, a + seg + k, 0, Math.sin(am), Math.cos(am));
  }
}

/** Close a swept section at station x (dir = +1 faces east). */
function cap(acc: Acc, prof: Prof, x: number, dir: number, col: Col) {
  const y = ponteDeckY(x), b0 = acc.nv;
  const tris = THREE.ShapeUtils.triangulateShape(prof.map(([t, d]) => new THREE.Vector2(t, d)), []);
  for (const [t, d] of prof) acc.v(x, y + d, t, dir, 0, 0, t, d, col);
  for (const [a, b, c] of tris) acc.tri(b0 + a, b0 + b, b0 + c, dir, 0, 0);
}

interface Ring { y: number; e: number; col: Col }
/** A vertical prism over the rectangle cx +- hx (along), ct +- ht (across) with chamfered corners, through `rings`
 *  (bottom to top: height, outward growth, colour). */
function prism(acc: Acc, cx: number, ct: number, hx: number, ht: number, ch: number, rings: Ring[], top = true, bottom = false) {
  const outline = (e: number): [number, number][] => {
    const X = hx + e, T = ht + e, c = Math.min(ch, X * 0.5, T * 0.5);
    return [[X, -T + c], [X, T - c], [X - c, T], [-X + c, T], [-X, T - c], [-X, -T + c], [-X + c, -T], [X - c, -T]];
  };
  for (let r = 0; r + 1 < rings.length; r++) {
    const R0 = rings[r], R1 = rings[r + 1], o0 = outline(R0.e), o1 = outline(R1.e);
    const tilt = (R0.e - R1.e) / (R1.y - R0.y);
    let u = 0;
    for (let k = 0; k < 8; k++) {
      const k1 = (k + 1) % 8;
      const ex = o0[k1][0] - o0[k][0], et = o0[k1][1] - o0[k][1], L = Math.hypot(ex, et);
      let nx = et / L, nt = -ex / L;
      if (nx * (o0[k][0] + o0[k1][0]) + nt * (o0[k][1] + o0[k1][1]) < 0) { nx = -nx; nt = -nt; }
      const nl = Math.hypot(nx, tilt, nt);
      const N: [number, number, number] = [nx / nl, tilt / nl, nt / nl];
      const a = acc.v(cx + o0[k][0], R0.y, ct + o0[k][1], ...N, u, R0.y, R0.col);
      const b = acc.v(cx + o0[k1][0], R0.y, ct + o0[k1][1], ...N, u + L, R0.y, R0.col);
      const c = acc.v(cx + o1[k1][0], R1.y, ct + o1[k1][1], ...N, u + L, R1.y, R1.col);
      const d = acc.v(cx + o1[k][0], R1.y, ct + o1[k][1], ...N, u, R1.y, R1.col);
      acc.quad(a, b, c, d, ...N);
      u += L;
    }
  }
  const lid = (R: Ring, ny: number) => {
    const o = outline(R.e), c0 = acc.v(cx, R.y, ct, 0, ny, 0, cx, ct, R.col);
    const idx = o.map(([x, t]) => acc.v(cx + x, R.y, ct + t, 0, ny, 0, cx + x, ct + t, R.col));
    for (let k = 0; k < 8; k++) acc.tri(c0, idx[k], idx[(k + 1) % 8], 0, ny, 0);
  };
  if (top) lid(rings[rings.length - 1], 1);
  if (bottom) lid(rings[0], -1);
}

/** A surface of revolution round a vertical axis: prof = (radius, y) from the bottom up. */
function lathe(acc: Acc, cx: number, ct: number, prof: [number, number][], seg: number, col: Col) {
  const b0 = acc.nv;
  for (let j = 0; j < prof.length; j++) {
    const [r, y] = prof[j], a = prof[Math.max(0, j - 1)], b = prof[Math.min(prof.length - 1, j + 1)];
    const dr = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dy, dr) || 1, nr = dy / l, ny = -dr / l;
    for (let k = 0; k <= seg; k++) {
      const th = (k / seg) * Math.PI * 2, c = Math.cos(th), s = Math.sin(th);
      acc.v(cx + r * c, y, ct + r * s, nr * c, ny, nr * s, th * 1.6, y, col);
    }
  }
  for (let j = 0; j + 1 < prof.length; j++) for (let k = 0; k < seg; k++) {
    const a = b0 + j * (seg + 1) + k, th = ((k + 0.5) / seg) * Math.PI * 2;
    acc.quad(a, a + 1, a + seg + 2, a + seg + 1, Math.cos(th), 0, Math.sin(th));
  }
}

/** Unit cylinder template (axis y, centred) and the matrix that stretches it between two points. */
const CYL6 = new THREE.CylinderGeometry(1, 1, 1, 6, 1, true);
const CYL10 = new THREE.CylinderGeometry(1, 1, 1, 10, 1, false);
function rodM(a: THREE.Vector3, b: THREE.Vector3, r: number): THREE.Matrix4 {
  const d = new THREE.Vector3().subVectors(b, a), L = d.length();
  const q = new THREE.Quaternion().setFromUnitVectors(UP, d.divideScalar(L));
  return new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(0.5), q, new THREE.Vector3(r, L, r));
}
const boxM = (x: number, y: number, t: number, sx: number, sy: number, st: number) =>
  new THREE.Matrix4().compose(new THREE.Vector3(x, y, t), new THREE.Quaternion(), new THREE.Vector3(sx, sy, st));
const BOX = new THREE.BoxGeometry(1, 1, 1);

// ---------- pylon ----------
/** The inverted Y in the plane across the bridge (t, y): legs battered 1:4.2 (outer faces 26.5 m apart at the deck),
 *  2.95 m thick, joining into the 4.7 m head 45.8 m over the deck; the opening closes in a pointed arch 37.5 m up. */
function pylonShape(Hd: number, yb: number, yT: number): THREE.Shape {
  const to = (y: number) => 13.25 - (y - Hd) / 4.2;
  const W = 2.95, HH = 2.35;
  const yj = Hd + (13.25 - HH) * 4.2, ys = Hd + 31, yc = Hd + 37.5, ts = to(ys) - W;
  const s = new THREE.Shape();
  s.moveTo(-to(yb), yb);
  s.lineTo(-HH, yj); s.lineTo(-HH, yT); s.lineTo(HH, yT); s.lineTo(HH, yj);
  s.lineTo(to(yb), yb); s.lineTo(to(yb) - W, yb); s.lineTo(ts, ys);
  for (let k = 1; k <= 8; k++) { const th = (k / 8) * Math.PI / 2; s.lineTo(ts * Math.pow(Math.cos(th), 0.8), ys + (yc - ys) * Math.sin(th)); }
  for (let k = 7; k >= 0; k--) { const th = (k / 8) * Math.PI / 2; s.lineTo(-ts * Math.pow(Math.cos(th), 0.8), ys + (yc - ys) * Math.sin(th)); }
  s.lineTo(-(to(yb) - W), yb);
  s.closePath();
  return s;
}

// ---------- materials ----------
const tl = new THREE.TextureLoader();
function concTex(f: string, srgb: boolean): THREE.Texture {
  const t = tl.load(`${BASE}assets/tex/ponte/${f}.jpg`);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(1 / 3, 1 / 3);
  t.anisotropy = 8;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** The deck's asphalt: the town's road asphalt (shared detail texture), its motorway markings, the finger joints at the
 *  abutments, and the bridge lamps' pools at night (analytic: the lamp map only covers the town). */
const POOLS = 40;
const DECK_SURFACE = /* glsl */ `
uniform vec4 uAxis; uniform vec4 uJoints; uniform vec3 uLampC;
uniform vec3 uPool[${POOLS}];   // a lamp pair per entry: station from the west end, |t| of the heads, height over the road

vec3 deckPool(vec3 wp) {
  float on = smoothstep(0.25, 0.6, uNight);
  if (on < 0.001) return vec3(0.0);
  vec2 q = wp.xz - uAxis.xy;
  float s = dot(q, uAxis.zw), t = dot(q, vec2(-uAxis.w, uAxis.z));
  float e = 0.0;
  for (int i = 0; i < ${POOLS}; i++) {
    vec3 L = uPool[i];
    float ds = s - L.x;
    if (abs(ds) > 70.0) continue;
    float h2 = L.z * L.z, a = ds * ds + h2;
    float d1 = a + (t - L.y) * (t - L.y), d2 = a + (t + L.y) * (t + L.y);
    e += h2 * L.z * (1.0 / (d1 * sqrt(d1)) + 1.0 / (d2 * sqrt(d2)));
  }
  return uLampC * e * on * uLampGain;
}

void surface() {
  vec2 p = vWp.xz;
  gDx = dFdx(p); gDy = dFdy(p); gFp = max(length(gDx), length(gDy));
  float aa = gFp;
  vec3 Ng = normalize(vNw);
  vec2 q = p - uAxis.xy;
  float along = dot(q, uAxis.zw), lat = dot(q, vec2(-uAxis.w, uAxis.z)), at = abs(lat);
  float metal = 0.0;
  float macro = fbm3(p * 0.05);
  Det d = detAT(p, 3.2, L_ASPHALT);
  // 2021 resurfacing: a little darker and tighter than the town's sun-bleached streets
  vec3 base = vec3(0.057, 0.056, 0.056) * (0.86 + 0.28 * macro);
  base = mix(base, base * vec3(1.1, 1.08, 1.05), smoothstep(0.5, 0.8, fbm3(p * 0.11 + 3.0)));
  vec3 alb = base * d.rel;
  float rough = mix(0.76, 0.95, d.rough);
  vec2 nrm = d.n * 0.7;
  // wheel paths (lanes centred 2.1 and 4.9 m out), oil down the lane middles
  float lc = at < 3.5 ? 2.125 : 4.85;
  float track = exp(-pow((abs(at - lc) - 0.8) / 0.3, 2.0));
  float streak = 0.75 + 0.5 * vn(vec2(lat * 6.0, along * 0.08));
  alb *= 1.0 - 0.25 * track * streak; rough -= 0.12 * track;
  float oil = smoothstep(0.6, 0.85, fbm3(p * 0.9 + 4.0)) * exp(-pow((at - lc) / 0.45, 2.0));
  alb *= 1.0 - 0.35 * oil; rough -= 0.25 * oil;
  // dust and rubber against the median and the kerb; the rain runs to the kerb
  float edgeD = min(at - 0.3, 6.95 - at);
  alb = mix(alb, alb * 0.78 + vec3(0.026, 0.024, 0.02), 1.0 - smoothstep(0.05, 0.6, edgeD));
  gPuddleBias = 1.0 - smoothstep(0.1, 0.8, 6.95 - at);
  // markings: solid edge lines by the median (0.15 m) and by the guardrail (0.2 m); lane line 4 m dashes every 14 m
  vec3 paint = vec3(0.66, 0.65, 0.61);
  float line = 1.0 - smoothstep(0.075, 0.075 + aa, abs(at - 0.75));
  line = max(line, 1.0 - smoothstep(0.1, 0.1 + aa, abs(at - 6.2)));
  float f = fract(along / 14.0) * 14.0;
  float dash = smoothstep(-aa, aa, f) * (1.0 - smoothstep(4.0 - aa, 4.0 + aa, f));
  line = max(line, (1.0 - smoothstep(0.075, 0.075 + aa, abs(at - 3.5))) * dash);
  float wear = smoothstep(0.15, 0.55, vn(p * 2.2) * 0.55 + vn(p * 9.0) * 0.3 + 0.3 + h12(floor(p * 40.0)) * 0.1);
  line *= wear * (1.0 - 0.4 * track);
  line *= 1.0 - smoothstep(0.12, 0.5, gFp) * 0.4;
  alb = mix(alb, paint, line); rough = mix(rough, 0.6, line);
  // expansion joints (abutments, the viaduct's ends): steel finger plates across the deck
  for (int i = 0; i < 4; i++) {
    float dj = abs(along - uJoints[i]);
    if (dj < 0.5) {
      float steel = 1.0 - smoothstep(0.22, 0.22 + aa, dj);
      float teeth = step(0.5, fract(lat / 0.1));
      float gap = 1.0 - smoothstep(0.012 + 0.07 * teeth, 0.012 + 0.07 * teeth + aa, dj);
      alb = mix(alb, vec3(0.13, 0.13, 0.125) * (0.8 + 0.4 * vn(p * 5.0)), steel); rough = mix(rough, 0.42, steel);
      metal = max(metal, steel * 0.75);
      alb = mix(alb, vec3(0.008), gap * steel);
      nrm *= 1.0 - steel;
    }
  }
  gAlb = alb; gN = perturb(Ng, nrm); gRough = clamp(rough, 0.08, 1.0); gMetal = metal;
}
`;

const LAMP_X0 = X_VIA0 + VIA_SPAN / 2, LAMP_N = 12;        // one pair per span, at mid-span
const POLE_H = 12.6, ARM = 1.45;                           // slender 12.6 m pole, short outreach to an oval head

function deckMaterial(pools: THREE.Vector3[]): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, metalness: 0 });
  const pool = Array.from({ length: POOLS }, (_, i) => pools[i] ?? new THREE.Vector3(1e5, 0, 10));
  m.onBeforeCompile = (s) => {
    s.uniforms.uAxis = { value: new THREE.Vector4(A0.x, A0.z, DX, DZ) };
    s.uniforms.uJoints = { value: new THREE.Vector4(0.3, X_VIA1 - X_VIA0 - 0.3, X_ABUT_PT - A0.x, X_ABUT_ES - A0.x) };
    s.uniforms.uPool = { value: pool };
    s.uniforms.uLampC = { value: new THREE.Vector3(LED[0], LED[1], LED[2]).multiplyScalar(1.2) };
    patchStandard(s, DECK_SURFACE);
    s.fragmentShader = s.fragmentShader.replace('totalEmissiveRadiance += lampLight(vWp) * gAlb;', 'totalEmissiveRadiance += (lampLight(vWp) + deckPool(vWp)) * gAlb;');
  };
  m.customProgramCacheKey = () => 'ponte-deck';
  return m;
}

/** White HDPE stay sheaths; each stay keeps at least ~1 px on screen (a thinner line breaks into dashes). */
function stayMaterial(u: { uPxK: { value: number } }): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ color: '#efefec', roughness: 0.42, metalness: 0 });
  m.onBeforeCompile = (s) => {
    s.uniforms.uPxK = u.uPxK;
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec3 aAxis; attribute float aAlong; attribute vec2 aRound;\nuniform float uPxK;\nvarying float vAlong; varying vec2 vRound;')
      .replace('#include <begin_vertex>', `vec3 transformed = position;
vAlong = aAlong; vRound = aRound;
{
  vec4 av = modelViewMatrix * vec4(aAxis, 1.0);
  vec3 off = position - aAxis; float r = length(off);
  float rMin = max(-av.z, 0.1) * uPxK * 0.5;
  transformed = aAxis + off * (max(r, rMin) / max(r, 1e-5));
}`);
    // the 2021 HDPE sheath's double helical rib (0.6 m pitch): the bead's shading reads as faint diagonal bands on the
    // near stays (KartaView), so a soft shadow band plus a derivative bump close up, both faded out with distance
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vAlong; varying vec2 vRound;')
      .replace('#include <color_fragment>', `#include <color_fragment>
float ribQ = vAlong / 0.3 + atan(vRound.y, vRound.x) / PI;
float ribD = abs(fract(ribQ + 0.5) - 0.5), ribFw = fwidth(ribQ);
float ribFade = 1.0 - smoothstep(0.06, 0.2, ribFw);
float ribH = 0.006 * (1.0 - smoothstep(0.0, 0.1, ribD)) * (1.0 - smoothstep(0.04, 0.12, ribFw));
diffuseColor.rgb *= 1.0 - 0.14 * ribFade * (1.0 - smoothstep(0.04, 0.12, ribD));`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
{
  vec3 ribPx = dFdx(-vViewPosition), ribPy = dFdy(-vViewPosition);
  vec3 ribR1 = cross(ribPy, normal), ribR2 = cross(normal, ribPx);
  float ribDet = dot(ribPx, ribR1);
  normal = normalize(abs(ribDet) * normal - sign(ribDet) * (dFdx(ribH) * ribR1 + dFdy(ribH) * ribR2));
}`);
  };
  m.customProgramCacheKey = () => 'ponte-stays';
  return m;
}

/** Lamp glass: dark by day; at night the per-vertex glow x colour (the town's lamp heads do the same). */
function glassMaterial(u: { uGlow: { value: number } }): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ color: '#3a3f44', roughness: 0.12, metalness: 0.15, emissive: 0xffffff, vertexColors: true });
  m.onBeforeCompile = (s) => {
    s.uniforms.uGlow = u.uGlow;
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float glow; varying float vGlow;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvGlow = glow;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uGlow; varying float vGlow;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance = vColor.rgb * vGlow * uGlow;');
  };
  m.customProgramCacheKey = () => 'ponte-glass';
  return m;
}

// ---------- stays ----------
interface Stay { a: THREE.Vector3; b: THREE.Vector3; r: number }
/** All stays as one mesh: 8-sided tubes in world space with their axis point per vertex (for the 1 px minimum), the
 *  distance along the stay and the angle round it (for the sheath's helical rib). */
function stayGeometry(stays: Stay[], seg = 8): THREE.BufferGeometry {
  const nv = stays.length * seg * 2;
  const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), axis = new Float32Array(nv * 3), idx: number[] = [];
  const along = new Float32Array(nv), round = new Float32Array(nv * 2);
  const d = new THREE.Vector3(), u = new THREE.Vector3(), w = new THREE.Vector3(), o = new THREE.Vector3();
  let vi = 0;
  for (const s of stays) {
    const A = s.a.clone().applyMatrix4(FRAME), B = s.b.clone().applyMatrix4(FRAME);
    d.subVectors(B, A).normalize();
    u.crossVectors(d, UP).normalize(); w.crossVectors(d, u);
    const base = vi;
    for (const P of [A, B]) for (let k = 0; k < seg; k++) {
      const th = (k / seg) * Math.PI * 2;
      o.copy(u).multiplyScalar(Math.cos(th)).addScaledVector(w, Math.sin(th));
      pos[vi * 3] = P.x + o.x * s.r; pos[vi * 3 + 1] = P.y + o.y * s.r; pos[vi * 3 + 2] = P.z + o.z * s.r;
      nor[vi * 3] = o.x; nor[vi * 3 + 1] = o.y; nor[vi * 3 + 2] = o.z;
      axis[vi * 3] = P.x; axis[vi * 3 + 1] = P.y; axis[vi * 3 + 2] = P.z;
      along[vi] = P === A ? 0 : A.distanceTo(B);
      round[vi * 2] = Math.cos(th); round[vi * 2 + 1] = Math.sin(th);
      vi++;
    }
    for (let k = 0; k < seg; k++) {
      const k1 = (k + 1) % seg;
      idx.push(base + k, base + k1, base + seg + k1, base + k, base + seg + k1, base + seg + k);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  g.setAttribute('aAxis', new THREE.BufferAttribute(axis, 3));
  g.setAttribute('aAlong', new THREE.BufferAttribute(along, 1));
  g.setAttribute('aRound', new THREE.BufferAttribute(round, 2));
  g.setIndex(idx);
  g.computeBoundingSphere(); g.computeBoundingBox();
  return g;
}

// ---------- API ----------
/** A carriageway's centreline point on the road surface at a deck end, and the heading of travel there (the car's
 *  convention: atan2(forward.x, forward.z)). */
export interface PonteLane { x: number; y: number; z: number; heading: number }
/** One end of a deck: eastbound (south side, t = +3.5) and westbound (north side, t = -3.5). */
export interface PonteEnd { eb: PonteLane; wb: PonteLane }
export interface Ponte {
  group: THREE.Group;
  /** west: the access viaduct's west end (A22 side); viaductEast / mainWest: either side of the embankment between
   *  them (x -815 .. -751.9, not part of this module); east: the Spanish end (A-49). */
  ends: { west: PonteEnd; viaductEast: PonteEnd; mainWest: PonteEnd; east: PonteEnd };
  update(camera: THREE.Camera, night: number): void;
}

const HEAD_EB = Math.atan2(DX, DZ), HEAD_WB = Math.atan2(-DX, -DZ);
const r2 = (v: number) => Math.round(v * 100) / 100;
function endAt(x: number): PonteEnd {
  const y = ponteDeckY(x);
  const e = toWorld(x, y, LANE_T), w = toWorld(x, y, -LANE_T);
  return {
    eb: { x: r2(e.x), y: r2(y), z: r2(e.z), heading: +HEAD_EB.toFixed(4) },
    wb: { x: r2(w.x), y: r2(y), z: r2(w.z), heading: +HEAD_WB.toFixed(4) },
  };
}

export function buildPonteGuadiana(phys: Physics): Ponte {
  const t0 = performance.now();
  const asphalt = new Acc(), conc = new Acc(), steel = new Acc(), white = new Acc(), glass = new Acc(), walls = new Acc();
  const mainXs = stations(X_MAIN0, X_MAIN1, 5), viaXs = stations(X_VIA0, X_VIA1, 5);

  // ---- decks: asphalt, girder with its anchor strips, jersey median, guardrails, railings ----
  const DECK: Prof = [[CURB, 0], [CURB, WALK], [HALF, WALK], [HALF, -0.95], [5.0, -2.5], [-5.0, -2.5], [-HALF, -0.95], [-HALF, WALK], [-CURB, WALK], [-CURB, 0]];
  const VDECK: Prof = [[CURB, 0], [CURB, WALK], [VHALF, WALK], [VHALF, -0.5], [3.6, -1.35], [-3.6, -1.35], [-VHALF, -0.5], [-VHALF, WALK], [-CURB, WALK], [-CURB, 0]];
  const NJ: Prof = [[-0.305, 0], [-0.28, 0.075], [-0.2, 0.33], [-0.075, 0.81], [0.075, 0.81], [0.2, 0.33], [0.28, 0.075], [0.305, 0]];
  const WB: Prof = [];
  for (let k = 0; k <= 8; k++) WB.push([GR_FACE + 0.04 * (1 + Math.cos((k / 8) * Math.PI * 4)), 0.405 + (0.31 * k) / 8]);
  const deckCol = (k: number) => (k >= 3 && k <= 5 ? C_SOFFIT : C_PAINT);
  for (const [xs, prof, half] of [[mainXs, DECK, HALF], [viaXs, VDECK, VHALF]] as [number[], Prof, number][]) {
    const x0 = xs[0], x1 = xs[xs.length - 1];
    sweep(asphalt, [[-CURB, 0], [CURB, 0]], xs, WHITE);
    sweep(conc, prof, xs, deckCol);
    sweep(conc, NJ, xs, C_JERSEY);
    cap(conc, prof, x0, -1, C_PAINT); cap(conc, prof, x1, 1, C_PAINT);
    cap(conc, NJ, x0, -1, C_JERSEY); cap(conc, NJ, x1, 1, C_JERSEY);
    // galvanised W-beams (thin sheet, both faces drawn) on posts every 2 m
    sweep(steel, WB, xs, WHITE);
    sweep(steel, WB.map(([t, y]) => [-t, y] as [number, number]).reverse(), xs, WHITE);
    const posts = stations(x0 + 1, x1 - 1, 2);
    for (const x of posts) {
      const y = ponteDeckY(x);
      for (const s of [1, -1]) {
        steel.geo(BOX, boxM(x, y + 0.36, s * (GR_FACE + 0.16), 0.1, 0.82, 0.14));
        white.geo(CYL6, boxM(x, y + WALK + RAIL_H / 2, s * (half - 0.12), 0.04, RAIL_H, 0.04));
      }
    }
    // the jersey median is laid in 6 m precast lengths: a dark joint line across both faces
    for (const x of stations(x0 + 3, x1 - 3, 6)) {
      const y = ponteDeckY(x);
      for (let k = 0; k + 1 < NJ.length; k++) {
        const [ta, da] = NJ[k], [tb, db] = NJ[k + 1], L = Math.hypot(tb - ta, db - da), ot = (-(db - da) / L) * 0.006, od = ((tb - ta) / L) * 0.006;
        const b0 = conc.nv;
        for (const [dx, t, d] of [[-0.012, ta, da], [0.012, ta, da], [0.012, tb, db], [-0.012, tb, db]] as [number, number, number][])
          conc.v(x + dx, y + d + od, t + ot, 0, od / 0.006, ot / 0.006, 0, 0, C_JOINT);
        conc.quad(b0, b0 + 1, b0 + 2, b0 + 3, 0, od, ot);
      }
    }
    // delineator posts on the guardrails every 50 m (white, a black band at the top)
    for (const x of stations(x0 + 10, x1 - 10, 50)) {
      const y = ponteDeckY(x);
      for (const s of [1, -1]) {
        white.geo(BOX, boxM(x, y + 0.98, s * (GR_FACE + 0.1), 0.035, 0.5, 0.13));
        steel.geo(BOX, boxM(x, y + 1.3, s * (GR_FACE + 0.1), 0.036, 0.14, 0.131), [0.03, 0.03, 0.03]);
      }
    }
    // white tubular railing: three rails
    for (const s of [1, -1]) {
      tubeSweep(white, s * (half - 0.12), WALK + 0.42, 0.032, xs, WHITE);
      tubeSweep(white, s * (half - 0.12), WALK + 0.84, 0.032, xs, WHITE);
      tubeSweep(white, s * (half - 0.12), WALK + RAIL_H, 0.05, xs, WHITE);
    }
    // collider only: the guardrails and the railings as walls
    for (const s of [1, -1]) {
      sweep(walls, [[s * GR_FACE, -0.1], [s * GR_FACE, 0.8]], xs, WHITE);
      sweep(walls, [[s * (half - 0.1), WALK], [s * (half - 0.1), WALK + RAIL_H]], xs, WHITE);
    }
  }

  // ---- abutments: blocks under the deck ends, down into the ground (the approach roads join on top) ----
  const block = (xa: number, xb: number, half: number, top: number, depth: number) => {
    const P: Prof = [[half, top], [half, top - depth], [-half, top - depth], [-half, top]];
    sweep(conc, P, stations(xa, xb, 3), C_PAINT);
    cap(conc, P, xa, -1, C_PAINT); cap(conc, P, xb, 1, C_PAINT);
  };
  block(X_MAIN0, X_ABUT_PT, HALF, -0.95, 16.5);           // Portuguese abutment (x -751.9 .. -739.5)
  block(X_ABUT_ES, X_MAIN1, HALF, -0.95, 15);             // Spanish abutment (x -73.5 .. -56.3)
  block(X_VIA0 - 2, X_VIA0 + 4, VHALF, -0.5, 13);         // viaduct, west
  block(X_VIA1 - 4, X_VIA1 + 2, VHALF, -0.5, 14.5);       // viaduct, east

  // ---- end piers P1 / P4: twin columns and a crosshead under the box ----
  for (const [x, yb] of [[X_P1, -1.5], [X_P4, -4]] as [number, number][]) {
    const ys = ponteDeckY(x) - 2.5;
    for (const s of [1, -1]) prism(conc, x, s * 3.3, 1.3, 1.05, 0.25, [{ y: yb, e: 0, col: C_PAINT }, { y: ys - 1.7, e: 0, col: C_PAINT }], false);
    prism(conc, x, 0, 1.6, 5.0, 0.2, [{ y: ys - 1.7, e: 0, col: C_PAINT }, { y: ys - 0.08, e: 0, col: C_PAINT }], true, true);
  }

  // ---- viaduct piers: single round columns with a flared trumpet capital ----
  for (let k = 1; k < 12; k++) {
    const x = X_VIA0 + VIA_SPAN * k, ys = ponteDeckY(x) - 1.35;
    const prof: [number, number][] = [[1.0, -2.5], [1.0, ys - 4.4]];
    for (let j = 1; j <= 8; j++) { const f = j / 8; prof.push([1.0 + 2.3 * Math.pow(f, 2.2), ys - 4.4 + 4.4 * f]); }
    lathe(conc, x, 0, prof, 20, C_PAINT);
  }

  // ---- pylons ----
  const stays: Stay[] = [];
  const stayLamps: { a: THREE.Vector3; b: THREE.Vector3 }[] = [];
  const spots: LampSpot[] = [];
  const spot = (x: number, y: number, t: number, col: Col, power: number, scale: number) => {
    const w = toWorld(x, y, t);
    spots.push({ kind: MODERN, x: w.x, y: w.y, z: w.z, yaw: 0, scale, lx: w.x, ly: w.y, lz: w.z, r: col[0] * power, g: col[1] * power, b: col[2] * power, near: false });
  };
  for (const P of PYLONS) {
    const Hd = ponteDeckY(P.x);
    const g = new THREE.ExtrudeGeometry(pylonShape(Hd, P.base, P.top), { depth: 4.2, bevelEnabled: true, bevelThickness: 0.25, bevelSize: 0.25, bevelOffset: -0.25, bevelSegments: 1, steps: 1 });
    g.translate(0, 0, -2.1);
    g.rotateY(-Math.PI / 2);
    conc.geo(g, new THREE.Matrix4().makeTranslation(P.x, 0, 0), C_PAINT);
    g.dispose();
    // the strut under the deck between the legs
    prism(conc, P.x, 0, 2.0, 11.4, 0.25, [{ y: Hd - 6.2, e: 0, col: C_PAINT }, { y: Hd - 2.55, e: 0, col: C_PAINT }], true, true);
    // foundations: P3's island pile cap (sloped sides, algae at the tide line), P2's footing in the sand
    if (P.base < 1) {
      const sl = 2.2 / 7.2, e = (y: number) => sl * (P.base - y);
      // wet, weed-dark sides up to the high-tide line, then tide-stained grey; a lighter, sun-dried top
      prism(conc, P.x, 0, 10.5, 23.75, 0.8, [
        { y: -7, e: e(-7), col: tint('#4d4b38', 0.6) }, { y: -2.2, e: e(-2.2), col: C_ALGAE },
        { y: -1.9, e: e(-1.9), col: tint('#6f6d63') }, { y: P.base - 0.04, e: e(P.base - 0.04), col: tint('#8d8a80') },
        { y: P.base, e: 0, col: tint('#b3b0a6') }]);
    } else {
      prism(conc, P.x, 0, 7.5, 19.5, 0.4, [{ y: -3, e: 0, col: C_CAP }, { y: P.base, e: 0, col: C_CAP }]);
    }
    // stays: 16 per half-fan, anchored down the top 28 m of the head in two columns (one per plane), landing every
    // 9.2 m from 18.4 m out on the deck's anchor strips; the bottom 6.5 m in white guide tubes
    for (const side of [1, -1]) for (const s of [1, -1]) for (let k = 0; k < 16; k++) {
      const xd = P.x + side * (18.4 + 9.2 * k);
      const a = new THREE.Vector3(xd, ponteDeckY(xd) + WALK, s * ANCH_T);
      const b = new THREE.Vector3(P.x + side * 2.33, P.top - 2.0 - (15 - k) * 1.75, s * 1.2);
      stays.push({ a, b, r: 0.085 + 0.0015 * k });
      if (k % 3 === 2) stayLamps.push({ a, b });
      const dir = b.clone().sub(a).normalize();
      white.geo(CYL10, rodM(a.clone().addScaledVector(dir, -0.2), a.clone().addScaledVector(dir, 6.5), 0.15));
      white.geo(CYL10, rodM(a.clone().addScaledVector(dir, 6.3), a.clone().addScaledVector(dir, 6.75), 0.2));
      white.geo(CYL10, boxM(a.x, a.y + 0.05, a.z, 0.34, 0.1, 0.34));
      steel.geo(CYL10, rodM(b.clone().addScaledVector(dir, 0.05), b.clone().addScaledVector(dir, -0.6), 0.17));
      // the anchor niche round it on the head's face
      const fx = P.x + side * 2.365, b0 = conc.nv;
      for (const [dy, dt] of [[-0.55, -0.38], [-0.55, 0.38], [0.55, 0.38], [0.55, -0.38]] as [number, number][])
        conc.v(fx, b.y + dy, s * 1.2 + dt, side, 0, 0, 0, 0, C_NICHE);
      conc.quad(b0, b0 + 1, b0 + 2, b0 + 3, side, 0, 0);
    }
    // the head's flat top: railed platform, an equipment cabinet and the red obstruction light (assumed: not seen)
    const yT = P.top;
    for (const [ax, at, bx, bt] of [[-2.2, -2.2, 2.2, -2.2], [2.2, -2.2, 2.2, 2.2], [2.2, 2.2, -2.2, 2.2], [-2.2, 2.2, -2.2, -2.2]]) {
      for (const h of [0.55, 1.1]) steel.geo(CYL6, rodM(new THREE.Vector3(P.x + ax, yT + h, at), new THREE.Vector3(P.x + bx, yT + h, bt), 0.03));
      for (const f of [0, 0.5]) {
        const px = P.x + ax + (bx - ax) * f, pt = at + (bt - at) * f;
        steel.geo(CYL6, rodM(new THREE.Vector3(px, yT, pt), new THREE.Vector3(px, yT + 1.1, pt), 0.035));
      }
    }
    steel.geo(BOX, boxM(P.x - 1.1, yT + 0.7, 1.3, 0.7, 1.4, 1.1), tint('#b9bdbe'));
    steel.geo(CYL6, rodM(new THREE.Vector3(P.x, yT, 0), new THREE.Vector3(P.x, yT + 1.7, 0), 0.05));
    glass.geo(CYL10, boxM(P.x, yT + 1.85, 0, 0.13, 0.3, 0.13), RED, 2.2);
    spot(P.x, yT + 1.85, 0, RED, 1.4, 0.55);
  }

  // ---- lane-signal gantries between the pylon legs (KartaView #2000): a twin-tube beam 6.4-7.2 m over the road,
  // three LED matrix signs over each carriageway facing its traffic (their grey backs face the other way) ----
  for (const P of PYLONS) {
    const Hd = ponteDeckY(P.x), yb = Hd + 6.4;
    for (const dy of [0, 0.8]) steel.geo(CYL10, rodM(new THREE.Vector3(P.x, yb + dy, -9.6), new THREE.Vector3(P.x, yb + dy, 9.6), 0.14));
    for (let k = -4; k <= 4; k++) steel.geo(CYL6, rodM(new THREE.Vector3(P.x, yb, k * 2.1), new THREE.Vector3(P.x, yb + 0.8, k * 2.1 + 1.05), 0.05));
    for (const s of [1, -1]) for (const at of [1.45, 3.35, 5.25]) {
      steel.geo(BOX, boxM(P.x, yb - 0.75, s * at, 0.32, 1.25, 1.55), tint('#d4d6d4'));
      steel.geo(BOX, boxM(P.x - s * 0.165, yb - 0.75, s * at, 0.02, 1.1, 1.4), [0.02, 0.02, 0.022]);
    }
  }

  // ---- lighting (KartaView 2021): slender 12.6 m poles with a short outreach and an oval head along the viaduct, a
  // pair per span; on the main span the heads hang off the stays, on a bar clamped ~6 m up every third stay, and a
  // pole pair stands at mid-span where the fans don't reach ----
  const POLE = new THREE.CylinderGeometry(0.065, 0.12, POLE_H, 12, 1, true).translate(0, POLE_H / 2, 0);
  const FLANGE = new THREE.CylinderGeometry(0.2, 0.22, 0.3, 12).translate(0, 0.15, 0);
  const ARMG = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0, POLE_H - 0.5, 0], [0.04, POLE_H - 0.1, 0], [0.4, POLE_H + 0.08, 0], [ARM - 0.3, POLE_H + 0.12, 0]].map((p) => new THREE.Vector3(...p))), 10, 0.045, 6);
  // the oval head: a half-ellipsoid shell over a flat lens, nose tipped up a little
  const head = (x: number, y: number) => new THREE.SphereGeometry(1, 14, 5, 0, Math.PI * 2, 0, Math.PI / 2).scale(0.42, 0.14, 0.19).rotateZ(0.06).translate(x, y, 0);
  const lens = (x: number, y: number) => new THREE.CircleGeometry(1, 14).rotateX(Math.PI / 2).scale(0.36, 1, 0.15).rotateZ(0.06).translate(x, y + 0.004, 0);
  const HEADG = head(ARM + 0.05, POLE_H + 0.12), LENSG = lens(ARM + 0.05, POLE_H + 0.12);
  const pools: THREE.Vector3[] = [];
  const yawM = (x: number, y: number, t: number, s: number) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, t), new THREE.Quaternion().setFromAxisAngle(UP, s > 0 ? Math.PI / 2 : -Math.PI / 2), new THREE.Vector3(1, 1, 1));
  const polePair = (x: number, tEdge: number) => {
    const y = ponteDeckY(x) + WALK;
    for (const s of [1, -1]) {
      const m = yawM(x, y, s * tEdge, s);
      for (const g of [POLE, FLANGE, ARMG, HEADG]) white.geo(g, m);
      glass.geo(LENSG, m, LED, 2.6);
      spot(x, y + POLE_H + 0.1, s * (tEdge - ARM - 0.05), LED, 1.1, 1.0);
    }
    pools.push(new THREE.Vector3(x - A0.x, tEdge - ARM - 0.05, WALK + POLE_H + 0.1));
  };
  for (let k = 0; k < LAMP_N; k++) polePair(LAMP_X0 + VIA_SPAN * k, VHALF - 0.45);
  polePair((PYLONS[0].x + PYLONS[1].x) / 2, HALF - 0.45);
  const BAR_IN = 1.2, BAR_OUT = 0.7;
  const SHEAD = head(BAR_IN + 0.3, 0.05), SLENS = lens(BAR_IN + 0.3, 0.05);
  for (const st of stayLamps) {
    const s = Math.sign(st.a.z), dir = st.b.clone().sub(st.a).normalize();
    const c = st.a.clone().addScaledVector(dir, 6.0 / dir.y);
    white.geo(CYL10, rodM(c.clone().addScaledVector(dir, -0.25), c.clone().addScaledVector(dir, 0.25), 0.13));
    white.geo(CYL6, rodM(new THREE.Vector3(c.x, c.y, c.z + s * BAR_OUT), new THREE.Vector3(c.x, c.y + 0.04, c.z - s * BAR_IN), 0.045));
    const m = yawM(c.x, c.y, c.z, s);
    white.geo(SHEAD, m);
    glass.geo(SLENS, m, LED, 2.6);
    spot(c.x, c.y + 0.03, c.z - s * (BAR_IN + 0.3), LED, 1.1, 1.0);
    if (s > 0) pools.push(new THREE.Vector3(c.x - A0.x, c.z - BAR_IN - 0.3, c.y + 0.03 - ponteDeckY(c.x)));
  }

  // ---- meshes ----
  const group = new THREE.Group();
  group.name = 'ponte-guadiana';
  const add = (g: THREE.BufferGeometry, m: THREE.Material, name: string, cast: boolean) => {
    const me = new THREE.Mesh(g, m);
    me.name = name; me.castShadow = cast; me.receiveShadow = true;
    me.matrixAutoUpdate = false; me.updateMatrix();
    group.add(me);
    return me;
  };
  const concMat = new THREE.MeshStandardMaterial({
    color: 0xffffff, vertexColors: true, roughness: 1, metalness: 0,
    map: concTex('concrete_diff', true), normalMap: concTex('concrete_nor', false), roughnessMap: concTex('concrete_rough', false),
  });
  concMat.normalScale.set(0.7, 0.7);
  const steelMat = new THREE.MeshStandardMaterial({ color: '#b9bec0', vertexColors: true, roughness: 0.5, metalness: 0.3, side: THREE.DoubleSide });
  const whiteMat = new THREE.MeshStandardMaterial({ color: '#ecece8', roughness: 0.45, metalness: 0.1 });
  const stayU = { uPxK: { value: 0.002 } }, glowU = { uGlow: { value: 0 } };
  add(asphalt.build(), deckMaterial(pools), 'ponte-asphalt', false);
  add(conc.build({ uv: true, col: true }), concMat, 'ponte-concrete', true);
  add(steel.build({ col: true }), steelMat, 'ponte-steel', true);
  add(white.build(), whiteMat, 'ponte-white', true);
  add(stayGeometry(stays), stayMaterial(stayU), 'ponte-stays', true);
  add(glass.build({ col: true, glow: true }), glassMaterial(glowU), 'ponte-glass', false);
  const halos = buildHalos(spots);
  halos.mesh.name = 'ponte-halos';
  group.add(halos.mesh);

  // ---- physics: road, kerbs, median, girder, piers and pylons, plus the guardrails and railings as walls ----
  for (const a of [asphalt, conc, walls]) { const w = a.world(); phys.addStaticMesh(w.v, w.i); }

  const ends = { west: endAt(X_VIA0), viaductEast: endAt(X_VIA1), mainWest: endAt(X_MAIN0), east: endAt(X_MAIN1) };
  group.userData.ends = ends;
  let tris = 0;
  group.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh && m.geometry.index) tris += m.geometry.index.count / 3; });
  console.info(`[ponte] ${stays.length} stays, ${spots.length} lights, ${Math.round(tris / 1000)}k tris, ${(performance.now() - t0).toFixed(0)} ms`);

  function update(camera: THREE.Camera, night: number) {
    const on = THREE.MathUtils.smoothstep(night, 0.25, 0.6);
    glowU.uGlow.value = on * 3.2;
    halos.uniforms.uOn.value = on;
    halos.mesh.visible = on > 0.001;
    const pc = camera as THREE.PerspectiveCamera;
    if (pc.isPerspectiveCamera) {
      const hPx = innerHeight * Math.min(devicePixelRatio, 1.5), k = 2 * Math.tan(THREE.MathUtils.degToRad(pc.fov) / 2);
      halos.uniforms.uPx.value = hPx / k;
      stayU.uPxK.value = k / hPx;
    }
    const fog = (group.parent as THREE.Scene | null)?.fog;
    if (lampFog.base !== null) halos.uniforms.uFog.value = lampFog.base;
    else if (fog && (fog as THREE.FogExp2).isFogExp2) halos.uniforms.uFog.value = (fog as THREE.FogExp2).density;
    halos.uniforms.uExt.value = lampFog.ext;
  }

  return { group, ends, update };
}
