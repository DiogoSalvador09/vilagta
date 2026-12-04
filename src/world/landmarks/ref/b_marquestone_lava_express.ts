// The yellow block on Avenida da República by the op-art mural (OSM 285870791, "Marquestone International SUL"), the
// Lava Express laundry (República 241), the tall Exército block w376092907, Rua Jornal do Algarve 8, Rua João de Deus
// 72, Rua Jacinto José de Andrade 67, Rua Dr. José Guimarães 45 and prédio w376217302, and prédios on Ramirez, Arriaga,
// Exército and Cândido dos Reis, from Diogo's photos (Street View 2026-05 / 2024-09 / 2023-08), on the align.json fronts.
//  - The yellow block (285870791), east front (s from the south): white tiles below: a garage, a louvred door, the
//    office front, the red door, a glass front; yellow floors above with white-railed balconies.
//  - Lava Express (376092900), east front: the laundry's glass front under its blue sign.
//  - w376092907, west front (s from the north): white, many storeys: the grille door and the shop front behind a
//    folding security grille.
//  - w376977558, north front (s from the east): a derelict single storey, peeling, with old casements in moulded frames.
//  - w376995234, east front (s from the south): white over grey: the brown door "23", a brown louvred window; a recessed
//    railed loggia above.
//  - w376995293, west front (s from the north): cream over marble: a brown door, a window.
//  - João de Deus 72 (377303025), west front (s from the north): white over marble: a brown louvred window, the brown
//    door in a porch under a tiled canopy behind a black gate, a louvred window.
//  - Jornal 8 (286613022), west front (s from the north): peach: windows behind green grilles, the aluminium door.
//  - José Guimarães 45 (376217325), east front (s from the south): white, weathered, under a tiled roof: the brown glazed
//    double door, a wood casement.
//  - w376217333, west front (s from the north): white over dark marble under a moulded cornice: the white glazed door
//    "44", a brown louvred window.
//  - Jacinto 67 (377303036), east front (s from the south): white with yellow pilasters and cornice band: a roller
//    window, the grille door, a window.
//  - w289701176, west front: a long weathered garden wall with a broken tile coping and a gateway.
//  - w376217302, north front (s from the east): cream: roller windows and the grille door; a long railed balcony slab
//    above.
import { paintMat, rangeRoof, textTex } from './kit';
import type { CB } from './kit';
import type { RefModule } from './index';
import { house, mats, type Opening } from './facade';

function build(cb: CB) {
  const W = mats.plaster('#f6f6f2'), wf = { c: '#ecebe6', w: 0.08 };
  // ---- the yellow block (east front, s from the south) ----
  const wt = mats.tiles('#f2f2ee', 0.5);
  const o791: Opening[] = [
    { kind: 'door2', s: 1.6, w: 2.2, y0: 0.05, h: 2.4, col: '#f2f2ee', fill: 'panels', frame: wf },
    { kind: 'door', s: 3.6, w: 0.9, y0: 0.05, h: 2.3, col: '#f2f2ee', fill: 'louvres', frame: wf },
    { kind: 'win', s: 6.6, w: 2.4, y0: 0.2, h: 2.4, col: '#2c2e30', cols: 2, rows: 1, frame: { c: '#1d1e20', w: 0.06 }, arch: 0.4 },
    { kind: 'door', s: 9.2, w: 0.85, y0: 0.05, h: 2.4, col: '#a83a3a', fill: 'panels', frame: wf },
    { kind: 'win', s: 11.6, w: 2.4, y0: 0.2, h: 2.4, col: '#8e9ca6', cols: 2, rows: 1, frame: { c: '#9a9ea0', w: 0.06 } },
  ];
  for (let s = 1.8; s < 13; s += 2.8) for (const y0 of [3.6, 6.4, 9.2, 12.0]) o791.push({ kind: 'french', s, w: 1.1, y0, h: 2.1, col: '#efefea', frame: wf, shutter: 0.5 });
  house(cb, {
    a: [177.2, 290.1], b: [174.5, 276.8], ring: [[177.2, 290.1], [174.5, 276.8], [162.2, 279.8], [160.7, 280.2], [161.8, 284.3], [164.3, 293.4]],
    eave: 14.0, wall: mats.plaster('#f0d890'), base: { y: 3.0, m: wt, uv: 0.5 }, plinth: { y: 0.05, c: '#c9c4b8' }, openings: o791,
    balconies: [3.4, 6.2, 9.0, 11.8].flatMap((y) => [1.8, 7.4, 10.2].map((s) => ({ s0: s - 1.1, s1: s + 1.1, y, d: 0.8, rail: '#f2f2ee', edge: '#ecebe6' }))),
  });
  cb.b.setUV(wt, 0.5);
  // ---- Lava Express (east front) ----
  const hl = house(cb, {
    a: [10.0, -330.4], b: [9.4, -332.7], ring: [[10.0, -330.4], [9.4, -332.7], [5.6, -331.8], [6.2, -329.4]],
    eave: 12.6, wall: mats.plaster('#f0c070'), base: { y: 3.2, m: mats.plaster('#e2dccc') }, plinth: { y: 0.1, c: '#3a5a42' },
    openings: [
      { kind: 'win', s: 1.2, w: 2.0, y0: 0.2, h: 2.5, col: '#a8c0cc', cols: 2, rows: 1, frame: { c: '#2f5a3e', w: 0.06 } },
      ...[4.0, 7.0, 9.8].map((y0): Opening => ({ kind: 'win', s: 1.2, w: 1.1, y0, h: 1.3, col: '#efefea', fill: 'iron', frame: { c: '#f2f2ee', w: 0.1 } })),
    ],
  });
  cb.plane(textTex(128, 40, (x) => { x.fillStyle = '#f4f6f8'; x.fillRect(0, 0, 128, 40); x.fillStyle = '#1f4aa8'; x.font = 'bold 18px sans-serif'; x.fillText('LAVA', 36, 18); x.font = 'bold 11px sans-serif'; x.fillText('EXPRESS', 36, 32); x.beginPath(); x.ellipse(18, 20, 12, 9, 0, 0, 7); x.fill(); }), hl.F, 1.2, 0.06, hl.g + 2.95, 2.0, 0.6);
  // ---- w376092907 (west front, s from the north) ----
  const o907: Opening[] = [
    { kind: 'door', s: 9.4, w: 0.9, y0: 0.05, h: 2.5, col: '#c9ccce', fill: 'iron', frame: { c: '#2c2e30', w: 0.06 } },
    { kind: 'door2', s: 11.6, w: 2.8, y0: 0.05, h: 2.8, col: '#c9ccce', fill: 'iron', frame: { c: '#2c2e30', w: 0.08 } },
    ...[1.6, 4.2, 6.8].map((s): Opening => ({ kind: 'win', s, w: 1.4, y0: 1.0, h: 1.3, col: '#efefea', frame: wf, shutter: 0.8 })),
  ];
  for (let s = 1.6; s < 13; s += 2.6) for (let y0 = 3.8; y0 < 21; y0 += 2.8) o907.push({ kind: 'win', s, w: 1.3, y0, h: 1.3, col: '#efefea', frame: wf, shutter: 0.6 });
  const h907 = house(cb, {
    a: [-78.6, -329.8], b: [-75.3, -316.8], ring: [[-78.6, -329.8], [-75.3, -316.8], [-64.8, -319.7], [-53.8, -322.6], [-57.2, -335.4]],
    eave: 22.4, wall: W, plinth: { y: 0.4, c: '#a9adb0' }, openings: o907,
  });
  cb.box(paintMat('#f2f2ee', 0.9, 0), h907.F, 0, h907.L, 0, 0.9, h907.g + 3.0, h907.g + 3.3);
  // ---- w376977558 (north front, s from the east) ----
  const peel = mats.weathered('#ecebe6');
  house(cb, {
    a: [-327.1, 1.8], b: [-339.0, 4.7], ring: [[-327.1, 1.8], [-339.0, 4.7], [-337.0, 12.5], [-326.7, 9.9], [-325.2, 9.5]],
    eave: 3.8, parapet: 4.2, wall: peel, wallUV: 3, plinth: { y: 0.4, c: '#c9c4b8' }, cornice: '#d8d6cf',
    openings: [
      { kind: 'door', s: 2.0, w: 0.9, y0: 0.05, h: 2.4, col: '#8a7a64', fill: 'panels', frame: { c: '#d8d0bc', w: 0.16 } },
      ...[5.4, 8.6, 11.0].map((s): Opening => ({ kind: 'win', s, w: 1.0, y0: 1.0, h: 1.5, col: '#d8d6cf', cols: 2, rows: 3, frame: { c: '#d8d0bc', w: 0.2 }, arch: 0.15 })),
    ],
  });
  // ---- w376995234 (east front, s from the south) ----
  const h234 = house(cb, {
    a: [-321.2, -40.4], b: [-322.6, -46.1], ring: [[-321.2, -40.4], [-322.6, -46.1], [-329.3, -44.4], [-334.3, -43.1], [-332.8, -37.4]],
    eave: 7.4, wall: W, plinth: { y: 0.6, c: '#9a9ea0' },
    openings: [
      { kind: 'door', s: 1.6, w: 0.85, y0: 0.05, h: 2.4, col: '#6a3e24', fill: 'panels', frame: wf },
      { kind: 'win', s: 4.2, w: 1.3, y0: 1.0, h: 1.2, col: '#6a3e24', fill: 'louvres', frame: wf },
      { kind: 'french', s: 3.2, w: 1.0, y0: 3.6, h: 2.1, col: '#6a3e24', fill: 'glass', cols: 2, rows: 3, frame: wf },
    ],
  });
  cb.box(paintMat('#3a3c3e', 0.6, 0), h234.F, 0.8, 5.2, -0.02, 0.02, h234.g + 3.6, h234.g + 6.2);
  cb.box(paintMat('#2c2a28', 0.5, 0.5), h234.F, 0.8, 5.2, 0.0, 0.04, h234.g + 4.4, h234.g + 4.45);
  // ---- w376995293 (west front, s from the north) ----
  house(cb, {
    a: [-325.7, -91.4], b: [-324.5, -86.7], ring: [[-325.7, -91.4], [-324.5, -86.7], [-319.4, -88.0], [-315.6, -88.9], [-312.0, -89.8], [-313.2, -94.6]],
    eave: 6.6, wall: mats.plaster('#f2e8d0'), plinth: { y: 0.8, c: '#e2dccf', stone: true },
    openings: [
      { kind: 'door', s: 0.6, w: 0.75, y0: 0.05, h: 2.3, col: '#6a3e24', fill: 'panels', frame: wf },
      { kind: 'win', s: 2.6, w: 1.6, y0: 1.0, h: 1.2, col: '#efefea', cols: 2, rows: 1, frame: wf, shutter: 0.5 },
      ...[1.4, 3.6].map((s): Opening => ({ kind: 'win', s, w: 1.1, y0: 4.0, h: 1.2, col: '#efefea', frame: wf, shutter: 0.6 })),
    ],
  });
  // ---- João de Deus 72 (west front, s from the north) ----
  const h72 = house(cb, {
    a: [-143.7, 300.5], b: [-142.0, 307.0], ring: [[-143.7, 300.5], [-142.0, 307.0], [-131.3, 303.9], [-133.1, 297.6], [-136.1, 298.4]],
    eave: 6.6, wall: W, plinth: { y: 0.9, c: '#e2dccf', stone: true },
    openings: [
      { kind: 'win', s: 1.6, w: 1.4, y0: 1.0, h: 1.2, col: '#5a3a22', fill: 'louvres', frame: wf },
      { kind: 'door', s: 4.6, w: 0.85, y0: 0.05, h: 2.4, col: '#7a4a2a', fill: 'panels', frame: wf },
      { kind: 'win', s: 6.2, w: 0.8, y0: 1.0, h: 1.2, col: '#5a3a22', fill: 'louvres', frame: wf },
      { kind: 'win', s: 4.0, w: 0.6, y0: 4.2, h: 1.0, col: '#6a4a30', frame: wf },
    ],
  });
  cb.box(paintMat('#b5654a', 0.8, 0), h72.F, 3.6, 6.8, 0, 1.4, h72.g + 2.7, h72.g + 2.9);
  for (let s = 3.7; s < 5.6; s += 0.12) cb.box(paintMat('#1d1e20', 0.5, 0.5), h72.F, s - 0.015, s + 0.015, 1.3, 1.34, h72.g, h72.g + 1.2);
  // ---- Jornal 8 (west front, s from the north) ----
  const h8 = house(cb, {
    a: [126.6, 303.6], b: [128.0, 309.4], ring: [[126.6, 303.6], [128.0, 309.4], [131.4, 308.5], [129.9, 302.8]],
    eave: 4.0, wall: mats.plaster('#f2d4bc'), plinth: { y: 0.4, c: '#d8c0aa' }, cornice: '#f2e8d8',
    openings: [
      { kind: 'win', s: 1.4, w: 2.0, y0: 1.0, h: 1.2, col: '#8e9ca6', fill: 'iron', frame: wf },
      { kind: 'door', s: 3.6, w: 0.8, y0: 0.05, h: 2.4, col: '#d8dcde', fill: 'panels', frame: wf },
      { kind: 'win', s: 5.2, w: 1.1, y0: 1.0, h: 1.2, col: '#8e9ca6', fill: 'iron', frame: wf },
    ],
  });
  for (const s of [1.4, 5.2]) cb.box(paintMat('#2f6a4a', 0.5, 0.4), h8.F, s - (s < 2 ? 1.0 : 0.55), s + (s < 2 ? 1.0 : 0.55), 0.04, 0.08, h8.g + 1.0, h8.g + 2.2);
  // ---- José Guimarães 45 (east front, s from the south) ----
  const h45 = house(cb, {
    a: [-199.6, -257.9], b: [-201.6, -265.4], ring: [[-199.6, -257.9], [-201.6, -265.4], [-211.3, -262.8], [-209.3, -255.4]],
    eave: 3.4, wall: mats.weathered('#ecebe6'), wallUV: 2.5, plinth: { y: 0.4, c: '#c9c4b8' }, roof: false,
    openings: [
      { kind: 'door2', s: 3.2, w: 1.1, y0: 0.05, h: 2.5, col: '#7a4a2a', fill: 'glass', cols: 2, rows: 3, frame: { c: '#e2dccc', w: 0.12 } },
      { kind: 'win', s: 5.4, w: 1.0, y0: 1.0, h: 1.3, col: '#efefea', cols: 2, rows: 3, frame: { c: '#7a4a2a', w: 0.12 } },
    ],
  });
  rangeRoof(cb, h45.F, h45.L, 7.0, h45.g + 3.4, 1.6, 0.3, '#b5654a');
  // ---- w376217333 (west front, s from the north) ----
  house(cb, {
    a: [-223.6, -251.8], b: [-221.8, -245.4], ring: [[-223.6, -251.8], [-221.8, -245.4], [-213.2, -247.7], [-214.9, -254.2]],
    eave: 3.8, parapet: 4.2, wall: W, plinth: { y: 0.8, c: '#5c6164', stone: true }, cornice: '#ecebe6',
    openings: [
      { kind: 'door', s: 1.6, w: 0.85, y0: 0.05, h: 2.5, col: '#e8eaea', fill: 'glass', cols: 2, rows: 4, frame: wf },
      { kind: 'win', s: 4.4, w: 1.4, y0: 1.0, h: 1.2, col: '#5a3a22', fill: 'louvres', frame: wf },
    ],
  });
  // ---- Jacinto 67 (east front, s from the south) ----
  const yl = '#e8b830';
  house(cb, {
    a: [-112.8, 314.0], b: [-114.9, 306.3], ring: [[-112.8, 314.0], [-114.9, 306.3], [-122.1, 308.0], [-120.1, 315.8]],
    eave: 3.6, parapet: 4.0, wall: W, plinth: { y: 0.4, c: yl }, cornice: yl,
    bands: [{ y0: 0, y1: 4.0, c: yl, s0: 0, s1: 0.3 }, { y0: 0, y1: 4.0, c: yl, s0: 7.7, s1: 8.0 }, { y0: 2.9, y1: 3.1, c: yl, p: 0.03 }],
    openings: [
      { kind: 'win', s: 2.6, w: 1.1, y0: 1.0, h: 1.2, col: '#efefea', frame: wf, shutter: 0.9 },
      { kind: 'door', s: 5.0, w: 0.8, y0: 0.05, h: 2.4, col: '#e8eaea', fill: 'iron', frame: wf },
      { kind: 'win', s: 6.8, w: 0.7, y0: 1.0, h: 1.2, col: '#efefea', frame: wf, shutter: 0.8 },
    ],
  });
  // ---- w289701176 (west front): a garden wall ----
  const hw = house(cb, {
    a: [6.6, 316.2], b: [13.9, 342.1], ring: [[6.6, 316.2], [13.9, 342.1], [14.6, 344.4], [23.4, 342.0], [22.8, 339.9], [15.7, 313.7]],
    eave: 3.0, wall: mats.weathered('#ecebe6'), wallUV: 3, plinth: { y: 0.3, c: '#c9c4b8' }, roof: false,
    openings: [{ kind: 'door2', s: 17.4, w: 3.0, y0: 0.0, h: 2.7, col: '#5a5c5e', fill: 'panels', frame: 'none' }],
  });
  cb.box(paintMat('#b5654a', 0.9, 0), hw.F, 0, hw.L, -0.05, 0.25, hw.g + 3.0, hw.g + 3.15);
  // ---- w376217302 (north front, s from the east) ----
  house(cb, {
    a: [-146.4, -299.4], b: [-157.1, -296.8], ring: [[-146.4, -299.4], [-157.1, -296.8], [-156.2, -292.7], [-153.4, -293.4], [-145.3, -295.4]],
    eave: 10.0, wall: mats.plaster('#f2e8d0'), plinth: { y: 0.4, c: '#c9c4b8' },
    openings: [
      ...[1.4, 3.6, 5.6].map((s): Opening => ({ kind: 'win', s, w: 1.4, y0: 1.0, h: 1.2, col: '#efefea', frame: wf, shutter: 0.9 })),
      { kind: 'door', s: 8.2, w: 0.85, y0: 0.05, h: 2.4, col: '#e8eaea', fill: 'iron', frame: wf },
      ...[2.0, 5.0, 8.0].flatMap((s) => [3.8, 6.6].map((y0): Opening => ({ kind: 'french', s, w: 1.1, y0, h: 2.0, col: '#efefea', frame: wf, shutter: 0.5 }))),
    ],
    balconies: [3.6, 6.4].map((y) => ({ s0: 0.4, s1: 9.4, y, d: 1.1, rail: '#f2f2ee', edge: '#ecebe6', front: '#f2e8d0', solid: 0.5 })),
  });
}

const mod: RefModule = {
  name: 'marquestone-lava-express',
  ids: [285870791, 285870792, 376092900, 376092907, 376977558, 376995234, 376995293, 377303025, 286613022, 376217325, 376217333, 377303036, 289701176, 376217302],
  build,
};
export default mod;
