// Rua da Andorinha do Mar (x -1084 .. -1176, z -26 .. 15), from Diogo's Street View shots (data/refs/sv, 2026-05;
// reference only). Openings placed by order and proportion along each photographed front.
//  - 375921898: the corner house's side: a dado of brown stone slips carrying a white rail, a white awning.
//  - 705781878: a white wall over a grey slip dado with a white door in a grey surround.
//  - 705781879: white with grey panels round the openings over a grey slip dado: white louvred windows, a white door.
//  - 705781900: white, a porch recessed in an ochre frame behind a white rail, a parapet with ochre blocks.
//  - 705781901: cream over a stone-slip dado, roller windows, balconies with blue rails along a blue band.
//  - 705784393: faced in cream tiles with brown tile panels and a red line: a grilled brown door, brown louvres.
//  - 705784394: yellow over a marble plinth, nº 7: a green-shuttered window in a white surround, a white glazed door.
//  - 705784395: pink: a brown louvred window, a brown door.      - 705784403: white over grey stone, azulejo neighbour:
//    white louvres in grey surrounds, a white door.      - 705784404: yellow block, blue band, white-railed balconies.
//  - 705784408: white with ochre bands: a brown louvred window in an ochre surround.
import type { CB, P } from './kit';
import type { RefModule } from './index';
import { tilesAt } from './en125Kit';
import { house, mats, type Opening } from './facade';
import { paintMat } from './kit';

type F = { a: P; b: P; L: number; h: number[]; ring: P[] };
const D: Record<number, F> = {
  705781878: { a: [-1175.5, -26.6], b: [-1174.8, -16.5], L: 10.1, h: [3.1, 6.8], ring: [[-1166.6, -27.1], [-1165.4, -26.9], [-1163.7, -16.8], [-1166.2, -16.7], [-1174.8, -16.5], [-1175.5, -26.6]] },
  705781879: { a: [-1174.3, -9.2], b: [-1166.1, -9.4], L: 8.2, h: [6.7, 6.9], ring: [[-1166.2, -16.7], [-1166.1, -9.4], [-1174.3, -9.2], [-1174.8, -16.5]] },
  705781900: { a: [-1118.2, -11.3], b: [-1110.7, -11.6], L: 7.5, h: [2.7, 6.5], ring: [[-1111.2, -22.9], [-1110.7, -11.6], [-1118.2, -11.3], [-1119.4, -31], [-1112.1, -31.3]] },
  705781901: { a: [-1126.4, -10.8], b: [-1118.2, -11.3], L: 8.2, h: [8.8, 13.3], ring: [[-1118.2, -11.3], [-1126.4, -10.8], [-1127, -21.8], [-1127.5, -30.6], [-1126.5, -30.7], [-1119.4, -31]] },
  705784393: { a: [-1103.4, -5.2], b: [-1113, -5], L: 9.6, h: [2.6, 4.7], ring: [[-1103.3, 8.6], [-1109.7, 13], [-1111.9, 14.6], [-1113, -5], [-1103.4, -5.2]] },
  705784394: { a: [-1113, -5], b: [-1120.5, -4.7], L: 7.5, h: [8.7, 10], ring: [[-1111.9, 14.6], [-1119, 14.4], [-1119.7, 5.9], [-1120.5, -4.7], [-1113, -5]] },
  705784395: { a: [-1120.5, -4.7], b: [-1129.2, -4.6], L: 8.7, h: [2.9, 3.9], ring: [[-1119.7, 5.9], [-1128.8, 6.9], [-1129.2, -4.6], [-1120.5, -4.7]] },
  705784403: { a: [-1136.8, 6.4], b: [-1137.3, -3.1], L: 9.5, h: [3.1, 8], ring: [[-1136.8, 6.4], [-1150.9, 7], [-1151.6, -2.8], [-1137.3, -3.1]] },
  705784404: { a: [-1151.6, -2.8], b: [-1170.2, -2.3], L: 18.6, h: [6.4, 13.8], ring: [[-1150.9, 7], [-1150.6, 8.8], [-1169.8, 9.5], [-1170.2, -2.3], [-1151.6, -2.8]] },
  705784408: { a: [-1136.4, 14.8], b: [-1136.8, 6.4], L: 8.4, h: [4.4, 6.7], ring: [[-1136.8, 6.4], [-1136.4, 14.8], [-1150.1, 15.7], [-1150.2, 14.1], [-1150.6, 8.8], [-1150.9, 7]] },
};

function build(cb: CB) {
  const wf = { c: '#f4f4f1', w: 0.08 };
  const rw = (s: number, y0 = 1.0, w = 1.1, frame: Opening['frame'] = wf): Opening => ({ kind: 'win', s, w, y0, h: 1.2, col: '#efefeb', frame, shutter: 0.8 });
  const lv = (s: number, col: string, y0 = 1.0, w = 1.0, frame: Opening['frame'] = wf): Opening => ({ kind: 'win', s, w, y0, h: 1.2, col, fill: 'louvres', frame });
  const pd = (s: number, col = '#f4f4f1', frame: Opening['frame'] = wf, arch = 0): Opening => ({ kind: 'door', s, w: 0.9, y0: 0.05, h: 2.25, col, fill: 'glass', cols: 1, rows: 3, frame, ...(arch ? { arch } : {}) });
  const H = (id: number, o: Partial<Parameters<typeof house>[1]> & { openings: Opening[] }) => { const d = D[id]; return house(cb, { a: d.a, b: d.b, ring: d.ring, eave: d.h[0], wall: mats.plaster('#f6f6f3'), ...o }); };
  const L = (id: number) => D[id].L;
  const greySlip = tilesAt('#7d7f86', 0.15), marble = { y: 0.6, c: '#8a8f94', stone: true }, br = '#5a3a28';
  { const l = L(705781878); H(705781878, { base: { y: 0.8, m: greySlip }, openings: [pd(l * 0.75, '#f4f4f1', { c: '#7d7f86', w: 0.2 })] }); }
  { const l = L(705781879), h = H(705781879, { base: { y: 0.8, m: greySlip }, bands: [0.2, 0.88].map((f) => ({ y0: 0.8, y1: 2.7, c: '#9a9ea2', s0: L(705781879) * f - 0.85, s1: L(705781879) * f + 0.85, p: 0.015 })), openings: [lv(l * 0.2, '#f4f4f1', 1.0, 1.3), pd(l * 0.55, '#f4f4f1', wf, 0.25), lv(l * 0.88, '#f4f4f1', 1.0, 0.8)] });
    void h; }
  { const l = L(705781900), h = H(705781900, { parapet: 3.4, wall: mats.plaster('#f6f6f3'), plinth: { y: 0.4, c: '#d9d4c8' }, openings: [{ kind: 'door2', s: l * 0.35, w: 3.2, y0: 0.05, h: 2.3, col: '#efefeb', fill: 'plain', frame: { c: '#d9922e', w: 0.2 }, depth: 1.2 }, rw(l * 0.8, 1.0, 1.1)] });
    // the parapet's slots: groups of thin ochre slots (round 31 audit), an ochre coping band over the ground floor
    for (const [a, n] of [[0.6, 4], [3.1, 10], [6.3, 4]] as [number, number][]) for (let k = 0; k < n; k++) cb.box(paintMat('#c98a2e', 0.7, 0), h.F, a + k * 0.24, a + k * 0.24 + 0.12, 0.005, 0.03, h.g + 2.95, h.g + 3.25);
    cb.box(paintMat('#d9a04a', 0.7, 0), h.F, 0, l, 0, 0.12, h.g + 2.6, h.g + 2.72);
    // inside the porch (s 1.0 .. 4.2, 1.2 deep): ochre walls, a grey panel door, a roller window, the meter box; in front a
    // white rail on a low white wall with a small gate at the left
    const ochre = paintMat('#d99a3a', 0.85, 0), s0 = l * 0.35 - 1.6, s1 = l * 0.35 + 1.6;
    cb.box(ochre, h.F, s0, s1, -1.19, -1.17, h.g, h.g + 2.35);
    for (const q of [s0, s1]) cb.box(ochre, h.F, q - 0.01, q + 0.01, -1.2, 0, h.g, h.g + 2.35);
    cb.box(paintMat('#8a8c88', 0.6, 0.2), h.F, s0 + 0.5, s0 + 1.3, -1.16, -1.15, h.g + 0.05, h.g + 2.1);
    cb.box(paintMat('#e8e6e0', 0.6, 0), h.F, s0 + 1.7, s0 + 2.7, -1.16, -1.15, h.g + 1.0, h.g + 2.1);
    cb.box(mats.plaster('#f4f4f1'), h.F, s0 + 0.9, s1, -0.1, 0.1, h.g, h.g + 0.5); cb.solid(h.F, s0, s1, -0.1, 0.1, h.g, h.g + 1.1);
    for (let q = s0 + 0.05; q < s1; q += 0.12) cb.box(paintMat('#f4f4f1', 0.6, 0), h.F, q, q + 0.025, -0.02, 0.02, h.g + 0.5, h.g + 1.1);
    cb.box(paintMat('#f4f4f1', 0.6, 0), h.F, s0, s1, -0.03, 0.03, h.g + 1.08, h.g + 1.12);
    cb.box(paintMat('#d9d7d0', 0.6, 0.2), h.F, s0, s0 + 0.85, -0.03, 0.03, h.g + 0.05, h.g + 0.75); }
  { const l = L(705781901); H(705781901, { wall: mats.plaster('#efe2c0'), base: { y: 0.8, m: tilesAt('#b9a48a', 0.15) }, bands: [{ y0: 2.85, y1: 3.1, c: '#5f8fd0', p: 0.05 }], openings: [rw(l * 0.25, 1.0, 1.3), rw(l * 0.7, 1.0, 1.3), rw(l * 0.25, 3.8, 1.2), rw(l * 0.7, 3.8, 1.2)],
    balconies: [{ s0: 0.2, s1: l - 0.2, y: 3.1, d: 0.6, rail: '#2f5fb0', edge: '#5f8fd0' }] }); }
  { const l = L(705784393), h = H(705784393, { wall: tilesAt('#e8e2d4', 0.3), bands: [{ y0: 2.6, y1: 2.7, c: '#a83a2a', p: 0.02 }], openings: [{ kind: 'door', s: l * 0.2, w: 0.9, y0: 0.05, h: 2.3, col: '#3a2620', fill: 'bars', frame: wf }, lv(l * 0.65, '#3a3a38', 1.0, 0.9), lv(l * 0.92, '#3a3a38', 1.0, 0.6)] });
    for (const f of [0.2, 0.65, 0.92]) cb.box(tilesAt('#9a6a4e', 0.15), h.F, l * f - 0.6, l * f + 0.6, 0, 0.012, h.g + 2.75, h.g + 3.4); }
  { const l = L(705784394); H(705784394, { wall: mats.plaster('#efd788'), plinth: marble, openings: [lv(l * 0.35, '#2f6a46', 1.0, 1.5, { c: '#f4f4f1', w: 0.18 }), pd(l * 0.78, '#f4f4f1', { c: '#f4f4f1', w: 0.2 })], balconies: [{ s0: 0, s1: l, y: 3.1, d: 0.8, rail: '#f2f2ee', edge: '#efd788' }] }); }
  { const l = L(705784395); H(705784395, { parapet: 3.5, wall: mats.plaster('#f2a09c'), openings: [lv(l * 0.3, br, 1.0, 1.0), { kind: 'door', s: l * 0.8, w: 0.9, y0: 0.05, h: 2.25, col: br, fill: 'panels', frame: wf, arch: 0.2 }] }); }
  { const l = L(705784403), gs = { c: '#a9acae', w: 0.18 }; H(705784403, { base: { y: 0.9, m: mats.plaster('#9a9ea2') }, openings: [lv(l * 0.3, '#f4f4f1', 1.0, 1.4, gs), pd(l * 0.72, '#f4f4f1', gs, 0.25)] }); }
  { const l = L(705784404), fl = [3.8, 6.7, 9.6, 12.5].filter((y) => y < D[705784404].h[0] - 1); H(705784404, { wall: mats.plaster('#efe3c0'), base: { y: 1.0, m: tilesAt('#c8ab8a', 0.2) }, bands: [{ y0: 2.7, y1: 3.3, c: '#6f9ad6', p: 0.1 }],   // audit round 61 (pano (-1163.4, -7.9) looking 177): pale cream, not yellow; a deeper blue fascia
    openings: [rw(l * 0.15), { kind: 'door', s: l * 0.45, w: 1.0, y0: 0.05, h: 2.4, col: '#efefeb', fill: 'glass', frame: wf, depth: 0.8 }, rw(l * 0.8, 1.0, 1.4), ...fl.flatMap((y) => [rw(l * 0.15, y), rw(l * 0.45, y), rw(l * 0.8, y, 1.4)])],
    balconies: fl.map((y) => ({ s0: l * 0.3, s1: l * 0.95, y: y - 0.75, d: 0.8, rail: '#f2f2ee', edge: '#5f8fd0' })) }); }
  { const l = L(705784408), of = { c: '#d9a43a', w: 0.18, p: 0.02 }; H(705784408, { bands: [{ y0: 2.8, y1: 2.95, c: '#d9a43a', p: 0.02 }], plinth: { y: 0.4, c: '#d9a43a' }, openings: [lv(l * 0.4, '#3a2620', 1.0, 1.2, of)] }); }
}

const mod: RefModule = {
  name: 'andorinha-am1',
  ids: [705781878, 705781879, 705781900, 705781901, 705784393, 705784394, 705784395, 705784403, 705784404, 705784408],
  build,
};
export default mod;
