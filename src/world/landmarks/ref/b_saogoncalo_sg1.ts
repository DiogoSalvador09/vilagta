// Rua São Gonçalo de Lagos (x -155 .. 52, z 378 .. 432), from Diogo's Street View shots (data/refs/sv, 2026-05;
// reference only).
//  - 377158134: white over a pink marble base: a glazed shopfront (an estate agent) and the open passage through the
//    block.      - 377158137: pink over a ground floor faced in pale stone blocks, roller windows in stone surrounds.
//  - 377271873: faced in pale stone blocks, nº 20: a white door under a fanlight with a panel of blue azulejos above,
//    roller windows, a dark-framed window; pink upper floors.
//  - 377324459 / 377324460 / 377324461: white, dark marble plinths, wide brown-framed windows and roller windows, dark
//    timber balconies upstairs, a glazed entrance deep in a white frame.
//  - 717516789 / 717516791: the old factory's long wall: whitewash flaking over brick, bricked-up openings, a moulded
//    cornice with diamond panels.
import type { CB, P } from './kit';
import type { RefModule } from './index';
import { tilesAt } from './en125Kit';
import { house, mats, type Opening } from './facade';

type F = { a: P; b: P; L: number; h: number[]; ring: P[] };
const D: Record<number, F> = {
  377158134: { a: [-140.1, 428.4], b: [-150.4, 431.1], L: 10.6, h: [12.3, 13.7], ring: [[-154.7, 444.9], [-157.8, 433], [-154.5, 432.2], [-153.9, 434.7], [-149.8, 433.6], [-150.4, 431.1], [-140.1, 428.4], [-139.5, 430.7], [-135.8, 429.8], [-136.4, 427.4], [-133.3, 426.6], [-130.7, 436.4], [-144.2, 439.8], [-143.6, 442.1]] },
  377158137: { a: [-118.9, 422.7], b: [-127.4, 425], L: 8.8, h: [8.7, 12.1], ring: [[-133.3, 426.6], [-131.5, 426.1], [-130.6, 429.4], [-126.5, 428.3], [-127.4, 425], [-118.9, 422.7], [-115.7, 434.6], [-125, 437.1], [-125.5, 435.1], [-130.7, 436.4]] },
  377271873: { a: [-151.5, 418.7], b: [-135.4, 414.6], L: 16.6, h: [13.8, 15.9], ring: [[-135.4, 414.6], [-151.5, 418.7], [-154.2, 408.1], [-152.8, 407.8], [-153.5, 404.9], [-142.3, 402.1], [-141.7, 404.9], [-138, 403.9]] },
  377324459: { a: [-127.4, 425], b: [-131.5, 426.1], L: 4.2, h: [7.1, 12.1], ring: [[-131.5, 426.1], [-127.4, 425], [-126.5, 428.3], [-130.6, 429.4]] },
  377324460: { a: [-136.4, 427.4], b: [-140.1, 428.4], L: 3.8, h: [12.4, 12.4], ring: [[-140.1, 428.4], [-136.4, 427.4], [-135.8, 429.8], [-139.5, 430.7]] },
  377324461: { a: [-150.4, 431.1], b: [-154.5, 432.2], L: 4.2, h: [6.4, 11], ring: [[-154.5, 432.2], [-150.4, 431.1], [-149.8, 433.6], [-153.9, 434.7]] },
  717516789: { a: [51.6, 378.1], b: [32.8, 383], L: 19.4, h: [14.4, 16.3], ring: [[55.3, 391.7], [36.6, 396.8], [32.8, 383], [51.6, 378.1]] },
  717516791: { a: [14.7, 387.9], b: [-4, 393], L: 19.4, h: [14.3, 16.1], ring: [[18.5, 401.7], [0, 407], [-4, 393], [14.7, 387.9]] },
};

function build(cb: CB) {
  const wf = { c: '#f4f4f1', w: 0.08 }, st = { c: '#e6dccb', w: 0.16, p: 0.03, stone: true }, br = { c: '#4a3326', w: 0.08 };
  const rw = (s: number, y0 = 1.0, w = 1.1, frame: Opening['frame'] = wf): Opening => ({ kind: 'win', s, w, y0, h: 1.2, col: '#efefeb', frame, shutter: 0.8 });
  const H = (id: number, o: Partial<Parameters<typeof house>[1]> & { openings: Opening[] }) => { const d = D[id]; return house(cb, { a: d.a, b: d.b, ring: d.ring, eave: d.h[0], wall: mats.plaster('#f6f6f3'), ...o }); };
  const up = (id: number, fr: number[], frame: Opening['frame'] = wf) => { const out: Opening[] = []; for (let y = 3.9; y < D[id].h[0] - 1.2; y += 2.9) for (const f of fr) out.push(rw(D[id].L * f, y, 1.1, frame)); return out; };
  const blocks = tilesAt('#e8e0d0', 0.45), pink = mats.plaster('#f2c8b8');
  { const l = D[377158134].L; H(377158134, { base: { y: 3.0, m: tilesAt('#d9b4a8', 0.5) }, openings: [{ kind: 'french', s: l * 0.2, w: 2.6, y0: 0.1, h: 2.6, col: '#3a3d40', fill: 'glass', cols: 1, rows: 1, frame: { c: '#3a3d40', w: 0.06 } }, { kind: 'door2', s: l * 0.62, w: 2.6, y0: 0.0, h: 2.8, col: '#efeeea', fill: 'plain', frame: 'none', depth: 6 }, ...up(377158134, [0.2, 0.62, 0.9])] }); }
  { const l = D[377158137].L; H(377158137, { wall: pink, base: { y: 3.0, m: blocks }, openings: [rw(l * 0.25, 1.0, 1.1, st), rw(l * 0.75, 1.0, 1.1, st), ...up(377158137, [0.25, 0.75], st)] }); }
  { const l = D[377271873].L, h = H(377271873, { wall: pink, base: { y: 3.0, m: blocks }, openings: [{ kind: 'win', s: l * 0.2, w: 1.4, y0: 0.9, h: 1.3, col: '#2c3136', fill: 'glass', frame: st }, { kind: 'door', s: l * 0.45, w: 1.0, y0: 0.05, h: 2.5, col: '#f4f4f1', fill: 'glass', cols: 1, rows: 2, frame: st, arch: 0.1 }, rw(l * 0.72, 1.0, 1.1, st), rw(l * 0.92, 1.0, 1.0, st), ...up(377271873, [0.2, 0.45, 0.72, 0.92])] });
    cb.box(mats.azulejo('#2f4f9f', '#5a7abf'), h.F, l * 0.45 - 0.8, l * 0.45 + 0.8, 0, 0.02, h.g + 2.75, h.g + 3.35); }
  for (const id of [377324459, 377324460, 377324461]) { const l = D[id].L;
    H(id, { plinth: { y: 0.6, c: '#5f646a', stone: true }, openings: id === 377324461 ? [{ kind: 'door2', s: l * 0.55, w: 1.8, y0: 0.05, h: 2.5, col: '#4a3326', fill: 'glass', cols: 2, rows: 2, frame: wf, depth: 1.4 }] : [{ kind: 'win', s: l * 0.45, w: Math.min(2.6, l - 0.8), y0: 0.8, h: 1.2, col: '#4a3326', fill: 'glass', cols: 3, rows: 1, frame: br }],
      balconies: [{ s0: 0.2, s1: l - 0.2, y: 3.1, d: 0.8, rail: '#4a3326', edge: '#f2f2ee', solid: 0.9, front: '#4a3326' }] }); }
  for (const id of [717516789, 717516791]) { const l = D[id].L, n = Math.max(2, Math.round(l / 4));
    H(id, { eave: Math.min(D[id].h[0], 5.5), wall: mats.weathered('#ece6da'), plinth: { y: 0.5, c: '#d6c9b4' }, bands: [{ y0: 4.2, y1: 4.5, c: '#e6ded0', p: 0.06 }],
      openings: Array.from({ length: n }, (_, k): Opening => ({ kind: 'win', s: (k + 0.5) * l / n, w: 1.6, y0: 1.0, h: 1.8, depth: 0.04, col: '#e2d6c4', fill: 'plain', frame: { c: '#e6ded0', w: 0.12 } })) }); }
}

const mod: RefModule = {
  name: 'saogoncalo-sg1',
  ids: [377158134, 377158137, 377271873, 377324459, 377324460, 377324461, 717516789, 717516791],
  build,
};
export default mod;
