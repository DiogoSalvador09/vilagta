// 377012090 at the corner of Av. Ministro Duarte Pacheco and Av. Eng. Sebastião Ramirez (audit rounds 38 / 49; Google
// Street View at the real pano (-54.7, 805.3) looking 36, 2026-05, reference only; data/sv-look r38_3, r49_0). The game
// drew a modern block with full-length slab balconies over a grey ground floor. Street View: a 1960s three-storey block,
// white render, a hipped red tile roof; its south end a near-blank gable with one column of small windows; along its
// long west side, bays of recessed balconies with ochre-orange fronts between plain white bays with roller windows.
import type { CB, P } from './kit';
import type { RefModule } from './index';
import { house, mats } from './facade';
import { rangeRoof } from './kit';
import { specFront } from './en125Kit';

const RING: P[] = [[-42.7, 772], [-38.3, 789.6], [-49.7, 792.6], [-53.9, 774.8]];

function build(cb: CB) {
  // the long west side (s from the south)
  const w = specFront(cb, { a: [-53.9, 774.8], b: [-49.7, 792.6], L: 18.3, h: [9, 9.8], ring: RING },
    { wall: '#f6f6f3', dado: [0.4, '#d9d7d0'], row: 'w w d w w w', up: 'w B w w B w', bal: '#e8a050', balSolid: '#e8a050' }, house, mats);
  // the south end: blank but for a column of small windows near its east corner
  house(cb, { a: [-49.7, 792.6], b: [-38.3, 789.6], ring: RING, mass: false, roof: false, eave: 9, wall: mats.plaster('#f6f6f3'), plinth: { y: 0.4, c: '#d9d7d0' },
    openings: [1.2, 4.1, 7.0].map((y) => ({ kind: 'win' as const, s: 8.8, w: 0.7, y0: y, h: 0.9, col: '#efefeb', frame: { c: '#f4f4f1', w: 0.08 }, shutter: 0.6 })) });
  rangeRoof(cb, w.F, 18.3, 11.8, w.g + 9.0, 2.0, 0.4, '#c25b3c');
}

const mod: RefModule = { name: 'audit-r49', ids: [377012090], build };
export default mod;
