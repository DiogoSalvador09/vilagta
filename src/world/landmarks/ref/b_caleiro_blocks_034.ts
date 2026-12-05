// From Ricardo's photo folder (Street View 2026-05).
//  - Rua Armando Luís Caleiro Lopes: the three-storey apartment blocks OSM 1300728549, 1030999078, 1030999079. The
//    ground floor in pale grey render with louvred roller shutters, a glazed stair tower in the middle running the full
//    height with the entrance door at its foot; the two upper floors are deep loggias behind continuous white-railed
//    balconies on white slabs, sliding windows and roller blinds in the shade at the back.
//  - OSM 283131034, Rua Dom Pedro V: a white single-storey house with grey corner pilasters and a parapet of grey-edged
//    panels, a green door in a grey surround and a green-framed window.
import * as THREE from 'three';
import { paintMat, glassMat, front } from './kit';
import type { CB, P } from './kit';
import type { RefModule } from './index';
import { mats } from './facade';

const BLOCKS: { id: number; a: P; b: P; ring: P[] }[] = [
  { id: 1300728549, a: [-680.8, -327.6], b: [-676.6, -312.2], ring: [[-680.8, -327.6], [-676.6, -312.2], [-689.6, -308.7], [-693.8, -324.0]] },
  { id: 1030999078, a: [-741.0, -311.9], b: [-736.6, -295.2], ring: [[-741.0, -311.9], [-726.9, -315.8], [-723.2, -298.8], [-736.6, -295.2]] },
  { id: 1030999079, a: [-741.0, -311.9], b: [-746.0, -327.8], ring: [[-741.0, -311.9], [-746.0, -327.8], [-731.3, -331.8], [-726.9, -315.8]] },
];
const R034: P[] = [[-78.0, 120.4], [-77.4, 120.2], [-78.3, 117.0], [-78.8, 117.1], [-79.4, 115.2], [-73.4, 113.6], [-71.3, 122.0], [-77.2, 123.6]];
function fr(a: P, b: P, r: P[]) { try { return front(a, b, r); } catch { return front(b, a, r); } }

function build(cb: CB) {
  const gl = glassMat(), wp = paintMat('#f6f6f3', 0.6, 0), shutM = paintMat('#d8d8d4', 0.5, 0.2), rail = paintMat('#eeeeea', 0.4, 0.3);
  const G = 3.2, FL = 2.9, H = G + 2 * FL + 0.6;
  for (const u of BLOCKS) {
    const { F, L } = fr(u.a, u.b, u.ring), g = cb.base(u.ring), Y = (v: number) => g + v;
    cb.mass(paintMat('#ececea', 0.9, 0), u.ring, Y(-0.5), Y(H));
    cb.box(mats.plaster('#dcdddc'), F, 0, L, -0.02, 0.02, Y(-0.3), Y(G));
    cb.box(mats.plaster('#f2f2f0'), F, 0, L, -0.02, 0.02, Y(G), Y(H));
    const c = L / 2, tw = 2.2, tg = paintMat('#a9bfcc', 0.15, 0.3);
    // ground floor shutters either side of the tower
    for (const [s0, s1] of [[0.6, c - tw / 2 - 0.4], [c + tw / 2 + 0.4, L - 0.6]]) {
      const n = Math.max(1, Math.round((s1 - s0) / 2.4)), w = (s1 - s0) / n;
      for (let k = 0; k < n; k++) {
        const a = s0 + k * w + 0.2, b = s0 + (k + 1) * w - 0.2;
        cb.box(shutM, F, a, b, 0.02, 0.06, Y(0.9), Y(2.3));
        for (let y = 0.95; y < 2.3; y += 0.1) cb.box(paintMat('#b8b8b4', 0.5, 0.2), F, a, b, 0.06, 0.07, Y(y), Y(y + 0.025));
      }
    }
    // the upper floors: shaded loggia wall, slabs, railings
    for (let f = 0; f < 2; f++) {
      const y0 = G + f * FL;
      for (const [s0, s1] of [[0, c - tw / 2], [c + tw / 2, L]]) {
        cb.box(paintMat('#b8bab8', 0.9, 0), F, s0 + 0.2, s1 - 0.2, 0.02, 0.04, Y(y0 + 0.2), Y(y0 + FL - 0.1));
        cb.box(gl, F, s0 + 0.6, s1 - 0.6, 0.04, 0.06, Y(y0 + 0.3), Y(y0 + 2.3));
        cb.box(paintMat('#e0e0dc', 0.5, 0.1), F, s0 + 0.6, s1 - 0.6, 0.06, 0.08, Y(y0 + 1.7), Y(y0 + 2.3));
        cb.box(wp, F, s0, s1, 0, 1.3, Y(y0 - 0.1), Y(y0 + 0.2));
        cb.solid(F, s0, s1, 0, 1.3, Y(y0 - 0.1), Y(y0 + 1.15));
        cb.box(rail, F, s0, s1, 1.22, 1.28, Y(y0 + 1.05), Y(y0 + 1.12));
        for (let r = s0 + 0.05; r < s1; r += 0.11) cb.box(rail, F, r, r + 0.025, 1.23, 1.27, Y(y0 + 0.2), Y(y0 + 1.05));
      }
    }
    cb.box(wp, F, -0.05, L + 0.05, 0, 1.3, Y(H - 0.6), Y(H));
    // the glazed stair tower
    cb.box(wp, F, c - tw / 2 - 0.15, c + tw / 2 + 0.15, 0, 0.35, Y(-0.3), Y(H));
    cb.box(tg, F, c - tw / 2, c + tw / 2, 0.35, 0.38, Y(0.1), Y(H - 0.4));
    for (let y = 0.1; y < H - 0.4; y += 0.95) cb.box(wp, F, c - tw / 2, c + tw / 2, 0.35, 0.4, Y(y), Y(y + 0.06));
    cb.box(wp, F, c - 0.03, c + 0.03, 0.35, 0.4, Y(0.1), Y(H - 0.4));
    cb.box(paintMat('#8a8c8e', 0.4, 0.5), F, c - 0.6, c + 0.6, 0.38, 0.42, Y(0), Y(2.2));
  }
  // ---- 034 ----
  {
    const { F, L } = fr([-71.3, 122.0], [-77.2, 123.6], R034), g = cb.base(R034), Y = (v: number) => g + v, H = 4.4;
    const grey = paintMat('#b4b6b8', 0.7, 0), green = paintMat('#1f5a3a', 0.5, 0);
    const west = F.W(1, 0)[0] < F.W(0, 0)[0], S = (e: number) => (west ? e : L - e);   // e from the east (viewer's right)
    const box = (m: THREE.Material, e0: number, e1: number, o0: number, o1: number, y0: number, y1: number) => { const a = S(e0), b = S(e1); cb.box(m, F, Math.min(a, b), Math.max(a, b), o0, o1, Y(y0), Y(y1)); };
    cb.mass(paintMat('#f4f4f0', 0.9, 0), R034, Y(-0.5), Y(H));
    box(mats.plaster('#f6f6f2'), 0, L, -0.02, 0.02, -0.3, H);
    box(grey, 0, L, 0, 0.05, -0.3, 0.35);
    for (const e of [0, L - 0.5]) box(grey, e, e + 0.5, 0, 0.1, -0.3, H);
    box(grey, 0, L, 0, 0.12, 3.1, 3.3);
    box(grey, 0, L, 0, 0.12, H - 0.15, H);
    for (let e = 0.8; e < L - 1.2; e += 1.7) { box(grey, e, e + 1.4, 0, 0.06, 3.45, 4.1); box(wp, e + 0.08, e + 1.32, 0.04, 0.07, 3.52, 4.03); }
    // window (right, east) and door (left)
    box(grey, 0.9, 2.1, 0, 0.06, 1.0, 2.6); box(green, 1.0, 2.0, 0.04, 0.08, 1.08, 2.52); box(gl, 1.1, 1.9, 0.07, 0.09, 1.15, 2.45);
    box(grey, L - 2.7, L - 1.5, 0, 0.06, 0, 2.7); box(green, L - 2.6, L - 1.6, 0.04, 0.1, 0, 2.55);
  }
}

const mod: RefModule = { name: 'caleiro-blocks-034', ids: [...BLOCKS.map((b) => b.id), 283131034], build };
export default mod;
