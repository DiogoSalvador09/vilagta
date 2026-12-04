// Rua Doutor Teófilo Braga 75 (the pink block with arched loggias over the shops) and prédio w376977569, Rua João de
// Deus 23 / 21 / 19, the 25 de Abril prédios w377302996 / w1537677048, the Arriaga prédios w376067314 / w376067307, Rua
// D. Pedro V 2, Rua Jacinto José de Andrade 57 and the Exército prédios w376998982 / w376222496 and 29, from Diogo's
// photos (Street View 2026-05), on the align.json fronts. Openings in the order the photos show them.
//  - Teófilo Braga 75 (376971689), north front (s from the east): shop fronts, a brown door; three pink floors with
//    salmon arches round recessed balconies.
//  - João de Deus 23 / 21 (377307049 / 377307048), east fronts (s from the south): white two-storey houses over grey
//    stone: a window in a stone frame, the white door; a solid white balcony box and roller windows under ochre panels
//    above. João de Deus 19 (377303013): red-brown mosaic single storey under a pierced parapet: a white louvred window,
//    the white door.
//  - w377302996, west front (s from the north): white with blue frames and corner bands over blue azulejos: a roller
//    window, the dark grilled door, under a pierced parapet.
//  - w1537677048, south front (s from the west): five floors, cream then pink with red pilaster stripes: roller windows,
//    the arched glazed entrance, black-railed balconies.
//  - w376067314, south front (s from the west): white below with roller windows over grey; a glass balcony across, yellow
//    floors above.
//  - w376067307, east front (s from the south): white: the open entrance in a yellow frame, the white double garage door
//    in a stone frame, a grilled roller window; curved green iron balconies with yellow edges above.
//  - Dom Pedro V 2 (289703531), west front (s from the north): salmon then red over a stone dado: two roller windows; a
//    white overhang with a railed parapet and white floors above.
//  - Jacinto 57 (377271852), north front (s from the east): white with a grey line: a small window, the arched window
//    with green casements, the dark door.
//  - w376977569, west front: a blank weathered white wall with a brown door.
//  - w376998982, west front (s from the north): white under a tile eave over grey: a casement in a stone frame, the white
//    glazed double door.
//  - w376222496, east front (s from the south): cream with red frames and red corner pilasters: roller windows, the
//    entrance in a stone frame; white balustraded balconies above.
//  - Exército 29 (376998990), east front (s from the south): peach: the brown glazed door "41", brown louvred windows;
//    peach balcony slabs above.
import * as THREE from 'three';
import { paintMat, rangeRoof, textTex } from './kit';
import type { CB } from './kit';
import type { RefModule } from './index';
import { house, mats, type Opening } from './facade';

function build(cb: CB) {
  const W = mats.plaster('#f6f6f2'), wf = { c: '#ecebe6', w: 0.08 }, dk = { c: '#2a2c2e', w: 0.06 };
  const sf = { c: '#e2dccf', w: 0.18, stone: true };
  // ---- Teófilo Braga 75 (north front, s from the east) ----
  const pk = '#e8a89a', sal = '#d8705a';
  const h75 = house(cb, {
    a: [-353.0, 76.0], b: [-363.6, 78.9],
    ring: [[-353.0, 76.0], [-363.6, 78.9], [-359.6, 93.2], [-349.0, 90.5]],
    eave: 12.4, wall: mats.plaster(pk), base: { y: 3.0, m: mats.plaster('#f2ece0') }, plinth: { y: 0.1, c: '#5c6164' },
    openings: [
      { kind: 'win', s: 1.4, w: 2.4, y0: 0.4, h: 2.2, col: '#3a3c3e', cols: 2, rows: 1, frame: dk },
      { kind: 'door', s: 3.4, w: 0.95, y0: 0.05, h: 2.5, col: '#6a4228', fill: 'glass', cols: 1, rows: 2, frame: wf },
      { kind: 'win', s: 5.6, w: 2.2, y0: 0.3, h: 2.3, col: '#c9ccce', cols: 2, rows: 1, frame: { c: '#c8282a', w: 0.06 } },
      { kind: 'win', s: 8.8, w: 3.2, y0: 0.2, h: 2.4, col: '#2a2c2e', cols: 2, rows: 1, frame: dk },
      ...[2.0, 5.4, 8.8].flatMap((s) => [3.7, 6.5, 9.3].map((y0): Opening => ({ kind: 'french', s, w: 1.1, y0, h: 2.0, col: '#efefea', frame: wf, shutter: 0.5 }))),
    ],
    balconies: [3.5, 6.3, 9.1].flatMap((y) => [2.0, 5.4, 8.8].map((s) => ({ s0: s - 1.3, s1: s + 1.3, y, d: 0.2, rail: '#1d1e20', edge: pk }))),
  });
  for (const s of [2.0, 5.4, 8.8]) for (const y of [3.5, 6.3, 9.1]) {
    const arc = new THREE.Shape(); arc.moveTo(-1.55, 0); arc.lineTo(-1.55, 1.6); arc.absarc(0, 1.6, 1.55, Math.PI, 0, true); arc.lineTo(1.55, 0);
    const hole = new THREE.Path(); hole.moveTo(-1.4, 0); hole.lineTo(1.4, 0); hole.lineTo(1.4, 1.6); hole.absarc(0, 1.6, 1.4, 0, Math.PI, false); hole.lineTo(-1.4, 0); arc.holes.push(hole);
    cb.geo(paintMat(sal, 0.7, 0), new THREE.ExtrudeGeometry(arc, { depth: 0.06, bevelEnabled: false }), h75.F, s, 0.0, h75.g + y);
  }
  // ---- João de Deus 23 / 21 (east fronts, s from the south) and 19 ----
  const ochp = '#e8c878';
  const h21 = house(cb, {
    a: [-143.0, 333.8], b: [-143.8, 331.2], ring: [[-143.0, 333.8], [-143.8, 331.2], [-150.7, 332.9], [-150.1, 335.7]],
    eave: 6.4, wall: W, plinth: { y: 0.6, c: '#9a9ea0', stone: true },
    openings: [
      { kind: 'win', s: 1.4, w: 1.0, y0: 0.9, h: 1.2, col: '#efefea', cols: 2, rows: 1, frame: sf },
      { kind: 'win', s: 1.4, w: 1.0, y0: 4.0, h: 1.2, col: '#efefea', frame: wf, shutter: 0.7 },
    ],
    bands: [{ y0: 5.3, y1: 6.2, c: ochp, s0: 0.8, s1: 2.0 }],
  });
  const h23 = house(cb, {
    a: [-143.8, 331.2], b: [-144.6, 328.2], ring: [[-143.8, 331.2], [-144.6, 328.2], [-156.8, 331.5], [-157.5, 331.7], [-156.5, 335.5], [-155.1, 335.1], [-155.3, 334.1], [-150.7, 332.9]],
    eave: 6.8, wall: W, plinth: { y: 0.6, c: '#9a9ea0', stone: true },
    openings: [
      { kind: 'door', s: 1.4, w: 0.9, y0: 0.05, h: 2.4, col: '#f3f3ef', fill: 'panels', frame: wf, arch: 0.2 },
      { kind: 'win', s: 1.6, w: 1.0, y0: 4.0, h: 1.2, col: '#efefea', frame: wf, shutter: 0.7 },
    ],
    bands: [{ y0: 5.3, y1: 6.2, c: ochp, s0: 1.0, s1: 2.2 }],
  });
  for (const h of [h21, h23]) cb.box(paintMat('#f4f4f0', 0.8, 0), h.F, 0, h.L, 0, 0.8, h.g + 2.9, h.g + 3.9);
  for (let s = 0.4; s < 2.6; s += 0.4) cb.box(paintMat('#c9c6be', 0.6, 0), h21.F, s, s + 0.15, 0.81, 0.82, h21.g + 3.6, h21.g + 3.75);
  const h19 = house(cb, {
    a: [-141.6, 339.0], b: [-143.0, 333.8], ring: [[-141.6, 339.0], [-143.0, 333.8], [-150.1, 335.7], [-148.7, 340.8], [-147.1, 340.4]],
    eave: 3.2, parapet: 3.6, wall: mats.tiles('#9a3e28', 0.08), wallUV: 0.08, plinth: { y: 0.6, c: '#c9c6be', stone: true }, cornice: '#f2f2ee',
    openings: [
      { kind: 'win', s: 1.6, w: 1.1, y0: 0.9, h: 1.1, col: '#f2f2ee', fill: 'louvres', frame: wf },
      { kind: 'door', s: 3.6, w: 0.85, y0: 0.05, h: 2.3, col: '#f3f3ef', fill: 'panels', frame: wf },
    ],
  });
  cb.box(paintMat('#f4f4f0', 0.8, 0), h19.F, 0, h19.L, -0.2, 0.0, h19.g + 3.2, h19.g + 3.65);
  for (let s = 0.5; s < h19.L - 0.3; s += 0.5) cb.box(paintMat('#3a3c3e', 0.8, 0), h19.F, s, s + 0.18, 0.0, 0.01, h19.g + 3.35, h19.g + 3.5);
  // ---- w377302996 (west front, s from the north) ----
  const bl = '#1f4ab8', blf = { c: bl, w: 0.16 };
  const h996 = house(cb, {
    a: [-195.8, 312.9], b: [-194.5, 318.0], ring: [[-195.8, 312.9], [-194.5, 318.0], [-183.4, 315.2], [-184.7, 310.1], [-186.0, 310.4]],
    eave: 3.2, parapet: 3.7, wall: W, base: { y: 1.8, m: mats.azulejo('#2f4f9f', '#8fa8d8'), uv: 0.3 }, plinth: { y: 0.3, c: '#3a3d40', stone: true }, cornice: bl,
    bands: [{ y0: 0, y1: 3.2, c: bl, s0: 0, s1: 0.22 }, { y0: 0, y1: 3.2, c: bl, s0: 5.05, s1: 5.27 }, { y0: 1.8, y1: 1.95, c: bl, p: 0.04 }],
    openings: [
      { kind: 'win', s: 1.6, w: 1.2, y0: 1.0, h: 1.2, col: '#6a5a4a', frame: blf, shutter: 0.9 },
      { kind: 'door', s: 3.6, w: 0.85, y0: 0.05, h: 2.3, col: '#3a3028', fill: 'iron', frame: blf },
    ],
  });
  for (let s = 0.6; s < h996.L - 0.4; s += 0.55) cb.box(paintMat('#3a3c3e', 0.8, 0), h996.F, s, s + 0.2, -0.17, -0.16, h996.g + 3.35, h996.g + 3.5);
  // ---- w1537677048 (south front, s from the west) ----
  const red = '#c8484a';
  const o048: Opening[] = [{ kind: 'door', s: 7.0, w: 1.3, y0: 0.05, h: 2.7, col: '#c9d0d4', fill: 'glass', cols: 2, rows: 3, frame: { c: '#f2f2ee', w: 0.16 }, arch: 0.6 }];
  for (const s of [1.6, 4.4, 9.6, 12.8, 15.8]) o048.push({ kind: 'win', s, w: 1.2, y0: 1.0, h: 1.3, col: '#efefea', frame: { c: '#f2f2ee', w: 0.12 }, shutter: 0.7 });
  for (const s of [1.6, 4.4, 7.0, 9.6, 12.8, 15.8]) for (const y0 of [3.9, 6.8, 9.7, 12.6]) o048.push(s === 9.6 || s === 15.8 ? { kind: 'french', s, w: 1.1, y0: y0 - 0.5, h: 2.0, col: '#efefea', frame: { c: '#f2f2ee', w: 0.12 }, shutter: 0.5 } : { kind: 'win', s, w: 1.1, y0, h: 1.3, col: '#efefea', frame: { c: '#f2f2ee', w: 0.12 }, shutter: 0.6 });
  house(cb, {
    a: [-295.4, 235.5], b: [-277.7, 230.7], ring: [[-295.4, 235.5], [-277.7, 230.7], [-280.7, 219.3], [-298.7, 224.2]],
    eave: 15.4, wall: mats.plaster('#f2d2ae'), plinth: { y: 0.4, c: '#d6d3cb' }, openings: o048,
    bands: [{ y0: 0.4, y1: 15.4, c: '#f0b8a8', s0: 11.2, s1: 18.3 }, ...[3.1, 11.0].map((s) => ({ y0: 0.4, y1: 15.4, c: red, s0: s, s1: s + 0.25 }))],
    balconies: [3.2, 6.1, 9.0, 11.9].flatMap((y) => [9.6, 15.8].map((s) => ({ s0: s - 0.9, s1: s + 0.9, y, d: 0.6, rail: '#1d1e20', edge: '#ecebe6' }))),
  });
  // ---- w376067314 (south front, s from the west) ----
  const h314 = house(cb, {
    a: [-374.0, 6.3], b: [-359.4, 2.6], ring: [[-374.0, 6.3], [-359.4, 2.6], [-361.5, -5.5], [-364.2, -4.8], [-364.7, -4.7], [-369.8, -3.5], [-376.2, -1.8]],
    eave: 12.6, wall: mats.plaster('#f2dc98'), base: { y: 3.0, m: W }, plinth: { y: 0.6, c: '#9a9ea0', stone: true },
    openings: [
      ...[2.0, 5.8, 9.4, 13.0].map((s): Opening => ({ kind: 'win', s, w: 1.6, y0: 0.9, h: 1.3, col: '#efefea', frame: wf, shutter: 0.85 })),
      ...[2.4, 6.4, 10.0, 13.2].flatMap((s) => [3.6, 6.6, 9.6].map((y0): Opening => ({ kind: 'french', s, w: 1.4, y0, h: 2.1, col: '#c9d0d4', cols: 2, rows: 1, frame: wf, shutter: 0.4 }))),
    ],
  });
  const gls = new THREE.MeshStandardMaterial({ color: '#b8ccd4', roughness: 0.1, metalness: 0.3, transparent: true, opacity: 0.45 });
  cb.box(paintMat('#f2f2ee', 0.8, 0), h314.F, 0, h314.L, 0, 1.1, h314.g + 3.0, h314.g + 3.25);
  cb.box(gls, h314.F, 0, h314.L, 1.05, 1.1, h314.g + 3.25, h314.g + 4.25);
  // ---- w376067307 (east front, s from the south) ----
  const ye = '#e8b850', gr = '#2f6a4a';
  const h307 = house(cb, {
    a: [-359.2, -37.1], b: [-361.8, -47.5], ring: [[-359.2, -37.1], [-361.8, -47.5], [-371.2, -45.1], [-368.5, -34.7], [-367.1, -35.1]],
    eave: 13.0, wall: W, plinth: { y: 0.3, c: '#d6d3cb' },
    openings: [
      { kind: 'door', s: 1.2, w: 1.3, y0: 0.05, h: 2.7, col: '#c9d0d4', fill: 'glass', cols: 1, rows: 1, frame: { c: ye, w: 0.25 } },
      { kind: 'door2', s: 4.4, w: 2.8, y0: 0.05, h: 2.6, col: '#f2f2ee', fill: 'panels', frame: { c: '#d8d4cc', w: 0.25, stone: true } },
      { kind: 'win', s: 7.6, w: 1.2, y0: 1.0, h: 1.3, col: '#efefea', fill: 'iron', frame: { c: '#d8d4cc', w: 0.16 } },
      ...[1.4, 4.4, 7.6].flatMap((s) => [3.9, 6.9, 9.8].map((y0): Opening => ({ kind: 'french', s, w: 1.1, y0, h: 2.0, col: '#efefea', frame: wf, shutter: 0.5 }))),
    ],
    balconies: [3.7, 6.7, 9.6].flatMap((y) => [4.4, 7.6].map((s) => ({ s0: s - 1.0, s1: s + 1.0, y, d: 0.6, rail: gr, edge: ye }))),
  });
  void h307;
  // ---- Dom Pedro V 2 (west front, s from the north) ----
  const h2 = house(cb, {
    a: [-22.8, 365.0], b: [-20.4, 373.9], ring: [[-22.8, 365.0], [-20.4, 373.9], [-6.0, 370.1], [-8.2, 361.3]],
    eave: 10.6, wall: W, plinth: { y: 0.5, c: '#e2dccf', stone: true },
    bands: [{ y0: 0.5, y1: 3.0, c: '#e8a080', s0: 0, s1: 4.6 }, { y0: 0.5, y1: 3.0, c: '#b83a2a', s0: 4.6, s1: 9.2 }],
    openings: [
      ...[2.6, 6.6].map((s): Opening => ({ kind: 'win', s, w: 1.7, y0: 1.0, h: 1.3, col: '#efefea', frame: { c: '#f2f2ee', w: 0.1 }, shutter: 0.95 })),
      ...[2.0, 5.0, 8.0].flatMap((s) => [4.0, 7.0].map((y0): Opening => ({ kind: 'french', s, w: 1.1, y0, h: 2.0, col: '#efefea', frame: wf, shutter: 0.5 }))),
    ],
    balconies: [3.8, 6.8].map((y) => ({ s0: 0.2, s1: 9.0, y, d: 0.9, rail: '#f2f2ee', edge: '#ecebe6' })),
  });
  cb.box(paintMat('#f4f4f0', 0.8, 0), h2.F, 0, h2.L, 0, 0.95, h2.g + 3.0, h2.g + 3.8);
  // ---- Jacinto 57 (north front, s from the east) ----
  const h57 = house(cb, {
    a: [-103.5, 346.2], b: [-117.6, 349.6], ring: [[-103.5, 346.2], [-117.6, 349.6], [-116.3, 354.7], [-114.8, 354.3], [-102.2, 351.2]],
    eave: 7.6, wall: W, plinth: { y: 0.3, c: '#d6d3cb' },
    bands: [{ y0: 3.7, y1: 3.8, c: '#a8aaa6', p: 0.02 }],
    openings: [
      { kind: 'win', s: 4.8, w: 0.8, y0: 4.6, h: 0.7, col: '#2a2c2e', cols: 2, rows: 1, frame: wf },
      { kind: 'win', s: 5.8, w: 1.0, y0: 0.9, h: 1.5, col: '#efefea', cols: 2, rows: 3, frame: { c: '#2f6a4a', w: 0.08 }, arch: 0.3 },
      { kind: 'door', s: 10.6, w: 0.9, y0: 0.05, h: 2.3, col: '#2a2c2e', fill: 'panels', frame: wf },
    ],
  });
  void h57;
  // ---- w376977569 (west front): a blank weathered wall with a brown door ----
  house(cb, {
    a: [-372.4, 19.1], b: [-371.3, 23.4], ring: [[-372.4, 19.1], [-371.3, 23.4], [-364.0, 21.6], [-364.5, 19.5], [-363.9, 19.4], [-364.6, 17.1]],
    eave: 4.4, wall: mats.weathered('#f2f0ea'), wallUV: 3, plinth: { y: 0.2, c: '#d6d3cb' },
    openings: [{ kind: 'door', s: 2.2, w: 0.85, y0: 0.05, h: 2.3, col: '#5a3424', fill: 'panels', frame: 'none' }],
  });
  // ---- w376998982 (west front, s from the north) ----
  const h982 = house(cb, {
    a: [-342.5, -159.2], b: [-341.2, -153.8], ring: [[-342.5, -159.2], [-341.2, -153.8], [-327.5, -157.4], [-325.4, -158.0], [-326.8, -163.3]],
    eave: 3.6, wall: mats.plaster('#eef0f2'), plinth: { y: 0.6, c: '#c9c6be', stone: true }, roof: false,
    openings: [
      { kind: 'win', s: 1.9, w: 1.1, y0: 1.0, h: 1.3, col: '#efefea', cols: 2, rows: 2, frame: sf },
      { kind: 'door2', s: 4.4, w: 1.2, y0: 0.05, h: 2.5, col: '#f3f3ef', fill: 'glass', cols: 2, rows: 3, frame: wf },
    ],
  });
  rangeRoof(cb, h982.F, h982.L, 6.0, h982.g + 3.6, 1.4, 0.35, '#b5654a');
  // ---- w376222496 (east front, s from the south) ----
  const rf = { c: red, w: 0.18 };
  const o496: Opening[] = [
    ...[2.0, 4.6, 7.6, 10.5].map((s): Opening => ({ kind: 'win', s, w: 1.2, y0: 1.0, h: 1.3, col: '#efefea', frame: rf, shutter: 0.7 })),
    { kind: 'door', s: 12.6, w: 1.1, y0: 0.05, h: 2.6, col: '#3a3c3e', fill: 'glass', cols: 1, rows: 2, frame: { c: '#e2dccf', w: 0.2, stone: true } },
    { kind: 'win', s: 14.6, w: 1.8, y0: 0.9, h: 1.5, col: '#efefea', frame: rf, shutter: 0.95 },
  ];
  for (const s of [2.0, 4.6, 7.6, 10.5, 14.2]) for (const y0 of [3.8, 6.6, 9.4, 12.2]) o496.push(s === 4.6 || s === 10.5 ? { kind: 'french', s, w: 1.1, y0, h: 2.0, col: '#efefea', frame: rf, shutter: 0.5 } : { kind: 'win', s, w: 1.2, y0: y0 + 0.4, h: 1.3, col: '#efefea', frame: rf, shutter: 0.6 });
  const h496 = house(cb, {
    a: [-263.6, -244.9], b: [-267.4, -260.2], ring: [[-263.6, -244.9], [-267.4, -260.2], [-281.3, -256.7], [-277.4, -241.5], [-273.2, -242.5]],
    eave: 14.4, wall: mats.plaster('#f2ead8'), plinth: { y: 0.5, c: '#e2dccf', stone: true }, cornice: red, openings: o496,
    bands: [{ y0: 0, y1: 14.4, c: red, s0: 0, s1: 0.3 }, { y0: 0, y1: 14.4, c: red, s0: 15.5, s1: 15.8 }],
  });
  const balu = new THREE.MeshStandardMaterial({ roughness: 0.7, transparent: true, alphaTest: 0.5, map: (() => { const t = textTex(16, 16, (x) => { x.clearRect(0, 0, 16, 16); x.fillStyle = '#f4f2ec'; x.fillRect(0, 0, 16, 3); x.fillRect(0, 13, 16, 3); x.beginPath(); x.ellipse(8, 8, 3, 6, 0, 0, 7); x.fill(); }); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; })() });
  cb.b.setUV(balu, 0.3);
  for (const s of [4.6, 10.5]) for (const y of [3.6, 6.4, 9.2, 12.0]) { cb.box(paintMat('#f4f2ec', 0.8, 0), h496.F, s - 1.1, s + 1.1, 0, 0.8, h496.g + y, h496.g + y + 0.2); cb.box(balu, h496.F, s - 1.1, s + 1.1, 0.72, 0.8, h496.g + y + 0.2, h496.g + y + 1.05); }
  // ---- Exército 29 (east front, s from the south) ----
  const pch = mats.plaster('#f0c8a8');
  const h29 = house(cb, {
    a: [-305.8, -193.2], b: [-307.7, -200.7], ring: [[-305.8, -193.2], [-307.7, -200.7], [-319.3, -197.6], [-317.3, -190.2]],
    eave: 8.0, wall: pch, plinth: { y: 0.6, c: '#e8c8a8' },
    openings: [
      { kind: 'door', s: 1.4, w: 0.85, y0: 0.05, h: 2.4, col: '#8a5a32', fill: 'glass', cols: 1, rows: 2, frame: { c: '#e8d8c0', w: 0.14 } },
      ...[3.6, 6.4].map((s): Opening => ({ kind: 'win', s, w: 1.4, y0: 0.9, h: 1.3, col: '#6a3a22', fill: 'louvres', frame: { c: '#e8d8c0', w: 0.14 } })),
      ...[1.6, 4.0, 6.4].map((s): Opening => ({ kind: 'french', s, w: 1.1, y0: 3.8, h: 2.0, col: '#6a3a22', fill: 'louvres', frame: wf })),
    ],
    balconies: [{ s0: 0.4, s1: 7.3, y: 3.5, d: 0.8, rail: '#7a4a2a', edge: '#f0d0b0', front: '#f0c8a8', solid: 0.9 }],
  });
  void h29;
}

const mod: RefModule = {
  name: 'teofilo-75-pink-arches',
  ids: [376971689, 377307049, 377307048, 377303013, 377302996, 1537677048, 376067314, 376067307, 289703531, 377271852, 376977569, 376998982, 376222496, 376998990, 376971695, 376971694],
  build,
};
export default mod;
