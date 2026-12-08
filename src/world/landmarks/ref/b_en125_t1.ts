// EN125 in town (Avenida Fernando Salgueiro Maia), the first stretch west of the Encalhe roundabout, from Diogo's
// Street View shots (data/refs/sv, 2023-08 / 2026-05; reference only). Openings in the order the photos show.
// North side, the row of cottages (south-facing fronts, s from the west):
//  - nº 2 (OSM 374451107): old ochre plaster, flaking to white, a cornice band and parapet; a window in a wide yellow
//    surround (grey casements) and a brown panelled door.
//  - nº 4 (374451106): the same old front: a wide boarded wooden door at its east end.
//  - nº 6 (374451105): the same: a window, a brown door, a window with brown louvres.
//  - nº 8 (374451104): white, two storeys: a roller-shuttered window, a white door with a row of studs, a meter box;
//    upstairs the shuttered window behind a glass balcony, two small square windows over two more.
//  - nº 10 (374451101): a cream cottage on a sand plinth, white corner pilasters, a frieze with a sand band and small
//    red tiles under the cornice, the tile roof behind: two white louvred windows either side of a white door.
// South side, the two apartment blocks behind their car park (north-facing fronts, s from the east), ground + 3 (the
// four 12 m2 pieces OSM puts in their front recesses are claimed: the photos show one straight front each):
//  - nº 3 (374530427): white with a yellow bay of balconies in the middle (iron rails on yellow slabs), white bays with
//    black rails either side; shops below: Algarve Férias (blue fascia), a glazed entrance, glazed shopfronts.
//  - nº 5 (374530428): white with a pink bay (one balcony of brown timber slats on the first floor); Eurobanho
//    (Materiais de Construção, blue-white fascia) at its east end, the entrance, Covet Veterinário at the west end.
import { paintMat } from './kit';
import type { CB, P } from './kit';
import type { RefModule } from './index';
import { house, mats, type Opening, type Balcony } from './facade';
import { panel, sign, tileEave } from './en125Kit';

const OLD = '#d9c79c', YEL = '#e2b955', W = '#f2f1ec';

function cottages(cb: CB) {
  const old = mats.plaster(OLD), brown = '#5b4030', yf = { c: YEL, w: 0.22, p: 0.02 }, pf = { c: '#e9e2cc', w: 0.08 };
  const oldBands = [{ y0: 2.75, y1: 2.95, c: '#d1b880', p: 0.04 }, { y0: 3.55, y1: 3.7, c: '#cdb27a', p: 0.05 }];
  // nº 2
  house(cb, {
    a: [-828.6, 192.2], b: [-823.0, 190.5], ring: [[-830.9, 184.6], [-825.2, 182.8], [-823.0, 190.5], [-828.6, 192.2]],
    eave: 3.3, parapet: 3.8, wall: old, plinth: { y: 0.35, c: '#cdb98d' }, bands: oldBands,
    openings: [
      { kind: 'win', s: 2.3, w: 1.0, y0: 1.0, h: 1.25, col: '#8d9296', fill: 'glass', cols: 2, rows: 1, frame: yf },
      { kind: 'door', s: 4.5, w: 0.85, y0: 0.05, h: 2.25, col: '#7a4a2c', fill: 'panels', frame: yf },
    ],
  });
  // nº 4
  house(cb, {
    a: [-834.6, 193.9], b: [-828.6, 192.2], ring: [[-837.1, 185.9], [-831.0, 184.1], [-830.9, 184.6], [-828.6, 192.2], [-834.6, 193.9]],
    eave: 3.3, parapet: 3.8, wall: old, plinth: { y: 0.35, c: '#cdb98d' }, bands: oldBands,
    openings: [{ kind: 'door2', s: 3.6, w: 1.25, y0: 0.05, h: 2.35, col: '#6a5a48', fill: 'panels', frame: 'none' }],
  });
  // nº 6
  house(cb, {
    a: [-840.2, 195.5], b: [-834.6, 193.9], ring: [[-842.6, 187.6], [-837.1, 185.9], [-834.6, 193.9], [-840.2, 195.5]],
    eave: 3.2, parapet: 3.7, wall: old, plinth: { y: 0.35, c: '#cdb98d' }, bands: oldBands,
    openings: [
      { kind: 'win', s: 1.0, w: 0.7, y0: 1.0, h: 1.1, col: brown, fill: 'louvres', frame: pf },
      { kind: 'door', s: 2.7, w: 0.8, y0: 0.05, h: 2.2, col: brown, fill: 'panels', frame: pf },
      { kind: 'win', s: 4.5, w: 0.75, y0: 1.0, h: 1.1, col: brown, fill: 'louvres', frame: pf },
    ],
  });
  // nº 8
  const wf = { c: '#e6e6e2', w: 0.06 };
  const h8 = house(cb, {
    a: [-846.0, 197.3], b: [-840.2, 195.5], ring: [[-845.4, 188.4], [-842.6, 187.6], [-840.2, 195.5], [-846.0, 197.3], [-847.1, 193.7], [-844.0, 192.8]],
    eave: 7.1, wall: mats.plaster(W), plinth: { y: 0.2, c: '#dedcd5' }, cornice: '#ecebe6',
    bands: [{ y0: 2.95, y1: 3.15, c: '#ecebe6', p: 0.04 }],
    openings: [
      { kind: 'win', s: 1.3, w: 1.55, y0: 0.75, h: 1.05, col: '#e8e8e4', frame: wf, shutter: 1 },
      { kind: 'door', s: 3.7, w: 0.95, y0: 0.05, h: 2.2, col: '#f4f4f1', fill: 'panels', frame: wf },
      { kind: 'win', s: 1.6, w: 1.45, y0: 3.3, h: 1.7, col: '#e8e8e4', frame: wf, shutter: 0.62 },
      ...[4.3, 5.1].flatMap((s): Opening[] => [3.65, 4.75].map((y0) => ({ kind: 'win', s, w: 0.38, y0, h: 0.32, col: '#e8e8e4', fill: 'glass', frame: wf }))),
    ],
    balconies: [{ s0: 0.45, s1: 3.6, y: 3.25, d: 0.35, glass: true, edge: '#ecebe6' }],
  });
  cb.box(paintMat('#ecebe6', 0.6, 0), h8.F, 5.0, 5.6, -0.02, 0.04, h8.g + 0.15, h8.g + 0.9);   // the meter box
  // nº 10
  const cream = mats.plaster('#ece4cf'), sand = '#e0c993';
  const h10 = house(cb, {
    a: [-851.8, 199.1], b: [-846.0, 197.3], ring: [[-851.8, 199.1], [-855.8, 185.7], [-853.4, 185.1], [-853.2, 185.9], [-849.6, 184.9], [-848.3, 189.3], [-845.4, 188.4], [-844.0, 192.8], [-847.1, 193.7], [-846.0, 197.3]],
    eave: 3.0, parapet: 3.55, wall: cream, plinth: { y: 0.55, c: sand },
    bands: [{ y0: 2.55, y1: 2.75, c: sand, p: 0.03 }, { y0: 2.95, y1: 3.05, c: '#f4efe2', p: 0.06 }],
    openings: [
      { kind: 'win', s: 1.25, w: 0.85, y0: 0.95, h: 1.05, col: '#f6f6f3', fill: 'louvres', frame: { c: sand, w: 0.12 } },
      { kind: 'door', s: 3.05, w: 0.8, y0: 0.05, h: 2.2, col: '#f6f6f3', fill: 'panels', frame: { c: sand, w: 0.12 } },
      { kind: 'win', s: 4.85, w: 0.85, y0: 0.95, h: 1.05, col: '#f6f6f3', fill: 'louvres', frame: { c: sand, w: 0.12 } },
    ],
  });
  const pil = paintMat('#f4f2ea', 0.8, 0), red = paintMat('#b4473a', 0.6, 0);
  for (const s of [0, 5.85]) cb.box(pil, h10.F, s, s + 0.22, 0, 0.06, h10.g + 0.55, h10.g + 3.55);
  for (let s = 0.7; s < 5.5; s += 1.1) cb.box(red, h10.F, s - 0.18, s + 0.18, 0, 0.035, h10.g + 2.6, h10.g + 2.7);
  tileEave(cb, h10.F, 6.07, h10.g + 3.55, '#c0603f', 1.2, 0.45);
}

/** One of the two apartment blocks: ground-floor shops, three floors of flats with a coloured middle bay. */
function block(cb: CB, a: P, b: P, ring: P[], o: { bay: [number, number]; bayC: string; railC: string; shops: Opening[]; wood?: [number, number] }) {
  const wf = { c: '#e9e9e5', w: 0.06 }, Y = [3.3, 6.2, 9.1];
  const op: Opening[] = [...o.shops];
  const bal: Balcony[] = [];
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]), [b0, b1] = o.bay;
  for (const y of Y) {
    // the white bays: a window and a French window on a balcony, black rails
    for (const s of [1.2, L - 1.3]) op.push({ kind: 'win', s, w: 1.1, y0: y + 0.9, h: 1.2, col: '#ecece8', frame: wf, shutter: 0.35 });
    for (const s of [2.9, L - 3.0]) { op.push({ kind: 'french', s, w: 1.2, y0: y + 0.05, h: 2.1, col: '#2d3134', fill: 'glass', cols: 2, rows: 2, frame: wf, shutter: 0.25 }); bal.push({ s0: s - 0.9, s1: s + 0.9, y, d: 0.9, rail: '#1e1f21', edge: '#f0efea' }); }
    // the coloured bay: two balconies with French windows, slim dark windows between
    const m = (b0 + b1) / 2, q = (b1 - b0) / 4;
    for (const s of [m - q, m + q]) { op.push({ kind: 'french', s, w: 1.5, y0: y + 0.05, h: 2.1, col: '#e8e8e4', frame: wf, shutter: 0.45 }); bal.push({ s0: s - q + 0.15, s1: s + q - 0.15, y, d: 1.1, rail: o.railC, edge: o.bayC }); }
    op.push({ kind: 'win', s: m, w: 0.32, y0: y + 0.8, h: 1.3, col: '#1d2b3c', fill: 'glass', frame: 'none' });
  }
  const h = house(cb, {
    a, b, ring, eave: 12.0, wall: mats.plaster(W), plinth: { y: 0.25, c: '#d9d7d0' }, cornice: '#efeee9',
    bands: [{ y0: 3.05, y1: 3.3, c: '#ecebe6', p: 0.05 }, { y0: 3.3, y1: 12.0, c: o.bayC, s0: b0, s1: b1, p: 0.03 }],
    openings: op, balconies: bal,
  });
  // the bay's thick slab fronts (the photo's coloured bands)
  const bayM = paintMat(o.bayC, 0.75, 0);
  for (const y of Y) cb.box(bayM, h.F, b0 + 0.1, b1 - 0.1, 1.0, 1.12, h.g + y - 0.45, h.g + y + 0.0);
  if (o.wood) cb.box(paintMat('#8a5a35', 0.7, 0), h.F, o.wood[0], o.wood[1], 1.05, 1.12, h.g + Y[0], h.g + Y[0] + 1.0);
  return h;
}

function blocks(cb: CB) {
  const glazed = (s: number, w: number): Opening => ({ kind: 'french', s, w, y0: 0.1, h: 2.5, col: '#4a4d50', fill: 'glass', cols: Math.max(1, Math.round(w / 1.3)), rows: 1, frame: { c: '#e2e2de', w: 0.08 } });
  // nº 3
  const A = block(cb, [-852.1, 223.2], [-868.4, 227.3], [[-852.1, 223.2], [-868.4, 227.3], [-863.3, 247.9], [-846.7, 243.7]], {
    bay: [4.6, 11.8], bayC: '#e3bd6a', railC: '#2a2a2a',
    shops: [glazed(1.6, 1.7), glazed(3.9, 1.9), { kind: 'door2', s: 7.2, w: 1.6, y0: 0.05, h: 2.5, col: '#3d3a35', fill: 'glass', cols: 2, rows: 2, frame: { c: '#e2e2de', w: 0.1 } }, glazed(9.3, 1.4), glazed(11.4, 1.6), glazed(14.6, 1.6)],
  });
  sign(cb, A.F, A.g, 3.0, 2.68, 3.4, 0.42, panel('#e9f1f7', [{ t: 'ALGARVE FÉRIAS', c: '#1d5fa8', s: 0.7 }], 1024, 128));
  // nº 5
  const B = block(cb, [-868.4, 227.3], [-885.6, 231.8], [[-868.4, 227.3], [-885.6, 231.8], [-880.2, 252.3], [-863.3, 247.9]], {
    bay: [5.6, 13.0], bayC: '#ecc2c0', railC: '#1e1f21', wood: [6.0, 8.9],
    shops: [glazed(1.9, 2.2), glazed(4.2, 1.6), { kind: 'door2', s: 6.6, w: 1.6, y0: 0.05, h: 2.5, col: '#3d3a35', fill: 'glass', cols: 2, rows: 2, frame: { c: '#e2e2de', w: 0.1 } }, glazed(9.2, 1.5), glazed(12.0, 1.2), glazed(15.6, 2.4)],
  });
  sign(cb, B.F, B.g, 3.0, 2.62, 3.6, 0.55, panel('#ffffff', [{ t: 'Eurobanho', c: '#1d3f86', s: 0.55, font: '700 {px}px Georgia, serif' }, { t: 'Materiais de Construção', c: '#1d3f86', s: 0.3 }], 1024, 160));
  sign(cb, B.F, B.g, 15.6, 2.66, 2.4, 0.4, panel('#f4f4f2', [{ t: 'COVET  VETERINÁRIO', c: '#b0262a', s: 0.62 }], 1024, 160));
}

function build(cb: CB) { cottages(cb); blocks(cb); }

const mod: RefModule = { name: 'en125-t1', ids: [374451107, 374451106, 374451105, 374451104, 374451101, 374530427, 374530428, 374530429, 374530430, 374530431, 374530432], build };
export default mod;
