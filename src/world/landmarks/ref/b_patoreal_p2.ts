// Rua do Pato Real, the rest (x -1005 .. -1070), from Diogo's Street View shots (data/refs/sv, 2026-05; reference only).
//  - 375921891: a low white wall on a dark plinth with a grilled door.      - 375921892: the side of a white block on a
//    grey base band: roller windows, a meter box, a white door.
//  - 375921893: a peach ground floor glazed in along the front under a tile canopy, a panel of breeze blocks, a stone-slip
//    dado; white upstairs, yellow window frames.
//  - 375921894: a front of brown stone slips with a row of clay pots along its top and a white door; the house above set
//    back behind balconies.          - 375921895: yellow, two storeys over a brown slip dado, a glazed balcony.
//  - 375921900: yellow with a blue band and blue rails along the balcony, a beige tile base.
//  - 375921901: an apartment block faced in brown tiles, the entrance deep in a black frame up a flight of steps, white
//    framed roller windows.
//  - 375921902: olive and beige checkerboard tiles over a marble plinth under a green cornice band: a white door ("28"),
//    white louvred windows.        - 375921903: grey-brown checkerboard tiles, a dark door, white upstairs.
//  - 375921904: yellow with an arcade of round arches along the ground floor over an orange tiled dado, black-railed
//    balconies upstairs.
//  - 705781832: a white cottage on a red plinth, red bands and window surrounds, white louvres, a white door.
import type { CB, P } from './kit';
import type { RefModule } from './index';
import { house, mats, type Opening } from './facade';
import { checker, tileEave , tilesAt } from './en125Kit';
import { paintMat } from './kit';

type F = { a: P; b: P; L: number; h: number[]; ring: P[] };
const D: Record<number, F> = {
  375921891: { a: [-1014, -38.9], b: [-1007.2, -41.9], L: 7.4, h: [2.8, 9.8], ring: [[-1014, -57.3], [-1007.2, -41.9], [-1014, -38.9], [-1020.7, -54.3]] },
  375921892: { a: [-1043.2, -26.1], b: [-1014, -38.9], L: 31.9, h: [10.8, 17], ring: [[-1014, -38.9], [-1043.2, -26.1], [-1050, -41.4], [-1020.7, -54.3]] },
  375921893: { a: [-1051.6, -22.3], b: [-1043.2, -26.1], L: 9.2, h: [6.4, 9.1], ring: [[-1043.2, -26.1], [-1051.6, -22.3], [-1058.4, -37.6], [-1057.7, -37.9], [-1056.7, -35.5], [-1054.9, -36.3], [-1056, -38.7], [-1050, -41.4]] },
  375921894: { a: [-1059.9, -18.7], b: [-1051.6, -22.3], L: 9.0, h: [6, 8.8], ring: [[-1051.6, -22.3], [-1059.9, -18.7], [-1066.6, -33.9], [-1058.4, -37.6]] },
  375921895: { a: [-1068.6, -15], b: [-1059.9, -18.7], L: 9.5, h: [6.2, 8.9], ring: [[-1059.9, -18.7], [-1068.6, -15], [-1071.4, -21.5], [-1075.1, -30.1], [-1066.6, -33.9]] },
  375921900: { a: [-1017.4, -64.5], b: [-1005.5, -69.9], L: 13.1, h: [9, 14.4], ring: [[-1005.5, -69.9], [-1017.4, -64.5], [-1020.1, -71], [-1008.2, -76.2]] },
  375921901: { a: [-1039.8, -54.5], b: [-1017.4, -64.5], L: 24.5, h: [13.5, 16.8], ring: [[-1039.8, -54.5], [-1044.1, -64], [-1045.8, -67.9], [-1025.4, -76.7], [-1023.2, -77.7], [-1020.1, -71], [-1017.4, -64.5]] },
  375921902: { a: [-1049.2, -50.2], b: [-1039.8, -54.5], L: 10.3, h: [3.5, 3.7], ring: [[-1039.8, -54.5], [-1049.2, -50.2], [-1053.4, -59.7], [-1044.1, -64]] },
  375921903: { a: [-1058.9, -45.9], b: [-1051.6, -49.2], L: 8.0, h: [6.8, 9.3], ring: [[-1049.2, -50.2], [-1050, -49.9], [-1051.3, -49.3], [-1051.6, -49.2], [-1058.9, -45.9], [-1063, -55.2], [-1064.7, -58.9], [-1061.6, -60.3], [-1055, -63.2], [-1053.4, -59.7]] },
  375921904: { a: [-1067.9, -42.2], b: [-1061.5, -44.8], L: 6.9, h: [6.2, 6.5], ring: [[-1058.9, -45.9], [-1059.7, -45.6], [-1060.6, -47.6], [-1062.4, -46.8], [-1061.5, -44.8], [-1067.9, -42.2], [-1071.4, -50.1], [-1072, -51.4], [-1063, -55.2]] },
  705781832: { a: [-1008.2, -76.2], b: [-1010.9, -82.6], L: 6.9, h: [3.5, 5.2], ring: [[-1020.1, -71], [-1023.2, -77.7], [-1010.9, -82.6], [-1008.2, -76.2]] },
};

function build(cb: CB) {
  const wf = { c: '#eeeeea', w: 0.07 };
  const rw = (s: number, y0 = 1.0, w = 1.1, frame: Opening['frame'] = wf): Opening => ({ kind: 'win', s, w, y0, h: 1.2, col: '#efefeb', frame, shutter: 0.8 });
  const lv = (s: number, y0 = 1.0, w = 1.0, frame: Opening['frame'] = wf): Opening => ({ kind: 'win', s, w, y0, h: 1.2, col: '#f4f4f1', fill: 'louvres', frame });
  const H = (id: number, o: Partial<Parameters<typeof house>[1]> & { openings: Opening[] }) => { const d = D[id]; return house(cb, { a: d.a, b: d.b, ring: d.ring, eave: d.h[0], wall: mats.plaster('#f6f6f3'), ...o }); };
  const marble = { y: 0.6, c: '#8a8f94', stone: true }, slips = tilesAt('#9a6e4a', 0.12);
  H(375921891, { plinth: { y: 0.5, c: '#2a2b2d' }, openings: [{ kind: 'door', s: 6.2, w: 0.9, y0: 0.05, h: 2.2, col: '#d9dbdc', fill: 'bars', frame: wf }] });
  H(375921892, { base: { y: 1.0, m: mats.plaster('#a9aaa6') }, openings: [...[3, 8, 13, 18, 23, 28].map((s) => rw(s, 1.2)), { kind: 'door', s: 30.6, w: 0.9, y0: 0.05, h: 2.2, col: '#f4f4f1', fill: 'panels', frame: wf },
    ...[3.8, 6.7, 9.6].flatMap((y) => [3, 8, 13, 18, 23, 28].map((s) => rw(s, y)))] });
  // 375921892's north face on Rua do Pato Real (audit round 58, pano (-1048.3, -47.6) looking 156, data/sv-look r58_13; s
  // from the east): white on a ~1.1 m grey base, roller windows with low vent grilles under them, near the east end a
  // white sectional garage door under a louvred panel; the stretch west of the photo follows the same rhythm
  { const ring = D[375921892].ring, win = [4.5, 9.5, 14.5, 19.5, 24.5, 27.5];
    house(cb, { a: [-1020.7, -54.3], b: [-1050, -41.4], ring, mass: false, roof: false, eave: D[375921892].h[0], wall: mats.plaster('#f6f6f3'), base: { y: 1.1, m: mats.plaster('#a9aaa6') },
      openings: [...win.map((s) => rw(s, 1.5)), ...win.map((s) => ({ ...lv(s, 0.4, 1.1), h: 0.28 })),
        { kind: 'door2', s: 30.3, w: 2.4, y0: 0.05, h: 2.9, col: '#ecebe6', fill: 'panels', frame: wf }, { ...lv(30.3, 3.3, 2.4), h: 0.6 },
        ...[3.8, 6.7, 9.6].flatMap((y) => win.map((s) => rw(s, y)))] }); }
  const h93 = H(375921893, { wall: mats.plaster('#f6f6f3'), base: { y: 3.0, m: mats.plaster('#efc39e') }, plinth: { y: 0.8, c: '#a98d6a', stone: true },
    openings: [{ kind: 'win', s: 3.4, w: 4.6, y0: 1.0, h: 1.4, col: '#7d8287', fill: 'glass', cols: 4, rows: 1, frame: { c: '#7d8287', w: 0.06 } }, lv(2.0, 3.8, 1.0, { c: '#e6c25a', w: 0.12 }), rw(6.2, 3.8, 2.2)] });
  cb.box(tilesAt('#f4f3ef', 0.15), h93.F, 6.8, 8.4, 0, 0.03, h93.g + 1.2, h93.g + 2.3);
  tileEave(cb, h93.F, 9.2, h93.g + 2.95, '#c25b3c', 0.7, 0.3);
  const h94 = H(375921894, { base: { y: 2.6, m: slips }, openings: [{ kind: 'door', s: 7.6, w: 1.0, y0: 0.05, h: 2.3, col: '#f4f4f1', fill: 'panels', frame: wf }, rw(3.0, 3.8, 1.4), rw(5.6, 3.8, 1.2)],
    balconies: [{ s0: 1.0, s1: 7.0, y: 3.1, d: 0.9, rail: '#f2f2ee', edge: '#f2f2ee' }] });
  for (let s = 0.4; s < 8.8; s += 0.5) cb.cyl(paintMat('#b9754a', 0.8, 0), h94.F, s, 0.2, 0.17, 0.12, h94.g + 2.6, h94.g + 2.95, 8);
  H(375921895, { wall: mats.plaster('#efcf7a'), base: { y: 0.9, m: slips }, openings: [rw(2.4), { kind: 'door', s: 5.0, w: 0.9, y0: 0.05, h: 2.3, col: '#f4f4f1', fill: 'panels', frame: wf }, { kind: 'french', s: 6.0, w: 2.6, y0: 3.15, h: 2.1, col: '#efefeb', fill: 'glass', cols: 3, rows: 1, frame: wf }],
    balconies: [{ s0: 3.4, s1: 9.2, y: 3.1, d: 1.0, glass: true }] });
  const h00 = H(375921900, { wall: mats.plaster('#f6f6f3'), base: { y: 1.0, m: tilesAt('#c9b496', 0.3) },
    openings: [...[1.6, 6.5, 11.4].map((s) => rw(s, 1.2)), ...[3.6, 6.5].flatMap((y) => [1.6, 6.5, 11.4].map((s) => rw(s, y)))], balconies: [{ s0: 3.6, s1: 9.6, y: 3.0, d: 1.0, rail: '#2f5fb0', edge: '#3d78c8' }] });
  for (const [s0, s1] of [[3.8, 4.4], [8.8, 9.4]]) cb.box(paintMat('#efc23a', 0.8, 0), h00.F, s0, s1, 0, 0.015, h00.g + 1.0, h00.g + 3.0);
  H(375921901, { wall: tilesAt('#a88a6e', 0.25), plinth: { y: 0.3, c: '#7f7a74' },
    openings: [{ kind: 'door', s: 12.2, w: 1.4, y0: 0.05, h: 2.8, col: '#2c3136', fill: 'glass', cols: 1, rows: 2, frame: { c: '#1e1f21', w: 0.25, p: 0.05 }, depth: 2.0 },
      ...[3, 7, 17.5, 21.5].map((s) => rw(s, 1.0, 1.3, { c: '#f4f4f1', w: 0.14 })), ...[3.6, 6.5, 9.4].flatMap((y) => [3, 7, 12.2, 17.5, 21.5].map((s) => rw(s, y, 1.3, { c: '#f4f4f1', w: 0.14 })))] });
  H(375921902, { parapet: 3.8, wall: checker('#7a7240', '#b8a36a'), wallUV: 0.6, plinth: marble, bands: [{ y0: 3.3, y1: 3.8, c: '#2f6a46', p: 0.05 }],
    openings: [lv(1.6), lv(3.8), lv(6.0, 1.0, 1.3), { kind: 'door', s: 9.0, w: 1.0, y0: 0.05, h: 2.35, col: '#f4f4f1', fill: 'glass', cols: 2, rows: 2, frame: wf }] });
  H(375921903, { base: { y: 3.0, m: checker('#6a6460', '#8c7f70') }, plinth: marble, openings: [rw(1.4, 1.0, 1.0), rw(3.6, 1.0, 1.0), { kind: 'door', s: 6.4, w: 0.95, y0: 0.05, h: 2.3, col: '#3a3a38', fill: 'panels', frame: wf }, rw(2.4, 3.8), rw(5.6, 3.8)] });
  H(375921904, { wall: mats.plaster('#efcf8a'), base: { y: 1.0, m: tilesAt('#c26a3a', 0.2) },
    openings: [...[1.2, 3.4, 5.6].map((s): Opening => ({ kind: 'door2', s, w: 1.8, y0: 0.05, h: 2.6, col: '#3a3a38', fill: 'glass', frame: 'none', arch: 0.6, depth: 1.6 })), rw(2.0, 3.8), rw(5.0, 3.8)],
    balconies: [{ s0: 0.3, s1: 6.6, y: 3.15, d: 0.9, rail: '#1e1f21', edge: '#efcf8a' }] });
  const red = { c: '#d02a2a', w: 0.12, p: 0.02 };
  const h32 = H(705781832, { parapet: 3.9, plinth: { y: 0.5, c: '#d02a2a' }, bands: [{ y0: 3.3, y1: 3.45, c: '#d02a2a', p: 0.02 }, { y0: 3.75, y1: 3.9, c: '#d02a2a', p: 0.02 }], openings: [lv(1.6, 1.0, 0.9, red), { kind: 'door', s: 3.6, w: 0.85, y0: 0.05, h: 2.2, col: '#f4f4f1', fill: 'panels', frame: red }, lv(5.6, 1.0, 0.9, red)] });
  tileEave(cb, h32.F, 6.9, h32.g + 3.9, '#c25b3c', 0.6, 0.3);
}

const mod: RefModule = {
  name: 'patoreal-p2',
  ids: [375921891, 375921892, 375921893, 375921894, 375921895, 375921900, 375921901, 375921902, 375921903, 375921904, 375921905, 375921909, 705781832],
  build,
};
export default mod;
