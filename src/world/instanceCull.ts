import * as THREE from 'three';

// Distance culling for town-wide InstancedMeshes (balconies, railings, parapets, clutter...). three.js draws every
// instance of an InstancedMesh, wherever it is: 6 332 balconies were drawn across the whole town in the main view,
// the shadow pass and the river mirror (~6 M triangles a frame, railings a block away smaller than a pixel).
// Each registered mesh keeps its full instance list; when the camera has moved a few metres, the instances within
// `radius` are packed to the front of the GPU buffer and `count` set to them. The packing is a plain loop over the
// list (10 k instances ~0.1 ms) and runs only every ~8 m of movement.

interface Entry {
  mesh: THREE.InstancedMesh;
  r2: number;
  pos: Float32Array;          // x, z per instance
  mat: Float32Array;          // full matrices
  col: Float32Array | null;   // full instance colours
  sphere: THREE.Sphere;
}

const entries: Entry[] = [];
let lx = 1e9, lz = 1e9;

export function distanceCull(mesh: THREE.InstancedMesh, radius: number) {
  const n = mesh.count;
  const mat = (mesh.instanceMatrix.array as Float32Array).slice(0, n * 16);
  const pos = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) { pos[i * 2] = mat[i * 16 + 12]; pos[i * 2 + 1] = mat[i * 16 + 14]; }
  const col = mesh.instanceColor ? (mesh.instanceColor.array as Float32Array).slice(0, n * 3) : null;
  mesh.geometry.computeBoundingSphere();
  const gr = mesh.geometry.boundingSphere!.radius;
  // the mesh's bounds: the cull circle (instances outside it are not in the buffer)
  const sphere = new THREE.Sphere(new THREE.Vector3(), radius + gr * 4);
  mesh.boundingSphere = sphere;
  entries.push({ mesh, r2: radius * radius, pos, mat, col, sphere });
  lx = 1e9;   // repack at the next update
}

export function updateDistanceCull(eye: THREE.Vector3, force = false) {
  const dx = eye.x - lx, dz = eye.z - lz;
  if (!force && dx * dx + dz * dz < 64) return;
  lx = eye.x; lz = eye.z;
  for (const e of entries) {
    const dst = e.mesh.instanceMatrix.array as Float32Array, dc = e.mesh.instanceColor ? e.mesh.instanceColor.array as Float32Array : null;
    let k = 0;
    const n = e.pos.length / 2;
    for (let i = 0; i < n; i++) {
      const ex = e.pos[i * 2] - eye.x, ez = e.pos[i * 2 + 1] - eye.z;
      if (ex * ex + ez * ez > e.r2) continue;
      dst.set(e.mat.subarray(i * 16, i * 16 + 16), k * 16);
      if (dc && e.col) dc.set(e.col.subarray(i * 3, i * 3 + 3), k * 3);
      k++;
    }
    e.mesh.count = k;
    e.mesh.instanceMatrix.clearUpdateRanges(); e.mesh.instanceMatrix.addUpdateRange(0, k * 16); e.mesh.instanceMatrix.needsUpdate = true;
    if (e.mesh.instanceColor) { e.mesh.instanceColor.clearUpdateRanges(); e.mesh.instanceColor.addUpdateRange(0, k * 3); e.mesh.instanceColor.needsUpdate = true; }
    e.sphere.center.set(eye.x, eye.y, eye.z);
  }
}
