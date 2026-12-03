// The old railway water tower (depósito de água) in the lot east of Rotunda Norte (findings_outer fixes[1] / new[0],
// photos 401 + 5). The tree pass drew a 14 m crown near here (trees.json -934.3,-327.7; dropped in trees.ts), but
// that LiDAR return is most likely the tall steel sculpture beside the tank, so the tank sits on its own round
// footprint on the 2023 ortho: centre (-937,-331), ~7 m across. Squat and low (photo 401): ~8 short thick square
// concrete piers (~3.3 m), a conical underside, a ~2.8 m weathered ochre tank with a slightly wider lip, a flat
// roof with a low railing; ~6.5 m overall. One Batch: 4 draw calls (piers, tank, weathering band, steel).
import * as THREE from 'three';
import type { Terrain } from '../ground';
import type { Physics } from '../../sim/physics';
import { Batch, stoneMat, paintMat, trs } from './kit';
import { lit } from './church';

export const WATER_TOWER = { x: -937, z: -331, d: 7 };

export function buildWaterTower(terrain: Terrain, phys: Physics): THREE.Group {
  const b = new Batch();
  const pier = lit(stoneMat('#a08866', false, 0.9));
  const tank = lit(stoneMat('#a27547', false, 0.92));
  const streak = lit(stoneMat('#8a6a48', false, 0.95));
  const steel = lit(paintMat('#3e3a36', 0.6, 0.5));
  const { x, z, d } = WATER_TOWER;
  const y = terrain.heightAt(x, z);
  const M = trs(x, y, z);
  const add = (m: THREE.Material, g: THREE.BufferGeometry, l: THREE.Matrix4) => b.add(m, g, M.clone().multiply(l));
  const R = d / 2, pierH = 3.3, coneH = 0.8, tankH = 2.8;
  const colR = R - 1.0;
  // ~8 short, thick square piers (photo 401)
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    add(pier, new THREE.BoxGeometry(0.6, pierH, 0.6), trs(Math.cos(a) * colR, pierH / 2, Math.sin(a) * colR, -a));
  }
  // conical underside flaring from the pier ring to the tank wall
  const t0 = pierH + coneH;
  add(tank, new THREE.CylinderGeometry(R, colR + 0.2, coneH, 28), trs(0, pierH + coneH / 2, 0));
  // tank wall with a darker weathered band low down, a slightly wider lip at the top and the flat roof
  add(streak, new THREE.CylinderGeometry(R, R, 0.5, 28, 1, true), trs(0, t0 + 0.25, 0));
  add(tank, new THREE.CylinderGeometry(R, R, tankH - 0.5, 28, 1, true), trs(0, t0 + 0.5 + (tankH - 0.5) / 2, 0));
  add(tank, new THREE.CylinderGeometry(R + 0.2, R + 0.2, 0.25, 28), trs(0, t0 + tankH + 0.12, 0));
  add(tank, new THREE.CylinderGeometry(0.6, 0.7, 0.25, 12), trs(0, t0 + tankH + 0.37, 0));
  // low railing round the roof edge
  const top = t0 + tankH + 0.25;
  add(steel, new THREE.TorusGeometry(R + 0.05, 0.025, 4, 40), trs(0, top + 0.6, 0, 0, 1, 1, 1, Math.PI / 2));
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    add(steel, new THREE.BoxGeometry(0.04, 0.6, 0.04), trs(Math.cos(a) * (R + 0.05), top + 0.3, Math.sin(a) * (R + 0.05)));
  }
  // steel downpipe on the tank and a ladder between the piers up to the underside
  add(steel, new THREE.CylinderGeometry(0.05, 0.05, tankH + coneH, 6), trs(-(R + 0.06), pierH + (tankH + coneH) / 2, 0.8));
  for (const dz of [-0.2, 0.2]) add(steel, new THREE.BoxGeometry(0.04, pierH + 0.4, 0.04), trs(-colR + 0.5, (pierH + 0.4) / 2, dz));
  for (let k = 0.3; k < pierH + 0.4; k += 0.3) add(steel, new THREE.CylinderGeometry(0.012, 0.012, 0.4, 4), trs(-colR + 0.5, k, 0, 0, 1, 1, 1, Math.PI / 2));
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    phys.world.createCollider(phys.R.ColliderDesc.cuboid(0.3, pierH / 2, 0.3).setTranslation(x + Math.cos(a) * colR, y + pierH / 2, z + Math.sin(a) * colR));
  }
  phys.world.createCollider(phys.R.ColliderDesc.cylinder((tankH + coneH) / 2, R).setTranslation(x, y + pierH + (tankH + coneH) / 2, z));
  return b.build('deposito-agua-rotunda-norte');
}
