// Rua do Lusitano, the east row and the south end of the west row, from Diogo's Street View shots (data/refs/sv,
// 2026-05; reference only). West-facing fronts s from the north, east-facing from the south.
//  - 705781921 (its north side on the cross street): faced in white square tiles over a stone-slip plinth: a small
//    window and a wide one in orange frames with roller shutters, a dark grilled door ("103").
//  - 705781922 / 705781923: white over a grey marble plinth, grey panels over the roller-shuttered windows.
//  - 705781924: green over a grey marble plinth: a white grilled door, a roller-shuttered window.
//  - 375921896: the Sociedade Columbófila Hortense on the corner: cream over a mint dado, its name on brown awnings along
//    both fronts, glazed doors and windows, the terrace under them.
//  - 375921906: white, two storeys, a marble plinth: two roller windows and a grilled door; iron balconies upstairs.
//  - 705781835: white with cream panels, a marble plinth: a recessed door, two roller windows; a balcony upstairs.
//  - 705781836: terracotta over a dado of white marble slabs: a white door, roller windows, grilled doors; balconies.
//  - 705781843: white, three storeys, round balconies with red rails; the bakery below under its cream awning, door "55".
//  - 705781844: white single storey under a tile eave: an arcade of three round arches over the porch behind a black
//    railing on a marble plinth, louvred attic windows, diamond ornaments.
import type { CB } from './kit';
import type { RefModule } from './index';
import { house, mats, type Opening } from './facade';
import { tileEave, sign, panel , tilesAt } from './en125Kit';
import { paintMat } from './kit';

const W = '#f5f4f0';

function build(cb: CB) {
  const wf = { c: '#eeeeea', w: 0.07 };
  const rw = (s: number, y0 = 1.0, w = 1.1, frame: Opening['frame'] = wf): Opening => ({ kind: 'win', s, w, y0, h: 1.2, col: '#efefeb', frame, shutter: 0.8 });
  const gd = (s: number, col = '#b9bcbe'): Opening => ({ kind: 'door', s, w: 0.9, y0: 0.05, h: 2.3, col, fill: 'bars', frame: wf });
  const marble = { y: 0.6, c: '#8a8f94', stone: true };
  // 921
  const of = { c: '#d9892e', w: 0.14, p: 0.03 };
  house(cb, {
    a: [-1072.3, -4.9], b: [-1084.4, -0.4], ring: [[-1066.4, 8.7], [-1084, 10.2], [-1084.4, -0.4], [-1072.3, -4.9]],
    eave: 3.4, parapet: 3.9, wall: tilesAt('#ecebe6', 0.3), plinth: { y: 0.55, c: '#8f8a80', stone: true },
    openings: [rw(2.4, 1.1, 0.9, of), { kind: 'door', s: 4.6, w: 0.9, y0: 0.05, h: 2.3, col: '#3a2c24', fill: 'bars', frame: of }, rw(8.4, 0.9, 1.9, of)],
  });
  // 922 / 923 / 924
  const grey = paintMat('#7c8287', 0.7, 0);
  for (const [a, b, ring] of [
    [[-1084, 10.2], [-1083.7, 17.1], [[-1066.4, 8.7], [-1063.3, 15.1], [-1083.7, 17.1], [-1084, 10.2]]],
    [[-1083.7, 17.1], [-1083.2, 25.2], [[-1063.3, 15.1], [-1060.4, 23.9], [-1083.2, 25.2], [-1083.7, 17.1]]],
  ] as [[number, number], [number, number], [number, number][]][]) {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const h = house(cb, { a, b, ring, eave: 6.2, wall: mats.plaster(W), plinth: marble, openings: [rw(L * 0.3, 1.0, 1.2), rw(L * 0.75, 1.0, 1.2), rw(L * 0.3, 3.8, 1.1), rw(L * 0.75, 3.8, 1.1)] });
    for (const s of [L * 0.3, L * 0.75]) cb.box(grey, h.F, s - 0.65, s + 0.65, 0, 0.015, h.g + 2.25, h.g + 2.75);
  }
  house(cb, {
    a: [-1083.2, 25.2], b: [-1082.6, 33.2], ring: [[-1060.4, 23.9], [-1059.6, 32], [-1076.3, 32.8], [-1082.6, 33.2], [-1083.2, 25.2]],
    eave: 6.2, wall: mats.plaster('#7fa676'), plinth: marble, openings: [gd(1.4, '#efefeb'), rw(4.6, 1.0, 1.6), rw(2.0, 3.8, 1.1), rw(5.4, 3.8, 1.1)],
  });
  // 896: the Sociedade Columbófila on the corner
  const cream = mats.plaster('#efe2c4'), mint = { y: 1.0, c: '#9fd0c8' };
  const ring896: [number, number][] = [[-1068.6, -15], [-1082.6, -8.8], [-1085.3, -15.5], [-1071.4, -21.5]];
  const n = house(cb, {
    a: [-1082.6, -8.8], b: [-1068.6, -15], ring: ring896, eave: 6.7, wall: cream, plinth: mint, cornice: '#f4ecd8',
    openings: [
      { kind: 'french', s: 3.6, w: 2.6, y0: 0.6, h: 1.7, col: '#5a3a28', fill: 'glass', cols: 2, rows: 1, frame: wf },
      { kind: 'door', s: 7.4, w: 1.0, y0: 0.05, h: 2.3, col: '#5a3a28', fill: 'glass', cols: 1, rows: 2, frame: wf },
      { kind: 'french', s: 11.2, w: 3.0, y0: 0.6, h: 1.7, col: '#5a3a28', fill: 'glass', cols: 3, rows: 1, frame: wf },
      { kind: 'win', s: 6.0, w: 1.1, y0: 3.8, h: 1.2, col: '#4a3a30', fill: 'louvres', frame: wf }, { kind: 'win', s: 11.0, w: 1.1, y0: 3.8, h: 1.2, col: '#4a3a30', fill: 'louvres', frame: wf },
    ],
  });
  const w = house(cb, {
    a: [-1085.3, -15.5], b: [-1082.6, -8.8], ring: ring896, eave: 6.7, wall: cream, plinth: mint, mass: false, roof: false,
    openings: [{ kind: 'door2', s: 3.6, w: 1.8, y0: 0.05, h: 2.4, col: '#5a3a28', fill: 'glass', cols: 2, rows: 2, frame: wf }, { kind: 'win', s: 3.6, w: 1.1, y0: 3.8, h: 1.2, col: '#4a3a30', fill: 'louvres', frame: wf }],
  });
  const awn = paintMat('#4a3a30', 0.8, 0);
  for (const [h, L] of [[n, 15.3], [w, 7.2]] as const) {
    cb.box(awn, h.F, 0.3, L - 0.3, 0, 1.4, h.g + 2.7, h.g + 2.78);
    cb.box(awn, h.F, 0.3, L - 0.3, 1.36, 1.42, h.g + 2.35, h.g + 2.78);
  }
  sign(cb, n.F, n.g, 7.6, 2.38, 9.0, 0.36, panel('#4a3a30', [{ t: 'SOCIEDADE  COLUMBÓFILA  HORTENSE', c: '#ffffff', s: 0.75 }], 2048, 128), 1.43);
  // 906
  house(cb, {
    a: [-1088, -47.9], b: [-1086.9, -38.3], ring: [[-1080.4, -38.8], [-1086.9, -38.3], [-1088, -47.9], [-1081.5, -48.6]],
    eave: 6.6, wall: mats.plaster(W), plinth: marble,
    openings: [rw(2.0), rw(4.2), gd(7.3), { kind: 'french', s: 1.8, w: 1.0, y0: 3.3, h: 2.1, col: '#efefeb', frame: wf, shutter: 0.6 }, rw(4.4, 3.9), { kind: 'french', s: 6.6, w: 1.0, y0: 3.3, h: 2.1, col: '#efefeb', frame: wf, shutter: 0.6 }],
    balconies: [{ s0: 1.1, s1: 2.6, y: 3.25, d: 0.5, rail: '#1e1f21' }, { s0: 5.6, s1: 7.8, y: 3.25, d: 0.5, rail: '#1e1f21' }],
  });
  // 835
  const h35 = house(cb, {
    a: [-1088.9, -56.6], b: [-1088, -47.9], ring: [[-1088, -47.9], [-1088.9, -56.6], [-1075.2, -58.2], [-1072, -51.4], [-1071.4, -50.1], [-1081.5, -48.6]],
    eave: 6.2, wall: mats.plaster(W), plinth: marble,
    openings: [{ kind: 'door', s: 1.5, w: 0.9, y0: 0.05, h: 2.3, col: '#efefeb', fill: 'glass', cols: 1, rows: 3, frame: wf, depth: 0.9 }, rw(4.4), rw(7.6), rw(3.0, 3.8, 1.2), rw(6.6, 3.8, 1.2)],
    balconies: [{ s0: 0.2, s1: 8.5, y: 3.1, d: 0.8, rail: '#f2f2ee', edge: '#f2f2ee' }],
  });
  for (const [s0, s1] of [[2.4, 3.0], [5.6, 6.1]]) cb.box(paintMat('#efe0b8', 0.8, 0), h35.F, s0, s1, 0, 0.015, h35.g + 0.6, h35.g + 3.0);
  // 836
  house(cb, {
    a: [-1090.5, -71.3], b: [-1088.9, -56.6], ring: [[-1088.9, -56.6], [-1090.5, -71.3], [-1087.2, -71.5], [-1070.9, -72.5], [-1064.7, -58.9], [-1063, -55.2], [-1072, -51.4], [-1075.2, -58.2]],
    eave: 6.4, wall: mats.plaster(W), base: { y: 3.0, m: mats.plaster('#c9633a') }, plinth: { y: 1.0, c: '#e8e4dc', stone: true },
    openings: [{ kind: 'door', s: 0.8, w: 0.85, y0: 0.05, h: 2.2, col: '#f4f4f1', fill: 'panels', frame: wf }, rw(3.0), gd(5.4, '#efefeb'), gd(8.4), rw(10.6), rw(13.0),
      rw(3.0, 3.8, 1.2), rw(7.0, 3.8, 1.2), rw(11.0, 3.8, 1.2)],
    balconies: [{ s0: 0.2, s1: 14.6, y: 3.1, d: 0.9, rail: '#f2f2ee', edge: '#f2f2ee' }],
  });
  // 843: the bakery block
  const red = '#c4362c';
  const h43 = house(cb, {
    a: [-1097.5, -106.9], b: [-1096.3, -134.4], ring: [[-1116.9, -108.7], [-1116, -122.5], [-1115.3, -134.3], [-1112.5, -134.2], [-1096.3, -134.4], [-1097.5, -106.9]],
    eave: 9.5, wall: mats.plaster(W), plinth: { y: 0.4, c: '#d9d7d0' }, cornice: '#efeeea',
    openings: [
      ...[3, 9, 15, 21].map((s): Opening => ({ kind: 'win', s, w: 1.2, y0: 1.0, h: 1.2, col: '#efefeb', frame: wf, shutter: 0.6 })),
      { kind: 'french', s: 12.2, w: 2.6, y0: 0.3, h: 2.2, col: '#d9d9d5', fill: 'glass', cols: 2, rows: 1, frame: wf },
      { kind: 'door', s: 17.6, w: 1.0, y0: 0.05, h: 2.3, col: '#3a3a38', fill: 'glass', cols: 1, rows: 3, frame: { c: red, w: 0.1 } },
      ...[3.3, 6.2].flatMap((y) => [4, 12, 20].map((s): Opening => ({ kind: 'french', s, w: 1.1, y0: y + 0.05, h: 2.1, col: '#efefeb', frame: wf, shutter: 0.6 }))),
    ],
    balconies: [3.3, 6.2].flatMap((y) => [4, 12, 20].map((s) => ({ s0: s - 1.3, s1: s + 1.3, y, d: 0.9, rail: red, edge: '#f2f2ee' }))),
  });
  cb.box(paintMat('#efe6d0', 0.8, 0), h43.F, 10.6, 13.8, 0, 1.2, h43.g + 2.5, h43.g + 2.6);   // the bakery's awning
  cb.box(paintMat('#efe6d0', 0.8, 0), h43.F, 10.6, 13.8, 1.15, 1.2, h43.g + 2.1, h43.g + 2.6);
  // 844: the arcaded house
  const h44 = house(cb, {
    a: [-1097.5, -134.5], b: [-1097.4, -146.8], ring: [[-1112.4, -135.3], [-1111.7, -147.1], [-1108.5, -147], [-1097.4, -146.8], [-1097.5, -134.5]],
    eave: 4.6, wall: mats.plaster(W), plinth: { y: 0.6, c: '#4a4f54', stone: true },
    openings: [
      ...[2.2, 6.1, 10.0].map((s): Opening => ({ kind: 'door2', s, w: 3.0, y0: 0.6, h: 2.3, col: '#e4e2dc', fill: 'plain', frame: 'none', arch: 0.8, depth: 1.6 })),
      { kind: 'win', s: 4.2, w: 1.0, y0: 4.0, h: 0.5, col: '#efefeb', fill: 'louvres', frame: wf }, { kind: 'win', s: 9.6, w: 1.0, y0: 4.0, h: 0.5, col: '#efefeb', fill: 'louvres', frame: wf },
    ],
  });
  const rail = paintMat('#1e1f21', 0.5, 0.4);
  for (const s of [2.2, 6.1, 10.0]) { cb.box(rail, h44.F, s - 1.5, s + 1.5, -0.05, 0, h44.g + 0.6, h44.g + 0.65); cb.box(rail, h44.F, s - 1.5, s + 1.5, -0.05, 0, h44.g + 1.45, h44.g + 1.5);
    for (let q = s - 1.45; q < s + 1.5; q += 0.12) cb.box(rail, h44.F, q, q + 0.02, -0.04, -0.02, h44.g + 0.6, h44.g + 1.45); }
  // round 49 audit (pano (-1092.2, -139.1) looking 272): the porch behind the arches, its raised floor, ceiling and back
  // wall (a grille door in the first bay, shuttered windows under green awnings in the others), the grey cornice line
  { const F = h44.F, g = h44.g, white = mats.plaster(W), D0 = -1.5;
    cb.box(white, F, 0.4, 11.9, D0 - 0.05, D0, g, g + 3.8); cb.box(paintMat('#cfccc4', 0.9, 0), F, 0.4, 11.9, D0, 0, g + 0.55, g + 0.6); cb.box(white, F, 0.4, 11.9, D0, 0, g + 3.7, g + 3.8);
    cb.box(paintMat('#d9dbdc', 0.5, 0.3), F, 1.3, 2.3, D0 + 0.01, D0 + 0.03, g + 0.6, g + 2.7);
    for (let q = 1.35; q < 2.3; q += 0.12) cb.box(rail, F, q, q + 0.02, D0 + 0.03, D0 + 0.05, g + 0.6, g + 2.7);
    for (const s of [6.1, 10.0]) { cb.box(paintMat('#d9d4c0', 0.7, 0), F, s - 0.6, s + 0.6, D0 + 0.01, D0 + 0.03, g + 1.4, g + 2.6); cb.box(paintMat('#2f5a46', 0.8, 0), F, s - 0.65, s + 0.65, D0 + 0.03, D0 + 0.4, g + 2.6, g + 3.1); }
    cb.box(paintMat('#7a8088', 0.8, 0), F, 0, 12.3, 0, 0.04, g + 3.78, g + 3.88); }
  tileEave(cb, h44.F, 12.3, h44.g + 4.6, '#c25b3c', 0.8, 0.4);
}

const mod: RefModule = {
  name: 'lusitano-l2',
  ids: [705781921, 705781922, 705781923, 705781924, 375921896, 375921906, 705781835, 705781836, 705781843, 705781844],
  build,
};
export default mod;
