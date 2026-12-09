// EN125 x -2765 .. -2850 (Chave d'Ouro to the start of the Monte Gordo run-in), from Street View from the road
// (data/sv-look en-b126..b135, 2026-05; reference only). s runs left to right as seen from the road.
//  - 1300740868 (north, beside Café Chave d'Ouro): cream, two storeys, trimmed in salmon with a moulded frieze between
//    the floors: a round-headed door and green-shuttered windows below, green shutters and an iron balcony above; a low
//    white wall with a scrolled black railing and gate in front.
//  - 1031038265 (south): a white wall at the pavement with a wide brown garage gate.
//  - 1031038545 (north): a cream two-storey villa, green shutters, an Algarve chimney, behind a wall faced in brick slips
//    carrying a dark green railing, a green gate, bougainvillea.
//  - 1031038553 / 1031038552 (north): white cottages trimmed in yellow, green-framed windows, under tile roofs, behind
//    white walls with green railings (one curving round the corner).
//  - 564115853 (north): a cream two-storey house behind a grey sliding gate and grey panel fence on a cream wall.
import { paintMat } from './kit';
import type { CB } from './kit';
import type { RefModule } from './index';
import { house, mats } from './facade';
import { gardenWall, tileEave } from './en125Kit';

const W = '#f4f3ef', GR = '#2f6a46';

function build(cb: CB) {
  const wf = { c: '#eeeeea', w: 0.07 };
  // 868: the ornate cream house
  const sal = '#e5a48a', sf = { c: sal, w: 0.16, p: 0.03 };
  const h68 = house(cb, {
    a: [-2776.1, 726.6], b: [-2768.6, 724], ring: [[-2779.6, 716.6], [-2775.3, 715], [-2772.1, 713.9], [-2770.3, 719.3], [-2768.6, 724], [-2776.1, 726.6]],
    eave: 6.0, wall: mats.plaster('#f3e7d0'), plinth: { y: 0.35, c: '#dccdb0' }, cornice: '#f6eee0',
    bands: [{ y0: 2.75, y1: 3.25, c: '#f1c9b4', p: 0.04 }],
    openings: [
      { kind: 'door', s: 1.6, w: 0.95, y0: 0.05, h: 2.35, col: '#f6f6f3', fill: 'glass', cols: 1, rows: 3, frame: sf, arch: 0.3 },
      { kind: 'win', s: 4.8, w: 1.1, y0: 0.95, h: 1.2, col: GR, fill: 'louvres', frame: sf, arch: 0.2 },
      { kind: 'french', s: 1.6, w: 1.0, y0: 3.4, h: 2.0, col: GR, fill: 'louvres', frame: sf },
      { kind: 'win', s: 4.8, w: 1.1, y0: 3.8, h: 1.2, col: GR, fill: 'louvres', frame: sf },
    ],
    balconies: [{ s0: 0.9, s1: 2.3, y: 3.35, d: 0.45, rail: '#1e1f21', edge: '#f6eee0' }],
  });
  for (let s = 0.5; s < 7.4; s += 0.7) cb.box(paintMat(sal, 0.7, 0), h68.F, s, s + 0.4, 0.04, 0.07, h68.g + 2.85, h68.g + 3.15);   // the frieze reliefs
  tileEave(cb, h68.F, 7.9, h68.g + 6.0, '#c25b3c', 0.9, 0.45);
  gardenWall(cb, [-2779.3, 731.8], [-2769.3, 729.0], { h: 0.7, c: W, rail: 1.45, railC: '#1e1f21', gaps: [[2.6, 3.6, '#1e1f21']] });
  // 265: the wall with the brown garage gate (south)
  gardenWall(cb, [-2783.5, 752.2], [-2789.8, 754.2], { h: 2.2, c: '#f6f6f3', gaps: [[1.2, 5.0, '#7a4a2e', 'solid']] });
  // 545: the villa behind its brick-slip wall
  const h45 = house(cb, {
    a: [-2791.1, 723.9], b: [-2783.7, 721.8], ring: [[-2787.3, 711.4], [-2783.7, 721.8], [-2791.1, 723.9], [-2792.3, 721.4], [-2795.3, 722.3], [-2797.8, 715.4]],
    eave: 4.5, wall: mats.plaster('#f1e3c2'), plinth: { y: 0.35, c: '#d9c49a' }, cornice: '#f6efdc',
    openings: [
      { kind: 'door', s: 2.0, w: 0.95, y0: 0.05, h: 2.3, col: GR, fill: 'glass', cols: 1, rows: 3, frame: wf, arch: 0.3 },
      { kind: 'win', s: 4.6, w: 1.1, y0: 1.0, h: 1.2, col: GR, fill: 'louvres', frame: wf },
      { kind: 'win', s: 3.4, w: 1.1, y0: 3.6, h: 0.8, col: GR, fill: 'louvres', frame: wf },
    ],
  });
  tileEave(cb, h45.F, 7.7, h45.g + 4.5, '#c25b3c', 1.0, 0.5);
  gardenWall(cb, [-2797.5, 736.8], [-2784.3, 733.2], { h: 0.8, c: '#b8664a', cap: '#d9b49a', rail: 1.6, railC: '#1f4a35', gaps: [[3.6, 4.7, GR]] });
  // 553 / 552: the yellow-trimmed cottages behind their green railings
  const yf = { c: '#e3b84a', w: 0.14, p: 0.02 };
  const h53 = house(cb, {
    a: [-2814.1, 737.6], b: [-2811.1, 736.7], ring: [[-2815.4, 725.7], [-2812.1, 734.2], [-2811.1, 736.7], [-2814.1, 737.6], [-2816.6, 731.2], [-2818.3, 726.5]],
    eave: 3.0, wall: mats.plaster('#f8f8f6'), plinth: { y: 0.35, c: '#e3b84a' },
    openings: [{ kind: 'win', s: 1.5, w: 0.95, y0: 1.0, h: 1.1, col: GR, fill: 'glass', cols: 2, rows: 2, frame: yf }],
  });
  tileEave(cb, h53.F, 3.1, h53.g + 3.0, '#c25b3c', 1.0, 0.45);
  const h52 = house(cb, {
    a: [-2822.3, 742], b: [-2816.4, 739.8], ring: [[-2816.6, 731.2], [-2819.2, 732.1], [-2816.4, 739.8], [-2822.3, 742], [-2826.8, 729.5], [-2818.3, 726.5]],
    eave: 2.9, wall: mats.plaster('#f8f8f6'), plinth: { y: 0.35, c: '#e3b84a' }, bands: [{ y0: 2.7, y1: 2.9, c: '#e3b84a', p: 0.02 }],
    openings: [
      { kind: 'win', s: 1.4, w: 0.9, y0: 1.0, h: 1.1, col: GR, fill: 'glass', cols: 2, rows: 2, frame: yf },
      { kind: 'door', s: 3.4, w: 0.85, y0: 0.05, h: 2.2, col: GR, fill: 'panels', frame: yf },
      { kind: 'win', s: 5.0, w: 0.9, y0: 1.0, h: 1.1, col: GR, fill: 'glass', cols: 2, rows: 2, frame: yf },
    ],
  });
  tileEave(cb, h52.F, 6.3, h52.g + 2.9, '#c25b3c', 1.0, 0.45);
  gardenWall(cb, [-2816.0, 741.0], [-2809.3, 739.2], { h: 0.6, c: W, rail: 1.4, railC: GR });
  gardenWall(cb, [-2827.3, 744.8], [-2816.0, 741.0], { h: 0.6, c: W, rail: 1.4, railC: GR, gaps: [[5.0, 6.0, GR]] });
  // 853: the grey gate and fence
  const h853 = house(cb, {
    a: [-2843.3, 741.1], b: [-2836, 739], ring: [[-2846.8, 728.9], [-2839.6, 726.7], [-2836, 739], [-2843.3, 741.1]],
    eave: 7.4, wall: mats.plaster('#f3e8cf'), plinth: { y: 0.3, c: '#dccdb0' }, cornice: '#f6efdc', bands: [{ y0: 3.0, y1: 3.2, c: '#f6efdc', p: 0.05 }],
    openings: [
      { kind: 'door', s: 1.8, w: 0.95, y0: 0.05, h: 2.3, col: '#f6f6f3', fill: 'glass', cols: 1, rows: 3, frame: wf },
      { kind: 'win', s: 4.8, w: 1.4, y0: 0.9, h: 1.3, col: '#f6f6f3', fill: 'louvres', frame: wf },
      { kind: 'french', s: 2.4, w: 1.2, y0: 3.3, h: 2.1, col: '#f6f6f3', fill: 'louvres', frame: wf },
      { kind: 'win', s: 5.2, w: 1.1, y0: 3.9, h: 1.2, col: '#f6f6f3', fill: 'louvres', frame: wf },
    ],
    balconies: [{ s0: 1.0, s1: 6.6, y: 3.25, d: 0.9, rail: '#f2f2ee', edge: '#f6efdc' }],
  });
  tileEave(cb, h853.F, 7.6, h853.g + 7.4, '#c25b3c', 0.9, 0.5);
  gardenWall(cb, [-2847.3, 750.2], [-2835.3, 747.0], { h: 0.4, c: '#f3e8cf', rail: 2.0, screen: '#4a4f54', gaps: [[0.6, 5.0, '#4a4f54']] });
}

const mod: RefModule = {
  name: 'en125-t13',
  ids: [1300740868, 1031038265, 1031038545, 1031038553, 1031038552, 564115853],
  build,
};
export default mod;
