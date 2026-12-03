// Wanted level + police. Crimes raise the stars; police hatchbacks (physics cars, so they can crash and
// ram) spawn on the streets behind you and chase with simple pursuit steering. Stay far from every
// police car long enough and the stars drop one by one.
import * as THREE from 'three';
import type { World, Road } from '../world/data';
import type { Terrain } from '../world/ground';
import type { Physics } from '../sim/physics';
import { Car, type DriveInput } from '../sim/vehicle';

interface Cop { car: Car; bar: THREE.Group; red: THREE.MeshBasicMaterial; blue: THREE.MeshBasicMaterial; stuck: number }

export class Police {
  readonly group = new THREE.Group();
  wanted = 0;
  private cops: Cop[] = [];
  private calm = 0;
  private spawnCd = 0;
  private roads: Road[];
  private t = 0;
  private blockCd = 0;
  private blocks: Cop[] = [];
  /** Every police car in the world right now (chasing or in a roadblock): e.g. to knock the player over. */
  get cars() { return [...this.cops, ...this.blocks].map((c) => c.car); }
  onChange?: (stars: number) => void;
  /** Fired when the police catch the player on foot. */
  onBusted?: () => void;
  private catchT = 0;
  playerOnFoot = false;

  constructor(world: World, private terrain: Terrain, private phys: Physics, private template: THREE.Object3D) {
    this.roads = world.roads.filter((r) => r.drivable && r.cls !== 'service' && r.cls !== 'track');
  }

  /** Busted / reset: no stars; the cops leave on their own once far away. */
  /** Paused (2 Dec): police caused a hitch at 1 star; flip to true to bring them back. */
  static ENABLED = false;

  clear() { if (this.wanted) { this.wanted = 0; this.onChange?.(0); } }

  crime(stars: number) {
    if (!Police.ENABLED) return;
    const before = this.wanted;
    this.wanted = Math.min(5, Math.max(this.wanted, 0) + stars);
    this.calm = 0;
    if (this.wanted !== before) this.onChange?.(this.wanted);
  }

  /** A punch lands at `at`: any police car within 40 m with a clear line of sight (no building / fixed collider in
   *  between) sees it, and the heat goes up at once. (No on-foot officers exist yet: chasing cars already head for
   *  the player.) */
  witness(at: THREE.Vector3) {
    if (!Police.ENABLED) return false;
    const R = this.phys.R;
    for (const c of this.cops.length || this.blocks.length ? [...this.cops, ...this.blocks] : []) {
      const p = c.car.position, dx = at.x - p.x, dy = at.y + 1.2 - (p.y + 1.3), dz = at.z - p.z, d = Math.hypot(dx, dy, dz);
      if (d > 40 || d < 1e-3) continue;
      const hit = this.phys.world.castRay(new R.Ray({ x: p.x, y: p.y + 1.3, z: p.z }, { x: dx / d, y: dy / d, z: dz / d }), d - 0.5, true,
        undefined, undefined, undefined, undefined, this.fixedOnly as never);
      if (!hit) { this.crime(1); return true; }
    }
    return false;
  }
  private fixedOnly = (col: { parent(): { isFixed(): boolean } | null }) => { const b = col.parent(); return !b || b.isFixed(); };

  private spawn(target: THREE.Vector3) {
    for (let tries = 0; tries < 400; tries++) {
      const r = this.roads[Math.floor(Math.random() * this.roads.length)];
      const s = Math.floor(Math.random() * (r.pts.length / 2 - 1));
      const x = r.pts[s * 2], z = r.pts[s * 2 + 1];
      const d = Math.hypot(x - target.x, z - target.z);
      if (d < 55 || d > 200) continue;
      const pos = new THREE.Vector3(x, this.terrain.heightAt(x, z) + 1, z);
      const heading = Math.atan2(target.x - x, target.z - z);
      const car = new Car(this.phys, this.template.clone(), pos, heading, undefined, new THREE.Color('#f2f2f2'));
      // Light bar: blue/red blocks that flash.
      const bar = new THREE.Group();
      const red = new THREE.MeshBasicMaterial({ color: '#ff2020' }), blue = new THREE.MeshBasicMaterial({ color: '#2050ff' });
      const l = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.12, 0.22), blue); l.position.x = 0.3;
      const rr = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.12, 0.22), red); rr.position.x = -0.3;
      bar.add(l, rr); bar.position.set(0, 1.55, -0.2);
      car.root.add(bar);
      // PSP-style livery: blue bands along both doors and across the bonnet.
      const band = new THREE.MeshStandardMaterial({ color: '#0d3b8c', roughness: 0.35, metalness: 0.1 });
      for (const side of [-1, 1]) {
        const s = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.18, 3.2), band);
        s.position.set(side * 0.905, 0.78, -0.05);
        car.root.add(s);
      }
      const hood = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.02, 0.35), band);
      hood.position.set(0, 1.02, 1.55);
      car.root.add(hood);
      this.group.add(car.root);
      this.cops.push({ car, bar, red, blue, stuck: 0 });
      return;
    }
  }

  private lastPos: THREE.Vector3 | null = null;
  private roadblock(target: THREE.Vector3, dir: THREE.Vector3) {
    let best: { x: number; z: number; h: number; d: number } | null = null;
    for (const r of this.roads) for (let i = 0; i < r.pts.length / 2 - 1; i++) {
      const x = r.pts[i * 2], z = r.pts[i * 2 + 1];
      const v = new THREE.Vector3(x - target.x, 0, z - target.z);
      const d = v.length();
      if (d < 60 || d > 120 || v.normalize().dot(dir) < 0.85) continue;
      if (!best || d < best.d) best = { x, z, h: Math.atan2(r.pts[i * 2 + 2] - x, r.pts[i * 2 + 3] - z), d };
    }
    if (!best) return;
    for (const off of [-2.6, 2.6]) {
      const side = new THREE.Vector3(Math.cos(best.h), 0, -Math.sin(best.h));
      const pos = new THREE.Vector3(best.x, 0, best.z).addScaledVector(side, off);
      pos.y = this.terrain.heightAt(pos.x, pos.z) + 1;
      const car = new Car(this.phys, this.template.clone(), pos, best.h + Math.PI / 2 * (off > 0 ? 1 : -1), undefined, new THREE.Color('#f2f2f2'));
      const red = new THREE.MeshBasicMaterial({ color: '#ff2020' }), blue = new THREE.MeshBasicMaterial({ color: '#2050ff' });
      const bar = new THREE.Group();
      const l = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.12, 0.22), blue); l.position.x = 0.3;
      const rr = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.12, 0.22), red); rr.position.x = -0.3;
      bar.add(l, rr); bar.position.set(0, 1.55, -0.2); car.root.add(bar);
      this.group.add(car.root);
      this.blocks.push({ car, bar, red, blue, stuck: 0 });
    }
  }

  /** Physics sub-step: steer each cop toward the target. */
  drive(target: THREE.Vector3, h: number) {
    if (!Police.ENABLED) return;
    for (const c of this.cops) {
      const p = c.car.position, hd = c.car.heading;
      const want = Math.atan2(target.x - p.x, target.z - p.z);
      let d = want - hd; d = Math.atan2(Math.sin(d), Math.cos(d));
      const dist = Math.hypot(target.x - p.x, target.z - p.z);
      const reversing = c.stuck > 1.5;
      const inp: DriveInput = reversing
        ? { throttle: 0, brake: 1, steer: -Math.sign(d), handbrake: false }
        : { throttle: dist > 7 ? (Math.abs(d) > 1.2 ? 0.5 : 1) : 0.2, brake: dist < 5 ? 0.6 : 0, steer: THREE.MathUtils.clamp(d * 1.6, -1, 1), handbrake: Math.abs(d) > 1.4 && Math.abs(c.car.speed) > 8 };
      c.car.drive(inp, h);
    }
  }

  update(dt: number, target: THREE.Vector3) {
    if (!Police.ENABLED) return;
    this.t += dt;
    for (const b of this.blocks) {
      b.car.drive({ throttle: 0, brake: 1, steer: 0, handbrake: true }, dt);
      b.car.sync(1);
      const on = Math.floor(this.t * 6) % 2 === 0;
      b.red.color.setRGB(on ? 4 : 0.3, 0.05, 0.05); b.blue.color.setRGB(0.05, 0.15, on ? 0.3 : 4);
    }
    if (this.wanted === 0 && this.blocks.length) {
      for (const b of this.blocks) { this.group.remove(b.car.root); this.phys.world.removeVehicleController(b.car.ctrl); this.phys.world.removeRigidBody(b.car.body); }
      this.blocks = [];
    }
    for (const c of this.cops) {
      c.car.sync(1);
      const on = Math.floor(this.t * 6) % 2 === 0;
      c.red.color.setScalar(0).r = on ? 3 : 0.3; c.red.color.setRGB(on ? 4 : 0.3, 0.05, 0.05);
      c.blue.color.setRGB(0.05, 0.15, on ? 0.3 : 4);
      // Stuck against something: back up for a moment.
      if (Math.abs(c.car.speed) < 1 && c.car.position.distanceTo(target) > 8) c.stuck += dt; else c.stuck = Math.max(0, c.stuck - dt * 2);
      if (c.stuck > 3) c.stuck = 0;
      if (!c.car.upright) c.car.rightUp();
    }
    // 3+ stars: a roadblock (two parked cop cars across the road) appears ahead of the player.
    if (this.wanted >= 3 && (this.blockCd -= dt) <= 0 && this.lastPos) {
      this.blockCd = 25;
      const dir = target.clone().sub(this.lastPos).setY(0);
      if (dir.lengthSq() > 0.01) this.roadblock(target, dir.normalize());
    }
    this.lastPos = target.clone();
    if (this.wanted > 0 && this.playerOnFoot) {
      const near = this.cops.some((c) => c.car.position.distanceTo(target) < 4 && Math.abs(c.car.speed) < 3);
      this.catchT = near ? this.catchT + dt : 0;
      if (this.catchT > 2) { this.catchT = 0; this.clear(); this.onBusted?.(); }
    } else this.catchT = 0;
    if (this.wanted > 0) {
      const want = Math.min(4, this.wanted + 1);
      if (this.cops.length < want && (this.spawnCd -= dt) <= 0) { this.spawn(target); this.spawnCd = 2.5; }
      const nearest = Math.min(...this.cops.map((c) => c.car.position.distanceTo(target)), Infinity);
      // Out of sight of every cop: the heat cools down.
      if (nearest > 140) {
        this.calm += dt;
        if (this.calm > 12) { this.calm = 0; this.wanted--; this.onChange?.(this.wanted); }
      } else this.calm = 0;
    } else if (this.cops.length) {
      // Wanted cleared: cops drive off and disappear once far.
      this.cops = this.cops.filter((c) => {
        if (c.car.position.distanceTo(target) > 120) {
          this.group.remove(c.car.root);
          this.phys.world.removeVehicleController(c.car.ctrl);
          this.phys.world.removeRigidBody(c.car.body);
          return false;
        }
        return true;
      });
    }
  }
}
