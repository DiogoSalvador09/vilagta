// Rua da Estação Velha (x -228 .. -380, z -374 .. -429): the warehouse row and the old railway cottages, from Diogo's
// Street View shots (data/refs/sv, 2026-05; reference only).
//  - 700826767 .. 700826777, 701559590 / 591: the warehouses: walls of pale concrete blocks under a blue sheet roof edge,
//    a band of high windows, a big brown roller door each (one glazed shopfront, one workshop open: F. R. Pena - Rep.
//    Auto), grilled windows; in front of them a low white wall carrying blue (and one orange) bar railings and gates.
//  - 701286161: a white warehouse with a white sectional door.
//  - 701559592 .. 701559599: the old railway cottages under tile roofs: whitewash over flaking plaster, every opening
//    outlined in a frame of red brick quoins (some painted pink), old timber doors, grey-framed windows, two openings
//    bricked up.
import type { CB, P } from './kit';
import type { RefModule } from './index';
import { house, mats, type Opening } from './facade';
import { paintMat } from './kit';
import { tileEave , tilesAt } from './en125Kit';

type F = { a: P; b: P; L: number; h: number[]; ring: P[] };
const D: Record<number, F> = {
  700826767: { a: [-380.1, -385.7], b: [-363.9, -390.1], L: 16.8, h: [8.1, 8.6], ring: [[-367.3, -403], [-367.1, -402.3], [-363.9, -390.1], [-380.1, -385.7], [-383.8, -398.5]] },
  700826768: { a: [-363.9, -390.1], b: [-352.6, -393.2], L: 11.7, h: [8, 8.4], ring: [[-367.1, -402.3], [-356, -405.3], [-352.6, -393.2], [-363.9, -390.1]] },
  700826771: { a: [-352.6, -393.2], b: [-340.8, -396.4], L: 12.2, h: [8, 8.5], ring: [[-356, -405.3], [-344.2, -408.5], [-340.8, -396.4], [-352.6, -393.2]] },
  700826774: { a: [-329.4, -399.6], b: [-317.6, -402.7], L: 12.2, h: [7.9, 8.4], ring: [[-332.8, -411.6], [-321, -414.8], [-317.6, -402.7], [-329.4, -399.6]] },
  700826775: { a: [-340.8, -396.4], b: [-329.4, -399.6], L: 11.8, h: [8, 8.5], ring: [[-344.2, -408.5], [-332.8, -411.6], [-329.4, -399.6], [-340.8, -396.4]] },
  700826777: { a: [-317.6, -402.7], b: [-307.1, -405.6], L: 10.9, h: [8, 8.3], ring: [[-321, -414.8], [-310.5, -417.8], [-307.1, -405.6], [-317.6, -402.7]] },
  701286161: { a: [-293.7, -384.3], b: [-291.1, -374.4], L: 10.2, h: [6.2, 7.7], ring: [[-291.1, -374.4], [-293.7, -384.3], [-282.2, -387.5], [-271.5, -390.3], [-260.5, -393.3], [-257.8, -383.2]] },
  701559590: { a: [-307.1, -405.6], b: [-301.3, -407.3], L: 6.0, h: [4.3, 5.7], ring: [[-310.5, -417.8], [-309.2, -418.8], [-304.9, -420.1], [-301.3, -407.3], [-307.1, -405.6]] },
  701559591: { a: [-301.3, -407.3], b: [-296.6, -408.6], L: 4.9, h: [2.4, 5.6], ring: [[-304.9, -420.1], [-299, -421.8], [-297.9, -422.1], [-295.7, -422.7], [-292.1, -409.8], [-293.2, -409.5], [-294.4, -414], [-297.8, -412.9], [-296.6, -408.6], [-301.3, -407.3]] },
  701559592: { a: [-283.5, -412.2], b: [-277.3, -414], L: 6.5, h: [5.2, 7.5], ring: [[-287.1, -425.4], [-286.2, -425.5], [-281, -427], [-277.3, -414], [-283.5, -412.2]] },
  701559593: { a: [-277.3, -414], b: [-272.1, -415.5], L: 5.4, h: [4.6, 8.6], ring: [[-281, -427], [-275.7, -428.5], [-272.1, -415.5], [-277.3, -414]] },
  701559594: { a: [-272.1, -415.5], b: [-267.1, -417], L: 5.2, h: [3.8, 6.6], ring: [[-275.7, -428.5], [-274.9, -428.7], [-270.8, -429.9], [-267.1, -417], [-272.1, -415.5]] },
  701559595: { a: [-267.1, -417], b: [-261.2, -418.8], L: 6.2, h: [2.4, 5.8], ring: [[-270.8, -429.9], [-264.8, -431.6], [-261.2, -418.8], [-267.1, -417]] },
  701559596: { a: [-261.2, -418.8], b: [-253.5, -421], L: 8.0, h: [3.1, 5.9], ring: [[-264.8, -431.6], [-263.1, -432.2], [-260, -433.1], [-258.7, -428.3], [-255.8, -429.2], [-253.5, -421], [-261.2, -418.8]] },
  701559597: { a: [-253.5, -421], b: [-247.1, -422.9], L: 6.7, h: [2.9, 5.9], ring: [[-255.8, -429.2], [-258.7, -428.3], [-260, -433.1], [-255.2, -434.4], [-253.5, -428], [-248.8, -429.3], [-249, -429.9], [-247.1, -422.9], [-253.5, -421]] },
  701559598: { a: [-247.1, -422.9], b: [-237, -425.9], L: 10.5, h: [4, 5.5], ring: [[-249, -429.9], [-239, -432.8], [-237, -425.9], [-247.1, -422.9]] },
  701559599: { a: [-237, -425.9], b: [-228.4, -428.5], L: 9.0, h: [2.3, 5.4], ring: [[-239, -432.8], [-226.2, -436.4], [-224.2, -429.8], [-224.9, -429.6], [-225.7, -432.4], [-229.2, -431.4], [-228.4, -428.5], [-237, -425.9]] },
};

function build(cb: CB) {
  const wf = { c: '#f4f4f1', w: 0.08 };
  const H = (id: number, o: Partial<Parameters<typeof house>[1]> & { openings: Opening[] }) => { const d = D[id]; return house(cb, { a: d.a, b: d.b, ring: d.ring, eave: d.h[0], wall: mats.plaster('#f6f6f3'), ...o }); };
  const L = (id: number) => D[id].L;
  const block = tilesAt('#e6e0cc', 0.4), blue = paintMat('#3f73c0', 0.6, 0.2), white = paintMat('#f4f3ef', 0.85, 0), brown = '#5a3428';
  const fence = (h: ReturnType<typeof house>, l: number, gate: [number, number] | null, col = blue) => {
    const o0 = 2.6, o1 = 2.8;
    for (let s = 0; s < l; s += 0.13) if (!gate || s < gate[0] || s > gate[1]) cb.box(col, h.F, s, s + 0.03, o0 + 0.08, o0 + 0.11, h.g + 0.6, h.g + 1.7);
    const runs = gate ? [[0, gate[0]], [gate[1], l]] : [[0, l]];
    for (const [a, b] of runs) { cb.box(white, h.F, a, b, o0, o1, h.g - 0.2, h.g + 0.6); cb.solid(h.F, a, b, o0, o1, h.g, h.g + 1.7); cb.box(col, h.F, a, b, o0 + 0.07, o0 + 0.12, h.g + 1.6, h.g + 1.65); }
    if (gate) { cb.box(col, h.F, gate[0], gate[1], o0 + 0.05, o0 + 0.15, h.g, h.g + 0.7); for (let s = gate[0]; s < gate[1]; s += 0.13) cb.box(col, h.F, s, s + 0.03, o0 + 0.08, o0 + 0.11, h.g + 0.7, h.g + 1.7); }
  };
  const ware = [700826767, 700826768, 700826771, 700826775, 700826774, 700826777, 701559590, 701559591];
  ware.forEach((id, k) => {
    const l = L(id), roll = id === 700826767 ? null : l * 0.5;
    const op: Opening[] = D[id].h[0] < 3.2 ? [] : [{ kind: 'win', s: l * 0.5, w: Math.min(3, l * 0.4), y0: D[id].h[0] - 1.6, h: 0.5, col: '#2c3136', fill: 'glass', cols: 4, rows: 1, frame: wf }];
    if (roll !== null) op.push({ kind: 'door2', s: roll, w: Math.min(3.6, l * 0.45), y0: 0.05, h: Math.min(4.2, D[id].h[0] < 3.2 ? D[id].h[0] - 0.3 : D[id].h[0] - 1.0), col: brown, fill: 'panels', frame: 'none' });
    else op.push({ kind: 'win', s: l * 0.25, w: 2.4, y0: 0.9, h: 1.4, col: '#2c3136', fill: 'bars', frame: wf }, { kind: 'win', s: l * 0.7, w: 2.4, y0: 0.9, h: 1.4, col: '#2c3136', fill: 'bars', frame: wf });
    if (l > 8) op.push({ kind: 'win', s: l * 0.88, w: 0.9, y0: 1.0, h: 1.0, col: '#2c3136', fill: 'bars', frame: wf });
    const h = H(id, { wall: block, wallUV: 0.5, openings: op });
    cb.box(paintMat('#4f86c8', 0.5, 0.3), h.F, 0, l, -0.1, 0.2, h.g + D[id].h[0] - 0.05, h.g + D[id].h[0] + 0.5);   // the blue roof edge
    for (const s of [0.1, l - 0.25]) cb.box(paintMat('#d9d3c0', 0.8, 0), h.F, s, s + 0.15, 0, 0.12, h.g, h.g + D[id].h[0]);
    if (id !== 700826774) fence(h, l, roll !== null ? [roll - 1.9, roll + 1.9] : null, id === 700826771 ? paintMat('#c8552a', 0.6, 0.1) : blue);
    void k;
  });
  H(701286161, { openings: [{ kind: 'door2', s: 4.0, w: 3.6, y0: 0.05, h: 4.0, col: '#ecebe6', fill: 'alu', shutter: 1, frame: wf }] });
  // the railway cottages
  const brick = { c: '#b45a3e', w: 0.22, p: 0.02 }, pink = { c: '#e3a8a0', w: 0.22, p: 0.02 }, grey = '#8a8f94';
  const cot: [number, Opening[]][] = [
    [701559592, [{ kind: 'win', s: 1.6, w: 1.0, y0: 1.0, h: 1.0, col: grey, fill: 'glass', cols: 2, rows: 1, frame: brick }, { kind: 'door', s: 3.8, w: 0.9, y0: 0.05, h: 2.3, col: '#efefeb', fill: 'bars', frame: brick }, { kind: 'win', s: 5.6, w: 0.8, y0: 1.0, h: 1.1, col: '#5a4a3a', fill: 'glass', cols: 2, rows: 2, frame: brick }]],
    [701559593, [{ kind: 'win', s: 1.4, w: 0.9, y0: 1.0, h: 1.2, col: '#5a4a3a', fill: 'glass', cols: 2, rows: 2, frame: brick }, { kind: 'door', s: 3.6, w: 0.9, y0: 0.05, h: 2.3, col: '#6a6458', fill: 'panels', frame: brick }]],
    [701559594, [{ kind: 'win', s: 1.4, w: 0.9, y0: 1.0, h: 1.2, col: '#5a4a3a', fill: 'glass', cols: 2, rows: 2, frame: brick }, { kind: 'door', s: 3.6, w: 0.9, y0: 0.05, h: 2.3, col: '#6a6458', fill: 'panels', frame: brick }]],
    [701559595, [{ kind: 'door', s: 3.0, w: 0.9, y0: 0.05, h: 2.3, col: '#efefeb', fill: 'glass', cols: 1, rows: 3, frame: brick }]],
    [701559596, [{ kind: 'door', s: 1.2, w: 0.8, y0: 0.05, h: 2.3, col: '#efefeb', fill: 'glass', cols: 1, rows: 3, frame: wf }, { kind: 'win', s: 3.2, w: 0.9, y0: 1.0, h: 1.1, col: '#efefeb', frame: wf, shutter: 0.9 }, { kind: 'door', s: 5.6, w: 1.0, y0: 0.05, h: 2.5, col: '#d9dbdc', fill: 'glass', cols: 2, rows: 3, frame: pink, arch: 0.2 }]],
    [701559597, [{ kind: 'door', s: 1.4, w: 1.0, y0: 0.05, h: 2.5, col: '#d9dbdc', fill: 'glass', cols: 2, rows: 3, frame: pink, arch: 0.2 }, { kind: 'door', s: 4.6, w: 0.8, y0: 0.05, h: 2.2, col: brown, fill: 'panels', frame: wf }]],
    [701559598, [{ kind: 'door', s: 2.0, w: 0.8, y0: 0.05, h: 2.2, col: '#2f5fb0', fill: 'glass', cols: 1, rows: 2, frame: wf }, { kind: 'door', s: 5.2, w: 1.0, y0: 0.05, h: 2.4, col: '#a9a49a', fill: 'panels', frame: { c: '#c8402a', w: 0.14 } }, { kind: 'win', s: 8.0, w: 0.9, y0: 1.0, h: 1.0, col: '#a9a49a', fill: 'panels', frame: { c: '#e6c27a', w: 0.14 } }]],
    [701559599, [{ kind: 'win', s: 1.8, w: 1.2, y0: 0.8, h: 1.3, col: '#a9a49a', fill: 'panels', frame: wf }, { kind: 'win', s: 5.0, w: 0.8, y0: 1.0, h: 1.1, col: '#7a8a7a', fill: 'glass', frame: { c: '#e6c27a', w: 0.12 } }, { kind: 'win', s: 7.6, w: 0.8, y0: 1.0, h: 1.1, col: '#7a8a7a', fill: 'glass', frame: { c: '#e6c27a', w: 0.12 } }]],
  ];
  for (const [id, op] of cot) {
    const d = D[id], h = H(id, { eave: Math.min(d.h[0], 3.6), wall: mats.weathered('#f2efe6'), plinth: { y: 0.3, c: '#d9d2c4' }, openings: op });
    tileEave(cb, h.F, d.L, h.g + Math.min(d.h[0], 3.6), '#b5603f', 1.4, 0.7);
  }
}

const mod: RefModule = {
  name: 'estacaovelha-ev1',
  ids: [700826767, 700826768, 700826771, 700826774, 700826775, 700826777, 701286161, 701559590, 701559591, 701559592, 701559593, 701559594, 701559595, 701559596, 701559597, 701559598, 701559599],
  build,
};
export default mod;
