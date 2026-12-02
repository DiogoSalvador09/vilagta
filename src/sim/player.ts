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

    // Realistic-proportion CC0 body (Quaternius Universal Base Characters) driven by the Universal
    // Animation Library clips on the same rig; height normalised to 1.80 m.
    const loader = new GLTFLoader();
    Promise.all([loader.loadAsync('/assets/chars/hero/Superhero_Male_FullBody.gltf'), loader.loadAsync('/assets/chars/anims.glb')]).then(([g, a]) => {
      const m = g.scene;
      m.traverse((o) => {
        const mesh = o as THREE.Mesh;
        if (!mesh.isMesh) return;
        mesh.castShadow = true; mesh.frustumCulled = false;
        const mat = mesh.material as THREE.MeshStandardMaterial;
        if (mat?.name?.includes('Superhero')) {
          // The free base mesh is a bare body: dress it in the shader by rest-pose position
          // (T-pose, y up, 1.81 m): trainers, jeans, white T-shirt, skin on head/forearms/hands.
          mat.color.set('#ffffff');
          mat.onBeforeCompile = (s) => {
            s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vRest;')
              .replace('#include <begin_vertex>', '#include <begin_vertex>\nvRest = position;');
            s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vRest;')
              .replace('#include <map_fragment>', `#include <map_fragment>
{
  float y = vRest.y, ax = abs(vRest.x);
  vec3 skin = vec3(0.55, 0.36, 0.26);
  vec3 tee = vec3(0.12, 0.13, 0.15);
  vec3 jeans = vec3(0.16, 0.22, 0.34) * (0.85 + 0.15 * fract(sin(dot(floor(vRest.xy * 180.0), vec2(12.9, 78.2))) * 43758.5));
  vec3 shoe = vec3(0.09, 0.09, 0.1);
  vec3 c = skin;
  if (y < 0.09) c = shoe;
  else if (y < 1.0) c = jeans;
  else if (y < 1.56 && ax < 0.47 && !(y > 1.5 && ax < 0.06)) c = tee;
  diffuseColor.rgb = c * (0.75 + 0.25 * diffuseColor.r / max(0.05, max(diffuseColor.g, diffuseColor.b) + 0.001));
}`);
          };
          mat.roughness = 0.8;
        }
      });
      const box = new THREE.Box3().setFromObject(m);
      m.scale.setScalar(1.8 / Math.max(0.1, box.max.y - box.min.y));
      m.position.y = -box.min.y * m.scale.y;
      this.mesh.add(m);
      // Hair: a separate skinned mesh on the same 65-bone rig; rebind it to the body's bones by name.
      loader.loadAsync('/assets/chars/hero/hair/Hair_SimpleParted.gltf').then((hg) => {
        let body: THREE.SkinnedMesh | null = null;
        m.traverse((o) => { if ((o as THREE.SkinnedMesh).isSkinnedMesh && !body) body = o as THREE.SkinnedMesh; });
        const bodySk = (body as THREE.SkinnedMesh | null)?.skeleton;
        if (!bodySk) return;
        const byName = new Map(bodySk.bones.map((b) => [b.name, b]));
        hg.scene.traverse((o) => {
          const hm = o as THREE.SkinnedMesh;
          if (!hm.isSkinnedMesh) return;
          const bones = hm.skeleton.bones.map((b) => byName.get(b.name) ?? b);
          hm.bind(new THREE.Skeleton(bones, hm.skeleton.boneInverses), hm.bindMatrix);
          hm.castShadow = true; hm.frustumCulled = false;
          (hm.material as THREE.MeshStandardMaterial).color.set('#3a2a1e');
          body!.parent!.add(hm);
        });
      }).catch(() => {});
      this.mixer = new THREE.AnimationMixer(m);
      const map: Record<string, string> = { Idle: 'Idle_Loop', Walk: 'Walk_Loop', Run: 'Jog_Fwd_Loop', Sprint: 'Sprint_Loop', Punch: 'Punch_Jab', Drive: 'Driving_Loop' };
      for (const [k, v] of Object.entries(map)) {
        const clip = a.animations.find((c) => c.name === v);
        if (clip) this.clips.set(k, this.mixer.clipAction(clip));
      }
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
    else this.play(len > 0.01 ? (inp.sprint ? 'Sprint' : 'Walk') : 'Idle');
    this.mixer?.update(dt);
    this.syncVisual();
  }

  private punchT = 0;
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
