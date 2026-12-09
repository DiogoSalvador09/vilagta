// Rua Domiciliano Palma (Berréu) (x -1124 .. -1171, z -9 .. -103), from Diogo's Street View shots (data/refs/sv,
// 2026-05; reference only). Openings placed by order and proportion along each photographed front.
//  - 705781863: a long cream cottage: a green window, roller windows, a grilled door.
//  - 705781868: yellow over a grey plinth: a brown door, a roller window.      - 705781872: white with yellow panels.
//  - 705781880: peach, nº 16: a white door and green-shuttered windows over a marble plinth.
//  - 705781881: white over a dado of brick slips: a brown glazed door, brown louvred windows.
//  - 705781882: white with a grey pilaster, a brick-slip dado: a grey glazed door under a small awning.
//  - 705781883: white over a blue marble dado: a glazed door, dark green shutters.
//  - 705781884: orange-brown checkerboard tiles beside a panel of azulejos: a roller window, a marble plinth.
//  - 705781886: faced in beige tiles: green shutters either side of a green door.
//  - 705781887: Edifício Girassol: beige tiles below, cream and yellow above, a glass balcony.
//  - 705781902: nº 10, white and grey, two storeys: a white door, green-shuttered windows, black balconies.
//  - 705781903: white trimmed in navy blue under a parapet with tile panels: a brown door, a brown louvred window.
//  - 705781904: ochre over a blue plinth: a green louvred window, a grey door.
//  - 705781905: faced in yellow-and-green zigzag tiles over a marble plinth: roller windows either side of a grey door.
//  - 705781906: white with dark slate tiles above, dark window frames, a recessed entrance.
//  - 705781907: an old peach house with a red band: a grilled window and a small gate.
import type { CB, P } from './kit';
import type { RefModule } from './index';
import { house, mats, type Opening } from './facade';
import { checker , tilesAt, zigzag } from './en125Kit';
import { paintMat } from './kit';

type F = { a: P; b: P; L: number; h: number[]; ring: P[] };
const D: Record<number, F> = {
  705781863: { a: [-1149.5, -75.6], b: [-1149.3, -86.5], L: 10.9, h: [3.3, 4.1], ring: [[-1149.5, -75.6], [-1158.7, -76.2], [-1158.6, -86.7], [-1149.3, -86.5]] },
  705781868: { a: [-1168.2, -56.7], b: [-1167.6, -50.3], L: 6.4, h: [3.1, 6.6], ring: [[-1159.2, -51.2], [-1167.6, -50.3], [-1168.2, -56.7], [-1159.1, -57.1]] },
  705781872: { a: [-1170.6, -88.4], b: [-1169.5, -73], L: 15.4, h: [2.5, 3.1], ring: [[-1158.7, -76.2], [-1158.8, -72.9], [-1169.5, -73], [-1170.6, -88.4], [-1158.6, -87.9], [-1158.6, -86.7]] },
  705781880: { a: [-1166.1, -8.9], b: [-1157.9, -9.4], L: 8.2, h: [6.6, 6.9], ring: [[-1166.2, -16.7], [-1163.7, -16.8], [-1158.2, -16.8], [-1157.9, -9.4], [-1166.1, -8.9]] },
  705781881: { a: [-1157.9, -9.4], b: [-1149.7, -9.8], L: 8.2, h: [6.6, 9.2], ring: [[-1158.2, -16.8], [-1150, -17.2], [-1149.7, -9.8], [-1157.9, -9.4]] },
  705781882: { a: [-1148.1, -17.3], b: [-1148.5, -27.7], L: 10.4, h: [2.6, 6.8], ring: [[-1158.2, -16.8], [-1163.7, -16.8], [-1165.4, -26.9], [-1148.5, -27.7], [-1148.1, -17.3]] },
  705781883: { a: [-1148.5, -27.7], b: [-1148.9, -37], L: 9.3, h: [9.5, 12.6], ring: [[-1165.4, -26.9], [-1166.3, -36], [-1148.9, -37], [-1148.5, -27.7]] },
  705781884: { a: [-1148.9, -37], b: [-1149.8, -52.5], L: 15.5, h: [3.1, 9.7], ring: [[-1166.3, -36], [-1167.6, -50.3], [-1159.2, -51.2], [-1149.8, -52.5], [-1148.9, -37]] },
  705781886: { a: [-1123.8, -102], b: [-1131.3, -102.9], L: 7.6, h: [3, 4.3], ring: [[-1131.3, -102.9], [-1123.8, -102], [-1123.8, -101.4], [-1125.3, -90.9], [-1132.5, -91.7], [-1132.2, -95.8]] },
  705781887: { a: [-1139.1, -96.8], b: [-1140, -88], L: 8.8, h: [13.9, 14.8], ring: [[-1132.2, -95.8], [-1132.5, -91.7], [-1133, -86.6], [-1140, -88], [-1139.1, -96.8]] },
  705781902: { a: [-1134.4, -10.2], b: [-1126.4, -10.8], L: 8.0, h: [6.1, 9.7], ring: [[-1126.4, -10.8], [-1134.4, -10.2], [-1134.7, -21.4], [-1127, -21.8]] },
  705781903: { a: [-1140.2, -9.8], b: [-1134.4, -10.2], L: 5.8, h: [2.7, 4.1], ring: [[-1134.4, -10.2], [-1140.2, -9.8], [-1141, -20.8], [-1134.7, -21.4]] },
  705781904: { a: [-1141.2, -29.9], b: [-1141, -20.8], L: 9.1, h: [2.9, 5.6], ring: [[-1141, -20.8], [-1141.2, -29.9], [-1127.5, -30.6], [-1127, -21.8], [-1134.7, -21.4]] },
  705781905: { a: [-1142.5, -38.6], b: [-1141.2, -29.9], L: 8.8, h: [2.8, 5.3], ring: [[-1141.2, -29.9], [-1142.5, -38.6], [-1127.4, -39.8], [-1126.5, -30.7], [-1127.5, -30.6]] },
  705781906: { a: [-1142.4, -51.5], b: [-1142.5, -38.6], L: 12.9, h: [6.2, 7.7], ring: [[-1142.5, -38.6], [-1142.4, -51.5], [-1125.8, -52], [-1127.4, -39.8]] },
  705781907: { a: [-1141, -61.7], b: [-1141.2, -51.6], L: 10.1, h: [3, 3.5], ring: [[-1141.2, -51.6], [-1141, -61.7], [-1126.9, -61.7], [-1124.4, -61.7], [-1125.8, -52]] },
};

function build(cb: CB) {
  const wf = { c: '#f4f4f1', w: 0.08 };
  const rw = (s: number, y0 = 1.0, w = 1.1, frame: Opening['frame'] = wf): Opening => ({ kind: 'win', s, w, y0, h: 1.2, col: '#efefeb', frame, shutter: 0.8 });
  const lv = (s: number, col: string, y0 = 1.0, w = 1.0, frame: Opening['frame'] = wf): Opening => ({ kind: 'win', s, w, y0, h: 1.2, col, fill: 'louvres', frame });
  const pd = (s: number, col = '#f4f4f1', frame: Opening['frame'] = wf, arch = 0): Opening => ({ kind: 'door', s, w: 0.9, y0: 0.05, h: 2.25, col, fill: 'panels', frame, ...(arch ? { arch } : {}) });
  const gd = (s: number, col = '#d9dbdc', frame: Opening['frame'] = wf): Opening => ({ kind: 'door', s, w: 0.9, y0: 0.05, h: 2.25, col, fill: 'bars', frame });
  const H = (id: number, o: Partial<Parameters<typeof house>[1]> & { openings: Opening[] }) => { const d = D[id]; return house(cb, { a: d.a, b: d.b, ring: d.ring, eave: d.h[0], wall: mats.plaster('#f6f6f3'), ...o }); };
  const L = (id: number) => D[id].L;
  const marble = { y: 0.6, c: '#8a8f94', stone: true }, gr = '#2f6a46', br = '#5a3a28', slips = tilesAt('#9a6e4a', 0.12);
  { const l = L(705781863); H(705781863, { wall: mats.plaster('#efe2c0'), plinth: { y: 0.4, c: '#d6c9a8' }, openings: [{ kind: 'win', s: l * 0.06, w: 0.8, y0: 1.0, h: 1.1, col: gr, fill: 'glass', frame: wf }, rw(l * 0.25, 1.0, 0.9), gd(l * 0.42, '#e8e8e4'), rw(l * 0.6, 1.0, 0.9), rw(l * 0.85, 1.0, 1.1)] }); }
  { const l = L(705781868); H(705781868, { wall: mats.plaster('#efc96a'), plinth: { y: 0.6, c: '#8f9398' }, openings: [pd(l * 0.12, br), rw(l * 0.55, 0.9, 1.4)] }); }
  { const l = L(705781872); H(705781872, { parapet: 3.0, bands: [{ y0: 0, y1: 2.5, c: '#efc96a', s0: 0, s1: l * 0.12 }, { y0: 0, y1: 2.5, c: '#efc96a', s0: l * 0.88, s1: l }], openings: [rw(l * 0.25, 0.6, 1.3), rw(l * 0.75, 0.6, 1.3)] }); }
  { const l = L(705781880); H(705781880, { wall: mats.plaster('#efcfae'), plinth: marble, openings: [pd(l * 0.12, '#f4f4f1', wf, 0.2), lv(l * 0.45, gr, 1.0, 1.0), lv(l * 0.8, gr, 1.0, 0.8)] }); }
  { const l = L(705781881); H(705781881, { base: { y: 0.9, m: slips }, openings: [{ kind: 'door', s: l * 0.05, w: 0.8, y0: 0.05, h: 2.3, col: br, fill: 'glass', cols: 1, rows: 3, frame: wf }, lv(l * 0.38, br, 1.2, 1.1), lv(l * 0.78, br, 1.2, 1.1)] }); }
  { const l = L(705781882), h = H(705781882, { base: { y: 0.8, m: slips }, openings: [{ kind: 'door', s: l * 0.4, w: 0.9, y0: 0.05, h: 2.3, col: '#9a9ea2', fill: 'glass', cols: 1, rows: 5, frame: wf }] });
    cb.box(paintMat('#7d8287', 0.8, 0), h.F, 0.6, 1.0, 0, 0.04, h.g, h.g + D[705781882].h[0]); cb.box(paintMat('#9a9ea2', 0.6, 0.3), h.F, l * 0.25, l * 0.65, 0, 0.8, h.g + 2.5, h.g + 2.56); }
  { const l = L(705781883); H(705781883, { base: { y: 0.9, m: mats.plaster('#5a6f8f') }, openings: [{ kind: 'door', s: l * 0.15, w: 0.95, y0: 0.05, h: 2.3, col: '#e8e8e4', fill: 'glass', cols: 1, rows: 2, frame: wf }, lv(l * 0.55, '#2f4a3a', 1.0, 1.1)] }); }
  { const l = L(705781884); H(705781884, { wall: checker('#a8582c', '#c87a3e'), wallUV: 0.6, plinth: marble, bands: [{ y0: 0.6, y1: 3.0, c: '#d8e2d8', s0: l * 0.75, s1: l, mat: mats.azulejo('#3f6a4a', '#9ab08a') }], openings: [rw(l * 0.4, 1.0, 1.1)] }); }
  { const l = L(705781886), h = H(705781886, { parapet: 3.6, cornice: '#e6d6a8', wall: tilesAt('#dccfa6', 0.3), plinth: { y: 0.4, c: '#bdb08e' }, openings: [lv(l * 0.25, gr, 1.0, 0.9), pd(l * 0.55, gr), lv(l * 0.82, gr, 1.0, 0.9)] }); void h; }
  { const l = L(705781887), fl = [3.9, 6.8, 9.7, 12.6].filter((y) => y < D[705781887].h[0] - 1);
    const h = H(705781887, { wall: mats.plaster('#f4eedc'), base: { y: 3.0, m: tilesAt('#cdbda4', 0.35) }, openings: [{ kind: 'door', s: l * 0.35, w: 1.1, y0: 0.05, h: 2.4, col: '#d9d9d5', fill: 'glass', frame: wf }, rw(l * 0.7, 1.0, 1.0), ...fl.flatMap((y) => [rw(l * 0.35, y, 1.0), rw(l * 0.75, y, 1.0)])],
      balconies: fl.map((y) => ({ s0: l * 0.5, s1: l, y: y - 0.85, d: 1.0, glass: true })) });
    cb.box(paintMat('#f0c64a', 0.8, 0), h.F, l * 0.45, l, 0, 0.015, h.g + 3.0, h.g + D[705781887].h[0]);
    cb.plane(signTex('Edifício Girassol'), h.F, l * 0.5, 0.03, h.g + 2.75, 1.6, 0.35); }
  { const l = L(705781902), bl = { c: '#2347c0', w: 0.12 };
    H(705781902, { wall: mats.plaster('#e4e4e0'), base: { y: 0.8, m: tilesAt('#cfc6b4', 0.25) }, openings: [pd(l * 0.15, '#f4f4f1', bl, 0.2), lv(l * 0.5, gr, 1.0, 1.0), lv(l * 0.82, gr, 1.0, 1.0), { kind: 'french', s: l * 0.3, w: 1.0, y0: 3.25, h: 2.1, col: '#2c3136', fill: 'glass', frame: wf }, { kind: 'french', s: l * 0.7, w: 1.0, y0: 3.25, h: 2.1, col: '#2c3136', fill: 'glass', frame: wf }],
      balconies: [{ s0: 0.3, s1: l - 0.3, y: 3.15, d: 0.8, rail: '#1e1f21', edge: '#f2f2ee' }] }); }
  { const l = L(705781903), nv = { c: '#1f3a9a', w: 0.16, p: 0.03 }, h = H(705781903, { parapet: 3.4, plinth: { y: 0.5, c: '#1f3a9a' }, bands: [{ y0: 2.65, y1: 2.8, c: '#1f3a9a', p: 0.03 }], openings: [pd(l * 0.25, br, nv), lv(l * 0.7, br, 1.0, 1.0, nv)] });
    for (const f of [0.2, 0.5, 0.8]) cb.box(mats.azulejo('#1f3a9a', '#c08a2c'), h.F, l * f - 0.6, l * f + 0.6, 0.005, 0.025, h.g + 2.9, h.g + 3.25); }
  { const l = L(705781904); H(705781904, { wall: mats.weathered('#e0ae4a'), plinth: { y: 0.4, c: '#2f5fb0' }, openings: [lv(l * 0.25, gr, 1.0, 1.0), pd(l * 0.65, '#a9acae')] }); }
  { const l = L(705781905); H(705781905, { parapet: 3.6, cornice: '#f4f4f2', wall: mats.plaster('#f2f1ec'), plinth: { y: 0.55, c: '#b4babd', stone: true }, bands: [{ y0: 0.55, y1: 2.75, c: '#d8c070', mat: zigzag('#e4d48a', '#a8964a') }], openings: [rw(l * 0.18, 1.0, 1.2), { kind: 'door', s: l * 0.5, w: 0.9, y0: 0.05, h: 2.3, col: '#c9ccce', fill: 'glass', cols: 1, rows: 3, frame: wf }, rw(l * 0.82, 1.0, 1.2)] }); }
  { const l = L(705781906), dk = { c: '#2a2b2d', w: 0.12 }; H(705781906, { plinth: { y: 0.5, c: '#3a3d40' }, bands: [{ y0: 3.0, y1: D[705781906].h[0], c: '#4a4f54', mat: tilesAt('#4a4f54', 0.3) }], openings: [rw(l * 0.1, 1.0, 1.0, dk), { kind: 'door', s: l * 0.35, w: 1.2, y0: 0.05, h: 2.5, col: '#5a3a28', fill: 'glass', frame: 'none', depth: 1.2 }, rw(l * 0.6, 1.0, 1.0, dk), rw(l * 0.9, 1.0, 1.0, dk)] }); }
  { const l = L(705781907), h = H(705781907, { wall: mats.weathered('#e9c79e'), parapet: 3.8, plinth: { y: 0.5, c: '#d9b48a' }, bands: [{ y0: 2.4, y1: 2.55, c: '#a83a2a', p: 0.02 }], openings: [{ kind: 'win', s: l * 0.2, w: 1.2, y0: 0.9, h: 1.1, col: '#e8e4d8', fill: 'bars', frame: wf }, { kind: 'win', s: l * 0.6, w: 0.6, y0: 0.9, h: 1.1, col: gr, fill: 'glass', frame: wf }] });
    void h; }
}
import { panel } from './en125Kit';
function signTex(t: string) { return panel('#e8e2d0', [{ t, c: '#4a3a28', s: 0.7, font: 'italic 700 {px}px Georgia, serif' }], 512, 112); }

const mod: RefModule = {
  name: 'berreu-br1',
  ids: [705781863, 705781868, 705781872, 705781880, 705781881, 705781882, 705781883, 705781884, 705781886, 705781887, 705781902, 705781903, 705781904, 705781905, 705781906, 705781907],
  build,
};
export default mod;
