// Family Vet (the corner of 25 de Abril 69), Centro Óptico do Sul (Teófilo Braga prédio w376971699), the Arriaga
// prédios w376067313 / w376995250 / w376995256 / w376995258, Rua Dr. José Guimarães 53 and prédio w376217331, the
// Edifício Luz do Guadiana, Rua D. Pedro V 4, Rua Dr. António Passos 11 and Rua Almirante Cândido dos Reis 4, from
// Diogo's photos (Street View 2023-08 to 2026-05), on the align.json fronts. Openings in the order the photos show them.
//  - Family Vet (377307046), west front (s from the north): white below: the red-framed glazed front with the paw logo,
//    the pointed-arch red door; pink above with a solid projecting balcony.
//  - w376971699, south front (s from the west): cream with ochre pilasters: shop windows under two black awnings
//    ("CENTRO ÓPTICO DO SUL"); ochre-framed windows and iron balconies above.
//  - w376067313, south front (s from the west): yellow and white: the recessed entrance, three numbered white sectional
//    garage doors; a glass-balustrade balcony across the first floor.
//  - w376995250, south front (s from the west): white over stone tiles: a dark-framed glazed window, a roller window, the
//    dark entrance.
//  - w376995256 / w376995258, east fronts (s from the south): the cream house with a brown ironwork double door and white
//    casements in stone frames, then the house in red-brown mosaic with ochre stripes and a white-railed balcony.
//  - José Guimarães 53 (376217329), east front (s from the south): cream under a tiled roof over a stone dado: green
//    casements in stone frames either side of the brown grilled door.
//  - w376217331, west front (s from the north): white with yellow panels round the openings over grey marble: a roller
//    window, the white door, grille doors; a balcony slab above.
//  - Edifício Luz do Guadiana (376217315), west front (s from the north): six floors, white pilasters and grey panels,
//    dark roller shutters over black railings, a grey dado.
//  - Dom Pedro V 4 (289703529), west front (s from the north): white then terracotta: roller windows; a white-railed
//    balcony with terracotta panels above.
//  - Passos 11 (377271885), east front (s from the south): white: the white door, a roller window, a dark door; a long
//    iron balcony above.
//  - Cândido dos Reis 4 (289701180), west front (s from the north): a derelict white wall with three filled windows
//    under a parapet with a diamond moulding.
import * as THREE from 'three';
import { paintMat, rangeRoof, textTex } from './kit';
import type { CB } from './kit';
import type { RefModule } from './index';
import { house, mats, type Opening } from './facade';

function build(cb: CB) {
  const W = mats.plaster('#f6f6f2'), wf = { c: '#ecebe6', w: 0.08 };
  // ---- Family Vet (west front, s from the north) ----
  const rd = { c: '#c8282a', w: 0.09 };
  const hv = house(cb, {
    a: [-201.0, 292.2], b: [-200.2, 295.2], ring: [[-201.0, 292.2], [-200.2, 295.2], [-197.4, 294.4], [-198.1, 291.5]],
    eave: 11.0, wall: mats.plaster('#f0c4b4'), base: { y: 3.0, m: W }, plinth: { y: 0.15, c: '#d6d3cb' },
    openings: [
      { kind: 'win', s: 1.0, w: 1.6, y0: 0.2, h: 2.5, col: '#c9d0d4', cols: 2, rows: 3, frame: rd },
      { kind: 'door', s: 2.5, w: 0.8, y0: 0.05, h: 2.4, col: '#b8282a', fill: 'glass', cols: 1, rows: 2, frame: rd, arch: 0.4 },
      ...[3.9, 6.9].map((y0): Opening => ({ kind: 'win', s: 2.4, w: 0.9, y0, h: 1.2, col: '#efefea', frame: rd, shutter: 0.5 })),
    ],
  });
  cb.box(paintMat('#ecd8b8', 0.9, 0), hv.F, 1.6, 3.1, 0, 1.0, hv.g + 3.0, hv.g + 3.9);
  cb.plane(textTex(128, 64, (x) => { x.clearRect(0, 0, 128, 64); x.fillStyle = '#a85a3a'; x.beginPath(); x.arc(64, 20, 14, 0, 7); x.lineWidth = 3; x.strokeStyle = '#a85a3a'; x.stroke(); x.font = 'bold 18px serif'; x.textAlign = 'center'; x.fillText('Family Vet', 64, 54); }), hv.F, 1.0, 0.05, hv.g + 1.3, 1.2, 0.6, { transparent: true });
  // ---- Centro Óptico do Sul (south front, s from the west) ----
  const och = '#e0b060', of = { c: och, w: 0.18 }, dk = { c: '#2a2c2e', w: 0.06 };
  const hop = house(cb, {
    a: [-355.5, 65.4], b: [-347.0, 63.2],
    ring: [[-355.5, 65.4], [-347.0, 63.2], [-347.7, 60.7], [-344.9, 60.0], [-344.3, 62.4], [-341.7, 61.7], [-342.7, 57.6], [-344.1, 57.9], [-347.4, 54.1], [-348.1, 51.7], [-351.0, 52.4], [-351.7, 49.7], [-363.9, 52.9], [-360.4, 66.7], [-358.3, 66.2], [-358.9, 63.7], [-356.1, 63.0]],
    eave: 13.2, wall: mats.plaster('#f2e6cc'), plinth: { y: 0.3, c: och },
    bands: [{ y0: 0, y1: 2.8, c: och, s0: 0, s1: 0.4 }, { y0: 0, y1: 2.8, c: och, s0: 4.0, s1: 4.4 }, { y0: 0, y1: 2.8, c: och, s0: 8.4, s1: 8.8 }],
    openings: [
      { kind: 'win', s: 2.2, w: 3.2, y0: 0.3, h: 2.3, col: '#c9ccce', cols: 2, rows: 1, frame: dk },
      { kind: 'door', s: 5.2, w: 1.2, y0: 0.05, h: 2.5, col: '#3a3c3e', fill: 'glass', cols: 1, rows: 1, frame: dk },
      { kind: 'win', s: 7.2, w: 2.0, y0: 0.3, h: 2.3, col: '#c9ccce', cols: 1, rows: 1, frame: dk },
      ...[1.8, 4.4, 7.0].flatMap((s) => [3.9, 6.9, 9.9].map((y0): Opening => ({ kind: 'french', s, w: 1.1, y0, h: 2.0, col: '#efefea', frame: of, shutter: 0.5 }))),
    ],
    balconies: [3.7, 6.7, 9.7].flatMap((y) => [1.8, 7.0].map((s) => ({ s0: s - 0.9, s1: s + 0.9, y, d: 0.5, rail: '#1d1e20', edge: '#ecebe6' }))),
  });
  const aw = paintMat('#1d1e20', 0.7, 0);
  for (const [s0, s1] of [[0.4, 4.0], [4.4, 8.6]]) {
    const sh = new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(1.1, -0.55), new THREE.Vector2(1.1, -0.8), new THREE.Vector2(0, -0.05)]);
    const g = new THREE.ExtrudeGeometry(sh, { depth: s1 - s0, bevelEnabled: false }); g.rotateY(-Math.PI / 2); g.translate((s1 - s0) / 2, 0, 0);
    cb.geo(aw, g, hop.F, (s0 + s1) / 2, 0, hop.g + 3.1);
  }
  cb.plane(textTex(512, 48, (x) => { x.fillStyle = '#1d1e20'; x.fillRect(0, 0, 512, 48); x.fillStyle = '#f2ead8'; x.font = 'bold 30px serif'; x.textAlign = 'center'; x.fillText('CENTRO ÓPTICO DO SUL', 256, 34); }), hop.F, 6.5, 1.13, hop.g + 2.42, 4.0, 0.32);
  // ---- w376067313 (south front, s from the west) ----
  const ye = '#f0c050';
  const h313 = house(cb, {
    a: [-359.4, 2.6], b: [-349.8, 0.2], ring: [[-359.4, 2.6], [-349.8, 0.2], [-351.9, -8.0], [-361.5, -5.5]],
    eave: 12.8, wall: mats.plaster('#f2dc98'), base: { y: 3.0, m: W }, plinth: { y: 0.6, c: '#9a9ea0', stone: true },
    bands: [...[2.0, 4.6, 7.2, 9.6].map((s) => ({ y0: 0.6, y1: 3.0, c: ye, s0: s, s1: s + 0.3 }))],
    openings: [
      { kind: 'door', s: 1.0, w: 1.0, y0: 0.05, h: 2.6, col: '#c9d0d4', fill: 'glass', cols: 1, rows: 2, frame: wf },
      ...[3.3, 5.9, 8.4].map((s): Opening => ({ kind: 'door2', s, w: 2.2, y0: 0.05, h: 2.4, col: '#f2f0e8', fill: 'panels', frame: wf })),
      ...[1.6, 4.4, 7.4].flatMap((s) => [3.6, 6.6, 9.6].map((y0): Opening => ({ kind: 'french', s, w: 1.3, y0, h: 2.1, col: '#c9d0d4', cols: 2, rows: 1, frame: wf }))),
    ],
  });
  const gls = new THREE.MeshStandardMaterial({ color: '#b8ccd4', roughness: 0.1, metalness: 0.3, transparent: true, opacity: 0.45 });
  cb.box(paintMat('#f2f2ee', 0.8, 0), h313.F, 0, h313.L, 0, 1.1, h313.g + 3.0, h313.g + 3.25);
  cb.box(gls, h313.F, 0, h313.L, 1.05, 1.1, h313.g + 3.25, h313.g + 4.25);
  cb.box(paintMat('#c9ccce', 0.3, 0.6), h313.F, 0, h313.L, 1.0, 1.12, h313.g + 4.25, h313.g + 4.32);
  // ---- w376995250 (south front, s from the west) ----
  house(cb, {
    a: [-356.5, -63.4], b: [-343.5, -66.9], ring: [[-356.5, -63.4], [-343.5, -66.9], [-346.6, -78.5], [-350.2, -77.6], [-351.7, -84.0], [-361.2, -81.6]],
    eave: 13.4, wall: W, base: { y: 1.0, m: mats.tiles('#d8d4cc', 0.5) }, plinth: { y: 0.05, c: '#9a9ea0' },
    openings: [
      { kind: 'win', s: 2.2, w: 2.2, y0: 0.9, h: 1.6, col: '#c9d0d4', cols: 2, rows: 1, frame: dk },
      { kind: 'win', s: 7.4, w: 1.3, y0: 1.0, h: 1.3, col: '#efefea', frame: { c: '#c9ccce', w: 0.1 }, shutter: 0.7 },
      { kind: 'door', s: 9.4, w: 1.2, y0: 0.05, h: 2.5, col: '#2a2c2e', fill: 'glass', cols: 1, rows: 1, frame: dk },
      { kind: 'win', s: 11.8, w: 1.3, y0: 1.0, h: 1.3, col: '#efefea', frame: { c: '#c9ccce', w: 0.1 }, shutter: 0.7 },
      ...[2.2, 5.4, 8.6, 11.8].flatMap((s) => [3.9, 6.9, 9.9].map((y0): Opening => ({ kind: 'win', s, w: 1.4, y0, h: 1.3, col: '#efefea', frame: wf, shutter: 0.6 }))),
    ],
  });
  // ---- w376995256 / w376995258 (east fronts, s from the south) ----
  const cr = mats.plaster('#f0e4c8'), sfr = { c: '#e2d2b0', w: 0.18, stone: true }, brn = '#6a3a22';
  const h256 = house(cb, {
    a: [-337.0, -102.7], b: [-338.0, -106.3], ring: [[-337.0, -102.7], [-338.0, -106.3], [-346.8, -103.9], [-349.6, -103.2], [-348.7, -99.7], [-345.9, -100.4]],
    eave: 6.6, wall: cr, plinth: { y: 0.7, c: '#e8d4b0', stone: true },
    openings: [
      { kind: 'door2', s: 1.3, w: 1.2, y0: 0.05, h: 2.5, col: brn, fill: 'iron', frame: sfr },
      { kind: 'win', s: 2.9, w: 0.9, y0: 0.9, h: 1.4, col: '#efefea', cols: 2, rows: 3, frame: sfr },
      ...[1.2, 2.9].map((s): Opening => ({ kind: 'win', s, w: 1.0, y0: 4.0, h: 1.2, col: '#efefea', frame: wf, shutter: 0.6 })),
    ],
    balconies: [{ s0: 0, s1: 3.7, y: 3.3, d: 0.8, rail: '#f2f2ee', edge: '#f2f2ee' }],
  });
  for (let s = 0.3; s < 3.5; s += 0.45) cb.geo(paintMat('#d8c8a8', 0.8, 0), new THREE.CircleGeometry(0.08, 10), h256.F, s, 0.81, h256.g + 3.38);
  house(cb, {
    a: [-338.0, -106.3], b: [-339.1, -110.7], ring: [[-338.0, -106.3], [-339.1, -110.7], [-347.9, -108.3], [-346.8, -103.9]],
    eave: 6.4, wall: mats.tiles('#a0482e', 0.1), wallUV: 0.1, plinth: { y: 0.7, c: '#d8c8a8', stone: true },
    bands: [{ y0: 0.7, y1: 6.4, c: '#d8a040', s0: 2.0, s1: 2.35 }, { y0: 2.15, y1: 2.85, c: '#d8a040', s0: 0.3, s1: 1.8 }, { y0: 5.5, y1: 6.2, c: '#d8a040', s0: 0.3, s1: 1.8 }],
    openings: [
      ...[1.0, 3.3].map((s): Opening => ({ kind: 'win', s, w: 1.1, y0: 0.9, h: 1.2, col: '#efefea', frame: wf, shutter: 0.6 })),
      ...[1.0, 3.3].map((s): Opening => ({ kind: 'french', s, w: 1.0, y0: 3.6, h: 1.9, col: '#efefea', frame: wf, shutter: 0.5 })),
    ],
    balconies: [{ s0: 0.2, s1: 4.5, y: 3.3, d: 0.8, rail: '#f2f2ee', edge: '#d8a040', front: '#d8a040', solid: 0.25 }],
  });
  // ---- José Guimarães 53 (east front, s from the south) ----
  const sf2 = { c: '#e2d8c4', w: 0.18, stone: true };
  const h53 = house(cb, {
    a: [-207.0, -285.7], b: [-209.4, -294.4], ring: [[-207.0, -285.7], [-209.4, -294.4], [-219.5, -291.6], [-217.3, -283.2]],
    eave: 4.2, wall: mats.plaster('#f0e6cc'), plinth: { y: 0.7, c: '#d8d0bc', stone: true }, roof: false,
    openings: [
      { kind: 'win', s: 2.4, w: 1.1, y0: 1.0, h: 1.4, col: '#efefea', cols: 2, rows: 3, frame: { c: '#2f6a4a', w: 0.06 } },
      { kind: 'door', s: 4.6, w: 0.95, y0: 0.05, h: 2.5, col: '#4a2e20', fill: 'panels', frame: sf2 },
      { kind: 'win', s: 6.8, w: 1.1, y0: 1.0, h: 1.4, col: '#efefea', cols: 2, rows: 3, frame: { c: '#2f6a4a', w: 0.06 } },
    ],
  });
  for (const s of [2.4, 6.8]) cb.box(paintMat('#e2d8c4', 0.8, 0), h53.F, s - 0.75, s + 0.75, 0, 0.06, h53.g + 0.85, h53.g + 2.55);
  rangeRoof(cb, h53.F, h53.L, 8.4, h53.g + 4.2, 2.0, 0.3, '#a8583a');
  // ---- w376217331 (west front, s from the north) ----
  const yel = '#e8c050';
  const h331 = house(cb, {
    a: [-231.2, -279.7], b: [-229.6, -273.8], ring: [[-231.2, -279.7], [-229.6, -273.8], [-219.6, -276.4], [-219.0, -276.5], [-220.4, -282.4]],
    eave: 7.4, wall: W, plinth: { y: 0.6, c: '#5c6164', stone: true },
    bands: [{ y0: 0.6, y1: 2.9, c: yel, s0: 0.4, s1: 2.8 }, { y0: 0.6, y1: 2.9, c: yel, s0: 2.9, s1: 4.0 }],
    openings: [
      { kind: 'win', s: 1.6, w: 1.4, y0: 1.0, h: 1.3, col: '#efefea', frame: { c: '#3a3c3e', w: 0.06 }, shutter: 0.6 },
      { kind: 'door', s: 3.45, w: 0.85, y0: 0.05, h: 2.4, col: '#f3f3ef', fill: 'panels', frame: wf },
      { kind: 'door', s: 4.7, w: 0.8, y0: 0.05, h: 2.4, col: '#9aa0a4', fill: 'iron', frame: wf },
      { kind: 'door', s: 5.6, w: 0.6, y0: 0.05, h: 2.4, col: '#1d1e20', fill: 'iron', frame: { c: '#d8d4cc', w: 0.14, stone: true } },
      ...[1.6, 4.2].map((s): Opening => ({ kind: 'french', s, w: 1.1, y0: 3.6, h: 2.0, col: '#efefea', frame: wf, shutter: 0.5 })),
    ],
    balconies: [{ s0: 0, s1: 6.1, y: 3.3, d: 1.1, rail: '#f2f2ee', edge: '#ecebe6' }],
  });
  void h331;
  // ---- Edifício Luz do Guadiana (west front, s from the north) ----
  const o315: Opening[] = [];
  for (let s = 2.0; s < 29; s += 3.4) {
    o315.push({ kind: 'win', s, w: 1.6, y0: 1.2, h: 1.4, col: '#3a3c3e', fill: 'iron', frame: wf });
    for (let y0 = 3.4; y0 < 17; y0 += 2.9) o315.push({ kind: 'french', s, w: 1.6, y0, h: 2.1, col: '#5a5e62', frame: wf, shutter: 0.55 });
  }
  const h315 = house(cb, {
    a: [-262.6, -277.5], b: [-254.8, -248.9], ring: [[-262.6, -277.5], [-254.8, -248.9], [-245.3, -251.5], [-241.5, -252.5], [-233.2, -254.8], [-240.6, -283.3]],
    eave: 18.0, wall: mats.plaster('#9a9ea2'), plinth: { y: 1.2, c: '#6a6e72', stone: true }, openings: o315,
  });
  for (let s = 0.2; s < 29.5; s += 3.4) cb.box(paintMat('#f2f2ee', 0.8, 0), h315.F, s, s + 0.4, 0, 0.12, h315.g, h315.g + 18.0);
  for (let s = 2.0; s < 29; s += 3.4) for (let y = 3.4; y < 17; y += 2.9) cb.box(paintMat('#1d1e20', 0.5, 0.3), h315.F, s - 0.8, s + 0.8, 0.12, 0.16, h315.g + y + 0.05, h315.g + y + 1.0);
  // ---- Dom Pedro V 4 (west front, s from the north) ----
  const tc = '#a8604e';
  const h4 = house(cb, {
    a: [-25.4, 355.8], b: [-22.8, 365.0], ring: [[-25.4, 355.8], [-22.8, 365.0], [-8.2, 361.3], [-10.8, 352.1]],
    eave: 10.0, wall: W, plinth: { y: 0.4, c: '#d6d3cb' },
    bands: [{ y0: 0.4, y1: 3.0, c: tc, s0: 6.0, s1: 9.6 }, { y0: 0, y1: 3.0, c: tc, s0: 0, s1: 0.3 }],
    openings: [
      { kind: 'win', s: 3.4, w: 1.7, y0: 1.0, h: 1.4, col: '#efefea', frame: { c: '#e2d8c4', w: 0.12 }, shutter: 0.95 },
      { kind: 'win', s: 7.8, w: 1.7, y0: 1.0, h: 1.4, col: '#efefea', frame: { c: '#e2d8c4', w: 0.12 }, shutter: 0.95 },
      ...[1.6, 4.6, 7.8].flatMap((s) => [3.9, 6.9].map((y0): Opening => ({ kind: 'french', s, w: 1.1, y0, h: 2.0, col: '#efefea', frame: wf, shutter: 0.5 }))),
    ],
    balconies: [3.7, 6.7].map((y) => ({ s0: 0.3, s1: 9.3, y, d: 1.0, rail: '#f2f2ee', edge: '#ecebe6' })),
  });
  for (const y of [3.7, 6.7]) for (const s of [2.4, 5.6, 8.4]) cb.box(paintMat(tc, 0.8, 0), h4.F, s - 0.6, s + 0.6, 0.96, 1.02, h4.g + y + 0.2, h4.g + y + 0.8);
  // ---- Passos 11 (east front, s from the south) ----
  house(cb, {
    a: [-66.0, 352.7], b: [-67.2, 348.0], ring: [[-66.0, 352.7], [-67.2, 348.0], [-69.6, 348.6], [-70.3, 346.0], [-67.8, 345.4], [-68.0, 344.8], [-76.4, 347.0], [-75.6, 350.0], [-77.5, 350.5], [-76.2, 355.3]],
    eave: 8.4, wall: W, base: { y: 3.0, m: mats.tiles('#c8c0b8', 0.6) }, plinth: { y: 0.05, c: '#8a8e92' },
    openings: [
      { kind: 'door', s: 0.8, w: 0.85, y0: 0.05, h: 2.5, col: '#f3f3ef', fill: 'panels', frame: wf },
      { kind: 'win', s: 2.5, w: 1.3, y0: 0.9, h: 1.2, col: '#efefea', frame: wf, shutter: 0.8 },
      { kind: 'door', s: 4.1, w: 0.8, y0: 0.05, h: 2.4, col: '#3a3028', fill: 'glass', cols: 1, rows: 2, frame: wf },
      ...[1.4, 3.6].map((s): Opening => ({ kind: 'french', s, w: 1.2, y0: 3.8, h: 2.0, col: '#efefea', frame: wf, shutter: 0.6 })),
    ],
    balconies: [{ s0: 0, s1: 4.85, y: 3.6, d: 1.0, rail: '#1d1e20', edge: '#ecebe6' }],
  });
  // ---- Cândido dos Reis 4 (west front, s from the north): derelict ----
  const hc4 = house(cb, {
    a: [6.5, 352.7], b: [9.0, 361.6], ring: [[6.5, 352.7], [9.0, 361.6], [18.5, 358.7], [16.1, 350.0]],
    eave: 3.8, parapet: 4.6, wall: mats.weathered('#ecebe6'), wallUV: 2.5, plinth: { y: 0.6, c: '#c9c4b8' }, cornice: '#d8d6cf',
    openings: [1.8, 4.8, 7.6].map((s): Opening => ({ kind: 'win', s, w: 1.3, y0: 1.0, h: 1.3, col: '#e0d8cc', fill: 'panels', frame: { c: '#d8d0bc', w: 0.16 } })),
  });
  for (const s of [2.2, 6.8]) {
    const dia = new THREE.Shape([new THREE.Vector2(-0.9, 0), new THREE.Vector2(0, 0.25), new THREE.Vector2(0.9, 0), new THREE.Vector2(0, -0.25)]);
    cb.geo(paintMat('#e2ded4', 0.8, 0), new THREE.ExtrudeGeometry(dia, { depth: 0.06, bevelEnabled: false }), hc4.F, s, 0.0, hc4.g + 4.15);
  }
}

const mod: RefModule = {
  name: 'family-vet-optico-do-sul',
  ids: [377307046, 376971699, 376067313, 376995250, 376995256, 376995258, 376217329, 376217331, 376217315, 289703529, 377271885, 289701180],
  build,
};
export default mod;
