// Rua 25 de Abril 7 / 9 / 13 / 21 / 25 / 27 (odd side) and Rua Doutor António Passos 28, from Diogo's photos (Street View
// 2024-09 / 2026-05), on the align.json fronts. The 25 de Abril fronts face north (s from the east).
//  - 7 (OSM 287860084): four storeys, yellow, the ground floor in white bays: tall white panels and windows behind white
//    louvres in turn; louvred French windows with balconettes upstairs.
//  - 9 (287860086): brown-and-orange checker tiles: the white door with an arched light, a wide roller window; a white
//    balcony slab with an iron rail above.
//  - 13 (287860089): white with yellow pilasters and a yellow scrolled frieze: the grille door, the window behind green
//    louvres in a yellow frame.
//  - 21 (287860095): bright yellow with a white band: the red-framed shop glazing, the red-framed glass door; red-framed
//    windows behind iron grilles upstairs.
//  - 25 (287860099): white with yellow pilasters and frames, an azulejo plaque: the glazed white door, the roller window;
//    a balcony with a bellied green railing upstairs.
//  - 27 (287860100): pale yellow, a grey panel round the roller window, the white door.
//  - António Passos 28 (289693853), west front (s from the north): white: a roller window, the big white double door.
import * as THREE from 'three';
import { paintMat, textTex } from './kit';
import type { CB } from './kit';
import type { RefModule } from './index';
import { house, mats, type Opening } from './facade';

const rep = (t: THREE.Texture) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };

function build(cb: CB) {
  const W = mats.plaster('#f6f6f2'), wf = { c: '#ecebe6', w: 0.08 };
  // ---- 7 ----
  const ups7: Opening[] = [];
  for (const y0 of [3.6, 6.3, 9.0]) { for (const s of [2.0, 6.0]) ups7.push({ kind: 'french', s, w: 1.0, y0, h: 2.0, col: '#f2f2ee', fill: 'louvres', frame: wf }); ups7.push({ kind: 'win', s: 4.0, w: 0.9, y0: y0 + 0.5, h: 0.6, col: '#f2f2ee', fill: 'louvres', frame: wf }); }
  const h7 = house(cb, {
    a: [92.4, 212.5], b: [84.7, 214.4], ring: [[92.4, 212.5], [84.7, 214.4], [87.0, 223.3], [94.6, 221.3]],
    eave: 11.5, wall: mats.plaster('#e8c050'), plinth: { y: 0.2, c: '#d6b040' },
    openings: [...[2.0, 4.0, 6.0].map((s): Opening => ({ kind: 'win', s, w: 0.8, y0: 1.0, h: 1.1, col: '#f2f2ee', fill: 'louvres', frame: wf })), ...ups7],
    balconies: [3.55, 6.25, 8.95].flatMap((y) => [2.0, 6.0].map((s) => ({ s0: s - 0.7, s1: s + 0.7, y, d: 0.45, rail: '#f2f2ee', edge: '#f2f2ee' }))),
  });
  for (const s of [1.0, 3.0, 5.0, 7.0]) cb.box(paintMat('#f2f2ee', 0.7, 0), h7.F, s - 0.45, s + 0.45, -0.01, 0.04, h7.g + 0.1, h7.g + 2.8);
  // ---- 9 ----
  const checker = new THREE.MeshStandardMaterial({ roughness: 0.3, map: rep(textTex(32, 32, (x) => { x.fillStyle = '#d88a4a'; x.fillRect(0, 0, 32, 32); x.fillStyle = '#a8582e'; x.fillRect(0, 0, 16, 16); x.fillRect(16, 16, 16, 16); })) });
  cb.b.setUV(checker, 0.4);
  const h9 = house(cb, {
    a: [84.7, 214.4], b: [80.6, 215.5], ring: [[84.7, 214.4], [80.6, 215.5], [82.9, 224.4], [87.0, 223.3]],
    eave: 9.0, wall: W, base: { y: 2.9, m: checker, uv: 0.4 }, plinth: { y: 0.05, c: '#5a2e1e' },
    openings: [
      { kind: 'door', s: 1.6, w: 0.8, y0: 0.05, h: 2.3, col: '#f3f3ef', fill: 'glass', cols: 1, rows: 3, frame: wf, arch: 0.2 },
      { kind: 'win', s: 3.0, w: 1.4, y0: 0.9, h: 1.3, col: '#efefea', frame: { c: '#d8d8d4', w: 0.06 }, shutter: 0.95 },
      ...[1.6, 3.0].flatMap((s) => [3.4, 6.2].map((y0): Opening => ({ kind: 'french', s, w: 1.0, y0, h: 2.0, col: '#efefea', frame: wf, shutter: 0.5 }))),
    ],
    balconies: [{ s0: 0.2, s1: 4.1, y: 3.0, d: 1.0, rail: '#2c2f31', edge: '#f2f2ee', front: '#f2f2ee', solid: 0.9 }],
  });
  void h9;
  // ---- 13 ----
  const yel = '#e8c04a';
  const h13 = house(cb, {
    a: [75.1, 216.9], b: [72.0, 217.8], ring: [[75.1, 216.9], [72.0, 217.8], [74.2, 226.7], [77.5, 225.9]],
    eave: 3.4, parapet: 4.2, wall: W, plinth: { y: 0.3, c: '#e2dfd8' },
    bands: [{ y0: 0, y1: 4.2, c: yel, s0: 0.05, s1: 0.3 }, { y0: 0, y1: 4.2, c: yel, s0: 2.93, s1: 3.18 }],
    openings: [
      { kind: 'door', s: 0.95, w: 0.7, y0: 0.05, h: 2.3, col: '#c9ccce', fill: 'iron', frame: { c: yel, w: 0.14 } },
      { kind: 'win', s: 2.2, w: 0.7, y0: 1.0, h: 1.1, col: '#1f5a3e', fill: 'louvres', frame: { c: yel, w: 0.16 } },
    ],
  });
  for (const [s0, s1, y0, y1] of [[0.4, 2.8, 3.35, 3.45], [0.4, 2.8, 4.0, 4.1], [0.4, 0.5, 3.35, 4.1], [2.7, 2.8, 3.35, 4.1]]) cb.box(paintMat(yel, 0.7, 0), h13.F, s0, s1, -0.01, 0.03, h13.g + y0, h13.g + y1);
  // ---- 21 ----
  const red = { c: '#d02a2a', w: 0.14 };
  house(cb, {
    a: [58.2, 221.4], b: [53.7, 222.7], ring: [[58.2, 221.4], [53.7, 222.7], [55.5, 229.5], [55.7, 230.3], [60.2, 229.0]],
    eave: 9.4, wall: mats.plaster('#f2c818'), plinth: { y: 0.2, c: '#d6aa10' }, bands: [{ y0: 2.9, y1: 3.4, c: '#f3f2ee', p: 0.02 }],
    openings: [
      { kind: 'win', s: 1.6, w: 2.4, y0: 0.4, h: 2.1, col: '#e9ecee', cols: 4, rows: 2, frame: red },
      { kind: 'door', s: 3.6, w: 0.9, y0: 0.05, h: 2.5, col: '#e9ecee', fill: 'glass', cols: 1, rows: 3, frame: red },
      ...[1.0, 2.6, 3.9].flatMap((s) => [3.9, 6.7].map((y0): Opening => ({ kind: 'win', s, w: 1.1, y0, h: 1.3, col: '#efefea', fill: 'iron', frame: red }))),
    ],
  });
  // ---- 25 ----
  const h25 = house(cb, {
    a: [50.3, 223.7], b: [45.9, 224.8], ring: [[50.3, 223.7], [45.9, 224.8], [48.1, 232.3], [48.0, 231.7], [51.0, 230.9], [51.0, 230.7], [52.1, 230.4]],
    eave: 6.8, wall: W, plinth: { y: 0.4, c: yel }, bands: [{ y0: 0, y1: 6.8, c: yel, s0: 0.05, s1: 0.3 }, { y0: 0, y1: 6.8, c: yel, s0: 4.25, s1: 4.5 }],
    openings: [
      { kind: 'door', s: 1.2, w: 0.85, y0: 0.05, h: 2.35, col: '#f3f3ef', fill: 'glass', cols: 2, rows: 3, frame: { c: yel, w: 0.16 } },
      { kind: 'win', s: 3.0, w: 1.1, y0: 1.0, h: 1.2, col: '#efefea', frame: { c: yel, w: 0.2 }, shutter: 0.95 },
      ...[1.2, 3.0].map((s): Opening => ({ kind: 'french', s, w: 1.1, y0: 3.4, h: 2.0, col: '#efefea', frame: wf, shutter: 0.5 })),
    ],
    balconies: [{ s0: 0.2, s1: 4.3, y: 3.3, d: 0.8, rail: '#2f5a3e', edge: '#f3f2ee' }],
  });
  cb.plane(textTex(32, 48, (x) => { x.fillStyle = '#f2efe6'; x.fillRect(0, 0, 32, 48); x.strokeStyle = '#2f5a9a'; x.lineWidth = 2; x.strokeRect(2, 2, 28, 44); x.fillStyle = '#7a6a9a'; x.beginPath(); x.ellipse(16, 24, 7, 12, 0, 0, 7); x.fill(); }), h25.F, 1.2, 0.02, h25.g + 2.7, 0.3, 0.42);
  // ---- 27 ----
  const h27 = house(cb, {
    a: [45.9, 224.8], b: [40.5, 226.3], ring: [[45.9, 224.8], [40.5, 226.3], [42.5, 233.8], [48.1, 232.3]],
    eave: 3.8, parapet: 4.2, wall: mats.plaster('#f0e6a8'), plinth: { y: 0.4, c: '#d6cda0' },
    openings: [
      { kind: 'win', s: 1.5, w: 0.9, y0: 1.0, h: 1.2, col: '#efefea', frame: wf, shutter: 0.95 },
      { kind: 'door', s: 3.4, w: 0.75, y0: 0.05, h: 2.3, col: '#f3f3ef', fill: 'glass', cols: 1, rows: 3, frame: wf },
    ],
  });
  for (const [s0, s1, y0, y1] of [[0.7, 0.92, 0.4, 2.6], [2.08, 2.3, 0.4, 2.6], [0.7, 2.3, 0.4, 0.8], [0.7, 2.3, 2.3, 2.6]]) cb.box(paintMat('#c4c8ca', 0.8, 0), h27.F, s0, s1, -0.01, 0.02, h27.g + y0, h27.g + y1);
  // ---- António Passos 28 (west front, s from the north) ----
  house(cb, {
    a: [-95.1, 215.7], b: [-93.6, 221.6], ring: [[-95.1, 215.7], [-93.6, 221.6], [-87.0, 219.8], [-88.7, 214.0]],
    eave: 3.4, parapet: 3.9, wall: W, plinth: { y: 0.5, c: '#d6d0c2', stone: true }, cornice: '#ecebe6',
    openings: [
      { kind: 'win', s: 2.4, w: 0.9, y0: 1.0, h: 1.2, col: '#efefea', frame: wf, shutter: 0.95 },
      { kind: 'door2', s: 4.4, w: 1.4, y0: 0.05, h: 2.6, col: '#f3f3ef', fill: 'panels', frame: { c: '#d8d8d4', w: 0.1 } },
    ],
  });
}

const mod: RefModule = { name: '25abril-7-27', ids: [287860084, 287860086, 287860089, 287860095, 287860099, 287860100, 289693853], build };
export default mod;
