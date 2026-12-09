// EN125 x -2560 .. -2660 (the Rosa Linda stretch), from Street View from the road (data/sv-look en-b108..b117,
// 2026-05; reference only). s runs left to right as seen from the road.
//  - 1031037566 (south): an old cottage, the whitewash flaking to ochre, ochre surrounds: a blue door, two windows
//    behind grilles, another blue door; a green-painted wall with a white door to its west.
//  - 1031037568 (north): a cottage faced in beige textured tiles on a granite plinth: a white door, a brown louvred
//    window.
//  - 1300740916 (north): white, two storeys on a stone-slip plinth: a small window and a green garage door below,
//    green shutters and a small black-railed balcony upstairs.
//  - 1031037567 (south): mint green trimmed in white under a white balustraded parapet with green panels: a window, a
//    white door under a fanlight, a window.
//  - 990293572 (north): the guesthouse: white below under a tile canopy, the upper floor faced in brick with glass
//    balconies; a paved front garden with shrubs and two white statues behind a low wall.
//  - 1300740839 (north): being built: a bare concrete frame on its props, behind green mesh.
//  - 1031037570 (north): a white cottage with brown trim, stone corner piers.
//  - 1300740899 (north): gone: an empty lot behind a sagging wire fence under a rusted sign frame.
import { paintMat } from './kit';
import type { CB, P } from './kit';
import type { RefModule } from './index';
import { house, mats } from './facade';
import { gardenWall, tileEave, lineFrame , tilesAt } from './en125Kit';


function build(cb: CB) {
  const wf = { c: '#eeeeea', w: 0.07 };
  // 566
  const och = { c: '#d9a44a', w: 0.14, p: 0.02 }, blue = '#8fb3cf';
  const h66 = house(cb, {
    a: [-2563.4, 685.2], b: [-2571.9, 687.6], ring: [[-2563.4, 685.2], [-2561.8, 692.5], [-2557.4, 691.8], [-2555.4, 695.9], [-2568.9, 699.7], [-2571.9, 687.6]],
    eave: 3.0, wall: mats.plaster('#e9dcc0'), plinth: { y: 0.35, c: '#c9b48a' },
    openings: [
      { kind: 'door', s: 2.0, w: 0.85, y0: 0.05, h: 2.1, col: blue, fill: 'panels', frame: och },
      { kind: 'win', s: 4.2, w: 0.85, y0: 1.0, h: 1.0, col: '#3a3a3a', fill: 'bars', frame: och },
      { kind: 'win', s: 5.9, w: 0.85, y0: 1.0, h: 1.0, col: '#3a3a3a', fill: 'bars', frame: och },
      { kind: 'door', s: 7.4, w: 0.85, y0: 0.05, h: 2.1, col: blue, fill: 'bars', frame: och },
    ],
  });
  tileEave(cb, h66.F, 8.8, h66.g + 3.0, '#a8664e', 1.0, 0.45);
  gardenWall(cb, [-2571.9, 687.6], [-2575.2, 688.5], { h: 2.4, c: '#8fb59a', gaps: [[2.0, 2.8, '#f2f2ee']] });
  // 568
  const h68 = house(cb, {
    a: [-2576.2, 674.1], b: [-2562.1, 669.4], ring: [[-2562.1, 669.4], [-2576.2, 674.1], [-2580.4, 663.9], [-2576.7, 662.4], [-2575.7, 664.8], [-2568.4, 662.8]],
    eave: 3.0, parapet: 3.3, wall: tilesAt('#d8cdbd', 0.25), plinth: { y: 0.5, c: '#8f8c88', stone: true },
    openings: [
      { kind: 'door', s: 1.7, w: 0.85, y0: 0.05, h: 2.2, col: '#f2f2ee', fill: 'glass', cols: 1, rows: 4, frame: wf },
      { kind: 'win', s: 3.8, w: 0.9, y0: 1.0, h: 1.1, col: '#5a3a28', fill: 'louvres', frame: wf },
      { kind: 'win', s: 9.0, w: 0.9, y0: 1.0, h: 1.1, col: '#5a3a28', fill: 'louvres', frame: wf },
    ],
  });
  void h68;
  // 916
  const gr = '#2f6a46';
  house(cb, {
    a: [-2586.3, 672.2], b: [-2579.9, 670.5], ring: [[-2588.2, 665.3], [-2581.7, 663.6], [-2579.9, 670.5], [-2586.3, 672.2]],
    eave: 6.7, wall: mats.plaster('#f6f6f3'), base: { y: 0.6, m: paintMat('#a8684a', 0.9, 0) }, cornice: '#efeeea',
    openings: [
      { kind: 'win', s: 1.0, w: 0.9, y0: 1.0, h: 0.7, col: '#2c2c2c', fill: 'glass', frame: wf },
      { kind: 'door2', s: 3.7, w: 2.4, y0: 0.05, h: 2.4, col: gr, fill: 'panels', frame: wf },
      { kind: 'door', s: 5.8, w: 0.8, y0: 0.05, h: 2.2, col: '#f2f2ee', fill: 'panels', frame: wf },
      { kind: 'win', s: 1.4, w: 1.0, y0: 3.7, h: 1.2, col: gr, fill: 'louvres', frame: { c: '#e3c25d', w: 0.1 } },
      { kind: 'french', s: 4.2, w: 1.0, y0: 3.2, h: 2.1, col: gr, fill: 'louvres', frame: { c: '#e3c25d', w: 0.1 } },
    ],
    balconies: [{ s0: 3.3, s1: 5.1, y: 3.15, d: 0.4, rail: '#1e1f21' }],
  });
  // 567: the mint house with the balustraded parapet
  const mint = '#93b79a';
  const h67 = house(cb, {
    a: [-2581, 690], b: [-2588.7, 692], ring: [[-2581, 690], [-2579.9, 693.8], [-2588.2, 696.3], [-2588.7, 692]],
    eave: 3.5, parapet: 3.7, wall: mats.plaster(mint), plinth: { y: 0.3, c: '#7a9a80' }, bands: [{ y0: 3.3, y1: 3.5, c: '#f4f3ee', p: 0.05 }],
    openings: [
      { kind: 'win', s: 1.6, w: 1.0, y0: 1.0, h: 1.15, col: '#f2f2ee', fill: 'glass', cols: 2, rows: 2, frame: { c: '#f4f3ee', w: 0.14 } },
      { kind: 'door', s: 3.9, w: 0.85, y0: 0.05, h: 2.3, col: '#f2f2ee', fill: 'glass', cols: 1, rows: 3, frame: { c: '#f4f3ee', w: 0.14 }, arch: 0.3 },
      { kind: 'win', s: 6.1, w: 1.0, y0: 1.0, h: 1.15, col: '#f2f2ee', fill: 'glass', cols: 2, rows: 2, frame: { c: '#f4f3ee', w: 0.14 } },
    ],
  });
  { const m = paintMat('#f4f3ee', 0.8, 0), F = h67.F, g = h67.g;
    for (const s of [0, 7.75]) cb.box(m, F, s, s + 0.25, 0, 0.06, g, g + 4.6);
    cb.box(m, F, 0, 8.0, -0.15, 0.05, g + 4.45, g + 4.6);
    for (let s = 0.4; s < 7.7; s += 0.3) cb.cyl(m, F, s, -0.05, 0.06, 0.06, g + 3.7, g + 4.45, 6); }
  // 572: the guesthouse
  const brick = tilesAt('#9a5a45', 0.12);
  const h72 = house(cb, {
    a: [-2595, 676], b: [-2586, 673.5], ring: [[-2589.1, 662.4], [-2588.2, 665.3], [-2586.3, 672.2], [-2586, 673.5], [-2595, 676], [-2598.1, 664.9]],
    eave: 7.7, wall: brick, base: { y: 3.2, m: mats.plaster('#f6f6f3') }, cornice: '#efeeea',
    openings: [
      { kind: 'win', s: 1.6, w: 1.2, y0: 0.9, h: 1.2, col: '#3a3d40', fill: 'glass', cols: 2, rows: 1, frame: wf },
      { kind: 'win', s: 4.2, w: 1.6, y0: 0.9, h: 1.2, col: '#3a3d40', fill: 'glass', cols: 2, rows: 1, frame: wf },
      { kind: 'win', s: 6.4, w: 1.2, y0: 0.9, h: 1.2, col: '#3a3d40', fill: 'glass', cols: 2, rows: 1, frame: wf },
      { kind: 'door', s: 8.3, w: 0.9, y0: 0.05, h: 2.2, col: '#3a3d40', fill: 'glass', cols: 1, rows: 3, frame: wf },
      { kind: 'french', s: 2.4, w: 1.4, y0: 3.7, h: 2.1, col: '#2c3136', fill: 'glass', cols: 2, rows: 1, frame: wf },
      { kind: 'french', s: 7.0, w: 1.4, y0: 3.7, h: 2.1, col: '#2c3136', fill: 'glass', cols: 2, rows: 1, frame: wf },
    ],
    balconies: [{ s0: 0.3, s1: 4.3, y: 3.65, d: 1.0, glass: true }, { s0: 5.0, s1: 9.0, y: 3.65, d: 1.0, glass: true }],
  });
  tileEave(cb, h72.F, 9.3, h72.g + 3.25, '#c25b3c', 0.9, 0.35);
  gardenWall(cb, [-2596.6, 681.0], [-2585.0, 677.8], { h: 0.5, c: '#c9b8a2', cap: '#e8e1d4' });
  for (const s of [2.4, 7.0]) { const { F } = lineFrame([-2596.6, 681.0], [-2585.0, 677.8]); const m = paintMat('#f3f1ea', 0.6, 0), g = cb.ground([-2591, 679]);
    cb.cyl(m, F, s, -1.5, 0.25, 0.3, g, g + 0.5, 10); cb.cyl(m, F, s, -1.5, 0.12, 0.18, g + 0.5, g + 1.6, 8); cb.cyl(m, F, s, -1.5, 0.12, 0.0, g + 1.6, g + 1.85, 8); }
  // 839: the concrete frame being built
  { const ring: P[] = [[-2611, 664.9], [-2613.2, 665.7], [-2611.1, 671.4], [-2616.7, 673.4], [-2619.7, 665.4], [-2616.1, 664.1], [-2617.6, 660.3], [-2613.3, 658.7]];
    const { F, L } = lineFrame([-2616.7, 673.4], [-2611.1, 671.4]), g = Math.min(...ring.map((p) => cb.ground(p)));
    const con = paintMat('#a9a6a0', 0.95, 0), prop = paintMat('#8a5a32', 0.9, 0), D = 12;
    for (const y of [3.0, 6.0]) { cb.box(con, F, -0.2, L + 0.6, -D, 0, g + y, g + y + 0.22); cb.solid(F, -0.2, L + 0.6, -D, 0, g + y, g + y + 0.22); }
    for (const s of [0, L / 2, L]) for (const o of [0, -D / 2, -D]) { cb.box(con, F, s - 0.15, s + 0.15, o - 0.15, o + 0.15, g, g + 6.0); cb.solid(F, s - 0.15, s + 0.15, o - 0.15, o + 0.15, g, g + 6.0); }
    for (let s = 0.4; s < L; s += 0.7) for (let o = -0.4; o > -D; o -= 1.4) cb.box(prop, F, s - 0.04, s + 0.04, o - 0.04, o + 0.04, g, g + 3.0);
    gardenWall(cb, [-2618.6, 676.8], [-2609.2, 674.2], { h: 0.05, c: '#555', rail: 1.9, screen: '#2f4a3a' }); }
  // 570
  const h70 = house(cb, {
    a: [-2635.8, 691.3], b: [-2627.6, 688.9], ring: [[-2627.6, 688.9], [-2635.8, 691.3], [-2638.1, 683.6], [-2629.9, 681.2]],
    eave: 3.7, wall: mats.plaster('#f7f7f5'), plinth: { y: 0.3, c: '#9a5a35' }, bands: [{ y0: 3.5, y1: 3.7, c: '#9a5a35', p: 0.03 }],
    openings: [{ kind: 'win', s: 6.6, w: 0.9, y0: 1.0, h: 1.15, col: '#9a5a35', frame: { c: '#9a5a35', w: 0.1 }, shutter: 0.5 }],
  });
  for (const s of [7.9]) cb.box(paintMat('#b89a80', 0.9, 0), h70.F, s, s + 0.6, 0, 0.5, h70.g, h70.g + 1.9);
  // 899: the empty lot's fence and the rusted sign frame
  { const { F, L } = lineFrame([-2655.5, 698.2], [-2644.5, 695.2]), g = cb.ground([-2650, 697]);
    const post = paintMat('#6f7275', 0.6, 0.4), rust = paintMat('#8a4a2a', 0.85, 0.2), wire = paintMat('#7c7f80', 0.5, 0.5);
    for (let s = 0; s <= L; s += 2.5) cb.box(post, F, s - 0.03, s + 0.03, -0.03, 0.03, g, g + 1.6);
    for (const y of [0.5, 1.0, 1.5]) cb.box(wire, F, 0, L, -0.01, 0.01, g + y, g + y + 0.015);
    for (const s of [1.0, 9.5]) cb.box(post, F, s - 0.06, s + 0.06, -0.06, 0.06, g, g + 3.6);
    cb.box(rust, F, 0.6, 10.2, -0.05, 0.05, g + 2.9, g + 3.6); }
}

const mod: RefModule = {
  name: 'en125-t11',
  ids: [1031037566, 1031037568, 1300740916, 1031037567, 990293572, 1300740839, 1031037570, 1300740899],
  build,
};
export default mod;
