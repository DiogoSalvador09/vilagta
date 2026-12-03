// Balls: a football on every pitch's centre spot, basketballs on the court with the hoops (src/world/sport.ts).
// Rapier dynamic spheres (real size and weight, bouncy, rolling, solid against the town, posts, boards and rims);
// the player's body doesn't push them physically (his controller and capsule ignore their collision bit): the
// touches are scripted here, so they are controlled. Running into a football dribbles it (a touch ahead of the
// feet), left mouse kicks it where the camera looks; walking into a basketball with empty hands picks it up, he
// dribbles it walking and holds it standing, left mouse shoots it at the hoop in front of him (a ballistic shot
// with some error, longer and on the move less sure) or throws it. Goals and baskets count.
import * as THREE from 'three';
import type RAPIER from '@dimforge/rapier3d-compat';
import type { Physics } from './physics';
import { BALL_SPOTS, CAGES, GOALS, HOOPS, liftAt, type Goal, type Hoop } from '../world/sport';
import { out0, pose0, smooth, type BallHands, type MoveOut, type SportBody, type SportPose } from './sportPose';
import { CROQUETA, DRAGBACK, PASS, PASS_CONTACT, SHOT, SHOT_CONTACT, STEPOVER, poseAt, type MoveCurves } from './sportMoves';
import { CROSS, CROSS_T, FADE, JS_BALL, JS_GATHER, JS_VY, JUMPSHOT, LAY_BALL, LAY_JUMP, LAY_REL, LAY_VY, LAYUP, mirror, type BallCurves } from './basketMoves';
import { DUNK_NEXT, Dunk, type DunkFrame, type DunkKind, type DunkMe } from './dunk';
export type { BallHands } from './sportPose';

/** What the moves read each frame (main.ts): left mouse held, right mouse held (`alt`), Space pressed (latched
 *  until a step reads it), Shift held, W/S and A/D (-1..1), where the camera looks, the pitch's pace. */
export interface SportIn { fire: boolean; alt: boolean; space: boolean; sprint: boolean; fwd: number; side: number; camDir: THREE.Vector3; boost: number }
/** A kick going: time in, pass or shot, its power and overcharge, the direction (level), the camera's pitch, the
 *  side key at the release (curl), the ball being brought to the foot, kicked yet. */
interface Kick { t: number; kind: 'pass' | 'shot'; p: number; over: number; dir: THREE.Vector3; pitch: number; side: number; ball: Ball | null; done: boolean; C: MoveCurves; Tc: number }
/** A skill move in close control: time in, which, its side (the croqueta's), the heading it started on. */
interface Trick { kind: 'stepover' | 'dragback' | 'croqueta'; t: number; side: number; yaw0: number; C: MoveCurves }
/** Close control (right mouse held, the football glued to the feet): the ball, time in, a skill move going. */
interface Ctl { b: Ball; t: number; trick: Trick | null; burst: number }

/** The balls' collision membership: the player's movement and capsule leave it out. */
export const BALL_BIT = 0x0010;
const GROUPS = (BALL_BIT << 16) | 0xffff;
const G = 9.81;

type Kind = 'foot' | 'basket';
/** Size, mass, bounce; `lin` the air's drag (1/s), `roll` the ground's rolling resistance (1/s, doubled when slow). */
const SPEC: Record<Kind, { r: number; m: number; e: number; lin: number; ang: number; roll: number }> = {
  foot: { r: 0.11, m: 0.43, e: 0.62, lin: 0.06, ang: 0.5, roll: 0.55 },
  basket: { r: 0.12, m: 0.62, e: 0.8, lin: 0.02, ang: 0.3, roll: 0.35 },
};
/** The player's body as the balls feel it: capsule radius (m), the dribbling hand's top height. */
const BODY_R = 0.3, DRIB_H = 0.92;
/** The held ball in the feet's frame: up, forward, to his right (m). */
interface Off { y: number; f: number; s: number }
/**
 * A basketball shot from the click to the landing: a jump shot / fadeaway (gather, jump, released when left mouse
 * is let go: best at the top), a layup (off one foot, released by itself near the top), a quick 'set' shot or throw
 * (in the air, no hoop). Times from the click (s).
 */
interface Shot {
  kind: 'jump' | 'fade' | 'layup' | 'set';
  t: number; hoop: Hoop | null; v: THREE.Vector3; three: boolean; es: number; ey: number;
  C: MoveCurves | null; B: BallCurves | null;
  /** The jump: asked at, its speed, asked yet, the take-off (-1 not yet), the top (expected until the take-off),
   *  the landing (-1 not yet), how late the take-off came against the curves. */
  jumpAt: number; vy: number; asked: boolean; tOff: number; apex: number; land: number; late: number;
  /** Left mouse let go at, released at (-1: not yet), the error's scale from the timing. */
  letGo: number; rel: number; mult: number;
  /** The green (perfect) window's half-width round the top of the jump (s): narrower from further out. */
  green: number;
  drift: THREE.Vector3 | null;
  /** The ball and the hands when he clicked (it goes from there into the shot). */
  from: Off; fromDrib: number; fromHand: 1 | -1;
}
const FOLLOW_T = 0.55;

/** The controls list on the right of the HUD (pt-PT): each row the move and its keys. */
const keyRows = (rows: [string, string][]) => rows.map(([a, k]) => `<div>${a}&nbsp;&nbsp;${k}</div>`).join('');
const LMB = '<kbd>botão esq.</kbd>', RMB = '<kbd>botão dir.</kbd>';
const HINT_FOOT = keyRows([
  ['Passe', `${LMB} toque`],
  ['Remate', `manter ${LMB}`],
  ['Efeito no remate', '<kbd>A</kbd>/<kbd>D</kbd>'],
  ['Conduzir', `manter ${RMB}`],
]);
const HINT_CTL = keyRows([
  ['Passe / remate', LMB],
  ['Efeito no remate', '<kbd>A</kbd>/<kbd>D</kbd>'],
  ['Finta', '<kbd>Espaço</kbd>'],
  ['Croqueta', '<kbd>A</kbd>/<kbd>D</kbd> + <kbd>Espaço</kbd>'],
  ['Puxada', '<kbd>S</kbd> + <kbd>Espaço</kbd>'],
]);
const HINT_BASKET = keyRows([
  ['Lançamento (largar no topo)', `manter ${LMB}`],
  ['Fadeaway', `<kbd>S</kbd> + ${LMB}`],
  ['Bandeja (a correr ao cesto)', LMB],
  ['Afundanço (no garrafão)', `<kbd>Shift</kbd> + ${LMB}`],
  ['Crossover', RMB],
]);

/** The launch speed at elevation th (rad) that brings the ball's centre down through the rim's middle (dist m on,
 *  dy m up from the release) as the physics really flies it: gravity and the ball's linear damping, stepped at the
 *  physics' 60 Hz (so a perfect release can't fall short); by bisection round the drag-free answer. */
function aimSpeed(dist: number, dy: number, th: number, lin: number): number {
  const c = Math.cos(th), sn = Math.sin(th), dt = 1 / 60, k = 1 / (1 + dt * lin);
  // how far on it comes down through the rim's height (-1: it never gets up there)
  const reach = (sp: number) => {
    let x = 0, y = 0, vx = sp * c, vy = sp * sn;
    for (let i = 0; i < 600; i++) {
      vy -= G * dt; vx *= k; vy *= k;
      const nx = x + vx * dt, ny = y + vy * dt;
      if (vy < 0 && y >= dy && ny < dy) return x + ((nx - x) * (y - dy)) / (y - ny);
      x = nx; y = ny;
    }
    return -1;
  };
  const sp0 = Math.sqrt((G * dist * dist) / (2 * c * c * Math.max(0.05, dist * Math.tan(th) - dy)));
  let lo = sp0 * 0.85, hi = sp0 * 1.3;
  for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2; if (reach(m) < dist) lo = m; else hi = m; }
  return (lo + hi) / 2;
}

interface Ball {
  kind: Kind; r: number; body: RAPIER.RigidBody; mesh: THREE.Mesh; home: THREE.Vector3;
  /** Time since the player last touched it (s). */
  touchT: number;
  prev: THREE.Vector3;
  /** A basketball shot in flight: where from (3 points?), at which hoop, a dunk. */
  shot: { three: boolean; hoop: Hoop; dunk?: boolean } | null;
  /** Inside a goal's net (came in through the mouth). */
  inGoal: number;
  /** A goal scored with it: seconds left before it goes back to the pitch's centre spot. */
  scored: number;
  scoredIn: Goal | null;
}
/** The player as the balls need him: feet, heading, on foot, hands free (no gun, no move going), on the ground. */
export interface BallPlayer { pos: THREE.Vector3; yaw: number; active: boolean; free: boolean; grounded?: boolean; phase?: number }

export class Balls {
  readonly group = new THREE.Group();
  readonly balls: Ball[] = [];
  held: Ball | null = null;
  /** Things to tell the player (goal, basket). */
  onSay?: (text: string) => void;
  /** A dunk hits the rim (a camera kick). */
  onSlam?: () => void;
  /** The hands, for a held ball (or the follow-through after a shot); null when none. */
  hands: BallHands | null = null;
  private pPrev = new THREE.Vector3();
  private pOk = false;
  private pVel = new THREE.Vector3();
  /** The dribble: its phase (cycles: 0 the ball up in the hand, 0.5 on the floor), how much he dribbles (0 holds
   *  it), the hand (1 right, -1 left), bounces per stride cycle, the gait's cycle rate (Hz) and last phase. */
  private phase = 0;
  private dribW = 0;
  private hand: 1 | -1 = 1;
  private nB = 2;
  private gF = 1;
  private gPrev = -1;
  /** The game's gait phase (Player.gaitPhase: 0 left foot forward, 0.5 right): the bounces go with the strides. */
  gait: (() => number) | null = null;
  /** A crossover going (time, from which hand to which, the ball where it started, from a standing hold); one asked
   *  (s waiting for the ball to come up into the hand, -1 none); right mouse last step. */
  private cross: { t: number; from: 1 | -1; to: 1 | -1; off: Off; standing: boolean } | null = null;
  private crossQ = -1;
  private altPrev = false;
  /** A shot from the click to the landing (see Shot). */
  private shooting: Shot | null = null;
  /** The follow-through after a release (s left), the hold it follows (the shot's wrist flick, a layup's palm), the
   *  ball's place at the release (feet frame). */
  private follow = 0;
  private followKind: 'shoot' | 'palm' = 'shoot';
  private followOff: Off = { y: 2.05, f: 0.25, s: 0.07 };
  /** The shot meter frozen after a release (s left, the bar, colour, the verdict). */
  private meterHold: { t: number; v: number; zone: [number, number]; color: string; label: string } | null = null;
  /** The body's crouch and lean as the moves last set them (the held ball goes with them). */
  private poseNow = { crouch: 0, lean: 0 };
  private points = 0;
  private tidyT = 0;
  /** The player's sport hooks (pace, heading, pose...), set by the game. */
  body: SportBody | null = null;
  /** The controls to show (html), null none. */
  hint: string | null = null;
  /** The meter to show (a shot's power), null none. */
  meter: { v: number; zone?: [number, number] | null; label: string; color?: string } | null = null;
  private inp: SportIn = { fire: false, alt: false, space: false, sprint: false, fwd: 0, side: 0, camDir: new THREE.Vector3(0, 0, 1), boost: 1 };
  /** Left mouse held at a football (s); null: not charging. */
  private charge: number | null = null;
  /** A or D pressed at any time while charging: the way the shot bends (-1 / 1; 0 none). */
  private chargeSide = 0;
  private kick: Kick | null = null;
  /** A dunk going (src/sim/dunk.ts), its last step; the next one's kind (they take turns). */
  private dunk: Dunk | null = null;
  private dunkFr: DunkFrame | null = null;
  private dunkNext: DunkKind = 'power';
  private ctl: Ctl | null = null;
  /** Close control's posture weight (eases in and out); the pitch run's. */
  private ctlW = 0;
  private runW = 0;
  /** A move going (no cigar then). */
  get busy() { return this.charge !== null || !!this.kick || !!this.dunk || !!this.ctl; }
  /** Space goes to the moves (a skill move with the ball at his feet), not to a jump. */
  get wantsSpace() { return !!this.ctl; }

  constructor(phys: Physics, private heightAt: (x: number, z: number) => number, extra: { kind: Kind; x: number; z: number }[] = []) {
    this.group.name = 'balls';
    const geo = { foot: new THREE.SphereGeometry(SPEC.foot.r, 28, 18), basket: new THREE.SphereGeometry(SPEC.basket.r, 28, 18) };
    const mat = {
      foot: new THREE.MeshStandardMaterial({ map: footballTexture(), roughness: 0.55, metalness: 0 }),
      basket: new THREE.MeshStandardMaterial({ map: basketballTexture(), roughness: 0.78, metalness: 0 }),
    };
    for (const s of [...BALL_SPOTS, ...extra]) {
      const sp = SPEC[s.kind], { R, world } = phys;
      const y = heightAt(s.x, s.z) + sp.r + 0.25;
      const body = world.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(s.x, y, s.z)
        .setLinearDamping(sp.lin).setAngularDamping(sp.ang).setCcdEnabled(true));
      world.createCollider(R.ColliderDesc.ball(sp.r).setDensity(sp.m / ((4 / 3) * Math.PI * sp.r ** 3)).setFriction(0.7)
        .setRestitution(sp.e).setRestitutionCombineRule(R.CoefficientCombineRule.Max).setCollisionGroups(GROUPS), body);
      const mesh = new THREE.Mesh(geo[s.kind], mat[s.kind]);
      mesh.castShadow = true; mesh.receiveShadow = true;
      mesh.name = s.kind === 'foot' ? 'football' : 'basketball';
      mesh.position.set(s.x, y, s.z);
      this.group.add(mesh);
      this.balls.push({ kind: s.kind, r: sp.r, body, mesh, home: new THREE.Vector3(s.x, y, s.z), touchT: 9, prev: new THREE.Vector3(s.x, y, s.z), shot: null, inGoal: 0, scored: 0, scoredIn: null });
    }
  }

  /** Each physics step (before the world steps), after the player has moved. */
  step(h: number, me: BallPlayer) {
    if (me.active) {
      if (this.pOk) this.pVel.subVectors(me.pos, this.pPrev).divideScalar(h);
      if (!this.pOk || this.pVel.lengthSq() > 400) this.pVel.set(0, 0, 0);
      this.pPrev.copy(me.pos); this.pOk = true;
    } else { this.pOk = false; this.pVel.set(0, 0, 0); }
    if (this.held && (!me.active || !me.free)) this.drop();
    this.moves(h, me);
    const p = new THREE.Vector3();
    for (const b of this.balls) {
      if (b === this.held) continue;
      b.touchT += h;
      const t = b.body.translation();
      p.set(t.x, t.y, t.z);
      if (me.active && b !== this.kick?.ball && b !== this.ctl?.b) this.touch(b, p, me);
      this.roll(b, p, h);
      this.magnus(b, p, h);
      this.nets(b, p, h);
      this.hoops(b, p, h);
      this.cage(b, p);
      b.prev.copy(p);
      if (b.scored > 0 && (b.scored -= h) <= 0) this.toCentre(b);
    }
    this.carry(h, me);
    // now and then: balls far from home and from the player go back (a lost ball, one that fell through)
    this.tidyT += h;
    if (this.tidyT > 2) {
      this.tidyT = 0;
      for (const b of this.balls) {
        if (b === this.held) continue;
        const t = b.body.translation();
        const lost = t.y < this.heightAt(t.x, t.z) - 4;
        const away = Math.hypot(t.x - b.home.x, t.z - b.home.z) > 3 && Math.hypot(t.x - me.pos.x, t.z - me.pos.z) > 120 && b.home.distanceTo(me.pos) > 120;
        if (lost || away) this.reset(b);
      }
    }
  }

  /** The player's body against a ball: a dribbling touch, a bounce off him, a basketball picked up. */
  private touch(b: Ball, p: THREE.Vector3, me: BallPlayer) {
    // (a basketball just let go of is still at his hands: his body mustn't nudge it off its aimed arc)
    if (b.kind === 'basket' && this.follow > 0) return;
    const dx = p.x - me.pos.x, dz = p.z - me.pos.z, dist = Math.hypot(dx, dz), above = p.y - me.pos.y;
    if (above > 1.95 + b.r || above < -0.4) return;
    const reach = BODY_R + b.r;
    if (dist > reach + 0.15) return;
    const v = b.body.linvel();
    if (b.kind === 'basket' && me.free && !this.held && !this.shooting && !this.dunk && this.follow <= 0 && b.touchT > 0.6 && above < 1.6 && Math.hypot(v.x, v.y, v.z) < 8) { this.pick(b); return; }
    if (dist > reach) return;
    const nx = dist > 1e-4 ? dx / dist : Math.sin(me.yaw), nz = dist > 1e-4 ? dz / dist : Math.cos(me.yaw);
    const pv = this.pVel, sp = Math.hypot(pv.x, pv.z);
    const vn = (v.x - pv.x) * nx + (v.z - pv.z) * nz;
    if (b.kind === 'foot' && above < 0.5 && sp > 0.6 && pv.x * nx + pv.z * nz > 0.35 * sp && b.touchT > 0.16) {
      // a touch: on ahead of the feet, a little faster than the run (sprinting: further), rolling
      const fx = pv.x / sp, fz = pv.z / sp;
      let ux = fx * 0.82 + nx * 0.18, uz = fz * 0.82 + nz * 0.18;
      const ul = Math.hypot(ux, uz); ux /= ul; uz /= ul;
      const s = sp * (sp > 4.5 ? 1.45 : 1.25) + 0.7;
      b.body.setLinvel({ x: ux * s, y: Math.max(v.y, 0.3), z: uz * s }, true);
      b.body.setAngvel({ x: (uz * s) / b.r, y: 0, z: (-ux * s) / b.r }, true);
      b.touchT = 0;
    } else if (vn < 0) {
      // off his body (much heavier): the speed toward him comes back off at 45%, the rest goes on
      const k = -1.45 * vn;
      b.body.setLinvel({ x: v.x + k * nx, y: v.y, z: v.z + k * nz }, true);
      b.touchT = 0;
    }
    const push = reach - dist;
    if (push > 0.01) b.body.setTranslation({ x: p.x + nx * push, y: p.y, z: p.z + nz * push }, true);
  }

  /** Each frame, before the physics: the buttons and keys the moves read. */
  input(i: SportIn) { this.inp = { ...i, space: i.space || this.inp.space }; }

  /**
   * Left mouse pressed, on foot with empty hands: the basketball in hand shoots; a football near the feet starts a
   * kick (a tap passes, a hold charges a shot: the meter). True if it took the click (no punch then).
   */
  press(me: BallPlayer, camDir: THREE.Vector3): boolean {
    if (!me.active || !me.free) return false;
    if (this.held) return this.click(me, camDir);
    if (this.kick || this.charge !== null) return true;
    if (!this.footNear(me.pos, 2.6)) return false;
    this.charge = 0; this.chargeSide = 0;
    return true;
  }

  /** The nearest football on the ground within `reach` (m, level) of a point. */
  private footNear(at: THREE.Vector3, reach: number): Ball | null {
    let best: Ball | null = null, bd = reach;
    for (const b of this.balls) {
      if (b.kind !== 'foot' || b.scored > 0) continue;
      const t = b.body.translation(), d = Math.hypot(t.x - at.x, t.z - at.z);
      if (d < bd && t.y - at.y < 0.8 && t.y - at.y > -0.6) { bd = d; best = b; }
    }
    return best;
  }

  /** The moves each step (each writes `o`, copied onto the player's sport hooks): the football's (charge, kick,
   *  close control, skill moves), the held basketball's, a dunk's; the meter. */
  private moves(h: number, me: BallPlayer) {
    const I = this.inp, sb = this.body, o = out0();
    if (!me.active || !me.free) { this.charge = null; this.kick = null; }
    this.footMoves(h, me, o);
    this.basketMoves(h, me, o);
    this.dunkMove(h, me, o);
    // on a pitch, running hard with nothing else going: a player's run (a little lower, leaning into it)
    const sp = Math.hypot(this.pVel.x, this.pVel.z);
    this.runW += ((I.boost > 1 && !o.pose && sp > 3.5 && me.active ? 1 : 0) - this.runW) * Math.min(1, h * 4);
    if (!o.pose && this.runW > 0.02) o.pose = { L: null, R: null, LA: null, RA: null, crouch: 0.07 * this.runW, lean: 0.1 * this.runW, twist: 0, tilt: 0, lift: 0 };
    this.inp.space = false;
    if (sb) {
      sb.boost = I.boost * o.boost; sb.face = o.face; sb.faceRate = o.faceRate; sb.pose = o.pose;
      if (o.jump) sb.jump = o.jump;
      sb.airV = o.airV; sb.still = o.still; sb.slide = o.slide;
    }
  }

  /** The held basketball's moves (dribble, crossover, jump shot / fadeaway, layup): write `o`. */
  private basketMoves(h: number, me: BallPlayer, o: MoveOut) {
    const I = this.inp, altEdge = I.alt && !this.altPrev;
    this.altPrev = I.alt;
    if (this.dunk) { this.cross = null; this.crossQ = -1; return; }
    const f = new THREE.Vector3(Math.sin(me.yaw), 0, Math.cos(me.yaw)), right = new THREE.Vector3(-f.z, 0, f.x);
    const s = this.shooting;
    let pose: SportPose | null = null;
    if (this.held && !s && me.active) {
      // on a court he runs quicker with the ball (a player's pace)
      if (I.boost > 1) o.boost *= 1.1;
      // the crossover: right mouse; running it waits for the ball to come up into the hand
      if (altEdge && !this.cross) this.crossQ = 0;
      if (this.crossQ >= 0 && !this.cross) {
        this.crossQ += h;
        const standing = this.dribW < 0.5;
        if (standing || Math.abs(Math.cos(Math.PI * this.phase)) > 0.86 || this.crossQ > 0.3) {
          this.cross = { t: 0, from: this.hand, to: (-this.hand) as 1 | -1, off: this.carryOff(me), standing };
          this.crossQ = -1;
        }
      }
      // dribbling: down a little and over it, the free arm out guarding the ball
      const sp = Math.hypot(this.pVel.x, this.pVel.z), run = THREE.MathUtils.clamp((sp - 1.5) / 4, 0, 1), dw = this.dribW;
      pose = pose0();
      pose.crouch = dw * (0.07 + 0.11 * run); pose.lean = dw * (0.06 + 0.12 * run);
      const guard = { fwd: 0.5, out: 0.32, elbow: 1.15, w: dw * (0.55 - 0.25 * run) };
      if (this.hand > 0) pose.LA = guard; else pose.RA = guard;
      const c = this.cross;
      if (c) {
        const u = c.t / CROSS_T, cp = poseAt(CROSS, c.t, true), x = c.to > 0 ? mirror(cp) : cp;
        pose.crouch += x.crouch; pose.lean += x.lean; pose.tilt += x.tilt; pose.twist += x.twist;
        pose.L = x.L; pose.R = x.R;
        if (x.LA && x.LA.w > 0.01) pose.LA = x.LA;
        if (x.RA && x.RA.w > 0.01) pose.RA = x.RA;
        // the push across: a side step to the new hand's side
        const vpk = ((c.standing ? 0.3 : 0.45) * Math.PI) / (2 * CROSS_T);
        o.slide = right.clone().multiplyScalar(c.to * vpk * Math.sin(Math.PI * Math.min(1, u)));
      }
    }
    if (s) {
      s.t += h;
      const hp = s.hoop;
      if (hp && s.kind !== 'set') { o.face = Math.atan2(hp.rim.x - me.pos.x, hp.rim.z - me.pos.z); o.faceRate = s.kind === 'layup' ? 7 : 14; }
      if (s.kind !== 'set') {
        if (!s.asked && s.t >= s.jumpAt) { o.jump = { vy: s.vy }; s.asked = true; }
        if (s.asked && s.tOff < 0 && me.grounded === false) {
          // off the floor: the top is vy/g after the step that took him up
          s.tOff = s.t; s.apex = s.t - h + s.vy / G; s.late = s.tOff - (s.jumpAt + h);
        }
        if (s.tOff >= 0 && s.land < 0 && me.grounded !== false && s.t > s.tOff + 0.15) s.land = s.t;
        o.still = (s.kind !== 'layup' && s.tOff < 0) || (s.land >= 0 && s.t < s.land + 0.12);
        if (s.asked && s.land < 0 && s.drift) o.airV = s.drift;
        pose = poseAt(s.C!, s.t - Math.max(0, s.late));
        // no take-off (blocked, knocked): a quick shot from where he is
        if (s.asked && s.tOff < 0 && s.t > s.jumpAt + 0.3) { s.kind = 'set'; s.t = 0.2; }
      }
      if (this.held && s.rel < 0) {
        if (!I.fire && s.letGo < 0) s.letGo = s.t;
        let go = false;
        if (s.kind === 'jump' || s.kind === 'fade') go = (s.letGo >= 0 && s.tOff >= 0 && s.t >= s.tOff + 0.08) || s.land >= 0;
        else if (s.kind === 'layup') go = s.tOff >= 0 && s.t - Math.max(0, s.late) >= LAY_REL;
        else go = s.t >= 0.2;
        if (go) this.release(me, s);
      }
      if (!this.held && s.rel < 0) this.shooting = null;
      else if (s.rel >= 0 && (s.kind === 'set' || (s.land >= 0 && s.t > s.land + 0.36))) this.shooting = null;
    }
    if (pose) {
      o.pose = pose;
      this.poseNow.crouch = pose.crouch; this.poseNow.lean = pose.lean;
    } else { this.poseNow.crouch = 0; this.poseNow.lean = 0; }
    // the shot meter: from the click to the landing, the green band round the top of the jump
    const js = this.shooting;
    if (js && (js.kind === 'jump' || js.kind === 'fade') && js.rel < 0) {
      const land = js.apex + js.vy / G;
      this.meter = { v: js.t / land, zone: [(js.apex - js.green) / land, (js.apex + js.green) / land], label: js.kind === 'fade' ? 'Fadeaway' : 'Lançamento' };
    } else if (this.meterHold) {
      const m = this.meterHold;
      this.meter = { v: m.v, zone: m.zone, label: m.label, color: m.color };
      if ((m.t -= h) <= 0) this.meterHold = null;
    } else if (this.held) this.meter = null;
  }

  /** Let the ball go at the hoop (the arc from where it is to the rim, the error scaled by the timing) or thrown. */
  private release(me: BallPlayer, s: Shot) {
    const ball = this.held!, p = this.ballPos(me);
    const off = this.carryOffOf(me, p);
    this.held = null;
    s.rel = s.t;
    if (s.kind === 'jump' || s.kind === 'fade') {
      // the timing: let go at the top of the jump is best
      // the timing: let go at the top of the jump is best; green (perfect) always goes in: no error at all
      const d = s.rel - s.apex, a = Math.abs(d), g = s.green, b1 = g + 0.05, b2 = g + 0.13;
      s.mult = a < g ? 0 : a < b1 ? 0.8 : a < b2 ? 1.8 : 3.2;
      const label = a < g ? 'Perfeito' : a < b1 ? 'Bom' : d < 0 ? (a < b2 ? 'Cedo' : 'Muito cedo') : a < b2 ? 'Tarde' : 'Muito tarde';
      const color = a < g ? '#4fd46e' : a < b1 ? '#c8dc4a' : a < b2 ? '#f0a03c' : '#e0453a';
      const land = s.apex + s.vy / G;
      this.meterHold = { t: 0.8, v: s.t / land, zone: [(s.apex - g) / land, (s.apex + g) / land], color, label: `${s.kind === 'fade' ? 'Fadeaway' : 'Lançamento'} · ${label}` };
    } else if (s.kind === 'layup') s.mult = 0.45;
    let v = s.v;
    if (s.hoop) {
      // the arc from the release point to the rim's middle: steeper close in (and if the rim is that high)
      // misses go mostly long or short (off the front or back of the rim), less to the side
      const es = s.es * s.mult, ey = s.ey * s.mult * 0.45;
      const d = new THREE.Vector3(s.hoop.rim.x - p.x, 0, s.hoop.rim.z - p.z), dist = Math.max(0.3, d.length()), dy = s.hoop.rim.y - p.y;
      d.divideScalar(dist).applyAxisAngle(new THREE.Vector3(0, 1, 0), ey);
      let th = dist < 2.5 ? 1.08 : 0.92;
      while (dist * Math.tan(th) - dy < 0.1 && th < 1.4) th += 0.05;
      const sp = aimSpeed(dist, dy, th, SPEC.basket.lin) * (1 + es);
      v = d.multiplyScalar(sp * Math.cos(th)).setY(sp * Math.sin(th));
    }
    ball.mesh.position.copy(p);
    ball.body.setTranslation({ x: p.x, y: p.y, z: p.z }, true);
    ball.body.setLinvel({ x: v.x, y: v.y, z: v.z }, true);
    // a backspin off the fingers
    const back = new THREE.Vector3(v.x, 0, v.z).normalize().cross(new THREE.Vector3(0, 1, 0)).multiplyScalar(-14);
    ball.body.setAngvel({ x: back.x, y: 0, z: back.z }, true);
    ball.body.setEnabled(true);
    ball.prev.copy(p);
    ball.touchT = 0;
    ball.shot = s.hoop ? { three: s.three, hoop: s.hoop } : null;
    this.follow = FOLLOW_T;
    this.followKind = s.kind === 'layup' ? 'palm' : 'shoot';
    this.followOff = off;
  }

  private dunkMe(me: BallPlayer): DunkMe {
    return { pos: me.pos.clone(), yaw: me.yaw, vel: this.pVel.clone(), grounded: me.grounded ?? true };
  }

  /** A dunk going: its step, the ball in the hands until the slam lets it go through the rim (it counts). */
  private dunkMove(h: number, me: BallPlayer, o: MoveOut) {
    const d = this.dunk;
    if (!d) return;
    if (!me.active) { this.dunk = null; this.dunkFr = null; if (this.held) this.drop(); return; }
    const fr = d.step(h, this.dunkMe(me), o);
    this.dunkFr = fr;
    const b = this.held;
    if (b) b.mesh.position.copy(fr.ball);
    if (fr.slam) this.onSlam?.();
    if (fr.release && b) {
      this.held = null;
      const p = fr.ball, v = fr.release.v, w = fr.release.w;
      b.body.setTranslation({ x: p.x, y: p.y, z: p.z }, true);
      b.body.setLinvel({ x: v.x, y: v.y, z: v.z }, true);
      b.body.setAngvel({ x: w.x, y: w.y, z: w.z }, true);
      b.body.setEnabled(true);
      b.prev.copy(p); b.touchT = 0;
      b.shot = { three: false, hoop: d.hoop, dunk: true };
    }
    if (fr.done) { this.dunk = null; this.dunkFr = null; }
  }

  /** The football's moves: the charge and the kick (pose, heading, pace on the player), the meter. */
  private footMoves(h: number, me: BallPlayer, o: MoveOut) {
    const I = this.inp;
    const camYaw = Math.atan2(I.camDir.x, I.camDir.z);
    if (this.charge !== null) {
      this.charge += h;
      // held: he lines up the shot (turns to where the camera looks, eases off the pace)
      if (this.charge > 0.18) { o.face = camYaw; o.boost *= 0.92; }
      if (I.side) this.chargeSide = I.side;
      if (!I.fire) { const c = this.charge; this.charge = null; this.startKick(c); }
    }
    const k = this.kick;
    if (k) {
      k.t += h;
      // (only the wind-up slows him; after the contact he runs on)
      o.face = Math.atan2(k.dir.x, k.dir.z); o.faceRate = 14; o.boost *= k.done ? 0.95 : k.kind === 'shot' ? 0.75 : 0.92;
      const f = k.dir, right = new THREE.Vector3(-f.z, 0, f.x);
      if (!k.done) {
        // the ball brought onto the foot for the contact: where the right foot meets it then
        const left = Math.max(k.Tc - k.t, h);
        // (measured against the right ankle: the laces at 0.42 ahead / 0.2 right, the inside of the turned-out foot
        // at 0.42 ahead in line with the body)
        const at = me.pos.clone().addScaledVector(this.pVel, left).addScaledVector(f, 0.42).addScaledVector(right, k.kind === 'shot' ? 0.2 : 0.02);
        if (!k.ball || k.ball.scored > 0) k.ball = this.footNear(me.pos, 2.8);
        const b = k.ball;
        if (b) {
          const t = b.body.translation(), v = b.body.linvel();
          const want = new THREE.Vector3(at.x - t.x, 0, at.z - t.z).divideScalar(left);
          if (want.length() > 12) want.setLength(12);
          b.body.wakeUp();
          b.body.setLinvel({ x: want.x, y: v.y, z: want.z }, true);
          b.touchT = 0;
        }
        if (k.t >= k.Tc) {
          k.done = true;
          if (b) {
            const t = b.body.translation();
            if (Math.hypot(t.x - at.x, t.z - at.z) < 0.8) this.kickBall(b, k);
          }
          k.ball = null;
        }
      }
      o.pose = poseAt(k.C, k.t);
      if (k.t >= k.C.end) this.kick = null;
    }
    this.control(h, me, o);
    // the meter: the shot's power while charging (red past full: an overhit)
    if (this.charge !== null && this.charge > 0.18) {
      const c = this.charge, over = c > 1.05;
      this.meter = { v: Math.min(1, (c - 0.12) / 0.85), label: over ? 'Remate · forte demais' : 'Remate', color: over ? '#e0453a' : undefined };
    } else if (!this.held) this.meter = null;
    // the controls, shown near a football
    this.hint = !me.active ? null
      : this.held?.kind === 'basket' ? HINT_BASKET
        : this.ctl ? HINT_CTL
          : !this.held && !this.dunk && me.free && this.footNear(me.pos, 2.2) ? HINT_FOOT
            : null;
  }

  /**
   * Close control (right mouse held near a football): the ball steered just ahead of his feet and nudged on by a
   * touch of the right foot every stride (in time with the gait), the body low, the arms out; standing, the sole on
   * top of the ball rolling it side to side. Space: a skill move (A/D the croqueta that way, S the drag-back, else
   * the step-over), then a burst. Let go: the ball goes on at its own speed. A kick takes over the ball meanwhile.
   */
  private control(h: number, me: BallPlayer, o: MoveOut) {
    const I = this.inp;
    if (!this.ctl && I.alt && me.active && me.free && !this.held && !this.kick && this.charge === null && !this.dunk) {
      const b = this.footNear(me.pos, 1.6);
      if (b) this.ctl = { b, t: 0, trick: null, burst: 0 };
    }
    let c = this.ctl;
    if (c) {
      const t = c.b.body.translation();
      if (!I.alt || !me.active || !me.free || this.held || c.b.scored > 0 || Math.hypot(t.x - me.pos.x, t.z - me.pos.z) > 2.6) this.ctl = c = null;
    }
    this.ctlW += ((c ? 1 : 0) - this.ctlW) * Math.min(1, h * 7);
    if ((!c && this.ctlW < 0.02) || this.kick) return;
    const w = this.ctlW, sp = Math.hypot(this.pVel.x, this.pVel.z), yaw = me.yaw;
    const f = new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw)), right = new THREE.Vector3(-f.z, 0, f.x);
    // the posture (easing out too after letting go): low, leaning on, the arms out for balance
    const P = { L: null, R: null, LA: { fwd: 0.2, out: 0.5, elbow: 0.7, w: 0.55 * w }, RA: { fwd: 0.2, out: 0.5, elbow: 0.7, w: 0.55 * w }, crouch: 0.14 * w, lean: 0.12 * w, twist: 0, tilt: 0, lift: 0 } as import('./sportPose').SportPose;
    o.boost *= 1 - 0.1 * w;
    o.pose = P;
    if (!c) return;
    c.t += h;
    if (c.burst > 0) { c.burst -= h; o.boost *= 1.22; }
    if (!c.trick && I.space) {
      const kind = I.side !== 0 ? 'croqueta' : I.fwd < 0 ? 'dragback' : 'stepover';
      c.trick = { kind, t: 0, side: I.side || 1, yaw0: yaw, C: kind === 'croqueta' ? CROQUETA : kind === 'dragback' ? DRAGBACK : STEPOVER };
    }
    const sm = (x: number) => THREE.MathUtils.smoothstep(x, 0, 1);
    const bell = (t: number, a: number, b: number) => (t <= a || t >= b ? 0 : Math.sin((Math.PI * (t - a)) / (b - a)));
    let ref = f, refR = right, d: number, lat: number;
    const tr = c.trick;
    if (tr) {
      tr.t += h;
      const t = tr.t;
      o.pose = poseAt(tr.C, t);
      if (tr.kind === 'croqueta') {
        // the ball shifted across in front of him, the body shuffling after it, quick
        o.pose.tilt *= tr.side;
        o.boost *= 0.7;
        o.slide = right.clone().multiplyScalar(tr.side * 2.7 * bell(t, 0.06, 0.36));
        d = 0.3; lat = 0.1 + tr.side * 0.36 * (sm(t / 0.2) - sm((t - 0.24) / 0.2));
      } else if (tr.kind === 'dragback') {
        // the sole rolls it back under him (standing), then he turns round onto it
        const f0 = new THREE.Vector3(Math.sin(tr.yaw0), 0, Math.cos(tr.yaw0));
        if (t < 0.22) { o.still = true; ref = f0; refR = new THREE.Vector3(-f0.z, 0, f0.x); d = 0.34 - 0.5 * sm(t / 0.22); lat = 0.08; }
        else { o.face = tr.yaw0 + Math.PI; o.faceRate = 13; o.still = t < 0.3; o.boost *= 0.6; d = 0.16 + 0.24 * sm((t - 0.22) / 0.26); lat = 0.08; }
      } else {
        // the step-over: the feint to the right over the ball, then away to the left with it
        o.slide = right.clone().multiplyScalar(-2.4 * bell(t, 0.36, 0.58));
        o.boost *= t < 0.36 ? 0.75 : 1;
        d = t < 0.36 ? 0.36 : 0.45; lat = 0.1 - 0.45 * (sm((t - 0.34) / 0.12) - sm((t - 0.5) / 0.12));
      }
      if (t >= tr.C.end) { c.trick = null; if (tr.kind !== 'dragback') c.burst = 0.45; }
    } else if (sp < 0.6) {
      // standing: the sole on top of the ball, rolling it from side to side
      d = 0.27; lat = 0.1 + 0.07 * Math.sin(c.t * 2.6);
      P.R = { hip: 0.7, knee: 0.85, ankle: 0.35, out: -0.05 + 0.12 * Math.sin(c.t * 2.6), turn: 0, w: 0.85 * w };
    } else {
      // running: a touch of the right foot every stride (its forward step), the ball running out ahead and back
      const u = ((me.phase ?? 0) - 0.42 + 2) % 1;
      const amp = Math.min(0.55, 0.1 + 0.07 * sp);
      d = 0.42 + amp * Math.sin(Math.PI * u); lat = 0.1;
      const bump = Math.exp(-((Math.min(u, 1 - u) / 0.07) ** 2));
      P.R = { hip: 0.12, knee: -0.12, ankle: -0.2, out: 0, turn: -0.3, w: bump * w, rel: true };
    }
    // the ball steered to its place (rolling, its own physics otherwise: walls, nets, other balls)
    const b = c.b, bt = b.body.translation(), v = b.body.linvel();
    const target = me.pos.clone().addScaledVector(this.pVel, 0.06).addScaledVector(ref, d).addScaledVector(refR, lat);
    const want = new THREE.Vector3(this.pVel.x + (target.x - bt.x) * 10, 0, this.pVel.z + (target.z - bt.z) * 10);
    if (want.length() > sp + 5) want.setLength(sp + 5);
    const k = Math.min(1, h * 25), nv = new THREE.Vector3(v.x + (want.x - v.x) * k, 0, v.z + (want.z - v.z) * k);
    b.body.wakeUp();
    b.body.setLinvel({ x: nv.x, y: Math.min(v.y, 0.5), z: nv.z }, true);
    b.body.setAngvel({ x: nv.z / b.r, y: 0, z: -nv.x / b.r }, true);
    b.touchT = 0;
  }

  /** Let go of left mouse: under 0.18 s a pass along the ground, else a shot with the charge's power. */
  private startKick(c: number) {
    const I = this.inp, pass = c < 0.18;
    const flat = new THREE.Vector3(I.camDir.x, 0, I.camDir.z);
    if (flat.lengthSq() < 1e-6) flat.set(0, 0, 1);
    flat.normalize();
    this.kick = {
      t: 0, kind: pass ? 'pass' : 'shot', p: pass ? 0 : Math.min(1, (c - 0.12) / 0.85), over: pass ? 0 : THREE.MathUtils.clamp((c - 1.05) / 0.4, 0, 1.5),
      dir: flat, pitch: Math.asin(THREE.MathUtils.clamp(I.camDir.y, -1, 1)), side: I.side || this.chargeSide, ball: null, done: false,
      C: pass ? PASS : SHOT, Tc: pass ? PASS_CONTACT : SHOT_CONTACT,
    };
  }

  /** The foot meets the ball: a pass rolls along the ground; a shot flies at the power and the camera's lift, with
   *  topspin when driven (it dips), backspin when lofted (it floats), A/D at the release bending it. */
  private kickBall(b: Ball, k: Kick) {
    const up = new THREE.Vector3(0, 1, 0), sp = Math.hypot(this.pVel.x, this.pVel.z);
    let v: THREE.Vector3, w: THREE.Vector3;
    if (k.kind === 'pass') {
      const s = Math.min(18, 11 + 0.8 * sp);
      const d = k.dir.clone().applyAxisAngle(up, gauss() * 0.012);
      v = d.clone().multiplyScalar(s).setY(0.4);
      w = up.clone().cross(d).multiplyScalar(s / b.r);
    } else {
      const s = 15 + 19 * k.p;
      const lift = THREE.MathUtils.clamp(k.pitch + 0.06 + 0.22 * k.p * k.p, 0.02, 0.75) + gauss() * (0.008 + 0.04 * k.over);
      const d = k.dir.clone().applyAxisAngle(up, gauss() * (0.01 + 0.035 * k.over));
      v = d.clone().multiplyScalar(Math.cos(lift) * s).setY(Math.sin(lift) * s);
      // (the Magnus factor is 3x what it was: the top / back spin a third, the same dip and float as before; the side
      // spin bends it ~2 m over 20 m at full power, ~4 m on a softer, placed shot)
      w = up.clone().cross(d).multiplyScalar(lift < 0.3 ? 4.7 : -3.3);
      w.y = -k.side * (48 - 16 * k.p);
    }
    b.body.wakeUp();
    b.body.setLinvel({ x: v.x, y: v.y, z: v.z }, true);
    b.body.setAngvel({ x: w.x, y: w.y, z: w.z }, true);
    b.touchT = 0;
  }

  /** In the air a spinning football swerves (Magnus): topspin dips it, backspin holds it up, sidespin bends it. */
  private magnus(b: Ball, p: THREE.Vector3, h: number) {
    if (b.kind !== 'foot' || p.y - this.heightAt(p.x, p.z) < b.r + 0.12) return;
    // (the spin capped: a bouncing ball's rolling spin off the grass shouldn't slam it down)
    const w0 = b.body.angvel(), wl = Math.hypot(w0.x, w0.y, w0.z), wc = wl > 45 ? 45 / wl : 1;
    const w = { x: w0.x * wc, y: w0.y * wc, z: w0.z * wc }, v = b.body.linvel(), k = 0.012 * h;
    b.body.setLinvel({ x: v.x + k * (w.y * v.z - w.z * v.y), y: v.y + k * (w.z * v.x - w.x * v.z), z: v.z + k * (w.x * v.y - w.y * v.x) }, true);
  }

  /** On the ground: rolling resistance (grass, the court), and a slow ball stops (no creeping down the survey's
   *  slopes for ever). */
  private roll(b: Ball, p: THREE.Vector3, h: number) {
    if (b.body.isSleeping() || p.y - this.heightAt(p.x, p.z) > b.r + 0.08) return;
    const v = b.body.linvel();
    if (Math.abs(v.y) > 1) return;
    const s = Math.hypot(v.x, v.z);
    if (s < 0.22) {
      b.body.setLinvel({ x: 0, y: Math.min(v.y, 0), z: 0 }, false);
      b.body.setAngvel({ x: 0, y: 0, z: 0 }, false);
    } else {
      const k = Math.exp(-h * SPEC[b.kind].roll * (s < 2 ? 2 : 1));
      b.body.setLinvel({ x: v.x * k, y: v.y, z: v.z * k }, false);
    }
  }

  /** Goals: through the mouth (between the posts, under the bar) counts; the net catches the ball and holds it in. */
  private nets(b: Ball, p: THREE.Vector3, h: number) {
    for (const g of GOALS) {
      const qx = p.x - g.c.x, qz = p.z - g.c.z;
      const dep = qx * g.n.x + qz * g.n.z, lat = qx * g.t.x + qz * g.t.z, y = p.y - g.c.y;
      if (dep < -1 || dep > g.d + 1 || Math.abs(lat) > g.w / 2 + 1 || y > g.h + 1) continue;
      const px = b.prev.x - g.c.x, pz = b.prev.z - g.c.z, dep0 = px * g.n.x + pz * g.n.z;
      const inBox = dep > 0 && dep < g.d && Math.abs(lat) < g.w / 2 && y < g.h;
      if (dep0 <= 0 && dep > 0 && Math.abs(lat) < g.w / 2 - b.r * 0.5 && y < g.h - b.r * 0.5) {
        b.inGoal = 1;
        if (b.kind === 'foot' || b.touchT < 6) this.onSay?.('GOLO!');
        // a football goes back to the centre spot once the net has had it
        if (b.kind === 'foot' && !b.scored) { b.scored = 2.2; b.scoredIn = g; }
      }
      if (!inBox) { if (dep < -0.3 || dep > g.d + 0.3 || Math.abs(lat) > g.w / 2 + 0.3) b.inGoal = 0; continue; }
      const v = b.body.linvel();
      const vn = v.x * g.n.x + v.z * g.n.z, vt = v.x * g.t.x + v.z * g.t.z;
      if (b.inGoal) {
        // in the net: it gives, soaks the ball up and drops it; the back and sides hold it in
        const k = Math.exp(-h * 7);
        let n2 = vn * k, t2 = vt * k;
        if (dep > g.d - b.r - 0.15 && n2 > 0) n2 = -0.1 * n2;
        if (Math.abs(lat) > g.w / 2 - b.r - 0.05 && t2 * lat > 0) t2 = -0.1 * t2;
        const vy = y > g.h - b.r - 0.2 && v.y > 0 ? -0.1 * v.y : v.y;
        b.body.setLinvel({ x: g.n.x * n2 + g.t.x * t2, y: vy, z: g.n.z * n2 + g.t.z * t2 }, true);
      } else {
        // into the net from outside (behind, the sides, the roof): it stops it dead and drops it back out
        b.body.setTranslation({ x: b.prev.x, y: b.prev.y, z: b.prev.z }, true);
        b.body.setLinvel({ x: -v.x * 0.15, y: Math.min(v.y, 0), z: -v.z * 0.15 }, true);
      }
    }
  }

  /** Hoops: down through the rim counts (2 or 3); the net slows it on the way through. */
  private hoops(b: Ball, p: THREE.Vector3, h: number) {
    if (b.kind !== 'basket') return;
    for (const hp of HOOPS) {
      const dx = p.x - hp.rim.x, dz = p.z - hp.rim.z, rr = Math.hypot(dx, dz);
      if (rr > 0.5) continue;
      if (b.prev.y >= hp.rim.y && p.y < hp.rim.y && rr < hp.r - b.r * 0.35) {
        const pts = b.shot && b.shot.hoop === hp ? (b.shot.three ? 3 : 2) : 0;
        if (pts) { this.points += pts; this.onSay?.(`${b.shot?.dunk ? 'Afundanço!' : pts === 3 ? 'Triplo!' : 'Cesto!'} +${pts} · ${this.points} pontos`); }
        else this.onSay?.('Cesto!');
        b.shot = null;
      }
      if (p.y < hp.rim.y && p.y > hp.rim.y - 0.45 && rr < hp.r) {
        const v = b.body.linvel(), k = Math.exp(-h * 5);
        b.body.setLinvel({ x: v.x * k, y: Math.max(v.y, -3.2), z: v.z * k }, true);
      }
      // the rim is a dead iron ring (the ball's own bounce, 0.8, is the floor's and the board's): what comes off it
      // comes off at about half (so a ball rattles round and in more often than it flies out)
      const dy = p.y - hp.rim.y, ring = hp.r + 0.009, off = rr - ring, dr = Math.hypot(off, dy);
      if (dr < b.r + 0.04 && rr > 1e-4) {
        const n = new THREE.Vector3((dx / rr) * (off / dr), dy / dr, (dz / rr) * (off / dr)), v = b.body.linvel();
        const vn = v.x * n.x + v.y * n.y + v.z * n.z;
        if (vn > 0.25) b.body.setLinvel({ x: v.x - n.x * vn * 0.45, y: v.y - n.y * vn * 0.45, z: v.z - n.z * vn * 0.45 }, true);
      }
    }
    // a shot that missed and came down: it no longer counts
    if (b.shot && p.y < this.heightAt(p.x, p.z) + b.r + 0.05) b.shot = null;
  }

  private pick(b: Ball) {
    this.held = b;
    b.body.setEnabled(false);
    b.shot = null;
    this.dribW = 0;
  }

  /** Let go of the held ball where it is (on getting into a car, drawing the gun, being knocked down...). */
  drop() {
    const b = this.held;
    if (!b) return;
    this.held = null; this.shooting = null; this.hands = null; this.cross = null; this.crossQ = -1;
    const p = b.mesh.position;
    b.body.setTranslation({ x: p.x, y: p.y, z: p.z }, true);
    b.body.setLinvel({ x: this.pVel.x, y: 0, z: this.pVel.z }, true);
    b.body.setAngvel({ x: 0, y: 0, z: 0 }, true);
    b.body.setEnabled(true);
    b.prev.copy(p);
    b.touchT = 0;
  }

  /** The fenced courts keep their balls: a ball that was inside bounces back off the fence's line and the ceiling
   *  (walls for the balls only; the player walks in and out by the gate). */
  private cage(b: Ball, p: THREE.Vector3) {
    for (const c of CAGES) {
      const loc = (q: THREE.Vector3) => { const dx = q.x - c.cx, dz = q.z - c.cz; return [dx * c.ux + dz * c.uz, -dx * c.uz + dz * c.ux]; };
      const [a0, b0] = loc(b.prev);
      if (c.sd(a0, b0) > 0.3) continue;
      const g = this.heightAt(c.cx, c.cz);
      if (b.prev.y > g + c.top + 0.5) continue;
      let [la, lb] = loc(p), y = p.y, hit = false;
      const v = b.body.linvel();
      let va = v.x * c.ux + v.z * c.uz, vb = -v.x * c.uz + v.z * c.ux, vy = v.y;
      const out = c.sd(la, lb) + b.r;
      if (out > 0) {
        // back inside along the edge's normal; the speed out through it comes back off at 45%
        const e = 0.02, na0 = (c.sd(la + e, lb) - c.sd(la - e, lb)) / (2 * e), nb0 = (c.sd(la, lb + e) - c.sd(la, lb - e)) / (2 * e), nl = Math.hypot(na0, nb0) || 1;
        const na = na0 / nl, nb = nb0 / nl;
        la -= na * out; lb -= nb * out;
        const vn = va * na + vb * nb;
        if (vn > 0) { va -= 1.45 * vn * na; vb -= 1.45 * vn * nb; }
        hit = true;
      }
      const T = g + c.top - b.r;
      if (y > T) { y = T; if (vy > 0) vy *= -0.4; hit = true; }
      if (!hit) continue;
      p.set(c.cx + la * c.ux - lb * c.uz, y, c.cz + la * c.uz + lb * c.ux);
      b.body.setTranslation({ x: p.x, y: p.y, z: p.z }, true);
      b.body.setLinvel({ x: va * c.ux - vb * c.uz, y: vy, z: va * c.uz + vb * c.ux }, true);
    }
  }

  /** After a goal: the football back on its pitch's centre spot (or where it started), still. */
  private toCentre(b: Ball) {
    const h = b.scoredIn?.home, to = h ? new THREE.Vector3(h.x, h.y + b.r + 0.05, h.z) : b.home.clone();
    b.scored = 0; b.scoredIn = null; b.inGoal = 0;
    b.body.setTranslation({ x: to.x, y: to.y, z: to.z }, true);
    b.body.setLinvel({ x: 0, y: 0, z: 0 }, true);
    b.body.setAngvel({ x: 0, y: 0, z: 0 }, true);
    b.prev.copy(to);
  }

  private reset(b: Ball) {
    b.body.setTranslation({ x: b.home.x, y: b.home.y, z: b.home.z }, true);
    b.body.setLinvel({ x: 0, y: 0, z: 0 }, true);
    b.body.setAngvel({ x: 0, y: 0, z: 0 }, true);
    b.prev.copy(b.home); b.shot = null; b.inGoal = 0; b.scored = 0; b.scoredIn = null;
  }

  /**
   * Left mouse, on foot with empty hands: shoot / throw the basketball in hand, or kick the football at the feet
   * (where the camera looks, lifted by how far up it looks). True if it did something (no punch then).
   */
  click(me: BallPlayer, camDir: THREE.Vector3): boolean {
    if (!me.active || !me.free) return false;
    if (this.held) {
      if (this.shooting || this.dunk) return true;
      // Shift held, running at a hoop from inside its key: a dunk (power one-hander, two-hand tomahawk, 360, double clutch in turn)
      if (this.inp.sprint) {
        const dm = this.dunkMe(me);
        for (const hp of HOOPS) if (Dunk.can(hp, dm)) {
          this.dunk = new Dunk(hp, this.dunkNext, dm, this.held.r);
          this.dunkNext = DUNK_NEXT[this.dunkNext];
          return true;
        }
      }
      const flat = new THREE.Vector3(camDir.x, 0, camDir.z).normalize();
      const from = new THREE.Vector3(me.pos.x, me.pos.y + 2.2, me.pos.z).addScaledVector(flat, 0.25);
      const grounded = me.grounded !== false, pv = this.pVel, sp = Math.hypot(pv.x, pv.z);
      // a layup: within 4.6 m of a hoop (on its court side), running at it
      let lay: Hoop | null = null;
      if (grounded) for (const hp of HOOPS) {
        const dx = hp.rim.x - me.pos.x, dz = hp.rim.z - me.pos.z, d = Math.hypot(dx, dz);
        if (d > 4.6 || d < 0.5) continue;
        const front = -(dx * hp.n.x + dz * hp.n.z);
        if ((pv.x * dx + pv.z * dz) / d > 1.8 && front > -0.2) { lay = hp; break; }
      }
      // else the hoop the camera points at (the one nearest the view's line, within 60 degrees), however far: a
      // shot from the other end of the court goes at it too
      let hoop: Hoop | null = lay, best = Math.cos((60 * Math.PI) / 180);
      if (!hoop) for (const hp of HOOPS) {
        const d = new THREE.Vector3(hp.rim.x - from.x, 0, hp.rim.z - from.z), l = d.length();
        if (l > 60 || l < 0.3) continue;
        const c = d.dot(flat) / l;
        if (c > best) { best = c; hoop = hp; }
      }
      // the error: worse from further out and on the move
      const dist = hoop ? Math.hypot(hoop.rim.x - from.x, hoop.rim.z - from.z) : 0, moving = sp > 1 ? 1.7 : 1;
      const kind: Shot['kind'] = lay ? 'layup' : hoop && grounded ? 'jump' : 'set';
      const s: Shot = {
        kind, t: 0, hoop, v: flat.clone().multiplyScalar(7.5).setY(3.2).addScaledVector(camDir, 1.5), three: !!hoop && hoop.three(me.pos.x, me.pos.z),
        es: gauss() * (0.004 + 0.0015 * dist) * moving, ey: gauss() * (0.004 + 0.001 * dist) * moving,
        C: null, B: null, jumpAt: 0, vy: 0, asked: false, tOff: -1, apex: 0, land: -1, late: 0, letGo: -1, rel: -1, mult: 1, drift: null,
        green: THREE.MathUtils.clamp(0.065 - 0.0045 * dist, 0.022, 0.06),
        from: this.carryOff(me), fromDrib: this.cross ? 1 : this.dribW, fromHand: this.cross ? this.cross.to : this.hand,
      };
      if (hoop && kind !== 'set') {
        const dx = hoop.rim.x - me.pos.x, dz = hoop.rim.z - me.pos.z, d = Math.max(0.3, Math.hypot(dx, dz)), ux = dx / d, uz = dz / d;
        if (kind === 'layup') {
          // off one foot to a point in front of the rim on his side, landing there
          s.C = LAYUP; s.B = LAY_BALL; s.jumpAt = LAY_JUMP; s.vy = LAY_VY;
          const tx = -hoop.n.z, tz = hoop.n.x, lat = THREE.MathUtils.clamp(-(dx * tx + dz * tz), -0.6, 0.6) * 0.5;
          const gx = hoop.rim.x + hoop.n.x * 0.75 + tx * lat, gz = hoop.rim.z + hoop.n.z * 0.75 + tz * lat;
          const T = (2 * LAY_VY) / G, drift = new THREE.Vector3((gx - me.pos.x) / T, 0, (gz - me.pos.z) / T);
          if (drift.x * ux + drift.z * uz < 0.5) drift.set(ux * 0.5, 0, uz * 0.5);
          if (drift.length() > 5.5) drift.setLength(5.5);
          s.drift = drift;
        } else {
          s.jumpAt = JS_GATHER; s.vy = JS_VY;
          // moving away from the hoop: a fadeaway, drifting back
          const away = -(pv.x * ux + pv.z * uz);
          if (away > 0.9) {
            // straight back from the rim, whatever angle the keys came in at
            s.kind = 'fade'; s.C = FADE;
            s.drift = new THREE.Vector3(-ux * 1.6, 0, -uz * 1.6);
          } else { s.C = JUMPSHOT; s.drift = new THREE.Vector3(pv.x * 0.12, 0, pv.z * 0.12); }
          s.B = JS_BALL;
        }
        s.apex = s.jumpAt + 1 / 60 + s.vy / G;
      }
      this.shooting = s;
      this.cross = null; this.crossQ = -1;
      return true;
    }
    return false;
  }

  /** The held ball each step: the dribble's bounce in time with the strides (twice a stride cycle walking, once
   *  running), the crossover going. */
  private carry(h: number, me: BallPlayer) {
    if (this.follow > 0) this.follow -= h;
    const b = this.held;
    if (!b || this.dunk) return;
    const sp = Math.hypot(this.pVel.x, this.pVel.z);
    this.dribW += ((sp > 0.5 && !this.shooting ? 1 : 0) - this.dribW) * Math.min(1, h * 8);
    const c = this.cross;
    if (c) {
      c.t += h; this.dribW = 1;
      if (c.t >= CROSS_T) { this.hand = c.to; this.phase = 0; this.cross = null; }
      return;
    }
    let rate = 1.8, target: number | null = null;
    const g = sp > 0.5 && this.gait ? this.gait() : null;
    if (g !== null) {
      if (this.gPrev >= 0) {
        let dg = g - this.gPrev; dg -= Math.round(dg);
        if (dg >= 0) this.gF += (THREE.MathUtils.clamp(dg / h, 0.4, 3) - this.gF) * Math.min(1, h * 4);
      }
      if (this.nB === 2 && this.gF > 1.35) this.nB = 1; else if (this.nB === 1 && this.gF < 1.15) this.nB = 2;
      rate = this.nB * this.gF;
      // on the floor as the opposite foot lands (the right hand's with the left foot: phase 0)
      const at = this.hand > 0 ? 0 : 0.5, x = this.nB * (g - at) + 0.5;
      target = x - Math.floor(x);
    }
    this.gPrev = g ?? -1;
    if (this.dribW > 0.05) {
      let ph = this.phase + rate * h;
      if (target !== null) { let e = target - ph; e -= Math.round(e); ph += e * Math.min(1, h * 5); }
      this.phase = ph - Math.floor(ph);
    } else this.phase = 0;
    void me;
  }

  /** The carried ball (dribbled, held, crossing over) in the feet's frame. */
  private carryOff(me: BallPlayer): Off {
    const r = this.held?.r ?? 0.12, sp = Math.hypot(this.pVel.x, this.pVel.z), run = THREE.MathUtils.clamp((sp - 1.5) / 4, 0, 1);
    const drop = 0.9 * (1 - Math.cos(this.poseNow.crouch)), lift = liftAt(me.pos.x, me.pos.z);
    const H = DRIB_H - 0.07 * run - drop, fw = 0.42 + 0.12 * run;
    const c = this.cross;
    if (c) {
      // low across in front: pushed down to the floor in the middle, up into the other hand
      const u = Math.min(1, c.t / CROSS_T), uc = 0.45, floor = lift + r, top = lift + H;
      const y = u < uc ? c.off.y + (floor - c.off.y) * (u / uc) ** 2 : floor + (top - floor) * (1 - (1 - (u - uc) / (1 - uc)) ** 2);
      const fMid = fw + 0.06, fy = u < uc ? c.off.f + (fMid - c.off.f) * smooth(u / uc) : fMid + (fw - fMid) * smooth((u - uc) / (1 - uc));
      return { y, f: fy, s: c.off.s + (0.24 * c.to - c.off.s) * smooth(u) };
    }
    const bounce = Math.abs(Math.cos(Math.PI * this.phase)), w = this.dribW;
    const hy = 1.2 - drop, dy = lift + r + (H - r) * bounce;
    return { y: hy + (dy - hy) * w, f: 0.36 + (fw - 0.36) * w, s: 0.24 * this.hand * w };
  }

  /** The held ball in the feet's frame: carried, or on its way up in a shot (the trunk's lean and dip carry it). */
  private ballOff(me: BallPlayer): Off {
    const s = this.shooting, c0 = s ? s.from : this.carryOff(me);
    if (!s) return c0;
    const k = smooth(s.t / 0.12);
    let o: Off;
    if (s.B) {
      const c = s.B.at(s.t - Math.max(0, s.late));
      o = { y: c0.y + (c.y - c0.y) * k, f: c0.f + (c.f - c0.f) * k, s: c0.s + (c.s - c0.s) * k };
    } else {
      // a quick shot / throw: up over the head
      const u = smooth(s.t / 0.18);
      o = { y: c0.y + (2.05 - c0.y) * u, f: c0.f + (0.22 - c0.f) * u, s: c0.s + (0.06 - c0.s) * u };
    }
    const ln = this.poseNow.lean, dy = o.y - 1.0;
    o.f += dy * Math.sin(ln) * k; o.y = 1.0 + dy * (1 + (Math.cos(ln) - 1) * k) - 0.9 * (1 - Math.cos(this.poseNow.crouch)) * k;
    return o;
  }

  /** Where the held ball is now (world). */
  private ballPos(me: BallPlayer) {
    const o = this.ballOff(me), f = new THREE.Vector3(Math.sin(me.yaw), 0, Math.cos(me.yaw)), r = new THREE.Vector3(-f.z, 0, f.x);
    return new THREE.Vector3(me.pos.x, me.pos.y + o.y, me.pos.z).addScaledVector(f, o.f).addScaledVector(r, o.s);
  }
  /** A world point in the feet's frame. */
  private carryOffOf(me: BallPlayer, p: THREE.Vector3): Off {
    const f = new THREE.Vector3(Math.sin(me.yaw), 0, Math.cos(me.yaw)), dx = p.x - me.pos.x, dz = p.z - me.pos.z;
    return { y: p.y - me.pos.y, f: dx * f.x + dz * f.z, s: dx * -f.z + dz * f.x };
  }

  /** The hands on the held ball this frame: dribbling / holding (sliding between them), crossing over, into a shot. */
  private handsOn(me: BallPlayer, p: THREE.Vector3): BallHands {
    const r = this.held!.r, sp = Math.hypot(this.pVel.x, this.pVel.z), run = THREE.MathUtils.clamp((sp - 1.5) / 4, 0, 1);
    const low = DRIB_H - 0.07 * run - 0.9 * (1 - Math.cos(this.poseNow.crouch)) + r - 0.1;
    const drib = (hand: 1 | -1): BallHands => ({ ball: p, r, mode: 'dribble', hand, low, w: 1 });
    const hold: BallHands = { ball: p, r, mode: 'hold', w: 1 };
    const c = this.cross, s = this.shooting;
    if (c) {
      const u = c.t / CROSS_T;
      const old: BallHands = c.standing ? { ...drib(c.from), prev: hold, k: smooth(u / 0.2) } : drib(c.from);
      return { ...drib(c.to), prev: old, k: smooth((u - 0.3) / 0.45) };
    }
    const carry: BallHands = { ...drib(this.hand), prev: hold, k: smooth((this.dribW - 0.2) / 0.6) };
    if (!s) return carry;
    // a shot: from the carry at the click into both hands, then into the shot's hold
    const fromH: BallHands = { ...drib(s.fromHand), prev: hold, k: smooth((s.fromDrib - 0.2) / 0.6) };
    const gather: BallHands = { ...hold, prev: fromH, k: smooth(s.t / 0.12) };
    if (!s.B) return { ball: p, r, mode: 'shoot', w: 1, prev: gather, k: smooth(s.t / 0.16) };
    const k = s.B.at(s.t - Math.max(0, s.late)).k;
    if (s.kind === 'layup') {
      const f = new THREE.Vector3(Math.sin(me.yaw), 0, Math.cos(me.yaw)), rt = new THREE.Vector3(-f.z, 0, f.x), up = new THREE.Vector3(0, 1, 0);
      return { ball: p, r, mode: 'palm', w: 1, prev: gather, k, ...this.layHand(me, f, rt, up, 0) };
    }
    return { ball: p, r, mode: 'shoot', w: 1, prev: gather, k };
  }
  /** A layup's right hand under and behind the ball (fingers up toward the rim; `flick` rolls them over it), the left
   *  out in front guarding it. */
  private layHand(me: BallPlayer, f: THREE.Vector3, rt: THREE.Vector3, up: THREE.Vector3, flick: number) {
    const a = 0.35 + 0.6 * flick;
    return {
      D: up.clone().multiplyScalar(-0.8).addScaledVector(f, -0.5),
      F: up.clone().multiplyScalar(Math.cos(a)).addScaledVector(f, Math.sin(a)),
      off: new THREE.Vector3(me.pos.x, me.pos.y + 1.32, me.pos.z).addScaledVector(f, 0.34).addScaledVector(rt, -0.2), offW: 1, flick,
    };
  }

  /** Each drawn frame: the balls' meshes from their bodies, the held one in the hands (and where the hands go). */
  update(me: BallPlayer) {
    for (const b of this.balls) {
      if (b === this.held) continue;
      const t = b.body.translation(), q = b.body.rotation();
      b.mesh.position.set(t.x, t.y + liftAt(t.x, t.z), t.z);
      b.mesh.quaternion.set(q.x, q.y, q.z, q.w);
    }
    const b = this.held;
    if (this.dunk) {
      // a dunk: its own ball and hands (also after the release: the slam's follow-through)
      if (b && this.dunkFr) b.mesh.position.copy(this.dunkFr.ball);
      this.hands = this.dunkFr?.hands ?? null;
    } else if (b) {
      b.mesh.position.copy(this.ballPos(me));
      if (this.dribW > 0.05 && !this.shooting) b.mesh.rotateOnWorldAxis(new THREE.Vector3(-Math.cos(me.yaw), 0, Math.sin(me.yaw)), 0.06);
      this.hands = this.handsOn(me, b.mesh.position.clone());
    } else if (this.follow > 0) {
      // the follow-through: the hands stay up a moment after the release (the wrist flicked), then come down
      const f = new THREE.Vector3(Math.sin(me.yaw), 0, Math.cos(me.yaw)), rt = new THREE.Vector3(-f.z, 0, f.x), up = new THREE.Vector3(0, 1, 0);
      const fo = this.followOff, flick = smooth((FOLLOW_T - this.follow) / 0.12), w = Math.min(1, this.follow / 0.2);
      const ball = new THREE.Vector3(me.pos.x, me.pos.y + fo.y + 0.03 * flick, me.pos.z).addScaledVector(f, fo.f + 0.05 * flick).addScaledVector(rt, fo.s);
      this.hands = this.followKind === 'palm'
        ? { ball, r: 0.12, mode: 'palm', w, ...this.layHand(me, f, rt, up, flick) }
        : { ball, r: 0.12, mode: 'shoot', w, flick };
    } else this.hands = null;
  }
}

function gauss() {
  const u = 1 - Math.random(), v = Math.random();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

/** The equirectangular map round a SphereGeometry: (column, row) to the direction on the ball. */
function sphereTexture(w: number, hgt: number, shade: (x: number, y: number, z: number) => [number, number, number]) {
  const c = document.createElement('canvas');
  c.width = w; c.height = hgt;
  const g = c.getContext('2d')!, img = g.createImageData(w, hgt);
  for (let j = 0; j < hgt; j++) {
    const th = ((j + 0.5) / hgt) * Math.PI;
    for (let i = 0; i < w; i++) {
      const ph = ((i + 0.5) / w) * Math.PI * 2;
      const [r, gg, bb] = shade(-Math.cos(ph) * Math.sin(th), Math.cos(th), Math.sin(ph) * Math.sin(th));
      const k = (j * w + i) * 4;
      img.data[k] = r; img.data[k + 1] = gg; img.data[k + 2] = bb; img.data[k + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/** The classic ball: 12 black pentagons and 20 white hexagons (a truncated icosahedron), stitched. */
function footballTexture() {
  const p = (1 + Math.sqrt(5)) / 2;
  const ico: number[][] = [];
  for (const a of [-1, 1]) for (const b of [-p, p]) ico.push([0, a, b], [a, b, 0], [b, 0, a]);
  const norm = (v: number[]) => { const l = Math.hypot(v[0], v[1], v[2]); return v.map((x) => x / l); };
  const pent = ico.map(norm);
  // hexagon centres: the icosahedron's faces (three mutually adjacent vertices)
  const hex: number[][] = [];
  const edge = Math.min(...ico.slice(1).map((v) => Math.hypot(v[0] - ico[0][0], v[1] - ico[0][1], v[2] - ico[0][2])));
  const adj = (a: number[], b: number[]) => Math.abs(Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) - edge) < 1e-6;
  for (let i = 0; i < 12; i++) for (let j = i + 1; j < 12; j++) for (let k = j + 1; k < 12; k++)
    if (adj(ico[i], ico[j]) && adj(ico[j], ico[k]) && adj(ico[i], ico[k])) hex.push(norm([0, 1, 2].map((n) => ico[i][n] + ico[j][n] + ico[k][n])));
  const centres = [...pent.map((v) => ({ v, pen: true })), ...hex.map((v) => ({ v, pen: false }))];
  return sphereTexture(1024, 512, (x, y, z) => {
    let a1 = 9, a2 = 9, pen = false;
    for (const c of centres) {
      const a = Math.acos(Math.min(1, x * c.v[0] + y * c.v[1] + z * c.v[2])) + (c.pen ? 0.0775 : 0);
      if (a < a1) { a2 = a1; a1 = a; pen = c.pen; } else if (a < a2) a2 = a;
    }
    const seam = a2 - a1 < 0.012 ? 0.55 : a2 - a1 < 0.022 ? 0.85 : 1;
    const base = pen ? 26 : 238;
    return [base * seam, base * seam, (pen ? 30 : 234) * seam];
  });
}

/** Orange, pebbled, with the eight-panel seams. */
function basketballTexture() {
  return sphereTexture(1024, 512, (x, y, z) => {
    const n = Math.sin(x * 211 + y * 157) * Math.sin(y * 193 + z * 173) * Math.sin(z * 167 + x * 229);
    const peb = 0.92 + 0.08 * n;
    // two great circles (z = 0, y = 0) and the two curved seams round +-x
    const c = Math.abs(Math.acos(Math.min(1, Math.abs(x))) - 0.95);
    const seam = Math.min(Math.abs(z), Math.abs(y), c) < 0.014 ? 0.12 : 1;
    return [206 * peb * seam, 92 * peb * seam, 34 * peb * seam];
  });
}
