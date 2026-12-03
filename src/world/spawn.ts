// Where the game starts: the riverfront avenue just east of the praça (shared by main.ts and the street furniture,
// which keeps the start clear of parked cars and props: the player's car and the two bikes stand there).
import * as THREE from 'three';
import type { World } from './data';
import type { Terrain } from './ground';

/** Spawn on the riverfront avenue just east of the praça, pointing along the road. */
export function spawnPoint(world: World): { x: number; z: number; h: number } {
  const want = new THREE.Vector2(150, 30);
  let best = { d: Infinity, x: 0, z: 0, h: 0 };
  for (const r of world.roads) {
    if (!r.drivable || r.cls === 'service' || r.cls === 'track') continue;
    for (let i = 0; i < r.pts.length / 2 - 1; i++) {
      const x = (r.pts[i * 2] + r.pts[i * 2 + 2]) / 2, z = (r.pts[i * 2 + 1] + r.pts[i * 2 + 3]) / 2;
      const d = want.distanceTo(new THREE.Vector2(x, z));
      const len = Math.hypot(r.pts[i * 2 + 2] - r.pts[i * 2], r.pts[i * 2 + 3] - r.pts[i * 2 + 1]);
      if (d < best.d && len > 12) {
        let h = Math.atan2(r.pts[i * 2 + 2] - r.pts[i * 2], r.pts[i * 2 + 3] - r.pts[i * 2 + 1]);
        if (r.oneway === -1) h += Math.PI;
        best = { d, x, z, h };
      }
    }
  }
  return { x: best.x, z: best.z, h: best.h };
}

/** Spawn on the riverfront avenue just east of the praça, pointing along the road. */
export function findSpawn(world: World, terrain: Terrain): { pos: THREE.Vector3; heading: number } {
  const b = spawnPoint(world);
  return { pos: new THREE.Vector3(b.x, terrain.heightAt(b.x, b.z) + 1.0, b.z), heading: b.h };
}
