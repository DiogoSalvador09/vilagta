// Tree pits (caldeiras): the square of earth a street tree stands in when its trunk is in calçada, edged
// with limestone kerb stones flush with the paving, turned square to the street. One instanced draw.
import * as THREE from 'three';

type GroundAt = (x: number, z: number) => number;

/** Unit pit (1 m side): a limestone frame and the earth inside, vertex-coloured. */
function pitGeometry(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const stone = new THREE.Color(0.8, 0.77, 0.7), earth = new THREE.Color(0.13, 0.095, 0.062);
  const colour = (g: THREE.BufferGeometry, c: THREE.Color, jitter: number) => {
    const n = g.attributes.position.count, a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const k = 1 + (Math.sin(i * 12.9898) * 43758.5453 % 1) * jitter;
      a[i * 3] = c.r * k; a[i * 3 + 1] = c.g * k; a[i * 3 + 2] = c.b * k;
    }
    g.setAttribute('color', new THREE.BufferAttribute(a, 3));
    return g;
  };
  const W = 0.1, H = 0.07, TOP = 0.025;   // kerb stone width (of the 1 m unit), height, top above the paving
  const edge = (w: number, d: number, x: number, z: number) => {
    const g = new THREE.BoxGeometry(w, H, d).toNonIndexed();
    g.translate(x, TOP - H / 2, z);
    return colour(g, stone, 0.08);
  };
  parts.push(edge(1, W, 0, -0.5 + W / 2), edge(1, W, 0, 0.5 - W / 2), edge(W, 1 - 2 * W, -0.5 + W / 2, 0), edge(W, 1 - 2 * W, 0.5 - W / 2, 0));
  const soil = new THREE.PlaneGeometry(1 - 2 * W, 1 - 2 * W).toNonIndexed();
  soil.rotateX(-Math.PI / 2);
  soil.translate(0, 0.004, 0);
  parts.push(colour(soil, earth, 0.15));
  // merge (all non-indexed, same attributes)
  let n = 0;
  for (const p of parts) { p.deleteAttribute('uv'); n += p.attributes.position.count; }
  const pos = new Float32Array(n * 3), nrm = new Float32Array(n * 3), col = new Float32Array(n * 3);
  let o = 0;
  for (const p of parts) {
    pos.set(p.attributes.position.array as Float32Array, o * 3);
    nrm.set(p.attributes.normal.array as Float32Array, o * 3);
    col.set(p.attributes.color.array as Float32Array, o * 3);
    o += p.attributes.position.count;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}

/** @param pits x, z, side (m), yaw (rad) per pit (Trees.pits) */
export function buildTreePits(pits: Float32Array, groundAt: GroundAt): THREE.InstancedMesh {
  const n = Math.floor(pits.length / 4);
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0 });
  const mesh = new THREE.InstancedMesh(pitGeometry(), mat, Math.max(1, n));
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  for (let i = 0; i < n; i++) {
    const x = pits[i * 4], z = pits[i * 4 + 1], side = pits[i * 4 + 2], yaw = pits[i * 4 + 3];
    // the paving height round the trunk (sidewalk slab top), not the trunk's own spot
    let y = -Infinity;
    for (const [dx, dz] of [[0.45, 0], [-0.45, 0], [0, 0.45], [0, -0.45]]) y = Math.max(y, groundAt(x + dx * side, z + dz * side));
    mesh.setMatrixAt(i, m4.compose(p.set(x, y, z), q.setFromAxisAngle(up, yaw), s.set(side, 1, side)));
  }
  mesh.count = n;
  mesh.instanceMatrix.needsUpdate = true;
  mesh.computeBoundingSphere();
  mesh.castShadow = false;
  mesh.receiveShadow = true;
  mesh.name = 'tree-pits';
  return mesh;
}
