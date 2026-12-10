// Rua Doutor Sousa Martins and Rua Conselheiro Frederico Ramirez (old centre), from Google Street View looked up from\nthe street (2026-05, reference only; data/sv-look), each front written left to right as Street View shows it (en125Kit\nspecFront): white grid houses with stone surrounds, the cream houses with green pilasters, the cottages under tile\neaves, the old house with its green double door.
import type { CB, P } from './kit';
import type { RefModule } from './index';
import { house, mats } from './facade';
import { specFront, type FrontSpec } from './en125Kit';

type F = { a: P; b: P; L: number; h: number[]; ring: P[] };
const D: Record<number, F> = {
  282061294: { a: [-73.8, -112.7], b: [-72.8, -108.8], L: 4.0, h: [3.6, 5.7], ring: [[-64.8, -115.1], [-63.3, -109.7], [-70.7, -107.7], [-69.8, -104.4], [-71.5, -103.9], [-72.2, -106.7], [-73.9, -106.3], [-74.4, -108.4], [-72.8, -108.8], [-73.8, -112.7]] },
  285193142: { a: [-6, 219.8], b: [-7.4, 214.8], L: 5.2, h: [3.5, 5.4], ring: [[-13.9, 221.9], [-17, 222.7], [-18.2, 217.8], [-16, 217.1], [-7.4, 214.8], [-6, 219.8]] },
  285193143: { a: [-7.4, 214.8], b: [-8.6, 210.2], L: 4.8, h: [3.2, 4.6], ring: [[-16, 217.1], [-17.1, 212.6], [-8.6, 210.2], [-7.4, 214.8]] },
  285193144: { a: [-8.6, 210.2], b: [-11.3, 199.9], L: 10.6, h: [9.3, 11.7], ring: [[-17.6, 212.7], [-20.1, 202.4], [-11.3, 199.9], [-8.6, 210.2]] },
  285193146: { a: [-11.3, 199.9], b: [-13.6, 191.2], L: 9.0, h: [12.4, 13.6], ring: [[-20.4, 202.5], [-21.8, 197.3], [-20.9, 197.1], [-21.8, 193.3], [-13.6, 191.2], [-11.3, 199.9]] },
  285207431: { a: [9.9, 248.4], b: [13, 259.7], L: 11.7, h: [2.9, 3.6], ring: [[17.7, 246.1], [22.9, 244.7], [23, 245.2], [27.7, 243.9], [29.1, 248.6], [19.7, 251.3], [20.7, 255.1], [22.7, 254.5], [23.3, 257], [13, 259.7], [9.9, 248.4], [13.1, 247.4]] },
  285207435: { a: [-0.2, 211.9], b: [1.4, 217.5], L: 5.8, h: [3.7, 5.4], ring: [[-0.2, 211.9], [8.1, 209.5], [9.7, 215.2], [8.1, 215.7], [1.4, 217.5]] },
  285207437: { a: [-1.9, 202.1], b: [-0.6, 206.9], L: 5.0, h: [5.1, 5.9], ring: [[-1.9, 202.1], [5.7, 199.9], [7.1, 204.6], [-0.6, 206.9]] },
  285207439: { a: [-5.5, 191.7], b: [-4.1, 197.3], L: 5.8, h: [6.3, 6.9], ring: [[-5.5, 191.7], [5.2, 188.8], [6.6, 194.3], [5.5, 194.7], [-4.1, 197.3]] },
  286249008: { a: [-37.6, -76.9], b: [-44.9, -74.9], L: 7.6, h: [6.5, 9.2], ring: [[-36.3, -72.1], [-31.1, -73.5], [-30, -69.6], [-31.7, -69.1], [-31.2, -66.8], [-41.9, -63.9], [-42, -64.2], [-40.6, -64.5], [-40.9, -65.6], [-42.2, -65.2], [-44, -71.9], [-42.7, -72.3], [-43.1, -74], [-44.5, -73.6], [-44.9, -74.9], [-37.6, -76.9]] },
  377956944: { a: [-460.6, -48.3], b: [-458.1, -38.2], L: 10.4, h: [14.7, 15.2], ring: [[-443.6, -41.6], [-458.1, -38.2], [-460.6, -48.3], [-444.4, -52.2], [-436.4, -54.1], [-433.9, -44]] },
};
const S: Record<number, FrontSpec> = {
  282061294: { wall: '#f6f6f3', dado: [0.5, '#a9acae'], trim: '#d6d1c6', row: 'w p:#5a3a28', parapet: 0.5 },   // (a 4 m wall: seven slots overlapped, 10 Dec)
  285193142: { wall: '#f6f6f3', dado: [0.5, '#e8d8b0'], trim: '#d8c49a', row: 'l:#4a3a30 p:#5a3a28', eave: true },
  285193143: { wall: '#f6f6f3', dado: [0.5, '#e8d8b0'], trim: '#d8c49a', row: 'l:#4a3a30', eave: true },
  285193144: { wall: '#f6f6f3', tiles: ['#a9bcd8', '#eef2f6'], tilesH: 2.8, dado: [0.3, '#5f646a'], row: 'p:#9aa0a5 w', up: 'B w', bal: '#f2f2ee', balSolid: '#f2f2ee', cornice: true },   // azulejos, balcony slab (r8_4)
  285193146: { wall: '#f6f6f3', dado: [0.6, '#5f646a'], row: 'd:#d9dbdc w', cornice: true },
  // audit round 29 (pano (7.1, 254.7) looking 74): faced in small beige tiles over a grey stone base, window, door (nº 12),
  // window, window, all with roller shutters, a stained render parapet over a white cornice
  285207431: { wall: '#ecdcc4', tiles: ['#ece8dc', '#e6e1d4'], tilesH: 2.95, dado: [0.8, '#9a9ea2'], trim: '#e6e2d8', row: 'w d:#efefeb w w', cornice: true, parapet: 0.9 },
  285207435: { wall: '#f6f6f3', dado: [0.5, '#a9acae'], trim: '#d6d1c6', row: 'l:#f4f4f1 d:#f4f4f1', eave: true },
  285207437: { wall: '#f6f6f3', dado: [0.6, '#9a9a98'], trim: '#e8c860', trimW: 0.2, band: '#e8c860', row: 'p:#6a3a22 w', parapet: 1.0, floors: 0, eaveH: 3.6 },   // one storey (Street View r5_2, 9 Dec)
  285207439: { wall: '#f6f6f3', dado: [0.5, '#a9acae'], trim: '#d6d1c6', row: 'c c:#6a3a28 p:#6a2a1e', cornice: true },
  286249008: { wall: '#efe9dc', dado: [0.5, '#c9b896'], trim: '#e6dccb', row: 'c p:#2f5a3a', cornice: true },
  377956944: { wall: '#f6f6f3', dado: [0.6, '#8a8f94'], row: 'w w', up: 'w w' },
};

function build(cb: CB) { for (const id of Object.keys(S).map(Number)) specFront(cb, D[id], S[id], house, mats); }

const mod: RefModule = { name: 'centre-g2', ids: [282061294, 285193142, 285193143, 285193144, 285193146, 285207431, 285207435, 285207437, 285207439, 286249008, 377956944], build };
export default mod;
