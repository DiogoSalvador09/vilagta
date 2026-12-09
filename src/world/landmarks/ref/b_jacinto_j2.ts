// Rua Jacinto José de Andrade, the rest of the street (both rows, z 438 .. 590), from Diogo's Street View shots
// (data/refs/sv, 2026-05; reference only). Fronts from the photos' camera side; openings placed by order and proportion.
//  - 377158092: white trimmed in navy, a window with brown louvres.     - 377158093: white over a beige plinth: brown
//    windows and a brown door in beige surrounds.
//  - 377168800: cream, a roller-shuttered garage below a balcony slab, a grilled door.
//  - 377168801 / 377168802: mint green, two storeys, white window surrounds, a curved balcony with a white rail; a white
//    garage door, a white door, a grilled window and a tall slit window.
//  - 377168803 / 377168804: white over a marble plinth with a terracotta band at the first floor, roller windows.
//  - 377168805: white with a terracotta band, a brown window and a white one.
//  - 377168821 / 377168822: pink cottages: a crenellated parapet striped white, a white door under a fanlight and white
//    louvred windows behind a low white wall with a red gate; a white door and a roller window.
//  - 377168823 / 377168825: white two-storey houses with panels of lattice blocks upstairs, roller windows, glazed doors.
//  - 377168828: white with pink pilasters, bands and window surrounds.
//  - 377168832: white, a brown panelled door and a window with brown louvres in stone surrounds.
//  - 377168842 / 377168845: white walls on a dark grey plinth, a brown door / a white door in a dark frame.
//  - 377271843 / 377271844 / 377271851: white cottages under tile roofs, roller windows, a grilled door.
import type { CB, P } from './kit';
import type { RefModule } from './index';
import { house, mats, type Opening } from './facade';
import { tileEave , tilesAt } from './en125Kit';
import { paintMat } from './kit';

type F = { a: P; b: P; L: number; h: number[] | null; ring: P[] };
const D: Record<number, F> = {
  377158092: { a: [-64.3, 492.4], b: [-65.6, 487.3], L: 5.3, h: [8.6, 9], ring: [[-72, 494.5], [-72.6, 492.4], [-74.8, 492.9], [-75.7, 489.9], [-65.6, 487.3], [-64.3, 492.4]] },
  377158093: { a: [-65.6, 487.3], b: [-69, 475.1], L: 12.7, h: [5.8, 9], ring: [[-75.7, 489.9], [-78.2, 490.6], [-79, 487.9], [-79.7, 485.2], [-81.6, 478.6], [-74, 476.5], [-73.3, 479.1], [-70.4, 478.3], [-71.1, 475.7], [-69, 475.1], [-65.6, 487.3]] },
  377168800: { a: [-45, 526.4], b: [-42.3, 536.5], L: 10.5, h: [6.2, 8.8], ring: [[-45, 526.4], [-30.3, 522.4], [-27.5, 532.6], [-42.3, 536.5]] },
  377168801: { a: [-42.3, 536.5], b: [-39.5, 547.1], L: 11.0, h: [6.3, 9], ring: [[-27.5, 532.6], [-26.6, 532.4], [-25, 538.2], [-26.9, 538.7], [-25.5, 543.5], [-39.5, 547.1], [-42.3, 536.5]] },
  377168802: { a: [-39.5, 547.1], b: [-36.5, 558], L: 11.3, h: [6.2, 9], ring: [[-25.5, 543.5], [-24.7, 543.2], [-21.5, 553.9], [-36.5, 558], [-39.5, 547.1]] },
  377168803: { a: [-36.5, 558], b: [-33.5, 569], L: 11.4, h: [9.2, 12.5], ring: [[-21.5, 553.9], [-18.5, 564.9], [-33.5, 569], [-36.5, 558]] },
  377168804: { a: [-33.5, 569], b: [-31.5, 576.6], L: 7.9, h: [8.3, 12.1], ring: [[-18.5, 564.9], [-16.5, 572.2], [-31.5, 576.6], [-33.5, 569]] },
  377168805: { a: [-28.1, 589.5], b: [-12.9, 585.4], L: 15.7, h: [9.3, 12.1], ring: [[-16.5, 572.2], [-12.9, 585.4], [-28.1, 589.5], [-31.5, 576.6]] },
  377168821: { a: [-60, 469.1], b: [-57.4, 478.2], L: 9.5, h: [3.3, 3.7], ring: [[-42.8, 470.4], [-48.7, 472], [-47.7, 475.7], [-57.4, 478.2], [-60, 469.1], [-44.3, 465]] },
  377168822: { a: [-57.4, 478.2], b: [-55.5, 485.1], L: 7.2, h: [3, 3.9], ring: [[-47.2, 477.5], [-41.8, 476], [-40.4, 481.1], [-41.6, 481.4], [-55.5, 485.1], [-57.4, 478.2]] },
  377168823: { a: [-57.1, 485.6], b: [-55.7, 490.8], L: 5.4, h: [9.3, 10], ring: [[-43.6, 481.9], [-42.1, 487.2], [-55.7, 490.8], [-57.1, 485.6]] },
  377168825: { a: [-54.5, 495.1], b: [-52.2, 503.7], L: 8.9, h: [6.2, 9.1], ring: [[-38.9, 490.9], [-36.5, 499.5], [-52.2, 503.7], [-54.5, 495.1]] },
  377168828: { a: [-79.4, 468.2], b: [-71.9, 466.2], L: 7.8, h: [3.9, 5.4], ring: [[-79.4, 468.2], [-79.8, 466.7], [-82.2, 467.3], [-81.9, 468.8], [-82.4, 469], [-83.7, 463.7], [-83.9, 463.1], [-73.4, 460.4], [-71.9, 466.2]] },
  377168832: { a: [-103.4, 445.1], b: [-100.8, 454.7], L: 9.9, h: [3.2, 5.2], ring: [[-100.8, 454.7], [-103.4, 445.1], [-89.5, 441.3], [-83.7, 439.7], [-82.6, 443.9], [-87.6, 445.2], [-86.1, 450.7], [-90.5, 451.9]] },
  377168842: { a: [-76.8, 448.2], b: [-79.4, 438.5], L: 10.0, h: [2.4, 4.4], ring: [[-79.4, 438.5], [-76.8, 448.2], [-86.1, 450.7], [-87.6, 445.2], [-82.6, 443.9], [-83.7, 439.7]] },
  377168845: { a: [-73.4, 460.4], b: [-75.3, 453.1], L: 7.5, h: [3.1, 6.1], ring: [[-75.3, 453.1], [-73.4, 460.4], [-83.9, 463.1], [-83.7, 463.7], [-87, 464.6], [-88.1, 460.6], [-89.1, 456.9]] },
  377271843: { a: [-68.4, 439.9], b: [-66.4, 446.9], L: 7.3, h: [3.6, 4.7], ring: [[-60.7, 437.9], [-58.8, 444.7], [-66.4, 446.9], [-68.4, 439.9]] },
  377271844: { a: [-66.4, 446.9], b: [-64.2, 455.1], L: 8.5, h: [3.6, 4.7], ring: [[-58.8, 444.7], [-56.4, 453], [-64.2, 455.1], [-66.4, 446.9]] },
  377271851: { a: [-64.2, 455.1], b: [-62.3, 462.5], L: 7.6, h: [2.8, 4.7], ring: [[-56.4, 453], [-51.7, 451.7], [-49.8, 459.1], [-62.3, 462.5], [-64.2, 455.1]] },
};

function build(cb: CB) {
  const wf = { c: '#eeeeea', w: 0.07 };
  const rw = (s: number, y0 = 1.0, w = 1.1, frame: Opening['frame'] = wf): Opening => ({ kind: 'win', s, w, y0, h: 1.2, col: '#efefeb', frame, shutter: 0.8 });
  const door = (s: number, col: string, fill: Opening['fill'] = 'panels', frame: Opening['frame'] = wf, arch = 0): Opening => ({ kind: 'door', s, w: 0.9, y0: 0.05, h: 2.3, col, fill, frame, ...(arch ? { arch } : {}) });
  const up = (L: number, fr: number[], y = 3.8) => fr.map((f) => rw(L * f, y, 1.1));
  const H = (id: number, o: Partial<Parameters<typeof house>[1]> & { openings: Opening[] }) => { const d = D[id]; const eave = d.h ? d.h[0] : 3.5; return house(cb, { a: d.a, b: d.b, ring: d.ring, eave, wall: mats.plaster('#f6f6f3'), ...o }); };
  const L = (id: number) => D[id].L;
  const navy = { c: '#1f3a9a', w: 0.15, p: 0.03 }, beige = { c: '#e6cfa6', w: 0.18, p: 0.02 }, br = '#4a2e20';
  H(377158092, { plinth: { y: 0.4, c: '#dedcd5' }, openings: [{ kind: 'win', s: 2.2, w: 1.1, y0: 1.0, h: 1.1, col: br, fill: 'louvres', frame: navy }, ...up(L(377158092), [0.45])] });
  H(377158093, { base: { y: 0.6, m: mats.plaster('#e6cfa6') }, openings: [{ kind: 'win', s: 2.0, w: 1.0, y0: 1.0, h: 1.2, col: br, fill: 'glass', cols: 2, rows: 2, frame: beige }, door(4.2, br, 'panels', beige), { kind: 'win', s: 8.0, w: 1.0, y0: 1.0, h: 1.2, col: br, fill: 'glass', cols: 2, rows: 2, frame: beige }, ...up(L(377158093), [0.18, 0.5, 0.82])] });
  H(377168800, { wall: mats.plaster('#efe1b4'), plinth: { y: 0.5, c: '#3a3f44', stone: true }, openings: [rw(2.0), { kind: 'door2', s: 5.4, w: 2.4, y0: 0.05, h: 2.3, col: '#efefeb', fill: 'alu', shutter: 1, frame: wf }, door(8.6, '#d9dbdc', 'iron'), ...up(L(377168800), [0.2, 0.5, 0.8])], balconies: [{ s0: 3.6, s1: 7.4, y: 3.1, d: 1.0, rail: '#f2f2ee', edge: '#f2f2ee', solid: 1.0, front: '#f2f2ee' }] });
  const mint = mats.plaster('#c3dfc0');
  for (const id of [377168801, 377168802]) {
    const l = L(id);
    H(id, { wall: mint, plinth: { y: 0.5, c: '#d9d4c8', stone: true }, openings: id === 377168802
      ? [{ kind: 'door2', s: 1.6, w: 2.5, y0: 0.05, h: 2.3, col: '#f4f4f1', fill: 'panels', frame: wf }, door(4.6, '#f4f4f1'), { kind: 'win', s: 6.6, w: 0.9, y0: 1.0, h: 1.2, col: '#efefeb', fill: 'bars', frame: wf }, { kind: 'win', s: 9.4, w: 0.5, y0: 1.0, h: 4.6, col: '#2c3136', fill: 'glass', cols: 1, rows: 5, frame: { c: '#f4f4f1', w: 0.14 } }, ...up(l, [0.3, 0.6])]
      : [rw(l * 0.25, 1.0, 1.2, { c: '#f4f4f1', w: 0.2 }), door(l * 0.5, '#f4f4f1'), { kind: 'door2', s: l * 0.8, w: 1.3, y0: 0.05, h: 2.2, col: '#f4f4f1', fill: 'panels', frame: wf }, ...up(l, [0.25, 0.6])],
      balconies: [{ s0: l * 0.4, s1: l * 0.8, y: 3.1, d: 1.0, rail: '#f2f2ee', edge: '#f2f2ee' }] });
  }
  for (const id of [377168803, 377168804, 377168805]) {
    const l = L(id), n = Math.max(2, Math.round(l / 3.2)), fr = Array.from({ length: n }, (_, k) => (k + 0.5) / n);
    H(id, { plinth: { y: 0.6, c: '#a3a6a8', stone: true }, bands: [{ y0: 2.9, y1: 3.15, c: '#c86a43', p: 0.03 }], openings: [...fr.map((f, k) => (id === 377168805 && k === 0 ? { kind: 'win' as const, s: l * f, w: 1.1, y0: 1.0, h: 1.2, col: '#6a3e24', fill: 'glass' as const, cols: 2, rows: 1, frame: wf } : rw(l * f))), ...up(l, fr), ...up(l, fr, 6.7)] });
  }
  // the pink cottages
  const pink = mats.plaster('#e9a3a0');
  const h21 = H(377168821, { wall: pink, parapet: 3.8, plinth: { y: 0.3, c: '#d48a86' }, bands: [{ y0: 3.3, y1: 3.8, c: '#f4f1ea', p: 0.02 }], openings: [door(3.3, '#f4f4f1', 'glass', { c: '#f4f1ea', w: 0.14 }, 0.3), { kind: 'win', s: 5.6, w: 1.0, y0: 1.0, h: 1.1, col: '#f4f4f1', fill: 'louvres', frame: { c: '#f4f1ea', w: 0.12 } }, { kind: 'win', s: 7.8, w: 1.0, y0: 1.0, h: 1.1, col: '#f4f4f1', fill: 'louvres', frame: { c: '#f4f1ea', w: 0.12 } }] });
  for (let s = 0.3; s < 9.3; s += 0.8) cb.box(paintMat('#d9645a', 0.7, 0), h21.F, s, s + 0.4, 0, 0.03, h21.g + 3.35, h21.g + 3.75);
  H(377168822, { wall: pink, parapet: 3.5, plinth: { y: 0.3, c: '#d48a86' }, openings: [door(2.6, '#f4f4f1', 'glass', wf), rw(5.2)] });
  const lat = tilesAt('#e9dcc0', 0.12);
  for (const id of [377168823, 377168825]) {
    const l = L(id);
    const h = H(id, { wall: mats.plaster('#f4efe2'), plinth: { y: 0.5, c: '#c9c6c0', stone: true }, openings: [rw(l * 0.25), { kind: 'door2', s: l * 0.7, w: 1.4, y0: 0.05, h: 2.3, col: '#c9a66a', fill: 'glass', cols: 2, rows: 2, frame: wf }, rw(l * 0.7, 3.8)], balconies: [{ s0: 0.2, s1: l - 0.2, y: 3.1, d: 0.9, rail: '#f2f2ee', edge: '#efe6d0' }] });
    cb.box(lat, h.F, 0.4, l * 0.45, 0, 0.04, h.g + 3.3, h.g + 5.6);
  }
  const pk = { c: '#e9b0a6', w: 0.16, p: 0.03 };
  const h28 = H(377168828, { plinth: { y: 0.4, c: '#e9b0a6' }, bands: [{ y0: 3.5, y1: 3.7, c: '#e9b0a6', p: 0.04 }], openings: [{ kind: 'win', s: 2.3, w: 0.9, y0: 1.0, h: 1.2, col: '#f4f4f1', fill: 'glass', cols: 2, rows: 2, frame: pk }, { kind: 'win', s: 5.4, w: 0.9, y0: 1.0, h: 1.2, col: '#f4f4f1', fill: 'glass', cols: 2, rows: 2, frame: pk }] });
  for (const s of [0, 7.6]) cb.box(paintMat('#e9b0a6', 0.7, 0), h28.F, s, s + 0.22, 0, 0.04, h28.g, h28.g + 3.9);
  const stf = { c: '#e6dccb', w: 0.16, p: 0.03, stone: true };
  H(377168832, { plinth: { y: 0.4, c: '#d8c4b0' }, openings: [door(1.4, '#6a2e22', 'panels', stf), { kind: 'win', s: 5.0, w: 1.2, y0: 1.0, h: 1.3, col: '#4a4038', fill: 'louvres', frame: stf }] });
  H(377168842, { parapet: 3.2, plinth: { y: 0.8, c: '#3a3f44' }, openings: [door(3.4, '#3a2a20', 'panels', { c: '#e6dccb', w: 0.14 })] });
  H(377168845, { plinth: { y: 0.8, c: '#3a3f44' }, openings: [door(2.4, '#f4f4f1', 'panels', { c: '#3a3f44', w: 0.2 })] });
  for (const id of [377271843, 377271844, 377271851]) {
    const l = L(id);
    const h = H(id, { plinth: { y: 0.4, c: '#dedcd5' }, openings: [rw(l * 0.25, 1.0, 1.0), door(l * 0.55, '#efefeb', 'iron'), rw(l * 0.82, 1.0, 1.0)] });
    tileEave(cb, h.F, l, h.g + (D[id].h ? D[id].h![0] : 3.5), '#c25b3c', 0.8, 0.4);
  }
}

const mod: RefModule = { name: 'jacinto-j2', ids: [377158092, 377158093, 377168800, 377168801, 377168802, 377168803, 377168804, 377168805, 377168821, 377168822, 377168823, 377168825, 377168828, 377168832, 377168842, 377168845, 377271843, 377271844, 377271851], build };
export default mod;
