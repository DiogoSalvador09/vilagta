// Shared bits for the EN125 rebuild (b_en125_*.ts, Dec 2026): shop signs lettered like the photos, front-garden walls
// with their railings and gates, the tile eave strip over a cottage front. Not a module itself (no b_ prefix).
import * as THREE from 'three';
import { Fr, paintMat, textTex, tileMat } from './kit';
import type { CB, P } from './kit';
import { AUDIT } from './facade';

/** A lettered panel: canvas w x h px, text lines with their size (fraction of h) and colours. */
export function panel(bg: string, lines: { t: string; c: string; s: number; font?: string }[], w = 1024, h = 256): THREE.CanvasTexture {
  return textTex(w, h, (x) => {
    x.fillStyle = bg; x.fillRect(0, 0, w, h);
    x.textAlign = 'center'; x.textBaseline = 'middle';
    const tot = lines.reduce((s, l) => s + l.s, 0); let y = (1 - tot) * h / 2;
    for (const l of lines) {
      const f = l.font ?? '700 {px}px Arial, sans-serif';
      let px = Math.floor(l.s * h * 0.8); x.font = f.replace('{px}', String(px));
      const wd = x.measureText(l.t).width; if (wd > w * 0.94) { px = Math.floor(px * w * 0.94 / wd); x.font = f.replace('{px}', String(px)); }
      x.fillStyle = l.c; x.fillText(l.t, w / 2, y + l.s * h / 2); y += l.s * h;
    }
  });
}
/** A sign board on a front: centred at s, bottom at y (metres above the house's ground g). */
export function sign(cb: CB, F: Fr, g: number, s: number, y: number, w: number, h: number, tex: THREE.Texture, o = 0.06) {
  cb.box(paintMat('#3a3a3a', 0.6, 0.2), F, s - w / 2 - 0.02, s + w / 2 + 0.02, o - 0.05, o - 0.01, g + y - 0.02, g + y + h + 0.02);
  cb.plane(tex, F, s, o, g + y + h / 2, w, h);
}
/** Frame along a straight line a -> b with the outward side to the right of a -> b (walls in front of a house). */
export const lineFrame = (a: P, b: P) => ({ F: Fr.on(a, b), L: Math.hypot(b[0] - a[0], b[1] - a[1]) });
/** A garden wall from a to b: plastered, `h` high, a coping; optional railing of vertical bars above it to `rail` m;
 *  gaps [s0, s1] left open (gates / drives), each optionally closed by a gate of `gate` colour. */
export function gardenWall(cb: CB, a: P, b: P, o: { h: number; c: string; cap?: string; rail?: number; railC?: string; gaps?: [number, number, string?, string?][]; base?: string; t?: number; bal?: boolean; screen?: string }) {
  const { F, L } = lineFrame(a, b), t = o.t ?? 0.2, g = Math.min(cb.ground(a), cb.ground(b));
  if (AUDIT.on) AUDIT.lines.push({ mod: AUDIT.mod, a, b, h: o.rail ?? o.h });
  const wall = paintMat(o.c, 0.85, 0), cap = paintMat(o.cap ?? o.c, 0.7, 0), bar = paintMat(o.railC ?? '#2a2a2a', 0.5, 0.5);
  const gaps = [...(o.gaps ?? [])].sort((p, q) => p[0] - q[0]);
  const runs: [number, number][] = []; let s = 0;
  for (const [s0, s1] of gaps) { if (s0 > s) runs.push([s, s0]); s = Math.max(s, s1); }
  if (s < L) runs.push([s, L]);
  for (const [s0, s1] of runs) {
    cb.box(wall, F, s0, s1, -t / 2, t / 2, g - 0.3, g + o.h); cb.solid(F, s0, s1, -t / 2, t / 2, g - 0.3, g + (o.rail ?? o.h));
    cb.box(cap, F, s0 - 0.02, s1 + 0.02, -t / 2 - 0.03, t / 2 + 0.03, g + o.h, g + o.h + 0.06);
    if (o.base) cb.box(paintMat(o.base, 0.8, 0), F, s0, s1, -t / 2 - 0.01, t / 2 + 0.01, g - 0.3, g + 0.25);
    if (o.rail && o.screen) {
      // a screen (green privacy mesh, slats) from the coping to the rail on posts
      cb.box(paintMat(o.screen, 0.9, 0), F, s0, s1, -0.02, 0.02, g + o.h + 0.06, g + o.rail);
      for (let q = s0; q <= s1; q += 2.0) cb.box(bar, F, q - 0.03, q + 0.03, -0.04, 0.04, g + o.h, g + o.rail + 0.02);
    } else if (o.rail && o.bal) {
      // turned balusters under a coping rail, in the wall's colour
      cb.box(cap, F, s0, s1, -t / 2 - 0.02, t / 2 + 0.02, g + o.rail - 0.1, g + o.rail);
      for (let q = s0 + 0.12; q < s1 - 0.06; q += 0.22) cb.cyl(wall, F, q, 0, 0.055, 0.055, g + o.h + 0.06, g + o.rail - 0.1, 6);
    } else if (o.rail) {
      cb.box(bar, F, s0, s1, -0.025, 0.025, g + o.rail - 0.05, g + o.rail);
      for (let q = s0 + 0.06; q < s1 - 0.03; q += 0.12) cb.box(bar, F, q - 0.012, q + 0.012, -0.012, 0.012, g + o.h + 0.06, g + o.rail);
    }
  }
  for (const [s0, s1, c, kind] of gaps) if (c && kind === 'solid') {
    const top = Math.max(o.rail ?? 0, o.h + 0.2); cb.box(paintMat(c, 0.6, 0.3), F, s0, s1, -0.04, 0.04, g, g + top); cb.solid(F, s0, s1, -0.05, 0.05, g, g + top);
  } else if (c) {
    const top = o.rail ?? o.h + 0.2, m = paintMat(c, 0.5, 0.4);
    cb.box(m, F, s0, s1, -0.03, 0.03, g + 0.05, g + 0.15); cb.box(m, F, s0, s1, -0.03, 0.03, g + top - 0.08, g + top);
    for (let q = s0 + 0.05; q < s1; q += 0.11) cb.box(m, F, q - 0.015, q + 0.015, -0.015, 0.015, g + 0.05, g + top);
    cb.solid(F, s0, s1, -0.05, 0.05, g, g + top);
  }
}
/** The tile eave strip over a cottage front (the aerial roof starts behind it). */
const NO_EAVE_LIP = true;
export function tileEave(cb: CB, F: Fr, L: number, y: number, colour = '#b9634a', depth = 0.9, rise = 0.35) {
  // Only the eave lip: the roof itself comes from refShells (the aerial photo's roof). A deep slab here sat on top
  // of that roof, or stood up over flat-roofed houses (Diogo, 9 Dec: "roofs on top of roofs"). depth / rise are
  // kept in the signature for the callers but capped to a lip that tucks under the shell's roof edge.
  // 10 Dec (Diogo, "you built on top of the others... overlapping the roofs"): even the lip read as a second roof, a red
  // strip along the edge of a beige aerial roof. The aerial roof is the roof: no lip at all.
  void cb; void F; void L; void y; void colour; void depth; void rise;
  if (NO_EAVE_LIP) return;
  depth = Math.min(depth, 0.45); rise = Math.min(rise, 0.22);
  const tile = tileMat(colour), g = new THREE.BufferGeometry();
  const v = [0, 0, 0.45, L, 0, 0.45, L, rise, -0.1, 0, rise, -0.1];
  // vertices in the frame (s, y, o): from the eave line 0.3 m out, rising back over the wall
  const pos: number[] = [];
  for (let i = 0; i < 4; i++) { const [x, z] = F.W(v[i * 3], v[i * 3 + 2]); pos.push(x, y + v[i * 3 + 1], z); }
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
  g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, L, 0, L, 0.55, 0, 0.55], 2)); g.computeVertexNormals();
  const m = new THREE.Mesh(g, tile); (m.material as THREE.Material).side = THREE.DoubleSide; m.castShadow = true; cb.extras.push(m);
}
const matCache = new Map<string, THREE.Material>();
/** Glazed wall tiles in a two-tone checkerboard (the brown "xadrez" fronts of the 1960s-70s houses); uv ~0.6 m a repeat. */
export function checker(c1: string, c2: string): THREE.Material {
  const k = 'ck' + c1 + c2; let m = matCache.get(k);
  if (!m) {
    const t = textTex(64, 64, (x) => { for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { x.fillStyle = (i + j) % 2 ? c1 : c2; x.fillRect(i * 16, j * 16, 16, 16); } x.strokeStyle = 'rgba(230,225,215,0.35)'; x.lineWidth = 1; for (let i = 0; i <= 4; i++) { x.beginPath(); x.moveTo(i * 16, 0); x.lineTo(i * 16, 64); x.moveTo(0, i * 16); x.lineTo(64, i * 16); x.stroke(); } });
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    matCache.set(k, (m = new THREE.MeshStandardMaterial({ map: t, roughness: 0.3 })));
  }
  return m;
}
/** Relief tiles laid in a zigzag (herringbone columns, each tile shaded light to dark like the 1970s "ondulado"
 *  fronts); uv ~0.6 m a repeat. */
export function zigzag(c1: string, c2: string): THREE.Material {
  const k = 'zz' + c1 + c2; let m = matCache.get(k);
  if (!m) {
    // 8 columns a repeat (~0.3 m each on a front), each tile a 16 x 16 rhombus shaded across its width
    const t = textTex(128, 128, (x) => {
      for (let i = 0; i < 8; i++) for (let j = -1; j < 9; j++) {
        const x0 = i * 16, y0 = j * 16, up = i % 2 === 0, g = x.createLinearGradient(x0, 0, x0 + 16, 0);
        g.addColorStop(0, up ? c1 : c2); g.addColorStop(1, up ? c2 : c1); x.fillStyle = g;
        x.beginPath(); x.moveTo(x0, y0 + (up ? 8 : 0)); x.lineTo(x0 + 16, y0 + (up ? 0 : 8)); x.lineTo(x0 + 16, y0 + (up ? 16 : 24)); x.lineTo(x0, y0 + (up ? 24 : 16)); x.closePath(); x.fill();
        x.strokeStyle = 'rgba(90,80,50,0.3)'; x.lineWidth = 1; x.beginPath(); x.moveTo(x0, y0 + (up ? 8 : 0)); x.lineTo(x0 + 16, y0 + (up ? 0 : 8)); x.stroke();
      }
    });
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    matCache.set(k, (m = new THREE.MeshStandardMaterial({ map: t, roughness: 0.35 })));
  }
  return m;
}
/** A pent strip of tile roof projecting OUT from a front (over a ground floor or a porch): from `out` m in front at y
 *  up to the wall face at y + rise; tile underside shows as the soffit. */
export function pentRoof(cb: CB, F: Fr, s0: number, s1: number, y: number, out = 0.8, rise = 0.4, colour = '#c86a48') {
  const tile = tileMat(colour), g = new THREE.BufferGeometry(), pos: number[] = [];
  for (const [s, o, dy] of [[s0, out, 0], [s1, out, 0], [s1, 0, rise], [s0, 0, rise]] as const) { const [x, z] = F.W(s, o); pos.push(x, y + dy, z); }
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
  g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, s1 - s0, 0, s1 - s0, out, 0, out], 2)); g.computeVertexNormals();
  const m = new THREE.Mesh(g, tile); (m.material as THREE.Material).side = THREE.DoubleSide; m.castShadow = true; cb.extras.push(m);
  cb.box(paintMat('#f2efe6', 0.8, 0), F, s0, s1, out - 0.06, out + 0.02, y - 0.12, y);
}

/** A front from a one-line description (the order the photo shows, left to right):
 *  w roller window, l louvred window, L louvred door, A arched glazed door, d glazed door, p panel door, g grilled door, G garage door, s shopfront,
 *  a arched open porch, o open passage, q small square window, '-' a blank bay; ':colour' after a token sets its leaf colour.
 *  row = ground floor, up = each upper floor (repeated up to the eave). */
export interface FrontSpec { wall: string; balFull?: boolean; eaveH?: number; trimW?: number; tilesH?: number; dado?: [number, string]; tiles?: [string, string]; trim?: string; band?: string; row: string; up?: string;
  bal?: string; balSolid?: string; eave?: boolean; parapet?: number; cornice?: boolean; floors?: number }
export function specFront(cb: CB, d: { a: P; b: P; L: number; h: number[]; ring: P[] }, s: FrontSpec,
  house: (cb: CB, h: any) => { F: Fr; L: number; g: number }, mats: { plaster: (c: string) => THREE.Material; tiles: (c: string, sz?: number) => THREE.Material }) {
  const l = d.L, eave = s.eaveH ?? d.h[0], tf = s.trim ? { c: s.trim, w: s.trimW ?? 0.16, p: 0.03 } : { c: '#f4f4f1', w: s.trimW ?? 0.1 };
  // leaf colours read darker in the game than in the photos: lift them a little toward the photo's value
  const lift = (c?: string, k = 0.18) => { if (!c || !/^#[0-9a-f]{6}$/i.test(c)) return c; const v = [1, 3, 5].map((k) => parseInt(c.slice(k, k + 2), 16)); return '#' + v.map((x) => Math.min(255, Math.round(x + (255 - x) * k)).toString(16).padStart(2, '0')).join(''); };
  tf.c = lift(tf.c, 0.1)!;   // surround greys read darker in the game than in the photos too
  const expand = (row: string) => row.replace(/\(([^)]*)\)\*(\d+)/g, (_m, g, n) => Array(+n).fill(g).join(' '));
  const parse = (row: string, y0: number): any[] => { const t = expand(row).split(' ').filter(Boolean); return t.flatMap((tok, i): any[] => {
    const [c, col0] = tok.split(':'), col = lift(col0), s0 = (i + 0.5) * l / t.length, bw = l / t.length;
    switch (c) {
      case 'w': return [{ kind: 'win', s: s0, w: Math.min(1.2, bw - 0.4), y0: y0 + 1.0, h: 1.2, col: col ?? '#efefeb', frame: tf, shutter: 0.94 }];
      case 'c': return [{ kind: 'win', s: s0, w: Math.min(1.0, bw - 0.4), y0: y0 + 0.9, h: 1.4, col: col ?? '#f4f4f1', fill: 'glass', cols: 2, rows: 3, frame: tf }];
      case 'C': return [{ kind: 'win', s: s0, w: Math.min(1.0, bw - 0.4), y0: y0 + 0.9, h: 1.5, col: col ?? '#f4f4f1', fill: 'glass', cols: 2, rows: 3, frame: tf, arch: 0.25 }];
      case 'D': return [{ kind: 'french', s: s0, w: Math.min(1.0, bw - 0.4), y0: y0 + 0.1, h: 2.2, col: col ?? '#f4f4f1', fill: 'glass', cols: 2, rows: 3, frame: tf, bal: true }];
      case 'B': return [{ kind: 'french', s: s0, w: Math.min(1.3, bw - 0.4), y0: y0 + 0.1, h: 2.2, col: col ?? '#f4f4f1', fill: 'glass', cols: 2, rows: 3, frame: tf, balW: bw - 0.2 }];
      case 'P': return [{ kind: 'door2', s: s0, w: Math.max(1, bw - 0.4), y0: y0, h: 2.6, col: '#f2f1ec', fill: 'plain', frame: { c: s.wall, w: 0.25, p: 0.05 }, depth: 2.0 }];
      case 'q': return [{ kind: 'win', s: s0, w: 0.55, y0: y0 + 1.5, h: 0.5, col: col ?? '#f4f4f1', fill: 'glass', cols: 1, rows: 1, frame: tf }];   // small square window
      case 'b': return [{ kind: 'win', s: s0, w: Math.min(1.0, bw - 0.4), y0: y0 + 0.9, h: 1.3, col: col ?? s.wall, fill: 'plain', frame: tf, depth: 0.03 }];
      case 'l': return [{ kind: 'win', s: s0, w: Math.min(1.1, bw - 0.4), y0: y0 + 1.0, h: 1.2, col: col ?? '#f4f4f1', fill: 'louvres', frame: tf }];
      case 'L': return [{ kind: 'door', s: s0, w: Math.min(1.1, bw - 0.3), y0: y0 + 0.05, h: 2.3, col: col ?? '#f4f4f1', fill: 'louvres', frame: tf }];   // louvred door
      case 'A': return [{ kind: 'door', s: s0, w: Math.min(1.2, bw - 0.4), y0: y0 + 0.05, h: 2.7, col: col ?? '#f4f4f1', fill: 'glass', cols: 1, rows: 3, frame: tf, arch: 0.5, depth: 0.35 }];   // arched glazed door
      case 'd': return [{ kind: 'door', s: s0, w: 0.9, y0: y0 + 0.05, h: 2.3, col: col ?? '#f4f4f1', fill: 'glass', cols: 1, rows: 3, frame: tf }];
      case 'p': return [{ kind: 'door', s: s0, w: 0.9, y0: y0 + 0.05, h: 2.3, col: col ?? '#f4f4f1', fill: 'panels', frame: tf }];
      case 'g': return [{ kind: 'door', s: s0, w: 0.9, y0: y0 + 0.05, h: 2.3, col: col ?? '#d9dbdc', fill: 'bars', frame: tf }];
      case 'G': return [{ kind: 'door2', s: s0, w: Math.min(2.8, bw - 0.3), y0: y0 + 0.05, h: 2.4, col: col ?? '#ecebe6', ...(col ? { fill: 'panels' } : { fill: 'alu', shutter: 1 }), frame: tf }];
      case 's': return [{ kind: 'french', s: s0, w: Math.max(1, bw - 0.5), y0: y0 + 0.1, h: 2.5, col: col ?? '#3a3d40', fill: 'glass', cols: Math.max(1, Math.round(bw / 1.4)), rows: 1, frame: { c: col ?? '#3a3d40', w: 0.06 } }];
      case 'a': return [{ kind: 'door2', s: s0, w: Math.min(3.0, bw - 0.5), y0: y0 + 0.05, h: 2.5, col: '#f2f1ec', fill: 'plain', frame: { c: tf.c, w: 0.12 }, arch: 0.8, depth: 0.9 }];
      case 'o': return [{ kind: 'door2', s: s0, w: Math.min(3.0, bw - 0.4), y0: y0, h: 2.7, col: '#efeeea', fill: 'plain', frame: 'none', depth: 4 }];
      default: return [];
    } }); };
  if (!s.up && eave > 4.6 && s.floors !== 0) { const t = expand(s.row).split(' ').filter(Boolean); s = { ...s, up: t.map((k) => (/^[wclC]/.test(k) ? k : /^[dpgGsaoD]/.test(k) ? 'w' : '-')).join(' ') }; }
  const ups: number[] = []; if (s.up) { const n = s.floors ?? Math.max(0, Math.floor((eave - 3.2) / 2.9) + 1); for (let k = 0; k < n && 2.9 * (k + 1) + 2.2 < eave + 0.3; k++) ups.push(2.9 * (k + 1)); }
  const ops = [...parse(s.row, 0), ...ups.flatMap((y) => parse(s.up!, y))];
  const own = ops.filter((o) => o.bal || o.balW).map((o) => (o.balW ? { s0: o.s - o.balW / 2, s1: o.s + o.balW / 2, y: o.y0 - 0.05, d: 0.9, rail: lift(s.bal) ?? '#2a2a2a', edge: '#f2f2ee', ...(s.balSolid ? { solid: 0.9, front: s.balSolid } : {}) } : { s0: o.s - o.w / 2 - 0.25, s1: o.s + o.w / 2 + 0.25, y: o.y0 - 0.05, d: 0.4, rail: lift(s.bal) ?? '#2a2a2a', edge: '#ecebe6' }));
  const h = house(cb, {
    a: d.a, b: d.b, ring: d.ring, eave, wall: mats.plaster(lift(s.wall, 0.08)!), ...(s.parapet ? { parapet: eave + s.parapet } : {}), ...(s.cornice ? { cornice: '#efeeea' } : {}),
    ...(s.tiles ? { base: { y: s.tilesH ?? 2.9, m: checker(lift(s.tiles[0], 0.12)!, lift(s.tiles[1], 0.12)!), uv: 0.6 }, ...(s.dado ? { plinth: { y: s.dado[0], c: s.dado[1], stone: true } } : {}) } : s.dado ? { base: { y: s.dado[0], m: mats.plaster(lift(s.dado[1], 0.1)!) } } : { plinth: { y: 0.3, c: '#d9d7d0' } }),
    bands: s.band ? [{ y0: 2.8, y1: 3.05, c: s.band, p: 0.03 }] : [],
    openings: ops,
    balconies: own.length ? own : s.bal && s.balFull !== false && !/[DB]/.test(expand(s.up ?? '')) && s.balFull ? ups.map((y) => ({ s0: 0.2, s1: l - 0.2, y: y + 0.1, d: 0.8, rail: s.bal!, edge: '#f2f2ee', ...(s.balSolid ? { solid: 0.9, front: s.balSolid } : {}) })) : [],
  });
  if (s.eave) tileEave(cb, h.F, l, h.g + eave + (s.parapet ?? 0), '#c86a48', 0.8, 0.35);
  return h;
}
/** Square glazed tiles of `size` m (mats.tiles ignores its size: one tile per 1.2 m texture repeat). Assumes the
 *  batch's default UV scale (1.2 m per texture repeat), so don't pass a uv / wallUV with it. */
export function tilesAt(c: string, size = 0.15): THREE.Material {
  const k = 'ta' + c + size; let m = matCache.get(k);
  if (!m) {
    const n = Math.max(1, Math.round(1.2 / size)), px = 256, cell = px / n;
    const t = textTex(px, px, (x) => { x.fillStyle = c; x.fillRect(0, 0, px, px); x.strokeStyle = 'rgba(255,255,255,0.15)'; x.lineWidth = Math.max(1, cell * 0.04);
      for (let i = 0; i <= n; i++) { x.beginPath(); x.moveTo(i * cell, 0); x.lineTo(i * cell, px); x.moveTo(0, i * cell); x.lineTo(px, i * cell); x.stroke(); } });
    t.wrapS = t.wrapT = THREE.RepeatWrapping; matCache.set(k, (m = new THREE.MeshStandardMaterial({ map: t, roughness: 0.25 })));
  }
  return m;
}
