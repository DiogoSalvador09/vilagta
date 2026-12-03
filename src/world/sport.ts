// Where the balls can score: the goals (football / futsal / handball) and the basketball hoops, registered by the
// landmarks that build them (complexo, stadium) and read by the balls (src/sim/balls.ts).
import * as THREE from 'three';

/** A goal: the middle of its line on the ground (`c`), into the goal (`n`, level), along the line (`t`), the posts'
 *  inner width, the bar's height, the net's depth (m); `home`: the pitch's centre spot (a scored ball goes back
 *  there; null: to where the ball started). */
export interface Goal { c: THREE.Vector3; n: THREE.Vector3; t: THREE.Vector3; w: number; h: number; d: number; home?: THREE.Vector3 | null }

/** A pitch or court the balls can't leave (invisible walls round it and a ceiling, for the balls only; nothing
 *  else feels them): its centre and axes, `sd` the signed distance (m) from its edge in its own frame (a along u,
 *  b across; < 0 inside), the ceiling over the centre's ground (m). */
export interface Cage { cx: number; cz: number; ux: number; uz: number; sd: (a: number, b: number) => number; top: number }
/** A rectangle's edge, half length ha along u and half width hb. */
export const boxSd = (ha: number, hb: number) => (a: number, b: number) => Math.max(Math.abs(a) - ha, Math.abs(b) - hb);
export const CAGES: Cage[] = [];
/** A basketball hoop: the rim's centre (world), into the court (level), the rim's inner radius, whether a shot
 *  from (x, z) counts three, and whether (x, z) is in its key (the garrafão: a dunk starts there). */
export interface Hoop { rim: THREE.Vector3; n: THREE.Vector3; r: number; three: (x: number, z: number) => boolean; key: (x: number, z: number) => boolean }

/** The pitches and courts (football, futsal, basketball, the stadium's grass): on one the player runs quicker. */
export const PITCHES: ((x: number, z: number) => boolean)[] = [];
export function onPitch(x: number, z: number): boolean {
  for (const f of PITCHES) if (f(x, z)) return true;
  return false;
}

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
