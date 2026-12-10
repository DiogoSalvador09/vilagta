// Crispim (the corner prédio w376222494 beside the Rua de Angola café), the Exército prédios w376998977 / w376998968 /
// w376998975 / w376222507, Rua João de Deus 52 and prédios w377302991 / w377303018, Rua Dr. António Passos 3, Rua Jacinto
// José de Andrade 49, the Teófilo Braga prédio w376977579, Rua Doutor Manuel d'Arriaga 56 and the derelict warehouse at
// Avenida da República 45, from Diogo's photos (Street View 2026-05), on the align.json fronts. Openings in the order
// the photos show them.
//  - Crispim (376222494), east front (s from the south): beige with dark mosaic panels under the roller windows; a long
//    balcony with a mosaic front above.
//  - w376998977, west front (s from the north): white under a balustrade: brown louvred windows in grey frames either
//    side of the recessed porch with steps, the white double door and a gold band.
//  - w376998968, south front (s from the west): white over an orange dado with an orange band: a grilled window, roller
//    windows in grey frames.
//  - w376998975, east front (s from the south): mustard mosaic tiles below: the white grille door, roller windows; a pink
//    balcony with a white rail above.
//  - w376222507, west front (s from the north): cream over crazy-paving stone: white louvred windows; a railed balcony
//    above.
//  - João de Deus 52 (377271861), west front (s from the north): white over grey: the green-glazed grille door, roller
//    windows; a white overhang above.
//  - w377302991, west front (s from the north): weathered white: a bricked-up window, a small door.
//  - w377303018, south front (s from the west): yellow: a casement and the glazed grille door in grey stone frames.
//  - Passos 3 (377271880), east front (s from the south): pale green with white pilasters: a roller window, the dark
//    grilled door, casements in grey frames.
//  - Jacinto 49 (377307052), east front (s from the south): white under a moulded cornice over grey: roller
//    windows either side of the white plank door "61".
//  - w376977579, east front (s from the south): dark grey stone cladding below: the shop's glazed windows and door under
//    a white overhang; white floors above.
//  - Arriaga 56 (376064942), south front (s from the west): lavender over white marble tiles under an overhang: roller
//    windows, the grey door.
//  - República 45 (285870795), north front (s from the east): a derelict ochre warehouse: two long rows of broken
//    small-paned windows, a weathered dado with generic scrawls.
import * as THREE from 'three';
import { paintMat, textTex } from './kit';
import type { CB } from './kit';
import type { RefModule } from './index';
import { house, mats, type Opening } from './facade';

function build(cb: CB) {
  const W = mats.plaster('#f6f6f2'), wf = { c: '#ecebe6', w: 0.08 }, dk = { c: '#2a2c2e', w: 0.06 };
  const gf = { c: '#9a9ea0', w: 0.14 };
  // ---- Crispim (east front, s from the south) ----
  const mos = mats.tiles('#4a5a52', 0.08);
  const hc = house(cb, {
    a: [-270.5, -268.7], b: [-272.2, -275.4], ring: [[-270.5, -268.7], [-272.2, -275.4], [-291.6, -270.4], [-289.9, -263.8], [-283.4, -265.4]],
    eave: 11.4, wall: mats.plaster('#ece0c8'), plinth: { y: 0.2, c: '#c9c4b8' },
    openings: [
      ...[1.8, 5.0].map((s): Opening => ({ kind: 'win', s, w: 1.4, y0: 1.2, h: 1.3, col: '#efefea', frame: { c: '#f2f2ee', w: 0.12 }, shutter: 0.8 })),
      ...[1.8, 5.0].flatMap((s) => [3.8, 6.7, 9.4].map((y0): Opening => ({ kind: 'win', s, w: 1.4, y0, h: 1.4, col: '#efefea', frame: wf, shutter: 0.6 }))),
    ],
  });
  cb.b.setUV(mos, 0.08);
  for (const s of [1.8, 5.0]) cb.box(mos, hc.F, s - 0.8, s + 0.8, -0.01, 0.03, hc.g + 0.2, hc.g + 1.1);
  cb.box(paintMat('#f2f2ee', 0.8, 0), hc.F, 0, hc.L, 0, 1.0, hc.g + 3.2, hc.g + 3.4);
  cb.box(mos, hc.F, 0, hc.L, 0.95, 1.0, hc.g + 3.4, hc.g + 4.2);
  // ---- Crispim, the long street face (s from the east corner) (Diogo's H capture (-269.3, -284.7), 10 Dec: "exactly the
  // same as irl"; Google Street View 2026-05 square-on at (-288.9, -284.9), data/sv-look cr_cr_n): white render, the
  // ground floor's roller windows over dark speckled stone panels, a small louvred window, the glazed wooden entrance
  // door in a dark granite surround under a slim canopy; on each upper floor a continuous balcony whose front alternates
  // mottled grey-green stone panels and terracotta ones; white pilaster strips either side of the stair bay. (Before:
  // the town's generic grey stone wall with tall barred windows.)
  { const gran = mats.stone('#5a5a58'), wood = '#9a6a3a', W2 = paintMat('#f4f4f1', 0.85, 0);
    const roller = (s: number, y0: number, w = 1.4): Opening => ({ kind: 'win', s, w, y0, h: 1.3, col: '#efefea', frame: { c: '#f2f2ee', w: 0.12 }, shutter: 0.85 });
    const cols = [2.1, 4.9, 7.2, 10.6, 13.7, 17.1];
    const hs = house(cb, { a: [-272.2, -275.4], b: [-291.6, -270.4], ring: [[-270.5, -268.7], [-272.2, -275.4], [-291.6, -270.4], [-289.9, -263.8], [-283.4, -265.4]], mass: false, roof: false,
      eave: 11.4, wall: mats.plaster('#f2f1ec'), plinth: { y: 0.2, c: '#c9c4b8' },
      openings: [roller(2.1, 1.1), { kind: 'win', s: 4.9, w: 0.9, y0: 1.5, h: 0.7, col: '#efefea', fill: 'louvres', frame: { c: '#e8d8b8', w: 0.1 } }, roller(7.2, 1.1),
        { kind: 'door', s: 10.6, w: 1.3, y0: 0.05, h: 2.5, col: wood, fill: 'glass', cols: 2, rows: 1, frame: { c: '#7a5a3a', w: 0.08 }, depth: 0.25 }, roller(13.7, 1.1), roller(17.1, 1.1),
        ...[3.8, 6.7, 9.4].flatMap((y) => cols.map((s) => roller(s, y, s === 4.9 ? 1.1 : 1.4)))] });
    const { F, g } = hs;
    for (const s of [2.1, 7.2, 13.7, 17.1]) cb.box(gran, F, s - 0.75, s + 0.75, 0, 0.03, g + 0.2, g + 1.0);   // the dark panels under the ground windows
    for (const [a, b] of [[9.45, 9.95], [11.25, 11.75]]) cb.box(gran, F, a, b, 0, 0.05, g, g + 2.75);                   // the entrance's granite surround
    cb.box(gran, F, 9.45, 11.75, 0, 0.05, g + 2.55, g + 2.75);
    cb.box(W2, F, 9.6, 11.6, 0, 0.9, g + 2.75, g + 2.85);                                                       // its canopy
    for (const s of [9.0, 12.2]) cb.box(W2, F, s - 0.15, s + 0.15, 0, 0.06, g, g + 11.4);                        // pilasters by the stair bay
    const stoneP = mats.stone('#c4c8bc'), terr = paintMat('#c98270', 0.85, 0);
    for (const y of [3.05, 5.95, 8.85]) {
      cb.box(W2, F, 0.1, hs.L - 0.1, 0, 1.0, g + y - 0.15, g + y);                                                // the slab
      let s = 0.2, k = 0; while (s < hs.L - 0.3) { const w = k % 2 ? 1.2 : 3.4, e = Math.min(s + w, hs.L - 0.2); cb.box(k % 2 ? terr : stoneP, F, s, e, 0.92, 1.0, g + y, g + y + 0.75); s = e; k++; }
      cb.box(paintMat('#8a8e90', 0.5, 0.5), F, 0.2, hs.L - 0.2, 0.94, 0.98, g + y + 0.95, g + y + 1.0);         // the thin rail on top
      cb.solid(F, 0.1, hs.L - 0.1, 0, 1.0, g + y - 0.15, g + y + 1.0);
    } }
  // ---- w376998977 (west front, s from the north) ----
  const h977 = house(cb, {
    a: [-350.4, -189.1], b: [-347.4, -177.7], ring: [[-350.4, -189.1], [-347.4, -177.7], [-334.0, -181.3], [-329.3, -182.6], [-332.4, -194.0]],
    eave: 4.2, wall: W, plinth: { y: 0.4, c: '#d6d3cb' },
    openings: [
      ...[1.4, 3.6, 8.8, 10.8].map((s): Opening => ({ kind: 'win', s, w: 1.0, y0: 1.0, h: 1.4, col: '#5a3a22', fill: 'louvres', frame: gf })),
      { kind: 'door2', s: 6.2, w: 1.5, y0: 0.6, h: 2.3, col: '#f3f3ef', fill: 'panels', frame: { c: '#2a2c2e', w: 0.06 } },
    ],
  });
  cb.box(paintMat('#ece8de', 0.8, 0), h977.F, 4.9, 7.5, 0, 0.9, h977.g, h977.g + 0.6);
  cb.box(paintMat('#ece8de', 0.8, 0), h977.F, 4.9, 7.5, 0.9, 1.3, h977.g, h977.g + 0.3);
  cb.box(paintMat('#d8b040', 0.4, 0.3), h977.F, 4.9, 7.5, 0, 0.1, h977.g + 3.05, h977.g + 3.2);
  for (let s = 0.2; s < h977.L; s += 0.28) cb.geo(paintMat('#f4f2ec', 0.7, 0), new THREE.CylinderGeometry(0.07, 0.09, 0.7, 6), h977.F, s, -0.1, h977.g + 4.6);
  cb.box(paintMat('#f4f2ec', 0.7, 0), h977.F, 0, h977.L, -0.2, 0.0, h977.g + 4.95, h977.g + 5.1);
  // ---- w376998968 (south front, s from the west) ----
  const or = '#d87830';
  house(cb, {
    a: [-371.8, -121.7], b: [-355.8, -125.7],
    ring: [[-371.8, -121.7], [-355.8, -125.7], [-357.0, -130.6], [-357.6, -133.0], [-362.2, -131.9], [-363.9, -138.9], [-363.3, -139.0], [-363.0, -137.8], [-359.5, -138.7], [-360.5, -142.9], [-362.6, -142.4], [-376.1, -139.0]],
    eave: 15.4, wall: W, plinth: { y: 0.6, c: or },
    bands: [{ y0: 3.0, y1: 3.6, c: or, p: 0.04 }],
    openings: [
      { kind: 'win', s: 1.2, w: 0.9, y0: 1.0, h: 1.2, col: '#3a3c3e', fill: 'iron', frame: wf },
      ...[5.0, 10.2, 14.0].map((s): Opening => ({ kind: 'win', s, w: 1.7, y0: 1.0, h: 1.3, col: '#efefea', frame: gf, shutter: 0.9 })),
      ...[2.0, 5.4, 9.0, 12.6, 15.0].flatMap((s) => [4.2, 7.1, 10.0, 12.9].map((y0): Opening => ({ kind: 'win', s, w: 1.3, y0, h: 1.3, col: '#efefea', frame: wf, shutter: 0.6 }))),
    ],
  });
  // ---- w376998975 (east front, s from the south) ----
  const must = mats.tiles('#c8a040', 0.08);
  const h975 = house(cb, {
    a: [-348.3, -146.5], b: [-350.3, -153.9], ring: [[-348.3, -146.5], [-350.3, -153.9], [-362.3, -150.7], [-364.7, -150.3], [-363.8, -147.0], [-360.9, -147.7], [-359.9, -143.7]],
    eave: 12.2, wall: W, base: { y: 3.0, m: must, uv: 0.08 }, plinth: { y: 0.05, c: '#8a6a30' },
    openings: [
      { kind: 'door', s: 0.9, w: 0.85, y0: 0.05, h: 2.4, col: '#f3f3ef', fill: 'iron', frame: wf },
      ...[3.0, 6.0].map((s): Opening => ({ kind: 'win', s, w: 1.4, y0: 1.0, h: 1.3, col: '#efefea', frame: wf, shutter: 0.4 })),
      ...[1.6, 4.4, 6.8].flatMap((s) => [3.8, 6.7, 9.5].map((y0): Opening => ({ kind: 'french', s, w: 1.2, y0, h: 2.0, col: '#efefea', frame: wf, shutter: 0.55 }))),
    ],
    balconies: [3.5, 6.4, 9.2].map((y) => ({ s0: 0.3, s1: 7.5, y, d: 1.0, rail: '#f2f2ee', edge: '#f0c8c0', front: '#f0c8c0', solid: 0.5 })),
  });
  cb.b.setUV(must, 0.08);
  void h975;
  // ---- w376222507 (west front, s from the north) ----
  const crazy = new THREE.MeshStandardMaterial({ roughness: 0.85, map: (() => { const t = textTex(64, 64, (x) => { x.fillStyle = '#e8e0d0'; x.fillRect(0, 0, 64, 64); x.strokeStyle = '#a89a86'; x.lineWidth = 1.5; for (let i = 0; i < 14; i++) { x.beginPath(); const cx = (i * 23) % 64, cy = (i * 37) % 64; x.moveTo(cx, cy); x.lineTo(cx + 14, cy + 4); x.lineTo(cx + 10, cy + 16); x.lineTo(cx - 3, cy + 12); x.closePath(); x.stroke(); } }); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; })() });
  house(cb, {
    a: [-308.5, -245.3], b: [-307.3, -241.1], ring: [[-308.5, -245.3], [-307.3, -241.1], [-295.2, -244.2], [-296.3, -248.4], [-297.0, -248.2]],
    eave: 7.0, wall: mats.plaster('#f2e6cc'), base: { y: 0.9, m: crazy, uv: 0.8 }, plinth: { y: 0.05, c: '#a89a86' },
    openings: [
      ...[1.2, 3.4].map((s): Opening => ({ kind: 'win', s, w: 1.2, y0: 1.1, h: 1.2, col: '#f2f2ee', fill: 'louvres', frame: { c: '#f2f2ee', w: 0.08 } })),
      { kind: 'french', s: 2.2, w: 1.4, y0: 3.6, h: 2.0, col: '#efefea', frame: wf, shutter: 0.5 },
    ],
    balconies: [{ s0: 0, s1: 4.4, y: 3.2, d: 1.0, rail: '#f2f2ee', edge: '#f2f2ee' }],
  });
  // ---- João de Deus 52 (west front, s from the north) ----
  const h52 = house(cb, {
    a: [-125.2, 366.5], b: [-123.2, 374.2], ring: [[-125.2, 366.5], [-123.2, 374.2], [-114.5, 372.0], [-109.6, 370.8], [-110.9, 365.7], [-114.1, 366.5], [-114.7, 364.0]],
    eave: 12.0, wall: W, plinth: { y: 0.6, c: '#9a9ea0', stone: true },
    openings: [
      { kind: 'door', s: 0.8, w: 0.9, y0: 0.05, h: 2.4, col: '#3a8a5a', fill: 'iron', frame: wf },
      ...[3.4, 6.2].map((s): Opening => ({ kind: 'win', s, w: 1.5, y0: 1.0, h: 1.3, col: '#efefea', frame: wf, shutter: 0.9 })),
      ...[1.6, 4.4, 6.8].flatMap((s) => [4.0, 7.0, 9.8].map((y0): Opening => ({ kind: 'win', s, w: 1.3, y0, h: 1.3, col: '#efefea', frame: wf, shutter: 0.6 }))),
    ],
  });
  cb.box(paintMat('#f4f4f0', 0.8, 0), h52.F, 0, h52.L, 0, 0.8, h52.g + 3.0, h52.g + 3.4);
  // ---- w377302991 (west front, s from the north) ----
  const h991 = house(cb, {
    a: [-188.8, 340.1], b: [-187.4, 345.4], ring: [[-188.8, 340.1], [-187.4, 345.4], [-176.6, 342.6], [-178.0, 337.2], [-181.2, 338.1]],
    eave: 3.5, parapet: 4.0, wall: mats.weathered('#ece8de'), wallUV: 2.5, plinth: { y: 0.4, c: '#c9c4b8' }, cornice: '#d8d6cf',
    openings: [{ kind: 'door', s: 4.4, w: 0.8, y0: 0.05, h: 2.2, col: '#e8e4dc', fill: 'panels', frame: wf }],
  });
  cb.box(mats.tiles('#a0503a', 0.12), h991.F, 1.0, 2.2, 0, 0.02, h991.g + 0.6, h991.g + 1.8);
  // ---- w377303018 (south front, s from the west) ----
  house(cb, {
    a: [-170.1, 352.6], b: [-164.9, 351.2], ring: [[-170.1, 352.6], [-164.9, 351.2], [-166.8, 344.0], [-172.0, 345.3], [-171.6, 346.9]],
    eave: 3.4, wall: mats.plaster('#f0d070'), plinth: { y: 0.3, c: '#d8d4cc' },
    bands: [{ y0: 0, y1: 3.4, c: '#f4f4f0', s0: 0, s1: 0.3 }],
    openings: [
      { kind: 'win', s: 1.8, w: 1.3, y0: 0.9, h: 1.4, col: '#efefea', cols: 2, rows: 1, frame: { c: '#9a9ea0', w: 0.28, stone: true } },
      { kind: 'door', s: 4.2, w: 0.85, y0: 0.05, h: 2.4, col: '#f3f3ef', fill: 'iron', frame: { c: '#9a9ea0', w: 0.2, stone: true } },
    ],
  });
  // ---- Passos 3 (east front, s from the south) ----
  house(cb, {
    a: [-57.7, 384.1], b: [-59.8, 376.2], ring: [[-57.7, 384.1], [-59.8, 376.2], [-67.2, 378.1], [-68.1, 378.4], [-67.3, 381.6], [-65.2, 381.1], [-64.0, 385.7]],
    eave: 6.8, wall: mats.plaster('#d4e6d4'), plinth: { y: 0.5, c: '#c9c6be', stone: true },
    bands: [{ y0: 0, y1: 6.8, c: '#f4f4f0', s0: 2.4, s1: 2.7 }, { y0: 3.1, y1: 3.3, c: '#f4f4f0', p: 0.03 }],
    openings: [
      { kind: 'win', s: 1.0, w: 1.0, y0: 1.0, h: 1.1, col: '#efefea', frame: wf, shutter: 0.8 },
      { kind: 'door', s: 3.6, w: 0.85, y0: 0.05, h: 2.3, col: '#2a2c2e', fill: 'iron', frame: { c: '#9a9ea0', w: 0.12 } },
      { kind: 'win', s: 6.0, w: 1.3, y0: 0.9, h: 1.4, col: '#efefea', cols: 2, rows: 3, frame: gf },
      ...[1.4, 5.0].map((s): Opening => ({ kind: 'win', s, w: 1.2, y0: 4.0, h: 1.4, col: '#efefea', cols: 2, rows: 3, frame: gf })),
    ],
  });
  // ---- Jacinto 49 (east front, s from the south) ----
  house(cb, {
    a: [-96.1, 374.7], b: [-97.8, 368.0], ring: [[-96.1, 374.7], [-97.8, 368.0], [-107.7, 370.5], [-106.0, 377.1]],
    eave: 4.2, parapet: 4.8, wall: W, plinth: { y: 0.6, c: '#9a9ea0', stone: true }, cornice: '#e2dccf',
    openings: [
      { kind: 'win', s: 1.4, w: 1.2, y0: 1.0, h: 1.2, col: '#efefea', frame: wf, shutter: 0.9 },
      { kind: 'door', s: 3.6, w: 1.0, y0: 0.05, h: 2.4, col: '#f0eee6', fill: 'panels', frame: wf },
      { kind: 'win', s: 5.8, w: 1.4, y0: 1.0, h: 1.2, col: '#efefea', frame: wf, shutter: 0.9 },
    ],
  });
  // ---- w376977579 (east front, s from the south) ----
  const h579 = house(cb, {
    a: [-377.5, 30.6], b: [-379.5, 22.7], ring: [[-377.5, 30.6], [-379.5, 22.7], [-391.2, 25.5], [-390.1, 30.1], [-388.2, 29.7], [-387.3, 33.1], [-385.3, 32.6]],
    eave: 12.6, wall: W, base: { y: 3.0, m: mats.tiles('#6a6e72', 0.5) }, plinth: { y: 0.05, c: '#4a4e52' },
    openings: [
      { kind: 'win', s: 2.0, w: 2.4, y0: 0.4, h: 2.2, col: '#c9d0d4', cols: 2, rows: 1, frame: dk },
      { kind: 'door', s: 4.4, w: 1.0, y0: 0.05, h: 2.6, col: '#3a3c3e', fill: 'glass', cols: 1, rows: 1, frame: dk },
      { kind: 'win', s: 6.6, w: 1.8, y0: 0.4, h: 2.2, col: '#c9d0d4', cols: 1, rows: 1, frame: dk },
      ...[1.6, 4.4, 6.8].flatMap((s) => [4.0, 6.9, 9.8].map((y0): Opening => ({ kind: 'win', s, w: 1.3, y0, h: 1.3, col: '#efefea', frame: wf, shutter: 0.6 }))),
    ],
  });
  cb.box(paintMat('#f4f4f0', 0.8, 0), h579.F, 0, h579.L, 0, 1.0, h579.g + 3.0, h579.g + 3.3);
  // ---- Arriaga 56 (south front, s from the west) ----
  const h56 = house(cb, {
    a: [-387.0, -55.6], b: [-378.5, -57.9], ring: [[-387.0, -55.6], [-378.5, -57.9], [-380.3, -64.6], [-380.9, -66.5], [-389.4, -64.2]],
    eave: 11.2, wall: mats.plaster('#c8cce8'), base: { y: 1.3, m: mats.tiles('#eceae4', 0.5) }, plinth: { y: 0.05, c: '#c9c6be' },
    openings: [
      ...[1.6, 4.4].map((s): Opening => ({ kind: 'win', s, w: 1.4, y0: 1.2, h: 1.3, col: '#efefea', frame: { c: '#f2f2ee', w: 0.12 }, shutter: 0.6 })),
      { kind: 'door', s: 7.4, w: 1.0, y0: 0.05, h: 2.5, col: '#9aa0a4', fill: 'panels', frame: wf },
      { kind: 'win', s: 7.4, w: 1.0, y0: 2.6, h: 0.4, col: '#3a3c3e', frame: wf },
      ...[1.6, 4.4, 7.2].flatMap((s) => [4.0, 7.0].map((y0): Opening => ({ kind: 'win', s, w: 1.3, y0, h: 1.3, col: '#efefea', frame: wf, shutter: 0.6 }))),
    ],
  });
  cb.box(paintMat('#f4f4f0', 0.8, 0), h56.F, 0, h56.L, 0, 1.0, h56.g + 3.2, h56.g + 3.5);
  // ---- República 45 (north front, s from the east): the derelict warehouse ----
  const hw = house(cb, {
    a: [189.1, 337.1], b: [168.8, 342.2], ring: [[189.1, 337.1], [168.8, 342.2], [170.7, 349.6], [191.1, 344.5]],
    eave: 4.6, wall: mats.weathered('#e0c070'), wallUV: 3, base: { y: 1.4, m: mats.weathered('#a8a090') }, plinth: { y: 0.05, c: '#8a8278' }, roof: '#8a7a6a',
    openings: [9.4, 13.0, 16.6].flatMap((s): Opening[] => [
      { kind: 'win', s, w: 3.2, y0: 1.6, h: 0.9, col: '#3a3028', cols: 6, rows: 2, frame: { c: '#6a4228', w: 0.06 } },
      { kind: 'win', s, w: 3.2, y0: 2.8, h: 0.6, col: '#3a3028', cols: 6, rows: 1, frame: { c: '#6a4228', w: 0.06 } },
    ]),
  });
  const scrawl = (seed: number) => textTex(128, 48, (x) => { x.clearRect(0, 0, 128, 48); x.strokeStyle = seed % 2 ? '#2a2c40' : '#3a3a3a'; x.lineWidth = 3; x.beginPath(); for (let i = 0; i < 9; i++) { const px = 8 + i * 13, py = 24 + Math.sin(i * 1.7 + seed) * 14; if (i) x.lineTo(px, py); else x.moveTo(px, py); } x.stroke(); });
  for (const [s, k] of [[7.4, 1], [13.6, 2], [17.4, 3]] as [number, number][]) cb.plane(scrawl(k), hw.F, s, 0.03, hw.g + 0.9, 2.0, 0.7, { transparent: true });
}

const mod: RefModule = {
  name: 'crispim-exercito-porch',
  ids: [376222494, 376998977, 376998968, 376998975, 376222507, 377271861, 377302991, 377303018, 377271880, 377307052, 376977579, 376064942, 285870795],
  build,
};
export default mod;
