// On-foot player controller: Rapier capsule body + procedural character mesh.
import * as THREE from 'three';
import type RAPIER from '@dimforge/rapier3d-compat';
import type { Physics } from './physics';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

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

    // CC0 Quaternius character (public/assets/chars/hoodie.glb) with idle/walk/run clips; height normalised to 1.78 m.
    new GLTFLoader().load('/assets/chars/hoodie.glb', (g) => {
      const m = g.scene;
      m.traverse((o) => { if ((o as THREE.Mesh).isMesh) { o.castShadow = true; o.frustumCulled = false; } });
      const box = new THREE.Box3().setFromObject(m);
      m.scale.setScalar(1.78 / Math.max(0.1, box.max.y - box.min.y));
      m.position.y = -box.min.y * m.scale.y;
      this.mesh.add(m);
      this.mixer = new THREE.AnimationMixer(m);
      for (const c of g.animations) this.clips.set(c.name.replace('CharacterArmature|', ''), this.mixer.clipAction(c));
      this.play('Idle');
    });
    this.mesh.visible = false;
  }

  spawnAt(pos: THREE.Vector3, heading = 0) {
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
    this.play(len > 0.01 ? (inp.sprint ? 'Run' : 'Walk') : 'Idle');
    this.mixer?.update(dt);
    this.syncVisual();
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
