// Mão Amiga (the walled villa off Rua D. Pedro V), Rua do Exército 27 / 30 / 29-A and prédio w376217316, the Arriaga
// prédios w376995212 / w376995214 / w376995246, the Teófilo Braga prédios w376977564 / w376977565 / w1537677063, and
// Rua João de Deus 66 and 31, from Diogo's photos (Street View 2026-05), on the align.json fronts. Openings in the order
// the photos show them.
//  - Mão Amiga (718339954): a white single-storey villa with white casement windows under a hipped tile roof, set back
//    inside a white courtyard wall with piers and a gate on its north side.
//  - Exército 27 (376222509), north front (s from the east): white with roller windows (air-conditioners), a yellow band,
//    and a long white-framed glazed enclosed balcony above.
//  - Exército 30 (376222499), south front (s from the west): derelict: ochre render under ivy, then faded pink with a
//    carved stone window frame round a roller blind.
//  - Exército 29-A (376998986), east front (s from the south): white with yellow trim: the black iron-grilled door, the
//    shop "29 A" with green frames.
//  - w376217316, west front (s from the north): grey marble below: the glazed door "46" under a green canopy, roller
//    windows under green panels, grilled low windows; cream floors above.
//  - Arriaga w376995212 / w376995214, west fronts (s from the north): white single storeys under blue chevron panels,
//    grey dado and grey frames: a grilled window, the white door, a casement; the green door, a casement.
//  - Arriaga w376995246, south front (s from the west): white: a small roller window, a roller window in a stepped stone
//    frame; balconies with curved iron rails above.
//  - Teófilo Braga w376977564, east front (s from the south): brown mosaic tiles under a red canopy: the red door, the
//    red lattice gate; w376977565: a white single storey: a grille door, windows, a door.
//  - Teófilo Braga w1537677063, east front (s from the south): cream: a glazed door, the dark shop front; balconies with
//    green curved rails above.
//  - João de Deus 66 (377303028), west front (s from the north): pink over grey marble: the white door with a fanlight,
//    a window with white louvred shutters.
//  - João de Deus 31 (377303008), east front (s from the south): white over grey marble: white doors, a louvred window; a
//    pierced-block band and louvred windows above.
import * as THREE from 'three';
import { front, paintMat, rangeRoof, type P } from './kit';
import type { CB } from './kit';
import type { RefModule } from './index';
import { house, mats, type Opening } from './facade';

function build(cb: CB) {
  const W = mats.plaster('#f6f6f2'), wf = { c: '#ecebe6', w: 0.08 };
  const wallM = paintMat('#f4f4ef', 0.9, 0), capM = paintMat('#ecebe6', 0.8, 0);
  // ---- Mão Amiga: courtyard wall + villa ----
  const plot: P[] = [[-61.5, 337.6], [-37.5, 331.3], [-31.9, 352.1], [-55.9, 358.2]];
  const g0 = cb.ground(plot[0]);
  for (let i = 0; i < 4; i++) {
    const a = plot[(i + 1) % 4], b = plot[i];
    const { F, L } = front(a, b, plot);
    const gaps: [number, number][] = i === 0 ? [[9.6, 11.4]] : [];
    let s0 = 0;
    for (const [ga, gb] of [...gaps, [L, L] as [number, number]]) {
      if (ga > s0) { cb.box(wallM, F, s0, ga, -0.25, 0, g0, g0 + 1.6); cb.box(capM, F, s0, ga, -0.3, 0.05, g0 + 1.6, g0 + 1.7); }
      s0 = gb;
    }
    for (let s = 0; s <= L; s += 3.4) cb.box(wallM, F, Math.max(0, s - 0.25), Math.min(L, s + 0.25), -0.35, 0.1, g0, g0 + 1.85);
    if (i === 0) for (const s of [9.4, 11.6]) cb.box(wallM, F, s - 0.25, s + 0.25, -0.35, 0.1, g0, g0 + 2.1);
  }
  const vil = house(cb, {
    a: [-40.7, 336.8], b: [-56.0, 340.8], ring: [[-40.7, 336.8], [-56.0, 340.8], [-52.7, 352.7], [-37.4, 348.9]],
    eave: 3.6, wall: W, plinth: { y: 0.3, c: '#ecebe6' }, roof: false,
    openings: [
      ...[2.4, 4.0, 5.6].map((s): Opening => ({ kind: 'win', s, w: 0.9, y0: 1.0, h: 1.5, col: '#efefea', cols: 2, rows: 3, frame: { c: '#f2f2ee', w: 0.12 } })),
      { kind: 'door', s: 8.0, w: 1.0, y0: 0.05, h: 2.5, col: '#f3f3ef', fill: 'glass', cols: 2, rows: 3, frame: wf },
      ...[10.6, 12.2, 13.8].map((s): Opening => ({ kind: 'win', s, w: 0.9, y0: 1.0, h: 1.5, col: '#efefea', cols: 2, rows: 3, frame: { c: '#f2f2ee', w: 0.12 } })),
    ],
  });
  rangeRoof(cb, vil.F, vil.L, 12.4, vil.g + 3.6, 2.6, 0.5, '#b5654a');
  house(cb, {
    a: [-37.4, 348.9], b: [-40.7, 336.8], ring: [[-40.7, 336.8], [-56.0, 340.8], [-52.7, 352.7], [-37.4, 348.9]],
    eave: 3.6, wall: W, mass: false, roof: false,
    openings: [
      ...[2.4, 4.0, 5.6].map((s): Opening => ({ kind: 'win', s, w: 0.9, y0: 1.0, h: 1.5, col: '#efefea', cols: 2, rows: 3, frame: { c: '#f2f2ee', w: 0.12 } })),
      { kind: 'win', s: 9.0, w: 2.4, y0: 0.6, h: 1.9, col: '#c9d0d4', cols: 2, rows: 1, frame: { c: '#f2f2ee', w: 0.1 } },
      { kind: 'win', s: 11.2, w: 0.8, y0: 1.2, h: 1.0, col: '#efefea', cols: 2, rows: 2, frame: { c: '#f2f2ee', w: 0.12 } },
    ],
  });
  // ---- Exército 27 (north front, s from the east) ----
  const o509: Opening[] = [];
  for (let s = 2.4; s < 29; s += 4.2) o509.push({ kind: 'win', s, w: 1.4, y0: 1.0, h: 1.3, col: '#efefea', frame: wf, shutter: 0.9 });
  o509.push({ kind: 'door', s: 27.4, w: 0.9, y0: 0.05, h: 2.4, col: '#c9ccce', fill: 'louvres', frame: wf });
  for (let s = 2.4; s < 29; s += 4.2) o509.push({ kind: 'win', s, w: 1.6, y0: 6.2, h: 1.3, col: '#efefea', frame: wf, shutter: 0.6 });
  const h509 = house(cb, {
    a: [-268.6, -209.4], b: [-297.7, -201.7],
    ring: [[-268.6, -209.4], [-297.7, -201.7], [-294.6, -189.9], [-283.2, -193.0], [-283.7, -195.0], [-278.3, -196.4], [-277.8, -194.4], [-265.5, -197.6]],
    eave: 12.0, wall: W, plinth: { y: 0.4, c: '#d6d3cb' }, openings: o509,
    bands: [{ y0: 2.9, y1: 3.3, c: '#e8a840', p: 0.02 }],
  });
  const gl = new THREE.MeshStandardMaterial({ color: '#9ab4c4', roughness: 0.1, metalness: 0.3, transparent: true, opacity: 0.55 });
  cb.box(paintMat('#f2f2ee', 0.9, 0), h509.F, 0.4, h509.L - 0.4, 0, 1.2, h509.g + 3.3, h509.g + 3.55);
  cb.box(gl, h509.F, 0.4, h509.L - 0.4, 1.05, 1.15, h509.g + 3.55, h509.g + 5.6);
  for (let s = 0.4; s <= h509.L - 0.4; s += 1.3) cb.box(paintMat('#f2f2ee', 0.6, 0), h509.F, s - 0.05, s + 0.05, 1.0, 1.2, h509.g + 3.55, h509.g + 5.6);
  cb.box(paintMat('#f2f2ee', 0.9, 0), h509.F, 0.4, h509.L - 0.4, 0, 1.2, h509.g + 5.6, h509.g + 5.85);
  // ---- Exército 30 (south front, s from the west): derelict ----
  const h30 = house(cb, {
    a: [-277.4, -217.1], b: [-257.8, -222.5], ring: [[-277.4, -217.1], [-257.8, -222.5], [-259.6, -229.3], [-279.2, -224.2]],
    eave: 4.4, wall: mats.weathered('#dc9a90'), wallUV: 3, plinth: { y: 0.3, c: '#b8a080' }, cornice: '#d8c8a0',
    bands: [{ y0: 0.3, y1: 4.4, c: '#e0b468', s0: 0, s1: 11.6 }, { y0: 3.0, y1: 4.4, c: '#e8d4a8', s0: 11.6, s1: 20.3 }],
    openings: [
      { kind: 'win', s: 13.0, w: 1.4, y0: 1.0, h: 1.6, col: '#efefea', frame: { c: '#c8c0b0', w: 0.3, stone: true }, shutter: 0.75 },
      { kind: 'win', s: 17.4, w: 1.4, y0: 1.0, h: 1.6, col: '#efefea', frame: { c: '#c8c0b0', w: 0.3, stone: true }, shutter: 0.75 },
    ],
  });
  for (const s of [13.0, 17.4]) cb.box(paintMat('#c8c0b0', 0.9, 0), h30.F, s - 1.1, s + 1.1, 0, 0.25, h30.g + 2.9, h30.g + 3.15);
  const ivy = paintMat('#4a7a3a', 0.95, 0);
  for (let i = 0; i < 140; i++) { const t = (i * 0.618) % 1, u = (i * 0.377) % 1, y = 4.3 - u * u * 4.0, s = 11.2 - t * (3.0 + (4.3 - y) * 1.6); const w = 0.25 + ((i * 7) % 5) * 0.06; cb.box(ivy, h30.F, s, s + w, 0, 0.08 + (i % 3) * 0.04, h30.g + y - w, h30.g + y); }
  // ---- Exército 29-A (east front, s from the south) ----
  const yt = { c: '#e8c040', w: 0.12 };
  house(cb, {
    a: [-296.3, -157.1], b: [-298.3, -165.0], ring: [[-296.3, -157.1], [-298.3, -165.0], [-312.4, -161.4], [-320.4, -159.3], [-318.3, -151.4]],
    eave: 7.2, wall: W, plinth: { y: 0.3, c: '#d6d3cb' },
    bands: [{ y0: 3.1, y1: 3.4, c: '#e8c040', p: 0.02 }],
    openings: [
      { kind: 'door', s: 1.4, w: 0.95, y0: 0.05, h: 2.6, col: '#1d1e20', fill: 'iron', frame: yt },
      { kind: 'door', s: 3.2, w: 0.9, y0: 0.05, h: 2.4, col: '#2f6a4a', fill: 'glass', cols: 1, rows: 2, frame: { c: '#2f6a4a', w: 0.08 } },
      { kind: 'win', s: 5.6, w: 3.0, y0: 0.6, h: 1.9, col: '#d8dcde', cols: 3, rows: 1, frame: { c: '#2f6a4a', w: 0.08 } },
      { kind: 'win', s: 4.6, w: 4.2, y0: 2.6, h: 0.45, col: '#2f6a4a', cols: 3, rows: 1, frame: { c: '#2f6a4a', w: 0.06 } },
      ...[1.6, 5.0].map((s): Opening => ({ kind: 'win', s, w: 1.2, y0: 4.4, h: 1.2, col: '#efefea', frame: wf, shutter: 0.6 })),
    ],
  });
  // ---- w376217316 (west front, s from the north) ----
  const marble = mats.tiles('#8a8e92', 0.8);
  const o316: Opening[] = [
    { kind: 'door', s: 1.4, w: 1.0, y0: 0.05, h: 2.5, col: '#d8dcde', fill: 'glass', cols: 1, rows: 3, frame: { c: '#f2f2ee', w: 0.16 } },
    ...[4.4, 8.4].map((s): Opening => ({ kind: 'win', s, w: 1.4, y0: 1.2, h: 1.3, col: '#efefea', frame: wf, shutter: 0.9 })),
    ...[4.4, 8.4, 12.0].map((s): Opening => ({ kind: 'win', s, w: 1.2, y0: 0.15, h: 0.5, col: '#3a3c3e', fill: 'iron', frame: wf })),
  ];
  for (let s = 1.6; s < 14; s += 2.8) for (const y0 of [3.8, 6.6, 9.4]) o316.push({ kind: 'win', s, w: 1.3, y0, h: 1.3, col: '#efefea', frame: wf, shutter: 0.8 });
  const h316 = house(cb, {
    a: [-254.8, -248.9], b: [-251.0, -235.0], ring: [[-254.8, -248.9], [-251.0, -235.0], [-243.5, -237.2], [-247.2, -251.0]],
    eave: 13.0, wall: mats.plaster('#f2ead4'), base: { y: 1.1, m: marble, uv: 0.8 }, plinth: { y: 0.05, c: '#5c6164' }, openings: o316,
  });
  cb.b.setUV(marble, 0.8);
  for (const s of [4.4, 8.4]) cb.box(paintMat('#2f6a4a', 0.6, 0), h316.F, s - 0.85, s + 0.85, 0, 0.35, h316.g + 2.6, h316.g + 2.95);
  cb.box(paintMat('#2f6a4a', 0.6, 0), h316.F, 0.6, 2.2, 0, 0.8, h316.g + 2.6, h316.g + 2.75);
  // ---- Arriaga w376995212 / w376995214 (west fronts, s from the north) ----
  const gyf = { c: '#7a8a8a', w: 0.14 };
  const chev = paintMat('#2a4aa0', 0.8, 0);
  const arr = (a: P, b: P, ring: P[], openings: Opening[]) => {
    const h = house(cb, { a, b, ring, eave: 3.4, parapet: 3.9, wall: W, plinth: { y: 0.6, c: '#7a8a8a' }, cornice: '#ecebe6', openings });
    for (let s = 1.0; s < h.L - 0.6; s += 2.6) for (let k = 0; k < 4; k++) cb.box(chev, h.F, s + k * 0.18, s + k * 0.18 + 0.08, 0, 0.03, h.g + 3.45, h.g + 3.8);
  };
  arr([-351.9, -45.5], [-350.1, -38.9], [[-351.9, -45.5], [-350.1, -38.9], [-343.0, -42.2], [-338.8, -43.3], [-339.8, -47.3], [-345.1, -45.9], [-345.5, -47.3], [-346.9, -46.9]], [
    { kind: 'win', s: 1.0, w: 0.8, y0: 0.9, h: 1.3, col: '#efefea', fill: 'iron', frame: gyf },
    { kind: 'door', s: 2.8, w: 0.85, y0: 0.05, h: 2.3, col: '#f3f3ef', fill: 'panels', frame: gyf },
    { kind: 'win', s: 5.0, w: 1.1, y0: 0.9, h: 1.2, col: '#efefea', cols: 2, rows: 2, frame: gyf },
  ]);
  arr([-350.1, -38.9], [-348.5, -33.1], [[-350.1, -38.9], [-348.5, -33.1], [-341.0, -35.0], [-342.6, -40.8]], [
    { kind: 'door', s: 1.4, w: 0.8, y0: 0.05, h: 2.3, col: '#2f6a4a', fill: 'panels', frame: gyf },
    { kind: 'win', s: 1.4, w: 0.8, y0: 2.45, h: 0.35, col: '#f2f2ee', fill: 'iron', frame: 'none' },
    { kind: 'win', s: 3.6, w: 1.0, y0: 0.9, h: 1.2, col: '#efefea', cols: 2, rows: 2, frame: gyf },
  ]);
  // ---- Arriaga w376995246 (south front, s from the west) ----
  const sf = { c: '#e2d8c4', w: 0.2, stone: true };
  house(cb, {
    a: [-343.5, -66.9], b: [-328.9, -70.8], ring: [[-343.5, -66.9], [-328.9, -70.8], [-333.5, -88.2], [-344.2, -85.4], [-342.6, -79.6], [-346.6, -78.5]],
    eave: 12.0, wall: W, plinth: { y: 0.4, c: '#e2dccf', stone: true },
    openings: [
      { kind: 'win', s: 1.0, w: 0.9, y0: 1.0, h: 1.1, col: '#efefea', frame: wf, shutter: 0.8 },
      { kind: 'win', s: 4.6, w: 1.7, y0: 0.9, h: 1.4, col: '#efefea', cols: 2, rows: 1, frame: sf, shutter: 0.5 },
      { kind: 'door', s: 7.6, w: 0.9, y0: 0.05, h: 2.4, col: '#f3f3ef', fill: 'glass', cols: 1, rows: 3, frame: sf },
      { kind: 'win', s: 10.6, w: 1.7, y0: 0.9, h: 1.4, col: '#efefea', cols: 2, rows: 1, frame: sf, shutter: 0.5 },
      { kind: 'win', s: 13.6, w: 0.9, y0: 1.0, h: 1.1, col: '#efefea', frame: wf, shutter: 0.8 },
      ...[2.4, 6.0, 9.6, 12.8].flatMap((s) => [3.8, 6.6, 9.4].map((y0): Opening => ({ kind: 'french', s, w: 1.3, y0, h: 2.0, col: '#efefea', frame: wf, shutter: 0.5 }))),
    ],
    balconies: [3.6, 6.4, 9.2].flatMap((y) => [[1.2, 7.2], [8.4, 14.0]].map(([s0, s1]) => ({ s0, s1, y, d: 0.8, rail: '#1d1e20', edge: '#f0e6d0' }))),
  });
  // ---- Teófilo Braga w376977564 (east front, s from the south) ----
  const red = '#b8282a', mos = mats.tiles('#8a6a52', 0.12);
  const h564 = house(cb, {
    a: [-340.6, 31.7], b: [-342.2, 25.5], ring: [[-340.6, 31.7], [-342.2, 25.5], [-352.3, 28.0], [-352.7, 28.2], [-351.1, 34.4]],
    eave: 8.2, wall: W, base: { y: 3.6, m: mos, uv: 0.12 }, plinth: { y: 0.4, c: '#6a6c70', stone: true },
    openings: [
      { kind: 'door', s: 1.1, w: 0.85, y0: 0.05, h: 2.5, col: '#9aa4a8', fill: 'glass', cols: 1, rows: 2, frame: { c: red, w: 0.1 } },
      { kind: 'door2', s: 4.2, w: 3.8, y0: 0.05, h: 2.6, col: red, fill: 'iron', frame: { c: red, w: 0.1 } },
      { kind: 'win', s: 4.2, w: 3.8, y0: 3.0, h: 0.55, col: red, fill: 'iron', frame: 'none' },
      ...[1.6, 4.4].map((s): Opening => ({ kind: 'win', s, w: 1.2, y0: 4.6, h: 1.2, col: '#efefea', frame: wf, shutter: 0.6 })),
    ],
  });
  cb.b.setUV(mos, 0.12);
  cb.box(paintMat(red, 0.7, 0), h564.F, 0.6, h564.L, 0, 0.9, h564.g + 2.75, h564.g + 2.95);
  // ---- Teófilo Braga w376977565 (east front, s from the south) ----
  house(cb, {
    a: [-342.2, 25.5], b: [-343.8, 19.4], ring: [[-342.2, 25.5], [-343.8, 19.4], [-353.9, 21.9], [-352.3, 28.0]],
    eave: 4.0, wall: W, plinth: { y: 0.5, c: '#d6d3cb' }, cornice: '#ecebe6',
    openings: [
      { kind: 'door', s: 1.1, w: 0.85, y0: 0.05, h: 2.4, col: '#f3f3ef', fill: 'iron', frame: { c: '#d8d6cf', w: 0.12 } },
      { kind: 'win', s: 2.7, w: 0.9, y0: 1.0, h: 1.2, col: '#f2f2ee', fill: 'louvres', frame: wf },
      { kind: 'door', s: 4.1, w: 0.75, y0: 0.05, h: 2.3, col: '#3a3c3e', fill: 'panels', frame: wf },
      { kind: 'win', s: 5.4, w: 0.8, y0: 1.0, h: 1.2, col: '#efefea', frame: wf, shutter: 0.7 },
    ],
  });
  // ---- Teófilo Braga w1537677063 (east front, s from the south) ----
  const gr = '#2f6a4a', dk = '#2a2c2e';
  const h063 = house(cb, {
    a: [-327.6, 125.7], b: [-320.7, 112.6], ring: [[-327.6, 125.7], [-320.7, 112.6], [-322.1, 106.9], [-334.4, 109.9], [-333.2, 114.4], [-338.2, 115.9], [-334.8, 127.8]],
    eave: 14.8, wall: mats.plaster('#f2ead8'), plinth: { y: 0.3, c: '#d6d3cb' },
    openings: [
      { kind: 'door', s: 1.4, w: 1.1, y0: 0.05, h: 2.7, col: '#5a6a72', fill: 'glass', cols: 1, rows: 1, frame: { c: dk, w: 0.06 } },
      { kind: 'win', s: 5.6, w: 5.6, y0: 0.4, h: 2.3, col: '#3a4a54', cols: 3, rows: 1, frame: { c: dk, w: 0.08 } },
      { kind: 'win', s: 11.4, w: 3.0, y0: 0.4, h: 2.3, col: '#5a6a72', cols: 2, rows: 1, frame: { c: '#d8d6cf', w: 0.08 } },
      ...[2.4, 6.2, 10.0, 13.2].flatMap((s) => [4.0, 6.8, 9.6, 12.4].map((y0): Opening => ({ kind: 'french', s, w: 1.2, y0, h: 2.0, col: '#efefea', frame: wf, shutter: 0.5 }))),
    ],
    balconies: [3.8, 6.6, 9.4, 12.2].flatMap((y) => [[1.4, 7.2], [9.0, 14.2]].map(([s0, s1]) => ({ s0, s1, y, d: 0.9, rail: gr, edge: '#ecebe6' }))),
  });
  cb.box(paintMat(dk, 0.6, 0.1), h063.F, 2.6, 8.6, 0, 0.12, h063.g + 2.75, h063.g + 3.3);
  // ---- João de Deus 66 (west front, s from the north) ----
  house(cb, {
    a: [-138.1, 320.1], b: [-136.6, 325.8], ring: [[-138.1, 320.1], [-136.6, 325.8], [-128.7, 323.7], [-130.3, 318.1]],
    eave: 3.8, parapet: 4.2, wall: mats.plaster('#e87ca0'), plinth: { y: 0.6, c: '#5c6164', stone: true }, cornice: '#c84a4a',
    openings: [
      { kind: 'door', s: 1.8, w: 0.9, y0: 0.05, h: 2.4, col: '#f3f3ef', fill: 'glass', cols: 2, rows: 3, frame: { c: '#f2f2ee', w: 0.12 }, arch: 0.3 },
      { kind: 'win', s: 4.0, w: 1.1, y0: 1.0, h: 1.2, col: '#f2f2ee', fill: 'louvres', frame: { c: '#f2f2ee', w: 0.12 } },
    ],
  });
  // ---- João de Deus 31 (east front, s from the south) ----
  const h31 = house(cb, {
    a: [-149.0, 312.1], b: [-150.4, 307.0], ring: [[-149.0, 312.1], [-150.4, 307.0], [-162.7, 310.3], [-161.5, 315.3], [-159.2, 314.7]],
    eave: 7.0, wall: W, plinth: { y: 0.6, c: '#5c6164', stone: true },
    openings: [
      { kind: 'door', s: 1.2, w: 0.85, y0: 0.05, h: 2.3, col: '#f3f3ef', fill: 'panels', frame: { c: '#d8d6cf', w: 0.12 } },
      { kind: 'win', s: 2.9, w: 1.0, y0: 1.0, h: 1.2, col: '#f2f2ee', fill: 'louvres', frame: wf },
      { kind: 'door', s: 4.5, w: 0.8, y0: 0.05, h: 2.3, col: '#f3f3ef', fill: 'panels', frame: wf, arch: 0.25 },
      ...[1.6, 3.8].map((s): Opening => ({ kind: 'win', s, w: 1.1, y0: 4.4, h: 1.3, col: '#f2f2ee', fill: 'louvres', frame: wf })),
    ],
  });
  cb.box(paintMat('#e8e8e2', 0.8, 0), h31.F, 0, h31.L, 0, 0.5, h31.g + 3.3, h31.g + 3.5);
  cb.box(paintMat('#2a5aa0', 0.8, 0), h31.F, 0.6, h31.L - 0.4, 0.5, 0.52, h31.g + 3.55, h31.g + 3.7);
}

const mod: RefModule = {
  name: 'mao-amiga-exercito-27',
  ids: [718339954, 376222509, 376222499, 376998986, 376217316, 376995212, 376995214, 376995246, 376977564, 376977565, 1537677063, 377303028, 377303008],
  build,
};
export default mod;
