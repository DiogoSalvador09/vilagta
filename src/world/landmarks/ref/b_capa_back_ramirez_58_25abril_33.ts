// The houses behind António Capa and Ayamonte (OSM prédios w287073099, w282030004, w287049132, w294804081,
// w281810273), Rua Conselheiro Frederico Ramirez 58 and Rua 25 de Abril 33, from Diogo's photos (Street View 2024-09 /
// 2026-05), on the align.json fronts. Openings in the order the photos show them.
//  - w287073099, east front (s from the south): a white single storey: the brown door, the window behind brown louvres.
//  - w282030004, west front (s from the north): white under a tiled roof, a blue base and blue-framed roller window, the
//    white sectional garage door in a wide ochre frame over an ochre base.
//  - w287049132, east front (s from the south): white over grey marble: the brown door with an iron grille, the wooden
//    window.
//  - w294804081, east front (s from the south): pale beige: a roller window, the brown door.
//  - w281810273, east front (s from the south): white over marble: a roller window, the glazed white door; a balcony
//    with a rounded end and a railing upstairs.
//  - Ramirez 58 (376978704), south front (s from the west): navy mosaic over marble like Nº 56: the dark door between
//    marble jambs, two roller windows; white floors above with arched openings.
//  - 25 de Abril 33 (285207429), north front (s from the east): weathered cream render: the green grille double door
//    "33", two windows in green frames.
import { paintMat, rangeRoof, textTex } from './kit';
import * as THREE from 'three';
import type { CB } from './kit';
import type { RefModule } from './index';
import { house, mats, type Opening } from './facade';

const rep = (t: THREE.Texture) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };

function build(cb: CB) {
  const W = mats.plaster('#f6f6f2'), wf = { c: '#ecebe6', w: 0.08 };
  // ---- w287073099 (east front, s from the south) ----
  house(cb, {
    a: [-26.6, -230.4], b: [-28.0, -235.3], ring: [[-26.6, -230.4], [-28.0, -235.3], [-32.3, -234.2], [-32.0, -232.8], [-38.3, -231.1], [-37.3, -227.4]],
    eave: 3.4, parapet: 3.7, wall: mats.plaster('#f2f0ea'), plinth: { y: 0.3, c: '#e2dfd8' }, cornice: '#ecebe6',
    openings: [
      { kind: 'door', s: 1.2, w: 0.8, y0: 0.05, h: 2.3, col: '#4a2e20', fill: 'iron', frame: wf },
      { kind: 'win', s: 3.4, w: 0.9, y0: 1.0, h: 1.2, col: '#5a3a2a', fill: 'louvres', frame: { c: '#ecebe6', w: 0.16 } },
    ],
  });
  // ---- w282030004 (west front, s from the north) ----
  const blue = '#2a6ac0', och = '#e8b45a';
  const h04 = house(cb, {
    a: [-114.0, -211.3], b: [-111.9, -203.3], ring: [[-114.0, -211.3], [-111.9, -203.3], [-104.8, -205.2], [-106.9, -213.1]],
    eave: 3.3, wall: W, plinth: { y: 0.8, c: blue }, roof: false,
    openings: [
      { kind: 'win', s: 3.6, w: 0.9, y0: 1.0, h: 1.2, col: '#efefea', frame: { c: blue, w: 0.16 }, shutter: 0.95 },
      { kind: 'door2', s: 6.3, w: 2.6, y0: 0.05, h: 2.6, col: '#f3f3ef', fill: 'louvres', frame: { c: och, w: 0.4 } },
    ],
  });
  cb.box(paintMat(och, 0.7, 0), h04.F, 4.6, h04.L, -0.005, 0.015, h04.g, h04.g + 0.6);
  rangeRoof(cb, h04.F, h04.L, 7.0, h04.g + 3.3, 1.6, 0.3, '#b5654a');
  // ---- w287049132 (east front, s from the south) ----
  house(cb, {
    a: [4.3, -233.2], b: [3.1, -237.8], ring: [[4.3, -233.2], [3.1, -237.8], [-3.7, -235.9], [-2.4, -231.4]],
    eave: 3.3, wall: W, plinth: { y: 0.6, c: '#7d858a', stone: true },
    openings: [
      { kind: 'door', s: 1.3, w: 0.8, y0: 0.05, h: 2.35, col: '#4a2e20', fill: 'iron', frame: { c: '#d8d6cf', w: 0.12, stone: true } },
      { kind: 'win', s: 3.6, w: 1.1, y0: 1.0, h: 1.2, col: '#6a3a22', cols: 2, rows: 1, frame: { c: '#d8d6cf', w: 0.12, stone: true } },
    ],
  });
  // ---- w294804081 (east front, s from the south) ----
  house(cb, {
    a: [-59.3, -224.4], b: [-60.7, -229.8], ring: [[-59.3, -224.4], [-60.7, -229.8], [-66.3, -228.3], [-71.4, -227.0], [-70.0, -221.7], [-69.4, -221.9]],
    eave: 3.4, wall: mats.plaster('#ece4d0'), plinth: { y: 0.3, c: '#d6cdb4' },
    openings: [
      { kind: 'win', s: 1.0, w: 0.75, y0: 1.0, h: 1.1, col: '#efefea', frame: wf, shutter: 0.9 },
      { kind: 'door', s: 2.6, w: 0.75, y0: 0.05, h: 2.3, col: '#5a3a22', fill: 'panels', frame: wf },
    ],
  });
  // ---- w281810273 (east front, s from the south) ----
  house(cb, {
    a: [-118.7, -200.3], b: [-120.0, -205.3], ring: [[-118.7, -200.3], [-120.0, -205.3], [-128.1, -203.0], [-126.9, -198.1]],
    eave: 7.0, wall: W, plinth: { y: 0.6, c: '#7d858a', stone: true },
    openings: [
      { kind: 'win', s: 1.2, w: 1.0, y0: 1.0, h: 1.2, col: '#efefea', frame: wf, shutter: 0.95 },
      { kind: 'door', s: 3.0, w: 0.8, y0: 0.05, h: 2.3, col: '#f3f3ef', fill: 'glass', cols: 1, rows: 3, frame: wf },
      { kind: 'french', s: 1.8, w: 1.4, y0: 3.4, h: 2.0, col: '#efefea', frame: wf, shutter: 0.6 },
    ],
    balconies: [{ s0: 0.2, s1: 4.6, y: 3.3, d: 0.9, rail: '#2c2f31', edge: '#f2f2ee' }],
  });
  // ---- Ramirez 58 (south front, s from the west) ----
  const navy = new THREE.MeshStandardMaterial({ roughness: 0.35, map: rep(textTex(64, 64, (x) => { for (let i = 0; i < 16; i++) for (let j = 0; j < 16; j++) { x.fillStyle = ['#2a2f4a', '#3a4060', '#1f2438', '#4a5070'][(i * 7 + j * 3) % 4]; x.fillRect(i * 4, j * 4, 3.4, 3.4); } })) });
  const ups: Opening[] = [];
  for (const y0 of [3.8, 6.6, 9.4]) for (const s of [1.6, 3.6]) ups.push({ kind: 'win', s, w: 1.1, y0, h: 1.3, col: '#efefea', frame: wf, shutter: 0.6 });
  house(cb, {
    a: [-235.0, -31.8], b: [-230.2, -33.1], ring: [[-235.0, -31.8], [-230.2, -33.1], [-231.9, -40.0], [-236.8, -38.7]],
    eave: 11.4, wall: W, base: { y: 3.0, m: navy, uv: 0.3 }, plinth: { y: 0.6, c: '#c4c8ca', stone: true },
    openings: [
      { kind: 'door', s: 0.6, w: 0.8, y0: 0.05, h: 2.4, col: '#2c2a28', fill: 'panels', frame: { c: '#c4c8ca', w: 0.14, stone: true } },
      { kind: 'win', s: 1.9, w: 0.9, y0: 1.0, h: 1.0, col: '#efefea', frame: wf, shutter: 0.95 },
      { kind: 'win', s: 3.6, w: 1.2, y0: 1.0, h: 1.0, col: '#efefea', frame: wf, shutter: 0.95 },
      ...ups,
    ],
  });
  cb.b.setUV(navy, 0.3);
  // ---- 25 de Abril 33 (north front, s from the east) ----
  const gf = { c: '#2f6a4a', w: 0.12 };
  house(cb, {
    a: [30.4, 229.0], b: [20.4, 231.7], ring: [[30.4, 229.0], [20.4, 231.7], [24.0, 244.3], [22.9, 244.7], [23.0, 245.2], [27.7, 243.9], [29.9, 243.3], [28.3, 237.8], [32.5, 236.7], [31.1, 231.5]],
    eave: 4.6, wall: mats.weathered('#eee8d8'), wallUV: 3, plinth: { y: 0.3, c: '#d6cdb4' },
    openings: [
      { kind: 'door2', s: 6.8, w: 1.0, y0: 0.05, h: 2.5, col: '#2f6a4a', fill: 'iron', frame: { c: '#ecebe6', w: 0.1 } },
      ...[8.3, 9.8].map((s): Opening => ({ kind: 'win', s, w: 0.9, y0: 0.9, h: 1.4, col: '#efefea', cols: 2, rows: 2, frame: gf })),
    ],
  });
}

const mod: RefModule = { name: 'capa-back-ramirez-58-25abril-33', ids: [287073099, 282030004, 287049132, 294804081, 281810273, 376978704, 285207429], build };
export default mod;
