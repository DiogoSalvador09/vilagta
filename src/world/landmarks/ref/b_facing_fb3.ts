// Facing batch 3: road-facing fronts built from Google Street View looked up from the street (2026-05, reference only;\ndata/sv-look f-*), each written left to right as Street View shows it (en125Kit specFront).
import type { CB, P } from './kit';
import type { RefModule } from './index';
import { house, mats } from './facade';
import { specFront, type FrontSpec } from './en125Kit';

type F = { a: P; b: P; L: number; h: number[]; ring: P[] };
const D: Record<number, F> = {
  285879836: { a: [151.3, 281.6], b: [152.8, 286.8], L: 5.4, h: [2.5, 2.9], ring: [[152.8, 286.8], [151.3, 281.6], [160.4, 279.2], [160.7, 280.2], [161.8, 284.3]] },
  285896734: { a: [216.8, 436], b: [215.8, 432], L: 4.1, h: [15.3, 16.5], ring: [[215.8, 432], [216.8, 436], [210.8, 437.5], [209.8, 433.5]] },
  289693843: { a: [-67.7, 228.6], b: [-69.1, 223.2], L: 5.6, h: [4.2, 5.4], ring: [[-69.1, 223.2], [-67.7, 228.6], [-74.3, 230.2], [-75.8, 224.8]] },
  289693859: { a: [-62.8, 216.1], b: [-61.3, 222], L: 6.1, h: [2.9, 3.2], ring: [[-56.1, 214.3], [-54.6, 220.1], [-61.3, 222], [-62.8, 216.1]] },
  289693865: { a: [-36.7, 222.1], b: [-38.2, 216.3], L: 6.0, h: [6.2, 6.5], ring: [[-38.2, 216.3], [-36.7, 222.1], [-46.8, 224.8], [-48.4, 219.1]] },
  289701174: { a: [27.7, 310.7], b: [15.8, 314], L: 12.3, h: [4.3, 5.7], ring: [[27.7, 310.7], [38.2, 349], [31.7, 350.8], [28.4, 338.4], [22.8, 339.9], [15.8, 314]] },
  289703543: { a: [-78, 279], b: [-76.6, 284.2], L: 5.4, h: [4, 4.1], ring: [[-78, 279], [-71.4, 277.3], [-69.5, 276.8], [-68.1, 282], [-76.6, 284.2]] },
  291949772: { a: [-43.1, 198.6], b: [-44.5, 194], L: 4.8, h: [4.4, 6.2], ring: [[-44.5, 194], [-43.1, 198.6], [-50, 200.5], [-51.2, 195.7]] },
  374323359: { a: [-754.6, 37.6], b: [-756.6, 30.8], L: 7.1, h: [6.4, 8.7], ring: [[-770.2, 42], [-772.1, 35.2], [-756.6, 30.8], [-754.6, 37.6]] },
  374323360: { a: [-756.6, 30.8], b: [-758.4, 23.7], L: 7.3, h: [2.7, 8.6], ring: [[-772.1, 35.2], [-774.1, 27.9], [-758.4, 23.7], [-756.6, 30.8]] },
};
const S: Record<number, FrontSpec> = {
  285879836: { wall: '#e2ddce', dado: [1.0, '#c4c2b4'], row: 'l:#6e5a48 p:#7a4e3a l:#6e5a48', parapet: 0.3 },
  // audit round 36 (pano (225.7, 433.2) looking 255): peach over a ground floor clad in white stone, the insurance
  // shopfront, solid-fronted white balconies above
  285896734: { wall: '#eebc9c', tiles: ['#ece8de', '#e8e4da'], tilesH: 3.2, row: 's:#f4f4f1 s:#f4f4f1', up: 'B B', bal: '#f4f4f1', balSolid: '#f2f1ec' },
  289693843: { wall: '#f6f6f3', dado: [0.3, '#d9d7d0'], trim: '#d9d7d0', row: 'w g:#4a3a2e', eave: true },
  289693859: { wall: '#d8c9a6', dado: [0.4, '#c9c4b6'], trim: '#c9c4b6', trimW: 0.2, row: 'p:#4a2e22 l:#4a2e22', parapet: 0.4 },
  289693865: { wall: '#f6f6f3', dado: [0.4, '#d9d7d0'], row: 'p:#4a2e22 w d:#2f6a4a', up: 'w w', parapet: 0.3 },
  289701174: { wall: '#b9c4ae', dado: [0.6, '#9a9a90'], row: '- - - - g:#6a3a2a b:#b5603e', parapet: 0.3 },
  289703543: { wall: '#f6f6f3', dado: [0.5, '#8a8e90'], trim: '#9aa0a4', trimW: 0.25, row: 'w c:#5a3a28', parapet: 0.5 },
  291949772: { wall: '#f6f6f3', dado: [0.5, '#9a9ea2'], trim: '#bcb8ae', trimW: 0.25, row: 'g:#2f6a4a C:#2f6a4a', cornice: true },
  374323359: { wall: '#f2e2bc', dado: [0.4, '#d9d7d0'], row: 'G:#2f7a4a G:#2f7a4a', up: 'l:#2f7a4a l:#2f7a4a', eave: true },
  374323360: { wall: '#f6f6f3', dado: [0.3, '#d9d7d0'], row: 'G:#2f7a4a', parapet: 0.3 },
};

function build(cb: CB) { for (const id of Object.keys(S).map(Number)) specFront(cb, D[id], S[id], house, mats); }

const mod: RefModule = { name: 'facing-fb3', ids: [285879836, 285896734, 289693843, 289693859, 289693865, 289701174, 289703543, 291949772, 374323359, 374323360], build };
export default mod;
