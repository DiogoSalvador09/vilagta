// Rua Doutor Teófilo Braga 90 (the big corner block over shops, w376967472), the Egas Moniz house with pointed arches
// (w377956927), Rua Almirante Cândido dos Reis 11 / 12, the Arriaga prédios w376064940 / w377956931, the Exército
// houses 48 and prédios w376064949 / w376254821, Rua Jacinto José de Andrade 34 / 43, Avenida da República 37 (Edifício
// Várzea) and Rua João de Deus 9, from Diogo's photos (Street View 2026-05), on the align.json fronts. Openings in the
// order the photos show them.
//  - Teófilo Braga 90 (376967472), east and south fronts: dark grey tiles below: big shop windows under louvred vents,
//    the white grille entrance up a few steps; six cream floors with white-railed balconies above.
//  - w377956927, south front (s from the west): white: pointed-arch windows and the pointed double door behind white
//    iron lattices.
//  - Cândido dos Reis 11 / 12 (717516796 / 717516795), south fronts (s from the west): white tiles or a sage dado below:
//    a white garage door, roller windows, casements with green X rails; cream floors with railed balconies above.
//  - w376064940, west front (s from the north): white over grey with cream frames: roller windows, the recessed entrance;
//    cream balcony slabs with green X rails above.
//  - w377956931, east front (s from the south): white with yellow corners under a tile roof: a grilled window, the white
//    door.
//  - w376064949, east front (s from the south): a derelict ochre wall: the big grey herringbone double door in a moulded
//    frame.
//  - w376254821, east front (s from the south): dark tiles: the brown glazed door, a brown-framed window; a geometric
//    balcony rail above.
//  - Exército 48 (376071562), south front (s from the west): blue mosaic: the barber's glazed door, a shop window, the
//    green door; white floors above.
//  - Jacinto 34 (377174341), west front (s from the north): a white single storey under a tile roof: casements, a grilled
//    window, the grille door.
//  - Jacinto 43 (377168838), east front (s from the south): white: the arched porch with its wrought gate and brown door,
//    a brown louvred window; a black-railed balcony above.
//  - República 37 (285870794), south front (s from the west): cream stone tiles: dark-framed windows, the dark glazed
//    entrance under the EDIFÍCIO VÁRZEA plaque.
//  - João de Deus 9 (377271872), south front (s from the west): pink above beige stone tiles: roller windows in stone
//    frames.
import * as THREE from 'three';
import { paintMat, rangeRoof, textTex, type P } from './kit';
import type { CB } from './kit';
import type { RefModule } from './index';
import { house, insetRing, mats, type Opening } from './facade';

function build(cb: CB) {
  const W = mats.plaster('#f6f6f2'), wf = { c: '#ecebe6', w: 0.08 }, dk = { c: '#2a2c2e', w: 0.06 };
  const sf = { c: '#e2d8c4', w: 0.2, stone: true }, gr = '#2f6a4a';
  // ---- Teófilo Braga 90 (east + south fronts) ----
  const r90: P[] = [[-430.4, 67.9], [-431.8, 62.5], [-423.0, 60.2], [-426.3, 46.9], [-420.9, 45.6], [-412.1, 43.3], [-404.5, 70.4], [-405.6, 72.1], [-427.6, 78.1]];
  const dg = mats.tiles('#3a3e44', 0.6), cr = mats.plaster('#f2e8cc');
  const shopFront = (a: P, b: P, shops: number[], door?: number) => {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const o: Opening[] = [];
    for (const s of shops) o.push({ kind: 'win', s, w: 3.8, y0: 0.3, h: 2.0, col: '#c9d0d4', cols: 2, rows: 1, frame: dk }, { kind: 'win', s, w: 3.8, y0: 2.4, h: 0.5, col: '#c9ccce', fill: 'louvres', frame: dk });
    if (door !== undefined) o.push({ kind: 'door', s: door, w: 1.0, y0: 0.6, h: 2.4, col: '#f3f3ef', fill: 'iron', frame: wf });
    for (let s = 2.0; s < L - 1.0; s += 3.4) for (const y0 of [3.9, 6.8, 9.7, 12.6, 15.5]) o.push({ kind: 'french', s, w: 1.3, y0, h: 2.0, col: '#efefea', frame: wf, shutter: 0.5 });
    const h = house(cb, { a, b, ring: r90, mass: false, eave: 18.4, wall: cr, base: { y: 3.0, m: dg, uv: 0.6 }, plinth: { y: 0.05, c: '#2a2c2e' }, openings: o, balconies: [3.6, 6.5, 9.4, 12.3, 15.2].flatMap((y) => { const out = []; for (let s = 2.0; s < L - 1.0; s += 6.8) out.push({ s0: s - 1.2, s1: s + 1.2, y, d: 0.8, rail: '#f2f2ee', edge: '#ecebe6' }); return out; }) });
    if (door !== undefined) for (let k = 0; k < 3; k++) cb.box(paintMat('#c9c6be', 0.8, 0), h.F, door - 0.7, door + 0.7, 0, 0.9 - k * 0.3, h.g, h.g + 0.2 + k * 0.2);
    return h;
  };
  const h90 = shopFront([-404.5, 70.4], [-412.1, 43.3], [6.0, 11.0, 16.0, 21.0, 25.6], 2.0);
  shopFront([-427.6, 78.1], [-405.6, 72.1], [2.4, 7.0, 11.6, 16.2, 20.6]);
  cb.mass(paintMat('#f2e8cc', 0.9, 0), insetRing(r90, 0.3), h90.g - 0.5, h90.g + 18.4);
  // ---- w377956927 (south front, s from the west): pointed arches ----
  const lat = new THREE.MeshStandardMaterial({ roughness: 0.6, transparent: true, alphaTest: 0.5, map: (() => { const t = textTex(32, 32, (x) => { x.clearRect(0, 0, 32, 32); x.strokeStyle = '#f2f2ee'; x.lineWidth = 2; for (let i = -32; i < 64; i += 8) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i + 32, 32); x.stroke(); x.beginPath(); x.moveTo(i + 32, 0); x.lineTo(i, 32); x.stroke(); } }); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; })() });
  cb.b.setUV(lat, 0.9);
  const hg = house(cb, {
    a: [-425.8, 19.0], b: [-418.0, 16.9], ring: [[-425.8, 19.0], [-418.0, 16.9], [-421.4, 3.3], [-426.1, 4.4], [-425.8, 5.5], [-429.1, 6.4]],
    eave: 4.4, wall: W, plinth: { y: 0.2, c: '#d6d3cb' }, cornice: '#ecebe6',
    openings: [
      { kind: 'win', s: 1.8, w: 1.2, y0: 0.9, h: 1.6, col: '#3a3c3e', cols: 1, rows: 1, frame: { c: '#f2f2ee', w: 0.1 }, arch: 0.7 },
      { kind: 'door2', s: 4.2, w: 1.6, y0: 0.05, h: 2.4, col: '#3a3c3e', fill: 'glass', cols: 2, rows: 1, frame: { c: '#f2f2ee', w: 0.12 }, arch: 0.9 },
      { kind: 'win', s: 6.6, w: 0.9, y0: 1.0, h: 1.4, col: '#3a3c3e', cols: 1, rows: 1, frame: { c: '#f2f2ee', w: 0.1 }, arch: 0.6 },
    ],
  });
  for (const [s, w, y0, h] of [[1.8, 1.2, 0.9, 2.3], [4.2, 1.6, 0.05, 3.2], [6.6, 0.9, 1.0, 2.0]]) cb.box(lat, hg.F, s - w / 2, s + w / 2, 0.02, 0.05, hg.g + y0, hg.g + y0 + h);
  // ---- Cândido dos Reis 11 / 12 (south fronts, s from the west) ----
  const cand = (a: P, b: P, ring: P[], sage: boolean, garage?: number) => {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const o: Opening[] = [];
    if (garage !== undefined) o.push({ kind: 'door2', s: garage, w: 2.6, y0: 0.05, h: 2.4, col: '#f2f2ee', fill: 'louvres', frame: wf });
    for (let s = 2.0; s < L - 0.8; s += 3.2) { if (garage !== undefined && Math.abs(s - garage) < 2.0) continue; o.push(sage ? { kind: 'win', s, w: 1.5, y0: 0.8, h: 1.6, col: '#efefea', cols: 3, rows: 2, frame: wf } : { kind: 'win', s, w: 1.4, y0: 1.2, h: 1.2, col: '#efefea', frame: wf, shutter: 0.8 }); }
    for (let s = 2.0; s < L - 0.8; s += 3.2) for (const y0 of [3.9, 6.8, 9.7, 12.6]) o.push({ kind: 'french', s, w: 1.3, y0, h: 2.0, col: '#efefea', frame: wf, shutter: 0.5 });
    const h = house(cb, { a, b, ring, eave: 15.2, wall: mats.plaster('#f2e4c0'), base: { y: sage ? 1.0 : 3.0, m: sage ? mats.plaster('#c8d4b0') : mats.tiles('#eceae4', 0.6) }, plinth: { y: 0.05, c: '#c9c6be' }, openings: o,
      balconies: [3.6, 6.5, 9.4, 12.3].flatMap((y) => [[0.8, 5.6], [7.2, 12.0], [13.6, 18.4]].map(([s0, s1]) => ({ s0, s1, y, d: 0.9, rail: sage ? gr : '#f2f2ee', edge: '#f2f2ee' }))) });
    if (sage) for (let s = 2.0; s < L - 0.8; s += 3.2) for (const k of [0, 1]) { const x = new THREE.BoxGeometry(1.5, 0.04, 0.04); x.rotateZ(k ? 0.4 : -0.4); cb.geo(paintMat(gr, 0.6, 0), x, h.F, s, 0.06, h.g + 1.15); }
  };
  cand([46.3, 430.1], [65.0, 424.7], [[46.3, 430.1], [65.0, 424.7], [61.3, 411.7], [42.5, 416.7]], false, 1.6);
  cand([28.2, 435.3], [46.3, 430.1], [[28.2, 435.3], [46.3, 430.1], [42.5, 416.7], [24.4, 421.5]], true);
  // ---- w376064940 (west front, s from the north) ----
  const cfr = { c: '#e8d098', w: 0.24 };
  const h940 = house(cb, {
    a: [-425.9, -83.0], b: [-421.3, -66.1], ring: [[-425.9, -83.0], [-421.3, -66.1], [-413.5, -68.2], [-417.9, -85.0]],
    eave: 16.4, wall: W, plinth: { y: 0.6, c: '#7d858a', stone: true },
    openings: [
      ...[2.0, 4.6, 7.2, 13.4, 16.0].map((s): Opening => ({ kind: 'win', s, w: 1.4, y0: 1.0, h: 1.3, col: '#efefea', frame: cfr, shutter: 0.9 })),
      { kind: 'door', s: 10.2, w: 1.4, y0: 0.05, h: 2.6, col: '#c9d0d4', fill: 'glass', cols: 2, rows: 3, frame: { c: '#e8d098', w: 0.35 } },
      ...[2.0, 5.4, 8.8, 12.2, 15.6].flatMap((s) => [3.9, 6.8, 9.7, 12.6].map((y0): Opening => ({ kind: 'french', s, w: 1.3, y0, h: 2.0, col: '#efefea', frame: wf, shutter: 0.5 }))),
    ],
  });
  for (const y of [3.6, 6.5, 9.4, 12.3]) for (const s of [5.4, 12.2]) { cb.box(paintMat('#ecd8a8', 0.8, 0), h940.F, s - 1.4, s + 1.4, 0, 0.9, h940.g + y, h940.g + y + 0.5); for (const k of [0, 1]) { const x = new THREE.BoxGeometry(2.6, 0.04, 0.04); x.rotateZ(k ? 0.3 : -0.3); cb.geo(paintMat(gr, 0.6, 0), x, h940.F, s, 0.88, h940.g + y + 0.85); } }
  // ---- w377956931 (east front, s from the south) ----
  const yl = '#e8c050';
  const h931 = house(cb, {
    a: [-423.8, -6.1], b: [-424.6, -9.6], ring: [[-423.8, -6.1], [-424.6, -9.6], [-429.8, -8.3], [-429.0, -4.9]],
    eave: 3.2, wall: W, plinth: { y: 0.3, c: yl }, roof: false,
    bands: [{ y0: 0, y1: 3.2, c: yl, s0: 0, s1: 0.2 }, { y0: 0, y1: 3.2, c: yl, s0: 3.4, s1: 3.6 }],
    openings: [
      { kind: 'win', s: 1.0, w: 0.8, y0: 1.0, h: 1.1, col: '#efefea', fill: 'iron', frame: { c: '#f2f2ee', w: 0.1 } },
      { kind: 'door', s: 2.5, w: 0.8, y0: 0.05, h: 2.3, col: '#f3f3ef', fill: 'panels', frame: { c: yl, w: 0.14 } },
    ],
  });
  rangeRoof(cb, h931.F, h931.L, 5.2, h931.g + 3.2, 1.3, 0.35, '#c8703a');
  // ---- w376064949 (east front, s from the south): derelict ----
  const h949 = house(cb, {
    a: [-387.3, -142.6], b: [-389.6, -152.1], ring: [[-387.3, -142.6], [-389.6, -152.1], [-413.1, -145.8], [-410.8, -136.5], [-399.3, -139.5]],
    eave: 6.0, wall: mats.weathered('#e0c890'), wallUV: 3, plinth: { y: 0.3, c: '#b8a070' },
    openings: [{ kind: 'door2', s: 5.0, w: 3.2, y0: 0.05, h: 3.4, col: '#c8ccce', fill: 'panels', frame: { c: '#d8c8a0', w: 0.3 } }],
  });
  cb.box(paintMat('#d8c8a0', 0.9, 0), h949.F, 2.8, 7.2, 0, 0.15, h949.g + 3.5, h949.g + 3.8);
  // ---- w376254821 (east front, s from the south) ----
  const brn = { c: '#6a4228', w: 0.08 };
  const h821 = house(cb, {
    a: [-363.5, -208.8], b: [-364.7, -213.5], ring: [[-363.5, -208.8], [-364.7, -213.5], [-376.4, -210.3], [-375.1, -205.8]],
    eave: 12.6, wall: W, base: { y: 3.0, m: mats.tiles('#3a3c40', 0.4) }, plinth: { y: 0.05, c: '#2a2c2e' },
    openings: [
      { kind: 'door', s: 1.2, w: 0.9, y0: 0.05, h: 2.5, col: '#6a4228', fill: 'glass', cols: 1, rows: 3, frame: brn },
      { kind: 'win', s: 3.4, w: 1.8, y0: 0.4, h: 2.1, col: '#c9ccce', cols: 2, rows: 1, frame: brn },
      ...[1.4, 3.6].flatMap((s) => [3.9, 6.8, 9.6].map((y0): Opening => ({ kind: 'french', s, w: 1.2, y0, h: 2.0, col: '#efefea', frame: wf, shutter: 0.5 }))),
    ],
    balconies: [3.6, 6.5, 9.3].map((y) => ({ s0: 0, s1: 4.9, y, d: 0.9, rail: '#5a5e62', edge: '#f2f2ee' })),
  });
  void h821;
  // ---- Exército 48 (south front, s from the west) ----
  const bm = mats.tiles('#6a9ab8', 0.08);
  cb.b.setUV(bm, 0.08);
  const h48 = house(cb, {
    a: [-387.1, -187.5], b: [-376.8, -190.3], ring: [[-387.1, -187.5], [-376.8, -190.3], [-377.3, -192.1], [-375.7, -192.6], [-375.5, -196.9], [-388.6, -193.4]],
    eave: 10.4, wall: W, base: { y: 3.0, m: bm, uv: 0.08 }, plinth: { y: 0.05, c: '#3a5a7a' },
    // (the barber's door and window from the closer 2026-05 photos of w376071563 / w376254801)
    openings: [
      { kind: 'door', s: 1.15, w: 0.85, y0: 0.05, h: 2.45, col: '#f0f0ec', fill: 'glass', cols: 1, rows: 1, frame: wf },
      { kind: 'win', s: 3.1, w: 2.5, y0: 0.55, h: 1.95, col: '#e8eaea', cols: 1, rows: 1, frame: wf },
      { kind: 'door', s: 5.0, w: 1.05, y0: 0.05, h: 2.45, col: '#f0f0ec', fill: 'glass', cols: 1, rows: 2, frame: wf },
      { kind: 'win', s: 7.2, w: 1.8, y0: 0.55, h: 1.95, col: '#3a3c40', cols: 1, rows: 1, frame: wf },
      { kind: 'door', s: 8.95, w: 0.9, y0: 0.05, h: 2.4, col: gr, fill: 'glass', cols: 1, rows: 3, frame: wf },
      ...[1.8, 5.0, 8.4].flatMap((s) => [4.0, 6.9].map((y0): Opening => ({ kind: 'win', s, w: 1.3, y0, h: 1.3, col: '#efefea', frame: wf, shutter: 0.6 }))),
    ],
  });
  // the blue ledge over the shop fronts and the BARBER SHOP fascia
  cb.box(bm, h48.F, 0, 6.1, -0.01, 0.35, h48.g + 2.75, h48.g + 2.9);
  cb.plane(textTex(512, 64, (x) => {
    x.fillStyle = '#f4f4f1'; x.fillRect(0, 0, 512, 64); x.fillStyle = '#4a4c50'; x.font = '38px serif';
    x.fillText('BARBER', 120, 48); x.fillText('SHOP', 316, 48); x.beginPath(); x.arc(276, 30, 14, 0, 7); x.fill();
  }), h48.F, 3.0, 0.04, h48.g + 3.2, 5.4, 0.62);
  // ---- Jacinto 34 (west front, s from the north) ----
  const h34 = house(cb, {
    a: [-74.8, 416.1], b: [-72.3, 425.3], ring: [[-74.8, 416.1], [-72.3, 425.3], [-64.7, 423.3], [-67.1, 414.0]],
    eave: 3.4, wall: W, plinth: { y: 0.4, c: '#d6d3cb' }, roof: false,
    openings: [
      ...[1.8, 3.4].map((s): Opening => ({ kind: 'win', s, w: 0.9, y0: 1.0, h: 1.2, col: '#efefea', cols: 2, rows: 2, frame: { c: '#f2f2ee', w: 0.12 } })),
      { kind: 'win', s: 6.0, w: 0.8, y0: 1.0, h: 1.2, col: '#efefea', fill: 'iron', frame: { c: '#f2f2ee', w: 0.12 } },
      { kind: 'door', s: 8.0, w: 0.85, y0: 0.05, h: 2.3, col: '#f3f3ef', fill: 'iron', frame: { c: '#f2f2ee', w: 0.12 } },
    ],
  });
  rangeRoof(cb, h34.F, h34.L, 7.6, h34.g + 3.4, 1.6, 0.35, '#c8703a');
  // ---- Jacinto 43 (east front, s from the south) ----
  const h43 = house(cb, {
    a: [-84.4, 419.7], b: [-86.3, 412.4], ring: [[-84.4, 419.7], [-86.3, 412.4], [-92.8, 414.2], [-92.2, 416.5], [-94.7, 417.2], [-95.3, 414.9], [-95.8, 415.0], [-93.9, 422.3]],
    eave: 10.2, wall: W, plinth: { y: 0.5, c: '#d8d0c0', stone: true },
    openings: [
      { kind: 'door2', s: 3.4, w: 2.6, y0: 0.05, h: 2.6, col: '#d8d6cf', fill: 'panels', frame: 'none', arch: 0.6 },
      { kind: 'win', s: 6.2, w: 1.4, y0: 0.9, h: 1.4, col: '#5a3a22', fill: 'louvres', frame: wf },
      ...[2.4, 5.6].flatMap((s) => [3.9, 6.8].map((y0): Opening => ({ kind: 'french', s, w: 1.3, y0, h: 2.0, col: '#efefea', frame: wf, shutter: 0.5 }))),
    ],
    balconies: [3.6, 6.5].map((y) => ({ s0: 0.6, s1: 7.0, y, d: 1.0, rail: '#1d1e20', edge: '#f2f2ee' })),
  });
  cb.box(paintMat('#5a3a22', 0.8, 0), h43.F, 3.0, 3.8, -0.1, -0.05, h43.g + 0.05, h43.g + 2.2);
  cb.box(paintMat('#1d1e20', 0.5, 0.3), h43.F, 2.4, 4.4, 0.04, 0.08, h43.g + 0.05, h43.g + 1.2);
  // ---- República 37: Edifício Várzea (south front, s from the west) ----
  const ct = mats.tiles('#e8dcc4', 0.6);
  const o794: Opening[] = [{ kind: 'door2', s: 14.6, w: 1.6, y0: 0.05, h: 2.8, col: '#3a4046', fill: 'glass', cols: 2, rows: 2, frame: dk }];
  for (let s = 2.4; s < 21; s += 3.0) { if (Math.abs(s - 14.6) > 1.4) o794.push({ kind: 'win', s, w: 1.8, y0: 0.8, h: 1.4, col: '#c9d0d4', cols: 2, rows: 1, frame: dk }); for (const y0 of [3.9, 6.8, 9.7, 12.6, 15.4]) o794.push({ kind: 'win', s, w: 1.8, y0, h: 1.4, col: '#c9d0d4', cols: 2, rows: 1, frame: dk }); }
  const hv = house(cb, {
    a: [181.4, 394.0], b: [202.6, 388.4], ring: [[181.4, 394.0], [202.6, 388.4], [197.7, 369.2], [176.3, 374.7]],
    eave: 18.0, wall: ct, wallUV: 0.6, plinth: { y: 0.05, c: '#b8ac98' }, openings: o794,
  });
  cb.plane(textTex(256, 96, (x) => { x.fillStyle = '#ece4d0'; x.fillRect(0, 0, 256, 96); x.fillStyle = '#3a3c3e'; x.font = '20px serif'; x.textAlign = 'center'; x.fillText('EDIFÍCIO', 128, 36); x.font = 'bold 38px serif'; x.fillText('VÁRZEA', 128, 78); }), hv.F, 12.4, 0.04, hv.g + 2.6, 1.2, 0.45);
  // ---- João de Deus 9 (south front, s from the west) ----
  house(cb, {
    a: [-135.4, 414.6], b: [-123.3, 411.5], ring: [[-135.4, 414.6], [-123.3, 411.5], [-126.8, 397.9], [-137.5, 400.7], [-136.8, 403.6], [-138.0, 403.9]],
    eave: 14.8, wall: mats.plaster('#f0c0b0'), base: { y: 3.0, m: mats.tiles('#e0d2b8', 0.9) }, plinth: { y: 0.3, c: '#c8bca4' },
    openings: [
      ...[2.0, 5.6, 9.2].map((s): Opening => ({ kind: 'win', s, w: 1.4, y0: 1.0, h: 1.3, col: '#efefea', frame: sf, shutter: 0.85 })),
      { kind: 'door', s: 11.4, w: 0.9, y0: 0.05, h: 2.5, col: '#f3f3ef', fill: 'glass', cols: 1, rows: 2, frame: { c: gr, w: 0.08 } },
      ...[2.0, 5.6, 9.2, 11.6].flatMap((s) => [4.0, 6.9, 9.8, 12.6].map((y0): Opening => ({ kind: 'win', s, w: 1.3, y0, h: 1.3, col: '#efefea', frame: sf, shutter: 0.6 }))),
    ],
  });
}

const mod: RefModule = {
  name: 'teofilo-90-gothic-arches',
  ids: [376967472, 377956927, 717516796, 717516795, 376064940, 377956931, 376064949, 376254821, 376071562, 377174341, 377168838, 285870794, 377271872, 376967473, 376967474, 376071563],
  build,
};
export default mod;
