// Dunks (Shift + left mouse with a basketball, running at the hoop from anywhere inside its key / garrafão): a power
// one-hander and a windmill. A short gather (the last stride shortens, a deep load, the ball down at the hip), then
// his own jump from where he is: the drift carries him on his own line to a spot just short of the rim (no snapping
// from a side approach), up until the forehead is over the rim; the ball up and cocked behind the head (power) or
// swung round a full circle (windmill), slammed down through the rim, no hanging on it: he drops back down, lands
// absorbing and runs on. Driven by src/sim/balls.ts.
import * as THREE from 'three';
import type { Hoop } from '../world/sport';
import { Curves, type BallHands, type MoveOut, type SportPose } from './sportPose';

/** The player as a dunk needs him: feet (world), heading (forward = (sin yaw, 0, cos yaw)), ground velocity, on the
 *  ground. */
export interface DunkMe { pos: THREE.Vector3; yaw: number; vel: THREE.Vector3; grounded: boolean }
/** A dunk's step: where the ball is (world centre), the hands on it (null: none), the release (the ball let go:
 *  velocity and spin, world; it then flies free through the rim and counts), the slam this step, the dunk over. */
export interface DunkFrame { ball: THREE.Vector3; hands: BallHands | null; release: { v: THREE.Vector3; w: THREE.Vector3 } | null; slam?: boolean; done: boolean }

const UP = new THREE.Vector3(0, 1, 0);
/** The gather (s); the take-off speed (m/s: the feet rise vy²/2g = 1.46 m, the forehead from ~1.68 m to ~3.13 m,
 *  just over the 3.05 m rim); the time to the apex; how far short of the rim's centre he rises (m: his body's
 *  front clears the rim's front). */
const G = 0.16, VY = 5.35, TA = VY / 9.81, SPOT = 0.66;
/** The right shoulder in the body frame (forward, right, up from the feet), the arm + hand to the ball's centre. */
const SH = { f: 0.0, r: 0.2, u: 1.45 }, ARM = 0.68;
const SLAM0 = TA + 0.03, SLAM1 = TA + 0.15;
/** The windmill's circle round the right shoulder, the arm straight: not flat front-to-back (that went through his
 *  back) but tilted out to his side, like a real arm's swing: at the bottom the ball passes outside the hip
 *  (tilted out by PSI), behind him it is out to the side (swung out by PHI), over the top it comes over the head. */
const PSI = 0.36, PHI = 0.62;
const WM = (() => {
  const e1 = new THREE.Vector3(0, Math.sin(PSI), -Math.cos(PSI));   // (forward, right, up): down and out
  const e2 = new THREE.Vector3(-Math.cos(PHI), Math.sin(PHI), 0);     // back and out
  e2.addScaledVector(e1, -e2.dot(e1)).normalize();
  return { e1, e2 };
})();
/** The windmill ball at angle th (0 down, pi/2 behind, pi over the head) in the body frame (x forward, y right, z up). */
const windmillAt = (th: number) => new THREE.Vector3(SH.f, SH.r, SH.u).addScaledVector(WM.e1, Math.cos(th) * ARM).addScaledVector(WM.e2, Math.sin(th) * ARM);

type K = 'rh' | 'rk' | 'lh' | 'lk' | 'w' | 'lean' | 'twist' | 'tilt' | 'crouch';
/** The body in the air, from the take-off (s): the right knee driving up, the left leg hanging, arched back as the
 *  ball goes back, the crunch and the legs kicking back on the slam, then reaching down for the floor. */
const POWER = new Curves<K>([
  [0.0, { w: 0, rh: 0.2, rk: 0.3, lh: -0.1, lk: 0.4, lean: 0.3, twist: 0, tilt: 0, crouch: 0.5 }],
  [0.07, { w: 1, rh: 0.6, rk: 0.9, lh: -0.15, lk: 0.45, lean: 0.08, crouch: 0 }],
  [0.2, { rh: 1.15, rk: 1.7, lh: 0.05, lk: 0.5, lean: -0.04, twist: 0.12 }],
  [TA - 0.05, { rh: 1.0, rk: 1.5, lh: 0.1, lk: 0.45, lean: -0.14, twist: 0.3, tilt: -0.05 }],
  [SLAM1 - 0.02, { rh: 0.25, rk: 1.25, lh: -0.28, lk: 1.3, lean: 0.48, twist: -0.18, tilt: 0.04 }],
  [SLAM1 + 0.2, { rh: 0.3, rk: 0.4, lh: 0.25, lk: 0.35, lean: 0.2, twist: 0, tilt: 0 }],
  [1.4, {}],
]);
const WINDMILL = new Curves<K>([
  [0.0, { w: 0, rh: 0.2, rk: 0.3, lh: -0.1, lk: 0.4, lean: 0.3, twist: 0, tilt: 0, crouch: 0.5 }],
  [0.07, { w: 1, rh: 0.6, rk: 0.9, lh: -0.15, lk: 0.45, lean: 0.12, crouch: 0 }],
  [0.22, { rh: 1.2, rk: 1.75, lh: 0.0, lk: 0.6, lean: 0.1, twist: -0.1, tilt: -0.06 }],
  [TA - 0.08, { rh: 1.05, rk: 1.6, lh: 0.1, lk: 0.5, lean: -0.18, twist: 0.2, tilt: -0.1 }],
  [SLAM1 - 0.02, { rh: 0.2, rk: 1.3, lh: -0.3, lk: 1.35, lean: 0.52, twist: -0.2, tilt: 0.05 }],
  [SLAM1 + 0.2, { rh: 0.3, rk: 0.4, lh: 0.25, lk: 0.35, lean: 0.2, twist: 0, tilt: 0 }],
  [1.4, {}],
]);
/** The power dunk's ball in the body frame (forward, right, up), from the take-off: from both hands at the hip up
 *  over the right shoulder, cocked back behind the head at the apex (then the slam takes it to the rim). */
const POWER_BALL = new Curves<'f' | 'r' | 'u'>([
  [0.0, { f: 0.32, r: 0.05, u: 0.82 }],
  [0.12, { f: 0.3, r: 0.15, u: 1.45 }],
  [TA - 0.1, { f: 0.14, r: 0.22, u: 2.08 }],
  [SLAM0, { f: -0.2, r: 0.2, u: 1.96 }],
]);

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
  private slamFrom: THREE.Vector3 | null = null;
  private last: SportPose | null = null;

  constructor(readonly hoop: Hoop, readonly kind: 'power' | 'windmill', me: DunkMe, readonly ballR: number) {
    this.F = new THREE.Vector3(hoop.rim.x - me.pos.x, 0, hoop.rim.z - me.pos.z).normalize();
  }

  /** Each physics step (h s): the move's body (o: pose, take-off, drift, heading...) and the ball. */
  step(h: number, me: DunkMe, o: MoveOut): DunkFrame {
    this.t += h;
    const rim = this.hoop.rim, r = this.ballR;
    // his line to the rim (held once he is in the air, so passing under it doesn't flip him)
    if (this.phase === 'gather') { const d = new THREE.Vector3(rim.x - me.pos.x, 0, rim.z - me.pos.z); if (d.length() > 0.4) this.F.copy(d.normalize()); }
    const f = this.F, rt = new THREE.Vector3(-f.z, 0, f.x);
    const B = (fw: number, rr: number, u: number) => me.pos.clone().addScaledVector(f, fw).addScaledVector(rt, rr).addScaledVector(UP, u);
    const shoulder = B(SH.f, SH.r, SH.u);
    o.face = Math.atan2(f.x, f.z); o.faceRate = 14;
    let ball: THREE.Vector3, hands: BallHands | null, release: DunkFrame['release'] = null, slam = false, done = false;
    // the right hand on the ball between it and the shoulder (back of the hand toward the shoulder), the fingers
    // round it in the arm's plane
    const palm = (b: THREE.Vector3, off: THREE.Vector3 | null, offW: number, w = 1): BallHands => {
      const D = shoulder.clone().sub(b).normalize();
      return { ball: b, r, mode: 'palm', D, F: D.clone().cross(rt).normalize(), off, offW, w };
    };
    const offHand = () => this.kind === 'power' ? B(0.24, -0.1, 1.32) : B(-0.02, -0.55, 1.78);

    if (this.phase === 'gather') {
      // the last stride: slower, loading down, the ball brought down to the hip in both hands
      const u = sm(this.t / G);
      o.boost = 0.75;
      ball = B(0.32, 0.05, 1.05 - 0.23 * u);
      hands = { ball, r, mode: 'hold', w: 1 };
      o.pose = { L: null, R: null, LA: null, RA: null, crouch: 0.5 * u, lean: 0.3 * u, twist: 0, tilt: 0, lift: 0 };
      if (this.t >= G) {
        o.jump = { vy: VY };
        this.phase = 'air'; this.ta = 0;
        this.spot.set(rim.x, 0, rim.z).addScaledVector(f, -SPOT);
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
      else o.airV = ta < SLAM1 ? to.multiplyScalar(3).clampLength(0, 1) : f.clone().multiplyScalar(-0.35);
      const C = this.kind === 'power' ? POWER : WINDMILL, c = C.at(ta), w = THREE.MathUtils.clamp(c.w, 0, 1);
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
    const ta = this.ta;
    if (!this.released) {
      if (ta < SLAM0) {
        if (this.kind === 'power') {
          const p = POWER_BALL.at(ta);
          ball = B(p.f, p.r, p.u);
          hands = ta < 0.1 ? { ball, r, mode: 'hold', w: 1 } : palm(ball, offHand(), sm((ta - 0.1) / 0.12));
        } else {
          // the windmill: from both hands in front, one full sweep down past the hip, back, up over the head
          if (ta < 0.08) { ball = B(0.32, 0.08, 0.86 + ta * 3); hands = { ball, r, mode: 'hold', w: 1 }; }
          else {
            const th0 = -0.75, th = th0 + (Math.PI - th0) * sm((ta - 0.08) / (SLAM0 - 0.08));
            const w = windmillAt(th);
            ball = B(w.x, w.y, w.z);
            hands = palm(ball, offHand(), sm((ta - 0.08) / 0.15));
          }
        }
      } else {
        // the slam: from over / behind the head down onto the rim, quicker and quicker
        if (!this.slamFrom) {
          this.slamFrom = this.kind === 'power' ? (() => { const p = POWER_BALL.at(SLAM0); return new THREE.Vector3(p.f, p.r, p.u); })() : windmillAt(Math.PI);
        }
        const u = Math.min(1, (ta - SLAM0) / (SLAM1 - SLAM0)), e = u * u;
        const from = B(this.slamFrom.x, this.slamFrom.y, this.slamFrom.z), at = rim.clone().addScaledVector(UP, 0.1).addScaledVector(f, -0.02);
        ball = from.lerp(at, e);
        hands = palm(ball, offHand(), 1);
        if (u >= 1) {
          this.released = true; this.relT = 0; slam = true;
          release = { v: new THREE.Vector3(0, -7, 0).addScaledVector(f, 0.4), w: rt.clone().multiplyScalar(-12) };
        }
      }
    } else {
      // after the release: the hand slaps the rim's front and comes away
      this.relT += h;
      const k = 1 - sm(this.relT / 0.22);
      const at = rim.clone().addScaledVector(f, -0.2).addScaledVector(UP, 0.02 - r - 0.012);
      ball = at;
      hands = k > 0.02 ? { ball: at, r, mode: 'palm', D: UP.clone(), F: f.clone(), off: offHand(), offW: k, w: k } : null;
    }
    return { ball, hands, release, slam, done };
  }
}
