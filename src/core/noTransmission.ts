// Glass in loaded models is plain see-through, never three.js "transmission" (perf, 7 Dec 2026). Import after
// core/texCache.
//
// One transmissive material on screen makes three.js draw every opaque thing in view a second time into an off-screen
// buffer, every frame (renderTransmissionPass), and compile a second set of shaders for it. The furniture's glass
// (the wall clock's face: Poly Haven KHR_materials_transmission) did that whenever it was in the camera's view,
// even behind the walls of its building: 11.5 s of the cold load's main thread was in that pass. The cars already
// had this treatment (sim/vehicle.ts): the material keeps `userData.wasTransmission` so that code still finds it.
import * as THREE from 'three';
import { GLTFLoader, type GLTF } from 'three/addons/loaders/GLTFLoader.js';

function plainGlass(root: THREE.Object3D) {
  root.traverse((o) => {
    const mm = (o as THREE.Mesh).material;
    if (!mm) return;
    for (const m of Array.isArray(mm) ? mm : [mm]) {
      const p = m as THREE.MeshPhysicalMaterial;
      if (!p.isMeshPhysicalMaterial || !(p.transmission > 0)) continue;
      p.userData.wasTransmission = p.transmission;
      p.transmission = 0;
      p.transparent = true;
      p.opacity = Math.min(p.opacity, 0.25);
      p.depthWrite = false;
      p.needsUpdate = true;
    }
  });
}

const load = GLTFLoader.prototype.load;
GLTFLoader.prototype.load = function (this: GLTFLoader, url: string, onLoad: (g: GLTF) => void, onProgress?: (e: ProgressEvent) => void, onError?: (e: unknown) => void) {
  return load.call(this, url, (g: GLTF) => { plainGlass(g.scene); onLoad(g); }, onProgress, onError);
} as typeof GLTFLoader.prototype.load;
