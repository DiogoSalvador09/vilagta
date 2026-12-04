// Shared builder for the plain apartment and town blocks along Ricardo's drive route (b_rota_*.ts): one house() front on
// the street from a short style (colours, storeys, base, balcony kind, brick panels, a shop ground floor), so a street
// of ordinary blocks is a data table. Not a ref module itself (the loader only picks up b_*.ts).
import * as THREE from 'three';
import { paintMat, textTex } from './kit';
import type { CB } from './kit';
import { house, mats, type Opening, type Balcony, type Band } from './facade';

export type P2 = [number, number];
export interface Blk { id: number; lv: number; a: P2; b: P2; ring: P2[] }
export interface Style {
  wall: string;
  floors?: number;
  base?: string; baseY?: number; baseStone?: boolean;
  /** window surround colour ('none' for plain reveals) */
  frame?: string;
  /** balconies: open railed, solid fronted, glass, none; every nth bay */
  balc?: 'rail' | 'solid' | 'glass' | 'none'; balcEvery?: number; balcCol?: string; rail?: string;
  /** brick-tile panels on every other bay (the newer blocks) */
  brick?: string;
  /** shopfront glazing on the ground floor in this colour */
  shops?: string;
  /** vertical colour strips on every third bay */
  strip?: string;
  /** a flat roof railing / parapet height above the last floor */
  parapet?: number;
  bayW?: number;
}

let brickM: THREE.Material | null = null;
function brick(c: string, cb: CB): THREE.Material {
  if (!brickM) {
    const t = textTex(64, 32, (x) => {
      x.fillStyle = c; x.fillRect(0, 0, 64, 32); x.strokeStyle = 'rgba(255,245,230,0.55)'; x.lineWidth = 2;
      for (const y of [1, 17]) { x.beginPath(); x.moveTo(0, y); x.lineTo(64, y); x.stroke(); }
      for (const [xx, y0] of [[1, 1], [33, 1], [17, 17], [49, 17]]) { x.beginPath(); x.moveTo(xx, y0); x.lineTo(xx, y0 + 16); x.stroke(); }
      x.fillStyle = 'rgba(120,60,30,0.12)'; for (let i = 0; i < 20; i++) x.fillRect((i * 37) % 64, (i * 13) % 32, 14, 6);
    });
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    brickM = new THREE.MeshStandardMaterial({ map: t, roughness: 0.8 });
    cb.b.setUV(brickM, 0.5);
  }
  return brickM;
}

export function block(cb: CB, k: Blk, st: Style) {
  const n = st.floors ?? Math.min(6, Math.max(2, k.lv + 1));
  const L = Math.hypot(k.b[0] - k.a[0], k.b[1] - k.a[1]), FH = 2.9;
  const nb = Math.max(1, Math.round(L / (st.bayW ?? 3.3)));
  const bays: number[] = []; for (let i = 0; i < nb; i++) bays.push((i + 0.5) * L / nb);
  const door = bays[Math.floor((nb - 1) / 2)];
  const fr = st.frame === 'none' ? 'none' as const : { c: st.frame ?? '#e6e2d8', w: 0.1, p: 0.03, sill: true };
  const ops: Opening[] = [], balc: Balcony[] = [], bands: Band[] = [];
  const every = st.balcEvery ?? 2;
  bays.forEach((s, i) => {
    const bw = Math.min(L / nb - 0.4, st.shops ? 2.8 : 1.3);
    if (s === door) ops.push({ kind: 'door', s, w: 1.05, y0: 0.05, h: 2.3, col: '#ddd9d0', fill: 'glass', frame: fr === 'none' ? 'none' : { ...fr, sill: false } });
    else if (st.shops) ops.push({ kind: 'win', s, w: bw, y0: 0.1, h: 2.6, col: st.shops, fill: 'glass', cols: 2, rows: 1, frame: 'none' });
    else ops.push({ kind: 'win', s, w: Math.min(bw, 1.2), y0: 0.9, h: 1.2, col: '#f4f4f0', fill: 'alu', shutter: 0.55, frame: fr });
    for (let f = 1; f < n; f++) {
      const y = f * FH, hasB = st.balc && st.balc !== 'none' && i % every === 0;
      if (hasB) ops.push({ kind: 'french', s, w: 1.4, y0: y + 0.02, h: 2.15, col: '#f4f4f0', fill: 'glass', cols: 2, rows: 1, shutter: 0.4, frame: 'none' });
      else ops.push({ kind: 'win', s, w: Math.min(L / nb - 0.5, 1.2), y0: y + 0.9, h: 1.2, col: '#f4f4f0', fill: 'alu', shutter: 0.5, frame: fr });
      if (hasB) balc.push(st.balc === 'glass'
        ? { s0: s - 1.3, s1: s + 1.3, y, d: 0.9, glass: true, rail: st.rail ?? '#c9cdd0' }
        : { s0: s - 1.3, s1: s + 1.3, y, d: 0.9, rail: st.rail ?? '#3a3d40', ...(st.balc === 'solid' ? { front: st.balcCol ?? st.wall, solid: 1.0 } : {}) });
    }
    if (st.strip && i % 3 === 1) bands.push({ y0: FH, y1: n * FH + (st.parapet ?? 0.4), c: st.strip, s0: s - 0.9, s1: s + 0.9, p: 0.02 });
  });
  if (st.brick) bays.forEach((s, i) => { if (i % 2 === 1) bands.push({ y0: st.shops ? FH : 0, y1: n * FH + (st.parapet ?? 0.4), c: st.brick!, s0: s - L / nb / 2, s1: s + L / nb / 2, p: 0.02, mat: brick(st.brick!, cb) }); });
  const h = house(cb, {
    a: k.a, b: k.b, ring: k.ring, eave: n * FH + 0.15, parapet: n * FH + (st.parapet ?? 0.4), wall: mats.plaster(st.wall),
    base: st.base ? { y: st.baseY ?? 0.5, m: st.baseStone ? mats.stone(st.base) : mats.plaster(st.base) } : undefined,
    cornice: '#ebe7de', bands, openings: ops, balconies: balc,
  });
  if (st.shops) cb.box(paintMat('#e9e6df', 0.7, 0), h.F, 0, L, -0.02, 0.12, h.g + 2.75, h.g + 2.95);
  return h;
}

/** ids of a block table, for a module's literal ids list check. */
export const idsOf = (t: Blk[]) => t.map((k) => k.id);

const logos = new Map<string, THREE.Texture>();
/** A real shop logo from public/assets/tex/logos (see its LICENSE.txt). */
export function logoTex(name: 'lidl' | 'aldi'): THREE.Texture {
  let t = logos.get(name);
  if (!t) {
    t = new THREE.TextureLoader().load(`${import.meta.env.BASE_URL}assets/tex/logos/${name}.jpg`);
    t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    logos.set(name, t);
  }
  return t;
}
