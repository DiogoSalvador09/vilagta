// The basketball moves' keyframes (driven by src/sim/balls.ts): the jump shot and the fadeaway (the gather, the
// take-off, the legs tucked in the air, the landing), the layup (off the left foot, the right knee driving up), the
// crossover (the dip and the push to the other side), and where the ball is over each (feet frame: up, forward,
// right; `k` the hands from the hold to the shot). Times in s from the click (the crossover: from its start); angles
// as in sportMoves.ts (legs absolute in the side view, + forward; knee bend; ankle + toes up).
import { Curves, type SportPose } from './sportPose';
import type { MoveCurves } from './sportMoves';

type KF = keyof ReturnType<MoveCurves['at']>;
export type BallCurves = Curves<'y' | 'f' | 's' | 'k'>;
const G = 9.81, STEP = 1 / 60;

/** Jump shot: the gather (still, a dip, squaring up to the hoop), the jump asked at JS_GATHER. */
export const JS_GATHER = 0.14, JS_VY = 3.3;
/** The take-off is the step after the ask; the apex vy/g later; down after twice that. */
export const JS_APEX = JS_GATHER + STEP + JS_VY / G, JS_LAND = JS_GATHER + STEP + (2 * JS_VY) / G;

const START: Partial<Record<KF, number>> = { rw: 0, lw: 0, aw: 0, crouch: 0, lean: 0, twist: 0, tilt: 0, rh: 0.15, rk: 0.25, ra: 0, ro: 0, rt: 0, lh: 0.15, lk: 0.25, la: 0, lo: 0, lt: 0 };

/** The jump shot: down into the gather, up off both feet (toes pointed), the knees tucked a little at the top, the
 *  legs reaching for the floor, the knees taking the landing. */
export const JUMPSHOT = new Curves<KF>([
  [0.0, { ...START }],
  [0.1, { crouch: 0.36, lean: 0.14 }],
  [0.15, { crouch: 0.28, lean: 0.1, rw: 0.25, lw: 0.25, rh: 0.05, rk: 0.12, ra: -0.45, lh: 0.05, lk: 0.12, la: -0.45 }],
  [0.22, { crouch: 0, lean: 0.03, rw: 0.95, lw: 0.95, rh: 0.12, rk: 0.25, ra: -0.55, lh: 0.06, lk: 0.2, la: -0.55 }],
  [0.42, { lean: -0.03, rh: 0.42, rk: 0.78, ra: -0.35, lh: 0.28, lk: 0.7, la: -0.35 }],
  [0.6, { rh: 0.36, rk: 0.62, lh: 0.26, lk: 0.58 }],
  [JS_LAND - 0.07, { rw: 0.85, lw: 0.85, lean: 0.03, rh: 0.2, rk: 0.32, ra: -0.12, lh: 0.16, lk: 0.3, la: -0.12 }],
  [JS_LAND + 0.02, { rw: 0, lw: 0, crouch: 0.32, lean: 0.12 }],
  [JS_LAND + 0.16, { crouch: 0.2, lean: 0.08 }],
  [JS_LAND + 0.38, { crouch: 0, lean: 0 }],
]);

/** The fadeaway: the same gather, then away from the hoop, the trunk laid back, the right knee up and the left leg
 *  long under him, upright again for the landing. */
export const FADE = new Curves<KF>([
  [0.0, { ...START }],
  [0.1, { crouch: 0.36, lean: 0.08 }],
  [0.15, { crouch: 0.26, lean: -0.02, rw: 0.25, lw: 0.25, rh: 0.1, rk: 0.15, ra: -0.45, lh: 0.05, lk: 0.1, la: -0.45 }],
  [0.24, { crouch: 0, lean: -0.2, rw: 1, lw: 1, rh: 0.6, rk: 0.95, ra: -0.4, lh: 0.1, lk: 0.12, la: -0.5 }],
  [0.44, { lean: -0.32, rh: 0.95, rk: 1.25, ra: -0.35, lh: 0.18, lk: 0.16, la: -0.45, tilt: 0.04 }],
  [0.62, { lean: -0.3, rh: 0.85, rk: 1.1 }],
  [JS_LAND - 0.07, { rw: 0.85, lw: 0.85, lean: -0.12, tilt: 0, rh: 0.32, rk: 0.42, ra: -0.12, lh: 0.14, lk: 0.28, la: -0.12 }],
  [JS_LAND + 0.02, { rw: 0, lw: 0, crouch: 0.3, lean: 0.06 }],
  [JS_LAND + 0.16, { crouch: 0.2, lean: 0.05 }],
  [JS_LAND + 0.38, { crouch: 0, lean: 0 }],
]);

/** The ball over a jump shot / fadeaway: into the chest for the gather, up past the face to the set point over the
 *  forehead, the hands round from the hold to the shot on the way up. */
export const JS_BALL: BallCurves = new Curves<'y' | 'f' | 's' | 'k'>([
  [0.0, { y: 1.12, f: 0.36, s: 0.02, k: 0 }],
  [JS_GATHER, { y: 1.18, f: 0.33, s: 0.04, k: 0 }],
  [JS_GATHER + 0.12, { y: 1.62, f: 0.3, s: 0.06, k: 0.65 }],
  [JS_GATHER + 0.24, { y: 1.92, f: 0.24, s: 0.07, k: 1 }],
  [JS_APEX, { y: 2.03, f: 0.22, s: 0.07, k: 1 }],
]);

/** Layup: the plant (a beat on the left foot), the jump asked at LAY_JUMP. */
export const LAY_JUMP = 0.06, LAY_VY = 3.7;
export const LAY_APEX = LAY_JUMP + STEP + LAY_VY / G, LAY_LAND = LAY_JUMP + STEP + (2 * LAY_VY) / G;
/** Released a touch before the top, off the fingertips. */
export const LAY_REL = LAY_APEX - 0.03;

/** The layup: off the left foot, the right knee driving up, the left leg trailing with the toes pointed, down onto
 *  both feet. */
export const LAYUP = new Curves<KF>([
  [0.0, { ...START, rh: 0.3, rk: 0.5, lh: 0, lk: 0.2 }],
  [LAY_JUMP, { crouch: 0.14, lean: 0.14, rw: 0.55, lw: 0.55, rh: 0.65, rk: 1.05, ra: -0.1, lh: -0.12, lk: 0.25, la: -0.2 }],
  [LAY_JUMP + 0.14, { crouch: 0, lean: 0.06, rw: 1, lw: 1, rh: 1.3, rk: 1.6, ra: -0.3, lh: -0.25, lk: 0.32, la: -0.6 }],
  [LAY_APEX, { lean: -0.02, tilt: -0.06, rh: 1.45, rk: 1.75, ra: -0.35, lh: -0.1, lk: 0.5, la: -0.5 }],
  [LAY_APEX + 0.17, { lean: 0.02, tilt: 0, rh: 1.0, rk: 1.2, lh: 0.05, lk: 0.55, la: -0.3 }],
  [LAY_LAND - 0.07, { rw: 0.85, lw: 0.85, rh: 0.42, rk: 0.55, ra: -0.1, lh: 0.15, lk: 0.35, la: -0.1 }],
  [LAY_LAND + 0.02, { rw: 0, lw: 0, crouch: 0.3, lean: 0.12 }],
  [LAY_LAND + 0.2, { crouch: 0.14, lean: 0.06 }],
  [LAY_LAND + 0.36, { crouch: 0, lean: 0 }],
]);

/** The ball over a layup: up to the chest with both hands, past the right shoulder, the right arm long over the head
 *  (the ball on the palm); `k` 0 the hold, 1 the palm. */
export const LAY_BALL: BallCurves = new Curves<'y' | 'f' | 's' | 'k'>([
  [0.0, { y: 1.12, f: 0.36, s: 0.02, k: 0 }],
  [LAY_JUMP + 0.04, { y: 1.22, f: 0.34, s: 0.05, k: 0 }],
  [LAY_JUMP + 0.17, { y: 1.68, f: 0.3, s: 0.16, k: 0.7 }],
  [LAY_REL, { y: 2.22, f: 0.36, s: 0.17, k: 1 }],
]);

/** Crossover: the ball from one hand across low in front of him to the other (drawn crossing to his left: the caller
 *  mirrors it), the dip, the push off the outside leg and the step across; added on the dribble's pose. */
export const CROSS_T = 0.35;
export const CROSS = new Curves<KF>([
  [0.0, { rw: 0, lw: 0, aw: 0, crouch: 0, lean: 0, tilt: 0, twist: 0, rh: 0, rk: 0, ra: 0, ro: 0, rt: 0, lh: 0, lk: 0, la: 0, lo: 0, lt: 0, af: 0.45, ao: 0.32, ae: 1.05, bf: 0.45, bo: 0.32, be: 1.05 }],
  [0.08, { crouch: 0.2, lean: 0.16, tilt: 0.07, twist: 0.08, rw: 0.85, lw: 0.85, aw: 0.75, ro: 0.2, rk: 0.12, lo: 0.04 }],
  [0.18, { crouch: 0.28, lean: 0.2, tilt: -0.08, twist: -0.06, ro: 0.06, rk: 0.05, lo: 0.24, lk: 0.18 }],
  [0.27, { crouch: 0.17, lean: 0.15, tilt: -0.11, twist: -0.12, lo: 0.1, lk: 0.08, ro: -0.04 }],
  [CROSS_T, { rw: 0, lw: 0, aw: 0, crouch: 0, lean: 0, tilt: 0, twist: 0, ro: 0, lo: 0, lk: 0, rk: 0 }],
]);

/** A pose seen in the mirror (left and right swapped): a crossover to the right from the one drawn to the left. */
export function mirror(p: SportPose): SportPose {
  return { ...p, L: p.R, R: p.L, LA: p.RA, RA: p.LA, twist: -p.twist, tilt: -p.tilt };
}
