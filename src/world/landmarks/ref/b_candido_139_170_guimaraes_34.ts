// Rua Almirante Cândido dos Reis 24 / 139 / 170 and the prédio w281810271, Rua António Capa 51 / 60 and the prédio
// w294804078, Rua Dr. José Guimarães 34 / 34-A, from Diogo's photos (Street View 2026-05 / 2024-09), on the align.json
// fronts. Openings in the order the photos show them.
//  - Cândido 170 (281810265), west front (s from the north): an old peeling garden wall with a grey door, greenery
//    behind.
//  - w281810271, east front (s from the south): cream, two storeys, yellow pilaster strips: roller windows; a long
//    balcony slab with railings upstairs.
//  - w294804078, east front (s from the south): white with grey frames under a frieze of yellow-and-blue floral
//    azulejos: the white door, the window behind brown louvres in a stone frame, the white door "33" under a transom;
//    a lantern.
//  - Cândido 139 (281803684), east front (s from the south): pale yellow with grey frames: roller windows; balconies
//    railed with green horizontal bars upstairs.
//  - António Capa 60 (294799097), west front (s from the north): white over dark marble, outlined in green: the grille
//    door, a roller window.
//  - José Guimarães 34 (281803686), west front (s from the north): pale yellow with grey frames, roller windows,
//    green-barred balconies. 34-A (377003267): grey-blue with pink-white trims: the grille door, the garage door.
//  - António Capa 51 (282030017), east front (s from the south): cream with pale yellow panels: roller windows in dark
//    frames; a balcony slab upstairs.
//  - Cândido 24 (285193139), west front (s from the north): white: a window, the door "30A", a window; balconies above.
import * as THREE from 'three';
import { type Fr, paintMat, textTex } from './kit';
import type { CB } from './kit';
import type { RefModule } from './index';
import { house, mats, type Opening } from './facade';

function build(cb: CB) {
  const W = mats.plaster('#f6f6f2'), gr = '#8f9496', grey = { c: gr, w: 0.24 }, wf = { c: '#ecebe6', w: 0.08 }, stone = { c: '#d8d6cf', w: 0.16, stone: true };
  const yel = mats.plaster('#f0d890');
  const greenBars = (F: Fr, g: number, s0: number, s1: number, y: number) => {
    cb.box(paintMat('#f2f2ee', 0.7, 0), F, s0, s1, 0, 0.9, g + y, g + y + 0.2);
    for (const dy of [0.45, 0.75, 1.05]) cb.box(paintMat('#2f6a4a', 0.5, 0.3), F, s0, s1, 0.85, 0.9, g + y + dy, g + y + dy + 0.05);
    for (const s of [s0, s1 - 0.05]) cb.box(paintMat('#2f6a4a', 0.5, 0.3), F, s, s + 0.05, 0.85, 0.9, g + y + 0.2, g + y + 1.1);
  };
  // ---- Cândido 170 (west front, s from the north) ----
  house(cb, {
    a: [-145.6, -209.6], b: [-144.2, -204.6], ring: [[-145.6, -209.6], [-144.2, -204.6], [-136.2, -206.8], [-136.1, -206.6], [-132.6, -207.6], [-132.4, -206.9], [-131.5, -207.2], [-133.4, -214.5], [-134.4, -218.4], [-138.6, -217.2], [-137.1, -212.0]],
    eave: 3.2, wall: mats.weathered('#e8e6e0'), wallUV: 2.5, plinth: { y: 0.3, c: '#b9b6ae' },
    openings: [{ kind: 'door', s: 2.4, w: 0.75, y0: 0.05, h: 2.4, col: '#a9adb0', fill: 'glass', cols: 1, rows: 1, frame: wf }],
  });
  // ---- w281810271 (east front, s from the south) ----
  const c271 = mats.plaster('#efe6cc');
  house(cb, {
    a: [-121.5, -210.6], b: [-124.6, -221.9], ring: [[-121.5, -210.6], [-124.6, -221.9], [-134.5, -218.9], [-134.4, -218.4], [-133.4, -214.5], [-130.4, -215.3], [-128.5, -208.7], [-127.9, -208.8]],
    eave: 6.6, wall: c271, plinth: { y: 0.4, c: '#d6cdb4' },
    bands: [{ y0: 0, y1: 6.6, c: '#e8c04a', s0: 0.1, s1: 0.3 }, { y0: 0, y1: 6.6, c: '#e8c04a', s0: 11.4, s1: 11.6 }],
    openings: [
      ...[3.6, 5.6, 7.5, 10.2].map((s): Opening => ({ kind: 'win', s, w: 1.0, y0: 1.0, h: 1.2, col: '#efefea', frame: wf, shutter: 0.95 })),
      ...[3.6, 5.6, 7.4, 8.6, 10.2].map((s): Opening => ({ kind: 'french', s, w: 0.9, y0: 3.4, h: 2.0, col: '#efefea', frame: wf, shutter: 0.6 })),
    ],
    balconies: [{ s0: 1.0, s1: 11.0, y: 3.3, d: 0.9, rail: '#2c2f31', edge: '#efe6cc', front: '#efe6cc', solid: 0.3 }],
  });
  // ---- w294804078 (east front, s from the south) ----
  const h078 = house(cb, {
    a: [-63.4, -240.0], b: [-65.0, -246.0], ring: [[-63.4, -240.0], [-65.0, -246.0], [-73.9, -243.6], [-72.4, -237.7], [-70.7, -238.1]],
    eave: 3.6, parapet: 4.4, wall: W, plinth: { y: 0.4, c: '#d6d3cb' },
    openings: [
      { kind: 'door', s: 1.2, w: 0.75, y0: 0.05, h: 2.3, col: '#f3f3ef', fill: 'glass', cols: 1, rows: 2, frame: grey },
      { kind: 'win', s: 2.7, w: 0.85, y0: 0.9, h: 1.4, col: '#6a4a2a', fill: 'louvres', frame: stone, arch: 0.2 },
      { kind: 'door', s: 4.5, w: 0.8, y0: 0.05, h: 2.4, col: '#f3f3ef', fill: 'panels', frame: stone },
      { kind: 'win', s: 4.5, w: 0.8, y0: 2.55, h: 0.35, col: '#efefea', frame: stone },
    ],
  });
  cb.plane(textTex(256, 32, (x) => { x.fillStyle = '#f0d860'; x.fillRect(0, 0, 256, 32); x.strokeStyle = '#2f5a9a'; x.lineWidth = 3; for (let i = 0; i < 8; i++) { x.beginPath(); x.moveTo(i * 32, 24); x.bezierCurveTo(i * 32 + 8, 4, i * 32 + 24, 4, i * 32 + 32, 24); x.stroke(); x.fillStyle = '#c8402a'; x.beginPath(); x.arc(i * 32 + 16, 14, 4, 0, 7); x.fill(); } }), h078.F, 3.0, 0.02, h078.g + 3.95, 4.4, 0.55);
  cb.geo(paintMat('#26282a', 0.5, 0.4), new THREE.BoxGeometry(0.22, 0.38, 0.22), h078.F, 0.5, 0.45, h078.g + 3.0);
  // ---- Cândido 139 (east front, s from the south) ----
  const h139 = house(cb, {
    a: [-150.3, -195.4], b: [-152.7, -204.3], ring: [[-150.3, -195.4], [-152.7, -204.3], [-162.4, -201.7], [-160.6, -195.0], [-158.8, -195.4], [-158.2, -193.2]],
    eave: 9.6, wall: yel, plinth: { y: 0.4, c: '#d6cdb4' },
    openings: [2.7, 4.3, 6.6, 8.2].flatMap((s) => [1.0, 3.9, 6.7].map((y0): Opening => ({ kind: 'win', s, w: 1.0, y0, h: 1.1, col: '#efefea', frame: grey, shutter: 0.9 }))),
  });
  for (const y of [3.0, 5.8]) for (const [s0, s1] of [[1.9, 3.5], [3.6, 5.0]] as const) greenBars(h139.F, h139.g, s0, s1, y);
  // ---- António Capa 60 (west front, s from the north) ----
  const h60 = house(cb, {
    a: [-90.4, -238.7], b: [-89.0, -233.6], ring: [[-90.4, -238.7], [-89.0, -233.6], [-80.5, -235.9], [-82.0, -241.0]],
    eave: 3.4, parapet: 3.8, wall: W, plinth: { y: 0.5, c: '#3f4448', stone: true },
    openings: [
      { kind: 'door', s: 1.3, w: 0.75, y0: 0.05, h: 2.3, col: '#e9ecee', fill: 'bars', frame: wf },
      { kind: 'win', s: 3.0, w: 0.85, y0: 1.0, h: 1.1, col: '#efefea', frame: wf, shutter: 0.95 },
    ],
  });
  for (const [s0, s1, y0, y1] of [[0.05, 0.2, 0.5, 3.7], [h60.L - 0.2, h60.L - 0.05, 0.5, 3.7], [0.05, h60.L - 0.05, 3.55, 3.7], [0.2, h60.L - 0.2, 2.75, 2.85]]) cb.box(paintMat('#2f8a4a', 0.6, 0), h60.F, s0, s1, -0.01, 0.04, h60.g + y0, h60.g + y1);
  // ---- José Guimarães 34 and 34-A (west fronts, s from the north) ----
  const h34 = house(cb, {
    a: [-174.7, -198.4], b: [-171.7, -188.2], ring: [[-174.7, -198.4], [-171.7, -188.2], [-169.6, -188.8], [-168.7, -185.6], [-159.5, -187.1], [-159.4, -186.7], [-159.0, -186.8], [-160.4, -192.0], [-161.9, -191.7], [-162.6, -194.5], [-160.6, -195.0], [-162.4, -201.7], [-163.5, -201.4], [-168.3, -200.1]],
    eave: 9.6, wall: yel, plinth: { y: 0.4, c: '#d6cdb4' },
    openings: [2.0, 4.0, 5.8, 7.9].flatMap((s) => [1.0, 3.9, 6.7].map((y0): Opening => ({ kind: 'win', s, w: 1.0, y0, h: 1.1, col: '#efefea', frame: grey, shutter: 0.9 }))),
  });
  for (const y of [3.0, 5.8]) for (const [s0, s1] of [[1.5, 4.5], [5.3, 9.5]] as const) greenBars(h34.F, h34.g, s0, s1, y);
  house(cb, {
    a: [-171.7, -188.2], b: [-170.8, -185.0], ring: [[-171.7, -188.2], [-170.8, -185.0], [-168.7, -185.6], [-169.6, -188.8]],
    eave: 6.5, wall: mats.plaster('#c4ccd8'), plinth: { y: 0.6, c: '#e8c8c4' },
    openings: [
      { kind: 'door', s: 0.7, w: 0.7, y0: 0.05, h: 2.3, col: '#c9ccce', fill: 'bars', frame: { c: '#f0dcd8', w: 0.14 } },
      { kind: 'door2', s: 2.3, w: 1.5, y0: 0.05, h: 2.3, col: '#c9ccce', fill: 'panels', frame: { c: '#f0dcd8', w: 0.14 } },
      { kind: 'win', s: 1.6, w: 1.4, y0: 3.8, h: 1.2, col: '#efefea', frame: wf, shutter: 0.6 },
    ],
  });
  // ---- António Capa 51 (east front, s from the south) ----
  const h51 = house(cb, {
    a: [-96.7, -230.8], b: [-99.1, -239.3], ring: [[-96.7, -230.8], [-99.1, -239.3], [-105.9, -237.5], [-104.5, -231.9], [-108.2, -230.9], [-107.5, -227.9], [-99.4, -230.1]],
    eave: 9.0, wall: mats.plaster('#efe6c4'), plinth: { y: 0.4, c: '#d6cdb4' },
    openings: [
      ...[3.3, 5.0].map((s): Opening => ({ kind: 'win', s, w: 1.0, y0: 1.0, h: 1.2, col: '#efefea', frame: { c: '#3a3c3e', w: 0.06 }, shutter: 0.9 })),
      ...[3.3, 5.0].flatMap((s) => [3.6, 6.4].map((y0): Opening => ({ kind: 'win', s, w: 1.1, y0, h: 1.3, col: '#efefea', frame: { c: '#3a3c3e', w: 0.06 }, shutter: 0.5 }))),
    ],
  });
  for (const [s0, s1] of [[2.6, 4.0], [4.3, 5.7]] as const) cb.box(mats.plaster('#f6f6f2'), h51.F, s0, s1, -0.005, 0.01, h51.g + 0.5, h51.g + 2.7);
  cb.box(paintMat('#f3f2ee', 0.7, 0), h51.F, 0, h51.L, 0, 0.9, h51.g + 3.0, h51.g + 3.3);
  // ---- Cândido 24 (west front, s from the north) ----
  house(cb, {
    a: [-21.0, 250.4], b: [-19.7, 255.3], ring: [[-21.0, 250.4], [-19.7, 255.3], [-10.3, 252.8], [-11.6, 248.0]],
    eave: 6.6, wall: W, plinth: { y: 0.4, c: '#d6d3cb' },
    openings: [
      { kind: 'win', s: 1.2, w: 0.9, y0: 1.0, h: 1.1, col: '#efefea', cols: 2, rows: 1, frame: { c: '#5c6164', w: 0.08 } },
      { kind: 'door', s: 2.8, w: 0.8, y0: 0.05, h: 2.3, col: '#f3f3ef', fill: 'glass', cols: 1, rows: 3, frame: { c: '#5c6164', w: 0.08 } },
      { kind: 'win', s: 4.3, w: 0.9, y0: 1.0, h: 1.1, col: '#efefea', cols: 2, rows: 1, frame: { c: '#5c6164', w: 0.08 } },
      ...[1.4, 4.0].map((s): Opening => ({ kind: 'french', s, w: 1.0, y0: 3.4, h: 2.0, col: '#efefea', frame: wf, shutter: 0.5 })),
    ],
    balconies: [{ s0: 0.2, s1: 2.6, y: 3.3, d: 0.9, rail: '#9aa0a3', edge: '#ecebe6' }, { s0: 2.9, s1: 5.0, y: 3.3, d: 0.9, rail: '#2c2f31', edge: '#e8c04a', front: '#e8c04a', solid: 0.5 }],
  });
}

const mod: RefModule = { name: 'candido-139-170-guimaraes-34', ids: [281810265, 281810271, 294804078, 281803684, 294799097, 281803686, 377003267, 282030017, 285193139], build };
export default mod;
