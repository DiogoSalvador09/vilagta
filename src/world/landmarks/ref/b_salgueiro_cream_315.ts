// Avenida Fernando Salgueiro Maia: the cream townhouse OSM 1300296315 (west front), from Ricardo's photo folder (Street
// View 2026-05). Pale cream render with a stone-faced dado; the ground floor behind a deep arched porch with brown
// louvred shutters and a dark door; a tiled pent roof along the first floor; above, a loggia of round arches on piers
// with a white balustrade and brown shutters; tiled eaves. In front a white balustrade wall; at each end a gateway under
// a little tiled arch hood with a wrought-iron gate.
import * as THREE from 'three';
import { paintMat, glassMat, front, rangeRoof } from './kit';
import type { CB, P } from './kit';
import type { RefModule } from './index';
import { mats } from './facade';

const RING: P[] = [[-1457.9, 180.7], [-1457.0, 189.0], [-1471.0, 190.3], [-1471.0, 181.5]];

function build(cb: CB) {
  let F: ReturnType<typeof front>['F'], L: number;
  try { ({ F, L } = front([-1471.0, 181.5], [-1471.0, 190.3], RING)); } catch { ({ F, L } = front([-1471.0, 190.3], [-1471.0, 181.5], RING)); }
  const g = cb.base(RING), Y = (v: number) => g + v, G = 3.0, H = 6.0, A = 1.6;
  const cream = mats.plaster('#f4e2c0'), cr = paintMat('#f4e2c0', 0.8, 0), white = paintMat('#f7f6f2', 0.6, 0), brown = paintMat('#4a3022', 0.6, 0), gl = glassMat();
  const stone = mats.tiles('#d8cdb4', 0.3), iron = paintMat('#3a2a22', 0.5, 0.4);
  const near = (p: P, q: P) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 0.05;
  const back = RING.map((p): P => (near(p, F.W(0, 0)) ? F.W(0, -A) : near(p, F.W(L, 0)) ? F.W(L, -A) : p));
  cb.mass(paintMat('#f4e2c0', 0.9, 0), back, Y(-0.5), Y(G));
  cb.mass(paintMat('#f4e2c0', 0.9, 0), back, Y(G), Y(H));
  cb.box(cream, F, 0, L, -A - 0.02, -A + 0.02, Y(-0.3), Y(G));
  cb.box(stone, F, 0, L, -A, -A + 0.04, Y(-0.3), Y(0.9));
  const arcade = (o: number, y0: number, y1: number, n: number, depth: number) => {
    const bw = L / n;
    for (let i = 0; i <= n; i++) { const s = Math.min(L - 0.25, Math.max(0.25, i * bw)); cb.box(cr, F, s - 0.25, s + 0.25, o - depth, o, Y(y0), Y(y1)); }
    for (let i = 0; i < n; i++) for (let k = 0; k < 12; k++) {
      const s0 = i * bw + 0.25, s1 = (i + 1) * bw - 0.25, r = (s1 - s0) / 2, a = s0 + (k / 12) * (s1 - s0), b = s0 + ((k + 1) / 12) * (s1 - s0), x = (a + b) / 2 - (s0 + s1) / 2;
      cb.box(cr, F, a, b, o - 0.3, o, Y(y1 - 0.9 + 0.75 * Math.sqrt(Math.max(0, 1 - (x / r) ** 2))), Y(y1));
    }
  };
  arcade(0, -0.3, G - 0.25, 3, 0.4);
  cb.box(cr, F, 0, L, -A, 0, Y(G - 0.3), Y(G));
  const shut = (s: number, o: number, y0: number, y1: number, w: number) => {
    cb.box(gl, F, s - w / 2, s + w / 2, o, o + 0.02, Y(y0), Y(y1));
    for (const e of [-1, 1]) for (let y = y0; y < y1; y += 0.09) cb.box(brown, F, s + e * w / 2 - (e < 0 ? w / 2 : 0), s + e * w / 2 + (e > 0 ? w / 2 : 0), o + 0.02, o + 0.06, Y(y), Y(y + 0.06));
  };
  shut(L * 0.25, -A, 0.9, 2.2, 0.9); shut(L * 0.75, -A, 0.9, 2.2, 0.9);
  cb.box(brown, F, L * 0.5 - 0.45, L * 0.5 + 0.45, -A, -A + 0.05, Y(0), Y(2.3));
  // the pent roof over the porch and the loggia above
  rangeRoof(cb, F.sub(0, 0.6, 0), L, 0.9, Y(G), 0.35, 0.2);
  cb.box(cream, F, 0, L, -A - 0.02, -A + 0.02, Y(G), Y(H));
  arcade(-0.2, G + 0.3, H - 0.3, 3, 0.35);
  cb.box(cr, F, 0, L, -A, -0.2, Y(H - 0.3), Y(H));
  cb.box(cr, F, 0, L, -A, -0.2, Y(G), Y(G + 0.3));
  for (let s = 0.4; s < L - 0.3; s += 0.2) cb.geo(white, new THREE.CylinderGeometry(0.05, 0.065, 0.7, 8), F, s, -0.4, Y(G + 0.65));
  cb.box(white, F, 0.2, L - 0.2, -0.52, -0.28, Y(G + 1.0), Y(G + 1.1));
  shut(L * 0.25, -A, G + 0.4, G + 2.4, 1.0); shut(L * 0.75, -A, G + 0.4, G + 2.4, 1.0);
  cb.box(brown, F, L * 0.5 - 0.45, L * 0.5 + 0.45, -A, -A + 0.05, Y(G + 0.3), Y(G + 2.5));
  rangeRoof(cb, F, L, 9.0, Y(H), 1.6, 0.45);
  // front wall: white balustrade, gateways with tiled hoods
  const O = 1.0, tile = paintMat('#c8603a', 0.7, 0);
  cb.box(white, F, 1.3, L - 1.3, O, O + 0.3, Y(-0.3), Y(0.35));
  for (let s = 1.45; s < L - 1.3; s += 0.2) cb.geo(white, new THREE.CylinderGeometry(0.05, 0.065, 0.5, 8), F, s, O + 0.15, Y(0.6));
  cb.box(white, F, 1.3, L - 1.3, O - 0.02, O + 0.32, Y(0.85), Y(0.95));
  for (const [a, b] of [[0, 1.3], [L - 1.3, L]]) {
    cb.box(cr, F, a, a + 0.25, O - 0.1, O + 0.35, Y(-0.3), Y(2.4)); cb.box(cr, F, b - 0.25, b, O - 0.1, O + 0.35, Y(-0.3), Y(2.4));
    cb.box(tile, F, a - 0.1, b + 0.1, O - 0.3, O + 0.55, Y(2.4), Y(2.6));
    for (let s = a + 0.3; s < b - 0.25; s += 0.11) cb.box(iron, F, s, s + 0.02, O + 0.1, O + 0.13, Y(0), Y(2.0));
  }
  cb.solid(F, 0, L, O, O + 0.3, Y(0), Y(0.95));
}

const mod: RefModule = { name: 'salgueiro-cream-315', ids: [1300296315], build };
export default mod;
