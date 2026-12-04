// The peach Art Deco corner block on Rua General Humberto Delgado (OSM 1537677044, "Cantinho dos Cabelos") and its
// neighbour w1537677043 (the dental clinic), the Pharmacon pharmacy (Ramirez w376995189), Rua Almirante Cândido dos
// Reis 1, Rua Dom Pedro V 3, and prédios on Exército, Arriaga and Cândido dos Reis, from Diogo's photos (Street View
// 2026-05 / 2024-09 / 2023-08), on the align.json fronts. Openings in the order the photos show them.
//  - The corner block (1537677044), east front (s from the south): peach over a cream stone base, terracotta pilaster
//    strips: arched doors and windows, big shop windows, the passage at the north end; a projecting band and small
//    balconies above.
//  - w1537677043, east front (s from the south): white: windows; the clinic's glazed entrance up steps at the north end.
//  - Pharmacon (376995189), west front (s from the north): white; the pharmacy's green-framed glass front under its green
//    sign.
//  - Cândido 1 (289698531): cream and orange. West front (s from the north): two white sectional garage doors, a door;
//    windows above. South front (s from the west): a garage door, an orange bay with a strip window.
//  - Dom Pedro V 3 (289703548), east front (s from the south): cream over grey marble: aluminium glazed doors, a small
//    window; a white-railed balcony above.
//  - w376080732, west front (s from the north): white with an ochre lower band over a pale blue dado: a roller window,
//    the dark iron double door.
//  - w376217298, east front (s from the south): white single storey in dark green frames under a vented parapet: a
//    green louvred window, the green door.
//  - w376995276, south front (s from the west): brown mosaic tiles with navy tile panels: roller windows, the white grille
//    door; a navy band above.
//  - w376080719, east front (s from the south): white over a terracotta dado: the grey glazed door, a roller window.
//  - w376217309 "Casa AnnaLuna", west front (s from the north): white under a yellow band: the grey iron door, a roller
//    window.
//  - w376092910, east front (s from the south): cream: an empty shop window, a glazed door, a wood door under a transom.
//  - w376222516, south front (s from the west): white with ochre pilasters and a panelled cornice band, terracotta dado:
//    casements and the green door.
//  - w376222537: a building site: a concrete frame behind white corrugated hoarding.
import * as THREE from 'three';
import { paintMat, textTex, type P } from './kit';
import type { CB } from './kit';
import type { RefModule } from './index';
import { house, insetRing, mats, type Opening } from './facade';

const rep = (t: THREE.Texture) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };

function build(cb: CB) {
  const W = mats.plaster('#f6f6f2'), wf = { c: '#ecebe6', w: 0.08 };
  // ---- the peach corner block (east front, s from the south) ----
  const pf = { c: '#f2ead8', w: 0.14 };
  const oc: Opening[] = [
    { kind: 'door', s: 1.5, w: 1.1, y0: 0.05, h: 2.8, col: '#e8eaea', fill: 'glass', cols: 2, rows: 3, frame: pf, arch: 0.5 },
    { kind: 'win', s: 4.0, w: 2.4, y0: 0.6, h: 2.0, col: '#8e9ca6', cols: 2, rows: 1, frame: pf },
    { kind: 'door', s: 7.0, w: 1.1, y0: 0.05, h: 2.8, col: '#e8eaea', fill: 'glass', cols: 2, rows: 3, frame: pf, arch: 0.5 },
    { kind: 'win', s: 9.4, w: 2.6, y0: 0.6, h: 2.0, col: '#8e9ca6', cols: 2, rows: 1, frame: pf },
    { kind: 'win', s: 12.2, w: 1.1, y0: 0.6, h: 2.2, col: '#8e9ca6', cols: 1, rows: 2, frame: pf, arch: 0.5 },
    { kind: 'door', s: 14.4, w: 1.1, y0: 0.05, h: 2.8, col: '#e8eaea', fill: 'glass', cols: 2, rows: 3, frame: pf, arch: 0.5 },
    { kind: 'win', s: 17.0, w: 2.4, y0: 0.6, h: 2.0, col: '#8e9ca6', cols: 2, rows: 1, frame: pf },
    { kind: 'door2', s: 19.4, w: 1.9, y0: 0.0, h: 3.0, col: '#2c2e30', fill: 'panels', frame: 'none' },
  ];
  for (let s = 1.6; s < 19; s += 3.0) for (const y0 of [4.0, 6.8, 9.6, 12.4]) oc.push({ kind: 'win', s, w: 1.1, y0, h: 1.3, col: '#efefea', frame: wf, shutter: 0.6 });
  const hc = house(cb, {
    a: [-237.0, 196.6], b: [-242.5, 176.8], ring: [[-237.0, 196.6], [-242.5, 176.8], [-253.6, 179.5], [-248.2, 199.6]],
    eave: 15.0, wall: mats.plaster('#f0b890'), plinth: { y: 1.0, c: '#ece2cc', stone: true }, openings: oc,
  });
  for (const s of [5.6, 10.8, 15.8]) cb.box(paintMat('#c8603a', 0.8, 0), hc.F, s - 0.15, s + 0.15, 0, 0.06, hc.g + 1.0, hc.g + 3.2);
  cb.box(paintMat('#f2ead8', 0.8, 0), hc.F, 0, hc.L, 0, 0.7, hc.g + 3.2, hc.g + 3.5);
  for (const s of [4.6, 10.6, 16.6]) for (const y of [6.4, 9.2]) cb.box(paintMat('#ecebe6', 0.8, 0), hc.F, s - 1.0, s + 1.0, 0, 0.6, hc.g + y - 0.2, hc.g + y);
  // ---- w1537677043 (east front, s from the south) ----
  const hd = house(cb, {
    a: [-242.5, 176.8], b: [-245.9, 163.4], ring: [[-242.5, 176.8], [-245.9, 163.4], [-253.4, 165.2], [-252.9, 167.2], [-257.0, 168.2], [-258.1, 163.9], [-269.4, 166.7], [-265.5, 182.4], [-253.6, 179.5]],
    eave: 14.0, wall: W, plinth: { y: 0.6, c: '#d8d4ca', stone: true },
    openings: [
      ...[1.6, 4.4, 7.2].map((s): Opening => ({ kind: 'win', s, w: 1.3, y0: 1.0, h: 1.3, col: '#efefea', frame: wf, shutter: 0.8 })),
      { kind: 'door2', s: 11.8, w: 1.6, y0: 1.0, h: 2.4, col: '#c9d8e0', fill: 'glass', cols: 2, rows: 1, frame: { c: '#d8d8d4', w: 0.06 } },
      ...[1.6, 4.4, 7.2, 10.0, 12.6].flatMap((s) => [4.0, 6.8, 9.6].map((y0): Opening => ({ kind: 'win', s, w: 1.2, y0, h: 1.3, col: '#efefea', frame: wf, shutter: 0.6 }))),
    ],
  });
  for (let i = 0; i < 4; i++) cb.box(paintMat('#e8e4da', 0.6, 0), hd.F, 10.6, 13.0, 0.3 * i, 0.3 * i + 0.3, hd.g, hd.g + 1.0 - i * 0.25);
  cb.box(paintMat('#9a9ea0', 0.4, 0.6), hd.F, 10.5, 10.55, 0, 1.2, hd.g + 1.0, hd.g + 1.9);
  cb.plane(textTex(48, 48, (x) => { x.fillStyle = '#f4f4f2'; x.fillRect(0, 0, 48, 48); x.fillStyle = '#2a6ab8'; x.beginPath(); x.moveTo(12, 10); x.quadraticCurveTo(24, 4, 36, 10); x.lineTo(32, 38); x.lineTo(26, 26); x.lineTo(22, 26); x.lineTo(16, 38); x.closePath(); x.fill(); }), hd.F, 13.2, 0.03, hd.g + 2.6, 0.6, 0.6);
  // ---- Pharmacon (west front, s from the north) ----
  const gr = '#4ac83a';
  const hp = house(cb, {
    a: [-312.3, -43.6], b: [-309.6, -33.5], ring: [[-312.3, -43.6], [-309.6, -33.5], [-296.2, -36.8], [-299.0, -47.0]],
    eave: 12.4, wall: W, plinth: { y: 0.1, c: '#5c6164' },
    openings: [
      { kind: 'win', s: 1.6, w: 1.2, y0: 1.0, h: 1.2, col: '#efefea', frame: wf, shutter: 0.8 },
      { kind: 'win', s: 5.4, w: 2.4, y0: 0.2, h: 2.4, col: '#8e9ca6', cols: 1, rows: 1, frame: { c: gr, w: 0.12 } },
      { kind: 'door', s: 7.4, w: 1.0, y0: 0.05, h: 2.6, col: '#c9d8e0', fill: 'glass', cols: 1, rows: 1, frame: { c: gr, w: 0.12 } },
      { kind: 'win', s: 9.3, w: 2.0, y0: 0.2, h: 2.4, col: '#8e9ca6', cols: 1, rows: 1, frame: { c: gr, w: 0.12 } },
      ...[1.6, 4.6, 7.6].flatMap((s) => [3.8, 6.6, 9.4].map((y0): Opening => ({ kind: 'win', s, w: 1.3, y0, h: 1.3, col: '#efefea', frame: wf, shutter: 0.6 }))),
    ],
  });
  cb.box(paintMat(gr, 0.6, 0), hp.F, 4.0, hp.L, -0.01, 0.12, hp.g + 2.65, hp.g + 3.3);
  cb.plane(textTex(192, 32, (x) => { x.fillStyle = '#1d3a1a'; x.fillRect(0, 0, 192, 32); x.fillStyle = '#ffffff'; x.font = 'bold 20px sans-serif'; x.fillText('pharmacon', 10, 23); x.fillStyle = gr; x.fillRect(150, 8, 16, 16); }), hp.F, 5.6, 0.13, hp.g + 2.97, 2.4, 0.42);
  // ---- Cândido 1 (west front, s from the north; south front, s from the west) ----
  const r531: P[] = [[-15.1, 304.5], [-13.2, 311.7], [-25.0, 314.8], [-26.4, 309.6], [-23.6, 308.9], [-24.2, 306.7], [-22.6, 306.3], [-23.0, 304.6], [-26.3, 305.3], [-25.8, 307.3], [-32.2, 308.9], [-36.9, 310.1], [-37.8, 306.5], [-35.2, 305.8], [-35.8, 303.4], [-38.5, 304.1], [-39.2, 301.3], [-28.6, 298.7], [-23.2, 297.3], [-17.2, 295.9]];
  const cr = mats.plaster('#f2dc98'), org = '#f0a040';
  const w1 = house(cb, {
    a: [-39.2, 301.3], b: [-36.9, 310.1], ring: r531, mass: false, eave: 11.0, wall: cr, plinth: { y: 0.3, c: '#c9b480' },
    openings: [
      ...[2.8, 6.2].map((s): Opening => ({ kind: 'door2', s, w: 2.5, y0: 0.05, h: 2.4, col: '#f2f2ee', fill: 'panels', frame: wf })),
      { kind: 'door', s: 8.4, w: 0.7, y0: 0.05, h: 2.2, col: '#f3f3ef', fill: 'panels', frame: wf },
      ...[2.8, 6.2].flatMap((s) => [4.0, 7.0].map((y0): Opening => ({ kind: 'win', s, w: 1.2, y0, h: 1.2, col: '#2f6a4a', fill: 'louvres', frame: wf }))),
    ],
  });
  const s1 = house(cb, {
    a: [-25.0, 314.8], b: [-13.2, 311.7], ring: r531, mass: false, eave: 11.0, wall: cr, plinth: { y: 0.3, c: '#c9b480' },
    bands: [{ y0: 0.3, y1: 11.0, c: org, s0: 5.4, s1: 12.2 }],
    openings: [
      { kind: 'door2', s: 3.0, w: 2.4, y0: 0.05, h: 2.4, col: '#f2f2ee', fill: 'louvres', frame: wf },
      { kind: 'win', s: 8.6, w: 4.0, y0: 2.6, h: 0.5, col: '#efefea', cols: 6, rows: 1, frame: wf },
      ...[3.0, 8.6].flatMap((s) => [4.2, 7.2].map((y0): Opening => ({ kind: 'win', s, w: 1.2, y0, h: 1.2, col: '#efefea', frame: wf, shutter: 0.6 }))),
    ],
    balconies: [{ s0: 1.8, s1: 4.2, y: 3.8, d: 0.7, rail: '#f2f2ee', edge: '#ecebe6' }],
  });
  for (const h of [w1, s1]) for (let s = 0.3; s < h.L - 0.2; s += 0.6) cb.geo(paintMat('#f6f6f2', 0.8, 0), new THREE.CylinderGeometry(0.28, 0.28, 0.15, 10, 1, false, 0, Math.PI).rotateX(Math.PI / 2).rotateZ(Math.PI / 2), h.F, s, 0.07, h.g + 11.0);
  cb.mass(paintMat('#f2dc98', 0.9, 0), insetRing(r531, 0.3), w1.g - 0.5, w1.g + 11.0);
  // ---- Dom Pedro V 3 (east front, s from the south) ----
  house(cb, {
    a: [-45.9, 307.4], b: [-47.4, 301.7], ring: [[-45.9, 307.4], [-47.4, 301.7], [-50.5, 302.5], [-51.2, 299.7], [-48.2, 298.9], [-48.5, 297.7], [-56.8, 299.7], [-58.1, 300.1], [-55.5, 310.0], [-54.3, 309.7]],
    eave: 11.6, wall: mats.plaster('#f2e8d0'), plinth: { y: 0.6, c: '#a9adb0', stone: true },
    openings: [
      { kind: 'door', s: 1.0, w: 1.0, y0: 0.05, h: 2.5, col: '#d8dcde', fill: 'glass', cols: 1, rows: 2, frame: { c: '#c9ccce', w: 0.08 } },
      { kind: 'door2', s: 3.0, w: 1.4, y0: 0.05, h: 2.5, col: '#d8dcde', fill: 'glass', cols: 2, rows: 3, frame: { c: '#c9ccce', w: 0.08 } },
      { kind: 'win', s: 4.9, w: 0.6, y0: 1.2, h: 0.9, col: '#efefea', frame: wf },
      ...[1.4, 4.2].flatMap((s) => [3.8, 6.6, 9.4].map((y0): Opening => ({ kind: 'french', s, w: 1.1, y0, h: 2.0, col: '#efefea', frame: wf, shutter: 0.5 }))),
    ],
    balconies: [3.6, 6.4, 9.2].map((y) => ({ s0: 0.2, s1: 5.6, y, d: 0.9, rail: '#f2f2ee', edge: '#ecebe6' })),
  });
  // ---- w376080732 (west front, s from the north) ----
  house(cb, {
    a: [-242.7, -195.5], b: [-241.3, -190.7], ring: [[-242.7, -195.5], [-241.3, -190.7], [-231.8, -193.2], [-232.4, -195.5], [-230.7, -196.0], [-231.3, -198.5], [-235.1, -197.5]],
    eave: 3.6, parapet: 3.9, wall: W, base: { y: 2.6, m: mats.plaster('#e8c070') }, plinth: { y: 0.4, c: '#a8d0e0' }, cornice: '#ecebe6',
    openings: [
      { kind: 'win', s: 1.4, w: 1.1, y0: 0.9, h: 1.1, col: '#efefea', frame: { c: '#f2f2ee', w: 0.14 }, shutter: 0.9 },
      { kind: 'door2', s: 3.6, w: 1.1, y0: 0.05, h: 2.4, col: '#2c2a28', fill: 'iron', frame: wf },
    ],
  });
  // ---- w376217298 (east front, s from the south) ----
  const dg = '#3a5a3a';
  const h298 = house(cb, {
    a: [-138.1, -267.6], b: [-139.6, -273.6], ring: [[-138.1, -267.6], [-139.6, -273.6], [-146.2, -271.9], [-149.0, -271.2], [-147.6, -265.3]],
    eave: 3.6, parapet: 4.3, wall: W, plinth: { y: 0.4, c: '#c9c4b8' }, cornice: dg,
    bands: [{ y0: 0, y1: 4.3, c: dg, s0: 0, s1: 0.3 }, { y0: 0, y1: 4.3, c: dg, s0: 5.9, s1: 6.2 }, { y0: 3.0, y1: 3.2, c: dg, p: 0.04 }],
    openings: [
      { kind: 'win', s: 2.2, w: 1.1, y0: 1.0, h: 1.2, col: dg, fill: 'louvres', frame: { c: dg, w: 0.08 } },
      { kind: 'door', s: 4.3, w: 0.8, y0: 0.05, h: 2.3, col: dg, fill: 'panels', frame: { c: dg, w: 0.08 } },
    ],
  });
  for (let s = 1.0; s < 5.4; s += 0.7) cb.box(paintMat('#3a3c3e', 0.9, 0), h298.F, s, s + 0.22, -0.2, -0.19, h298.g + 3.75, h298.g + 3.95);
  // ---- w376995276 (south front, s from the west) ----
  const mosaic = new THREE.MeshStandardMaterial({ roughness: 0.45, map: rep(textTex(16, 16, (x) => { x.fillStyle = '#a85a32'; x.fillRect(0, 0, 16, 16); x.fillStyle = '#c0703e'; x.fillRect(0, 0, 7, 7); x.fillRect(8, 8, 7, 7); })) });
  cb.b.setUV(mosaic, 0.12);
  const navy = '#1f2a6a';
  house(cb, {
    a: [-296.9, -79.7], b: [-287.5, -82.2], ring: [[-296.9, -79.7], [-287.5, -82.2], [-290.6, -94.5], [-300.2, -92.0]],
    eave: 12.0, wall: W, base: { y: 3.0, m: mosaic, uv: 0.12 }, plinth: { y: 0.9, c: navy },
    bands: [{ y0: 3.0, y1: 3.3, c: navy, p: 0.03 }, { y0: 0.9, y1: 3.0, c: navy, s0: 0, s1: 0.8 }],
    openings: [
      ...[1.6, 4.8].map((s): Opening => ({ kind: 'win', s, w: 1.4, y0: 1.0, h: 1.3, col: '#efefea', frame: wf, shutter: 0.9 })),
      { kind: 'door', s: 8.6, w: 0.85, y0: 0.05, h: 2.4, col: '#f3f3ef', fill: 'iron', frame: wf },
      ...[1.6, 4.8, 8.0].flatMap((s) => [3.8, 6.6, 9.4].map((y0): Opening => ({ kind: 'win', s, w: 1.3, y0, h: 1.3, col: '#efefea', frame: wf, shutter: 0.6 }))),
    ],
  });
  // ---- w376080719 (east front, s from the south) ----
  house(cb, {
    a: [-220.4, -206.8], b: [-221.7, -211.6], ring: [[-220.4, -206.8], [-221.7, -211.6], [-227.2, -210.3], [-227.1, -209.9], [-231.5, -208.7], [-230.3, -204.1], [-227.9, -204.7]],
    eave: 3.6, parapet: 4.0, wall: W, plinth: { y: 0.7, c: '#c8705a' }, cornice: '#ecebe6',
    openings: [
      { kind: 'door', s: 1.0, w: 0.8, y0: 0.05, h: 2.3, col: '#9a9ea0', fill: 'glass', cols: 1, rows: 3, frame: wf },
      { kind: 'win', s: 3.4, w: 1.1, y0: 1.0, h: 1.2, col: '#efefea', frame: wf, shutter: 0.9 },
    ],
  });
  // ---- w376217309 "Casa AnnaLuna" (west front, s from the north) ----
  const h309 = house(cb, {
    a: [-161.7, -266.0], b: [-160.7, -262.3], ring: [[-161.7, -266.0], [-160.7, -262.3], [-150.9, -264.7], [-151.8, -268.4]],
    eave: 3.8, wall: W, plinth: { y: 0.6, c: '#7d858a', stone: true }, cornice: '#e8c040',
    openings: [
      { kind: 'door', s: 1.2, w: 0.85, y0: 0.05, h: 2.4, col: '#7d8386', fill: 'iron', frame: wf },
      { kind: 'win', s: 3.0, w: 0.9, y0: 1.0, h: 1.2, col: '#efefea', frame: wf, shutter: 0.9 },
    ],
  });
  cb.plane(textTex(160, 32, (x) => { x.clearRect(0, 0, 160, 32); x.fillStyle = '#6aa8d8'; x.font = 'italic 22px serif'; x.fillText('Casa AnnaLuna', 8, 24); }), h309.F, 2.2, 0.02, h309.g + 3.2, 1.9, 0.4, { transparent: true });
  // ---- w376092910 (east front, s from the south) ----
  house(cb, {
    a: [-15.2, -303.5], b: [-19.4, -319.5], ring: [[-15.2, -303.5], [-19.4, -319.5], [-32.0, -316.3], [-28.2, -302.4], [-25.4, -303.1], [-24.8, -300.8]],
    eave: 11.8, wall: mats.plaster('#f2ead8'), plinth: { y: 0.4, c: '#c9c4b8' },
    openings: [
      { kind: 'win', s: 3.5, w: 3.0, y0: 0.3, h: 2.3, col: '#5a7ab8', cols: 2, rows: 1, frame: { c: '#2c2e30', w: 0.08 } },
      { kind: 'door', s: 5.6, w: 0.9, y0: 0.05, h: 2.5, col: '#2c2e30', fill: 'glass', cols: 1, rows: 1, frame: { c: '#2c2e30', w: 0.06 } },
      { kind: 'door', s: 8.0, w: 0.9, y0: 0.05, h: 2.4, col: '#8a4a2a', fill: 'panels', frame: wf },
      { kind: 'win', s: 8.0, w: 0.9, y0: 2.6, h: 0.4, col: '#efefea', frame: wf },
      ...[1.0, 11.0, 13.8].map((s): Opening => ({ kind: 'win', s, w: 1.2, y0: 1.0, h: 1.2, col: '#efefea', frame: wf, shutter: 0.8 })),
      ...[2.0, 5.0, 8.0, 11.0, 14.0].flatMap((s) => [3.8, 6.6, 9.4].map((y0): Opening => ({ kind: 'win', s, w: 1.3, y0, h: 1.3, col: '#efefea', frame: wf, shutter: 0.6 }))),
    ],
  });
  // ---- w376222516 (south front, s from the west) ----
  const och = '#e8c060', sf = { c: '#e2d8c4', w: 0.16, stone: true };
  const h516 = house(cb, {
    a: [-270.4, -149.1], b: [-259.1, -152.1], ring: [[-270.4, -149.1], [-259.1, -152.1], [-262.0, -162.8], [-270.8, -160.4], [-268.9, -153.7], [-271.5, -153.0]],
    eave: 4.0, parapet: 4.8, wall: W, plinth: { y: 0.5, c: '#c8705a' }, cornice: och,
    bands: [{ y0: 0, y1: 4.8, c: och, s0: 4.4, s1: 4.7 }, { y0: 0, y1: 4.8, c: och, s0: 11.4, s1: 11.7 }],
    openings: [
      { kind: 'win', s: 2.2, w: 0.9, y0: 1.0, h: 1.3, col: '#efefea', cols: 2, rows: 3, frame: sf },
      { kind: 'door', s: 6.0, w: 0.85, y0: 0.05, h: 2.5, col: '#2f6a4a', fill: 'panels', frame: sf },
      ...[8.0, 10.0].map((s): Opening => ({ kind: 'win', s, w: 0.9, y0: 1.0, h: 1.3, col: '#efefea', cols: 2, rows: 3, frame: sf })),
    ],
  });
  for (const s of [6.0, 9.0]) cb.box(paintMat('#ecdcb0', 0.8, 0), h516.F, s - 1.0, s + 1.0, 0, 0.06, h516.g + 4.1, h516.g + 4.6);
  // ---- w376222537: building site (north front, s from the east) ----
  const h537 = house(cb, {
    a: [-270.7, -141.2], b: [-281.4, -137.5], ring: [[-270.7, -141.2], [-281.4, -137.5], [-281.4, -136.9], [-279.4, -128.8], [-268.2, -131.6]],
    eave: 7.0, wall: mats.weathered('#9a9690'), wallUV: 3, plinth: { y: 0.1, c: '#8a8680' }, roof: false,
    openings: [2.6, 6.0, 9.2].flatMap((s) => [0.4, 3.6].map((y0): Opening => ({ kind: 'win', s, w: 2.6, y0, h: 2.8, col: '#2c2e30', fill: 'panels', frame: 'none' }))),
  });
  const conc = paintMat('#b8b6b0', 0.95, 0);
  for (const y of [3.3, 7.0]) cb.box(conc, h537.F, 0, h537.L, -0.05, 0.3, h537.g + y - 0.3, h537.g + y);
  const corr = new THREE.MeshStandardMaterial({ roughness: 0.5, metalness: 0.3, side: THREE.DoubleSide, map: rep(textTex(16, 64, (x) => { const g = x.createLinearGradient(0, 0, 0, 8); g.addColorStop(0, '#f4f4f2'); g.addColorStop(0.5, '#c9cbcc'); g.addColorStop(1, '#f4f4f2'); x.fillStyle = g; for (let y = 0; y < 64; y += 8) x.fillRect(0, y, 16, 8); })) });
  cb.b.setUV(corr, 1.0);
  cb.box(corr, h537.F, 0, h537.L, 1.2, 1.26, h537.g, h537.g + 2.2);
  cb.solid(h537.F, 0, h537.L, 1.15, 1.3, h537.g, h537.g + 2.2);
}

const mod: RefModule = {
  name: 'cantinho-cabelos-pharmacon',
  ids: [1537677044, 1537677043, 376995189, 289698531, 289703548, 376080732, 376217298, 376995276, 376080719, 376217309, 376092910, 376222516, 376222537],
  build,
};
export default mod;
