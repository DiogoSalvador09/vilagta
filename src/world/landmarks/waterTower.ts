// The old railway water tower (depósito de água) in the lot east of Rotunda Norte (findings_outer fixes[1] / new[0],
// photos 401 + 5). Position = the LiDAR "crown" the tree pass used to draw here (trees.json -934.3,-327.7, h 14 m;
// that entry is dropped in trees.ts); diameter 7 m from the round blob on the 2023 ortho.
// Reinforced concrete: a ring of 8 slender square grey columns tied by ring beams, a squat rust-ochre cylindrical
// tank ~4 m tall with a flat top and a small cornice, a steel ladder on the side facing the roundabout (west).
// One Batch: 4 draw calls (column concrete, tank, dark streak band, steel).
import * as THREE from 'three';
import type { Terrain } from '../ground';
import type { Physics } from '../../sim/physics';
import { Batch, stoneMat, paintMat, trs } from './kit';
import { lit } from './church';

export const WATER_TOWER = { x: -934.3, z: -327.7, h: 14, d: 7 };

export function buildWaterTower(terrain: Terrain, phys: Physics): THREE.Group {
  const b = new Batch();
  const grey = lit(stoneMat('#a39a88', false, 0.9));
  const tank = lit(stoneMat('#a27547', false, 0.92));
  const streak = lit(stoneMat('#8a6a48', false, 0.95));
  const steel = lit(paintMat('#4a4643', 0.6, 0.5));
  const { x, z, h, d } = WATER_TOWER;
  const y = terrain.heightAt(x, z);
  const M = trs(x, y, z);
  const add = (m: THREE.Material, g: THREE.BufferGeometry, l: THREE.Matrix4) => b.add(m, g, M.clone().multiply(l));
  const R = d / 2, tankH = 4, base = h - tankH - 0.35; // tank floor height
  const colR = R - 0.6;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    add(grey, new THREE.BoxGeometry(0.4, base, 0.4), trs(Math.cos(a) * colR, base / 2, Math.sin(a) * colR, -a));
  }
  // ring beams at mid height and under the tank, and footings
  for (const yy of [base * 0.5, base - 0.3]) add(grey, new THREE.TorusGeometry(colR, 0.18, 4, 24), trs(0, yy, 0, 0, 1, 1, 1, Math.PI / 2));
  // the tank's conical underside flaring from the column ring (photo 401)
  add(tank, new THREE.CylinderGeometry(R, colR - 0.1, 1.3, 28), trs(0, base + 0.35 - 0.65, 0));
  // tank: body, dark weathering band at the bottom, cornice and flat roof
  add(tank, new THREE.CylinderGeometry(R, R, tankH - 0.6, 28, 1, true), trs(0, base + 0.35 + 0.6 + (tankH - 0.6) / 2, 0));
  add(streak, new THREE.CylinderGeometry(R, R - 0.05, 0.6, 28, 1, true), trs(0, base + 0.35 + 0.3, 0));
  add(tank, new THREE.CylinderGeometry(R + 0.25, R + 0.25, 0.3, 28), trs(0, h - 0.15, 0));
  add(streak, new THREE.CylinderGeometry(R + 0.1, R + 0.25, 0.12, 28), trs(0, h - 0.36, 0));
  // ladder on the west side (towards the roundabout), from the ground to the roof
  const lx = -(R + 0.35);
  for (const dz of [-0.22, 0.22]) add(steel, new THREE.BoxGeometry(0.05, h, 0.05), trs(lx, h / 2, dz));
  for (let k = 0.3; k < h; k += 0.3) add(steel, new THREE.CylinderGeometry(0.015, 0.015, 0.44, 4), trs(lx, k, 0, 0, 1, 1, 1, Math.PI / 2));
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    phys.world.createCollider(phys.R.ColliderDesc.cuboid(0.2, base / 2, 0.2).setTranslation(x + Math.cos(a) * colR, y + base / 2, z + Math.sin(a) * colR));
  }
  phys.world.createCollider(phys.R.ColliderDesc.cylinder(tankH / 2, R).setTranslation(x, y + base + tankH / 2, z));
  return b.build('deposito-agua-rotunda-norte');
}
