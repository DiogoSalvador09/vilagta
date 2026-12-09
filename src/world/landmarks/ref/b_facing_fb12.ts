// Facing batch 12: road-facing fronts built from Google Street View looked up from the street (2026-05, reference only;\ndata/sv-look f-*), each written left to right as Street View shows it (en125Kit specFront).
import type { CB, P } from './kit';
import type { RefModule } from './index';
import { house, mats } from './facade';
import { specFront, type FrontSpec } from './en125Kit';

type F = { a: P; b: P; L: number; h: number[]; ring: P[] };
const D: Record<number, F> = {
  705786703: { a: [-1084.7, 90.7], b: [-1087.2, 63.7], L: 27.1, h: [3.2, 13.5], ring: [[-1087.2, 63.7], [-1084.7, 90.7], [-1098.4, 91.1], [-1098.9, 86.6], [-1112, 87], [-1112.2, 80.1], [-1106.2, 80], [-1107.3, 65.2]] },
  717516799: { a: [111.8, 360.3], b: [94.2, 365.2], L: 18.3, h: [15.3, 17.2], ring: [[94.2, 365.2], [111.8, 360.3], [114.7, 370.9], [115.5, 374], [98, 378.7]] },
  718344588: { a: [44.9, 480.3], b: [29.7, 484.4], L: 15.7, h: [14.7, 17.4], ring: [[44.9, 480.3], [47.8, 491], [32.6, 495.2], [29.7, 484.4]] },
  718344589: { a: [29.7, 484.4], b: [14.3, 488.7], L: 16.0, h: [14.8, 17.5], ring: [[29.7, 484.4], [32.6, 495.2], [17.2, 499.4], [14.3, 488.7]] },
  718349831: { a: [39.5, 522.1], b: [54.8, 518], L: 15.8, h: [15.7, 17.4], ring: [[54.8, 518], [39.5, 522.1], [36.5, 511.2], [52, 507]] },
  718349832: { a: [24.7, 526], b: [39.5, 522.1], L: 15.3, h: [15.7, 17.4], ring: [[39.5, 522.1], [24.7, 526], [21.7, 515.2], [36.5, 511.2]] },
  718349835: { a: [65.3, 553], b: [49.8, 557.1], L: 16.0, h: [15, 17.5], ring: [[68.1, 564], [52.8, 568.1], [49.8, 557.1], [65.3, 553]] },
  718349836: { a: [49.8, 557.1], b: [34.1, 561.5], L: 16.3, h: [15, 17.5], ring: [[52.8, 568.1], [37.2, 572.3], [34.1, 561.5], [49.8, 557.1]] },
  1030997377: { a: [-711, 33.2], b: [-688.4, 26.3], L: 23.6, h: [19.4, 22.5], ring: [[-693, 9.8], [-697.4, 11], [-696.4, 14.7], [-693.7, 13.9], [-691.5, 21.8], [-694.1, 22.6], [-693.1, 26], [-688.8, 24.8], [-688.4, 26.3], [-711, 33.2], [-714.9, 19.2], [-707, 16.5], [-708.1, 12.7], [-693.4, 8.5]] },
  1030997378: { a: [-695.1, 8.9], b: [-699.6, -7.2], L: 16.7, h: [19, 23.2], ring: [[-708.1, 12.7], [-712.9, -3.3], [-699.6, -7.2], [-695.1, 8.9]] },
  1030997379: { a: [-699.3, -7.2], b: [-704, -23.3], L: 16.8, h: [18.9, 22.3], ring: [[-712.9, -3.3], [-717.7, -19.4], [-704, -23.3], [-699.3, -7.2]] },
  1030997383: { a: [-554.5, -41.8], b: [-552.1, -31], L: 11.1, h: [14.1, 16.2], ring: [[-552.1, -31], [-554.5, -41.8], [-541.9, -44.7], [-539.2, -34]] },
  1030999074: { a: [-829.9, -270.2], b: [-836.2, -294.3], L: 24.9, h: [12.9, 13.6], ring: [[-853, -281], [-847.1, -282.5], [-849.6, -290.5], [-836.2, -294.3], [-829.9, -270.2], [-848.9, -264.9]] },
};
const S: Record<number, FrontSpec> = {
  705786703: { wall: '#f6f6f3', dado: [0.3, '#d9d7d0'], trim: '#b49a74', trimW: 0.3, row: 's:#3a3d40 - p:#c8803a w - s:#3a3d40', parapet: 0.4, floors: 0 },
  717516799: { wall: '#efd890', tiles: ['#f2f1ee', '#e8e7e3'], tilesH: 3.0, dado: [0.2, '#dcdad4'], row: 'w w - G:#f2f2ee G:#f2f2ee', up: 'w w w w w', parapet: 0.6 },
  718344588: { wall: '#f6f4ef', tiles: ['#ece9e2', '#e2dfd8'], tilesH: 1.1, dado: [0.2, '#cfcdc6'], row: 'd:#e6e6e2 w c c c', up: 'w w c c w', parapet: 0.6 },
  718344589: { wall: '#f6f4ef', tiles: ['#ece9e2', '#e2dfd8'], tilesH: 1.1, dado: [0.2, '#cfcdc6'], row: 'c d:#e6e6e2 w c w', up: 'c w w c w', parapet: 0.6 },
  718349831: { wall: '#f4f1ea', tiles: ['#f2f1ee', '#e8e7e3'], tilesH: 3.0, dado: [0.2, '#dcdad4'], row: 'G:#f2f2ee G:#f2f2ee G:#f2f2ee', up: 'w w w', parapet: 0.6 },
  718349832: { wall: '#f4f1ea', tiles: ['#f2f1ee', '#e8e7e3'], tilesH: 3.0, dado: [0.2, '#dcdad4'], row: 'G:#f2f2ee G:#f2f2ee G:#f2f2ee G:#f2f2ee', up: 'D w c w', bal: '#2a2c2e', parapet: 0.6 },
  718349835: { wall: '#f4f1ea', tiles: ['#f2f1ee', '#e8e7e3'], tilesH: 3.0, dado: [0.2, '#dcdad4'], row: 'G:#f2f2ee G:#f2f2ee G:#f2f2ee', up: 'w w w', parapet: 0.6 },
  718349836: { wall: '#f4f1ea', tiles: ['#f2f1ee', '#e8e7e3'], tilesH: 3.0, dado: [0.2, '#dcdad4'], row: 'G:#f2f2ee G:#f2f2ee G:#f2f2ee', up: 'c w c', parapet: 0.6 },
  1030997377: { wall: '#f2dcb8', trim: '#f6f4ef', dado: [0.5, '#d9cdb4'], row: 's:#e8e6e0 s:#e8e6e0 d:#e6e6e2 s:#e8e6e0 s:#e8e6e0 s:#e8e6e0', up: 'B w w B w B', bal: '#3a4a44', parapet: 0.6 },
  1030997378: { wall: '#f0c8a8', tiles: ['#e4d9c6', '#dacfbb'], tilesH: 3.0, dado: [0.2, '#cfc4b0'], trim: '#e8dfcc', trimW: 0.2, row: 'w w p:#f2f2ee d:#e6e6e2 w', up: 'B B w w B', bal: '#3a5a4c', parapet: 0.6 },
  1030997379: { wall: '#f0d4b4', dado: [0.4, '#f2efe8'], band: '#f2e6d0', trim: '#efe6d4', trimW: 0.2, row: 'w w d:#e6e6e2 w w', up: 'B B w w B B', bal: '#5a6660', parapet: 0.6 },
  // audit round 24 (pano (-562.9, -40.3) looking 74): glazed shopfronts either side of a recessed tiled entrance, grey
  // roller shutters above behind a steel-and-glass balcony
  1030997383: { wall: '#f6f6f3', dado: [0.4, '#b8a088'], row: 's:#5a6e78 d:#5a5e62 s:#5a6e78 s:#5a6e78', up: 'B B w w', bal: '#c9ccce', balSolid: '#d6e4e8', parapet: 0.6 },
  1030999074: { wall: '#f6f6f3', tiles: ['#8c8c8e', '#7f7f82'], tilesH: 3.0, dado: [0.3, '#6e6e70'], row: 'w - d:#3a3d40 l l l w', up: 'w w w B w w w', bal: '#f4f4f1', parapet: 0.6 },
};

function build(cb: CB) { for (const id of Object.keys(S).map(Number)) specFront(cb, D[id], S[id], house, mats); }

const mod: RefModule = { name: 'facing-fb12', ids: [705786703, 717516799, 718344588, 718344589, 718349831, 718349832, 718349835, 718349836, 1030997377, 1030997378, 1030997379, 1030997383, 1030999074], build };
export default mod;
