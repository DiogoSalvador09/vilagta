// Rua de Oeiras and the streets round Ricardo's building (nº 15 Rua Reinaldo Manuel dos Santos, reinaldo.ts), within
// ~100 m of it, each from its Street View photo (2026-05; Apple Look Around 2019-04 for the river block), the Esri photo
// and the Imovirtual listing of a T4 in the Rua de Oeiras block (2002, 3rd floor). They were generic styles in
// b_rota_casa.ts (OEIRAS_IDS there skips them now):
//  - the 2002 block on the south side of Rua de Oeiras (nº 1, 3, 5 = BL3, BL4): white render, the ground floor and the
//    stair towers in long navy glazed tiles, navy window frames, glass entrance doors in navy frames;
//  - nº 10 and 10-A: five floors, a ground floor in dark slate tiles, cream ceramic cladding above, burgundy window
//    boxes and louvre panels; nº 12 next to it: white, four floors, small iron balconies, a garage and a green door;
//  - nº 14, 16 and 18: the old one-storey warehouses, their render peeling to the brick, rusty steel doors, barred
//    windows, the trades sign; nº 20: the new white block with rounded glass-railed balconies and grey louvres;
//  - nº 22: cream, three floors, solid rounded balconies; nº 24: the one-storey house with a tiled roof, salmon pilasters
//    and brown louvred shutters;
//  - Praceta dos Ideais nº 1 (white, ribbon windows) and nº 2 (white, an orange stair strip and orange balconies);
//  - Av. da República nº 3: the yellow slice of the river block, red bands, the restaurant on the ground floor;
//  - Rua Reinaldo, the house south of the yellow blocks (LOTE 8): cream, marble surrounds, a high blind parapet.
import * as THREE from 'three';
import { paintMat, textTex } from './kit';
import type { CB } from './kit';
import type { RefModule } from './index';
import { house, mats, type Opening, type Balcony, type Band, type HouseSpec } from './facade';
import { phMat } from './phTex';
import { tileMat, hipRoof } from '../kit';

type P2 = [number, number];
const FH = 2.9;

/** house(), with a and b swapped if the outward side came out inside the outline (the openings are symmetric). */
function hs(cb: CB, h: HouseSpec) {
  try { return house(cb, h); } catch { return house(cb, { ...h, a: h.b, b: h.a }); }
}
const wall = (c: string) => phMat('plastered_wall', 1, { color: c });
const len = (a: P2, b: P2) => Math.hypot(b[0] - a[0], b[1] - a[1]);

// ---- tiles drawn here (glazed long navy tiles; cream ceramic cladding; dark slate)
const tileCache = new Map<string, THREE.Material>();
function tileTex(key: string, bg: string, joint: string, rows: number, cols: number, bond: boolean, gloss: number, cb: CB, uv: number) {
  let m = tileCache.get(key);
  if (!m) {
    const t = textTex(256, 256, (x) => {
      x.fillStyle = bg; x.fillRect(0, 0, 256, 256);
      const h = 256 / rows, w = 256 / cols;
      for (let r = 0; r < rows; r++) for (let c = -1; c <= cols; c++) {
        const off = bond && r % 2 ? w / 2 : 0, X = c * w + off, Y = r * h;
        const k = ((r * 7 + c * 13) % 9) / 9;
        x.fillStyle = `rgba(255,255,255,${0.02 + k * 0.06})`; x.fillRect(X + 1, Y + 1, w - 2, h - 2);
        x.strokeStyle = joint; x.lineWidth = 2; x.strokeRect(X, Y, w, h);
      }
    });
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    m = new THREE.MeshStandardMaterial({ map: t, roughness: gloss, metalness: 0.05 });
    tileCache.set(key, m);
  }
  cb.b.setUV(m, uv);
  return m;
}
const navy = (cb: CB) => tileTex('navy', '#1c2550', '#c9ccd6', 16, 2, true, 0.18, cb, 1.2);
const cream = (cb: CB) => tileTex('cream', '#e3d6bd', '#b9ad96', 4, 2, false, 0.35, cb, 1.2);
const slate = (cb: CB) => tileTex('slate', '#30343a', '#1c1e22', 4, 2, false, 0.3, cb, 1.2);

/** A regular grid of windows over n floors (the ground floor done by the caller). */
function upper(L: number, n: number, bays: number, w: (i: number, f: number) => Opening | null): Opening[] {
  const out: Opening[] = [];
  for (let f = 1; f < n; f++) for (let i = 0; i < bays; i++) { const o = w(i, f); if (o) out.push(o); }
  return out;
}
const bayS = (L: number, bays: number, i: number) => (i + 0.5) * L / bays;

// ---------------------------------------------------------------- the 2002 block, Rua de Oeiras nº 1-5 (BL3, BL4)
const BL: { id: number; a: P2; b: P2; ring: P2[]; side?: [P2, P2] }[] = [
  { id: 377019530, a: [200.9, 611.8], b: [183.3, 616.3], ring: [[200.9, 611.8], [204.4, 625.2], [188.8, 629.3], [186.7, 629.9], [186.3, 628.3], [183.3, 616.3]], side: [[204.4, 625.2], [200.9, 611.8]] },
  { id: 377019531, a: [183.3, 616.3], b: [168.5, 620.1], ring: [[186.3, 628.3], [171.9, 632.1], [168.5, 620.1], [183.3, 616.3]] },
  { id: 377019532, a: [168.5, 620.1], b: [153.4, 624.2], ring: [[171.9, 632.1], [156.7, 636.0], [153.4, 624.2], [168.5, 620.1]] },
  { id: 377019533, a: [153.4, 624.2], b: [133.1, 629.7], ring: [[156.7, 636.0], [147.8, 638.4], [149.9, 645.7], [138.7, 648.8], [133.1, 629.7], [153.4, 624.2]] },
];
function blFront(cb: CB, a: P2, b: P2, ring: P2[], mass: boolean, entrance: boolean) {
  const L = len(a, b), n = 4, bays = Math.max(3, Math.round(L / 3.2)), NV = '#1f2a5c';
  const fr = { c: NV, w: 0.07, p: 0.02, sill: true };
  const ent = Math.floor(bays / 2);
  const ops: Opening[] = [], bands: Band[] = [], balc: Balcony[] = [];
  for (let i = 0; i < bays; i++) {
    const s = bayS(L, bays, i);
    if (entrance && i === ent) ops.push({ kind: 'door2', s, w: 2.0, y0: 0.05, h: 2.7, col: NV, fill: 'glass', cols: 2, rows: 3, frame: 'none' });
    else if (i % 3 === 1) ops.push({ kind: 'door', s, w: 2.5, y0: 0.05, h: 2.3, col: '#ecebe6', fill: 'panels', frame: 'none' });   // garages
    else ops.push({ kind: 'win', s, w: 1.2, y0: 1.0, h: 1.2, col: '#f2f2ee', fill: 'alu', shutter: 0.6, frame: fr });
  }
  ops.push(...upper(L, n, bays, (i, f) => {
    const s = bayS(L, bays, i);
    if (entrance && i === ent) return { kind: 'win', s, w: 0.7, y0: f * FH + 1.0, h: 1.0, col: NV, fill: 'glass', frame: 'none' };   // the stair
    if (i % 2 === 0 && f === n - 1) { balc.push({ s0: s - 0.8, s1: s + 0.8, y: f * FH, d: 0.25, rail: '#d9dbe0' }); return { kind: 'french', s, w: 1.4, y0: f * FH + 0.05, h: 2.1, col: '#f2f2ee', fill: 'glass', cols: 2, shutter: 0.35, frame: fr }; }
    return { kind: 'win', s, w: i % 2 ? 1.2 : 1.6, y0: f * FH + 0.95, h: 1.25, col: '#f2f2ee', fill: 'alu', shutter: 0.45, frame: fr };
  }));
  // the tiled stair tower over the entrance, and a tiled pier at each end
  if (entrance) { const s = bayS(L, bays, ent); bands.push({ y0: 0, y1: n * FH + 0.5, c: NV, s0: s - 1.25, s1: s + 1.25, p: 0.03, mat: navy(cb) }); }
  bands.push({ y0: 0, y1: n * FH + 0.5, c: NV, s0: 0, s1: 0.6, p: 0.02, mat: navy(cb) }, { y0: 0, y1: n * FH + 0.5, c: NV, s0: L - 0.6, s1: L, p: 0.02, mat: navy(cb) });
  hs(cb, {
    a, b, ring, eave: n * FH + 0.1, parapet: n * FH + 0.5, wall: wall('#f6f5f1'), wallUV: 2,
    base: { y: 3.0, m: navy(cb) }, cornice: '#f1f0ec', bands, openings: ops, balconies: balc, mass,
  });
}

// ---------------------------------------------------------------- nº 10, 10-A (cream cladding, burgundy) and nº 12
const N10: P2[] = [[169.9, 602.8], [168.3, 596.3], [179.1, 593.6], [175.3, 580.6], [192.2, 576.3], [199.5, 602.6], [180.9, 607.7], [179.5, 602.7], [173.0, 604.4], [174.4, 609.5], [172.0, 610.2]];
function claddedFront(cb: CB, a: P2, b: P2, ring: P2[], mass: boolean, n: number) {
  const L = len(a, b), bays = Math.max(2, Math.round(L / 3.0)), BU = '#7b2635';
  const ops: Opening[] = [], bands: Band[] = [];
  for (let i = 0; i < bays; i++) {
    const s = bayS(L, bays, i);
    if (i === Math.floor(bays / 2)) ops.push({ kind: 'door', s, w: 1.2, y0: 0.05, h: 2.4, col: BU, fill: 'glass', rows: 2, frame: { c: BU, w: 0.12, p: 0.05 } });
    else if (i % 3 === 0) ops.push({ kind: 'door', s, w: 2.4, y0: 0.05, h: 2.3, col: '#e9e5da', fill: 'panels', frame: 'none' });
    else ops.push({ kind: 'win', s, w: 1.3, y0: 1.0, h: 1.1, col: '#f2f2ee', fill: 'alu', shutter: 0.5, frame: { c: BU, w: 0.12, p: 0.06 } });
  }
  ops.push(...upper(L, n, bays, (i, f) => {
    const s = bayS(L, bays, i);
    if (i % 2 === 0) return { kind: 'french', s, w: 0.9, y0: f * FH + 0.05, h: 2.15, col: '#f2f2ee', fill: 'glass', shutter: 0.4, frame: { c: BU, w: 0.18, p: 0.25 } };
    return { kind: 'win', s, w: 1.3, y0: f * FH + 0.95, h: 1.2, col: '#f2f2ee', fill: 'alu', shutter: 0.5, frame: { c: '#d8ccb3', w: 0.06, p: 0.02 } };
  }));
  // the burgundy louvre panels (a slatted screen over one bay in three)
  for (let i = 1; i < bays; i += 3) { const s = bayS(L, bays, i); bands.push({ y0: FH + 0.2, y1: (n - 1) * FH + 2.6, c: BU, s0: s - 1.0, s1: s + 1.0, p: 0.12, mat: louvre(cb) }); }
  hs(cb, { a, b, ring, eave: n * FH + 0.1, parapet: n * FH + 0.6, wall: cream(cb), base: { y: FH, m: slate(cb) }, cornice: '#e3d6bd', bands, openings: ops, mass });
}
let louvreM: THREE.Material | null = null;
function louvre(cb: CB) {
  if (!louvreM) {
    const t = textTex(64, 64, (x) => { x.fillStyle = '#5c1824'; x.fillRect(0, 0, 64, 64); x.fillStyle = '#8a2c3c'; for (let y = 0; y < 64; y += 8) x.fillRect(0, y, 64, 5); });
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    louvreM = new THREE.MeshStandardMaterial({ map: t, roughness: 0.5, metalness: 0.2 });
  }
  cb.b.setUV(louvreM, 0.5);
  return louvreM;
}

// ---------------------------------------------------------------- the old warehouses, nº 14, 16, 18
const WH: { id: number; a: P2; b: P2; ring: P2[]; doors: Opening[] }[] = [
  { id: 377019526, a: [155.2, 614.8], b: [163.2, 612.6], ring: [[163.2, 612.6], [155.2, 614.8], [153.0, 607.4], [161.1, 605.2]],
    doors: [{ kind: 'door2', s: 5.2, w: 3.0, y0: 0, h: 3.3, col: '#7c4b36', fill: 'panels', frame: { c: '#d8c9a8', w: 0.25, p: 0.05 } }, { kind: 'door', s: 1.8, w: 2.2, y0: 0, h: 2.3, col: '#ece9e0', fill: 'panels', frame: 'none' }] },
  { id: 377019527, a: [147.8, 616.9], b: [155.2, 614.8], ring: [[155.2, 614.8], [147.8, 616.9], [145.7, 609.4], [153.0, 607.4]],
    doors: [{ kind: 'door', s: 1.2, w: 1.3, y0: 0, h: 2.4, col: '#9aa0a2', fill: 'panels', frame: 'none' }, { kind: 'win', s: 3.4, w: 0.8, y0: 1.3, h: 0.8, col: '#6b3f2a', fill: 'iron', frame: 'none' }, { kind: 'win', s: 4.4, w: 0.8, y0: 1.3, h: 0.8, col: '#6b3f2a', fill: 'iron', frame: 'none' }, { kind: 'door', s: 6.6, w: 2.4, y0: 0, h: 2.4, col: '#efede6', fill: 'panels', frame: 'none' }] },
  { id: 377019528, a: [142.0, 618.4], b: [147.8, 616.9], ring: [[147.8, 616.9], [142.0, 618.4], [139.9, 611.0], [145.7, 609.4]],
    doors: [{ kind: 'door2', s: 2.2, w: 1.6, y0: 0, h: 2.4, col: '#a5aaa9', fill: 'panels', frame: 'none' }, { kind: 'win', s: 4.2, w: 0.8, y0: 1.3, h: 0.8, col: '#6b3f2a', fill: 'iron', frame: 'none' }, { kind: 'win', s: 5.1, w: 0.8, y0: 1.3, h: 0.8, col: '#6b3f2a', fill: 'iron', frame: 'none' }] },
];
let signT: THREE.Texture | null = null;
function tradeSign(): THREE.Material {
  // the trades board on nº 16/18: white, a blue logo panel on the left and rows of blue lettering (unreadable in the photo,
  // so lines, not words)
  if (!signT) signT = textTex(256, 128, (x) => {
    x.fillStyle = '#f4f6f8'; x.fillRect(0, 0, 256, 128); x.fillStyle = '#3a7cc4'; x.fillRect(6, 10, 70, 92);
    x.fillStyle = '#ffffff'; x.fillRect(18, 30, 46, 6); x.fillRect(18, 48, 46, 6); x.fillRect(18, 66, 30, 6);
    x.fillStyle = '#244f8e'; for (let i = 0; i < 4; i++) x.fillRect(96 - (i % 2) * 8, 16 + i * 22, 140, 8);
    x.fillStyle = '#1b2b45'; x.fillRect(6, 110, 244, 8);
    x.strokeStyle = '#7a8a9a'; x.lineWidth = 3; x.strokeRect(1, 1, 254, 126);
  });
  return new THREE.MeshStandardMaterial({ map: signT, roughness: 0.5 });
}

// ---------------------------------------------------------------- build
function build(cb: CB) {
  // Rua de Oeiras 1-5
  BL.forEach((k) => { blFront(cb, k.a, k.b, k.ring, true, true); if (k.side) blFront(cb, k.side[0], k.side[1], k.ring, false, false); });

  // nº 10 (two fronts: the car park and Rua de Oeiras), 10-A, 12
  claddedFront(cb, [199.5, 602.6], [192.2, 576.3], N10, true, 5);
  claddedFront(cb, [180.9, 607.7], [199.5, 602.6], N10, false, 5);
  claddedFront(cb, [174.4, 609.5], [180.9, 607.7], [[180.9, 607.7], [174.4, 609.5], [173.0, 604.4], [179.5, 602.7]], true, 5);
  {
    const a: P2 = [163.2, 612.6], b: P2 = [172.0, 610.2], L = len(a, b);
    const ops: Opening[] = [
      { kind: 'door', s: 2.2, w: 2.6, y0: 0.05, h: 2.3, col: '#efede6', fill: 'panels', frame: 'none' },
      { kind: 'door', s: 4.6, w: 1.0, y0: 0.05, h: 2.3, col: '#2f5a3c', fill: 'panels', frame: { c: '#e5e2da', w: 0.08 } },
      { kind: 'win', s: 6.7, w: 1.2, y0: 1.0, h: 1.2, col: '#f2f2ee', fill: 'alu', shutter: 0.5, frame: { c: '#e5e2da', w: 0.08, sill: true } },
    ];
    const balc: Balcony[] = [];
    for (let f = 1; f < 4; f++) for (const s of [2.4, 6.4]) {
      ops.push({ kind: 'french', s, w: 1.1, y0: f * FH + 0.05, h: 2.1, col: '#f2f2ee', fill: 'glass', cols: 2, shutter: 0.4, frame: 'none' });
      balc.push({ s0: s - 0.9, s1: s + 0.9, y: f * FH, d: 0.6, rail: '#2b2d30' });
    }
    hs(cb, { a, b, ring: [[172.0, 610.2], [163.2, 612.6], [161.1, 605.2], [169.9, 602.8]], eave: 4 * FH + 0.1, parapet: 4 * FH + 0.5, wall: wall('#f7f6f2'), wallUV: 2, base: { y: 0.4, m: wall('#dcd9d2') }, cornice: '#f1f0ec', openings: ops, balconies: balc });
    void L;
  }

  // nº 14, 16, 18: the old warehouses
  for (const k of WH) {
    const h = hs(cb, { a: k.a, b: k.b, ring: k.ring, eave: 4.6, parapet: 5.1, wall: mats.weathered('#dcbf95'), base: { y: 0.5, m: mats.weathered('#c9ab82') }, cornice: '#d9c7a6', openings: k.doors });
    if (k.id === 377019527 || k.id === 377019528) cb.box(tradeSign(), h.F, 0.6, 2.6, 0.02, 0.05, h.g + 2.7, h.g + 3.7);
  }

  // nº 20: the new white block
  {
    const ring: P2[] = [[142.0, 618.4], [130.9, 621.5], [128.8, 614.0], [139.9, 611.0]];
    for (const [a, b, mass] of [[[130.9, 621.5], [142.0, 618.4], true], [[128.8, 614.0], [130.9, 621.5], false]] as [P2, P2, boolean][]) {
      const L = len(a, b), bays = Math.max(2, Math.round(L / 3.2)), ops: Opening[] = [], balc: Balcony[] = [], bands: Band[] = [];
      for (let i = 0; i < bays; i++) {
        const s = bayS(L, bays, i);
        if (mass && i === 1) ops.push({ kind: 'door2', s, w: 1.6, y0: 0.35, h: 2.4, col: '#d9dadb', fill: 'glass', rows: 2, frame: { c: '#e8e2d4', w: 0.12 } });
        else ops.push({ kind: 'win', s, w: 1.3, y0: 1.1, h: 1.2, col: '#f2f2ee', fill: 'alu', shutter: 0.6, frame: 'none' });
      }
      ops.push(...upper(L, 4, bays, (i, f) => ({ kind: 'french', s: bayS(L, bays, i), w: 1.8, y0: f * FH + 0.05, h: 2.2, col: '#e6e8ea', fill: 'glass', cols: 3, frame: 'none' })));
      for (let f = 1; f < 4; f++) balc.push({ s0: 0.3, s1: L - 0.3, y: f * FH, d: 1.1, glass: true, rail: '#c8cdd2', edge: '#f4f4f2' });
      for (let i = 0; i < bays - 1; i++) { const s = (i + 1) * L / bays; bands.push({ y0: FH, y1: 4 * FH, c: '#8f9498', s0: s - 0.35, s1: s + 0.35, p: 0.15, mat: paintMat('#8f9498', 0.5, 0.3) }); }
      hs(cb, { a, b, ring, eave: 4 * FH + 0.1, parapet: 4 * FH + 0.6, wall: wall('#f8f7f3'), wallUV: 2, base: { y: 0.5, m: phMat('marble_01', 0.6, { color: '#e6dccb', rough: 0.5 }) }, cornice: '#f3f2ee', bands, openings: ops, balconies: balc, mass });
    }
  }

  // nº 22: cream, three floors, solid rounded balconies
  {
    const a: P2 = [108.8, 628.6], b: P2 = [123.1, 624.7], L = len(a, b), bays = 4;
    const ops: Opening[] = [], balc: Balcony[] = [];
    for (let i = 0; i < bays; i++) {
      const s = bayS(L, bays, i);
      ops.push(i === bays - 1 ? { kind: 'door', s: L - 0.9, w: 1.0, y0: 0.15, h: 2.3, col: '#f2f2ee', fill: 'glass', rows: 3, frame: { c: '#f2efe6', w: 0.1 } }
        : { kind: 'win', s, w: 1.2, y0: 1.0, h: 1.15, col: '#f2f2ee', fill: 'alu', shutter: 0.55, frame: 'none' });
    }
    ops.push(...upper(L, 3, bays, (i, f) => ({ kind: i % 2 ? 'win' : 'french', s: bayS(L, bays, i), w: 1.2, y0: f * FH + (i % 2 ? 0.95 : 0.05), h: i % 2 ? 1.2 : 2.1, col: '#f2f2ee', fill: 'alu', shutter: 0.5, frame: 'none' })));
    for (let f = 1; f < 3; f++) for (let i = 0; i < bays; i += 2) { const s = bayS(L, bays, i); balc.push({ s0: s - 1.4, s1: s + 1.4, y: f * FH, d: 1.0, front: '#f6f5f1', solid: 1.0 }); }
    hs(cb, { a, b, ring: [[108.8, 628.6], [106.8, 621.5], [121.1, 617.6], [123.1, 624.7]], eave: 3 * FH + 0.1, parapet: 3 * FH + 0.4, wall: wall('#f4e4ba'), wallUV: 2, base: { y: 0.7, m: tileTex('beige', '#d8c9a6', '#b8a988', 4, 4, false, 0.4, cb, 1.0) }, cornice: '#f1e6c8', openings: ops, balconies: balc });
  }

  // nº 24: the one-storey house with a tiled roof
  {
    const ring: P2[] = [[108.8, 628.6], [101.2, 630.7], [98.1, 618.9], [105.5, 616.8], [106.8, 621.5]];
    const a: P2 = [98.1, 618.9], b: P2 = [101.2, 630.7], L = len(a, b), SA = '#b97a68';
    const bands: Band[] = [0.25, L / 2, L - 0.25].map((s) => ({ y0: 0, y1: 3.6, c: SA, s0: s - 0.25, s1: s + 0.25, p: 0.04 }));
    const ops: Opening[] = [L * 0.27, L * 0.73].map((s) => ({ kind: 'win' as const, s, w: 1.0, y0: 0.9, h: 1.5, col: '#5b3a28', fill: 'louvres' as const, frame: { c: SA, w: 0.14, p: 0.03, sill: true } }));
    const h = hs(cb, { a, b, ring, eave: 3.6, wall: wall('#f6e8c6'), wallUV: 2, base: { y: 0.6, m: wall(SA) }, bands, openings: ops, roof: false });
    // the roof: red clay tiles, eaves over the street (the photo)
    const D = 7.2;
    cb.geo(tileMat('#b5523a'), hipRoof(L + 0.4, D + 0.4, 1.6, 0.35), h.F, L / 2, -D / 2 + 0.2, h.g + 3.6);
  }

  // Praceta dos Ideais nº 1: white, ribbon windows
  {
    const a: P2 = [127.8, 658.0], b: P2 = [121.7, 636.6], L = len(a, b), n = 4, bays = 4;
    const ops: Opening[] = [];
    for (let f = 0; f < n; f++) for (let i = 0; i < bays; i++) {
      const s = bayS(L, bays, i);
      ops.push({ kind: 'win', s, w: i % 2 ? 3.4 : 2.2, y0: f * FH + 1.0, h: 1.25, col: '#e9eaeb', fill: 'glass', cols: i % 2 ? 4 : 3, frame: { c: '#d9d7d1', w: 0.05, sill: true } });
    }
    hs(cb, { a, b, ring: [[111.9, 639.3], [121.7, 636.6], [127.8, 658.0], [117.9, 660.9]], eave: n * FH + 0.1, parapet: n * FH + 0.5, wall: wall('#f7f6f2'), wallUV: 2, base: { y: 0.3, m: wall('#e2dfd8') }, cornice: '#f2f1ed', openings: ops });
  }
  // Praceta dos Ideais nº 2: white, an orange stair strip and orange-edged balconies
  {
    const a: P2 = [90.8, 667.7], b: P2 = [112.3, 661.6], L = len(a, b), n = 5, bays = 7, OR = '#e1952f';
    const ops: Opening[] = [], balc: Balcony[] = [];
    const st = 2;
    for (let i = 0; i < bays; i++) {
      const s = bayS(L, bays, i);
      ops.push(i === st ? { kind: 'door2', s, w: 1.6, y0: 0.05, h: 2.4, col: '#f2f2ee', fill: 'glass', rows: 2, frame: { c: OR, w: 0.12 } }
        : { kind: 'win', s, w: 1.1, y0: 1.0, h: 1.15, col: '#f2f2ee', fill: 'alu', shutter: 0.55, frame: 'none' });
    }
    ops.push(...upper(L, n, bays, (i, f) => {
      const s = bayS(L, bays, i);
      if (i === st) return { kind: 'win', s, w: 0.5, y0: f * FH + 1.2, h: 0.8, col: '#f2f2ee', fill: 'glass', frame: 'none' };
      if (i >= 4 && i % 2 === 0) { balc.push({ s0: s - 1.3, s1: s + 1.3, y: f * FH, d: 0.9, rail: '#25272a', edge: OR }); return { kind: 'french', s, w: 1.3, y0: f * FH + 0.05, h: 2.1, col: '#f2f2ee', fill: 'glass', cols: 2, shutter: 0.4, frame: 'none' }; }
      return { kind: 'win', s, w: 1.1, y0: f * FH + 0.95, h: 1.15, col: '#f2f2ee', fill: 'alu', shutter: 0.5, frame: 'none' };
    }));
    const s = bayS(L, bays, st);
    hs(cb, { a, b, ring: [[112.3, 661.6], [115.3, 672.1], [93.9, 678.6], [90.8, 667.7]], eave: n * FH + 0.1, parapet: n * FH + 0.5, wall: wall('#f7f6f2'), wallUV: 2,
      base: { y: 0.4, m: wall('#e3e0d9') }, cornice: '#f2f1ed', bands: [{ y0: 2.5, y1: n * FH + 0.5, c: OR, s0: s - 0.45, s1: s + 0.45, p: 0.04 }], openings: ops, balconies: balc });
  }

  // Av. da República nº 3: the yellow slice of the river block, red bands, the restaurant
  {
    const a: P2 = [266.3, 620.0], b: P2 = [263.5, 609.2], L = len(a, b), n = 5, RD = '#c4432f';
    const ops: Opening[] = [
      { kind: 'win', s: L * 0.3, w: 3.0, y0: 0.5, h: 2.3, col: '#2b2b2b', fill: 'glass', cols: 2, frame: { c: '#e9e6df', w: 0.15 } },
      { kind: 'door', s: L * 0.72, w: 1.2, y0: 0.05, h: 2.5, col: '#2b2b2b', fill: 'glass', rows: 2, frame: { c: '#e9e6df', w: 0.15 } },
    ];
    const balc: Balcony[] = [];
    for (let f = 1; f < n; f++) {
      ops.push({ kind: 'win', s: L * 0.28, w: 1.3, y0: f * FH + 0.9, h: 1.25, col: '#f2f2ee', fill: 'alu', shutter: 0.45, frame: { c: '#f3f1ea', w: 0.14, p: 0.04, sill: true } });
      ops.push({ kind: 'french', s: L * 0.72, w: 1.3, y0: f * FH + 0.05, h: 2.15, col: '#f2f2ee', fill: 'glass', cols: 2, shutter: 0.35, frame: 'none' });
      balc.push({ s0: L * 0.72 - 1.2, s1: L * 0.72 + 1.2, y: f * FH, d: 0.8, rail: '#2a2c2e' });
    }
    const bands: Band[] = [];
    for (let f = 1; f < n; f++) bands.push({ y0: f * FH - 0.25, y1: f * FH + 0.1, c: RD, p: 0.03 });
    const h = hs(cb, { a, b, ring: [[263.5, 609.2], [266.3, 620.0], [260.8, 621.3], [258.0, 610.6]], eave: n * FH + 0.1, parapet: n * FH + 0.5, wall: wall('#f0c24f'), wallUV: 2,
      base: { y: 0.6, m: phMat('marble_01', 0.6, { color: '#c9c7c0', rough: 0.5 }) }, cornice: '#f3f1ea', bands, openings: ops, balconies: balc });
    // the restaurant's round red sign in the window
    const t = textTex(128, 128, (x) => { x.clearRect(0, 0, 128, 128); x.fillStyle = '#c62f2b'; x.beginPath(); x.arc(64, 64, 60, 0, Math.PI * 2); x.fill(); x.fillStyle = '#ffffff'; x.fillRect(30, 58, 68, 10); });
    cb.box(new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: 0.6 }), h.F, L * 0.3 - 0.6, L * 0.3 + 0.6, 0.0, 0.03, h.g + 1.1, h.g + 2.3);
  }

  // the two white houses on the west arm of Rua de Oeiras: 377019534 (a rounded solid balcony, a garage) and 377019535
  // (LOTE 18: a black door, a glazed porch with an awning, a long black-railed balcony)
  {
    const a: P2 = [138.7, 648.8], b: P2 = [142.8, 663.6], L = len(a, b);
    const ops: Opening[] = [
      { kind: 'door', s: 2.0, w: 1.0, y0: 0.1, h: 2.2, col: '#2a2c2e', fill: 'iron', frame: { c: '#e9e7e1', w: 0.08 } },
      { kind: 'win', s: 4.4, w: 1.2, y0: 0.9, h: 1.1, col: '#f2f2ee', fill: 'alu', shutter: 0.4, frame: { c: '#e9e7e1', w: 0.08, sill: true } },
      { kind: 'door', s: 8.2, w: 3.2, y0: 0.05, h: 2.3, col: '#55585b', fill: 'panels', frame: 'none' },
      { kind: 'win', s: 12.4, w: 1.2, y0: 0.9, h: 1.1, col: '#f2f2ee', fill: 'alu', shutter: 0.4, frame: 'none' },
    ];
    const balc: Balcony[] = [{ s0: 0.3, s1: 3.6, y: FH, d: 1.0, front: '#f6f5f1', solid: 1.0 }];
    for (let f = 1; f < 3; f++) for (const s of [2.0, 5.6, 9.0, 12.4]) ops.push(f === 1 && s === 2.0
      ? { kind: 'french', s, w: 1.3, y0: f * FH + 0.05, h: 2.1, col: '#f2f2ee', fill: 'glass', cols: 2, shutter: 0.4, frame: 'none' }
      : { kind: 'win', s, w: 1.3, y0: f * FH + 0.9, h: 1.2, col: '#f2f2ee', fill: 'alu', shutter: 0.55, frame: 'none' });
    hs(cb, { a, b, ring: [[149.9, 645.7], [156.2, 644.0], [160.4, 658.8], [142.8, 663.6], [138.7, 648.8]], eave: 3 * FH + 0.1, parapet: 3 * FH + 0.4, wall: wall('#f7f6f2'), wallUV: 2, base: { y: 0.35, m: wall('#dcd9d2') }, cornice: '#f1f0ec', openings: ops, balconies: balc });
    void L;
  }
  {
    const a: P2 = [142.8, 663.6], b: P2 = [146.6, 677.5];
    const ops: Opening[] = [
      { kind: 'door', s: 3.0, w: 1.0, y0: 0.2, h: 2.2, col: '#1e1f21', fill: 'panels', frame: { c: '#ecebe6', w: 0.12, stone: true } },
      { kind: 'win', s: 6.6, w: 3.8, y0: 0.2, h: 2.3, col: '#d8d9d6', fill: 'glass', cols: 3, frame: 'none' },
      { kind: 'win', s: 11.6, w: 1.2, y0: 0.9, h: 1.1, col: '#f2f2ee', fill: 'alu', shutter: 0.4, frame: 'none' },
    ];
    const balc: Balcony[] = [];
    for (let f = 1; f < 3; f++) {
      for (const s of [2.5, 5.2, 7.9]) ops.push({ kind: 'french', s, w: 1.5, y0: f * FH + 0.05, h: 2.1, col: '#f2f2ee', fill: 'glass', cols: 2, shutter: 0.3, frame: 'none' });
      ops.push({ kind: 'win', s: 11.6, w: 1.2, y0: f * FH + 0.9, h: 1.2, col: '#f2f2ee', fill: 'alu', shutter: 0.5, frame: 'none' });
      balc.push({ s0: 1.4, s1: 9.0, y: f * FH, d: 0.9, rail: '#202224' });
    }
    const h = hs(cb, { a, b, ring: [[158.5, 659.4], [159.3, 662.3], [155.0, 663.6], [158.1, 674.4], [146.6, 677.5], [142.8, 663.6]], eave: 3 * FH + 0.1, parapet: 3 * FH + 0.4, wall: wall('#f7f6f2'), wallUV: 2, base: { y: 0.35, m: wall('#dcd9d2') }, cornice: '#f1f0ec', openings: ops, balconies: balc });
    // the porch: a wooden lower panel and an awning over it
    cb.box(paintMat('#8a5a3a', 0.8, 0), h.F, 4.6, 8.6, 0.0, 1.6, h.g, h.g + 0.9);
    cb.box(paintMat('#e9e6dc', 0.85, 0), h.F, 4.4, 8.8, 0.0, 1.8, h.g + 2.55, h.g + 2.65);
  }

  // the pink house south of nº 15 (377019538; its outline as reinaldo.ts trims it for the wider nº 15): pink over a grey
  // veined marble plinth, marble-framed windows, a white louvred door; upstairs a white box out over the street on the
  // south half with a recessed balcony and a burgundy railing
  {
    const a: P2 = [215.2, 661.5], b: P2 = [213.7, 655.8], L = len(a, b), MF = { c: '#cfd1cf', w: 0.1, p: 0.03, stone: true, sill: true };
    const ops: Opening[] = [
      { kind: 'door', s: 0.6, w: 0.85, y0: 0.05, h: 2.2, col: '#f4f4f0', fill: 'louvres', frame: 'none' },
      { kind: 'win', s: 2.2, w: 0.9, y0: 1.0, h: 0.95, col: '#f2f2ee', fill: 'alu', shutter: 0.35, frame: MF },
      { kind: 'win', s: 4.3, w: 1.5, y0: 1.0, h: 0.95, col: '#f2f2ee', fill: 'alu', shutter: 0.35, frame: MF },
      { kind: 'win', s: 4.6, w: 1.2, y0: FH + 0.9, h: 1.1, col: '#f2f2ee', fill: 'alu', shutter: 0.6, frame: MF },
    ];
    const ring: P2[] = [[213.7, 655.8], [215.2, 661.5], [204.6, 664.3], [202.7, 664.7], [201.3, 659.0]];
    const h = hs(cb, { a, b, ring, eave: 2 * FH + 0.2, parapet: 2 * FH + 0.5, wall: wall('#f4cfc2'), wallUV: 2, base: { y: 0.65, m: phMat('marble_01', 0.6, { color: '#9da3a6', rough: 0.45 }) }, cornice: '#f3f1ec', openings: ops });
    const white = wall('#f8f7f3'), y1 = h.g + FH - 0.15, y2 = h.g + 2 * FH + 0.5;
    cb.box(white, h.F, 0, 3.3, 0, 0.8, y1, y1 + 0.3);                 // the box's floor slab
    cb.box(white, h.F, 0, 0.25, 0, 0.8, y1, y2); cb.box(white, h.F, 3.05, 3.3, 0, 0.8, y1, y2);   // its cheeks
    cb.box(white, h.F, 0, 3.3, 0, 0.8, y2 - 0.6, y2);                 // and head
    const bur = paintMat('#7a2a2a', 0.5, 0.2);
    cb.box(bur, h.F, 0.25, 3.05, 0.72, 0.78, y1 + 0.3 + 0.95, y1 + 0.3 + 1.0);
    for (let s2 = 0.35; s2 < 3.0; s2 += 0.14) cb.box(bur, h.F, s2, s2 + 0.025, 0.73, 0.77, y1 + 0.3, y1 + 1.25);
    cb.box(paintMat('#f2f2ee', 0.5, 0.1), h.F, 0.6, 2.7, -0.02, 0.0, y1 + 0.3, y1 + 2.4);   // the shuttered french window behind
    void L;
  }

  // Rua Reinaldo, LOTE 8: cream, marble surrounds and plinth, a high blind parapet with a marble lozenge
  {
    const a: P2 = [178.1, 679.9], b: P2 = [192.1, 676.1], L = len(a, b), MB = '#e8e5de';
    const fr = { c: MB, w: 0.18, p: 0.05, stone: true, sill: true };
    const ops: Opening[] = [
      { kind: 'win', s: L * 0.3, w: 1.0, y0: 1.0, h: 1.1, col: '#3b3d40', fill: 'alu', shutter: 0.9, frame: fr },
      { kind: 'door', s: L * 0.55, w: 1.0, y0: 0.15, h: 2.3, col: '#f2f1ec', fill: 'panels', frame: { ...fr, w: 0.3 }, depth: 0.6 },
      { kind: 'win', s: L * 0.82, w: 1.0, y0: 1.0, h: 1.1, col: '#3b3d40', fill: 'alu', shutter: 0.9, frame: fr },
    ];
    const h = hs(cb, { a, b, ring: [[192.1, 676.1], [178.1, 679.9], [175.6, 670.2], [189.6, 666.7]], eave: 4.6, parapet: 5.1, wall: wall('#efe7d2'), wallUV: 2,
      base: { y: 0.6, m: phMat('marble_01', 0.6, { color: '#ecebe6', rough: 0.45 }) }, cornice: MB,
      bands: [{ y0: 3.3, y1: 3.45, c: MB, p: 0.05 }, { y0: 0, y1: 5.1, c: MB, s0: 0, s1: 0.3, p: 0.03 }], openings: ops });
    cb.geo(paintMat(MB, 0.4, 0), new THREE.BoxGeometry(0.55, 0.55, 0.06).rotateZ(Math.PI / 4), h.F, L * 0.5, 0.05, h.g + 4.05);
  }
}

const mod: RefModule = {
  name: 'oeiras',
  ids: [377019538, 377019534, 377019535, 377019525, 377019526, 377019527, 377019528, 377019529, 377019530, 377019531, 377019532, 377019533, 377019541, 377019542, 377019543, 264603286, 264634673, 264603273, 264603275, 285896747],
  build,
};
export default mod;
