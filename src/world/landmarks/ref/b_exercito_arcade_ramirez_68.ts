// The arcade block on Rua do Exército (OSM 376092886 with República 229 376092891 and 376092889/890/892/893 in it), Rua
// Conselheiro Frederico Ramirez 68, Rua Almirante Cândido dos Reis 178, the João de Deus block w377478561, Rua da
// Princesa 8, Rua Dom Pedro V 5, Rua Dr. José Guimarães 37 and the Exército prédios w376080730 / 731 / 720 / w376222520
// / w376217297, from Diogo's photos (Street View 2026-05), on the align.json fronts. Openings in photo order.
//  - The arcade block (376092886), south front (s from the west): a marble-clad corner pier with a green arch, then an
//    arcade of green round columns in front of the café "Pastelaria" and shop windows; ochre-yellow above, windows
//    behind green iron guards.
//  - Ramirez 68 (376995184), west front (s from the north): grey granite below: a roller-shuttered shop window, the
//    glazed entrance, a dark grille door, a glass shop window under a white awning, a brown glazed double door, a
//    poster pier; white above with a dark glass balcony.
//  - Cândido 178 (376217296): yellow with grey pilasters, plinth and cornice under a raised panel. West front (s from
//    the north): two white louvred windows in grey frames. South front (s from the west): louvred windows, the white
//    door "20" under its transom.
//  - The João de Deus block (377478561), east front (s from the south): granite piers between shop fronts, a striped
//    shutter, an office window; frosted-glass balconies above.
//  - Princesa 8 (285879833), west front: a long derelict wall peeling to the rubble.
//  - Dom Pedro V 5 (289703549), east front (s from the south): ochre and pink, peeling, grey stone pilasters under a
//    panelled frieze: paired old casements, the wood door under its transom, a casement.
//  - José Guimarães 37 (376080712), north front (s from the east): a derelict wall with three bricked-up openings in
//    stone frames.
//  - w376080730, west front (s from the north): white: the carved brown door "34" with wrought glass in a marble
//    surround, a casement in marble.
//  - w376080731, west front (s from the north): white over grey: a casement, the white glazed door in a grey frame.
//  - w376080720, east front (s from the south): ochre, peeling: an arched casement, the wood door under an arched light.
//  - w376222520, east front (s from the south): cream-yellow: shop doors and a window with a mannequin; green-railed
//    balconies above.
//  - w376217297, east front (s from the south): green and white bays: a roller window, the door; a balcony slab with a
//    red-brown edge.
import * as THREE from 'three';
import { paintMat, textTex, type P } from './kit';
import type { CB } from './kit';
import type { RefModule } from './index';
import { house, insetRing, mats, type Opening } from './facade';

function build(cb: CB) {
  const W = mats.plaster('#f6f6f2'), wf = { c: '#ecebe6', w: 0.08 };
  const gran = paintMat('#7d7a78', 0.4, 0.1);
  // ---- the arcade block (south front, s from the west) ----
  const ga = '#4a8a5a';
  const oa: Opening[] = [{ kind: 'door2', s: 1.0, w: 1.6, y0: 0.0, h: 3.0, col: '#3a3c3e', fill: 'glass', cols: 1, rows: 1, frame: { c: ga, w: 0.2 }, arch: 0.8 }];
  for (let s = 3.6; s < 22; s += 3.6) oa.push({ kind: 'win', s, w: 3.0, y0: 0.0, h: 3.0, col: '#5a6a60', cols: 3, rows: 2, frame: { c: '#2f5a3e', w: 0.06 } });
  for (let s = 2.6; s < 22; s += 3.0) for (const y0 of [4.0, 7.0, 9.8]) oa.push({ kind: 'win', s, w: 1.1, y0, h: 1.3, col: '#efefea', fill: 'iron', frame: { c: '#f2f2ee', w: 0.1 } });
  const ha = house(cb, {
    a: [-3.2, -292.4], b: [18.7, -298.3],
    ring: [[-3.2, -292.4], [18.7, -298.3], [16.8, -305.0], [16.1, -307.5], [15.4, -310.0], [14.7, -312.6], [14.5, -313.4], [-7.3, -307.7]],
    eave: 12.6, wall: mats.plaster('#f0c070'), base: { y: 3.2, m: mats.plaster('#f4f2ec') }, plinth: { y: 0.1, c: '#3a5a42' }, openings: oa,
  });
  const col = paintMat(ga, 0.5, 0.1);
  for (let s = 2.1; s < ha.L - 0.5; s += 3.6) cb.geo(col, new THREE.CylinderGeometry(0.22, 0.22, 3.2, 12), ha.F, s, 0.5, ha.g + 1.6);
  cb.box(paintMat('#e2dccc', 0.5, 0.1), ha.F, 0, 1.9, -0.02, 0.15, ha.g, ha.g + 12.6);
  cb.box(paintMat('#f2f2ee', 0.8, 0), ha.F, 1.9, ha.L, 0, 0.8, ha.g + 3.2, ha.g + 3.45);
  cb.plane(textTex(128, 32, (x) => { x.fillStyle = '#f4f0e6'; x.fillRect(0, 0, 128, 32); x.fillStyle = '#b8342a'; x.font = 'italic bold 18px serif'; x.fillText('Pastelaria', 14, 23); }), ha.F, 9.0, 0.02, ha.g + 2.6, 2.4, 0.6);
  cb.mass(paintMat('#f0c070', 0.9, 0), insetRing([[14.8, -298.4], [14.0, -301.3], [17.6, -302.2], [18.4, -299.3]] as P[], 0.3), ha.g - 0.5, ha.g + 12.0);
  // ---- Ramirez 68 (west front, s from the north) ----
  const r184: P[] = [[-303.8, -12.1], [-309.1, -31.5], [-298.4, -34.2], [-297.1, -29.2], [-298.4, -28.9], [-300.4, -28.4], [-299.2, -23.4], [-297.2, -23.9], [-296.6, -24.1], [-294.1, -14.6], [-294.8, -14.5], [-295.7, -17.8], [-298.2, -17.2], [-297.2, -13.9]];
  const o68: Opening[] = [
    { kind: 'win', s: 4.4, w: 2.8, y0: 0.4, h: 2.2, col: '#e8eaea', fill: 'louvres', frame: { c: '#2c2e30', w: 0.06 } },
    { kind: 'door', s: 7.0, w: 1.0, y0: 0.05, h: 2.6, col: '#c9d8e0', fill: 'glass', cols: 1, rows: 3, frame: { c: '#1d1e20', w: 0.05 } },
    { kind: 'door', s: 11.0, w: 0.8, y0: 0.05, h: 2.4, col: '#2c2e30', fill: 'iron', frame: { c: '#1d1e20', w: 0.05 } },
    { kind: 'win', s: 13.2, w: 2.4, y0: 0.3, h: 2.2, col: '#8e9ca6', cols: 1, rows: 1, frame: { c: '#2c2e30', w: 0.05 } },
    { kind: 'door2', s: 15.6, w: 1.6, y0: 0.05, h: 2.6, col: '#e8e4da', fill: 'glass', cols: 2, rows: 2, frame: { c: '#4a2e20', w: 0.08 } },
    ...[1.6, 18.8].map((s): Opening => ({ kind: 'win', s, w: 1.2, y0: 1.0, h: 1.2, col: '#efefea', frame: wf, shutter: 0.8 })),
  ];
  for (let s = 2.0; s < 19.5; s += 3.0) for (const y0 of [3.8, 6.6, 9.4]) o68.push({ kind: 'win', s, w: 1.4, y0, h: 1.3, col: '#efefea', frame: wf, shutter: 0.6 });
  const h68 = house(cb, {
    a: [-309.1, -31.5], b: [-303.8, -12.1], ring: r184, eave: 13.5, wall: W, base: { y: 3.0, m: mats.tiles('#7d7a78', 0.6) }, plinth: { y: 0.1, c: '#5c6164' }, openings: o68,
    balconies: [{ s0: 10.0, s1: 19.8, y: 3.3, d: 1.0, rail: '#1f2a4a', edge: '#ecebe6', glass: true }],
  });
  cb.box(paintMat('#f4f2ee', 0.8, 0), h68.F, 12.0, 14.4, 0, 1.0, h68.g + 2.6, h68.g + 2.75);
  cb.plane(textTex(64, 96, (x) => { x.fillStyle = '#e8e6e2'; x.fillRect(0, 0, 64, 96); x.fillStyle = '#3a3c3e'; x.beginPath(); x.ellipse(32, 34, 14, 18, 0, 0, 7); x.fill(); x.fillRect(14, 54, 36, 40); }), h68.F, 17.4, 0.08, h68.g + 1.6, 0.9, 1.6);
  // ---- Cândido 178 (west and south fronts) ----
  const r296: P[] = [[-148.9, -253.3], [-157.7, -251.0], [-158.5, -254.2], [-156.0, -254.8], [-156.4, -256.6], [-159.0, -255.9], [-159.1, -256.5], [-150.3, -258.7]];
  const gy = '#7d858a', yl = mats.plaster('#e8e050');
  const w178 = house(cb, {
    a: [-159.1, -256.5], b: [-157.7, -251.0], ring: r296, mass: false, eave: 3.6, parapet: 4.0, wall: yl, plinth: { y: 0.5, c: gy }, cornice: gy,
    bands: [{ y0: 0, y1: 4.0, c: gy, s0: 5.4, s1: 5.7 }],
    openings: [1.6, 4.0].map((s): Opening => ({ kind: 'win', s, w: 0.9, y0: 1.0, h: 1.2, col: '#f2f2ee', fill: 'louvres', frame: { c: gy, w: 0.16 } })),
  });
  const s178 = house(cb, {
    a: [-157.7, -251.0], b: [-148.9, -253.3], ring: r296, mass: false, eave: 3.6, parapet: 4.0, wall: yl, plinth: { y: 0.5, c: gy }, cornice: gy,
    bands: [{ y0: 0, y1: 4.0, c: gy, s0: 0, s1: 0.3 }],
    openings: [
      ...[1.6, 3.6].map((s): Opening => ({ kind: 'win', s, w: 0.9, y0: 1.0, h: 1.2, col: '#f2f2ee', fill: 'louvres', frame: { c: gy, w: 0.16 } })),
      { kind: 'door', s: 6.4, w: 0.9, y0: 0.05, h: 2.5, col: '#f3f3ef', fill: 'glass', cols: 3, rows: 2, frame: { c: gy, w: 0.16 } },
    ],
  });
  for (const h of [w178, s178]) cb.box(paintMat('#f2f2ee', 0.8, 0), h.F, h.L / 2 - 0.8, h.L / 2 + 0.8, 0, 0.12, h.g + 3.9, h.g + 4.5);
  cb.mass(paintMat('#e8e050', 0.9, 0), insetRing(r296, 0.3), w178.g - 0.5, w178.g + 3.6);
  // ---- the João de Deus block (east front, s from the south) ----
  const oj: Opening[] = [
    { kind: 'win', s: 1.8, w: 2.6, y0: 0.1, h: 2.6, col: '#a8c0b8', cols: 2, rows: 1, frame: { c: '#3a3c3e', w: 0.05 } },
    { kind: 'door', s: 4.6, w: 0.9, y0: 0.05, h: 2.6, col: '#c9d8e0', fill: 'glass', cols: 1, rows: 1, frame: { c: '#3a3c3e', w: 0.05 } },
    { kind: 'win', s: 6.2, w: 1.4, y0: 0.4, h: 2.0, col: '#e8eaea', fill: 'louvres', frame: { c: '#3a3c3e', w: 0.05 } },
    { kind: 'win', s: 8.6, w: 2.4, y0: 0.4, h: 2.0, col: '#e8eaea', fill: 'louvres', frame: { c: '#3a3c3e', w: 0.05 } },
    { kind: 'door', s: 10.6, w: 0.9, y0: 0.05, h: 2.6, col: '#3a3c3e', fill: 'glass', cols: 1, rows: 2, frame: { c: '#3a3c3e', w: 0.05 } },
  ];
  for (const s of [1.6, 4.6, 7.6, 10.4]) for (const y0 of [3.6, 6.4, 9.2, 12.0]) oj.push({ kind: 'french', s, w: 1.2, y0, h: 2.1, col: '#efefea', frame: wf, shutter: 0.6 });
  const hj = house(cb, {
    a: [-204.3, 219.6], b: [-207.1, 208.4], ring: [[-204.3, 219.6], [-207.1, 208.4], [-208.2, 208.7], [-208.4, 207.7], [-222.3, 211.4], [-219.2, 223.7]],
    eave: 14.6, wall: W, plinth: { y: 0.1, c: '#5c6164' }, openings: oj,
  });
  for (const s of [0.0, 3.3, 5.3, 7.2, 9.9, 11.3]) cb.box(gran, hj.F, s, s + 0.4, -0.02, 0.06, hj.g, hj.g + 2.9);
  const stripes = new THREE.MeshStandardMaterial({ roughness: 0.5, map: (() => { const t = textTex(8, 16, (x) => { x.fillStyle = '#f4f4f2'; x.fillRect(0, 0, 8, 16); x.fillStyle = '#1d1e20'; x.fillRect(0, 0, 8, 8); }); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; })() });
  cb.b.setUV(stripes, 0.4);
  cb.box(stripes, hj.F, 3.3, 4.1, -0.01, 0.03, hj.g + 0.1, hj.g + 2.6);
  const frost = new THREE.MeshStandardMaterial({ color: '#e8ece8', roughness: 0.3, metalness: 0.1, transparent: true, opacity: 0.8 });
  for (const y of [3.3, 6.1, 8.9, 11.7]) {
    cb.box(paintMat('#ecebe6', 0.8, 0), hj.F, 0, hj.L, 0, 1.2, hj.g + y, hj.g + y + 0.2);
    cb.box(frost, hj.F, 0, hj.L, 1.15, 1.2, hj.g + y + 0.2, hj.g + y + 1.2);
  }
  cb.solid(hj.F, 0, hj.L, 0, 1.2, hj.g + 3.3, hj.g + 3.5);
  // ---- Princesa 8 (west front, s from the north) ----
  const rubble = new THREE.MeshStandardMaterial({ roughness: 0.95, map: (() => { const t = textTex(64, 64, (x) => { x.fillStyle = '#e8e4da'; x.fillRect(0, 0, 64, 64); for (let i = 0; i < 40; i++) { x.fillStyle = ['#b8946a', '#a87a5a', '#c8b08a', '#9a6a4a'][i % 4]; x.fillRect(Math.random() * 60, 20 + Math.random() * 40, 4 + Math.random() * 8, 3 + Math.random() * 4); } }); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; })() });
  cb.b.setUV(rubble, 2.0);
  house(cb, {
    a: [143.9, 248.0], b: [149.4, 269.1], ring: [[143.9, 248.0], [149.4, 269.1], [159.4, 266.3], [153.8, 245.5]],
    eave: 3.6, wall: rubble, wallUV: 2.0, plinth: { y: 0.2, c: '#c9c4b8' }, cornice: '#c9c4b8', openings: [],
  });
  // ---- Dom Pedro V 5 (east front, s from the south) ----
  const stone = { c: '#a8aeb4', w: 0.2, stone: true };
  const h5 = house(cb, {
    a: [-48.5, 297.7], b: [-51.3, 287.9], ring: [[-48.5, 297.7], [-51.3, 287.9], [-59.4, 290.0], [-56.8, 299.7]],
    eave: 3.9, parapet: 4.6, wall: mats.weathered('#e0b898'), wallUV: 2.5, plinth: { y: 0.6, c: '#a8aeb4', stone: true }, cornice: '#d8c8b0',
    bands: [{ y0: 0, y1: 4.6, c: '#a8aeb4', s0: 1.8, s1: 2.2 }, { y0: 0, y1: 4.6, c: '#a8aeb4', s0: 9.6, s1: 10.0 }],
    openings: [
      ...[3.0, 4.3].map((s): Opening => ({ kind: 'win', s, w: 0.9, y0: 1.0, h: 1.6, col: '#6a5a48', cols: 2, rows: 3, frame: stone })),
      { kind: 'door', s: 6.6, w: 0.85, y0: 0.05, h: 2.7, col: '#5a3a22', fill: 'panels', frame: stone, arch: 0.25 },
      { kind: 'win', s: 8.6, w: 0.8, y0: 1.0, h: 1.4, col: '#6a5a48', cols: 2, rows: 3, frame: stone },
    ],
  });
  for (let s = 0.8; s < h5.L - 0.6; s += 1.8) cb.box(paintMat('#c8b8a0', 0.8, 0), h5.F, s, s + 1.2, 0, 0.06, h5.g + 4.0, h5.g + 4.45);
  // ---- José Guimarães 37 (north front, s from the east) ----
  house(cb, {
    a: [-192.6, -231.6], b: [-204.3, -228.3], ring: [[-192.6, -231.6], [-204.3, -228.3], [-202.1, -219.9], [-200.7, -220.2], [-198.5, -220.8], [-198.9, -222.2], [-190.7, -224.5]],
    eave: 3.4, wall: mats.weathered('#ecebe6'), wallUV: 3, plinth: { y: 0.3, c: '#c9c4b8' }, cornice: '#d8d6cf',
    openings: [2.6, 6.8, 9.8].map((s): Opening => ({ kind: 'win', s, w: 1.0, y0: 0.6, h: 1.6, col: '#b8583a', fill: 'panels', frame: { c: '#d8b880', w: 0.18, stone: true } })),
  });
  // ---- w376080730 and w376080731 (west fronts, s from the north) ----
  const mar = { c: '#a8aaae', w: 0.24, stone: true };
  house(cb, {
    a: [-239.9, -185.6], b: [-238.7, -180.6], ring: [[-239.9, -185.6], [-238.7, -180.6], [-231.6, -182.5], [-232.9, -187.3]],
    eave: 3.8, parapet: 4.2, wall: W, plinth: { y: 0.3, c: '#d6d3cb' }, cornice: '#ecebe6',
    openings: [
      { kind: 'door2', s: 1.4, w: 1.2, y0: 0.05, h: 2.7, col: '#6a3420', fill: 'iron', frame: mar, arch: 0.2 },
      { kind: 'win', s: 3.7, w: 0.9, y0: 0.9, h: 1.5, col: '#efefea', cols: 2, rows: 3, frame: mar, arch: 0.15 },
    ],
  });
  house(cb, {
    a: [-241.3, -190.7], b: [-239.9, -185.6], ring: [[-241.3, -190.7], [-239.9, -185.6], [-232.9, -187.3], [-230.5, -188.0], [-231.8, -193.2]],
    eave: 3.8, parapet: 4.2, wall: W, plinth: { y: 0.8, c: '#9a8a84' }, cornice: '#ecebe6',
    openings: [
      { kind: 'win', s: 1.4, w: 0.8, y0: 1.0, h: 1.2, col: '#efefea', cols: 2, rows: 2, frame: wf },
      { kind: 'door', s: 3.4, w: 0.85, y0: 0.05, h: 2.4, col: '#f3f3ef', fill: 'glass', cols: 1, rows: 3, frame: { c: '#9a9ea0', w: 0.16 } },
    ],
  });
  // ---- w376080720 (east front, s from the south) ----
  house(cb, {
    a: [-219.1, -202.1], b: [-220.4, -206.8], ring: [[-219.1, -202.1], [-220.4, -206.8], [-227.9, -204.7], [-226.7, -200.1]],
    eave: 3.8, parapet: 4.4, wall: mats.weathered('#dcb070'), wallUV: 2.5, plinth: { y: 0.5, c: '#5a7ab8' }, cornice: '#e8d8b0',
    openings: [
      { kind: 'win', s: 1.4, w: 0.9, y0: 1.0, h: 1.3, col: '#efefea', cols: 2, rows: 3, frame: { c: '#e8dcc4', w: 0.14 }, arch: 0.25 },
      { kind: 'door', s: 3.4, w: 0.85, y0: 0.05, h: 2.6, col: '#8a5a32', fill: 'glass', cols: 2, rows: 3, frame: { c: '#e8dcc4', w: 0.14 }, arch: 0.3 },
    ],
  });
  // ---- w376222520 (east front, s from the south) ----
  house(cb, {
    a: [-242.3, -164.6], b: [-244.3, -172.0], ring: [[-242.3, -164.6], [-244.3, -172.0], [-254.2, -169.3], [-252.2, -161.7], [-247.1, -163.2]],
    eave: 10.8, wall: mats.plaster('#f0dca0'), plinth: { y: 0.4, c: '#c9b480' },
    openings: [
      { kind: 'door', s: 1.6, w: 0.85, y0: 0.05, h: 2.5, col: '#e8eaea', fill: 'glass', cols: 1, rows: 1, frame: wf },
      { kind: 'win', s: 3.4, w: 1.6, y0: 0.3, h: 2.2, col: '#8e9ca6', cols: 1, rows: 1, frame: wf },
      { kind: 'door', s: 5.4, w: 0.85, y0: 0.05, h: 2.5, col: '#f3f3ef', fill: 'glass', cols: 1, rows: 2, frame: wf },
      ...[2.3, 5.5].flatMap((s) => [3.6, 6.6].map((y0): Opening => ({ kind: 'french', s, w: 1.1, y0, h: 2.1, col: '#efefea', frame: wf, shutter: 0.5 }))),
    ],
    balconies: [3.4, 6.4].flatMap((y) => [{ s0: 1.2, s1: 3.4, y, d: 0.8, rail: '#3a6a4a', edge: '#ecebe6' }, { s0: 4.4, s1: 6.6, y, d: 0.8, rail: '#3a6a4a', edge: '#ecebe6' }]),
  });
  // ---- w376217297 (east front, s from the south) ----
  const gg = '#4a9a5a';
  house(cb, {
    a: [-136.7, -262.2], b: [-138.1, -267.6], ring: [[-136.7, -262.2], [-138.1, -267.6], [-147.6, -265.3], [-149.5, -264.9], [-148.7, -261.5], [-143.3, -262.8], [-142.7, -260.7]],
    eave: 7.0, wall: W, plinth: { y: 0.3, c: '#d6d3cb' },
    bands: [{ y0: 0.3, y1: 7.0, c: gg, s0: 0.4, s1: 2.8 }, { y0: 3.6, y1: 7.0, c: gg, s0: 3.6, s1: 5.4 }],
    openings: [
      { kind: 'win', s: 1.6, w: 1.1, y0: 1.0, h: 1.2, col: '#efefea', frame: wf, shutter: 0.9 },
      { kind: 'door', s: 4.2, w: 0.8, y0: 0.05, h: 2.3, col: '#f3f3ef', fill: 'glass', cols: 1, rows: 3, frame: wf },
      ...[1.6, 4.4].map((s): Opening => ({ kind: 'win', s, w: 1.1, y0: 4.0, h: 1.2, col: '#efefea', frame: wf, shutter: 0.7 })),
    ],
    balconies: [{ s0: 0.6, s1: 5.2, y: 3.2, d: 0.9, rail: '#4a4c4e', edge: '#a8503a' }],
  });
}

const mod: RefModule = {
  name: 'exercito-arcade-ramirez-68',
  ids: [376092886, 376092891, 376092889, 376092890, 376092892, 376092893, 376995184, 376217296, 377478561, 285879833, 289703549, 376080712, 376080730, 376080731, 376080720, 376222520, 376217297],
  build,
};
export default mod;
