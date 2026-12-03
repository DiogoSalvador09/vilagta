// Running away from trouble like a person, not on rails: every ~0.2 s a runner looks at a fan of directions round
// "away from the danger" and takes the one that is most open (buildings, café furniture, anything with a fixed
// collider: terrace glass, umbrellas, bollards, lamps) and least crowded by other runners, without swinging round
// too sharply; between looks it turns toward it at a human rate, slows where it's tight, never steps into anything
// (slides along it instead) and keeps a little room from the people round it.
import * as THREE from 'three';
import type { Physics } from './physics';

/** Standing furniture near a point: centre and a radius that covers it. */
export interface Spot { x: number; z: number; r: number }
export interface FleeWorld {
  /** Inside a building footprint. */
  inside(x: number, z: number): boolean;
  /** Standing (not knocked loose) furniture within r of (x, z), written into `out`; returns how many. */
  furniture?(x: number, z: number, r: number, out: Spot[]): number;
  phys: Physics | null;
  fixedOnly: (c: never) => boolean;
}
export interface Runner {
  heading: number; want: number;
  /** Current and top speed (m/s; top is this person's own sprint), how far the chosen line is open (rays). */
  sp: number; top: number; open: number;
  pickT: number; stuck: number; squeeze: number;
  /** What they run from (null: a live point passed each step, e.g. the player). */
  from: THREE.Vector3 | null;
  /** Their own chair: ignored for a moment while they get out of it. */
  ignore?: { x: number; z: number; t: number };
  /** Looking back over the shoulder: seconds until the next glance, seconds left of this one. */
  glanceIn: number; glance: number;
  seed: number;
  /** Time not yet stepped (hidden runners are stepped every few frames, see Peds.stepRunner). */
  lodAcc: number;
}

const BODY = 0.27, LOOK = 3.2, FAN = 6, STEP = 0.22, RAY_LO = 0.35, RAY_HI = 1.05;

/**
 * The way out, worked out once per gunshot: a grid round the shot (0.4 m cells) of what a body can stand in
 * (no building, furniture, fence, glass, post), then for every free cell the cost of the cheapest path out of the
 * area, where steps near the shooter cost more. Runners go downhill on it, so people on a fenced café terrace find
 * the gap in the railing instead of pressing against it. Built a few milliseconds per frame (they're still reacting).
 */
export class EscapeField {
  readonly n: number; readonly x0: number; readonly z0: number;
  private blocked: Uint8Array; cost: Float32Array;
  ready = false; age = 0;
  private row = 0; private stage = 0; private heap: Heap | null = null;
  constructor(readonly from: THREE.Vector3, readonly size = 80, readonly cell = 0.4) {
    this.n = Math.ceil(size / cell); this.x0 = from.x - size / 2; this.z0 = from.z - size / 2;
    this.blocked = new Uint8Array(this.n * this.n); this.cost = new Float32Array(this.n * this.n).fill(Infinity);
  }
  /** Work for up to `ms`; true once usable. */
  build(ms: number, w: FleeWorld, groundAt: (x: number, z: number) => number): boolean {
    if (this.ready) return true;
    const t0 = performance.now(), n = this.n, c = this.cell, P = w.phys;
    const ball = P ? new P.R.Ball(0.2) : null, rot = { x: 0, y: 0, z: 0, w: 1 };
    while (this.stage === 0 && performance.now() - t0 < ms) {
      const j = this.row, z = this.z0 + (j + 0.5) * c;
      for (let i = 0; i < n; i++) {
        const x = this.x0 + (i + 0.5) * c;
        let b = w.inside(x, z) ? 1 : 0;
        if (!b && P && ball) {
          const y = groundAt(x, z);
          for (const h of [0.5, 1.05]) {
            if (P.world.intersectionWithShape({ x, y: y + h, z }, rot, ball, undefined, undefined, undefined, undefined, w.fixedOnly as never)) { b = 1; break; }
          }
        }
        this.blocked[j * n + i] = b;
      }
      if (++this.row >= n) this.stage = 1;
    }
    if (this.stage === 1 && performance.now() - t0 < ms) { this.stage = 2; this.prep(w); }
    if (this.stage !== 3 && !(this.stage === 2 && this.relax(t0, ms))) return false;
    this.ready = true;
    return true;
  }
  private prep(w: FleeWorld) {
    const n = this.n, c = this.cell;
    // café furniture (no colliders while standing): its footprint, widened by half a body
    if (w.furniture) {
      const spots: Spot[] = [], k = w.furniture(this.from.x, this.from.z, this.size * 0.72, spots);
      for (let s = 0; s < k; s++) {
        const sp = spots[s], r = sp.r + 0.18;
        const i0 = Math.floor((sp.x - r - this.x0) / c), i1 = Math.floor((sp.x + r - this.x0) / c);
        const j0 = Math.floor((sp.z - r - this.z0) / c), j1 = Math.floor((sp.z + r - this.z0) / c);
        for (let j = Math.max(0, j0); j <= Math.min(n - 1, j1); j++) for (let i = Math.max(0, i0); i <= Math.min(n - 1, i1); i++) {
          const x = this.x0 + (i + 0.5) * c, z = this.z0 + (j + 0.5) * c;
          if ((x - sp.x) ** 2 + (z - sp.z) ** 2 < r * r) this.blocked[j * n + i] = 1;
        }
      }
    }
    // Dijkstra from the edge of the area inward (8 neighbours); near the shooter every step costs more
    const cost = this.cost, heap = (this.heap = new Heap(n * n));
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      if (i && j && i < n - 1 && j < n - 1) continue;
      const k = j * n + i; if (this.blocked[k]) continue;
      cost[k] = 0; heap.push(k, 0);
    }
  }
  /** Dijkstra, in slices of the frame budget; true when done. */
  private relax(t0: number, ms: number): boolean {
    const n = this.n, c = this.cell, cost = this.cost, heap = this.heap!;
    const D = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.414], [1, -1, 1.414], [-1, 1, 1.414], [-1, -1, 1.414]];
    const fx = this.from.x, fz = this.from.z;
    let it = 0;
    while (heap.size) {
      if ((++it & 1023) === 0 && performance.now() - t0 > ms) return false;
      const k = heap.pop(), ck = cost[k], i = k % n, j = (k - i) / n;
      const x = this.x0 + (i + 0.5) * c, z = this.z0 + (j + 0.5) * c;
      const near = Math.max(0, 1 - Math.hypot(x - fx, z - fz) / 14), mul = c * (1 + 4 * near * near);
      for (const [di, dj, l] of D) {
        const a = i + di, b = j + dj;
        if (a < 0 || b < 0 || a >= n || b >= n) continue;
        const q = b * n + a;
        if (this.blocked[q]) continue;
        if (di && dj && (this.blocked[j * n + a] || this.blocked[b * n + i])) continue;   // no squeezing past corners
        const nc = ck + l * mul;
        if (nc < cost[q]) { cost[q] = nc; heap.push(q, nc); }
      }
    }
    this.stage = 3; this.heap = null;
    return true;
  }
  inside(x: number, z: number) { return x > this.x0 && z > this.z0 && x < this.x0 + this.n * this.cell && z < this.z0 + this.n * this.cell; }
  /** Cost to get out from (x, z) (Infinity: blocked / no way out; NaN: outside the area). */
  at(x: number, z: number) {
    const i = Math.floor((x - this.x0) / this.cell), j = Math.floor((z - this.z0) / this.cell);
    if (i < 0 || j < 0 || i >= this.n || j >= this.n) return NaN;
    return this.cost[j * this.n + i];
  }
  /** Downhill from (x, z): the direction to the cheapest neighbouring cell within ~1 m (null if none / outside). */
  downhill(x: number, z: number): number | null {
    if (!this.inside(x, z)) return null;
    let c0 = this.at(x, z), best: number | null = null, bc = Infinity;
    for (let k = 0; k < 16; k++) {
      const a = (k / 16) * Math.PI * 2;
      for (const r of [0.45, 0.9]) {
        const v = this.at(x + Math.sin(a) * r, z + Math.cos(a) * r);
        if (v < bc) { bc = v; best = a; }
      }
    }
    if (!isFinite(c0)) c0 = Infinity;
    return bc < c0 || !isFinite(c0) ? best : null;
  }
}
class Heap {
  private k: Int32Array; private v: Float32Array; size = 0;
  constructor(cap: number) { this.k = new Int32Array(cap * 2); this.v = new Float32Array(cap * 2); }
  push(key: number, val: number) {
    if (this.size >= this.k.length) { const k = new Int32Array(this.k.length * 2), v = new Float32Array(this.v.length * 2); k.set(this.k); v.set(this.v); this.k = k; this.v = v; }
    let i = this.size++;
    while (i > 0) { const p = (i - 1) >> 1; if (this.v[p] <= val) break; this.k[i] = this.k[p]; this.v[i] = this.v[p]; i = p; }
    this.k[i] = key; this.v[i] = val;
  }
  pop() {
    const top = this.k[0], lk = this.k[--this.size], lv = this.v[this.size];
    let i = 0;
    for (;;) {
      let c = 2 * i + 1; if (c >= this.size) break;
      if (c + 1 < this.size && this.v[c + 1] < this.v[c]) c++;
      if (this.v[c] >= lv) break;
      this.k[i] = this.k[c]; this.v[i] = this.v[c]; i = c;
    }
    this.k[i] = lk; this.v[i] = lv;
    return top;
  }
}

export function newRunner(heading: number, from: THREE.Vector3 | null, seed: number, top?: number): Runner {
  const h = (k: number) => { const s = Math.sin(seed * 12.9898 + k * 78.233) * 43758.5453; return s - Math.floor(s); };
  return {
    heading, want: heading, sp: 0.6 + h(1) * 0.6, top: top ?? 2.8 + h(2) * 1.5, open: LOOK,
    pickT: h(3) * 0.15, stuck: 0, squeeze: 0, from, glanceIn: 1.2 + h(4) * 2.5, glance: 0, seed, lodAcc: 0,
  };
}

export class FleeSteer {
  /** Everyone standing or moving near the player this frame (x, z pairs), for spacing. */
  people = new Float32Array(512); n = 0;
  private spots: Spot[] = [];
  private sn = 0;
  private ray: InstanceType<NonNullable<FleeWorld["phys"]>["R"]["Ray"]> | null = null;
  /** The way out from the latest gunshot (null: none / too old). */
  field: EscapeField | null = null;
  constructor(private w: FleeWorld) {}

  setPeople(n: number) { this.n = n; }
  addPerson(x: number, z: number) {
    if (this.n * 2 + 2 > this.people.length) { const a = new Float32Array(this.people.length * 2); a.set(this.people); this.people = a; }
    this.people[this.n * 2] = x; this.people[this.n * 2 + 1] = z; this.n++;
  }

  private loadSpots(x: number, z: number, r: number) { this.sn = this.w.furniture ? this.w.furniture(x, z, r, this.spots) : 0; }
  /** A body at (x, z) touches no building and no furniture (bar their own chair while they leave it). */
  private clear(x: number, z: number, run: Runner, furn = true): boolean {
    if (this.w.inside(x, z)) return false;
    if (!furn) return true;
    // squeezing through (hemmed in, or stepping out of their own chair): chairs get shoved aside, so only their
    // core counts, and the body turns sideways
    const sq = run.squeeze > 0;
    for (let i = 0; i < this.sn; i++) {
      const s = this.spots[i];
      if (run.ignore && run.ignore.t > 0 && Math.hypot(s.x - run.ignore.x, s.z - run.ignore.z) < 0.5) continue;
      const dx = x - s.x, dz = z - s.z, rr = sq ? s.r * 0.45 + 0.12 : s.r + BODY;
      if (dx * dx + dz * dz < rr * rr) return false;
    }
    return true;
  }
  /** How far along heading a it stays clear of buildings and furniture (sampled every 0.3 m, up to LOOK). */
  private freeDist(x: number, z: number, a: number, run: Runner) {
    const sx = Math.sin(a), sz = Math.cos(a);
    for (let d = 0.3; d <= LOOK; d += 0.3) if (!this.clear(x + sx * d, z + sz * d, run)) return d - 0.3;
    return LOOK;
  }
  /** Fixed colliders along heading a, at shin and chest height (terrace glass, umbrellas, bollards, posts). */
  private rayDist(x: number, y: number, z: number, a: number) {
    const P = this.w.phys;
    if (!P) return LOOK;
    const R = P.R;
    const ray = this.ray ??= new R.Ray({ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 1 });   // one reused ray (no WASM/GC churn)
    ray.dir.x = Math.sin(a); ray.dir.y = 0; ray.dir.z = Math.cos(a);
    let best = LOOK;
    for (const h of [RAY_LO, RAY_HI]) {
      ray.origin.x = x; ray.origin.y = y + h; ray.origin.z = z;
      const hit = P.world.castRay(ray, LOOK, true, undefined, undefined, undefined, undefined, this.w.fixedOnly as never);
      if (hit && hit.timeOfImpact < best) best = hit.timeOfImpact;
    }
    return best;
  }
  /** Others in the way along a (crowding: spreads a fleeing crowd over the street instead of a single file). */
  private crowd(x: number, z: number, a: number) {
    const sx = Math.sin(a), sz = Math.cos(a);
    let pen = 0;
    for (let i = 0; i < this.n; i++) {
      const dx = this.people[i * 2] - x, dz = this.people[i * 2 + 1] - z;
      if (dx * dx + dz * dz < 0.01 || dx * dx + dz * dz > 7) continue;
      const ahead = dx * sx + dz * sz, lat = Math.abs(dx * sz - dz * sx);
      if (ahead > 0 && lat < 0.75) pen += 0.32 * (1 - ahead / 2.7) * (1 - lat / 0.75);
    }
    return pen;
  }
  private pick(run: Runner, x: number, y: number, z: number, from: THREE.Vector3) {
    const F = this.field && this.field.ready && this.field.inside(x, z) ? this.field : null;
    const down = F ? F.downhill(x, z) : null;
    const away = down ?? Math.atan2(x - from.x, z - from.z);
    const c0 = F ? F.at(x, z) : NaN;
    // progress toward the way out (field) or straight away (no field), per direction
    const gain = (a: number) => {
      if (!F || !isFinite(c0)) return Math.cos(a - away);
      const c1 = F.at(x + Math.sin(a) * 1.2, z + Math.cos(a) * 1.2);
      if (!isFinite(c1)) return -1.2;
      return THREE.MathUtils.clamp((c0 - c1) / 1.2, -1, 1);
    };
    const cand: { a: number; s: number; fd: number }[] = [];
    const score = (a: number, fd: number) => 1.25 * fd / LOOK + 1.1 * gain(a) + 0.45 * Math.cos(a - run.heading) - this.crowd(x, z, a);
    const fan = (span: number) => {
      for (let k = -FAN; k <= FAN; k++) {
        const a = away + k * STEP * span + (k ? 0 : 0), fd = this.freeDist(x, z, a, run);
        cand.push({ a, s: score(a, fd), fd });
      }
    };
    fan(1);
    { const fd = this.freeDist(x, z, run.heading, run); cand.push({ a: run.heading, s: score(run.heading, fd), fd }); }
    // boxed in (a terrace, a doorway): look all the way round
    if (Math.max(...cand.map((c) => c.fd)) < 0.9) fan(Math.PI / (FAN * STEP));
    cand.sort((p, q) => q.s - p.s);
    // the best few, checked against the fixed colliders too
    let best = cand[0], bestS = -Infinity, bestOpen = LOOK;
    for (const c of cand.slice(0, 4)) {
      const rd = this.rayDist(x, y, z, c.a), open = Math.min(c.fd, rd);
      const s = c.s - 1.25 * (c.fd - open) / LOOK;
      if (s > bestS) { bestS = s; best = c; bestOpen = open; }
    }
    run.want = best.a; run.open = bestOpen;
  }

  /** One step for a runner standing at `pos` (moved in place; y is left to the caller). */
  step(run: Runner, pos: THREE.Vector3, dt: number, danger: THREE.Vector3) {
    const from = run.from ?? danger;
    this.loadSpots(pos.x, pos.z, LOOK + 1);
    if (run.ignore) run.ignore.t -= dt;
    if (run.squeeze > 0) run.squeeze -= dt;
    if (!this.clear(pos.x, pos.z, run)) run.squeeze = Math.max(run.squeeze, 0.25);
    if ((run.pickT -= dt) <= 0) { this.pick(run, pos.x, pos.y, pos.z, from); run.pickT = 0.16 + ((run.seed * 7.3) % 1) * 0.08; }
    // turn at a human rate (slower flat out)
    const rate = 3.2 + 3 * (1 - Math.min(1, run.sp / run.top));
    const dh = Math.atan2(Math.sin(run.want - run.heading), Math.cos(run.want - run.heading));
    run.heading += THREE.MathUtils.clamp(dh, -rate * dt, rate * dt);
    // speed: their own sprint, less where it's tight or while turning hard
    const ahead = Math.min(run.open, this.freeDist(pos.x, pos.z, run.heading, run));
    const target = run.top * THREE.MathUtils.clamp(ahead / 1.8, 0.2, 1) * (0.55 + 0.45 * Math.max(0, Math.cos(dh)));
    run.sp += THREE.MathUtils.clamp(target - run.sp, -7 * dt, 3.2 * dt);
    run.open -= run.sp * dt;
    if (run.open < BODY + 0.05) run.pickT = 0;
    // move; if the step is blocked, slide along whatever is there; nothing at all: stop and look again
    const tryStep = (a: number, k: number) => {
      const nx = pos.x + Math.sin(a) * run.sp * k * dt, nz = pos.z + Math.cos(a) * run.sp * k * dt;
      if (!this.clear(nx, nz, run)) return false;
      pos.x = nx; pos.z = nz; return true;
    };
    let moved = run.open > BODY && tryStep(run.heading, 1);
    if (!moved) for (const [o, k] of [[0.4, 0.8], [-0.4, 0.8], [0.8, 0.55], [-0.8, 0.55], [1.2, 0.35], [-1.2, 0.35]]) {
      const s = Math.sign(dh || 1);
      if (tryStep(run.heading + o * s, k)) { moved = true; break; }
    }
    if (!moved) { run.sp = Math.min(run.sp, 0.4); run.pickT = 0; run.stuck += dt; } else run.stuck = Math.max(0, run.stuck - dt);
    // hemmed in by chairs for a second: people push through them (the furniture can be shoved, a wall can't)
    if (run.stuck > 1) { run.squeeze = 0.8; run.stuck = 0; }
    // a little room from the people right next to them
    for (let i = 0; i < this.n; i++) {
      const dx = pos.x - this.people[i * 2], dz = pos.z - this.people[i * 2 + 1], d2 = dx * dx + dz * dz;
      if (d2 < 0.0004 || d2 > 0.42) continue;
      // two bodies never share space: inside 0.5 m they're pushed apart firmly, then gently out to ~0.65 m
      const d = Math.sqrt(d2), push = d < 0.5 ? (0.5 - d) * 0.6 + (0.65 - d) * 2 * dt : (0.65 - d) * 2.5 * dt;
      const nx = pos.x + (dx / d) * push, nz = pos.z + (dz / d) * push;
      if (this.clear(nx, nz, run)) { pos.x = nx; pos.z = nz; }
    }
    // the odd look back over the shoulder
    if (run.glance > 0) run.glance -= dt;
    else if ((run.glanceIn -= dt) <= 0) { run.glance = 0.55; run.glanceIn = 2 + ((run.seed * 3.7 + run.heading) % 1 + 1) % 1 * 3; }
  }
}
