// Rua Manuel Caldeira: OSM 1300728545, a yellow single-storey house, from Ricardo's photo folder (Street View 2026-05).
// Yellow render between white corner pilasters over a blue dado; a white cornice and a parapet of yellow panels in
// white frames; a white door with a diamond grille glazing between two white-framed windows with roller shutters.
import * as THREE from 'three';
import { paintMat, glassMat, front } from './kit';
import type { CB, P } from './kit';
import type { RefModule } from './index';
import { mats } from './facade';

const RING: P[] = [[-885.8, -19.3], [-888.9, -26.4], [-881.1, -30.0], [-877.7, -22.8]];

function build(cb: CB) {
  let F: ReturnType<typeof front>['F'], L: number;
  try { ({ F, L } = front([-888.9, -26.4], [-885.8, -19.3], RING)); } catch { ({ F, L } = front([-885.8, -19.3], [-888.9, -26.4], RING)); }
  const g = cb.base(RING), Y = (v: number) => g + v, H = 4.6;
  const wp = paintMat('#f6f6f3', 0.6, 0), gl = glassMat(), shut = paintMat('#ecece8', 0.5, 0), blue = paintMat('#2a5aa8', 0.6, 0);
  const box = (m: THREE.Material, s0: number, s1: number, o0: number, o1: number, y0: number, y1: number) => cb.box(m, F, s0, s1, o0, o1, Y(y0), Y(y1));
  cb.mass(paintMat('#f0c830', 0.9, 0), RING, Y(-0.5), Y(H));
  box(mats.plaster('#f2cc34'), 0, L, -0.02, 0.02, -0.3, H);
  box(blue, 0, L, 0, 0.04, -0.3, 0.45);
  for (const s of [0, L - 0.45]) box(wp, s, s + 0.45, 0, 0.1, -0.3, H);
  box(wp, -0.05, L + 0.05, 0, 0.2, 3.2, 3.45);
  box(wp, -0.05, L + 0.05, 0, 0.15, H - 0.15, H);
  for (let s = 0.8; s < L - 1.2; s += 2.4) box(wp, s, s + 2.0, 0.02, 0.06, 3.6, 4.3);
  for (let s = 0.8; s < L - 1.2; s += 2.4) box(paintMat('#f2cc34', 0.9, 0), s + 0.1, s + 1.9, 0.05, 0.07, 3.7, 4.2);
  const win = (c: number, w: number) => { box(wp, c - w / 2 - 0.15, c + w / 2 + 0.15, 0, 0.07, 0.75, 2.45); box(gl, c - w / 2, c + w / 2, 0.05, 0.08, 0.9, 2.3); box(shut, c - w / 2, c + w / 2, 0.07, 0.1, 1.6, 2.3); };
  win(L * 0.22, 0.8); win(L * 0.78, 1.1);
  const d = L * 0.48;
  box(wp, d - 0.65, d + 0.65, 0, 0.08, 0, 2.6); box(wp, d - 0.5, d + 0.5, 0.06, 0.1, 0, 2.45);
  box(gl, d - 0.3, d + 0.3, 0.1, 0.12, 1.2, 2.1);
  for (let k = -0.3; k <= 0.3; k += 0.1) { box(paintMat('#8a8a88', 0.5, 0.3), d + k, d + k + 0.015, 0.12, 0.13, 1.2, 2.1); }
}

const mod: RefModule = { name: 'caldeira-yellow-545', ids: [1300728545], build };
export default mod;
