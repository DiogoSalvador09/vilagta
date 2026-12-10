// From the random Street View audit, round 12 (9 Dec 2026; Google Street View at the real pano, 2026-05, reference
// only; data/sv-look r12_0, r12_8):
//  - 374544555, the primary school on the EN125 (pano (-1322.3, 336.6) looking 344): white, single storey with a raised
//    centre carrying ESCOLA PRIMÁRIA under a flat parapet; brown arched doors at each end, a band of brown-framed windows
//    between; in front a low white wall under a ~2 m mesh fence (the game had a pink two-storey block).
//  - 1537677052 on Rua Dr José Sequeira Colaço Fernandes (pano (-400.8, 207.5) looking 346): four storeys, yellow and pink
//    panels between red-and-white pilasters, shutters and small balconies, arched doors on the ground floor, a cream base.
import * as THREE from 'three';
import type { CB, P } from './kit';
import type { RefModule } from './index';
import { house, mats } from './facade';
import { paintMat } from './kit';
import { specFront, tilesAt, sign, panel, gardenWall, lineFrame } from './en125Kit';
type D = { a: P; b: P; L: number; h: number[]; ring: P[] };
const S: D = { a: [-1341.7,321.1], b: [-1314.8,314.2], L: 27.8, h: [7.8,8.4], ring: [[-1317.9,302],[-1314.8,314.2],[-1341.7,321.1],[-1344.9,309.1]] };
const B: D = { a: [-418.8,201], b: [-401.8,196.6], L: 17.6, h: [13.9,15.9], ring: [[-422.2,187.5],[-405.4,183.1],[-401.8,196.6],[-418.8,201]] };
const M = { plaster: mats.plaster, tiles: (c: string, sz?: number) => tilesAt(c, sz ?? 0.4) };

function build(cb: CB) {
  const br = '#5a3a28';
  // round 47 audit (pano (-1312.7, 333.8) looking 345): two storeys, windows in groups of three with ochre-brown frames,
  // blind arches over the ground-floor groups, an arched door at the west end, an ornamental parapet
  const hs = specFront(cb, S, { wall: '#f6f6f3', dado: [0.4, '#d9d7d0'], trim: '#d9c4a0', row: 'C:' + br + ' - (c:' + br + ')*3 - (c:' + br + ')*3 - (c:' + br + ')*3 C:' + br + ' -', up: '- - (c:' + br + ')*3 - (c:' + br + ')*3 - (c:' + br + ')*3 - -', parapet: 0.6, eaveH: 7.8, cornice: true }, house, M) as unknown as { F: ReturnType<typeof lineFrame>['F']; g: number; L: number } | undefined;
  { const { F } = lineFrame(S.a, S.b), g = cb.ground(S.a), mid = S.L / 2;
    sign(cb, F, g, S.L * 0.86, 4.6, 2.6, 0.9, panel('#f6f6f3', [{ t: 'ESCOLA PRIMÁRIA', c: '#3a3a3a', s: 0.5, font: '600 {px}px Georgia, serif' }], 512, 160), 0.07);
    const o = 6, a = F.W(-2, o), b = F.W(S.L + 2, o); gardenWall(cb, [a[0], a[1]], [b[0], b[1]], { h: 0.4, c: '#f2f0ea', gaps: [[mid - 1.5, mid + 1.5, '#3a4a40']] });
    // round 44 audit (pano (-1322.3, 336.6) looking 344): see-through chain-link on posts over the low wall, not a solid
    // screen; a hedge inside it
    const { F: G, L: GL } = lineFrame([a[0], a[1]], [b[0], b[1]]), gy = Math.min(cb.ground([a[0], a[1]]), cb.ground([b[0], b[1]]));
    const post = paintMat('#5a6a60', 0.5, 0.4), mesh = new THREE.MeshStandardMaterial({ color: '#8a9a90', transparent: true, opacity: 0.28, roughness: 0.6, side: THREE.DoubleSide });
    for (let q = 0; q <= GL; q += 2.5) cb.box(post, G, q - 0.03, q + 0.03, -0.03, 0.03, gy + 0.4, gy + 2.4);
    cb.box(post, G, 0, GL, -0.02, 0.02, gy + 2.36, gy + 2.4); cb.box(mesh, G, 0, GL, -0.004, 0.004, gy + 0.4, gy + 2.4); cb.solid(G, 0, GL, -0.06, 0.06, gy, gy + 2.4);
    // round 63 audit (same pano, data/sv-look r63_7): an arched door at the east end too, and the hedge is two rounded
    // clumps (~1.3 m) behind the fence in the middle and to the east, not one long box
    const leaf = paintMat('#3d5f2c', 0.95, 0);
    for (const [s0, s1] of [[13.2, 22.4], [23.2, 30.6]]) for (let q = s0; q <= s1; q += 0.9) cb.geo(leaf, new THREE.SphereGeometry(0.75, 10, 8), G, q, -0.9 - 0.25 * Math.sin(q * 1.7), gy + 0.6, 0, 1, 1 + 0.15 * Math.sin(q * 2.3), 1); }
  void hs;
  specFront(cb, B, { wall: '#eccf72', dado: [0.8, '#ece0c4'], band: '#e8a8a0', trim: '#f4f4f2', row: 'A:#6a4a2a w w A:#6a4a2a w w', up: 'D w D w D w', bal: '#2a2c2e' }, house, M);
  const { F } = lineFrame(B.a, B.b), g = cb.ground(B.a);
  for (const s of [0, B.L / 3, 2 * B.L / 3, B.L]) cb.box(paintMat('#c8483a', 0.7, 0), F, s - 0.2, s + 0.2, 0, 0.12, g + 0.8, g + B.h[0]);   // the red pilasters
}

const mod: RefModule = { name: 'audit-r12', ids: [374544555, 1537677052], build };
export default mod;
