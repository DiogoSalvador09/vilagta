// The condominium gate closing the passage off Rua Jornal do Algarve (no OSM way), from Google Street View at its pano
// (158.8, 435) looking 75 (2026-05, reference only; data/sv-look rt5, 9 Dec 2026): ~8 m in, a low wall clad in pale
// marble with the letterboxes, a white pedestrian gate either side, between them the garage entrance: a white
// sectional door in a peach rendered portal. Between the two apartment blocks.
import type { CB, P } from './kit';
import type { RefModule } from './index';
import { paintMat } from './kit';
import { lineFrame, tilesAt } from './en125Kit';

const PANO: P = [158.8, 435], HD = 75 * Math.PI / 180;
const fx = Math.sin(HD), fz = -Math.cos(HD), rx = -fz, rz = fx;
const at = (fwd: number, right: number): P => [PANO[0] + fx * fwd + rx * right, PANO[1] + fz * fwd + rz * right];

function build(cb: CB) {
  const a = at(8.2, -8.5), b = at(8.2, 8.5), { F, L } = lineFrame(a, b), g = Math.min(cb.ground(a), cb.ground(b));
  const marble = tilesAt('#e8e4dc', 0.6), white = paintMat('#f2f2ee', 0.6, 0.1), peach = paintMat('#efc6a0', 0.85, 0), dark = paintMat('#2a2c2e', 0.6, 0.2);
  const mid = L / 2 + 0.4;   // the portal's centre, a little right of the passage's middle
  // low marble walls with the letterboxes, gates, then the portal
  for (const [s0, s1] of [[0, mid - 3.2], [mid + 3.2, L]]) { cb.box(marble, F, s0, s1, -0.15, 0.15, g, g + 1.3); cb.solid(F, s0, s1, -0.15, 0.15, g, g + 1.3); }
  for (const s of [1.2, 3.0, L - 3.0, L - 1.2]) cb.box(dark, F, s - 0.6, s + 0.6, 0.15, 0.17, g + 0.8, g + 1.15);
  for (const s of [mid - 2.6, mid + 2.6]) { cb.box(white, F, s - 0.6, s + 0.6, -0.05, 0.05, g + 0.05, g + 1.9); for (let k = -0.5; k <= 0.5; k += 0.14) cb.box(white, F, s + k, s + k + 0.04, -0.06, 0.06, g + 0.05, g + 1.9); }
  // the portal: peach piers and lintel, the white sectional door, the garage block behind
  cb.box(peach, F, mid - 2.0, mid - 1.5, -0.3, 0.3, g, g + 3.4); cb.box(peach, F, mid + 1.5, mid + 2.0, -0.3, 0.3, g, g + 3.4);
  cb.box(peach, F, mid - 2.0, mid + 2.0, -0.3, 0.3, g + 2.8, g + 3.4);
  cb.box(white, F, mid - 1.5, mid + 1.5, -0.1, 0.0, g, g + 2.8);
  for (let y = 0.5; y < 2.8; y += 0.5) cb.box(paintMat('#d9dad8', 0.6, 0.1), F, mid - 1.5, mid + 1.5, 0.0, 0.01, g + y, g + y + 0.03);
  cb.box(peach, F, mid - 2.0, mid + 2.0, -6.0, -0.3, g, g + 3.4);
  cb.solid(F, mid - 2.0, mid + 2.0, -6.0, 0.3, g, g + 3.4);
}

const mod: RefModule = { name: 'jornalalgarve-gate', ids: [], build };
export default mod;
