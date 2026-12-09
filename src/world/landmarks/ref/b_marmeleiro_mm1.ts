// Rua do Marmeleiro (x -1276 .. -1372, z 397 .. 469), from Diogo's Street View shots (data/refs/sv, 2026-05;
// reference only).
//  - 304655542: the supermarket's long side wall: grey sheet cladding over a white upper band, a lamp.
//  - 374561880: a white villa: a big arched porch under a tile pent roof, a wide glazed door, a balustrade wall on a
//    rubble-stone base in front.        - 1293419413: its low white wing with a tile roof.
//  - 1293419470: the carport beside it: a timber pergola roof on white posts, a white iron gate.
//  - 374561881: white, a white door (nº 11), a roller window, a blue tile plaque, the balcony slab above.
//  - 374561882: beige with taupe panels round the openings, a grey-framed glazed door, a roller window, a white door,
//    a breeze-block parapet.
//  - 374561883: white, yellow plinth and window surrounds, green shutters, an arched porch under a tile strip, a white
//    balustrade balcony along the upper floor.
//  - 375050643: cream, two storeys, a porch under a tile pent roof cut by a big round opening, brown shutters, a
//    stone-slip dado.      - 1293419427: Casa Cevada (or similar): white, dark louvred window, a stone dado.
import type { CB, P } from './kit';
import type { RefModule } from './index';
import { house, mats, type Opening } from './facade';
import { paintMat } from './kit';
import { pentRoof } from './en125Kit';

type F = { a: P; b: P; L: number; h: number[]; ring: P[] };
const D: Record<number, F> = {
  304655542: { a: [-1326.4, 410.8], b: [-1276.5, 396.9], L: 51.8, h: [5.2, 6.1], ring: [[-1363.4, 388.9], [-1343.2, 387.7], [-1333.7, 385.1], [-1283.9, 371.4], [-1278.9, 388.7], [-1271.7, 387], [-1268.7, 394.7], [-1276.5, 396.9], [-1326.4, 410.8], [-1341.4, 415], [-1341, 430.2], [-1361, 430.9]] },
  374561880: { a: [-1331.3, 466.7], b: [-1344.3, 467.8], L: 13.0, h: [3.3, 7.9], ring: [[-1331.3, 466.7], [-1330, 478.8], [-1343.3, 479.9], [-1344.3, 467.8]] },
  374561881: { a: [-1348.1, 467], b: [-1357, 467.7], L: 8.9, h: [6.8, 8.7], ring: [[-1343.3, 479.9], [-1342.9, 483], [-1345.4, 483.2], [-1345.6, 480.5], [-1355.7, 481.3], [-1357, 467.7], [-1348.1, 467], [-1347.7, 470.4], [-1344.7, 470.1], [-1345.1, 466.7], [-1344.4, 466.6]] },
  374561882: { a: [-1357, 467.7], b: [-1362.7, 468.3], L: 5.7, h: [3.2, 5.5], ring: [[-1355.7, 481.3], [-1358.5, 481.6], [-1358.8, 477.7], [-1365.7, 478.3], [-1365.7, 477.6], [-1366.3, 472.2], [-1365.3, 472.1], [-1365.6, 468.6], [-1364.8, 468.5], [-1364.6, 470.4], [-1362.5, 470.2], [-1362.7, 468.3], [-1357, 467.7]] },
  374561883: { a: [-1365.6, 468.6], b: [-1371.6, 469.1], L: 6.0, h: [6.2, 8.7], ring: [[-1365.3, 472.1], [-1366.3, 472.2], [-1365.7, 477.6], [-1368.9, 477.8], [-1368.7, 479.9], [-1373.7, 480.2], [-1373.8, 479.3], [-1374.7, 470.3], [-1374.7, 469.4], [-1373.7, 469.3], [-1373.5, 471.7], [-1371.3, 471.5], [-1371.6, 469.1], [-1365.6, 468.6]] },
  375050643: { a: [-1330.7, 423.2], b: [-1329.6, 432.1], L: 9.0, h: [2.9, 6.2], ring: [[-1329, 422.9], [-1329.1, 421.7], [-1320.9, 420.3], [-1319.7, 427.8], [-1317.6, 427.6], [-1316.9, 431.5], [-1319.1, 431.9], [-1316.6, 434.5], [-1321.6, 441.6], [-1330, 436.4], [-1327.8, 433.3], [-1328, 431.8], [-1329.6, 432.1], [-1330.7, 423.2]] },
  1293419427: { a: [-1294.8, 414.4], b: [-1303, 415.8], L: 8.3, h: [3.4, 6.4], ring: [[-1302.9, 417], [-1303, 415.8], [-1294.8, 414.4], [-1293.6, 422], [-1291.5, 421.7], [-1290.9, 425.6], [-1293, 426], [-1290.5, 428.6], [-1295.5, 435.8], [-1303.9, 430.5], [-1301.7, 427.5], [-1301.9, 426], [-1303.5, 426.2], [-1304.7, 417.3]] },
  1293419470: { a: [-1327.8, 459.3], b: [-1326.8, 468.5], L: 9.3, h: [2.5, 2.7], ring: [[-1326.8, 468.5], [-1327.8, 459.3], [-1323.3, 458.8], [-1322.3, 468]] },
};

function build(cb: CB) {
  const wf = { c: '#f4f4f1', w: 0.08 };
  const rw = (s: number, y0 = 1.0, w = 1.1, frame: Opening['frame'] = wf): Opening => ({ kind: 'win', s, w, y0, h: 1.2, col: '#efefeb', frame, shutter: 0.8 });
  const lv = (s: number, col: string, y0 = 1.0, w = 1.0, frame: Opening['frame'] = wf): Opening => ({ kind: 'win', s, w, y0, h: 1.2, col, fill: 'louvres', frame });
  const H = (id: number, o: Partial<Parameters<typeof house>[1]> & { openings: Opening[] }) => { const d = D[id]; return house(cb, { a: d.a, b: d.b, ring: d.ring, eave: d.h[0], wall: mats.plaster('#f6f6f3'), ...o }); };
  const L = (id: number) => D[id].L;
  { H(304655542, { wall: mats.plaster('#f4f4f2'), base: { y: 3.6, m: mats.tiles('#a9adb1', 1.2) }, openings: [] }); }
  { const l = L(374561880), h = H(374561880, { openings: [{ kind: 'door2', s: l * 0.55, w: 6.0, y0: 0.05, h: 2.8, col: '#f2f1ec', fill: 'plain', frame: 'none', arch: 0.9, depth: 1.8 }, rw(l * 0.15, 3.9)] });
    pentRoof(cb, h.F, l * 0.3, l * 0.85, h.g + 3.0, 0.6, 0.4);
    cb.box(paintMat('#2c3136', 0.3, 0.2), h.F, l * 0.45, l * 0.65, -1.78, -1.76, h.g + 0.1, h.g + 2.3); }
  { const l = L(1293419470), h = H(1293419470, { eave: 2.5, wall: mats.plaster('#f6f6f3'), openings: [{ kind: 'door2', s: l * 0.5, w: l - 0.6, y0: 0.0, h: 2.3, col: '#f2f1ec', fill: 'plain', frame: 'none', depth: 4.0 }] });
    for (let s = 0.2; s < l; s += 0.5) cb.box(paintMat('#8a6a48', 0.9, 0), h.F, s, s + 0.12, -4, 0, h.g + 2.4, h.g + 2.55); }
  { const l = L(374561881); H(374561881, { openings: [{ kind: 'door', s: l * 0.25, w: 0.9, y0: 0.05, h: 2.3, col: '#f4f4f1', fill: 'glass', cols: 1, rows: 1, frame: wf }, rw(l * 0.65, 1.0, 1.3)], balconies: [{ s0: 0, s1: l, y: 3.0, d: 1.0, rail: '#f2f2ee', edge: '#f2f2ee', solid: 1.0, front: '#f2f2ee' }] }); }
  { const l = L(374561882), h = H(374561882, { parapet: D[374561882].h[0] + 0.5, wall: mats.plaster('#e6d3b4'), base: { y: 0.6, m: mats.plaster('#b9a48a') },
      bands: [l * 0.15, l * 0.5, l * 0.85].map((f) => ({ y0: 0.6, y1: 3.0, c: '#b9a48a', s0: f - 0.9, s1: f + 0.9, p: 0.01 })),
      openings: [{ kind: 'door', s: l * 0.15, w: 0.8, y0: 0.05, h: 2.3, col: '#8a8f94', fill: 'glass', cols: 1, rows: 1, frame: { c: '#9a9ea2', w: 0.12, stone: true } }, rw(l * 0.5, 1.0, 1.0), { kind: 'door', s: l * 0.85, w: 0.85, y0: 0.05, h: 2.2, col: '#f4f4f1', fill: 'panels', frame: wf }] });
    cb.box(mats.tiles('#e6d3b4', 0.2), h.F, 0, l, -0.22, -0.18, h.g + D[374561882].h[0], h.g + D[374561882].h[0] + 0.5); }
  { const l = L(374561883), yf = { c: '#e8b81a', w: 0.16, p: 0.02 }, gr = '#2f5a3a';
    const h = H(374561883, { plinth: { y: 0.7, c: '#e8b81a' }, openings: [{ kind: 'door', s: l * 0.2, w: 0.8, y0: 0.05, h: 2.2, col: '#f4f4f1', fill: 'glass', cols: 1, rows: 3, frame: yf }, lv(l * 0.5, gr, 1.0, 1.0, yf), { kind: 'door', s: l * 0.8, w: 0.8, y0: 0.05, h: 2.2, col: '#f4f4f1', fill: 'glass', cols: 1, rows: 3, frame: yf },
      lv(l * 0.3, gr, 3.9, 1.0, yf), lv(l * 0.75, gr, 3.9, 1.0, yf)] });
    pentRoof(cb, h.F, 0, l, h.g + 2.7, 0.9, 0.35);
    cb.box(paintMat('#f6f5f0', 0.7, 0), h.F, 0, l, 0, 1.0, h.g + 3.0, h.g + 3.15); for (let s = 0.1; s < l; s += 0.22) cb.cyl(paintMat('#f6f5f0', 0.7, 0), h.F, s, 0.93, 0.05, 0.05, h.g + 3.15, h.g + 3.95, 6); cb.box(paintMat('#f6f5f0', 0.7, 0), h.F, 0, l, 0.86, 1.0, h.g + 3.95, h.g + 4.05); }
  { const l = L(375050643), br = '#5a3a28', h = H(375050643, { wall: mats.plaster('#f1e6c8'), base: { y: 0.9, m: mats.tiles('#cdbda4', 0.15) },
      openings: [{ kind: 'door', s: l * 0.55, w: 1.0, y0: 0.05, h: 2.3, col: br, fill: 'panels', frame: wf }, lv(l * 0.2, br, 3.9, 1.0), { kind: 'win', s: l * 0.8, w: 0.3, y0: 3.4, h: 2.4, col: '#2c3136', fill: 'glass', frame: wf }] });
    pentRoof(cb, h.F, 0, l, h.g + 2.9, 1.6, 0.4); }
  { const l = L(1293419427); H(1293419427, { base: { y: 0.6, m: mats.tiles('#c9ab7e', 0.3) }, openings: [lv(l * 0.65, '#2a2a2a', 1.0, 1.2)] }); }
}

const mod: RefModule = {
  name: 'marmeleiro-mm1',
  ids: [304655542, 374561880, 374561881, 374561882, 374561883, 375050643, 1293419427, 1293419470],
  build,
};
export default mod;
