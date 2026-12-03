// Pedestrians: animated people (CC0 Quaternius rig) walking the pavements near the player, each with
// their own clothes tint, height and pace; they run when a car comes fast. People far away are
// recycled onto streets near the player so the town always feels busy around you.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { loadHumanAssets, makeHuman, randomOutfit } from './human';
import { loadCrowd, makeCrowdPerson } from './crowd';
import type { Road, World } from '../world/data';
import type { Terrain } from '../world/ground';
import { buildingIndex, type Seat } from '../world/streetlife';
import { Ragdoll, type HitOpts } from './ragdoll';
import type { Physics } from './physics';

interface Ped {
  mesh: THREE.Object3D;
  mixer: THREE.AnimationMixer | null;
  walk: THREE.AnimationAction | null;
  run: THREE.AnimationAction | null;
  running: boolean;
  death: THREE.AnimationAction | null;
  /** > 0 while knocked down: seconds left before the ped is recycled. */
  down: number;
  vel: THREE.Vector3;
  road: Road; seg: number; dir: 1 | -1; side: 1 | -1; t: number; speed: number;
  /** Current distance of the walking line from the road's centreline (eased toward the segment's safe one). */
  off: number;
  pos: THREE.Vector3; heading: number;
  /** Level of detail: the meshes (shadow on/off), and animation time saved up between sparse updates. */
  parts: THREE.Mesh[]; shadow: boolean; animAcc: number; animK: number;
  /** The walk clip's own ground speed (m/s): the gait is played at speed / this. */
  clipSpeed: number;
  /** Punched: > 0 while rocked (standing, flinching), blows taken (the third knocks them down), > 0 while running off scared. */
  stun: number; hurt: number; scared: number;
  flinch: THREE.AnimationAction[];
  /** Physics ragdoll while knocked down (null: the old Death01 fall). */
  rag: Ragdoll | null;
  /** Getting up from a non-fatal knockdown: the lying pose (bone locals) blended into crouch, then standing. */
  gu: { t: number; snap: { b: THREE.Object3D; q: THREE.Quaternion; p: THREE.Vector3 }[]; dur: number; feet: THREE.Object3D[]; base: number } | null;
  crouch: THREE.AnimationAction | null; idle: THREE.AnimationAction | null;
  /** > 0: off the pavement line (after getting up), running away along `heading` until out of sight. */
  free: number;
}

/** Nobody is drawn beyond this (a person is a few pixels tall there); shadows only near the player. */
const DRAW_DIST = 85, SHADOW_DIST = 25;
/** Café customers: pool size, how far round the player chairs get filled, and how the sitting clip is lined up
 *  on a monobloc chair (seat ~0.45 m) and a café table top. */
const MAX_RAGS = 10;
const SIT_N = 48, SIT_RANGE = 115, SIT_BACK = 0.0, SIT_DY = 0.0, TABLE_TOP = 0.73;

const RADIUS = 170;

export class Peds {
  readonly group = new THREE.Group();
  readonly list: Ped[] = [];
  private idlers: { obj: THREE.Object3D; mixer: THREE.AnimationMixer; shadow?: boolean; acc?: number }[] = [];
  /** Set by main: people outside the view are not drawn at all (their meshes can't frustum-cull themselves). */
  camera: THREE.Camera | null = null;
  private frustum = new THREE.Frustum();
  private sphere = new THREE.Sphere(new THREE.Vector3(), 1.3);
  private m4 = new THREE.Matrix4();
  private onScreen(at: THREE.Vector3) {
    if (!this.camera) return true;
    this.sphere.center.set(at.x, at.y + 0.9, at.z);
    return this.frustum.intersectsSphere(this.sphere);
  }
  private setShadow(o: THREE.Object3D, on: boolean) { o.traverse((m) => { if ((m as THREE.Mesh).isMesh) m.castShadow = on; }); }
  /** Fired when a car knocks someone down (wanted level). */
  onHit?: () => void;
  /** Set by main: knocked-down people become physics ragdolls (at most MAX_RAGS simulating at once). */
  phys: Physics | null = null;
  private rags: Ragdoll[] = [];
  private bidx: ReturnType<typeof buildingIndex> | null = null;
  /** The muscles of every simulating ragdoll: called by main on each 60 Hz physics step. */
  prePhysics(h: number) { for (const r of this.rags) r.control(h); }
  private urban: Road[];
  private rnd = 1;
  private tmp = new THREE.Vector3();
  private tq = new THREE.Quaternion();
  /** Per road segment and physical side (+normal, -normal): how far from the centreline people can walk
   *  without touching a building (NaN = no pavement room there: they turn back instead of walking through). */
  private safe = new Map<Road, Float32Array>();
  /** Café customers: a pool of seated people moved onto the occupied terrace chairs nearest the player. */
  private seats: Seat[] = [];
  private occupied: number[] = [];
  private sitters: { obj: THREE.Object3D; mixer: THREE.AnimationMixer; seat: number; shadow?: boolean; acc?: number }[] = [];
  private cups: THREE.InstancedMesh | null = null;
  private seatTimer = 0;

  constructor(world: World, private terrain: Terrain, count = 60, seats: Seat[] = []) {
    this.urban = world.roads.filter((r) => r.drivable && r.pts.length >= 4 && r.cls !== 'trunk' && r.cls !== 'primary');
    if (!this.urban.length) return;
    const idx = buildingIndex(world.buildings);
    this.bidx = idx;
    for (const r of this.urban) {
      const n = r.pts.length / 2 - 1, a = new Float32Array(n * 2).fill(NaN), hw = r.width / 2;
      for (let sg = 0; sg < n; sg++) {
        const ax = r.pts[sg * 2], az = r.pts[sg * 2 + 1], bx = r.pts[sg * 2 + 2], bz = r.pts[sg * 2 + 3];
        const len = Math.hypot(bx - ax, bz - az);
        if (len < 0.01) continue;
        const nx = -(bz - az) / len, nz = (bx - ax) / len;
        for (let k = 0; k < 2; k++) {
          const sgn = k ? -1 : 1;
          for (let off = hw + 1.3; off >= hw + 0.5 - 1e-6; off -= 0.2) {
            let ok = true;
            for (let t = 0; t <= 1.0001 && ok; t += 0.25) {
              const x = ax + (bx - ax) * t, z = az + (bz - az) * t;
              for (const o of [off, off + 0.35]) if (idx.inside(x + nx * sgn * o, z + nz * sgn * o)) { ok = false; break; }
            }
            if (ok) { a[sg * 2 + k] = off; break; }
          }
        }
      }
      this.safe.set(r, a);
    }
    this.seats = seats;
    seats.forEach((_, i) => { const h = Math.sin(i * 91.7 + 3.1) * 43758.5; if (h - Math.floor(h) < 0.62) this.occupied.push(i); });
    for (let i = 0; i < count; i++) {
      const ped: Ped = {
        mesh: new THREE.Group(), mixer: null, walk: null, run: null, running: false, death: null, down: 0, vel: new THREE.Vector3(),
        road: this.urban[(i * 11 + 5) % this.urban.length], seg: 0, dir: i % 2 ? 1 : -1, side: i % 3 ? 1 : -1,
        t: 0.5, speed: 1.1 + (i % 5) * 0.12, pos: new THREE.Vector3(), heading: 0, off: 0,
        parts: [], shadow: true, animAcc: 0, animK: i % 4, clipSpeed: 1.3,
        stun: 0, hurt: 0, scared: 0, flinch: [], rag: null, gu: null, crouch: null, idle: null, free: 0,
      };
      this.list.push(ped);
    }
    Promise.all([loadHumanAssets(), loadCrowd().catch((e) => { console.warn('crowd', e); return null; })]).then(([a, crowd]) => {
      // The 10 Rocketbox people (crowd.ts), round-robin; the Quaternius placeholders only if they failed to load.
      const person = (k: number, seed: number, height: number) => crowd ? makeCrowdPerson(crowd[k % crowd.length]) : { ...makeHuman(a, randomOutfit(seed), height), walkSpeed: 1.3 };
      this.list.forEach((p, i) => {
        const h = person(i, i + 1, 1.62 + ((i * 37) % 23) / 100);
        p.clipSpeed = h.walkSpeed;
        p.mesh = h.object;
        h.object.traverse((o) => { if ((o as THREE.Mesh).isMesh) p.parts.push(o as THREE.Mesh); });
        p.mixer = h.mixer;
        p.walk = h.action('Walk_Loop'); p.walk?.play(); if (p.walk) p.walk.time = (i * 0.37) % 1;
        h.mixer.update(0.01);   // posed from the first frame (no T-pose)
        p.run = h.action('Jog_Fwd_Loop'); p.run?.play(); p.run?.setEffectiveWeight(0);
        p.death = h.action('Death01'); if (p.death) { p.death.setLoop(THREE.LoopOnce, 1); p.death.clampWhenFinished = true; }
        p.flinch = ['Hit_Head', 'Hit_Chest'].map((n) => h.action(n)).filter((x): x is THREE.AnimationAction => !!x);
        for (const f of p.flinch) { f.setLoop(THREE.LoopOnce, 1); f.clampWhenFinished = true; }
        p.crouch = h.action('Crouch_Idle_Loop'); p.idle = h.action('Idle_Loop');
        this.group.add(h.object);
      });
      // People standing and chatting in pairs outside real cafés and shops.
      const spots = world.shops.filter((sh) => /cafe|restaurant|bar|bakery|pastry|ice_cream/.test(sh.kind)).slice(0, 40);
      spots.forEach((sh, k) => {
        // Shop points sit inside the building: move to the pavement of the nearest street.
        let best = { d: Infinity, x: 0, z: 0, w: 6 };
        for (const r of this.urban) for (let i = 0; i < r.pts.length / 2 - 1; i++) {
          const ax = r.pts[i * 2], az = r.pts[i * 2 + 1], ex = r.pts[i * 2 + 2] - ax, ez = r.pts[i * 2 + 3] - az;
          const t = Math.max(0, Math.min(1, ((sh.x - ax) * ex + (sh.z - az) * ez) / (ex * ex + ez * ez || 1)));
          const px = ax + ex * t, pz = az + ez * t, d = Math.hypot(sh.x - px, sh.z - pz);
          if (d < best.d) best = { d, x: px, z: pz, w: r.width };
        }
        if (best.d > 30) return;
        const nx = (sh.x - best.x) / (best.d || 1), nz = (sh.z - best.z) / (best.d || 1);
        const off = Math.min(best.d - 0.8, best.w / 2 + 1.6);
        const cx = best.x + nx * off, cz = best.z + nz * off;
        for (const side of [-1, 1]) {
          const h = person(k * 2 + (side > 0 ? 1 : 0) + 3, 500 + k * 2 + side, 1.6 + ((k * 13) % 20) / 100);
          const x = cx - nz * side * 0.5, z = cz + nx * side * 0.5;
          if (idx.inside(x, z)) continue;
          h.object.position.set(x, this.terrain.heightAt(x, z) + 0.13, z);
          h.object.rotation.y = Math.atan2(nz * side, -nx * side) + Math.PI / 2;
          const talk = h.action(k % 3 === 0 ? 'Idle_Loop' : 'Idle_Talking_Loop');
          talk?.play(); if (talk) talk.time = (k * 0.7 + side) % 3;
          h.mixer.update(0.01);
          this.idlers.push({ obj: h.object, mixer: h.mixer });
          this.group.add(h.object);
        }
      });
      if (this.occupied.length) {
        for (let k = 0; k < SIT_N; k++) {
          const h = person(k + 7, 900 + k * 7, 1.6 + ((k * 17) % 22) / 100);
          const act = h.action(k % 3 === 0 ? 'Sitting_Talking_Loop' : 'Sitting_Idle_Loop');
          act?.play(); if (act) act.time = (k * 0.9) % 4;
          h.object.visible = false;
          this.sitters.push({ obj: h.object, mixer: h.mixer, seat: -1 });
          this.group.add(h.object);
        }
        // A coffee (cup on its saucer) on the table in front of most customers.
        const cup = new THREE.CylinderGeometry(0.042, 0.033, 0.075, 12).translate(0, 0.0375 + 0.008, 0);
        const saucer = new THREE.CylinderGeometry(0.075, 0.06, 0.008, 14).translate(0, 0.004, 0);
        const g = mergeGeometries([cup, saucer]);
        this.cups = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ color: 0xf4f2ee, roughness: 0.35 }), SIT_N);
        this.cups.count = 0; this.cups.frustumCulled = false;
        this.group.add(this.cups);
      }
    }).catch((e) => console.warn('peds', e));
  }

  /** Safe walking offset for segment `seg` on the side the ped walks (NaN = blocked). */
  private offAt(r: Road, seg: number, physSide: number) { const a = this.safe.get(r); return a ? a[seg * 2 + (physSide > 0 ? 0 : 1)] : NaN; }
  /** Turn round on the same pavement (flipping dir alone would teleport them across the street). */
  private turn(p: Ped, t: number) { p.dir = -p.dir as 1 | -1; p.side = -p.side as 1 | -1; p.t = t; }

  /** Move the seated pool onto the occupied chairs nearest the player (only people who leave range move). */
  private seatPeople(near: THREE.Vector3) {
    const want: { i: number; d: number }[] = [];
    for (const i of this.occupied) {
      const s = this.seats[i], d = Math.hypot(s.x - near.x, s.z - near.z);
      if (d < SIT_RANGE) want.push({ i, d });
    }
    want.sort((a, b) => a.d - b.d);
    const keep = new Set(want.slice(0, this.sitters.length).map((w) => w.i));
    const used = new Set<number>();
    for (const st of this.sitters) {
      // Someone the player can see stays put (no popping); only off-screen / far ones are moved.
      const seen = st.seat >= 0 && st.obj.visible && st.obj.position.distanceTo(near) < DRAW_DIST;
      if (keep.has(st.seat) || seen) used.add(st.seat); else st.seat = -1;
    }
    const free = this.sitters.filter((st) => st.seat < 0);
    for (const w of want.slice(0, this.sitters.length)) {
      if (used.has(w.i) || !free.length) continue;
      const st = free.pop()!, s = this.seats[w.i];
      st.seat = w.i;
      // The clip sits the body over the origin: push it back a little so the hips land on the chair seat.
      st.obj.position.set(s.x - Math.sin(s.yaw) * SIT_BACK, s.y + SIT_DY, s.z - Math.cos(s.yaw) * SIT_BACK);
      st.obj.rotation.y = s.yaw;
      st.mixer.update(0.01);                         // pose them now: never a T-pose frame
      st.obj.visible = false;                        // shown by update() once checked against the view
    }
    for (const st of free) st.obj.visible = false;
    if (this.cups) {
      let n = 0;
      const m = new THREE.Matrix4();
      for (const st of this.sitters) {
        if (st.seat < 0 || (st.seat * 7) % 5 === 0) continue;   // most have a coffee
        const s = this.seats[st.seat], dx = s.x - s.tx, dz = s.z - s.tz, l = Math.hypot(dx, dz) || 1;
        m.makeTranslation(s.tx + (dx / l) * 0.2, s.ty + TABLE_TOP, s.tz + (dz / l) * 0.2);
        this.cups.setMatrixAt(n++, m);
      }
      this.cups.count = n; this.cups.instanceMatrix.needsUpdate = true;
    }
  }

  private random() { this.rnd = (this.rnd * 16807) % 2147483647; return this.rnd / 2147483647; }

  /** Put a ped on a random pavement within RADIUS of the player. */
  private respawn(p: Ped, near: THREE.Vector3) {
    for (let tries = 0; tries < 80; tries++) {
      const r = this.urban[Math.floor(this.random() * this.urban.length)];
      const segs = r.pts.length / 2 - 1;
      const s = Math.floor(this.random() * segs);
      const x = r.pts[s * 2], z = r.pts[s * 2 + 1];
      const d = Math.hypot(x - near.x, z - near.z);
      if (!(d < RADIUS * 0.9 && d > 25)) continue;
      // Never appear in plain view: either behind the camera / off-screen, or past the draw distance.
      this.tmp.set(x, this.terrain.heightAt(x, z), z);
      if (d < DRAW_DIST + 5 && this.onScreen(this.tmp)) continue;
      const off = this.offAt(r, s, p.side * p.dir);
      if (isNaN(off)) continue;
      p.road = r; p.seg = s; p.t = this.random(); p.off = off; return;
    }
  }

  private place(p: Ped) {
    const pts = p.road.pts;
    const i0 = p.seg * 2, i1 = (p.seg + 1) * 2;
    const ax = pts[i0], az = pts[i0 + 1], bx = pts[i1], bz = pts[i1 + 1];
    const x = ax + (bx - ax) * p.t, z = az + (bz - az) * p.t;
    const dx = (bx - ax) * p.dir, dz = (bz - az) * p.dir;
    const len = Math.hypot(dx, dz) || 1;
    const rx = -dz / len, rz = dx / len;
    const safe = this.offAt(p.road, p.seg, p.side * p.dir);
    if (!isNaN(safe)) p.off += (safe - p.off) * 0.12;
    const off = p.off * p.side;
    const wx = x + rx * off, wz = z + rz * off;
    p.pos.set(wx, this.terrain.heightAt(wx, wz) + 0.13, wz);
    const want = Math.atan2(dx, dz);
    let dh = want - p.heading; dh = Math.atan2(Math.sin(dh), Math.cos(dh));
    p.heading += dh * 0.2;
    p.mesh.position.copy(p.pos);
    p.mesh.rotation.y = p.heading;
  }

  /**
   * Hit whoever is within `r` of a point (punches, shots). `knock`: knocked down (a shot, the punch combo's
   * finisher); otherwise rocked: a flinch toward the blow, then they run off, and the third blow in a row knocks
   * them down anyway. Returns true on a hit.
   */
  strike(at: THREE.Vector3, push: THREE.Vector3, r = 1.5, knock = true): boolean {
    for (const p of this.list) {
      if (p.down > 0) continue;
      if (Math.hypot(p.pos.x - at.x, p.pos.z - at.z) < r) {
        if (knock || p.hurt >= 2 || !p.flinch.length) this.hit(p, push, { kind: 'punch', lethal: false, at }); else this.rock(p, push);
        return true;
      }
    }
    return false;
  }

  /**
   * The first standing person a ray passes through within `maxT`: each person is an upright capsule (0.28 m round,
   * feet to 1.75 m). Returns their index, the distance along the ray and the point.
   */
  rayHit(o: THREE.Vector3, d: THREE.Vector3, maxT: number): { i: number; t: number; point: THREE.Vector3 } | null {
    let best: { i: number; t: number; point: THREE.Vector3 } | null = null, bt = maxT;
    const R = 0.28, a = d.x * d.x + d.z * d.z;
    this.list.forEach((p, i) => {
      if (p.down > 0 || !p.mesh.visible) return;
      const ox = o.x - p.pos.x, oz = o.z - p.pos.z;
      let t: number;
      if (a < 1e-9) { if (ox * ox + oz * oz > R * R) return; t = 0; }
      else {
        const b = ox * d.x + oz * d.z, c = ox * ox + oz * oz - R * R, disc = b * b - a * c;
        if (disc < 0) return;
        t = (-b - Math.sqrt(disc)) / a;
        if (t < 0) t = (-b + Math.sqrt(disc)) / a;   // starting inside: the far side
      }
      if (t < 0 || t >= bt) return;
      const y = o.y + d.y * t - p.pos.y;
      if (y < 0 || y > 1.75) return;
      bt = t; best = { i, t, point: o.clone().addScaledVector(d, t) };
    });
    return best;
  }
  /** A bullet: down they go, pushed along it. True if it dropped someone standing (a kill). */
  shoot(i: number, dir: THREE.Vector3, at?: THREE.Vector3): boolean {
    const p = this.list[i];
    if (!p || p.down > 0) return false;
    // a leg wound is not fatal: down, clutching it, then up and away (no kill)
    const leg = !!at && at.y - p.pos.y < 0.85;
    this.hit(p, dir.clone().multiplyScalar(3).setY(0.4), { kind: 'shot', lethal: !leg, at });
    return !leg;
  }
  /** Shots fired: everyone within `r` runs off. */
  panic(at: THREE.Vector3, r: number) {
    for (const p of this.list) if (p.down <= 0 && Math.hypot(p.pos.x - at.x, p.pos.z - at.z) < r) p.scared = Math.max(p.scared, 10);
  }

  /** Who a punch turns to: the nearest person standing within `reach` of `from` and about 70° either side of `facing`. */
  target(from: THREE.Vector3, facing: number, reach = 2.3): THREE.Vector3 | null {
    let best: THREE.Vector3 | null = null, bd = reach;
    for (const p of this.list) {
      if (p.down > 0 || Math.abs(p.pos.y - from.y) > 1.5) continue;
      const dx = p.pos.x - from.x, dz = p.pos.z - from.z, d = Math.hypot(dx, dz);
      if (d >= bd) continue;
      let a = Math.atan2(dx, dz) - facing; a = Math.atan2(Math.sin(a), Math.cos(a));
      if (Math.abs(a) < 1.2) { bd = d; best = p.pos; }
    }
    return best;
  }

  /** A blow that doesn't drop them: they turn to it and flinch, then run off along the street, away from it. */
  private rock(p: Ped, push: THREE.Vector3) {
    p.hurt++; p.stun = 0.55; p.scared = 8;
    p.heading = Math.atan2(-push.x, -push.z);
    p.mesh.rotation.y = p.heading;
    const pts = p.road.pts, i0 = p.seg * 2;
    p.dir = (pts[i0 + 2] - pts[i0]) * push.x + (pts[i0 + 3] - pts[i0 + 1]) * push.z >= 0 ? 1 : -1;
    p.walk?.setEffectiveWeight(0); p.run?.setEffectiveWeight(0);
    for (const f of p.flinch) f.stop();
    p.flinch[p.hurt % p.flinch.length].reset().setEffectiveWeight(1).play();
  }

  private hit(p: Ped, carVel: THREE.Vector3, opts: HitOpts = {}) {
    if (p.gu) this.endGetUp(p);
    p.free = 0;
    p.down = 12; p.stun = 0;
    p.vel.copy(carVel).multiplyScalar(0.7).setY(Math.min(6, carVel.length() * 0.35));
    p.walk?.stop(); p.run?.stop();
    for (const f of p.flinch) f.stop();
    if (this.phys && p.mixer) {
      try {
        const hard = carVel.length() > 5;      // a vehicle (shots and punches push ~3 m/s)
        // Realistic, not film physics: a vehicle carries the body along with little lift (wrap / forward
        // projection, ~0.1 g of the impact speed upward); a shot or a punch barely pushes, the person collapses.
        const sp = carVel.length();
        const v = hard ? carVel.clone().multiplyScalar(0.75).setY(sp < 7 ? 0 : Math.min(2.2, sp * 0.12))
          : carVel.clone().setY(0).setLength(Math.min(1.6, Math.max(0.8, sp * 0.45))).setY(0.1);
        if (this.rags.length >= MAX_RAGS) this.rags.shift()!.freeze();
        // A car: fatal from ~40 km/h (pedestrian fatality risk climbs steeply past 40-50 km/h), else they get up.
        const o: HitOpts = hard ? { kind: 'car', lethal: sp > 11, at: p.pos.clone().setY(p.pos.y + 0.6) } : opts;
        p.rag = new Ragdoll(this.phys, p.mesh, v, hard, o);
        p.down = 30;                                                   // lies there 30 s (a body you can still hit)
        this.rags.push(p.rag);
        this.onHit?.();
        return;
      } catch (e) { console.warn(e); p.rag = null; }
    }
    p.death?.reset().play();
    this.onHit?.();
  }

  /** From the lying ragdoll to the crouch: freeze the bodies, stand the root up at the pelvis facing the feet
   *  (on the back: they sit up toward them) or the head (face down: they push up), keep the pose exactly, then
   *  blend it into the crouch, and the crouch into standing. */
  private startGetUp(p: Ped, playerPos: THREE.Vector3) {
    const rag = p.rag!;
    const up = rag.faceUp(), pel = rag.partPos('pelvis');
    const to = up ? rag.partPos('calf_l').add(rag.partPos('calf_r')).multiplyScalar(0.5) : rag.partPos('head');
    let hd = Math.atan2(to.x - pel.x, to.z - pel.z);
    if (!isFinite(hd)) hd = p.heading;
    rag.freeze();
    this.rags = this.rags.filter((r) => r !== rag);
    // re-root without moving anything: keep every bone's world transform
    const pb = rag.pelvis; pb.updateWorldMatrix(true, false);
    const mw = pb.matrixWorld.clone();
    p.pos.set(pel.x, this.terrain.heightAt(pel.x, pel.z) + 0.13, pel.z);
    p.mesh.position.copy(p.pos); p.mesh.rotation.set(0, hd, 0); p.heading = hd;
    p.mesh.updateMatrixWorld(true);
    pb.parent!.updateWorldMatrix(true, false);
    const loc = new THREE.Matrix4().copy(pb.parent!.matrixWorld).invert().multiply(mw);
    loc.decompose(pb.position, pb.quaternion, new THREE.Vector3());
    const snap: { b: THREE.Object3D; q: THREE.Quaternion; p: THREE.Vector3 }[] = [];
    p.mesh.traverse((o) => { if ((o as THREE.Bone).isBone) snap.push({ b: o, q: o.quaternion.clone(), p: o.position.clone() }); });
    for (const m of p.parts) m.frustumCulled = true;
    p.rag = null;
    p.mixer!.stopAllAction();
    for (const a of [p.crouch!, p.idle!]) { a.reset().play(); }
    p.crouch!.setEffectiveWeight(1); p.idle!.setEffectiveWeight(0);
    const feet = ['Bip01_L_Foot', 'Bip01_R_Foot'].map((n) => p.mesh.getObjectByName(n)).filter((o): o is THREE.Object3D => !!o);
    p.gu = { t: 0, snap, dur: up ? 1.25 : 1.05, feet, base: p.pos.y };
    p.down = 0;
    void playerPos;
  }
  private tickGetUp(p: Ped, dt: number) {
    const g = p.gu!;
    g.t += dt;
    const D2 = 0.75;                                     // crouch -> standing
    const e = (x: number) => x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x);
    const a = e((g.t - g.dur * 0.85) / D2);            // standing weight (starts just before the crouch is reached)
    p.crouch!.setEffectiveWeight(1 - a); p.idle!.setEffectiveWeight(a);
    p.mixer!.update(dt);
    const w = e(g.t / g.dur);                          // lying pose -> animation
    // feet planted: the retargeted crouch carries the hips lower than these avatars' legs, so lift the root until
    // the lower foot (ankle ~8 cm up) rests on the ground; blended in with the animation's weight
    p.mesh.position.y = g.base; p.mesh.updateMatrixWorld(true);
    if (g.feet.length) {
      let lo = Infinity; for (const f of g.feet) lo = Math.min(lo, f.getWorldPosition(this.tmp).y);
      p.mesh.position.y = g.base + (g.base - 0.13 + 0.08 - lo) * w;
    }
    if (w < 1) for (const s of g.snap) {
      this.tq.copy(s.b.quaternion); s.b.quaternion.copy(s.q).slerp(this.tq, w);   // (slerpQuaternions into its own operand would alias)
      if (s.b === g.snap[0].b || /Pelvis|Bip01$/.test(s.b.name)) s.b.position.lerpVectors(s.p, s.b.position, w);
    }
    if (g.t > g.dur * 0.85 + D2) this.endGetUp(p);
  }
  private endGetUp(p: Ped) {
    p.gu = null;
    p.crouch?.stop(); p.idle?.stop();
    p.walk?.reset().play(); p.run?.reset().play();
    p.walk?.setEffectiveWeight(0); p.run?.setEffectiveWeight(1);
    p.running = true; p.scared = 10; p.hurt = 0;
    p.free = 8;
  }
  /** Back on their feet: run off (away from where they were facing the danger) until out of sight, then rejoin. */
  private tickFree(p: Ped, dt: number, playerPos: THREE.Vector3) {
    p.free -= dt;
    // away from the player, turning off walls
    const away = Math.atan2(p.pos.x - playerPos.x, p.pos.z - playerPos.z);
    let dh = Math.atan2(Math.sin(away - p.heading), Math.cos(away - p.heading));
    const fx = Math.sin(p.heading), fz = Math.cos(p.heading);
    if (this.bidx?.inside(p.pos.x + fx * 1.4, p.pos.z + fz * 1.4)) dh = 1.2;
    p.heading += THREE.MathUtils.clamp(dh, -3 * dt, 3 * dt);
    const sp = Math.min(3.6, 1.2 + (8 - p.free) * 2.5);  // accelerating into the run
    const nx = p.pos.x + Math.sin(p.heading) * sp * dt, nz = p.pos.z + Math.cos(p.heading) * sp * dt;
    if (!this.bidx?.inside(nx, nz)) { p.pos.x = nx; p.pos.z = nz; }
    p.pos.y = this.terrain.heightAt(p.pos.x, p.pos.z) + 0.13;
    p.mesh.position.copy(p.pos); p.mesh.rotation.y = p.heading;
    p.mixer?.update(dt * Math.max(0.6, sp / 3.2));
    const vis = p.pos.distanceTo(playerPos) < DRAW_DIST && this.onScreen(p.pos);
    if (p.mesh.visible !== vis) p.mesh.visible = vis;
    if (p.free <= 0) { if (vis) p.free = 1; else { p.free = 0; this.respawn(p, playerPos); } }
  }

  private frame = 0;
  update(dt: number, playerPos: THREE.Vector3, carSpeed: number, carPos?: THREE.Vector3, carVel?: THREE.Vector3) {
    this.frame++;
    if (this.camera) {
      this.camera.updateMatrixWorld();
      this.frustum.setFromProjectionMatrix(this.m4.multiplyMatrices(this.camera.projectionMatrix, this.camera.matrixWorldInverse));
    }
    for (const it of this.idlers) {
      const d = it.obj.position.distanceTo(playerPos);
      const vis = d < DRAW_DIST && this.onScreen(it.obj.position);
      if (it.obj.visible !== vis) it.obj.visible = vis;
      const sh = d < SHADOW_DIST;
      if (it.shadow !== sh) { it.shadow = sh; this.setShadow(it.obj, sh); }
      if (vis) { it.acc = (it.acc ?? 0) + dt; if (d < 40 || this.frame % (d < 70 ? 2 : 4) === 0) { it.mixer.update(it.acc); it.acc = 0; } }
    }
    if (this.sitters.length && (this.seatTimer -= dt) <= 0) { this.seatTimer = 0.8; this.seatPeople(playerPos); }
    for (const st of this.sitters) {
      if (st.seat < 0) continue;
      const d = st.obj.position.distanceTo(playerPos);
      const vis = d < DRAW_DIST && this.onScreen(st.obj.position);
      if (st.obj.visible !== vis) st.obj.visible = vis;
      const sh = d < SHADOW_DIST;
      if (st.shadow !== sh) { st.shadow = sh; this.setShadow(st.obj, sh); }
      if (vis) { st.acc = (st.acc ?? 0) + dt; if (d < 40 || this.frame % (d < 70 ? 2 : 4) === 0) { st.mixer.update(st.acc); st.acc = 0; } }
    }
    for (const p of this.list) {
      if (p.gu) { this.tickGetUp(p, dt); continue; }
      if (p.free > 0) { this.tickFree(p, dt, playerPos); continue; }
      if (p.down > 0 && p.rag) {
        // Ragdoll: physics until it comes to rest, then it lies there until recycled.
        p.down -= dt;
        if (p.rag.alive && !p.rag.update(dt)) this.rags = this.rags.filter((r) => r !== p.rag);
        // not fatal: once they've lain still a moment (and writhed a little), they get up
        if (p.rag.alive && !p.rag.lethal && p.rag.mode === 'ground' && p.rag.modeT > 2.2 && p.rag.calm > 0.6 && p.crouch && p.idle) { this.startGetUp(p, playerPos); continue; }
        { const pel = p.rag.pelvis.getWorldPosition(this.tmp), d = pel.distanceTo(playerPos);
          const vis = d < DRAW_DIST && this.onScreen(pel);
          if (p.mesh.visible !== vis) p.mesh.visible = vis; }
        if (p.down <= 0 && p.mesh.visible) p.down = 3;          // never vanish while looked at
        if (p.down <= 0) {
          p.rag.dispose(); this.rags = this.rags.filter((r) => r !== p.rag); p.rag = null;
          p.walk?.reset().play(); p.run?.reset().play(); p.run?.setEffectiveWeight(0); p.running = false; p.hurt = 0; p.scared = 0;
          p.mixer?.update(0.01);
          this.respawn(p, playerPos);
        }
        continue;
      }
      if (p.down > 0) {
        // Flying / lying on the road.
        p.down -= dt;
        p.vel.y -= 9.8 * dt;
        p.pos.addScaledVector(p.vel, dt);
        const g = this.terrain.heightAt(p.pos.x, p.pos.z) + 0.13;
        if (p.pos.y < g) { p.pos.y = g; p.vel.multiplyScalar(0.4); p.vel.y = 0; }
        p.mesh.position.copy(p.pos);
        p.mixer?.update(dt);
        if (p.down <= 0) { p.death?.stop(); p.walk?.reset().play(); p.run?.reset().play(); p.run?.setEffectiveWeight(0); p.running = false; p.hurt = 0; p.scared = 0; this.respawn(p, playerPos); }
        continue;
      }
      if (p.stun > 0) {
        // Rocked by a punch: stands and flinches, then (scared) runs off.
        p.stun -= dt;
        p.mixer?.update(dt);
        if (p.stun > 0) continue;
        for (const f of p.flinch) f.stop();
        p.walk?.setEffectiveWeight(p.running ? 0 : 1); p.run?.setEffectiveWeight(p.running ? 1 : 0);
      }
      if (p.scared > 0 && (p.scared -= dt) <= 0) p.hurt = 0;
      if (carPos && carVel && carVel.lengthSq() > 9 && Math.abs(p.pos.x - carPos.x) < 2.6 && Math.abs(p.pos.z - carPos.z) < 2.6 && p.pos.distanceTo(carPos) < 2.3) {
        this.hit(p, carVel);
        continue;
      }
      if (p.pos.lengthSq() === 0 || p.pos.distanceTo(playerPos) > RADIUS) this.respawn(p, playerPos);
      const dist = p.pos.distanceTo(playerPos);
      const flee = (dist < 10 && carSpeed > 5) || p.scared > 0;
      if (flee !== p.running) {
        p.running = flee;
        p.walk?.setEffectiveWeight(flee ? 0 : 1);
        p.run?.setEffectiveWeight(flee ? 1 : 0);
      }
      const pace = p.speed * (flee ? 3.2 : 1);
      const pts = p.road.pts;
      const i0 = p.seg * 2, i1 = (p.seg + 1) * 2;
      const segLen = Math.hypot(pts[i1] - pts[i0], pts[i1 + 1] - pts[i0 + 1]) || 1;
      p.t += (pace * dt * p.dir) / segLen;
      const segCount = pts.length / 2 - 1;
      // Next segment has no room between kerb and facade (or the street ends): turn round on this pavement.
      if (p.t > 1) { if (p.seg < segCount - 1 && !isNaN(this.offAt(p.road, p.seg + 1, p.side * p.dir))) { p.seg++; p.t -= 1; } else this.turn(p, 1); }
      else if (p.t < 0) { if (p.seg > 0 && !isNaN(this.offAt(p.road, p.seg - 1, p.side * p.dir))) { p.seg--; p.t += 1; } else this.turn(p, 0); }
      this.place(p);
      // Cost control: nobody drawn far away, only the closest cast shadows, and sparser animation with distance.
      const vis = dist < DRAW_DIST && this.onScreen(p.pos);
      if (p.mesh.visible !== vis) p.mesh.visible = vis;
      const sh = dist < SHADOW_DIST;
      if (p.shadow !== sh) { p.shadow = sh; for (const m of p.parts) m.castShadow = sh; }
      if (p.mixer && vis) {
        // Animation LOD: every frame up close, every 2nd / 4th frame further out; the time is saved up,
        // so the gait keeps its pace and stays in step with the walking speed.
        const every = dist < 30 ? 1 : dist < 70 ? 2 : 4;
        p.animAcc += dt;
        if (++p.animK >= every) { p.animK = 0; p.mixer.update(p.animAcc * (flee ? 1 : p.speed / p.clipSpeed)); p.animAcc = 0; }
      }
    }
  }
}
