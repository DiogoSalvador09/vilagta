// The old industrial shed on Rua dos Pombais (w173661451, 100 m long), from Google Street View at its pano
// (-700.6, -365.7) looking 344 (2026-05, reference only; data/sv-look rt17, 9 Dec 2026): pale weathered render between
// plain pilasters every ~6 m, a band of steel-framed multi-pane windows at mid height, a plinth; in front, a green
// weld-mesh fence on a low white wall. The game drew it as a generic apartment block. s from the west.
import type { CB, P } from './kit';
import type { RefModule } from './index';
import { house, mats, type Opening } from './facade';
import { paintMat } from './kit';

const A: P = [-739.3, -362.1], B: P = [-645.7, -397.6];
const RING: P[] = [[-745.6, -378.5], [-652.1, -414.1], [-645.7, -397.6], [-739.3, -362.1], [-740.2, -364.4], [-742.1, -369.3], [-744, -374.3]];

function build(cb: CB) {
  const L = Math.hypot(B[0] - A[0], B[1] - A[1]), BAY = 6.25, n = Math.floor(L / BAY);
  const steel = { c: '#5a6068', w: 0.07 };
  const ops: Opening[] = [];
  for (let k = 0; k < n; k++) ops.push({ kind: 'win', s: (k + 0.5) * BAY, w: 3.6, y0: 2.0, h: 1.5, col: '#5a6068', fill: 'glass', cols: 6, rows: 2, frame: steel });
  const h = house(cb, { a: A, b: B, ring: RING, eave: 6.4, parapet: 6.8, wall: mats.weathered('#e7e2d4'), wallUV: 3, base: { y: 0.6, m: paintMat('#cfc9bb', 0.9, 0) }, openings: ops });
  const F = h.F, g = h.g, pil = mats.weathered('#ece8dc');
  for (let k = 0; k <= n; k++) cb.box(pil, F, k * BAY - 0.3, k * BAY + 0.3, 0, 0.18, g, g + 6.8);   // the pilasters
  cb.box(pil, F, 0, L, 0, 0.12, g + 3.7, g + 3.85);   // the string course over the windows
  // the fence: a low white wall, green weld mesh on posts
  const O = 5.5, white = paintMat('#efede6', 0.85, 0), post = paintMat('#2f5a3a', 0.5, 0.4), mesh = paintMat('#2f5a3a', 0.6, 0.3);
  cb.box(white, F, 0, L, O, O + 0.2, g - 0.2, g + 0.4); cb.solid(F, 0, L, O, O + 0.2, g, g + 2.0);
  for (let s = 0; s <= L; s += 2.5) cb.box(post, F, s - 0.03, s + 0.03, O + 0.08, O + 0.12, g + 0.4, g + 2.0);
  for (const y of [0.45, 1.95]) cb.box(post, F, 0, L, O + 0.08, O + 0.12, g + y, g + y + 0.04);
  for (let s = 0.2; s < L; s += 0.2) cb.box(mesh, F, s, s + 0.012, O + 0.09, O + 0.11, g + 0.4, g + 2.0);
}

const mod: RefModule = { name: 'pombais-shed', ids: [173661451], build };
export default mod;
