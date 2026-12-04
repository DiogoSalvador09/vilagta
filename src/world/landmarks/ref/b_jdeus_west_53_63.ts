// Rua João de Deus, west side, nº 63 down to nº 53, and the north side of Rua dos Combatentes west of the crossing,
// from Diogo's photos (Street View 2026-05), on the align.json fronts. Openings in the order the photos show them.
//  - 63 (OSM 377482066): cream, three storeys: the big sectional garage door in cream stone cladding; a balcony with a
//    dark rail and a window with its roller shutter above.
//  - 61 / 59 (377478568, 377478569): one long white single storey with a stepped parapet: two brown 2x3 casements in
//    grey surrounds, the pale green door with its little grille light, a tall brown louvred shutter, a dark 2x2 casement
//    and a blanked panel.
//  - the Combatentes corner (377478563): white under a scalloped tile eave, yellow base and yellow surrounds: the brown
//    door with its glazed arched light, the window.
//  - its neighbour on Combatentes (377478564): white with yellow surrounds, corner pilasters and base: the brown
//    double door under its glazed transom, the window.
//  - "32" (377478562): the five-storey block: the aluminium-and-glass entrance, windows with roller shutters over
//    panels of blue-and-white striped tiles, a white marble base.
//  - 57 (377478601): cream, two storeys under a hipped tile roof, cream stone up to the first floor; green roller
//    shutters with green grilles under them, an arched door, green-shuttered windows upstairs with iron balconettes and
//    a little arched window (Combatentes face); on João de Deus the green-shuttered window and the curved green balcony.
//  - 55 (377478602): mustard tiles, the narrow white grille door and the window with its roller shutter, a parapet of
//    pierced blocks.
//  - 53 (377486873): green-and-white patterned tiles over a fish-scale grey plinth: the white grille door, the window
//    with its roller shutter; pierced-block panels in the cream parapet, a pergola on the roof.
import * as THREE from 'three';
import { Fr, type P, paintMat, rangeRoof, textTex } from './kit';
import type { CB } from './kit';
import type { RefModule } from './index';
import { house, mats } from './facade';

const rep = (t: THREE.Texture) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
let claustraM: THREE.Material | null = null;
/** A panel of pierced concrete blocks (claustra) set into a parapet. */
function claustra(cb: CB, F: Fr, g: number, s0: number, s1: number, y0: number, y1: number) {
  claustraM ??= new THREE.MeshStandardMaterial({ roughness: 0.9, transparent: true, alphaTest: 0.5, map: rep(textTex(64, 64, (x) => {
    x.fillStyle = '#efece3'; x.fillRect(0, 0, 64, 64); x.clearRect(10, 10, 16, 16); x.clearRect(38, 10, 16, 16); x.clearRect(10, 38, 16, 16); x.clearRect(38, 38, 16, 16);
  })) });
  const t = (claustraM as THREE.MeshStandardMaterial).map!.clone(); t.repeat.set((s1 - s0) / 0.4, (y1 - y0) / 0.4); t.needsUpdate = true;
  const m = (claustraM as THREE.MeshStandardMaterial).clone(); m.map = t;
  cb.box(paintMat('#2c2a27', 0.9, 0), F, s0, s1, -0.2, -0.19, g + y0, g + y1);
  cb.plane(m, F, (s0 + s1) / 2, -0.05, g + (y0 + y1) / 2, s1 - s0, y1 - y0, { transparent: true });
}

function build(cb: CB) {
  const W = mats.plaster('#f6f6f2'), yel = '#e5b543', greyS = { c: '#b5b3aa', w: 0.13, stone: true };
  // ---- 63 ----
  const h63 = house(cb, {
    a: [-185.3, 181.4], b: [-186.4, 177.2], ring: [[-185.3, 181.4], [-186.4, 177.2], [-190.1, 178.1], [-189.0, 182.4]],
    eave: 9.6, wall: mats.plaster('#ead8b4'), base: { y: 2.75, m: mats.stone('#e8dcc3') },
    openings: [
      { kind: 'win', s: 2.15, w: 3.3, y0: 0.05, h: 2.45, col: '#e6e6e2', fill: 'alu', shutter: 1.0, cols: 1, rows: 1, frame: 'none' },
      { kind: 'french', s: 2.15, w: 1.6, y0: 3.3, h: 2.1, col: '#3a3b3d', fill: 'glass', cols: 2, rows: 1, frame: 'none', shutter: 0.3 },
      { kind: 'win', s: 2.15, w: 1.2, y0: 6.6, h: 1.3, col: '#efefea', frame: { c: '#f1f0ea', w: 0.08, sill: true }, shutter: 0.6 },
    ],
    balconies: [{ s0: 0.4, s1: 4.0, y: 3.3, d: 0.85, rail: '#2c2f31', edge: '#ece4d2' }],
  });
  void h63;
  // ---- 61 / 59: one long white single storey (s from the south end) ----
  const par = (L: number, F: Fr, g: number) => { for (let s = 0.6; s < L - 0.6; s += 2.0) cb.box(paintMat('#e9e8e2', 0.8, 0), F, s, s + 1.2, -0.01, 0.04, g + 3.45, g + 3.75); };
  const h59 = house(cb, {
    a: [-179.9, 201.1], b: [-182.0, 193.1], ring: [[-179.9, 201.1], [-182.0, 193.1], [-193.4, 196.1], [-191.6, 203.0], [-190.1, 202.6], [-189.8, 203.7], [-184.7, 202.5]],
    eave: 3.3, parapet: 3.95, wall: W, plinth: { y: 0.3, c: '#cfcdc5' }, cornice: '#eeede7',
    openings: [
      { kind: 'win', s: 2.0, w: 1.05, y0: 0.95, h: 1.35, col: '#4a2f22', cols: 2, rows: 3, frame: { ...greyS, sill: true } },
      { kind: 'win', s: 4.0, w: 1.05, y0: 0.95, h: 1.35, col: '#4a2f22', cols: 2, rows: 3, frame: { ...greyS, sill: true } },
      { kind: 'door', s: 6.6, w: 0.85, y0: 0.05, h: 2.15, col: '#9fd3c0', fill: 'panels', frame: { c: '#eeede7', w: 0.06 } },
      { kind: 'win', s: 7.75, w: 0.55, y0: 0.4, h: 1.8, col: '#3f2a1e', fill: 'louvres', frame: 'none' },
    ],
  });
  cb.box(paintMat('#2d2a27', 0.6, 0.2), h59.F, 6.45, 6.75, -0.21, -0.2, h59.g + 1.55, h59.g + 1.85);    // the door's little grille light
  par(h59.L, h59.F, h59.g);
  const h61 = house(cb, {
    a: [-182.0, 193.1], b: [-183.7, 187.0], ring: [[-182.0, 193.1], [-183.7, 187.0], [-196.3, 190.3], [-194.7, 196.4]],
    eave: 3.3, parapet: 3.95, wall: W, plinth: { y: 0.3, c: '#cfcdc5' }, cornice: '#eeede7',
    openings: [{ kind: 'win', s: 2.0, w: 0.9, y0: 1.0, h: 1.25, col: '#2f2a26', cols: 2, rows: 2, frame: { ...greyS, sill: true } }],
  });
  cb.box(paintMat('#f1f1ec', 0.7, 0), h61.F, 2.85, 3.35, -0.01, 0.05, h61.g + 1.0, h61.g + 2.25);          // the blanked panel
  par(h61.L, h61.F, h61.g);
  // ---- the Combatentes corner (377478563): its front on Combatentes, its João de Deus side plain ----
  const ring63: P[] = [[-179.9, 201.1], [-176.9, 212.3], [-181.8, 213.6], [-184.7, 202.5]];
  const yb = (s1: number) => [{ y0: 0, y1: 0.55, c: yel }, { y0: 0, y1: 3.3, c: yel, s0: s1 - 0.25, s1 }];
  const c63 = house(cb, {
    a: ring63[2], b: ring63[1], ring: ring63, eave: 3.3, wall: W, roof: false, bands: yb(5.07),
    openings: [
      { kind: 'door', s: 0.75, w: 0.85, y0: 0.05, h: 2.4, col: '#5a3825', fill: 'panels', frame: { c: yel, w: 0.15 }, arch: 0.3 },
      { kind: 'win', s: 3.2, w: 1.1, y0: 1.0, h: 1.2, col: '#3a2a20', cols: 2, rows: 1, frame: { c: yel, w: 0.2 } },
    ],
  });
  house(cb, { a: ring63[1], b: ring63[0], ring: ring63, mass: false, roof: false, eave: 3.3, wall: W, bands: [{ y0: 0, y1: 0.55, c: yel }], openings: [] });
  // the scalloped tile eave and its roof
  rangeRoof(cb, c63.F, c63.L, 11.4, c63.g + 3.3, 1.5, 0.35, '#b26b4c');
  // ---- its neighbour (377478564) ----
  const h64 = house(cb, {
    a: [-186.8, 215.0], b: [-181.8, 213.6], ring: [[-186.8, 215.0], [-181.8, 213.6], [-184.7, 202.5], [-189.8, 203.7]],
    eave: 3.6, parapet: 4.2, wall: W, cornice: '#f1f0ea',
    bands: [{ y0: 0, y1: 0.5, c: yel }, { y0: 0, y1: 3.6, c: yel, s0: 0, s1: 0.28 }, { y0: 0, y1: 3.6, c: yel, s0: 4.92, s1: 5.2 }],
    openings: [
      { kind: 'door2', s: 1.6, w: 1.25, y0: 0.05, h: 2.6, col: '#5d3a24', fill: 'panels', frame: { c: yel, w: 0.15 } },
      { kind: 'win', s: 3.8, w: 0.8, y0: 1.0, h: 1.15, col: '#efefea', cols: 2, rows: 1, frame: { c: yel, w: 0.15 } },
    ],
  });
  cb.box(paintMat('#2f3a42', 0.15, 0.4), h64.F, 1.05, 2.15, -0.21, -0.2, h64.g + 2.2, h64.g + 2.6);       // the glazed transom
  // ---- "32" (377478562): the five-storey block on Combatentes ----
  const stripes = new THREE.MeshStandardMaterial({ roughness: 0.25, map: rep(textTex(64, 64, (x) => { for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? '#f2f2ef' : '#253f8e'; x.fillRect(0, i * 8, 64, 8); } })) });
  const ring62: P[] = [[-207.1, 208.4], [-206.1, 208.1], [-206.4, 206.8], [-192.9, 203.3], [-190.1, 202.6], [-189.8, 203.7], [-186.8, 215.0], [-204.3, 219.6]];
  const winS = [5.5, 9.5, 13.5];
  const h62 = house(cb, {
    a: ring62[7], b: ring62[6], ring: ring62, eave: 14.8, wall: mats.plaster('#e9e6dc'), plinth: { y: 0.8, c: '#e6e3dc', stone: true },
    openings: [
      { kind: 'door', s: 2.3, w: 1.3, y0: 0.05, h: 2.6, col: '#dcdedc', fill: 'glass', cols: 1, rows: 2, frame: { c: '#eeeeea', w: 0.1 } },
      ...winS.map((s) => ({ kind: 'win' as const, s, w: 1.3, y0: 1.5, h: 0.95, col: '#eeeee9', frame: 'none' as const, shutter: 0.75 })),
      ...[3.6, 6.4, 9.2, 12.0].flatMap((y0) => [2.3, ...winS].map((s) => ({ kind: 'win' as const, s, w: 1.2, y0, h: 1.3, col: '#eeeee9', frame: { c: '#f1f0ea', w: 0.08, sill: true }, shutter: 0.5 }))),
    ],
  });
  for (const s of winS) cb.box(stripes, h62.F, s - 0.75, s + 0.75, -0.01, 0.03, h62.g + 0.8, h62.g + 1.45);
  cb.box(paintMat('#f1f0ea', 0.6, 0), h62.F, 0, h62.L, 0, 0.5, h62.g + 3.0, h62.g + 3.2);
  // ---- 57 (377478601): Combatentes face (s from the João de Deus corner west) ----
  const ring57: P[] = [[-172.6, 226.5], [-184.5, 229.5], [-185.9, 223.6], [-174.1, 220.5]];
  const grn = '#2c6a4a', cream = mats.plaster('#efe2bd'), cst = mats.stone('#eadfc4');
  const grille = (F: Fr, g: number, s: number, y: number) => { for (let k = -3; k <= 3; k++) cb.box(paintMat(grn, 0.5, 0.3), F, s + k * 0.14 - 0.012, s + k * 0.14 + 0.012, 0.02, 0.05, g + y, g + y + 0.45); cb.box(paintMat(grn, 0.5, 0.3), F, s - 0.5, s + 0.5, 0.02, 0.05, g + y + 0.42, g + y + 0.47); };
  const n57 = house(cb, {
    a: ring57[3], b: ring57[2], ring: ring57, mass: false, roof: false, eave: 6.6, wall: cream, base: { y: 2.9, m: cst },
    openings: [
      { kind: 'win', s: 2.6, w: 1.1, y0: 1.0, h: 1.25, col: grn, fill: 'alu', shutter: 1.0, frame: 'none' },
      { kind: 'door', s: 5.3, w: 0.95, y0: 0.05, h: 2.4, col: '#ece4cc', fill: 'panels', frame: 'none', arch: 0.4 },
      { kind: 'win', s: 6.9, w: 0.8, y0: 1.0, h: 1.25, col: grn, fill: 'alu', shutter: 1.0, frame: 'none' },
      { kind: 'french', s: 2.6, w: 1.0, y0: 3.4, h: 2.0, col: grn, fill: 'alu', shutter: 0.9, frame: { c: '#f2ede0', w: 0.1 } },
      { kind: 'win', s: 5.3, w: 0.5, y0: 4.2, h: 1.0, col: '#efefea', cols: 1, rows: 2, frame: { c: '#f2ede0', w: 0.08 }, arch: 0.25 },
      { kind: 'french', s: 6.9, w: 0.8, y0: 3.4, h: 2.0, col: grn, fill: 'alu', shutter: 0.9, frame: { c: '#f2ede0', w: 0.1 } },
    ],
  });
  for (const s of [2.6, 6.9]) { grille(n57.F, n57.g, s, 0.45); grille(n57.F, n57.g, s, 3.45); }
  const e57 = house(cb, {
    a: ring57[0], b: ring57[3], ring: ring57, mass: false, roof: false, eave: 6.6, wall: W, base: { y: 2.9, m: cst },
    openings: [
      { kind: 'win', s: 1.2, w: 1.2, y0: 0.6, h: 1.7, col: grn, fill: 'alu', shutter: 1.0, frame: { c: '#f1f0ea', w: 0.12 } },
      { kind: 'french', s: 1.2, w: 1.05, y0: 3.3, h: 2.2, col: grn, fill: 'alu', shutter: 1.0, frame: { c: '#f1f0ea', w: 0.12 } },
    ],
    balconies: [{ s0: 0.45, s1: 1.95, y: 3.3, d: 0.55, rail: grn, edge: '#f1f0ea' }],
  });
  grille(e57.F, e57.g, 1.2, 0.05);
  cb.mass(paintMat('#e3ded2', 0.9, 0), [n57.F.W(0.3, -0.3), n57.F.W(n57.L, -0.3), ring57[1], e57.F.W(0, -0.3)], n57.g - 0.5, n57.g + 6.6);
  rangeRoof(cb, n57.F, n57.L, 6.1, n57.g + 6.6, 1.6, 0.4, '#b26b4c');
  // ---- 55: mustard tiles ----
  const mustard = mats.tiles('#c9a24c', 0.12);
  const h55 = house(cb, {
    a: [-171.4, 231.2], b: [-172.6, 226.5], ring: [[-171.4, 231.2], [-172.6, 226.5], [-184.5, 229.5], [-183.4, 234.1]],
    eave: 3.3, parapet: 4.2, wall: mats.plaster('#f2efe6'), base: { y: 2.6, m: mustard, uv: 0.12 }, plinth: { y: 0.45, c: '#cfd0cb', stone: true },
    openings: [
      { kind: 'door', s: 0.95, w: 0.75, y0: 0.05, h: 2.15, col: '#f1f1ed', fill: 'glass', cols: 2, rows: 5, frame: { c: '#f1f0ea', w: 0.06 } },
      { kind: 'win', s: 3.0, w: 1.15, y0: 0.95, h: 1.2, col: '#efefea', frame: { c: '#f1f0ea', w: 0.08, sill: true }, shutter: 0.95 },
    ],
  });
  claustra(cb, h55.F, h55.g, 0.5, 2.3, 3.45, 3.95);
  // ---- 53: patterned tiles over a fish-scale plinth ----
  const scale = new THREE.MeshStandardMaterial({ roughness: 0.4, map: rep(textTex(64, 64, (x) => {
    x.fillStyle = '#d6d7d3'; x.fillRect(0, 0, 64, 64); x.strokeStyle = '#a9aca8'; x.lineWidth = 2;
    for (let r = 0; r < 3; r++) for (let c = -1; c < 3; c++) { x.beginPath(); x.arc(c * 32 + (r % 2) * 16 + 16, r * 24, 16, 0, Math.PI); x.stroke(); }
  })) });
  const h53 = house(cb, {
    a: [-170.3, 235.4], b: [-171.4, 231.2], ring: [[-170.3, 235.4], [-171.4, 231.2], [-183.4, 234.1], [-182.6, 237.1], [-182.3, 238.5]],
    eave: 3.4, parapet: 4.3, wall: mats.plaster('#efe2bd'), base: { y: 2.6, m: mats.azulejo('#3f6b57', '#7fa38f'), uv: 0.3 },
    openings: [
      { kind: 'door', s: 1.2, w: 0.8, y0: 0.05, h: 2.15, col: '#f1f1ed', fill: 'glass', cols: 2, rows: 5, frame: { c: '#f1f0ea', w: 0.06 } },
      { kind: 'win', s: 3.0, w: 1.1, y0: 0.95, h: 1.2, col: '#efefea', frame: { c: '#f1f0ea', w: 0.08, sill: true }, shutter: 0.95 },
    ],
  });
  cb.box(scale, h53.F, -0.01, h53.L + 0.01, -0.01, 0.03, h53.g - 0.1, h53.g + 0.55);
  claustra(cb, h53.F, h53.g, 0.4, 1.6, 3.5, 3.95);
  claustra(cb, h53.F, h53.g, 2.4, 3.8, 3.5, 3.95);
  // the wooden pergola on its roof
  const wood = paintMat('#7a5a3e', 0.9, 0);
  for (const s of [0.8, 3.2]) cb.box(wood, h53.F, s - 0.05, s + 0.05, -2.6, -2.5, h53.g + 3.4, h53.g + 5.2);
  for (let k = 0; k < 6; k++) cb.box(wood, h53.F, 0.6, 3.4, -2.9 + k * 0.12 - 0.03, -2.9 + k * 0.12 + 0.03, h53.g + 5.2, h53.g + 5.3);
}

const mod: RefModule = {
  name: 'jdeus-west-53-63',
  ids: [377482066, 377478568, 377478569, 377478563, 377478564, 377478562, 377478601, 377478602, 377486873],
  build,
};
export default mod;
