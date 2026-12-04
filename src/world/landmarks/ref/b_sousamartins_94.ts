// Rua Dr. Sousa Martins 94 (OSM 282020988), the low corner house, from Diogo's photos (Street View 2026-05), on its
// align.json north front (s from the east): white, a moulded cornice under an ochre parapet with raised steps; two
// windows behind white folding security grilles in plain stone frames, a small lamp over each.
import { paintMat } from './kit';
import type { CB } from './kit';
import type { RefModule } from './index';
import { house, mats } from './facade';

function build(cb: CB) {
  const ochre = '#e3c47f';
  const h = house(cb, {
    a: [-62.5, -69.9], b: [-74.5, -66.7], ring: [[-62.5, -69.9], [-74.5, -66.7], [-73.2, -61.7], [-61.2, -64.8]],
    eave: 3.0, parapet: 3.9, wall: mats.plaster('#f4f3ee'), plinth: { y: 0.3, c: '#dcdad3' },
    bands: [{ y0: 2.85, y1: 3.0, c: '#ece7da', p: 0.08 }, { y0: 3.0, y1: 3.9, c: ochre, p: 0.03 }],
    openings: [7.0, 10.9].map((s) => ({ kind: 'win' as const, s, w: 1.0, y0: 0.85, h: 1.45, col: '#efefea', fill: 'iron' as const, frame: { c: '#e9e6dc', w: 0.12, stone: true } })),
  });
  // the raised steps of the parapet, their cornice; the folding grilles' bars; the little lamps
  for (const [s0, s1] of [[1.0, 5.5], [8.0, h.L]] as const) {
    cb.box(mats.plaster(ochre), h.F, s0, s1, -0.22, 0.03, h.g + 3.9, h.g + 4.25);
    cb.box(paintMat('#e9e1cc', 0.7, 0), h.F, s0 - 0.05, s1, -0.22, 0.08, h.g + 4.25, h.g + 4.35);
  }
  for (const s of [7.0, 10.9]) {
    for (let k = -4; k <= 4; k++) cb.box(paintMat('#f2f2ee', 0.5, 0.2), h.F, s + k * 0.11 - 0.012, s + k * 0.11 + 0.012, -0.08, -0.06, h.g + 0.85, h.g + 2.3);
    cb.box(paintMat('#3a3a3a', 0.5, 0.3), h.F, s - 0.07, s + 0.07, 0, 0.08, h.g + 2.5, h.g + 2.62);
  }
}

const mod: RefModule = { name: 'sousamartins-94', ids: [282020988], build };
export default mod;
