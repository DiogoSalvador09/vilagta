// The sports moves' keyframes (src/sim/sportPose.ts): each a set of curves over time, turned into a SportPose for
// the player's bones. Angles in radians, in the body's side view (see LegKey / ArmKey); `rw` / `lw` / `aw` the
// right leg's / left leg's / arms' weights over the gait, so a move eases in over the run and back out into it.
import * as THREE from 'three';
import { Curves, type SportPose } from './sportPose';

type KF = 'rh' | 'rk' | 'ra' | 'rt' | 'ro' | 'rw' | 'lh' | 'lk' | 'la' | 'lo' | 'lt' | 'lw'
  | 'af' | 'ao' | 'ae' | 'bf' | 'bo' | 'be' | 'aw' | 'lean' | 'twist' | 'tilt' | 'crouch' | 'lift';
export type MoveCurves = Curves<KF>;

const cl = (x: number) => THREE.MathUtils.clamp(x, 0, 1);
/** A move's pose at time t (s): legs absolute (rel: added to the gait), arms (a* left, b* right). */
export function poseAt(C: MoveCurves, t: number, relLegs = false): SportPose {
  const c = C.at(t);
  return {
    R: { hip: c.rh ?? 0, knee: c.rk ?? 0, ankle: c.ra ?? 0, out: c.ro ?? 0, turn: c.rt ?? 0, w: cl(c.rw ?? 0), rel: relLegs },
    L: { hip: c.lh ?? 0, knee: c.lk ?? 0, ankle: c.la ?? 0, out: c.lo ?? 0, turn: c.lt ?? 0, w: cl(c.lw ?? 0), rel: relLegs },
    LA: { fwd: c.af ?? 0, out: c.ao ?? 0, elbow: c.ae ?? 0, w: cl(c.aw ?? 0) },
    RA: { fwd: c.bf ?? 0, out: c.bo ?? 0, elbow: c.be ?? 0, w: cl(c.aw ?? 0) },
    crouch: Math.max(0, c.crouch ?? 0), lean: c.lean ?? 0, twist: c.twist ?? 0, tilt: c.tilt ?? 0, lift: c.lift ?? 0,
  };
}

/**
 * The shot (laces, the right foot): the plant beside the ball, the heel whipped up behind (backswing), the leg
 * through with the toes pointed (contact at 0.24 s), the follow-through high across, the arms out for balance and
 * the shoulders turning against the hips, then back into the run.
 */
export const SHOT = new Curves<KF>([
  [0.0, { rw: 0, lw: 0, aw: 0, rh: 0.1, rk: 0.6, ra: 0, ro: 0, rt: 0, lh: 0.2, lk: 0.3, af: 0.1, ao: 0.3, ae: 0.3, bf: 0.1, bo: 0.3, be: 0.3, lean: 0, twist: 0, tilt: 0 }],
  [0.07, { rw: 1, lw: 0.55, aw: 1, rh: -0.3, rk: 1.3, ra: -0.3 }],
  [0.14, { rh: -0.6, rk: 1.85, ra: -0.55, lh: 0.28, lk: 0.38, af: 0.55, ao: 1.15, ae: 0.55, bf: -0.45, bo: 0.55, be: 0.45, lean: -0.06, twist: -0.32, tilt: -0.1 }],
  [0.24, { rh: 0.32, rk: 0.3, ra: -0.8, lh: 0.2, lk: 0.3, af: 0.35, ao: 1.25, bf: -0.2, bo: 0.7, lean: 0.2, twist: 0.05, tilt: -0.22 }],
  [0.36, { rh: 1.3, rk: 0.3, ra: -0.5, ro: -0.12, af: 0.2, ao: 1.0, bf: 0.25, bo: 0.5, lean: 0.12, twist: 0.38, tilt: -0.1 }],
  [0.5, { rw: 0.7, lw: 0.3, aw: 0.6, rh: 0.6, rk: 0.95, ra: -0.1, ro: 0, twist: 0.15, lean: 0.05 }],
  [0.66, { rw: 0, lw: 0, aw: 0, rh: 0.2, rk: 0.6, lean: 0, twist: 0, tilt: 0 }],
]);
/** When the laces meet the ball (measured: the foot is through under the hip a beat after the contact key). */
export const SHOT_CONTACT = 0.27;

/** The pass (inside of the right foot): a short backswing, the foot turned out, through the ball across the body. */
export const PASS = new Curves<KF>([
  [0.0, { rw: 0, lw: 0, aw: 0, rh: 0.1, rk: 0.4, ra: 0, rt: 0, ro: 0, lh: 0.15, lk: 0.3, af: 0.1, ao: 0.4, ae: 0.4, bf: 0, bo: 0.4, be: 0.4, twist: 0, lean: 0 }],
  [0.06, { rw: 1, lw: 0.45, aw: 0.7 }],
  [0.09, { rh: -0.32, rk: 0.75, ra: 0.15, rt: 1.0, ro: 0.15, af: 0.3, ao: 0.8, twist: -0.18 }],
  [0.15, { rh: 0.28, rk: 0.18, ra: 0.2, rt: 1.15, ro: -0.2, twist: 0.12, lean: 0.08 }],
  [0.26, { rh: 0.55, rk: 0.22, rt: 0.95, ro: -0.28, twist: 0.15 }],
  [0.42, { rw: 0, lw: 0, aw: 0, rh: 0.2, rk: 0.4, rt: 0, ro: 0, twist: 0, lean: 0 }],
]);
export const PASS_CONTACT = 0.19;

/**
 * Close-control skill moves (Space with the ball at the feet). The step-over: the right leg lifts across in front
 * of the ball and circles round its outside (the shoulder dropping to the right: the feint), plants wide, then he
 * goes the other way. The drag-back: the sole on top of the ball rolls it back under him while he turns round.
 * The croqueta: a dip and a shuffle, the ball shifted from one foot to the other across the body.
 */
export const STEPOVER = new Curves<KF>([
  [0.0, { rw: 0, aw: 0, rh: 0.1, rk: 0.4, ra: 0, ro: 0, rt: 0, af: 0.2, ao: 0.5, ae: 0.6, bf: 0.2, bo: 0.5, be: 0.6, tilt: 0, twist: 0, crouch: 0.12, lean: 0.1 }],
  [0.08, { rw: 1, aw: 0.8, rh: 0.45, rk: 1.0, ro: -0.3, ra: 0.1, crouch: 0.18 }],
  [0.17, { rh: 0.62, rk: 1.15, ro: -0.05, rt: -0.3, tilt: 0.12, twist: -0.15 }],
  [0.26, { rh: 0.45, rk: 0.95, ro: 0.38, rt: 0.2, tilt: 0.26, twist: -0.25, ao: 0.8, bo: 0.3 }],
  [0.36, { rh: 0.1, rk: 0.45, ro: 0.3, rt: 0.1, tilt: 0.1, twist: 0.1, crouch: 0.22 }],
  [0.46, { rw: 0.4, tilt: -0.2, twist: 0.25, lean: 0.2, ro: 0.1, ao: 0.4, bo: 0.8 }],
  [0.6, { rw: 0, aw: 0, rh: 0.1, rk: 0.4, ro: 0, rt: 0, tilt: 0, twist: 0, crouch: 0.12, lean: 0.1 }],
]);
export const DRAGBACK = new Curves<KF>([
  [0.0, { rw: 0, aw: 0, rh: 0.2, rk: 0.4, ra: 0, ro: 0, af: 0.3, ao: 0.6, ae: 0.6, bf: 0.3, bo: 0.6, be: 0.6, lean: 0.1, crouch: 0.12, twist: 0 }],
  [0.07, { rw: 1, aw: 0.8, rh: 0.42, rk: 0.4, ra: 0.3 }],
  [0.2, { rh: -0.12, rk: 0.85, ra: 0.25, lean: -0.05, crouch: 0.2 }],
  [0.32, { rw: 0.7, rh: 0.1, rk: 0.6, ra: 0, twist: 0.3, crouch: 0.22 }],
  [0.5, { rw: 0, aw: 0, rh: 0.2, rk: 0.4, twist: 0, lean: 0.12, crouch: 0.12 }],
]);
export const CROQUETA = new Curves<KF>([
  [0.0, { aw: 0, af: 0.2, ao: 0.5, ae: 0.6, bf: 0.2, bo: 0.5, be: 0.6, crouch: 0.12, tilt: 0, lean: 0.1 }],
  [0.08, { aw: 0.9, crouch: 0.3, tilt: 0.08 }],
  [0.2, { crouch: 0.34, tilt: 0.2, ao: 0.9, bo: 0.9 }],
  [0.32, { crouch: 0.26, tilt: 0.12 }],
  [0.44, { aw: 0, crouch: 0.12, tilt: 0, ao: 0.5, bo: 0.5 }],
]);
