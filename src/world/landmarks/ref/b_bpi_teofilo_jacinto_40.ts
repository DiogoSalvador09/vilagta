// The BPI bank corner on Teófilo Braga (w376977572) and prédios w1537677037 / w376977577, Rua Jacinto José de Andrade
// 40, Rua Doutor Manuel d'Arriaga 58-A and prédio w376064966, the Exército prédios w376222502 / w376998967, Rua Dr.
// António Passos 1 and Rua Jornal do Algarve 7, from Diogo's photos (Street View 2026-05), on the align.json fronts.
// Openings in the order the photos show them.
//  - BPI (376977572): grey cladding pilasters under a pale grey canopy slab, the orange BPI logo box on the first floor; west front (s from the north): a window with
//    posters, the bronze-framed glazed double door, the glass ATM door, a window; north front (s from the east): roller
//    shutters and a shop window. Mauve-brown floors with white windows above.
//  - Jacinto 40 (377271878), west front (s from the north): pink below, white above, under a balustrade: casements in
//    ornate cream stone frames with crests either side of the wooden double door with a fanlight.
//  - Arriaga 58-A (376064960), south front: the dark granite shop front with an aluminium window.
//  - w376064966, east front (s from the south): white over a stone dado: the big arched brown louvred window, the arched
//    brown door; a cream upper storey with a curved top.
//  - w376222502, north front (s from the east): white with cream stone frames: the blue door, blue louvred windows; blue
//    louvred french windows with iron balconies above.
//  - w376998967, west front (s from the north): white under a pierced parapet over grey marble: louvred windows, the
//    white door, a grey door.
//  - Passos 1 (377324453), south front (s from the west): white over crazy-paving stone: windows, a roller window in a
//    stone frame; a grey-railed balcony above.
//  - Jornal do Algarve 7 (717516800), east front (s from the south): cream over white tiles: the white garage door,
//    roller windows, the door; balconies with horizontal-bar rails above.
//  - w1537677037, east front (s from the south): peach with white bands: roller windows in red-brown frames, the green
//    garage door; an enclosed white balcony and green-railed balconies above.
//  - w376977577, north front (s from the east): weathered cream by a granite pilaster: a wooden window, the brown door,
//    a window, in stone frames.
import * as THREE from 'three';
import { paintMat, textTex, type P } from './kit';
import type { CB } from './kit';
import type { RefModule } from './index';
import { house, insetRing, mats, type Opening } from './facade';

function build(cb: CB) {
  const W = mats.plaster('#f6f6f2'), wf = { c: '#ecebe6', w: 0.08 }, dk = { c: '#2a2c2e', w: 0.06 };
  const sf = { c: '#d8d4cc', w: 0.2, stone: true };
  // ---- BPI (west + north fronts) ----
  const rb: P[] = [[-399.2, 53.4], [-396.1, 65.4], [-383.3, 62.2], [-386.2, 50.0]];
  const brz = { c: '#b89050', w: 0.1 }, terr = mats.plaster('#94756b');
  const upper = (L: number): Opening[] => { const o: Opening[] = []; for (let s = 1.6; s < L - 0.8; s += 3.0) for (const y0 of [4.4, 7.3, 10.2, 13.1]) o.push({ kind: 'win', s, w: 1.3, y0, h: 1.4, col: '#efefea', frame: { c: '#f2f2ee', w: 0.12 }, shutter: 0.5 }); return o; };
  const hbw = house(cb, {
    a: [-399.2, 53.4], b: [-396.1, 65.4], ring: rb, mass: false,
    eave: 16.0, wall: terr, base: { y: 3.6, m: mats.tiles('#8a8e92', 0.6) }, plinth: { y: 0.05, c: '#5c6164' },
    openings: [
      { kind: 'win', s: 3.0, w: 2.4, y0: 0.3, h: 2.3, col: '#d8dcde', cols: 1, rows: 1, frame: dk },
      { kind: 'door2', s: 6.0, w: 1.8, y0: 0.05, h: 2.6, col: '#c9d0d4', fill: 'glass', cols: 2, rows: 3, frame: brz },
      { kind: 'door', s: 8.6, w: 1.3, y0: 0.05, h: 2.6, col: '#c9d0d4', fill: 'glass', cols: 1, rows: 1, frame: dk },
      { kind: 'win', s: 11.0, w: 2.0, y0: 0.3, h: 2.3, col: '#d8dcde', cols: 1, rows: 1, frame: dk },
      ...upper(12.4),
    ],
  });
  const hbn = house(cb, {
    a: [-386.2, 50.0], b: [-399.2, 53.4], ring: rb, mass: false,
    eave: 16.0, wall: terr, base: { y: 3.6, m: mats.tiles('#8a8e92', 0.6) }, plinth: { y: 0.05, c: '#5c6164' },
    openings: [
      { kind: 'door2', s: 2.0, w: 2.4, y0: 0.05, h: 2.6, col: '#c9ccce', fill: 'louvres', frame: dk },
      { kind: 'win', s: 5.4, w: 3.0, y0: 0.3, h: 2.3, col: '#d8dcde', cols: 1, rows: 1, frame: dk },
      ...[9.0, 12.0].map((s): Opening => ({ kind: 'door2', s, w: 2.2, y0: 0.05, h: 2.6, col: '#c9ccce', fill: 'louvres', frame: dk })),
      ...upper(13.4),
    ],
  });
  for (const h of [hbw, hbn]) { cb.box(paintMat('#cfcfca', 0.7, 0), h.F, 0, h.L, 0, 0.9, h.g + 2.85, h.g + 3.25); cb.box(paintMat('#9a9d9f', 0.6, 0.2), h.F, 0, h.L, 0, 0.12, h.g + 3.25, h.g + 3.6); }
  // the BPI logo box on the first floor, and the orange campaign poster in the north window
  const bpiT = textTex(256, 128, (x) => {
    x.fillStyle = '#94756b'; x.fillRect(0, 0, 256, 128); x.fillStyle = '#e8542c'; x.fillRect(0, 0, 112, 128); x.fillStyle = '#ffffff';
    for (let i = 0; i < 4; i++) { x.save(); x.translate(56, 64); x.rotate(i * Math.PI / 2 + Math.PI / 4); x.beginPath(); x.ellipse(0, -22, 12, 22, 0, 0, 7); x.fill(); x.restore(); }
    x.fillStyle = '#e8542c'; x.beginPath(); x.arc(56, 64, 6, 0, 7); x.fill();
    x.fillStyle = '#ffffff'; x.font = 'bold 84px Georgia, serif'; x.textBaseline = 'middle'; x.fillText('BPI', 118, 70);
  });
  cb.plane(bpiT, hbw.F, 7.3, 0.08, hbw.g + 4.9, 2.4, 1.2, { transparent: false });
  cb.plane(textTex(96, 160, (x) => { x.fillStyle = '#f07a3a'; x.fillRect(0, 0, 96, 160); x.fillStyle = '#fff'; x.font = 'bold 11px sans-serif'; x.fillText('O seu ordenado', 8, 22); x.fillText('no BPI vale até', 8, 36); x.fillText('500€', 8, 52); x.fillStyle = '#f3d7c4'; x.beginPath(); x.arc(52, 100, 26, 0, 7); x.fill(); x.fillStyle = '#e8542c'; x.fillRect(64, 136, 26, 18); }), hbw.F, 3.0, 0.12, hbw.g + 1.4, 0.9, 1.5);
  cb.mass(paintMat('#94756b', 0.9, 0), insetRing(rb, 0.3), hbw.g - 0.5, hbw.g + 16.0);
  // ---- Jacinto 40 (west front, s from the north) ----
  const cr = { c: '#e8dcb8', w: 0.28, stone: true };
  const h40 = house(cb, {
    a: [-85.2, 382.8], b: [-83.0, 390.8], ring: [[-85.2, 382.8], [-83.0, 390.8], [-76.1, 389.0], [-73.2, 388.2], [-71.9, 387.9], [-74.1, 379.8]],
    eave: 4.0, wall: W, plinth: { y: 0.6, c: '#8a8e92', stone: true }, cornice: '#ecebe6',
    bands: [{ y0: 0.6, y1: 2.1, c: '#f0c8c8' }],
    openings: [
      { kind: 'win', s: 1.8, w: 1.2, y0: 0.9, h: 1.6, col: '#efefea', cols: 2, rows: 3, frame: cr },
      { kind: 'door2', s: 4.2, w: 1.3, y0: 0.05, h: 2.7, col: '#6a4228', fill: 'panels', frame: cr, arch: 0.3 },
      { kind: 'win', s: 6.6, w: 1.2, y0: 0.9, h: 1.6, col: '#efefea', cols: 2, rows: 3, frame: cr },
    ],
  });
  for (const s of [1.8, 4.2, 6.6]) cb.box(paintMat('#e8dcb8', 0.8, 0), h40.F, s - 0.3, s + 0.3, 0, 0.1, h40.g + (s === 4.2 ? 3.0 : 2.75), h40.g + (s === 4.2 ? 3.4 : 3.1));
  for (let s = 0.2; s < h40.L; s += 0.28) cb.geo(paintMat('#f4f2ec', 0.7, 0), new THREE.CylinderGeometry(0.07, 0.09, 0.6, 6), h40.F, s, -0.05, h40.g + 4.35);
  cb.box(paintMat('#f4f2ec', 0.7, 0), h40.F, 0, h40.L, -0.15, 0.05, h40.g + 4.65, h40.g + 4.8);
  // ---- Arriaga 58-A (south front) ----
  house(cb, {
    a: [-392.0, -54.2], b: [-388.8, -55.1], ring: [[-392.0, -54.2], [-388.8, -55.1], [-389.8, -58.4], [-392.9, -57.5]],
    eave: 12.0, wall: W, base: { y: 3.0, m: mats.tiles('#4a4c50', 0.5) }, plinth: { y: 0.05, c: '#3a3c3e' },
    openings: [
      { kind: 'win', s: 1.6, w: 2.4, y0: 0.4, h: 2.2, col: '#c9d0d4', cols: 2, rows: 1, frame: { c: '#c9ccce', w: 0.06 } },
      ...[1.6].flatMap((s) => [4.0, 7.0, 9.8].map((y0): Opening => ({ kind: 'win', s, w: 1.8, y0, h: 1.4, col: '#efefea', frame: wf, shutter: 0.6 }))),
    ],
  });
  // ---- w376064966 (east front, s from the south) ----
  const h966 = house(cb, {
    a: [-390.9, -17.9], b: [-392.2, -22.5], ring: [[-390.9, -17.9], [-392.2, -22.5], [-401.9, -19.9], [-400.7, -15.3]],
    eave: 11.6, wall: mats.plaster('#f0d890'), base: { y: 3.4, m: W }, plinth: { y: 0.8, c: '#e2d2b0', stone: true },
    openings: [
      { kind: 'win', s: 1.8, w: 1.6, y0: 0.9, h: 1.6, col: '#6a4228', fill: 'louvres', frame: wf, arch: 0.6 },
      { kind: 'door', s: 3.9, w: 0.9, y0: 0.05, h: 2.6, col: '#5a3a22', fill: 'panels', frame: { c: '#f2f2ee', w: 0.18 }, arch: 0.4 },
      ...[1.6, 3.8].flatMap((s) => [4.4, 7.4].map((y0): Opening => ({ kind: 'win', s, w: 1.2, y0, h: 1.3, col: '#efefea', frame: wf, shutter: 0.6 }))),
    ],
  });
  void h966;
  // ---- w376222502 (north front, s from the east) ----
  const bl = '#2a4aa8', cf = { c: '#e8dcc0', w: 0.24, stone: true };
  house(cb, {
    a: [-291.6, -270.4], b: [-301.8, -267.7], ring: [[-291.6, -270.4], [-301.8, -267.7], [-299.2, -257.4], [-298.7, -255.5], [-288.5, -258.0], [-289.9, -263.8]],
    eave: 7.6, wall: W, plinth: { y: 0.4, c: '#d6d3cb' },
    openings: [
      { kind: 'door', s: 2.8, w: 0.9, y0: 0.05, h: 2.4, col: bl, fill: 'panels', frame: cf },
      ...[5.0, 7.2].map((s): Opening => ({ kind: 'win', s, w: 1.0, y0: 0.9, h: 1.3, col: bl, fill: 'louvres', frame: cf })),
      ...[3.4, 7.0].map((s): Opening => ({ kind: 'french', s, w: 1.0, y0: 3.8, h: 2.0, col: bl, fill: 'louvres', frame: cf })),
    ],
    balconies: [3.4, 7.0].map((s) => ({ s0: s - 1.0, s1: s + 1.0, y: 3.6, d: 0.5, rail: '#1d1e20', edge: '#ecebe6' })),
  });
  // ---- w376998967 (west front, s from the north) ----
  house(cb, {
    a: [-378.1, -146.7], b: [-376.1, -139.0], ring: [[-378.1, -146.7], [-376.1, -139.0], [-362.6, -142.4], [-363.8, -147.0], [-364.7, -150.3], [-366.7, -149.8]],
    eave: 3.6, parapet: 4.2, wall: W, plinth: { y: 0.6, c: '#5c6164', stone: true }, cornice: '#ecebe6',
    openings: [
      { kind: 'win', s: 0.6, w: 0.8, y0: 1.0, h: 1.2, col: '#f2f2ee', fill: 'louvres', frame: wf },
      { kind: 'door', s: 2.2, w: 0.85, y0: 0.05, h: 2.3, col: '#f3f3ef', fill: 'panels', frame: wf },
      { kind: 'win', s: 4.2, w: 1.4, y0: 1.0, h: 1.2, col: '#f2f2ee', fill: 'louvres', frame: wf },
      { kind: 'door', s: 6.2, w: 0.8, y0: 0.05, h: 2.3, col: '#b8bcbe', fill: 'panels', frame: wf },
    ],
  });
  // ---- Passos 1 (south front, s from the west) ----
  house(cb, {
    a: [-64.0, 396.7], b: [-54.9, 394.2], ring: [[-64.0, 396.7], [-54.9, 394.2], [-57.7, 384.1], [-64.0, 385.7], [-62.8, 390.4], [-65.5, 391.1]],
    eave: 7.4, wall: W, base: { y: 0.8, m: mats.tiles('#d8d0c0', 0.4) }, plinth: { y: 0.05, c: '#a89a86' },
    bands: [{ y0: 3.0, y1: 3.2, c: '#a8aaa6', p: 0.03 }],
    openings: [
      { kind: 'win', s: 1.4, w: 1.0, y0: 1.0, h: 1.2, col: '#efefea', frame: wf },
      { kind: 'win', s: 6.0, w: 1.4, y0: 1.0, h: 1.3, col: '#efefea', frame: sf, shutter: 0.9 },
      ...[2.4, 6.4].map((s): Opening => ({ kind: 'french', s, w: 1.3, y0: 3.6, h: 2.0, col: '#efefea', frame: wf, shutter: 0.5 })),
    ],
    balconies: [{ s0: 0.2, s1: 8.0, y: 3.4, d: 0.8, rail: '#8a8e92', edge: '#ecebe6' }],
  });
  // ---- Jornal do Algarve 7 (east front, s from the south) ----
  const o800: Opening[] = [
    { kind: 'door2', s: 4.0, w: 2.6, y0: 0.05, h: 2.4, col: '#f2f2ee', fill: 'panels', frame: wf },
    ...[1.4, 7.0, 9.8, 15.0].map((s): Opening => ({ kind: 'win', s, w: 1.3, y0: 1.0, h: 1.2, col: '#efefea', frame: wf, shutter: 0.7 })),
    { kind: 'door', s: 12.4, w: 0.9, y0: 0.05, h: 2.4, col: '#f3f3ef', fill: 'glass', cols: 1, rows: 2, frame: wf },
  ];
  for (const s of [2.0, 5.2, 8.4, 11.6, 14.8, 17.2]) for (const y0 of [3.8, 6.7, 9.6, 12.5]) o800.push({ kind: 'french', s, w: 1.2, y0, h: 2.0, col: '#efefea', frame: wf, shutter: 0.55 });
  house(cb, {
    a: [136.1, 384.0], b: [131.0, 366.3], ring: [[136.1, 384.0], [131.0, 366.3], [114.7, 370.9], [115.5, 374.0], [118.0, 373.4], [122.2, 387.8]],
    eave: 16.0, wall: mats.plaster('#f2e6c8'), base: { y: 3.0, m: mats.tiles('#eceae4', 0.5) }, plinth: { y: 0.05, c: '#c9c6be' }, openings: o800,
    balconies: [3.6, 6.5, 9.4, 12.3].flatMap((y) => [[0.8, 3.4], [7.2, 9.8], [13.6, 16.2]].map(([s0, s1]) => ({ s0, s1, y, d: 0.8, rail: '#9a9ea0', edge: '#f2f2ee' }))),
  });
  // ---- w1537677037 (east front, s from the south) ----
  const rbf = { c: '#9a4a3a', w: 0.16 }, grn = '#2f6a4a';
  house(cb, {
    a: [-337.8, 216.4], b: [-329.3, 202.4], ring: [[-337.8, 216.4], [-329.3, 202.4], [-339.9, 196.0], [-348.4, 210.2]],
    eave: 15.0, wall: mats.plaster('#f2d4b0'), plinth: { y: 0.4, c: '#d6d3cb' },
    bands: [3.1, 6.0, 8.9, 11.8].map((y) => ({ y0: y, y1: y + 0.2, c: '#f4f4f0', p: 0.04 })),
    openings: [
      ...[2.6, 5.6, 8.0, 10.4].map((s): Opening => ({ kind: 'win', s, w: 1.4, y0: 1.0, h: 1.2, col: '#efefea', frame: rbf, shutter: 0.8 })),
      { kind: 'door2', s: 13.4, w: 2.4, y0: 0.05, h: 2.4, col: grn, fill: 'panels', frame: wf },
      { kind: 'win', s: 3.4, w: 3.0, y0: 3.8, h: 1.6, col: '#c9d0d4', cols: 4, rows: 1, frame: { c: '#f2f2ee', w: 0.12 } },
      ...[7.6, 10.6, 13.4].flatMap((s) => [3.8, 6.7, 9.6, 12.5].map((y0): Opening => ({ kind: 'french', s, w: 1.2, y0, h: 2.0, col: '#efefea', frame: wf, shutter: 0.55 }))),
      ...[3.4].flatMap((s) => [6.7, 9.6, 12.5].map((y0): Opening => ({ kind: 'win', s, w: 1.4, y0: y0 + 0.4, h: 1.3, col: '#efefea', frame: wf, shutter: 0.6 }))),
    ],
    balconies: [3.6, 6.5, 9.4, 12.3].map((y) => ({ s0: 9.4, s1: 11.8, y, d: 0.8, rail: grn, edge: '#f4f4f0' })),
  });
  // ---- w376977577 (north front, s from the east) ----
  const hn = house(cb, {
    a: [-393.3, 20.5], b: [-399.3, 22.0], ring: [[-393.3, 20.5], [-399.3, 22.0], [-398.4, 25.8], [-392.3, 24.3]],
    eave: 4.4, wall: mats.weathered('#ece0c4'), wallUV: 2.5, plinth: { y: 0.4, c: '#c9c4b8' },
    openings: [
      { kind: 'win', s: 1.6, w: 1.0, y0: 1.0, h: 1.2, col: '#6a5a46', cols: 2, rows: 2, frame: sf },
      { kind: 'door', s: 3.6, w: 0.85, y0: 0.05, h: 2.4, col: '#6a3a22', fill: 'panels', frame: sf },
      { kind: 'win', s: 5.4, w: 0.9, y0: 1.0, h: 1.2, col: '#efefea', cols: 2, rows: 2, frame: sf },
    ],
  });
  cb.box(mats.tiles('#7d7f82', 0.5), hn.F, 0, 0.5, 0, 0.1, hn.g, hn.g + 4.4);
}

const mod: RefModule = {
  name: 'bpi-teofilo-jacinto-40',
  ids: [376977572, 377271878, 376064960, 376064966, 376222502, 376998967, 377324453, 717516800, 1537677037, 376977577],
  build,
};
export default mod;
