// Rua do Exército 13, Rua Jornal do Algarve 19, Rua da Princesa 12, Rua Dom Pedro V 11, Rua Dr. José Guimarães 31,
// Rua Almirante Cândido dos Reis 147, Rua Conselheiro Frederico Ramirez 64-A and prédios on Arriaga, Ramirez, Infante,
// 25 de Abril and Jacinto José de Andrade, from Diogo's photos (Street View 2026-05), on the align.json fronts.
// Openings in the order the photos show them.
//  - w376222532, south front (s from the west): white with yellow frames and dado: louvred windows, the white door
//    "54"; balconies on yellow-edged slabs upstairs.
//  - w376995196, east front (s from the south): a narrow grey door, then blue-and-white diamond azulejos: a roller
//    window, the blue door, a window.
//  - Ramirez 64-A (376995198), south front (s from the west): a shop front printed with kitchenware in dark granite,
//    the glass door; a balcony with a dark glass front above.
//  - w377497688, south front (s from the west): pale grey after a glass-block column: stone-framed windows, the door; a
//    white balustraded balcony upstairs.
//  - w377497687, south front (s from the west): yellow over a red-brown plinth and band, brown frames: windows, the
//    brown door; windows upstairs.
//  - Exército 13 (281803697), north front (s from the east): white, three storeys: louvred windows, the grille gate of
//    the entrance, a café window in yellow lattice under a tiled canopy; balconies and roller windows above.
//  - Princesa 12 (285879831), west front (s from the north): a blank weathered wall with a vent and graffiti.
//  - Jornal 19 (287860107), east front (s from the south): the Jornal 21 arcade again: the round opening and an arch;
//    blue-railed balconies above.
//  - Dom Pedro V 11 (289703552), east front (s from the south): white single storey: a louvred window, the brown door
//    with a grille light.
//  - José Guimarães 31 (376080709), east front (s from the south): salmon ground floor, grey-green above: the vet's
//    poster window, a brown door, a grilled window; roller windows upstairs.
//  - w376222525, east front (s from the south): white, three storeys, marble pilasters: a roller window, the brown
//    double door under a "Vende" board, the brown door; a brown-railed balcony.
//  - Cândido 147 (281803693), east front (s from the south): white, cream stone frames: big roller windows, a door; a
//    brown-railed balcony upstairs.
import * as THREE from 'three';
import { paintMat, textTex } from './kit';
import type { CB } from './kit';
import type { RefModule } from './index';
import { house, mats, type Opening } from './facade';

const rep = (t: THREE.Texture) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };

function build(cb: CB) {
  const W = mats.plaster('#f6f6f2'), wf = { c: '#ecebe6', w: 0.08 }, brown = '#5a3a22', sf = { c: '#e2d8c4', w: 0.2, stone: true };
  // ---- w376222532 (south front, s from the west) ----
  const yl = '#e8b830';
  house(cb, {
    a: [-260.0, -90.8], b: [-251.8, -92.9], ring: [[-260.0, -90.8], [-251.8, -92.9], [-254.5, -102.7], [-262.7, -100.6]],
    eave: 7.0, wall: W, plinth: { y: 0.6, c: yl },
    openings: [
      ...[1.6, 3.6, 5.4].map((s): Opening => ({ kind: 'win', s, w: 1.1, y0: 1.0, h: 1.2, col: '#f2f2ee', fill: 'louvres', frame: { c: yl, w: 0.2 } })),
      { kind: 'door', s: 7.3, w: 0.8, y0: 0.05, h: 2.4, col: '#f3f3ef', fill: 'glass', cols: 1, rows: 1, frame: { c: yl, w: 0.24 } },
      ...[2.0, 5.6].map((s): Opening => ({ kind: 'french', s, w: 1.0, y0: 3.6, h: 2.1, col: '#efefea', frame: wf, shutter: 0.5 })),
    ],
    balconies: [2.0, 5.6].map((s) => ({ s0: s - 1.2, s1: s + 1.2, y: 3.4, d: 0.9, rail: '#1d1e20', edge: yl })),
  });
  // ---- w376995196 (east front, s from the south) ----
  const azul = new THREE.MeshStandardMaterial({ roughness: 0.3, map: rep(textTex(32, 32, (x) => { x.fillStyle = '#f0f2f4'; x.fillRect(0, 0, 32, 32); x.strokeStyle = '#3a5a9a'; x.lineWidth = 2; x.beginPath(); x.moveTo(16, 2); x.lineTo(30, 16); x.lineTo(16, 30); x.lineTo(2, 16); x.closePath(); x.stroke(); x.fillStyle = '#3a5a9a'; x.fillRect(14, 14, 4, 4); })) });
  cb.b.setUV(azul, 0.3);
  const h196 = house(cb, {
    a: [-266.3, -41.6], b: [-267.4, -46.3], ring: [[-266.3, -41.6], [-267.4, -46.3], [-275.6, -44.2], [-275.0, -41.4], [-276.0, -41.2], [-275.6, -39.4], [-272.8, -40.1]],
    eave: 3.6, parapet: 4.0, wall: azul, wallUV: 0.3, plinth: { y: 0.4, c: '#5c6164', stone: true }, cornice: '#f2f2ee',
    openings: [
      { kind: 'door', s: 0.5, w: 0.7, y0: 0.05, h: 2.3, col: '#9a9ea0', fill: 'panels', frame: wf },
      { kind: 'win', s: 1.9, w: 0.8, y0: 1.0, h: 1.1, col: '#efefea', frame: wf, shutter: 0.9 },
      { kind: 'door', s: 3.2, w: 0.75, y0: 0.05, h: 2.3, col: '#1f3a8a', fill: 'panels', frame: wf },
      { kind: 'win', s: 4.3, w: 0.6, y0: 1.0, h: 1.1, col: '#efefea', frame: wf, shutter: 0.9 },
    ],
  });
  cb.box(paintMat('#f6f6f2', 0.9, 0), h196.F, 0, 1.0, -0.01, 0.03, h196.g + 0.4, h196.g + 3.6);
  // ---- Ramirez 64-A (south front, s from the west) ----
  const shopPrint = textTex(96, 64, (x) => { x.fillStyle = '#f0c840'; x.fillRect(0, 0, 96, 64); const cs = ['#e04a3a', '#3a8ad8', '#4ab86a', '#e88a2a', '#a85ac8']; for (let i = 0; i < 14; i++) { x.fillStyle = cs[i % 5]; x.beginPath(); x.arc(8 + (i * 13) % 88, 10 + Math.floor(i / 7) * 26 + (i % 3) * 6, 7, 0, 7); x.fill(); } });
  const h198 = house(cb, {
    a: [-276.0, -19.4], b: [-273.2, -20.2], ring: [[-276.0, -19.4], [-273.2, -20.2], [-274.1, -23.9], [-277.0, -23.2]],
    eave: 11.0, wall: W, plinth: { y: 0.1, c: '#3a3c3e' },
    openings: [
      { kind: 'door', s: 2.35, w: 0.75, y0: 0.05, h: 2.5, col: '#4ab86a', fill: 'glass', cols: 1, rows: 1, frame: { c: '#2c2e30', w: 0.12 } },
      ...[1.4].flatMap((s) => [3.8, 6.6, 9.2].map((y0): Opening => ({ kind: 'win', s, w: 1.4, y0, h: 1.3, col: '#efefea', frame: wf, shutter: 0.6 }))),
    ],
    balconies: [3.5, 6.3].map((y) => ({ s0: 0.1, s1: 2.8, y, d: 0.9, rail: '#2c2e30', edge: '#ecebe6', glass: true })),
  });
  cb.box(paintMat('#2c2e30', 0.4, 0.1), h198.F, 0.05, 1.95, -0.01, 0.04, h198.g + 0.2, h198.g + 2.8);
  cb.plane(shopPrint, h198.F, 1.0, 0.05, h198.g + 1.5, 1.7, 2.3);
  // ---- w377497688 (south front, s from the west) ----
  const gb = new THREE.MeshStandardMaterial({ roughness: 0.15, metalness: 0.2, map: rep(textTex(32, 32, (x) => { x.fillStyle = '#c9d8e0'; x.fillRect(0, 0, 32, 32); x.strokeStyle = '#eef2f4'; x.lineWidth = 2; x.strokeRect(1, 1, 14, 14); x.strokeRect(17, 1, 14, 14); x.strokeRect(1, 17, 14, 14); x.strokeRect(17, 17, 14, 14); })) });
  cb.b.setUV(gb, 0.4);
  const h688 = house(cb, {
    a: [-111.3, 258.8], b: [-101.3, 256.0], ring: [[-111.3, 258.8], [-101.3, 256.0], [-102.5, 251.5], [-109.0, 253.2], [-112.4, 254.2]],
    eave: 8.4, wall: mats.plaster('#e4e8ea'), plinth: { y: 0.4, c: '#9a9ea0' },
    openings: [
      ...[3.2, 6.6].map((s): Opening => ({ kind: 'win', s, w: 1.2, y0: 1.0, h: 1.2, col: '#efefea', cols: 2, rows: 1, frame: sf, shutter: 0.4 })),
      { kind: 'door', s: 8.8, w: 0.8, y0: 0.05, h: 2.3, col: '#f3f3ef', fill: 'panels', frame: wf },
      ...[3.2, 6.6].map((s): Opening => ({ kind: 'french', s, w: 1.1, y0: 3.6, h: 2.1, col: '#efefea', frame: wf, shutter: 0.5 })),
    ],
    balconies: [{ s0: 1.6, s1: 8.2, y: 3.4, d: 1.0, rail: '#f2f2ee', edge: '#f2f2ee', front: '#f2f2ee', solid: 0.95 }],
  });
  cb.box(gb, h688.F, 0.6, 1.3, -0.01, 0.03, h688.g + 0.5, h688.g + 8.0);
  // ---- w377497687 (south front, s from the west) ----
  const rb = '#7a3a2e', bf = { c: '#8a5a3a', w: 0.12 };
  house(cb, {
    a: [-118.9, 260.7], b: [-111.3, 258.8], ring: [[-118.9, 260.7], [-111.3, 258.8], [-112.4, 254.2], [-109.0, 253.2], [-110.6, 247.6], [-112.5, 248.1], [-121.7, 250.6]],
    eave: 6.6, wall: mats.plaster('#ecd468'), plinth: { y: 0.6, c: rb },
    bands: [{ y0: 3.0, y1: 3.2, c: rb, p: 0.03 }],
    openings: [
      ...[1.2, 3.4].map((s): Opening => ({ kind: 'win', s, w: 1.0, y0: 1.0, h: 1.1, col: '#5a3a2a', fill: 'louvres', frame: bf })),
      { kind: 'door', s: 6.0, w: 0.8, y0: 0.05, h: 2.3, col: '#3a2418', fill: 'panels', frame: bf },
      ...[1.0, 3.4, 5.8].map((s): Opening => ({ kind: 'win', s, w: 1.0, y0: 4.0, h: 1.2, col: '#efefea', cols: 2, rows: 2, frame: bf })),
    ],
  });
  // ---- Exército 13 (north front, s from the east) ----
  const o13: Opening[] = [
    ...[12.6, 14.0].map((s): Opening => ({ kind: 'win', s, w: 0.9, y0: 1.0, h: 1.0, col: '#f2f2ee', fill: 'louvres', frame: wf })),
    { kind: 'door2', s: 16.0, w: 1.6, y0: 0.05, h: 2.5, col: '#2c2a28', fill: 'iron', frame: wf },
    { kind: 'win', s: 20.6, w: 2.8, y0: 0.6, h: 1.8, col: '#e8b830', fill: 'iron', cols: 3, rows: 1, frame: { c: '#3a3c3e', w: 0.08 } },
  ];
  for (const s of [2.0, 5.2, 8.4]) o13.push({ kind: 'win', s, w: 1.1, y0: 1.0, h: 1.2, col: '#efefea', frame: wf, shutter: 0.8 });
  for (let s = 2.0; s < 23.5; s += 3.2) for (const y0 of [4.0, 7.0]) o13.push({ kind: 'win', s, w: 1.4, y0, h: 1.3, col: '#efefea', frame: wf, shutter: 0.6 });
  const h13 = house(cb, {
    a: [-131.2, -247.3], b: [-154.4, -241.0], ring: [[-131.2, -247.3], [-154.4, -241.0], [-152.2, -233.1], [-141.9, -235.9], [-143.1, -240.0], [-133.2, -242.7], [-132.1, -238.4], [-129.1, -239.2]],
    eave: 9.8, wall: W, plinth: { y: 0.3, c: '#d6d3cb' }, openings: o13,
    balconies: [{ s0: 12.0, s1: 16.4, y: 3.5, d: 1.0, rail: '#f2f2ee', edge: '#ecebe6', front: '#f2f2ee', solid: 0.9 }],
  });
  cb.box(paintMat('#b5654a', 0.8, 0), h13.F, 18.6, 23.8, 0, 0.7, h13.g + 3.0, h13.g + 3.2);
  // ---- Princesa 12 (west front, s from the north) ----
  const h12 = house(cb, {
    a: [139.5, 231.9], b: [142.2, 241.8], ring: [[139.5, 231.9], [142.2, 241.8], [152.2, 239.3], [149.6, 229.3]],
    eave: 3.5, wall: mats.weathered('#e8e6e0'), wallUV: 3, plinth: { y: 0.5, c: '#c9c4b8' }, cornice: '#c9c4b8', openings: [],
  });
  cb.box(paintMat('#8a8e92', 0.7, 0.3), h12.F, 1.6, 2.6, -0.01, 0.04, h12.g + 2.3, h12.g + 2.8);
  const tag = (t: string, c: string, w: number, h: number) => textTex(Math.round(w * 64), Math.round(h * 64), (x) => { x.clearRect(0, 0, w * 64, h * 64); x.strokeStyle = c; x.lineWidth = 3; x.font = `bold ${Math.round(h * 44)}px sans-serif`; x.strokeText(t, 6, h * 50); });
  cb.plane(tag('deus', '#2c2e30', 2.6, 1.0), h12.F, 6.4, 0.02, h12.g + 1.1, 2.6, 1.0, { transparent: true });
  cb.plane(tag('mood', '#4a4c4e', 1.2, 0.5), h12.F, 4.0, 0.02, h12.g + 1.4, 1.2, 0.5, { transparent: true });
  cb.plane(tag('kotan', '#c8a020', 1.2, 0.4), h12.F, 5.0, 0.02, h12.g + 0.9, 1.2, 0.4, { transparent: true });
  // ---- Jornal 19 (east front, s from the south) ----
  const ups: Opening[] = [];
  for (const y0 of [3.8, 6.6, 9.4, 12.2]) for (const s of [1.6, 4.6]) ups.push({ kind: 'french', s, w: 1.2, y0, h: 2.1, col: '#efefea', frame: wf, shutter: 0.5 });
  const h19 = house(cb, {
    a: [105.5, 261.9], b: [103.4, 254.5],
    ring: [[105.5, 261.9], [103.4, 254.5], [99.4, 255.7], [98.8, 253.1], [102.8, 251.9], [102.6, 251.1], [82.4, 256.8], [85.9, 269.7], [101.6, 265.4], [106.1, 264.0], [106.2, 264.3], [102.3, 265.4], [101.7, 262.9]],
    eave: 15.0, wall: W, plinth: { y: 0.2, c: '#d6d3cb' },
    openings: [{ kind: 'door2', s: 5.6, w: 2.6, y0: 0.05, h: 2.8, col: '#4a4c4e', fill: 'glass', cols: 2, rows: 1, frame: { c: '#f3f2ee', w: 0.25 }, arch: 1.1 }, ...ups],
    balconies: [3.7, 6.5, 9.3].map((y) => ({ s0: 0.3, s1: 7.4, y, d: 1.0, rail: '#2a4a8a', edge: '#f2f2ee' })),
  });
  cb.geo(paintMat('#f3f2ee', 0.6, 0), new THREE.TorusGeometry(1.1, 0.18, 8, 32), h19.F, 2.2, 0.05, h19.g + 1.7);
  cb.geo(new THREE.MeshStandardMaterial({ color: '#3a3c3e', roughness: 0.3, metalness: 0.2 }), new THREE.CircleGeometry(1.05, 32), h19.F, 2.2, -0.15, h19.g + 1.7);
  cb.box(paintMat('#2a4a8a', 0.6, 0), h19.F, 0, h19.L, 0, 0.06, h19.g + 3.0, h19.g + 3.12);
  // ---- Dom Pedro V 11 (east front, s from the south) ----
  house(cb, {
    a: [-55.2, 273.1], b: [-56.8, 267.7], ring: [[-55.2, 273.1], [-56.8, 267.7], [-66.7, 270.3], [-65.2, 275.7]],
    eave: 3.6, parapet: 3.9, wall: mats.weathered('#f0ece4'), wallUV: 2.5, plinth: { y: 0.5, c: '#c9c0b4', stone: true }, cornice: '#ece4d8',
    openings: [
      { kind: 'win', s: 1.8, w: 0.8, y0: 1.0, h: 1.2, col: '#f2f2ee', fill: 'louvres', frame: wf },
      { kind: 'door', s: 4.4, w: 0.75, y0: 0.05, h: 2.3, col: '#4a2e20', fill: 'glass', cols: 1, rows: 2, frame: wf },
    ],
  });
  // ---- José Guimarães 31 (east front, s from the south) ----
  const h709 = house(cb, {
    a: [-184.1, -200.5], b: [-185.8, -206.4], ring: [[-184.1, -200.5], [-185.8, -206.4], [-194.1, -204.2], [-196.2, -203.5], [-195.5, -200.7], [-192.9, -201.4], [-192.0, -198.5]],
    eave: 6.8, wall: mats.plaster('#b4bea8'), base: { y: 3.0, m: mats.plaster('#e2a898') }, plinth: { y: 0.3, c: '#c4887a' },
    bands: [{ y0: 0, y1: 6.8, c: '#f6f6f2', s0: 4.5, s1: 6.1 }],
    openings: [
      { kind: 'win', s: 1.0, w: 1.0, y0: 0.4, h: 2.0, col: '#f4f4f2', fill: 'panels', frame: wf },
      { kind: 'door', s: 2.5, w: 0.8, y0: 0.05, h: 2.3, col: brown, fill: 'panels', frame: wf },
      { kind: 'win', s: 3.7, w: 0.5, y0: 1.2, h: 0.8, col: '#3a2418', fill: 'iron', frame: wf },
      ...[1.2, 3.4, 5.3].map((s): Opening => ({ kind: 'win', s, w: 1.0, y0: 3.8, h: 1.2, col: '#efefea', frame: wf, shutter: 0.7 })),
    ],
  });
  cb.plane(textTex(64, 80, (x) => { x.fillStyle = '#f4f4f2'; x.fillRect(0, 0, 64, 80); x.fillStyle = '#c03a3a'; x.beginPath(); x.arc(32, 22, 12, 0, 7); x.fill(); x.fillStyle = '#3a3c3e'; for (let i = 0; i < 4; i++) x.fillRect(10, 44 + i * 8, 44, 3); }), h709.F, 1.0, 0.03, h709.g + 1.4, 0.8, 1.0);
  // ---- w376222525 (east front, s from the south) ----
  const mar = { c: '#e8e4dc', w: 0.3, stone: true };
  const o525: Opening[] = [
    { kind: 'win', s: 10.4, w: 1.2, y0: 1.0, h: 1.2, col: '#efefea', frame: sf, shutter: 0.8 },
    { kind: 'door2', s: 13.0, w: 1.9, y0: 0.05, h: 2.6, col: brown, fill: 'glass', cols: 2, rows: 3, frame: mar },
    { kind: 'door', s: 15.4, w: 0.9, y0: 0.05, h: 2.6, col: brown, fill: 'glass', cols: 1, rows: 2, frame: mar },
  ];
  for (const s of [2.0, 4.8, 7.6, 18.2, 21.0, 23.8]) o525.push({ kind: 'win', s, w: 1.2, y0: 1.0, h: 1.2, col: '#efefea', frame: sf, shutter: 0.8 });
  for (let s = 2.0; s < 25.5; s += 2.8) for (const y0 of [3.9, 6.9]) o525.push({ kind: 'win', s, w: 1.2, y0, h: 1.3, col: '#efefea', frame: sf, shutter: 0.6 });
  const h525 = house(cb, {
    a: [-231.7, -124.2], b: [-238.2, -149.5], ring: [[-231.7, -124.2], [-238.2, -149.5], [-252.6, -145.8], [-250.1, -136.0], [-249.5, -133.7], [-246.4, -134.4], [-242.9, -121.2], [-238.9, -122.3]],
    eave: 11.0, wall: W, plinth: { y: 0.3, c: '#d6d3cb' }, openings: o525,
    balconies: [3.5, 6.5].map((y) => ({ s0: 12.0, s1: 14.4, y, d: 0.9, rail: '#4a2e20', edge: '#ecebe6' })),
  });
  cb.plane(textTex(64, 80, (x) => { x.fillStyle = '#f4f4f2'; x.fillRect(0, 0, 64, 80); x.fillStyle = '#c81a1a'; x.font = 'bold 15px sans-serif'; x.fillText('VENDE', 8, 20); x.fillStyle = '#1f4a9a'; x.fillRect(6, 30, 52, 40); }), h525.F, 13.0, 0.06, h525.g + 1.4, 0.6, 0.75);
  // ---- Cândido 147 (east front, s from the south) ----
  house(cb, {
    a: [-157.6, -222.1], b: [-160.7, -233.8], ring: [[-157.6, -222.1], [-160.7, -233.8], [-169.1, -231.6], [-166.1, -219.9], [-164.6, -220.2]],
    eave: 10.0, wall: W, plinth: { y: 0.4, c: '#e2d8c4', stone: true },
    openings: [
      ...[2.6, 6.0].map((s): Opening => ({ kind: 'win', s, w: 1.6, y0: 1.0, h: 1.3, col: '#efefea', cols: 2, rows: 1, frame: { c: '#e2d6bc', w: 0.3 }, shutter: 0.6 })),
      { kind: 'door', s: 9.4, w: 0.85, y0: 0.05, h: 2.4, col: '#f3f3ef', fill: 'panels', frame: wf },
      { kind: 'win', s: 11.0, w: 1.0, y0: 1.0, h: 1.2, col: '#efefea', frame: wf, shutter: 0.8 },
      ...[2.0, 5.0, 8.0, 11.0].flatMap((s) => [3.9, 6.9].map((y0): Opening => ({ kind: 'win', s, w: 1.2, y0, h: 1.3, col: '#efefea', frame: { c: '#e2d6bc', w: 0.2 }, shutter: 0.6 }))),
    ],
    balconies: [{ s0: 0.4, s1: 3.6, y: 3.7, d: 0.9, rail: '#5a3a2a', edge: '#ecebe6' }],
  });
}

const mod: RefModule = {
  name: 'exercito-13-jornal-19',
  ids: [376222532, 376995196, 376995198, 377497688, 377497687, 281803697, 285879831, 287860107, 289703552, 376080709, 376222525, 281803693],
  build,
};
export default mod;
