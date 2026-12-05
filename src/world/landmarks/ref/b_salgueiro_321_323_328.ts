// Avenida Fernando Salgueiro Maia: three white houses from Ricardo's photo folder (Street View 2026-05).
//  - OSM 1300296321 (south front): a single-storey front block with a brown-and-cream striped awning over brown louvred
//    doors, a smaller upper storey set back with a tiled pergola roof on dark posts; a white wall with a black scrolled
//    iron railing.
//  - OSM 1300296323 (north front): tall single storey, the eaves and window frames picked out in mint green, white
//    louvred shutters, terracotta tiled roof; a low white patio wall to the east.
//  - OSM 1300296328 (east front): two storeys; grey roller doors and a grille door below behind a low red-brick wall;
//    a white balcony slab with black iron rails across the first floor; tiled eave.
import * as THREE from 'three';
import { paintMat, glassMat, textTex, front, rangeRoof } from './kit';
import type { CB, P } from './kit';
import type { RefModule } from './index';
import { mats } from './facade';

const R321: P[] = [[-1347.3, 253.0], [-1345.4, 266.7], [-1354.3, 267.9], [-1356.2, 254.3]];
const R323: P[] = [[-1448.4, 248.8], [-1449.0, 257.7], [-1454.2, 257.0], [-1457.4, 256.7], [-1456.8, 248.6]];
const R328: P[] = [[-1407.1, 228.1], [-1405.9, 235.4], [-1414.8, 236.8], [-1416.0, 229.5]];
function fr(a: P, b: P, r: P[]) { try { return front(a, b, r); } catch { return front(b, a, r); } }

function build(cb: CB) {
  const white = mats.plaster('#f6f5f0'), wp = paintMat('#f6f5f0', 0.6, 0), gl = glassMat(), shut = paintMat('#ecece8', 0.5, 0), black = paintMat('#1e1f21', 0.5, 0.3);
  const louvre = (F: ReturnType<typeof front>['F'], s: number, w: number, y0: number, y1: number, Y: (v: number) => number, m: THREE.Material) => {
    for (let y = y0; y < y1; y += 0.09) cb.box(m, F, s - w / 2, s + w / 2, 0.03, 0.07, Y(y), Y(y + 0.06));
  };
  // ---- 321 ----
  {
    const { F, L } = fr([-1354.3, 267.9], [-1345.4, 266.7], R321), g = cb.base(R321), Y = (v: number) => g + v, G = 3.2, H = 5.8;
    cb.mass(paintMat('#f6f5f0', 0.9, 0), R321, Y(-0.5), Y(G));
    cb.box(white, F, 0, L, -0.02, 0.02, Y(-0.3), Y(G + 0.4));
    cb.box(wp, F, -0.05, L + 0.05, 0, 0.15, Y(G + 0.25), Y(G + 0.4));
    const brown = paintMat('#6a3e24', 0.6, 0);
    const d = L * 0.45; cb.box(brown, F, d - 1.3, d + 1.3, 0.01, 0.03, Y(0), Y(2.4)); louvre(F, d, 2.6, 0.05, 2.35, Y, brown);
    const aw = new THREE.MeshStandardMaterial({ roughness: 0.8, side: THREE.DoubleSide, map: textTex(128, 32, (x) => { for (let i = 0; i < 128; i += 16) { x.fillStyle = (i / 16) % 2 ? '#f0e6cc' : '#7a5a34'; x.fillRect(i, 0, 16, 32); } }) });
    cb.b.setUV(aw, 1, true);
    const [ax, az] = F.W(d, 0.55);
    cb.b.add(aw, new THREE.BoxGeometry(3.4, 1.2, 0.02), new THREE.Matrix4().makeRotationY(F.rot).multiply(new THREE.Matrix4().makeRotationX(-1.0)).setPosition(ax, Y(2.65), az));
    cb.box(gl, F, L * 0.85 - 0.45, L * 0.85 + 0.45, 0.01, 0.03, Y(1.0), Y(2.2));
    // the upper storey set back, pergola roof
    const U = -3.0;
    cb.box(white, F, 0.8, L - 1.5, U - 5.0, U, Y(G), Y(H));
    cb.box(gl, F, 2.0, 2.6, U, U + 0.02, Y(G + 0.8), Y(G + 2.0)); cb.box(gl, F, 3.5, 4.1, U, U + 0.02, Y(G + 0.8), Y(G + 2.0));
    rangeRoof(cb, F.sub(0.8, U + 1.6, 0), L - 2.3, 1.6, Y(G + 2.4), 0.35, 0.25);
    for (const s of [1.0, L - 1.7]) cb.box(paintMat('#3a2a20', 0.6, 0), F, s - 0.08, s + 0.08, U + 1.4, U + 1.56, Y(G + 0.4), Y(G + 2.4));
    rangeRoof(cb, F.sub(0.8, U, 0), L - 2.3, 5.0, Y(H), 1.4, 0.3);
    // front wall with scrolled railing
    const O = 1.4;
    cb.box(wp, F, -0.4, L + 0.4, O, O + 0.25, Y(-0.3), Y(0.7));
    for (let s = -0.35; s < L + 0.4; s += 0.12) cb.box(black, F, s, s + 0.02, O + 0.11, O + 0.14, Y(0.7), Y(1.5));
    for (let s = 0; s < L; s += 0.6) cb.geo(black, new THREE.TorusGeometry(0.13, 0.012, 4, 12), F, s + 0.3, O + 0.125, Y(1.3));
    cb.box(black, F, -0.4, L + 0.4, O + 0.1, O + 0.15, Y(1.5), Y(1.55));
    cb.solid(F, -0.4, L + 0.4, O, O + 0.25, Y(0), Y(1.5));
  }
  // ---- 323 ----
  {
    const { F, L } = fr([-1456.8, 248.6], [-1448.4, 248.8], R323), g = cb.base(R323), Y = (v: number) => g + v, H = 4.2;
    const mint = paintMat('#9fd4c4', 0.6, 0);
    cb.mass(paintMat('#f6f5f0', 0.9, 0), R323, Y(-0.5), Y(H));
    cb.box(white, F, 0, L, -0.02, 0.02, Y(-0.3), Y(H));
    cb.box(mint, F, -0.03, L + 0.03, 0, 0.1, Y(H - 0.25), Y(H - 0.1));
    rangeRoof(cb, F, L, 8.0, Y(H), 1.6, 0.35);
    const win = (s: number) => { cb.box(mint, F, s - 0.65, s + 0.65, 0, 0.04, Y(1.1), Y(2.6)); cb.box(gl, F, s - 0.4, s + 0.4, 0.04, 0.05, Y(1.25), Y(2.45)); for (const e of [-1, 1]) { cb.box(shut, F, s + e * 0.62 - 0.22, s + e * 0.62 + 0.22, 0.04, 0.07, Y(1.25), Y(2.45)); louvre(F, s + e * 0.62, 0.4, 1.3, 2.4, Y, paintMat('#d6d6d0', 0.6, 0)); } };
    win(L * 0.4); win(L * 0.62);
    cb.box(paintMat('#ecece8', 0.5, 0), F, L * 0.06 - 0.35, L * 0.06 + 0.35, 0.02, 0.06, Y(1.0), Y(1.9));
    cb.box(wp, F, L * 0.72, L + 1.5, 1.6, 1.8, Y(-0.3), Y(1.2));
    cb.solid(F, L * 0.72, L + 1.5, 1.6, 1.8, Y(0), Y(1.2));
  }
  // ---- 328 ----
  {
    const { F, L } = fr([-1407.1, 228.1], [-1405.9, 235.4], R328), g = cb.base(R328), Y = (v: number) => g + v, G = 3.0, H = 6.0;
    const grey = paintMat('#8e9296', 0.5, 0.3), brick = mats.tiles('#b0583a', 0.25);
    cb.mass(paintMat('#f6f5f0', 0.9, 0), R328, Y(-0.5), Y(H));
    cb.box(white, F, 0, L, -0.02, 0.02, Y(-0.3), Y(H));
    cb.box(paintMat('#cfcfca', 0.6, 0), F, 0, L, 0, 0.03, Y(-0.3), Y(0.4));
    for (const s of [L * 0.2, L * 0.62]) { cb.box(grey, F, s - 0.7, s + 0.7, 0.01, 0.04, Y(0.1), Y(2.3)); for (let y = 0.2; y < 2.3; y += 0.1) cb.box(paintMat('#7a7e82', 0.5, 0.3), F, s - 0.7, s + 0.7, 0.04, 0.05, Y(y), Y(y + 0.02)); }
    cb.box(black, F, L * 0.88 - 0.45, L * 0.88 + 0.45, 0.01, 0.04, Y(0), Y(2.3)); for (let s = L * 0.88 - 0.4; s < L * 0.88 + 0.45; s += 0.1) cb.box(black, F, s, s + 0.02, 0.04, 0.07, Y(0.1), Y(2.2));
    cb.box(wp, F, -0.1, L + 0.1, 0, 0.9, Y(G - 0.2), Y(G));
    cb.box(black, F, -0.1, L + 0.1, 0.84, 0.88, Y(G + 0.9), Y(G + 0.95)); for (let s = -0.05; s < L + 0.1; s += 0.12) cb.box(black, F, s, s + 0.02, 0.85, 0.87, Y(G), Y(G + 0.9));
    for (const s of [L * 0.2, L * 0.55]) { cb.box(gl, F, s - 0.55, s + 0.55, 0.01, 0.03, Y(G + 0.1), Y(G + 2.3)); cb.box(shut, F, s - 0.55, s + 0.55, 0.02, 0.06, Y(G + 1.4), Y(G + 2.3)); }
    cb.box(paintMat('#3a3c3e', 0.5, 0), F, L * 0.85 - 0.5, L * 0.85 + 0.5, 0.01, 0.05, Y(G + 0.8), Y(G + 2.0));
    cb.box(wp, F, -0.05, L + 0.05, 0, 0.12, Y(H - 0.2), Y(H));
    rangeRoof(cb, F, L, 8.5, Y(H), 1.6, 0.45);
    const O = 0.7;
    cb.box(brick, F, 0, L * 0.75, O, O + 0.2, Y(-0.3), Y(0.75));
    cb.solid(F, 0, L * 0.75, O, O + 0.2, Y(0), Y(0.75));
  }
}

const mod: RefModule = { name: 'salgueiro-321-323-328', ids: [1300296321, 1300296323, 1300296328], build };
export default mod;
