// Turns a heavy imported model (hundreds of small meshes, 300k+ tris) into a few merged meshes per material,
// each wrapped in a THREE.LOD with a meshoptimizer-simplified far level. Huge draw-call + shadow-pass savings.
import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { MeshoptSimplifier } from 'meshoptimizer';

export const optimizerReady = MeshoptSimplifier.ready.then(() => { MeshoptSimplifier.useExperimentalFeatures = true; });
const cache = new Map();   // key -> [{ mat, levels:[geo...] }]

function clean(geo) {
  const g = new THREE.BufferGeometry();
  const pos = geo.attributes.position; g.setAttribute('position', pos.clone());
  if (geo.attributes.normal) g.setAttribute('normal', geo.attributes.normal.clone());
  const n = pos.count;
  g.setAttribute('uv', geo.attributes.uv ? geo.attributes.uv.clone() : new THREE.BufferAttribute(new Float32Array(n * 2), 2));
  if (geo.index) g.setIndex(geo.index.clone());
  if (!g.attributes.normal) g.computeVertexNormals();
  for (const k of Object.keys(g.attributes)) { const a = g.attributes[k]; if (a.isInterleavedBufferAttribute || a.normalized || !(a.array instanceof Float32Array)) g.setAttribute(k, new THREE.BufferAttribute(Float32Array.from({ length: a.count * a.itemSize }, (_, i) => a.getComponent ? a.getComponent(Math.floor(i / a.itemSize), i % a.itemSize) : a.array[i]), a.itemSize)); }
  return g.index ? g : mergeVertices(g);
}

function simplify(geo, ratio) {
  // weld by position only (CAD meshes split vertices at every hard edge, which blocks simplification)
  const p = new THREE.BufferGeometry(); p.setAttribute('position', geo.attributes.position.clone()); p.setIndex(geo.index.clone());
  const w = mergeVertices(p, 1e-4);
  const idx = new Uint32Array(w.index.array), pos = w.attributes.position.array;
  const target = Math.max(3, Math.floor(idx.length * ratio / 3) * 3);
  let [out] = MeshoptSimplifier.simplify(idx, pos, 3, target, 0.05, []);
  if (out.length > target * 1.6 && MeshoptSimplifier.simplifySloppy) out = MeshoptSimplifier.simplifySloppy(idx, pos, 3, null, target, 0.05)[0];   // meshoptimizer 1.x: vertex_lock argument
  w.setIndex(new THREE.BufferAttribute(out, 1));
  w.computeVertexNormals();
  w.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(w.attributes.position.count * 2), 2));
  w.computeBoundingSphere();
  return w;
}
/** Merge all meshes under `root` (bake transforms relative to root) by material. key: cache id for identical clones. */
export function mergeSubtree(root, key, { lodDist = 16, ratios = [0.18], shadow = true, skip = [], remap = null } = {}) {
  root.updateMatrixWorld(true);
  const inv = root.matrixWorld.clone().invert();
  const meshes = []; const walk = (o) => { if (skip.includes(o)) return; if (o.isMesh && !o.isSkinnedMesh && !Array.isArray(o.material) && o.visible) meshes.push(o); for (const c of o.children) walk(c); }; walk(root);
  if (meshes.length < 2) return;
  let groups = cache.get(key);
  if (!groups) {
    const byMat = new Map();
    for (const m of meshes) {
      const om = m.userData.origMat || m.material; const k = om.uuid; if (!byMat.has(k)) byMat.set(k, { mat: om, geos: [] });
      const g = clean(m.geometry); g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, m.matrixWorld)); byMat.get(k).geos.push(g);
    }
    groups = [];
    for (const { mat, geos } of byMat.values()) {
      const merged = mergeGeometries(geos, false); if (!merged) continue;
      merged.computeBoundingSphere();
      const tris = merged.index.count / 3;
      const levels = [merged];
      if (tris > 2000) for (const r of ratios) levels.push(simplify(merged, r));
      groups.push({ mat, levels });
    }
    cache.set(key, groups);
  }
  for (const m of meshes) m.parent.remove(m);
  for (const { mat, levels } of groups) {
    const material = remap ? remap(mat) : mat;
    const lod = new THREE.LOD();
    levels.forEach((geo, i) => { const me = new THREE.Mesh(geo, material); me.castShadow = shadow; me.receiveShadow = true; lod.addLevel(me, i * lodDist); });
    root.add(lod);
  }
}
