// Merging a static landmark group into a few big meshes at load (perf, 4 Dec 2026: the photo-rebuilt houses alone
// were ~8600 meshes, 3600 draw calls a frame with the shadow pass, half the frame rate). The look is unchanged:
//  - plain opaque MeshStandardMaterials that differ only in colour become one material with vertex colours (the
//    colour is copied into every vertex), so a whole street of paint colours is one draw;
//  - merged per tile (TILE m) so the frustum still culls;
//  - fine parts (meshes of many tiny triangles: rails, louvres, frames) go in smaller tiles drawn only within
//    `detailDist` m (landmarks.ts cull reads userData.cullDist), where they are a few pixels;
//  - each part keeps its own cast/receive shadow flags;
//  - anything else (transparent, alpha-tested, custom shaders, indexed or multi-material geometry, lines, lights)
//    stays as it is, and so does any subtree whose root has `userData.keep = true` (moving parts: doors).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export interface MergeOpts {
  tile?: number; detailTile?: number; detailDist?: number;
  /** Meshes to leave out altogether (e.g. invisible collider stand-ins). */
  drop?: (m: THREE.Mesh) => boolean;
}

const plain = (m: THREE.Material): m is THREE.MeshStandardMaterial => {
  const s = m as THREE.MeshStandardMaterial;
  return !!s.isMeshStandardMaterial && !(s as THREE.MeshPhysicalMaterial).isMeshPhysicalMaterial && !s.transparent && s.visible
    && !s.vertexColors && s.onBeforeCompile === THREE.Material.prototype.onBeforeCompile && s.customProgramCacheKey === THREE.Material.prototype.customProgramCacheKey && !s.alphaMap && !s.emissiveMap
    && s.alphaTest === 0 && !s.lightMap && !s.displacementMap && Object.keys(s.defines ?? {}).every((k) => k === 'STANDARD');   // (three's own define)
};

const IDENT = new THREE.Matrix4();
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3();

export function mergeStatic(src: THREE.Object3D, o: MergeOpts = {}): THREE.Group {
  const TILE = o.tile ?? 120, DTILE = o.detailTile ?? 40, DIST = o.detailDist ?? 150;
  const out = new THREE.Group(); out.name = src.name; out.userData = src.userData;
  src.updateMatrixWorld(true);
  const groups = new Map<string, { mat: THREE.MeshStandardMaterial; geos: THREE.BufferGeometry[]; detail: boolean; cast: boolean; receive: boolean }>();
  const mats = new Map<string, THREE.MeshStandardMaterial>();
  const keep: THREE.Object3D[] = [];
  const meshes: THREE.Mesh[] = [];
  const walk = (n: THREE.Object3D) => {
    for (const c of [...n.children]) {
      if (c.userData.keep || !c.visible) { keep.push(c); continue; }   // (hidden now: code may show it later)
      const m = c as THREE.Mesh;
      if (m.isMesh && !(m as THREE.InstancedMesh).isInstancedMesh && !(m as THREE.SkinnedMesh).isSkinnedMesh && c.children.length === 0) meshes.push(m);
      else if (c.type === 'Group' || c.type === 'Object3D') walk(c);
      else keep.push(c);   // lines, sprites, lights, instanced meshes, meshes with children: as they are
    }
  };
  walk(src);
  for (const m of meshes) {
    if (o.drop?.(m)) { m.geometry.dispose(); continue; }
    const mat = m.material as THREE.Material, geo = m.geometry, pos = geo.attributes.position;
    if (Array.isArray(m.material) || !plain(mat) || geo.index || !pos || !geo.attributes.normal || !geo.attributes.uv
      || Object.keys(geo.attributes).length !== 3 || geo.groups.length > 1 || m.visible === false || m.onBeforeRender !== THREE.Object3D.prototype.onBeforeRender) { keep.push(m); continue; }
    const g = geo.clone();
    if (!m.matrixWorld.equals(IDENT)) g.applyMatrix4(m.matrixWorld);
    // a mesh of many small triangles is fine detail
    const n = pos.count / 3, step = Math.max(1, Math.floor(n / 400));
    let area = 0, k = 0;
    const P = g.attributes.position;
    for (let i = 0; i < n; i += step, k++) { _a.fromBufferAttribute(P, i * 3); _b.fromBufferAttribute(P, i * 3 + 1).sub(_a); _c.fromBufferAttribute(P, i * 3 + 2).sub(_a); area += _b.cross(_c).length() / 2; }
    const detail = n > 60 && area / Math.max(1, k) < 0.03;
    const col = mat.color, cols = new Float32Array(pos.count * 3);
    for (let i = 0; i < pos.count; i++) { cols[i * 3] = col.r; cols[i * 3 + 1] = col.g; cols[i * 3 + 2] = col.b; }
    g.setAttribute('color', new THREE.BufferAttribute(cols, 3));
    g.computeBoundingSphere();
    const ctr = g.boundingSphere!.center;
    const sig = [mat.map?.uuid, mat.bumpMap?.uuid, mat.bumpScale, mat.normalMap?.uuid, mat.normalScale.x, mat.normalScale.y, mat.roughnessMap?.uuid, mat.metalnessMap?.uuid, mat.aoMap?.uuid, mat.aoMapIntensity,
      mat.envMap?.uuid, mat.roughness.toFixed(3), mat.metalness.toFixed(3), mat.side, mat.shadowSide, mat.emissive.getHexString(), mat.emissiveIntensity, mat.envMapIntensity, mat.flatShading,
      mat.polygonOffset, mat.polygonOffsetFactor, mat.polygonOffsetUnits, mat.depthWrite, mat.depthTest, mat.colorWrite, mat.fog, mat.toneMapped, mat.dithering, mat.wireframe].join('|');
    let um = mats.get(sig);
    if (!um) { um = mat.clone(); um.color.set('#ffffff'); um.vertexColors = true; mats.set(sig, um); }
    const T = detail ? DTILE : TILE;
    const key = `${Math.floor(ctr.x / T)},${Math.floor(ctr.z / T)}|${detail ? 1 : 0}|${m.castShadow ? 1 : 0}${m.receiveShadow ? 1 : 0}|${m.renderOrder}|${m.layers.mask}|${sig}`;
    let e = groups.get(key);
    if (!e) groups.set(key, (e = { mat: um, geos: [], detail, cast: m.castShadow, receive: m.receiveShadow }));
    e.geos.push(g);
    (e as { order?: number; layers?: number }).order = m.renderOrder; (e as { layers?: number }).layers = m.layers.mask;
  }
  for (const e of groups.values()) {
    const geo = mergeGeometries(e.geos, false);
    for (const g of e.geos) g.dispose();
    if (!geo) continue;
    geo.computeBoundingSphere();
    const mesh = new THREE.Mesh(geo, e.mat);
    mesh.castShadow = e.cast; mesh.receiveShadow = e.receive;
    mesh.renderOrder = (e as { order?: number }).order ?? 0; mesh.layers.mask = (e as { layers?: number }).layers ?? 1;
    mesh.name = (src.name || 'merged') + (e.detail ? '-detail' : '-merged');
    if (e.detail) mesh.userData.cullDist = DIST;
    out.add(mesh);
  }
  // the rest keeps its place in the world
  for (const c of keep) { const w = c.matrixWorld.clone(); c.removeFromParent(); w.decompose(c.position, c.quaternion, c.scale); out.add(c); }
  return out;
}
