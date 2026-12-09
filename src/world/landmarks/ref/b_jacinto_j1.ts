// Rua Jacinto José de Andrade, the west row z 492 .. 573 (east-facing fronts, s from the south), from Diogo's Street
// View shots (data/refs/sv, 2026-05; reference only). Openings in the order the photos show.
//  - 377158069: cream, two storeys, on a black plinth: a white grilled door, windows in dark brown panels; upstairs a
//    window with a small rail.
//  - 377158078: a dark grey cottage on a white tile plinth: two white grilled doors and two roller-shuttered windows, a
//    panel of white breeze blocks in the parapet.
//  - 377158082: a pale yellow cottage on a dark plinth: a grilled door under a breeze-block panel, a roller window.
//  - 377158083: dark green glazed tiles below (a roller window, the door in a recess), cream upstairs behind a black rail.
//  - 377158084: white, nº 23: a grilled grey door and a white louvred window on a marble plinth; a peach balcony slab
//    with a black rail and a tall glass-block window upstairs.
//  - 377158086: a white cottage under a tile eave: a dark green door and a green-shuttered window.
//  - 377158087: grey, modern, three storeys: a white door ("H.21"), a square window in a white frame.
//  - 377158089 / 377158090: white trimmed in navy blue (surrounds, cornice): dark brown glazed doors (nº 25), a window
//    with brown louvres.
import type { CB } from './kit';
import type { RefModule } from './index';
import { house, mats, type Opening } from './facade';
import { tileEave , tilesAt } from './en125Kit';

function build(cb: CB) {
  const wf = { c: '#eeeeea', w: 0.07 };
  const rw = (s: number, y0 = 1.0, w = 1.1, frame: Opening['frame'] = wf): Opening => ({ kind: 'win', s, w, y0, h: 1.2, col: '#efefeb', frame, shutter: 0.8 });
  const gd = (s: number, col = '#efefeb'): Opening => ({ kind: 'door', s, w: 0.9, y0: 0.05, h: 2.3, col, fill: 'bars', frame: wf });
  const bp = { c: '#5a3d2c', w: 0.2, p: 0.01 };
  // 069
  house(cb, {
    a: [-42.5, 573.4], b: [-45.3, 562.3], ring: [[-50.8, 575.5], [-53.7, 564.5], [-45.3, 562.3], [-42.5, 573.4]],
    eave: 6.8, wall: mats.plaster('#efe2bd'), plinth: { y: 0.5, c: '#2a2b2d', stone: true }, cornice: '#f4ecd8',
    openings: [rw(1.8, 1.0, 0.9), gd(3.6), rw(6.2, 1.0, 1.0, bp), rw(9.6, 1.0, 1.0, bp), rw(1.8, 3.9, 0.9), rw(6.2, 3.9, 1.0, bp), rw(9.6, 3.9, 1.0, bp)],
    balconies: [{ s0: 5.4, s1: 7.0, y: 3.6, d: 0.25, rail: '#d9d7d0' }],
  });
  // 078: the grey cottage
  const h78 = house(cb, {
    a: [-51.1, 540.7], b: [-53.5, 532.2], ring: [[-63.5, 544], [-65, 538.3], [-60.4, 537], [-61.2, 534.4], [-60.4, 534.1], [-53.5, 532.2], [-51.1, 540.7]],
    eave: 3.6, parapet: 4.2, wall: mats.plaster('#5f656b'), plinth: { y: 0.5, c: '#e6e3dc', stone: true },
    openings: [gd(1.2), rw(3.6), gd(6.0), rw(7.8, 1.0, 1.0)],
  });
  cb.box(tilesAt('#f4f3ef', 0.15), h78.F, 6.6, 7.6, 0, 0.03, h78.g + 3.65, h78.g + 4.05);
  // 082 / 083 / 084
  const h82 = house(cb, {
    a: [-54.5, 528.8], b: [-55.8, 523.9], ring: [[-60.4, 534.1], [-61.7, 529], [-64.2, 529.7], [-65.2, 526.3], [-55.8, 523.9], [-54.5, 528.8], [-57.1, 529.5], [-56.5, 531.9], [-53.8, 531.2]],
    eave: 3.6, parapet: 4.0, wall: mats.plaster('#eee7bf'), plinth: { y: 0.5, c: '#3a3f44', stone: true },
    openings: [gd(1.1), rw(3.4, 1.0, 1.0)],
  });
  cb.box(tilesAt('#f4f3ef', 0.15), h82.F, 0.6, 1.6, 0, 0.03, h82.g + 2.5, h82.g + 3.0);
  house(cb, {
    a: [-55.8, 523.9], b: [-57.4, 518.1], ring: [[-65.2, 526.3], [-66.7, 520.5], [-57.4, 518.1], [-55.8, 523.9]],
    eave: 6.0, wall: mats.plaster('#efdfb6'), base: { y: 3.0, m: tilesAt('#2c4a36', 0.15) }, plinth: { y: 0.4, c: '#3a3f44', stone: true },
    openings: [{ kind: 'door', s: 0.8, w: 0.9, y0: 0.05, h: 2.3, col: '#c9a66a', fill: 'glass', cols: 1, rows: 3, frame: 'none', depth: 1.0 }, rw(3.4, 1.0, 1.0), rw(3.6, 3.8, 1.3)],
    balconies: [{ s0: 2.2, s1: 6.0, y: 3.15, d: 0.9, rail: '#1e1f21', edge: '#efdfb6' }],
  });
  const h84 = house(cb, {
    a: [-57.4, 518.1], b: [-59.1, 511.9], ring: [[-66.7, 520.5], [-67.9, 520.8], [-68.7, 518], [-69.6, 514.6], [-68.3, 514.3], [-59.1, 511.9], [-57.4, 518.1]],
    eave: 6.1, wall: mats.plaster('#f6f6f3'), plinth: { y: 0.6, c: '#c9c6c0', stone: true },
    openings: [{ kind: 'door', s: 1.6, w: 0.95, y0: 0.05, h: 2.3, col: '#9a9ea2', fill: 'bars', frame: wf }, { kind: 'win', s: 4.4, w: 1.1, y0: 1.0, h: 1.2, col: '#f4f4f1', fill: 'louvres', frame: wf },
      { kind: 'win', s: 1.4, w: 0.6, y0: 3.3, h: 2.2, col: '#d8e2e6', fill: 'glass', cols: 2, rows: 6, frame: wf }],
    balconies: [{ s0: 2.6, s1: 6.4, y: 3.15, d: 0.8, rail: '#1e1f21', edge: '#e9c6a6', solid: 0.6, front: '#e9c6a6' }],
  });
  void h84;
  // 086 / 087
  const h86 = house(cb, {
    a: [-59.1, 511.9], b: [-60.4, 506.9], ring: [[-68.3, 514.3], [-68.9, 512.1], [-71.4, 512.8], [-72.1, 510.1], [-60.4, 506.9], [-59.1, 511.9]],
    eave: 3.8, wall: mats.plaster('#f6f6f3'), plinth: { y: 0.35, c: '#dedcd5' },
    openings: [{ kind: 'door', s: 1.1, w: 0.8, y0: 0.05, h: 2.2, col: '#2f6a46', fill: 'panels', frame: wf }, { kind: 'win', s: 3.4, w: 0.9, y0: 1.0, h: 1.2, col: '#2f6a46', fill: 'louvres', frame: wf }],
  });
  tileEave(cb, h86.F, 5.2, h86.g + 3.8, '#c25b3c', 0.8, 0.35);
  house(cb, {
    a: [-60.4, 506.9], b: [-61.7, 502.3], ring: [[-72.1, 510.1], [-72.6, 507.7], [-73.4, 508], [-74, 505.5], [-71.7, 504.9], [-61.7, 502.3], [-60.4, 506.9]],
    eave: 12.2, wall: mats.plaster('#a4a8ab'), plinth: { y: 0.2, c: '#8c9093' },
    openings: [{ kind: 'door', s: 1.3, w: 1.0, y0: 0.05, h: 2.4, col: '#f4f4f1', fill: 'panels', frame: { c: '#f4f4f1', w: 0.18, p: 0.05 } },
      { kind: 'win', s: 3.6, w: 1.0, y0: 1.0, h: 1.2, col: '#2c3136', fill: 'glass', frame: { c: '#f4f4f1', w: 0.15, p: 0.05 } },
      ...[3.6, 6.5, 9.4].flatMap((y): Opening[] => [{ kind: 'win', s: 1.3, w: 1.0, y0: y, h: 1.2, col: '#2c3136', fill: 'glass', frame: { c: '#f4f4f1', w: 0.15, p: 0.05 } }, { kind: 'win', s: 3.6, w: 1.0, y0: y, h: 1.2, col: '#2c3136', fill: 'glass', frame: { c: '#f4f4f1', w: 0.15, p: 0.05 } }])],
  });
  // 089 / 090: navy trim
  const nv = { c: '#1f3a9a', w: 0.15, p: 0.03 }, br = '#4a2e20';
  for (const [a, b, ring, op] of [
    [[-61.7, 502.3], [-63, 497.1], [[-70.8, 504.6], [-72.1, 499.4], [-63, 497.1], [-61.7, 502.3]], [{ kind: 'door', s: 1.0, w: 0.85, y0: 0.05, h: 2.3, col: br, fill: 'glass', cols: 1, rows: 3, frame: nv }, { kind: 'win', s: 2.8, w: 0.8, y0: 1.0, h: 1.2, col: '#c9a07a', fill: 'glass', cols: 2, rows: 2, frame: nv }, { kind: 'door', s: 4.6, w: 0.8, y0: 0.05, h: 2.3, col: br, fill: 'panels', frame: nv }]],
    [[-63, 497.1], [-64.3, 492.4], [[-73, 499.7], [-74.2, 495.1], [-72, 494.5], [-64.3, 492.4], [-63, 497.1]], [{ kind: 'win', s: 0.9, w: 0.8, y0: 1.0, h: 1.2, col: br, fill: 'glass', cols: 2, rows: 2, frame: nv }, { kind: 'door', s: 2.5, w: 0.9, y0: 0.05, h: 2.35, col: br, fill: 'glass', cols: 1, rows: 3, frame: nv }, { kind: 'win', s: 4.1, w: 1.0, y0: 1.0, h: 1.0, col: br, fill: 'louvres', frame: nv }]],
  ] as [[number, number], [number, number], [number, number][], Opening[]][]) {
    house(cb, { a, b, ring, eave: 4.0, parapet: 4.5, wall: mats.plaster('#f6f6f3'), plinth: { y: 0.4, c: '#dedcd5' }, bands: [{ y0: 3.8, y1: 4.0, c: '#1f3a9a', p: 0.03 }], openings: op });
  }
}

const mod: RefModule = {
  name: 'jacinto-j1',
  ids: [377158069, 377158078, 377158082, 377158083, 377158084, 377158086, 377158087, 377158089, 377158090],
  build,
};
export default mod;
