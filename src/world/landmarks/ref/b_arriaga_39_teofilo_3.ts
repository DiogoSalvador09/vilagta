// Rua Doutor Manuel d'Arriaga 39 and prédios w376995219 / w376995287 / w376995286, Rua João de Deus 33, Rua Dr. José
// Guimarães 44 / 49 and prédio w376217335, Rua Jacinto José de Andrade 63, Rua Almirante Cândido dos Reis 6, the Teófilo
// Braga prédios w376977562 / w376977563 and Avenida da República 247, from Diogo's photos (Street View 2026-05), on the
// align.json fronts. Openings in the order the photos show them.
//  - Arriaga 39 (376995207), north front (s from the east): white: a wide double casement in a stone frame under a
//    pierced parapet.
//  - w376995219, west front (s from the north): white single storey: a green grilled window, a blanked window.
//  - w376995287, west front (s from the north): white over pinkish stone tiles: the louvred double door "26", a louvred
//    window; a green-railed balcony above.
//  - w376995286, north front (s from the east): white with an ochre band: casements with open white louvred shutters in
//    arched ochre frames.
//  - João de Deus 33 (377303007), east front (s from the south): grey granite below: glazed white garage doors, the white
//    door, an octagonal window; a white balustrade and windows above.
//  - José Guimarães 44 (376217314), west front (s from the north): cream over grey marble, many storeys: a yellow panel,
//    the brown panelled garage door under a grilled transom.
//  - José Guimarães 49 (376217327), east front (s from the south): white under a tiled roof, salmon frames: brown louvred
//    windows either side of the brown door.
//  - w376217335, west front (s from the north): white over marble with a grey band under a tiled roof: the grey grille
//    door, a brown louvred window.
//  - Jacinto 63 (377303034), east front (s from the south): the yellow band over the brown glazed double door; white
//    floors above (the small house at 63-A beside it is drawn on its own).
//  - Cândido 6 (289701179), west front (s from the north): a derelict single storey, peeling, over a blue dado: a wood
//    window, a bricked-up opening, a boarded window.
//  - w376977562, east front (s from the south): white over grey: the red-framed glazed garage doors, the glazed door.
//  - w376977563, east front (s from the south): cream with ochre panels over grey marble: roller windows, the grey door
//    "3"; a slab above.
//  - República 247 (376092897): a piece in the arcade block's east side (its mass here).
import * as THREE from 'three';
import { paintMat, rangeRoof, textTex, type P } from './kit';
import type { CB } from './kit';
import type { RefModule } from './index';
import { house, insetRing, mats, type Opening } from './facade';

function build(cb: CB) {
  const W = mats.plaster('#f6f6f2'), wf = { c: '#ecebe6', w: 0.08 };
  const pierce = new THREE.MeshStandardMaterial({ roughness: 0.7, transparent: true, alphaTest: 0.5, map: (() => { const t = textTex(16, 16, (x) => { x.clearRect(0, 0, 16, 16); x.fillStyle = '#f2f2ee'; x.fillRect(0, 0, 16, 16); x.clearRect(3, 4, 4, 8); x.clearRect(9, 4, 4, 8); }); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; })() });
  cb.b.setUV(pierce, 0.25);
  // ---- Arriaga 39 (north front, s from the east) ----
  const h39 = house(cb, {
    a: [-340.3, -59.5], b: [-347.4, -57.6],
    ring: [[-340.3, -59.5], [-347.4, -57.6], [-345.2, -49.3], [-344.9, -48.2], [-343.7, -48.5], [-344.0, -49.6], [-342.9, -49.9], [-343.2, -51.1], [-338.6, -52.3], [-338.8, -53.1], [-338.3, -53.3], [-337.9, -52.0], [-334.8, -52.8], [-335.0, -53.8], [-333.3, -54.3], [-333.4, -54.7], [-334.3, -58.1], [-337.6, -57.2], [-337.8, -58.2], [-339.8, -57.7]],
    eave: 3.8, parapet: 4.2, wall: W, plinth: { y: 0.4, c: '#d8d4ca' }, cornice: '#ecebe6',
    openings: [
      { kind: 'win', s: 3.6, w: 2.6, y0: 1.0, h: 1.3, col: '#efefea', cols: 4, rows: 2, frame: { c: '#e2d8c4', w: 0.2, stone: true } },
      { kind: 'door', s: 6.4, w: 0.8, y0: 0.05, h: 2.3, col: '#f3f3ef', fill: 'panels', frame: wf },
    ],
  });
  cb.box(pierce, h39.F, 0.4, 7.0, 0, 0.12, h39.g + 4.2, h39.g + 4.8);
  // ---- w376995219 (west front, s from the north) ----
  house(cb, {
    a: [-347.0, -27.9], b: [-345.5, -22.3], ring: [[-347.0, -27.9], [-345.5, -22.3], [-338.6, -24.2], [-340.1, -29.7]],
    eave: 3.4, parapet: 3.7, wall: mats.weathered('#f2f2ee'), wallUV: 2.5, plinth: { y: 0.4, c: '#d8d4ca' }, cornice: '#ecebe6',
    openings: [
      { kind: 'win', s: 1.4, w: 0.8, y0: 1.0, h: 1.1, col: '#efefea', fill: 'iron', frame: wf },
      { kind: 'win', s: 3.8, w: 1.0, y0: 1.0, h: 1.1, col: '#e8e6e0', fill: 'panels', frame: wf },
    ],
  });
  // ---- w376995287 (west front, s from the north) ----
  house(cb, {
    a: [-332.0, -116.1], b: [-330.3, -110.0], ring: [[-332.0, -116.1], [-330.3, -110.0], [-322.5, -112.1], [-323.2, -115.0], [-319.9, -115.9], [-320.6, -119.0]],
    eave: 8.6, wall: W, base: { y: 2.8, m: mats.tiles('#e2ccbc', 0.6) }, plinth: { y: 0.05, c: '#b8a090' },
    openings: [
      { kind: 'door2', s: 1.8, w: 1.4, y0: 0.05, h: 2.4, col: '#f2f2ee', fill: 'louvres', frame: wf },
      { kind: 'win', s: 4.6, w: 1.4, y0: 1.0, h: 1.2, col: '#f2f2ee', fill: 'louvres', frame: wf },
      ...[1.8, 4.6].map((s): Opening => ({ kind: 'french', s, w: 1.4, y0: 3.8, h: 2.0, col: '#efefea', frame: wf, shutter: 0.5 })),
    ],
    balconies: [{ s0: 0.4, s1: 6.0, y: 3.6, d: 1.0, rail: '#2f6a4a', edge: '#ecebe6' }],
  });
  // ---- w376995286 (north front, s from the east) ----
  const och = { c: '#e0a050', w: 0.2 };
  const h286 = house(cb, {
    a: [-321.2, -127.1], b: [-334.0, -123.7], ring: [[-321.2, -127.1], [-334.0, -123.7], [-332.0, -116.1], [-320.6, -119.0], [-319.2, -119.4]],
    eave: 4.2, wall: W, plinth: { y: 0.6, c: '#f2f2ee' },
    bands: [{ y0: 0.6, y1: 0.75, c: '#e0a050', p: 0.02 }],
    openings: [2.0, 6.0, 8.6, 11.2].map((s): Opening => ({ kind: 'win', s, w: 1.0, y0: 1.2, h: 1.4, col: '#5a5c5e', cols: 2, rows: 1, frame: och, arch: 0.2 })),
  });
  for (const s of [2.0, 6.0, 8.6, 11.2]) for (const d of [-1, 1]) cb.box(paintMat('#f2f2ee', 0.6, 0), h286.F, s + d * 0.75 - 0.25, s + d * 0.75 + 0.25, 0, 0.06, h286.g + 1.2, h286.g + 2.6);
  // ---- João de Deus 33 (east front, s from the south) ----
  const gran = mats.tiles('#a8aaae', 0.6);
  const h33 = house(cb, {
    a: [-150.4, 307.0], b: [-151.9, 301.6], ring: [[-150.4, 307.0], [-151.9, 301.6], [-162.7, 304.4], [-164.1, 304.8], [-162.7, 310.3]],
    eave: 7.4, wall: W, base: { y: 3.0, m: gran, uv: 0.6 }, plinth: { y: 0.05, c: '#6a6c70' },
    openings: [
      { kind: 'door2', s: 1.6, w: 2.2, y0: 0.05, h: 2.5, col: '#f2f2ee', fill: 'glass', cols: 4, rows: 3, frame: wf },
      { kind: 'door', s: 3.8, w: 0.8, y0: 0.05, h: 2.3, col: '#f3f3ef', fill: 'panels', frame: wf },
      { kind: 'win', s: 5.0, w: 0.5, y0: 1.2, h: 0.6, col: '#3a3c3e', frame: { c: '#d8d6cf', w: 0.1 } },
      { kind: 'win', s: 1.6, w: 1.2, y0: 4.2, h: 1.3, col: '#efefea', frame: wf, shutter: 0.6 },
      { kind: 'win', s: 4.0, w: 0.8, y0: 4.4, h: 1.2, col: '#efefea', frame: wf, arch: 0.3 },
    ],
  });
  cb.b.setUV(gran, 0.6);
  for (let s = 0.3; s < h33.L - 0.2; s += 0.28) cb.geo(paintMat('#f4f2ec', 0.7, 0), new THREE.CylinderGeometry(0.07, 0.09, 0.75, 6), h33.F, s, 0.15, h33.g + 3.5);
  cb.box(paintMat('#f4f2ec', 0.7, 0), h33.F, 0, h33.L, 0, 0.3, h33.g + 3.85, h33.g + 4.0);
  // ---- José Guimarães 44 (west front, s from the north) ----
  const o44: Opening[] = [
    { kind: 'door2', s: 13.4, w: 3.0, y0: 0.05, h: 2.6, col: '#5a3a22', fill: 'panels', frame: { c: '#3a2418', w: 0.06 } },
    { kind: 'win', s: 13.4, w: 3.0, y0: 2.7, h: 0.7, col: '#3a2418', fill: 'iron', frame: 'none' },
    ...[2.0, 5.0, 8.0].map((s): Opening => ({ kind: 'win', s, w: 1.3, y0: 1.0, h: 1.3, col: '#efefea', frame: wf, shutter: 0.8 })),
  ];
  for (let s = 2.0; s < 16; s += 2.8) for (let y0 = 4.4; y0 < 21; y0 += 2.8) o44.push({ kind: 'win', s, w: 1.3, y0, h: 1.3, col: '#efefea', frame: wf, shutter: 0.6 });
  const h44 = house(cb, {
    a: [-201.7, -297.0], b: [-197.5, -281.2], ring: [[-201.7, -297.0], [-197.5, -281.2], [-175.2, -286.9], [-179.3, -302.7]],
    eave: 22.0, wall: mats.plaster('#f2ead4'), plinth: { y: 0.7, c: '#8a8e92', stone: true }, openings: o44,
  });
  cb.box(paintMat('#f0c050', 0.8, 0), h44.F, 10.0, 11.4, -0.01, 0.02, h44.g + 0.7, h44.g + 3.2);
  // ---- José Guimarães 49 (east front, s from the south) ----
  const sal = { c: '#d8805a', w: 0.18 };
  const h49 = house(cb, {
    a: [-203.6, -272.9], b: [-205.4, -279.6], ring: [[-203.6, -272.9], [-205.4, -279.6], [-215.7, -277.0], [-214.0, -270.3]],
    eave: 3.4, wall: W, plinth: { y: 0.4, c: '#d8805a' }, roof: false,
    bands: [{ y0: 0, y1: 3.4, c: '#d8805a', s0: 0, s1: 0.25 }, { y0: 0, y1: 3.4, c: '#d8805a', s0: 6.65, s1: 6.9 }],
    openings: [
      { kind: 'win', s: 1.4, w: 1.0, y0: 0.9, h: 1.3, col: '#5a3a22', fill: 'louvres', frame: sal },
      { kind: 'door', s: 3.6, w: 0.85, y0: 0.05, h: 2.4, col: '#4a2e20', fill: 'panels', frame: sal },
      { kind: 'win', s: 5.6, w: 1.0, y0: 0.9, h: 1.3, col: '#5a3a22', fill: 'louvres', frame: sal },
    ],
  });
  rangeRoof(cb, h49.F, h49.L, 6.8, h49.g + 3.4, 1.6, 0.3, '#b5654a');
  // ---- w376217335 (west front, s from the north) ----
  const h335 = house(cb, {
    a: [-227.6, -266.6], b: [-225.4, -258.2], ring: [[-227.6, -266.6], [-225.4, -258.2], [-216.8, -260.5], [-218.9, -268.8]],
    eave: 3.6, wall: W, plinth: { y: 0.8, c: '#8a8e92', stone: true }, roof: false,
    bands: [{ y0: 2.9, y1: 3.1, c: '#5c6164', p: 0.03 }],
    openings: [
      { kind: 'door', s: 2.0, w: 0.8, y0: 0.05, h: 2.3, col: '#9a9ea0', fill: 'iron', frame: wf },
      { kind: 'win', s: 4.6, w: 1.2, y0: 1.0, h: 1.2, col: '#5a3a22', fill: 'louvres', frame: wf },
    ],
  });
  rangeRoof(cb, h335.F, h335.L, 6.6, h335.g + 3.6, 1.5, 0.3, '#b5654a');
  // ---- Jacinto 63 (east front, s from the south: its stretch north of 63-A) ----
  const h63 = house(cb, {
    a: [-110.4, 322.5], b: [-111.4, 319.1],
    ring: [[-110.4, 322.5], [-111.4, 319.1], [-123.5, 322.3], [-125.1, 322.7], [-123.6, 328.0], [-120.8, 327.2], [-120.6, 327.9], [-109.7, 325.1], [-109.9, 324.5], [-113.1, 325.3], [-113.6, 323.3]],
    eave: 10.4, wall: W, plinth: { y: 0.6, c: '#8a8e92', stone: true },
    openings: [
      { kind: 'door2', s: 1.8, w: 2.2, y0: 0.05, h: 2.5, col: '#6a4a30', fill: 'glass', cols: 4, rows: 2, frame: { c: '#5a3a22', w: 0.08 } },
      ...[1.8].flatMap((s) => [4.0, 6.8].map((y0): Opening => ({ kind: 'win', s, w: 1.4, y0, h: 1.3, col: '#efefea', frame: wf, shutter: 0.6 }))),
    ],
  });
  cb.box(paintMat('#e8c040', 0.8, 0), h63.F, 0, h63.L, -0.01, 0.03, h63.g + 2.7, h63.g + 3.2);
  // ---- Cândido 6 (west front, s from the north) ----
  const h6 = house(cb, {
    a: [4.4, 344.8], b: [6.5, 352.7], ring: [[4.4, 344.8], [6.5, 352.7], [16.1, 350.0], [14.6, 344.4], [13.9, 342.1]],
    eave: 3.6, parapet: 4.2, wall: mats.weathered('#ecebe6'), wallUV: 2.5, plinth: { y: 0.6, c: '#3a6ab8' }, cornice: '#d8d6cf',
    openings: [
      { kind: 'win', s: 1.6, w: 1.0, y0: 1.0, h: 1.3, col: '#8a7a64', cols: 2, rows: 2, frame: { c: '#d8d0bc', w: 0.16 } },
      { kind: 'win', s: 3.6, w: 0.9, y0: 0.9, h: 1.4, col: '#b8583a', fill: 'panels', frame: { c: '#d8d0bc', w: 0.16 } },
      { kind: 'win', s: 6.4, w: 1.4, y0: 1.0, h: 1.3, col: '#a8a49a', fill: 'panels', frame: { c: '#d8d0bc', w: 0.16 } },
    ],
  });
  cb.box(paintMat('#e2ded4', 0.8, 0), h6.F, 3.2, 5.2, 0, 0.08, h6.g + 3.7, h6.g + 4.15);
  // ---- w376977562 and w376977563 (east fronts, s from the south) ----
  house(cb, {
    a: [-336.2, 47.9], b: [-337.4, 43.2], ring: [[-336.2, 47.9], [-337.4, 43.2], [-347.2, 45.7], [-346.9, 47.4], [-349.0, 47.9], [-345.9, 50.4]],
    eave: 11.0, wall: W, plinth: { y: 0.9, c: '#7d858a', stone: true },
    openings: [
      { kind: 'door2', s: 1.8, w: 2.4, y0: 0.05, h: 2.6, col: '#e8eaea', fill: 'glass', cols: 4, rows: 2, frame: { c: '#c82a2a', w: 0.1 } },
      { kind: 'door', s: 4.0, w: 0.8, y0: 0.05, h: 2.4, col: '#f3f3ef', fill: 'glass', cols: 2, rows: 3, frame: wf },
      ...[1.6, 3.8].flatMap((s) => [4.0, 6.8].map((y0): Opening => ({ kind: 'win', s, w: 1.2, y0, h: 1.3, col: '#efefea', frame: wf, shutter: 0.6 }))),
    ],
  });
  const okr = '#d8a858';
  const h563 = house(cb, {
    a: [-337.4, 43.2], b: [-340.6, 31.7], ring: [[-337.4, 43.2], [-340.6, 31.7], [-351.1, 34.4], [-348.3, 45.9], [-347.2, 45.7]],
    eave: 11.0, wall: mats.plaster('#f2e2c0'), plinth: { y: 0.9, c: '#7d858a', stone: true },
    bands: [{ y0: 0.9, y1: 3.0, c: okr, s0: 0.2, s1: 2.6 }, { y0: 0.9, y1: 3.0, c: okr, s0: 5.6, s1: 8.4 }],
    openings: [
      ...[1.4, 4.4, 7.0].map((s): Opening => ({ kind: 'win', s, w: 1.2, y0: 1.2, h: 1.2, col: '#efefea', frame: wf, shutter: 0.8 })),
      { kind: 'door', s: 10.0, w: 0.9, y0: 0.05, h: 2.5, col: '#c9ccce', fill: 'glass', cols: 1, rows: 2, frame: { c: '#7d858a', w: 0.16 } },
      ...[1.6, 4.6, 7.6, 10.4].flatMap((s) => [4.0, 6.8].map((y0): Opening => ({ kind: 'win', s, w: 1.2, y0, h: 1.3, col: '#efefea', frame: wf, shutter: 0.6 }))),
    ],
  });
  cb.box(paintMat('#f2f2ee', 0.9, 0), h563.F, 0, h563.L, 0, 0.9, h563.g + 3.2, h563.g + 3.45);
  // ---- República 247: a piece in the arcade block's east side ----
  const r897: P[] = [[5.5, -347.6], [6.2, -344.9], [2.7, -344.0], [2.0, -346.6]];
  cb.mass(paintMat('#f0c070', 0.9, 0), insetRing(r897, 0.3), cb.ground(r897[0]) - 0.5, cb.ground(r897[0]) + 11.0);
}

const mod: RefModule = {
  name: 'arriaga-39-teofilo-3',
  ids: [376995207, 376995219, 376995287, 376995286, 377303007, 376217314, 376217327, 376217335, 377303034, 289701179, 376977562, 376977563, 376092897],
  build,
};
export default mod;
