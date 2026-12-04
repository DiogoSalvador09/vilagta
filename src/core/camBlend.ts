import * as THREE from 'three';

// GTA-smooth camera hand-overs: when what drives the camera changes (getting on a bike, getting off, thrown off in a
// crash, into / out of a car), the view glides from where it was to the new camera over ~0.5 s instead of cutting
// (QA agent 4 Dec: every get-on / get-off / crash snapped the camera). Call `update(camera, mode, dt)` once a frame
// AFTER the active camera has placed itself and before rendering; `mode` names what drives it this frame.

export class CamBlend {
  private last = { p: new THREE.Vector3(), q: new THREE.Quaternion(), fov: 60, ok: false };
  private from: { p: THREE.Vector3; q: THREE.Quaternion; fov: number } | null = null;
  private t = 0;
  private mode = '';
  constructor(private dur = 0.55) {}

  update(camera: THREE.PerspectiveCamera, mode: string, dt: number) {
    if (mode !== this.mode) {
      if (this.mode && this.last.ok) { this.from = { p: this.last.p.clone(), q: this.last.q.clone(), fov: this.last.fov }; this.t = 0; }
      this.mode = mode;
    }
    if (this.from) {
      this.t += dt;
      const u = Math.min(1, this.t / this.dur), k = u * u * (3 - 2 * u);
      if (u >= 1) this.from = null;
      else {
        camera.position.lerpVectors(this.from.p, camera.position, k);
        camera.quaternion.slerpQuaternions(this.from.q, camera.quaternion, k);
        const fov = this.from.fov + (camera.fov - this.from.fov) * k;
        if (Math.abs(fov - camera.fov) > 0.01) { camera.fov = fov; camera.updateProjectionMatrix(); }
        camera.updateMatrixWorld();
      }
    }
    this.last.p.copy(camera.position); this.last.q.copy(camera.quaternion); this.last.fov = camera.fov; this.last.ok = true;
  }
}
