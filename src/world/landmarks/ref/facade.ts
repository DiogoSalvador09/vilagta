// A house front built from a spec read off Diogo's photos: the wall line, height, materials, bands, every opening
// (doors set back in their reveals, windows with frames, shutters, louvres, grilles), balconies, parapets. Used by the
// ref/b_*.ts modules for ordinary houses, so each one is a short, checkable description of what the photo shows.
// Openings are rectangles in the front's (s, y) plane; the wall is one extruded slab with real holes.
import * as THREE from 'three';
import { CB, Fr, type P, ccw, front, glassMat, paintMat, plasterMat, stoneMat, textTex } from './kit';
import type { RefShell } from '../../buildings';

export type Hole = [number, number][];
export const rect = (s0: number, s1: number, y0: number, y1: number): Hole => [[s0, y0], [s1, y0], [s1, y1], [s0, y1]];
const T = 0.3;
const rep = (t: THREE.Texture) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
const cache = new Map<string, THREE.Material>();
const once = (k: string, f: () => THREE.Material) => { let m = cache.get(k); if (!m) cache.set(k, (m = f())); return m; };

/** Wall finishes. */
export const mats = {
  plaster: (c: string) => plasterMat(c),
  paint: (c: string, r = 0.7) => paintMat(c, r, 0),
  stone: (c: string) => stoneMat(c),
  /** weathered render: fine cracks and pale stains over a base colour */
  weathered: (c: string) => once('w' + c, () => new THREE.MeshStandardMaterial({ roughness: 0.95, map: rep(textTex(256, 256, (x) => {
    x.fillStyle = c; x.fillRect(0, 0, 256, 256);
    let sd = 9; const r = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 160; i++) { x.fillStyle = `rgba(255,250,240,${0.04 + r() * 0.08})`; x.beginPath(); x.ellipse(r() * 256, r() * 256, 8 + r() * 30, 4 + r() * 16, r() * 3, 0, 7); x.fill(); }
    for (let i = 0; i < 90; i++) { x.fillStyle = `rgba(70,60,45,${0.015 + r() * 0.03})`; x.beginPath(); x.ellipse(r() * 256, r() * 256, 8 + r() * 26, 5 + r() * 14, r() * 3, 0, 7); x.fill(); }
    x.strokeStyle = 'rgba(60,55,45,0.09)'; x.lineWidth = 1;
    for (let i = 0; i < 14; i++) { let px = r() * 256, py = r() * 256; x.beginPath(); x.moveTo(px, py); for (let k = 0; k < 5; k++) { px += (r() - 0.5) * 30; py += (r() - 0.5) * 30; x.lineTo(px, py); } x.stroke(); }
  })) })),
  /** patterned azulejos (a 4-tile repeat of a blue-and-ochre motif on white) */
  azulejo: (fg = '#2f4f8f', fg2 = '#c08a2c') => once('az' + fg + fg2, () => new THREE.MeshStandardMaterial({ roughness: 0.25, map: rep(textTex(128, 128, (x) => {
    x.fillStyle = '#f1efe6'; x.fillRect(0, 0, 128, 128);
    for (let r = 0; r < 2; r++) for (let c = 0; c < 2; c++) {
      const cx = c * 64 + 32, cy = r * 64 + 32;
      x.strokeStyle = fg; x.lineWidth = 4; x.beginPath(); x.arc(cx, cy, 18, 0, 7); x.stroke();
      x.fillStyle = fg2; x.beginPath(); for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2, rr = i % 2 ? 6 : 13; x.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } x.closePath(); x.fill();
      x.fillStyle = fg; for (const [dx, dy] of [[-32, -32], [32, -32], [-32, 32], [32, 32]]) { x.beginPath(); x.arc(cx + dx, cy + dy, 9, 0, 7); x.fill(); }
      x.strokeStyle = 'rgba(120,120,110,0.5)'; x.lineWidth = 1.5; x.strokeRect(c * 64, r * 64, 64, 64);
    }
  })) })),
  /** plain square tiles in one colour (glossy) */
  tiles: (c: string, size = 0.15) => once('t' + c + size, () => new THREE.MeshStandardMaterial({ roughness: 0.22, map: rep(textTex(64, 64, (x) => {
    x.fillStyle = c; x.fillRect(0, 0, 64, 64); x.strokeStyle = 'rgba(255,255,255,0.35)'; x.lineWidth = 3; x.strokeRect(1, 1, 62, 62);
  })) })),
};

export interface Opening {
  kind: 'door' | 'door2' | 'win' | 'french';
  s: number; w: number; y0: number; h: number;
  /** leaf / frame colour */
  col?: string;
  /** what's in the opening: glass casements (cols x rows), louvred shutters, a roller shutter (fraction down), grille */
  fill?: 'glass' | 'louvres' | 'panels' | 'iron' | 'alu' | 'plain' | 'bars';
  cols?: number; rows?: number;
  shutter?: number;
  /** surround: material colour, width, how proud; 'none' for a plain reveal */
  frame?: { c: string; w: number; p?: number; stone?: boolean; sill?: boolean } | 'none';
  /** a segmental head (rise in m) */
  arch?: number;
  /** how far the leaf sits behind the wall face (an arcade or a deep porch; default ~0.2) */
  depth?: number;
}
export interface Balcony { s0: number; s1: number; y: number; d: number; front?: string; rail?: string; solid?: number; glass?: boolean; edge?: string }
export interface Band { y0: number; y1: number; c: string; p?: number; s0?: number; s1?: number; mat?: THREE.Material }
export interface HouseSpec {
  a: P; b: P; ring: P[];
  /** eave (top of the wall), parapet top (if any) */
  eave: number; parapet?: number;
  wall: THREE.Material; wallUV?: number;
  /** a different material from the ground up to y (tiles, stone, paint) */
  base?: { y: number; m: THREE.Material; uv?: number };
  plinth?: { y: number; c: string; stone?: boolean };
  bands?: Band[];
  openings: Opening[];
  balconies?: Balcony[];
  cornice?: string;
  /** false: no volume behind this front (a corner house with two fronts draws one volume set back from both) */
  mass?: boolean;
  /** set-back roof deck colour; false = none (a tiled roof drawn elsewhere) */
  roof?: string | false;
}

/** The volumes and photographed fronts of one module's build. ref/index.ts hands them to buildings.ts refShells, which
 *  draws the walls the photos don't show (windows in the town's style, plain against a neighbour) and the roof of the
 *  2023 aerial photo; the volumes themselves only collide. */
export interface ShellBook { items: RefShell[]; fronts: [number, number, number, number][] }
export const SHELLS = new WeakMap<CB, ShellBook>();
export const book = (cb: CB): ShellBook => { let b = SHELLS.get(cb); if (!b) SHELLS.set(cb, (b = { items: [], fronts: [] })); return b; };
/** Drawn by refShells instead (kept for the colliders). */
export const HIDDEN = new THREE.MeshBasicMaterial({ visible: false });
export const colourOf = (m: THREE.Material): THREE.Color | undefined => (m as THREE.MeshStandardMaterial).color?.clone();

/** ?audit only (records, draws nothing different): the module being built, and every pair of openings on one front that
 *  overlap or an opening running off the wall's ends (Diogo, 10 Dec: "overlapped windows and doors"). */
export const AUDIT = { on: typeof location !== 'undefined' && /[?&]audit\b/.test(location.search), mod: '', openings: [] as { mod: string; a: P; b: P; L: number; what: string }[], lines: [] as { mod: string; a: P; b: P; h: number }[] };
function auditOpenings(h: HouseSpec, L: number) {
  const os = h.openings, top = (o: Opening) => o.y0 + o.h + (o.arch ?? 0);
  for (let i = 0; i < os.length; i++) {
    const o = os[i];
    if (o.s - o.w / 2 < -0.05 || o.s + o.w / 2 > L + 0.05) AUDIT.openings.push({ mod: AUDIT.mod, a: h.a, b: h.b, L, what: `${o.kind} s=${o.s.toFixed(2)} w=${o.w} off the wall (L=${L.toFixed(2)})` });
    for (let j = i + 1; j < os.length; j++) {
      const q = os[j], ds = Math.min(o.s + o.w / 2, q.s + q.w / 2) - Math.max(o.s - o.w / 2, q.s - q.w / 2), dy = Math.min(top(o), top(q)) - Math.max(o.y0, q.y0);
      if (ds > 0.05 && dy > 0.05) AUDIT.openings.push({ mod: AUDIT.mod, a: h.a, b: h.b, L, what: `${o.kind} s=${o.s.toFixed(2)} y0=${o.y0} x ${q.kind} s=${q.s.toFixed(2)} y0=${q.y0}` });
    }
  }
}

/** Openings that can't be where a spec put them (Diogo, 10 Dec: "overlapped windows and doors"; the ?audit pass found
 *  61): one running off the wall's end is slid back on (narrowed if wider than the wall); a tall door or window running
 *  up into the opening above it stops 0.12 m under that one. Openings side by side on one floor are left as written
 *  (some are meant to be: a window inside a porch arch) and fixed in their modules. */
function fitOpenings(os: Opening[], L: number): Opening[] {
  const out = os.map((o) => {
    const w = Math.min(o.w, L - 0.1), s = Math.min(Math.max(o.s, w / 2 + 0.05), L - w / 2 - 0.05);
    return w === o.w && s === o.s ? o : { ...o, w, s };
  });
  for (let i = 0; i < out.length; i++) {
    const o = out[i];
    let cap = Infinity;
    for (const q of out) {
      if (q === o || q.y0 < o.y0 + 1.0) continue;   // only openings a floor or more above this one
      const ds = Math.min(o.s + o.w / 2, q.s + q.w / 2) - Math.max(o.s - o.w / 2, q.s - q.w / 2);
      if (ds > 0.05) cap = Math.min(cap, q.y0 - 0.12);
    }
    const top = o.y0 + o.h + (o.arch ?? 0);
    if (top > cap) out[i] = o.arch && cap - o.y0 > o.arch + 0.5 ? { ...o, h: cap - o.y0 - o.arch } : { ...o, h: Math.max(0.3, cap - o.y0), arch: undefined };
  }
  return out;
}

/** Build one house front + its volume. Returns the frame for extras. */
export function house(cb: CB, h: HouseSpec): { F: Fr; L: number; g: number } {
  const ring = ccw(h.ring);
  const { F, L } = front(h.a, h.b, ring);
  h = { ...h, openings: fitOpenings(h.openings, L) };
  if (AUDIT.on) auditOpenings(h, L);
  const g = cb.base(ring), y = (v: number) => g + v;
  if (h.wallUV) cb.b.setUV(h.wall, h.wallUV);
  const bk = book(cb), [fx0, fz0] = F.W(0, 0), [fx1, fz1] = F.W(L, 0);
  bk.fronts.push([fx0, fz0, fx1, fz1]);
  // the volume behind the front wall: its other walls and the aerial-photo roof come from refShells
  const same = (p: P, q: P) => Math.abs(p[0] - q[0]) < 1e-6 && Math.abs(p[1] - q[1]) < 1e-6;   // by value: specs often repeat the corners as new arrays
  const rest = h.ring.filter((p) => !same(p, h.a) && !same(p, h.b));
  if (h.mass !== false) {
    const vol = ccw([F.W(0, -T), F.W(L, -T), ...orderBack(h, rest)]);
    cb.mass(HIDDEN, vol, y(-0.5), y(h.eave));
    bk.items.push({ pts: vol, ground: g, top: y(h.eave), col: colourOf(h.wall), roof: h.roof === undefined ? 'aerial' : false, fronts: bk.fronts });
  } else if (h.roof === undefined) bk.items.push({ pts: ring, ground: g, top: y(h.eave), roof: 'aerial', fronts: [], noWalls: true });
  // (no volume and no aerial roof: ref/index.ts gives it the aerial roof after all if the module drew none over it)
  else bk.items.push({ pts: ring, ground: g, top: y(h.eave), roof: false, fronts: [], noWalls: true });
  // the front wall with every opening cut through it
  const holes = h.openings.map((o) => (o.arch ? archTop(o.s - o.w / 2, o.s + o.w / 2, y(o.y0), y(o.y0 + o.h), o.arch) : rect(o.s - o.w / 2, o.s + o.w / 2, y(o.y0), y(o.y0 + o.h))));
  const top = h.parapet ?? h.eave;
  if (h.base) {
    if (h.base.uv) cb.b.setUV(h.base.m, h.base.uv);
    const cut = (lo: number, hi: number) => holes.filter((p) => { const ys = p.map((q) => q[1]); return Math.min(...ys) < y(hi) && Math.max(...ys) > y(lo); });
    // base material up to base.y, the wall above; openings crossing the line are cut from both
    slab(cb, h.base.m, F, [[0, y(-0.5)], [L, y(-0.5)], [L, y(h.base.y)], [0, y(h.base.y)]], -T, T, clip(cut(-0.5, h.base.y), y(-0.5), y(h.base.y)));
    slab(cb, h.wall, F, [[0, y(h.base.y)], [L, y(h.base.y)], [L, y(top)], [0, y(top)]], -T, T, clip(cut(h.base.y, top), y(h.base.y), y(top)));
  } else slab(cb, h.wall, F, [[0, y(-0.5)], [L, y(-0.5)], [L, y(top)], [0, y(top)]], -T, T, holes);
  cb.solid(F, 0, L, -T, 0, y(-0.5), y(top));
  if (h.plinth) cb.box(h.plinth.stone ? stoneMat(h.plinth.c) : paintMat(h.plinth.c, 0.8, 0), F, -0.01, L + 0.01, -0.01, 0.03, y(-0.3), y(h.plinth.y));
  for (const b of h.bands ?? []) {
    // a band never paints over an opening: it is split round every opening it crosses
    const s0 = (b.s0 ?? 0) - 0.01, s1 = (b.s1 ?? L) + 0.01, m = b.mat ?? paintMat(b.c, 0.7, 0);
    const hit = h.openings.filter((o) => o.y0 < b.y1 && o.y0 + o.h + (o.arch ?? 0) > b.y0).sort((p, q) => (p.s - p.w / 2) - (q.s - q.w / 2));
    // group openings whose s ranges overlap; the band runs whole between groups and round them above / below
    const groups: { c0: number; c1: number; ys: [number, number][] }[] = [];
    for (const o of hit) {
      const c0 = o.s - o.w / 2, c1 = o.s + o.w / 2, yy: [number, number] = [o.y0, o.y0 + o.h + (o.arch ?? 0)];
      const last = groups[groups.length - 1];
      if (last && c0 < last.c1) { last.c1 = Math.max(last.c1, c1); last.ys.push(yy); } else groups.push({ c0, c1, ys: [yy] });
    }
    const seg = (a: number, c: number, y0: number, y1: number) => { if (c - a > 0.005 && y1 - y0 > 0.005) cb.box(m, F, a, c, -0.01, b.p ?? 0.04, y(y0), y(y1)); };
    let at = s0;
    for (const gr of groups) {
      if (gr.c0 >= s1) break;
      seg(at, Math.min(gr.c0, s1), b.y0, b.y1);
      let lo = b.y0;
      for (const [o0, o1] of gr.ys.sort((p, q) => p[0] - q[0])) { seg(Math.max(gr.c0, s0), Math.min(gr.c1, s1), lo, Math.min(o0, b.y1)); lo = Math.max(lo, o1); }
      seg(Math.max(gr.c0, s0), Math.min(gr.c1, s1), lo, b.y1);
      at = Math.max(at, gr.c1);
    }
    seg(at, s1, b.y0, b.y1);
  }
  for (const o of h.openings) opening(cb, F, o, y);
  for (const bl of h.balconies ?? []) balcony(cb, F, bl, y);
  if (h.cornice) cb.box(paintMat(h.cornice, 0.7, 0), F, -0.04, L + 0.04, -0.01, 0.12, y(h.eave - 0.12), y(h.eave + 0.04));
  if (h.parapet) cb.box(h.wall, F, 0, L, -0.22, -0.18, y(h.eave), y(h.parapet));
  if (typeof h.roof === 'string') cb.mass(paintMat(h.roof, 0.95, 0), ring, y(h.eave - 0.02), y(h.eave + 0.01), false);   // a deck the photo shows
  return { F, L, g };
}

/** The back points in ring order after b (so the polygon a, b, back... closes without crossing). */
function orderBack(h: HouseSpec, rest: P[]): P[] {
  // walk the outline from b away from a (a and b are neighbours on it), so a, b, back... never crosses itself
  const same = (p: P, q: P) => Math.abs(p[0] - q[0]) < 1e-6 && Math.abs(p[1] - q[1]) < 1e-6;
  const n = h.ring.length, ia = h.ring.findIndex((p) => same(p, h.a)), ib = h.ring.findIndex((p) => same(p, h.b)), out: P[] = [];
  if (ia < 0 || ib < 0) return rest;
  const step = (ia + 1) % n === ib ? 1 : -1;
  for (let k = 1; k < n; k++) { const p = h.ring[(ib + step * k + n * k) % n]; if (!same(p, h.a) && !same(p, h.b)) out.push(p); }
  return out.length === rest.length ? out : rest;
}
function slab(cb: CB, m: THREE.Material, F: Fr, pts: [number, number][], o: number, depth: number, holes: Hole[] = []) {
  const sh = new THREE.Shape(pts.map(([s, y]) => new THREE.Vector2(s, y)));
  for (const hh of holes) sh.holes.push(new THREE.Path(hh.map(([s, y]) => new THREE.Vector2(s, y))));
  const geo = new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: false, curveSegments: 12 });
  if (DEBUG_HOLES && holes.length) {
    const pos = geo.attributes.position, a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
    let cap = 0;
    for (let i = 0; i < pos.count; i += 3) { a.fromBufferAttribute(pos, i); b.fromBufferAttribute(pos, i + 1); c.fromBufferAttribute(pos, i + 2); if (Math.abs(a.z - depth) < 1e-5 && Math.abs(b.z - depth) < 1e-5 && Math.abs(c.z - depth) < 1e-5) cap += b.clone().sub(a).cross(c.clone().sub(a)).length() / 2; }
    const area = (p: [number, number][]) => Math.abs(p.reduce((s2, q, i) => { const r = p[(i + 1) % p.length]; return s2 + q[0] * r[1] - r[0] * q[1]; }, 0)) / 2;
    const want = area(pts) - holes.reduce((s2, hh) => s2 + area(hh), 0);
    if (Math.abs(cap - want) > 0.05) console.warn(`ref build facade holes failed: cap ${cap.toFixed(2)} want ${want.toFixed(2)} (${holes.length} holes) at ${F.W(0, 0).map((v) => v.toFixed(1)).join(',')}`);
  }
  cb.geo(m, geo, F, 0, o, 0);
}
const DEBUG_HOLES = false;
/** Clip hole polygons to a y band (as rectangles: the openings are rectangles or near enough at the cut). */
function clip(holes: Hole[], y0: number, y1: number): Hole[] {
  return holes.map((p) => {
    const ss = p.map((q) => q[0]), ys = p.map((q) => q[1]);
    const lo = Math.max(y0 + 0.001, Math.min(...ys)), hi = Math.min(y1 - 0.001, Math.max(...ys));
    if (Math.min(...ys) >= y0 && Math.max(...ys) <= y1) return p;
    return rect(Math.min(...ss), Math.max(...ss), lo, hi);
  });
}
function archTop(s0: number, s1: number, y0: number, y1: number, rise: number): Hole {
  const pts: Hole = [[s0, y0], [s1, y0], [s1, y1 - rise]];
  // a true (elliptical) arc from the right springing to the left one: round, not the pointed sine bump
  for (let i = 1; i < 16; i++) { const th = (i / 16) * Math.PI; pts.push([(s0 + s1) / 2 + ((s1 - s0) / 2) * Math.cos(th), y1 - rise + Math.sin(th) * rise]); }
  pts.push([s0, y1 - rise]);
  return pts;
}

function opening(cb: CB, F: Fr, o: Opening, y: (v: number) => number) {
  const s0 = o.s - o.w / 2, s1 = o.s + o.w / 2, y0 = y(o.y0), y1 = y(o.y0 + o.h);
  const col = o.col ?? (o.kind.startsWith('door') ? '#2f5a3f' : '#f1f0ea');
  const leaf = paintMat(col, 0.55, 0.08), dk = paintMat('#1c1b1a', 0.9, 0), glass = glassMat('#5f6e78');
  const d = o.depth ?? (o.kind.startsWith('door') ? 0.22 : 0.17);
  // the surround
  if (o.frame !== 'none') {
    const fr = o.frame ?? { c: '#e6dcc6', w: 0.12, stone: true, sill: !o.kind.startsWith('door') };
    const m = fr.stone ? stoneMat(fr.c) : paintMat(fr.c, 0.7, 0), p = fr.p ?? 0.05;
    cb.box(m, F, s0 - fr.w, s0, -0.01, p, y0, y1 + fr.w); cb.box(m, F, s1, s1 + fr.w, -0.01, p, y0, y1 + fr.w);
    if (!o.arch) cb.box(m, F, s0 - fr.w, s1 + fr.w, -0.01, p, y1, y1 + fr.w);
    else { const g = new THREE.TorusGeometry(o.w / 2 + fr.w / 2, fr.w / 2, 4, 16, Math.PI).scale(1, (o.arch * 2) / o.w, 1); cb.geo(m, g, F, o.s, 0.0, y1 - o.arch); }
    if (fr.sill) cb.box(m, F, s0 - fr.w - 0.04, s1 + fr.w + 0.04, -0.01, p + 0.05, y0 - 0.07, y0);
  }
  // the dark gap behind, then the leaf / casement set back in the reveal
  cb.box(dk, F, s0, s1, -d - 0.06, -d - 0.05, y0, y1);
  const fill = o.fill ?? (o.kind === 'win' || o.kind === 'french' ? 'glass' : 'panels');
  const hTop = y1 - (o.arch ?? 0);
  if (fill === 'glass' || fill === 'alu') {
    const frame = fill === 'alu' ? paintMat('#e9e9e4', 0.35, 0.4) : leaf;
    cb.box(glass, F, s0, s1, -d - 0.01, -d, y0, hTop);
    const cols = o.cols ?? 2, rows = o.rows ?? (o.kind === 'win' ? 2 : 3), ft = 0.055;
    cb.box(frame, F, s0, s0 + ft, -d - 0.02, -d + 0.035, y0, hTop); cb.box(frame, F, s1 - ft, s1, -d - 0.02, -d + 0.035, y0, hTop);
    cb.box(frame, F, s0, s1, -d - 0.02, -d + 0.035, y0, y0 + ft); cb.box(frame, F, s0, s1, -d - 0.02, -d + 0.035, hTop - ft, hTop);
    for (let i = 1; i < cols; i++) { const ss = s0 + (o.w * i) / cols; cb.box(frame, F, ss - 0.022, ss + 0.022, -d - 0.02, -d + 0.035, y0, hTop); }
    for (let j = 1; j < rows; j++) { const yy = y0 + ((hTop - y0) * j) / rows; cb.box(frame, F, s0, s1, -d - 0.02, -d + 0.025, yy - 0.015, yy + 0.015); }
    if (o.kind.startsWith('door') || o.kind === 'french') cb.box(frame, F, s0, s1, -d - 0.02, -d + 0.03, y0, y0 + Math.min(0.5, (hTop - y0) * 0.22));
  } else if (fill === 'bars') {
    // a plain modern grilled door / window: one leaf (two for door2), pale frosted glass behind straight vertical bars,
    // a solid lower panel on doors
    const n = o.kind === 'door2' ? 2 : 1, frost = paintMat('#d3d8d9', 0.3, 0.05), bar = paintMat(col, 0.45, 0.35);
    for (let k = 0; k < n; k++) {
      const a0 = s0 + (k * o.w) / n + 0.005, a1 = a0 + o.w / n - 0.01, low = o.kind.startsWith('door') ? y0 + (hTop - y0) * 0.4 : y0;
      cb.box(leaf, F, a0, a0 + 0.06, -d - 0.05, -d, y0, hTop); cb.box(leaf, F, a1 - 0.06, a1, -d - 0.05, -d, y0, hTop); cb.box(leaf, F, a0, a1, -d - 0.05, -d, hTop - 0.06, hTop);
      if (low > y0) cb.box(leaf, F, a0, a1, -d - 0.05, -d, y0, low);
      cb.box(frost, F, a0 + 0.06, a1 - 0.06, -d - 0.04, -d - 0.03, low, hTop - 0.06);
      for (let q = a0 + 0.12; q < a1 - 0.08; q += 0.12) cb.box(bar, F, q - 0.008, q + 0.008, -d - 0.02, -d - 0.005, low, hTop - 0.06);
    }
  } else if (fill === 'plain') {
    // an open porch / passage: a plain back wall in the leaf colour at the reveal's depth, plain reveal sides
    cb.box(leaf, F, s0, s1, -d - 0.05, -d, y0, hTop); cb.box(leaf, F, s0, s0 + 0.05, -d, 0, y0, hTop); cb.box(leaf, F, s1 - 0.05, s1, -d, 0, y0, hTop); cb.box(leaf, F, s0, s1, -d, 0, hTop - 0.05, hTop);
  } else if (fill === 'louvres') {
    const n = o.kind === 'win' ? 2 : 2;
    for (let k = 0; k < n; k++) {
      const a0 = s0 + (k * o.w) / n + 0.005, a1 = a0 + o.w / n - 0.01;
      cb.box(leaf, F, a0, a0 + 0.05, -d, -d + 0.04, y0, hTop); cb.box(leaf, F, a1 - 0.05, a1, -d, -d + 0.04, y0, hTop);
      for (let yy = y0 + 0.05; yy < hTop - 0.04; yy += 0.065) cb.box(leaf, F, a0 + 0.05, a1 - 0.05, -d + 0.005, -d + 0.035, yy, yy + 0.04);
    }
  } else if (fill === 'iron') {
    // a glazed door behind an ornate iron grille (two leaves)
    for (const k of [0, 1]) {
      const a0 = s0 + (k * o.w) / 2 + 0.005, a1 = a0 + o.w / 2 - 0.01;
      cb.box(leaf, F, a0, a0 + 0.07, -d - 0.05, -d, y0, hTop); cb.box(leaf, F, a1 - 0.07, a1, -d - 0.05, -d, y0, hTop);
      cb.box(leaf, F, a0, a1, -d - 0.05, -d, y0, y0 + 0.75); cb.box(leaf, F, a0, a1, -d - 0.05, -d, hTop - 0.08, hTop);
      cb.box(glass, F, a0 + 0.07, a1 - 0.07, -d - 0.04, -d - 0.03, y0 + 0.75, hTop - 0.08);
      const ir = paintMat(shadeHex(col, 0.55), 0.5, 0.4), m = (a0 + a1) / 2, h2 = hTop - 0.08 - (y0 + 0.75);
      for (let i = 0; i < 4; i++) { const yy = y0 + 0.75 + h2 * (0.15 + i * 0.23); const r = 0.09; const g = new THREE.TorusGeometry(r, 0.012, 4, 14); cb.geo(ir, g, F, m, -d - 0.02, yy); }
      cb.box(ir, F, m - 0.01, m + 0.01, -d - 0.03, -d - 0.015, y0 + 0.75, hTop - 0.08);
    }
  } else {
    // panelled leaves (one or two)
    const n = o.kind === 'door2' ? 2 : 1, mould = paintMat(shadeHex(col, 0.7), 0.6, 0.05);
    for (let k = 0; k < n; k++) {
      const a0 = s0 + (k * o.w) / n + 0.005, a1 = a0 + o.w / n - 0.01;
      cb.box(leaf, F, a0, a1, -d - 0.05, -d, y0, hTop);
      const mg = 0.09, ph = (hTop - y0 - mg * 4) / 3;
      for (let j = 0; j < 3; j++) { const q0 = y0 + mg + j * (ph + mg); cb.box(mould, F, a0 + mg - 0.02, a1 - mg + 0.02, -d, -d + 0.012, q0 - 0.02, q0 + ph + 0.02); cb.box(leaf, F, a0 + mg, a1 - mg, -d, -d + 0.025, q0, q0 + ph); }
    }
  }
  if (o.kind.startsWith('door')) cb.box(paintMat('#c8c2b6', 0.85, 0), F, s0 - 0.04, s1 + 0.04, -T, 0.12, y0 - 0.06, y0 + 0.02);
  if (o.shutter) {
    const sh = paintMat('#ebeae4', 0.5, 0.1);
    cb.box(sh, F, s0, s1, -0.12, -0.1, hTop - (hTop - y0) * o.shutter, hTop);
    for (let yy = hTop - 0.06; yy > hTop - (hTop - y0) * o.shutter; yy -= 0.06) cb.box(paintMat('#cfcec8', 0.6, 0.1), F, s0, s1, -0.1, -0.095, yy - 0.006, yy);
  }
}

function balcony(cb: CB, F: Fr, b: Balcony, y: (v: number) => number) {
  const slabM = paintMat(b.edge ?? '#f1f0ea', 0.7, 0), y0 = y(b.y);
  cb.box(slabM, F, b.s0, b.s1, 0, b.d, y0 - 0.16, y0);
  cb.solid(F, b.s0, b.s1, 0, b.d, y0 - 0.16, y0 + 1.0);
  if (b.glass) {
    // frameless glass panels on the slab edge, a thin steel top rail
    const gl = once('balglass', () => new THREE.MeshStandardMaterial({ color: '#bcd7dc', transparent: true, opacity: 0.38, roughness: 0.08, metalness: 0.15, side: THREE.DoubleSide, depthWrite: false }));
    const steel = paintMat('#c9ccce', 0.3, 0.8);
    cb.box(gl, F, b.s0 + 0.02, b.s1 - 0.02, b.d - 0.04, b.d - 0.02, y0, y0 + 1.0);
    cb.box(gl, F, b.s0, b.s0 + 0.02, 0, b.d - 0.02, y0, y0 + 1.0); cb.box(gl, F, b.s1 - 0.02, b.s1, 0, b.d - 0.02, y0, y0 + 1.0);
    cb.box(steel, F, b.s0, b.s1, b.d - 0.05, b.d - 0.01, y0 + 1.0, y0 + 1.04);
    return;
  }
  if (b.solid) {
    const fm = b.front?.startsWith('#') ? paintMat(b.front, 0.4, 0.05) : mats.tiles(b.front ? b.front : '#26364f');
    cb.box(fm, F, b.s0, b.s1, b.d - 0.06, b.d, y0, y0 + b.solid);
    cb.box(fm, F, b.s0, b.s0 + 0.06, 0, b.d, y0, y0 + b.solid); cb.box(fm, F, b.s1 - 0.06, b.s1, 0, b.d, y0, y0 + b.solid);
  }
  const rail = paintMat(b.rail ?? '#1f2224', 0.5, 0.45), r0 = y0 + (b.solid ?? 0);
  if (r0 < y0 + 1.0) {
    cb.box(rail, F, b.s0, b.s1, b.d - 0.05, b.d - 0.01, y0 + 1.0, y0 + 1.04);
    for (let s = b.s0 + 0.05; s < b.s1; s += 0.12) cb.box(rail, F, s - 0.008, s + 0.008, b.d - 0.04, b.d - 0.025, r0, y0 + 1.0);
    for (const e of [b.s0, b.s1]) cb.box(rail, F, e - 0.015, e + 0.015, 0, b.d, y0 + 1.0, y0 + 1.04);
  }
}

export function shadeHex(hex: string, k: number): string {
  const c = new THREE.Color(hex); c.multiplyScalar(k); return '#' + c.getHexString();
}

/** The outline pulled in by d metres all round (each edge moved inward, neighbours re-intersected), for a building
 *  mass that must sit behind fronts drawn on several of its sides. */
export function insetRing(r: P[], d: number): P[] {
  const q = ccw(r), n = q.length, out: P[] = [];
  const line = (i: number) => {
    const a = q[i], b = q[(i + 1) % n], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1;
    const nx = -dz / l, nz = dx / l;
    return { p: [a[0] + nx * d, a[1] + nz * d] as P, v: [dx, dz] as P };
  };
  for (let i = 0; i < n; i++) {
    const A = line((i - 1 + n) % n), B = line(i), den = A.v[0] * B.v[1] - A.v[1] * B.v[0];
    if (Math.abs(den) < 1e-9) { out.push(B.p); continue; }
    const t = ((B.p[0] - A.p[0]) * B.v[1] - (B.p[1] - A.p[1]) * B.v[0]) / den;
    out.push([A.p[0] + A.v[0] * t, A.p[1] + A.v[1] * t]);
  }
  return out;
}
