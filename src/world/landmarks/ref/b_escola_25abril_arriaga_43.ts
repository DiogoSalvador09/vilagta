// The Snack Bar Escola corner (25 de Abril prédio w377302994) with w377302995 / w377302993 beside it, the Arriaga
// prédios 43 (w376067305) / w376067308 / w376067315 / w376067316 / w376995266, the Exército prédio w376998981, the
// Teófilo Braga prédio w1537677035, Rua Jacinto José de Andrade 55 / 48 / 46 and Rua João de Deus 17, from Diogo's
// photos (Street View 2023-08 to 2026-05), on the align.json fronts. Openings in the order the photos show them.
//  - Snack Bar Escola (377302994), west front (s from the north): white tiles below: a window, the glazed café front
//    under a white awning lettered RESTAURANTE ESCOLA, red bar stools, a round Coca-Cola sign, the door; yellow balcony slabs above.
//  - w377302995, west front (s from the north): blue-and-white tiles: two brown doors, a brown-framed window under a row
//    of transom lights; a peach balcony with black rails above.
//  - w377302993, west front (s from the north): weathered grey-green over pale yellow: the white grilled door, a grilled
//    window.
//  - Arriaga 43 (376067305), north front (s from the east): a derelict wall: a filled window, exposed brick, the door at
//    its west end.
//  - w376067308, east front (s from the south): white: a roller window in an ornate grey moulded frame.
//  - w376067315, west front (s from the north): white: a window, the brown door, a window, the white door; a white-railed
//    balcony above. w376067316, west front (s from the north): white single storey: roller windows either side of the
//    white grille door.
//  - w376995266, west front (s from the north): white over cream: green roller shutters, green-railed balconies; the red
//    double door in a stone frame.
//  - w376998981, west front (s from the north): white under a scalloped tile eave: a wide brown casement with open
//    wooden shutters.
//  - w1537677035, east front (s from the south): white, four floors with green slab edges: roller windows, the door;
//    stone-framed windows and black iron balconies above.
//  - Jacinto 55 (377271853), east front (s from the south): white over grey stone: the brown door with a fanlight in a
//    stone frame, a brown louvred window in a stone frame.
//  - Jacinto 48 / 46 (377324456 / 377271888), west fronts (s from the north): weathered single storeys with roller and
//    grilled windows (the white house with the garage under an orange band beyond them is Jacinto 44).
//  - João de Deus 17 (377303014), south front (s from the west): cream with a pale green band over a stone dado: a white
//    louvred window, a small window.
import { paintMat, rangeRoof, textTex } from './kit';
import type { CB } from './kit';
import type { RefModule } from './index';
import { house, mats, type Opening } from './facade';

function build(cb: CB) {
  const W = mats.plaster('#f6f6f2'), wf = { c: '#ecebe6', w: 0.08 }, sf = { c: '#e2dccf', w: 0.2, stone: true };
  const brn = '#6a4228', yl = '#ecd6a4';
  // ---- Snack Bar Escola (west front, s from the north) ----
  const tw = mats.tiles('#eef0f2', 0.15);
  const he = house(cb, {
    a: [-193.1, 323.2], b: [-191.6, 329.0], ring: [[-193.1, 323.2], [-191.6, 329.0], [-177.8, 325.4], [-179.4, 319.6], [-180.0, 319.8]],
    eave: 10.4, wall: W, base: { y: 2.9, m: tw, uv: 0.15 }, plinth: { y: 0.3, c: '#9a9ea0', stone: true },
    openings: [
      { kind: 'win', s: 1.0, w: 1.4, y0: 0.8, h: 1.6, col: '#c9ccce', cols: 2, rows: 1, frame: { c: brn, w: 0.06 } },
      { kind: 'win', s: 3.4, w: 2.4, y0: 0.3, h: 2.2, col: '#3a4046', cols: 3, rows: 1, frame: { c: brn, w: 0.07 } },
      { kind: 'door', s: 5.2, w: 0.9, y0: 0.05, h: 2.5, col: brn, fill: 'glass', cols: 1, rows: 2, frame: wf },
      ...[1.6, 4.4].flatMap((s) => [3.8, 6.8].map((y0): Opening => ({ kind: 'french', s, w: 1.3, y0, h: 2.0, col: '#efefea', frame: wf, shutter: 0.5 }))),
    ],
    balconies: [3.5, 6.5].map((y) => ({ s0: 0.2, s1: 5.8, y, d: 1.0, rail: '#1d1e20', edge: yl, front: yl, solid: 0.5 })),
  });
  cb.b.setUV(tw, 0.15);
  cb.box(paintMat('#f4f2ec', 0.9, 0), he.F, 1.8, 6.0, 0.0, 1.6, he.g + 2.55, he.g + 2.65);
  // the awning's valance lettered RESTAURANTE ESCOLA, the round Coca-Cola sign on the corner, red bar stools
  cb.plane(textTex(512, 48, (x) => { x.fillStyle = '#f4f2ec'; x.fillRect(0, 0, 512, 48); x.fillStyle = '#1f3a8a'; x.font = 'bold 30px Georgia, serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('RESTAURANTE   ESCOLA', 256, 26); }), he.F, 3.9, 1.61, he.g + 2.4, 4.2, 0.4);
  cb.plane(textTex(128, 128, (x) => { x.fillStyle = '#e41e2b'; x.beginPath(); x.arc(64, 64, 62, 0, 7); x.fill(); x.fillStyle = '#fff'; x.font = 'italic bold 30px Georgia, serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('Coca-Cola', 64, 66); }), he.F.sub(5.9, 0.6, 1), 0, 0.02, he.g + 5.6, 0.9, 0.9, { transparent: true, back: true });
  for (const s of [2.3, 2.9, 3.5, 4.1]) { cb.box(paintMat('#d42a2a', 0.5, 0), he.F, s - 0.17, s + 0.17, 0.9, 1.24, he.g + 0.75, he.g + 0.8); cb.box(paintMat('#d42a2a', 0.5, 0), he.F, s - 0.03, s + 0.03, 1.04, 1.1, he.g, he.g + 0.75); }
  // ---- w377302995 (west front, s from the north) ----
  const hp = house(cb, {
    a: [-194.5, 318.0], b: [-193.1, 323.2], ring: [[-194.5, 318.0], [-193.1, 323.2], [-180.0, 319.8], [-181.4, 314.6], [-183.4, 315.2]],
    eave: 6.4, wall: mats.plaster('#f2dcb8'), base: { y: 2.9, m: mats.azulejo('#3f5fa8', '#a8b8d8'), uv: 0.3 }, plinth: { y: 0.3, c: '#9a9ea0', stone: true },
    openings: [
      { kind: 'door', s: 0.8, w: 0.85, y0: 0.05, h: 2.3, col: brn, fill: 'panels', frame: wf },
      { kind: 'door', s: 2.2, w: 0.85, y0: 0.05, h: 2.3, col: brn, fill: 'glass', cols: 1, rows: 3, frame: wf },
      { kind: 'win', s: 4.1, w: 1.6, y0: 0.8, h: 1.5, col: '#8a7a66', cols: 2, rows: 1, frame: { c: brn, w: 0.08 } },
      ...[0.9, 2.6, 4.2].map((s): Opening => ({ kind: 'win', s, w: 1.2, y0: 2.45, h: 0.4, col: '#c9ccce', frame: { c: brn, w: 0.05 } })),
      ...[1.6, 4.2].map((s): Opening => ({ kind: 'french', s, w: 1.3, y0: 3.6, h: 2.1, col: '#6a4228', fill: 'louvres', frame: wf })),
    ],
    balconies: [{ s0: 0, s1: 5.4, y: 3.2, d: 1.0, rail: '#1d1e20', edge: '#f2dcb8', front: '#f2dcb8', solid: 0.45 }],
  });
  void hp;
  // ---- w377302993 (west front, s from the north) ----
  house(cb, {
    a: [-191.6, 329.0], b: [-190.3, 334.1], ring: [[-191.6, 329.0], [-190.3, 334.1], [-182.7, 332.2], [-175.4, 330.3], [-176.7, 325.1], [-177.8, 325.4]],
    eave: 4.2, wall: mats.weathered('#a8b098'), wallUV: 2.5, base: { y: 1.7, m: mats.plaster('#ece4a8') }, plinth: { y: 0.3, c: '#8a8e92' },
    openings: [
      { kind: 'door', s: 1.4, w: 0.9, y0: 0.05, h: 2.4, col: '#f3f3ef', fill: 'iron', frame: wf },
      { kind: 'win', s: 3.8, w: 1.0, y0: 0.9, h: 1.3, col: '#c9ccce', fill: 'iron', frame: wf },
    ],
  });
  // ---- Arriaga 43 (north front, s from the east): derelict ----
  const h43 = house(cb, {
    a: [-363.2, -52.6], b: [-374.9, -49.4], ring: [[-363.2, -52.6], [-374.9, -49.4], [-373.7, -44.4], [-371.2, -45.1], [-361.8, -47.5]],
    eave: 3.6, parapet: 4.2, wall: mats.weathered('#ece8de'), wallUV: 2.5, plinth: { y: 0.3, c: '#c9c4b8' }, cornice: '#d8d6cf',
    openings: [
      { kind: 'win', s: 4.0, w: 0.9, y0: 1.0, h: 1.0, col: '#d8d0c0', fill: 'panels', frame: 'none' },
      { kind: 'door', s: 11.2, w: 0.9, y0: 0.05, h: 2.3, col: '#6a4228', fill: 'panels', frame: 'none' },
    ],
  });
  cb.box(mats.tiles('#a0503a', 0.12), h43.F, 6.5, 9.0, -0.02, 0.0, h43.g + 1.8, h43.g + 2.8);
  // ---- w376067308 (east front, s from the south) ----
  const gs = { c: '#a8aaa6', w: 0.3, stone: true };
  const h308 = house(cb, {
    a: [-357.2, -29.3], b: [-359.2, -37.1], ring: [[-357.2, -29.3], [-359.2, -37.1], [-367.1, -35.1], [-366.4, -32.1], [-375.0, -29.9], [-375.8, -33.5], [-384.0, -31.5], [-381.7, -23.0], [-375.8, -24.6], [-367.8, -26.6]],
    eave: 5.2, parapet: 6.0, wall: W, plinth: { y: 0.4, c: '#a8aaa6', stone: true }, cornice: '#a8aaa6',
    openings: [
      { kind: 'win', s: 2.4, w: 1.2, y0: 1.0, h: 1.6, col: '#efefea', frame: gs, shutter: 0.9 },
      { kind: 'win', s: 5.6, w: 1.2, y0: 1.0, h: 1.6, col: '#efefea', frame: gs, shutter: 0.9 },
    ],
  });
  for (const s of [2.4, 5.6]) cb.box(paintMat('#a8aaa6', 0.9, 0), h308.F, s - 0.85, s + 0.85, 0, 0.12, h308.g + 2.9, h308.g + 3.15);
  // ---- w376067315 / w376067316 (west fronts, s from the north) ----
  house(cb, {
    a: [-377.9, -8.6], b: [-376.2, -1.8], ring: [[-377.9, -8.6], [-376.2, -1.8], [-369.8, -3.5], [-370.6, -6.7], [-368.2, -7.3], [-369.0, -10.9]],
    eave: 6.6, wall: W, plinth: { y: 0.4, c: '#d6d3cb' },
    openings: [
      { kind: 'win', s: 0.8, w: 0.8, y0: 1.0, h: 1.1, col: '#efefea', frame: wf },
      { kind: 'door', s: 2.4, w: 0.85, y0: 0.05, h: 2.3, col: '#6a4228', fill: 'panels', frame: wf },
      { kind: 'win', s: 4.0, w: 1.1, y0: 1.0, h: 1.1, col: '#efefea', frame: wf, shutter: 0.6 },
      { kind: 'door', s: 5.8, w: 0.85, y0: 0.05, h: 2.3, col: '#f3f3ef', fill: 'panels', frame: wf },
      { kind: 'french', s: 2.0, w: 1.2, y0: 3.6, h: 2.0, col: '#efefea', frame: wf, shutter: 0.4 },
      { kind: 'win', s: 5.0, w: 1.1, y0: 4.0, h: 1.2, col: '#efefea', frame: wf, shutter: 0.6 },
    ],
    balconies: [{ s0: 0.4, s1: 3.6, y: 3.3, d: 0.9, rail: '#f2f2ee', edge: '#ecebe6' }],
  });
  house(cb, {
    a: [-380.1, -16.7], b: [-377.9, -8.6], ring: [[-380.1, -16.7], [-377.9, -8.6], [-369.0, -10.9], [-366.3, -11.5], [-367.5, -16.1], [-365.3, -16.6], [-366.3, -20.3], [-374.3, -18.2]],
    eave: 3.6, wall: W, plinth: { y: 0.3, c: '#d6d3cb' }, cornice: '#ecebe6',
    openings: [
      { kind: 'win', s: 1.6, w: 1.1, y0: 1.0, h: 1.1, col: '#efefea', frame: wf, shutter: 0.8 },
      { kind: 'door', s: 3.8, w: 0.85, y0: 0.05, h: 2.3, col: '#f3f3ef', fill: 'iron', frame: wf },
      { kind: 'win', s: 6.0, w: 1.1, y0: 1.0, h: 1.1, col: '#efefea', frame: wf, shutter: 0.8 },
    ],
  });
  // ---- w376995266 (west front, s from the north) ----
  const gr = '#2f6a4a';
  house(cb, {
    a: [-367.4, -106.3], b: [-365.3, -98.4], ring: [[-367.4, -106.3], [-365.3, -98.4], [-358.2, -100.3], [-353.1, -101.6], [-353.9, -104.4], [-351.4, -105.1], [-352.7, -110.1]],
    eave: 13.6, wall: W, base: { y: 1.4, m: mats.plaster('#f0e4c4') }, plinth: { y: 0.4, c: '#8a8e92', stone: true },
    openings: [
      ...[2.0, 5.0].map((s): Opening => ({ kind: 'win', s, w: 1.5, y0: 1.0, h: 1.3, col: gr, frame: wf, shutter: 0.95 })),
      { kind: 'door2', s: 7.3, w: 1.2, y0: 0.05, h: 2.6, col: '#a8282a', fill: 'panels', frame: sf },
      ...[2.0, 5.0].flatMap((s) => [3.8, 6.8, 9.8].map((y0): Opening => ({ kind: 'french', s, w: 1.3, y0, h: 2.1, col: gr, frame: wf, shutter: 0.7 }))),
    ],
    balconies: [3.6, 6.6, 9.6].flatMap((y) => [2.0, 5.0].map((s) => ({ s0: s - 1.0, s1: s + 1.0, y, d: 0.6, rail: gr, edge: '#ecebe6' }))),
  });
  // ---- w376998981 (west front, s from the north) ----
  const h981 = house(cb, {
    a: [-344.1, -165.0], b: [-342.5, -159.2], ring: [[-344.1, -165.0], [-342.5, -159.2], [-326.8, -163.3], [-325.4, -163.6], [-327.1, -169.6], [-329.8, -168.9]],
    eave: 4.0, wall: W, plinth: { y: 0.5, c: '#d6d3cb' }, roof: false,
    openings: [{ kind: 'win', s: 3.0, w: 1.8, y0: 0.9, h: 1.5, col: '#6a4228', cols: 4, rows: 2, frame: { c: '#f2f2ee', w: 0.12 } }],
  });
  for (const d of [-1, 1]) cb.box(paintMat('#7a4a2a', 0.7, 0), h981.F, 3.0 + d * 1.25 - 0.4, 3.0 + d * 1.25 + 0.4, 0, 0.06, h981.g + 0.9, h981.g + 2.4);
  rangeRoof(cb, h981.F, h981.L, 6.0, h981.g + 4.0, 1.5, 0.35, '#b5654a');
  // ---- w1537677035 (east front, s from the south) ----
  const o035: Opening[] = [
    ...[2.0, 5.4, 9.0, 12.4].map((s): Opening => ({ kind: 'win', s, w: 1.4, y0: 1.0, h: 1.2, col: '#efefea', frame: { c: '#e2dccf', w: 0.14 }, shutter: 0.85 })),
    { kind: 'door', s: 14.4, w: 1.0, y0: 0.05, h: 2.5, col: '#c9d0d4', fill: 'glass', cols: 1, rows: 2, frame: sf },
  ];
  for (const s of [2.0, 5.4, 9.0, 12.4]) for (const y0 of [3.9, 6.8, 9.7, 12.6]) o035.push(s === 2.0 || s === 9.0 ? { kind: 'french', s, w: 1.3, y0: y0 - 0.3, h: 2.0, col: '#efefea', frame: wf, shutter: 0.5 } : { kind: 'win', s, w: 1.4, y0, h: 1.3, col: '#efefea', frame: sf, shutter: 0.6 });
  const h035 = house(cb, {
    a: [-324.8, 191.2], b: [-316.5, 178.2], ring: [[-324.8, 191.2], [-316.5, 178.2], [-325.1, 172.8], [-333.4, 185.9]],
    eave: 15.2, wall: W, plinth: { y: 0.4, c: '#d6d3cb' }, openings: o035,
    balconies: [3.4, 6.3, 9.2, 12.1].flatMap((y) => [[0.6, 3.6], [7.6, 10.6]].map(([s0, s1]) => ({ s0, s1, y, d: 0.9, rail: '#1d1e20', edge: '#2f6a4a' }))),
  });
  for (const y of [3.0, 5.9, 8.8, 11.7]) cb.box(paintMat('#2f6a4a', 0.7, 0), h035.F, 0, h035.L, 0, 0.12, h035.g + y, h035.g + y + 0.18);
  // ---- Jacinto 55 (east front, s from the south) ----
  house(cb, {
    a: [-101.0, 355.5], b: [-102.2, 351.2], ring: [[-101.0, 355.5], [-102.2, 351.2], [-114.8, 354.3], [-113.7, 358.7], [-110.9, 358.0]],
    eave: 7.2, wall: W, plinth: { y: 0.9, c: '#9a9ea0', stone: true },
    openings: [
      { kind: 'door', s: 1.2, w: 0.9, y0: 0.05, h: 2.6, col: '#4a2e20', fill: 'panels', frame: sf, arch: 0.25 },
      { kind: 'win', s: 3.2, w: 1.0, y0: 1.0, h: 1.4, col: '#5a3a22', fill: 'louvres', frame: sf },
      ...[1.2, 3.2].map((s): Opening => ({ kind: 'win', s, w: 1.0, y0: 4.2, h: 1.3, col: '#efefea', frame: wf, shutter: 0.6 })),
    ],
  });
  // ---- Jacinto 48 / 46 (west fronts, s from the north) ----
  house(cb, {
    a: [-91.4, 359.5], b: [-90.5, 362.6], ring: [[-91.4, 359.5], [-90.5, 362.6], [-87.7, 361.9], [-88.5, 358.8]],
    eave: 4.4, wall: mats.weathered('#ece8de'), wallUV: 2.5, plinth: { y: 0.4, c: '#c9c4b8' },
    openings: [
      { kind: 'win', s: 0.9, w: 1.0, y0: 1.0, h: 1.2, col: '#efefea', frame: wf, shutter: 0.8 },
      { kind: 'win', s: 2.4, w: 0.8, y0: 1.0, h: 1.2, col: '#c9ccce', fill: 'iron', frame: wf },
    ],
  });
  const h46 = house(cb, {
    a: [-90.5, 362.6], b: [-89.5, 366.3], ring: [[-90.5, 362.6], [-89.5, 366.3], [-80.2, 363.9], [-82.3, 356.3], [-91.6, 358.8], [-91.4, 359.5], [-88.5, 358.8], [-87.7, 361.9]],
    eave: 4.6, wall: mats.weathered('#ece8de'), wallUV: 2.5, plinth: { y: 0.4, c: '#c9c4b8' }, cornice: '#d8d6cf',
    openings: [
      { kind: 'win', s: 1.0, w: 0.8, y0: 1.0, h: 1.2, col: '#c9ccce', fill: 'iron', frame: wf },
      { kind: 'win', s: 2.7, w: 1.0, y0: 1.0, h: 1.2, col: '#efefea', frame: wf, shutter: 0.8 },
    ],
  });
  void h46;
  // ---- João de Deus 17 (south front, s from the west) ----
  house(cb, {
    a: [-145.6, 346.4], b: [-139.9, 345.0], ring: [[-145.6, 346.4], [-139.9, 345.0], [-141.6, 339.0], [-147.1, 340.4]],
    eave: 7.4, wall: mats.plaster('#f2ead6'), plinth: { y: 0.7, c: '#e2d8c4', stone: true },
    bands: [{ y0: 3.1, y1: 3.35, c: '#a8d8b8', p: 0.05 }],
    openings: [
      { kind: 'win', s: 2.4, w: 0.9, y0: 1.0, h: 1.1, col: '#f2f2ee', fill: 'louvres', frame: wf },
      { kind: 'win', s: 4.2, w: 0.6, y0: 1.2, h: 0.7, col: '#efefea', frame: wf },
      ...[2.4, 4.4].map((s): Opening => ({ kind: 'win', s, w: 0.9, y0: 4.4, h: 1.2, col: '#efefea', frame: wf, shutter: 0.6 })),
    ],
  });
}

const mod: RefModule = {
  name: 'escola-25abril-arriaga-43',
  ids: [377302994, 377302995, 377302993, 376067305, 376067308, 376067315, 376067316, 376995266, 376998981, 1537677035, 377271853, 377324456, 377271888, 377303014],
  build,
};
export default mod;
