// The "Desporto Europa Sport" block on Rua Conselheiro Frederico Ramirez (OSM w376995226) and its neighbour w376977557,
// the Arriaga block w376995272 (Nº 64) and 35-B, the north part of the Exército arcade block (w376092887), Rua do
// Exército 26 / 44 and prédios w376222514 / w376222523, Rua Almirante Cândido dos Reis w376217307, Rua Dr. José
// Guimarães 41, Rua Dr. António Passos 19 and Rua Jornal do Algarve 10, from Diogo's photos (Street View 2026-05), on
// the align.json fronts. Openings in the order the photos show them.
//  - w376995226, south front (s from the west): peach: a white garage door, the sports shop's two windows under white
//    awnings "Desporto Europa Sport"; cream balcony slabs above.
//  - w376977557, north front (s from the east): white with grey panels round roller windows over a grey dado; a
//    projecting railed balcony.
//  - w376995272, south front (s from the west): grey granite below: glazed white doors, the door "64"; yellow above.
//  - The arcade block's north part (376092887), west front (s from the north): the marble corner pier, green columns
//    before shop fronts up green steps; yellow above, windows behind green iron guards.
//  - Exército 44 (376092906), west front (s from the north): white stucco over grey under a projecting slab: windows,
//    the dark iron door "44", windows behind diagonal wood lattices.
//  - Exército 26 (376217321), south front (s from the west), and José Guimarães 41 (376217323), east front (s from the
//    south): derelict walls under a moulded frieze: bricked-up openings in stone frames, a barred window.
//  - w376222514, west front (s from the north): white: a stone-clad pier, a pierced pink panel, a roller window.
//  - w376222523, east front (s from the south): white with blue-grey bands and frames: the white garage door, the white
//    double door, a lattice gate.
//  - w376217307, west front (s from the north): white under a projecting slab: the grey glazed folding doors and the
//    door "186" under transoms.
//  - António Passos 19 (377307036), east front (s from the south): dark grey tiles: louvred windows, the door; glass
//    balconies above.
//  - Jornal 10 (264644488), north front (s from the east): a derelict ochre wall peeling to the stone: the arched wood
//    plank door in an exposed brick frame.
import * as THREE from 'three';
import { paintMat, textTex, type P } from './kit';
import type { CB } from './kit';
import type { RefModule } from './index';
import { house, insetRing, mats, type Opening } from './facade';

function build(cb: CB) {
  const W = mats.plaster('#f6f6f2'), wf = { c: '#ecebe6', w: 0.08 };
  // ---- Desporto Europa Sport (south front, s from the west) ----
  const o226: Opening[] = [
    { kind: 'door2', s: 5.0, w: 1.8, y0: 0.05, h: 2.4, col: '#f2f2ee', fill: 'panels', frame: wf },
    ...[8.0, 11.0].map((s): Opening => ({ kind: 'win', s, w: 2.6, y0: 0.1, h: 2.5, col: '#8e9ca6', cols: 2, rows: 1, frame: { c: '#d8d4ca', w: 0.1 } })),
    ...[1.6, 3.2].map((s): Opening => ({ kind: 'win', s, w: 1.1, y0: 1.0, h: 1.2, col: '#efefea', frame: wf, shutter: 0.8 })),
  ];
  for (let s = 1.6; s < 12.5; s += 2.8) for (const y0 of [3.8, 6.6, 9.4, 12.0]) o226.push({ kind: 'win', s, w: 1.1, y0, h: 1.3, col: '#efefea', frame: { c: '#f2ead8', w: 0.14 }, shutter: 0.6 });
  const h226 = house(cb, {
    a: [-326.0, -7.0], b: [-313.3, -10.4], ring: [[-326.0, -7.0], [-313.3, -10.4], [-316.1, -20.6], [-328.8, -17.2]],
    eave: 13.6, wall: mats.plaster('#f2d4b0'), plinth: { y: 0.4, c: '#d8ccb4', stone: true }, openings: o226,
    balconies: [3.5, 6.3, 9.1].flatMap((y) => [{ s0: 0.6, s1: 3.6, y, d: 1.0, rail: '#f2f2ee', edge: '#ecdcc0', front: '#f2e8d4', solid: 0.6 }, { s0: 9.0, s1: 12.8, y, d: 1.0, rail: '#f2f2ee', edge: '#ecdcc0' }]),
  });
  for (const s of [8.0, 11.0]) {
    cb.box(paintMat('#f4f2ee', 0.8, 0), h226.F, s - 1.4, s + 1.4, 0, 1.1, h226.g + 2.7, h226.g + 2.85);
    cb.plane(textTex(192, 24, (x) => { x.fillStyle = '#f4f2ee'; x.fillRect(0, 0, 192, 24); x.fillStyle = '#c81a1a'; x.font = 'bold 13px sans-serif'; x.fillText('DESPORTO EUROPA SPORT', 6, 17); }), h226.F, s, 1.12, h226.g + 2.55, 2.6, 0.32);
  }
  // ---- w376977557 (north front, s from the east) ----
  const gyp = '#c9ccce';
  const h557 = house(cb, {
    a: [-310.6, -2.2], b: [-327.1, 1.8], ring: [[-310.6, -2.2], [-327.1, 1.8], [-325.2, 9.5], [-325.0, 10.2], [-321.1, 9.2], [-308.6, 6.1]],
    eave: 13.0, wall: W, plinth: { y: 0.8, c: '#7d858a', stone: true },
    bands: [{ y0: 0.8, y1: 3.0, c: gyp, s0: 3.2, s1: 7.6 }],
    openings: [
      ...[4.2, 6.6, 10.0, 13.4].map((s): Opening => ({ kind: 'win', s, w: 1.1, y0: 1.0, h: 1.2, col: '#efefea', frame: wf, shutter: 0.8 })),
      { kind: 'door', s: 1.6, w: 0.85, y0: 0.05, h: 2.4, col: '#f3f3ef', fill: 'glass', cols: 1, rows: 3, frame: wf },
      ...[2.0, 5.4, 8.8, 12.2, 15.2].flatMap((s) => [3.8, 6.6, 9.4].map((y0): Opening => ({ kind: 'french', s, w: 1.1, y0, h: 2.0, col: '#efefea', frame: wf, shutter: 0.5 }))),
    ],
    balconies: [3.6, 6.4, 9.2].map((y) => ({ s0: 3.2, s1: 10.4, y, d: 1.1, rail: '#f2f2ee', edge: '#ecebe6', front: '#f6f6f2', solid: 0.4 })),
  });
  void h557;
  // ---- w376995272 (south front, s from the west) ----
  const gran = mats.tiles('#9a9ca0', 0.8);
  const o272: Opening[] = [
    ...[17.4, 18.8].map((s): Opening => ({ kind: 'door', s, w: 1.0, y0: 0.05, h: 2.5, col: '#e8eaea', fill: 'glass', cols: 2, rows: 3, frame: { c: '#f2f2ee', w: 0.08 } })),
    { kind: 'door', s: 21.8, w: 1.2, y0: 0.05, h: 2.6, col: '#e8eaea', fill: 'glass', cols: 1, rows: 2, frame: { c: '#f2f2ee', w: 0.1 } },
    { kind: 'win', s: 21.8, w: 1.2, y0: 2.0, h: 0.8, col: '#efefea', frame: wf, shutter: 0.95 },
  ];
  for (const s of [2.0, 4.8, 7.6, 10.4, 13.2, 24.0]) o272.push({ kind: 'win', s, w: 1.6, y0: 0.4, h: 2.0, col: '#8e9ca6', cols: 2, rows: 1, frame: { c: '#f2f2ee', w: 0.08 } });
  for (let s = 2.0; s < 25; s += 3.0) for (const y0 of [3.8, 6.6, 9.4, 12.2]) o272.push({ kind: 'win', s, w: 1.3, y0, h: 1.3, col: '#efefea', frame: wf, shutter: 0.6 });
  house(cb, {
    a: [-321.3, -73.1], b: [-296.9, -79.7], ring: [[-321.3, -73.1], [-296.9, -79.7], [-300.2, -92.0], [-300.5, -93.2], [-310.2, -90.8], [-309.1, -86.6], [-313.0, -85.6], [-312.1, -82.4], [-313.7, -82.0], [-322.9, -79.6]],
    eave: 15.0, wall: mats.plaster('#f0d070'), base: { y: 3.0, m: gran, uv: 0.8 }, plinth: { y: 0.05, c: '#6a6c70' }, openings: o272,
  });
  cb.b.setUV(gran, 0.8);
  // ---- Arriaga 35-B: a piece behind Arriaga 35's west front ----
  const r205: P[] = [[-313.0, -62.1], [-315.5, -61.5], [-316.3, -64.3], [-313.7, -65.0]];
  cb.mass(paintMat('#f6f6f2', 0.9, 0), insetRing(r205, 0.3), cb.ground(r205[0]) - 0.5, cb.ground(r205[0]) + 11.6);
  // ---- the arcade block's north part (west front, s from the north) ----
  const ga = '#4a8a5a';
  const oa: Opening[] = [];
  for (const s of [4.0, 8.0, 12.0]) oa.push({ kind: 'win', s, w: 3.2, y0: 0.6, h: 2.4, col: '#5a6a60', cols: 3, rows: 2, frame: { c: '#2f5a3e', w: 0.06 } });
  for (let s = 2.6; s < 16; s += 3.0) for (const y0 of [4.0, 7.0, 9.8]) oa.push({ kind: 'win', s, w: 1.1, y0, h: 1.3, col: '#efefea', fill: 'iron', frame: { c: '#f2f2ee', w: 0.1 } });
  const ha = house(cb, {
    a: [-11.5, -323.5], b: [-7.3, -307.7], ring: [[-11.5, -323.5], [-7.3, -307.7], [14.5, -313.4], [14.2, -314.7], [10.4, -313.7], [9.8, -316.2], [13.5, -317.1], [12.6, -320.4], [9.1, -319.5], [8.3, -322.3], [11.9, -323.2], [11.3, -325.6], [7.8, -324.6], [7.2, -327.2], [10.6, -328.1], [10.3, -329.2]],
    eave: 12.6, wall: mats.plaster('#f0c070'), base: { y: 3.2, m: mats.plaster('#f4f2ec') }, plinth: { y: 0.1, c: '#3a5a42' }, openings: oa,
  });
  for (const s of [2.0, 6.0, 10.0, 14.0]) cb.geo(paintMat(ga, 0.5, 0.1), new THREE.CylinderGeometry(0.22, 0.22, 3.2, 12), ha.F, s, 0.5, ha.g + 1.6);
  cb.box(paintMat('#e2dccc', 0.5, 0.1), ha.F, 0, 1.4, -0.02, 0.15, ha.g, ha.g + 12.6);
  for (let i = 0; i < 3; i++) cb.box(paintMat('#3a6a4a', 0.6, 0), ha.F, 2.6, 14.0, 0.15 * i, 0.15 * i + 0.15, ha.g, ha.g + 0.6 - i * 0.2);
  cb.box(paintMat('#f2f2ee', 0.8, 0), ha.F, 1.4, ha.L, 0, 0.8, ha.g + 3.2, ha.g + 3.45);
  // ---- Exército 44 (west front, s from the north) ----
  const latt = textTex(32, 32, (x) => { x.fillStyle = '#3a2a20'; x.fillRect(0, 0, 32, 32); x.strokeStyle = '#6a4a30'; x.lineWidth = 3; for (let i = -32; i < 64; i += 8) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i + 32, 32); x.stroke(); x.beginPath(); x.moveTo(i + 32, 0); x.lineTo(i, 32); x.stroke(); } });
  const h44 = house(cb, {
    a: [-75.3, -316.8], b: [-71.7, -303.0], ring: [[-75.3, -316.8], [-71.7, -303.0], [-61.1, -305.8], [-64.8, -319.7]],
    eave: 12.0, wall: mats.weathered('#f2f2ee'), wallUV: 1.5, plinth: { y: 0.9, c: '#a9adb0' },
    openings: [
      ...[2.0, 4.4].map((s): Opening => ({ kind: 'win', s, w: 1.2, y0: 1.0, h: 1.2, col: '#efefea', frame: wf, shutter: 0.8 })),
      { kind: 'door', s: 6.8, w: 0.9, y0: 0.05, h: 2.4, col: '#1d1e20', fill: 'iron', frame: { c: '#d8d6cf', w: 0.12 } },
      ...[2.4, 5.6, 8.6, 11.6].flatMap((s) => [4.0, 6.8, 9.6].map((y0): Opening => ({ kind: 'win', s, w: 1.3, y0, h: 1.3, col: '#efefea', frame: wf, shutter: 0.6 }))),
    ],
  });
  for (const [s, w] of [[9.2, 1.6], [12.4, 1.6]] as const) cb.plane(latt, h44.F, s, 0.03, h44.g + 1.6, w, 1.2);
  cb.box(paintMat('#f2f2ee', 0.9, 0), h44.F, 0, h44.L, 0, 0.9, h44.g + 3.0, h44.g + 3.3);
  // ---- Exército 26 (south front) and José Guimarães 41 (east front): derelict ----
  const peel = mats.weathered('#ecebe6');
  const brk = (s: number, w: number): Opening => ({ kind: 'win', s, w, y0: 0.4, h: 2.0, col: '#8a8478', fill: 'panels', frame: { c: '#d8d0bc', w: 0.2, stone: true }, arch: 0.3 });
  for (const [a, b, ring, ops] of [
    [[-218.6, -234.0], [-210.1, -236.3], [[-218.6, -234.0], [-210.1, -236.3], [-211.5, -241.7], [-211.9, -243.2], [-220.5, -240.8]], [brk(3.6, 1.4), brk(7.4, 1.0)]],
    [[-196.2, -245.8], [-197.9, -251.9], [[-196.2, -245.8], [-197.9, -251.9], [-205.5, -249.9], [-203.9, -243.7]], [brk(1.6, 1.3), { kind: 'win', s: 4.6, w: 0.9, y0: 0.9, h: 1.3, col: '#5a3a22', fill: 'iron', frame: { c: '#d8d0bc', w: 0.16 } } as Opening]],
  ] as [P, P, P[], Opening[]][]) {
    const h = house(cb, { a, b, ring, eave: 3.8, parapet: 4.3, wall: peel, wallUV: 3, plinth: { y: 0.3, c: '#c9c4b8' }, cornice: '#d8d6cf', openings: ops });
    for (let s = 0.8; s < h.L - 0.8; s += 1.6) cb.box(paintMat('#d8d2c4', 0.85, 0), h.F, s, s + 1.0, 0, 0.05, h.g + 3.9, h.g + 4.2);
  }
  // ---- w376222514 (west front, s from the north) ----
  const h514 = house(cb, {
    a: [-286.8, -160.5], b: [-284.8, -153.1], ring: [[-286.8, -160.5], [-284.8, -153.1], [-272.5, -156.6], [-273.2, -158.9], [-275.5, -158.3], [-276.8, -163.3]],
    eave: 7.0, wall: W, plinth: { y: 0.3, c: '#d6d3cb' },
    openings: [
      { kind: 'door', s: 1.4, w: 0.8, y0: 0.05, h: 2.3, col: '#f3f3ef', fill: 'panels', frame: wf },
      { kind: 'win', s: 4.4, w: 1.2, y0: 1.0, h: 1.2, col: '#efefea', frame: wf, shutter: 0.9 },
      ...[1.6, 4.4, 6.6].map((s): Opening => ({ kind: 'win', s, w: 1.1, y0: 4.0, h: 1.2, col: '#efefea', frame: wf, shutter: 0.6 })),
    ],
  });
  cb.box(paintMat('#b9bcc0', 0.5, 0.1), h514.F, 0.1, 0.6, -0.02, 0.08, h514.g, h514.g + 7.0);
  cb.plane(textTex(16, 16, (x) => { x.fillStyle = '#c87a6a'; x.fillRect(0, 0, 16, 16); x.fillStyle = '#f2e8e0'; x.fillRect(3, 3, 4, 4); x.fillRect(9, 9, 4, 4); x.fillRect(9, 3, 4, 4); x.fillRect(3, 9, 4, 4); }), h514.F, 2.6, 0.02, h514.g + 4.6, 1.0, 1.0);
  // ---- w376222523 (east front, s from the south) ----
  const bg = '#8ab0c8';
  const h523 = house(cb, {
    a: [-249.7, -191.6], b: [-252.3, -200.9], ring: [[-249.7, -191.6], [-252.3, -200.9], [-260.0, -198.8], [-257.4, -189.6]],
    eave: 4.0, parapet: 4.6, wall: W, plinth: { y: 0.3, c: bg }, cornice: '#ecebe6',
    bands: [{ y0: 3.0, y1: 3.15, c: bg, p: 0.03 }, { y0: 3.7, y1: 3.85, c: bg, p: 0.03 }],
    openings: [
      { kind: 'door2', s: 2.0, w: 2.4, y0: 0.05, h: 2.4, col: '#f2f2ee', fill: 'panels', frame: { c: bg, w: 0.1 } },
      { kind: 'door2', s: 4.6, w: 1.1, y0: 0.05, h: 2.4, col: '#f2f2ee', fill: 'glass', cols: 2, rows: 3, frame: { c: bg, w: 0.14 } },
      { kind: 'door', s: 7.4, w: 1.4, y0: 0.05, h: 2.3, col: '#f2f2ee', fill: 'iron', frame: { c: bg, w: 0.1 } },
    ],
  });
  cb.box(paintMat('#c81a1a', 0.5, 0.2), h523.F, 5.7, 6.0, 0, 0.15, h523.g + 1.2, h523.g + 1.5);
  // ---- w376217307 (west front, s from the north) ----
  const h307 = house(cb, {
    a: [-164.9, -277.6], b: [-163.6, -273.2], ring: [[-164.9, -277.6], [-163.6, -273.2], [-153.0, -275.8], [-154.1, -280.2]],
    eave: 9.6, wall: W, plinth: { y: 0.2, c: '#d6d3cb' },
    openings: [
      { kind: 'door2', s: 1.7, w: 2.8, y0: 0.05, h: 2.6, col: '#c9ccce', fill: 'glass', cols: 4, rows: 2, frame: { c: '#9a9ea0', w: 0.06 } },
      { kind: 'win', s: 1.7, w: 2.8, y0: 2.7, h: 0.5, col: '#c9ccce', cols: 3, rows: 1, frame: { c: '#9a9ea0', w: 0.06 } },
      { kind: 'door', s: 3.9, w: 0.75, y0: 0.05, h: 3.2, col: '#c9ccce', fill: 'glass', cols: 1, rows: 3, frame: { c: '#9a9ea0', w: 0.06 } },
      ...[1.4, 3.6].flatMap((s) => [4.4, 7.2].map((y0): Opening => ({ kind: 'win', s, w: 1.1, y0, h: 1.2, col: '#efefea', frame: wf, shutter: 0.6 }))),
    ],
  });
  cb.box(paintMat('#f2f2ee', 0.9, 0), h307.F, 0, h307.L, 0, 0.9, h307.g + 3.4, h307.g + 3.7);
  // ---- António Passos 19 (east front, s from the south) ----
  const dkt = mats.tiles('#5c6064', 0.5);
  house(cb, {
    a: [-77.9, 307.9], b: [-80.2, 299.7], ring: [[-77.9, 307.9], [-80.2, 299.7], [-92.1, 302.7], [-91.9, 303.3], [-91.0, 306.6], [-92.3, 306.9], [-92.1, 307.9], [-91.4, 307.8], [-90.6, 310.9]],
    eave: 12.6, wall: dkt, wallUV: 0.5, plinth: { y: 0.3, c: '#3a3c3e' },
    openings: [
      { kind: 'win', s: 2.0, w: 1.4, y0: 1.0, h: 1.3, col: '#3a3c3e', fill: 'louvres', frame: { c: '#2c2e30', w: 0.05 } },
      { kind: 'door', s: 4.2, w: 0.9, y0: 0.05, h: 2.4, col: '#e8eaea', fill: 'glass', cols: 1, rows: 1, frame: { c: '#2c2e30', w: 0.05 } },
      { kind: 'win', s: 6.4, w: 1.4, y0: 1.0, h: 1.3, col: '#3a3c3e', fill: 'louvres', frame: { c: '#2c2e30', w: 0.05 } },
      ...[2.0, 6.0].flatMap((s) => [3.8, 6.6, 9.4].map((y0): Opening => ({ kind: 'french', s, w: 1.6, y0, h: 2.1, col: '#3a4048', frame: { c: '#2c2e30', w: 0.05 } }))),
    ],
    balconies: [3.6, 6.4, 9.2].map((y) => ({ s0: 4.6, s1: 8.0, y, d: 0.8, rail: '#c9d8e0', edge: '#3a3c3e', glass: true })),
  });
  // ---- Jornal 10 (north front, s from the east) ----
  const h10 = house(cb, {
    a: [141.9, 278.1], b: [121.1, 283.6], ring: [[141.9, 278.1], [121.1, 283.6], [125.6, 300.5], [146.4, 295.0]],
    eave: 4.6, wall: mats.weathered('#d8b468'), wallUV: 2.5, plinth: { y: 0.3, c: '#a88a58' },
    openings: [{ kind: 'door2', s: 16.2, w: 1.4, y0: 0.05, h: 2.5, col: '#8a7a64', fill: 'panels', frame: { c: '#b8583a', w: 0.2 }, arch: 0.4 }],
  });
  const rub = new THREE.MeshStandardMaterial({ roughness: 0.95, map: (() => { const t = textTex(64, 32, (x) => { x.clearRect(0, 0, 64, 32); for (let i = 0; i < 30; i++) { x.fillStyle = ['#8a6a4a', '#a8865a', '#6a5a4a'][i % 3]; x.fillRect(Math.random() * 60, Math.random() * 28, 5 + Math.random() * 6, 3 + Math.random() * 3); } }); return t; })(), transparent: true });
  cb.plane(rub.map!, h10.F, 18.6, 0.02, h10.g + 1.0, 3.2, 1.4, { transparent: true });
}

const mod: RefModule = {
  name: 'desporto-europa-exercito-44',
  ids: [376995226, 376977557, 376995272, 376995205, 376092887, 376092906, 376217321, 376217323, 376222514, 376222523, 376217307, 377307036, 264644488],
  build,
};
export default mod;
