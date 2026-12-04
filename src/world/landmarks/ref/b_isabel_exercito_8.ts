// The "Isabel" block on Rua General Humberto Delgado (OSM 377478565), Rua do Exército 8 / 16 / 18 and prédios
// w376080722 / w376080729, Rua Almirante Cândido dos Reis 3 / 12, Rua Dom Pedro V 14, Rua Dr. António Passos 10, Rua
// Dr. José Guimarães 35, Rua Jacinto José de Andrade 64 (with 25 de Abril 55's west front) and the Jornal do Algarve
// wall w263077478, from Diogo's photos (Street View 2026-05 / 2024-09 / 2023-08), on the align.json fronts.
//  - The Isabel block, west front (s from the north): granite piers between shop fronts: the yoga / pilates studio,
//    a door, a window, the beauty salon's decal window, a glass door, a striped roller shutter; four floors of long
//    balconies with frosted glass fronts and brown planters over yellow back walls.
//  - Exército 8 (376092903), south front (s from the west): white over grey: windows, the brown door, windows behind
//    dark diagonal wood lattices; a projecting first floor.
//  - Exército 16 (377002134) and 18 (376217295), south fronts (s from the west): white with blue bands at the foot and
//    first floor: roller windows, a dark grille door, a small black-railed balcony; a narrow yellow bay at 18's west.
//  - w376080722, east front (s from the south): pale yellow, a grey stone panel round the brown door, a brown window;
//    a recessed balcony above.
//  - w376080729, west front (s from the north): cream: a roller window, the white door in marble, the white glazed door.
//  - Cândido 3 (289698526), east front (s from the south): cream over grey: a brown door, the white grille door behind
//    a low gate, a roller window; windows and a railed balcony above.
//  - Cândido 12 (285193132), south front (s from the west): white over a pale green dado: gridded casements, the
//    entrance; cream above with green iron balconies.
//  - Dom Pedro V 14 (289698528), west front (s from the north): white: the white door 14-A in a stone frame, a roller
//    window, the grille door 14; a white-railed balcony.
//  - António Passos 10 (289703542), west front (s from the north): white with blue-grey baroque surrounds and plinth
//    under a panelled cornice: brown casements and the brown door.
//  - José Guimarães 35 (376080711), east front (s from the south): white under a moulded cornice: a wide roller
//    window, a small stone-framed light, the green door.
//  - Jacinto 64 (377307041) with 25 de Abril 55's west side, west front (s from the north): white under a scalloped
//    trim: roller windows in stone frames, the white door; windows upstairs.
//  - w263077478, east front: a long weathered boundary wall.
import * as THREE from 'three';
import { paintMat, textTex } from './kit';
import type { CB } from './kit';
import type { RefModule } from './index';
import { house, mats, type Opening } from './facade';

const rep = (t: THREE.Texture) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };

function build(cb: CB) {
  const W = mats.plaster('#f6f6f2'), wf = { c: '#ecebe6', w: 0.08 }, brown = '#5a3a22';
  // ---- the Isabel block (west front, s from the north) ----
  const gran = paintMat('#7d7a78', 0.4, 0.1);
  const shopG = '#8e9ca6';
  const oi: Opening[] = [
    { kind: 'win', s: 1.9, w: 3.2, y0: 0.1, h: 2.6, col: shopG, cols: 2, rows: 1, frame: { c: '#3a3c3e', w: 0.05 } },
    { kind: 'door', s: 4.8, w: 0.9, y0: 0.05, h: 2.6, col: '#d8dcde', fill: 'glass', cols: 1, rows: 1, frame: { c: '#3a3c3e', w: 0.05 } },
    { kind: 'win', s: 7.0, w: 1.8, y0: 0.1, h: 2.6, col: shopG, cols: 1, rows: 1, frame: { c: '#3a3c3e', w: 0.05 } },
    { kind: 'win', s: 9.5, w: 2.4, y0: 0.1, h: 2.6, col: shopG, cols: 2, rows: 1, frame: { c: '#3a3c3e', w: 0.05 } },
    { kind: 'door', s: 11.4, w: 0.8, y0: 0.05, h: 2.6, col: '#d8dcde', fill: 'glass', cols: 1, rows: 1, frame: { c: '#3a3c3e', w: 0.05 } },
  ];
  for (const s of [1.6, 4.6, 7.6, 10.6]) for (const y0 of [3.6, 6.4, 9.2, 12.0]) oi.push({ kind: 'french', s, w: 1.2, y0, h: 2.1, col: '#efefea', frame: wf, shutter: 0.6 });
  const hi = house(cb, {
    a: [-225.5, 199.1], b: [-222.3, 211.4], ring: [[-225.5, 199.1], [-222.3, 211.4], [-208.4, 207.7], [-208.7, 206.6], [-207.6, 206.3], [-210.1, 196.2], [-211.5, 196.6], [-211.7, 195.5]],
    eave: 14.8, wall: W, plinth: { y: 0.1, c: '#5c6164' }, openings: oi,
  });
  for (const s of [0.1, 3.6, 5.5, 8.1, 10.9, 12.0]) cb.box(gran, hi.F, s, s + 0.5, -0.02, 0.06, hi.g, hi.g + 2.9);
  cb.box(gran, hi.F, 0, hi.L, -0.02, 0.06, hi.g + 2.7, hi.g + 2.95);
  const frost = new THREE.MeshStandardMaterial({ color: '#e8ece8', roughness: 0.3, metalness: 0.1, transparent: true, opacity: 0.8 });
  for (const y of [3.3, 6.1, 8.9, 11.7]) {
    cb.box(paintMat('#ecebe6', 0.8, 0), hi.F, 0, hi.L, 0, 1.2, hi.g + y, hi.g + y + 0.2);
    cb.box(frost, hi.F, 0, hi.L, 1.15, 1.2, hi.g + y + 0.2, hi.g + y + 1.2);
    cb.box(paintMat('#8a5a4a', 0.8, 0), hi.F, 6.0, 7.4, 0.9, 1.25, hi.g + y + 0.2, hi.g + y + 0.6);
    cb.box(paintMat('#e8c870', 0.9, 0), hi.F, 0.2, 3.0, -0.01, 0.02, hi.g + y + 0.2, hi.g + y + 2.6);
  }
  cb.solid(hi.F, 0, hi.L, 0, 1.2, hi.g + 3.3, hi.g + 3.5);
  cb.plane(textTex(256, 40, (x) => { x.fillStyle = '#f4f2ee'; x.fillRect(0, 0, 256, 40); x.fillStyle = '#3a3c3e'; x.font = 'bold 15px serif'; x.fillText('AULAS DE YOGA · PILATES', 22, 18); x.fillText('GINÁSTICA', 86, 35); }), hi.F, 1.9, 0.08, hi.g + 2.4, 2.8, 0.45);
  cb.plane(textTex(96, 96, (x) => { x.clearRect(0, 0, 96, 96); const cs = ['#e04a6a', '#3a8ad8', '#e8c040', '#4ab86a', '#a85ac8']; for (let i = 0; i < 9; i++) { x.globalAlpha = 0.85; x.fillStyle = cs[i % 5]; x.beginPath(); x.ellipse(48 + Math.cos(i) * 24, 48 + Math.sin(i * 1.7) * 22, 14, 8, i, 0, 7); x.fill(); } x.globalAlpha = 1; }), hi.F, 9.5, 0.04, hi.g + 1.4, 1.6, 1.6, { transparent: true });
  const stripes = new THREE.MeshStandardMaterial({ roughness: 0.5, map: rep(textTex(8, 16, (x) => { x.fillStyle = '#f4f4f2'; x.fillRect(0, 0, 8, 16); x.fillStyle = '#1d1e20'; x.fillRect(0, 0, 8, 8); })) });
  cb.b.setUV(stripes, 0.4);
  cb.box(stripes, hi.F, 12.1, hi.L, -0.01, 0.03, hi.g + 0.1, hi.g + 2.6);
  // ---- Exército 8 (south front, s from the west) ----
  const latt = textTex(32, 32, (x) => { x.fillStyle = '#3a2a20'; x.fillRect(0, 0, 32, 32); x.strokeStyle = '#6a4a30'; x.lineWidth = 3; for (let i = -32; i < 64; i += 8) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i + 32, 32); x.stroke(); x.beginPath(); x.moveTo(i + 32, 0); x.lineTo(i, 32); x.stroke(); } });
  const h8 = house(cb, {
    a: [-37.2, -284.6], b: [-22.7, -288.6], ring: [[-37.2, -284.6], [-22.7, -288.6], [-25.2, -297.8], [-25.4, -298.5], [-39.7, -294.5]],
    eave: 11.6, wall: W, plinth: { y: 0.8, c: '#a9adb0' },
    openings: [
      ...[2.0, 4.4].map((s): Opening => ({ kind: 'win', s, w: 1.2, y0: 1.0, h: 1.2, col: '#efefea', frame: wf, shutter: 0.8 })),
      { kind: 'door', s: 7.0, w: 0.9, y0: 0.05, h: 2.4, col: '#4a2e20', fill: 'glass', cols: 2, rows: 3, frame: { c: '#d8d6cf', w: 0.12 } },
      ...[2.0, 5.0, 8.0, 11.0, 13.8].flatMap((s) => [3.4, 6.4, 9.2].map((y0): Opening => ({ kind: 'win', s, w: 1.3, y0, h: 1.3, col: '#efefea', frame: wf, shutter: 0.6 }))),
    ],
  });
  for (const [s, w] of [[10.2, 2.0], [13.6, 1.8]] as const) cb.plane(latt, h8.F, s, 0.03, h8.g + 1.6, w, 1.2);
  cb.box(paintMat('#f2f2ee', 0.9, 0), h8.F, 0, h8.L, 0, 0.6, h8.g + 3.0, h8.g + 3.3);
  // ---- Exército 16 and 18 (south fronts, s from the west) ----
  const blu = '#2a4aa0';
  house(cb, {
    a: [-141.3, -255.3], b: [-135.3, -256.8], ring: [[-141.3, -255.3], [-135.3, -256.8], [-136.7, -262.2], [-142.7, -260.7]],
    eave: 6.0, wall: W, plinth: { y: 0.4, c: blu }, bands: [{ y0: 3.0, y1: 3.2, c: blu, p: 0.03 }],
    openings: [
      { kind: 'win', s: 2.0, w: 1.1, y0: 1.0, h: 1.2, col: '#efefea', frame: wf, shutter: 0.8 },
      { kind: 'french', s: 4.8, w: 0.9, y0: 3.4, h: 2.0, col: '#efefea', frame: wf, shutter: 0.7 },
      { kind: 'win', s: 2.0, w: 1.0, y0: 3.9, h: 1.1, col: '#efefea', frame: wf, shutter: 0.7 },
    ],
    balconies: [{ s0: 4.1, s1: 5.5, y: 3.3, d: 0.5, rail: '#1d1e20', edge: blu }],
  });
  house(cb, {
    a: [-148.9, -253.3], b: [-141.3, -255.3], ring: [[-148.9, -253.3], [-141.3, -255.3], [-142.7, -260.7], [-150.3, -258.7]],
    eave: 5.6, wall: W, plinth: { y: 0.4, c: blu }, bands: [{ y0: 3.0, y1: 3.2, c: blu, p: 0.03 }, { y0: 0, y1: 5.6, c: '#e8d040', s0: 0, s1: 1.8 }],
    openings: [
      { kind: 'door', s: 0.9, w: 0.7, y0: 0.05, h: 2.2, col: '#f3f3ef', fill: 'panels', frame: wf },
      { kind: 'win', s: 2.8, w: 0.6, y0: 1.2, h: 0.8, col: '#efefea', frame: wf },
      { kind: 'door', s: 4.2, w: 0.75, y0: 0.05, h: 2.3, col: '#2c2a28', fill: 'iron', frame: wf },
      { kind: 'win', s: 6.0, w: 1.0, y0: 1.0, h: 1.2, col: '#efefea', frame: wf, shutter: 0.8 },
      ...[2.8, 6.0].map((s): Opening => ({ kind: 'win', s, w: 1.0, y0: 3.7, h: 1.1, col: '#efefea', frame: wf, shutter: 0.7 })),
    ],
  });
  // ---- w376080722 (east front, s from the south) ----
  const h722 = house(cb, {
    a: [-216.2, -191.1], b: [-217.8, -196.9], ring: [[-216.2, -191.1], [-217.8, -196.9], [-225.3, -194.9], [-227.2, -194.4], [-225.5, -188.4]],
    eave: 6.4, wall: mats.plaster('#ecd8a0'), plinth: { y: 0.3, c: '#c9b480' },
    bands: [{ y0: 0.3, y1: 2.9, c: '#a8a49a', s0: 0.6, s1: 2.3 }],
    openings: [
      { kind: 'door', s: 1.45, w: 0.85, y0: 0.05, h: 2.3, col: '#6a3e24', fill: 'panels', frame: wf },
      { kind: 'win', s: 3.6, w: 0.9, y0: 1.0, h: 1.1, col: '#6a3e24', fill: 'louvres', frame: wf },
      { kind: 'french', s: 1.5, w: 1.0, y0: 3.4, h: 2.0, col: '#6a3e24', fill: 'panels', frame: wf },
      { kind: 'win', s: 3.8, w: 0.8, y0: 3.8, h: 1.0, col: '#6a3e24', fill: 'louvres', frame: wf },
    ],
  });
  cb.box(paintMat('#f2f2ee', 0.9, 0), h722.F, 0.2, 2.8, -0.6, 0.0, h722.g + 3.2, h722.g + 3.35);
  // ---- w376080729 (west front, s from the north) ----
  house(cb, {
    a: [-238.7, -180.6], b: [-237.2, -175.0], ring: [[-238.7, -180.6], [-237.2, -175.0], [-229.4, -177.1], [-231.0, -182.6], [-231.6, -182.5]],
    eave: 3.8, parapet: 4.2, wall: mats.plaster('#efe0b8'), plinth: { y: 0.4, c: '#9a9ea0' }, cornice: '#ecebe6',
    openings: [
      { kind: 'win', s: 0.8, w: 0.8, y0: 1.0, h: 1.2, col: '#efefea', frame: wf, shutter: 0.8 },
      { kind: 'door', s: 2.3, w: 0.75, y0: 0.05, h: 2.3, col: '#f3f3ef', fill: 'glass', cols: 1, rows: 3, frame: { c: '#d8d4ca', w: 0.18, stone: true } },
      { kind: 'door', s: 4.4, w: 0.9, y0: 0.05, h: 2.4, col: '#f3f3ef', fill: 'iron', frame: wf },
    ],
  });
  // ---- Cândido 3 (east front, s from the south) ----
  const h3 = house(cb, {
    a: [-17.2, 295.9], b: [-19.4, 287.2], ring: [[-17.2, 295.9], [-19.4, 287.2], [-27.8, 289.5], [-26.6, 294.5], [-24.0, 294.0], [-23.2, 297.3]],
    eave: 12.0, wall: mats.plaster('#f0e2c4'), plinth: { y: 0.6, c: '#a9adb0' },
    openings: [
      { kind: 'door', s: 1.0, w: 0.7, y0: 0.05, h: 2.3, col: '#6a3e24', fill: 'panels', frame: wf },
      { kind: 'door', s: 3.0, w: 0.85, y0: 0.05, h: 2.4, col: '#f3f3ef', fill: 'iron', frame: wf },
      { kind: 'win', s: 6.5, w: 1.6, y0: 1.0, h: 1.2, col: '#efefea', frame: wf, shutter: 0.9 },
      ...[2.0, 4.6, 7.2].flatMap((s) => [3.8, 6.6, 9.4].map((y0): Opening => ({ kind: 'win', s, w: 1.2, y0, h: 1.3, col: '#efefea', frame: wf, shutter: 0.6 }))),
    ],
    balconies: [3.6, 6.4, 9.2].map((y) => ({ s0: 5.6, s1: 8.8, y, d: 1.0, rail: '#f2f2ee', edge: '#ecebe6' })),
  });
  cb.box(paintMat('#d8dadc', 0.5, 0.5), h3.F, 2.4, 3.6, 0.5, 0.55, h3.g, h3.g + 0.9);
  // ---- Cândido 12 (south front, s from the west) ----
  const o12: Opening[] = [{ kind: 'door', s: 11.7, w: 1.0, y0: 0.05, h: 2.4, col: '#f3f3ef', fill: 'glass', cols: 1, rows: 3, frame: wf }];
  for (const s of [2.2, 5.8, 9.8, 14.4, 17.2]) {
    o12.push({ kind: 'win', s, w: 1.6, y0: 0.9, h: 1.4, col: '#efefea', cols: 3, rows: 2, frame: wf });
    for (const y0 of [3.6, 6.6]) o12.push({ kind: 'french', s, w: 1.2, y0, h: 2.2, col: '#efefea', cols: 2, rows: 3, frame: wf });
  }
  house(cb, {
    a: [-6.7, 304.7], b: [11.0, 299.8], ring: [[-6.7, 304.7], [11.0, 299.8], [8.6, 291.0], [6.2, 291.6], [0.6, 293.2], [-9.0, 295.8]],
    eave: 10.4, wall: mats.plaster('#f2ead4'), base: { y: 3.0, m: W }, plinth: { y: 0.8, c: '#e2e8b8' }, openings: o12,
    balconies: [2.2, 5.8, 9.8, 14.4, 17.2].flatMap((s) => [3.5, 6.5].map((y) => ({ s0: s - 0.8, s1: s + 0.8, y, d: 0.5, rail: '#2f6a4a', edge: '#ecebe6' }))),
  });
  // ---- Dom Pedro V 14 (west front, s from the north) ----
  house(cb, {
    a: [-41.5, 292.8], b: [-39.2, 301.3], ring: [[-41.5, 292.8], [-39.2, 301.3], [-28.6, 298.7], [-29.5, 295.2], [-26.6, 294.5], [-27.8, 289.5], [-31.1, 290.3], [-32.4, 290.6]],
    eave: 9.6, wall: W, plinth: { y: 0.4, c: '#c9c4b8' },
    openings: [
      { kind: 'door', s: 1.3, w: 0.85, y0: 0.05, h: 2.3, col: '#f3f3ef', fill: 'panels', frame: { c: '#b9b6ae', w: 0.14, stone: true } },
      { kind: 'win', s: 3.6, w: 1.4, y0: 1.0, h: 1.2, col: '#efefea', frame: wf, shutter: 0.9 },
      { kind: 'door', s: 6.4, w: 0.85, y0: 0.05, h: 2.3, col: '#d8dcde', fill: 'iron', frame: wf },
      ...[2.0, 5.8].flatMap((s) => [3.8, 6.6].map((y0): Opening => ({ kind: 'french', s, w: 1.2, y0, h: 2.0, col: '#efefea', frame: wf, shutter: 0.5 }))),
    ],
    balconies: [3.6, 6.4].map((y) => ({ s0: 4.2, s1: 7.6, y, d: 1.0, rail: '#f2f2ee', edge: '#ecebe6' })),
  });
  // ---- António Passos 10 (west front, s from the north) ----
  const bgr = { c: '#8a9aa8', w: 0.24 };
  const h10 = house(cb, {
    a: [-76.6, 284.2], b: [-74.1, 293.9], ring: [[-76.6, 284.2], [-74.1, 293.9], [-66.8, 292.0], [-64.7, 291.5], [-67.3, 281.8], [-68.1, 282.0]],
    eave: 3.8, parapet: 4.6, wall: W, plinth: { y: 0.5, c: '#8a9aa8' }, cornice: '#8a9aa8',
    openings: [
      ...[1.5, 3.5, 5.6, 9.3].map((s): Opening => ({ kind: 'win', s, w: 0.9, y0: 1.0, h: 1.4, col: '#5a3a22', cols: 2, rows: 3, frame: bgr, arch: 0.2 })),
      { kind: 'door', s: 7.6, w: 0.8, y0: 0.05, h: 2.5, col: brown, fill: 'glass', cols: 1, rows: 2, frame: bgr, arch: 0.2 },
    ],
  });
  for (let s = 0.6; s < h10.L - 0.8; s += 1.6) cb.plane(textTex(32, 16, (x) => { x.fillStyle = '#f2f2ee'; x.fillRect(0, 0, 32, 16); x.strokeStyle = '#8a9aa8'; x.lineWidth = 2; x.beginPath(); x.moveTo(16, 2); x.lineTo(30, 8); x.lineTo(16, 14); x.lineTo(2, 8); x.closePath(); x.stroke(); }), h10.F, s + 0.6, 0.02, h10.g + 4.2, 1.2, 0.6);
  // ---- José Guimarães 35 (east front, s from the south) ----
  house(cb, {
    a: [-189.1, -218.5], b: [-190.7, -224.5], ring: [[-189.1, -218.5], [-190.7, -224.5], [-198.9, -222.2], [-198.5, -220.8], [-197.3, -216.3]],
    eave: 3.6, parapet: 4.0, wall: W, plinth: { y: 0.3, c: '#d6d3cb' }, cornice: '#ecebe6',
    openings: [
      { kind: 'win', s: 1.8, w: 1.7, y0: 1.0, h: 1.0, col: '#efefea', frame: wf, shutter: 0.95 },
      { kind: 'win', s: 3.5, w: 0.5, y0: 1.6, h: 0.5, col: '#efefea', frame: { c: '#d8d0bc', w: 0.1, stone: true } },
      { kind: 'door', s: 4.8, w: 0.75, y0: 0.05, h: 2.2, col: '#2f6a4a', fill: 'panels', frame: wf },
    ],
  });
  // ---- Jacinto 64 with 25 de Abril 55's west side (west front, s from the north) ----
  const hj = house(cb, {
    a: [-116.1, 267.9], b: [-114.0, 276.3], ring: [[-116.1, 267.9], [-114.0, 276.3], [-100.7, 273.1], [-102.9, 264.5]], mass: false,
    eave: 6.6, wall: W, plinth: { y: 0.4, c: '#c9c4b8' },
    openings: [
      ...[1.7, 6.6].flatMap((s) => [1.0, 3.9].map((y0): Opening => ({ kind: 'win', s, w: 1.1, y0, h: 1.1, col: '#efefea', frame: { c: '#e2dccc', w: 0.18, stone: true }, shutter: 0.8 }))),
      { kind: 'door', s: 4.4, w: 0.8, y0: 0.05, h: 2.4, col: '#f3f3ef', fill: 'glass', cols: 1, rows: 3, frame: wf },
    ],
  });
  for (let s = 0.2; s < hj.L; s += 0.4) cb.box(paintMat('#f2f2ee', 0.8, 0), hj.F, s, s + 0.2, 0, 0.1, hj.g + 6.6, hj.g + 6.85);
  // ---- the Jornal do Algarve boundary wall (east front, s from the south) ----
  const hw = house(cb, {
    a: [110.7, 279.5], b: [108.3, 270.9], ring: [[110.7, 279.5], [108.3, 270.9], [103.2, 272.3], [105.6, 280.9]],
    eave: 3.8, wall: mats.weathered('#e8dcc0'), wallUV: 3, plinth: { y: 0.3, c: '#c9b890' }, cornice: '#d8ccb0', openings: [],
  });
  cb.plane(textTex(96, 24, (x) => { x.clearRect(0, 0, 96, 24); x.strokeStyle = '#3a3c3e'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(4, 14); for (let i = 0; i < 12; i++) x.quadraticCurveTo(8 + i * 7, i % 2 ? 2 : 22, 11 + i * 7, 12); x.stroke(); }), hw.F, 3.4, 0.02, hw.g + 2.0, 1.4, 0.35, { transparent: true });
}

const mod: RefModule = {
  name: 'isabel-exercito-8',
  ids: [377478565, 376092903, 377002134, 376217295, 376080722, 376080729, 289698526, 285193132, 289698528, 289703542, 376080711, 377307041, 263077478],
  build,
};
export default mod;
