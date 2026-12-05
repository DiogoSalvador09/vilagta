// Avenida Fernando Salgueiro Maia: the row of whitewashed single-storey houses on the service street (OSM 1031036655 /
// 656 / 657 / 658 / 660 / 661, east fronts), from Ricardo's photo folder (Street View 2026-05). Each house is picked
// out in its own colour: a band under the parapet and a thin line above it, corner pilasters and the frames of the
// door and window (from the north: 655 blue, 656 plain with a black louvred window, 657 orange, 658 yellow with green
// shutters and yellow-tiled patio wall, 660 dark grey, 661 pale yellow). In front, a little patio behind a low white
// wall, most with a white railing on top.
import * as THREE from 'three';
import { paintMat, glassMat, front } from './kit';
import type { CB, P } from './kit';
import type { RefModule } from './index';
import { mats } from './facade';

type Lot = { id: number; a: P; b: P; ring: P[]; acc: string | null; win: string; door: string; rail: boolean; tile?: string };
const LOTS: Lot[] = [
  { id: 1031036655, a: [-1396.3, 297.5], b: [-1395.1, 303.2], ring: [[-1395.1, 303.2], [-1405.9, 305.2], [-1407.1, 299.6], [-1396.3, 297.5]], acc: '#6f86d6', win: '#e8e8e4', door: '#d8d8d2', rail: false },
  { id: 1031036656, a: [-1395.1, 303.2], b: [-1393.5, 308.5], ring: [[-1395.1, 303.2], [-1393.5, 308.5], [-1400.5, 309.8], [-1401.4, 307.5], [-1405.2, 308.6], [-1405.9, 305.2]], acc: null, win: '#26282a', door: '#5a4030', rail: true },
  { id: 1031036657, a: [-1393.5, 308.5], b: [-1392.6, 314.5], ring: [[-1393.5, 308.5], [-1392.6, 314.5], [-1403.1, 316.0], [-1403.7, 313.5], [-1400.8, 312.9], [-1400.5, 309.8]], acc: '#e8a33a', win: '#7a4a2a', door: '#8a5a32', rail: true },
  { id: 1031036658, a: [-1392.6, 314.5], b: [-1391.4, 319.6], ring: [[-1392.6, 314.5], [-1391.4, 319.6], [-1398.2, 320.9], [-1402.3, 321.6], [-1403.1, 316.0]], acc: '#e8b43a', win: '#2f5a3a', door: '#e8e4da', rail: true, tile: '#e3b13c' },
  { id: 1031036660, a: [-1391.4, 319.6], b: [-1390.2, 325.7], ring: [[-1391.4, 319.6], [-1390.2, 325.7], [-1399.1, 327.4], [-1400.4, 327.7], [-1401.0, 324.4], [-1397.6, 323.8], [-1398.2, 320.9]], acc: '#5a5f66', win: '#6a6e72', door: '#7a7f84', rail: false },
  { id: 1031036661, a: [-1390.2, 325.7], b: [-1387.9, 336.7], ring: [[-1390.2, 325.7], [-1387.9, 336.7], [-1396.5, 339.1], [-1397.6, 335.7], [-1399.1, 327.4]], acc: '#e9c87a', win: '#dcdcd6', door: '#d0d0ca', rail: false },
];
const H = 3.5;

function build(cb: CB) {
  const white = mats.plaster('#f6f6f3'), cap = paintMat('#f2f2ee', 0.7, 0), gl = glassMat(), railM = paintMat('#f4f4f1', 0.5, 0.2);
  for (const lot of LOTS) {
    let F: ReturnType<typeof front>['F'], L: number;
    try { ({ F, L } = front(lot.a, lot.b, lot.ring)); } catch { ({ F, L } = front(lot.b, lot.a, lot.ring)); }
    const g = cb.base(lot.ring), Y = (v: number) => g + v, acc = paintMat(lot.acc ?? '#d9d9d4', 0.6, 0);
    const south = F.W(1, 0)[1] > F.W(0, 0)[1], S = (e: number) => (south ? L - e : e);   // e: metres from the south end
    const box = (m: THREE.Material, e0: number, e1: number, o0: number, o1: number, y0: number, y1: number) => { const a = S(e0), b = S(e1); cb.box(m, F, Math.min(a, b), Math.max(a, b), o0, o1, Y(y0), Y(y1)); };
    cb.mass(paintMat('#f6f6f3', 0.9, 0), lot.ring, Y(-0.5), Y(H));
    box(white, 0, L, -0.02, 0.02, -0.3, H);
    box(cap, -0.03, L + 0.03, -0.03, 0.1, H - 0.08, H + 0.06);
    if (lot.acc) {
      box(acc, 0, L, 0, 0.04, H - 0.45, H - 0.3);
      box(acc, 0, L, 0, 0.04, H - 0.04, H + 0.02);
      for (const e of [0, L - 0.22]) box(acc, e, e + 0.22, 0, 0.05, -0.3, H);
    }
    // the door and the window, framed in the house colour
    const fr = lot.acc ? acc : paintMat('#e0e0da', 0.6, 0), dE = L > 8 ? 2.2 : 1.4, wE = L > 8 ? 5.0 : L - 1.9;
    box(fr, dE - 0.58, dE + 0.58, 0, 0.06, -0.05, 2.38);
    box(paintMat(lot.door, 0.6, 0), dE - 0.45, dE + 0.45, 0.06, 0.08, 0, 2.25);
    box(gl, dE - 0.3, dE + 0.3, 0.08, 0.09, 1.2, 2.0);
    for (const e of (L > 8 ? [wE, wE + 2.6] : [wE])) {
      box(fr, e - 0.68, e + 0.68, 0, 0.06, 0.85, 2.3);
      box(paintMat(lot.win, 0.6, 0), e - 0.55, e + 0.55, 0.06, 0.08, 0.95, 2.2);
      if (lot.id === 1031036658) for (const se of [e - 0.85, e + 0.85]) box(paintMat('#2f5a3a', 0.6, 0), se - 0.27, se + 0.27, 0.06, 0.1, 0.95, 2.2);
      if (lot.acc) box(acc, e - 0.7, e + 0.7, 0, 0.05, 2.35, 3.0);
    }
    // the patio: a low wall along the pavement, a gate opening at the door, a white rail on top
    const wallM = lot.tile ? mats.tiles(lot.tile, 0.3) : paintMat('#f4f4f1', 0.8, 0);
    if (lot.tile) cb.b.setUV(wallM, 0.3);
    for (const [e0, e1] of [[0.05, dE - 0.5], [dE + 0.5, L - 0.05]] as [number, number][]) {
      if (e1 - e0 < 0.2) continue;
      box(wallM, e0, e1, 1.6, 1.85, -0.3, 0.8);
      cb.solid(F, Math.min(S(e0), S(e1)), Math.max(S(e0), S(e1)), 1.6, 1.85, Y(0), Y(0.8));
      if (lot.rail) { box(railM, e0, e1, 1.68, 1.76, 1.5, 1.55); for (let e = e0 + 0.05; e < e1; e += 0.14) box(railM, e, e + 0.025, 1.7, 1.74, 0.8, 1.5); }
    }
    for (const e of [0.05, L - 0.2]) box(wallM, e, e + 0.15, 0, 1.85, -0.3, 0.8);
    box(paintMat('#d8d4ca', 0.9, 0), 0, L, 0, 1.6, -0.3, 0.05);
  }
}

const mod: RefModule = { name: 'salgueiro-terreas', ids: LOTS.map((l) => l.id), build };
export default mod;
