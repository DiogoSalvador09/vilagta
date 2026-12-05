// Avenida Fernando Salgueiro Maia: the white villa OSM 1293419432 (west fronts), from Ricardo's photo folder (Street
// View 2026-05). From the north: the garage with a white sectional door and small window under a tiled pent roof, the
// entrance with its arched fanlight in a cream frame; set back to the south, a green door under another tiled pent
// roof; the upper floor smaller, set back over them, with two green-shuttered windows under a tiled hip roof; cream
// trim. In front, a low white wall with grey railings, the grey double gate to the garage and a pedestrian gate.
import * as THREE from 'three';
import { paintMat, glassMat, front, rangeRoof } from './kit';
import type { CB, P } from './kit';
import type { RefModule } from './index';
import { mats } from './facade';

const RING: P[] = [[-1578.5, 134.9], [-1578.9, 143.8], [-1588.9, 143.4], [-1588.8, 139.8], [-1590.7, 139.7], [-1590.5, 134.4]];
function fr(a: P, b: P) { try { return front(a, b, RING); } catch { return front(b, a, RING); } }

function build(cb: CB) {
  const g = cb.base(RING), Y = (v: number) => g + v, G = 3.0, H = 5.9;
  const white = mats.plaster('#f6f6f3'), cream = paintMat('#ecdcb4', 0.7, 0), green = paintMat('#2f5a3a', 0.6, 0), grey = paintMat('#5d6468', 0.5, 0.4), gl = glassMat();
  cb.mass(paintMat('#f6f6f3', 0.9, 0), RING, Y(-0.5), Y(G));
  const A = fr([-1590.5, 134.4], [-1590.7, 139.7]);       // the garage and entrance front
  const B = fr([-1588.8, 139.8], [-1588.9, 143.4]);       // the set-back south part
  const north = (F: typeof A.F) => F.W(1, 0)[1] > F.W(0, 0)[1];   // s grows to the south
  const SA = (e: number) => (north(A.F) ? e : A.L - e), SB = (e: number) => (north(B.F) ? e : B.L - e);
  const bA = (m: THREE.Material, e0: number, e1: number, o0: number, o1: number, y0: number, y1: number) => cb.box(m, A.F, Math.min(SA(e0), SA(e1)), Math.max(SA(e0), SA(e1)), o0, o1, Y(y0), Y(y1));
  const bB = (m: THREE.Material, e0: number, e1: number, o0: number, o1: number, y0: number, y1: number) => cb.box(m, B.F, Math.min(SB(e0), SB(e1)), Math.max(SB(e0), SB(e1)), o0, o1, Y(y0), Y(y1));
  bA(white, 0, A.L, -0.02, 0.02, -0.3, G);
  bA(paintMat('#f2f2ee', 0.5, 0.1), 0.3, 2.9, 0, 0.04, 0, 2.3); for (let y = 0.45; y < 2.3; y += 0.45) bA(paintMat('#d8d8d4', 0.5, 0), 0.3, 2.9, 0.04, 0.05, y, y + 0.02);
  bA(cream, 0.2, 3.0, 0, 0.06, 2.3, 2.42);
  bA(gl, 1.2, 2.0, 0.04, 0.06, 1.7, 2.1);
  bA(cream, 3.5, 4.7, 0, 0.06, 0, 2.6); bA(paintMat('#e8e4da', 0.6, 0), 3.65, 4.55, 0.06, 0.08, 0, 2.4); bA(gl, 3.8, 4.4, 0.08, 0.09, 1.3, 2.3);
  rangeRoof(cb, A.F, A.L, 1.4, Y(G), 0.6, 0.25);
  bB(white, 0, B.L, -0.02, 0.02, -0.3, G);
  bB(green, 0.6, 1.7, 0.02, 0.06, 0, 2.3); bB(cream, 0.5, 1.8, 0, 0.04, 0, 2.4);
  bB(paintMat('#3a3c3e', 0.6, 0), 2.4, 3.2, 0.02, 0.05, 1.0, 1.9);
  rangeRoof(cb, B.F, B.L, 1.2, Y(G), 0.5, 0.25);
  // the upper floor, set back
  const U0 = -1.6, U1 = -9.0;
  cb.box(white, A.F, 0.2, A.L + 2.0, U1, U0, Y(G), Y(H));
  for (const e of [1.6, 3.8]) { bA(gl, e - 0.45, e + 0.45, U0, U0 + 0.02, G + 0.8, G + 2.2); for (const s of [e - 0.7, e + 0.7]) bA(green, s - 0.24, s + 0.24, U0 + 0.01, U0 + 0.05, G + 0.8, G + 2.2); bA(cream, e - 0.55, e + 0.55, U0, U0 + 0.06, G + 0.72, G + 0.8); }
  rangeRoof(cb, A.F.sub(0.2, U0, 0), A.L + 1.8, -U1 + U0, Y(H), 1.4, 0.35);
  // the front wall, rails and gates
  const O = 3.4;
  bA(white, -1.0, 0.0, O, O + 0.25, -0.3, 0.9); bA(white, 3.0, 3.4, O - 0.1, O + 0.35, -0.3, 1.8);
  for (let e = 0.1; e < 2.95; e += 0.15) bA(grey, e, e + 0.03, O + 0.08, O + 0.12, 0, 1.7);
  bA(grey, 0.0, 3.0, O + 0.06, O + 0.14, 1.65, 1.72);
  for (let e = 3.5; e < 4.6; e += 0.15) bA(grey, e, e + 0.03, O + 0.08, O + 0.12, 0, 1.6);
  bA(white, 4.7, A.L + 4.0, O, O + 0.25, -0.3, 0.6); for (let e = 4.8; e < A.L + 4.0; e += 0.15) bA(grey, e, e + 0.02, O + 0.1, O + 0.13, 0.6, 1.2);
  cb.solid(A.F, Math.min(SA(-1), SA(A.L + 4)), Math.max(SA(-1), SA(A.L + 4)), O, O + 0.25, Y(0), Y(1.0));
}

const mod: RefModule = { name: 'salgueiro-villa-432', ids: [1293419432], build };
export default mod;
