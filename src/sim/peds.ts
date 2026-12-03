// Pedestrians: animated people (CC0 Quaternius rig) walking the pavements near the player, each with
// their own clothes tint, height and pace; they run when a car comes fast. People far away are
// recycled onto streets near the player so the town always feels busy around you.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { loadHumanAssets, makeHuman, randomOutfit } from './human';
import { loadCrowd, makeCrowdPerson, retargetLate } from './crowd';
import type { Road, World } from '../world/data';
import type { Terrain } from '../world/ground';
import { buildingIndex, type Seat } from '../world/streetlife';
import { Ragdoll, type HitOpts } from './ragdoll';
import { GetUp } from './getup';
import type { Physics } from './physics';
import { handMadeEsplanada, inEsplanada } from '../world/landmarks/esplanadas';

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
  gu: GetUp | null;
  crouch: THREE.AnimationAction | null; idle: THREE.AnimationAction | null;
  /** > 0: off the pavement line (after getting up), running away along `heading` until out of sight. */
  free: number;
  /** How they take trouble (rolled once): run off, cower (crouch, hands in), or square up and fight back. */
  temper: 'flee' | 'cower' | 'fight';
  /** Seconds left: cowering / fighting the player / stopped watching something (`watchAt`). */
  cower: number; fight: number; watch: number; watchAt: THREE.Vector3;
  /** Fighting: time into the jab being thrown (-1 none), its landing done, wait before the next. */
  punchT: number; punchHit: boolean; punchWait: number;
  punch: THREE.AnimationAction | null;
  /** A blow's reaction on top of the animation (head snapped back / doubled over) and the stagger it causes. */
  react: { t: number; kind: 'head' | 'body'; side: number } | null;
  kickV: THREE.Vector3; kickOff: THREE.Vector3;
  bones: Record<string, THREE.Object3D | undefined> | null;
  /** Diving out of a vehicle's path: delay before reacting, time into the dive, the sideways direction, facing. */
  dodge?: { delay: number; t: number; dx: number; dz: number; face: number } | null;
  /** Seconds before another dodge / glance at a passing car. */
  dodgeCool?: number;
  /** Phone out while watching: 0 none, 1 filming (held up in front of the face), 2 calling (at the ear).
   *  Time into it, the event it's for, whether to run once done (gunfire), and when a caller reports it. */
  phone?: 0 | 1 | 2; phoneT?: number; phoneEv?: number; phoneRun?: boolean; phoneCall?: number;
}

const SKIP_UPDATE = () => {};
/** People who don't walk (chatting pairs, café customers): they can still be hit, shot or run over. */
interface Extra {
  obj: THREE.Object3D; mixer: THREE.AnimationMixer; shadow?: boolean; acc?: number;
  /** Knocked down: their ragdoll, seconds before they may be put back (only out of sight). */
  rag?: Ragdoll | null; down?: number;
  /** Where a chatting person stands (put back there afterwards). */
  home?: { p: THREE.Vector3; r: number };
  /** Their own clip (talking / sitting) and a jog, to run off from trouble. */
  base?: THREE.AnimationAction | null; jog?: THREE.AnimationAction | null;
  /** Turned toward something (seconds left); running away (seconds left, heading, speed). */
  look?: { at: THREE.Vector3; t: number } | null;
  flee?: { t: number; heading: number; sp: number } | null;
  bones?: Record<string, THREE.Object3D | undefined>;
}

/** Nobody is drawn beyond this (a person is a few pixels tall there); shadows only near the player. */
const DRAW_DIST = 85, SHADOW_DIST = 25;
/** Café customers: pool size, how far round the player chairs get filled, and the café table top (cups). */
const MAX_RAGS = 10;
const SIT_N = 48, SIT_RANGE = 115, TABLE_TOP = 0.73;

/** Where a seated body really is, measured on its own skinned mesh in its sitting pose (person at the origin,
 *  facing +z): the underside of the buttocks (buttY), the back of them (rearZ) and the soles (soleY). Each of the
 *  10 Rocketbox people is a different size and the sitting clip is retargeted onto each skeleton, so one constant
 *  can't put them all on the chair: the clip left hips ~0.27 m behind the seat centre, i.e. through the backrest. */
interface SitFit { buttY: number; rearZ: number; soleY: number; legs: { bone: THREE.Object3D; q: THREE.Quaternion; inv: THREE.Quaternion }[]; on?: boolean }
/** The leg correction measureSit() worked out, on (after a mixer update) or off (before one, and before the person
 *  gets up). Three's mixer only writes a bone when its animated value changed, so a correction left on a still bone
 *  would be applied again on top of itself: it is always taken off before the mixer runs. */
function sitLegs(fit: SitFit | undefined, on: boolean) {
  if (!fit || !!fit.on === on) return;
  for (const l of fit.legs) l.bone.quaternion.premultiply(on ? l.q : l.inv);
  fit.on = on;
}
/** Turn `bone` by `world` (an object-space rotation; the person stands at the origin unturned) as a local premultiply. */
function localTurn(bone: THREE.Object3D, world: THREE.Quaternion): THREE.Quaternion {
  const p = bone.parent!.getWorldQuaternion(new THREE.Quaternion());
  return p.clone().invert().multiply(world).multiply(p);
}
const SEAT_TOP = 0.452;
function measureSit(obj: THREE.Object3D): SitFit {
  obj.position.set(0, 0, 0); obj.rotation.set(0, 0, 0);
  obj.updateMatrixWorld(true);
  const fit0 = measureBody(obj);
  // The retargeted sitting clip was made for a lower seat: with the buttocks on a 0.45 m seat the soles hang
  // 5-10 cm off the ground. Bring each foot down: open the knee first (shin toward vertical), then tilt the
  // thigh down at the hip for the rest, and keep the foot's own angle so the sole stays flat.
  const legs: SitFit['legs'] = [];
  const need = fit0.soleY + (SEAT_TOP - fit0.buttY);          // how far the soles float
  if (need > 0.005) {
    const X = new THREE.Vector3(1, 0, 0), w = new THREE.Vector3();
    for (const side of ['L', 'R']) {
      const thigh = obj.getObjectByName(`Bip01_${side}_Thigh`), calf = obj.getObjectByName(`Bip01_${side}_Calf`), foot = obj.getObjectByName(`Bip01_${side}_Foot`);
      if (!thigh || !calf || !foot) continue;
      const ankleY = () => { obj.updateMatrixWorld(true); return foot.getWorldPosition(w).y; };
      const y0 = ankleY(), want = y0 - need;
      const footQ = foot.getWorldQuaternion(new THREE.Quaternion());
      const turn = (bone: THREE.Object3D, a: number) => {
        const q = localTurn(bone, new THREE.Quaternion().setFromAxisAngle(X, a));
        bone.quaternion.premultiply(q); return q;
      };
      // knee: the angle in +-0.5 rad that gets the ankle lowest without passing the target
      const kq0 = calf.quaternion.clone();
      let best = 0, bestY = y0;
      for (let a = -0.5; a <= 0.5001; a += 0.02) {
        calf.quaternion.copy(kq0); turn(calf, a);
        const y = ankleY();
        if (y >= want - 0.003 && y < bestY) { bestY = y; best = a; }
      }
      calf.quaternion.copy(kq0);
      const kq = best ? turn(calf, best) : null;
      // hip: tilt the whole leg down for what's left
      const hq0 = thigh.quaternion.clone();
      let hb = 0, hy = ankleY();
      if (hy > want + 0.003) {
        for (let a = -0.4; a <= 0.4001; a += 0.01) {
          thigh.quaternion.copy(hq0); turn(thigh, a);
          const y = ankleY();
          if (Math.abs(y - want) < Math.abs(hy - want)) { hy = y; hb = a; }
        }
      }
      thigh.quaternion.copy(hq0);
      const hq = hb ? turn(thigh, hb) : null;
      obj.updateMatrixWorld(true);
      // the foot back to the angle it had
      const fq = foot.parent!.getWorldQuaternion(new THREE.Quaternion());
      const fLocal = fq.clone().invert().multiply(footQ);
      const fd = fLocal.multiply(foot.quaternion.clone().invert());
      foot.quaternion.premultiply(fd);
      if (hq) legs.push({ bone: thigh, q: hq, inv: hq.clone().invert() });
      if (kq) legs.push({ bone: calf, q: kq, inv: kq.clone().invert() });
      legs.push({ bone: foot, q: fd, inv: fd.clone().invert() });
    }
    obj.updateMatrixWorld(true);
  }
  const out = { ...measureBody(obj), legs, on: true };
  sitLegs(out, false);
  return out;
}
function measureBody(obj: THREE.Object3D): Omit<SitFit, 'legs'> {
  const bone = (n: string) => obj.getObjectByName(n)!.getWorldPosition(new THREE.Vector3());
  const hip = bone('Bip01_L_Thigh').add(bone('Bip01_R_Thigh')).multiplyScalar(0.5);
  const knee = bone('Bip01_L_Calf').add(bone('Bip01_R_Calf')).multiplyScalar(0.5);
  const thigh = Math.max(0.2, knee.z - hip.z);
  const v = new THREE.Vector3();
  let soleY = Infinity, buttY = Infinity, rearZ = Infinity;
  const pts: THREE.Vector3[] = [];
  obj.traverse((o) => {
    const m = o as THREE.SkinnedMesh;
    if (!m.isSkinnedMesh || !m.visible) return;
    const n = m.geometry.attributes.position.count;
    for (let i = 0; i < n; i += 2) {
      m.getVertexPosition(i, v); m.localToWorld(v);
      if (v.y < soleY) soleY = v.y;
      // the seat region: from the back of the body to a quarter down the thigh (under the hips), above the shins
      if (v.z < hip.z + thigh * 0.25 && v.y > hip.y - 0.3 && v.y < hip.y + 0.3) pts.push(v.clone());
    }
  });
  for (const p of pts) if (p.y < buttY) buttY = p.y;
  // the back of the buttocks / lower back, in the band the backrest touches just above the seat
  for (const p of pts) if (p.y < buttY + 0.2 && p.z < rearZ) rearZ = p.z;
  return { buttY, rearZ, soleY };
}

const RADIUS = 170;

export class Peds {
  readonly group = new THREE.Group();
  readonly list: Ped[] = [];
  private idlers: Extra[] = [];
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
  /** The crouch / punch clips arrive after boot (main calls startLate() once the game is running). */
  private lateLoad: (() => void) | null = null;
  private lateWanted = false;
  startLate() { if (this.lateLoad) { const f = this.lateLoad; this.lateLoad = null; f(); } else this.lateWanted = true; }
  /** The muscles of every simulating ragdoll: called by main on each 60 Hz physics step. */
  prePhysics(h: number) { for (const r of this.rags) r.control(h); }
  private urban: Road[];
  private rnd = 1;
  private tmp = new THREE.Vector3();
  /** Per road segment and physical side (+normal, -normal): how far from the centreline people can walk
   *  without touching a building (NaN = no pavement room there: they turn back instead of walking through). */
  private safe = new Map<Road, Float32Array>();
  /** Café customers: a pool of seated people moved onto the occupied terrace chairs nearest the player. */
  private seats: Seat[] = [];
  private occupied: number[] = [];
  private sitters: (Extra & { seat: number; fit?: SitFit })[] = [];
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
            // and off the riverfront café terraces (landmarks/esplanadas.ts), checked every metre
            for (let t = 0; t <= 1.0001 && ok; t += 1 / Math.ceil(len)) {
              const x = ax + (bx - ax) * t, z = az + (bz - az) * t;
              for (const o of [off, off + 0.35]) if (inEsplanada(x + nx * sgn * o, z + nz * sgn * o)) { ok = false; break; }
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
        // ~55% run off, ~25% cower, ~20% fight back (GTA-style spread; a hash so it doesn't change per session)
        temper: (() => { const r = Math.abs(Math.sin(i * 12.9898 + 4.1) * 43758.5453) % 1; return r < 0.55 ? 'flee' : r < 0.8 ? 'cower' : 'fight'; })(),
        cower: 0, fight: 0, watch: 0, watchAt: new THREE.Vector3(), punchT: -1, punchHit: false, punchWait: 0, punch: null,
        react: null, kickV: new THREE.Vector3(), kickOff: new THREE.Vector3(), bones: null,
      };
      this.list.push(ped);
    }
    Promise.all([loadHumanAssets(), loadCrowd().catch((e) => { console.warn('crowd', e); return null; })]).then(([a, crowd]) => {
      // The 10 Rocketbox people (crowd.ts), round-robin; the Quaternius placeholders only if they failed to load.
      const person = (k: number, seed: number, height: number) => crowd ? makeCrowdPerson(crowd[k % crowd.length]) : { ...makeHuman(a, randomOutfit(seed), height), walkSpeed: 1.3 };
      const lateActs: (() => void)[] = [];
      this.lateLoad = () => { if (crowd) retargetLate(crowd).then(() => { for (const f of lateActs) f(); }); };
      if (this.lateWanted) this.lateLoad();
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
        p.idle = h.action('Idle_Loop');
        lateActs.push(() => {
          p.crouch = h.action('Crouch_Idle_Loop');
          p.punch = h.action('Punch_Jab'); if (p.punch) { p.punch.setLoop(THREE.LoopOnce, 1); p.punch.clampWhenFinished = true; }
        });
        p.bones = Object.fromEntries(['Bip01_Spine', 'Bip01_Spine1', 'Bip01_Neck', 'Bip01_Head', 'Bip01_R_UpperArm', 'Bip01_R_Forearm', 'Bip01_R_Hand'].map((n) => [n, h.object.getObjectByName(n)]));
        this.group.add(h.object);
      });
      this.makePhones();
      // People standing and chatting in pairs outside real cafés and shops (not where the hand-made esplanadas fill the pavement).
      const spots = world.shops.filter((sh) => /cafe|restaurant|bar|bakery|pastry|ice_cream/.test(sh.kind) && !handMadeEsplanada(sh.x, sh.z)).slice(0, 40);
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
          this.idlers.push({ obj: h.object, mixer: h.mixer, home: { p: h.object.position.clone(), r: h.object.rotation.y }, base: talk, jog: h.action('Jog_Fwd_Loop') });
          this.group.add(h.object);
        }
      });
      if (this.occupied.length) {
        for (let k = 0; k < SIT_N; k++) {
          const h = person(k + 7, 900 + k * 7, 1.6 + ((k * 17) % 22) / 100);
          const act = h.action(k % 3 === 0 ? 'Sitting_Talking_Loop' : 'Sitting_Idle_Loop');
          act?.play(); if (act) act.time = (k * 0.9) % 4;
          h.mixer.update(0.01);
          const fit = measureSit(h.object);
          h.object.visible = false;
          this.sitters.push({ obj: h.object, mixer: h.mixer, seat: -1, fit, base: act, jog: h.action('Jog_Fwd_Loop'),
            bones: Object.fromEntries(['Bip01_Spine1', 'Bip01_Neck', 'Bip01_Head'].map((n) => [n, h.object.getObjectByName(n)])) });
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
      if (st.rag || st.flee) continue;               // lying where they fell / running off
      // Someone the player can see stays put (no popping); only off-screen / far ones are moved.
      const seen = st.seat >= 0 && st.obj.visible && st.obj.position.distanceTo(near) < DRAW_DIST;
      if (keep.has(st.seat) || seen) used.add(st.seat); else st.seat = -1;
    }
    const free = this.sitters.filter((st) => st.seat < 0 && !st.rag && !st.flee);
    for (const w of want.slice(0, this.sitters.length)) {
      if (used.has(w.i) || !free.length) continue;
      const st = free.pop()!, s = this.seats[w.i];
      st.seat = w.i;
      // Buttocks on the seat top, their back against the backrest, turned the way the chair was set down. If that
      // would sink the soles into the ground (legs too long for the clip on this chair) the
      // body is lifted to stand its feet on the ground instead).
      const fit = st.fit!;
      let dy = s.sh - fit.buttY;
      if (fit.soleY + dy < -0.01) dy = -0.01 - fit.soleY;
      const fwd = s.back + 0.015 - fit.rearZ;
      st.obj.rotation.y = s.cyaw;
      st.obj.position.set(s.x + Math.sin(s.cyaw) * fwd, s.y + dy, s.z + Math.cos(s.cyaw) * fwd);
      sitLegs(st.fit, false);
      st.mixer.update(0.01);                         // pose them now: never a T-pose frame
      sitLegs(st.fit, true);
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
    p.kickOff.multiplyScalar(Math.max(0, 1 - 0.02));       // a stagger drifts back onto the walking line
    const wx = x + rx * off + p.kickOff.x, wz = z + rz * off + p.kickOff.z;
    // feet on the real surface (road, kerb, paving slab) for people near the camera; the LiDAR terrain + 13 cm
    // guess left some floating ~19 cm over the road (QA). Eased so a kerb is a step, not a pop.
    const ty = this.surfaceY(wx, wz, p.mesh.visible);
    p.pos.set(wx, p.pos.lengthSq() === 0 || Math.abs(ty - p.pos.y) > 0.6 ? ty : p.pos.y + (ty - p.pos.y) * 0.35, wz);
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
  strike(at: THREE.Vector3, push: THREE.Vector3, r = 1.5, knock = true): 'miss' | 'hit' | 'down' {
    let best: Ped | null = null, bd = r;
    for (const p of this.list) {
      if (p.down > 0 || p.gu || !p.mesh.visible) continue;
      const q = this.at(p), d = Math.hypot(q.x - at.x, q.z - at.z);
      if (d < bd) { bd = d; best = p; }
    }
    if (!best) {
      for (const e of this.extras()) {
        if (e.rag || !e.obj.visible) continue;
        if (Math.hypot(e.obj.position.x - at.x, e.obj.position.z - at.z) < r * 0.8) {
          this.knockExtra(e, push.clone().setY(0).setLength(Math.min(1.6, push.length() * 0.4)).setY(0.1), false, { kind: 'punch', lethal: false, at });
          return 'down';
        }
      }
      return 'miss';
    }
    this.alarm(best.pos, 15, best);
    if (knock || best.hurt >= 2 || !best.flinch.length) { this.hit(best, push, { kind: 'punch', lethal: false, at }); return 'down'; }
    this.rock(best, push, at.y - best.pos.y > 1.35 ? 'head' : 'body');
    return 'hit';
  }
  /** Where a person is drawn right now (walkers: on their line + any stagger). */
  private at(p: Ped) { return p.mesh.position; }
  /** Set by main each frame: the player is lying down (fighters stop and stand over them). */
  playerDown = false;
  /** A fighter's jab lands on the player: direction of the blow (unit, flat). */
  onPunchPlayer?: (dir: THREE.Vector3) => void;
  /** Trouble at `at` (a fight, a knockdown): walkers within `r` either stop and watch for a few seconds or run. */
  alarm(at: THREE.Vector3, r: number, except?: Ped, reportable = true) {
    const ev = ++this.ev;
    if (reportable) this.evReport = ev;
    for (const p of this.list) {
      if (p === except || p.down > 0 || p.gu || p.free > 0 || p.fight > 0 || p.cower > 0 || p.scared > 0) continue;
      if (p.pos.distanceTo(at) > r) continue;
      if (Math.random() < 0.5) {
        if (p.phone && p.watch > 0) { p.watchAt.copy(at); continue; }   // already filming: keep at it, follow the action
        p.watch = 3 + Math.random() * 4; p.watchAt.copy(at);
        // ~15% of watchers take a phone out instead (one in three of those calls the police)
        if (Math.random() < 0.15 && p.bones?.Bip01_R_Hand) this.phoneOut(p, Math.random() < 1 / 3 ? 2 : 1, ev, false);
      }
      else p.scared = Math.max(p.scared, 8);
    }
    this.stirExtras(at, r, false);
  }
  /** Event counter (each alarm / panic) and the last one the police may hear about (fights, knockdowns, shots, not crashes). */
  private ev = 0; private evReport = -1; private reported = -1;
  /** A caller gets through (main: a crime star if the police aren't already after the player). Once per event. */
  onReport?: () => void;
  private phoneOut(p: Ped, kind: 1 | 2, ev: number, run: boolean) {
    p.phone = kind; p.phoneT = 0; p.phoneEv = ev; p.phoneRun = run; p.phoneCall = 3 + Math.random() * 2;
    p.watch = Math.max(p.watch, run ? 2.5 + Math.random() * 1.5 : 4 + Math.random() * 4);
  }
  /** A crash at `at` (main: the car's onCrash): people around stop and look or run, further for a harder hit. */
  crash(at: THREE.Vector3, strength: number) {
    if (strength < 3) return;
    this.alarm(at, THREE.MathUtils.clamp(strength * 2.5, 10, 40), undefined, false);
  }
  /** Phones: one instanced mesh for everyone (dark body, faintly lit screen on the side facing the holder). */
  private phones: THREE.InstancedMesh | null = null;
  private makePhones() {
    const body = new THREE.BoxGeometry(0.072, 0.15, 0.009).toNonIndexed();
    const scr = new THREE.PlaneGeometry(0.064, 0.135).translate(0, 0, 0.0047).toNonIndexed();
    const tint = (g: THREE.BufferGeometry, c: THREE.Color) => {
      const n = g.attributes.position.count, a = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
      g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g;
    };
    const g = mergeGeometries([tint(body, new THREE.Color(0x101113)), tint(scr, new THREE.Color(0x8fa9c8))]);
    this.phones = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ vertexColors: true }), this.list.length);
    this.phones.count = 0; this.phones.frustumCulled = false;
    this.group.add(this.phones);
  }
  private nPhones = 0;
  private ph = { S: new THREE.Vector3(), E0: new THREE.Vector3(), W0: new THREE.Vector3(), Hd: new THREE.Vector3(), F: new THREE.Vector3(), R: new THREE.Vector3(),
    P: new THREE.Vector3(), W: new THREE.Vector3(), E: new THREE.Vector3(), pole: new THREE.Vector3(), d: new THREE.Vector3(), a: new THREE.Vector3(), b: new THREE.Vector3(),
    q: new THREE.Quaternion(), q2: new THREE.Quaternion(), m: new THREE.Matrix4(), x: new THREE.Vector3(), y: new THREE.Vector3(), z: new THREE.Vector3() };
  /** Turn bone `b` (world) so the direction from `from` to `cur` points from `from` to `want`. */
  private aimBone(b: THREE.Object3D, from: THREE.Vector3, cur: THREE.Vector3, want: THREE.Vector3) {
    const T = this.ph;
    T.a.subVectors(cur, from).normalize(); T.b.subVectors(want, from).normalize();
    T.q.setFromUnitVectors(T.a, T.b);
    b.updateWorldMatrix(true, false);
    const wq = b.getWorldQuaternion(this.qa), pq = b.parent!.getWorldQuaternion(this.qb);
    b.quaternion.copy(pq.invert().multiply(T.q.multiply(wq)));
    b.updateWorldMatrix(false, true);
  }
  /** Phone held up: two-bone IK of the right arm onto a hand target in front of the eyes (filming, landscape) or at the
   *  ear (calling), and the phone drawn there. Layered on the freshly mixed pose (only where the mixer ran this frame). */
  private posePhone(p: Ped) {
    const B = p.bones, T = this.ph, up = this.up;
    const UA = B?.Bip01_R_UpperArm, FA = B?.Bip01_R_Forearm, HA = B?.Bip01_R_Hand, HD = B?.Bip01_Head;
    if (!UA || !FA || !HA || !HD || !this.phones) return;
    // raise it over ~0.4 s, lower it over the last ~0.4 s
    const env = Math.min(1, (p.phoneT ?? 0) / 0.4, p.watch / 0.4);
    HA.updateWorldMatrix(true, false);
    UA.getWorldPosition(T.S); FA.getWorldPosition(T.E0); HA.getWorldPosition(T.W0); HD.getWorldPosition(T.Hd);
    // the person's right: from the head toward the right shoulder (rig-independent), square to their facing
    T.F.set(Math.sin(p.heading), 0, Math.cos(p.heading));
    T.R.subVectors(T.S, T.Hd).setY(0); T.R.addScaledVector(T.F, -T.R.dot(T.F)).normalize();
    const film = p.phone === 1;
    // the wrist: out in front of the eyes (filming) / just under and beside the ear (calling)
    if (film) T.W.copy(T.Hd).addScaledVector(up, 0.03).addScaledVector(T.F, 0.31).addScaledVector(T.R, 0.08);
    else T.W.copy(T.Hd).addScaledVector(up, 0.01).addScaledVector(T.R, 0.1).addScaledVector(T.F, 0.06);
    T.W.lerpVectors(T.W0, T.W, env);
    // two-bone IK, the elbow pushed down and out to the side
    const a = T.S.distanceTo(T.E0), b = T.E0.distanceTo(T.W0);
    T.d.subVectors(T.W, T.S); let L = T.d.length();
    L = THREE.MathUtils.clamp(L, Math.abs(a - b) + 1e-3, a + b - 1e-3); T.d.normalize();
    const along = (a * a - b * b + L * L) / (2 * L), h = Math.sqrt(Math.max(0, a * a - along * along));
    T.pole.copy(up).multiplyScalar(-1).addScaledVector(T.R, film ? 0.7 : 0.35).addScaledVector(T.F, film ? 0 : 0.6);
    T.pole.addScaledVector(T.d, -T.pole.dot(T.d)).normalize();
    T.E.copy(T.S).addScaledVector(T.d, along).addScaledVector(T.pole, h);
    T.W.copy(T.S).addScaledVector(T.d, L);
    this.aimBone(UA, T.S, T.E0, T.E);
    FA.getWorldPosition(T.E0); HA.getWorldPosition(T.W0);
    this.aimBone(FA, T.E0, T.W0, T.W);
    if (env < 0.6) return;                                  // still coming up / going down: phone in the hand only from here
    // the phone sits in the palm (just past the wrist along the forearm), so it stays in the hand whatever the IK reached:
    // screen (+z) toward the holder; filming landscape facing the event, calling upright against the ear
    FA.getWorldPosition(T.E0); HA.getWorldPosition(T.W0);
    T.d.subVectors(T.W0, T.E0).normalize();
    T.P.copy(T.W0).addScaledVector(T.d, film ? 0.075 : 0.06);
    // (a right-handed basis: z = x × y, flipped so the screen faces the holder's eyes / head)
    if (film) {
      T.x.copy(up); T.y.copy(T.R); T.z.crossVectors(T.x, T.y);
      if (T.z.dot(T.F) > 0) { T.y.negate(); T.z.negate(); }
      T.P.addScaledVector(T.R, -0.04);
    } else {
      T.x.copy(T.F); T.y.copy(up); T.z.crossVectors(T.x, T.y);
      if (T.z.dot(T.R) > 0) { T.x.negate(); T.z.negate(); }
      T.P.addScaledVector(up, 0.05);
    }
    T.m.makeBasis(T.x, T.y, T.z).setPosition(T.P);
    this.phones.setMatrixAt(this.nPhones++, T.m);
  }
  /** Chatting pairs / cafe customers near trouble: turn to it, or run off (shots: sitters within 25 m get up and go). */
  private stirExtras(at: THREE.Vector3, r: number, shots: boolean) {
    for (const e of this.idlers) {
      if (e.rag || e.flee || !e.obj.visible || e.obj.position.distanceTo(at) > r) continue;
      if (shots || Math.random() < 0.5) this.runExtra(e, at); else e.look = { at: at.clone(), t: 3 + Math.random() * 3 };
    }
    for (const st of this.sitters) {
      if (st.seat < 0 || st.rag || st.flee) continue;
      const d = st.obj.position.distanceTo(at);
      if (d > r) continue;
      if (shots && d < 25) this.runExtra(st, at); else st.look = { at: at.clone(), t: 3 + Math.random() * 3 };
    }
  }
  private runExtra(e: Extra, from: THREE.Vector3) {
    sitLegs((e as { fit?: SitFit }).fit, false);   // up off the chair: the jog has the legs
    if (!e.jog) { e.look = { at: from.clone(), t: 4 }; return; }
    e.look = null;
    e.base?.stop(); e.jog.reset().play();
    const P = e.obj.position;
    e.flee = { t: 7, heading: Math.atan2(P.x - from.x, P.z - from.z), sp: 0.5 };
    e.obj.rotation.set(0, e.flee.heading, 0);
    if ('seat' in e) {                                  // off the chair: the cafe pool may refill the seat later
      (e as Extra & { seat: number }).seat = -1;
      P.y = this.surfaceY(P.x, P.z, true);
    }
  }
  /** Running off: away, turning off walls, until out of sight; then back home (pairs) or into the cafe pool. */
  private tickFleeExtra(e: Extra, dt: number, playerPos: THREE.Vector3) {
    const f = e.flee!, P = e.obj.position;
    f.t -= dt; f.sp = Math.min(3.6, f.sp + dt * 5);
    if (this.bidx?.inside(P.x + Math.sin(f.heading) * 1.4, P.z + Math.cos(f.heading) * 1.4)) f.heading += 3 * dt;
    const nx = P.x + Math.sin(f.heading) * f.sp * dt, nz = P.z + Math.cos(f.heading) * f.sp * dt;
    if (!this.bidx?.inside(nx, nz)) P.set(nx, this.surfaceY(nx, nz, true), nz);
    e.obj.rotation.y = f.heading;
    const vis = P.distanceTo(playerPos) < DRAW_DIST && this.onScreen(P);
    if (e.obj.visible !== vis) e.obj.visible = vis;
    if (vis) e.mixer.update(dt * Math.max(0.6, f.sp / 3.2));
    if (f.t > 0) return;
    if (vis) { f.t = 1; return; }
    e.flee = null; e.jog?.stop(); e.base?.reset().play();
    if (e.home) { P.copy(e.home.p); e.obj.rotation.set(0, e.home.r, 0); }
    else e.obj.visible = false;                        // a cafe customer: back in the pool (placed off-screen)
    e.mixer.update(0.01);
  }
  /** Looking at something: pairs turn their whole body (then back), sitters twist spine / neck / head. */
  private tickLook(e: Extra, dt: number, near: boolean) {
    const l = e.look!; l.t -= dt;
    const P = e.obj.position;
    let a = Math.atan2(l.at.x - P.x, l.at.z - P.z) - e.obj.rotation.y; a = Math.atan2(Math.sin(a), Math.cos(a));
    if (e.home) {
      const want = l.t > 0 ? e.obj.rotation.y + a : e.home.r;
      let d = want - e.obj.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d));
      e.obj.rotation.y += THREE.MathUtils.clamp(d, -4 * dt, 4 * dt);
      if (l.t <= 0 && Math.abs(d) < 0.02) { e.obj.rotation.y = e.home.r; e.look = null; }
      return;
    }
    if (l.t <= 0) { e.look = null; return; }
    // additive on the freshly mixed pose: only where the mixer ran this frame (near), else it would accumulate
    if (!near || !e.bones) return;
    const env = Math.min(1, l.t * 2, 0.2 + this.lookIn(l.t));
    const ang = THREE.MathUtils.clamp(a, -1.3, 1.3) * env, U = this.up;
    this.rotW(e.bones.Bip01_Spine1, U, ang * 0.3); this.rotW(e.bones.Bip01_Neck, U, ang * 0.3); this.rotW(e.bones.Bip01_Head, U, ang * 0.4);
  }
  private up = new THREE.Vector3(0, 1, 0);
  private lookIn(t: number) { return Math.max(0, 6 - t) * 3; }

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
    // chatting pairs and café customers (index past the walkers)
    this.extras().forEach((e, k) => {
      if (e.rag || !e.obj.visible) return;
      const P = e.obj.position, ox = o.x - P.x, oz = o.z - P.z;
      if (a < 1e-9) return;
      const b = ox * d.x + oz * d.z, c = ox * ox + oz * oz - R * R, disc = b * b - a * c;
      if (disc < 0) return;
      let t = (-b - Math.sqrt(disc)) / a; if (t < 0) t = (-b + Math.sqrt(disc)) / a;
      if (t < 0 || t >= bt) return;
      const y = o.y + d.y * t - P.y;
      if (y < 0 || y > ('seat' in e ? 1.35 : 1.75)) return;
      bt = t; best = { i: this.list.length + k, t, point: o.clone().addScaledVector(d, t) };
    });
    return best;
  }
  private extras(): Extra[] { return [...this.idlers, ...this.sitters.filter((st) => st.seat >= 0 || st.rag || st.flee)]; }
  /** Knock a chatting person / café customer down: a ragdoll from the pose they're in. */
  private knockExtra(e: Extra, vel: THREE.Vector3, hard: boolean, opts: HitOpts) {
    sitLegs((e as { fit?: SitFit }).fit, false);
    if (e.rag || !this.phys) return;
    e.look = null;
    if (e.flee) { e.flee = null; e.jog?.stop(); e.base?.reset().play(); e.mixer.update(0); }
    try {
      if (this.rags.length >= MAX_RAGS) this.rags.shift()!.freeze();
      e.obj.visible = true; e.mixer.update(0); e.obj.updateMatrixWorld(true);
      e.rag = new Ragdoll(this.phys, e.obj, vel, hard, opts);
      e.down = 30;
      this.rags.push(e.rag);
      this.alarm(e.obj.position, 15);
      this.onHit?.();
    } catch (err) { console.warn(err); e.rag = null; }
  }
  /** A café chair knocked loose (breakables): whoever sits on it goes over with it. */
  chairGone(x: number, z: number, vel: THREE.Vector3) {
    for (const st of this.sitters) {
      if (st.seat < 0 || st.rag) continue;
      const P = st.obj.position;
      if (Math.hypot(P.x - x, P.z - z) < 0.7) this.knockExtra(st, vel.clone().multiplyScalar(0.8).setY(1), true, { kind: 'car', lethal: vel.length() > 11 });
    }
  }
  /** Ragdolled extras: physics, then put back once they've been down a while and nobody is looking. */
  private tickExtra(e: Extra, dt: number, playerPos: THREE.Vector3): boolean {
    if (!e.rag) return false;
    if (e.rag.alive && !e.rag.update(dt)) this.rags = this.rags.filter((r) => r !== e.rag);
    e.down = (e.down ?? 0) - dt;
    const pel = e.rag.pelvis.getWorldPosition(this.tmp), vis = pel.distanceTo(playerPos) < DRAW_DIST && this.onScreen(pel);
    if (e.obj.visible !== vis) e.obj.visible = vis;
    if ((e.down ?? 0) <= 0 && !vis) {
      e.rag.dispose(); this.rags = this.rags.filter((r) => r !== e.rag); e.rag = null;
      if (e.home) { e.obj.position.copy(e.home.p); e.obj.rotation.set(0, e.home.r, 0); }
      if ('seat' in e) { (e as Extra & { seat: number }).seat = -1; e.obj.visible = false; }   // back in the café pool
      e.mixer.update(0.01);
    }
    return true;
  }
  /** A bullet: down they go, pushed along it. True if it dropped someone standing (a kill). */
  shoot(i: number, dir: THREE.Vector3, at?: THREE.Vector3): boolean {
    if (i >= this.list.length) {
      const e = this.extras()[i - this.list.length];
      if (!e || e.rag) return false;
      const leg = !!at && at.y - e.obj.position.y < ('seat' in e ? 0.45 : 0.85);
      this.knockExtra(e, dir.clone().setY(0).setLength(1.2).setY(0.1), false, { kind: 'shot', lethal: !leg, at });
      return !leg;
    }
    const p = this.list[i];
    if (!p || p.down > 0) return false;
    // a leg wound is not fatal: down, clutching it, then up and away (no kill)
    const leg = !!at && at.y - p.pos.y < 0.85;
    this.hit(p, dir.clone().multiplyScalar(3).setY(0.4), { kind: 'shot', lethal: !leg, at });
    return !leg;
  }
  /** Shots fired: everyone within `r` runs off. */
  panic(at: THREE.Vector3, r: number) {
    const ev = ++this.ev; this.evReport = ev;
    for (const p of this.list) {
      if (p.down > 0) continue;
      const d = Math.hypot(p.pos.x - at.x, p.pos.z - at.z);
      if (d >= r) continue;
      // ~10% far enough away (and not already scared / busy) film it a few seconds before running
      if (d > 9 && p.scared <= 0 && !p.gu && p.free <= 0 && p.fight <= 0 && p.cower <= 0 && !p.dodge && p.stun <= 0 && !p.phone
        && p.bones?.Bip01_R_Hand && Math.random() < 0.1) { p.watchAt.copy(at); this.phoneOut(p, 1, ev, true); continue; }
      if (p.phone && p.phoneRun) continue;               // still filming the last shots: runs when done
      p.scared = Math.max(p.scared, 10);
      if (p.phone) { p.watch = 0; p.phone = 0; }            // drops the phone and runs
    }
    this.stirExtras(at, r, true);
  }

  /** The nearest fighter squared up to the player within `r` (for the dodge): where they are and whether a jab is out. */
  fighterNear(from: THREE.Vector3, r = 2.5): { pos: THREE.Vector3; punchT: number; punchHit: boolean } | null {
    let best: Ped | null = null, bd = r;
    for (const p of this.list) {
      if (p.fight <= 0 || p.down > 0 || p.gu) continue;
      const d = Math.hypot(p.mesh.position.x - from.x, p.mesh.position.z - from.z);
      if (d < bd) { bd = d; best = p; }
    }
    return best ? { pos: best.mesh.position, punchT: best.punchT, punchHit: best.punchHit } : null;
  }
  /** Takedown: someone walking / standing unaware (not fighting, fleeing, cowering, watching or stunned) within
   *  `reach` whose back is to `from` (within 60 deg of straight behind them), roughly in front of the player. */
  unawareBehind(from: THREE.Vector3, facing: number, reach = 1.6): THREE.Vector3 | null {
    let best: THREE.Vector3 | null = null, bd = reach;
    for (const p of this.list) {
      if (p.down > 0 || p.gu || p.fight > 0 || p.scared > 0 || p.cower > 0 || p.watch > 0 || p.stun > 0 || p.free > 0 || p.dodge || !p.mesh.visible) continue;
      const q = p.mesh.position, dx = from.x - q.x, dz = from.z - q.z, d = Math.hypot(dx, dz);
      if (d >= bd || d < 1e-3 || Math.abs(q.y - from.y) > 1.2) continue;
      const h = p.mesh.rotation.y, back = -(Math.sin(h) * dx + Math.cos(h) * dz) / d;   // 1 = straight behind
      if (back < 0.5) continue;
      let a = Math.atan2(-dx, -dz) - facing; a = Math.atan2(Math.sin(a), Math.cos(a));
      if (Math.abs(a) > 1.2) continue;
      bd = d; best = q;
    }
    return best;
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
  private rock(p: Ped, push: THREE.Vector3, where: 'head' | 'body' = 'head') {
    // the blow's reaction (layered on whatever they're doing) and a stagger back along it
    const side = Math.random() < 0.5 ? -1 : 1;
    p.react = { t: 0, kind: where, side };
    p.kickV.copy(push).setY(0).setLength(where === 'head' ? 1.3 : 1.0);
    p.watch = 0; p.phone = 0;
    if (p.temper === 'fight' || p.fight > 0) {            // squares up (or keeps fighting)
      p.hurt++; p.fight = Math.max(p.fight, 12); p.punchWait = Math.max(p.punchWait, 0.55); p.punchT = -1; p.cower = 0; p.scared = 0;
      return;
    }
    if (p.temper === 'cower' && p.hurt < 1 && p.crouch) { p.hurt++; p.cower = 5; p.scared = 0; p.stun = 0; return; }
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
    p.free = 0; p.fight = 0; p.cower = 0; p.watch = 0; p.phone = 0; p.react = null; p.punch?.stop();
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
          : carVel.clone().setY(0).setLength(Math.min(1.2, Math.max(0.7, sp * 0.3))).setY(0.05);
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
  private startGetUp(p: Ped, _playerPos: THREE.Vector3) {
    const rag = p.rag!;
    this.rags = this.rags.filter((r) => r !== rag);
    p.mixer!.stopAllAction();
    p.gu = new GetUp(p.mesh, rag, p.crouch!, p.idle!, (x, z) => this.surfaceY(x, z, true), 0);
    p.heading = p.gu.heading; p.pos.copy(p.mesh.position);
    for (const m of p.parts) m.frustumCulled = true;
    p.rag = null;
    p.down = 0;
  }
  private tickGetUp(p: Ped, dt: number) {
    if (p.gu!.tick(dt, p.mixer!)) this.endGetUp(p);
  }
  private endGetUp(p: Ped) {
    // the run goes on BEFORE the get-up clips stop (gu.end): when the last action on a bone is deactivated, three.js
    // restores the bone's original value (the lying pose bound at the get-up's start): a one-frame flash of the body
    // lying on the ground (QA round 2). Then pose at once.
    p.walk?.reset().play(); p.run?.reset().play();
    p.walk?.setEffectiveWeight(0); p.run?.setEffectiveWeight(1);
    p.gu?.end(); p.gu = null;
    p.mixer?.update(0);
    p.pos.y = this.surfaceY(p.pos.x, p.pos.z, true);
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
    p.pos.y = this.surfaceY(p.pos.x, p.pos.z, true);
    p.mesh.position.copy(p.pos); p.mesh.rotation.y = p.heading;
    p.mixer?.update(dt * Math.max(0.6, sp / 3.2));
    const vis = p.pos.distanceTo(playerPos) < DRAW_DIST && this.onScreen(p.pos);
    if (p.mesh.visible !== vis) p.mesh.visible = vis;
    if (p.free <= 0) { if (vis) p.free = 1; else { p.free = 0; this.respawn(p, playerPos); } }
  }

  /** Animation weights for the off-path modes (only the listed actions show). */
  private setW(p: Ped, w: { walk?: number; run?: number; idle?: number; crouch?: number; punch?: number }) {
    const all: [THREE.AnimationAction | null, number][] = [[p.walk, w.walk ?? 0], [p.run, w.run ?? 0], [p.idle, w.idle ?? 0], [p.crouch, w.crouch ?? 0], [p.punch, w.punch ?? 0]];
    for (const [a, k] of all) { if (!a) continue; if (k > 0 && !a.isRunning()) a.play(); a.setEffectiveWeight(k); }
    for (const f of p.flinch) if (f.isRunning() && p.stun <= 0) f.stop();
  }
  private faceTo(p: Ped, to: THREE.Vector3, dt: number, rate = 6) {
    const want = Math.atan2(to.x - p.mesh.position.x, to.z - p.mesh.position.z);
    p.heading += THREE.MathUtils.clamp(Math.atan2(Math.sin(want - p.heading), Math.cos(want - p.heading)), -rate * dt, rate * dt);
    p.mesh.rotation.y = p.heading;
  }
  /** The stagger after a blow: slides back along it, quickly bleeding off (~0.3 m). */
  private stagger(p: Ped, dt: number) {
    if (p.kickV.lengthSq() < 1e-4) return;
    p.kickOff.addScaledVector(p.kickV, dt); p.kickV.multiplyScalar(Math.exp(-7 * dt));
    if (this.bidx?.inside(p.pos.x + p.kickOff.x, p.pos.z + p.kickOff.z)) { p.kickOff.addScaledVector(p.kickV, -dt); p.kickV.set(0, 0, 0); }
    p.mesh.position.set(p.pos.x + p.kickOff.x, p.mesh.position.y, p.pos.z + p.kickOff.z);
  }
  private qa = new THREE.Quaternion(); private qb = new THREE.Quaternion(); private va = new THREE.Vector3();
  /** Turn one bone by `ang` about a WORLD axis, on top of its animated pose. */
  private rotW(b: THREE.Object3D | undefined, axis: THREE.Vector3, ang: number) {
    if (!b || Math.abs(ang) < 1e-4) return;
    b.updateWorldMatrix(true, false);
    const wq = b.getWorldQuaternion(this.qa), pq = b.parent!.getWorldQuaternion(this.qb);
    b.quaternion.copy(pq.invert().multiply(new THREE.Quaternion().setFromAxisAngle(axis, ang).multiply(wq)));
  }
  /** Where the blow landed, layered on the animation after the mixer ran: a head shot snaps the head back and
   *  away (fast, ~0.4 s), a body shot folds the trunk forward (doubled over, held ~0.7 s). */
  private applyReact(p: Ped, dt: number) {
    const r = p.react, B = p.bones;
    if (!r || !B) return;
    r.t += dt;
    const env = r.t < 0.06 ? r.t / 0.06 : Math.exp(-(r.t - 0.06) * (r.kind === 'head' ? 6 : 3.2));
    if (r.t > 1.4) { p.react = null; return; }
    const F = this.va.set(Math.sin(p.heading), 0, Math.cos(p.heading));
    const A = new THREE.Vector3(0, 1, 0).cross(F).normalize();       // +angle about A bends forward
    const U = new THREE.Vector3(0, 1, 0);
    if (r.kind === 'head') {
      this.rotW(B.Bip01_Neck, A, -0.25 * env); this.rotW(B.Bip01_Head, A, -0.35 * env);
      this.rotW(B.Bip01_Head, U, r.side * 0.35 * env); this.rotW(B.Bip01_Spine1, A, -0.08 * env);
    } else {
      this.rotW(B.Bip01_Spine, A, 0.3 * env); this.rotW(B.Bip01_Spine1, A, 0.32 * env); this.rotW(B.Bip01_Head, A, 0.12 * env);
    }
  }
  /** Off the pavement line, keeping clear of buildings: move toward / away along `heading` at `sp`. */
  private stepFree(p: Ped, sp: number, dt: number) {
    const nx = p.mesh.position.x + Math.sin(p.heading) * sp * dt, nz = p.mesh.position.z + Math.cos(p.heading) * sp * dt;
    if (!this.bidx?.inside(nx, nz)) p.mesh.position.set(nx, this.surfaceY(nx, nz, true), nz);
  }
  private leaveLine(p: Ped, from?: THREE.Vector3) {
    p.pos.copy(p.mesh.position); p.kickOff.set(0, 0, 0);
    // breaking off: turn their back on the threat before running (they were squared up facing it)
    if (from) { p.heading = Math.atan2(p.pos.x - from.x, p.pos.z - from.z); p.mesh.rotation.y = p.heading; }
  }
  private visible(p: Ped, playerPos: THREE.Vector3) {
    const vis = p.mesh.position.distanceTo(playerPos) < DRAW_DIST && this.onScreen(p.mesh.position);
    if (p.mesh.visible !== vis) p.mesh.visible = vis;
  }
  /** Squared up: walks in on the player, guard up, throws a jab every ~1 s; stands over them if they're down. */
  private tickFight(p: Ped, dt: number, playerPos: THREE.Vector3) {
    p.fight -= dt;
    this.stagger(p, dt);
    const me = p.mesh.position, d = Math.hypot(playerPos.x - me.x, playerPos.z - me.z);
    if (p.fight <= 0 || d > 25) { this.leaveLine(p, playerPos); p.fight = 0; p.punch?.stop(); this.setW(p, { run: 1 }); p.running = true; p.scared = 8; p.free = 6; return; }
    this.faceTo(p, playerPos, dt, 7);
    let rate = 1;
    if (p.punchT >= 0) {
      p.punchT += dt;
      if (!p.punchHit && p.punchT >= 0.22) { p.punchHit = true; if (d < 1.35 && !this.playerDown) this.onPunchPlayer?.(new THREE.Vector3(playerPos.x - me.x, 0, playerPos.z - me.z).normalize()); }
      if (p.punchT > 0.6) { p.punchT = -1; p.punchWait = 0.7 + Math.random() * 0.6; }
      this.setW(p, { punch: 1 });
    } else if (d > 1.05 && !this.playerDown) {
      this.stepFree(p, 1.7, dt); rate = 1.7 / p.clipSpeed;
      this.setW(p, { walk: 1 });
    } else {
      p.punchWait -= dt;
      if (p.punchWait <= 0 && !this.playerDown && d < 1.4 && p.punch) { p.punchT = 0; p.punchHit = false; p.punch.reset().play(); }
      this.setW(p, { idle: 1 });
    }
    p.mixer?.update(dt * rate);
    this.applyReact(p, dt);
    this.visible(p, playerPos);
  }
  /** Cowering: crouched, turned to the threat, until they dare run. */
  private tickCower(p: Ped, dt: number, playerPos: THREE.Vector3) {
    p.cower -= dt;
    this.stagger(p, dt);
    this.faceTo(p, playerPos, dt, 4);
    if (p.cower <= 0) { this.leaveLine(p, playerPos); this.setW(p, { run: 1 }); p.running = true; p.scared = 8; p.free = 7; return; }
    this.setW(p, { crouch: 1 });
    p.mixer?.update(dt);
    this.applyReact(p, dt);
    this.visible(p, playerPos);
  }
  /** A bystander stopped to watch: faces it, stands, then walks on. */
  private tickWatch(p: Ped, dt: number, playerPos: THREE.Vector3) {
    p.watch -= dt;
    this.faceTo(p, p.watchAt, dt, 5);
    if (p.watch <= 0) {
      const run = p.phone && p.phoneRun;
      p.phone = 0;
      this.setW(p, { walk: 1 }); p.running = false; p.heading = p.mesh.rotation.y;
      if (run) p.scared = Math.max(p.scared, 10);
      return;
    }
    this.setW(p, { idle: 1 });
    p.mixer?.update(dt);
    this.stagger(p, dt); this.applyReact(p, dt);   // a bump / blow they're reacting to while they look
    if (p.phone) {
      p.phoneT = (p.phoneT ?? 0) + dt;
      // a caller gets through after 3-5 s and reports it (once per event; not crashes)
      if (p.phone === 2 && p.phoneT >= (p.phoneCall ?? 4) && p.phoneEv === this.evReport && this.reported !== p.phoneEv) {
        this.reported = p.phoneEv!; this.onReport?.();
      }
      if (p.mesh.visible && p.mesh.position.distanceTo(playerPos) < 40) this.posePhone(p);
    }
    this.visible(p, playerPos);
  }

  /** Diving out of a vehicle's path: (maybe late) a quick ~1.8 m sideways jump over 0.4 s facing the car, then run. */
  private tickDodge(p: Ped, dt: number, playerPos: THREE.Vector3, carPos?: THREE.Vector3) {
    const dg = p.dodge!;
    if (dg.delay > 0) dg.delay -= dt;                     // froze: a late reaction
    else {
      dg.t += dt;
      const nx = p.mesh.position.x + dg.dx * 4.5 * dt, nz = p.mesh.position.z + dg.dz * 4.5 * dt;
      if (!this.bidx?.inside(nx, nz)) p.mesh.position.set(nx, this.surfaceY(nx, nz, true), nz);
      this.setW(p, { run: 1 });
    }
    if (carPos) dg.face = Math.atan2(carPos.x - p.mesh.position.x, carPos.z - p.mesh.position.z);
    p.heading = dg.face; p.mesh.rotation.y = dg.face;
    p.pos.copy(p.mesh.position);
    p.mixer?.update(dt * 1.4);
    this.visible(p, playerPos);
    if (dg.t >= 0.4) {
      p.dodge = null; p.dodgeCool = 3;
      this.leaveLine(p, carPos); this.setW(p, { run: 1 }); p.running = true; p.scared = 8; p.free = 6;
    }
  }

  /** Height of what someone standing at (x, z) stands on: a ray onto the town's fixed colliders when they're on
   *  screen (cheap: ~60 rays a frame at most), else the terrain + 13 cm. */
  private surfaceY(x: number, z: number, near: boolean) {
    const t = this.terrain.heightAt(x, z);
    if (!near || !this.phys) return t + 0.13;
    const R = this.phys.R;
    const hit = this.phys.world.castRay(new R.Ray({ x, y: t + 1.2, z }, { x: 0, y: -1, z: 0 }), 1.8, true, undefined, undefined, undefined, undefined, this.fixedOnly as never);
    return hit ? t + 1.2 - hit.timeOfImpact : t + 0.13;
  }
  private fixedOnly = (c: { parent(): { isFixed(): boolean } | null }) => { const b = c.parent(); return !b || b.isFixed(); };

  /** Set by main each frame: the player on foot (null in a vehicle / knocked down) and their ground velocity. */
  playerFoot: { vel: THREE.Vector3 } | null = null;
  /** Fired when the player shoulders into someone: unit direction from them to the player, and the player's speed. */
  onBump?: (dir: THREE.Vector3, speed: number) => void;
  private bumpCool = new WeakMap<Ped, number>();
  /** Overlapping someone this frame: unit direction from them to the player, and the overlap (m). */
  onPush?: (dir: THREE.Vector3, overlap: number) => void;
  private bump(p: Ped, playerPos: THREE.Vector3, dt: number) {
    // the stagger itself (also for the ones bumped earlier)
    if (p.kickV.lengthSq() > 1e-4) { p.kickOff.addScaledVector(p.kickV, dt); p.kickV.multiplyScalar(Math.exp(-7 * dt)); }
    const pf = this.playerFoot;
    if (!pf || p.down > 0) return;
    const cool = (this.bumpCool.get(p) ?? 0) - dt;
    this.bumpCool.set(p, cool);
    const dx = p.mesh.position.x - playerPos.x, dz = p.mesh.position.z - playerPos.z, d = Math.hypot(dx, dz);
    if (Math.abs(p.pos.y - playerPos.y) > 1) return;
    // bodies don't pass through each other: any overlap pushes both apart (they give way more than you do)
    if (d < 0.6 && d > 1e-3) {
      // shoulders slide past: both deflect sideways to the player's run (head-on, straight back can't stop a sprint)
      const ov = 0.6 - d, ax = dx / d, az = dz / d;
      const pv = pf.vel, sp = Math.hypot(pv.x, pv.z);
      let px = 0, pz = 0, sd = 1;
      if (sp > 0.4) { px = -pv.z / sp; pz = pv.x / sp; sd = px * ax + pz * az >= 0 ? 1 : -1; }
      const ox = ax + px * sd * 1.5, oz = az + pz * sd * 1.5, ol = Math.hypot(ox, oz) || 1;
      p.kickOff.x += (ox / ol) * ov * 0.9; p.kickOff.z += (oz / ol) * ov * 0.9;
      const qx = -ax * 0.3 - px * sd, qz = -az * 0.3 - pz * sd, ql = Math.hypot(qx, qz) || 1;
      this.onPush?.(new THREE.Vector3(qx / ql, 0, qz / ql), ov);
    }
    if (d > 0.62 || cool > 0) return;
    this.bumpCool.set(p, 1.5);
    const sp = Math.hypot(pf.vel.x, pf.vel.z), away = new THREE.Vector3(dx, 0, dz).normalize();
    if (sp > 5.2 && Math.random() < 0.45) {
      // a sprint into them: knocked off their feet (and they get up)
      this.hit(p, away.clone().multiplyScalar(2.2).setY(0.3), { kind: 'punch', lethal: false, at: p.pos.clone().setY(p.pos.y + 1.2) });
    } else {
      p.kickV.copy(away).multiplyScalar(0.7 + sp * 0.25);
      p.react = { t: 0, kind: 'body', side: Math.random() < 0.5 ? -1 : 1 };
      if (p.scared <= 0 && p.fight <= 0) { p.phone = 0; p.watch = 1.2 + Math.random(); p.watchAt.copy(playerPos); }
    }
    this.onBump?.(away.clone().negate(), sp);
  }

  private frame = 0;
  update(dt: number, playerPos: THREE.Vector3, carSpeed: number, carPos?: THREE.Vector3, carVel?: THREE.Vector3) {
    this.nPhones = 0;
    this.updateInner(dt, playerPos, carSpeed, carPos, carVel);
    if (this.phones && (this.nPhones || this.phones.count)) { this.phones.count = this.nPhones; this.phones.instanceMatrix.needsUpdate = true; }
    // Only people being drawn (or ragdolling / getting up: that code reads their world matrices) have their ~85 bone
    // transforms recomputed by three.js each frame: of ~119 people usually ~15 are on screen, and the hidden ones cost
    // ~1.8 ms a frame in updateMatrixWorld (CPU profile, praça view).
    const busy = this.busyHolders;
    busy.clear();
    for (const p of this.list) if (p.rag || p.gu) busy.add(p.mesh);
    for (const e of this.idlers) if (e.rag) busy.add(e.obj);
    for (const e of this.sitters) if (e.rag) busy.add(e.obj);
    // (three r187 always walks every child, matrixWorldAutoUpdate only skips the object's own multiply: a hidden person
    //  gets a no-op updateMatrixWorld, removed again the frame they're drawn or ragdoll / get up)
    for (const c of this.group.children) {
      const want = c.visible || busy.has(c), skipping = Object.prototype.hasOwnProperty.call(c, 'updateMatrixWorld');
      if (want && skipping) delete (c as { updateMatrixWorld?: unknown }).updateMatrixWorld;
      else if (!want && !skipping) c.updateMatrixWorld = SKIP_UPDATE;
    }
  }
  private busyHolders = new Set<THREE.Object3D>();
  private updateInner(dt: number, playerPos: THREE.Vector3, carSpeed: number, carPos?: THREE.Vector3, carVel?: THREE.Vector3) {
    this.frame++;
    if (this.camera) {
      this.camera.updateMatrixWorld();
      this.frustum.setFromProjectionMatrix(this.m4.multiplyMatrices(this.camera.projectionMatrix, this.camera.matrixWorldInverse));
    }
    const carHit = (e: Extra, r: number) => {
      if (!carPos || !carVel || carVel.lengthSq() < 9 || e.rag || !e.obj.visible) return false;
      const P = e.obj.position;
      if (Math.abs(P.x - carPos.x) > 3 || Math.abs(P.z - carPos.z) > 3 || P.distanceTo(carPos) > r) return false;
      const sp = carVel.length();
      this.knockExtra(e, carVel.clone().multiplyScalar(0.75).setY(sp < 7 ? 0 : Math.min(2.2, sp * 0.12)), true, { kind: 'car', lethal: sp > 11, at: P.clone().setY(P.y + 0.6) });
      return true;
    };
    // a vehicle moving > 25 km/h: walkers in its path dive aside, extras within 3 m turn / run
    const fast = !!carPos && !!carVel && carVel.x * carVel.x + carVel.z * carVel.z > 6.94 * 6.94;
    for (const it of this.idlers) {
      if (this.tickExtra(it, dt, playerPos) || carHit(it, 2.3)) continue;
      if (it.flee) { this.tickFleeExtra(it, dt, playerPos); continue; }
      const d = it.obj.position.distanceTo(playerPos);
      if (fast && !it.look && d < 40 && it.obj.position.distanceTo(carPos!) < 3) { if (Math.random() < 0.5) { this.runExtra(it, carPos!); continue; } it.look = { at: carPos!.clone(), t: 3 }; }
      if (it.look) this.tickLook(it, dt, d < 40);
      const vis = d < DRAW_DIST && this.onScreen(it.obj.position);
      if (it.obj.visible !== vis) it.obj.visible = vis;
      const sh = d < SHADOW_DIST;
      if (it.shadow !== sh) { it.shadow = sh; this.setShadow(it.obj, sh); }
      if (vis) { it.acc = (it.acc ?? 0) + dt; if (d < 40 || this.frame % (d < 70 ? 2 : 4) === 0) { it.mixer.update(it.acc); it.acc = 0; } }
    }
    if (this.sitters.length && (this.seatTimer -= dt) <= 0) { this.seatTimer = 0.8; this.seatPeople(playerPos); }
    for (const st of this.sitters) {
      if (this.tickExtra(st, dt, playerPos)) continue;
      if (st.flee) { this.tickFleeExtra(st, dt, playerPos); continue; }
      if (st.seat < 0) continue;
      if (carHit(st, 2.0)) continue;
      const d = st.obj.position.distanceTo(playerPos);
      if (fast && !st.look && d < 40 && st.obj.position.distanceTo(carPos!) < 3) st.look = { at: carPos!.clone(), t: 3 };
      const vis = d < DRAW_DIST && this.onScreen(st.obj.position);
      if (st.obj.visible !== vis) st.obj.visible = vis;
      const sh = d < SHADOW_DIST;
      if (st.shadow !== sh) { st.shadow = sh; this.setShadow(st.obj, sh); }
      if (vis) { st.acc = (st.acc ?? 0) + dt; if (d < 40 || this.frame % (d < 70 ? 2 : 4) === 0) { sitLegs(st.fit, false); st.mixer.update(st.acc); sitLegs(st.fit, true); st.acc = 0; } }
      if (st.look) this.tickLook(st, dt, vis && d < 40);
    }
    for (const p of this.list) {
      // A vehicle hits anyone standing, whatever they're doing (watching, fighting, cowering, running off, getting
      // up): those states used to skip this and the car went through them.
      if (p.down <= 0 && carPos && carVel && carVel.lengthSq() > 9) {
        const m = p.mesh.position;
        if (Math.abs(m.x - carPos.x) < 2.6 && Math.abs(m.z - carPos.z) < 2.6 && m.distanceTo(carPos) < 2.3) {
          if (p.gu) this.endGetUp(p);
          p.dodge = null; this.hit(p, carVel); continue;
        }
      }
      if (p.gu) { this.tickGetUp(p, dt); continue; }
      if (p.fight > 0 && p.down <= 0) { this.tickFight(p, dt, playerPos); continue; }
      if (p.cower > 0 && p.down <= 0) { this.tickCower(p, dt, playerPos); continue; }
      if (p.watch > 0 && p.down <= 0 && p.stun <= 0) { this.tickWatch(p, dt, playerPos); continue; }
      if (p.dodgeCool && p.dodgeCool > 0) p.dodgeCool -= dt;
      if (p.dodge && p.down <= 0) {
        if (carPos && carVel && carVel.lengthSq() > 9 && p.mesh.position.distanceTo(carPos) < 2.3) { p.dodge = null; this.hit(p, carVel); continue; }
        this.tickDodge(p, dt, playerPos, carPos); continue;
      }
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
        // Rocked by a punch: stands and flinches (staggering back a step), then (scared) runs off.
        p.stun -= dt;
        p.mixer?.update(dt);
        this.stagger(p, dt); this.applyReact(p, dt);
        if (p.stun > 0) continue;
        for (const f of p.flinch) f.stop();
        p.walk?.setEffectiveWeight(p.running ? 0 : 1); p.run?.setEffectiveWeight(p.running ? 1 : 0);
      }
      if (p.scared > 0 && (p.scared -= dt) <= 0) p.hurt = 0;
      if (carPos && carVel && carVel.lengthSq() > 9 && Math.abs(p.pos.x - carPos.x) < 2.6 && Math.abs(p.pos.z - carPos.z) < 2.6 && p.pos.distanceTo(carPos) < 2.3) {
        this.hit(p, carVel);
        continue;
      }
      if (fast && p.stun <= 0 && !((p.dodgeCool ?? 0) > 0) && p.mesh.visible && p.pos.distanceTo(carPos!) < 40) {
        const sp = Math.hypot(carVel!.x, carVel!.z), ux = carVel!.x / sp, uz = carVel!.z / sp;
        const rx = p.pos.x - carPos!.x, rz = p.pos.z - carPos!.z, along = rx * ux + rz * uz, lat = rx * uz - rz * ux;
        const ttc = along / sp;
        if (ttc > 0 && ttc < 1.2 && Math.abs(lat) < 1.5) {
          const s = lat >= 0 ? 1 : -1;                       // jump to the side they're already on
          p.dodge = { delay: Math.random() < 0.25 ? 0.3 : 0, t: 0, dx: uz * s, dz: -ux * s, face: p.heading };
          p.watch = 0; p.phone = 0; p.kickOff.set(0, 0, 0);
          continue;
        }
        if (ttc > -0.5 && Math.hypot(rx, rz) < 12 && p.watch <= 0 && p.scared <= 0) { p.watch = 1.5 + Math.random(); p.phone = 0; p.watchAt.copy(carPos!); p.dodgeCool = 4; continue; }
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
      // walked into by the player: shouldered aside (a step back, a flinch, a look), or bowled over by a sprint
      this.bump(p, playerPos, dt);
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
        if (++p.animK >= every) { p.animK = 0; p.mixer.update(p.animAcc * (flee ? 1 : p.speed / p.clipSpeed)); p.animAcc = 0; if (p.react) this.applyReact(p, dt * every); }
      }
    }
  }
}
