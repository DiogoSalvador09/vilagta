// Rua do Lusitano, the west row between z -86 and 25 (east-facing fronts, s from the south), from Diogo's Street View
// shots (data/refs/sv, 2026-05; reference only). Openings in the order the photos show.
//  - 705781891: a ground floor faced in olive-brown checkerboard tiles (a brown door, a white roller-shuttered window),
//    white upstairs behind a balcony slab along the front with a white rail.
//  - 705781892: white on a sandstone-block plinth and a terracotta dado: an arched door with a green half gate, a window
//    with green shutters in a yellow panel; a white balustrade balcony and an iron balcony upstairs, green shutters.
//  - 705781893: the same style: a green-shuttered window, an arched door with a green half gate; a balustrade balcony.
//  - 705781894: a white single-storey house under a tile eave: a shop window under a blue awning, a roller-shuttered
//    window, a grilled door ("45") on a terracotta dado.
//  - 705781895: cream, two storeys, stone surrounds: a grey grilled door ("39"), two roller-shuttered windows; iron
//    balconies upstairs; a blue-grey stone plinth.
//  - 705781896 / 705781897: brown checkerboard tiles below on a grey plinth (a window, grilled doors, roller windows),
//    white with patterned tiles upstairs behind a long balcony.
//  - 705781898: a green-and-cream azulejo house (a green-shuttered window, a balcony) and the cream three-storey block
//    beside it (its entrance, roller-shuttered windows, white-railed balconies).
//  - 705781899 (its south side on the cross street): azulejos, a green door and green shutters, a balcony; its west end
//    faced in orange tiles with a grilled door.
//  - 705784392: peach and orange two storeys: brown checkerboard tiles below over a black-and-white check plinth, a
//    grey door and roller windows; a balcony upstairs with mustard panels.
//  - 705784401 / 705784402: white two storeys: a green door and a white garage door; balcony slabs with rails upstairs.
import type { CB, P } from './kit';
import type { RefModule } from './index';
import { house, mats, type Opening } from './facade';
import { checker, tileEave , tilesAt } from './en125Kit';
import { paintMat } from './kit';

const W = '#f5f4f0', GR = '#2f6a46';

function build(cb: CB) {
  const wf = { c: '#eeeeea', w: 0.07 }, st = { c: '#ddd5c4', w: 0.14, stone: true };
  const rw = (s: number, y0 = 1.0, w = 1.1): Opening => ({ kind: 'win', s, w, y0, h: 1.2, col: '#efefeb', frame: wf, shutter: 0.75 });
  const gw = (s: number, y0 = 1.0, w = 1.0): Opening => ({ kind: 'win', s, w, y0, h: 1.2, col: GR, fill: 'louvres', frame: wf });
  const gd = (s: number): Opening => ({ kind: 'door', s, w: 0.9, y0: 0.05, h: 2.3, col: '#b9bcbe', fill: 'bars', frame: wf });
  const olive = checker('#6e5c37', '#8c7a4e'), brown = checker('#6b3e26', '#8a5838');
  const ring = (...p: P[]) => p;
  // 891
  house(cb, {
    a: [-1097.9, -77.8], b: [-1098.4, -85.3], ring: ring([-1098.4, -85.3], [-1097.9, -77.8], [-1111.7, -76.6], [-1112.1, -83.8]),
    eave: 6.2, wall: mats.plaster(W), base: { y: 6.2, m: olive, uv: 0.6 }, plinth: { y: 0.4, c: '#55585b', stone: true },
    openings: [rw(1.6), { kind: 'door', s: 3.4, w: 0.9, y0: 0.05, h: 2.25, col: '#6a4a33', fill: 'panels', frame: wf }, rw(5.8), rw(2.0, 3.8, 1.2), rw(5.6, 3.8, 1.2)],
    balconies: [{ s0: 0, s1: 7.5, y: 3.1, d: 1.0, rail: '#f2f2ee', edge: '#f2f2ee' }],
  });
  // 892 / 893
  const yp = '#e2d27a';
  const h92 = house(cb, {
    a: [-1097.4, -69.8], b: [-1097.9, -77.8], ring: ring([-1097.9, -77.8], [-1097.4, -69.8], [-1110.4, -69.3], [-1110.5, -76.7]),
    eave: 6.0, wall: mats.plaster(W), base: { y: 0.9, m: tilesAt('#b85c35', 0.2) }, plinth: { y: 0.55, c: '#cdb99a', stone: true },
    openings: [
      { kind: 'door', s: 2.2, w: 1.0, y0: 0.05, h: 2.45, col: GR, fill: 'bars', frame: st, arch: 0.4 },
      gw(5.0), { kind: 'french', s: 2.2, w: 1.0, y0: 3.15, h: 2.1, col: GR, fill: 'louvres', frame: wf }, { kind: 'french', s: 5.6, w: 1.0, y0: 3.15, h: 2.1, col: GR, fill: 'louvres', frame: wf },
    ],
    balconies: [{ s0: 0.8, s1: 3.6, y: 3.1, d: 0.7, rail: '#f2f2ee', edge: '#f2f2ee' }, { s0: 4.4, s1: 8.0, y: 3.1, d: 0.8, rail: '#1e1f21', edge: '#f2f2ee' }],
  });
  for (const [s0, s1, y0, y1] of [[4.2, 4.45, 0.9, 2.4], [5.55, 5.8, 0.9, 2.4], [4.2, 5.8, 2.2, 2.4]]) cb.box(paintMat(yp, 0.7, 0), h92.F, s0, s1, 0, 0.015, h92.g + y0, h92.g + y1);
  house(cb, {
    a: [-1097.8, -63.4], b: [-1098.3, -69.8], ring: ring([-1098.3, -69.8], [-1097.8, -63.4], [-1110.9, -63], [-1111.6, -69.2]),
    eave: 6.1, wall: mats.plaster(W), base: { y: 0.9, m: tilesAt('#b85c35', 0.2) }, plinth: { y: 0.55, c: '#cdb99a', stone: true },
    openings: [gw(1.3), { kind: 'door', s: 4.5, w: 1.0, y0: 0.05, h: 2.45, col: GR, fill: 'bars', frame: st, arch: 0.4 },
      { kind: 'french', s: 1.6, w: 1.0, y0: 3.15, h: 2.1, col: GR, fill: 'louvres', frame: wf }, { kind: 'french', s: 4.6, w: 1.0, y0: 3.15, h: 2.1, col: GR, fill: 'louvres', frame: wf }],
    balconies: [{ s0: 0.6, s1: 5.8, y: 3.1, d: 0.7, rail: '#f2f2ee', edge: '#f2f2ee' }],
  });
  // 894: the single-storey house with the shop window
  const h94 = house(cb, {
    a: [-1097.3, -53.5], b: [-1097.8, -63.4], ring: ring([-1097.8, -63.4], [-1097.3, -53.5], [-1110.2, -51.2], [-1110.9, -63]),
    eave: 3.9, wall: mats.plaster(W), base: { y: 0.9, m: tilesAt('#c06a3e', 0.2) },
    openings: [
      { kind: 'french', s: 1.8, w: 2.2, y0: 0.4, h: 2.0, col: '#3d6a8a', fill: 'glass', cols: 3, rows: 2, frame: { c: '#3d6a8a', w: 0.08 } },
      rw(4.8), gd(7.6),
    ],
  });
  cb.box(paintMat('#3f73b0', 0.6, 0), h94.F, 0.6, 3.0, 0, 0.9, h94.g + 2.55, h94.g + 2.65);   // the blue awning
  tileEave(cb, h94.F, 9.9, h94.g + 3.9, '#c25b3c', 0.8, 0.4);
  // 895
  house(cb, {
    a: [-1095.7, -45.3], b: [-1096.4, -53.6], ring: ring([-1096.4, -53.6], [-1095.7, -45.3], [-1109, -44.1], [-1109.3, -51.4]),
    eave: 7.5, wall: mats.plaster('#f0dfb8'), plinth: { y: 0.6, c: '#7f8a92', stone: true }, cornice: '#f4ecd8', bands: [{ y0: 3.0, y1: 3.2, c: '#f4ecd8', p: 0.04 }],
    openings: [gd(1.4), { ...rw(3.8, 1.0, 1.2), frame: st }, { ...rw(6.6, 1.0, 1.2), frame: st },
      { kind: 'french', s: 3.9, w: 1.1, y0: 3.4, h: 2.1, col: '#efefeb', frame: st, shutter: 0.6 }, { kind: 'french', s: 6.8, w: 1.1, y0: 3.4, h: 2.1, col: '#efefeb', frame: st, shutter: 0.6 }],
    balconies: [{ s0: 3.1, s1: 4.7, y: 3.35, d: 0.5, rail: '#1e1f21' }, { s0: 6.0, s1: 7.6, y: 3.35, d: 0.5, rail: '#1e1f21' }],
  });
  // 896 / 897
  house(cb, {
    a: [-1095.4, -39.9], b: [-1095.7, -45.3], ring: ring([-1095.7, -45.3], [-1095.4, -39.9], [-1109.5, -39.2], [-1109.9, -44]),
    eave: 6.3, wall: mats.plaster(W), base: { y: 3.0, m: brown, uv: 0.6 }, plinth: { y: 0.55, c: '#7f8a92', stone: true },
    openings: [{ kind: 'win', s: 1.4, w: 1.0, y0: 1.0, h: 1.1, col: '#e8e6c0', fill: 'glass', cols: 2, rows: 1, frame: wf }, gd(4.0), rw(2.6, 3.7, 1.3)],
    balconies: [{ s0: 0, s1: 5.4, y: 3.1, d: 0.9, rail: '#f2f2ee', edge: '#f2f2ee', solid: 0.9, front: '#cfd8c4' }],
  });
  house(cb, {
    a: [-1094.7, -32.6], b: [-1095.4, -39.9], ring: ring([-1095.4, -39.9], [-1094.7, -32.6], [-1108.6, -31.8], [-1109.5, -39.2]),
    eave: 5.8, wall: mats.plaster(W), base: { y: 3.0, m: brown, uv: 0.6 }, plinth: { y: 0.55, c: '#7f8a92', stone: true },
    openings: [rw(1.0, 1.0, 0.9), { kind: 'win', s: 3.2, w: 1.0, y0: 1.0, h: 1.1, col: '#e8e6c0', fill: 'glass', cols: 2, rows: 1, frame: wf }, gd(5.7), rw(2.0, 3.7, 1.2), rw(5.0, 3.7, 1.2)],
    balconies: [{ s0: 0, s1: 7.3, y: 3.1, d: 0.9, rail: '#f2f2ee', edge: '#f2f2ee' }],
  });
  // 898: the azulejo house and the cream block
  house(cb, {
    a: [-1094, -21.4], b: [-1094.7, -32.6], ring: ring([-1094.7, -32.6], [-1094, -21.4], [-1108.4, -20.5], [-1108.5, -23], [-1111.2, -22.9], [-1112.1, -31.3], [-1108.6, -31.8]),
    eave: 11.5, wall: mats.plaster('#f1e3c0'), plinth: { y: 0.5, c: '#7f8a92', stone: true }, cornice: '#f6efdc',
    bands: [{ y0: 0, y1: 6.0, c: '#f1e3c0', s0: 0, s1: 4.6, mat: mats.azulejo('#3f6a4a', '#c8b46a') }],
    openings: [
      gw(2.3, 1.0, 1.3), { kind: 'french', s: 2.3, w: 1.1, y0: 3.3, h: 2.1, col: GR, fill: 'louvres', frame: wf },
      { kind: 'door', s: 6.2, w: 1.1, y0: 0.05, h: 2.4, col: '#e8e8e4', fill: 'glass', cols: 1, rows: 2, frame: wf }, rw(9.4),
      ...[3.3, 6.2, 9.1].flatMap((y) => [{ kind: 'french', s: 7.0, w: 1.1, y0: y + 0.05, h: 2.1, col: '#efefeb', frame: wf, shutter: 0.6 } as Opening, rw(9.6, y + 0.8, 1.1)]),
    ],
    balconies: [{ s0: 1.0, s1: 3.6, y: 3.25, d: 0.9, rail: '#1e1f21', edge: '#f2f2ee' }, ...[3.3, 6.2, 9.1].map((y) => ({ s0: 6.0, s1: 8.0, y, d: 0.8, rail: '#f2f2ee', edge: '#f2f2ee' }))],
  });
  // 899: its south side
  house(cb, {
    a: [-1110.7, -11.6], b: [-1093.5, -12.7], ring: ring([-1094, -21.4], [-1093.5, -12.7], [-1110.7, -11.6], [-1111.2, -22.9], [-1108.5, -23], [-1108.4, -20.5]),
    eave: 6.2, wall: mats.azulejo('#3f6a4a', '#c8b46a'), wallUV: 0.22, plinth: { y: 0.5, c: '#7f8a92', stone: true },
    bands: [{ y0: 0, y1: 6.2, c: '#c8643a', s0: 0, s1: 9.0, mat: mats.plaster('#c8643a') }],
    openings: [gd(8.0), { kind: 'door', s: 11.8, w: 0.9, y0: 0.05, h: 2.3, col: GR, fill: 'panels', frame: wf }, gw(15.4), gw(13.6, 3.8, 1.0)],
    balconies: [{ s0: 12.6, s1: 16.4, y: 3.2, d: 0.9, rail: '#1e1f21', edge: '#f2f2ee' }],
  });
  // 4392: peach and orange
  house(cb, {
    a: [-1091.3, 8], b: [-1092.3, -5.8], ring: ring([-1092.3, -5.8], [-1091.3, 8], [-1103.3, 8.6], [-1103.4, -5.2]),
    eave: 6.2, wall: mats.plaster('#efc79a'), base: { y: 2.8, m: brown, uv: 0.6 }, plinth: { y: 0.45, c: '#2a2a2a' },
    bands: [{ y0: 3.0, y1: 4.0, c: '#e0973e', p: 0.02 }],
    openings: [rw(1.6, 1.0, 1.0), { kind: 'door', s: 3.4, w: 0.85, y0: 0.05, h: 2.25, col: '#b9bcbe', fill: 'glass', cols: 1, rows: 3, frame: wf }, rw(6.2), rw(9.6), rw(12.4),
      rw(3.0, 4.2, 1.2), rw(7.2, 4.2, 1.2), rw(11.2, 4.2, 1.2)],
    balconies: [{ s0: 0.4, s1: 13.4, y: 3.1, d: 0.9, rail: '#f2f2ee', edge: '#e0973e', solid: 0.4, front: '#d9b33e' }],
  });
  // 4401 / 4402
  const garage = (s: number): Opening => ({ kind: 'door2', s, w: 2.6, y0: 0.05, h: 2.3, col: '#f4f4f1', fill: 'panels', frame: { c: '#e3e3df', w: 0.12 } });
  house(cb, {
    a: [-1090.4, 24.2], b: [-1090.8, 16.3], ring: ring([-1108.7, 25.2], [-1109.3, 17.7], [-1090.8, 16.3], [-1090.4, 24.2]),
    eave: 6.4, wall: mats.plaster(W), plinth: { y: 0.3, c: '#dedcd5' },
    openings: [{ kind: 'door', s: 1.4, w: 0.9, y0: 0.05, h: 2.2, col: '#6f9a6a', fill: 'panels', frame: wf }, garage(4.7), rw(2.0, 3.7, 1.2), rw(5.6, 3.7, 1.2)],
    balconies: [{ s0: 0, s1: 7.9, y: 3.1, d: 0.8, rail: '#f2f2ee', edge: '#f2f2ee' }],
  });
  house(cb, {
    a: [-1090.8, 16.3], b: [-1091.3, 8], ring: ring([-1091.3, 8], [-1090.8, 16.3], [-1109.3, 17.7], [-1109.7, 13], [-1103.3, 8.6]),
    eave: 6.4, wall: mats.plaster(W), plinth: { y: 0.3, c: '#dedcd5' },
    openings: [rw(1.6), { kind: 'door', s: 3.4, w: 0.85, y0: 0.05, h: 2.2, col: '#efefeb', fill: 'panels', frame: wf }, rw(5.8), rw(2.0, 3.7, 1.2), rw(5.6, 3.7, 1.2)],
    balconies: [{ s0: 0, s1: 8.3, y: 3.1, d: 0.8, rail: '#f2f2ee', edge: '#f2f2ee' }],
  });
}

const mod: RefModule = {
  name: 'lusitano-l1',
  ids: [705781891, 705781892, 705781893, 705781894, 705781895, 705781896, 705781897, 705781898, 705781899, 705784392, 705784401, 705784402],
  build,
};
export default mod;
