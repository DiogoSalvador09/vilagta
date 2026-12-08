// A drivable car: Rapier ray-cast vehicle + the procedural hatchback visual (carModel.ts). The Kenney model
// passed in is only a fallback if the procedural build fails.
import * as THREE from 'three';
import { nightUniforms } from '../world/lighting';
import { gripAt } from './surface';
import { RayCar, type RayCarTune } from './carPhysics';
import { crumple, fitHulls, keepInsideWidth, type BodyPart } from './carShell';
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

/** The E46's chassis and tyres on its own physics (sim/carPhysics.ts). Springs for ~1.5 Hz at a ~350 kg corner
 *  (k = m (2 pi f)^2), dampers at ~0.4 of critical, preloaded so the wheels hang ~12 cm below ride height before they
 *  leave the road; anti-roll bars; peak grip a little above a road tyre's (GTA-style, ~1.1 g turns); the grip curve full
 *  while the tyre rolls (< ~10 deg of slide), down to 65% fully sideways. */
const E46_TUNE: RayCarTune = {
  springLen: 0.41, maxLen: 0.42, bumpLen: 0.19,
  kF: 31000, kR: 31000, cF: 2600, cR: 2500,
  arbF: 34000, arbR: 22000,   // (GTA: 'just a simple tilt' in turns)
  muF: 2.0, muR: 2.15,
  curve: [[0, 1], [0.18, 1], [0.35, 0.92], [0.6, 0.85], [1, 0.8]],
  handF: 3500, handMu: 0.55, rcH: 0.3, pcH: 0.22,
  brakeF: 8000, brakeR: 3200,   // (GTA stops 'unbelievably fast': ~1.6 g, 100-0 ~25 m)
  roll: 0.012,
};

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
  /** The E46's own physics (sim/carPhysics.ts); ctrl is it too (same accessors). Null for the other cars. */
  private ray: RayCar | null = null;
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

    if (useModel) {
      // the E46: its own physics (carPhysics.ts), no Rapier vehicle controller (the wheels are placed on the model's hubs)
      this.ray = new RayCar(phys, this.body, E46_TUNE);
      for (const [x, z] of [[spec.track, spec.wheelbase], [-spec.track, spec.wheelbase], [spec.track, -spec.wheelbase], [-spec.track, -spec.wheelbase]]) {
        this.ray.addWheel({ x, y: CONNECT_Y, z }, WHEEL_RADIUS, z > 0, z < 0);
      }
      this.ctrl = this.ray as unknown as RAPIER.DynamicRayCastVehicleController;
    } else {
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
    }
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
  /** Real spot lights for the headlights (the test ground sets it before making the car). */
  static spotBeams = false;
  /** The headlights' brightness on the road (x the old hatchback's 38 x 1.6; 4 was too bright, Diogo 7 Dec: "it was
   *  fine before, it was just the rain glare"). The rain and its beams see them at the old 38 (lamp.userData.rainK). */
  static beamMul = 1;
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
  /** a gear change in progress (s, power off); the rear axle's slide last step (rad); seconds with no wheel down */
  private shiftT = 0;
  private prevRearSlip = 0;
  private airT = 0;
  /** keys already held at take-off (they don't count for mid-air control until let go once) */
  private airHeld = { w: false, s: false, st: false };
  private airUsed = false;
  /** seconds of drift mode left after the handbrake (traction control off) */
  private hbT = 0;
  /** Skid marks / smoke for this car come only from tyreSlide and burnHeat (sim/skids.ts), not Rapier's impulses. */
  get ownTyres() { return !!this.ray; }
  /** GTA-style tyres (tyreGrip): the E46. */
  private gta = false;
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
    const paintMeshes: THREE.Mesh[] = [];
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
        if (std.name === 'BMWphong8SG1') {
          // the window seals, the post between the door and quarter glass, the wipers: black rubber / plastic on a real
          // E46, smooth aluminium in this model. Silver, they framed every window in a bright line that read as a gap
          // between the body and the cabin (Diogo 7 Dec, "the interior being separated")
          changed = true;
          const mat = new THREE.MeshStandardMaterial({ color: 0x0b0b0b, roughness: 0.55, metalness: 0, envMapIntensity: 0.4, side: std.side });
          mat.name = std.name;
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
      if (paint && /carpaint/i.test(m.name)) paintMeshes.push(m);
    });
    // The body's inside: its painted panels are one-sided, so from outside, through the windows, the inner faces of
    // the roof and pillars weren't there and you saw the road through the gap between the body and the fitted cabin
    // (Diogo 7 Dec: "a visible separation between the car chassis and interior"). The same panels' back faces in matte
    // black (his black interior) close it: one extra draw, no shadow.
    // It's also shrunk a little toward the middle of the cabin (~3 cm in at the pillars): the shell had no thickness,
    // and a slot was left between the pillars' edges and the fitted cabin's trim that you saw straight through at an
    // angle (measured by picking the pixels: paint -> nothing -> cabin leather). Real pillars are that thick. (Pushing it
    // in along the normals instead poked it out through the hood: the model's normals aren't consistent.)
    // The mirrors are separate islands of the mesh and the only parts out past the body's sides: their shrunk copy
    // peeked out over them, so the lining leaves out every island reaching past the doors' width (body frame).
    const toBodyInv = bodyGroup.matrixWorld.clone().invert();
    const lining = new THREE.MeshStandardMaterial({ color: 0x141414, roughness: 0.92, metalness: 0, side: THREE.BackSide, envMapIntensity: 0.15 });
    lining.name = 'body-inside';
    for (const m of paintMeshes) {
      const g = m.geometry; g.computeBoundingBox();
      const bb = g.boundingBox!, c = bb.getCenter(new THREE.Vector3());
      c.y = bb.min.y + (bb.max.y - bb.min.y) * 0.72;   // the middle of the greenhouse, in the mesh's own frame
      const k = 0.963;
      const toBody = toBodyInv.clone().multiply(m.matrixWorld);
      const keep = keepInsideWidth(g, toBody, GROUND_Y).tris;
      const lg = new THREE.BufferGeometry();
      for (const name of Object.keys(g.attributes)) lg.setAttribute(name, g.attributes[name]);
      lg.setIndex(keep);
      const inside = new THREE.Mesh(lg, lining);
      inside.scale.setScalar(k); inside.position.copy(c).multiplyScalar(1 - k);
      inside.name = m.name + '-inside'; inside.castShadow = false; inside.receiveShadow = false;
      m.add(inside);
    }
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
        if (p.isMeshPhysicalMaterial && (p.transmission > 0 || p.userData.wasTransmission)) {   // (core/noTransmission.ts already zeroed it)
          // (clean: its own texture maps read as a dirty film over the windscreens, Diogo 7 Dec)
          p.map = null; p.roughnessMap = null; p.metalnessMap = null; p.normalMap = null; p.aoMap = null; p.alphaMap = null;
          p.transmission = 0; p.transparent = true; p.opacity = 0.1; p.depthWrite = false;
          if (/^BMWphong(4|11)SG1$/.test(p.name)) this.glass.push(m);   // the windows (hidden from inside: cockpit)
          p.color.set(0x0a0d10); p.roughness = 0.03; p.metalness = 0; p.clearcoat = 0; p.needsUpdate = true;
        }
      }
    });
    this.splitLamps(bodyGroup);
    // the E46 drives its rear wheels; the real 328i's drivetrain, 1,395 kg (E46 coupe) with the centre of mass ~0.5 m up,
    // drag 0.5 x 1.2 x Cd 0.29 x 2.0 m^2 = 0.35 v^2 (+ a little for the tyres), no fake downforce, no linear damping
    // (a second drag that capped it at ~160)
    this.rwd = true; this.firm = true; this.gta = true;
    this.drive6 = DRIVE_E46; this.dragK = 0.36; this.downK = 0;
    this.body.setLinearDamping(0); this.body.setAngularDamping(0.1);
    // (mass, centre of mass and inertia: on the hitbox, buildShell. Careful, they're in the COLLIDER's frame: given in the
    // old box's frame (0.95 m up) the 0.25 / 0.42 put the centre of mass at roof height, the root of the 'terrible'
    // handling, measured 7 Dec)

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
    // the ride height: the mounts where the springs rest under the car's weight (a quarter each) put the road at the
    // model's own tyres (GROUND_Y), 1.2 cm lower for the 328i Sport's springs
    if (this.ray) for (let i = 0; i < 4; i++) {
      const c = this.ctrl.wheelChassisConnectionPointCs(i)!;
      this.ctrl.setWheelChassisConnectionPointCs(i, { x: c.x, y: GROUND_Y + 0.012 + this.ray.restLen(1395 * 9.81 / 4, i < 2) + WHEEL_RADIUS, z: c.z });
    }
    // the hitbox from the car's own shape (sim/carShell.ts): the paint and the windows, in the body's frame
    const toB = (m: THREE.Mesh): BodyPart => ({ mesh: m, toBody: bodyGroup.matrixWorld.clone().invert().multiply(m.matrixWorld) });
    bodyGroup.updateMatrixWorld(true);
    this.shellPaint = paintMeshes.map(toB);
    this.shellGlass = this.glass.filter((m) => ([] as THREE.Material[]).concat(m.material).some((mt) => mt.name === 'BMWphong4SG1')).map(toB);
    this.buildShell();
  }

  /** The hardest thing the E46 touched lately: where (body frame), the push's direction into the car, and when. */
  private lastHit = { p: new THREE.Vector3(), n: new THREE.Vector3(), imp: 0, t: -1 };
  /** Read the hull's contacts from the last physics step and keep the hardest (Rapier's own contact points and
   *  impulses: the dent goes where it really hit, not at a guess from the speed change). */
  private sampleHit() {
    const w = this.phys.world, t = this.body.translation(), r = this.body.rotation();
    const qi = new THREE.Quaternion(r.x, r.y, r.z, r.w).invert();
    const now = performance.now(), h = this.lastHit;
    if (h.t >= 0 && now - h.t > 300) { h.t = -1; h.imp = 0; }
    for (const c of this.shellCols) {
      w.contactPairsWith(c, (o) => {
        if (o.parent()?.handle === this.body.handle) return;
        w.contactPair(c, o, (m, flipped) => {
          let imp = 0; for (let i = 0; i < m.numContacts(); i++) imp += m.contactImpulse(i);
          const ns = m.numSolverContacts();
          if (ns === 0 || imp <= h.imp) return;
          const p = new THREE.Vector3();
          for (let i = 0; i < ns; i++) { const q = m.solverContactPoint(i)!; p.x += q.x / ns; p.y += q.y / ns; p.z += q.z / ns; }
          const nn = m.normal();   // from the manifold's first collider to its second
          const into = new THREE.Vector3(nn.x, nn.y, nn.z).multiplyScalar(flipped ? 1 : -1);
          h.p.set(p.x - t.x, p.y - t.y, p.z - t.z).applyQuaternion(qi);
          h.n.copy(into).applyQuaternion(qi).normalize();
          h.imp = imp; h.t = now;
        });
      });
    }
  }
  /** A crash's dent on the E46 where it hit (carShell.ts crumple): deeper for a harder hit (~3 cm at 20 km/h, ~15 at
   *  55, up to 30), the nose and tail crumple more than the doors and roof; the hitbox rebuilt from the bent body. */
  private crumpleAt(dv: number) {
    const h = this.lastHit, body = this.customBody;
    if (!body || h.t < 0) return;
    if (h.n.y > 0.7) return;   // pushed up from below: the road (a landing), not a crash
    const N = h.n.clone();
    const k = Math.abs(N.z) > 0.7 ? 1 : Math.abs(N.y) > 0.7 ? 0.6 : 0.7;
    const depth = Math.min(0.3, 0.0019 * dv ** 1.6) * k, radius = Math.min(1.0, 0.45 + 0.022 * dv);
    body.updateMatrixWorld(true);
    const inv = body.matrixWorld.clone().invert(), parts: BodyPart[] = [];
    body.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh || (m as THREE.SkinnedMesh).isSkinnedMesh || (m as unknown as { isInstancedMesh?: boolean }).isInstancedMesh) return;
      parts.push({ mesh: m, toBody: inv.clone().multiply(m.matrixWorld) });
    });
    crumple(parts, h.p, N, depth, radius);
    if (depth > 0.035) this.buildShell();
    h.t = -1; h.imp = 0;
  }

  /** The E46's hitbox parts (paint, windows) and colliders (a hull per 0.4 m slice; carShell.ts). */
  private shellPaint: BodyPart[] = [];
  private shellGlass: BodyPart[] = [];
  private shellCols: RAPIER.Collider[] = [];
  /** (Re)build the hulls from the body as it is now (new, or bent by a crash) and put the car's mass on them. */
  private buildShell() {
    if (!this.shellPaint.length) return;
    const R = this.phys.R, w = this.phys.world;
    const descs = fitHulls(this.shellPaint, this.shellGlass, GROUND_Y, GROUND_Y + 0.22).map((h) => R.ColliderDesc.convexHull(h)).filter((d): d is RAPIER.ColliderDesc => !!d);
    if (!descs.length) { console.warn('car hull failed'); return; }
    // (the first time, the old box goes too)
    while (this.body.numColliders() > 0) w.removeCollider(this.body.collider(0), false);
    this.shellCols = [];
    // the car's mass, centre of mass (~0.5 m up, in the collider's frame = the body's: hulls sit at the body's origin)
    // and inertia on the first slice; the rest weigh nothing
    const k = 1395 / this.spec.mass;
    descs.forEach((d, i) => {
      if (i === 0) d.setMassProperties(1395, { x: 0, y: 0.48, z: 0.05 }, { x: 1800 * k, y: 2050 * k, z: 480 * k }, { x: 0, y: 0, z: 0, w: 1 });
      else d.setDensity(0);
      d.setFriction(0.3).setRestitution(0.1);
      this.shellCols.push(w.createCollider(d, this.body));
    });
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
    if (this.ray) { this.driveRay(inp, dt); return; }
    const s = this.spec;
    this.prevPos.copy(this.curPos); this.prevRot.copy(this.curRot);
    this.speed = this.ctrl.currentVehicleSpeed();
    const v = Math.abs(this.speed);
    // Steering: lock shrinks with speed, eased in quickly; the inner wheel turns more (Ackermann).
    // steer > 0 turns left (A), so the left wheel (index 0, +x) is the inner one.
    const maxSteer = (34.5 * Math.PI / 180) / (1 + v * 0.045);
    this.steer += (inp.steer * maxSteer - this.steer) * Math.min(1, dt * 6);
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
    this.ctrl.updateVehicle(dt);
    const t = this.body.translation(), r = this.body.rotation();
    this.curPos.set(t.x, t.y, t.z); this.curRot.set(r.x, r.y, r.z, r.w);
    // local acceleration this step, low-passed (~25 Hz) so single-step contact spikes don't kick the body
    const nv = this.body.linvel();
    const a = this._v1.set((nv.x - this.stepVel.x) / dt, (nv.y - this.stepVel.y) / dt, (nv.z - this.stepVel.z) / dt).applyQuaternion(this._q1.copy(this.curRot).invert());
    this.stepVel.set(nv.x, nv.y, nv.z);
    if (a.lengthSq() < 4e4) this.accL.lerp(a, Math.min(1, dt * 25));
  }

  /**
   * The E46 on its own physics (sim/carPhysics.ts). The keyboard's steer is GTA-style: full lock shrinks with speed to
   * about what the front tyres can turn (wheelbase x grip / v^2, plus their working slide), so a held key turns as
   * hard as the grip allows instead of scrubbing the fronts sideways; it eases in over ~0.25 s. In a slide (past ~17
   * deg, e.g. after the handbrake) the full lock is there to counter-steer. The rest is the 328i: its drivetrain
   * through the rears, brakes 60 / 40, the handbrake locking the rears, W + S at a standstill a burnout.
   */
  private driveRay(inp: DriveInput, dt: number) {
    const ray = this.ray!, D = this.drive6, T = ray.tune;
    this.prevPos.copy(this.curPos); this.prevRot.copy(this.curRot);
    this.speed = ray.currentVehicleSpeed();
    // the car's speed over the road (not just along its nose: sideways in a drift that's ~0, and the slide read 0 deg)
    const lv = this.body.linvel(), rq = this.body.rotation();
    const v = Math.hypot(lv.x, lv.z);
    // the slide angle (velocity vs heading)
    const loc = this._v2.set(lv.x, 0, lv.z).applyQuaternion(this._q1.set(rq.x, rq.y, rq.z, rq.w).invert());
    this.bodySlip = v > 3 ? Math.abs(Math.atan2(loc.x, Math.abs(loc.z))) : 0;
    this.sampleHit();
    // ---- GTA's flip: on its side or roof, nearly stopped, A / D rolls it over (about its length, toward that side) ----
    const qNow = new THREE.Quaternion(rq.x, rq.y, rq.z, rq.w);
    if (new THREE.Vector3(0, 1, 0).applyQuaternion(qNow).y < 0.5 && v < 4 && inp.steer !== 0) {
      const fw = new THREE.Vector3(0, 0, 1).applyQuaternion(qNow), av = this.body.angvel();
      const cur = av.x * fw.x + av.y * fw.y + av.z * fw.z, want = -inp.steer * 2.6;   // (A: the top goes left on screen)
      const j = (want - cur) * this.body.principalInertia().z * Math.min(1, dt * 5);
      this.body.applyTorqueImpulse({ x: fw.x * j, y: fw.y * j, z: fw.z * j }, true);
    }
    // ---- steering ----
    const LOCK = 40 * Math.PI / 180;
    const gripLock = 2.73 * T.muF * 9.81 / Math.max(1, v * v) + 0.19;
    const lv2 = this.body.linvel(), r2 = this.body.rotation();
    const l2 = this._v1.set(lv2.x, 0, lv2.z).applyQuaternion(this._q1.set(r2.x, r2.y, r2.z, r2.w).invert());
    const slipSigned = v > 3 ? Math.atan2(l2.x, Math.abs(l2.z)) : 0;
    // full lock only to counter-steer a slide (the key toward where the car is going); held into the slide it
    // yanked the car fully sideways (measured: 140 deg/s under the handbrake)
    const counter = this.bodySlip > 0.3 && inp.steer * slipSigned > 0;
    // (with the handbrake, more lock: GTA's handbrake turns whip round; a 180 from 50 km/h stalled at 145 deg)
    const maxSteer = counter ? LOCK : Math.min(LOCK, gripLock * (inp.handbrake ? 1.3 : 1));
    const target = inp.steer * maxSteer;
    // ~0.25 s to full lock; a counter-steer swings over faster (a driver flicks the wheel to catch a slide), and
    // easing off or letting go comes back fast too (a real wheel spins back through the hands as a slide ends: held
    // at 33 deg after the slide was over, it snapped the car the other way, measured)
    const easing = Math.abs(target) < Math.abs(this.steer) - 1e-3 || target * this.steer < 0;
    const rate = (counter || easing ? 7 : 3.2) * dt;
    this.steer += THREE.MathUtils.clamp(target - this.steer, -rate, rate);
    const inner = this.steer * 1.08, outer = this.steer * 0.92;   // Ackermann: the inside wheel turns more
    ray.setWheelSteering(0, this.steer > 0 ? inner : outer);
    ray.setWheelSteering(1, this.steer > 0 ? outer : inner);
    // ---- flat tyres ----
    for (let i = 0; i < 4; i++) {
      if (!this.tyreFlat[i] || this.deflate[i] >= 1) continue;
      this.deflate[i] = Math.min(1, this.deflate[i] + dt / 0.4);
      ray.setWheelRadius(i, WHEEL_RADIUS * (1 - 0.3 * this.deflate[i]));
    }
    // ---- engine health: stalls below 100, dead at 0 ----
    let engineOn = this.engineHealth > 0;
    if (this.engineHealth < 100 && engineOn) {
      if (this.stallT > 0) { this.stallT -= dt; engineOn = false; }
      else if ((this.stallCd -= dt) <= 0) { this.stallT = 0.5; this.stallCd = 2.5 + Math.random() * 3; }
    }
    // ---- pedals: W drives (brakes while rolling back); S brakes, then reverses once stopped; W + S stopped = burnout ----
    const wasBurning = this.burning;
    this.burning = engineOn && inp.throttle > 0 && inp.brake > 0 && v < 2.5;
    if (wasBurning && !this.burning && inp.throttle > 0) this.launchT = 0.6;
    this.launchT = Math.max(0, this.launchT - dt);
    let throttle = 0, brake = 0;
    // W brakes only when the car is really rolling backwards (sideways in a drift its nose speed dips below 0: W was
    // braking mid-drift, measured, and scrubbed the speed off)
    const backwards = loc.z < -0.5 && Math.abs(loc.z) > Math.abs(loc.x);
    if (inp.throttle > 0) { if (backwards) brake = inp.throttle; else throttle = inp.throttle; }
    if (inp.brake > 0 && !this.burning) { if (this.speed > 0.5) brake = Math.max(brake, inp.brake); else throttle = -0.6 * inp.brake; }
    if (!engineOn) throttle = 0;
    // ---- gearbox + torque curve -> the rear wheels ----
    // the revs follow the rear wheels (spinning in a drift or a burnout, they rev up); the gear holds while the car
    // slides (it hunted up and down as the speed along the car's nose dropped in a drift: the odd sound)
    const rw = ray.wheels;
    const rearWs = (Math.abs(rw[2].ws) + Math.abs(rw[3].ws)) / 2;
    const wheelRpm = Math.max(v, rearWs) / (2 * Math.PI * WHEEL_RADIUS) * 60;
    const sliding = rw[2].sliding || rw[3].sliding || this.bodySlip > 0.2;
    let g = this.gear;
    if (throttle < 0) g = 1;
    else if (!sliding && g < D.ratios.length && wheelRpm * D.ratios[g - 1] * D.final > D.up) g++;
    else if (!sliding && g > 1 && wheelRpm * D.ratios[g - 2] * D.final < D.down) g--;
    // a gear change takes a moment with the power off (GTA: the Sentinel's clutch rate 2.1 -> ~0.4 s; the shift you hear)
    if (g !== this.gear && throttle >= 0) this.shiftT = g > this.gear ? 0.2 : 0.12;
    this.shiftT = Math.max(0, this.shiftT - dt);
    this.gear = g;
    // clutch in (handbrake): the engine revs free on the throttle
    const clutchIn = inp.handbrake;
    const rpmTarget = clutchIn ? D.idle + Math.abs(throttle) * 4200 : Math.max(D.idle, wheelRpm * D.ratios[g - 1] * D.final) + (wheelRpm * D.ratios[g - 1] * D.final < 2200 ? Math.abs(throttle) * 600 : 0);
    this.rpm += (rpmTarget - this.rpm) * Math.min(1, dt * 12);
    const weak = this.engineHealth < 400 ? 0.5 + this.engineHealth / 800 : 1;
    const thr = this.burning ? 1 : throttle;
    // rev limiter (6,900), and a burnout held around 5,500 like a driver feathering it
    const cut = this.rpm > 6900 || (this.burning && this.rpm > 5500);
    const force = cut || this.shiftT > 0 ? 0 : thr * torqueAt(this.rpm, D.torque) * D.eff * weak * D.ratios[g - 1] * D.final / WHEEL_RADIUS;
    // the rear wheels' inertia: the wheel + brake (~1.2 kg m^2) and, clutch out, the engine's share through the gearbox
    const inertia = 1.2 + (clutchIn ? 0 : 0.15 * (D.ratios[g - 1] * D.final) ** 2 / 2);
    rw[2].inertia = inertia; rw[3].inertia = inertia;
    // (the handbrake dips the clutch, as drivers do: the engine pushing the rears kept them from locking, no drift)
    for (let i = 0; i < 4; i++) ray.setWheelEngineForce(i, i >= 2 && !inp.handbrake ? force / 2 : 0);
    // ---- brakes (0..1 of each wheel's maximum), engine braking off the throttle, the handbrake, the burnout ----
    const coast = throttle === 0 && brake === 0 && v > 1 ? 0.06 : 0;
    for (let i = 0; i < 4; i++) ray.setWheelBrake(i, this.burning ? (i < 2 ? 1 : 0) : brake + (i >= 2 ? coast : 0));
    ray.handbrake = inp.handbrake && !this.burning;
    // traction control off in a burnout and for 2 s after the handbrake (a drift is held on the throttle: the rears
    // have to be allowed to spin)
    // (only a handbrake pulled while moving: a parked car's handbrake put the first 2 s after getting in in drift mode)
    this.hbT = inp.handbrake && v > 3 ? 2 : this.bodySlip > 0.25 && this.hbT > 0 ? Math.max(this.hbT, 0.5) : Math.max(0, this.hbT - dt);
    ray.tc = !this.burning && this.hbT <= 0;
    // drift mode on the throttle: the rears, while sliding sideways, keep less grip (GTA lets them stay loose; a real
    // 328i would need a clutch kick, its ~2.5 kN a wheel can't break ~6 kN of grip). A tyre property only: it never
    // steers or turns the car for you. Lift off and they hook up again.
    // and the throttle feathered as a driver's foot would (a key is only on / off): up to ~25 deg of slide the rears
    // stay loose and spin, past ~35 deg they get their grip back (wheelspin capped near road speed), so the drift
    // settles instead of swapping ends. Measured: without it a 0.2 s tap barely slid (19 deg), 0.25 s spun round.
    const loose = THREE.MathUtils.smoothstep(this.bodySlip, 0.08, 0.25) * (1 - THREE.MathUtils.smoothstep(this.bodySlip, 0.42, 0.65));
    // (0.35 -> 0.2 and 1.4 -> 1.25: a 0.35 s kick on the throttle went to 65 deg, GTA's handbrake slides hold ~30-45; QA 7 Dec)
    ray.rearSlideGrip = this.hbT > 0 ? 1 - 0.2 * Math.max(0, throttle) * loose : 1;
    ray.spinCap = this.hbT > 0 ? 1.03 + 0.22 * loose : 0;
    // GTA's low-speed traction loss (fLowSpeedTractionLossMult 1.2 on the Sentinel): floored from a standstill the rears
    // spin up a little and smoke, gripping fully by ~16 km/h
    const launch = throttle > 0.9 && v < 4.5 && !this.burning && this.hbT <= 0;
    ray.rearGripMul = launch ? 0.3 + 0.7 * THREE.MathUtils.smoothstep(v, 0, 4.5) : 1;
    if (launch) ray.tc = false;
    // ---- surface grip under each wheel (rain, dirt) ----
    let gm = 0;
    for (let i = 0; i < 4; i++) {
      const p = this.tyreContact(i, this._v1);
      const m = gripAt(p.x, p.z) * (this.tyreFlat[i] ? 1 - 0.65 * this.deflate[i] : 1);
      ray.surface[i] = m; gm += m / 4;
    }
    this.gripMul = gm;
    this.brakeLights = brake > 0 || this.burning ? 1 : 0;
    // ---- air drag (0.36 v^2) ----
    const sp = Math.hypot(lv.x, lv.y, lv.z);
    if (sp > 0.1) {
      const k = this.dragK * sp * dt;
      this.body.applyImpulse({ x: -lv.x * k, y: -lv.y * k, z: -lv.z * k }, true);
    }
    // ---- GTA's "never out of control" in normal driving: a pull against oversteer (its traction spring,
    // fTractionSpringDeltaMax) once the rear axle slides past ~6 deg (a normal hard turn: ~1 deg). It never steers,
    // and it's off after the handbrake (a drift is yours). Measured: braking hard in a full-lock turn at 80 slid
    // 27-33 deg without it.
    const air = ray.wheels.every((w) => !w.contact);
    if (!air && this.hbT <= 0 && !inp.handbrake && v > 6) {
      // the rear axle's own slide: ~1 deg in a normal turn even at the limit (the fronts do the work), 27 deg when
      // braking in a full-lock turn at 80 (measured, tools/car-metrics.mjs rslip)
      const r = this.body.angvel().y, b = 1.31, lvS = this.body.linvel(), rqS = this.body.rotation();
      // (its own copy of the car-frame velocity: the shared scratch vectors get reused on the way here)
      const lc = new THREE.Vector3(lvS.x, 0, lvS.z).applyQuaternion(new THREE.Quaternion(rqS.x, rqS.y, rqS.z, rqS.w).invert());
      const aR = Math.atan2(lc.x - r * b, Math.max(1, Math.abs(lc.z)));
      const dA = (aR - this.prevRearSlip) / dt;
      const ex = Math.sign(aR) * Math.max(0, Math.abs(aR) - 0.1);
      if (ex !== 0) {
        const tau = THREE.MathUtils.clamp(16 * ex + (dA * ex > 0 ? 0.8 * dA : 0), -10, 10) * this.body.principalInertia().y;
        this.body.applyTorqueImpulse({ x: 0, y: tau * dt, z: 0 }, true);
      }
      this.prevRearSlip = aR;
    } else this.prevRearSlip = 0;
    // ---- downforce: GTA's 0.035 g a wheel at top speed, growing with the square of the speed ----
    if (!air && v > 5) { const f = 0.14 * this.body.mass() * 9.81 * (v / 62) ** 2 * dt; this.body.applyImpulse({ x: 0, y: -f, z: 0 }, true); }
    // ---- mid-air control (GTA): W / S tip the nose down / up, A / D roll, after 0.3 s with no wheel on the ground (a hop
    // never twists the car); gentle rates, and it settles when you let go (0.5 s of D rolled it onto its side, filmed) ----
    // Only keys pressed AFTER take-off count: W held through a jump is still the throttle (held, it pitched the nose down
    // into the landing: the ramp jumps ended in crashes, measured), and A / D held from a turn don't roll the car.
    if (!air) { this.airT = 0; this.airUsed = false; this.airHeld = { w: inp.throttle > 0, s: inp.brake > 0, st: inp.steer !== 0 }; }
    else {
      this.airT += dt;
      if (inp.throttle <= 0) this.airHeld.w = false;
      if (inp.brake <= 0) this.airHeld.s = false;
      if (inp.steer === 0) this.airHeld.st = false;
    }
    if (this.airT > 0.3) {
      const aw = this.airHeld.w ? 0 : inp.throttle, as = this.airHeld.s ? 0 : inp.brake, ast = this.airHeld.st ? 0 : inp.steer;
      // (the settle after a key only once you've used one: untouched, the car flies off the ramp as it would)
      if (aw > 0 || as > 0 || ast !== 0) this.airUsed = true;
      const q = new THREE.Quaternion(rq.x, rq.y, rq.z, rq.w), av = this.body.angvel(), I = this.body.principalInertia();
      const side = new THREE.Vector3(1, 0, 0).applyQuaternion(q), fw = new THREE.Vector3(0, 0, 1).applyQuaternion(q);
      const pitchNow = av.x * side.x + av.y * side.y + av.z * side.z, rollNow = av.x * fw.x + av.y * fw.y + av.z * fw.z;
      const k = Math.min(1, dt * 4);
      // (each axis eases to the rate the key asks, or settles when let go: it kept spinning after the key, 143 deg)
      if (this.airUsed) {
        const pj = ((aw - as) * 1.1 - pitchNow) * I.x * (aw > 0 || as > 0 ? k : k * 0.8);
        this.body.applyTorqueImpulse({ x: side.x * pj, y: side.y * pj, z: side.z * pj }, true);
        const rj = (-ast * 0.9 - rollNow) * I.z * (ast !== 0 ? k : k * 0.8);
        this.body.applyTorqueImpulse({ x: fw.x * rj, y: fw.y * rj, z: fw.z * rj }, true);
      }
    }
    ray.step(dt);
    // ---- what the rest of the game reads: tyre slide (skid marks), burnout heat (smoke), the wheels' extra spin ----
    let spin = false;
    for (let i = 0; i < 4; i++) { this.tyreSlide[i] = ray.wheels[i].slideV; if (i >= 2 && ray.wheels[i].spinning) spin = true; }
    this.burnHeat = THREE.MathUtils.clamp(this.burnHeat + (this.burning || (spin && v < 15) ? dt / 1.2 : -dt / 0.5), 0, 1);
    const t = this.body.translation(), r = this.body.rotation();
    this.curPos.set(t.x, t.y, t.z); this.curRot.set(r.x, r.y, r.z, r.w);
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
        for (const b of this.lamps.beams) { b.intensity = this.headOn ? 38 * Math.max(0.35, nightUniforms.uNight.value) * 1.6 * Car.beamMul : 0; b.userData.rainK = 1 / (1.6 * Car.beamMul); }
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
        const kr = this.firm ? 0.3 : 1;   // (E46: GTA's light tilt, not a sway)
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
      if (this.ray) this.sampleHit();   // (the last physics step's contacts: a hit in a frame's last step is read here)
      if (dvLen > 5.5 && dt < 0.2) {
        this.onCrash?.(this.root.position.clone(), dvLen);
        this.damageEngine(dvLen * dvLen * 2);   // a ~60 km/h hit: ~580 (smoking, weaker); two of them and it dies
        if (this.ray) this.crumpleAt(dvLen);
        else this.dent(dv.clone().applyQuaternion(this._q1.copy(this.root.quaternion).invert()), dvLen);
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
    if (this.customBody) {   // the E46: every bent mesh back to its original, the hitbox from the straight body
      this.customBody.traverse((o) => {
        const m = o as THREE.Mesh;
        if (!m.isMesh || !m.userData.ownGeo) return;
        m.geometry.dispose(); m.geometry = m.userData.origGeo; m.userData.ownGeo = false;
      });
      this.buildShell();
      return;
    }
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
