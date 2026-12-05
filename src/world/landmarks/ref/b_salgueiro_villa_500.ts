// Avenida Fernando Salgueiro Maia: the yellow villa OSM 1293419500 (east front), from Ricardo's photo folder (Street
// View 2026-05). Two storeys in pale yellow render with white bands at each floor and white panels around the windows;
// on the ground floor an arcade of three round arches on white piers over a tiled porch, black-shuttered windows and
// the front door; a long black-railed balcony across the first floor with three black-shuttered windows; a terracotta
// hip roof with deep eaves. The front garden behind a red-brick wall with brick piers, white caps and black railings.
import * as THREE from 'three';
import { paintMat, glassMat, front, rangeRoof } from './kit';
import type { CB, P } from './kit';
import type { RefModule } from './index';
import { mats } from './facade';

const RING: P[] = [[-1058.0, 315.0], [-1054.9, 327.2], [-1070.7, 331.3], [-1072.2, 325.5], [-1077.9, 326.9], [-1079.5, 320.6]];

function build(cb: CB) {
  let F: ReturnType<typeof front>['F'], L: number;
  try { ({ F, L } = front([-1058.0, 315.0], [-1054.9, 327.2], RING)); } catch { ({ F, L } = front([-1054.9, 327.2], [-1058.0, 315.0], RING)); }
  const g = cb.base(RING), Y = (v: number) => g + v, G = 3.2, H = 6.2, A = 2.2;
  const yel = mats.plaster('#f4dc84'), white = paintMat('#f6f5f0', 0.7, 0), black = paintMat('#1e1f21', 0.6, 0.2), gl = glassMat();
  const brick = mats.tiles('#a8532e', 0.25);
  const near = (p: P, q: P) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 0.05;
  const back = RING.map((p): P => (near(p, F.W(0, 0)) ? F.W(0, -A) : near(p, F.W(L, 0)) ? F.W(L, -A) : p));
  cb.mass(paintMat('#f4dc84', 0.9, 0), back, Y(-0.5), Y(G));
  cb.mass(paintMat('#f4dc84', 0.9, 0), RING, Y(G), Y(H));
  // the arcade: the ground floor wall set back by A behind three arches
  cb.box(yel, F, 0, L, -A - 0.02, -A + 0.02, Y(-0.3), Y(G));
  cb.box(yel, F, 0, L, -0.02, 0.02, Y(G), Y(H));
  cb.box(white, F, 0, L, -A, 0, Y(G - 0.25), Y(G - 0.1));
  cb.box(paintMat('#8c4a2e', 0.5, 0), F, 0, L, -A, 0, Y(-0.3), Y(0.02));
  const n = 3, bw = L / n;
  for (let i = 0; i <= n; i++) { const s = Math.min(L - 0.25, Math.max(0.25, i * bw)); cb.box(yel, F, s - 0.25, s + 0.25, -0.5, 0, Y(-0.3), Y(G)); }
  for (let i = 0; i < n; i++) {
    const s0 = i * bw + 0.25, s1 = (i + 1) * bw - 0.25, m = (s0 + s1) / 2, r = (s1 - s0) / 2;
    // spandrels: fill above the arch curve with stepped slices
    for (let k = 0; k < 16; k++) {
      const a0 = s0 + (k / 16) * (s1 - s0), a1 = s0 + ((k + 1) / 16) * (s1 - s0), x = (a0 + a1) / 2 - m;
      const yc = 0.85 * Math.sqrt(Math.max(0, 1 - (x / r) ** 2));
      cb.box(yel, F, a0, a1, -0.4, 0, Y(G - 1.2 + yc), Y(G - 0.25));
    }
  }
  // ground floor openings behind the arcade
  const sh = (s: number, o: number, y0: number, y1: number, w: number) => {
    cb.box(white, F, s - w / 2 - 0.25, s + w / 2 + 0.25, o, o + 0.04, Y(y0 - 0.2), Y(y1 + 0.2));
    cb.box(gl, F, s - w / 2, s + w / 2, o + 0.04, o + 0.06, Y(y0), Y(y1));
    for (const e of [-1, 1]) cb.box(black, F, s + e * (w / 2 + 0.01) - (e < 0 ? w / 2 : 0), s + e * (w / 2 + 0.01) + (e > 0 ? w / 2 : 0), o + 0.05, o + 0.09, Y(y0), Y(y1));
  };
  sh(bw * 0.5, -A, 0.9, 2.3, 0.8); sh(bw * 1.3, -A, 0.9, 2.3, 0.8);
  cb.box(white, F, bw * 1.85, bw * 2.25, -A, -A + 0.04, Y(0), Y(2.5)); cb.box(black, F, bw * 1.9, bw * 2.2, -A + 0.04, -A + 0.07, Y(0), Y(2.3));
  sh(L - 1.3, 0, 0.9, 2.3, 0.8);
  // first floor: balcony slab, rail and three shuttered windows
  cb.box(white, F, -0.3, L + 0.3, 0, 0.9, Y(G - 0.1), Y(G + 0.05));
  cb.box(black, F, -0.3, L + 0.3, 0.84, 0.9, Y(G + 0.95), Y(G + 1.0));
  for (let s = -0.25; s < L + 0.3; s += 0.13) cb.box(black, F, s, s + 0.02, 0.85, 0.88, Y(G + 0.05), Y(G + 0.95));
  for (const s of [L * 0.18, L * 0.5, L * 0.82]) sh(s, 0, G + 0.1, G + 2.3, 0.9);
  cb.box(white, F, -0.05, L + 0.05, 0, 0.1, Y(H - 0.25), Y(H));
  rangeRoof(cb, F, L, 12.0, Y(H), 2.2, 0.7);
  // the front wall: brick, brick piers with white caps, black railings
  const O = 4.5;
  cb.box(brick, F, -1.0, L + 1.0, O, O + 0.3, Y(-0.3), Y(0.6));
  for (let s = -1.0; s <= L + 1.0; s += (L + 2) / 6) { cb.box(brick, F, s - 0.25, s + 0.25, O - 0.05, O + 0.35, Y(-0.3), Y(1.4)); cb.box(white, F, s - 0.3, s + 0.3, O - 0.1, O + 0.4, Y(1.4), Y(1.5)); }
  for (let s = -0.9; s < L + 1.0; s += 0.14) cb.box(black, F, s, s + 0.02, O + 0.13, O + 0.16, Y(0.6), Y(1.3));
  cb.box(black, F, -1.0, L + 1.0, O + 0.12, O + 0.17, Y(1.25), Y(1.3));
  cb.solid(F, -1.0, L + 1.0, O, O + 0.3, Y(0), Y(1.3));
  void THREE;
}

const mod: RefModule = { name: 'salgueiro-villa-500', ids: [1293419500], build };
export default mod;
