// Merging a static landmark group into a few big meshes at load (perf, 4 Dec 2026: the photo-rebuilt houses alone
// were ~8600 meshes, 3600 draw calls a frame with the shadow pass, half the frame rate). The look is unchanged:
//  - plain opaque MeshStandardMaterials that differ only in colour, roughness and metalness become one material:
//    the colour goes into every vertex, roughness and metalness into a float lookup texture the vertices index
//    (uv1; the standard roughnessMap.g / metalnessMap.b path, so the values are exact and the rain and sky-light
//    shader patches see them as before), so a whole street of paints is one draw;
//  - merged per tile (TILE m) so the frustum still culls;
//  - fine parts (meshes of many tiny triangles: rails, louvres, frames) go in smaller tiles drawn only within
//    `detailDist` m (landmarks.ts cull reads userData.cullDist), where they are a few pixels;
//  - each part keeps its own cast/receive shadow flags;
//  - anything else (transparent, alpha-tested, custom shaders, multi-material geometry, lines, lights) stays as it
//    is, and so does any subtree whose root has `userData.keep = true` (moving parts: doors) or is hidden.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export interface MergeOpts {
  tile?: number; detailTile?: number; detailDist?: number;
  /** Triangles smaller than this (m^2) go with the fine detail (drawn only within detailDist) even in a mesh of big
   *  ones: the frames, sills, rails and lettering of a facade, its walls and panes staying in the far tiles. 0 = off. */
  smallTri?: number;
  /** Also merge the meshes left as they are (glass, alpha-cut or lit signs: not plain) that share the very same
   *  material, per tile: one draw call each was ~100 a frame for a few thousand triangles (perf 7 Dec). */
  sameMat?: boolean;
  /** Meshes to leave out altogether (e.g. invisible collider stand-ins). */
  drop?: (m: THREE.Mesh) => boolean;
}

const plain = (m: THREE.Material): m is THREE.MeshStandardMaterial => {
  const s = m as THREE.MeshStandardMaterial;
  return !!s.isMeshStandardMaterial && !(s as THREE.MeshPhysicalMaterial).isMeshPhysicalMaterial && !s.transparent && s.visible
    && !s.vertexColors && s.onBeforeCompile === THREE.Material.prototype.onBeforeCompile && s.customProgramCacheKey === THREE.Material.prototype.customProgramCacheKey
    && !s.alphaMap && !s.emissiveMap && s.alphaTest === 0 && !s.lightMap && !s.displacementMap
    && Object.keys(s.defines ?? {}).every((k) => k === 'STANDARD');   // (three's own define)
};

const IDENT = new THREE.Matrix4();
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3();

interface Bucket { mat: THREE.MeshStandardMaterial; geos: THREE.BufferGeometry[]; lut: number[]; detail: boolean; cast: boolean; receive: boolean; order: number; layers: number }

export function mergeStatic(src: THREE.Object3D, o: MergeOpts = {}): THREE.Group {
  const TILE = o.tile ?? 120, DTILE = o.detailTile ?? 40, DIST = o.detailDist ?? 150, SMALL = o.smallTri ?? 0;
  const out = new THREE.Group(); out.name = src.name; out.userData = src.userData;
  src.updateMatrixWorld(true);
  const buckets = new Map<string, Bucket>();
  const mats = new Map<string, THREE.MeshStandardMaterial>();
  const lutMats: THREE.MeshStandardMaterial[] = [];
  const lutIdx = new Map<string, number>(), lutVal: [number, number][] = [];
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
  let cur: THREE.Mesh | null = null;
  for (const m of meshes) {
    cur = m;
    if (o.drop?.(m)) { m.geometry.dispose(); continue; }
    const mat = m.material as THREE.Material, geo = m.geometry;
    const at = geo.attributes, names = Object.keys(at);
    if (Array.isArray(m.material) || !plain(mat) || !at.position || !at.normal || !at.uv || names.length !== 3 || geo.groups.length > 1
      || geo.morphAttributes.position || m.onBeforeRender !== THREE.Object3D.prototype.onBeforeRender) { keep.push(m); continue; }
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    if (!m.matrixWorld.equals(IDENT)) g.applyMatrix4(m.matrixWorld);
    const pos = g.attributes.position, nv = pos.count;
    // a mesh of many small triangles is fine detail
    const n = nv / 3, step = Math.max(1, Math.floor(n / 400));
    let area = 0, k = 0;
    for (let i = 0; i < n; i += step, k++) { _a.fromBufferAttribute(pos, i * 3); _b.fromBufferAttribute(pos, i * 3 + 1).sub(_a); _c.fromBufferAttribute(pos, i * 3 + 2).sub(_a); area += _b.cross(_c).length() / 2; }
    const meshDetail = n > 60 && area / Math.max(1, k) < 0.03;
    // the mesh's triangles split by size: small ones with the detail (perf 7 Dec: facades drew to the horizon, the
    // photo-rebuilt houses alone 3.5 M triangles a frame, mostly 150-400 m off where a window frame is a pixel)
    const parts: [THREE.BufferGeometry, boolean][] = meshDetail || !SMALL ? [[g, meshDetail]] : splitBySize(g, SMALL);
    for (const [pg, detail] of parts) addPart(pg, detail);
  }
  function addPart(g: THREE.BufferGeometry, detail: boolean) {
    const m = cur!, mat = m.material as THREE.MeshStandardMaterial, nv = g.attributes.position.count;
    const col = mat.color, cols = new Float32Array(nv * 3);
    for (let i = 0; i < nv; i++) { cols[i * 3] = col.r; cols[i * 3 + 1] = col.g; cols[i * 3 + 2] = col.b; }
    g.setAttribute('color', new THREE.BufferAttribute(cols, 3));
    g.computeBoundingSphere();
    const ctr = g.boundingSphere!.center;
    // roughness / metalness through the lookup unless the material has its own maps for them
    const lut = !mat.roughnessMap && !mat.metalnessMap;
    let li = -1;
    if (lut) {
      const rk = `${mat.roughness}|${mat.metalness}`;
      li = lutIdx.get(rk) ?? -1;
      if (li < 0) { li = lutVal.length; lutVal.push([mat.roughness, mat.metalness]); lutIdx.set(rk, li); }
    }
    const sig = [lut ? 'L' : `${mat.roughnessMap?.uuid}|${mat.metalnessMap?.uuid}|${mat.roughness}|${mat.metalness}`, mat.map?.uuid, mat.bumpMap?.uuid, mat.bumpScale, mat.normalMap?.uuid, mat.normalScale.x, mat.normalScale.y,
      mat.aoMap?.uuid, mat.aoMapIntensity, mat.envMap?.uuid, mat.side, mat.shadowSide, mat.emissive.getHexString(), mat.emissiveIntensity, mat.envMapIntensity, mat.flatShading,
      mat.polygonOffset, mat.polygonOffsetFactor, mat.polygonOffsetUnits, mat.depthWrite, mat.depthTest, mat.colorWrite, mat.fog, mat.toneMapped, mat.dithering, mat.wireframe].join('|');
    let um = mats.get(sig);
    if (!um) { um = mat.clone(); um.color.set('#ffffff'); um.vertexColors = true; mats.set(sig, um); if (lut) lutMats.push(um); }
    const T = detail ? DTILE : TILE;
    const key = `${Math.floor(ctr.x / T)},${Math.floor(ctr.z / T)}|${detail ? 1 : 0}|${m.castShadow ? 1 : 0}${m.receiveShadow ? 1 : 0}|${m.renderOrder}|${m.layers.mask}|${sig}`;
    let e = buckets.get(key);
    if (!e) buckets.set(key, (e = { mat: um, geos: [], lut: [], detail, cast: m.castShadow, receive: m.receiveShadow, order: m.renderOrder, layers: m.layers.mask }));
    e.geos.push(g); e.lut.push(li);
  }
  // the lookup: one texel per (roughness, metalness), G = roughness, B = metalness (as roughnessMap / metalnessMap read)
  const W = Math.max(1, lutVal.length);
  const data = new Float32Array(W * 4);
  lutVal.forEach(([r, mt], i) => { data[i * 4 + 1] = r; data[i * 4 + 2] = mt; data[i * 4 + 3] = 1; });
  const tex = new THREE.DataTexture(data, W, 1, THREE.RGBAFormat, THREE.FloatType);
  tex.minFilter = tex.magFilter = THREE.NearestFilter; tex.generateMipmaps = false; tex.channel = 1; tex.needsUpdate = true;
  for (const um of lutMats) { um.roughness = 1; um.metalness = 1; um.roughnessMap = tex; um.metalnessMap = tex; }
  for (const e of buckets.values()) {
    if (e.lut[0] >= 0) e.geos.forEach((g, i) => {
      const u = (e.lut[i] + 0.5) / W, nv = g.attributes.position.count, uv1 = new Float32Array(nv * 2);
      for (let j = 0; j < nv; j++) { uv1[j * 2] = u; uv1[j * 2 + 1] = 0.5; }
      g.setAttribute('uv1', new THREE.BufferAttribute(uv1, 2));
    });
    const geo = mergeGeometries(e.geos, false);
    for (const g of e.geos) g.dispose();
    if (!geo) continue;
    compact(geo);
    geo.computeBoundingSphere();
    const mesh = new THREE.Mesh(geo, e.mat);
    // (the kits' fences and signs cast none; fine detail neither: frames, rails and lettering were 3.2 M triangles and
    // ~190 draw calls of the sun's shadow pass for shadows a pixel wide, measured 7 Dec)
    mesh.castShadow = e.cast && !e.detail; mesh.receiveShadow = e.receive;
    mesh.renderOrder = e.order; mesh.layers.mask = e.layers;
    mesh.name = (src.name || 'merged') + (e.detail ? '-detail' : '-merged');
    if (e.detail) mesh.userData.cullDist = DIST;
    out.add(mesh);
  }
  // the rest keeps its place in the world; with sameMat, simple meshes sharing one material are merged per tile
  const rest = o.sameMat ? mergeSameMaterial(keep, TILE, out) : keep;
  for (const c of rest) { const w = c.matrixWorld.clone(); c.removeFromParent(); w.decompose(c.position, c.quaternion, c.scale); out.add(c); }
  return out;
}

/** Smaller vertex data, the same look (perf 7 Dec 2026): a merged mesh's normals as 8-bit and its paint colour and
 *  lookup coordinate as 16-bit normalized integers, which the GPU reads back as floats (normals within ~0.5 deg, the
 *  colour and the lookup exact). 52 -> 36 bytes a vertex: the photo-rebuilt houses alone held ~770 MB of vertex data
 *  on the GPU, and the graphics card was full while the game loaded ("lags my other windows"). Formats the GPU reads
 *  natively (4 x 8-bit, 2 / 4 x 16-bit), so the browser converts nothing. */
function compact(g: THREE.BufferGeometry) {
  const n = g.attributes.normal as THREE.BufferAttribute | undefined;
  if (n && n.itemSize === 3 && n.array instanceof Float32Array) {
    const src = n.array, cnt = n.count, dst = new Int8Array(cnt * 4);
    for (let i = 0; i < cnt; i++) for (let c = 0; c < 3; c++) dst[i * 4 + c] = Math.round(Math.max(-1, Math.min(1, src[i * 3 + c])) * 127);
    g.setAttribute('normal', new THREE.BufferAttribute(dst, 4, true));
  }
  const u1 = g.attributes.uv1 as THREE.BufferAttribute | undefined;
  if (u1 && u1.itemSize === 2 && u1.array instanceof Float32Array) {
    const src = u1.array;
    let ok = true; for (let i = 0; i < src.length; i++) if (!(src[i] >= 0 && src[i] <= 1)) { ok = false; break; }
    if (ok) { const dst = new Uint16Array(src.length); for (let i = 0; i < src.length; i++) dst[i] = Math.round(src[i] * 65535); g.setAttribute('uv1', new THREE.BufferAttribute(dst, 2, true)); }
  }
  const col = g.attributes.color as THREE.BufferAttribute | undefined;
  if (col && col.itemSize === 3 && col.array instanceof Float32Array) {
    const src = col.array, cnt = col.count;
    let ok = true; for (let i = 0; i < src.length; i++) if (!(src[i] >= 0 && src[i] <= 1)) { ok = false; break; }
    if (ok) {
      const dst = new Uint16Array(cnt * 4);
      for (let i = 0; i < cnt; i++) { dst[i * 4] = Math.round(src[i * 3] * 65535); dst[i * 4 + 1] = Math.round(src[i * 3 + 1] * 65535); dst[i * 4 + 2] = Math.round(src[i * 3 + 2] * 65535); dst[i * 4 + 3] = 65535; }
      g.setAttribute('color', new THREE.BufferAttribute(dst, 4, true));
    }
  }
}

/** A non-indexed geometry's triangles split by area: [the big ones (far tiles), false], [the small ones, true]; either
 *  left out when empty. Attributes are copied whole triangles at a time. */
function splitBySize(g: THREE.BufferGeometry, small: number): [THREE.BufferGeometry, boolean][] {
  const pos = g.attributes.position, n = pos.count / 3, isSmall = new Uint8Array(n);
  let ns = 0;
  for (let t = 0; t < n; t++) {
    _a.fromBufferAttribute(pos, t * 3); _b.fromBufferAttribute(pos, t * 3 + 1).sub(_a); _c.fromBufferAttribute(pos, t * 3 + 2).sub(_a);
    if (_b.cross(_c).length() / 2 < small) { isSmall[t] = 1; ns++; }
  }
  if (ns === 0) return [[g, false]];
  if (ns === n) return [[g, true]];
  const pick = (want: number, count: number) => {
    const out = new THREE.BufferGeometry();
    for (const name of Object.keys(g.attributes)) {
      const a = g.attributes[name] as THREE.BufferAttribute, sz = a.itemSize;
      const dst = new Float32Array(count * 3 * sz);
      let o = 0;
      for (let t = 0; t < n; t++) {
        if (isSmall[t] !== want) continue;
        for (let v = 0; v < 3; v++) for (let c = 0; c < sz; c++) dst[o++] = a.getComponent(t * 3 + v, c);
      }
      out.setAttribute(name, new THREE.BufferAttribute(dst, sz));
    }
    return out;
  };
  const parts: [THREE.BufferGeometry, boolean][] = [[pick(0, n - ns), false], [pick(1, ns), true]];
  g.dispose();
  return parts;
}

/** Meshes that share the very same material (and settings), per tile, merged into one; returns what's left as it
 *  was. Only plain single-material meshes with no children, not instanced / skinned / morphing, and attributes that
 *  merge (the same set of them). */
function mergeSameMaterial(list: THREE.Object3D[], tile: number, out: THREE.Group): THREE.Object3D[] {
  const left: THREE.Object3D[] = [], groups = new Map<string, THREE.Mesh[]>();
  for (const c of list) {
    const m = c as THREE.Mesh;
    const ok = m.isMesh && !c.userData.keep && c.visible && c.children.length === 0 && !Array.isArray(m.material)
      && !(m as THREE.InstancedMesh).isInstancedMesh && !(m as THREE.SkinnedMesh).isSkinnedMesh && !m.geometry.morphAttributes.position
      && m.geometry.groups.length <= 1 && m.onBeforeRender === THREE.Object3D.prototype.onBeforeRender && !!m.geometry.attributes.position;
    if (!ok) { left.push(c); continue; }
    if (!m.geometry.boundingSphere) m.geometry.computeBoundingSphere();
    const ctr = _a.copy(m.geometry.boundingSphere!.center).applyMatrix4(m.matrixWorld);
    const key = `${(m.material as THREE.Material).uuid}|${Object.keys(m.geometry.attributes).sort().join(',')}|${m.geometry.index ? 1 : 0}|${Math.floor(ctr.x / tile)},${Math.floor(ctr.z / tile)}|${m.castShadow ? 1 : 0}${m.receiveShadow ? 1 : 0}|${m.renderOrder}|${m.layers.mask}|${m.frustumCulled ? 1 : 0}`;
    let l = groups.get(key); if (!l) groups.set(key, (l = [])); l.push(m);
  }
  for (const l of groups.values()) {
    if (l.length < 2) { left.push(...l); continue; }
    const geos = l.map((m) => { const g = m.geometry.clone(); g.applyMatrix4(m.matrixWorld); return g; });
    const geo = mergeGeometries(geos, false);
    for (const g of geos) g.dispose();
    if (!geo) { left.push(...l); continue; }
    geo.computeBoundingSphere();
    const m0 = l[0], mesh = new THREE.Mesh(geo, m0.material);
    mesh.castShadow = m0.castShadow; mesh.receiveShadow = m0.receiveShadow; mesh.renderOrder = m0.renderOrder; mesh.layers.mask = m0.layers.mask;
    mesh.frustumCulled = m0.frustumCulled; mesh.name = (m0.name || 'same') + '-samemat';
    for (const m of l) { m.removeFromParent(); m.geometry.dispose(); }
    out.add(mesh);
  }
  return left;
}
