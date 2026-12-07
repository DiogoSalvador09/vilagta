// A drivable car: Rapier ray-cast vehicle + the procedural hatchback visual (carModel.ts). The Kenney model
// passed in is only a fallback if the procedural build fails.
import * as THREE from 'three';
import { nightUniforms } from '../world/lighting';
import { gripAt } from './surface';
import { mergeChildren } from '../core/mergeChildren';
import { buildCarVisual, type CarVisual, type CarPanel, type PanelName } from './carModel';
import type RAPIER from '@dimforge/rapier3d-compat';
import type { Physics } from './physics';

export interface DriveInput { throttle: number; brake: number; steer: number; handbrake: boolean }

export interface CarSpec {
  mass: number;
  torque: number; // engine torque multiplier on the hot-hatch curve below (1 = 290 N·m peak)
  drag: number;
  grip: number; // front tyre friction
  rearGrip: number;
  wheelbase: number; // half, metres (front/back wheel z)
  track: number; // half, metres (left/right wheel x)
  brake: number; // brake impulse per wheel per 60 Hz physics step
  handbrake: number; // extra rear brake impulse while the handbrake is pulled
  handbrakeGrip: number; // rear tyre friction while the handbrake is pulled
}

export const DEFAULT_SPEC: CarSpec = { mass: 1250, torque: 1, drag: 0.42, grip: 1.7, rearGrip: 1.9, wheelbase: 1.3, track: 0.8, brake: 70, handbrake: 20, handbrakeGrip: 0.8 };

// Driving model ported from VRSA: front-wheel drive, a torque curve through a 6-speed gearbox,
// speed-sensitive Ackermann steering and a rear handbrake that lets the tail slide.
const TORQUE: [number, number][] = [[800, 140], [2000, 230], [3000, 290], [4200, 290], [5500, 250], [7000, 170]];
const RATIOS = [3.4, 2.1, 1.45, 1.1, 0.88, 0.72];
const FINAL = 3.9, IDLE_RPM = 850, SHIFT_UP = 6300, SHIFT_DOWN = 3800;
/** A drivetrain: torque curve (rpm, Nm at the crank), gearbox, final drive, idle, auto-shift points, the share of
 *  the torque that reaches the wheels. */
interface Drivetrain { torque: [number, number][]; ratios: number[]; final: number; idle: number; up: number; down: number; eff: number }
const DRIVE_DEFAULT: Drivetrain = { torque: TORQUE, ratios: RATIOS, final: FINAL, idle: IDLE_RPM, up: SHIFT_UP, down: SHIFT_DOWN, eff: 1 };
/** The E46 328i's real one (Diogo 7 Dec: "why does it top out at 160, check the actual specs"): M52TU straight-six,
 *  193 hp (142 kW) at 5,500 rpm and 280 Nm at 3,950 (BMW / auto-data.net), redline ~6,500; ZF 5-speed 4.23 / 2.52 /
 *  1.66 / 1.22 / 1.00 with the manual 328i's 3.07 final drive (unixnerd.co.uk E46 mechanics), scaled by 0.34 / 0.316
 *  (the physics wheel vs a real 205/55 R16) so every gear reaches its real road speed; ~15% drivetrain loss. */
const DRIVE_E46: Drivetrain = {
  torque: [[800, 200], [1500, 235], [2500, 265], [3950, 280], [4800, 268], [5500, 246], [6200, 222], [6800, 190]],
  ratios: [4.23, 2.52, 1.66, 1.22, 1.0], final: 3.07 * 0.34 / 0.316, idle: 800, up: 6300, down: 3300, eff: 0.85,
};
function torqueAt(rpm: number, tq: [number, number][] = TORQUE): number {
  if (rpm <= tq[0][0]) return tq[0][1];
  for (let i = 1; i < tq.length; i++) {
    const [a, ta] = tq[i - 1], [b, tb] = tq[i];
    if (rpm <= b) return ta + (tb - ta) * (rpm - a) / (b - a);
  }
  return tq[tq.length - 1][1] * 0.8;   // past the last point: falling off (the limiter's side)
}

/** The measurements tools/bake-e46.py writes into a baked car (metres; the model's frame: x left, y up from the
 *  ground under the tyres, z forward, centred on the body). */
export interface BakedCar {
  length: number; width: number; height: number; tyreR: number;
  wheels: Record<'FL' | 'FR' | 'RL' | 'RR', [number, number, number]>;
  /** each door's hinge (x, z) and height span; the driver's door also its handle */
  doors: Record<string, { hinge: [number, number]; z: [number, number]; handle?: [number, number, number] }>;
  /** the driver's seat's box (min / max corners) */
  seat: { min: [number, number, number]; max: [number, number, number] };
  /** the steering wheel's centre, its column axis (forward and down, away from the driver) and outer radius */
  steering: { c: [number, number, number]; axis: [number, number, number]; r: number };
  /** the gear lever's pivot under the console */
  shifter: [number, number, number];
  /** the speedometer then the rev counter: centre, half width, the face's normal (away from the driver) */
  dials: { c: [number, number, number]; r: number; n: [number, number, number] }[];
}

/** GTA V-style grip for the E46 (docs/GTA_CAR_REFERENCE.md: Sentinel XS fTractionCurveMax 2.45 / Min 2.15, Lateral
 *  22.5 -> peak at 11.25 deg, bias front 0.487, steering lock 40 deg). GTA's grip numbers aren't literal g: `latG` is
 *  the peak sideways grip in g, tuned with tools/car-metrics.mjs; hand / spin: the rears' share left on the
 *  handbrake and spinning (burnout / launch); circle: how much the drive takes out of a wheel's sideways grip. */
const GTA_E46 = { latG: 1.7, minRatio: 0.95, peak: 11.25 * Math.PI / 180, bias: 0.487, hand: 0.22, spin: 0.35, circle: 0.5, lock: 40 * Math.PI / 180, lockFade: 0.045 };
const _gUp = new THREE.Vector3(), _gF = new THREE.Vector3(), _gW = new THREE.Vector3(), _gS = new THREE.Vector3();

const BODY_SCALE = new THREE.Vector3(1.3, 1.35, 1.65);
const WHEEL_RADIUS = 0.34;
const CONNECT_Y = 0.55;
const REST = 0.32;
/** Ground height in the body frame at rest (connection 0.55 - sagged suspension ~0.252 - radius 0.34). */
const GROUND_Y = CONNECT_Y - 0.252 - WHEEL_RADIUS;

// Localized panel damage (GTA-style): bend past 0.35, come off past 0.8 on a hard hit.
const PANEL_BEND = 0.35, PANEL_OFF = 0.8, PANEL_OFF_DV = 12;
const PANEL_MASS: Record<PanelName, number> = { bonnet: 15, boot: 12, bumperF: 6, bumperR: 6, doorFL: 22, doorFR: 22, doorRL: 22, doorRR: 22 };
const MAX_LOOSE = 12, MAX_FROZEN = 24;
interface LoosePart { mesh: THREE.Mesh; body: RAPIER.RigidBody; frozen: boolean }
/** Panels that came off (shared by all cars): the oldest are frozen in place, then removed. */
const LOOSE: LoosePart[] = [];

export class Car {
  /** Mean tyre grip multiplier under the wheels (1 = dry asphalt), sim/surface.ts. */
  gripMul = 1;
  private gv = new THREE.Vector3(); private gq = new THREE.Quaternion();
  private _v1 = new THREE.Vector3(); private _v2 = new THREE.Vector3(); private _q1 = new THREE.Quaternion();
  readonly root = new THREE.Group();
  readonly body: RAPIER.RigidBody;
  readonly ctrl: RAPIER.DynamicRayCastVehicleController;
  private wheels: THREE.Object3D[] = [];
  private spins: THREE.Object3D[] | null = null;
  private visual: CarVisual | null = null;
  private customBody: THREE.Group | null = null;
  private prevVel = new THREE.Vector3();
  private phys: Physics;
  /** Damage 0..1 per body panel. */
  readonly panelDamage = new Map<PanelName, number>();
  private detached = new Set<PanelName>();
  /** Fired on a hard impact (world position, speed change in m/s). */
  onCrash?: (at: THREE.Vector3, strength: number) => void;
  /** Body roll / pitch springs (rad, rad/s): a sprung body on its suspension, driven by the chassis's local
   *  acceleration measured on the fixed physics step (smooth, unlike render-frame differences). */
  roll = 0; pitch = 0;
  private rollV = 0; private pitchV = 0;
  private accL = new THREE.Vector3();
  private stepVel = new THREE.Vector3();
  private lastSync = 0;
  private steer = 0;
  private prevPos = new THREE.Vector3();
  private prevRot = new THREE.Quaternion();
  private curPos = new THREE.Vector3();
  private curRot = new THREE.Quaternion();
  speed = 0; // m/s, signed along the car
  rpm = IDLE_RPM;
  gear = 1;
  brakeLights = 0;
  /** Engine health, GTA-style: 1000 = new; <400 weak, <300 grey smoke, <100 dark smoke + stalls, 0 dead. */
  engineHealth = 1000;
  /** Burst tyres (FL, FR, BL, BR). */
  readonly tyreFlat = [false, false, false, false];
  /** 0..1 deflation progress per tyre (0.4 s after a burst). */
  private deflate = [0, 0, 0, 0];
  private stallT = 0; private stallCd = 3;
  readonly lights: { tail: THREE.MeshStandardMaterial[]; head: THREE.MeshStandardMaterial[] } = { tail: [], head: [] };

  constructor(phys: Physics, model: THREE.Object3D, pos: THREE.Vector3, heading: number, readonly spec: CarSpec = DEFAULT_SPEC, paint?: THREE.Color, useModel = false) {
    const R = phys.R;
    this.phys = phys;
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
      .setMassProperties(spec.mass, { x: 0, y: 0.25, z: 0.05 }, { x: 1800, y: 2050, z: 480 }, { x: 0, y: 0, z: 0, w: 1 })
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
      this.ctrl.setWheelSuspensionStiffness(i, 55);
      this.ctrl.setWheelSuspensionCompression(i, 4.8);
      this.ctrl.setWheelSuspensionRelaxation(i, 5.4);
      this.ctrl.setWheelMaxSuspensionTravel(i, 0.14);
      this.ctrl.setWheelMaxSuspensionForce(i, 1e5);
      this.ctrl.setWheelFrictionSlip(i, i < 2 ? spec.grip : spec.rearGrip);
      this.ctrl.setWheelSideFrictionStiffness(i, 1.0);
    });

    if (useModel) {
      this.setupCustomModel(model, paint);
    } else {
      try {
        const vis = buildCarVisual(paint ?? new THREE.Color('#e6e1d6'), GROUND_Y);
        this.visual = vis;
        this.root.add(vis.body);
        this.addInterior();
        mergeChildren(this.root); // ~71 -> ~35 draw calls per car (wheels stay separate groups)
        this.wheels = vis.wheels;
        this.spins = vis.spins ?? null;
      } catch (e) {
        console.error('procedural car failed, using fallback model', e);
        this.setupModel(model, paint);
      }
    }
    this.curPos.copy(pos); this.prevPos.copy(pos);
    this.curRot.copy(quatY3(heading)); this.prevRot.copy(this.curRot);
  }

  /** A car baked with its own measurements (tools/bake-e46.py writes them into the root's extras as `vila`): the
   *  real doors on their hinges, wheels on the measured hubs, its own interior. Null for the other models. */
  baked: BakedCar | null = null;
  /** The baked car's doors (pivots on the hinges, rotation y = the swing) and the driver's handle on its door. */
  private bakedDoors = new Map<string, THREE.Object3D>();
  private handleOnDoor = new THREE.Vector3();
  /** How much lower than GROUND_Y the ground sits under a baked car (its true tyre radius is under WHEEL_RADIUS). */
  private groundDrop = 0;
  /** The ground under the wheels at rest, car-root frame y (GROUND_Y, less a baked car's smaller tyre). */
  get groundY() { return GROUND_Y - this.groundDrop; }

  /** A car from tools/bake-e46.py: metres already, ground at y 0, centred, named parts (body, interior, doorFL/FR/RL/RR,
   *  wheelFL/FR/RL/RR, steering, shifter) and the `vila` measurements on its root. */
  private setupBakedModel(model: THREE.Object3D, spec: BakedCar, paint?: THREE.Color) {
    this.baked = spec;
    const bodyGroup = new THREE.Group(), wrap = new THREE.Group();
    wrap.add(model); bodyGroup.add(wrap);
    // the physics wheel takes the model's own tyre radius, so the ground sits that much lower in the car frame
    this.groundDrop = WHEEL_RADIUS - spec.tyreR;
    for (let i = 0; i < 4; i++) this.ctrl.setWheelRadius(i, spec.tyreR);
    wrap.position.y = this.groundY;
    const shared = new Map<THREE.Material, THREE.Material>();
    const own = (src: THREE.Material) => {
      let m = shared.get(src);
      if (m) return m;
      const std = (src as THREE.MeshStandardMaterial).clone();
      switch (std.name) {
        case 'paint': if (paint) std.color.copy(paint); std.roughness = 0.22; std.metalness = 0.45; break;
        case 'tail': std.emissive.set(0xff1818); std.emissiveIntensity = 0; this.lights.tail.push(std); break;
        case 'lamp': this.lights.head.push(std); break;
      }
      if (/^(glass|lamp|tail|amber)$/.test(std.name)) {
        std.transparent = true; std.depthWrite = false;
        std.opacity = std.name === 'glass' ? 0.32 : std.name === 'lamp' ? 0.5 : 0.85;
        if (std.name === 'glass') { std.roughness = 0.05; std.metalness = 0; }
      }
      shared.set(src, std);
      return std;
    };
    bodyGroup.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      m.castShadow = true; m.receiveShadow = true;
      m.material = Array.isArray(m.material) ? m.material.map(own) : own(m.material);
    });
    this.customBody = bodyGroup;
    this.root.add(bodyGroup);
    this.root.updateMatrixWorld(true);
    // wheels: FL, FR, RL, RR = the order addWheel used (+x left, +z forward)
    this.spins = [];
    (['FL', 'FR', 'RL', 'RR'] as const).forEach((k, i) => {
      const pivot = new THREE.Group(), spinGroup = new THREE.Group();
      pivot.add(spinGroup);
      const node = model.getObjectByName('wheel' + k);
      if (node) {
        const c = node.getWorldPosition(new THREE.Vector3());   // = the hub (root frame: the root is at the origin here)
        this.ctrl.setWheelChassisConnectionPointCs(i, { x: c.x, y: CONNECT_Y, z: c.z });
        spinGroup.attach(node);
        node.position.sub(c);
        pivot.position.copy(c);
      }
      this.root.add(pivot);
      this.wheels.push(pivot);
      this.spins!.push(spinGroup);
    });
    for (const k of ['doorFL', 'doorFR', 'doorRL', 'doorRR']) {
      const d = model.getObjectByName(k);
      if (d) { d.userData.baseY = d.rotation.y; this.bakedDoors.set(k, d); }
    }
    // the driver's handle on its door (door frame), so it follows the door as it swings
    const dFL = this.bakedDoors.get('doorFL'), h = spec.doors.doorFL?.handle;
    if (dFL && h) { wrap.updateMatrixWorld(true); dFL.worldToLocal(this.handleOnDoor.copy(wrap.localToWorld(new THREE.Vector3(h[0], h[1], h[2])))); }
  }

  /** Where rear tyre `i` (2 left, 3 right) touches the road (world), for the burnout's rubber and smoke. */
  tyreContact(i: number, out = new THREE.Vector3()): THREE.Vector3 {
    const w = this.wheels[i]; if (!w) return out.copy(this.root.position);
    w.updateWorldMatrix(true, false);
    return w.getWorldPosition(out).addScaledVector(this._v2.set(0, 1, 0).applyQuaternion(this.root.quaternion), -(this.baked?.tyreR ?? 0.31));
  }
  /**
   * GTA V-style sideways grip (docs/GTA_CAR_REFERENCE.md, the Sentinel XS as the E46): each tyre's sideways speed
   * at its contact patch is cancelled by an impulse, capped at its grip x the load on it. The grip holds its peak up
   * to fTractionCurveLateral / 2 = 11.25 deg of slip, then falls toward Min / Max = 2.15 / 2.45 of it as the tyre
   * slides (a slide is held, not a spin); front / rear share 0.487 / 0.513; the handbrake and wheelspin take grip off
   * the rears. Rapier's own side friction is turned right down (it gave 2-3 g at 60-100 km/h and scrubbed 100 -> 34
   * km/h in 2 s of lock, measured): it keeps the suspension, drive and brakes.
   */
  private tyreGrip(dt: number, hb: boolean, throttle: number) {
    const G = GTA_E46;
    const lv = this.body.linvel(), av = this.body.angvel(), com = this.body.worldCom(), r = this.body.rotation();
    const q = this._q1.set(r.x, r.y, r.z, r.w);
    const up = _gUp.set(0, 1, 0).applyQuaternion(q), fwdC = _gF.set(0, 0, 1).applyQuaternion(q);
    const m4 = this.body.mass() / 4, g = 9.81;

    for (let i = 0; i < 4; i++) {
      // a wheel just lifted by the suspension's droop (hard braking in a turn unloads the inside rear past its rest
      // length) keeps gripping for a moment while its axle partner is on the road, at where its patch would be: the
      // raycast suspension can't hold a wheel down, and the rear slid on one tyre (measured). Airborne cars aren't
      // touched (both wheels of an axle off).
      let cp: { x: number; y: number; z: number } | null = null;
      if (this.ctrl.wheelIsInContact(i)) { cp = this.ctrl.wheelContactPoint(i); this.touchT[i] = 2; }
      else if ((this.touchT[i] -= dt) > 0 && this.ctrl.wheelIsInContact(i ^ 1)) {
        const c = this.ctrl.wheelChassisConnectionPointCs(i)!;
        cp = this.body.translation();
        const w = _gW.set(c.x, c.y - (this.ctrl.wheelSuspensionRestLength(i) ?? REST) - WHEEL_RADIUS, c.z).applyQuaternion(q);
        cp = { x: cp.x + w.x, y: cp.y + w.y, z: cp.z + w.z };
      }
      if (!cp) { this.tyreSlide[i] = 0; continue; }
      const rx = cp.x - com.x, ry = cp.y - com.y, rz = cp.z - com.z;
      // the contact patch's velocity: the body's plus its spin's (w x r)
      const vx = lv.x + av.y * rz - av.z * ry, vy = lv.y + av.z * rx - av.x * rz, vz = lv.z + av.x * ry - av.y * rx;
      const wf = _gW.copy(fwdC).applyAxisAngle(up, this.ctrl.wheelSteering(i) ?? 0);
      const side = _gS.crossVectors(up, wf).normalize();
      const vLat = vx * side.x + vy * side.y + vz * side.z, vFwd = vx * wf.x + vy * wf.y + vz * wf.z;
      const slip = Math.atan2(Math.abs(vLat), Math.max(Math.abs(vFwd), 0.5));
      this.tyreSlide[i] = slip > 0.14 ? Math.abs(vLat) : 0;   // (marks only when it really slides: every turn left them)
      // the traction curve: flat at its peak up to the lateral angle, then down to min over the next one
      const over = THREE.MathUtils.clamp((slip - G.peak) / G.peak, 0, 1);
      let mu = G.latG * (1 - (1 - G.minRatio) * over) * (i < 2 ? G.bias / 0.5 : (1 - G.bias) / 0.5);
      if (i >= 2) {
        if (hb) mu *= G.hand;                                    // the handbrake locks the rears: they slide
        // a drift held on the throttle: once the rear is out past ~12 deg, the throttle keeps it loose (wheelspin);
        // lift and it grips again and the car straightens (it snapped straight in 0.5 s and never drifted, measured)
        // (only a drift started with the handbrake: on its own it stepped out in ordinary turns, Diogo 7 Dec: "make it
        // feel like a regular car")
        else if (throttle > 0.3 && this.hbT > 0 && this.bodySlip > 0.2) mu *= 1 - 0.45 * THREE.MathUtils.smoothstep(this.bodySlip, 0.2, 0.45);
        else if (this.brakeLights > 0) mu *= 1.25;               // braking: the rears hold (stability control)
        if (this.burning || this.launchT > 0) mu *= G.spin;      // spinning rears hold little sideways

      }
      // the load: mostly the car's weight at rest, only 35% of what braking / cornering shifts (GTA's stability):
      // on the raw load, braking in a turn emptied the rears and swung the car to 88 deg at 247 deg/s (measured)
      let load = m4 * g * 0.65 + 0.35 * THREE.MathUtils.clamp(this.ctrl.wheelSuspensionForce(i) ?? m4 * g, 0, 3 * m4 * g);
      if (i < 2 && throttle > 0) load = Math.max(load, m4 * g);   // (accelerating lifts the nose: the fronts kept less grip and it pushed wide)
      // one grip budget per tyre (the friction circle): what the engine is pushing through a driven wheel isn't
      // there to hold it sideways, so full throttle in a low gear steps the tail out and a high gear barely does
      // (stronger in a handbrake-started drift: that's when the throttle should hold the tail out)
      const push = Math.abs(this.ctrl.wheelEngineForce(i) ?? 0) / Math.max(1, load) * G.circle * (this.hbT > 0 ? 2.4 : 1);
      if (push > 0) mu = Math.max(mu * 0.2, Math.sqrt(Math.max(0, mu * mu - push * push)));
      const jMax = mu * load * dt;
      // (a share of the slide per step, not all of it: grip coming back eases the car straight instead of whipping it)
      const j = THREE.MathUtils.clamp(-vLat * m4 * 0.55, -jMax, jMax);
      // pushed at the centre of mass's height, not the road's (GTA's roll centres): from the contact patch, ~0.5 m
      // under it, the sideways push rolled the car onto its outside wheels and lifted the inside ones (measured)
      const lift = (com.x - cp.x) * up.x + (com.y - cp.y) * up.y + (com.z - cp.z) * up.z;
      this.body.applyImpulseAtPoint({ x: side.x * j, y: side.y * j, z: side.z * j }, { x: cp.x + up.x * lift, y: cp.y + up.y * lift, z: cp.z + up.z * lift }, true);
    }
  }
  /** Real spot lights for the headlights (the test ground sets it before making the car). */
  static spotBeams = false;
  /** The drivetrain (the E46 gets its real one). */
  private drive6: Drivetrain = DRIVE_DEFAULT;
  /** Aero drag (N per (m/s)^2) and the small downforce push. */
  private dragK = -1; private downK = 0.6;
  /** Brake strength x (the E46: ~38 m from 100 km/h, as the real one) */
  private brakeK = 1;
  /** The window meshes (the cockpit hides them in first person: their edges showed over the cabin as a smoky band). */
  readonly glass: THREE.Mesh[] = [];
  /** Each tyre's sideways slide at its patch, m/s (tyreGrip): the skid marks and smoke go by it. */
  readonly tyreSlide = [0, 0, 0, 0];
  /** The body's slide angle (velocity vs heading, rad), worked out each step. */
  bodySlip = 0;
  /** seconds since the handbrake was last pulled (a drift's start) */
  private hbT = 0;
  /** Skid marks / smoke for this car come only from tyreSlide and burnHeat (sim/skids.ts), not Rapier's impulses. */
  get ownTyres() { return this.gta; }
  /** GTA-style tyres (tyreGrip): the E46. */
  private gta = false;
  /** seconds each wheel still grips after leaving the road by droop (tyreGrip) */
  private touchT = [0, 0, 0, 0];
  /** Rear-wheel drive (the E46); the hatchback drives its fronts. */
  private rwd = false;
  /** Firmer springs and less body roll / dive (the E46: "too spongy", Diogo 7 Dec). */
  private firm = false;
  /** Headlights on (H; the test ground and the game also switch them on at night). */
  headOn = false;
  /** Reversing (the reverse lights). */
  get reversing() { return this.speed < -0.3; }
  /** Burnout: W + S held at a standstill: fronts braked, rears spinning; 0..1 how hot it's got (smoke, revs). */
  burnHeat = 0;
  private burning = false;
  /** a smoky launch for a moment after letting go of S */
  private launchT = 0;
  /** the rear wheels' own extra turn while they spin in place (the physics only turns them with the car's travel) */
  private spinExtra = 0;
  private lamps: { head: THREE.MeshStandardMaterial[]; tail: THREE.MeshStandardMaterial[]; beams: THREE.SpotLight[] } = { head: [], tail: [], beams: [] };

  /** The E46's lamps are one textured mesh (housings + lenses, front and back) under one glass: split each by front /
   *  back, the fronts glowing as headlights, the backs as tail / brake lights, each in its own texture's colour. */
  private splitLamps(body: THREE.Object3D) {
    body.updateMatrixWorld(true);
    const inv = new THREE.Matrix4().copy(body.matrixWorld).invert();
    const meshes: THREE.Mesh[] = [];
    body.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh && !Array.isArray(m.material) && /^BMWphong(5|12)SG1$/.test(m.material.name)) meshes.push(m); });
    const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), toBody = new THREE.Matrix4();
    for (const m of meshes) {
      const g = m.geometry, pos = g.attributes.position as THREE.BufferAttribute, idx = g.index;
      if (!idx) continue;
      toBody.multiplyMatrices(inv, m.matrixWorld);
      const front: number[] = [], back: number[] = [];
      for (let t = 0; t < idx.count; t += 3) {
        const i0 = idx.getX(t), i1 = idx.getX(t + 1), i2 = idx.getX(t + 2);
        a.fromBufferAttribute(pos, i0).applyMatrix4(toBody); b.fromBufferAttribute(pos, i1).applyMatrix4(toBody); c.fromBufferAttribute(pos, i2).applyMatrix4(toBody);
        ((a.z + b.z + c.z) / 3 > 0 ? front : back).push(i0, i1, i2);
      }
      const src = m.material as THREE.MeshStandardMaterial;
      const make = (list: number[], head: boolean) => {
        const ng = g.clone(); ng.setIndex(list);
        const mat = src.clone();
        if (mat.map) { mat.emissiveMap = mat.map; mat.emissive.set(0xffffff); }
        else mat.emissive.set(head ? 0xfff1d8 : 0xff2010);
        if (!head) mat.emissive.set(0xff2414);   // (the tail texture is pale: tinted, it glowed pink-white)
        mat.emissiveIntensity = 0;
        (head ? this.lamps.head : this.lamps.tail).push(mat);
        const nm = new THREE.Mesh(ng, mat); nm.name = m.name + (head ? '_head' : '_tail');
        nm.position.copy(m.position); nm.quaternion.copy(m.quaternion); nm.scale.copy(m.scale);
        nm.castShadow = false; nm.receiveShadow = false;
        m.parent!.add(nm);
      };
      make(front, true); make(back, false);
      m.removeFromParent();
    }
    // the beams: two spot lights from the headlights, kept in the scene and only dimmed (a light switched in or
    // out changes every shader's light count and rebuilds them all: a freeze)
    // (opt-in, Car.spotBeams: in the town every extra light costs every lit pixel; the game has its own beams)
    if (Car.spotBeams) for (const side of [1, -1]) {
      // (as the old hatchback's: 70 m, the same cone; the town's lighting and its rain beams were made with them)
      const s = new THREE.SpotLight(0xfff1dc, 0, 70, 0.48, 0.55, 1.4);
      s.position.set(side * 0.6, GROUND_Y + 0.66, 2.0);
      s.target.position.set(side * 0.6, GROUND_Y - 0.6, 18);
      s.castShadow = false;
      this.root.add(s, s.target);
      this.lamps.beams.push(s);
    }
  }

  /** Use a real GLB car model (e.g. BMW E46) directly instead of the procedural hatchback. */
  private setupCustomModel(model: THREE.Object3D, paint?: THREE.Color) {
    let spec: BakedCar | null = null;
    model.traverse((o) => { if (!spec && typeof o.userData.vila === 'string') { try { spec = JSON.parse(o.userData.vila); } catch { /* not ours */ } } });
    if (spec) { this.setupBakedModel(model, spec, paint); return; }
    // Keep bodyGroup at position (0,0,0) and scale (1,1,1) just like buildCarVisual's vis.body
    // so Cockpit attaches the interior and seated driver in 1:1 metres (not scaled by 100x!).
    const bodyGroup = new THREE.Group();
    const modelWrap = new THREE.Group();
    modelWrap.add(model);
    bodyGroup.add(modelWrap);
    bodyGroup.updateMatrixWorld(true);

    // Normalize scale (Sketchfab FBX-to-GLB exports often have a 0.01 cm->m root matrix).
    const rawBox = new THREE.Box3().setFromObject(modelWrap);
    const rawSize = rawBox.getSize(new THREE.Vector3());
    const horizMax = Math.max(rawSize.x, rawSize.z);
    const scale = horizMax > 1e-4 ? 4.49 / horizMax : 1;
    modelWrap.scale.setScalar(scale);
    bodyGroup.updateMatrixWorld(true);

    // Seat the car on GROUND_Y and centre horizontally.
    const scaledBox = new THREE.Box3().setFromObject(modelWrap);
    const center = scaledBox.getCenter(new THREE.Vector3());
    modelWrap.position.set(-center.x, GROUND_Y - scaledBox.min.y, -center.z);
    bodyGroup.updateMatrixWorld(true);

    // Shadows + carpaint tint + headlights / taillights + group static interior/mirror nodes for Cockpit to toggle.
    const staticCabin = new THREE.Group();
    staticCabin.name = 'e46-static-cabin';
    const cabinNodes: THREE.Object3D[] = [];
    bodyGroup.traverse((o) => {
      if (/TrafficInterior|GlassOpaque_Mirror/i.test(o.name) && o.parent === model.children[0]?.children[0]?.children[0]) cabinNodes.push(o);
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      m.castShadow = true;
      m.receiveShadow = true;
      const mats = Array.isArray(m.material) ? m.material : [m.material];
      let changed = false;
      const next = mats.map((src) => {
        const std = src as THREE.MeshStandardMaterial;
        if (paint && /carpaint/i.test(m.name)) {
          changed = true;
          // gloss black, not matte (Diogo 7 Dec): no metal flake (metalness darkened it to a flat black), a smooth
          // base under a clear coat, so it's the reflections that read as black paint
          const mat = new THREE.MeshPhysicalMaterial({ map: std.map ?? null, normalMap: std.normalMap ?? null });
          mat.name = std.name;
          mat.color.copy(paint).multiplyScalar(0.8);
          mat.roughness = 0.14; mat.metalness = 0.0;
          mat.clearcoat = 1; mat.clearcoatRoughness = 0.03; mat.envMapIntensity = 0.7;
          return mat;
        }
        if (std.name === 'BMWphong10SG1' && false) {   // (a flat red slab over the split lamps' glow: off)
          changed = true;
          const mat = std.clone();
          mat.emissive = new THREE.Color(0xff1818);
          mat.emissiveIntensity = 0;
          this.lights.tail.push(mat);
          return mat;
        }
        return src;
      });
      if (changed) m.material = Array.isArray(m.material) ? next : next[0];
    });
    if (cabinNodes.length > 0) {
      const parent = cabinNodes[0].parent!;
      parent.add(staticCabin);
      for (const n of cabinNodes) staticCabin.add(n);
      this.cabin = staticCabin;
    }
    // Glass: plain see-through, not transmission. Transmission makes three draw the whole scene a second time into a
    // buffer whenever the glass is on screen (every frame near the car), and the first time it did, ~12 shaders
    // compiled at once: the freeze getting in (Diogo 7 Dec; measured: car materials recompiled as srgb-linear / no
    // tone mapping, the transmission buffer's).
    bodyGroup.traverse((o) => {
      const m = o as THREE.Mesh; if (!m.isMesh) return;
      for (const mt of ([] as THREE.Material[]).concat(m.material)) {
        const p = mt as THREE.MeshPhysicalMaterial;
        if (p.isMeshPhysicalMaterial && p.transmission > 0) {
          // (clean: its own texture maps read as a dirty film over the windscreens, Diogo 7 Dec)
          p.map = null; p.roughnessMap = null; p.metalnessMap = null; p.normalMap = null; p.aoMap = null; p.alphaMap = null;
          p.transmission = 0; p.transparent = true; p.opacity = 0.1; p.depthWrite = false;
          if (/^BMWphong(4|11)SG1$/.test(p.name)) this.glass.push(m);   // the windows (hidden from inside: cockpit)
          p.color.set(0x0a0d10); p.roughness = 0.03; p.metalness = 0; p.clearcoat = 0; p.needsUpdate = true;
        }
      }
    });
    this.splitLamps(bodyGroup);
    // the E46 drives its rear wheels (a real one does; and a burnout needs it), on firmer springs than the hatchback
    this.rwd = true; this.firm = true;
    this.body.setAngularDamping(0.45);
    // sideways grip is ours (tyreGrip); Rapier's side friction kept only as a trace
    this.gta = true;
    // the real 328i: its drivetrain, 1,395 kg (E46 coupe), drag 0.5 x 1.2 x Cd 0.29 x 2.0 m^2 = 0.35 v^2 (+ a little
    // for the tyres' rolling), and next to no 'downforce' (it was 0.6 v^2 of fake push down)
    this.drive6 = DRIVE_E46; this.dragK = 0.36; this.downK = 0.1; this.brakeK = 1.4;
    this.body.setLinearDamping(0);   // (0.02 of it was a second drag: ~1.3 kN at 170 km/h, the 'tops out at 160')
    // droop: with the firm springs it sagged only 2.5 cm, so the wheels had 2.5 cm to drop before leaving the road:
    // braking in a turn lifted a rear wheel off and the rear slid on one tyre (measured): 8 cm more rest length (the
    // mounts are set after the wheels, below, for the ride height)
    for (let i = 0; i < 4; i++) this.ctrl.setWheelSuspensionRestLength(i, REST + 0.08);
    const k = 1395 / this.spec.mass;
    this.body.collider(0).setMassProperties(1395, { x: 0, y: 0.25, z: 0.05 }, { x: 1800 * k, y: 2050 * k, z: 480 * k }, { x: 0, y: 0, z: 0, w: 1 });
    for (let i = 0; i < 4; i++) this.ctrl.setWheelSideFrictionStiffness(i, 0.02);
    for (let i = 0; i < 4; i++) {
      this.ctrl.setWheelSuspensionStiffness(i, 85);
      this.ctrl.setWheelSuspensionCompression(i, 7.5);
      this.ctrl.setWheelSuspensionRelaxation(i, 8.5);
      this.ctrl.setWheelMaxSuspensionTravel(i, 0.2);   // (0.11: braking lifted a rear wheel off the road and the rear slid on one tyre)
    }

    // Extract wheel nodes + their rim/spoke sibling parts (GLTFLoader strips ':' so 'BMW:w1' becomes 'BMWw1').
    const wheelParts: THREE.Object3D[][] = [[], [], [], []];
    const kenneyOrder = ['wheel-front-left', 'wheel-front-right', 'wheel-back-left', 'wheel-back-right'];
    bodyGroup.traverse((o) => {
      const m = /^BMW:?w([1-4])(?:polySurface\d+)?$/.exec(o.name);
      if (m) { wheelParts[Number(m[1]) - 1].push(o); return; }
      const ki = kenneyOrder.indexOf(o.name);
      if (ki >= 0) wheelParts[ki].push(o);
    });

    this.customBody = bodyGroup;
    this.spins = [];
    this.root.add(bodyGroup);
    for (let i = 0; i < 4; i++) {
      const parts = wheelParts[i];
      const pivot = new THREE.Group();
      const spinGroup = new THREE.Group();
      pivot.add(spinGroup);
      if (parts.length > 0) {
        // Detach all parts of this wheel preserving world transform.
        const wBox = new THREE.Box3();
        const partBoxes = parts.map((p) => {
          this.root.attach(p);
          p.updateMatrixWorld(true);
          const pb = new THREE.Box3().setFromObject(p);
          wBox.union(pb);
          return pb;
        });
        const wCenter = wBox.getCenter(new THREE.Vector3());
        // Match Rapier wheel connection X/Z to the actual model wheel hub.
        this.ctrl.setWheelChassisConnectionPointCs(i, { x: wCenter.x, y: CONNECT_Y, z: wCenter.z });
        for (let k = 0; k < parts.length; k++) {
          const p = parts[k];
          const pSize = partBoxes[k].getSize(new THREE.Vector3());
          const pCenter = partBoxes[k].getCenter(new THREE.Vector3());
          // Brake calipers are small and offset from the wheel hub: steer + move with suspension, do NOT spin.
          const isCaliper = pSize.z < 0.22 && Math.abs(pCenter.z - wCenter.z) > 0.05;
          p.position.sub(wCenter);
          (isCaliper ? pivot : spinGroup).add(p);
        }
      }
      this.root.add(pivot);
      this.wheels.push(pivot);
      this.spins.push(spinGroup);
    }
    // the ride height: the mounts where the resting suspension (0.377 m, measured) puts the road at the model's own
    // tyres (GROUND_Y), 1.2 cm lower for the 328i Sport's springs. It floated 12.5 cm high ("on lifts", measured):
    // the extra rest length had raised it, and the physics' resting road never matched the model's
    if (this.gta) for (let i = 0; i < 4; i++) {
      const c = this.ctrl.wheelChassisConnectionPointCs(i)!;
      this.ctrl.setWheelChassisConnectionPointCs(i, { x: c.x, y: GROUND_Y + 0.012 + 0.377 + WHEEL_RADIUS, z: c.z });
    }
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
    // Steering: lock shrinks with speed, eased in quickly; the inner wheel turns more (Ackermann).
    // steer > 0 turns left (A), so the left wheel (index 0, +x) is the inner one.
    // (the E46 keeps more lock at speed: it "barely turned" under power, Diogo 7 Dec)
    // the E46 (GTA-style): full lock (a key is always full) shrinks with speed to ~3x the angle its grip (+4 deg; Diogo: 'really capped at high speeds') can turn
    // at (wheelbase x grip / v^2), so a press turns as hard as the tyres allow with a little slide to play with,
    // instead of ploughing the fronts (40 deg at 30 km/h asked for ~2.2 g and scrubbed it to a stop, measured)
    // (sliding past ~10 deg: full lock, so a drift can be caught with opposite lock; under power it turned 20% less)
    const lvS = this.body.linvel(), rS = this.body.rotation();
    const locS = this._v2.set(lvS.x, 0, lvS.z).applyQuaternion(this._q1.set(rS.x, rS.y, rS.z, rS.w).invert());
    const slipSigned = v > 3 ? Math.atan2(locS.x, Math.abs(locS.z)) : 0;
    this.bodySlip = Math.abs(slipSigned);
    this.hbT = inp.handbrake ? 1.5 : this.hbT > 0 && this.bodySlip > 0.25 ? Math.max(this.hbT, 0.3) : Math.max(0, this.hbT - dt);
    const sliding = this.bodySlip > 0.35 || (this.hbT > 0 && this.bodySlip > 0.17);
    const maxSteer = this.gta ? (sliding ? GTA_E46.lock : Math.min(GTA_E46.lock, 4.2 * 2.73 * GTA_E46.latG * 9.81 / Math.max(1, v * v) + 0.08)) : (34.5 * Math.PI / 180) / (1 + v * 0.045);
    // (stability, as GTA / a real car's ESC: braking at speed eases the lock, so the front doesn't haul the car round
    // with the weight thrown forward; turn + S lost the rear, Diogo 7 Dec)
    const braking = this.gta && inp.brake > 0 && this.speed > 3;
    // drift counter-steer assist (GTA): sliding past ~10 deg, the fronts follow where the car is going and the key
    // nudges a third of the lock either way; held into the turn at full lock they ploughed it from 70 to 13 km/h
    let want = inp.steer * maxSteer * (braking ? 0.5 : 1);
    // (only in a real slide: at 10 deg it switched on in ordinary hard corners and the fronts fought the turn)
    if (this.gta && sliding && this.speed > 3) {
      const k = THREE.MathUtils.smoothstep(this.bodySlip, 0.17, 0.35);
      want = THREE.MathUtils.lerp(want, THREE.MathUtils.clamp(slipSigned + inp.steer * GTA_E46.lock * 0.35, -GTA_E46.lock, GTA_E46.lock), k);
    }
    this.steer += (want - this.steer) * Math.min(1, dt * 6);
    const inner = this.steer * 1.08, outer = this.steer * 0.92;
    this.ctrl.setWheelSteering(0, this.steer > 0 ? inner : outer);
    this.ctrl.setWheelSteering(1, this.steer > 0 ? outer : inner);

    // Flat tyres: deflate over 0.4 s to 70% radius (rim almost on the road).
    for (let i = 0; i < 4; i++) {
      if (!this.tyreFlat[i] || this.deflate[i] >= 1) continue;
      this.deflate[i] = Math.min(1, this.deflate[i] + dt / 0.4);
      this.ctrl.setWheelRadius(i, WHEEL_RADIUS * (1 - 0.3 * this.deflate[i]));
    }
    // Engine: stalls now and then below 100, dead at 0.
    let engineOn = this.engineHealth > 0;
    if (this.engineHealth < 100 && engineOn) {
      if (this.stallT > 0) { this.stallT -= dt; engineOn = false; }
      else if ((this.stallCd -= dt) <= 0) { this.stallT = 0.5; this.stallCd = 2.5 + Math.random() * 3; }
    }

    // Pedals: W drives (or brakes while rolling backwards); S brakes, then reverses once stopped.
    let throttle = 0, brake = 0;
    // Burnout (rear-wheel drive only): W + S held, nearly stopped: the fronts held on the brake, the rears spin
    // in place, revs up near the limiter, heat (smoke) building; let go of S and it launches with the rears still
    // spinning for a moment (as the bikes do)
    const wasBurning = this.burning;
    this.burning = this.rwd && engineOn && inp.throttle > 0 && inp.brake > 0 && v < 2.5;
    if (wasBurning && !this.burning && inp.throttle > 0) this.launchT = 0.6;
    this.launchT = Math.max(0, this.launchT - dt);
    this.burnHeat = THREE.MathUtils.clamp(this.burnHeat + (this.burning ? dt / 1.2 : -dt / 0.5), 0, 1);
    if (inp.throttle > 0) { if (this.speed < -0.5) brake = inp.throttle; else throttle = inp.throttle; }
    if (inp.brake > 0) { if (this.speed > 0.5) brake = Math.max(brake, inp.brake); else throttle = -0.6 * inp.brake; }
    if (!engineOn) throttle = 0;
    if (this.launchT > 0) this.spinExtra += dt * 25 * (this.launchT / 0.6);

    // Gearbox + torque curve -> force at the front wheels.
    const D = this.drive6;
    const wheelRpm = v / (2 * Math.PI * WHEEL_RADIUS) * 60;
    let g = this.gear;
    if (throttle < 0) g = 1;
    else if (g < D.ratios.length && wheelRpm * D.ratios[g - 1] * D.final > D.up) g++;
    else if (g > 1 && wheelRpm * D.ratios[g - 2] * D.final < D.down) g--;
    this.gear = g;
    const rpmTarget = Math.max(D.idle, wheelRpm * D.ratios[g - 1] * D.final) + Math.abs(throttle) * 600;
    this.rpm += (rpmTarget - this.rpm) * Math.min(1, dt * 8);
    const weak = this.engineHealth < 400 ? 0.5 + this.engineHealth / 800 : 1;
    const force = throttle * torqueAt(this.rpm, D.torque) * D.eff * s.torque * weak * D.ratios[g - 1] * D.final / WHEEL_RADIUS;
    const dr = this.rwd ? 2 : 0;   // the driven pair: rears (E46) or fronts
    for (let i = 0; i < 4; i++) this.ctrl.setWheelEngineForce(i, i === dr || i === dr + 1 ? force / 2 : 0);

    // Brakes biased to the front; the handbrake locks the rear and lets it slide.
    const hb = inp.handbrake ? 1 : 0;
    const coast = throttle === 0 && brake === 0 && !hb ? 3 : 0; // engine braking
    const bk = s.brake * this.brakeK;
    for (let i = 0; i < 4; i++) this.ctrl.setWheelBrake(i, i < 2 ? brake * bk + coast : brake * bk * (this.gta ? 0.28 : 0.45) + hb * s.handbrake);
    // Surface + rain grip (sim/surface.ts): each wheel's friction slip x the multiplier under it.
    const ct = this.body.translation(), cr = this.body.rotation();
    const qv = this.gv, qq = this.gq.set(cr.x, cr.y, cr.z, cr.w);
    let gm = 0;
    for (let i = 0; i < 4; i++) {
      qv.set(i % 2 === 0 ? s.track : -s.track, 0, i < 2 ? s.wheelbase : -s.wheelbase).applyQuaternion(qq);
      const m = gripAt(ct.x + qv.x, ct.z + qv.z);
      // the tyre can only pass on so much braking: on a slippery surface the brake is held at that limit (as ABS
      // does): brake x grip, so a soaked road stops 1.32x longer from 60 km/h (measured 17.3 -> 22.9 m; real ABS ~14 -> 19 m,
      // 1.36x); dry asphalt unchanged
      if (m < 0.99) this.ctrl.setWheelBrake(i, (this.ctrl.wheelBrake(i) ?? 0) * m);
      gm += m / 4;
      const base = i < 2 ? s.grip : hb ? s.handbrakeGrip : s.rearGrip;
      const flat = this.tyreFlat[i] ? 1 - 0.65 * this.deflate[i] : 1; // a flat keeps ~35% of its grip
      this.ctrl.setWheelFrictionSlip(i, base * m * flat);
      // rolling drag of a flat: extra brake on that wheel while moving
      if (this.tyreFlat[i] && v > 0.5) this.ctrl.setWheelBrake(i, (this.ctrl.wheelBrake(i) ?? 0) + 6 * this.deflate[i]);
    }
    // steady pull toward the flat side (yaw torque ~ speed); +x wheels (0, 2) are on the left
    let pull = 0;
    for (let i = 0; i < 4; i++) if (this.tyreFlat[i]) pull += (i % 2 === 0 ? 1 : -1) * (i < 2 ? 1 : 0.6) * this.deflate[i];
    if (pull !== 0 && v > 1) {
      const up = this._v1.set(0, 1, 0).applyQuaternion(qq);
      const k = pull * Math.min(v, 25) * 28 * dt * Math.sign(this.speed);
      this.body.applyTorqueImpulse({ x: up.x * k, y: up.y * k, z: up.z * k }, true);
    }
    this.gripMul = gm;
    this.brakeLights = brake > 0 || this.burning ? 1 : 0;
    if (this.burning) {
      // (over what the pedals set above: the fronts hold on the brake, the rears push and spin on little grip)
      this.rpm += (5600 + Math.sin(performance.now() * 0.023) * 250 - this.rpm) * Math.min(1, dt * 6);
      this.spinExtra += dt * (20 + 30 * this.burnHeat);   // ~3-8 turns a second
      for (let i = 0; i < 4; i++) {
        this.ctrl.setWheelEngineForce(i, i < 2 ? 0 : 1200);
        this.ctrl.setWheelBrake(i, i < 2 ? s.brake * 3 : 0);
        this.ctrl.setWheelFrictionSlip(i, i < 2 ? s.grip * 2 : 0.35);
      }
    }

    // Aero drag + a touch of downforce for stability.
    const lv = this.body.linvel();
    const sp = Math.hypot(lv.x, lv.y, lv.z);
    if (sp > 0.1) {
      const k = (this.dragK >= 0 ? this.dragK : s.drag) * sp * dt;
      this.body.applyImpulse({ x: -lv.x * k, y: -lv.y * k, z: -lv.z * k }, true);
      this.body.applyImpulse({ x: 0, y: -sp * sp * this.downK * dt, z: 0 }, true);
    }
    if (this.gta) this.tyreGrip(dt, !!hb, throttle);
    // drift assist (GTA-style, a key can't counter-steer by degrees): past ~30 deg of slide the car resists turning
    // further, so a held drift settles at 30-45 deg instead of going sideways and scrubbing to a stop (measured: 90
    // deg, 70 -> 25 km/h)
    if (this.gta && this.bodySlip > 0.5 && v > 4) {
      const av = this.body.angvel(), k = Math.min(0.5, (this.bodySlip - 0.5) * 2.5) * Math.min(1, dt * 12);
      this.body.setAngvel({ x: av.x, y: av.y * (1 - k), z: av.z }, true);
    }
    this.ctrl.updateVehicle(dt);
    const t = this.body.translation(), r = this.body.rotation();
    this.curPos.set(t.x, t.y, t.z); this.curRot.set(r.x, r.y, r.z, r.w);
    // local acceleration this step, low-passed (~25 Hz) so single-step contact spikes don't kick the body
    const nv = this.body.linvel();
    const a = this._v1.set((nv.x - this.stepVel.x) / dt, (nv.y - this.stepVel.y) / dt, (nv.z - this.stepVel.z) / dt).applyQuaternion(this._q1.copy(this.curRot).invert());
    this.stepVel.set(nv.x, nv.y, nv.z);
    if (a.lengthSq() < 4e4) this.accL.lerp(a, Math.min(1, dt * 25));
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
      const sq = 1 - 0.3 * this.deflate[i];
      w.scale.set(1, sq, sq); // deflated tyre: smaller round, hub sits lower with the physics radius
      w.rotateY(this.ctrl.wheelSteering(i) ?? 0);
      if (this.spins) this.spins[i].rotation.x = (this.ctrl.wheelRotation(i) ?? 0) + (i >= 2 && this.rwd ? this.spinExtra : 0);
      else w.rotateX(this.ctrl.wheelRotation(i) ?? 0);
    }
    const bodyObj = this.visual?.body ?? this.customBody;
    if (bodyObj) {
      const now = performance.now();
      const dt = this.lastSync ? Math.min(0.1, (now - this.lastSync) / 1000) : 1;
      this.lastSync = now;
      if (this.visual) {
        this.visual.setBrake(this.brakeLights > 0);
        this.visual.update?.(dt);
      } else if (this.lights.tail.length) {
        const ei = this.brakeLights > 0 ? 1.5 : 0;
        for (const m of this.lights.tail) m.emissiveIntensity = ei;
      }
      // the E46's lamps: headlights when on; tail lights dim with them, bright on the brake; reverse = bright too
      if (this.lamps.head.length) {
        for (const m of this.lamps.head) m.emissiveIntensity = this.headOn ? 1.4 : 0;
        // the tail lamps glow through their lenses (the texture's own pattern shows), not a flat red slab: the housing
        // texture lit gently, the clear lens over it tinted and brighter
        const on = this.brakeLights > 0 || this.reversing ? 1 : this.headOn ? 0.35 : 0;
        for (const m of this.lamps.tail) m.emissiveIntensity = on * (m.emissiveMap ? 0.55 : 1.3);
        for (const b of this.lamps.beams) b.intensity = this.headOn ? 38 * Math.max(0.35, nightUniforms.uNight.value) * 1.6 : 0;
      }
      // Weight transfer you can see: the body (not the wheels) rolls out of corners and dips under
      // braking / squats under throttle, from the chassis's local acceleration, on a soft spring.
      const v = this.body.linvel();
      const vel = this._v1.set(v.x, v.y, v.z);
      if (dt > 0 && dt < 0.2) {
        // Targets from measured gradients (a family hatch rolls ~5-7 deg/g; it dives ~2-4 deg/g under braking and
        // squats less under power), shown a little larger as GTA does so the weight reads from the chase camera.
        // The body is a damped spring (1.4 Hz, zeta 0.42): it leans in, overshoots slightly and settles, so letting
        // off the brake rocks the nose back up instead of easing flat.
        const acc = this.accL;
        // (the E46 firmer: a sporty saloon rolls ~3-4 deg/g, not the hatchback's 5-7)
        const kr = this.firm ? 0.55 : 1;
        const tRoll = THREE.MathUtils.clamp(acc.x * 0.0045 * kr, -0.045 * kr, 0.045 * kr);
        const tPitch = THREE.MathUtils.clamp((acc.z < 0 ? -acc.z * 0.004 : -acc.z * 0.0025) * kr, -0.03 * kr, 0.04 * kr);
        const w = 2 * Math.PI * (this.firm ? 3.0 : 2.2), z = this.firm ? 0.85 : 0.78;
        for (let k = 0, n = Math.ceil(dt / 0.008); k < n; k++) {
          const h = dt / n;
          this.rollV += (w * w * (tRoll - this.roll) - 2 * z * w * this.rollV) * h; this.roll += this.rollV * h;
          this.pitchV += (w * w * (tPitch - this.pitch) - 2 * z * w * this.pitchV) * h; this.pitch += this.pitchV * h;
        }
        bodyObj.rotation.set(this.pitch, 0, this.roll);
      }
      // Crash damage: a sudden speed change dents the body around the impact point.
      const dv = this._v2.copy(vel).sub(this.prevVel);
      const dvLen = dv.length();
      if (dvLen > 5.5 && dt < 0.2) {
        this.onCrash?.(this.root.position.clone(), dvLen);
        this.damageEngine(dvLen * dvLen * 2);   // a ~60 km/h hit: ~580 (smoking, weaker); two of them and it dies
        this.dent(dv.clone().applyQuaternion(this._q1.copy(this.root.quaternion).invert()), dvLen);
      }
      this.prevVel.copy(vel);
    }
    for (const l of LOOSE) {
      if (l.frozen) continue;
      const t = l.body.translation(), r = l.body.rotation();
      l.mesh.position.set(t.x, t.y, t.z); l.mesh.quaternion.set(r.x, r.y, r.z, r.w);
    }
  }

  /** Damage near the impact point (car-root frame) bends panels and knocks them off on a hard hit. */
  private hitPanels(impact: THREE.Vector3, strength: number) {
    const panels = this.visual?.panels;
    if (!panels) return;
    const c = new THREE.Vector3();
    for (const p of panels) {
      if (this.detached.has(p.name)) continue;
      p.geo.boundingBox!.getCenter(c); c.y += GROUND_Y;
      const d = c.distanceTo(impact);
      if (d > 1.6) continue;
      const dmg = Math.min(1, (this.panelDamage.get(p.name) ?? 0) + strength / 18 * (1 - d / 1.6));
      this.panelDamage.set(p.name, dmg);
      this.posePanel(p);
      if (dmg > PANEL_OFF && strength > PANEL_OFF_DV) this.detach(p);
    }
  }

  /** The ground under the wheels in the car-root frame (y). */
  static readonly GROUND_Y = GROUND_Y;
  /** Where a tail light is (world): side +1 left, -1 right (the lens on the shell's back, car/shape.ts TAIL). */
  tailLight(side: 1 | -1, out = new THREE.Vector3()): THREE.Vector3 {
    return this.root.localToWorld(out.set(side * 0.68, GROUND_Y + 0.97, -1.86));
  }
  private doorBaseY: number | null = null;
  /** Swing the driver's door (front left, +x) open by `a` radians (0 = shut, back to how it hung). False when it's gone. */
  openDriverDoor(a: number): boolean { return this.openDoor('doorFL', a); }
  /** Swing a door open by `a` radians (the rear edge out; 0 = shut). False when there's no such door. */
  openDoor(name: 'doorFL' | 'doorFR' | 'doorRL' | 'doorRR', a: number): boolean {
    const bd = this.bakedDoors.get(name);
    if (bd) { bd.rotation.y = bd.userData.baseY + (name.endsWith('L') ? -a : a); return true; }
    if (name !== 'doorFL') return false;
    const p = this.visual?.panels?.find((q) => q.name === 'doorFL');
    if (!p || this.detached.has('doorFL')) return false;
    if (this.doorBaseY === null) this.doorBaseY = p.pivot.rotation.y;
    p.pivot.rotation.y = this.doorBaseY - a;
    if (a <= 0) this.doorBaseY = null;
    return true;
  }
  /** The driver's door handle (world), wherever the door is swung to. */
  driverHandle(out = new THREE.Vector3()): THREE.Vector3 {
    const bd = this.bakedDoors.get('doorFL');
    if (bd) { bd.updateWorldMatrix(true, false); return bd.localToWorld(out.copy(this.handleOnDoor)); }
    const p = this.visual?.panels?.find((q) => q.name === 'doorFL');
    if (!p || this.detached.has('doorFL')) return this.root.localToWorld(out.set(0.92, GROUND_Y + 0.925, 0.12));
    // the handle sits on the door skin at (0.9, 0.925, 0.12) in the shell frame; the hinge is at (0.86, 0.65, 0.86)
    p.pivot.updateWorldMatrix(true, false);
    return p.pivot.localToWorld(out.set(0.92 - 0.86, 0.925 - 0.65, 0.12 - 0.86));
  }

  /** Test hook: set a panel's damage (0..1); hard = also let it come off past 0.8. */
  damagePanel(name: PanelName, amount: number, hard = true) {
    const p = this.visual?.panels?.find((q) => q.name === name);
    if (!p || this.detached.has(name)) return;
    this.panelDamage.set(name, THREE.MathUtils.clamp(amount, 0, 1));
    this.posePanel(p);
    if (amount > PANEL_OFF && hard) { this.root.updateMatrixWorld(true); this.detach(p); }
  }

  private posePanel(p: CarPanel) {
    const d = this.panelDamage.get(p.name) ?? 0;
    const b = d > PANEL_BEND ? Math.min(1, (d - PANEL_BEND) / (PANEL_OFF - PANEL_BEND)) : -1;
    const deg = (lo: number, hi: number) => b < 0 ? 0 : (lo + (hi - lo) * b) * Math.PI / 180;
    p.pivot.rotation.set(0, 0, 0);
    switch (p.name) {
      case 'bonnet': p.pivot.rotation.x = -deg(8, 15); break;         // front edge pops up off the hinge at the windscreen
      case 'boot': p.pivot.rotation.x = deg(6, 12); break;
      case 'bumperF': case 'bumperR': p.pivot.rotation.z = deg(10, 20); break; // the far (-x) end drops
      default: p.pivot.rotation.y = (p.name.endsWith('L') ? -1 : 1) * deg(10, 20); // rear edge swings out
    }
  }

  /** The panel comes off: a dynamic Rapier box thrown with the car's velocity. */
  private detach(p: CarPanel) {
    const scene = this.root.parent;
    if (!scene || p.name === 'boot') return;
    this.detached.add(p.name);
    const m = p.mesh;
    m.updateMatrixWorld(true);
    const geo = m.geometry.clone();
    geo.computeBoundingBox();
    const bb = geo.boundingBox!, c = bb.getCenter(new THREE.Vector3()), size = bb.getSize(new THREE.Vector3());
    geo.translate(-c.x, -c.y, -c.z); geo.computeBoundingSphere();
    const wp = c.clone().applyMatrix4(m.matrixWorld), wq = m.getWorldQuaternion(new THREE.Quaternion());
    // start a little outside the car so its own collider doesn't fire it off
    const out = wp.clone().sub(this.root.position).setY(0);
    if (out.lengthSq() > 1e-4) wp.addScaledVector(out.normalize(), 0.25);
    wp.y += 0.08;
    const lm = new THREE.Mesh(geo, m.material);
    lm.castShadow = true; lm.receiveShadow = true;
    lm.position.copy(wp); lm.quaternion.copy(wq);
    scene.add(lm);
    p.pivot.visible = false;
    const R = this.phys.R, w = this.phys.world;
    const body = w.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(wp.x, wp.y, wp.z)
      .setRotation({ x: wq.x, y: wq.y, z: wq.z, w: wq.w }).setCcdEnabled(true).setLinearDamping(0.15).setAngularDamping(0.4));
    w.createCollider(R.ColliderDesc.cuboid(Math.max(0.03, size.x / 2), Math.max(0.03, size.y / 2), Math.max(0.03, size.z / 2))
      .setMass(PANEL_MASS[p.name]).setFriction(0.7).setRestitution(0.15), body);
    const v = this.body.linvel();
    body.setLinvel({ x: v.x * 0.9 + out.x * 2, y: v.y + 1.5, z: v.z * 0.9 + out.z * 2 }, true);
    body.setAngvel({ x: (Math.random() - 0.5) * 6, y: (Math.random() - 0.5) * 6, z: (Math.random() - 0.5) * 6 }, true);
    LOOSE.push({ mesh: lm, body, frozen: false });
    let active = LOOSE.filter((l) => !l.frozen).length;
    for (const l of LOOSE) {
      if (active <= MAX_LOOSE) break;
      if (!l.frozen) { l.body.setBodyType(R.RigidBodyType.Fixed, false); l.frozen = true; active--; }
    }
    while (LOOSE.length - active > MAX_FROZEN) {
      const i = LOOSE.findIndex((l) => l.frozen);
      const [l] = LOOSE.splice(i, 1);
      w.removeRigidBody(l.body); l.mesh.removeFromParent(); l.mesh.geometry.dispose();
    }
  }

  /** Bodywork back to new: panels re-hung and straight, dents gone (parts already on the road stay there). */
  private repairBody() {
    if (!this.visual) return;
    this.panelDamage.clear(); this.detached.clear();
    for (const p of this.visual.panels ?? []) { p.pivot.visible = true; p.pivot.rotation.set(0, 0, 0); }
    this.visual.body.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh || !m.userData.ownGeo) return;
      m.geometry.dispose(); m.geometry = m.userData.origGeo; m.userData.ownGeo = false;
    });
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
      if (!m.userData.ownGeo) { m.userData.origGeo = m.geometry; m.geometry = m.geometry.clone(); m.userData.ownGeo = true; } // geometry is shared between cars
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
    this.hitPanels(impact, strength);
  }

  /** For the first-person cockpit (sim/cockpit.ts): the body that rolls and pitches on its springs, the dark inner
   *  lining and the simple cabin seen through the glass (both hidden while you sit inside), the front wheels' steer
   *  angle (rad, + = left) and the chassis's smoothed local acceleration (m/s², car frame). */
  get visualBody(): THREE.Object3D | null { return this.visual?.body ?? this.customBody; }
  get isCustomModel(): boolean { return !!this.customBody; }
  get lining(): THREE.Mesh | null { return this.visual?.lining ?? null; }
  cabin: THREE.Object3D | null = null;
  get steerAngle() { return this.steer; }
  get accel(): THREE.Vector3 { return this.accL; }
  /** Suspension length of wheel i (m), for the road under the seat. */
  suspension(i: number) { return this.ctrl.wheelSuspensionLength(i) ?? REST; }

  /** A simple cabin (seats, dashboard, steering wheel) so the tinted glass shows an interior. */
  private addInterior() {
    const g = new THREE.Group();
    g.name = 'cabin-simple';
    this.cabin = g;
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

  damageEngine(n: number) { this.engineHealth = Math.max(0, this.engineHealth - n); }

  /** Burst one tyre (0 FL, 1 FR, 2 BL, 3 BR). */
  burstTyre(i: number) { this.tyreFlat[i] = true; }

  /** Back to new: engine, tyres and bodywork (teleport / respawn). */
  repair() {
    this.repairBody();
    this.engineHealth = 1000; this.stallT = 0;
    for (let i = 0; i < 4; i++) { this.tyreFlat[i] = false; this.deflate[i] = 0; this.ctrl.setWheelRadius(i, WHEEL_RADIUS); }
  }

  /** A bullet hit the world at `point`: burst a tyre if it hit one (true), or hurt the engine if it hit the front. */
  shootAt(point: THREE.Vector3, dir: THREE.Vector3): boolean {
    const p = new THREE.Vector3(), d = dir.clone().normalize();
    for (let i = 0; i < 4; i++) {
      this.wheels[i].getWorldPosition(p);
      // the tyre has no collider: count the hit point near it, or a ray that passed through it before hitting the road
      const v = p.sub(point), t = v.dot(d);
      if (v.length() < 0.38 || (t <= 0 && t > -3 && v.addScaledVector(d, -t).length() < 0.38)) { const was = this.tyreFlat[i]; this.burstTyre(i); return !was; }
    }
    const l = this.root.worldToLocal(point.clone());
    const front = 2.05 + 0.15;
    if (Math.abs(l.x) < 1.1 && l.y > -0.2 && l.y < 1.6 && l.z > front - 1.2 && l.z < front + 0.2) this.damageEngine(25);
    return false;
  }

  /** Bonnet smoke: 0 none, 1 thin grey, 2 thick dark. */
  get smokeLevel(): number { return this.engineHealth < 100 ? 2 : this.engineHealth < 300 ? 1 : 0; }
  bonnetPoint(out: THREE.Vector3): THREE.Vector3 { return out.set(0, 1.15, 1.5).applyMatrix4(this.root.matrixWorld); }

  teleport(pos: THREE.Vector3, heading: number) {
    this.repair();
    this.body.setTranslation(pos, true);
    this.body.setRotation(quatY(heading), true);
    this.body.setLinvel({ x: 0, y: 0, z: 0 }, true);
    this.body.setAngvel({ x: 0, y: 0, z: 0 }, true);
    this.curPos.copy(pos); this.prevPos.copy(pos);
    this.curRot.copy(quatY3(heading)); this.prevRot.copy(this.curRot);
    // a teleport is not a crash: forget the old velocity (it read as a 60->0 km/h hit: dents, glass, dead engine)
    this.prevVel.set(0, 0, 0); this.stepVel.set(0, 0, 0); this.accL.set(0, 0, 0);
  }

  get upright(): boolean { return new THREE.Vector3(0, 1, 0).applyQuaternion(this.root.quaternion).y > 0.3; }

  /** Respray (a car bought at the stand): every material in the current paint colour takes the new one. */
  repaint(paint: THREE.Color) {
    const old = (this.visual?.panels?.[0]?.mesh.material as THREE.MeshStandardMaterial | undefined)?.color.clone();
    if (!old) return;
    this.root.traverse((o) => {
      const m = (o as THREE.Mesh).material;
      for (const x of Array.isArray(m) ? m : m ? [m] : []) {
        const c = (x as THREE.MeshStandardMaterial).color;
        if (c?.equals(old)) c.copy(paint);
      }
    });
  }
}

function quatY(a: number) { return { x: 0, y: Math.sin(a / 2), z: 0, w: Math.cos(a / 2) }; }
function quatY3(a: number) { return new THREE.Quaternion(0, Math.sin(a / 2), 0, Math.cos(a / 2)); }
