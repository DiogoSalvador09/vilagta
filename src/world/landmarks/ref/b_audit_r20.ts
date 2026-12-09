// Rua dos Fronteiriços, the terraced houses' street ends (audit round 20, 9 Dec 2026; Google Street View at the real
// pano (-796.3, 46.4) looking 75, 2026-05, reference only; data/sv-look r20_5). The plots run back east from the
// street; the game drew their west ends as a single-storey grey cottage with a hipped roof. Street View: modern white
// two-storey terraced houses, a projecting ground floor with a white sectional garage door per house over a stone-tile
// base, green-shuttered windows above, decorative parapets.
import type { CB, P } from './kit';
import type { RefModule } from './index';
import { house, mats } from './facade';
import { specFront, type FrontSpec } from './en125Kit';

type D = { a: P; b: P; L: number; h: number[]; ring: P[] };
const F: Record<number, D> = {
  1030997375: { a: [-788.1, 39.5], b: [-786.2, 46.4], L: 7.2, h: [4.3, 8.8], ring: [[-786.2, 46.4], [-788.1, 39.5], [-772.6, 35.1], [-770.6, 41.9]] },
  1030997374: { a: [-790.1, 32.3], b: [-788.1, 39.5], L: 7.5, h: [5.0, 8.8], ring: [[-788.1, 39.5], [-790.1, 32.3], [-774.4, 28.1], [-772.6, 35.1]] },
};
const S: Record<number, FrontSpec> = {
  1030997375: { wall: '#f6f6f3', dado: [0.7, '#d9cdb4'], row: '- -', up: 'l:#2f6a46 l:#2f6a46', eaveH: 6.0, parapet: 0.6, floors: 1 },
  1030997374: { wall: '#f6f6f3', dado: [0.7, '#d9cdb4'], row: '- -', up: 'l:#2f6a46 l:#2f6a46', eaveH: 6.0, parapet: 0.6, floors: 1 },
};

// the projecting ground-floor garage blocks in front of them: the machine-detected footprints -89 / -619 drew them as
// hipped-roof cottages with a brown door; Street View: flat-topped white blocks ~4.5 m high with a parapet, one white
// sectional garage door each, a stone-tile base
const G: [number, P[], P, P][] = [
  [-89, [[-791.1, 49.1], [-792, 42.3], [-788, 41.8], [-787.1, 48.5]], [-792, 42.3], [-791.1, 49.1]],
  [-619, [[-791.4, 31.1], [-790.2, 38.3], [-794.4, 39], [-795.6, 31.8]], [-795.6, 31.8], [-794.4, 39]],
];

function build(cb: CB) {
  for (const id of [1030997375, 1030997374]) specFront(cb, F[id], S[id], house, mats);
  for (const [, ring, a, b] of G) {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    house(cb, { a, b, ring, eave: 4.5, parapet: 4.9, wall: mats.plaster('#f6f6f3'), base: { y: 0.7, m: mats.stone('#d9cdb4') }, cornice: '#efeeea', roof: '#e2e0da',
      openings: [{ kind: 'door2', s: L / 2, w: 2.6, y0: 0.05, h: 2.6, col: '#f4f4f1', fill: 'alu', shutter: 1, frame: { c: '#f4f4f1', w: 0.08 } }] });
  }
}

const mod: RefModule = { name: 'audit-r20', ids: [1030997375, 1030997374], dropExtras: [-89, -619], build };
export default mod;
