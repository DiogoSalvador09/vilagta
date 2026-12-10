// Rua João de Deus, the rest of the street, from Diogo's Street View shots (data/refs/sv, 2026-05; reference only),\neach front written left to right as its photo shows it (en125Kit specFront): the peach-banded and green-shuttered\nblocks, the dark-framed block with its bay strips, the blue house with the blue double door, the red-tiled house, the\nyellow- and orange-trimmed cottages, the houses with curved balconies, nº 20.
import type { CB, P } from './kit';
import type { RefModule } from './index';
import { house, mats } from './facade';
import { specFront, type FrontSpec } from './en125Kit';

type F = { a: P; b: P; L: number; h: number[]; ring: P[] };
const D: Record<number, F> = {
  377158079: { a: [-75.4, 547.1], b: [-72.9, 556.2], L: 9.4, h: [5.7, 6], ring: [[-72.9, 556.2], [-75.4, 547.1], [-71.8, 546.2], [-71, 549.4], [-64.6, 547.7], [-63, 553.7]] },
  377158109: { a: [-93.3, 509.4], b: [-97.2, 495.6], L: 14.3, h: [13.2, 15.7], ring: [[-102.7, 497], [-97.2, 495.6], [-93.3, 509.4], [-106.8, 513], [-110.7, 499.2]] },
  377158110: { a: [-89, 525.1], b: [-93.3, 509.4], L: 16.3, h: [13.2, 15.7], ring: [[-93.3, 509.4], [-89, 525.1], [-102.4, 528.7], [-106.5, 512.9]] },
  377158114: { a: [-80.2, 560], b: [-83.8, 545.6], L: 14.8, h: [13.3, 15.6], ring: [[-83.8, 545.6], [-80.2, 560], [-92, 562.9], [-95.5, 548.6]] },
  377158139: { a: [-111.8, 448.8], b: [-115.7, 434.6], L: 14.7, h: [11.8, 12.2], ring: [[-115.7, 434.6], [-111.8, 448.8], [-121.2, 451.3], [-125, 437.1]] },
  377158140: { a: [-107.8, 463.2], b: [-111.8, 448.8], L: 14.9, h: [9, 12.4], ring: [[-111.8, 448.8], [-107.8, 463.2], [-117.3, 465.8], [-121.2, 451.3]] },
  377168833: { a: [-105.2, 438.9], b: [-103.4, 445.1], L: 6.5, h: [7, 8.4], ring: [[-103.4, 445.1], [-105.2, 438.9], [-93.9, 435.9], [-91.2, 435.2], [-89.5, 441.3]] },
  377439937: { a: [-76.9, 541.3], b: [-75.4, 547.1], L: 6.0, h: [3.1, 4.2], ring: [[-76.9, 541.3], [-65, 538.3], [-63.5, 544], [-71.8, 546.2], [-75.4, 547.1]] },
  377439944: { a: [-78.7, 534.2], b: [-77.6, 538.5], L: 4.4, h: [8, 11.5], ring: [[-78.7, 534.2], [-69, 531.6], [-67.8, 536], [-77.6, 538.5]] },
  377439948: { a: [-79.9, 529.9], b: [-78.7, 534.2], L: 4.5, h: [8.4, 11.5], ring: [[-78.7, 534.2], [-79.9, 529.9], [-70.3, 527.4], [-69, 531.6]] },
  377439951: { a: [-81.4, 524.3], b: [-79.9, 529.9], L: 5.8, h: [10.6, 11.9], ring: [[-79.9, 529.9], [-81.4, 524.3], [-67.9, 520.8], [-67.2, 523.8], [-70.3, 524.6], [-69.5, 527.2], [-70.3, 527.4]] },
  377439954: { a: [-83.1, 517.8], b: [-81.4, 524.3], L: 6.7, h: [6.6, 9.5], ring: [[-83.1, 517.8], [-73.9, 515.4], [-72.9, 519.1], [-68.7, 518], [-67.9, 520.8], [-81.4, 524.3]] },
  377482067: { a: [-188.9, 167.9], b: [-189.9, 164.1], L: 3.9, h: [9.6, 9.7], ring: [[-189.9, 164.1], [-188.9, 167.9], [-192.2, 168.8], [-193.2, 164.9]] },
};
const S: Record<number, FrontSpec> = {
  377158079: { wall: '#f1e6c8', row: 'w w w', up: 'w w w' },
  377158109: { wall: '#f6f6f3', dado: [0.9, '#e6dccb'], row: 'w w d:#f4f4f1 w', up: 'B w B', bal: '#f4f4f1', balSolid: '#f0a888' },
  377158110: { wall: '#ddd2b4', dado: [0.5, '#c9c6c0'], row: 'l:#1f5a3a l:#1f5a3a d:#d9dbdc w w', up: 'w w w w', bal: '#1e1f21', balSolid: '#f2f2ee' },
  377158114: { wall: '#f4eedc', tiles: ['#c9a86a', '#e6cc94'], dado: [0.9, '#e6dccb'], row: 'w w w' },
  377158139: { wall: '#f6f6f3', dado: [0.6, '#3a3d40'], row: 'w c:#4a3326 p:#4a3326 l:#f4f4f1', up: 'D c:#4a3326 - c:#2f5f9f', bal: '#1e1f21' },
  377158140: { wall: '#f6f6f3', dado: [0.6, '#3a3d40'], row: 'l:#f4f4f1 l:#f4f4f1 p:#3a2a24 c:#3a3d40', up: 'D c:#2c2c2c - c:#2c2c2c', bal: '#1e1f21' },
  377168833: { wall: '#f6f6f3', tiles: ['#b4553a', '#c86a48'], dado: [0.6, '#5f646a'], row: 'w w', up: 'w', bal: '#1e1f21' },
  377439937: { wall: '#f6f6f3', dado: [0.5, '#e8b84a'], trim: '#e8b84a', row: 'p:#4a3326 l:#5a3a28 p:#3a2a24 g:#2f4a3a', cornice: true },
  377439944: { wall: '#f6f6f3', dado: [0.5, '#e6d6c4'], row: 'd:#f4f4f1 w', up: 'w', cornice: true },
  377439948: { wall: '#f6f6f3', dado: [0.5, '#e6d6c4'], row: 'w d:#f4f4f1 w', up: 'w w', cornice: true },
  // audit round 25 (pano (-84.2, 527.1) looking 75): a glazed aluminium door, two roller windows, a pale marble base
  // ~0.8 m, the first floor on a projecting slab with a solid white balcony front
  377439951: { wall: '#f6f6f3', dado: [0.8, '#ebe7df'], row: 'd:#d9dbdc w w', up: 'w w', bal: '#f2f2ee', balSolid: '#f4f4f1', balFull: true },
  377439954: { wall: '#f6f6f3', dado: [0.5, '#e6d6c4'], row: 'g g w', up: 'w w', bal: '#f2f2ee' },
  377482067: { wall: '#f2ece0', dado: [3.0, '#e8dcc0'], row: 'p s:#3a3d40', up: 'w w', bal: '#1e1f21' },   // (a 3.9 m wall: four slots overlapped, 10 Dec)
};

function build(cb: CB) { for (const id of Object.keys(S).map(Number)) specFront(cb, D[id], S[id], house, mats); }

const mod: RefModule = { name: 'joaodeus-jd2', ids: [377158079, 377158109, 377158110, 377158114, 377158139, 377158140, 377168833, 377439937, 377439944, 377439948, 377439951, 377439954, 377482067], build };
export default mod;
