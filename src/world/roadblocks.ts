// Roadblocks, GTA IV style (the north is the road to Spain and nothing else, the user's call, 5 Dec 2026):
// tools/norte-corridor.mjs puts one on every road where it leaves that route (`Road.blocks`, metres along its points,
// clear of the route's lanes), and each is a row of concrete jersey barriers across the road's whole ribbon, on its
// surface (a bridge's deck where it has one), solid. The barrier: Poly Haven's concrete_road_barrier_02 (CC0), cut to
// 1.3k triangles with 512 px textures (public/assets/props/concrete_road_barrier.glb). One small instanced mesh per
// roadblock, so each is culled on its own (and out of the shadow cascades that don't see it).
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import type { Road } from './data';

/** A barrier's length (its x) and the gap kept at most between two. */
const LEN = 1.57, GAP = 0.08;

export async function buildRoadblocks(roads: Road[], surface: (r: Road, x: number, z: number) => number): Promise<{
  group: THREE.Group; collider: { verts: Float32Array; idx: Uint32Array } | null;
}> {
  const group = new THREE.Group();
  group.name = 'roadblocks';
  // where: the point `s` metres along the road, its direction, the ribbon's edges across it (+ = right of it)
  const spots: { x: number; z: number; dx: number; dz: number; l: number; r: number; road: Road }[] = [];
  for (const road of roads) {
    const p = road.pts;
    for (const s of road.blocks ?? []) {
      let acc = 0;
      for (let i = 0; i + 3 < p.length; i += 2) {
        const ax = p[i], az = p[i + 1], bx = p[i + 2], bz = p[i + 3], L = Math.hypot(bx - ax, bz - az);
        if (acc + L < s && i + 4 < p.length - 1) { acc += L; continue; }
        const t = L > 0 ? Math.min(1, Math.max(0, (s - acc) / L)) : 0, x = ax + (bx - ax) * t, z = az + (bz - az) * t;
        const ms = road.motorway?.(x, z);
        spots.push({ x, z, dx: (bx - ax) / (L || 1), dz: (bz - az) / (L || 1), l: ms ? ms[0] : -road.width / 2, r: ms ? ms[3] : road.width / 2, road });
        break;
      }
    }
  }
  if (!spots.length) return { group, collider: null };
  let geo: THREE.BufferGeometry, mat: THREE.Material;
  try {
    const gl = await new GLTFLoader().loadAsync('/assets/props/concrete_road_barrier.glb');
    let m: THREE.Mesh | null = null;
    gl.scene.traverse((o) => { if (!m && (o as THREE.Mesh).isMesh) m = o as THREE.Mesh; });
    if (!m) throw new Error('no mesh');
    geo = (m as THREE.Mesh).geometry; mat = (m as THREE.Mesh).material as THREE.Material;
  } catch (e) {
    console.warn('[roadblocks] no barrier model', e);
    return { group, collider: null };
  }
  const verts: number[] = [], idx: number[] = [];
  const M = new THREE.Matrix4(), X = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(), q = new THREE.Quaternion();
  const jit = (k: number) => { const s = Math.sin(k * 127.1) * 43758.5453; return s - Math.floor(s) - 0.5; };
  let n = 0;
  for (const sp of spots) {
    const rx = -sp.dz, rz = sp.dx;                       // right of the road
    const a = sp.l - 0.35, w = sp.r - sp.l + 0.7, count = Math.max(1, Math.ceil(w / (LEN + GAP)));
    const im = new THREE.InstancedMesh(geo, mat, count);
    im.name = 'roadblock'; im.castShadow = true; im.receiveShadow = true;
    for (let i = 0; i < count; i++, n++) {
      const o = a + (i + 0.5) * (w / count) + 0.04 * jit(n), yaw = 0.05 * jit(n + 0.5), fwd = 0.06 * jit(n + 0.25);
      const x = sp.x + rx * o + sp.dx * fwd, z = sp.z + rz * o + sp.dz * fwd;
      const c = Math.cos(yaw), s = Math.sin(yaw);
      X.set(rx * c - sp.dx * s, 0, rz * c - sp.dz * s);
      Z.crossVectors(X, Y);
      M.makeBasis(X, Y, Z).setPosition(x, surface(sp.road, x, z) + 0.03, z);
      im.setMatrixAt(i, M);
    }
    im.instanceMatrix.needsUpdate = true;
    im.computeBoundingSphere();
    group.add(im);
    // solid: one box over the row, 1.1 m tall, 0.45 deep
    const cx = sp.x + rx * (a + w / 2), cz = sp.z + rz * (a + w / 2), y0 = surface(sp.road, cx, cz) - 0.3, y1 = y0 + 1.4;
    q.setFromRotationMatrix(M.makeBasis(new THREE.Vector3(rx, 0, rz), Y, new THREE.Vector3(-sp.dx, 0, -sp.dz)));
    const base = verts.length / 3;
    for (const [u, v, t] of [[-1, 0, -1], [1, 0, -1], [1, 0, 1], [-1, 0, 1], [-1, 1, -1], [1, 1, -1], [1, 1, 1], [-1, 1, 1]]) {
      const p = new THREE.Vector3(u * w / 2, 0, t * 0.23).applyQuaternion(q);
      verts.push(cx + p.x, v ? y1 : y0, cz + p.z);
    }
    for (const f of [[0, 2, 1], [0, 3, 2], [4, 5, 6], [4, 6, 7], [0, 1, 5], [0, 5, 4], [1, 2, 6], [1, 6, 5], [2, 3, 7], [2, 7, 6], [3, 0, 4], [3, 4, 7]])
      idx.push(base + f[0], base + f[1], base + f[2]);
  }
  return { group, collider: { verts: new Float32Array(verts), idx: new Uint32Array(idx) } };
}
