// SULDRIVE, stand automóvel: Av. Ministro Duarte Pacheco, Urbanização Cidade Real 22 r/c. This is the owner's own
// business, and the logo is used at his request. It is built from his street photos, Google's photorealistic 3D tiles
// (heights sampled off the mesh) and the 2023 DGT ortho:
//  - The building is OSM way 1537677059, G+4 (LiDAR eaves 14.8 m, ridge 17.6 m). Its rounded prow sits where the side
//    street meets Rua Dr. José Sequeira Colaço Fernandes. OSM tags it with 3 levels; it really has 4 above the shop.
//  - The showroom wraps the prow and the SE front (the angled parking), then runs on into a lower annex at the SW end
//    that OSM lacks. The annex has two flat roofs, 8.2 m and 5.0 m, read off the 3D tiles and fitted to the ortho.
//  - Facade: peach render, white bands and cornice, red-brick pilaster stripes, a marble plinth with vents, white-framed
//    glass with the frosted SULDRIVE band, arched double doors, the corner door with its arched transom, 3 AC units.
//  - Inside: a white floor, a lit ceiling, the logo on the back wall and 3 cars (the game's own car, no badges).
//    It reads by day and glows at night.
// The roof stays the generic LiDAR one: buildings.ts draws only the roof of "shell" buildings.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { World } from './data';
import type { Terrain } from './ground';
import type { Physics } from '../sim/physics';
import { nightUniforms } from './lighting';
import { textures as kitTextures } from './landmarks/kit';
import { buildCarVisual, buildBodyGeometry, BODY_HI } from '../sim/carModel';
import { wheelPartsLite } from '../sim/car/wheel';

export interface Suldrive { group: THREE.Group }

const ID = 1537677059;
const ANNEX_LEN = 10.5, ANNEX_HI = 6.2;      // annex front beyond the corner D: high part first, then the low one
const ANNEX_HI_TOP = 8.2, ANNEX_LO_TOP = 5.0; // parapet tops (3D tiles, scaled to the LiDAR eaves)
const GF_TOP = 3.9, FH = 2.7;                 // first-floor level, storey height above
const SILL = 0.5, OPEN_TOP = 3.25, BAND0 = 2.64, PIER = 0.62;
const IN_FLOOR = 0.2, IN_CEIL = 3.4;
const BAND_W = 3.2;                            // metres of glass one logo band texture spans

type V3 = [number, number, number];
type UV = [number, number];
interface Frame { ox: number; oz: number; nx: number; nz: number; tx: number; tz: number }
/** A facade line or arc: u along it (metres), w out of the wall (outward normal), right-handed (t, up, n). */
interface Path { L: number; curved: boolean; pt(u: number, w: number): [number, number]; nrm(u: number): [number, number] }

const linePath = (sx: number, sz: number, tx: number, tz: number, L: number): Path => ({
  L, curved: false,
  pt: (u, w) => [sx + tx * u - tz * w, sz + tz * u + tx * w],
  nrm: () => [-tz, tx],
});
/** Wall on ring edge a->b of a counter-clockwise (positive shoelace) ring: u runs b -> a, n points outwards. */
const edgePath = (ax: number, az: number, bx: number, bz: number): Path => {
  const L = Math.hypot(ax - bx, az - bz);
  return linePath(bx, bz, (ax - bx) / L, (az - bz) / L, L);
};
/** Arc around (ox, oz), angle th0 -> th0 + dth (dth < 0 keeps the frame right-handed), radius easing r0 -> r1. */
const arcPath = (ox: number, oz: number, r0: number, r1: number, th0: number, dth: number): Path => {
  const L = Math.abs(dth) * (r0 + r1) / 2;
  return {
    L, curved: true,
    pt: (u, w) => { const k = u / L, th = th0 + dth * k, r = r0 + (r1 - r0) * k + w; return [ox + r * Math.cos(th), oz + r * Math.sin(th)]; },
    nrm: (u) => { const th = th0 + dth * (u / L); return [Math.cos(th), Math.sin(th)]; },
  };
};
const frameAt = (p: Path, u: number): Frame => {
  const [ox, oz] = p.pt(u, 0), [nx, nz] = p.nrm(u);
  return { ox, oz, nx, nz, tx: nz, tz: -nx };
};

// ---------------------------------------------------------------- geometry batching (one draw call per material)
interface Part { p: number[]; n: number[]; uv: number[] }
class Mesher {
  readonly parts = new Map<THREE.Material, Part>();
  private part(m: THREE.Material): Part {
    let e = this.parts.get(m);
    if (!e) this.parts.set(m, (e = { p: [], n: [], uv: [] }));
    return e;
  }
  /** Quad, re-wound if needed so it faces `want` (also its flat normal unless per-vertex normals are given). */
  quad(m: THREE.Material, q: V3[], uv: UV[], want: V3, ns?: V3[]) {
    const e = this.part(m);
    let [a, b, c] = q;
    let nx = (b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]);
    let ny = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]);
    let nz = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
    if (nx * nx + ny * ny + nz * nz < 1e-14) {
      [a, b, c] = [q[0], q[2], q[3]];
      nx = (b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]);
      ny = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]);
      nz = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
    }
    const flip = nx * want[0] + ny * want[1] + nz * want[2] < 0;
    const order = flip ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3];
    const wl = Math.hypot(want[0], want[1], want[2]) || 1;
    const fn: V3 = [want[0] / wl, want[1] / wl, want[2] / wl];
    for (const i of order) {
      e.p.push(q[i][0], q[i][1], q[i][2]);
      const nn = ns ? ns[i] : fn;
      e.n.push(nn[0], nn[1], nn[2]);
      e.uv.push(uv[i][0], uv[i][1]);
    }
  }
  tri(m: THREE.Material, t: V3[], uv: UV[], want: V3) {
    const e = this.part(m);
    const [a, b, c] = t;
    const nx = (b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]);
    const ny = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]);
    const nz = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
    const order = nx * want[0] + ny * want[1] + nz * want[2] < 0 ? [0, 2, 1] : [0, 1, 2];
    for (const i of order) { e.p.push(...t[i]); e.n.push(...want); e.uv.push(...uv[i]); }
  }
  geo(m: THREE.Material, src: THREE.BufferGeometry, mat: THREE.Matrix4) {
    const g = (src.index ? src.toNonIndexed() : src.clone()).applyMatrix4(mat);
    const e = this.part(m), P = g.attributes.position, N = g.attributes.normal, T = g.attributes.uv;
    for (let i = 0; i < P.count; i++) {
      e.p.push(P.getX(i), P.getY(i), P.getZ(i));
      e.n.push(N.getX(i), N.getY(i), N.getZ(i));
      e.uv.push(T ? T.getX(i) : 0, T ? T.getY(i) : 0);
    }
  }
  build(group: THREE.Group, cast: Set<THREE.Material>): THREE.Mesh[] {
    const out: THREE.Mesh[] = [];
    for (const [m, e] of this.parts) {
      if (!e.p.length) continue;
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(e.p, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(e.n, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(e.uv, 2));
      g.computeBoundingSphere();
      const mesh = new THREE.Mesh(g, m);
      mesh.castShadow = cast.has(m); mesh.receiveShadow = true;
      mesh.name = 'suldrive';
      group.add(mesh); out.push(mesh);
    }
    return out;
  }
}

// ---------------------------------------------------------------- textures (canvas, crisp, tiled in metres)
function rng(seed: number) { let s = seed >>> 0; return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296); }
function cvs(w: number, h: number) { const c = document.createElement('canvas'); c.width = w; c.height = h; return { c, g: c.getContext('2d')! }; }
function ctex(c: HTMLCanvasElement, repeat: boolean, tile?: [number, number]): THREE.CanvasTexture {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  t.anisotropy = 8;
  if (tile) t.repeat.set(1 / tile[0], 1 / tile[1]);
  return t;
}

/** Red brick, running bond, 0.24 x 0.08 m courses (tile 0.48 m). */
function brickTex() {
  const S = 256, { c, g } = cvs(S, S), r = rng(7);
  g.fillStyle = '#cfc6b7'; g.fillRect(0, 0, S, S);
  const rows = 6, bw = S / 2, bh = S / rows, m = 4;
  for (let j = 0; j < rows; j++) for (let i = -1; i < 3; i++) {
    const x = i * bw + (j % 2 ? bw / 2 : 0), y = j * bh, v = 150 + r() * 50;
    g.fillStyle = `rgb(${Math.round(v * 1.04)},${Math.round(v * 0.42)},${Math.round(v * 0.29)})`;
    g.fillRect(x + m / 2, y + m / 2, bw - m, bh - m);
    for (let k = 0; k < 70; k++) {
      g.fillStyle = r() < 0.5 ? `rgba(70,22,12,${0.12 + r() * 0.2})` : `rgba(235,150,118,${0.1 + r() * 0.18})`;
      g.fillRect(x + m / 2 + r() * (bw - m), y + m / 2 + r() * (bh - m), 2, 2);
    }
    g.fillStyle = 'rgba(40,12,6,0.18)'; g.fillRect(x + m / 2, y + bh - m / 2 - 3, bw - m, 3);
  }
  return ctex(c, true, [0.48, 0.48]);
}

/** Polished light marble with soft clouds, veins and 0.6 m slab joints (tile 1.2 m). */
function marbleTex() {
  const S = 512, { c, g } = cvs(S, S), r = rng(11);
  g.fillStyle = '#e3e1dc'; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 46; i++) {
    const x = r() * S, y = r() * S, rad = 40 + r() * 120, v = Math.round(196 + r() * 44);
    const grd = g.createRadialGradient(x, y, 0, x, y, rad);
    grd.addColorStop(0, `rgba(${v},${v},${v - 5},0.28)`); grd.addColorStop(1, `rgba(${v},${v},${v},0)`);
    g.fillStyle = grd; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  g.lineCap = 'round';
  for (let i = 0; i < 16; i++) {
    let x = r() * S, y = r() * S;
    g.strokeStyle = `rgba(118,116,110,${0.12 + r() * 0.26})`; g.lineWidth = 0.6 + r() * 1.8;
    g.beginPath(); g.moveTo(x, y);
    for (let k = 0; k < 9; k++) { x += (r() - 0.3) * 80; y += (r() - 0.5) * 55; g.lineTo(x, y); }
    g.stroke();
  }
  g.fillStyle = 'rgba(96,94,90,0.6)';
  g.fillRect(0, 0, S, 2); g.fillRect(0, S / 2 - 1, S, 2); g.fillRect(0, 0, 2, S); g.fillRect(S / 2 - 1, 0, 2, S);
  return ctex(c, true, [1.2, 1.2]);
}

/** White PVC roller shutter slats (tile 0.5 m). */
function shutterTex() {
  const W = 64, H = 256, { c, g } = cvs(W, H), n = 11;
  for (let i = 0; i < n; i++) {
    const y = (i * H) / n, h = H / n, grd = g.createLinearGradient(0, y, 0, y + h);
    grd.addColorStop(0, '#fbfbf9'); grd.addColorStop(0.7, '#e7e7e2'); grd.addColorStop(1, '#b9b9b2');
    g.fillStyle = grd; g.fillRect(0, y, W, h);
  }
  return ctex(c, true, [0.5, 0.5]);
}

/** Balcony railing: square balusters every 0.11 m and a bottom rail (alpha-tested, 1 m tile). */
function railTex() {
  const S = 256, { c, g } = cvs(S, S);
  g.fillStyle = '#ffffff';
  for (let x = 0; x < S; x += 28) g.fillRect(x + 11, 0, 6, S);
  g.fillRect(0, S - 30, S, 8);
  return ctex(c, true, [1, 0.96]);
}

/** Showroom floor: large pale porcelain tiles, 0.6 m (tile 1.2 m). */
function floorTex() {
  const S = 512, { c, g } = cvs(S, S), r = rng(5);
  for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) {
    const v = Math.round(234 + r() * 12);
    g.fillStyle = `rgb(${v},${v},${v - 2})`; g.fillRect((i * S) / 2, (j * S) / 2, S / 2, S / 2);
  }
  g.fillStyle = '#c4c4bf';
  g.fillRect(0, 0, S, 3); g.fillRect(0, S / 2 - 1, S, 3); g.fillRect(0, 0, 3, S); g.fillRect(S / 2 - 1, 0, 3, S);
  return ctex(c, true, [1.2, 1.2]);
}

/** Ceiling emission: a 1.2 x 0.6 m LED panel every 2.4 m. */
function ceilTex() {
  const S = 256, { c, g } = cvs(S, S);
  g.fillStyle = '#262626'; g.fillRect(0, 0, S, S);
  g.fillStyle = '#ffffff'; g.fillRect(S * 0.25, S * 0.375, S * 0.5, S * 0.25);
  return ctex(c, true, [2.4, 2.4]);
}

/** Light thrown on the pavement at night: bright at the glass, fading out over ~3 m. */
function glowTex() {
  const { c, g } = cvs(16, 256), grd = g.createLinearGradient(0, 256, 0, 0);
  grd.addColorStop(0, 'rgba(255,255,255,1)'); grd.addColorStop(0.3, 'rgba(255,255,255,0.5)'); grd.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grd; g.fillRect(0, 0, 16, 256);
  return ctex(c, false);
}

/** Outdoor AC unit front: fan grille and side slats. */
function acTex() {
  const W = 256, H = 176, { c, g } = cvs(W, H);
  g.fillStyle = '#efefeb'; g.fillRect(0, 0, W, H);
  const cx = H * 0.55, cy = H / 2, R = H * 0.4;
  g.fillStyle = '#3c4145'; g.beginPath(); g.arc(cx, cy, R, 0, Math.PI * 2); g.fill();
  g.strokeStyle = '#d6d6d0'; g.lineWidth = 2;
  for (let k = 1; k < 7; k++) { g.beginPath(); g.arc(cx, cy, (R * k) / 7, 0, Math.PI * 2); g.stroke(); }
  g.beginPath(); g.moveTo(cx - R, cy); g.lineTo(cx + R, cy); g.moveTo(cx, cy - R); g.lineTo(cx, cy + R); g.stroke();
  g.fillStyle = '#c8c8c2'; for (let y = 18; y < H - 18; y += 9) g.fillRect(W * 0.72, y, W * 0.22, 3);
  return ctex(c, false);
}

/** Parking sign: white P on blue. */
function pTex() {
  const S = 256, { c, g } = cvs(S, S);
  const rr = (x: number, y: number, w: number, h: number, q: number) => {
    g.beginPath(); g.moveTo(x + q, y); g.arcTo(x + w, y, x + w, y + h, q); g.arcTo(x + w, y + h, x, y + h, q);
    g.arcTo(x, y + h, x, y, q); g.arcTo(x, y, x + w, y, q); g.closePath();
  };
  g.fillStyle = '#ffffff'; rr(0, 0, S, S, 26); g.fill();
  g.fillStyle = '#1f55a6'; rr(12, 12, S - 24, S - 24, 18); g.fill();
  g.fillStyle = '#ffffff'; g.font = '900 196px Arial, Helvetica, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText('P', S / 2, S / 2 + 8);
  return ctex(c, false);
}

/** One perpendicular parking bay from above (u across its 2.5 m, v footway -> lanes): worn asphalt, stains where
 *  cars stand, and the white bay line along u = 0 (10 cm), so asphalt and paint are one surface. */
function bayTex() {
  const W = 256, H = 512, { c, g } = cvs(W, H), r = rng(23);
  g.fillStyle = '#4b4c4e'; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 3200; i++) {
    const v = Math.round(44 + r() * 70);
    g.fillStyle = `rgba(${v},${v},${v + 3},${0.2 + r() * 0.45})`;
    g.fillRect(r() * W, r() * H, 1 + r() * 2, 1 + r() * 2);
  }
  for (let i = 0; i < 9; i++) {
    const x = W * (0.25 + r() * 0.5), y = H * (0.2 + r() * 0.6), rad = 16 + r() * 42;
    const grd = g.createRadialGradient(x, y, 0, x, y, rad);
    grd.addColorStop(0, `rgba(22,22,24,${0.1 + r() * 0.14})`); grd.addColorStop(1, 'rgba(22,22,24,0)');
    g.fillStyle = grd; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  const lw = Math.round(W * 0.04);
  g.fillStyle = 'rgba(234,234,228,0.93)'; g.fillRect(0, H * 0.03, lw, H * 0.94);
  for (let i = 0; i < 160; i++) { g.fillStyle = `rgba(75,76,78,${0.25 + r() * 0.5})`; g.fillRect(r() * lw, H * 0.03 + r() * H * 0.94, 1 + r() * 2, 1 + r() * 3); }
  return ctex(c, false);
}

// ---------------------------------------------------------------- the SULDRIVE logo (vector, drawn on canvas)
const FONT = (cap: number) => `900 ${Math.round(cap / 0.716)}px "Arial Black", "Arial Bold", Gadget, Arial, sans-serif`;

/** The road swoosh: a curved road narrowing into the distance, with its dashed centre line, plus a thin stripe. */
function drawRoad(g: CanvasRenderingContext2D, x0: number, base: number, em: number, h: number, ink: string) {
  const ribbon = (P0: number[], Q: number[], P1: number[], w0: number, w1: number, fill: string) => {
    const pt = (s: number) => [(1 - s) * (1 - s) * P0[0] + 2 * (1 - s) * s * Q[0] + s * s * P1[0], (1 - s) * (1 - s) * P0[1] + 2 * (1 - s) * s * Q[1] + s * s * P1[1]];
    const L: number[][] = [], R: number[][] = [];
    for (let i = 0; i <= 48; i++) {
      const s = i / 48, [x, y] = pt(s), [xa, ya] = pt(Math.max(0, s - 0.01)), [xb, yb] = pt(Math.min(1, s + 0.01));
      const tl = Math.hypot(xb - xa, yb - ya) || 1, tx = (xb - xa) / tl, ty = (yb - ya) / tl, w = (w0 + (w1 - w0) * s) / 2;
      L.push([x - ty * w, y + tx * w]); R.push([x + ty * w, y - tx * w]);
    }
    g.fillStyle = fill; g.beginPath();
    L.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
    for (let i = R.length - 1; i >= 0; i--) g.lineTo(R[i][0], R[i][1]);
    g.closePath(); g.fill();
    return pt;
  };
  const P0 = [x0 + 0.18 * em, base + 0.03 * h], Q = [x0 + 1.22 * em, base - 0.52 * h], P1 = [x0 + 0.5 * em, base - 1.42 * h];
  const road = ribbon(P0, Q, P1, 0.74 * h, 0.07 * h, ink);
  ribbon([P0[0] + 0.5 * em, P0[1]], [Q[0] + 0.42 * em, Q[1] - 0.02 * h], [P1[0] + 0.2 * em, P1[1] + 0.02 * h], 0.16 * h, 0.025 * h, ink);
  // dashed centre line, shrinking with distance
  g.strokeStyle = '#ffffff'; g.lineCap = 'butt';
  for (let s = 0.05; s < 0.86;) {
    const len = 0.1 * (1 - s * 0.65), gap = 0.07 * (1 - s * 0.65);
    const [xa, ya] = road(s), [xb, yb] = road(Math.min(0.9, s + len));
    g.lineWidth = Math.max(1.5, 0.085 * h * (1 - s * 0.85));
    g.beginPath(); g.moveTo(xa, ya); g.lineTo(xb, yb); g.stroke();
    s += len + gap;
  }
}

/** "SULDRIVE" in heavy black capitals, the V drawn as a check-mark tick, the road swoosh to its left. */
function drawLogo(g: CanvasRenderingContext2D, cx: number, cy: number, capH: number, maxW: number, ink = '#111214') {
  const layout = (h: number) => {
    g.font = FONT(h);
    const wA = g.measureText('SULDRI').width, wE = g.measureText('E').width;
    const em = 1.25 * h, gap = 0.3 * h, wV = 1.02 * h, sp = 0.06 * h;
    return { h, wA, wE, em, gap, wV, sp, total: em + gap + wA + sp + wV + sp + wE };
  };
  let L = layout(capH);
  if (L.total > maxW) L = layout((capH * maxW) / L.total);
  const h = L.h, x0 = cx - L.total / 2, base = cy + h * 0.62;
  drawRoad(g, x0, base, L.em, h, ink);
  g.font = FONT(h); g.fillStyle = ink; g.textAlign = 'left'; g.textBaseline = 'alphabetic';
  const xt = x0 + L.em + L.gap;
  g.fillText('SULDRI', xt, base);
  const xv = xt + L.wA + L.sp, sw = 0.27 * h;
  g.save(); g.strokeStyle = ink; g.lineWidth = sw; g.lineJoin = 'miter'; g.miterLimit = 3; g.lineCap = 'butt';
  g.beginPath(); g.moveTo(xv + 0.04 * L.wV, base - 0.62 * h); g.lineTo(xv + 0.4 * L.wV, base - 0.5 * sw); g.lineTo(xv + 1.02 * L.wV, base - 1.24 * h); g.stroke();
  g.restore();
  g.fillText('E', xv + L.wV + L.sp, base);
}

/** The frosted vinyl band on the showroom glass (3.2 m x 0.54 m). */
function bandTex() {
  const W = 2048, H = 352, { c, g } = cvs(W, H), r = rng(3);
  g.fillStyle = 'rgba(236,241,242,0.93)'; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(255,255,255,${r() * 0.18})`; g.fillRect(r() * W, r() * H, 2, 2); }
  drawLogo(g, W / 2, H / 2, H * 0.36, W * 0.66);
  return ctex(c, false);
}

/** The logo on the showroom's back wall. */
function signTex() {
  const W = 1024, H = 288, { c, g } = cvs(W, H);
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, W, H);
  drawLogo(g, W / 2, H / 2, H * 0.34, W * 0.86);
  return ctex(c, false);
}

// ---------------------------------------------------------------- the building
export async function buildSuldrive(world: World, terrain: Terrain, phys: Physics): Promise<Suldrive | null> {
  const bld = world.buildings.find((x) => x.id === ID);
  if (!bld || bld.pts.length !== 40) { console.warn('suldrive: OSM way', ID, 'not as expected, keeping the generic building'); return null; }
  const at = (i: number) => new THREE.Vector2(bld.pts[i * 2], bld.pts[i * 2 + 1]);
  const A = at(0), B = at(1), C = at(9), D = at(10), E = at(11), F18 = at(18), F19 = at(19);
  if (A.distanceTo(new THREE.Vector2(-366.8, 146.4)) > 1 || D.distanceTo(new THREE.Vector2(-350.1, 164.0)) > 1) {
    console.warn('suldrive: footprint moved, keeping the generic building'); return null;
  }
  let wallH = 14.8;
  try {
    const r = await fetch('/world/heights.json');
    if (r.ok) { const h = (await r.json()) as Record<string, [number, number]>; if (h[ID]?.[0] > 8) wallH = h[ID][0]; }
  } catch { /* keep the measured default */ }

  // Same ground as buildings.ts so the generic roof sits exactly on these walls.
  let g = Infinity;
  for (let i = 0; i < 20; i++) g = Math.min(g, terrain.heightAt(bld.pts[i * 2], bld.pts[i * 2 + 1]));
  if (g < -0.5) g = -0.5;

  // ---- materials
  const plaster = kitTextures().plaster.clone(); plaster.repeat.set(1 / 1.2, 1 / 1.2); plaster.needsUpdate = true;
  const std = (o: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial(o);
  const render = std({ color: '#eaa98b', map: plaster, roughness: 0.92 });
  const white = std({ color: '#f3f1ec', roughness: 0.55 });
  const brick = std({ map: brickTex(), roughness: 0.86 });
  const marble = std({ map: marbleTex(), roughness: 0.3 });
  const metal = std({ color: '#b9bec2', roughness: 0.32, metalness: 0.85 });
  const glassDark = std({ color: '#26303a', roughness: 0.06, metalness: 0.7 });
  const glassLit = std({ color: '#26303a', roughness: 0.06, metalness: 0.7, emissive: '#ffcf8c', emissiveIntensity: 0 });
  const shutter = std({ map: shutterTex(), roughness: 0.5 });
  const rail = std({ color: '#151617', map: railTex(), alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.45, metalness: 0.5 });
  const railSolid = std({ color: '#151617', roughness: 0.45, metalness: 0.5 });
  const vent = railSolid, bronze = railSolid;   // vent grilles, the flats' door, the desk top: same dark metal
  const showGlass = std({ color: '#d4e2e8', transparent: true, opacity: 0.2, roughness: 0.04, metalness: 0.2, depthWrite: false });
  const bandMap = bandTex();
  const band = std({ map: bandMap, transparent: true, roughness: 0.45, emissive: '#ffffff', emissiveMap: bandMap, emissiveIntensity: 0.15 });
  const inFloor = std({ map: floorTex(), roughness: 0.14, emissive: '#ffffff', emissiveIntensity: 0.12 });
  const inWall = std({ color: '#f4f4f1', roughness: 0.85, emissive: '#ffffff', emissiveIntensity: 0.35 });
  const ceilMap = ceilTex();
  const ceil = std({ color: '#f2f2f0', roughness: 0.9, emissive: '#ffffff', emissiveMap: ceilMap, emissiveIntensity: 1 });
  const signMap = signTex();
  const sign = std({ map: signMap, roughness: 0.5, emissive: '#ffffff', emissiveMap: signMap, emissiveIntensity: 0.3 });
  const terrace = std({ color: '#d2c2ae', map: plaster, roughness: 0.95 });
  const acFront = std({ map: acTex(), roughness: 0.6 });
  const pSign = std({ map: pTex(), roughness: 0.5 });
  const glow = new THREE.MeshBasicMaterial({ map: glowTex(), color: '#fff0d6', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
  // Shadow casters: the walls, cornices/balconies and railings. Brick stripes sit flush on the render piers, and the
  // plinth, kerbs and small metal parts throw nothing visible, so they skip the shadow passes (fewer draw calls).
  const cast = new Set<THREE.Material>([render, white, railSolid, rail]);

  const M = new Mesher();
  const colV: number[] = [], colI: number[] = [];
  const colQuad = (q: V3[]) => { const i = colV.length / 3; for (const p of q) colV.push(...p); colI.push(i, i + 1, i + 2, i, i + 2, i + 3); };
  const P3 = (p: Path, u: number, v: number, w: number): V3 => { const [x, z] = p.pt(u, w); return [x, g + v, z]; };
  const L3 = (f: Frame, lu: number, v: number, w: number): V3 => [f.ox + f.tx * lu + f.nx * w, g + v, f.oz + f.tz * lu + f.nz * w];
  const segs = (p: Path, u0: number, u1: number) => (p.curved ? Math.max(1, Math.ceil((u1 - u0) / 0.5)) : 1);

  /** Vertical surface along a path at offset w, facing out (sgn 1) or in (-1); uvf maps (u, v) to texture coords. */
  const strip = (m: THREE.Material, p: Path, u0: number, u1: number, v0: number, v1: number, w: number, sgn = 1, uvf?: (u: number, v: number) => UV) => {
    const k = segs(p, u0, u1), f = uvf ?? ((u: number, v: number): UV => [u, v]);
    for (let i = 0; i < k; i++) {
      const ua = u0 + ((u1 - u0) * i) / k, ub = u0 + ((u1 - u0) * (i + 1)) / k;
      const na = p.nrm(ua), nb = p.nrm(ub), NA: V3 = [na[0] * sgn, 0, na[1] * sgn], NB: V3 = [nb[0] * sgn, 0, nb[1] * sgn];
      M.quad(m, [P3(p, ua, v0, w), P3(p, ub, v0, w), P3(p, ub, v1, w), P3(p, ua, v1, w)], [f(ua, v0), f(ub, v0), f(ub, v1), f(ua, v1)],
        [(NA[0] + NB[0]) / 2, 0, (NA[2] + NB[2]) / 2], [NA, NB, NB, NA]);
    }
  };
  /** Horizontal surface along a path between offsets w0..w1, facing up (1) or down (-1). */
  const hband = (m: THREE.Material, p: Path, u0: number, u1: number, v: number, w0: number, w1: number, up: number) => {
    const k = segs(p, u0, u1);
    for (let i = 0; i < k; i++) {
      const ua = u0 + ((u1 - u0) * i) / k, ub = u0 + ((u1 - u0) * (i + 1)) / k;
      M.quad(m, [P3(p, ua, v, w0), P3(p, ub, v, w0), P3(p, ub, v, w1), P3(p, ua, v, w1)], [[ua, w0], [ub, w0], [ub, w1], [ua, w1]], [0, up, 0]);
    }
  };
  /** An extruded band along a path (cornice, plinth, fascia, balcony slab): front, top, bottom, end caps. */
  const ledge = (m: THREE.Material, p: Path, u0: number, u1: number, v0: number, v1: number, w0: number, w1: number, caps = true) => {
    strip(m, p, u0, u1, v0, v1, w1, 1);
    hband(m, p, u0, u1, v1, w0, w1, 1);
    hband(m, p, u0, u1, v0, w0, w1, -1);
    if (caps) for (const [u, s] of [[u0, -1], [u1, 1]]) {
      const f = frameAt(p, u);
      M.quad(m, [P3(p, u, v0, w0), P3(p, u, v0, w1), P3(p, u, v1, w1), P3(p, u, v1, w0)], [[w0, v0], [w1, v0], [w1, v1], [w0, v1]], [f.tx * s, 0, f.tz * s]);
    }
  };
  /** Box in the local frame f (flat, tangent to the path there). */
  const fbox = (m: THREE.Material, f: Frame, lu0: number, lu1: number, v0: number, v1: number, w0: number, w1: number, back = false) => {
    const N: V3 = [f.nx, 0, f.nz], T: V3 = [f.tx, 0, f.tz];
    M.quad(m, [L3(f, lu0, v0, w1), L3(f, lu1, v0, w1), L3(f, lu1, v1, w1), L3(f, lu0, v1, w1)], [[lu0, v0], [lu1, v0], [lu1, v1], [lu0, v1]], N);
    if (back) M.quad(m, [L3(f, lu0, v0, w0), L3(f, lu1, v0, w0), L3(f, lu1, v1, w0), L3(f, lu0, v1, w0)], [[lu0, v0], [lu1, v0], [lu1, v1], [lu0, v1]], [-N[0], 0, -N[2]]);
    M.quad(m, [L3(f, lu0, v1, w0), L3(f, lu1, v1, w0), L3(f, lu1, v1, w1), L3(f, lu0, v1, w1)], [[lu0, w0], [lu1, w0], [lu1, w1], [lu0, w1]], [0, 1, 0]);
    M.quad(m, [L3(f, lu0, v0, w0), L3(f, lu1, v0, w0), L3(f, lu1, v0, w1), L3(f, lu0, v0, w1)], [[lu0, w0], [lu1, w0], [lu1, w1], [lu0, w1]], [0, -1, 0]);
    for (const [lu, s] of [[lu0, -1], [lu1, 1]]) {
      M.quad(m, [L3(f, lu, v0, w0), L3(f, lu, v0, w1), L3(f, lu, v1, w1), L3(f, lu, v1, w0)], [[w0, v0], [w1, v0], [w1, v1], [w0, v1]], [T[0] * s, 0, T[2] * s]);
    }
  };
  const box = (m: THREE.Material, p: Path, uc: number, du: number, v0: number, v1: number, w0: number, w1: number, back = false) =>
    fbox(m, frameAt(p, uc), -du / 2, du / 2, v0, v1, w0, w1, back);
  /** Flat quad in the local frame, facing out (or in). */
  const fquad = (m: THREE.Material, f: Frame, lu0: number, lu1: number, v0: number, v1: number, w: number, uv?: UV[], sgn = 1) =>
    M.quad(m, [L3(f, lu0, v0, w), L3(f, lu1, v0, w), L3(f, lu1, v1, w), L3(f, lu0, v1, w)], uv ?? [[lu0, v0], [lu1, v0], [lu1, v1], [lu0, v1]], [f.nx * sgn, 0, f.nz * sgn]);
  const r = rng(ID);

  // ---- outline: the prow is a circle fitted through OSM's 9 points (least squares), sampled smoothly
  const arc = [1, 2, 3, 4, 5, 6, 7, 8, 9].map(at);
  let sxx = 0, sxz = 0, szz = 0, sx = 0, sz = 0, sxr = 0, szr = 0, sr = 0;
  const mx = arc.reduce((s, p) => s + p.x, 0) / 9, mz = arc.reduce((s, p) => s + p.y, 0) / 9;
  for (const p of arc) {
    const x = p.x - mx, z = p.y - mz, rr = x * x + z * z;
    sxx += x * x; sxz += x * z; szz += z * z; sx += x; sz += z; sxr += x * rr; szr += z * rr; sr += rr;
  }
  // Solve [sxx sxz sx; sxz szz sz; sx sz n] [a b c] = -[sxr szr sr]  (x^2+z^2+ax+bz+c=0)
  const Mx = new THREE.Matrix3().set(sxx, sxz, sx, sxz, szz, sz, sx, sz, 9).invert();
  const sol = new THREE.Vector3(-sxr, -szr, -sr).applyMatrix3(Mx);
  const O = new THREE.Vector2(mx - sol.x / 2, mz - sol.y / 2);
  const thB = Math.atan2(B.y - O.y, B.x - O.x), thC = Math.atan2(C.y - O.y, C.x - O.x);
  let dth = thB - thC; while (dth > Math.PI) dth -= 2 * Math.PI; while (dth < -Math.PI) dth += 2 * Math.PI;
  const fromC = dth < 0; // u runs C -> B
  const prow = fromC ? arcPath(O.x, O.y, C.distanceTo(O), B.distanceTo(O), thC, dth) : arcPath(O.x, O.y, B.distanceTo(O), C.distanceTo(O), thB, -dth);
  const north = edgePath(A.x, A.y, B.x, B.y);              // u: B (prow) -> A (party wall)
  const tSE = C.clone().sub(D).normalize();
  const Dfar = D.clone().addScaledVector(tSE, -ANNEX_LEN);
  const se = linePath(Dfar.x, Dfar.y, tSE.x, tSE.y, D.distanceTo(C) + ANNEX_LEN); // annex end -> D -> C
  const uD = ANNEX_LEN, uLH = ANNEX_LEN - ANNEX_HI, uC = se.L;
  const nSE = new THREE.Vector2(-tSE.y, tSE.x);

  // main ring with the smooth prow (for the interior floor, collider and back walls)
  const ring: THREE.Vector2[] = [A];
  for (let i = 0; i <= 16; i++) { const k = i / 16, [x, z] = prow.pt(fromC ? prow.L * (1 - k) : prow.L * k, 0); ring.push(new THREE.Vector2(x, z)); }
  for (let i = 10; i <= 19; i++) ring.push(at(i));
  // annex rings (counter-clockwise like OSM)
  const off = (s: number, t: number) => D.clone().addScaledVector(tSE, -s).addScaledVector(nSE, t);
  const Us = off(ANNEX_HI, 0), Ub = off(ANNEX_HI, -14.5), Lb = off(ANNEX_LEN, -10), Lb2 = off(ANNEX_HI, -11.2);
  const ccw = (pts: THREE.Vector2[]) => { let a = 0; for (let i = 0; i < pts.length; i++) { const p = pts[i], q = pts[(i + 1) % pts.length]; a += p.x * q.y - q.x * p.y; } return a > 0 ? pts : pts.reverse(); };
  const ringU = ccw([D, Us, Ub, F19, F18, E]);
  const ringL = ccw([Us, Dfar, Lb, Lb2]);
  // The ground floor here is the showroom (owner's photos): OSM's old shop node inside it (a toy shop) is stale.
  // Dropped in place before the shop-front, clutter and street-life passes read world.shops.
  for (let i = world.shops.length - 1; i >= 0; i--) {
    const s = world.shops[i];
    if ([ring, ringU, ringL].some((r) => insideRing(s.x, s.z, r))) { console.info('suldrive: stale shop node dropped', s.kind, s.name); world.shops.splice(i, 1); }
  }

  // ================================================================ ground floor (the showroom)
  type Kind = 'show' | 'shop' | 'arch' | 'corner' | 'entry';
  interface Bay { u0: number; u1: number; k: Kind; ac?: boolean }
  const vents = (p: Path, a: number, b: number) => { for (let u = a + 0.55; u < b - 0.4; u += 1.15) box(vent, p, u, 0.46, 0.14, 0.3, 0.07, 0.085); };
  /** Door(s) under a round arch, the arch's fanlight glazed, render around (arched double doors, corner door). */
  const archedDoor = (p: Path, oa: number, ob: number, leaves: 1 | 2) => {
    const uc = (oa + ob) / 2, f = frameAt(p, uc);
    const rad = leaves === 2 ? Math.min(0.95, (ob - oa) / 2 - 0.2) : 0.68, top = OPEN_TOP - 0.03, dt = top - rad;
    ledge(marble, p, oa, ob, -0.4, 0.06, -0.12, 0.13, false);                                   // threshold
    strip(render, p, oa, uc - rad - 0.08, 0.06, OPEN_TOP, -0.03);                               // side panels
    strip(render, p, uc + rad + 0.08, ob, 0.06, OPEN_TOP, -0.03);
    const n = 14;
    for (let i = 0; i < n; i++) {                                                               // spandrels over the arch
      const xa = -rad - 0.08 + ((2 * rad + 0.16) * i) / n, xb = -rad - 0.08 + ((2 * rad + 0.16) * (i + 1)) / n;
      const ya = dt + Math.sqrt(Math.max(0, (rad + 0.08) ** 2 - xa * xa)), yb = dt + Math.sqrt(Math.max(0, (rad + 0.08) ** 2 - xb * xb));
      M.quad(render, [L3(f, xa, ya, -0.03), L3(f, xb, yb, -0.03), L3(f, xb, OPEN_TOP, -0.03), L3(f, xa, OPEN_TOP, -0.03)], [[xa, ya], [xb, yb], [xb, OPEN_TOP], [xa, OPEN_TOP]], [f.nx, 0, f.nz]);
      // white arch frame (annulus rad .. rad + 0.08) and the fanlight glass
      const ta = Math.PI - (Math.PI * i) / n, tb = Math.PI - (Math.PI * (i + 1)) / n;
      const ring2 = (ra: number, t: number, v: number): V3 => L3(f, Math.cos(t) * ra, dt + Math.sin(t) * ra, v);
      M.quad(white, [ring2(rad, ta, 0.02), ring2(rad, tb, 0.02), ring2(rad + 0.08, tb, 0.02), ring2(rad + 0.08, ta, 0.02)], [[0, 0], [1, 0], [1, 1], [0, 1]], [f.nx, 0, f.nz]);
      M.quad(white, [ring2(rad, ta, -0.04), ring2(rad, tb, -0.04), ring2(rad, tb, 0.02), ring2(rad, ta, 0.02)], [[0, 0], [1, 0], [1, 1], [0, 1]], [-Math.cos((ta + tb) / 2) * f.tx, -Math.sin((ta + tb) / 2), -Math.cos((ta + tb) / 2) * f.tz]);
      M.tri(glassDark, [L3(f, 0, dt, -0.035), ring2(rad, ta, -0.035), ring2(rad, tb, -0.035)], [[0, 0], [1, 0], [0, 1]], [f.nx, 0, f.nz]);
    }
    for (const t of [Math.PI / 4, Math.PI / 2, (3 * Math.PI) / 4]) {                           // glazing bars of the fan
      const c = Math.cos(t), s = Math.sin(t), q = 0.018;
      M.quad(white, [L3(f, -s * q, dt + c * q, -0.02), L3(f, c * rad - s * q, dt + s * rad + c * q, -0.02), L3(f, c * rad + s * q, dt + s * rad - c * q, -0.02), L3(f, s * q, dt - c * q, -0.02)],
        [[0, 0], [1, 0], [1, 1], [0, 1]], [f.nx, 0, f.nz]);
    }
    fbox(white, f, -rad - 0.08, rad + 0.08, dt - 0.05, dt + 0.02, -0.05, 0.03);                // transom bar
    fbox(white, f, -rad - 0.08, -rad, 0.06, dt, -0.05, 0.03);                                  // jambs
    fbox(white, f, rad, rad + 0.08, 0.06, dt, -0.05, 0.03);
    const lw = (2 * rad) / leaves;
    for (let l = 0; l < leaves; l++) {
      const a = -rad + l * lw, b = a + lw;
      fquad(showGlass, f, a, b, 0.06, dt - 0.05, -0.04);
      fbox(white, f, a, a + 0.07, 0.06, dt - 0.05, -0.05, -0.02); fbox(white, f, b - 0.07, b, 0.06, dt - 0.05, -0.05, -0.02);
      fbox(white, f, a, b, 0.06, 0.2, -0.05, -0.02);
      const hx = leaves === 2 ? (l === 0 ? b - 0.16 : a + 0.16) : b - 0.16;                    // push bars
      fbox(metal, f, hx - 0.016, hx + 0.016, 0.95, 1.85, -0.02, 0.05);
    }
  };
  /** Shop window: white aluminium, transom, optional frosted logo band, marble plinth with a vent below. */
  const showWindow = (p: Path, oa: number, ob: number, logo: boolean) => {
    ledge(marble, p, oa, ob, -0.4, SILL, -0.12, 0.075, false);
    vents(p, oa, ob);
    strip(showGlass, p, oa, ob, SILL, OPEN_TOP, -0.06);
    ledge(white, p, oa, ob, SILL, SILL + 0.07, -0.08, -0.005, false);
    ledge(white, p, oa, ob, OPEN_TOP - 0.07, OPEN_TOP, -0.08, -0.005, false);
    ledge(white, p, oa, ob, BAND0 - 0.06, BAND0, -0.08, -0.01, false);
    box(white, p, oa + 0.035, 0.07, SILL, OPEN_TOP, -0.08, -0.005);
    box(white, p, ob - 0.035, 0.07, SILL, OPEN_TOP, -0.08, -0.005);
    const panes = Math.max(1, Math.round((ob - oa) / 2.1));
    for (let i = 1; i < panes; i++) box(white, p, oa + ((ob - oa) * i) / panes, 0.06, SILL + 0.07, BAND0 - 0.06, -0.08, -0.01);
    if (logo) {
      const um = (oa + ob) / 2;
      strip(band, p, oa + 0.07, ob - 0.07, BAND0, OPEN_TOP - 0.07, -0.05, 1, (u, v) => [0.5 + (u - um) / BAND_W, (v - BAND0) / (OPEN_TOP - 0.07 - BAND0)]);
    }
  };
  /** The flats' street door (dark bronze, glazed, with a transom light). */
  const entryDoor = (p: Path, oa: number, ob: number) => {
    const uc = (oa + ob) / 2, f = frameAt(p, uc), h = 0.6, dt = 2.42;
    ledge(marble, p, oa, ob, -0.4, 0.06, -0.12, 0.13, false);
    strip(render, p, oa, uc - h - 0.08, 0.06, OPEN_TOP, -0.03);
    strip(render, p, uc + h + 0.08, ob, 0.06, OPEN_TOP, -0.03);
    fquad(render, f, -h - 0.08, h + 0.08, 3.12, OPEN_TOP, -0.03);
    fbox(white, f, -h - 0.08, h + 0.08, dt, dt + 0.07, -0.05, 0.03);
    fbox(white, f, -h - 0.08, -h, 0.06, 3.12, -0.05, 0.03); fbox(white, f, h, h + 0.08, 0.06, 3.12, -0.05, 0.03);
    fbox(white, f, -h - 0.08, h + 0.08, 3.06, 3.12, -0.05, 0.03);
    fquad(glassDark, f, -h, h, dt + 0.07, 3.06, -0.035);
    fbox(bronze, f, -h, h, 0.06, dt, -0.07, -0.04);
    fquad(glassDark, f, -h + 0.12, h - 0.12, 0.9, dt - 0.15, -0.035);
    fbox(metal, f, h - 0.2, h - 0.17, 0.95, 1.35, -0.04, 0.02);
  };
  const groundFloor = (p: Path, bays: Bay[], piers: [boolean, boolean]) => {
    const u0 = bays[0].u0, u1 = bays[bays.length - 1].u1;
    ledge(white, p, u0, u1, OPEN_TOP, GF_TOP, -0.36, 0.1, true);                               // fascia
    const bounds = [u0, ...bays.map((b) => b.u1)];
    bounds.forEach((u, i) => {
      const first = i === 0, last = i === bounds.length - 1;
      if ((first && !piers[0]) || (last && !piers[1])) return;
      const uc = first ? u + PIER / 2 : last ? u - PIER / 2 : u;
      box(render, p, uc, PIER, -0.4, OPEN_TOP, -0.32, 0.06);
      box(brick, p, uc, 0.3, SILL, OPEN_TOP, 0.06, 0.088);
      box(marble, p, uc, PIER + 0.03, -0.4, SILL, -0.12, 0.082);
    });
    bays.forEach((bay, i) => {
      const oa = bay.u0 + (i === 0 ? (piers[0] ? PIER : 0) : PIER / 2);
      const ob = bay.u1 - (i === bays.length - 1 ? (piers[1] ? PIER : 0) : PIER / 2);
      if (bay.k === 'show' || bay.k === 'shop') showWindow(p, oa, ob, bay.k === 'show');
      else if (bay.k === 'arch') archedDoor(p, oa, ob, 2);
      else if (bay.k === 'corner') archedDoor(p, oa, ob, 1);
      else entryDoor(p, oa, ob);
      if (bay.ac) {                                                                              // the three AC units
        const f = frameAt(p, (oa + ob) / 2);
        for (const lu of [-1.32, -0.42, 0.48]) {
          fbox(white, f, lu, lu + 0.82, GF_TOP + 0.1, GF_TOP + 0.64, 0, 0.29);
          fquad(acFront, f, lu + 0.02, lu + 0.8, GF_TOP + 0.12, GF_TOP + 0.62, 0.292, [[0, 0], [1, 0], [1, 1], [0, 1]]);
        }
      }
    });
  };
  const evenBays = (u0: number, u1: number, kinds: Kind[]): Bay[] => kinds.map((k, i) => ({ u0: u0 + ((u1 - u0) * i) / kinds.length, u1: u0 + ((u1 - u0) * (i + 1)) / kinds.length, k }));

  // SE front (annex + main), left to right as seen from the parking: low annex, high annex (AC units over its
  // window), the arched double doors, four showroom windows to the prow.
  const seBays: Bay[] = [
    { u0: 0, u1: uLH, k: 'show' },
    { u0: uLH, u1: uLH + ANNEX_HI / 2, k: 'show' },
    { u0: uLH + ANNEX_HI / 2, u1: uD, k: 'show', ac: true },
    ...evenBays(uD, uC, ['arch', 'show', 'show', 'show', 'show']),
  ];
  groundFloor(se, seBays, [true, true]);
  groundFloor(prow, evenBays(0, prow.L, ['show', 'show', 'corner', 'show', 'show']), [false, false]);
  const northBays = evenBays(0, north.L, ['show', 'show', 'shop', 'entry', 'shop', 'shop']);
  groundFloor(north, northBays, [true, true]);

  // ================================================================ upper floors
  const floors = [0, 1, 2, 3].map((i) => GF_TOP + i * FH);
  const shutterK = () => { const x = r(); return x < 0.3 ? 0 : x < 0.55 ? 0.18 : x < 0.8 ? 0.45 : 0.85; };
  /** Window or balcony door in the local frame at u: surround, glass, mullion, sill, shutter box, roller shutter. */
  const opening = (p: Path, uc: number, F: number, door: boolean) => {
    const f = frameAt(p, uc), h = door ? 0.66 : 0.6, v0 = door ? F + 0.06 : F + 0.95, v1 = F + 2.2;
    const lit = r() < 0.38, k = shutterK();
    fquad(lit ? glassLit : glassDark, f, -h, h, v0, v1, 0.012);
    fbox(white, f, -h - 0.09, -h, v0, v1, -0.06, 0.055); fbox(white, f, h, h + 0.09, v0, v1, -0.06, 0.055);
    fbox(white, f, -h - 0.09, h + 0.09, v1, v1 + 0.24, -0.06, 0.075);                         // shutter box
    if (!door) fbox(white, f, -h - 0.12, h + 0.12, v0 - 0.06, v0, -0.06, 0.08);               // sill
    fbox(white, f, -0.025, 0.025, v0, v1, 0.012, 0.04);                                        // mullion
    if (k > 0) fquad(shutter, f, -h, h, v1 - (v1 - v0) * k, v1, 0.035, [[-h, v1 - (v1 - v0) * k], [h, v1 - (v1 - v0) * k], [h, v1], [-h, v1]]);
  };
  const balcony = (p: Path, uc: number, F: number) => {
    const f = frameAt(p, uc), h = 1.0, d = 0.92;
    fbox(white, f, -h, h, F - 0.13, F + 0.04, -0.05, d, false);
    fquad(rail, f, -h + 0.02, h - 0.02, F + 0.04, F + 1.0, d - 0.03, [[-h, 0], [h, 0], [h, 1], [-h, 1]]);
    for (const s of [-1, 1]) {
      const lu = s * (h - 0.02);
      M.quad(rail, [L3(f, lu, F + 0.04, 0), L3(f, lu, F + 0.04, d - 0.03), L3(f, lu, F + 1.0, d - 0.03), L3(f, lu, F + 1.0, 0)], [[0, 0], [d, 0], [d, 1], [0, 1]], [f.tx * s, 0, f.tz * s]);
      fbox(railSolid, f, lu - 0.025, lu + 0.025, F + 0.99, F + 1.04, 0, d);
    }
    fbox(railSolid, f, -h, h, F + 0.99, F + 1.04, d - 0.06, d);
  };
  const upper = (p: Path, u0: number, u1: number, kinds: ('W' | 'B')[], fl: number[], ownBalconies = true) => {
    const bw = (u1 - u0) / kinds.length;
    for (const F of fl) kinds.forEach((k, i) => {
      const uc = u0 + (i + 0.5) * bw;
      opening(p, uc, F, k === 'B');
      if (k === 'B' && ownBalconies) balcony(p, uc, F);
    });
  };
  const bands = (p: Path, u0: number, u1: number, top: number) => {
    for (const F of floors.slice(1)) if (F < top - 1) ledge(white, p, u0, u1, F - 0.1, F + 0.08, -0.02, 0.035, true);
    ledge(white, p, u0, u1, top - 0.34, top, -0.05, 0.34, true);                               // cornice under the eaves
  };

  // walls behind everything
  strip(render, north, 0, north.L, GF_TOP, wallH, 0);
  strip(render, prow, 0, prow.L, GF_TOP, wallH, 0);
  strip(render, se, uD, uC, GF_TOP, wallH, 0);
  strip(render, se, uLH, uD, GF_TOP, ANNEX_HI_TOP, 0);
  strip(render, se, 0, uLH, GF_TOP, ANNEX_LO_TOP, 0);
  upper(north, 0, north.L, ['W', 'B', 'W', 'W', 'B', 'W'], floors);
  upper(se, uD, uC, ['W', 'B', 'W', 'B', 'W'], floors);
  upper(prow, 0, prow.L, ['B', 'B', 'B', 'B', 'B'], floors, false);
  bands(north, 0, north.L, wallH);
  bands(prow, 0, prow.L, wallH);
  bands(se, uD, uC, wallH);
  // the prow's balconies run all the way round
  for (const F of floors) {
    const a = 0.3, b = prow.L - 0.3, d = 0.95;
    ledge(white, prow, a, b, F - 0.13, F + 0.04, -0.05, d, true);
    strip(rail, prow, a, b, F + 0.04, F + 1.0, d - 0.03, 1, (u, v) => [u, (v - F - 0.04) / 0.96]);
    ledge(railSolid, prow, a, b, F + 0.99, F + 1.04, d - 0.07, d, true);
    for (const u of [a, b]) {
      const f = frameAt(prow, u);
      M.quad(rail, [L3(f, 0, F + 0.04, 0), L3(f, 0, F + 0.04, d - 0.03), L3(f, 0, F + 1.0, d - 0.03), L3(f, 0, F + 1.0, 0)], [[0, 0], [d, 0], [d, 1], [0, 1]], [f.tx, 0, f.tz]);
    }
  }
  // annex: its first floor (two windows) and the parapet copings
  upper(se, uLH, uD, ['W', 'W'], [GF_TOP]);
  ledge(white, se, uLH, uD, ANNEX_HI_TOP - 0.16, ANNEX_HI_TOP, -0.05, 0.08, true);
  ledge(white, se, 0, uLH, ANNEX_LO_TOP - 0.16, ANNEX_LO_TOP, -0.05, 0.08, true);

  // back walls of the main block (party wall, light well, the faces over the annex)
  const shared = (p: THREE.Vector2, q: THREE.Vector2, pts: THREE.Vector2[]) => pts.some((a, i) => { const b = pts[(i + 1) % pts.length]; return (a.distanceTo(p) < 0.05 && b.distanceTo(q) < 0.05) || (a.distanceTo(q) < 0.05 && b.distanceTo(p) < 0.05); });
  for (let i = 18; i < ring.length; i++) {               // ring[18] = D ... ring[27] = F19, then back to A
    const a = ring[i], b = ring[(i + 1) % ring.length], p = edgePath(a.x, a.y, b.x, b.y);
    const over = shared(a, b, ringU) ? ANNEX_HI_TOP : -0.4;
    strip(render, p, 0, p.L, over, wallH, 0);
    if (i === 18 || i === 26) { // D-E and the north wing's back: windows on the floors above the annex, cornice
      const fl = floors.filter((F) => F > ANNEX_HI_TOP);
      for (const F of fl) for (let k = 0; k < 2; k++) opening(p, p.L * (k + 0.5) / 2, F, false);
      ledge(white, p, 0, p.L, wallH - 0.34, wallH, -0.05, 0.34, true);
    }
  }

  // ================================================================ annex volumes
  const onFront = (a: THREE.Vector2, b: THREE.Vector2) => [a, b].every((v) => Math.abs((v.x - D.x) * nSE.x + (v.y - D.y) * nSE.y) < 0.05);
  const isJoint = (a: THREE.Vector2, b: THREE.Vector2) => (a.distanceTo(Us) < 0.05 && b.distanceTo(Lb2) < 0.05) || (a.distanceTo(Lb2) < 0.05 && b.distanceTo(Us) < 0.05);
  /** Where L's roof meets U's flank (edge a->b through Us and Lb2): the stretch [from, to] of u that L covers. */
  const flank = (a: THREE.Vector2, b: THREE.Vector2, p: Path): [number, number] =>
    b.distanceTo(Us) < 0.05 ? [0, b.distanceTo(Lb2)] : [p.L - a.distanceTo(Lb2), p.L];
  const annexWalls = (pts: THREE.Vector2[], top: number, roofV: number) => {
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length];
      if (shared(a, b, ring) || isJoint(a, b)) continue;     // against the main block, or L's side against U
      const p = edgePath(a.x, a.y, b.x, b.y);
      if (!onFront(a, b)) {                                    // the fronts are drawn with the SE facade
        if (top === ANNEX_HI_TOP && onSegment(Lb2, a, b)) {    // U's flank: below L's parapet it is inside L
          const [c0, c1] = flank(a, b, p);
          strip(render, p, c0, c1, ANNEX_LO_TOP, top, 0);
          if (c0 > 0.01) strip(render, p, 0, c0, -0.4, top, 0); else strip(render, p, c1, p.L, -0.4, top, 0);
        } else strip(render, p, 0, p.L, -0.4, top, 0);
        ledge(white, p, 0, p.L, top - 0.16, top, -0.05, 0.08, true);
      }
      strip(render, p, 0, p.L, roofV, top, -0.2, -1);           // parapet, inside face
      hband(white, p, 0, p.L, top, -0.2, -0.05, 1);
      colQuad([P3(p, 0, -0.4, 0), P3(p, p.L, -0.4, 0), P3(p, p.L, top, 0), P3(p, 0, top, 0)]);
    }
    poly(terrace, pts, roofV, 1, true);
  };
  /** Flat polygon (floor, ceiling, roof) at height v facing up/down; optionally solid. */
  const poly = (m: THREE.Material, pts: THREE.Vector2[], v: number, up: number, solid = false) => {
    const tris = THREE.ShapeUtils.triangulateShape(pts, []);
    for (const t of tris) {
      const q = t.map((i): V3 => [pts[i].x, g + v, pts[i].y]);
      M.tri(m, q, t.map((i): UV => [pts[i].x, pts[i].y]), [0, up, 0]);
      if (solid) { const i0 = colV.length / 3; for (const p of q) colV.push(...p); colI.push(i0, i0 + 1, i0 + 2); }
    }
  };
  annexWalls(ringU, ANNEX_HI_TOP, ANNEX_HI_TOP - 0.75);
  annexWalls(ringL, ANNEX_LO_TOP, ANNEX_LO_TOP - 0.65);

  // ================================================================ interior (one open showroom: main block + annex)
  poly(inFloor, ring, IN_FLOOR, 1); poly(inFloor, ringU, IN_FLOOR, 1); poly(inFloor, ringL, IN_FLOOR, 1);
  poly(ceil, ring, IN_CEIL, -1); poly(ceil, ringU, IN_CEIL, -1); poly(ceil, ringL, IN_CEIL, -1);
  const inner = (a: THREE.Vector2, b: THREE.Vector2, from = 0, to = -1) => {
    const p = edgePath(a.x, a.y, b.x, b.y);
    strip(inWall, p, from, to < 0 ? p.L : to, IN_FLOOR, IN_CEIL, -0.08, -1);
  };
  // main: the north, prow and SE fronts are glass (ring[0..18]); D-E opens into the annex
  for (let i = 19; i < ring.length; i++) inner(ring[i], ring[(i + 1) % ring.length]);
  for (let i = 0; i < ringU.length; i++) {
    const a = ringU[i], b = ringU[(i + 1) % ringU.length];
    if (onFront(a, b) || shared(a, b, [D, E])) continue;
    if (onSegment(Lb2, a, b)) { const p = edgePath(a.x, a.y, b.x, b.y), [c0, c1] = flank(a, b, p); if (c0 > 0.01) inner(a, b, 0, c0); else inner(a, b, c1, p.L); continue; }
    inner(a, b);
  }
  for (let i = 0; i < ringL.length; i++) {
    const a = ringL[i], b = ringL[(i + 1) % ringL.length];
    if (!onFront(a, b) && !isJoint(a, b)) inner(a, b);
  }
  // partition between the showroom (SE wing, prow, first two north bays) and the unit by the flats' door
  {
    const a = at(15), [bx, bz] = north.pt(northBays[1].u1, -0.36), p = edgePath(a.x, a.y, bx, bz);
    strip(inWall, p, 0, p.L, IN_FLOOR, IN_CEIL, 0.05, 1);
    strip(inWall, p, 0, p.L, IN_FLOOR, IN_CEIL, -0.05, -1);
  }
  // the back-wall logo and a reception desk
  {
    const f = frameAt(se, uD + (uC - uD) * 0.62);
    fquad(sign, f, -1.55, 1.55, 1.85, 2.72, -8.5, [[0, 0], [1, 0], [1, 1], [0, 1]]);
    const d = frameAt(se, uD + 4.2);
    fbox(white, d, -1.1, 1.1, IN_FLOOR, IN_FLOOR + 1.02, -6.9, -6.15, true);
    fbox(bronze, d, -1.15, 1.15, IN_FLOOR + 1.02, IN_FLOOR + 1.07, -6.95, -6.1, true);
  }

  // ================================================================ street: P sign at the angled parking, bollards on the side street
  const drive = world.roads.filter((rd) => rd.drivable && rd.pts.length >= 4);
  const kerbDist = (x: number, z: number) => {
    let best = Infinity;
    for (const rd of drive) {
      for (let i = 0; i + 3 < rd.pts.length; i += 2) {
        const ax = rd.pts[i], az = rd.pts[i + 1], bx = rd.pts[i + 2], bz = rd.pts[i + 3];
        if (Math.min(ax, bx) > x + 30 || Math.max(ax, bx) < x - 30 || Math.min(az, bz) > z + 30 || Math.max(az, bz) < z - 30) continue;
        const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2));
        best = Math.min(best, Math.hypot(x - ax - t * dx, z - az - t * dz) - rd.width / 2);
      }
    }
    return best;
  };
  const kerbW = (p: Path, u: number, back: number) => { for (let w = 0.8; w < 9; w += 0.05) { const [x, z] = p.pt(u, w); if (kerbDist(x, z) < back) return w; } return -1; };
  // Parking in front (DGT ortho 2023, the owner's photo): perpendicular bays between a 1.6 m footway and the lanes,
  // along the whole frontage and on past the prow. Laid at the kerb-side slab's height (which they cover), with a
  // stone kerb towards the footway; solid, so cars can pull in.
  const FOOT = 1.6, BAY_W = 2.5, APRON = 0.19, bayU0 = 0, nBays = Math.floor((uC + 5.6) / BAY_W), bayU1 = bayU0 + nBays * BAY_W + 0.1;
  const bayMat = std({ map: bayTex(), roughness: 0.93, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const roadEdge = (u: number) => kerbW(se, u, 0) - 0.02;
  const lift = (dy: number) => ([x, z]: [number, number]): V3 => [x, terrain.heightAt(x, z) + dy, z];
  const inBays = (x: number, z: number) => {
    const u = (x - Dfar.x) * tSE.x + (z - Dfar.y) * tSE.y, w = (x - Dfar.x) * nSE.x + (z - Dfar.y) * nSE.y;
    return u > bayU0 - 0.4 && u < bayU1 + 0.4 && w > FOOT - 0.4 && w < roadEdge(u) + 0.2;
  };
  {
    const edge = (u: number, k: number, wIn: number) => [se.pt(u, wIn), se.pt(u, k)].map(lift(0));
    let first = true, last: [number, number] = [0, 0];
    for (let i = 0; i <= nBays; i++) {
      const ua = bayU0 + i * BAY_W, ub = i < nBays ? ua + BAY_W : bayU1, ka = roadEdge(ua), kb = roadEdge(ub);
      if (ka < FOOT + 2.5 || kb < FOOT + 2.5) continue;
      const q = [se.pt(ua, FOOT), se.pt(ub, FOOT), se.pt(ub, kb), se.pt(ua, ka)].map(lift(APRON));
      const um = i < nBays ? 1 : 0.04;                     // the last strip is just the closing line
      M.quad(bayMat, q, [[0, 0], [um, 0], [um, 1], [0, 1]], [0, 1, 0]);
      colQuad(q);
      // stone kerb on the footway side: top and face
      const kt = [se.pt(ua, FOOT - 0.12), se.pt(ub, FOOT - 0.12), se.pt(ub, FOOT), se.pt(ua, FOOT)].map(lift(APRON));
      M.quad(marble, kt, [[ua, 0], [ub, 0], [ub, 0.12], [ua, 0.12]], [0, 1, 0]);
      const kf = [se.pt(ua, FOOT - 0.12), se.pt(ub, FOOT - 0.12)], kfq = [...kf.map(lift(-0.03)), ...kf.reverse().map(lift(APRON))];
      M.quad(marble, kfq, [[ua, 0], [ub, 0], [ub, 0.22], [ua, 0.22]], [-nSE.x, 0, -nSE.y]);
      colQuad(kfq);
      // ends of the row: close the gap under the raised bays
      if (first) {
        const [a, b] = edge(ua, ka, FOOT - 0.12), cap = [a, b, [b[0], b[1] + APRON + 0.03, b[2]], [a[0], a[1] + APRON + 0.03, a[2]]] as V3[];
        cap.forEach((p) => (p[1] -= 0.03));
        M.quad(marble, cap, [[0, 0], [ka, 0], [ka, 0.22], [0, 0.22]], [-tSE.x, 0, -tSE.y]);
        colQuad(cap); first = false;
      }
      last = [ub, kb];
    }
    if (!first) {
      const [a, b] = edge(last[0], last[1], FOOT - 0.12), cap = [a, b, [b[0], b[1] + APRON + 0.03, b[2]], [a[0], a[1] + APRON + 0.03, a[2]]] as V3[];
      cap.forEach((p) => (p[1] -= 0.03));
      M.quad(marble, cap, [[0, 0], [last[1], 0], [last[1], 0.22], [0, 0.22]], [tSE.x, 0, tSE.y]);
      colQuad(cap);
    }
  }
  const pole = new THREE.CylinderGeometry(0.038, 0.038, 1, 10), cap = new THREE.SphereGeometry(0.08, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2);
  {
    const u = uC - 1.2, w = FOOT - 0.3;                     // on the footway at the head of the bays
    {
      const [x, z] = se.pt(u, w), y = terrain.heightAt(x, z);
      M.geo(metal, pole, new THREE.Matrix4().compose(new THREE.Vector3(x, y + 1.35, z), new THREE.Quaternion(), new THREE.Vector3(1, 2.7, 1)));
      const f: Frame = { ox: x, oz: z, nx: -tSE.x, nz: -tSE.y, tx: -tSE.y, tz: tSE.x };   // faces traffic from the SW
      const yy = y - g;
      fquad(pSign, f, -0.3, 0.3, yy + 2.05, yy + 2.65, 0.045, [[0, 0], [1, 0], [1, 1], [0, 1]]);
      fquad(metal, f, -0.3, 0.3, yy + 2.05, yy + 2.65, 0.04, undefined, -1);
    }
  }
  const bollards: THREE.Vector3[] = [];
  for (const [p, a, b] of [[north, 0.8, north.L - 0.6], [prow, 0.5, prow.L - 0.5]] as [Path, number, number][]) {
    for (let u = a; u <= b; u += 1.8) {
      const w = kerbW(p, u, 0.42);
      if (w < 0.9 || w > 4.5) continue;
      const [x, z] = p.pt(u, w);
      if (inBays(x, z)) continue;
      bollards.push(new THREE.Vector3(x, terrain.heightAt(x, z) + 0.16, z));
    }
  }
  for (const v of bollards) {
    M.geo(railSolid, new THREE.CylinderGeometry(0.075, 0.085, 0.9, 12), new THREE.Matrix4().makeTranslation(v.x, v.y + 0.45, v.z));
    M.geo(railSolid, cap, new THREE.Matrix4().makeTranslation(v.x, v.y + 0.9, v.z));
    M.geo(white, new THREE.CylinderGeometry(0.079, 0.079, 0.07, 12), new THREE.Matrix4().makeTranslation(v.x, v.y + 0.72, v.z));
    phys.world.createCollider(phys.R.ColliderDesc.cylinder(0.45, 0.085).setTranslation(v.x, v.y + 0.45, v.z));
  }

  // night light thrown in front of the glass (additive, only after dusk): on the footway, then on the bays
  {
    const k = Math.ceil(uC / 1.5), v = (w: number) => (w - 0.12) / 3.28;
    for (let i = 0; i < k; i++) {
      const ua = (uC * i) / k, ub = (uC * (i + 1)) / k;
      for (const [w0, w1, dy] of [[0.12, FOOT - 0.12, 0.025], [FOOT, 3.4, APRON + 0.012]]) {
        const q = [se.pt(ua, w0), se.pt(ub, w0), se.pt(ub, w1), se.pt(ua, w1)].map(lift(dy));
        M.quad(glow, q, [[0, v(w0)], [1, v(w0)], [1, v(w1)], [0, v(w1)]], [0, 1, 0]);
      }
    }
  }

  // main block collider: the outer walls up to the eaves (the generic roof brings its own)
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i], b = ring[(i + 1) % ring.length];
    colQuad([[a.x, g - 0.4, a.y], [b.x, g - 0.4, b.y], [b.x, g + wallH, b.y], [a.x, g + wallH, a.y]]);
  }

  const group = new THREE.Group();
  group.name = 'suldrive';
  const meshes = M.build(group, cast);
  phys.addStaticMesh(new Float32Array(colV), new Uint32Array(colI));

  // ================================================================ the cars on show
  const cars = new THREE.Group();
  cars.name = 'suldrive-cars';
  try {
    // Static cars: a mid-detail shell (57k tris instead of 132k) and the traffic's cheap merged wheels.
    const bodyGeo = buildBodyGeometry(BODY_HI), showGeo = buildBodyGeometry(0.032);
    const wl = wheelPartsLite();
    const byMat = new Map<THREE.Material, THREE.BufferGeometry[]>();
    const push = (mat: THREE.Material, geo: THREE.BufferGeometry) => { let list = byMat.get(mat); if (!list) byMat.set(mat, (list = [])); list.push(geo); };
    const wheel = (mat: THREE.Matrix4, side: number) => {
      for (const [src, mm] of [[wl.tyre, wl.rubber], [wl.alloy, wl.alloyMat], [wl.dark, wl.darkMat]] as [THREE.BufferGeometry, THREE.Material][]) {
        const geo = (src.index ? src.toNonIndexed() : src.clone()).applyMatrix4(mat);
        for (const k of Object.keys(geo.attributes)) if (k !== 'position' && k !== 'normal') geo.deleteAttribute(k);
        if (side < 0) {                     // mirrored: restore the winding
          const P = geo.attributes.position.array as Float32Array, N = geo.attributes.normal.array as Float32Array;
          for (let t = 0; t < P.length; t += 9) for (let c = 0; c < 3; c++) {
            [P[t + 3 + c], P[t + 6 + c]] = [P[t + 6 + c], P[t + 3 + c]];
            [N[t + 3 + c], N[t + 6 + c]] = [N[t + 6 + c], N[t + 3 + c]];
          }
        }
        geo.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(geo.attributes.position.count * 2), 2));
        push(mm, geo);
      }
    };
    const place = (paint: string, u: number, w: number, turn: number) => {
      const vis = buildCarVisual(new THREE.Color(paint), 0), root = vis.body;
      const drop: THREE.Object3D[] = [...vis.wheels];
      root.traverse((o) => { if ((o as THREE.Light).isLight) { drop.push(o); const t = (o as THREE.SpotLight).target; if (t) drop.push(t); } });
      for (const o of drop) o.removeFromParent();
      const f = frameAt(se, u), [x, z] = se.pt(u, w);
      const fx = f.nx * Math.cos(turn) + f.tx * Math.sin(turn), fz = f.nz * Math.cos(turn) + f.tz * Math.sin(turn);
      root.position.set(x, g + IN_FLOOR, z);
      root.rotation.y = Math.atan2(fx, fz);
      root.updateMatrixWorld(true);
      // wheels at rest, fronts turned a little for the display (same layout as the driven car)
      ([[0.8, 1.3, 1], [-0.8, 1.3, -1], [0.8, -1.3, 1], [-0.8, -1.3, -1]] as [number, number, number][]).forEach(([wx, wz, side], i) => {
        const m4 = new THREE.Matrix4().makeTranslation(wx, 0.34, wz)
          .multiply(new THREE.Matrix4().makeRotationY(i < 2 ? 0.28 : 0))
          .multiply(new THREE.Matrix4().makeTranslation(-side * 0.024, 0, 0))
          .multiply(new THREE.Matrix4().makeScale(side, 1, 1));
        wheel(root.matrixWorld.clone().multiply(m4), side);
      });
      root.traverse((o) => {
        const m = o as THREE.Mesh;
        if (!m.isMesh || Array.isArray(m.material)) return;
        if (m.geometry === bodyGeo) {
          const body = new THREE.Mesh(showGeo, m.material);
          m.matrixWorld.decompose(body.position, body.quaternion, body.scale);
          cars.add(body);
          return;
        }
        let geo = m.geometry.clone().applyMatrix4(m.matrixWorld);
        if (geo.index) geo = geo.toNonIndexed();
        for (const k of Object.keys(geo.attributes)) if (k !== 'position' && k !== 'normal' && k !== 'uv') geo.deleteAttribute(k);
        if (!geo.attributes.normal) geo.computeVertexNormals();
        if (!geo.attributes.uv) geo.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(geo.attributes.position.count * 2), 2));
        push(m.material, geo);
      });
    };
    place('#eceae4', uD + (uC - uD) * 0.36, -3.3, 0.62);
    place('#8f1d22', uD + (uC - uD) * 0.8, -3.4, -0.6);
    place('#2e3238', uLH + 0.6, -4.2, 0.5);
    for (const [mat, list] of byMat) {
      const geo = mergeGeometries(list, false);
      if (geo) cars.add(new THREE.Mesh(geo, mat));
    }
    cars.traverse((o) => { o.castShadow = false; o.receiveShadow = false; });
    group.add(cars);
  } catch (e) { console.warn('suldrive: show cars skipped', e); }

  // ================================================================ day/night: the showroom glows after dusk
  const centre = new THREE.Vector3(D.x, g + 6, D.y);
  let lastN = -1;
  const sync = (cam: THREE.Camera) => {
    cars.visible = cam.position.distanceToSquared(centre) < 110 * 110;
    const n = nightUniforms.uNight.value;
    if (Math.abs(n - lastN) < 0.002) return;
    lastN = n;
    glassLit.emissiveIntensity = n * 1.5;
    band.emissiveIntensity = 0.15 + n * 0.95;
    inWall.emissiveIntensity = 0.35 + n * 0.6;
    inFloor.emissiveIntensity = 0.12 + n * 0.3;
    ceil.emissiveIntensity = 1 + n * 1.8;
    sign.emissiveIntensity = 0.3 + n * 0.8;
    glow.opacity = n * 0.55;
    glow.visible = n > 0.02;
  };
  for (const m of meshes) m.onBeforeRender = (_r, _s, cam) => sync(cam);

  bld.shell = true; // buildings.ts: roof only, these walls stand in for the generic ones
  console.info('suldrive: built', { meshes: meshes.length, cars: cars.children.length, bollards: bollards.length, wallH });
  return { group };
}

function insideRing(x: number, z: number, r: THREE.Vector2[]): boolean {
  let inside = false;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
    const a = r[i], b = r[j];
    if (a.y > z !== b.y > z && x < ((b.x - a.x) * (z - a.y)) / (b.y - a.y) + a.x) inside = !inside;
  }
  return inside;
}

function onSegment(q: THREE.Vector2, a: THREE.Vector2, b: THREE.Vector2): boolean {
  const ab = b.clone().sub(a), L = ab.length(), t = q.clone().sub(a).dot(ab) / (L * L);
  if (t < -0.01 || t > 1.01) return false;
  return a.clone().addScaledVector(ab, t).distanceTo(q) < 0.08;
}
