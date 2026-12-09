// Rua do Galeirão (x -1018 .. -1089, z -74 .. -107), from Diogo's Street View shots (data/refs/sv, 2026-05; reference
// only). Openings placed by order and proportion along each photographed front.
//  - 705776600: white with a yellow plinth, yellow cornice band and wide yellow window surrounds: grey louvred windows
//    either side of a dark grey door.
//  - 705781821: olive checkerboard tiles over a marble plinth under a green cornice band: a grilled door between two
//    roller windows.      - 705781823: white with brown tile panels round green-shuttered windows, a red cornice band.
//  - 705781824 / 705781826: cottages faced in blue azulejos over a black-and-white check plinth under tile eaves: a
//    grilled door, a roller window.      - 705781825: three storeys, yellow trims, dark glazed doors, black balconies.
//  - 705781834: modern: grey tiled ground floor with roller garage doors, glass balconies along a dark grey band.
//  - 705781837: white, two storeys, yellow window surrounds, green louvres, a white door under a fanlight (nº 23), a
//    glass-block strip, a terracotta dado.      - 705781838: a white cottage on a green tile dado: green louvres and a
//    white grilled door under a tile eave.      - 705781839: an old cream cottage on a green plinth band.
//  - 705781840: an old white cottage on a dado of blue and white tiles: windows in red frames, a grilled door.
//  - 705781841: an old white cottage with yellow trims: a brown door, a grille door, windows.
//  - 705781842: white on a yellow plinth: a brown louvred window and a white door under a tile eave.
import type { CB, P } from './kit';
import type { RefModule } from './index';
import { house, mats, type Opening } from './facade';
import { checker, tileEave } from './en125Kit';
import { paintMat } from './kit';

type F = { a: P; b: P; L: number; h: number[]; ring: P[] };
const D: Record<number, F> = {
  705776600: { a: [-1076.7, -88.7], b: [-1068.1, -92], L: 9.2, h: [3.5, 4.6], ring: [[-1082.5, -103.7], [-1076.8, -103.7], [-1073.3, -104.2], [-1068.1, -92], [-1076.7, -88.7]] },
  705781821: { a: [-1065.1, -92.8], b: [-1057.3, -94.5], L: 8.0, h: [3.2, 6.2], ring: [[-1070.3, -106.6], [-1061.4, -108.1], [-1057.3, -94.5], [-1065.1, -92.8]] },
  705781823: { a: [-1053.5, -97.2], b: [-1047.5, -99], L: 6.3, h: [3.5, 4.5], ring: [[-1053.5, -97.2], [-1056.2, -105.5], [-1049.7, -106.8], [-1047.5, -99]] },
  705781824: { a: [-1047, -97.1], b: [-1041.5, -98.5], L: 5.7, h: [2.9, 4.2], ring: [[-1049.7, -106.8], [-1050.4, -109.7], [-1045.5, -110.6], [-1041.5, -98.5], [-1047, -97.1]] },
  705781825: { a: [-1042.1, -100.3], b: [-1034.8, -102.6], L: 7.7, h: [10.8, 13], ring: [[-1045.5, -110.6], [-1046.2, -113.6], [-1036.3, -115.1], [-1034.8, -102.6], [-1042.1, -100.3]] },
  705781834: { a: [-1018, -99.7], b: [-1031.4, -94.4], L: 14.4, h: [12.2, 15.7], ring: [[-1029.1, -87.4], [-1031.4, -94.4], [-1018, -99.7], [-1014.8, -91.9]] },
  705781837: { a: [-1068.9, -81], b: [-1088.9, -74.2], L: 21.1, h: [3.7, 8], ring: [[-1087.2, -71.5], [-1088.9, -74.2], [-1068.9, -81], [-1066.7, -73.5], [-1061.6, -60.3], [-1064.7, -58.9], [-1070.9, -72.5]] },
  705781838: { a: [-1061.9, -83.3], b: [-1068.9, -81], L: 7.4, h: [2.7, 5.2], ring: [[-1068.9, -81], [-1061.9, -83.3], [-1059.5, -76.5], [-1055, -63.2], [-1061.6, -60.3], [-1066.7, -73.5]] },
  705781839: { a: [-1055.4, -85.6], b: [-1061.9, -83.3], L: 6.9, h: [3, 4], ring: [[-1061.9, -83.3], [-1055.4, -85.6], [-1051.4, -76.4], [-1059.5, -76.5]] },
  705781840: { a: [-1046.6, -88.9], b: [-1055.4, -85.6], L: 9.4, h: [3.5, 4.5], ring: [[-1055.4, -85.6], [-1046.6, -88.9], [-1041.7, -76.2], [-1051.4, -76.4]] },
  705781841: { a: [-1039.4, -91.5], b: [-1046.6, -88.9], L: 7.7, h: [3.1, 4.3], ring: [[-1046.6, -88.9], [-1039.4, -91.5], [-1033.9, -76.5], [-1041.7, -76.2]] },
  705781842: { a: [-1031.4, -94.4], b: [-1039.4, -91.5], L: 8.5, h: [3, 13.5], ring: [[-1039.4, -91.5], [-1031.4, -94.4], [-1029.1, -87.4], [-1025.4, -76.7], [-1033.9, -76.5]] },
};

function build(cb: CB) {
  const wf = { c: '#f4f4f1', w: 0.08 };
  const rw = (s: number, y0 = 1.0, w = 1.1, frame: Opening['frame'] = wf): Opening => ({ kind: 'win', s, w, y0, h: 1.2, col: '#efefeb', frame, shutter: 0.8 });
  const lv = (s: number, col: string, y0 = 1.0, w = 1.0, frame: Opening['frame'] = wf): Opening => ({ kind: 'win', s, w, y0, h: 1.2, col, fill: 'louvres', frame });
  const pd = (s: number, col = '#f4f4f1', frame: Opening['frame'] = wf, arch = 0): Opening => ({ kind: 'door', s, w: 0.9, y0: 0.05, h: 2.25, col, fill: 'panels', frame, ...(arch ? { arch } : {}) });
  const gd = (s: number, col = '#d9dbdc', frame: Opening['frame'] = wf): Opening => ({ kind: 'door', s, w: 0.9, y0: 0.05, h: 2.25, col, fill: 'iron', frame });
  const H = (id: number, o: Partial<Parameters<typeof house>[1]> & { openings: Opening[] }) => { const d = D[id]; return house(cb, { a: d.a, b: d.b, ring: d.ring, eave: d.h[0], wall: mats.plaster('#f6f6f3'), ...o }); };
  const L = (id: number) => D[id].L;
  const eave = (id: number, h: ReturnType<typeof house>) => tileEave(cb, h.F, L(id), h.g + D[id].h[0], '#c25b3c', 0.8, 0.35);
  const marble = { y: 0.6, c: '#8a8f94', stone: true }, gr = '#2f6a46', yel = '#e6c94a';
  { const l = L(705776600), yf = { c: yel, w: 0.3, p: 0.01 }; H(705776600, { parapet: 3.9, plinth: { y: 0.7, c: yel }, bands: [{ y0: 3.3, y1: 3.45, c: yel, p: 0.02 }], openings: [lv(l * 0.2, '#4a4f54', 1.0, 1.1, yf), pd(l * 0.48, '#3a3f44', wf, 0.15), lv(l * 0.8, '#4a4f54', 1.0, 1.4, yf)] }); }
  { const l = L(705781821); H(705781821, { parapet: 3.6, wall: checker('#6e6a2e', '#8f8a46'), wallUV: 0.6, plinth: marble, bands: [{ y0: 3.1, y1: 3.4, c: '#2f5a3a', p: 0.05 }], openings: [rw(l * 0.2, 1.0, 1.4), gd(l * 0.5, '#c9ccce'), rw(l * 0.8, 1.0, 1.2)] }); }
  { const l = L(705781823), h = H(705781823, { plinth: { y: 0.5, c: '#d9a49a', stone: true }, bands: [{ y0: 2.95, y1: 3.1, c: '#b8322a', p: 0.02 }, ...[0.3, 0.82].map((f) => ({ y0: 0.6, y1: 2.6, c: '#9a5a3a', s0: l * f - 0.75, s1: l * f + 0.75, p: 0.01, mat: mats.tiles('#9a5a3a', 0.15) }))], openings: [lv(l * 0.3, gr, 1.0, 1.0), lv(l * 0.82, gr, 1.0, 0.8)] });
    eave(705781823, h); }
  for (const id of [705781824]) { const l = L(id), h = H(id, { wall: mats.azulejo('#2f4f9f', '#c08a2c'), wallUV: 0.25, base: { y: 0.6, m: checker('#1e1f21', '#f2f2ee'), uv: 0.5 }, openings: [gd(l * 0.18, '#e8e8e4'), rw(l * 0.68, 1.0, 1.1)] }); eave(id, h); }
  { const l = L(705781825), h = H(705781825, { plinth: marble, openings: [{ kind: 'door', s: l * 0.15, w: 0.9, y0: 0.05, h: 2.4, col: '#1e1f21', fill: 'glass', cols: 1, rows: 3, frame: wf }, rw(l * 0.45, 0.8, 0.9), { kind: 'door2', s: l * 0.8, w: 1.4, y0: 0.05, h: 2.4, col: '#1e1f21', fill: 'glass', cols: 2, rows: 2, frame: wf },
      ...[3.3, 6.2].flatMap((y): Opening[] => [{ kind: 'french', s: l * 0.35, w: 1.0, y0: y, h: 2.1, col: '#1e1f21', fill: 'glass', frame: wf }, { kind: 'french', s: l * 0.75, w: 1.0, y0: y, h: 2.1, col: '#1e1f21', fill: 'glass', frame: wf }])],
    balconies: [3.25, 6.15].map((y) => ({ s0: 0.4, s1: l - 0.4, y, d: 0.8, rail: '#1e1f21', edge: yel })) });
    for (const s of [0, l - 0.3]) cb.box(paintMat(yel, 0.7, 0), h.F, s, s + 0.3, 0, 0.05, h.g + 3.0, h.g + D[705781825].h[0]); }
  { const l = L(705781834), fl = [3.0, 5.9, 8.8].filter((y) => y < D[705781834].h[0] - 1.5);
    const h = H(705781834, { base: { y: 3.0, m: mats.tiles('#8f8a86', 0.6) }, openings: [{ kind: 'door2', s: l * 0.2, w: 2.4, y0: 0.05, h: 2.3, col: '#d9dbdc', fill: 'alu', shutter: 1, frame: 'none' }, { kind: 'door', s: l * 0.5, w: 1.0, y0: 0.05, h: 2.4, col: '#3a3d40', fill: 'glass', frame: 'none' }, { kind: 'door2', s: l * 0.75, w: 2.0, y0: 0.05, h: 2.3, col: '#d9dbdc', fill: 'alu', shutter: 1, frame: 'none' },
      ...fl.flatMap((y): Opening[] => [{ kind: 'french', s: l * 0.25, w: 2.0, y0: y + 0.3, h: 2.1, col: '#2c3136', fill: 'glass', frame: 'none' }, { kind: 'french', s: l * 0.75, w: 2.0, y0: y + 0.3, h: 2.1, col: '#2c3136', fill: 'glass', frame: 'none' }])],
      balconies: fl.map((y) => ({ s0: 0, s1: l, y: y + 0.25, d: 1.2, glass: true, edge: '#5f646a' })) });
    void h; }
  { const l = L(705781837), yf = { c: '#e6c26a', w: 0.18, p: 0.02 }; H(705781837, { base: { y: 0.6, m: mats.tiles('#c26a3a', 0.2) }, bands: [{ y0: 2.9, y1: 3.0, c: '#e6c26a', p: 0.02 }],
    openings: [lv(l * 0.12, gr, 1.0, 1.1, yf), { kind: 'win', s: l * 0.33, w: 0.25, y0: 0.3, h: 2.2, col: '#bfe0c8', fill: 'glass', cols: 1, rows: 8, frame: wf }, pd(l * 0.42, '#f4f4f1', wf, 0.3), lv(l * 0.7, gr, 1.0, 1.2, yf), lv(l * 0.12, gr, 3.8, 1.1, yf)] }); }
  { const l = L(705781838), h = H(705781838, { base: { y: 0.8, m: mats.tiles('#2f6a46', 0.15) }, openings: [lv(l * 0.3, gr, 1.0, 0.9), gd(l * 0.75, '#f4f4f1')] }); eave(705781838, h); }
  { const l = L(705781839), h = H(705781839, { wall: mats.weathered('#ece2c0'), plinth: { y: 0.5, c: '#5a7a4a' }, openings: [rw(l * 0.2, 1.0, 0.8), gd(l * 0.45, '#efefeb'), rw(l * 0.75, 1.0, 0.9)] }); eave(705781839, h); }
  { const l = L(705781840), rf = { c: '#b8322a', w: 0.1 }, h = H(705781840, { wall: mats.weathered('#f2f0ea'), base: { y: 1.0, m: checker('#2f5fb0', '#e8eef6'), uv: 0.6 }, openings: [{ kind: 'win', s: l * 0.22, w: 0.9, y0: 1.0, h: 1.1, col: '#f4f4f1', fill: 'glass', cols: 2, rows: 2, frame: rf }, gd(l * 0.45, '#d9dbdc'), { kind: 'win', s: l * 0.68, w: 0.9, y0: 1.0, h: 1.1, col: '#f4f4f1', fill: 'glass', cols: 2, rows: 2, frame: rf }, pd(l * 0.92, '#d9dbdc')] }); eave(705781840, h); }
  { const l = L(705781841), yf = { c: '#e6c26a', w: 0.14, p: 0.02 }, h = H(705781841, { wall: mats.weathered('#f2f0ea'), plinth: { y: 0.4, c: '#d9d4c8' }, openings: [gd(l * 0.1, '#3a2c24'), pd(l * 0.3, '#8a5a32', yf), rw(l * 0.55, 1.0, 0.8, yf), gd(l * 0.75, '#f4f4f1', yf), rw(l * 0.95, 1.0, 0.7, yf)] }); eave(705781841, h); }
  { const l = L(705781842), h = H(705781842, { plinth: { y: 0.5, c: yel }, openings: [lv(l * 0.25, '#5a3a28', 1.0, 0.9), pd(l * 0.55, '#f4f4f1'), lv(l * 0.85, '#5a3a28', 1.0, 0.7)] }); eave(705781842, h); }
}

const mod: RefModule = {
  name: 'galeirao-gl1',
  ids: [705776600, 705781821, 705781823, 705781824, 705781825, 705781834, 705781837, 705781838, 705781839, 705781840, 705781841, 705781842],
  build,
};
export default mod;
