// Rua Jacinto José de Andrade 10 / 12 and Rua Conselheiro Frederico Ramirez 48 / 50 with the two buildings behind
// Ramirez 46, from Diogo's photos (Street View 2026-05), on the align.json fronts. Openings in the order the photos show.
//  - Jacinto 12 (OSM 373901300), north front (s from the east): mint green over a stone plinth: a tall narrow window in
//    a stone frame running up two floors, a window, and above it a rounded balcony with an iron railing. (Its mint green
//    neighbour with the garage, Ramirez 47, is built with Ramirez 45.)
//    Jacinto 10 (373901301) is the small block in its west notch.
//  - Ramirez 50 (376083422), south front (s from the west): pale yellow with pink mouldings: the window, the white door
//    under its transom in a pink frame, a pink pilaster at the east end.
//  - Ramirez 48 (376083424): pale yellow, grey stone plinth: the roller window framed in brick-orange tiles, the
//    glazed white door.
//  - The building behind 46 (376083427), east front (s from the south): deep maroon, three storeys: tall narrow
//    windows, the grey door "7" at the north end.
//  - The low building north of it (376083428): white with yellow frames and cornice: grille doors and a window.
import { type P } from './kit';
import type { CB } from './kit';
import type { RefModule } from './index';
import { house, mats } from './facade';

function build(cb: CB) {
  const W = mats.plaster('#f6f6f2'), wf = { c: '#ecebe6', w: 0.08 }, stone = { c: '#d8d6cf', w: 0.16, stone: true };
  // ---- Jacinto 12 (north front, s from the east) ----
  const ring12: P[] = [[-190.6, -34.7], [-198.2, -32.6], [-198.0, -31.8], [-195.6, -32.5], [-195.0, -30.3], [-197.4, -29.6], [-195.7, -23.2], [-192.6, -24.1], [-192.0, -21.9], [-195.2, -21.1], [-194.9, -20.1], [-185.3, -22.7], [-187.6, -31.0], [-189.5, -30.5]];
  const mint = mats.plaster('#a9c9a6');
  const h12 = house(cb, {
    a: ring12[0], b: ring12[1], ring: ring12, eave: 6.4, wall: mint, plinth: { y: 0.4, c: '#d6d0c2', stone: true },
    openings: [
      { kind: 'win', s: 3.0, w: 0.55, y0: 1.0, h: 4.0, col: '#efefea', cols: 1, rows: 4, frame: stone },
      { kind: 'win', s: 6.4, w: 1.0, y0: 1.0, h: 1.2, col: '#efefea', cols: 2, rows: 1, frame: stone },
      { kind: 'french', s: 6.4, w: 1.1, y0: 3.4, h: 2.1, col: '#f2f2ee', fill: 'louvres', frame: 'none' },
    ],
    balconies: [{ s0: 5.3, s1: 7.8, y: 3.3, d: 1.0, rail: '#1d1e20', edge: '#a9c9a6', front: '#a9c9a6', solid: 0.3 }],
  });
  cb.mass(mint, [[-195.7, -23.2], [-192.6, -24.1], [-192.0, -21.9], [-195.2, -21.1]], h12.g - 0.5, h12.g + 6.4);
  // ---- Ramirez 50 and 48 (south fronts, s from the west) ----
  const yel = mats.plaster('#efe0a4'), pink = '#e4a7b8';
  const h50 = house(cb, {
    a: [-195.7, -42.7], b: [-189.3, -44.4], ring: [[-195.7, -42.7], [-189.3, -44.4], [-192.5, -56.6], [-197.0, -55.4], [-199.0, -54.9], [-197.0, -47.8]],
    eave: 3.8, wall: yel, plinth: { y: 0.3, c: '#e2d6b0' }, cornice: '#f3efe2',
    bands: [{ y0: 0, y1: 3.8, c: pink, s0: 6.3, s1: 6.6 }, { y0: 2.55, y1: 2.68, c: pink, s0: 0, s1: 4.6, p: 0.02 }],
    openings: [
      { kind: 'win', s: 2.6, w: 0.75, y0: 1.0, h: 1.15, col: '#efefea', cols: 2, rows: 2, frame: wf },
      { kind: 'door', s: 5.4, w: 0.85, y0: 0.05, h: 2.6, col: '#f3f3ef', fill: 'panels', frame: { c: pink, w: 0.16 } },
    ],
  });
  void h50;
  house(cb, {
    a: [-189.3, -44.4], b: [-183.2, -46.1], ring: [[-189.3, -44.4], [-183.2, -46.1], [-185.7, -55.9], [-187.9, -55.3], [-188.6, -57.6], [-189.0, -57.5], [-192.5, -56.6]],
    eave: 3.8, wall: mats.plaster('#e6d49a'), plinth: { y: 0.6, c: '#9aa0a3', stone: true }, cornice: '#f3efe2',
    openings: [
      { kind: 'win', s: 1.6, w: 0.95, y0: 1.0, h: 1.2, col: '#efefea', frame: { c: '#c0622e', w: 0.2 }, shutter: 0.95 },
      { kind: 'door', s: 3.4, w: 0.75, y0: 0.05, h: 2.3, col: '#f3f3ef', fill: 'glass', cols: 1, rows: 3, frame: wf },
    ],
  });
  // ---- the maroon building and the low white one north of it (east fronts, s from the south) ----
  const maroon = mats.plaster('#a8233c');
  house(cb, {
    a: [-180.2, -59.1], b: [-182.0, -65.8], ring: [[-180.2, -59.1], [-182.0, -65.8], [-189.0, -64.0], [-190.6, -63.6], [-189.0, -57.5], [-188.6, -57.6], [-187.9, -55.3], [-185.7, -55.9], [-186.2, -57.6]],
    eave: 8.9, wall: maroon, plinth: { y: 0.2, c: '#8a1c30' },
    openings: [
      { kind: 'win', s: 3.0, w: 0.7, y0: 0.4, h: 2.3, col: '#e9ecee', cols: 1, rows: 2, frame: { c: '#f3f2ee', w: 0.1 } },
      { kind: 'door', s: 6.0, w: 1.0, y0: 0.05, h: 2.6, col: '#c9ccce', fill: 'panels', frame: { c: '#f3f2ee', w: 0.06 } },
      ...[3.3, 6.2].flatMap((y0) => [3.0, 5.8].map((s) => ({ kind: 'win' as const, s, w: 0.7, y0, h: 2.0, col: '#e9ecee', cols: 1, rows: 2, frame: { c: '#f3f2ee', w: 0.1 } }))),
    ],
  });
  const yf = { c: '#e8c04a', w: 0.16 };
  house(cb, {
    a: [-182.0, -65.8], b: [-184.4, -74.8], ring: [[-182.0, -65.8], [-184.4, -74.8], [-188.8, -73.5], [-187.5, -69.3], [-190.2, -68.6], [-189.0, -64.0]],
    eave: 3.4, wall: W, plinth: { y: 0.3, c: '#d6d3cb' }, cornice: '#e8c04a',
    openings: [
      { kind: 'door', s: 1.5, w: 0.75, y0: 0.05, h: 2.3, col: '#d9dcda', fill: 'iron', frame: yf },
      { kind: 'win', s: 3.0, w: 0.7, y0: 1.0, h: 1.2, col: '#efefea', cols: 2, rows: 2, frame: yf },
      { kind: 'door', s: 4.6, w: 0.75, y0: 0.05, h: 2.3, col: '#d9dcda', fill: 'iron', frame: yf },
      { kind: 'win', s: 6.0, w: 0.7, y0: 1.0, h: 1.2, col: '#efefea', cols: 2, rows: 2, frame: yf },
    ],
  });
}

const mod: RefModule = { name: 'jacinto-12-ramirez-48-50', ids: [373901300, 373901301, 376083422, 376083424, 376083427, 376083428], build };
export default mod;
