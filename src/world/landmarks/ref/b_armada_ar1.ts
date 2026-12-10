// Rua da Armada (x -124 .. 207, z 400 .. 482), from Diogo's Street View shots (data/refs/sv, 2026-05; reference only).
//  - 263079340: a long peach apartment block over a white marble base with vents, roller windows in white frames with
//    white bar guards, a long balcony of white bars along the first floor.
//  - 377158141: white over a dark marble plinth, dark brown aluminium windows and door, a grilled window.
//  - 377168827: white trimmed in pale blue, two storeys: roller windows, white-railed balconies, a door under a fanlight.
//  - 377168830: nº 33, a blue cottage on a grey plinth: a blue panelled door under a fanlight between two roller windows
//    in white arched surrounds, a crested parapet.
//  - 377324465: white over a beige stone dado, brown double windows in beige stone surrounds.
//  - 718344583 / 718344584 / 718344585: cream apartment blocks over marble bases, roller windows, white-railed
//    balconies, glazed entrances.
import type { CB, P } from './kit';
import { paintMat } from './kit';
import type { RefModule } from './index';
import { tilesAt } from './en125Kit';
import { house, mats, type Opening } from './facade';

type F = { a: P; b: P; L: number; h: number[]; ring: P[] };
const D: Record<number, F> = {
  263079340: { a: [207.1, 400.4], b: [159.9, 413.4], L: 49.0, h: [14.7, 17.9], ring: [[159.9, 413.4], [207.1, 400.4], [207.4, 401.4], [203.6, 402.5], [204.3, 405.1], [208.2, 404.1], [208.5, 405.1], [204.5, 406.1], [205, 408.1], [209, 407.1], [211.2, 414.9], [175.5, 424.8], [174.4, 420.7], [166.7, 422.9], [167.9, 426.9], [164, 428]] },
  377158141: { a: [-123.8, 481], b: [-104.4, 475.5], L: 20.2, h: [11.9, 12.5], ring: [[-107.8, 463.2], [-104.4, 475.5], [-123.8, 481], [-126.5, 471.6], [-116.4, 468.9], [-117.3, 465.8]] },
  377168827: { a: [-95.9, 472.5], b: [-82.4, 469], L: 13.9, h: [11.1, 12.3], ring: [[-95.9, 472.5], [-97.3, 467.4], [-87, 464.6], [-83.7, 463.7], [-82.4, 469]] },
  377168830: { a: [-99.4, 459.7], b: [-97.3, 467.4], L: 8.0, h: [3.7, 4], ring: [[-97.3, 467.4], [-99.4, 459.7], [-89.1, 456.9], [-88.1, 460.6], [-87, 464.6]] },
  377324465: { a: [-71.1, 475.7], b: [-74, 476.5], L: 3.0, h: [5.9, 5.9], ring: [[-70.4, 478.3], [-73.3, 479.1], [-74, 476.5], [-71.1, 475.7]] },
  718344583: { a: [52.7, 446.8], b: [38, 451.1], L: 15.3, h: [14.9, 17.5], ring: [[52.7, 446.8], [56, 458.2], [41.2, 462.5], [38, 451.1]] },
  718344584: { a: [22.8, 455.6], b: [6.1, 460.5], L: 17.4, h: [15.4, 17.4], ring: [[22.8, 455.6], [26, 466.9], [9.5, 471.6], [6.1, 460.5]] },
  718344585: { a: [38, 451.1], b: [22.8, 455.6], L: 15.9, h: [15.2, 17.4], ring: [[38, 451.1], [41.2, 462.5], [26, 466.9], [22.8, 455.6]] },
};

function build(cb: CB) {
  const wf = { c: '#f4f4f1', w: 0.1 };
  const rw = (s: number, y0 = 1.0, w = 1.1, frame: Opening['frame'] = wf): Opening => ({ kind: 'win', s, w, y0, h: 1.2, col: '#efefeb', frame, shutter: 0.8 });
  const H = (id: number, o: Partial<Parameters<typeof house>[1]> & { openings: Opening[] }) => { const d = D[id]; return house(cb, { a: d.a, b: d.b, ring: d.ring, eave: d.h[0], wall: mats.plaster('#f6f6f3'), ...o }); };
  const floors = (id: number, from = 1.0) => { const n = Math.max(1, Math.floor((D[id].h[0] - 0.4) / 2.9)); return Array.from({ length: n }, (_, k) => from + k * 2.9); };
  const cols = (l: number, step: number) => { const n = Math.max(1, Math.round(l / step)); return Array.from({ length: n }, (_, k) => (k + 0.5) / n * l); };
  { const id = 263079340, l = D[id].L, xs = cols(l, 3.2);
    // ground floor (audit round 25, pano (164.7, 401.3) looking 164): glazed casements with a low grille in thick stone
    // surrounds, louvred vents in the marble base; roller windows above
    const fl = floors(id, 1.6), stoneF = { c: '#ece8de', w: 0.14, p: 0.04 };
    // round 64 (pano (194.7, 394.7) looking 164, data/sv-look r64_9): at the east end the marble runs up the whole ground
    // floor, not just the base
    const h63 = H(id, { wall: mats.plaster('#f6d2b4'), base: { y: 1.4, m: tilesAt('#f0efea', 1.0) }, bands: [{ y0: 1.4, y1: 3.2, s0: 0, s1: 22, c: '#f0efea', mat: tilesAt('#f0efea', 1.0), p: 0.015 }], openings: [...xs.map((s): Opening => ({ kind: 'win', s, w: 1.0, y0: fl[0], h: 1.2, col: '#f4f4f1', fill: 'glass', cols: 2, rows: 2, frame: stoneF })), ...fl.slice(1).flatMap((y) => xs.map((s) => rw(s, y, 1.2)))],
      balconies: floors(id, 1.6).slice(1).map((y) => ({ s0: 0.5, s1: l - 0.5, y: y - 0.6, d: 1.0, rail: '#f4f4f1', edge: '#f2f2ee' })) });
    for (const s of xs) cb.box(paintMat('#9a9c9a', 0.7, 0.2), h63.F, s - 0.55, s + 0.55, 0, 0.02, h63.g + 0.35, h63.g + 0.6); }
  { const id = 377158141, l = D[id].L, br = { c: '#4a3326', w: 0.06 };
    H(id, { plinth: { y: 0.8, c: '#3a3d40', stone: true }, openings: [{ kind: 'win', s: l * 0.12, w: 2.0, y0: 1.0, h: 1.1, col: '#4a3326', fill: 'glass', cols: 3, rows: 1, frame: br }, { kind: 'door', s: l * 0.32, w: 1.0, y0: 0.05, h: 2.4, col: '#4a3326', fill: 'glass', cols: 1, rows: 3, frame: br },
      { kind: 'win', s: l * 0.55, w: 3.0, y0: 0.9, h: 1.3, col: '#4a3326', fill: 'glass', cols: 3, rows: 1, frame: br }, rw(l * 0.85, 0.9, 1.6), ...floors(id).slice(1).flatMap((y) => [l * 0.12, l * 0.32, l * 0.55, l * 0.85].map((s): Opening => ({ kind: 'win', s, w: 1.6, y0: y, h: 1.2, col: '#4a3326', fill: 'glass', cols: 2, rows: 1, frame: br })))] }); }
  { const id = 377168827, l = D[id].L, bl = { c: '#8aa6d8', w: 0.14, p: 0.03 };
    H(id, { plinth: { y: 0.5, c: '#e8e6e0', stone: true }, openings: [rw(l * 0.2, 1.0, 1.1, bl), rw(l * 0.5, 1.0, 1.0, bl), { kind: 'door', s: l * 0.82, w: 0.85, y0: 0.05, h: 2.4, col: '#f4f4f1', fill: 'glass', cols: 1, rows: 3, frame: bl, arch: 0.3 },
      ...floors(id).slice(1).flatMap((y) => [rw(l * 0.2, y, 1.3, bl), rw(l * 0.75, y, 1.0, bl)])],
      balconies: floors(id).slice(1).map((y) => ({ s0: l * 0.08, s1: l * 0.35, y: y - 0.9, d: 0.7, rail: '#f2f2ee', edge: '#f2f2ee' })) }); }
  { const id = 377168830, l = D[id].L, ws = { c: '#ece6da', w: 0.25, p: 0.03 };
    const h = H(id, { parapet: 4.6, wall: mats.plaster('#6c9ee6'), base: { y: 0.9, m: mats.plaster('#a9acae') }, bands: [{ y0: 3.6, y1: 3.8, c: '#ece6da', p: 0.05 }],
      openings: [rw(l * 0.18, 1.0, 1.2, ws), { kind: 'door2', s: l * 0.5, w: 1.1, y0: 0.05, h: 2.6, col: '#2a5ad0', fill: 'panels', frame: ws, arch: 0.25 }, rw(l * 0.82, 1.0, 1.2, ws)] });
    cb.box(mats.plaster('#ece6da'), h.F, l * 0.3, l * 0.7, -0.22, -0.18, h.g + 4.6, h.g + 5.0); }
  { const id = 377324465, l = D[id].L, st = { c: '#e0c99a', w: 0.25, p: 0.04, stone: true };
    H(id, { base: { y: 1.0, m: tilesAt('#dcc59a', 0.4) }, openings: [{ kind: 'win', s: l * 0.5, w: 1.6, y0: 1.2, h: 1.3, col: '#5a3a28', fill: 'glass', cols: 2, rows: 2, frame: st }] }); }
  for (const id of [718344583, 718344584, 718344585]) { const l = D[id].L, xs = cols(l, 3.4), mid = Math.floor(xs.length / 2);
    H(id, { wall: mats.plaster('#efe0bc'), base: { y: 1.0, m: tilesAt('#e8e4dc', 0.6) }, openings: [...xs.map((s, k) => (k === mid ? { kind: 'door', s, w: 1.2, y0: 0.05, h: 2.5, col: '#efefeb', fill: 'glass', cols: 2, rows: 3, frame: wf } as Opening : rw(s, 1.2))),
      ...floors(id).slice(1).flatMap((y) => xs.map((s) => rw(s, y, 1.2)))],
      balconies: floors(id).slice(1).map((y) => ({ s0: xs[0] - 1.0, s1: xs[Math.min(1, xs.length - 1)] + 1.0, y: y - 0.95, d: 1.0, rail: '#f2f2ee', edge: '#efe0bc' })) }); }
}

const mod: RefModule = {
  name: 'armada-ar1',
  ids: [263079340, 377158141, 377168827, 377168830, 377324465, 718344583, 718344584, 718344585],
  build,
};
export default mod;
