// Where the rain lands: a top-down depth render of the static town around the camera (terrain, roads,
// sidewalks, buildings and their balconies, landmarks, street furniture, café umbrellas). Streaks end on it,
// splashes sit on it, and nothing falls under a roof, an arcade or an awning. Only re-rendered when the
// camera has moved a good part of the map (a few times a minute on foot), depth only, from a separate layer.
import * as THREE from 'three';
import { rainUniforms } from './shared';

/** Layer the rain's top-down camera sees (meshes keep layer 0 for everything else). */
export const RAIN_LAYER = 7;
const SIZE = 256;         // texels per side
const SPAN = 96;          // metres per side (0.375 m texels)
const MOVE = 12;          // re-render when the camera is this far from the map centre (rain box +-22 m)
const ABOVE = 200;        // the map camera sits this far above the eye
const FAR = 600;
/** Let the rain through: the summer shade sails over Rua Teófilo Braga are open-weave fabric. */
const PERMEABLE = new Set(['shade-sails']);

export class RainOcclusion {
  private rt: THREE.WebGLRenderTarget;
  private cam = new THREE.OrthographicCamera(-SPAN / 2, SPAN / 2, SPAN / 2, -SPAN / 2, 0, FAR);
  private mat = new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide });
  private valid = false;
  /** Draw calls of the last refresh (for the perf log). */
  calls = 0;

  constructor(private renderer: THREE.WebGLRenderer, private scene: THREE.Scene, roots: THREE.Object3D[]) {
    this.rt = new THREE.WebGLRenderTarget(SIZE, SIZE, {
      depthBuffer: true, generateMipmaps: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter,
      depthTexture: new THREE.DepthTexture(SIZE, SIZE, THREE.FloatType),
    });
    this.cam.up.set(0, 0, -1);         // map up = north (-z), right = east (+x)
    this.cam.layers.set(RAIN_LAYER);
    for (const r of roots) r.traverse((o) => { if ((o as THREE.Mesh).isMesh && !PERMEABLE.has(o.name)) o.layers.enable(RAIN_LAYER); });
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

    const r = this.renderer, s = this.scene;
    const prevTarget = r.getRenderTarget(), prevOverride = s.overrideMaterial, prevBg = s.background;
    const prevAuto = r.autoClear, prevMatAuto = s.matrixWorldAutoUpdate, prevShadow = r.shadowMap.autoUpdate;
    s.overrideMaterial = this.mat; s.background = null; s.matrixWorldAutoUpdate = false;
    r.autoClear = false; r.shadowMap.autoUpdate = false;
    r.setRenderTarget(this.rt);
    r.clear(false, true, false);
    r.render(s, this.cam);
    this.calls = r.info.render.calls;
    r.setRenderTarget(prevTarget);
    s.overrideMaterial = prevOverride; s.background = prevBg; s.matrixWorldAutoUpdate = prevMatAuto;
    r.autoClear = prevAuto; r.shadowMap.autoUpdate = prevShadow;

    u.set(cx, cz, SPAN, top);
    rainUniforms.tRainOcc.value = this.rt.depthTexture!;
    this.valid = true;
  }

  /** Force a refresh (something static moved, e.g. a landmark finished loading). */
  invalidate() { this.valid = false; }
}
