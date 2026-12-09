// Objects the random Street View audit found missing in round 16 (9 Dec 2026; the game camera at the real pano
// position), from Google Street View (2026-05, reference only; data/sv-look r16_9). No OSM ways:
//  - Av. Fernando Salgueiro Maia by the retail park (pano (-1283.1, 325.6) looking 164): ~15 m out, left of centre, a
//    grey concrete transformer kiosk (~5 m wide, ~3.2 m high, a narrower top course, louvred steel doors); right of it
//    a white rendered utility block (~2.5 m wide, ~3 m high); further right a chain-link compound (~2 m) round a yellow
//    generator set (~4 m long, ~1.9 m high). The game had a bare paved plaza there.
import * as THREE from 'three';
import type { CB, P } from './kit';
import type { RefModule } from './index';
import { paintMat } from './kit';
import { lineFrame } from './en125Kit';

const rel = (pano: P, hdDeg: number) => { const h = hdDeg * Math.PI / 180, fx = Math.sin(h), fz = -Math.cos(h), rx = -fz, rz = fx;
  return (fwd: number, right: number): P => [pano[0] + fx * fwd + rx * right, pano[1] + fz * fwd + rz * right]; };

function build(cb: CB) {
  const r = rel([-1283.1, 325.6], 164);
  // a block between two right-offsets, from fwd f0 to f1 (frames along the pano's right axis, symmetric offsets)
  const blk = (r0: number, r1: number, f0: number, f1: number, y0: number, y1: number, m: THREE.Material, solid = true) => {
    const fm = (f0 + f1) / 2, d = (f1 - f0) / 2, { F, L } = lineFrame(r(fm, r0), r(fm, r1)), g = cb.ground(r(fm, (r0 + r1) / 2));
    cb.box(m, F, 0, L, -d, d, g + y0, g + y1); if (solid) cb.solid(F, 0, L, -d, d, g + y0, g + y1);
  };
  const conc = paintMat('#a7a9a6', 0.95, 0), door = paintMat('#8e9192', 0.6, 0.4), white = paintMat('#efeee9', 0.85, 0);
  blk(-5.7, -0.6, 14.8, 17.8, -0.2, 3.2, conc); blk(-5.2, -1.1, 15.2, 17.4, 3.2, 3.7, conc);
  blk(-5.5, -0.8, 14.75, 14.8, 0.15, 2.6, door, false);
  for (let y = 2.45; y > 0.3; y -= 0.12) blk(-5.4, -0.9, 14.7, 14.75, y, y + 0.03, paintMat('#6f7274', 0.6, 0.4), false);
  blk(-0.4, -0.15, 14.6, 15.0, 0, 1.2, white);
  blk(0.9, 3.4, 15.0, 18.0, -0.2, 3.0, white);
  // the generator compound
  const post = paintMat('#7d8284', 0.5, 0.6), mesh = new THREE.MeshStandardMaterial({ color: '#8a9092', transparent: true, opacity: 0.3, roughness: 0.6, side: THREE.DoubleSide });
  for (const [a, b] of [[[12.5, 4.3], [12.5, 10.5]], [[12.5, 4.3], [17, 4.3]], [[12.5, 10.5], [17, 10.5]]] as [number, number][][]) {
    const { F, L } = lineFrame(r(a[0], a[1]), r(b[0], b[1])), g = cb.ground(r(a[0], a[1]));
    for (let s = 0; s <= L; s += 2.5) cb.box(post, F, s - 0.03, s + 0.03, -0.03, 0.03, g, g + 2.0);
    cb.box(mesh, F, 0, L, -0.005, 0.005, g + 0.05, g + 2.0); cb.box(post, F, 0, L, -0.02, 0.02, g + 1.96, g + 2.0); cb.solid(F, 0, L, -0.05, 0.05, g, g + 2.0);
  }
  blk(5.1, 9.0, 13.6, 15.0, 0, 1.9, paintMat('#e8c23a', 0.6, 0.2));
  for (let y = 0.5; y < 1.7; y += 0.18) blk(7.6, 8.8, 13.58, 13.6, y, y + 0.05, paintMat('#8a7a3a', 0.7, 0.2), false);
}

const mod: RefModule = { name: 'audit-r16', ids: [], build };
export default mod;
