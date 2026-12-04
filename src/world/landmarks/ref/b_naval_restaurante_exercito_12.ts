// The Naval do Guadiana restaurant (OSM 264642925), Rua do Exército 12 / 12-A, Rua Jornal do Algarve 12, Rua General
// Humberto Delgado w377478567, Rua Almirante Cândido dos Reis 16 / 151, Rua Dom Pedro V 16 and prédios on Arriaga,
// José Guimarães and Exército, from Diogo's photos (Street View 2026-05), on the align.json fronts. Photo order.
//  - Naval do Guadiana, west front (s from the north): a glass curtain wall over the glazed entrance under a curved
//    canopy; the glass annex with its red "RESTAURANTE" sign; white parasols on the terrace.
//  - Exército 12 (376092901 with 12-A 376092911 in its front), south front (s from the west): white over grey: windows,
//    the two glazed doors marked "A" under a concrete canopy, wood-tone roller windows; glazed balconies above.
//  - Jornal 12 (285878894), west front (s from the north): the modern wood-banded block of Princesa 1 / 3 carried on,
//    the entrance with its "12" plate.
//  - w377478567, west front (s from the north): beige stone slabs: the white sectional garage door; black-railed
//    balconies and roller windows above.
//  - Cândido 16 (291739054), west front (s from the north): white under grey baroque surrounds and a scalloped grey
//    trim: the brown glazed double door, the brown louvred window.
//  - Cândido 151 (281803692), east front (s from the south): ochre, peeling, framed in faded red: the brown glazed
//    double door, a louvred window.
//  - Dom Pedro V 16 (289698520), west front (s from the north): white: a wide window under a row of small transoms,
//    the white door, a round plaque and a brown door; cream box balconies above.
//  - w376995193, east front (s from the south): white under a lattice parapet with the folding garage door, then tan:
//    a roller window, the white door "15".
//  - w376995192, east front (s from the south): a derelict rubble-stone wall with bricked-up openings.
//  - w376080724 (white over grey: a brown door, roller windows), w376080723 (sage green: an arched casement, the green
//    door with wrought glass) and w376080728 (cream: the brown grille door, a roller window): the small houses on
//    José Guimarães / Exército.
import * as THREE from 'three';
import { paintMat, textTex, type P } from './kit';
import type { CB } from './kit';
import type { RefModule } from './index';
import { house, insetRing, mats, type Opening } from './facade';

const rep = (t: THREE.Texture) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };

function build(cb: CB) {
  const W = mats.plaster('#f6f6f2'), wf = { c: '#ecebe6', w: 0.08 }, brown = '#5a3a22';
  // ---- Naval do Guadiana restaurant (west front, s from the north) ----
  const hn = house(cb, {
    a: [194.2, 201.9], b: [197.3, 213.8], ring: [[194.2, 201.9], [197.3, 213.8], [212.0, 210.2], [209.8, 201.4], [198.4, 204.2], [197.5, 201.1]],
    eave: 6.6, wall: mats.plaster('#e8e4da'), plinth: { y: 0.3, c: '#c9c4b8' },
    openings: [
      { kind: 'door2', s: 4.0, w: 2.2, y0: 0.05, h: 2.6, col: '#a8c0cc', fill: 'glass', cols: 2, rows: 1, frame: { c: '#8a8e92', w: 0.06 } },
      { kind: 'win', s: 2.0, w: 1.6, y0: 0.4, h: 2.4, col: '#a8c0cc', cols: 2, rows: 1, frame: { c: '#8a8e92', w: 0.05 } },
      { kind: 'win', s: 6.0, w: 3.6, y0: 3.4, h: 2.8, col: '#7a9ab0', cols: 5, rows: 1, frame: { c: '#c9ccce', w: 0.05 } },
    ],
  });
  const glassM = new THREE.MeshStandardMaterial({ color: '#9ab4c4', roughness: 0.1, metalness: 0.4, transparent: true, opacity: 0.55 });
  cb.box(glassM, hn.F, 8.0, hn.L, 0, 3.0, hn.g, hn.g + 3.0);
  cb.box(paintMat('#d8dadc', 0.5, 0.4), hn.F, 8.0, hn.L, 0, 3.0, hn.g + 3.0, hn.g + 3.15);
  cb.solid(hn.F, 8.0, hn.L, 0, 3.0, hn.g, hn.g + 3.1);
  cb.plane(textTex(256, 40, (x) => { x.fillStyle = '#b81a1a'; x.fillRect(0, 0, 256, 40); x.fillStyle = '#ffffff'; x.font = 'bold 28px sans-serif'; x.fillText('RESTAURANTE', 18, 30); }), hn.F, 10.2, 3.05, hn.g + 3.5, 3.6, 0.55);
  cb.box(paintMat('#f2f2ee', 0.6, 0.2), hn.F, 2.6, 5.4, 0, 1.4, hn.g + 2.7, hn.g + 2.85);
  const canvas = paintMat('#f6f6f2', 0.9, 0), pole = paintMat('#c9ccce', 0.4, 0.6);
  for (const s of [3.0, 6.0]) {
    cb.geo(canvas, new THREE.ConeGeometry(1.6, 0.6, 8), hn.F, s, 3.0, hn.g + 2.5);
    cb.geo(pole, new THREE.CylinderGeometry(0.04, 0.04, 2.5, 6), hn.F, s, 3.0, hn.g + 1.25);
  }
  // ---- Exército 12 / 12-A (south front, s from the west) ----
  const r901: P[] = [[-65.2, -276.9], [-51.9, -280.6], [-54.3, -290.4], [-57.0, -289.7], [-57.4, -291.3], [-68.1, -288.4]];
  const woodR = '#b88a6a';
  const h12 = house(cb, {
    a: [-65.2, -276.9], b: [-51.9, -280.6], ring: r901,
    eave: 12.4, wall: W, plinth: { y: 0.8, c: '#9a9ea0' },
    openings: [
      ...[1.6, 3.8].map((s): Opening => ({ kind: 'win', s, w: 1.1, y0: 1.1, h: 1.2, col: '#efefea', frame: wf, shutter: 0.8 })),
      { kind: 'door', s: 6.0, w: 0.85, y0: 0.05, h: 2.4, col: '#d8dcde', fill: 'glass', cols: 1, rows: 1, frame: { c: '#c9ccce', w: 0.1 } },
      { kind: 'door2', s: 7.4, w: 1.1, y0: 0.05, h: 2.4, col: '#d8dcde', fill: 'glass', cols: 2, rows: 1, frame: { c: '#c9ccce', w: 0.1 } },
      ...[9.6, 11.8].map((s): Opening => ({ kind: 'win', s, w: 1.2, y0: 1.0, h: 1.2, col: woodR, fill: 'louvres', frame: wf })),
      ...[2.0, 5.0, 9.6, 12.4].flatMap((s) => [3.8, 6.6, 9.4].map((y0): Opening => ({ kind: 'win', s, w: 1.4, y0, h: 1.4, col: '#c9d8e0', cols: 3, rows: 1, frame: { c: '#7d8386', w: 0.06 } }))),
    ],
  });
  cb.box(paintMat('#e8e6e0', 0.9, 0), h12.F, 5.3, 8.2, 0, 1.0, h12.g + 2.7, h12.g + 2.95);
  for (const y of [3.4, 6.2, 9.0]) cb.box(paintMat('#8a9aa4', 0.6, 0.1), h12.F, 8.6, 13.2, 0, 1.0, h12.g + y, h12.g + y + 0.2);
  for (const s of [5.6, 7.4]) cb.plane(textTex(16, 16, (x) => { x.clearRect(0, 0, 16, 16); x.fillStyle = '#3a3c3e'; x.font = 'bold 14px serif'; x.fillText('A', 3, 14); }), h12.F, s, 0.02, h12.g + 2.55, 0.18, 0.18, { transparent: true });
  // ---- Jornal 12 (west front, s from the north) ----
  const woodClad = new THREE.MeshStandardMaterial({ roughness: 0.6, map: rep(textTex(64, 16, (x) => { x.fillStyle = '#9a6e50'; x.fillRect(0, 0, 64, 16); x.fillStyle = '#a67a5a'; x.fillRect(0, 0, 64, 7); x.fillStyle = '#7a5038'; x.fillRect(0, 7, 64, 1); x.fillRect(0, 15, 64, 1); x.fillRect(40, 0, 1, 7); x.fillRect(12, 8, 1, 7); })) });
  cb.b.setUV(woodClad, 0.35);
  const dk = '#4a4e52';
  const oj: Opening[] = [{ kind: 'door', s: 18.6, w: 1.1, y0: 0.05, h: 2.6, col: '#2c2e30', fill: 'glass', cols: 1, rows: 1, frame: { c: '#1d1e20', w: 0.06 } }];
  for (let s = 2.0; s < 25; s += 3.2) {
    if (Math.abs(s - 18.6) > 1.6) oj.push({ kind: 'win', s, w: 2.6, y0: 0.9, h: 1.8, col: dk, fill: 'louvres', frame: { c: '#2c2e30', w: 0.06 } });
    for (const y0 of [4.2, 7.4]) oj.push({ kind: 'win', s, w: 2.6, y0, h: 1.8, col: dk, fill: 'louvres', frame: { c: '#2c2e30', w: 0.06 } });
  }
  const hj = house(cb, {
    a: [111.9, 251.8], b: [118.5, 276.4], ring: [[111.9, 251.8], [118.5, 276.4], [131.2, 272.9], [124.5, 248.3]],
    eave: 10.2, wall: mats.plaster('#5c6064'), plinth: { y: 0.05, c: '#3a3c3e' }, openings: oj,
  });
  for (const [y0, y1] of [[0, 0.8], [3.0, 4.0], [6.2, 7.2]]) cb.box(woodClad, hj.F, 0, hj.L, -0.01, 0.05, hj.g + y0, hj.g + y1);
  cb.plane(textTex(64, 32, (x) => { x.fillStyle = '#3a3c3e'; x.fillRect(0, 0, 64, 32); x.fillStyle = '#e8e6e0'; x.font = 'bold 22px sans-serif'; x.fillText('12', 34, 25); x.fillRect(6, 14, 22, 3); }), hj.F, 17.6, 0.06, hj.g + 2.0, 0.8, 0.4);
  // ---- w377478567 (west front, s from the north) ----
  const slab = mats.tiles('#e6d8c0', 0.9);
  const o567: Opening[] = [{ kind: 'door2', s: 6.6, w: 3.0, y0: 0.05, h: 2.5, col: '#f2f2ee', fill: 'panels', frame: { c: '#c9bea6', w: 0.06 } }];
  for (const s of [2.0, 10.4, 13.6]) o567.push({ kind: 'win', s, w: 1.2, y0: 1.0, h: 1.3, col: '#efefea', frame: wf, shutter: 0.8 });
  for (let s = 2.0; s < 16; s += 3.2) for (const [k, y0] of [3.8, 6.6, 9.4, 12.2].entries()) o567.push((k + Math.round(s / 3.2)) % 2 ? { kind: 'win', s, w: 1.3, y0, h: 1.3, col: '#efefea', frame: wf, shutter: 0.7 } : { kind: 'french', s, w: 1.1, y0: y0 - 0.3, h: 2.1, col: '#efefea', frame: wf, shutter: 0.5 });
  house(cb, {
    a: [-229.7, 183.5], b: [-225.5, 199.1], ring: [[-229.7, 183.5], [-225.5, 199.1], [-211.7, 195.5], [-209.3, 194.8], [-212.5, 182.6], [-215.6, 183.3], [-216.5, 180.0]],
    eave: 15.0, wall: slab, wallUV: 0.9, plinth: { y: 0.1, c: '#b8a488' }, openings: o567,
    balconies: [3.5, 6.3, 9.1, 11.9].map((y) => ({ s0: 0.6, s1: 3.6, y, d: 0.9, rail: '#1d1e20', edge: '#ecebe6' })),
  });
  cb.b.setUV(slab, 0.9);
  // ---- Cândido 16 (west front, s from the north) ----
  const gy = '#7d8386';
  const h16 = house(cb, {
    a: [-11.6, 285.2], b: [-10.4, 289.8], ring: [[-11.6, 285.2], [-10.4, 289.8], [-3.5, 288.0], [-4.6, 283.4]],
    eave: 3.8, parapet: 4.2, wall: W, plinth: { y: 0.6, c: gy }, cornice: gy,
    openings: [
      { kind: 'door2', s: 1.4, w: 1.1, y0: 0.05, h: 2.6, col: '#3a2418', fill: 'glass', cols: 2, rows: 4, frame: { c: gy, w: 0.22 }, arch: 0.3 },
      { kind: 'win', s: 3.4, w: 0.9, y0: 1.0, h: 1.4, col: '#3a2418', fill: 'louvres', frame: { c: gy, w: 0.22 }, arch: 0.3 },
    ],
  });
  cb.box(paintMat(gy, 0.8, 0), h16.F, 0, h16.L, 0, 0.06, h16.g + 3.45, h16.g + 3.6);
  for (let s = 0.5; s < h16.L - 0.3; s += 0.6) cb.box(paintMat(gy, 0.8, 0), h16.F, s - 0.12, s + 0.12, 0, 0.06, h16.g + 3.3, h16.g + 3.45);
  // ---- Cândido 151 (east front, s from the south) ----
  house(cb, {
    a: [-160.7, -233.8], b: [-162.4, -240.3], ring: [[-160.7, -233.8], [-162.4, -240.3], [-171.6, -237.8], [-170.0, -232.1], [-169.8, -231.4], [-169.1, -231.6]],
    eave: 3.8, wall: mats.weathered('#e2bc78'), wallUV: 2.5, plinth: { y: 0.3, c: '#c9a868' }, cornice: '#d88a78',
    bands: [{ y0: 0, y1: 3.8, c: '#d88a78', s0: 0, s1: 0.3 }, { y0: 3.2, y1: 3.45, c: '#d88a78', p: 0.03 }],
    openings: [
      { kind: 'door2', s: 2.4, w: 1.1, y0: 0.05, h: 2.6, col: '#6a4a30', fill: 'glass', cols: 2, rows: 3, frame: { c: '#e8dcc4', w: 0.08 } },
      { kind: 'win', s: 5.7, w: 0.9, y0: 0.9, h: 1.3, col: '#f2f2ee', fill: 'louvres', frame: wf },
    ],
  });
  // ---- Dom Pedro V 16 (west front, s from the north) ----
  const h520 = house(cb, {
    a: [-44.7, 280.7], b: [-42.8, 288.1], ring: [[-44.7, 280.7], [-42.8, 288.1], [-38.7, 287.1], [-37.8, 290.6], [-41.8, 291.6], [-41.5, 292.8], [-32.4, 290.6], [-33.7, 285.7], [-35.8, 286.2], [-36.4, 283.8], [-33.7, 283.1], [-35.0, 278.2]],
    eave: 10.8, wall: W, plinth: { y: 0.4, c: '#c9c4b8' },
    openings: [
      { kind: 'win', s: 2.0, w: 2.4, y0: 0.6, h: 1.2, col: '#efefea', cols: 2, rows: 1, frame: wf },
      ...[1.0, 2.0, 3.0].map((s): Opening => ({ kind: 'win', s, w: 0.7, y0: 1.95, h: 0.35, col: '#efefea', frame: wf })),
      { kind: 'door', s: 5.0, w: 0.8, y0: 0.05, h: 2.3, col: '#f3f3ef', fill: 'glass', cols: 1, rows: 3, frame: wf },
      { kind: 'door', s: 7.0, w: 0.75, y0: 0.05, h: 2.3, col: brown, fill: 'panels', frame: wf },
      ...[1.5, 5.6].flatMap((s) => [3.6, 6.6, 9.2].map((y0): Opening => ({ kind: 'win', s, w: 1.4, y0, h: 1.3, col: '#efefea', frame: wf, shutter: 0.6 }))),
    ],
  });
  for (const y of [3.2, 6.2]) for (const [s0, s1] of [[0.2, 3.0], [4.4, 7.4]]) cb.box(paintMat('#efe2c0', 0.9, 0), h520.F, s0, s1, 0, 1.0, h520.g + y, h520.g + y + 2.0);
  cb.plane(textTex(32, 32, (x) => { x.fillStyle = '#e8e6e0'; x.beginPath(); x.arc(16, 16, 14, 0, 7); x.fill(); x.strokeStyle = '#3a3c3e'; x.lineWidth = 2; x.stroke(); }), h520.F, 6.1, 0.02, h520.g + 1.7, 0.45, 0.45);
  // ---- w376995193 (east front, s from the south) ----
  const h193 = house(cb, {
    a: [-272.0, -60.3], b: [-274.2, -69.1], ring: [[-272.0, -60.3], [-274.2, -69.1], [-284.6, -66.4], [-282.7, -59.3], [-283.8, -59.0], [-283.7, -58.3], [-283.4, -57.4], [-281.5, -57.9]],
    eave: 3.4, wall: mats.plaster('#ecc8a8'), plinth: { y: 0.3, c: '#c9a888' }, cornice: '#ecebe6',
    bands: [{ y0: 0, y1: 3.4, c: '#f6f6f2', s0: 0, s1: 3.0 }],
    openings: [
      { kind: 'door2', s: 1.6, w: 2.2, y0: 0.05, h: 2.8, col: '#f2f2ee', fill: 'panels', frame: wf },
      { kind: 'win', s: 5.6, w: 0.9, y0: 1.0, h: 1.2, col: '#efefea', frame: { c: '#f2f2ee', w: 0.14 }, shutter: 0.9 },
      { kind: 'door', s: 7.6, w: 0.8, y0: 0.05, h: 2.3, col: '#f3f3ef', fill: 'glass', cols: 2, rows: 4, frame: wf },
    ],
  });
  const lat = new THREE.MeshStandardMaterial({ roughness: 0.8, transparent: true, alphaTest: 0.5, map: rep(textTex(16, 16, (x) => { x.clearRect(0, 0, 16, 16); x.fillStyle = '#f2f0ea'; x.fillRect(0, 0, 16, 16); x.clearRect(3, 3, 4, 4); x.clearRect(9, 9, 4, 4); x.clearRect(9, 3, 4, 4); x.clearRect(3, 9, 4, 4); })) });
  cb.b.setUV(lat, 0.25);
  cb.box(lat, h193.F, 0, 3.0, 0, 0.12, h193.g + 3.4, h193.g + 4.4);
  // ---- w376995192 (east front, s from the south): derelict rubble ----
  const rubble = new THREE.MeshStandardMaterial({ roughness: 0.95, map: rep(textTex(64, 64, (x) => { x.fillStyle = '#c8a868'; x.fillRect(0, 0, 64, 64); for (let i = 0; i < 70; i++) { x.fillStyle = ['#a88848', '#d8c088', '#9a7a5a', '#b89a70'][i % 4]; x.fillRect(Math.random() * 60, Math.random() * 60, 4 + Math.random() * 8, 3 + Math.random() * 5); } })) });
  cb.b.setUV(rubble, 1.0);
  house(cb, {
    a: [-274.2, -69.1], b: [-275.7, -74.8], ring: [[-274.2, -69.1], [-275.7, -74.8], [-286.2, -72.2], [-284.6, -66.4]],
    eave: 3.6, wall: rubble, wallUV: 1.0, plinth: { y: 0.2, c: '#a88848' },
    openings: [
      { kind: 'win', s: 1.4, w: 1.2, y0: 0.6, h: 1.6, col: '#8a8478', fill: 'panels', frame: 'none' },
      { kind: 'door', s: 3.8, w: 1.2, y0: 0.05, h: 2.4, col: '#8a8478', fill: 'panels', frame: 'none' },
    ],
  });
  // ---- the small houses on José Guimarães / Exército ----
  house(cb, {
    a: [-213.8, -182.0], b: [-215.1, -186.7], ring: [[-213.8, -182.0], [-215.1, -186.7], [-225.5, -183.8], [-224.1, -179.1], [-223.2, -179.3]],
    eave: 5.0, wall: W, plinth: { y: 1.0, c: '#8a8e92' },
    openings: [
      { kind: 'door', s: 1.6, w: 0.75, y0: 0.05, h: 2.3, col: '#7a4a2a', fill: 'glass', cols: 1, rows: 3, frame: wf },
      { kind: 'win', s: 3.4, w: 1.0, y0: 1.0, h: 1.0, col: '#efefea', frame: wf, shutter: 0.9 },
      { kind: 'win', s: 3.0, w: 0.8, y0: 3.6, h: 0.8, col: '#efefea', frame: wf, shutter: 0.8 },
    ],
  });
  house(cb, {
    a: [-215.1, -186.7], b: [-216.2, -191.1], ring: [[-215.1, -186.7], [-216.2, -191.1], [-226.7, -188.1], [-225.5, -183.8]],
    eave: 3.8, parapet: 4.2, wall: mats.weathered('#b8c4a0'), wallUV: 2.5, plinth: { y: 0.3, c: '#a8b490' }, cornice: '#e8ecdc',
    openings: [
      { kind: 'win', s: 1.3, w: 0.9, y0: 1.0, h: 1.3, col: '#efefea', cols: 2, rows: 2, frame: { c: '#2f6a4a', w: 0.08 }, arch: 0.25 },
      { kind: 'door2', s: 3.3, w: 1.0, y0: 0.05, h: 2.5, col: '#2f6a4a', fill: 'glass', cols: 2, rows: 3, frame: { c: '#e8ecdc', w: 0.12 }, arch: 0.3 },
    ],
  });
  house(cb, {
    a: [-237.2, -175.0], b: [-235.9, -170.4], ring: [[-237.2, -175.0], [-235.9, -170.4], [-228.1, -172.5], [-229.4, -177.1]],
    eave: 3.6, wall: mats.plaster('#efe0b8'), plinth: { y: 0.4, c: '#9a9ea0' },
    openings: [
      { kind: 'door', s: 0.9, w: 0.8, y0: 0.05, h: 2.4, col: '#6a4a30', fill: 'iron', frame: { c: '#9a9ea0', w: 0.08 } },
      { kind: 'win', s: 3.0, w: 1.0, y0: 1.0, h: 1.2, col: '#efefea', frame: wf, shutter: 0.9 },
    ],
  });
  cb.mass(paintMat('#f6f6f2', 0.9, 0), insetRing([[-58.1, -282.2], [-55.3, -282.9], [-54.5, -279.9], [-57.2, -279.1]].reverse() as P[], 0.3), h12.g - 0.5, h12.g + 12.0);
}

const mod: RefModule = {
  name: 'naval-restaurante-exercito-12',
  ids: [264642925, 376092901, 376092911, 285878894, 377478567, 291739054, 281803692, 289698520, 376995193, 376995192, 376080724, 376080723, 376080728],
  build,
};
export default mod;
