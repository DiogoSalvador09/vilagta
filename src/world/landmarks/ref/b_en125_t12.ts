// EN125 x -2675 .. -2780 (Vilas Violeta), from Street View from the road (data/sv-look en-b118..b127, 2026-05;
// reference only). s runs left to right as seen from the road.
//  - 1300740849 (north): salmon pink over a dado of orange diamond-patterned tiles on a granite plinth: a white roller-
//    shuttered window, a white door with a patterned grille.
//  - 1031037754 / 1031037753 / 1031037755 / 1031037756 (north): the Vilas Violeta terrace: white, two storeys, ochre
//    window surrounds round green glazing, a yellow band at the first floor, a base of terracotta tiles.
//  - 1031038198 (south): a plain white block on a blue base band.
//  - 1031038201 (south): a white cottage on a blue base under a tile roof: a brown garage door, a white door in a
//    brown frame, a window.
//  - 1031038205 (south): white on a grey plinth under a white balustrade: a window, a white door, a window, all in
//    grey surrounds.
import { paintMat } from './kit';
import type { CB, P } from './kit';
import type { RefModule } from './index';
import { house, mats, type Opening } from './facade';
import { tileEave , tilesAt } from './en125Kit';

function build(cb: CB) {
  const wf = { c: '#eeeeea', w: 0.07 };
  // 849
  house(cb, {
    a: [-2684.1, 704.3], b: [-2676.5, 702.4], ring: [[-2678.8, 693.4], [-2676.5, 702.4], [-2684.1, 704.3], [-2686.4, 695.3]],
    eave: 3.9, parapet: 4.3, wall: mats.plaster('#e09a86'), base: { y: 1.7, m: tilesAt('#d9824e', 0.22) }, plinth: { y: 0.45, c: '#6f6c6a', stone: true },
    bands: [{ y0: 3.7, y1: 3.9, c: '#efe2d8', p: 0.04 }],
    openings: [
      { kind: 'win', s: 1.6, w: 0.85, y0: 1.0, h: 1.2, col: '#f2f2ee', frame: { c: '#efe2d8', w: 0.12 }, shutter: 0.8 },
      { kind: 'door', s: 3.9, w: 1.0, y0: 0.05, h: 2.5, col: '#ecece8', fill: 'bars', frame: { c: '#efe2d8', w: 0.12 } },
    ],
  });
  // the Vilas Violeta terrace (each house: a window and a door below, two windows above)
  const och = { c: '#e0a24a', w: 0.16, p: 0.03 };
  const vv: [P, P, P[], number][] = [
    [[-2702.4, 706], [-2695.5, 704.2], [[-2696.4, 700.5], [-2695.5, 704.2], [-2702.4, 706], [-2703.4, 702.3]], 6.4],
    [[-2704.2, 699.3], [-2697.3, 697.5], [[-2698.2, 693.8], [-2697.3, 697.5], [-2704.2, 699.3], [-2705.2, 695.6]], 6.7],
    [[-2730.3, 713.5], [-2723.4, 711.7], [[-2724.3, 708], [-2723.4, 711.7], [-2730.3, 713.5], [-2731.3, 709.8]], 6.6],
    [[-2733, 705.3], [-2726.1, 703.5], [[-2727.1, 699.8], [-2726.1, 703.5], [-2733, 705.3], [-2734, 701.6]], 6.6],
  ];
  for (const [a, b, ring, eave] of vv) {
    const gw = (s: number, y0: number): Opening => ({ kind: 'win', s, w: 1.3, y0, h: 1.1, col: '#2f6a46', fill: 'glass', cols: 2, rows: 1, frame: och });
    const h = house(cb, {
      a, b, ring, eave, wall: mats.plaster('#f8f8f6'), base: { y: 0.55, m: tilesAt('#c8683e', 0.2) }, cornice: '#f0e2b0',
      bands: [{ y0: 2.85, y1: 3.0, c: '#e8c94c', p: 0.03 }],
      openings: [gw(1.7, 1.0), { kind: 'door', s: 4.6, w: 0.9, y0: 0.05, h: 2.2, col: '#2f6a46', fill: 'panels', frame: och }, gw(1.7, 3.7), gw(5.0, 3.7)],
    });
    tileEave(cb, h.F, 7.1, h.g + eave, '#c25b3c', 0.9, 0.4);
  }
  // 198: the white block on its blue band
  house(cb, {
    a: [-2728.3, 730.4], b: [-2739.2, 733.5], ring: [[-2727, 735.6], [-2734.3, 737.7], [-2733.1, 742.5], [-2736.6, 743.6], [-2739.2, 733.5], [-2728.3, 730.4]],
    eave: 3.0, parapet: 3.3, wall: mats.plaster('#f8f8f6'), plinth: { y: 0.6, c: '#3a6ec4' }, openings: [],
  });
  // 201: the cottage
  const h01 = house(cb, {
    a: [-2752.6, 740.8], b: [-2763, 744], ring: [[-2763, 744], [-2752.6, 740.8], [-2750.1, 749], [-2760.5, 752.2]],
    eave: 3.4, wall: mats.plaster('#f8f8f6'), plinth: { y: 0.45, c: '#3a6ec4' },
    openings: [
      { kind: 'door2', s: 2.2, w: 2.2, y0: 0.05, h: 2.2, col: '#4a3326', fill: 'panels', frame: { c: '#4a3326', w: 0.08 } },
      { kind: 'door', s: 5.6, w: 0.85, y0: 0.05, h: 2.2, col: '#f2f2ee', fill: 'panels', frame: { c: '#7a4a2e', w: 0.1 } },
      { kind: 'win', s: 8.0, w: 1.0, y0: 1.0, h: 1.1, col: '#f2f2ee', frame: wf, shutter: 0.5 },
    ],
  });
  tileEave(cb, h01.F, 10.9, h01.g + 3.4, '#c25b3c', 1.0, 0.45);
  // 205: grey surrounds under a balustrade
  const gs = { c: '#7d8790', w: 0.16, p: 0.03 };
  const h05 = house(cb, {
    a: [-2768.3, 741.2], b: [-2776.1, 743.5], ring: [[-2776.1, 743.5], [-2768.3, 741.2], [-2766, 749.5], [-2770.2, 750.6], [-2768.9, 755.9], [-2772.6, 756.8]],
    eave: 3.2, wall: mats.plaster('#f4f4f2'), plinth: { y: 0.4, c: '#7d8790' }, bands: [{ y0: 3.05, y1: 3.25, c: '#7d8790', p: 0.05 }],
    openings: [
      { kind: 'win', s: 2.1, w: 0.95, y0: 1.0, h: 1.0, col: '#f2f2ee', fill: 'glass', cols: 2, rows: 1, frame: gs },
      { kind: 'door', s: 4.6, w: 0.85, y0: 0.05, h: 2.2, col: '#f6f6f3', fill: 'glass', cols: 1, rows: 4, frame: gs },
      { kind: 'win', s: 6.7, w: 0.95, y0: 1.0, h: 1.0, col: '#f2f2ee', fill: 'glass', cols: 2, rows: 1, frame: gs },
    ],
  });
  { const m = paintMat('#f6f5f0', 0.7, 0), F = h05.F, g = h05.g + 3.25;
    cb.box(m, F, 0, 8.1, -0.25, 0, g, g + 0.12); cb.box(m, F, 0, 8.1, -0.25, 0, g + 0.72, g + 0.84);
    for (let s = 0.15; s < 8.0; s += 0.22) cb.cyl(m, F, s, -0.12, 0.05, 0.05, g + 0.12, g + 0.72, 6); }
}

const mod: RefModule = {
  name: 'en125-t12',
  ids: [1300740849, 1031037754, 1031037753, 1031037755, 1031037756, 1031038198, 1031038201, 1031038205],
  build,
};
export default mod;
