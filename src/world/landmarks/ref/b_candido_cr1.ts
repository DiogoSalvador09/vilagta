// Rua Almirante Cândido dos Reis (x -10 .. -60, z 130 .. 270), from Google Street View looked up from the street\n(2026-05, reference only; data/sv-look s-rua-almirante-ca-ndido-dos-reis-*), each front written left to right as\nStreet View shows it (en125Kit specFront): the single-storey grid houses with grey or stone surrounds, the brown-trimmed\nrow under tile eaves, the green-framed arched casements, the azulejo and tile-faced fronts.
import type { CB, P } from './kit';
import type { RefModule } from './index';
import { house, mats } from './facade';
import { specFront, type FrontSpec } from './en125Kit';

type F = { a: P; b: P; L: number; h: number[]; ring: P[] };
const D: Record<number, F> = {
  282945818: { a: [-44.2, 165], b: [-42.7, 170.1], L: 5.3, h: [3.5, 6.5], ring: [[-44.2, 165], [-35, 162.8], [-32.8, 162.2], [-31.5, 167.3], [-35.6, 168.3], [-39.7, 169.4], [-42.7, 170.1]] },
  282945820: { a: [-46.9, 154.5], b: [-45.6, 159.7], L: 5.4, h: [3.7, 5.1], ring: [[-46.9, 154.5], [-41.2, 153], [-40.1, 152.8], [-38.7, 158], [-45.6, 159.7]] },
  282945821: { a: [-47.9, 150.1], b: [-46.9, 154.5], L: 4.5, h: [3.5, 4.2], ring: [[-47.9, 150.1], [-42.2, 148.6], [-41.2, 153], [-46.9, 154.5]] },
  282945822: { a: [-49, 145.7], b: [-47.9, 150.1], L: 4.5, h: [4.9, 5.8], ring: [[-49, 145.7], [-44.9, 144.6], [-40.5, 143.5], [-40, 145.4], [-38, 144.9], [-37.4, 147.3], [-42.2, 148.6], [-47.9, 150.1]] },
  283131035: { a: [-48.6, 178.2], b: [-51.4, 167.5], L: 11.1, h: [9.6, 12.1], ring: [[-65.3, 171.3], [-63.7, 170.8], [-62.8, 174.1], [-56.7, 172.4], [-57.6, 169.1], [-51.4, 167.5], [-48.6, 178.2], [-71.3, 184.4], [-74.2, 173.8]] },
  283131039: { a: [-52.9, 162.3], b: [-54.3, 157.3], L: 5.2, h: [5.5, 6.3], ring: [[-58.4, 163.8], [-59.8, 158.8], [-54.3, 157.3], [-52.9, 162.3]] },
  283131040: { a: [-54.3, 157.3], b: [-55.4, 152.9], L: 4.5, h: [5.2, 6.7], ring: [[-54.3, 157.3], [-59.8, 158.8], [-66.7, 160.6], [-67.9, 156.1], [-63.5, 155], [-55.4, 152.9]] },
  283131041: { a: [-55.4, 152.9], b: [-56.5, 149.3], L: 3.8, h: [9, 10.8], ring: [[-63.5, 155], [-64.9, 149.2], [-63.4, 148.9], [-57, 147.3], [-57, 147.6], [-58.7, 148], [-58.2, 149.7], [-56.5, 149.3], [-55.4, 152.9]] },
  283131042: { a: [-57, 147.3], b: [-58.5, 141.9], L: 5.6, h: [5.6, 6.4], ring: [[-63.4, 148.9], [-64.8, 143.6], [-64.2, 143.4], [-58.5, 141.9], [-57, 147.3]] },
  283131043: { a: [-58.5, 141.9], b: [-59.7, 137.4], L: 4.7, h: [6, 6.6], ring: [[-64.2, 143.4], [-65.4, 138.9], [-62.5, 138.1], [-59.7, 137.4], [-58.5, 141.9]] },
  285193152: { a: [-27.7, 226.3], b: [-26.5, 230.7], L: 4.6, h: [2.8, 3.5], ring: [[-27.7, 226.3], [-22.9, 225], [-20.5, 224.4], [-19.3, 228.8], [-21.1, 229.3], [-26.5, 230.7]] },
  285193153: { a: [-28.2, 221.3], b: [-26.9, 226], L: 4.9, h: [3.2, 4.4], ring: [[-26.9, 226], [-28.2, 221.3], [-24.2, 220.3], [-22.9, 225]] },
  285193154: { a: [-30.5, 216.1], b: [-29, 221.6], L: 5.7, h: [6.2, 7.1], ring: [[-30.5, 216.1], [-27, 215.1], [-26.4, 217.3], [-22.9, 216.3], [-23.5, 214.2], [-21.9, 213.7], [-20.4, 219.3], [-24.2, 220.3], [-29, 221.6]] },
  285193155: { a: [-33, 206.5], b: [-30.5, 216.1], L: 9.9, h: [8.8, 12.2], ring: [[-33, 206.5], [-27.4, 205.1], [-26.8, 207.4], [-22.3, 206.2], [-20.4, 213.3], [-21.9, 213.7], [-23.5, 214.2], [-27, 215.1], [-30.5, 216.1]] },
  285193156: { a: [-34.6, 200.4], b: [-33, 206.5], L: 6.3, h: [9.3, 11.5], ring: [[-34.6, 200.4], [-27.6, 198.5], [-28.3, 195.7], [-25.5, 195], [-23.1, 203.9], [-27.4, 205.1], [-33, 206.5]] },
  285193157: { a: [-36.8, 192.1], b: [-35.3, 197.6], L: 5.7, h: [2.9, 12.5], ring: [[-36.8, 192.1], [-33.1, 191.1], [-33.7, 188.9], [-26.7, 187], [-24.6, 194.7], [-25.5, 195], [-35.3, 197.6]] },
  285207428: { a: [-38.3, 184], b: [-36, 191.8], L: 8.1, h: [3.4, 4.5], ring: [[-36, 191.8], [-38.3, 184], [-26.5, 180.9], [-24.9, 186.5], [-25.8, 186.7], [-26.7, 187], [-33.7, 188.9], [-33.1, 191.1]] },
  289693862: { a: [-44.5, 194], b: [-46.4, 186.6], L: 7.6, h: [4.7, 6.4], ring: [[-46.4, 186.6], [-44.5, 194], [-51.2, 195.7], [-53.2, 188.4]] },
  289693863: { a: [-40.1, 209.5], b: [-43.1, 198.6], L: 11.3, h: [4.8, 6.2], ring: [[-43.1, 198.6], [-40.1, 209.5], [-48.2, 211.7], [-51.1, 200.8], [-50, 200.5]] },
  289693864: { a: [-38.2, 216.3], b: [-40.1, 209.5], L: 7.1, h: [6.1, 9.4], ring: [[-40.1, 209.5], [-38.2, 216.3], [-48.4, 219.1], [-49, 219.3], [-50.8, 212.5], [-48.2, 211.7]] },
  289693866: { a: [-35.1, 228.1], b: [-36.7, 222.1], L: 6.2, h: [3, 5.1], ring: [[-36.7, 222.1], [-35.1, 228.1], [-43.7, 230.4], [-44.3, 228.3], [-46.4, 228.9], [-47.4, 225], [-46.8, 224.8]] },
};
const S: Record<number, FrontSpec> = {
  282945818: { wall: '#f4f4f1', dado: [0.9, '#4e555c'], trim: '#a7a8a5', trimW: 0.25, row: 'p:#6a3e2a l:#6a3e2a', cornice: true },
  282945820: { wall: '#f2f1ec', trim: '#ecebe6', row: 'p:#a3aca8 l:#e6dcc4', eave: true },
  282945821: { wall: '#f6f6f3', dado: [0.6, '#d8cfc0'], trim: '#d8cfc0', row: 'd:#c9ccc8', eave: true },
  282945822: { wall: '#f2f1ec', trim: '#ecebe6', row: 'p:#a3aca8 l:#e6dcc4', eave: true },
  283131035: { wall: '#f6f6f3', tiles: ['#f4f4f1', '#bdbab2'], row: 'w w p:#7a3a28', up: 'w w', cornice: true },
  283131039: { wall: '#f6f6f3', trim: '#cfccc4', row: 'c:#8a5a3a p:#8a6a52', eave: true },
  283131040: { wall: '#f6f6f3', trim: '#cfccc4', row: 'c:#8a5a3a c:#8a5a3a', eave: true },
  283131041: { wall: '#f6f6f3', trim: '#cfccc4', row: 'p:#8a6a52 c:#8a5a3a', eave: true },
  283131042: { wall: '#f6f6f3', trim: '#cfccc4', row: 'c:#8a5a3a c:#8a5a3a', eave: true },
  283131043: { wall: '#f6f6f3', trim: '#d6d1c6', row: 'p:#6a2a1e l:#7a3a28', eave: true },
  285193152: { wall: '#f6f6f3', trim: '#6a9a4a', dado: [0.4, '#6a9a4a'], row: 'g:#2f5ab0', cornice: true },
  285193153: { wall: '#f6f6f3', trim: '#8a8f94', dado: [0.4, '#3a3d40'], row: 'w g', cornice: true },
  285193154: { wall: '#f2dccd', dado: [0.6, '#5f646a'], row: 'w w', cornice: true },
  // audit round 41 (pano (-34.3, 208.1) looking 75; s from the south): white, a window over a panel of blue-and-cream
  // patterned tiles, the open entrance (nº 38) with marble jambs and a canopy at the north end; the same tiles above
  285193155: { wall: '#f6f6f3', dado: [0.3, '#9a9ea2'], trim: '#8a8f94', row: 'c - d:#5a5e62', cornice: true },
  285193156: { wall: '#c4ccd4', dado: [0.6, '#e8e0d0'], row: 'o w', cornice: true },
  285193157: { wall: '#f6f6f3', dado: [0.5, '#3a5a3a'], trim: '#d6d1c6', row: 'p:#8a2a1e c:#b8322a', eave: true },
  285207428: { wall: '#f6f6f3', tiles: ['#c86a3a', '#e8a070'], row: 'g', cornice: true },
  289693862: { wall: '#f6f6f3', trim: '#d6d1c6', row: 'C:#2f6a5a C:#2f6a5a p:#1f4a3a', eave: true },
  289693863: { wall: '#f6f6f3', trim: '#d6d1c6', row: 'C:#2f6a5a C:#2f6a5a p:#1f4a3a C:#2f6a5a', eave: true },
  289693864: { wall: '#f6f6f3', trim: '#d6d1c6', row: 's:#2c3136 C:#2f6a5a p:#1f4a3a', eave: true },
  289693866: { wall: '#f6f6f3', tiles: ['#2f4a7a', '#8aa0c0'], row: 'w w', cornice: true },
};

function build(cb: CB) {
  for (const id of Object.keys(S).map(Number)) specFront(cb, D[id], S[id], house, mats);
  // 285207428's north face on Rua Combatentes da Grande Guerra (audit round 36, pano (-31.3, 175.6) looking 166; s from
  // the east): white, three six-pane windows and the brown door in wide grey painted surrounds, a grey painted base, a
  // pilaster at the west corner, the tile eave
  const d = D[285207428];
  specFront(cb, { a: [-26.5, 180.9], b: [-38.3, 184], L: 12.2, h: d.h, ring: d.ring },
    { wall: '#f4f4f1', dado: [0.55, '#9a9ea2'], trim: '#9a9ea2', trimW: 0.28, row: 'c c c p:#5a3a28', eave: true, floors: 0 }, (c: CB, h: any) => house(c, { ...h, mass: false, roof: false }), mats);
}

const mod: RefModule = { name: 'candido-cr1', ids: [282945818, 282945820, 282945821, 282945822, 283131035, 283131039, 283131040, 283131041, 283131042, 283131043, 285193152, 285193153, 285193154, 285193155, 285193156, 285193157, 285207428, 289693862, 289693863, 289693864, 289693866], build };
export default mod;
