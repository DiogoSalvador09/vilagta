// AI Traffic: spawns cars on drivable roads and drives them along the road graph.
import * as THREE from 'three';
import type RAPIER from '@dimforge/rapier3d-compat';
import type { Road, World } from '../world/data';
import type { Terrain } from '../world/ground';
import type { Physics } from './physics';
import { CarFleet } from './car/fleet';

interface TrafficCar {
  /** Index into the instanced fleet. */
  idx: number;
  braking: boolean;
  body: RAPIER.RigidBody;
  road: Road;
  seg: number;
  dir: 1 | -1;
  t: number;
  speed: number;
  maxSpeed: number;
  pos: THREE.Vector3;
  heading: number;
}

// Typical Portuguese street mix: lots of white, grey, black and silver, a few colours.
const COLORS = ['#e9e7e2', '#9ea3a8', '#16181b', '#2c3e57', '#e9e7e2', '#7a1f24', '#c5c8cc', '#3b4046', '#f1efe9', '#4f6a54', '#1d2530', '#b8b2a5'];

export class Traffic {
  readonly group = new THREE.Group();
  readonly cars: TrafficCar[] = [];
  private drivable: Road[];
  private fleet: CarFleet | null = null;

  constructor(
    world: World,
    private terrain: Terrain,
    phys: Physics,
    _templates: THREE.Object3D[],
    count = 18,
  ) {
    this.drivable = world.roads.filter((r) => r.drivable && r.pts.length >= 4);
    if (!this.drivable.length) return;
    this.fleet = new CarFleet(Array.from({ length: count }, (_, i) => new THREE.Color(COLORS[i % COLORS.length])));
    this.group.add(this.fleet.group);

    const R = phys.R;
    for (let i = 0; i < count; i++) {
      const road = this.drivable[(i * 7 + 3) % this.drivable.length];
      const segCount = road.pts.length / 2 - 1;
      const seg = Math.floor((i * 0.37) % 1 * segCount);
      const dir: 1 | -1 = road.oneway ? 1 : i % 2 === 0 ? 1 : -1;
      const pos = new THREE.Vector3();
      const body = phys.world.createRigidBody(R.RigidBodyDesc.kinematicPositionBased());
      phys.world.createCollider(R.ColliderDesc.cuboid(0.95, 0.7, 2.05).setTranslation(0, 0.75, 0), body);

      const car: TrafficCar = {
        idx: i,
        braking: false,
        body,
        road,
        seg,
        dir,
        t: 0.5,
        speed: 8 + (i % 5) * 1.5,
        maxSpeed: 9 + (i % 5) * 1.5,
        pos,
        heading: 0,
      };
      this.placeOnRoad(car);
      this.cars.push(car);
    }
  }

  private placeOnRoad(c: TrafficCar) {
    const p = c.road.pts;
    const i0 = c.seg * 2;
    const i1 = (c.seg + 1) * 2;
    const ax = p[i0], az = p[i0 + 1], bx = p[i1], bz = p[i1 + 1];
    const x = ax + (bx - ax) * c.t;
    const z = az + (bz - az) * c.t;
    const dx = (bx - ax) * c.dir, dz = (bz - az) * c.dir;
    const len = Math.hypot(dx, dz) || 1;
    // Offset to right lane
    const rx = -dz / len, rz = dx / len;
    const laneOff = c.road.width * 0.22;
    const wx = x + rx * laneOff, wz = z + rz * laneOff;
    const wy = this.terrain.heightAt(wx, wz);
    c.pos.set(wx, wy, wz);
    c.heading = Math.atan2(dx, dz);
    const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), c.heading);
    c.body.setNextKinematicTranslation({ x: wx, y: wy, z: wz });
    c.body.setNextKinematicRotation({ x: q.x, y: q.y, z: q.z, w: q.w });
  }

  update(dt: number, playerPos: THREE.Vector3) {
    for (const c of this.cars) {
      // Slow down if player is right in front
      const toPlayer = playerPos.clone().sub(c.pos);
      const dist = toPlayer.length();
      const fwdX = Math.sin(c.heading), fwdZ = Math.cos(c.heading);
      const ahead = dist < 10 && (toPlayer.x * fwdX + toPlayer.z * fwdZ) > 2.0;
      const targetSpeed = ahead ? 0 : c.maxSpeed;
      c.braking = targetSpeed < c.speed - 0.3;
      c.speed += (targetSpeed - c.speed) * Math.min(1, dt * 4);

      if (c.speed > 0.05) {
        const p = c.road.pts;
        const i0 = c.seg * 2, i1 = (c.seg + 1) * 2;
        const segLen = Math.hypot(p[i1] - p[i0], p[i1 + 1] - p[i0 + 1]) || 1;
        c.t += (c.speed * dt * c.dir) / segLen;
        const segCount = p.length / 2 - 1;
        if (c.t > 1) {
          if (c.seg < segCount - 1) { c.seg++; c.t -= 1; }
          else { c.dir = -1; c.t = 1; }
        } else if (c.t < 0) {
          if (c.seg > 0) { c.seg--; c.t += 1; }
          else { c.dir = 1; c.t = 0; }
        }
      }
      this.placeOnRoad(c);
      this.fleet?.set(c.idx, c.pos, c.heading, c.speed, c.braking || c.speed < 0.3, dt);
    }
    this.fleet?.update(playerPos, dt);
  }
}
