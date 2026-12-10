// Ground objects beyond the terrain surface: kerbs, raised sidewalks, painted lines on pitches/car parks.
// Called from the <ground> block in main.ts once the near ground material exists.
import type * as THREE from 'three';
import type { World } from '../data';
import { makeGroundMaterial, type Terrain } from '../ground';
import { roadNetwork } from '../roads';
import { buildKerbs } from './kerbs';
import { buildDecals } from './decals';
import type { GroundMasks } from './masks';
import type { GreenMap } from '../vegetation/green';

/**
 * Is (x, z) inside a pedestrian area (praça, promenade, pedestrian street)? Those are calçada at
 * ground level already, so no raised road sidewalk is built on top of them (it used to overlap the
 * riverfront promenade). Point-in-polygon with a bounding-box prefilter, holes respected.
 */
export function pedestrianTest(world: World): (x: number, z: number) => boolean {
  // (+ parking: a car park that meets the road has its bays at road level, no raised pavement or kerb between; Street
  //  View at Av. Doutor Álvaro Cunhal, 9 Dec 2026)
  const KINDS = new Set(['plaza', 'promenade', 'pedestrian', 'parking']);
  const inside = (p: Float32Array, x: number, z: number) => {
    let c = false;
    for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) {
      const xi = p[i], zi = p[i + 1], xj = p[j], zj = p[j + 1];
      if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c;
    }
    return c;
  };
  const polys = world.areas.filter((a) => KINDS.has(a.kind)).map((a) => {
    let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
    for (let i = 0; i < a.pts.length; i += 2) { x0 = Math.min(x0, a.pts[i]); x1 = Math.max(x1, a.pts[i]); z0 = Math.min(z0, a.pts[i + 1]); z1 = Math.max(z1, a.pts[i + 1]); }
    return { a, x0, z0, x1, z1 };
  });
  return (x, z) => polys.some(({ a, x0, z0, x1, z1 }) =>
    x >= x0 && x <= x1 && z >= z0 && z <= z1 && inside(a.pts, x, z) && !a.holes.some((h) => inside(h, x, z)));
}

export function groundExtras(world: World, terrain: Terrain, nearMat: THREE.MeshStandardMaterial): THREE.Object3D[] {
  const t0 = performance.now();
  const masks = nearMat.userData.masks as GroundMasks;
  const ortho = nearMat.userData.ortho as THREE.Texture;
  const green = (nearMat.userData.green ?? null) as GreenMap | null;
  const net = roadNetwork(world);
  const k = buildKerbs(net, terrain, makeGroundMaterial(masks, ortho, true, green), pedestrianTest(world));
  const decals = buildDecals(world, terrain);
  k.slabs.userData.collider = k.collider;
  console.info(`[ground] kerbs ${k.kerbs.geometry.index!.count / 3} tris, sidewalks ${k.slabs.geometry.index!.count / 3} tris, decals ${decals.geometry.index ? decals.geometry.index.count / 3 : 0} tris, collider ${k.collider.idx.length / 3} tris, ${(performance.now() - t0).toFixed(0)} ms`);
  return [k.kerbs, k.slabs, decals];
}
