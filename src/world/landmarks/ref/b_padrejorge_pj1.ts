// Rua Padre Jorge Leiria (x -22 .. 68, z 463 .. 766), from Diogo's Street View shots (data/refs/sv, 2026-05;
// reference only).
//  - 377012114 .. 377014037: the 1960s housing blocks, three storeys under low tile roofs: white, roller and louvred
//    windows in a plain rhythm, the stair bays stepped back with small balconies (some faced in red or ochre, one bay
//    painted ochre on 377014032), blank white gable ends.
//  - 264603269: white with a grey stair bay, the entrance under a small grey canopy, grilled doors.
//  - 377168818 / 377168819: low white walls and a white gable, a rust-orange gate.
//  - 718344590: a cream block over a marble base, roller windows, its glazed entrance.
//  - 718344591: mint green, a corner balcony with a white iron rail, white windows.
import type { CB, P } from './kit';
import type { RefModule } from './index';
import { house, mats, type Opening, type Balcony } from './facade';
import { tileEave , tilesAt } from './en125Kit';

type F = { a: P; b: P; L: number; h: number[]; ring: P[] };
const D: Record<number, F> = {
  264603269: { a: [67.4, 677.1], b: [61.3, 655.3], L: 22.6, h: [8.8, 11], ring: [[50.2, 658.1], [61.3, 655.3], [67.4, 677.1], [56, 680.1]] },
  377012114: { a: [45.9, 714], b: [36.4, 716.7], L: 9.9, h: [8.9, 9.5], ring: [[36.4, 716.7], [45.9, 714], [49.4, 726.7], [40, 729.3]] },
  377012115: { a: [56.6, 753.3], b: [49.4, 726.7], L: 27.6, h: [8.7, 9.4], ring: [[40, 729.3], [49.4, 726.7], [56.6, 753.3], [47.6, 755.6]] },
  377012117: { a: [59.8, 765.8], b: [56.6, 753.3], L: 12.9, h: [8.8, 9.5], ring: [[56.6, 753.3], [59.8, 765.8], [51.2, 767.9], [47.6, 755.6]] },
  377014026: { a: [25.6, 689.8], b: [41.8, 685.3], L: 16.8, h: [9.5, 10.3], ring: [[23.4, 681.4], [39.5, 676.9], [41.8, 685.3], [25.6, 689.8]] },
  377014029: { a: [27.3, 669.6], b: [36.7, 667], L: 9.8, h: [6.4, 10.3], ring: [[36.7, 667], [27.3, 669.6], [23, 654.7], [32.5, 652]] },
  377014032: { a: [30.6, 652.5], b: [25.9, 636.5], L: 16.7, h: [9.3, 10.2], ring: [[23, 654.7], [18.4, 638.6], [25.9, 636.5], [30.6, 652.5]] },
  377014037: { a: [22.4, 628.6], b: [19.5, 618.1], L: 10.9, h: [9.2, 10], ring: [[2.5, 622.6], [19.5, 618.1], [22.4, 628.6], [5.2, 632.9]] },
  718344590: { a: [-5.9, 463.7], b: [-0.2, 484.4], L: 21.5, h: [15, 17.6], ring: [[6.1, 460.5], [9.5, 471.6], [12, 481], [-0.2, 484.4], [-5.9, 463.7]] },
  718344591: { a: [-0.2, 484.4], b: [5.2, 502.9], L: 19.3, h: [14.6, 17.5], ring: [[12, 481], [14.3, 488.7], [17.2, 499.4], [5.2, 502.9], [-0.2, 484.4]] },
};

function build(cb: CB) {
  const wf = { c: '#f4f4f1', w: 0.08 };
  const rw = (s: number, y0 = 1.0, w = 1.0): Opening => ({ kind: 'win', s, w, y0, h: 1.2, col: '#efefeb', frame: wf, shutter: 0.75 });
  const H = (id: number, o: Partial<Parameters<typeof house>[1]> & { openings: Opening[] }) => { const d = D[id]; return house(cb, { a: d.a, b: d.b, ring: d.ring, eave: d.h[0], wall: mats.plaster('#f6f6f3'), ...o }); };
  const xs = (l: number, step: number) => { const n = Math.max(1, Math.round(l / step)); return Array.from({ length: n }, (_, k) => (k + 0.5) / n * l); };
  const fl = (id: number) => { const out: number[] = []; for (let y = 1.0; y < D[id].h[0] - 1.2; y += 2.9) out.push(y); return out; };
  const blocks: [number, string | null, string | null][] = [[377012114, null, null], [377012115, null, null], [377012117, null, null], [377014026, null, null], [377014029, null, null], [377014032, '#e8b85a', '#e0a04a'], [377014037, null, null]];
  for (const [id, bay, bal] of blocks) {
    const d = D[id], l = d.L, cols = xs(l, 2.6), mid = cols.length > 3 ? [Math.floor(cols.length / 3), Math.floor(2 * cols.length / 3)] : [];
    const op: Opening[] = [], bl: Balcony[] = [];
    fl(id).forEach((y, j) => cols.forEach((s, k) => { if (mid.includes(k) && j > 0) { op.push({ kind: 'french', s, w: 0.9, y0: y - 0.6, h: 2.0, col: '#efefeb', frame: wf, shutter: 0.6 }); bl.push({ s0: s - 0.75, s1: s + 0.75, y: y - 0.65, d: 0.7, rail: '#2c2c2c', edge: '#f2f2ee', ...(bal ? { solid: 0.9, front: bal } : {}) }); } else op.push(rw(s, y, k % 2 ? 0.8 : 1.1)); }));
    const h = H(id, { plinth: { y: 0.4, c: '#d9d7d0' }, bands: bay ? [{ y0: 0, y1: d.h[0], c: bay, s0: l * 0.45, s1: l * 0.62, p: 0.02 }] : [], openings: op, balconies: bl });
    tileEave(cb, h.F, l, h.g + d.h[0], '#c86a48', 0.6, 0.35);
  }
  { const d = D[264603269], l = d.L, h = H(264603269, { bands: [{ y0: 0, y1: d.h[0], c: '#6f7a86', s0: l * 0.35, s1: l * 0.48, p: 0.02 }], openings: [{ kind: 'door', s: l * 0.32, w: 0.9, y0: 0.05, h: 2.3, col: '#d9dbdc', fill: 'bars', frame: wf }, { kind: 'door', s: l * 0.5, w: 0.9, y0: 0.05, h: 2.3, col: '#d9dbdc', fill: 'bars', frame: wf },
      ...fl(264603269).flatMap((y) => [l * 0.12, l * 0.68, l * 0.88].map((s) => rw(s, y, 1.2)))] });
    cb.box(mats.plaster('#5f646a'), h.F, l * 0.27, l * 0.55, 0, 0.9, h.g + 2.6, h.g + 2.75); }
  { const d = D[718344590], l = d.L; H(718344590, { wall: mats.plaster('#efe6cc'), base: { y: 1.0, m: tilesAt('#e8e4dc', 0.6) }, openings: [{ kind: 'door', s: l * 0.55, w: 1.2, y0: 0.05, h: 2.5, col: '#efefeb', fill: 'glass', cols: 2, rows: 3, frame: wf }, ...fl(718344590).flatMap((y) => xs(l, 3.2).map((s) => rw(s, y + 0.2, 1.2)))] }); }
  { const d = D[718344591], l = d.L; H(718344591, { wall: mats.plaster('#dcefd6'), base: { y: 0.8, m: tilesAt('#cbbfae', 0.4) }, openings: fl(718344591).flatMap((y) => xs(l, 3.2).map((s) => rw(s, y + 0.2, 1.1))),
    balconies: fl(718344591).slice(1).map((y) => ({ s0: 0, s1: 3.0, y: y - 0.8, d: 1.0, rail: '#f2f2ee', edge: '#dcefd6', solid: 0.5, front: '#dcefd6' })) }); }
}

const mod: RefModule = {
  name: 'padrejorge-pj1',
  ids: [264603269, 377012114, 377012115, 377012117, 377014026, 377014029, 377014032, 377014037, 718344590, 718344591],
  build,
};
export default mod;
