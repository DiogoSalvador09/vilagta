// Rua Doutor Teófilo Braga 77 (Cantinho Mágico and the honey shop) and prédios w263129386 / w376977583 / w376977584,
// Rua 25 de Abril 48, the Arriaga houses 54 (w376064943) and w376067310, the Exército prédios w376998974 / w376998980,
// Rua Dr. António Passos 5 and prédio w289703535, Rua Jacinto José de Andrade 51 and the old wooden house off Avenida da
// República (w665223629), from Diogo's photos (Street View 2026-05), on the align.json fronts. Openings in the order the
// photos show them.
//  - Teófilo Braga 77 (263129388), north front (s from the east): yellow: a white door, Cantinho Mágico's window under
//    its white name band, the honey shop's window under a bee banner, a dark door, a blue-tiled corner; roller windows
//    and black balconies above.
//  - w263129386, south front (s from the west): white with pink panels and frames: roller windows in stone frames either
//    side of the recessed glazed entrance; pink-railed balconies above.
//  - w376977583, east front (s from the south): white with a grey pilaster: a grilled casement in a stone frame, the brown
//    door with a fanlight on a cream panel; a curved iron balcony above. w376977584: blue-and-white chequered tiles below
//    a blue slab: a roller window, the grey glazed door.
//  - 25 de Abril 48 (377482056), south front (s from the west): white over marble under a yellow panel: a roller window
//    behind a round column, the recessed entrance gate, small roller windows; an X-railed balcony above.
//  - Arriaga 54 (376064943), south front (s from the west): lavender over a grey dado under a white overhang: a casement
//    in a stone frame, the brown glazed double door.
//  - w376067310, west front (s from the north): a derelict single storey under a tile eave, peeling ochre over a blue
//    dado: the red double door, a small window, a grey door.
//  - w376998974, east front (s from the south): white over grey: the white door, a brown louvred window, a dark door.
//    w376998980, west front (s from the north): white under a boxed parapet: a roller window, the recessed brown door
//    behind a black grille gate.
//  - Passos 5 (377271882), east front (s from the south): pale green with white casements, then white with a railed
//    balcony, roller windows and the glazed door.
//  - w289703535, east front (s from the south): a long cream wall with a casement and a roller window.
//  - Jacinto 51 (377271855), east front (s from the south): a white single storey, then the narrow house in white with
//    pink bands: a brown louvred window, the arched brown door; a brown louvred french window with curved rust rails.
//  - w665223629, south front (s from the west): an old white-painted timber house under a tile hip roof: the porch with a
//    wooden rail, the brown door, brown shuttered windows.
import * as THREE from 'three';
import { paintMat, rangeRoof, textTex } from './kit';
import type { CB } from './kit';
import type { RefModule } from './index';
import { house, insetRing, mats, type Opening } from './facade';

function build(cb: CB) {
  const W = mats.plaster('#f6f6f2'), wf = { c: '#ecebe6', w: 0.08 }, dk = { c: '#2a2c2e', w: 0.06 };
  const sf = { c: '#d8d4cc', w: 0.2, stone: true };
  // ---- Teófilo Braga 77 (north front, s from the east) ----
  const yl = mats.plaster('#f2dc90');
  const h77 = house(cb, {
    a: [-363.4, 79.8], b: [-377.3, 82.6],
    ring: [[-363.4, 79.8], [-377.3, 82.6], [-373.1, 99.0], [-359.0, 95.5], [-359.6, 93.2]],
    eave: 10.6, wall: yl, plinth: { y: 0.2, c: '#d6d3cb' },
    openings: [
      { kind: 'door', s: 1.6, w: 0.9, y0: 0.05, h: 2.4, col: '#f3f3ef', fill: 'glass', cols: 1, rows: 3, frame: wf },
      { kind: 'win', s: 4.4, w: 3.0, y0: 0.3, h: 2.2, col: '#c9ccce', cols: 2, rows: 1, frame: dk },
      { kind: 'win', s: 8.6, w: 3.2, y0: 0.3, h: 2.2, col: '#b8bcbe', cols: 2, rows: 1, frame: dk },
      { kind: 'door', s: 11.2, w: 0.9, y0: 0.05, h: 2.4, col: '#2a2c2e', fill: 'glass', cols: 1, rows: 1, frame: dk },
      ...[2.4, 5.0, 8.6, 11.6].flatMap((s) => [3.9, 6.8].map((y0): Opening => ({ kind: 'french', s, w: 1.2, y0, h: 2.0, col: '#efefea', frame: wf, shutter: 0.55 }))),
    ],
    balconies: [3.7, 6.6].flatMap((y) => [[1.4, 6.0], [7.6, 12.6]].map(([s0, s1]) => ({ s0, s1, y, d: 0.8, rail: '#1d1e20', edge: '#ecebe6' }))),
    bands: [{ y0: 0, y1: 3.0, c: '#2f4f9f', s0: 13.8, s1: 14.2, mat: mats.azulejo('#2f4f9f', '#8fa8d8') }],
  });
  cb.plane(textTex(320, 64, (x) => { x.fillStyle = '#ffffff'; x.fillRect(0, 0, 320, 64); x.fillStyle = '#7a3a8a'; x.font = 'italic 22px serif'; x.fillText('Cantinho', 18, 38); x.fillStyle = '#e8a020'; x.font = 'bold italic 34px serif'; x.fillText('Mágico', 128, 44); }), h77.F, 4.4, 0.04, h77.g + 2.85, 3.0, 0.55);
  cb.plane(textTex(256, 64, (x) => { const g = x.createLinearGradient(0, 0, 256, 0); g.addColorStop(0, '#f0b030'); g.addColorStop(1, '#c87818'); x.fillStyle = g; x.fillRect(0, 0, 256, 64); x.fillStyle = '#3a2410'; for (let i = 0; i < 9; i++) { x.beginPath(); x.ellipse(20 + i * 27, 32 + (i % 2) * 10, 7, 4, 0.4, 0, 7); x.fill(); } }), h77.F, 8.6, 0.04, h77.g + 2.85, 3.2, 0.6);
  // ---- w263129386 (south front, s from the west) ----
  const pk = '#f0b8b8';
  const h386 = house(cb, {
    a: [-364.7, 135.3], b: [-349.6, 131.3], ring: [[-364.7, 135.3], [-349.6, 131.3], [-352.7, 119.9], [-355.6, 120.4], [-356.1, 119.7], [-367.9, 122.3]],
    eave: 15.0, wall: W, plinth: { y: 0.4, c: '#e2dccf', stone: true },
    bands: [{ y0: 0.4, y1: 1.2, c: pk }, { y0: 3.2, y1: 3.45, c: pk, p: 0.04 }],
    openings: [
      ...[2.0, 4.8, 7.4, 12.4, 14.6].map((s): Opening => ({ kind: 'win', s, w: 1.6, y0: 1.2, h: 1.3, col: '#efefea', frame: sf, shutter: 0.95 })),
      { kind: 'door', s: 9.9, w: 1.1, y0: 0.05, h: 2.6, col: '#d8dcde', fill: 'glass', cols: 1, rows: 3, frame: sf },
      ...[2.0, 5.4, 9.0, 12.6].flatMap((s) => [3.9, 6.8, 9.7, 12.6].map((y0): Opening => ({ kind: 'french', s, w: 1.3, y0, h: 2.0, col: '#efefea', frame: { c: pk, w: 0.16 }, shutter: 0.55 }))),
    ],
    balconies: [3.7, 6.6, 9.5, 12.4].flatMap((y) => [5.4, 12.6].map((s) => ({ s0: s - 1.3, s1: s + 1.3, y, d: 0.7, rail: '#e89a9a', edge: '#ecebe6' }))),
  });
  void h386;
  // ---- w376977583 / w376977584 (east fronts, s from the south) ----
  const h583 = house(cb, {
    a: [-371.3, 55.5], b: [-372.9, 49.1], ring: [[-371.3, 55.5], [-372.9, 49.1], [-379.4, 50.6], [-377.9, 57.1]],
    eave: 12.0, wall: W, plinth: { y: 0.6, c: '#e2dccf', stone: true },
    bands: [{ y0: 0, y1: 3.0, c: '#9a9ea0', s0: 0, s1: 0.3 }, { y0: 0.6, y1: 2.9, c: '#f0e4c4', s0: 3.7, s1: 6.2 }],
    openings: [
      { kind: 'win', s: 1.8, w: 1.2, y0: 0.9, h: 1.4, col: '#efefea', fill: 'iron', frame: sf },
      { kind: 'door', s: 4.9, w: 1.0, y0: 0.05, h: 2.5, col: '#4a2e20', fill: 'panels', frame: { c: '#e2d8c4', w: 0.16 }, arch: 0.2 },
      ...[1.8, 4.6].flatMap((s) => [3.9, 6.8, 9.6].map((y0): Opening => ({ kind: 'french', s, w: 1.1, y0, h: 2.0, col: '#efefea', frame: wf, shutter: 0.55 }))),
    ],
    balconies: [3.7, 6.6, 9.4].map((y) => ({ s0: 0.9, s1: 2.7, y, d: 0.6, rail: '#1d1e20', edge: '#ecebe6' })),
  });
  void h583;
  const chk = new THREE.MeshStandardMaterial({ roughness: 0.3, map: (() => { const t = textTex(32, 32, (x) => { x.fillStyle = '#f2f2ee'; x.fillRect(0, 0, 32, 32); x.fillStyle = '#3a5a9a'; x.fillRect(0, 0, 16, 16); x.fillRect(16, 16, 16, 16); }); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; })() });
  const h584 = house(cb, {
    a: [-370.3, 59.5], b: [-371.3, 55.5], ring: [[-370.3, 59.5], [-371.3, 55.5], [-377.9, 57.1], [-377.0, 60.7], [-375.5, 60.3], [-375.4, 60.8]],
    eave: 12.6, wall: W, base: { y: 1.2, m: chk, uv: 0.3 }, plinth: { y: 0.05, c: '#3a5a9a' },
    openings: [
      { kind: 'win', s: 1.2, w: 1.3, y0: 1.3, h: 1.2, col: '#efefea', frame: wf, shutter: 0.85 },
      { kind: 'door', s: 3.3, w: 0.85, y0: 0.05, h: 2.4, col: '#c9ccce', fill: 'glass', cols: 1, rows: 2, frame: wf },
      ...[1.4, 3.2].flatMap((s) => [4.0, 6.9, 9.8].map((y0): Opening => ({ kind: 'win', s, w: 1.4, y0, h: 1.5, col: '#c9d0d4', cols: 3, rows: 1, frame: wf }))),
    ],
  });
  for (const y of [3.1, 6.0, 8.9]) cb.box(paintMat('#1f5ab8', 0.6, 0), h584.F, 0, h584.L, 0, 0.7, h584.g + y, h584.g + y + 0.4);
  // ---- 25 de Abril 48 (south front, s from the west) ----
  const o48: Opening[] = [
    { kind: 'win', s: 1.0, w: 1.8, y0: 0.9, h: 1.2, col: '#5a5e62', frame: wf, shutter: 0.9 },
    { kind: 'door2', s: 5.0, w: 1.6, y0: 0.05, h: 2.4, col: '#3a3c3e', fill: 'iron', frame: { c: '#3a3c3e', w: 0.06 } },
    ...[8.0, 10.0, 12.6, 14.6].map((s): Opening => ({ kind: 'win', s, w: 0.9, y0: 1.0, h: 1.0, col: '#5a5e62', frame: wf, shutter: 0.85 })),
  ];
  for (const s of [1.6, 4.6, 8.0, 11.0, 14.0]) for (const y0 of [3.9, 6.8, 9.7, 12.6]) o48.push({ kind: 'win', s, w: 1.3, y0, h: 1.3, col: '#efefea', frame: wf, shutter: 0.6 });
  const h48 = house(cb, {
    a: [-252.5, 296.9], b: [-236.9, 292.8], ring: [[-252.5, 296.9], [-236.9, 292.8], [-238.8, 285.2], [-239.7, 281.5], [-242.6, 282.2], [-243.1, 280.0], [-256.0, 283.2]],
    eave: 15.0, wall: W, plinth: { y: 0.6, c: '#b8b4aa', stone: true }, openings: o48,
    bands: [{ y0: 3.2, y1: 6.0, c: '#f0c040', s0: 2.0, s1: 7.0 }],
    balconies: [{ s0: 5.6, s1: 8.4, y: 3.4, d: 0.9, rail: '#f2f2ee', edge: '#f2f2ee' }],
  });
  cb.geo(paintMat('#f2f2ee', 0.7, 0), new THREE.CylinderGeometry(0.22, 0.22, 3.0, 14), h48.F, 2.6, 0.8, h48.g + 1.5);
  cb.box(paintMat('#f4f4f0', 0.8, 0), h48.F, 0, 6.4, 0, 1.0, h48.g + 3.0, h48.g + 3.25);
  for (const k of [0, 1]) { const x = new THREE.BoxGeometry(2.9, 0.06, 0.05); x.rotateZ(k ? 0.32 : -0.32); cb.geo(paintMat('#f2f2ee', 0.6, 0), x, h48.F, 7.0, 0.88, h48.g + 3.85); }
  // ---- Arriaga 54 (south front, s from the west) ----
  const h54 = house(cb, {
    a: [-378.5, -57.9], b: [-365.8, -61.3], ring: [[-378.5, -57.9], [-365.8, -61.3], [-368.1, -70.0], [-377.1, -67.6], [-376.6, -65.6], [-380.3, -64.6]], mass: false,
    eave: 10.2, wall: W, base: { y: 3.0, m: mats.plaster('#c8cce8') }, plinth: { y: 0.6, c: '#d8d8d4', stone: true },
    openings: [
      ...[2.0, 5.0, 11.8].map((s): Opening => ({ kind: 'win', s, w: 1.2, y0: 1.0, h: 1.3, col: '#efefea', cols: 2, rows: 2, frame: sf })),
      { kind: 'door2', s: 8.4, w: 1.2, y0: 0.05, h: 2.5, col: '#5a3a22', fill: 'glass', cols: 2, rows: 2, frame: sf },
      ...[2.0, 5.0, 8.4, 11.6].flatMap((s) => [3.9, 6.8].map((y0): Opening => ({ kind: 'win', s, w: 1.3, y0, h: 1.3, col: '#efefea', frame: wf, shutter: 0.6 }))),
    ],
  });
  cb.box(paintMat('#f4f4f0', 0.8, 0), h54.F, 0, h54.L, 0, 1.0, h54.g + 3.0, h54.g + 3.3);
  // its east front too (s from the south): roller windows on the lavender, under the yellow band
  const h54e = house(cb, {
    a: [-365.8, -61.3], b: [-368.1, -70.0], ring: [[-378.5, -57.9], [-365.8, -61.3], [-368.1, -70.0], [-377.1, -67.6], [-376.6, -65.6], [-380.3, -64.6]], mass: false,
    eave: 10.2, wall: W, base: { y: 3.0, m: mats.plaster('#c8cce8') }, plinth: { y: 0.6, c: '#d8d8d4', stone: true },
    bands: [{ y0: 2.8, y1: 3.0, c: '#e8c040', p: 0.03 }],
    openings: [
      ...[2.6, 6.2].map((s): Opening => ({ kind: 'win', s, w: 1.3, y0: 1.0, h: 1.3, col: '#efefea', frame: wf, shutter: 0.8 })),
      ...[2.6, 6.2].flatMap((s) => [3.9, 6.8].map((y0): Opening => ({ kind: 'win', s, w: 1.3, y0, h: 1.3, col: '#efefea', frame: wf, shutter: 0.6 }))),
    ],
  });
  cb.box(paintMat('#f4f4f0', 0.8, 0), h54e.F, 0, h54e.L, 0, 1.0, h54e.g + 3.0, h54e.g + 3.3);
  cb.mass(paintMat('#f6f6f2', 0.9, 0), insetRing([[-378.5, -57.9], [-365.8, -61.3], [-368.1, -70.0], [-377.1, -67.6], [-376.6, -65.6], [-380.3, -64.6]], 0.3), h54.g - 0.5, h54.g + 10.2);
  // ---- w376067310 (west front, s from the north): derelict ----
  const h310 = house(cb, {
    a: [-381.7, -23.0], b: [-380.1, -16.7], ring: [[-381.7, -23.0], [-380.1, -16.7], [-374.3, -18.2], [-375.8, -24.6]],
    eave: 3.0, wall: mats.weathered('#e8c878'), wallUV: 2.5, plinth: { y: 0.6, c: '#4a7ab8' }, roof: false,
    openings: [
      { kind: 'door2', s: 1.4, w: 1.2, y0: 0.05, h: 2.2, col: '#c82a2a', fill: 'panels', frame: { c: '#d8c8a0', w: 0.12 } },
      { kind: 'win', s: 3.4, w: 0.7, y0: 1.2, h: 0.9, col: '#7a4a2a', cols: 2, rows: 2, frame: { c: '#d8c8a0', w: 0.1 } },
      { kind: 'door', s: 5.2, w: 0.85, y0: 0.05, h: 2.1, col: '#9aa0a4', fill: 'panels', frame: { c: '#d8c8a0', w: 0.1 } },
    ],
  });
  rangeRoof(cb, h310.F, h310.L, 5.8, h310.g + 3.0, 1.3, 0.35, '#b5654a');
  // ---- w376998974 (east front, s from the south) and w376998980 (west front, s from the north) ----
  house(cb, {
    a: [-345.8, -136.3], b: [-346.9, -141.0], ring: [[-345.8, -136.3], [-346.9, -141.0], [-356.5, -138.7], [-355.2, -134.1]],
    eave: 3.4, wall: W, plinth: { y: 0.6, c: '#8a8e92', stone: true },
    openings: [
      { kind: 'door', s: 1.0, w: 0.85, y0: 0.05, h: 2.3, col: '#f3f3ef', fill: 'panels', frame: wf },
      { kind: 'win', s: 2.8, w: 1.0, y0: 1.0, h: 1.2, col: '#5a3a22', fill: 'louvres', frame: wf },
      { kind: 'door', s: 4.2, w: 0.8, y0: 0.05, h: 2.3, col: '#2a2c2e', fill: 'panels', frame: wf },
    ],
  });
  const h980 = house(cb, {
    a: [-345.5, -170.8], b: [-344.1, -165.0], ring: [[-345.5, -170.8], [-344.1, -165.0], [-329.8, -168.9], [-331.3, -174.7], [-332.1, -174.5]],
    eave: 3.6, parapet: 4.4, wall: W, plinth: { y: 0.3, c: '#d6d3cb' }, cornice: '#ecebe6',
    openings: [
      { kind: 'win', s: 1.6, w: 1.4, y0: 1.0, h: 1.3, col: '#efefea', frame: { c: '#d8d6cf', w: 0.14 }, shutter: 0.85 },
      { kind: 'door', s: 4.4, w: 1.0, y0: 0.05, h: 2.4, col: '#4a2e20', fill: 'panels', frame: { c: '#d8d6cf', w: 0.25 } },
    ],
  });
  cb.box(paintMat('#1d1e20', 0.5, 0.3), h980.F, 3.85, 4.95, 0.05, 0.1, h980.g + 0.05, h980.g + 1.4);
  // ---- Passos 5 (east front, s from the south) ----
  house(cb, {
    a: [-59.8, 376.2], b: [-62.1, 367.5], ring: [[-59.8, 376.2], [-62.1, 367.5], [-69.5, 369.4], [-67.2, 378.1]],
    eave: 10.6, wall: W, plinth: { y: 0.5, c: '#c9c6be', stone: true },
    bands: [{ y0: 0.5, y1: 10.6, c: '#c8dcc8', s0: 0, s1: 4.2 }],
    openings: [
      { kind: 'win', s: 1.8, w: 1.3, y0: 0.9, h: 1.4, col: '#efefea', cols: 2, rows: 3, frame: { c: '#f2f2ee', w: 0.12 } },
      { kind: 'win', s: 1.8, w: 1.3, y0: 4.0, h: 1.3, col: '#efefea', cols: 2, rows: 2, frame: { c: '#f2f2ee', w: 0.12 } },
      { kind: 'win', s: 5.6, w: 1.2, y0: 1.0, h: 1.2, col: '#efefea', frame: wf, shutter: 0.85 },
      { kind: 'door', s: 7.8, w: 0.9, y0: 0.05, h: 2.4, col: '#f3f3ef', fill: 'glass', cols: 1, rows: 3, frame: wf },
      ...[5.6, 7.6].flatMap((s) => [3.8, 6.8].map((y0): Opening => ({ kind: 'french', s, w: 1.0, y0, h: 2.0, col: '#efefea', frame: wf, shutter: 0.5 }))),
    ],
    balconies: [{ s0: 4.8, s1: 8.6, y: 3.6, d: 0.9, rail: '#1d1e20', edge: '#ecebe6' }],
  });
  // ---- w289703535 (east front, s from the south) ----
  house(cb, {
    a: [-24.9, 386.0], b: [-31.4, 361.7], ring: [[-24.9, 386.0], [-31.4, 361.7], [-53.6, 367.3], [-46.8, 391.9]],
    eave: 7.2, wall: mats.plaster('#f2e8d4'), plinth: { y: 0.3, c: '#e2dccf' },
    openings: [
      { kind: 'win', s: 14.6, w: 1.4, y0: 1.6, h: 1.3, col: '#efefea', cols: 2, rows: 1, frame: { c: '#f2f2ee', w: 0.1 } },
      { kind: 'win', s: 16.6, w: 1.4, y0: 1.6, h: 1.3, col: '#f2f2ee', fill: 'louvres', frame: { c: '#f2f2ee', w: 0.1 } },
    ],
  });
  // ---- Jacinto 51 (east front, s from the south) ----
  const pb = '#e8a8a0';
  house(cb, {
    a: [-97.8, 368.0], b: [-99.2, 362.6], ring: [[-97.8, 368.0], [-99.2, 362.6], [-105.8, 364.2], [-106.6, 361.0], [-109.9, 361.8], [-107.7, 370.5]],
    eave: 7.0, wall: W, plinth: { y: 0.6, c: '#c9c6be', stone: true },
    bands: [{ y0: 0, y1: 7.0, c: pb, s0: 2.1, s1: 2.4 }, { y0: 0, y1: 7.0, c: pb, s0: 5.3, s1: 5.6 }, { y0: 0.6, y1: 1.0, c: pb, s0: 2.4, s1: 5.3 }],
    openings: [
      { kind: 'win', s: 1.0, w: 0.7, y0: 1.2, h: 0.8, col: '#efefea', frame: wf },
      { kind: 'win', s: 3.0, w: 0.9, y0: 1.0, h: 1.4, col: '#5a3a22', fill: 'louvres', frame: { c: pb, w: 0.14 } },
      { kind: 'door', s: 4.6, w: 0.9, y0: 0.05, h: 2.5, col: '#5a3a22', fill: 'panels', frame: { c: '#f4f4f0', w: 0.2 }, arch: 0.45 },
      { kind: 'french', s: 3.2, w: 1.0, y0: 3.7, h: 2.0, col: '#5a3a22', fill: 'louvres', frame: wf },
    ],
    balconies: [{ s0: 2.5, s1: 3.9, y: 3.5, d: 0.5, rail: '#8a4a2a', edge: '#ecebe6' }],
  });
  // ---- w665223629: the old timber house (south front, s from the west) ----
  const wood = mats.weathered('#ecebe4');
  const ht = house(cb, {
    a: [30.3, -369.8], b: [41.3, -372.4], ring: [[30.3, -369.8], [41.3, -372.4], [38.9, -382.2], [27.9, -379.5]],
    eave: 3.0, wall: wood, wallUV: 1.5, plinth: { y: 0.3, c: '#c9c4b8' }, roof: false,
    openings: [
      { kind: 'door', s: 1.8, w: 0.9, y0: 0.05, h: 2.2, col: '#5a3a22', fill: 'panels', frame: { c: '#5a3a22', w: 0.06 } },
      ...[5.2, 8.6].map((s): Opening => ({ kind: 'win', s, w: 1.0, y0: 0.9, h: 1.2, col: '#5a3a22', fill: 'panels', frame: { c: '#5a3a22', w: 0.06 } })),
    ],
  });
  for (let y = 0.35; y < 3.0; y += 0.25) cb.box(paintMat('#d8d6cf', 0.9, 0), ht.F, 0, ht.L, 0, 0.015, ht.g + y, ht.g + y + 0.02);
  for (const s of [0.4, 3.0]) cb.box(paintMat('#4a2e20', 0.8, 0), ht.F, s - 0.07, s + 0.07, 1.3, 1.44, ht.g, ht.g + 2.6);
  cb.box(paintMat('#4a2e20', 0.8, 0), ht.F, 0.4, 3.0, 1.3, 1.36, ht.g + 0.9, ht.g + 1.0);
  rangeRoof(cb, ht.F, ht.L, 10.0, ht.g + 3.0, 1.6, 0.8, '#c8703a');
}

const mod: RefModule = {
  name: 'cantinho-magico-teofilo-77',
  ids: [263129388, 263129386, 376977583, 376977584, 377482056, 376064943, 376067310, 376998974, 376998980, 377271882, 289703535, 377271855, 665223629, 376971693, 376971692],
  build,
};
export default mod;
