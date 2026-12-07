// The test ground's fight area (Diogo 7 Dec: "3 NPCs that don't move but are hittable, with spacing; a fighting
// mechanic like Batman mixed with GTA"). Three Rocketbox men on fixed spots who face you, take hits (a head snap /
// a fold at the body), go down into the town's own ragdoll on a heavy blow or low health and get back up (GetUp),
// stay down on a finisher (KO) until all three are out, then the round starts again. Arkham-style, they also swing at you from where they stand,
// one at a time, after a warning over the head (the counter window); J turns that off (pure punching bags).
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
  kick: THREE.Vector3; warn: THREE.Sprite; swung: boolean;
}

/** Standing: the Rocketbox holder sits this far over the ground (as the town's people). */
const BASE = 0.13;
/** The warning (Arkham's bolts over the head) before a swing; the swing's own hit time; reach of the swing. */
const WINDUP = 0.6, SWING_HIT = 0.28, SWING_REACH = 1.9;

/** A cyan double bolt on a canvas: the "he's about to hit you" mark. */
function warnTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d')!;
  // (a dark outline under the glow: pale on a pale sky it barely showed, QA 7 Dec)
  const bolt = (s: number) => { g.beginPath(); g.moveTo(64 + s * 30, 10); g.lineTo(64 + s * 12, 58); g.lineTo(64 + s * 32, 62); g.lineTo(64 + s * 8, 118); g.stroke(); };
  g.lineJoin = 'round';
  g.strokeStyle = 'rgba(0,20,40,0.85)'; g.lineWidth = 17; for (const s of [-1, 1]) bolt(s);
  g.shadowColor = '#6fe8ff'; g.shadowBlur = 18; g.strokeStyle = '#7ff0ff'; g.lineWidth = 9; for (const s of [-1, 1]) bolt(s);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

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
    const warnTex = warnTexture();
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
        const warn = new THREE.Sprite(new THREE.SpriteMaterial({ map: warnTex, transparent: true, depthWrite: false, depthTest: false }));
        warn.scale.set(0.5, 0.5, 0.5); warn.position.set(0, 2.15, 0); warn.visible = false; warn.renderOrder = 10;
        h.object.add(warn);
        this.dummies.push({
          obj: h.object, mixer: h.mixer, spot: spot.clone(), yaw: Math.PI, idle, crouch: h.action('Crouch_Idle_Loop'),
          guIdle: idle ? h.mixer.clipAction(idle.getClip().clone()) : null,
          punch: once(h.action('Punch_Jab')), hitHead: once(h.action('Hit_Head')), hitBody: once(h.action('Hit_Chest')),
          hp: 100, state: 'idle', t: 0, rag: null, gu: null, ko: false, kick: new THREE.Vector3(), warn, swung: false,
        });
        h.mixer.update(0.01);
      });
    });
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
    if (d.state === 'windup' || d.state === 'swing') { d.warn.visible = false; d.punch?.stop(); }   // hit first: the swing is gone
    if (finisher || d.hp <= 0 || (knock && d.hp < 75) || d.hp < 30) { this.knockDown(d, push, d.hp <= 0 || finisher); return 'down'; }
    // a hit taken: the head snaps / the body folds (their own clips), a small step back that comes home again
    const a = at.y > d.obj.position.y + 1.25 ? d.hitHead : d.hitBody;
    if (a) { a.reset().play(); a.setEffectiveWeight(1); a.fadeIn(0.05); d.idle?.fadeOut(0.05); }
    d.kick.add(push.clone().setY(0).multiplyScalar(0.35));   // (m/s: a ~0.3 m step back that settles)
    d.state = 'react'; d.t = 0;
    return 'hit';
  }

  /** An enemy winding up within reach (Arkham's counter window): his swing is cancelled, he's the counter's target. */
  counterTarget(from: THREE.Vector3): THREE.Vector3 | null {
    for (const d of this.dummies) {
      if ((d.state !== 'windup' && !(d.state === 'swing' && d.t < SWING_HIT)) || d.obj.position.distanceTo(from) > 3.4) continue;
      d.warn.visible = false; d.punch?.stop(); d.idle?.reset().play();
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
    d.warn.visible = false;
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
    d.obj.position.set(d.spot.x, d.spot.y + BASE, d.spot.z); d.obj.rotation.set(0, d.yaw, 0);
    d.hp = 100; d.state = 'idle'; d.t = 0; d.ko = false; d.kick.set(0, 0, 0); d.warn.visible = false;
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
        if (d.gu!.tick(dt, d.mixer)) { d.idle?.reset().play(); d.idle?.setEffectiveWeight(1); d.gu!.end(); d.mixer.update(0); d.gu = null; d.state = 'idle'; d.t = 0; d.hp = Math.max(d.hp, 45); }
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
      if (d.state === 'react' && d.t > 0.45) { d.state = 'idle'; d.t = 0; d.idle?.reset().fadeIn(0.15).play(); }
      // Arkham: one at a time, the warning, then the swing; a counter (or a dodge) in the window beats it
      if (d.state === 'idle' && this.attacks && this.cooldown <= 0 && near < 2.8 && d.punch) {
        d.state = 'windup'; d.t = 0; d.warn.visible = true; this.cooldown = 99;
      }
      if (d.state === 'windup') {
        const s = 0.62 + 0.12 * Math.sin(d.t * 22); d.warn.scale.set(s, s, s);
        if (d.t >= WINDUP) { d.state = 'swing'; d.t = 0; d.swung = false; d.punch!.reset().play(); d.punch!.fadeIn(0.06); d.idle?.fadeOut(0.06); }
      }
      if (d.state === 'swing') {
        if (!d.swung && d.t >= SWING_HIT) {
          d.swung = true; d.warn.visible = false;
          const toP = new THREE.Vector3(player.x - p.x, 0, player.z - p.z);
          const ahead = toP.clone().normalize().dot(new THREE.Vector3(Math.sin(d.yaw), 0, Math.cos(d.yaw))) > 0.5;
          if (toP.length() < SWING_REACH && ahead && !this.playerSafe?.()) this.onPlayerHit?.(toP.normalize());
        }
        if (d.t > 0.75) { d.state = 'idle'; d.t = 0; d.idle?.reset().fadeIn(0.15).play(); this.cooldown = 1.3 + Math.random() * 1.2; }
      }
      d.mixer.update(dt);
    }
    if (this.cooldown > 50 && !this.dummies.some((d) => d.state === 'windup' || d.state === 'swing')) this.cooldown = 1;
  }

  /** Every physics step, before it (as Peds.prePhysics): the ragdolls' muscles and their fall / ground phases. */
  prePhysics(h: number) { for (const d of this.dummies) if (d.rag?.alive) d.rag.control(h); }

  /** All three out (the slow-motion final moment). */
  get allOut() { return this.dummies.length > 0 && this.dummies.every((d) => d.ko); }
}
