// Praceta do Limoeiro, from the random Street View audit (round 5, 9 Dec 2026; Google Street View at the real pano
// (-1438.2, 460.1), 2026-05, reference only; data/sv-look r5_0, r5_15):
//  - 374561864 (looking 86): a white two-storey villa: a window each floor at the left, the curved bow window on the
//    first floor over a small arched door, a roller window right; tile eaves. In front, a low wall with white balusters,
//    a black gate and a hedge.
//  - 374561862 / 374561863 (looking 266): white terraced houses, a white garage door and a window below, roller windows
//    above, tile roofs; low white front walls with black arched iron gates.
import type { CB, P } from './kit';
import type { RefModule } from './index';
import { house, mats } from './facade';
import { specFront, tilesAt, gardenWall, lineFrame } from './en125Kit';
type D = { a: P; b: P; L: number; h: number[]; ring: P[] };
const V: D = { a: [-1431.2,454.9], b: [-1430.7,465.6], L: 10.7, h: [6.9,8.1], ring: [[-1424,454.5],[-1423.5,465.3],[-1430.7,465.6],[-1431.2,454.9]] };
const T1: D = { a: [-1448.9,462.3], b: [-1449.3,456.3], L: 6.0, h: [6.7,7.9], ring: [[-1449.3,456.3],[-1448.9,462.3],[-1459.7,463.1],[-1460.1,457]] };
const T2: D = { a: [-1448.9,468.9], b: [-1449.4,463.3], L: 5.6, h: [6.7,7.6], ring: [[-1449.4,463.3],[-1448.9,468.9],[-1460.2,469.7],[-1460.4,463.9]] };
const M = { plaster: mats.plaster, tiles: (c: string, sz?: number) => tilesAt(c, sz ?? 0.4) };
/** a line parallel to the front d, o m out */
const out = (d: D, o: number): [P, P] => { const { F, L: l } = lineFrame(d.a, d.b); void l; const a = F.W(0, o), b = F.W(d.L, o); return [[a[0], a[1]], [b[0], b[1]]]; };

function build(cb: CB) {
  specFront(cb, V, { wall: '#f6f6f3', dado: [0.3, '#d9d7d0'], row: 'c - p:#f4f4f1 w', up: 'c C C -', eave: true }, house, M);
  for (const d of [T1, T2]) specFront(cb, d, { wall: '#f6f6f3', dado: [0.3, '#d9d7d0'], row: 'G:#f2f2ee w', up: 'w w', eave: true }, house, M);
  const [va, vb] = out(V, 4.2); gardenWall(cb, va, vb, { h: 0.5, c: '#f2f0ea', rail: 1.0, bal: true, gaps: [[3.0, 4.2, '#1f2022']] });
  for (const d of [T1, T2]) { const [a, b] = out(d, 3.2); gardenWall(cb, a, b, { h: 1.0, c: '#f6f6f3', gaps: [[1.0, 3.6, '#1f2022']] }); }
}

const mod: RefModule = { name: 'audit-r5-limoeiro', ids: [374561864, 374561862, 374561863], build };
export default mod;
