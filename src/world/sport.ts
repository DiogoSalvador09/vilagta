// Where the balls can score: the goals (football / futsal / handball) and the basketball hoops, registered by the
// landmarks that build them (complexo, stadium) and read by the balls (src/sim/balls.ts).
import * as THREE from 'three';

/** A goal: the middle of its line on the ground (`c`), into the goal (`n`, level), along the line (`t`), the posts'
 *  inner width, the bar's height, the net's depth (m). */
export interface Goal { c: THREE.Vector3; n: THREE.Vector3; t: THREE.Vector3; w: number; h: number; d: number }
/** A basketball hoop: the rim's centre (world), into the court (level), the rim's inner radius, and whether a shot
 *  from (x, z) counts three. */
export interface Hoop { rim: THREE.Vector3; n: THREE.Vector3; r: number; three: (x: number, z: number) => boolean }

export const GOALS: Goal[] = [];
export const HOOPS: Hoop[] = [];

/** Where the balls start: a football on every pitch's centre spot, basketballs on the court with the hoops. */
export const BALL_SPOTS: { kind: 'foot' | 'basket'; x: number; z: number }[] = [];

/** Raised playing surfaces (a court's paint, the stadium's floor): how far their top stands over the terrain at
 *  (x, z), 0 off them. The balls roll on the terrain's collider and are drawn this much higher. */
export const LIFTS: ((x: number, z: number) => number)[] = [];
export function liftAt(x: number, z: number): number {
  let m = 0;
  for (const f of LIFTS) m = Math.max(m, f(x, z));
  return m;
}
