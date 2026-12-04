import * as THREE from 'three';

// One material drawn by both an InstancedMesh and a plain Mesh needs two shader variants, and three.js re-derives
// the material's program (getParameters / getProgram, ~20-50 us and ~2 KB of garbage each) every time consecutive
// draws switch between them: the esplanadas' metal and plastic (chairs instanced, frames and loose props plain)
// were re-derived ~80 times a frame (perf 4 Dec). The instanced users get their own copy of the material, which
// compiles to the same program (no new shader) and follows the original's colour / glow / opacity each frame.
// Checked again every ~10 s (props knocked loose become plain meshes).

const synced: [THREE.Material, THREE.Material][] = [];
const copies = new Map<THREE.Material, Map<string, THREE.Material>>();

/** What makes three.js build a different program for the same material: instancing, instance colours, skinning,
 *  vertex colours (rgb / rgba), tangents, morphs. */
const variant = (m: THREE.Mesh) => {
  const im = m as THREE.InstancedMesh, g = m.geometry;
  return [im.isInstancedMesh ? 1 : 0, im.instanceColor ? 1 : 0, (m as THREE.SkinnedMesh).isSkinnedMesh ? 1 : 0,
    g?.attributes.color ? g.attributes.color.itemSize : 0, g?.attributes.tangent ? 1 : 0, g?.morphAttributes.position ? 1 : 0].join('');
};

export function splitInstancedMaterials(root: THREE.Object3D) {
  const uses = new Map<THREE.Material, Map<string, THREE.Mesh[]>>();
  root.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh || Array.isArray(m.material) || !m.material) return;
    let e = uses.get(m.material);
    if (!e) uses.set(m.material, (e = new Map()));
    const k = variant(m);
    let l = e.get(k); if (!l) e.set(k, (l = [])); l.push(m);
  });
  for (const [mat, e] of uses) {
    if (e.size < 2) continue;
    // the biggest group keeps the original; each other variant gets its own copy (made once, reused)
    const groups = [...e.entries()].sort((a, b) => b[1].length - a[1].length);
    let per = copies.get(mat); if (!per) copies.set(mat, (per = new Map()));
    for (const [k, list] of groups.slice(1)) {
      let c = per.get(k);
      if (!c) {
        c = mat.clone();
        // clone() leaves out the shader hooks the game patches its lighting in with (sky light, cloud shadows,
        // wetness...) and deep-copies userData: the copy takes the very same hook, key and data, so it looks the
        // same and compiles to the program the original already has
        const o = mat as unknown as Record<string, unknown>, d = c as unknown as Record<string, unknown>;
        for (const f of ['onBeforeCompile', 'customProgramCacheKey', 'onBeforeRender']) if (Object.prototype.hasOwnProperty.call(o, f)) d[f] = o[f];
        c.userData = mat.userData;
        per.set(k, c); synced.push([mat, c]);
      }
      for (const m of list) m.material = c;
    }
  }
}
/** Each frame: the copies follow what the game changes on the originals (night glow, fades). */
export function syncSplitMaterials() {
  for (const [a, b] of synced) {
    const s = a as THREE.MeshStandardMaterial, d = b as THREE.MeshStandardMaterial;
    if (s.color && d.color && !d.color.equals(s.color)) d.color.copy(s.color);
    if (s.emissive && d.emissive && !d.emissive.equals(s.emissive)) d.emissive.copy(s.emissive);
    if (d.emissiveIntensity !== s.emissiveIntensity) d.emissiveIntensity = s.emissiveIntensity;
    if (d.opacity !== s.opacity) d.opacity = s.opacity;
    if (d.visible !== s.visible) d.visible = s.visible;
  }
}
