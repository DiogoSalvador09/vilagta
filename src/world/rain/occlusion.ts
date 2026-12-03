// Where the rain lands: a top-down depth render of the static town around the camera (terrain, roads,
// sidewalks, buildings and their balconies, landmarks, street furniture, café umbrellas). Streaks end on it,
// splashes sit on it, and nothing falls under a roof, an arcade or an awning. Only re-rendered when the
// camera has moved a good part of the map (a few times a minute on foot), depth only.
// It draws its own scene of proxies (same geometry, same world matrices and instance buffers as the real
// meshes): rendering the game's scene from a second camera would share its render state, and the next shadow
// pass would then compile a set of light-less shader variants (a hitch on the first rain).
import * as THREE from 'three';
import { rainUniforms } from './shared';

const SIZE = 256;         // texels per side
const SPAN = 96;          // metres per side (0.375 m texels)
const MOVE = 12;          // re-render when the camera is this far from the map centre (rain box +-20 m)
const ABOVE = 200;        // the map camera sits this far above the eye
const FAR = 600;
/** Let the rain through: the summer shade sails over Rua Teófilo Braga are open-weave fabric. */
const PERMEABLE = new Set(['shade-sails']);

interface Proxy { src: THREE.Mesh; mesh: THREE.Mesh }

export class RainOcclusion {
  private rt: THREE.WebGLRenderTarget;
  private cam = new THREE.OrthographicCamera(-SPAN / 2, SPAN / 2, SPAN / 2, -SPAN / 2, 0, FAR);
  private mat = new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide });
  private scene = new THREE.Scene();
  private proxies: Proxy[] = [];
  private valid = false;

  constructor(private renderer: THREE.WebGLRenderer, roots: THREE.Object3D[]) {
    this.rt = new THREE.WebGLRenderTarget(SIZE, SIZE, {
      depthBuffer: true, generateMipmaps: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter,
      depthTexture: new THREE.DepthTexture(SIZE, SIZE, THREE.FloatType),
    });
    this.cam.up.set(0, 0, -1);         // map up = north (-z), right = east (+x)
    this.scene.matrixWorldAutoUpdate = false;
    for (const r of roots) r.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh || PERMEABLE.has(m.name) || (m as unknown as THREE.BatchedMesh).isBatchedMesh || (m as THREE.SkinnedMesh).isSkinnedMesh) return;
      const im = m as THREE.InstancedMesh;
      let p: THREE.Mesh;
      if (im.isInstancedMesh) {
        const q = new THREE.InstancedMesh(m.geometry, this.mat, im.count);
        q.instanceMatrix = im.instanceMatrix;    // the same buffer: no copy
        p = q;
      } else p = new THREE.Mesh(m.geometry, this.mat);
      p.matrixAutoUpdate = false;
      p.matrixWorldAutoUpdate = false;
      p.matrixWorld = m.matrixWorld;            // shared: follows the real mesh
      this.proxies.push({ src: m, mesh: p });
      this.scene.add(p);
    });
    rainUniforms.uRainOccFar.value = FAR;
  }

  /** Keep the map centred near the eye. Cheap when nothing to do. */
  update(eye: THREE.Vector3) {
    const u = rainUniforms.uRainOcc.value;
    const texel = SPAN / SIZE;
    if (this.valid && Math.abs(eye.x - u.x) < MOVE && Math.abs(eye.z - u.y) < MOVE && Math.abs(eye.y + ABOVE - u.w) < 60) return;
    const cx = Math.round(eye.x / texel) * texel, cz = Math.round(eye.z / texel) * texel;   // texel-snapped: no shimmer
    const top = Math.round(eye.y) + ABOVE;
    this.cam.position.set(cx, top, cz);
    this.cam.lookAt(cx, top - 1, cz);
    this.cam.updateMatrixWorld();
    for (const p of this.proxies) {
      let vis = true;
      for (let o: THREE.Object3D | null = p.src; o && vis; o = o.parent) vis = o.visible;
      p.mesh.visible = vis;
      if ((p.mesh as THREE.InstancedMesh).isInstancedMesh) (p.mesh as THREE.InstancedMesh).count = (p.src as THREE.InstancedMesh).count;
    }

    const r = this.renderer;
    const prevTarget = r.getRenderTarget(), prevAuto = r.autoClear;
    r.autoClear = false;
    r.setRenderTarget(this.rt);
    r.clear(false, true, false);
    r.render(this.scene, this.cam);
    r.setRenderTarget(prevTarget);
    r.autoClear = prevAuto;

    u.set(cx, cz, SPAN, top);
    rainUniforms.tRainOcc.value = this.rt.depthTexture!;
    this.valid = true;
  }

  /** Force a refresh (something static moved). */
  invalidate() { this.valid = false; }
}
