// The four tall cast-iron candelabra of the Praça Marquês de Pombal (findings_old new[0] / fixes[0]): one on each
// diagonal of the obelisk at praça-frame (e,s) = (±15, ±15) m, i.e. world (24.7,14.7) (-4.2,22.6) (16.8,-14.3)
// (-12.1,-6.4), placed from photo parallax (Commons 161/463/464, Vitor Oliveira CC BY-SA 2.0, Kolforn CC BY-SA 4.0).
// Very dark green iron (#1f2a22): moulded base, fluted shaft tapering to ~0.12 m, collar at ~5.3 m, four S-scrolled
// arms with hexagonal Portuguese lanterns at ~5.6-6.0 m and a central lantern + finial up to ~7 m.
// All four are merged into one Batch: 2 draw calls (iron + glass) for the whole set.
import * as THREE from 'three';
import type { Terrain } from '../ground';
import type { Physics } from '../../sim/physics';
import { Batch, lathe, paintMat, trs } from './kit';
import { PRACA } from './obelisk';
import { glowMat, lit } from './church';

export function buildCandelabra(terrain: Terrain, phys: Physics): THREE.Group {
  const b = new Batch();
  const iron = lit(paintMat('#1f2a22', 0.55, 0.35));
  const glass = glowMat();
  const c = Math.cos(PRACA.rot), s = Math.sin(PRACA.rot);
  // base + fluted shaft profile (radius, height)
  const shaft = lathe([
    [0.001, 0], [0.34, 0], [0.34, 0.12], [0.28, 0.18], [0.26, 0.5], [0.3, 0.56], [0.2, 0.66], [0.16, 0.8],
    [0.14, 1.1], [0.18, 1.18], [0.13, 1.3], [0.115, 4.9], [0.15, 5.0], [0.12, 5.1], [0.17, 5.3], [0.09, 5.4],
    [0.08, 6.1], [0.001, 6.1],
  ], 12);
  // a hexagonal lantern: cap, glass, bottom cone (local origin at its foot)
  const lantern = (add: (mat: THREE.Material, g: THREE.BufferGeometry, m: THREE.Matrix4) => void, M: THREE.Matrix4, big = 1) => {
    const k = big;
    add(iron, new THREE.CylinderGeometry(0.03 * k, 0.1 * k, 0.12 * k, 6), M.clone().multiply(trs(0, 0.06 * k, 0)));
    add(glass, new THREE.CylinderGeometry(0.2 * k, 0.13 * k, 0.42 * k, 6), M.clone().multiply(trs(0, 0.33 * k, 0)));
    add(iron, new THREE.CylinderGeometry(0.04 * k, 0.25 * k, 0.16 * k, 6), M.clone().multiply(trs(0, 0.62 * k, 0)));
    add(iron, new THREE.SphereGeometry(0.05 * k, 6, 4), M.clone().multiply(trs(0, 0.73 * k, 0)));
  };
  const addM = (mat: THREE.Material, g: THREE.BufferGeometry, m: THREE.Matrix4) => b.add(mat, g, m);
  // one S-scrolled arm: a tube along a curve from the collar out to the lantern seat
  const arm = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.08, 5.25, 0), new THREE.Vector3(0.35, 5.05, 0), new THREE.Vector3(0.6, 5.2, 0),
    new THREE.Vector3(0.72, 5.5, 0), new THREE.Vector3(0.75, 5.62, 0),
  ]), 12, 0.035, 5);
  const curl = new THREE.TorusGeometry(0.1, 0.022, 4, 10, Math.PI * 1.5);
  for (const [e, ss] of [[15, 15], [-15, 15], [15, -15], [-15, -15]]) {
    const x = PRACA.x + e * c + ss * s, z = PRACA.z - e * s + ss * c;
    const y = terrain.heightAt(x, z);
    const M = trs(x, y, z, PRACA.rot + Math.PI / 4);
    b.add(iron, shaft, M);
    for (let i = 0; i < 4; i++) {
      const R = M.clone().multiply(trs(0, 0, 0, (i * Math.PI) / 2));
      b.add(iron, arm, R);
      b.add(iron, curl, R.clone().multiply(trs(0.3, 5.0, 0)));
      lantern(addM, R.clone().multiply(trs(0.75, 5.62, 0)));
    }
    lantern(addM, M.clone().multiply(trs(0, 6.1, 0)), 1.1);
    b.add(iron, new THREE.ConeGeometry(0.035, 0.3, 6), M.clone().multiply(trs(0, 7.05, 0)));
    phys.world.createCollider(phys.R.ColliderDesc.cylinder(1.5, 0.3).setTranslation(x, y + 1.5, z));
  }
  return b.build('candelabros-praca');
}
