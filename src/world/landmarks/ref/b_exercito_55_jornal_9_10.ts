// Rua do Exército 55 (green doors, w376240738), 35, 42 and prédio w376254791, Rua São Gonçalo de Lagos 18 and prédio
// w377271845, Rua Jornal do Algarve 8 / 9 / 10, Rua Doutor Manuel d'Arriaga 49, Rua Jacinto José de Andrade 36, Rua João
// de Deus 11 and the Rua de Angola warehouse w1348058425, from Diogo's photos (Street View 2026-05), on the align.json
// fronts. Openings in the order the photos show them.
//  - w376240738, east front (s from the south): cream tiles below: green-framed glazed doors 55 and 55-A either side of a
//    green-framed shop window, a window with green louvred shutters; curved iron balconies with green shutters above.
//  - w376254791, west front (s from the north): white under a tile eave with blue frames and a blue dado: a roller window,
//    the carved brown door "58"; then a single storey in brick-pattern tiles with a roller window and a white door.
//  - Exército 35 (376254823), north front (s from the east): white with a grey band: brown louvred windows in grey frames;
//    windows above.
//  - Exército 42 (376071561), south front (s from the west): white over grey: roller windows in stone frames; a
//    green-edged balcony slab above.
//  - São Gonçalo de Lagos 18 (377271866), south front (s from the west): white, then brown mosaic round the green door
//    and roller windows; black-railed balconies above.
//  - w377271845, east front (s from the south): modern white with dark-framed boxes: the dark door, the dark garage door;
//    dark-framed windows above.
//  - Jornal do Algarve 8 / 9 / 10 (717516803 / 717516802 / 717516801), south fronts (s from the west): white tiles below
//    with roller windows and low grilled vents (a white garage on 9); cream floors with white-barred balconies above.
//  - Arriaga 49 (376064962), north front (s from the east): olive-green and cream: shop windows with vertical blinds,
//    green panels; windows above.
//  - Jacinto 36 (377174339), north front (s from the east): cream over grey marble: windows behind black grilles.
//  - João de Deus 11 (377271871), east front (s from the south): pink, then beige stone tiles: roller windows in stone
//    frames, the entrance under a blue azulejo panel; windows above.
//  - w1348058425, south front (s from the west): a white warehouse wall over an ochre band, a high band of white slatted
//    vents.
import { paintMat, rangeRoof } from './kit';
import type { CB } from './kit';
import type { RefModule } from './index';
import { house, mats, type Opening } from './facade';

function build(cb: CB) {
  const W = mats.plaster('#f6f6f2'), wf = { c: '#ecebe6', w: 0.08 }, dk = { c: '#2a2c2e', w: 0.06 };
  const sf = { c: '#e2d8c4', w: 0.2, stone: true }, gr = '#2f6a4a', gfr = { c: gr, w: 0.1 };
  // ---- w376240738 (east front, s from the south) ----
  const o738: Opening[] = [
    ...[2.0, 4.6, 16.4].map((s): Opening => ({ kind: 'win', s, w: 1.4, y0: 1.0, h: 1.3, col: '#efefea', frame: wf, shutter: 0.7 })),
    { kind: 'door2', s: 7.0, w: 1.4, y0: 0.05, h: 2.7, col: '#d8dcde', fill: 'glass', cols: 2, rows: 3, frame: gfr },
    { kind: 'win', s: 9.4, w: 2.6, y0: 0.6, h: 2.0, col: '#d8d4c8', cols: 2, rows: 1, frame: gfr },
    { kind: 'door2', s: 11.7, w: 1.4, y0: 0.05, h: 2.7, col: '#d8dcde', fill: 'glass', cols: 2, rows: 3, frame: gfr },
    { kind: 'win', s: 13.7, w: 1.2, y0: 0.6, h: 2.0, col: gr, fill: 'louvres', frame: wf },
    ...[2.4, 5.6, 9.4, 13.2, 16.4].flatMap((s) => [3.8, 6.7, 9.6].map((y0): Opening => ({ kind: 'french', s, w: 1.2, y0, h: 2.0, col: gr, fill: 'louvres', frame: wf }))),
  ];
  house(cb, {
    a: [-319.6, -244.0], b: [-324.3, -261.5], ring: [[-319.6, -244.0], [-324.3, -261.5], [-338.2, -258.0], [-335.2, -250.5], [-331.5, -241.0]],
    eave: 13.4, wall: W, base: { y: 3.0, m: mats.tiles('#ecdcc0', 0.6) }, plinth: { y: 0.05, c: '#c8bca4' }, openings: o738,
    balconies: [3.6, 6.5, 9.4].flatMap((y) => [5.6, 9.4, 13.2].map((s) => ({ s0: s - 1.1, s1: s + 1.1, y, d: 0.6, rail: '#1d1e20', edge: '#ecebe6' }))),
  });
  // ---- w376254791 (west front, s from the north) ----
  const bl = '#6a8ac8', blf = { c: bl, w: 0.2 };
  const h791 = house(cb, {
    a: [-357.7, -223.1], b: [-355.5, -214.3], ring: [[-357.7, -223.1], [-355.5, -214.3], [-343.1, -217.6], [-345.3, -224.9], [-345.8, -226.0], [-348.6, -225.3]],
    eave: 3.4, wall: W, plinth: { y: 0.6, c: bl }, roof: false,
    bands: [{ y0: 0, y1: 3.4, c: bl, s0: 0, s1: 0.25 }, { y0: 0, y1: 3.4, c: '#8a5a48', s0: 5.0, s1: 9.1, mat: mats.tiles('#8a5a48', 0.12) }],
    openings: [
      { kind: 'win', s: 0.9, w: 1.0, y0: 1.0, h: 1.2, col: '#efefea', frame: blf, shutter: 0.9 },
      { kind: 'door', s: 3.0, w: 1.0, y0: 0.05, h: 2.4, col: '#4a2e20', fill: 'panels', frame: blf },
      { kind: 'win', s: 6.4, w: 1.0, y0: 1.0, h: 1.2, col: '#efefea', frame: wf, shutter: 0.8 },
      { kind: 'door', s: 8.2, w: 0.8, y0: 0.05, h: 2.3, col: '#f3f3ef', fill: 'glass', cols: 1, rows: 2, frame: wf },
    ],
  });
  rangeRoof(cb, h791.F, 5.0, 6.0, h791.g + 3.4, 1.4, 0.35, '#b5654a');
  cb.box(paintMat('#ecebe6', 0.8, 0), h791.F, 5.0, 9.1, 0, 0.1, h791.g + 3.4, h791.g + 3.7);
  // ---- Exército 35 (north front, s from the east) ----
  const gyf = { c: '#9a9ea0', w: 0.16 };
  house(cb, {
    a: [-372.9, -182.3], b: [-386.8, -178.5], ring: [[-372.9, -182.3], [-386.8, -178.5], [-384.9, -171.8], [-377.8, -173.8], [-377.4, -172.4], [-374.3, -173.3], [-374.3, -173.6], [-374.5, -174.2], [-373.4, -174.5], [-374.2, -177.3], [-371.7, -178.0]],
    eave: 6.6, wall: W, plinth: { y: 0.4, c: '#d6d3cb' },
    bands: [{ y0: 2.9, y1: 3.1, c: '#9a9ea0', p: 0.03 }],
    openings: [
      ...[1.6, 4.4, 7.4, 10.4, 13.0].map((s): Opening => ({ kind: 'win', s, w: 1.1, y0: 1.0, h: 1.2, col: '#5a3a22', fill: 'louvres', frame: gyf })),
      ...[1.6, 4.4, 7.4, 10.4, 13.0].map((s): Opening => ({ kind: 'win', s, w: 1.0, y0: 4.0, h: 1.2, col: '#efefea', cols: 2, rows: 1, frame: gyf })),
    ],
  });
  // ---- Exército 42 (south front, s from the west) ----
  const h42 = house(cb, {
    a: [-371.0, -191.8], b: [-359.8, -194.9], ring: [[-371.0, -191.8], [-359.8, -194.9], [-361.3, -200.6], [-373.0, -197.6], [-375.5, -196.9], [-374.0, -191.0], [-373.0, -191.3], [-373.5, -193.1], [-371.4, -193.6]],
    eave: 13.0, wall: W, plinth: { y: 0.6, c: '#8a8e92', stone: true },
    openings: [
      ...[3.0, 5.8, 8.8].map((s): Opening => ({ kind: 'win', s, w: s === 8.8 ? 2.0 : 1.3, y0: 1.0, h: 1.4, col: '#efefea', frame: sf, shutter: 0.9 })),
      ...[2.4, 5.6, 8.8].flatMap((s) => [3.9, 6.8, 9.7].map((y0): Opening => ({ kind: 'french', s, w: 1.2, y0, h: 2.0, col: '#efefea', frame: wf, shutter: 0.5 }))),
    ],
  });
  for (const y of [3.6, 6.5, 9.4]) { cb.box(paintMat('#c8d4b0', 0.8, 0), h42.F, 1.2, 6.8, 0, 0.9, h42.g + y, h42.g + y + 0.6); cb.box(paintMat(gr, 0.6, 0), h42.F, 1.2, 6.8, 0.85, 0.9, h42.g + y + 0.6, h42.g + y + 1.1); }
  // ---- São Gonçalo de Lagos 18 (south front, s from the west) ----
  house(cb, {
    a: [-113.5, 410.5], b: [-99.5, 406.8], ring: [[-113.5, 410.5], [-99.5, 406.8], [-101.6, 398.3], [-105.4, 399.3], [-106.1, 396.3], [-107.8, 396.7], [-116.5, 398.9]],
    eave: 10.4, wall: W, plinth: { y: 0.3, c: '#d6d3cb' },
    bands: [{ y0: 0, y1: 3.0, c: '#4a2a1e', s0: 4.6, s1: 12.0, mat: mats.tiles('#4a2a1e', 0.08) }],
    openings: [
      { kind: 'win', s: 2.0, w: 1.3, y0: 1.0, h: 1.2, col: '#efefea', frame: wf, shutter: 0.8 },
      { kind: 'win', s: 6.0, w: 1.4, y0: 1.0, h: 1.3, col: '#efefea', frame: { c: '#f2f2ee', w: 0.1 }, shutter: 0.8 },
      { kind: 'door', s: 8.6, w: 0.9, y0: 0.05, h: 2.4, col: gr, fill: 'panels', frame: { c: '#f2f2ee', w: 0.1 } },
      { kind: 'win', s: 10.6, w: 1.3, y0: 1.0, h: 1.3, col: '#efefea', frame: { c: '#f2f2ee', w: 0.1 }, shutter: 0.8 },
      ...[2.0, 6.0, 10.6].flatMap((s) => [3.9, 6.8].map((y0): Opening => ({ kind: 'win', s, w: 1.3, y0, h: 1.3, col: '#efefea', frame: wf, shutter: 0.6 }))),
    ],
    balconies: [3.6, 6.5].map((y) => ({ s0: 4.6, s1: 13.0, y, d: 0.9, rail: '#1d1e20', edge: '#ecebe6' })),
  });
  // ---- w377271845 (east front, s from the south) ----
  const h845 = house(cb, {
    a: [-37.4, 417.1], b: [-39.2, 410.6], ring: [[-37.4, 417.1], [-39.2, 410.6], [-46.0, 412.5], [-44.4, 418.9]],
    eave: 8.4, wall: W, plinth: { y: 0.1, c: '#3a3c3e' },
    openings: [
      { kind: 'door', s: 1.3, w: 1.0, y0: 0.05, h: 2.5, col: '#2a2c2e', fill: 'panels', frame: dk },
      { kind: 'door2', s: 4.4, w: 2.4, y0: 0.05, h: 2.5, col: '#2a2c2e', fill: 'louvres', frame: dk },
      ...[1.6, 4.6].map((s): Opening => ({ kind: 'win', s, w: 1.6, y0: 4.0, h: 2.2, col: '#3a3c3e', cols: 1, rows: 1, frame: dk })),
    ],
  });
  for (const s of [1.6, 4.6]) cb.box(paintMat('#2a2c2e', 0.6, 0.2), h845.F, s - 1.1, s + 1.1, 0, 0.3, h845.g + 3.6, h845.g + 6.6);
  // ---- Jornal do Algarve 8 / 9 / 10 (south fronts, s from the west) ----
  const jornal = (a: [number, number], b: [number, number], ring: [number, number][], garage?: number) => {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const o: Opening[] = [];
    if (garage !== undefined) o.push({ kind: 'door2', s: garage, w: 2.6, y0: 0.05, h: 2.4, col: '#f2f2ee', fill: 'panels', frame: wf });
    for (let s = 2.0; s < L - 0.8; s += 3.2) {
      if (garage !== undefined && Math.abs(s - garage) < 2.0) continue;
      o.push({ kind: 'win', s, w: 1.4, y0: 1.2, h: 1.2, col: '#efefea', frame: wf, shutter: 0.8 }, { kind: 'win', s, w: 0.9, y0: 0.15, h: 0.4, col: '#3a3c3e', fill: 'iron', frame: wf });
    }
    for (let s = 2.0; s < L - 0.8; s += 3.2) for (const y0 of [3.9, 6.8, 9.7, 12.6]) o.push({ kind: 'french', s, w: 1.4, y0, h: 2.0, col: '#efefea', frame: wf, shutter: 0.5 });
    house(cb, {
      a, b, ring, eave: 15.6, wall: mats.plaster('#f2e4c0'), base: { y: 3.0, m: mats.tiles('#eceae4', 0.6) }, plinth: { y: 0.05, c: '#c9c6be' }, openings: o,
      balconies: [3.6, 6.5, 9.4, 12.3].flatMap((y) => [[0.8, 5.6], [7.2, 12.0]].map(([s0, s1]) => ({ s0, s1, y, d: 0.9, rail: '#f2f2ee', edge: '#f2f2ee' }))),
    });
  };
  jornal([127.3, 406.0], [141.0, 401.9], [[127.3, 406.0], [141.0, 401.9], [136.1, 384.0], [122.2, 387.8], [123.1, 391.5]]);
  jornal([109.5, 411.1], [127.3, 406.0], [[109.5, 411.1], [127.3, 406.0], [123.1, 391.5], [105.5, 396.6]], 1.6);
  jornal([90.5, 416.5], [109.5, 411.1], [[90.5, 416.5], [109.5, 411.1], [105.5, 396.6], [86.4, 402.0]]);
  // ---- Arriaga 49 (north front, s from the east) ----
  const ol = '#8a9a78';
  house(cb, {
    a: [-410.7, -41.0], b: [-422.7, -37.8], ring: [[-410.7, -41.0], [-422.7, -37.8], [-420.5, -29.1], [-408.5, -32.3]],
    eave: 8.0, wall: mats.plaster('#ecdcae'), plinth: { y: 0.4, c: '#8a8e92', stone: true },
    bands: [{ y0: 0.4, y1: 3.2, c: ol, s0: 0, s1: 12.4 }],
    openings: [
      ...[1.8, 5.6, 9.4].map((s): Opening => ({ kind: 'win', s, w: 2.4, y0: 0.6, h: 1.8, col: '#e8e4d8', fill: 'louvres', frame: { c: '#5a6a58', w: 0.08 } })),
      { kind: 'door', s: 11.6, w: 0.9, y0: 0.05, h: 2.4, col: '#f3f3ef', fill: 'glass', cols: 1, rows: 2, frame: wf },
      ...[2.2, 6.0, 9.8].map((s): Opening => ({ kind: 'win', s, w: 1.1, y0: 4.6, h: 1.2, col: '#efefea', frame: { c: '#5a6a58', w: 0.12 }, shutter: 0.5 })),
    ],
  });
  // ---- Jacinto 36 (north front, s from the east) ----
  house(cb, {
    a: [-55.9, 403.0], b: [-76.9, 408.7], ring: [[-55.9, 403.0], [-76.9, 408.7], [-74.8, 416.1], [-67.1, 414.0], [-62.0, 412.7], [-61.0, 416.4], [-53.0, 414.2]],
    eave: 4.0, wall: mats.plaster('#f0e6cc'), plinth: { y: 0.9, c: '#7d858a', stone: true }, cornice: '#ecebe6',
    openings: [2.6, 6.4, 10.0, 14.6, 18.6].map((s): Opening => ({ kind: 'win', s, w: 1.7, y0: 1.1, h: 1.6, col: '#5a5e62', fill: 'iron', frame: wf })),
  });
  // ---- João de Deus 11 (east front, s from the south) ----
  const az = mats.azulejo('#2f4f9f', '#8fa8d8');
  cb.b.setUV(az, 0.3);
  const h11 = house(cb, {
    a: [-126.8, 397.9], b: [-130.4, 383.1], ring: [[-126.8, 397.9], [-130.4, 383.1], [-142.4, 386.1], [-139.4, 398.6], [-138.0, 398.3], [-137.5, 400.7]],
    eave: 15.0, wall: mats.tiles('#e0d2b8', 0.9), wallUV: 0.9, plinth: { y: 0.3, c: '#c8bca4' },
    bands: [{ y0: 0, y1: 15.0, c: '#f0c0b0', s0: 0, s1: 3.2 }],
    openings: [
      ...[2.0, 5.0, 8.0, 13.6].map((s): Opening => ({ kind: 'win', s, w: 1.3, y0: 1.0, h: 1.3, col: '#efefea', frame: sf, shutter: 0.85 })),
      { kind: 'door', s: 11.0, w: 0.95, y0: 0.05, h: 2.6, col: '#f3f3ef', fill: 'glass', cols: 1, rows: 2, frame: gfr },
      ...[2.0, 5.0, 8.0, 11.0, 13.6].flatMap((s) => [4.0, 6.9, 9.8, 12.6].map((y0): Opening => ({ kind: 'win', s, w: 1.3, y0, h: 1.3, col: '#efefea', frame: sf, shutter: 0.6 }))),
    ],
  });
  cb.box(az, h11.F, 10.2, 11.8, 0, 0.03, h11.g + 2.8, h11.g + 3.6);
  // ---- w1348058425 (south front, s from the west): the warehouse ----
  const h425 = house(cb, {
    a: [-296.7, -290.1], b: [-278.3, -295.2], ring: [[-296.7, -290.1], [-278.3, -295.2], [-283.2, -312.5], [-301.5, -307.4]],
    eave: 7.6, wall: mats.weathered('#f0eee8'), wallUV: 3, base: { y: 1.2, m: mats.plaster('#e0b858') }, plinth: { y: 0.05, c: '#a89048' }, roof: '#9a9c9e',
    openings: [],
  });
  for (const [s0, s1] of [[0.6, 5.6], [6.4, 12.0], [12.8, 18.6]]) for (let s = s0; s < s1; s += 0.3) cb.box(paintMat('#f4f4f0', 0.7, 0), h425.F, s, s + 0.12, 0, 0.06, h425.g + 5.0, h425.g + 6.2);
  for (const [s0, s1] of [[0.6, 5.6], [6.4, 12.0], [12.8, 18.6]]) cb.box(paintMat('#3a3c3e', 0.9, 0), h425.F, s0, s1, -0.01, 0.0, h425.g + 5.0, h425.g + 6.2);
}

const mod: RefModule = {
  name: 'exercito-55-jornal-9-10',
  ids: [376240738, 376254791, 376254823, 376071561, 377271866, 377271845, 717516803, 717516802, 717516801, 376064962, 377174339, 377271871, 1348058425],
  build,
};
export default mod;
