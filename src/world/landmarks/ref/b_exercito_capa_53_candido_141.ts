// Rua do Exército (OSM prédios w287038458, w287038465, w287049143, w294804077, w287073103), the Cândido dos Reis prédio
// w281810270, Rua António Capa 53 and Rua Almirante Cândido dos Reis 141 / 172, from Diogo's photos (Street View 2026-05),
// on the align.json fronts. Openings in the order the photos show them.
//  - w287038458, west front (s from the north): white over a blue-grey plinth: a roller window, the white door with a
//    lattice light.
//  - w287038465, east front (s from the south): cream, beige stone cladding on the ground floor: a white louvred double
//    door, the glazed aluminium entrance "129" under a glass-block panel, a roller window; windows above.
//  - w287049143, west front (s from the north): a white single storey: a roller window, the white door.
//  - w294804077, east front (s from the south): white over a pink plinth, grey frames: the glazed white door, a window
//    behind white louvres.
//  - w287073103, east front (s from the south): pale blue-grey single storey under a pierced parapet, stone frames: a
//    window, the teal door, a window.
//  - w281810270, east front (s from the south): cream single storey: the louvred window, the grille door.
//  - António Capa 53 (282030018), east front (s from the south): white under a tiled roof, grey plinth: the white door
//    "53" in a grey frame, the louvred window in a wide grey frame.
//  - Cândido 141 (281803696), east front (s from the south): modern white over dark grey under a grey canopy slab: the
//    recessed glazed door, windows under grey panels with flower boxes.
//  - Cândido 172 (281810260), west front (s from the north): green patterned azulejos on the ground floor: roller
//    windows, the grille door; white floors with a railed balcony above.
import * as THREE from 'three';
import { paintMat, rangeRoof, textTex } from './kit';
import type { CB } from './kit';
import type { RefModule } from './index';
import { house, mats, type Opening } from './facade';

const rep = (t: THREE.Texture) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };

function build(cb: CB) {
  const W = mats.plaster('#f6f6f2'), gr = '#8f9496', grey = { c: gr, w: 0.24 }, wf = { c: '#ecebe6', w: 0.08 }, stone = { c: '#d8d6cf', w: 0.14, stone: true };
  // ---- w287038458 (west front, s from the north) ----
  house(cb, {
    a: [-26.2, -258.3], b: [-24.8, -253.4], ring: [[-26.2, -258.3], [-24.8, -253.4], [-16.0, -255.9], [-17.3, -260.8]],
    eave: 3.6, wall: W, plinth: { y: 0.6, c: '#6f7a86' },
    openings: [
      { kind: 'win', s: 2.0, w: 0.9, y0: 1.0, h: 1.1, col: '#efefea', frame: wf, shutter: 0.95 },
      { kind: 'door', s: 3.8, w: 0.8, y0: 0.05, h: 2.3, col: '#f3f3ef', fill: 'iron', frame: wf },
    ],
  });
  // ---- w287038465 (east front, s from the south) ----
  const clad = new THREE.MeshStandardMaterial({ roughness: 0.5, map: rep(textTex(64, 64, (x) => { x.fillStyle = '#e6d6b4'; x.fillRect(0, 0, 64, 64); x.strokeStyle = '#d4c29e'; x.strokeRect(0.5, 0.5, 63, 31); x.strokeRect(0.5, 32.5, 63, 31); })) });
  cb.b.setUV(clad, 0.8);
  const h465 = house(cb, {
    a: [-1.5, -254.6], b: [-4.2, -264.3], ring: [[-1.5, -254.6], [-4.2, -264.3], [-10.4, -262.6], [-9.2, -258.2], [-10.7, -257.7], [-9.2, -252.5], [-7.9, -252.9]],
    eave: 11.0, wall: mats.plaster('#f0e0b8'), base: { y: 3.0, m: clad, uv: 0.8 }, plinth: { y: 0.05, c: '#c4b490' },
    openings: [
      { kind: 'door2', s: 2.3, w: 1.1, y0: 0.05, h: 2.3, col: '#f2f2ee', fill: 'louvres', frame: wf },
      { kind: 'door', s: 3.6, w: 1.0, y0: 0.05, h: 2.4, col: '#dfe6ea', fill: 'glass', cols: 2, rows: 3, frame: { c: '#d8d8d4', w: 0.08 } },
      { kind: 'win', s: 5.4, w: 1.0, y0: 1.2, h: 1.1, col: '#efefea', frame: wf, shutter: 0.9 },
      ...[2.3, 5.4, 8.0].flatMap((s) => [3.8, 6.6, 9.2].map((y0): Opening => ({ kind: 'win', s, w: 1.0, y0, h: 1.2, col: '#efefea', frame: wf, shutter: 0.6 }))),
    ],
  });
  const glassBlk = new THREE.MeshStandardMaterial({ roughness: 0.15, metalness: 0.2, map: rep(textTex(32, 32, (x) => { x.fillStyle = '#c9d8e0'; x.fillRect(0, 0, 32, 32); x.strokeStyle = '#eef2f4'; x.lineWidth = 2; x.strokeRect(1, 1, 14, 14); x.strokeRect(17, 1, 14, 14); x.strokeRect(1, 17, 14, 14); x.strokeRect(17, 17, 14, 14); })) });
  cb.b.setUV(glassBlk, 0.4);
  cb.box(glassBlk, h465.F, 3.1, 4.1, -0.01, 0.02, h465.g + 3.4, h465.g + 4.2);
  // ---- w287049143 (west front, s from the north) ----
  house(cb, {
    a: [-59.8, -254.4], b: [-57.8, -246.7], ring: [[-59.8, -254.4], [-57.8, -246.7], [-47.8, -249.2], [-49.7, -257.0], [-52.0, -256.4]],
    eave: 3.6, parapet: 4.0, wall: W, plinth: { y: 0.4, c: '#3f4448' },
    openings: [
      { kind: 'win', s: 5.6, w: 0.8, y0: 1.0, h: 1.1, col: '#efefea', frame: wf, shutter: 0.95 },
      { kind: 'door', s: 6.9, w: 0.8, y0: 0.05, h: 2.3, col: '#f3f3ef', fill: 'glass', cols: 1, rows: 2, frame: wf },
    ],
  });
  // ---- w294804077 (east front, s from the south) ----
  house(cb, {
    a: [-65.0, -246.0], b: [-66.8, -252.5], ring: [[-65.0, -246.0], [-66.8, -252.5], [-77.0, -249.7], [-79.1, -249.1], [-78.2, -245.9], [-75.6, -246.6], [-75.2, -245.5], [-74.5, -245.7], [-73.9, -243.6]],
    eave: 3.6, parapet: 4.2, wall: W, plinth: { y: 0.7, c: '#e8b8b0' },
    openings: [
      { kind: 'door', s: 1.5, w: 0.75, y0: 0.05, h: 2.3, col: '#f3f3ef', fill: 'glass', cols: 1, rows: 3, frame: grey },
      { kind: 'win', s: 4.0, w: 1.0, y0: 1.0, h: 1.2, col: '#f2f2ee', fill: 'louvres', frame: grey },
    ],
  });
  // ---- w287073103 (east front, s from the south) ----
  const h103 = house(cb, {
    a: [-32.7, -253.4], b: [-34.5, -260.4], ring: [[-32.7, -253.4], [-34.5, -260.4], [-43.2, -258.2], [-45.6, -257.6], [-43.9, -250.5]],
    eave: 3.3, parapet: 4.0, wall: mats.plaster('#d8e4ec'), plinth: { y: 0.6, c: '#e2dcd0', stone: true },
    openings: [
      { kind: 'win', s: 3.0, w: 0.8, y0: 1.0, h: 1.2, col: '#efefea', cols: 2, rows: 2, frame: stone },
      { kind: 'door', s: 4.4, w: 0.8, y0: 0.05, h: 2.35, col: '#2f6a6a', fill: 'panels', frame: stone },
      { kind: 'win', s: 5.9, w: 0.9, y0: 1.0, h: 1.2, col: '#efefea', cols: 2, rows: 2, frame: stone },
    ],
  });
  for (let s = 0.6; s < h103.L - 0.4; s += 0.6) cb.box(paintMat('#5c6164', 0.9, 0), h103.F, s, s + 0.2, -0.2, -0.19, h103.g + 3.55, h103.g + 3.75);
  // ---- w281810270 (east front, s from the south) ----
  house(cb, {
    a: [-125.5, -221.6], b: [-127.1, -227.6], ring: [[-125.5, -221.6], [-127.1, -227.6], [-135.4, -225.3], [-133.7, -219.2]],
    eave: 3.4, parapet: 3.8, wall: mats.plaster('#efe6cc'), plinth: { y: 0.4, c: '#d6cdb4' },
    openings: [
      { kind: 'win', s: 2.5, w: 1.0, y0: 1.0, h: 1.2, col: '#f2f2ee', fill: 'louvres', frame: wf },
      { kind: 'door', s: 4.5, w: 0.7, y0: 0.05, h: 2.3, col: '#f3f3ef', fill: 'iron', frame: wf },
    ],
  });
  // ---- António Capa 53 (east front, s from the south) ----
  const h53 = house(cb, {
    a: [-99.1, -239.3], b: [-100.5, -244.7], ring: [[-99.1, -239.3], [-100.5, -244.7], [-107.3, -243.0], [-105.9, -237.5]],
    eave: 3.3, wall: W, plinth: { y: 0.6, c: gr }, roof: false,
    openings: [
      { kind: 'door', s: 1.6, w: 0.75, y0: 0.05, h: 2.3, col: '#f3f3ef', fill: 'glass', cols: 1, rows: 3, frame: grey },
      { kind: 'win', s: 4.0, w: 1.0, y0: 1.0, h: 1.2, col: '#f2f2ee', fill: 'louvres', frame: { c: gr, w: 0.3 } },
    ],
  });
  rangeRoof(cb, h53.F, h53.L, 6.9, h53.g + 3.3, 1.6, 0.35, '#b5654a');
  // ---- Cândido 141 (east front, s from the south) ----
  const h141 = house(cb, {
    a: [-152.7, -204.3], b: [-154.3, -209.9], ring: [[-152.7, -204.3], [-153.6, -207.3], [-156.0, -206.7], [-156.4, -208.4], [-154.1, -209.0], [-154.3, -209.9], [-163.4, -207.4], [-165.1, -207.0], [-163.5, -201.4], [-162.4, -201.7]],
    eave: 7.8, wall: W, plinth: { y: 0.9, c: '#5c6164' },
    openings: [
      { kind: 'door', s: 1.2, w: 0.9, y0: 0.05, h: 2.4, col: '#c9ccce', fill: 'glass', cols: 1, rows: 2, frame: { c: '#7d8386', w: 0.3 } },
      ...[3.4, 5.2].map((s): Opening => ({ kind: 'win', s, w: 1.1, y0: 1.1, h: 1.1, col: '#efefea', cols: 2, rows: 1, frame: { c: '#3a3c3e', w: 0.05 } })),
      ...[2.2, 4.6].map((s): Opening => ({ kind: 'win', s, w: 1.2, y0: 4.4, h: 1.3, col: '#efefea', frame: wf, shutter: 0.6 })),
    ],
  });
  for (const s of [3.4, 5.2]) cb.box(paintMat('#7d8386', 0.7, 0), h141.F, s - 0.6, s + 0.6, -0.01, 0.03, h141.g + 2.3, h141.g + 3.0);
  cb.box(paintMat('#7d8386', 0.7, 0), h141.F, 0.3, h141.L, 0, 1.0, h141.g + 3.1, h141.g + 3.4);
  // ---- Cândido 172 (west front, s from the north) ----
  const greenAz = new THREE.MeshStandardMaterial({ roughness: 0.3, map: rep(textTex(32, 32, (x) => { x.fillStyle = '#e8efe4'; x.fillRect(0, 0, 32, 32); x.fillStyle = '#4f8a6a'; x.beginPath(); x.arc(0, 0, 10, 0, 7); x.arc(32, 0, 10, 0, 7); x.fill(); x.beginPath(); x.arc(0, 32, 10, 0, 7); x.arc(32, 32, 10, 0, 7); x.fill(); x.beginPath(); x.arc(16, 16, 7, 0, 7); x.fill(); })) });
  cb.b.setUV(greenAz, 0.3);
  house(cb, {
    a: [-149.0, -221.6], b: [-147.3, -215.6], ring: [[-149.0, -221.6], [-147.3, -215.6], [-142.3, -217.0], [-143.9, -223.0]],
    eave: 9.4, wall: W, base: { y: 3.0, m: greenAz, uv: 0.3 }, plinth: { y: 0.4, c: '#3f4448' },
    openings: [
      ...[1.4, 3.2].map((s): Opening => ({ kind: 'win', s, w: 0.9, y0: 1.0, h: 1.1, col: '#efefea', frame: wf, shutter: 0.9 })),
      { kind: 'door', s: 4.6, w: 0.75, y0: 0.05, h: 2.3, col: '#d9dcda', fill: 'iron', frame: wf },
      ...[1.6, 4.0].flatMap((s) => [3.6, 6.4].map((y0): Opening => ({ kind: 'french', s, w: 1.1, y0, h: 2.0, col: '#efefea', frame: wf, shutter: 0.5 }))),
    ],
    balconies: [3.5, 6.3].map((y) => ({ s0: 0.3, s1: 5.6, y, d: 0.9, rail: '#2c2f31', edge: '#ecebe6' })),
  });
}

const mod: RefModule = { name: 'exercito-capa-53-candido-141', ids: [287038458, 287038465, 287049143, 294804077, 287073103, 281810270, 282030018, 281803696, 281810260], build };
export default mod;
