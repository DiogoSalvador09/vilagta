// Rua João de Deus (x -50 .. -125, z 478 .. 620), from Diogo's Street View shots (data/refs/sv, 2026-05; reference
// only). Openings placed by order and proportion along each photographed front.
//  - 377158057 / 377158058: white blocks over a beige plinth, roller windows in raised panels, balconies faced in blue
//    azulejos.      - 377158060: a white block, peach panels round the windows, a stone-slip plinth, balconies.
//  - 377158068: cream with brown panels, white louvred windows, a glass-block window, a black-railed balcony.
//  - 377158071: white, two storeys, stone surrounds: two white doors under fanlights, roller windows, a red cornice band,
//    an iron balcony upstairs.      - 377158072: a white house trimmed in yellow, a yellow-edged crest.
//  - 377158094 / 377158096: old houses, ochre over flaking pink: a bricked-up door, windows in white surrounds with
//    round heads and brown frames.
//  - 377158097: white on a terracotta tile dado, a yellow crest: a green door and two green louvred windows in yellow
//    surrounds.      - 377158098: white trimmed in sea blue (plinth, surrounds): a white door, a window.
//  - 377158100: red, nº 28: a white door under a fanlight between two roller windows in white surrounds, a dado of
//    stone slips.      - 377158101: cream with dark green surrounds and plinth: a dark green door between two windows.
//  - 377158107: a yellow apartment block, its glazed entrance, windows in pale frames.
import type { CB, P } from './kit';
import type { RefModule } from './index';
import { tilesAt } from './en125Kit';
import { house, mats, type Opening } from './facade';
import { paintMat } from './kit';

type F = { a: P; b: P; L: number; h: number[]; ring: P[] };
const D: Record<number, F> = {
  377158057: { a: [-87.7, 602.9], b: [-78.9, 600.8], L: 9.0, h: [12.9, 15.3], ring: [[-81.6, 589.9], [-78.9, 600.8], [-87.7, 602.9], [-90.4, 591.9]] },
  377158058: { a: [-78.9, 600.8], b: [-71.2, 599.1], L: 7.9, h: [12.7, 14.9], ring: [[-81.6, 589.9], [-73.9, 588.1], [-71.2, 599.1], [-78.9, 600.8]] },
  377158060: { a: [-65.5, 620.4], b: [-50.7, 616.8], L: 15.2, h: [12.3, 14.7], ring: [[-68.4, 609.1], [-53.4, 605.5], [-50.7, 616.8], [-65.5, 620.4]] },
  377158068: { a: [-64.5, 587.3], b: [-51.5, 584.1], L: 13.4, h: [6.5, 9.1], ring: [[-51.5, 584.1], [-64.5, 587.3], [-66.7, 579.4], [-56.4, 576.9], [-55.5, 580.2], [-52.6, 579.5]] },
  377158071: { a: [-69.6, 568.5], b: [-66.7, 579.4], L: 11.3, h: [12.5, 14.1], ring: [[-66.7, 579.4], [-69.6, 568.5], [-58.5, 565.7], [-55.6, 576.6]] },
  377158072: { a: [-72.9, 556.2], b: [-69.6, 568.5], L: 12.7, h: [3.7, 4.5], ring: [[-69.6, 568.5], [-72.9, 556.2], [-63, 553.7], [-62, 553.4], [-55.5, 551.8], [-54, 557.2], [-55.5, 557.6], [-53.7, 564.5]] },
  377158094: { a: [-81.6, 478.6], b: [-87.1, 480.2], L: 5.7, h: [4, 4.8], ring: [[-79.7, 485.2], [-85.3, 486.7], [-87.1, 480.2], [-81.6, 478.6]] },
  377158096: { a: [-87.1, 480.2], b: [-92.7, 481.8], L: 5.8, h: [4.1, 4.8], ring: [[-85.3, 486.7], [-91, 488.2], [-92.7, 481.8], [-87.1, 480.2]] },
  377158097: { a: [-91, 488.2], b: [-89.7, 493.3], L: 5.3, h: [3, 6.1], ring: [[-85.3, 486.7], [-79.7, 485.2], [-79, 487.9], [-81, 488.4], [-80.2, 490.8], [-89.7, 493.3], [-91, 488.2]] },
  377158098: { a: [-89.7, 493.3], b: [-88.3, 498.8], L: 5.7, h: [3, 4.9], ring: [[-80.2, 490.8], [-81, 488.4], [-79, 487.9], [-78.2, 490.6], [-75.7, 489.9], [-74.8, 492.9], [-74.2, 495.1], [-78.9, 496.4], [-88.3, 498.8], [-89.7, 493.3]] },
  377158100: { a: [-88.3, 498.8], b: [-85.6, 508.3], L: 9.9, h: [4.2, 5.2], ring: [[-78.9, 496.4], [-76.4, 505.9], [-85.6, 508.3], [-88.3, 498.8]] },
  377158101: { a: [-85.6, 508.3], b: [-83.1, 517.8], L: 9.8, h: [4.2, 5.3], ring: [[-76.4, 505.9], [-73.9, 515.4], [-83.1, 517.8], [-85.6, 508.3]] },
  377158107: { a: [-105.9, 485.8], b: [-123.5, 490.7], L: 18.3, h: [13.2, 15.6], ring: [[-105.9, 485.8], [-102.7, 497], [-111.8, 499.5], [-120.3, 501.7], [-123.5, 490.7]] },
};

function build(cb: CB) {
  const wf = { c: '#f4f4f1', w: 0.08 };
  const rw = (s: number, y0 = 1.0, w = 1.1, frame: Opening['frame'] = wf): Opening => ({ kind: 'win', s, w, y0, h: 1.2, col: '#efefeb', frame, shutter: 0.8 });
  const lv = (s: number, col: string, y0 = 1.0, w = 1.0, frame: Opening['frame'] = wf): Opening => ({ kind: 'win', s, w, y0, h: 1.2, col, fill: 'louvres', frame });
  const H = (id: number, o: Partial<Parameters<typeof house>[1]> & { openings: Opening[] }) => { const d = D[id]; return house(cb, { a: d.a, b: d.b, ring: d.ring, eave: d.h[0], wall: mats.plaster('#f6f6f3'), ...o }); };
  const L = (id: number) => D[id].L;
  const floors = (id: number) => { const n = Math.max(1, Math.floor((D[id].h[0] - 0.4) / 2.9)); return Array.from({ length: n }, (_, k) => 1.0 + k * 2.9); };
  // the blocks
  for (const id of [377158057, 377158058]) {
    const l = L(id), fr = [0.3, 0.7];
    H(id, { plinth: { y: 0.7, c: '#d8cdb5', stone: true }, openings: floors(id).flatMap((y) => fr.map((f) => rw(l * f, y, 1.2, { c: '#efeee8', w: 0.2, p: 0.03 }))),
      balconies: floors(id).slice(1).map((y) => ({ s0: l * 0.15, s1: l * 0.85, y: y - 1.0, d: 1.0, rail: '#2f4f8f', edge: '#f2f2ee', solid: 1.0, front: '#2f4f8f' })) });
  }
  { const id = 377158060, l = L(id), fr = [0.12, 0.38, 0.62, 0.88];
    H(id, { plinth: { y: 0.8, c: '#cbbda4', stone: true },
      openings: [...floors(id).flatMap((y) => fr.map((f) => rw(l * f, y, 1.1, { c: '#efc8a8', w: 0.25, p: 0.01 }))), { kind: 'door', s: l * 0.5, w: 0.9, y0: 0.05, h: 2.3, col: '#efefeb', fill: 'glass', cols: 1, rows: 3, frame: wf }],
      balconies: floors(id).slice(1).map((y) => ({ s0: l * 0.3, s1: l * 0.7, y: y - 1.0, d: 1.0, rail: '#f2f2ee', edge: '#f2f2ee', solid: 1.0, front: '#f2f2ee' })) }); }
  { const id = 377158068, l = L(id), bp = { c: '#a8865e', w: 0.3, p: 0.01 };
    H(id, { wall: mats.plaster('#efe2c4'), plinth: { y: 0.5, c: '#6a6f74', stone: true },
      openings: [lv(l * 0.12, '#f4f4f1', 1.0, 1.1, bp), { kind: 'door', s: l * 0.3, w: 0.95, y0: 0.05, h: 2.35, col: '#f4f4f1', fill: 'glass', cols: 2, rows: 3, frame: wf }, lv(l * 0.55, '#f4f4f1', 1.0, 1.0, bp), lv(l * 0.75, '#f4f4f1', 1.0, 1.0, bp),
        lv(l * 0.12, '#f4f4f1', 3.9, 1.1, bp), { kind: 'win', s: l * 0.3, w: 0.9, y0: 3.9, h: 1.2, col: '#cfdde2', fill: 'glass', cols: 3, rows: 4, frame: wf },
        { kind: 'french', s: l * 0.6, w: 1.0, y0: 3.2, h: 2.1, col: '#f4f4f1', fill: 'louvres', frame: bp }, { kind: 'french', s: l * 0.82, w: 1.0, y0: 3.2, h: 2.1, col: '#f4f4f1', fill: 'louvres', frame: bp }],
      balconies: [{ s0: l * 0.48, s1: l * 0.95, y: 3.15, d: 0.8, rail: '#1e1f21', edge: '#efe2c4' }] }); }
  { const id = 377158071, l = L(id), st = { c: '#e6dccb', w: 0.16, p: 0.03, stone: true };
    H(id, { plinth: { y: 0.5, c: '#d9d4c8' }, bands: [{ y0: 3.0, y1: 3.2, c: '#a83a2a', p: 0.04 }],
      openings: [{ kind: 'door', s: l * 0.06, w: 0.9, y0: 0.05, h: 2.4, col: '#f4f4f1', fill: 'panels', frame: st, arch: 0.3 }, rw(l * 0.25, 1.0, 1.1, st), rw(l * 0.42, 1.0, 1.1, st),
        { kind: 'door', s: l * 0.6, w: 0.9, y0: 0.05, h: 2.4, col: '#f4f4f1', fill: 'panels', frame: st, arch: 0.3 }, rw(l * 0.82, 1.0, 1.2, st),
        rw(l * 0.15, 3.9, 1.2, st), rw(l * 0.45, 3.9, 1.2, st), rw(l * 0.78, 3.9, 1.1, st)],
      balconies: [{ s0: l * 0.66, s1: l * 0.92, y: 3.3, d: 0.6, rail: '#1e1f21', edge: '#f2f2ee' }] }); }
  { const id = 377158072, l = L(id), yf = { c: '#e6c25a', w: 0.14, p: 0.02 };
    const h = H(id, { parapet: 4.2, plinth: { y: 0.35, c: '#e6c25a' }, bands: [{ y0: 3.6, y1: 3.8, c: '#e6c25a', p: 0.03 }],
      openings: [lv(l * 0.2, '#f4f4f1', 1.0, 1.0, yf), { kind: 'door', s: l * 0.6, w: 0.9, y0: 0.05, h: 2.3, col: '#f4f4f1', fill: 'panels', frame: yf }, lv(l * 0.85, '#f4f4f1', 1.0, 1.0, yf)] });
    cb.box(mats.plaster('#f6f6f3'), h.F, l * 0.45, l * 0.75, -0.22, -0.18, h.g + 4.2, h.g + 4.7); }
  // the old ochre pair
  const wsr = { c: '#f2ede2', w: 0.18, p: 0.03 }, oldBands = [{ y0: 1.95, y1: 2.05, c: '#f2ede2', p: 0.02 }, { y0: 3.6, y1: 4.0, c: '#e8d6b8', p: 0.05 }];
  H(377158094, { wall: mats.weathered('#d9a24a'), plinth: { y: 0.8, c: '#e6c9a8' }, bands: oldBands,
    openings: [{ kind: 'door', s: 1.6, w: 1.0, y0: 0.05, h: 2.5, col: '#7d7a76', fill: 'panels', frame: wsr, arch: 0.15 }, { kind: 'win', s: 4.2, w: 0.9, y0: 0.9, h: 1.5, col: '#e9e4d8', fill: 'glass', cols: 2, rows: 3, frame: wsr, arch: 0.2 }] });
  H(377158096, { wall: mats.weathered('#d79a5a'), plinth: { y: 0.8, c: '#e6c9a8' }, bands: oldBands,
    openings: [{ kind: 'win', s: 1.6, w: 1.0, y0: 0.9, h: 1.5, col: '#6a3a28', fill: 'glass', cols: 2, rows: 3, frame: wsr, arch: 0.2 }, { kind: 'win', s: 4.2, w: 1.0, y0: 0.9, h: 1.5, col: '#6a3a28', fill: 'glass', cols: 2, rows: 3, frame: wsr, arch: 0.2 }] });
  // 097 / 098 / 100 / 101
  const yf = { c: '#e6c27a', w: 0.16, p: 0.02 }, gr = '#2f6a46';
  const h97 = H(377158097, { parapet: 3.6, base: { y: 0.5, m: tilesAt('#c26a3a', 0.2) },
    openings: [{ kind: 'door', s: 0.8, w: 0.8, y0: 0.05, h: 2.2, col: gr, fill: 'glass', cols: 1, rows: 3, frame: yf }, lv(2.4, gr, 1.0, 1.0, yf), lv(4.0, gr, 1.0, 1.0, yf)] });
  cb.box(mats.plaster('#f6f6f3'), h97.F, 1.6, 4.6, -0.22, -0.18, h97.g + 3.6, h97.g + 4.0); cb.box(paintMat('#e6c27a', 0.8, 0), h97.F, 1.8, 4.4, -0.17, -0.15, h97.g + 3.3, h97.g + 3.5);
  const sea = { c: '#5f9fb0', w: 0.18, p: 0.03 };
  H(377158098, { parapet: 3.4, plinth: { y: 0.7, c: '#5f8fc0' },
    openings: [{ kind: 'door', s: 2.2, w: 0.95, y0: 0.05, h: 2.4, col: '#f4f4f1', fill: 'panels', frame: sea }, { kind: 'win', s: 4.4, w: 0.9, y0: 1.0, h: 1.2, col: '#f4f4f1', fill: 'glass', cols: 2, rows: 1, frame: sea }] });
  const wsf = { c: '#f4f4f1', w: 0.2, p: 0.03 };
  H(377158100, { parapet: 4.6, wall: mats.plaster('#b8322a'), base: { y: 0.8, m: tilesAt('#9a7e66', 0.3) }, bands: [{ y0: 3.4, y1: 3.55, c: '#f2ede2', p: 0.03 }],
    openings: [rw(1.8, 1.0, 1.2, wsf), { kind: 'door', s: 5.0, w: 1.0, y0: 0.05, h: 2.45, col: '#f4f4f1', fill: 'panels', frame: wsf, arch: 0.25 }, rw(8.2, 1.0, 1.2, wsf)] });
  const gf = { c: '#2f6a50', w: 0.16, p: 0.03 };
  H(377158101, { parapet: 4.6, wall: mats.plaster('#f1e6cc'), plinth: { y: 0.6, c: '#2f6a50' }, bands: [{ y0: 3.8, y1: 4.0, c: '#2f6a50', p: 0.04 }],
    openings: [{ kind: 'win', s: 1.8, w: 1.1, y0: 0.9, h: 1.6, col: '#f4f4f1', fill: 'glass', cols: 2, rows: 3, frame: gf, arch: 0.2 }, { kind: 'door', s: 4.9, w: 1.0, y0: 0.05, h: 2.6, col: '#1f3a2c', fill: 'bars', frame: gf, arch: 0.2 },
      { kind: 'win', s: 8.0, w: 1.1, y0: 0.9, h: 1.6, col: '#f4f4f1', fill: 'glass', cols: 2, rows: 3, frame: gf, arch: 0.2 }] });
  { const id = 377158107, l = L(id), fr = [0.1, 0.3, 0.7, 0.9];
    H(id, { wall: mats.plaster('#efcf8a'), plinth: { y: 0.6, c: '#e8dcc0', stone: true },
      openings: [{ kind: 'door', s: l * 0.5, w: 1.2, y0: 0.05, h: 2.5, col: '#e8e8e4', fill: 'glass', cols: 1, rows: 3, frame: wf }, ...floors(id).flatMap((y) => fr.map((f) => rw(l * f, y, 1.1, { c: '#f4ecd8', w: 0.14 })))] }); }
}

const mod: RefModule = {
  name: 'joaodeus-jd1',
  ids: [377158057, 377158058, 377158060, 377158068, 377158071, 377158072, 377158094, 377158096, 377158097, 377158098, 377158100, 377158101, 377158107],
  build,
};
export default mod;
