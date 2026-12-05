// Rua Domiciliano Palma (Berréu), the Ginásio Hortense house and its two neighbours (OSM 705781864, 705781866,
// 705781867), from Ricardo's photo folder (Street View 2026-05, from both ends of the street). All three front the
// street on the east, s from the south end of each front.
//  - 705781867 (south): white, two storeys; two round arches into a deep porch below, a balcony with a white
//    balustrade and a green-shuttered French window above.
//  - 705781866 (Ginásio Hortense): pale yellow, two storeys; a white door, a wide window behind a white grille and a
//    second door below, transoms over them; across the first floor a balcony with a white balustrade and two French
//    windows; a white cornice.
//  - 705781864 (north): white, one storey behind a parapet; a grey plinth, a window with green louvred shutters and
//    a white door.
import type { CB } from './kit';
import type { RefModule } from './index';
import { house, mats } from './facade';

function build(cb: CB) {
  const white = mats.plaster('#f3f2ee'), yellow = mats.plaster('#efdfa6');
  const rail = { front: '#f4f4f0', rail: '#f4f4f0', edge: '#efeee8' };
  // south: the arched porch house
  house(cb, {
    a: [-1149.8, -52.5], b: [-1149.8, -57.4], ring: [[-1149.8, -57.4], [-1149.8, -52.5], [-1159.2, -51.2], [-1159.1, -57.1]],
    eave: 6.0, parapet: 6.5, wall: white, plinth: { y: 0.45, c: '#d8d6cf' }, cornice: '#ebe9e2',
    openings: [
      { kind: 'door', s: 1.2, w: 1.5, y0: 0, h: 2.0, arch: 0.7, depth: 1.6, col: '#f2f1ec', fill: 'panels', frame: 'none' },
      { kind: 'door', s: 3.4, w: 1.5, y0: 0, h: 2.0, arch: 0.7, depth: 1.6, col: '#f2f1ec', fill: 'glass', frame: 'none' },
      { kind: 'french', s: 2.4, w: 1.2, y0: 3.3, h: 2.1, col: '#2d6a45', fill: 'louvres', frame: { c: '#e9e6dc', w: 0.12, stone: true } },
    ],
    balconies: [{ s0: 0.3, s1: 4.6, y: 3.3, d: 0.8, ...rail, solid: 0.15 }],
    bands: [{ y0: 3.1, y1: 3.3, c: '#ebe9e2', p: 0.06 }],
  });
  // the Ginásio Hortense house
  house(cb, {
    a: [-1149.8, -57.4], b: [-1149.9, -66.8], ring: [[-1149.9, -66.8], [-1149.8, -57.4], [-1159.1, -57.1], [-1168.2, -56.7], [-1168.8, -65.3], [-1159.0, -66.7]],
    eave: 6.2, parapet: 6.7, wall: yellow, plinth: { y: 0.5, c: '#e8e4d8' }, cornice: '#f4f3ee',
    openings: [
      { kind: 'door', s: 1.2, w: 1.0, y0: 0, h: 2.25, col: '#f6f6f3', fill: 'panels', frame: { c: '#f6f6f3', w: 0.1 } },
      { kind: 'win', s: 1.2, w: 1.0, y0: 2.4, h: 0.4, col: '#f6f6f3', fill: 'glass', frame: { c: '#f6f6f3', w: 0.08 } },
      { kind: 'win', s: 3.3, w: 2.2, y0: 0.9, h: 1.35, col: '#f6f6f3', fill: 'iron', frame: { c: '#f6f6f3', w: 0.12 } },
      { kind: 'win', s: 3.3, w: 2.2, y0: 2.4, h: 0.4, col: '#f6f6f3', fill: 'glass', frame: { c: '#f6f6f3', w: 0.08 } },
      { kind: 'door', s: 5.3, w: 0.95, y0: 0, h: 2.25, col: '#f6f6f3', fill: 'glass', frame: { c: '#f6f6f3', w: 0.1 } },
      { kind: 'win', s: 5.3, w: 0.95, y0: 2.4, h: 0.4, col: '#f6f6f3', fill: 'glass', frame: { c: '#f6f6f3', w: 0.08 } },
      { kind: 'win', s: 7.6, w: 1.2, y0: 0.9, h: 1.35, col: '#f6f6f3', fill: 'alu', shutter: 0.3, frame: { c: '#f6f6f3', w: 0.12 } },
      { kind: 'french', s: 1.6, w: 1.1, y0: 3.4, h: 2.1, col: '#f6f6f3', fill: 'glass', shutter: 0.25, frame: { c: '#f6f6f3', w: 0.12 } },
      { kind: 'french', s: 3.9, w: 1.1, y0: 3.4, h: 2.1, col: '#f6f6f3', fill: 'glass', shutter: 0.25, frame: { c: '#f6f6f3', w: 0.12 } },
      { kind: 'win', s: 7.6, w: 1.2, y0: 3.9, h: 1.35, col: '#f6f6f3', fill: 'alu', shutter: 0.3, frame: { c: '#f6f6f3', w: 0.12 } },
    ],
    balconies: [{ s0: 0.4, s1: 5.2, y: 3.4, d: 0.95, ...rail, solid: 0.15 }],
  });
  // north: the low white house with green shutters
  house(cb, {
    a: [-1149.9, -66.8], b: [-1149.5, -75.6], ring: [[-1149.5, -75.6], [-1149.9, -66.8], [-1159.0, -66.7], [-1158.8, -72.9], [-1158.7, -76.2]],
    eave: 3.4, parapet: 4.0, wall: white, plinth: { y: 0.9, c: '#a9acad' }, cornice: '#ebe9e2',
    openings: [
      { kind: 'win', s: 2.6, w: 1.1, y0: 1.0, h: 1.3, col: '#2d6a45', fill: 'louvres', frame: { c: '#ecebe6', w: 0.12, stone: true } },
      { kind: 'door', s: 6.6, w: 1.0, y0: 0, h: 2.3, col: '#f6f6f3', fill: 'panels', frame: { c: '#ecebe6', w: 0.12, stone: true } },
    ],
  });
}

const mod: RefModule = { name: 'domiciliano-hortense', ids: [705781864, 705781866, 705781867], build };
export default mod;
