// EN125 x -2460 .. -2560 (towards the Rosa Linda), from Street View from the road (data/sv-look en-b099..b107,
// 2026-05; reference only). s runs left to right as seen from the road.
//  - 1300740763 (south): a white cottage under a tile roof, white louvred windows, behind a white wall with a black rail.
//  - 1031037565 (south): white, two storeys: an office front below (a dark door, a shop window, a glazed door), black
//    framed windows upstairs behind a balcony of white balusters along the whole front.
//  - 1031037564 (south): white trimmed in blue the Algarve way: a brown round-headed door in a blue surround between two
//    windows, a balcony upstairs with a blue cross-pattern balustrade, blue-edged parapets.
//  - 375102321 (north): a pale blue cottage on a white plinth: a window, a white door under a fanlight, a window, white
//    louvred shutters folded open.
//  - 1300740829 (north): a cream two-storey house, salmon window surrounds, white louvres; a white wall with brick piers.
//  - 375102328 .. 375102332 (north): the row of narrow white houses trimmed in strong blue (corners, plinth, cornice,
//    window and door surrounds): white louvred windows, pale blue doors.
//  - 1300740912 (south): a plain white block with two white garage doors; the hotel's low sign wall in front.
import { paintMat } from './kit';
import type { CB, Fr, P } from './kit';
import type { RefModule } from './index';
import { house, mats, type Opening } from './facade';
import { gardenWall, tileEave, sign, panel, lineFrame } from './en125Kit';

const W = '#f4f3ef';

function build(cb: CB) {
  const wf = { c: '#eeeeea', w: 0.07 };
  const lv = (s: number, w = 0.9, col = '#f6f6f3', frame: Opening['frame'] = wf, y0 = 1.0): Opening => ({ kind: 'win', s, w, y0, h: 1.15, col, fill: 'louvres', frame });
  // 763
  const h63 = house(cb, {
    a: [-2463.8, 666.8], b: [-2475.5, 669.8], ring: [[-2475.5, 669.8], [-2463.8, 666.8], [-2460.8, 678.7], [-2472.5, 681.6]],
    eave: 3.4, wall: mats.plaster('#f6f6f3'), plinth: { y: 0.3, c: '#dedcd5' },
    openings: [lv(2.4), { kind: 'door', s: 5.0, w: 0.9, y0: 0.05, h: 2.2, col: '#f2f2ee', fill: 'panels', frame: wf }, lv(7.4), lv(10.0)],
  });
  tileEave(cb, h63.F, 12.1, h63.g + 3.4, '#c25b3c', 1.0, 0.45);
  gardenWall(cb, [-2461.0, 657.0], [-2476.5, 661.2], { h: 0.8, c: W, base: '#c9bfae', rail: 1.3, railC: '#1e1f21', gaps: [[6.0, 7.2, '#1e1f21']] });
  // 565: the office with the balcony
  const blk = { c: '#1e1f21', w: 0.06 };
  const h65 = house(cb, {
    a: [-2480.6, 665.4], b: [-2486.9, 667.3], ring: [[-2486.9, 667.3], [-2480.6, 665.4], [-2478.8, 670.4], [-2475.5, 669.8], [-2472.5, 681.6], [-2471.1, 686.4], [-2478.9, 688.4], [-2481.2, 679.2], [-2482.5, 679.4], [-2484.9, 672]],
    eave: 6.2, wall: mats.plaster('#f6f6f3'), plinth: { y: 0.3, c: '#dedcd5' }, cornice: '#efeeea', bands: [{ y0: 2.95, y1: 3.15, c: '#efeeea', p: 0.05 }],
    openings: [
      { kind: 'door', s: 0.8, w: 0.85, y0: 0.05, h: 2.2, col: '#2a2a2a', fill: 'panels', frame: blk },
      { kind: 'win', s: 2.9, w: 1.8, y0: 0.6, h: 1.8, col: '#2c3136', fill: 'glass', cols: 2, rows: 1, frame: blk },
      { kind: 'door', s: 5.2, w: 1.2, y0: 0.05, h: 2.3, col: '#2c3136', fill: 'glass', cols: 2, rows: 1, frame: blk },
      { kind: 'french', s: 1.8, w: 1.4, y0: 3.3, h: 2.1, col: '#1e1f21', fill: 'glass', cols: 2, rows: 1, frame: blk },
      { kind: 'french', s: 4.6, w: 1.4, y0: 3.3, h: 2.1, col: '#1e1f21', fill: 'glass', cols: 2, rows: 1, frame: blk },
    ],
  });
  bal(cb, h65.F, h65.g + 3.2, 0.2, 6.4, 0.9);
  // 564: the blue-trimmed Algarve house
  const B = '#2a52b8', bf = { c: B, w: 0.15, p: 0.03 };
  const h64 = house(cb, {
    a: [-2490, 666.1], b: [-2498, 670.2], ring: [[-2499.4, 667.4], [-2498, 670.2], [-2490, 666.1], [-2485.2, 675.5], [-2491.4, 678.7], [-2493.6, 674.3], [-2499.1, 677.1], [-2503.1, 669.3]],
    eave: 6.0, parapet: 6.6, wall: mats.plaster('#f7f7f5'), plinth: { y: 0.35, c: B }, bands: [{ y0: 2.9, y1: 3.1, c: B, p: 0.04 }, { y0: 6.0, y1: 6.15, c: B, p: 0.04 }],
    openings: [
      { kind: 'win', s: 2.0, w: 0.9, y0: 1.0, h: 1.2, col: '#f2f2ee', fill: 'glass', cols: 2, rows: 2, frame: bf },
      { kind: 'door', s: 4.5, w: 1.0, y0: 0.05, h: 2.4, col: '#8a5a2e', fill: 'panels', frame: bf, arch: 0.35 },
      { kind: 'win', s: 6.9, w: 0.9, y0: 1.0, h: 1.2, col: '#f2f2ee', fill: 'glass', cols: 2, rows: 2, frame: bf },
      { kind: 'french', s: 3.2, w: 1.0, y0: 3.3, h: 2.1, col: '#c46a2e', fill: 'louvres', frame: bf },
      { kind: 'french', s: 5.8, w: 1.0, y0: 3.3, h: 2.1, col: '#c46a2e', fill: 'louvres', frame: bf },
    ],
  });
  { const m = paintMat(B, 0.6, 0), F = h64.F, g = h64.g;
    cb.box(paintMat('#f7f7f5', 0.8, 0), F, 1.4, 8.6, 0, 0.9, g + 3.0, g + 3.15); cb.solid(F, 1.4, 8.6, 0, 0.9, g + 3.0, g + 4.1);
    cb.box(m, F, 1.4, 8.6, 0.85, 0.9, g + 3.15, g + 3.25); cb.box(m, F, 1.4, 8.6, 0.85, 0.9, g + 3.95, g + 4.05);
    for (let s = 1.5; s < 8.5; s += 0.5) { cb.box(m, F, s, s + 0.05, 0.86, 0.89, g + 3.25, g + 3.95); }
    for (const s of [0, 8.75]) cb.box(m, F, s, s + 0.25, 0, 0.05, g, g + 6.6); }
  // 321: the pale blue cottage
  const h21 = house(cb, {
    a: [-2480.6, 648.3], b: [-2472, 645.6], ring: [[-2473.5, 641], [-2472, 645.6], [-2480.6, 648.3], [-2482.1, 643.7]],
    eave: 3.1, wall: mats.plaster('#bccde2'), plinth: { y: 0.4, c: '#f2f2ee' }, cornice: '#f2f2ee',
    openings: [
      { kind: 'win', s: 3.9, w: 0.95, y0: 1.0, h: 1.1, col: '#4a4d50', fill: 'glass', cols: 2, rows: 1, frame: { c: '#f2f2ee', w: 0.12 } },
      { kind: 'door', s: 6.0, w: 0.85, y0: 0.05, h: 2.3, col: '#f6f6f3', fill: 'panels', frame: { c: '#f2f2ee', w: 0.12 }, arch: 0.2 },
      { kind: 'win', s: 7.8, w: 0.95, y0: 1.0, h: 1.1, col: '#4a4d50', fill: 'glass', cols: 2, rows: 1, frame: { c: '#f2f2ee', w: 0.12 } },
    ],
  });
  for (const s of [3.9, 7.8]) for (const d of [-0.72, 0.72]) cb.box(paintMat('#f6f6f3', 0.6, 0), h21.F, s + d - 0.24, s + d + 0.24, 0.02, 0.06, h21.g + 1.0, h21.g + 2.1);   // shutters folded open
  tileEave(cb, h21.F, 9.0, h21.g + 3.1, '#c25b3c', 1.0, 0.45);
  // 829: the cream house
  const sal = { c: '#e39a82', w: 0.14, p: 0.03 };
  house(cb, {
    a: [-2496.1, 648.1], b: [-2489.6, 645.6], ring: [[-2492.5, 638.3], [-2491.5, 640.8], [-2488.2, 639.5], [-2486, 645.1], [-2489.3, 646.4], [-2489.6, 645.6], [-2496.1, 648.1], [-2497.5, 644.5], [-2499, 640.9]],
    eave: 5.7, wall: mats.plaster('#efe1b8'), plinth: { y: 0.3, c: '#d9c79a' }, cornice: '#f4ecd6',
    openings: [lv(1.6, 0.9, '#f6f6f3', sal), { kind: 'door', s: 3.8, w: 0.9, y0: 0.05, h: 2.2, col: '#f2f2ee', fill: 'panels', frame: sal }, lv(5.6, 0.9, '#f6f6f3', sal),
      lv(1.6, 0.9, '#f6f6f3', sal, 3.7), lv(4.6, 0.9, '#f6f6f3', sal, 3.7)],
  });
  gardenWall(cb, [-2495.4, 650.0], [-2488.9, 647.5], { h: 1.0, c: W, base: '#b8664a', gaps: [[2.8, 4.0, '#f2f2ee']] });
  // 328..332: the blue-trimmed row (south gable fronts, s from the west)
  const BB = '#2347c0', bb = { c: BB, w: 0.16, p: 0.03 };
  const row: [P, P, P[], number][] = [
    [[-2536.8, 664.2], [-2533.3, 663], [[-2533.3, 663], [-2536.8, 664.2], [-2540.2, 654.8], [-2537.9, 654], [-2536.6, 653.5]], 5.2],
    [[-2533.3, 663], [-2529.4, 661.6], [[-2529.4, 661.6], [-2533.3, 663], [-2536.6, 653.5], [-2537.9, 654], [-2538.6, 651.8], [-2533.8, 650]], 4.5],
    [[-2529.4, 661.6], [-2524.8, 660], [[-2529.4, 661.6], [-2533.8, 650], [-2529.8, 648.5], [-2526.8, 654.8], [-2524.8, 660]], 5.0],
    [[-2524.8, 660], [-2519.2, 658.2], [[-2519.2, 658.2], [-2524.8, 660], [-2526.8, 654.8], [-2522.9, 653.4], [-2521.3, 652.9]], 6.0],
    [[-2519.2, 658.2], [-2513, 656.2], [[-2519.2, 658.2], [-2521.3, 652.9], [-2515.1, 650.7], [-2513, 656.2]], 6.0],
  ];
  for (const [a, b, ring, eave] of row) {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]), two = eave >= 5.5;
    const h = house(cb, {
      a, b, ring, eave, parapet: eave + 0.3, wall: mats.plaster('#f8f8f6'), plinth: { y: 0.4, c: BB }, bands: [{ y0: eave - 0.25, y1: eave, c: BB, p: 0.03 }],
      openings: [lv(L * 0.3, 0.8, '#f6f6f3', bb), { kind: 'door', s: L * 0.72, w: 0.8, y0: 0.05, h: 2.2, col: '#a9c7e3', fill: 'glass', cols: 1, rows: 3, frame: bb },
        ...(two ? [lv(L * 0.5, 0.8, '#f6f6f3', bb, 3.6)] : [])],
    });
    for (const s of [0, L - 0.2]) cb.box(paintMat(BB, 0.6, 0), h.F, s, s + 0.2, 0, 0.05, h.g, h.g + eave + 0.3);
  }
  // 912: the white garage block, and the hotel's sign wall
  house(cb, {
    a: [-2542.5, 685.8], b: [-2549.5, 686.8], ring: [[-2542.5, 685.8], [-2541.2, 689.4], [-2544.1, 690.7], [-2547.8, 692.7], [-2549.5, 686.8]],
    eave: 3.2, parapet: 3.5, wall: mats.plaster('#f8f8f6'),
    openings: [
      { kind: 'door2', s: 2.0, w: 2.4, y0: 0.05, h: 2.3, col: '#f2f2ee', fill: 'panels', frame: wf },
      { kind: 'door2', s: 5.2, w: 2.4, y0: 0.05, h: 2.3, col: '#f2f2ee', fill: 'panels', frame: wf },
    ],
  });
  { const a: P = [-2534.5, 677.0], b: P = [-2541.0, 678.8];
    gardenWall(cb, a, b, { h: 0.9, c: W, t: 0.3 });
    const g = Math.min(cb.ground(a), cb.ground(b)), { F: fr } = lineFrame(a, b);
    sign(cb, fr, g, 3.4, 0.15, 3.0, 0.6, panel('#f4f3ef', [{ t: 'HOTEL', c: '#2a3a4a', s: 0.3 }, { t: 'QUINTA DA ROSA LINDA', c: '#2a3a4a', s: 0.4 }], 1024, 200), 0.17); }
}

function bal(cb: CB, F: Fr, y: number, s0: number, s1: number, d: number) {
  const m = paintMat('#f6f5f0', 0.7, 0);
  cb.box(m, F, s0, s1, 0, d, y - 0.18, y); cb.solid(F, s0, s1, 0, d, y - 0.18, y + 1.0);
  cb.box(m, F, s0, s1, d - 0.14, d, y + 0.85, y + 0.97);
  for (let s = s0 + 0.1; s < s1 - 0.05; s += 0.2) cb.cyl(m, F, s, d - 0.07, 0.05, 0.05, y, y + 0.85, 6);
}

const mod: RefModule = {
  name: 'en125-t10',
  ids: [1300740763, 1031037565, 1031037564, 375102321, 1300740829, 375102328, 375102329, 375102330, 375102331, 375102332, 1300740912],
  build,
};
export default mod;
