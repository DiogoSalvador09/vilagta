// Rua do Limoeiro (x -1389 .. -1445, z 370 .. 456): the Algarve-style villas, from Diogo's Street View shots
// (data/refs/sv, 2026-05; reference only). Each: two storeys, white or pale yellow, a strip of tile roof over the
// ground floor, windows in beige stone frames with white louvres, a white garage door, an entrance door with a lamp,
// behind a garden wall ~3 m out (white balusters on a plinth, black scrolled iron gates, rubble-stone piers, green
// screens) as each photo shows. The round bay windows of the corner villas (374561847, 374561867, 374561871) are drawn
// as a curved glazed bay.
import type { CB, P } from './kit';
import type { RefModule } from './index';
import { house, mats, type Opening } from './facade';
import { paintMat } from './kit';
import { pentRoof, tileEave, tilesAt } from './en125Kit';

type F = { a: P; b: P; L: number; h: number[]; ring: P[] };
const D: Record<number, F> = {
  374561847: { a: [-1388.9, 380.5], b: [-1389, 369.8], L: 10.7, h: [6.3, 7.4], ring: [[-1389, 369.8], [-1388.9, 380.5], [-1395.1, 380.5], [-1395.3, 369.8]] },
  374561848: { a: [-1403, 382.6], b: [-1396.9, 382.6], L: 6.1, h: [6.3, 7.5], ring: [[-1403.2, 371.2], [-1397.2, 371], [-1396.9, 382.6], [-1403, 382.6]] },
  374561849: { a: [-1413.8, 386.7], b: [-1407.4, 386.4], L: 6.4, h: [6.7, 7.9], ring: [[-1414.1, 375.1], [-1407.7, 375.1], [-1407.4, 386.4], [-1413.8, 386.7]] },
  374561850: { a: [-1422, 388.7], b: [-1415.5, 388.6], L: 6.5, h: [6.6, 7.8], ring: [[-1422, 388.7], [-1422.2, 376.5], [-1415.7, 376.5], [-1415.5, 388.6]] },
  374561851: { a: [-1436.2, 391.7], b: [-1429.9, 391.5], L: 6.3, h: [6.5, 7.6], ring: [[-1430.2, 381.3], [-1429.9, 391.5], [-1436.2, 391.7], [-1436.7, 381.5]] },
  374561852: { a: [-1444.9, 393.6], b: [-1438, 393.5], L: 6.9, h: [6.4, 8], ring: [[-1438.5, 381.9], [-1438, 393.5], [-1444.9, 393.6], [-1445.2, 382.1]] },
  374561865: { a: [-1418.1, 452.4], b: [-1423.5, 452.8], L: 5.4, h: [6.8, 8.2], ring: [[-1418.1, 452.4], [-1417.5, 463.6], [-1422.8, 463.9], [-1423.5, 452.8]] },
  374561866: { a: [-1410, 450.5], b: [-1417.5, 450.9], L: 7.5, h: [6.9, 8.3], ring: [[-1410, 450.5], [-1409.4, 462.2], [-1417, 462.5], [-1417.5, 450.9]] },
  374561867: { a: [-1389.8, 456.2], b: [-1390.2, 445.1], L: 11.1, h: [6.4, 7.8], ring: [[-1390.2, 445.1], [-1389.8, 456.2], [-1400.7, 456.6], [-1401, 445.6]] },
  374561868: { a: [-1419.8, 410.2], b: [-1431.1, 411], L: 11.3, h: [4.3, 7.9], ring: [[-1419.8, 410.2], [-1419.3, 420.3], [-1430.8, 421], [-1431.1, 411]] },
  374561869: { a: [-1409.1, 405.8], b: [-1415.4, 406.1], L: 6.3, h: [6.5, 7.9], ring: [[-1409.1, 405.8], [-1408.6, 416], [-1415, 416.4], [-1415.4, 406.1]] },
  374561870: { a: [-1398.4, 402.2], b: [-1405.4, 402.5], L: 7.0, h: [6.9, 8.6], ring: [[-1398.4, 402.2], [-1397.9, 412.7], [-1405.1, 413.1], [-1405.4, 402.5]] },
  374561871: { a: [-1389, 410.7], b: [-1389.6, 400.1], L: 10.6, h: [6.7, 8.1], ring: [[-1389.6, 400.1], [-1389, 410.7], [-1396.1, 411], [-1396.6, 400.4]] },
  374561872: { a: [-1427.8, 436.9], b: [-1420.7, 436.5], L: 7.1, h: [6.9, 8.1], ring: [[-1421.5, 426.4], [-1420.7, 436.5], [-1427.8, 436.9], [-1428.6, 426.9]] },
  374561873: { a: [-1414.3, 433.5], b: [-1408.1, 433.2], L: 6.2, h: [6.6, 7.5], ring: [[-1408.4, 422.5], [-1408.1, 433.2], [-1414.3, 433.5], [-1414.9, 422.8]] },
  374561874: { a: [-1401.5, 430.8], b: [-1390.6, 430.4], L: 10.9, h: [6.6, 7.8], ring: [[-1391, 420.6], [-1390.6, 430.4], [-1401.5, 430.8], [-1401.8, 421]] },
};
/** colour, garage at left (null = none), wall kind, bay window */
const S: Record<number, [string, boolean | null, 'bal' | 'iron' | 'stone' | 'screen' | 'solid' | 'clad', boolean?]> = {
  374561847: ['#f8f8f6', null, 'solid', true], 374561848: ['#f8f8f6', false, 'iron'], 374561849: ['#f8f8f6', true, 'bal'], 374561850: ['#f8f8f6', false, 'bal'],
  374561851: ['#f2dc96', true, 'iron'], 374561852: ['#f2dc96', false, 'bal'], 374561865: ['#f8f8f6', false, 'stone'], 374561866: ['#f8f8f6', false, 'bal'],
  374561867: ['#efcf6e', null, 'screen', true], 374561868: ['#f2dc96', null, 'bal'], 374561869: ['#f8f8f6', null, 'clad']   /* round 46: beige stone-clad wall, white grille panels, black iron gate */, 374561870: ['#f8f8f6', null, 'iron', true],
  374561871: ['#f8f8f6', null, 'stone', true], 374561872: ['#f8f8f6', true, 'screen'], 374561873: ['#f8f8f6', true, 'solid'], 374561874: ['#f8f8f6', true, 'screen'],
};

function build(cb: CB) {
  const st = { c: '#e2d3b4', w: 0.16, p: 0.03, stone: true };
  const lv = (s: number, y0: number, w = 0.9): Opening => ({ kind: 'win', s, w, y0, h: 1.2, col: '#f6f6f3', fill: 'louvres', frame: st });
  const white = paintMat('#f6f6f3', 0.85, 0), iron = paintMat('#1e1f21', 0.5, 0.4), green = paintMat('#2f5a3a', 0.9, 0);
  for (const [k, [col, gl, wall, bay]] of Object.entries(S)) {
    const d = D[+k], l = d.L, e = d.h[0];
    const op: Opening[] = [];
    if (gl !== null) op.push({ kind: 'door2', s: gl ? 1.6 : l - 1.6, w: 2.6, y0: 0.05, h: 2.3, col: '#f4f4f1', fill: 'panels', frame: st });
    const free = gl === null ? [0.2, 0.5, 0.8] : gl ? [0.55, 0.85] : [0.15, 0.45];
    op.push({ kind: 'door', s: l * free[0], w: 0.95, y0: 0.05, h: 2.3, col: '#5a3a28', fill: 'glass', cols: 1, rows: 3, frame: st }, ...free.slice(1).map((f) => lv(l * f, 1.0)));
    if (!bay) op.push(...[0.25, 0.75].map((f) => lv(l * f, 3.9)));
    const h = house(cb, { a: d.a, b: d.b, ring: d.ring, eave: e, wall: mats.plaster(col), plinth: { y: 0.3, c: '#e2d3b4', stone: true }, openings: op });
    pentRoof(cb, h.F, -0.2, l + 0.2, h.g + 2.9, 0.9, 0.45);
    tileEave(cb, h.F, l, h.g + e, '#c86a48');
    if (bay) { const s = l * 0.4; cb.cyl(mats.plaster(col), h.F, s, 0.2, 1.3, 1.3, h.g + 2.9, h.g + 3.5, 16); cb.cyl(mats.plaster(col), h.F, s, 0.2, 1.3, 1.3, h.g + 5.0, h.g + e, 16); cb.cyl(paintMat('#5f6e78', 0.15, 0.35), h.F, s, 0.2, 1.31, 1.31, h.g + 3.5, h.g + 5.0, 16); cb.cyl(white, h.F, s, 0.2, 1.45, 1.45, h.g + 3.3, h.g + 3.5, 16); for (let a = 0; a < 7; a++) { const t = (a / 6 - 0.5) * Math.PI * 0.85, q = s + 1.32 * Math.sin(t), z = 0.2 + 1.32 * Math.cos(t); cb.box(white, h.F, q - 0.03, q + 0.03, z - 0.03, z + 0.03, h.g + 3.5, h.g + 5.0); } }
    // the garden wall ~3 m out, a gate where the path is
    const o = 3.0, gate: [number, number] = gl === null ? [l * 0.15, l * 0.15 + 1.0] : gl ? [0.3, 2.9] : [l - 2.9, l - 0.3];
    for (const [a, b] of [[0, gate[0]], [gate[1], l]]) {
      if (b - a < 0.2) continue;
      if (wall === 'stone') { cb.box(mats.weathered('#d6c29c'), h.F, a, b, o, o + 0.3, h.g - 0.2, h.g + 1.3); }
      else if (wall === 'clad') { cb.box(tilesAt('#dccab0', 0.45), h.F, a, b, o, o + 0.3, h.g - 0.2, h.g + 1.3);
        cb.box(white, h.F, a, b, o + 0.1, o + 0.2, h.g + 1.75, h.g + 1.8); for (let q = a + 0.1; q < b; q += 0.16) cb.box(white, h.F, q, q + 0.03, o + 0.13, o + 0.17, h.g + 1.3, h.g + 1.75); }
      else { cb.box(wall === 'screen' ? mats.plaster(col) : white, h.F, a, b, o, o + 0.25, h.g - 0.2, h.g + (wall === 'solid' ? 1.8 : 0.6));
        if (wall === 'bal') { cb.box(white, h.F, a, b, o, o + 0.25, h.g + 1.05, h.g + 1.15); for (let s = a + 0.1; s < b - 0.05; s += 0.22) cb.cyl(white, h.F, s, o + 0.12, 0.05, 0.05, h.g + 0.6, h.g + 1.05, 6); }
        if (wall === 'iron') { cb.box(iron, h.F, a, b, o + 0.1, o + 0.14, h.g + 1.55, h.g + 1.6); for (let s = a + 0.06; s < b; s += 0.13) cb.box(iron, h.F, s, s + 0.02, o + 0.11, o + 0.13, h.g + 0.6, h.g + 1.6); }
        if (wall === 'screen') cb.box(green, h.F, a, b, o + 0.1, o + 0.14, h.g + 0.6, h.g + 1.7); }
      cb.solid(h.F, a, b, o, o + 0.3, h.g, h.g + 1.6);
    }
    cb.box(iron, h.F, gate[0], gate[1], o + 0.1, o + 0.15, h.g + 0.05, h.g + 0.15);
    for (let s = gate[0] + 0.05; s < gate[1]; s += 0.12) cb.box(iron, h.F, s, s + 0.02, o + 0.11, o + 0.14, h.g + 0.05, h.g + 1.6);
    cb.solid(h.F, gate[0], gate[1], o, o + 0.25, h.g, h.g + 1.6);
  }
  backs(cb);
}

// the north (garden) sides of 850 and 851 seen from Av. Fernando Salgueiro Maia over their walls (audit round 59, pano
// (-1430.7, 364.4) looking 164, data/sv-look r59_11; s from the east): 850 white, a two-arch loggia on the ground floor,
// two louvred windows above; 851 yellow, an arched porch with a window in it, a cream band between the floors, a small
// window, a roller window and a louvred window above
function backs(cb: CB) {
  const st = { c: '#e2d3b4', w: 0.12, p: 0.03, stone: true };
  const lv = (s: number, w = 0.9): Opening => ({ kind: 'win', s, w, y0: 3.9, h: 1.2, col: '#f6f6f3', fill: 'louvres', frame: st });
  const arch = (s: number, w: number, c: string): Opening => ({ kind: 'door2', s, w, y0: 0.05, h: 2.0, col: c, fill: 'plain', frame: 'none', arch: w / 2 - 0.1, depth: 1.6 });
  house(cb, { a: [-1415.7, 376.5], b: [-1422.2, 376.5], ring: D[374561850].ring, mass: false, roof: false, eave: D[374561850].h[0], wall: mats.plaster('#f8f8f6'),
    openings: [arch(1.6, 1.9, '#ece6d6'), arch(3.8, 1.9, '#ece6d6'), lv(1.7), lv(4.3)] });
  house(cb, { a: [-1430.2, 381.3], b: [-1436.7, 381.5], ring: D[374561851].ring, mass: false, roof: false, eave: D[374561851].h[0], wall: mats.plaster('#f2dc96'),
    bands: [{ y0: 3.0, y1: 3.35, c: '#f4ecd6', p: 0.06 }],
    openings: [arch(4.4, 2.6, '#e8d890'), { kind: 'win', s: 4.4, w: 1.2, y0: 0.6, h: 1.2, col: '#f4f4f1', frame: st, shutter: 0.6 }, lv(1.0, 0.6), { kind: 'win', s: 3.0, w: 1.0, y0: 3.9, h: 1.2, col: '#f4f4f1', frame: st, shutter: 0.9 }, lv(5.0)] });
}

const mod: RefModule = { name: 'limoeiro-lm1', ids: [374561847, 374561848, 374561849, 374561850, 374561851, 374561852, 374561865, 374561866, 374561867, 374561868, 374561869, 374561870, 374561871, 374561872, 374561873, 374561874], build };
export default mod;
