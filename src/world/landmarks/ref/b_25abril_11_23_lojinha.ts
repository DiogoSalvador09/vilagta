// Rua 25 de Abril 11 - 23 (odd side), A Lojinha II and Rua Doutor António Passos 30, Rua Almirante Cândido dos Reis 30,
// from Diogo's photos (Street View 2024-09 / 2026-05), on the align.json fronts. Openings in the order the photos show.
// The 25 de Abril fronts face north (s from the east).
//  - 25 de Abril 11 (OSM 287860087): white, grey frames: the window behind brown louvres, the wooden glazed door.
//  - 25 de Abril 15 (287860090): white below, two roller windows and the white door; a pale yellow first floor with a
//    balcony of green horizontal bars.
//  - 25 de Abril 17 (287860092): white single storey over a blue base, a crested parapet: the grille door, the window.
//  - 25 de Abril 19 (287860093): white over a blue base under a blue band, pale yellow above: a window, the grille door
//    "19"; windows upstairs.
//  - 25 de Abril 23 (287860097): blue with red frames: the glazed door, a window; French windows with iron balconettes.
//  - A Lojinha II (289693855), west front (s from the north): white over a stone plinth: a window, a white door, the
//    brown door "32", a window behind a grille. (Its garage photo shows the west end of the António Passos row in front.)
//  - António Passos 30 (289693854), west front (s from the north): white over a stone plinth: the brown door "30", a
//    window behind a grille, the window with wooden louvres.
//  - Cândido 30 (285193151), east front (s from the south): white over a grey plinth: a roller window, a porthole.
import * as THREE from 'three';
import { paintMat, rangeRoof } from './kit';
import type { CB } from './kit';
import type { RefModule } from './index';
import { house, insetRing, mats, type Opening } from './facade';

function build(cb: CB) {
  const W = mats.plaster('#f6f6f2'), gr = '#8f9496', grey = { c: '#8a7f7a', w: 0.24 }, wf = { c: '#ecebe6', w: 0.08 }, stone = { c: '#d8d6cf', w: 0.14, stone: true };
  const blue = '#3f7fbf';
  // ---- 25 de Abril 11 ----
  house(cb, {
    a: [80.6, 215.5], b: [75.1, 216.9], ring: [[80.6, 215.5], [75.1, 216.9], [77.5, 225.9], [82.9, 224.4]],
    eave: 6.8, wall: W, plinth: { y: 0.4, c: '#d6d3cb' },
    openings: [
      { kind: 'win', s: 2.8, w: 0.85, y0: 1.0, h: 1.2, col: '#5a4038', fill: 'louvres', frame: grey },
      { kind: 'door', s: 4.5, w: 0.8, y0: 0.05, h: 2.35, col: '#4a2e20', fill: 'glass', cols: 1, rows: 2, frame: grey },
      { kind: 'win', s: 2.8, w: 1.0, y0: 4.0, h: 1.2, col: '#efefea', frame: wf, shutter: 0.6 },
    ],
  });
  // ---- 25 de Abril 15 ----
  const h15 = house(cb, {
    a: [72.0, 217.8], b: [66.1, 219.3], ring: [[72.0, 217.8], [66.1, 219.3], [68.0, 227.2], [73.9, 225.6]],
    eave: 6.2, wall: W, plinth: { y: 0.2, c: '#e2dfd8' },
    openings: [
      { kind: 'win', s: 2.8, w: 1.0, y0: 0.9, h: 1.2, col: '#efefea', frame: wf, shutter: 0.95 },
      { kind: 'win', s: 4.2, w: 1.0, y0: 0.9, h: 1.2, col: '#efefea', frame: wf, shutter: 0.95 },
      { kind: 'door', s: 5.3, w: 0.75, y0: 0.05, h: 2.3, col: '#f3f3ef', fill: 'panels', frame: wf },
      { kind: 'french', s: 3.5, w: 1.6, y0: 3.4, h: 2.0, col: '#efefea', frame: wf, shutter: 0.6 },
    ],
  });
  cb.box(mats.plaster('#f0dca0'), h15.F, 1.3, 6.0, 0, 0.9, h15.g + 3.0, h15.g + 3.3);
  for (const y of [3.7, 4.1, 4.5, 4.9]) cb.box(paintMat('#2f4a3a', 0.5, 0.3), h15.F, 1.3, 6.0, 0.85, 0.9, h15.g + y, h15.g + y + 0.05);
  cb.box(mats.plaster('#f0dca0'), h15.F, 1.3, 6.0, -0.005, 0.01, h15.g + 3.3, h15.g + 6.2);
  // ---- 25 de Abril 17 ----
  const h17 = house(cb, {
    a: [66.1, 219.3], b: [63.2, 220.1], ring: [[66.1, 219.3], [63.2, 220.1], [65.2, 228.0], [68.0, 227.2]],
    eave: 3.3, parapet: 3.8, wall: W, plinth: { y: 0.6, c: blue },
    openings: [
      { kind: 'door', s: 1.0, w: 0.7, y0: 0.05, h: 2.3, col: '#c9ccce', fill: 'iron', frame: wf },
      { kind: 'win', s: 2.3, w: 0.7, y0: 1.0, h: 1.1, col: '#efefea', frame: wf, shutter: 0.9 },
    ],
  });
  cb.geo(W, new THREE.ShapeGeometry(new THREE.Shape([new THREE.Vector2(-0.6, 0), new THREE.Vector2(0.6, 0), new THREE.Vector2(0, 0.45)])), h17.F, 1.5, 0.02, h17.g + 3.8);
  // ---- 25 de Abril 19 ----
  house(cb, {
    a: [63.2, 220.1], b: [58.2, 221.4], ring: [[63.2, 220.1], [58.2, 221.4], [60.2, 229.0], [65.1, 227.7]],
    eave: 5.8, wall: mats.plaster('#f0dca0'), base: { y: 2.6, m: W }, plinth: { y: 0.6, c: blue },
    bands: [{ y0: 2.6, y1: 2.75, c: blue, p: 0.02 }],
    openings: [
      { kind: 'win', s: 0.9, w: 0.75, y0: 1.0, h: 1.1, col: '#efefea', cols: 2, rows: 2, frame: wf },
      { kind: 'door', s: 3.0, w: 0.85, y0: 0.05, h: 2.35, col: '#f3f3ef', fill: 'iron', frame: wf },
      ...[0.9, 3.0].map((s): Opening => ({ kind: 'win', s, w: 0.8, y0: 3.6, h: 1.2, col: '#efefea', frame: wf, shutter: 0.8 })),
    ],
  });
  // ---- 25 de Abril 23 ----
  const red = { c: '#d02a2a', w: 0.12 };
  house(cb, {
    a: [53.7, 222.7], b: [50.3, 223.7], ring: [[53.7, 222.7], [50.3, 223.7], [52.1, 230.4], [55.5, 229.5]],
    eave: 7.0, wall: mats.plaster('#2f6ab0'), plinth: { y: 0.2, c: '#24508a' },
    openings: [
      { kind: 'door', s: 0.9, w: 0.75, y0: 0.05, h: 2.35, col: '#d02a2a', fill: 'glass', cols: 1, rows: 3, frame: red },
      { kind: 'win', s: 2.4, w: 0.8, y0: 1.0, h: 1.2, col: '#efefea', cols: 2, rows: 2, frame: red },
      ...[0.9, 2.4].map((s): Opening => ({ kind: 'french', s, w: 0.8, y0: 3.4, h: 2.1, col: '#efefea', cols: 2, rows: 3, frame: red })),
    ],
    balconies: [0.9, 2.4].map((s) => ({ s0: s - 0.55, s1: s + 0.55, y: 3.35, d: 0.35, rail: '#1d1e20', edge: '#ecebe6' })),
  });
  // ---- A Lojinha II ----
  const ringL: [number, number][] = [[-88.2, 204.2], [-86.8, 209.0], [-89.8, 209.8], [-96.3, 211.5], [-97.7, 206.8]];
  const nL = house(cb, {
    a: [-97.7, 206.8], b: [-96.3, 211.5], ring: ringL, mass: false, roof: false, eave: 6.0, wall: W, plinth: { y: 0.5, c: '#d6d0c2', stone: true },
    openings: [
      { kind: 'win', s: 0.8, w: 0.55, y0: 1.0, h: 1.1, col: '#efefea', cols: 2, rows: 2, frame: stone },
      { kind: 'door', s: 1.9, w: 0.75, y0: 0.05, h: 2.3, col: '#f3f3ef', fill: 'panels', frame: wf },
      { kind: 'door', s: 3.2, w: 0.85, y0: 0.05, h: 2.35, col: '#4a2e20', fill: 'panels', frame: wf },
      { kind: 'win', s: 4.3, w: 0.8, y0: 1.0, h: 1.1, col: '#efefea', fill: 'iron', frame: stone },
      { kind: 'win', s: 1.4, w: 0.8, y0: 4.0, h: 1.1, col: '#efefea', cols: 2, rows: 2, frame: stone },
    ],
  });
  cb.mass(paintMat('#e3ded2', 0.9, 0), insetRing(ringL, 0.3), nL.g - 0.5, nL.g + 6.0);
  // ---- António Passos 30 (west front, s from the north) ----
  house(cb, {
    a: [-96.3, 211.5], b: [-95.1, 215.7], ring: [[-96.3, 211.5], [-95.1, 215.7], [-88.7, 214.0], [-89.8, 209.8]],
    eave: 3.4, parapet: 3.9, wall: W, plinth: { y: 0.5, c: '#d6d0c2', stone: true }, cornice: '#ecebe6',
    openings: [
      { kind: 'door', s: 0.8, w: 0.8, y0: 0.05, h: 2.35, col: '#4a2e20', fill: 'panels', frame: wf },
      { kind: 'win', s: 2.4, w: 0.8, y0: 1.0, h: 1.1, col: '#efefea', fill: 'iron', frame: stone },
      { kind: 'win', s: 3.7, w: 0.7, y0: 1.0, h: 1.1, col: '#a8844a', fill: 'louvres', frame: wf },
    ],
  });
  // ---- Cândido 30 (east front, s from the south) ----
  const h30 = house(cb, {
    a: [-17.7, 233.8], b: [-18.8, 229.7], ring: [[-17.7, 233.8], [-18.8, 229.7], [-20.9, 230.3], [-21.1, 229.3], [-25.4, 230.4], [-23.9, 235.6]],
    eave: 3.4, wall: W, plinth: { y: 0.5, c: gr }, roof: false,
    openings: [{ kind: 'win', s: 1.7, w: 0.75, y0: 1.0, h: 1.0, col: '#efefea', frame: wf, shutter: 0.95 }],
  });
  cb.geo(paintMat('#d8d6cf', 0.6, 0), new THREE.TorusGeometry(0.3, 0.07, 6, 20), h30.F, 3.2, 0.02, h30.g + 1.7);
  cb.geo(new THREE.MeshStandardMaterial({ color: '#2c3034', roughness: 0.2, metalness: 0.3 }), new THREE.CircleGeometry(0.28, 20), h30.F, 3.2, 0.0, h30.g + 1.7);
  rangeRoof(cb, h30.F, h30.L, 5.5, h30.g + 3.4, 1.2, 0.2, '#b5654a');
}

const mod: RefModule = { name: '25abril-11-23-lojinha', ids: [287860087, 287860090, 287860092, 287860093, 287860097, 289693855, 289693854, 285193151], build };
export default mod;
