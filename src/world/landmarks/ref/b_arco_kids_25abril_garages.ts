// Arco Kids (the rounded corner block on Teófilo Braga, w1537677059), the 25 de Abril block with green garages
// (w1537677049), the Teófilo Braga prédios w1537677036 / w376977580, Rua Jornal do Algarve 5, the Arriaga arcade house
// w376064945, the Exército houses w376222503 / w376998979 and 36, Rua João de Deus prédio w377302992 and 56-A, and Rua
// Jacinto José de Andrade 42, from Diogo's photos (Street View 2026-05), on the align.json fronts. Openings in the order
// the photos show them.
//  - Arco Kids (1537677059): dark grey tiles below, five cream floors with glass balconies above; the toy shop's big
//    windows on the north front and round the corner, more shops along the east front (the name sign comes from the
//    shop-sign layer).
//  - w1537677049, north front (s from the east): white and pink: a row of green garage doors; glazed windows above.
//  - w1537677036, east front (s from the south): white below with roller windows and a green door; yellow floors with
//    green X-railed balconies above.
//  - w376977580, east front (s from the south): white under an overhanging eave over a stone dado: a casement in a stone
//    frame, the white glazed door.
//  - Jornal do Algarve 5 (717516798), north front (s from the east): white marble tiles below with roller windows, yellow
//    floors above.
//  - w376064945, east front (s from the south): white: an open arcade of round arches at the ground floor; french
//    windows behind green-railed balconies above.
//  - w376222503, west front (s from the north): white over grey: a roller window, the grilled door in a grey stone frame;
//    a curved iron balcony above.
//  - w376998979, west front (s from the north): white under a balustrade: a roller window in a grey frame, the door behind
//    a green grille gate, the white garage door.
//  - Exército 36 (376254783), south front (s from the west): pink framed in brick-look stone tiles: brown louvred windows
//    either side of the brown door with a fanlight.
//  - w377302992, west front (s from the north): salmon red with brown louvred windows, then weathered white with the white
//    grille door.
//  - Jacinto 42 (377271890), west front (s from the north): white under a pierced parapet: green-framed casements either
//    side of the white door.
//  - João de Deus 56-A (377307053): a notch in João de Deus 56 (mass only).
import * as THREE from 'three';
import { paintMat, textTex, type P } from './kit';
import type { CB } from './kit';
import type { RefModule } from './index';
import { house, insetRing, mats, type Opening } from './facade';

function build(cb: CB) {
  const W = mats.plaster('#f6f6f2'), wf = { c: '#ecebe6', w: 0.08 }, dk = { c: '#2a2c2e', w: 0.06 };
  const sf = { c: '#d8d4cc', w: 0.2, stone: true };
  const gls = new THREE.MeshStandardMaterial({ color: '#b8ccd4', roughness: 0.1, metalness: 0.3, transparent: true, opacity: 0.45 });
  // ---- Arco Kids (three fronts round the corner) ----
  const rk: P[] = [[-369.3, 146.2], [-351.2, 140.9], [-344.0, 150.3], [-352.6, 163.8], [-359.4, 158.7], [-356.3, 153.1], [-354.5, 150.5], [-354.1, 149.0], [-355.6, 148.3], [-358.4, 148.5], [-360.7, 150.1], [-360.3, 157.0], [-366.0, 158.9]];
  const dg = mats.tiles('#4a4446', 0.6), cr = mats.plaster('#f2e8c8');
  const kidsWin = (s: number, w: number): Opening => ({ kind: 'win', s, w, y0: 0.5, h: 2.3, col: '#8ab0c8', cols: 1, rows: 1, frame: dk });
  const upper = (L: number): Opening[] => { const o: Opening[] = []; for (let s = 1.6; s < L - 0.8; s += 3.0) for (const y0 of [3.8, 6.8, 9.8, 12.8]) o.push({ kind: 'french', s, w: 1.4, y0, h: 2.1, col: '#c9d0d4', cols: 2, rows: 1, frame: wf, shutter: 0.4 }); return o; };
  const fronts: { a: P; b: P; o: (L: number) => Opening[] }[] = [
    { a: [-352.6, 163.8], b: [-344.0, 150.3], o: () => [kidsWin(2.4, 2.6), { kind: 'door', s: 5.0, w: 1.1, y0: 0.05, h: 2.6, col: '#2a2c2e', fill: 'glass', cols: 1, rows: 1, frame: dk }, kidsWin(8.2, 3.0), kidsWin(12.4, 3.2), { kind: 'door', s: 14.8, w: 1.0, y0: 0.05, h: 2.6, col: '#3a3c3e', fill: 'glass', cols: 1, rows: 2, frame: dk }] },
    { a: [-344.0, 150.3], b: [-351.2, 140.9], o: () => [kidsWin(3.0, 3.6), kidsWin(7.6, 3.6)] },
    { a: [-351.2, 140.9], b: [-369.3, 146.2], o: () => [kidsWin(2.5, 3.0), kidsWin(6.5, 3.0), kidsWin(10.5, 3.0), { kind: 'door', s: 14.5, w: 1.4, y0: 0.05, h: 2.7, col: '#3a3028', fill: 'glass', cols: 2, rows: 2, frame: dk }] },
  ];
  let gk = 0;
  for (const f of fronts) {
    const L = Math.hypot(f.b[0] - f.a[0], f.b[1] - f.a[1]);
    const h = house(cb, { a: f.a, b: f.b, ring: rk, mass: false, eave: 16.2, wall: cr, base: { y: 3.2, m: dg, uv: 0.6 }, plinth: { y: 0.05, c: '#3a3436' }, openings: [...f.o(L), ...upper(L)] });
    gk = h.g;
    for (const y of [3.5, 6.5, 9.5, 12.5]) { cb.box(paintMat('#f4f4f0', 0.8, 0), h.F, 0, h.L, 0, 1.2, h.g + y, h.g + y + 0.2); cb.box(gls, h.F, 0, h.L, 1.15, 1.2, h.g + y + 0.2, h.g + y + 1.2); }
  }
  cb.b.setUV(dg, 0.6);
  cb.mass(paintMat('#f2e8c8', 0.9, 0), insetRing(rk, 0.3), gk - 0.5, gk + 16.2);
  // ---- w1537677049 (north front, s from the east) ----
  const pk = '#f0b8a8', gr = '#2f6a3a';
  const o049: Opening[] = [];
  for (const s of [1.5, 4.9, 8.3, 11.7, 15.1]) { o049.push({ kind: 'door2', s, w: 2.8, y0: 0.05, h: 2.4, col: gr, fill: 'panels', frame: wf }); for (const y0 of [3.9, 6.8, 9.7, 12.6]) o049.push({ kind: 'win', s, w: s === 8.3 || s === 11.7 ? 2.6 : 1.4, y0, h: 1.4, col: '#c9d0d4', cols: s === 8.3 || s === 11.7 ? 3 : 1, rows: 1, frame: wf, shutter: 0.5 }); }
  house(cb, {
    a: [-298.7, 224.2], b: [-316.4, 228.9], ring: [[-298.7, 224.2], [-316.4, 228.9], [-313.8, 240.5], [-295.4, 235.5]],
    eave: 15.6, wall: W, plinth: { y: 0.1, c: '#d6d3cb' }, openings: o049,
    bands: [{ y0: 3.0, y1: 15.6, c: pk, s0: 0, s1: 3.2 }, { y0: 3.0, y1: 15.6, c: pk, s0: 13.4, s1: 18.3 }],
  });
  // ---- w1537677036 (east front, s from the south) ----
  const ye = '#f0cc68', xg = '#2f6a4a';
  const h036 = house(cb, {
    a: [-331.0, 201.4], b: [-324.8, 191.3], ring: [[-331.0, 201.4], [-324.8, 191.3], [-333.7, 185.8], [-339.9, 196.0]],
    eave: 15.0, wall: mats.plaster(ye), base: { y: 3.0, m: W }, plinth: { y: 0.4, c: '#d6d3cb' },
    openings: [
      ...[1.6, 4.6, 7.4].map((s): Opening => ({ kind: 'win', s, w: 1.3, y0: 1.0, h: 1.2, col: '#efefea', frame: wf, shutter: 0.8 })),
      { kind: 'door', s: 10.0, w: 0.95, y0: 0.05, h: 2.4, col: xg, fill: 'panels', frame: wf },
      ...[1.8, 4.8, 8.0, 10.6].flatMap((s) => [3.8, 6.7, 9.6, 12.5].map((y0): Opening => ({ kind: 'french', s, w: 1.2, y0, h: 2.0, col: '#efefea', frame: wf, shutter: 0.5 }))),
    ],
    balconies: [3.6, 6.5, 9.4, 12.3].flatMap((y) => [1.8, 8.0].map((s) => ({ s0: s - 1.1, s1: s + 1.1, y, d: 0.7, rail: xg, edge: '#f2f2ee' }))),
  });
  for (const y of [3.6, 6.5, 9.4, 12.3]) for (const s of [1.8, 8.0]) for (const k of [0, 1]) { const x = new THREE.BoxGeometry(2.3, 0.05, 0.05); x.rotateZ(k ? 0.36 : -0.36); cb.geo(paintMat(xg, 0.6, 0), x, h036.F, s, 0.72, h036.g + y + 0.55); }
  // ---- w376977580 (east front, s from the south) ----
  const h580 = house(cb, {
    a: [-376.0, 37.1], b: [-377.5, 30.6], ring: [[-376.0, 37.1], [-377.5, 30.6], [-385.3, 32.6], [-384.6, 35.5], [-383.6, 35.2], [-382.7, 38.8], [-382.4, 38.7]],
    eave: 3.8, wall: W, plinth: { y: 0.8, c: '#e2d2b0', stone: true },
    openings: [
      { kind: 'win', s: 2.4, w: 1.2, y0: 1.1, h: 1.2, col: '#f2f2ee', fill: 'louvres', frame: sf },
      { kind: 'door', s: 5.4, w: 1.0, y0: 0.05, h: 2.6, col: '#f3f3ef', fill: 'glass', cols: 1, rows: 2, frame: { c: '#f2f2ee', w: 0.12 } },
    ],
  });
  cb.box(paintMat('#f4f4f0', 0.8, 0), h580.F, 0, h580.L, 0, 0.9, h580.g + 3.6, h580.g + 3.85);
  // ---- Jornal do Algarve 5 (north front, s from the east) ----
  const o798: Opening[] = [];
  for (const s of [2.4, 5.6, 9.0, 12.4, 15.4]) { o798.push({ kind: 'win', s, w: 1.4, y0: 1.0, h: 1.2, col: '#efefea', frame: wf, shutter: 0.6 }); for (const y0 of [3.9, 6.8, 9.7, 12.6]) o798.push({ kind: 'win', s, w: 1.6, y0, h: 1.3, col: '#efefea', frame: wf, shutter: 0.75 }); }
  house(cb, {
    a: [94.2, 365.2], b: [77.4, 370.0], ring: [[94.2, 365.2], [77.4, 370.0], [81.1, 383.4], [98.0, 378.7]],
    eave: 15.8, wall: mats.plaster('#f2dc88'), base: { y: 3.0, m: mats.tiles('#eceae4', 0.6) }, plinth: { y: 0.05, c: '#c9c6be' }, openings: o798,
  });
  // ---- w376064945 (east front, s from the south): the arcade ----
  const h945 = house(cb, {
    a: [-369.1, -73.6], b: [-372.8, -86.8], ring: [[-369.1, -73.6], [-372.8, -86.8], [-385.5, -83.3], [-381.9, -70.1]],
    eave: 11.8, wall: W, plinth: { y: 0.2, c: '#d6d3cb' },
    openings: [
      ...[2.0, 5.4, 8.8, 12.2].map((s): Opening => ({ kind: 'door', s, w: 2.8, y0: 0.05, h: 2.4, col: '#2e3032', fill: 'panels', frame: 'none', arch: 0.6 })),
      ...[2.0, 5.4, 8.8, 12.2].flatMap((s) => [3.8, 6.8].map((y0): Opening => ({ kind: 'french', s, w: 1.3, y0, h: 2.1, col: '#efefea', cols: 2, rows: 3, frame: wf }))),
    ],
    balconies: [3.6, 6.6].flatMap((y) => [2.0, 5.4, 8.8, 12.2].map((s) => ({ s0: s - 1.3, s1: s + 1.3, y, d: 0.7, rail: '#2f5a4a', edge: '#ecebe6' }))),
  });
  void h945;
  // ---- w376222503 (west front, s from the north) ----
  house(cb, {
    a: [-307.3, -241.1], b: [-305.4, -233.7], ring: [[-307.3, -241.1], [-305.4, -233.7], [-291.3, -237.4], [-293.2, -244.7], [-295.2, -244.2]],
    eave: 12.0, wall: W, plinth: { y: 0.6, c: '#8a8e92', stone: true },
    openings: [
      { kind: 'win', s: 1.6, w: 1.2, y0: 1.0, h: 1.2, col: '#efefea', frame: wf, shutter: 0.85 },
      { kind: 'door', s: 4.4, w: 1.0, y0: 0.05, h: 2.4, col: '#c9ccce', fill: 'iron', frame: { c: '#9a9ea0', w: 0.3, stone: true } },
      ...[1.6, 4.6].flatMap((s) => [3.8, 6.7, 9.6].map((y0): Opening => ({ kind: 'french', s, w: 1.1, y0, h: 2.0, col: '#efefea', frame: wf, shutter: 0.5 }))),
    ],
    balconies: [3.6, 6.5, 9.4].map((y) => ({ s0: 0.7, s1: 2.5, y, d: 0.6, rail: '#1d1e20', edge: '#ecebe6' })),
  });
  // ---- w376998979 (west front, s from the north) ----
  const h979 = house(cb, {
    a: [-347.4, -177.7], b: [-345.5, -170.8], ring: [[-347.4, -177.7], [-345.5, -170.8], [-333.0, -174.3], [-334.9, -181.1]],
    eave: 3.4, wall: W, plinth: { y: 0.7, c: '#9a9ea0', stone: true },
    openings: [
      { kind: 'win', s: 1.4, w: 1.4, y0: 1.0, h: 1.3, col: '#efefea', frame: { c: '#9a9ea0', w: 0.12 }, shutter: 0.9 },
      { kind: 'door', s: 3.6, w: 0.85, y0: 0.05, h: 2.4, col: '#7a4a2a', fill: 'glass', cols: 2, rows: 3, frame: { c: '#d8d4cc', w: 0.16 } },
      { kind: 'door2', s: 5.9, w: 2.2, y0: 0.05, h: 2.5, col: '#f2f2ee', fill: 'panels', frame: wf },
    ],
  });
  cb.box(paintMat('#2f6a3a', 0.5, 0.3), h979.F, 3.1, 4.1, 0.05, 0.08, h979.g + 0.05, h979.g + 1.2);
  for (let s = 0.2; s < h979.L; s += 0.28) cb.geo(paintMat('#f4f2ec', 0.7, 0), new THREE.CylinderGeometry(0.07, 0.09, 0.7, 6), h979.F, s, -0.1, h979.g + 3.8);
  cb.box(paintMat('#f4f2ec', 0.7, 0), h979.F, 0, h979.L, -0.2, 0.0, h979.g + 4.15, h979.g + 4.3);
  // ---- Exército 36 (south front, s from the west) ----
  const brk = mats.tiles('#c89a68', 0.15);
  const h36 = house(cb, {
    a: [-327.3, -202.6], b: [-320.5, -204.3], ring: [[-327.3, -202.6], [-320.5, -204.3], [-321.5, -208.0], [-322.5, -211.8], [-329.1, -210.0], [-328.5, -207.6]],
    eave: 3.8, parapet: 4.2, wall: mats.plaster('#f2d8d4'), plinth: { y: 0.5, c: '#c89a68' }, cornice: '#c89a68',
    openings: [
      { kind: 'win', s: 1.0, w: 1.0, y0: 1.0, h: 1.3, col: '#5a3a22', fill: 'louvres', frame: { c: '#c89a68', w: 0.2 } },
      { kind: 'door', s: 3.4, w: 0.95, y0: 0.05, h: 2.5, col: '#5a3a22', fill: 'panels', frame: { c: '#c89a68', w: 0.2 }, arch: 0.25 },
      { kind: 'win', s: 5.6, w: 1.1, y0: 1.0, h: 1.3, col: '#5a3a22', fill: 'louvres', frame: { c: '#c89a68', w: 0.2 } },
    ],
  });
  cb.b.setUV(brk, 0.15);
  cb.box(brk, h36.F, 0, h36.L, -0.01, 0.03, h36.g + 3.0, h36.g + 3.3);
  // ---- w377302992 (west front, s from the north) ----
  house(cb, {
    a: [-190.3, 334.1], b: [-188.8, 340.1], ring: [[-190.3, 334.1], [-188.8, 340.1], [-181.2, 338.1], [-182.7, 332.2]],
    eave: 4.6, wall: mats.weathered('#ece8de'), wallUV: 2.5, plinth: { y: 0.4, c: '#c9c4b8' },
    bands: [{ y0: 0.4, y1: 3.4, c: '#d86858', s0: 0, s1: 4.2 }, { y0: 3.4, y1: 3.7, c: '#f2f2ee', s0: 0, s1: 4.2 }],
    openings: [
      { kind: 'win', s: 1.1, w: 0.9, y0: 1.0, h: 1.2, col: '#5a3a22', fill: 'iron', frame: { c: '#f2f2ee', w: 0.12 } },
      { kind: 'win', s: 3.0, w: 1.0, y0: 1.0, h: 1.2, col: '#5a3a22', fill: 'louvres', frame: { c: '#f2f2ee', w: 0.12 } },
      { kind: 'door', s: 5.2, w: 0.85, y0: 0.05, h: 2.3, col: '#f3f3ef', fill: 'iron', frame: wf },
    ],
  });
  // ---- Jacinto 42 (west front, s from the north) ----
  const gfr = { c: '#2f6a4a', w: 0.08 };
  const h42 = house(cb, {
    a: [-87.4, 374.2], b: [-85.2, 382.8], ring: [[-87.4, 374.2], [-85.2, 382.8], [-74.1, 379.8], [-76.3, 371.4], [-78.6, 371.9]],
    eave: 3.8, parapet: 4.3, wall: W, plinth: { y: 0.3, c: '#d6d3cb' }, cornice: '#ecebe6',
    openings: [
      { kind: 'win', s: 1.4, w: 1.1, y0: 0.9, h: 1.4, col: '#efefea', cols: 2, rows: 3, frame: gfr },
      { kind: 'door', s: 3.4, w: 0.9, y0: 0.05, h: 2.5, col: '#e8f0ec', fill: 'panels', frame: gfr, arch: 0.2 },
      { kind: 'win', s: 5.4, w: 1.0, y0: 0.9, h: 1.4, col: '#efefea', cols: 2, rows: 3, frame: gfr },
    ],
  });
  const pierce = new THREE.MeshStandardMaterial({ roughness: 0.7, transparent: true, alphaTest: 0.5, map: (() => { const t = textTex(16, 16, (x) => { x.clearRect(0, 0, 16, 16); x.fillStyle = '#f2f2ee'; x.fillRect(0, 0, 16, 16); x.clearRect(3, 3, 4, 10); x.clearRect(9, 3, 4, 10); }); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; })() });
  cb.b.setUV(pierce, 0.25);
  cb.box(pierce, h42.F, 4.4, 6.4, -0.2, -0.12, h42.g + 3.8, h42.g + 4.3);
  // ---- João de Deus 56-A: a notch in 56 ----
  const r053: P[] = [[-124.5, 359.6], [-124.1, 361.2], [-126.5, 361.8], [-126.8, 360.1]];
  cb.mass(paintMat('#f6f6f2', 0.9, 0), insetRing(r053, 0.2), cb.ground(r053[0]) - 0.5, cb.ground(r053[0]) + 4.4);
}

const mod: RefModule = {
  name: 'arco-kids-25abril-garages',
  ids: [1537677059, 1537677049, 1537677036, 376977580, 717516798, 376064945, 376222503, 376998979, 376254783, 377302992, 377271890, 377307053],
  build,
};
export default mod;
