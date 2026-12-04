// The Rua de Angola café (prédio w376222495), Rua Doutor Manuel d'Arriaga 45 / 45-A and prédios w376067306 /
// w376064944, the Teófilo Braga prédios w376977581 / w376977582, Rua João de Deus 56 / 54 and prédio w377303017, and the
// Exército prédio w376998976 and 34, from Diogo's photos (Street View 2026-05), on the align.json fronts. Openings in the
// order the photos show them.
//  - w376222495, east front (s from the south): grey stone cladding below: the café's glazed door and window behind a
//    wooden terrace fence, grilled windows, the white grille door; a long cream balcony and red-framed windows above.
//  - Arriaga 45-A / 45 (376071560 / 376067304), north fronts (s from the east): white: the shop's dark windows under a
//    projecting box, tall brown glazed strips, the arched brown door.
//  - w376067306, west front (s from the north): a white single storey: a grilled window, white louvred windows either
//    side of the white door.
//  - w376064944, east front: lavender under a yellow band: the beauty salon's glass front.
//  - w376977581, east front (s from the south): cream under a grey-framed parapet: a brown louvred window and the brown
//    door "7" in stone frames. w376977582, east front (s from the south): a grilled casement in a stone frame, a narrow
//    brown door; a curved iron balcony above.
//  - João de Deus 56 (377307050), west front (s from the north): white with grey corners over grey: a casement, the white
//    double door under an arched fanlight. João de Deus 54 (377271860), west front (s from the north): white over yellow:
//    the brown door, the white grille door, a roller window.
//  - w377303017, south front (s from the west): beige stone tiles: a roller window, the recessed glazed entrance "24"; a
//    yellow band and white-barred balconies above.
//  - w376998976, east front (s from the south): pink: the dark entrance, the glazed shop front; brown louvred french
//    windows behind curved black balconies above.
//  - Exército 34 (376254782), east front (s from the south): white with slate-grey panels over grey under a dark
//    overhang: roller windows, a casement.
import { paintMat } from './kit';
import type { CB } from './kit';
import type { RefModule } from './index';
import { house, mats, type Opening } from './facade';

function build(cb: CB) {
  const W = mats.plaster('#f6f6f2'), wf = { c: '#ecebe6', w: 0.08 }, dk = { c: '#2a2c2e', w: 0.06 };
  const sf = { c: '#d8d4cc', w: 0.2, stone: true };
  // ---- the Rua de Angola café (east front, s from the south) ----
  const red = '#c8484a', rf = { c: red, w: 0.16 };
  const h495 = house(cb, {
    a: [-267.4, -260.2], b: [-269.6, -268.9], ring: [[-267.4, -260.2], [-269.6, -268.9], [-283.4, -265.4], [-281.3, -256.7]],
    eave: 12.2, wall: mats.plaster('#f2e6cc'), base: { y: 3.0, m: mats.tiles('#7d8288', 0.5) }, plinth: { y: 0.05, c: '#5c6164' },
    openings: [
      { kind: 'door', s: 1.2, w: 1.0, y0: 0.05, h: 2.5, col: '#3a3c3e', fill: 'glass', cols: 1, rows: 2, frame: dk },
      { kind: 'win', s: 2.7, w: 1.2, y0: 0.6, h: 1.9, col: '#c9ccce', cols: 1, rows: 2, frame: dk },
      { kind: 'win', s: 5.0, w: 1.2, y0: 1.0, h: 1.2, col: '#3a3c3e', fill: 'iron', frame: wf },
      { kind: 'door', s: 7.0, w: 0.9, y0: 0.05, h: 2.4, col: '#f3f3ef', fill: 'iron', frame: wf },
      ...[1.4, 4.4, 7.2].flatMap((s) => [3.8, 6.7, 9.6].map((y0): Opening => ({ kind: 'french', s, w: 1.2, y0, h: 2.0, col: '#efefea', frame: rf, shutter: 0.5 }))),
    ],
    balconies: [3.5, 6.4, 9.3].map((y) => ({ s0: 0.2, s1: 8.8, y, d: 1.0, rail: '#f2f2ee', edge: '#f0dcb8', front: '#f0dcb8', solid: 0.6 })),
  });
  for (const s of [0.3, 2.2, 4.1]) cb.box(paintMat('#7a4a2a', 0.8, 0), h495.F, s, s + 1.7, 2.0, 2.08, h495.g + 0.1, h495.g + 1.0);
  cb.box(paintMat('#7a4a2a', 0.8, 0), h495.F, 0.3, 5.8, 2.0, 2.1, h495.g + 1.0, h495.g + 1.08);
  // ---- Arriaga 45-A / 45 (north fronts, s from the east) ----
  const br = '#5a3424';
  const h560 = house(cb, {
    a: [-376.0, -49.1], b: [-379.0, -48.4], ring: [[-376.0, -49.1], [-379.0, -48.4], [-378.3, -45.7], [-375.3, -46.5]],
    eave: 6.6, wall: W, plinth: { y: 0.2, c: '#8a2a2a' },
    openings: [{ kind: 'win', s: 1.5, w: 2.4, y0: 0.4, h: 2.1, col: '#2a2c2e', cols: 2, rows: 1, frame: dk }],
  });
  cb.box(mats.plaster('#f4f4f0'), h560.F, 0.2, 3.1, 0, 0.8, h560.g + 3.0, h560.g + 4.2);
  const h45 = house(cb, {
    a: [-379.0, -48.4], b: [-387.8, -46.0],
    ring: [[-379.0, -48.4], [-387.8, -46.0], [-385.8, -38.3], [-378.5, -40.2], [-376.5, -40.7], [-377.2, -43.5], [-373.7, -44.4], [-374.9, -49.4], [-376.0, -49.1], [-375.3, -46.5], [-378.3, -45.7]],
    eave: 8.6, wall: W, plinth: { y: 0.2, c: '#8a2a2a' },
    openings: [
      { kind: 'win', s: 1.1, w: 2.0, y0: 0.4, h: 2.1, col: '#2a2c2e', cols: 2, rows: 1, frame: dk },
      { kind: 'win', s: 3.2, w: 0.6, y0: 0.3, h: 8.0, col: '#4a2e20', cols: 1, rows: 8, frame: { c: br, w: 0.05 } },
      { kind: 'win', s: 6.0, w: 0.5, y0: 0.3, h: 8.0, col: '#4a2e20', cols: 1, rows: 8, frame: { c: br, w: 0.05 } },
      { kind: 'door', s: 7.8, w: 0.9, y0: 0.05, h: 2.4, col: br, fill: 'panels', frame: wf, arch: 0.45 },
      { kind: 'win', s: 7.6, w: 0.8, y0: 6.0, h: 1.0, col: '#efefea', frame: wf, shutter: 0.6 },
    ],
  });
  cb.box(mats.plaster('#f4f4f0'), h45.F, 0, 2.6, 0, 0.8, h45.g + 3.0, h45.g + 4.2);
  cb.box(paintMat('#e8b838', 0.8, 0), h45.F, 0.2, 2.0, 0.04, 0.06, h45.g + 2.6, h45.g + 2.85);
  // ---- w376067306 (west front, s from the north) ----
  house(cb, {
    a: [-385.8, -38.3], b: [-384.0, -31.5], ring: [[-385.8, -38.3], [-384.0, -31.5], [-375.8, -33.5], [-374.4, -33.9], [-375.9, -39.4], [-378.2, -38.8], [-378.5, -40.2]],
    eave: 3.6, wall: W, plinth: { y: 0.5, c: '#d8d4cc', stone: true }, cornice: '#ecebe6',
    openings: [
      { kind: 'win', s: 0.6, w: 0.6, y0: 1.2, h: 0.9, col: '#3a3c3e', fill: 'iron', frame: wf },
      { kind: 'win', s: 2.0, w: 1.1, y0: 1.0, h: 1.2, col: '#f2f2ee', fill: 'louvres', frame: wf },
      { kind: 'door', s: 3.6, w: 0.85, y0: 0.05, h: 2.3, col: '#f3f3ef', fill: 'glass', cols: 1, rows: 3, frame: wf, arch: 0.2 },
      { kind: 'win', s: 5.6, w: 1.3, y0: 1.0, h: 1.2, col: '#f2f2ee', fill: 'louvres', frame: wf },
    ],
  });
  // ---- w376064944 (east front, s from the south) ----
  const h944 = house(cb, {
    a: [-368.1, -70.0], b: [-369.1, -73.6], ring: [[-368.1, -70.0], [-369.1, -73.6], [-381.9, -70.1], [-380.9, -66.5], [-377.1, -67.6]],
    eave: 8.6, wall: W, base: { y: 3.0, m: mats.plaster('#c8cce8') }, plinth: { y: 0.6, c: '#d8d8d4', stone: true },
    bands: [{ y0: 2.8, y1: 3.0, c: '#e8c040', p: 0.03 }],
    openings: [{ kind: 'win', s: 1.9, w: 2.6, y0: 0.6, h: 2.0, col: '#d8dcde', cols: 2, rows: 1, frame: dk }],
  });
  cb.box(paintMat('#f4f4f0', 0.8, 0), h944.F, 0, h944.L, 0, 1.0, h944.g + 3.0, h944.g + 3.3);
  // ---- w376977581 / w376977582 (east fronts, s from the south) ----
  const h581 = house(cb, {
    a: [-374.0, 44.7], b: [-376.0, 37.1], ring: [[-374.0, 44.7], [-376.0, 37.1], [-382.4, 38.7], [-380.4, 46.3]],
    eave: 3.6, parapet: 4.2, wall: mats.plaster('#f2e8cc'), plinth: { y: 0.5, c: '#e2dccf', stone: true }, cornice: '#a8aaa6',
    openings: [
      { kind: 'win', s: 2.6, w: 1.0, y0: 1.0, h: 1.3, col: '#5a3a22', fill: 'louvres', frame: sf },
      { kind: 'door', s: 5.8, w: 0.9, y0: 0.05, h: 2.4, col: '#3a2418', fill: 'glass', cols: 2, rows: 3, frame: sf },
    ],
  });
  cb.box(mats.plaster('#f2f2ee'), h581.F, 0.4, 2.0, -2.0, -1.0, h581.g + 4.2, h581.g + 6.2);
  house(cb, {
    a: [-372.9, 49.1], b: [-374.0, 44.7], ring: [[-372.9, 49.1], [-374.0, 44.7], [-380.4, 46.3], [-379.4, 50.6]],
    eave: 7.4, wall: W, plinth: { y: 0.6, c: '#e2dccf', stone: true },
    openings: [
      { kind: 'win', s: 1.4, w: 1.1, y0: 0.9, h: 1.3, col: '#efefea', fill: 'iron', frame: sf },
      { kind: 'door', s: 3.6, w: 0.75, y0: 0.05, h: 2.3, col: '#5a3a22', fill: 'panels', frame: wf },
      { kind: 'french', s: 1.4, w: 1.1, y0: 3.8, h: 2.0, col: '#efefea', frame: wf, shutter: 0.55 },
    ],
    balconies: [{ s0: 0.5, s1: 2.3, y: 3.6, d: 0.6, rail: '#1d1e20', edge: '#ecebe6' }],
  });
  // ---- João de Deus 56 / 54 (west fronts, s from the north) ----
  house(cb, {
    a: [-127.5, 357.4], b: [-126.3, 362.3], ring: [[-127.5, 357.4], [-126.3, 362.3], [-115.1, 359.4], [-116.3, 354.7]],
    eave: 4.4, parapet: 4.8, wall: W, plinth: { y: 0.6, c: '#8a8e92', stone: true }, cornice: '#ecebe6',
    bands: [{ y0: 0, y1: 4.8, c: '#a8aaa6', s0: 0, s1: 0.2 }, { y0: 0, y1: 4.8, c: '#a8aaa6', s0: 4.8, s1: 5.0 }],
    openings: [
      { kind: 'win', s: 1.2, w: 1.1, y0: 1.0, h: 1.4, col: '#efefea', cols: 2, rows: 3, frame: { c: '#a8aaa6', w: 0.16 } },
      { kind: 'door2', s: 3.4, w: 1.2, y0: 0.05, h: 2.6, col: '#f3f3ef', fill: 'iron', frame: { c: '#a8aaa6', w: 0.16 }, arch: 0.3 },
    ],
  });
  house(cb, {
    a: [-126.3, 362.3], b: [-125.2, 366.5], ring: [[-126.3, 362.3], [-125.2, 366.5], [-114.7, 364.0], [-113.0, 363.6], [-114.2, 359.2], [-115.1, 359.4]],
    eave: 4.4, wall: W, base: { y: 1.0, m: mats.plaster('#f0c040') }, plinth: { y: 0.05, c: '#c89a30' },
    openings: [
      { kind: 'door', s: 1.0, w: 0.85, y0: 0.05, h: 2.3, col: '#4a2e20', fill: 'glass', cols: 1, rows: 2, frame: wf },
      { kind: 'door', s: 2.4, w: 0.85, y0: 0.05, h: 2.3, col: '#f3f3ef', fill: 'iron', frame: wf },
      { kind: 'win', s: 3.7, w: 1.0, y0: 1.1, h: 1.2, col: '#efefea', frame: wf, shutter: 0.85 },
    ],
  });
  // ---- w377303017 (south front, s from the west) ----
  house(cb, {
    a: [-164.9, 351.2], b: [-157.9, 349.4], ring: [[-164.9, 351.2], [-157.9, 349.4], [-161.3, 336.8], [-168.3, 338.6], [-166.8, 344.0]],
    eave: 12.4, wall: W, base: { y: 3.0, m: mats.tiles('#e8dcc4', 0.6) }, plinth: { y: 0.05, c: '#c8bca4' },
    bands: [{ y0: 3.0, y1: 3.3, c: '#e8c060', p: 0.04 }],
    openings: [
      { kind: 'win', s: 1.8, w: 1.4, y0: 1.0, h: 1.2, col: '#efefea', frame: wf, shutter: 0.85 },
      { kind: 'door', s: 4.6, w: 1.2, y0: 0.05, h: 2.6, col: '#c9d0d4', fill: 'glass', cols: 2, rows: 3, frame: { c: '#e8dcc4', w: 0.3 } },
      ...[1.8, 5.0].flatMap((s) => [3.9, 6.8, 9.7].map((y0): Opening => ({ kind: 'french', s, w: 1.3, y0, h: 2.0, col: '#efefea', frame: wf, shutter: 0.5 }))),
    ],
    balconies: [3.6, 6.5, 9.4].map((y) => ({ s0: 0.2, s1: 3.6, y, d: 0.9, rail: '#f2f2ee', edge: '#ecebe6' })),
  });
  // ---- w376998976 (east front, s from the south) ----
  const pk = mats.plaster('#f0b8b0');
  house(cb, {
    a: [-346.9, -141.0], b: [-348.3, -146.5], ring: [[-346.9, -141.0], [-348.3, -146.5], [-359.9, -143.7], [-358.5, -138.2], [-356.5, -138.7]],
    eave: 12.4, wall: pk, base: { y: 3.0, m: W }, plinth: { y: 0.3, c: '#d6d3cb' },
    openings: [
      { kind: 'door', s: 0.8, w: 0.9, y0: 0.05, h: 2.5, col: '#2a2c2e', fill: 'glass', cols: 1, rows: 1, frame: dk },
      { kind: 'win', s: 3.4, w: 3.4, y0: 0.4, h: 2.1, col: '#d8dcde', cols: 3, rows: 1, frame: { c: '#4a2e20', w: 0.07 } },
      ...[1.4, 4.0].flatMap((s) => [3.8, 6.7, 9.6].map((y0): Opening => ({ kind: 'french', s, w: 1.2, y0, h: 2.0, col: '#5a3a22', fill: 'louvres', frame: wf }))),
    ],
    balconies: [3.6, 6.5, 9.4].flatMap((y) => [1.4, 4.0].map((s) => ({ s0: s - 1.0, s1: s + 1.0, y, d: 0.6, rail: '#1d1e20', edge: '#f0b8b0' }))),
  });
  // ---- Exército 34 (east front, s from the south) ----
  const h34 = house(cb, {
    a: [-310.1, -207.1], b: [-314.3, -223.4], ring: [[-310.1, -207.1], [-314.3, -223.4], [-321.3, -221.6], [-318.0, -208.9], [-321.5, -208.0], [-320.5, -204.3]],
    eave: 6.4, wall: W, plinth: { y: 0.6, c: '#7d858a', stone: true },
    bands: [{ y0: 0.6, y1: 3.2, c: '#5a5e62', s0: 7.4, s1: 9.8 }],
    openings: [
      ...[2.0, 5.6, 12.0, 15.0].map((s): Opening => ({ kind: 'win', s, w: 1.4, y0: 1.0, h: 1.3, col: '#efefea', frame: wf, shutter: 0.85 })),
      { kind: 'win', s: 8.6, w: 1.3, y0: 1.0, h: 1.4, col: '#efefea', cols: 2, rows: 1, frame: wf },
      ...[2.0, 5.6, 8.6, 12.0, 15.0].map((s): Opening => ({ kind: 'win', s, w: 1.2, y0: 4.2, h: 1.2, col: '#efefea', frame: wf, shutter: 0.6 })),
    ],
  });
  cb.box(paintMat('#4a4e52', 0.7, 0), h34.F, 0, h34.L, 0, 0.9, h34.g + 3.2, h34.g + 3.45);
}

const mod: RefModule = {
  name: 'angola-cafe-arriaga-45',
  ids: [376222495, 376071560, 376067304, 376067306, 376064944, 376977581, 376977582, 377307050, 377271860, 377303017, 376998976, 376254782],
  build,
};
export default mod;
