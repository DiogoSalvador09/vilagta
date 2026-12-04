// Rua Conselheiro Frederico Ramirez 64 (with the piece 376995199 in its front) and the Ramirez / Arriaga prédios
// w376995195 / w376995194 / w376222533, Rua Dr. Sousa Martins 1, Rua Dom Pedro V 18, Rua Dr. António Passos 16, Rua Dr.
// José Guimarães 40 and prédios w376080715 / w376080725 / w376080726, and Avenida da República 225 / 55, from Diogo's
// photos (Street View 2026-05), on the align.json fronts. Openings in the order the photos show them.
//  - Ramirez 64 (376995186), south front (s from the west): white over dark granite: the kitchenware shop (windows
//    printed with pans and bags, the black door, the green door); a long balcony with a dark glass front above.
//  - w376995195, east front (s from the south): "Universo Místico": the glass shop door and window in cream stone under
//    the black sign, a white louvred door; a yellow band and a white wrought balcony above.
//  - w376995194, east front (s from the south): cream stone ground floor under pink awnings: a white door, the big
//    green-framed shop window, the white double door "11A"; pink above with a green-railed balcony.
//  - w376222533, south front (s from the west): brown mosaic tiles over grey marble under a red-edged canopy: roller
//    windows either side of the white grille door "44".
//  - Sousa Martins 1 (285193133), east front (s from the south): cream: the recessed white door "9" under a lantern, a
//    roller window; a railed balcony above.
//  - Dom Pedro V 18 (289698518), west front (s from the north): white under a dark-capped parapet: the white door in a
//    tall grey surround, a window in a grey frame.
//  - António Passos 16 (289703545), west front (s from the north): white under a moulded cornice, grey plinth: louvred
//    windows and the white door; then the blue bay with a brown double door.
//  - José Guimarães 40 (281803690), west front (s from the north): white, peeling, a yellow cornice board: a vent, the
//    white door glazed in green.
//  - w376080715, west front (s from the north): white over stone slabs: the brown glazed double doors, a brown-framed
//    window, the tall brown door under its transom.
//  - w376080725, south front (s from the west): yellow ground floor, white above: a door, roller windows, the grey
//    roller garage door; glass balconies.
//  - w376080726, south front (s from the west): modern: a big painted "26", the black glass door, dark slatted cladding.
//  - República 225 (286087800), east front (s from the south): cream over a pale blue plinth: the white door, a roller
//    window.
//  - República 55 (285870786), east front (s from the south): an old warehouse: a long weathered wall with faded murals,
//    pyramid skylights on the roof behind.
import * as THREE from 'three';
import { paintMat, textTex, type P } from './kit';
import type { CB } from './kit';
import type { RefModule } from './index';
import { house, insetRing, mats, type Opening } from './facade';

const rep = (t: THREE.Texture) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };

function build(cb: CB) {
  const W = mats.plaster('#f6f6f2'), wf = { c: '#ecebe6', w: 0.08 }, sf = { c: '#e2d8c4', w: 0.2, stone: true };
  // ---- Ramirez 64 (south front, s from the west) ----
  const r186: P[] = [[-289.8, -33.8], [-276.4, -37.1], [-275.2, -32.3], [-272.0, -20.5], [-273.2, -20.2], [-274.1, -23.9], [-277.0, -23.2], [-276.0, -19.4], [-281.4, -18.0], [-282.4, -21.8], [-285.2, -21.1], [-284.2, -17.3], [-285.4, -16.9]];
  const h64 = house(cb, {
    a: [-285.4, -16.9], b: [-272.0, -20.5], ring: r186, eave: 13.5, wall: W, plinth: { y: 0.1, c: '#3a3c3e' },
    openings: [
      { kind: 'door', s: 1.6, w: 0.85, y0: 0.05, h: 2.4, col: '#f3f3ef', fill: 'glass', cols: 1, rows: 2, frame: wf },
      { kind: 'door', s: 5.9, w: 0.8, y0: 0.05, h: 2.6, col: '#2c2e30', fill: 'glass', cols: 1, rows: 1, frame: { c: '#2c2e30', w: 0.06 } },
      { kind: 'door', s: 11.0, w: 0.75, y0: 0.05, h: 2.6, col: '#4ab86a', fill: 'glass', cols: 1, rows: 1, frame: { c: '#2c2e30', w: 0.12 } },
      ...[1.6, 4.4, 7.2, 10.0, 12.8].flatMap((s) => [3.8, 6.8, 9.8].map((y0): Opening => ({ kind: 'win', s, w: 1.3, y0, h: 1.3, col: '#efefea', frame: wf, shutter: 0.6 }))),
    ],
    balconies: [{ s0: 0.2, s1: 11.8, y: 3.3, d: 1.0, rail: '#1f2a4a', edge: '#ecebe6', glass: true }],
  });
  const gran = paintMat('#3a3c3e', 0.35, 0.1);
  cb.box(gran, h64.F, 2.6, 13.9, -0.01, 0.04, h64.g + 0.1, h64.g + 3.0);
  const print = (seed: number) => textTex(96, 64, (x) => { x.fillStyle = seed ? '#f0c840' : '#e8eef2'; x.fillRect(0, 0, 96, 64); const cs = ['#e04a3a', '#3a8ad8', '#4ab86a', '#e88a2a', '#a85ac8']; for (let i = 0; i < 12; i++) { x.fillStyle = cs[(i + seed) % 5]; x.fillRect(6 + (i * 15) % 84, 8 + Math.floor(i / 6) * 26, 11, 16); } });
  cb.plane(print(0), h64.F, 4.0, 0.05, h64.g + 1.5, 2.3, 2.3);
  cb.plane(print(1), h64.F, 8.5, 0.05, h64.g + 1.5, 3.0, 2.3);
  cb.mass(paintMat('#f6f6f2', 0.9, 0), insetRing([[-285.2, -21.1], [-282.4, -21.8], [-281.4, -18.0], [-284.2, -17.3]].reverse() as P[], 0.3), h64.g - 0.5, h64.g + 13.3);
  // ---- w376995195 "Universo Místico" (east front, s from the south) ----
  const h195 = house(cb, {
    a: [-267.4, -46.3], b: [-268.9, -52.2], ring: [[-267.4, -46.3], [-268.9, -52.2], [-279.4, -49.6], [-281.6, -49.0], [-280.7, -45.3], [-278.3, -45.9], [-277.8, -43.7], [-275.6, -44.2]],
    eave: 7.6, wall: W, plinth: { y: 0.3, c: '#d8d0bc', stone: true },
    bands: [{ y0: 3.3, y1: 3.6, c: '#e8b830', p: 0.06 }],
    openings: [
      { kind: 'door', s: 1.2, w: 0.85, y0: 0.2, h: 2.4, col: '#c9d8e0', fill: 'glass', cols: 1, rows: 1, frame: sf },
      { kind: 'win', s: 3.0, w: 2.0, y0: 0.4, h: 2.2, col: '#8e9ca6', cols: 1, rows: 1, frame: sf },
      { kind: 'door', s: 5.3, w: 0.8, y0: 0.05, h: 2.4, col: '#f2f2ee', fill: 'louvres', frame: wf },
      { kind: 'french', s: 2.4, w: 1.2, y0: 4.2, h: 2.2, col: '#efefea', frame: wf, shutter: 0.5 },
    ],
    balconies: [{ s0: 1.0, s1: 3.8, y: 4.0, d: 0.6, rail: '#f2f2ee', edge: '#ecebe6' }],
  });
  cb.plane(textTex(256, 64, (x) => { x.fillStyle = '#1d1e2a'; x.fillRect(0, 0, 256, 64); x.strokeStyle = '#c8a050'; x.strokeRect(3, 3, 250, 58); x.fillStyle = '#e8c870'; x.font = 'bold 26px serif'; x.fillText('Universo Místico', 26, 42); }), h195.F, 2.3, 0.04, h195.g + 2.95, 2.6, 0.6);
  // ---- w376995194 (east front, s from the south) ----
  const pk = '#e8b8b4';
  const h194 = house(cb, {
    a: [-268.9, -52.2], b: [-271.1, -60.5], ring: [[-268.9, -52.2], [-271.1, -60.5], [-281.5, -57.9], [-279.4, -49.6]],
    eave: 12.0, wall: mats.plaster('#f0d4d0'), base: { y: 3.0, m: mats.plaster('#ece2cc') }, plinth: { y: 0.4, c: '#d8ccb4', stone: true },
    openings: [
      { kind: 'door', s: 0.8, w: 0.75, y0: 0.05, h: 2.3, col: '#f3f3ef', fill: 'glass', cols: 1, rows: 2, frame: wf },
      { kind: 'win', s: 3.6, w: 3.0, y0: 0.5, h: 2.0, col: '#8e9ca6', cols: 3, rows: 2, frame: { c: '#2f6a4a', w: 0.08 } },
      { kind: 'door2', s: 7.0, w: 1.4, y0: 0.05, h: 2.4, col: '#f3f3ef', fill: 'glass', cols: 2, rows: 2, frame: { c: '#2f6a4a', w: 0.06 } },
      ...[1.8, 4.4, 7.0].flatMap((s) => [3.8, 6.6, 9.4].map((y0): Opening => ({ kind: 'win', s, w: 1.2, y0, h: 1.3, col: '#efefea', frame: wf, shutter: 0.6 }))),
    ],
    balconies: [{ s0: 0.4, s1: 8.2, y: 3.4, d: 1.0, rail: '#2f6a4a', edge: '#ecebe6' }],
  });
  for (const [s, w] of [[0.8, 1.2], [7.0, 1.8]] as const) cb.box(paintMat(pk, 0.8, 0), h194.F, s - w / 2, s + w / 2, 0, 0.7, h194.g + 2.5, h194.g + 2.75);
  cb.plane(textTex(32, 32, (x) => { x.fillStyle = '#ece2cc'; x.fillRect(0, 0, 32, 32); x.strokeStyle = '#2f6a4a'; x.lineWidth = 2; x.beginPath(); x.arc(16, 16, 12, 0, 7); x.stroke(); }), h194.F, 4.8, 0.02, h194.g + 2.75, 0.4, 0.4);
  // ---- w376222533 (south front, s from the west) ----
  const mosaic = new THREE.MeshStandardMaterial({ roughness: 0.45, map: rep(textTex(16, 16, (x) => { x.fillStyle = '#a85a32'; x.fillRect(0, 0, 16, 16); x.fillStyle = '#c0703e'; x.fillRect(0, 0, 7, 7); x.fillRect(8, 8, 7, 7); })) });
  cb.b.setUV(mosaic, 0.12);
  const h533 = house(cb, {
    a: [-269.1, -88.4], b: [-260.0, -90.8], ring: [[-269.1, -88.4], [-260.0, -90.8], [-262.7, -100.6], [-262.9, -101.4], [-271.7, -99.1]],
    eave: 7.0, wall: W, base: { y: 3.0, m: mosaic, uv: 0.12 }, plinth: { y: 0.7, c: '#6a7076', stone: true },
    openings: [
      ...[1.6, 4.3, 8.3].map((s): Opening => ({ kind: 'win', s, w: 1.1, y0: 1.0, h: 1.2, col: '#efefea', frame: wf, shutter: 0.9 })),
      { kind: 'door', s: 6.3, w: 0.85, y0: 0.05, h: 2.4, col: '#f3f3ef', fill: 'iron', frame: wf },
      ...[2.0, 5.0, 8.0].map((s): Opening => ({ kind: 'win', s, w: 1.2, y0: 4.0, h: 1.2, col: '#efefea', frame: wf, shutter: 0.6 })),
    ],
  });
  cb.box(paintMat('#f2f2ee', 0.8, 0), h533.F, 0, h533.L, 0, 0.8, h533.g + 3.0, h533.g + 3.15);
  cb.box(paintMat('#c81a1a', 0.7, 0), h533.F, 0, h533.L, 0.78, 0.82, h533.g + 3.0, h533.g + 3.25);
  // ---- Sousa Martins 1 (east front, s from the south) ----
  const h1 = house(cb, {
    a: [9.6, 278.8], b: [7.9, 272.5], ring: [[9.6, 278.8], [7.9, 272.5], [0.4, 274.4], [-3.0, 275.3], [-13.5, 278.1], [-11.6, 285.2], [-4.6, 283.4], [2.3, 280.7]],
    eave: 12.0, wall: mats.plaster('#f0e2c0'), plinth: { y: 0.4, c: '#5c6164', stone: true },
    openings: [
      { kind: 'door', s: 2.0, w: 0.85, y0: 0.05, h: 2.3, col: '#f3f3ef', fill: 'panels', frame: { c: '#ecdcb8', w: 0.3 } },
      { kind: 'win', s: 4.6, w: 1.0, y0: 1.0, h: 1.2, col: '#efefea', frame: wf, shutter: 0.7 },
      ...[2.0, 4.6].flatMap((s) => [3.8, 6.6, 9.4].map((y0): Opening => ({ kind: 'french', s, w: 1.0, y0, h: 2.0, col: '#efefea', frame: wf, shutter: 0.5 }))),
    ],
    balconies: [3.7, 6.5, 9.3].map((y) => ({ s0: 3.4, s1: 6.2, y, d: 0.9, rail: '#f2f2ee', edge: '#ecebe6', front: '#f2f2ee', solid: 0.5 })),
  });
  cb.geo(paintMat('#2c4a3a', 0.5, 0.4), new THREE.CylinderGeometry(0.1, 0.13, 0.3, 6), h1.F, 2.0, 0.25, h1.g + 2.75);
  // ---- Dom Pedro V 18 (west front, s from the north) ----
  const h18 = house(cb, {
    a: [-46.3, 274.6], b: [-44.7, 280.7], ring: [[-46.3, 274.6], [-44.7, 280.7], [-35.0, 278.2], [-34.2, 278.0], [-32.7, 277.6], [-34.5, 271.6], [-43.1, 273.8]],
    eave: 4.8, parapet: 5.3, wall: W, plinth: { y: 0.4, c: '#c9c4b8' }, cornice: '#5c6164',
    openings: [
      { kind: 'door', s: 1.2, w: 0.8, y0: 0.05, h: 2.3, col: '#f3f3ef', fill: 'panels', frame: { c: '#7d8386', w: 0.4 } },
      { kind: 'win', s: 4.2, w: 1.1, y0: 1.0, h: 0.9, col: '#efefea', frame: { c: '#d8d6cf', w: 0.14 }, shutter: 0.7 },
    ],
  });
  cb.box(paintMat('#7d8386', 0.8, 0), h18.F, 0.5, 1.9, 0, 0.12, h18.g + 2.5, h18.g + 4.9);
  // ---- António Passos 16 (west front, s from the north) ----
  house(cb, {
    a: [-81.3, 266.0], b: [-79.4, 273.4], ring: [[-81.3, 266.0], [-79.4, 273.4], [-72.8, 271.7], [-72.2, 271.6], [-74.1, 264.1], [-74.6, 264.2]],
    eave: 3.8, parapet: 4.2, wall: W, plinth: { y: 0.5, c: '#5c6164' }, cornice: '#ecebe6',
    bands: [{ y0: 0, y1: 4.2, c: '#8ab8e0', s0: 5.4, s1: 7.6 }],
    openings: [
      { kind: 'win', s: 1.0, w: 0.5, y0: 1.0, h: 1.0, col: '#f2f2ee', fill: 'louvres', frame: wf },
      { kind: 'door', s: 2.2, w: 0.75, y0: 0.05, h: 2.3, col: '#f3f3ef', fill: 'iron', frame: wf },
      { kind: 'win', s: 3.9, w: 0.9, y0: 1.0, h: 1.2, col: '#f2f2ee', fill: 'louvres', frame: wf },
      { kind: 'door2', s: 6.4, w: 1.2, y0: 0.05, h: 2.4, col: '#5a3a22', fill: 'glass', cols: 2, rows: 3, frame: { c: '#ecebe6', w: 0.1 } },
    ],
  });
  // ---- José Guimarães 40 (west front, s from the north) ----
  const h40 = house(cb, {
    a: [-182.0, -225.5], b: [-179.6, -216.5], ring: [[-182.0, -225.5], [-179.6, -216.5], [-169.8, -219.0], [-172.3, -228.0]],
    eave: 3.2, wall: mats.weathered('#ecebe6'), wallUV: 2.5, plinth: { y: 0.3, c: '#c9c4b8' },
    openings: [
      { kind: 'win', s: 1.4, w: 0.8, y0: 2.0, h: 0.5, col: '#e8e4da', fill: 'louvres', frame: 'none' },
      { kind: 'door', s: 5.8, w: 0.9, y0: 0.05, h: 2.6, col: '#f3f3ef', fill: 'glass', cols: 2, rows: 4, frame: wf },
    ],
  });
  cb.box(paintMat('#e0a838', 0.8, 0), h40.F, 0, 2.0, 0, 0.12, h40.g + 3.0, h40.g + 3.25);
  cb.box(paintMat('#e0a838', 0.8, 0), h40.F, 0, 2.2, -0.01, 0.02, h40.g + 0.0, h40.g + 0.5);
  // ---- w376080715 (west front, s from the north) ----
  house(cb, {
    a: [-209.5, -200.1], b: [-206.3, -188.1], ring: [[-209.5, -200.1], [-206.3, -188.1], [-192.6, -191.8], [-193.6, -195.4], [-191.3, -196.0], [-192.0, -198.5], [-192.9, -201.4], [-195.5, -200.7], [-196.2, -203.5]],
    eave: 5.2, wall: W, plinth: { y: 1.1, c: '#e2dccf', stone: true },
    openings: [
      { kind: 'door2', s: 6.5, w: 2.6, y0: 0.05, h: 2.6, col: '#3a2418', fill: 'glass', cols: 4, rows: 3, frame: { c: '#3a2418', w: 0.06 } },
      { kind: 'win', s: 9.4, w: 1.1, y0: 1.4, h: 0.9, col: '#efefea', cols: 2, rows: 1, frame: { c: '#8a5a32', w: 0.1 } },
      { kind: 'door', s: 11.6, w: 0.85, y0: 0.05, h: 2.4, col: '#7a4a2a', fill: 'glass', cols: 1, rows: 2, frame: wf },
      { kind: 'win', s: 11.6, w: 0.85, y0: 2.7, h: 1.0, col: '#efefea', cols: 2, rows: 3, frame: { c: '#7a4a2a', w: 0.06 } },
    ],
  });
  // ---- w376080725 (south front, s from the west) ----
  house(cb, {
    a: [-222.8, -163.4], b: [-209.6, -167.0], ring: [[-222.8, -163.4], [-209.6, -167.0], [-213.8, -182.0], [-223.2, -179.3], [-221.3, -171.9], [-223.5, -171.2], [-224.8, -170.8], [-224.1, -168.2]],
    eave: 12.4, wall: W, base: { y: 3.0, m: mats.plaster('#f0dc88') }, plinth: { y: 0.2, c: '#c9b470' },
    openings: [
      { kind: 'door', s: 2.0, w: 0.85, y0: 0.05, h: 2.4, col: '#f3f3ef', fill: 'glass', cols: 1, rows: 2, frame: wf },
      { kind: 'win', s: 4.4, w: 1.4, y0: 1.0, h: 1.2, col: '#efefea', frame: wf, shutter: 0.9 },
      { kind: 'door2', s: 7.0, w: 2.2, y0: 0.05, h: 2.4, col: '#6a6e72', fill: 'louvres', frame: { c: '#5c6164', w: 0.06 } },
      ...[9.6, 12.4].map((s): Opening => ({ kind: 'win', s, w: 1.5, y0: 1.0, h: 1.2, col: '#efefea', frame: wf, shutter: 0.9 })),
      ...[1.8, 4.6, 7.4, 10.2, 12.6].flatMap((s) => [3.6, 6.6, 9.6].map((y0): Opening => ({ kind: 'win', s, w: 1.4, y0, h: 1.4, col: '#efefea', frame: wf, shutter: 0.7 }))),
    ],
    balconies: [3.3, 6.3, 9.3].flatMap((y) => [{ s0: 0.4, s1: 6.2, y, d: 0.9, rail: '#c9d8e0', edge: '#ecebe6', glass: true }, { s0: 8.6, s1: 13.4, y, d: 0.9, rail: '#c9d8e0', edge: '#ecebe6', glass: true }]),
  });
  // ---- w376080726 (south front, s from the west) ----
  const slat = new THREE.MeshStandardMaterial({ roughness: 0.6, map: rep(textTex(16, 16, (x) => { x.fillStyle = '#2c2e30'; x.fillRect(0, 0, 16, 16); x.fillStyle = '#4a4c4e'; x.fillRect(0, 0, 3, 16); x.fillRect(8, 0, 3, 16); })) });
  cb.b.setUV(slat, 0.2);
  const h726 = house(cb, {
    a: [-233.1, -160.7], b: [-222.8, -163.4], ring: [[-233.1, -160.7], [-222.8, -163.4], [-224.1, -168.2], [-234.5, -165.5]],
    eave: 12.4, wall: W, plinth: { y: 0.1, c: '#9a9ea0' },
    openings: [{ kind: 'door', s: 4.2, w: 1.0, y0: 0.05, h: 2.6, col: '#2c2e30', fill: 'glass', cols: 1, rows: 1, frame: { c: '#1d1e20', w: 0.06 } }],
  });
  cb.box(slat, h726.F, 5.4, h726.L, -0.01, 0.06, h726.g + 0.1, h726.g + 12.4);
  cb.box(paintMat('#6a5a4e', 0.7, 0), h726.F, 0, 1.0, -0.01, 0.04, h726.g + 3.2, h726.g + 12.4);
  cb.plane(textTex(96, 128, (x) => { x.clearRect(0, 0, 96, 128); x.fillStyle = '#4a4c4e'; x.font = 'bold 90px sans-serif'; x.fillText('26', 2, 100); }), h726.F, 2.2, 0.02, h726.g + 1.6, 1.4, 1.9, { transparent: true });
  // ---- República 225 (east front, s from the south) ----
  house(cb, {
    a: [24.1, -278.9], b: [22.9, -283.7], ring: [[24.1, -278.9], [22.9, -283.7], [14.6, -281.5], [15.2, -279.5], [12.1, -278.6], [12.9, -275.8], [15.2, -276.5]],
    eave: 3.6, parapet: 4.0, wall: mats.plaster('#ecdcb4'), plinth: { y: 0.5, c: '#9ab8d8' }, cornice: '#f2ead4',
    openings: [
      { kind: 'door', s: 1.4, w: 0.75, y0: 0.05, h: 2.3, col: '#f3f3ef', fill: 'glass', cols: 1, rows: 3, frame: wf },
      { kind: 'win', s: 3.4, w: 1.0, y0: 1.0, h: 1.1, col: '#efefea', frame: wf, shutter: 0.9 },
    ],
  });
  // ---- República 55: the old warehouse (east front, s from the south) ----
  const h55 = house(cb, {
    a: [164.3, 242.2], b: [160.0, 226.6], ring: [[164.3, 242.2], [160.0, 226.6], [149.6, 229.3], [152.2, 239.3], [153.6, 244.5]],
    eave: 3.6, wall: mats.weathered('#e2ded4'), wallUV: 3, plinth: { y: 0.3, c: '#b9b6ae' }, openings: [],
  });
  const mural = textTex(256, 64, (x) => { x.fillStyle = '#e2ded4'; x.fillRect(0, 0, 256, 64); const cs = ['#7aa86a', '#d8a050', '#5a8ab8', '#c86a5a']; for (let i = 0; i < 9; i++) { x.globalAlpha = 0.55; x.fillStyle = cs[i % 4]; x.beginPath(); x.ellipse(14 + i * 28, 30 + (i % 2) * 8, 13, 18, 0.3 * i, 0, 7); x.fill(); } x.globalAlpha = 1; });
  cb.plane(mural, h55.F, 8.0, 0.02, h55.g + 1.7, 14.0, 2.6);
  const glass = new THREE.MeshStandardMaterial({ color: '#6a7a84', roughness: 0.3, metalness: 0.3, transparent: true, opacity: 0.6 });
  for (const s of [3.0, 8.0, 13.0]) cb.geo(glass, new THREE.ConeGeometry(2.2, 1.6, 4).rotateY(Math.PI / 4), h55.F, s, -5.0, h55.g + 4.6);
}

const mod: RefModule = {
  name: 'ramirez-64-guimaraes-725',
  ids: [376995186, 376995199, 376995195, 376995194, 376222533, 285193133, 289698518, 289703545, 281803690, 376080715, 376080725, 376080726, 286087800, 285870786],
  build,
};
export default mod;
