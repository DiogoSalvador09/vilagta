import * as THREE from 'three';

// Small things stop casting a sun shadow once they are away from the player. The sun's shadow map covers ~220 m
// around the player and drew ~420 casters every frame, ~120 of them under 3 m across (benches, bollards, signs,
// chairs, bits of facade) 40+ m off, where their shadow is a few pixels at most (perf 4 Dec, Diogo: 'no chops').
// A mesh under SMALL m radius casts while within NEAR + radius * PER of the player; bigger ones (buildings, trees'
// instanced sets) always do. Only meshes that cast a shadow when listed are managed; the list is refreshed every
// ~10 s (landmarks and props stream in), the distances every 0.25 s. `shadowCull.on = false` puts every one back.
const SMALL = 3, NEAR = 30, PER = 8;

export const shadowCull = { on: true };

export function makeShadowCull(scene: THREE.Scene) {
  let list: { m: THREE.Mesh; c: THREE.Vector3; r: number; reach2: number }[] = [];
  let listT = -1e9, t = -1e9, wasOn = true;
  const s = new THREE.Sphere(), sc = new THREE.Vector3();
  const build = () => {
    for (const e of list) e.m.castShadow = true;   // back as found before re-listing
    list = [];
    scene.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh || !m.castShadow || (m as THREE.InstancedMesh).isInstancedMesh || (m as THREE.SkinnedMesh).isSkinnedMesh || !m.geometry) return;
      if (!m.geometry.boundingSphere) m.geometry.computeBoundingSphere();
      m.getWorldScale(sc);
      const r = m.geometry.boundingSphere!.radius * Math.max(Math.abs(sc.x), Math.abs(sc.y), Math.abs(sc.z));
      if (r >= SMALL) return;
      s.copy(m.geometry.boundingSphere!).applyMatrix4(m.matrixWorld);
      const reach = NEAR + r * PER;
      list.push({ m, c: s.center.clone(), r, reach2: reach * reach });
    });
  };
  return (time: number, focus: THREE.Vector3) => {
    if (!shadowCull.on) { if (wasOn) { for (const e of list) e.m.castShadow = true; wasOn = false; } return; }
    wasOn = true;
    if (time - listT > 10) { listT = time; build(); }
    if (time - t < 0.25) return;
    t = time;
    for (const e of list) {
      const dx = e.c.x - focus.x, dz = e.c.z - focus.z;
      e.m.castShadow = dx * dx + dz * dz < e.reach2;
    }
  };
}
