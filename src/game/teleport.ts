// Travel from the pause map: point at a spot, press T. The spot is snapped to the nearest street (never inside a
// building, on a roof or in the river); a car or a bike needs a drivable road wide enough and clear ground under its
// whole footprint. The camera then rises from where you are to high over the town, flies across and comes down
// over the new spot into the normal view.
import * as THREE from 'three';
import type { Road } from '../world/data';
import type { Physics } from '../sim/physics';
import type { Terrain } from '../world/ground';

export type TpMode = 'foot' | 'car' | 'bike';
export interface TpSpot { x: number; y: number; z: number; heading: number }

/** The best street spot near (cx, cz) within `radius` metres, or why there is none (pt-PT, for the screen). */
export function findSpot(roads: Road[], phys: Physics, terrain: Terrain, cx: number, cz: number, radius: number, mode: TpMode): TpSpot | string {
  const minW = mode === 'car' ? 5 : mode === 'bike' ? 3 : 0;
  const cands: { d: number; x: number; z: number; h: number; w: number; one: boolean }[] = [];
  let anyRoad = false;
  for (const r of roads) {
    if (r.bridge) continue;
    if (mode !== 'foot' && (!r.drivable || r.cls === 'track')) continue;
    const p = r.pts;
    for (let i = 0; i + 3 < p.length; i += 2) {
      const ax = p[i], az = p[i + 1], bx = p[i + 2], bz = p[i + 3];
      const dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz;
      if (L2 < 0.01) continue;
      const t = Math.min(1, Math.max(0, ((cx - ax) * dx + (cz - az) * dz) / L2));
      const x = ax + dx * t, z = az + dz * t, d = Math.hypot(x - cx, z - cz);
      if (d > radius) continue;
      anyRoad = true;
      if (r.width < minW) continue;
      const h = Math.atan2(dx, dz) + (r.oneway === -1 ? Math.PI : 0);
      cands.push({ d, x, z, h, w: r.width, one: r.oneway !== 0 });
    }
  }
  if (!cands.length) return anyRoad ? 'Esta rua é estreita demais para o veículo' : 'Não há nenhuma rua aqui para onde viajar';
  cands.sort((a, b) => a.d - b.d);
  // the ground under a point: the first thing a ray from above hits, which must be the street itself
  const ground = (x: number, z: number): number | null => {
    const th = terrain.heightAt(x, z);
    if (terrain.isWater?.(x, z)) return null;
    const gy = phys.groundY(x, z, th + 40);
    return gy !== null && gy < th + 0.7 && gy > th - 1.5 ? gy : null;
  };
  for (const c of cands.slice(0, 60)) {
    const fx = Math.sin(c.h), fz = Math.cos(c.h), rx = -Math.cos(c.h), rz = Math.sin(c.h);
    // drive on the right on a two-way street; on foot by the kerb
    const side = mode === 'foot' ? Math.max(0, c.w / 2 - 0.7) : c.one ? 0 : Math.min(c.w / 4, 1.8);
    for (const along of [0, 4, -4, 8, -8]) {
      const x = c.x + fx * along + rx * side, z = c.z + fz * along + rz * side;
      const gy = ground(x, z);
      if (gy === null) continue;
      if (mode !== 'foot') {
        const hl = mode === 'car' ? 2.6 : 1.2, hw = mode === 'car' ? 1.15 : 0.5;
        let ok = true;
        for (const [a, b] of [[hl, hw], [hl, -hw], [-hl, hw], [-hl, -hw], [0, hw], [0, -hw], [hl, 0], [-hl, 0]]) {
          const g = ground(x + fx * a + rx * b, z + fz * a + rz * b);
          if (g === null || Math.abs(g - gy) > 0.5) { ok = false; break; }
        }
        if (!ok) continue;
      }
      return { x, y: gy, z, heading: c.h };
    }
  }
  return mode === 'foot' ? 'Esse sítio não está livre, escolhe outra rua' : 'Não há espaço para o veículo aqui';
}

const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

/** The camera flight. Call update() every frame after the game camera has been placed; it overrides it. */
export class TeleportFlight {
  active = false;
  private t = 0;
  private moved = false;
  private p0 = new THREE.Vector3(); private q0 = new THREE.Quaternion();
  private a = new THREE.Vector3(); private b = new THREE.Vector3();
  private qDown = new THREE.Quaternion();
  private up = 1.5; private travel = 1.5; private down = 1.6;
  private move: () => void = () => {};

  start(camera: THREE.Camera, from: THREE.Vector3, to: TpSpot, groundFrom: number, groundTo: number, move: () => void) {
    const dist = Math.hypot(to.x - from.x, to.z - from.z);
    const H = 160 + Math.min(dist * 0.18, 260);
    this.p0.copy(camera.position); this.q0.copy(camera.quaternion);
    this.a.set(from.x, groundFrom + H, from.z); this.b.set(to.x, groundTo + H, to.z);
    // looking straight down, the top of the screen toward where we are going
    const dir = Math.atan2(to.x - from.x, to.z - from.z);
    const m = new THREE.Matrix4().lookAt(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 0), new THREE.Vector3(Math.sin(dir), 0, Math.cos(dir)));
    this.qDown.setFromRotationMatrix(m);
    this.travel = THREE.MathUtils.clamp(0.9 + dist / 900, 1.1, 2.6);
    this.t = 0; this.moved = false; this.active = true; this.move = move;
  }

  update(dt: number, camera: THREE.PerspectiveCamera) {
    if (!this.active) return;
    this.t += Math.min(dt, 0.05);
    const { up, travel, down } = this;
    const q = new THREE.Quaternion();
    if (this.t < up) {
      const k = ease(this.t / up);
      camera.position.lerpVectors(this.p0, this.a, k);
      q.slerpQuaternions(this.q0, this.qDown, Math.min(1, k * 1.4));
    } else if (this.t < up + travel) {
      if (!this.moved) { this.moved = true; this.move(); }
      const k = ease((this.t - up) / travel);
      camera.position.lerpVectors(this.a, this.b, k);
      camera.position.y += Math.sin(k * Math.PI) * 40;
      q.copy(this.qDown);
    } else if (this.t < up + travel + down) {
      // into wherever the game camera is now (it has been following the new spot since the move)
      const k = ease((this.t - up - travel) / down);
      const gp = camera.position.clone(), gq = camera.quaternion.clone();
      camera.position.lerpVectors(this.b, gp, k);
      q.slerpQuaternions(this.qDown, gq, Math.max(0, (k - 0.15) / 0.85));
    } else { this.active = false; return; }
    camera.quaternion.copy(q);
    camera.updateMatrixWorld();
  }
}
