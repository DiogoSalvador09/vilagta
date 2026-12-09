// Facing batch 8: road-facing fronts built from Google Street View looked up from the street (2026-05, reference only;\ndata/sv-look f-*), each written left to right as Street View shows it (en125Kit specFront).
import type { CB, P } from './kit';
import type { RefModule } from './index';
import { house, mats } from './facade';
import { specFront, type FrontSpec } from './en125Kit';

type F = { a: P; b: P; L: number; h: number[]; ring: P[] };
const D: Record<number, F> = {
  377014023: { a: [23.4, 681.4], b: [6.7, 685.9], L: 17.3, h: [9.6, 10.3], ring: [[23.4, 681.4], [25.6, 690], [9, 694.4], [6.7, 685.9]] },
  377158064: { a: [-4.4, 593.1], b: [-24, 598.2], L: 20.3, h: [13.1, 15.9], ring: [[-24, 598.2], [-4.4, 593.1], [-1.5, 604.3], [-21.2, 609.3]] },
  377168806: { a: [-12.9, 585.4], b: [11, 579.1], L: 24.7, h: [3, 9.1], ring: [[-16.5, 572.2], [-18.5, 564.9], [-21.5, 553.9], [-13.9, 551.9], [-11.1, 562.8], [-8.1, 573.7], [8.3, 569.1], [11, 579.1], [-12.9, 585.4]] },
  377168811: { a: [-6.2, 515.9], b: [-30.3, 522.4], L: 25.0, h: [3, 9], ring: [[-19, 531.2], [-16.3, 541.4], [-13.5, 551.8], [-21.5, 553.9], [-24.7, 543.2], [-25.5, 543.5], [-26.9, 538.7], [-25, 538.2], [-26.6, 532.4], [-27.5, 532.6], [-30.3, 522.4], [-6.2, 515.9], [-3.3, 526.8]] },
  377168820: { a: [-29.4, 505.8], b: [-12.5, 501.3], L: 17.5, h: [2.1, 3.8], ring: [[-13.5, 497.8], [-12.5, 501.3], [-29.4, 505.8], [-31.2, 499.1], [-27.7, 498.3], [-22.1, 496.7], [-21.2, 499.9]] },
  377168831: { a: [-100.8, 454.7], b: [-99.4, 459.7], L: 5.2, h: [3.9, 4.2], ring: [[-99.4, 459.7], [-100.8, 454.7], [-90.5, 451.9], [-89.1, 456.9]] },
  665223630: { a: [112.5, -429.6], b: [106.9, -468.8], L: 39.6, h: [5, 6.8], ring: [[106.9, -468.8], [112.5, -429.6], [92.2, -426.1], [85.9, -466.2]] },
  700152240: { a: [-345.2, -440.6], b: [-332.4, -444.3], L: 13.3, h: [7.8, 8.7], ring: [[-340.7, -473.7], [-332.4, -444.3], [-345.2, -440.6], [-353.5, -470]] },
};
const S: Record<number, FrontSpec> = {
  377014023: { wall: '#f1eee6', dado: [0.3, '#d9d7d0'], row: 'w - c:#3a2a22 c:#3a2a22 - d:#8a2a2e -', up: 'w w c w c w c', parapet: 0.5 },
  377158064: { wall: '#e0a58f', tiles: ['#e6dccb', '#d9cfbd'], tilesH: 0.5, row: 'w c - - w - w', up: 'w w w w w w w', bal: '#f2f0ea', balSolid: '#f2f0ea', balFull: true, trim: '#f2f0ea', trimW: 0.12, parapet: 0.6 },
  377168806: { wall: '#f4f3ef', dado: [1.3, '#e3dac8'], trim: '#e9e4da', trimW: 0.18, eaveH: 4.2, row: '- w - - p:#24382c - - w -', parapet: 0.5, floors: 0 },
  377168811: { wall: '#f6f6f3', eaveH: 6.0, row: '- - - - - c:#6a3a28 - w g:#2a2a2a c:#6a3a28 - - - - - - - -', up: '- - - - - - - w - w - - - - - - - -', parapet: 0.3 },
  377168820: { wall: '#f4f3ef', dado: [0.3, '#e8e6e0'], row: '- - p:#c0682e - - - -', parapet: 0.4, floors: 0 },
  377168831: { wall: '#f6f6f3', dado: [0.85, '#e2d6c4'], trim: '#e4d6c2', trimW: 0.2, row: 'p:#6e3a30 l:#5e5c4a', parapet: 0.4, floors: 0 },
  665223630: { wall: '#dedbd2', dado: [0.15, '#2f5fb0'], trim: '#2f5fb0', trimW: 0.22, row: '- - - - - G:#c9ccce - G:#c9ccce - - - - - -', parapet: 0.4, floors: 0 },
  700152240: { wall: '#ebe8e0', dado: [0.3, '#d9d7d0'], row: '- - - - s:#d9dbdc s:#d9dbdc l:#d9dbdc d:#d9dbdc', up: '- - - - c:#3a5a8a c:#3a5a8a - -', parapet: 0.5 },
};

function build(cb: CB) { for (const id of Object.keys(S).map(Number)) specFront(cb, D[id], S[id], house, mats); }

const mod: RefModule = { name: 'facing-fb8', ids: [377014023, 377158064, 377168806, 377168811, 377168820, 377168831, 665223630, 700152240], build };
export default mod;
