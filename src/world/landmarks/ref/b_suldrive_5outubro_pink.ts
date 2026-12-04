// The peach block on Rua General Humberto Delgado with the Suldrive school (OSM 1537677045), the pink block at Rua 5 de
// Outubro w1537677039, Rua do Exército 23 / 24 and prédios w376217299 / w376222515 / w376222522, Rua Dr. José Guimarães
// 39, Rua Jacinto José de Andrade 56 / 54 / 73, Rua Dom Pedro V 1 and Avenida da República 235, from Diogo's photos
// (Street View 2026-05), on the align.json fronts. Openings in the order the photos show them.
//  - The Suldrive block (1537677045), east front (s from the south): peach over a cream stone base with terracotta
//    pilasters (as its corner neighbour): a narrow window, the Suldrive shop window, a window, the arched glass door,
//    another shop window; balconies above.
//  - 5 de Outubro w1537677039, north front (s from the east): pink: shop windows, the beauty centre under its white
//    fascia, the shop under a red awning; balconies with brown X rails above.
//  - Exército 23 (376080716), north front (s from the east): pale yellow: roller windows in white stone frames, the
//    recessed entrance "23"; green-railed balconies.
//  - Exército 24 (376217320), south front (s from the west): derelict, peeling: the grey glazed double door in an arched
//    frame, a boarded door, a sprayed heart beside it.
//  - José Guimarães 39 (376217319), south front (s from the west): derelict under a moulded cornice: two bricked-up
//    openings in round-headed stone frames.
//  - w376217299, east front (s from the south): white over a beige dado: louvred windows, the white door, the carved
//    brown door with a wrought light; small balconies above.
//  - w376222515, south front (s from the west): white: three portholes, the grey roller garage under a small arched
//    light; solid white balconies above.
//  - w376222522, east front (s from the south): white with grey stone frames: casements, the recessed entrance.
//  - Jacinto 56 (377307028), west front (s from the north): white over a cream dado: the brown door, a brown louvred
//    window; a yellow balustraded balcony.
//  - Jacinto 54 (377307029), west front (s from the north): modern white and grey: the grey roller door, a louvred
//    window; a glass balcony above.
//  - Jacinto 73 (377303023), east front (s from the south): white under a panelled cornice: green louvred windows and
//    the green door.
//  - Dom Pedro V 1 (289703547), south front (s from the west): yellow over grey marble: a louvred window, two barred
//    windows; a grey balcony box above.
//  - República 235 (376092896), east front: a yellow bay of the arcade block: an arch, balconies above.
import * as THREE from 'three';
import { paintMat, textTex } from './kit';
import type { CB } from './kit';
import type { RefModule } from './index';
import { house, mats, type Opening } from './facade';

function build(cb: CB) {
  const W = mats.plaster('#f6f6f2'), wf = { c: '#ecebe6', w: 0.08 };
  // ---- the Suldrive block (east front, s from the south) ----
  const pf = { c: '#f2ead8', w: 0.14 };
  const os: Opening[] = [
    { kind: 'win', s: 0.6, w: 0.6, y0: 0.6, h: 2.2, col: '#8e9ca6', frame: pf },
    { kind: 'win', s: 3.0, w: 2.4, y0: 0.6, h: 2.0, col: '#c9ccce', cols: 2, rows: 1, frame: pf },
    { kind: 'win', s: 5.0, w: 1.0, y0: 0.6, h: 2.0, col: '#8e9ca6', frame: pf },
    { kind: 'door', s: 6.4, w: 1.1, y0: 0.05, h: 2.8, col: '#e8eaea', fill: 'glass', cols: 2, rows: 3, frame: pf, arch: 0.5 },
    { kind: 'win', s: 8.4, w: 2.0, y0: 0.6, h: 2.0, col: '#8e9ca6', cols: 1, rows: 1, frame: pf },
    ...[11.0, 13.6, 15.8].map((s): Opening => ({ kind: 'win', s, w: 1.6, y0: 0.6, h: 2.0, col: '#8e9ca6', cols: 2, rows: 1, frame: pf })),
  ];
  for (let s = 1.6; s < 16.5; s += 3.0) for (const y0 of [4.0, 6.8, 9.6, 12.4]) os.push({ kind: 'win', s, w: 1.1, y0, h: 1.3, col: '#efefea', frame: wf, shutter: 0.6 });
  const hs = house(cb, {
    a: [-232.4, 212.8], b: [-237.0, 196.6], ring: [[-232.4, 212.8], [-237.0, 196.6], [-248.2, 199.6], [-245.9, 209.6], [-242.6, 221.1], [-235.0, 219.1]],
    eave: 15.0, wall: mats.plaster('#f0b890'), plinth: { y: 1.0, c: '#ece2cc', stone: true }, openings: os,
    balconies: [3.6, 6.4].map((y) => ({ s0: 3.4, s1: 7.4, y, d: 0.8, rail: '#1d3a2a', edge: '#ecebe6' })),
  });
  for (const s of [1.4, 9.8, 14.8]) cb.box(paintMat('#c8603a', 0.8, 0), hs.F, s - 0.15, s + 0.15, 0, 0.06, hs.g + 1.0, hs.g + 3.2);
  cb.box(paintMat('#f2ead8', 0.8, 0), hs.F, 0, hs.L, 0, 0.7, hs.g + 3.2, hs.g + 3.5);
  // ---- 5 de Outubro w1537677039 (north front, s from the east) ----
  const pink = '#f0c8c0';
  const o39: Opening[] = [
    { kind: 'win', s: 15.2, w: 2.0, y0: 0.5, h: 2.0, col: '#8e9ca6', cols: 1, rows: 1, frame: wf },
    { kind: 'door', s: 16.8, w: 0.9, y0: 0.4, h: 2.4, col: '#c9d8e0', fill: 'glass', cols: 1, rows: 1, frame: wf },
    { kind: 'win', s: 18.8, w: 2.2, y0: 0.5, h: 2.0, col: '#6a5a4a', cols: 2, rows: 2, frame: { c: '#f2f2ee', w: 0.12 } },
  ];
  for (const s of [2.0, 5.0, 8.0, 11.0]) o39.push({ kind: 'win', s, w: 2.2, y0: 0.5, h: 2.0, col: '#8e9ca6', cols: 2, rows: 1, frame: wf });
  for (let s = 2.0; s < 20; s += 3.0) for (const y0 of [3.8, 6.6, 9.4, 12.2]) o39.push({ kind: 'french', s, w: 1.1, y0, h: 2.0, col: '#efefea', frame: wf, shutter: 0.5 });
  const h39 = house(cb, {
    a: [-275.4, 121.2], b: [-295.0, 126.9], ring: [[-275.4, 121.2], [-295.0, 126.9], [-303.2, 140.2], [-293.5, 146.4], [-287.6, 136.9], [-272.9, 133.1]],
    eave: 15.5, wall: mats.plaster(pink), plinth: { y: 0.5, c: '#a87868' }, openings: o39,
    balconies: [3.6, 6.4, 9.2, 12.0].flatMap((y) => [5.0, 11.0, 17.0].map((s) => ({ s0: s - 1.6, s1: s + 1.6, y, d: 0.9, rail: '#6a2e24', edge: '#f2f2ee' }))),
  });
  cb.box(paintMat('#f4f2ee', 0.8, 0), h39.F, 14.0, 17.6, 0, 0.3, h39.g + 2.6, h39.g + 3.2);
  cb.plane(textTex(160, 32, (x) => { x.fillStyle = '#f4f2ee'; x.fillRect(0, 0, 160, 32); x.fillStyle = '#5a4a3a'; x.font = 'italic 18px serif'; x.fillText('Beauty Center', 14, 22); }), h39.F, 15.8, 0.32, h39.g + 2.9, 3.2, 0.55);
  const awn = textTex(16, 16, (x) => { for (let i = 0; i < 4; i++) { x.fillStyle = i % 2 ? '#f4f2ee' : '#c83a3a'; x.fillRect(i * 4, 0, 4, 16); } });
  awn.wrapS = awn.wrapT = THREE.RepeatWrapping;
  const awm = new THREE.MeshStandardMaterial({ roughness: 0.8, map: awn, side: THREE.DoubleSide });
  cb.b.setUV(awm, 0.4);
  cb.box(awm, h39.F, 17.6, 20.0, 0, 1.0, h39.g + 2.7, h39.g + 2.8);
  // ---- Exército 23 (north front, s from the east) ----
  const o23: Opening[] = [{ kind: 'door', s: 14.4, w: 1.2, y0: 0.05, h: 2.5, col: '#e8c860', fill: 'glass', cols: 1, rows: 1, frame: { c: '#f2f2ee', w: 0.3 } }];
  for (let s = 1.6; s < 24; s += 2.8) {
    if (Math.abs(s - 14.4) > 1.2) o23.push({ kind: 'win', s, w: 1.2, y0: 1.0, h: 1.3, col: '#efefea', frame: { c: '#f2f2ee', w: 0.22 }, shutter: 0.9 });
    for (const y0 of [3.8, 6.8]) o23.push({ kind: 'french', s, w: 1.1, y0, h: 2.1, col: '#efefea', frame: { c: '#f2f2ee', w: 0.2 }, shutter: 0.5 });
  }
  house(cb, {
    a: [-224.6, -222.9], b: [-248.4, -216.2], ring: [[-224.6, -222.9], [-248.4, -216.2], [-245.4, -205.3], [-237.5, -207.4], [-236.5, -207.7], [-237.8, -212.5], [-232.7, -213.9], [-222.9, -216.5]],
    eave: 10.6, wall: mats.plaster('#f2e2a8'), plinth: { y: 0.3, c: '#c9b480' }, openings: o23,
    balconies: [3.6, 6.6].flatMap((y) => [6.0, 9.0, 11.8, 17.2].map((s) => ({ s0: s - 0.8, s1: s + 0.8, y, d: 0.6, rail: '#3a6a4a', edge: '#ecebe6' }))),
  });
  // ---- Exército 24 (south front, s from the west) ----
  const peel = mats.weathered('#ecebe6');
  const h24 = house(cb, {
    a: [-210.1, -236.3], b: [-203.4, -238.2], ring: [[-210.1, -236.3], [-203.4, -238.2], [-204.8, -243.5], [-211.5, -241.7]],
    eave: 3.8, wall: peel, wallUV: 3, plinth: { y: 0.3, c: '#c9c4b8' }, cornice: '#d8d6cf',
    openings: [
      { kind: 'door2', s: 1.0, w: 1.4, y0: 0.05, h: 2.8, col: '#c9ccce', fill: 'glass', cols: 2, rows: 3, frame: { c: '#d8d0bc', w: 0.16 }, arch: 0.35 },
      { kind: 'door', s: 4.6, w: 0.9, y0: 0.05, h: 2.2, col: '#8a8478', fill: 'panels', frame: 'none' },
    ],
  });
  cb.plane(textTex(32, 32, (x) => { x.clearRect(0, 0, 32, 32); x.fillStyle = '#c81a2a'; x.beginPath(); x.moveTo(16, 28); x.bezierCurveTo(2, 18, 2, 4, 16, 10); x.bezierCurveTo(30, 4, 30, 18, 16, 28); x.fill(); x.strokeStyle = '#1d1e20'; x.lineWidth = 2; x.stroke(); }), h24.F, 5.7, 0.02, h24.g + 1.3, 0.45, 0.45, { transparent: true });
  // ---- José Guimarães 39 (south front, s from the west) ----
  house(cb, {
    a: [-203.4, -238.2], b: [-194.8, -240.6], ring: [[-203.4, -238.2], [-194.8, -240.6], [-196.2, -245.8], [-203.9, -243.7], [-204.8, -243.5]],
    eave: 3.8, parapet: 4.2, wall: peel, wallUV: 3, plinth: { y: 0.3, c: '#c9c4b8' }, cornice: '#d8d6cf',
    openings: [2.5, 7.0].map((s): Opening => ({ kind: 'win', s, w: 1.4, y0: 0.4, h: 2.0, col: '#8a8478', fill: 'panels', frame: { c: '#d8d0bc', w: 0.2, stone: true }, arch: 0.3 })),
  });
  // ---- w376217299 (east front, s from the south) ----
  house(cb, {
    a: [-139.6, -273.6], b: [-142.2, -283.7], ring: [[-139.6, -273.6], [-142.2, -283.7], [-148.1, -282.2], [-148.7, -282.1], [-146.2, -271.9]],
    eave: 7.4, wall: W, plinth: { y: 0.8, c: '#e8dcc0' },
    openings: [
      { kind: 'win', s: 1.6, w: 1.2, y0: 1.0, h: 1.3, col: '#f2f2ee', fill: 'louvres', frame: wf },
      { kind: 'door', s: 3.6, w: 0.85, y0: 0.05, h: 2.3, col: '#f3f3ef', fill: 'panels', frame: wf },
      { kind: 'door', s: 5.6, w: 0.9, y0: 0.05, h: 2.4, col: '#4a2e20', fill: 'iron', frame: wf },
      { kind: 'win', s: 7.8, w: 1.2, y0: 1.0, h: 1.3, col: '#6a4a30', fill: 'louvres', frame: wf },
      { kind: 'win', s: 1.6, w: 1.2, y0: 4.2, h: 1.3, col: '#f2f2ee', fill: 'louvres', frame: wf },
      ...[5.6, 7.8].map((s): Opening => ({ kind: 'french', s, w: 1.0, y0: 3.8, h: 2.0, col: '#6a4a30', fill: 'louvres', frame: wf })),
    ],
    balconies: [5.6, 7.8].map((s) => ({ s0: s - 0.7, s1: s + 0.7, y: 3.7, d: 0.4, rail: '#2c2e30', edge: '#ecebe6' })),
  });
  // ---- w376222515 (south front, s from the west) ----
  const h515 = house(cb, {
    a: [-282.8, -145.6], b: [-270.4, -149.1], ring: [[-282.8, -145.6], [-270.4, -149.1], [-271.5, -153.0], [-272.5, -156.6], [-284.8, -153.1]],
    eave: 10.4, wall: W, plinth: { y: 0.3, c: '#d6d3cb' },
    openings: [
      ...[1.6, 6.8].map((s): Opening => ({ kind: 'win', s, w: 1.2, y0: 1.0, h: 1.2, col: '#efefea', frame: wf, shutter: 0.8 })),
      { kind: 'door2', s: 9.8, w: 2.8, y0: 0.05, h: 2.6, col: '#c9ccce', fill: 'louvres', frame: wf },
      { kind: 'win', s: 9.8, w: 0.5, y0: 2.8, h: 0.5, col: '#efefea', frame: wf, arch: 0.25 },
      ...[2.0, 5.6, 9.0, 11.6].flatMap((s) => [3.8, 6.8].map((y0): Opening => ({ kind: 'french', s, w: 1.1, y0, h: 2.1, col: '#efefea', frame: wf, shutter: 0.5 }))),
    ],
    balconies: [3.6, 6.6].map((y) => ({ s0: 5.0, s1: 12.6, y, d: 1.0, rail: '#f2f2ee', edge: '#ecebe6', front: '#f6f6f2', solid: 0.9 })),
  });
  for (const s of [3.8, 4.4, 5.0]) {
    cb.geo(paintMat('#f3f2ee', 0.6, 0), new THREE.TorusGeometry(0.16, 0.04, 6, 16), h515.F, s, 0.02, h515.g + 2.3);
    cb.geo(new THREE.MeshStandardMaterial({ color: '#3a4048', roughness: 0.2 }), new THREE.CircleGeometry(0.15, 14), h515.F, s, 0.0, h515.g + 2.3);
  }
  // ---- w376222522 (east front, s from the south) ----
  const gf = { c: '#9a9ea0', w: 0.24, stone: true };
  const h522 = house(cb, {
    a: [-247.6, -183.6], b: [-249.7, -191.6], ring: [[-247.6, -183.6], [-249.7, -191.6], [-257.4, -189.6], [-265.4, -187.5], [-263.2, -179.5], [-260.7, -180.1]],
    eave: 9.6, wall: W, plinth: { y: 0.4, c: '#9a9ea0' },
    openings: [
      ...[1.6, 4.4].flatMap((s) => [1.0, 3.9, 6.8].map((y0): Opening => ({ kind: 'win', s, w: 1.0, y0, h: 1.3, col: '#efefea', cols: 2, rows: 2, frame: gf }))),
      { kind: 'door', s: 7.4, w: 1.0, y0: 0.05, h: 2.5, col: '#3a3c3e', fill: 'glass', cols: 1, rows: 2, frame: { c: '#9a9ea0', w: 0.2 } },
      ...[7.4].flatMap((s) => [3.9, 6.8].map((y0): Opening => ({ kind: 'win', s, w: 1.0, y0, h: 1.3, col: '#efefea', frame: wf, shutter: 0.6 }))),
    ],
  });
  cb.box(paintMat('#a9adb0', 0.8, 0), h522.F, 6.1, 6.4, 0, 0.1, h522.g, h522.g + 9.6);
  // ---- Jacinto 56 and 54 (west fronts, s from the north) ----
  const hj56 = house(cb, {
    a: [-108.9, 295.9], b: [-107.4, 301.3], ring: [[-108.9, 295.9], [-107.4, 301.3], [-97.1, 298.6], [-98.6, 293.2]],
    eave: 6.8, wall: W, plinth: { y: 0.6, c: '#ecdcb0' },
    openings: [
      { kind: 'door', s: 2.0, w: 0.85, y0: 0.05, h: 2.4, col: '#6a4a30', fill: 'glass', cols: 2, rows: 2, frame: wf },
      { kind: 'win', s: 4.4, w: 1.1, y0: 1.0, h: 1.1, col: '#6a4a30', fill: 'louvres', frame: wf },
      { kind: 'french', s: 3.0, w: 1.0, y0: 3.8, h: 2.0, col: '#efefea', frame: wf, shutter: 0.5 },
    ],
  });
  cb.box(paintMat('#f2f2ee', 0.8, 0), hj56.F, 0.2, 5.4, 0, 1.0, hj56.g + 3.2, hj56.g + 3.45);
  for (let s = 0.4; s < 5.3; s += 0.25) cb.geo(paintMat('#e8c060', 0.7, 0), new THREE.CylinderGeometry(0.06, 0.08, 0.75, 6), hj56.F, s, 0.9, hj56.g + 3.85);
  cb.box(paintMat('#e8c060', 0.7, 0), hj56.F, 0.2, 5.4, 0.8, 1.0, hj56.g + 4.2, hj56.g + 4.32);
  house(cb, {
    a: [-107.4, 301.3], b: [-105.8, 307.0], ring: [[-107.4, 301.3], [-105.8, 307.0], [-94.9, 304.1], [-96.4, 298.4], [-97.1, 298.6]],
    eave: 7.4, wall: W, plinth: { y: 0.3, c: '#7d858a' },
    openings: [
      { kind: 'door2', s: 1.6, w: 2.0, y0: 0.05, h: 2.4, col: '#8a8e92', fill: 'louvres', frame: { c: '#5c6164', w: 0.06 } },
      { kind: 'win', s: 4.6, w: 1.4, y0: 1.0, h: 1.2, col: '#8a8e92', fill: 'louvres', frame: { c: '#5c6164', w: 0.06 } },
      { kind: 'french', s: 3.0, w: 2.4, y0: 3.6, h: 2.1, col: '#c9d8e0', cols: 3, rows: 1, frame: { c: '#5c6164', w: 0.06 } },
    ],
    balconies: [{ s0: 0.4, s1: 5.6, y: 3.4, d: 0.8, rail: '#c9d8e0', edge: '#7d858a', glass: true }],
  });
  // ---- Jacinto 73 (east front, s from the south) ----
  const gr = '#2f6a4a';
  const h73 = house(cb, {
    a: [-118.5, 293.8], b: [-120.4, 286.9], ring: [[-118.5, 293.8], [-120.4, 286.9], [-129.9, 289.4], [-128.0, 296.3]],
    eave: 3.4, parapet: 3.9, wall: W, plinth: { y: 0.4, c: '#c9c4b8' }, cornice: '#ecebe6',
    openings: [
      { kind: 'win', s: 1.6, w: 1.1, y0: 1.0, h: 1.2, col: gr, fill: 'louvres', frame: wf },
      { kind: 'door', s: 4.8, w: 0.75, y0: 0.05, h: 2.3, col: gr, fill: 'panels', frame: wf },
      { kind: 'win', s: 6.2, w: 0.9, y0: 1.0, h: 1.2, col: gr, fill: 'louvres', frame: wf },
    ],
  });
  for (const s of [1.6, 4.8]) cb.box(paintMat('#e8e6e0', 0.8, 0), h73.F, s - 1.2, s + 1.2, 0, 0.05, h73.g + 3.0, h73.g + 3.35);
  // ---- Dom Pedro V 1 (south front, s from the west) ----
  const h1 = house(cb, {
    a: [-52.9, 322.7], b: [-42.4, 320.0], ring: [[-52.9, 322.7], [-42.4, 320.0], [-44.7, 311.8], [-47.5, 312.6], [-48.3, 309.6], [-45.5, 308.9], [-45.9, 307.4], [-54.3, 309.7], [-53.5, 313.0], [-55.5, 313.5]],
    eave: 12.0, wall: mats.plaster('#f0dc98'), plinth: { y: 0.9, c: '#9a9ea0', stone: true },
    openings: [
      { kind: 'win', s: 3.8, w: 1.6, y0: 1.0, h: 1.3, col: '#f2f2ee', fill: 'louvres', frame: wf },
      ...[6.0, 7.0].map((s): Opening => ({ kind: 'win', s, w: 0.45, y0: 1.0, h: 1.3, col: '#efefea', fill: 'iron', frame: wf })),
      { kind: 'door', s: 9.4, w: 0.85, y0: 0.05, h: 2.4, col: '#f3f3ef', fill: 'glass', cols: 1, rows: 3, frame: wf },
      { kind: 'win', s: 1.4, w: 1.1, y0: 1.0, h: 1.2, col: '#efefea', frame: wf, shutter: 0.8 },
      ...[1.6, 4.0, 7.4].flatMap((s) => [4.0, 6.8, 9.6].map((y0): Opening => ({ kind: 'win', s, w: 1.2, y0, h: 1.3, col: '#efefea', frame: wf, shutter: 0.6 }))),
    ],
  });
  cb.box(paintMat('#c9ccce', 0.8, 0), h1.F, 5.0, 10.0, 0, 1.0, h1.g + 3.2, h1.g + 4.8);
  // ---- República 235 (east front) ----
  house(cb, {
    a: [14.2, -314.7], b: [13.5, -317.1], ring: [[14.2, -314.7], [13.5, -317.1], [9.8, -316.2], [10.4, -313.7]],
    eave: 12.6, wall: mats.plaster('#f0c070'), base: { y: 3.2, m: mats.plaster('#e2dccc') }, plinth: { y: 0.1, c: '#3a5a42' },
    openings: [
      { kind: 'door2', s: 1.25, w: 1.8, y0: 0.0, h: 2.9, col: '#3a3c3e', fill: 'glass', cols: 1, rows: 1, frame: { c: '#4a8a5a', w: 0.18 }, arch: 0.7 },
      ...[4.0, 7.0, 9.8].map((y0): Opening => ({ kind: 'french', s: 1.25, w: 1.1, y0, h: 2.0, col: '#efefea', frame: wf })),
    ],
    balconies: [3.8, 6.8].map((y) => ({ s0: 0.2, s1: 2.3, y, d: 0.6, rail: '#1d1e20', edge: '#ecebe6' })),
  });
}

const mod: RefModule = {
  name: 'suldrive-5outubro-pink',
  ids: [1537677045, 1537677039, 376080716, 376217320, 376217319, 376217299, 376222515, 376222522, 377307028, 377307029, 377303023, 289703547, 376092896],
  build,
};
export default mod;
