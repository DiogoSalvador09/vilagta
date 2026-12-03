import * as THREE from 'three';
import { MeshoptSimplifier } from 'meshoptimizer';

// Cheaper people. The Rocketbox "hipoly" bodies are non-indexed and split into 5-15 material groups each (every group
// is a separate draw call, and again for the shadow), so a street with ~20 people in view cost ~350 draw calls and
// ~2.9 M triangles. Each source geometry gets two derived geometries that SHARE its vertex buffers (positions,
// normals, UVs, skin weights: no extra vertex memory, skinning and animation untouched) and only add an index:
//  - near: the same triangles, sorted by material, one group per material (identical look, a fraction of the calls);
//  - far (past LOD_DIST): the same, simplified to ~25 % of the triangles by meshoptimizer.
// Swapping is `mesh.geometry = ...`. Derived geometries are built lazily, at most one every ~30 ms.

const LOD_DIST = 14, HYST = 2, RATIO = 0.25;
let ready = false;
MeshoptSimplifier.ready.then(() => { ready = true; });

interface Pair { near: THREE.BufferGeometry; far: THREE.BufferGeometry | null }
const made = new WeakMap<THREE.BufferGeometry, Pair | null>();
const queue: THREE.BufferGeometry[] = [];
let lastBuild = 0;

function build(g: THREE.BufferGeometry, mats: THREE.Material | THREE.Material[]): Pair | null {
  const clear = (mi: number) => { const m = Array.isArray(mats) ? mats[mi] : mats; return !!m && m.transparent; };
  const pos = g.attributes.position as THREE.BufferAttribute;
  if (!pos || (pos as unknown as THREE.InterleavedBufferAttribute).isInterleavedBufferAttribute || pos.itemSize !== 3 || !(pos.array instanceof Float32Array)) return null;
  const n = pos.count;
  const ix = g.index ? g.index.array : null;
  const at = (i: number) => (ix ? ix[i] : i);
  const len = ix ? g.index!.count : n;
  // weld by position for the simplifier only: each vertex -> the first vertex at the same place (the output still
  // points into the original buffers, so UV seams just borrow a neighbour's UV, invisible at that distance)
  const p = pos.array;
  const weld = new Uint32Array(n), seen = new Map<string, number>();
  for (let v = 0; v < n; v++) { const k = `${p[v * 3].toFixed(4)},${p[v * 3 + 1].toFixed(4)},${p[v * 3 + 2].toFixed(4)}`; const f = seen.get(k); if (f === undefined) { seen.set(k, v); weld[v] = v; } else weld[v] = f; }
  const ranges = g.groups.length ? g.groups : [{ start: 0, count: len, materialIndex: 0 }];
  // solid groups are merged per material (depth-tested: order doesn't matter); see-through ones (hair cards,
  // lashes) keep their own group in their original order, as three.js draws an object's transparent groups in order
  const byMat = new Map<number | string, { mi: number; near: number[]; far: number[] }>();
  for (let gi = 0; gi < ranges.length; gi++) {
    const r = ranges[gi], mi = r.materialIndex ?? 0, end = Math.min(len, r.start + r.count);
    const key = clear(mi) ? 't' + gi : mi;
    let e = byMat.get(key); if (!e) { e = { mi, near: [], far: [] }; byMat.set(key, e); }
    const tri = new Uint32Array(Math.max(0, end - r.start));
    for (let i = r.start; i < end; i++) { tri[i - r.start] = at(i); e.near.push(at(i)); }
    let out: Uint32Array<ArrayBufferLike> = tri;
    if (tri.length > 300) {
      const w = tri.map((v) => weld[v]);
      const target = Math.max(3, Math.floor(tri.length * RATIO / 3) * 3);
      [out] = MeshoptSimplifier.simplify(w, p, 3, target, 0.03, []);
      if (out.length > target * 1.8) [out] = MeshoptSimplifier.simplifySloppy(w, p, 3, null, target, 0.03);
    }
    for (let i = 0; i < out.length; i++) e.far.push(out[i]);
  }
  const make = (key: 'near' | 'far') => {
    const geo = new THREE.BufferGeometry();
    for (const k of Object.keys(g.attributes)) geo.setAttribute(k, g.attributes[k]);   // shared, not copied
    const ma = g.morphAttributes as Record<string, THREE.BufferAttribute[]>, la = geo.morphAttributes as Record<string, THREE.BufferAttribute[]>;
    for (const k of Object.keys(ma)) la[k] = ma[k];
    geo.morphTargetsRelative = g.morphTargetsRelative;
    let total = 0; for (const e of byMat.values()) total += e[key].length;
    const idx = n < 65536 ? new Uint16Array(total) : new Uint32Array(total);
    let o = 0;
    const order = [...byMat.values()].sort((a, c) => +clear(a.mi) - +clear(c.mi));   // solids first, then the see-through ones in order
    for (const e of order) { const a = e[key], mi = e.mi; for (let i = 0; i < a.length; i++) idx[o + i] = a[i]; if (g.groups.length) geo.addGroup(o, a.length, mi); o += a.length; }
    geo.setIndex(new THREE.BufferAttribute(idx, 1));
    if (!g.boundingSphere) g.computeBoundingSphere();
    if (!g.boundingBox) g.computeBoundingBox();
    geo.boundingBox = g.boundingBox; geo.boundingSphere = g.boundingSphere;
    return { geo, total };
  };
  const near = make('near').geo, f = make('far');
  return { near, far: f.total < len * 0.7 ? f.geo : null };
}

/** Call every frame for each visible person: near/far geometry by distance. */
export function pedLod(parts: THREE.Mesh[], dist: number) {
  if (!ready) return;
  for (const m of parts) {
    const u = m.userData as { lodSrc?: THREE.BufferGeometry; lodState?: 0 | 1 | 2 };
    const srcG = u.lodSrc ?? (u.lodSrc = m.geometry);
    let pair = made.get(srcG);
    if (pair === undefined) {
      if (!queue.includes(srcG)) queue.push(srcG);
      const now = performance.now();
      if (now - lastBuild < 30 || queue[0] !== srcG) continue;
      lastBuild = now; queue.shift();
      pair = build(srcG, m.material); made.set(srcG, pair);
    }
    if (!pair) continue;
    const st = u.lodState ?? 0;   // 0 = original, 1 = near, 2 = far
    const wantFar = !!pair.far && (st === 2 ? dist > LOD_DIST - HYST : dist > LOD_DIST + HYST);
    const want = wantFar ? 2 : 1;
    if (want === st) continue;
    m.geometry = want === 2 ? pair.far! : pair.near;
    u.lodState = want;
  }
}

/** Same for a person held as one object (café customers, idlers): its mesh parts are found once and kept. */
export function pedLodObject(obj: THREE.Object3D, dist: number) {
  const u = obj.userData as { lodParts?: THREE.Mesh[] };
  if (!u.lodParts) { const parts: THREE.Mesh[] = []; obj.traverse((o) => { if ((o as THREE.SkinnedMesh).isSkinnedMesh) parts.push(o as THREE.Mesh); }); u.lodParts = parts; }
  pedLod(u.lodParts, dist);
}
