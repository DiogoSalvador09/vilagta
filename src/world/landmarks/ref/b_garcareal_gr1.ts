// Rua da Garça Real (x -1076 .. -1237, z -84 .. -161), from Diogo's Street View shots (data/refs/sv, 2026-05;
// reference only). Openings placed by order and proportion along each photographed front.
//  - 705776593 / 705776594: old cottages, the whitewash flaking to mint green: green-framed windows, a green door, the
//    gate piers.      - 705776599: ochre with brown-orange surrounds under a tile eave: windows, a white door (nº 16).
//  - 705781852: faced in beige diamond tiles: a grilled window, a grilled door, a white door.
//  - 705781853: a yellow block, green railed curved balconies, its entrance.
//  - 705781854 / 705781855: cream with white panels round the openings over a marble plinth (nº 26).
//  - 705781856: white, two storeys: a white roller garage, a white door, a window with brown shutters over a dado of
//    brick slips; balustrade balconies.      - 705781857: brown mosaic tiles below (a roller window, a green glazed door),
//    a balcony with a white rail upstairs.      - 705781858: beige with ochre frames: louvred windows, a glazed door.
//  - 705781859 / 705781861 / 705781862: cream walls with roller and white panel garage doors.
//  - 705781860: grey, modern: dark louvred windows, a white door, a black garage door, a tile string course, a glass
//    balcony.      - 705781885: a narrow white block with yellow balcony fronts.
import type { CB, P } from './kit';
import type { RefModule } from './index';
import { house, mats, type Opening } from './facade';
import { checker, tileEave , tilesAt, sign, panel } from './en125Kit';
import { paintMat } from './kit';

type F = { a: P; b: P; L: number; h: number[]; ring: P[] };
const D: Record<number, F> = {
  705776593: { a: [-1220.6, -148.6], b: [-1212.9, -143.1], L: 9.5, h: [2.8, 3.4], ring: [[-1212.9, -143.1], [-1220.6, -148.6], [-1216.8, -167.4], [-1205.8, -173.8]] },
  705776594: { a: [-1237.1, -161], b: [-1220.6, -148.6], L: 20.6, h: [2.4, 3.7], ring: [[-1220.6, -148.6], [-1237.1, -161], [-1216.8, -167.4]] },
  705776599: { a: [-1090.6, -84.3], b: [-1076.6, -88.4], L: 14.6, h: [2.9, 4.3], ring: [[-1082.5, -103.7], [-1076.6, -88.4], [-1090.6, -84.3], [-1090.6, -84.3], [-1090.5, -97.1], [-1089.1, -97.1], [-1088.3, -103.7]] },
  705781852: { a: [-1186.7, -127.4], b: [-1175.4, -122.3], L: 12.4, h: [6.4, 8.9], ring: [[-1170.1, -130.4], [-1175.4, -122.3], [-1186.7, -127.4], [-1187.9, -133.9], [-1173.9, -139.4]] },
  705781853: { a: [-1166.9, -114.6], b: [-1158, -113.6], L: 9.0, h: [11.4, 13.7], ring: [[-1170.1, -130.4], [-1156.5, -130.4], [-1158, -113.6], [-1166.9, -114.6], [-1176.4, -120.6]] },
  705781854: { a: [-1157.9, -114.8], b: [-1150.2, -114.1], L: 7.7, h: [3.1, 6.5], ring: [[-1156.5, -130.4], [-1152.9, -130.4], [-1148.4, -130], [-1150.2, -114.1], [-1157.9, -114.8]] },
  705781855: { a: [-1150.2, -113.8], b: [-1142.4, -113], L: 7.8, h: [3.8, 5.4], ring: [[-1148.4, -130], [-1141.1, -129.3], [-1142.4, -113], [-1150.2, -113.8]] },
  705781856: { a: [-1142.4, -112.1], b: [-1133.9, -111], L: 8.6, h: [5.2, 7.8], ring: [[-1141.1, -129.3], [-1140.2, -127.4], [-1132.2, -126.2], [-1133.9, -111], [-1142.4, -112.1]] },
  705781857: { a: [-1133.9, -111], b: [-1126, -109.9], L: 8.0, h: [6.1, 9.1], ring: [[-1132.2, -126.2], [-1128.8, -125.8], [-1129.7, -121.7], [-1124.3, -121.3], [-1126, -109.9], [-1133.9, -111]] },
  705781858: { a: [-1125.8, -111.6], b: [-1116.8, -110.4], L: 9.1, h: [3.4, 4.7], ring: [[-1124, -122.9], [-1116, -122.5], [-1116.8, -110.4], [-1125.8, -111.6]] },
  705781859: { a: [-1151.2, -88.7], b: [-1149.5, -103.9], L: 15.3, h: [3, 5.1], ring: [[-1151.2, -88.7], [-1159.7, -89.6], [-1157.3, -104.5], [-1149.5, -103.9]] },
  705781860: { a: [-1157.3, -104.5], b: [-1165.6, -105.2], L: 8.3, h: [6.1, 8.9], ring: [[-1159.7, -89.6], [-1167.4, -89.9], [-1165.6, -105.2], [-1157.3, -104.5]] },
  705781862: { a: [-1183.4, -108.5], b: [-1182, -90.6], L: 18.0, h: [6.1, 8.1], ring: [[-1175.2, -90.7], [-1182, -90.6], [-1183.4, -108.5], [-1173.8, -106.4]] },
  705781885: { a: [-1131.3, -102.9], b: [-1138.2, -103.6], L: 6.9, h: [13.8, 14.5], ring: [[-1138.2, -103.6], [-1131.3, -102.9], [-1132.2, -95.8], [-1139.1, -96.8]] },
};

function build(cb: CB) {
  const wf = { c: '#f4f4f1', w: 0.08 };
  const rw = (s: number, y0 = 1.0, w = 1.1, frame: Opening['frame'] = wf): Opening => ({ kind: 'win', s, w, y0, h: 1.2, col: '#efefeb', frame, shutter: 0.8 });
  const lv = (s: number, col: string, y0 = 1.0, w = 1.0, frame: Opening['frame'] = wf): Opening => ({ kind: 'win', s, w, y0, h: 1.2, col, fill: 'louvres', frame });
  const pd = (s: number, col = '#f4f4f1', frame: Opening['frame'] = wf): Opening => ({ kind: 'door', s, w: 0.9, y0: 0.05, h: 2.25, col, fill: 'panels', frame });
  const gar = (s: number, col = '#efefeb', w = 2.6): Opening => ({ kind: 'door2', s, w, y0: 0.05, h: 2.3, col, fill: 'alu', shutter: 1, frame: wf });
  const H = (id: number, o: Partial<Parameters<typeof house>[1]> & { openings: Opening[] }) => { const d = D[id]; return house(cb, { a: d.a, b: d.b, ring: d.ring, eave: d.h[0], wall: mats.plaster('#f6f6f3'), ...o }); };
  const L = (id: number) => D[id].L;
  const eave = (id: number, h: ReturnType<typeof house>) => tileEave(cb, h.F, L(id), h.g + D[id].h[0], '#c25b3c', 0.7, 0.3);
  const marble = { y: 0.6, c: '#8a8f94', stone: true }, cream = mats.plaster('#f1e6c4'), gr = '#2f6a46';
  const mint = mats.weathered('#cfe0cc');
  H(705776593, { wall: mint, plinth: { y: 0.4, c: '#c9c6bc' }, openings: [{ kind: 'win', s: 2.0, w: 1.0, y0: 1.0, h: 1.0, col: '#e8e4d8', fill: 'bars', frame: wf }, { kind: 'win', s: 4.0, w: 0.9, y0: 1.0, h: 0.9, col: gr, fill: 'glass', frame: { c: gr, w: 0.1 } }, pd(6.4, gr)] });
  { const l = L(705776594); H(705776594, { wall: mint, plinth: { y: 0.4, c: '#c9c6bc' }, openings: [pd(l * 0.3, '#e8e4d8'), { kind: 'win', s: l * 0.45, w: 0.8, y0: 1.0, h: 0.9, col: gr, fill: 'glass', frame: { c: gr, w: 0.1 } }, pd(l * 0.85, gr)] }); }
  // 705776599's west face (Street View pano r7_13 at (-1093.6, -88.2) looking 89, 9 Dec 2026): the Junta de Freguesia's
  // office: white over a yellow base, a glazed door, a window behind a green grille, the yellow sign; no extra volume or roof
  { const d = D[705776599], hw = house(cb, { a: [-1090.5, -97.1], b: [-1090.6, -84.3], ring: d.ring, eave: 3.4, parapet: 3.8, mass: false, roof: false,
      wall: mats.plaster('#f6f6f3'), base: { y: 0.35, m: mats.plaster('#e8c860') },
      openings: [{ kind: 'door', s: 7.4, w: 1.0, y0: 0.05, h: 2.3, col: '#b8bcbe', fill: 'glass', cols: 2, rows: 3, frame: { c: '#b8bcbe', w: 0.06 } },
        { kind: 'win', s: 10.2, w: 1.5, y0: 0.9, h: 1.2, col: '#d9dbdc', fill: 'louvres', frame: { c: '#2f6a46', w: 0.06 } }] });
    for (let q = 9.5; q < 10.95; q += 0.16) cb.box(paintMat('#2f6a46', 0.5, 0.4), hw.F, q, q + 0.03, 0.05, 0.08, hw.g + 0.9, hw.g + 2.1);
    sign(cb, hw.F, hw.g, 7.9, 2.55, 1.2, 0.5, panel('#e8c23a', [{ t: 'Gabinete de atendimento', c: '#3a2a10', s: 0.22 }], 512, 200), 0.04); }
  { const of = { c: '#c9774a', w: 0.25, p: 0.01 }, h = H(705776599, { wall: mats.plaster('#e2b98a'), plinth: { y: 0.4, c: '#c9774a' }, openings: [{ kind: 'win', s: 3.4, w: 1.0, y0: 1.0, h: 1.2, col: '#f4f4f1', fill: 'glass', cols: 2, rows: 2, frame: of }, pd(6.6, '#f4f4f1', of), { kind: 'win', s: 10.4, w: 1.0, y0: 1.0, h: 1.2, col: '#f4f4f1', fill: 'glass', cols: 2, rows: 2, frame: of }] }); eave(705776599, h); }
  { const l = L(705781852); H(705781852, { wall: checker('#dcc49c', '#c8a878'), wallUV: 0.35, /* tiled to the top in a two-tone check (Street View r5_12, r50_12) */ openings: [{ kind: 'win', s: l * 0.3, w: 1.0, y0: 1.0, h: 1.1, col: '#efefeb', fill: 'bars', frame: wf }, { kind: 'door', s: l * 0.5, w: 0.8, y0: 0.05, h: 2.2, col: '#efefeb', fill: 'bars', frame: wf }, pd(l * 0.9)] }); }
  // its west end (round 50 audit, pano (-1193.3, -121.9) looking 38): the same tiles, blank, the full height
  { const d = D[705781852]; house(cb, { a: [-1187.9, -133.9], b: [-1186.7, -127.4], ring: d.ring, mass: false, roof: false, eave: d.h[0], wall: checker('#dcc49c', '#c8a878'), wallUV: 0.35, openings: [] }); }
  { const l = L(705781853), fl = [1.0, 3.9, 6.8, 9.7]; H(705781853, { wall: mats.plaster('#f1dc9a'), plinth: { y: 0.8, c: '#b9a48a', stone: true }, openings: [{ kind: 'door', s: l * 0.45, w: 1.1, y0: 0.05, h: 2.4, col: '#efefeb', fill: 'glass', cols: 1, rows: 3, frame: wf }, rw(l * 0.15), rw(l * 0.8, 1.0, 1.5), ...fl.slice(1).flatMap((y) => [rw(l * 0.25, y), rw(l * 0.75, y, 1.5)])],
    balconies: [2.9, 5.8, 8.7].map((y) => ({ s0: 0, s1: l * 0.55, y, d: 1.1, rail: gr, edge: '#f1dc9a' })) }); }
  for (const id of [705781854, 705781855]) { const l = L(id), h = H(id, { wall: cream, plinth: marble, openings: id === 705781854 ? [rw(l * 0.18, 1.0, 1.0), pd(l * 0.45), rw(l * 0.78, 1.0, 1.1)] : [rw(l * 0.4, 1.0, 1.1)] });
    for (const o of (id === 705781854 ? [0.18, 0.45, 0.78] : [0.4])) cb.box(mats.plaster('#f6f6f3'), h.F, l * o - 0.8, l * o + 0.8, 0, 0.012, h.g + 0.6, h.g + 2.8); }
  { const l = L(705781856); H(705781856, { base: { y: 0.9, m: tilesAt('#9a5a3e', 0.15) }, openings: [gar(l * 0.2, '#f4f4f1', 1.8), pd(l * 0.42), { kind: 'win', s: l * 0.72, w: 1.0, y0: 1.0, h: 1.2, col: '#5a3a28', fill: 'louvres', frame: wf }, rw(l * 0.25, 3.8), { kind: 'french', s: l * 0.72, w: 1.0, y0: 3.25, h: 2.0, col: '#5a3a28', fill: 'louvres', frame: wf }],
    balconies: [{ s0: 0, s1: l * 0.4, y: 3.15, d: 0.7, rail: '#f2f2ee', edge: '#f2f2ee' }, { s0: l * 0.55, s1: l, y: 3.15, d: 0.7, rail: '#f2f2ee', edge: '#f2f2ee' }] }); }
  { const l = L(705781857); H(705781857, { base: { y: 3.0, m: checker('#8a5a2c', '#9e6a36'), uv: 0.6 }, plinth: marble, openings: [rw(l * 0.22, 1.0, 1.2), { kind: 'door', s: l * 0.52, w: 0.85, y0: 0.05, h: 2.3, col: gr, fill: 'glass', cols: 1, rows: 3, frame: wf }, rw(l * 0.8, 1.0, 1.0), rw(l * 0.4, 3.8, 1.2)],
    balconies: [{ s0: 0.2, s1: l - 0.2, y: 3.15, d: 0.9, rail: '#f2f2ee', edge: '#f2f2ee' }] }); }
  { const yf = { c: '#e0b84a', w: 0.14, p: 0.02 }, l = L(705781858); H(705781858, { wall: mats.plaster('#ece3d0'), plinth: { y: 0.4, c: '#e0b84a' }, openings: [   // (Street View pano r9_16, 9 Dec 2026: grille door, panel door, shuttered window, grille door; plain frames, a yellow base band)
    { kind: 'door', s: l * 0.12, w: 0.9, y0: 0.05, h: 2.2, col: '#d9dbdc', fill: 'bars', frame: { c: '#ece3d0', w: 0.08 } },
    { kind: 'door', s: l * 0.38, w: 0.9, y0: 0.05, h: 2.2, col: '#f4f4f1', fill: 'panels', frame: { c: '#ece3d0', w: 0.08 } },
    { kind: 'win', s: l * 0.62, w: 1.1, y0: 1.0, h: 1.2, col: '#f4f4f1', frame: { c: '#ece3d0', w: 0.08 }, shutter: 0.9 },
    { kind: 'door', s: l * 0.87, w: 0.9, y0: 0.05, h: 2.2, col: '#d9dbdc', fill: 'bars', frame: { c: '#ece3d0', w: 0.08 } }] }); void yf; }
  { const h = H(705781859, { parapet: D[705781859].h[0] + 0.4, wall: mats.plaster('#f1dc9a'), plinth: { y: 0.5, c: '#a9aaa6' }, openings: [gar(2.8, '#9a9ea2', 2.8)] }); void h; }
  for (const id of [705781862]) { const l = L(id); H(id, { wall: cream, plinth: { y: 0.5, c: '#d8d4c8', stone: true }, openings: [gar(l * 0.6, '#ecebe6', 2.4)] }); }
  { const l = L(705781860), dk = '#2c3136', h = H(705781860, { wall: mats.plaster('#b3b0a9'), openings: [lv(l * 0.15, dk, 1.0, 1.0), pd(l * 0.42), { kind: 'door2', s: l * 0.75, w: 2.6, y0: 0.05, h: 2.3, col: '#1e1f21', fill: 'panels', frame: wf }, lv(l * 0.15, dk, 3.9, 1.0), { kind: 'french', s: l * 0.55, w: 2.4, y0: 3.25, h: 2.1, col: dk, fill: 'louvres', frame: wf }],
    balconies: [{ s0: l * 0.3, s1: l * 0.8, y: 3.15, d: 0.6, glass: true }] });
    tileEave(cb, h.F, l, h.g + 2.8, '#c25b3c', 0.4, 0.15); }
  { const l = L(705781885), fl = [3.9, 6.8, 9.7, 12.6].filter((y) => y < D[705781885].h[0] - 1); H(705781885, { base: { y: 3.0, m: tilesAt('#c9bfae', 0.3) }, openings: [rw(l * 0.5, 1.0, 1.1), ...fl.map((y) => rw(l * 0.5, y, 1.0))],
    balconies: fl.map((y) => ({ s0: l * 0.2, s1: l * 0.8, y: y - 0.85, d: 0.8, glass: true, edge: '#f0c64a' })) }); }
}

const mod: RefModule = {
  name: 'garcareal-gr1',
  ids: [705776593, 705776594, 705776599, 705781852, 705781853, 705781854, 705781855, 705781856, 705781857, 705781858, 705781859, 705781860, 705781862, 705781885],
  build,
};
export default mod;
