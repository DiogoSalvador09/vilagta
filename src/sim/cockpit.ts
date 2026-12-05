// The first-person cockpit (Z in a car). A real interior, cut from a downloaded car (tools/bake-cockpit.mjs: "2014
// Toyota Corolla E180 EU (with interior)" by armoredwave, CC-BY 4.0) and fitted into the hatchback's cabin, inside an
// inner shell made from the body's own field (carModel.buildCabinShell: roof lining, pillars, door tops; the glass cut
// out). The wheel turns with the steering and the driver's hands hold it; the speedo and rev needles are live and the
// cluster is backlit at night; the rear-view mirror shows the road behind (a small render target, every third frame).
// Loaded on the first Z; nothing of it is drawn or updated while you're not in it.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { firstPerson } from './firstPerson';
import { CockpitCam } from './camera';
import { buildCabinShell } from './carModel';
import { Car } from './vehicle';
import { nightUniforms } from '../world/lighting';
import { twoBone, rotW, wpos } from './seqKit';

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
  /** The driver's eye and hips, the feet on the pedals. */
  eye: new THREE.Vector3(0.36, 1.12, -0.08), hips: new THREE.Vector3(0.36, 0.56, 0.06),
  footL: new THREE.Vector3(0.45, 0.31, 0.86), footR: new THREE.Vector3(0.27, 0.31, 0.88),
};
/** The gauges on the cluster texture (M_dashboard.001, 1024 x 512): centre, zero mark, end mark, a mark between. */
const DIALS = {
  rev: { c: [152, 352], a: [62, 295], b: [245, 295], m: [152, 463], max: 8000 },
  kmh: { c: [458, 352], a: [372, 285], b: [540, 282], m: [458, 466], max: 240 },
};
/** Parts of the source interior not used: its roof lining, roof trims and lamps (the shell's own are used). */
const DROP = /^(fabric_high|car_plastic_grainy_gray|klosz)$/;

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
  private fold = 0;
  private wheelRot = 0;
  /** Objects left out of the mirror's view (trees, grass, people... as the river mirror does). */
  mirrorHide: THREE.Object3D[] = [];
  constructor(private car: Car, private camera: THREE.PerspectiveCamera, private seat: CockpitSeat, private scene: THREE.Scene) {
    this.cam = new CockpitCam(camera);
    this.eye.copy(fit(SRC.eye)).setY(fit(SRC.eye).y + Car.GROUND_Y);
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
    if (this.root) this.root.visible = fp;
    const lining = this.car.lining; if (lining) lining.visible = !fp;
    if (this.car.cabin) this.car.cabin.visible = !fp;
    // the body: seated and hidden while driving in third person; drawn (head off) in first person
    if (!this.seat.active && !this.seat.inCarSeq && !this.seat.downed) this.seat.mesh.visible = fp;
  }

  /** Load and build the cabin ahead of the first Z (main.ts, a few seconds into play) and compile its shaders with
   *  `warm`: loaded on the key press, the 4 MB interior and its programs stalled that first switch. */
  preload(warm?: (root: THREE.Object3D) => Promise<unknown>) {
    this.load();
    void this.loading?.then(() => (this.root && warm ? warm(this.root) : undefined)).catch(() => {});
  }

  private load() {
    if (this.loading) return;
    this.loading = new GLTFLoader().loadAsync('/assets/cockpit/interior.glb').then((g) => {
      this.build(g.scene);
      if (this.on) this.show(true);
    }).catch((e) => console.warn('cockpit failed', e));
  }

  private build(src: THREE.Group) {
    const body = this.car.visualBody; if (!body) return;
    const root = new THREE.Group(); root.name = 'cockpit';
    root.position.y = Car.GROUND_Y;   // shell frame: ground at y = 0
    // ---- the inner shell from the body's field ----
    const shellMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, metalness: 0, side: THREE.BackSide, envMapIntensity: 0.5 });
    const shell = new THREE.Mesh(buildCabinShell(), shellMat);
    shell.receiveShadow = true; shell.name = 'cockpit-shell';
    root.add(shell);
    // ---- the interior, fitted ----
    src.updateMatrixWorld(true);
    const drop: THREE.Object3D[] = [];
    let cluster: THREE.Mesh | null = null, mirrorMesh: THREE.Mesh | null = null;
    src.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      const mat = m.material as THREE.MeshStandardMaterial;
      if (DROP.test(mat.name)) { drop.push(m); return; }
      m.castShadow = false; m.receiveShadow = true;
      mat.envMapIntensity = 0.55;   // under a roof: the sky lights it through the glass only
      if (mat.name === 'M_dashboard.001') cluster = m;
      if (mat.name === 'miror') mirrorMesh = m;
    });
    for (const m of drop) m.removeFromParent();
    // the source's own pillar trims stand above its waist line at its own angles (shards in our windows): the doors and
    // pillars up there are the shell's (the mirror's mount in the middle stays)
    src.getObjectByName('corolla_e180_interior1')?.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh && !/miror|belts/.test((m.material as THREE.Material).name)) clipWhere(m, (p) => p.y > 1.03 && Math.abs(p.x) > 0.25); });
    // and the trims at the dash's ends that climb its A-pillars
    for (const n of ['corolla_e180_interior_front', 'corolla_e180_dashboard', 'corolla_e180_dashboard.001', 'corolla_e180_dashboard001']) {
      src.getObjectByName(n)?.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) clipWhere(m, (p) => Math.abs(p.x) > 0.6 && p.y > 1.0); });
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
      this.spin = spin;
    }
    if (cluster) this.makeGauges(src, cluster);
    if (mirrorMesh) this.makeMirror(src, mirrorMesh);
    mergeStatic(src, [this.spin, cluster, this.mirror?.mesh ?? null, ...this.needles.map((n) => n.obj.parent)]);
    src.scale.setScalar(FIT.s); src.position.set(FIT.x, FIT.y, FIT.z);
    root.add(src);
    root.visible = false;
    body.add(root);
    this.root = root;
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
    // aimed at the driver's eye a little (it's on his side of the car)
    mesh.rotateY(-Math.atan2(SRC.eye.x - c.x, c.z - SRC.eye.z) * 0.5);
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
      if (this.camera.position.distanceToSquared(wpos(this.headHidden, _v)) > 0.5 * 0.5) { this.headHidden.scale.setScalar(1); this.headHidden = null; }
    }
    if (!this.on || !this.root) return;
    const car = this.car, body = car.visualBody!;
    // ---- the wheel: about ±43° at standstill full lock (less at speed, as the lock shrinks), hands on it (more and
    // the arm coming over the top fills the view, the low hand can't follow) ----
    const lock = car.steerAngle / (34.5 * Math.PI / 180);
    this.wheelRot += (-lock * 0.75 - this.wheelRot) * (1 - Math.exp(-dt * 18));
    if (this.spin) this.spin.rotation.z = this.wheelRot;
    // ---- gauges ----
    const kmh = Math.abs(car.speed) * 3.6;
    for (const n of this.needles) {
      const v = n.kind === 'kmh' ? kmh : car.rpm;
      n.v += (v - n.v) * (1 - Math.exp(-dt * (n.kind === 'kmh' ? 8 : 12)));
      n.obj.rotation.z = n.a0 + n.sweep * THREE.MathUtils.clamp(n.v / n.max, 0, 1.04);
    }
    const night = nightUniforms.uNight.value;
    for (const m of this.glow) m.emissiveIntensity = m === this.glow[0] ? 0.35 + 1.4 * night : 0.12 + 1.5 * night;
    // ---- the view ----
    if (cameraOwned) {
      this.cam.look(input.mouseDX, input.mouseDY);
      let susp = 0; for (let i = 0; i < 4; i++) susp += car.suspension(i) / 4;
      this.cam.update({ chassis: car.root, body, steer: car.steerAngle, speed: car.speed, acc: car.accel, susp }, this.eye, dt, input.lookBack);
    }
    this.poseDriver(dt);
  }

  /** The player in the seat: hips on the cushion, leaning back, feet on the pedals, hands on the wheel, no head. */
  private poseDriver(dt: number) {
    const rig = this.seat.rig, cabin = this.root!;
    if (!rig) return;
    const { model, loco } = rig, mesh = this.seat.mesh;
    mesh.visible = true;
    const idle = loco.act.Idle;
    loco.setTarget({ Idle: 1 }, 0);
    if (idle) idle.time = (idle.time + dt) % idle.getClip().duration;
    loco.applyWeights(dt); loco.mixer.update(0);
    const B = (n: string) => model.getObjectByName(n);
    const pel = B('Bip01_Pelvis'), spine = B('Bip01_Spine'), spine2 = B('Bip01_Spine2'), head = B('Bip01_Head');
    cabin.updateWorldMatrix(true, false);
    const cq = cabin.getWorldQuaternion(new THREE.Quaternion());
    mesh.quaternion.copy(cq);
    const hips = cabin.localToWorld(fit(SRC.hips));
    mesh.position.copy(hips);
    mesh.updateMatrixWorld(true);
    if (pel) { mesh.position.add(hips.clone().sub(wpos(pel))); mesh.updateMatrixWorld(true); }
    const side = new THREE.Vector3(1, 0, 0).applyQuaternion(cq), fwd = new THREE.Vector3(0, 0, 1).applyQuaternion(cq), up = new THREE.Vector3(0, 1, 0).applyQuaternion(cq);
    if (spine && head && !this.fold) {
      const h0 = wpos(head); rotW(spine, side, 0.1); const h1 = wpos(head); rotW(spine, side, -0.1);
      this.fold = h1.sub(h0).dot(fwd) > 0 ? 1 : -1;
    }
    // into the backrest (~20°), the head up to the road
    if (spine) rotW(spine, side, -this.fold * 0.3);
    if (spine2) rotW(spine2, side, -this.fold * 0.08);
    if (head) rotW(head, side, this.fold * 0.3);
    // legs to the pedals, knees up and a little out
    for (const [s, foot] of [['L', SRC.footL], ['R', SRC.footR]] as const) {
      const T = B(`Bip01_${s}_Thigh`), C = B(`Bip01_${s}_Calf`), F = B(`Bip01_${s}_Foot`);
      if (T && C && F) twoBone(T, C, F, cabin.localToWorld(fit(foot)), up.clone().addScaledVector(fwd, 0.6).addScaledVector(side, s === 'L' ? 0.25 : -0.25));
    }
    // hands on the rim at a quarter to three, turning with it
    if (this.spin) {
      for (const [s, sg] of [['L', 1], ['R', -1]] as const) {
        const U = B(`Bip01_${s}_UpperArm`), Fo = B(`Bip01_${s}_Forearm`), Hd = B(`Bip01_${s}_Hand`);
        if (!U || !Fo || !Hd) continue;
        const a = 0.2;
        // the wrist sits a hand's width short of the grip (the palm and fingers go round the rim)
        const wq = this.spin.getWorldQuaternion(new THREE.Quaternion());
        const wx = new THREE.Vector3(1, 0, 0).applyQuaternion(wq), wy = new THREE.Vector3(0, 1, 0).applyQuaternion(wq), wz = new THREE.Vector3(0, 0, 1).applyQuaternion(wq);
        const rimP = this.spin.localToWorld(_w.set(sg * SRC.rim * Math.cos(a), SRC.rim * Math.sin(a), 0)).clone();
        // the hand: fingers up round the front of the rim, the palm toward the hub
        const fing = wy.clone().multiplyScalar(Math.cos(a)).addScaledVector(wx, -sg * Math.sin(a)).addScaledVector(wz, 0.55).normalize();
        const palm = wx.clone().multiplyScalar(-sg).addScaledVector(wz, 0.35);
        palm.addScaledVector(fing, -palm.dot(fing)).normalize();
        const wrist = rimP.clone().addScaledVector(fing, -0.075).addScaledVector(palm, -0.035);
        twoBone(U, Fo, Hd, wrist, up.clone().negate().addScaledVector(side, sg * 0.7).addScaledVector(fwd, -0.3));
        this.grip(model, s, Hd, fing, palm);
      }
    }
    // no head in the way of the eyes (the arms and hands stay)
    if (head && this.headHidden !== head) { head.scale.setScalar(0.001); this.headHidden = head; }
    else if (head) head.scale.setScalar(0.001);
    mesh.updateMatrixWorld(true);
  }

  /** Hand bones' own axes for "toward the fingers" and "out of the palm" (from the bind pose: arms out, palms down). */
  private handAxes = new Map<THREE.Object3D, { f: THREE.Vector3; p: THREE.Vector3; fingers: THREE.Object3D[][] }>();
  /** The hand turned to hold the rim (fingers `fing`, palm `palm`, world) and the fingers curled round it. */
  private grip(model: THREE.Object3D, s: 'L' | 'R', hand: THREE.Object3D, fing: THREE.Vector3, palm: THREE.Vector3) {
    let ax = this.handAxes.get(hand);
    if (!ax) {
      let sk: THREE.SkinnedMesh | null = null;
      model.traverse((o) => { if (!sk && (o as THREE.SkinnedMesh).isSkinnedMesh) sk = o as THREE.SkinnedMesh; });
      const skm = sk as THREE.SkinnedMesh | null;
      const i = skm ? skm.skeleton.bones.indexOf(hand as THREE.Bone) : -1;
      if (!skm || i < 0) return;
      // the bind pose (bind space): where the hand, the middle finger's root and the index / little finger roots are
      const bind = (b: THREE.Object3D | undefined) => {
        const j = b ? skm.skeleton.bones.indexOf(b as THREE.Bone) : -1;
        if (j < 0) return null;
        const p = new THREE.Vector3(), q = new THREE.Quaternion();
        new THREE.Matrix4().copy(skm.skeleton.boneInverses[j]).invert().decompose(p, q, new THREE.Vector3());
        return { p, q };
      };
      const h = bind(hand), mid = bind(model.getObjectByName(`Bip01_${s}_Finger2`)), ix = bind(model.getObjectByName(`Bip01_${s}_Finger1`)), pk = bind(model.getObjectByName(`Bip01_${s}_Finger4`));
      if (!h || !mid || !ix || !pk) return;
      // bind space -> the character's own frame (+x its left, +y up, +z ahead)
      const rel = this.seat.mesh.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(skm.getWorldQuaternion(new THREE.Quaternion()));
      const fB = mid.p.clone().sub(h.p).applyQuaternion(rel).normalize();
      const across = pk.p.clone().sub(ix.p).applyQuaternion(rel);
      const pB = new THREE.Vector3().crossVectors(across, fB);
      pB.addScaledVector(fB, -pB.dot(fB)).normalize();
      if (pB.y > 0) pB.negate();   // palms face down in the bind pose
      const inv = rel.multiply(h.q).invert();
      const fingers: THREE.Object3D[][] = [];
      for (let k = 0; k <= 4; k++) {
        const chain: THREE.Object3D[] = [];
        let b = model.getObjectByName(`Bip01_${s}_Finger${k}`);
        while (b) { chain.push(b); b = b.children.find((c) => /Finger/.test(c.name)); }
        fingers.push(chain);
      }
      ax = { f: fB.applyQuaternion(inv), p: pB.applyQuaternion(inv), fingers };
      this.handAxes.set(hand, ax);
    }
    // the rotation taking the bone's (f, p) onto the wanted (fing, palm)
    const basis = (a: THREE.Vector3, b: THREE.Vector3) => new THREE.Matrix4().makeBasis(a, b, new THREE.Vector3().crossVectors(a, b));
    const qLocal = new THREE.Quaternion().setFromRotationMatrix(basis(ax.f, ax.p));
    const qWant = new THREE.Quaternion().setFromRotationMatrix(basis(fing, palm));
    const q = qWant.multiply(qLocal.invert());
    const pq = hand.parent!.getWorldQuaternion(new THREE.Quaternion());
    hand.quaternion.copy(pq.invert().multiply(q)); hand.updateMatrixWorld(true);
    // fingers curled round the rim (each joint about the knuckle line), the thumb less, over the top
    const curl = new THREE.Vector3().crossVectors(fing, palm).normalize();
    ax.fingers.forEach((chain, k) => chain.forEach((b, j) => rotW(b, curl, k === 0 ? (j === 0 ? 0.25 : 0.35) : [0.95, 1.05, 0.7][j] ?? 0.6)));
  }

  /** On the motorbike: the view from inside the helmet (after the bike camera has run). */
  helmet(dt: number, bike: { root: THREE.Object3D; speed(): number; leanA: number; pitch: number }, input: { mouseDX: number; mouseDY: number }) {
    const rig = this.seat.rig; if (!rig) return;
    const head = rig.model.getObjectByName('Bip01_Head'); if (!head) return;
    const cam = this.camera;
    if (!this.helmetOn) { this.helmetOn = true; this.cam.reset(); this.prevNear = cam.near; cam.near = 0.1; cam.updateProjectionMatrix(); }
    this.cam.look(input.mouseDX, input.mouseDY);
    bike.root.updateWorldMatrix(true, false);
    const bq = bike.root.getWorldQuaternion(new THREE.Quaternion());
    const fwd = new THREE.Vector3(0, 0, 1).applyQuaternion(bq).setY(0).normalize(), up = new THREE.Vector3(0, 1, 0).applyQuaternion(bq);
    head.scale.setScalar(1);
    const hp = wpos(head, new THREE.Vector3());
    head.scale.setScalar(0.001); this.headHidden = head;
    // the eyes ahead of and above the head bone; the view leans with the bike by 40% (the rider holds his head
    // straighter than the bike) and takes half its pitch (wheelies, stoppies), as the bike's own groups nest them
    cam.position.copy(hp).addScaledVector(up, 0.075).addScaledVector(fwd, 0.1);
    const frame = new THREE.Quaternion().setFromAxisAngle(_Y, Math.atan2(fwd.x, fwd.z))
      .multiply(new THREE.Quaternion().setFromAxisAngle(_Z, (bike.leanA || 0) * 0.4))
      .multiply(new THREE.Quaternion().setFromAxisAngle(_X, -(bike.pitch || 0) * 0.5));
    this.helmetFrame = true;
    const { yaw, pitch } = this.cam.view(dt);
    cam.quaternion.copy(frame).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(pitch - 0.1, yaw + Math.PI, 0, 'YXZ')));
    const kmh = Math.abs(bike.speed()) * 3.6;
    const fov = 72 + Math.min(10, kmh / 15);
    cam.fov += (fov - cam.fov) * Math.min(1, dt * 3); cam.updateProjectionMatrix();
  }
  private helmetOn = false;
  private helmetFrame = false;
  /** Z on the motorbike: the helmet view (main.ts calls helmet() after the bike camera while it's set). */
  bike = false;
  /** Off the bike or Z again: the helmet view ends (the head comes back once the camera is out of it). */
  private helmetOff() {
    if (!this.helmetOn) return;
    this.helmetOn = false;
    this.camera.near = this.prevNear; this.camera.updateProjectionMatrix();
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
    const merged = mergeGeometries(list.map((m) => m.geometry.clone().applyMatrix4(m.matrixWorld)), false);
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
