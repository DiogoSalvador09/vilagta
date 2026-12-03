// Dunks (Shift + left mouse with a basketball, running at the hoop from anywhere inside its key / garrafão): a power
// one-hander and a windmill, the player's own jump from where he is to just in front of the rim, the ball slammed
// down through it, no hanging on the rim, back down to the floor. Driven by src/sim/balls.ts.
import * as THREE from 'three';
import type { Hoop } from '../world/sport';
import type { BallHands, MoveOut } from './sportPose';

/** The player as a dunk needs him: feet (world), heading (forward = (sin yaw, 0, cos yaw)), ground velocity, on the
 *  ground. */
export interface DunkMe { pos: THREE.Vector3; yaw: number; vel: THREE.Vector3; grounded: boolean }
/** A dunk's step: where the ball is (world centre), the hands on it (null: none), the release (the ball let go:
 *  velocity and spin, world; it then flies free through the rim and counts), the dunk over (landed). */
export interface DunkFrame { ball: THREE.Vector3; hands: BallHands | null; release: { v: THREE.Vector3; w: THREE.Vector3 } | null; done: boolean }

export class Dunk {
  /** Can he dunk at this hoop now: inside its key, running toward it. */
  static can(hoop: Hoop, me: DunkMe): boolean {
    const sp = Math.hypot(me.vel.x, me.vel.z);
    if (sp < 2.5 || !hoop.key(me.pos.x, me.pos.z)) return false;
    const dx = hoop.rim.x - me.pos.x, dz = hoop.rim.z - me.pos.z, d = Math.hypot(dx, dz);
    return d > 0.5 && (me.vel.x * dx + me.vel.z * dz) / (sp * d) > 0.3;
  }

  private t = 0;
  private released = false;

  constructor(readonly hoop: Hoop, readonly kind: 'power' | 'windmill', me: DunkMe, readonly ballR: number) {
    void me;
  }

  /** Each physics step (h s): the move's body (o: pose, take-off, drift, heading...) and the ball. */
  step(h: number, me: DunkMe, o: MoveOut): DunkFrame {
    this.t += h;
    const f = new THREE.Vector3(Math.sin(me.yaw), 0, Math.cos(me.yaw));
    const ball = me.pos.clone().addScaledVector(f, 0.36).setY(me.pos.y + 1.2);
    // placeholder: a plain throw at the rim (src/sim/dunk.ts is being written)
    o.face = Math.atan2(this.hoop.rim.x - me.pos.x, this.hoop.rim.z - me.pos.z);
    let release: DunkFrame['release'] = null;
    if (!this.released && this.t > 0.1) {
      this.released = true;
      const d = this.hoop.rim.clone().sub(ball), T = 0.6;
      release = { v: new THREE.Vector3(d.x / T, d.y / T + 0.5 * 9.81 * T, d.z / T), w: new THREE.Vector3() };
    }
    return { ball, hands: this.released ? null : { ball, r: this.ballR, mode: 'hold', w: 1 }, release, done: this.t > 0.4 };
  }
}
