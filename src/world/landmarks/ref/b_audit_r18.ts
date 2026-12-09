// Fences the random Street View audit found missing in round 18 (9 Dec 2026; the game camera at the real pano
// position), from Google Street View (2026-05, reference only; data/sv-look r18_0, r18_14). No OSM ways:
//  - Estrada da Mata at the adventure park (pano (-385, 927) looking 339): a ~2 m green weld-mesh panel fence on green
//    posts across the view ~8.5 m out, a double gate right of centre; pines on a dirt slope behind.
//  - Rua Reinaldo Manuel dos Santos (pano (196.6, 570.8) looking 255): the vacant lot's ~1.3 m wire fence on timber
//    posts ~11-13 m out, from the white end wall on the left across to the right.
import * as THREE from 'three';
import type { CB, P } from './kit';
import type { RefModule } from './index';
import { paintMat } from './kit';
import { lineFrame } from './en125Kit';

const rel = (pano: P, hdDeg: number) => { const h = hdDeg * Math.PI / 180, fx = Math.sin(h), fz = -Math.cos(h), rx = -fz, rz = fx;
  return (fwd: number, right: number): P => [pano[0] + fx * fwd + rx * right, pano[1] + fz * fwd + rz * right]; };

function build(cb: CB) {
  // the weld-mesh panels: posts every 2.5 m, two horizontal folds, a see-through mesh
  const m = rel([-385, 927], 339), green = paintMat('#2f6a3a', 0.5, 0.4);
  const mesh = new THREE.MeshStandardMaterial({ color: '#2f6a3a', transparent: true, opacity: 0.35, roughness: 0.6, side: THREE.DoubleSide });
  { const { F, L } = lineFrame(m(8.5, -22), m(8.5, 22)), g = Math.min(cb.ground(m(8.5, -22)), cb.ground(m(8.5, 22)));
    for (let s = 0; s <= L; s += 2.5) cb.box(green, F, s - 0.04, s + 0.04, -0.04, 0.04, g, g + 2.0);
    for (const y of [0.05, 0.75, 1.45, 1.96]) cb.box(green, F, 0, L, -0.015, 0.015, g + y, g + y + 0.04);
    cb.box(mesh, F, 0, L, -0.005, 0.005, g + 0.05, g + 2.0); cb.solid(F, 0, L, -0.05, 0.05, g, g + 2.0);
    // the double gate: heavier frame posts
    for (const s of [22 + 2.2, 22 + 6.6]) cb.box(green, F, s - 0.06, s + 0.06, -0.06, 0.06, g, g + 2.1); }
  // the lot's wire fence on timber posts
  const r = rel([196.6, 570.8], 255), post = paintMat('#6a5a44', 0.9, 0), wire = paintMat('#8a8e90', 0.4, 0.6);
  { const { F, L } = lineFrame(r(13.4, -5.4), r(11, 11)), g = Math.min(cb.ground(r(13.4, -5.4)), cb.ground(r(11, 11)));
    for (let s = 0; s <= L; s += 2.6) cb.box(post, F, s - 0.05, s + 0.05, -0.05, 0.05, g, g + 1.3);
    for (const y of [0.3, 0.7, 1.25]) cb.box(wire, F, 0, L, -0.005, 0.005, g + y, g + y + 0.01);
    cb.box(new THREE.MeshStandardMaterial({ color: '#9aa0a2', transparent: true, opacity: 0.18, roughness: 0.6, side: THREE.DoubleSide }), F, 0, L, -0.003, 0.003, g + 0.05, g + 1.25); }
}

const mod: RefModule = { name: 'audit-r18', ids: [], build };
export default mod;
