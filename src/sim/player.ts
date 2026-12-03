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
import { loadPistol, PISTOL, type GunModel, type WeaponId } from './weapons';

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
  // The hair cap is part of the head mesh (head material), so the hair is found by colour: its texels are near
  // black, skin never is. On those: rough (no wet/plastic look) and almost no sky reflection, which otherwise
  // tinted the whole cap blue-grey; a soft warm sheen keeps it reading as hair, not a flat black shape.
  head.onBeforeCompile = (sh) => {
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <map_fragment>', `#include <map_fragment>
        float hairMask = 1.0 - smoothstep(0.10, 0.24, dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114)));`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        roughnessFactor = mix(roughnessFactor, 0.82, hairMask);`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        reflectedLight.indirectSpecular *= 1.0 - 0.95 * hairMask;
        reflectedLight.directSpecular *= 1.0 - 0.45 * hairMask;
        reflectedLight.directDiffuse += hairMask * vec3(0.035, 0.026, 0.018) * reflectedLight.directDiffuse / max(diffuseColor.rgb, vec3(0.02));`);
  };
  head.customProgramCacheKey = () => 'hero-head-hair-v2';
  // Hair: an opaque sculpted volume (head material) carries the shape; this is only the thin layer of strand cards
  // combed onto it. Alpha-BLENDED so their edges fade: the post-processing targets have no MSAA, so a cut-out or
  // alpha-to-coverage edge comes out as hard 1-bit jaggies. The opaque volume underneath hides any sort order issues.
  // Lambert (diffuse only): hundreds of overlapping blended cards each added their own ~4% specular sheen,
  // which stacked into the blue-grey film; the opaque cap underneath carries the shape and the highlight.
  // Diogo (3 Dec): no strand-card "halo" around the head: the hair is just the solid black cap hugging the
  // scalp. The card layer is kept as a material but not drawn (it also holds the tiny eyelash cards, which are
  // invisible at game camera distance anyway).
  const HAIR_CARDS = false;
  const lash = new THREE.MeshLambertMaterial({ map: tex(`${AVATAR.tex}_opacity_color.png`, true), transparent: true, depthWrite: false, alphaTest: 0.02, side: THREE.DoubleSide, color: 0x2a2420, opacity: 0.7, visible: HAIR_CARDS });   // cards = subtle strand texture over the matte cap: darkened to the cap's black-brown, no sky reflection (they read blue-grey)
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
  shapeBody(model, anims.map((a) => a.animations[0]).filter(Boolean));
  const box = new THREE.Box3().setFromObject(model);
  model.scale.multiplyScalar(1.777 / (box.max.y - box.min.y));   // 1.76 m to the scalp (Diogo: 1.80 read too tall next to the crowd); box top is the hair, ~1.7 cm higher
  addProps(model);
  const raw: Record<string, THREE.AnimationClip> = {};
  anims.forEach((a, i) => {
    const clip = a.animations[0];
    clip.name = names[i];
    clip.tracks = clip.tracks.filter((t) => !t.name.endsWith('.scale') && !t.name.startsWith('MotionExtractionHelper') && !t.name.startsWith('Bip01_Footsteps'));
    raw[clip.name] = clip;
  });
  const arms = buildArms(model);   // measured on the bind pose, before any clip touches the bones
  const { clips, meta } = prepareClips(model, raw, KINDS);
  model.position.set(0, 0, 0); model.rotation.set(0, 0, 0);
  try {
    // Quaternius Universal Animation Library (CC0, already in this repo): jumps and a jab, retargeted.
    const ual = await new GLTFLoader().loadAsync('/assets/chars/anims.glb');
    // The standing hop: UAL's jump with the knees brought forward (it throws them out sideways) and its own hip
    // lift taken out (the physics lifts the body). Running jumps don't use these: they leap off the run cycle.
    const extra = retargetClips(ual.scene, ual.animations, model, ['Jump_Start', 'Jump_Loop', 'Jump_Land', 'Punch_Jab', 'Punch_Cross'], 30, {
      root: { Jump_Start: 'jump', Jump_Loop: 'jump', Jump_Land: 'jump', Punch_Jab: 'inplace', Punch_Cross: 'inplace' },
      narrow: { Jump_Start: 0.3, Jump_Loop: 0.3, Jump_Land: 0.45 },
    });
    // The combo's finisher: the cross thrown mirrored, a left power straight with the hips turning back through it
    // (the libraries' own hooks are sword-style lunges that fold the body to the ground).
    const power = retargetClips(ual.scene, ual.animations, model, ['Punch_Cross'], 30, { root: { Punch_Cross: 'inplace' }, mirror: { Punch_Cross: true } });
    if (power.Punch_Cross) extra.Power = power.Punch_Cross;
    // The punch combo: jab, cross, power straight.
    const rename: Record<string, string> = { Jump_Start: 'JumpStart', Jump_Loop: 'JumpLoop', Jump_Land: 'JumpLand', Punch_Jab: 'Punch', Punch_Cross: 'PunchCross' };
    for (const [k, c] of Object.entries(extra)) { c.name = rename[k] || k; clips[c.name] = c; meta[c.name] = { kind: 'static', dur: c.duration }; }
  } catch (e) { console.warn('UAL retarget failed', e); }
  return { model, clips, meta, arms };
}

/**
 * An athletic V-taper on the avatar's bind pose. Broad shoulders: the shoulder joints sit further out along the
 * collarbones (every clip included) AND the skin over the collarbones stretches out with them (otherwise the arms
 * move out but the shoulder line stays narrow and sloped), with rounder, fuller deltoid caps and a little more arm.
 * Then the torso: narrowest at the belt, widening steadily up to the lats under the armpits (more on the back than
 * the chest), hips narrowed a touch so they don't flare out under the waist; a flatter stomach, a fuller chest.
 * Smooth falloffs over the skin weights (thighs included where they meet the hips): no seams.
 */
function shapeBody(model: THREE.Object3D, clips: THREE.AnimationClip[]) {
  const CLAV = 1.18;
  for (const s of ['L', 'R']) model.getObjectByName(`Bip01_${s}_UpperArm`)?.position.multiplyScalar(CLAV);
  for (const c of clips) for (const t of c.tracks) {
    if (/^Bip01_[LR]_UpperArm\.position$/.test(t.name)) for (let i = 0; i < t.values.length; i++) t.values[i] *= CLAV;
  }
  let sk: THREE.SkinnedMesh | null = null;
  model.traverse((o) => { if (!sk && (o as THREE.SkinnedMesh).isSkinnedMesh) sk = o as THREE.SkinnedMesh; });
  if (!sk) return;
  const mesh: THREE.SkinnedMesh = sk;
  const { bones, boneInverses } = mesh.skeleton;
  const idx = (n: string) => bones.findIndex((b) => b.name === n);
  // joint positions in the bind space (where the geometry is skinned from)
  const J = (n: string) => { const i = idx(n); return i < 0 ? null : new THREE.Vector3().setFromMatrixPosition(boneInverses[i].clone().invert()); };
  const pel = J('Bip01_Pelvis'), neck = J('Bip01_Neck'), la = J('Bip01_L_UpperArm'), ra = J('Bip01_R_UpperArm'), toe = J('Bip01_L_Toe0'), foot = J('Bip01_L_Foot');
  if (!pel || !neck || !la || !ra || !toe || !foot) return;
  const up = neck.clone().sub(pel), T = up.length(); up.normalize();
  const lat = la.clone().sub(ra); lat.addScaledVector(up, -lat.dot(up)).normalize();
  const fwd = toe.clone().sub(foot); fwd.addScaledVector(up, -fwd.dot(up)).addScaledVector(lat, -fwd.dot(lat)).normalize();
  const torso = new Set(['Bip01_Pelvis', 'Bip01_Spine', 'Bip01_Spine1', 'Bip01_Spine2', 'Bip01_L_Thigh', 'Bip01_R_Thigh'].map(idx).filter((i) => i >= 0));
  const g = mesh.geometry, pos = g.attributes.position, si = g.attributes.skinIndex, sw = g.attributes.skinWeight;
  if (!si || !sw) return;
  const B = mesh.bindMatrix, Bi = B.clone().invert(), v = new THREE.Vector3(), d = new THREE.Vector3(), r = new THREE.Vector3();
  const bell = (x: number, c: number, w: number) => Math.exp(-(((x - c) / w) ** 2));
  const ss = THREE.MathUtils.smoothstep;
  // Each shoulder: the collarbone (joint, direction, length), the upper arm's axis and which way faces the body.
  const chestC = pel.clone().lerp(neck, 0.75);
  const sides = (['L', 'R'] as const).map((s) => {
    const c = J(`Bip01_${s}_Clavicle`), a = J(`Bip01_${s}_UpperArm`), f = J(`Bip01_${s}_Forearm`);
    if (!c || !a || !f) return null;
    const cd = a.clone().sub(c), cl = cd.length(); cd.normalize();
    const ad = f.clone().sub(a), al = ad.length(); ad.normalize();
    const inw = chestC.clone().sub(a); inw.addScaledVector(ad, -inw.dot(ad)).normalize();
    return { ci: idx(`Bip01_${s}_Clavicle`), ai: idx(`Bip01_${s}_UpperArm`), c, cd, cl, a, ad, al, inw };
  });
  // Width by height (h: 0 at the hip joints, 1 at the neck): thighs untouched, hips a touch in, the belt narrowest,
  // then one steady widening to the lats under the armpits, back to the original toward the neck (the collarbones
  // carry the shoulders from there).
  const HIP = 0.955, WAIST = 0.93, LAT_F = 1.04, LAT_B = 1.075;
  for (let i = 0; i < pos.count; i++) {
    let w = 0;
    for (let k = 0; k < 4; k++) if (torso.has(si.getComponent(i, k))) w += sw.getComponent(i, k);
    v.fromBufferAttribute(pos, i).applyMatrix4(B);
    let moved = false;
    if (w > 0) {
      d.copy(v).sub(pel);
      const h = d.dot(up) / T, x = d.dot(lat), z = d.dot(fwd);
      const lats = LAT_F + (LAT_B - LAT_F) * (0.5 - 0.5 * Math.tanh(z / (0.07 * T)));
      const sx = 1 + (HIP - 1) * ss(h, -0.5, -0.1) + (WAIST - HIP) * ss(h, -0.1, 0.14) + (lats - WAIST) * ss(h, 0.14, 0.72) + (1 - lats) * ss(h, 0.82, 1.02);
      const sz = 1 - 0.03 * bell(h, 0.28, 0.2) * (z > 0 ? 1 : 0.3) + 0.035 * bell(h, 0.64, 0.13) * (z > 0 ? 1 : 0);
      v.addScaledVector(lat, x * (sx - 1) * w).addScaledVector(fwd, z * (sz - 1) * w);
      moved = true;
    }
    for (const S of sides) {
      if (!S) continue;
      let wc = 0, wa = 0;
      for (let k = 0; k < 4; k++) { const b = si.getComponent(i, k), ww = sw.getComponent(i, k); if (b === S.ci) wc += ww; else if (b === S.ai) wa += ww; }
      // the skin over the collarbone stretches out as far along it as the vertex sits (the joint moved CLAV - 1)
      if (wc > 0) { const s = THREE.MathUtils.clamp(d.copy(v).sub(S.c).dot(S.cd), 0, S.cl); v.addScaledVector(S.cd, (CLAV - 1) * s * wc); moved = true; }
      // deltoid cap and upper arm: pushed out from the arm's axis, never on the side facing the body
      if (wa > 0) {
        d.copy(v).sub(S.a); const t = d.dot(S.ad) / S.al;
        r.copy(d).addScaledVector(S.ad, -d.dot(S.ad));
        const rl = r.length();
        if (rl > 1e-6) {
          const out = ss(-r.dot(S.inw) / rl, -0.35, 0.35);
          const k = 0.135 * bell(t, 0.12, 0.2) * out + 0.035 * ss(t, 0.05, 0.25) * (1 - ss(t, 0.85, 1.05)) * (0.4 + 0.6 * out);
          v.addScaledVector(r, k * wa); moved = true;
        }
      }
    }
    if (!moved) continue;
    v.applyMatrix4(Bi);
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  pos.needsUpdate = true;
  g.computeBoundingSphere();
}

/**
 * An arm for the pistol IK: the bones, their lengths, the hand's own frame in the hand bone's space (f: wrist to
 * the middle knuckle, u: pinky knuckle to index knuckle, so the palm is u x f on the right hand and f x u on the
 * left) and each finger joint's bind rotation (straight) with how far it bends round a grip.
 */
interface Arm {
  up: THREE.Object3D; fore: THREE.Object3D; hand: THREE.Object3D; a: number; b: number;
  f: THREE.Vector3; u: THREE.Vector3; side: 1 | -1;
  fingers: { bone: THREE.Object3D; q: THREE.Quaternion; k: number }[];
}
interface Arms { R: Arm; L: Arm; spine: THREE.Object3D[]; head: THREE.Object3D | null }

function buildArms(model: THREE.Object3D): Arms | null {
  model.updateMatrixWorld(true);
  const B = (n: string) => model.getObjectByName(n);
  const wp = (n: string) => B(n)!.getWorldPosition(new THREE.Vector3());
  // How far each joint (base, middle, tip) bends: the right hand holds the grip with the index on the trigger,
  // the left wraps the right hand's fingers.
  const CURL: Record<'R' | 'L', number[][]> = {
    R: [[0.25, 0.75, 0.4], [1.15, 1.25, 0.7], [1.2, 1.25, 0.7], [1.25, 1.2, 0.7]],
    L: [[0.9, 0.9, 0.45], [0.95, 0.95, 0.5], [1.0, 1.0, 0.5], [1.05, 1.0, 0.5]],
  };
  const arm = (s: 'R' | 'L'): Arm | null => {
    const up = B(`Bip01_${s}_UpperArm`), fore = B(`Bip01_${s}_Forearm`), hand = B(`Bip01_${s}_Hand`);
    if (!up || !fore || !hand || !B(`Bip01_${s}_Finger2`) || !B(`Bip01_${s}_Finger1`) || !B(`Bip01_${s}_Finger4`)) return null;
    const h = wp(`Bip01_${s}_Hand`);
    const f = wp(`Bip01_${s}_Finger2`).sub(h).normalize();
    const u = wp(`Bip01_${s}_Finger1`).sub(wp(`Bip01_${s}_Finger4`));
    u.addScaledVector(f, -u.dot(f)).normalize();
    const qi = hand.getWorldQuaternion(new THREE.Quaternion()).invert();
    const fingers: Arm['fingers'] = [];
    for (let k = 1; k <= 4; k++) ['', '1', '2'].forEach((j, n) => {
      const b = B(`Bip01_${s}_Finger${k}${j}`);
      if (b) fingers.push({ bone: b, q: b.quaternion.clone(), k: CURL[s][k - 1][n] });
    });
    return {
      up, fore, hand, a: wp(`Bip01_${s}_UpperArm`).distanceTo(wp(`Bip01_${s}_Forearm`)), b: wp(`Bip01_${s}_Forearm`).distanceTo(h),
      f: f.applyQuaternion(qi), u: u.applyQuaternion(qi), side: s === 'R' ? 1 : -1, fingers,
    };
  };
  const R = arm('R'), L = arm('L');
  if (!R || !L) return null;
  return { R, L, spine: ['Bip01_Spine1', 'Bip01_Spine2'].map(B).filter((b): b is THREE.Object3D => !!b), head: B('Bip01_Head') ?? null };
}
/** World rotation of a hand whose frame (f, u) should point along F, U (both unit, at right angles). */
function handQuat(arm: Arm, F: THREE.Vector3, U: THREE.Vector3) {
  const m = new THREE.Matrix4().makeBasis(F, U, F.clone().cross(U));
  m.multiply(new THREE.Matrix4().makeBasis(arm.f, arm.u, arm.f.clone().cross(arm.u)).transpose());
  return new THREE.Quaternion().setFromRotationMatrix(m);
}
/** Turn a bone (in the world) so its child direction `from` points along `to`. */
function aimBone(o: THREE.Object3D, from: THREE.Vector3, to: THREE.Vector3) {
  const dq = new THREE.Quaternion().setFromUnitVectors(from.normalize(), to.normalize());
  const pq = o.parent!.getWorldQuaternion(new THREE.Quaternion());
  const wq = pq.clone().multiply(o.quaternion);
  o.quaternion.copy(pq.invert().multiply(dq.multiply(wq))); o.updateMatrixWorld(true);
}
/** Two-bone IK: wrist to `wrist`, elbow toward `pole`, hand turned to `handQ` (world). */
function solveArm(arm: Arm, wrist: THREE.Vector3, pole: THREE.Vector3, handQ: THREE.Quaternion) {
  const S = arm.up.getWorldPosition(new THREE.Vector3()), E0 = arm.fore.getWorldPosition(new THREE.Vector3()), H0 = arm.hand.getWorldPosition(new THREE.Vector3());
  const a = S.distanceTo(E0), b = E0.distanceTo(H0);
  const dir = wrist.clone().sub(S);
  const d = THREE.MathUtils.clamp(dir.length(), Math.abs(a - b) + 0.01, (a + b) * 0.999);
  dir.normalize();
  const cosA = THREE.MathUtils.clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1), sinA = Math.sqrt(1 - cosA * cosA);
  const perp = pole.clone().addScaledVector(dir, -pole.dot(dir)).normalize();
  const E = S.clone().addScaledVector(dir, a * cosA).addScaledVector(perp, a * sinA);
  aimBone(arm.up, E0.clone().sub(S), E.clone().sub(S));
  const E1 = arm.fore.getWorldPosition(new THREE.Vector3()), H1 = arm.hand.getWorldPosition(new THREE.Vector3());
  aimBone(arm.fore, H1.clone().sub(E1), S.clone().addScaledVector(dir, d).sub(E1));
  const pq = arm.hand.parent!.getWorldQuaternion(new THREE.Quaternion());
  arm.hand.quaternion.copy(pq.invert().multiply(handQ)); arm.hand.updateMatrixWorld(true);
}
/** Close the fingers round a grip: from straight, each joint bends toward the palm about the knuckle line. */
function curlFingers(arm: Arm, w: number) {
  const U = arm.u.clone().applyQuaternion(arm.hand.getWorldQuaternion(new THREE.Quaternion()));
  for (const f of arm.fingers) {
    const keep = f.bone.quaternion.clone();
    f.bone.quaternion.copy(f.q);
    rotW(f.bone, U, f.k * arm.side);
    if (w < 0.999) { f.bone.quaternion.copy(keep.slerp(f.bone.quaternion, w)); f.bone.updateMatrixWorld(true); }
  }
}
/** The pistol in the right hand: bore tilted GRIP_A above the hand's long axis, grip GRIP (m) into the palm. */
const GRIP_A = 0.3;
const GRIP = { f: 0.06, n: 0.03, u: 0.0 };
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
    this.ready = Promise.all([loadCharacter(), loadPistol().catch((e) => { console.warn('pistol model failed', e); return null; })]).then(([{ model, clips, meta, arms }, gun]) => {
      this.model = model;
      this.mesh.add(model);
      this.loco = new Locomotion(model, clips, meta);
      for (const n of ['Bip01_Spine2', 'Bip01_Head', 'Bip01_Neck']) this.bones[n] = model.getObjectByName(n);
      this.ik = arms;
      if (gun) {
        // how far back the slide kicks (2.2 cm), in the slide's own parent space
        gun.root.updateMatrixWorld(true);
        const par = gun.slide?.parent;
        if (par) this.slideKick.copy(par.worldToLocal(new THREE.Vector3(0, 0, -0.022))).sub(par.worldToLocal(new THREE.Vector3(0, 0, 0)));
        gun.root.visible = false;
        this.gunM = gun;
        this.mesh.add(gun.root);   // placed in the right hand every step
      }
      // Every upper-body bone the code bends (lean, head look, the aim, the fingers) gets its clip pose back
      // before the next step's animation.
      const bent = new Set<THREE.Object3D>();
      model.traverse((o) => { if (UPPER_BODY.test(o.name) || /_(Thigh|Calf|Foot)$/.test(o.name)) bent.add(o); });
      for (const s of ['L', 'R']) {
        for (const [k, n] of [['T', 'Thigh'], ['C', 'Calf'], ['Foot', 'Foot'], ['U', 'UpperArm'], ['F', 'Forearm'], ['H', 'Hand']]) this.legs[s + k] = model.getObjectByName(`Bip01_${s}_${n}`);
      }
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
  ride() { this.active = false; this.body.setEnabled(false); this.mesh.visible = true; this.poseOk = false; this.blow = -1; this.comboGrace = 0; this.aimingNow = false; this.aimW = 0; if (this.gunM) this.gunM.root.visible = false; }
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
    this.jumpShape(dt);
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
    this.updateWeapon(dt);
    V.p1.copy(this.mesh.position); V.f1 = this.facing; V.x1 = this.mesh.rotation.x; V.z1 = this.mesh.rotation.z;
  }

  // ---- Jumps (GTA-style), shaped on top of the base pose ----
  private legs: Record<string, THREE.Object3D | undefined> = {};
  private jumpW = 0;
  private landW = 0;
  private leadLeg: 'L' | 'R' | null = null;
  /**
   * Standing hop: knees tucked, arms up and forward, elbows bent. Running leap: the trailing leg swings through
   * into a tuck while the leading one reaches. Both ease out on the way down so the legs reach for the ground;
   * a light landing takes the weight in the knees (the body drops a few cm).
   */
  private jumpShape(dt: number) {
    const L = this.loco;
    if (!L || !this.model) return;
    const air = L.state === 'air' && (L.airPhase === 'hop' || L.airPhase === 'leap');
    const leap = air && L.airPhase === 'leap';
    const want = air ? Math.min(1, L.t / 0.1) : 0;
    this.jumpW += (want - this.jumpW) * Math.min(1, dt * 18);
    // 1 on the way up and at the top, easing to 0 as the fall speeds up: the legs gather for the landing
    const rise = this.vy > 0 ? 1 : Math.max(0, 1 + this.vy / 4);
    const land = L.state === 'land' && !L.landClip ? Math.sin(Math.PI * Math.min(1, L.t / 0.28)) : 0;
    this.landW += (land - this.landW) * Math.min(1, dt * 25);
    const w = this.jumpW, k = this.landW;
    this.model.position.y = -0.05 * k;
    if (w < 0.01 && k < 0.01) return;
    this.mesh.updateMatrixWorld(true);
    const F = new THREE.Vector3(Math.sin(this.facing), 0, Math.cos(this.facing)), Y = new THREE.Vector3(0, 1, 0), R = F.clone().cross(Y);
    // a bone's direction (to its child) in the body's side view: 0 = straight down, + = forward
    const ang = (b: THREE.Object3D, c: THREE.Object3D) => { const v = c.getWorldPosition(new THREE.Vector3()).sub(b.getWorldPosition(new THREE.Vector3())); return Math.atan2(v.dot(F), -v.dot(Y)); };
    const swing = (b: THREE.Object3D | undefined, c: THREE.Object3D | undefined, to: (a: number) => number, ww: number) => { if (b && c) { const a = ang(b, c); rotW(b, R, (to(a) - a) * ww); } };
    const B = this.legs;
    if (w > 0.01) {
      // the leading leg is latched at take-off (the one the run cycle had in front)
      if (!this.leadLeg) this.leadLeg = B.LT && B.LC && B.RT && B.RC && ang(B.LT, B.LC) < ang(B.RT, B.RC) ? 'R' : 'L';
      const mix = THREE.MathUtils.lerp;
      for (const s of ['L', 'R']) {
        const front = s === this.leadLeg;
        // radians from straight down (+ = forward); knee = bend of the shin behind the thigh
        const thigh = leap ? (front ? mix(0.45, 1.25, rise) : mix(0.15, -0.3, rise)) : mix(0.3, 0.85, rise);
        const knee = leap ? (front ? mix(0.5, 1.45, rise) : mix(0.55, 1.3, rise)) : mix(0.45, 1.5, rise);
        swing(B[s + 'T'], B[s + 'C'], () => thigh, w);
        if (B[s + 'T'] && B[s + 'C']) swing(B[s + 'C'], B[s + 'Foot'], () => ang(B[s + 'T']!, B[s + 'C']!) - knee, w);
        // arms: a hop lifts both forward; a leap swings them against the legs (the lead leg's arm goes back)
        const arm = leap ? (front ? mix(0.1, -0.45, rise) : mix(0.35, 0.85, rise)) : mix(0.3, 0.5, rise);
        const elbow = leap ? (front ? 0.55 : 1.1) : 1.15;
        swing(B[s + 'U'], B[s + 'F'], () => arm, w * 0.85);
        if (B[s + 'U'] && B[s + 'F']) swing(B[s + 'F'], B[s + 'H'], () => ang(B[s + 'U']!, B[s + 'F']!) + elbow, w * 0.8);
      }
    } else this.leadLeg = null;
    if (k > 0.01) for (const s of ['L', 'R']) {
      swing(B[s + 'T'], B[s + 'C'], () => 0.32, k);
      if (B[s + 'T'] && B[s + 'C']) swing(B[s + 'C'], B[s + 'Foot'], () => ang(B[s + 'T']!, B[s + 'C']!) - 0.64, k);
    }
  }

  // ---- Weapons (Tab wheel). The pistol (suppressed): hold right mouse to aim over the shoulder (one-handed, IK on
  // the right arm), left mouse fires (from the hip the arm comes up first); otherwise it's carried in the right hand. ----
  weapon: WeaponId = 'pistol';
  /** Rounds in the magazine. */
  ammo = PISTOL.clip;
  aimingNow = false;
  /** The suppressor is on: a quiet shot and a small flash, only people close by hear it. X screws it off / on. */
  suppressed = true;
  /** A reload started (the game plays its sound). */
  onReload?: () => void;
  /** The suppressor went on / came off. */
  onCan?: (on: boolean) => void;
  private aimYaw = 0;
  private aimHeld = false;
  private aimDir = new THREE.Vector3(0, 0, 1);
  private aimPoint = new THREE.Vector3();
  private aimW = 0;
  private hipT = 0;
  private trigger = 0;
  private cool = 0;
  private reloadT = 0;
  private autoReload = 0;
  private recoil = 0;
  private slideT = 0;
  private ik: Arms | null = null;
  private gunM: GunModel | null = null;
  private slideKick = new THREE.Vector3();

  get reloading() { return this.reloadT > 0; }
  /** Pick a weapon (from the wheel). */
  setWeapon(w: WeaponId) {
    if (w === this.weapon) return;
    this.weapon = w; this.reloadT = 0; this.autoReload = 0; this.trigger = 0; this.hipT = 0; this.aimingNow = false;
    if (w === 'pistol' && this.ammo <= 0) this.autoReload = 0.4;
  }
  /** Every frame: right mouse held, the camera's direction and the point under the aim dot. */
  aim(held: boolean, dir: THREE.Vector3, point: THREE.Vector3) {
    const armed = this.active && this.weapon === 'pistol' && !!this.gunM && !!this.ik;
    this.aimHeld = armed && held;
    this.aimingNow = this.aimHeld || (armed && this.hipT > 0);
    this.aimDir.copy(dir).normalize(); this.aimPoint.copy(point);
    this.aimYaw = Math.atan2(dir.x, dir.z);
  }
  /** Left click with the pistol: fires as soon as the arms are up (from the hip they come up first). */
  pull() {
    if (!this.active || this.weapon !== 'pistol' || !this.gunM || !this.ik) return;
    this.trigger = 0.35;
    if (!this.aimHeld) { this.hipT = 1.1; this.aimingNow = true; }
  }
  /** Called each frame after the body moved: the shot when one is due ('dry': empty, a reload starts). */
  takeShot(): { from: THREE.Vector3; dir: THREE.Vector3 } | 'dry' | null {
    if (this.trigger <= 0 || !this.gunM || this.reloadT > 0 || this.cool > 0 || this.aimW < 0.75) return null;
    this.trigger = 0;
    if (this.ammo <= 0) { this.startReload(); return 'dry'; }
    this.ammo--; this.cool = PISTOL.interval; this.recoil = 1; this.slideT = 0.08;
    if (!this.aimHeld) this.hipT = 1.1;
    if (this.ammo === 0) this.autoReload = 0.3;
    const g = this.gunM.root;
    g.updateMatrixWorld(true);
    const from = g.localToWorld((this.suppressed ? this.gunM.muzzle : this.gunM.muzzleBare).clone());
    const dir = this.aimPoint.clone().sub(from);
    if (dir.lengthSq() < 0.25) dir.copy(this.aimDir);
    return { from, dir: dir.normalize() };
  }
  /** The gun in the world: its right, up and forward axes and the ejection port (for the casing). */
  gunAxes(): { right: THREE.Vector3; up: THREE.Vector3; fwd: THREE.Vector3; port: THREE.Vector3 } | null {
    const gm = this.gunM;
    if (!gm) return null;
    gm.root.updateMatrixWorld(true);
    const q = gm.root.getWorldQuaternion(new THREE.Quaternion());
    return { right: new THREE.Vector3(-1, 0, 0).applyQuaternion(q), up: new THREE.Vector3(0, 1, 0).applyQuaternion(q), fwd: new THREE.Vector3(0, 0, 1).applyQuaternion(q), port: gm.root.localToWorld(gm.port.clone()) };
  }
  startReload() {
    if (this.reloadT > 0 || this.ammo >= PISTOL.clip || this.weapon !== 'pistol') return;
    this.reloadT = PISTOL.reload; this.autoReload = 0; this.onReload?.();
  }
  /** X: the suppressor off / back on. */
  toggleSuppressor() {
    if (!this.active || this.weapon !== 'pistol' || !this.gunM || this.reloadT > 0) return;
    this.suppressed = !this.suppressed;
    this.gunM.can.visible = this.suppressed;
    this.onCan?.(this.suppressed);
  }
  /** Timers, then the arms (aim pose blended in), the fingers round the grip, the gun in the right hand. */
  private updateWeapon(dt: number) {
    if (this.cool > 0) this.cool -= dt;
    if (this.trigger > 0) this.trigger -= dt;
    if (this.hipT > 0) this.hipT -= dt;
    if (this.autoReload > 0 && (this.autoReload -= dt) <= 0) this.startReload();
    if (this.reloadT > 0 && (this.reloadT -= dt) <= 0) { this.reloadT = 0; this.ammo = PISTOL.clip; }
    this.recoil *= Math.exp(-dt * 13);
    if (this.slideT > 0) this.slideT -= dt;
    const gm = this.gunM, ik = this.ik, armed = this.active && this.weapon === 'pistol';
    if (gm) gm.root.visible = armed && !!ik;
    this.aimW += ((this.aimingNow && armed ? 1 : 0) - this.aimW) * Math.min(1, dt * 15);
    if (!armed || !gm || !ik || !this.model) return;
    this.mesh.updateMatrixWorld(true);
    this.leftW = 0;
    if (this.aimW > 0.005) this.raiseArms(ik, this.aimW);
    curlFingers(ik.R, 1);
    if (this.leftW > 0.005) curlFingers(ik.L, this.leftW);
    this.placeGun(gm, ik);
  }
  /** How far the left hand is up at the gun this frame (only to change the magazine). */
  private leftW = 0;
  /**
   * The one-handed aim: chest and head take part of the pitch; the right arm reaches straight out from the shoulder,
   * the gun at chin height a little in toward the middle, the bore on the aim point; the left arm stays down.
   * Recoil flips the muzzle up and brings the hand back; a reload pulls the gun in, muzzle up, and only then the left
   * hand comes up to the magazine well and goes back down.
   */
  private raiseArms(ik: Arms, w: number) {
    const up = new THREE.Vector3(0, 1, 0);
    const fwd = this.aimDir.clone();
    const flat = new THREE.Vector3(fwd.x, 0, fwd.z).normalize(), right = new THREE.Vector3(-flat.z, 0, flat.x);
    const pitch = Math.asin(THREE.MathUtils.clamp(fwd.y, -0.95, 0.95));
    for (const b of ik.spine) rotW(b, right, pitch * 0.2 * w);
    if (ik.head) rotW(ik.head, right, pitch * 0.25 * w);
    const SR = ik.R.up.getWorldPosition(new THREE.Vector3());
    const base = SR.clone().addScaledVector(up, 0.1).addScaledVector(right, -0.05);
    const reach = 0.95 * (ik.R.a + ik.R.b) + 0.07;
    const D = base.clone().sub(SR), dd = D.dot(fwd);
    let r = -dd + Math.sqrt(Math.max(0, dd * dd - D.lengthSq() + reach * reach));
    let G = this.aimPoint.clone().sub(base.clone().addScaledVector(fwd, r));
    if (G.lengthSq() < 1) G.copy(fwd);
    G.normalize();
    const rel = this.reloadT > 0 ? 1 - this.reloadT / PISTOL.reload : -1;
    let ld = 0;
    if (rel >= 0) {
      ld = Math.sin(Math.min(1, rel / 0.18, (1 - rel) / 0.15) * Math.PI / 2);
      r = THREE.MathUtils.lerp(r, 0.3, ld);
      G = G.multiplyScalar(1 - ld * 0.5).addScaledVector(up, ld * 0.75).addScaledVector(right, -ld * 0.35).normalize();
    }
    const P = base.clone().addScaledVector(fwd, r).addScaledVector(up, -0.06 * ld);
    const rc = this.recoil;
    G.addScaledVector(up, 0.3 * rc).normalize();
    P.addScaledVector(up, 0.022 * rc).addScaledVector(G, -0.04 * rc);
    const Yg = up.clone().addScaledVector(G, -up.dot(G)).normalize(), Rg = G.clone().cross(Yg);
    // right hand from the gun
    const F = G.clone().multiplyScalar(Math.cos(GRIP_A)).addScaledVector(Yg, -Math.sin(GRIP_A));
    const U = G.clone().multiplyScalar(Math.sin(GRIP_A)).addScaledVector(Yg, Math.cos(GRIP_A));
    const N = U.clone().cross(F);
    const wristR = P.clone().addScaledVector(F, -GRIP.f).addScaledVector(N, -GRIP.n).addScaledVector(U, -GRIP.u);
    const poleR = right.clone().multiplyScalar(0.8).addScaledVector(up, -1).addScaledVector(fwd, -0.3);
    const legs: [Arm, THREE.Vector3, THREE.Vector3, THREE.Vector3, THREE.Vector3, number][] = [[ik.R, wristR, poleR, F, U, w]];
    // left hand, reload only: palm under the grip at the magazine well, then back down to the side
    const kL = ld > 0 ? Math.sin(Math.max(0, Math.min(1, (rel - 0.15) / 0.25, (0.85 - rel) / 0.2)) * Math.PI / 2) : 0;
    if (kL > 0.001) {
      const UL = Yg.clone().multiplyScalar(0.85).addScaledVector(G, -0.5).normalize();
      const NL = Rg.clone().multiplyScalar(0.95).addScaledVector(Yg, 0.15);
      NL.addScaledVector(UL, -NL.dot(UL)).normalize();
      const FL = UL.clone().cross(NL);
      const well = P.clone().addScaledVector(Yg, -0.13).addScaledVector(Rg, -0.02).addScaledVector(FL, -0.055);
      const poleL = right.clone().multiplyScalar(-0.8).addScaledVector(up, -1).addScaledVector(fwd, -0.3);
      this.leftW = w * kL;
      legs.push([ik.L, well, poleL, FL, UL, this.leftW]);
    }
    for (const [arm, wrist, pole, f, u, ww] of legs) {
      const bones = [arm.up, arm.fore, arm.hand], keep = bones.map((b) => b.quaternion.clone());
      solveArm(arm, wrist, pole, handQuat(arm, f, u));
      if (ww < 0.999) { bones.forEach((b, i) => b.quaternion.copy(keep[i].slerp(b.quaternion, ww))); arm.up.updateMatrixWorld(true); }
    }
  }
  /** The gun follows the right hand (aiming or carried at the side); the slide kicks back on a shot. */
  private placeGun(gm: GunModel, ik: Arms) {
    const hq = ik.R.hand.getWorldQuaternion(new THREE.Quaternion());
    const F = ik.R.f.clone().applyQuaternion(hq), U = ik.R.u.clone().applyQuaternion(hq), N = U.clone().cross(F);
    const G = F.clone().multiplyScalar(Math.cos(GRIP_A)).addScaledVector(U, Math.sin(GRIP_A));
    const Yg = F.clone().multiplyScalar(-Math.sin(GRIP_A)).addScaledVector(U, Math.cos(GRIP_A));
    const P = ik.R.hand.getWorldPosition(new THREE.Vector3()).addScaledVector(F, GRIP.f).addScaledVector(N, GRIP.n).addScaledVector(U, GRIP.u);
    const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(Yg.clone().cross(G), Yg, G));
    gm.root.position.copy(this.mesh.worldToLocal(P));
    gm.root.quaternion.copy(this.mesh.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(q));
    if (gm.slide) gm.slide.position.copy(gm.slideRest).addScaledVector(this.slideKick, Math.max(0, this.slideT / 0.08));
  }

  /**
   * Left click: throw the combo's next blow (jab, cross, hook, then the jab again). A click while a blow is still
   * out is kept and thrown as soon as it can be, so clicking in rhythm strings the combo together.
   */
  punch(): boolean {
    const loco = this.loco;
    if (!this.active || !loco?.act.Punch || this.aimingNow || this.weapon !== 'fists') return false;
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
  /** Set by the game each frame: aiming a gun (over-the-shoulder close-up). `aim` is the eased 0..1 blend. */
  aiming = false;
  aim = 0;
  /** Recoil on the view: kicked up (and a little sideways) by a shot, settles back. */
  private kickP = 0;
  private kickY = 0;
  constructor(private camera: THREE.PerspectiveCamera, private phys: Physics) {}

  look(dx: number, dy: number, wheel: number) {
    const s = 0.0022 * (1 - 0.45 * this.aim);   // finer while aiming
    this.yaw -= dx * s;
    this.pitch = THREE.MathUtils.clamp(this.pitch - dy * s, -0.9, 1.2);
    if (!this.aiming) this.dist = THREE.MathUtils.clamp(this.dist + wheel * 0.4, 1.8, 9);
  }
  kick(up: number, side: number) { this.kickP += up; this.kickY += side; }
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
    this.aim += ((this.aiming ? 1 : 0) - this.aim) * Math.min(1, dt * 11);
    const e = this.aim * this.aim * (3 - 2 * this.aim);
    // the shot's kick goes into the view for real (you pull it back down), the sideways part settles
    if (this.kickP) { const s = this.kickP * Math.min(1, dt * 14); this.pitch = THREE.MathUtils.clamp(this.pitch + s, -0.9, 1.2); this.kickP -= s; }
    if (this.kickY) { const s = this.kickY * Math.min(1, dt * 14); this.yaw += s; this.kickY -= s; }
    const dir = this.dir();
    // Aiming: a close over-the-shoulder framing: the camera at head height ~0.85 m behind, just right of the
    // head, the player filling the lower-left (head ~30% from the left), the crosshair past the shoulder.
    const right = new THREE.Vector3(Math.cos(this.yaw), 0, -Math.sin(this.yaw));
    const up = new THREE.Vector3(0, 1, 0);
    let side = 0.3 * e;
    const pivot = target.clone().addScaledVector(right, side).addScaledVector(up, 0.04 * e);
    if (side > 0.01) {
      // only a wall really at the shoulder pulls the view in toward the head (the camera keeps 12 cm off it)
      const sh = this.phys.world.castRay(new this.phys.R.Ray(target, right), side + 0.12, true, undefined, undefined, undefined, undefined, (c) => c.parent() === null);
      if (sh) { side = Math.max(0, sh.timeOfImpact - 0.12); pivot.copy(target).addScaledVector(right, side).addScaledVector(up, 0.04 * e); }
    }
    // The pivot glides after the body (starting, stopping and A-D turns don't jerk the view) but carries the
    // body's own smoothed walking velocity, so a steady strafe has no lag: the player stays where the framing
    // puts him (left of the crosshair) whichever way he walks. The view direction always stays exactly the
    // mouse's, so the crosshair never drifts. Snaps on teleports.
    if (dt > 0 && this.pivOk) {
      const vx = (target.x - this.tPrev.x) / dt, vz = (target.z - this.tPrev.z) / dt;
      if (vx * vx + vz * vz < 900) { const a = 1 - Math.exp(-dt * 14); this.vS.x += (vx - this.vS.x) * a; this.vS.z += (vz - this.vS.z) * a; }
      else this.vS.set(0, 0, 0);
    }
    this.tPrev.copy(target);
    const kp = 1 - Math.exp(-Math.max(dt, 0) * THREE.MathUtils.lerp(26, 10, e));
    if (!this.pivOk || !(this.piv.distanceToSquared(pivot) < 9)) { this.piv.copy(pivot); this.pivOk = true; this.vS.set(0, 0, 0); }
    else this.piv.addScaledVector(this.vS, Math.max(dt, 0)).lerp(pivot, kp);
    let d = THREE.MathUtils.lerp(this.dist, 0.85, e);
    const ray = new this.phys.R.Ray(this.piv, dir);
    const hit = this.phys.world.castRay(ray, d, true, undefined, undefined, undefined, undefined, (c) => c.parent() === null);
    if (hit) d = Math.max(0.45 - 0.2 * e, hit.timeOfImpact - 0.25);
    // in front of a wall at once, back out smoothly
    if (!(this.dCur > 0) || d < this.dCur) this.dCur = d;
    else this.dCur += (d - this.dCur) * (1 - Math.exp(-Math.max(dt, 0) * 9));
    this.camera.position.copy(this.piv).addScaledVector(dir, this.dCur);
    this.camera.lookAt(this.piv);
    const fov = 62 - 7 * e;   // ~55° aiming: close to the shoulder, still a wide view round the target
    if (Math.abs(this.camera.fov - fov) > 0.01) { this.camera.fov = fov; this.camera.updateProjectionMatrix(); }
  }
  private piv = new THREE.Vector3();
  private pivOk = false;
  private dCur = 0;
  private tPrev = new THREE.Vector3();
  private vS = new THREE.Vector3();
}
