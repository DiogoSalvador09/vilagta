// Rua do Exército 5 / 7 / 9 and prédio w287073108, Rua 25 de Abril 49 / 51, Rua Dom Pedro V 13 / 20, Rua Almirante
// Cândido dos Reis 145, Rua Dr. José Guimarães 27 / 29, Rua Conselheiro Frederico Ramirez 62 and the Arriaga prédio
// w376236582, from Diogo's photos (Street View 2026-05), on the align.json fronts. Openings in the order the photos show.
//  - 25 de Abril 49 (289703555), north front (s from the east): a low derelict wall, peeling to the brick: the narrow
//    brown door.
//  - Cândido 145 (281803694), east front (s from the south): white over a stone dado after a yellow strip: a wide
//    roller window; a black-railed balcony above.
//  - Exército 5 (287049145), west front (s from the north): white with blue-grey pilasters, plinth and frames under a
//    moulded cornice: the brown glazed door "40", a roller window.
//  - Dom Pedro V 20 (289698516), west front (s from the north): white over a dark grey plinth: windows behind brown
//    louvres either side of the brown door; then a taller bay with the white door in a grey frame.
//  - w376236582, north front (s from the east): white with ochre panels: brown louvred windows, the white roller garage
//    door; a projecting first floor with a small balcony and a porthole.
//  - José Guimarães 27 / 29 (376080708 with 377003266 in its front), east front (s from the south): salmon ground floor,
//    grey-green above: the brown door "29", a vent, a pierced white panel, the vet's glass front, the white grille
//    double door "27"; roller windows upstairs.
//  - w287073108, north front (s from the east): pink: a window behind brown louvres, the white garage door; french
//    windows behind a brown-railed balcony upstairs.
//  - Exército 9 (287073109), west front (s from the north) and Exército 7 (294804075), north front (s from the east): a
//    modern white block: a grey band with roller windows below, grey louvred sliding shutters above, glass balconies.
//  - 25 de Abril 51 (289703546): white over marble, two storeys. West front (s from the north): roller and casement
//    windows, a louvred window. North front (s from the east): the door, roller windows, a balcony.
//  - Dom Pedro V 13 (289703553), east front (s from the south): pink, peeling, under terracotta and white lattice
//    parapets: the light wood door, a window under a "Vende-se" banner, stone-framed casements either side of the dark door.
//  - Ramirez 62 (376995187), south front (s from the west): cream: roller windows, the white door in black tiles; a
//    balcony with an azulejo front upstairs.
import * as THREE from 'three';
import { paintMat, textTex, type P } from './kit';
import type { CB } from './kit';
import type { RefModule } from './index';
import { house, insetRing, mats, type Opening } from './facade';

const rep = (t: THREE.Texture) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };

function build(cb: CB) {
  const W = mats.plaster('#f6f6f2'), wf = { c: '#ecebe6', w: 0.08 }, brown = '#5a3a22', stone = { c: '#c9c6bc', w: 0.18, stone: true };
  // ---- 25 de Abril 49 (north front, s from the east) ----
  house(cb, {
    a: [-68.6, 255.1], b: [-73.7, 256.4], ring: [[-68.6, 255.1], [-73.7, 256.4], [-72.5, 261.1], [-74.4, 261.6], [-73.8, 264.0], [-66.7, 262.1]],
    eave: 2.9, wall: mats.weathered('#e6ded2'), wallUV: 2.5, plinth: { y: 0.4, c: '#c9c0b4' },
    openings: [{ kind: 'door', s: 4.3, w: 0.7, y0: 0.05, h: 2.2, col: '#5a3038', fill: 'panels', frame: stone }],
  });
  // ---- Cândido 145 (east front, s from the south) ----
  house(cb, {
    a: [-155.7, -215.4], b: [-157.6, -222.1], ring: [[-155.7, -215.4], [-157.6, -222.1], [-164.6, -220.2], [-163.7, -216.9], [-162.2, -217.3], [-161.9, -215.9], [-163.6, -215.4], [-163.0, -213.4]],
    eave: 8.4, wall: W, plinth: { y: 1.0, c: '#d8d2c4', stone: true },
    bands: [{ y0: 0, y1: 8.4, c: '#e8c040', s0: 0, s1: 0.3 }],
    openings: [
      { kind: 'win', s: 2.2, w: 1.9, y0: 1.1, h: 1.3, col: '#efefea', cols: 2, rows: 1, frame: { c: '#7a4a2a', w: 0.06 }, shutter: 0.6 },
      { kind: 'door', s: 4.6, w: 0.8, y0: 0.05, h: 2.3, col: '#f3f3ef', fill: 'panels', frame: wf },
      { kind: 'win', s: 6.0, w: 0.9, y0: 1.1, h: 1.2, col: '#efefea', frame: wf, shutter: 0.8 },
      ...[1.6, 4.0, 6.0].flatMap((s) => [3.6, 6.2].map((y0): Opening => ({ kind: 'french', s, w: 1.0, y0, h: 2.0, col: '#efefea', frame: wf, shutter: 0.5 }))),
    ],
    balconies: [3.5, 6.1].map((y) => ({ s0: 0.6, s1: 6.6, y, d: 0.9, rail: '#1d1e20', edge: '#ecebe6' })),
  });
  // ---- Exército 5 (west front, s from the north) ----
  const bg = '#8a9ab8';
  house(cb, {
    a: [-63.1, -267.3], b: [-61.5, -260.9], ring: [[-63.1, -267.3], [-61.5, -260.9], [-53.7, -262.9], [-49.0, -264.2], [-50.7, -270.7]],
    eave: 3.8, parapet: 4.3, wall: W, plinth: { y: 0.5, c: bg }, cornice: '#ecebe6',
    bands: [{ y0: 0, y1: 3.8, c: bg, s0: 0, s1: 0.3 }, { y0: 0, y1: 3.8, c: bg, s0: 6.3, s1: 6.6 }],
    openings: [
      { kind: 'door', s: 2.8, w: 0.85, y0: 0.05, h: 2.45, col: '#3a2418', fill: 'glass', cols: 2, rows: 4, frame: { c: bg, w: 0.16 } },
      { kind: 'win', s: 4.8, w: 1.1, y0: 0.9, h: 1.3, col: '#efefea', frame: { c: bg, w: 0.26 }, shutter: 0.95 },
    ],
  });
  // ---- Dom Pedro V 20 (west front, s from the north) ----
  const wood = { c: '#8a5a32', w: 0.14 };
  const h20 = house(cb, {
    a: [-48.4, 266.3], b: [-46.3, 274.6], ring: [[-48.4, 266.3], [-46.3, 274.6], [-43.1, 273.8], [-44.0, 270.3], [-36.1, 268.2], [-37.3, 263.2], [-39.8, 263.9], [-39.0, 267.1], [-40.5, 267.5], [-41.4, 264.3]],
    eave: 3.6, parapet: 4.0, wall: W, plinth: { y: 0.5, c: '#3f4448' },
    openings: [
      { kind: 'win', s: 1.8, w: 0.9, y0: 1.0, h: 1.2, col: '#8a5a32', fill: 'louvres', frame: wood },
      { kind: 'door', s: 3.4, w: 0.8, y0: 0.05, h: 2.3, col: '#9a6a3a', fill: 'panels', frame: wf },
      { kind: 'win', s: 5.0, w: 0.9, y0: 1.0, h: 1.2, col: '#8a5a32', fill: 'louvres', frame: wood },
      { kind: 'door', s: 7.4, w: 0.8, y0: 0.05, h: 2.3, col: '#f3f3ef', fill: 'panels', frame: { c: '#7d8386', w: 0.3 } },
    ],
  });
  cb.box(paintMat('#f6f6f2', 0.9, 0), h20.F, 6.3, h20.L, 0, 0.15, h20.g + 4.0, h20.g + 5.4);
  // ---- w376236582 (north front, s from the east) ----
  const och = '#e0a840';
  const h582 = house(cb, {
    a: [-252.9, -82.0], b: [-267.8, -78.3], ring: [[-252.9, -82.0], [-267.8, -78.3], [-266.2, -72.3], [-251.4, -76.3]],
    eave: 6.8, parapet: 7.3, wall: W, plinth: { y: 0.6, c: '#c9b49a', stone: true },
    bands: [{ y0: 0.6, y1: 2.6, c: och, s0: 8.8, s1: 10.4 }, { y0: 3.6, y1: 5.8, c: och, s0: 5.6, s1: 7.2 }, { y0: 3.6, y1: 5.8, c: och, s0: 9.0, s1: 10.6 }],
    openings: [
      { kind: 'door', s: 1.4, w: 0.8, y0: 0.05, h: 2.3, col: '#f3f3ef', fill: 'panels', frame: wf },
      ...[3.4, 6.0, 9.6].map((s): Opening => ({ kind: 'win', s, w: 1.1, y0: 1.0, h: 1.2, col: brown, fill: 'louvres', frame: wf })),
      { kind: 'door2', s: 13.4, w: 2.4, y0: 0.05, h: 2.4, col: '#e8e8e4', fill: 'louvres', frame: wf },
      ...[2.4, 6.4, 9.8].map((s): Opening => ({ kind: 'win', s, w: 1.1, y0: 4.0, h: 1.2, col: brown, fill: 'louvres', frame: wf })),
    ],
    balconies: [{ s0: 5.4, s1: 7.4, y: 3.5, d: 0.5, rail: '#3a2418', edge: '#ecebe6' }],
  });
  cb.box(paintMat('#f2f2ee', 0.9, 0), h582.F, 0.2, 12.2, 0, 0.5, h582.g + 3.0, h582.g + 3.4);
  cb.geo(paintMat('#f3f2ee', 0.6, 0), new THREE.TorusGeometry(0.35, 0.07, 6, 20), h582.F, 12.8, 0.03, h582.g + 5.0);
  cb.geo(new THREE.MeshStandardMaterial({ color: '#c9d8e0', roughness: 0.2, metalness: 0.2 }), new THREE.CircleGeometry(0.32, 20), h582.F, 12.8, 0.0, h582.g + 5.0);
  // ---- José Guimarães 27 / 29 (east front, s from the south) ----
  const sal = '#e2a898';
  const h708 = house(cb, {
    a: [-182.5, -194.5], b: [-184.1, -200.5], ring: [[-182.5, -194.5], [-184.1, -200.5], [-192.0, -198.5], [-191.3, -196.0], [-193.6, -195.4], [-192.6, -191.8]],
    eave: 8.6, wall: mats.plaster('#b4bea8'), base: { y: 3.0, m: mats.plaster(sal) }, plinth: { y: 0.3, c: '#c4887a' },
    openings: [
      { kind: 'door', s: 0.7, w: 0.75, y0: 0.05, h: 2.3, col: '#3a2418', fill: 'iron', frame: wf },
      { kind: 'win', s: 1.6, w: 0.5, y0: 1.8, h: 0.6, col: '#2c2e30', fill: 'louvres', frame: wf },
      { kind: 'door', s: 4.0, w: 1.1, y0: 0.4, h: 2.0, col: '#e8eef0', fill: 'glass', cols: 2, rows: 1, frame: wf },
      { kind: 'door2', s: 5.5, w: 1.2, y0: 0.05, h: 2.4, col: '#f3f3ef', fill: 'iron', frame: wf },
      ...[1.2, 3.4, 5.4].flatMap((s) => [3.6, 6.4].map((y0): Opening => ({ kind: 'win', s, w: 1.0, y0, h: 1.2, col: '#efefea', frame: wf, shutter: 0.7 }))),
    ],
  });
  const pierce = new THREE.MeshStandardMaterial({ roughness: 0.7, transparent: true, alphaTest: 0.5, map: rep(textTex(16, 16, (x) => { x.clearRect(0, 0, 16, 16); x.fillStyle = '#f2f2ee'; x.fillRect(0, 0, 16, 16); x.clearRect(2, 2, 4, 12); x.clearRect(10, 2, 4, 12); })) });
  cb.b.setUV(pierce, 0.3);
  cb.box(pierce, h708.F, 2.0, 3.4, -0.01, 0.03, h708.g + 1.9, h708.g + 2.5);
  cb.plane(textTex(64, 80, (x) => { x.fillStyle = '#f4f4f2'; x.fillRect(0, 0, 64, 80); x.fillStyle = '#4a7a4a'; x.beginPath(); x.arc(32, 22, 12, 0, 7); x.fill(); x.fillStyle = '#3a3c3e'; for (let i = 0; i < 4; i++) x.fillRect(10, 44 + i * 8, 44, 3); }), h708.F, 4.0, 0.02, h708.g + 1.4, 0.7, 0.9);
  const r266: P[] = [[-185.8, -197.3], [-186.3, -199.3], [-184.0, -199.9], [-183.4, -197.9]];
  cb.mass(paintMat('#b4bea8', 0.9, 0), insetRing(r266, 0.3), h708.g - 0.5, h708.g + 8.4);
  // ---- w287073108 (north front, s from the east) ----
  const pink = mats.plaster('#efd6d2');
  house(cb, {
    a: [-45.3, -272.2], b: [-50.7, -270.7], ring: [[-45.3, -272.2], [-50.7, -270.7], [-49.0, -264.2], [-44.9, -265.3], [-43.7, -265.7]],
    eave: 7.0, wall: pink, plinth: { y: 0.3, c: '#c9b4ae' },
    openings: [
      { kind: 'win', s: 1.3, w: 1.1, y0: 1.0, h: 1.2, col: '#6a4a30', fill: 'louvres', frame: wf },
      { kind: 'door2', s: 4.0, w: 2.2, y0: 0.05, h: 2.4, col: '#e8e8e4', fill: 'panels', frame: { c: '#d8d6cf', w: 0.12 } },
      ...[1.6, 3.8].map((s): Opening => ({ kind: 'french', s, w: 0.9, y0: 3.4, h: 2.1, col: '#efefea', frame: wf, shutter: 0.6 })),
    ],
    balconies: [{ s0: 0.2, s1: 5.4, y: 3.2, d: 1.0, rail: '#4a2e20', edge: '#ecebe6' }],
  });
  // ---- Exército 9 (west front, s from the north) and 7 (north front, s from the east) ----
  const lou = '#8a8e92';
  const modern = (a: P, b: P, ring: P[], bays: number[], glass: [number, number] | null) => {
    const o: Opening[] = [];
    for (const s of bays) {
      o.push({ kind: 'win', s, w: 1.6, y0: 1.0, h: 1.3, col: '#c9ccce', fill: 'louvres', frame: { c: '#bfc2c4', w: 0.06 } });
      for (const y0 of [3.6, 6.6, 9.4]) o.push({ kind: 'french', s, w: 1.4, y0, h: 2.2, col: lou, fill: 'louvres', frame: { c: '#7d8186', w: 0.12 } });
    }
    const h = house(cb, { a, b, ring, eave: 12.4, wall: W, plinth: { y: 0.4, c: '#2c2e30' }, openings: o, balconies: glass ? [3.4, 6.4, 9.2].map((y) => ({ s0: glass[0], s1: glass[1], y, d: 1.0, rail: '#c9d8e0', edge: '#f2f2ee', glass: true })) : [] });
    cb.box(paintMat('#d8dadc', 0.8, 0), h.F, 0.2, h.L - 0.2, 0, 0.2, h.g + 0.6, h.g + 2.8);
    return h;
  };
  modern([-95.9, -258.3], [-94.0, -251.4], [[-95.9, -258.3], [-94.0, -251.4], [-88.7, -252.9], [-89.5, -255.8], [-83.3, -257.4], [-83.9, -259.7], [-84.4, -261.5]], [1.6, 4.6], [5.4, 7.0]);
  modern([-70.2, -265.4], [-84.4, -261.5], [[-70.2, -265.4], [-84.4, -261.5], [-83.9, -259.7], [-76.6, -261.7], [-75.3, -257.2], [-68.5, -259.0]], [2.2, 5.6, 9.0, 12.4], null);
  // ---- 25 de Abril 51 (west front, s from the north; north front, s from the east) ----
  const r546: P[] = [[-81.3, 266.0], [-83.2, 258.9], [-73.7, 256.4], [-72.5, 261.1], [-74.4, 261.6], [-75.3, 261.8], [-74.6, 264.2]];
  const marble = { y: 1.0, c: '#d8d2c4', stone: true };
  const w546 = house(cb, {
    a: [-83.2, 258.9], b: [-81.3, 266.0], ring: r546, eave: 7.0, wall: W, plinth: marble, mass: false,
    openings: [
      { kind: 'win', s: 1.0, w: 0.9, y0: 1.1, h: 1.2, col: '#efefea', frame: wf, shutter: 0.9 },
      { kind: 'win', s: 2.4, w: 0.6, y0: 1.2, h: 0.9, col: '#efefea', cols: 2, rows: 2, frame: wf },
      { kind: 'win', s: 4.4, w: 1.3, y0: 1.1, h: 1.2, col: '#efefea', frame: wf, shutter: 0.95 },
      { kind: 'win', s: 6.6, w: 0.9, y0: 1.1, h: 1.2, col: '#f2f2ee', fill: 'louvres', frame: wf },
      ...[1.6, 4.4, 6.6].map((s): Opening => ({ kind: 'win', s, w: 1.0, y0: 4.0, h: 1.2, col: '#efefea', frame: wf, shutter: 0.7 })),
    ],
  });
  house(cb, {
    a: [-73.7, 256.4], b: [-83.2, 258.9], ring: r546, eave: 7.0, wall: W, plinth: marble, mass: false,
    openings: [
      { kind: 'door', s: 2.0, w: 0.8, y0: 0.05, h: 2.3, col: '#f3f3ef', fill: 'panels', frame: wf },
      ...[4.5, 7.5].map((s): Opening => ({ kind: 'win', s, w: 1.1, y0: 1.1, h: 1.2, col: '#efefea', frame: wf, shutter: 0.9 })),
      ...[2.0, 4.5].map((s): Opening => ({ kind: 'win', s, w: 1.0, y0: 4.0, h: 1.2, col: '#efefea', frame: wf, shutter: 0.7 })),
      { kind: 'french', s: 7.5, w: 1.0, y0: 3.6, h: 2.0, col: '#efefea', frame: wf, shutter: 0.5 },
    ],
    balconies: [{ s0: 6.5, s1: 8.5, y: 3.4, d: 0.8, rail: '#f2f2ee', edge: '#ecebe6', front: '#f2f2ee', solid: 0.9 }],
  });
  cb.mass(paintMat('#f6f6f2', 0.9, 0), insetRing(r546, 0.3), w546.g - 0.5, w546.g + 7.0);
  // ---- Dom Pedro V 13 (east front, s from the south) ----
  const h13 = house(cb, {
    a: [-56.8, 267.7], b: [-58.9, 260.1], ring: [[-56.8, 267.7], [-58.9, 260.1], [-66.0, 261.9], [-65.6, 263.2], [-68.3, 263.8], [-66.7, 270.3]],
    eave: 3.6, parapet: 3.9, wall: mats.weathered('#ecd2c8'), wallUV: 2.5, plinth: { y: 0.5, c: '#c9c0b4', stone: true }, cornice: '#ece4d8',
    openings: [
      { kind: 'door', s: 0.7, w: 0.8, y0: 0.05, h: 2.3, col: '#c89a5a', fill: 'panels', frame: stone },
      { kind: 'win', s: 2.5, w: 1.6, y0: 0.9, h: 1.3, col: '#f2f2ee', fill: 'louvres', frame: wf },
      { kind: 'win', s: 4.6, w: 0.9, y0: 1.0, h: 1.3, col: '#efefea', cols: 2, rows: 3, frame: stone },
      { kind: 'door', s: 5.9, w: 0.75, y0: 0.05, h: 2.4, col: '#4a4c4e', fill: 'panels', frame: stone },
      { kind: 'win', s: 7.2, w: 0.7, y0: 1.0, h: 1.3, col: '#efefea', cols: 2, rows: 3, frame: stone },
    ],
  });
  cb.plane(textTex(128, 64, (x) => { x.fillStyle = '#f4f4f2'; x.fillRect(0, 0, 128, 64); x.fillStyle = '#c81a1a'; x.font = 'bold 22px sans-serif'; x.fillText('VENDE-SE', 12, 38); }), h13.F, 2.5, 0.05, h13.g + 1.6, 1.5, 0.7);
  const lat = (c: string) => { const m = new THREE.MeshStandardMaterial({ roughness: 0.8, transparent: true, alphaTest: 0.5, map: rep(textTex(16, 16, (x) => { x.clearRect(0, 0, 16, 16); x.fillStyle = c; x.fillRect(0, 0, 16, 16); x.clearRect(3, 3, 4, 4); x.clearRect(9, 9, 4, 4); x.clearRect(9, 3, 4, 4); x.clearRect(3, 9, 4, 4); })) }); cb.b.setUV(m, 0.25); return m; };
  cb.box(lat('#c8805a'), h13.F, 3.4, 5.4, 0, 0.12, h13.g + 3.9, h13.g + 4.5);
  cb.box(lat('#ece6d6'), h13.F, 5.4, 7.6, 0, 0.12, h13.g + 3.9, h13.g + 4.5);
  // ---- Ramirez 62 (south front, s from the west) ----
  const az = new THREE.MeshStandardMaterial({ roughness: 0.3, map: rep(textTex(32, 32, (x) => { x.fillStyle = '#e8ecf0'; x.fillRect(0, 0, 32, 32); x.fillStyle = '#8a98aa'; x.fillRect(6, 6, 6, 6); x.fillRect(20, 20, 6, 6); })) });
  cb.b.setUV(az, 0.3);
  const h62 = house(cb, {
    a: [-272.0, -20.5], b: [-266.3, -22.0], ring: [[-272.0, -20.5], [-266.3, -22.0], [-269.4, -33.7], [-271.2, -33.3], [-275.2, -32.3]],
    eave: 10.0, wall: mats.plaster('#f0e4cc'), plinth: { y: 0.3, c: '#c9bea6' },
    openings: [
      ...[1.0, 2.6].map((s): Opening => ({ kind: 'win', s, w: 1.1, y0: 1.0, h: 1.2, col: '#efefea', frame: wf, shutter: 0.9 })),
      { kind: 'door', s: 4.4, w: 0.8, y0: 0.05, h: 2.3, col: '#f3f3ef', fill: 'glass', cols: 2, rows: 3, frame: { c: '#2c2e30', w: 0.3 } },
      ...[1.2, 3.0, 4.8].flatMap((s) => [3.6, 6.6].map((y0): Opening => ({ kind: 'win', s, w: 1.1, y0, h: 1.3, col: '#efefea', frame: wf, shutter: 0.6 }))),
    ],
  });
  cb.box(paintMat('#ecebe6', 0.9, 0), h62.F, 0.1, 5.6, 0, 1.0, h62.g + 3.0, h62.g + 3.2);
  cb.box(az, h62.F, 0.1, 5.6, 0.95, 1.0, h62.g + 3.2, h62.g + 4.0);
  cb.solid(h62.F, 0.1, 5.6, 0.9, 1.0, h62.g + 3.2, h62.g + 4.0);
}

const mod: RefModule = {
  name: 'exercito-5-9-dompedro-13-20',
  ids: [289703555, 281803694, 287049145, 289698516, 376236582, 376080708, 377003266, 287073108, 287073109, 294804075, 289703546, 289703553, 376995187],
  build,
};
export default mod;
