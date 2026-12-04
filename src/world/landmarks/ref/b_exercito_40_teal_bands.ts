// Rua do Exército 40 (teal bands under an azulejo balcony) and prédios w376254789 / w376240741 / w376222505, the Arriaga
// houses 58 and prédios w376064973 / w376064947 / w376064965, the Teófilo Braga prédio w376977573 (the jiu-jitsu gym),
// the 25 de Abril prédio w1537677050, and Rua João de Deus 48 / 13 and prédio w377271868, from Diogo's photos (Street
// View 2026-05), on the align.json fronts. Openings in the order the photos show them.
//  - Exército 40 (376254787) and w376254789, south fronts (s from the west): cream with teal blocks over the windows and
//    blue panels under them, over marble: roller windows, the white grille door; a blue-and-white azulejo balcony front
//    above.
//  - w376240741, east front (s from the south): a cream single storey with white pilasters over grey: the black grille
//    door "44", a roller window; weathered ochre under ivy at its north end.
//  - w376222505, west front (s from the north): cream: the white grille door, a casement with green shutters, the green
//    door; green-shuttered windows in arched recesses with iron balconies above.
//  - Arriaga 58 (376064941), south front (s from the west): dark granite below: the white grille door under a small
//    canopy, a shop window; cream floors above.
//  - w376064973, south front (s from the west): white with orange bands and window surrounds: windows, a garage door, the
//    entrance "98", a red grille door, a shop window.
//  - w376064947, east front (s from the south): cream with red lines at each floor over grey: roller windows, the grille
//    door; solid cream balconies above.
//  - w376064965, east front (s from the south): white over a stone dado: the brown door, a brown louvred window; a
//    balustraded balcony above.
//  - w376977573, west front (s from the north): cream stone cladding under a dark overhang: the gym's window and glazed
//    door at its north corner, shops behind roller shutters.
//  - w1537677050, north front (s from the east): white: three green garage doors; an enclosed glazed balcony and cream
//    floors above.
//  - João de Deus 48 (377271863), west front (s from the north): white with grey frames: roller windows; a green-railed
//    balcony and a pink box above.
//  - w377271868, north front (s from the east): beige stone tiles: casements in cream frames, the green-framed entrance
//    under a blue azulejo panel; more of the same above.
//  - João de Deus 13 (377271870), east front (s from the south): peach with grey frames: the dark garage ramp, casements,
//    the glazed door under a small azulejo panel; windows above.
import * as THREE from 'three';
import { paintMat } from './kit';
import type { CB } from './kit';
import type { RefModule } from './index';
import { house, mats, type Opening } from './facade';

function build(cb: CB) {
  const W = mats.plaster('#f6f6f2'), wf = { c: '#ecebe6', w: 0.08 }, dk = { c: '#2a2c2e', w: 0.06 };
  const az = mats.azulejo('#2f4f9f', '#8fa8d8');
  cb.b.setUV(az, 0.3);
  // ---- Exército 40 / w376254789 (south fronts, s from the west) ----
  const teal = '#2f6a78', blu = '#3a5aa0', cre = mats.plaster('#ecdcae');
  const tealFront = (a: [number, number], b: [number, number], ring: [number, number][], wins: number[], door?: number) => {
    const h = house(cb, {
      a, b, ring, eave: 9.2, wall: cre, plinth: { y: 0.6, c: '#d8d0c4', stone: true },
      bands: [...wins.flatMap((s) => [{ y0: 2.5, y1: 3.0, c: teal, s0: s - 1.1, s1: s + 1.1 }, { y0: 0.6, y1: 1.2, c: blu, s0: s - 1.1, s1: s + 1.1 }])],
      openings: [
        ...wins.map((s): Opening => ({ kind: 'win', s, w: 1.8, y0: 1.2, h: 1.3, col: '#efefea', frame: { c: '#f2f2ee', w: 0.08 }, shutter: 0.5 })),
        ...(door !== undefined ? [{ kind: 'door', s: door, w: 0.9, y0: 0.05, h: 2.4, col: '#f3f3ef', fill: 'iron', frame: { c: '#f2f2ee', w: 0.1 } } as Opening] : []),
        ...wins.flatMap((s) => [4.2, 6.9].map((y0): Opening => ({ kind: 'win', s, w: 1.3, y0, h: 1.3, col: '#efefea', frame: wf, shutter: 0.6 }))),
      ],
    });
    cb.box(paintMat('#f2f2ee', 0.8, 0), h.F, 0, h.L, 0, 1.0, h.g + 3.0, h.g + 3.2);
    cb.box(az, h.F, 0, h.L, 0.95, 1.0, h.g + 3.2, h.g + 4.0);
  };
  tealFront([-347.5, -197.2], [-336.4, -200.2], [[-347.5, -197.2], [-336.4, -200.2], [-338.1, -206.8], [-341.7, -205.8], [-341.2, -203.9], [-348.7, -202.0]], [2.4, 6.4], 9.0);
  tealFront([-351.0, -196.3], [-347.5, -197.2], [[-351.0, -196.3], [-347.5, -197.2], [-348.7, -202.0], [-341.2, -203.9], [-341.7, -205.8], [-338.1, -206.8], [-339.2, -211.0], [-335.3, -212.0], [-335.4, -212.8], [-336.4, -216.6], [-341.6, -215.2], [-342.2, -217.8], [-343.1, -217.6], [-355.5, -214.3]], [1.8]);
  // ---- w376240741 (east front, s from the south) ----
  const h741 = house(cb, {
    a: [-314.3, -223.4], b: [-316.7, -232.5],
    ring: [[-314.3, -223.4], [-316.7, -232.5], [-329.7, -229.3], [-330.1, -231.0], [-336.1, -229.5], [-335.5, -227.4], [-345.3, -224.9], [-343.1, -217.6], [-342.2, -217.8], [-341.6, -215.2], [-336.4, -216.6], [-335.4, -212.8], [-331.0, -213.9], [-332.2, -218.7], [-321.3, -221.6]],
    eave: 3.6, wall: mats.plaster('#f0e0b0'), plinth: { y: 0.6, c: '#5c6164', stone: true }, cornice: '#ecebe6',
    bands: [{ y0: 0, y1: 3.6, c: '#f4f4f0', s0: 0, s1: 0.3 }, { y0: 0, y1: 3.6, c: '#f4f4f0', s0: 2.4, s1: 2.7 }, { y0: 0.6, y1: 3.6, c: '#d89a58', s0: 6.8, s1: 9.4, mat: mats.weathered('#d89a58') }],
    openings: [
      { kind: 'door', s: 1.4, w: 0.85, y0: 0.05, h: 2.4, col: '#1d1e20', fill: 'iron', frame: { c: '#f4f4f0', w: 0.1 } },
      { kind: 'win', s: 4.4, w: 1.2, y0: 1.0, h: 1.4, col: '#efefea', frame: { c: '#f4f4f0', w: 0.12 }, shutter: 0.95 },
    ],
  });
  const ivy = paintMat('#4a7a3a', 0.95, 0);
  for (let i = 0; i < 60; i++) { const t = (i * 0.618) % 1, u = (i * 0.377) % 1, y = 3.5 - u * 2.2, s = 6.8 + t * 2.4; const w = 0.25 + ((i * 7) % 5) * 0.05; cb.box(ivy, h741.F, s, s + w, 0, 0.1, h741.g + y - w, h741.g + y); }
  // ---- w376222505 (west front, s from the north) ----
  const gr = '#2f6a4a';
  house(cb, {
    a: [-310.9, -254.6], b: [-309.6, -249.4], ring: [[-310.9, -254.6], [-309.6, -249.4], [-302.7, -251.1], [-304.1, -256.3]],
    eave: 10.2, wall: mats.plaster('#f2e6cc'), plinth: { y: 0.4, c: '#e2dccf', stone: true },
    openings: [
      { kind: 'door', s: 0.7, w: 0.85, y0: 0.05, h: 2.4, col: '#f3f3ef', fill: 'iron', frame: wf },
      { kind: 'win', s: 2.5, w: 1.1, y0: 1.0, h: 1.2, col: '#efefea', cols: 2, rows: 2, frame: { c: '#f2f2ee', w: 0.12 } },
      { kind: 'door', s: 4.3, w: 0.85, y0: 0.05, h: 2.4, col: gr, fill: 'panels', frame: { c: '#e2d8c4', w: 0.12 } },
      ...[1.6, 4.0].flatMap((s) => [3.8, 6.7].map((y0): Opening => ({ kind: 'french', s, w: 1.1, y0, h: 2.0, col: gr, fill: 'louvres', frame: wf, arch: 0.4 }))),
    ],
    balconies: [3.6, 6.5].flatMap((y) => [1.6, 4.0].map((s) => ({ s0: s - 1.0, s1: s + 1.0, y, d: 0.5, rail: '#1d1e20', edge: '#ecebe6' }))),
  });
  // ---- Arriaga 58 (south front, s from the west) ----
  const h58 = house(cb, {
    a: [-398.9, -52.4], b: [-392.0, -54.2],
    ring: [[-398.9, -52.4], [-392.0, -54.2], [-392.9, -57.5], [-389.8, -58.4], [-388.8, -55.1], [-387.0, -55.6], [-389.4, -64.2], [-390.6, -68.5], [-395.6, -67.2], [-395.2, -65.8], [-398.9, -64.8], [-399.4, -66.6], [-406.6, -64.8], [-405.6, -61.3], [-402.9, -51.4], [-401.7, -51.7], [-402.5, -54.8], [-399.7, -55.6]],
    eave: 15.6, wall: mats.plaster('#f2e4c8'), base: { y: 3.0, m: mats.tiles('#4a4c50', 0.5) }, plinth: { y: 0.05, c: '#3a3c3e' },
    openings: [
      { kind: 'door', s: 2.0, w: 1.0, y0: 0.05, h: 2.4, col: '#f3f3ef', fill: 'iron', frame: wf },
      { kind: 'win', s: 5.0, w: 2.4, y0: 0.4, h: 2.2, col: '#c9d0d4', cols: 2, rows: 1, frame: { c: '#c9ccce', w: 0.06 } },
      ...[1.6, 4.6].flatMap((s) => [4.0, 7.0, 9.9, 12.8].map((y0): Opening => ({ kind: 'win', s, w: 1.6, y0, h: 1.3, col: '#efefea', frame: wf, shutter: 0.6 }))),
    ],
  });
  cb.box(paintMat('#c9c6be', 0.7, 0.2), h58.F, 1.2, 2.8, 0, 0.6, h58.g + 2.55, h58.g + 2.65);
  // ---- w376064973 (south front, s from the west) ----
  const or = '#e8963a', of = { c: or, w: 0.16 };
  const o973: Opening[] = [
    ...[2.0, 5.0, 19.8, 23.0].map((s): Opening => ({ kind: 'win', s, w: 1.3, y0: 1.0, h: 1.3, col: '#efefea', frame: of, shutter: 0.6 })),
    { kind: 'door2', s: 9.4, w: 2.4, y0: 0.05, h: 2.4, col: '#e8dcc0', fill: 'panels', frame: wf },
    { kind: 'door', s: 12.2, w: 1.0, y0: 0.05, h: 2.4, col: '#c9ccce', fill: 'glass', cols: 1, rows: 2, frame: of },
    { kind: 'door', s: 14.4, w: 0.95, y0: 0.05, h: 2.4, col: '#a8282a', fill: 'iron', frame: wf },
    { kind: 'win', s: 16.8, w: 2.4, y0: 0.4, h: 2.2, col: '#c9d0d4', cols: 2, rows: 1, frame: dk },
  ];
  for (let s = 2.0; s < 25; s += 3.2) for (const y0 of [3.9, 6.8, 9.6]) o973.push({ kind: 'win', s, w: 1.3, y0, h: 1.3, col: '#efefea', frame: of, shutter: 0.6 });
  house(cb, {
    a: [-409.0, 14.7], b: [-384.1, 8.2], ring: [[-409.0, 14.7], [-384.1, 8.2], [-385.9, 1.3], [-399.1, 4.7], [-400.6, 5.9], [-410.6, 8.4]],
    eave: 12.0, wall: W, plinth: { y: 0.3, c: '#d6d3cb' }, openings: o973,
    bands: [3.0, 5.9, 8.8].map((y) => ({ y0: y, y1: y + 0.3, c: or, p: 0.04 })),
  });
  // ---- w376064947 (east front, s from the south) ----
  const o947: Opening[] = [{ kind: 'door', s: 10.4, w: 1.0, y0: 0.05, h: 2.4, col: '#c9ccce', fill: 'iron', frame: wf }];
  for (let s = 1.6, i = 0; s < 22; s += 3.0, i++) { if (Math.abs(s - 10.4) > 1.2) o947.push({ kind: 'win', s, w: 1.4, y0: 1.0, h: 1.2, col: '#efefea', frame: wf, shutter: 0.9 }); for (const y0 of [3.9, 6.8, 9.7, 12.5]) o947.push({ kind: 'win', s, w: 1.4, y0, h: 1.3, col: '#efefea', frame: wf, shutter: 0.75 }); }
  house(cb, {
    a: [-377.4, -99.5], b: [-383.0, -121.3], ring: [[-377.4, -99.5], [-383.0, -121.3], [-393.9, -118.5], [-388.2, -96.9]],
    eave: 14.6, wall: mats.plaster('#f2ead8'), plinth: { y: 0.6, c: '#8a8e92', stone: true }, openings: o947,
    bands: [3.0, 5.9, 8.8, 11.7].map((y) => ({ y0: y, y1: y + 0.12, c: '#c8484a', p: 0.03 })),
    balconies: [3.5, 6.4, 9.3, 12.1].flatMap((y) => [[0.4, 6.0], [13.0, 19.0]].map(([s0, s1]) => ({ s0, s1, y, d: 1.0, rail: '#f0e4cc', edge: '#f0e4cc', front: '#f0e4cc', solid: 1.0 }))),
  });
  // ---- w376064965 (east front, s from the south) ----
  const h965 = house(cb, {
    a: [-392.2, -22.5], b: [-393.2, -26.4], ring: [[-392.2, -22.5], [-393.2, -26.4], [-403.9, -23.7], [-406.1, -23.2], [-405.0, -19.1], [-401.9, -19.9]],
    eave: 7.0, wall: W, plinth: { y: 0.8, c: '#e2d2b0', stone: true },
    openings: [
      { kind: 'door', s: 0.8, w: 0.85, y0: 0.05, h: 2.4, col: '#5a3a22', fill: 'panels', frame: wf },
      { kind: 'win', s: 2.8, w: 1.4, y0: 1.0, h: 1.3, col: '#5a3a22', fill: 'louvres', frame: wf },
      { kind: 'french', s: 2.2, w: 1.2, y0: 3.7, h: 2.0, col: '#efefea', frame: wf, shutter: 0.5 },
    ],
  });
  for (let s = 0.2; s < h965.L - 0.1; s += 0.28) cb.geo(paintMat('#f4f2ec', 0.7, 0), new THREE.CylinderGeometry(0.07, 0.09, 0.7, 6), h965.F, s, 0.8, h965.g + 3.85);
  cb.box(paintMat('#f4f2ec', 0.7, 0), h965.F, 0, h965.L, 0, 0.9, h965.g + 3.3, h965.g + 3.5);
  cb.box(paintMat('#f4f2ec', 0.7, 0), h965.F, 0, h965.L, 0.7, 0.9, h965.g + 4.2, h965.g + 4.35);
  // ---- w376977573 (west front, s from the north) ----
  const h573 = house(cb, {
    a: [-403.6, 37.2], b: [-399.2, 53.4], ring: [[-403.6, 37.2], [-399.2, 53.4], [-386.2, 50.0], [-390.4, 33.8], [-398.5, 35.9]],
    eave: 13.6, wall: mats.plaster('#f2ead8'), base: { y: 3.2, m: mats.tiles('#e8dcc4', 0.6) }, plinth: { y: 0.05, c: '#c8bca4' },
    openings: [
      { kind: 'win', s: 1.6, w: 2.6, y0: 0.3, h: 2.3, col: '#c9d0d4', cols: 1, rows: 1, frame: dk },
      { kind: 'door', s: 3.8, w: 1.1, y0: 0.05, h: 2.6, col: '#c9d0d4', fill: 'glass', cols: 1, rows: 1, frame: dk },
      ...[6.6, 10.2, 14.4].map((s): Opening => ({ kind: 'win', s, w: 2.4, y0: 0.4, h: 2.2, col: '#c9ccce', fill: 'louvres', frame: dk })),
      { kind: 'door', s: 12.3, w: 1.0, y0: 0.05, h: 2.6, col: '#c9d0d4', fill: 'glass', cols: 1, rows: 2, frame: dk },
      ...[2.0, 5.2, 8.4, 11.6, 14.8].flatMap((s) => [4.2, 7.1, 10.0].map((y0): Opening => ({ kind: 'win', s, w: 1.3, y0, h: 1.3, col: '#efefea', frame: wf, shutter: 0.6 }))),
    ],
  });
  cb.box(paintMat('#3a3230', 0.7, 0), h573.F, 0, h573.L, 0, 1.0, h573.g + 3.2, h573.g + 3.45);
  // ---- w1537677050 (north front, s from the east) ----
  const o050: Opening[] = [...[3.0, 7.2, 11.4].map((s): Opening => ({ kind: 'door2', s, w: 2.4, y0: 0.05, h: 2.4, col: '#2f6a3a', fill: 'panels', frame: wf }))];
  for (const s of [1.6, 15.0, 17.0]) o050.push({ kind: 'win', s, w: 1.2, y0: 4.0, h: 1.3, col: '#efefea', frame: { c: '#c8484a', w: 0.12 }, shutter: 0.6 });
  for (let s = 2.0; s < 18; s += 3.2) for (const y0 of [6.8, 9.6, 12.4]) o050.push({ kind: 'win', s, w: 1.3, y0, h: 1.3, col: '#efefea', frame: wf, shutter: 0.6 });
  const h050 = house(cb, {
    a: [-316.4, 228.9], b: [-334.1, 233.7], ring: [[-316.4, 228.9], [-334.1, 233.7], [-331.3, 245.2], [-313.8, 240.5]],
    eave: 15.0, wall: mats.plaster('#f0e4c4'), base: { y: 3.2, m: W }, plinth: { y: 0.2, c: '#d6d3cb' }, openings: o050,
  });
  cb.box(paintMat('#f4f4f0', 0.8, 0), h050.F, 4.6, 13.6, 0, 1.0, h050.g + 3.3, h050.g + 3.5);
  cb.box(new THREE.MeshStandardMaterial({ color: '#c9d4da', roughness: 0.1, metalness: 0.3, transparent: true, opacity: 0.55 }), h050.F, 4.6, 13.6, 0.95, 1.0, h050.g + 3.5, h050.g + 5.4);
  for (let s = 4.6; s <= 13.6; s += 1.0) cb.box(paintMat('#f4f4f0', 0.6, 0), h050.F, s - 0.04, s + 0.04, 0.92, 1.0, h050.g + 3.5, h050.g + 5.4);
  // ---- João de Deus 48 (west front, s from the north) ----
  const gfr = { c: '#8a8e92', w: 0.2 };
  const h48 = house(cb, {
    a: [-121.3, 380.9], b: [-119.3, 388.5], ring: [[-121.3, 380.9], [-119.3, 388.5], [-107.4, 385.6], [-104.1, 384.7], [-106.0, 377.1], [-111.1, 378.4]],
    eave: 12.4, wall: W, plinth: { y: 0.4, c: '#8a8e92', stone: true },
    openings: [
      ...[1.6, 4.0].map((s): Opening => ({ kind: 'win', s, w: 1.4, y0: 1.0, h: 1.3, col: '#efefea', frame: gfr, shutter: 0.8 })),
      ...[1.6, 4.6, 7.0].flatMap((s) => [5.0, 7.9, 10.6].map((y0): Opening => ({ kind: 'win', s, w: 1.2, y0, h: 1.3, col: '#efefea', frame: gfr, shutter: 0.6 }))),
    ],
    balconies: [{ s0: 0, s1: 3.0, y: 3.4, d: 0.8, rail: '#2f5a4a', edge: '#e8a8a0' }],
  });
  cb.box(mats.plaster('#e8a8a0'), h48.F, 4.0, 7.6, 0, 0.8, h48.g + 3.2, h48.g + 4.6);
  cb.box(paintMat('#5a5c5e', 0.6, 0), h48.F, 4.6, 7.0, 0.8, 0.84, h48.g + 3.5, h48.g + 4.3);
  // ---- w377271868 (north front, s from the east) ----
  const bt = mats.tiles('#e0d2b8', 0.9), cf = { c: '#f2ead8', w: 0.2 };
  const h868 = house(cb, {
    a: [-149.3, 356.4], b: [-166.2, 360.7], ring: [[-149.3, 356.4], [-166.2, 360.7], [-163.0, 373.3], [-161.6, 373.0], [-161.0, 375.4], [-147.9, 372.0], [-148.6, 369.2], [-146.1, 368.5]],
    eave: 14.6, wall: bt, wallUV: 0.9, plinth: { y: 0.3, c: '#c8bca4' },
    openings: [
      ...[1.6, 4.6, 7.6, 13.4, 16.2].map((s): Opening => ({ kind: 'win', s, w: 1.2, y0: 1.0, h: 1.4, col: '#efefea', cols: 2, rows: 3, frame: cf })),
      { kind: 'door', s: 10.6, w: 1.0, y0: 0.05, h: 2.5, col: '#f3f3ef', fill: 'glass', cols: 1, rows: 2, frame: { c: '#2f6a4a', w: 0.1 } },
      ...[1.6, 4.6, 7.6, 10.6, 13.4, 16.2].flatMap((s) => [4.0, 6.9, 9.8, 12.6].map((y0): Opening => ({ kind: 'win', s, w: 1.2, y0, h: 1.4, col: '#efefea', cols: 2, rows: 3, frame: cf }))),
    ],
  });
  cb.b.setUV(bt, 0.9);
  cb.box(az, h868.F, 9.8, 11.4, 0, 0.03, h868.g + 2.75, h868.g + 3.5);
  // ---- João de Deus 13 (east front, s from the south) ----
  const pch = mats.plaster('#f0c8ae');
  const h13 = house(cb, {
    a: [-130.4, 383.1], b: [-134.1, 368.6], ring: [[-130.4, 383.1], [-134.1, 368.6], [-144.5, 371.2], [-143.9, 373.5], [-145.6, 374.0], [-142.4, 386.1]],
    eave: 15.0, wall: pch, base: { y: 3.0, m: W }, plinth: { y: 0.3, c: '#d6d3cb' },
    openings: [
      { kind: 'door2', s: 1.8, w: 3.0, y0: 0.05, h: 2.6, col: '#2a2c2e', fill: 'panels', frame: 'none' },
      ...[5.0, 9.6, 12.6].map((s): Opening => ({ kind: 'win', s, w: 1.2, y0: 1.0, h: 1.3, col: '#efefea', cols: 2, rows: 2, frame: gfr })),
      { kind: 'door', s: 7.4, w: 0.9, y0: 0.05, h: 2.5, col: '#f3f3ef', fill: 'glass', cols: 1, rows: 2, frame: gfr },
      ...[2.0, 5.0, 8.0, 11.0, 13.6].flatMap((s) => [4.0, 6.9, 9.8, 12.6].map((y0): Opening => ({ kind: 'win', s, w: 1.2, y0, h: 1.3, col: '#efefea', cols: 2, rows: 2, frame: gfr }))),
    ],
  });
  cb.box(az, h13.F, 6.9, 7.9, 0, 0.03, h13.g + 2.7, h13.g + 3.2);
}

const mod: RefModule = {
  name: 'exercito-40-teal-bands',
  ids: [376254787, 376254789, 376240741, 376222505, 376064941, 376064973, 376064947, 376064965, 376977573, 1537677050, 377271863, 377271868, 377271870],
  build,
};
export default mod;
