// Rua Jornal do Algarve 21 / 16, Rua da Princesa 9-A and its neighbour, Avenida da República 219, and houses on Ramirez,
// Exército, José Guimarães, Infante, Jacinto José de Andrade, António Passos and Cândido dos Reis (OSM prédios), from
// Diogo's photos (Street View 2026-05), on the align.json fronts. Openings in the order the photos show them.
//  - Jornal 21 (287860105), east front (s from the south): the arcade of Jornal 23 carried on: round arches over the
//    café "Bom Gosto" and shop doors, a round opening, blue-railed balconies and french windows above.
//  - Jornal 16 (285878899), west front (s from the north): a cream house: a brown plank door, a brown louvred door, a
//    wood-framed window over brick tiles; a brown solid balcony above; then a yellow part with a railed balcony.
//  - Princesa 9-A (285878906), east front (s from the south): cream, three storeys: the barred window, the glazed
//    door; a railed balcony above. Its neighbour 285878905: white single storey under a tiled roof, yellow frames
//    and dado: the white door, a window.
//  - República 219 (286087798), east front (s from the south): the pink palacete: stone-framed windows and the brown
//    double door below; round-arched windows above, iron balconies on carved brackets.
//  - w376236585, west front (s from the north): white; a terracotta patterned azulejo ground floor: the white door,
//    a roller window; a railed balcony upstairs.
//  - w287038457, west front (s from the north): white with yellow trims under a pierced stepped parapet: the brown
//    glazed double door "80", the brown louvred window.
//  - w376083408, north front (s from the east): cream over beige tiles: roller windows round the recessed entrance;
//    a green-railed balcony above.
//  - w376222526, east front (s from the south): white single storey: louvred windows either side of the white door.
//  - w377497686, west front (s from the north): white single storey under a stepped Art Deco parapet: roller
//    windows round the green door; a brown double door further on.
//  - w377497696, east front (s from the south): beige panelled stone under a lattice parapet: a roller window in a
//    frame, the glass-block light and the white door at the north end.
//  - w281810269, east front (s from the south): white, two storeys: green louvred shutters, the green door; balconies
//    with green shutters upstairs.
//  - w287049144, west front (s from the north): white single storey under a moulded pediment: the glazed white door
//    "38", a roller window.
import * as THREE from 'three';
import { paintMat, rangeRoof, textTex } from './kit';
import type { CB } from './kit';
import type { RefModule } from './index';
import { house, mats, type Opening } from './facade';

const rep = (t: THREE.Texture) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };

function build(cb: CB) {
  const W = mats.plaster('#f6f6f2'), wf = { c: '#ecebe6', w: 0.08 };
  const brown = '#5a3a22';
  // ---- Jornal 21 (east front, s from the south) ----
  const ups: Opening[] = [];
  for (const y0 of [3.8, 6.6, 9.4, 12.2]) for (let s = 1.6; s < 14; s += 3.0) ups.push({ kind: 'french', s, w: 1.2, y0, h: 2.1, col: '#efefea', frame: wf, arch: y0 === 12.2 ? 0.5 : undefined, shutter: y0 === 12.2 ? undefined : 0.5 });
  const h21 = house(cb, {
    a: [102.6, 251.1], b: [98.8, 236.9], ring: [[102.6, 251.1], [98.8, 236.9], [78.5, 242.4], [82.4, 256.8]],
    eave: 15.0, wall: W, plinth: { y: 0.2, c: '#d6d3cb' },
    openings: [
      ...[4.4, 8.0, 11.6].map((s): Opening => ({ kind: 'door2', s, w: 2.6, y0: 0.05, h: 2.8, col: '#4a4c4e', fill: 'glass', cols: 2, rows: 1, frame: { c: '#f3f2ee', w: 0.25 }, arch: 1.1 })),
      ...ups,
    ],
    balconies: [3.7, 6.5, 9.3].map((y) => ({ s0: 0.4, s1: 14.3, y, d: 1.0, rail: '#2a4a8a', edge: '#f2f2ee' })),
  });
  cb.geo(paintMat('#f3f2ee', 0.6, 0), new THREE.TorusGeometry(1.1, 0.18, 8, 32), h21.F, 1.5, 0.05, h21.g + 1.7);
  cb.geo(new THREE.MeshStandardMaterial({ color: '#3a3c3e', roughness: 0.3, metalness: 0.2 }), new THREE.CircleGeometry(1.05, 32), h21.F, 1.5, -0.15, h21.g + 1.7);
  cb.box(paintMat('#2a4a8a', 0.6, 0), h21.F, 0, h21.L, 0, 0.06, h21.g + 3.0, h21.g + 3.12);
  cb.plane(textTex(96, 128, (x) => { x.fillStyle = '#3a2c24'; x.fillRect(0, 0, 96, 128); x.fillStyle = '#f2e6c8'; x.font = 'bold 18px serif'; x.fillText('BOM', 28, 58); x.fillText('GOSTO', 16, 80); x.font = '10px sans-serif'; x.fillText('Snack bar', 24, 100); }), h21.F, 3.0, 0.02, h21.g + 1.6, 0.6, 0.8);
  // ---- Jornal 16 (west front, s from the north) ----
  const bt = new THREE.MeshStandardMaterial({ roughness: 0.5, map: rep(textTex(32, 16, (x) => { x.fillStyle = '#b89a80'; x.fillRect(0, 0, 32, 16); x.strokeStyle = '#9a7c64'; x.strokeRect(0.5, 0.5, 31, 7); x.strokeRect(-15.5, 8.5, 31, 7); x.strokeRect(16.5, 8.5, 31, 7); })) });
  cb.b.setUV(bt, 0.4);
  const h16 = house(cb, {
    a: [106.7, 232.2], b: [109.5, 242.7], ring: [[106.7, 232.2], [109.5, 242.7], [119.9, 239.8], [119.2, 237.3], [116.1, 238.1], [114.0, 230.2]],
    eave: 7.0, wall: mats.plaster('#f0d8b0'), plinth: { y: 0.1, c: '#c4a888' },
    bands: [{ y0: 0, y1: 7.0, c: '#f0c040', s0: 6.4, s1: 10.9 }],
    openings: [
      { kind: 'door', s: 0.9, w: 0.8, y0: 0.05, h: 2.3, col: '#6a3e24', fill: 'panels', frame: wf },
      { kind: 'door', s: 2.2, w: 0.7, y0: 0.05, h: 2.2, col: '#6a3e24', fill: 'louvres', frame: wf },
      { kind: 'win', s: 4.2, w: 2.2, y0: 1.1, h: 1.2, col: '#efefea', cols: 3, rows: 1, frame: { c: '#7a4a2a', w: 0.1 } },
      { kind: 'win', s: 3.4, w: 1.6, y0: 4.0, h: 1.2, col: '#efefea', frame: wf, shutter: 0.8 },
      { kind: 'door', s: 7.6, w: 0.8, y0: 0.05, h: 2.3, col: '#f3f3ef', fill: 'glass', cols: 1, rows: 3, frame: wf },
      { kind: 'win', s: 9.4, w: 1.0, y0: 1.0, h: 1.2, col: '#efefea', frame: wf, shutter: 0.9 },
      ...[7.6, 9.4].map((s): Opening => ({ kind: 'french', s, w: 1.0, y0: 3.6, h: 2.0, col: '#efefea', frame: wf, shutter: 0.5 })),
    ],
    balconies: [
      { s0: 2.0, s1: 6.2, y: 3.0, d: 0.9, rail: '#9a7c64', edge: '#9a7c64', front: '#a8866a', solid: 1.0 },
      { s0: 6.8, s1: 10.4, y: 3.4, d: 0.8, rail: '#2f6a6a', edge: '#ecebe6' },
    ],
  });
  cb.box(bt, h16.F, 3.0, 5.4, -0.01, 0.02, h16.g + 0.1, h16.g + 1.0);
  // ---- Princesa 9-A (east front, s from the south) and 285878905 ----
  const yel = '#e8b030';
  const h905 = house(cb, {
    a: [131.7, 237.3], b: [130.3, 232.2], ring: [[131.7, 237.3], [130.3, 232.2], [123.3, 234.0], [123.8, 235.8], [119.9, 236.8], [120.7, 239.6], [121.1, 239.5], [121.2, 239.9]],
    eave: 3.2, wall: W, plinth: { y: 0.4, c: yel }, roof: false,
    openings: [
      { kind: 'door', s: 1.6, w: 0.9, y0: 0.05, h: 2.3, col: '#f3f3ef', fill: 'panels', frame: { c: yel, w: 0.2 } },
      { kind: 'win', s: 3.8, w: 0.9, y0: 1.0, h: 1.0, col: '#efefea', cols: 2, rows: 2, frame: { c: yel, w: 0.2 } },
    ],
  });
  rangeRoof(cb, h905.F, h905.L, 4.0, h905.g + 3.2, 1.2, 0.3, '#b5654a');
  house(cb, {
    a: [130.3, 232.2], b: [128.5, 226.0], ring: [[130.3, 232.2], [128.5, 226.0], [117.9, 228.8], [118.8, 232.3], [120.8, 231.7], [121.5, 234.2], [119.1, 234.8], [119.6, 236.9], [119.9, 236.8], [123.8, 235.8], [123.3, 234.0]],
    eave: 8.6, wall: mats.plaster('#f0e4cc'), plinth: { y: 0.3, c: '#d6cdb4' },
    openings: [
      { kind: 'win', s: 1.6, w: 1.0, y0: 1.0, h: 1.2, col: '#efefea', fill: 'iron', frame: wf },
      { kind: 'door', s: 4.6, w: 0.85, y0: 0.05, h: 2.4, col: '#f3f3ef', fill: 'glass', cols: 1, rows: 2, frame: wf },
      ...[1.6, 4.6].flatMap((s) => [3.4, 6.0].map((y0): Opening => ({ kind: 'french', s, w: 1.1, y0, h: 2.0, col: '#efefea', frame: wf, shutter: 0.5 }))),
    ],
    balconies: [3.3, 5.9].map((y) => ({ s0: 0.5, s1: 6.0, y, d: 0.9, rail: '#2c2f31', edge: '#ecebe6' })),
  });
  // ---- República 219 (east front, s from the south) ----
  const sf = { c: '#e8dcc4', w: 0.24, stone: true };
  const h219 = house(cb, {
    a: [31.4, -252.7], b: [28.3, -264.1], ring: [[31.4, -252.7], [28.3, -264.1], [25.5, -263.4], [24.8, -265.8], [27.6, -266.5], [27.2, -268.2], [18.0, -265.8], [15.8, -265.2], [19.8, -249.5]],
    eave: 10.0, parapet: 10.8, wall: mats.plaster('#e07a76'), plinth: { y: 0.5, c: '#d8cdb4', stone: true }, cornice: '#e8dcc4',
    bands: [{ y0: 4.6, y1: 4.85, c: '#e8dcc4', p: 0.05 }],
    openings: [
      ...[1.6, 4.0, 9.6].map((s): Opening => ({ kind: 'win', s, w: 1.1, y0: 1.2, h: 2.0, col: '#efefea', cols: 2, rows: 3, frame: sf })),
      { kind: 'door2', s: 7.0, w: 1.4, y0: 0.05, h: 3.2, col: brown, fill: 'panels', frame: sf },
      ...[1.6, 4.0, 9.6].map((s): Opening => ({ kind: 'french', s, w: 1.2, y0: 5.6, h: 2.8, col: '#efefea', cols: 2, rows: 3, frame: sf, arch: 0.6 })),
      ...[6.4, 7.8].map((s): Opening => ({ kind: 'french', s, w: 1.1, y0: 5.6, h: 2.8, col: '#efefea', cols: 2, rows: 3, frame: sf, arch: 0.55 })),
    ],
    balconies: [{ s0: 5.6, s1: 8.6, y: 5.4, d: 0.7, rail: '#1d1e20', edge: '#e8dcc4' }, { s0: 0.8, s1: 2.4, y: 5.4, d: 0.5, rail: '#1d1e20', edge: '#e8dcc4' }],
  });
  for (const s of [5.9, 7.1, 8.3]) cb.box(paintMat('#e8dcc4', 0.8, 0), h219.F, s - 0.15, s + 0.15, 0, 0.6, h219.g + 4.9, h219.g + 5.4);
  // ---- w376236585 (west front, s from the north) ----
  const terr = new THREE.MeshStandardMaterial({ roughness: 0.3, map: rep(textTex(32, 32, (x) => { x.fillStyle = '#b8603a'; x.fillRect(0, 0, 32, 32); x.strokeStyle = '#f0d8b8'; x.lineWidth = 1.5; x.beginPath(); x.arc(16, 16, 9, 0, 7); x.stroke(); x.strokeRect(1, 1, 30, 30); })) });
  cb.b.setUV(terr, 0.3);
  house(cb, {
    a: [-263.5, -62.4], b: [-262.1, -57.2], ring: [[-263.5, -62.4], [-262.1, -57.2], [-250.0, -60.4], [-250.8, -63.5], [-252.3, -63.1], [-252.8, -65.1]],
    eave: 6.3, wall: W, base: { y: 3.0, m: terr, uv: 0.3 }, plinth: { y: 0.2, c: '#8a4a2a' },
    openings: [
      { kind: 'door', s: 1.9, w: 0.8, y0: 0.05, h: 2.3, col: '#f3f3ef', fill: 'glass', cols: 1, rows: 1, frame: wf },
      { kind: 'win', s: 3.8, w: 1.0, y0: 1.0, h: 1.1, col: '#efefea', frame: wf, shutter: 0.9 },
      { kind: 'french', s: 3.0, w: 1.3, y0: 3.4, h: 2.1, col: '#efefea', frame: wf, shutter: 0.5 },
    ],
    balconies: [{ s0: 0.6, s1: 5.2, y: 3.3, d: 0.9, rail: '#2c2f31', edge: '#ecebe6', front: '#f2f2ee', solid: 0.3 }],
  });
  // ---- w287038457 (west front, s from the north) ----
  const cream = '#ecd89a';
  const h457 = house(cb, {
    a: [-28.4, -266.6], b: [-26.2, -258.3], ring: [[-28.4, -266.6], [-26.2, -258.3], [-17.3, -260.8], [-15.4, -261.3], [-17.7, -269.5]],
    eave: 3.6, parapet: 4.2, wall: W, plinth: { y: 0.5, c: cream }, cornice: cream,
    bands: [{ y0: 0, y1: 4.2, c: cream, s0: 0, s1: 0.3 }, { y0: 0, y1: 4.2, c: cream, s0: 8.3, s1: 8.6 }],
    openings: [
      { kind: 'door2', s: 3.0, w: 1.3, y0: 0.05, h: 2.6, col: brown, fill: 'glass', cols: 2, rows: 4, frame: { c: cream, w: 0.2 } },
      { kind: 'win', s: 6.0, w: 1.0, y0: 0.9, h: 1.3, col: brown, fill: 'louvres', frame: { c: cream, w: 0.2 } },
    ],
  });
  for (let s = 1.0; s < h457.L - 0.8; s += 0.7) cb.box(paintMat('#5c6164', 0.9, 0), h457.F, s, s + 0.18, -0.2, -0.19, h457.g + 3.75, h457.g + 3.95);
  // ---- w376083408 (north front, s from the east) ----
  const beige = mats.tiles('#d8c4a8', 0.6);
  const o408: Opening[] = [{ kind: 'door', s: 12.4, w: 1.2, y0: 0.05, h: 2.5, col: '#3a3c3e', fill: 'glass', cols: 1, rows: 2, frame: { c: '#ecebe6', w: 0.3 } }];
  for (let s = 2.0; s < 24; s += 3.4) {
    if (Math.abs(s - 12.4) > 1.2) o408.push({ kind: 'win', s, w: 1.6, y0: 1.1, h: 1.2, col: '#efefea', frame: wf, shutter: 0.8 });
    for (const y0 of [3.9, 6.7, 9.3]) o408.push({ kind: 'win', s, w: 1.4, y0, h: 1.2, col: '#efefea', frame: wf, shutter: 0.6 });
  }
  house(cb, {
    a: [-207.2, -158.7], b: [-231.2, -152.0], ring: [[-231.2, -152.0], [-207.2, -158.7], [-204.4, -148.6], [-215.4, -145.7], [-218.6, -144.8], [-228.6, -142.2]],
    eave: 11.0, wall: mats.plaster('#f2ece0'), base: { y: 1.6, m: beige, uv: 0.6 }, plinth: { y: 0.05, c: '#b8a488' },
    bands: [{ y0: 3.0, y1: 11.0, c: '#e8b848', s0: 0, s1: 1.2 }],
    openings: o408,
    balconies: [3.7, 6.5].map((y) => ({ s0: 0.4, s1: 8.4, y, d: 0.9, rail: '#2f6a4a', edge: '#ecebe6' })),
  });
  cb.b.setUV(beige, 0.6);
  // ---- w376222526 (east front, s from the south) ----
  house(cb, {
    a: [-230.2, -118.7], b: [-231.7, -124.2], ring: [[-230.2, -118.7], [-231.7, -124.2], [-238.9, -122.3], [-237.4, -116.8]],
    eave: 3.6, parapet: 4.0, wall: W, plinth: { y: 0.6, c: '#5c6164', stone: true }, cornice: '#ecebe6',
    openings: [
      { kind: 'win', s: 1.2, w: 0.9, y0: 1.0, h: 1.2, col: '#f2f2ee', fill: 'louvres', frame: wf },
      { kind: 'door', s: 2.7, w: 0.75, y0: 0.05, h: 2.3, col: '#f3f3ef', fill: 'panels', frame: wf },
      { kind: 'win', s: 4.2, w: 0.9, y0: 1.0, h: 1.2, col: '#f2f2ee', fill: 'louvres', frame: wf },
    ],
  });
  // ---- w377497686 (west front, s from the north) ----
  const h686 = house(cb, {
    a: [-126.4, 230.4], b: [-120.9, 250.3], ring: [[-126.4, 230.4], [-120.9, 250.3], [-112.5, 248.1], [-114.2, 242.1], [-116.3, 234.2], [-114.1, 233.6], [-114.5, 232.2], [-112.3, 231.6], [-113.5, 227.1]],
    eave: 3.6, parapet: 4.0, wall: W, plinth: { y: 0.5, c: '#b9b6ae', stone: true },
    openings: [
      { kind: 'win', s: 7.6, w: 1.0, y0: 1.0, h: 1.0, col: '#efefea', frame: { c: '#d8d6cf', w: 0.14 }, shutter: 0.6 },
      { kind: 'door', s: 9.6, w: 0.8, y0: 0.05, h: 2.4, col: '#2f6a4a', fill: 'panels', frame: { c: '#d8d6cf', w: 0.12 } },
      { kind: 'win', s: 11.6, w: 1.3, y0: 1.0, h: 1.0, col: '#efefea', frame: { c: '#d8d6cf', w: 0.14 }, shutter: 0.6 },
      { kind: 'door2', s: 17.6, w: 1.4, y0: 0.05, h: 2.4, col: '#7a4a2a', fill: 'panels', frame: wf },
    ],
  });
  // the stepped Art Deco crest over the door bay, with a scalloped top
  const dm = paintMat('#f4f4f0', 0.8, 0);
  cb.box(dm, h686.F, 6.6, 12.6, 0, 0.12, h686.g + 4.0, h686.g + 4.5);
  cb.box(dm, h686.F, 8.2, 11.0, 0, 0.12, h686.g + 4.5, h686.g + 5.0);
  for (const s of [6.4, 12.8]) cb.box(dm, h686.F, s - 0.15, s + 0.15, 0, 0.2, h686.g + 0.5, h686.g + 5.0);
  for (let s = 8.4; s < 10.9; s += 0.35) cb.geo(dm, new THREE.CylinderGeometry(0.15, 0.15, 0.12, 8, 1, false, 0, Math.PI).rotateX(Math.PI / 2).rotateZ(Math.PI / 2), h686.F, s, 0.06, h686.g + 5.0);
  // ---- w377497696 (east front, s from the south) ----
  const stoneT = new THREE.MeshStandardMaterial({ roughness: 0.7, map: rep(textTex(64, 64, (x) => { x.fillStyle = '#ddd2ba'; x.fillRect(0, 0, 64, 64); for (let i = 0; i < 400; i++) { x.fillStyle = Math.random() < 0.5 ? '#cfc3aa' : '#e8dfcc'; x.fillRect(Math.random() * 64, Math.random() * 64, 2, 2); } })) });
  cb.b.setUV(stoneT, 1.0);
  const h696 = house(cb, {
    a: [-96.4, 243.5], b: [-99.1, 233.6], ring: [[-96.4, 243.5], [-99.1, 233.6], [-106.6, 235.6], [-105.4, 239.9], [-114.2, 242.1], [-112.5, 248.1], [-110.6, 247.6], [-104.1, 245.5]],
    eave: 3.5, parapet: 4.1, wall: stoneT, wallUV: 1.0, plinth: { y: 0.4, c: '#c9bea6' }, cornice: '#e6dcc4',
    openings: [
      { kind: 'win', s: 6.4, w: 1.0, y0: 1.0, h: 1.0, col: '#efefea', frame: { c: '#c9bea6', w: 0.3 }, shutter: 0.9 },
      { kind: 'door', s: 9.3, w: 0.8, y0: 0.05, h: 2.2, col: '#f3f3ef', fill: 'panels', frame: wf },
    ],
  });
  const gb = new THREE.MeshStandardMaterial({ roughness: 0.15, metalness: 0.2, map: rep(textTex(32, 32, (x) => { x.fillStyle = '#c9d8e0'; x.fillRect(0, 0, 32, 32); x.strokeStyle = '#eef2f4'; x.lineWidth = 2; x.strokeRect(1, 1, 14, 14); x.strokeRect(17, 1, 14, 14); x.strokeRect(1, 17, 14, 14); x.strokeRect(17, 17, 14, 14); })) });
  cb.b.setUV(gb, 0.4);
  cb.box(gb, h696.F, 8.0, 8.8, -0.01, 0.02, h696.g + 1.5, h696.g + 2.0);
  const lat = new THREE.MeshStandardMaterial({ roughness: 0.8, transparent: true, alphaTest: 0.5, map: rep(textTex(16, 16, (x) => { x.clearRect(0, 0, 16, 16); x.fillStyle = '#ece6d6'; x.fillRect(0, 0, 16, 16); x.clearRect(3, 3, 4, 4); x.clearRect(9, 9, 4, 4); x.clearRect(9, 3, 4, 4); x.clearRect(3, 9, 4, 4); })) });
  cb.b.setUV(lat, 0.25);
  for (const s of [3.0, 6.4]) cb.box(lat, h696.F, s - 0.9, s + 0.9, -0.01, 0.03, h696.g + 3.55, h696.g + 4.0);
  // ---- w281810269 (east front, s from the south) ----
  const grn = '#2f6a4a';
  house(cb, {
    a: [-126.2, -227.8], b: [-127.6, -233.5], ring: [[-126.2, -227.8], [-127.6, -233.5], [-134.9, -231.5], [-137.9, -230.7], [-136.4, -225.0], [-135.4, -225.3]],
    eave: 6.8, wall: W, plinth: { y: 0.4, c: '#5c6164', stone: true },
    openings: [
      { kind: 'win', s: 1.3, w: 1.0, y0: 1.0, h: 1.2, col: grn, fill: 'louvres', frame: wf },
      { kind: 'door', s: 3.0, w: 0.8, y0: 0.05, h: 2.4, col: grn, fill: 'panels', frame: wf },
      { kind: 'win', s: 4.6, w: 1.0, y0: 1.0, h: 1.2, col: grn, fill: 'louvres', frame: wf },
      ...[1.3, 4.6].map((s): Opening => ({ kind: 'french', s, w: 1.0, y0: 3.6, h: 2.1, col: grn, fill: 'louvres', frame: wf })),
    ],
    balconies: [1.3, 4.6].map((s) => ({ s0: s - 0.8, s1: s + 0.8, y: 3.5, d: 0.5, rail: '#1d3a2a', edge: '#ecebe6' })),
  });
  // ---- w287049144 (west front, s from the north) ----
  const h144 = house(cb, {
    a: [-61.5, -260.9], b: [-59.8, -254.4], ring: [[-61.5, -260.9], [-59.8, -254.4], [-52.0, -256.4], [-53.7, -262.9]],
    eave: 3.5, parapet: 3.9, wall: W, plinth: { y: 0.4, c: '#b9b6ae' }, cornice: '#ecebe6',
    openings: [
      { kind: 'door', s: 3.2, w: 0.8, y0: 0.05, h: 2.35, col: '#f3f3ef', fill: 'glass', cols: 2, rows: 4, frame: { c: '#ecebe6', w: 0.18 } },
      { kind: 'win', s: 5.6, w: 1.0, y0: 0.9, h: 1.4, col: '#efefea', frame: wf, shutter: 0.95 },
    ],
  });
  const pm = paintMat('#ecebe6', 0.8, 0);
  cb.box(pm, h144.F, 1.2, 5.6, 0, 0.2, h144.g + 3.9, h144.g + 4.15);
  cb.box(pm, h144.F, 2.2, 4.6, 0, 0.2, h144.g + 4.15, h144.g + 4.4);
}

const mod: RefModule = { name: 'jornal-21-republica-219', ids: [287860105, 285878899, 285878906, 285878905, 286087798, 376236585, 287038457, 376083408, 376222526, 377497686, 377497696, 281810269, 287049144], build };
export default mod;
