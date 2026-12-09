// Intermarché (w173661466, north of the station), its shopfront on the WEST side over the car park, from Google Street
// View looked up from the car park (2026-05, reference only; data/sv-look im-w, 9 Dec 2026): a red lower wall with
// shop glazing and the glazed entrance doors, a white canopy band all along, orange cladding over it to the north and
// brown-orange panels to the south with the Intermarché lettering. s from the north.
import type { CB, P } from './kit';
import type { RefModule } from './index';
import { house, mats, type Opening } from './facade';
import { paintMat } from './kit';
import { panel, sign } from './en125Kit';

const RING: P[] = [[-323.9, -536.2], [-334.4, -574.3], [-278.6, -589.4], [-275.5, -579.9], [-279.2, -578.9], [-273.4, -557.8], [-281.3, -555.6], [-279.3, -548.3]];

function build(cb: CB) {
  const alu = { c: '#d9dbdc', w: 0.08 };
  const glaze = (s0: number, s1: number): Opening => ({ kind: 'french', s: (s0 + s1) / 2, w: s1 - s0, y0: 0.4, h: 2.4, col: '#d9dbdc', fill: 'glass', cols: Math.max(1, Math.round((s1 - s0) / 1.4)), rows: 1, frame: alu });
  const h = house(cb, {
    a: [-334.4, -574.3], b: [-323.9, -536.2], ring: RING, eave: 5.6, wall: mats.plaster('#c83a2e'), plinth: { y: 0.4, c: '#8a2a22' },
    openings: [glaze(6.0, 11.0), glaze(12.0, 17.0), { kind: 'door2', s: 26.0, w: 3.6, y0: 0.05, h: 2.7, col: '#d9dbdc', fill: 'glass', cols: 2, rows: 1, frame: alu }, glaze(28.6, 31.4)],
  });
  const F = h.F, g = h.g;
  cb.box(paintMat('#f2f2f0', 0.75, 0), F, 0, h.L, 0, 0.7, g + 3.0, g + 3.85);           // the white canopy band
  cb.box(paintMat('#e8642c', 0.7, 0), F, 0, 21.0, 0, 0.1, g + 3.85, g + 5.9);           // orange cladding (north)
  for (let s = 0; s < 21; s += 3.0) cb.box(paintMat('#d4571f', 0.7, 0), F, s, s + 0.04, 0.1, 0.12, g + 3.85, g + 5.9);
  cb.box(paintMat('#b85a30', 0.7, 0), F, 21.0, h.L, 0, 0.1, g + 3.85, g + 5.9);          // brown-orange panels (south)
  for (let s = 21; s < h.L; s += 1.2) cb.box(paintMat('#a44e28', 0.7, 0), F, s, s + 0.03, 0.1, 0.12, g + 3.85, g + 5.9);
  sign(cb, F, g, 32.0, 4.2, 8.0, 1.3, panel('#b85a30', [{ t: 'Intermarché', c: '#ffffff', s: 0.82, font: '700 {px}px Arial, sans-serif' }], 1024, 160), 0.14);
}

const mod: RefModule = { name: 'intermarche', ids: [173661466], build };
export default mod;
