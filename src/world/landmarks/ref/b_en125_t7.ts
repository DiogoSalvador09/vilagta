// EN125 x -1843 .. -1921 (west of the McDonald's, up to the Pingo Doce roundabout), from Street View from the road
// (data/sv-look en-b075..b081, 2026-05; reference only). s runs left to right as seen from the road.
// North side (south-facing):
//  - 375090677: a white cottage under a tile roof, green louvred windows in pairs either side of a white door.
//  - 375090679: the grey-rendered end of the old row: a roller-shuttered window and a small window, a door.
//  - 375090681: the old white cottage, flaking: two windows in grey frames.
//  - 375090683: a yellow two-storey villa under a hip roof, green shutters, behind a black railing between white piers.
//  - 375090684: white with blue window and door surrounds (the door's is arched).
//  - 375090689: a white cottage on a red-and-white check tile plinth: two roller-shuttered windows and a white door.
//  - 375090691: white, two storeys stepping back, a white wall and gate in front.
// South side (north-facing): 375090695, the painted house: red below, mint green above, blue pilasters and an
// ornamental blue frieze along the plinth and the parapet; dark louvred shutters in white frames, a dark double door
// behind an iron grille; its plain white wing to the west.
import { paintMat } from './kit';
import type { CB } from './kit';
import type { RefModule } from './index';
import { house, mats, type Opening } from './facade';
import { gardenWall, tileEave } from './en125Kit';

const W = '#f4f3ef';

function build(cb: CB) {
  const wf = { c: '#eeeeea', w: 0.07 }, gr = '#2f6a3c';
  const lv = (s: number, w: number, col: string, frame: Opening['frame'] = wf): Opening => ({ kind: 'win', s, w, y0: 1.0, h: 1.15, col, fill: 'louvres', frame });
  // 677
  const h77 = house(cb, {
    a: [-1851.6, 472.1], b: [-1843.4, 469.6], ring: [[-1851.6, 472.1], [-1855.1, 461], [-1854.5, 460.8], [-1846.9, 458.5], [-1843.4, 469.6]],
    eave: 3.3, wall: mats.plaster('#f6f6f3'), plinth: { y: 0.3, c: '#dedcd5' },
    openings: [lv(1.5, 0.7, gr), lv(2.6, 0.7, gr), { kind: 'door', s: 4.4, w: 0.85, y0: 0.05, h: 2.2, col: '#f2f2ee', fill: 'glass', cols: 1, rows: 2, frame: wf }, lv(6.2, 0.7, gr), lv(7.3, 0.7, gr)],
  });
  tileEave(cb, h77.F, 8.6, h77.g + 3.3, '#c25b3c', 1.0, 0.45);
  // 679 / 681
  const h79 = house(cb, {
    a: [-1865.5, 477.6], b: [-1853.9, 474.2], ring: [[-1853.9, 474.2], [-1865.5, 477.6], [-1867.9, 469.6], [-1860.3, 467.4], [-1859.1, 471.2], [-1855.3, 470]],
    eave: 3.2, wall: mats.plaster('#bdb8ae'), plinth: { y: 0.3, c: '#a8a49b' },
    openings: [
      { kind: 'win', s: 2.4, w: 1.1, y0: 0.95, h: 1.1, col: '#efefeb', frame: wf, shutter: 0.9 },
      { kind: 'win', s: 4.6, w: 0.7, y0: 1.1, h: 0.8, col: '#efefeb', fill: 'glass', frame: wf },
      { kind: 'door', s: 6.2, w: 0.8, y0: 0.05, h: 2.1, col: '#efefeb', fill: 'panels', frame: wf },
    ],
  });
  tileEave(cb, h79.F, 12.1, h79.g + 3.2, '#b5603f', 1.0, 0.45);
  const h81 = house(cb, {
    a: [-1872.8, 479.7], b: [-1865.5, 477.6], ring: [[-1865.5, 477.6], [-1872.8, 479.7], [-1875.1, 471.6], [-1867.9, 469.6]],
    eave: 3.3, wall: mats.plaster('#eceae2'), plinth: { y: 0.35, c: '#cfc9bb' },
    openings: [
      { kind: 'win', s: 2.0, w: 1.2, y0: 0.95, h: 1.1, col: '#8a8f92', fill: 'glass', cols: 2, rows: 1, frame: { c: '#8a8f92', w: 0.08 } },
      { kind: 'win', s: 5.4, w: 0.8, y0: 1.0, h: 0.9, col: '#8a8f92', fill: 'glass', cols: 2, rows: 1, frame: { c: '#8a8f92', w: 0.08 } },
    ],
  });
  tileEave(cb, h81.F, 7.6, h81.g + 3.3, '#b5603f', 1.0, 0.45);
  // 683: the yellow villa
  const h83 = house(cb, {
    a: [-1892, 480.4], b: [-1879.2, 476.7], ring: [[-1882, 467], [-1879.2, 476.7], [-1892, 480.4], [-1894.9, 470.8]],
    eave: 6.0, wall: mats.plaster('#efdb92'), plinth: { y: 0.35, c: '#d8bf72' }, cornice: '#f6efd8', bands: [{ y0: 2.85, y1: 3.0, c: '#f6efd8', p: 0.05 }],
    openings: [
      lv(2.0, 1.0, gr), { kind: 'door', s: 4.3, w: 1.0, y0: 0.05, h: 2.25, col: '#5a3a28', fill: 'panels', frame: wf }, lv(6.6, 1.1, gr),
      { ...lv(2.0, 1.0, gr), y0: 3.8 }, { ...lv(4.3, 0.8, gr), y0: 3.8 }, { ...lv(6.6, 1.1, gr), y0: 3.8 },
    ],
  });
  cb.box(paintMat('#efdb92', 0.85, 0), h83.F, 3.4, 5.2, 0, 1.2, h83.g + 2.5, h83.g + 2.7);   // the porch hood
  tileEave(cb, h83.F, 13.3, h83.g + 6.0, '#c25b3c', 1.0, 0.6);
  gardenWall(cb, [-1893.4, 484.9], [-1878.2, 480.6], { h: 0.5, c: W, rail: 1.4, railC: '#1e1f21', gaps: [[5.8, 9.0, '#1e1f21']] });
  // 684: blue surrounds
  const bl = { c: '#2f5fb0', w: 0.14, p: 0.03 };
  house(cb, {
    a: [-1899.4, 487], b: [-1893.2, 485.5], ring: [[-1897.1, 471.4], [-1893.2, 485.5], [-1899.4, 487], [-1903.3, 473.1]],
    eave: 3.6, parapet: 4.1, wall: mats.plaster('#f7f7f5'), plinth: { y: 0.3, c: '#2f5fb0' },
    openings: [
      { kind: 'win', s: 2.0, w: 0.9, y0: 1.0, h: 1.15, col: '#f2f2ee', fill: 'glass', cols: 2, rows: 2, frame: bl, arch: 0.2 },
      { kind: 'door', s: 4.5, w: 0.85, y0: 0.05, h: 2.3, col: '#2b2b2b', fill: 'iron', frame: bl, arch: 0.25 },
    ],
  });
  // 689: the cottage on the check plinth
  const h89 = house(cb, {
    a: [-1912.5, 490.9], b: [-1907.5, 489.1], ring: [[-1910.5, 480.7], [-1907.5, 489.1], [-1912.5, 490.9], [-1915.5, 482.7]],
    eave: 3.4, wall: mats.plaster('#f6f6f3'), base: { y: 0.4, m: mats.tiles('#a8432c', 0.2) },
    openings: [
      { kind: 'win', s: 1.2, w: 1.0, y0: 1.0, h: 1.1, col: '#e9e9e5', frame: wf, shutter: 0.85 },
      { kind: 'door', s: 2.8, w: 0.8, y0: 0.05, h: 2.2, col: '#f2f2ee', fill: 'panels', frame: wf },
      { kind: 'win', s: 4.3, w: 1.0, y0: 1.0, h: 1.1, col: '#e9e9e5', frame: wf, shutter: 0.85 },
    ],
  });
  tileEave(cb, h89.F, 5.3, h89.g + 3.4, '#c25b3c', 1.0, 0.45);
  // 691
  house(cb, {
    a: [-1917.9, 492.9], b: [-1912.5, 490.9], ring: [[-1912.5, 490.9], [-1917.9, 492.9], [-1920.9, 484.8], [-1915.5, 482.7]],
    eave: 6.0, parapet: 6.4, wall: mats.plaster('#f7f7f5'), plinth: { y: 0.3, c: '#dedcd5' },
    openings: [
      { kind: 'door', s: 1.6, w: 0.9, y0: 0.05, h: 2.2, col: '#f2f2ee', fill: 'panels', frame: wf },
      { kind: 'win', s: 3.9, w: 0.9, y0: 3.6, h: 1.1, col: '#f2f2ee', frame: wf, shutter: 0.5 },
    ],
  });
  // ---- 695: the painted house ----
  const red = '#c4473b', mint = '#a9d8a8', blue = '#4a82c8', wfr = { c: '#f4f3ee', w: 0.14, p: 0.03 };
  const h95 = house(cb, {
    a: [-1863.8, 492.9], b: [-1872.5, 495.2], ring: [[-1863.8, 492.9], [-1861.6, 501.2], [-1866.8, 502.4], [-1865.9, 506.2], [-1869.5, 507], [-1872.5, 495.2]],
    eave: 3.3, parapet: 4.3, wall: mats.plaster(mint), base: { y: 2.0, m: mats.plaster(red) },
    bands: [{ y0: 3.3, y1: 4.3, c: red, p: 0.01, s1: 6.6 }, { y0: 0, y1: 4.3, c: '#f6f6f3', s0: 6.6 }],
    openings: [
      { kind: 'win', s: 1.2, w: 0.95, y0: 0.9, h: 1.5, col: '#3a2620', fill: 'louvres', frame: wfr },
      { kind: 'door', s: 3.3, w: 1.1, y0: 0.05, h: 2.5, col: '#3a2620', fill: 'iron', frame: wfr },
      { kind: 'win', s: 5.4, w: 0.95, y0: 0.9, h: 1.5, col: '#3a2620', fill: 'louvres', frame: wfr },
      { kind: 'win', s: 8.0, w: 0.8, y0: 1.0, h: 1.1, col: '#3a2620', fill: 'louvres', frame: wf },
    ],
  });
  const bm = paintMat(blue, 0.6, 0);
  for (const s of [0, 2.3, 4.3, 6.4]) cb.box(bm, h95.F, s, s + 0.25, 0, 0.08, h95.g, h95.g + 4.35);   // pilasters
  cb.box(bm, h95.F, 0, 6.6, 0, 0.03, h95.g + 0.1, h95.g + 0.25); cb.box(bm, h95.F, 0, 6.6, 0, 0.03, h95.g + 0.45, h95.g + 0.55);   // the plinth frieze
  cb.box(bm, h95.F, 0, 6.6, 0, 0.05, h95.g + 3.3, h95.g + 3.4); cb.box(bm, h95.F, 0, 6.6, 0, 0.05, h95.g + 4.2, h95.g + 4.3);
  for (const [s0, s1] of [[0.4, 2.1], [2.7, 4.0], [4.7, 6.2]]) cb.box(bm, h95.F, s0, s1, 0, 0.03, h95.g + 3.55, h95.g + 4.05);   // the parapet panels
  // the garden wall with balusters in front of 375090696 to its east
  gardenWall(cb, [-1849.4, 496.2], [-1860.2, 499.0], { h: 0.5, c: W, rail: 1.0, bal: true, gaps: [[8.3, 9.6, gr]] });
}

const mod: RefModule = {
  name: 'en125-t7',
  ids: [375090677, 375090679, 375090681, 375090683, 375090684, 375090689, 375090691, 375090695],
  build,
};
export default mod;
