// The shop row on Rua General Humberto Delgado 55-67 (OSM 377478566 "Talho do Rui", with the entrance pieces in its
// front 377484817 / 377482068-72 / 377484818 / 377484819), Rua Almirante Cândido dos Reis 174 / 9 / 20-A, Avenida da
// República 57, Rua Jornal do Algarve 14 / 21-A and prédios on Arriaga, Exército, Ramirez and 25 de Abril, from Diogo's
// photos (Street View 2026-05 / 2024-09), on the align.json fronts. Openings in the order the photos show them.
//  - The shop row, north front (s from the east): four storeys faced in beige stone slabs: the dietética, Isaura Piquete
//    cabeleireiro (59), Talho do Rui, the glazed entrance 61, MBY, the phone-repair shop, Mest real estate, more shops;
//    roller windows and black-railed balconies above.
//  - w376236583, west front (s from the north): white single storey under green bands: the green grille door, the
//    window behind green louvres.
//  - Cândido 174 (281810259), west front (s from the north): yellow: the brown louvred window, a red-painted doorway,
//    the brown door.
//  - Cândido 9 (289698521), east front (s from the south): a beige two-storey being redone behind green mesh hoarding.
//  - w376222530, south front (s from the west): weathered yellow over marble slabs under a tiled pierced parapet: a
//    narrow door, two casement windows, the grille door in a stone frame.
//  - w282030013, west front (s from the north): white, three storeys, cream stone frames: the recessed entrance in a
//    grey stone strip.
//  - República 57 (285870787), west front (s from the north): a derelict single storey: a rusty vent, the grey metal
//    double door.
//  - w376995188, east front (s from the south): white, four storeys: a roller window in a grey frame, two white doors in
//    grey frames; a balcony slab above.
//  - w377497689, south front (s from the west): pale blue-grey, three storeys: windows, the brown door.
//  - w281810268, east front (s from the south): white single storey with blue trims: a louvred window, the white door.
//  - Jornal 14 (285878897), west front (s from the north): modern: a wood-look band over the grey roller garage door, a
//    grey-slatted window above.
import * as THREE from 'three';
import { paintMat, textTex, type P } from './kit';
import type { CB } from './kit';
import type { RefModule } from './index';
import { house, insetRing, mats, type Opening } from './facade';

function build(cb: CB) {
  const W = mats.plaster('#f6f6f2'), wf = { c: '#ecebe6', w: 0.08 }, brown = '#5a3a22', blk = '#1d1e20';
  const sign = (w: number, h: number, draw: (x: CanvasRenderingContext2D) => void) => textTex(Math.round(w * 64), Math.round(h * 64), draw);
  // ---- the shop row (north front, s from the east) ----
  const slab = mats.tiles('#e6d8c0', 0.9);
  const o: Opening[] = [];
  const shop = (s: number, w: number) => o.push({ kind: 'win', s, w, y0: 0.1, h: 2.6, col: '#8e9ca6', cols: Math.max(1, Math.round(w / 1.6)), rows: 1, frame: { c: '#2c2e30', w: 0.06 } });
  const door = (s: number) => o.push({ kind: 'door', s, w: 0.9, y0: 0.05, h: 2.6, col: '#d8dcde', fill: 'glass', cols: 1, rows: 1, frame: { c: '#2c2e30', w: 0.06 } });
  shop(2.6, 3.4); door(5.0); shop(7.6, 3.0); shop(12.4, 4.2); door(15.9); shop(19.0, 2.0); shop(24.0, 5.0); door(27.4); shop(31.0, 3.2); shop(36.0, 3.0); door(38.6); shop(41.0, 2.4);
  const bal: { s0: number; s1: number; y: number; d: number; rail: string; edge: string }[] = [];
  for (let s = 2.0; s < 42.5; s += 3.4) for (const [k, y0] of [3.8, 6.6, 9.4, 12.2].entries()) {
    const withBal = (Math.round(s / 3.4) + k) % 2 === 0;
    o.push(withBal ? { kind: 'french', s, w: 1.1, y0: y0 - 0.3, h: 2.1, col: '#efefea', frame: wf, shutter: 0.5 } : { kind: 'win', s, w: 1.3, y0, h: 1.3, col: '#efefea', frame: wf, shutter: 0.7 });
    if (withBal) bal.push({ s0: s - 0.9, s1: s + 0.9, y: y0 - 0.4, d: 0.8, rail: blk, edge: '#ecebe6' });
  }
  const row = house(cb, {
    a: [-190.5, 161.8], b: [-232.5, 172.5],
    ring: [[-190.5, 161.8], [-189.9, 164.1], [-193.2, 164.9], [-192.2, 168.8], [-188.9, 167.9], [-186.4, 177.2], [-190.1, 178.1], [-189.0, 182.4], [-185.3, 181.4], [-183.7, 187.0], [-196.3, 190.3], [-199.4, 179.2], [-212.5, 182.6], [-215.6, 183.3], [-216.5, 180.0], [-229.7, 183.5], [-232.5, 172.5]],
    eave: 15.0, wall: slab, wallUV: 0.9, plinth: { y: 0.1, c: '#b8a488' },
    openings: o, balconies: bal,
  });
  cb.b.setUV(slab, 0.9);
  const F = row.F, g = row.g, sy = g + 3.05;
  cb.plane(sign(3.0, 0.5, (x) => { x.fillStyle = '#c8d850'; x.fillRect(0, 0, 192, 32); x.fillStyle = '#3a5a2a'; x.font = 'bold 20px sans-serif'; x.fillText('Dietética', 50, 23); }), F, 2.6, 0.03, sy, 3.0, 0.5);
  cb.plane(sign(2.4, 0.4, (x) => { x.fillStyle = '#2c2e30'; x.fillRect(0, 0, 154, 26); x.fillStyle = '#e8d8b8'; x.font = 'italic 15px serif'; x.fillText('Isaura Piquete', 20, 18); }), F, 7.6, 0.03, sy, 2.4, 0.4);
  cb.plane(sign(3.2, 0.6, (x) => { x.fillStyle = '#8a1a1a'; x.fillRect(0, 0, 205, 38); x.fillStyle = '#f0d890'; x.font = 'bold 24px serif'; x.fillText('TALHO DO RUI', 14, 28); }), F, 12.4, 0.03, sy, 3.2, 0.6);
  cb.plane(sign(1.0, 0.5, (x) => { x.fillStyle = '#1d1e20'; x.fillRect(0, 0, 64, 32); x.fillStyle = '#e04a7a'; x.font = 'bold 20px sans-serif'; x.fillText('MBY', 12, 24); }), F, 19.0, 0.03, sy, 1.0, 0.5);
  cb.plane(sign(4.6, 0.7, (x) => { x.fillStyle = '#f4f4f2'; x.fillRect(0, 0, 294, 45); x.fillStyle = '#1f4a9a'; x.font = 'bold 20px sans-serif'; x.fillText('REPARAÇÃO DE TELEMÓVEIS', 6, 22); x.fillStyle = '#e05a1a'; x.fillRect(0, 32, 294, 13); }), F, 24.0, 0.03, sy, 4.6, 0.7);
  cb.plane(sign(2.0, 0.5, (x) => { x.fillStyle = '#f4f4f2'; x.fillRect(0, 0, 128, 32); x.fillStyle = '#1f4a9a'; x.font = 'bold 18px sans-serif'; x.fillText('mest', 10, 23); x.font = '11px sans-serif'; x.fillText('real estate', 58, 22); }), F, 31.0, 0.03, sy, 2.0, 0.5);
  // the entrance pieces in its front: drawn as part of the row; their own masses sit behind the front
  const notches: P[][] = [
    [[-220.7, 169.4], [-220.0, 172.5], [-218.0, 172.0], [-218.8, 168.9]], [[-217.6, 168.6], [-216.8, 171.7], [-214.6, 171.2], [-215.4, 168.1]],
    [[-214.1, 167.8], [-213.3, 170.9], [-211.0, 170.3], [-211.8, 167.2]], [[-210.9, 166.9], [-210.1, 170.1], [-207.6, 169.5], [-208.5, 166.3]],
    [[-207.3, 166.0], [-206.5, 169.2], [-204.3, 168.7], [-205.1, 165.5]], [[-203.9, 165.2], [-203.2, 168.4], [-201.0, 167.8], [-201.8, 164.6]],
    [[-200.6, 164.3], [-199.7, 167.5], [-197.7, 167.0], [-198.6, 163.8]], [[-197.7, 163.6], [-196.9, 166.8], [-194.6, 166.3], [-195.4, 163.0]],
  ];
  for (const r of notches) cb.mass(paintMat('#e6d8c0', 0.9, 0), insetRing(r.slice().reverse(), 0.3), g - 0.5, g + 14.8);
  // ---- w376236583 (west front, s from the north) ----
  const grn = '#3f8a5a';
  house(cb, {
    a: [-266.2, -72.3], b: [-264.8, -67.5], ring: [[-266.2, -72.3], [-264.8, -67.5], [-252.1, -70.8], [-250.1, -71.3], [-251.4, -76.3]],
    eave: 3.2, parapet: 3.6, wall: W, plinth: { y: 0.5, c: '#d8d2c4' }, cornice: grn,
    bands: [{ y0: 2.75, y1: 2.9, c: grn, p: 0.03 }],
    openings: [
      { kind: 'door', s: 1.8, w: 0.85, y0: 0.05, h: 2.3, col: grn, fill: 'iron', frame: { c: '#d8d6cf', w: 0.14, stone: true } },
      { kind: 'win', s: 3.8, w: 0.9, y0: 1.0, h: 1.1, col: grn, fill: 'louvres', frame: wf },
    ],
  });
  // ---- Cândido 174 (west front, s from the north) ----
  house(cb, {
    a: [-150.6, -227.3], b: [-149.0, -221.6], ring: [[-150.6, -227.3], [-149.0, -221.6], [-143.9, -223.0], [-141.7, -223.7], [-143.3, -229.3]],
    eave: 3.6, parapet: 4.1, wall: mats.plaster('#ecd070'), plinth: { y: 0.3, c: '#c9a848' }, cornice: '#f2f2ee',
    openings: [
      { kind: 'win', s: 1.4, w: 1.0, y0: 0.9, h: 1.3, col: brown, fill: 'louvres', frame: wf },
      { kind: 'door', s: 3.0, w: 1.0, y0: 0.05, h: 2.2, col: '#c03a2a', fill: 'panels', frame: 'none' },
      { kind: 'door', s: 4.6, w: 0.75, y0: 0.05, h: 2.2, col: brown, fill: 'panels', frame: wf },
    ],
  });
  // ---- Cândido 9 (east front, s from the south): under works ----
  const h9 = house(cb, {
    a: [-24.4, 268.7], b: [-26.6, 260.4], ring: [[-24.4, 268.7], [-26.6, 260.4], [-34.0, 262.4], [-31.9, 270.7], [-30.9, 270.4]],
    eave: 7.0, wall: mats.plaster('#e8dcc0'), plinth: { y: 0.2, c: '#c9bea6' },
    openings: [2.4, 6.0].flatMap((s): Opening[] => [
      { kind: 'win', s, w: 1.1, y0: 1.0, h: 1.2, col: '#3a3c3e', fill: 'panels', frame: { c: '#d8cdb4', w: 0.12 } },
      { kind: 'win', s, w: 1.0, y0: 3.9, h: 1.3, col: '#efefea', frame: { c: '#d8cdb4', w: 0.12 } },
    ]),
  });
  const mesh = new THREE.MeshStandardMaterial({ color: '#4a5a3e', transparent: true, opacity: 0.75, side: THREE.DoubleSide, depthWrite: false, roughness: 0.8 });
  cb.box(mesh, h9.F, 0, h9.L, 1.3, 1.34, h9.g, h9.g + 2.0);
  cb.solid(h9.F, 0, h9.L, 1.25, 1.4, h9.g, h9.g + 2.0);
  for (let s = 0; s <= h9.L + 0.01; s += 2.15) cb.box(paintMat('#c9a830', 0.6, 0.3), h9.F, s - 0.04, s + 0.04, 1.26, 1.38, h9.g, h9.g + 2.05);
  cb.plane(sign(0.9, 1.2, (x) => { x.fillStyle = '#f2f2ee'; x.fillRect(0, 0, 58, 77); x.fillStyle = '#6a6c6e'; for (let i = 0; i < 8; i++) x.fillRect(6, 8 + i * 8, 46, 3); }), h9.F, 1.6, 1.36, h9.g + 1.3, 0.8, 1.0);
  // ---- w376222530 (south front, s from the west) ----
  const marble = mats.tiles('#e2ddd2', 0.5);
  const h530 = house(cb, {
    a: [-251.8, -92.9], b: [-243.9, -94.9], ring: [[-243.9, -94.9], [-251.8, -92.9], [-254.5, -102.7], [-254.8, -103.8], [-245.9, -106.0], [-244.7, -101.3], [-245.5, -101.1]],
    eave: 3.6, parapet: 4.4, wall: mats.weathered('#e2c060'), wallUV: 2.5, base: { y: 0.9, m: marble, uv: 0.5 }, plinth: { y: 0.05, c: '#c9c4b8' }, cornice: '#ece4cc',
    bands: [{ y0: 0.9, y1: 3.6, c: '#e8d8a8', s0: 7.8, s1: 8.1 }],
    openings: [
      { kind: 'door', s: 6.6, w: 0.95, y0: 0.05, h: 2.5, col: '#2c2a28', fill: 'iron', frame: { c: '#ecebe6', w: 0.2, stone: true } },
      ...[2.5, 4.3].map((s): Opening => ({ kind: 'win', s, w: 1.0, y0: 1.0, h: 1.2, col: '#efefea', cols: 2, rows: 2, frame: { c: '#ecebe6', w: 0.16 } })),
      { kind: 'door', s: 0.7, w: 0.6, y0: 0.05, h: 2.2, col: '#ecebe6', fill: 'panels', frame: wf },
    ],
  });
  cb.b.setUV(marble, 0.5);
  const tile = textTex(32, 32, (x) => { x.fillStyle = '#f0ece4'; x.fillRect(0, 0, 32, 32); x.strokeStyle = '#3a5a9a'; x.lineWidth = 2; x.beginPath(); x.arc(16, 16, 9, 0, 7); x.stroke(); });
  for (let s = 0.8; s < h530.L - 0.5; s += 0.9) cb.plane(tile, h530.F, s, 0.02, h530.g + 4.0, 0.36, 0.36);
  // ---- w282030013 (west front, s from the north) ----
  const sf = { c: '#e8dcc0', w: 0.18, stone: true };
  const o013: Opening[] = [{ kind: 'door', s: 7.4, w: 1.1, y0: 0.05, h: 2.6, col: '#3a3c3e', fill: 'glass', cols: 1, rows: 1, frame: { c: '#9a9ea0', w: 0.2, stone: true } }];
  for (const s of [2.4, 4.6, 10.2, 12.8, 15.4]) {
    o013.push({ kind: 'win', s, w: 1.0, y0: 1.0, h: 1.3, col: '#cfe0e0', cols: 2, rows: 2, frame: sf });
    for (const y0 of [4.0, 7.0]) o013.push({ kind: 'win', s, w: 1.0, y0, h: 1.4, col: '#cfe0e0', cols: 2, rows: 2, frame: sf });
  }
  const h013 = house(cb, {
    a: [-124.2, -250.6], b: [-119.7, -233.5], ring: [[-124.2, -250.6], [-119.7, -233.5], [-112.4, -235.4], [-110.6, -235.8], [-113.5, -246.2], [-110.5, -247.0], [-112.3, -253.7]],
    eave: 10.0, wall: W, plinth: { y: 0.6, c: '#c9c4b8', stone: true }, openings: o013,
  });
  cb.box(paintMat('#a9adb0', 0.8, 0), h013.F, 6.3, 6.6, 0, 0.25, h013.g, h013.g + 10.0);
  cb.box(paintMat('#a9adb0', 0.8, 0), h013.F, 8.2, 8.5, 0, 0.25, h013.g, h013.g + 10.0);
  // ---- República 57 (west front, s from the north) ----
  const h57 = house(cb, {
    a: [137.0, 222.4], b: [139.5, 231.9], ring: [[137.0, 222.4], [139.5, 231.9], [149.6, 229.3], [159.7, 226.7], [157.3, 217.1], [147.9, 219.5]],
    eave: 3.6, wall: mats.weathered('#dcdad2'), wallUV: 3, plinth: { y: 0.3, c: '#b9b6ae' },
    openings: [{ kind: 'door2', s: 6.6, w: 1.5, y0: 0.05, h: 2.4, col: '#9a9ea0', fill: 'panels', frame: { c: '#7d8386', w: 0.06 } }],
  });
  cb.box(paintMat('#9a4a2a', 0.8, 0.3), h57.F, 4.4, 5.6, -0.01, 0.04, h57.g + 2.5, h57.g + 3.0);
  // ---- w376995188 (east front, s from the south) ----
  const gf = { c: '#9a9ea0', w: 0.28 };
  const o188: Opening[] = [
    { kind: 'win', s: 6.6, w: 1.2, y0: 1.0, h: 1.2, col: '#efefea', frame: gf, shutter: 0.95 },
    ...[8.8, 10.4].map((s): Opening => ({ kind: 'door', s, w: 0.8, y0: 0.05, h: 2.3, col: '#f3f3ef', fill: 'panels', frame: gf })),
    ...[2.2, 4.4, 12.6, 14.6].map((s): Opening => ({ kind: 'win', s, w: 1.1, y0: 1.0, h: 1.2, col: '#efefea', frame: wf, shutter: 0.9 })),
  ];
  for (let s = 2.0; s < 15.5; s += 2.8) for (const y0 of [3.9, 6.7, 9.5]) o188.push({ kind: 'win', s, w: 1.1, y0, h: 1.3, col: '#efefea', frame: wf, shutter: 0.7 });
  house(cb, {
    a: [-261.4, -23.2], b: [-265.5, -38.5], ring: [[-261.4, -23.2], [-265.5, -38.5], [-268.7, -37.7], [-268.4, -36.7], [-270.1, -36.3], [-269.4, -33.7], [-266.3, -22.0]],
    eave: 12.0, wall: W, plinth: { y: 0.3, c: '#d6d3cb' }, openings: o188,
    balconies: [{ s0: 5.6, s1: 11.2, y: 3.1, d: 1.0, rail: '#f2f2ee', edge: '#ecebe6', front: '#f2f2ee', solid: 0.9 }],
  });
  // ---- w377497689 (south front, s from the west; east front, s from the south) ----
  const ring689: P[] = [[-102.5, 251.5], [-104.1, 245.5], [-96.4, 243.5], [-93.6, 254.0], [-101.3, 256.0]];
  const pb = mats.plaster('#dde6ea');
  house(cb, {
    a: [-101.3, 256.0], b: [-93.6, 254.0], ring: ring689, eave: 9.4, wall: pb, plinth: { y: 0.4, c: '#9a9ea0' }, mass: false,
    openings: [
      { kind: 'win', s: 1.6, w: 0.9, y0: 1.0, h: 1.2, col: '#efefea', frame: wf, shutter: 0.8 },
      { kind: 'door', s: 3.4, w: 0.8, y0: 0.05, h: 2.3, col: brown, fill: 'panels', frame: wf },
      ...[5.4, 7.0].map((s): Opening => ({ kind: 'win', s, w: 0.9, y0: 1.0, h: 1.2, col: '#efefea', frame: wf, shutter: 0.8 })),
      ...[1.6, 3.6, 5.6, 7.2].flatMap((s) => [3.8, 6.6].map((y0): Opening => ({ kind: 'win', s, w: 0.9, y0, h: 1.2, col: '#efefea', frame: wf, shutter: 0.6 }))),
    ],
    balconies: [{ s0: 0.4, s1: 2.6, y: 3.5, d: 0.7, rail: '#c9d8e0', edge: '#ecebe6', glass: true }],
  });
  const e689 = house(cb, {
    a: [-93.6, 254.0], b: [-96.4, 243.5], ring: ring689, eave: 9.4, wall: pb, plinth: { y: 0.4, c: '#9a9ea0' }, mass: false,
    openings: [2.0, 4.8, 7.6].flatMap((s) => [1.0, 3.8, 6.6].map((y0): Opening => ({ kind: 'win', s, w: 0.9, y0, h: 1.2, col: '#efefea', frame: wf, shutter: 0.6 }))),
  });
  cb.mass(paintMat('#dde6ea', 0.9, 0), insetRing(ring689, 0.3), e689.g - 0.5, e689.g + 9.4);
  // ---- w281810268 (east front, s from the south) ----
  const blu = '#3a6ab8';
  house(cb, {
    a: [-128.7, -233.2], b: [-130.2, -238.9], ring: [[-128.7, -233.2], [-130.2, -238.9], [-133.8, -237.9], [-132.8, -234.4], [-135.5, -233.7], [-134.9, -231.5]],
    eave: 3.4, parapet: 3.8, wall: W, plinth: { y: 0.4, c: '#b9b6ae' }, cornice: blu,
    bands: [{ y0: 0, y1: 3.8, c: blu, s0: 0, s1: 0.2 }],
    openings: [
      { kind: 'win', s: 2.0, w: 0.9, y0: 1.0, h: 1.2, col: '#f2f2ee', fill: 'louvres', frame: { c: blu, w: 0.12 } },
      { kind: 'door', s: 4.4, w: 0.75, y0: 0.05, h: 2.3, col: '#f3f3ef', fill: 'glass', cols: 1, rows: 3, frame: { c: blu, w: 0.12 } },
    ],
  });
  // ---- Jornal 14 (west front, s from the north) ----
  const h14 = house(cb, {
    a: [109.5, 242.7], b: [111.9, 251.8], ring: [[109.5, 242.7], [111.9, 251.8], [123.6, 248.6], [121.2, 239.9], [121.1, 239.5], [120.7, 239.6], [119.9, 239.8]],
    eave: 7.0, wall: W, plinth: { y: 0.1, c: '#5c6164' },
    openings: [
      { kind: 'door2', s: 2.8, w: 2.8, y0: 0.05, h: 2.5, col: '#6a6e72', fill: 'louvres', frame: { c: '#4a4e52', w: 0.06 } },
      { kind: 'door', s: 5.2, w: 0.9, y0: 0.05, h: 2.4, col: '#3a3c3e', fill: 'panels', frame: { c: '#4a4e52', w: 0.06 } },
      { kind: 'win', s: 2.8, w: 2.4, y0: 3.8, h: 2.0, col: '#6a6e72', fill: 'louvres', frame: { c: '#4a4e52', w: 0.06 } },
      { kind: 'win', s: 6.6, w: 1.4, y0: 4.0, h: 1.4, col: '#efefea', frame: wf, shutter: 0.6 },
    ],
  });
  cb.box(paintMat('#a87850', 0.6, 0), h14.F, 0.6, 6.6, -0.01, 0.05, h14.g + 2.65, h14.g + 3.3);
  // ---- Cândido 20-A and Jornal 21-A: the pieces in their neighbours' recesses ----
  const r20a: P[] = [[-13.5, 267.4], [-12.9, 269.8], [-15.6, 270.5], [-16.2, 268.1]];
  cb.mass(paintMat('#e8c060', 0.9, 0), r20a, cb.ground(r20a[0]) - 0.5, cb.ground(r20a[0]) + 12.2);
  const r21a: P[] = [[101.5, 247.3], [102.3, 250.3], [98.3, 251.4], [97.4, 248.3]];
  cb.mass(paintMat('#f3f2ee', 0.9, 0), insetRing(r21a, 0.3), cb.ground(r21a[0]) - 0.5, cb.ground(r21a[0]) + 5.0);
}

const mod: RefModule = {
  name: 'talho-rui-row',
  ids: [377478566, 377484817, 377482072, 377482071, 377482070, 377482069, 377482068, 377484818, 377484819, 376236583, 281810259, 289698521, 376222530, 282030013, 285870787, 376995188, 377497689, 281810268, 285878897, 291739058, 293322037],
  build,
};
export default mod;
