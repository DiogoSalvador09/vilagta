// From the random Street View audit, round 10 (9 Dec 2026; Google Street View at the real pano, 2026-05, reference
// only; data/sv-look r10_4): 377012092 at the end of the block on Av. Eng. Sebastião Ramirez (pano (-15, 795.8) looking
// 345): its gable end faces the avenue: white, three storeys under a low pitched roof, almost blank, three small windows
// stacked in the middle. The game had two storeys and four windows.
import type { CB, P } from './kit';
import type { RefModule } from './index';
import { house, mats } from './facade';
import { specFront, tilesAt } from './en125Kit';
type D = { a: P; b: P; L: number; h: number[]; ring: P[] };
const E: D = { a: [-30.5,784.2], b: [-19.9,781.6], L: 10.9, h: [8.4,9.4], ring: [[-30.5,784.2],[-33.7,771.7],[-33.2,771.5],[-34.5,766.2],[-24.6,763.9],[-19.9,781.6]] };
const M = { plaster: mats.plaster, tiles: (c: string, sz?: number) => tilesAt(c, sz ?? 0.4) };

function build(cb: CB) {
  specFront(cb, E, { wall: '#f6f6f3', dado: [0.4, '#d9d7d0'], row: '- c -', up: '- c -', floors: 2, eaveH: 8.4, eave: true }, house, M);
}

const mod: RefModule = { name: 'audit-r10', ids: [377012092], build };
export default mod;
