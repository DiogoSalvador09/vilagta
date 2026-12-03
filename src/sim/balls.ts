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

interface Ball {
  kind: Kind; r: number; body: RAPIER.RigidBody; mesh: THREE.Mesh; home: THREE.Vector3;
  /** Time since the player last touched it (s). */
  touchT: number;
  prev: THREE.Vector3;
  /** A basketball shot in flight: where from (3 points?), at which hoop. */
  shot: { three: boolean; hoop: Hoop } | null;
  /** Inside a goal's net (came in through the mouth). */
  inGoal: number;
  /** A goal scored with it: seconds left before it goes back to the pitch's centre spot. */
  scored: number;
  scoredIn: Goal | null;
}
/** The player as the balls need him: feet, heading, on foot, hands free (no gun, no move going). */
export interface BallPlayer { pos: THREE.Vector3; yaw: number; active: boolean; free: boolean }
/** Where the hands go for a held ball (the player's IK): the ball, and how it is held. */
export interface BallHands { ball: THREE.Vector3; r: number; mode: 'hold' | 'dribble' | 'shoot'; w: number }

export class Balls {
  readonly group = new THREE.Group();
  readonly balls: Ball[] = [];
  held: Ball | null = null;
  /** Things to tell the player (goal, basket). */
  onSay?: (text: string) => void;
  /** The hands, for a held ball (or the follow-through after a shot); null when none. */
  hands: BallHands | null = null;
  private pPrev = new THREE.Vector3();
  private pOk = false;
  private pVel = new THREE.Vector3();
  private phase = 0;
  private dribW = 0;
  /** A shot going up: time since the click (s), at which hoop (null: a throw at `v`), from beyond the arc, its
   *  errors (speed share, yaw rad; drawn at the click, the solve is from the release point). */
  private shooting: { t: number; hoop: Hoop | null; v: THREE.Vector3; three: boolean; es: number; ey: number } | null = null;
  private follow = 0;
  private points = 0;
  private tidyT = 0;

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
    const p = new THREE.Vector3();
    for (const b of this.balls) {
      if (b === this.held) continue;
      b.touchT += h;
      const t = b.body.translation();
      p.set(t.x, t.y, t.z);
      if (me.active) this.touch(b, p, me);
      this.roll(b, p, h);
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
    const dx = p.x - me.pos.x, dz = p.z - me.pos.z, dist = Math.hypot(dx, dz), above = p.y - me.pos.y;
    if (above > 1.95 + b.r || above < -0.4) return;
    const reach = BODY_R + b.r;
    if (dist > reach + 0.15) return;
    const v = b.body.linvel();
    if (b.kind === 'basket' && me.free && !this.held && !this.shooting && this.follow <= 0 && b.touchT > 0.6 && above < 1.6 && Math.hypot(v.x, v.y, v.z) < 8) { this.pick(b); return; }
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
        if (pts) { this.points += pts; this.onSay?.(`${pts === 3 ? 'Triplo!' : 'Cesto!'} +${pts} · ${this.points} pontos`); }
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
    this.held = null; this.shooting = null; this.hands = null;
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
      if (Math.abs(a0) > c.ha + 0.3 || Math.abs(b0) > c.hb + 0.3) continue;
      const g = this.heightAt(c.cx, c.cz);
      if (b.prev.y > g + c.top + 0.5) continue;
      let [la, lb] = loc(p), y = p.y, hit = false;
      const v = b.body.linvel();
      let va = v.x * c.ux + v.z * c.uz, vb = -v.x * c.uz + v.z * c.ux, vy = v.y;
      const A = c.ha - b.r, B = c.hb - b.r, T = g + c.top - b.r;
      if (Math.abs(la) > A) { la = Math.sign(la) * A; if (va * la > 0) va *= -0.45; hit = true; }
      if (Math.abs(lb) > B) { lb = Math.sign(lb) * B; if (vb * lb > 0) vb *= -0.45; hit = true; }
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
      if (this.shooting) return true;
      const flat = new THREE.Vector3(camDir.x, 0, camDir.z).normalize();
      const from = new THREE.Vector3(me.pos.x, me.pos.y + 2.2, me.pos.z).addScaledVector(flat, 0.25);
      // the hoop in front: the one nearest the view's line within 60 degrees and 16 m
      let hoop: Hoop | null = null, best = Math.cos((60 * Math.PI) / 180);
      for (const hp of HOOPS) {
        const d = new THREE.Vector3(hp.rim.x - from.x, 0, hp.rim.z - from.z), l = d.length();
        if (l > 16 || l < 0.3) continue;
        const c = d.dot(flat) / l;
        if (c > best) { best = c; hoop = hp; }
      }
      // the error: worse from further out and on the move
      const dist = hoop ? Math.hypot(hoop.rim.x - from.x, hoop.rim.z - from.z) : 0, moving = Math.hypot(this.pVel.x, this.pVel.z) > 1 ? 1.7 : 1;
      this.shooting = {
        t: 0, hoop, v: flat.clone().multiplyScalar(7.5).setY(3.2).addScaledVector(camDir, 1.5), three: !!hoop && hoop.three(me.pos.x, me.pos.z),
        es: gauss() * (0.004 + 0.0015 * dist) * moving, ey: gauss() * (0.004 + 0.001 * dist) * moving,
      };
      return true;
    }
    const flat = new THREE.Vector3(camDir.x, 0, camDir.z).normalize();
    let best: Ball | null = null, bd = 1.35;
    for (const b of this.balls) {
      if (b.kind !== 'foot') continue;
      const t = b.body.translation(), dx = t.x - me.pos.x, dz = t.z - me.pos.z, d = Math.hypot(dx, dz);
      if (d < bd && t.y - me.pos.y < 0.7 && dx * flat.x + dz * flat.z > -0.15) { bd = d; best = b; }
    }
    if (!best) return false;
    const lift = THREE.MathUtils.clamp(Math.asin(THREE.MathUtils.clamp(camDir.y, -1, 1)) + 0.24, 0.04, 0.8);
    const power = 21 + Math.hypot(this.pVel.x, this.pVel.z) * 0.6;
    const v = flat.clone().multiplyScalar(Math.cos(lift) * power).setY(Math.sin(lift) * power);
    best.body.wakeUp();
    best.body.setLinvel({ x: v.x, y: v.y, z: v.z }, true);
    // a little backspin under a lofted kick, a touch of side
    const side = new THREE.Vector3(flat.z, 0, -flat.x);
    best.body.setAngvel({ x: side.x * 8 * lift + (Math.random() - 0.5) * 2, y: (Math.random() - 0.5) * 6, z: side.z * 8 * lift }, true);
    best.touchT = 0;
    return true;
  }

  /** The held ball each step: dribbled walking, held standing, taken up over the head and released for a shot. */
  private carry(h: number, me: BallPlayer) {
    if (this.follow > 0) this.follow -= h;
    const b = this.held;
    if (!b) return;
    const sp = Math.hypot(this.pVel.x, this.pVel.z);
    this.dribW += ((sp > 0.5 && !this.shooting ? 1 : 0) - this.dribW) * Math.min(1, h * 8);
    // ~1.7 bounces a second walking, faster running
    this.phase += h * Math.PI * (1.5 + Math.min(sp, 6) * 0.17) * (this.dribW > 0.05 ? 1 : 0);
    if (this.shooting) {
      this.shooting.t += h;
      if (this.shooting.t >= 0.2) {
        // release from over the head, a backspin
        const s = this.shooting, ball = b, p = this.ballPos(me, 1);
        this.held = null; this.shooting = null;
        let v = s.v;
        if (s.hoop) {
          // the arc from the release point to the rim's middle: steeper close in (and if the rim is that high)
          const d = new THREE.Vector3(s.hoop.rim.x - p.x, 0, s.hoop.rim.z - p.z), dist = Math.max(0.3, d.length()), dy = s.hoop.rim.y - p.y;
          d.divideScalar(dist).applyAxisAngle(new THREE.Vector3(0, 1, 0), s.ey);
          let th = dist < 2.5 ? 1.08 : 0.92;
          while (dist * Math.tan(th) - dy < 0.1 && th < 1.4) th += 0.05;
          const sp = Math.sqrt((G * dist * dist) / (2 * Math.cos(th) ** 2 * (dist * Math.tan(th) - dy))) * (1 + s.es);
          v = d.multiplyScalar(sp * Math.cos(th)).setY(sp * Math.sin(th));
        }
        ball.mesh.position.copy(p);
        ball.body.setTranslation({ x: p.x, y: p.y, z: p.z }, true);
        ball.body.setLinvel({ x: v.x, y: v.y, z: v.z }, true);
        const back = new THREE.Vector3(v.x, 0, v.z).normalize().cross(new THREE.Vector3(0, 1, 0)).multiplyScalar(-14);
        ball.body.setAngvel({ x: back.x, y: 0, z: back.z }, true);
        ball.body.setEnabled(true);
        ball.prev.copy(p);
        ball.touchT = 0;
        ball.shot = s.hoop ? { three: s.three, hoop: s.hoop } : null;
        this.follow = 0.35;
      }
    }
  }

  /** Where the held ball is now (world), `up` 0..1 how far a shot has taken it up over the head. */
  private ballPos(me: BallPlayer, up: number) {
    const b = this.held!, f = new THREE.Vector3(Math.sin(me.yaw), 0, Math.cos(me.yaw)), r = new THREE.Vector3(-f.z, 0, f.x);
    const hold = new THREE.Vector3(me.pos.x, me.pos.y + 1.2, me.pos.z).addScaledVector(f, 0.36);
    const bounce = Math.abs(Math.cos(this.phase));
    const drib = new THREE.Vector3(me.pos.x, me.pos.y + liftAt(me.pos.x, me.pos.z) + b.r + (DRIB_H - b.r) * bounce, me.pos.z).addScaledVector(f, 0.42).addScaledVector(r, 0.24);
    const p = hold.lerp(drib, this.dribW);
    if (up > 0) p.lerp(new THREE.Vector3(me.pos.x, me.pos.y + 2.05, me.pos.z).addScaledVector(f, 0.22), up);
    return p;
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
    if (b) {
      const up = this.shooting ? THREE.MathUtils.smoothstep(this.shooting.t, 0, 0.18) : 0;
      b.mesh.position.copy(this.ballPos(me, up));
      if (this.dribW > 0.05) b.mesh.rotateOnWorldAxis(new THREE.Vector3(-Math.cos(me.yaw), 0, Math.sin(me.yaw)), 0.06);
      this.hands = { ball: b.mesh.position.clone(), r: b.r, mode: up > 0 ? 'shoot' : this.dribW > 0.5 ? 'dribble' : 'hold', w: 1 };
    } else if (this.follow > 0) {
      // the follow-through: the hands stay up a moment after the release, then come down
      const f = new THREE.Vector3(Math.sin(me.yaw), 0, Math.cos(me.yaw));
      this.hands = { ball: new THREE.Vector3(me.pos.x, me.pos.y + 2.1, me.pos.z).addScaledVector(f, 0.3), r: 0.12, mode: 'shoot', w: Math.min(1, this.follow / 0.2) };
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
