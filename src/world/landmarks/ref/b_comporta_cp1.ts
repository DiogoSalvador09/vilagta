// Rua da Comporta (x -1000 .. -1075, z -83 .. -190), from Diogo's Street View shots (data/refs/sv, 2026-05; reference
// only). Openings placed by order and proportion along each photographed front.
//  - 705776543: cream, two storeys, roller windows in grey frames.    - 705776544: white over a grey stone dado, an ochre
//    band: a grey door, a louvred window in an ochre frame, a white glazed door.
//  - 705776553: mint green below (two grilled doors, a roller window), white above with a blue panel and an iron balcony.
//  - 705776554 / 705776555 / 705776557: cream two-storey houses on stone-slip plinths, grilled doors, roller windows.
//  - 705776559: white over a terracotta tile dado, salmon lines: roller windows, a white door.
//  - 705776560: faced in pale square tiles over a marble plinth: a grilled door and grilled windows.
//  - 705776561: white with a blue door surround, blue plinth and window frames under a tile eave.
//  - 705776562: an old flaking wall with a white grilled door; the orange house beside it with a brown-shuttered window.
//  - 705776595: white, two storeys, a panel of red breeze blocks, an iron balcony, a stone-slip plinth.
//  - 705776596: white on a marble plinth: a louvred window and an arched porch.     - 705776597: peach with an arcade
//    over the porch behind an iron railing on a stone wall.
//  - 705781828: grey and black checkerboard tiles: a grilled door, a roller window.     - 705781829 / 705781830: white
//    cottages on dark plinths under tile eaves: a white door, a window.
//  - 705781831: white trimmed in ochre (plinth, pilasters): a roller window in a yellow frame, the white garage doors of
//    nº 23 under three small windows.
import type { CB, P } from './kit';
import type { RefModule } from './index';
import { house, mats, type Opening } from './facade';
import { paintMat } from './kit';
import { checker, tileEave , tilesAt } from './en125Kit';

type F = { a: P; b: P; L: number; h: number[]; ring: P[] };
const D: Record<number, F> = {
  705776543: { a: [-1004.6, -91.4], b: [-1001.1, -83.5], L: 8.6, h: [6.2, 7.1], ring: [[-1001.1, -83.5], [-1004.6, -91.4], [-995.8, -94.7], [-992.9, -86.9]] },
  705776544: { a: [-1009.2, -103.1], b: [-1004.6, -91.4], L: 12.6, h: [3.2, 6], ring: [[-1004.6, -91.4], [-1009.2, -103.1], [-993.6, -109.8], [-988.1, -97.7]] },
  705776553: { a: [-1041.2, -183.2], b: [-1038.1, -174.7], L: 9.0, h: [6.1, 8.9], ring: [[-1031.3, -186.7], [-1029.7, -183.4], [-1026.5, -184.1], [-1024.8, -179.6], [-1038.1, -174.7], [-1041.2, -183.2]] },
  705776554: { a: [-1037.9, -174.8], b: [-1034.5, -166.2], L: 9.2, h: [5.4, 8.7], ring: [[-1023, -180.3], [-1019.6, -171.6], [-1034.5, -166.2], [-1037.9, -174.8]] },
  705776555: { a: [-1034.5, -166.2], b: [-1032.3, -161], L: 5.6, h: [6.9, 8.6], ring: [[-1021.2, -171], [-1019.3, -165.9], [-1019.2, -166], [-1032.3, -161], [-1034.5, -166.2]] },
  705776557: { a: [-1032.1, -161.1], b: [-1029.2, -153.6], L: 8.0, h: [5.8, 8.7], ring: [[-1019.2, -166], [-1018.6, -164.7], [-1015.8, -158.8], [-1022.1, -156.3], [-1029.2, -153.6], [-1032.1, -161.1]] },
  705776559: { a: [-1026.8, -142.9], b: [-1022.8, -133], L: 10.7, h: [2.8, 4.1], ring: [[-1018, -146.4], [-1013.9, -148.1], [-1010.8, -138.5], [-1022.8, -133], [-1026.8, -142.9]] },
  705776560: { a: [-1022, -133.4], b: [-1018.9, -126], L: 8.0, h: [3.3, 11.7], ring: [[-1010.8, -138.5], [-1007.3, -129.6], [-1018.9, -126], [-1022, -133.4]] },
  705776561: { a: [-1018.4, -126.1], b: [-1015.2, -118.4], L: 8.3, h: [3.7, 5], ring: [[-1007.3, -129.6], [-1004.2, -122.3], [-1006.6, -121.4], [-1015.2, -118.4], [-1018.4, -126.1]] },
  705776562: { a: [-1016.6, -118], b: [-1009.2, -103.1], L: 16.6, h: [2.7, 5], ring: [[-1006.6, -121.4], [-1003.5, -114.8], [-991.4, -119.8], [-989.3, -113.7], [-988.8, -112.3], [-993.6, -109.8], [-1009.2, -103.1], [-1016.6, -118]] },
  705776595: { a: [-1051.9, -188.7], b: [-1073, -180.2], L: 22.7, h: [3.4, 8.4], ring: [[-1047.7, -177.3], [-1069.1, -170], [-1073, -180.2], [-1051.9, -188.7]] },
  705776596: { a: [-1043.9, -168.5], b: [-1047.7, -177.3], L: 9.6, h: [2.8, 6.1], ring: [[-1047.7, -177.3], [-1043.9, -168.5], [-1065.4, -160.6], [-1066, -162.1], [-1069.1, -170]] },
  705776597: { a: [-1037.1, -151.2], b: [-1043.9, -168.5], L: 18.6, h: [2.8, 6.9], ring: [[-1043.9, -168.5], [-1037.1, -151.2], [-1040.2, -149.9], [-1058.4, -142.1], [-1065.4, -160.6]] },
  705781828: { a: [-1032.6, -103.7], b: [-1020.5, -108], L: 12.8, h: [3.2, 6.1], ring: [[-1023.7, -115.1], [-1020.5, -108], [-1032.6, -103.7], [-1033.3, -111.7]] },
  705781829: { a: [-1023.7, -115.1], b: [-1025.6, -119.4], L: 4.7, h: [3, 6], ring: [[-1033.3, -111.7], [-1034, -116.2], [-1025.6, -119.4], [-1023.7, -115.1]] },
  705781830: { a: [-1024.9, -119.7], b: [-1028.2, -127.5], L: 8.5, h: [3.7, 12.8], ring: [[-1034, -116.2], [-1034.9, -125.4], [-1028.2, -127.5], [-1024.9, -119.7]] },
  705781831: { a: [-1028.2, -127.5], b: [-1038.2, -150.7], L: 25.3, h: [3.2, 9.6], ring: [[-1028.2, -127.5], [-1034.9, -125.4], [-1037, -124.3], [-1038.9, -124.8], [-1040.2, -149.9], [-1038.2, -150.7]] },
};

function build(cb: CB) {
  const wf = { c: '#f4f4f1', w: 0.08 };
  const rw = (s: number, y0 = 1.0, w = 1.1, frame: Opening['frame'] = wf): Opening => ({ kind: 'win', s, w, y0, h: 1.2, col: '#efefeb', frame, shutter: 0.8 });
  const gd = (s: number, col = '#d9dbdc', frame: Opening['frame'] = wf): Opening => ({ kind: 'door', s, w: 0.9, y0: 0.05, h: 2.3, col, fill: 'bars', frame });
  const pd = (s: number, col = '#f4f4f1', frame: Opening['frame'] = wf): Opening => ({ kind: 'door', s, w: 0.9, y0: 0.05, h: 2.25, col, fill: 'panels', frame });
  const H = (id: number, o: Partial<Parameters<typeof house>[1]> & { openings: Opening[] }) => { const d = D[id]; return house(cb, { a: d.a, b: d.b, ring: d.ring, eave: d.h[0], wall: mats.plaster('#f6f6f3'), ...o }); };
  const L = (id: number) => D[id].L;
  const cream = mats.plaster('#f1e6c8'), slip = { y: 0.6, c: '#d6cdbb', stone: true }, marble = { y: 0.6, c: '#5f646a', stone: true };
  const eave = (id: number, h: ReturnType<typeof house>) => tileEave(cb, h.F, L(id), h.g + D[id].h[0], '#c25b3c', 0.7, 0.3);
  { const l = L(705776543); H(705776543, { wall: cream, plinth: slip, openings: [rw(l * 0.25, 1.0, 1.1, { c: '#8a8f94', w: 0.1 }), rw(l * 0.7, 1.0, 1.1, { c: '#8a8f94', w: 0.1 }), rw(l * 0.25, 3.9), rw(l * 0.7, 3.9)] }); }
  { const of = { c: '#e0a24a', w: 0.16, p: 0.02 };
    H(705776544, { base: { y: 0.9, m: mats.plaster('#a9a6a0') }, bands: [{ y0: 2.9, y1: 3.05, c: '#e0a24a', p: 0.02 }], openings: [gd(2.0, '#9a9ea2'), { kind: 'win', s: 6.4, w: 1.0, y0: 1.0, h: 1.2, col: '#f4f4f1', fill: 'louvres', frame: of }, { kind: 'door', s: 9.0, w: 0.85, y0: 0.05, h: 2.3, col: '#f4f4f1', fill: 'panels', frame: of }] }); }
  { const l = L(705776553), h = H(705776553, { base: { y: 3.0, m: mats.plaster('#8fd8b8') }, plinth: { y: 0.4, c: '#2f8a5a' },
      openings: [gd(l * 0.15, '#e8e8e4'), rw(l * 0.5, 1.0, 1.1), gd(l * 0.8, '#e8e8e4'), rw(l * 0.15, 3.9, 1.1), rw(l * 0.5, 3.9, 1.1), rw(l * 0.85, 3.9, 1.1)],
      balconies: [{ s0: 0, s1: l * 0.3, y: 3.1, d: 0.7, rail: '#1e1f21', edge: '#3a5ad0' }] });
    for (const [a, b] of [[0.38, 0.43], [0.57, 0.62]]) cb.box(paintMat('#3f62d0', 0.7, 0), h.F, l * a, l * b, 0, 0.015, h.g + 3.0, h.g + 6.0); }
  for (const id of [705776554, 705776555, 705776557]) { const l = L(id), n = Math.max(1, Math.round(l / 3)), fr = Array.from({ length: n + 1 }, (_, k) => (k + 0.5) / (n + 1));
    H(id, { wall: cream, plinth: slip, openings: [...fr.map((f, k) => (k === Math.floor(n / 2) ? gd(l * f, '#e8e8e4') : rw(l * f))), ...fr.map((f) => rw(l * f, 3.9))] }); }
  { const l = L(705776559); H(705776559, { base: { y: 1.0, m: tilesAt('#c06a3e', 0.25) }, bands: [{ y0: 2.4, y1: 2.5, c: '#e39a82', p: 0.01 }, { y0: 2.75, y1: 2.85, c: '#e39a82', p: 0.01 }], openings: [rw(l * 0.15), rw(l * 0.4), pd(l * 0.6), rw(l * 0.85)] }); }
  { const l = L(705776560); H(705776560, { wall: tilesAt('#e4e2dc', 0.3), plinth: marble, openings: [gd(l * 0.15, '#d9dbdc'), { kind: 'win', s: l * 0.45, w: 1.3, y0: 0.6, h: 1.6, col: '#efefeb', fill: 'bars', frame: wf }, { kind: 'win', s: l * 0.72, w: 1.3, y0: 0.6, h: 1.6, col: '#efefeb', fill: 'bars', frame: wf }] }); }
  { const bl = { c: '#3f62d0', w: 0.2, p: 0.03 }, h = H(705776561, { plinth: { y: 0.45, c: '#3f62d0' }, openings: [rw(1.6, 1.0, 1.1, bl), gd(4.0, '#c9ccce', bl), rw(6.6, 1.0, 1.0, { c: '#d8cdb5', w: 0.12 })] }); eave(705776561, h); }
  { const h = H(705776562, { wall: mats.weathered('#e6e0d2'), bands: [{ y0: 0, y1: 2.7, c: '#e9a36a', s0: 0, s1: 3.6 }], openings: [{ kind: 'win', s: 1.6, w: 1.2, y0: 0.9, h: 1.5, col: '#7a4a2e', fill: 'panels', frame: { c: '#e08a4a', w: 0.2 } }, gd(13.4, '#e8e8e4')] }); void h; }
  { const l = L(705776595), h = H(705776595, { plinth: { y: 0.6, c: '#e8e4dc', stone: true }, openings: [rw(l * 0.15, 1.0, 0.6), { kind: 'french', s: l * 0.25, w: 1.0, y0: 3.3, h: 2.0, col: '#efefeb', frame: wf, shutter: 0.5 }, rw(l * 0.7, 3.9)], balconies: [{ s0: l * 0.21, s1: l * 0.29, y: 3.25, d: 0.5, rail: '#1e1f21', edge: '#d8664a' }] });
    cb.box(tilesAt('#a8402c', 0.15), h.F, l * 0.38, l * 0.5, 0, 0.03, h.g + 0.9, h.g + 2.3); }
  { const l = L(705776596); H(705776596, { plinth: marble, openings: [{ kind: 'win', s: l * 0.2, w: 1.3, y0: 0.9, h: 1.4, col: '#f4f4f1', fill: 'louvres', frame: { c: '#5f646a', w: 0.1 } }, { kind: 'door2', s: l * 0.65, w: 2.6, y0: 0.05, h: 2.6, col: '#f4f4f1', fill: 'panels', frame: 'none', arch: 0.6, depth: 1.5 }] }); }
  { const l = L(705776597); H(705776597, { wall: mats.plaster('#ecc5aa'), plinth: { y: 0.5, c: '#b9a48a', stone: true }, openings: [{ kind: 'door2', s: l * 0.35, w: 4.0, y0: 0.05, h: 2.6, col: '#3a3d40', fill: 'glass', frame: 'none', arch: 0.6, depth: 1.6 }, { kind: 'door2', s: l * 0.62, w: 2.6, y0: 0.05, h: 2.6, col: '#3a3d40', fill: 'glass', frame: 'none', arch: 0.6, depth: 1.6 }, rw(l * 0.85, 1.0, 1.1)] }); }
  { const l = L(705781828); H(705781828, { wall: mats.plaster('#f4f4f1'), base: { y: 2.7, m: checker('#3e3640', '#6a6270'), uv: 0.6 }, plinth: marble, openings: [gd(l * 0.15, '#d9dbdc'), rw(l * 0.45, 1.0, 1.1)] }); }
  for (const id of [705781829, 705781830]) { const l = L(id), h = H(id, { plinth: marble, openings: [pd(l * 0.3), rw(l * 0.75, 1.0, 1.0, { c: '#5f9fd0', w: 0.08 })] }); eave(id, h); }
  { const l = L(705781831), y = { c: '#e0b04a', w: 0.2, p: 0.03 }, h = H(705781831, { plinth: { y: 0.6, c: '#e0b04a' }, openings: [rw(l * 0.1, 1.0, 1.1, y), { kind: 'door2', s: l * 0.45, w: 2.6, y0: 0.05, h: 2.4, col: '#f4f4f1', fill: 'panels', frame: wf }, ...[-0.6, 0, 0.6].map((d): Opening => ({ kind: 'win', s: l * 0.45 + d, w: 0.35, y0: 2.75, h: 0.35, col: '#2c3136', fill: 'glass', frame: 'none' }))] });
    for (const s of [l * 0.22, l * 0.7]) cb.box(paintMat('#e0b04a', 0.7, 0), h.F, s, s + 0.25, 0, 0.05, h.g, h.g + D[705781831].h[0]); eave(705781831, h); }
}

const mod: RefModule = {
  name: 'comporta-cp1',
  ids: [705776543, 705776544, 705776553, 705776554, 705776555, 705776557, 705776559, 705776560, 705776561, 705776562, 705776595, 705776596, 705776597, 705781828, 705781829, 705781830, 705781831],
  build,
};
export default mod;
