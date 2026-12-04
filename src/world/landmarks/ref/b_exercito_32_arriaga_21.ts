// Rua do Exército 32 and prédios w376998988 / w376222497 / w376222498, Rua Doutor Manuel d'Arriaga 21 (w376067311) and
// prédios w376067312 / w376067309 / w376995260, Rua João de Deus 60 / 25, Rua Jornal do Algarve 6, the Teófilo Braga
// prédio w376977571, the Passos prédio w289703534 and the José Guimarães corner w376217330, from Diogo's photos (Street
// View 2026-05), on the align.json fronts. Openings in the order the photos show them.
//  - w376998988, east front (s from the south): a mauve single storey with white corners over grey marble: the brown
//    grilled door, a roller window in a white frame, the brown door.
//  - Arriaga 21 (376067311), east front (s from the south): green-and-pink azulejos over herringbone marble: two big
//    roller windows; a white slab and a white floor above.
//  - w376067312, east front (s from the south): marble surrounds: the brown grilled door "18", the shop window with blue
//    blinds; stepped white balconies with black rails above.
//  - w376067309, east front (s from the south): a derelict white house with grey moulded stone frames: roller windows
//    either side of the arched grille door, under a moulded parapet.
//  - w376995260, east front: the red-brown mosaic house with ochre stripes (its brown door), continuing w376995258.
//  - w376222497, east front (s from the south): white single storey over grey marble under pierced pink blocks: a roller
//    window, the brown door. w376222498, east front: cream tile cladding: the glazed door in a grey-blue frame behind a
//    grille gate; white-barred balconies above.
//  - Exército 32 (376222500), south front (s from the west): cream over grey marble: dark glazed doors, roller windows;
//    a white overhang and white floors above.
//  - João de Deus 60 (377303031), south front (s from the west): white with three ochre stripes over yellow tiles: roller
//    windows.
//  - João de Deus 25 (377303011), east front (s from the south): white with blue frames and corner bands: a window with
//    white louvred shutters, the white door "11"; french windows with white shutters and blue iron balconies above.
//  - Jornal do Algarve 6 (286613021), west front (s from the north): peach under an overhanging cornice over a stone
//    dado: roller windows.
//  - w376977571, west front (s from the north): white over marble tiles: roller windows, the glazed door; stone-framed
//    windows and a railed balcony above.
//  - w289703534, west front (s from the north): white over a blue dado: a window, a blue azulejo panel high on the wall.
//  - w376217330, west front (s from the north): the white corner with a diagonal-grilled window over a light stone dado,
//    then cream with solid balconies.
import { paintMat } from './kit';
import type { CB } from './kit';
import type { RefModule } from './index';
import { house, mats, type Opening } from './facade';

function build(cb: CB) {
  const W = mats.plaster('#f6f6f2'), wf = { c: '#ecebe6', w: 0.08 };
  const brn = '#4a2e20';
  // ---- w376998988 (east front, s from the south) ----
  const h988 = house(cb, {
    a: [-301.4, -176.3], b: [-303.6, -184.9], ring: [[-301.4, -176.3], [-303.6, -184.9], [-318.3, -180.9], [-317.7, -178.6], [-316.3, -178.9], [-314.7, -172.9]],
    eave: 3.6, parapet: 4.1, wall: mats.plaster('#e2c8cc'), plinth: { y: 0.7, c: '#5c6164', stone: true }, cornice: '#f2f2ee',
    bands: [{ y0: 0, y1: 4.1, c: '#f4f4f0', s0: 0, s1: 0.25 }, { y0: 0, y1: 4.1, c: '#f4f4f0', s0: 8.65, s1: 8.9 }],
    openings: [
      { kind: 'door', s: 1.6, w: 0.9, y0: 0.05, h: 2.5, col: brn, fill: 'glass', cols: 2, rows: 3, frame: { c: '#f4f4f0', w: 0.14 } },
      { kind: 'win', s: 4.6, w: 1.3, y0: 1.0, h: 1.2, col: '#efefea', frame: { c: '#f4f4f0', w: 0.14 }, shutter: 0.95 },
      { kind: 'door', s: 7.3, w: 0.9, y0: 0.05, h: 2.5, col: brn, fill: 'panels', frame: { c: '#f4f4f0', w: 0.14 } },
    ],
  });
  for (const s of [1.0, 2.6, 3.6, 5.6, 6.6]) cb.box(paintMat('#f4f4f0', 0.8, 0), h988.F, s, s + 0.35, 0, 0.05, h988.g + 3.75, h988.g + 4.0);
  // ---- Arriaga 21 (east front, s from the south) ----
  const h311 = house(cb, {
    a: [-353.5, -14.6], b: [-355.7, -23.0], ring: [[-353.5, -14.6], [-355.7, -23.0], [-366.3, -20.3], [-365.3, -16.6], [-364.1, -12.0]],
    eave: 7.0, wall: W, base: { y: 3.0, m: mats.azulejo('#3f8a7a', '#d89a9a'), uv: 0.3 }, plinth: { y: 0.6, c: '#8a8e92', stone: true },
    openings: [
      ...[2.6, 6.2].map((s): Opening => ({ kind: 'win', s, w: 1.8, y0: 0.9, h: 1.6, col: '#efefea', frame: { c: '#f2f2ee', w: 0.08 }, shutter: 0.95 })),
      ...[2.0, 5.6].map((s): Opening => ({ kind: 'win', s, w: 1.3, y0: 4.2, h: 1.3, col: '#efefea', frame: wf, shutter: 0.6 })),
    ],
  });
  cb.box(paintMat('#f4f4f0', 0.8, 0), h311.F, 0, h311.L, 0, 0.9, h311.g + 3.0, h311.g + 3.4);
  // ---- w376067312 (east front, s from the south) ----
  const ms = { c: '#9a9ea0', w: 0.25, stone: true };
  const h312 = house(cb, {
    a: [-351.9, -8.0], b: [-353.5, -14.6], ring: [[-351.9, -8.0], [-353.5, -14.6], [-364.1, -12.0], [-366.3, -11.5], [-364.7, -4.7], [-364.2, -4.8], [-361.5, -5.5]],
    eave: 12.0, wall: W, plinth: { y: 0.6, c: '#7d858a', stone: true },
    openings: [
      { kind: 'door', s: 1.0, w: 0.9, y0: 0.05, h: 2.5, col: '#5a3a22', fill: 'iron', frame: ms },
      { kind: 'win', s: 4.0, w: 3.6, y0: 0.6, h: 2.0, col: '#3a6ab8', fill: 'louvres', frame: ms },
      ...[1.6, 4.6].flatMap((s) => [3.8, 6.8, 9.6].map((y0): Opening => ({ kind: 'french', s, w: 1.2, y0, h: 2.0, col: '#efefea', frame: wf, shutter: 0.5 }))),
    ],
    balconies: [3.6, 6.6, 9.4].map((y) => ({ s0: 0.2, s1: 6.6, y, d: 1.0, rail: '#1d1e20', edge: '#f2f2ee' })),
  });
  for (const y of [3.6, 6.6, 9.4]) cb.box(paintMat('#f2f2ee', 0.8, 0), h312.F, 0.2, 6.6, 0, 1.15, h312.g + y - 0.35, h312.g + y - 0.15);
  // ---- w376067309 (east front, s from the south): derelict, moulded frames ----
  const gs = { c: '#a8aaa6', w: 0.3, stone: true };
  const h309 = house(cb, {
    a: [-355.7, -23.0], b: [-357.2, -29.3], ring: [[-355.7, -23.0], [-357.2, -29.3], [-367.8, -26.6], [-366.3, -20.3]],
    eave: 5.2, parapet: 6.4, wall: mats.weathered('#f0eeea'), wallUV: 2.5, plinth: { y: 0.4, c: '#a8aaa6', stone: true }, cornice: '#a8aaa6',
    openings: [
      { kind: 'win', s: 1.2, w: 1.0, y0: 1.0, h: 1.6, col: '#efefea', frame: gs, shutter: 0.9 },
      { kind: 'door', s: 3.3, w: 1.0, y0: 0.05, h: 2.8, col: '#d8dcde', fill: 'iron', frame: gs, arch: 0.4 },
      { kind: 'win', s: 5.3, w: 1.3, y0: 1.0, h: 1.6, col: '#efefea', frame: gs, shutter: 0.9 },
    ],
  });
  for (const s of [1.2, 5.3]) cb.box(paintMat('#a8aaa6', 0.9, 0), h309.F, s - 0.85, s + 0.85, 0, 0.12, h309.g + 2.9, h309.g + 3.1);
  cb.box(paintMat('#a8aaa6', 0.9, 0), h309.F, 2.2, 4.4, 0, 0.1, h309.g + 3.6, h309.g + 3.8);
  cb.box(paintMat('#a8aaa6', 0.9, 0), h309.F, 0.2, 6.3, 0, 0.1, h309.g + 5.6, h309.g + 5.75);
  // ---- w376995260 (east front): continuing the mosaic house ----
  house(cb, {
    a: [-339.1, -110.7], b: [-339.9, -114.0], ring: [[-339.1, -110.7], [-339.9, -114.0], [-348.8, -111.7], [-347.9, -108.3]],
    eave: 6.4, wall: mats.tiles('#a0482e', 0.1), wallUV: 0.1, plinth: { y: 0.7, c: '#d8c8a8', stone: true },
    bands: [{ y0: 0.7, y1: 6.4, c: '#d8a040', s0: 0, s1: 0.35 }, { y0: 2.15, y1: 2.85, c: '#d8a040', s0: 1.0, s1: 2.6 }],
    openings: [
      { kind: 'door', s: 1.8, w: 0.95, y0: 0.05, h: 2.1, col: '#5a3a22', fill: 'panels', frame: { c: '#d8a040', w: 0.1 } },
      { kind: 'french', s: 1.8, w: 1.0, y0: 3.6, h: 1.9, col: '#5a3a22', frame: wf },
    ],
    balconies: [{ s0: 0, s1: 3.2, y: 3.3, d: 0.8, rail: '#f2f2ee', edge: '#d8a040', front: '#d8a040', solid: 0.25 }],
  });
  // ---- w376222497 / w376222498 (east fronts, s from the south) ----
  const h497 = house(cb, {
    a: [-262.8, -236.9], b: [-264.7, -244.6], ring: [[-262.8, -236.9], [-264.7, -244.6], [-273.2, -242.5], [-272.0, -237.9], [-277.0, -236.6], [-276.2, -233.7]],
    eave: 3.6, parapet: 4.2, wall: W, plinth: { y: 0.6, c: '#5c6164', stone: true }, cornice: '#ecebe6',
    openings: [
      { kind: 'win', s: 2.6, w: 1.1, y0: 1.0, h: 1.2, col: '#efefea', frame: { c: '#d8d6cf', w: 0.12 }, shutter: 0.8 },
      { kind: 'door', s: 5.6, w: 0.85, y0: 0.05, h: 2.3, col: brn, fill: 'glass', cols: 2, rows: 3, frame: { c: '#d8d6cf', w: 0.12 } },
    ],
  });
  for (let s = 2.8; s < 7.6; s += 0.4) cb.box(paintMat('#d8907a', 0.8, 0), h497.F, s, s + 0.3, -0.17, -0.1, h497.g + 3.65, h497.g + 4.0);
  const tl = mats.tiles('#ecdcc0', 0.6);
  const h498 = house(cb, {
    a: [-259.6, -229.3], b: [-261.7, -237.2], ring: [[-259.6, -229.3], [-261.7, -237.2], [-276.2, -233.7], [-281.7, -232.3], [-280.7, -228.1], [-279.7, -224.0], [-279.2, -224.2]],
    eave: 12.6, wall: tl, wallUV: 0.6, plinth: { y: 0.4, c: '#8a8e92', stone: true },
    openings: [
      { kind: 'door2', s: 6.9, w: 1.6, y0: 0.05, h: 2.6, col: '#c9d0d4', fill: 'glass', cols: 2, rows: 2, frame: { c: '#5a7488', w: 0.2 } },
      { kind: 'win', s: 2.4, w: 1.3, y0: 1.0, h: 1.3, col: '#efefea', frame: wf, shutter: 0.8 },
      ...[2.4, 6.6].flatMap((s) => [3.8, 6.8, 9.8].map((y0): Opening => ({ kind: 'french', s, w: 1.4, y0, h: 2.0, col: '#efefea', frame: wf, shutter: 0.5 }))),
    ],
    balconies: [3.6, 6.6, 9.6].flatMap((y) => [[0.6, 4.2], [5.0, 8.0]].map(([s0, s1]) => ({ s0, s1, y, d: 0.9, rail: '#f2f2ee', edge: '#f2f2ee' }))),
  });
  for (const y of [3.6, 6.6, 9.6]) for (const k of [0.3, 0.6, 0.9]) cb.box(paintMat('#f4f4f0', 0.6, 0), h498.F, 0.6, 8.0, 0.82, 0.9, h498.g + y + k, h498.g + y + k + 0.12);
  // ---- Exército 32 (south front, s from the west) ----
  const o500: Opening[] = [];
  for (const s of [1.6, 5.0, 8.4, 11.8, 15.2, 18.6, 21.6]) {
    o500.push(s === 5.0 || s === 12.5 ? { kind: 'door', s, w: 1.0, y0: 0.05, h: 2.5, col: '#2a2c2e', fill: 'glass', cols: 1, rows: 1, frame: { c: '#5c6164', w: 0.08 } }
      : { kind: 'win', s, w: 1.7, y0: 0.9, h: 1.5, col: '#efefea', frame: { c: '#e2d8c4', w: 0.12 }, shutter: 0.95 });
    for (const y0 of [3.9, 6.8, 9.6]) o500.push({ kind: 'win', s, w: 1.3, y0, h: 1.3, col: '#efefea', frame: wf, shutter: 0.6 });
  }
  o500.push({ kind: 'door', s: 13.4, w: 1.0, y0: 0.05, h: 2.5, col: '#2a2c2e', fill: 'glass', cols: 1, rows: 1, frame: { c: '#5c6164', w: 0.08 } });
  const h500 = house(cb, {
    a: [-299.5, -210.1], b: [-277.1, -216.0],
    ring: [[-299.5, -210.1], [-277.1, -216.0], [-279.2, -224.2], [-279.7, -224.0], [-280.7, -228.1], [-290.1, -225.8], [-289.0, -221.3], [-293.5, -220.1], [-301.5, -217.9]],
    eave: 11.8, wall: W, base: { y: 3.0, m: mats.plaster('#f2e4c4') }, plinth: { y: 0.6, c: '#7d858a', stone: true }, openings: o500,
  });
  cb.box(paintMat('#f4f4f0', 0.8, 0), h500.F, 0, h500.L, 0, 0.9, h500.g + 3.0, h500.g + 3.35);
  // ---- João de Deus 60 (south front, s from the west) ----
  const oc = '#e8a030';
  house(cb, {
    a: [-131.8, 343.0], b: [-119.1, 339.7], ring: [[-131.8, 343.0], [-119.1, 339.7], [-120.7, 334.0], [-133.3, 337.3]],
    eave: 4.6, wall: W, base: { y: 0.8, m: mats.tiles('#f0c040', 0.3) }, plinth: { y: 0.05, c: '#c89a30' },
    bands: [1.0, 2.7, 4.2].map((y0) => ({ y0, y1: y0 + 0.18, c: oc, p: 0.02 })),
    openings: [
      { kind: 'win', s: 7.6, w: 0.8, y0: 1.3, h: 1.1, col: '#efefea', frame: wf, shutter: 0.8 },
      { kind: 'win', s: 10.4, w: 1.3, y0: 1.3, h: 1.1, col: '#efefea', frame: wf, shutter: 0.8 },
    ],
  });
  // ---- João de Deus 25 (east front, s from the south) ----
  const bl = '#1f4ab8', blf = { c: bl, w: 0.16 };
  house(cb, {
    a: [-144.6, 328.2], b: [-146.1, 322.6], ring: [[-144.6, 328.2], [-146.1, 322.6], [-156.5, 325.2], [-159.0, 325.9], [-157.5, 331.7], [-156.8, 331.5]],
    eave: 7.0, wall: W, plinth: { y: 0.4, c: '#d6d3cb' }, cornice: bl,
    bands: [{ y0: 0, y1: 7.0, c: bl, s0: 0, s1: 0.25 }, { y0: 0, y1: 7.0, c: bl, s0: 5.55, s1: 5.8 }, { y0: 3.1, y1: 3.3, c: bl, p: 0.04 }],
    openings: [
      { kind: 'win', s: 1.8, w: 1.1, y0: 0.9, h: 1.4, col: '#efefea', fill: 'iron', frame: blf },
      { kind: 'door', s: 4.0, w: 0.95, y0: 0.05, h: 2.4, col: '#f3f3ef', fill: 'panels', frame: blf },
      ...[1.8, 4.2].map((s): Opening => ({ kind: 'french', s, w: 1.0, y0: 3.6, h: 2.1, col: '#f2f2ee', fill: 'louvres', frame: blf })),
    ],
    balconies: [1.8, 4.2].map((s) => ({ s0: s - 0.9, s1: s + 0.9, y: 3.5, d: 0.5, rail: bl, edge: '#ecebe6' })),
  });
  // ---- Jornal do Algarve 6 (west front, s from the north) ----
  const hj = house(cb, {
    a: [134.2, 332.8], b: [135.7, 338.6], ring: [[134.2, 332.8], [135.7, 338.6], [140.2, 337.4], [138.7, 331.6]],
    eave: 5.4, wall: mats.plaster('#f2d4c0'), plinth: { y: 0.4, c: '#e2dccf', stone: true },
    openings: [0.9, 3.6].map((s): Opening => ({ kind: 'win', s, w: 1.3, y0: 1.2, h: 1.3, col: '#efefea', frame: { c: '#f2f2ee', w: 0.12 }, shutter: 0.95 })),
  });
  cb.box(paintMat('#f2f2ee', 0.8, 0), hj.F, -0.1, hj.L + 0.1, 0, 0.45, hj.g + 5.1, hj.g + 5.4);
  // ---- w376977571 (west front, s from the north) ----
  const sf = { c: '#e2d8c4', w: 0.16, stone: true };
  house(cb, {
    a: [-367.6, 38.5], b: [-363.9, 52.9], ring: [[-367.6, 38.5], [-363.9, 52.9], [-351.7, 49.7], [-354.7, 37.5], [-357.2, 38.0], [-357.7, 36.1], [-359.5, 36.5], [-359.8, 35.6], [-361.9, 36.1], [-361.6, 37.0]],
    eave: 13.0, wall: W, base: { y: 3.0, m: mats.tiles('#ecebe4', 0.6) }, plinth: { y: 0.05, c: '#9a9ea0' },
    openings: [
      ...[2.0, 5.2, 10.6, 13.2].map((s): Opening => ({ kind: 'win', s, w: 1.5, y0: 0.9, h: 1.3, col: '#efefea', frame: wf, shutter: 0.8 })),
      { kind: 'door', s: 7.8, w: 1.0, y0: 0.05, h: 2.5, col: '#c9d0d4', fill: 'glass', cols: 1, rows: 2, frame: wf },
      ...[2.0, 5.2, 8.4, 11.8].flatMap((s) => [3.8, 6.8, 9.8].map((y0): Opening => ({ kind: 'win', s, w: 1.4, y0, h: 1.3, col: '#efefea', frame: sf, shutter: 0.6 }))),
    ],
    balconies: [3.5, 6.5, 9.5].map((y) => ({ s0: 10.6, s1: 13.2, y, d: 0.8, rail: '#1d1e20', edge: '#ecebe6' })),
  });
  // ---- w289703534 (west front, s from the north) ----
  const h534 = house(cb, {
    a: [-55.9, 358.2], b: [-53.6, 367.3], ring: [[-55.9, 358.2], [-53.6, 367.3], [-31.4, 361.7], [-33.8, 352.6]],
    eave: 6.4, wall: W, plinth: { y: 0.5, c: '#3a6aa0' },
    openings: [{ kind: 'win', s: 5.2, w: 1.2, y0: 1.2, h: 1.3, col: '#efefea', cols: 2, rows: 1, frame: wf }],
  });
  const az = mats.azulejo('#2f4f9f', '#8fa8d8');
  cb.b.setUV(az, 0.3);
  cb.box(az, h534.F, 6.0, 7.5, 0, 0.03, h534.g + 3.4, h534.g + 4.8);
  cb.box(paintMat('#2f4f9f', 0.6, 0), h534.F, 5.95, 7.55, -0.005, 0.02, h534.g + 3.35, h534.g + 4.85);
  // ---- w376217330 (west front, s from the north) ----
  const h330 = house(cb, {
    a: [-233.3, -287.9], b: [-231.2, -279.7], ring: [[-233.3, -287.9], [-231.2, -279.7], [-220.4, -282.4], [-217.3, -283.2], [-219.5, -291.6]],
    eave: 12.4, wall: W, plinth: { y: 0.6, c: '#e2dccf', stone: true },
    bands: [{ y0: 0.6, y1: 12.4, c: '#e8d8b8', s0: 4.6, s1: 8.5 }],
    openings: [
      { kind: 'win', s: 1.8, w: 1.1, y0: 1.0, h: 1.8, col: '#efefea', fill: 'iron', frame: wf },
      { kind: 'win', s: 6.6, w: 1.1, y0: 1.0, h: 1.5, col: '#efefea', fill: 'iron', frame: wf },
      ...[1.8, 6.6].flatMap((s) => [3.9, 6.9, 9.9].map((y0): Opening => ({ kind: 'french', s, w: 1.1, y0, h: 2.0, col: '#efefea', frame: wf, shutter: 0.5 }))),
    ],
    balconies: [3.7, 6.7, 9.7].map((y) => ({ s0: 5.2, s1: 8.2, y, d: 1.0, rail: '#e8d8b8', edge: '#e8d8b8', front: '#e8d8b8', solid: 1.0 })),
  });
  void h330;
}

const mod: RefModule = {
  name: 'exercito-32-arriaga-21',
  ids: [376998988, 376067311, 376067312, 376067309, 376995260, 376222497, 376222498, 376222500, 377303031, 377303011, 286613021, 376977571, 289703534, 376217330],
  build,
};
export default mod;
