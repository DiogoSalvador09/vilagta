// EN125 x -1950 .. -2295 (Pingo Doce roundabout to the Rosa Linda stretch), from Street View from the road
// (data/sv-look en-b082..b089, 2026-05; reference only). s runs left to right as seen from the road.
//  - 375092866 (north): a long white cottage under a tile roof, grey roller-shuttered windows and a grilled door,
//    behind a low green wire fence.
//  - 375092868 (north): a white villa set far back; at the pavement its white wall with a band of ochre lattice blocks
//    and white panel gates.
//  - 375094299 (south): a white two-storey house with a columned porch and a black-railed balcony, green shutters, a
//    hip roof, far back behind a green panel fence on white piers, cacti and palms.
//  - 375094304 (north, at the corner of Rua do Monte dos Vigias): an old white house, moulded surrounds, round-headed
//    brown louvred windows and a brown door.
//  - 375094302 (north): an old white house, a moulded cornice, one brown louvred window, behind the billboards.
//  - 375094312 (south): a pink house under a moulded parapet: a round-headed window, a brown door in an arched white
//    surround, another window; a tall white wall to its west.
//  - 375094311 (south): a long low cream building: two brown doors, small high windows.
import { paintMat } from './kit';
import type { CB } from './kit';
import type { RefModule } from './index';
import { house, mats, type Opening } from './facade';
import { gardenWall, tileEave, lineFrame , tilesAt } from './en125Kit';

const W = '#f4f3ef';

function build(cb: CB) {
  const wf = { c: '#eeeeea', w: 0.07 };
  // 866
  const h66 = house(cb, {
    a: [-1974.3, 507.2], b: [-1953.9, 502.2], ring: [[-1970.2, 496.9], [-1956.1, 493.5], [-1953.9, 502.2], [-1974.3, 507.2], [-1976.4, 498.6]],
    eave: 3.4, wall: mats.plaster('#f6f6f3'), plinth: { y: 0.4, c: '#b9bdc0' },
    openings: [
      ...[2.6, 5.6, 11.4, 14.4, 17.6].map((s): Opening => ({ kind: 'win', s, w: 1.0, y0: 1.0, h: 1.15, col: '#9ea3a7', frame: wf, shutter: 0.75 })),
      { kind: 'door', s: 8.6, w: 0.9, y0: 0.05, h: 2.2, col: '#d9dbdc', fill: 'bars', frame: wf },
    ],
  });
  tileEave(cb, h66.F, 21.0, h66.g + 3.4, '#c25b3c', 1.0, 0.45);
  gardenWall(cb, [-1974.6, 508.7], [-1953.5, 503.7], { h: 0.35, c: '#d8d6cf', rail: 1.1, railC: '#9aa0a2', gaps: [[7.8, 9.4, '#9aa0a2']] });
  // 868: the wall at the pavement
  gardenWall(cb, [-2029.6, 523.2], [-2043.6, 527.0], { h: 1.0, c: W, gaps: [[3.2, 6.4, '#f2f2ee'], [9.0, 12.6, '#f2f2ee']] });
  { // the ochre lattice band along it
    const m = tilesAt('#e0b45a', 0.25), a: [number, number] = [-2029.6, 523.2], b: [number, number] = [-2043.6, 527.0];
    const { F } = lineFrame(a, b), g = Math.min(cb.ground(a), cb.ground(b));
    for (const [s0, s1] of [[0, 3.2], [6.4, 9.0], [12.6, 14.5]]) cb.box(m, F, s0, s1, -0.12, 0.12, g + 0.55, g + 0.85);
  }
  // 299: the house far back behind its fence
  const h99 = house(cb, {
    a: [-2139.5, 575.9], b: [-2151, 579], ring: [[-2139.5, 575.9], [-2135.7, 590], [-2147.1, 593], [-2151, 579]],
    eave: 6.8, wall: mats.plaster('#f6f6f3'), plinth: { y: 0.4, c: '#dedcd5' }, cornice: '#efeeea', bands: [{ y0: 3.05, y1: 3.25, c: '#efeeea', p: 0.05 }],
    openings: [
      { kind: 'door', s: 4.3, w: 1.0, y0: 0.05, h: 2.3, col: '#2f6a3c', fill: 'panels', frame: wf },
      { kind: 'win', s: 6.4, w: 1.1, y0: 1.0, h: 1.2, col: '#2f6a3c', fill: 'louvres', frame: wf },
      { kind: 'french', s: 3.4, w: 1.0, y0: 3.35, h: 2.1, col: '#2f6a3c', fill: 'louvres', frame: wf },
      { kind: 'french', s: 5.6, w: 1.0, y0: 3.35, h: 2.1, col: '#2f6a3c', fill: 'louvres', frame: wf },
      { kind: 'win', s: 8.4, w: 1.0, y0: 3.9, h: 1.2, col: '#2f6a3c', fill: 'louvres', frame: wf },
    ],
    balconies: [{ s0: 2.4, s1: 7.0, y: 3.25, d: 1.6, rail: '#1e1f21', edge: '#efeeea' }],
  });
  for (const s of [2.5, 4.7, 6.9]) cb.cyl(paintMat('#f6f6f3', 0.8, 0), h99.F, s, 1.45, 0.14, 0.14, h99.g, h99.g + 3.1, 10);
  tileEave(cb, h99.F, 11.9, h99.g + 6.8, '#c25b3c', 1.0, 0.6);
  gardenWall(cb, [-2136.2, 565.5], [-2151.2, 569.8], { h: 0.4, c: W, rail: 1.7, screen: '#356a52', gaps: [[1.8, 3.0, '#356a52']] });
  // 304: the old corner house
  const br = '#5a3a28', mf = { c: '#f2efe6', w: 0.16, p: 0.04 };
  const h04 = house(cb, {
    a: [-2220.6, 576.9], b: [-2213.2, 574.8], ring: [[-2220.6, 576.9], [-2223.2, 572.4], [-2214.5, 570.1], [-2213.2, 574.8]],
    eave: 3.9, parapet: 4.4, wall: mats.plaster('#efeee8'), plinth: { y: 0.4, c: '#d8d4c8' }, bands: [{ y0: 3.75, y1: 3.95, c: '#f4f2ea', p: 0.06 }],
    openings: [
      { kind: 'win', s: 1.6, w: 0.9, y0: 1.0, h: 1.5, col: br, fill: 'louvres', frame: mf, arch: 0.3 },
      { kind: 'door', s: 4.6, w: 0.85, y0: 0.05, h: 2.45, col: br, fill: 'panels', frame: mf, arch: 0.3 },
      { kind: 'win', s: 6.5, w: 0.9, y0: 1.0, h: 1.5, col: br, fill: 'louvres', frame: mf, arch: 0.3 },
    ],
  });
  void h04;
  // 302
  house(cb, {
    a: [-2265.7, 588.8], b: [-2254.6, 585.8], ring: [[-2265.7, 588.8], [-2267.4, 583.7], [-2265.9, 583.2], [-2266.8, 580.6], [-2257, 577.7], [-2254.6, 585.8]],
    eave: 4.0, parapet: 4.6, wall: mats.plaster('#eeede6'), plinth: { y: 0.4, c: '#d8d4c8' }, bands: [{ y0: 3.85, y1: 4.05, c: '#f4f2ea', p: 0.06 }],
    openings: [{ kind: 'win', s: 9.0, w: 0.9, y0: 1.0, h: 1.4, col: br, fill: 'louvres', frame: mf }],
  });
  // 312: the pink house
  const pk = mats.plaster('#e9c2ae'), wt = { c: '#f2efe6', w: 0.15, p: 0.04 };
  const h12 = house(cb, {
    a: [-2261.1, 601.9], b: [-2271, 604.8], ring: [[-2271, 604.8], [-2261.1, 601.9], [-2259.7, 606.1], [-2269.4, 609]],
    eave: 4.2, parapet: 4.9, wall: pk, plinth: { y: 0.3, c: '#d4a891' }, bands: [{ y0: 4.0, y1: 4.25, c: '#f2efe6', p: 0.07 }, { y0: 4.75, y1: 4.9, c: '#f2efe6', p: 0.05 }],
    openings: [
      { kind: 'win', s: 2.6, w: 0.9, y0: 1.0, h: 1.4, col: '#8d9296', fill: 'glass', cols: 2, rows: 3, frame: wt, arch: 0.3 },
      { kind: 'door', s: 5.5, w: 1.0, y0: 0.05, h: 2.5, col: br, fill: 'panels', frame: wt, arch: 0.35 },
      { kind: 'win', s: 8.2, w: 0.9, y0: 1.0, h: 1.4, col: '#8d9296', fill: 'glass', cols: 2, rows: 3, frame: wt, arch: 0.3 },
    ],
  });
  for (const s of [0, 10.1]) cb.box(paintMat('#f2efe6', 0.8, 0), h12.F, s, s + 0.2, 0, 0.05, h12.g, h12.g + 4.9);
  gardenWall(cb, [-2271.0, 604.8], [-2279.5, 607.3], { h: 2.0, c: '#ece9e0' });
  // 311: the long low building
  house(cb, {
    a: [-2279.2, 615.3], b: [-2291.8, 618.5], ring: [[-2279.2, 615.3], [-2273.7, 636], [-2288.5, 639.9], [-2291.7, 628.1], [-2289.4, 627.4], [-2291.8, 618.5]],
    eave: 3.4, parapet: 3.7, wall: mats.plaster('#efe9dc'), plinth: { y: 0.3, c: '#d6cdb9' },
    openings: [
      { kind: 'win', s: 2.8, w: 1.2, y0: 1.6, h: 0.6, col: '#5a5f63', fill: 'glass', frame: wf },
      { kind: 'door', s: 4.7, w: 0.9, y0: 0.05, h: 2.2, col: br, fill: 'panels', frame: wf },
      { kind: 'win', s: 6.6, w: 1.2, y0: 1.6, h: 0.6, col: '#5a5f63', fill: 'glass', frame: wf },
      { kind: 'door', s: 9.1, w: 0.9, y0: 0.05, h: 2.2, col: br, fill: 'panels', frame: wf },
      { kind: 'win', s: 11.3, w: 1.2, y0: 1.6, h: 0.6, col: '#5a5f63', fill: 'glass', frame: wf },
    ],
  });
}

const mod: RefModule = {
  name: 'en125-t8',
  ids: [375092866, 375094299, 375094304, 375094302, 375094312, 375094311],
  build,
};
export default mod;
