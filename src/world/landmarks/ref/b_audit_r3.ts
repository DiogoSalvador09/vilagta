// Fronts the random Street View audit (round 3, 9 Dec 2026; the game camera at the real pano position) found generic:
//  - 376092912 (Rua Barão do Rio Zêzere / Rua Doutor Sousa Martins, panos r3_2 and r3_14): a modern block, both street
//    fronts: grey-tiled base to ~1.5 m, cream render, grey roller shutters and wide grey aluminium windows on the ground
//    floor, glass-railed balconies on grey slabs above. The second front draws no volume or roof of its own.
// From Google Street View (2026-05, reference only; data/sv-look r3_*).
import type { CB, P } from './kit';
type D = { a: P; b: P; L: number; h: number[]; ring: P[] };
import type { RefModule } from './index';
import { house, mats } from './facade';
import { specFront, tilesAt } from './en125Kit';

const A: D = { a: [-72.6,-272.6], b: [-86.3,-325], L: 54.2, h: [15,24.9], ring: [[-126.9,-258.3],[-140.6,-310.3],[-86.3,-325],[-72.6,-272.6]] };
const B: D = { a: [-140.6,-310.3], b: [-126.9,-258.3], L: 53.8, h: [15,24.9], ring: [[-126.9,-258.3],[-140.6,-310.3],[-86.3,-325],[-72.6,-272.6]] };
const M = { plaster: mats.plaster, tiles: (c: string, sz?: number) => tilesAt(c, sz ?? 0.4) };
const BLOCK = { wall: '#f4f4f2', tiles: ['#8e9296', '#868a8e'] as [string, string], tilesH: 1.5, band: '#8e9296', row: '(G:#9aa0a4 w w c w w)*3', up: '(B B B B B B)*3', bal: '#c9d8de', balFull: true, parapet: 0.6 };   // white, grey slab bands, glass balconies all along (round 6, r6_2)

function build(cb: CB) {
  specFront(cb, A, BLOCK, house, M);
  specFront(cb, B, BLOCK, (c, h) => house(c, { ...h, mass: false, roof: false }), M);
}

const mod: RefModule = { name: 'audit-r3', ids: [376092912], build };
export default mod;
