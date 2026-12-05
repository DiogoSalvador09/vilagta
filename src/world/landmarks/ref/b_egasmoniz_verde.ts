// Rua Professor Egas Moniz, the green-and-orange house on the corner of Rua Dr. Manuel d'Arriaga (OSM 377956950), from
// Ricardo's photo folder (Street View 2026-05). Front on the north; s from the east end.
// Two storeys, freshly painted: the east bay orange with a green string course, the rest sage green; grey tiles to
// plinth height; white-framed windows with white roller shutters; upstairs a window with a little green iron balcony,
// a deep balcony with a green solid front and orange balusters on an orange slab, a panel of glass blocks and a tall
// narrow window over the door; small round vents in the green parapet.
import type { CB } from './kit';
import type { RefModule } from './index';
import { house, mats } from './facade';
import { paintMat } from './kit';

function build(cb: CB) {
  const green = mats.plaster('#a9c6a0'), orange = '#eaa53e', fr = { c: '#f7f7f4', w: 0.12 };
  const shut = (s: number, w: number, y0: number) => ({ kind: 'win' as const, s, w, y0, h: 1.4, col: '#f3f3ef', fill: 'alu' as const, shutter: 0.95, frame: fr });
  const h = house(cb, {
    a: [-444.6, -90.4], b: [-463.6, -85.5],
    ring: [[-446.5, -81.5], [-447.8, -81.2], [-447.9, -81.7], [-461.7, -78.4], [-463.6, -85.5], [-444.6, -90.4], [-442.7, -82.4]],
    eave: 6.5, parapet: 7.0, wall: green, plinth: { y: 0.9, c: '#9aa0a5' }, cornice: '#f3f3ef',
    bands: [
      { y0: 0.9, y1: 7.0, s0: 0, s1: 4.5, c: orange, p: 0.01 },
      { y0: 3.3, y1: 3.5, s0: 0, s1: 4.5, c: '#a9c6a0', p: 0.03 },
    ],
    openings: [
      shut(2.3, 2.2, 1.0),
      { kind: 'win', s: 2.3, w: 2.2, y0: 4.6, h: 1.3, col: '#f3f3ef', fill: 'glass', cols: 2, rows: 2, frame: fr },
      shut(6.6, 1.3, 1.0), shut(9.6, 1.1, 1.0), shut(12.0, 0.95, 1.0),
      { kind: 'door', s: 14.0, w: 0.9, y0: 0, h: 2.4, col: '#6b4a32', fill: 'iron', frame: fr },
      shut(16.4, 1.1, 1.0), shut(18.4, 1.0, 1.0),
      { ...shut(6.6, 1.2, 4.0), h: 1.6 },
      { kind: 'french', s: 9.6, w: 1.0, y0: 3.6, h: 2.1, col: '#f3f3ef', fill: 'glass', frame: fr, depth: 1.0 },
      { kind: 'french', s: 11.0, w: 0.8, y0: 3.6, h: 2.1, col: '#f3f3ef', fill: 'glass', frame: fr, depth: 1.0 },
      { kind: 'win', s: 15.3, w: 0.45, y0: 3.6, h: 2.2, col: '#f3f3ef', fill: 'glass', cols: 1, rows: 4, frame: fr },
      shut(17.6, 1.1, 4.0),
    ],
    balconies: [
      { s0: 6.0, s1: 7.2, y: 3.85, d: 0.4, front: '#2f4d38', rail: '#2f4d38', edge: orange },
      { s0: 8.4, s1: 12.6, y: 3.45, d: 1.0, front: '#a9c6a0', rail: orange, edge: orange, solid: 0.45 },
    ],
  });
  // the glass-block panel beside the balcony
  const { F, g } = h, Y = (v: number) => g + v;
  const white = paintMat('#f4f4f1', 0.6, 0), block = paintMat('#dfe7ea', 0.15, 0.1);
  cb.box(block, F, 12.8, 14.6, 0.0, 0.05, Y(3.6), Y(6.0));
  for (let i = 0; i <= 6; i++) cb.box(white, F, 12.8 + i * 0.3 - 0.02, 12.8 + i * 0.3 + 0.02, 0.0, 0.07, Y(3.6), Y(6.0));
  for (let j = 0; j <= 8; j++) cb.box(white, F, 12.8, 14.6, 0.0, 0.07, Y(3.6 + j * 0.3 - 0.02), Y(3.6 + j * 0.3 + 0.02));
  // round vents in the parapet
  for (let s = 9; s < 19; s += 0.9) cb.box(paintMat('#5a6b58', 0.8, 0), F, s - 0.05, s + 0.05, 0.0, 0.03, Y(6.65), Y(6.75));
}

const mod: RefModule = { name: 'egasmoniz-verde', ids: [377956950], build };
export default mod;
