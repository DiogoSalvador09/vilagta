// Bombeiros Voluntários: the two-storey wing between the HQ and the engine garage on Rua dos Combatentes da Grande
// Guerra (nº 62; not in OSM: the 2023 ortho and the Esri imagery show its flat grey roof filling the gap, x -471..-446),
// from Ricardo's Street View shot (2020-08) and his note (5 Dec: "o espaço livre ainda é quartel"). North front; e from
// the east end (the HQ side, the viewer's left). White render; sixteen bays between grey pilasters, each with a tall
// red-framed window upstairs and a short one high on the ground floor; grey bands under each row; a white parapet;
// red downpipes; the lower wall white and stained.
import * as THREE from 'three';
import { paintMat, glassMat, front } from './kit';
import type { CB, P } from './kit';
import type { RefModule } from './index';
import { mats } from './facade';
import { tileMat, hipRoof } from '../kit';

const RING: P[] = [[-475.7, 309.5], [-453.0, 304.7], [-448.8, 321.6], [-470.9, 327.1]];

function build(cb: CB) {
  let F: ReturnType<typeof front>['F'], L: number;
  try { ({ F, L } = front([-475.7, 309.5], [-453.0, 304.7], RING)); } catch { ({ F, L } = front([-453.0, 304.7], [-475.7, 309.5], RING)); }
  const g = cb.base(RING), Y = (v: number) => g + v, H = 8.0;
  const n = [F.W(0, 1)[0] - F.W(0, 0)[0], F.W(0, 1)[1] - F.W(0, 0)[1]], t = [F.W(1, 0)[0] - F.W(0, 0)[0], F.W(1, 0)[1] - F.W(0, 0)[1]];
  const toLeft = t[0] * -n[1] + t[1] * n[0] > 0, S = (e: number) => (toLeft ? L - e : e);
  const box = (m: THREE.Material, e0: number, e1: number, o0: number, o1: number, y0: number, y1: number) => { const a = S(e0), b = S(e1); cb.box(m, F, Math.min(a, b), Math.max(a, b), o0, o1, Y(y0), Y(y1)); };
  const white = paintMat('#f1f0eb', 0.85, 0), grey = paintMat('#a9aaa8', 0.85, 0), red = paintMat('#a8232b', 0.5, 0.1), gl = glassMat();
  const curtain = paintMat('#e9e6e0', 0.9, 0);
  cb.mass(paintMat('#f1f0eb', 0.9, 0), RING, Y(-0.5), Y(H));
  box(mats.weathered('#efeee8'), 0, L, -0.02, 0.02, -0.3, H);
  box(white, -0.02, L + 0.02, 0, 0.12, 6.6, H);                    // parapet
  box(grey, -0.02, L + 0.02, 0, 0.16, H - 0.12, H);
  box(grey, 0, L, 0, 0.1, 1.72, 2.05);                             // band under the ground-floor windows
  box(grey, 0, L, 0, 0.1, 2.9, 3.0);
  box(grey, 0, L, 0, 0.12, 4.3, 4.42);                             // sill band upstairs
  const NB = 16, BW = L / NB;
  for (let i = 0; i <= NB; i++) { const e = i * BW; box(grey, e - 0.22, e + 0.22, 0, 0.08, 1.72, 6.6); }
  for (let i = 0; i < NB; i++) {
    const c = (i + 0.5) * BW;
    for (const [y0, y1] of [[4.42, 6.3], [2.05, 2.9]]) {
      box(red, c - 0.44, c + 0.44, 0.0, 0.06, y0, y1);
      box(gl, c - 0.37, c + 0.37, 0.03, 0.07, y0 + 0.07, y1 - 0.07);
      box(red, c - 0.03, c + 0.03, 0.06, 0.09, y0 + 0.05, y1 - 0.05);
      if (y0 > 4) { box(red, c - 0.4, c + 0.4, 0.06, 0.09, y1 - 0.5, y1 - 0.45); box(curtain, c - 0.36, c + 0.36, 0.0, 0.035, y0 + 0.4, y1 - 0.55); }
    }
  }
  // red downpipes
  for (const f of [0.31, 0.44, 0.69, 0.92]) { const e = f * L; box(red, e - 0.05, e + 0.05, 0.1, 0.2, 0, H - 0.1); }
  cb.solid(F, 0, L, -0.3, 0.12, Y(0), Y(H));
  // the roof: as on the HQ next door, a white eave slab and a hipped roof of the same tiles (Ricardo 5 Dec)
  const D = 17.8, sc = S(12.0);
  cb.box(white, F, sc - 11.75, sc + 11.75, -D, 0.15, Y(H - 0.3), Y(H));
  cb.geo(tileMat('#b27c5c'), hipRoof(23.2, D, 1.45, 0.45), F, sc, -D / 2, Y(H));
}

const mod: RefModule = { name: 'bombeiros-annex', ids: [], build };
export default mod;
