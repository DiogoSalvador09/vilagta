// 1030999083 on Rua dos Pombais (audit round 29, 9 Dec 2026; Google Street View at the real pano (-609.3, -343) looking
// 247, 2026-05, reference only; data/sv-look r29_10). The game drew a blue-grey block on a rough stone ground floor with
// solid grey balconies. Street View: cream render, four storeys, roller windows, glass-fronted balconies, a white-clad
// box bay in the middle of the upper floors, the entrance up steps at the south end.
import type { CB, P } from './kit';
import type { RefModule } from './index';
import { house, mats } from './facade';
import { specFront } from './en125Kit';

const RING: P[] = [[-622.8, -343.7], [-617.9, -326.5], [-631.3, -323.4], [-636, -340.1]];

function build(cb: CB) {
  const h = specFront(cb, { a: [-617.9, -326.5], b: [-622.8, -343.7], L: 17.9, h: [12.7, 15.7], ring: RING },
    { wall: '#ecdcbc', dado: [0.5, '#e2d6be'], row: 'w d w w w w', up: 'B w w B B w', bal: '#c9ccce', balSolid: '#b8d4d8' }, house, mats);
  cb.box(mats.plaster('#f2f1ec'), h.F, 6.9, 9.7, 0, 0.6, h.g + 3.0, h.g + 6.6); cb.solid(h.F, 6.9, 9.7, 0, 0.6, h.g + 3.0, h.g + 6.6);
  // its south gable on Av. Dr. Álvaro Cunhal (round 47 audit, pano (-628.8, -313.6) looking 344): blank cream render
  house(cb, { a: [-631.3, -323.4], b: [-617.9, -326.5], ring: RING, mass: false, roof: false, eave: 12.7, wall: mats.plaster('#ecdcbc'), plinth: { y: 0.5, c: '#e2d6be' }, openings: [] });
}

const mod: RefModule = { name: 'audit-r29', ids: [1030999083], build };
export default mod;
