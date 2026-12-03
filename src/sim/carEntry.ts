// Getting into / out of the car's driver seat: hand-authored keys (car frame: +x = the car's left / driver's side,
// +z = forward, heights above the ground under the wheels). Played by Player.tickSeated on top of the idle clip with
// IK: pelvis on its path, feet planted on the ground / lifted over the sill into the footwell, hands on the handle,
// the door edge and the wheel, the door swung by the same clock.
//
// The door is big (hinge at z 0.86, rear edge at z -0.40, so it sweeps 1.26 m) and the handle sits 0.5 m in front
// of its rear edge: you can't stand at the handle while it swings. So, like a real person: pull the handle, step
// back out of its arc, push the edge the rest of the way, then step into the opening, right (inboard) leg first,
// duck under the roof line (1.39 m) onto the seat, bring the left leg in, pull the door shut, hands to the wheel.
import type { Key } from './seqKit';

export const CAR = {
  /** Where the walk ends: beside the handle, just behind the door, facing forward-in. */
  p0: [1.18, -0.30] as const, y0: -0.3,
  /** Hinge of the driver's door (x, z). */
  hinge: [0.86, 0.86] as const,
  /** Pelvis height on the seat (car root y): sunk into the foam so the head clears the low roof. */
  seatY: 0.56,
  /** Steering-wheel grips (car frame, root y). */
  wheelL: [0.52, 0.98, 0.03] as const, wheelR: [0.24, 0.98, 0.03] as const,
};

/** A point on the driver's door at angle a (rad open): r back from the hinge, off out from its skin, at root y. */
export function doorPt(a: number, r: number, y: number, off = 0.06): [number, number, number] {
  const [hx, hz] = CAR.hinge, c = Math.cos(a), s = Math.sin(a);
  return [hx + off * c + r * s, y, hz + off * s - r * c];
}

export interface CarClip {
  dur: number;
  /** pelvis: t, x, z, seat (0 standing .. 1 on the seat), extra drop (m) */
  pel: Key[];
  /** body yaw in the car frame (0 = facing forward) */
  yaw: Key[];
  /** torso fold (rad, + forward = duck, - = recline into the backrest) */
  duck: Key[];
  /** door angle (rad) */
  door: Key[];
  /** ankles: t, x, h (above ground), z, yaw */
  L: Key[]; R: Key[];
}

// feet beside the body: left = (cos y, -sin y) * 0.1 from the pelvis line, right the opposite
const feet = (x: number, z: number, y: number, w = 0.1) => ({
  L: [x + Math.cos(y) * w, 0, z - Math.sin(y) * w, y] as const,
  R: [x - Math.cos(y) * w, 0, z + Math.sin(y) * w, y] as const,
});
const P0 = feet(1.18, -0.30, -0.3), P1 = feet(1.30, -0.62, -0.2), B = feet(1.13, -0.15, 0.25);
const IN_L = [0.30, 0.2, 0.40, 0] as const, IN_R = [0.50, 0.2, 0.42, 0] as const;

export const CAR_IN: CarClip = {
  dur: 2.15,
  pel: [[0, 1.18, -0.30, 0, 0], [0.3, 1.18, -0.30, 0, 0.02], [0.6, 1.30, -0.62, 0, 0], [0.75, 1.30, -0.62, 0, 0],
    [1.05, 1.13, -0.15, 0, 0], [1.2, 1.09, -0.22, 0.45, 0.04], [1.42, 0.84, -0.34, 1, 0.1], [1.62, 0.55, -0.32, 1, 0.04], [1.74, 0.42, -0.24, 1, 0.08], [1.9, 0.38, -0.2, 1, 0]],
  yaw: [[0, -0.3], [0.3, -0.32], [0.6, -0.2], [0.75, -0.2], [1.05, 0.25], [1.3, 0.7], [1.5, 0.6], [1.78, 0]],
  duck: [[0, 0], [0.25, 0.12], [0.6, 0.04], [1.0, 0.1], [1.3, 0.8], [1.5, 0.65], [1.66, 0.25], [1.82, -0.5], [1.95, -0.75]],
  door: [[0, 0], [0.22, 0], [0.42, 0.15], [0.7, 0.75], [0.95, 1.1], [1.72, 1.1], [1.92, 0.4], [2.02, 0]],
  // the first key is replaced by where the foot really is when the walk ends
  L: [[0, ...P0.L], [0.14, ...P0.L], [0.32, ...P0.L], [0.47, ...P1.L], [0.92, ...P1.L], [1.06, ...B.L], [1.45, ...B.L],
    [1.58, 1.02, 0.47, -0.08, 0.1], [1.68, 0.72, 0.42, 0.16, 0], [1.8, ...IN_L]],
  R: [[0, ...P0.R], [0.14, ...P0.R], [0.46, ...P0.R], [0.6, ...P1.R], [0.76, ...P1.R], [0.9, ...B.R], [1.15, ...B.R],
    [1.27, 0.98, 0.45, -0.06, 0.2], [1.36, 0.72, 0.42, 0.14, 0.05], [1.47, ...IN_R]],
};

const BX = feet(1.13, -0.15, 0.3), PX = feet(1.40, -0.50, 0.1), PE = feet(1.40, -0.50, 1.6);
export const CAR_OUT: CarClip = {
  dur: 1.75,
  pel: [[0, 0.38, -0.2, 1, 0], [0.3, 0.40, -0.22, 1, 0.08], [0.58, 0.62, -0.32, 1, 0.06], [0.8, 0.92, -0.3, 0.75, 0.1],
    [1.0, 1.13, -0.15, 0, 0], [1.15, 1.13, -0.15, 0, 0], [1.45, 1.40, -0.50, 0, 0]],
  yaw: [[0, 0], [0.3, 0.3], [0.6, 0.8], [1.0, 0.35], [1.15, 0.3], [1.45, 0.1], [1.75, 1.6]],
  duck: [[0, -0.75], [0.14, -0.55], [0.3, 0.05], [0.45, 0.45], [0.6, 0.6], [0.78, 0.78], [1.0, 0.2], [1.15, 0.05], [1.4, 0]],
  door: [[0, 0], [0.12, 0], [0.35, 0.45], [0.6, 1.1], [1.05, 1.1], [1.27, 0.5], [1.42, 0]],
  L: [[0, ...IN_L], [0.2, ...IN_L], [0.32, 0.72, 0.42, 0.18, 0.1], [0.42, 1.0, 0.47, -0.05, 0.25], [0.53, ...BX.L],
    [1.15, ...BX.L], [1.3, ...PX.L], [1.48, ...PX.L], [1.62, ...PE.L]],
  R: [[0, ...IN_R], [0.5, ...IN_R], [0.62, 0.70, 0.42, 0.16, 0.1], [0.72, 0.96, 0.48, 0.0, 0.25], [0.86, ...BX.R],
    [1.28, ...BX.R], [1.43, ...PX.R], [1.6, ...PX.R], [1.75, ...PE.R]],
};
