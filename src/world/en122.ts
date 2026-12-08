// The EN122 over the salt marsh, as Street View shows it (road sweep, 8 Dec 2026: rd026-rd031): the cycle lane beside
// it is painted green (ground/masks.ts 'cyclegreen'), parted from the road by black bollards with a yellow reflective
// band every ~15 m, and the road is lit from that side only (one row of LED poles along the lane).
// Here: the bollards (0.35 m outside the asphalt's edge, on the lane's side, every 15 m; solid), and a test the lamp
// placement uses to drop the poles on the other side.
import * as THREE from 'three';
import type { World } from './data';
import type { Terrain } from './ground';

/** The lane: the one cycleway lying wholly in the EN122 corridor (masks.ts isEn122Lane's box). */
function lane(world: World): Float32Array | null {
  for (const r of world.roads) {
    if (r.cls !== 'cycleway') continue;
    const p = r.pts; let n = 0;
    for (let i = 0; i < p.length; i += 2) if (p[i] < -1000 && p[i] > -2030 && p[i + 1] < -240 && p[i + 1] > -2080) n++;
    if (n * 2 >= p.length * 0.9 && p.length >= 8) return p;
  }
  return null;
}
const segD = (x: number, z: number, ax: number, az: number, bx: number, bz: number) => {
  const ex = bx - ax, ez = bz - az, L2 = ex * ex + ez * ez || 1, t = Math.max(0, Math.min(1, ((x - ax) * ex + (z - az) * ez) / L2));
  return { d: Math.hypot(x - ax - ex * t, z - az - ez * t), px: ax + ex * t, pz: az + ez * t };
};
const distTo = (p: Float32Array, x: number, z: number) => { let b = 1e9; for (let i = 2; i < p.length; i += 2) b = Math.min(b, segD(x, z, p[i - 2], p[i - 1], p[i], p[i + 1]).d); return b; };

/** A lamp the town's rule put on the EN122's far side from the lane (within 12 m of the road, > 8 m from the lane). */
export function en122FarSide(world: World): (x: number, z: number) => boolean {
  const L = lane(world); if (!L) return () => false;
  const road = world.roads.filter((r) => r.drivable && r.cls === 'primary' && Array.from({ length: r.pts.length / 2 }, (_, k) => distTo(L, r.pts[k * 2], r.pts[k * 2 + 1])).some((d) => d < 10));
  return (x, z) => {
    if (distTo(L, x, z) < 8) return false;
    return road.some((r) => distTo(r.pts, x, z) < 12);
  };
}

export function buildEn122Bollards(world: World, terrain: Terrain): { group: THREE.Group; collider: { verts: Float32Array; idx: Uint32Array } } | null {
  const L = lane(world); if (!L) return null;
  const roads = world.roads.filter((r) => r.drivable && r.cls === 'primary');
  const spots: [number, number][] = [];
  let acc = 7.5;
  for (let i = 2; i < L.length; i += 2) {
    const ax = L[i - 2], az = L[i - 1], bx = L[i], bz = L[i + 1], len = Math.hypot(bx - ax, bz - az);
    for (let s = acc; s < len; s += 15) {
      const x = ax + (bx - ax) * s / len, z = az + (bz - az) * s / len;
      // the road's nearest point and edge; the bollard just outside it, toward the lane
      let best: { d: number; px: number; pz: number; hw: number } | null = null;
      for (const r of roads) for (let k = 2; k < r.pts.length; k += 2) { const q = segD(x, z, r.pts[k - 2], r.pts[k - 1], r.pts[k], r.pts[k + 1]); if (!best || q.d < best.d) best = { ...q, hw: r.width / 2 }; }
      if (!best || best.d > 9 || best.d < 0.5) continue;
      const nx = (x - best.px) / best.d, nz = (z - best.pz) / best.d, o = best.hw + 0.35;
      spots.push([best.px + nx * o, best.pz + nz * o]);
    }
    acc = ((acc - len) % 15 + 15) % 15;
  }
  const black = new THREE.MeshStandardMaterial({ color: 0x1b1b1b, roughness: 0.6 }), yellow = new THREE.MeshStandardMaterial({ color: 0xe8c21e, roughness: 0.4, emissive: 0x332a00 });
  const post = new THREE.CylinderGeometry(0.07, 0.08, 0.9, 10).translate(0, 0.45, 0), band = new THREE.CylinderGeometry(0.075, 0.075, 0.12, 10).translate(0, 0.72, 0);
  const mP = new THREE.InstancedMesh(post, black, spots.length), mB = new THREE.InstancedMesh(band, yellow, spots.length);
  const M = new THREE.Matrix4(), cv: number[] = [], ci: number[] = [];
  spots.forEach(([x, z], i) => {
    const y = terrain.heightAt(x, z); M.makeTranslation(x, y, z); mP.setMatrixAt(i, M); mB.setMatrixAt(i, M);
    // collider: a thin box
    const b = cv.length / 3, h = 0.09;
    for (const [dx, dz] of [[-h, -h], [h, -h], [h, h], [-h, h]]) cv.push(x + dx, y, z + dz, x + dx, y + 0.9, z + dz);
    for (let f = 0; f < 4; f++) { const a = b + f * 2, c = b + ((f + 1) % 4) * 2; ci.push(a, c, a + 1, c, c + 1, a + 1); }
  });
  mP.castShadow = true; mP.receiveShadow = true; mB.receiveShadow = true;
  const group = new THREE.Group(); group.name = 'en122-bollards'; group.add(mP, mB);
  return { group, collider: { verts: new Float32Array(cv), idx: new Uint32Array(ci) } };
}
