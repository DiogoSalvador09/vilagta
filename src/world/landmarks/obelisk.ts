// Obelisco da Praça Marquês de Pombal (1776, to D. José I): a limestone needle "50 palmos" high on a square
// pedestal with inscription panels, three octagonal steps on a low octagonal platform ringed by eight stone
// bollards hung with iron chain, crowned with an iron armillary sphere and royal crown (refs: Commons photos
// by Vitor Oliveira; the 2023 DGT ortho puts it at the diagonals' crossing of the square).
import * as THREE from 'three';
import type { Terrain } from '../ground';
import type { Physics } from '../../sim/physics';
import { Batch, beam, lathe, paintMat, stoneMat, trs } from './kit';

/** Centre of the square = crossing of the plaza polygon's diagonals. Grid rotation of the Pombaline town. */
export const PRACA = { x: 6.3, z: 4.15, rot: 0.267 };

export function buildObelisk(terrain: Terrain, phys: Physics): THREE.Group {
  const b = new Batch();
  const lime = stoneMat('#e4dccb');
  const limeDark = stoneMat('#d3c8b2');
  const plat = stoneMat('#d8d0c0', true, 0.9);
  const iron = paintMat('#1c1d1f', 0.5, 0.6);
  const gold = paintMat('#b38a3e', 0.35, 0.9);
  b.setUV(lime, 1.6); b.setUV(plat, 1.2);

  const oct = (r: number, h: number, y: number, mat: THREE.Material) =>
    b.add(mat, new THREE.CylinderGeometry(r, r, h, 8), trs(0, y + h / 2, 0, Math.PI / 8));
  const sq = (w: number, h: number, y: number, mat: THREE.Material = lime) => b.box(mat, w, h, w, 0, y, 0);

  // Platform + steps.
  oct(5.9, 0.24, -0.06, plat);
  oct(3.45, 0.2, 0.18, lime);
  oct(2.95, 0.2, 0.38, lime);
  oct(2.45, 0.2, 0.58, lime);
  // Pedestal.
  sq(2.3, 0.14, 0.78, limeDark);
  sq(2.15, 0.1, 0.92);
  sq(1.98, 0.08, 1.02);
  sq(1.86, 2.1, 1.1);
  // Inscription plates on the four faces.
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    b.add(limeDark, new THREE.BoxGeometry(1.15, 1.25, 0.05), trs(Math.sin(a) * 0.94, 2.2, Math.cos(a) * 0.94, a));
    b.add(lime, new THREE.BoxGeometry(1.27, 0.07, 0.07), trs(Math.sin(a) * 0.95, 2.86, Math.cos(a) * 0.95, a));
    b.add(lime, new THREE.BoxGeometry(1.27, 0.07, 0.07), trs(Math.sin(a) * 0.95, 1.55, Math.cos(a) * 0.95, a));
  }
  // Cornice.
  sq(2.0, 0.1, 3.2);
  sq(2.2, 0.08, 3.3, limeDark);
  sq(2.34, 0.14, 3.38);
  // Upper plinth with its own small cornice and the needle's moulded foot.
  sq(1.5, 0.12, 3.52, limeDark);
  sq(1.4, 0.72, 3.64);
  sq(1.58, 0.1, 4.36);
  sq(1.66, 0.08, 4.46, limeDark);
  sq(1.3, 0.12, 4.54);
  sq(1.18, 0.12, 4.66);
  // Needle (square frustum) + pyramidion.
  const nb = 1.04, nt = 0.6, y0 = 4.78, y1 = 11.75;
  b.add(lime, new THREE.CylinderGeometry(nt / Math.SQRT2, nb / Math.SQRT2, y1 - y0, 4, 1), trs(0, (y0 + y1) / 2, 0, Math.PI / 4));
  b.add(lime, new THREE.CylinderGeometry(0.0, nt / Math.SQRT2 + 0.02, 0.5, 4, 1), trs(0, y1 + 0.25, 0, Math.PI / 4));

  // Iron finial: stem, armillary sphere, royal crown.
  const fy = y1 + 0.4;
  b.cyl(iron, 0.05, 0.07, 0.55, 0, fy, 0, 10);
  b.add(gold, lathe([[0, 0], [0.16, 0.0], [0.18, 0.05], [0.1, 0.1], [0, 0.12]], 14), trs(0, fy + 0.45, 0));
  const sc = fy + 1.0, R = 0.42;
  for (const [rx, ry, rz] of [[0, 0, 0], [Math.PI / 2, 0, 0], [Math.PI / 2, Math.PI / 2, 0], [0.41, 0, 0.0], [Math.PI / 2, Math.PI / 4, 0], [Math.PI / 2, -Math.PI / 4, 0]]) {
    b.add(rx === 0.41 ? gold : iron, new THREE.TorusGeometry(R, rx === 0.41 ? 0.04 : 0.025, 6, 32), trs(0, sc, 0, ry, 1, 1, 1, rx, rz));
  }
  b.add(gold, new THREE.SphereGeometry(0.09, 12, 8), trs(0, sc, 0));
  b.cyl(iron, 0.02, 0.02, 0.9, 0, sc - 0.45, 0, 6);
  // Crown: band, eight arches meeting under an orb and cross.
  const cy = sc + R + 0.05;
  b.cyl(gold, 0.25, 0.2, 0.14, 0, cy, 0, 16);
  for (let i = 0; i < 4; i++) b.add(gold, new THREE.TorusGeometry(0.22, 0.018, 5, 20, Math.PI), trs(0, cy + 0.14, 0, (i * Math.PI) / 4));
  b.add(iron, new THREE.SphereGeometry(0.2, 14, 10), trs(0, cy + 0.2, 0, 0, 1, 0.9, 1));
  b.add(gold, new THREE.SphereGeometry(0.06, 10, 8), trs(0, cy + 0.42, 0));
  b.box(gold, 0.03, 0.22, 0.03, 0, cy + 0.46, 0);
  b.box(gold, 0.14, 0.03, 0.03, 0, cy + 0.58, 0);

  // Eight bollards at the platform's corners, linked with sagging chain.
  const bR = 5.35;
  const posts: THREE.Vector3[] = [];
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4 + Math.PI / 8;
    const x = Math.cos(a) * bR, z = Math.sin(a) * bR;
    posts.push(new THREE.Vector3(x, 0.78, z));
    b.add(lime, lathe([[0, 0], [0.26, 0], [0.26, 0.1], [0.21, 0.16], [0.2, 0.78], [0.24, 0.84], [0.24, 0.92], [0.17, 0.98], [0.09, 1.06], [0.0, 1.1]], 16), trs(x, 0.18, z));
    b.add(iron, new THREE.TorusGeometry(0.06, 0.015, 4, 10), trs(x * 0.957, 0.96, z * 0.957, -a + Math.PI / 2));
  }
  for (let i = 0; i < 8; i++) {
    const p = posts[i], q = posts[(i + 1) % 8];
    const a = p.clone().multiplyScalar(0.957).setY(0.96), c = q.clone().multiplyScalar(0.957).setY(0.96);
    let prev = a;
    const N = 10;
    for (let k = 1; k <= N; k++) {
      const t = k / N;
      const pt = a.clone().lerp(c, t);
      pt.y -= Math.sin(Math.PI * t) * 0.32;
      b.add(iron, beam(prev, pt, 0.035));
      prev = pt;
    }
  }

  const grp = b.build('obelisk');
  const gy = terrain.heightAt(PRACA.x, PRACA.z);
  grp.position.set(PRACA.x, gy, PRACA.z);
  grp.rotation.y = PRACA.rot;

  // Colliders: the stepped pedestal and the bollards (the chains are knee-high: drive round, not through).
  const R_ = phys.R;
  const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), PRACA.rot);
  // The chained bollard ring as one low drum (a car stops against the chain), the pedestal as a box above it.
  phys.world.createCollider(R_.ColliderDesc.cylinder(0.55, bR + 0.2).setTranslation(PRACA.x, gy + 0.55, PRACA.z));
  phys.world.createCollider(R_.ColliderDesc.cuboid(1.05, 2.2, 1.05).setTranslation(PRACA.x, gy + 2.2, PRACA.z).setRotation({ x: q.x, y: q.y, z: q.z, w: q.w }));
  return grp;
}
