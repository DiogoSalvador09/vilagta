// Chase camera: trails the car, swings into turns, pulls back with speed, never clips into walls.
import * as THREE from 'three';
import type { Physics } from './physics';

const VIEWS = [
  { dist: 6.8, height: 2.3, look: 1.2, fov: 62 },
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

  /** Feed raw mouse movement (pixels) each frame. */
  look(dx: number, dy: number) {
    if (dx === 0 && dy === 0) return;
    this.orbitYaw -= dx * 0.0035;
    this.orbitPitch = THREE.MathUtils.clamp(this.orbitPitch + dy * 0.0025, -0.35, 1.1);
    this.idle = 0;
  }

  constructor(readonly camera: THREE.PerspectiveCamera, private phys: Physics) {}

  nextView() { this.view = (this.view + 1) % VIEWS.length; }

  update(target: THREE.Object3D, speed: number, dt: number, lookBehind: boolean) {
    const v = VIEWS[this.view];
    const fwd = new THREE.Vector3(0, 0, 1).applyQuaternion(target.quaternion);
    const targetYaw = Math.atan2(fwd.x, fwd.z) + (lookBehind ? Math.PI : 0);
    if (!this.initialised) { this.yaw = targetYaw; this.initialised = true; }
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
    const dist = v.dist + (this.view === 2 ? 0 : Math.min(2.2, kmh / 70));
    const yawO = this.view === 2 ? this.yaw : this.yaw + this.orbitYaw;
    const back = new THREE.Vector3(-Math.sin(yawO), 0, -Math.cos(yawO));
    const p = target.position;
    let want: THREE.Vector3;
    if (this.view === 2) {
      want = new THREE.Vector3(0, v.height, 0.9).applyQuaternion(target.quaternion).add(p);
    } else {
      const pitch = this.orbitPitch;
      want = p.clone().addScaledVector(back, dist * Math.cos(pitch)).setY(p.y + v.height + dist * Math.sin(pitch) - 0.8);
      // Pull in if a wall is between the car and the camera.
      const from = p.clone().setY(p.y + 1.4);
      const dir = want.clone().sub(from);
      const len = dir.length();
      dir.normalize();
      const ray = new this.phys.R.Ray(from, dir);
      const hit = this.phys.world.castRay(ray, len, true, undefined, undefined, undefined, undefined, (c) => c.parent() === null);
      if (hit) want = from.clone().addScaledVector(dir, Math.max(0.5, hit.timeOfImpact - 0.3));
    }
    if (this.view === 2) this.pos.copy(want);
    else this.pos.lerp(want, Math.min(1, dt * 10));
    this.camera.position.copy(this.pos);
    const look = this.view === 2
      ? new THREE.Vector3(0, v.height - 0.1, 12).applyQuaternion(target.quaternion).add(p)
      : p.clone().setY(p.y + v.look).addScaledVector(back, -4);
    this.camera.lookAt(look);
    const fov = v.fov + Math.min(14, kmh / 9);
    if (Math.abs(this.camera.fov - fov) > 0.05) { this.camera.fov += (fov - this.camera.fov) * Math.min(1, dt * 3); this.camera.updateProjectionMatrix(); }
  }
}
