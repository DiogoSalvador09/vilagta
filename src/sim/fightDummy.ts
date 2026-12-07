// The test ground's fight area (Diogo 7 Dec: "3 NPCs that don't move but are hittable, with spacing; a fighting
// mechanic like Batman mixed with GTA"). Three Rocketbox men on fixed spots who face you, take hits (a head snap /
// a fold at the body), go down into the town's own ragdoll on a heavy blow or low health and get back up (GetUp),
// stay down on a finisher (KO) until all three are out, then the round starts again. Arkham-style, they also swing at you from where they stand,
// one at a time, after a wind-up (the counter window; no mark over the head: Diogo, 7 Dec "just nothing there"); J
// turns that off (pure punching bags).
// Same target / strike interface as the town's Peds, so the player's freeflow doesn't care what it hits.
import * as THREE from 'three';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { BVHLoader } from 'three/addons/loaders/BVHLoader.js';
import { loadCrowd, makeCrowdPerson, retargetLate, type CrowdTemplate } from './crowd';
import { retargetClips } from '../vrsa/retarget.js';
import { fitFightClip } from './player';
import { Ragdoll } from './ragdoll';
import { GetUp } from './getup';
import type { Physics } from './physics';

type State = 'idle' | 'react' | 'windup' | 'swing' | 'down' | 'getup' | 'ko';
interface Dummy {
  obj: THREE.Object3D; mixer: THREE.AnimationMixer; spot: THREE.Vector3; yaw: number;
  idle: THREE.AnimationAction | null; crouch: THREE.AnimationAction | null; punch: THREE.AnimationAction | null;
  /** the get-up's own copy of the idle (GetUp.end stops it: on the shared one the bind pose flashed for a frame) */
  guIdle: THREE.AnimationAction | null;
  hitHead: THREE.AnimationAction | null; hitBody: THREE.AnimationAction | null;
  hp: number; state: State; t: number; rag: Ragdoll | null; gu: GetUp | null; ko: boolean;
  /** every bone's place in the bind pose (the ragdoll and the get-up move the hips bone; left there, the man stood
   *  sunk to the knees afterwards, QA 7 Dec) */
  bind: [THREE.Object3D, THREE.Vector3][];
  kick: THREE.Vector3; swung: boolean;
}

/** Standing: the Rocketbox holder sits this far over the ground (as the town's people). */
const BASE = 0.13;
/** A hit reaction with only its trunk (hips, spine, neck, head): blended over the guard, the head snaps and the body
 *  folds while the guard keeps the hands up (the whole clip dropped his arms to his sides on every hit, QA 7 Dec). */
function trunkOnly(h: { mixer: THREE.AnimationMixer; action: (n: string) => THREE.AnimationAction | null }, name: string): THREE.AnimationAction | null {
  const a = h.action(name); if (!a) return null;
  const c = a.getClip().clone(); c.name = name + '_trunk';
  c.tracks = c.tracks.filter((t) => /^Bip01_(Pelvis|Spine\d?|Neck|Head)\.quaternion$/.test(t.name));
  return h.mixer.clipAction(c);
}
function bindOf(o: THREE.Object3D): [THREE.Object3D, THREE.Vector3][] {
  const out: [THREE.Object3D, THREE.Vector3][] = [];
  o.traverse((b) => { if ((b as THREE.Bone).isBone && b.name !== 'Bip01') out.push([b, b.position.clone()]); });
  return out;
}
/** The wind-up before a swing (the counter window); the swing's own hit time; reach of the swing. */
const WINDUP = 0.6, SWING_HIT = 0.28, SWING_REACH = 1.9;

export class FightArena {
  /** J toggles: they swing at you (Arkham) or only take hits (punching bags). */
  attacks = true;
  readonly dummies: Dummy[] = [];
  /** The game: a swing landed on the player (direction it came from, toward the player). */
  onPlayerHit?: (dir: THREE.Vector3) => void;
  /** The game: the player can't be hit now (in a dodge / evade / counter). */
  playerSafe?: () => boolean;
  /** The game: an enemy was knocked out (the last one too: the game slows time for the moment). */
  onKO?: (last: boolean) => void;
  private cooldown = 2;
  private group = new THREE.Group();
  ready: Promise<void>;

  constructor(scene: THREE.Scene, private phys: Physics, spots: THREE.Vector3[]) {
    scene.add(this.group);
    this.ready = loadCrowd().then(async (crowd) => {
      await retargetLate(crowd).catch(() => {});
      // a fighter's guard to stand in (LaFAN1 fight1_subject3 @120.8 s, hands up, light on the feet; cut by
      // tools/bvh-cut.mjs), retargeted onto each man's own rig (the casual idle read as a stiff A-pose, QA 7 Dec)
      const guardBvh = await new BVHLoader().loadAsync('/assets/chars/lafan/fight_guard.bvh').catch(() => null);
      const guardFor = (t: CrowdTemplate): THREE.AnimationClip | null => {
        if (!guardBvh) return null;
        try {
          const src = new THREE.Group(); src.add(SkeletonUtils.clone(guardBvh.skeleton.bones[0]));
          const AU = THREE.AnimationUtils, nF = Math.round(guardBvh.clip.duration * 30) + 1;
          const rest = SkeletonUtils.clone(t.model);
          const c = retargetClips(src, [AU.subclip(guardBvh.clip, 'A_TPose', 0, 2, 30), AU.subclip(guardBvh.clip, 'Guard', 2, nF, 30)], rest, ['Guard'], 30, { root: { Guard: 'inplace' } }).Guard;
          if (c) fitFightClip(c, SkeletonUtils.clone(t.model));
          return c ?? null;
        } catch (e) { console.warn('dummy guard', e); return null; }
      };
      // three different men (the crowd has women too; the area's opponents are the thugs)
      const men = crowd.filter((c) => !c.female);
      spots.forEach((spot, k) => {
        const tpl = (men.length ? men : crowd)[k % (men.length || crowd.length)];
        const h = makeCrowdPerson(tpl);
        h.object.position.set(spot.x, spot.y + BASE, spot.z);
        h.object.traverse((o) => { if ((o as THREE.Mesh).isMesh) { o.castShadow = true; o.frustumCulled = false; } });
        this.group.add(h.object);
        const once = (a: THREE.AnimationAction | null) => { if (a) { a.setLoop(THREE.LoopOnce, 1); a.clampWhenFinished = true; } return a; };
        // the guard, played back and forth (no pop at the loop); the casual idle if it didn't load
        const gc = guardFor(tpl);
        const idle = gc ? h.mixer.clipAction(gc) : h.action('Idle_Loop');
        if (gc && idle) { idle.setLoop(THREE.LoopPingPong, Infinity); idle.time = k * 0.4; }
        idle?.play();
        this.dummies.push({
          obj: h.object, mixer: h.mixer, spot: spot.clone(), yaw: Math.PI, idle, crouch: h.action('Crouch_Idle_Loop'),
          guIdle: idle ? h.mixer.clipAction(idle.getClip().clone()) : null,
          punch: once(h.action('Punch_Jab')), hitHead: once(trunkOnly(h, 'Hit_Head')), hitBody: once(trunkOnly(h, 'Hit_Chest')),
          bind: bindOf(h.object),
          hp: 100, state: 'idle', t: 0, rag: null, gu: null, ko: false, kick: new THREE.Vector3(), swung: false,
        });
        h.mixer.update(0.01);
      });
    });
  }

  /** Back into the guard: the one-shot clips (hit, swing) fade out. They stop clamped on their last frame at full
   *  weight, and that held the man in an arms-down stand after every hit (QA 7 Dec). */
  private toGuard(d: Dummy, fade = 0.15) {
    for (const a of [d.hitHead, d.hitBody, d.punch]) if (a && a.getEffectiveWeight() > 0) a.fadeOut(fade);
    // (the guard straight to full weight, the others fading under it: faded in from 0, the weights summed under 1 for
    // a few frames and three.js filled the rest with the bind pose: arms flung out for 1-2 frames on every hit, QA 7 Dec)
    if (d.idle) { d.idle.stopFading(); d.idle.enabled = true; d.idle.setEffectiveWeight(1); if (!d.idle.isRunning()) d.idle.play(); }
  }
  private standing(d: Dummy) { return d.state === 'idle' || d.state === 'react' || d.state === 'windup' || d.state === 'swing'; }
  private chest(d: Dummy) { return d.obj.position.clone().setY(d.obj.position.y - BASE + 1.2); }

  /** Someone to hit: the standing one the player's key / facing points at (within ~75 deg), else the nearest; in reach. */
  target(from: THREE.Vector3, facing: number, reach = 2.3): THREE.Vector3 | null {
    let best: Dummy | null = null, bs = Infinity;
    for (const d of this.dummies) {
      if (!this.standing(d)) continue;
      const dx = d.obj.position.x - from.x, dz = d.obj.position.z - from.z, dist = Math.hypot(dx, dz);
      if (dist > reach) continue;
      const off = Math.abs(Math.atan2(Math.sin(Math.atan2(dx, dz) - facing), Math.cos(Math.atan2(dx, dz) - facing)));
      const score = dist + (off > 1.3 ? 8 : off * 2.2);   // the way you point first, then how close
      if (score < bs) { bs = score; best = d; }
    }
    return best ? best.obj.position.clone().setY(from.y) : null;
  }

  /** A blow lands at `at`: whoever is there takes it. 'down' when it knocked them over (a finisher: out). */
  strike(at: THREE.Vector3, push: THREE.Vector3, r = 1.5, knock = false, finisher = false): 'miss' | 'hit' | 'down' {
    let best: Dummy | null = null, bd = r;
    for (const d of this.dummies) {
      if (d.state === 'ko') continue;
      const c = d.rag ? d.rag.partPos('pelvis') : this.chest(d);
      const dist = c.distanceTo(at);
      if (dist < bd) { bd = dist; best = d; }
    }
    if (!best) return 'miss';
    const d = best;
    if (d.rag || d.state === 'getup') {
      if (!finisher) return 'miss';
      d.hp = 0; this.knockOut(d); return 'down';
    }
    d.hp -= knock ? 34 : 16;
    if (d.state === 'windup' || d.state === 'swing') d.punch?.stop();   // hit first: the swing is gone
    if (finisher || d.hp <= 0 || (knock && d.hp < 75) || d.hp < 30) { this.knockDown(d, push, d.hp <= 0 || finisher); return 'down'; }
    // a hit taken: the head snaps / the body folds (their own clips), a small step back that comes home again
    const a = at.y > d.obj.position.y + 1.25 ? d.hitHead : d.hitBody;
    for (const o of [d.hitHead, d.hitBody, d.punch]) if (o && o !== a && o.getEffectiveWeight() > 0) o.fadeOut(0.05);
    // (over the guard, which stays on: the reaction carries only the trunk)
    if (a) { a.reset().play(); a.setEffectiveWeight(1.4); a.fadeIn(0.04); }
    if (d.idle) { d.idle.stopFading(); d.idle.enabled = true; d.idle.setEffectiveWeight(1); if (!d.idle.isRunning()) d.idle.play(); }
    d.kick.add(push.clone().setY(0).multiplyScalar(0.35));   // (m/s: a ~0.3 m step back that settles)
    d.state = 'react'; d.t = 0;
    return 'hit';
  }

  /** An enemy winding up within reach (Arkham's counter window): his swing is cancelled, he's the counter's target. */
  counterTarget(from: THREE.Vector3): THREE.Vector3 | null {
    for (const d of this.dummies) {
      if ((d.state !== 'windup' && !(d.state === 'swing' && d.t < SWING_HIT)) || d.obj.position.distanceTo(from) > 3.4) continue;
      this.toGuard(d, 0.08);
      d.state = 'idle'; d.t = 0; this.cooldown = Math.max(this.cooldown, 1.2);
      return d.obj.position.clone().setY(from.y);
    }
    return null;
  }

  /** Someone down within reach, for the ground finisher. */
  finisherTarget(from: THREE.Vector3): THREE.Vector3 | null {
    for (const d of this.dummies) {
      if (!d.rag || d.ko) continue;
      const p = d.rag.partPos('pelvis');
      if (Math.hypot(p.x - from.x, p.z - from.z) < 4.5) return p.setY(from.y);   // (the player dashes in to him)
    }
    return null;
  }

  private knockDown(d: Dummy, push: THREE.Vector3, out: boolean) {
    try {
      d.mixer.update(0);
      const v = push.clone().setY(0).setLength(Math.min(2.2, Math.max(0.9, push.length() * 0.3))).setY(0.6);
      d.rag = new Ragdoll(this.phys, d.obj, v, false, { kind: 'punch', at: this.chest(d) });
      d.state = 'down'; d.t = 0; d.ko = out;
      if (out) this.knockOut(d);
    } catch (e) { console.warn('dummy ragdoll', e); d.state = 'idle'; }
  }
  private knockOut(d: Dummy) {
    d.ko = true; d.state = 'ko'; d.t = 0;
    const last = this.dummies.every((o) => o.ko);
    this.onKO?.(last);
  }

  /** Back on his spot, full health (after a KO, or J's reset). */
  private reset(d: Dummy) {
    if (d.rag) { d.rag.dispose(); d.rag = null; }
    if (d.gu) { d.gu.end(); d.gu = null; }
    d.mixer.stopAllAction(); d.idle?.reset().play();
    for (const [b, p] of d.bind) b.position.copy(p);
    d.obj.position.set(d.spot.x, d.spot.y + BASE, d.spot.z); d.obj.rotation.set(0, d.yaw, 0);
    d.mixer.update(0);   // (posed at once: for a frame the old knocked-down pose floated over the spot, QA 7 Dec)
    d.hp = 100; d.state = 'idle'; d.t = 0; d.ko = false; d.kick.set(0, 0, 0);
  }
  resetAll() { for (const d of this.dummies) this.reset(d); }

  /** seconds since the last man went out (a round: they stay down until all three are out, then come back together) */
  private roundT = -1;
  update(dt: number, player: THREE.Vector3) {
    this.cooldown -= dt;
    if (this.allOut) { if (this.roundT < 0) this.roundT = 0; this.roundT += dt; if (this.roundT > 4) { this.resetAll(); this.roundT = -1; } }
    else this.roundT = -1;
    for (const d of this.dummies) {
      d.t += dt;
      if (d.state === 'down' || d.state === 'ko') {
        if (d.rag?.alive) d.rag.update(dt);
        // knocked down: back up after lying still a moment (the town's own get-up); a KO stays down, back after 6 s
        if (d.state === 'down' && d.rag && d.rag.mode === 'ground' && d.rag.modeT > 1.6 && d.rag.calm > 0.6 && d.crouch && d.guIdle) {
          d.mixer.stopAllAction();
          // (stopping the clips put the bind pose back on the bones: the get-up copied a standing T-pose, filmed; the
          // ragdoll writes its lying pose back first)
          d.rag.update(1e-4);
          d.gu = new GetUp(d.obj, d.rag, d.crouch, d.guIdle, () => d.spot.y + BASE, 0);
          d.rag = null; d.state = 'getup'; d.t = 0;
        }
        continue;
      }
      if (d.state === 'getup') {
        // (the standing idle on before the get-up lets go of its clips: no frame without one)
        if (d.gu!.tick(dt, d.mixer)) { d.idle?.reset().play(); d.idle?.setEffectiveWeight(1); d.gu!.end(); for (const [b, p] of d.bind) b.position.copy(p); d.mixer.update(0); d.gu = null; d.state = 'idle'; d.t = 0; d.hp = Math.max(d.hp, 45); }
        continue;
      }
      // face the player (they never walk: back onto the spot slowly after a shove / a get-up)
      const p = d.obj.position, want = Math.atan2(player.x - p.x, player.z - p.z);
      let dy = want - d.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
      d.yaw += dy * Math.min(1, dt * (d.state === 'windup' ? 10 : 5));
      d.obj.rotation.set(0, d.yaw, 0);
      d.kick.multiplyScalar(Math.exp(-6 * dt));
      const home = new THREE.Vector3(d.spot.x - p.x, 0, d.spot.z - p.z), hd = home.length();
      // (the step back is a speed: added once a frame unscaled, one hard blow slid a man ~5 m, filmed 20 m off)
      p.x += d.kick.x * dt + (hd > 0.02 ? home.x / hd * Math.min(hd, 0.8 * dt) : 0);
      p.z += d.kick.z * dt + (hd > 0.02 ? home.z / hd * Math.min(hd, 0.8 * dt) : 0);
      p.y = d.spot.y + BASE;
      const near = Math.hypot(player.x - p.x, player.z - p.z);
      if (d.state === 'react' && d.t > 0.45) { d.state = 'idle'; d.t = 0; this.toGuard(d); }
      // Arkham: one at a time, the wind-up, then the swing; a counter (or a dodge) in the window beats it
      if (d.state === 'idle' && this.attacks && this.cooldown <= 0 && near < 2.8 && d.punch) {
        d.state = 'windup'; d.t = 0; this.cooldown = 99;
      }
      if (d.state === 'windup') {
        if (d.t >= WINDUP) { d.state = 'swing'; d.t = 0; d.swung = false; d.punch!.reset().setEffectiveWeight(1).play(); if (d.idle) d.punch!.crossFadeFrom(d.idle, 0.06, false); }
      }
      if (d.state === 'swing') {
        if (!d.swung && d.t >= SWING_HIT) {
          d.swung = true;
          const toP = new THREE.Vector3(player.x - p.x, 0, player.z - p.z);
          const ahead = toP.clone().normalize().dot(new THREE.Vector3(Math.sin(d.yaw), 0, Math.cos(d.yaw))) > 0.5;
          if (toP.length() < SWING_REACH && ahead && !this.playerSafe?.()) this.onPlayerHit?.(toP.normalize());
        }
        if (d.t > 0.75) { d.state = 'idle'; d.t = 0; this.toGuard(d); this.cooldown = 1.3 + Math.random() * 1.2; }
      }
      d.mixer.update(dt);
    }
    if (this.cooldown > 50 && !this.dummies.some((d) => d.state === 'windup' || d.state === 'swing')) this.cooldown = 1;
  }

  /** Every physics step, before it (as Peds.prePhysics): the ragdolls' muscles and their fall / ground phases. */
  prePhysics(h: number) { for (const d of this.dummies) if (d.rag?.alive) d.rag.control(h); }

  /** Who the fight camera should keep in view from `from`: the man swinging, else the nearest one up (or down, for the
   *  finisher / the last KO) within 5 m; null away from the mat. */
  focus(from: THREE.Vector3): THREE.Vector3 | null {
    let best: THREE.Vector3 | null = null, bd = 5;
    for (const d of this.dummies) {
      const p = d.rag ? d.rag.partPos('pelvis') : d.obj.position.clone();
      const dist = Math.hypot(p.x - from.x, p.z - from.z);
      if (d.state === 'windup' || d.state === 'swing') if (dist < 6) return p;
      if (d.ko && !this.allOut && d.state === 'ko' && d.t > 1.5) continue;   // (a man out a while: not the one to watch)
      if (dist < bd) { bd = dist; best = p; }
    }
    return best;
  }
  /** Where a blow at height `h` lands on the man standing nearest `near`: his face (h > 1.25 m), chest / belly, or the
   *  thigh nearer the attacker, just inside the surface on the side toward `from` (for the player's contact IK). */
  aimPoint(near: THREE.Vector3, h: number, from: THREE.Vector3): THREE.Vector3 | null {
    let d: Dummy | null = null, bd = 1.6;
    for (const o of this.dummies) {
      if (!this.standing(o)) continue;
      const k = Math.hypot(o.obj.position.x - near.x, o.obj.position.z - near.z);
      if (k < bd) { bd = k; d = o; }
    }
    if (!d) return null;
    const get = (n: string) => d!.obj.getObjectByName(n)?.getWorldPosition(new THREE.Vector3()) ?? null;
    let c: THREE.Vector3 | null, r: number;
    const g = d.obj.position.y - BASE;
    if (h > 1.25) { c = get('Bip01_Head'); r = 0.08; if (c) c.y += 0.08; }
    else if (h > 0.9) { c = get(h > 1.12 ? 'Bip01_Spine2' : 'Bip01_Spine1'); r = 0.12; if (c) c.y = Math.max(c.y, g + h - 0.05); }
    else {
      const l = get('Bip01_L_Thigh'), rr = get('Bip01_R_Thigh'), lc = get('Bip01_L_Calf'), rc = get('Bip01_R_Calf');
      if (!l || !rr || !lc || !rc) return null;
      const ml = l.add(lc).multiplyScalar(0.5), mr = rr.add(rc).multiplyScalar(0.5);
      c = ml.distanceTo(from) < mr.distanceTo(from) ? ml : mr; r = 0.07; c.y = g + h;
    }
    if (!c) return null;
    // (on the face's surface: half inside it, the uppercuts sank 6-9 cm into the face; a chest gives a little)
    const toward = new THREE.Vector3(from.x - c.x, 0, from.z - c.z);
    if (toward.lengthSq() > 1e-6) c.addScaledVector(toward.normalize(), r * (h > 1.25 ? 1.0 : 0.7));
    return c;
  }
  /** Where the man nearest `near` (within 1.6 m) stands now. */
  track(near: THREE.Vector3): THREE.Vector3 | null {
    let best: THREE.Vector3 | null = null, bd = 1.6;
    for (const o of this.dummies) {
      if (!this.standing(o)) continue;
      const k = Math.hypot(o.obj.position.x - near.x, o.obj.position.z - near.z);
      if (k < bd) { bd = k; best = o.obj.position; }
    }
    return best ? best.clone() : null;
  }
  /** A man within ~0.7 m of the lens is hidden (falling into the camera, he filled the screen, QA 7 Dec). */
  hideNear(cam: THREE.Vector3) {
    for (const d of this.dummies) {
      const p = d.rag ? d.rag.partPos('pelvis') : this.chest(d);
      d.obj.visible = p.distanceTo(cam) > 0.75 && d.obj.position.distanceTo(cam) > 0.6;
    }
  }

  /** All three out (the slow-motion final moment). */
  get allOut() { return this.dummies.length > 0 && this.dummies.every((d) => d.ko); }
}
