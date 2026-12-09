// The bus shelter by the tennis club on Av. Ministro Duarte Pacheco (audit round 24, 9 Dec 2026; Google Street View
// at the real pano (-95.1, 740.2) looking 256, 2026-05, reference only; data/sv-look r24_6): ~5.5 m out on the
// calçada, a dark steel frame under a wide flat white roof, a frosted-glass back, an advert panel across its left end,
// a stone bench, a bin. No OSM node.
import * as THREE from 'three';
import type { CB, P } from './kit';
import type { RefModule } from './index';
import { paintMat } from './kit';
import { lineFrame } from './en125Kit';

const rel = (pano: P, hdDeg: number) => { const h = hdDeg * Math.PI / 180, fx = Math.sin(h), fz = -Math.cos(h), rx = -fz, rz = fx;
  return (fwd: number, right: number): P => [pano[0] + fx * fwd + rx * right, pano[1] + fz * fwd + rz * right]; };

function build(cb: CB) {
  const r = rel([-95.1, 740.2], 256), steel = paintMat('#2f3234', 0.5, 0.5), g = cb.ground(r(4.6, 0));
  const blk = (r0: number, r1: number, f0: number, f1: number, y0: number, y1: number, m: THREE.Material, solid = false) => {
    const fm = (f0 + f1) / 2, d = (f1 - f0) / 2, { F, L } = lineFrame(r(fm, r0), r(fm, r1)); cb.box(m, F, 0, L, -d, d, g + y0, g + y1); if (solid) cb.solid(F, 0, L, -d, d, g + y0, g + y1); };
  blk(-3.7, 3.7, 3.5, 5.7, 2.55, 2.7, paintMat('#f2f2ee', 0.7, 0)); blk(-3.75, 3.75, 3.45, 5.75, 2.7, 2.78, steel);
  for (const [lr, f] of [[-3.0, 3.7], [2.7, 3.7], [-3.0, 5.5], [2.7, 5.5]]) blk(lr - 0.05, lr + 0.05, f - 0.05, f + 0.05, 0, 2.55, steel, true);
  blk(-2.6, 2.6, 5.45, 5.5, 0.25, 2.3, new THREE.MeshStandardMaterial({ color: '#dfe6e8', transparent: true, opacity: 0.7, roughness: 0.3 }), true);
  blk(-3.3, -2.9, 3.8, 5.5, 0, 2.5, steel, true); blk(-3.32, -3.30, 3.9, 5.4, 0.3, 2.3, paintMat('#3a5a8a', 0.5, 0.1));
  blk(-0.6, 0.6, 4.7, 5.1, 0.4, 0.5, paintMat('#3e4a48', 0.6, 0.2)); blk(-0.15, 0.15, 4.8, 5.0, 0, 0.4, paintMat('#3e4a48', 0.6, 0.2));
  blk(1.6, 1.95, 4.5, 4.85, 0, 0.8, steel);
}

const mod: RefModule = { name: 'audit-r24', ids: [], build };
export default mod;
