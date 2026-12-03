// Dunks (Shift + left mouse with a basketball, running at the hoop from anywhere inside its key / garrafão), four
// in turn: the power one-hander, the two-hand tomahawk, the 360 and the double clutch. A short gather (the last
// stride shortens, a deep load, the ball down at the hip), then his own jump from where he is: the drift carries him
// on his own line to a spot just short of the rim (no snapping from a side approach), up until the forehead is over
// the rim; the ball's own path for each dunk, slammed down through the rim, no hanging on it: he drops back down,
// lands absorbing and runs on. Driven by src/sim/balls.ts.
import * as THREE from 'three';
import type { Hoop } from '../world/sport';
import { Curves, type BallHands, type MoveOut, type SportPose } from './sportPose';

/** The player as a dunk needs him: feet (world), heading (forward = (sin yaw, 0, cos yaw)), ground velocity, on the
 *  ground. */
export interface DunkMe { pos: THREE.Vector3; yaw: number; vel: THREE.Vector3; grounded: boolean }
/** A dunk's step: where the ball is (world centre), the hands on it (null: none), the release (the ball let go:
 *  velocity and spin, world; it then flies free through the rim and counts), the slam this step, the dunk over. */
export interface DunkFrame { ball: THREE.Vector3; hands: BallHands | null; release: { v: THREE.Vector3; w: THREE.Vector3 } | null; slam?: boolean; done: boolean }

export type DunkKind = 'power' | 'two' | 'spin' | 'clutch';
/** The order they come in (each dunk the next one). */
export const DUNK_NEXT: Record<DunkKind, DunkKind> = { power: 'two', two: 'spin', spin: 'clutch', clutch: 'power' };

const UP = new THREE.Vector3(0, 1, 0);
/** The gather (s); the take-off speed (m/s: the feet rise vy²/2g = 1.46 m, the forehead from ~1.68 m to ~3.13 m,
 *  just over the 3.05 m rim); the time to the apex; how far short of the rim's centre he rises (m: his body's
 *  front clears the rim's front). */
const G = 0.16, VY = 5.35, TA = VY / 9.81, SPOT = 0.66;
/** The right shoulder in the body frame (forward, right, up from the feet). */
const SH = { f: 0.0, r: 0.2, u: 1.45 };
const SLAM0 = TA + 0.03, SLAM1 = TA + 0.15;
/** The 360: one full turn (to his left) from SPIN0 to SPIN1 after the take-off, tucked, facing the rim again for
 *  the slam. */
const SPIN0 = 0.03, SPIN1 = 0.41;

type K = 'rh' | 'rk' | 'lh' | 'lk' | 'w' | 'lean' | 'twist' | 'tilt' | 'crouch';
const OFF0 = { w: 0, rh: 0.2, rk: 0.3, lh: -0.1, lk: 0.4, lean: 0.3, twist: 0, tilt: 0, crouch: 0.5 };
/** After the slam (the same for all): the crunch, the legs reaching down for the floor. */
const DOWN: [number, Partial<Record<K, number>>][] = [
  [SLAM1 + 0.2, { rh: 0.3, rk: 0.4, lh: 0.25, lk: 0.35, lean: 0.2, twist: 0, tilt: 0 }],
  [1.4, {}],
];
/** The body in the air, from the take-off (s). */
const BODY: Record<DunkKind, Curves<K>> = {
  // the right knee driving up, the left leg hanging, arched back as the ball goes back, the crunch and the legs
  // kicking back on the slam
  power: new Curves<K>([
    [0.0, OFF0],
    [0.07, { w: 1, rh: 0.6, rk: 0.9, lh: -0.15, lk: 0.45, lean: 0.08, crouch: 0 }],
    [0.2, { rh: 1.15, rk: 1.7, lh: 0.05, lk: 0.5, lean: -0.04, twist: 0.12 }],
    [TA - 0.05, { rh: 1.0, rk: 1.5, lh: 0.1, lk: 0.45, lean: -0.14, twist: 0.3, tilt: -0.05 }],
    [SLAM1 - 0.02, { rh: 0.25, rk: 1.25, lh: -0.28, lk: 1.3, lean: 0.48, twist: -0.18, tilt: 0.04 }],
    ...DOWN,
  ]),
  // off both feet, both knees up, then the whole body bowed back (hips through, the heels kicked up behind) with
  // the ball behind the head, and the snap: chest down, knees forward on the slam
  two: new Curves<K>([
    [0.0, { ...OFF0, lh: 0.2, lk: 0.3 }],
    [0.07, { w: 1, rh: 0.55, rk: 0.85, lh: 0.5, lk: 0.8, lean: 0.06, crouch: 0 }],
    [0.22, { rh: 0.95, rk: 1.55, lh: 0.85, lk: 1.5, lean: -0.08 }],
    [TA - 0.04, { rh: 0.05, rk: 1.55, lh: -0.02, lk: 1.5, lean: -0.34 }],
    [SLAM1 - 0.02, { rh: 0.6, rk: 1.05, lh: 0.55, lk: 1.0, lean: 0.55 }],
    ...DOWN,
  ]),
  // tucked into a ball for the turn (knees up, the chest over the ball), opening out to face the rim, the slam
  spin: new Curves<K>([
    [0.0, OFF0],
    [0.07, { w: 1, rh: 0.7, rk: 1.0, lh: 0.3, lk: 0.7, lean: 0.14, crouch: 0, twist: 0.25 }],
    [0.2, { rh: 1.15, rk: 1.65, lh: 0.9, lk: 1.5, lean: 0.16, twist: 0.3 }],
    [SPIN1 - 0.04, { rh: 1.05, rk: 1.55, lh: 0.8, lk: 1.45, lean: 0.1, twist: 0.1 }],
    [TA - 0.02, { rh: 0.85, rk: 1.35, lh: 0.15, lk: 0.6, lean: -0.12, twist: 0.25, tilt: -0.05 }],
    [SLAM1 - 0.02, { rh: 0.25, rk: 1.25, lh: -0.28, lk: 1.3, lean: 0.48, twist: -0.18, tilt: 0.04 }],
    ...DOWN,
  ]),
  // up stretched out (the ball shown high), then curled round it as it comes down to the waist (knees to the
  // chest), opening out again as it goes back up and over, the slam
  clutch: new Curves<K>([
    [0.0, OFF0],
    [0.07, { w: 1, rh: 0.6, rk: 0.9, lh: 0.25, lk: 0.6, lean: 0.06, crouch: 0 }],
    [0.15, { rh: 0.9, rk: 1.3, lh: 0.45, lk: 0.8, lean: -0.04 }],
    [0.31, { rh: 1.45, rk: 1.9, lh: 1.25, lk: 1.8, lean: 0.32 }],
    [TA - 0.03, { rh: 0.8, rk: 1.3, lh: 0.2, lk: 0.7, lean: -0.12, twist: 0.25, tilt: -0.04 }],
    [SLAM1 - 0.02, { rh: 0.25, rk: 1.25, lh: -0.28, lk: 1.3, lean: 0.48, twist: -0.18, tilt: 0.04 }],
    ...DOWN,
  ]),
};
type BK = 'f' | 'r' | 'u';
/** The ball in the body frame (forward, right, up from the feet), from the take-off to the slam's start. */
const BALL: Record<DunkKind, Curves<BK>> = {
  // from both hands at the hip up over the right shoulder, cocked back behind the head at the apex
  power: new Curves<BK>([
    [0.0, { f: 0.32, r: 0.05, u: 0.82 }],
    [0.12, { f: 0.3, r: 0.15, u: 1.45 }],
    [TA - 0.1, { f: 0.14, r: 0.22, u: 2.08 }],
    [SLAM0, { f: -0.2, r: 0.2, u: 1.96 }],
  ]),
  // both hands, straight up the middle and back behind the head
  two: new Curves<BK>([
    [0.0, { f: 0.32, r: 0, u: 0.82 }],
    [0.12, { f: 0.3, r: 0, u: 1.4 }],
    [0.3, { f: 0.14, r: 0, u: 1.95 }],
    [TA - 0.04, { f: -0.16, r: 0, u: 2.02 }],
    [SLAM0, { f: -0.22, r: 0, u: 1.98 }],
  ]),
  // into the chest for the turn, then up over the right shoulder
  spin: new Curves<BK>([
    [0.0, { f: 0.32, r: 0, u: 0.82 }],
    [0.1, { f: 0.27, r: 0, u: 1.15 }],
    [SPIN1 - 0.03, { f: 0.26, r: 0.02, u: 1.2 }],
    [TA - 0.04, { f: 0.2, r: 0.16, u: 1.75 }],
    [SLAM0, { f: 0.02, r: 0.2, u: 2.0 }],
  ]),
  // up high out front (as if to dunk it now), pulled down to the waist, back up over the right shoulder
  clutch: new Curves<BK>([
    [0.0, { f: 0.32, r: 0, u: 0.82 }],
    [0.14, { f: 0.4, r: 0.04, u: 1.75 }],
    [0.31, { f: 0.3, r: 0, u: 1.0 }],
    [0.43, { f: 0.24, r: 0.12, u: 1.5 }],
    [TA - 0.02, { f: 0.12, r: 0.22, u: 2.02 }],
    [SLAM0, { f: -0.1, r: 0.2, u: 1.98 }],
  ]),
};
/** From both hands on the ball to the right palm under it: between these times (s from the take-off); the
 *  tomahawk keeps both on it. */
const PALM: Record<DunkKind, [number, number] | null> = { power: [0.08, 0.22], two: null, spin: [SPIN1 - 0.04, TA - 0.04], clutch: [0.33, 0.46] };
/** The left hand when the right has the ball (body frame), out for balance. */
const OFF: Record<DunkKind, [number, number, number]> = { power: [0.24, -0.1, 1.32], two: [0.2, -0.2, 1.4], spin: [0.2, -0.35, 1.5], clutch: [0.25, -0.2, 1.45] };

const sm = (x: number) => THREE.MathUtils.smoothstep(x, 0, 1);

export class Dunk {
  /** Can he dunk at this hoop now: inside its key, in front of the rim (on the court side), running at it. */
  static can(hoop: Hoop, me: DunkMe): boolean {
    const sp = Math.hypot(me.vel.x, me.vel.z);
    if (sp < 2.5 || !hoop.key(me.pos.x, me.pos.z)) return false;
    const dx = hoop.rim.x - me.pos.x, dz = hoop.rim.z - me.pos.z, d = Math.hypot(dx, dz);
    if (-dx * hoop.n.x - dz * hoop.n.z < 0.3) return false;
    return d > 0.5 && (me.vel.x * dx + me.vel.z * dz) / (sp * d) > 0.3;
  }

  private t = 0;
  private phase: 'gather' | 'air' | 'land' = 'gather';
  private ta = 0;
  private tl = 0;
  private flew = false;
  private released = false;
  private relT = 0;
  private F: THREE.Vector3;
  private spot = new THREE.Vector3();
  private last: SportPose | null = null;

  constructor(readonly hoop: Hoop, readonly kind: DunkKind, me: DunkMe, readonly ballR: number) {
    this.F = new THREE.Vector3(hoop.rim.x - me.pos.x, 0, hoop.rim.z - me.pos.z).normalize();
  }

  /** Each physics step (h s): the move's body (o: pose, take-off, drift, heading...) and the ball. */
  step(h: number, me: DunkMe, o: MoveOut): DunkFrame {
    this.t += h;
    const rim = this.hoop.rim, r = this.ballR, kind = this.kind;
    // his line to the rim (held once he is in the air, so passing under it doesn't flip him)
    if (this.phase === 'gather') { const d = new THREE.Vector3(rim.x - me.pos.x, 0, rim.z - me.pos.z); if (d.length() > 0.4) this.F.copy(d.normalize()); }
    const yaw0 = Math.atan2(this.F.x, this.F.z);
    // the 360: the body (and the ball with it) turned round by this much now
    const spinBy = kind === 'spin' && this.phase === 'air' ? 2 * Math.PI * sm((this.ta + h - SPIN0) / (SPIN1 - SPIN0)) : 0;
    const yaw = yaw0 + spinBy;
    const f = new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw)), rt = new THREE.Vector3(-f.z, 0, f.x);
    const F0 = this.F, R0 = new THREE.Vector3(-F0.z, 0, F0.x);
    const B = (fw: number, rr: number, u: number) => me.pos.clone().addScaledVector(f, fw).addScaledVector(rt, rr).addScaledVector(UP, u);
    const shoulder = B(SH.f, SH.r, SH.u);
    // (the 360's heading set exactly each step: each step's turn is well under the rate)
    o.face = yaw; o.faceRate = kind === 'spin' ? 60 : 14;
    let ball: THREE.Vector3, hands: BallHands | null, release: DunkFrame['release'] = null, slam = false, done = false;
    // the right hand on the ball between it and the shoulder (back of the hand toward the shoulder), the fingers
    // round it in the arm's plane; the left out for balance
    const offHand = () => { const q = OFF[kind]; return B(q[0], q[1], q[2]); };
    const palm = (b: THREE.Vector3, offW: number, w = 1): BallHands => {
      const D = shoulder.clone().sub(b).normalize();
      return { ball: b, r, mode: 'palm', D, F: D.clone().cross(rt).normalize(), off: offHand(), offW, w };
    };
    const hold = (b: THREE.Vector3, w = 1): BallHands => ({ ball: b, r, mode: 'hold', w });
    // both hands -> the right palm by k (0..1)
    const grip = (b: THREE.Vector3, k: number): BallHands => k <= 0.001 ? hold(b) : k >= 0.999 ? palm(b, 1) : { ...palm(b, k), prev: hold(b), k };

    if (this.phase === 'gather') {
      // the last stride: slower, loading down, the ball brought down to the hip in both hands
      const u = sm(this.t / G);
      o.boost = 0.75;
      ball = B(0.32, 0.05, 1.05 - 0.23 * u);
      hands = hold(ball);
      o.pose = { L: null, R: null, LA: null, RA: null, crouch: 0.5 * u, lean: 0.3 * u, twist: 0, tilt: 0, lift: 0 };
      if (this.t >= G) {
        o.jump = { vy: VY };
        this.phase = 'air'; this.ta = 0;
        this.spot.set(rim.x, 0, rim.z).addScaledVector(F0, -SPOT);
      }
      return { ball, hands, release, done };
    }

    if (this.phase === 'air') {
      this.ta += h;
      const ta = this.ta;
      if (!me.grounded) this.flew = true;
      // didn't get off the ground (a ceiling, a wall): give up, the ball stays in his hands
      if (!this.flew && ta > 0.3) return { ball: B(0.32, 0.05, 0.82), hands: null, release, done: true };
      if (this.flew && me.grounded && ta > 0.25) { this.phase = 'land'; this.tl = 0; }
      // the drift: on his line to the spot short of the rim by the apex, then straight down (no hang)
      const to = new THREE.Vector3(this.spot.x - me.pos.x, 0, this.spot.z - me.pos.z);
      if (ta < TA) { to.divideScalar(Math.max(TA - ta, 0.06)); if (to.length() > 9) to.setLength(9); o.airV = to; }
      else o.airV = ta < SLAM1 ? to.multiplyScalar(3).clampLength(0, 1) : F0.clone().multiplyScalar(-0.35);
      const c = BODY[kind].at(ta), w = THREE.MathUtils.clamp(c.w, 0, 1);
      o.pose = this.last = {
        R: { hip: c.rh, knee: c.rk, ankle: -0.3, out: 0.05, turn: 0, w }, L: { hip: c.lh, knee: c.lk, ankle: -0.35, out: 0.05, turn: 0, w },
        LA: null, RA: null, crouch: Math.max(0, c.crouch), lean: c.lean, twist: c.twist, tilt: c.tilt, lift: 0,
      };
    } else {
      // landed: the knees take it, the pose eases back into the run
      this.tl += h;
      const tl = this.tl, k = 1 - sm(tl / 0.35), P = this.last;
      o.pose = {
        R: P?.R ? { ...P.R, w: P.R.w * k } : null, L: P?.L ? { ...P.L, w: P.L.w * k } : null, LA: null, RA: null,
        crouch: 0.42 * Math.sin(Math.min(1, tl / 0.4) * Math.PI) * (tl < 0.4 ? 1 : 0), lean: (P?.lean ?? 0) * k, twist: 0, tilt: 0, lift: 0,
      };
      if (tl > 0.45) done = true;
    }

    // the ball and the hands
    const ta = this.ta, pk = PALM[kind];
    const kAt = (t: number) => (pk ? sm((t - pk[0]) / (pk[1] - pk[0])) : 0);
    if (!this.released) {
      if (ta < SLAM0) {
        const p = BALL[kind].at(ta);
        ball = B(p.f, p.r, p.u);
        hands = grip(ball, kAt(ta));
      } else {
        // the slam: from over / behind the head down onto the rim, quicker and quicker (the 360 is round by now)
        const p = BALL[kind].at(SLAM0);
        const u = Math.min(1, (ta - SLAM0) / (SLAM1 - SLAM0)), e = u * u;
        const from = B(p.f, p.r, p.u), at = rim.clone().addScaledVector(UP, 0.1).addScaledVector(F0, -0.02);
        ball = from.lerp(at, e);
        hands = grip(ball, kAt(ta));
        if (u >= 1) {
          this.released = true; this.relT = 0; slam = true;
          release = { v: new THREE.Vector3(0, -7, 0).addScaledVector(F0, 0.4), w: R0.clone().multiplyScalar(-12) };
        }
      }
    } else {
      // after the release: the hand(s) slap the rim's front and come away
      this.relT += h;
      const k = 1 - sm(this.relT / 0.22);
      const at = rim.clone().addScaledVector(F0, -0.2).addScaledVector(UP, 0.02 - r - 0.012);
      ball = at;
      hands = k <= 0.02 ? null : pk ? { ball: at, r, mode: 'palm', D: UP.clone(), F: F0.clone(), off: offHand(), offW: k, w: k } : hold(at, k);
    }
    return { ball, hands, release, slam, done };
  }
}
