// Praceta do Limoeiro, from the random Street View audit (round 5, 9 Dec 2026; Google Street View at the real pano
// (-1438.2, 460.1), 2026-05, reference only; data/sv-look r5_0, r5_15):
//  - 374561864 (looking 86): a white two-storey villa: a window each floor at the left, the curved bow window on the
//    first floor over a small arched door, a roller window right; tile eaves. In front, a low wall with white balusters,
//    a black gate and a hedge.
//  - 374561862 / 374561863 (looking 266): white terraced houses, a white garage door and a window below, roller windows
//    above, tile roofs; low white front walls with black arched iron gates.
import type { CB, P } from './kit';
import type { RefModule } from './index';
import * as THREE from 'three';
import { house, mats } from './facade';
import { paintMat, rangeRoof } from './kit';
import { specFront, tilesAt, gardenWall, lineFrame, pentRoof } from './en125Kit';
type D = { a: P; b: P; L: number; h: number[]; ring: P[] };
const V: D = { a: [-1431.2,454.9], b: [-1430.7,465.6], L: 10.7, h: [6.9,8.1], ring: [[-1424,454.5],[-1423.5,465.3],[-1430.7,465.6],[-1431.2,454.9]] };
const T1: D = { a: [-1448.9,462.3], b: [-1449.3,456.3], L: 6.0, h: [6.7,7.9], ring: [[-1449.3,456.3],[-1448.9,462.3],[-1459.7,463.1],[-1460.1,457]] };
const T2: D = { a: [-1448.9,468.9], b: [-1449.4,463.3], L: 5.6, h: [6.7,7.6], ring: [[-1449.4,463.3],[-1448.9,468.9],[-1460.2,469.7],[-1460.4,463.9]] };
const M = { plaster: mats.plaster, tiles: (c: string, sz?: number) => tilesAt(c, sz ?? 0.4) };
/** a line parallel to the front d, o m out */
const out = (d: D, o: number): [P, P] => { const { F, L: l } = lineFrame(d.a, d.b); void l; const a = F.W(0, o), b = F.W(d.L, o); return [[a[0], a[1]], [b[0], b[1]]]; };

function build(cb: CB) {
  const hv = specFront(cb, V, { wall: '#f6f6f3', dado: [0.3, '#d9d7d0'], row: 'c p:#f4f4f1 - w', up: 'c - - -', eave: true }, house, M);
  // the curved bow window on the first floor over the door (round 17 audit: the game had flat arched windows): a
  // half-drum 3.2 m across on a moulded slab, a band of tall panes, a cornice ring
  { const [nx, nz] = [-(V.b[1] - V.a[1]) / V.L, (V.b[0] - V.a[0]) / V.L], c = hv.F.W(4.0, 0), g = hv.g, R = 1.6, rot = Math.atan2(nx, nz);
    const drum = (r: number, y0: number, y1: number, m: THREE.Material, open = true) => { const k = new THREE.Mesh(new THREE.CylinderGeometry(r, r, y1 - y0, 24, 1, open, -Math.PI / 2, Math.PI), m);
      k.position.set(c[0], g + (y0 + y1) / 2, c[1]); k.rotation.y = rot; k.castShadow = true; cb.extras.push(k); };
    const white = paintMat('#f6f6f3', 0.85, 0);
    (white as THREE.MeshStandardMaterial).side = THREE.DoubleSide;
    drum(R, 3.05, 6.4, white); drum(R + 0.15, 2.9, 3.1, white, false); drum(R + 0.15, 6.35, 6.6, white, false);
    drum(R + 0.01, 3.7, 5.5, paintMat('#3a4a58', 0.15, 0.4));
    for (let k = 0; k <= 5; k++) { const t = -Math.PI / 2 + Math.PI * (0.08 + 0.84 * k / 5), m = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.85, 0.08), paintMat('#f4f4f1', 0.6, 0));
      m.position.set(c[0] + (Math.sin(t) * Math.cos(rot) + Math.cos(t) * Math.sin(rot)) * (R + 0.03), g + 4.6, c[1] + (-Math.sin(t) * Math.sin(rot) + Math.cos(t) * Math.cos(rot)) * (R + 0.03)); cb.extras.push(m); } }
  const hs = [T1, T2].map((d) => specFront(cb, d, { wall: '#f6f6f3', dado: [0.3, '#d9d7d0'], row: 'G:#f2f2ee w', up: 'w w', eave: true }, house, M));
  const [va, vb] = out(V, 4.2); gardenWall(cb, va, vb, { h: 0.5, c: '#f2f0ea', rail: 1.0, bal: true, gaps: [[3.0, 4.2, '#1f2022']] });
  for (const d of [T1, T2]) { const [a, b] = out(d, 3.2); gardenWall(cb, a, b, { h: 1.0, c: '#f6f6f3', gaps: [[1.0, 3.6, '#1f2022']] }); }
  // round 45 audit (pano (-1440.4, 461) looking ~266): the terraced pair under a red tile pitched roof with chimneys, a
  // tiled lean-to over the ground floor, a white timber pergola on posts between them
  { for (const [d, h] of [[T1, hs[0]], [T2, hs[1]]] as const) { rangeRoof(cb, h.F, d.L, 10.8, h.g + d.h[0], 2.2, 0.4, '#c25b3c'); pentRoof(cb, h.F, -0.1, d.L + 0.1, h.g + 2.8, 0.9, 0.35);
      cb.box(mats.plaster('#f6f6f3'), h.F, d.L * 0.75, d.L * 0.75 + 0.6, -3.0, -2.4, h.g + d.h[0] + 0.8, h.g + d.h[0] + 3.0); }
    const pg = out(T2, 2.4), wood = paintMat('#f4f4f1', 0.7, 0); const { F, L } = lineFrame(pg[0], pg[1]); const g = cb.ground(pg[0]);
    for (const q of [0.3, L - 0.3]) cb.box(wood, F, q - 0.06, q + 0.06, -0.06, 0.06, g, g + 2.6); cb.box(wood, F, 0, L, -0.08, 0.08, g + 2.5, g + 2.65);
    for (let q = 0.2; q < L; q += 0.5) cb.box(wood, F, q, q + 0.06, -2.2, 0.1, g + 2.6, g + 2.7); }
}

const mod: RefModule = { name: 'audit-r5-limoeiro', ids: [374561864, 374561862, 374561863], build };
export default mod;
