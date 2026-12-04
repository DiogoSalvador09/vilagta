// The yellow villa on Rua Doutor Manuel d'Arriaga (OSM w376995281), Avenida da República 51 (the op-art mural) / 237 /
// 239, Rua Dr. António Passos 4 / 17, Rua Almirante Cândido dos Reis 10 and prédios w376217306, Rua Jacinto José de
// Andrade 71 / 52, Rua Dr. José Guimarães 43 and the Exército prédios w376217300 / w376217322, from Diogo's photos (Street
// View 2026-05), on the align.json fronts. Openings in the order the photos show them.
//  - The yellow villa (376995281), east front (s from the south): yellow with grey stone frames: arched windows and the
//    arched door behind green louvres, under a porch of stone columns and a tiled canopy; green louvres upstairs; a low
//    wall with iron railings in front.
//  - República 51 (285870790), north front (s from the east): white: a garage, a big black-and-white geometric mural on
//    the wall, the door; windows above with flower boxes and a few coloured tiles.
//  - António Passos 4 (289703537), south front (s from the west): cream over marble: roller windows in grey frames; a
//    projecting yellow balcony box.
//  - António Passos 17 (377307035), east front (s from the south): white with dark grey bands and a zigzag relief on the
//    parapet: roller windows round the aluminium grille door "17".
//  - Cândido 10 (291739050), west front: a long weathered garden wall under a stepped top, scrawled over.
//  - Jacinto 71 (377303038), east front (s from the south): cream ceramic tiles over marble: a roller window, the brown
//    grille door; a yellow cornice and a white balustrade with a diamond panel above.
//  - Jacinto 52 (377307030), west front (s from the north): modern white and grey: roller windows, the dark door behind
//    a grille gate; a grey-tiled floor with a glass balcony above.
//  - José Guimarães 43 (376217324), east front (s from the south): cream, weathered, under a tiled roof: wood-framed
//    windows either side of the glazed wood door.
//  - w376217306, west front (s from the north): white stone-clad: a row of small square windows, the recessed glazed
//    entrance "188", a roller window.
//  - w376217300, east front (s from the south): cream under a pierced parapet: roller windows round the grille door.
//  - w376217322, west front (s from the north): derelict: bricked-up windows and a boarded door in stone frames.
//  - República 237 / 239 (376092895 / 376092894): pieces in the arcade block's east side (their masses here).
import * as THREE from 'three';
import { paintMat, rangeRoof, textTex, type P } from './kit';
import type { CB } from './kit';
import type { RefModule } from './index';
import { house, insetRing, mats, type Opening } from './facade';

function build(cb: CB) {
  const W = mats.plaster('#f6f6f2'), wf = { c: '#ecebe6', w: 0.08 };
  // ---- the yellow villa (east front, s from the south) ----
  const gr = '#2f6a4a', sf = { c: '#c9c6bc', w: 0.22, stone: true };
  const ov: Opening[] = [
    { kind: 'win', s: 11.6, w: 1.1, y0: 0.9, h: 1.6, col: gr, fill: 'louvres', frame: sf, arch: 0.4 },
    { kind: 'door2', s: 13.6, w: 1.5, y0: 0.05, h: 2.6, col: gr, fill: 'louvres', frame: sf, arch: 0.6 },
    { kind: 'door', s: 15.8, w: 1.0, y0: 0.05, h: 2.5, col: gr, fill: 'panels', frame: sf, arch: 0.4 },
    ...[11.6, 13.6, 15.8].map((s): Opening => ({ kind: 'win', s, w: 1.1, y0: 4.2, h: 1.4, col: gr, fill: 'louvres', frame: sf, arch: 0.4 })),
  ];
  for (const s of [2.0, 5.0, 8.0, 19.4, 22.4, 25.6]) { ov.push({ kind: 'win', s, w: 1.1, y0: 0.9, h: 1.5, col: gr, fill: 'louvres', frame: sf }); ov.push({ kind: 'win', s, w: 1.1, y0: 4.2, h: 1.4, col: gr, fill: 'louvres', frame: sf }); }
  const hv = house(cb, {
    a: [-284.3, -107.8], b: [-291.6, -134.9], ring: [[-284.3, -107.8], [-291.6, -134.9], [-309.8, -130.1], [-307.7, -122.4], [-306.1, -116.5], [-304.4, -110.5], [-293.3, -113.3], [-291.4, -105.9]],
    eave: 7.2, parapet: 7.6, wall: mats.plaster('#f0d070'), plinth: { y: 0.4, c: '#c9c6bc', stone: true }, cornice: '#f2ead4', openings: ov,
  });
  const colM = paintMat('#e8e4da', 0.7, 0);
  for (const s of [12.4, 15.0]) cb.geo(colM, new THREE.CylinderGeometry(0.16, 0.18, 3.0, 12), hv.F, s, 1.8, hv.g + 1.5);
  cb.box(paintMat('#f2ead4', 0.8, 0), hv.F, 10.8, 16.8, 0, 2.1, hv.g + 3.0, hv.g + 3.25);
  cb.box(paintMat('#b5654a', 0.8, 0), hv.F, 10.6, 17.0, 0.4, 2.3, hv.g + 3.25, hv.g + 3.45);
  cb.box(paintMat('#f0d070', 0.9, 0), hv.F, 12.2, 15.2, 0, 0.6, hv.g + 3.9, hv.g + 4.0);
  const rail = paintMat('#2c2e30', 0.5, 0.5);
  cb.box(paintMat('#e2dccc', 0.9, 0), hv.F, 9.0, 18.4, 2.6, 2.9, hv.g, hv.g + 0.6);
  cb.solid(hv.F, 9.0, 18.4, 2.6, 2.9, hv.g, hv.g + 1.6);
  for (let s = 9.0; s < 18.45; s += 0.14) cb.box(rail, hv.F, s - 0.015, s + 0.015, 2.73, 2.77, hv.g + 0.6, hv.g + 1.6);
  cb.box(rail, hv.F, 9.0, 18.4, 2.71, 2.79, hv.g + 1.55, hv.g + 1.62);
  // ---- República 51 (north front, s from the east) ----
  const h51 = house(cb, {
    a: [172.8, 270.2], b: [160.5, 273.3], ring: [[172.8, 270.2], [160.5, 273.3], [162.2, 279.8], [174.5, 276.8]],
    eave: 9.0, wall: W, plinth: { y: 0.2, c: '#d6d3cb' },
    openings: [
      { kind: 'door2', s: 1.8, w: 2.0, y0: 0.05, h: 2.4, col: '#f2f2ee', fill: 'louvres', frame: wf },
      { kind: 'door', s: 11.4, w: 0.85, y0: 0.05, h: 2.4, col: '#f3f3ef', fill: 'panels', frame: wf },
      ...[2.0, 5.6, 9.2, 11.6].flatMap((s) => [3.6, 6.4].map((y0): Opening => ({ kind: 'win', s, w: 1.2, y0, h: 1.3, col: '#efefea', frame: wf, shutter: 0.6 }))),
    ],
  });
  cb.plane(textTex(256, 96, (x) => { x.fillStyle = '#f4f4f2'; x.fillRect(0, 0, 256, 96); x.fillStyle = '#1d1e20'; for (let y = 6; y < 96; y += 12) x.fillRect(0, y, 256, 5); x.fillStyle = '#f4f4f2'; x.beginPath(); x.ellipse(90, 48, 70, 32, 0, 0, 7); x.fill(); x.fillStyle = '#1d1e20'; for (let i = 0; i < 9; i++) for (let j = 0; j < 4; j++) if ((i + j) % 2) x.fillRect(36 + i * 12, 26 + j * 11, 11, 10); x.strokeStyle = '#1d1e20'; x.lineWidth = 5; for (const [cx, cy, r] of [[200, 30, 14], [214, 70, 18], [160, 80, 9]]) { x.beginPath(); x.arc(cx, cy, r, 0, 7); x.stroke(); } }), h51.F, 6.6, 0.02, h51.g + 1.4, 6.0, 2.4);
  for (const [i, c] of ['#2a4aa0', '#e8c040', '#4a9a5a', '#2a4aa0'].entries()) cb.box(paintMat(c, 0.4, 0), h51.F, 1.2 + i * 0.45, 1.5 + i * 0.45, -0.01, 0.02, h51.g + 8.0 - (i % 2) * 0.4, h51.g + 8.25 - (i % 2) * 0.4);
  // ---- António Passos 4 (south front, s from the west) ----
  const h4 = house(cb, {
    a: [-65.5, 325.9], b: [-52.9, 322.7], ring: [[-65.5, 325.9], [-52.9, 322.7], [-55.5, 313.5], [-57.8, 314.1], [-58.7, 310.9], [-68.9, 313.5]],
    eave: 11.0, wall: mats.plaster('#f2e4b8'), plinth: { y: 0.6, c: '#d8d4ca', stone: true },
    openings: [
      ...[2.4, 6.0, 9.6].map((s): Opening => ({ kind: 'win', s, w: 1.2, y0: 1.0, h: 1.3, col: '#efefea', frame: { c: '#9a9ea0', w: 0.12 }, shutter: 0.9 })),
      { kind: 'door', s: 11.8, w: 0.85, y0: 0.05, h: 2.4, col: '#f3f3ef', fill: 'glass', cols: 1, rows: 3, frame: wf },
      ...[2.4, 6.0, 9.6].flatMap((s) => [3.8, 6.8].map((y0): Opening => ({ kind: 'win', s, w: 1.2, y0, h: 1.3, col: '#efefea', frame: wf, shutter: 0.6 }))),
    ],
  });
  cb.box(paintMat('#ecd890', 0.9, 0), h4.F, 4.6, 10.6, 0, 0.9, h4.g + 3.2, h4.g + 4.8);
  // ---- António Passos 17 (east front, s from the south) ----
  const dg = '#4a4e52';
  const h17 = house(cb, {
    a: [-76.0, 314.9], b: [-77.9, 307.9], ring: [[-76.0, 314.9], [-77.9, 307.9], [-90.6, 310.9], [-92.0, 311.3], [-90.1, 318.1], [-89.7, 318.0]],
    eave: 3.8, parapet: 4.4, wall: W, plinth: { y: 0.8, c: '#7d858a', stone: true }, cornice: dg,
    bands: [{ y0: 3.0, y1: 3.2, c: dg, p: 0.03 }],
    openings: [
      { kind: 'win', s: 1.6, w: 1.1, y0: 1.0, h: 1.2, col: '#efefea', frame: { c: '#9a9ea0', w: 0.12 }, shutter: 0.95 },
      { kind: 'door', s: 3.8, w: 0.85, y0: 0.05, h: 2.4, col: '#c9ccce', fill: 'iron', frame: wf },
      { kind: 'win', s: 5.8, w: 1.1, y0: 1.0, h: 1.2, col: '#efefea', frame: { c: '#9a9ea0', w: 0.12 }, shutter: 0.95 },
    ],
  });
  const zig = textTex(64, 16, (x) => { x.clearRect(0, 0, 64, 16); x.strokeStyle = dg; x.lineWidth = 3; x.beginPath(); for (let i = 0; i <= 8; i++) x.lineTo(i * 8, i % 2 ? 2 : 14); x.stroke(); });
  cb.plane(zig, h17.F, 4.0, 0.02, h17.g + 3.95, 1.6, 0.35, { transparent: true });
  // ---- Cândido 10 (west front): a garden wall ----
  const h10 = house(cb, {
    a: [-2.8, 317.0], b: [0.9, 331.6], ring: [[-2.8, 317.0], [0.9, 331.6], [10.3, 329.2], [6.2, 314.6]],
    eave: 2.8, wall: mats.weathered('#ecebe6'), wallUV: 3, plinth: { y: 0.3, c: '#c9c4b8' }, roof: false, openings: [],
  });
  for (let s = 0.4; s < h10.L; s += 1.2) cb.box(paintMat('#e8e6e0', 0.9, 0), h10.F, s, s + 0.6, -0.05, 0.25, h10.g + 2.8, h10.g + 3.2);
  cb.plane(textTex(192, 48, (x) => { x.clearRect(0, 0, 192, 48); x.strokeStyle = '#2c2e30'; x.lineWidth = 2; for (let r = 0; r < 3; r++) { x.beginPath(); x.moveTo(6, 10 + r * 14); for (let i = 0; i < 22; i++) x.lineTo(10 + i * 8, 10 + r * 14 + (i % 2 ? -4 : 3)); x.stroke(); } }), h10.F, 9.4, 0.02, h10.g + 1.3, 3.6, 1.0, { transparent: true });
  // ---- Jacinto 71 (east front, s from the south) ----
  const tileC = new THREE.MeshStandardMaterial({ roughness: 0.4, map: (() => { const t = textTex(32, 16, (x) => { x.fillStyle = '#e2d6b8'; x.fillRect(0, 0, 32, 16); x.strokeStyle = '#cfc2a2'; x.strokeRect(0.5, 0.5, 15, 15); x.strokeRect(16.5, 0.5, 15, 15); }); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; })() });
  cb.b.setUV(tileC, 0.4);
  const h71 = house(cb, {
    a: [-116.7, 300.1], b: [-118.5, 293.8], ring: [[-116.7, 300.1], [-118.5, 293.8], [-128.0, 296.3], [-129.2, 296.6], [-127.4, 303.0]],
    eave: 3.4, wall: tileC, wallUV: 0.4, plinth: { y: 0.9, c: '#a9adb0', stone: true }, cornice: '#e8c060',
    openings: [
      { kind: 'win', s: 1.8, w: 1.2, y0: 1.0, h: 1.1, col: '#5a4a3a', fill: 'louvres', frame: wf },
      { kind: 'door', s: 4.6, w: 0.9, y0: 0.05, h: 2.4, col: '#4a3020', fill: 'iron', frame: wf },
    ],
  });
  cb.box(paintMat('#e8c060', 0.8, 0), h71.F, 0, h71.L, 0, 0.4, h71.g + 3.4, h71.g + 3.8);
  for (let s = 0.3; s < h71.L - 0.2; s += 0.28) if (s < 2.4 || s > 4.2) cb.geo(paintMat('#f4f2ec', 0.7, 0), new THREE.CylinderGeometry(0.07, 0.09, 0.75, 6), h71.F, s, 0.15, h71.g + 4.2);
  cb.box(paintMat('#f4f2ec', 0.7, 0), h71.F, 0, h71.L, 0, 0.3, h71.g + 4.55, h71.g + 4.7);
  cb.box(paintMat('#f4f2ec', 0.8, 0), h71.F, 2.4, 4.2, 0, 0.12, h71.g + 3.8, h71.g + 4.6);
  cb.plane(textTex(32, 16, (x) => { x.clearRect(0, 0, 32, 16); x.fillStyle = '#e8c060'; x.beginPath(); x.moveTo(16, 1); x.lineTo(31, 8); x.lineTo(16, 15); x.lineTo(1, 8); x.fill(); }), h71.F, 3.3, 0.13, h71.g + 4.2, 1.4, 0.6, { transparent: true });
  // ---- Jacinto 52 (west front, s from the north) ----
  const h52 = house(cb, {
    a: [-105.8, 307.0], b: [-103.8, 314.3], ring: [[-105.8, 307.0], [-103.8, 314.3], [-94.7, 312.0], [-93.1, 311.6], [-94.3, 307.4], [-92.3, 306.9], [-91.0, 306.6], [-91.9, 303.3], [-94.9, 304.1]],
    eave: 7.0, wall: W, plinth: { y: 0.3, c: '#7d858a' },
    openings: [
      { kind: 'win', s: 1.8, w: 1.4, y0: 1.0, h: 1.2, col: '#4a4e52', fill: 'louvres', frame: { c: '#7d8386', w: 0.3 } },
      { kind: 'win', s: 4.4, w: 1.4, y0: 1.0, h: 1.2, col: '#4a4e52', fill: 'louvres', frame: wf },
      { kind: 'door', s: 6.6, w: 0.9, y0: 0.05, h: 2.4, col: '#3a3c3e', fill: 'iron', frame: wf },
      ...[2.4, 5.4].map((s): Opening => ({ kind: 'french', s, w: 1.6, y0: 3.6, h: 2.2, col: '#3a4048', fill: 'louvres', frame: { c: '#2c2e30', w: 0.05 } })),
    ],
    balconies: [{ s0: 0.4, s1: 7.2, y: 3.4, d: 0.8, rail: '#c9d8e0', edge: '#7d858a', glass: true }],
  });
  cb.box(paintMat('#7d8386', 0.7, 0), h52.F, 0, h52.L, -0.01, 0.03, h52.g + 3.4, h52.g + 7.0);
  // ---- José Guimarães 43 (east front, s from the south) ----
  const h43 = house(cb, {
    a: [-197.9, -251.9], b: [-199.6, -257.9], ring: [[-197.9, -251.9], [-199.6, -257.9], [-209.3, -255.4], [-207.6, -249.3], [-205.5, -249.9]],
    eave: 3.2, wall: mats.weathered('#ecdcb4'), wallUV: 2.5, plinth: { y: 0.4, c: '#c9b890' }, roof: false,
    openings: [
      { kind: 'win', s: 1.0, w: 0.9, y0: 1.0, h: 1.3, col: '#efefea', cols: 2, rows: 3, frame: { c: '#8a4a2a', w: 0.1 } },
      { kind: 'door', s: 3.0, w: 0.85, y0: 0.05, h: 2.5, col: '#6a3e24', fill: 'glass', cols: 2, rows: 3, frame: { c: '#8a4a2a', w: 0.1 } },
      { kind: 'win', s: 4.9, w: 0.9, y0: 1.0, h: 1.3, col: '#efefea', cols: 2, rows: 3, frame: { c: '#8a4a2a', w: 0.1 } },
    ],
  });
  rangeRoof(cb, h43.F, h43.L, 7.0, h43.g + 3.2, 1.6, 0.3, '#b5654a');
  // ---- w376217306 (west front, s from the north) ----
  const slab = mats.tiles('#ecebe6', 1.0);
  const h306 = house(cb, {
    a: [-168.9, -293.7], b: [-164.9, -277.6],
    ring: [[-168.9, -293.7], [-164.9, -277.6], [-154.1, -280.2], [-151.6, -280.8], [-152.6, -284.6], [-155.4, -284.0], [-155.9, -286.0], [-154.2, -286.4], [-155.2, -290.2], [-157.4, -289.6], [-158.1, -292.3], [-156.2, -292.7], [-157.1, -296.8]],
    eave: 12.0, wall: slab, wallUV: 1.0, plinth: { y: 0.2, c: '#d6d3cb' },
    openings: [
      { kind: 'door2', s: 8.6, w: 1.6, y0: 0.05, h: 2.6, col: '#c9d8e0', fill: 'glass', cols: 2, rows: 1, frame: { c: '#d8d8d4', w: 0.3 } },
      ...[5.6, 6.5, 7.4, 8.3, 9.2].map((s): Opening => ({ kind: 'win', s, w: 0.45, y0: 3.4, h: 0.45, col: '#3a3c3e', frame: 'none' })),
      ...[2.0, 4.4, 11.4, 14.2].map((s): Opening => ({ kind: 'win', s, w: 1.2, y0: 1.0, h: 1.2, col: '#efefea', frame: wf, shutter: 0.8 })),
      ...[2.0, 5.0, 11.4, 14.2].flatMap((s) => [5.0, 7.8, 10.4].map((y0): Opening => ({ kind: 'win', s, w: 1.2, y0, h: 1.2, col: '#efefea', frame: wf, shutter: 0.6 }))),
    ],
  });
  cb.b.setUV(slab, 1.0);
  cb.plane(textTex(48, 24, (x) => { x.fillStyle = '#f4f4f2'; x.fillRect(0, 0, 48, 24); x.fillStyle = '#1f2a5a'; x.font = 'bold 16px serif'; x.fillText('188', 8, 19); }), h306.F, 8.6, 0.02, h306.g + 2.9, 0.5, 0.25);
  // ---- w376217300 (east front, s from the south) ----
  const h300 = house(cb, {
    a: [-142.2, -283.7], b: [-144.2, -291.0], ring: [[-142.2, -283.7], [-144.2, -291.0], [-150.1, -289.6], [-148.1, -282.2]],
    eave: 3.6, parapet: 4.2, wall: mats.plaster('#f2e8d0'), plinth: { y: 0.6, c: '#d8d4ca', stone: true }, cornice: '#ecebe6',
    openings: [
      { kind: 'win', s: 1.4, w: 1.1, y0: 1.0, h: 1.2, col: '#efefea', frame: { c: '#9a9ea0', w: 0.12 }, shutter: 0.9 },
      { kind: 'door', s: 3.6, w: 0.85, y0: 0.05, h: 2.4, col: '#f3f3ef', fill: 'iron', frame: wf },
      { kind: 'win', s: 6.0, w: 1.3, y0: 1.0, h: 1.2, col: '#efefea', frame: { c: '#9a9ea0', w: 0.12 }, shutter: 0.9 },
    ],
  });
  for (let s = 0.8; s < h300.L - 0.6; s += 0.6) cb.box(paintMat('#3a3c3e', 0.9, 0), h300.F, s, s + 0.18, -0.2, -0.19, h300.g + 3.75, h300.g + 3.95);
  // ---- w376217322 (west front, s from the north): derelict ----
  house(cb, {
    a: [-221.8, -245.4], b: [-220.5, -240.8], ring: [[-221.8, -245.4], [-220.5, -240.8], [-211.9, -243.2], [-213.2, -247.7]],
    eave: 3.8, parapet: 4.3, wall: mats.weathered('#ecebe6'), wallUV: 3, plinth: { y: 0.3, c: '#c9c4b8' }, cornice: '#d8d6cf',
    openings: [
      ...[1.0, 2.4].map((s): Opening => ({ kind: 'win', s, w: 0.9, y0: 0.6, h: 1.6, col: '#8a8478', fill: 'panels', frame: { c: '#d8d0bc', w: 0.16, stone: true }, arch: 0.2 })),
      { kind: 'door', s: 4.0, w: 1.1, y0: 0.05, h: 2.7, col: '#9a9488', fill: 'panels', frame: { c: '#d8d0bc', w: 0.16, stone: true }, arch: 0.3 },
    ],
  });
  // ---- República 237 / 239: pieces in the arcade block's east side ----
  for (const r of [[[11.9, -323.2], [12.6, -320.4], [9.1, -319.5], [8.3, -322.3]], [[10.6, -328.1], [11.3, -325.6], [7.8, -324.6], [7.2, -327.2]]] as P[][]) cb.mass(paintMat('#f0c070', 0.9, 0), insetRing(r, 0.3), cb.ground(r[0]) - 0.5, cb.ground(r[0]) + 11.4);
}

const mod: RefModule = {
  name: 'yellow-villa-arriaga-mural-51',
  ids: [376995281, 285870790, 289703537, 377307035, 291739050, 377303038, 377307030, 376217324, 376217306, 376217300, 376217322, 376092895, 376092894],
  build,
};
export default mod;
