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
  const lastCam = new THREE.Vector3(1e9, 0, 0);
  let speed = 0, lastTime = 0;
  water.onBeforeRender = function (...a: Parameters<THREE.Object3D['onBeforeRender']>) {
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
    if ((frames++ % (fast || high ? 3 : 2)) !== 0) return;
    if (!heavy.length) findHeavy();
    const hidden: THREE.Object3D[] = [];
    for (const o of hide) if (o.visible && o.parent === scene) { o.visible = false; hidden.push(o); }
    if (high) for (const o of heavy) if (o.visible) { o.visible = false; hidden.push(o); }
    render.apply(this, a);
    for (const o of hidden) o.visible = true;
  };
  return <T>(fn: () => T): T => {
    const hidden: THREE.Object3D[] = [];
    for (const o of hide) if (o.visible && o.parent === scene) { o.visible = false; hidden.push(o); }
    try { return fn(); } finally { for (const o of hidden) o.visible = true; }
  };
}
/** Sun glints follow the day: direction and colour from the sky's directional light. */
export function updateWaterSun(water: Water, sun: THREE.DirectionalLight) {
  const u = water.material.uniforms;
  (u.sunDirection.value as THREE.Vector3).copy(sun.position).sub(sun.target.position).normalize();
  (u.sunColor.value as THREE.Color).copy(sun.color).multiplyScalar(Math.min(1.2, sun.intensity / 3.5));
}
