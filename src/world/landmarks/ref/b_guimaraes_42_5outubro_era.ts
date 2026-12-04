// Rua Dr. José Guimarães 42, Rua Dom Pedro V 7 / 16-A, Rua Almirante Cândido dos Reis 14, Rua do Exército 10 and prédios
// w376222539 / w376222519, the Arriaga prédio w376222535, Rua Dr. António Passos 29, Rua 25 de Abril 55, Rua
// Conselheiro Frederico Ramirez 66-A and the Rua 5 de Outubro prédios w1537677040 / w1537677041, from Diogo's photos
// (Street View 2026-05), on the align.json fronts. Openings in the order the photos show them.
//  - José Guimarães 42 (281803691): white with ochre bands, dado and window panels. West front (s from the north): a
//    roller window in an ochre panel, a small high window. North front (s from the east): the brown wood garage doors,
//    a roller window in an ochre panel, under a tiled eave.
//  - Dom Pedro V 7 (289703550), east front (s from the south): ochre, peeling, grey stone surrounds and pilaster with
//    medallions: an old wood window, the green casement, the green door, a green window.
//  - Cândido 14 (291739052), west front (s from the north): an ochre bit with a bricked door and an arched casement,
//    then grey: the brown glazed double door under a concrete canopy.
//  - Exército 10 (376092902), south front (s from the west): white, three storeys: windows behind dark diagonal wood
//    lattices either side of the white door; a projecting first floor.
//  - w376222535, west front (s from the north): white: a roller window, the green iron double door "36", the white
//    sectional garage "34".
//  - w376222539, north front (s from the east): derelict, behind green mesh: a green door, the blue wooden double door.
//  - António Passos 29 (377307039), east front (s from the south): a cream strip with the grille door, then grey-green
//    under a vented parapet: casement windows, one boarded.
//  - Dom Pedro V 16-A (292040869), west front: the white door, a roller window, cream box balconies above.
//  - 5 de Outubro w1537677041, east front (s from the south): black glossy tiles below: roller windows; white above with
//    black-railed balconies.
//  - 5 de Outubro w1537677040, east front (s from the south): dark grey tiles below: the entrance, the ERA estate
//    agency under a red awning; white above with balconies.
//  - w376222519, south front (s from the west): yellow and white bays over grey marble: roller windows; a black-railed
//    balcony.
//  - Ramirez 66-A (376995200), south front: the glass door of the "Casa Li" shop under a white awning; a pink balcony
//    band above.
//  - 25 de Abril 55 (377307023), north front (s from the east): white over grey: a roller window in a textured stone
//    surround; windows above.
import * as THREE from 'three';
import { paintMat, textTex, type P } from './kit';
import type { CB } from './kit';
import type { RefModule } from './index';
import { house, insetRing, mats, type Opening } from './facade';

function build(cb: CB) {
  const W = mats.plaster('#f6f6f2'), wf = { c: '#ecebe6', w: 0.08 }, stone = { c: '#a8aeb4', w: 0.2, stone: true };
  const och = '#e0a050';
  // ---- José Guimarães 42 (west and north fronts) ----
  const r42: P[] = [[-182.0, -225.5], [-184.5, -234.3], [-174.8, -236.9], [-174.3, -235.0], [-172.0, -235.6], [-172.5, -237.5], [-171.6, -237.8], [-170.0, -232.1], [-172.2, -231.4], [-171.4, -228.2]];
  const w42 = house(cb, {
    a: [-184.5, -234.3], b: [-182.0, -225.5], ring: r42, mass: false, eave: 3.6, wall: W, plinth: { y: 0.5, c: och },
    bands: [{ y0: 3.1, y1: 3.35, c: och, p: 0.03 }, { y0: 0.5, y1: 3.1, c: och, s0: 4.2, s1: 5.8 }],
    openings: [
      { kind: 'win', s: 5.0, w: 1.1, y0: 1.0, h: 1.2, col: '#efefea', frame: { c: '#d8d6cf', w: 0.1 }, shutter: 0.95 },
      { kind: 'win', s: 8.0, w: 0.5, y0: 1.8, h: 0.5, col: '#efefea', frame: wf, shutter: 0.8 },
    ],
  });
  const n42 = house(cb, {
    a: [-174.8, -236.9], b: [-184.5, -234.3], ring: r42, mass: false, eave: 3.6, wall: W, plinth: { y: 0.5, c: och },
    bands: [{ y0: 3.1, y1: 3.35, c: och, p: 0.03 }, { y0: 0.5, y1: 3.1, c: och, s0: 6.2, s1: 7.8 }],
    openings: [
      { kind: 'door2', s: 3.5, w: 1.9, y0: 0.05, h: 2.4, col: '#7a4a2a', fill: 'panels', frame: wf },
      { kind: 'win', s: 7.0, w: 1.1, y0: 1.0, h: 1.2, col: '#efefea', frame: { c: '#d8d6cf', w: 0.1 }, shutter: 0.95 },
    ],
  });
  cb.box(paintMat('#b5654a', 0.8, 0), n42.F, 0, n42.L, 0, 0.35, n42.g + 3.6, n42.g + 3.8);
  cb.mass(paintMat('#f6f6f2', 0.9, 0), insetRing(r42, 0.3), w42.g - 0.5, w42.g + 3.6);
  // ---- Dom Pedro V 7 (east front, s from the south) ----
  const grn = '#2f6a4a';
  const h7 = house(cb, {
    a: [-51.3, 287.9], b: [-53.7, 278.8], ring: [[-51.3, 287.9], [-53.7, 278.8], [-60.8, 280.6], [-62.7, 281.1], [-60.3, 290.2], [-59.4, 290.0]],
    eave: 3.8, parapet: 4.2, wall: mats.weathered('#dcb880'), wallUV: 2.5, plinth: { y: 0.5, c: '#b8a080' }, cornice: '#e0c898',
    openings: [
      { kind: 'win', s: 1.0, w: 1.1, y0: 0.9, h: 1.6, col: '#6a4a30', cols: 2, rows: 3, frame: stone },
      { kind: 'win', s: 4.6, w: 0.9, y0: 1.0, h: 1.4, col: '#efefea', cols: 2, rows: 2, frame: { c: grn, w: 0.08 } },
      { kind: 'door', s: 6.6, w: 0.8, y0: 0.05, h: 2.4, col: grn, fill: 'panels', frame: stone },
      { kind: 'win', s: 8.3, w: 0.7, y0: 1.0, h: 1.3, col: '#efefea', cols: 2, rows: 2, frame: { c: grn, w: 0.08 } },
    ],
  });
  cb.box(paintMat('#a8aeb4', 0.8, 0), h7.F, 2.5, 2.9, 0, 0.08, h7.g + 0.5, h7.g + 3.8);
  for (const y of [1.0, 1.8, 2.6]) cb.geo(paintMat('#c9ccce', 0.8, 0), new THREE.CircleGeometry(0.13, 10), h7.F, 2.7, 0.09, h7.g + y);
  // ---- Cândido 14 (west front, s from the north) ----
  const h14 = house(cb, {
    a: [-9.5, 289.5], b: [-8.1, 295.5], ring: [[-9.5, 289.5], [-8.1, 295.5], [0.6, 293.2], [-0.9, 287.3], [-3.5, 288.0]],
    eave: 3.8, wall: mats.weathered('#dcb478'), wallUV: 2.5, plinth: { y: 0.4, c: '#b89a6a' },
    bands: [{ y0: 0, y1: 3.8, c: '#9a9ea0', s0: 3.6, s1: 6.2 }],
    openings: [
      { kind: 'door', s: 0.7, w: 0.8, y0: 0.05, h: 2.2, col: '#8a8478', fill: 'panels', frame: { c: '#ecebe6', w: 0.14 } },
      { kind: 'win', s: 2.4, w: 0.8, y0: 1.0, h: 1.3, col: '#efefea', cols: 2, rows: 3, frame: { c: '#ecebe6', w: 0.16 }, arch: 0.25 },
      { kind: 'door2', s: 4.9, w: 1.4, y0: 0.05, h: 2.4, col: '#3a2418', fill: 'glass', cols: 2, rows: 2, frame: { c: '#ecebe6', w: 0.1 } },
      { kind: 'win', s: 4.9, w: 1.4, y0: 2.6, h: 0.3, col: '#efefea', frame: { c: '#ecebe6', w: 0.06 } },
    ],
  });
  cb.box(paintMat('#ecebe6', 0.8, 0), h14.F, 3.6, 6.2, 0, 1.2, h14.g + 3.2, h14.g + 3.5);
  // ---- Exército 10 (south front, s from the west) ----
  const latt = textTex(32, 32, (x) => { x.fillStyle = '#3a2a20'; x.fillRect(0, 0, 32, 32); x.strokeStyle = '#6a4a30'; x.lineWidth = 3; for (let i = -32; i < 64; i += 8) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i + 32, 32); x.stroke(); x.beginPath(); x.moveTo(i + 32, 0); x.lineTo(i, 32); x.stroke(); } });
  const h10 = house(cb, {
    a: [-51.9, -280.6], b: [-37.2, -284.6], ring: [[-51.9, -280.6], [-37.2, -284.6], [-39.7, -294.5], [-54.3, -290.4]],
    eave: 11.6, wall: W, plinth: { y: 0.3, c: '#d6d3cb' },
    openings: [
      ...[2.0, 4.4].map((s): Opening => ({ kind: 'win', s, w: 1.2, y0: 1.0, h: 1.2, col: '#efefea', frame: wf, shutter: 0.8 })),
      { kind: 'door', s: 8.6, w: 0.75, y0: 0.05, h: 2.3, col: '#3a2418', fill: 'panels', frame: { c: '#d8d6cf', w: 0.12 } },
      ...[2.0, 5.0, 8.0, 11.0, 13.8].flatMap((s) => [3.4, 6.4, 9.2].map((y0): Opening => ({ kind: 'win', s, w: 1.3, y0, h: 1.3, col: '#efefea', frame: wf, shutter: 0.6 }))),
    ],
  });
  for (const [s, w] of [[7.0, 1.0], [10.2, 1.0], [13.0, 2.4]] as const) cb.plane(latt, h10.F, s, 0.03, h10.g + 1.6, w, 1.2);
  cb.box(paintMat('#f2f2ee', 0.9, 0), h10.F, 6.0, 11.4, 0, 0.9, h10.g + 3.0, h10.g + 4.8);
  // ---- w376222535 (west front, s from the north) ----
  house(cb, {
    a: [-277.0, -120.2], b: [-273.9, -107.6], ring: [[-277.0, -120.2], [-273.9, -107.6], [-261.3, -110.8], [-260.0, -111.1], [-263.2, -123.5]],
    eave: 8.6, wall: W, plinth: { y: 0.3, c: '#d6d3cb' },
    openings: [
      ...[2.4, 4.8, 7.3].map((s): Opening => ({ kind: 'win', s, w: 1.2, y0: 1.0, h: 1.2, col: '#efefea', frame: { c: '#d8d6cf', w: 0.12 }, shutter: 0.8 })),
      { kind: 'door2', s: 9.6, w: 1.3, y0: 0.05, h: 2.5, col: grn, fill: 'iron', frame: { c: '#d8d6cf', w: 0.14, stone: true } },
      { kind: 'door2', s: 11.9, w: 2.3, y0: 0.05, h: 2.4, col: '#f2f2ee', fill: 'panels', frame: { c: '#d8d6cf', w: 0.12 } },
      ...[2.4, 4.8, 7.3, 9.6, 11.9].flatMap((s) => [3.8, 6.2].map((y0): Opening => ({ kind: 'win', s, w: 1.2, y0, h: 1.2, col: '#efefea', frame: wf, shutter: 0.6 }))),
    ],
  });
  // ---- w376222539 (north front, s from the east): derelict behind mesh ----
  const h539 = house(cb, {
    a: [-252.6, -145.8], b: [-259.6, -144.0], ring: [[-252.6, -145.8], [-259.6, -144.0], [-257.2, -134.3], [-250.1, -136.0]],
    eave: 4.0, wall: mats.weathered('#d8c8a0'), wallUV: 2.5, plinth: { y: 0.3, c: '#b8a880' },
    openings: [
      { kind: 'door', s: 0.8, w: 0.75, y0: 0.05, h: 2.2, col: '#3a8a5a', fill: 'panels', frame: wf },
      { kind: 'door2', s: 4.0, w: 2.4, y0: 0.05, h: 2.4, col: '#5a8ab8', fill: 'panels', frame: { c: '#c9c4b8', w: 0.1 } },
    ],
  });
  const mesh = new THREE.MeshStandardMaterial({ color: '#3a8a6a', transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false, roughness: 0.8 });
  cb.box(mesh, h539.F, 2.0, h539.L, 1.2, 1.24, h539.g, h539.g + 2.0);
  cb.solid(h539.F, 2.0, h539.L, 1.15, 1.3, h539.g, h539.g + 2.0);
  // ---- António Passos 29 (east front, s from the south) ----
  const h29 = house(cb, {
    a: [-87.2, 277.8], b: [-89.3, 270.2], ring: [[-87.2, 277.8], [-89.3, 270.2], [-100.7, 273.1], [-98.7, 280.7]],
    eave: 3.6, parapet: 4.1, wall: mats.weathered('#b8c4a8'), wallUV: 2.5, plinth: { y: 0.4, c: '#8a9a82' }, cornice: '#d8dccc',
    bands: [{ y0: 0, y1: 4.1, c: '#e8dcc0', s0: 0, s1: 1.2 }],
    openings: [
      { kind: 'door', s: 0.6, w: 0.7, y0: 0.05, h: 2.4, col: '#f3f3ef', fill: 'iron', frame: { c: '#d8d0bc', w: 0.12, stone: true } },
      { kind: 'win', s: 3.4, w: 1.1, y0: 1.0, h: 1.2, col: '#efefea', cols: 2, rows: 2, frame: { c: '#e8ecdc', w: 0.12 } },
      { kind: 'win', s: 5.6, w: 1.1, y0: 1.0, h: 1.2, col: '#c8a878', fill: 'panels', frame: { c: '#e8ecdc', w: 0.12 } },
    ],
  });
  for (let s = 1.8; s < h29.L - 0.4; s += 0.6) cb.box(paintMat('#5c6164', 0.9, 0), h29.F, s, s + 0.2, -0.2, -0.19, h29.g + 3.7, h29.g + 3.9);
  // ---- Dom Pedro V 16-A (west front, s from the north) ----
  const h16a = house(cb, {
    a: [-42.8, 288.1], b: [-41.8, 291.6], ring: [[-42.8, 288.1], [-41.8, 291.6], [-37.8, 290.6], [-38.7, 287.1]],
    eave: 9.8, wall: W, plinth: { y: 0.4, c: '#c9c4b8' },
    openings: [
      { kind: 'door', s: 1.0, w: 0.75, y0: 0.05, h: 2.3, col: '#f3f3ef', fill: 'panels', frame: wf },
      { kind: 'win', s: 2.6, w: 0.9, y0: 1.0, h: 1.2, col: '#efefea', frame: wf, shutter: 0.9 },
      ...[3.6, 6.6].map((y0): Opening => ({ kind: 'win', s: 1.8, w: 1.4, y0, h: 1.3, col: '#efefea', frame: wf, shutter: 0.6 })),
    ],
  });
  for (const y of [3.2, 6.2]) cb.box(paintMat('#efe2c0', 0.9, 0), h16a.F, 0.2, 3.4, 0, 1.0, h16a.g + y, h16a.g + y + 2.0);
  // ---- 5 de Outubro w1537677041 (east front, s from the south) ----
  const blackT = mats.tiles('#1d1e22', 0.5);
  const h041 = house(cb, {
    a: [-250.4, 144.2], b: [-253.4, 133.1], ring: [[-250.4, 144.2], [-253.4, 133.1], [-264.4, 135.7], [-261.7, 147.1]],
    eave: 15.5, wall: W, base: { y: 2.9, m: blackT, uv: 0.5 }, plinth: { y: 0.1, c: '#1d1e22' },
    openings: [
      ...[1.2, 3.0, 4.5, 7.4, 9.0].map((s): Opening => ({ kind: 'win', s, w: 1.0, y0: 0.9, h: 1.1, col: '#efefea', frame: wf, shutter: 0.8 })),
      ...[1.6, 4.0, 7.0, 9.6].flatMap((s) => [3.6, 6.4, 9.2, 12.0].map((y0): Opening => ({ kind: 'french', s, w: 1.0, y0, h: 2.1, col: '#efefea', frame: wf, shutter: 0.5 }))),
    ],
    balconies: [3.5, 6.3, 9.1, 11.9].flatMap((y) => [{ s0: 0.6, s1: 4.8, y, d: 0.8, rail: '#1d1e20', edge: '#ecebe6' }, { s0: 6.3, s1: 10.4, y, d: 0.8, rail: '#1d1e20', edge: '#ecebe6' }]),
  });
  cb.b.setUV(blackT, 0.5);
  void h041;
  // ---- 5 de Outubro w1537677040 (east front, s from the south) ----
  const greyT = mats.tiles('#4a4c50', 0.5);
  const h040 = house(cb, {
    a: [-253.4, 133.1], b: [-257.1, 116.9], ring: [[-253.4, 133.1], [-257.1, 116.9], [-275.4, 121.2], [-272.9, 133.1], [-265.6, 130.7], [-264.4, 135.7]],
    eave: 16.0, wall: W, base: { y: 3.0, m: greyT, uv: 0.5 }, plinth: { y: 0.1, c: '#3a3c3e' },
    openings: [
      ...[2.0, 4.6, 7.2].map((s): Opening => ({ kind: 'win', s, w: 1.3, y0: 0.9, h: 1.3, col: '#efefea', frame: wf, shutter: 0.8 })),
      { kind: 'door', s: 10.0, w: 1.0, y0: 0.05, h: 2.6, col: '#2c2e30', fill: 'glass', cols: 1, rows: 1, frame: { c: '#1d1e20', w: 0.06 } },
      ...[12.6, 15.0].map((s): Opening => ({ kind: 'win', s, w: 2.0, y0: 0.4, h: 2.2, col: '#8e9ca6', cols: 2, rows: 1, frame: { c: '#2c2e30', w: 0.06 } })),
      ...[2.0, 5.0, 8.0, 11.0, 14.0].flatMap((s) => [3.8, 6.6, 9.4, 12.2].map((y0): Opening => ({ kind: 'french', s, w: 1.1, y0, h: 2.1, col: '#efefea', frame: wf, shutter: 0.5 }))),
    ],
    balconies: [3.7, 6.5, 9.3, 12.1].flatMap((y) => [{ s0: 1.0, s1: 3.0, y, d: 0.7, rail: '#1d1e20', edge: '#ecebe6' }, { s0: 13.0, s1: 15.0, y, d: 0.7, rail: '#1d1e20', edge: '#ecebe6' }]),
  });
  cb.b.setUV(greyT, 0.5);
  const awn = textTex(128, 32, (x) => { x.fillStyle = '#f4f4f2'; x.fillRect(0, 0, 128, 32); x.fillStyle = '#c81a1a'; x.beginPath(); x.moveTo(40, 32); x.lineTo(128, 0); x.lineTo(128, 32); x.fill(); });
  cb.plane(awn, h040.F, 13.8, 0.6, h040.g + 2.85, 4.4, 0.6);
  cb.box(paintMat('#c81a1a', 0.7, 0), h040.F, 11.6, 16.0, 0.0, 0.6, h040.g + 2.6, h040.g + 2.7);
  cb.plane(textTex(48, 48, (x) => { x.fillStyle = '#f4f4f2'; x.fillRect(0, 0, 48, 48); x.fillStyle = '#c81a1a'; x.beginPath(); x.moveTo(24, 6); x.lineTo(42, 22); x.lineTo(6, 22); x.fill(); x.fillStyle = '#1f3a8a'; x.font = 'bold 14px sans-serif'; x.fillText('ERA', 10, 40); }), h040.F, 12.2, 0.65, h040.g + 3.0, 0.5, 0.5);
  // ---- w376222519 (south front, s from the west) ----
  const yl = '#e8b840';
  house(cb, {
    a: [-250.3, -154.5], b: [-240.1, -157.3], ring: [[-250.3, -154.5], [-240.1, -157.3], [-242.3, -164.6], [-247.1, -163.2], [-246.2, -159.9], [-251.3, -158.5]],
    eave: 10.4, wall: W, plinth: { y: 0.6, c: '#7d858a', stone: true },
    bands: [{ y0: 0.6, y1: 10.4, c: yl, s0: 1.2, s1: 3.6 }, { y0: 0.6, y1: 10.4, c: yl, s0: 6.6, s1: 9.0 }],
    openings: [
      ...[2.4, 5.1, 7.8].map((s): Opening => ({ kind: 'win', s, w: 1.3, y0: 1.0, h: 1.2, col: '#efefea', frame: wf, shutter: 0.9 })),
      { kind: 'door', s: 9.8, w: 0.75, y0: 0.05, h: 2.3, col: '#f3f3ef', fill: 'glass', cols: 1, rows: 3, frame: wf },
      ...[2.4, 5.1, 7.8].flatMap((s) => [3.8, 6.8].map((y0): Opening => ({ kind: 'french', s, w: 1.1, y0, h: 2.1, col: '#efefea', frame: wf, shutter: 0.5 }))),
    ],
    balconies: [{ s0: 0.6, s1: 6.0, y: 3.6, d: 0.9, rail: '#1d1e20', edge: '#ecebe6' }],
  });
  // ---- Ramirez 66-A (south front) ----
  const h66 = house(cb, {
    a: [-293.5, -14.8], b: [-290.8, -15.5], ring: [[-293.5, -14.8], [-290.8, -15.5], [-291.7, -18.9], [-294.4, -18.2]],
    eave: 12.0, wall: W, plinth: { y: 0.1, c: '#3a3c3e' },
    openings: [
      { kind: 'door', s: 1.4, w: 1.6, y0: 0.05, h: 2.5, col: '#c9d8e0', fill: 'glass', cols: 2, rows: 1, frame: { c: '#2c2e30', w: 0.06 } },
      ...[3.8, 6.6, 9.4].map((y0): Opening => ({ kind: 'win', s: 1.4, w: 1.4, y0, h: 1.3, col: '#efefea', frame: wf, shutter: 0.6 })),
    ],
  });
  cb.box(paintMat('#f4f2ee', 0.8, 0), h66.F, 0, h66.L, 0, 1.2, h66.g + 2.7, h66.g + 2.85);
  cb.plane(textTex(96, 24, (x) => { x.fillStyle = '#f4f2ee'; x.fillRect(0, 0, 96, 24); x.fillStyle = '#c81a1a'; x.font = 'bold 15px sans-serif'; x.fillText('CASA LI', 14, 18); }), h66.F, 1.4, 1.22, h66.g + 2.55, 2.0, 0.4);
  cb.box(paintMat('#d8888a', 0.8, 0), h66.F, 0, h66.L, 0, 1.0, h66.g + 3.2, h66.g + 4.2);
  // ---- 25 de Abril 55 (north front, s from the east; its west front with Jacinto 64 is in b_isabel_exercito_8) ----
  const h55 = house(cb, {
    a: [-102.9, 264.5], b: [-116.1, 267.9], ring: [[-102.9, 264.5], [-116.1, 267.9], [-115.5, 270.4], [-112.4, 269.6], [-111.6, 272.7], [-114.7, 273.5], [-114.0, 276.3], [-100.7, 273.1]], mass: false,
    eave: 6.6, wall: W, plinth: { y: 0.4, c: '#8a8e92' },
    openings: [
      { kind: 'win', s: 2.0, w: 1.1, y0: 1.0, h: 1.2, col: '#efefea', frame: wf, shutter: 0.8 },
      { kind: 'door', s: 4.6, w: 0.8, y0: 0.05, h: 2.3, col: '#f3f3ef', fill: 'panels', frame: wf },
      { kind: 'win', s: 7.3, w: 1.1, y0: 1.0, h: 1.1, col: '#efefea', frame: { c: '#e2dccc', w: 0.32, stone: true }, shutter: 0.95 },
      { kind: 'win', s: 10.6, w: 1.1, y0: 1.0, h: 1.2, col: '#efefea', frame: wf, shutter: 0.8 },
      ...[2.0, 4.6, 7.3, 10.6].map((s): Opening => ({ kind: 'win', s, w: 1.0, y0: 4.0, h: 1.1, col: '#efefea', frame: { c: '#e2dccc', w: 0.2 }, shutter: 0.6 })),
    ],
  });
  cb.mass(paintMat('#f6f6f2', 0.9, 0), insetRing([[-102.9, 264.5], [-116.1, 267.9], [-114.0, 276.3], [-100.7, 273.1]], 0.3), h55.g - 0.5, h55.g + 6.6);
}

const mod: RefModule = {
  name: 'guimaraes-42-5outubro-era',
  ids: [281803691, 289703550, 291739052, 376092902, 376222535, 376222539, 377307039, 292040869, 1537677041, 1537677040, 376222519, 376995200, 377307023],
  build,
};
export default mod;
