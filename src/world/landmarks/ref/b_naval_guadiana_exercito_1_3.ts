// The Associação Naval do Guadiana (OSM 264642927), the ruins at Rua do Exército 1 (286087802), Exército 3 / prédio
// w287073106, Avenida da República 223, Rua da Princesa 5, Rua Jornal do Algarve 19-B, Rua Almirante Cândido dos Reis
// 176 / 18 / 7, Rua Dr. José Guimarães 38, Rua António Capa 59 and the Ramirez prédio w376995197, from Diogo's photos
// (Street View 2026-05), on the align.json fronts. Openings in the order the photos show them.
//  - Associação Naval, west front (s from the north): two storeys faced in pale stone slabs: the glazed entrance under a
//    white awning, ribbon windows; a sculpture of two steel sails on the wall.
//  - The ruins (Exército 1), west front (s from the north): a crumbling ochre wall with bricked-up doorways.
//  - Exército 3 (287038456), north front (s from the east): white, three storeys, pilaster strips, stone-framed windows:
//    the recessed entrance with its name plate; green-railed balconies.
//  - w287073106, east front (s from the south): pink, two storeys, stone frames: brown casements either side of the
//    brown door under a transom; a balcony on a slab upstairs.
//  - República 223 (286087799), east front (s from the south): white, stone frames: windows and the green door; french
//    windows behind green iron balconies.
//  - Princesa 5 (285878904), east front: a building site: a concrete frame with brick infill behind green mesh and a
//    developer's board.
//  - Jornal 19-B (293322038): one more bay of the Jornal 21 arcade.
//  - Cândido 176 (281810258), west front (s from the north): white: a louvred window, the white door; a roller window
//    over a small green-railed balcony.
//  - Cândido 18 (285193134), west front (s from the north): cream with beige tiles and a yellow band: a roller window,
//    the navy door, the recessed glazed entrance over dark green tiles.
//  - Cândido 7 (289698523), east front (s from the south): white single storey under a dark carved frieze: the brown
//    door, a louvred window.
//  - José Guimarães 38 (281803689), west front (s from the north): white, peeling: a glazed door, the grilled window, a
//    white roller garage door.
//  - António Capa 59 (282030020), white over grey marble. East front (s from the south): a slit window, the white door
//    "59"; a yellow bay with a roller window. North front on Exército (s from the east): roller windows in yellow bays,
//    the door; balconies.
//  - w376995197, east front: white under a slab: the four-leaf door in a grey frame.
import * as THREE from 'three';
import { paintMat, textTex, type P } from './kit';
import type { CB } from './kit';
import type { RefModule } from './index';
import { house, insetRing, mats, type Opening } from './facade';

const rep = (t: THREE.Texture) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };

function build(cb: CB) {
  const W = mats.plaster('#f6f6f2'), wf = { c: '#ecebe6', w: 0.08 }, brown = '#5a3a22', sf = { c: '#e2d8c4', w: 0.18, stone: true };
  // ---- Associação Naval do Guadiana (west front, s from the north) ----
  const slabs = mats.tiles('#e8e0d0', 1.2);
  const hn = house(cb, {
    a: [189.0, 190.0], b: [191.9, 202.2], ring: [[189.0, 190.0], [191.9, 202.2], [194.2, 201.9], [197.5, 201.1], [197.1, 198.1], [208.7, 195.7], [206.0, 183.7], [194.6, 186.3], [193.8, 182.9], [191.0, 183.5], [187.5, 185.8], [187.4, 189.6]],
    eave: 6.0, parapet: 6.3, wall: slabs, wallUV: 1.2, plinth: { y: 0.2, c: '#c9c0b0' },
    openings: [
      { kind: 'door2', s: 2.6, w: 1.8, y0: 0.05, h: 2.5, col: '#c9d8e0', fill: 'glass', cols: 2, rows: 1, frame: { c: '#d8d8d4', w: 0.06 } },
      { kind: 'win', s: 8.0, w: 5.0, y0: 1.5, h: 0.6, col: '#a8c0cc', cols: 5, rows: 1, frame: { c: '#d8d8d4', w: 0.05 } },
      { kind: 'win', s: 1.6, w: 1.4, y0: 3.8, h: 0.9, col: '#a8c0cc', cols: 2, rows: 1, frame: { c: '#d8d8d4', w: 0.05 } },
      { kind: 'win', s: 6.2, w: 4.0, y0: 3.8, h: 0.9, col: '#a8c0cc', cols: 4, rows: 1, frame: { c: '#d8d8d4', w: 0.05 } },
      { kind: 'win', s: 10.8, w: 2.4, y0: 3.8, h: 0.9, col: '#a8c0cc', cols: 3, rows: 1, frame: { c: '#d8d8d4', w: 0.05 } },
    ],
  });
  cb.b.setUV(slabs, 1.2);
  cb.box(paintMat('#f4f2ec', 0.8, 0), hn.F, 1.4, 3.8, 0, 1.0, hn.g + 2.7, hn.g + 2.9);
  // the two sails: thin curved steel triangles standing off the wall
  const steel = new THREE.MeshStandardMaterial({ color: '#c8ccd0', roughness: 0.3, metalness: 0.7, side: THREE.DoubleSide });
  for (const [s, h, w] of [[9.6, 4.2, 1.5], [10.9, 3.6, 1.3]] as const) {
    const sh = new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(w, 0.3), new THREE.Vector2(0.15, h)]);
    cb.geo(steel, new THREE.ShapeGeometry(sh), hn.F, s, 0.35, hn.g + 2.4);
  }
  // ---- the ruins at Exército 1 (west front, s from the north) ----
  const hr = house(cb, {
    a: [-1.4, -284.5], b: [8.6, -246.6], ring: [[-1.4, -284.5], [8.6, -246.6], [19.8, -249.5], [15.8, -265.2], [12.9, -275.8], [12.1, -278.6], [10.8, -283.6], [14.4, -284.5], [13.4, -288.4]],
    eave: 3.6, wall: mats.weathered('#d0a850'), wallUV: 3, plinth: { y: 0.3, c: '#a88848' },
    openings: [6.0, 12.0, 17.2, 24.0, 30.0, 36.0].map((s): Opening => ({ kind: 'door', s, w: 1.0, y0: 0.05, h: 2.3, col: '#8a8478', fill: 'panels', frame: { c: '#e6dcc4', w: 0.2, stone: true } })),
  });
  cb.box(paintMat('#b89048', 0.95, 0), hr.F, 0, hr.L, -0.05, 0.25, hr.g + 3.4, hr.g + 3.7);
  // ---- Exército 3 (north front, s from the east) ----
  const o3: Opening[] = [{ kind: 'door', s: 11.0, w: 1.2, y0: 0.05, h: 2.6, col: '#3a3c3e', fill: 'glass', cols: 1, rows: 1, frame: { c: '#d8d0bc', w: 0.3, stone: true } }];
  for (const s of [2.0, 5.0, 8.4, 13.8, 17.0, 20.2]) {
    o3.push({ kind: 'win', s, w: 1.1, y0: 1.0, h: 1.3, col: '#efefea', frame: sf, shutter: 0.8 });
    for (const y0 of [3.8, 6.8]) o3.push({ kind: (s === 5.0 || s === 17.0) ? 'french' : 'win', s, w: 1.1, y0: (s === 5.0 || s === 17.0) ? y0 - 0.4 : y0, h: (s === 5.0 || s === 17.0) ? 2.1 : 1.3, col: '#efefea', frame: sf, shutter: 0.6 });
  }
  const h3 = house(cb, {
    a: [-9.2, -282.5], b: [-31.0, -276.5], ring: [[-9.2, -282.5], [-31.0, -276.5], [-28.4, -266.6], [-17.7, -269.5], [-15.3, -270.2], [-6.5, -272.6]],
    eave: 10.0, wall: W, plinth: { y: 0.3, c: '#c9c4b8' },
    bands: [{ y0: 0, y1: 10, c: '#ecebe6', s0: 6.6, s1: 6.9, p: 0.08 }, { y0: 0, y1: 10, c: '#ecebe6', s0: 15.4, s1: 15.7, p: 0.08 }],
    openings: o3,
    balconies: [5.0, 17.0].flatMap((s) => [3.3, 6.3].map((y) => ({ s0: s - 0.9, s1: s + 0.9, y, d: 0.8, rail: '#3a6a4a', edge: '#ecebe6' }))),
  });
  cb.plane(textTex(64, 40, (x) => { x.fillStyle = '#e8e2d4'; x.fillRect(0, 0, 64, 40); x.fillStyle = '#3a3c3e'; x.fillRect(10, 12, 44, 3); x.fillRect(12, 24, 40, 3); }), h3.F, 9.7, 0.02, h3.g + 1.7, 0.5, 0.32);
  // ---- w287073106 (east front, s from the south) ----
  house(cb, {
    a: [-36.4, -267.5], b: [-38.0, -274.0], ring: [[-36.4, -267.5], [-38.0, -274.0], [-45.3, -272.2], [-43.7, -265.7]],
    eave: 7.0, wall: mats.plaster('#f0d8d4'), plinth: { y: 0.4, c: '#c9b4ae' },
    openings: [
      ...[1.3, 5.4].flatMap((s) => [1.0, 3.9].map((y0): Opening => ({ kind: 'win', s, w: 1.1, y0, h: 1.2, col: '#4a2e20', cols: 2, rows: 2, frame: sf }))),
      { kind: 'door', s: 3.4, w: 0.8, y0: 0.05, h: 2.6, col: brown, fill: 'panels', frame: sf },
      { kind: 'french', s: 3.4, w: 0.9, y0: 3.5, h: 2.1, col: '#4a2e20', cols: 2, rows: 3, frame: sf },
    ],
    balconies: [{ s0: 2.2, s1: 4.6, y: 3.3, d: 0.8, rail: '#1d1e20', edge: '#ecebe6', front: '#f2f2ee', solid: 0.3 }],
  });
  // ---- República 223 (east front, s from the south) ----
  const grn = '#2f6a4a';
  house(cb, {
    a: [27.2, -268.2], b: [24.1, -278.9], ring: [[27.2, -268.2], [24.1, -278.9], [15.2, -276.5], [18.0, -265.8]],
    eave: 8.4, parapet: 8.9, wall: W, plinth: { y: 0.5, c: '#c9c4b8', stone: true }, cornice: '#ecebe6',
    openings: [
      ...[1.8, 6.6, 9.0].map((s): Opening => ({ kind: 'win', s, w: 1.0, y0: 1.1, h: 1.3, col: '#efefea', cols: 2, rows: 2, frame: sf })),
      { kind: 'door', s: 4.0, w: 0.9, y0: 0.05, h: 2.6, col: grn, fill: 'panels', frame: sf },
      ...[1.8, 6.6, 9.0].map((s): Opening => ({ kind: 'french', s, w: 1.0, y0: 4.4, h: 2.3, col: '#efefea', cols: 2, rows: 3, frame: sf })),
    ],
    balconies: [1.8, 6.6, 9.0].map((s) => ({ s0: s - 0.75, s1: s + 0.75, y: 4.3, d: 0.5, rail: grn, edge: '#ecebe6' })),
  });
  // ---- Princesa 5: building site (east front, s from the south) ----
  const brick = new THREE.MeshStandardMaterial({ roughness: 0.9, map: rep(textTex(32, 16, (x) => { x.fillStyle = '#c0603a'; x.fillRect(0, 0, 32, 16); x.strokeStyle = '#a84a2a'; x.strokeRect(0.5, 0.5, 15, 7); x.strokeRect(16.5, 0.5, 15, 7); x.strokeRect(8.5, 8.5, 15, 7); })) });
  cb.b.setUV(brick, 0.5);
  const h5 = house(cb, {
    a: [133.8, 245.2], b: [131.7, 237.3], ring: [[133.8, 245.2], [131.7, 237.3], [123.5, 239.4], [125.7, 247.4]],
    eave: 12.0, wall: brick, wallUV: 0.5, plinth: { y: 0.1, c: '#9a9690' }, roof: false,
    openings: [2.0, 6.0].flatMap((s) => [3.4, 6.4, 9.4].map((y0): Opening => ({ kind: 'win', s, w: 2.0, y0, h: 2.2, col: '#2c2e30', fill: 'panels', frame: 'none' }))),
  });
  const conc = paintMat('#b8b6b0', 0.95, 0);
  for (const y of [3.0, 6.0, 9.0, 12.0]) cb.box(conc, h5.F, 0, h5.L, -0.05, 0.25, h5.g + y - 0.25, h5.g + y);
  for (const s of [0.15, 4.0, h5.L - 0.15]) cb.box(conc, h5.F, s - 0.15, s + 0.15, -0.05, 0.25, h5.g, h5.g + 12.0);
  const mesh = new THREE.MeshStandardMaterial({ color: '#2f4a3b', transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false, roughness: 0.8 });
  cb.box(mesh, h5.F, 0, h5.L, 1.2, 1.24, h5.g, h5.g + 2.2);
  cb.solid(h5.F, 0, h5.L, 1.15, 1.3, h5.g, h5.g + 2.2);
  cb.plane(textTex(96, 128, (x) => { x.fillStyle = '#f2f0ea'; x.fillRect(0, 0, 96, 128); x.fillStyle = '#c8a060'; x.fillRect(40, 10, 40, 80); x.fillStyle = '#3a3c3e'; x.font = 'bold 9px sans-serif'; x.fillText('CONFORTO E', 6, 108); x.fillText('MODERNIDADE', 6, 120); }), h5.F, 7.2, 1.3, h5.g + 1.2, 1.4, 1.9);
  // ---- Jornal 19-B (east front, s from the south): one more arcade bay ----
  house(cb, {
    a: [103.4, 254.5], b: [102.8, 251.9], ring: [[102.8, 251.9], [103.4, 254.5], [99.4, 255.7], [98.8, 253.1]], eave: 3.6, wall: W, plinth: { y: 0.2, c: '#d6d3cb' },
    openings: [{ kind: 'door2', s: 1.35, w: 2.0, y0: 0.05, h: 2.8, col: '#4a4c4e', fill: 'glass', cols: 2, rows: 1, frame: { c: '#f3f2ee', w: 0.2 }, arch: 0.9 }],
  });
  // ---- Cândido 176 (west front, s from the north) ----
  house(cb, {
    a: [-152.2, -233.1], b: [-150.6, -227.3], ring: [[-152.2, -233.1], [-150.6, -227.3], [-143.3, -229.3], [-139.5, -230.4], [-140.2, -232.8], [-137.8, -233.4], [-138.7, -236.8], [-141.9, -235.9]],
    eave: 6.6, wall: W, plinth: { y: 0.3, c: '#d6d3cb' },
    openings: [
      { kind: 'win', s: 1.6, w: 0.9, y0: 1.0, h: 1.2, col: '#f2f2ee', fill: 'louvres', frame: wf },
      { kind: 'door', s: 3.6, w: 0.8, y0: 0.05, h: 2.3, col: '#f3f3ef', fill: 'panels', frame: wf },
      { kind: 'win', s: 1.2, w: 0.7, y0: 4.0, h: 1.0, col: '#efefea', frame: { c: '#e8c8c0', w: 0.12 } },
      { kind: 'french', s: 3.6, w: 1.0, y0: 3.6, h: 2.1, col: '#efefea', frame: wf, shutter: 0.5 },
    ],
    balconies: [{ s0: 2.9, s1: 4.3, y: 3.5, d: 0.4, rail: grn, edge: '#ecebe6' }],
  });
  // ---- Cândido 18 (west front, s from the north) ----
  const beige = mats.tiles('#e2d6c0', 0.5);
  const h18 = house(cb, {
    a: [-15.3, 271.6], b: [-13.5, 278.1], ring: [[-15.3, 271.6], [-13.5, 278.1], [-3.0, 275.3], [-3.7, 272.6], [-0.7, 271.7], [-1.6, 268.1], [-9.5, 270.1]],
    eave: 12.6, wall: mats.plaster('#f2e6cc'), base: { y: 3.0, m: beige, uv: 0.5 }, plinth: { y: 0.4, c: '#3a4a40', stone: true },
    bands: [{ y0: 3.0, y1: 3.25, c: '#e8c040', p: 0.03 }],
    openings: [
      { kind: 'win', s: 1.6, w: 1.0, y0: 1.0, h: 1.3, col: '#efefea', frame: wf, shutter: 0.9 },
      { kind: 'door', s: 3.0, w: 0.85, y0: 0.05, h: 2.4, col: '#1f2a5a', fill: 'glass', cols: 1, rows: 1, frame: wf },
      { kind: 'door', s: 5.2, w: 1.0, y0: 0.3, h: 2.3, col: '#d8dcde', fill: 'glass', cols: 1, rows: 3, frame: { c: '#f3f2ee', w: 0.3 } },
      ...[1.6, 4.6].flatMap((s) => [3.8, 6.8, 9.6].map((y0): Opening => ({ kind: 'win', s, w: 1.2, y0, h: 1.3, col: '#efefea', frame: wf, shutter: 0.7 }))),
    ],
    balconies: [3.7, 6.7, 9.5].map((y) => ({ s0: 3.6, s1: 6.4, y, d: 0.9, rail: '#f2f2ee', edge: '#ecebe6', front: '#f2f2ee', solid: 0.9 })),
  });
  cb.b.setUV(beige, 0.5);
  void h18;
  // ---- Cândido 7 (east front, s from the south) ----
  const h7 = house(cb, {
    a: [-22.7, 275.0], b: [-24.4, 268.7], ring: [[-22.7, 275.0], [-24.4, 268.7], [-30.9, 270.4], [-29.3, 276.7]],
    eave: 3.4, wall: W, plinth: { y: 0.4, c: '#c9c4b8' },
    openings: [
      { kind: 'door', s: 3.0, w: 0.9, y0: 0.05, h: 2.4, col: '#6a3e24', fill: 'panels', frame: wf, arch: 0.4 },
      { kind: 'win', s: 5.0, w: 0.8, y0: 1.0, h: 1.2, col: '#6a3e24', fill: 'louvres', frame: wf },
    ],
  });
  const frieze = new THREE.MeshStandardMaterial({ roughness: 0.7, map: rep(textTex(64, 32, (x) => { x.fillStyle = '#4a4c4e'; x.fillRect(0, 0, 64, 32); x.strokeStyle = '#d8d6cf'; x.lineWidth = 2; x.beginPath(); x.arc(16, 16, 8, 0, 7); x.arc(48, 16, 8, 0, 7); x.stroke(); x.beginPath(); x.moveTo(24, 16); x.lineTo(40, 16); x.stroke(); })) });
  cb.b.setUV(frieze, 0.8);
  cb.box(frieze, h7.F, 0.3, h7.L - 0.3, 0, 0.15, h7.g + 3.4, h7.g + 4.2);
  // ---- José Guimarães 38 (west front, s from the north) ----
  house(cb, {
    a: [-179.6, -216.5], b: [-177.8, -210.1], ring: [[-179.6, -216.5], [-177.8, -210.1], [-168.8, -212.5], [-165.6, -213.3], [-167.3, -219.7], [-169.8, -219.0]],
    eave: 3.8, wall: mats.weathered('#ecebe6'), wallUV: 2.5, plinth: { y: 0.3, c: '#c9c4b8' },
    openings: [
      { kind: 'door', s: 0.7, w: 0.8, y0: 0.05, h: 2.4, col: '#d8dcde', fill: 'glass', cols: 2, rows: 2, frame: { c: '#d8d8d4', w: 0.1 } },
      { kind: 'win', s: 3.2, w: 1.0, y0: 0.9, h: 1.3, col: '#3a2418', fill: 'iron', frame: wf },
      { kind: 'door2', s: 5.6, w: 1.6, y0: 0.05, h: 2.4, col: '#ecebe6', fill: 'louvres', frame: wf },
    ],
  });
  // ---- António Capa 59 (east front, s from the south; north front on Exército, s from the east) ----
  const r59: P[] = [[-101.7, -249.3], [-103.6, -256.1], [-110.1, -254.3], [-109.4, -251.6], [-111.3, -251.2], [-112.0, -253.8], [-112.3, -253.7], [-110.5, -247.0]];
  const e59 = house(cb, {
    a: [-101.7, -249.3], b: [-103.6, -256.1], ring: r59, mass: false,
    eave: 6.8, wall: W, plinth: { y: 0.8, c: '#7d858a', stone: true },
    bands: [{ y0: 0.8, y1: 6.8, c: '#e8c060', s0: 5.4, s1: 7.1 }],
    openings: [
      { kind: 'win', s: 2.0, w: 0.3, y0: 0.9, h: 1.4, col: '#efefea', frame: { c: '#d8d6cf', w: 0.06 } },
      { kind: 'door', s: 3.0, w: 0.85, y0: 0.05, h: 2.3, col: '#f3f3ef', fill: 'panels', frame: wf },
      { kind: 'win', s: 6.2, w: 1.0, y0: 1.0, h: 1.2, col: '#efefea', frame: wf, shutter: 0.8 },
      ...[2.4, 5.0].map((s): Opening => ({ kind: 'win', s, w: 1.0, y0: 4.0, h: 1.2, col: '#efefea', frame: wf, shutter: 0.7 })),
    ],
  });
  const yl = '#e8c060';
  house(cb, {
    a: [-103.6, -256.1], b: [-112.3, -253.7], ring: r59, mass: false,
    eave: 6.8, wall: W, plinth: { y: 0.5, c: '#7d858a', stone: true },
    bands: [{ y0: 0.5, y1: 6.8, c: yl, s0: 1.2, s1: 2.8 }, { y0: 0.5, y1: 6.8, c: yl, s0: 4.8, s1: 6.4 }],
    openings: [
      ...[2.0, 5.6].map((s): Opening => ({ kind: 'win', s, w: 1.1, y0: 1.0, h: 1.2, col: '#efefea', frame: wf, shutter: 0.95 })),
      { kind: 'door', s: 7.6, w: 0.8, y0: 0.05, h: 2.3, col: '#f3f3ef', fill: 'glass', cols: 1, rows: 3, frame: wf },
      ...[2.0, 5.6].map((s): Opening => ({ kind: 'french', s, w: 1.0, y0: 3.6, h: 2.1, col: '#efefea', frame: wf, shutter: 0.5 })),
    ],
    balconies: [2.0, 5.6].map((s) => ({ s0: s - 1.0, s1: s + 1.0, y: 3.4, d: 0.9, rail: '#f2f2ee', edge: '#ecebe6', front: '#f2f2ee', solid: 0.6 })),
  });
  cb.mass(paintMat('#f6f6f2', 0.9, 0), insetRing(r59, 0.3), e59.g - 0.5, e59.g + 6.8);
  // ---- w376995197 (east front, s from the south) ----
  const gf = { c: '#9a9ea0', w: 0.28 };
  const h197 = house(cb, {
    a: [-265.5, -38.5], b: [-266.3, -41.6], ring: [[-266.3, -41.6], [-272.8, -40.1], [-271.2, -33.3], [-269.4, -33.7], [-270.1, -36.3], [-268.4, -36.7], [-268.7, -37.7], [-265.5, -38.5]],
    eave: 10.0, wall: W, plinth: { y: 0.4, c: '#d6d3cb' },
    openings: [
      { kind: 'door2', s: 1.65, w: 2.2, y0: 0.05, h: 2.5, col: '#d8d8d4', fill: 'glass', cols: 4, rows: 2, frame: gf },
      ...[1.6].flatMap((s) => [3.9, 6.7].map((y0): Opening => ({ kind: 'win', s, w: 1.1, y0, h: 1.3, col: '#efefea', frame: wf, shutter: 0.7 }))),
    ],
  });
  cb.box(paintMat('#f2f2ee', 0.9, 0), h197.F, 0, h197.L, 0, 0.9, h197.g + 3.0, h197.g + 3.25);
}

const mod: RefModule = {
  name: 'naval-guadiana-exercito-1-3',
  ids: [376092913, 264642927, 286087802, 287038456, 287073106, 286087799, 285878904, 293322038, 281810258, 285193134, 289698523, 281803689, 282030020, 376995197],
  build,
};
export default mod;
