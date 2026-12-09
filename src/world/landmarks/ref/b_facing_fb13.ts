// Facing batch 13: road-facing fronts built from Google Street View looked up from the street (2026-05, reference only;\ndata/sv-look f-*), each written left to right as Street View shows it (en125Kit specFront).
import type { CB, P } from './kit';
import type { RefModule } from './index';
import { house, mats } from './facade';
import { paintMat } from './kit';
import { specFront, type FrontSpec } from './en125Kit';

type F = { a: P; b: P; L: number; h: number[]; ring: P[] };
const D: Record<number, F> = {
  1030999075: { a: [-826.7, -314.4], b: [-815.9, -272.7], L: 43.1, h: [12.7, 13.5], ring: [[-812.7, -318], [-801.8, -276.3], [-815.9, -272.7], [-826.7, -314.4]] },
  1030999076: { a: [-756.6, -288.4], b: [-760, -303.4], L: 15.4, h: [13, 13.6], ring: [[-774.1, -299.4], [-760, -303.4], [-756.6, -288.4], [-770.4, -284.8]] },
  1030999077: { a: [-760, -303.4], b: [-763.7, -317.5], L: 14.6, h: [12.8, 13.6], ring: [[-774.1, -299.4], [-778.2, -313.5], [-763.7, -317.5], [-760, -303.4]] },
  1030999081: { a: [-631.8, -380.6], b: [-655, -374.3], L: 24.0, h: [11.9, 14.4], ring: [[-655, -374.3], [-631.8, -380.6], [-626.2, -360.4], [-640.4, -356.5], [-641.9, -362], [-651, -359.5]] },
  1030999082: { a: [-621.6, -344], b: [-626.2, -360.4], L: 17.0, h: [12.4, 15.3], ring: [[-626.2, -360.4], [-621.6, -344], [-636, -340.1], [-640.4, -356.5]] },
  1031036659: { a: [-1362.9, 314.6], b: [-1383.2, 319.1], L: 20.8, h: [3, 9.3], ring: [[-1362.9, 314.6], [-1362.2, 318.9], [-1357.7, 317.8], [-1356, 326.7], [-1359.9, 327.6], [-1359, 337.6], [-1367.3, 339.1], [-1368.1, 332.5], [-1380.3, 332.4], [-1381.7, 329], [-1383.2, 319.1]] },
  1031040225: { a: [-672.9, 292], b: [-669.9, 301.7], L: 10.2, h: [12.2, 12.6], ring: [[-672.7, 286.9], [-665.1, 285.7], [-663.9, 288.7], [-662.8, 288.4], [-659.6, 299.8], [-661, 300.2], [-658.7, 308.2], [-657.5, 307.8], [-654.2, 319.5], [-656.2, 320], [-655.6, 322.2], [-662.6, 324.2], [-663.7, 320.2], [-664.6, 320.5], [-667.2, 311.2], [-665.9, 310.3], [-668.8, 301.3], [-669.9, 301.7], [-672.9, 292], [-671.6, 291.2]] },
  1031040226: { a: [-674.7, 327.9], b: [-685.4, 291.4], L: 38.0, h: [12.3, 12.7], ring: [[-693.6, 293.8], [-685.4, 291.4], [-674.7, 327.9], [-682.8, 330.3], [-683.4, 328.3], [-684.3, 328.6], [-693.4, 297.5], [-692.6, 297.2]] },
  1031040434: { a: [-493.6, 201.8], b: [-505.8, 205.2], L: 12.7, h: [13.4, 16.7], ring: [[-493.6, 201.8], [-492.2, 207.1], [-488.4, 220.4], [-500.6, 223.8], [-505.8, 205.2]] },
  1031040438: { a: [-497.3, 243.9], b: [-492.3, 262.5], L: 19.3, h: [13.2, 16.4], ring: [[-492.3, 262.5], [-497.3, 243.9], [-485.1, 240.7], [-481.5, 254], [-480.1, 259.3]] },
  1031040441: { a: [-437.9, 247.7], b: [-442.9, 229.1], L: 19.3, h: [12.8, 15.6], ring: [[-452.4, 246.1], [-456, 232.6], [-442.9, 229.1], [-437.9, 247.7], [-451, 251.2]] },
  1210075867: { a: [-1111.5, 169.2], b: [-1097.1, 168.3], L: 14.4, h: [11.8, 14.5], ring: [[-1111.5, 169.2], [-1112.8, 156.5], [-1097.9, 156.1], [-1097.1, 168.3]] },
  1210075868: { a: [-1079.9, 165.7], b: [-1080.7, 154.7], L: 11.0, h: [6.8, 7.1], ring: [[-1079.9, 165.7], [-1089.1, 166.4], [-1089.9, 155.3], [-1080.7, 154.7]] },
  1293419398: { a: [-1392.6, 279.1], b: [-1390, 290.9], L: 12.1, h: [3.1, 3.7], ring: [[-1385.7, 278.8], [-1385.4, 281.2], [-1380.4, 280.2], [-1378.7, 288.6], [-1390, 290.9], [-1392.6, 279.1]] },
  1293419412: { a: [-1561.3, 202.9], b: [-1568.1, 202.1], L: 6.8, h: [8.2, 9.1], ring: [[-1568.1, 202.1], [-1561.3, 202.9], [-1562.8, 215.9], [-1569.6, 215.1]] },
  1293419415: { a: [-1390.4, -172.1], b: [-1381.2, -174.6], L: 9.5, h: [6.2, 6.7], ring: [[-1393.5, -183.4], [-1384.6, -185.8], [-1381.2, -174.6], [-1390.4, -172.1]] },
  1293419418: { a: [-1588.2, 78.9], b: [-1588.9, 90.8], L: 11.9, h: [3, 3.9], ring: [[-1575.7, 79.4], [-1575.6, 91.6], [-1588.9, 90.8], [-1588.2, 78.9]] },
  1030999080: { a: [-690.6, -361.6], b: [-704.2, -357.7], L: 14.1, h: [12.4, 13.7], ring: [[-690.6, -361.6], [-686.5, -344.4], [-700.2, -341.4], [-704.2, -357.7]] },
};
const S: Record<number, FrontSpec> = {
  // audit round 31 (pano (-823.9, -282) looking 75): full-width balconies on grey railings, the glazed entrance bay with
  // a glass-block strip above near the north end, a wide window beside it
  1030999075: { wall: '#eceae4', dado: [0.3, '#cfcdc6'], row: 'w w - w w - w w - w d c w w', up: 'w w - w w - w w - w w - w w', bal: '#9a9ea2', balFull: true, parapet: 0.6 },
  1030999076: { wall: '#eeeeea', dado: [0.3, '#cfcdc6'], row: 'w w d:#d9dbdc w w', up: 'B B c B B', bal: '#f4f4f1', balSolid: '#5f9a80', parapet: 0.6 },
  1030999077: { wall: '#eeeeea', dado: [0.3, '#cfcdc6'], row: 'w d:#d9dbdc w w w', up: 'B - B - B', bal: '#f4f4f1', balSolid: '#5f9a80', parapet: 0.6 },
  1030999081: { wall: '#e2d4b8', tiles: ['#e2d4b8', '#d8c9ac'], tilesH: 3.0, dado: [0.3, '#cfcdc6'], row: 's:#d9dbdc s:#d9dbdc - - c:#d9dbdc', up: 'w w w w w', parapet: 0.6 },
  1030999082: { wall: '#ecdcc4', dado: [0.3, '#cfcdc6'], row: 'w w w d:#d9dbdc w w', up: 'B w w B B', bal: '#c9ccce', balSolid: '#d6e4dc', parapet: 0.6 },
  1031036659: { wall: '#f6f6f3', dado: [0.4, '#5a5c62'], band: '#2f5fb0', row: '- w - - b:#e6e4dc -', parapet: 0.3, floors: 0 },
  1031040225: { wall: '#f6f6f3', dado: [0.6, '#e0a0a0'], row: 'g:#e6e6e2 l:#f4f4f1', up: 'l:#f4f4f1 l:#f4f4f1', parapet: 0.6 },
  1031040226: { wall: '#f6f6f3', dado: [0.6, '#c8602a'], row: 'l:#f4f4f1 - w - l:#f4f4f1 w - w l:#f4f4f1', up: 'l:#f4f4f1 B w - l:#f4f4f1 w B w l:#f4f4f1', bal: '#e6c8a8', balSolid: '#e6c8a8', parapet: 0.6 },
  1031040434: { wall: '#f6f6f3', dado: [0.6, '#d9cdb4'], row: '- w w w', up: '- B B B', bal: '#2f6a46', parapet: 0.6 },
  1031040438: { wall: '#f6f6f3', dado: [0.6, '#d9cdb4'], row: 'w d:#e6e6e2 w w w', up: 'w B w B w', bal: '#2f6a46', parapet: 0.6 },
  1031040441: { wall: '#ece6d8', dado: [0.3, '#d9d7d0'], row: 's:#d9dbdc s:#d9dbdc d:#e6e6e2 s:#d9dbdc s:#d9dbdc', up: 'B w B w B', bal: '#2f6a46', parapet: 0.6 },
  // audit round 36 (pano (-1097.4, 171) looking 355): roller windows in every bay up to the east end, dark-green iron
  // balconies on white slabs above, plain beige square tiles on the ground floor
  1210075867: { wall: '#f6f6f3', tiles: ['#e2d8c4', '#e0d6c2'], tilesH: 3.0, dado: [0.3, '#cfc4b0'], row: 'w w w w', up: 'B B B B', bal: '#2a4a3a', parapet: 0.6 },
  1210075868: { wall: '#f2f0ea', dado: [0.6, '#5a5c62'], band: '#2f5fb0', row: 'w w g:#2f6a46', up: 'w w -', parapet: 0.4 },
  1293419398: { wall: '#f6f6f3', dado: [0.8, '#5a6068'], band: '#c86450', row: '- w p:#e6e6e2 w', parapet: 0.4, floors: 0 },
  1293419412: { wall: '#e8dcc4', dado: [0.3, '#d9d7d0'], row: '- G:#2a3a7a -', up: '- w -', parapet: 0.4 },
  1293419415: { wall: '#f4f2ec', dado: [0.3, '#d9d7d0'], row: 'G:#2a2a2a w', up: 'B w:#4a3020', bal: '#f4f4f1', balSolid: '#ecd590', eave: true },
  1293419418: { wall: '#f6f6f3', dado: [0.6, '#e6dcc8'], row: 'w:#5a5c62 - - g:#e6e6e2', parapet: 0.4, floors: 0 },
  1030999080: { wall: '#e4e4e0', row: '- - - -', up: '- - - -', parapet: 0.6 },
};

function build(cb: CB) {
  for (const id of Object.keys(S).map(Number)) specFront(cb, D[id], S[id], house, mats);
  // 1031040225's long west front on Rua 28 de Junho (audit round 15, pano (-673, 309.4) looking 76): white, a salmon
  // base band, roller windows, and at the step a recessed loggia closed by pale-green vertical slats on every floor
  const side = (cb2: CB, h: any) => house(cb2, { ...h, mass: false, roof: false });
  const r = D[1031040225].ring, sw = { wall: '#f6f6f3', dado: [0.7, '#eea080'] as [number, string], up: 'w w -', row: 'w w -', floors: 3 };
  const n = specFront(cb, { a: [-668.8, 301.3], b: [-665.9, 310.3], L: 9.46, h: [12.2], ring: r }, sw, side, mats);
  specFront(cb, { a: [-667.2, 311.2], b: [-664.6, 320.5], L: 9.66, h: [12.2], ring: r }, { ...sw, row: 'w w w', up: 'w w w' }, side, mats);
  const slat = paintMat('#cfe8da', 0.8, 0), dark = paintMat('#6a6e70', 0.9, 0);
  for (const y of [0, 2.9, 5.8, 8.7]) {
    cb.box(dark, n.F, 6.7, 9.3, 0.02, 0.05, n.g + y + 0.7, n.g + y + 2.8);
    for (let q = 6.75; q < 9.3; q += 0.17) cb.box(slat, n.F, q, q + 0.12, 0.05, 0.08, n.g + y + (y ? 0.1 : 0.7), n.g + y + 1.2);
    if (y) for (let q = 6.75; q < 9.3; q += 0.17) cb.box(slat, n.F, q, q + 0.12, 0.05, 0.08, n.g + y - 0.8, n.g + y - 0.05);
  }
}

const mod: RefModule = { name: 'facing-fb13', ids: [1030999075, 1030999076, 1030999077, 1030999081, 1030999082, 1031036659, 1031040225, 1031040226, 1031040434, 1031040438, 1031040441, 1210075867, 1210075868, 1293419398, 1293419412, 1293419415, 1293419418, 1030999080], build };
export default mod;
