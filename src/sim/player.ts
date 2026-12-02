// On-foot player controller: Rapier capsule body + procedural character mesh.
import * as THREE from 'three';
import type RAPIER from '@dimforge/rapier3d-compat';
import type { Physics } from './physics';
import { loadHumanAssets, makeHuman } from './human';

export interface WalkInput {
  forward: number;
  right: number;
  sprint: boolean;
  jump: boolean;
  camYaw: number;
}

export class Player {
  readonly body: RAPIER.RigidBody;
  readonly mesh = new THREE.Group();
  private mixer: THREE.AnimationMixer | null = null;
  private clips = new Map<string, THREE.AnimationAction>();
  private current = '';
  private heading = 0;
  active = false;

  constructor(phys: Physics, pos: THREE.Vector3) {
    const R = phys.R;
    this.body = phys.world.createRigidBody(
      R.RigidBodyDesc.dynamic()
        .setTranslation(pos.x, pos.y + 1.0, pos.z)
        .setLinearDamping(4.0)
        .lockRotations(),
    );
    phys.world.createCollider(
      R.ColliderDesc.capsule(0.45, 0.35).setFriction(0.2).setRestitution(0.0),
      this.body,
    );
    this.body.setEnabled(false);

    // Realistic CC0 human (shared with pedestrians): body + Blender-made clothes + hair, UAL animations.
    loadHumanAssets().then((a) => {
      const h = makeHuman(a, { skin: '#b98a6c', top: '#1d1f24', bottom: '#2a3a5c', shoes: '#e8e8e8', hair: '#2a1d14' }, 1.8);
      this.mesh.add(h.object);
      this.mixer = h.mixer;
      const map: Record<string, string> = { Idle: 'Idle_Loop', Walk: 'Walk_Loop', Run: 'Jog_Fwd_Loop', Sprint: 'Sprint_Loop', Punch: 'Punch_Jab', Drive: 'Driving_Loop', Aim: 'Pistol_Aim_Neutral', Shoot: 'Pistol_Shoot' };
      for (const [k, v] of Object.entries(map)) { const act = h.action(v); if (act) this.clips.set(k, act); }
      this.play('Idle');
    }).catch((e) => console.warn('player model failed', e));
    this.mesh.visible = false;
  }

  private home: THREE.Object3D | null = null;
  private seated = false;
  /** Sit in a car's driver seat (left-hand drive), playing the steering animation. */
  seatIn(car: THREE.Object3D) {
    this.active = false;
    this.body.setEnabled(false);
    if (!this.home) this.home = this.mesh.parent;
    car.add(this.mesh);
    this.mesh.position.set(0.38, -0.5, -0.15);
    this.mesh.rotation.set(0, 0, 0);
    this.mesh.visible = true;
    this.seated = true;
    this.current = '';
    this.play('Drive');
  }
  /** Keep the driving animation running while seated. */
  tickSeated(dt: number) { if (this.seated) this.mixer?.update(dt); }

  spawnAt(pos: THREE.Vector3, heading = 0) {
    if (this.seated && this.home) { this.home.add(this.mesh); this.seated = false; this.current = ''; }
    this.active = true;
    this.heading = heading;
    this.body.setEnabled(true);
    this.body.setTranslation({ x: pos.x, y: pos.y + 1.0, z: pos.z }, true);
    this.body.setLinvel({ x: 0, y: 0, z: 0 }, true);
    this.mesh.visible = true;
    this.syncVisual();
  }

  hide() {
    this.active = false;
    this.body.setEnabled(false);
    this.mesh.visible = false;
  }

  position(): THREE.Vector3 {
    const t = this.body.translation();
    return new THREE.Vector3(t.x, t.y - 0.8, t.z);
  }

  step(inp: WalkInput, dt: number) {
    if (!this.active) return;
    const speed = inp.sprint ? 8.5 : 4.6;
    const sin = Math.sin(inp.camYaw), cos = Math.cos(inp.camYaw);
    // camYaw = 0 looks toward +z; forward is (sin, cos), right is (-cos, sin)
    let dx = inp.forward * sin - inp.right * cos;
    let dz = inp.forward * cos + inp.right * sin;
    const len = Math.hypot(dx, dz);
    const vel = this.body.linvel();
    if (len > 0.01) {
      dx /= len; dz /= len;
      this.body.setLinvel({ x: dx * speed, y: vel.y, z: dz * speed }, true);
      const targetH = Math.atan2(dx, dz);
      let diff = targetH - this.heading;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.heading += diff * Math.min(1, dt * 12);

    } else {
      this.body.setLinvel({ x: vel.x * 0.7, y: vel.y, z: vel.z * 0.7 }, true);
    }
    if (inp.jump && Math.abs(vel.y) < 0.15) {
      this.body.setLinvel({ x: this.body.linvel().x, y: 5.5, z: this.body.linvel().z }, true);
    }
    if (this.punchT > 0) this.punchT -= dt;
    else if (!this.aimingNow) this.play(len > 0.01 ? (inp.sprint ? 'Sprint' : 'Walk') : 'Idle');
    this.mixer?.update(dt);
    this.syncVisual();
  }

  private punchT = 0;
  aimingNow = false;
  private gun: THREE.Mesh | null = null;
  /** Aim pose + pistol in the right hand; the body turns to face `yaw`. */
  aim(on: boolean, yaw: number) {
    if (!this.active) on = false;
    this.aimingNow = on;
    if (on) { this.heading = yaw; this.play('Aim'); }
    if (!this.gun) {
      let hand: THREE.Object3D | null = null;
      this.mesh.traverse((o) => { if (!hand && /hand_r$|RightHand$/i.test(o.name)) hand = o; });
      if (hand) {
        // Procedural pistol: slide, frame, angled grip, trigger guard, barrel (metres, +z = muzzle).
        const gun = new THREE.Group();
        const steel = new THREE.MeshStandardMaterial({ color: '#1a1c1f', roughness: 0.35, metalness: 0.8 });
        const poly = new THREE.MeshStandardMaterial({ color: '#111214', roughness: 0.7, metalness: 0.1 });
        const part = (w: number, h: number, d: number, x: number, y: number, z: number, m: THREE.Material, rx = 0) => {
          const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.rotation.x = rx; gun.add(b);
        };
        part(0.028, 0.03, 0.19, 0, 0.035, 0.02, steel);          // slide
        part(0.026, 0.022, 0.15, 0, 0.008, 0.0, poly);            // frame
        part(0.026, 0.1, 0.034, 0, -0.045, -0.045, poly, 0.28);   // grip
        part(0.006, 0.006, 0.05, 0, -0.02, 0.02, poly);           // trigger guard
        const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.02, 8), steel);
        barrel.rotation.x = Math.PI / 2; barrel.position.set(0, 0.035, 0.12); gun.add(barrel);
        gun.traverse((o) => { if ((o as THREE.Mesh).isMesh) (o as THREE.Mesh).castShadow = true; });
        this.gun = gun as unknown as THREE.Mesh;
        this.gun.scale.setScalar(1 / Math.max(0.001, (hand as THREE.Object3D).getWorldScale(new THREE.Vector3()).x));
        (hand as THREE.Object3D).add(this.gun);
      }
    }
    if (this.gun) this.gun.visible = on;
  }
  /** Fire: returns muzzle position and forward direction for the hit test. */
  shoot(): { from: THREE.Vector3; dir: THREE.Vector3 } | null {
    if (!this.aimingNow || this.punchT > 0) return null;
    this.current = '';
    const s = this.clips.get('Shoot'); if (s) { s.setLoop(THREE.LoopOnce, 1); }
    this.play('Shoot');
    this.punchT = 0.25;
    const dir = new THREE.Vector3(Math.sin(this.heading), 0, Math.cos(this.heading));
    return { from: this.position().add(new THREE.Vector3(0, 1.45, 0)).addScaledVector(dir, 0.6), dir };
  }
  /** Throw a jab (one-shot); returns the point in front of the fist for hit tests. */
  punch(): THREE.Vector3 | null {
    if (!this.active || this.punchT > 0) return null;
    const a = this.clips.get('Punch');
    if (a) { a.setLoop(THREE.LoopOnce, 1); a.clampWhenFinished = false; }
    this.current = '';
    this.play('Punch');
    this.punchT = 0.55;
    return this.position().add(new THREE.Vector3(Math.sin(this.heading), 1.2, Math.cos(this.heading)).multiplyScalar(0.9));
  }

  private play(name: string) {
    if (name === this.current) return;
    const next = this.clips.get(name);
    if (!next) return;
    const prev = this.clips.get(this.current);
    next.reset().fadeIn(0.2).play();
    prev?.fadeOut(0.2);
    this.current = name;
  }

  private syncVisual() {
    const t = this.body.translation();
    this.mesh.position.set(t.x, t.y - 0.8, t.z);
    this.mesh.rotation.y = this.heading;
  }
}
