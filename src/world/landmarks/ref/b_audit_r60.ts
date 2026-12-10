// The water pumping station's two huts on Av. das Comunidades Portuguesas, below the water tower (audit round 60; Google
// Street View at the real pano (-742.6, 405.8) looking 69, 2026-05, reference only; data/sv-look r60_9). No OSM or LiDAR
// footprint: placed and sized from the 2023 aerial photo (two flat-roofed boxes ~6.2 x 3.8 m, their long sides running
// SSE on a concrete yard). Street View: beige render, a thin coping, a large louvred vent high on each front, a green
// weld-mesh fence on posts ~3.5 m in front with a gate on the right. The yard is plaza in roadFixes.ts.
import * as THREE from 'three';
import type { CB, P } from './kit';
import type { RefModule } from './index';
import { paintMat } from './kit';
import { lineFrame } from './en125Kit';

const U: P = [0.361, 0.933], V: P = [-0.933, 0.361];   // along the huts (SSE), and out of their fronts (WSW, toward the road)
const at = (c: P, a: number, b: number): P => [c[0] + U[0] * a + V[0] * b, c[1] + U[1] * a + V[1] * b];

function build(cb: CB) {
  const wall = paintMat('#e6dcc0', 0.9, 0), cope = paintMat('#d8ceb4', 0.8, 0), lv = paintMat('#cfc6ae', 0.7, 0.1), H = 3.3;
  for (const [c, vs] of [[[-735.85, 399.6], 3.9], [[-733.4, 405.75], 1.4]] as [P, number][]) {
    // the front runs from the NNW end to the SSE end, its outward side toward the road
    const { F, L } = lineFrame(at(c, -3.1, 1.9), at(c, 3.1, 1.9)), g = cb.ground(c);
    cb.box(wall, F, 0, L, -3.8, 0, g - 0.3, g + H);
    cb.box(cope, F, -0.08, L + 0.08, -3.88, 0.08, g + H, g + H + 0.12);
    cb.mass(cope, [F.W(0, -3.8), F.W(L, -3.8), F.W(L, 0), F.W(0, 0)], g + H + 0.1, g + H + 0.13);
    // the louvred vent: a frame and slats
    cb.box(cope, F, vs - 1.05, vs + 1.05, 0, 0.05, g + 1.8, g + 2.9);
    for (let y = 1.9; y < 2.8; y += 0.1) cb.box(lv, F, vs - 0.95, vs + 0.95, 0.03, 0.08, g + y, g + y + 0.05);
    cb.solid(F, 0, L, -3.8, 0, g, g + H);
  }
  // the fence ~3.5 m in front of the huts, from past the north hut to past the south one, a gate at the south end
  const a = at([-734.6, 402.7], -8, 5.4), b = at([-734.6, 402.7], 8.5, 5.4), { F, L } = lineFrame(a, b), g = Math.min(cb.ground(a), cb.ground(b));
  const green = paintMat('#2f6a3a', 0.5, 0.4), mesh = new THREE.MeshStandardMaterial({ color: '#2f6a3a', transparent: true, opacity: 0.3, roughness: 0.6, side: THREE.DoubleSide });
  for (let q = 0; q <= L; q += 2.5) cb.box(green, F, q - 0.04, q + 0.04, -0.04, 0.04, g, g + 1.9);
  cb.box(mesh, F, 0, L - 3.2, -0.005, 0.005, g + 0.05, g + 1.9); cb.box(green, F, 0, L - 3.2, -0.015, 0.015, g + 1.86, g + 1.9);
  cb.box(green, F, L - 3.1, L - 0.1, -0.02, 0.02, g + 0.1, g + 0.15); cb.box(green, F, L - 3.1, L - 0.1, -0.02, 0.02, g + 1.85, g + 1.9);
  for (let q = L - 3.0; q < L - 0.1; q += 0.25) cb.box(green, F, q - 0.01, q + 0.01, -0.02, 0.02, g + 0.1, g + 1.9);
  cb.solid(F, 0, L, -0.05, 0.05, g, g + 1.9);
}

const mod: RefModule = { name: 'audit-r60', ids: [], build };
export default mod;
