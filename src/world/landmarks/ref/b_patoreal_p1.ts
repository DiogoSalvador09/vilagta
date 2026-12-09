// Rua do Pato Real, its north end (x -950 .. -1010), from Diogo's Street View shots (data/refs/sv, 2026-05; reference
// only). s runs left to right as the photos see each front. OSM's 2 m slivers between the fronts (375921882 / 883 /
// 886) are claimed flat: the photos show the fronts running on.
//  - 375903470: a yellow cottage under a grey parapet pierced with round holes: a roller window, the door in a recessed
//    porch with a dark glazed door, a roller window; a grey base.
//  - 375903471: white, two storeys: two roller windows in grey frames over a marble plinth; a curved grey balcony slab.
//  - 375903472: a white apartment block: the entrance deep in a tall stone surround, windows in stone frames.
//  - 375921874: white with a pink dado and a red line under the cornice: two roller windows either side of a grilled door.
//  - 375921875 / 375921876: white with a brown grilled door ("18"), then brown mosaic tiles: a roller window and a door.
//  - 375921877: white, two storeys: a wide black glazed double door, a white door with a diamond light; a balcony of
//    cream balusters upstairs.
//  - 375921878: faced in white square tiles over a stone-slip plinth, orange window frames: a small window, a grilled
//    door ("18"), a wide window.
//  - 375921879: a white apartment block: a shop with a dark box awning and a grilled front over a stone plinth, black
//    railed balconies.
//  - 375921890: white with a mustard panel, dark grey window frames, green awnings over the balconies.
import type { CB } from './kit';
import type { RefModule } from './index';
import { house, mats, type Opening } from './facade';
import { checker } from './en125Kit';
import { paintMat } from './kit';

function build(cb: CB) {
  const wf = { c: '#eeeeea', w: 0.07 }, gf = { c: '#7d8287', w: 0.1 };
  const rw = (s: number, y0 = 1.0, w = 1.1, frame: Opening['frame'] = wf): Opening => ({ kind: 'win', s, w, y0, h: 1.2, col: '#efefeb', frame, shutter: 0.8 });
  const marble = { y: 0.6, c: '#8a8f94', stone: true };
  // 470: the yellow cottage
  const h70 = house(cb, {
    a: [-956, -84.3], b: [-963, -81.2], ring: [[-956, -84.3], [-954.7, -81.3], [-953.3, -78.2], [-950, -70.8], [-957, -67.6], [-958.1, -70.2], [-963, -81.2]],
    eave: 3.0, parapet: 3.8, wall: mats.plaster('#e6b443'), plinth: { y: 0.6, c: '#9aa0a5' },
    openings: [rw(0.9, 1.0, 1.1, { c: '#f4f1e6', w: 0.12 }), { kind: 'door', s: 3.2, w: 1.4, y0: 0.05, h: 2.3, col: '#2a3a3a', fill: 'glass', cols: 1, rows: 3, frame: 'none', depth: 1.1 }, rw(5.7, 1.0, 1.2, { c: '#f4f1e6', w: 0.12 })],
  });
  cb.box(paintMat('#9aa0a5', 0.8, 0), h70.F, 0, 7.7, -0.22, -0.18, h70.g + 3.0, h70.g + 3.8);
  for (let s = 0.6; s < 7.4; s += 0.45) cb.cyl(paintMat('#4a4f54', 0.8, 0), h70.F, s, -0.17, 0.06, 0.06, h70.g + 3.35, h70.g + 3.36, 8);
  // 471
  house(cb, {
    a: [-963, -81.2], b: [-969.7, -78.3], ring: [[-958.1, -70.2], [-964.8, -67.3], [-969.7, -78.3], [-963, -81.2]],
    eave: 6.1, wall: mats.plaster('#f6f6f3'), plinth: marble,
    openings: [rw(1.7, 1.0, 1.0, gf), rw(4.6, 1.0, 1.3, gf), rw(1.9, 3.9, 1.0), { kind: 'french', s: 5.0, w: 1.3, y0: 3.25, h: 2.1, col: '#efefeb', frame: wf, shutter: 0.5 }],
    balconies: [{ s0: 0.2, s1: 6.6, y: 3.15, d: 1.0, rail: '#9aa0a5', edge: '#c6c9cc', solid: 0.9, front: '#c6c9cc' }],
  });
  // 472: the block
  const st = { c: '#e8e2d4', w: 0.16, p: 0.04, stone: true };
  house(cb, {
    a: [-969.2, -77.2], b: [-993.4, -66.5], ring: [[-964.8, -67.3], [-964.2, -66], [-977.3, -60.3], [-988.6, -55.4], [-993.4, -66.5], [-969.2, -77.2]],
    eave: 13.1, wall: mats.plaster('#f6f6f3'), plinth: { y: 0.4, c: '#d9d7d0' }, cornice: '#efeeea',
    openings: [
      { kind: 'door2', s: 6.0, w: 1.6, y0: 0.05, h: 2.8, col: '#2c3136', fill: 'glass', cols: 2, rows: 2, frame: { c: '#e8e2d4', w: 0.3, p: 0.06, stone: true }, depth: 1.0 },
      ...[2.5, 9.5, 13.5, 17.5, 21.5].map((s) => rw(s, 1.0, 1.2, st)),
      ...[3.6, 6.5, 9.4].flatMap((y) => [2.5, 6.0, 9.5, 13.5, 17.5, 21.5].map((s) => rw(s, y, 1.2, st))),
    ],
  });
  // 874: pink dado
  house(cb, {
    a: [-996.9, -73.9], b: [-989.4, -77.1], ring: [[-1001.1, -83.5], [-992.9, -86.9], [-990.2, -88], [-990, -87.5], [-989.2, -85.7], [-992.5, -84.3], [-989.4, -77.1], [-996.9, -73.9]],
    eave: 3.3, parapet: 3.8, wall: mats.plaster('#f4f2ec'), base: { y: 1.0, m: mats.plaster('#e2847a') }, bands: [{ y0: 3.1, y1: 3.2, c: '#c8473c', p: 0.02 }],
    openings: [rw(1.4, 1.1, 1.2), { kind: 'door', s: 4.0, w: 0.95, y0: 0.05, h: 2.35, col: '#d9dbdc', fill: 'iron', frame: wf }, rw(6.6, 1.1, 1.3)],
  });
  // 875 / 876: white and brown mosaic
  const mosaic = checker('#6a4a2c', '#5c3f25');
  house(cb, {
    a: [-986.3, -78.6], b: [-981, -80.9], ring: [[-985.7, -91.7], [-987.7, -96.8], [-983.6, -98.5], [-982.7, -96.2], [-977.2, -82.5], [-978.6, -81.9], [-979.6, -84.5], [-982, -83.5], [-981, -80.9], [-986.3, -78.6], [-989.2, -85.7], [-990, -87.5], [-990.2, -88], [-990.9, -89.6]],
    eave: 3.5, parapet: 3.8, wall: mats.plaster('#f4f2ec'), plinth: marble,
    bands: [{ y0: 0.6, y1: 3.8, c: '#6a4a2c', s0: 2.6, s1: 5.8, mat: mosaic }],
    openings: [rw(0.5, 1.0, 0.8), { kind: 'door', s: 1.7, w: 0.95, y0: 0.05, h: 2.3, col: '#4a2e20', fill: 'iron', frame: { c: '#e8e2d4', w: 0.12 } }, rw(3.8, 1.0, 1.1), { kind: 'door', s: 5.2, w: 0.8, y0: 0.05, h: 2.2, col: '#4a2e20', fill: 'glass', cols: 1, rows: 2, frame: wf }],
  });
  house(cb, {
    a: [-981, -80.9], b: [-978.6, -81.9], ring: [[-981, -80.9], [-982, -83.5], [-979.6, -84.5], [-978.6, -81.9]],
    eave: 3.6, parapet: 3.8, wall: mosaic, wallUV: 0.6, plinth: marble, openings: [],
  });
  // 877
  house(cb, {
    a: [-975.1, -83.4], b: [-970, -85.7], ring: [[-982.7, -96.2], [-975.6, -99.1], [-972.9, -92.5], [-970, -85.7], [-975.1, -83.4], [-976.1, -85.8], [-977.6, -85.2], [-976.5, -82.8], [-977.2, -82.5]],
    eave: 6.2, wall: mats.plaster('#f6f6f3'), plinth: { y: 0.4, c: '#d8c9a8', stone: true },
    openings: [{ kind: 'door2', s: 2.2, w: 2.6, y0: 0.05, h: 2.5, col: '#1e1f21', fill: 'glass', cols: 4, rows: 2, frame: wf }, { kind: 'door', s: 4.6, w: 0.85, y0: 0.05, h: 2.3, col: '#f4f4f1', fill: 'panels', frame: wf }, rw(2.6, 3.9, 1.2)],
    balconies: [{ s0: 0.2, s1: 5.4, y: 3.15, d: 0.9, rail: '#f2f2ee', edge: '#f2f2ee' }],
  });
  // 878: white square tiles
  const of = { c: '#d9892e', w: 0.14, p: 0.03 };
  house(cb, {
    a: [-970, -85.7], b: [-962.2, -89.1], ring: [[-972.9, -92.5], [-965.1, -96], [-962.2, -89.1], [-970, -85.7]],
    eave: 3.4, parapet: 3.9, wall: mats.tiles('#e8e6df', 0.3), plinth: { y: 0.55, c: '#7f8288', stone: true },
    openings: [rw(1.4, 1.1, 0.9, of), { kind: 'door', s: 3.6, w: 0.9, y0: 0.05, h: 2.3, col: '#3a2c24', fill: 'iron', frame: of }, rw(6.6, 0.9, 1.9, of)],
  });
  // 879: the block with the shop
  const h79 = house(cb, {
    a: [-959.8, -90.1], b: [-955, -92.2], ring: [[-962.2, -89.1], [-965.1, -96], [-967.7, -101.8], [-958.4, -106], [-958.2, -105.5], [-952.8, -93.2], [-953.2, -93], [-954.3, -95.5], [-956.1, -94.7], [-955, -92.2], [-959.8, -90.1], [-961, -92.8], [-962.9, -91.9], [-961.7, -89.3]],
    eave: 11.5, wall: mats.plaster('#f6f6f3'), plinth: { y: 0.8, c: '#a88d68', stone: true },
    openings: [{ kind: 'door', s: 1.2, w: 0.95, y0: 0.05, h: 2.3, col: '#2c3136', fill: 'glass', cols: 1, rows: 2, frame: wf }, { kind: 'win', s: 3.5, w: 1.8, y0: 0.6, h: 1.8, col: '#2a2a2a', fill: 'iron', frame: wf },
      ...[3.3, 6.2, 9.1].map((y): Opening => ({ kind: 'french', s: 2.6, w: 1.2, y0: y + 0.05, h: 2.1, col: '#efefeb', frame: wf, shutter: 0.6 }))],
    balconies: [3.3, 6.2, 9.1].map((y) => ({ s0: 0.4, s1: 4.8, y, d: 1.0, rail: '#1e1f21', edge: '#f2f2ee' })),
  });
  cb.box(paintMat('#3a3a38', 0.7, 0), h79.F, 2.4, 4.6, 0, 0.5, h79.g + 2.5, h79.g + 2.9);
  // 890
  const dg = { c: '#4a4f54', w: 0.14, p: 0.03 };
  const h90 = house(cb, {
    a: [-1007.2, -41.9], b: [-996.1, -46.9], ring: [[-1002.9, -62.3], [-996.1, -46.9], [-1007.2, -41.9], [-1014, -57.3]],
    eave: 9.0, wall: mats.plaster('#f6f6f3'), plinth: { y: 0.6, c: '#4a4f54' },
    openings: [...[2.0, 6.0, 10.0].map((s) => rw(s, 1.0, 1.2, dg)), ...[3.3, 6.2].flatMap((y) => [2.0, 6.0, 10.0].map((s) => rw(s, y + 0.6, 1.2, dg)))],
    balconies: [3.3, 6.2].flatMap((y) => [{ s0: 1.0, s1: 3.0, y, d: 0.6, rail: '#1e1f21' }, { s0: 9.0, s1: 11.0, y, d: 0.6, rail: '#1e1f21' }]),
  });
  cb.box(paintMat('#e3b54a', 0.8, 0), h90.F, 4.4, 7.6, 0, 0.015, h90.g + 3.0, h90.g + 9.0);
  for (const y of [3.3, 6.2]) for (const s of [2.0, 10.0]) cb.box(paintMat('#2f6a46', 0.8, 0), h90.F, s - 1.0, s + 1.0, 0.4, 0.7, h90.g + y + 2.3, h90.g + y + 2.6);
}

const mod: RefModule = {
  name: 'patoreal-p1',
  ids: [375903470, 375903471, 375903472, 375921874, 375921875, 375921876, 375921877, 375921878, 375921879, 375921882, 375921883, 375921886, 375921890],
  build,
};
export default mod;
