// The hatchback's body as a smooth implicit field (negative inside), built "three-view" style:
// a side profile (roofline, underside), a plan outline (rounded box with a bulged nose), a cross-section
// (tumblehome, shoulder, tucked sills, flared arches) and wheel-arch cut-outs. Every term is C1 so the
// gradient gives clean normals for glossy paint. Units: metres, ground at y = 0, +z forward, +x left.
// Also: per-point "zone" distances (glass, trim, lights, shut lines) that the body shader turns into
// crisp material boundaries.

export class Pchip {
  private x: number[]; private y: number[]; private m: number[];
  constructor(pts: [number, number][]) {
    const x = (this.x = pts.map((p) => p[0]));
    const y = (this.y = pts.map((p) => p[1]));
    const n = pts.length;
    const d: number[] = [];
    for (let i = 0; i < n - 1; i++) d.push((y[i + 1] - y[i]) / (x[i + 1] - x[i]));
    const m = new Array<number>(n).fill(0);
    m[0] = d[0]; m[n - 1] = d[n - 2];
    for (let i = 1; i < n - 1; i++) {
      if (d[i - 1] * d[i] <= 0) m[i] = 0;
      else {
        const h0 = x[i] - x[i - 1], h1 = x[i + 1] - x[i];
        const w1 = 2 * h1 + h0, w2 = h1 + 2 * h0;
        m[i] = (w1 + w2) / (w1 / d[i - 1] + w2 / d[i]);
      }
    }
    this.m = m;
  }
  at(t: number): number {
    const { x, y, m } = this;
    const n = x.length;
    if (t <= x[0]) return y[0] + m[0] * (t - x[0]);
    if (t >= x[n - 1]) return y[n - 1] + m[n - 1] * (t - x[n - 1]);
    let lo = 0, hi = n - 1;
    while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (x[mid] <= t) lo = mid; else hi = mid; }
    const h = x[hi] - x[lo], s = (t - x[lo]) / h;
    const s2 = s * s, s3 = s2 * s;
    return (2 * s3 - 3 * s2 + 1) * y[lo] + (s3 - 2 * s2 + s) * h * m[lo] + (-2 * s3 + 3 * s2) * y[hi] + (s3 - s2) * h * m[hi];
  }
}

// ---- dimensions -------------------------------------------------------------------------------------
export const W = 0.88; // half width of the body side (arches flare a bit more)
export const ZF = 2.17; // nose at the centreline
export const ZR = -2.07; // tail
export const WHEEL_Z = 1.3;
export const WHEEL_R = 0.34;
export const ARCH_Y = 0.36;
export const ARCH_R = 0.405;

/** Side profile: top of the body (nose, hood, windshield, roof, hatch) as y(z). */
export const TOP = new Pchip([
  [-2.14, 0.66], [-2.05, 0.85], [-1.97, 0.965], [-1.66, 1.37], [-1.6, 1.415], [-1.5, 1.437], [-1.3, 1.452],
  [-0.9, 1.466], [-0.45, 1.462], [-0.2, 1.43], [0.0, 1.345], [0.3, 1.195], [0.62, 1.025], [0.8, 0.958],
  [1.1, 0.918], [1.5, 0.866], [1.9, 0.806], [2.08, 0.748], [2.17, 0.67], [2.26, 0.5],
]);
/** Underside. */
export const BOT = new Pchip([[-2.25, 0.42], [-2.05, 0.34], [-1.85, 0.22], [-1.6, 0.175], [1.6, 0.175], [1.95, 0.215], [2.25, 0.31]]);
/** Belt line: where the glasshouse starts. */
export const BELT = new Pchip([[-2.3, 1.035], [-1.7, 1.03], [-1.0, 1.006], [0.0, 0.99], [0.8, 0.976], [2.3, 0.96]]);
/** Edge rounding between the top surfaces and the sides. */
const KTOP = new Pchip([[-2.2, 0.06], [-1.95, 0.07], [-1.68, 0.11], [0.52, 0.11], [0.82, 0.05], [1.92, 0.05], [2.14, 0.1]]);
/** Transverse crown of hood/roof (y drop = crown * x^2). */
const CROWN = new Pchip([[-2.2, 0.05], [-1.6, 0.065], [0.55, 0.065], [0.95, 0.085], [2.3, 0.11]]);

function smax(a: number, b: number, k: number) {
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.max(a, b) + h * h * k * 0.25;
}
function smoothstep(e0: number, e1: number, x: number) {
  const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
}
const softplus = (s: number, e: number) => 0.5 * (s + Math.sqrt(s * s + e * e));

/** Signed distance to a rounded box (half sizes bx,bz; corner radius r). */
function sdRoundBox(px: number, pz: number, bx: number, bz: number, r: number) {
  const qx = Math.abs(px) - bx + r, qz = Math.abs(pz) - bz + r;
  return Math.min(Math.max(qx, qz), 0) + Math.hypot(Math.max(qx, 0), Math.max(qz, 0)) - r;
}

/** How far the cross-section is pulled in at height y (sill tuck, side bow, shoulder, tumblehome, flares). */
function inset(y: number, z: number, belt: number) {
  let ins = 0.14 * (y - 0.62) * (y - 0.62);
  const t = Math.max(0, 0.4 - y); ins += 0.75 * t * t;
  const s = y - belt;
  ins += 0.048 * smoothstep(-0.012, 0.05, s) + 0.3 * softplus(s, 0.03);
  // Character line along the doors (a small step in, catches a highlight).
  ins += 0.007 * smoothstep(-0.1, -0.085, s);
  // Arch flares (hips, a bit stronger at the back).
  const rf = Math.hypot(y - ARCH_Y, z - WHEEL_Z), rr = Math.hypot(y - ARCH_Y, z + WHEEL_Z);
  const up = smoothstep(1.0, 0.78, y);
  ins -= 0.02 * smoothstep(0.7, 0.44, rf) * up + 0.026 * smoothstep(0.78, 0.44, rr) * up;
  return ins;
}

const ZC = (ZF + ZR) / 2, HL = (ZF - ZR) / 2;

/** Field value at a point; the per-z terms can be passed in precomputed. */
export function fieldAt(x: number, y: number, z: number): number {
  return fieldZ(x, y, z, TOP.at(z), BOT.at(z), BELT.at(z), KTOP.at(z), CROWN.at(z));
}

export function fieldZ(x: number, y: number, z: number, top: number, bot: number, belt: number, ktop: number, crown: number): number {
  const ax = Math.abs(x);
  const a = y - (top - crown * x * x);
  // Plan outline: nose bulges forward at the centre, tail a little; front/rear faces raked.
  const xn = x / W;
  let ze = z;
  if (z > 0) { const r = y - 0.42; ze += 0.09 * xn * xn + 0.35 * r * r; }
  else { const u = Math.max(0, y - 0.7), l = Math.max(0, 0.4 - y); ze -= 0.05 * xn * xn + 0.6 * u * u + 0.5 * l * l; }
  const rad = ze > ZC ? 0.44 : 0.3;
  const c = sdRoundBox(ax + inset(y, z, belt), ze - ZC, W, HL, rad);
  let f = smax(a, c, ktop);
  f = smax(f, bot - y, 0.05);
  // Wheel arches: cylinders across the car from the outside in to the wheel-well wall.
  for (const zw of [WHEEL_Z, -WHEEL_Z]) {
    const dA = Math.max(Math.hypot(y - ARCH_Y, z - zw) - ARCH_R, 0.58 - ax);
    f = smax(f, -dA, 0.014);
  }
  return f;
}

export function gradAt(x: number, y: number, z: number, out: number[]) {
  const e = 0.0015;
  out[0] = (fieldAt(x + e, y, z) - fieldAt(x - e, y, z)) / (2 * e);
  out[1] = (fieldAt(x, y + e, z) - fieldAt(x, y - e, z)) / (2 * e);
  out[2] = (fieldAt(x, y, z + e) - fieldAt(x, y, z - e)) / (2 * e);
}

/** Sample the field on a regular grid (symmetric in x). */
export function sampleGrid(h: number) {
  const x0 = -0.96, y0 = 0.12, z0 = -2.2;
  const nx = Math.ceil((2 * 0.96) / h) + 1, ny = Math.ceil((1.56 - y0) / h) + 1, nz = Math.ceil((2.32 - z0) / h) + 1;
  const hx = (2 * 0.96) / (nx - 1);
  const v = new Float32Array(nx * ny * nz);
  for (let k = 0; k < nz; k++) {
    const z = z0 + k * h;
    const top = TOP.at(z), bot = BOT.at(z), belt = BELT.at(z), kt = KTOP.at(z), cr = CROWN.at(z);
    for (let j = 0; j < ny; j++) {
      const y = y0 + j * h;
      for (let i = 0; i < nx; i++) {
        const mi = nx - 1 - i;
        const idx = i + nx * (j + ny * k);
        if (mi < i) { v[idx] = v[mi + nx * (j + ny * k)]; continue; }
        v[idx] = fieldZ(x0 + i * hx, y, z, top, bot, belt, kt, cr);
      }
    }
  }
  return { v, nx, ny, nz, origin: [x0, y0, z0] as [number, number, number], step: [hx, h, h] as [number, number, number] };
}

/** Surface along a ray from outside: returns the coordinate where the field crosses zero. */
export function surfaceX(y: number, z: number): number {
  let lo = 0, hi = 1.2; // inside at 0 (assumed), outside at hi
  for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (fieldAt(m, y, z) < 0) lo = m; else hi = m; }
  return (lo + hi) / 2;
}
export function surfaceZ(x: number, y: number, dir: 1 | -1): number {
  let lo = 0, hi = 2.6 * dir;
  for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (fieldAt(x, y, m) < 0) lo = m; else hi = m; }
  return (lo + hi) / 2;
}
export function surfaceY(x: number, z: number): number {
  let lo = 0.6, hi = 2;
  for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (fieldAt(x, m, z) < 0) lo = m; else hi = m; }
  return (lo + hi) / 2;
}

// ---- zones ------------------------------------------------------------------------------------------
type Poly = [number, number][];

/** Signed distance to a closed polygon (negative inside), Inigo Quilez. */
export function sdPoly(poly: Poly, px: number, py: number): number {
  let d = (px - poly[0][0]) ** 2 + (py - poly[0][1]) ** 2;
  let s = 1;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i, i++) {
    const ex = poly[j][0] - poly[i][0], ey = poly[j][1] - poly[i][1];
    const wx = px - poly[i][0], wy = py - poly[i][1];
    const t = Math.min(1, Math.max(0, (wx * ex + wy * ey) / (ex * ex + ey * ey)));
    const bx = wx - ex * t, by = wy - ey * t;
    d = Math.min(d, bx * bx + by * by);
    const c1 = py >= poly[i][1], c2 = py < poly[j][1], c3 = ex * wy > ey * wx;
    if ((c1 && c2 && c3) || (!c1 && !c2 && !c3)) s = -s;
  }
  return s * Math.sqrt(d);
}
/** Unsigned distance to an open polyline. */
export function dLine(line: Poly, px: number, py: number): number {
  let d = Infinity;
  for (let i = 0; i < line.length - 1; i++) {
    const ax = line[i][0], ay = line[i][1];
    const ex = line[i + 1][0] - ax, ey = line[i + 1][1] - ay;
    const wx = px - ax, wy = py - ay;
    const t = Math.min(1, Math.max(0, (wx * ex + wy * ey) / (ex * ex + ey * ey)));
    d = Math.min(d, Math.hypot(wx - ex * t, wy - ey * t));
  }
  return d;
}
/** Smooth closed outline through points (Catmull-Rom), as a dense polygon. */
function smoothPoly(pts: Poly, per = 8, closed = true): Poly {
  const out: Poly = [];
  const n = pts.length;
  const get = (i: number) => closed ? pts[(i + n) % n] : pts[Math.min(n - 1, Math.max(0, i))];
  const segs = closed ? n : n - 1;
  for (let i = 0; i < segs; i++) {
    const p0 = get(i - 1), p1 = get(i), p2 = get(i + 1), p3 = get(i + 2);
    for (let s = 0; s < per; s++) {
      const t = s / per, t2 = t * t, t3 = t2 * t;
      const f = (a: number, b: number, c: number, d: number) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
      out.push([f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])]);
    }
  }
  if (!closed) out.push(pts[n - 1]);
  return out;
}
function arc(cx: number, cy: number, r: number, a0: number, a1: number, n = 16): Poly {
  const out: Poly = [];
  for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * (i / n); out.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); }
  return out;
}

/** Side windows (daylight opening) in side view (z, y). */
export const DLO: Poly = smoothPoly([
  [0.56, 1.005], [0.2, 1.17], [-0.12, 1.335], [-0.3, 1.36], [-0.8, 1.372], [-1.25, 1.36], [-1.47, 1.335],
  [-1.6, 1.2], [-1.63, 1.07], [-1.5, 1.04], [-0.5, 1.022], [0.4, 1.006],
], 6);
export const B_Z = -0.43;

// Door / panel shut lines in side view (z, y).
const R_ARCH_LINE = ARCH_R + 0.07;
export const sideLines: Poly[] = [
  [[0.84, 0.25], [0.81, 0.62], [0.74, 0.9], [0.6, 0.99]], // front door, front edge (follows the arch then A-pillar base)
  [[B_Z, 0.25], [B_Z, 1.0]], // B-pillar shut
];
// Rear door's rear edge: down from the belt, then round the rear arch to the sill.
{
  const dz = -1.55 + WHEEL_Z;
  const yTop = ARCH_Y + Math.sqrt(R_ARCH_LINE ** 2 - dz * dz);
  const aStart = Math.atan2(yTop - ARCH_Y, dz);
  sideLines.push([[-1.55, 1.02], ...arc(-WHEEL_Z, ARCH_Y, R_ARCH_LINE, aStart, 0, 18), [-WHEEL_Z + R_ARCH_LINE, 0.25]]);
}
// Shut lines are stored as *signed* distances to region boundaries (so they interpolate cleanly
// across triangles); each open line is closed into a region far away from the body.
const sideRegions: Poly[] = [
  [...sideLines[0], [0.45, 2.5], [-3, 2.5], [-3, 0.0], [0.84, 0.0]],
  [...sideLines[2], [-WHEEL_Z + R_ARCH_LINE, 0.0], [-3, 0.0], [-3, 2.5], [-1.55, 2.5]],
];
// Fuel flap (right side only, x < 0): rounded square on the rear quarter.
export const FUEL: Poly = smoothPoly([[-1.68, 0.78], [-1.68, 0.92], [-1.84, 0.92], [-1.84, 0.78]], 6);

// Hood outline (top view x, z), mirrored by |x|.
export const HOOD: Poly = smoothPoly([[-0.3, 2.085], [0.0, 2.085], [0.55, 2.0], [0.72, 1.85], [0.745, 1.4], [0.72, 0.8], [0.7, 0.0], [-0.3, 0.0]], 6);
// Tailgate (back view |x|, y).
export const GATE: Poly = smoothPoly([[-0.3, 0.53], [0.56, 0.53], [0.63, 0.6], [0.63, 0.92], [0.64, 1.08], [0.6, 1.34], [0.5, 1.4], [-0.3, 1.41]], 4);

// Front (front view |x|, y).
export const HEADLIGHT: Poly = smoothPoly([[0.42, 0.612], [0.42, 0.705], [0.6, 0.745], [0.8, 0.79], [0.89, 0.75], [0.86, 0.69], [0.7, 0.655]], 4);
export const DRL: Poly = smoothPoly([[0.45, 0.62], [0.45, 0.633], [0.7, 0.668], [0.85, 0.705], [0.87, 0.695], [0.7, 0.655]], 4);
const UPPER_GRILLE: Poly = [[-0.3, 0.62], [0.42, 0.62], [0.42, 0.7], [-0.3, 0.705]];
const LOWER_GRILLE: Poly = smoothPoly([[-0.3, 0.28], [0.42, 0.28], [0.5, 0.33], [0.46, 0.43], [-0.3, 0.435]], 3);
const SIDE_INTAKE: Poly = smoothPoly([[0.68, 0.3], [0.74, 0.3], [0.8, 0.47], [0.75, 0.47]], 2);

// Rear (back view |x|, y).
export const TAIL: Poly = smoothPoly([[0.3, 0.925], [0.3, 1.0], [0.6, 1.02], [0.95, 1.045], [0.95, 0.9], [0.62, 0.9]], 4);
export const TAIL_LED: Poly = smoothPoly([[0.32, 0.985], [0.6, 1.003], [0.95, 1.028], [0.95, 1.016], [0.6, 0.99], [0.32, 0.972]], 3);
const REAR_GLASS: Poly = smoothPoly([[-0.3, 1.075], [0.56, 1.075], [0.54, 1.25], [0.46, 1.335], [-0.3, 1.345]], 4);
const REAR_BLACK: Poly = smoothPoly([[-0.3, 0.93], [0.4, 0.93], [0.62, 1.05], [0.58, 1.3], [0.48, 1.37], [-0.3, 1.38]], 4);
const DIFFUSER: Poly = [[-0.3, 0.2], [0.78, 0.2], [0.82, 0.36], [-0.3, 0.36]];

/** Zone distances for a surface point: [glass, gloss black, matte plastic, shut line | tail, head, led, chrome]. */
export function zonesAt(x: number, y: number, z: number, out: Float32Array, o: number) {
  const ax = Math.abs(x);
  const belt = BELT.at(z);
  const front = z - 1.72; // > 0 near the nose
  const rear = -1.8 - z; // > 0 near the tail

  // Glass
  const dlo = sdPoly(DLO, z, y);
  const sideGlass = Math.max(dlo, 0.52 - ax, 0.032 - Math.abs(z - B_Z));
  const wsHalf = 0.7 - 0.22 * Math.max(0, y - 1.0);
  const ws = Math.max(ax - wsHalf, z - 0.66, -0.16 - z, belt - 0.02 - y);
  const rg = Math.max(sdPoly(REAR_GLASS, ax, y), z + 1.5);
  const glass = Math.min(sideGlass, ws, rg);

  // Gloss black: window surround + B-pillar, rear panel around the hatch glass, upper grille.
  let black = Math.max(dlo - 0.02, 0.5 - ax);
  black = Math.min(black, Math.max(sdPoly(REAR_BLACK, ax, y), z + 1.55));
  black = Math.min(black, Math.max(sdPoly(UPPER_GRILLE, ax, y), -front));
  // Mirror-side "sail" panel at the front of the side window
  // Matte plastic: underbody, sills, wheel wells/lips, lower grille, side intakes, diffuser, cowl.
  let plastic = y - 0.215;
  plastic = Math.min(plastic, Math.max(y - 0.3, 0.6 - ax) );
  for (const zw of [WHEEL_Z, -WHEEL_Z]) plastic = Math.min(plastic, Math.hypot(y - ARCH_Y, z - zw) - ARCH_R - 0.012);
  plastic = Math.min(plastic, Math.max(sdPoly(LOWER_GRILLE, ax, y), -front));
  plastic = Math.min(plastic, Math.max(sdPoly(SIDE_INTAKE, ax, y), -front));
  plastic = Math.min(plastic, Math.max(sdPoly(DIFFUSER, ax, y), -rear - 0.1));
  plastic = Math.min(plastic, Math.max(Math.abs(z - 0.715) - 0.06, belt - 0.05 - y, ax - 0.74));

  // Shut lines (unsigned)
  // Shut lines: keep the signed distance of whichever boundary is nearest.
  let line = 1;
  const take = (d: number) => { if (Math.abs(d) < Math.abs(line)) line = d; };
  if (ax > 0.62) {
    for (const r of sideRegions) take(sdPoly(r, z, y));
    if (y < 1.0) take(z - B_Z);
    if (x < 0) take(sdPoly(FUEL, z, y));
  }
  if (y > 0.66 && z > 0.7) take(sdPoly(HOOD, ax, z));
  if (z < -1.55) take(sdPoly(GATE, ax, y));
  if (Math.abs(line) > 0.03) line = Math.abs(line);

  // Lights
  const tail = Math.max(sdPoly(TAIL, ax, y), z + 1.78 - 0.0 * y);
  const tailLed = Math.max(sdPoly(TAIL_LED, ax, y), z + 1.78);
  const barLed = Math.max(Math.abs(y - 0.978) - 0.006, ax - 0.31, z + 1.9); // light bar across the hatch
  const head = Math.max(sdPoly(HEADLIGHT, ax, y), -front);
  const drl = Math.max(sdPoly(DRL, ax, y), -front);
  const led = Math.min(Math.max(tailLed, -tail - 0.0), barLed, Math.max(drl, head));
  const chrome = Math.max(Math.abs(y - 0.7) - 0.004, ax - 0.415, -front - 0.15); // thin strip across the grille top

  out[o] = glass; out[o + 1] = black; out[o + 2] = plastic; out[o + 3] = line;
  out[o + 4] = Math.min(tail, barLed); out[o + 5] = head; out[o + 6] = led; out[o + 7] = chrome;
}
