// Rua dos Flamingos, Rua Dr José Sequeira Colaço Fernandes, Rua Jacinto José de Andrade's rest, Rua Zeca Afonso,\nTravessa da Cegonha, from Google Street View looked up from the street (2026-05, reference only; data/sv-look), each\nfront written left to right as Street View shows it (en125Kit specFront): the mint and white cottages, the green-railed\nblocks, the yellow and orange-tiled houses, the cream houses with garage doors.
import type { CB, P } from './kit';
import type { RefModule } from './index';
import { house, mats } from './facade';
import { specFront, type FrontSpec } from './en125Kit';

type F = { a: P; b: P; L: number; h: number[]; ring: P[] };
const D: Record<number, F> = {
  705784405: { a: [-1168.9, 9.5], b: [-1168.6, 15.4], L: 5.9, h: [3.1, 3.8], ring: [[-1150.6, 8.8], [-1150.2, 14.1], [-1168.6, 15.4], [-1168.9, 9.5]] },
  705784406: { a: [-1168.6, 15.4], b: [-1168.2, 23], L: 7.6, h: [3.2, 7], ring: [[-1150.2, 14.1], [-1150.1, 15.7], [-1149.7, 22.3], [-1168.2, 23], [-1168.6, 15.4]] },
  705784407: { a: [-1169.1, 23], b: [-1168.8, 30], L: 7.0, h: [3.3, 9.4], ring: [[-1149.7, 22.3], [-1149.7, 23.5], [-1149.7, 30.6], [-1156.4, 30.2], [-1156.4, 30.3], [-1168.8, 30], [-1169.1, 23]] },
  1031040435: { a: [-488.4, 220.4], b: [-473.7, 216.4], L: 15.2, h: [13.5, 16.3], ring: [[-492.2, 207.1], [-477.5, 202.8], [-473.7, 216.4], [-488.4, 220.4]] },
  1031040439: { a: [-470.4, 236.6], b: [-485.1, 240.7], L: 15.3, h: [13, 15.7], ring: [[-485.1, 240.7], [-470.4, 236.6], [-466.7, 250.2], [-481.5, 254]] },
  1031040440: { a: [-456, 232.6], b: [-470.4, 236.6], L: 14.9, h: [12.9, 15.6], ring: [[-470.4, 236.6], [-456, 232.6], [-452.4, 246.1], [-466.7, 250.2]] },
  377158063: { a: [-24, 598.2], b: [-38.8, 601.9], L: 15.3, h: [13.1, 15.5], ring: [[-38.8, 601.9], [-24, 598.2], [-21.2, 609.3], [-35.9, 613]] },
  377158067: { a: [-40.4, 581.4], b: [-42.5, 573.4], L: 8.3, h: [3.5, 5.9], ring: [[-51.5, 584.1], [-52.6, 579.5], [-55.5, 580.2], [-56.4, 576.9], [-54.7, 576.4], [-50.8, 575.5], [-42.5, 573.4], [-40.4, 581.4]] },
  377158073: { a: [-45.3, 562.3], b: [-48.6, 550], L: 12.7, h: [2.9, 4], ring: [[-53.7, 564.5], [-55.5, 557.6], [-54, 557.2], [-55.5, 551.8], [-48.6, 550], [-45.3, 562.3]] },
  377158075: { a: [-48.6, 550], b: [-49.9, 545], L: 5.2, h: [3.1, 4.2], ring: [[-55.5, 551.8], [-62, 553.4], [-63.3, 548.4], [-59.8, 547.5], [-49.9, 545], [-48.6, 550]] },
  377158076: { a: [-49.9, 545], b: [-51.1, 540.7], L: 4.5, h: [6, 7.3], ring: [[-59.8, 547.5], [-60.4, 545.2], [-63, 545.8], [-63.5, 544], [-51.1, 540.7], [-49.9, 545]] },
  377168824: { a: [-55.7, 490.8], b: [-54.5, 495.1], L: 4.5, h: [9.3, 11.8], ring: [[-41.3, 487], [-40.1, 491.2], [-54.5, 495.1], [-55.7, 490.8]] },
  377168826: { a: [-52.2, 503.7], b: [-50.1, 511.2], L: 7.8, h: [2.9, 9.3], ring: [[-36.5, 499.5], [-36.3, 500.4], [-31.2, 499.1], [-29.4, 505.8], [-50.1, 511.2], [-52.2, 503.7]] },
  377168843: { a: [-75.3, 453.1], b: [-76.8, 448.2], L: 5.1, h: [2.9, 3.7], ring: [[-76.8, 448.2], [-75.3, 453.1], [-89.1, 456.9], [-90.5, 451.9], [-86.1, 450.7]] },
  376049120: { a: [-503.2, -88.5], b: [-489.6, -92], L: 14.0, h: [3.3, 7.1], ring: [[-492.7, -101.3], [-492, -101.5], [-489.6, -92], [-503.2, -88.5], [-504.7, -94.3], [-501.4, -95], [-502.2, -98], [-505.4, -97.2], [-505.6, -98.1]] },
  376049125: { a: [-466, -98.7], b: [-452.6, -102.1], L: 13.8, h: [9.3, 10.8], ring: [[-467.4, -111.2], [-455.9, -114.1], [-452.6, -102.1], [-466, -98.7], [-469.1, -110.7]] },
  376964472: { a: [-490, -80], b: [-504.7, -76.2], L: 15.2, h: [6.3, 6.5], ring: [[-502, -66.3], [-504.7, -76.2], [-490, -80], [-488.6, -74.8], [-490.1, -74.5], [-489.8, -73.2], [-492.8, -72.4], [-491.9, -68.9], [-492.6, -68.7]] },
  377956952: { a: [-474.3, -84.1], b: [-485.5, -81.2], L: 11.6, h: [14.7, 17.9], ring: [[-474.3, -84.1], [-469.7, -67.2], [-481.5, -64.2], [-484.5, -75.8], [-488.6, -74.8], [-490, -80], [-485.5, -81.2]] },
  686637914: { a: [-592.6, -67.3], b: [-534.7, -82.5], L: 59.9, h: [13.2, 15.2], ring: [[-537.9, -94.8], [-534.7, -82.5], [-592.6, -67.3], [-595.8, -79.6]] },
  1030997386: { a: [-533.5, -67.9], b: [-559.5, -60.9], L: 26.9, h: [14.9, 17.2], ring: [[-554.5, -41.8], [-559.5, -60.9], [-533.5, -67.9], [-530.7, -54.9], [-543.7, -52], [-541.9, -44.7]] },
};
const S: Record<number, FrontSpec> = {
  705784405: { wall: '#cfdcd6', dado: [0.6, '#d9b9a8'], trim: '#f4f4f1', row: 'g:#f4f4f1 w', cornice: true },
  705784406: { wall: '#f6f6f3', dado: [0.5, '#a9c0c8'], trim: '#9fbfd0', trimW: 0.14, row: 'l:#5a3a28 g:#3a2a24', cornice: true },
  705784407: { wall: '#f6f6f3', dado: [0.45, '#e6dcc2'], row: 'l:#f4f4f1 l:#f4f4f1', cornice: true },
  1031040435: { wall: '#f6f6f3', dado: [0.6, '#d6e2dc'], row: 'w w w d w w', up: 'w B w B w w', bal: '#3f8a72' },
  1031040439: { wall: '#f6f6f3', dado: [0.6, '#d6e2dc'], row: 'w w d w w', up: 'w B w B w', bal: '#3f8a72' },
  // audit round 37 (pano (-470.8, 226.6) looking 165): a full grid of roller windows, green railed balconies in every
  // bay of every floor
  1031040440: { wall: '#f6f6f3', dado: [0.6, '#d6e2dc'], row: 's:#6a2a22 s:#6a2a22 w w d', up: 'B B B B B', bal: '#3f8a72' },
  377158063: { wall: '#f2d9a6', dado: [0.9, '#ddd3c2'], row: '- - - -', up: 'w w w w', parapet: 0.3 },
  377158067: { wall: '#c8703a', tiles: ['#c8703a', '#d8844a'], tilesH: 2.9, dado: [0.5, '#5f646a'], row: 'w w g', parapet: 0.3 },
  377158073: { wall: '#efd79a', dado: [0.4, '#c4c6c4'], row: 'G:#f4f4f1 p:#f4f4f1', parapet: 0.3 },
  377158075: { wall: '#efd79a', row: '- - -', parapet: 0.3 },
  377158076: { wall: '#f6f6f3', row: 'p:#f4f4f1 w', parapet: 0.3 },
  377168824: { wall: '#f6f6f3', dado: [0.9, '#d9d4c8'], row: 'w - d:#8a9a90', up: 'w w', bal: '#f2f2ee', balSolid: '#f2f2ee' },
  377168826: { wall: '#f6f6f3', dado: [0.6, '#d9d4c8'], row: 'w p:#f4f4f1 w p:#3d6a66', up: 'w w w w', bal: '#f2f2ee' },
  377168843: { wall: '#f6f6f3', dado: [0.6, '#d8cdb8'], trim: '#d8cdb8', trimW: 0.22, row: 'p:#3a2a20', cornice: true },
  376049120: { wall: '#f0e0b4', dado: [0.5, '#d9c49a'], row: 'l l', parapet: 0.3 },
  376049125: { wall: '#f2f0ea', trim: '#d9907c', trimW: 0.35, row: 'g:#8aa0b0 c w:#b8925e', up: 'w:#b8925e w:#b8925e', parapet: 0.3 },
  376964472: { wall: '#f0dcb8', tiles: ['#d9a59a', '#f4efe8'], tilesH: 1.3, row: 'd G:#9aa0a5 g:#f4f4f1 w', up: 'w w', parapet: 0.3 },
  377956952: { wall: '#f1d4a8', dado: [0.5, '#9a9ea2'], row: 'w w d:#f4f4f1', up: 'B D B', bal: '#f2f2ee', balSolid: '#f4f4f2', parapet: 0.3 },   // solid white balconies flank a railed one (r8_10)
  686637914: { wall: '#f6f6f3', dado: [0.8, '#cfcac2'], row: '(w d w w)*4', up: '(w w w w)*4', parapet: 0.3 },
  1030997386: { wall: '#e9c27a', dado: [0.8, '#e6ddd0'], row: 'G w w g:#f4f4f1', up: 'w w w', bal: '#f2f2ee', parapet: 0.3 },
};

function build(cb: CB) {
  for (const id of Object.keys(S).map(Number)) specFront(cb, D[id], S[id], house, mats);
  // 686637914's other long face, on Rua da Utopia (Street View pano r3_9 at (-568.5, -92.9) looking 164, 9 Dec 2026):
  // plain white, roller-shuttered windows alternating with small ones, no shops; no extra volume or roof
  const d = D[686637914];
  specFront(cb, { a: d.ring[0], b: d.ring[3], L: Math.hypot(d.ring[3][0] - d.ring[0][0], d.ring[3][1] - d.ring[0][1]), h: d.h, ring: d.ring },
    { wall: '#f4f3ef', dado: [0.5, '#d9d7d0'], row: '(w q w w q)*5', up: '(w q w w q)*5', parapet: 0.3 }, (c, h) => house(c, { ...h, mass: false, roof: false }), mats);
  // 1030997386's west face on Praceta Zeca Afonso (audit round 24, pano (-562.9, -40.3) looking 74): white, a tall tan
  // band over the ground floor with plain windows, arched open loggias with white railings on the first floor at its
  // south end
  const e = D[1030997386];
  specFront(cb, { a: [-559.5, -60.9], b: [-554.5, -41.8], L: 19.7, h: e.h, ring: e.ring },
    { wall: '#f6f6f3', dado: [2.9, '#d9b888'], row: 'w w w w w w w', up: 'w w w w B a a', bal: '#f2f2ee', parapet: 0.3 }, (c, h) => house(c, { ...h, mass: false, roof: false }), mats);
}

const mod: RefModule = { name: 'misc-g8', ids: [705784405, 705784406, 705784407, 1031040435, 1031040439, 1031040440, 377158063, 377158067, 377158073, 377158075, 377158076, 377168824, 377168826, 377168843, 376049120, 376049125, 376964472, 377956952, 686637914, 1030997386], build };
export default mod;
