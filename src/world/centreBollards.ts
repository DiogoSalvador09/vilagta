// Bollards down a road's centre line where Street View shows them (8 Dec 2026, road sweep rd043: Av. Municipio de
// Playa north of its zebra at (-986, -217), black posts with a white reflective band splitting the two lanes; the game
// had none). Positions on the game's centre line, read off the Street View frame (spacing ~4 m). Solid.
import * as THREE from 'three';
import type { Terrain } from './ground';

const SPOTS: [number, number][] = [[-986.3, -220.5], [-988.1, -224.0], [-989.8, -227.5], [-991.6, -231.0]];

export function buildCentreBollards(terrain: Terrain): { group: THREE.Group; collider: { verts: Float32Array; idx: Uint32Array } } {
  const black = new THREE.MeshStandardMaterial({ color: 0x1b1b1b, roughness: 0.6 }), white = new THREE.MeshStandardMaterial({ color: 0xeeeeea, roughness: 0.35 });
  const post = new THREE.CylinderGeometry(0.06, 0.07, 0.85, 10).translate(0, 0.425, 0), band = new THREE.CylinderGeometry(0.065, 0.065, 0.1, 10).translate(0, 0.68, 0);
  const mP = new THREE.InstancedMesh(post, black, SPOTS.length), mB = new THREE.InstancedMesh(band, white, SPOTS.length);
  const M = new THREE.Matrix4(), cv: number[] = [], ci: number[] = [];
  SPOTS.forEach(([x, z], i) => {
    const y = terrain.heightAt(x, z) + 0.04; M.makeTranslation(x, y, z); mP.setMatrixAt(i, M); mB.setMatrixAt(i, M);
    const b = cv.length / 3, h = 0.08;
    for (const [dx, dz] of [[-h, -h], [h, -h], [h, h], [-h, h]]) cv.push(x + dx, y, z + dz, x + dx, y + 0.85, z + dz);
    for (let f = 0; f < 4; f++) { const a = b + f * 2, c = b + ((f + 1) % 4) * 2; ci.push(a, c, a + 1, c, c + 1, a + 1); }
  });
  mP.castShadow = true;
  const group = new THREE.Group(); group.name = 'centre-bollards'; group.add(mP, mB);
  return { group, collider: { verts: new Float32Array(cv), idx: new Uint32Array(ci) } };
}
