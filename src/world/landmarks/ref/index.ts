// Registry of the buildings rebuilt one by one from Diogo's reference photos. Every file landmarks/ref/b_*.ts is a
// module that default-exports { name, ids, build } and is picked up here automatically (so several people/agents can
// each add their own building file without touching a shared list). ids = the OSM ways the module replaces: data.ts
// makes them landmarks (the generic building pass skips them).
// A module draws what the photos show (the fronts). Every building volume it makes (house() or its own cb.mass, over
// 2.5 m tall) is handed to buildings.ts refShells, which draws its other walls and its aerial-photo roof the way the
// rest of the town is drawn; the volume itself only collides. (Before, those were bare plaster boxes under flat grey
// decks: docs/NOTES_FOR_DIOGO.md.)
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Terrain } from '../../ground';
import type { Physics } from '../../../sim/physics';
import { CB } from '../civicKit';
import type { RefShell } from '../../buildings';
import { book, HIDDEN, colourOf } from './facade';

export interface RefModule { name: string; ids: number[]; build: (cb: CB) => void }

const mods = import.meta.glob<RefModule>('./b_*.ts', { eager: true, import: 'default' });
export const REF_MODULES: RefModule[] = Object.values(mods);
export const REF_BUILDINGS: number[] = REF_MODULES.flatMap((m) => m.ids);

const inRing = (x: number, z: number, p: [number, number][]) => {
  let c = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const [xi, zi] = p[i], [xj, zj] = p[j]; if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) c = !c; }
  return c;
};

export function buildRefBuildings(terrain: Terrain, phys: Physics, shells?: (items: RefShell[]) => THREE.Mesh | null): THREE.Group {
  const g = new THREE.Group(); g.name = 'ref-builds';
  const all: RefShell[] = [];
  for (const m of REF_MODULES) {
    const cb = new CB(terrain, phys);   // one batch per module, so a failing build can't take the others with it
    const bk = book(cb), mass = cb.mass.bind(cb), own: RefShell[] = [];
    // the module's own building volumes: walls (and a flat aerial roof) from refShells; small parts stay as drawn
    cb.mass = (mat, pts, y0, y1, collide = true) => {
      if (mat === HIDDEN || y1 - y0 < 2.5) return mass(mat, pts, y0, y1, collide);
      own.push({ pts, ground: y0 + 0.5, top: y1, col: colourOf(mat), roof: 'flat', fronts: bk.fronts });
      return mass(HIDDEN, pts, y0, y1, collide);
    };
    try {
      m.build(cb); g.add(cb.build('ref-' + m.name));
      // a volume under a roof house() already gives the aerial roof gets walls only
      const roofs = bk.items.filter((it) => it.noWalls);
      for (const it of own) {
        const cx = it.pts.reduce((s, p) => s + p[0], 0) / it.pts.length, cz = it.pts.reduce((s, p) => s + p[1], 0) / it.pts.length;
        if (roofs.some((r) => inRing(cx, cz, r.pts))) it.roof = false;
      }
      all.push(...bk.items, ...own);
    } catch (e) { console.error(`ref build ${m.name} failed`, e); }
  }
  const sh = shells?.(all);
  const merged = mergeRefMeshes(g);
  if (sh) merged.add(sh);
  return merged;
}

/** Each module builds its own batch and almost every paint colour is its own material, so ~140 modules came to ~8600
 *  meshes (3600 draw calls a frame with the shadow pass, 20 ms on an RTX 4060, 4 Dec). Here they are merged: plain
 *  opaque standard materials that differ only in colour become one material with vertex colours, per 120 m tile.
 *  Fine parts (rails, louvres, frames, shutters: meshes of small triangles) go in their own per-tile mesh that is
 *  only drawn within DETAIL_M of the camera (landmarks.ts cull reads userData.cullDist). The volumes' HIDDEN collider
 *  meshes are dropped (their colliders already exist). */
const TILE = 120, DTILE = 40, DETAIL_M = 150;   // detail tiles are smaller so each pops in close to 150 m (a few px)
function mergeRefMeshes(src: THREE.Group): THREE.Group {
  const out = new THREE.Group(); out.name = src.name;
  src.updateMatrixWorld(true);
  const groups = new Map<string, { mat: THREE.MeshStandardMaterial; geos: THREE.BufferGeometry[]; detail: boolean; cast: boolean; receive: boolean }>();
  const mats = new Map<string, THREE.MeshStandardMaterial>();
  const keep: THREE.Object3D[] = [];
  const plain = (m: THREE.Material): m is THREE.MeshStandardMaterial => {
    const s = m as THREE.MeshStandardMaterial;
    return !!s.isMeshStandardMaterial && !s.transparent && s.visible && !s.vertexColors && !(s as THREE.MeshPhysicalMaterial).isMeshPhysicalMaterial
      && s.onBeforeCompile === THREE.Material.prototype.onBeforeCompile && !s.alphaMap && !s.emissiveMap && s.alphaTest === 0;
  };
  const meshes: THREE.Mesh[] = [];
  src.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh && !(m as THREE.InstancedMesh).isInstancedMesh) meshes.push(m); });
  for (const m of meshes) {
    const mat = m.material as THREE.Material;
    if (Array.isArray(m.material) || m.userData.keep) { keep.push(m); continue; }   // (userData.keep: a part that moves or is looked up by name)
    if (mat === HIDDEN) { m.geometry.dispose(); continue; }
    const geo = m.geometry, pos = geo.attributes.position;
    if (!plain(mat) || geo.index || !pos || !geo.attributes.normal || !geo.attributes.uv || Object.keys(geo.attributes).length !== 3) { keep.push(m); continue; }
    const g = geo.clone();
    if (!m.matrixWorld.equals(IDENT)) g.applyMatrix4(m.matrixWorld);
    // a mesh of small triangles is detail
    const n = pos.count / 3; let area = 0;
    const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
    const step = Math.max(1, Math.floor(n / 400));
    let k = 0;
    for (let i = 0; i < n; i += step, k++) { a.fromBufferAttribute(g.attributes.position, i * 3); b.fromBufferAttribute(g.attributes.position, i * 3 + 1); c.fromBufferAttribute(g.attributes.position, i * 3 + 2); area += b.sub(a).cross(c.sub(a)).length() / 2; }
    const detail = n > 60 && area / Math.max(1, k) < 0.03;
    const col = mat.color, cols = new Float32Array(pos.count * 3);
    for (let i = 0; i < pos.count; i++) { cols[i * 3] = col.r; cols[i * 3 + 1] = col.g; cols[i * 3 + 2] = col.b; }
    g.setAttribute('color', new THREE.BufferAttribute(cols, 3));
    g.computeBoundingSphere();
    const ctr = g.boundingSphere!.center;
    const sig = [mat.map?.uuid, mat.bumpMap?.uuid, mat.bumpScale, mat.normalMap?.uuid, mat.roughnessMap?.uuid, mat.metalnessMap?.uuid, mat.aoMap?.uuid,
      mat.roughness.toFixed(2), mat.metalness.toFixed(2), mat.side, mat.emissive.getHexString(), mat.emissiveIntensity, mat.envMapIntensity, mat.flatShading,
      mat.polygonOffset, mat.polygonOffsetFactor, mat.polygonOffsetUnits, mat.depthWrite, mat.depthTest, mat.colorWrite, mat.fog, mat.toneMapped, mat.dithering].join('|');
    let um = mats.get(sig);
    if (!um) { um = mat.clone(); um.color.set('#ffffff'); um.vertexColors = true; mats.set(sig, um); }
    const T = detail ? DTILE : TILE;
    const key = `${Math.floor(ctr.x / T)},${Math.floor(ctr.z / T)}|${detail ? 1 : 0}|${m.castShadow ? 1 : 0}${m.receiveShadow ? 1 : 0}|${sig}`;
    let e = groups.get(key);
    if (!e) groups.set(key, (e = { mat: um, geos: [], detail, cast: m.castShadow, receive: m.receiveShadow }));
    e.geos.push(g);
  }
  for (const e of groups.values()) {
    const geo = mergeGeometries(e.geos, false);
    for (const g of e.geos) g.dispose();
    if (!geo) continue;
    geo.computeBoundingSphere();
    const mesh = new THREE.Mesh(geo, e.mat);
    mesh.castShadow = e.cast; mesh.receiveShadow = e.receive;   // (the kit's fences and signs cast none)
    mesh.name = e.detail ? 'ref-detail' : 'ref-merged';
    if (e.detail) mesh.userData.cullDist = DETAIL_M;
    out.add(mesh);
  }
  for (const m of keep) { m.updateMatrixWorld(); const w = m.matrixWorld.clone(); m.removeFromParent(); w.decompose(m.position, m.quaternion, m.scale); out.add(m); }
  return out;
}
const IDENT = new THREE.Matrix4();
