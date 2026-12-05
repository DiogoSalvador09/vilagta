import * as THREE from 'three';

// GTA-smooth camera hand-overs: when what drives the camera changes (getting on a bike, getting off, thrown off in a
// crash, into / out of a car), the view glides from where it was to the new camera over ~0.5 s instead of cutting
// (QA agent 4 Dec: every get-on / get-off / crash snapped the camera). Call `update(camera, mode, dt)` once a frame
// AFTER the active camera has placed itself and before rendering; `mode` names what drives it this frame.

export class CamBlend {
  private last = { p: new THREE.Vector3(), q: new THREE.Quaternion(), fov: 60, ok: false };
  private vel = new THREE.Vector3();   // the camera's own speed, carried into a hand-over
  private from: { p: THREE.Vector3; q: THREE.Quaternion; fov: number; v: THREE.Vector3 } | null = null;
  private t = 0;
  private mode = '';
  constructor(private dur = 0.55) {}
  /** A glide under way, or one about to start this frame (`mode` differs from the last frame's). */
  gliding(mode: string) { return !!this.from || (this.mode !== '' && mode !== this.mode); }

  update(camera: THREE.PerspectiveCamera, mode: string, dt: number) {
    if (mode !== this.mode) {
      // into a crash the glide keeps none of the camera's speed: carried on at bike speed it lunged into the bike at a
      // wall and dipped under the road at a landing crash (QA round 4)
      if (this.mode && this.last.ok) { this.from = { p: this.last.p.clone(), q: this.last.q.clone(), fov: this.last.fov, v: mode === 'down' ? new THREE.Vector3() : this.vel.clone() }; this.t = 0; }
      this.mode = mode;
    }
    if (this.from) {
      this.t += dt;
      // the start keeps moving the way the camera was going (easing off), so a crash at speed doesn't freeze the
      // view while the bike shoots away (QA round 2)
      this.from.p.addScaledVector(this.from.v, dt); this.from.v.multiplyScalar(Math.exp(-4 * dt));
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
    if (this.last.ok && dt > 0) this.vel.copy(camera.position).sub(this.last.p).divideScalar(dt).clampLength(0, 80);
    this.last.p.copy(camera.position); this.last.q.copy(camera.quaternion); this.last.fov = camera.fov; this.last.ok = true;
  }
}

/** A crash camera while the player lies in a ragdoll: ~4.5 m off, ~2 m up, looking down at him, so the crash keeps
 *  its context (the foot camera sat at ground level, 2.8 m from the body: the ragdoll filled the screen, QA). */
export class CrashCam {
  private on = false;
  private off = new THREE.Vector3();   // camera - body: kept and eased, so a body flying off at 30 m/s doesn't leave it behind
  update(camera: THREE.PerspectiveCamera, body: THREE.Vector3 | null, dt: number) {
    if (!body) { this.on = false; return; }
    if (!this.on) { this.off.copy(camera.position).sub(body); if (this.off.length() < 3) this.off.setLength(3); if (this.off.y < 1.2) this.off.y = 1.2; this.on = true; }
    const flat = new THREE.Vector3(this.off.x, 0, this.off.z);
    if (flat.lengthSq() < 0.01) flat.set(0, 0, 1);
    flat.setLength(4.5);
    const want = new THREE.Vector3(flat.x, 2.0, flat.z);
    this.off.lerp(want, 1 - Math.exp(-3 * dt));
    if (this.off.y < 1.0) this.off.y = 1.0;   // never down at the road (it dipped to 0.1-0.45 m at landing crashes, QA round 3)
    camera.position.copy(body).add(this.off);
    camera.lookAt(body.x, body.y + 0.3, body.z);
    camera.updateMatrixWorld();
  }
}
