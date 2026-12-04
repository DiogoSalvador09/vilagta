// Aldi, Avenida Município de Playa (OSM 1300299772), from Ricardo's drive video IMG_8671 (2:32-2:44; the store is on
// two levels, as the press reports on its opening say: parking and shop): the ground floor an open car park under the
// building (grey piers, the cars in the shade), the shop above in white and light grey with a long band of windows over
// a grey slab edge, a white parapet; at the north end the steel stair up the front and the logo box on the corner.
// On the pavement by the north corner the pylon: a thick grey pillar, the old ALDI logo panel (blue chevrons, orange
// rim) on top, a blue panel under it. Front: the west side on the avenue, s from the south.
import { paintMat } from './kit';
import type { CB } from './kit';
import type { RefModule } from './index';
import { logoTex } from './rotaKit';
import { house, mats, type Opening } from './facade';

const logo = () => logoTex('aldi');

function build(cb: CB) {
  const L = Math.hypot(-945.7 + 960.7, -152.9 + 208.2), D = 9;
  const piers: number[] = []; for (let s = 0.4; s < L; s += 7.1) piers.push(s); piers.push(L - 0.4);
  const ops: Opening[] = piers.slice(1).map((p, i) => ({ kind: 'win', s: (piers[i] + p) / 2, w: p - piers[i] - 0.7, y0: 0.0, h: 2.9, col: '#2a2c2e', fill: 'panels', frame: 'none', depth: D }));
  for (let s = 5; s + 6 < L - 6; s += 7) ops.push({ kind: 'win', s: s + 3, w: 6.2, y0: 4.4, h: 1.5, col: '#565b60', fill: 'glass', cols: 4, rows: 1, frame: 'none' });
  const h = house(cb, {
    a: [-960.7, -208.2], b: [-945.7, -152.9], ring: [[-929.6, -216.6], [-919.4, -179.0], [-914.3, -180.4], [-909.5, -162.7], [-945.7, -152.9], [-960.7, -208.2]],
    eave: 8.6, parapet: 9.2, wall: mats.plaster('#eef0ef'), roof: '#b9bcbe',
    bands: [{ y0: 3.0, y1: 3.9, c: '#9ba1a6', p: 0.08 }, { y0: 6.4, y1: 6.55, c: '#c9cdd0', p: 0.04 }],
    openings: ops,
  });
  const grey = paintMat('#8e9499', 0.8, 0), dark = paintMat('#3a3d40', 0.9, 0);
  // the car park under the shop: piers running back, its ceiling and floor
  for (const s of piers) cb.box(grey, h.F, s - 0.35, s + 0.35, -D, 0.05, h.g, h.g + 3.0);
  cb.box(dark, h.F, 0, L, -D, -0.05, h.g + 2.9, h.g + 3.0);
  cb.box(paintMat('#55595c', 0.9, 0), h.F, 0, L, -D, 0, h.g - 0.02, h.g + 0.02);
  // the steel stair up the north end of the front, its rail
  const steel = paintMat('#2d3033', 0.5, 0.5);
  for (let k = 0; k < 17; k++) { const s = L - 9 + k * 0.36; cb.box(steel, h.F, s, s + 0.4, 0.3, 1.5, h.g + k * 0.19, h.g + k * 0.19 + 0.05); }
  cb.box(steel, h.F, L - 2.9, L - 0.6, 0.3, 1.5, h.g + 3.2, h.g + 3.26);
  for (let k = 0; k <= 8; k++) { const s = L - 9 + k * 0.76; cb.box(steel, h.F, s, s + 0.04, 1.46, 1.5, h.g + k * 0.38, h.g + k * 0.38 + 1.0); }
  cb.box(steel, h.F, L - 9, L - 2.9, 1.45, 1.51, h.g + 3.9, h.g + 4.2);
  // the logo box on the north corner
  cb.box(mats.plaster('#ffffff'), h.F, L - 4.2, L - 1.6, 0, 0.3, h.g + 6.8, h.g + 9.4);
  cb.plane(logo(), h.F, L - 2.9, 0.31, h.g + 8.1, 2.1, 2.52);
  // the pylon on the pavement by the north corner (short of the stair), between the wall and the cycle lane, panels
  // facing up and down the avenue; the road edge is ~6 m out, the cycle lane from ~4.8 m
  const P = h.F.sub(L - 11, 3.0, 1);
  cb.box(paintMat('#6f7579', 0.7, 0.1), P, -0.4, 0.4, -0.4, 0.4, h.g, h.g + 6.3);
  cb.box(paintMat('#ffffff', 0.6, 0), P, -1.25, 1.25, -0.2, 0.2, h.g + 6.15, h.g + 9.05);
  cb.box(paintMat('#2a78c8', 0.6, 0), P, -1.35, 1.35, -0.16, 0.16, h.g + 5.3, h.g + 6.1);
  for (const back of [false, true]) cb.plane(logo(), P, 0, back ? -0.21 : 0.21, h.g + 7.6, 2.3, 2.76, { back });
  cb.solid(P, -0.45, 0.45, -0.45, 0.45, h.g, h.g + 9);
}

const mod: RefModule = { name: 'rota-aldi', ids: [1300299772], build };
export default mod;
