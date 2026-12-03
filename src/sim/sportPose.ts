// The sports moves as a layer over the gait: written each step by src/sim/balls.ts (kicks, touches, skill moves,
// jump shots, layups, dunks), put on the bones by Player.step after the foot IK. Angles in radians, in the body's
// side view; every part has its own weight, so a move eases in over the run and back out into it.
import * as THREE from 'three';

/** A leg. Absolute: the thigh `hip` from straight down (+ forward), the shin bent `knee` behind it, the foot's
 *  `ankle` (+ toes up) from its rest angle on the shin. `rel`: the same added to the gait's own pose instead.
 *  `out` swings the leg out to its side (- across the body), `turn` the foot out about the vertical. */
export interface LegKey { hip: number; knee: number; ankle: number; out: number; turn: number; w: number; rel?: boolean }
/** An arm (when no ball is in the hands): `fwd` from hanging down (+ forward, pi straight up), `out` spread to its
 *  side, `elbow` bend. */
export interface ArmKey { fwd: number; out: number; elbow: number; w: number }
export interface SportPose {
  L: LegKey | null; R: LegKey | null; LA: ArmKey | null; RA: ArmKey | null;
  /** Both knees bent this much over the gait (close control, a gather), the body lowered to keep the feet down. */
  crouch: number;
  /** Trunk: `lean` + forward, `twist` + chest to his left, `tilt` + over to his right. */
  lean: number; twist: number; tilt: number;
  /** The body raised (m). */
  lift: number;
}
export const pose0 = (): SportPose => ({ L: null, R: null, LA: null, RA: null, crouch: 0, lean: 0, twist: 0, tilt: 0, lift: 0 });

/** What the sports ask of the body besides the pose. */
export interface SportBody {
  /** Run / sprint pace multiplier (on a pitch or court). */
  boost: number;
  /** A heading to turn to (rad) and how fast (rad/s); null: the keys steer. */
  face: number | null; faceRate: number;
  /** A take-off to make on the next grounded step (vertical speed, m/s). */
  jump: { vy: number } | null;
  /** The drift through the air (world m/s) while airborne; null: the run's own. */
  airV: THREE.Vector3 | null;
  /** Stand (the keys don't move him): a gather, a drag-back. */
  still: boolean;
  /** Extra ground speed (world m/s): a side step, a burst. */
  slide: THREE.Vector3 | null;
  pose: SportPose | null;
}
export const body0 = (): SportBody => ({ boost: 1, face: null, faceRate: 10, jump: null, airV: null, still: false, slide: null, pose: null });

/** What a move asks of the body this step (Balls copies it onto Player.sport): `boost` multiplies the pitch's pace;
 *  `jump` set once = take off on the next grounded step at that vertical speed (the player falls at 9.81 m/s²:
 *  apex height vy²/19.62, time to apex vy/9.81); `airV` the drift while airborne (world m/s, replaces the run's). */
export interface MoveOut {
  boost: number; face: number | null; faceRate: number; pose: SportPose | null;
  jump: { vy: number } | null; airV: THREE.Vector3 | null; still: boolean; slide: THREE.Vector3 | null;
}
export const out0 = (): MoveOut => ({ boost: 1, face: null, faceRate: 12, pose: null, jump: null, airV: null, still: false, slide: null });

/** Where the hands go for a ball (Player.ballHands, each drawn frame): the ball's centre (world) and radius, how
 *  it's held, the weight. 'dribble': the hand `hand` (1 right, -1 left) palm down over it, waiting at `low` (m over
 *  the feet) while it's down; 'hold' both palms on its sides; 'shoot' the right hand under / behind it over the head,
 *  the left on its side; 'palm' the right hand on it with the back of the hand along `D` (out of the ball) and the
 *  fingers along `F` (a layup, a dunk), the left hand to `off` (world) at `offW`, or on the ball's left side. */
export interface BallHands {
  ball: THREE.Vector3; r: number; mode: 'hold' | 'dribble' | 'shoot' | 'palm'; w: number;
  hand?: 1 | -1; low?: number; D?: THREE.Vector3; F?: THREE.Vector3; off?: THREE.Vector3 | null; offW?: number;
  /** 'shoot' after the release: the wrist flicked (0..1, the fingers from up to forward and down, open). */
  flick?: number;
  /** Slide in from another hold: `k` 0 = `prev`'s hands, 1 = these (nests: prev may have its own prev). */
  prev?: BallHands | null; k?: number;
}

/**
 * Keyframed curves for a move: each key a time and any numbers; between keys a cubic Hermite through the
 * neighbours' slopes (Catmull-Rom on uneven times), flat at both ends, so the motion flows through the keys
 * instead of stopping on each. Fields a key leaves out carry the previous key's value.
 */
export class Curves<K extends string> {
  private t: number[];
  private v: Record<string, number>[];
  constructor(keys: [number, Partial<Record<K, number>>][]) {
    this.t = keys.map((k) => k[0]);
    const v: Record<string, number>[] = [];
    let last: Record<string, number> = {};
    for (const [, k] of keys) { last = { ...last, ...(k as Record<string, number>) }; v.push(last); }
    // fields first set later hold that value from the start
    const all = new Set(v.flatMap((o) => Object.keys(o)));
    for (const f of all) { const first = v.find((o) => f in o)![f]; for (const o of v) if (!(f in o)) o[f] = first; }
    this.v = v;
  }
  get end() { return this.t[this.t.length - 1]; }
  at(time: number): Record<K, number> {
    const T = this.t, V = this.v, n = T.length, out: Record<string, number> = {};
    if (time <= T[0]) return { ...V[0] } as Record<K, number>;
    if (time >= T[n - 1]) return { ...V[n - 1] } as Record<K, number>;
    let i = 0;
    while (i < n - 2 && time > T[i + 1]) i++;
    const t0 = T[i], t1 = T[i + 1], h = t1 - t0, u = (time - t0) / h;
    const h00 = 2 * u ** 3 - 3 * u ** 2 + 1, h10 = u ** 3 - 2 * u ** 2 + u, h01 = -2 * u ** 3 + 3 * u ** 2, h11 = u ** 3 - u ** 2;
    for (const f of Object.keys(V[i])) {
      const p0 = V[i][f], p1 = V[i + 1][f];
      const m0 = i > 0 ? (V[i + 1][f] - V[i - 1][f]) / (T[i + 1] - T[i - 1]) : 0;
      const m1 = i + 2 < n ? (V[i + 2][f] - V[i][f]) / (T[i + 2] - T[i]) : 0;
      out[f] = h00 * p0 + h10 * h * m0 + h01 * p1 + h11 * h * m1;
    }
    return out as Record<K, number>;
  }
}

export const smooth = (x: number) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };
