// Avenida Fernando Salgueiro Maia: the modern white villa OSM 1300296334 (north fronts), from Ricardo's photo folder
// (Street View 2026-05). Stacked flat-roofed white volumes with thin projecting roof slabs; the west block on the street
// line is the garage, its dark-grey sectional door in a deep grey frame; to the east the house steps back behind a low
// white wall topped with white vertical slats, a terrace on the first floor under an overhanging slab, a smaller
// volume on top.
import * as THREE from 'three';
import { paintMat, glassMat, front } from './kit';
import type { CB, P } from './kit';
import type { RefModule } from './index';
import { mats } from './facade';

const RING: P[] = [[-1406.5, 282.6], [-1405.6, 288.0], [-1402.2, 287.7], [-1401.1, 293.1], [-1411.1, 294.2], [-1410.6, 282.9]];
function fr(a: P, b: P) { try { return front(a, b, RING); } catch { return front(b, a, RING); } }

function build(cb: CB) {
  const g = cb.base(RING), Y = (v: number) => g + v, G = 3.2;
  const white = mats.plaster('#f6f6f3'), wp = paintMat('#f6f6f3', 0.6, 0), grey = paintMat('#5a5e62', 0.5, 0.3), gl = glassMat();
  cb.mass(paintMat('#f6f6f3', 0.9, 0), RING, Y(-0.5), Y(G));
  // garage block
  const A = fr([-1410.6, 282.9], [-1406.5, 282.6]);
  cb.box(white, A.F, 0, A.L, -0.02, 0.02, Y(-0.3), Y(G));
  cb.box(grey, A.F, 0.2, A.L - 0.2, 0, 0.35, Y(-0.3), Y(G - 0.2));
  cb.box(paintMat('#2e3134', 0.5, 0.3), A.F, 0.45, A.L - 0.45, 0.35, 0.38, Y(0), Y(G - 0.5));
  for (let y = 0.4; y < G - 0.5; y += 0.4) cb.box(paintMat('#3a3d40', 0.5, 0.3), A.F, 0.45, A.L - 0.45, 0.38, 0.39, Y(y), Y(y + 0.03));
  // the recessed house: terrace, slab, top volume
  const B = fr([-1405.6, 288.0], [-1402.2, 287.7]);
  cb.box(white, B.F, 0, B.L, -0.02, 0.02, Y(-0.3), Y(G));
  cb.box(gl, B.F, 0.5, B.L - 0.5, 0.02, 0.04, Y(0.3), Y(2.5));
  const up: P[] = [[-1405.0, 288.8], [-1401.3, 292.0], [-1410.9, 293.4], [-1410.5, 287.0]];
  void up;
  const H2 = G + 2.9;
  cb.box(white, B.F, -4.6, B.L, -5.2, -1.0, Y(G), Y(H2));
  cb.box(gl, B.F, -3.8, -0.5, -1.0, -0.98, Y(G + 0.3), Y(H2 - 0.5));
  cb.box(wp, B.F, -5.0, B.L + 0.4, -5.4, 0.6, Y(H2), Y(H2 + 0.2));          // the overhanging slab
  cb.box(wp, B.F, -4.6, B.L, -0.05, 0.05, Y(G), Y(G + 1.0));                // terrace parapet
  cb.box(white, B.F, -3.0, 0.5, -5.0, -2.2, Y(H2 + 0.2), Y(H2 + 2.6));
  cb.box(wp, B.F, -3.3, 0.8, -5.2, -1.9, Y(H2 + 2.6), Y(H2 + 2.75));
  cb.box(wp, A.F, -0.2, A.L + 0.3, -0.1, 0.4, Y(G), Y(G + 0.2));
  // the street wall with white slats in front of the recessed part
  const O = 5.0 + 0.3;
  cb.box(wp, B.F, -0.8, B.L + 6.0, O, O + 0.25, Y(-0.3), Y(0.8));
  for (let s = -0.75; s < B.L + 6.0; s += 0.14) cb.box(wp, B.F, s, s + 0.05, O + 0.1, O + 0.15, Y(0.8), Y(1.6));
  cb.box(wp, B.F, -0.8, B.L + 6.0, O + 0.08, O + 0.17, Y(1.6), Y(1.65));
  cb.solid(B.F, -0.8, B.L + 6.0, O, O + 0.25, Y(0), Y(1.6));
  void THREE;
}

const mod: RefModule = { name: 'salgueiro-villa-334', ids: [1300296334], build };
export default mod;
