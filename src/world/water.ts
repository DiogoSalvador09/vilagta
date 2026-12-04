// The Guadiana, the marina and the salt pans: VILA's real water polygons, drawn with the VRSA water (ported):
// three's planar-reflection Water with scrolling normal maps and sun glints, lit by the current sun.
// The reflection is a second render of the scene, so it only draws the big silhouettes (buildings, landmarks
// and boats, the sky) and refreshes every other frame.
import * as THREE from 'three';
import { Water } from 'three/addons/objects/Water.js';
import type { World } from './data';
import { WATER_LEVEL } from './ground';

export const waterUniforms = { uTime: { value: 0 } };

/** `extra`: more water polygons on the same surface (x, z pairs): the sea (sea.ts). */
export function buildWater(world: World, extra: Float32Array[] = []): Water {
  const shapes: THREE.Shape[] = [];
  const ring = (path: THREE.Path, p: Float32Array) => { path.moveTo(p[0], -p[1]); for (let i = 2; i < p.length; i += 2) path.lineTo(p[i], -p[i + 1]); };
  for (const a of world.areas) {
    if (a.kind !== 'water') continue;
    const s = new THREE.Shape();
    ring(s, a.pts);
    for (const h of a.holes) { const hp = new THREE.Path(); ring(hp, h); s.holes.push(hp); }
    shapes.push(s);
  }
  for (const p of extra) { const s = new THREE.Shape(); ring(s, p); shapes.push(s); }
  // Shapes are in x/-z; the mesh is turned -90° about x so they lie flat (the mirror normal is the mesh's +z).
  const geo = new THREE.ShapeGeometry(shapes, 1);
  const waterNormals = new THREE.TextureLoader().load('/assets/tex/vrsa/waternormals.jpg', (t) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; });
  waterNormals.wrapS = waterNormals.wrapT = THREE.RepeatWrapping;
  const water = new Water(geo, {
    textureWidth: 512, textureHeight: 512, waterNormals,
    sunDirection: new THREE.Vector3(0.3, 0.8, 0.5).normalize(), sunColor: 0xffffff,
    waterColor: 0x0b3a3c, distortionScale: 2.2, fog: true, alpha: 1.0,
  });
  water.rotation.x = -Math.PI / 2;
  water.position.y = WATER_LEVEL;
  water.material.uniforms.size.value = 2.5;
  water.material.uniforms.time = waterUniforms.uTime;
  // HDR sky and sun glints in the mirror: keep the sample finite and bounded so it can't blow out the bloom.
  water.material.fragmentShader = water.material.fragmentShader.replace(
    'vec3 reflectionSample = vec3( texture2D( mirrorSampler, mirrorCoord.xy / mirrorCoord.w + distortion ) );',
    'vec3 reflectionSample = vec3( texture2D( mirrorSampler, mirrorCoord.xy / mirrorCoord.w + distortion ) ); if (reflectionSample != reflectionSample) reflectionSample = vec3(0.0); reflectionSample = clamp(reflectionSample, 0.0, 24.0);');
  water.receiveShadow = false;
  water.name = 'water';
  return water;
}

/** Keep the reflection cheap: hide these while it renders, and refresh it only every other frame.
 *  Only the real colour pass may refresh it: the AO pass draws the scene again with a normals override
 *  material, and a mirror captured then shows purple/green normal colours instead of the scene. */
/** Returns `asReflected(fn)`: runs fn with the scene as the mirror pass sees it (those groups hidden, so fewer
 *  lights: a different shader per material), for compiling the mirror's programs behind the loading screen. */
export function limitReflection(water: Water, scene: THREE.Scene, hide: THREE.Object3D[]) {
  const render = water.onBeforeRender;
  let frames = 0, lastT = -1;
  // Flying / high up: the mirror sees almost the whole town, and the building shells alone are ~1.7M
  // triangles (they are named 'balconies' in buildings.ts), redrawn every other frame: 50-120 ms bursts.
  // From up there the river reflects sky, so the heavy town meshes are left out, and the mirror is refreshed
  // every 3rd frame while the camera moves fast. At street level nothing changes.
  const heavy: THREE.Object3D[] = [];
  const findHeavy = () => { heavy.length = 0; for (const c of scene.children) if (c.name === 'balconies' || c.name === 'landmarks' || c.name === 'stadium' || c.name === 'streetlife' || c.name === 'clutter' || c.name === 'facade-relief') heavy.push(c); };
  // Small landmark pieces (bollards, benches, signs, railings, boat fittings: ~100 draw calls) are left out of the
  // mirror too; the big shapes (quays, boats, lighthouse, church) stay. In a rippled 512 px reflection they were
  // invisible, and the mirror was ~3 ms of every other frame on the promenade. Meshes only: hiding a light would
  // change the light count and need other shaders.
  const small: THREE.Mesh[] = [];
  // The rest of the landmark meshes are left out of the mirror once they are small for their distance (a piece
  // under ~10 px tall in the 512 px rippled reflection: water.userData.mirrorK = distance / radius beyond which it
  // goes, 0 = off). From the praça the mirror drew ~280 landmark pieces each refresh, 3-6 ms (perf 4 Dec).
  const sized: { m: THREE.Mesh; x: number; y: number; z: number; r: number }[] = [];
  water.userData.mirrorK = 45;
  let smallAt = -1;
  const findSmall = () => {
    small.length = 0; sized.length = 0; const s = new THREE.Sphere();
    for (const c of scene.children) if (c.name === 'landmarks') c.traverse((o) => {
      const m = o as THREE.Mesh; if (!m.isMesh || (m as unknown as THREE.Light).isLight) return;
      if (!m.geometry.boundingSphere) m.geometry.computeBoundingSphere();
      s.copy(m.geometry.boundingSphere!).applyMatrix4(m.matrixWorld);
      if (s.radius < 2.5) small.push(m);
      else if (!(m as THREE.InstancedMesh).isInstancedMesh) sized.push({ m, x: s.center.x, y: s.center.y, z: s.center.z, r: s.radius });
    });
  };
  // Lights are never hidden for the mirror: the light count is part of every lit material's program, so a mirror
  // pass with the lamps' point lights hidden made three.js re-derive the program of every material twice a frame
  // (getParameters / getProgram: ~4 ms a frame in a CPU profile), besides needing a second set of shaders.
  // Groups that hold a light are hidden piecewise: everything in them except the lights. Expanded once and again
  // every ~10 s (cars and people come and go inside their groups).
  const expand = (o: THREE.Object3D, out: THREE.Object3D[]) => {
    if ((o as THREE.Light).isLight) return;
    let lit = false; o.traverse((c) => { if ((c as THREE.Light).isLight) lit = true; });
    if (!lit) { out.push(o); return; }
    for (const c of o.children) expand(c, out);
  };
  const hideList: THREE.Object3D[] = [];
  let hideAt = -1;
  const lastCam = new THREE.Vector3(1e9, 0, 0);
  // Distance to the nearest water, on a 25 m grid over the town and its shores (built on the first refresh from the
  // water's own triangles). Low down and 100+ m from any water, the river is behind the buildings or a sliver at a
  // street's end: the reflection is then refreshed every 8th frame, not every 2nd (it was 3-4 ms of every other
  // frame in the praça, 200 m from the river: perf 4 Dec).
  const GC = 25, GH = 4000, GN = Math.round((2 * GH) / GC);
  let dist: Float32Array | null = null;
  const buildDist = () => {
    const wet = new Uint8Array(GN * GN), g = water.geometry, pos = g.getAttribute('position'), idx = g.index;
    const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
    const n = idx ? idx.count : pos.count;
    const cell = (x: number) => Math.floor((x + GH) / GC);
    for (let t = 0; t < n; t += 3) {
      const i0 = idx ? idx.getX(t) : t, i1 = idx ? idx.getX(t + 1) : t + 1, i2 = idx ? idx.getX(t + 2) : t + 2;
      a.fromBufferAttribute(pos, i0).applyMatrix4(water.matrixWorld); b.fromBufferAttribute(pos, i1).applyMatrix4(water.matrixWorld); c.fromBufferAttribute(pos, i2).applyMatrix4(water.matrixWorld);
      const x0 = Math.max(0, cell(Math.min(a.x, b.x, c.x))), x1 = Math.min(GN - 1, cell(Math.max(a.x, b.x, c.x)));
      const z0 = Math.max(0, cell(Math.min(a.z, b.z, c.z))), z1 = Math.min(GN - 1, cell(Math.max(a.z, b.z, c.z)));
      if (x0 > x1 || z0 > z1) continue;
      const d = (b.z - c.z) * (a.x - c.x) + (c.x - b.x) * (a.z - c.z);
      for (let zi = z0; zi <= z1; zi++) for (let xi = x0; xi <= x1; xi++) {
        if (wet[zi * GN + xi]) continue;
        // the cell's centre inside the triangle, or a corner of the triangle inside the cell
        const px = -GH + (xi + 0.5) * GC, pz = -GH + (zi + 0.5) * GC;
        const l1 = ((b.z - c.z) * (px - c.x) + (c.x - b.x) * (pz - c.z)) / d, l2 = ((c.z - a.z) * (px - c.x) + (a.x - c.x) * (pz - c.z)) / d;
        const inside = l1 >= -0.05 && l2 >= -0.05 && 1 - l1 - l2 >= -0.05;
        if (inside || [a, b, c].some((v) => cell(v.x) === xi && cell(v.z) === zi)) wet[zi * GN + xi] = 1;
      }
    }
    // two-pass chamfer distance (metres) from every cell to the nearest wet one
    const D = new Float32Array(GN * GN).fill(1e9), d1 = GC, d2 = GC * Math.SQRT2;
    for (let i = 0; i < wet.length; i++) if (wet[i]) D[i] = 0;
    for (let z = 0; z < GN; z++) for (let x = 0; x < GN; x++) { const i = z * GN + x; let v = D[i];
      if (x > 0) v = Math.min(v, D[i - 1] + d1); if (z > 0) { v = Math.min(v, D[i - GN] + d1); if (x > 0) v = Math.min(v, D[i - GN - 1] + d2); if (x < GN - 1) v = Math.min(v, D[i - GN + 1] + d2); } D[i] = v; }
    for (let z = GN - 1; z >= 0; z--) for (let x = GN - 1; x >= 0; x--) { const i = z * GN + x; let v = D[i];
      if (x < GN - 1) v = Math.min(v, D[i + 1] + d1); if (z < GN - 1) { v = Math.min(v, D[i + GN] + d1); if (x < GN - 1) v = Math.min(v, D[i + GN + 1] + d2); if (x > 0) v = Math.min(v, D[i + GN - 1] + d2); } D[i] = v; }
    dist = D;
  };
  const waterDist = (x: number, z: number) => {
    if (!dist) buildDist();
    const xi = Math.floor((x + GH) / GC), zi = Math.floor((z + GH) / GC);
    if (xi < 0 || zi < 0 || xi >= GN || zi >= GN) return 0;   // out over the sea: water all round
    return dist![zi * GN + xi];
  };
  water.userData.waterDist = waterDist;
  let speed = 0, lastTime = 0;
  const mirror = function (this: THREE.Object3D, ...a: Parameters<THREE.Object3D['onBeforeRender']>) {
    const sc = a[1] as THREE.Scene;
    if (sc.overrideMaterial) return;
    const t = waterUniforms.uTime.value;
    if (t === lastT) return;          // already refreshed (or skipped) this frame
    lastT = t;
    const cam = a[2] as THREE.Camera;
    const now = performance.now();
    if (lastTime) speed = speed * 0.8 + 0.2 * (cam.position.distanceTo(lastCam) / Math.max(1e-3, (now - lastTime) / 1000));
    lastCam.copy(cam.position); lastTime = now;
    const high = cam.position.y > 35, fast = speed > 40;
    const inland = !high && waterDist(cam.position.x, cam.position.z) > 100;
    if ((frames++ % (inland ? 8 : fast || high ? 3 : 2)) !== 0) return;
    if (!heavy.length) { findHeavy(); const h = heavy.splice(0); for (const o of h) expand(o, heavy); }
    if (hideAt < 0 || frames - hideAt > 300) { hideAt = frames; hideList.length = 0; for (const o of hide) if (o.parent === scene) expand(o, hideList); }
    const hidden: THREE.Object3D[] = [];
    for (const o of hideList) if (o.visible) { o.visible = false; hidden.push(o); }
    if (high) for (const o of heavy) if (o.visible) { o.visible = false; hidden.push(o); }
    if (smallAt < 0 || frames - smallAt > 600) { findSmall(); smallAt = frames; }   // (landmarks stream in: refreshed every ~20 s)
    for (const o of small) if (o.visible) { o.visible = false; hidden.push(o); }
    const K = water.userData.mirrorK as number, cp = cam.position;
    if (K > 0) for (const e of sized) {
      if (!e.m.visible) continue;
      const dx = e.x - cp.x, dy = e.y - cp.y, dz = e.z - cp.z;
      if (Math.sqrt(dx * dx + dy * dy + dz * dz) - e.r > e.r * K) { e.m.visible = false; hidden.push(e.m); }
    }
    render.apply(this, a);
    for (const o of hidden) o.visible = true;
  };
  // The mirror is rendered BEFORE the frame's main render (main.ts calls prerender), not from inside it. A render
  // nested in another gets its own render state, so its lights state had another version number, and every material
  // drawn both in the mirror and in the main view had its program re-derived on every switch (three.js
  // getParameters / getProgram: ~400 a frame, ~4 ms, in a CPU profile). Called from inside the main render it does
  // nothing; the reflection texture keeps the last refresh.
  let pre = false;
  water.onBeforeRender = function (...a: Parameters<THREE.Object3D['onBeforeRender']>) { if (pre) mirror.apply(this, a); };
  const frustum = new THREE.Frustum(), pv = new THREE.Matrix4(), sphere = new THREE.Sphere();
  water.userData.prerender = (renderer: THREE.WebGLRenderer, cam: THREE.Camera) => {
    if (!water.visible) return;
    cam.updateMatrixWorld();
    pv.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); frustum.setFromProjectionMatrix(pv);
    if (!water.geometry.boundingSphere) water.geometry.computeBoundingSphere();
    sphere.copy(water.geometry.boundingSphere!).applyMatrix4(water.matrixWorld);
    if (!frustum.intersectsSphere(sphere)) return;
    pre = true;
    try { mirror.call(water, renderer, scene, cam, water.geometry, water.material as THREE.Material, null as unknown as THREE.Group); }
    finally { pre = false; }
  };
  return <T>(fn: () => T): T => {
    const hidden: THREE.Object3D[] = [], list: THREE.Object3D[] = [];
    for (const o of hide) if (o.parent === scene) expand(o, list);
    for (const o of list) if (o.visible) { o.visible = false; hidden.push(o); }
    try { return fn(); } finally { for (const o of hidden) o.visible = true; }
  };
}
/** Sun glints follow the day: direction and colour from the sky's directional light. */
export function updateWaterSun(water: Water, sun: THREE.DirectionalLight) {
  const u = water.material.uniforms;
  (u.sunDirection.value as THREE.Vector3).copy(sun.position).sub(sun.target.position).normalize();
  (u.sunColor.value as THREE.Color).copy(sun.color).multiplyScalar(Math.min(1.2, sun.intensity / 3.5));
}
