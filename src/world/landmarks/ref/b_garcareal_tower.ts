// The electricity transformer tower on the waste ground by Rua da Garça Real (no OSM way), from Google Street View at
// its pano (-1233.7, -149) looking 212 (2026-05, reference only; data/sv-look rs16, 9 Dec 2026): a tall narrow white
// tower, ~2.8 m square and ~7.5 m high, a grey double door, a thin cornice, the lines' brackets at the top.
import type { CB, P } from './kit';
import type { RefModule } from './index';
import { house, mats } from './facade';
import { paintMat } from './kit';

const C: P = [-1236.9, -143.9];
/** facing the pano (north-east) */
const fx = 0.53, fz = -0.85, rx = -fz, rz = fx, H = 1.4;
const pt = (s: number, o: number): P => [C[0] + rx * s + fx * o, C[1] + rz * s + fz * o];

function build(cb: CB) {
  const ring: P[] = [pt(-H, H), pt(H, H), pt(H, -H), pt(-H, -H)];
  let h;
  try { h = house(cb, { a: pt(-H, H), b: pt(H, H), ring, eave: 7.4, parapet: 7.6, wall: mats.weathered('#eeece6'), wallUV: 2, roof: '#d9d7d0', cornice: '#e6e4dc',
    openings: [{ kind: 'door2', s: H, w: 1.3, y0: 0.05, h: 2.2, col: '#9aa0a4', fill: 'panels', frame: { c: '#7a7f82', w: 0.05 } }] }); }
  catch { h = house(cb, { a: pt(H, H), b: pt(-H, H), ring, eave: 7.4, parapet: 7.6, wall: mats.weathered('#eeece6'), wallUV: 2, roof: '#d9d7d0', cornice: '#e6e4dc',
    openings: [{ kind: 'door2', s: H, w: 1.3, y0: 0.05, h: 2.2, col: '#9aa0a4', fill: 'panels', frame: { c: '#7a7f82', w: 0.05 } }] }); }
  const steel = paintMat('#3a3c3e', 0.5, 0.6);
  for (const s of [0.4, 2.4]) cb.box(steel, h.F, s - 0.04, s + 0.04, 0, 0.5, h.g + 6.6, h.g + 6.7);   // the line brackets
}

const mod: RefModule = { name: 'garcareal-tower', ids: [], build };
export default mod;
