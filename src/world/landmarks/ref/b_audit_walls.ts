// Boundary walls the random Street View audit found missing (round 4, 9 Dec 2026; the game camera at the real pano
// position), from Google Street View (2026-05, reference only; data/sv-look r4_3, r4_9). No OSM ways:
//  - Rua Barão do Rio Zêzere (pano (-100.8, -392.2) looking 75): a ~3 m weathered white masonry wall ~7 m out, across
//    the view (the dark panel before it in the photo is a parked trailer).
//  - Rua do Limoeiro (pano (-1442.9, 430.2) looking 266): a ~1.3 m rubble-stone garden wall ~6 m out, stone pillars,
//    a black wrought-iron sliding gate left of centre (nº 13); villas behind.
//  - round 6: the green weld-mesh fences (~1.8 m, green posts) along Av. das Comunidades Portuguesas through the pines
//    (pano (-587.1, 805.4) looking 67, ~5.5 m out) and along Estrada da Mata (pano (-433.2, 945.1) looking 339, ~5 m out).
//  - round 8: the flaking whitewashed wall (~1.8 m) along the pavement in front of the vacant lot on the EN125 at the
//    side street (pano (-1075.4, 267.4) looking 165, ~4 m out, centre to right).
//  - round 10: a beige rendered wall (~1 m) with a dark-green steel bar fence (~1.2 m) on top along the overgrown lot on
//    Rua 25 de Abril (pano (-267.8, 270.2) looking 254, ~4 m out, across the view).
import type { CB, P } from './kit';
import type { RefModule } from './index';
import * as THREE from 'three';
import { paintMat } from './kit';
import { gardenWall, lineFrame } from './en125Kit';

const rel = (pano: P, hdDeg: number) => { const h = hdDeg * Math.PI / 180, fx = Math.sin(h), fz = -Math.cos(h), rx = -fz, rz = fx;
  return (fwd: number, right: number): P => [pano[0] + fx * fwd + rx * right, pano[1] + fz * fwd + rz * right]; };

/** a green weld-mesh fence on posts, a -> b */
function meshFence(cb: CB, a: P, b: P, h = 1.8) {
  const { F, L } = lineFrame(a, b), g = Math.min(cb.ground(a), cb.ground(b)), post = paintMat('#2f5a3a', 0.5, 0.4);
  const mesh = new THREE.MeshStandardMaterial({ color: '#2f5a3a', transparent: true, opacity: 0.35, roughness: 0.6, side: THREE.DoubleSide });
  for (let s = 0; s <= L; s += 2.5) cb.box(post, F, s - 0.03, s + 0.03, -0.03, 0.03, g, g + h);
  cb.box(post, F, 0, L, -0.02, 0.02, g + h - 0.04, g + h);
  cb.box(mesh, F, 0, L, -0.005, 0.005, g + 0.05, g + h);
  cb.solid(F, 0, L, -0.05, 0.05, g, g + h);
}

function build(cb: CB) {
  const z = rel([-100.8, -392.2], 75);
  gardenWall(cb, z(7, -16), z(7, 9), { h: 3.0, c: '#e8e4da', cap: '#dcd7cc', t: 0.3 });
  const l = rel([-1442.9, 430.2], 266);
  gardenWall(cb, l(6, -7), l(6, 9), { h: 1.3, c: '#c8a878', cap: '#b89a70', t: 0.35, rail: 0, gaps: [[5.2, 8.6, '#1f2022']] });
  const c = rel([-587.1, 805.4], 67); meshFence(cb, c(5.5, -25), c(5.5, 25));
  const m = rel([-433.2, 945.1], 339); meshFence(cb, m(5, -25), m(5, 25));
  const w = rel([-267.8, 270.2], 254); gardenWall(cb, w(4, -14), w(4, 14), { h: 1.0, c: '#e6d8bc', cap: '#ddd0b4', rail: 2.2, railC: '#2f4a3a' });
  const v = rel([-1075.4, 267.4], 165); gardenWall(cb, v(4, -1.5), v(4, 13), { h: 1.8, c: '#ebe7dd', cap: '#e2ddd2', t: 0.25 });
}

const mod: RefModule = { name: 'audit-walls', ids: [], build };
export default mod;
