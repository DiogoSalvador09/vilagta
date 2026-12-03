// On-foot player: the VRSA character and movement (ported from the friend's project).
//  * Microsoft Rocketbox avatar (MIT) with a cigar in the corner of his mouth (procedural prop)
//  * third-person locomotion (src/vrsa/locomotion.js): phase-locked walk/jog/run/sprint mocap, real root-motion
//    start/stop/turn clips, Quaternius UAL jumps + jab (CC0) retargeted onto the Rocketbox skeleton
//  * Rapier kinematic character controller: steps, slopes, snapping to the LiDAR ground, coyote-time jump
//  * body lean into turns/acceleration on springs, chest and head follow-through, head turns where you look
// W jogs, Shift sprints, Alt (or Caps Lock) walks, Space jumps.
import * as THREE from 'three';
import type RAPIER from '@dimforge/rapier3d-compat';
import { FBXLoader } from 'three/addons/loaders/FBXLoader.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import type { Physics } from './physics';
import { Locomotion, prepareClips } from '../vrsa/locomotion.js';
import { retargetClips } from '../vrsa/retarget.js';

export interface WalkInput {
  forward: number;
  right: number;
  sprint: boolean;
  walk?: boolean;
  jump: boolean;
  camYaw: number;
}

const BASE = '/assets/chars/rocketbox/';
// The VILA hero: Rocketbox Male_Adult_02 (MIT) reshaped and repainted in Blender (tools/hero/: uvs.py, paint.py,
// build.py). Same Bip01 skeleton, so every clip below still fits. Old avatar: { fbx: 'Male_Adult_03', tex: 'm004' }.
const AVATAR = { fbx: 'Hero_Vila', tex: 'hero' };
// Rocketbox male mocap set (same Bip01 skeleton as the avatar: no retargeting needed).
const ANIMS: Record<string, string> = {
  Idle: 'm_idle_neutral_01', IdleBreathe: 'm_idle_breathe_01', IdleLook: 'm_idle_look_around_01',
  Walk: 'm_walk_neutral_01', Jog: 'm_run_slow_01', Run: 'm_run_neutral_01', Sprint: 'm_run_fast_01',
  WalkStart: 'm_walk_start', WalkStop: 'm_walk_stop', RunStart: 'm_run_start', RunStop: 'm_run_stop',
  TurnL60: 'm_turn_left_60_to_walk', TurnR60: 'm_turn_right_60_to_walk',
  TurnL180: 'm_turn_left_180_to_walk', TurnR180: 'm_turn_right_180_to_walk',
};
const KINDS: Record<string, string> = {
  Walk: 'loop', Jog: 'loop', Run: 'loop', Sprint: 'loop', WalkStart: 'rm', WalkStop: 'rm', RunStart: 'rm', RunStop: 'rm',
  TurnL60: 'rmturn', TurnR60: 'rmturn', TurnL180: 'rmturn', TurnR180: 'rmturn',
};
/** Capsule centre above the feet (half height 0.55 + radius 0.32). */
const HALF = 0.87;

/** 1×1 transparent PNG: stands in for the .tga textures the avatar FBX names (it gets the .jpg set below). */
const BLANK_PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=';

async function loadCharacter() {
  // The FBX names its original .tga textures; FBXLoader would fetch them (404 on GitHub Pages) only for the
  // materials to be replaced. Answer them with a blank image; everything else keeps the base-path fix (base.ts).
  const manager = new THREE.LoadingManager();
  // (Blender-exported FBX names its images bare, next to the .fbx: blank those too; the real ones live in Textures/.)
  manager.setURLModifier((u) => (/\.tga$/i.test(u) || (/rocketbox\/[^/]+\.(jpe?g|png)$/i.test(u)) ? BLANK_PNG : THREE.DefaultLoadingManager.resolveURL(u)));
  const fbx = new FBXLoader(manager);
  const names = Object.keys(ANIMS);
  const urls = [BASE + AVATAR.fbx + '.fbx', ...names.map((n) => BASE + 'anim/' + ANIMS[n] + '.fbx')];
  const [model, ...anims] = await Promise.all(urls.map((u) => fbx.loadAsync(u)));
  // FBXLoader turns the file's "ambient colour" setting into a real AmbientLight (grey, intensity 1) inside the
  // model: it lit the whole town flat. Lighting belongs to the sky system, so drop any lights the files carry.
  const stray: THREE.Object3D[] = [];
  model.traverse((o) => { if ((o as THREE.Light).isLight) stray.push(o); });
  for (const o of stray) o.removeFromParent();
  const tl = new THREE.TextureLoader();
  const tex = (n: string, srgb: boolean) => {
    const t = tl.load(BASE + 'Textures/' + n); t.flipY = true; t.anisotropy = 8;
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };
  const mk = (part: string) => new THREE.MeshStandardMaterial({
    map: tex(`${AVATAR.tex}_${part}_color.jpg`, true), normalMap: tex(`${AVATAR.tex}_${part}_normal.jpg`, false), roughness: 0.72, metalness: 0,
  });
  const body = mk('body'), head = mk('head');
  // Hair cards + lashes as alpha cut-outs (depth-written): blended cards sort wrongly and show light bands from above.
  const lash = new THREE.MeshStandardMaterial({ map: tex(`${AVATAR.tex}_opacity_color.png`, true), alphaTest: 0.45, alphaToCoverage: true, side: THREE.DoubleSide, roughness: 0.85 });
  model.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false;
    const pick = (mat: THREE.Material) => {
      const s = ((mat?.name || '') + ((mat as THREE.MeshStandardMaterial)?.map?.name || '')).toLowerCase();
      return /opac|lash|eye.?lash/.test(s) ? lash : /head/.test(s) ? head : body;
    };
    m.material = Array.isArray(m.material) ? m.material.map(pick) : pick(m.material);
  });
  const box = new THREE.Box3().setFromObject(model);
  model.scale.multiplyScalar(1.817 / (box.max.y - box.min.y));   // 1.80 m to the scalp (the box top is the hair, ~1.7 cm higher)
  addProps(model);
  const raw: Record<string, THREE.AnimationClip> = {};
  anims.forEach((a, i) => {
    const clip = a.animations[0];
    clip.name = names[i];
    clip.tracks = clip.tracks.filter((t) => !t.name.endsWith('.scale') && !t.name.startsWith('MotionExtractionHelper') && !t.name.startsWith('Bip01_Footsteps'));
    raw[clip.name] = clip;
  });
  const { clips, meta } = prepareClips(model, raw, KINDS);
  model.position.set(0, 0, 0); model.rotation.set(0, 0, 0);
  // Diogo's pistol: the UAL aim and shot, retargeted like the jumps (kept out of the locomotion's clip set).
  const pistol: { aim: THREE.AnimationClip | null; shoot: THREE.AnimationClip | null } = { aim: null, shoot: null };
  try {
    // Quaternius Universal Animation Library (CC0, already in this repo): jumps and a jab, retargeted.
    const ual = await new GLTFLoader().loadAsync('/assets/chars/anims.glb');
    // The standing hop: UAL's jump with the knees brought forward (it throws them out sideways) and its own hip
    // lift taken out (the physics lifts the body). Running jumps don't use these: they leap off the run cycle.
    const extra = retargetClips(ual.scene, ual.animations, model, ['Jump_Start', 'Jump_Loop', 'Jump_Land', 'Punch_Jab', 'Punch_Cross', 'Pistol_Aim_Neutral', 'Pistol_Shoot'], 30, {
      root: { Jump_Start: 'jump', Jump_Loop: 'jump', Jump_Land: 'jump', Punch_Jab: 'inplace', Punch_Cross: 'inplace' },
      narrow: { Jump_Start: 0.3, Jump_Loop: 0.3, Jump_Land: 0.45 },
    });
    pistol.aim = extra.Pistol_Aim_Neutral ?? null; pistol.shoot = extra.Pistol_Shoot ?? null;
    delete extra.Pistol_Aim_Neutral; delete extra.Pistol_Shoot;
    // The combo's finisher: the cross thrown mirrored, a left power straight with the hips turning back through it
    // (the libraries' own hooks are sword-style lunges that fold the body to the ground).
    const power = retargetClips(ual.scene, ual.animations, model, ['Punch_Cross'], 30, { root: { Punch_Cross: 'inplace' }, mirror: { Punch_Cross: true } });
    if (power.Punch_Cross) extra.Power = power.Punch_Cross;
    // The punch combo: jab, cross, power straight.
    const rename: Record<string, string> = { Jump_Start: 'JumpStart', Jump_Loop: 'JumpLoop', Jump_Land: 'JumpLand', Punch_Jab: 'Punch', Punch_Cross: 'PunchCross' };
    for (const [k, c] of Object.entries(extra)) { c.name = rename[k] || k; clips[c.name] = c; meta[c.name] = { kind: 'static', dur: c.duration }; }
  } catch (e) { console.warn('UAL retarget failed', e); }
  return { model, clips, meta, pistol };
}
/**
 * The punch combo. Each click throws the next blow; a click while one is still out is kept and thrown as soon as the
 * fist is back far enough (`chain`, seconds into the clip). `hit`: when the fist lands (measured on the clips: the
 * moment it is furthest out). `end`: back to standing when no click follows. `push`: how hard it sends someone
 * back; the third knocks them down, the jab and cross only rock them.
 */
interface Blow { clip: string; hit: number; chain: number; end: number; push: number; knock: boolean }
const COMBO: Blow[] = [
  { clip: 'Punch', hit: 0.2, chain: 0.32, end: 0.55, push: 3, knock: false },        // left jab
  { clip: 'PunchCross', hit: 0.27, chain: 0.4, end: 0.68, push: 4, knock: false },  // right cross
  { clip: 'Power', hit: 0.27, chain: 0.5, end: 0.75, push: 7, knock: true },        // left power straight
];
/** After a combo blow ends, a click this soon carries the combo on (later: it starts again with the jab). */
const COMBO_GRACE = 0.35;

/** Bones the pistol pose drives (the legs stay on the locomotion). */
const UPPER_BODY = /Spine|Neck|Head$|Clavicle|UpperArm|Forearm|Hand$|Finger/;

/** A lit cigar held in the right corner of the mouth (between the lip bones), parented to the head bone. */
function addProps(model: THREE.Object3D) {
  model.updateMatrixWorld(true);
  const headB = model.getObjectByName('Bip01_Head');
  if (!headB) return;
  const bone = (n: string) => model.getObjectByName(n);
  const wpv = (n: string) => bone(n)!.getWorldPosition(new THREE.Vector3());
  const fwd = wpv('Bip01_L_Toe0').sub(wpv('Bip01_L_Foot')).add(wpv('Bip01_R_Toe0').sub(wpv('Bip01_R_Foot'))).setY(0).normalize();
  // Mouth from the facial bones (Rocketbox heads have lips and mouth corners); fall back to the head bone.
  const hp = headB.getWorldPosition(new THREE.Vector3());
  let mouth = hp.clone().addScaledVector(fwd, 0.1).setY(hp.y - 0.05), corner = mouth.clone();
  if (bone('Bip01_MUpperLip') && bone('Bip01_MBottomLip')) {
    mouth = wpv('Bip01_MUpperLip').add(wpv('Bip01_MBottomLip')).multiplyScalar(0.5);
    corner = bone('Bip01_RMouthCorner') ? mouth.clone().lerp(wpv('Bip01_RMouthCorner'), 0.55) : mouth.clone();
  }
  const cig = new THREE.Group(); cig.name = 'Cigar';
  const L = 0.12;
  const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.0078, 0.0088, L, 10), new THREE.MeshStandardMaterial({ color: 0x5a3a1e, roughness: 0.9 }));
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.0092, 0.0092, 0.012, 10), new THREE.MeshStandardMaterial({ color: 0x8a1e1e, roughness: 0.5 }));
  const ash = new THREE.Mesh(new THREE.CylinderGeometry(0.0084, 0.0084, 0.008, 10), new THREE.MeshStandardMaterial({ color: 0xff5a1a, emissive: 0xff3a00, emissiveIntensity: 2.5 }));
  for (const m of [stick, band, ash]) { m.rotation.x = Math.PI / 2; m.castShadow = true; }
  // Local +z runs from the lips out to the lit end; the inner end sits 1.5 cm inside the lips.
  stick.position.z = L / 2 - 0.015; band.position.z = 0.012; ash.position.z = L - 0.015 + 0.004;
  cig.add(stick, band, ash);
  cig.position.copy(corner);
  cig.rotation.y = Math.atan2(fwd.x, fwd.z) - 0.35;   // angled out of the right side of the mouth
  cig.rotateX(0.22);                                   // and drooping a little
  cig.updateMatrixWorld(true); headB.attach(cig);
}
/** Damped spring (semi-implicit, sub-stepped): w = stiffness (rad/s), z = damping ratio. */
function spring(s: { x: number; v: number }, target: number, dt: number, w: number, z: number) {
  const n = Math.max(1, Math.ceil(dt / 0.008)), h = dt / n;
  for (let i = 0; i < n; i++) { s.v += (w * w * (target - s.x) - 2 * z * w * s.v) * h; s.x += s.v * h; }
  return s.x;
}
/** Rotate a bone about a WORLD axis, respecting its rotated parents. */
function rotW(o: THREE.Object3D, axis: THREE.Vector3, ang: number) {
  const pq = new THREE.Quaternion(); o.parent!.getWorldQuaternion(pq);
  const dq = new THREE.Quaternion().setFromAxisAngle(axis, ang);
  const wq = pq.clone().multiply(o.quaternion);
  o.quaternion.copy(pq.invert().multiply(dq.multiply(wq))); o.updateMatrixWorld(true);
}
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

export class Player {
  readonly body: RAPIER.RigidBody;
  readonly collider: RAPIER.Collider;
  readonly mesh = new THREE.Group();
  /** Resolves when the character model + animations are in (the loading screen waits for it). */
  readonly ready: Promise<void>;
  active = false;
  private kcc: RAPIER.KinematicCharacterController;
  private model: THREE.Object3D | null = null;
  private loco: Locomotion | null = null;
  private facing = 0;
  private speed = 0;
  private vy = 0;
  private grounded = false;
  private coyote = 0;
  private jumpBuf = 0;
  private airT = 0;
  private holdFrames = 0;
  private footY: number | undefined;
  private turn = 0;
  private accel = 0;
  private prevSpeed = 0;
  private headYaw = 0;
  /** The blow being thrown (index into COMBO; -1: none), time into it, a click kept for the next, landed yet. */
  private blow = -1;
  private blowT = 0;
  private blowQueued = false;
  private blowLanded = false;
  /** Which way to turn for this blow (toward whoever is being punched), or null. */
  private blowYaw: number | null = null;
  /** The combo's next blow, and how much longer a click carries the combo on. */
  private comboNext = 0;
  private comboGrace = 0;
  /** Set by the game: a blow landed at `at` (world), shoving whoever is there by `push`; `knock` = the finisher. */
  onStrike?: (at: THREE.Vector3, push: THREE.Vector3, knock: boolean) => void;
  /** Set by the game: someone to turn to and punch (in reach, roughly in front), or null. */
  meleeTarget?: (from: THREE.Vector3, facing: number) => THREE.Vector3 | null;
  private spr = { z: { x: 0, v: 0 }, x: { x: 0, v: 0 }, cz: { x: 0, v: 0 }, hz: { x: 0, v: 0 } };
  private bones: Record<string, THREE.Object3D | undefined> = {};
  /**
   * The clip pose of every bone the code bends on top of the animation (lean, head look, pistol aim), saved right
   * after the mixer runs and put back before it runs again. three.js only rewrites a bone when its animated value
   * changes, so on a held pose (a frozen landing frame, say) the last step's bends stayed on the bone and the new
   * ones went on top, step after step: looking sideways spun the head, and through the chest the arms.
   */
  private posed: { bone: THREE.Object3D; q: THREE.Quaternion }[] = [];
  private poseOk = false;
  /**
   * The body as drawn at the last two 60 Hz steps (feet position, facing, lean); sync() draws it in between.
   * Unsmoothed, on a screen faster than 60 Hz the body moved only on frames that had a step while the camera
   * glided: a stutter that shows most when running across the screen (W+A, W+D) and on quick turns.
   */
  private vis = { p0: new THREE.Vector3(), p1: new THREE.Vector3(), f0: 0, f1: 0, x0: 0, x1: 0, z0: 0, z1: 0 };

  constructor(private phys: Physics, pos: THREE.Vector3) {
    const R = phys.R, W = phys.world;
    this.body = W.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(pos.x, pos.y + HALF, pos.z));
    this.collider = W.createCollider(R.ColliderDesc.capsule(0.55, 0.32), this.body);
    this.kcc = W.createCharacterController(0.02);
    this.kcc.setSlideEnabled(true);
    this.kcc.enableAutostep(0.35, 0.2, true);
    this.kcc.enableSnapToGround(0.4);
    this.kcc.setMaxSlopeClimbAngle(50 * Math.PI / 180);
    this.kcc.setApplyImpulsesToDynamicBodies(true);
    this.body.setEnabled(false);
    this.mesh.visible = false;
    this.ready = loadCharacter().then(({ model, clips, meta, pistol }) => {
      this.model = model;
      this.mesh.add(model);
      this.loco = new Locomotion(model, clips, meta);
      for (const n of ['Bip01_Spine2', 'Bip01_Head', 'Bip01_Neck']) this.bones[n] = model.getObjectByName(n);
      // Pistol pose tracks for the upper body (sampled directly: the legs stay on the locomotion).
      const byBone = (c: THREE.AnimationClip | null) => new Map((c?.tracks ?? []).map((t) => [t.name.replace(/\.quaternion$/, ''), t]));
      const A = byBone(pistol.aim), S = byBone(pistol.shoot);
      this.aimLen = pistol.aim?.duration ?? 0; this.shootLen = pistol.shoot?.duration ?? 0;
      model.traverse((o) => {
        if (!UPPER_BODY.test(o.name)) return;
        const ta = A.get(o.name), ts = S.get(o.name);
        if (ta) this.aimTracks.push({ bone: o, aim: ta.InterpolantFactoryMethodLinear(), shoot: ts ? ts.InterpolantFactoryMethodLinear() : null });
      });
      this.hand = model.getObjectByName('Bip01_R_Hand') ?? null;
      const bent = new Set<THREE.Object3D>(this.aimTracks.map((t) => t.bone));
      for (const b of Object.values(this.bones)) if (b) bent.add(b);
      this.posed = [...bent].map((bone) => ({ bone, q: bone.quaternion.clone() }));
    }).catch((e) => console.warn('player model failed', e));
  }

  /** Get in a car: the driver is hidden inside (no on-foot body while driving). */
  seatIn(_car: THREE.Object3D) { this.hide(); }
  /** The character and its animation controller (null while still loading), for the motorbike rider. */
  get rig(): { model: THREE.Object3D; loco: Locomotion } | null {
    return this.model && this.loco ? { model: this.model, loco: this.loco } : null;
  }
  /** On a motorbike: no on-foot body, the character stays visible and the rider code owns the pose. */
  ride() { this.active = false; this.body.setEnabled(false); this.mesh.visible = true; this.poseOk = false; this.blow = -1; this.comboGrace = 0; }
  tickSeated(_dt: number) { /* nothing to animate while hidden */ }

  spawnAt(pos: THREE.Vector3, heading = 0) {
    this.active = true;
    this.facing = heading; this.speed = 0; this.vy = 0; this.airT = 0; this.footY = undefined;
    this.body.setEnabled(true);
    const p = { x: pos.x, y: pos.y + HALF + 0.05, z: pos.z };
    this.body.setTranslation(p, true); this.body.setNextKinematicTranslation(p);
    this.holdFrames = 2;
    this.loco?.reset();
    this.mesh.visible = true;
    this.mesh.position.set(pos.x, pos.y, pos.z); this.mesh.rotation.set(0, heading, 0);
    const V = this.vis;
    V.p0.copy(this.mesh.position); V.p1.copy(this.mesh.position); V.f0 = V.f1 = heading; V.x0 = V.x1 = V.z0 = V.z1 = 0;
    this.poseOk = false;
    this.blow = -1; this.comboGrace = 0;
  }

  /** Draw the body between the last two physics steps (`alpha` = how far this frame is into the next one). */
  sync(alpha: number) {
    if (!this.active) return;
    const V = this.vis, k = THREE.MathUtils.clamp(alpha, 0, 1);
    this.mesh.position.lerpVectors(V.p0, V.p1, k);
    this.mesh.rotation.set(V.x0 + (V.x1 - V.x0) * k, V.f0 + wrap(V.f1 - V.f0) * k, V.z0 + (V.z1 - V.z0) * k, 'YXZ');
  }

  hide() {
    this.active = false;
    this.body.setEnabled(false);
    this.mesh.visible = false;
  }

  /** Feet position. */
  position(): THREE.Vector3 {
    const t = this.body.translation();
    return new THREE.Vector3(t.x, t.y - HALF, t.z);
  }
  /** Where the on-foot camera looks (head height), on the body as drawn, so the camera glides with it. */
  camTarget(): THREE.Vector3 {
    const p = this.mesh.position;
    return new THREE.Vector3(p.x, p.y + HALF + 0.75, p.z);
  }
  get heading() { return this.facing; }

  step(inp: WalkInput, dt: number) {
    if (!this.active) return;
    const R = this.phys.R, loco = this.loco;
    const V = this.vis;
    V.p0.copy(V.p1); V.f0 = V.f1; V.x0 = V.x1; V.z0 = V.z1;
    if (this.poseOk) for (const b of this.posed) b.bone.quaternion.copy(b.q);
    // Input relative to the camera: camYaw is the direction the camera looks.
    const f = new THREE.Vector3(Math.sin(inp.camYaw), 0, Math.cos(inp.camYaw));
    const r = new THREE.Vector3(-f.z, 0, f.x);   // camera's right
    const dir = f.multiplyScalar(inp.forward).addScaledVector(r, inp.right);
    const has = dir.lengthSq() > 0.01; if (has) dir.normalize();
    const gait = inp.sprint ? 'sprint' : inp.walk ? 'walk' : 'jog';
    // Jump: one press = one jump, with coyote time and a short input buffer.
    this.coyote = this.grounded ? 0.12 : this.coyote - dt;
    this.jumpBuf = inp.jump ? 0.15 : this.jumpBuf - dt;
    let jumpNow = false;
    if (this.jumpBuf > 0 && this.coyote > 0 && loco?.state !== 'rm' && this.blow < 0) { this.vy = 3.4; this.coyote = 0; this.jumpBuf = 0; this.airT = 0.2; jumpNow = true; }
    this.airT = this.grounded && !jumpNow ? 0 : this.airT + dt;
    if (this.comboGrace > 0) this.comboGrace -= dt;

    let move: THREE.Vector3;
    const prevFacing = this.facing;
    if (this.blow >= 0 && loco) {
      // The combo: stand and throw the blow (the run's momentum bleeds off), turning during the wind-up toward
      // whoever is being punched, or the way the keys point. The clip runs on its own clock and holds its last
      // frame (on the mixer's clock it looped back into a second punch while fading out).
      const B = COMBO[this.blow];
      this.blowT += dt;
      this.speed *= Math.exp(-8 * dt);
      const want = this.blowYaw ?? (has ? Math.atan2(dir.x, dir.z) : null);
      if (want !== null && this.blowT < B.hit) this.facing += THREE.MathUtils.clamp(wrap(want - this.facing), -9 * dt, 9 * dt);
      const a = loco.act[B.clip];
      if (a) a.time = Math.min(a.getClip().duration, this.blowT);
      loco.applyWeights(dt); loco.mixer.update(0);
      if (!this.blowLanded && this.blowT >= B.hit) { this.blowLanded = true; this.land(B); }
      if (this.blowQueued && this.blowT >= B.chain) this.startBlow((this.blow + 1) % COMBO.length);
      else if (this.blowT >= B.end) {
        this.comboNext = (this.blow + 1) % COMBO.length; this.comboGrace = COMBO_GRACE; this.blow = -1;
        loco.state = 'idle'; loco.t = 0; loco.setTarget({ Idle: 1 }, 0.25);
      }
      move = new THREE.Vector3(Math.sin(this.facing), 0, Math.cos(this.facing)).multiplyScalar(this.speed);
    } else if (loco && this.aimingNow) {
      // Aiming: the body turns to the aim and walks (legs on the walk cycle), stepping wherever the keys say.
      this.facing += wrap(this.aimYaw - this.facing) * Math.min(1, dt * 14);
      const fwd = new THREE.Vector3(Math.sin(this.facing), 0, Math.cos(this.facing));
      const out = loco.update(dt, { dir: has ? fwd : null, gait: 'walk', facing: this.facing, speed: this.speed, grounded: this.grounded, air: this.airT, jumpNow });
      this.speed = out.speed;
      move = has ? dir.clone().multiplyScalar(Math.min(this.speed, 1.6)) : new THREE.Vector3();
    } else if (loco) {
      const out = loco.update(dt, { dir: has ? dir : null, gait, facing: this.facing, speed: this.speed, grounded: this.grounded, air: this.airT, jumpNow });
      this.facing = out.facing; this.speed = out.speed;
      move = out.rm ? out.rm.divideScalar(Math.max(dt, 1e-4)) : new THREE.Vector3(Math.sin(this.facing), 0, Math.cos(this.facing)).multiplyScalar(this.speed);
    } else {
      // Model still loading: plain movement.
      this.speed = has ? 4.6 : 0;
      if (has) this.facing = Math.atan2(dir.x, dir.z);
      move = has ? dir.clone().multiplyScalar(3.4) : new THREE.Vector3();
    }
    for (const b of this.posed) b.q.copy(b.bone.quaternion);
    this.poseOk = this.posed.length > 0;
    // Turn rate and acceleration for the body lean.
    const turnRate = wrap(this.facing - prevFacing) / Math.max(dt, 1e-4);
    this.turn += (turnRate - this.turn) * Math.min(1, dt * 7);
    const ds = this.speed - this.prevSpeed; this.prevSpeed = this.speed;
    this.accel += (ds / Math.max(dt, 1e-4) - this.accel) * Math.min(1, dt * 6);
    this.vy = this.grounded && this.vy < 0 ? -1 : this.vy - 9.81 * dt;

    const desired = { x: move.x * dt, y: this.vy * dt, z: move.z * dt };
    // Right after a teleport the collider is stale until the physics steps: don't move.
    if (this.holdFrames > 0) { this.holdFrames--; desired.x = desired.y = desired.z = 0; this.vy = 0; }
    this.kcc.computeColliderMovement(this.collider, desired);
    let c = this.kcc.computedMovement();
    // Snagged on a triangle seam (no real wall ahead): retry lifted a few cm so the run never stalls.
    const dh = Math.hypot(desired.x, desired.z);
    if (this.grounded && dh > 1e-3 && Math.hypot(c.x, c.z) < dh * 0.6) {
      const pp = this.body.translation();
      const wall = this.phys.world.castRay(new R.Ray({ x: pp.x, y: pp.y - 0.35, z: pp.z }, { x: desired.x / dh, y: 0, z: desired.z / dh }), 0.32 + dh + 0.05, true, undefined, undefined, this.collider);
      if (!wall) { this.kcc.computeColliderMovement(this.collider, { x: desired.x, y: Math.max(desired.y, 0) + 0.05, z: desired.z }); c = this.kcc.computedMovement(); }
    }
    const p = this.body.translation();
    const np = { x: p.x + c.x, y: p.y + c.y, z: p.z + c.z };
    this.body.setNextKinematicTranslation(np);
    this.grounded = this.kcc.computedGrounded();
    // Plant the feet on what is really under them (road, kerb, calçada), not on the capsule's skin.
    let footY = np.y - HALF;
    const hit = this.phys.world.castRay(new R.Ray({ x: np.x, y: np.y + 0.4, z: np.z }, { x: 0, y: -1, z: 0 }), 2.2, true, undefined, undefined, this.collider);
    if (hit) {
      const gy = np.y + 0.4 - hit.timeOfImpact;
      if (gy > np.y - HALF + 0.02 && this.vy <= 0.5) {   // sunk into the ground after a teleport: lift out
        np.y = gy + HALF + 0.01; this.body.setNextKinematicTranslation(np); this.grounded = true; this.vy = 0;
      }
      if ((this.grounded || this.airT < 0.25) && Math.abs(gy - footY) < 0.45) footY = gy;
    }
    this.footY = this.footY === undefined || this.airT > 0.25 ? footY : this.footY + (footY - this.footY) * Math.min(1, dt * 18);
    this.mesh.position.set(np.x, this.footY, np.z);

    // Lean into turns and acceleration on springs; chest and head follow a beat later.
    const moving = loco?.state === 'move';
    const S = this.spr;
    const leanZ = spring(S.z, moving ? THREE.MathUtils.clamp(-this.turn * this.speed * 0.022, -0.2, 0.2) : 0, dt, 11.5, 0.76);
    const leanX = spring(S.x, moving ? THREE.MathUtils.clamp(this.accel * 0.02, -0.07, 0.09) : 0, dt, 10, 0.74);
    this.mesh.rotation.set(leanX, this.facing, leanZ, 'YXZ');
    if (this.model) {
      this.mesh.updateMatrixWorld(true);
      const chest = spring(S.cz, leanZ, dt, 9, 0.72), headZ = spring(S.hz, chest, dt, 8, 0.8);
      const fwdV = new THREE.Vector3(Math.sin(this.facing), 0, Math.cos(this.facing));
      const sp2 = this.bones.Bip01_Spine2, hd = this.bones.Bip01_Head, nk = this.bones.Bip01_Neck;
      if (sp2) rotW(sp2, fwdV, (chest - leanZ) + leanZ * 0.25);
      if (hd) rotW(hd, fwdV, -leanZ * 0.6 - (headZ - leanZ) * 0.5);
      // Head (and a little of the neck) turns toward where the camera looks.
      // Fades out as the camera swings round behind the body (a hard cut-off at 1.9 rad flipped the head between
      // full left, straight and full right when the camera sat near that angle).
      const d = wrap(inp.camYaw - this.facing);
      const tgt = THREE.MathUtils.clamp(d, -1.1, 1.1) * (1 - THREE.MathUtils.smoothstep(Math.abs(d), 1.5, 2.3));
      this.headYaw += (tgt - this.headYaw) * Math.min(1, dt * 5);
      const up = new THREE.Vector3(0, 1, 0);
      if (nk) rotW(nk, up, this.headYaw * 0.35);
      if (hd) rotW(hd, up, this.headYaw * 0.55);
    }
    this.updateAim(dt);
    V.p1.copy(this.mesh.position); V.f1 = this.facing; V.x1 = this.mesh.rotation.x; V.z1 = this.mesh.rotation.z;
  }

  // ---- Diogo's pistol: hold right mouse to aim (over-the-shoulder), left click shoots ----
  aimingNow = false;
  private aimYaw = 0;
  private aimW = 0;
  private aimT = 0;
  private shootT = 0;
  private aimLen = 0;
  private shootLen = 0;
  private aimTracks: { bone: THREE.Object3D; aim: THREE.Interpolant; shoot: THREE.Interpolant | null }[] = [];
  private hand: THREE.Object3D | null = null;
  private gun: THREE.Object3D | null = null;
  /** Aim pose + pistol in the right hand; the body turns to face `yaw`. */
  aim(on: boolean, yaw: number) {
    if (!this.active) on = false;
    this.aimingNow = on;
    if (on) this.aimYaw = yaw;
    if (!this.gun && this.hand) {
      // Procedural pistol: slide, frame, angled grip, trigger guard, barrel (metres, +z = muzzle).
      const gun = new THREE.Group();
      const steel = new THREE.MeshStandardMaterial({ color: '#1a1c1f', roughness: 0.35, metalness: 0.8 });
      const poly = new THREE.MeshStandardMaterial({ color: '#111214', roughness: 0.7, metalness: 0.1 });
      const part = (w: number, h: number, d: number, x: number, y: number, z: number, m: THREE.Material, rx = 0) => {
        const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.rotation.x = rx; gun.add(b);
      };
      part(0.028, 0.03, 0.19, 0, 0.035, 0.02, steel);          // slide
      part(0.026, 0.022, 0.15, 0, 0.008, 0.0, poly);            // frame
      part(0.026, 0.1, 0.034, 0, -0.045, -0.045, poly, 0.28);   // grip
      part(0.006, 0.006, 0.05, 0, -0.02, 0.02, poly);           // trigger guard
      const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.02, 8), steel);
      barrel.rotation.x = Math.PI / 2; barrel.position.set(0, 0.035, 0.12); gun.add(barrel);
      gun.traverse((o) => { if ((o as THREE.Mesh).isMesh) (o as THREE.Mesh).castShadow = true; });
      gun.visible = false;
      this.gun = gun;
      this.mesh.add(gun);   // placed at the hand every frame, muzzle along the aim (the Biped hand's axes differ)
    }
  }
  /** Fire: returns muzzle position and forward direction for the hit test. */
  shoot(): { from: THREE.Vector3; dir: THREE.Vector3 } | null {
    if (!this.aimingNow || this.shootT > 0 || this.blow >= 0) return null;
    this.shootT = this.shootLen > 0 ? Math.min(this.shootLen, 0.45) : 0.25;
    const dir = new THREE.Vector3(Math.sin(this.aimYaw), 0, Math.cos(this.aimYaw));
    return { from: this.position().add(new THREE.Vector3(0, 1.45, 0)).addScaledVector(dir, 0.6), dir };
  }
  /** Upper body into the pistol pose (the shot's recoil while it plays), the gun in the right hand. */
  private updateAim(dt: number) {
    this.aimW += ((this.aimingNow ? 1 : 0) - this.aimW) * Math.min(1, dt * 14);
    if (this.shootT > 0) this.shootT -= dt;
    if (this.gun) this.gun.visible = this.aimW > 0.5;
    if (this.aimW < 0.01 || !this.aimTracks.length || !this.model) return;
    this.aimT = this.aimLen > 0 ? (this.aimT + dt) % this.aimLen : 0;
    const shooting = this.shootT > 0;
    const ts = Math.min(this.shootLen, 0.45) - this.shootT;
    const q = new THREE.Quaternion();
    for (const t of this.aimTracks) {
      const v = shooting && t.shoot ? t.shoot.evaluate(ts) : t.aim.evaluate(this.aimT);
      t.bone.quaternion.slerp(q.set(v[0], v[1], v[2], v[3]), this.aimW);
    }
    if (this.gun && this.hand) {
      this.mesh.updateMatrixWorld(true);
      const hp = this.mesh.worldToLocal(this.hand.getWorldPosition(new THREE.Vector3()));
      this.gun.position.set(hp.x, hp.y - 0.02, hp.z + 0.07);
      this.gun.rotation.set(-this.mesh.rotation.x, 0, -this.mesh.rotation.z);
    }
  }

  /**
   * Left click: throw the combo's next blow (jab, cross, hook, then the jab again). A click while a blow is still
   * out is kept and thrown as soon as it can be, so clicking in rhythm strings the combo together.
   */
  punch(): boolean {
    const loco = this.loco;
    if (!this.active || !loco?.act.Punch || this.aimingNow) return false;
    if (this.blow >= 0) { this.blowQueued = true; return true; }
    if (!this.grounded || loco.state === 'air') return false;
    this.startBlow(this.comboGrace > 0 ? this.comboNext : 0);
    return true;
  }
  private startBlow(i: number) {
    const loco = this.loco!;
    if (!loco.act[COMBO[i].clip]) i = 0;   // the finisher's file didn't load: jab and cross only
    const B = COMBO[i], a = loco.act[B.clip];
    a.time = 0; a.timeScale = 0;
    loco.setTarget({ [B.clip]: 1 }, this.blow >= 0 ? 0.08 : 0.1);
    this.blow = i; this.blowT = 0; this.blowQueued = false; this.blowLanded = false;
    const t = this.meleeTarget?.(this.position(), this.facing);
    this.blowYaw = t ? Math.atan2(t.x - this.mesh.position.x, t.z - this.mesh.position.z) : null;
  }
  /** The fist lands: tell the game where (in front of the chest), how hard, and whether it's the knockdown. */
  private land(B: Blow) {
    const f = new THREE.Vector3(Math.sin(this.facing), 0, Math.cos(this.facing));
    const at = this.position().addScaledVector(f, 0.9); at.y += 1.2;
    this.onStrike?.(at, f.multiplyScalar(B.push).setY(B.knock ? 2.5 : 0.5), B.knock);
  }
}

/** VRSA on-foot camera: mouse orbit (no auto-recentre), wheel zoom, pulls in in front of walls. */
export class FootCam {
  yaw = 0;
  pitch = -0.12;
  dist = 4.2;
  constructor(private camera: THREE.PerspectiveCamera, private phys: Physics) {}

  look(dx: number, dy: number, wheel: number) {
    this.yaw -= dx * 0.0022;
    this.pitch = THREE.MathUtils.clamp(this.pitch - dy * 0.0022, -0.9, 1.2);
    this.dist = THREE.MathUtils.clamp(this.dist + wheel * 0.4, 1.8, 9);
  }
  /** Put the camera behind a heading (e.g. after leaving the car). */
  behind(heading: number, target: THREE.Vector3) {
    this.yaw = heading + Math.PI; this.pitch = -0.12;
    this.camera.position.copy(target).add(this.dir().multiplyScalar(this.dist));
  }
  /** Direction the camera looks (yaw only), as used by the walking input. */
  get lookYaw() { return this.yaw + Math.PI; }
  private dir() {
    return new THREE.Vector3(Math.sin(this.yaw) * Math.cos(this.pitch), -Math.sin(this.pitch), Math.cos(this.yaw) * Math.cos(this.pitch));
  }
  update(target: THREE.Vector3, dt: number) {
    const dir = this.dir();
    let d = this.dist;
    const ray = new this.phys.R.Ray(target, dir);
    const hit = this.phys.world.castRay(ray, d, true, undefined, undefined, undefined, undefined, (c) => c.parent() === null);
    if (hit) d = Math.max(0.6, hit.timeOfImpact - 0.25);
    const want = target.clone().addScaledVector(dir, d);
    // Smooth follow; snap if the camera is far off (teleport, first frame) or invalid.
    const k = THREE.MathUtils.clamp(1 - Math.exp(-25 * Math.max(dt, 0)), 0, 1);
    if (!(this.camera.position.distanceToSquared(want) < 900)) this.camera.position.copy(want);
    else this.camera.position.lerp(want, k);
    this.camera.lookAt(target);
    if (this.camera.fov !== 62) { this.camera.fov = 62; this.camera.updateProjectionMatrix(); }
  }
}
