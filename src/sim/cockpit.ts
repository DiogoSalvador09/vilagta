// The first-person cockpit (Z in a car). A real interior, cut from a downloaded car (tools/bake-cockpit.mjs: "2014
// Toyota Corolla E180 EU (with interior)" by armoredwave, CC-BY 4.0) and fitted into the hatchback's cabin, inside an
// inner shell made from the body's own field (carModel.buildCabinShell: roof lining, pillars, door tops; the glass cut
// out). The wheel turns with the steering and the driver's hands hold it; the speedo and rev needles are live and the
// cluster is backlit at night; the rear-view mirror shows the road behind (a small render target, every third frame).
// Loaded on the first Z; nothing of it is drawn or updated while you're not in it.
import * as THREE from 'three';
import { gltfLoader } from '../core/gltf';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { firstPerson } from './firstPerson';
import { CockpitCam } from './camera';
import { buildCabinShell } from './carModel';
import { Car, type BakedCar } from './vehicle';
import { nightUniforms } from '../world/lighting';
import { setting } from '../game/settings';
import { twoBone, rotW, wpos, aimBone, setWorldQ } from './seqKit';
import { GearLever } from './gearLever';

/** The seated player as the cockpit needs it (sim/player.ts). */
export interface CockpitSeat {
  mesh: THREE.Object3D;
  readonly rig: { model: THREE.Object3D; loco: { setTarget(w: Record<string, number>, fade?: number): void; applyWeights(dt: number): void; mixer: THREE.AnimationMixer; act: Record<string, THREE.AnimationAction> } } | null;
  readonly active: boolean; readonly inCarSeq: boolean; readonly downed: boolean;
}

/** Source (the downloaded car, metres, ground y 0, +z forward, +x left) -> the hatchback's shell frame. */
const FIT = { s: 1.03, x: 0, y: 0, z: -0.63 };
// Places in the source car's frame.
const SRC = {
  /** The steering wheel's rim centre and its column axis (forward and down, ~18° below level). */
  wheel: new THREE.Vector3(0.359, 0.835, 0.566), tilt: 0.31, rim: 0.178,
  /** The driver's feet on the pedals (his eyes: DRV). */
  footL: new THREE.Vector3(0.45, 0.31, 0.86), footR: new THREE.Vector3(0.27, 0.31, 0.88),
};
/** The gauges on the cluster texture (M_dashboard.001, 1024 x 512): centre, zero mark, end mark, a mark between. */
const DIALS = {
  rev: { c: [152, 352], a: [62, 295], b: [245, 295], m: [152, 463], max: 8000 },
  kmh: { c: [458, 352], a: [372, 285], b: [540, 282], m: [458, 466], max: 240 },
};
/** Parts of the source interior not used: its roof lining, roof trims and lamps (the shell's own are used). */
const DROP = /^(fabric_high|car_plastic_grainy_gray|klosz)$/;

/**
 * The driver at the wheel (shell frame, metres, radians; tuned on renders, `cockpit.drv` while testing).
 * The eyes (the camera) sit ~15 cm ahead of and ~6 cm above the source car's eye point and the body is put under
 * them: from the old point the 1.8 m body's shoulders were at eye height and the rim 15 cm out of reach (straight
 * arms, hands hovering short of it, the sleeves filling the corners of the view).
 */
const DRV = {
  eye: [0.371, 1.17, -0.54],
  /** the resting view tipped down a little (the wheel and the hands in the lower third, the road above) */
  tilt: 0.07,
  /** the back: lumbar and chest lean back, the neck forward (-); the head is turned back level to the road */
  lumbar: 0.26, chest: 0.02, neck: -0.1,
  /** the shoulders brought forward round the chest (reaching for the rim) and down */
  reach: 0.18, drop: 0.05,
  /** the elbows' way: out, down, back (cabin frame; out is mirrored per side) */
  pole: [0.45, -1, -0.2],
  /** the hands' angle above 9 and 3 o'clock; how far each follows the rim down / up before the rim slides through
   *  it (the hand going up never lets it: the spoke under it would come up through the fingers); the wheel's turn at
   *  full lock (~80 deg) */
  grip: 0.17, down: 0.85, up: 1.4, turn: 1.4,
  /** the hand round the rim: tipped toward 12 o'clock (a diagonal grip), rolled round the rim; the wrist's place
   *  from the rim tube's centre: back along the hand, out of the palm */
  diag: 0.45, roll: 0.0, wristF: 0.085, wristN: 0.032,
  /** share of the hand's turn about the forearm that the forearm takes (the rest at the wrist): the rig has no twist
   *  bones, and all of it at the wrist pinches the skin there */
  twist: 0.5,
  /** the fingers round the rim (index, middle, ring, little: base, middle, tip joint) */
  curl: [[0.75, 0.95, 0.45], [0.85, 1.0, 0.5], [0.9, 1.0, 0.5], [0.95, 0.95, 0.5]],
  /** the thumb's two aim points round the rim, in the rim's frame at the hand: ahead (along the column), toward
   *  12 o'clock, toward the hub */
  thumb: [-0.026, 0.02, 0.0, -0.012, 0.03, 0.03],
  /** the chest's turn with the wheel (rad per rad of wheel) */
  yaw: 0.06,
  /** a reach past this share of the arm's length brings the shoulder forward to it (the clavicle, at most `clav` rad) */
  comfy: 0.94, clav: 0.4,
};

/** The gear lever's gate on the console (source frame: the middle of the automatic selector's slot, which its bezel
 *  covers), and the box round the selector's own handle (taken out; it stood 15 cm over the slot at P). */
const GEAR = { at: new THREE.Vector3(-0.018, 0.52, 0.53), handle: new THREE.Box3(new THREE.Vector3(-0.075, 0.53, 0.55), new THREE.Vector3(0.03, 0.72, 0.66)) };
/**
 * The right hand on the gear knob, in the gate's frame (x toward the driver, y up, z forward): the fingers' way
 * (forward, out to the right, down over the knob), the palm's (down onto its top, a little toward the driver); the
 * wrist back from the knob's top along the hand and up off it; the elbow's way; the fingers round the knob and the
 * thumb down its near side (two aim points: toward the driver, up, forward); how far the hand swings back toward the
 * driver off the rim on its way down.
 */
const SHIFT = {
  F: [-0.45, -0.5, 0.74], palm: [0.22, -1, 0.1],
  wristF: 0.062, wristN: 0.028,
  pole: [-0.8, -1, -0.6],
  curl: [[0.55, 1.0, 0.65], [0.6, 1.05, 0.65], [0.65, 1.05, 0.6], [0.7, 1.0, 0.55]],
  thumb: [0.03, -0.012, -0.004, 0.028, -0.03, 0.014],
  arc: 0.07,
};
/** The rim tube's centre off the wheel's plane (source metres, toward the driver; the tube is ~1.7 cm in radius). */
const RIM_Z = -0.013;

/**
 * The helmet view on the bikes (`cockpit.helm` while testing): the camera at the rider's eyes (his head hidden), as
 * the first version the user liked, but looking down so the bike is in it (the user, 5 Dec: "older was better IF we
 * looked down", "i want to see the bike"). As he sits, the dirt bike's grips were right under his eyes (69 deg below
 * standing, 84 on the gas: only the fender in view): in this view he sits `backDirt` / `backSport` metres further back
 * on the seat and up straighter, his torso at most `sitDirt` / `sitSport` degrees forward of upright (firstPerson,
 * vrsa/rider.js; nothing of him is in view but his arms). (On the sport bike, from back there, the reach to its low
 * clip-ons folded him down into the tank in corners, the user 5 Dec: rider.js now slides him forward instead.)
 * Resting `pitch` below the horizon puts the bars and hands in the lower part of the frame with the road ahead above
 * them, and a wheelie lifts the bike up into the middle (the view takes only `follow` of the bike's pitch). Leaning
 * with the bike by `lean` (the rider holds his head straighter than the bike). Lens: the first-person setting plus
 * `lens`, wider with speed (`spd`).
 */
const HELM = { pitch: 0.55, follow: 0.4, lean: 0.4, lens: 4, spd: 10, sitDirt: 10, sitSport: 40, backDirt: 0.35, backSport: 0.2 };

/** One arm of the driver, from the rig's bind pose: each bone's own axes, so the solve sets whole rotations. */
interface DArm {
  sg: 1 | -1;
  cl: THREE.Object3D; up: THREE.Object3D; fo: THREE.Object3D; hd: THREE.Object3D;
  /** upper arm / forearm: the bone's axis and the elbow's hinge in its own frame */
  axU: THREE.Vector3; hgU: THREE.Vector3; axF: THREE.Vector3; hgF: THREE.Vector3;
  /** the hand's frame (toward the middle finger, little finger -> index) and its bind rotation in the forearm's */
  f: THREE.Vector3; u: THREE.Vector3; lb: THREE.Quaternion;
  fingers: { b: THREE.Object3D; q: THREE.Quaternion; d: number; j: number }[];
  thumb: { b: THREE.Object3D; q: THREE.Quaternion }[];
}
interface DRig { L: DArm; R: DArm; head: THREE.Object3D; eye: THREE.Vector3 }

/** The rig's bind pose read once: arms, hands, fingers, and the eyes' midpoint in the head's frame. */
function buildDriver(model: THREE.Object3D): DRig | null {
  let sk: THREE.SkinnedMesh | null = null;
  model.traverse((o) => { if (!sk && (o as THREE.SkinnedMesh).isSkinnedMesh) sk = o as THREE.SkinnedMesh; });
  const skm = sk as THREE.SkinnedMesh | null;
  if (!skm) return null;
  const bones = skm.skeleton.bones;
  const B = (n: string) => model.getObjectByName(n);
  const M = (b: THREE.Object3D | undefined | null) => {
    const i = b ? bones.indexOf(b as THREE.Bone) : -1;
    return i < 0 ? null : new THREE.Matrix4().copy(skm.skeleton.boneInverses[i]).invert();
  };
  const P = (m: THREE.Matrix4) => new THREE.Vector3().setFromMatrixPosition(m);
  const Q = (m: THREE.Matrix4) => { const q = new THREE.Quaternion(); m.decompose(new THREE.Vector3(), q, new THREE.Vector3()); return q; };
  const local = (q: THREE.Quaternion, v: THREE.Vector3) => v.clone().applyQuaternion(q.clone().invert()).normalize();
  /** a bone's bind rotation in its parent's frame */
  const lq = (b: THREE.Object3D) => { const mb = M(b), mp = M(b.parent); return mb && mp ? Q(mp).invert().multiply(Q(mb)) : b.quaternion.clone(); };
  const arm = (s: 'L' | 'R'): DArm | null => {
    const cl = B(`Bip01_${s}_Clavicle`), up = B(`Bip01_${s}_UpperArm`), fo = B(`Bip01_${s}_Forearm`), hd = B(`Bip01_${s}_Hand`);
    const mU = M(up), mF = M(fo), mH = M(hd), m1 = M(B(`Bip01_${s}_Finger1`)), m2 = M(B(`Bip01_${s}_Finger2`)), m4 = M(B(`Bip01_${s}_Finger4`));
    if (!cl || !up || !fo || !hd || !mU || !mF || !mH || !m1 || !m2 || !m4) return null;
    const pU = P(mU), pF = P(mF), pH = P(mH), qU = Q(mU), qF = Q(mF), qH = Q(mH);
    // the elbow's hinge: the bind pose has it a little bent, forearm forward
    const hinge = pF.clone().sub(pU).cross(pH.clone().sub(pF)).normalize();
    const f = P(m2).sub(pH).normalize(), u = P(m1).sub(P(m4));
    u.addScaledVector(f, -u.dot(f));
    const fingers: DArm['fingers'] = [];
    for (let k = 1; k <= 4; k++) ['', '1', '2'].forEach((j, n) => { const b = B(`Bip01_${s}_Finger${k}${j}`); if (b) fingers.push({ b, q: lq(b), d: k - 1, j: n }); });
    const thumb = ['', '1', '2'].map((j) => B(`Bip01_${s}_Finger0${j}`)).filter((b): b is THREE.Object3D => !!b).map((b) => ({ b, q: lq(b) }));
    return {
      sg: s === 'L' ? 1 : -1, cl, up, fo, hd,
      axU: local(qU, pF.clone().sub(pU)), hgU: local(qU, hinge), axF: local(qF, pH.clone().sub(pF)), hgF: local(qF, hinge),
      f: local(qH, f), u: local(qH, u), lb: qF.clone().invert().multiply(qH), fingers, thumb,
    };
  };
  const L = arm('L'), R = arm('R'), head = B('Bip01_Head'), mHd = M(head), mL = M(B('Bip01_LEye')), mR = M(B('Bip01_REye'));
  if (!L || !R || !head || !mHd || !mL || !mR) return null;
  const eye = P(mL).add(P(mR)).multiplyScalar(0.5).applyMatrix4(mHd.clone().invert());
  return { L, R, head, eye };
}

/** The rotation taking a bone's own pair of axes (a, b) onto the wanted world pair (A, B); b, B square to a, A. */
function frameQ(a: THREE.Vector3, b: THREE.Vector3, A: THREE.Vector3, B: THREE.Vector3): THREE.Quaternion {
  const b1 = b.clone().addScaledVector(a, -b.dot(a)).normalize(), B1 = B.clone().addScaledVector(A, -B.dot(A)).normalize();
  const m = new THREE.Matrix4().makeBasis(A, B1, A.clone().cross(B1));
  m.multiply(new THREE.Matrix4().makeBasis(a, b1, a.clone().cross(b1)).transpose());
  return new THREE.Quaternion().setFromRotationMatrix(m);
}

/** Where the eyes are (world) with the head at its own scale `s` (it's hidden at 0.001 in first person). */
function eyeOf(D: DRig, out: THREE.Vector3, s = 1): THREE.Vector3 {
  const h = D.head;
  h.parent!.updateWorldMatrix(true, false);
  return out.copy(D.eye).applyMatrix4(_m.compose(h.position, h.quaternion, _sc.setScalar(s))).applyMatrix4(h.parent!.matrixWorld);
}
const _m = new THREE.Matrix4(), _sc = new THREE.Vector3(1, 1, 1);

const _v = new THREE.Vector3(), _w = new THREE.Vector3(), _q = new THREE.Quaternion();
const _X = new THREE.Vector3(1, 0, 0), _Y = new THREE.Vector3(0, 1, 0), _Z = new THREE.Vector3(0, 0, 1);

export class Cockpit {
  /** Asked for by Z (and allowed: in the car, seated). */
  on = false;
  readonly cam: CockpitCam;
  private root: THREE.Group | null = null;
  private loading: Promise<void> | null = null;
  private spin: THREE.Object3D | null = null;
  private needles: { obj: THREE.Object3D; a0: number; sweep: number; max: number; kind: 'rev' | 'kmh'; v: number }[] = [];
  private glow: THREE.MeshStandardMaterial[] = [];
  private mirror: { rt: THREE.WebGLRenderTarget; cam: THREE.PerspectiveCamera; mesh: THREE.Mesh; n: number } | null = null;
  private eye = new THREE.Vector3();
  private prevNear = 0.3;
  private headHidden: THREE.Object3D | null = null;
  /** the head's own scale, given back when it's shown again (the player's is 0.94, not 1) */
  private headScale = 1;
  private fold = 0;
  private wheelRot = 0;
  /** How the driver sits and holds the wheel, and the helmet view (tuning, see DRV / HELM). */
  readonly drv = { ...DRV, eye: [...DRV.eye] };
  /** The rim tube's radius and its offset off the wheel's plane, in the wheel pivot's units (the Corolla's source
   *  frame, or metres in a baked car), and the feet on the pedals (shell frame). */
  private rim = SRC.rim;
  private rimZ = RIM_Z;
  private feet: [THREE.Vector3, THREE.Vector3] = [fit(SRC.footL), fit(SRC.footR)];
  readonly helm = HELM;
  private drvRig: DRig | null | undefined;
  private bones: Map<string, THREE.Object3D | null> | undefined;
  private pivot: THREE.Object3D | null = null;
  /** The manual gear lever on the console (and the shift the right hand makes with it). */
  private lever: GearLever | null = null;
  get gearLever() { return this.lever; }
  /** The helmet view's own lens, and the bike camera's when the helmet view came on (given back after). */
  private hfov = 0;
  private chaseFov = 0;
  /** Objects left out of the mirror's view (trees, grass, people... as the river mirror does). */
  mirrorHide: THREE.Object3D[] = [];
  constructor(private car: Car, private camera: THREE.PerspectiveCamera, private seat: CockpitSeat, private scene: THREE.Scene) {
    this.cam = new CockpitCam(camera);
    this.eye.set(DRV.eye[0], DRV.eye[1] + Car.GROUND_Y, DRV.eye[2]);
  }

  /** Z: into / out of the driver's seat view. Only seated in the car (not getting in or out). */
  toggle(): boolean {
    if (this.on) { this.setOn(false); return false; }
    if (!this.canBeOn()) return false;
    this.setOn(true);
    return true;
  }
  private canBeOn() { return !this.seat.active && !this.seat.inCarSeq && !this.seat.downed && !!this.car.visualBody; }

  private setOn(on: boolean) {
    if (on === this.on) return;
    this.on = on;
    firstPerson.on = on;
    if (on) {
      this.cam.reset();
      this.prevNear = this.camera.near;
      this.camera.near = 0.1; this.camera.updateProjectionMatrix();
      this.load();
    } else {
      this.camera.near = this.prevNear; this.camera.updateProjectionMatrix();
    }
    this.show(on && !!this.root);
  }

  /** The cabin pieces in, the outside-only ones out (and back). */
  private show(fp: boolean) {
    // (a baked car's dials and gear lever are part of its cabin, seen through the glass too)
    if (this.root) this.root.visible = fp || !!this.car.baked || this.fitted;
    const lining = this.car.lining; if (lining) lining.visible = !fp;
    if (this.car.cabin) this.car.cabin.visible = !fp && !this.fitted;
    // the body: seated and visible in both 3rd person (with head) and 1st person (head clipped by PLAYER_NEAR_CUT)
    if (!this.seat.active && !this.seat.inCarSeq && !this.seat.downed) this.seat.mesh.visible = true;
  }

  /** Load and build the cabin ahead of the first Z (main.ts, a few seconds into play) and compile its shaders with
   *  `warm`: loaded on the key press, the 4 MB interior and its programs stalled that first switch. */
  preload(warm?: (root: THREE.Object3D) => Promise<unknown>): Promise<unknown> {
    this.load();
    return (this.loading?.then(() => (this.root && warm ? warm(this.root) : undefined)) ?? Promise.resolve()).catch(() => {});
  }

  private load() {
    if (this.loading) return;
    const gl = gltfLoader();
    const knobP = gl.loadAsync('/assets/cockpit/gearknob.glb').then((k) => k.scene, (e) => { console.warn('gear knob failed', e); return null; });
    if (this.car.baked) {
      // a baked car brings its own interior, wheel and dials: only the gear knob to fetch
      this.loading = knobP.then((k) => { this.buildE46(k, null, this.car.baked!); this.show(this.on); }).catch((e) => console.warn('cockpit failed', e));
      return;
    }
    if (this.car.isCustomModel) {
      // the E46 (its own textured body): the detailed E46 cabin (tools/bake-e46.py --cabin) fitted inside it
      this.loading = Promise.all([gl.loadAsync('/assets/vehicles/car/e46_cabin.glb'), knobP]).then(([g, k]) => {
        let spec: BakedCar | null = null;
        g.scene.traverse((o) => { if (!spec && typeof o.userData.vila === 'string') spec = JSON.parse(o.userData.vila); });
        if (!spec) throw new Error('e46_cabin.glb: no measurements');
        this.buildE46(k, g.scene, spec);
        this.show(this.on);
      }).catch((e) => console.warn('cockpit failed', e));
      return;
    }
    this.loading = Promise.all([
      gl.loadAsync('/assets/cockpit/interior.glb'),
      gl.loadAsync('/assets/cockpit/gearknob.glb').catch((e) => { console.warn('gear knob failed', e); return null; }),
    ]).then(([g, k]) => {
      this.build(g.scene, k?.scene ?? null);
      if (this.on) this.show(true);
    }).catch((e) => console.warn('cockpit failed', e));
  }

  private build(src: THREE.Group, knob: THREE.Object3D | null) {
    const body = this.car.visualBody; if (!body) return;
    const root = new THREE.Group(); root.name = 'cockpit';
    root.position.y = Car.GROUND_Y;   // shell frame: ground at y = 0
    // ---- the inner shell from the body's field (procedural hatchback only; custom GLB cars have their own roof/pillars) ----
    if (!this.car.isCustomModel) {
      const shellMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, metalness: 0, side: THREE.BackSide, envMapIntensity: 0.5 });
      const shell = new THREE.Mesh(buildCabinShell(), shellMat);
      shell.receiveShadow = true; shell.name = 'cockpit-shell';
      root.add(shell);
    }
    // ---- the interior, fitted ----
    src.updateMatrixWorld(true);
    const drop: THREE.Object3D[] = [];
    let cluster: THREE.Mesh | null = null, mirrorMesh: THREE.Mesh | null = null;
    src.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      const mat = m.material as THREE.MeshStandardMaterial;
      if (DROP.test(mat.name) || (this.car.isCustomModel && /miror|belts/i.test(mat.name))) { drop.push(m); return; }
      m.castShadow = false; m.receiveShadow = true;
      mat.envMapIntensity = 0.55;   // under a roof: the sky lights it through the glass only
      if (mat.name === 'M_dashboard.001') cluster = m;
      if (mat.name === 'miror' && !this.car.isCustomModel) mirrorMesh = m;
    });
    for (const m of drop) m.removeFromParent();
    // the source's own pillar trims stand above its waist line at its own angles (shards in our windows): the doors and
    // pillars up there are the shell's (the mirror's mount in the middle stays)
    const yClip = this.car.isCustomModel ? 0.88 : 1.03;
    src.getObjectByName('corolla_e180_interior1')?.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh && !/miror|belts/.test((m.material as THREE.Material).name)) clipWhere(m, (p) => p.y > yClip && (this.car.isCustomModel || Math.abs(p.x) > 0.25)); });
    // and the trims at the dash's ends that climb its A-pillars
    for (const n of ['corolla_e180_interior_front', 'corolla_e180_dashboard', 'corolla_e180_dashboard.001', 'corolla_e180_dashboard001']) {
      src.getObjectByName(n)?.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) clipWhere(m, (p) => Math.abs(p.x) > 0.55 && p.y > yClip); });
    }
    // the wheel on a pivot at its rim centre, turning about its column
    const wheelNode = src.getObjectByName('corolla_e180_steering_wheel');
    if (wheelNode) {
      // no maker's badge on the hub (the car is no make in particular)
      wheelNode.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh && (m.material as THREE.Material).name === 'main_paint') dropBadge(m); });
      const pivot = new THREE.Group(), spin = new THREE.Group();
      pivot.position.copy(SRC.wheel);
      const z = new THREE.Vector3(0, -Math.sin(SRC.tilt), Math.cos(SRC.tilt)), x = new THREE.Vector3(1, 0, 0), y = new THREE.Vector3().crossVectors(z, x);
      pivot.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z));
      src.add(pivot); pivot.add(spin);
      pivot.updateMatrixWorld(true);
      spin.attach(wheelNode);
      this.spin = spin; this.pivot = pivot;
    }
    if (cluster) this.makeGauges(src, cluster);
    if (mirrorMesh) this.makeMirror(src, mirrorMesh);
    // the manual gear lever over the source's automatic selector gate (the selector's handle taken out)
    src.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) clipWhere(m, (p) => GEAR.handle.containsPoint(p)); });
    const lever = new GearLever(knob);
    lever.gate.position.copy(GEAR.at);
    src.add(lever.group);
    this.lever = lever;
    mergeStatic(src, [this.spin, cluster, this.mirror?.mesh ?? null, lever.group, ...this.needles.map((n) => n.obj.parent)]);
    src.scale.setScalar(FIT.s); src.position.set(FIT.x, FIT.y, FIT.z);
    root.add(src);
    root.visible = false;
    body.add(root);
    this.root = root;
  }

  /** The gear lever in the car's gear (R while reversing; `hand`: the right hand makes the change), the needles, the
   *  backlight at night. */
  private liveParts(dt: number, hand: boolean) {
    const car = this.car;
    this.lever?.update(dt, car.speed < -0.3 ? 'R' : String(car.gear), hand);
    const kmh = Math.abs(car.speed) * 3.6;
    for (const n of this.needles) {
      const v = n.kind === 'kmh' ? kmh : car.rpm;
      n.v += (v - n.v) * (1 - Math.exp(-dt * (n.kind === 'kmh' ? 8 : 12)));
      n.obj.rotation.z = n.a0 + n.sweep * THREE.MathUtils.clamp(n.v / n.max, 0, 1.04);
    }
    const night = nightUniforms.uNight.value;
    for (const m of this.glow) m.emissiveIntensity = m === this.glow[0] ? 0.35 + 1.4 * night : 0.12 + 1.5 * night;
    for (const m of this.fill) m.emissiveIntensity = 0.3 * firstPerson.k * (1 - 0.6 * night);
  }

  /** A baked car's cockpit (vehicle.ts BakedCar): its own interior stays as it is; here its steering wheel goes on a
   *  pivot turning about its column, the gear lever stands on its console (its own shifter hidden), the two dials get
   *  drawn faces and one live needle each, and the driver's eye, rim and pedals come from its measurements. */
  private buildE46(knob: THREE.Object3D | null, cabin: THREE.Object3D | null, spec: BakedCar) {
    const car = this.car, body = car.visualBody; if (!body) return;
    const root = new THREE.Group(); root.name = 'cockpit';
    root.position.y = car.groundY;   // the model's frame: ground at y = 0
    if (cabin) {
      // fitted into the car's own body: scaled so its axles land on the body's (wheelbase), centred between them
      const f = car.ctrl.wheelChassisConnectionPointCs(0)!, r = car.ctrl.wheelChassisConnectionPointCs(2)!;
      const s = (f.z - r.z) / (spec.wheels.FL[2] - spec.wheels.RL[2]);
      root.scale.setScalar(s);
      root.position.z = (f.z + r.z) / 2 - s * (spec.wheels.FL[2] + spec.wheels.RL[2]) / 2;
      root.add(cabin);
      this.fitted = true;
      if (car.cabin) car.cabin.visible = false;   // the body's own low-detail cabin, for good
      this.dress(root, knob);
    }
    body.add(root);
    root.updateMatrix();
    body.updateWorldMatrix(true, true);
    const parts = cabin ?? body;
    const V = (a: readonly number[]) => new THREE.Vector3(a[0], a[1], a[2]);
    // the wheel: pivot at the rim's centre, local z down the column (away from the driver), x to the car's left
    const S = spec.steering, wc = V(S.c);
    const z = V(S.axis).normalize(), x = new THREE.Vector3(1, 0, 0).addScaledVector(z, -z.x).normalize(), y = new THREE.Vector3().crossVectors(z, x);
    const pivot = new THREE.Group(), spin = new THREE.Group();
    pivot.position.copy(wc);
    pivot.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z));
    root.add(pivot); pivot.add(spin);
    pivot.updateMatrixWorld(true);
    const node = parts.getObjectByName('steering');
    if (node) spin.attach(node);
    this.spin = spin; this.pivot = pivot;
    this.rim = S.r * 0.9; this.rimZ = -0.012;
    this.makeRoundel(spin, S.r);
    // the driver: eyes over the seat behind the wheel as in the source car (0.31 m above its centre, 0.49 m behind),
    // feet on the pedals 0.31 m ahead of it, either side of the column (all in the cockpit root's frame)
    this.drv.eye = [wc.x, wc.y + 0.31, wc.z - 0.49];
    this.eyeIn(root);
    this.feet = [new THREE.Vector3(wc.x + 0.09, 0.3, wc.z + 0.31), new THREE.Vector3(wc.x - 0.1, 0.3, wc.z + 0.33)];
    // the gear lever on the console over the car's own (hidden) shifter
    const own = parts.getObjectByName('shifter'); if (own) own.visible = false;
    const lever = new GearLever(knob);
    lever.gate.position.set(spec.shifter[0], spec.shifter[1] + 0.1, spec.shifter[2]);
    root.add(lever.group);
    this.lever = lever;
    // the model's own dial faces are blank (its textures weren't in the download): ours replace them
    parts.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) for (const mt of ([] as THREE.Material[]).concat(m.material)) if (mt.name === 'dial') mt.visible = false; });
    this.makeBakedGauges(root, spec);
    this.root = root;
  }
  /** The E46 cabin is fitted (scaled into the car's own body): its root's frame is not the body's. */
  private fitted = false;
  /** The camera's eye in the car body's frame, from `drv.eye` in the cockpit root's frame. */
  private eyeIn(root: THREE.Object3D) {
    root.updateMatrix();
    this.eye.set(this.drv.eye[0], this.drv.eye[1], this.drv.eye[2]).applyMatrix4(root.matrix);
  }

  /** The cabin's look (the download has no textures): a leather grain on the leather and cloth, a finer one on the
   *  plastics (the gear knob's own leather normal map), and an inner glow lifted in first person so the dash reads
   *  instead of going black under the roof (cheaper than a light, and no shader rebuild when it changes). */
  private dress(root: THREE.Object3D, knob: THREE.Object3D | null) {
    let grain: THREE.Texture | null = null;
    knob?.traverse((o) => { const m = o as THREE.Mesh; const mt = m.isMesh ? m.material as THREE.MeshStandardMaterial : null; if (!grain && mt?.normalMap) grain = mt.normalMap; });
    const tile = (rep: number) => { if (!grain) return null; const g = (grain as THREE.Texture).clone(); g.wrapS = g.wrapT = THREE.RepeatWrapping; g.repeat.set(rep, rep); g.needsUpdate = true; return g; };
    const leather = tile(6), plastic = tile(22);
    const done = new Set<THREE.Material>();
    root.traverse((o) => {
      const m = o as THREE.Mesh; if (!m.isMesh) return;
      m.castShadow = false; m.receiveShadow = true;
      for (const mt of ([] as THREE.Material[]).concat(m.material)) {
        const s = mt as THREE.MeshStandardMaterial;
        if (done.has(s) || !s.isMeshStandardMaterial) continue;
        done.add(s);
        const soft = /^(leather|cloth|carpet)$/.test(s.name), hard = /^(black|trim|satin)$/.test(s.name);
        if (soft && leather) { s.normalMap = leather; s.normalScale.set(0.6, 0.6); }
        if (hard && plastic) { s.normalMap = plastic; s.normalScale.set(0.25, 0.25); }
        if (soft || hard) {
          s.color.multiplyScalar(1.2);   // the source's near-black greys read as holes
          s.emissive.copy(s.color); s.emissiveIntensity = 0;
          this.fill.push(s);
        }
        s.envMapIntensity = 0.7;
      }
    });
  }
  /** Cabin materials lifted in first person (emissive = their colour, by `firstPerson.k`). */
  private fill: THREE.MeshStandardMaterial[] = [];

  /** A BMW roundel on the steering wheel's hub, facing the driver (`spin`'s frame: z down the column). */
  private makeRoundel(spin: THREE.Object3D, r: number) {
    const N = 256, cv = document.createElement('canvas'); cv.width = cv.height = N;
    const g = cv.getContext('2d')!, C = N / 2;
    g.fillStyle = '#111'; g.beginPath(); g.arc(C, C, C, 0, Math.PI * 2); g.fill();
    g.strokeStyle = '#c8c8c8'; g.lineWidth = 6; g.beginPath(); g.arc(C, C, C - 4, 0, Math.PI * 2); g.stroke();
    const inner = C * 0.6;
    for (let q = 0; q < 4; q++) {   // blue and white quarters, blue top-left / bottom-right
      g.fillStyle = q % 2 === 0 ? '#f4f4f4' : '#1c69d4';
      g.beginPath(); g.moveTo(C, C); g.arc(C, C, inner, -Math.PI / 2 + q * Math.PI / 2, q * Math.PI / 2); g.closePath(); g.fill();
    }
    g.strokeStyle = '#c8c8c8'; g.lineWidth = 4; g.beginPath(); g.arc(C, C, inner, 0, Math.PI * 2); g.stroke();
    g.fillStyle = '#f4f4f4'; g.font = '700 46px Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    const word = 'BMW', a0 = -Math.PI * 0.72, step = Math.PI * 0.22;
    for (let i = 0; i < 3; i++) {
      const a = a0 + i * step; g.save(); g.translate(C + Math.cos(a) * C * 0.8, C + Math.sin(a) * C * 0.8); g.rotate(a + Math.PI / 2); g.fillText(word[i], 0, 0); g.restore();
    }
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
    const badge = new THREE.Mesh(new THREE.CircleGeometry(r * 0.17, 40), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.35, metalness: 0.2 }));
    badge.name = 'roundel';
    // on the hub, toward the driver, facing him (the circle faces +z: turn it round to face -z)
    badge.position.z = -0.045; badge.rotation.y = Math.PI;
    spin.add(badge);
  }

  /** The speedometer (0-260 km/h) and rev counter (0-7000, red from 6500) of the E46: black faces with white marks
   *  (orange-lit at night), drawn on canvases over the model's blank dial faces, and one needle each. */
  private makeBakedGauges(root: THREE.Group, spec: NonNullable<Car['baked']>) {
    const needleMat = new THREE.MeshStandardMaterial({ color: 0xff5a1e, emissive: 0xff4010, emissiveIntensity: 0.6, roughness: 0.4 });
    const hubMat = new THREE.MeshStandardMaterial({ color: 0x0b0b0c, roughness: 0.35, metalness: 0.3 });
    this.glow.push(needleMat);
    // the sweep: zero at 7:30, the end at 4:30, clockwise as the driver sees it (angles about the face's normal)
    const a0 = 1.25 * Math.PI, sweep = -1.5 * Math.PI;
    const kinds = [
      { kind: 'kmh' as const, max: 260, major: 20, minor: 10, label: (v: number) => String(v), red: Infinity, unit: 'km/h' },
      { kind: 'rev' as const, max: 7000, major: 1000, minor: 500, label: (v: number) => String(v / 1000), red: 6500, unit: '1/min x1000' },
    ];
    spec.dials.slice(0, 2).forEach((d, i) => {
      const K = kinds[i];
      const zf = new THREE.Vector3(-d.n[0], -d.n[1], -d.n[2]).normalize();   // toward the driver
      const up = new THREE.Vector3(0, 1, 0).addScaledVector(zf, -zf.y).normalize(), xf = new THREE.Vector3().crossVectors(up, zf);
      const pivot = new THREE.Group();
      // a little smaller and lower than the model's face, inside the hood's opening (from the driver's eye its lip hid the top)
      pivot.position.set(d.c[0], d.c[1], d.c[2]).addScaledVector(zf, 0.012).addScaledVector(up, -0.008);
      pivot.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(xf, up, zf));
      const r = d.r * 0.86;
      // the face: a canvas, marks round the sweep
      const N = 512, cv = document.createElement('canvas'); cv.width = cv.height = N;
      const g = cv.getContext('2d')!, C = N / 2, R = N * 0.47;
      g.fillStyle = '#060607'; g.beginPath(); g.arc(C, C, C, 0, Math.PI * 2); g.fill();
      const at = (frac: number, rr: number) => { const t = a0 + sweep * frac; return [C + rr * Math.cos(t), C - rr * Math.sin(t)]; };
      for (let v = 0; v <= K.max + 1e-6; v += K.minor) {
        const f = v / K.max, major = Math.abs(v / K.major - Math.round(v / K.major)) < 1e-6;
        const [x0, y0] = at(f, R), [x1, y1] = at(f, R - (major ? 34 : 18));
        g.strokeStyle = v >= K.red ? '#e0301e' : '#f2f2f2'; g.lineWidth = major ? 7 : 3.5;
        g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
        if (major) {
          const [tx, ty] = at(f, R - 78);
          g.fillStyle = v >= K.red ? '#e0301e' : '#f2f2f2'; g.font = '600 44px Bahnschrift, Arial, sans-serif';
          g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(K.label(v), tx, ty);
        }
      }
      if (K.red < Infinity) {   // the red arc
        g.strokeStyle = '#e0301e'; g.lineWidth = 10; g.beginPath();
        const t0 = a0 + sweep * (K.red / K.max), t1 = a0 + sweep;
        g.arc(C, C, R - 5, -t0, -t1, false); g.stroke();
      }
      g.fillStyle = '#bdbdbd'; g.font = '400 26px Bahnschrift, Arial, sans-serif'; g.textAlign = 'center';
      g.fillText(K.unit, C, C + R * 0.42);
      const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
      const faceMat = new THREE.MeshStandardMaterial({ map: tex, emissiveMap: tex, emissive: 0xff8a3a, emissiveIntensity: 0.12, roughness: 0.6 });
      this.glow.push(faceMat);
      const face = new THREE.Mesh(new THREE.CircleGeometry(r, 48), faceMat);
      // the needle: from just behind the hub out to the marks
      const shape = new THREE.Shape(), len = r * 0.9;
      shape.moveTo(-r * 0.16, -0.0016); shape.lineTo(len, -0.0006); shape.lineTo(len, 0.0006); shape.lineTo(-r * 0.16, 0.0016);
      const needle = new THREE.Mesh(new THREE.ShapeGeometry(shape), needleMat); needle.position.z = 0.0015;
      const turn = new THREE.Group(); turn.add(needle);
      const hub = new THREE.Mesh(new THREE.CircleGeometry(r * 0.12, 20), hubMat); hub.position.z = 0.003;
      pivot.add(face, turn, hub);
      root.add(pivot);
      this.needles.push({ obj: turn, a0, sweep, max: K.max, kind: K.kind, v: 0 });
    });
  }

  /** Needles on the two dials (where the cluster texture puts them), and the markings backlit at night. */
  private makeGauges(src: THREE.Group, cluster: THREE.Mesh) {
    const g = cluster.geometry, uv = g.attributes.uv as THREE.BufferAttribute, pos = g.attributes.position as THREE.BufferAttribute;
    const idx = g.index ? g.index.array : null;
    const mat = cluster.material as THREE.MeshStandardMaterial;
    // texel (of the 1024 x 512 original) -> the point on the face (source frame)
    const at = (px: number[]): THREE.Vector3 | null => {
      const u = px[0] / 1024, v = px[1] / 512;
      const n = idx ? idx.length : pos.count;
      for (let t = 0; t < n; t += 3) {
        const a = idx ? idx[t] : t, b = idx ? idx[t + 1] : t + 1, c = idx ? idx[t + 2] : t + 2;
        const ax = uv.getX(a), ay = uv.getY(a), bx = uv.getX(b), by = uv.getY(b), cx = uv.getX(c), cy = uv.getY(c);
        const d = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy);
        if (Math.abs(d) < 1e-12) continue;
        const l1 = ((by - cy) * (u - cx) + (cx - bx) * (v - cy)) / d, l2 = ((cy - ay) * (u - cx) + (ax - cx) * (v - cy)) / d, l3 = 1 - l1 - l2;
        if (l1 < -1e-4 || l2 < -1e-4 || l3 < -1e-4) continue;
        const p = new THREE.Vector3().fromBufferAttribute(pos, a).multiplyScalar(l1)
          .addScaledVector(new THREE.Vector3().fromBufferAttribute(pos, b), l2).addScaledVector(new THREE.Vector3().fromBufferAttribute(pos, c), l3);
        return p.applyMatrix4(cluster.matrixWorld);
      }
      return null;
    };
    // the face's normal (toward the driver)
    const nrm = new THREE.Vector3(0, 0, -1);
    const needleMat = new THREE.MeshStandardMaterial({ color: 0xff5a1e, emissive: 0xff4010, emissiveIntensity: 0.6, roughness: 0.4 });
    const hubMat = new THREE.MeshStandardMaterial({ color: 0x0b0b0c, roughness: 0.35, metalness: 0.3 });
    this.glow.push(needleMat);
    for (const kind of ['rev', 'kmh'] as const) {
      const D = DIALS[kind];
      const c = at(D.c), a = at(D.a), b = at(D.b), m = at(D.m);
      if (!c || !a || !b || !m) { console.warn('cockpit: dial not found', kind); continue; }
      const r = c.distanceTo(a);
      // the dial's own frame: z out of the face toward the driver, angles measured round it
      const zf = nrm.clone(), up = new THREE.Vector3(0, 1, 0).addScaledVector(zf, -zf.y).normalize(), xf = new THREE.Vector3().crossVectors(up, zf);
      const ang = (p: THREE.Vector3) => { const d = p.clone().sub(c); return Math.atan2(d.dot(up), d.dot(xf)); };
      const a0 = ang(a), a1 = ang(b), am = ang(m);
      // the sweep from the zero mark to the end mark that passes the middle mark
      const wrap = (x: number) => Math.atan2(Math.sin(x), Math.cos(x));
      let sw = wrap(a1 - a0);
      const mid = wrap(am - a0);
      if (Math.sign(mid) !== Math.sign(sw) || Math.abs(mid) > Math.abs(sw)) sw = sw > 0 ? sw - 2 * Math.PI : sw + 2 * Math.PI;
      const pivot = new THREE.Group();
      pivot.position.copy(c).addScaledVector(zf, 0.004);
      pivot.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(xf, up, zf));
      const len = r * 0.92;
      const shape = new THREE.Shape();
      shape.moveTo(-0.012 * r * 8, -0.0016); shape.lineTo(len, -0.0006); shape.lineTo(len, 0.0006); shape.lineTo(-0.012 * r * 8, 0.0016);
      const needle = new THREE.Mesh(new THREE.ShapeGeometry(shape), needleMat);
      const turn = new THREE.Group(); turn.add(needle);
      const hub = new THREE.Mesh(new THREE.CircleGeometry(r * 0.14, 20), hubMat); hub.position.z = 0.0015;
      pivot.add(turn, hub);
      src.add(pivot);
      this.needles.push({ obj: turn, a0, sweep: sw, max: D.max, kind, v: 0 });
    }
    // backlight: the markings (the bright texels of the face) glow, the face stays dark
    const map = mat.map;
    if (map?.image) {
      const im = map.image as CanvasImageSource & { width: number; height: number };
      const cv = document.createElement('canvas'); cv.width = im.width; cv.height = im.height;
      const cx = cv.getContext('2d');
      if (cx) {
        cx.drawImage(im, 0, 0);
        const d = cx.getImageData(0, 0, cv.width, cv.height);
        for (let i = 0; i < d.data.length; i += 4) {
          const l = Math.max(d.data[i], d.data[i + 1], d.data[i + 2]);
          const k = THREE.MathUtils.smoothstep(l, 150, 235);
          d.data[i] *= k; d.data[i + 1] *= k; d.data[i + 2] *= k;
        }
        cx.putImageData(d, 0, 0);
        const em = new THREE.CanvasTexture(cv);
        em.flipY = map.flipY; em.colorSpace = THREE.SRGBColorSpace; em.channel = map.channel;
        const m2 = mat.clone();
        m2.emissiveMap = em; m2.emissive.set(0xdfeeff); m2.emissiveIntensity = 0.3;
        cluster.material = m2;
        this.glow.push(m2);
      }
    }
  }

  /** The rear-view mirror: a small view of the road behind, mirrored, on the source's mirror glass. */
  private makeMirror(src: THREE.Group, glass: THREE.Mesh) {
    const box = new THREE.Box3().setFromObject(glass);
    const size = box.getSize(new THREE.Vector3()), c = box.getCenter(new THREE.Vector3());
    const rt = new THREE.WebGLRenderTarget(320, 96, { type: THREE.HalfFloatType, depthBuffer: true });
    rt.texture.colorSpace = THREE.LinearSRGBColorSpace;
    const geo = new THREE.PlaneGeometry(size.x * 0.94, size.y * 0.86);
    const uv = geo.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < uv.count; i++) uv.setX(i, 1 - uv.getX(i));   // a mirror: left and right swap
    const mat = new THREE.MeshBasicMaterial({ map: rt.texture, color: 0xc8ccd0 });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(c.x, c.y, box.min.z - 0.002);
    mesh.rotation.y = Math.PI;   // facing back, at the driver
    mesh.rotation.x = -0.05;
    // aimed at the driver's eye a little (it's on his side of the car; source frame)
    const ex = (DRV.eye[0] - FIT.x) / FIT.s, ez = (DRV.eye[2] - FIT.z) / FIT.s;
    mesh.rotateY(-Math.atan2(ex - c.x, c.z - ez) * 0.5);
    src.add(mesh);
    const cam = new THREE.PerspectiveCamera(16, 320 / 96, 0.25, 220);
    this.mirror = { rt, cam, mesh, n: 0 };
  }

  /** Every frame, after the car is placed: Z allowed or not, the wheel, gauges, the driver, the view. */
  update(dt: number, input: { lookBack: boolean; mouseDX: number; mouseDY: number }, cameraOwned: boolean) {
    if (this.on && !this.canBeOn()) this.setOn(false);
    if (this.helmetOn && !this.helmetFrame) this.helmetOff();
    this.helmetFrame = false;
    const want = this.on && !!this.root ? 1 : 0;
    firstPerson.k += (want - firstPerson.k) * (1 - Math.exp(-dt * 9));
    if (Math.abs(firstPerson.k - want) < 1e-3) firstPerson.k = want;
    // the head comes back once the view is out of it (the glide out of the car starts inside it)
    if (!this.on && this.headHidden) {
      if (this.camera.position.distanceToSquared(wpos(this.headHidden, _v)) > 0.5 * 0.5) this.showHead();
    }
    if (!this.on || !this.root) {
      if (cameraOwned && this.canBeOn()) {
        if (!this.loading) this.load();
        if (this.root) {
          const lock = this.car.steerAngle / (34.5 * Math.PI / 180);
          this.wheelRot += (-lock * this.drv.turn - this.wheelRot) * (1 - Math.exp(-dt * 18));
          if (this.spin) this.spin.rotation.z = this.wheelRot;
          if (this.car.baked || this.fitted) this.liveParts(dt, true);
          this.poseDriver(dt);
          if (this.car.isCustomModel && !this.car.baked && !this.fitted) {
            // Sit slightly lower & forward in the E46 coupe cabin so head clears the lower roofline cleanly.
            const off = new THREE.Vector3(0, -0.08, 0.14).applyQuaternion(this.car.root.quaternion);
            this.seat.mesh.position.add(off);
          }
        }
      }
      return;
    }
    const car = this.car, body = car.visualBody!;
    // ---- the wheel: about ±90° at standstill full lock (less at speed, as the lock shrinks); the hands go round with
    // it as far as a wrist goes, then the rim slides through them (poseDriver) ----
    const lock = car.steerAngle / (34.5 * Math.PI / 180);
    this.wheelRot += (-lock * this.drv.turn - this.wheelRot) * (1 - Math.exp(-dt * 18));
    if (this.spin) this.spin.rotation.z = this.wheelRot;
    this.liveParts(dt, firstPerson.k > 0.5 || !!car.baked || this.fitted);
    // ---- the view ----
    if (cameraOwned) {
      this.cam.look(input.mouseDX, input.mouseDY);
      let susp = 0; for (let i = 0; i < 4; i++) susp += car.suspension(i) / 4;
      if (this.car.baked || this.fitted) this.eyeIn(this.root);
      else this.eye.set(this.drv.eye[0], this.drv.eye[1] + this.car.groundY, this.drv.eye[2]);
      this.cam.lens = setting('fovFp'); this.cam.tilt = this.drv.tilt;
      this.cam.update({ chassis: car.root, body, steer: car.steerAngle, speed: car.speed, acc: car.accel, susp }, this.eye, dt, input.lookBack);
    }
    this.poseDriver(dt);
  }

  /** The player in the seat, under the camera's eye point: the back into the seat, the shoulders reaching, the feet
   *  on the pedals, the hands round the rim (turning with it, the rim sliding through them past a wrist's turn), no
   *  head. Each frame from the idle clip, so nothing stacks. */
  private poseDriver(dt: number) {
    const rig = this.seat.rig, cabin = this.root!;
    if (!rig) return;
    const { model, loco } = rig, mesh = this.seat.mesh, P = this.drv;
    if (this.drvRig === undefined) this.drvRig = buildDriver(model);
    const D = this.drvRig;
    // (a rig without the arm, finger or eye bones isn't drawn: no body beats one floating off the wheel)
    mesh.visible = !!D;
    if (!D) return;
    // the idle clip, playing: it must move (the mixer only writes a track whose value changed since its last frame,
    // so a held frame would leave this frame's turns below stacked on the last one's)
    const idle = loco.act.Idle;
    loco.setTarget({ Idle: 1 }, 0);
    if (idle) idle.time = (idle.time + dt) % idle.getClip().duration;
    loco.applyWeights(dt); loco.mixer.update(0);
    const bones = this.bones ??= new Map();
    const B = (n: string) => { let b = bones.get(n); if (b === undefined) { b = model.getObjectByName(n) ?? null; bones.set(n, b); } return b ?? undefined; };
    const spine = B('Bip01_Spine'), spine2 = B('Bip01_Spine2'), neck = B('Bip01_Neck'), head = B('Bip01_Head');
    cabin.updateWorldMatrix(true, false);
    const cq = cabin.getWorldQuaternion(new THREE.Quaternion());
    mesh.quaternion.copy(cq);
    mesh.updateMatrixWorld(true);
    const side = new THREE.Vector3(1, 0, 0).applyQuaternion(cq), fwd = new THREE.Vector3(0, 0, 1).applyQuaternion(cq), up = new THREE.Vector3(0, 1, 0).applyQuaternion(cq);
    if (spine && head && !this.fold) {
      const h0 = wpos(head); rotW(spine, side, 0.1); const h1 = wpos(head); rotW(spine, side, -0.1);
      this.fold = h1.sub(h0).dot(fwd) > 0 ? 1 : -1;
    }
    // the back into the seat, the neck forward, the head level to the road
    if (spine) rotW(spine, side, -this.fold * P.lumbar);
    if (spine2) rotW(spine2, side, -this.fold * P.chest);
    if (neck) rotW(neck, side, -this.fold * P.neck);
    if (head) rotW(head, side, this.fold * (P.lumbar + P.chest + P.neck));
    // the chest turns a little with the wheel (the shoulder of the hand going up comes forward), the head held
    if (spine2 && head) { const a = -P.yaw * this.wheelRot; rotW(spine2, up, a); rotW(head, up, -a); }
    // the shoulders forward round the chest, reaching for the rim
    for (const A of [D.L, D.R]) { rotW(A.cl, up, -A.sg * P.reach); rotW(A.cl, fwd, -A.sg * P.drop); }
    // the whole body under the eye point (the camera's, without the head's sway on its spring)
    const want = cabin.localToWorld(new THREE.Vector3(P.eye[0], P.eye[1], P.eye[2]));
    mesh.position.add(want.sub(eyeOf(D, new THREE.Vector3(), head && this.headHidden === head ? this.headScale : head?.scale.x ?? 1)));
    mesh.updateMatrixWorld(true);
    // legs to the pedals, knees up and a little out
    for (const [s, foot] of [['L', this.feet[0]], ['R', this.feet[1]]] as const) {
      const T = B(`Bip01_${s}_Thigh`), C = B(`Bip01_${s}_Calf`), F = B(`Bip01_${s}_Foot`);
      if (T && C && F) twoBone(T, C, F, cabin.localToWorld(foot.clone()), up.clone().addScaledVector(fwd, 0.6).addScaledVector(side, s === 'L' ? 0.25 : -0.25));
    }
    if (this.pivot) for (const A of [D.L, D.R]) this.holdRim(A, side, up, fwd);
    // no head in the way of the eyes (the arms and hands stay)
    // (only for the view from inside it: seen from outside he keeps his head)
    if (head && this.on) this.hideHead(head);
    mesh.updateMatrixWorld(true);
  }

  /** The head off (scaled to nothing) for a view from inside it; its own scale kept to give back. */
  private hideHead(head: THREE.Object3D) {
    if (this.headHidden !== head) { if (this.headHidden) this.showHead(); this.headScale = head.scale.x > 0.01 ? head.scale.x : 1; this.headHidden = head; }
    head.scale.setScalar(0.001);
  }
  private showHead() {
    if (!this.headHidden) return;
    this.headHidden.scale.setScalar(this.headScale);
    this.headHidden = null;
  }

  /** One hand round the rim: where on it (going round with the wheel as far as the wrist turns, then the rim slides
   *  through the hand), the arm to it, the fingers wrapped round the front of the rim and the thumb round the back
   *  onto the spoke side. */
  private holdRim(A: DArm, side: THREE.Vector3, up: THREE.Vector3, fwd: THREE.Vector3) {
    const P = this.drv, pv = this.pivot!, sg = A.sg;
    // the hand's angle on the wheel (pivot frame, from the driver: 0 = 9 o'clock, PI / 2 = 12, PI = 3)
    const rot = sg > 0 ? THREE.MathUtils.clamp(this.wheelRot, -P.down, P.up) : THREE.MathUtils.clamp(this.wheelRot, -P.up, P.down);
    const th = (sg > 0 ? P.grip : Math.PI - P.grip) + rot, c = Math.cos(th), s = Math.sin(th);
    pv.updateWorldMatrix(true, false);
    const pq = pv.getWorldQuaternion(new THREE.Quaternion());
    const R = new THREE.Vector3(c, s, 0).applyQuaternion(pq);              // out from the hub
    const T = new THREE.Vector3(-s * sg, c * sg, 0).applyQuaternion(pq);   // along the rim toward 12 o'clock
    const N = new THREE.Vector3(0, 0, 1).applyQuaternion(pq);              // along the column, away from the driver
    const C = pv.localToWorld(new THREE.Vector3(c * this.rim, s * this.rim, this.rimZ));   // the rim tube's centre
    // the hand: fingers ahead round the front of the rim, the index toward 12, the palm to the hub; tipped diagonal
    // across the rim (the forearm comes up to it from below) and rolled round it
    const F = N.clone().multiplyScalar(Math.cos(P.diag)).addScaledVector(T, Math.sin(P.diag));
    const U = T.clone().multiplyScalar(Math.cos(P.diag)).addScaledVector(N, -Math.sin(P.diag));
    if (P.roll) { const q = new THREE.Quaternion().setFromAxisAngle(T, P.roll * sg); F.applyQuaternion(q); U.applyQuaternion(q); }
    const palm = sg > 0 ? F.clone().cross(U) : U.clone().cross(F);
    const wrist = C.clone().addScaledVector(F, -P.wristF).addScaledVector(palm, -P.wristN);
    const handQ = frameQ(A.f, A.u, F, U);
    const pole = side.clone().multiplyScalar(sg * P.pole[0]).addScaledVector(up, P.pole[1]).addScaledVector(fwd, P.pole[2]);
    // the thumb round the back of the rim toward the spoke (two aim points), the fingers' curl
    const ta = C.clone().addScaledVector(N, P.thumb[0]).addScaledVector(T, P.thumb[1]).addScaledVector(R, -P.thumb[2]);
    const tb = C.clone().addScaledVector(N, P.thumb[3]).addScaledVector(T, P.thumb[4]).addScaledVector(R, -P.thumb[5]);
    let curl = (d: number, j: number) => P.curl[d]?.[j] ?? 0.6;
    // a gear change: the right hand off the rim to the knob and back (sim/gearLever.ts; handW eased), swinging back
    // toward the driver on the way
    const lv = this.lever, e = sg < 0 && lv ? lv.handW : 0;
    if (e > 0 && lv) {
      const S = SHIFT, gx = new THREE.Vector3(), gy = new THREE.Vector3(), gz = new THREE.Vector3(), top = new THREE.Vector3(), axis = new THREE.Vector3();
      lv.frame(gx, gy, gz); lv.grip(top, axis);
      const g = (v: number[], o = 0) => gx.clone().multiplyScalar(v[o]).addScaledVector(gy, v[o + 1]).addScaledVector(gz, v[o + 2]);
      const Fk = g(S.F).normalize(), Uk = Fk.clone().cross(g(S.palm)).normalize(), Pk = Uk.clone().cross(Fk);
      wrist.lerp(top.clone().addScaledVector(Fk, -S.wristF).addScaledVector(Pk, -S.wristN), e).addScaledVector(N, -S.arc * Math.sin(Math.PI * e));
      handQ.slerp(frameQ(A.f, A.u, Fk, Uk), e);
      pole.lerp(g(S.pole), e);
      ta.lerp(top.clone().add(g(S.thumb, 0)), e); tb.lerp(top.clone().add(g(S.thumb, 3)), e);
      curl = (d, j) => THREE.MathUtils.lerp(P.curl[d]?.[j] ?? 0.6, S.curl[d]?.[j] ?? 0.6, e);
    }
    this.reachArm(A, wrist, pole, handQ, up);
    // the fingers round the rim (or the knob), each joint about the knuckle line
    const K = A.u.clone().applyQuaternion(handQ);
    for (const g of A.fingers) { g.b.quaternion.copy(g.q); rotW(g.b, K, -sg * curl(g.d, g.j)); }
    // the thumb: its base toward the first point, its next joint toward the second
    if (A.thumb.length >= 3) {
      for (const t of A.thumb) t.b.quaternion.copy(t.q);
      A.thumb[0].b.updateMatrixWorld(true);
      const [t0, t1, t2] = A.thumb.map((t) => t.b);
      const p0 = wpos(t0), p1 = wpos(t1);
      aimBone(t0, p1.clone().sub(p0), ta.sub(p0));
      const q1 = wpos(t1), q2 = wpos(t2);
      aimBone(t1, q2.clone().sub(q1), tb.sub(q1));
    }
  }

  /** Two-bone arm on the bones' own axes: the shoulder-elbow-wrist triangle with the elbow toward `pole`, each bone
   *  turned whole so the elbow's hinge lies square to the bend (it folds the way an elbow folds, no twist in the upper
   *  arm), the forearm taking a share of the hand's turn about it (no twist bones: all at the wrist pinched it), the
   *  hand set. Out of reach: the arm straight toward the wrist. */
  private reachArm(A: DArm, wrist: THREE.Vector3, pole: THREE.Vector3, handQ: THREE.Quaternion, up: THREE.Vector3) {
    let S = wpos(A.up, new THREE.Vector3());
    const E0 = wpos(A.fo, new THREE.Vector3()), H0 = wpos(A.hd, new THREE.Vector3());
    const a = S.distanceTo(E0), b = E0.distanceTo(H0);
    // a long reach (high on the rim at full lock): the shoulder comes forward round the chest toward it, the clavicle
    // turned just enough to keep a bend in the arm
    const L = (a + b) * this.drv.comfy;
    if (wrist.distanceTo(S) > L) {
      const Cl = wpos(A.cl, new THREE.Vector3()), v0 = S.clone().sub(Cl), w = wrist.clone().sub(Cl);
      const c = v0.length(), wl = w.length();
      const cosT = THREE.MathUtils.clamp((wl * wl + c * c - L * L) / (2 * wl * c), -1, 1);
      const turn = Math.min(this.drv.clav, v0.angleTo(w) - Math.acos(cosT));
      if (turn > 1e-4) { rotW(A.cl, v0.clone().cross(w).normalize(), turn); S = wpos(A.up, S); }
    }
    const dir = wrist.clone().sub(S);
    const d = THREE.MathUtils.clamp(dir.length(), Math.abs(a - b) + 0.01, (a + b) * 0.999);
    dir.normalize();
    const cosA = THREE.MathUtils.clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1), sinA = Math.sqrt(1 - cosA * cosA);
    const perp = pole.clone().addScaledVector(dir, -pole.dot(dir));
    if (perp.lengthSq() < 1e-8) perp.copy(up).negate().addScaledVector(dir, dir.dot(up));
    perp.normalize();
    const E = S.clone().addScaledVector(dir, a * cosA).addScaledVector(perp, a * sinA);
    const W = S.clone().addScaledVector(dir, d);
    const d1 = E.clone().sub(S).normalize(), d2 = W.sub(E).normalize();
    const hinge = perp.clone().cross(dir).normalize();
    setWorldQ(A.up, frameQ(A.axU, A.hgU, d1, hinge));
    const qF = frameQ(A.axF, A.hgF, d2, hinge);
    // the hand's turn about the forearm (against the bind pose's), a share of it into the forearm
    const Dq = qF.clone().invert().multiply(handQ).multiply(A.lb.clone().invert());
    const tw = 2 * Math.atan2(Dq.x * A.axF.x + Dq.y * A.axF.y + Dq.z * A.axF.z, Dq.w);
    qF.premultiply(new THREE.Quaternion().setFromAxisAngle(d2, Math.atan2(Math.sin(tw), Math.cos(tw)) * this.drv.twist));
    setWorldQ(A.fo, qF);
    setWorldQ(A.hd, handQ);
  }

  /** On the motorbike: the helmet view, after the bike camera has run (HELM): at the rider's eyes (his head hidden),
   *  as the first version the user liked, only resting a little further below the horizon; leaning with the bike by
   *  40% (the rider holds his head straighter than the bike) and taking half its pitch (wheelies, stoppies); its own
   *  lens (the first-person setting), the bike camera's given back after. */
  helmet(dt: number, bike: { root: THREE.Object3D; pivot?: THREE.Object3D; speed(): number; leanA: number; pitch: number; kind?: string }, input: { mouseDX: number; mouseDY: number }) {
    const rig = this.seat.rig; if (!rig) return;
    const head = rig.model.getObjectByName('Bip01_Head'); if (!head) return;
    const cam = this.camera, H = this.helm;
    if (!this.helmetOn) {
      this.helmetOn = true; this.cam.reset();
      this.prevNear = cam.near; cam.near = 0.03;
      this.chaseFov = cam.fov; this.hfov = setting('fovFp') + H.lens;
      this._hLocal = null;
    }
    this.cam.look(input.mouseDX, input.mouseDY);
    const { yaw, pitch } = this.cam.view(dt);
    bike.root.updateWorldMatrix(true, false);
    const bq = bike.root.getWorldQuaternion(new THREE.Quaternion());
    const fwd = new THREE.Vector3(0, 0, 1).applyQuaternion(bq).setY(0).normalize(), up = new THREE.Vector3(0, 1, 0).applyQuaternion(bq);
    this.hideHead(head);
    // the eyes: ahead of and above the head bone (bolted to it: no camera inside the body, nothing of him in view).
    // Looking round, they swing about the neck with the look (as a head turns) and, past ~50 deg, lean out over that
    // shoulder and up while the view levels out of its bars-framing tilt (lk): looking back they stayed 10 cm ahead of
    // the face, turned 120 deg and still 31 deg down, into his own chest and shoulder from inside (the user, 5 Dec:
    // "when looking back still clips on character").
    const lk = THREE.MathUtils.smoothstep(Math.abs(yaw), 0.9, 1.9), left = up.clone().cross(fwd).normalize();
    const wantEye = wpos(head, new THREE.Vector3()).addScaledVector(up, 0.075 + 0.04 * lk)
      .addScaledVector(fwd, 0.1 * Math.cos(yaw)).addScaledVector(left, 0.1 * Math.sin(yaw) + Math.sign(yaw) * 0.1 * lk);
    // Smooth eye position in bike-local space: zero lag behind bike travel, eliminates any bone/IK snap during wheelies
    const loc = bike.root.worldToLocal(wantEye);
    if (!this._hLocal) this._hLocal = loc.clone();
    else this._hLocal.lerp(loc, 1 - Math.exp(-14 * dt));
    cam.position.copy(this._hLocal);
    bike.root.localToWorld(cam.position);
    const visPitch = bike.pivot ? -bike.pivot.rotation.x : (bike.pitch || 0);
    const frame = new THREE.Quaternion().setFromAxisAngle(_Y, Math.atan2(fwd.x, fwd.z))
      .multiply(new THREE.Quaternion().setFromAxisAngle(_Z, (bike.leanA || 0) * H.lean))
      .multiply(new THREE.Quaternion().setFromAxisAngle(_X, -visPitch * H.follow));
    this.helmetFrame = true;
    const dirt = bike.kind === 'dirt';
    firstPerson.helmet = true; firstPerson.sit = dirt ? H.sitDirt : H.sitSport; firstPerson.back = dirt ? H.backDirt : H.backSport;
    cam.quaternion.copy(frame).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(pitch - H.pitch + (H.pitch - 0.24) * lk, yaw + Math.PI, 0, 'YXZ')));
    // the lens: the first-person setting plus a little (72 deg at its default, as before), wider with speed
    const kmh = Math.abs(bike.speed()) * 3.6;
    this.hfov += (setting('fovFp') + H.lens + Math.min(H.spd, kmh / 15) - this.hfov) * Math.min(1, dt * 3);
    cam.fov = this.hfov; cam.updateProjectionMatrix();
  }
  private helmetOn = false;
  private _hLocal: THREE.Vector3 | null = null;
  private helmetFrame = false;
  /** The helmet view is the camera this frame (main.ts: no outside-camera zoom on it). */
  get helmetLive() { return this.helmetOn; }
  /** The player's head is hidden for a first-person view right now (main.ts: the body's near cut). */
  get headOff() { return this.headHidden !== null; }
  /** Z on the motorbike: the helmet view (main.ts calls helmet() after the bike camera while it's set). */
  bike = false;
  /** Off the bike or Z again: the helmet view ends (the head comes back once the camera is out of it); the bike
   *  camera gets its own lens back. */
  private helmetOff() {
    if (!this.helmetOn) return;
    this.helmetOn = false; firstPerson.helmet = false;
    this.camera.near = this.prevNear;
    if (this.chaseFov > 0) this.camera.fov = this.chaseFov;
    this.camera.updateProjectionMatrix();
  }

  /** The mirror's view, before the frame's main render (main.ts, beside the river mirror): every third frame (a whole
   *  scene pass, ~4 ms; every other frame cost 2 ms a frame, and 20 Hz reads the same in a mirror this small). */
  prerender(renderer: THREE.WebGLRenderer) {
    const m = this.mirror;
    if (!m || !this.on || !this.root?.visible || firstPerson.k < 0.5) return;
    if (m.n++ % 3 !== 0) return;
    m.mesh.updateWorldMatrix(true, false);
    const c = m.mesh.getWorldPosition(_v);
    const q = this.car.visualBody!.getWorldQuaternion(_q);
    const back = _w.set(0, -0.035, -1).applyQuaternion(q);
    m.cam.position.copy(c);
    m.cam.lookAt(c.x + back.x, c.y + back.y, c.z + back.z);
    m.cam.updateMatrixWorld();
    const hidden: THREE.Object3D[] = [];
    for (const o of this.mirrorHide) if (o.visible) { o.visible = false; hidden.push(o); }
    m.mesh.visible = false;
    const prev = renderer.getRenderTarget(), au = renderer.shadowMap.autoUpdate, nu = renderer.shadowMap.needsUpdate;
    renderer.shadowMap.autoUpdate = false; renderer.shadowMap.needsUpdate = false;
    try {
      renderer.setRenderTarget(m.rt);
      renderer.render(this.scene, m.cam);
    } finally {
      renderer.setRenderTarget(prev);
      renderer.shadowMap.autoUpdate = au; renderer.shadowMap.needsUpdate = nu;
      m.mesh.visible = true;
      for (const o of hidden) o.visible = true;
    }
  }
}

/** Source frame -> shell frame. */
function fit(p: THREE.Vector3): THREE.Vector3 {
  return new THREE.Vector3(p.x * FIT.s + FIT.x, p.y * FIT.s + FIT.y, p.z * FIT.s + FIT.z);
}

/** The interior's still parts merged by material into a few meshes (~36 -> ~20 draw calls); the moving ones (the
 *  wheel, the needles, the mirror) and the backlit cluster stay as they are. `src` is still at identity here. */
function mergeStatic(src: THREE.Object3D, keep: (THREE.Object3D | null | undefined)[]) {
  const skip = new Set<THREE.Object3D>();
  for (const k of keep) k?.traverse((o) => skip.add(o));
  src.updateMatrixWorld(true);
  const groups = new Map<string, THREE.Mesh[]>();
  src.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh || skip.has(m) || Array.isArray(m.material)) return;
    const key = (m.material as THREE.Material).uuid + '|' + Object.keys(m.geometry.attributes).sort().join(',') + '|' + (m.geometry.index ? 1 : 0);
    let l = groups.get(key); if (!l) groups.set(key, (l = [])); l.push(m);
  });
  for (const list of groups.values()) {
    if (list.length < 2) continue;
    const dequant = (srcGeo: THREE.BufferGeometry) => {
      const g = srcGeo.clone();
      for (const k of Object.keys(g.attributes)) {
        const a = g.attributes[k] as THREE.BufferAttribute | THREE.InterleavedBufferAttribute;
        if ((a as THREE.InterleavedBufferAttribute).isInterleavedBufferAttribute || a.normalized || !(a.array instanceof Float32Array)) {
          const out = new Float32Array(a.count * a.itemSize);
          for (let i = 0; i < a.count; i++) for (let j = 0; j < a.itemSize; j++) out[i * a.itemSize + j] = a.getComponent(i, j);
          g.setAttribute(k, new THREE.BufferAttribute(out, a.itemSize));
        }
      }
      return g;
    };
    const merged = mergeGeometries(list.map((m) => dequant(m.geometry).applyMatrix4(m.matrixWorld)), false);
    if (!merged) continue;
    merged.computeBoundingSphere();
    const out = new THREE.Mesh(merged, list[0].material);
    out.receiveShadow = true; out.castShadow = false;
    for (const m of list) m.removeFromParent();
    src.add(out);
  }
}

/** Drop a mesh's triangles whose centre (source frame) is where `out` says. */
function clipWhere(m: THREE.Mesh, out: (p: THREE.Vector3) => boolean) {
  const g = m.geometry, pos = g.attributes.position as THREE.BufferAttribute, idx = g.index;
  if (!idx) return;
  m.updateWorldMatrix(true, false);
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), keep: number[] = [];
  for (let t = 0; t < idx.count; t += 3) {
    a.fromBufferAttribute(pos, idx.getX(t)).applyMatrix4(m.matrixWorld); b.fromBufferAttribute(pos, idx.getX(t + 1)).applyMatrix4(m.matrixWorld); c.fromBufferAttribute(pos, idx.getX(t + 2)).applyMatrix4(m.matrixWorld);
    if (!out(a.add(b).add(c).divideScalar(3))) keep.push(idx.getX(t), idx.getX(t + 1), idx.getX(t + 2));
  }
  if (keep.length === idx.count) return;
  const ng = g.clone(); ng.setIndex(keep); m.geometry = ng;
}

/** Take the badge off the steering wheel's hub: the small loose pieces of its bright trim near the hub's middle
 *  (connected pieces by welded position; the spoke trims are bigger and further out, and stay). */
function dropBadge(m: THREE.Mesh) {
  const g = m.geometry, pos = g.attributes.position as THREE.BufferAttribute, idx = g.index;
  if (!idx) return;
  m.updateWorldMatrix(true, false);
  const key = (i: number) => `${Math.round(pos.getX(i) * 2000)},${Math.round(pos.getY(i) * 2000)},${Math.round(pos.getZ(i) * 2000)}`;
  const id = new Map<string, number>(), par: number[] = [];
  const find = (a: number): number => { while (par[a] !== a) { par[a] = par[par[a]]; a = par[a]; } return a; };
  const vid = new Int32Array(pos.count);
  for (let i = 0; i < pos.count; i++) { const k = key(i); let v = id.get(k); if (v === undefined) { v = par.length; par.push(v); id.set(k, v); } vid[i] = v; }
  for (let t = 0; t < idx.count; t += 3) { const a = find(vid[idx.getX(t)]); for (let j = 1; j < 3; j++) { const b = find(vid[idx.getX(t + j)]); if (a !== b) par[b] = a; } }
  // each piece's box (source frame)
  const boxes = new Map<number, THREE.Box3>(), p = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) { const r = find(vid[i]); let b = boxes.get(r); if (!b) boxes.set(r, (b = new THREE.Box3())); b.expandByPoint(p.fromBufferAttribute(pos, i).applyMatrix4(m.matrixWorld)); }
  const axis = new THREE.Vector3(0, -Math.sin(SRC.tilt), Math.cos(SRC.tilt));
  const badge = new Set<number>(), c = new THREE.Vector3(), s = new THREE.Vector3();
  for (const [r, b] of boxes) {
    b.getCenter(c).sub(SRC.wheel); c.addScaledVector(axis, -c.dot(axis));   // in the wheel's plane
    if (c.length() < 0.065 && b.getSize(s).length() < 0.11) badge.add(r);
  }
  if (!badge.size) return;
  const keep: number[] = [];
  for (let t = 0; t < idx.count; t += 3) if (!badge.has(find(vid[idx.getX(t)]))) keep.push(idx.getX(t), idx.getX(t + 1), idx.getX(t + 2));
  const ng = g.clone(); ng.setIndex(keep); m.geometry = ng;
}
