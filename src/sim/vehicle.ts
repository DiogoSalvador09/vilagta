// A drivable car: Rapier ray-cast vehicle + the procedural hatchback visual (carModel.ts). The Kenney model
// passed in is only a fallback if the procedural build fails.
import * as THREE from 'three';
import { buildCarVisual, type CarVisual } from './carModel';
import type RAPIER from '@dimforge/rapier3d-compat';
import type { Physics } from './physics';

export interface DriveInput { throttle: number; brake: number; steer: number; handbrake: boolean }

export interface CarSpec {
  mass: number;
  power: number; // watts
  maxForce: number; // N at the wheels, low speed
  drag: number;
  grip: number;
  wheelbase: number; // half, metres (front/back wheel z)
  track: number; // half, metres (left/right wheel x)
}

export const DEFAULT_SPEC: CarSpec = { mass: 1250, power: 72000, maxForce: 6200, drag: 0.42, grip: 2.4, wheelbase: 1.3, track: 0.8 };

const BODY_SCALE = new THREE.Vector3(1.3, 1.35, 1.65);
const WHEEL_RADIUS = 0.34;
const CONNECT_Y = 0.55;
const REST = 0.32;
/** Ground height in the body frame at rest (connection 0.55 - sagged suspension ~0.252 - radius 0.34). */
const GROUND_Y = CONNECT_Y - 0.252 - WHEEL_RADIUS;

export class Car {
  readonly root = new THREE.Group();
  readonly body: RAPIER.RigidBody;
  readonly ctrl: RAPIER.DynamicRayCastVehicleController;
  private wheels: THREE.Object3D[] = [];
  private spins: THREE.Object3D[] | null = null;
  private visual: CarVisual | null = null;
  private prevVel = new THREE.Vector3();
  /** Fired on a hard impact (world position, speed change in m/s). */
  onCrash?: (at: THREE.Vector3, strength: number) => void;
  private roll = 0;
  private pitch = 0;
  private lastSync = 0;
  private steer = 0;
  private prevPos = new THREE.Vector3();
  private prevRot = new THREE.Quaternion();
  private curPos = new THREE.Vector3();
  private curRot = new THREE.Quaternion();
  speed = 0; // m/s, signed along the car
  brakeLights = 0;
  readonly lights: { tail: THREE.MeshStandardMaterial[]; head: THREE.MeshStandardMaterial[] } = { tail: [], head: [] };

  constructor(phys: Physics, model: THREE.Object3D, pos: THREE.Vector3, heading: number, readonly spec: CarSpec = DEFAULT_SPEC, paint?: THREE.Color) {
    const R = phys.R;
    this.body = phys.world.createRigidBody(
      R.RigidBodyDesc.dynamic()
        .setTranslation(pos.x, pos.y, pos.z)
        .setRotation(quatY(heading))
        .setCanSleep(false)
        .setCcdEnabled(true)
        .setLinearDamping(0.02)
        .setAngularDamping(0.6),
    );
    const col = R.ColliderDesc.cuboid(0.92, 0.42, 2.05)
      .setTranslation(0, 0.95, 0)
      .setMassProperties(spec.mass, { x: 0, y: 0.45, z: 0.05 }, { x: 1800, y: 2050, z: 480 }, { x: 0, y: 0, z: 0, w: 1 })
      .setFriction(0.3)
      .setRestitution(0.1);
    phys.world.createCollider(col, this.body);

    this.ctrl = phys.world.createVehicleController(this.body);
    this.ctrl.setIndexForwardAxis = 2;
    const positions = [
      [spec.track, spec.wheelbase], [-spec.track, spec.wheelbase], [spec.track, -spec.wheelbase], [-spec.track, -spec.wheelbase],
    ];
    positions.forEach(([x, z], i) => {
      this.ctrl.addWheel({ x, y: CONNECT_Y, z }, { x: 0, y: -1, z: 0 }, { x: -1, y: 0, z: 0 }, REST, WHEEL_RADIUS);
      this.ctrl.setWheelSuspensionStiffness(i, 32);
      this.ctrl.setWheelSuspensionCompression(i, 2.6);
      this.ctrl.setWheelSuspensionRelaxation(i, 3.2);
      this.ctrl.setWheelMaxSuspensionTravel(i, 0.3);
      this.ctrl.setWheelMaxSuspensionForce(i, 1e5);
      this.ctrl.setWheelFrictionSlip(i, spec.grip);
      this.ctrl.setWheelSideFrictionStiffness(i, 1.0);
    });

    try {
      const vis = buildCarVisual(paint ?? new THREE.Color('#e6e1d6'), GROUND_Y);
      this.visual = vis;
      this.root.add(vis.body);
      this.addInterior();
      this.wheels = vis.wheels;
      this.spins = vis.spins ?? null;
    } catch (e) {
      console.error('procedural car failed, using fallback model', e);
      this.setupModel(model, paint);
    }
    this.curPos.copy(pos); this.prevPos.copy(pos);
    this.curRot.copy(quatY3(heading)); this.prevRot.copy(this.curRot);
  }

  private setupModel(model: THREE.Object3D, paint?: THREE.Color) {
    const wheelNodes: THREE.Object3D[] = [];
    model.traverse((o) => { if (/^wheel-(front|back)-(left|right)$/.test(o.name)) wheelNodes.push(o); });
    for (const w of wheelNodes) w.removeFromParent();
    model.scale.copy(BODY_SCALE);
    model.position.y = 0.06;
    model.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      m.castShadow = true; m.receiveShadow = true;
      const src = m.material as THREE.MeshStandardMaterial;
      const mat = src.clone();
      mat.roughness = 0.35; mat.metalness = 0.15;
      if (paint) {
        // Tint the paint by multiplying the colormap; glass/tyres stay dark anyway.
        mat.color.copy(paint);
      }
      m.material = mat;
    });
    this.root.add(model);
    // Order wheels to match addWheel order: FL(+x,+z), FR(-x,+z), BL(+x,-z), BR(-x,-z).
    const order = ['wheel-front-left', 'wheel-front-right', 'wheel-back-left', 'wheel-back-right'];
    for (const name of order) {
      const src = wheelNodes.find((w) => w.name === name);
      const pivot = new THREE.Group();
      if (src) {
        src.position.set(0, 0, 0);
        src.scale.setScalar(WHEEL_RADIUS / 0.3);
        // Kenney wheels are offset to their outer side; centre the mesh on the pivot.
        const box = new THREE.Box3().setFromObject(src);
        const c = box.getCenter(new THREE.Vector3());
        src.position.x -= c.x;
        src.traverse((o) => { if ((o as THREE.Mesh).isMesh) (o as THREE.Mesh).castShadow = true; });
        pivot.add(src);
      }
      this.root.add(pivot);
      this.wheels.push(pivot);
    }
  }

  /** Called before every physics sub-step. */
  drive(inp: DriveInput, dt: number) {
    const s = this.spec;
    this.prevPos.copy(this.curPos); this.prevRot.copy(this.curRot);
    this.speed = this.ctrl.currentVehicleSpeed();
    const v = Math.abs(this.speed);
    // Speed-sensitive steering, eased.
    const maxSteer = THREE.MathUtils.lerp(0.62, 0.17, Math.min(1, v / 32));
    const target = inp.steer * maxSteer;
    this.steer += (target - this.steer) * Math.min(1, dt * (inp.steer === 0 ? 7 : 4.5));
    this.ctrl.setWheelSteering(0, this.steer);
    this.ctrl.setWheelSteering(1, this.steer);

    let engine = 0, brake = 0;
    const forward = this.speed > 0.6, backward = this.speed < -0.6;
    const push = Math.min(s.maxForce, s.power / Math.max(v, 1));
    if (inp.throttle > 0) {
      if (backward) brake = 70; else engine = push * inp.throttle;
    }
    if (inp.brake > 0) {
      if (forward) brake = 70 * inp.brake;
      else engine = -Math.min(s.maxForce * 0.5, 3000) * inp.brake; // reverse
    }
    this.brakeLights = brake > 0 ? 1 : 0;
    // Engine on the rear wheels (classic RWD feel), split per wheel.
    for (let i = 0; i < 4; i++) this.ctrl.setWheelEngineForce(i, i >= 2 ? engine / 2 : 0);
    for (let i = 0; i < 4; i++) this.ctrl.setWheelBrake(i, brake);
    const hb = inp.handbrake;
    this.ctrl.setWheelFrictionSlip(2, hb ? s.grip * 0.32 : s.grip);
    this.ctrl.setWheelFrictionSlip(3, hb ? s.grip * 0.32 : s.grip);
    if (hb) { this.ctrl.setWheelBrake(2, 18); this.ctrl.setWheelBrake(3, 18); }
    if (inp.throttle === 0 && inp.brake === 0 && !hb) for (let i = 0; i < 4; i++) this.ctrl.setWheelBrake(i, 4); // engine braking

    // Aero drag + a touch of downforce for stability.
    const lv = this.body.linvel();
    const sp = Math.hypot(lv.x, lv.y, lv.z);
    if (sp > 0.1) {
      const k = s.drag * sp * dt;
      this.body.applyImpulse({ x: -lv.x * k, y: -lv.y * k, z: -lv.z * k }, true);
      this.body.applyImpulse({ x: 0, y: -sp * sp * 0.6 * dt, z: 0 }, true);
    }
    this.ctrl.updateVehicle(dt);
    const t = this.body.translation(), r = this.body.rotation();
    this.curPos.set(t.x, t.y, t.z); this.curRot.set(r.x, r.y, r.z, r.w);
  }

  /** Visual sync with interpolation between the last two physics states. */
  sync(alpha: number) {
    this.root.position.lerpVectors(this.prevPos, this.curPos, alpha);
    this.root.quaternion.slerpQuaternions(this.prevRot, this.curRot, alpha);
    for (let i = 0; i < 4; i++) {
      const c = this.ctrl.wheelChassisConnectionPointCs(i)!;
      const len = this.ctrl.wheelSuspensionLength(i) ?? REST;
      const w = this.wheels[i];
      w.position.set(c.x, c.y - len, c.z);
      w.rotation.set(0, 0, 0);
      w.rotateY(this.ctrl.wheelSteering(i) ?? 0);
      if (this.spins) this.spins[i].rotation.x = this.ctrl.wheelRotation(i) ?? 0;
      else w.rotateX(this.ctrl.wheelRotation(i) ?? 0);
    }
    if (this.visual) {
      const now = performance.now();
      const dt = this.lastSync ? Math.min(0.1, (now - this.lastSync) / 1000) : 1;
      this.lastSync = now;
      this.visual.setBrake(this.brakeLights > 0);
      this.visual.update?.(dt);
      // Weight transfer you can see: the body (not the wheels) rolls out of corners and dips under
      // braking / squats under throttle, from the chassis's local acceleration, on a soft spring.
      const v = this.body.linvel();
      const vel = new THREE.Vector3(v.x, v.y, v.z);
      if (dt > 0 && dt < 0.2) {
        const acc = vel.clone().sub(this.prevVel).divideScalar(dt);
        const inv = this.root.quaternion.clone().invert();
        acc.applyQuaternion(inv);
        const targetRoll = THREE.MathUtils.clamp(acc.x * 0.012, -0.09, 0.09);
        const targetPitch = THREE.MathUtils.clamp(-acc.z * 0.01, -0.06, 0.06);
        const k = Math.min(1, dt * 6);
        this.roll += (targetRoll - this.roll) * k;
        this.pitch += (targetPitch - this.pitch) * k;
        this.visual.body.rotation.set(this.pitch, 0, this.roll);
      }
      // Crash damage: a sudden speed change dents the body around the impact point.
      const dv = vel.clone().sub(this.prevVel);
      if (dv.length() > 5.5 && dt < 0.2) this.onCrash?.(this.root.position.clone(), dv.length());
      if (dv.length() > 5.5 && dt < 0.2) this.dent(dv.clone().applyQuaternion(this.root.quaternion.clone().invert()), dv.length());
      this.prevVel.copy(vel);
    }
  }

  /** Push body vertices inward near where the hit came from (local-space impulse direction). */
  private dent(localDv: THREE.Vector3, strength: number) {
    if (!this.visual) return;
    // The hit comes from the side opposite the velocity change.
    const dir = localDv.clone().setY(0).normalize().negate();
    const impact = new THREE.Vector3(dir.x * 1.0, 0.75, dir.z * 2.1);
    const depth = Math.min(0.22, strength * 0.012);
    const inv = new THREE.Matrix4();
    this.visual.body.updateMatrixWorld(true);
    const bodyInv = new THREE.Matrix4().copy(this.root.matrixWorld).invert();
    this.visual.body.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh || (m as unknown as { isInstancedMesh?: boolean }).isInstancedMesh) return;
      if (!m.userData.ownGeo) { m.geometry = m.geometry.clone(); m.userData.ownGeo = true; } // geometry is shared between cars
      const pos = m.geometry.attributes.position as THREE.BufferAttribute;
      if (!pos || pos.count > 400000) return;
      // mesh-local <-> car-root-local
      const toRoot = new THREE.Matrix4().multiplyMatrices(bodyInv, m.matrixWorld);
      inv.copy(toRoot).invert();
      const v = new THREE.Vector3();
      let moved = false;
      for (let i = 0; i < pos.count; i++) {
        v.fromBufferAttribute(pos, i).applyMatrix4(toRoot);
        const d = v.distanceTo(impact);
        if (d > 0.9) continue;
        const k = (1 - d / 0.9) ** 2 * depth;
        v.addScaledVector(dir, -k).y -= k * 0.3;
        v.applyMatrix4(inv);
        pos.setXYZ(i, v.x, v.y, v.z);
        moved = true;
      }
      if (moved) { pos.needsUpdate = true; m.geometry.computeVertexNormals(); }
    });
  }

  /** A simple cabin (seats, dashboard, steering wheel) so the tinted glass shows an interior. */
  private addInterior() {
    const g = new THREE.Group();
    const fabric = new THREE.MeshStandardMaterial({ color: '#232427', roughness: 0.95 });
    const dash = new THREE.MeshStandardMaterial({ color: '#16171a', roughness: 0.6 });
    const box = (w: number, h: number, d: number, x: number, y: number, z: number, m: THREE.Material, rx = 0) => {
      const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.rotation.x = rx; g.add(b); return b;
    };
    for (const x of [0.38, -0.38]) {
      box(0.5, 0.14, 0.52, x, 0.52, -0.25, fabric);            // seat base
      box(0.5, 0.62, 0.12, x, 0.86, -0.52, fabric, -0.18);      // backrest
      box(0.26, 0.16, 0.1, x, 1.24, -0.6, fabric, -0.18);       // headrest
    }
    box(1.42, 0.5, 0.42, 0, 0.73, -1.35, fabric);               // rear bench
    box(1.36, 0.2, 0.3, 0, 0.86, 0.22, dash);                    // dashboard
    const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.022, 8, 24), dash);
    wheel.position.set(0.38, 0.95, 0.0); wheel.rotation.x = -1.1; g.add(wheel);
    g.traverse((o) => { if ((o as THREE.Mesh).isMesh) o.castShadow = false; });
    this.root.add(g);
  }

  get position(): THREE.Vector3 { return this.root.position; }
  get heading(): number {
    const f = new THREE.Vector3(0, 0, 1).applyQuaternion(this.root.quaternion);
    return Math.atan2(f.x, f.z);
  }

  /** Put the car back on its wheels (B). */
  rightUp() {
    const t = this.body.translation();
    this.body.setTranslation({ x: t.x, y: t.y + 1.2, z: t.z }, true);
    this.body.setRotation(quatY(this.heading), true);
    this.body.setLinvel({ x: 0, y: 0, z: 0 }, true);
    this.body.setAngvel({ x: 0, y: 0, z: 0 }, true);
  }

  teleport(pos: THREE.Vector3, heading: number) {
    this.body.setTranslation(pos, true);
    this.body.setRotation(quatY(heading), true);
    this.body.setLinvel({ x: 0, y: 0, z: 0 }, true);
    this.body.setAngvel({ x: 0, y: 0, z: 0 }, true);
    this.curPos.copy(pos); this.prevPos.copy(pos);
    this.curRot.copy(quatY3(heading)); this.prevRot.copy(this.curRot);
  }

  get upright(): boolean { return new THREE.Vector3(0, 1, 0).applyQuaternion(this.root.quaternion).y > 0.3; }
}

function quatY(a: number) { return { x: 0, y: Math.sin(a / 2), z: 0, w: Math.cos(a / 2) }; }
function quatY3(a: number) { return new THREE.Quaternion(0, Math.sin(a / 2), 0, Math.cos(a / 2)); }
