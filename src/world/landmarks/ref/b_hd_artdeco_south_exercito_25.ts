// The Art Deco block on Rua General Humberto Delgado w1537677046, Rua do Exército 25 / 28 and prédio w376222512, the
// tall República prédio w376092909 and República 243, Rua Conselheiro Frederico Ramirez w376995224, the Arriaga prédios
// w376995239 / w376995292 / w376995290 / w376995288, Rua João de Deus 70 and Rua Dr. António Passos 13, from Diogo's
// photos (Street View 2026-05), on the align.json fronts. Openings in the order the photos show them.
//  - w1537677046, south front (s from the west): peach over a cream base with terracotta pilasters at the ends: roller
//    windows, the arched entrance; black-railed balconies above.
//  - Exército 25 (376222508), north front (s from the east): white; teal tiles below with a glass-block window and the
//    door "25"; teal-railed balconies above.
//  - Exército 28 (376217318), south front (s from the west): grey marble below: windows, the glazed door "18", grilled
//    low windows; roller windows under green panels above.
//  - w376222512, west front (s from the north): red-and-white diamond azulejos: a white door, a roller window, grey doors
//    (one in a green-tiled bay).
//  - w376092909, east front (s from the south): white over a dark grey dado, a tall block: windows above a blank ground
//    floor.
//  - República 243 (376092899): one more yellow arcade bay.
//  - w376995224, south front (s from the west): white: roller windows over brown panels, a pierced breeze-block column,
//    the brown door.
//  - w376995239, east front (s from the south): white under a moulded panel: a brown louvred window, the brown door "37".
//  - w376995292, west front (s from the north): cream, peeling: a roller window, the brown door with a grilled light.
//  - w376995290, west front (s from the north): white, peeling: the grey roller garage, a roller window; an overhanging
//    slab.
//  - w376995288, west front (s from the north): white with beige tiles: the white sectional garage under small windows,
//    the green arched door "22" in dark marble.
//  - João de Deus 70 (377303026), west front (s from the north): white over grey: a brown louvred window, the brown door
//    "70", a small arched window.
//  - António Passos 13 (377307033), east front (s from the south): white over grey with a grey band: green louvred
//    windows, the green door; french windows on curved iron balconies.
import * as THREE from 'three';
import { paintMat, textTex } from './kit';
import type { CB } from './kit';
import type { RefModule } from './index';
import { house, insetRing, mats, type Opening } from './facade';

const rep = (t: THREE.Texture) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };

function build(cb: CB) {
  const W = mats.plaster('#f6f6f2'), wf = { c: '#ecebe6', w: 0.08 };
  // ---- the Art Deco block (south front, s from the west) ----
  const pf = { c: '#f2ead8', w: 0.14 };
  const o46: Opening[] = [{ kind: 'door', s: 9.4, w: 1.2, y0: 0.05, h: 2.8, col: '#e8eaea', fill: 'glass', cols: 2, rows: 3, frame: pf, arch: 0.6 }];
  for (let s = 1.6; s < 18.5; s += 3.0) {
    if (Math.abs(s - 9.4) > 1.4) o46.push({ kind: 'win', s, w: 1.3, y0: 1.2, h: 1.3, col: '#efefea', frame: pf, shutter: 0.9 });
    for (const y0 of [3.9, 6.7, 9.5, 12.3]) o46.push({ kind: 'french', s, w: 1.1, y0, h: 2.0, col: '#efefea', frame: wf, shutter: 0.5 });
  }
  const h46 = house(cb, {
    a: [-261.0, 226.2], b: [-242.6, 221.1], ring: [[-261.0, 226.2], [-242.6, 221.1], [-245.9, 209.6], [-264.3, 214.7]],
    eave: 15.4, parapet: 15.9, wall: mats.plaster('#f2dc98'), plinth: { y: 1.0, c: '#ece2cc', stone: true }, cornice: '#f2ead8', openings: o46,
    balconies: [3.7, 6.5, 9.3, 12.1].flatMap((y) => [4.6, 14.2].map((s) => ({ s0: s - 0.9, s1: s + 0.9, y, d: 0.7, rail: '#1d1e20', edge: '#ecebe6' }))),
  });
  for (const s of [0.3, h46.L - 0.3]) cb.box(paintMat('#c8603a', 0.8, 0), h46.F, s - 0.25, s + 0.25, 0, 0.08, h46.g + 1.0, h46.g + 15.4);
  cb.box(paintMat('#f2dc98', 0.9, 0), h46.F, 7.4, 11.4, 0, 0.12, h46.g + 15.9, h46.g + 16.8);
  // ---- Exército 25 (north front, s from the east) ----
  const teal = mats.tiles('#3a8a88', 0.25);
  const h25 = house(cb, {
    a: [-255.6, -213.0], b: [-268.6, -209.4], ring: [[-255.6, -213.0], [-268.6, -209.4], [-266.9, -203.0], [-264.4, -203.6], [-253.8, -206.4]],
    eave: 12.6, wall: W, plinth: { y: 0.2, c: '#2a6a68' },
    openings: [
      ...[1.6, 4.4].map((s): Opening => ({ kind: 'win', s, w: 1.2, y0: 1.0, h: 1.2, col: '#efefea', frame: wf, shutter: 0.8 })),
      { kind: 'door', s: 8.4, w: 0.9, y0: 0.05, h: 2.4, col: '#c9ccce', fill: 'glass', cols: 1, rows: 3, frame: wf },
      ...[1.6, 4.6, 7.6, 10.6].flatMap((s) => [3.8, 6.6, 9.4].map((y0): Opening => ({ kind: 'french', s, w: 1.1, y0, h: 2.0, col: '#efefea', frame: wf, shutter: 0.5 }))),
    ],
    balconies: [3.6, 6.4, 9.2].map((y) => ({ s0: 6.4, s1: 12.8, y, d: 1.1, rail: '#2a6a68', edge: '#ecebe6' })),
  });
  cb.b.setUV(teal, 0.25);
  cb.box(teal, h25.F, 6.0, h25.L, -0.01, 0.03, h25.g + 0.2, h25.g + 3.0);
  const gb = new THREE.MeshStandardMaterial({ roughness: 0.15, metalness: 0.2, map: rep(textTex(32, 32, (x) => { x.fillStyle = '#c9d8e0'; x.fillRect(0, 0, 32, 32); x.strokeStyle = '#eef2f4'; x.lineWidth = 2; x.strokeRect(1, 1, 14, 14); x.strokeRect(17, 1, 14, 14); x.strokeRect(1, 17, 14, 14); x.strokeRect(17, 17, 14, 14); })) });
  cb.b.setUV(gb, 0.4);
  cb.box(gb, h25.F, 9.6, 11.2, -0.02, 0.04, h25.g + 0.8, h25.g + 2.4);
  cb.plane(textTex(32, 24, (x) => { x.clearRect(0, 0, 32, 24); x.fillStyle = '#1d1e20'; x.font = 'bold 18px sans-serif'; x.fillText('25', 4, 19); }), h25.F, 7.6, 0.05, h25.g + 2.0, 0.35, 0.26, { transparent: true });
  // ---- Exército 28 (south front, s from the west) ----
  const marble = mats.tiles('#8a8e92', 0.8);
  const o318: Opening[] = [
    { kind: 'door', s: 11.4, w: 1.0, y0: 0.05, h: 2.6, col: '#d8dcde', fill: 'glass', cols: 1, rows: 3, frame: wf },
    ...[14.0, 17.0].map((s): Opening => ({ kind: 'win', s, w: 1.0, y0: 0.2, h: 0.6, col: '#3a3c3e', fill: 'iron', frame: wf })),
    ...[2.0, 5.0, 8.0, 19.8].map((s): Opening => ({ kind: 'win', s, w: 1.3, y0: 1.0, h: 1.2, col: '#efefea', frame: wf, shutter: 0.8 })),
  ];
  for (let s = 2.0; s < 22; s += 2.9) for (const y0 of [3.8, 6.6, 9.4]) o318.push({ kind: 'win', s, w: 1.3, y0, h: 1.3, col: '#efefea', frame: wf, shutter: 0.8 });
  const h318 = house(cb, {
    a: [-248.6, -225.6], b: [-226.7, -231.5], ring: [[-248.6, -225.6], [-226.7, -231.5], [-229.4, -241.1], [-237.8, -238.8], [-251.0, -235.0]],
    eave: 13.0, wall: mats.plaster('#f2ead4'), base: { y: 2.8, m: marble, uv: 0.8 }, plinth: { y: 0.05, c: '#5c6164' }, openings: o318,
  });
  cb.b.setUV(marble, 0.8);
  for (let s = 2.0; s < 22; s += 2.9) for (const y of [5.3, 8.1, 10.9]) cb.box(paintMat('#2f6a4a', 0.6, 0), h318.F, s - 0.8, s + 0.8, 0, 0.35, h318.g + y - 0.05, h318.g + y + 0.3);
  // ---- w376222512 (west front, s from the north) ----
  const az = new THREE.MeshStandardMaterial({ roughness: 0.3, map: rep(textTex(32, 32, (x) => { x.fillStyle = '#f4ece0'; x.fillRect(0, 0, 32, 32); x.strokeStyle = '#d0582a'; x.lineWidth = 3; x.beginPath(); x.moveTo(16, 2); x.lineTo(30, 16); x.lineTo(16, 30); x.lineTo(2, 16); x.closePath(); x.stroke(); x.fillStyle = '#e8a030'; x.fillRect(14, 14, 4, 4); })) });
  cb.b.setUV(az, 0.3);
  const h512 = house(cb, {
    a: [-291.5, -178.1], b: [-289.2, -169.7], ring: [[-291.5, -178.1], [-289.2, -169.7], [-278.5, -172.6], [-280.8, -181.0]],
    eave: 3.6, parapet: 3.8, wall: az, wallUV: 0.3, plinth: { y: 0.4, c: '#d8d4ca', stone: true }, cornice: '#f2f2ee',
    openings: [
      { kind: 'door', s: 1.2, w: 0.75, y0: 0.05, h: 2.3, col: '#f3f3ef', fill: 'glass', cols: 1, rows: 3, frame: wf },
      { kind: 'win', s: 3.6, w: 1.1, y0: 1.0, h: 1.2, col: '#efefea', frame: wf, shutter: 0.9 },
      ...[6.0, 7.6].map((s): Opening => ({ kind: 'door', s, w: 0.75, y0: 0.05, h: 2.3, col: '#c9ccce', fill: 'panels', frame: wf })),
    ],
  });
  cb.box(mats.tiles('#3a8a5a', 0.2), h512.F, 6.9, h512.L, -0.01, 0.02, h512.g + 2.4, h512.g + 3.6);
  // ---- w376092909 (east front, s from the south) ----
  const o909: Opening[] = [];
  for (let s = 1.6; s < 15; s += 2.6) for (let y0 = 3.8; y0 < 21; y0 += 2.8) o909.push({ kind: 'win', s, w: 1.3, y0, h: 1.3, col: '#efefea', frame: wf, shutter: 0.6 });
  house(cb, {
    a: [-21.6, -329.1], b: [-25.6, -343.8], ring: [[-21.6, -329.1], [-25.6, -343.8], [-41.7, -339.5], [-38.2, -326.7], [-37.7, -325.0]],
    eave: 22.4, wall: W, plinth: { y: 1.0, c: '#5c6164' }, openings: o909,
  });
  // ---- República 243 (east front) ----
  house(cb, {
    a: [9.1, -333.9], b: [8.4, -336.4], ring: [[9.1, -333.9], [8.4, -336.4], [4.6, -335.4], [5.3, -332.9]],
    eave: 12.6, wall: mats.plaster('#f0c070'), base: { y: 3.2, m: mats.plaster('#e2dccc') }, plinth: { y: 0.1, c: '#3a5a42' },
    openings: [
      { kind: 'win', s: 1.3, w: 2.0, y0: 0.2, h: 2.5, col: '#8e9ca6', cols: 2, rows: 1, frame: { c: '#2f5a3e', w: 0.06 } },
      ...[4.0, 7.0, 9.8].map((y0): Opening => ({ kind: 'win', s: 1.3, w: 1.1, y0, h: 1.3, col: '#efefea', fill: 'iron', frame: { c: '#f2f2ee', w: 0.1 } })),
    ],
  });
  // ---- w376995224 (south front, s from the west) ----
  const pierce = new THREE.MeshStandardMaterial({ roughness: 0.7, transparent: true, alphaTest: 0.5, map: rep(textTex(16, 16, (x) => { x.clearRect(0, 0, 16, 16); x.fillStyle = '#f2f2ee'; x.fillRect(0, 0, 16, 16); x.clearRect(3, 3, 4, 4); x.clearRect(9, 9, 4, 4); x.clearRect(9, 3, 4, 4); x.clearRect(3, 9, 4, 4); })) });
  cb.b.setUV(pierce, 0.25);
  const h224 = house(cb, {
    a: [-340.5, -3.1], b: [-326.0, -7.0], ring: [[-340.5, -3.1], [-326.0, -7.0], [-328.8, -17.2], [-330.2, -16.8], [-343.1, -13.3]],
    eave: 9.6, wall: W, plinth: { y: 0.4, c: '#c9c4b8' },
    openings: [
      ...[1.6, 3.4, 10.0, 12.4].map((s): Opening => ({ kind: 'win', s, w: 1.2, y0: 1.4, h: 1.1, col: '#efefea', frame: wf, shutter: 0.9 })),
      { kind: 'door2', s: 7.2, w: 1.2, y0: 0.05, h: 2.5, col: '#7a4a2a', fill: 'glass', cols: 2, rows: 3, frame: wf },
      ...[1.6, 3.4, 8.6, 10.6, 12.6].flatMap((s) => [3.8, 6.6].map((y0): Opening => ({ kind: 'win', s, w: 1.2, y0, h: 1.3, col: '#efefea', frame: wf, shutter: 0.6 }))),
    ],
  });
  for (const s of [1.6, 3.4, 10.0, 12.4]) cb.box(paintMat('#8a5a3a', 0.7, 0), h224.F, s - 0.6, s + 0.6, -0.01, 0.02, h224.g + 0.4, h224.g + 1.3);
  cb.box(pierce, h224.F, 5.2, 6.2, -0.01, 0.06, h224.g + 2.6, h224.g + 9.6);
  // ---- w376995239 (east front, s from the south) ----
  const h239 = house(cb, {
    a: [-324.2, -52.0], b: [-325.4, -56.8], ring: [[-324.2, -52.0], [-325.4, -56.8], [-332.7, -54.9], [-331.4, -50.1], [-330.8, -50.3]],
    eave: 3.6, parapet: 4.3, wall: W, plinth: { y: 0.4, c: '#d8d4ca' }, cornice: '#ecebe6',
    openings: [
      { kind: 'win', s: 1.4, w: 1.0, y0: 1.0, h: 1.2, col: '#5a3a22', fill: 'louvres', frame: wf },
      { kind: 'door', s: 3.6, w: 0.85, y0: 0.05, h: 2.4, col: '#4a2e20', fill: 'iron', frame: wf },
    ],
  });
  cb.box(paintMat('#ecebe6', 0.8, 0), h239.F, 0.4, 4.5, 0, 0.05, h239.g + 3.75, h239.g + 4.15);
  // ---- w376995292 (west front, s from the north) ----
  house(cb, {
    a: [-326.9, -96.3], b: [-325.7, -91.4], ring: [[-326.9, -96.3], [-325.7, -91.4], [-313.2, -94.6], [-314.5, -99.6]],
    eave: 3.6, wall: mats.weathered('#ece2cc'), wallUV: 2.5, plinth: { y: 0.4, c: '#c9bea6' },
    openings: [
      { kind: 'win', s: 1.6, w: 1.2, y0: 1.0, h: 1.2, col: '#efefea', frame: wf, shutter: 0.95 },
      { kind: 'door', s: 3.8, w: 0.8, y0: 0.05, h: 2.4, col: '#5a3a22', fill: 'iron', frame: wf },
    ],
  });
  // ---- w376995290 (west front, s from the north) ----
  const h290 = house(cb, {
    a: [-328.8, -104.3], b: [-326.9, -96.3], ring: [[-328.8, -104.3], [-326.9, -96.3], [-314.5, -99.6], [-312.1, -100.2], [-314.1, -108.0]],
    eave: 9.6, wall: mats.weathered('#f0ece2'), wallUV: 2.5, plinth: { y: 0.4, c: '#c9bea6' },
    openings: [
      { kind: 'door2', s: 2.0, w: 2.2, y0: 0.05, h: 2.5, col: '#7d8386', fill: 'louvres', frame: wf },
      { kind: 'win', s: 5.8, w: 1.3, y0: 1.0, h: 1.2, col: '#efefea', frame: wf, shutter: 0.95 },
      ...[2.0, 5.8].flatMap((s) => [4.0, 6.8].map((y0): Opening => ({ kind: 'win', s, w: 1.2, y0, h: 1.3, col: '#efefea', frame: wf, shutter: 0.6 }))),
    ],
  });
  cb.box(paintMat('#f2f2ee', 0.9, 0), h290.F, 0, 3.6, 0, 0.9, h290.g + 3.0, h290.g + 3.3);
  // ---- w376995288 (west front, s from the north) ----
  const h288 = house(cb, {
    a: [-330.3, -110.0], b: [-328.8, -104.3], ring: [[-330.3, -110.0], [-328.8, -104.3], [-314.1, -108.0], [-304.4, -110.5], [-306.1, -116.5], [-322.5, -112.1]],
    eave: 9.6, wall: W, plinth: { y: 0.3, c: '#d8d4ca' },
    bands: [{ y0: 0.3, y1: 3.0, c: '#e2d6bc', s0: 3.4, s1: 6.0 }],
    openings: [
      { kind: 'door2', s: 1.8, w: 2.6, y0: 0.05, h: 2.2, col: '#f2f2ee', fill: 'panels', frame: wf },
      ...[1.2, 2.4].map((s): Opening => ({ kind: 'win', s, w: 0.6, y0: 2.4, h: 0.4, col: '#efefea', frame: wf })),
      { kind: 'door', s: 4.8, w: 0.95, y0: 0.05, h: 2.7, col: '#1f3a2a', fill: 'glass', cols: 2, rows: 3, frame: { c: '#3a3c3e', w: 0.3 }, arch: 0.45 },
      ...[1.8, 4.6].flatMap((s) => [4.0, 6.8].map((y0): Opening => ({ kind: 'win', s, w: 1.2, y0, h: 1.3, col: '#efefea', frame: wf, shutter: 0.6 }))),
    ],
  });
  cb.box(paintMat('#f2f2ee', 0.9, 0), h288.F, 3.0, h288.L, 0, 1.0, h288.g + 3.0, h288.g + 3.3);
  // ---- João de Deus 70 (west front, s from the north) ----
  house(cb, {
    a: [-142.0, 307.0], b: [-140.4, 312.4], ring: [[-142.0, 307.0], [-140.4, 312.4], [-128.9, 309.3], [-130.6, 303.7], [-131.3, 303.9]],
    eave: 6.6, wall: W, plinth: { y: 0.8, c: '#7d858a', stone: true },
    openings: [
      { kind: 'win', s: 1.0, w: 1.2, y0: 1.0, h: 1.2, col: '#5a3a22', fill: 'louvres', frame: wf },
      { kind: 'door', s: 3.0, w: 0.95, y0: 0.05, h: 2.5, col: '#5a3a22', fill: 'panels', frame: wf },
      { kind: 'win', s: 4.3, w: 0.4, y0: 1.2, h: 0.9, col: '#efefea', frame: wf, arch: 0.2 },
      ...[1.4, 3.8].map((s): Opening => ({ kind: 'win', s, w: 1.1, y0: 4.0, h: 1.2, col: '#efefea', frame: wf, shutter: 0.6 })),
    ],
  });
  // ---- António Passos 13 (east front, s from the south; south front, s from the west) ----
  const gr = '#2f6a4a';
  const r33: [number, number][] = [[-72.6, 327.9], [-74.4, 321.0], [-86.4, 323.9], [-84.6, 330.9]];
  const e33 = house(cb, {
    a: [-72.6, 327.9], b: [-74.4, 321.0], ring: r33, mass: false,
    eave: 8.6, wall: W, plinth: { y: 1.0, c: '#7d858a', stone: true },
    bands: [{ y0: 3.0, y1: 3.2, c: '#7d858a', p: 0.03 }],
    openings: [
      { kind: 'win', s: 1.4, w: 1.0, y0: 1.2, h: 1.2, col: gr, fill: 'louvres', frame: wf },
      { kind: 'win', s: 3.0, w: 0.6, y0: 1.4, h: 0.8, col: gr, fill: 'louvres', frame: wf },
      { kind: 'win', s: 5.0, w: 1.1, y0: 1.2, h: 1.2, col: gr, fill: 'louvres', frame: wf },
      { kind: 'door', s: 6.5, w: 0.8, y0: 0.05, h: 2.5, col: gr, fill: 'panels', frame: wf, arch: 0.3 },
      ...[1.6, 5.2].map((s): Opening => ({ kind: 'french', s, w: 1.0, y0: 3.8, h: 2.1, col: gr, fill: 'louvres', frame: wf })),
    ],
    balconies: [1.6, 5.2].map((s) => ({ s0: s - 0.8, s1: s + 0.8, y: 3.7, d: 0.5, rail: '#1d1e20', edge: '#ecebe6' })),
  });
  house(cb, {
    a: [-84.6, 330.9], b: [-72.6, 327.9], ring: r33, mass: false,
    eave: 8.6, wall: W, plinth: { y: 1.0, c: '#7d858a', stone: true },
    bands: [{ y0: 3.0, y1: 3.2, c: '#7d858a', p: 0.03 }],
    openings: [
      { kind: 'door', s: 2.0, w: 0.8, y0: 0.05, h: 2.5, col: gr, fill: 'panels', frame: wf, arch: 0.3 },
      { kind: 'win', s: 5.0, w: 1.0, y0: 1.2, h: 1.2, col: gr, fill: 'louvres', frame: wf },
      { kind: 'win', s: 7.0, w: 0.6, y0: 1.4, h: 0.8, col: gr, fill: 'louvres', frame: wf },
      { kind: 'win', s: 9.6, w: 1.2, y0: 1.2, h: 1.2, col: gr, fill: 'louvres', frame: wf },
      ...[2.0, 6.0, 10.6].map((s): Opening => ({ kind: 'french', s, w: 1.0, y0: 3.8, h: 2.1, col: gr, fill: 'louvres', frame: wf })),
    ],
    balconies: [2.0, 10.6].map((s) => ({ s0: s - 0.9, s1: s + 0.9, y: 3.7, d: 0.6, rail: '#1d1e20', edge: '#ecebe6' })),
  });
  cb.mass(paintMat('#f6f6f2', 0.9, 0), insetRing(r33, 0.3), e33.g - 0.5, e33.g + 8.6);
}

const mod: RefModule = {
  name: 'hd-artdeco-south-exercito-25',
  ids: [1537677046, 376222508, 376217318, 376222512, 376092909, 376092899, 376995224, 376995239, 376995292, 376995290, 376995288, 377303026, 377307033],
  build,
};
export default mod;
