// More houses round the west and south edges of the centre (OSM prédios w376083415, w376083414, w377497690,
// w376236577, w376236578, w287049131, w287049141, w287073100, w282030005 and António Passos 26), from Diogo's photos
// (Street View 2026-05), on the align.json fronts. Openings in the order the photos show them.
//  - w376083415 (Manuel d'Arriaga), south front (s from the west): a four-storey block over a beige stone-tile dado:
//    the glazed entrance "30" between wide railed windows; green-railed balconies above, a yellow panel over the door.
//  - w376083414 (Infante D. Henrique), east front (s from the south): white over a rubble-stone plinth: the grille door,
//    two roller windows under brown lintels; a long balcony fronted with blue-and-white azulejos upstairs.
//  - w377497690 (António Passos), north front (s from the east): a modern white block over grey stone blocks: small
//    windows; a recessed loggia of windows inside a white frame upstairs.
//  - w376236577 (Ramirez), east front (s from the south): white, an ochre corner strip: the brown door with an iron oval,
//    a brown door; a balcony with an iron rail upstairs.
//  - w376236578, east front (s from the south): green patterned azulejos: the window behind green louvres, the grey
//    grille door.
//  - w287049131, east front (s from the south): cream over marble: the wide window in a brown frame, a roller window, the
//    glazed door; windows above.
//  - w287049141, west front (s from the north): a modern block: the glass entrance "30" in a dark frame on a grey bay, a
//    window, a gate of black bars.
//  - w287073100, east front (s from the south): a white single storey under a cream parapet: roller windows, the door.
//  - António Passos 26 (289693852), west front (s from the north): white: a roller window, the white door.
//  - w282030005, west front: unfinished brick with a white door.
import * as THREE from 'three';
import { paintMat, textTex } from './kit';
import type { CB } from './kit';
import type { RefModule } from './index';
import { house, mats, type Opening } from './facade';

const rep = (t: THREE.Texture) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };

function build(cb: CB) {
  const W = mats.plaster('#f6f6f2'), wf = { c: '#ecebe6', w: 0.08 };
  // ---- w376083415 (south front, s from the west) ----
  const tiles = new THREE.MeshStandardMaterial({ roughness: 0.5, map: rep(textTex(64, 64, (x) => { x.fillStyle = '#d9c4a4'; x.fillRect(0, 0, 64, 64); x.strokeStyle = '#c4ae8c'; x.strokeRect(0.5, 0.5, 63, 31); x.strokeRect(0.5, 32.5, 63, 31); })) });
  cb.b.setUV(tiles, 0.8);
  const g415: Opening[] = [], u415: Opening[] = [];
  for (const s of [2.2, 5.8, 9.4, 12.0, 15.8, 19.4, 23.0]) g415.push({ kind: 'win', s, w: 2.0, y0: 1.0, h: 1.4, col: '#efefea', cols: 3, rows: 1, frame: wf });
  for (const y0 of [3.6, 6.4, 9.2]) for (const s of [2.2, 5.8, 9.4, 12.0, 15.8, 19.4, 23.0]) u415.push({ kind: 'french', s, w: 1.6, y0, h: 2.1, col: '#efefea', frame: wf, shutter: 0.5 });
  const h415 = house(cb, {
    a: [-217.4, -101.3], b: [-193.4, -107.8], ring: [[-217.4, -101.3], [-193.4, -107.8], [-195.9, -116.6], [-205.5, -114.1], [-211.5, -112.5], [-219.8, -110.3]],
    eave: 12.0, wall: W, base: { y: 1.4, m: tiles, uv: 0.8 }, plinth: { y: 0.05, c: '#b9a888' },
    openings: [...g415, { kind: 'door', s: 13.9, w: 1.0, y0: 0.05, h: 2.5, col: '#e9ecee', fill: 'glass', cols: 1, rows: 3, frame: { c: '#ecebe6', w: 0.2 } }, ...u415],
    balconies: [3.5, 6.3, 9.1].flatMap((y) => [{ s0: 0.4, s1: 12.9, y, d: 1.0, rail: '#2f6a4a', edge: '#f3f2ee' }, { s0: 14.9, s1: 24.6, y, d: 1.0, rail: '#2f6a4a', edge: '#f3f2ee' }]),
  });
  cb.box(mats.plaster('#e8c04a'), h415.F, 13.2, 14.6, -0.01, 0.02, h415.g + 3.2, h415.g + 12.0);
  // ---- w376083414 (east front, s from the south) ----
  const rubble = new THREE.MeshStandardMaterial({ roughness: 0.95, map: rep(textTex(64, 32, (x) => { x.fillStyle = '#8a8070'; x.fillRect(0, 0, 64, 32); for (let i = 0; i < 18; i++) { x.fillStyle = ['#b8ad98', '#a09582', '#c9bfa8'][i % 3]; x.beginPath(); x.ellipse((i * 23) % 64, (i * 13) % 32, 6 + (i % 3) * 2, 4 + (i % 2) * 2, 0, 0, 7); x.fill(); } })) });
  cb.b.setUV(rubble, 0.8);
  const azul = new THREE.MeshStandardMaterial({ roughness: 0.3, map: rep(textTex(32, 32, (x) => { x.fillStyle = '#eef0f4'; x.fillRect(0, 0, 32, 32); x.strokeStyle = '#3a5a9a'; x.lineWidth = 2; x.beginPath(); x.arc(16, 16, 9, 0, 7); x.moveTo(16, 0); x.lineTo(16, 32); x.moveTo(0, 16); x.lineTo(32, 16); x.stroke(); })) });
  cb.b.setUV(azul, 0.3);
  const h414 = house(cb, {
    a: [-195.9, -116.6], b: [-199.0, -127.9], ring: [[-195.9, -116.6], [-199.0, -127.9], [-208.5, -125.3], [-205.5, -114.1]],
    eave: 6.6, wall: W, base: { y: 0.9, m: rubble, uv: 0.8 }, plinth: { y: 0.05, c: '#6a6050' },
    openings: [
      { kind: 'door', s: 5.0, w: 0.8, y0: 0.05, h: 2.35, col: '#e9ecee', fill: 'iron', frame: { c: '#a8582e', w: 0.08 } },
      ...[7.4, 9.4].map((s): Opening => ({ kind: 'win', s, w: 1.0, y0: 1.0, h: 1.1, col: '#efefea', frame: { c: '#a8582e', w: 0.08 }, shutter: 0.95 })),
      ...[5.0, 7.4, 9.4].map((s): Opening => ({ kind: 'win', s, w: 1.0, y0: 4.2, h: 1.2, col: '#efefea', frame: wf, shutter: 0.8 })),
    ],
  });
  cb.box(mats.plaster('#f3f2ee'), h414.F, 3.5, 11.5, 0, 0.9, h414.g + 3.0, h414.g + 3.2);
  cb.box(azul, h414.F, 3.5, 11.5, 0.84, 0.92, h414.g + 3.2, h414.g + 3.85);
  for (let s = 3.6; s < 11.5; s += 0.14) cb.box(paintMat('#1d1e20', 0.5, 0.4), h414.F, s, s + 0.02, 0.86, 0.88, h414.g + 3.85, h414.g + 4.25);
  // ---- w377497690 (north front, s from the east) ----
  const blocks = new THREE.MeshStandardMaterial({ roughness: 0.8, map: rep(textTex(64, 32, (x) => { x.fillStyle = '#b9b6ae'; x.fillRect(0, 0, 64, 32); x.strokeStyle = '#9a978f'; x.strokeRect(0.5, 0.5, 31, 15); x.strokeRect(32.5, 0.5, 31, 15); x.strokeRect(16.5, 16.5, 31, 15); })) });
  cb.b.setUV(blocks, 0.8);
  const h690 = house(cb, {
    a: [-107.5, 202.7], b: [-120.1, 206.0], ring: [[-107.5, 202.7], [-120.1, 206.0], [-118.5, 211.9], [-106.0, 208.6]],
    eave: 6.6, wall: W, base: { y: 2.0, m: blocks, uv: 0.8 }, plinth: { y: 0.05, c: '#8a877f' },
    openings: [3.5, 7.0, 10.5].flatMap((s): Opening[] => [{ kind: 'win', s, w: 0.9, y0: 1.2, h: 0.7, col: '#efefea', cols: 2, rows: 1, frame: wf }, { kind: 'win', s, w: 1.1, y0: 4.0, h: 1.1, col: '#efefea', cols: 2, rows: 1, frame: wf }]),
  });
  cb.box(paintMat('#efeee9', 0.7, 0), h690.F, 1.5, 12.5, 0, 0.4, h690.g + 3.3, h690.g + 3.6);
  cb.box(paintMat('#efeee9', 0.7, 0), h690.F, 1.5, 12.5, 0, 0.4, h690.g + 5.6, h690.g + 5.9);
  // ---- w376236577 and w376236578 (east fronts, s from the south) ----
  house(cb, {
    a: [-218.3, -74.1], b: [-219.6, -79.2], ring: [[-218.3, -74.1], [-219.6, -79.2], [-230.8, -76.4], [-232.5, -76.0], [-231.8, -73.0], [-228.9, -73.7], [-228.3, -71.4]],
    eave: 6.6, wall: W, plinth: { y: 0.4, c: '#e2dfd8' }, bands: [{ y0: 0, y1: 6.6, c: '#e8c04a', s0: 0, s1: 0.2 }],
    openings: [
      { kind: 'door', s: 1.3, w: 0.8, y0: 0.05, h: 2.35, col: '#4a2e20', fill: 'iron', frame: wf },
      { kind: 'door', s: 3.6, w: 0.8, y0: 0.05, h: 2.35, col: '#4a2e20', fill: 'panels', frame: wf },
      { kind: 'french', s: 2.4, w: 1.0, y0: 3.4, h: 2.0, col: '#efefea', frame: wf, shutter: 0.6 },
    ],
    balconies: [{ s0: 1.0, s1: 3.8, y: 3.3, d: 0.8, rail: '#1d1e20', edge: '#ecebe6' }],
  });
  const green = new THREE.MeshStandardMaterial({ roughness: 0.3, map: rep(textTex(32, 32, (x) => { x.fillStyle = '#e8efe4'; x.fillRect(0, 0, 32, 32); x.fillStyle = '#3f8a5a'; x.beginPath(); x.arc(0, 0, 10, 0, 7); x.arc(32, 0, 10, 0, 7); x.fill(); x.beginPath(); x.arc(0, 32, 10, 0, 7); x.arc(32, 32, 10, 0, 7); x.fill(); x.beginPath(); x.arc(16, 16, 7, 0, 7); x.fill(); })) });
  house(cb, {
    a: [-219.6, -79.2], b: [-220.9, -84.0], ring: [[-219.6, -79.2], [-220.9, -84.0], [-232.0, -81.2], [-230.8, -76.4]],
    eave: 3.2, parapet: 3.5, wall: green, wallUV: 0.3, plinth: { y: 0.4, c: '#3f4448' }, cornice: '#ecebe6',
    openings: [
      { kind: 'win', s: 1.2, w: 0.75, y0: 1.0, h: 1.2, col: '#1f5a3e', fill: 'louvres', frame: { c: '#f3f2ee', w: 0.1 } },
      { kind: 'door', s: 3.0, w: 0.75, y0: 0.05, h: 2.3, col: '#9aa0a3', fill: 'iron', frame: { c: '#f3f2ee', w: 0.1 } },
    ],
  });
  // ---- w287049131 (east front, s from the south) ----
  house(cb, {
    a: [3.1, -237.8], b: [1.4, -243.9], ring: [[3.1, -237.8], [1.4, -243.9], [-5.4, -242.0], [-3.7, -235.9]],
    eave: 9.2, wall: mats.plaster('#efe6d0'), plinth: { y: 0.8, c: '#5f6467', stone: true },
    openings: [
      { kind: 'win', s: 2.8, w: 1.3, y0: 1.0, h: 1.2, col: '#efefea', cols: 2, rows: 1, frame: { c: '#d8d6cf', w: 0.16, stone: true } },
      { kind: 'win', s: 4.4, w: 0.7, y0: 0.9, h: 1.3, col: '#efefea', frame: wf, shutter: 0.95 },
      { kind: 'door', s: 5.4, w: 0.7, y0: 0.05, h: 2.3, col: '#f3f3ef', fill: 'glass', cols: 1, rows: 3, frame: wf },
      ...[2.8, 4.8].flatMap((s) => [3.9, 6.7].map((y0): Opening => ({ kind: 'win', s, w: 1.0, y0, h: 1.2, col: '#efefea', frame: wf, shutter: 0.6 }))),
    ],
  });
  // ---- w287049141 (west front, s from the north) ----
  const h141 = house(cb, {
    a: [-54.9, -236.2], b: [-53.0, -229.1], ring: [[-54.9, -236.2], [-53.0, -229.1], [-45.2, -231.2], [-33.5, -234.4], [-35.4, -241.3], [-39.7, -240.2], [-43.2, -239.3]],
    eave: 12.0, wall: W, plinth: { y: 0.1, c: '#9aa0a3' },
    bands: [{ y0: 0, y1: 3.0, c: '#c4c8ca', s0: 0, s1: 2.6 }],
    openings: [
      { kind: 'door2', s: 1.3, w: 2.0, y0: 0.05, h: 2.6, col: '#e9ecee', fill: 'glass', cols: 1, rows: 1, frame: { c: '#3a3c3e', w: 0.12 } },
      { kind: 'win', s: 3.5, w: 0.9, y0: 0.9, h: 1.2, col: '#efefea', cols: 2, rows: 1, frame: { c: '#2f5a3e', w: 0.06 } },
      ...[1.3, 3.5, 5.6].flatMap((s) => [3.8, 6.6, 9.4].map((y0): Opening => ({ kind: 'win', s, w: 1.1, y0, h: 1.3, col: '#efefea', frame: wf, shutter: 0.6 }))),
    ],
  });
  for (let s = 4.6; s < 5.6; s += 0.14) cb.box(paintMat('#1d1e20', 0.5, 0.4), h141.F, s, s + 0.06, 0, 0.05, h141.g, h141.g + 2.4);
  cb.plane(textTex(64, 64, (x) => { x.clearRect(0, 0, 64, 64); x.fillStyle = '#3a3c3e'; x.font = 'bold 44px serif'; x.fillText('30', 6, 48); }), h141.F, 1.3, 0.03, h141.g + 2.9, 0.35, 0.35, { transparent: true });
  // ---- w287073100 (east front, s from the south) ----
  house(cb, {
    a: [-28.0, -235.3], b: [-30.1, -243.0], ring: [[-28.0, -235.3], [-30.1, -243.0], [-34.8, -241.8], [-32.7, -234.1], [-32.3, -234.2]],
    eave: 3.4, parapet: 3.9, wall: W, plinth: { y: 0.3, c: '#e2dfd8' }, cornice: '#efe6c8',
    openings: [
      { kind: 'win', s: 4.4, w: 0.85, y0: 1.0, h: 1.1, col: '#efefea', frame: wf, shutter: 0.95 },
      { kind: 'door', s: 5.6, w: 0.75, y0: 0.05, h: 2.3, col: '#f3f3ef', fill: 'panels', frame: wf },
      { kind: 'win', s: 7.0, w: 1.0, y0: 1.0, h: 1.1, col: '#efefea', frame: wf, shutter: 0.95 },
    ],
  });
  // ---- António Passos 26 (west front, s from the north) ----
  house(cb, {
    a: [-93.6, 221.6], b: [-91.4, 229.0], ring: [[-93.6, 221.6], [-91.4, 229.0], [-84.3, 227.0], [-86.4, 219.6], [-87.0, 219.8]],
    eave: 3.4, parapet: 3.9, wall: W, plinth: { y: 0.5, c: '#d6d0c2', stone: true }, cornice: '#ecebe6',
    openings: [
      { kind: 'win', s: 1.8, w: 0.9, y0: 1.0, h: 1.2, col: '#efefea', frame: wf, shutter: 0.95 },
      { kind: 'door', s: 3.3, w: 0.75, y0: 0.05, h: 2.3, col: '#f3f3ef', fill: 'glass', cols: 1, rows: 3, frame: wf },
    ],
  });
  // ---- w282030005 (west front, s from the north) ----
  const brick = new THREE.MeshStandardMaterial({ roughness: 0.9, map: rep(textTex(32, 16, (x) => { x.fillStyle = '#b0603a'; x.fillRect(0, 0, 32, 16); x.strokeStyle = '#8a4a2e'; x.strokeRect(0.5, 0.5, 31, 7); x.strokeRect(-15.5, 8.5, 31, 7); x.strokeRect(16.5, 8.5, 31, 7); })) });
  house(cb, {
    a: [-114.7, -214.2], b: [-114.0, -211.3], ring: [[-114.7, -214.2], [-114.0, -211.3], [-106.9, -213.1], [-107.7, -215.8]],
    eave: 4.0, wall: brick, wallUV: 0.5, plinth: { y: 0.1, c: '#8a4a2e' },
    openings: [{ kind: 'door', s: 1.5, w: 0.75, y0: 0.05, h: 2.3, col: '#f3f3ef', fill: 'panels', frame: { c: '#d8d8d4', w: 0.06 } }],
  });
}

const mod: RefModule = { name: 'arriaga-prediotiles-ramirez-577', ids: [376083415, 376083414, 377497690, 376236577, 376236578, 287049131, 287049141, 287073100, 289693852, 282030005], build };
export default mod;
