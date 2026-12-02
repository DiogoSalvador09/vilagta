// Pedestrians: animated people (CC0 Quaternius rig) walking the pavements near the player, each with
// their own clothes tint, height and pace; they run when a car comes fast. People far away are
// recycled onto streets near the player so the town always feels busy around you.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone as cloneSkinned } from 'three/addons/utils/SkeletonUtils.js';
import type { Road, World } from '../world/data';
import type { Terrain } from '../world/ground';

interface Ped {
  mesh: THREE.Object3D;
  mixer: THREE.AnimationMixer | null;
  walk: THREE.AnimationAction | null;
  run: THREE.AnimationAction | null;
  running: boolean;
  death: THREE.AnimationAction | null;
  /** > 0 while knocked down: seconds left before the ped is recycled. */
  down: number;
  vel: THREE.Vector3;
  road: Road; seg: number; dir: 1 | -1; side: 1 | -1; t: number; speed: number;
  pos: THREE.Vector3; heading: number;
}

const TINTS = ['#ffffff', '#c9d6ff', '#ffd9c4', '#d4f0d0', '#f2e3a0', '#e6c8f0', '#ffc9c9', '#b8c8d8', '#e0e0e0'];
const RADIUS = 170;

export class Peds {
  readonly group = new THREE.Group();
  readonly list: Ped[] = [];
  /** Fired when a car knocks someone down (wanted level). */
  onHit?: () => void;
  private urban: Road[];
  private rnd = 1;

  constructor(world: World, private terrain: Terrain, count = 60) {
    this.urban = world.roads.filter((r) => r.drivable && r.pts.length >= 4 && r.cls !== 'trunk' && r.cls !== 'primary');
    if (!this.urban.length) return;
    for (let i = 0; i < count; i++) {
      const ped: Ped = {
        mesh: new THREE.Group(), mixer: null, walk: null, run: null, running: false, death: null, down: 0, vel: new THREE.Vector3(),
        road: this.urban[(i * 11 + 5) % this.urban.length], seg: 0, dir: i % 2 ? 1 : -1, side: i % 3 ? 1 : -1,
        t: 0.5, speed: 1.1 + (i % 5) * 0.12, pos: new THREE.Vector3(), heading: 0,
      };
      this.list.push(ped);
    }
    const files = ['/assets/chars/hoodie.glb', '/assets/chars/ped2.glb', '/assets/chars/ped4.glb'];
    Promise.all(files.map((f) => new GLTFLoader().loadAsync(f).catch(() => null))).then((models) => {
      const ok = models.filter((m): m is NonNullable<typeof m> => !!m);
      this.list.forEach((p, i) => this.dress(p, i, ok[i % ok.length]));
    });
  }

  private dress(p: Ped, i: number, g: { scene: THREE.Object3D; animations: THREE.AnimationClip[] }) {
    {
      const box = new THREE.Box3().setFromObject(g.scene);
      const baseScale = 1.74 / Math.max(0.1, box.max.y - box.min.y);
      const clip = (n: string) => g.animations.find((a) => a.name.endsWith(`|${n}`)) ?? null;
      const walkClip = clip('Walk'), runClip = clip('Run');
      {
        const m = cloneSkinned(g.scene);
        const tint = new THREE.Color(TINTS[i % TINTS.length]);
        m.traverse((o) => {
          const mesh = o as THREE.SkinnedMesh;
          if (!mesh.isMesh) return;
          mesh.castShadow = true; mesh.frustumCulled = false;
          const mat = (mesh.material as THREE.MeshStandardMaterial).clone();
          if (i % 7 > 2) mat.color.multiply(tint);
          mesh.material = mat;
        });
        m.scale.setScalar(baseScale * (0.92 + ((i * 37) % 13) / 100));
        p.mesh = m;
        p.mixer = new THREE.AnimationMixer(m);
        if (walkClip) { p.walk = p.mixer.clipAction(walkClip); p.walk.play(); p.walk.time = (i * 0.37) % 1; }
        if (runClip) { p.run = p.mixer.clipAction(runClip); p.run.play(); p.run.setEffectiveWeight(0); }
        const deathClip = clip('Death');
        if (deathClip) { p.death = p.mixer.clipAction(deathClip); p.death.setLoop(THREE.LoopOnce, 1); p.death.clampWhenFinished = true; }
        this.group.add(m);
      }
    }
  }

  private random() { this.rnd = (this.rnd * 16807) % 2147483647; return this.rnd / 2147483647; }

  /** Put a ped on a random pavement within RADIUS of the player. */
  private respawn(p: Ped, near: THREE.Vector3) {
    for (let tries = 0; tries < 40; tries++) {
      const r = this.urban[Math.floor(this.random() * this.urban.length)];
      const segs = r.pts.length / 2 - 1;
      const s = Math.floor(this.random() * segs);
      const x = r.pts[s * 2], z = r.pts[s * 2 + 1];
      const d = Math.hypot(x - near.x, z - near.z);
      if (d < RADIUS * 0.9 && d > 25) { p.road = r; p.seg = s; p.t = this.random(); return; }
    }
  }

  private place(p: Ped) {
    const pts = p.road.pts;
    const i0 = p.seg * 2, i1 = (p.seg + 1) * 2;
    const ax = pts[i0], az = pts[i0 + 1], bx = pts[i1], bz = pts[i1 + 1];
    const x = ax + (bx - ax) * p.t, z = az + (bz - az) * p.t;
    const dx = (bx - ax) * p.dir, dz = (bz - az) * p.dir;
    const len = Math.hypot(dx, dz) || 1;
    const rx = -dz / len, rz = dx / len;
    const off = (p.road.width * 0.5 + 1.3) * p.side;
    const wx = x + rx * off, wz = z + rz * off;
    p.pos.set(wx, this.terrain.heightAt(wx, wz) + 0.13, wz);
    const want = Math.atan2(dx, dz);
    let dh = want - p.heading; dh = Math.atan2(Math.sin(dh), Math.cos(dh));
    p.heading += dh * 0.2;
    p.mesh.position.copy(p.pos);
    p.mesh.rotation.y = p.heading;
  }

  /** Knock a ped over: thrown along the car's velocity, then the fall animation. */
  private hit(p: Ped, carVel: THREE.Vector3) {
    p.down = 12;
    p.vel.copy(carVel).multiplyScalar(0.7).setY(Math.min(6, carVel.length() * 0.35));
    p.walk?.stop(); p.run?.stop();
    p.death?.reset().play();
    this.onHit?.();
  }

  update(dt: number, playerPos: THREE.Vector3, carSpeed: number, carPos?: THREE.Vector3, carVel?: THREE.Vector3) {
    for (const p of this.list) {
      if (p.down > 0) {
        // Flying / lying on the road.
        p.down -= dt;
        p.vel.y -= 9.8 * dt;
        p.pos.addScaledVector(p.vel, dt);
        const g = this.terrain.heightAt(p.pos.x, p.pos.z) + 0.13;
        if (p.pos.y < g) { p.pos.y = g; p.vel.multiplyScalar(0.4); p.vel.y = 0; }
        p.mesh.position.copy(p.pos);
        p.mixer?.update(dt);
        if (p.down <= 0) { p.death?.stop(); p.walk?.reset().play(); p.run?.reset().play(); p.run?.setEffectiveWeight(0); p.running = false; this.respawn(p, playerPos); }
        continue;
      }
      if (carPos && carVel && carVel.lengthSq() > 9 && Math.abs(p.pos.x - carPos.x) < 2.6 && Math.abs(p.pos.z - carPos.z) < 2.6 && p.pos.distanceTo(carPos) < 2.3) {
        this.hit(p, carVel);
        continue;
      }
      if (p.pos.lengthSq() === 0 || p.pos.distanceTo(playerPos) > RADIUS) this.respawn(p, playerPos);
      const dist = p.pos.distanceTo(playerPos);
      const flee = dist < 10 && carSpeed > 5;
      if (flee !== p.running) {
        p.running = flee;
        p.walk?.setEffectiveWeight(flee ? 0 : 1);
        p.run?.setEffectiveWeight(flee ? 1 : 0);
      }
      const pace = p.speed * (flee ? 3.2 : 1);
      const pts = p.road.pts;
      const i0 = p.seg * 2, i1 = (p.seg + 1) * 2;
      const segLen = Math.hypot(pts[i1] - pts[i0], pts[i1 + 1] - pts[i0 + 1]) || 1;
      p.t += (pace * dt * p.dir) / segLen;
      const segCount = pts.length / 2 - 1;
      if (p.t > 1) { if (p.seg < segCount - 1) { p.seg++; p.t -= 1; } else { p.dir = -1; p.t = 1; } }
      else if (p.t < 0) { if (p.seg > 0) { p.seg--; p.t += 1; } else { p.dir = 1; p.t = 0; } }
      this.place(p);
      if (p.mixer && dist < 120) p.mixer.update(dt * (flee ? 1 : p.speed / 1.3));
    }
  }
}
