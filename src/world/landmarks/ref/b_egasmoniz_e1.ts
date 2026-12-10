// Rua Professor Egas Moniz, the 1980s housing blocks (x -530 .. -605, z -100 .. -310) and a cottage near its north end,
// from Diogo's Street View shots (data/refs/sv, 2026-05; reference only). Each block: ground + 3 floors, white render
// with the photo's vertical yellow bands, white-framed roller windows, stacks of brown slatted timber balconies in the
// recessed end bays, a shop front at the foot of the yellow band where the photo has one; 376049084 has the café with
// its green awnings along the ground floor. 376964468: a cream cottage, two roller windows and a white door.
import type { CB, P } from './kit';
import type { RefModule } from './index';
import { house, mats, type Opening } from './facade';
import { paintMat } from './kit';
import { tileEave } from './en125Kit';

type F = { a: P; b: P; L: number; h: number[]; ring: P[] };
const D: Record<number, F> = {
  376049084: { a: [-599, -295.8], b: [-602.6, -308.6], L: 13.3, h: [12, 14.2], ring: [[-616.4, -305.1], [-602.6, -308.6], [-599, -295.8], [-613.3, -292.2]] },
  376049085: { a: [-604.7, -279.2], b: [-598.6, -265.4], L: 15.1, h: [11.5, 11.8], ring: [[-592.2, -284.5], [-586.3, -270.9], [-598.6, -265.4], [-604.7, -279.2]] },
  376049086: { a: [-580.1, -257.3], b: [-586.3, -270.9], L: 14.9, h: [11.6, 11.9], ring: [[-586.3, -270.9], [-580.1, -257.3], [-592.6, -251.9], [-598.6, -265.4]] },
  376049088: { a: [-574.1, -243.8], b: [-580.1, -257.3], L: 14.8, h: [11.6, 11.9], ring: [[-580.1, -257.3], [-574.1, -243.8], [-586.7, -238.5], [-592.6, -251.9]] },
  // round 19 audit: the windows and band are on the west face (Egas Moniz side); the south face to Rua da Utopia is blank
  376049091: { a: [-545.6, -119.4], b: [-541.9, -104.8], L: 15.1, h: [11.9, 14.3], ring: [[-541.9, -104.8], [-545.6, -119.4], [-533.9, -122.1], [-530.2, -107.6]] },
  376049094: { a: [-549.1, -133], b: [-545.6, -119.4], L: 14.0, h: [12, 14.3], ring: [[-545.6, -119.4], [-549.1, -133], [-537.4, -135.9], [-533.9, -122.1]] },
  376049096: { a: [-537.4, -135.9], b: [-541.1, -150.8], L: 15.4, h: [11.5, 12.1], ring: [[-549.1, -133], [-553.1, -148], [-541.1, -150.8], [-537.4, -135.9]] },
  376049098: { a: [-557, -162.2], b: [-553.1, -148], L: 14.7, h: [11.5, 11.8], ring: [[-553.1, -148], [-557, -162.2], [-544.8, -165.1], [-541.1, -150.8]] },
  376049101: { a: [-544.8, -165.1], b: [-547.7, -175.6], L: 10.9, h: [11.6, 13.8], ring: [[-562.9, -174.5], [-550.9, -177.7], [-547.7, -175.6], [-544.8, -165.1], [-557, -162.2], [-559.6, -162.1]] },
  376964468: { a: [-491.6, -28.5], b: [-489.4, -19.3], L: 9.5, h: [3.7, 5.4], ring: [[-489.4, -19.3], [-491.6, -28.5], [-484.9, -30.2], [-482.6, -21]] },
};
/** yellow bands [s0, s1] (fractions of L), balcony stacks [s0, s1] (fractions), shop at the foot of the first band */
const S: Record<number, { y: [number, number][]; b: [number, number][]; shop?: boolean; cafe?: boolean; wall?: string }> = {
  376049084: { y: [], b: [], cafe: true, wall: '#efe2c4' },
  376049085: { y: [], b: [], wall: '#f2ece0' },
  376049086: { y: [[0.46, 0.64]], b: [[0, 0.22], [0.82, 1]], shop: true },
  376049088: { y: [[0.44, 0.62]], b: [[0, 0.2], [0.82, 1]], shop: true },
  376049091: { y: [[0.35, 0.6]], b: [] },
  376049094: { y: [[0.0, 0.25], [0.62, 0.82]], b: [] },
  376049096: { y: [[0.46, 0.64]], b: [[0, 0.22], [0.82, 1]], shop: true },
  376049098: { y: [], b: [], wall: '#f1ead8' },
  376049101: { y: [[0.2, 0.8]], b: [[0, 0.2]] },
};

function build(cb: CB) {
  const wf = { c: '#f4f4f1', w: 0.1 };
  const rw = (s: number, y0: number, w = 1.1): Opening => ({ kind: 'win', s, w, y0, h: 1.2, col: '#efefeb', frame: wf, shutter: 0.75 });
  const Y = [0, 2.9, 5.8, 8.7], timber = paintMat('#7a5236', 0.85, 0), yel = '#efdba4';   // pale: Street View r19_3
  for (const [k, s] of Object.entries(S)) {
    const d = D[+k], L = d.L, inB = (f: number) => s.b.some(([a, b]) => f >= a && f <= b);
    const inY = (f: number) => !!s.shop && s.y.some(([a, b]) => f >= a && f <= b);
    const xs: number[] = []; for (let f = 0.08; f < 0.97; f += 2.6 / L) if (!inB(f) && !inY(f)) xs.push(f);
    const op: Opening[] = [];
    for (const y of Y) for (const f of xs) { if (y === 0 && (s.cafe || (s.shop && f * L > s.y[0][0] * L - 1.0 && f * L < s.y[0][1] * L + 1.0))) continue; /* (clear of the shopfront: one ran into its edge, 10 Dec) */ op.push(rw(f * L, y + 1.0)); }
    for (const [a, b] of s.b) for (const y of Y.slice(1)) op.push({ kind: 'french', s: (a + b) / 2 * L, w: Math.min(2.2, (b - a) * L - 0.6), y0: y + 0.05, h: 2.2, col: '#efefeb', fill: 'glass', cols: 2, rows: 1, frame: wf });
    if (s.shop) op.push({ kind: 'french', s: (s.y[0][0] + s.y[0][1]) / 2 * L, w: (s.y[0][1] - s.y[0][0]) * L - 0.4, y0: 0.05, h: 2.5, col: '#3a3d40', fill: 'glass', cols: 2, rows: 1, frame: { c: '#3a3d40', w: 0.06 } });
    if (s.cafe) op.push({ kind: 'french', s: L * 0.5, w: L * 0.8, y0: 0.05, h: 2.5, col: '#3a3d40', fill: 'glass', cols: 5, rows: 1, frame: { c: '#3a3d40', w: 0.06 } });
    const h = house(cb, { a: d.a, b: d.b, ring: d.ring, eave: d.h[0], wall: mats.plaster(s.wall ?? '#f6f6f3'), plinth: { y: 0.4, c: '#c9c6c0', stone: true }, cornice: '#efeeea',
      bands: s.y.map(([a, b]) => ({ y0: 0, y1: d.h[0], c: yel, s0: a * L, s1: b * L, p: 0.02 })), openings: op });
    for (const [a, b] of s.b) for (const y of Y) {
      const s0 = a * L + 0.2, s1 = b * L - 0.2;
      if (y) { cb.box(paintMat('#efeeea', 0.8, 0), h.F, s0, s1, 0, 0.9, h.g + y - 0.15, h.g + y); cb.solid(h.F, s0, s1, 0, 0.9, h.g + y - 0.15, h.g + y + 1.0); }
      cb.box(timber, h.F, s0, s1, 0.85, 0.9, h.g + y, h.g + y + 1.05);
      for (let q = s0; q < s1; q += 0.12) cb.box(paintMat('#5e3e28', 0.9, 0), h.F, q, q + 0.02, 0.9, 0.92, h.g + y, h.g + y + 1.05);
    }
    if (s.cafe) { cb.box(paintMat('#2f8a4a', 0.7, 0), h.F, 0.4, L - 0.4, 0, 1.6, h.g + 2.6, h.g + 2.7); cb.box(paintMat('#2f8a4a', 0.7, 0), h.F, 0.4, L - 0.4, 1.55, 1.6, h.g + 2.25, h.g + 2.7); }
  }
  // 376049091's blank south face on Rua da Utopia (pano (-535.9, -101.6) looking 346): white, a tall cream panel right of
  // the middle from ~2 m up, a cream pilaster near the west corner
  { const d = D[376049091], hs = house(cb, { a: [-541.9, -104.8], b: [-530.2, -107.6], ring: d.ring, mass: false, roof: false, eave: d.h[0], wall: mats.plaster('#f6f6f3'), plinth: { y: 0.4, c: '#c9c6c0', stone: true }, cornice: '#efeeea', openings: [] });
    const cream = mats.plaster('#efe2c0');
    cb.box(cream, hs.F, 5.35, 6.95, 0, 0.03, hs.g + 2.0, hs.g + d.h[0] - 0.6);
    cb.box(cream, hs.F, 1.45, 2.75, 0, 0.15, hs.g, hs.g + d.h[0]); }
  const c = D[376964468];
  const h68 = house(cb, { a: c.a, b: c.b, ring: c.ring, eave: c.h[0], wall: mats.plaster('#efe2c4'), plinth: { y: 0.4, c: '#d9c9a6' },
    openings: [rw(1.6, 1.0, 1.1), { kind: 'door', s: 4.6, w: 0.9, y0: 0.05, h: 2.2, col: '#f4f4f1', fill: 'panels', frame: wf }, rw(7.4, 1.0, 1.1)] });
  tileEave(cb, h68.F, c.L, h68.g + c.h[0], '#c25b3c', 0.8, 0.4);
}

const mod: RefModule = {
  name: 'egasmoniz-e1',
  ids: [376049084, 376049085, 376049086, 376049088, 376049091, 376049094, 376049096, 376049098, 376049101, 376964468],
  build,
};
export default mod;
