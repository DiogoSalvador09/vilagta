// Facade toolkit for the civic landmarks (civic.ts, civic2.ts): local frames on real OSM edges, facade
// pieces (windows, doors, bands, pilasters, lettering) laid out in metres along a wall, and colliders.
//
// A frame `Fr` sits on a wall edge: s runs along the wall (a -> b), o is the distance out of the wall
// (the frame's normal n), y is height. Boxes and planes placed through a frame follow the wall's angle.
import * as THREE from 'three';
import { withShopInteriors } from '../shopGlass';
import type { Terrain } from '../ground';
import type { Physics } from '../../sim/physics';
import { Batch, prism, trs, paintMat as kPaint, plasterMat as kPlaster, stoneMat as kStone, tileMat as kTile } from './kit';

// ---------- shared materials: one instance per (kind, arguments), so every civic building merges into the same batch
const matCache = new Map<string, THREE.Material>();
function memo<A extends unknown[], R extends THREE.Material>(kind: string, f: (...a: A) => R): (...a: A) => R {
  return (...a: A): R => {
    const k = kind + JSON.stringify(a);
    let m = matCache.get(k) as R | undefined;
    if (!m) { m = f(...a); matCache.set(k, m); }
    return m;
  };
}
export const paintMat = memo('paint', kPaint);
export const plasterMat = memo('plaster', kPlaster);
export const stoneMat = memo('stone', kStone);
export const tileMat = memo('tile', kTile);

export type P = [number, number];

export class Fr {
  readonly ox: number; readonly oz: number; readonly tx: number; readonly tz: number;
  /** ks, ko: metres per frame unit along t and n (1 = true size; a landmark drawn larger than its footprint). */
  constructor(ox: number, oz: number, tx: number, tz: number, readonly ks = 1, readonly ko = 1) {
    const l = Math.hypot(tx, tz);
    this.ox = ox; this.oz = oz; this.tx = tx / l; this.tz = tz / l;
  }
  /** Frame on edge a -> b; n = right-hand normal (-t.z, t.x). */
  static on(a: P, b: P): Fr { return new Fr(a[0], a[1], b[0] - a[0], b[1] - a[1]); }
  /** Frame on edge a -> b with n pointing away from `inside`; if that needs flipping it runs b -> a (origin b). */
  static out(a: P, b: P, inside: P): Fr {
    const f = Fr.on(a, b);
    const d = (inside[0] - a[0]) * f.nx + (inside[1] - a[1]) * f.nz;
    return d > 0 ? Fr.on(b, a) : f;
  }
  get nx() { return -this.tz; }
  get nz() { return this.tx; }
  /** Box rotation: local x -> t, local z -> n. */
  get rot() { return Math.atan2(-this.tz, this.tx); }
  /** Plane rotation facing +n. */
  get face() { return Math.atan2(this.nx, this.nz); }
  W(s: number, o: number): P { s *= this.ks; o *= this.ko; return [this.ox + this.tx * s + this.nx * o, this.oz + this.tz * s + this.nz * o]; }
  /** Sub-frame at (s, o) of this one, turned by `turn` quarter turns (1 = t' along n, n' along -t). */
  sub(s: number, o: number, turn = 0): Fr {
    const [x, z] = this.W(s, o);
    let tx = this.tx, tz = this.tz;
    const q = ((turn % 4) + 4) % 4;
    for (let i = 0; i < q; i++) { const ntx = -tz, ntz = tx; tx = ntx; tz = ntz; }
    return q % 2 ? new Fr(x, z, tx, tz, this.ko, this.ks) : new Fr(x, z, tx, tz, this.ks, this.ko);
  }
  len(b: P): number { return Math.hypot(b[0] - this.ox, b[1] - this.oz); }
}

export function textTex(w: number, h: number, draw: (x: CanvasRenderingContext2D) => void): THREE.CanvasTexture {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}

/** Transparent lettering texture (one or more lines) for a w x h m sign. */
export function letters(text: string | string[], opt: { color: string; font: string; px?: number; w?: number; h?: number; spacing?: number; shadow?: string }): THREE.CanvasTexture {
  const lines = Array.isArray(text) ? text : [text];
  const W = opt.w ?? 1024, H = opt.h ?? 128 * lines.length, px = opt.px ?? Math.floor((H / lines.length) * 0.72);
  return textTex(W, H, (x) => {
    x.clearRect(0, 0, W, H);
    if (opt.spacing) (x as unknown as { letterSpacing: string }).letterSpacing = `${opt.spacing}px`;
    x.font = `${opt.font.replace('{px}', String(px))}`;
    const widest = Math.max(...lines.map((l) => x.measureText(l).width));
    if (widest > W * 0.96) x.font = `${opt.font.replace('{px}', String(Math.floor((px * W * 0.96) / widest)))}`;
    x.textAlign = 'center'; x.textBaseline = 'middle';
    lines.forEach((l, i) => {
      const y = (H / lines.length) * (i + 0.55);
      if (opt.shadow) { x.fillStyle = opt.shadow; x.fillText(l, W / 2 + 2, y + 3); }
      x.fillStyle = opt.color; x.fillText(l, W / 2, y);
    });
  });
}

export interface WinStyle {
  frame: THREE.Material; glass: THREE.Material;
  cols?: number; rows?: number;          // panes (mullions = cols-1, transoms = rows-1)
  ft?: number;                            // frame bar width
  surround?: THREE.Material; sw?: number; sp?: number;   // moulded surround: width, projection
  sill?: THREE.Material;
  arch?: boolean;                         // semicircular head (radius w/2) on top of h
  blind?: THREE.Material; blindFrac?: number; // roller blind / shutter pulled down this fraction
  reveal?: THREE.Material;               // dark reveal behind the frame (fakes depth)
}

/** Collects geometry (Batch), loose meshes (signs) and colliders for one landmark group. */
export class CB {
  readonly extras: THREE.Object3D[] = [];
  /** Second batch for see-through parts (mesh fences) that should not cast shadows. */
  readonly nb = new Batch();
  constructor(readonly terrain: Terrain, readonly phys: Physics | null, readonly b = new Batch()) {}

  /** A vertical see-through panel (mesh fence) along s0..s1 of the frame, batched without shadows. */
  panel(mat: THREE.Material, F: Fr, s0: number, s1: number, y0: number, y1: number): this {
    const [x, z] = F.W((s0 + s1) / 2, 0);
    this.nb.add(mat, new THREE.PlaneGeometry(Math.abs(s1 - s0) * F.ks, y1 - y0), trs(x, (y0 + y1) / 2, z, F.rot));
    return this;
  }

  ground(p: P): number { return this.terrain.heightAt(p[0], p[1]); }
  /** Lowest terrain under a set of points (so nothing floats on a slope). */
  base(pts: P[]): number { return Math.min(...pts.map((p) => this.ground(p))); }

  box(mat: THREE.Material, F: Fr, s0: number, s1: number, o0: number, o1: number, y0: number, y1: number): this {
    const [x, z] = F.W((s0 + s1) / 2, (o0 + o1) / 2);
    this.b.box(mat, Math.abs(s1 - s0) * F.ks, y1 - y0, Math.abs(o1 - o0) * F.ko, x, y0, z, F.rot);
    return this;
  }
  cyl(mat: THREE.Material, F: Fr, s: number, o: number, r0: number, r1: number, y0: number, y1: number, seg = 12): this {
    const [x, z] = F.W(s, o);
    this.b.cyl(mat, r1, r0, y1 - y0, x, y0, z, seg);
    return this;
  }
  /** A geometry modelled in the frame's local axes (x along s, z along o), placed at (s, o, y). */
  geo(mat: THREE.Material, g: THREE.BufferGeometry, F: Fr, s: number, o: number, y: number, extraRot = 0, sx = 1, sy = 1, sz = 1): this {
    const [x, z] = F.W(s, o);
    this.b.add(mat, g, trs(x, y, z, F.rot + extraRot, sx * F.ks, sy, sz * F.ko));
    return this;
  }
  /** A flat sign/lettering plane on the wall, facing out (+n), centred at (s, y). */
  plane(map: THREE.Texture | THREE.Material, F: Fr, s: number, o: number, y: number, w: number, h: number, opts: { transparent?: boolean; back?: boolean } = {}): THREE.Mesh {
    const mat = map instanceof THREE.Material ? map : new THREE.MeshStandardMaterial({ map, transparent: !!opts.transparent, alphaTest: opts.transparent ? 0.35 : 0, roughness: 0.6, metalness: 0.05 });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w * F.ks, h), mat);
    const [x, z] = F.W(s, o);
    m.position.set(x, y, z); m.rotation.y = F.face + (opts.back ? Math.PI : 0);
    this.extras.push(m);
    return m;
  }
  /** Rotated cuboid collider on frame coordinates. */
  solid(F: Fr, s0: number, s1: number, o0: number, o1: number, y0: number, y1: number): void {
    if (!this.phys) return;
    const R = this.phys.R, [x, z] = F.W((s0 + s1) / 2, (o0 + o1) / 2);
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, F.rot, 0));
    this.phys.world.createCollider(R.ColliderDesc.cuboid(Math.abs(s1 - s0) * F.ks / 2, (y1 - y0) / 2, Math.abs(o1 - o0) * F.ko / 2)
      .setTranslation(x, (y0 + y1) / 2, z).setRotation({ x: q.x, y: q.y, z: q.z, w: q.w }));
  }
  /** Extruded footprint (world x/z ring) between y0 and y1, drawn and (optionally) collided as a trimesh. */
  mass(mat: THREE.Material, pts: P[], y0: number, y1: number, collide = true): this {
    const flat = pts.flatMap((p) => p);
    const g = prism(flat, y0, y1);
    this.b.add(mat, g);
    if (collide && this.phys) {
      const pos = g.attributes.position.array as Float32Array;
      const idx = g.index ? Uint32Array.from(g.index.array as ArrayLike<number>) : Uint32Array.from({ length: pos.length / 3 }, (_, i) => i);
      this.phys.addStaticMesh(Float32Array.from(pos), idx);
    }
    return this;
  }

  /** A window (or glazed door) on the wall of frame F: bottom-left at (s - w/2, y), size w x h, flush on o = 0. */
  win(F: Fr, s: number, y: number, w: number, h: number, st: WinStyle): this {
    const ft = st.ft ?? 0.07, s0 = s - w / 2, s1 = s + w / 2;
    const top = y + h;
    if (st.reveal) this.box(st.reveal, F, s0, s1, 0, 0.015, y, top);
    if (st.surround) {
      const sw = st.sw ?? 0.14, sp = st.sp ?? 0.05;
      this.box(st.surround, F, s0 - sw, s0, 0, sp, y - (st.sill ? 0 : sw), top + sw);
      this.box(st.surround, F, s1, s1 + sw, 0, sp, y - (st.sill ? 0 : sw), top + sw);
      if (!st.arch) this.box(st.surround, F, s0 - sw, s1 + sw, 0, sp, top, top + sw);
      if (!st.sill) this.box(st.surround, F, s0 - sw, s1 + sw, 0, sp, y - sw, y);
    }
    if (st.sill) this.box(st.sill, F, s0 - 0.08, s1 + 0.08, 0, 0.12, y - 0.07, y);
    const blind = st.blind && st.blindFrac ? h * st.blindFrac : 0;
    this.box(st.glass, F, s0, s1, 0.005, 0.03, y, top - blind);
    if (blind) {
      this.box(st.blind!, F, s0, s1, 0.005, 0.035, top - blind, top);
      for (let yy = top - blind + 0.06; yy < top; yy += 0.06) this.box(st.blind!, F, s0, s1, 0.035, 0.04, yy, yy + 0.012);
    }
    // frame
    this.box(st.frame, F, s0, s0 + ft, 0, 0.07, y, top);
    this.box(st.frame, F, s1 - ft, s1, 0, 0.07, y, top);
    this.box(st.frame, F, s0, s1, 0, 0.07, y, y + ft);
    if (!st.arch) this.box(st.frame, F, s0, s1, 0, 0.07, top - ft, top);
    const cols = st.cols ?? 2, rows = st.rows ?? 1, mb = ft * 0.6;
    for (let i = 1; i < cols; i++) { const ss = s0 + (w * i) / cols; this.box(st.frame, F, ss - mb / 2, ss + mb / 2, 0, 0.06, y, top - blind); }
    for (let j = 1; j < rows; j++) { const yy = y + (h * j) / rows; if (yy < top - blind) this.box(st.frame, F, s0, s1, 0, 0.06, yy - mb / 2, yy + mb / 2); }
    if (st.arch) this.archHead(F, s, top, w / 2, st, ft);
    return this;
  }

  /** Semicircular fanlight on top of a window: glass half-disc, frame ring, radial glazing bars, surround ring. */
  private archHead(F: Fr, s: number, y: number, r: number, st: WinStyle, ft: number) {
    const disc = new THREE.CircleGeometry(r, 24, 0, Math.PI); // in the local xy plane, facing +z
    this.geo(st.glass, disc, F, s, 0.03, y);
    const ring = new THREE.RingGeometry(r - ft, r, 24, 1, 0, Math.PI);
    this.geo(st.frame, ring, F, s, 0.07, y);
    this.geo(st.frame, new THREE.RingGeometry(r - ft, r, 24, 1, 0, Math.PI), F, s, 0.04, y);
    const n = st.cols && st.cols > 1 ? st.cols : 3;
    for (let i = 1; i < n; i++) {
      const a = (Math.PI * i) / n;
      const bar = new THREE.BoxGeometry(ft * 0.6, r, 0.05); bar.translate(0, r / 2, 0); bar.rotateZ(a - Math.PI / 2);
      this.geo(st.frame, bar, F, s, 0.05, y);
    }
    if (st.surround) {
      const sw = st.sw ?? 0.14;
      const ring2 = new THREE.RingGeometry(r, r + sw, 24, 1, 0, Math.PI);
      this.geo(st.surround, ring2, F, s, st.sp ?? 0.05, y);
    }
  }

  /** Horizontal band (cornice, string course, plinth) along s0..s1. */
  band(mat: THREE.Material, F: Fr, s0: number, s1: number, y0: number, y1: number, proud: number, back = 0): this {
    return this.box(mat, F, s0, s1, -back, proud, y0, y1);
  }

  /** Commit: merge the batch into a group with the extras. */
  build(name: string): THREE.Group {
    const grp = this.b.build(name);
    const see = this.nb.build(name + '-fences', false);
    for (const m of see.children) m.receiveShadow = false;
    grp.add(see);
    for (const e of this.extras) { e.castShadow = false; e.receiveShadow = true; grp.add(e); }
    return grp;
  }
}

/** Glass shared by the civic buildings. */
/** (Ground-floor glass at a real shop's front shows the shop inside: shopGlass.ts.) */
export const glassMat = memo('glass', (color: string = '#26343d') => withShopInteriors(new THREE.MeshStandardMaterial({ color, roughness: 0.08, metalness: 0.35 })));

/** Large stack-bonded stone cladding panels (tile = 2 x 2 panels of `pw` x `ph` m); returns material + tile size. */
let panelTex: THREE.Texture | null = null;
export const panelMat = memo('panel', panelMat_);
function panelMat_(color: THREE.ColorRepresentation): THREE.MeshStandardMaterial {
  if (!panelTex) {
    const S = 256;
    panelTex = textTex(S, S, (x) => {
      x.fillStyle = '#e9e5dc'; x.fillRect(0, 0, S, S);
      let seed = 7; const r = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
      for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) {
        const v = 226 + r() * 22;
        x.fillStyle = `rgb(${v},${v - 3},${v - 9})`; x.fillRect(i * 128 + 2, j * 128 + 2, 124, 124);
        for (let k = 0; k < 90; k++) { const g = v - 10 + r() * 20; x.fillStyle = `rgba(${g},${g - 4},${g - 12},0.35)`; x.fillRect(i * 128 + r() * 124, j * 128 + r() * 124, 2 + r() * 10, 1 + r() * 3); }
        // rain streaks down from the top joint
        for (let k = 0; k < 4; k++) { const sx = i * 128 + r() * 124; const g = x.createLinearGradient(0, j * 128, 0, j * 128 + 60 + r() * 60); g.addColorStop(0, 'rgba(120,115,100,0.22)'); g.addColorStop(1, 'rgba(120,115,100,0)'); x.fillStyle = g; x.fillRect(sx, j * 128, 2 + r() * 5, 128); }
      }
      x.fillStyle = 'rgba(110,104,92,0.9)';
      for (const k of [0, 128]) { x.fillRect(k, 0, 2, S); x.fillRect(0, k, S, 2); }
    });
    panelTex.wrapS = panelTex.wrapT = THREE.RepeatWrapping;
    panelTex.colorSpace = THREE.SRGBColorSpace;
  }
  return new THREE.MeshStandardMaterial({ color, map: panelTex, roughness: 0.78, metalness: 0 });
}

/** Small square glass mosaic tiles (the Glória's dark green ground floor). */
export const mosaicMat = memo('mosaic', mosaicMat_);
function mosaicMat_(color: THREE.ColorRepresentation): THREE.MeshStandardMaterial {
  const S = 128;
  const t = textTex(S, S, (x) => {
    x.fillStyle = '#5a5a5a'; x.fillRect(0, 0, S, S);
    let seed = 3; const r = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 16; i++) for (let j = 0; j < 16; j++) { const v = 150 + r() * 90; x.fillStyle = `rgb(${v},${v},${v})`; x.fillRect(i * 8 + 1, j * 8 + 1, 7, 7); }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return new THREE.MeshStandardMaterial({ color, map: t, roughness: 0.3, metalness: 0.1 });
}

/** Horizontal rustication grooves (rendered plinths): stripes every 0.45 m (tile 0.9 m). */
export const rusticMat = memo('rustic', rusticMat_);
function rusticMat_(color: THREE.ColorRepresentation): THREE.MeshStandardMaterial {
  const S = 128;
  const t = textTex(S, S, (x) => {
    x.fillStyle = '#f2f2f2'; x.fillRect(0, 0, S, S);
    x.fillStyle = 'rgba(70,70,70,0.55)'; x.fillRect(0, 0, S, 4); x.fillRect(0, 64, S, 4);
    x.fillStyle = 'rgba(255,255,255,0.6)'; x.fillRect(0, 4, S, 2); x.fillRect(0, 68, S, 2);
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return new THREE.MeshStandardMaterial({ color, map: t, roughness: 0.85, metalness: 0 });
}

/** The Portuguese flag (green hoist 2/5, red 3/5, simplified armillary sphere + shield). */
export function flagTex(kind: 'pt' | 'red-white' | 'white'): THREE.CanvasTexture {
  return textTex(192, 128, (x) => {
    if (kind === 'pt') {
      x.fillStyle = '#006600'; x.fillRect(0, 0, 77, 128); x.fillStyle = '#ff0000'; x.fillRect(77, 0, 115, 128);
      x.strokeStyle = '#ffdd00'; x.lineWidth = 6; x.beginPath(); x.arc(77, 64, 28, 0, Math.PI * 2); x.stroke();
      x.fillStyle = '#fff'; x.fillRect(66, 46, 22, 30); x.strokeStyle = '#ff0000'; x.lineWidth = 3; x.strokeRect(66, 46, 22, 30);
      x.fillStyle = '#003399'; for (const [a, b] of [[77, 55], [72, 61], [82, 61], [77, 61], [77, 67]]) x.fillRect(a - 2, b - 2, 4, 4);
    } else if (kind === 'red-white') {
      x.fillStyle = '#ffffff'; x.fillRect(0, 0, 192, 128); x.fillStyle = '#c8102e';
      x.beginPath(); x.moveTo(0, 0); x.lineTo(192, 0); x.lineTo(0, 128); x.closePath(); x.fill();
    } else {
      // association flag: white with a red-and-gold shield
      x.fillStyle = '#f4f4f0'; x.fillRect(0, 0, 192, 128); x.fillStyle = '#c8102e';
      x.beginPath(); x.moveTo(74, 30); x.lineTo(118, 30); x.lineTo(118, 70); x.quadraticCurveTo(118, 92, 96, 102); x.quadraticCurveTo(74, 92, 74, 70); x.closePath(); x.fill();
      x.strokeStyle = '#d4a017'; x.lineWidth = 4; x.stroke(); x.fillStyle = '#d4a017'; x.fillRect(92, 40, 8, 48); x.fillRect(80, 56, 32, 8);
    }
  });
}

/** A flagpole with a waving-ish flag (two bent quads), on the ground at frame point (s, o). */
export function flagpole(cb: CB, pole: THREE.Material, F: Fr, s: number, o: number, y: number, h: number, kind: 'pt' | 'red-white' | 'white', dir = 0): void {
  cb.cyl(pole, F, s, o, 0.05, 0.035, y, y + h, 8);
  cb.cyl(pole, F, s, o, 0.08, 0.08, y + h, y + h + 0.1, 8);
  const g = new THREE.PlaneGeometry(1.5, 1.0, 6, 1);
  const p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) { const u = p.getX(i) + 0.75; p.setZ(i, Math.sin(u * 3.2) * 0.12 * u); p.setX(i, p.getX(i) + 0.75); }
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: flagTex(kind), side: THREE.DoubleSide, roughness: 0.8 }));
  const [x, z] = F.W(s, o);
  m.position.set(x, y + h - 0.6, z); m.rotation.y = F.rot + dir;
  cb.extras.push(m);
}
