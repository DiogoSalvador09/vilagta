// Avenida Fernando Salgueiro Maia: two houses from Ricardo's photo folder (Street View 2026-05).
//  - OSM 1300296361 (west front): two storeys; the ground floor recessed in the middle behind a white column, its wall
//    orange with a roller-shuttered window over a dark marble dado and a low railing; white doors either side; a white
//    slab across the front carrying the first-floor balcony with a grey rail, orange walls and white roller shutters.
//  - OSM 1300296365 (south front): a pair of single-storey terraced houses under one tiled eave; the western one yellow
//    with a tiled porch hood on two white round columns, a grilled door and a brick dado with ball-topped piers; the
//    eastern one white with a salmon dado, a roller-shuttered window and a grilled door.
import * as THREE from 'three';
import { paintMat, glassMat, front, rangeRoof } from './kit';
import type { CB, P } from './kit';
import type { RefModule } from './index';
import { mats } from './facade';

const R361: P[] = [[-1468.2, 212.2], [-1469.1, 202.1], [-1456.0, 200.7], [-1453.3, 200.4], [-1453.2, 203.3], [-1458.1, 204.4], [-1456.7, 210.7], [-1461.2, 211.3]];
const R365: P[] = [[-1432.5, 170.8], [-1427.0, 169.6], [-1428.1, 165.2], [-1430.2, 165.4], [-1431.5, 160.8], [-1422.3, 159.5], [-1421.2, 163.2], [-1418.0, 174.1], [-1430.8, 176.8]];
function fr(a: P, b: P, r: P[]) { try { return front(a, b, r); } catch { return front(b, a, r); } }
type FF = ReturnType<typeof front>['F'];

function build(cb: CB) {
  const white = mats.plaster('#f6f6f3'), wp = paintMat('#f6f6f3', 0.6, 0), gl = glassMat(), shut = paintMat('#ecece8', 0.5, 0), grey = paintMat('#8a9094', 0.5, 0.4);
  const roll = (F: FF, s: number, w: number, y0: number, y1: number, Y: (v: number) => number) => {
    cb.box(grey, F, s - w / 2 - 0.06, s + w / 2 + 0.06, 0, 0.05, Y(y0 - 0.06), Y(y1 + 0.06));
    cb.box(shut, F, s - w / 2, s + w / 2, 0.04, 0.07, Y(y0), Y(y1));
    for (let y = y0 + 0.08; y < y1; y += 0.09) cb.box(paintMat('#d6d6d0', 0.6, 0), F, s - w / 2, s + w / 2, 0.07, 0.08, Y(y), Y(y + 0.02));
  };
  const grilleDoor = (F: FF, s: number, Y: (v: number) => number, m: THREE.Material) => {
    cb.box(m, F, s - 0.45, s + 0.45, 0, 0.05, Y(0), Y(2.2));
    cb.box(gl, F, s - 0.35, s + 0.35, 0.05, 0.06, Y(1.0), Y(2.1));
    for (let e = s - 0.3; e < s + 0.35; e += 0.12) cb.box(paintMat('#3a3c3e', 0.5, 0.3), F, e, e + 0.02, 0.06, 0.08, Y(1.0), Y(2.1));
  };
  // ---- 361 ----
  {
    const { F, L } = fr([-1468.2, 212.2], [-1469.1, 202.1], R361), g = cb.base(R361), Y = (v: number) => g + v, G = 3.0, H = 6.0;
    const orange = mats.plaster('#f2a04a');
    cb.mass(paintMat('#f6f6f3', 0.9, 0), R361, Y(-0.5), Y(H));
    const r0 = L * 0.15, r1 = L * 0.75;          // the recess reads through the piers, column and slab standing proud
    cb.box(white, F, 0, r0, -0.02, 0.02, Y(-0.3), Y(G)); cb.box(white, F, r1, L, -0.02, 0.02, Y(-0.3), Y(G));
    cb.box(orange, F, r0, r1, 0.0, 0.03, Y(-0.3), Y(G));
    cb.box(paintMat('#3a4048', 0.35, 0.1), F, r0, r1, 0.03, 0.05, Y(-0.3), Y(0.6));
    roll(F, (r0 + r1) / 2 - 0.4, 1.4, 1.0, 2.2, (v) => Y(v)); // window on the recessed wall
    cb.box(wp, F, r0 - 0.3, r0, 0, 1.0, Y(-0.3), Y(G)); cb.box(wp, F, r1, r1 + 0.3, 0, 1.0, Y(-0.3), Y(G));
    cb.geo(wp, new THREE.CylinderGeometry(0.18, 0.18, G, 12), F, r1 - 0.4, 0.75, Y(G / 2 - 0.15));
    for (let s = r0 + 0.05; s < r1 - 0.6; s += 0.12) cb.box(grey, F, s, s + 0.02, 0.88, 0.92, Y(0), Y(0.9));
    cb.box(grey, F, r0, r1 - 0.6, 0.87, 0.93, Y(0.88), Y(0.93));
    for (const s of [r0 / 2, (r1 + L) / 2]) { cb.box(wp, F, s - 0.45, s + 0.45, 0, 0.05, Y(0), Y(2.2)); cb.box(gl, F, s - 0.3, s + 0.3, 0.05, 0.06, Y(1.1), Y(2.0)); }
    // slab and first floor
    cb.box(wp, F, -0.1, L + 0.1, 0, 1.0, Y(G - 0.35), Y(G));
    cb.box(paintMat('#f2a04a', 0.7, 0), F, 0, L, 0, 0.12, Y(G - 0.45), Y(G - 0.35));
    cb.box(orange, F, L * 0.1, L * 0.8, -0.02, 0.02, Y(G), Y(H));
    cb.box(white, F, 0, L * 0.1, -0.02, 0.02, Y(G), Y(H)); cb.box(white, F, L * 0.8, L, -0.02, 0.02, Y(G), Y(H));
    for (let s = 0.0; s < L * 0.8; s += 0.14) cb.box(grey, F, s, s + 0.02, 0.82, 0.85, Y(G), Y(G + 0.95));
    cb.box(grey, F, 0, L * 0.8, 0.8, 0.87, Y(G + 0.93), Y(G + 0.98));
    roll(F, L * 0.25, 1.0, G + 0.4, G + 2.2, Y); roll(F, L * 0.55, 1.2, G + 0.4, G + 2.2, Y);
    cb.box(wp, F, -0.05, L + 0.05, 0, 0.15, Y(H - 0.2), Y(H));
  }
  // ---- 365 ----
  {
    const { F, L } = fr([-1430.8, 176.8], [-1418.0, 174.1], R365), g = cb.base(R365), Y = (v: number) => g + v, H = 3.5;
    const west = F.W(1, 0)[0] > F.W(0, 0)[0], W = (e: number) => (west ? e : L - e);
    const box = (m: THREE.Material, e0: number, e1: number, o0: number, o1: number, y0: number, y1: number) => { const a = W(e0), b = W(e1); cb.box(m, F, Math.min(a, b), Math.max(a, b), o0, o1, Y(y0), Y(y1)); };
    const yel = mats.plaster('#f2d48a'), salmon = paintMat('#e8805a', 0.7, 0), brick = mats.tiles('#a8502e', 0.22), tile = paintMat('#c8603a', 0.7, 0);
    const m = L * 0.42;
    cb.mass(paintMat('#f6f6f3', 0.9, 0), R365, Y(-0.5), Y(H));
    box(yel, 0, m, -0.02, 0.02, -0.3, H); box(white, m, L, -0.02, 0.02, -0.3, H);
    box(brick, 0, m, 0, 0.04, -0.3, 0.5); box(salmon, m, L, 0, 0.04, -0.3, 0.5);
    box(paintMat('#c8503a', 0.6, 0), m - 0.12, m + 0.12, 0, 0.08, -0.3, H);
    rangeRoof(cb, F, L, 9, Y(H), 1.6, 0.4);
    // the porch of the yellow house
    const p0 = 0.3, p1 = m - 0.4;
    for (const e of [p0 + 0.2, p1 - 0.2]) { const s = W(e); cb.geo(wp, new THREE.CylinderGeometry(0.15, 0.17, 2.6, 12), F, s, 1.3, Y(1.3)); }
    box(tile, p0 - 0.1, p1 + 0.1, 0, 1.6, 2.6, 2.75);
    box(wp, p0, p1, 1.45, 1.6, 2.45, 2.6);
    grilleDoor(F, W(m * 0.45), Y, paintMat('#f6f6f3', 0.6, 0));
    for (const e of [p0 + 0.9, p0 + 1.6]) { const s = W(e); cb.box(wp, F, s - 0.15, s + 0.15, 1.5, 1.8, Y(-0.3), Y(0.8)); cb.geo(wp, new THREE.SphereGeometry(0.15, 10, 8), F, s, 1.65, Y(0.95)); }
    for (let e = p0 + 1.0; e < p0 + 1.55; e += 0.1) box(wp, e, e + 0.03, 1.62, 1.66, 0, 0.75);
    // the white house
    roll(F, W(m + (L - m) * 0.35), 0.9, 1.0, 2.1, Y);
    grilleDoor(F, W(m + (L - m) * 0.8), Y, paintMat('#e8e8e2', 0.6, 0));
  }
}

const mod: RefModule = { name: 'salgueiro-361-365', ids: [1300296361, 1300296365], build };
export default mod;
