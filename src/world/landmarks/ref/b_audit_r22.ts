// Objects the random Street View audit found missing in round 22 (9 Dec 2026; the game camera at the real pano
// position), from Google Street View (2026-05, reference only; data/sv-look r22_15). No OSM ways:
//  - Av. das Comunidades Portuguesas (pano (-785.5, 259.2) looking 74): ~16 m out, behind the far pavement, a row of
//    single-storey prefab cabins in pale grey horizontal cladding on a dark base, flat roofs, small windows: one at the
//    left edge, a long one left of centre, a gap with a tree and two big grey bins, another at the right; a temporary
//    mesh site fence along the front of the left ones.
import * as THREE from 'three';
import type { CB, P } from './kit';
import type { RefModule } from './index';
import { paintMat, textTex } from './kit';
import { lineFrame } from './en125Kit';

const rel = (pano: P, hdDeg: number) => { const h = hdDeg * Math.PI / 180, fx = Math.sin(h), fz = -Math.cos(h), rx = -fz, rz = fx;
  return (fwd: number, right: number): P => [pano[0] + fx * fwd + rx * right, pano[1] + fz * fwd + rz * right]; };

function build(cb: CB) {
  const r = rel([-785.5, 259.2], 74);
  const clad = textTex(64, 64, (x) => { for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? '#dfe2e2' : '#e8eaea'; x.fillRect(0, i * 8, 64, 8); x.fillStyle = 'rgba(0,0,0,0.12)'; x.fillRect(0, i * 8 + 7, 64, 1); } });
  clad.wrapS = clad.wrapT = THREE.RepeatWrapping;
  const wall = new THREE.MeshStandardMaterial({ map: clad, roughness: 0.7 }), base = paintMat('#3a3c3e', 0.8, 0), roof = paintMat('#5a5e62', 0.7, 0.2);
  const frame = paintMat('#f4f4f1', 0.6, 0), glass = paintMat('#3a4450', 0.2, 0.3);
  // cabins across the view: [right0, right1, windows at right-offsets]
  const cabins: [number, number, number[]][] = [[-13.4, -9.6, [-11.4]], [-9.4, 2.0, [-7.6, -2.7]], [9.0, 13.4, [11.0]]];
  for (const [r0, r1, wins] of cabins) {
    const { F, L } = lineFrame(r(16, r0), r(16, r1)), g = cb.ground(r(16, (r0 + r1) / 2));
    cb.box(wall, F, 0, L, -4, 0, g + 0.3, g + 2.8); cb.box(base, F, 0, L, -3.95, 0.02, g, g + 0.3);
    cb.box(roof, F, -0.15, L + 0.15, -4.15, 0.15, g + 2.8, g + 2.95); cb.solid(F, 0, L, -4, 0, g, g + 2.95);
    for (const w of wins) { const s = w - r0; cb.box(frame, F, s - 0.55, s + 0.55, 0, 0.04, g + 1.2, g + 2.2); cb.box(glass, F, s - 0.47, s + 0.47, 0.03, 0.05, g + 1.28, g + 2.12); }
  }
  // the site fence along the front of the left cabins, and the two bins in the gap
  { const { F, L } = lineFrame(r(15.2, -13.4), r(15.2, 2.0)), g = cb.ground(r(15.2, -5)), post = paintMat('#9a9ea0', 0.4, 0.6);
    for (let s = 0; s <= L; s += 3.4) { cb.box(post, F, s - 0.02, s + 0.02, -0.02, 0.02, g, g + 2.0); cb.box(base, F, s - 0.3, s + 0.3, -0.12, 0.12, g, g + 0.12); }
    cb.box(new THREE.MeshStandardMaterial({ color: '#9aa0a2', transparent: true, opacity: 0.22, roughness: 0.6, side: THREE.DoubleSide }), F, 0, L, -0.004, 0.004, g + 0.1, g + 2.0); }
  for (const lr of [4.6, 7.4]) { const { F } = lineFrame(r(14, lr - 0.65), r(14, lr + 0.65)), g = cb.ground(r(14, lr)); cb.box(paintMat('#3d4246', 0.7, 0.1), F, 0, 1.3, -0.55, 0.55, g, g + 1.3); cb.solid(F, 0, 1.3, -0.55, 0.55, g, g + 1.3); }
}

const mod: RefModule = { name: 'audit-r22', ids: [], build };
export default mod;
