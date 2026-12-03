// Procedural tree archetypes. Each archetype is two geometries at a canonical size:
//  bark   - tapered tubes (trunk, limbs, twigs), tiled bark texture, real normals
//  leaves - alpha cards from the foliage atlas. Normals are bent toward the crown's ellipsoid ("spherical"
//           normals) so a crown shades like a soft volume rather than a pile of planes; vertex colour
//           carries the interior/underside occlusion.
// Every vertex also carries aWind = (bend, flutter, phase) for the wind shader.
import * as THREE from 'three';
import { Cell, cellRect, fanUV, FAN_A, type BarkKind, type UVRect } from './textures';
import { rng, lerp, clamp, smooth } from './util';

type V3 = THREE.Vector3;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
type RGB = [number, number, number];

export interface Archetype {
  name: string;
  bark: THREE.BufferGeometry;
  leaves: THREE.BufferGeometry;
  barkKind: BarkKind;
  height: number; // canonical total height (m)
  radius: number; // canonical crown radius (m)
  extent: number; // max horizontal reach from the trunk base (m), for the impostor framing
}

class Geo {
  p: number[] = []; n: number[] = []; uv: number[] = []; c: number[] = []; w: number[] = []; i: number[] = [];
  get count() { return this.p.length / 3; }
  v(p: V3, n: V3, u: number, v: number, c: RGB, w: [number, number, number]): number {
    this.p.push(p.x, p.y, p.z); this.n.push(n.x, n.y, n.z); this.uv.push(u, v); this.c.push(c[0], c[1], c[2]); this.w.push(w[0], w[1], w[2]);
    return this.count - 1;
  }
  t(a: number, b: number, c: number) { this.i.push(a, b, c); }
  geometry(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    g.setAttribute('aWind', new THREE.Float32BufferAttribute(this.w, 3));
    g.setIndex(this.count > 65535 ? new THREE.Uint32BufferAttribute(this.i, 1) : new THREE.Uint16BufferAttribute(this.i, 1));
    g.computeBoundingSphere(); g.computeBoundingBox();
    return g;
  }
}

type WindFn = (p: V3) => [number, number, number];
type AoFn = (p: V3) => number;

interface TubeOpts { radial: number; tileU: number; tileV: number; wind: WindFn; ao: AoFn; v0?: number }

/** Tapered tube along a polyline (parallel-transport frames). Returns the v reached at the end. */
function tube(G: Geo, pts: V3[], radii: number[], o: TubeOpts): number {
  const n = pts.length;
  const T: V3[] = [];
  for (let i = 0; i < n; i++) T.push(pts[Math.min(n - 1, i + 1)].clone().sub(pts[Math.max(0, i - 1)]).normalize());
  let N = Math.abs(T[0].y) < 0.9 ? V(0, 1, 0).cross(T[0]).normalize() : V(1, 0, 0).cross(T[0]).normalize();
  const uRep = Math.max(1, Math.round((Math.PI * 2 * radii[0]) / o.tileU));
  let vAcc = o.v0 ?? 0;
  const rows: number[] = [];
  for (let i = 0; i < n; i++) {
    if (i > 0) {
      N = N.clone().sub(T[i].clone().multiplyScalar(N.dot(T[i]))).normalize();
      vAcc += pts[i].distanceTo(pts[i - 1]) / o.tileV;
    }
    const B = T[i].clone().cross(N).normalize();
    rows.push(G.count);
    for (let j = 0; j <= o.radial; j++) {
      const a = (j / o.radial) * Math.PI * 2;
      const nn = N.clone().multiplyScalar(Math.cos(a)).add(B.clone().multiplyScalar(Math.sin(a)));
      const p = pts[i].clone().add(nn.clone().multiplyScalar(radii[i]));
      const ao = o.ao(p);
      G.v(p, nn, (j / o.radial) * uRep, vAcc, [ao, ao, ao], o.wind(p));
    }
  }
  for (let i = 0; i < n - 1; i++) for (let j = 0; j < o.radial; j++) {
    const a = rows[i] + j, b = rows[i] + j + 1, c = rows[i + 1] + j, d = rows[i + 1] + j + 1;
    G.t(a, b, c); G.t(b, d, c);
  }
  return vAcc;
}

/** Polyline from a to b, bowed by `bow` (vector) at the middle, with jitter. */
function path(a: V3, b: V3, segs: number, bow: V3, R: () => number, jit: number): V3[] {
  const out: V3[] = [];
  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const p = a.clone().lerp(b, t).add(bow.clone().multiplyScalar(Math.sin(Math.PI * t)));
    if (i > 0 && i < segs) p.add(V((R() - 0.5) * jit, (R() - 0.5) * jit, (R() - 0.5) * jit));
    out.push(p);
  }
  return out;
}

function randUnit(R: () => number): V3 {
  const z = R() * 2 - 1, a = R() * Math.PI * 2, r = Math.sqrt(1 - z * z);
  return V(Math.cos(a) * r, z, Math.sin(a) * r);
}

interface Crown { C: V3; r: V3 } // ellipsoid centre + radii

/** Gradient-normal of the crown ellipsoid at p. */
function ellN(cr: Crown, p: V3): V3 {
  return V((p.x - cr.C.x) / (cr.r.x * cr.r.x), (p.y - cr.C.y) / (cr.r.y * cr.r.y), (p.z - cr.C.z) / (cr.r.z * cr.r.z)).normalize();
}
/** 0 at the crown centre, 1 on its shell. */
function ellD(cr: Crown, p: V3): number {
  return Math.hypot((p.x - cr.C.x) / cr.r.x, (p.y - cr.C.y) / cr.r.y, (p.z - cr.C.z) / cr.r.z);
}

/** Interior + underside occlusion of a crown. */
function crownAO(cr: Crown, p: V3, floor = 0.38): number {
  const d = ellD(cr, p);
  const yb = (p.y - (cr.C.y - cr.r.y)) / (2 * cr.r.y);
  return lerp(floor, 1, smooth(0.1, 1.0, d)) * lerp(0.62, 1, smooth(0, 0.75, yb));
}

interface CardOpts { sph: number; tint: RGB; wind: WindFn; phase: number; aoFloor?: number; lump?: Crown }

/** One alpha card. Its base sits at `c`, it grows along `up` in the plane perpendicular to `n`. */
function card(G: Geo, c: V3, n: V3, up: V3, w: number, h: number, rect: UVRect, cr: Crown, o: CardOpts) {
  const u = up.clone().sub(n.clone().multiplyScalar(up.dot(n))).normalize();
  const r = u.clone().cross(n).normalize();
  const base = c.clone().sub(u.clone().multiplyScalar(h * 0.12));
  const corners: [number, number, number, number][] = [[-0.5, 0, rect.u0, rect.v0], [0.5, 0, rect.u1, rect.v0], [0.5, 1, rect.u1, rect.v1], [-0.5, 1, rect.u0, rect.v1]];
  const idx: number[] = [];
  for (const [sx, sy, uu, vv] of corners) {
    const p = base.clone().add(r.clone().multiplyScalar(sx * w)).add(u.clone().multiplyScalar(sy * h));
    let sn = ellN(cr, p);
    if (o.lump) sn = sn.multiplyScalar(0.55).add(ellN(o.lump, p).multiplyScalar(0.45)).normalize();
    const cn = n.dot(sn) < 0 ? n.clone().negate() : n.clone();
    const nn = sn.multiplyScalar(o.sph).add(cn.multiplyScalar(1 - o.sph)).normalize();
    let ao = crownAO(cr, p, o.aoFloor ?? 0.38);
    if (o.lump) ao *= lerp(0.7, 1, smooth(0.2, 1, ellD(o.lump, p)));
    const wd = o.wind(p);
    idx.push(G.v(p, nn, uu, vv, [o.tint[0] * ao, o.tint[1] * ao, o.tint[2] * ao], [wd[0], wd[1], o.phase]));
  }
  G.t(idx[0], idx[1], idx[2]); G.t(idx[0], idx[2], idx[3]);
}

function pick(cells: [number, number][], R: () => number): number {
  let s = 0; for (const [, w] of cells) s += w;
  let x = R() * s;
  for (const [c, w] of cells) { x -= w; if (x <= 0) return c; }
  return cells[0][0];
}

const jitterTint = (base: RGB, R: () => number, amt: number): RGB => {
  const k = 1 + (R() - 0.5) * amt;
  return [base[0] * k * (1 + (R() - 0.5) * amt * 0.5), base[1] * k, base[2] * k * (1 + (R() - 0.5) * amt * 0.5)];
};

// ---------------------------------------------------------------- broadleaf

interface BroadParams {
  name: string; seed: number; H: number; trunkFrac: number; crownR: number; crownHR: number; trunkR: number;
  limbs: number; subPer: number; cards: number; cardSize: number; cells: [number, number][]; stems?: number;
  gnarl?: number; tint?: RGB; amp?: number; spread?: number;
}

export function broadleaf(P: BroadParams): Archetype {
  const R = rng(P.seed);
  const bark = new Geo(), leaves = new Geo();
  const H = P.H;
  const cr: Crown = { C: V((R() - 0.5) * 0.3, H - P.crownHR, (R() - 0.5) * 0.3), r: V(P.crownR, P.crownHR, P.crownR * lerp(0.88, 1.0, R())) };
  const amp = P.amp ?? 0.09;
  const wind: WindFn = (p) => [amp * Math.pow(clamp(p.y / H, 0, 1), 1.8) * H * 0.1 + amp * 0.5 * Math.hypot(p.x, p.z) / P.crownR, 0, 0];
  const barkAO: AoFn = (p) => (p.y < 0.6 ? lerp(0.55, 1, p.y / 0.6) : 1) * (p.y > cr.C.y - cr.r.y ? lerp(0.55, 0.85, smooth(0.2, 1, ellD(cr, p))) : 1);
  const topY = P.trunkFrac * H;
  const stems = P.stems ?? 1;
  const gnarl = P.gnarl ?? 0.12;
  const tips: V3[] = [];
  const trunkTops: V3[][] = [];
  for (let s = 0; s < stems; s++) {
    const a = (s / stems) * Math.PI * 2 + R();
    const off = stems > 1 ? 0.18 : 0;
    const base = V(Math.cos(a) * off, -0.15, Math.sin(a) * off);
    const top = V(cr.C.x + Math.cos(a) * off * 3 + (R() - 0.5) * 0.4, topY * lerp(0.9, 1.05, R()), cr.C.z + Math.sin(a) * off * 3 + (R() - 0.5) * 0.4);
    const pts = path(base, top, 6, V((R() - 0.5) * 0.5, 0, (R() - 0.5) * 0.5), R, gnarl);
    const rTop = P.trunkR * (stems > 1 ? 0.72 : 1);
    const radii = pts.map((_, i) => { const t = i / (pts.length - 1); return rTop * lerp(1.25, 0.7, t) * (i === 0 ? 1.12 : 1); });
    tube(bark, pts, radii, { radial: 9, tileU: 0.9, tileV: 1.8, wind, ao: barkAO });
    trunkTops.push(pts);
  }
  // Limbs from the top of the trunk(s) out toward the crown shell, with sub-branches.
  for (let k = 0; k < P.limbs; k++) {
    const stem = trunkTops[k % stems];
    const si = Math.floor(lerp(stem.length * 0.65, stem.length - 1, R()));
    const start = stem[Math.min(stem.length - 1, si)].clone();
    const az = (k / P.limbs) * Math.PI * 2 + (R() - 0.5) * 0.8;
    const el = lerp(-0.1, 0.55, R()) * (P.spread ?? 1);
    const target = cr.C.clone().add(V(Math.cos(az) * cr.r.x * 0.5, el * cr.r.y * 0.7, Math.sin(az) * cr.r.z * 0.5));
    const bow = V(0, (target.distanceTo(start)) * 0.15, 0);
    const lp = path(start, target, 4, bow, R, gnarl * 0.8);
    const r0 = P.trunkR * lerp(0.5, 0.62, R());
    tube(bark, lp, lp.map((_, i) => r0 * lerp(1, 0.32, i / (lp.length - 1))), { radial: 6, tileU: 0.6, tileV: 1.4, wind, ao: barkAO });
    tips.push(target);
    for (let s = 0; s < P.subPer; s++) {
      const t = lerp(0.4, 0.85, R());
      const i0 = Math.floor(t * (lp.length - 1));
      const sp = lp[i0].clone().lerp(lp[i0 + 1], t * (lp.length - 1) - i0);
      const dir = target.clone().sub(cr.C).normalize().add(randUnit(R).multiplyScalar(0.8)).normalize();
      if (dir.y < -0.3) dir.y = -dir.y * 0.5;
      const st = cr.C.clone().add(V(dir.x * cr.r.x, dir.y * cr.r.y, dir.z * cr.r.z).multiplyScalar(lerp(0.55, 0.75, R())));
      const sb = path(sp, st, 3, V(0, sp.distanceTo(st) * 0.12, 0), R, gnarl * 0.5);
      tube(bark, sb, sb.map((_, i) => r0 * 0.45 * lerp(1, 0.25, i / (sb.length - 1))), { radial: 4, tileU: 0.5, tileV: 1.2, wind, ao: barkAO });
      tips.push(st);
    }
  }
  // Leaf clumps: at the branch tips and spread over the shell (more on top and outside).
  const perClump = 5;
  const clumps: V3[] = tips.slice();
  let guard = 0;
  while (clumps.length * perClump < P.cards && guard++ < 1000) {
    const d = randUnit(R);
    if (d.y < -0.35 && R() < 0.6) continue;
    const r = lerp(0.62, 1.0, Math.sqrt(R()));
    clumps.push(cr.C.clone().add(V(d.x * cr.r.x, d.y * cr.r.y, d.z * cr.r.z).multiplyScalar(r)));
  }
  const tint = P.tint ?? [1, 1, 1];
  for (const cc of clumps) {
    const o = ellN(cr, cc);
    const clumpTint = jitterTint(tint, R, 0.16);
    const phase = R();
    for (let j = 0; j < perClump; j++) {
      const c = cc.clone().add(randUnit(R).multiplyScalar(P.cardSize * 0.4));
      const n = o.clone().multiplyScalar(0.55).add(randUnit(R)).normalize();
      const up = o.clone().add(V(0, 0.7, 0)).add(randUnit(R).multiplyScalar(0.5));
      const s = P.cardSize * lerp(0.8, 1.2, R());
      card(leaves, c, n, up, s, s, cellRect(pick(P.cells, R)), cr, { sph: 0.78, tint: clumpTint, wind: (p) => [wind(p)[0], 1, 0], phase: phase + j * 0.07 });
    }
  }
  const ext = Math.max(cr.r.x, cr.r.z) + Math.hypot(cr.C.x, cr.C.z) + P.cardSize * 0.4;
  return { name: P.name, bark: bark.geometry(), leaves: leaves.geometry(), barkKind: 'broad', height: H + P.cardSize * 0.3, radius: P.crownR, extent: ext };
}

// ---------------------------------------------------------------- pines

interface StoneParams { name: string; seed: number; H: number; R: number; T: number; trunkR: number; limbs: number; lumps: number; cards: number; cardSize: number }

/** Stone pine (pinheiro-manso): tall bare leaning trunk, limbs fanning up into a flat umbrella of lumpy tufts. */
export function stonePine(P: StoneParams): Archetype {
  const R = rng(P.seed);
  const bark = new Geo(), leaves = new Geo();
  const H = P.H;
  const lean = R() * Math.PI * 2, leanA = lerp(0.04, 0.16, R());
  const topY = H - P.T - lerp(0.3, 0.9, R());
  const top = V(Math.cos(lean) * Math.tan(leanA) * topY, topY, Math.sin(lean) * Math.tan(leanA) * topY);
  const crown: Crown = { C: V(top.x * 1.1, H - P.T * 0.5, top.z * 1.1), r: V(P.R, P.T * 0.55, P.R * lerp(0.85, 1, R())) };
  const wind: WindFn = (p) => [0.1 * Math.pow(clamp(p.y / H, 0, 1), 2.2) * H * 0.1 + 0.03 * Math.hypot(p.x - top.x, p.z - top.z), 0, 0];
  const barkAO: AoFn = (p) => (p.y < 0.6 ? lerp(0.55, 1, p.y / 0.6) : 1) * (p.y > topY ? lerp(0.55, 0.9, smooth(0.3, 1, ellD(crown, p))) : 1);
  const trunk = path(V(0, -0.2, 0), top, 7, V((R() - 0.5) * 0.8, 0, (R() - 0.5) * 0.8), R, 0.1);
  tube(bark, trunk, trunk.map((_, i) => P.trunkR * lerp(1.15, 0.72, i / (trunk.length - 1)) * (i === 0 ? 1.15 : 1)), { radial: 10, tileU: 1.0, tileV: 1.6, wind, ao: barkAO });
  // Limbs: fork at the top, rising at 35-55° to the underside of the umbrella.
  const tips: V3[] = [];
  for (let k = 0; k < P.limbs; k++) {
    const az = (k / P.limbs) * Math.PI * 2 + (R() - 0.5) * 0.9;
    const start = trunk[trunk.length - 1 - (k % 2)].clone();
    const rr = P.R * lerp(0.4, 0.6, R());
    const end = V(crown.C.x + Math.cos(az) * rr, H - P.T * lerp(0.75, 0.95, R()), crown.C.z + Math.sin(az) * rr);
    const lp = path(start, end, 4, V(0, -0.15 * start.distanceTo(end), 0), R, 0.15);
    const r0 = P.trunkR * lerp(0.5, 0.62, R());
    tube(bark, lp, lp.map((_, i) => r0 * lerp(1, 0.45, i / (lp.length - 1))), { radial: 6, tileU: 0.8, tileV: 1.4, wind, ao: barkAO });
    for (let s = 0; s < 3; s++) {
      const a2 = az + (s - 1) * lerp(0.4, 0.7, R());
      const r2 = P.R * lerp(0.7, 0.88, R());
      const e2 = V(crown.C.x + Math.cos(a2) * r2, H - P.T * lerp(0.55, 0.75, R()), crown.C.z + Math.sin(a2) * r2);
      const sb = path(end, e2, 2, V(0, 0.1 * end.distanceTo(e2), 0), R, 0.12);
      tube(bark, sb, sb.map((_, i) => r0 * 0.42 * lerp(1, 0.3, i / (sb.length - 1))), { radial: 4, tileU: 0.5, tileV: 1.2, wind, ao: barkAO });
      tips.push(e2);
    }
  }
  // Lumps of foliage over the umbrella: one central, the rest in a ring or two.
  const lumps: Crown[] = [];
  for (let i = 0; i < P.lumps; i++) {
    const a = (i / P.lumps) * Math.PI * 2 * 1.618 * 3 + R() * 0.5;
    const d = i === 0 ? 0 : P.R * lerp(0.35, 0.72, Math.sqrt(R()));
    const lr = P.R * lerp(0.36, 0.48, R());
    const c = V(crown.C.x + Math.cos(a) * d, crown.C.y + (1 - d / P.R) * P.T * 0.18 + (R() - 0.5) * P.T * 0.15, crown.C.z + Math.sin(a) * d);
    lumps.push({ C: c, r: V(lr, P.T * lerp(0.38, 0.5, R()), lr * lerp(0.85, 1.1, R())) });
  }
  const per = Math.ceil(P.cards / lumps.length);
  for (const L of lumps) {
    const phase = R();
    const tint = jitterTint([1, 1, 1], R, 0.14);
    for (let j = 0; j < per; j++) {
      let d = randUnit(R);
      if (d.y < -0.2) d.y = R() < 0.3 ? lerp(-0.6, -0.2, R()) : -d.y; // mostly top & sides, a few underneath
      const c = L.C.clone().add(V(d.x * L.r.x, d.y * L.r.y, d.z * L.r.z).multiplyScalar(lerp(0.55, 0.95, R())));
      const n = d.clone().multiplyScalar(0.6).add(V(0, 0.5, 0)).add(randUnit(R).multiplyScalar(0.6)).normalize();
      const up = d.clone().add(randUnit(R).multiplyScalar(0.6));
      const s = P.cardSize * lerp(0.8, 1.2, R());
      const cell = R() < 0.32 ? Cell.StonePineDark : Cell.StonePine;
      card(leaves, c, n, up, s, s, cellRect(cell), crown, { sph: 0.72, tint, wind: (p) => [wind(p)[0], 0.55, 0], phase, lump: L, aoFloor: 0.34 });
    }
  }
  const ext = P.R + Math.hypot(crown.C.x, crown.C.z) + P.cardSize * 0.4;
  return { name: P.name, bark: bark.geometry(), leaves: leaves.geometry(), barkKind: 'pine', height: H + P.cardSize * 0.3, radius: P.R, extent: ext };
}

interface MaritimeParams { name: string; seed: number; H: number; R: number; trunkR: number; whorls: number; cardSize: number }

/** Maritime pine: straight tall trunk, tiers of short branches making an irregular, open oval crown. */
export function maritimePine(P: MaritimeParams): Archetype {
  const R = rng(P.seed);
  const bark = new Geo(), leaves = new Geo();
  const H = P.H;
  const lean = R() * Math.PI * 2, leanA = lerp(0.02, 0.07, R());
  const top = V(Math.cos(lean) * leanA * H, H * 0.94, Math.sin(lean) * leanA * H);
  const crown: Crown = { C: V(top.x * 0.8, H * 0.74, top.z * 0.8), r: V(P.R, H * 0.27, P.R) };
  const wind: WindFn = (p) => [0.1 * Math.pow(clamp(p.y / H, 0, 1), 2) * H * 0.1 + 0.03 * Math.hypot(p.x, p.z), 0, 0];
  const barkAO: AoFn = (p) => (p.y < 0.6 ? lerp(0.55, 1, p.y / 0.6) : 1) * (p.y > crown.C.y - crown.r.y ? lerp(0.6, 0.95, smooth(0.2, 1, ellD(crown, p))) : 1);
  const trunk = path(V(0, -0.2, 0), top, 9, V((R() - 0.5) * 0.4, 0, (R() - 0.5) * 0.4), R, 0.08);
  tube(bark, trunk, trunk.map((_, i) => P.trunkR * lerp(1.1, 0.25, i / (trunk.length - 1)) * (i === 0 ? 1.15 : 1)), { radial: 9, tileU: 1.0, tileV: 1.6, wind, ao: barkAO });
  const at = (y: number) => { const t = clamp((y + 0.2) / (top.y + 0.2), 0, 1) * (trunk.length - 1); const i = Math.min(trunk.length - 2, Math.floor(t)); return trunk[i].clone().lerp(trunk[i + 1], t - i); };
  const clumps: { p: V3; o: V3 }[] = [];
  for (let w = 0; w < P.whorls; w++) {
    const f = w / (P.whorls - 1);
    const y = lerp(H * 0.5, H * 0.9, f);
    const nb = 2 + Math.floor(R() * 3);
    for (let b = 0; b < nb; b++) {
      const az = (b / nb) * Math.PI * 2 + R() * 2;
      const len = P.R * lerp(0.55, 1.0, R()) * (1 - f * 0.55);
      const s = at(y);
      const el = lerp(-0.25, 0.35, R()) + f * 0.3;
      const e = s.clone().add(V(Math.cos(az) * len, Math.sin(el) * len * 0.8, Math.sin(az) * len));
      const bp = path(s, e, 3, V(0, len * 0.12, 0), R, 0.1);
      tube(bark, bp, bp.map((_, i) => P.trunkR * 0.32 * (1 - f * 0.4) * lerp(1, 0.25, i / (bp.length - 1))), { radial: 4, tileU: 0.5, tileV: 1.2, wind, ao: barkAO });
      for (let k = 0; k < 3; k++) {
        const t = lerp(0.45, 1, k / 2);
        clumps.push({ p: s.clone().lerp(e, t).add(randUnit(R).multiplyScalar(0.3)), o: V(Math.cos(az), 0.35, Math.sin(az)).normalize() });
      }
    }
  }
  clumps.push({ p: top.clone().add(V(0, 0.2, 0)), o: V(0, 1, 0) }, { p: top.clone().add(V(0, -0.5, 0)), o: V(0, 1, 0) });
  for (const cl of clumps) {
    const phase = R();
    const tint = jitterTint([1, 1, 1], R, 0.14);
    for (let j = 0; j < 3; j++) {
      const c = cl.p.clone().add(randUnit(R).multiplyScalar(P.cardSize * 0.25));
      const n = cl.o.clone().multiplyScalar(0.4).add(randUnit(R)).normalize();
      const up = cl.o.clone().add(V(0, 0.5, 0)).add(randUnit(R).multiplyScalar(0.5));
      const s = P.cardSize * lerp(0.8, 1.2, R());
      card(leaves, c, n, up, s, s, cellRect(Cell.MaritimePine), crown, { sph: 0.6, tint, wind: (p) => [wind(p)[0], 0.6, 0], phase, aoFloor: 0.45 });
    }
  }
  const ext = P.R + Math.hypot(top.x, top.z) + P.cardSize * 0.4;
  return { name: P.name, bark: bark.geometry(), leaves: leaves.geometry(), barkKind: 'pine', height: H + P.cardSize * 0.4, radius: P.R, extent: ext };
}

// ---------------------------------------------------------------- palms

interface PhoenixParams { name: string; seed: number; H: number; trunkR: number; fronds: number; frondLen: number }

/** Canary date palm: thick diamond-scarred trunk, a big crown of arching pinnate fronds. */
export function phoenixPalm(P: PhoenixParams): Archetype {
  const R = rng(P.seed);
  const bark = new Geo(), leaves = new Geo();
  const H = P.H;
  const bendA = R() * Math.PI * 2, bendM = lerp(0.1, 0.45, R());
  const tp = (t: number) => V(Math.cos(bendA) * bendM * Math.sin(t * Math.PI * 0.7), t * H, Math.sin(bendA) * bendM * Math.sin(t * Math.PI * 0.7));
  const top = tp(1);
  const amp = 0.07;
  const wind: WindFn = (p) => [amp * Math.pow(clamp(p.y / H, 0, 1.3), 2) * H * 0.1, 0, 0];
  const trunk: V3[] = [];
  const radii: number[] = [];
  for (let i = 0; i <= 10; i++) {
    const t = i / 10;
    trunk.push(tp(t).add(V(0, i === 0 ? -0.2 : 0, 0)));
    radii.push(P.trunkR * (1 + 0.35 * Math.pow(1 - t, 6)) * (1 + 0.05 * Math.sin(t * 9)));
  }
  // The "pineapple": leaf bases bulging under the crown.
  const knob = [0.25, 0.6, 0.95, 1.25].map((d) => top.clone().add(V(0, d, 0)));
  const knobR = [P.trunkR * 1.15, P.trunkR * 1.3, P.trunkR * 1.05, P.trunkR * 0.55];
  const crownC = top.clone().add(V(0, 1.1, 0));
  const vEnd = tube(bark, trunk, radii, { radial: 12, tileU: 1.0, tileV: 1.0, wind, ao: (p) => (p.y < 0.5 ? lerp(0.6, 1, p.y / 0.5) : 1) * (p.y > H - 0.6 ? 0.75 : 1) });
  tube(bark, [trunk[10], ...knob], [radii[10], ...knobR], { radial: 12, tileU: 1.0, tileV: 0.7, wind, ao: (p) => lerp(0.55, 0.8, clamp((p.y - H) / 1.2, 0, 1)), v0: vEnd });
  const rect = cellRect(Cell.Frond, 2);
  const cr: Crown = { C: crownC, r: V(P.frondLen * 0.85, P.frondLen * 0.5, P.frondLen * 0.85) };
  const golden = 2.39996;
  for (let f = 0; f < P.fronds; f++) {
    const tier = f / P.fronds; // 0 = newest (top) .. 1 = oldest (bottom)
    const az = f * golden + (R() - 0.5) * 0.2;
    const el = lerp(1.15, -0.35, Math.pow(tier, 0.85)) + (R() - 0.5) * 0.18;
    const L = P.frondLen * lerp(0.75, 1.05, R()) * (tier < 0.15 ? 0.8 : 1);
    const droop = lerp(0.18, 0.55, tier) + R() * 0.1;
    const dir = V(Math.cos(el) * Math.cos(az), Math.sin(el), Math.cos(el) * Math.sin(az));
    const base = crownC.clone().add(V(Math.cos(az) * P.trunkR * 0.6, -0.3 - tier * 0.6, Math.sin(az) * P.trunkR * 0.6));
    const hw = lerp(0.62, 0.78, R()) * (P.frondLen / 4.5);
    const dead = tier > 0.86 && R() < 0.55;
    const tint: RGB = dead ? [1.25, 1.0, 0.45] : jitterTint([1, 1, 1], R, 0.12);
    const phase = R();
    const segs = 9;
    const rows: number[][] = [];
    for (let s = 0; s <= segs; s++) {
      const t = s / segs;
      const c = base.clone().add(dir.clone().multiplyScalar(L * t)).add(V(0, -droop * L * t * t, 0));
      const tan = dir.clone().multiplyScalar(L).add(V(0, -2 * droop * L * t, 0)).normalize();
      const side = tan.clone().cross(V(0, 1, 0));
      if (side.lengthSq() < 1e-4) side.set(1, 0, 0);
      side.normalize();
      const fup = side.clone().cross(tan).normalize();
      const w = hw * (s === 0 ? 0.3 : 1);
      const fold = 0.42 - t * 0.25; // V-shaped frond, flattening toward the tip
      const lft = c.clone().add(side.clone().multiplyScalar(-w)).add(fup.clone().multiplyScalar(w * fold));
      const rgt = c.clone().add(side.clone().multiplyScalar(w)).add(fup.clone().multiplyScalar(w * fold));
      const nl = rgt.clone().sub(c).cross(tan).normalize().negate();
      const nL = c.clone().sub(lft).cross(tan).normalize().negate();
      const soft = (n: V3, p: V3) => n.multiplyScalar(n.y < 0 ? -1 : 1).multiplyScalar(0.6).add(ellN(cr, p).multiplyScalar(0.4)).normalize();
      const ao = lerp(0.55, 1, smooth(0, 0.35, t)) * lerp(1, 0.75, tier);
      const col: RGB = [tint[0] * ao, tint[1] * ao, tint[2] * ao];
      const u = lerp(rect.u0, rect.u1, t);
      const wb = (p: V3) => wind(p)[0];
      const fl = Math.pow(t, 1.3) * 1.3;
      rows.push([
        leaves.v(lft, soft(nL, lft), u, rect.v1, col, [wb(lft), fl, phase]),
        leaves.v(c, soft(fup.clone(), c), u, (rect.v0 + rect.v1) / 2, col, [wb(c), fl, phase]),
        leaves.v(rgt, soft(nl, rgt), u, rect.v0, col, [wb(rgt), fl, phase]),
      ]);
    }
    for (let s = 0; s < segs; s++) for (let k = 0; k < 2; k++) {
      const a = rows[s][k], b = rows[s][k + 1], c = rows[s + 1][k], d = rows[s + 1][k + 1];
      leaves.t(a, c, b); leaves.t(b, c, d);
    }
  }
  return { name: P.name, bark: bark.geometry(), leaves: leaves.geometry(), barkKind: 'phoenix', height: H + 1.1 + P.frondLen * 0.9, radius: P.frondLen * 0.95, extent: P.frondLen * 1.05 + bendM };
}

interface WashiParams { name: string; seed: number; H: number; trunkR: number; leaves: number; fanR: number }

/** Mexican fan palm: very tall slim ringed trunk, a small head of fan leaves over a short dead skirt. */
export function washingtonia(P: WashiParams): Archetype {
  const R = rng(P.seed);
  const bark = new Geo(), leaves = new Geo();
  const H = P.H;
  const bendA = R() * Math.PI * 2, bendM = lerp(0.2, 0.7, R());
  const tp = (t: number) => V(Math.cos(bendA) * bendM * t * t, t * H, Math.sin(bendA) * bendM * t * t);
  const top = tp(1);
  const wind: WindFn = (p) => [0.07 * Math.pow(clamp(p.y / H, 0, 1.3), 2) * H * 0.1, 0, 0];
  const trunk: V3[] = [], radii: number[] = [];
  for (let i = 0; i <= 12; i++) {
    const t = i / 12;
    trunk.push(tp(t).add(V(0, i === 0 ? -0.2 : 0, 0)));
    radii.push(P.trunkR * (0.78 + 0.22 * (1 - t) + 0.55 * Math.pow(1 - t, 10)));
  }
  tube(bark, trunk, radii, { radial: 10, tileU: 0.8, tileV: 1.2, wind, ao: (p) => (p.y < 0.5 ? lerp(0.6, 1, p.y / 0.5) : 1) * (p.y > H - 1.8 ? 0.7 : 1) });
  // Top boot: a short fibrous cylinder holding the leaves.
  const bootPts = [0, 0.4, 0.8, 1.0].map((d) => top.clone().add(V(0, d, 0)));
  tube(bark, bootPts, [P.trunkR * 0.8, P.trunkR * 1.05, P.trunkR * 0.95, P.trunkR * 0.5], { radial: 10, tileU: 0.8, tileV: 0.6, wind, ao: () => 0.55 });
  const crownC = top.clone().add(V(0, 0.9, 0));
  const cr: Crown = { C: crownC, r: V(P.fanR * 2.2, P.fanR * 1.6, P.fanR * 2.2) };
  // Dead skirt hanging just under the head.
  const sk = cellRect(Cell.Skirt);
  const nS = 9;
  for (let k = 0; k < nS; k++) {
    const a = (k / nS) * Math.PI * 2 + R() * 0.3;
    const out = V(Math.cos(a), 0, Math.sin(a));
    const c = top.clone().add(out.clone().multiplyScalar(P.trunkR * 1.02)).add(V(0, 0.75, 0));
    const len = lerp(0.7, 1.0, R());
    const n = out.clone();
    card(leaves, c.clone().add(V(0, -len, 0)), n, V(0, 1, 0), P.trunkR * 2.2, len, sk, cr, { sph: 0.5, tint: [1, 1, 1], wind: (p) => [wind(p)[0], 0.15, 0], phase: R(), aoFloor: 0.55 });
  }
  // Fan leaves on long petioles.
  const pet = cellRect(Cell.Rachis);
  const golden = 2.39996;
  for (let f = 0; f < P.leaves; f++) {
    const tier = f / P.leaves;
    const az = f * golden + (R() - 0.5) * 0.25;
    const el = lerp(1.2, -0.45, Math.pow(tier, 0.9)) + (R() - 0.5) * 0.2;
    const pl = lerp(1.1, 1.6, R()) * (P.fanR / 0.95);
    const dir = V(Math.cos(el) * Math.cos(az), Math.sin(el), Math.cos(el) * Math.sin(az));
    const p0 = crownC.clone().add(V(Math.cos(az) * 0.15, -0.1, Math.sin(az) * 0.15));
    const p1 = p0.clone().add(dir.clone().multiplyScalar(pl)).add(V(0, -0.12 * pl, 0));
    const phase = R();
    const fl = 0.7;
    // petiole as a thin cross of two strips
    const side = dir.clone().cross(V(0, 1, 0)).normalize();
    if (!isFinite(side.x)) side.set(1, 0, 0);
    const pw = 0.035;
    for (const sd of [side, side.clone().cross(dir).normalize()]) {
      const a = leaves.v(p0.clone().addScaledVector(sd, -pw), V(0, 1, 0), pet.u0, pet.v0, [0.7, 0.7, 0.7], [wind(p0)[0], 0.1, phase]);
      const b = leaves.v(p0.clone().addScaledVector(sd, pw), V(0, 1, 0), pet.u1, pet.v0, [0.7, 0.7, 0.7], [wind(p0)[0], 0.1, phase]);
      const c = leaves.v(p1.clone().addScaledVector(sd, -pw), V(0, 1, 0), pet.u0, pet.v1, [0.85, 0.85, 0.85], [wind(p1)[0], fl * 0.5, phase]);
      const d = leaves.v(p1.clone().addScaledVector(sd, pw), V(0, 1, 0), pet.u1, pet.v1, [0.85, 0.85, 0.85], [wind(p1)[0], fl * 0.5, phase]);
      leaves.t(a, c, b); leaves.t(b, c, d);
    }
    // blade: polar grid with pleats and drooping tips
    const F = V(dir.x, Math.max(dir.y, -0.2) * 0.6 + 0.15, dir.z).normalize();
    const S = F.clone().cross(V(0, 1, 0)).normalize();
    const Nf = S.clone().cross(F).normalize();
    const dead = tier > 0.85 && R() < 0.6;
    const tint: RGB = dead ? [1.3, 1.05, 0.5] : jitterTint([1, 1, 1], R, 0.12);
    const RA = 3, AS = 14;
    const grid: number[][] = [];
    for (let ri = 0; ri <= RA; ri++) {
      const r = ri === 0 ? 0.02 : [0, 0.35, 0.7, 1.0][ri];
      const row: number[] = [];
      for (let ai = 0; ai <= AS; ai++) {
        const a = -FAN_A + (ai / AS) * FAN_A * 2;
        const pleat = (ai % 2 === 0 ? 1 : -1) * 0.07 * r * P.fanR;
        const p = p1.clone()
          .addScaledVector(F, Math.cos(a) * r * P.fanR)
          .addScaledVector(S, Math.sin(a) * r * P.fanR)
          .addScaledVector(Nf, pleat + Math.cos(a) * r * 0.15 * P.fanR)
          .add(V(0, -r * r * P.fanR * lerp(0.25, 0.45, Math.abs(Math.sin(a))), 0));
        const n = Nf.clone().multiplyScalar(Nf.y < 0 ? -0.6 : 0.6).add(ellN(cr, p).multiplyScalar(0.4)).normalize();
        const ao = lerp(0.7, 1, r) * lerp(1, 0.75, tier);
        const [u, v] = fanUV(Math.max(r, 0.0), a);
        row.push(leaves.v(p, n, u, v, [tint[0] * ao, tint[1] * ao, tint[2] * ao], [wind(p)[0], fl * (0.3 + r), phase]));
      }
      grid.push(row);
    }
    for (let ri = 0; ri < RA; ri++) for (let ai = 0; ai < AS; ai++) {
      const a = grid[ri][ai], b = grid[ri][ai + 1], c = grid[ri + 1][ai], d = grid[ri + 1][ai + 1];
      leaves.t(a, c, b); leaves.t(b, c, d);
    }
  }
  return { name: P.name, bark: bark.geometry(), leaves: leaves.geometry(), barkKind: 'washingtonia', height: H + 1 + P.fanR * 2.2, radius: P.fanR * 2.2, extent: P.fanR * 3.0 + bendM };
}

// ---------------------------------------------------------------- bushes (vegetation/shrubs.ts)

export interface BushParams { seed: number; H: number; R: number; cards: number; cardSize: number; cells: [number, number][]; tint?: RGB }

/** A shrub of the pinewoods' understory: a low, lumpy ellipsoid of leaf cards from the foliage atlas that
 *  sits on the ground (no wood shows). Leaves only, base at the origin, same attributes as the crowns. */
export function bush(P: BushParams): THREE.BufferGeometry {
  const R = rng(P.seed);
  const G = new Geo();
  const cr: Crown = { C: V(0, P.H * 0.5, 0), r: V(P.R, P.H * 0.5, P.R * lerp(0.82, 1.0, R())) };
  const a = R() * Math.PI * 2;
  const lump: Crown = { C: V(Math.cos(a) * P.R * 0.35, P.H * 0.42, Math.sin(a) * P.R * 0.35), r: V(P.R * 0.7, P.H * 0.42, P.R * 0.7) };
  const wind: WindFn = (p) => [0.05 * Math.pow(clamp(p.y / P.H, 0, 1), 1.5), 1, 0];
  const tint = P.tint ?? [1, 1, 1];
  const per = 4;
  for (let k = 0; k < P.cards / per; k++) {
    const d = randUnit(R);
    if (d.y < -0.75) d.y = -0.75;
    d.normalize();
    const cc = cr.C.clone().add(V(d.x * cr.r.x, d.y * cr.r.y, d.z * cr.r.z).multiplyScalar(lerp(0.5, 0.95, Math.sqrt(R()))));
    const o = ellN(cr, cc);
    const clumpTint = jitterTint(tint, R, 0.18);
    const phase = R();
    for (let j = 0; j < per; j++) {
      const c = cc.clone().add(randUnit(R).multiplyScalar(P.cardSize * 0.35));
      c.y = Math.max(c.y, P.cardSize * 0.1);
      const n = o.clone().multiplyScalar(0.5).add(randUnit(R)).normalize();
      const up = o.clone().add(V(0, 0.9, 0)).add(randUnit(R).multiplyScalar(0.5));
      const s = P.cardSize * lerp(0.75, 1.2, R());
      card(G, c, n, up, s, s, cellRect(pick(P.cells, R)), cr, { sph: 0.7, tint: clumpTint, wind, phase: phase + j * 0.07, aoFloor: 0.3, lump });
    }
  }
  return G.geometry();
}

// ---------------------------------------------------------------- catalogue

export const Kind = {
  Plane: 0, Broad: 1, Jacaranda: 2, Ficus: 3, Olive: 4, Orange: 5, Carob: 6,
  StoneA: 7, StoneB: 8, StoneYoung: 9, Maritime: 10, Phoenix: 11, Washingtonia: 12,
} as const;
export const KIND_COUNT = 13;

/** All archetypes, indexed by Kind. */
export function buildArchetypes(): Archetype[] {
  return [
    broadleaf({ name: 'plane', seed: 11, H: 12, trunkFrac: 0.34, crownR: 4.6, crownHR: 3.7, trunkR: 0.3, limbs: 6, subPer: 2, cards: 190, cardSize: 2.3, cells: [[Cell.Plane, 1]], tint: [1, 1.02, 0.95] }),
    broadleaf({ name: 'broad', seed: 23, H: 9, trunkFrac: 0.32, crownR: 3.8, crownHR: 3.0, trunkR: 0.24, limbs: 5, subPer: 2, cards: 170, cardSize: 2.1, cells: [[Cell.Broad, 0.8], [Cell.Carob, 0.2]] }),
    broadleaf({ name: 'jacaranda', seed: 37, H: 9, trunkFrac: 0.4, crownR: 4.6, crownHR: 2.4, trunkR: 0.22, limbs: 6, subPer: 2, cards: 150, cardSize: 2.1, cells: [[Cell.Jacaranda, 0.62], [Cell.JacarandaBloom, 0.38]], spread: 0.6 }),
    broadleaf({ name: 'ficus', seed: 41, H: 8, trunkFrac: 0.27, crownR: 4.7, crownHR: 2.8, trunkR: 0.34, limbs: 7, subPer: 2, cards: 190, cardSize: 1.95, cells: [[Cell.Ficus, 1]] }),
    broadleaf({ name: 'olive', seed: 53, H: 5.2, trunkFrac: 0.36, crownR: 2.6, crownHR: 1.6, trunkR: 0.2, limbs: 5, subPer: 2, cards: 115, cardSize: 1.35, cells: [[Cell.Olive, 1]], stems: 2, gnarl: 0.3 }),
    broadleaf({ name: 'orange', seed: 67, H: 3.7, trunkFrac: 0.27, crownR: 1.65, crownHR: 1.45, trunkR: 0.1, limbs: 4, subPer: 1, cards: 100, cardSize: 1.0, cells: [[Cell.Orange, 1]], amp: 0.05 }),
    broadleaf({ name: 'carob', seed: 71, H: 6.2, trunkFrac: 0.26, crownR: 3.4, crownHR: 2.2, trunkR: 0.26, limbs: 5, subPer: 2, cards: 140, cardSize: 1.75, cells: [[Cell.Carob, 1]], gnarl: 0.22 }),
    stonePine({ name: 'stoneA', seed: 101, H: 12.5, R: 5.6, T: 2.7, trunkR: 0.3, limbs: 4, lumps: 10, cards: 160, cardSize: 2.5 }),
    stonePine({ name: 'stoneB', seed: 131, H: 11, R: 5.0, T: 2.9, trunkR: 0.28, limbs: 5, lumps: 9, cards: 150, cardSize: 2.4 }),
    stonePine({ name: 'stoneYoung', seed: 151, H: 6.5, R: 2.8, T: 2.6, trunkR: 0.17, limbs: 3, lumps: 5, cards: 90, cardSize: 1.8 }),
    maritimePine({ name: 'maritime', seed: 171, H: 14, R: 3.4, trunkR: 0.27, whorls: 7, cardSize: 1.8 }),
    phoenixPalm({ name: 'phoenix', seed: 191, H: 7, trunkR: 0.42, fronds: 40, frondLen: 4.6 }),
    washingtonia({ name: 'washingtonia', seed: 211, H: 12, trunkR: 0.27, leaves: 30, fanR: 1.2 }),
  ];
}
