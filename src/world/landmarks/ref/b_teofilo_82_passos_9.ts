// Rua Doutor Teófilo Braga 82 (the beauty studio) and prédios w1537677062 / w376977568 / w376977570, Rua Almirante
// Cândido dos Reis 2, the Arriaga prédios w376995270 / w376995262, Rua Dr. António Passos 9, Rua Jacinto José de Andrade
// 50, the 25 de Abril prédio w377302997 and the Exército prédios w376998989 / w376998983, from Diogo's photos (Street
// View 2026-05), on the align.json fronts. Openings in the order the photos show them.
//  - Teófilo Braga 82 (376971702), south front: cream with ochre pilasters: the shop window under a black awning; iron
//    balconies above.
//  - w1537677062, south front (s from the west): white with a pink pilaster: the glazed door in a stone surround, roller
//    windows in stone frames; a deep white overhang and white floors above.
//  - w376977568, north front: a high blank weathered white wall. w376977570, west front (s from the north): a long white
//    wall under a coping with the brown double door near its south end.
//  - Cândido dos Reis 2 (289701178): the derelict corner (west and south fronts): peeling white over a dado, filled
//    windows, a broken upper wall at the east end.
//  - w376995270, west front (s from the north): white over grey stone: aluminium casements, the dark glazed shop front;
//    a deep white overhang and floors above.
//  - w376995262, north front (s from the east): white over grey marble: a roller window in a stone frame.
//  - Passos 9 (377271884), east front (s from the south): cream with ochre panels round the roller windows under a white
//    overhang slab, the dark grilled door under a green transom.
//  - Jacinto 50 (377271887), west front (s from the north): grey marble cladding: the brown door, a roller window; then
//    weathered cream with a roller window.
//  - w377302997, west front (s from the north): a white single storey over grey: a roller window, the white door.
//  - w376998989, east front (s from the south): white with lime-green bands: the porch (brown door, a window, a glass
//    door) under a green-edged slab, the white roller garage door; a brown slatted pergola on the terrace above.
//  - w376998983, west front (s from the north): cream: white louvred windows, the louvred door, the louvred garage door.
import { paintMat, type P } from './kit';
import type { CB } from './kit';
import type { RefModule } from './index';
import { house, insetRing, mats, type Opening } from './facade';

function build(cb: CB) {
  const W = mats.plaster('#f6f6f2'), wf = { c: '#ecebe6', w: 0.08 }, dk = { c: '#2a2c2e', w: 0.06 };
  // ---- Teófilo Braga 82 (south front) ----
  const och = '#e0b060';
  const h82 = house(cb, {
    a: [-358.3, 66.2], b: [-355.5, 65.4], ring: [[-358.3, 66.2], [-355.5, 65.4], [-356.1, 63.0], [-358.9, 63.7]],
    eave: 12.4, wall: mats.plaster('#f2e6cc'), plinth: { y: 0.3, c: och },
    bands: [{ y0: 0, y1: 2.8, c: och, s0: 0, s1: 0.3 }],
    openings: [
      { kind: 'win', s: 1.6, w: 2.4, y0: 0.2, h: 2.4, col: '#c9ccce', cols: 1, rows: 1, frame: dk },
      ...[3.9, 6.9, 9.6].map((y0): Opening => ({ kind: 'french', s: 1.5, w: 1.0, y0, h: 2.0, col: '#efefea', frame: { c: och, w: 0.16 }, shutter: 0.5 })),
    ],
    balconies: [3.7, 6.7, 9.4].map((y) => ({ s0: 0.6, s1: 2.4, y, d: 0.5, rail: '#1d1e20', edge: '#ecebe6' })),
  });
  cb.box(paintMat('#1d1e20', 0.7, 0), h82.F, 0.3, 2.9, 0, 1.1, h82.g + 2.6, h82.g + 2.85);
  // ---- w1537677062 (south front, s from the west) ----
  const sf = { c: '#d8d4cc', w: 0.2, stone: true };
  const h062 = house(cb, {
    a: [-349.6, 131.3], b: [-334.8, 127.8], ring: [[-349.6, 131.3], [-334.8, 127.8], [-338.2, 115.9], [-352.7, 119.9]],
    eave: 14.8, wall: W, plinth: { y: 0.5, c: '#d8d4cc', stone: true },
    bands: [{ y0: 0, y1: 3.0, c: '#f0b8b8', s0: 6.4, s1: 6.8 }],
    openings: [
      { kind: 'win', s: 2.4, w: 1.4, y0: 1.0, h: 1.3, col: '#efefea', frame: sf, shutter: 0.9 },
      { kind: 'win', s: 5.0, w: 1.4, y0: 1.0, h: 1.3, col: '#efefea', frame: sf, shutter: 0.9 },
      { kind: 'door', s: 8.2, w: 1.0, y0: 0.05, h: 2.5, col: '#9aa0a4', fill: 'glass', cols: 1, rows: 2, frame: sf },
      { kind: 'win', s: 10.4, w: 1.4, y0: 1.0, h: 1.3, col: '#efefea', frame: sf, shutter: 0.9 },
      { kind: 'win', s: 13.4, w: 2.2, y0: 0.9, h: 1.6, col: '#efefea', frame: sf, shutter: 0.95 },
      ...[2.4, 6.0, 9.6, 13.0].flatMap((s) => [3.9, 6.8, 9.7, 12.6].map((y0): Opening => ({ kind: 'french', s, w: 1.3, y0, h: 2.0, col: '#efefea', frame: wf, shutter: 0.5 }))),
    ],
  });
  for (const y of [3.2, 6.1, 9.0, 11.9]) cb.box(paintMat('#f4f4f0', 0.8, 0), h062.F, 0, h062.L, 0, 1.2, h062.g + y, h062.g + y + 0.25);
  for (const y of [3.45, 6.35, 9.25, 12.15]) cb.box(paintMat('#e89a9a', 0.6, 0), h062.F, 0.2, 4.2, 1.12, 1.18, h062.g + y + 0.4, h062.g + y + 0.5);
  // ---- w376977568 (north front): a blank weathered wall ----
  house(cb, {
    a: [-359.7, 10.2], b: [-373.8, 14.0], ring: [[-359.7, 10.2], [-373.8, 14.0], [-372.4, 19.1], [-364.6, 17.1], [-361.6, 16.3], [-361.3, 17.5], [-358.4, 16.8], [-358.5, 16.4], [-358.1, 16.3]],
    eave: 4.2, wall: mats.weathered('#f2f0ea'), wallUV: 3, plinth: { y: 0.2, c: '#d6d3cb' }, openings: [],
  });
  // ---- w376977570 (west front, s from the north) ----
  const h570 = house(cb, {
    a: [-371.3, 23.4], b: [-367.6, 38.5], ring: [[-371.3, 23.4], [-367.6, 38.5], [-361.6, 37.0], [-361.9, 36.1], [-362.7, 32.7], [-360.6, 32.2], [-363.3, 21.4], [-364.0, 21.6]],
    eave: 3.6, wall: W, plinth: { y: 0.3, c: '#d6d3cb' },
    openings: [{ kind: 'door2', s: 13.4, w: 1.6, y0: 0.05, h: 2.4, col: '#7a4a2a', fill: 'panels', frame: wf }],
  });
  cb.box(paintMat('#ecebe6', 0.8, 0), h570.F, 0, h570.L, 0, 0.12, h570.g + 3.5, h570.g + 3.7);
  // ---- Cândido dos Reis 2: the derelict corner (west + south fronts) ----
  const r178: P[] = [[9.0, 361.6], [18.5, 358.7], [20.3, 365.5], [10.8, 368.2]];
  const wth = mats.weathered('#ecebe6'), fil = { c: '#d8d0bc', w: 0.16 };
  const hw = house(cb, {
    a: [9.0, 361.6], b: [10.8, 368.2], ring: [[9.0, 361.6], [10.8, 368.2], [20.3, 365.5], [18.5, 358.7]], mass: false,
    eave: 3.8, parapet: 4.4, wall: wth, wallUV: 2.5, plinth: { y: 0.6, c: '#c9c4b8' }, cornice: '#d8d6cf',
    openings: [2.0, 4.8].map((s): Opening => ({ kind: 'win', s, w: 1.2, y0: 1.0, h: 1.3, col: '#e0d8cc', fill: 'panels', frame: fil })),
  });
  const hs = house(cb, {
    a: [10.8, 368.2], b: [20.3, 365.5], ring: [[10.8, 368.2], [20.3, 365.5], [18.5, 358.7], [9.0, 361.6]], mass: false,
    eave: 3.8, parapet: 4.4, wall: wth, wallUV: 2.5, plinth: { y: 0.6, c: '#c9c4b8' }, cornice: '#d8d6cf',
    openings: [{ kind: 'win', s: 2.6, w: 1.2, y0: 1.0, h: 1.3, col: '#e0d8cc', fill: 'panels', frame: fil }],
  });
  cb.mass(paintMat('#ecebe6', 0.9, 0), insetRing(r178, 0.3), hw.g - 0.5, hw.g + 3.8);
  // the broken upper wall at the east end: two piers and a lintel left standing
  for (const [s0, s1] of [[6.4, 6.8], [9.3, 9.9]]) cb.box(wth, hs.F, s0, s1, -0.3, 0, hs.g + 4.4, hs.g + 6.6);
  cb.box(wth, hs.F, 6.4, 9.9, -0.3, 0, hs.g + 6.3, hs.g + 6.6);
  // ---- w376995270 (west front, s from the north) ----
  const h270 = house(cb, {
    a: [-363.7, -91.6], b: [-361.2, -81.6], ring: [[-363.7, -91.6], [-361.2, -81.6], [-351.7, -84.0], [-350.2, -77.6], [-346.6, -78.5], [-350.5, -93.4], [-356.1, -91.9]],
    eave: 14.2, wall: W, plinth: { y: 0.6, c: '#9a9ea0', stone: true },
    openings: [
      ...[2.0, 4.6].map((s): Opening => ({ kind: 'win', s, w: 1.4, y0: 1.0, h: 1.2, col: '#c9d0d4', cols: 2, rows: 1, frame: { c: '#c9ccce', w: 0.06 } })),
      { kind: 'win', s: 8.0, w: 2.2, y0: 0.6, h: 2.0, col: '#3a3c3e', cols: 2, rows: 1, frame: dk },
      ...[2.0, 5.0, 8.0].flatMap((s) => [4.0, 6.9, 9.8, 12.6].map((y0): Opening => ({ kind: 'win', s, w: 1.4, y0, h: 1.3, col: '#efefea', frame: wf, shutter: 0.6 }))),
    ],
  });
  cb.box(paintMat('#f4f4f0', 0.8, 0), h270.F, 0, h270.L, 0, 1.3, h270.g + 3.0, h270.g + 3.5);
  // ---- w376995262 (north front, s from the east) ----
  house(cb, {
    a: [-341.8, -121.4], b: [-354.8, -118.1], ring: [[-341.8, -121.4], [-354.8, -118.1], [-352.8, -110.6], [-348.8, -111.7], [-339.9, -114.0]],
    eave: 6.8, wall: W, plinth: { y: 0.7, c: '#5c6164', stone: true },
    openings: [
      { kind: 'win', s: 6.6, w: 1.4, y0: 1.0, h: 1.3, col: '#efefea', frame: { c: '#e2dccf', w: 0.2, stone: true }, shutter: 0.95 },
      { kind: 'win', s: 6.6, w: 1.2, y0: 4.2, h: 1.2, col: '#efefea', frame: wf, shutter: 0.7 },
    ],
  });
  // ---- Passos 9 (east front, s from the south) ----
  const oc = '#e8a838';
  const h9 = house(cb, {
    a: [-64.0, 360.0], b: [-66.0, 352.7], ring: [[-64.0, 360.0], [-66.0, 352.7], [-76.2, 355.3], [-74.3, 362.7]],
    eave: 4.6, wall: mats.plaster('#f2e8cc'), plinth: { y: 0.4, c: '#8a8e92', stone: true },
    bands: [{ y0: 0.4, y1: 2.7, c: oc, s0: 1.9, s1: 3.7 }, { y0: 0.4, y1: 2.7, c: oc, s0: 4.3, s1: 6.1 }],
    openings: [
      ...[2.8, 5.2].map((s): Opening => ({ kind: 'win', s, w: 1.2, y0: 1.2, h: 1.1, col: '#efefea', frame: { c: '#f2f2ee', w: 0.08 }, shutter: 0.9 })),
      { kind: 'door', s: 7.0, w: 0.85, y0: 0.05, h: 2.3, col: '#2a2c2e', fill: 'iron', frame: wf },
      { kind: 'win', s: 7.0, w: 0.85, y0: 2.45, h: 0.35, col: '#2f8a6a', frame: wf },
    ],
  });
  cb.box(paintMat('#f4f4f0', 0.8, 0), h9.F, 1.0, h9.L, 0, 0.9, h9.g + 2.9, h9.g + 3.15);
  // ---- Jacinto 50 (west front, s from the north) ----
  house(cb, {
    a: [-93.5, 351.5], b: [-91.6, 358.8], ring: [[-93.5, 351.5], [-91.6, 358.8], [-82.3, 356.3], [-78.4, 355.2], [-80.3, 348.1]],
    eave: 3.8, parapet: 4.4, wall: mats.tiles('#8a8e92', 0.6), wallUV: 0.6, plinth: { y: 0.1, c: '#5c6164' }, cornice: '#ecebe6',
    bands: [{ y0: 0, y1: 4.4, c: '#e8dcc0', s0: 5.2, s1: 7.55, mat: mats.weathered('#e8dcc0') }],
    openings: [
      { kind: 'door', s: 1.8, w: 0.9, y0: 0.05, h: 2.4, col: '#4a2e20', fill: 'glass', cols: 2, rows: 2, frame: { c: '#f2f2ee', w: 0.1 } },
      { kind: 'win', s: 3.9, w: 1.2, y0: 1.0, h: 1.2, col: '#efefea', frame: { c: '#f2f2ee', w: 0.1 }, shutter: 0.85 },
      { kind: 'win', s: 6.4, w: 1.1, y0: 1.0, h: 1.2, col: '#efefea', frame: { c: '#5a7aa0', w: 0.1 }, shutter: 0.85 },
    ],
  });
  // ---- w377302997 (west front, s from the north) ----
  house(cb, {
    a: [-197.1, 307.6], b: [-195.8, 312.9], ring: [[-197.1, 307.6], [-195.8, 312.9], [-186.0, 310.4], [-187.3, 305.2]],
    eave: 3.6, parapet: 3.9, wall: W, plinth: { y: 0.6, c: '#7d858a', stone: true }, cornice: '#ecebe6',
    openings: [
      { kind: 'win', s: 1.4, w: 1.2, y0: 1.0, h: 1.2, col: '#efefea', frame: { c: '#7d858a', w: 0.1 }, shutter: 0.8 },
      { kind: 'door', s: 3.7, w: 0.9, y0: 0.05, h: 2.4, col: '#f3f3ef', fill: 'panels', frame: wf },
    ],
  });
  // ---- w376998989 (east front, s from the south) ----
  const lg = '#8ac850';
  const h989 = house(cb, {
    a: [-303.6, -184.9], b: [-305.8, -193.2], ring: [[-303.6, -184.9], [-305.8, -193.2], [-317.3, -190.2], [-320.6, -189.3], [-318.3, -180.9]],
    eave: 7.6, wall: W, plinth: { y: 0.9, c: '#5c6164', stone: true },
    bands: [{ y0: 3.5, y1: 3.7, c: lg, p: 0.04 }],
    openings: [
      { kind: 'door', s: 1.6, w: 0.85, y0: 0.05, h: 2.4, col: '#6a3a22', fill: 'panels', frame: wf },
      { kind: 'win', s: 2.9, w: 1.0, y0: 1.0, h: 1.3, col: '#efefea', cols: 2, rows: 2, frame: wf },
      { kind: 'door', s: 4.2, w: 0.8, y0: 0.05, h: 2.4, col: '#c9d0d4', fill: 'glass', cols: 1, rows: 3, frame: wf },
      { kind: 'door2', s: 6.9, w: 2.4, y0: 0.05, h: 2.4, col: '#f2f2ee', fill: 'louvres', frame: wf },
    ],
  });
  cb.box(paintMat('#f4f4f0', 0.8, 0), h989.F, 0.6, 5.0, 0, 1.0, h989.g + 2.7, h989.g + 2.95);
  cb.box(paintMat(lg, 0.7, 0), h989.F, 0.6, 5.0, 0.98, 1.04, h989.g + 2.7, h989.g + 2.95);
  for (let s = 0.7; s < 5.0; s += 0.35) cb.box(paintMat('#7a4a2a', 0.7, 0), h989.F, s, s + 0.12, 0.1, 0.9, h989.g + 4.4, h989.g + 4.55);
  for (let y = 3.9; y < 4.8; y += 0.28) cb.box(paintMat('#7a4a2a', 0.7, 0), h989.F, 0.6, 5.0, 0.85, 0.9, h989.g + y, h989.g + y + 0.1);
  // ---- w376998983 (west front, s from the north) ----
  house(cb, {
    a: [-341.2, -153.8], b: [-339.2, -145.8], ring: [[-341.2, -153.8], [-339.2, -145.8], [-325.3, -149.5], [-327.5, -157.4]],
    eave: 6.4, wall: mats.plaster('#f0e4c4'), plinth: { y: 0.4, c: '#e2dccf', stone: true },
    openings: [
      ...[1.2, 3.0].map((s): Opening => ({ kind: 'win', s, w: 1.1, y0: 1.0, h: 1.2, col: '#f2f2ee', fill: 'louvres', frame: wf })),
      { kind: 'door', s: 4.8, w: 0.9, y0: 0.05, h: 2.4, col: '#f0ead8', fill: 'louvres', frame: { c: '#e2d8c4', w: 0.14 } },
      { kind: 'door2', s: 6.8, w: 2.2, y0: 0.05, h: 2.4, col: '#f0ead8', fill: 'louvres', frame: { c: '#e2d8c4', w: 0.14 } },
      ...[1.6, 4.6].map((s): Opening => ({ kind: 'win', s, w: 1.2, y0: 3.9, h: 1.3, col: '#efefea', frame: wf, shutter: 0.6 })),
    ],
  });
}

const mod: RefModule = {
  name: 'teofilo-82-passos-9',
  ids: [376971702, 1537677062, 376977568, 376977570, 289701178, 376995270, 376995262, 377271884, 377271887, 377302997, 376998989, 376998983],
  build,
};
export default mod;
