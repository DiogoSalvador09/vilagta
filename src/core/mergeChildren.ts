// Draw-call saver: under every node of a subtree, the node's direct mesh children that share a material
// (and the same vertex attributes) are merged into one mesh. Moving parts are always groups (wheel spin,
// steer pivots), so merging only siblings never welds things that move relative to each other.
// Unlike vrsa/optimize.js this keeps every attribute (the car paint shader needs its zone attributes).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export function mergeChildren(root: THREE.Object3D): number {
  let saved = 0;
  const nodes: THREE.Object3D[] = [];
  root.traverse((o) => nodes.push(o));
  for (const node of nodes) {
    const groups = new Map<string, THREE.Mesh[]>();
    for (const c of node.children) {
      const m = c as THREE.Mesh;
      if (!m.isMesh || (m as THREE.SkinnedMesh).isSkinnedMesh || (m as THREE.InstancedMesh).isInstancedMesh || Array.isArray(m.material) || m.children.length) continue;
      const g = m.geometry;
      const key = `${(m.material as THREE.Material).uuid}|${Object.keys(g.attributes).sort().join(',')}|${g.index ? 'i' : 'n'}|${m.castShadow ? 1 : 0}|${m.renderOrder}`;
      let a = groups.get(key); if (!a) groups.set(key, (a = [])); a.push(m);
    }
    for (const list of groups.values()) {
      if (list.length < 2) continue;
      const geos = list.map((m) => { m.updateMatrix(); return m.geometry.clone().applyMatrix4(m.matrix); });
      const merged = mergeGeometries(geos, false);
      if (!merged) continue;
      merged.computeBoundingSphere();
      const out = new THREE.Mesh(merged, list[0].material);
      out.castShadow = list[0].castShadow; out.receiveShadow = list[0].receiveShadow; out.renderOrder = list[0].renderOrder;
      for (const m of list) node.remove(m);
      node.add(out);
      saved += list.length - 1;
    }
  }
  return saved;
}
