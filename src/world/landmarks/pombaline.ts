// Shared toolkit for the Praça Marquês de Pombal: a facade frame (u along the wall, y up, n out of it), wall
// skins with real openings (reveals, not painted-on windows), stone surrounds, sash / casement joinery with
// glazing bars, panelled doors, shopfronts, iron balconies, Pombaline dormers, hipped tile roofs with canal-tile
// eaves ("beirado"), ridge and hip caps, fire walls and chimneys. Everything is merged per material through
// kit.ts's Batch, in the praça's local frame (x = east along the grid, z = south; see obelisk.ts PRACA).
import * as THREE from 'three';
import { Batch, beam, plasterMat, stoneMat, trs } from './kit';
import { LAMP_GLSL, bindNight } from '../lighting';

export const V3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
export type Mat = THREE.Material;

/** Street lamps light the walls at night (same contract as the generic facades and church.ts). */
export function lit<M extends THREE.MeshStandardMaterial>(m: M): M {
  m.onBeforeCompile = (s) => {
    bindNight(s);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vPwL;')
      .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvPwL = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>\n${LAMP_GLSL}\nvarying vec3 vPwL;`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += lampLight(vPwL) * diffuseColor.rgb;');
  };
  m.customProgramCacheKey = () => 'vila-landmark-lit';
  return m;
}

/** Window glass: dark reflective by day; `warm` panes glow like a lit room at night. */
export function glassMat(warm: boolean, tint = '#6e7d83'): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ color: tint, roughness: 0.07, metalness: 0.7, emissive: warm ? '#ffc27a' : '#000000' });
  if (warm) {
    m.onBeforeCompile = (s) => {
      bindNight(s);
      s.fragmentShader = s.fragmentShader
        .replace('#include <common>', '#include <common>\nuniform float uNight;')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance = emissive * uNight * 0.9;');
    };
    m.customProgramCacheKey = () => 'vila-praca-warmglass';
  }
  return m;
}

/** Same mapping buildings.ts applies to roofs.json colours, so the praça roofs match the rest of the town. */
export function roofColour(hex: string): THREE.Color {
  const c = new THREE.Color(hex), hsl = c.getHSL({ h: 0, s: 0, l: 0 });
  return c.setHSL(THREE.MathUtils.clamp(hsl.h, 0.0, 0.08), Math.min(0.75, hsl.s * 1.25 + 0.05), THREE.MathUtils.clamp(hsl.l * 1.05, 0.25, 0.55));
}

/** Planar roof facet with tile UVs: u along the eaves, v down the slope (1 unit = 2 m, the tile texture's size). */
export function facet(pts: THREE.Vector3[], eaveDir: THREE.Vector3): THREE.BufferGeometry {
  const e = eaveDir.clone().setY(0).normalize();
  const n = new THREE.Vector3().subVectors(pts[1], pts[0]).cross(new THREE.Vector3().subVectors(pts[2], pts[0])).normalize();
  if (n.y < 0) { pts = [...pts].reverse(); n.negate(); }
  const s = new THREE.Vector3().crossVectors(n, e).normalize();
  if (s.y > 0) s.negate();
  const pos: number[] = [], uv: number[] = [];
  for (let i = 1; i < pts.length - 1; i++) for (const p of [pts[0], pts[i], pts[i + 1]]) {
    pos.push(p.x, p.y, p.z); uv.push(p.dot(e) / 2, p.dot(s) / 2);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  return g;
}

/** Half-round ridge/hip tiles between two points. */
export function capTiles(a: THREE.Vector3, b: THREE.Vector3, r = 0.13): THREE.BufferGeometry {
  const g = new THREE.CylinderGeometry(r, r, a.distanceTo(b), 8, 1, true, -Math.PI / 2, Math.PI);
  g.rotateX(-Math.PI / 2);
  const m = new THREE.Matrix4().lookAt(a, b, V3(0, 1, 0));
  m.setPosition(a.clone().add(b).multiplyScalar(0.5));
  return g.applyMatrix4(m);
}

/** Wall above a round-arched opening (opening width w, springing at y=0, up to `top`), extruded `depth` along +z. */
export function spandrel(w: number, top: number, depth: number): THREE.BufferGeometry {
  const r = w / 2, s = new THREE.Shape();
  s.moveTo(-r, 0); s.lineTo(-r, top); s.lineTo(r, top); s.lineTo(r, 0);
  s.absarc(0, 0, r, 0, Math.PI, false);
  return new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 14 });
}

export function textTex(w: number, h: number, draw: (x: CanvasRenderingContext2D) => void): THREE.CanvasTexture {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}

/** Deterministic 0..1 noise for small per-bay variations (paint, which rooms are lit). */
export function rnd(i: number, k = 0): number {
  let h = (i * 374761393 + k * 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

export interface Hole { u0: number; u1: number; y0: number; y1: number; arch?: boolean }

/** The shared palette (RAL 9016 walls, Lioz limestone, RAL 6007 joinery, canal tiles). */
export interface Palette {
  wall: Mat; stone: Mat; quoin: Mat; green: Mat; white: Mat; oxblood: Mat; iron: Mat; dark: Mat;
  glass: Mat; glassLit: Mat; glassAlt: Mat; interior: Mat; grey: Mat; awning: Mat; awningCream: Mat; tileCaps: Mat;
}

export function palette(b: Batch): Palette {
  const p: Palette = {
    wall: lit(plasterMat('#f6f4ee')),
    stone: lit(stoneMat('#f0e8d6')),
    quoin: lit(stoneMat('#ebe1cb', true)),
    green: lit(new THREE.MeshStandardMaterial({ color: '#2c3a2b', roughness: 0.5, metalness: 0.05 })),
    white: lit(new THREE.MeshStandardMaterial({ color: '#eeede7', roughness: 0.45, metalness: 0.02 })),
    oxblood: lit(new THREE.MeshStandardMaterial({ color: '#5b2422', roughness: 0.5, metalness: 0.03 })),
    iron: new THREE.MeshStandardMaterial({ color: '#1c1e1f', roughness: 0.55, metalness: 0.55 }),
    dark: lit(new THREE.MeshStandardMaterial({ color: '#3b3f41', roughness: 0.5, metalness: 0.3 })),
    glass: glassMat(false),
    glassLit: glassMat(true),
    glassAlt: glassMat(false, '#a4adae'),   // net curtains / bright reflections behind some panes
    interior: new THREE.MeshStandardMaterial({ color: '#141516', roughness: 0.95, metalness: 0 }),
    grey: lit(new THREE.MeshStandardMaterial({ color: '#8d9194', roughness: 0.6, metalness: 0.2 })),
    awning: lit(new THREE.MeshStandardMaterial({ color: '#2f5141', roughness: 0.9, metalness: 0, side: THREE.DoubleSide })),
    awningCream: lit(new THREE.MeshStandardMaterial({ color: '#e9e1cc', roughness: 0.9, metalness: 0, side: THREE.DoubleSide })),
    tileCaps: lit(new THREE.MeshStandardMaterial({ color: '#b5674a', roughness: 0.85, metalness: 0 })),
  };
  // Plaster/stone get the kit's procedural textures through world-space UVs (tile sizes in metres).
  b.setUV(p.wall, 3); b.setUV(p.stone, 1.4); b.setUV(p.quoin, 1.8);
  return p;
}

/**
 * A wall face in the praça frame: origin (ox, oz) on the wall plane at u = 0 and the building's ground y0,
 * u along (ux, uz), n = outward normal = (-uz, ux). Boxes are given in (u, y, n) with y from the base.
 */
export class Face {
  readonly rot: number; readonly nx: number; readonly nz: number;
  constructor(readonly b: Batch, readonly ox: number, readonly oz: number, readonly ux: number, readonly uz: number, readonly y0 = 0) {
    this.rot = Math.atan2(-uz, ux); this.nx = -uz; this.nz = ux;
  }
  p(u: number, y: number, n: number): THREE.Vector3 {
    return V3(this.ox + this.ux * u + this.nx * n, this.y0 + y, this.oz + this.uz * u + this.nz * n);
  }
  m(u: number, y: number, n: number, ry = 0, sx = 1, sy = 1, sz = 1, rx = 0, rz = 0): THREE.Matrix4 {
    const q = this.p(u, y, n);
    return trs(q.x, q.y, q.z, this.rot + ry, sx, sy, sz, rx, rz);
  }
  /** Box spanning u ± w/2, y .. y + h, n ± d/2. */
  box(mat: Mat, w: number, h: number, d: number, u: number, y: number, n: number): this {
    if (w <= 0.001 || h <= 0.001 || d <= 0.001) return this;
    this.b.add(mat, new THREE.BoxGeometry(w, h, d), this.m(u, y + h / 2, n));
    return this;
  }
  /** Box between u0..u1, y0..y1, n0..n1. */
  span(mat: Mat, u0: number, u1: number, y0: number, y1: number, n0: number, n1: number): this {
    return this.box(mat, u1 - u0, y1 - y0, n1 - n0, (u0 + u1) / 2, y0, (n0 + n1) / 2);
  }
  add(mat: Mat, g: THREE.BufferGeometry, u: number, y: number, n: number, ry = 0, sx = 1, sy = 1, sz = 1, rx = 0, rz = 0): this {
    this.b.add(mat, g, this.m(u, y, n, ry, sx, sy, sz, rx, rz)); return this;
  }
  beam(mat: Mat, a: [number, number, number], c: [number, number, number], w: number, h = w): this {
    this.b.add(mat, beam(this.p(...a), this.p(...c), w, h)); return this;
  }

  /**
   * Wall skin from n = -t to n = 0 between u0..u1 and y0..y1, leaving the given openings (round-arched ones get
   * their spandrels). The reveal of every opening is this skin's own cut faces.
   */
  skin(mat: Mat, u0: number, u1: number, y0: number, y1: number, t: number, holes: Hole[]) {
    const hs = holes.map((h) => ({ ...h, top: h.y1, spring: h.arch ? h.y1 - (h.u1 - h.u0) / 2 : h.y1 }));
    const ys = new Set<number>([y0, y1]);
    for (const h of hs) { ys.add(Math.max(y0, Math.min(y1, h.y0))); ys.add(Math.max(y0, Math.min(y1, h.top))); }
    const yl = [...ys].sort((a, b) => a - b);
    for (let i = 0; i < yl.length - 1; i++) {
      const ya = yl[i], yb = yl[i + 1];
      if (yb - ya < 0.002) continue;
      const cut = hs.filter((h) => h.y0 <= ya + 1e-4 && h.top >= yb - 1e-4).sort((a, b) => a.u0 - b.u0);
      let u = u0;
      for (const h of cut) { if (h.u0 > u) this.span(mat, u, h.u0, ya, yb, -t, 0); u = Math.max(u, h.u1); }
      if (u < u1) this.span(mat, u, u1, ya, yb, -t, 0);
    }
    for (const h of hs) if (h.arch) {
      const w = h.u1 - h.u0;
      this.add(mat, spandrel(w, w / 2, t), (h.u0 + h.u1) / 2, h.spring, -t);
    }
  }

  /** Flat stone band along the face (plinth, string course), interrupted by openings that cross it. */
  band(mat: Mat, u0: number, u1: number, y0: number, y1: number, proj: number, gaps: [number, number][] = []) {
    let u = u0;
    for (const [a, c] of [...gaps].sort((x, y) => x[0] - y[0])) { if (a > u) this.span(mat, u, a, y0, y1, -0.05, proj); u = Math.max(u, c); }
    if (u < u1) this.span(mat, u, u1, y0, y1, -0.05, proj);
  }

  /**
   * Stone surround of a rectangular opening (u centre, sill y0, width w, height h): jambs and lintel `k` wide and
   * `p` proud, a sill that projects further; optional "ears" (lintel running past the jambs with short drops), as
   * on the Pombaline sacadas.
   */
  surround(mat: Mat, u: number, y0: number, w: number, h: number, k = 0.2, p = 0.05, opts: { sill?: boolean; ears?: boolean; head?: number } = {}) {
    const { sill = true, ears = false, head = 0 } = opts;
    for (const s of [-1, 1]) this.box(mat, k, h + (sill ? 0 : 0), p + 0.05, u + s * (w / 2 + k / 2), y0, p / 2 - 0.025);
    this.box(mat, w + 2 * k, k, p + 0.05, u, y0 + h, p / 2 - 0.025);
    if (sill) {
      this.box(mat, w + 2 * k + 0.12, 0.1, p + 0.11, u, y0 - 0.1, (p + 0.11) / 2 - 0.05);
      this.box(mat, w + 2 * k, 0.06, p + 0.07, u, y0 - 0.16, (p + 0.07) / 2 - 0.05);
    }
    if (ears) for (const s of [-1, 1]) {
      this.box(mat, 0.14, 0.34, p + 0.05, u + s * (w / 2 + k + 0.07), y0 + h - 0.14, p / 2 - 0.025);
    }
    if (head > 0) { // moulded cap over the lintel
      this.box(mat, w + 2 * k + 0.16, 0.07, p + 0.1, u, y0 + h + k, (p + 0.1) / 2 - 0.05);
      this.box(mat, w + 2 * k + 0.26, head, p + 0.14, u, y0 + h + k + 0.07, (p + 0.14) / 2 - 0.05);
    }
  }

  /**
   * Joinery inside an opening (set `inset` behind the face): outer frame, then `sashes` stacked (guillotine) or
   * `leaves` side by side (casement), each divided by glazing bars into cols x rows panes.
   */
  window(frame: Mat, glass: Mat, u: number, y0: number, w: number, h: number,
    o: { inset?: number; leaves?: number; sashes?: number; cols?: number; rows?: number; fw?: number; bar?: number; transom?: number } = {}) {
    const { inset = 0.14, leaves = 1, sashes = 2, cols = 3, rows = 2, fw = 0.07, bar = 0.026, transom = 0 } = o;
    const n = -inset;
    this.box(glass, w, h, 0.02, u, y0, n - 0.03);
    // outer frame
    this.box(frame, w, fw, 0.07, u, y0, n);
    this.box(frame, w, fw, 0.07, u, y0 + h - fw, n);
    for (const s of [-1, 1]) this.box(frame, fw, h, 0.07, u + s * (w / 2 - fw / 2), y0, n);
    const iw = w - 2 * fw, ih = h - 2 * fw, x0 = u - iw / 2, yb = y0 + fw;
    let hTop = ih;
    if (transom > 0) { // fixed fanlight above a transom bar
      const ty = yb + ih - transom;
      this.box(frame, iw, fw, 0.07, u, ty - fw / 2, n);
      for (let k = 1; k < cols; k++) this.box(frame, bar, transom, 0.04, x0 + (k * iw) / cols, ty, n + 0.01);
      hTop = ih - transom - fw / 2;
    }
    if (leaves > 1) { // casement: centre stile, each leaf with its own bars
      const lw = iw / leaves;
      for (let k = 1; k < leaves; k++) this.box(frame, fw * 1.2, hTop, 0.075, x0 + k * lw, yb, n + 0.005);
      for (let l = 0; l < leaves; l++) {
        const lx = x0 + l * lw, c = Math.max(1, Math.round(cols / leaves));
        for (let k = 1; k < c; k++) this.box(frame, bar, hTop, 0.04, lx + (k * lw) / c, yb, n + 0.01);
        for (let k = 1; k < rows; k++) this.box(frame, lw, bar, 0.04, lx + lw / 2, yb + (k * hTop) / rows - bar / 2, n + 0.01);
      }
    } else { // sashes: meeting rails, each sash cols x rows
      const sh = hTop / sashes;
      for (let k = 1; k < sashes; k++) this.box(frame, iw, fw, 0.085, u, yb + k * sh - fw / 2, n + (k % 2 ? 0.012 : 0));
      for (let s = 0; s < sashes; s++) {
        const sy = yb + s * sh;
        for (let k = 1; k < cols; k++) this.box(frame, bar, sh, 0.04, x0 + (k * iw) / cols, sy, n + 0.01);
        for (let k = 1; k < rows; k++) this.box(frame, iw, bar, 0.04, u, sy + (k * sh) / rows - bar / 2, n + 0.01);
      }
    }
  }

  /** Panelled door leaves (raised fielded panels), filling an opening of width w and height h. */
  door(mat: Mat, panel: Mat, u: number, y0: number, w: number, h: number, leaves = 2, inset = 0.16, fan = 0, glass?: Mat) {
    const n = -inset;
    const dh = h - fan;
    this.box(mat, w, dh, 0.06, u, y0, n);
    const lw = w / leaves;
    for (let l = 0; l < leaves; l++) {
      const lu = u - w / 2 + lw * (l + 0.5);
      if (leaves > 1 && l > 0) this.box(panel, 0.04, dh, 0.03, u - w / 2 + lw * l, y0, n + 0.04);
      // two tall panels over a low one
      this.box(panel, lw - 0.24, dh * 0.5, 0.04, lu, y0 + dh * 0.36, n + 0.04);
      this.box(mat, lw - 0.38, dh * 0.5 - 0.14, 0.04, lu, y0 + dh * 0.36 + 0.07, n + 0.065);
      this.box(panel, lw - 0.24, dh * 0.2, 0.04, lu, y0 + 0.12, n + 0.04);
      this.box(mat, lw - 0.38, dh * 0.2 - 0.12, 0.04, lu, y0 + 0.18, n + 0.065);
    }
    if (fan > 0 && glass) { // fanlight over the leaves, with bars
      this.box(mat, w, 0.08, 0.08, u, y0 + dh, n);
      this.box(glass, w, fan, 0.02, u, y0 + dh, n - 0.02);
      for (let k = 1; k < 4; k++) this.box(mat, 0.03, fan, 0.04, u - w / 2 + (k * w) / 4, y0 + dh, n);
    }
  }

  /** Shopfront: slim frames, a kick panel, a glazed door to one side and a transom. */
  shopfront(frame: Mat, glass: Mat, u: number, y0: number, w: number, h: number, inset = 0.12, doorSide = -1) {
    const n = -inset;
    this.box(glass, w, h, 0.02, u, y0, n - 0.03);
    this.box(frame, w, 0.5, 0.06, u, y0, n);                          // kick panel
    this.box(frame, w, 0.06, 0.07, u, y0 + h - 0.06, n);
    this.box(frame, w, 0.06, 0.07, u, y0 + h - 0.62, n);             // transom
    for (const s of [-1, 1]) this.box(frame, 0.06, h, 0.07, u + s * (w / 2 - 0.03), y0, n);
    if (w > 1.5) { // door
      const du = u + doorSide * (w / 2 - 0.5);
      this.box(frame, 0.06, h - 0.62, 0.07, du - doorSide * 0.45, y0, n);
      this.box(glass, 0.86, h - 0.68, 0.02, du, y0, n + 0.02);
      this.box(frame, 0.02, 0.5, 0.05, du - doorSide * 0.32, y0 + 0.95, n + 0.05); // handle
    }
  }

  /** Iron balcony on a stone slab in front of a French window (u, floor y, width w). */
  balcony(stone: Mat, iron: Mat, u: number, y: number, w: number, depth = 0.42, belly = false) {
    const W = w + 0.3;
    this.box(stone, W, 0.12, depth + 0.05, u, y - 0.12, depth / 2 - 0.02);
    this.box(stone, W - 0.08, 0.06, depth - 0.02, u, y - 0.18, depth / 2 - 0.04);
    for (let k = 0; k < 3; k++) this.box(stone, 0.12, 0.12, depth - 0.1, u + (k - 1) * (W / 2 - 0.12), y - 0.3, depth / 2 - 0.08); // corbels
    const H = 0.95, d = depth - 0.06, bulge = belly ? 0.1 : 0;
    // top + bottom rails: front and returns
    for (const yy of [y + 0.08, y + H]) {
      this.box(iron, W - 0.06, 0.035, 0.035, u, yy, d + (yy > y + 0.5 ? bulge : 0));
      for (const s of [-1, 1]) this.beam(iron, [u + s * (W / 2 - 0.03), yy + 0.02, 0.02], [u + s * (W / 2 - 0.03), yy + 0.02, d + (yy > y + 0.5 ? bulge : 0)], 0.03);
    }
    const nb = Math.round((W - 0.06) / 0.12);
    for (let k = 0; k <= nb; k++) {
      const x = u - (W - 0.06) / 2 + (k * (W - 0.06)) / nb;
      if (belly) { this.beam(iron, [x, y + 0.08, d], [x, y + 0.5, d + bulge * 1.3], 0.018); this.beam(iron, [x, y + 0.5, d + bulge * 1.3], [x, y + H, d + bulge], 0.018); }
      else this.box(iron, 0.018, H - 0.08, 0.018, x, y + 0.08, d);
    }
    for (const s of [-1, 1]) for (let k = 1; k < 4; k++) this.box(iron, 0.018, H - 0.08, 0.018, u + s * (W / 2 - 0.03), y + 0.08, (k * d) / 4);
    // a band of small scrolls under the top rail
    for (let k = 0; k < nb; k += 2) {
      const x = u - (W - 0.06) / 2 + ((k + 1) * (W - 0.06)) / nb;
      this.add(iron, new THREE.TorusGeometry(0.05, 0.008, 4, 10), x, y + H - 0.1, d + bulge);
    }
  }

  /** Café awning (fabric) over an opening: from the wall at height y, projecting `out`, with a valance. */
  awning(mat: Mat, iron: Mat, u: number, y: number, w: number, out = 1.6, drop = 0.55) {
    const a = this.p(u, y, 0.05), c = this.p(u, y - drop, out);
    const len = a.distanceTo(c), ang = Math.atan2(drop, out);
    this.add(mat, new THREE.BoxGeometry(w, 0.02, len), u, y - drop / 2, out / 2 + 0.03, 0, 1, 1, 1, ang);
    this.box(mat, w, 0.24, 0.02, u, y - drop - 0.24, out + 0.02);
    for (const s of [-1, 1]) this.beam(iron, [u + s * (w / 2 - 0.05), y - 0.05, 0.02], [u + s * (w / 2 - 0.05), y - drop, out], 0.025);
    this.box(iron, w + 0.06, 0.07, 0.07, u, y - 0.04, 0.05);
  }
}

/** Roof geometry helpers on a Face: a range from the wall plane (n = 0) back to n = -D. */
export interface RoofOpts {
  u0: number; u1: number; D: number; eave: number; ridge: number;
  hipL?: boolean; hipR?: boolean; over?: number; overEnd?: number;
  roof: Mat; caps?: Mat; gable?: Mat; beirado?: boolean;
}

/** Height of the front slope at depth d (metres behind the wall plane). */
export function slopeAt(o: RoofOpts, d: number): number {
  const half = o.D / 2;
  return o.eave + (o.ridge - o.eave) * Math.min(1, d / half);
}

/**
 * Hipped (or gabled where an end abuts a neighbour) roof over a rectangular range, tiles on all slopes, half-round
 * cap tiles on the ridge and hips, and a scalloped canal-tile eave along the free edges.
 */
export function rangeRoof(F: Face, o: RoofOpts) {
  const over = o.over ?? 0.42, oe = o.overEnd ?? over;
  const { u0, u1, D, eave, ridge } = o;
  const hipL = o.hipL ?? true, hipR = o.hipR ?? true;
  const half = D / 2, k = (ridge - eave) / half;            // rise per metre
  const ye = eave - over * k;                               // eave line lowered by the overhang
  const nF = over, nB = -D - over, nM = -half;
  const uL = u0 - (hipL ? oe : 0), uR = u1 + (hipR ? oe : 0);
  const rL = hipL ? u0 + half : u0, rR = hipR ? u1 - half : u1;
  const P = (u: number, y: number, n: number) => F.p(u, y, n);
  const eaveDir = P(1, 0, 0).sub(P(0, 0, 0));
  const b = F.b;
  // front and back slopes
  b.add(o.roof, facet([P(uL, ye, nF), P(uR, ye, nF), P(rR, ridge, nM), P(rL, ridge, nM)], eaveDir));
  b.add(o.roof, facet([P(uR, ye, nB), P(uL, ye, nB), P(rL, ridge, nM), P(rR, ridge, nM)], eaveDir));
  const endDir = P(0, 0, 1).sub(P(0, 0, 0));
  if (hipL) b.add(o.roof, facet([P(uL, ye, nB), P(uL, ye, nF), P(rL, ridge, nM)], endDir));
  else { // gable wall closing the end
    const sh = new THREE.Shape([new THREE.Vector2(-D, 0), new THREE.Vector2(0, 0), new THREE.Vector2(-half, ridge - eave)]);
    F.add(o.gable ?? o.roof, new THREE.ExtrudeGeometry(sh, { depth: 0.3, bevelEnabled: false }), u0 + 0.3, eave - 0.01, 0, -Math.PI / 2);
  }
  if (hipR) b.add(o.roof, facet([P(uR, ye, nF), P(uR, ye, nB), P(rR, ridge, nM)], endDir));
  else {
    const sh = new THREE.Shape([new THREE.Vector2(-D, 0), new THREE.Vector2(0, 0), new THREE.Vector2(-half, ridge - eave)]);
    F.add(o.gable ?? o.roof, new THREE.ExtrudeGeometry(sh, { depth: 0.3, bevelEnabled: false }), u1, eave - 0.01, 0, -Math.PI / 2);
  }
  // under-eave soffit (so the overhang reads from below)
  F.span(o.caps ?? o.roof, uL, uR, ye - 0.06, ye - 0.01, -0.05, nF);
  const caps = o.caps ?? o.roof;
  b.add(caps, capTiles(P(rL, ridge + 0.03, nM), P(rR, ridge + 0.03, nM), 0.13));
  if (hipL) for (const nn of [nF, nB]) b.add(caps, capTiles(P(uL, ye + 0.05, nn), P(rL, ridge + 0.03, nM), 0.12));
  if (hipR) for (const nn of [nF, nB]) b.add(caps, capTiles(P(uR, ye + 0.05, nn), P(rR, ridge + 0.03, nM), 0.12));
  if (o.beirado !== false) {
    beirado(F, caps, uL, uR, ye, nF, 1, k);
    beirado(F, caps, uR, uL, ye, nB, -1, k);
  }
  return { k, ye };
}

/**
 * Canal-tile eave: the round ends of the cover tiles ("capas") in a row along the eave from ua to ub at height y,
 * outer edge at n, pointing out along `dir` (+1 = +n), sloped with the roof (rise k per metre).
 */
export function beirado(F: Face, mat: Mat, ua: number, ub: number, y: number, n: number, dir: number, k: number) {
  const step = 0.23, lo = Math.min(ua, ub) + 0.12, hi = Math.max(ua, ub) - 0.12;
  const tilt = Math.atan(k);
  const g = new THREE.CylinderGeometry(0.085, 0.1, 0.42, 6, 1, true, -Math.PI / 2, Math.PI);
  g.rotateX(-Math.PI / 2);                       // axis along z (n), arc on top
  for (let u = lo; u <= hi; u += step) {
    F.add(mat, g, u, y + 0.04 + 0.12 * k, n - dir * 0.16, dir > 0 ? 0 : Math.PI, 1, 1, 1, tilt);
  }
  // a second, inner course (the "beirado duplo" of the Pombaline houses)
  F.span(mat, Math.min(ua, ub) + 0.05, Math.max(ua, ub) - 0.05, y - 0.04, y + 0.02, dir > 0 ? n - 0.42 : n, dir > 0 ? n : n + 0.42);
}

/** Moulded cornice under the eave: three stepped courses along a face from u0 to u1 (top at y). */
export function cornice(F: Face, mat: Mat, u0: number, u1: number, y: number, ext = 0) {
  const steps: [number, number, number][] = [[y - 0.5, 0.14, 0.05], [y - 0.36, 0.12, 0.12], [y - 0.24, 0.1, 0.2], [y - 0.14, 0.14, 0.3]];
  for (const [yy, h, p] of steps) F.span(mat, u0 - ext * p, u1 + ext * p, yy, yy + h, -0.05, p);
}

/**
 * Pombaline dormer ("água-furtada") on the front slope at u: white cheeks and front, a two-leaf window with small
 * panes in a stone frame, its own little hipped tile roof. `ro` describes the main roof (for where it sits).
 */
export function pombDormer(F: Face, pal: Palette, ro: RoofOpts, roofMat: Mat, u: number, o: { w?: number; frame?: Mat; finial?: boolean } = {}) {
  // As on the praça's houses (Commons c013, c022): a white front under a small triangular pediment, the tile roof
  // running back on two slopes until its ridge dies into the main roof, a two-leaf window with small panes.
  const w = o.w ?? 1.6, frame = o.frame ?? pal.white;
  const half = ro.D / 2, k = (ro.ridge - ro.eave) / half;
  const nf = -0.55;                                    // front face sits a little behind the eave
  const yb = slopeAt(ro, -nf) - 0.05;                  // where the front meets the slope
  const top = yb + 1.6;                                // dormer eave
  const ov = 0.16, dr = (w / 2 + ov) * 0.62;           // pediment rise (~32 degrees)
  const nb = -Math.min(half - 0.1, (top + dr + 0.12 - ro.eave) / k); // ridge meets the main slope there
  // body (cheeks + front); the cheeks die into the slope
  F.span(pal.wall, u - w / 2, u + w / 2, yb - 0.4, top, nb, nf);
  F.span(pal.stone, u - w / 2 - 0.04, u + w / 2 + 0.04, yb - 0.1, yb + 0.06, nf - 0.02, nf + 0.06);   // sill course
  // window: casement, 2 leaves x 3 rows, stone frame
  const ww = 0.9, wh = 1.05, wy = yb + 0.18;
  F.window(frame, rnd(Math.round(u * 31), 4) < 0.3 ? pal.glassLit : pal.glass, u, wy, ww, wh, { inset: -(nf + 0.05), leaves: 2, cols: 2, rows: 3, sashes: 1 });
  F.span(pal.stone, u - ww / 2 - 0.12, u - ww / 2, wy, wy + wh, nf - 0.02, nf + 0.12);
  F.span(pal.stone, u + ww / 2, u + ww / 2 + 0.12, wy, wy + wh, nf - 0.02, nf + 0.12);
  F.span(pal.stone, u - ww / 2 - 0.12, u + ww / 2 + 0.12, wy + wh, wy + wh + 0.12, nf - 0.02, nf + 0.12);
  // entablature + pediment (tympanum, raking cornices)
  F.span(pal.wall, u - w / 2 - 0.1, u + w / 2 + 0.1, top - 0.16, top - 0.06, nb, nf + 0.1);
  F.span(pal.wall, u - w / 2 - 0.14, u + w / 2 + 0.14, top - 0.06, top, nb, nf + 0.14);
  const tym = new THREE.Shape([new THREE.Vector2(-w / 2 - 0.05, 0), new THREE.Vector2(w / 2 + 0.05, 0), new THREE.Vector2(0, dr - 0.04)]);
  F.add(pal.wall, new THREE.ExtrudeGeometry(tym, { depth: 0.3, bevelEnabled: false }), u, top, nf - 0.2);
  for (const sgn of [-1, 1]) F.beam(pal.wall, [u + sgn * (w / 2 + ov), top + 0.02, nf + 0.13], [u, top + dr + 0.06, nf + 0.13], 0.14, 0.13);
  // roof: two slopes from the cheeks to a ridge running back into the main roof
  const P = (uu: number, y: number, n: number) => F.p(uu, y, n);
  const ul = u - w / 2 - ov, ur = u + w / 2 + ov, nfo = nf + 0.12;
  const sd = P(0, 0, 1).sub(P(0, 0, 0));
  F.b.add(roofMat, facet([P(ul, top, nfo), P(ul, top, nb), P(u, top + dr, nb), P(u, top + dr, nfo)], sd));
  F.b.add(roofMat, facet([P(ur, top, nb), P(ur, top, nfo), P(u, top + dr, nfo), P(u, top + dr, nb)], sd));
  const caps = ro.caps ?? pal.tileCaps;
  F.b.add(caps, capTiles(P(u, top + dr + 0.03, nfo), P(u, top + dr + 0.03, nb), 0.08));
  const tilt = Math.atan(dr / (w / 2 + ov));
  const g = new THREE.CylinderGeometry(0.07, 0.085, 0.34, 6, 1, true, -Math.PI / 2, Math.PI);
  g.rotateX(-Math.PI / 2);
  for (let n = nfo - 0.12; n > nb + 0.15; n -= 0.21) {
    F.add(caps, g, ul + 0.14, top + 0.06, n, -Math.PI / 2, 1, 1, 1, tilt);
    F.add(caps, g, ur - 0.14, top + 0.06, n, Math.PI / 2, 1, 1, 1, tilt);
  }
  if (o.finial) F.add(pal.stone, new THREE.ConeGeometry(0.07, 0.4, 6), u, top + dr + 0.25, nf + 0.1);
}

/** Rendered chimney stack with a capped top (u, n on the roof, from base y to top). */
export function chimney(F: Face, pal: Palette, u: number, n: number, y0: number, top: number, w = 0.75, d = 0.55) {
  F.box(pal.wall, w, top - y0, d, u, y0, n);
  F.box(pal.wall, w + 0.12, 0.08, d + 0.12, u, top, n);
  for (const s of [-1, 1]) F.box(pal.wall, 0.12, 0.32, d, u + s * (w / 2 - 0.06), top + 0.08, n);
  F.box(pal.wall, w + 0.1, 0.07, d + 0.1, u, top + 0.4, n);
}
