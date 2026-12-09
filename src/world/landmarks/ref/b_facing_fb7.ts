// Facing batch 7: road-facing fronts built from Google Street View looked up from the street (2026-05, reference only;\ndata/sv-look f-*), each written left to right as Street View shows it (en125Kit specFront).
import type { CB, P } from './kit';
import type { RefModule } from './index';
import { house, mats } from './facade';
import { specFront, type FrontSpec } from './en125Kit';
import { paintMat } from './kit';

type F = { a: P; b: P; L: number; h: number[]; ring: P[] };
const D: Record<number, F> = {
  376049100: { a: [-562.9, -174.5], b: [-569.9, -174.5], L: 7.0, h: [11.4, 13.7], ring: [[-576.4, -175.1], [-569.9, -174.5], [-562.9, -174.5], [-559.6, -162.1], [-563.8, -160.9], [-571.3, -160.9], [-579.6, -163.1]] },
  376049102: { a: [-518.5, -211.1], b: [-534, -207.1], L: 16.0, h: [13.3, 15.8], ring: [[-518.5, -211.1], [-515.4, -198.9], [-519.3, -198], [-518.3, -194.2], [-519.4, -194], [-529.9, -191.2], [-534, -207.1]] },
  376049135: { a: [-502.7, -215.5], b: [-509.4, -213.8], L: 6.9, h: [8, 10.4], ring: [[-498.9, -200.7], [-496.5, -201.4], [-495.8, -198.6], [-493.9, -199.1], [-492.2, -192.8], [-501, -190.5], [-501.7, -193.2], [-503.8, -192.6], [-509.4, -213.8], [-502.7, -215.5]] },
  376064935: { a: [-446, -140.4], b: [-442.9, -128.4], L: 12.4, h: [14.2, 17.1], ring: [[-437.6, -142.6], [-433.1, -143.7], [-430.1, -131.8], [-437.2, -129.9], [-442.9, -128.4], [-446, -140.4]] },
  376254813: { a: [-400.7, -241.8], b: [-397.6, -228.5], L: 13.7, h: [16.2, 22.7], ring: [[-397.6, -228.5], [-400.7, -241.8], [-383.9, -246.1], [-382.9, -242.6], [-382.1, -242.8], [-381.9, -242.1], [-380.8, -242.5], [-379.4, -237.9], [-383.8, -236.7], [-383.3, -235], [-385.4, -234.5], [-384.5, -230.6], [-385.4, -230.4], [-385.7, -231.6]] },
  376254815: { a: [-371.4, -240.1], b: [-373.7, -248.8], L: 9.0, h: [16.2, 19.6], ring: [[-383.9, -246.1], [-373.7, -248.8], [-371.4, -240.1], [-379.4, -237.9], [-380.8, -242.5], [-381.9, -242.1], [-382.1, -242.8], [-382.9, -242.6]] },
  376964459: { a: [-476.8, 32.5], b: [-451.1, 25.6], L: 26.6, h: [15.6, 19.3], ring: [[-477, 31.6], [-474, 30.8], [-474.7, 28.3], [-477.6, 29.2], [-480.1, 19.8], [-476.9, 18.9], [-477.6, 16.2], [-480.8, 17], [-481, 16.2], [-466.6, 12.4], [-468.1, 6.9], [-456.8, 4.1], [-451.1, 25.6], [-476.8, 32.5]] },
  376964466: { a: [-485.9, -2.2], b: [-484.6, 2.6], L: 5.0, h: [2.5, 3.1], ring: [[-484.6, 2.6], [-485.9, -2.2], [-470.2, -6.1], [-469, -1.4], [-472.3, -0.6]] },
  376977588: { a: [-441.6, 32.4], b: [-451.3, 35], L: 10.0, h: [8.9, 11.4], ring: [[-438.8, 43.6], [-448.3, 46.1], [-451.3, 35], [-441.6, 32.4]] },
  377012080: { a: [-50.2, 733.5], b: [-63.2, 736.7], L: 13.4, h: [8.8, 9.4], ring: [[-50.2, 733.5], [-47.9, 742.8], [-60.9, 746.1], [-63.2, 736.7]] },
  377012082: { a: [-23, 726.8], b: [-50.2, 733.5], L: 28.0, h: [8.7, 9.4], ring: [[-50.2, 733.5], [-23, 726.8], [-20.8, 735.9], [-47.9, 742.8]] },
  377012084: { a: [-78.4, 756.7], b: [-74.3, 774.1], L: 17.9, h: [8.6, 9.4], ring: [[-78.4, 756.7], [-67.8, 754.2], [-63.4, 771.8], [-74.3, 774.1]] },
  377012086: { a: [-82.7, 738.7], b: [-78.4, 756.7], L: 18.5, h: [8.7, 9.5], ring: [[-78.4, 756.7], [-82.7, 738.7], [-72.2, 736.2], [-67.8, 754.2]] },
};
const S: Record<number, FrontSpec> = {
  376049100: { wall: '#e6b46a', tiles: ['#f4f2ec', '#f4f2ec'], tilesH: 2.9, dado: [0.8, '#8a8c8e'], row: 'G:#4a4c4e w:#5a5c5e', up: 'B B', bal: '#2a2c2e', parapet: 0.6 },
  376049102: { wall: '#f2f0ea', dado: [0.6, '#e8b4b4'], band: '#e6b46a', row: 'p:#f4f4f1 w - w w w', up: 'B:#f4f4f1 w - w B:#f4f4f1 w', bal: '#e6b46a', balSolid: '#e6b46a', parapet: 0.6 },
  376049135: { wall: '#c8402e', dado: [0.3, '#8a2a22'], trim: '#e8e4dc', band: '#f4f4f1', row: 'd:#2a2a2a', up: 'c c', cornice: true },
  // audit round 25 (pano (-450.6, -133.9) looking 76): a grey marble base (not dark), no ochre band; the upper floors
  // stand on projecting cream balcony slabs with solid cream fronts and railings
  376064935: { wall: '#f2ecdc', dado: [0.8, '#c4c8ca'], row: 'w w g:#d9dbdc w w', up: 'B B - B B', bal: '#d9dbdc', balSolid: '#ece2c8', parapet: 0.6 },
  376254813: { wall: '#e8e0cc', tiles: ['#e8e0cc', '#ddd4c0'], tilesH: 3.0, dado: [0.3, '#cfc4b0'], row: 'l:#5a3a28 l:#5a3a28 l:#5a3a28 l:#5a3a28 p:#6a1e1e l:#5a3a28 l:#5a3a28 g:#d9dbdc', up: 'w w w w w w w w', parapet: 0.6 },
  376254815: { wall: '#f6f6f3', dado: [0.3, '#e6b44a'], band: '#e6b44a', trim: '#e6b44a', trimW: 0.2, row: 'p:#f2f2ee l:#f4f4f1 l:#f4f4f1 p:#f2f2ee', up: 'w w w w', parapet: 0.6 },
  376964459: { wall: '#f6f6f3', dado: [3.0, '#8a98a8'], row: 's:#e6e4dc s:#e6e4dc d:#e6e4dc s:#e6e4dc s:#e6e4dc', up: 'w w w w w', parapet: 0.6 },
  376964466: { wall: '#f6f6f3', dado: [0.3, '#d9d7d0'], trim: '#e6e4dc', row: '- p:#f2f2ee -', parapet: 0.5, floors: 0 },
  // audit round 32 (pano (-440.3, 23.3) looking 208): the banded block of Rua Cons. Frederico Ramirez continues here:
  // roller windows in every bay, a brown band at each floor slab and brown panels under the windows (build())
  376977588: { wall: '#f6f6f3', dado: [0.3, '#d9d7d0'], row: 'w w w d', up: 'w w w w', parapet: 0.6 },
  377012080: { wall: '#f6f6f3', dado: [0.3, '#d9d7d0'], row: 'w w - w w', up: 'w D w w D', bal: '#f6f6f3', balSolid: '#f6f6f3', parapet: 0.5 },
  377012082: { wall: '#f6f6f3', dado: [0.3, '#d9d7d0'], row: 'w w w - w w w - w w', up: 'w D w - w w D - w w', bal: '#f6f6f3', balSolid: '#f6f6f3', parapet: 0.5 },
  377012084: { wall: '#f6f6f3', dado: [0.3, '#d9d7d0'], row: 'w w w - w w', up: 'w D w - D w', bal: '#f6f6f3', balSolid: '#f6f6f3', parapet: 0.5 },
  377012086: { wall: '#f6f6f3', dado: [0.3, '#d9d7d0'], row: 'w w - w w w', up: 'w D - w D w', bal: '#f6f6f3', balSolid: '#f6f6f3', parapet: 0.5 },
};

function build(cb: CB) {
  const H: Record<number, any> = {};
  for (const id of Object.keys(S).map(Number)) H[id] = specFront(cb, D[id], S[id], house, mats);
  { const h = H[376977588], l = D[376977588].L, brown = paintMat('#6e3e2e', 0.85, 0);
    for (const y of [2.75, 5.65, 8.55]) cb.box(brown, h.F, 0, l, 0, 0.03, h.g + y, h.g + y + 0.3);
    for (const y of [0, 2.9, 5.8]) for (let k = 0; k < 4; k++) { const s = (k + 0.5) * l / 4; cb.box(brown, h.F, s - 0.6, s + 0.6, 0, 0.025, h.g + y + 0.2, h.g + y + 1.0); } }
}

const mod: RefModule = { name: 'facing-fb7', ids: [376049100, 376049102, 376049135, 376064935, 376254813, 376254815, 376964459, 376964466, 376977588, 377012080, 377012082, 377012084, 377012086], build };
export default mod;
