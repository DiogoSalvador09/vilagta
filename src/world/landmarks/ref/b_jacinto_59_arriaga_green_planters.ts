// Rua Doutor Manuel d'Arriaga prédios w376995252 (green planters) / w376995254, the Exército prédios w376998987 /
// w376998984 and 27-B, the Jacinto José de Andrade prédio w377271886 and 59, Rua Dr. António Passos 11-A, Rua João de
// Deus 62 / 27, the Teófilo Braga prédio w376977566 (doors 11 and 13), the 25 de Abril prédio w377302999 (two tiled
// houses) and the walled lot w289701181 on Cândido dos Reis, from Diogo's photos (Street View 2026-05), on the
// align.json fronts. Openings in the order the photos show them.
//  - w376995252, east front (s from the south): white over marble: green-framed shop windows with curtains under green
//    transoms, green doors; iron balconies with green planter boxes above.
//  - w376995254, east front (s from the south): cream over a stone dado: brown doors with ironwork, white casements in
//    stone frames; a white balcony with a dotted band above.
//  - w376998987, east front (s from the south): white over grey marble: roller windows in grey frames, the grey door.
//  - w376998984, south front (s from the west): cream with brown pebble-dash panels: grille doors, roller and louvred
//    windows, glass-block strips; white-railed balconies and a pierced brick screen above.
//  - w377271886, north front (s from the east): marble below: green-framed shop windows with curtains, doors, a tiled
//    canopy; cream floors with stone frames and glazed balconies; east front: marble, roller windows, a long iron balcony.
//  - Passos 11-A (377324452), east front: the white door.
//  - Jacinto 59 (377303032), south front (s from the west): white over marble: windows with blinds under green
//    transoms, brown glazed doors; cream box balconies above.
//  - João de Deus 62 (377303030), west front (s from the north): white over grey: green louvred windows, the recessed
//    door; curved green iron balconies with green shutters above.
//  - João de Deus 27 (377303010), east front (s from the south): modern white: the roller garage door, the red recessed
//    entrance; a slatted balcony in a white frame above.
//  - w376977566, east front (s from the south): white under a scalloped tile eave: green doors 11 and 13 under pierced
//    transoms, a louvred window.
//  - w377302999 / w377302998, west fronts (s from the north): a single storey in red-and-white azulejos under a pierced
//    parapet (red frames: a window, the white door), then a two-storey house in blue-and-white azulejos.
//  - w289701181: a walled lot (concrete-block wall).
//  - Exército 27-B (377002120): a notch in Exército 27's front (mass only).
import * as THREE from 'three';
import { front, paintMat, textTex, type P } from './kit';
import type { CB } from './kit';
import type { RefModule } from './index';
import { tilesAt } from './en125Kit';
import { house, insetRing, mats, type Opening } from './facade';

function build(cb: CB) {
  const W = mats.plaster('#f6f6f2'), wf = { c: '#ecebe6', w: 0.08 };
  const gr = '#2f6a4a', gfr = { c: gr, w: 0.08 };
  // ---- w376995252 (east front, s from the south) ----
  const h252 = house(cb, {
    a: [-333.5, -88.2], b: [-335.7, -97.2], ring: [[-333.5, -88.2], [-335.7, -97.2], [-344.6, -94.9], [-346.5, -94.4], [-344.2, -85.4]],
    eave: 11.2, wall: W, plinth: { y: 0.6, c: '#d8d4cc', stone: true },
    openings: [
      { kind: 'door', s: 1.0, w: 0.85, y0: 0.05, h: 2.4, col: gr, fill: 'glass', cols: 1, rows: 2, frame: gfr },
      { kind: 'win', s: 3.4, w: 2.4, y0: 0.6, h: 1.8, col: '#e8eef0', cols: 2, rows: 1, frame: gfr },
      { kind: 'win', s: 6.6, w: 2.4, y0: 0.6, h: 1.8, col: '#e8eef0', cols: 2, rows: 1, frame: gfr },
      { kind: 'door', s: 8.6, w: 0.8, y0: 0.05, h: 2.4, col: gr, fill: 'glass', cols: 1, rows: 2, frame: gfr },
      ...[1.0, 3.4, 6.6, 8.6].map((s): Opening => ({ kind: 'win', s, w: s === 1.0 || s === 8.6 ? 0.8 : 2.4, y0: 2.55, h: 0.4, col: '#c9d0d4', cols: 3, rows: 1, frame: gfr })),
      ...[1.8, 4.6, 7.4].flatMap((s) => [3.8, 6.6, 9.4].map((y0): Opening => ({ kind: 'french', s, w: 1.2, y0, h: 2.0, col: '#efefea', frame: wf, shutter: 0.5 }))),
    ],
    balconies: [3.6, 6.4, 9.2].map((y) => ({ s0: 0.4, s1: 8.9, y, d: 1.0, rail: '#1d1e20', edge: '#ecebe6' })),
  });
  for (const y of [3.6, 6.4]) for (const s of [3.0, 6.2]) cb.box(paintMat('#8ac880', 0.8, 0), h252.F, s - 0.6, s + 0.6, 1.0, 1.3, h252.g + y + 0.6, h252.g + y + 0.85);
  // ---- w376995254 (east front, s from the south) ----
  const cr = mats.plaster('#f0e4c8'), sfr = { c: '#e2d2b0', w: 0.18, stone: true }, brn = '#6a3a22';
  const h254 = house(cb, {
    a: [-335.7, -97.2], b: [-337.0, -102.7], ring: [[-335.7, -97.2], [-337.0, -102.7], [-345.9, -100.4], [-344.6, -94.9]],
    eave: 7.0, wall: cr, plinth: { y: 0.7, c: '#e8d4b0', stone: true },
    openings: [
      { kind: 'door', s: 0.8, w: 0.75, y0: 0.05, h: 2.4, col: brn, fill: 'panels', frame: sfr },
      { kind: 'win', s: 2.2, w: 1.0, y0: 0.9, h: 1.4, col: '#efefea', cols: 2, rows: 3, frame: sfr },
      { kind: 'door2', s: 3.8, w: 1.2, y0: 0.05, h: 2.5, col: brn, fill: 'bars', frame: sfr },
      { kind: 'win', s: 5.1, w: 0.7, y0: 0.9, h: 1.4, col: '#efefea', cols: 1, rows: 3, frame: sfr },
      { kind: 'french', s: 1.6, w: 1.1, y0: 3.7, h: 2.0, col: '#efefea', frame: wf, shutter: 0.5 },
      { kind: 'win', s: 4.0, w: 1.1, y0: 4.2, h: 1.2, col: '#efefea', frame: wf, shutter: 0.6 },
    ],
    balconies: [{ s0: 0.3, s1: 5.4, y: 3.3, d: 0.8, rail: '#f2f2ee', edge: '#f2f2ee' }],
  });
  for (let s = 0.6; s < 5.2; s += 0.45) cb.geo(paintMat('#d8c8a8', 0.8, 0), new THREE.CircleGeometry(0.08, 10), h254.F, s, 0.81, h254.g + 3.38);
  // ---- w376998987 (east front, s from the south) ----
  const gyf = { c: '#7a8288', w: 0.14 };
  house(cb, {
    a: [-298.3, -165.0], b: [-301.4, -176.3], ring: [[-298.3, -165.0], [-301.4, -176.3], [-314.7, -172.9], [-318.0, -172.0], [-316.9, -168.1], [-314.4, -168.7], [-312.4, -161.4]],
    eave: 10.4, wall: W, plinth: { y: 0.6, c: '#7a8288', stone: true },
    openings: [
      ...[1.8, 5.4].map((s): Opening => ({ kind: 'win', s, w: 1.6, y0: 0.9, h: 1.5, col: '#efefea', frame: gyf, shutter: 0.95 })),
      { kind: 'door', s: 8.2, w: 0.9, y0: 0.05, h: 2.4, col: '#c9ccce', fill: 'bars', frame: gyf },
      { kind: 'win', s: 10.4, w: 1.2, y0: 0.9, h: 1.4, col: '#efefea', frame: gyf, shutter: 0.9 },
      ...[1.8, 5.4, 9.0].flatMap((s) => [3.9, 6.9].map((y0): Opening => ({ kind: 'win', s, w: 1.4, y0, h: 1.3, col: '#efefea', frame: wf, shutter: 0.6 }))),
    ],
  });
  // ---- w376998984 (south front, s from the west) ----
  const peb = tilesAt('#a07850', 0.08), cre = mats.plaster('#ece0c4');
  const o984: Opening[] = [];
  for (const u of [0, 9.0, 18.0]) {
    o984.push(
      { kind: 'door', s: u + 2.2, w: 0.85, y0: 0.05, h: 2.3, col: '#f3f3ef', fill: 'bars', frame: { c: '#e2d8c4', w: 0.12 } },
      { kind: 'win', s: u + 4.2, w: 2.2, y0: 0.9, h: 1.2, col: '#efefea', frame: wf, shutter: 0.95 },
      { kind: 'win', s: u + 5.9, w: 1.0, y0: 0.9, h: 1.2, col: '#f2f2ee', fill: 'louvres', frame: wf },
      { kind: 'door', s: u + 7.2, w: 0.8, y0: 0.05, h: 2.3, col: '#f3f3ef', fill: 'panels', frame: wf },
      { kind: 'french', s: u + 3.0, w: 1.1, y0: 3.4, h: 1.9, col: '#efefea', frame: wf, shutter: 0.5 },
      { kind: 'french', s: u + 6.8, w: 1.1, y0: 3.4, h: 1.9, col: '#efefea', frame: wf, shutter: 0.5 },
    );
  }
  const h984 = house(cb, {
    a: [-335.6, -132.1], b: [-309.5, -139.1], ring: [[-335.6, -132.1], [-309.5, -139.1], [-313.2, -152.7], [-318.3, -151.4], [-325.3, -149.5], [-339.2, -145.8]],
    eave: 5.8, wall: cre, plinth: { y: 0.3, c: '#c8b898' }, openings: o984,
    balconies: [0, 9.0, 18.0].flatMap((u) => [{ s0: u + 2.2, s1: u + 3.9, y: 3.2, d: 0.8, rail: '#f2f2ee', edge: '#f2f2ee' }, { s0: u + 6.0, s1: u + 7.7, y: 3.2, d: 0.8, rail: '#f2f2ee', edge: '#f2f2ee' }]),
  });
  cb.b.setUV(peb, 0.08);
  for (const u of [0, 9.0, 18.0]) {
    cb.box(peb, h984.F, u + 0.3, u + 1.6, -0.01, 0.03, h984.g + 0.3, h984.g + 2.6);
    cb.box(peb, h984.F, u + 3.1, u + 6.5, -0.01, 0.03, h984.g + 0.3, h984.g + 0.85);
    for (const s of [u + 7.8, u + 8.4]) cb.box(paintMat('#dfe8ea', 0.2, 0.1), h984.F, s, s + 0.4, -0.01, 0.04, h984.g + 0.3, h984.g + 2.6);
  }
  const brick = new THREE.MeshStandardMaterial({ roughness: 0.8, transparent: true, alphaTest: 0.5, map: (() => { const t = textTex(16, 16, (x) => { x.clearRect(0, 0, 16, 16); x.fillStyle = '#b8945e'; x.fillRect(0, 0, 16, 16); x.clearRect(3, 3, 4, 4); x.clearRect(9, 9, 4, 4); }); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; })() });
  cb.b.setUV(brick, 0.3);
  for (const u of [0, 9.0, 18.0]) cb.box(brick, h984.F, u + 4.2, u + 5.6, 0, 0.1, h984.g + 3.2, h984.g + 5.6);
  // ---- w377271886 (north + east fronts) ----
  const r886: P[] = [[-70.2, 336.0], [-95.9, 342.6], [-93.5, 351.5], [-80.3, 348.1], [-76.4, 347.0], [-68.0, 344.8]];
  const mar = tilesAt('#c8c0b8', 0.6), sf = { c: '#e2d8c4', w: 0.16, stone: true };
  const o886: Opening[] = [];
  for (let s = 2.0, i = 0; s < 26; s += 4.0, i++) {
    o886.push(i % 3 === 2 ? { kind: 'door', s, w: 1.0, y0: 0.05, h: 2.5, col: '#c9ccce', fill: 'glass', cols: 2, rows: 3, frame: wf }
      : { kind: 'win', s, w: 2.6, y0: 0.5, h: 2.0, col: '#7aa890', cols: 2, rows: 1, frame: gfr });
    for (const y0 of [3.8, 6.8, 9.8]) o886.push({ kind: 'win', s, w: i % 2 ? 1.3 : 2.4, y0, h: 1.4, col: '#efefea', cols: i % 2 ? 1 : 3, rows: 1, frame: sf, shutter: i % 2 ? 0.7 : 0 });
  }
  const h886 = house(cb, {
    a: [-70.2, 336.0], b: [-95.9, 342.6], ring: r886, mass: false,
    eave: 11.8, wall: mats.plaster('#f0e6d0'), base: { y: 3.0, m: mar, uv: 0.6 }, plinth: { y: 0.05, c: '#8a8e92' }, openings: o886,
  });
  cb.b.setUV(mar, 0.6);
  cb.box(paintMat('#b5654a', 0.8, 0), h886.F, 0, h886.L, 0, 0.6, h886.g + 3.0, h886.g + 3.3);
  house(cb, {
    a: [-68.0, 344.8], b: [-70.2, 336.0], ring: r886, mass: false,
    eave: 11.8, wall: mats.plaster('#f4f2ec'), base: { y: 3.0, m: mar, uv: 0.6 }, plinth: { y: 0.05, c: '#8a8e92' },
    openings: [
      { kind: 'win', s: 2.6, w: 1.3, y0: 0.9, h: 1.3, col: '#efefea', frame: wf, shutter: 0.9 },
      { kind: 'door', s: 4.8, w: 0.9, y0: 0.05, h: 2.4, col: '#3a3028', fill: 'glass', cols: 1, rows: 2, frame: wf },
      { kind: 'win', s: 7.0, w: 1.3, y0: 0.9, h: 1.3, col: '#efefea', fill: 'bars', frame: wf },
      ...[2.6, 6.6].flatMap((s) => [3.8, 6.8].map((y0): Opening => ({ kind: 'french', s, w: 1.3, y0, h: 2.0, col: '#efefea', frame: wf, shutter: 0.6 }))),
    ],
    balconies: [{ s0: 0.4, s1: 8.6, y: 3.6, d: 1.0, rail: '#1d1e20', edge: '#ecebe6' }],
  });
  cb.mass(paintMat('#f0e6d0', 0.9, 0), insetRing(r886, 0.3), h886.g - 0.5, h886.g + 11.8);
  // ---- Passos 11-A (east front) ----
  house(cb, {
    a: [-67.2, 348.0], b: [-67.8, 345.4], ring: [[-67.2, 348.0], [-67.8, 345.4], [-70.3, 346.0], [-69.6, 348.6]],
    eave: 6.2, wall: W, base: { y: 3.0, m: mar, uv: 0.6 }, plinth: { y: 0.05, c: '#8a8e92' },
    openings: [{ kind: 'door', s: 1.3, w: 0.9, y0: 0.05, h: 2.4, col: '#f3f3ef', fill: 'panels', frame: wf }],
  });
  // ---- Jacinto 59 (south front, s from the west) ----
  const h59 = house(cb, {
    a: [-119.1, 339.7], b: [-106.5, 336.4], ring: [[-119.1, 339.7], [-106.5, 336.4], [-108.1, 330.7], [-120.7, 334.0]],
    eave: 10.0, wall: W, plinth: { y: 0.7, c: '#8a8e92', stone: true },
    openings: [
      { kind: 'win', s: 1.6, w: 2.6, y0: 0.7, h: 1.6, col: '#d8d2c0', fill: 'louvres', frame: { c: '#3a3c3e', w: 0.08 } },
      { kind: 'win', s: 1.6, w: 2.6, y0: 2.4, h: 0.5, col: '#2f8a6a', cols: 3, rows: 1, frame: { c: '#3a3c3e', w: 0.06 } },
      { kind: 'door', s: 4.0, w: 0.9, y0: 0.05, h: 2.9, col: '#4a2e20', fill: 'glass', cols: 1, rows: 2, frame: { c: '#3a2418', w: 0.08 } },
      { kind: 'door', s: 7.4, w: 0.9, y0: 0.05, h: 2.9, col: '#4a2e20', fill: 'glass', cols: 1, rows: 2, frame: { c: '#3a2418', w: 0.08 } },
      { kind: 'win', s: 10.6, w: 2.6, y0: 0.7, h: 1.6, col: '#d8d2c0', fill: 'louvres', frame: { c: '#3a3c3e', w: 0.08 } },
      { kind: 'win', s: 10.6, w: 2.6, y0: 2.4, h: 0.5, col: '#2f8a6a', cols: 3, rows: 1, frame: { c: '#3a3c3e', w: 0.06 } },
      ...[1.8, 6.0, 10.6].flatMap((s) => [3.8, 6.8].map((y0): Opening => ({ kind: 'french', s, w: 1.1, y0, h: 2.0, col: '#efefea', frame: wf, shutter: 0.5 }))),
    ],
    balconies: [3.4, 6.4].map((y) => ({ s0: 4.6, s1: 7.6, y, d: 1.0, rail: '#e8c878', edge: '#e8c878', front: '#ecd08a', solid: 1.0 })),
  });
  void h59;
  // ---- João de Deus 62 (west front, s from the north) ----
  house(cb, {
    a: [-135.1, 331.1], b: [-133.3, 337.3], ring: [[-135.1, 331.1], [-133.3, 337.3], [-120.7, 334.0], [-121.4, 331.4], [-119.8, 331.0], [-120.6, 327.9], [-120.8, 327.2], [-123.6, 328.0]],
    eave: 9.6, wall: W, plinth: { y: 0.7, c: '#8a8e92', stone: true },
    openings: [
      { kind: 'win', s: 1.4, w: 1.3, y0: 1.0, h: 1.3, col: gr, fill: 'louvres', frame: { c: '#e2d8c4', w: 0.16 } },
      { kind: 'win', s: 3.6, w: 1.1, y0: 1.0, h: 1.3, col: gr, fill: 'louvres', frame: { c: '#e2d8c4', w: 0.16 } },
      { kind: 'door', s: 5.6, w: 0.9, y0: 0.05, h: 2.4, col: '#f3f3ef', fill: 'panels', frame: wf },
      ...[1.4, 3.8].flatMap((s) => [3.7, 6.6].map((y0): Opening => ({ kind: 'french', s, w: 1.0, y0, h: 2.1, col: gr, fill: 'louvres', frame: wf }))),
    ],
    balconies: [3.5, 6.4].flatMap((y) => [1.4, 3.8].map((s) => ({ s0: s - 0.8, s1: s + 0.8, y, d: 0.6, rail: gr, edge: '#ecebe6' }))),
  });
  // ---- João de Deus 27 (east front, s from the south) ----
  const h27 = house(cb, {
    a: [-146.1, 322.6], b: [-147.5, 317.3], ring: [[-146.1, 322.6], [-147.5, 317.3], [-157.9, 320.0], [-156.5, 325.2]],
    eave: 9.4, wall: W, plinth: { y: 0.2, c: '#d6d3cb' },
    openings: [
      { kind: 'door2', s: 2.2, w: 2.2, y0: 0.05, h: 2.4, col: '#e8e8e4', fill: 'louvres', frame: wf },
      { kind: 'door', s: 4.3, w: 1.0, y0: 0.05, h: 2.6, col: '#8a2a2a', fill: 'panels', frame: { c: '#8a2a2a', w: 0.05 } },
      { kind: 'french', s: 2.2, w: 1.6, y0: 3.4, h: 2.1, col: '#efefea', frame: wf, shutter: 0.6 },
      { kind: 'win', s: 1.6, w: 0.8, y0: 6.8, h: 0.5, col: '#3a3c3e', frame: wf },
      { kind: 'win', s: 3.6, w: 1.2, y0: 6.3, h: 1.3, col: '#efefea', frame: wf, shutter: 0.9 },
    ],
  });
  cb.box(paintMat('#f4f4f0', 0.7, 0), h27.F, 0.3, 4.6, 0, 0.5, h27.g + 2.7, h27.g + 2.9);
  for (const [s0, s1] of [[0.3, 0.5], [4.4, 4.6]]) cb.box(paintMat('#f4f4f0', 0.7, 0), h27.F, s0, s1, 0, 0.5, h27.g + 2.9, h27.g + 8.2);
  cb.box(paintMat('#f4f4f0', 0.7, 0), h27.F, 0.3, 4.6, 0, 0.5, h27.g + 8.0, h27.g + 8.2);
  for (const y of [3.1, 3.35, 3.6, 3.85]) cb.box(paintMat('#e8e8e4', 0.6, 0.1), h27.F, 0.6, 3.8, 0.75, 0.8, h27.g + y, h27.g + y + 0.08);
  cb.box(paintMat('#f4f4f0', 0.7, 0), h27.F, 0.6, 3.8, 0, 0.8, h27.g + 2.9, h27.g + 3.05);
  // ---- w376977566 (east front, s from the south) ----
  const gd = '#1f5a3e';
  const h566 = house(cb, {
    a: [-343.8, 19.4], b: [-345.4, 13.1], ring: [[-343.8, 19.4], [-345.4, 13.1], [-358.1, 16.3], [-358.5, 16.4], [-358.4, 16.8], [-357.0, 22.7], [-355.1, 22.3], [-355.8, 19.3], [-353.2, 18.7], [-352.5, 21.6]],
    eave: 3.6, wall: W, plinth: { y: 0.6, c: '#d8d4cc' }, roof: false,
    openings: [
      { kind: 'door', s: 1.5, w: 0.85, y0: 0.05, h: 2.3, col: gd, fill: 'panels', frame: wf },
      { kind: 'door', s: 3.2, w: 0.85, y0: 0.05, h: 2.3, col: gd, fill: 'glass', cols: 1, rows: 2, frame: wf },
      { kind: 'win', s: 5.3, w: 1.1, y0: 1.0, h: 1.3, col: '#f2f2ee', fill: 'louvres', frame: { c: '#c9c6be', w: 0.14 } },
    ],
  });
  const pt = new THREE.MeshStandardMaterial({ roughness: 0.7, transparent: true, alphaTest: 0.5, map: textTex(32, 16, (x) => { x.clearRect(0, 0, 32, 16); x.fillStyle = '#f2f2ee'; x.fillRect(0, 0, 32, 16); x.fillStyle = 'rgba(0,0,0,0)'; for (let i = 0; i < 4; i++) { x.save(); x.globalCompositeOperation = 'destination-out'; x.beginPath(); x.moveTo(i * 8 + 4, 3); x.lineTo(i * 8 + 7, 8); x.lineTo(i * 8 + 4, 13); x.lineTo(i * 8 + 1, 8); x.fill(); x.restore(); } }) });
  for (const s of [1.5, 3.2]) cb.box(pt, h566.F, s - 0.5, s + 0.5, 0, 0.08, h566.g + 2.4, h566.g + 2.75);
  for (let s = 0.15; s < h566.L; s += 0.3) cb.geo(paintMat('#c8b8a0', 0.8, 0), new THREE.CylinderGeometry(0.13, 0.13, 0.25, 8, 1, false, 0, Math.PI), h566.F, s, 0.15, h566.g + 3.5);
  // ---- w377302999 / w377302998: two tiled houses (west fronts, s from the north) ----
  const rdf = { c: '#c8484a', w: 0.14 };
  const hW = house(cb, {
    a: [-199.8, 297.0], b: [-198.6, 301.8], ring: [[-199.8, 297.0], [-198.6, 301.8], [-186.2, 298.6], [-187.5, 293.9]],
    eave: 3.4, parapet: 4.0, wall: mats.azulejo('#c03a3a', '#e8a0a0'), wallUV: 0.3, plinth: { y: 0.5, c: '#c8484a' }, cornice: '#f2f2ee',
    openings: [
      { kind: 'win', s: 1.3, w: 1.1, y0: 0.9, h: 1.3, col: '#efefea', cols: 2, rows: 2, frame: rdf },
      { kind: 'door', s: 3.6, w: 0.9, y0: 0.05, h: 2.4, col: '#f3f3ef', fill: 'glass', cols: 1, rows: 3, frame: rdf },
    ],
  });
  const pr = new THREE.MeshStandardMaterial({ roughness: 0.7, transparent: true, alphaTest: 0.5, map: (() => { const t = textTex(16, 16, (x) => { x.clearRect(0, 0, 16, 16); x.fillStyle = '#b8483a'; x.fillRect(0, 0, 16, 16); x.clearRect(2, 2, 5, 5); x.clearRect(9, 9, 5, 5); x.clearRect(9, 2, 5, 5); x.clearRect(2, 9, 5, 5); }); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; })() });
  cb.b.setUV(pr, 0.25);
  cb.box(pr, hW.F, 0.6, 2.2, 0, 0.1, hW.g + 3.45, hW.g + 3.95);
  house(cb, {
    a: [-198.6, 301.8], b: [-197.1, 307.6], ring: [[-198.6, 301.8], [-197.1, 307.6], [-184.8, 304.5], [-185.2, 302.8], [-186.2, 298.6]],
    eave: 6.8, wall: mats.azulejo('#2f4f9f', '#8fa8d8'), wallUV: 0.3, plinth: { y: 0.6, c: '#3a3d40', stone: true }, cornice: '#f2f2ee',
    bands: [{ y0: 3.0, y1: 3.25, c: '#f2f2ee', p: 0.05 }],
    openings: [
      { kind: 'door', s: 1.4, w: 0.9, y0: 0.05, h: 2.4, col: '#c9ccce', fill: 'glass', cols: 1, rows: 3, frame: wf },
      { kind: 'win', s: 4.4, w: 1.2, y0: 0.9, h: 1.3, col: '#efefea', frame: wf, shutter: 0.8 },
      ...[1.6, 4.4].map((s): Opening => ({ kind: 'win', s, w: 1.3, y0: 4.0, h: 1.3, col: '#efefea', frame: wf, shutter: 0.6 })),
    ],
  });
  // ---- w289701181: a walled lot (concrete blocks) ----
  const lot: P[] = [[38.2, 349.0], [42.5, 364.0], [12.1, 372.6], [10.8, 368.2], [20.3, 365.5], [18.5, 358.7], [16.1, 350.0], [14.6, 344.4], [23.4, 342.0], [22.8, 339.9], [28.4, 338.4], [31.7, 350.8]];
  const blk = tilesAt('#958c80', 0.4), g0 = cb.ground([27, 366]);
  cb.b.setUV(blk, 0.4);
  for (const [a, b] of [[[12.1, 372.6], [42.5, 364.0]], [[42.5, 364.0], [38.2, 349.0]]] as [P, P][]) {
    const { F, L } = front(a, b, lot);
    cb.box(blk, F, 0, L, -0.2, 0, g0, g0 + 2.6);
    cb.box(paintMat('#8a8276', 0.9, 0), F, 0, L, -0.25, 0.05, g0 + 2.6, g0 + 2.7);
  }
  // ---- Exército 27-B: a notch in Exército 27's front ----
  const r120: P[] = [[-294.9, -202.5], [-290.7, -203.6], [-289.7, -200.0], [-293.9, -198.9]];
  cb.mass(paintMat('#f6f6f2', 0.9, 0), insetRing(r120, 0.3), cb.ground(r120[0]) - 0.5, cb.ground(r120[0]) + 11.8);
}

const mod: RefModule = {
  name: 'jacinto-59-arriaga-green-planters',
  ids: [376995252, 376995254, 376998987, 376998984, 377271886, 377324452, 377303032, 377303030, 377303010, 376977566, 377302999, 377302998, 289701181, 377002120],
  build,
};
export default mod;
