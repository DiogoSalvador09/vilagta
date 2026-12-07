// Chase camera: trails the car, swings into turns, pulls back with speed, never clips into walls.
// CockpitCam: the first-person view from the driver's seat (Z in a car; sim/cockpit.ts builds the cabin).
import * as THREE from 'three';
import type { Physics } from './physics';

/** What the cockpit camera reads from the car each frame. */
export interface CockpitCarState {
  /** The chassis (physics) and the sprung body (its roll / pitch on the springs), both world-placed. */
  chassis: THREE.Object3D; body: THREE.Object3D;
  /** Front wheels' steer angle (rad, + = left), signed speed (m/s), local acceleration (m/s², car frame). */
  steer: number; speed: number; acc: THREE.Vector3;
  /** Mean suspension length (m): its changes are the road under the seat. */
  susp: number;
}

const _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _e = new THREE.Euler(0, 0, 0, 'YXZ'), _v = new THREE.Vector3();
/**
 * First person in the driver's seat. The eye rides in the car's frame; the head sits on a soft spring (2 Hz) pushed by
 * the car's own acceleration, so braking nods it forward, a hard launch presses it back, corners lean it out and the
 * road comes up through the seat; the head keeps most of the horizon level as the body rolls (a real neck does).
 * Mouse look ±120° / -50..+35°, back to the road after a moment; the view leans a little into the turn; C looks back
 * over the right shoulder (Portugal: left-hand drive).
 */
export class CockpitCam {
  private yaw = 0; private pitch = 0; private idle = 10;
  private head = new THREE.Vector3(); private headV = new THREE.Vector3();
  private steerLook = 0; private back = 0; private t = 0;
  private suspPrev = -1; private bumpV = 0; private bump = 0;
  constructor(readonly camera: THREE.PerspectiveCamera) {}
  reset() { this.yaw = this.pitch = 0; this.idle = 10; this.head.set(0, 0, 0); this.headV.set(0, 0, 0); this.steerLook = 0; this.back = 0; this.suspPrev = -1; this.bump = this.bumpV = 0; }
  look(dx: number, dy: number) {
    if (dx === 0 && dy === 0) return;
    this.yaw = THREE.MathUtils.clamp(this.yaw - dx * 0.0032, -2.1, 2.1);
    this.pitch = THREE.MathUtils.clamp(this.pitch - dy * 0.0026, -0.87, 0.6);
    this.idle = 0;
  }
  /** The free look alone (the helmet view on the bike), back to straight ahead after a moment. */
  view(dt = 1 / 60) {
    this.idle += dt;
    if (this.idle > 1.4) { const k = 1 - Math.exp(-3 * dt); this.yaw += (0 - this.yaw) * k; this.pitch += (0 - this.pitch) * k; }
    return { yaw: this.yaw, pitch: this.pitch };
  }
  /** `eye` in the body's frame (car root frame, ground at Car.GROUND_Y). */
  update(car: CockpitCarState, eye: THREE.Vector3, dt: number, lookBack: boolean) {
    const cam = this.camera;
    this.t += dt;
    const h = Math.min(dt, 0.05);
    // ---- the head on its neck: a damped spring (2.1 Hz, zeta 0.55) driven by the cabin's acceleration ----
    const a = car.acc;
    // braking (a.z < 0) throws the head forward (+z), a corner to the left (a.x > 0) leans it right (-x)
    const want = _v.set(THREE.MathUtils.clamp(-a.x * 0.0042, -0.055, 0.055), THREE.MathUtils.clamp(-a.y * 0.0016, -0.02, 0.02), THREE.MathUtils.clamp(-a.z * 0.0058, -0.045, 0.06));
    // the road through the seat: suspension travel speed kicks the head (bumps, kerbs), settled by the same spring
    const s = car.susp;
    if (this.suspPrev >= 0 && h > 0) { const sv = (s - this.suspPrev) / h; this.bumpV += THREE.MathUtils.clamp(sv, -3, 3) * 0.02; }
    this.suspPrev = s;
    const w = 2 * Math.PI * 2.1, z = 0.55;
    for (let k = 0, n = Math.max(1, Math.ceil(h / 0.008)); k < n; k++) {
      const st = h / n;
      this.headV.x += (w * w * (want.x - this.head.x) - 2 * z * w * this.headV.x) * st;
      this.headV.y += (w * w * (want.y - this.head.y) - 2 * z * w * this.headV.y) * st;
      this.headV.z += (w * w * (want.z - this.head.z) - 2 * z * w * this.headV.z) * st;
      this.head.addScaledVector(this.headV, st);
      // the bump: a quicker, well-damped bob (4 Hz)
      const wb = 2 * Math.PI * 4;
      this.bumpV += (-wb * wb * this.bump - 2 * 0.6 * wb * this.bumpV) * st; this.bump += this.bumpV * st;
    }
    this.bump = THREE.MathUtils.clamp(this.bump, -0.03, 0.03);
    // ---- where the eyes look ----
    this.idle += dt;
    if (this.idle > 1.4 && !lookBack) {
      const k = 1 - Math.exp(-3 * dt);
      this.yaw += (0 - this.yaw) * k; this.pitch += (0 - this.pitch) * k;
    }
    const kmh = Math.abs(car.speed) * 3.6;
    this.steerLook += (car.steer * 0.42 * Math.min(1, kmh / 25) - this.steerLook) * (1 - Math.exp(-4 * dt));
    this.back += ((lookBack ? 1 : 0) - this.back) * (1 - Math.exp(-11 * dt));
    const bk = this.back * this.back * (3 - 2 * this.back);
    const yaw = THREE.MathUtils.lerp(this.yaw + this.steerLook, -2.55, bk), pitch = THREE.MathUtils.lerp(this.pitch, -0.12, bk);
    // ---- the eye, in the sprung body's frame: the head offset, and turned round the shoulder to look back ----
    const e = _v.copy(eye).add(this.head);
    e.y += this.bump;
    e.x -= 0.11 * bk; e.y += 0.03 * bk; e.z -= 0.04 * bk;
    // a faint road buzz at speed (not a shake)
    const buzz = Math.min(1, kmh / 90) * 0.0005;
    e.y += Math.sin(this.t * 71) * buzz + Math.sin(this.t * 43 + 1.3) * buzz;
    car.body.updateWorldMatrix(true, false);
    cam.position.copy(e).applyMatrix4(car.body.matrixWorld);
    // the head keeps the horizon: the chassis's heading and slope, ~35% of the body's spring roll / pitch on top
    const bq = car.body.getWorldQuaternion(_q), cq = car.chassis.getWorldQuaternion(_q2);
    cq.slerp(bq, 0.35);
    // (the camera looks down its -z: yaw + PI faces the car's +z; braking nods the view down, a corner tilts it out)
    _e.set(pitch - this.tilt - this.head.z * 1.2, yaw + Math.PI, this.head.x * 0.6);
    cam.quaternion.copy(cq).multiply(new THREE.Quaternion().setFromEuler(_e));
    // its own lens (the chase camera keeps running underneath, so leaving first person picks up where it is): `lens`
    // (DEFINIÇÕES › Campo de visão (1.ª pessoa)), a little wider with speed
    this.fov += (this.lens + Math.min(6, kmh / 30) - this.fov) * Math.min(1, dt * 3);
    if (Math.abs(cam.fov - this.fov) > 0.01) { cam.fov = this.fov; cam.updateProjectionMatrix(); }
  }
  private fov = 68;
  /** The resting lens (vertical degrees), and how far the resting view looks down (rad). */
  lens = 68;
  tilt = 0;
}

// View 0 is the default (the reference chase framing): low and fairly close, the car filling the lower middle,
// a ~54 deg lens that only opens a little with speed. The wheel zooms the chase views in and out.
const VIEWS = [
  // (matched to GTA V's chase cam, 7 Dec: measured on LM670's Sentinel XS footage at ~55 km/h, the car's roof at 52%
  // and its rear tyres at 82% of the screen's height, the horizon at 46%: the camera ~1.7 m up, tilted ~2.7 deg down;
  // ours was 2.0 m up looking 6 deg down, the horizon at 40%)
  { dist: 5.0, height: 1.8, look: 1.22, fov: 54 },
  { dist: 10.5, height: 3.6, look: 1.4, fov: 60 },
  { dist: 0.15, height: 1.32, look: 1.3, fov: 72 }, // bonnet
];

export class ChaseCam {
  view = 0;
  private yaw = 0;
  private pos = new THREE.Vector3();
  private initialised = false;
  // GTA-style free look: mouse orbits around the target; recentres behind it after a pause.
  private orbitYaw = 0;
  private orbitPitch = 0.12;
  private idle = 10;
  /** Impact shake (0..1, squared for the amplitude, decays ~1.5/s), the car's smoothed ground velocity (for the
   *  slide swing) and the smoothed height the camera follows (bumps and kerbs don't jolt the view). */
  private trauma = 0;
  private tPrev = new THREE.Vector3();
  private vel = new THREE.Vector3();
  private ySm = 0;
  private t = 0;
  /** A hit: `k` = speed change in m/s (5 = a knock, 15+ = a big crash). */
  shake(k: number) { this.trauma = Math.min(1, this.trauma + THREE.MathUtils.clamp((k - 3) / 14, 0, 1)); }

  /** Feed raw mouse movement (pixels) each frame. */
  look(dx: number, dy: number) {
    if (dx === 0 && dy === 0) return;
    this.orbitYaw -= dx * 0.0035;
    this.orbitPitch = THREE.MathUtils.clamp(this.orbitPitch + dy * 0.0025, -0.35, 1.1);
    this.idle = 0;
  }

  constructor(readonly camera: THREE.PerspectiveCamera, private phys: Physics) {}

  nextView() { this.view = (this.view + 1) % VIEWS.length; }
  /** Mouse wheel: close / standard / far, the same three steps as the bike (each notch moves one, round the ring). */
  private zoom = 1;
  private zoomStep = 1;
  private thrE = 0;
  zoomBy(wheel: number) { if (wheel) this.zoomStep = (this.zoomStep + (wheel > 0 ? 1 : 2)) % 3; }

  /** thr: the throttle is held (the lens opens a little, and more with speed: the same feel as the bike). */
  update(target: THREE.Object3D, speed: number, dt: number, lookBehind: boolean, thr = false) {
    const v = VIEWS[this.view];
    this.zoom += ([0.74, 1, 1.38][this.zoomStep] - this.zoom) * (1 - Math.exp(-6 * dt));
    this.thrE += ((thr ? 1 : 0) - this.thrE) * (1 - Math.exp(-(thr ? 1.6 : 1.1) * dt));
    const fwd = new THREE.Vector3(0, 0, 1).applyQuaternion(target.quaternion);
    let targetYaw = Math.atan2(fwd.x, fwd.z) + (lookBehind ? Math.PI : 0);
    this.t += dt;
    // a teleport (or a respawn): straight back behind the car, no swoop across the map
    if (this.initialised && target.position.distanceToSquared(this.tPrev) > 15 * 15) this.initialised = false;
    // ground velocity (differenced, smoothed; teleports reset it)
    if (dt > 0) {
      const v = target.position.clone().sub(this.tPrev).divideScalar(dt); v.y = 0;
      if (v.lengthSq() > 2500 || !this.initialised) this.vel.set(0, 0, 0); else this.vel.lerp(v, Math.min(1, dt * 6));
    }
    this.tPrev.copy(target.position);
    // In a slide the view swings part-way toward where the car is actually going, so you see the car side-on and
    // can catch the drift (GTA's chase cam does this); never when reversing or creeping.
    const vs = this.vel.length();
    if (!lookBehind && this.view !== 2 && vs > 4) {
      let slip = Math.atan2(this.vel.x, this.vel.z) - targetYaw; slip = Math.atan2(Math.sin(slip), Math.cos(slip));
      // (0.6: GTA's camera comes further round behind a slide; at 0.45 you watched the car's side, QA 7 Dec)
      if (Math.abs(slip) < 1.9) targetYaw += slip * 0.6 * Math.min(1, (vs - 4) / 6);
    }
    const snap = !this.initialised;   // (first frame or a teleport: in place at once, see below)
    if (!this.initialised) { this.yaw = targetYaw; this.ySm = target.position.y; this.initialised = true; }
    // height: follows a sprung average, not every bump (fast enough for hills)
    // (quicker when the car drops: off a jump it left the car at the bottom edge of the frame, QA 7 Dec)
    this.ySm += (target.position.y - this.ySm) * Math.min(1, dt * (target.position.y < this.ySm - 0.5 ? 11 : 5));
    if (Math.abs(target.position.y - this.ySm) > 3) this.ySm = target.position.y;
    let d = targetYaw - this.yaw;
    d = Math.atan2(Math.sin(d), Math.cos(d));
    // Bonnet cam is rigid; chase cams lag a little so turns read.
    // (7: GTA's chase cam keeps within ~5-15 deg of the car in a grip turn; at 4.5 it trailed 25-30 deg, QA 7 Dec)
    this.yaw += d * Math.min(1, dt * (this.view === 2 || lookBehind ? 30 : 7));
    const kmh = Math.abs(speed) * 3.6;
    // Recentre the free look after 1.5 s without mouse input (faster when moving).
    this.idle += dt;
    if (this.idle > 1.5 && this.view !== 2) {
      const k = Math.min(1, dt * (kmh > 5 ? 2.5 : 0.6));
      this.orbitYaw += (0 - Math.atan2(Math.sin(this.orbitYaw), Math.cos(this.orbitYaw))) * k;
      this.orbitPitch += (0.12 - this.orbitPitch) * k;
    }
    const dist = this.view === 2 ? v.dist : v.dist * this.zoom + Math.min(1.2, kmh / 120);
    const yawO = this.view === 2 ? this.yaw : this.yaw + this.orbitYaw;
    const back = new THREE.Vector3(-Math.sin(yawO), 0, -Math.cos(yawO));
    const p = this.view === 2 ? target.position : target.position.clone().setY(this.ySm);
    let want: THREE.Vector3;
    let walled = false;
    if (this.view === 2) {
      want = new THREE.Vector3(0, v.height, 0.9).applyQuaternion(target.quaternion).add(p);
    } else {
      const pitch = this.orbitPitch;
      want = p.clone().addScaledVector(back, dist * Math.cos(pitch)).setY(p.y + v.height * Math.sqrt(this.zoom) + dist * Math.sin(pitch) - 0.8);
      // Pull in if a wall is between the car and the camera.
      const from = p.clone().setY(p.y + 1.4);
      const dir = want.clone().sub(from);
      const len = dir.length();
      dir.normalize();
      const ray = new this.phys.R.Ray(from, dir);
      const hit = this.phys.world.castRay(ray, len, true, undefined, undefined, undefined, undefined, (c) => c.parent() === null);
      if (hit) { want = from.clone().addScaledVector(dir, Math.max(0.5, hit.timeOfImpact - 0.3)); walled = true; }
    }
    if (this.view === 2 || snap) this.pos.copy(want);
    else if (walled && want.distanceToSquared(p) < this.pos.distanceToSquared(p)) this.pos.copy(want);   // in front of a wall at once
    else {
      // carry the car's own (smoothed) speed, then ease in: no steady trailing at cruise, so the car keeps its
      // place in the frame at any speed; speeding up / braking still pulls it a little away / closer
      this.pos.addScaledVector(this.vel, dt);
      this.pos.lerp(want, 1 - Math.exp(-dt * 8));
      // never closer than ~80% of the distance (a car stopping dead in a handbrake turn let the carried speed bring the
      // camera half onto it, QA 7 Dec)
      const hx = this.pos.x - p.x, hz = this.pos.z - p.z, hd = Math.hypot(hx, hz), dMin = dist * 0.8 * Math.cos(this.orbitPitch);
      if (hd < dMin && hd > 1e-3) { this.pos.x = p.x + hx / hd * dMin; this.pos.z = p.z + hz / hd * dMin; }
    }
    this.camera.position.copy(this.pos);
    // shake: smooth noise (sums of sines), amplitude ~ trauma^2; plus a faint buzz at high speed
    this.trauma = Math.max(0, this.trauma - dt * 1.5);
    const sh = this.trauma * this.trauma + (this.view === 2 ? 0 : Math.max(0, kmh - 110) / 4000);
    const n = (a: number, b: number) => Math.sin(this.t * a + b) * 0.6 + Math.sin(this.t * a * 2.3 + b * 1.7) * 0.4;
    if (sh > 1e-4) this.camera.position.add(new THREE.Vector3(n(23, 0.3), n(19, 1.1), n(21, 2.4)).multiplyScalar(sh * 0.35));
    const look = this.view === 2
      ? new THREE.Vector3(0, v.height - 0.1, 12).applyQuaternion(target.quaternion).add(p)
      : p.clone().setY(p.y + v.look).addScaledVector(back, -4);
    this.camera.lookAt(look);
    if (sh > 1e-4) this.camera.rotateZ(n(17, 3.3) * sh * 0.06);
    const fov = v.fov + (this.view === 2 ? Math.min(14, kmh / 9) : 3 * this.thrE + Math.min(7, kmh / 18));
    if (Math.abs(this.camera.fov - fov) > 0.05) { this.camera.fov += (fov - this.camera.fov) * Math.min(1, dt * 2.5); this.camera.updateProjectionMatrix(); }
  }
}
