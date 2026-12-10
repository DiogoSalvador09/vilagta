// Rua do Lusitano, the rest of the street (x -1063 .. -1115), from Diogo's Street View shots (data/refs/sv, 2026-05;\nreference only), each front written left to right as its photo shows it (en125Kit specFront): the peach and yellow\nblocks with red-framed doors and red-barred balconies, the tile-faced houses, the blue house with orange plinth, the\nvilla with the outside stair.
import type { CB, P } from './kit';
import type { RefModule } from './index';
import { house, mats } from './facade';
import { specFront, type FrontSpec } from './en125Kit';

type F = { a: P; b: P; L: number; h: number[]; ring: P[] };
const D: Record<number, F> = {
  374435953: { a: [-1068.8, 161], b: [-1067.4, 180.5], L: 19.6, h: [13.9, 14.6], ring: [[-1067.4, 180.5], [-1068.8, 161], [-1057.8, 159.8], [-1056.4, 179.4]] },
  374435954: { a: [-1070.2, 140.9], b: [-1068.8, 161], L: 20.1, h: [14.2, 15.1], ring: [[-1068.8, 161], [-1070.2, 140.9], [-1059.2, 140.2], [-1057.8, 159.8]] },
  374435955: { a: [-1070, 121], b: [-1070.2, 140.9], L: 19.9, h: [14.3, 15.5], ring: [[-1070.2, 140.9], [-1070, 121], [-1060.2, 117.4], [-1057.1, 125.5], [-1060.2, 127.1], [-1059.2, 140.2]] },
  374531615: { a: [-1074, 247.1], b: [-1076.7, 238.3], L: 9.2, h: [4, 5.3], ring: [[-1076.7, 238.3], [-1074, 247.1], [-1081.9, 249.3], [-1084.5, 240.5]] },
  705776598: { a: [-1088.6, -173.7], b: [-1090, -103.7], L: 70.0, h: [12.3, 13.6], ring: [[-1069.1, -170], [-1066, -162.1], [-1074.6, -159.2], [-1076.8, -103.7], [-1082.5, -103.7], [-1088.3, -103.7], [-1090, -103.7], [-1088.6, -173.7], [-1073, -180.2]] },
  705781845: { a: [-1096.2, -146.8], b: [-1094.6, -170.3], L: 23.6, h: [3.2, 7.5], ring: [[-1108.5, -147], [-1109.8, -150.1], [-1115.6, -163.7], [-1094.6, -170.3], [-1096.2, -146.8]] },
  705781889: { a: [-1107.3, -100.2], b: [-1115.3, -101.1], L: 8.1, h: [8.9, 9.2], ring: [[-1115.3, -101.1], [-1107.3, -100.2], [-1107.7, -91.3], [-1111.7, -91.3], [-1112.1, -88.7], [-1116.7, -89.6]] },
  705781890: { a: [-1098.4, -85.3], b: [-1098.8, -98.4], L: 13.1, h: [5.9, 8.6], ring: [[-1107.3, -99.3], [-1098.8, -98.4], [-1098.4, -85.3], [-1112.1, -83.8], [-1112.1, -88.7], [-1111.7, -91.3], [-1107.7, -91.3]] },
  705784416: { a: [-1088.7, 55.7], b: [-1089.2, 46.9], L: 8.8, h: [2.3, 3.4], ring: [[-1089.2, 46.9], [-1088.7, 55.7], [-1107.3, 56.7], [-1107.8, 49]] },
  705786704: { a: [-1085.8, 101.8], b: [-1086.7, 90.7], L: 11.1, h: [4.7, 8.3], ring: [[-1086.7, 90.7], [-1085.8, 101.8], [-1093.8, 102.3], [-1093.5, 104.3], [-1105.9, 105.4], [-1106.9, 91.5], [-1098.4, 91.1]] },
  1300296379: { a: [-1079.5, 187.6], b: [-1080.1, 176.8], L: 10.8, h: [6.5, 6.7], ring: [[-1089.3, 177.3], [-1080.1, 176.8], [-1079.5, 187.6], [-1084.5, 187.9], [-1084.6, 184.8], [-1088.9, 185.1]] },
};
const S: Record<number, FrontSpec> = {
  374435953: { wall: '#f2d6c4', dado: [0.6, '#c9c6c0'], trim: '#c8302a', row: 'w d:#c8302a w w w', up: 'w w w w w', bal: '#c86a5a', balSolid: '#e6dccb' },
  374435954: { wall: '#f2e0b4', dado: [0.6, '#c9c6c0'], trim: '#c8302a', row: 'w d:#c8302a w w w', up: 'w w w w w', bal: '#c86a5a', balSolid: '#e6dccb' },
  // audit round 46 (pano (-1075.7, 140.4) looking 86): roller windows only on the ground floor over a grey tiled base
  // ~1 m, a continuous concrete balcony along the first floor with red-and-white rails, grey pilasters between units
  374435955: { wall: '#f2d8a8', dado: [1.0, '#c9c6c0'], trim: '#c8302a', row: 'w w w w w', up: 'w w w w w', bal: '#c86a5a', balFull: true },
  374531615: { wall: '#d6ead2', row: 'l', eave: true },
  705776598: { wall: '#efe9dc', dado: [3.0, '#e6dfd0'], row: 'w - w - w - w - w - w', up: 'w - w - w - w - w - w', cornice: true },
  705781845: { wall: '#f6f6f3', row: '- g:#5a3a28', up: 'l:#2a2a2a', eave: true },
  705781889: { wall: '#b4d6ee', trim: '#f4f4f1', dado: [0.3, '#e0802a'], row: 'w d w', up: 'w w', bal: '#1e1f21' },
  705781890: { wall: '#f6f6f3', tiles: ['#a8582c', '#5a6a3a'], trim: '#e0b030', row: 'g w p w', up: 'w w', bal: '#1e1f21' },
  705784416: { wall: '#f6f6f3', tiles: ['#9a8a3a', '#c8b86a'], row: 'w p w' },
  705786704: { wall: '#efdcaa', trim: '#f4f1e6', row: 'G:#1e1f21 p:#2f5a3a a', up: 'l:#2f6a46 l:#2f6a46', floors: 1, eave: true },
  1300296379: { wall: '#efe0b4', dado: [0.6, '#e6dccb'], row: 'w w w w', up: 'w w w w', bal: '#7a4a2e' },
};

function build(cb: CB) { for (const id of Object.keys(S).map(Number)) specFront(cb, D[id], S[id], house, mats); }

const mod: RefModule = { name: 'lusitano-l3', ids: [374435953, 374435954, 374435955, 374531615, 705776598, 705781845, 705781889, 705781890, 705784416, 705786704, 1300296379], build };
export default mod;
