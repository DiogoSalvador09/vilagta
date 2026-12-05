// Avenida Fernando Salgueiro Maia: the salmon-orange two-storey house OSM 1293419382 (west front, on the side street),
// from Ricardo's photo folder (Street View 2026-05). From the south: the white grille door in a white panel, a plain
// open doorway in a grey frame, white-shuttered windows; a grey marble skirting; a white band at the first floor; above
// it a long balcony with a white iron rail and windows with white roller shutters.
import * as THREE from 'three';
import { paintMat, glassMat, front } from './kit';
import type { CB, P } from './kit';
import type { RefModule } from './index';
import { mats } from './facade';

const RING: P[] = [[-1578.0, 148.5], [-1578.4, 157.2], [-1591.7, 156.6], [-1591.3, 147.8]];
const G = 3.1, H = 6.4;

function build(cb: CB) {
  let F: ReturnType<typeof front>['F'], L: number;
  try { ({ F, L } = front([-1591.7, 156.6], [-1591.3, 147.8], RING)); } catch { ({ F, L } = front([-1591.3, 147.8], [-1591.7, 156.6], RING)); }
  const g = cb.base(RING), Y = (v: number) => g + v;
  const south = F.W(1, 0)[1] < F.W(0, 0)[1], S = (e: number) => (south ? e : L - e);   // e: metres from the south end
  const box = (m: THREE.Material, e0: number, e1: number, o0: number, o1: number, y0: number, y1: number) => { const a = S(e0), b = S(e1); cb.box(m, F, Math.min(a, b), Math.max(a, b), o0, o1, Y(y0), Y(y1)); };
  const white = paintMat('#f4f4f1', 0.6, 0), grey = paintMat('#9a9c9c', 0.4, 0.1), gl = glassMat(), shut = paintMat('#ecece8', 0.5, 0);
  cb.mass(paintMat('#e8826a', 0.9, 0), RING, Y(-0.5), Y(H));
  box(mats.plaster('#e8826a'), 0, L, -0.02, 0.02, -0.3, H);
  box(grey, 0, L, 0, 0.04, -0.3, 0.35);
  box(white, 0, L, 0, 0.12, G - 0.15, G + 0.05);
  box(white, -0.02, L + 0.02, -0.02, 0.15, H - 0.1, H + 0.08);
  // ground floor
  box(white, 0.6, 2.1, 0, 0.04, 0, 2.6); box(paintMat('#3a3c3e', 0.6, 0.2), 0.85, 1.85, 0.04, 0.06, 0, 2.3);
  for (let e = 0.9; e < 1.85; e += 0.12) box(white, e, e + 0.03, 0.06, 0.09, 0, 2.3);
  box(paintMat('#c9c9c4', 0.5, 0), 2.6, 3.9, 0, 0.06, 0, 2.45); box(paintMat('#2e2a26', 0.95, 0), 2.75, 3.75, 0.0, 0.07, 0, 2.3);
  for (const e of [5.0, 7.2]) {
    box(gl, e - 0.6, e + 0.6, 0.0, 0.02, 0.9, 2.2); box(white, e - 0.65, e + 0.65, 0, 0.05, 0.85, 0.9);
    for (const se of [e - 0.9, e + 0.9]) box(shut, se - 0.3, se + 0.3, 0.02, 0.06, 0.9, 2.2);
  }
  // first floor: balcony and roller-shuttered windows
  box(paintMat('#e8826a', 0.9, 0), 3.8, L - 0.1, 0, 1.0, G - 0.25, G + 0.2);
  box(white, 3.8, L - 0.1, 0.94, 1.0, G + 1.1, G + 1.16);
  for (let e = 3.85; e < L - 0.1; e += 0.5) box(white, e, e + 0.03, 0.95, 0.99, G + 0.2, G + 1.1);
  for (const e of [5.0, 7.2]) { box(gl, e - 0.7, e + 0.7, 0, 0.02, G + 0.4, G + 2.4); box(shut, e - 0.7, e + 0.7, 0.01, 0.04, G + 1.9, G + 2.4); box(white, e - 0.75, e + 0.75, 0, 0.06, G + 2.4, G + 2.5); }
  box(gl, 1.0, 2.0, 0, 0.02, G + 0.9, G + 2.2); box(shut, 1.0, 2.0, 0.01, 0.04, G + 1.8, G + 2.2);
  cb.solid(F, 0, L, -0.1, 0, Y(0), Y(H));
}

const mod: RefModule = { name: 'salgueiro-salmon-382', ids: [1293419382], build };
export default mod;
