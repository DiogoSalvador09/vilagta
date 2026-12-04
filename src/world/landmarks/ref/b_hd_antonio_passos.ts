// The block between Rua General Humberto Delgado (south side), Rua Jacinto José de Andrade and Rua Dr. António
// Passos (west side), from Diogo's photos (Street View 2026-05), on the align.json fronts. Openings laid out from the
// photos (order and spacing read off each one); faces with no photo are left plain.
//  - Humberto Delgado 49 (OSM 606411055): the pink two-storey on the Jacinto corner: a beige stone base, a window, a
//    tall narrow door, a corner window; a deep solid balcony slab across the first floor.
//  - the old sage-green two-storey round the António Passos corner (606411056 with 606413484/486/488/481, the map's
//    slivers of it): weathered, a stone plinth, a thin moulding between the floors; on Humberto Delgado the ornate
//    green door with its iron grille, a shuttered window, two narrow green plank doors (one marked "L"); on António
//    Passos windows and green carved double doors (nº 65, 67) in limestone frames; casements upstairs.
//  - António Passos 61 (606411057): white single storey, yellow plinth, yellow band and surrounds, the brown door with
//    its lace curtain, the shuttered window, the stepped parapet with yellow panels.
//  - António Passos 59 (606411061): salmon tiles to the lintels, white above; the white louvred window, the white
//    barred door; a parapet pierced with little square vents.
//  - António Passos 57 (606411060): blue-and-ochre azulejos on the ground floor, the white door, the shuttered window;
//    a balcony with a dark blue tiled front and a black railing; two French windows upstairs.
import { type P, ccw, paintMat } from './kit';
import type { RefModule } from './index';
import { house, mats, type Opening } from './facade';
import type { CB } from './kit';

const C0: P = [-125.0, 143.0];                       // the António Passos corner
const J0: P = [-148.9, 149.7];                       // the Jacinto corner
const K1: P = [-139.8, 147.1];                       // green / pink
const AP: P[] = [[-120.5, 158.9], [-119.3, 163.1], [-117.8, 168.6], [-116.4, 173.9]];

function build(cb: CB) {
  const sage = mats.weathered('#a7b096'), pink = mats.weathered('#e7c3b3');
  const green = '#33554a', lime = { c: '#e2d8c2', w: 0.13, stone: true };
  // ---- the pink corner house ----
  house(cb, {
    a: K1, b: J0, ring: [K1, J0, [-147.4, 155.1], [-135.4, 151.8]],
    eave: 6.9, wall: pink, wallUV: 2.5,
    base: { y: 1.0, m: mats.stone('#d9cdb5') },
    bands: [{ y0: 3.12, y1: 3.2, c: '#f1ece4' }],
    openings: [
      { kind: 'win', s: 3.5, w: 1.1, y0: 1.05, h: 1.25, col: '#e9e6dd', cols: 2, rows: 1, frame: { c: '#f2efe8', w: 0.1, sill: true } },
      { kind: 'door', s: 6.6, w: 0.8, y0: 0.05, h: 2.4, col: '#7a5a3c', fill: 'glass', cols: 1, rows: 3, frame: { c: '#f2efe8', w: 0.1 } },
      { kind: 'win', s: 8.4, w: 0.7, y0: 1.05, h: 1.25, col: '#e9e6dd', cols: 1, rows: 2, frame: { c: '#f2efe8', w: 0.1, sill: true } },
      { kind: 'french', s: 3.5, w: 1.1, y0: 3.3, h: 2.1, col: '#e9e6dd', frame: 'none' },
      { kind: 'win', s: 7.0, w: 0.9, y0: 4.0, h: 1.3, col: '#e9e6dd', frame: 'none', shutter: 0.3 },
    ],
    balconies: [{ s0: 1.4, s1: 8.9, y: 3.2, d: 0.8, solid: 0.95, front: '#e9cbbd' }],
    cornice: '#f1ece4',
  });
  // ---- the sage-green house: Humberto Delgado front (s from the corner west) ----
  const ringG: P[] = [C0, ...[AP[0]], [-132.5, 162.1], [-135.4, 151.8], K1];
  const upHD: Opening[] = [2.5, 7.0, 11.0, 14.0].map((s, i) => ({ kind: 'win', s, w: 0.9, y0: 4.0, h: 1.25, col: '#e7e3da', frame: lime, shutter: [0.2, 0.9, 0.5, 0][i] }));
  const hd = house(cb, {
    a: C0, b: K1, ring: ringG, mass: false, eave: 6.9, wall: sage, wallUV: 2.5,
    plinth: { y: 0.65, c: '#c8c2b4', stone: true },
    bands: [{ y0: 3.25, y1: 3.33, c: '#d8d4c6', p: 0.05 }],
    openings: [
      { kind: 'door2', s: 4.8, w: 1.2, y0: 0.08, h: 2.55, col: green, fill: 'iron', frame: lime },
      { kind: 'win', s: 7.0, w: 0.85, y0: 1.0, h: 1.0, col: '#efeee8', frame: { c: '#f1f0ea', w: 0.1, sill: true }, shutter: 0.95 },
      { kind: 'door', s: 11.2, w: 0.7, y0: 0.05, h: 2.2, col: green, frame: lime },
      { kind: 'door', s: 14.2, w: 0.9, y0: 0.05, h: 2.35, col: '#2f4f45', frame: lime },
      ...upHD,
    ],
    cornice: '#d8d4c6', roof: false,
  });
  // ---- its António Passos front (s from the south end north) ----
  const upAP: Opening[] = [1.3, 3.8, 6.7, 8.4, 10.2, 12.5, 14.8].map((s, i) => ({ kind: 'win', s, w: 0.85, y0: 4.0, h: 1.25, col: '#ecebe4', frame: lime, cols: 2, rows: 2, shutter: i % 3 === 1 ? 0.6 : 0 }));
  const ap = house(cb, {
    a: AP[0], b: C0, ring: ringG, mass: false, eave: 6.9, wall: sage, wallUV: 2.5,
    plinth: { y: 0.65, c: '#c8c2b4', stone: true },
    bands: [{ y0: 3.25, y1: 3.33, c: '#d8d4c6', p: 0.05 }],
    openings: [
      { kind: 'win', s: 1.3, w: 0.85, y0: 1.0, h: 1.1, col: '#ecebe4', frame: lime, cols: 2, rows: 2 },
      { kind: 'door', s: 2.6, w: 0.8, y0: 0.05, h: 2.3, col: green, frame: lime },
      { kind: 'win', s: 3.8, w: 0.85, y0: 1.0, h: 1.1, col: '#ecebe4', frame: lime, cols: 2, rows: 2 },
      { kind: 'door', s: 5.0, w: 0.8, y0: 0.05, h: 2.3, col: green, frame: lime },
      { kind: 'door2', s: 6.6, w: 1.05, y0: 0.05, h: 2.45, col: green, fill: 'iron', frame: lime },
      { kind: 'win', s: 8.2, w: 0.95, y0: 1.0, h: 1.15, col: '#ecebe4', frame: lime, cols: 2, rows: 2 },
      { kind: 'door2', s: 9.8, w: 1.1, y0: 0.05, h: 2.5, col: green, fill: 'iron', frame: lime },
      { kind: 'door2', s: 11.6, w: 1.1, y0: 0.05, h: 2.5, col: green, fill: 'iron', frame: lime },
      { kind: 'win', s: 13.6, w: 0.9, y0: 1.0, h: 1.15, col: '#ecebe4', frame: lime, cols: 2, rows: 2, shutter: 0.8 },
      { kind: 'win', s: 15.4, w: 0.9, y0: 1.0, h: 1.15, col: '#ecebe4', frame: lime, cols: 2, rows: 2 },
      ...upAP,
    ],
    cornice: '#d8d4c6',
  });
  // the corner house's one volume, set back from both its fronts (so neither front's openings are filled from behind)
  cb.mass(paintMat('#e3ded2', 0.9, 0), ccw([hd.F.W(0.3, -0.3), hd.F.W(hd.L, -0.3), [-135.4, 151.8], [-132.5, 162.1], ap.F.W(0, -0.3)]), hd.g - 0.5, hd.g + 6.9);
  cb.mass(paintMat('#bdb8ad', 0.95, 0), ccw(ringG), hd.g + 6.88, hd.g + 6.91, false);
  // ---- António Passos 61 ----
  const yel = '#e2c56a';
  const h61 = house(cb, {
    a: AP[1], b: AP[0], ring: [AP[1], AP[0], [-132.5, 162.1], [-131.2, 166.4]], eave: 3.4, parapet: 4.3,
    wall: mats.plaster('#f5f4ef'), plinth: { y: 0.55, c: yel },
    bands: [{ y0: 2.62, y1: 2.78, c: yel }],
    openings: [
      { kind: 'door', s: 1.1, w: 0.85, y0: 0.05, h: 2.2, col: '#6b4a32', fill: 'glass', cols: 1, rows: 1, frame: { c: yel, w: 0.12 } },
      { kind: 'win', s: 3.0, w: 1.0, y0: 0.95, h: 1.3, col: '#efeee8', frame: { c: yel, w: 0.12, sill: true }, shutter: 0.9 },
    ],
  });
  // the stepped parapet: a raised middle with yellow panels
  const y61 = (v: number) => h61.g + v;
  cb.box(mats.plaster('#f5f4ef'), h61.F, 1.3, 3.1, -0.22, 0.02, y61(4.3), y61(4.95));
  for (const s0 of [0.25, 1.55, 3.25]) cb.box(mats.paint(yel), h61.F, s0, s0 + (s0 === 1.55 ? 1.3 : 0.85), -0.01, 0.03, y61(3.65), y61(s0 === 1.55 ? 4.7 : 4.1));
  // ---- António Passos 59 ----
  const h59 = house(cb, {
    a: AP[2], b: AP[1], ring: [AP[2], AP[1], [-131.2, 166.4], [-129.6, 171.7]], eave: 3.6, parapet: 4.3,
    wall: mats.plaster('#f5f4ef'), base: { y: 2.75, m: mats.tiles('#e7a985', 0.2), uv: 0.2 },
    openings: [
      { kind: 'win', s: 2.3, w: 1.0, y0: 0.9, h: 1.35, col: '#f2f1ec', fill: 'louvres', frame: { c: '#f2f1ec', w: 0.1, sill: true } },
      { kind: 'door', s: 4.3, w: 0.85, y0: 0.05, h: 2.2, col: '#f1f0ea', fill: 'glass', cols: 2, rows: 4, frame: { c: '#f2f1ec', w: 0.1 } },
    ],
  });
  for (let s = 0.6; s < h59.L - 0.4; s += 0.42) cb.box(mats.paint('#3a3936'), h59.F, s - 0.08, s + 0.08, -0.24, -0.23, h59.g + 3.85, h59.g + 4.05);
  // ---- António Passos 57 ----
  house(cb, {
    a: AP[3], b: AP[2], ring: [AP[3], AP[2], [-129.6, 171.7], [-128.4, 177.0]], eave: 6.3,
    wall: mats.plaster('#f4f3ee'), base: { y: 3.0, m: mats.azulejo(), uv: 0.3 },
    openings: [
      { kind: 'door', s: 1.5, w: 0.8, y0: 0.05, h: 2.2, col: '#f1f0ea', fill: 'panels', frame: { c: '#e9e7df', w: 0.1 } },
      { kind: 'win', s: 3.4, w: 1.2, y0: 1.0, h: 1.25, col: '#f1f0ea', frame: { c: '#e9e7df', w: 0.1, sill: true }, shutter: 1.0 },
      { kind: 'french', s: 2.0, w: 0.9, y0: 3.05, h: 2.1, col: '#f1f0ea', frame: 'none' },
      { kind: 'french', s: 4.0, w: 0.9, y0: 3.05, h: 2.1, col: '#f1f0ea', frame: 'none' },
    ],
    balconies: [{ s0: 0.2, s1: 5.3, y: 3.05, d: 0.75, solid: 0.55, front: '#1f3557', rail: '#1c1d1f' }],
    cornice: '#f1f0ea',
  });
}

const mod: RefModule = {
  name: 'hd-antonio-passos',
  ids: [606411055, 606411056, 606413484, 606413486, 606413488, 606413481, 606413478, 606411057, 606411061, 606411060],
  build,
};
export default mod;
