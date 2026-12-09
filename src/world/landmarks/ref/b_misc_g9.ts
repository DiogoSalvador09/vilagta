// Beco do Forcado, Rua António Fernando Santos Tossan, Rua do Lusitano's last pieces, Rua Domiciliano Palma's rest,\nRua Padre Jorge Leiria's rest and nearby, from Google Street View looked up from the street (2026-05, reference only;\ndata/sv-look), each front written left to right as Street View shows it (en125Kit specFront).
import type { CB, P } from './kit';
import type { RefModule } from './index';
import { house, mats } from './facade';
import { specFront, lineFrame, tilesAt, type FrontSpec } from './en125Kit';
import { paintMat } from './kit';

type F = { a: P; b: P; L: number; h: number[]; ring: P[] };
const D: Record<number, F> = {
  375953558: { a: [-565, -126.1], b: [-568.8, -140.6], L: 15.0, h: [11.4, 11.7], ring: [[-577.9, -122.8], [-581.7, -137.4], [-568.8, -140.6], [-565, -126.1]] },
  375953559: { a: [-568.8, -140.6], b: [-572.6, -154.8], L: 14.7, h: [11.4, 11.6], ring: [[-581.7, -137.4], [-585.4, -151.3], [-572.6, -154.8], [-568.8, -140.6]] },
  374323370: { a: [-743.5, 5.5], b: [-739, 21.6], L: 16.7, h: [13.1, 16.1], ring: [[-739, 21.6], [-743.5, 5.5], [-728.5, 1.4], [-724.3, 17.5]] },
  374323371: { a: [-748, -10.6], b: [-743.5, 5.5], L: 16.7, h: [13.1, 16.2], ring: [[-743.5, 5.5], [-748, -10.6], [-732.9, -14.9], [-728.5, 1.4]] },
  374323373: { a: [-754.9, -42.5], b: [-750.6, -26.9], L: 16.2, h: [13, 17.1], ring: [[-750.6, -26.9], [-754.9, -42.5], [-740.6, -46.2], [-736.6, -30.4]] },
  374323375: { a: [-738.6, 22.9], b: [-737.6, 26.6], L: 3.8, h: [13.1, 14.6], ring: [[-734.2, 21.7], [-733.2, 25.3], [-737.6, 26.6], [-738.6, 22.9]] },
  705784400: { a: [-1090, 32.3], b: [-1090.4, 24.2], L: 8.1, h: [2.8, 4.3], ring: [[-1108.7, 25.2], [-1090.4, 24.2], [-1090, 32.3], [-1108.1, 33.8]] },
  // the OSM outline covered the yard behind the low white wall at the end of Travessa da Cegonha (Street View r22_0 /
  // r23_15 / r26_5 at (-1108, 34.1) looking 176; the 2023 photo's shadowed strip x -1110 .. -1104): split in two, the
  // east part here, the two-storey green-tiled house west of the yard in build(); a low white wall closes the yard's back
  705784415: { a: [-1089.2, 46.9], b: [-1089.5, 34.4], L: 12.5, h: [6, 14.7], ring: [[-1103.5, 35.5], [-1089.5, 34.4], [-1089.2, 46.9], [-1103.5, 48.5]] },
  374561884: { a: [-1374.7, 470.3], b: [-1379.6, 470.6], L: 4.9, h: [3.1, 3.2], ring: [[-1373.8, 479.3], [-1379.4, 479.7], [-1379.7, 475.4], [-1379.2, 475.4], [-1379.6, 470.6], [-1374.7, 470.3]] },
  374561885: { a: [-1379.6, 470.6], b: [-1388, 471.1], L: 8.4, h: [3.1, 3.6], ring: [[-1379.2, 475.4], [-1379.7, 475.4], [-1379.4, 479.7], [-1379.4, 480.5], [-1377.3, 480.4], [-1377.1, 483.4], [-1383.6, 483.7], [-1383.9, 479.7], [-1387.4, 479.9], [-1388, 471.1], [-1379.6, 470.6]] },
  705781908: { a: [-1141, -71.7], b: [-1142.2, -61.7], L: 10.1, h: [3.4, 6.6], ring: [[-1142.2, -61.7], [-1141, -71.7], [-1125.8, -71.3], [-1126.9, -61.7]] },
  705781909: { a: [-1141, -80.1], b: [-1141, -71.7], L: 8.4, h: [3, 5.4], ring: [[-1141, -71.7], [-1141, -80.1], [-1126, -79.1], [-1125.8, -71.3]] },
  705781910: { a: [-1140, -88], b: [-1141, -80.1], L: 8.0, h: [2.8, 5.2], ring: [[-1141, -80.1], [-1140, -88], [-1133, -86.6], [-1132.5, -91.7], [-1125.3, -90.9], [-1126, -79.1]] },
  718349837: { a: [9.7, 518.4], b: [14.8, 537.1], L: 19.4, h: [15.3, 17.8], ring: [[24.7, 526], [26.8, 534], [14.8, 537.1], [9.7, 518.4], [21.7, 515.2]] },
  718349838: { a: [20.3, 557.1], b: [25.4, 575.7], L: 19.3, h: [14.8, 17.6], ring: [[25.4, 575.7], [20.3, 557.1], [32.1, 553.9], [34.1, 561.5], [37.2, 572.3]] },
  718349839: { a: [14.8, 537.1], b: [20.3, 557.1], L: 20.7, h: [15.4, 17.9], ring: [[26.8, 534], [32.1, 553.9], [20.3, 557.1], [14.8, 537.1]] },
};
const S: Record<number, FrontSpec> = {
  375953558: { wall: '#efe4cc', dado: [0.4, '#d9d4c8'], row: '(w w w)*2', up: '(w w w)*2' },
  375953559: { wall: '#efe4cc', dado: [0.4, '#d9d4c8'], row: '(w w w)*2', up: '(w w w)*2' },
  374323370: { eaveH: 8.9, wall: '#efc8a8', dado: [3.0, '#ece6da'], trim: '#f4f1e6', band: '#f4ead6', row: 'w w d w w', up: 'D D c D D', bal: '#2a2a2a' },
  374323371: { eaveH: 8.9, wall: '#f4d0aa', dado: [3.0, '#ece6da'], trim: '#f4f1e6', band: '#f4ead6', row: 'w w d w w', up: 'B B l l B B', bal: '#2a2a2a' },
  374323373: { eaveH: 8.9, wall: '#efc8a8', dado: [3.0, '#ece6da'], trim: '#f4f1e6', band: '#f4ead6', row: 'c c d w w', up: 'D D c D D', bal: '#2a2a2a' },
  374323375: { wall: '#efc8a8', dado: [3.0, '#ece6da'], trim: '#f4f1e6', row: 'd', up: 'c' },
  705784400: { wall: '#f6f6f3', dado: [0.6, '#5f646a'], trim: '#a9acae', trimW: 0.2, row: 'c p:#3a7a4a c', floors: 0, cornice: true },
  705784415: { wall: '#f6f6f3', dado: [0.6, '#d9d7d0'], row: 'd w w', up: 'B - B', bal: '#2a2a2a', balSolid: '#f2f2ee' },
  374561884: { wall: '#f6f6f3', dado: [1.0, '#e6c21a'], trim: '#e6c21a', trimW: 0.2, row: 'p:#f4f4f1 l:#2f5a3a', eave: true },
  374561885: { wall: '#f6f6f3', tiles: ['#e6dccb', '#f4efe2'], tilesH: 2.6, row: 'P P P P', eave: true },
  705781908: { wall: '#c8784a', tiles: ['#c8784a', '#d8885a'], tilesH: 2.9, dado: [0.6, '#d9d4c8'], row: 'g:#f4f4f1 l:#f4f4f1 g:#f4f4f1', up: 'l:#f4f4f1', bal: '#f2f2ee' },
  705781909: { wall: '#f6f6f3', dado: [0.7, '#b8785a'], trim: '#c8a888', trimW: 0.2, row: 'w p:#4a2e20 w', floors: 0, eave: true },
  705781910: { wall: '#f6f6f3', dado: [1.0, '#8e8586'], trim: '#a9acae', row: 'd:#f4f4f1 w w', floors: 0, eave: true },
  718349837: { wall: '#f6f6f3', dado: [0.9, '#ece6da'], row: 'o w w w w', up: 'B w w B w', bal: '#f2f2ee', balSolid: '#9aa0a5' },
  718349838: { wall: '#f6f6f3', dado: [0.9, '#ece6da'], row: 'c o w w', up: 'B B w w', bal: '#f2f2ee', balSolid: '#9aa0a5' },
  718349839: { wall: '#f6f6f3', dado: [0.9, '#ece6da'], row: 'o w w c', up: 'B w w B', bal: '#f2f2ee', balSolid: '#9aa0a5' },
};

function build(cb: CB) {
  for (const id of Object.keys(S).map(Number)) specFront(cb, D[id], S[id], house, mats);
  // west of the yard: the two-storey house faced in dark-green tiles on the ground floor, a white glazed enclosed balcony
  // floor above; the yard's back closed by a low white wall
  house(cb, { a: [-1110.5, 36.1], b: [-1113.4, 36.3], ring: [[-1113.4, 36.3], [-1110.5, 36.1], [-1110.5, 49.1], [-1112.3, 49.3]], eave: 6.0,
    wall: mats.plaster('#f4f4f1'), base: { y: 2.9, m: tilesAt('#3f6a46', 0.2) }, openings: [] });
  { const { F, L } = lineFrame([-1110.5, 48.8], [-1103.5, 48.5]), g = cb.ground([-1107, 48.6]); cb.box(mats.plaster('#f4f4f1'), F, 0, L, -0.12, 0.12, g, g + 2.2); cb.solid(F, 0, L, -0.15, 0.15, g, g + 2.2); }
  // the yard's low white wall with its tiled cap and a small brown hatch, across the notch
  { const { F, L } = lineFrame([-1110.5, 36.3], [-1103.5, 35.7]), g = cb.ground([-1107, 36]);
    cb.box(mats.plaster('#f4f4f1'), F, 0, L, -0.12, 0.12, g, g + 1.2); cb.box(paintMat('#8a7a6a', 0.9, 0), F, -0.05, L + 0.05, -0.18, 0.18, g + 1.2, g + 1.28);
    cb.box(paintMat('#6a4a32', 0.8, 0), F, L - 2.2, L - 1.3, -0.14, 0.14, g + 0.05, g + 0.6); cb.solid(F, 0, L, -0.15, 0.15, g, g + 1.3); }
  // 375953559's west front on Beco da Praça de Touros (audit round 23, pano (-592.9, -142.1) looking 75): the Egas Moniz
  // pattern: cream recessed end bays stacked with brown slatted timber balconies, two white towers with roller windows,
  // a yellow strip over the glazed entrance between them
  const d = D[375953559], Y = [0, 2.9, 5.8, 8.7], wf = { c: '#f4f4f1', w: 0.1 };
  const rw = (s0: number, y0: number) => ({ kind: 'win' as const, s: s0, w: 1.1, y0, h: 1.2, col: '#efefeb', frame: wf, shutter: 0.75 });
  const bays: [number, number][] = [[0.2, 2.2], [10.1, 12.1], [12.4, 14.3]];
  const h = house(cb, { a: [-585.4, -151.3], b: [-581.7, -137.4], ring: d.ring, mass: false, roof: false, eave: d.h[0], wall: mats.plaster('#efe4c4'), plinth: { y: 0.4, c: '#c9c6c0', stone: true },
    bands: [{ y0: 0, y1: d.h[0], c: '#f2f2ee', s0: 2.2, s1: 5.2, p: 0.03 }, { y0: 0, y1: d.h[0], c: '#e8bc4a', s0: 5.2, s1: 7.1, p: 0.02 }, { y0: 0, y1: d.h[0], c: '#f2f2ee', s0: 7.1, s1: 10.1, p: 0.03 }],
    openings: [...Y.flatMap((y) => [rw(3.7, y + 1.0), rw(8.6, y + 1.0), ...bays.map(([a, b]) => rw((a + b) / 2, y + 1.0))]),
      { kind: 'door' as const, s: 6.15, w: 1.5, y0: 0.05, h: 2.5, col: '#5a5e62', fill: 'glass' as const, cols: 2, rows: 2, frame: { c: '#5a5e62', w: 0.06 } }] });
  const timber = paintMat('#7a5236', 0.85, 0), slat = paintMat('#5e3e28', 0.9, 0);
  for (const [a, b] of bays) for (const y of Y.slice(1)) {
    cb.box(paintMat('#efeeea', 0.8, 0), h.F, a, b, 0, 0.8, h.g + y - 0.15, h.g + y);
    cb.box(timber, h.F, a, b, 0.75, 0.8, h.g + y, h.g + y + 1.05);
    for (let q = a + 0.05; q < b; q += 0.16) cb.box(slat, h.F, q, q + 0.09, 0.8, 0.83, h.g + y, h.g + y + 1.05);
  }
}

const mod: RefModule = { name: 'misc-g9', ids: [375953558, 375953559, 374323370, 374323371, 374323373, 374323375, 705784400, 705784415, 374561884, 374561885, 705781908, 705781909, 705781910, 718349837, 718349838, 718349839], build };
export default mod;
