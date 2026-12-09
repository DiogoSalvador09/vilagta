// Facing batch 6: road-facing fronts built from Google Street View looked up from the street (2026-05, reference only;\ndata/sv-look f-*), each written left to right as Street View shows it (en125Kit specFront).
import type { CB, P } from './kit';
import type { RefModule } from './index';
import { house, mats } from './facade';
import { specFront, type FrontSpec } from './en125Kit';

type F = { a: P; b: P; L: number; h: number[]; ring: P[] };
const D: Record<number, F> = {
  374543828: { a: [-1302, 300.5], b: [-1300.8, 309], L: 8.6, h: [3.7, 4.8], ring: [[-1300.8, 309], [-1302, 300.5], [-1295.9, 299.7], [-1294.7, 308]] },
  374561856: { a: [-1463, 409.6], b: [-1462.7, 416.3], L: 6.7, h: [6.4, 7.7], ring: [[-1452.1, 409.2], [-1451.6, 415.7], [-1462.7, 416.3], [-1463, 409.6]] },
  374561859: { a: [-1462.7, 440.8], b: [-1462.3, 447.8], L: 7.0, h: [6.3, 7.6], ring: [[-1452, 440.1], [-1451.5, 447.2], [-1462.3, 447.8], [-1462.7, 440.8]] },
  375090657: { a: [-1570.7, 384.4], b: [-1574.6, 370.1], L: 14.8, h: [3.3, 3.5], ring: [[-1574.6, 370.1], [-1570.7, 384.4], [-1580.4, 387.3], [-1584.3, 373.1]] },
  375953560: { a: [-586.6, -180.4], b: [-593.9, -187.5], L: 10.2, h: [11.3, 12.8], ring: [[-593.9, -187.5], [-586.6, -180.4], [-583.1, -177.8], [-576.4, -175.1], [-579.6, -163.1], [-586.3, -164.9], [-594, -168.7], [-597, -171.7], [-599.2, -174.4], [-601, -180.8]] },
};
const S: Record<number, FrontSpec> = {
  374543828: { wall: '#767c48', dado: [0.3, '#d9d7d0'], band: '#f2f1ec', row: '- g:#efefeb w -', parapet: 0.4, floors: 0 },
  374561856: { wall: '#f0e2b8', dado: [0.3, '#d9d7d0'], band: '#f4f4f1', row: 'a p:#f4f4f1 a', up: 'w w w', eave: true },
  374561859: { wall: '#f2c9a8', dado: [0.3, '#d9d7d0'], band: '#f4f4f1', row: 'a p:#f4f4f1 a', up: 'w w w', eave: true },
  375090657: { wall: '#ecdca4', dado: [0.3, '#d9d7d0'], row: '- l:#4a2e22 - l:#4a2e22 - l:#4a2e22 -', parapet: 0.4, floors: 0, eave: true },
  375953560: { wall: '#f2cf8a', tiles: ['#f4f2ec', '#f4f2ec'], tilesH: 3.0, dado: [0.8, '#8a8c8e'], row: 's:#3a3d40 - G:#4a4c4e - p:#3a3d40', up: 'B:#3a3d40 - D:#3a3d40 - w', bal: '#3a3d40' },
};

function build(cb: CB) {
  for (const id of Object.keys(S).map(Number)) specFront(cb, D[id], S[id], house, mats);
  // 374543828's front on the avenue (audit round 15, pano (-1283.1, 325.6) looking 344): olive green, a white band
  // under the parapet, a roller window and a white barred door
  specFront(cb, { a: [-1300.8, 309], b: [-1294.7, 308], L: 6.2, h: [3.7], ring: D[374543828].ring }, { ...S[374543828], row: 'w g:#efefeb -' }, (c: CB, h: any) => house(c, { ...h, mass: false, roof: false }), mats);
  // 375953560's south-west end on Rua da Angola (audit round 25, pano (-609.1, -199.7) looking 173): a blank white gable,
  // no openings, over a grey base (the game drew the block's ochre with big windows there)
  { const d = D[375953560]; house(cb, { a: [-593.9, -187.5], b: [-601, -180.8], ring: d.ring, mass: false, roof: false, eave: d.h[0], wall: mats.plaster('#f2f1ec'), plinth: { y: 0.6, c: '#8a8c8e' }, openings: [] }); }
}

const mod: RefModule = { name: 'facing-fb6', ids: [374543828, 374561856, 374561859, 375090657, 375953560], build };
export default mod;
