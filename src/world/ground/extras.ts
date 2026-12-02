// Ground objects beyond the terrain surface: kerbs, raised sidewalks, painted lines on pitches/car parks.
// Called from the <ground> block in main.ts once the near ground material exists.
import type * as THREE from 'three';
import type { World } from '../data';
import { makeGroundMaterial, type Terrain } from '../ground';
import { roadNetwork } from '../roads';
import { buildKerbs } from './kerbs';
import { buildDecals } from './decals';
import type { GroundMasks } from './masks';

export function groundExtras(world: World, terrain: Terrain, nearMat: THREE.MeshStandardMaterial): THREE.Object3D[] {
  const t0 = performance.now();
  const masks = nearMat.userData.masks as GroundMasks;
  const ortho = nearMat.userData.ortho as THREE.Texture;
  const net = roadNetwork(world);
  const k = buildKerbs(net, terrain, makeGroundMaterial(masks, ortho, true));
  const decals = buildDecals(world, terrain);
  console.info(`[ground] kerbs ${k.kerbs.geometry.index!.count / 3} tris, sidewalks ${k.slabs.geometry.index!.count / 3} tris, decals ${decals.geometry.index ? decals.geometry.index.count / 3 : 0} tris, ${(performance.now() - t0).toFixed(0)} ms`);
  return [k.kerbs, k.slabs, decals];
}
