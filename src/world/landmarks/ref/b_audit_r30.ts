// Rua da Leitaria nº 12 (audit round 30, 9 Dec 2026; Google Street View at the real pano (-1043.5, 337.9) looking 258,
// 2026-05, reference only; data/sv-look r30_3, r30_9): the east end of the machine-detected block -482 (a plain grey
// wall with three windows in the game). Street View: a single-storey cream house, a tall parapet with four ochre-yellow
// diamonds between two yellow bands, yellow-framed openings left to right a roller window, the glazed door (nº 12) on a
// step, a roller window; a stone-tile base by the door. s runs from the south end (right in the photo) northwards.
import type { CB, P } from './kit';
import type { RefModule } from './index';
import { house, mats } from './facade';

const RING: P[] = [[-1064.1, 365], [-1065.6, 355.6], [-1055.6, 354.1], [-1056.6, 347.2], [-1062.3, 348.1], [-1064, 337.4], [-1057.8, 336.5], [-1058.1, 334.5], [-1049.5, 333.2], [-1049.47, 333.4], [-1047.99, 342.69], [-1045, 362]];   // the east edge split at the front's ends

function build(cb: CB) {
  const A: P = [-1049.5, 333.2], u: P = [4.5 / 29.15, 28.8 / 29.15], at = (s: number): P => [A[0] + u[0] * s, A[1] + u[1] * s];
  const y = '#e6c25a', yf = { c: y, w: 0.14, p: 0.02 };
  const h = house(cb, { a: at(9.8), b: at(0.2), ring: RING, eave: 3.3, parapet: 4.6, wall: mats.plaster('#f2ead2'),
    plinth: { y: 0.5, c: '#c9b8a4', stone: true },
    bands: [{ y0: 3.3, y1: 3.48, c: y, p: 0.05 }, { y0: 4.45, y1: 4.6, c: y, p: 0.04 }],
    openings: [{ kind: 'win', s: 1.9, w: 1.1, y0: 1.0, h: 1.3, col: '#efefeb', frame: yf, shutter: 0.75 },
      { kind: 'door', s: 5.0, w: 0.9, y0: 0.15, h: 2.3, col: '#f4f4f1', fill: 'glass', cols: 2, rows: 3, frame: yf },
      { kind: 'win', s: 8.0, w: 1.1, y0: 1.0, h: 1.3, col: '#efefeb', frame: yf, shutter: 0.75 }] });
  for (const s of [1.4, 4.4, 7.4]) cb.box(mats.plaster(y), h.F, s, s + 1.4, 0, 0.02, h.g + 3.75, h.g + 4.2);
}

const mod: RefModule = { name: 'audit-r30', ids: [], dropExtras: [-482], build };
export default mod;
