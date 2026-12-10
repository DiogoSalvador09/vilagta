// Rua da Cegonha Branca, Rua dos Flamingos and Rua da Barquinha (the west bairro, x -1028 .. -1198), from Diogo's
// Street View shots (data/refs/sv, 2026-05; reference only). Each front is written as a short row of openings in the
// order the photo shows them (left to right), on its wall / dado / band colours:
//   w roller window, l louvred window (colour), d door (colour), g grilled door, G garage door, a arched porch bay,
//   upstairs the same after '|'.
import type { CB, P } from './kit';
import type { RefModule } from './index';
import { house, mats, type Opening } from './facade';
import { paintMat } from './kit';
import { tileEave, checker , tilesAt } from './en125Kit';

type F = { a: P; b: P; L: number; h: number[]; ring: P[] };
const D: Record<number, F> = {
  705784396: { a: [-1127.9, 6.8], b: [-1127.6, 15], L: 8.2, h: [3, 7.1], ring: [[-1119.7, 5.9], [-1119, 14.4], [-1127.6, 15], [-1127.9, 6.8]] },
  705784397: { a: [-1128.5, 15], b: [-1128.2, 22.2], L: 7.2, h: [6.4, 9.3], ring: [[-1119, 14.4], [-1116, 14.7], [-1115.5, 21.9], [-1117.4, 22], [-1128.2, 22.2], [-1128.5, 15]] },
  705784409: { a: [-1136, 22.4], b: [-1136.4, 14.8], L: 7.6, h: [3.1, 6.6], ring: [[-1136.4, 14.8], [-1136, 22.4], [-1149.7, 23.5], [-1149.7, 22.3], [-1150.1, 15.7]] },
  705784410: { a: [-1134.7, 36.8], b: [-1136, 22.4], L: 14.5, h: [3.6, 6.6], ring: [[-1136, 22.4], [-1134.7, 36.8], [-1144.4, 37.3], [-1145.3, 30.6], [-1149.7, 30.6], [-1149.7, 23.5]] },
  705784411: { a: [-1134.3, 44], b: [-1134.7, 36.8], L: 7.2, h: [3.6, 5.9], ring: [[-1134.7, 36.8], [-1134.3, 44], [-1144.4, 44.9], [-1145.3, 37.4]] },
  705784412: { a: [-1133.5, 52.2], b: [-1134.3, 44], L: 8.2, h: [3.5, 7.1], ring: [[-1134.3, 44], [-1133.5, 52.2], [-1144.3, 52.7], [-1144.4, 44.9]] },
  705784413: { a: [-1132.9, 59.8], b: [-1133.5, 52.2], L: 7.6, h: [6.5, 7.7], ring: [[-1133.5, 52.2], [-1132.9, 59.8], [-1144.1, 60.8], [-1144.3, 52.7]] },
  705784414: { a: [-1126.8, 37.4], b: [-1126.1, 49.9], L: 12.5, h: [6.3, 9.3], ring: [[-1113.4, 36.3], [-1112.3, 49.3], [-1126.1, 49.9], [-1126.8, 37.4]] },
  705784417: { a: [-1126.1, 49.9], b: [-1125.8, 59.1], L: 9.2, h: [4.6, 7.2], ring: [[-1112.3, 49.3], [-1107.8, 49], [-1107.3, 56.7], [-1125.8, 59.1], [-1126.1, 49.9]] },
  705781865: { a: [-1169.5, -73], b: [-1168.8, -65.3], L: 7.7, h: [2.9, 3.3], ring: [[-1159, -66.7], [-1168.8, -65.3], [-1169.5, -73], [-1158.8, -72.9]] },
  705781869: { a: [-1182, -90.6], b: [-1181.7, -84.1], L: 6.5, h: [2.4, 8.6], ring: [[-1171.9, -90.4], [-1171.4, -84.4], [-1181.7, -84.1], [-1182, -90.6], [-1175.2, -90.7]] },
  705781870: { a: [-1181.7, -84.1], b: [-1180.7, -70.2], L: 13.9, h: [6.2, 8.7], ring: [[-1171.4, -84.4], [-1170.6, -71.2], [-1180.7, -70.2], [-1181.7, -84.1]] },
  705781871: { a: [-1180.7, -70.2], b: [-1180, -62.7], L: 7.5, h: [2.9, 4.8], ring: [[-1170.6, -71.2], [-1169.9, -63.2], [-1180, -62.7], [-1180.7, -70.2]] },
  705781874: { a: [-1179.4, -58.1], b: [-1178.5, -52.2], L: 6.0, h: [5.6, 6.5], ring: [[-1169.6, -58.8], [-1168.9, -52.1], [-1178.5, -52.2], [-1179.4, -58.1]] },
  705781875: { a: [-1178.5, -52.2], b: [-1177.3, -44.6], L: 7.7, h: [3.7, 6], ring: [[-1168.9, -52.1], [-1168.3, -45], [-1177.3, -44.6], [-1178.5, -52.2]] },
  705781876: { a: [-1177.3, -44.6], b: [-1176.5, -35.7], L: 8.9, h: [5.9, 6.3], ring: [[-1168.3, -45], [-1167.4, -36.4], [-1176.5, -35.7], [-1177.3, -44.6]] },
  705781877: { a: [-1176.5, -35.7], b: [-1175.5, -26.6], L: 9.2, h: [3.1, 6], ring: [[-1167.4, -36.4], [-1166.6, -27.1], [-1175.5, -26.6], [-1176.5, -35.7]] },
  705776576: { a: [-1043.7, -200.8], b: [-1027.8, -207.4], L: 17.2, h: [3, 6.9], ring: [[-1027.8, -207.4], [-1043.7, -200.8], [-1056.3, -225.9], [-1038.5, -230.4]] },
  705781846: { a: [-1115.6, -163.7], b: [-1124.5, -159.6], L: 9.8, h: [6.2, 8.2], ring: [[-1109.8, -150.1], [-1118.8, -146.6], [-1124.5, -159.6], [-1115.6, -163.7]] },
  705781847: { a: [-1124.3, -159.1], b: [-1133.9, -155.2], L: 10.4, h: [5.9, 8.7], ring: [[-1118.8, -146.6], [-1128.5, -142.3], [-1133.9, -155.2], [-1124.3, -159.1]] },
  705781848: { a: [-1133.8, -155], b: [-1143, -151], L: 10.0, h: [6.1, 8.2], ring: [[-1128.5, -142.3], [-1126.9, -138.2], [-1136.2, -134.4], [-1143, -151], [-1133.8, -155]] },
  705781850: { a: [-1150.2, -148.6], b: [-1159.1, -144.4], L: 9.8, h: [3.2, 4.1], ring: [[-1141.1, -129.3], [-1148.4, -130], [-1152.9, -130.4], [-1159.1, -144.4], [-1150.2, -148.6]] },
  705781851: { a: [-1159.5, -145.5], b: [-1173.9, -139.4], L: 15.6, h: [8.2, 11.9], ring: [[-1152.9, -130.4], [-1156.5, -130.4], [-1170.1, -130.4], [-1173.9, -139.4], [-1159.5, -145.5]] },
};
type Spec = { wall: string; dado?: [number, string]; trim?: string; band?: string; row: string; up?: string; bal?: string; eave?: boolean; tiles?: [string, string]; stone?: boolean; flags?: string; parapet?: number; cornice?: boolean };
const S: Record<number, Spec> = {
  705784396: { wall: '#f0c6a6', trim: '#c9774a', dado: [0.3, '#e0a888'], row: 'g w', parapet: 0.9, cornice: true },   // a cornice parapet hides the roof (r9_4)
  705784397: { wall: '#f6f6f3', trim: '#e0a04a', dado: [0.8, '#bdb6aa'], row: 'l:#5a3a28 g G', up: 'w w', bal: '#e0a04a' },
  705784409: { wall: '#f6f6f3', trim: '#e6b84a', row: 'w:#2f6a46 d:#f4f4f1 l:#5a3a28 d:#a9824a', up: 'l:#2f6a46' },
  705784410: { wall: '#f6f6f3', trim: '#2f8a6a', dado: [0.6, '#2f8a6a'], row: 'G:#2f6a46 w l:#2f6a46 d:#f4f4f1', up: 'l:#2f6a46 l:#2f6a46' },
  705784411: { wall: '#ece3c8', row: 'G:#5a4a3a w g d:#4a6a3a', eave: true },
  705784412: { wall: '#f6f6f3', band: '#d9773e', dado: [0.8, '#d9773e'], row: 'w g', eave: true },
  705784413: { wall: '#f6f6f3', band: '#d9773e', dado: [0.8, '#d9773e'], row: 'd:#f4f4f1 w', up: 'w w', bal: '#1e1f21' },
  705784414: { wall: '#f6f6f3', tiles: ['#c8642a', '#d8743a'], row: 'd:#f4f4f1 w w', up: 'w' },
  // audit round 43 (pano (-1128.9, 52.9) looking 87; s from the north): the ground floor in irregular pinkish flagstone
  // under the cantilevered white upper floor, two white doors with transoms (nº 12), white louvred shutters
  705784417: { wall: '#f6f6f3', flags: '#d8bca8', row: 'd:#f4f4f1 d:#f4f4f1 l:#f4f4f1 l:#f4f4f1', up: 'w' },
  705781865: { wall: '#f1e6c8', row: 'w', eave: true },
  705781869: { wall: '#f6f6f3', trim: '#e0a04a', row: 'w' },
  705781870: { wall: '#f6f6f3', trim: '#e0a04a', row: 'w w' },
  705781871: { wall: '#f1e6c8', row: 'w l:#f4f4f1', eave: true },
  705781874: { wall: '#f4dc9c', dado: [0.9, '#9aa0a5'], row: 'c g:#5a3a28 w - -', up: 'w' },
  705781875: { wall: '#f1e6c8', dado: [0.9, '#a9acae'], row: 'd:#f4f4f1', eave: true },
  705781876: { wall: '#f6f6f3', band: '#2f5fc8', dado: [0.4, '#2f5fc8'], row: 'w l:#4a2e20', up: 'w' },
  705781877: { wall: '#f6f6f3', band: '#2f5fc8', dado: [0.4, '#2f5fc8'], row: 'l:#4a2e20 d:#4a2e20' },
  705776576: { wall: '#f1d78a', row: 'a a w', up: 'l:#f4f4f1 l:#f4f4f1', eave: true },
  705781846: { wall: '#f6f6f3', dado: [0.8, '#5f646a'], row: 'w g w g d:#3a2a24', up: 'l:#5a3a28 l:#5a3a28 l:#5a3a28', bal: '#f2f2ee' },
  705781847: { wall: '#f6f6f3', row: 'a a', up: 'a a' },
  705781848: { wall: '#f6f6f3', stone: true, row: 'a a', up: 'a a' },
  705781850: { wall: '#f1e0b0', row: 'l:#2f6a46 d:#2f6a46', eave: true },
  705781851: { wall: '#f6f6f3', dado: [0.6, '#5f646a'], row: 'w d:#d9dbdc w', up: 'w w', bal: '#1e1f21' },
};

function build(cb: CB) {
  for (const [k, s] of Object.entries(S)) {
    const d = D[+k]; if (!d) continue;
    const l = d.L, eave = d.h[0], tf = s.trim ? { c: s.trim, w: 0.14, p: 0.02 } : { c: '#f4f4f1', w: 0.08 };
    const parse = (row: string, y0: number): Opening[] => { const t = row.split(' ').filter(Boolean); return t.map((tok, i) => {
      const [c, col] = tok.split(':'), s0 = (i + 0.5) * l / t.length;
      if (c === 'w') return { kind: 'win', s: s0, w: 1.1, y0: y0 + 1.0, h: 1.2, col: '#efefeb', frame: tf, shutter: 0.8 } as Opening;
      if (c === 'l') return { kind: 'win', s: s0, w: 1.0, y0: y0 + 1.0, h: 1.2, col: col ?? '#f4f4f1', fill: 'louvres', frame: tf } as Opening;
      if (c === 'd') return { kind: 'door', s: s0, w: 0.85, y0: y0 + 0.05, h: 2.25, col: col ?? '#f4f4f1', fill: 'glass', cols: 1, rows: 3, frame: tf } as Opening;
      if (c === 'g') return { kind: 'door', s: s0, w: 0.9, y0: y0 + 0.05, h: 2.25, col: col ?? '#d9dbdc', fill: 'bars', frame: tf } as Opening;
      if (c === 'G') return { kind: 'door2', s: s0, w: Math.min(2.6, l / t.length - 0.3), y0: y0 + 0.05, h: 2.3, col: col ?? '#f4f4f1', fill: 'panels', frame: tf } as Opening;
      return { kind: 'door2', s: s0, w: Math.min(3.0, l / t.length - 0.5), y0: y0 + 0.05, h: 2.5, col: '#f2f1ec', fill: 'plain', frame: 'none', arch: 0.8, depth: 1.5 } as Opening; }); };
    const two = !!s.up && eave > 5;
    const h = house(cb, {
      a: d.a, b: d.b, ring: d.ring, eave, ...(s.parapet ? { parapet: eave + s.parapet } : {}), ...(s.cornice ? { cornice: '#f2e2d2' } : {}), wall: s.stone ? tilesAt('#cdbda4', 0.2) : mats.plaster(s.wall),
      ...(s.flags ? { base: { y: 2.9, m: mats.stone(s.flags) } } : s.tiles ? { base: { y: 2.9, m: checker(s.tiles[0], s.tiles[1]), uv: 0.6 } } : s.dado ? { base: { y: s.dado[0], m: mats.plaster(s.dado[1]) } } : { plinth: { y: 0.3, c: '#d9d7d0' } }),
      bands: s.band ? [{ y0: 2.8, y1: 3.1, c: s.band, p: 0.03 }] : [],
      openings: [...parse(s.row, 0), ...(two ? parse(s.up!, 2.9) : [])],
      balconies: two && s.bal ? [{ s0: 0.2, s1: l - 0.2, y: 3.0, d: 0.8, rail: s.bal, edge: '#f2f2ee' }] : [],
    });
    if (s.eave) tileEave(cb, h.F, l, h.g + eave, '#c86a48', 0.8, 0.35);
    if (k === '705776591') cb.box(paintMat('#c4473b', 0.7, 0), h.F, 0.4, 1.4, 0, 0.02, h.g + 0.8, h.g + eave);
    // 705784417 (round 46): the upper floor cantilevers ~1.2 m over the flagstone ground floor on a deep white slab
    if (k === '705784417') { cb.box(mats.plaster('#f6f6f3'), h.F, 0, l, 0, 1.2, h.g + 2.9, h.g + 3.3); cb.box(mats.plaster('#f6f6f3'), h.F, 0, l, 1.15, 1.2, h.g + 3.3, h.g + eave); }
  }
}

const mod: RefModule = { name: 'bairro-w3', ids: [705784396, 705784397, 705784409, 705784410, 705784411, 705784412, 705784413, 705784414, 705784417, 705781865, 705781869, 705781870, 705781871, 705781874, 705781875, 705781876, 705781877, 705776576, 705781846, 705781847, 705781848, 705781850, 705781851], build };
export default mod;
