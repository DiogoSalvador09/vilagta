// Chase camera: trails the car, swings into turns, pulls back with speed, never clips into walls.
import * as THREE from 'three';
import type { Physics } from './physics';

// View 0 is the default (the reference chase framing): low and fairly close, the car filling the lower middle,
// a ~54 deg lens that only opens a little with speed. The wheel zooms the chase views in and out.
const VIEWS = [
  { dist: 5.0, height: 2.1, look: 0.95, fov: 54 },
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
      if (Math.abs(slip) < 1.9) targetYaw += slip * 0.45 * Math.min(1, (vs - 4) / 6);
    }
    if (!this.initialised) { this.yaw = targetYaw; this.ySm = target.position.y; this.initialised = true; }
    // height: follows a sprung average, not every bump (fast enough for hills)
    this.ySm += (target.position.y - this.ySm) * Math.min(1, dt * 5);
    if (Math.abs(target.position.y - this.ySm) > 3) this.ySm = target.position.y;
    let d = targetYaw - this.yaw;
    d = Math.atan2(Math.sin(d), Math.cos(d));
    // Bonnet cam is rigid; chase cams lag a little so turns read.
    this.yaw += d * Math.min(1, dt * (this.view === 2 || lookBehind ? 30 : 4.5));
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
    if (this.view === 2) this.pos.copy(want);
    else if (walled && want.distanceToSquared(p) < this.pos.distanceToSquared(p)) this.pos.copy(want);   // in front of a wall at once
    else {
      // carry the car's own (smoothed) speed, then ease in: no steady trailing at cruise, so the car keeps its
      // place in the frame at any speed; speeding up / braking still pulls it a little away / closer
      this.pos.addScaledVector(this.vel, dt);
      this.pos.lerp(want, 1 - Math.exp(-dt * 8));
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
