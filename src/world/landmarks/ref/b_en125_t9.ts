// EN125 x -2312 .. -2460 (either side of the Centrauto roundabout), from Street View from the road (data/sv-look
// en-b090..b098, 2026-05; reference only). s runs left to right as seen from the road.
//  - 375094310 / 375094309 / 375094308 (south): white cottages under tile gables behind a white wall carrying a green
//    railing, green gates; 310 is the white garage block with its white door, 309 has two small round-headed windows and
//    two dark round-headed doors; an older stretch of wall with ochre lattice blocks and a green gate by 308.
//  - 375094307 (north): a white cottage trimmed in blue behind a wire fence on stone piers.
//  - 375102315 / 375102316 / 375102317 (north): one long white front trimmed in salmon (plinth, corner pilasters,
//    cornice band, window and door surrounds): round-headed brown doors and windows, a roller door at its east end.
//  - 1031037560 (south): a long white gable-roofed building with blind arches outlined in yellow, behind a black
//    railing on a stone-slab wall, green gates.
//  - 1031037562 (south): the yellow house at the back of the pavement, half covered in a creeper.
import { paintMat } from './kit';
import type { CB } from './kit';
import type { RefModule } from './index';
import { house, mats, type Opening } from './facade';
import { gardenWall, tileEave } from './en125Kit';

const W = '#f4f3ef', GR = '#2f6a46';

function build(cb: CB) {
  const wf = { c: '#eeeeea', w: 0.07 };
  // south cottages
  const h10 = house(cb, {
    a: [-2318.9, 619.5], b: [-2324.9, 622.3], ring: [[-2318.9, 619.5], [-2318.1, 625.8], [-2322.5, 627.8], [-2324.9, 622.3]],
    eave: 2.7, wall: mats.plaster('#f6f6f3'), plinth: { y: 0.25, c: '#dedcd5' },
    openings: [{ kind: 'door2', s: 3.3, w: 2.4, y0: 0.05, h: 2.2, col: '#f2f2ee', fill: 'panels', frame: wf }],
  });
  tileEave(cb, h10.F, 6.6, h10.g + 2.7, '#c25b3c', 1.0, 0.4);
  const dk = '#4a3326';
  const h09 = house(cb, {
    a: [-2333.4, 624.7], b: [-2341.4, 628.4], ring: [[-2341.4, 628.4], [-2333.4, 624.7], [-2330.2, 631.4], [-2338.3, 635]],
    eave: 3.4, wall: mats.plaster('#f6f6f3'), plinth: { y: 0.3, c: '#dedcd5' },
    openings: [
      { kind: 'win', s: 1.5, w: 0.8, y0: 1.0, h: 1.0, col: '#f2f2ee', frame: wf, shutter: 0.5 },
      { kind: 'door', s: 4.6, w: 0.85, y0: 0.05, h: 2.3, col: dk, fill: 'panels', frame: wf, arch: 0.3 },
      { kind: 'win', s: 5.8, w: 0.55, y0: 1.2, h: 1.0, col: dk, fill: 'glass', frame: wf, arch: 0.25 },
      { kind: 'door', s: 7.0, w: 0.85, y0: 0.05, h: 2.3, col: dk, fill: 'panels', frame: wf, arch: 0.3 },
      { kind: 'win', s: 8.0, w: 0.5, y0: 1.2, h: 1.0, col: dk, fill: 'glass', frame: wf, arch: 0.25 },
    ],
  });
  tileEave(cb, h09.F, 8.8, h09.g + 3.4, '#c25b3c', 1.0, 0.45);
  const h08 = house(cb, {
    a: [-2342.3, 626.5], b: [-2347.1, 628.9], ring: [[-2342.3, 626.5], [-2341.4, 628.4], [-2338.3, 635], [-2338, 635.7], [-2342.6, 637.9], [-2347.1, 628.9]],
    eave: 2.7, wall: mats.plaster('#f6f6f3'), plinth: { y: 0.25, c: '#dedcd5' },
    openings: [{ kind: 'win', s: 2.6, w: 0.9, y0: 1.0, h: 1.0, col: '#f2f2ee', frame: wf, shutter: 0.4 }],
  });
  tileEave(cb, h08.F, 5.4, h08.g + 2.7, '#c25b3c', 1.0, 0.4);
  const rail = { h: 1.0, c: W, rail: 1.5, railC: GR } as const;
  gardenWall(cb, [-2314.5, 614.1], [-2324.5, 616.9], { ...rail, gaps: [[2.0, 3.2, GR]] });
  gardenWall(cb, [-2324.5, 616.9], [-2340.5, 621.4], { ...rail, gaps: [[6.2, 8.6, GR], [13.0, 15.0, GR]] });
  gardenWall(cb, [-2340.5, 621.4], [-2348.7, 623.4], { h: 1.6, c: '#ddd6c6', gaps: [[3.6, 6.4, GR]] });
  // 307: the blue-trimmed cottage behind its fence
  const bl = { c: '#2f5fb0', w: 0.14, p: 0.03 };
  const h07 = house(cb, {
    a: [-2353.8, 602.8], b: [-2346, 599], ring: [[-2347.9, 595.3], [-2346, 599], [-2353.8, 602.8], [-2355.6, 599.2]],
    eave: 2.6, wall: mats.plaster('#f7f7f5'), plinth: { y: 0.35, c: '#2f5fb0' }, bands: [{ y0: 2.4, y1: 2.6, c: '#2f5fb0', p: 0.02 }],
    openings: [
      { kind: 'win', s: 1.6, w: 0.9, y0: 0.9, h: 1.0, col: '#f2f2ee', fill: 'glass', cols: 2, rows: 2, frame: bl },
      { kind: 'win', s: 3.6, w: 0.9, y0: 0.9, h: 1.0, col: '#f2f2ee', fill: 'glass', cols: 2, rows: 2, frame: bl },
      { kind: 'door', s: 5.6, w: 0.85, y0: 0.05, h: 2.1, col: '#f2f2ee', fill: 'glass', cols: 1, rows: 3, frame: bl },
      { kind: 'win', s: 7.4, w: 0.9, y0: 0.9, h: 1.0, col: '#f2f2ee', fill: 'glass', cols: 2, rows: 2, frame: bl },
    ],
  });
  tileEave(cb, h07.F, 8.7, h07.g + 2.6, '#c25b3c', 1.0, 0.4);
  gardenWall(cb, [-2358.3, 614.3], [-2345.5, 611.3], { h: 0.3, c: '#cfc6b4', rail: 1.6, railC: '#9aa0a2', gaps: [[2.6, 4.6, GR]] });
  // 315 / 316 / 317: the salmon-trimmed front
  const sal = '#e5957f', sf = { c: sal, w: 0.16, p: 0.03 }, trim = { y: 0.55, c: sal }, band = [{ y0: 3.0, y1: 3.25, c: sal, p: 0.05 }];
  const rw = (s: number): Opening => ({ kind: 'win', s, w: 0.95, y0: 1.0, h: 1.35, col: '#3d3a35', fill: 'glass', cols: 2, rows: 3, frame: sf, arch: 0.25 });
  const rd = (s: number): Opening => ({ kind: 'door', s, w: 0.95, y0: 0.05, h: 2.45, col: dk, fill: 'panels', frame: sf, arch: 0.3 });
  const f: [number, number, [number, number], [number, number], [number, number][], Opening[]][] = [
    [3.3, 4.6, [-2405.1, 625.7], [-2397.4, 623.4], [[-2397.4, 623.4], [-2405.1, 625.7], [-2408.5, 614.2], [-2400.8, 611.9]], [rd(2.1), rw(4.8), { kind: 'door2', s: 7.0, w: 1.3, y0: 0.05, h: 2.3, col: '#d8dadb', fill: 'alu', shutter: 1, frame: sf }]],
    [3.0, 4.5, [-2413, 628], [-2405.1, 625.7], [[-2405.1, 625.7], [-2413, 628], [-2416.4, 616.6], [-2408.5, 614.2]], [rd(1.2), rw(3.6), rw(6.6)]],
    [3.6, 4.5, [-2419.9, 629.9], [-2413, 628], [[-2413, 628], [-2419.9, 629.9], [-2423.1, 618.7], [-2416.4, 616.6]], [rw(2.2), rw(5.0)]],
  ];
  for (const [eave, , a, b, ring, openings] of f) {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const h = house(cb, { a, b, ring, eave, parapet: eave + 0.4, wall: mats.plaster('#f8f8f6'), plinth: trim, bands: band, openings });
    for (const s of [0, L - 0.25]) cb.box(paintMat(sal, 0.7, 0), h.F, s, s + 0.25, 0, 0.05, h.g, h.g + eave + 0.4);
  }
  // 560: the blind-arched building
  const y = '#e7c24f';
  const h60 = house(cb, {
    a: [-2422.4, 647], b: [-2431.2, 649.5], ring: [[-2431.2, 649.5], [-2422.4, 647], [-2413.7, 674.2], [-2422.4, 676.6]],
    eave: 3.4, wall: mats.plaster('#f6f6f3'), plinth: { y: 0.3, c: '#dedcd5' },
    openings: [
      { kind: 'win', s: 2.0, w: 1.1, y0: 0.9, h: 1.3, col: '#f2f2ee', frame: { c: y, w: 0.12 }, shutter: 0.4, arch: 0.4 },
      { kind: 'door', s: 4.6, w: 1.0, y0: 0.05, h: 2.4, col: '#f2f2ee', fill: 'panels', frame: { c: y, w: 0.12 }, arch: 0.4 },
      { kind: 'win', s: 7.1, w: 1.1, y0: 0.9, h: 1.3, col: '#f2f2ee', frame: { c: y, w: 0.12 }, shutter: 0.4, arch: 0.4 },
    ],
  });
  void h60;
  gardenWall(cb, [-2418.5, 642.7], [-2432.5, 646.6], { h: 0.6, c: '#cdbfa6', rail: 1.6, railC: '#1e1f21', gaps: [[1.2, 2.4, GR], [3.0, 7.2, GR]] });
  // 562: the yellow house with its creeper
  const h62 = house(cb, {
    a: [-2445.3, 654.2], b: [-2456.9, 657.6], ring: [[-2442.7, 663.2], [-2454.2, 666.6], [-2456.9, 657.6], [-2445.3, 654.2]],
    eave: 3.0, wall: mats.plaster('#ecc93c'), plinth: { y: 0.3, c: '#c9a630' },
    openings: [{ kind: 'win', s: 6.8, w: 0.6, y0: 1.2, h: 0.7, col: '#f2f2ee', fill: 'glass', frame: wf }],
  });
  const ivy = paintMat('#7f8f45', 0.95, 0);
  for (const [s0, s1, y0, y1] of [[0.6, 1.0, 1.6, 3.0], [2.2, 2.5, 1.8, 3.0], [8.4, 8.9, 2.0, 3.0], [10.2, 10.5, 1.5, 3.0]]) cb.box(ivy, h62.F, s0, s1, 0.02, 0.05, h62.g + y0, h62.g + y1);   // thin creeper stems
  tileEave(cb, h62.F, 12.1, h62.g + 3.0, '#c25b3c', 1.0, 0.45);
}

const mod: RefModule = {
  name: 'en125-t9',
  ids: [375094310, 375094309, 375094308, 375094307, 375102315, 375102316, 375102317, 1031037560, 1031037562],
  build,
};
export default mod;
