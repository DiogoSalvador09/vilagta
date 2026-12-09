// Boundary walls the random Street View audit found missing (round 4, 9 Dec 2026; the game camera at the real pano
// position), from Google Street View (2026-05, reference only; data/sv-look r4_3, r4_9). No OSM ways:
//  - Rua Barão do Rio Zêzere (pano (-100.8, -392.2) looking 75): a ~3 m weathered white masonry wall ~7 m out, across
//    the view (the dark panel before it in the photo is a parked trailer).
//  - Rua do Limoeiro (pano (-1442.9, 430.2) looking 266): a ~1.3 m rubble-stone garden wall ~6 m out, stone pillars,
//    a black wrought-iron sliding gate left of centre (nº 13); villas behind.
import type { CB, P } from './kit';
import type { RefModule } from './index';
import { gardenWall } from './en125Kit';

const rel = (pano: P, hdDeg: number) => { const h = hdDeg * Math.PI / 180, fx = Math.sin(h), fz = -Math.cos(h), rx = -fz, rz = fx;
  return (fwd: number, right: number): P => [pano[0] + fx * fwd + rx * right, pano[1] + fz * fwd + rz * right]; };

function build(cb: CB) {
  const z = rel([-100.8, -392.2], 75);
  gardenWall(cb, z(7, -16), z(7, 9), { h: 3.0, c: '#e8e4da', cap: '#dcd7cc', t: 0.3 });
  const l = rel([-1442.9, 430.2], 266);
  gardenWall(cb, l(6, -7), l(6, 9), { h: 1.3, c: '#c8a878', cap: '#b89a70', t: 0.35, rail: 0, gaps: [[5.2, 8.6, '#1f2022']] });
}

const mod: RefModule = { name: 'audit-walls', ids: [], build };
export default mod;
