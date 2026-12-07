// On-foot player: the VRSA character and movement (ported from the friend's project).
//  * Microsoft Rocketbox avatar (MIT) with a cigar in the corner of his mouth (procedural prop)
//  * third-person locomotion (src/vrsa/locomotion.js): phase-locked walk/jog/run/sprint mocap, real root-motion
//    start/stop/turn clips, Quaternius UAL jumps + jab (CC0) retargeted onto the Rocketbox skeleton
//  * Rapier kinematic character controller: steps, slopes, snapping to the LiDAR ground, coyote-time jump
//  * body lean into turns/acceleration on springs, chest and head follow-through, head turns where you look
// W walks, Shift sprints (Diogo, 3 Dec: no jog by default), Space jumps.
import * as THREE from 'three';
import type RAPIER from '@dimforge/rapier3d-compat';
import { FBXLoader } from 'three/addons/loaders/FBXLoader.js';
import type { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { gltfLoader } from '../core/gltf';
import { BVHLoader } from 'three/addons/loaders/BVHLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import type { Physics } from './physics';
import { Locomotion, prepareClips } from '../vrsa/locomotion.js';
import { retargetClips } from '../vrsa/retarget.js';
import { loadPistol, magazine, PISTOL, type GunModel, type SoundId, type WeaponId } from './weapons';
import { Ragdoll, type HitOpts } from './ragdoll';
import { GetUp } from './getup';
import { sample, sample1, win, S, twoBone, rotW as rotWK, setWorldQ, wpos, FootRest, PoseSnap, type Key } from './seqKit';
import { CAR, CAR_IN, CAR_OUT, doorPt, type CarClip } from './carEntry';
import { body0, type BallHands, type SportBody } from './sportPose';
import { WATER_LEVEL } from '../world/ground';
/** An arm's target on a ball (Player.ballHands): the wrist (world), the elbow's pole, the hand's turn, the weight, how
 *  open the fingers are. */
interface HandT { wrist: THREE.Vector3; pole: THREE.Vector3; q: THREE.Quaternion; w: number; open: number }

export interface WalkInput {
  forward: number;
  right: number;
  sprint: boolean;
  walk?: boolean;
  jump: boolean;
  /** Left Ctrl pressed this step: crouch toggles. */

  camYaw: number;
}

const BASE = '/assets/chars/rocketbox/';
// The VILA hero: Rocketbox Male_Adult_02 (MIT) reshaped and repainted in Blender (tools/hero/: uvs.py, paint.py,
// build.py). Same Bip01 skeleton, so every clip below still fits. Old avatar: { fbx: 'Male_Adult_03', tex: 'm004' }.
const AVATAR = { fbx: 'Hero_Vila', tex: 'hero' };
/** The player's body is dithered away within this many metres of the camera (0 = off): main.ts sets it while the
 *  first-person views hide the head. */
export const PLAYER_NEAR_CUT = { value: 0 };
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
/** swimming: the floating body's feet this far under the water surface; the drawn model this far above them */
const SWIM_FEET = 1.35;
/** the tallest ledge he climbs onto from the water (the quays stand ~2.9 m over it; measured from the surface) */
const SWIM_CLIMB_MAX = 3.4;
/** (measured: the swim clip's head sits 0.1 m over the root, the treading clip's 0.35: both lifted to ~0.15 m out) */
const SWIM_DRAW = [1.15, 1.42];
/** Crouch: spring rate (rad/s), how far the camera drops (m), ground speed crouched / crouched and aiming (m/s). */
const CR_K = 16, CR_CAM = 0.31, CR_SPEED = 1.05, CR_AIM_SPEED = 0.9, CR_RUN = 2.6, CR_LEAN_RUN = 0.52;
/** Crouch body: hips down / back (m); still, the left foot ahead / right foot back / each out (m), the back heel's
 *  lift (rad) about the ball of the foot (ankle to ball, m); knees out (share of forward); chest lean (rad) still /
 *  on the move / aiming. */
const CR_DROP = 0.28, CR_BACK = 0.1, CR_STAG_F = 0.1, CR_STAG_B = 0.14, CR_WIDE = 0.03, CR_HEEL = 0.38, CR_BALL = 0.13;
const CR_KNEE_OUT = 0.22, CR_LEAN = 0.34, CR_LEAN_MOVE = 0.4, CR_LEAN_AIM = 0.2;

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
  // First person (sim/cockpit.ts) hides the head by collapsing its bone, which stretches the neck's skin into a cone
  // right under the camera ("if i look back i still get this texture bug", the user 6 Dec): whatever of the body is
  // within PLAYER_NEAR_CUT m of the camera is dithered away (TAA smooths the dither).
  const nearCut = (sh: THREE.WebGLProgramParametersWithUniforms) => {
    sh.uniforms.uNearCut = PLAYER_NEAR_CUT;
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uNearCut;')
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
        if (uNearCut > 0.0) {
          float ncD = length(vViewPosition);
          float ncN = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
          if (ncD < uNearCut && smoothstep(uNearCut * 0.7, uNearCut, ncD) < ncN) discard;
        }`);
  };
  body.onBeforeCompile = nearCut;
  body.customProgramCacheKey = () => 'hero-body-nearcut-v1';
  // The hair cap is part of the head mesh (head material), so the hair is found by colour: its texels are near
  // black, skin never is. On those: rough (no wet/plastic look) and almost no sky reflection, which otherwise
  // tinted the whole cap blue-grey; a soft warm sheen keeps it reading as hair, not a flat black shape.
  head.onBeforeCompile = (sh) => {
    nearCut(sh);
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
  head.customProgramCacheKey = () => 'hero-head-hair-v3';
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
  // A tall leading man's proportions: the head a little smaller (it read big next to the reference); the same model
  // and textures, only the head bone scaled (the clips carry no scale tracks).
  model.getObjectByName('Bip01_Head')?.scale.setScalar(0.94);
  model.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(model);
  model.scale.multiplyScalar(1.83 / (box.max.y - box.min.y));   // ~1.81 m to the scalp (asked a bit taller, 3 Dec); box top is the hair, ~1.7 cm higher
  addProps(model);
  const raw: Record<string, THREE.AnimationClip> = {};
  anims.forEach((a, i) => {
    const clip = a.animations[0];
    clip.name = names[i];
    clip.tracks = clip.tracks.filter((t) => !t.name.endsWith('.scale') && !t.name.startsWith('MotionExtractionHelper') && !t.name.startsWith('Bip01_Footsteps'));
    scaleBlinks(model, clip);
    raw[clip.name] = clip;
  });
  const arms = buildArms(model);   // measured on the bind pose, before any clip touches the bones
  // an untouched copy of the rig in this bind pose, for retargets later on (the climbs): retargetClips takes its
  // target's current pose as the rest, and from here on the live model is always posed by something
  const rig = SkeletonUtils.clone(model); rig.position.set(0, 0, 0); rig.rotation.set(0, 0, 0);
  const { clips, meta } = prepareClips(model, raw, KINDS);
  model.position.set(0, 0, 0); model.rotation.set(0, 0, 0);
  let ual: Awaited<ReturnType<GLTFLoader['loadAsync']>> | null = null;
  try {
    // Quaternius Universal Animation Library (CC0, already in this repo): jumps and a jab, retargeted.
    ual = await gltfLoader().loadAsync('/assets/chars/anims.glb');
    // The standing hop: UAL's jump with the knees brought forward (it throws them out sideways) and its own hip
    // lift taken out (the physics lifts the body). Running jumps don't use these: they leap off the run cycle.
    const extra = retargetClips(ual.scene, ual.animations, model, ['Jump_Start', 'Jump_Loop', 'Jump_Land', 'Punch_Jab', 'Punch_Cross', 'Swim_Fwd_Loop', 'Swim_Idle_Loop', 'Roll'], 30, {
      root: { Jump_Start: 'jump', Jump_Loop: 'jump', Jump_Land: 'jump', Punch_Jab: 'inplace', Punch_Cross: 'inplace', Swim_Fwd_Loop: 'inplace', Swim_Idle_Loop: 'inplace', Roll: 'inplace' },
      narrow: { Jump_Start: 0.3, Jump_Loop: 0.3, Jump_Land: 0.45 },
    });
    // The combo's finisher: the cross thrown mirrored, a left power straight with the hips turning back through it
    // (the libraries' own hooks are sword-style lunges that fold the body to the ground).
    const power = retargetClips(ual.scene, ual.animations, model, ['Punch_Cross'], 30, { root: { Punch_Cross: 'inplace' }, mirror: { Punch_Cross: true } });
    if (power.Punch_Cross) extra.Power = power.Punch_Cross;
    // The punch combo: jab, cross, power straight.
    const rename: Record<string, string> = { Swim_Fwd_Loop: 'Swim', Swim_Idle_Loop: 'SwimIdle', Jump_Start: 'JumpStart', Jump_Loop: 'JumpLoop', Jump_Land: 'JumpLand', Punch_Jab: 'Punch', Punch_Cross: 'PunchCross' };
    for (const [k, c] of Object.entries(extra)) { c.name = rename[k] || k; clips[c.name] = c; meta[c.name] = { kind: 'static', dur: c.duration }; }
  } catch (e) { console.warn('UAL retarget failed', e); }
  return { model, clips, meta, arms, ual, rig };
}

/** The face was refitted to Diogo's reference (tools/hero/build.py): the eyes are hooded, the opening about half as tall
 *  than the Rocketbox face the mocap was made for (hooded: upper lid ~3 mm lower). The clips move the eyelid bones by fixed distances (a full blink
 *  is ~11 mm), so on the narrower eye a blink overshot and the lids crossed. Scale only the lid travel to fit. */
const LID_TRAVEL = 0.55;
function scaleBlinks(model: THREE.Object3D, clip: THREE.AnimationClip) {
  for (const t of clip.tracks) {
    const m = /^(Bip01_[LR]EyeBlink(?:Top|Bottom))\.position$/.exec(t.name);
    if (!m) continue;
    const rest = model.getObjectByName(m[1])?.position;
    if (!rest) continue;
    const r = [rest.x, rest.y, rest.z];
    for (let i = 0; i < t.values.length; i++) t.values[i] = r[i % 3] + (t.values[i] - r[i % 3]) * LID_TRAVEL;
  }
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
  // Width by height (h: 0 at the hip joints, 1 at the neck): thighs untouched, hips a touch in, the waist a little
  // narrower and the torso kept at that width straight up (no fanning out under the chest), only the lats standing
  // out a little under the armpits, on the back and the sides (never the front); back to the original toward the
  // neck (the collarbones carry the shoulders from there).
  const HIP = 0.985, WAIST = 0.975, LATS = 0.055;
  for (let i = 0; i < pos.count; i++) {
    let w = 0;
    for (let k = 0; k < 4; k++) if (torso.has(si.getComponent(i, k))) w += sw.getComponent(i, k);
    v.fromBufferAttribute(pos, i).applyMatrix4(B);
    let moved = false;
    if (w > 0) {
      d.copy(v).sub(pel);
      const h = d.dot(up) / T, x = d.dot(lat), z = d.dot(fwd);
      const back = 0.5 - 0.5 * Math.tanh((z - 0.03 * T) / (0.04 * T));   // 1 on the back and the sides, 0 on the chest
      const sx = 1 + (HIP - 1) * ss(h, -0.5, -0.1) + (WAIST - HIP) * ss(h, -0.1, 0.14) + (1 - WAIST) * ss(h, 0.8, 1.02) + LATS * bell(h, 0.68, 0.1) * back;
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
 * left), each finger joint's bind rotation (straight) with which finger (0 index .. 3 little) and joint (0 base ..
 * 2 tip) it is, and the thumb's bones (base to tip).
 */
interface Arm {
  up: THREE.Object3D; fore: THREE.Object3D; hand: THREE.Object3D; a: number; b: number;
  f: THREE.Vector3; u: THREE.Vector3; side: 1 | -1;
  fingers: { bone: THREE.Object3D; q: THREE.Quaternion; d: number; j: number }[];
  thumb: THREE.Object3D[];
}
/** Finger curls: radians at the base, middle and tip joint of the index, middle, ring and little finger. */
type Curl = number[][];
/** The pistol grip: the index along the frame to the trigger, the other three wrapped right round the grip. */
const C_GRIP: Curl = [[0.3, 0.7, 0.4], [1.45, 1.6, 0.65], [1.5, 1.6, 0.65], [1.55, 1.55, 0.65]];
/** A clenched fist. */
const C_FIST: Curl = [[1.5, 1.75, 1.0], [1.55, 1.75, 1.0], [1.6, 1.7, 1.0], [1.65, 1.65, 1.0]];
/** The left hand round a magazine, the suppressor or the slide. */
const C_HOLD: Curl = [[1.05, 1.15, 0.5], [1.15, 1.25, 0.55], [1.2, 1.25, 0.55], [1.25, 1.2, 0.55]];
/** A relaxed hand. */
const C_REST: Curl = [[0.22, 0.32, 0.18], [0.32, 0.42, 0.22], [0.42, 0.48, 0.24], [0.52, 0.52, 0.28]];
/** Open, fingers straight (the flick off the slide). */
const C_OPEN: Curl = [[0.05, 0.08, 0.05], [0.06, 0.08, 0.05], [0.08, 0.1, 0.06], [0.1, 0.12, 0.08]];
const lerpCurl = (a: Curl, b: Curl, k: number): Curl => (k <= 0 ? a : k >= 1 ? b : a.map((r, i) => r.map((v, j) => v + (b[i][j] - v) * k)));
/** Smooth keyframes: the value at t from [time, value] pairs in order, eased between neighbours. */
function kf(t: number, keys: number[][]): number {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) {
    if (t <= keys[i][0]) { const [t0, v0] = keys[i - 1], [t1, v1] = keys[i]; return v0 + (v1 - v0) * THREE.MathUtils.smoothstep(t, t0, t1); }
  }
  return keys[keys.length - 1][1];
}
/** 0 -> 1 -> 0: up over [a, b], down over [b, c]. */
const bump = (t: number, a: number, b: number, c: number) => THREE.MathUtils.smoothstep(t, a, b) * (1 - THREE.MathUtils.smoothstep(t, b, c));
/**
 * The reload (seconds from R): the gun comes up in front of the chest, muzzle up, canted toward the left hand; the
 * empty magazine is flicked out of the grip (release); the left hand takes a fresh one off the belt (grab), brings
 * it up under the grip and slaps it home (seat); goes over the top, racks the slide back hard and lets it fly
 * (slam); the gun turns flat on its side for a beat (flat) and goes back down.
 */
const RL = { up: 0.24, release: 0.3, grab: 0.5, under: 0.84, seat: 1.0, over: 1.14, pull: 1.26, slam: 1.4, flat: 1.58, end: 2.1 };
/** The suppressor's three turns, on the recording's three twists (it starts with the move). */
const TURNS = [0.78, 1.18, 1.6];
/** Suppressor off: gun up, the left hand on the can, three turns, pulled off the barrel, put away at the belt. */
const CN = { up: 0.3, grip: 0.58, pull: 1.66, off: 1.8, stow: 2.08, end: 2.45 };
/** Suppressor on: taken off the belt, brought to the muzzle, slid on, three turns (seated), hand away. */
const CO = { up: 0.3, take: 0.26, at: 0.52, on: 0.66, seated: 1.64, away: 1.72, end: 2.35 };
const ACT_END = { reload: RL.end, canOff: CN.end, canOn: CO.end } as const;
type ActKind = keyof typeof ACT_END;
/**
 * A drag on the cigar (seconds): the free hand comes up to it (at), takes it (grip), he draws on it (the lit end
 * glows) and takes it away from the lips (away0..away1), blows the smoke out (blow0..blow1), brings it back
 * (back0..back1), lets go of it in the corner of the mouth (let) and the hand goes back down (end).
 */
const PF = { at: 0.55, grip: 0.6, away0: 1.08, away1: 1.42, blow0: 1.38, blow1: 2.35, back0: 2.45, back1: 2.88, let: 2.94, end: 3.62 };
/** Holding a cigar: index and middle loosely bent round it (it sits between them), ring and little finger in. */
/** Throwing the cigar away (seconds): the hand at the lips (at), takes it (grip), out to the side below the chin
 *  (away0..away1), the fingers open and it drops (let), the arm back down (end). */
const CD = { at: 0.5, grip: 0.55, away0: 0.8, away1: 1.1, let: 1.18, end: 1.7 };
/** Lighting a new one: the hand at the trouser pocket (pocket), the cigar between the fingers (take), at the lips
 *  (lips), lets go (let), a draw on it (to draw1), the smoke blown out (blow0..blow1). */
const CL = { pocket: 0.36, take: 0.46, lips: 1.0, let: 1.08, draw1: 1.55, blow0: 1.62, blow1: 2.3, end: 2.35 };
const C_CIG: Curl =[[0.42, 0.55, 0.3], [0.48, 0.6, 0.32], [1.05, 1.15, 0.6], [1.15, 1.15, 0.6]];
interface Arms { R: Arm; L: Arm; spine: THREE.Object3D[]; head: THREE.Object3D | null }

function buildArms(model: THREE.Object3D): Arms | null {
  model.updateMatrixWorld(true);
  const B = (n: string) => model.getObjectByName(n);
  const wp = (n: string) => B(n)!.getWorldPosition(new THREE.Vector3());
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
      if (b) fingers.push({ bone: b, q: b.quaternion.clone(), d: k - 1, j: n });
    });
    const thumb = ['', '1', '2'].map((j) => B(`Bip01_${s}_Finger0${j}`)).filter((b): b is THREE.Object3D => !!b);
    return {
      up, fore, hand, a: wp(`Bip01_${s}_UpperArm`).distanceTo(wp(`Bip01_${s}_Forearm`)), b: wp(`Bip01_${s}_Forearm`).distanceTo(h),
      f: f.applyQuaternion(qi), u: u.applyQuaternion(qi), side: s === 'R' ? 1 : -1, fingers, thumb,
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
/** Two-bone leg IK: the ankle to `tgt` (world), the knee kept in the plane it bends in (`fwd` if the leg is
 *  straight). Turns the thigh and calf only; the foot's own turn is the caller's. */
function legIK(T: THREE.Object3D, C: THREE.Object3D, Fo: THREE.Object3D, tgt: THREE.Vector3, fwd: THREE.Vector3) {
  const A = T.getWorldPosition(new THREE.Vector3()), B = C.getWorldPosition(new THREE.Vector3()), F = Fo.getWorldPosition(new THREE.Vector3());
  const l1 = A.distanceTo(B), l2 = B.distanceTo(F);
  const toT = tgt.clone().sub(A); const d = THREE.MathUtils.clamp(toT.length(), Math.abs(l1 - l2) + 1e-3, l1 + l2 - 1e-3); toT.normalize();
  const n = B.clone().sub(A); n.addScaledVector(toT, -n.dot(toT));
  if (n.lengthSq() < 1e-6) n.copy(fwd); n.normalize();
  const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d), hh = Math.sqrt(Math.max(0, l1 * l1 - a * a));
  const K = A.clone().addScaledVector(toT, a).addScaledVector(n, hh);
  aimBone(T, B.clone().sub(A), K.clone().sub(A));
  const B2 = C.getWorldPosition(new THREE.Vector3()), F2 = Fo.getWorldPosition(new THREE.Vector3());
  aimBone(C, F2.sub(B2), A.clone().addScaledVector(toT, d).sub(B2));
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
/** Close the fingers (`c`): from straight, each joint bends toward the palm about the knuckle line; w blends it
 *  over the animated pose. */
function curlFingers(arm: Arm, w: number, c: Curl) {
  const U = arm.u.clone().applyQuaternion(arm.hand.getWorldQuaternion(new THREE.Quaternion()));
  for (const f of arm.fingers) {
    const keep = f.bone.quaternion.clone();
    f.bone.quaternion.copy(f.q);
    rotW(f.bone, U, c[f.d][f.j] * arm.side);
    if (w < 0.999) { f.bone.quaternion.copy(keep.slerp(f.bone.quaternion, w)); f.bone.updateMatrixWorld(true); }
  }
}
/** Lay the thumb along two points (world): its base bone toward the first, the next one toward the second. */
function aimThumb(arm: Arm, w: number, p1: THREE.Vector3, p2: THREE.Vector3) {
  const [t0, t1, t2] = arm.thumb;
  if (!t0 || !t1 || w <= 0.005) return;
  const keep = arm.thumb.map((b) => b.quaternion.clone());
  const P = (o: THREE.Object3D) => o.getWorldPosition(new THREE.Vector3());
  aimBone(t0, P(t1).sub(P(t0)), p1.clone().sub(P(t0)));
  if (t2) aimBone(t1, P(t2).sub(P(t1)), p2.clone().sub(P(t1)));
  if (w < 0.999) arm.thumb.forEach((b, i) => { b.quaternion.copy(keep[i].slerp(b.quaternion, w)); b.updateMatrixWorld(true); });
}
/** The arm to a wrist position and hand turn (world), blended over the animated pose by w. */
function reachArm(arm: Arm, wrist: THREE.Vector3, pole: THREE.Vector3, q: THREE.Quaternion, w: number) {
  if (w <= 0.001) return;
  const bones = [arm.up, arm.fore, arm.hand], keep = bones.map((b) => b.quaternion.clone());
  solveArm(arm, wrist, pole, q);
  if (w < 0.999) { bones.forEach((b, i) => b.quaternion.copy(keep[i].slerp(b.quaternion, w))); arm.up.updateMatrixWorld(true); }
}
/** The pistol in the right hand: bore tilted GRIP_A above the hand's long axis, grip GRIP (m) into the palm. */
const GRIP_A = 0.3;
/** Draw / holster time (s) and the point of it where the hand is on the holster (the gun shows / hides). */
const DRAW_TIME = 0.3, DRAW_SHOW = 0.4;
const GRIP = { f: 0.06, n: 0.03, u: 0.0 };
/** The aimed gun (raiseArms): its grip above the shoulders' midpoint (m, up and to the right, across the aim) and the
 *  gun arm's reach (share of its length: soft elbow). */
const HOLD = { up: 0.12, right: 0.06, reach: 0.95 };
/** The support hand on the grip (m, gun frame: to its left, down, forward), its long axis (forward, down, across to
 *  the right), the thumb side's lean forward, and the palm-to-wrist distance. The palm on the grip's lower left side
 *  with the knuckles at its front edge, so the fingers wrap round the front over the gun hand's (it sat level with
 *  the right wrist: the curled fingers went into the grip and the hand read as twisted and empty). */
const SUPPORT = { left: 0.04, down: -0.04, fwd: 0.03, fG: 0.85, fY: 0.5, fX: 0.1, uG: 0.5, wrist: 0.075 };
/** The support thumb's two aim points on the gun (gun frame: x its left, y up, z the muzzle). */
const SUPPORT_THUMB = [0.03, -0.006, 0.0, 0.03, -0.002, 0.045];
/** The support hand's fingers: wrapped over the gun hand's fingers. */
const C_SUPPORT: Curl = [[0.9, 1.0, 0.45], [1.0, 1.1, 0.5], [1.05, 1.1, 0.5], [1.1, 1.1, 0.5]];
/**
 * The punch combo. Each click throws the next blow; a click while one is still out is kept and thrown as soon as the
 * fist is back far enough (`chain`, seconds into the clip). `hit`: when the fist lands (measured on the clips: the
 * moment it is furthest out). `end`: back to standing when no click follows. `push`: how hard it sends someone
 * back; the third knocks them down, the jab and cross only rock them.
 */
interface Blow { clip: string; hit: number; chain: number; end: number; push: number; knock: boolean; aim: 'head' | 'body'; stop: number;
  /** the clip's own speed (1 = as captured); `range`: thrown from close in, or a lunge that covers ground (freeflow
   *  picks by distance); `kick` (the freeflow brings kicks in as the combo grows) */
  speed?: number; range?: 'close' | 'lunge'; kick?: boolean;
  /** where and when it connects (measured on the clip at load, game seconds / metres): the fighter steps to `reach`
   *  and turns by `lat` so this limb lands on the man; a combo has one per blow in it */
  hits?: FightContact[] }
/** A blow's contact: when (s), which bone strikes, and where that bone is then, from the fighter's own spot (m):
 *  `reach` ahead, `lat` to his right, `y` over the ground. */
export interface FightContact { t: number; limb: string; reach: number; lat: number; y: number }
// `aim`: where it lands (the jab snaps the head back, the cross digs into the body and doubles them over);
// `stop`: hit-stop on contact, seconds (heavier blow, longer freeze)
const COMBO: Blow[] = [
  { clip: 'Punch', hit: 0.2, chain: 0.32, end: 0.55, push: 3, knock: false, aim: 'head', stop: 0.07 },        // left jab
  { clip: 'PunchCross', hit: 0.27, chain: 0.4, end: 0.68, push: 4, knock: false, aim: 'body', stop: 0.1 },   // right cross
  { clip: 'Power', hit: 0.27, chain: 0.5, end: 0.75, push: 7, knock: true, aim: 'head', stop: 0.15 },        // left power straight
];
/** Lock-on: a target this far away is stepped in on during the wind-up, to land at about PUNCH_RANGE (a blow with
 *  measured contacts steps to its own reach, CONTACT_DEPTH into him: the fist meets his face, not the air before it). */
const LOCK_RANGE = 3.2, PUNCH_RANGE = 0.95, CONTACT_DEPTH = 0.06, CONTACT_DEPTH_BODY = 0.12, MIN_GAP = 0.62;
/**
 * The freeflow moves (Batman Arkham x GTA, Diogo 7 Dec): real fight mocap, Ubisoft LaFAN1 fight1 / fightAndSports1
 * takes (CC BY-NC-ND, Diogo's call; credited in README), found by tools/bvh-strikes.mjs, cut by tools/bvh-cut.mjs to
 * public/assets/chars/lafan/fight_*.bvh: 0.45 s before the hit to 0.55 s after. Played a little faster than captured.
 * Added to COMBO once loaded (late, with the climbs).
 */
/** `hitT`: when the blow lands in the clip (s; the cuts put it at 0.45; < 0 = found: the striking hand / foot furthest
 *  out); `tail`: how long after the hit the move runs before the guard takes over (s, default to the clip's ~1 s). */
type FightMove = { file: string; speed: number; push: number; knock: boolean; aim: 'head' | 'body'; stop: number; range: 'close' | 'lunge'; kick?: boolean; zUp?: boolean; hitT?: number; tail?: number;
  /** the striking part (default hands, feet for a kick; the knee strike lands with the knee), how many blows the clip
   *  throws (a 1-2 is 2), and for a library clip how long before the first blow it starts (s) */
  limb?: 'hands' | 'feet' | 'knees'; count?: number; lead?: number };
// Diogo's picks (7 Dec, from the move reel, tools/fight-reel.mjs): the overhand, hook, uppercut, roundhouse, lunging
// cross and body shot dropped ("bad animation, not how it is in real life"); the lead hook to the body and the teep
// added. The jab / cross / power straight above stay.
const FIGHT_MOVES: FightMove[] = [
  { file: 'knee', speed: 1.35, push: 6, knock: false, aim: 'body', stop: 0.12, range: 'close', kick: true },
  { file: 'bodyhook', speed: 1.35, push: 5, knock: false, aim: 'body', stop: 0.1, range: 'close' },
  { file: 'frontkick', speed: 1.3, push: 9, knock: false, aim: 'body', stop: 0.12, range: 'lunge', kick: true },
  { file: 'teep', speed: 1.3, push: 9, knock: false, aim: 'body', stop: 0.12, range: 'lunge', kick: true },
  { file: 'highkick', speed: 1.25, push: 8, knock: true, aim: 'head', stop: 0.16, range: 'lunge', kick: true },
];
/**
 * Diogo's picks from the free Motifect Combat Motion Pack (round 3 of the move reel, 7 Dec: "these are good for now").
 * Baked by tools/fight-bake.mjs (retargeted onto our rig, fitted, cut to the strike, contacts measured) into
 * public/assets/chars/fight_pack.json: the pack's raw files stay out of the repo (its licence: no redistributing them).
 * `src`: the clip in the pack. The game loads the bake; the bake tool reads these.
 */
export const PACK_MOVES: (FightMove & { src: string })[] = [
  { src: 'jab_right', file: 'mf_jab', speed: 1.1, push: 4, knock: false, aim: 'head', stop: 0.08, range: 'close', hitT: -1, lead: 0.4, tail: 0.55 },
  { src: 'cross_left', file: 'mf_cross_l', speed: 1.1, push: 5, knock: false, aim: 'head', stop: 0.1, range: 'close', hitT: -1, lead: 0.4, tail: 0.55 },
  { src: 'cross_right', file: 'mf_cross_r', speed: 1.1, push: 5, knock: false, aim: 'head', stop: 0.1, range: 'close', hitT: -1, lead: 0.4, tail: 0.55 },
  { src: 'uppercut_left', file: 'mf_upper_l', speed: 1.1, push: 6, knock: false, aim: 'head', stop: 0.12, range: 'close', hitT: -1, lead: 0.4, tail: 0.6 },
  { src: 'uppercut_right', file: 'mf_upper_r', speed: 1.1, push: 6, knock: false, aim: 'head', stop: 0.12, range: 'close', hitT: -1, lead: 0.4, tail: 0.6 },
  { src: 'combo_jab_cross', file: 'mf_onetwo', speed: 1.1, push: 5, knock: false, aim: 'head', stop: 0.1, range: 'close', hitT: -1, count: 2, lead: 0.4, tail: 0.6 },
  { src: 'knee_strike', file: 'mf_knee', speed: 1.1, push: 6, knock: false, aim: 'body', stop: 0.12, range: 'close', kick: true, limb: 'knees', hitT: -1, lead: 0.5, tail: 0.6 },
  { src: 'side_kick_right', file: 'mf_sidekick', speed: 1.1, push: 9, knock: false, aim: 'body', stop: 0.14, range: 'lunge', kick: true, hitT: -1, lead: 0.55, tail: 0.7 },
  { src: 'jump_kick', file: 'mf_jumpkick', speed: 1.1, push: 8, knock: true, aim: 'body', stop: 0.16, range: 'lunge', kick: true, hitT: -1, lead: 0.8, tail: 0.7 },
];
/**
 * A fight clip fitted to our character: the mocap keeps where the fighter stood in the capture room (4-6 m off), how
 * low (25-60 cm under our hips) and which way he faced, and 'inplace' kept all three: the move played metres away,
 * sunk and sideways (QA 7 Dec: "the player model jumps ~15 m away"). Measured on a copy of the bind-pose rig: the root
 * pinned to its rest spot, the whole move turned so the guard (the first 0.3 s) faces forward, and lifted so the
 * planted foot (the lower quarter of the lowest foot over the move) stands on the rest pose's ground.
 */
const STRIKE_BONES = { hands: ['Bip01_L_Hand', 'Bip01_R_Hand'], feet: ['Bip01_L_Foot', 'Bip01_R_Foot'], knees: ['Bip01_L_Calf', 'Bip01_R_Calf'] };
export function fitFightClip(c: THREE.AnimationClip, rest: THREE.Object3D, kick = false, hitT = 0.45,
  opts: { limb?: 'hands' | 'feet' | 'knees'; count?: number } = {}): FightContact[] {
  const posT = c.tracks.find((t) => t.name === 'Bip01.position'), qT = c.tracks.find((t) => t.name === 'Bip01_Pelvis.quaternion');
  if (!posT || !qT) { console.warn('fight clip: no root tracks', c.name); return []; }
  // (a fresh copy of the untouched rest rig each time: the retarget leaves the shared rig posed in the last clip, and
  // measured on it each clip came out further off than the one before, 4.7 -> 16.6 m)
  const probe = SkeletonUtils.clone(rest); probe.position.set(0, 0, 0); probe.rotation.set(0, 0, 0); probe.updateMatrixWorld(true);
  const bn = (n: string) => probe.getObjectByName(n);
  const root = bn('Bip01'), pel = bn('Bip01_Pelvis');
  const feet = ['Bip01_L_Foot', 'Bip01_R_Foot', 'Bip01_L_Toe0', 'Bip01_R_Toe0'].map(bn).filter((x): x is THREE.Object3D => !!x);
  // (the striking limbs: hands for a punch, feet for a kick; an uppercut's stepping foot reached further out than
  // its fist and turned the move 88 deg off)
  const ends = STRIKE_BONES[opts.limb ?? (kick ? 'feet' : 'hands')].map(bn).filter((x): x is THREE.Object3D => !!x);
  if (!root || !pel || !feet.length || !ends.length) return [];
  const v = new THREE.Vector3(), lowFoot = () => Math.min(...feet.map((f) => f.getWorldPosition(v).y));
  const restFoot = lowFoot(), restPos = root.position.clone(), restRoot = root.getWorldPosition(new THREE.Vector3());
  // 1. pinned in place
  for (let i = 0; i < posT.values.length; i += 3) { posT.values[i] = restPos.x; posT.values[i + 2] = restPos.z; }
  const mix = new THREE.AnimationMixer(probe), a = mix.clipAction(c); a.play();
  // (a clip from a library: each blow lands where the striking limbs reach furthest from the hips, the `count`
  // highest peaks of that reach, at least 0.27 s apart, all within 75% of the best)
  let hits = [hitT];
  if (hitT < 0) {
    const curve: number[] = [];
    for (let k = 0; k / 30 <= c.duration; k++) {
      mix.setTime(k / 30); probe.updateMatrixWorld(true);
      const hp0 = pel.getWorldPosition(new THREE.Vector3());
      let r = 0; for (const e of ends) { const d = e.getWorldPosition(new THREE.Vector3()).sub(hp0); r = Math.max(r, Math.hypot(d.x, d.z)); }
      curve.push(r);
    }
    const peaks = curve.map((r, k) => k).filter((k) => k > 0 && k < curve.length - 1 && curve[k] >= curve[k - 1] && curve[k] > curve[k + 1]).sort((a, b) => curve[b] - curve[a]);
    const pick: number[] = [];
    for (const k of peaks) {
      // (a 1-2's jab reaches less far than its cross: 55% of the best counts in a combo)
      if (pick.length >= (opts.count ?? 1) || curve[k] < curve[peaks[0]] * ((opts.count ?? 1) > 1 ? 0.55 : 0.75)) break;
      if (!pick.some((j) => Math.abs(j - k) < 8)) pick.push(k);
    }
    hitT = pick.length ? pick[0] / 30 : 0.45;   // (the furthest: the clip is aimed by it)
    hits = pick.length ? pick.sort((a, b) => a - b).map((k) => k / 30) : [0.45];
  }
  // 2. the strike forward: at the hit (0.45 s in), the hand / foot furthest out from the hips points straight ahead (a
  // fighter's guard is bladed, ~35-40 deg off: squaring the guard sent the blow off to one side)
  mix.setTime(Math.min(hitT, c.duration)); probe.updateMatrixWorld(true);
  const hp = pel.getWorldPosition(new THREE.Vector3());
  let best = 0, yaw = 0;
  for (const e of ends) { const d = e.getWorldPosition(new THREE.Vector3()).sub(hp); const h = Math.hypot(d.x, d.z); if (h > best) { best = h; yaw = Math.atan2(d.x, d.z); } }
  const B = root.getWorldQuaternion(new THREE.Quaternion());
  const C = B.clone().invert().multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -yaw)).multiply(B);
  const q = new THREE.Quaternion();
  for (let i = 0; i < qT.values.length; i += 4) { q.fromArray(qT.values, i).premultiply(C).toArray(qT.values, i); }
  // 3. on the ground: the planted foot over the move at the rest pose's foot height
  const lows: number[] = [];
  for (let t = 0; t <= c.duration; t += 1 / 15) { mix.setTime(t); probe.updateMatrixWorld(true); lows.push(lowFoot()); }
  lows.sort((x, y) => x - y);
  const dy = restFoot - lows[Math.floor(lows.length * 0.25)], sc = root.parent ? root.parent.getWorldScale(new THREE.Vector3()).y : 1;
  for (let i = 1; i < posT.values.length; i += 3) posT.values[i] += dy / sc;
  // 4. the contacts: at each blow, where the striking bone is from the fighter's own spot (+z ahead, +x his right)
  const out = hits.map((t) => contactAt(mix, probe, pel, ends, restRoot, restFoot, Math.min(t, c.duration)));
  mix.stopAllAction(); mix.uncacheRoot(probe);
  return out;
}
function contactAt(mix: THREE.AnimationMixer, probe: THREE.Object3D, pel: THREE.Object3D, ends: THREE.Object3D[], restRoot: THREE.Vector3, ground: number, t: number): FightContact {
  mix.setTime(t); probe.updateMatrixWorld(true);
  const hp = pel.getWorldPosition(new THREE.Vector3());
  let best = -1, at = new THREE.Vector3(), limb = ends[0].name;
  for (const e of ends) { const p = e.getWorldPosition(new THREE.Vector3()), h = Math.hypot(p.x - hp.x, p.z - hp.z); if (h > best) { best = h; at = p; limb = e.name; } }
  return { t, limb, reach: at.z - restRoot.z, lat: at.x - restRoot.x, y: at.y - ground };
}
/** The contact of a clip that isn't fitted (the hand-animated jab / cross / power straight): measured as it plays. */
function measureContact(c: THREE.AnimationClip, rest: THREE.Object3D, t: number, limb: 'hands' | 'feet' | 'knees' = 'hands'): FightContact | null {
  const probe = SkeletonUtils.clone(rest); probe.position.set(0, 0, 0); probe.rotation.set(0, 0, 0); probe.updateMatrixWorld(true);
  const pel = probe.getObjectByName('Bip01_Pelvis'), root = probe.getObjectByName('Bip01');
  const ends = STRIKE_BONES[limb].map((n) => probe.getObjectByName(n)).filter((x): x is THREE.Object3D => !!x);
  const feet = ['Bip01_L_Foot', 'Bip01_R_Foot', 'Bip01_L_Toe0', 'Bip01_R_Toe0'].map((n) => probe.getObjectByName(n)).filter((x): x is THREE.Object3D => !!x);
  if (!pel || !root || !ends.length || !feet.length) return null;
  const ground = Math.min(...feet.map((f) => f.getWorldPosition(new THREE.Vector3()).y)), restRoot = root.getWorldPosition(new THREE.Vector3());
  const mix = new THREE.AnimationMixer(probe); mix.clipAction(c).play();
  const r = contactAt(mix, probe, pel, ends, restRoot, ground, Math.min(t, c.duration));
  mix.stopAllAction(); mix.uncacheRoot(probe);
  return r;
}
/** Freeflow: how far a strike picks a target (and dashes to it), and past what distance it dashes first. */
const FREE_RANGE = 6.5, DASH_MIN = 2.3;
/** After a combo blow ends, a click this soon carries the combo on (later: it starts again with the jab). */
const COMBO_GRACE = 0.35;
/** Crouch-walk speed (m/s); dodge length (s) and how far it carries the body (m). */
const DODGE_T = 0.35, DODGE_DIST = 0.8;
/** The evade roll (double Space in a fight): its length (s) and how far it carries him (m). */
const EVADE_T = 0.65, EVADE_DIST = 3.2;
/** The step-out (double Space): its length (s) and how far it carries him (m). */
const STEP_OUT_T = 0.4, STEP_OUT_DIST = 2.0;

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
  ash.name = 'CigarEmber';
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
/** A clip's pose at time t for the bones it turns whose names match `filter`: local quaternions by bone. */
function clipPose(model: THREE.Object3D, clip: THREE.AnimationClip, t: number, filter: RegExp) {
  const out: { bone: THREE.Object3D; q: THREE.Quaternion }[] = [];
  for (const tr of clip.tracks) {
    if (!tr.name.endsWith('.quaternion')) continue;
    const name = tr.name.slice(0, -11);
    if (!filter.test(name)) continue;
    const bone = model.getObjectByName(name);
    if (!bone) continue;
    const v = new THREE.QuaternionLinearInterpolant(tr.times, tr.values, 4, new Float32Array(4)).evaluate(Math.min(t, clip.duration));
    out.push({ bone, q: new THREE.Quaternion(v[0], v[1], v[2], v[3]).normalize() });
  }
  return out;
}

const UP = new THREE.Vector3(0, 1, 0);
/** The aim stance's bones: the clip's spine, neck, head and shoulders (the arms are put on the gun by IK). */
const STANCE_BONES = ['Bip01_Spine', 'Bip01_Spine1', 'Bip01_Spine2', 'Bip01_Neck', 'Bip01_Head', 'Bip01_L_Clavicle', 'Bip01_R_Clavicle'];
/** One aim clip, measured: the stance bones' local turns, the chest's turn and the shoulders' places on the body
 *  (the model's frame, metres from its origin, no scale), and the pitch the hands point at. */
interface StanceKey { q: Map<THREE.Object3D, THREE.Quaternion>; chest: THREE.Quaternion; SR: THREE.Vector3; SL: THREE.Vector3; pitch: number }
function measureStance(model: THREE.Object3D, clip: THREE.AnimationClip): StanceKey | null {
  const saved: [THREE.Object3D, THREE.Vector3, THREE.Quaternion][] = [];
  model.traverse((o) => saved.push([o, o.position.clone(), o.quaternion.clone()]));
  try {
    for (const tr of clip.tracks) {
      const dot = tr.name.lastIndexOf('.'), bone = model.getObjectByName(tr.name.slice(0, dot)), prop = tr.name.slice(dot + 1);
      if (!bone) continue;
      if (prop === 'quaternion') { const v = new THREE.QuaternionLinearInterpolant(tr.times, tr.values, 4, new Float32Array(4)).evaluate(0); bone.quaternion.set(v[0], v[1], v[2], v[3]).normalize(); }
      else if (prop === 'position') bone.position.fromArray(tr.values, 0);
    }
    model.updateMatrixWorld(true);
    const B = (n: string) => model.getObjectByName(n);
    const o = model.getWorldPosition(new THREE.Vector3()), mqi = model.getWorldQuaternion(new THREE.Quaternion()).invert();
    const rel = (n: string) => B(n)!.getWorldPosition(new THREE.Vector3()).sub(o).applyQuaternion(mqi);
    if (STANCE_BONES.some((n) => !B(n)) || !B('Bip01_R_UpperArm') || !B('Bip01_L_UpperArm')) return null;
    const SR = rel('Bip01_R_UpperArm'), SL = rel('Bip01_L_UpperArm');
    const d = rel('Bip01_R_Hand').add(rel('Bip01_L_Hand')).multiplyScalar(0.5).sub(SR.clone().add(SL).multiplyScalar(0.5));
    const q = new Map<THREE.Object3D, THREE.Quaternion>();
    for (const n of STANCE_BONES) q.set(B(n)!, B(n)!.quaternion.clone());
    return { q, chest: mqi.clone().multiply(B('Bip01_Spine2')!.getWorldQuaternion(new THREE.Quaternion())), SR, SL, pitch: Math.atan2(d.y, Math.hypot(d.x, d.z)) };
  } finally {
    for (const [b, p, q] of saved) { b.position.copy(p); b.quaternion.copy(q); }
    model.updateMatrixWorld(true);
  }
}

function rotW(o: THREE.Object3D, axis: THREE.Vector3, ang: number) {
  const pq = new THREE.Quaternion(); o.parent!.getWorldQuaternion(pq);
  const dq = new THREE.Quaternion().setFromAxisAngle(axis, ang);
  const wq = pq.clone().multiply(o.quaternion);
  o.quaternion.copy(pq.invert().multiply(dq.multiply(wq))); o.updateMatrixWorld(true);
}

// ---- Traversal (vault / step / mantle) data and helpers ----
type TKey = number[];
interface TravHand { side: 'L' | 'R'; at: THREE.Vector3; w: number; off: number }
interface TravK {
  dur: number; pel: TKey[]; pitch: TKey[]; roll: TKey[]; feet: Record<'L' | 'R', TKey[]>; plant: Record<'L' | 'R', number[][]>;
  tuck: Record<'L' | 'R', number[]>; side: Record<'L' | 'R', number>; hand: number[]; release: Record<'L' | 'R', number>; lead: 'L' | 'R'; exitU: number;
}
interface Trav {
  kind: 'vault' | 'step' | 'mantle' | 'climb' | 'climbOver'; t: number; S: THREE.Vector3; top: number; g: number; gE: number; F: THREE.Vector3; Rt: THREE.Vector3;
  dh: number; D: number; speed: number; started: boolean; faded: boolean; hands?: TravHand[]; K?: TravK; ta: number; p0?: THREE.Vector3;
  /** Played as a Mixamo clip (see ClimbClip) instead of the hand-keyed path. */
  clip?: ClimbClip; cf?: ClipFit;
  /** vault: how far the body is lifted so the legs clear the top (eased) */
  lift?: number;
}
/**
 * A Mixamo climb (public/assets/chars/climb.glb, Diogo's downloads, packed by tools/mixamo-pack.py), retargeted 'still':
 * the rig is posed in place and the body is moved along the clip's own hips path (rootPath from src/vrsa/retarget.js).
 */
interface ClimbClip {
  name: string; dur: number; fwd: Float32Array; up: Float32Array; feet: Float32Array; hf: Float32Array; hy: Float32Array;
  /** when the hands land on the edge (s), and where that edge is in the clip: ahead of the start hips, over the start ground */
  tc: number; eF: number; eY: number;
  /** starts on its feet (a run-in) rather than already hanging */
  ground: boolean;
  /** what lines it up with the obstacle: the hands on the edge (Mixamo climbs), the feet clearing it at their highest
   *  (vault: eF = hips over the obstacle, eY = feet clearance) or the lead foot landing on top (step: eF = that foot,
   *  eY = the platform height in the clip) */
  key?: 'hands' | 'vault' | 'step';
  /** the feet's ground level in the clip (BVH takes stand at any height); exit speed (m/s); facing offset (rad) */
  base?: number; exitV?: number; turn?: number;
  /** ends here instead of at the clip's end (s): the vault's landing, before the mocap's stumble */
  cut?: number;
}
/** How a ClimbClip is fitted to the real ledge: clip start time, lead-in, and the offsets that put its edge on ours. */
interface ClipFit { t0: number; lead: number; xs: number; ys: number; k: number; end?: number; endY?: number; endU?: number; hang?: boolean }
/** Sample a per-frame (30 fps) curve at t seconds, linearly. */
function at30(v: Float32Array, t: number) {
  const x = Math.max(0, Math.min(v.length - 1, t * 30)), i = Math.min(v.length - 2, Math.floor(x));
  return v[i] + (v[i + 1] - v[i]) * (x - i);
}
/** Where each move takes off from (m before the near face); the wrist above a flat palm. */
const PRE = { vault: 0.5, step: 0.42, mantle: 0.4, climb: 0.55, climbOver: 0.55 } as const;
const WRIST_UP = 0.04;
/** The tallest ledge he can jump up and catch (GTA V climbs about this high). */
const CLIMB_MAX = 3.4;   // (2.8 -> 3.4, Diogo 5 Dec: climbs should work on far more walls; the braced climb stretches)
/** Fingers nearly straight: a palm flat on a wall top. */
const C_FLAT: Curl = [[0.12, 0.1, 0.05], [0.12, 0.1, 0.05], [0.14, 0.1, 0.05], [0.16, 0.1, 0.05]];
const s2arm = (ik: Arms, s: 'L' | 'R') => (s === 'L' ? ik.L : ik.R);
/** Keys [time, ...values]: Catmull-Rom through them (non-uniform times), clamped at the ends. */
function spline(keys: TKey[], t: number): number[] {
  const n = keys.length, dim = keys[0].length - 1;
  if (t <= keys[0][0]) return keys[0].slice(1);
  if (t >= keys[n - 1][0]) return keys[n - 1].slice(1);
  let i = 0; while (i < n - 2 && t > keys[i + 1][0]) i++;
  const k0 = keys[Math.max(0, i - 1)], k1 = keys[i], k2 = keys[i + 1], k3 = keys[Math.min(n - 1, i + 2)];
  const h = k2[0] - k1[0], s = (t - k1[0]) / h;
  const s2 = s * s, s3 = s2 * s;
  const out: number[] = [];
  for (let d = 1; d <= dim; d++) {
    const m1 = (k2[d] - k0[d]) / (k2[0] - k0[0]) * h;
    const m2 = (k3[d] - k1[d]) / (k3[0] - k1[0]) * h;
    out.push((2 * s3 - 3 * s2 + 1) * k1[d] + (s3 - 2 * s2 + s) * m1 + (-2 * s3 + 3 * s2) * k2[d] + (s3 - s2) * m2);
  }
  return out;
}
/** Two-bone leg IK: the ankle to `tgt`, the knee bent toward `pole` (a direction). */
function solveLeg(Th: THREE.Object3D, Ca: THREE.Object3D, Fo: THREE.Object3D, tgt: THREE.Vector3, pole: THREE.Vector3) {
  const A = Th.getWorldPosition(new THREE.Vector3()), B = Ca.getWorldPosition(new THREE.Vector3()), C = Fo.getWorldPosition(new THREE.Vector3());
  const l1 = A.distanceTo(B), l2 = B.distanceTo(C);
  const toT = tgt.clone().sub(A);
  const d = THREE.MathUtils.clamp(toT.length(), Math.abs(l1 - l2) + 1e-3, (l1 + l2) * 0.999); toT.normalize();
  const n = pole.clone().addScaledVector(toT, -pole.dot(toT));
  if (n.lengthSq() < 1e-6) n.set(0, 1, 0).addScaledVector(toT, -toT.y);
  n.normalize();
  const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d), hh = Math.sqrt(Math.max(0, l1 * l1 - a * a));
  const K = A.clone().addScaledVector(toT, a).addScaledVector(n, hh);
  aimBone(Th, B.clone().sub(A), K.clone().sub(A));
  const B2 = Ca.getWorldPosition(new THREE.Vector3()), C2 = Fo.getWorldPosition(new THREE.Vector3());
  aimBone(Ca, C2.sub(B2), A.clone().addScaledVector(toT, d).sub(B2));
}

const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
/** The body's movement ignores ragdolls (stepping in for a counter launched the fresh ragdoll into a backflip: the
 *  controller pushes dynamic bodies it walks into; bodies on the ground are stepped over via foot IK). As interaction
 *  groups, tested natively by Rapier: a JS predicate here was called for every nearby collider on every step. Ragdoll
 *  membership is exactly 0x0008; everything else (default groups: all bits) still passes the filter. The balls too
 *  (membership exactly 0x0010, src/sim/balls.ts): he walks through them, their touches are scripted. */
const NOT_RAGDOLL = (0xffff << 16) | (0xffff & ~0x0018);
/** Not a ragdoll's or a ball's collider (for the vault / cover / wall probes). */
const notProp = (g: number) => { const m = g >>> 16; return m !== 0x0008 && m !== 0x0010; };

const locoMeta = (l: Locomotion) => (l as unknown as { meta: Record<string, { dur: number; speed?: number }> }).meta;
/** What the get-in / get-out needs from the car (main.ts wires it to Car). Car-root frame: +x = the car's left. */
export interface CarSeqHost {
  root: THREE.Object3D;
  /** The ground under the wheels, car frame y. */
  groundY: number;
  heading(): number;
  /** Driver's door open by `a` rad (0 = shut). */
  openDoor(a: number): void;
  /** The driver's door handle, world. */
  handle(out: THREE.Vector3): THREE.Vector3;
}

export class Player {
  /** The test ground sets this before `new Player`: the late clip jobs (crouch, aim, climbs) then run while it loads,
   *  not as hitches in the first seconds of play. The game keeps them late (shorter load). */
  static lateNow = false;
  /** With `lateNow`: the late jobs still running (the loading screen waits for them). */
  readonly lateWork: Promise<unknown>[] = [];
  private later(fn: () => unknown, ms: number) {
    if (Player.lateNow) this.lateWork.push(Promise.resolve().then(fn).catch((e) => console.warn('late job', e)));
    else setTimeout(fn, ms);
  }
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
  /** in deep water (feet > 1.2 m under the surface): floats and swims (Diogo 5 Dec) */
  swimming = false;
  private swimT = 0;
  private swimW = 0;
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
  /** the next of the current blow's contacts (a 1-2 has two) */
  private hitIdx = 0;
  /** Which way to turn for this blow (toward whoever is being punched), or null. */
  private blowYaw: number | null = null;
  /** The combo's next blow, and how much longer a click carries the combo on. */
  private comboNext = 0;
  private comboGrace = 0;
  /** Set by the game: a blow landed at `at` (world), shoving whoever is there by `push`; `knock` = the finisher.
   *  Returns what it hit, for the freeflow combo count ('miss' resets it). */
  onStrike?: (at: THREE.Vector3, push: THREE.Vector3, knock: boolean, stop: number, blow: number) => 'miss' | 'hit' | 'down' | void;
  /** Freeflow (Arkham): the combo count (hits landed in a row), the time it lasts without a new hit, the last moves
   *  thrown (no repeats), and whether the current blow starts with a dash to the target. */
  combo = 0;
  private comboT = 0;
  private lastMoves: number[] = [];
  private dashing = false;
  private dashT = 0;
  /** the way the keys point (yaw), held from the last step: the freeflow picks the target that way */
  private keyYaw: number | null = null;
  /** Set by the game: an enemy about to swing at us within reach (Arkham's counter window), and to cancel his swing. */
  counterTarget?: (from: THREE.Vector3) => THREE.Vector3 | null;
  /** Set by the game: someone knocked down within reach, for the ground finisher. */
  finisherTarget?: (from: THREE.Vector3) => THREE.Vector3 | null;
  /** Set by the game: the combo count changed (the HUD). */
  onCombo?: (n: number) => void;
  /** Set by the game: someone to turn to and punch (in reach, roughly in front), or null. */
  meleeTarget?: (from: THREE.Vector3, facing: number, reach?: number) => THREE.Vector3 | null;
  /** The person the current blow is aimed at (their live position), for the step-in. */
  private blowTgt: THREE.Vector3 | null = null;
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
  private vis = { p0: new THREE.Vector3(), p1: new THREE.Vector3(), f0: 0, f1: 0, x0: 0, x1: 0, z0: 0, z1: 0, c0: 0, c1: 0 };

  constructor(private phys: Physics, pos: THREE.Vector3) {
    const R = phys.R, W = phys.world;
    this.body = W.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(pos.x, pos.y + HALF, pos.z));
    // (the balls pass through the capsule: their touches are scripted in src/sim/balls.ts)
    this.collider = W.createCollider(R.ColliderDesc.capsule(0.55, 0.32).setCollisionGroups((0xffff << 16) | (0xffff & ~0x0010)), this.body);
    this.kcc = W.createCharacterController(0.02);
    this.kcc.setSlideEnabled(true);
    this.kcc.enableAutostep(0.35, 0.2, true);
    this.kcc.enableSnapToGround(0.4);
    this.kcc.setMaxSlopeClimbAngle(50 * Math.PI / 180);
    this.kcc.setApplyImpulsesToDynamicBodies(true);
    this.body.setEnabled(false);
    this.mesh.visible = false;
    this.ready = Promise.all([loadCharacter(), loadPistol().catch((e) => { console.warn('pistol model failed', e); return null; })]).then(([{ model, clips, meta, arms, ual, rig }, gun]) => {
      // The get-up's crouch is retargeted after the game has started (it isn't needed until the first knockdown),
      // so it adds nothing to the load.
      if (ual) this.later(() => {
        try {
          const late = retargetClips(ual.scene, ual.animations, model, ['Crouch_Idle_Loop'], 10, { root: { Crouch_Idle_Loop: 'inplace' } }) as Record<string, THREE.AnimationClip>;
          const c = late.Crouch_Idle_Loop;
          if (c && this.loco) { c.name = 'Crouch_Idle_Loop'; const a = this.loco.mixer.clipAction(c); a.play(); a.setEffectiveWeight(0); a.timeScale = 0; this.loco.act.Crouch_Idle_Loop = a; }
        } catch (e) { console.warn('late crouch', e); }
      }, 4000);
      // cover's crouch-walk, a little later still (one clip per slice: no hitch)
      if (ual) this.later(() => {
        try {
          const late = retargetClips(ual.scene, ual.animations, model, ['Crouch_Fwd_Loop'], 30, { root: { Crouch_Fwd_Loop: 'inplace' } }) as Record<string, THREE.AnimationClip>;
          const c = late.Crouch_Fwd_Loop;
          // its retargeted root sits ~0.46 m too low (feet through the ground; measured: feet at -0.46 m with the
          // root at y -16..-10 vs the crouch idle's feet at -0.05): lift the root track onto the ground
          const rt = c?.tracks.find((t) => t.name === 'Bip01.position');
          if (rt) for (let i = 1; i < rt.values.length; i += 3) rt.values[i] += 47;
          if (c && this.loco) { c.name = 'Crouch_Fwd_Loop'; const a = this.loco.mixer.clipAction(c); a.play(); a.setEffectiveWeight(0); a.timeScale = 0; this.loco.act.Crouch_Fwd_Loop = a; }
        } catch (e) { console.warn('late crouch walk', e); }
      }, 5500);
      // the pistol aim (Quaternius UAL, CC0): straight ahead, up and down, blended by the aim's pitch (raiseArms)
      if (ual) this.later(() => {
        try {
          const names = ['Pistol_Aim_Neutral', 'Pistol_Aim_Up', 'Pistol_Aim_Down'];
          const late = retargetClips(ual.scene, ual.animations, model, names, 10, { root: Object.fromEntries(names.map((n) => [n, 'inplace'])) });
          for (const n of names) if (late[n]) this.aimClips[n] = late[n];
          const [N, U, D] = names.map((n) => (late[n] ? measureStance(model, late[n]) : null));
          if (N && U && D && U.pitch > N.pitch + 0.2 && D.pitch < N.pitch - 0.2) this.stance = { N, U, D };
          else console.warn('pistol aim stance: unexpected clips', N?.pitch, U?.pitch, D?.pitch);
        } catch (e) { console.warn('late pistol aim', e); }
      }, 7000);
      // the climbs and vaults: a few seconds in; until then a 2-2.8 m ledge is just a jump. Retargeted onto the
      // bind-pose copy from loadCharacter (onto the live model the result depended on what it was doing at that
      // moment: the same clip came out up to 0.4 m lower from one load to the next); the clips play on the live model
      (this as unknown as { climbRig: THREE.Object3D }).climbRig = rig;   // (QA tools inspect it)
      this.later(() => this.loadClimbs(rig).catch((e) => console.warn('climb clips', e)), 3000);
      this.later(() => this.loadFight(rig).catch((e) => console.warn('fight clips', e)), 3500);
      this.model = model;
      this.mesh.add(model);
      this.loco = new Locomotion(model, clips, meta);
      for (const n of ['Bip01_Spine', 'Bip01_Spine1', 'Bip01_Spine2', 'Bip01_Head', 'Bip01_Neck']) this.bones[n] = model.getObjectByName(n);
      this.ik = arms;
      const cig = model.getObjectByName('Cigar'), head = this.bones.Bip01_Head;
      if (cig && head) {
        this.mesh.updateMatrixWorld(true);
        this.cigar = cig;
        cig.updateMatrix(); this.cigarRest.copy(cig.matrix);
        this.ember = ((cig.getObjectByName('CigarEmber') as THREE.Mesh | undefined)?.material as THREE.MeshStandardMaterial) ?? null;
        // the face's forward in the head bone's own frame (the model is still in its loaded pose, facing the body's +z)
        const fw = new THREE.Vector3(0, 0, 1).applyQuaternion(this.mesh.getWorldQuaternion(new THREE.Quaternion()));
        this.faceLocal.copy(fw).applyQuaternion(head.getWorldQuaternion(new THREE.Quaternion()).invert());
        const lip = (n: string) => model.getObjectByName(n);
        const up = lip('Bip01_MUpperLip'), lo = lip('Bip01_MBottomLip');
        const mouth = up && lo ? up.getWorldPosition(new THREE.Vector3()).add(lo.getWorldPosition(new THREE.Vector3())).multiplyScalar(0.5) : cig.getWorldPosition(new THREE.Vector3());
        this.mouthLocal.copy(head.worldToLocal(mouth));
      }
      if (gun) {
        // how far back the slide kicks (2.2 cm), in the slide's own parent space
        gun.root.updateMatrixWorld(true);
        const par = gun.slide?.parent;
        if (par) this.slideKick.copy(par.worldToLocal(new THREE.Vector3(0, 0, -0.022))).sub(par.worldToLocal(new THREE.Vector3(0, 0, 0)));
        gun.root.visible = false;
        this.gunM = gun;
        this.mesh.add(gun.root);   // placed in the right hand every step
        this.magHand = magazine(true);   // the fresh magazine, in the left hand during a reload
        this.magHand.visible = false;
        this.mesh.add(this.magHand);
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
      this.trig = this.measureRig();   // the rest pose (upright torso, flat feet) for the vault / mantle poses
    }).catch((e) => console.warn('player model failed', e));
  }

  /** Get in a car: the driver is hidden inside (no on-foot body while driving). */
  seatIn(_car: THREE.Object3D) { if (this.cs) { this.cs.car.openDoor(0); this.cs = null; } this.hide(); }
  /** The character and its animation controller (null while still loading), for the motorbike rider. */
  get rig(): { model: THREE.Object3D; loco: Locomotion } | null {
    return this.model && this.loco ? { model: this.model, loco: this.loco } : null;
  }
  /** On a motorbike: no on-foot body, the character stays visible and the rider code owns the pose. */
  ride() { this.legDrawOk = false; this.endAct(true); this.endPuff(); this.resetCrouch(); this.active = false; this.body.setEnabled(false); this.mesh.visible = true; this.poseOk = false; this.blow = -1; this.comboGrace = 0; this.aimingNow = false; this.aimW = 0; this.resetMoves(); if (this.gunM) this.gunM.root.visible = false; }
  /** Getting into / out of the car (GTA): walk to the driver's door, pull the handle, step back out of the door's
   *  arc and push it open, step in right leg first, duck under the roof onto the seat, left leg in, pull the door
   *  shut, hands to the wheel. Exit: door pushed open, legs out, duck and stand, step back pulling it shut, turn
   *  away. Procedural on top of the idle clip (carEntry.ts keys): pelvis path, planted / swung feet and the hands
   *  by IK, the door on the same clock. */
  private cs: {
    car: CarSeqHost; out: boolean; t: number; path: THREE.Vector3[]; walkDur: number; gait?: string; v?: number;
    clip: CarClip; L: Key[] | null; R: Key[] | null; done: () => void;
  } | null = null;
  private walkFeet: [THREE.Vector3, THREE.Vector3] | null = null;
  private seqRig: { snap: PoseSnap; feet: FootRest; fold: number; ankle: number } | null = null;
  get inCarSeq() { return !!this.cs; }
  /** Start getting in: `done` fires once seated with the door shut (then drive). */
  enterCar(car: CarSeqHost, done: () => void) {
    if (!this.model || !this.loco) { this.seatIn(car.root); done(); return; }
    const from = car.root.worldToLocal(this.position());
    this.endAct(true); this.endPuff(); this.resetCrouch(); this.aimingNow = false; this.aimW = 0; this.blow = -1;
    if (this.gunM) this.gunM.root.visible = false;
    this.active = false; this.body.setEnabled(false); this.mesh.visible = true;
    // the way to the door, round the front or the back if he's on the other side (never through the car); it
    // ends behind the door (clear of its swing) so he comes in from behind, not through the opening door
    const g = car.groundY, A = new THREE.Vector3(CAR.p0[0], g, CAR.p0[1]);
    const path = [new THREE.Vector3(from.x, g, from.z)];
    if (from.x < 0.95) {
      const zc = from.z >= 0 ? 2.9 : -2.9;
      if (from.x < -0.6) path.push(new THREE.Vector3(Math.max(from.x, -1.5), g, zc));
      path.push(new THREE.Vector3(1.5, g, zc));
    } else if (from.z > -0.5) path.push(new THREE.Vector3(Math.max(1.75, from.x), g, -0.9));   // in front of / beside the door: round its outside
    path.push(A);
    let len = 0; for (let i = 1; i < path.length; i++) len += path[i].distanceTo(path[i - 1]);
    // a brisk walk to a close door, a jog round the car (clip sped up 1.2x, the body moves to match: no sliding)
    const gait = len > 2.6 && this.loco.act.Jog ? 'Jog' : 'Walk';
    const v = (locoMeta(this.loco)[gait]?.speed ?? 1.4) * 1.2;
    this.cs = { car, out: false, t: 0, path, walkDur: len < 0.05 ? 0 : len / v, gait, v, clip: CAR_IN, L: null, R: null, done };
  }
  /** Start getting out (the reverse); `done` once standing beside the car, the door shut, facing away from it. */
  exitCar(car: CarSeqHost, done: () => void) {
    if (!this.model || !this.loco) { done(); return; }
    this.mesh.visible = true; this.active = false; this.body.setEnabled(false);
    if (this.gunM) this.gunM.root.visible = false;
    this.cs = { car, out: true, t: 0, path: [], walkDur: 0, clip: CAR_OUT, L: CAR_OUT.L, R: CAR_OUT.R, done };
    this.loco.setTarget({ Idle: 1 }, 0);
  }
  /** W / S once at the door: straight into the seat (GTA lets you cut it short). Ignored on the walk there. */
  skipCarSeq() {
    const c = this.cs; if (!c || c.out || c.t < c.walkDur + 0.15) return;
    c.car.openDoor(0); this.cs = null; this.hide(); c.done();
  }
  /** Plays the get-in / get-out (called every frame). */
  tickSeated(dt: number) {
    const c = this.cs; if (!c || !this.loco || !this.model) return;
    this.legDrawOk = false;   // the get-in / get-out poses the legs, not the walk
    const loco = this.loco, car = c.car, model = this.model, g = car.groundY;
    c.t += dt;
    const meta = locoMeta(loco);
    const rig = this.seqRig ??= (() => {
      const names = /Pelvis|Spine|Neck|Head$|Clavicle|UpperArm|Forearm|Hand$|Thigh|Calf|Foot$/;
      const bones: THREE.Object3D[] = []; model.traverse((o) => { if (names.test(o.name)) bones.push(o); });
      return { snap: new PoseSnap(bones), feet: new FootRest(this.mesh, model), fold: 0, ankle: 0 };
    })();
    const cq = car.root.getWorldQuaternion(new THREE.Quaternion());
    const toW = (x: number, y: number, z: number) => car.root.localToWorld(new THREE.Vector3(x, y, z));
    const yawQ = (y: number) => cq.clone().multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), y));
    rig.snap.restore();
    // ---- the walk to the door (entry only): the walk / jog clip, the body moving at the clip's speed ----
    if (!c.out && c.t < c.walkDur) {
      let d = c.t / c.walkDur, i = 1, len = 0;
      const segs: number[] = []; for (let k = 1; k < c.path.length; k++) { segs.push(c.path[k].distanceTo(c.path[k - 1])); len += segs[k - 1]; }
      d *= len;
      for (; i < c.path.length - 1 && d > segs[i - 1]; i++) d -= segs[i - 1];
      const a = c.path[i - 1], b = c.path[i];
      const lp = new THREE.Vector3().lerpVectors(a, b, segs[i - 1] > 1e-4 ? d / segs[i - 1] : 1);
      let yaw = Math.atan2(b.x - a.x, b.z - a.z);
      const left = (c.walkDur - c.t) * (c.v ?? 1.4);
      if (i === c.path.length - 1 && left < 0.5) yaw = yaw + wrap(CAR.y0 - yaw) * (1 - left / 0.5);
      const gt = c.gait ?? 'Walk', act = loco.act[gt];
      loco.setTarget(left > 0.15 ? { [gt]: 1 } : { Idle: 1 }, 0.25);
      if (act) act.time = (act.time + dt * 1.2) % meta[gt].dur;
      if (loco.act.Idle) loco.act.Idle.time = (loco.act.Idle.time + dt) % meta.Idle.dur;
      loco.applyWeights(dt); loco.mixer.update(0);
      rig.snap.save();
      this.mesh.quaternion.copy(yawQ(yaw));
      this.mesh.position.copy(car.root.localToWorld(lp));
      this.mesh.updateMatrixWorld(true);
      car.openDoor(0);
      this.walkFeet = this.seqFeet;
      return;
    }
    const u = c.t - c.walkDur, clip = c.clip;
    loco.setTarget({ Idle: 1 }, 0.3);
    if (loco.act.Idle) loco.act.Idle.time = (loco.act.Idle.time + dt) % meta.Idle.dur;
    loco.applyWeights(dt); loco.mixer.update(0);
    rig.snap.save();
    const Lg = this.legs;
    // body: yaw + pelvis on its path (car frame)
    const yaw = sample1(clip.yaw, u), pel = sample(clip.pel, u);
    this.mesh.quaternion.copy(yawQ(yaw));
    this.mesh.position.copy(toW(pel[0], g, pel[1]));
    this.mesh.updateMatrixWorld(true);
    const pelB = model.getObjectByName('Bip01_Pelvis');
    if (pelB && Lg.LFoot && Lg.RFoot) {
      if (!rig.ankle) rig.ankle = Math.min(car.root.worldToLocal(wpos(Lg.LFoot)).y, car.root.worldToLocal(wpos(Lg.RFoot)).y) - g;
      const nat = car.root.worldToLocal(wpos(pelB)).y - g;
      const drop = pel[2] * Math.max(0, nat - (CAR.seatY - g)) + pel[3];
      const want = toW(pel[0], g + nat - drop, pel[1]);
      this.mesh.position.add(want.sub(wpos(pelB)));
      this.mesh.updateMatrixWorld(true);
    }
    if (!c.L || !c.R) {
      // hand-over from the walk: each foot's first key is where it really is now (no pop), then it settles
      const fk = (f: THREE.Object3D | undefined, keys: Key[], last: THREE.Vector3 | undefined): Key[] => {
        if (!f || !last) return keys;
        const p = car.root.worldToLocal(last.clone());
        return [[0, p.x, Math.max(0, p.y - g - rig.ankle), p.z, CAR.y0], ...keys.slice(1)];
      };
      c.L = fk(Lg.LFoot, clip.L, this.walkFeet?.[0]); c.R = fk(Lg.RFoot, clip.R, this.walkFeet?.[1]);
    }
    const fwd = new THREE.Vector3(0, 0, 1).applyQuaternion(this.mesh.quaternion);
    const side = new THREE.Vector3(1, 0, 0).applyQuaternion(this.mesh.quaternion);
    const up = new THREE.Vector3(0, 1, 0).applyQuaternion(cq);
    // torso: duck forward under the roof line / recline into the backrest; the head keeps looking ahead
    const spine = this.bones.Bip01_Spine, head = this.bones.Bip01_Head;
    if (spine && head && !rig.fold) {
      const h0 = wpos(head); rotWK(spine, side, 0.1); const h1 = wpos(head); rotWK(spine, side, -0.1);
      rig.fold = h1.sub(h0).dot(fwd) > 0 ? 1 : -1;
    }
    const duck = sample1(clip.duck, u);
    if (spine) rotWK(spine, side, rig.fold * duck * 0.75);
    if (this.bones.Bip01_Spine2) rotWK(this.bones.Bip01_Spine2, side, rig.fold * duck * 0.25);
    // seated and passing upright (recline <-> duck) the head bows, chin down, to stay under the roof lining
    const bow = 0.85 * pel[2] * (1 - Math.min(1, Math.abs(duck) / 0.6));
    if (head) rotWK(head, side, rig.fold * (bow - Math.max(0, duck) * 0.35));
    // legs: ankles to their keys (planted, or lifted over the sill), knees forward, soles flat
    for (const [T, C, F, keys] of [[Lg.LT, Lg.LC, Lg.LFoot, c.L], [Lg.RT, Lg.RC, Lg.RFoot, c.R]] as const) {
      if (!T || !C || !F) continue;
      const k = sample(keys, u);
      const tgt = toW(k[0], g + rig.ankle + k[1], k[2]);
      twoBone(T, C, F, tgt, fwd.clone().addScaledVector(up, 0.3));
      const fq = rig.feet.flat(F, yawQ(k[3]));
      if (fq) setWorldQ(F, fq);
    }
    // the door, and the hands on it / on the wheel
    const door = sample1(clip.door, u);
    car.openDoor(door);
    if (this.ik) {
      const outW = new THREE.Vector3(1, 0, 0).applyQuaternion(cq);
      const elbowR = up.clone().negate().addScaledVector(fwd, -0.3).addScaledVector(side, -0.3);
      const elbowL = up.clone().negate().addScaledVector(fwd, -0.3).addScaledVector(side, 0.3);
      const wheel = (p: readonly number[]) => toW(p[0], p[1], p[2]);
      let wR = 0, tR: THREE.Vector3 | null = null, wL = 0, tL: THREE.Vector3 | null = null;
      if (!c.out) {
        // right hand: the handle (pull); left hand: the door's rear edge (push it open), then the inside of the door
        // (pull it shut); both on the wheel at the end
        const hw = win(0.02, 0.22, 0.36, 0.52, u);
        if (hw > 0) { wR = hw; tR = car.handle(new THREE.Vector3()).addScaledVector(outW, 0.04).addScaledVector(up, 0.05); }
        const ew = win(0.3, 0.44, 0.7, 0.86, u);
        if (ew > 0) { wL = ew; tL = toW(...doorPt(door, 1.12, 0.98, 0.1)); }
        const pw2 = win(1.62, 1.76, 1.94, 2.06, u);
        if (pw2 > 0) { wL = pw2; tL = toW(...doorPt(door, 0.55, 0.88, -0.1)); }
        const ww = S(1.62, 1.9, u), wl = S(1.98, 2.15, u);
        if (ww > 0 && wR < ww) { wR = ww; tR = wheel(CAR.wheelR); }
        if (wl > 0 && wL < wl) { wL = wl; tL = wheel(CAR.wheelL); }
      } else {
        const ww = 1 - S(0.0, 0.25, u), wr = 1 - S(0.3, 0.6, u);
        if (wr > 0) { wR = wr; tR = wheel(CAR.wheelR); }
        if (ww > 0) { wL = ww; tL = wheel(CAR.wheelL); }
        const pw1 = win(0.05, 0.16, 0.32, 0.44, u);
        if (pw1 > 0) { wL = Math.max(wL, pw1); tL = toW(...doorPt(door, 0.5, 0.88, -0.1)); }
        const ew = win(0.98, 1.08, 1.28, 1.38, u);
        if (ew > 0) { wL = ew; tL = toW(...doorPt(door, 0.98, 0.98, 0.1)); }
      }
      if (tR && wR > 0.001) twoBone(this.ik.R.up, this.ik.R.fore, this.ik.R.hand, tR, elbowR, wR);
      if (tL && wL > 0.001) twoBone(this.ik.L.up, this.ik.L.fore, this.ik.L.hand, tL, elbowL, wL);
    }
    if (u >= clip.dur) {
      this.cs = null;
      car.openDoor(0);
      if (c.out) {
        const pe = sample(clip.pel, clip.dur), p = toW(pe[0], g, pe[1]);
        this.mesh.visible = true; this.spawnAt(p, car.heading() + sample1(clip.yaw, clip.dur));
      } else this.hide();
      c.done();
    }
  }
  /** Where the feet were drawn last frame (world), for the hand-over from the walk into the get-in. */
  private get seqFeet(): [THREE.Vector3, THREE.Vector3] | null {
    const L = this.legs; return L.LFoot && L.RFoot ? [wpos(L.LFoot), wpos(L.RFoot)] : null;
  }

  spawnAt(pos: THREE.Vector3, heading = 0) {
    if (this.cover) { this.cover = null; this.coverLift = 0; if (this.model) this.model.position.y = 0; }   // a teleport / getting out ends cover (QA: stuck in cover)
    this.active = true;
    this.facing = heading; this.speed = 0; this.vy = 0; this.airT = 0; this.footY = undefined;
    this.resetFootLock();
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
    this.resetCrouch();
    this.resetMoves();
  }

  /** Draw the body between the last two physics steps (`alpha` = how far this frame is into the next one). */
  sync(alpha: number) {
    if (!this.active || this.down) return;
    const V = this.vis, k = THREE.MathUtils.clamp(alpha, 0, 1);
    this.mesh.position.lerpVectors(V.p0, V.p1, k);
    this.mesh.rotation.set(V.x0 + (V.x1 - V.x0) * k, V.f0 + wrap(V.f1 - V.f0) * k, V.z0 + (V.z1 - V.z0) * k, 'YXZ');
    this.crDraw = V.c0 + (V.c1 - V.c0) * k;
    this.drawFeet();
  }

  hide() {
    this.endAct(true);
    this.endPuff();
    this.resetCrouch();
    this.active = false;
    this.body.setEnabled(false);
    this.mesh.visible = false;
    this.resetMoves();
  }

  private shoveV = new THREE.Vector3();

  private react: { t: number; kind: 'head' | 'body'; side: number } | null = null;
  /** Hit while standing (a punch taken): the reaction shows on the body for ~0.5 s. */
  takeHit(kind: 'head' | 'body', side: number) { if (!this.down) this.react = { t: 0, kind, side }; if (this.combo) { this.combo = 0; this.onCombo?.(0); } }
  /** Pushed (a punch taken, a shoulder in a crowd): `v` m/s, bleeds off in ~0.3 s. */
  shove(v: THREE.Vector3) { if (!this.down) this.shoveV.add(v.clone().setY(0)); }
  /** Knocked down (thrown off the bike, hit by a car...): the body is a ragdoll, then gets up; null on foot. */
  private down: { rag: Ragdoll | null; gu: GetUp | null; t: number; hold?: number } | null = null;
  get downed() { return !!this.down; }
  /** Fired once back on the feet (control returns). */
  onGotUp?: () => void;
  /**
   * Knock the player down: the character becomes an active ragdoll from its current pose (riding, walking...),
   * thrown with `vel`, and gets up through a crouch once it has come to rest; control returns when standing.
   */
  knockDown(vel: THREE.Vector3, hard: boolean, opts: HitOpts = {}): boolean {
    if (!this.model || !this.loco || this.down) return false;
    this.endAct(true); this.endPuff(); this.resetCrouch();
    this.blow = -1; this.comboGrace = 0; this.aimingNow = false; this.aimHeld = false; this.aimW = 0; this.trigger = 0; this.resetMoves();
    if (this.gunM) this.gunM.root.visible = false;
    this.active = true; this.mesh.visible = true;
    this.body.setEnabled(false);
    this.mesh.updateMatrixWorld(true);
    try { this.down = { rag: new Ragdoll(this.phys, this.mesh, vel, hard, { ...opts, lethal: false }), gu: null, t: 0 }; }
    catch (e) { console.warn('player ragdoll', e); this.down = null; this.body.setEnabled(true); return false; }
    return true;
  }
  private tickDown(h: number) {
    const d = this.down!, loco = this.loco!;
    d.t += h;
    if (d.rag) {
      d.rag.control(h); d.rag.update(h);
      const pel = d.rag.partPos('pelvis');
      const g = pel.y - 0.15;
      this.body.setTranslation({ x: pel.x, y: g + HALF, z: pel.z }, false);
      // the player doesn't writhe for long: up once it has lain still a moment (GTA: ~1.5-2.5 s after landing)
      if (((d.rag.mode === 'ground' && d.rag.modeT > 1.1 + (d.hold ?? 0) && d.rag.calm > 0.4) || d.t > 9 + (d.hold ?? 0)) && loco.act.Crouch_Idle_Loop) {
        // the town's ground only: a bike / car / body under the pelvis is not something to stand up on
        const top = pel.y + 1.5, R = this.phys.R;
        const fixedGround = (x: number, z: number) => { const hit = this.phys.world.castRay(new R.Ray({ x, y: top, z }, { x: 0, y: -1, z: 0 }), 6, true, undefined, undefined, undefined, undefined, (c) => { const b = c.parent(); return !b || b.isFixed(); }); return hit ? top - hit.timeOfImpact : g; };
        d.gu = new GetUp(this.mesh, d.rag, loco.act.Crouch_Idle_Loop, loco.act.Idle, fixedGround, 0, Object.values(loco.act));
        d.rag = null;
      }
    } else if (d.gu) {
      if (d.gu.tick(h, loco.mixer)) {
        d.gu.end();
        const pos = this.mesh.position.clone(), hd = d.gu.heading;
        this.down = null;
        this.spawnAt(pos, hd);
        this.onGotUp?.();
      }
    } else this.down = null;
  }

  /** Feet position. */
  position(): THREE.Vector3 {
    const t = this.body.translation();
    return new THREE.Vector3(t.x, t.y - HALF, t.z);
  }
  /** Where the on-foot camera looks (head height), on the body as drawn, so the camera glides with it. */
  camTarget(): THREE.Vector3 {
    if (this.down?.rag) return this.down.rag.partPos('pelvis').add(new THREE.Vector3(0, 0.55, 0));
    if (this.down) { const pb = this.model?.getObjectByName('Bip01_Pelvis'); if (pb) return pb.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, 0.55, 0)); }
    const p = this.mesh.position;
    return new THREE.Vector3(p.x, p.y + HALF + 0.75 - CR_CAM * this.crDraw, p.z);
  }
  /** How far down the crouch is (0 standing .. 1 crouched), as the camera follows it. */
  get crouchCam() { return this.crDraw; }

  // ---- Crouch (Ctrl: a toggle), shooter style: the short combat crouch of PUBG / Fortnite, not a squat. It's the
  // standing animation itself with the hips lowered about a third and a touch back, and the legs bent by two-bone IK so
  // every foot stays exactly where the standing clip plants it (flat on the ground: nothing can sink), knees forward and
  // a little out. Still: a staggered stance, left foot ahead, the back heel up on the ball of the foot. Walking it's the
  // walk cycle on bent knees. The chest leans in a little and the head stays on the horizon. On a spring, so a spammed
  // key bobs smoothly. Aiming works crouched (legs toward the step, chest on the aim, as standing). Held, not toggled:
  // Space jumps out of it, Shift on the move sprints out of it. ----
  private crouched = false;
  /** The crouch's weight (0 standing, 1 down), its spring velocity, and how much of it is on the move. */
  private crW = 0;
  private crV = 0;
  private crMv = 0;
  /** How much of the crouch is a crouched run (Shift). */
  private crRunW = 0;
  private crOn = false;
  /** How far the model is lowered this step (negative; applied again after the jump shaping, which owns model y). */
  private crLift = 0;
  /** crW as drawn (between the last two steps), for the camera. */
  private crDraw = 0;
  /** Ctrl is held (set every frame by main). */
  private crHeld = false;
  private crToes: (THREE.Object3D | undefined)[] = [];
  get crouching() { return this.crouched; }
  /** Ctrl: crouched while held. */
  holdCrouch(held: boolean) { this.crHeld = held; }
  /** Straight back to standing, no blend (getting in a car or on a bike, a knockdown, a respawn, cover, a vault). */
  private resetCrouch() {
    this.crouched = false; this.crW = this.crV = this.crMv = this.crRunW = this.crLift = this.crDraw = 0; this.crOn = false;
    this.vis.c0 = this.vis.c1 = 0;
    if (this.model) this.model.position.set(0, 0, 0);
  }
  /** After the standing clips are posed: lower the body and bend the legs onto the feet (see above). */
  private crouchLayer(dt: number, moving: boolean, run: boolean) {
    const tgt = this.crouched ? 1 : 0;
    // critically damped spring (~0.25 s down / up, no overshoot); a press halfway reverses it smoothly
    this.crV += (CR_K * CR_K * (tgt - this.crW) - 2 * CR_K * this.crV) * dt;
    this.crW += this.crV * dt;
    if (this.crW <= 0) { this.crW = 0; this.crV = Math.max(0, this.crV); } else if (this.crW >= 1) { this.crW = 1; this.crV = Math.min(0, this.crV); }
    this.crMv += ((moving && this.crouched ? 1 : 0) - this.crMv) * Math.min(1, dt * 8);
    this.crRunW += ((run && this.crouched ? 1 : 0) - this.crRunW) * Math.min(1, dt * 6);
    const w = this.crW, m = this.model, L = this.legs;
    if (!m || w < 1e-3 || !L.LT || !L.LC || !L.LFoot || !L.RT || !L.RC || !L.RFoot) {
      if (this.crOn && m) { m.position.y -= this.crLift; m.position.z = 0; }   // (the rest of y is the jump shaping's)
      this.crOn = false; this.crLift = 0;
      return;
    }
    this.crOn = true;
    if (!this.crToes.length) this.crToes = [m.getObjectByName('Bip01_L_Toe0'), m.getObjectByName('Bip01_R_Toe0')];
    const mesh = this.mesh;
    // the feet are read on the standing body: last step's lowering comes off first (else they'd be read underground)
    m.position.y -= this.crLift; m.position.z = 0;
    mesh.updateMatrixWorld(true);
    const mq = mesh.getWorldQuaternion(new THREE.Quaternion());
    const left = new THREE.Vector3(1, 0, 0).applyQuaternion(mq), fwd = new THREE.Vector3(0, 0, 1).applyQuaternion(mq), up = new THREE.Vector3(0, 1, 0).applyQuaternion(mq);
    // where the standing clip puts each foot and how it's turned; standing still: the staggered stance
    const still = w * (1 - this.crMv);
    const feet = (['L', 'R'] as const).map((s, i) => {
      const T = L[s + 'T']!, C = L[s + 'C']!, Fo = L[s + 'Foot']!, sg = s === 'L' ? 1 : -1;
      const P = Fo.getWorldPosition(new THREE.Vector3()), q = Fo.getWorldQuaternion(new THREE.Quaternion());
      P.addScaledVector(fwd, (s === 'L' ? CR_STAG_F : -CR_STAG_B) * still).addScaledVector(left, sg * CR_WIDE * still);
      // the back foot on its ball: heel up (pivoting on the ball the ankle rises)
      const heel = s === 'R' ? CR_HEEL * still : 0;
      if (heel) { P.addScaledVector(up, CR_BALL * Math.sin(heel)); q.premultiply(new THREE.Quaternion().setFromAxisAngle(left, heel)); }
      return { T, C, Fo, P, q, sg, heel, toe: this.crToes[i] };
    });
    // the body down, the hips a little back over the feet
    this.crLift = -CR_DROP * w;
    m.position.y += this.crLift; m.position.z = -CR_BACK * w;
    mesh.updateMatrixWorld(true);
    // each leg onto its foot: two-bone IK, the knee pushed forward and a little out
    for (const f of feet) {
      const A = f.T.getWorldPosition(new THREE.Vector3()), B = f.C.getWorldPosition(new THREE.Vector3()), Cc = f.Fo.getWorldPosition(new THREE.Vector3());
      const l1 = A.distanceTo(B), l2 = B.distanceTo(Cc);
      const toT = f.P.clone().sub(A);
      const d = THREE.MathUtils.clamp(toT.length(), Math.abs(l1 - l2) + 1e-3, l1 + l2 - 1e-3); toT.normalize();
      const n = fwd.clone().addScaledVector(left, f.sg * CR_KNEE_OUT); n.addScaledVector(toT, -n.dot(toT)).normalize();
      const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
      const K = A.clone().addScaledVector(toT, a).addScaledVector(n, h);
      aimBone(f.T, B.clone().sub(A), K.sub(A));
      const B2 = f.C.getWorldPosition(new THREE.Vector3()), C2 = f.Fo.getWorldPosition(new THREE.Vector3());
      aimBone(f.C, C2.sub(B2), A.clone().addScaledVector(toT, d).sub(B2));
      // the foot keeps its turn on the ground (the leg moved over it); a lifted heel bends the toes back flat
      const pq = f.Fo.parent!.getWorldQuaternion(new THREE.Quaternion());
      f.Fo.quaternion.copy(pq.invert().multiply(f.q)); f.Fo.updateMatrixWorld(true);
      if (f.heel && f.toe) rotW(f.toe, left, -f.heel);
    }
    // the chest a little forward (more on the move, least aiming), the head back to the horizon
    const lean = w * (this.aimingNow ? CR_LEAN_AIM : THREE.MathUtils.lerp(THREE.MathUtils.lerp(CR_LEAN, CR_LEAN_MOVE, this.crMv), CR_LEAN_RUN, this.crRunW));
    const B = this.bones;
    if (B.Bip01_Spine1) rotW(B.Bip01_Spine1, left, lean * 0.5);
    if (B.Bip01_Spine2) rotW(B.Bip01_Spine2, left, lean * 0.5);
    if (B.Bip01_Neck) rotW(B.Bip01_Neck, left, -lean * 0.4);
    if (B.Bip01_Head) rotW(B.Bip01_Head, left, -lean * 0.5);
  }
  get heading() { return this.facing; }

  step(inp: WalkInput, dt: number) {
    this.legDrawOk = false;   // set again at the end of a normal step (keepLegs)
    if (!this.active) return;
    if (this.down) { this.tickDown(dt); this.resetFootLock(); return; }
    const R = this.phys.R, loco = this.loco;
    const V = this.vis;
    V.p0.copy(V.p1); V.f0 = V.f1; V.x0 = V.x1; V.z0 = V.z1; V.c0 = V.c1;
    // a vault / climb may start this step: keep the pose on screen (with its foot IK, head look and arms) to ease
    // out of
    this.pbNext = !this.trav && (inp.jump || this.jumpBuf > 0) ? this.snapPose(0.16, false) : null;
    if (this.poseOk) for (const b of this.posed) b.bone.quaternion.copy(b.q);
    // Input relative to the camera: camYaw is the direction the camera looks.
    const f = new THREE.Vector3(Math.sin(inp.camYaw), 0, Math.cos(inp.camYaw));
    const r = new THREE.Vector3(-f.z, 0, f.x);   // camera's right
    const dir = f.multiplyScalar(inp.forward).addScaledVector(r, inp.right);
    const SB = this.sport;
    const has = dir.lengthSq() > 0.01 && !SB.still; if (has) dir.normalize();
    this.keyYaw = has ? Math.atan2(dir.x, dir.z) : null;
    if (this.comboT > 0 && (this.comboT -= dt) <= 0 && this.combo) { this.combo = 0; this.onCombo?.(0); }
    this.foeT += dt;
    const gait = inp.sprint ? 'sprint' : 'walk';
    this.sprintNow = inp.sprint && has;
    if (this.counterT > 0) this.counterT -= dt;
    // Jump: one press = one jump, with coyote time and a short input buffer.
    this.coyote = this.grounded ? 0.12 : this.coyote - dt;
    this.jumpBuf = inp.jump ? 0.15 : this.jumpBuf - dt;
    // Crouched while Ctrl is held, on the ground. Space jumps out of it (still holding Ctrl he drops back down on
    // landing); Shift makes it a crouched run.
    const canCr = this.crHeld && this.active && !this.down && !this.cover && !this.trav && !this.cs && this.blow < 0 && !!this.model && !!this.legs.LT;
    if (this.crouched) { if (!canCr || this.jumpBuf > 0 || this.airT > 0.3) this.crouched = false; }
    else if (canCr && this.grounded && this.jumpBuf <= 0) this.crouched = true;
    if (this.crouched) this.sprintNow = false;
    // Shift crouched: a crouched run (not aiming)
    const crRun = this.crouched && inp.sprint && has && !this.aimingNow;
    let jumpNow = false;
    // Space next to something waist / chest high: vault over it or climb onto it instead of hopping in place
    // (from the water too: Space at a quay wall pulls him out with the braced climb)
    if (!this.trav && this.jumpBuf > 0 && (this.grounded || this.swimming) && loco && this.blow < 0 && !this.aimingNow) {
      if (this.swimming) this.speed = 0;
      const fd = has ? dir.clone() : new THREE.Vector3(Math.sin(this.facing), 0, Math.cos(this.facing));
      const tv = this.swimming ? this.probeSwimOut(fd) : this.probeTraversal(fd);
      if (tv) tv.clip = this.pickClip(tv) ?? undefined;
      if (tv && this.swimming && (tv.kind !== 'climb' || !tv.clip)) { /* only the climb out of the water */ }
      else if (tv && (tv.clip || (tv.kind !== 'climb' && tv.kind !== 'climbOver'))) { this.trav = tv; this.jumpBuf = 0; this.coyote = 0; this.resetCrouch(); this.swimming = false; this.vy = 0; }
    }
    // (the vault and cover pose the legs themselves: a foot held from before would be let go of somewhere else)
    if (this.trav) { this.jumpBuf = 0; this.tickTrav(dt, loco!, gait, has); this.resetFootLock(); return; }
    if (this.cover && !this.aimingNow && loco) { this.tickCover(dir, has, dt, loco, inp.forward < -0.5); this.resetFootLock(); return; }
    // SWIMMING: land never lies under WATER_LEVEL + 0.45, so feet 1.2 m under the surface = deep water (river, marina)
    if (loco?.act.Swim) {
      const bp = this.body.translation(), feet0 = bp.y - HALF;
      if (!this.swimming && feet0 < WATER_LEVEL - 1.2 && this.blow < 0) {
        this.swimming = true; this.swimT = 0; this.resetCrouch(); this.crouched = false; this.aimingNow = false; this.dodgeS = null;
        this.speed = Math.min(this.speed, 1.5); loco.state = 'swim';
      } else if (this.swimming) {
        // wading out: the bed under him comes up to ~1.1 m under the surface
        // (a ray at the solid ground only: the water surface itself answers groundY at ~-3.6)
        const RR = this.phys.R, fixed = (c: { parent(): { isFixed(): boolean } | null }) => { const pb = c.parent(); return !pb || pb.isFixed(); };
        const hit = this.phys.world.castRay(new RR.Ray({ x: bp.x, y: bp.y, z: bp.z }, { x: 0, y: -1, z: 0 }), 3, true, undefined, undefined, this.collider, undefined, fixed as never);
        const g = hit ? bp.y - hit.timeOfImpact : null;
        if (g !== null && g > WATER_LEVEL - 1.1) { this.swimming = false; loco.state = 'idle'; loco.t = 0; loco.setTarget({ Idle: 1 }, 0.4); }
      }
    }
    if (this.swimming) { this.jumpBuf = 0; this.coyote = 0; this.crouched = false; this.sprintNow = false; }
    if (this.jumpBuf > 0 && this.coyote > 0 && loco?.state !== 'rm' && this.blow < 0 && !this.dodgeS) { this.vy = 3.4; this.coyote = 0; this.jumpBuf = 0; this.airT = 0.2; jumpNow = true; }
    // a take-off the sports ask for (a jump shot, a layup, a dunk): its own height
    if (SB.jump && (this.grounded || this.coyote > 0) && !jumpNow && this.blow < 0 && !this.dodgeS) { this.vy = SB.jump.vy; this.coyote = 0; this.jumpBuf = 0; this.airT = 0.2; jumpNow = true; SB.jump = null; }
    this.airT = (this.grounded || this.swimming) && !jumpNow ? 0 : this.airT + dt;
    if (this.comboGrace > 0) this.comboGrace -= dt;

    let move: THREE.Vector3;
    const prevFacing = this.facing;
    if (this.swimming && loco) {
      // Swim: turns toward the keys (~170 deg/s), breaststroke ~1.6 m/s, Shift ~2.6; no keys = treading water
      this.swimT += dt;
      if (has) this.facing += THREE.MathUtils.clamp(wrap(Math.atan2(dir.x, dir.z) - this.facing), -3 * dt, 3 * dt);
      const tv = has ? (inp.sprint ? 2.6 : 1.6) : 0;
      this.speed += (tv - this.speed) * Math.min(1, dt * (has ? 1.6 : 1.2));
      const w = THREE.MathUtils.clamp(this.speed / 1.2, 0, 1);
      this.swimW += (w - this.swimW) * Math.min(1, dt * 3);
      loco.state = 'swim'; loco.setTarget({ Swim: w, SwimIdle: 1 - w }, 0.35); loco.applyWeights(dt);
      const sw = loco.act.Swim, si = loco.act.SwimIdle;
      sw.time = (sw.time + dt * THREE.MathUtils.clamp(this.speed / 1.6, 0.5, 1.5)) % sw.getClip().duration;
      if (si) si.time = (si.time + dt) % si.getClip().duration;
      loco.mixer.update(0);
      move = new THREE.Vector3(Math.sin(this.facing), 0, Math.cos(this.facing)).multiplyScalar(this.speed);
    } else if (this.dodgeS && loco) {
      // Dodge: a 0.35 s sidestep / lean-back away from the fighter, still facing him; or the evade roll (~3 m)
      const D = this.dodgeS; D.t += dt;
      const T = D.roll ? EVADE_T : D.big ? STEP_OUT_T : DODGE_T, u = Math.min(1, D.t / T);
      const v = ((D.roll ? EVADE_DIST : D.big ? STEP_OUT_DIST : DODGE_DIST) * Math.PI / (2 * T)) * Math.sin(Math.PI * u);
      if (D.face !== null) this.facing += THREE.MathUtils.clamp(wrap(D.face - this.facing), -12 * dt, 12 * dt);
      this.speed = 0;
      if (D.roll && loco.act.Roll) {
        const ra = loco.act.Roll; ra.time = Math.min(ra.getClip().duration, u * ra.getClip().duration);
        loco.state = 'idle'; loco.setTarget({ Roll: 1 }, 0.06); loco.applyWeights(dt);
        if (D.t >= T) loco.setTarget({ Idle: 1 }, 0.2);
      } else {
        loco.state = 'idle'; loco.setTarget({ Idle: 1 }, 0.1); loco.applyWeights(dt);
        if (loco.act.Idle) loco.act.Idle.time = (loco.act.Idle.time + dt) % loco.act.Idle.getClip().duration;
      }
      loco.mixer.update(0);
      move = D.dir.clone().multiplyScalar(v);
      if (D.t >= T) this.dodgeS = null;
    } else if (this.blow >= 0 && loco) {
      // The combo: stand and throw the blow (the run's momentum bleeds off), turning during the wind-up toward
      // whoever is being punched, or the way the keys point. The clip runs on its own clock and holds its last
      // frame (on the mixer's clock it looped back into a second punch while fading out).
      const B = COMBO[this.blow];
      move = new THREE.Vector3();
      if (this.dashing && !this.blowTgt) this.dashing = false;
      // the dash (freeflow, a target far away): run at him, the strike starts once in range (or after 0.8 s)
      if (this.dashing && this.blowTgt) {
        this.dashT += dt;
        const me = this.position(), dx = this.blowTgt.x - me.x, dz = this.blowTgt.z - me.z, d = Math.hypot(dx, dz);
        this.facing += THREE.MathUtils.clamp(wrap(Math.atan2(dx, dz) - this.facing), -14 * dt, 14 * dt);
        // (13 m/s, handing over ~2.6 m out: the strike's own step-in then lunges the last stretch; at 10 m/s to 1.9 m it
        // read as a jog that stopped and then punched, QA 7 Dec)
        // (hands over where the strike's own step-in can still close the gap: a 1-2's jab comes 0.23 s in, and from
        // 2.6 m it fell 0.45 m short)
        const H0 = B.hits?.[0], over = H0 ? Math.min(2.6, Math.hypot(H0.reach, H0.lat) + 0.12 + 6 * H0.t) : 2.6;
        if (d > over && this.dashT < 0.7) {
          loco.state = 'run'; loco.setTarget({ Sprint: 1 }, 0.06); loco.applyWeights(dt);
          const sa = loco.act.Sprint; if (sa) sa.time = (sa.time + dt * 1.7) % sa.getClip().duration;
          loco.mixer.update(0);
          this.speed = 13;
          move = new THREE.Vector3(dx / d, 0, dz / d).multiplyScalar(13);
        } else { this.dashing = false; this.blowT = 0; loco.setTarget({ [B.clip]: 1 }, 0.06); }
      }
      if (!this.dashing) {
      this.blowT += dt;
      this.speed *= Math.exp(-8 * dt);
      // lock-on: during the wind-up, step to where THIS blow's fist / foot / knee lands on him (its measured reach:
      // in, or back when too close), turned so that limb, not the chest, lines up with him (Diogo, 7 Dec: "make sure
      // they contact correctly on the NPC")
      let lunge: THREE.Vector3 | null = null;
      const H = B.hits?.[this.hitIdx], tHit = H ? H.t : B.hit;
      // (where he is now: a 1-2's jab shoves him back, and the cross aimed at where he stood fell 0.5 m short)
      if (this.blowTgt && this.meleeTrack) { const n = this.meleeTrack(this.blowTgt); if (n) this.blowTgt.set(n.x, this.blowTgt.y, n.z); }
      if (this.blowTgt && this.blowT < tHit) {
        const me = this.position(), dx = this.blowTgt.x - me.x, dz = this.blowTgt.z - me.z, d = Math.hypot(dx, dz);
        // (never closer than two bodies allow: a knee's reach put him half inside the man, QA 7 Dec)
        const D = Math.max(MIN_GAP, H ? Math.hypot(H.reach, H.lat) + (H.y > 1.35 ? CONTACT_DEPTH : CONTACT_DEPTH_BODY) : PUNCH_RANGE);
        if (d < Math.max(LOCK_RANGE + 0.5, 3.4)) {
          this.blowYaw = Math.atan2(dx, dz) - (H ? Math.atan2(H.lat, Math.max(0.05, H.reach)) : 0);
          if (Math.abs(d - D) > 0.03) {
            // (arriving 0.06 s before the hit: aimed at the hit itself, the body's smoothed motion got there ~15 cm short)
            const v = THREE.MathUtils.clamp((d - D) / Math.max(0.05, tHit - this.blowT - 0.06), -3, 9);
            lunge = new THREE.Vector3(dx / d, 0, dz / d).multiplyScalar(v);
          }
        }
      }
      const want = this.blowYaw ?? (has ? Math.atan2(dir.x, dir.z) : null);
      if (want !== null && this.blowT < tHit) this.facing += THREE.MathUtils.clamp(wrap(want - this.facing), -12 * dt, 12 * dt);
      const a = loco.act[B.clip];
      if (a) a.time = Math.min(a.getClip().duration, this.blowT * (B.speed ?? 1));
      loco.applyWeights(dt); loco.mixer.update(0);
      // contact IK: over the last 0.12 s the striking fist / foot is drawn onto the part of him it's meant for (his
      // face, chest, belly or thigh) and let go just after; the step-in has to bring it within ~0.3 m (no stretching
      // a limb across the gap). The knee strike lands as the clip has it.
      if (H && this.blowTgt && this.model && this.meleeAim && !/Calf/.test(H.limb)) {
        const S = THREE.MathUtils.smoothstep;
        const w0 = S(this.blowT, tHit - 0.12, tHit) * (1 - S(this.blowT, tHit + 0.04, tHit + 0.16));
        const end = this.model.getObjectByName(H.limb), mid = end?.parent, top = mid?.parent;
        if (w0 > 0.01 && end && mid && top) {
          const P = this.meleeAim(this.blowTgt, B.aim === 'body' ? Math.min(H.y, 1.2) : H.y, this.position());
          if (P) {
            this.model.updateMatrixWorld(true);
            const E = end.getWorldPosition(new THREE.Vector3()), M = mid.getWorldPosition(new THREE.Vector3()), T0 = top.getWorldPosition(new THREE.Vector3());
            // (a punch lands with the knuckles, ~8 cm past the wrist the chain ends at: steered by the wrist, every
            // head shot went 5-7 cm into the face)
            const K = this.strikePoint(H.limb), tgtW = K ? P.clone().sub(K.sub(E)) : P;
            const w = w0 * THREE.MathUtils.clamp(1 - (E.distanceTo(tgtW) - 0.3) / 0.25, 0, 1);
            twoBone(top, mid, end, tgtW, M.sub(T0.add(E).multiplyScalar(0.5)), w);
          }
        }
      }
      if (B.hits) {
        // each blow in the clip lands as it connects (a 1-2: twice)
        while (this.hitIdx < B.hits.length && this.blowT >= B.hits[this.hitIdx].t) { this.blowLanded = true; this.land(B, B.hits[this.hitIdx]); this.hitIdx++; }
      } else if (!this.blowLanded && this.blowT >= B.hit) { this.blowLanded = true; this.land(B); }
      if (this.blowQueued && this.blowT >= B.chain) {
        // freeflow: the next target the keys point at, a fresh move; the old combo: the next in line
        if (COMBO.length > 3 && this.blowKind === 'combo') { const t = this.meleeTarget?.(this.position(), this.keyYaw ?? this.facing, FREE_RANGE) ?? null; this.startBlow(this.pickMove(t), 'combo', t ?? undefined); }
        else this.startBlow((this.blow + 1) % COMBO.length);
      }
      else if (this.blowT >= B.end) {
        this.comboNext = (this.blow + 1) % COMBO.length; this.comboGrace = COMBO_GRACE; this.blow = -1;
        loco.state = 'idle'; loco.t = 0; loco.setTarget({ Idle: 1 }, 0.25);
      }
      move = lunge ?? new THREE.Vector3(Math.sin(this.facing), 0, Math.cos(this.facing)).multiplyScalar(this.speed);
      }
    } else if (loco && (this.aimingNow || this.crouched)) {
      // Aiming: the chest stays on the aim, the legs walk the way the keys say. Forward-ish (up to ~115° off the
      // aim) the legs turn toward the step, at most 70° off the aim, and walk it; backward-ish they face the aim side
      // and play the walk backwards. The spine twists the rest (see `twist`), so nothing glides sideways.
      // Crouched without aiming: the body turns toward the step and walks it (no start / stop / turn clips).
      let legYaw = this.aimingNow ? this.aimYaw : this.facing;
      if (has && this.aimingNow) {
        const rel = wrap(Math.atan2(dir.x, dir.z) - this.aimYaw), ar = Math.abs(rel);
        if (ar > 2.0) this.aimBack = true; else if (ar < 1.75) this.aimBack = false;
        legYaw = this.aimYaw + THREE.MathUtils.clamp(this.aimBack ? wrap(rel - Math.PI) : rel, -1.22, 1.22);
      } else { this.aimBack = false; if (has) legYaw = Math.atan2(dir.x, dir.z); }
      const turn = wrap(legYaw - this.facing) * Math.min(1, dt * 10);
      this.facing += this.aimingNow ? turn : THREE.MathUtils.clamp(turn, -9 * dt, 9 * dt);
      const fwd = new THREE.Vector3(Math.sin(this.facing), 0, Math.cos(this.facing));
      const out = loco.update(dt, { dir: has ? fwd : null, gait: crRun ? 'jog' : 'walk', facing: this.facing, speed: this.speed, grounded: this.grounded, air: this.airT, jumpNow, back: has && this.aimBack, strafe: true });
      // crouched: the walk cycle (the jog with Shift) runs at the crouch's pace (its stride stays planted); from a run
      // the speed bleeds off over the crouch's blend, not in one step
      const cap = this.crouched ? (this.aimingNow ? CR_AIM_SPEED : crRun ? CR_RUN : CR_SPEED) + (1 - this.crW) * 6 : 1.6;
      this.speed = Math.min(out.speed, cap);
      move = has ? dir.clone().multiplyScalar(this.speed) : new THREE.Vector3();
    } else if (loco) {
      const out = loco.update(dt, { dir: has ? dir : null, gait, facing: this.facing, speed: this.speed, grounded: this.grounded, air: this.airT, jumpNow, boost: SB.boost });
      this.facing = out.facing; this.speed = out.speed;
      move = out.rm ? out.rm.divideScalar(Math.max(dt, 1e-4)) : new THREE.Vector3(Math.sin(this.facing), 0, Math.cos(this.facing)).multiplyScalar(this.speed);
    } else {
      // Model still loading: plain movement.
      this.speed = has ? 4.6 : 0;
      if (has) this.facing = Math.atan2(dir.x, dir.z);
      move = has ? dir.clone().multiplyScalar(3.4) : new THREE.Vector3();
    }
    // the sports: a heading to turn to (a kick's direction, the hoop), the drift through the air, a side step
    if (SB.face !== null && loco && this.blow < 0 && !this.dodgeS) {
      this.facing = wrap(this.facing + THREE.MathUtils.clamp(wrap(SB.face - this.facing), -SB.faceRate * dt, SB.faceRate * dt));
      if (!SB.airV && !SB.slide && this.grounded && loco.state === 'move') move = new THREE.Vector3(Math.sin(this.facing), 0, Math.cos(this.facing)).multiplyScalar(this.speed);
    }
    if (SB.airV && (jumpNow || !this.grounded)) move = SB.airV.clone();
    if (SB.slide) move = move.clone().add(SB.slide);
    if (loco) this.crouchLayer(dt, has, crRun);
    for (const b of this.posed) b.q.copy(b.bone.quaternion);
    this.poseOk = this.posed.length > 0;
    this.jumpShape(dt);
    if (this.model && this.crLift !== 0) this.model.position.y += this.crLift;
    if (this.dodgeS && !this.dodgeS.roll) {
      // the upper body leans away from the blow (spine + neck), on a sine over the move
      const D = this.dodgeS, env = Math.sin(Math.PI * Math.min(1, D.t / DODGE_T));
      this.mesh.updateMatrixWorld(true);
      const ax = new THREE.Vector3(0, 1, 0).cross(D.dir).normalize().negate();   // tips the top along dir
      for (const [n, k] of [['Bip01_Spine', 0.16], ['Bip01_Spine1', 0.18], ['Bip01_Spine2', 0.14], ['Bip01_Neck', 0.08]] as const) { const b = this.bones[n]; if (b) rotW(b, ax, k * env); }
    }
    // a blow taken: the head snaps back and away / the trunk folds, layered on the animation (reset each step)
    if (this.react) {
      const r = this.react; r.t += dt;
      const env = r.t < 0.06 ? r.t / 0.06 : Math.exp(-(r.t - 0.06) * (r.kind === 'head' ? 6 : 3.2));
      if (r.t > 1.2) this.react = null;
      else {
        this.mesh.updateMatrixWorld(true);
        const F = new THREE.Vector3(Math.sin(this.facing), 0, Math.cos(this.facing)), A = new THREE.Vector3(0, 1, 0).cross(F).normalize(), U = new THREE.Vector3(0, 1, 0);
        const B = this.bones;
        if (r.kind === 'head') {
          if (B.Bip01_Neck) rotW(B.Bip01_Neck, A, -0.22 * env);
          if (B.Bip01_Head) { rotW(B.Bip01_Head, A, -0.3 * env); rotW(B.Bip01_Head, U, r.side * 0.32 * env); }
          if (B.Bip01_Spine1) rotW(B.Bip01_Spine1, A, -0.07 * env);
        } else {
          if (B.Bip01_Spine) rotW(B.Bip01_Spine, A, 0.28 * env);
          if (B.Bip01_Spine1) rotW(B.Bip01_Spine1, A, 0.3 * env);
        }
      }
    }
    // Turn rate and acceleration for the body lean.
    const turnRate = wrap(this.facing - prevFacing) / Math.max(dt, 1e-4);
    this.turn += (turnRate - this.turn) * Math.min(1, dt * 7);
    const ds = this.speed - this.prevSpeed; this.prevSpeed = this.speed;
    this.accel += (ds / Math.max(dt, 1e-4) - this.accel) * Math.min(1, dt * 6);
    if (!this.swimming) this.vy = this.grounded && this.vy < 0 ? -1 : this.vy - 9.81 * dt;
    else {
      // floats: the water stops a dive within ~1 m, then he bobs up to head-and-shoulders out (feet ~1.35 m down)
      const feet = this.body.translation().y - HALF, want = WATER_LEVEL - SWIM_FEET + 0.04 * Math.sin(this.swimT * 2.2);
      this.vy += (THREE.MathUtils.clamp((want - feet) * 2.2, -1.5, 1.2) - this.vy) * Math.min(1, dt * 3.5);
    }
    // A long fall (GTA: off a roof, a wall, the quay): past ~4 m of free fall the body goes limp-ish and flails
    // (the ragdoll's thrown mode), lands, and stays down longer the harder it hit.
    // (not into deep water: he splashes in and swims; land never lies under WATER_LEVEL + 0.45, and groundY there answers the surface)
    // (what's below: a ray at the solid world. Water, or nothing found right by a quay face, = he falls in and swims;
    // groundY answered null there and the ragdoll fired on the way into the marina)
    let fallG: number | null = null, intoWater = false;
    if (!this.grounded && this.vy < -8.8 && !this.swimming) {
      const me = this.mesh.position, RR = this.phys.R;
      const fh = this.phys.world.castRay(new RR.Ray({ x: me.x, y: me.y + 0.5, z: me.z }, { x: 0, y: -1, z: 0 }), 40, true, undefined, undefined, this.collider);
      fallG = fh ? me.y + 0.5 - fh.timeOfImpact : null;
      intoWater = fallG === null || fallG < WATER_LEVEL + 0.3;
    }
    if (!this.grounded && this.vy < -8.8 && !this.trav && !this.cover && !this.down && !this.swimming && !intoWater) {
      const v = this.vel.clone().setY(this.vy);
      // how far is still left to fall (ground under the body): a 6 m drop stays down ~0.6 s longer, 14 m+ ~3 s
      const me = this.mesh.position, g = fallG;
      const left = g === null ? 0 : Math.max(0, me.y - g);
      if (this.knockDown(v, true, { kind: 'car' })) { this.down!.hold = Math.min(3, left * 0.3); return; }
    }

    // an outside shove (taking a punch): a short slide back on top of whatever the legs are doing
    if (this.shoveV.lengthSq() > 1e-4) { move = move.clone().add(this.shoveV); this.shoveV.multiplyScalar(Math.exp(-7 * dt)); }
    const desired = { x: move.x * dt, y: this.vy * dt, z: move.z * dt };
    // Right after a teleport the collider is stale until the physics steps: don't move.
    if (this.holdFrames > 0) { this.holdFrames--; desired.x = desired.y = desired.z = 0; this.vy = 0; }
    // Kerbs and steps met at an angle: Rapier's autostep only climbs a step met head-on (at an angle the capsule
    // slides along the edge). The ground just past the capsule's front, straight ahead and fanned out to the sides
    // (wherever the capsule can touch the edge first), 3-36 cm above the feet: lift onto it this frame.
    const dh0 = Math.hypot(desired.x, desired.z);
    if (this.grounded && dh0 > 1e-4 && this.vy <= 0.5 && !this.down) {
      const pp = this.body.translation(), feet = pp.y - HALF, ux = desired.x / dh0, uz = desired.z / dh0;
      const fixed = (c: { parent(): { isFixed(): boolean } | null }) => { const b = c.parent(); return !b || b.isFixed(); };
      let lift = 0;
      for (const ang of [0, 0.61, -0.61, 1.05, -1.05]) {
        const cs = Math.cos(ang), sn = Math.sin(ang), dx = ux * cs - uz * sn, dz = ux * sn + uz * cs, r = 0.4 + dh0;
        const o = { x: pp.x + dx * r, y: feet + 0.45, z: pp.z + dz * r };
        const hit = this.phys.world.castRay(new R.Ray(o, { x: 0, y: -1, z: 0 }), 0.6, true, undefined, undefined, this.collider, undefined, fixed as never);
        if (!hit) continue;
        const step = 0.45 - hit.timeOfImpact;
        if (step > 0.03 && step < 0.36) lift = Math.max(lift, step);
      }
      if (lift > 0) desired.y = Math.max(desired.y, lift + 0.01);
    }
    this.kcc.computeColliderMovement(this.collider, desired, undefined, NOT_RAGDOLL);
    let c = this.kcc.computedMovement();
    // Snagged on a triangle seam (no real wall ahead): retry lifted a few cm so the run never stalls.
    const dh = Math.hypot(desired.x, desired.z);
    if (this.grounded && dh > 1e-3 && Math.hypot(c.x, c.z) < dh * 0.6) {
      const pp = this.body.translation();
      const wall = this.phys.world.castRay(new R.Ray({ x: pp.x, y: pp.y - 0.35, z: pp.z }, { x: desired.x / dh, y: 0, z: desired.z / dh }), 0.32 + dh + 0.05, true, undefined, undefined, this.collider);
      if (!wall) { this.kcc.computeColliderMovement(this.collider, { x: desired.x, y: Math.max(desired.y, 0) + 0.05, z: desired.z }, undefined, NOT_RAGDOLL); c = this.kcc.computedMovement(); }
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
    if (this.swimming) footY = np.y - HALF + THREE.MathUtils.lerp(SWIM_DRAW[0], SWIM_DRAW[1], this.swimW);   // in the water: drawn from the floating body, not the bed
    this.footY = this.footY === undefined || this.airT > 0.25 || this.swimming ? footY : this.footY + (footY - this.footY) * Math.min(1, dt * 18);
    this.mesh.position.set(np.x, this.footY, np.z);

    // Lean into turns and acceleration on springs; chest and head follow a beat later.
    const moving = loco?.state === 'move';
    const S = this.spr;
    const leanZ = spring(S.z, moving ? THREE.MathUtils.clamp(-this.turn * this.speed * 0.022, -0.2, 0.2) : 0, dt, 11.5, 0.76);
    const leanX = spring(S.x, moving ? THREE.MathUtils.clamp(this.accel * 0.02, -0.07, 0.09) : 0, dt, 10, 0.74);
    if (this.scopeYaw !== null && this.held) this.facing += wrap(this.scopeYaw - this.facing) * Math.min(1, dt * 10);   // binoculars up: turn to the view
    this.mesh.rotation.set(leanX, this.facing, leanZ, 'YXZ');
    if (this.model) {
      this.mesh.updateMatrixWorld(true);
      const chest = spring(S.cz, leanZ, dt, 9, 0.72), headZ = spring(S.hz, chest, dt, 8, 0.8);
      const fwdV = new THREE.Vector3(Math.sin(this.facing), 0, Math.cos(this.facing));
      const sp2 = this.bones.Bip01_Spine2, hd = this.bones.Bip01_Head, nk = this.bones.Bip01_Neck;
      if (sp2) rotW(sp2, fwdV, (chest - leanZ) + leanZ * 0.25);
      if (hd) rotW(hd, fwdV, -leanZ * 0.6 - (headZ - leanZ) * 0.5);
      // Gun in hand: the chest held steady on the body, the walk's roll and sway filtered out of it (its slow
      // changes, a crouch or a lean, still come through), so the arms hold the gun out from still shoulders instead
      // of riding every step. Full while aiming, half carrying it.
      if (sp2?.parent) {
        const mq = this.mesh.getWorldQuaternion(new THREE.Quaternion());
        const cur = mq.clone().invert().multiply(sp2.getWorldQuaternion(new THREE.Quaternion()));
        if (!this.chestOk) { this.chestQ.copy(cur); this.chestOk = true; }
        else this.chestQ.slerp(cur, 1 - Math.exp(-dt * 1.5));
        const hold = this.active && this.weapon === 'pistol' ? Math.max(0.92 * this.aimW, 0.55 * this.drawT) : 0;
        if (hold > 0.01) {
          const local = sp2.parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(mq.multiply(this.chestQ));
          sp2.quaternion.slerp(local, hold);
          sp2.updateMatrixWorld(true);
        }
      }
      // Aiming with the legs turned toward the step: the spine twists the chest back onto the aim (eased out when
      // the aim ends, while the legs take the body round).
      const twistT = this.aimingNow && this.active ? THREE.MathUtils.clamp(wrap(this.aimYaw - this.facing), -1.4, 1.4) : 0;
      this.spineTwist += (twistT - this.spineTwist) * Math.min(1, dt * 20);
      if (Math.abs(this.spineTwist) > 1e-3) {
        const yUp = new THREE.Vector3(0, 1, 0);
        for (const n of ['Bip01_Spine', 'Bip01_Spine1', 'Bip01_Spine2']) { const b = this.bones[n]; if (b) rotW(b, yUp, this.spineTwist / 3); }
      }
      // aiming: the stance takes the upper body over (chest locked to the aim; the head down the sights) on every
      // drawn frame, after the camera (aimFrame); here the head stops following the camera on its own. While a
      // reload or the silencer blends the aim out, the stance goes on here.
      const stW = this.stance && this.weapon === 'pistol' && this.active ? this.aimW : 0;
      if (stW > 0.005 && this.act) this.aimStance(stW);
      // Head (and a little of the neck) turns toward where the camera looks.
      // Fades out as the camera swings round behind the body (a hard cut-off at 1.9 rad flipped the head between
      // full left, straight and full right when the camera sat near that angle).
      const d = wrap(inp.camYaw - this.facing - this.spineTwist);
      const tgt = THREE.MathUtils.clamp(d, -1.1, 1.1) * (1 - THREE.MathUtils.smoothstep(Math.abs(d), 1.5, 2.3));
      this.headYaw += (tgt - this.headYaw) * Math.min(1, dt * 5);
      const up = new THREE.Vector3(0, 1, 0);
      if (nk) rotW(nk, up, this.headYaw * 0.35 * (1 - stW));
      if (hd) rotW(hd, up, this.headYaw * 0.55 * (1 - stW));
    }
    this.footIK(dt);
    this.sportLayer();
    this.vel.copy(this.mesh.position).sub(V.p0).divideScalar(Math.max(dt, 1e-4));
    this.updateWeapon(dt);
    this.updateCigar(dt);
    this.updateHeld(dt);
    this.applyPoseBlend(dt);
    this.keepLegs();
    if (this.debugPose && this.model && this.aimClips[this.debugPose]) {
      for (const { bone, q } of clipPose(this.model, this.aimClips[this.debugPose], 0, UPPER_BODY)) bone.quaternion.copy(q);
      this.model.updateMatrixWorld(true);
    }
    // the pose the aim goes on top of, each drawn frame
    this.aimReady = false;
    if (this.stance && this.aimW > 0.005 && this.weapon === 'pistol' && this.active && !this.act && !this.down && this.gunM && this.ik) {
      if (!this.aimSnap.length) this.aimSnap = this.aimBones().map((b) => ({ b, q: new THREE.Quaternion() }));
      for (const s of this.aimSnap) s.q.copy(s.b.quaternion);
      this.aimReady = true;
    }
    V.p1.copy(this.mesh.position); V.f1 = this.facing; V.x1 = this.mesh.rotation.x; V.z1 = this.mesh.rotation.z; V.c1 = this.crW;
  }

  /**
   * Inertial hand-over between two pose sources (the gait with its foot IK / head look / arms, and the procedural
   * vault): the last shown pose is kept and eased into the new one over `dur`, so nothing jumps on the switch.
   */
  private pb: { q: THREE.Quaternion[]; t: number; dur: number } | null = null;
  private allBones: THREE.Object3D[] = [];
  private travLast: THREE.Quaternion[] = [];
  private pbNext: { q: THREE.Quaternion[]; t: number; dur: number } | null = null;
  private snapPose(dur: number, use = true) {
    if (!this.model) return null;
    if (!this.allBones.length) this.model.traverse((o) => { if ((o as THREE.Bone).isBone) this.allBones.push(o); });
    const P = { q: this.allBones.map((b) => b.quaternion.clone()), t: 0, dur };
    if (use) this.pb = P;
    return P;
  }
  private applyPoseBlend(dt: number) {
    const P = this.pb; if (!P || !this.model) return;
    P.t += dt;
    const a = THREE.MathUtils.smoothstep(P.t, 0, P.dur);
    if (a >= 1) { this.pb = null; return; }
    this.allBones.forEach((b, i) => { b.quaternion.copy(P.q[i].clone().slerp(b.quaternion, a)); });
    this.model.updateMatrixWorld(true);
  }

  // ---- Vault / step-up / mantle (GTA V / RDR2 style), procedural on the rig: no clips for these exist in the
  // library, so the body follows a hand-authored path (keyed in seconds against the obstacle's real edge, top and
  // depth), the hands are IK'd flat onto the real top surface (each found by a ray under it) and stay there until
  // the shoulder can no longer reach (then they peel off), the feet are IK'd to authored targets (planted ones stay
  // put in the world), the torso leans / rolls over the pelvis, and it hands back to the run with the gait phase
  // matched to the landing foot. Variants by what's in front (heights from the feet):
  //   vault  0.45-1.2 m and thin (a far side to drop to): both hands down, legs swing over to the right, land running
  //   step   0.45-1.1 m and deep: hands down, the right foot steps up onto it, the left follows, stand on top
  //   mantle 1.1-2.0 m and deep: a hop, hands on the edge, a foot on the wall, pull and push up, a knee onto the top,
  //          stand up
  private trav: Trav | null = null;
  private climbClips: Record<string, ClimbClip> = {};
  /** Load + retarget the Mixamo climbs (onto `model`: an untouched copy of the character's rig) and find, in each, the moment and place the hands land on the edge. */
  /** The freeflow moves (FIGHT_MOVES): each BVH retargeted in place onto the bind-pose rig, played on the live model. */
  private async loadFight(model: THREE.Object3D) {
    const rest = SkeletonUtils.clone(model);   // (the rest pose, before any retarget poses the rig)
    this.fightRig = { model, rest };
    // the hand-animated jab / cross / power straight: where their fists are at the hit
    for (const B of COMBO.slice(0, 3)) {
      const a = this.loco?.act[B.clip]; if (!a) continue;
      const h = measureContact(a.getClip(), rest, B.hit * (B.speed ?? 1));
      if (h) B.hits = [{ ...h, t: B.hit }];
    }
    for (const M of FIGHT_MOVES) await this.addFightMove(M, '/assets/chars/lafan/fight_' + M.file + '.bvh');
    await this.loadFightPack();
  }
  /** The baked moves (PACK_MOVES, tools/fight-bake.mjs): ready clips, no retarget at load. */
  private async loadFightPack() {
    try {
      const txt = await new THREE.FileLoader().loadAsync('/assets/chars/fight_pack.json') as string;
      const pack = JSON.parse(txt) as { moves: { M: FightMove; clip: THREE.AnimationClipJSON; hits: FightContact[] }[] };
      for (const e of pack.moves) {
        const clip = THREE.AnimationClip.parse(e.clip);
        if (this.loco?.act[clip.name]) continue;
        this.addFightAction(e.M, clip, e.hits);
      }
    } catch (e) { console.warn('fight pack', e); }
  }
  private fightRig: { model: THREE.Object3D; rest: THREE.Object3D } | null = null;
  /** One fight move from a cut BVH (tools/bvh-cut.mjs: the hit 0.45 s in), retargeted, fitted and added to the
   *  freeflow as 'Fight_<file>'. Public for the tools (tools/fight-reel.mjs films candidate moves with it). */
  async addFightMove(M: FightMove, url: string): Promise<boolean> {
    const name = 'Fight_' + M.file, R = this.fightRig;
    if (!R || !this.loco) return false;
    if (this.loco.act[name]) return true;
    try {
      const r = await new BVHLoader().loadAsync(url);
      const src = new THREE.Group(); src.add(r.skeleton.bones[0]);
      // (Blender writes its BVH Z-up: the moves animated on our own rig, tools/fight-anim/author.py, stand up here)
      if (M.zUp) { src.rotation.x = -Math.PI / 2; src.updateMatrixWorld(true); }
      const AU = THREE.AnimationUtils, nF = Math.round(r.clip.duration * 30) + 1;
      const clips = [AU.subclip(r.clip, 'A_TPose', 0, 2, 30), AU.subclip(r.clip, name, 2, nF, 30)];
      const c = retargetClips(src, clips, R.model, [name], 30, { root: { [name]: 'inplace' } })[name];
      if (!c || !this.loco) return false;
      this.pushFightClip(M, c);
      return true;
    } catch (e) { console.warn('fight move', M.file, e); return false; }
  }
  /** A retargeted fight clip fitted (placed, aimed, grounded) and added to the freeflow, times in game seconds at
   *  the move's speed (the cuts put the hit 0.45 s in). */
  private pushFightClip(M: FightMove, c: THREE.AnimationClip) {
    if (!this.loco || !this.fightRig) return;
    const auto = (M.hitT ?? 0.45) < 0;
    const hits = fitFightClip(c, this.fightRig.rest, !!M.kick, M.hitT ?? 0.45, { limb: M.limb, count: M.count });
    if (!hits.length) return;
    // a library clip: cut to the strike (from a little before the first blow to a little after the last)
    let clip = c, t0 = 0;
    if (auto) {
      t0 = Math.max(0, hits[0].t - (M.lead ?? (M.kick ? 0.55 : 0.4)));
      const t1 = Math.min(c.duration, hits[hits.length - 1].t + (M.tail ?? 0.6));
      clip = THREE.AnimationUtils.subclip(c, c.name, Math.round(t0 * 30), Math.round(t1 * 30), 30);
    }
    this.addFightAction(M, clip, hits.map((h) => ({ ...h, t: h.t - t0 })));
  }
  /** A ready fight clip (fitted, cut) into the mixer and the freeflow; `hits` in clip seconds. */
  private addFightAction(M: FightMove, clip: THREE.AnimationClip, hits: FightContact[]) {
    if (!this.loco) return;
    const a = this.loco.mixer.clipAction(clip); a.play(); a.setEffectiveWeight(0); a.timeScale = 0;
    this.loco.act[clip.name] = a; this.loco.w.set(a, 0);
    const sp = M.speed, last = hits[hits.length - 1].t;
    const end = (M.hitT ?? 0.45) < 0 ? clip.duration : M.tail !== undefined ? Math.min(clip.duration, last + M.tail) : Math.min(clip.duration, 0.98);
    COMBO.push({ clip: clip.name, hit: hits[0].t / sp, chain: (last + 0.17) / sp, end: end / sp, push: M.push, knock: M.knock, aim: M.aim, stop: M.stop, speed: sp, range: M.range, kick: M.kick,
      hits: hits.map((h) => ({ ...h, t: h.t / sp })) });
  }
  /** One fight move from a glb clip library (e.g. Quaternius UAL2's Melee_Hook), retargeted, fitted and added as
   *  'Fight_<file>' (`clip` = the clip's name in the library; the hit taken at 0.45 s in, as the BVH cuts). */
  async addGlbMove(M: FightMove, url: string, clip: string): Promise<boolean> {
    const name = 'Fight_' + M.file, R = this.fightRig;
    if (!R || !this.loco) return false;
    if (this.loco.act[name]) return true;
    try {
      const g = await gltfLoader().loadAsync(url);
      const src = g.animations.find((a) => a.name === clip);
      if (!src) return false;
      // (the library's rest pose for the retarget: 'A_TPose' (Quaternius) or 'TPose' (Cosindra))
      const tp = g.animations.filter((a) => a.name === 'A_TPose' || a.name === 'TPose').slice(0, 1).map((a) => { const t = a.clone(); t.name = 'A_TPose'; return t; });
      const c = retargetClips(g.scene, [...tp, src.clone()], R.model, [clip], 30, { root: { [clip]: 'inplace' } })[clip];
      if (!c || !this.loco) return false;
      c.name = name;
      this.pushFightClip(M, c);
      return true;
    } catch (e) { console.warn('fight move', M.file, e); return false; }
  }
  /** Tools: throw one named move (a COMBO clip) on the spot (at no one), or at `tgt` (a man's position: stepped to
   *  and aimed at as in a fight). Its length in seconds, or 0. */
  demoMove(clip: string, tgt?: THREE.Vector3): number {
    const i = COMBO.findIndex((B) => B.clip === clip);
    if (i < 0 || !this.loco?.act[clip] || !this.active) return 0;
    this.dodgeS = null; this.blow = -1; this.dashing = false;
    this.startBlow(i, 'combo', tgt);
    if (!tgt) { this.blowTgt = null; this.blowYaw = null; }
    return COMBO[i].end;
  }
  /** Tools (tools/fight-bake.mjs): a loaded fight move as the game's pack stores it (the fitted, cut clip and its
   *  contacts in clip seconds), or null. */
  fightBake(clip: string) {
    const B = COMBO.find((b) => b.clip === clip), a = this.loco?.act[clip];
    if (!B || !a || !B.hits) return null;
    const sp = B.speed ?? 1;
    return { clip: THREE.AnimationClip.toJSON(a.getClip()), hits: B.hits.map((h) => ({ ...h, t: h.t * sp })) };
  }
  /** Tools: a fight move's measured contacts (game seconds, metres). */
  fightHits(clip: string) { return COMBO.find((B) => B.clip === clip)?.hits ?? null; }
  /** Tools: the clip names the freeflow can throw. */
  get fightClips() { return COMBO.map((B) => B.clip); }

  private async loadClimbs(model: THREE.Object3D) {
    const g = await gltfLoader().loadAsync('/assets/chars/climb.glb');
    const names = g.animations.map((a) => a.name);
    const out = retargetClips(g.scene, g.animations, model, names, 30, { root: Object.fromEntries(names.map((n) => [n, 'still'])) });
    for (const name of names) {
      const c = out[name], rp = c?.userData?.rootPath as { fwd: Float32Array; up: Float32Array; feet: Float32Array; handF: Float32Array; handY: Float32Array } | undefined;
      if (!c || !rp || !this.loco) continue;
      const n = rp.fwd.length, hf = new Float32Array(n), hy = new Float32Array(n);
      for (let k = 0; k < n; k++) { hf[k] = rp.fwd[k] + rp.handF[k]; hy[k] = rp.up[k] + rp.handY[k]; }
      // the hands are on the edge: high (over 75% of their top height) and as still as they get there (the first
      // 4-frame window within 0.15 m/s of the stillest one)
      let maxY = 0; for (let k = 0; k < n; k++) maxY = Math.max(maxY, hy[k]);
      const sp = (k: number) => { let v = 0; for (let j = k; j < k + 4; j++) v += Math.hypot(hf[j + 1] - hf[j], hy[j + 1] - hy[j]) * 30 / 4; return v; };
      let best = Infinity;
      for (let k = 0; k + 4 < n; k++) if (hy[k] > 0.75 * maxY) best = Math.min(best, sp(k));
      let k0 = -1;
      for (let k = 0; k + 4 < n && k0 < 0; k++) if (hy[k] > 0.75 * maxY && sp(k) < best + 0.15) k0 = k;
      if (k0 < 0 || best > 1.5) { console.warn('climb clip: no edge contact found', name, best); continue; }
      let eF = 0, eY = 0; for (let j = k0; j < k0 + 4; j++) { eF += hf[j] / 4; eY += hy[j] / 4; }
      const a = this.loco.mixer.clipAction(c); a.play(); a.setEffectiveWeight(0); a.timeScale = 0;
      this.loco.act[name] = a; this.loco.w.set(a, 0);
      this.climbClips[name] = { name, dur: c.duration, fwd: rp.fwd, up: rp.up, feet: rp.feet, hf, hy, tc: k0 / 30, eF, eY, ground: name === 'Climb_Run', base: name === 'Climb_Run' ? Math.min(...Array.from(rp.feet.slice(0, 6))) : 0 };
    }
    // the waist-high moves: real parkour mocap, Ubisoft LaFAN1 (obstacle-course takes; Diogo's call to use them,
    // CC BY-NC-ND, credited in README), cut to small BVH files by tools/bvh-cut.mjs: the take's T-pose (the rest) twice,
    // then the move
    // (the walking takes dragged the legs through the wall top / face: the running ones serve at any pace)
    const lafan: [string, string, 'vault' | 'step'][] = [['Vault_Run', 'vault_run', 'vault'], ['Step_Run', 'step_run', 'step']];
    for (const [name, file, key] of lafan) {
      try {
        const r = await new BVHLoader().loadAsync('/assets/chars/lafan/' + file + '.bvh');
        const src = new THREE.Group(); src.add(r.skeleton.bones[0]);
        const AU = THREE.AnimationUtils, nF = Math.round(r.clip.duration * 30) + 1;
        const clips = [AU.subclip(r.clip, 'A_TPose', 0, 2, 30), AU.subclip(r.clip, name, 2, nF, 30)];
        const c = retargetClips(src, clips, model, [name], 30, { root: { [name]: 'still' } })[name];
        const rp = c?.userData?.rootPath as { fwd: Float32Array; up: Float32Array; feet: Float32Array; footF: Float32Array; footY: Float32Array; turn: number } | undefined;
        if (!c || !rp || !this.loco) continue;
        const n = rp.fwd.length, base = Math.min(...Array.from(rp.feet.slice(0, 6)));
        const wy = (k: number, j: number) => rp.up[k] + rp.footY[k * 2 + j] - base;
        let tk = 0, eF = 0, eY = 0;
        if (key === 'vault') {
          for (let k = 0; k < n; k++) { const lo = Math.min(wy(k, 0), wy(k, 1)); if (lo > eY) { eY = lo; tk = k; } }
          eF = rp.fwd[tk];
        } else {
          eY = rp.up[n - 1] + rp.feet[n - 1] - base;
          for (let k = 0; k < n; k++) { const j = wy(k, 0) > wy(k, 1) ? 0 : 1; if (wy(k, j) >= 0.9 * eY) { tk = k; eF = rp.fwd[k] + rp.footF[k * 2 + j]; break; } }
        }
        let exitV = Math.max(0, rp.fwd[n - 1] - rp.fwd[Math.max(0, n - 7)]) * 5, cut: number | undefined;
        if (key === 'vault') {
          // the take stumbles after it lands (Diogo 5 Dec: 'he stumbles when he hits the ground and loses the
          // momentum'): end ~0.1 s after the first foot is down again and go straight on into the run at that speed
          for (let k = tk + 3; k < n; k++) if (Math.min(wy(k, 0), wy(k, 1)) < 0.06) {
            const kc = Math.min(n - 1, k + 3); cut = kc / 30;
            exitV = Math.max(exitV, (rp.fwd[Math.min(n - 1, kc + 2)] - rp.fwd[Math.max(0, kc - 4)]) * 5);
            break;
          }
        }
        if (key === 'step') {
          // the step-up takes stumble on too after both feet are up (Diogo 5 Dec): end ~0.1 s after the trailing foot
          // reaches the top and run on at that speed
          for (let k = tk + 3; k < n; k++) if (Math.min(wy(k, 0), wy(k, 1)) >= 0.85 * eY) {
            const kc = Math.min(n - 1, k + 3); cut = kc / 30;
            exitV = Math.max(exitV, (rp.fwd[Math.min(n - 1, kc + 2)] - rp.fwd[Math.max(0, kc - 4)]) * 5);
            break;
          }
        }
        const a = this.loco.mixer.clipAction(c); a.play(); a.setEffectiveWeight(0); a.timeScale = 0;
        this.loco.act[name] = a; this.loco.w.set(a, 0);
        this.climbClips[name] = { name, dur: c.duration, fwd: rp.fwd, up: rp.up, feet: rp.feet, hf: new Float32Array(0), hy: new Float32Array(0), tc: tk / 30, eF, eY, ground: true, key, base, exitV, turn: rp.turn, cut };
      } catch (e) { console.warn('lafan clip', name, e); }
    }
  }
  /** Which clip a traversal plays (null: hand-keyed, or none yet for a climb). */
  private pickClip(T: Trav): ClimbClip | null {
    const C = this.climbClips, h = T.top - T.g;
    // High walls (> 1.35 m): keep the Mixamo braced/run climbs.
    // Low/medium vaults and mantles: use the dynamic height+thickness-adaptive procedural poses so he clears the obstacle cleanly without clipping.
    if (T.kind === 'mantle') return h > 1.35 ? (C.Mantle_Braced ?? null) : null;
    if (T.kind === 'vault') return C.Vault_Run ?? null;
    if (T.kind === 'step') return C.Step_Run ?? null;
    // GTA-style: at a run into a wall up to 2.5 m he runs up it; otherwise a jump to a braced hang and the quick
    // (1.1 s) climb-up to a crouch. (Climb_Hang, the free-hang climb, is 3.9 s: too slow for this game.)
    if (T.kind === 'climb' || T.kind === 'climbOver') return (h <= 2.6 ? C.Climb_Run : null) ?? C.Mantle_Braced ?? null;
    return null;
  }
  /** Rig sizes and rest orientations the traversal poses are built from (measured on the loaded model). */
  private trig: { hipH: number; leg: number; ankle: number; rel: Record<string, THREE.Quaternion> } | null = null;
  private measureRig() {
    const m = this.model; if (!m) return null;
    this.mesh.updateMatrixWorld(true);
    const mq = this.mesh.getWorldQuaternion(new THREE.Quaternion()).invert();
    const rel: Record<string, THREE.Quaternion> = {};
    for (const n of ['Bip01_Pelvis', 'Bip01_Spine', 'Bip01_Spine1', 'Bip01_Spine2', 'Bip01_Neck', 'Bip01_Head', 'Bip01_L_Foot', 'Bip01_R_Foot']) {
      const o = m.getObjectByName(n); if (o) rel[n] = mq.clone().multiply(o.getWorldQuaternion(new THREE.Quaternion()));
    }
    const P = (n: string) => m.getObjectByName(n)!.getWorldPosition(new THREE.Vector3());
    const leg = P('Bip01_L_Thigh').distanceTo(P('Bip01_L_Calf')) + P('Bip01_L_Calf').distanceTo(P('Bip01_L_Foot'));
    // sizes from bone lengths (the pose it's measured in may be mid-stride): the ankle bone stands ~0.1 m off a
    // flat sole, the pelvis a hair above the hip joints, the legs nearly straight when standing
    const ankle = 0.1;
    return { hipH: leg * 0.985 + ankle + (P('Bip01_Pelvis').y - P('Bip01_L_Thigh').y), leg, rel, ankle };
  }
  /**
   * What's in front: a waist-height ray finds a face within reach, a ray down finds its top, then headroom over the
   * top and whether there's ground to stand on just beyond the edge (deep = climb onto it) or a drop (thin = vault
   * over). Heights from the feet: 0.45-1.2 m thin -> vault; 0.45-1.1 deep -> step; 1.1-2.0 deep -> mantle; else null.
   */
  private probeTraversal(F: THREE.Vector3): Trav | null {
    const R = this.phys.R, W = this.phys.world;
    F.setY(0); if (F.lengthSq() < 1e-6) return null; F.normalize();
    const feet = this.mesh.position.clone();
    const ok = ((c: { parent(): { isFixed(): boolean } | null; collisionGroups(): number }) => c !== (this.collider as unknown) && notProp(c.collisionGroups())) as never;
    const ray = (o: THREE.Vector3, d: THREE.Vector3, len: number) => W.castRay(new R.Ray(o, d), len, true, undefined, undefined, this.collider, undefined, ok);
    const rayN = (o: THREE.Vector3, d: THREE.Vector3, len: number) => W.castRayAndGetNormal(new R.Ray(o, d), len, true, undefined, undefined, this.collider, undefined, ok);
    // FORGIVING (Diogo 5 Dec: 'he only climbs some types of walls'): reach further, look lower and higher, and when a
    // check fails fall back to the nearest move instead of refusing (GTA: Space at a wall always does something)
    const reach = 1.6 + Math.min(0.8, this.speed * 0.15);
    let dh = Infinity, hitN: THREE.Vector3 | null = null;
    for (const hgt of [0.3, 0.55, 0.85, 1.2]) {
      const h = rayN(feet.clone().setY(feet.y + hgt), F, reach);
      if (h && h.timeOfImpact < dh) { dh = h.timeOfImpact; hitN = new THREE.Vector3(-h.normal.x, 0, -h.normal.z); }
    }
    if (!isFinite(dh) || dh < 0.15) return null;
    // GTA-style square-up: align traversal perpendicular to the wall face so hands/body never clip at an angle
    if (hitN && hitN.lengthSq() > 0.25) {
      hitN.normalize();
      if (hitN.dot(F) > 0.35) {
        F.copy(hitN);
        let dh2 = Infinity;
        for (const hgt of [0.3, 0.55, 0.85, 1.2]) { const h = ray(feet.clone().setY(feet.y + hgt), F, reach); if (h) dh2 = Math.min(dh2, h.timeOfImpact); }
        if (isFinite(dh2) && dh2 >= 0.15) dh = dh2;
      }
    }
    const over = feet.clone().addScaledVector(F, dh + 0.12);
    const down = new THREE.Vector3(0, -1, 0);
    let th = ray(over.clone().setY(feet.y + 2.3), down, 2.4);
    if (!th) return null;
    let top = feet.y + 2.3 - th.timeOfImpact, h = top - feet.y;
    // taller than a mantle (the ray started inside it): look again from higher up for a ledge to climb (2.0-2.8 m)
    if (h > 2.0) {
      const th2 = ray(over.clone().setY(feet.y + 4.0), down, 4.1);
      if (!th2) return null;
      th = th2; top = feet.y + 4.0 - th2.timeOfImpact; h = top - feet.y;
      if (h <= 2.0 || h > (this.swimming ? SWIM_CLIMB_MAX : CLIMB_MAX)) return null;
    }
    if (h < 0.45) return null;
    // the near face exactly (the waist rays can hit a lower step): a ray just under the top
    // the face just under the top (where the hands go) and the nearest part of the face lower down (a sloped
    // bin, a plinth: where the feet and knees must stay out of)
    const fh = ray(feet.clone().setY(top - 0.06), F, dh + 0.3);
    const dTop = fh ? Math.min(dh + 0.25, fh.timeOfImpact) : dh;
    for (const y of [0.25, h * 0.5]) { const q = ray(feet.clone().setY(feet.y + y), F, dh + 0.3); if (q) dh = Math.min(dh, q.timeOfImpact); }
    dh = Math.min(dh, dTop);
    if (dTop - dh > 0.55) dh = dTop - 0.55;   // (a stepped / sloped face: fit to the top's face, don't refuse)
    // headroom above the top, from the edge onward
    const lowRoof = !!ray(feet.clone().setY(top + 0.4), F, dh + 0.5);
    // room to stand up on the top (only the moves that end standing on it need it; a vault doesn't)
    const headOk = !ray(feet.clone().setY(top + 1.0), F, dh + 0.9);
    const Rt = new THREE.Vector3(-F.z, 0, F.x);
    // room for the shoulders and arms on the way in: nothing beside the path standing out nearer than the face
    // (posts / corners beside the path no longer refuse it: Diogo 5 Dec, Space at a wall must always do the move)
    const O = feet.clone().addScaledVector(F, dh), Ot = feet.clone().addScaledVector(F, dTop);
    const beyond = feet.clone().addScaledVector(F, dh + 0.5);
    const bh = ray(beyond.clone().setY(top + 0.4), down, 0.7);
    // deep = a top to stand on: level all the way from the edge to 0.75 m in (a bench back or a rail is not)
    let deep = !!bh && Math.abs(top + 0.4 - bh.timeOfImpact - top) < 0.25;
    // street furniture (benches, bins, tables) has box colliders the size of the whole piece: standing on a bench's
    // box would float over the seat, so these are always vaulted
    const tc0 = th.collider, he = tc0.shapeType() === R.ShapeType.Cuboid ? tc0.halfExtents() : null;
    if (he && Math.max(he.x, he.y, he.z) < 1.1 && h < 1.15) deep = false;
    for (const u of [0.3]) if (deep) { const q = ray(feet.clone().addScaledVector(F, dh + u).setY(top + 0.4), down, 0.6); deep = !!q && Math.abs(top + 0.4 - q.timeOfImpact - top) < 0.2; }
    deep = deep && headOk && !lowRoof;
    // a hand spot on the real top near (u, r): the surface under it, nudged toward the middle if the top is narrow
    const handAt = (u: number, r: number) => {
      for (const k of [1, 0.6, 0.3, 0]) {
        const q = Ot.clone().addScaledVector(F, u).addScaledVector(Rt, r * k);
        const hh = ray(q.clone().setY(top + 0.25), down, 0.4);
        if (hh && Math.abs(top + 0.25 - hh.timeOfImpact - top) < 0.2) return q.setY(top + 0.25 - hh.timeOfImpact + WRIST_UP);
      }
      // (a rounded / chamfered coping: the hand goes on the edge line at the top's height anyway)
      return Ot.clone().addScaledVector(F, u).addScaledVector(Rt, r).setY(top + WRIST_UP);
    };
    const base = { t: 0, ta: 0, S: feet, top, g: feet.y, F, Rt, dh, speed: this.speed, started: false, faded: false };
    if (h > 2.0) {
      const hL = handAt(0.05, -0.2), hR = handAt(0.05, 0.2);
      if (!hL || !hR) return null;
      if (deep) return { ...base, kind: 'climb', D: 1, gE: top, hands: this.travHands(hL, hR) };
      // a tall thin wall: its thickness, then ground on the far side to drop to (a real drop, not a ledge)
      // up onto it anyway (a narrow top: he ends on it) when there's no clean drop beyond
      const onto = { ...base, kind: 'climb' as const, D: 1, gE: top, hands: this.travHands(hL!, hR) };
      let D = 0; for (let k = 1; k <= 8; k++) { const q = O.clone().addScaledVector(F, 0.1 * k); if (!ray(q.setY(top + 0.4), down, 0.5)) { D = 0.1 * k; break; } }
      if (!D) return onto;
      const lh = ray(O.clone().addScaledVector(F, D + 0.6).setY(top + 0.3), down, 4.0);
      if (!lh) return onto;
      const gE = top + 0.3 - lh.timeOfImpact;
      if (gE > top - 1.2 || gE < top - 3.6) return onto;
      if (ray(O.clone().addScaledVector(F, D + 0.02).setY(gE + 1.0), F, 0.6)) return onto;   // room to drop down the far face
      return { ...base, kind: 'climbOver', D, gE, hands: this.travHands(hL, hR) };
    }
    // (to 1.4 m: the quay railings are a 1.2 m barrier box, more from a lower apron; Diogo 5 Dec: no vault there)
    if (!deep && h <= 1.4) {
      // vault: the far face, then the landing ground ~0.8 m past it (not a long drop)
      let D = 0.2; for (let k = 1; k <= 10; k++) { const q = O.clone().addScaledVector(F, 0.1 * k); const hh = ray(q.setY(top + 0.4), down, 0.5); if (!hh) { D = 0.1 * k; break; } if (k === 10) D = 1.0; }
      const E = O.clone().addScaledVector(F, D + 0.85);
      const lh = ray(E.clone().setY(top + 0.5), down, 3.5);
      let gE = lh ? top + 0.5 - lh.timeOfImpact : -Infinity;
      // a quay railing with the river behind it (Diogo 5 Dec: 'can't climb this fence in the marina?'): vault it to the
      // quay's level, then he drops in and swims (land never lies under WATER_LEVEL + 0.45)
      const deepH = !lh || gE < feet.y - 1.6 ? ray(E.clone().setY(top + 0.5), down, 15) : null;
      if (deepH && top + 0.5 - deepH.timeOfImpact < WATER_LEVEL + 0.3) gE = feet.y;
      // no clean landing (a drop, a step up, clutter): vault anyway, landing at the level he left from (the physics
      // takes him down a drop after)
      // ground behind about level with the top (a retaining wall: the roundabout mound behind its lettered wall): not a
      // vault, step / mantle up onto it (vaulting 'to his own level' sank him into the mound, Diogo's clip 5 Dec)
      else if (lh && gE > top - 0.3 && gE < top + 0.3 && headOk) {
        const hL = handAt(0.07, -0.2), hR = handAt(0.07, 0.2);
        if (h <= 0.85) return { ...base, kind: 'step', D: 1, gE: top, hands: [] };
        return { ...base, kind: 'mantle', D: 1, gE: top, hands: this.travHands(hL, hR) };
      }
      else if (!lh || gE < feet.y - 1.6 || gE > top - 0.3 || ray(E.clone().setY(gE + 0.9), F.clone().negate(), 0.01)) gE = feet.y;
      const hL = handAt(Math.min(0.07, D * 0.4), -0.14), hR = handAt(Math.min(0.05, D * 0.35), 0.17);
      return { ...base, kind: 'vault', D, gE, hands: this.travHands(hL, hR && hR.distanceTo(hL) > 0.12 ? hR : null) };
    }
    if (deep) {
      const hL = handAt(0.07, -0.2), hR = handAt(0.07, 0.2);
      if (!hL || !hR) return null;
      // a knee-high step needs no hands (they couldn't reach it without a deep crouch)
      // (Diogo 5 Dec: the little step / hop only for really low things; waist-to-chest high = the hands-on vault up
      // onto the top, higher = the climb)
      if (h <= 0.85) return { ...base, kind: 'step', D: 1, gE: top, hands: [] };
      return { ...base, kind: 'mantle', D: 1, gE: top, hands: this.travHands(hL, hR) };
    }
    // 1.4-2.0 m with nothing to stand on 0.5 m in (a narrow wall top, a ledge): mantle up onto it anyway
    if (headOk) return { ...base, kind: 'mantle', D: 1, gE: top, hands: this.travHands(handAt(0.05, -0.2)!, handAt(0.05, 0.2)) };
    return null;
  }
  /** Out of the water: the quay faces slope out under the surface (the carved river bed), so the waist rays of
   *  probeTraversal never reach them. Scan ahead for the first solid top 0.3-4.5 m over the surface, then hang from
   *  its edge with the braced climb (Mantle_Braced starts hanging: it fits a swimmer). */
  private probeSwimOut(F: THREE.Vector3): Trav | null {
    const C = this.climbClips.Mantle_Braced; if (!C) return null;
    F.setY(0); if (F.lengthSq() < 1e-6) return null; F.normalize();
    const R = this.phys.R, W = this.phys.world, down = new THREE.Vector3(0, -1, 0), me = this.mesh.position;
    const ok = ((c: { parent(): { isFixed(): boolean } | null; collisionGroups(): number }) => c !== (this.collider as unknown) && notProp(c.collisionGroups())) as never;
    const topAt = (d: number) => { const o = me.clone().addScaledVector(F, d).setY(WATER_LEVEL + 6); const h = W.castRay(new R.Ray(o, down), 7, true, undefined, undefined, this.collider, undefined, ok); return h ? WATER_LEVEL + 6 - h.timeOfImpact : null; };
    let edge = -1, top = -Infinity;
    for (let d = 0.3; d <= 3.0; d += 0.1) { const t = topAt(d); if (t !== null && t > WATER_LEVEL + 0.3) { edge = d; top = t; break; } }
    if (edge < 0 || top > WATER_LEVEL + 4.5) return null;
    for (const d of [0.15, 0.3]) { const t = topAt(edge + d); if (t !== null && Math.abs(t - top) < 0.25) top = Math.max(top, t); }
    // something to stand on past the edge (not a post or a boat rail)
    const far = topAt(edge + 0.6); if (far === null || far < top - 1.6) return null;
    const Rt = new THREE.Vector3(-F.z, 0, F.x), dh = 0.4, g = WATER_LEVEL - SWIM_FEET;
    const S = me.clone().addScaledVector(F, edge - dh).setY(g);
    const E = me.clone().addScaledVector(F, edge + 0.05).setY(top + WRIST_UP);
    const hands = this.travHands(E.clone().addScaledVector(Rt, -0.2), E.clone().addScaledVector(Rt, 0.2));
    return { t: 0, ta: 0, S, top, g, gE: top, F, Rt, dh, D: 1, speed: 0, started: false, faded: false, kind: 'climb', hands, clip: C };
  }
  private travHands(L: THREE.Vector3, R: THREE.Vector3 | null): TravHand[] {
    const hs: TravHand[] = [{ side: 'L', at: L, w: 0, off: -1 }];
    if (R) hs.push({ side: 'R', at: R, w: 0, off: -1 });
    return hs;
  }

  /**
   * The authored moves, keyed in seconds from the end of the run-up (tc), as (time, u, y, r): u along the
   * direction from the obstacle's near face, y absolute height, r to the right. `pel` = the pelvis; feet: the
   * ankle bone (WRIST_UP-like offset above the sole: ANKLE). Returns the pose at core time tc.
   */
  private travKeys(T: Trav) {
    const rig = this.trig!, H = rig.hipH, g = T.g, t = T.top, gE = T.gE, D = T.D, h = t - g;
    const A = rig.ankle;
    if (T.kind === 'vault') {
      const k = (0.6 + 0.14 * h) / 0.6;     // a taller fence takes a little longer
      const v = Math.max(3.2, T.speed);
      const land = 0.5 * k, endU = D + 0.8 + v * 0.92 * (0.1 * k + 0.02);
      return {
        dur: 0.6 * k + 0.02,
        pel: [[0, -PRE.vault, g + H - 0.07, 0], [0.1 * k, -0.17, t + 0.13, -0.08], [0.24 * k, D * 0.5 + 0.02, t + 0.2, -0.18], [0.38 * k, D + 0.4, Math.max(t + 0.02, gE + H - 0.04), -0.1], [land, D + 0.8, gE + H - 0.1, 0], [0.6 * k + 0.02, endU, gE + H - 0.03, 0]] as TKey[],
        pitch: [[0, 0.12], [0.12 * k, 0.55], [0.24 * k, 0.6], [0.38 * k, 0.25], [land, 0.25], [0.6 * k, 0.14]] as TKey[],
        roll: [[0, 0], [0.12 * k, -0.2], [0.24 * k, -0.5], [0.38 * k, -0.2], [land, 0], [0.6 * k, 0]] as TKey[],
        feet: {
          // the right foot pushes off last, swings over wide and lands first; the left tucks over and steps through
          R: [[0, -PRE.vault - 0.02, g + A, 0.11], [0.06 * k, -PRE.vault - 0.02, g + A + 0.02, 0.11], [0.15 * k, -0.14, t + 0.26, 0.4], [0.26 * k, D * 0.5 + 0.12, t + 0.24, 0.48], [0.4 * k, D + 0.45, gE + 0.22 + Math.max(0, t - gE - 0.6) * 0.3, 0.25], [land, D + 0.72, gE + A, 0.12], [9, D + 0.72, gE + A, 0.12]] as TKey[],
          L: [[0, -PRE.vault + 0.25, g + A + 0.25, -0.1], [0.06 * k, -0.42, Math.max(g + A + 0.35, t - 0.3), 0.04], [0.13 * k, -0.3, t + 0.3, 0.3], [0.28 * k, D * 0.5 + 0.08, t + 0.28, 0.4], [0.42 * k, D + 0.5, gE + 0.4, 0.05], [0.6 * k, D + 1.2, gE + A + 0.06, -0.1], [0.62 * k + 0.04, D + 1.25, gE + A, -0.1]] as TKey[],
        },
        plant: { R: [[-1, 0.06 * k], [land, 9]], L: [[0.6 * k + 0.04, 9]] } as Record<'L' | 'R', number[][]>,
        tuck: { R: [0.06 * k, land], L: [0.08 * k, 0.6 * k] } as Record<'L' | 'R', number[]>,
        side: { R: 1.0, L: 0.9 } as Record<'L' | 'R', number>,
        hand: [-0.12, 0.09 * k], release: { R: 0.17 * k, L: 0.36 * k } as Record<'L' | 'R', number>,
        lead: 'R' as 'L' | 'R', exitU: endU,
      };
    }
    if (T.kind === 'step') {
      // hands down on the top, a little spring so the shoulders stay over them, the right foot up onto it, a
      // push through the arms and the right leg, the left foot comes up beside it
      const c = 0.5 + 0.2 * h;
      return {
        dur: c,
        pel: [[0, -PRE.step, g + H - 0.05, 0], [0.22 * c, -0.3, Math.max(g + H - 0.08, t + 0.05), 0], [0.42 * c, -0.12, Math.max(g + H - 0.02, t + 0.26), 0], [0.7 * c, 0.16, t + H - 0.18, 0], [c, 0.36, t + H - 0.03, 0]] as TKey[],
        pitch: [[0, 0.15], [0.22 * c, 0.5], [0.42 * c, 0.55], [0.7 * c, 0.3], [c, 0.08]] as TKey[],
        roll: [[0, 0], [c, 0]] as TKey[],
        feet: {
          R: [[0, -PRE.step + 0.1, g + A + 0.12, 0.11], [0.12 * c, -0.22, Math.max(g + A + 0.22, t - 0.2), 0.12], [0.24 * c, 0.0, t + 0.15, 0.12], [0.34 * c, 0.24, t + A + 0.02, 0.11], [9, 0.24, t + A, 0.11]] as TKey[],
          L: [[0, -PRE.step - 0.02, g + A, -0.11], [0.22 * c, -PRE.step - 0.02, g + A + 0.04, -0.11], [0.45 * c, -0.4, Math.max(g + A + 0.12, t - 0.6), -0.12], [0.64 * c, -0.22, t + 0.12, -0.12], [0.74 * c, 0.05, t + 0.22, -0.12], [0.86 * c, 0.44, t + A, -0.12], [9, 0.44, t + A, -0.12]] as TKey[],
        },
        plant: { R: [[0.34 * c, 9]], L: [[-1, 0.22 * c], [0.86 * c, 9]] } as Record<'L' | 'R', number[][]>,
        tuck: { R: [0, 0.34 * c], L: [0.22 * c, 0.86 * c] } as Record<'L' | 'R', number[]>,
        side: { R: 0.05, L: 0.05 } as Record<'L' | 'R', number>,
        hand: [-0.06, 0.18 * c], release: { R: 0.72 * c, L: 0.75 * c } as Record<'L' | 'R', number>,
        lead: 'L' as 'L' | 'R', exitU: 0.36,
      };
    }
    // mantle
    const c = 0.72 + 0.16 * (h - 1.1);
    const hop = Math.max(0, h - 1.05) * 0.6;
    const hang = t - 0.2 - Math.max(0, 1.6 - h) * 0.25;
    return {
      dur: c,
      pel: [[0, -PRE.mantle, g + H - 0.1, 0], [0.14 * c, -0.33, Math.min(hang, g + H + 0.02 + hop * 0.7), 0], [0.36 * c, -0.33, hang + 0.05, 0], [0.56 * c, -0.02, t + 0.3, 0], [0.8 * c, 0.24, t + H - 0.18, 0], [c, 0.4, t + H - 0.03, 0]] as TKey[],
      pitch: [[0, 0.12], [0.14 * c, 0.3], [0.36 * c, 0.38], [0.56 * c, 0.75], [0.8 * c, 0.35], [c, 0.08]] as TKey[],
      roll: [[0, 0], [c, 0]] as TKey[],
      feet: {
        // right foot: off the ground, onto the wall face, then up onto the top (the knee comes up first)
        R: [[0, -PRE.mantle + 0.05, g + A + 0.05, 0.11], [0.07 * c, -PRE.mantle + 0.05, g + A + 0.15, 0.11], [0.17 * c, -0.19, g + Math.min(0.62, h * 0.38), 0.12], [0.45 * c, -0.19, g + Math.min(0.62, h * 0.38), 0.12], [0.55 * c, -0.36, t - 0.02, 0.12], [0.61 * c, -0.06, t + 0.22, 0.12], [0.68 * c, 0.18, t + A + 0.02, 0.12], [9, 0.18, t + A, 0.12]] as TKey[],
        // left foot: pushes off, hangs, scuffs the face, comes over last
        L: [[0, -PRE.mantle - 0.02, g + A, -0.11], [0.18 * c, -PRE.mantle - 0.02, g + A + 0.07, -0.11], [0.3 * c, -0.3, hang - rig.leg * 0.9, -0.12], [0.6 * c, -0.32, t - 0.45, -0.13], [0.68 * c, -0.33, t + 0.0, -0.13], [0.76 * c, -0.04, t + 0.22, -0.13], [0.9 * c, 0.42, t + A, -0.12], [9, 0.42, t + A, -0.12]] as TKey[],
      },
      plant: { R: [[-1, 0.07 * c], [0.17 * c, 0.45 * c], [0.68 * c, 9]], L: [[-1, 0.18 * c], [0.9 * c, 9]] } as Record<'L' | 'R', number[][]>,
      tuck: { R: [0.07 * c, 0.68 * c], L: [0.18 * c, 0.9 * c] } as Record<'L' | 'R', number[]>,
      side: { R: 0.05, L: 0.05 } as Record<'L' | 'R', number>,
      hand: [-0.12, (0.2 + 0.1 * Math.max(0, h - 1.5)) * c], release: { R: 0.7 * c, L: 0.72 * c } as Record<'L' | 'R', number>,
      lead: 'R' as 'L' | 'R', exitU: 0.4,
    };
  }
  /** The traversal: run-up to the take-off spot, the authored move, then a short blend back into the gait. */
  /**
   * A traversal played as a Mixamo clip: the rig is posed by the clip in place, the body follows the clip's hips
   * path, shifted so the clip's hands-on-edge moment lands on the real edge (forward + height). A run-in clip starts
   * part-way in when he's already close and takes up the rest of the shift before the catch; a clip that starts
   * hanging gets a short lead-in from where he stands. Then a short blend into idle on top (climb-over: a step off
   * the far side into a normal fall).
   */
  private tickClipTrav(dt: number, loco: Locomotion, gait: 'walk' | 'sprint', has: boolean) {
    const T = this.trav!, C = T.clip!, V = this.vis, F = T.F;
    if (!this.trig) this.trig = this.measureRig();
    const act = loco.act[C.name];
    if (!act) { this.trav = null; return; }
    const key = C.key ?? 'hands', h = T.top - T.g;
    if (!T.cf) {
      let xs: number, ys = 0, k = 1;
      if (key === 'vault') {
        // the hips pass over the middle of the wall at the feet's highest; that clearance scaled to this wall
        xs = T.dh + T.D * 0.5 - C.eF - 0.08; k = THREE.MathUtils.clamp((h + (h > 0.95 ? 0.25 : 0.12)) / Math.max(0.2, C.eY), 0.6, 1.8);
      } else if (key === 'step') {
        // the lead foot lands ~15 cm onto the top; the rise scaled to this height, and each foot put on our ground /
        // our top by leg IK below (lifting the whole body instead floated the foot still on the ground)
        xs = T.dh + 0.15 - C.eF; k = THREE.MathUtils.clamp(h / Math.max(0.2, C.eY), 0.5, 1.7);
      } else {
        // (both sit a little back from the edge the hands give: their feet press into the face otherwise; hands 3 cm up)
        xs = T.dh + 0.05 - C.eF - (C.ground ? 0.18 : 0.06); ys = T.top - T.g + WRIST_UP + 0.03 - C.eY;
      }
      let t0 = 0, lead = 0;
      if (C.ground) {
        // already closer than the clip's run-in: start later in it (never past ~0.25 s before the catch)
        const want = -xs; let k = 0;
        while (k + 1 < C.fwd.length && k / 30 < C.tc - 0.25 && C.fwd[k + 1] <= want) k++;
        t0 = k / 30;
      } else lead = 0.3;
      T.cf = { t0, lead, xs, ys, k };
      // a hang clip: first the jump (the game's own take-off), then into the hang as he reaches the edge
      loco.setTarget(C.ground || !loco.act.JumpStart ? { [C.name]: 1 } : { JumpStart: 1 }, C.ground ? 0.15 : 0.1);
      this.resetMoves();
    }
    const fit = T.cf;
    T.t += dt;
    this.facing += wrap(Math.atan2(F.x, F.z) - this.facing) * Math.min(1, dt * 20);
    const c = Math.min(C.dur, fit.t0 + Math.max(0, T.t - fit.lead));
    // where the body is along the clip: forward from the start spot S, height over its ground
    const rampAt = (cc: number) => (C.ground ? THREE.MathUtils.smoothstep(cc, fit.t0, Math.max(fit.t0 + 0.05, C.tc)) : 1);
    const f0 = at30(C.fwd, fit.t0), u0 = at30(C.up, fit.t0), base = C.base ?? 0;
    // (a run-in starts with its feet on the ground: - base; a hands clip then shifts onto the edge by the catch)
    const yAt = (cc: number) => (at30(C.up, cc) - u0) * fit.k - base + (key === 'hands' ? (fit.ys + u0 + base) * rampAt(cc) : 0);
    let u = at30(C.fwd, c) - f0 + (fit.xs + f0) * rampAt(c), y = yAt(c);
    // after the key moment the fit hands over to 'feet on the ground he ends on' by the end (the clip's own obstacle
    // and ours never match exactly: the feet ended up to 0.3 m above the top, or a few cm in it)
    const cEnd = C.cut ?? C.dur, n = Math.min(C.up.length - 1, Math.round(cEnd * 30));
    // (over a thin wall the clip ends crouched ON it, before he steps off: the top, not the far ground)
    const endLevel = (T.kind === 'climbOver' ? T.top : T.gE) - T.g;
    y += (endLevel - (yAt(cEnd) + C.feet[n])) * THREE.MathUtils.smoothstep(c, C.tc + 0.15, cEnd);
    if (!C.ground && T.t < fit.lead) {
      // lead-in: from where he stands to the clip's first (hanging) frame, rising like a jump to it
      const a = T.t / fit.lead, e = a * a * (3 - 2 * a);
      u *= e; y *= Math.sin(e * Math.PI / 2);
    }
    act.time = Math.min(c, C.dur - 1e-3);
    if (!C.ground && loco.act.JumpStart && T.t < fit.lead) {
      loco.act.JumpStart.time = Math.min(T.t * 1.3, 0.5);
      if (T.t >= fit.lead * 0.45 && !fit.hang) { fit.hang = true; loco.setTarget({ [C.name]: 1 }, fit.lead * 0.55); }
    }
    // done: a blend into idle on top (or, over a thin wall, a step off the far side into a normal fall)
    const EXIT = 0.45;
    if (T.kind === 'climbOver' && (u > T.dh + T.D + 0.25 || c >= C.dur)) {
      const p = T.S.clone().addScaledVector(F, T.dh + T.D + 0.4).setY(Math.max(T.top + 0.05, T.g + y));
      this.mesh.position.copy(p);
      this.body.setNextKinematicTranslation({ x: p.x, y: p.y + HALF + 0.02, z: p.z });
      this.trav = null; this.grounded = false; this.vy = 0; this.airT = 0.3; this.speed = 1.2;
      loco.state = 'air'; loco.airPhase = 'loop'; loco.t = 0; loco.setTarget({ JumpLoop: 1 }, 0.2);
      loco.applyWeights(dt); loco.mixer.update(0);
      return;
    }
    if (key !== 'hands' && c >= cEnd - 1 / 30) {
      // a vault / step ends on its feet, moving: into the walk / run if he's still pushing on, else into idle
      const p = T.S.clone().addScaledVector(F, u).setY(T.gE);
      this.mesh.position.copy(p); this.mesh.rotation.set(0, this.facing, 0, 'YXZ');
      this.body.setNextKinematicTranslation({ x: p.x, y: T.gE + HALF + 0.02, z: p.z });
      this.trav = null; this.grounded = true; this.vy = 0; this.airT = 0; this.footY = T.gE; this.holdFrames = 0;
      const v = has ? Math.max(1.2, C.exitV ?? 2) : 0;
      if (has) (loco as unknown as { toMove(I: unknown, s: number, f: number): void }).toMove({ dir: F.clone(), gait, facing: this.facing, speed: v, grounded: true, air: 0, jumpNow: false }, v, 0.25);
      else { loco.state = 'idle'; loco.t = 0; loco.setTarget({ Idle: 1 }, 0.35); }
      this.speed = v;
      loco.applyWeights(dt); loco.mixer.update(0);
      for (const b of this.posed) b.q.copy(b.bone.quaternion);
      return;
    }
    if (c >= C.dur && fit.end === undefined) {
      fit.end = T.t; fit.endY = T.g + y; fit.endU = u;
      loco.state = 'idle'; loco.t = 0; loco.setTarget({ Idle: 1 }, EXIT);
    }
    if (fit.end !== undefined) { u = fit.endU!; y = fit.endY! - T.g; }
    loco.applyWeights(dt); loco.mixer.update(0);
    // keep the cached pose current: three.js only rewrites a bone whose animated value changed, and each step starts
    // by restoring this cache (held on one frame, as in the lead-in, a stale running pose flashed through)
    for (const b of this.posed) b.q.copy(b.bone.quaternion);
    this.poseOk = this.posed.length > 0;
    this.model!.position.y = 0;
    // easing out, the clip's crouch fades into standing: the body rises onto the top with it
    const wc = fit.end !== undefined ? (loco.w.get(act) ?? 0) : 1;
    const yy = fit.end !== undefined ? T.gE + (fit.endY! - T.gE) * wc : T.g + y;
    // (a move cut from a long mocap take can face a little off its travel: turned back)
    this.mesh.position.copy(T.S).addScaledVector(F, u).setY(yy); this.mesh.rotation.set(0, this.facing - (C.turn ?? 0), 0, 'YXZ');
    this.mesh.updateMatrixWorld(true);
    if (key === 'step' && fit.end === undefined && this.legs.LT && this.legs.RT) {
      // Each foot on OUR surfaces: on the ground in the clip -> on our ground, on the clip's platform -> on our top,
      // in between scaled with the height (the scaled rise alone floated the foot still on the ground and sank the
      // trailing one into the face); a foot below the top stays clear of the face (heel 17 cm back). The foot keeps
      // its own angle from the clip.
      const yb1 = at30(C.up, c) - u0 - base, AH = 0.09;
      for (const sd of ['L', 'R'] as const) {
        const Th = this.legs[sd + 'T']!, Ca = this.legs[sd + 'C']!, Fo = this.legs[sd + 'Foot']!;
        const a = Fo.getWorldPosition(new THREE.Vector3());
        const clipA = a.y - yy + yb1;                                  // this ankle's height over the ground in the clip
        const tgt = a.clone().setY(T.g + AH + Math.max(0, clipA - AH) * fit.k);
        const uf = tgt.clone().sub(T.S).dot(F);
        if (tgt.y < T.top - 0.05 + AH && uf > T.dh - 0.17) tgt.addScaledVector(F, T.dh - 0.17 - uf);
        if (tgt.distanceToSquared(a) < 1e-6) continue;
        const fq = Fo.getWorldQuaternion(new THREE.Quaternion());
        const hip = Th.getWorldPosition(new THREE.Vector3()), pole = Ca.getWorldPosition(new THREE.Vector3()).sub(hip.lerp(a, 0.5));
        solveLeg(Th, Ca, Fo, tgt, pole.lengthSq() > 1e-6 ? pole : F.clone());
        const pq = Fo.parent!.getWorldQuaternion(new THREE.Quaternion()); Fo.quaternion.copy(pq.invert().multiply(fq)); Fo.updateMatrixWorld(true);
      }
    }
    if (key === 'vault' && this.legs.LT && this.legs.RT) {
      // A foot passing over the obstacle (between its near face and its far side) never goes below its top: the clip is
      // scaled as a whole, so on a taller / deeper top than the take's the trailing leg swept through the edge
      // (Diogo's clips 5 Dec: the roundabout's lettered wall, the marina railing). The knee bends to lift it.
      const CLR = 0.1, AH = 0.09;
      // the body first: up by however much the lowest knee / ankle over the obstacle would sink into its top (a folded
      // trailing knee hung 0.18 m into the roundabout wall), eased so it never pops
      let need = 0;
      for (const sd of ['L', 'R'] as const) for (const bn of [this.legs[sd + 'C']!, this.legs[sd + 'Foot']!]) {
        const q = bn.getWorldPosition(new THREE.Vector3()), uq = q.clone().sub(T.S).dot(F);
        if (uq > T.dh - 0.1 && uq < T.dh + T.D + 0.1) need = Math.max(need, T.top + 0.06 - q.y);
      }
      T.lift = Math.max(need, (T.lift ?? 0) * Math.exp(-dt * 6));
      if (T.lift > 1e-3) { this.mesh.position.y += T.lift; this.mesh.updateMatrixWorld(true); }
      for (const sd of ['L', 'R'] as const) {
        const Th = this.legs[sd + 'T']!, Ca = this.legs[sd + 'C']!, Fo = this.legs[sd + 'Foot']!;
        const a = Fo.getWorldPosition(new THREE.Vector3()), uf = a.clone().sub(T.S).dot(F);
        if (uf < T.dh - 0.12 || uf > T.dh + T.D + 0.12 || a.y >= T.top + AH + CLR) continue;
        const tgt = a.clone().setY(T.top + AH + CLR);
        const fq = Fo.getWorldQuaternion(new THREE.Quaternion());
        const hip = Th.getWorldPosition(new THREE.Vector3()), pole = Ca.getWorldPosition(new THREE.Vector3()).sub(hip.lerp(a, 0.5));
        solveLeg(Th, Ca, Fo, tgt, pole.lengthSq() > 1e-6 ? pole : F.clone());
        const pq = Fo.parent!.getWorldQuaternion(new THREE.Quaternion()); Fo.quaternion.copy(pq.invert().multiply(fq)); Fo.updateMatrixWorld(true);
      }
    }
    this.speed = 0; this.vy = 0;
    this.body.setNextKinematicTranslation({ x: this.mesh.position.x, y: Math.max(yy, Math.min(T.g, T.gE)) + HALF + 0.02, z: this.mesh.position.z });
    if (this.gunM) this.gunM.root.visible = false;
    V.p1.copy(this.mesh.position); V.f1 = this.facing; V.x1 = 0; V.z1 = 0; V.p0.copy(V.p1); V.f0 = V.f1; V.x0 = 0; V.z0 = 0;
    if (fit.end !== undefined && T.t - fit.end >= EXIT) {
      this.trav = null; this.grounded = true; this.vy = 0; this.airT = 0; this.footY = T.gE; this.holdFrames = 0;
      this.mesh.position.setY(T.gE);
      this.body.setNextKinematicTranslation({ x: this.mesh.position.x, y: T.gE + HALF + 0.02, z: this.mesh.position.z });
    }
  }
  private tickTrav(dt: number, loco: Locomotion, gait: 'walk' | 'sprint', has: boolean) {
    if (this.trav!.clip) { this.tickClipTrav(dt, loco, gait, has); return; }
    const T = this.trav!, V = this.vis;
    if (!this.trig) this.trig = this.measureRig();
    const rig = this.trig;
    if (!rig || !this.model || !this.legs.LT) { this.trav = null; return; }
    if (!T.K) {
      if (this.pbNext) { this.pb = this.pbNext; this.pbNext = null; }   // ease out of the pose that was on screen
      T.K = this.travKeys(T);
      // run-up: from where he is to the take-off spot, at his speed (at least a quick step)
      const pre = PRE[T.kind], v = T.kind === 'vault' ? Math.max(3.2, T.speed) : Math.max(2.6, T.speed);
      T.ta = THREE.MathUtils.clamp((T.dh - pre) / v, 0.14, 0.45);
      T.p0 = this.model.getObjectByName('Bip01_Pelvis')!.getWorldPosition(new THREE.Vector3());
    }
    const K = T.K, F = T.F, Rt = T.Rt;
    T.t += dt;
    const tc = T.t - T.ta, FADE = 0.16;
    const W = (u: number, y: number, r: number) => T.S.clone().addScaledVector(F, T.dh + u).addScaledVector(Rt, r).setY(y);
    this.facing += wrap(Math.atan2(F.x, F.z) - this.facing) * Math.min(1, dt * 20);
    // the base pose under it all: the gait he leaves in (so the hand-back is seamless)
    const exitSpeed = T.kind === 'vault' ? Math.max(3.2, T.speed) * 0.92 : has ? (gait === 'sprint' ? 3 : 1.6) : 0;
    if (this.poseOk) for (const b of this.posed) b.bone.quaternion.copy(b.q);
    if (tc >= K.dur && !T.faded) {
      // into the gait with the landing foot forward (phase 0 = left forward, 0.5 = right)
      T.faded = true;
      loco.phase = K.lead === 'R' ? 0.52 : 0.02; loco.placeGaits();
      // the free arms jump with the gait phase: ease them (and everything) over from the last pose shown
      if (this.travLast.length) this.pb = { q: this.travLast.map((q) => q.clone()), t: 0, dur: 0.2 };
    }
    // (the gait keeps running under the move: switching it to a stop clip mid-move popped the free arm)
    const gs = tc > K.dur ? exitSpeed : Math.max(T.speed, exitSpeed);
    loco.update(dt, { dir: gs > 0.1 ? F : null, gait, facing: this.facing, speed: gs, grounded: true, air: 0, jumpNow: false });
    T.started = true;
    for (const b of this.posed) b.q.copy(b.bone.quaternion);
    this.poseOk = this.posed.length > 0;
    this.model.position.y = 0;
    // weight of the authored pose: in over the run-up (at least 0.1 s), out over FADE after the move
    const wIn = THREE.MathUtils.smoothstep(T.t, 0, Math.max(0.15, T.ta));
    const wOut = 1 - THREE.MathUtils.smoothstep(tc, K.dur, K.dur + FADE);
    const w = Math.min(wIn, wOut);
    // the pelvis path; during the run-up it carries on from where it was
    let pel: THREE.Vector3;
    if (tc < 0) {
      const a = 1 - (-tc) / T.ta, e = a * a * (3 - 2 * a) * 0.4 + a * 0.6;
      const k0 = K.pel[0];
      pel = T.p0!.clone().lerp(W(k0[1], k0[2], k0[3]), e);
    } else if (tc <= K.dur) {
      const q = spline(K.pel, tc); pel = W(q[0], q[1], q[2]);
    } else {
      const q = spline(K.pel, K.dur); pel = W(q[0] + exitSpeed * (tc - K.dur), q[1], q[2]);
    }
    const pitch = tc < 0 ? K.pitch[0][1] * (1 - (-tc) / T.ta) : spline(K.pitch, Math.min(tc, K.dur))[0];
    const roll = tc < 0 ? 0 : spline(K.roll, Math.min(tc, K.dur))[0];
    // place the body: the rest (upright) torso blended in, the lean, then the whole mesh moved so the pelvis bone
    // sits on its path
    const m = this.model, mq = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), this.facing);
    this.mesh.position.copy(pel).setY(tc > K.dur ? T.gE : pel.y - rig.hipH); this.mesh.rotation.set(0, this.facing, 0, 'YXZ');
    this.mesh.updateMatrixWorld(true);
    const setW = (n: string, wq: THREE.Quaternion, ww: number) => {
      const o = m.getObjectByName(n); if (!o) return;
      const pq = o.parent!.getWorldQuaternion(new THREE.Quaternion());
      const lq = pq.invert().multiply(wq);
      o.quaternion.slerp(lq, ww); o.updateMatrixWorld(true);
    };
    for (const n of ['Bip01_Pelvis', 'Bip01_Spine', 'Bip01_Spine1', 'Bip01_Spine2', 'Bip01_Neck', 'Bip01_Head']) {
      const r = rig.rel[n]; if (r) setW(n, mq.clone().multiply(r), w * (n === 'Bip01_Neck' || n === 'Bip01_Head' ? 0.7 : 1));
    }
    const left = Rt.clone().negate();
    const lean = (n: string, a: number, rl: number) => { const o = m.getObjectByName(n); if (o) { rotW(o, left, a * w); rotW(o, F, rl * w); } };
    lean('Bip01_Pelvis', pitch * 0.3, roll * 0.3);
    lean('Bip01_Spine', pitch * 0.25, roll * 0.25);
    lean('Bip01_Spine1', pitch * 0.25, roll * 0.25);
    lean('Bip01_Spine2', pitch * 0.2, roll * 0.2);
    lean('Bip01_Neck', -pitch * 0.35, -roll * 0.4);
    lean('Bip01_Head', -pitch * 0.3, -roll * 0.4);
    // pelvis onto its path (blended with where the gait has it)
    const pb = m.getObjectByName('Bip01_Pelvis')!.getWorldPosition(new THREE.Vector3());
    const want = pb.clone().lerp(pel, w);
    this.mesh.position.add(want.sub(pb));
    this.mesh.updateMatrixWorld(true);
    // legs
    const L = this.legs;
    for (const s of ['L', 'R'] as const) {
      const Th = L[s + 'T']!, Ca = L[s + 'C']!, Fo = L[s + 'Foot']!;
      const fw = Fo.getWorldPosition(new THREE.Vector3());
      const tt = THREE.MathUtils.clamp(tc, 0, 99);
      // planted stretches keep the exact world spot; in between the authored spline
      let tgt: THREE.Vector3;
      if (tc < 0) {
        // run-up: the take-off foot settles onto its spot, the other follows the clip
        const k0 = K.feet[s][0];
        const pl = K.plant[s].some((iv) => iv[0] < 0);
        tgt = pl ? fw.clone().lerp(W(k0[1], k0[2], k0[3]), THREE.MathUtils.smoothstep(T.t, 0, T.ta)) : fw.clone().lerp(W(k0[1], k0[2], k0[3]), THREE.MathUtils.smoothstep(T.t, T.ta * 0.3, T.ta));
      } else { const q = spline(K.feet[s], tt); tgt = W(q[0], q[1], q[2]); }
      const footT = fw.clone().lerp(tgt, w);
      // knee: forward, out to the side when the leg swings over (vault), up when tucked
      const tk = K.tuck[s], tuck = tc > tk[0] && tc < tk[1] ? Math.sin(Math.PI * (tc - tk[0]) / (tk[1] - tk[0])) : 0;
      // the higher the foot comes up toward the hip, the more the knee points up (a knee-up step): a pole along the
      // reach direction would flip the knee from one frame to the next
      const lift = THREE.MathUtils.clamp((footT.y - (Th.getWorldPosition(new THREE.Vector3()).y - 0.55)) / 0.45, 0, 1.6);
      const pole = F.clone().addScaledVector(Rt, (s === 'R' ? 1 : -1) * 0.15 + K.side[s] * tuck).addScaledVector(new THREE.Vector3(0, 1, 0), Math.max(lift, (T.kind === 'vault' ? 0.9 : 0.15) * tuck));
      solveLeg(Th, Ca, Fo, footT, pole);
      // the foot: flat when planted (on the wall: sole to the face), pointed when tucked
      const onWall = T.kind === 'mantle' && s === 'R' && tc > 0.15 * K.dur && tc < 0.47 * K.dur;
      const fq = mq.clone().multiply(rig.rel['Bip01_' + s + '_Foot']);
      const point = new THREE.Quaternion().setFromAxisAngle(left, onWall ? -1.0 : -0.6 * tuck);
      const pq = Fo.parent!.getWorldQuaternion(new THREE.Quaternion());
      Fo.quaternion.slerp(pq.invert().multiply(point.multiply(fq)), w); Fo.updateMatrixWorld(true);
    }
    // hands: reach in (arcing over the edge), flat on the top, peel off at the authored release or as soon as the
    // shoulder can't reach any more
    if (this.ik) for (const H of T.hands!) {
      const arm = s2arm(this.ik, H.side);
      const S0 = arm.up.getWorldPosition(new THREE.Vector3());
      const reachMax = (arm.a + arm.b) * 0.95;
      const start = Math.max(K.hand[1] - 0.32, -T.ta + 0.01) + (H.side === 'R' ? 0.02 : 0);
      if (H.off < 0 && (tc > K.release[H.side] || (tc > K.hand[1] && S0.distanceTo(H.at) > reachMax))) H.off = tc;
      const hw = H.off >= 0 ? 1 - THREE.MathUtils.smoothstep(tc - H.off, 0, 0.16) : THREE.MathUtils.smoothstep(tc, start - 0.06, start + 0.04);
      H.w = (H.off < 0 && tc >= K.hand[1] ? 1 : 0) * w;   // planted (flat on the top, not moving)
      if (hw * w <= 0.001) continue;
      const Fh = F.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), -arm.side * 0.35);
      const U = Rt.clone().multiplyScalar(-arm.side).addScaledVector(Fh, -Rt.clone().multiplyScalar(-arm.side).dot(Fh)).normalize();
      const q = handQuat(arm, Fh, U);
      // the path: from where the swing has the hand, up over the edge (never through the face), down flat on it;
      // off: up and back toward the swing
      const clip = arm.hand.getWorldPosition(new THREE.Vector3());
      const above = H.at.clone().addScaledVector(F, -0.1).setY(T.top + 0.14);
      let at = H.at.clone();
      if (H.off < 0 && tc < K.hand[1]) {
        const a = THREE.MathUtils.clamp((tc - start) / (K.hand[1] - start), 0, 1), e = a * a * (3 - 2 * a);
        // a hand below the top and close to the face first goes up in front of it, not through it
        // (a cubic curve: clip -> straight up in front of the face -> over the edge -> down onto the spot; smooth speed)
        const uc = clip.clone().sub(T.S).dot(F) - T.dh;
        const up = clip.clone().addScaledVector(F, Math.min(0, -0.14 - uc)).setY(Math.max(clip.y, T.top + 0.1));
        above.y = T.top + 0.2;
        const u1 = 1 - e;
        at = clip.clone().multiplyScalar(u1 * u1 * u1).addScaledVector(up, 3 * u1 * u1 * e).addScaledVector(above, 3 * u1 * e * e).addScaledVector(H.at, e * e * e);
      } else if (H.off >= 0) at.y += 0.15 * THREE.MathUtils.smoothstep(tc - H.off, 0, 0.16);
      const pole = F.clone().multiplyScalar(-0.5).addScaledVector(Rt, arm.side * 0.8).add(new THREE.Vector3(0, -0.3, 0));
      reachArm(arm, at, pole, q, hw * w);
      if (H.off < 0) curlFingers(arm, H.w, C_FLAT);
    }
    // the body in physics follows (kinematic: no collisions while it's on its path)
    this.speed = tc > K.dur ? exitSpeed : 0;
    const feetPos = this.mesh.position.clone();
    this.body.setNextKinematicTranslation({ x: feetPos.x, y: Math.max(feetPos.y, Math.min(T.g, T.gE)) + HALF + 0.02, z: feetPos.z });
    this.vy = 0;
    this.applyPoseBlend(dt);
    if (!this.allBones.length && this.model) this.model.traverse((o) => { if ((o as THREE.Bone).isBone) this.allBones.push(o); });
    this.allBones.forEach((b, i) => { (this.travLast[i] ??= new THREE.Quaternion()).copy(b.quaternion); });
    if (this.gunM) this.gunM.root.visible = false;   // the gun isn't placed in the hand during the move (it's on the hip)
    // drawn exactly where it was posed: the hands and planted feet are IK'd to world spots, and drawing the body
    // part-way between two steps would slide them by up to a step's travel
    V.p1.copy(this.mesh.position); V.f1 = this.facing; V.x1 = 0; V.z1 = 0; V.p0.copy(V.p1); V.f0 = V.f1; V.x0 = 0; V.z0 = 0;
    if (tc >= K.dur + FADE) {
      // stand where the feet are: the gait's own ground height there
      const ex = W(K.exitU + exitSpeed * (tc - K.dur), T.gE, 0);
      this.trav = null; this.grounded = true; this.vy = 0; this.airT = 0; this.footY = T.gE; this.holdFrames = 0;
      this.snapPose(0.14);   // into the gait's foot IK / head look without a jump
      this.mesh.position.set(this.mesh.position.x, T.gE, this.mesh.position.z);
      void ex;
      this.body.setNextKinematicTranslation({ x: this.mesh.position.x, y: T.gE + HALF + 0.02, z: this.mesh.position.z });
    }
  }

  // ---- Cover (Q on foot): crouched behind low cover, flush against a tall wall ----
  private cover: { n: THREE.Vector3; low: boolean; t: number; from: THREE.Vector3; to: THREE.Vector3; side: number; ph: number } | null = null;
  get inCover() { return !!this.cover; }
  private coverLift = 0;
  /** Q: take cover at the nearest wall the camera / body points at (2.5 m), or leave cover. */
  toggleCover(camYaw: number) {
    if (this.cover) { this.exitCover(); return; }
    const loco = this.loco;
    if (!loco || !this.active || this.down || this.trav || !this.grounded || this.blow >= 0 || !loco.act.Crouch_Idle_Loop) return;
    const R = this.phys.R, W = this.phys.world, feet = this.mesh.position.clone();
    const ok = ((c: { collisionGroups(): number }) => notProp(c.collisionGroups())) as never;
    let best: { d: number; p: THREE.Vector3; n: THREE.Vector3 } | null = null;
    for (const yaw of [camYaw, this.facing, camYaw + 0.4, camYaw - 0.4, this.facing + 0.6, this.facing - 0.6]) {
      const d = new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw));
      const h = W.castRayAndGetNormal(new R.Ray({ x: feet.x, y: feet.y + 0.6, z: feet.z }, d), 2.5, true, undefined, undefined, this.collider, undefined, ok);
      if (!h || Math.abs(h.normal.y) > 0.35) continue;
      if (!best || h.timeOfImpact < best.d - 0.2) best = { d: h.timeOfImpact, p: feet.clone().addScaledVector(d, h.timeOfImpact), n: new THREE.Vector3(h.normal.x, 0, h.normal.z).normalize() };
    }
    if (!best) return;
    // how tall: a ray down just behind the face finds the top (none below 2.4 m: a wall)
    const behind = best.p.clone().addScaledVector(best.n, -0.12);
    const th = W.castRay(new R.Ray({ x: behind.x, y: feet.y + 2.4, z: behind.z }, { x: 0, y: -1, z: 0 }), 2.4, true, undefined, undefined, this.collider, undefined, ok);
    const top = th ? feet.y + 2.4 - th.timeOfImpact : feet.y + 2.4;
    const low = top - feet.y < 1.3;
    const to = best.p.clone().addScaledVector(best.n, 0.36).setY(feet.y);
    // side: the way the camera's right runs along the wall (you face along it, shoulder to the cover)
    const T = new THREE.Vector3(0, 1, 0).cross(best.n);
    const camR = new THREE.Vector3(Math.cos(camYaw), 0, -Math.sin(camYaw));
    this.resetMoves();
    this.cover = { n: best.n, low, t: 0, from: feet, to, side: camR.dot(T) >= 0 ? -1 : 1, ph: 0 };
    this.aimingNow = false; this.speed = 0;
    this.resetCrouch();
  }
  exitCover() {
    const loco = this.loco;
    this.cover = null;
    if (this.model) this.model.position.y = 0;   // the low-cover foot plant
    if (!loco) return;
    for (const a of Object.values(loco.act)) loco.w.set(a, a.getEffectiveWeight());   // the stand-up blends from where we are
    loco.state = 'idle'; loco.t = 0; loco.setTarget({ Idle: 1 }, 0.3);
  }
  /** In cover: slide in (0.3 s), then A/D along the wall (camera-relative), facing along it, shoulder to the cover;
   *  stops at the wall's end; a step away from the wall leaves cover. */
  private tickCover(dir: THREE.Vector3, has: boolean, dt: number, loco: Locomotion, back = false) {
    const c = this.cover!, V = this.vis, R = this.phys.R, W = this.phys.world;
    c.t += dt;
    const ENTER = 0.3;
    const T = new THREE.Vector3(0, 1, 0).cross(c.n);      // along the wall
    let pos: THREE.Vector3, moving = 0;
    const ok = ((cc: { collisionGroups(): number }) => notProp(cc.collisionGroups())) as never;
    if (c.t < ENTER) {
      const e = c.t / ENTER; pos = c.from.clone().lerp(c.to, e * e * (3 - 2 * e));
    } else {
      pos = c.to.clone();
      if (back || (has && dir.dot(c.n) > 0.45)) { this.exitCover(); return; }   // S, or any step away from the wall (QA: S at an angle didn't leave)
      const along = has ? dir.dot(T) : 0;
      if (Math.abs(along) > 0.3) {
        const sp = c.low ? 1.3 : 1.1, step = T.clone().multiplyScalar(Math.sign(along) * sp * dt);
        const np = pos.clone().add(step);
        // still cover beside us? (a ray back into the wall at cover height); at its end: stop there
        const hh = W.castRayAndGetNormal(new R.Ray({ x: np.x, y: np.y + (c.low ? 0.55 : 1.1), z: np.z }, { x: -c.n.x, y: 0, z: -c.n.z }), 0.7, true, undefined, undefined, this.collider, undefined, ok);
        if (hh && Math.abs(hh.normal.y) < 0.35) {
          const nn = new THREE.Vector3(hh.normal.x, 0, hh.normal.z).normalize();
          c.n.lerp(nn, 0.3).normalize();
          const wallP = np.clone().addScaledVector(new THREE.Vector3(-c.n.x, 0, -c.n.z), hh.timeOfImpact);
          pos = wallP.addScaledVector(c.n, 0.36).setY(np.y);
          const g = this.phys.groundY(pos.x, pos.z, pos.y + 0.8);
          if (g !== null && Math.abs(g - pos.y) < 0.4) pos.y = g;
          c.to.copy(pos); c.side = Math.sign(along); moving = 1;
        }
      }
    }
    // face along the wall the way we last moved (back of the shoulder against it)
    const face = Math.atan2(T.x * c.side, T.z * c.side);
    this.facing += wrap(face - this.facing) * Math.min(1, dt * 12);
    // animation: crouch (low) / stand (tall), the crouch-walk when moving along low cover
    const A = loco.act, idle = c.low ? A.Crouch_Idle_Loop : A.Idle, walk = c.low ? (A.Crouch_Fwd_Loop ?? A.Crouch_Idle_Loop) : (A.Walk ?? A.Idle);
    const wantW = moving ? 1 : 0;
    c.ph += (wantW - c.ph) * Math.min(1, dt * 10);
    for (const a of Object.values(A)) if (a !== idle && a !== walk) a.setEffectiveWeight(0);
    if (idle === walk) idle.setEffectiveWeight(1);
    else { idle.setEffectiveWeight(1 - c.ph); walk.setEffectiveWeight(c.ph); }
    const adv = (a: THREE.AnimationAction, k: number) => { const d = a.getClip().duration; a.time = (a.time + dt * k) % d; };
    adv(idle, 1); if (walk !== idle) adv(walk, c.low ? 0.9 : 0.6);
    loco.mixer.update(0);
    for (const b of this.posed) b.q.copy(b.bone.quaternion);
    this.poseOk = this.posed.length > 0;
    this.mesh.position.copy(pos); this.mesh.rotation.set(0, this.facing, 0, 'YXZ');
    // the retargeted crouch carries the hips lower than these legs: lift the model so the lower ankle sits ~10 cm up
    // (QA: feet 25 cm into the ground in low cover); eased, and back to 0 when the cover ends
    if (this.model) {
      const m = this.model;
      m.position.y = 0; this.mesh.updateMatrixWorld(true);
      let lo = Infinity;
      for (const n of ['LFoot', 'RFoot']) { const f = this.legs[n]; if (f) lo = Math.min(lo, f.getWorldPosition(new THREE.Vector3()).y); }
      const want = isFinite(lo) && c.low ? THREE.MathUtils.clamp(pos.y + 0.1 - lo, 0, 0.6) : 0;
      this.coverLift += (want - this.coverLift) * Math.min(1, dt * 12);
      m.position.y = this.coverLift;
    }
    this.body.setNextKinematicTranslation({ x: pos.x, y: pos.y + HALF + 0.02, z: pos.z });
    this.footY = pos.y; this.speed = 0; this.vy = 0;
    V.p1.copy(pos); V.f1 = this.facing; V.x1 = 0; V.z1 = 0;
    this.updateWeapon(dt);
  }

  // ---- Foot IK: feet on the real surface (kerbs, steps, slopes, calçada) ----
  private ikW = 0;
  private ikDrop = 0;
  /**
   * Foot locking (the way game animation systems plant feet: Unreal's foot placement / ALS foot lock), per foot:
   * whether it is planted, which point holds it (0 = the ankle while the heel is down, 1 = the toe once the heel
   * is up), that point's spot in the world, the horizontal offset the leg IK puts on the animated foot to keep it
   * there, the animated points last step (their speed tells a planted foot from one swinging low past the ground),
   * and how planted it is (0-1, for the drawn frames).
   */
  private fl = [0, 1].map(() => ({ on: false, pt: 0, P: new THREE.Vector3(), off: new THREE.Vector3(), pA: new THREE.Vector3(), pT: new THREE.Vector3(), ok: false, w: 0, step: -1, from: new THREE.Vector3() }));
  private toes: THREE.Object3D[] = [];
  /** Each leg as the last step left it (thigh / calf / foot local turns, the ankle's world spot and the foot's world
   *  turn) and the body's spot then: sync() keeps a planted foot on that spot on the frames drawn between steps. */
  private legDraw: { q: THREE.Quaternion[]; at: THREE.Vector3; fq: THREE.Quaternion; w: number }[] | null = null;
  private legDrawOk = false;
  private resetFootLock() { for (const f of this.fl) { f.on = false; f.ok = false; f.off.set(0, 0, 0); f.w = 0; f.step = -1; } this.legDrawOk = false; }
  /**
   * After the pose is final: a ray under each foot finds the ground there. The body drops by what the LOWER foot
   * needs (so it can reach a step down / the road off a kerb), then the other leg is bent up with two-bone IK
   * (the knee stays in its own plane) so that foot lands on its higher ground; the animation's own lift is kept,
   * so swinging feet still swing. A planted foot tilts to the surface (up to 25 deg). Off while airborne.
   * A planted foot is also held on its spot (foot lock): while the clip has it on the ground, whatever the stride
   * blend, a turn on the spot or a start / stop clip would slide it is taken up by the leg; once it lifts, that
   * offset melts away during the swing.
   * Thigh / calf / foot are reset to the clip pose every step (`posed`), so nothing accumulates.
   */
  private footIK(dt: number) {
    const L = this.legs, m = this.model;
    if (!m || !L.LT || !L.LC || !L.LFoot || !L.RT || !L.RC || !L.RFoot) return;
    const on = this.grounded && this.airT < 0.05 && !this.down && this.blow < 0 && !this.swimming;
    this.ikW += ((on ? 1 : 0) - this.ikW) * Math.min(1, dt * 10);
    if (this.ikW < 0.01) { this.ikDrop = 0; this.resetFootLock(); return; }
    if (!this.toes.length) this.toes = ['L', 'R'].map((s) => m.getObjectByName(`Bip01_${s}_Toe0`) ?? L[s + 'Foot']!);
    const LM = this.loco ? locoMeta(this.loco).Walk as { ankleH?: number; toeH?: number } | undefined : undefined;
    const ankleH = LM?.ankleH ?? 0.1, toeH = LM?.toeH ?? 0.01;
    const lockOK = on && !this.dodgeS && this.loco?.state !== 'air';
    const R = this.phys.R, W = this.phys.world;
    this.mesh.updateMatrixWorld(true);
    const base = this.mesh.position.y;
    const fixed = (c: { parent(): { isFixed(): boolean } | null }) => { const b = c.parent(); return !b || b.isFixed(); };
    const sides = (['L', 'R'] as const).map((sd) => {
      const T = L[sd + 'T']!, C = L[sd + 'C']!, Fo = L[sd + 'Foot']!;
      const F = Fo.getWorldPosition(new THREE.Vector3());
      const hit = W.castRayAndGetNormal(new R.Ray({ x: F.x, y: base + 0.55, z: F.z }, { x: 0, y: -1, z: 0 }), 1.2, true, undefined, undefined, this.collider, undefined, fixed as never);
      const gy = hit ? base + 0.55 - hit.timeOfImpact : base;
      const nrm = hit ? new THREE.Vector3(hit.normal.x, hit.normal.y, hit.normal.z) : new THREE.Vector3(0, 1, 0);
      return { T, C, Fo, F, need: THREE.MathUtils.clamp(gy - base, -0.35, 0.35), h: F.y - base, nrm, fq: Fo.getWorldQuaternion(new THREE.Quaternion()) };
    });
    const drop = Math.min(0, sides[0].need, sides[1].need);
    this.ikDrop += (drop - this.ikDrop) * Math.min(1, dt * 14);
    const w = this.ikW, D = this.ikDrop * w;
    this.mesh.position.y += D;
    this.mesh.updateMatrixWorld(true);
    const fwd = new THREE.Vector3(Math.sin(this.facing), 0, Math.cos(this.facing));
    // ground speed the body is being carried at (the lock tells planted from swinging by the animated foot's speed)
    const carry = Math.abs(this.speed), still0 = carry < 0.05 && this.loco?.state === 'idle';
    sides.forEach((s, i) => {
      const f = this.fl[i];
      let lift = 0;
      if (!still0) f.step = -1;
      // the animated contact points (the body already dropped by D: heights from the clip's own ground, `base`)
      const A = s.Fo.getWorldPosition(new THREE.Vector3()), T = this.toes[i].getWorldPosition(new THREE.Vector3());
      const hA = A.y - D - base - ankleH, hT = T.y - D - base - toeH;
      const pt = hA <= hT ? 0 : 1, P = pt ? T : A, h = Math.min(hA, hT);
      const vA = f.ok ? Math.hypot(A.x - f.pA.x, A.z - f.pA.z) / Math.max(dt, 1e-4) : Infinity;
      const vT = f.ok ? Math.hypot(T.x - f.pT.x, T.z - f.pT.z) / Math.max(dt, 1e-4) : Infinity;
      const jump = f.ok && Math.hypot(A.x - f.pA.x, A.z - f.pA.z) > 1.0;   // a teleport / snap: start clean
      f.pA.copy(A); f.pT.copy(T); f.ok = !jump;
      if (jump) { f.on = false; f.off.set(0, 0, 0); }
      // On the ground by the clip (within 3 cm of the sole's level going in, 4 cm once planted), and going in, not
      // swinging through low: a swinging foot moves at 2-3x the body's speed, a landing one at most ~1.2x (a sprint's
      // foot comes down still moving forward: that is exactly what the lock is there to stop). Standing, any foot
      // on the ground is held (the blend into the idle swept them across at up to 1 m/s).
      const vIn = pt ? vT : vA, still = still0;
      // Held while the clip keeps it down and its own foot isn't racing off (a stop clip's trailing foot swings
      // through with its toe a centimetre off the ground: held, it was dragged along at 6 m/s)
      const planted = lockOK && (f.on ? h < 0.04 && vIn < 1.5 + 1.5 * carry : h < 0.03 && vIn < (still ? 1.5 : 0.5 + 1.3 * carry));
      if (planted) {
        if (!f.on || f.pt !== pt) { f.P.copy(P).add(f.off); f.on = true; f.pt = pt; }   // held where it is shown now: no jump
        // Standing still with a foot held well off where the clip stands it (after a stop, an idle shift): it steps
        // there, a quick lift-and-place (0.3 s, 6 cm up), one foot at a time, never a slide across the ground.
        if (still && f.step < 0 && f.off.length() > 0.08 && this.fl[1 - i].step < 0) { f.step = 0; f.from.copy(f.P); }
        if (f.step >= 0) {
          f.step = Math.min(1, f.step + dt / 0.3);
          const u = THREE.MathUtils.smoothstep(f.step, 0, 1);
          f.P.set(f.from.x + (P.x - f.from.x) * u, f.P.y, f.from.z + (P.z - f.from.z) * u);
          lift = Math.sin(Math.PI * f.step) * 0.06;
          if (f.step >= 1) f.step = -1;
        }
        f.off.set(f.P.x - P.x, 0, f.P.z - P.z);
        // the leg can take up only so much: past 30 cm the spot is dragged along (a slide, never a leg pulled straight)
        const len = f.off.length();
        if (len > 0.3) { f.off.multiplyScalar(0.3 / len); f.P.set(P.x + f.off.x, f.P.y, P.z + f.off.z); }
      } else {
        f.on = false; f.step = -1;
        // lifted: the offset is gone within the swing (~0.2 s); a foot let go still on the ground (a stop clip's
        // toe dragging through) gives it back at most 1 m/s, not in one snap
        const len = f.off.length(), cut = Math.min(len * (1 - Math.exp(-14 * dt)), h < 0.03 ? 1.0 * dt : Infinity);
        if (len > 1e-6) f.off.multiplyScalar(Math.max(0, len - cut) / len);
      }
      f.w += ((f.on ? 1 : 0) - f.w) * Math.min(1, dt * 25);
      const raise = Math.min(0.45, Math.max(0, s.need * w - D)) + lift * this.ikW;
      const offW = f.off.clone().multiplyScalar(this.ikW);
      if (raise > 0.003 || offW.lengthSq() > 1e-6) {
        const C = s.Fo.getWorldPosition(new THREE.Vector3());
        legIK(s.T, s.C, s.Fo, C.set(C.x + offW.x, C.y + raise, C.z + offW.z), fwd);
      }
      // the foot keeps its world orientation (the leg moved under it), then a planted foot tilts to the surface
      const plant = (1 - THREE.MathUtils.smoothstep(s.h, 0.1, 0.25)) * w;
      let q = s.fq;
      if (plant > 0.01 && s.nrm.y > 0.6) {
        const tilt = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), s.nrm);
        const ang = 2 * Math.acos(Math.min(1, Math.abs(tilt.w)));
        if (ang > 0.436) tilt.slerp(new THREE.Quaternion(), 1 - 0.436 / ang);
        q = new THREE.Quaternion().slerp(tilt, plant).multiply(s.fq);
      }
      const pq = s.Fo.parent!.getWorldQuaternion(new THREE.Quaternion());
      s.Fo.quaternion.copy(pq.invert().multiply(q)); s.Fo.updateMatrixWorld(true);
    });
  }

  /** End of a step: what the drawn frames need to keep the planted feet where this step put them. */
  private keepLegs() {
    const L = this.legs;
    if (!L.LT || !L.LC || !L.LFoot || !L.RT || !L.RC || !L.RFoot || this.ikW < 0.01) return;
    if (!this.legDraw) this.legDraw = [0, 1].map(() => ({ q: [new THREE.Quaternion(), new THREE.Quaternion(), new THREE.Quaternion()], at: new THREE.Vector3(), fq: new THREE.Quaternion(), w: 0 }));
    this.mesh.updateMatrixWorld(true);
    (['L', 'R'] as const).forEach((sd, i) => {
      const d = this.legDraw![i], T = L[sd + 'T']!, C = L[sd + 'C']!, Fo = L[sd + 'Foot']!;
      d.q[0].copy(T.quaternion); d.q[1].copy(C.quaternion); d.q[2].copy(Fo.quaternion);
      Fo.getWorldPosition(d.at); Fo.getWorldQuaternion(d.fq); d.w = this.fl[i].w * this.ikW;
    });
    this.legDrawOk = true;
  }

  /**
   * A drawn frame between two steps shows the body part way from the last step's spot to this one's (sync), but
   * with this step's pose: a planted foot rode forward with the body and snapped back at the next step (the
   * sawtooth: 2 cm walking, 12 cm sprinting at 60 steps/s). Put each planted leg back on the spot the step left
   * its foot on (two-bone IK from where the hip is drawn now).
   */
  private drawFeet() {
    const D = this.legDraw, L = this.legs;
    if (!this.legDrawOk || !D || !L.LT || !L.RT) return;
    const fwd = new THREE.Vector3(Math.sin(this.facing), 0, Math.cos(this.facing));
    let dirty = false;
    (['L', 'R'] as const).forEach((sd, i) => {
      const T = L[sd + 'T']!, C = L[sd + 'C']!, Fo = L[sd + 'Foot']!, d = D[i];
      T.quaternion.copy(d.q[0]); C.quaternion.copy(d.q[1]); Fo.quaternion.copy(d.q[2]);
      if (d.w < 0.01) return;
      if (!dirty) { this.mesh.updateMatrixWorld(true); dirty = true; }
      const cur = Fo.getWorldPosition(new THREE.Vector3());
      legIK(T, C, Fo, cur.lerp(d.at, d.w), fwd);
      const pq = Fo.parent!.getWorldQuaternion(new THREE.Quaternion());
      const now = Fo.getWorldQuaternion(new THREE.Quaternion()).slerp(d.fq, d.w);
      Fo.quaternion.copy(pq.invert().multiply(now)); Fo.updateMatrixWorld(true);
    });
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
  // the right arm), left mouse fires (from the hip the arm comes up first); otherwise it's carried in the right hand.
  // R (reload) and X (suppressor off / on) are whole two-handed moves played over whatever the legs are doing
  // (standing, walking, jogging, sprinting): they take the aim down, and the aim only comes back once they're done. ----
  weapon: WeaponId = 'fists';   // empty-handed until the pistol is picked on the Tab wheel (it showed in his hand after every dismount)
  /** Rounds in the magazine. */
  ammo = PISTOL.clip;
  aimingNow = false;
  /** The suppressor is on: a quiet shot and a small flash, only people close by hear it. X screws it off / on. */
  suppressed = true;
  /** A sound moment of a reload / suppressor move (the game plays it). */
  onActSound?: (s: SoundId) => void;
  /** The empty magazine leaves the grip: where, turned how, how fast, and the ground under the feet. */
  onMagDrop?: (p: THREE.Vector3, q: THREE.Quaternion, v: THREE.Vector3, floor: number) => void;
  /** The suppressor came off / went on. */
  onCan?: (on: boolean) => void;
  private aimYaw = 0;
  /** Aiming and walking backward-ish (the walk cycle runs backwards); the spine's twist from the legs to the aim. */
  private aimBack = false;
  private spineTwist = 0;
  /** The chest's turn on the body, low-passed (the steady chest a gun is held from). */
  private chestQ = new THREE.Quaternion();
  private chestOk = false;
  private aimHeld = false;
  private aimDir = new THREE.Vector3(0, 0, 1);
  private aimPoint = new THREE.Vector3();
  private aimW = 0;
  private sprintNow = false;
  /** Draw / holster: 0 = in the holster, 1 = in the hand (carry); the gun appears at DRAW_SHOW (the hand on the holster). */
  private drawT = 0;
  private sprintW = 0;
  /** Weight: the gun hand's lagging aim direction (damped spring) and its velocity. */
  private swayDir = new THREE.Vector3(0, 0, 1);
  private swayV = new THREE.Vector3();
  /** The aiming shoulder's place in the body frame, low-passed (raiseArms); this frame's dt for it. */
  private aimBase = new THREE.Vector3();
  private aimBaseOk = false;
  private carryBase = new THREE.Vector3();
  private carryBaseOk = false;
  private aimDt = 1 / 60;
  /** The UAL pistol aim clips, retargeted a few seconds after load (empty until then). */
  private aimClips: Record<string, THREE.AnimationClip> = {};
  /** Tests: show a clip's upper-body pose as it comes (no IK on top), e.g. 'Pistol_Aim_Neutral'. */
  debugPose: string | null = null;
  /** The measured aim stance (straight, up, down), once the clips are in. */
  private stance: { N: StanceKey; U: StanceKey; D: StanceKey } | null = null;
  /** The step's pose under the aim (the bones the aim moves), and whether this step left one to aim from. */
  private aimSnap: { b: THREE.Object3D; q: THREE.Quaternion }[] = [];
  private aimReady = false;
  private aimBones() {
    const ik = this.ik!, out = new Set<THREE.Object3D>();
    for (const b of this.stance!.N.q.keys()) out.add(b);
    for (const a of [ik.R, ik.L]) { out.add(a.up); out.add(a.fore); out.add(a.hand); for (const f of a.fingers) out.add(f.bone); for (const t of a.thumb) out.add(t); }
    return [...out];
  }
  /**
   * The aim, on every drawn frame after the camera has moved (main.ts): from the step's pose, the stance and the
   * chest lock, both arms on the gun, the gun in the hand, the thumbs; turned to where the view looks now. Run in the
   * 60 Hz physics step it trailed the view by a frame or two, so a flick swung the gun about on screen.
   * `view`: the camera's direction and position (null: keep the step's aim, e.g. a test's fixed aim point).
   */
  aimFrame(view: { dir: THREE.Vector3; pos: THREE.Vector3 } | null) {
    if (!this.aimReady || !this.ik || !this.gunM || !this.model) return;
    for (const s of this.aimSnap) s.b.quaternion.copy(s.q);
    if (view) {
      const dist = Math.max(2, this.aimPoint.distanceTo(view.pos));
      this.aimDir.copy(view.dir).normalize();
      this.aimYaw = Math.atan2(this.aimDir.x, this.aimDir.z);
      this.aimPoint.copy(view.pos).addScaledVector(this.aimDir, dist);
    }
    this.mesh.updateMatrixWorld(true);
    const w = this.aimW, ik = this.ik, gm = this.gunM;
    this.aimStance(w);
    this.raiseArms(ik, w);
    curlFingers(ik.R, 1, C_GRIP);
    this.placeGun(gm, ik);
    this.gripThumb(ik, gm);
    this.supportThumb(ik, gm);
  }
  /**
   * The hands on a held ball (src/sim/balls.ts), each drawn frame after the step's pose: dribbling, the right palm
   * over the ball (it waits at hip height while the ball is down); holding, both palms on its sides in front of the
   * chest; shooting, the right hand behind it and the left on its side, over the head (w fades the follow-through,
   * `flick` the wrist after the release). `prev` + `k` slide the hands from another hold to this one (a gather, a
   * crossover's hand change), so they never jump between holds.
   */
  ballHands(h: BallHands | null) {
    if (!h || !this.ik || !this.model || !this.active || this.act || this.down || this.weapon !== 'fists') return;
    const ik = this.ik, T = this.handTargets(h);
    for (const [arm, t] of [[ik.R, T.R], [ik.L, T.L]] as const) {
      if (!t || t.w <= 0.001 || this.puffArm === arm) continue;
      reachArm(arm, t.wrist, t.pole, t.q, t.w);
      curlFingers(arm, t.w, t.open > 0.001 ? lerpCurl(C_REST, C_OPEN, t.open) : C_REST);
    }
  }
  /** A ball hold's hand targets, blended from its `prev` hold by `k`. */
  private handTargets(h: BallHands): { R: HandT | null; L: HandT | null } {
    const own = this.handTargets1(h);
    if (!h.prev || h.k === undefined || h.k >= 0.999) return own;
    const P = this.handTargets(h.prev), k = Math.max(0, h.k);
    const mix = (a: HandT | null, b: HandT | null): HandT | null => {
      if (!a && !b) return null;
      if (!a) return { ...b!, w: b!.w * k };
      if (!b) return { ...a, w: a.w * (1 - k) };
      return { wrist: a.wrist.clone().lerp(b.wrist, k), pole: a.pole.clone().lerp(b.pole, k), q: a.q.clone().slerp(b.q, k), w: a.w + (b.w - a.w) * k, open: a.open + (b.open - a.open) * k };
    };
    return { R: mix(P.R, own.R), L: mix(P.L, own.L) };
  }
  /** One hold's hand targets (null: that arm is left to the pose). */
  private handTargets1(h: BallHands): { R: HandT | null; L: HandT | null } {
    const ik = this.ik!, up = UP, yaw = this.mesh.rotation.y;
    const f = new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw)), right = new THREE.Vector3(-f.z, 0, f.x);
    const r = h.r, w = h.w, out: { R: HandT | null; L: HandT | null } = { R: null, L: null };
    // the wrist: back from the palm's middle along the fingers, and off the palm's face into the hand
    const side = (arm: Arm, s: number, F: THREE.Vector3, U: THREE.Vector3, palm: THREE.Vector3, pole: THREE.Vector3, ww = w): HandT =>
      ({ wrist: palm.clone().addScaledVector(F, -0.075).addScaledVector(right, s * 0.025), pole, q: handQuat(arm, F, U), w: ww, open: 0 });
    const Fs = f.clone().multiplyScalar(0.45).addScaledVector(up, 0.9).normalize(), Us = up.clone().multiplyScalar(0.45).addScaledVector(f, -0.9).normalize();
    if (h.mode === 'dribble') {
      // the dribbling hand (right, or left after a crossover) palm down over the ball; it waits low while the ball is down
      const s = h.hand ?? 1, arm = s > 0 ? ik.R : ik.L;
      const palm = h.ball.clone().addScaledVector(up, r + 0.015);
      palm.y = Math.max(palm.y, this.mesh.position.y + (h.low ?? 0.94));
      const t: HandT = { wrist: palm.clone().addScaledVector(f, -0.075).addScaledVector(up, 0.025), pole: right.clone().multiplyScalar(0.7 * s).addScaledVector(up, -0.6).addScaledVector(f, -0.5), q: handQuat(arm, f, right.clone().multiplyScalar(-s)), w, open: 0 };
      if (s > 0) out.R = t; else out.L = t;
    } else if (h.mode === 'palm' && h.D && h.F) {
      // the right hand on the ball, the back of the hand along D (out of the ball), the fingers along F (layup, dunk)
      const D = h.D.clone().normalize(), F = h.F.clone().addScaledVector(D, -h.F.dot(D)).normalize(), U = D.clone().cross(F);
      const palm = h.ball.clone().addScaledVector(D, r + 0.012);
      out.R = { wrist: palm.clone().addScaledVector(F, -0.075).addScaledVector(D, 0.025), pole: right.clone().multiplyScalar(0.6).addScaledVector(up, -0.35).addScaledVector(D, 0.3), q: handQuat(ik.R, F, U), w, open: h.flick ?? 0 };
      // the free left hand to a point, palm down (a guide hand, the arm out for balance), or on the ball's left side
      if (h.off) out.L = h.offW! > 0.01 ? { wrist: h.off.clone(), pole: right.clone().multiplyScalar(-0.8).addScaledVector(up, -0.5), q: handQuat(ik.L, f, right), w: w * h.offW!, open: 0 } : null;
      else out.L = side(ik.L, -1, Fs, Us, h.ball.clone().addScaledVector(right, -r - 0.012), f.clone().multiplyScalar(0.5).addScaledVector(right, -0.8).addScaledVector(up, -0.3), w * (h.offW ?? 1));
    } else if (h.mode === 'hold') {
      out.R = side(ik.R, 1, Fs, Us, h.ball.clone().addScaledVector(right, r + 0.012), right.clone().multiplyScalar(0.8).addScaledVector(up, -0.8).addScaledVector(f, -0.2));
      out.L = side(ik.L, -1, Fs, Us, h.ball.clone().addScaledVector(right, -r - 0.012), right.clone().multiplyScalar(-0.8).addScaledVector(up, -0.8).addScaledVector(f, -0.2));
    } else {
      // the shot: the right palm behind the ball, fingers up; after the release the wrist flicks (fingers forward and
      // down, about the wrist)
      const a = (h.flick ?? 0) * 1.9, F = up.clone().multiplyScalar(Math.cos(a)).addScaledVector(f, Math.sin(a));
      const palm = h.ball.clone().addScaledVector(f, -r - 0.012);
      out.R = { wrist: palm.addScaledVector(up, -0.075).addScaledVector(f, -0.025), pole: f.clone().addScaledVector(up, -0.2).addScaledVector(right, 0.35), q: handQuat(ik.R, F, right.clone().negate()), w, open: h.flick ?? 0 };
      out.L = side(ik.L, -1, Fs, Us, h.ball.clone().addScaledVector(right, -r - 0.012), f.clone().multiplyScalar(0.5).addScaledVector(right, -0.8).addScaledVector(up, -0.3));
    }
    return out;
  }
  /** Aimed two-handed: the support thumb forward along the frame, under the gun hand's. */
  private supportThumb(ik: Arms, gm: GunModel) {
    if (this.aimW <= 0.02 || this.act || this.puffArm === ik.L) return;
    const r = gm.root, T = SUPPORT_THUMB;
    aimThumb(ik.L, this.aimW, r.localToWorld(new THREE.Vector3(T[0], T[1], T[2])), r.localToWorld(new THREE.Vector3(T[3], T[4], T[5])));
  }
  /** The aim's pitch as the stance blends it: the two keys and how far between them. */
  private stanceKeys() {
    const s = this.stance!, p = Math.asin(THREE.MathUtils.clamp(this.aimDir.y, -0.99, 0.99));
    return p >= s.N.pitch ? { a: s.N, b: s.U, t: THREE.MathUtils.clamp((p - s.N.pitch) / (s.U.pitch - s.N.pitch), 0, 1) }
      : { a: s.N, b: s.D, t: THREE.MathUtils.clamp((s.N.pitch - p) / (s.N.pitch - s.D.pitch), 0, 1) };
  }
  /**
   * The aim stance on the upper body (after the walk, the leans and the twist): the clip's spine, neck, head and
   * shoulders, blended for the aim's pitch, then the chest turned to face exactly where the aim faces (its yaw,
   * with the clip's own lean for that pitch), the turn spread over the three spine bones. So the chest is locked to
   * the camera: a flick turns it with the view in the same frame, and the walk's hip sway and bob stay in the hips.
   */
  private aimStance(w: number) {
    const k = this.stanceKeys(), bones = [...k.a.q.keys()], keep = bones.map((b) => b.quaternion.clone());
    for (const b of bones) b.quaternion.copy(k.a.q.get(b)!).slerp(k.b.q.get(b)!, k.t);
    const sp = this.bones.Bip01_Spine, sp1 = this.bones.Bip01_Spine1, sp2 = this.bones.Bip01_Spine2;
    if (sp && sp1 && sp2) {
      const D = new THREE.Quaternion().setFromAxisAngle(UP, this.aimYaw).multiply(k.a.chest.clone().slerp(k.b.chest, k.t));
      const c = D.multiply(sp2.getWorldQuaternion(new THREE.Quaternion()).invert());
      if (c.w < 0) c.set(-c.x, -c.y, -c.z, -c.w);
      const s = Math.sqrt(Math.max(0, 1 - c.w * c.w)), ang = 2 * Math.acos(Math.min(1, c.w));
      if (s > 1e-6 && ang > 1e-5) {
        const axis = new THREE.Vector3(c.x / s, c.y / s, c.z / s);
        rotW(sp, axis, ang * 0.4); rotW(sp1, axis, ang * 0.3); rotW(sp2, axis, ang * 0.3);
      }
    }
    if (w < 0.999) bones.forEach((b, i) => b.quaternion.copy(keep[i].slerp(b.quaternion, w)));
    this.model!.updateMatrixWorld(true);
  }
  private hipT = 0;
  private trigger = 0;
  private cool = 0;
  private autoReload = 0;
  private recoil = 0;
  private slideT = 0;
  private ik: Arms | null = null;
  private gunM: GunModel | null = null;
  private slideKick = new THREE.Vector3();
  /** The move under way: which, seconds into it, which of its moments already happened. */
  private act: { kind: ActKind; t: number; did: Set<string> } | null = null;
  /** The fresh magazine in the left hand during a reload. */
  private magHand: THREE.Group | null = null;
  /** How fast the body is going (for the dropped magazine). */
  private vel = new THREE.Vector3();
  /** Ground velocity of the body as drawn (m/s), for whoever needs to know how fast the player moves. */
  get groundVel() { return this.vel; }

  get reloading() { return this.act?.kind === 'reload'; }
  /** A reload or the suppressor going on / off: no aiming or shooting until it's done. */
  get busy() { return !!this.act; }
  /** Pick a weapon (from the wheel). */
  setWeapon(w: WeaponId) {
    if (w === this.weapon) return;
    this.endAct(true); this.endPuff();
    this.weapon = w; this.autoReload = 0; this.trigger = 0; this.hipT = 0; this.aimingNow = false;
    if (w === 'pistol' && this.ammo <= 0) this.autoReload = 0.4;
  }
  /** Every frame: right mouse held, the camera's direction and the point under the aim dot. */
  aim(held: boolean, dir: THREE.Vector3, point: THREE.Vector3) {
    const armed = this.active && !this.down && this.weapon === 'pistol' && !!this.gunM && !!this.ik && !this.act && this.drawT > 0.9;
    this.aimHeld = armed && held;
    this.aimingNow = this.aimHeld || (armed && this.hipT > 0);
    this.aimDir.copy(dir).normalize(); this.aimPoint.copy(point);
    this.aimYaw = Math.atan2(dir.x, dir.z);
  }
  /** Left click with the pistol: fires as soon as the arms are up (from the hip they come up first). */
  pull() {
    if (!this.active || this.weapon !== 'pistol' || !this.gunM || !this.ik || this.act) return;
    this.trigger = 0.35;
    if (!this.aimHeld) { this.hipT = 1.1; this.aimingNow = true; }
  }
  /** Called each frame after the body moved: the shot when one is due ('dry': empty, a reload starts). */
  takeShot(): { from: THREE.Vector3; dir: THREE.Vector3 } | 'dry' | null {
    if (this.trigger <= 0 || !this.gunM || this.act || this.cool > 0 || this.aimW < 0.75 || this.down) return null;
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
  /** R: a full reload (also on its own when the magazine runs dry). */
  startReload() {
    if (this.act || this.ammo >= PISTOL.clip || !this.canAct()) return;
    this.startAct('reload');
  }
  /** X: the suppressor off / back on, screwed by hand. */
  toggleSuppressor() {
    if (this.act || !this.canAct()) return;
    this.startAct(this.suppressed ? 'canOff' : 'canOn');
  }
  private canAct() { return this.active && this.weapon === 'pistol' && !!this.gunM && !!this.ik && !!this.bones.Bip01_Spine2 && !!this.bones.Bip01_Neck; }
  private startAct(kind: ActKind) {
    this.act = { kind, t: 0, did: new Set() };
    this.autoReload = 0; this.trigger = 0; this.hipT = 0; this.aimHeld = false; this.aimingNow = false;
  }
  /** The move is over, or cut short (a weapon change, getting on a bike): everything back in its place. A reload cut
   *  after the empty magazine fell and before the new one went in leaves the gun empty. */
  private endAct(cut = false) {
    const A = this.act;
    this.act = null;
    if (!A) return;
    if (cut && A.kind === 'reload' && A.did.has('drop') && !A.did.has('seat')) this.ammo = 0;
    const gm = this.gunM;
    if (gm) { gm.can.position.copy(gm.canBase); gm.can.quaternion.identity(); gm.can.visible = this.suppressed; }
    if (this.magHand) this.magHand.visible = false;
  }
  /** The move's clock and its sound moments (the magazine's fall is placed with the gun, in actProps). */
  private tickAct(dt: number) {
    const A = this.act;
    if (!A) return;
    A.t += dt;
    const once = (id: string, at: number) => { if (A.t < at || A.did.has(id)) return false; A.did.add(id); return true; };
    if (A.kind === 'reload') {
      if (once('out', RL.release - 0.04)) this.onActSound?.('mag_out');
      if (once('in', RL.seat - 0.25)) this.onActSound?.('mag_in');
      if (once('seat', RL.seat)) this.ammo = PISTOL.clip;
      if (once('rack', RL.slam - 0.38)) this.onActSound?.('slide_rack');
    } else {
      if (once('snd', 0)) this.onActSound?.('can_screw');
      const off = A.kind === 'canOff';
      if (once('flip', off ? CN.off : CO.seated)) { this.suppressed = !off; this.onCan?.(this.suppressed); }
    }
  }
  /** Timers, then the arms (the aim, or a two-handed move), the fingers, the gun in the right hand. */
  private updateWeapon(dt: number) {
    if (this.cool > 0) this.cool -= dt;
    if (this.trigger > 0) this.trigger -= dt;
    if (this.hipT > 0) this.hipT -= dt;
    if (this.autoReload > 0 && (this.autoReload -= dt) <= 0) this.startReload();
    this.recoil *= Math.exp(-dt * 13);
    if (this.slideT > 0) this.slideT -= dt;
    const gm = this.gunM, ik = this.ik, armed = this.active && this.weapon === 'pistol';
    if (this.act && (!armed || !gm || !ik)) this.endAct(true);
    // draw / holster over DRAW_TIME; the gun only exists in the hand once the hand reached the holster
    this.drawT = THREE.MathUtils.clamp(this.drawT + (armed ? 1 : -1) * dt / DRAW_TIME, 0, 1);
    if (!this.active) this.drawT = 0;
    this.sprintW += ((this.sprintNow && armed ? 1 : 0) - this.sprintW) * Math.min(1, dt * 6);
    // aim sway: a damped spring (w 14 rad/s, zeta 0.9: ~0.12 s lag, no overshoot to wobble on) chasing the aim
    const W = 14, Z = 0.9;
    this.aimDt = dt;
    if (this.aimW <= 0.005) this.aimBaseOk = false;
    if (this.drawT <= 0) this.carryBaseOk = false;
    this.swayV.addScaledVector(this.aimDir.clone().sub(this.swayDir), W * W * dt).multiplyScalar(Math.max(0, 1 - 2 * Z * W * dt));
    this.swayDir.addScaledVector(this.swayV, dt);
    if (this.swayDir.angleTo(this.aimDir) > 0.6) { this.swayDir.copy(this.aimDir); this.swayV.set(0, 0, 0); }
    this.swayDir.normalize();
    const holstering = !armed && this.drawT > 0 && this.active && !this.down;
    if (gm) gm.root.visible = !!ik && (armed || holstering) && this.drawT >= DRAW_SHOW;
    this.aimW += ((this.aimingNow && armed && !this.act ? 1 : 0) - this.aimW) * Math.min(1, dt * 15);
    if (!ik || !this.model || !this.active) return;
    this.mesh.updateMatrixWorld(true);
    if (this.weapon === 'fists') {
      this.fists(ik);
      if (holstering && gm) { this.carryArms(ik, 1 - this.aimW); curlFingers(ik.R, 1, C_GRIP); this.placeGun(gm, ik); }
      return;
    }
    if (!armed || !gm) return;
    this.tickAct(dt);
    if (!this.act && this.aimW < 0.995) this.carryArms(ik, 1 - this.aimW);
    // the aim itself: on each drawn frame once the stance is in (aimFrame); here until then, and while a reload or
    // the silencer takes the hands off it (the aim blending out)
    if (this.aimW > 0.005 && (!this.stance || this.act)) this.raiseArms(ik, this.aimW);
    const left = this.act ? this.workArms(ik, gm) : null;
    curlFingers(ik.R, 1, C_GRIP);
    if (left && left.w > 0.005) curlFingers(ik.L, left.w, left.curl);
    this.placeGun(gm, ik);
    this.gripThumb(ik, gm);
    if (!this.stance) this.supportThumb(ik, gm);
    if (this.act) {
      this.actProps(gm, ik);
      if (this.act.t >= ACT_END[this.act.kind]) this.endAct();
    }
  }
  /**
   * The one-handed aim: chest and head take part of the pitch; the right arm reaches straight out from the shoulder,
   * the gun at chin height a little in toward the middle, the bore on the aim point; the left arm stays down.
   * Recoil flips the muzzle up and brings the hand back.
   */
  private raiseArms(ik: Arms, w: number) {
    const up = UP, fwd = this.aimDir.clone();
    const right = new THREE.Vector3().crossVectors(fwd, up).normalize(), upA = right.clone().cross(fwd).normalize();
    // The shoulders where the stance puts them, turned with the aim (not where the bones are this frame): the
    // stance clip's shoulder places on the model's origin, turned to the aim's yaw. The body's own height (crouch,
    // a step up) comes in through their offset from the real shoulders, low-passed in the aim's yaw frame: a flick
    // doesn't move it, the walk's bob is filtered out of it. So the gun sits still on the view; the arms take up the rest.
    const yawQ = new THREE.Quaternion().setFromAxisAngle(up, this.aimYaw);
    const SRa = ik.R.up.getWorldPosition(new THREE.Vector3()), SLa = ik.L.up.getWorldPosition(new THREE.Vector3());
    let SR = SRa.clone(), SL = SLa.clone();
    if (this.stance) {
      const k = this.stanceKeys(), o = this.model!.getWorldPosition(new THREE.Vector3());
      SR = o.clone().add(k.a.SR.clone().lerp(k.b.SR, k.t).applyQuaternion(yawQ));
      SL = o.clone().add(k.a.SL.clone().lerp(k.b.SL, k.t).applyQuaternion(yawQ));
      const off = SRa.clone().add(SLa).sub(SR).sub(SL).multiplyScalar(0.5).applyQuaternion(yawQ.clone().invert());
      if (!this.aimBaseOk) { this.aimBase.copy(off); this.aimBaseOk = true; }
      this.aimBase.lerp(off, 1 - Math.exp(-this.aimDt * 4));
      const offW = this.aimBase.clone().applyQuaternion(yawQ);
      SR.add(offW); SL.add(offW);
    }
    // Two hands, a triangle: the gun on the middle line just under the eyes, the arms all but straight (soft
    // elbows), the bore on the aim point.
    const SC = SR.clone().add(SL).multiplyScalar(0.5);
    const base = SC.addScaledVector(upA, HOLD.up).addScaledVector(right, HOLD.right);
    // (the wrist sits ~GRIP.f behind the grip point: reach that much further so the arm is as straight as asked)
    const reach = HOLD.reach * (ik.R.a + ik.R.b) + GRIP.f;
    const D = base.clone().sub(SR), dd = D.dot(fwd);
    const r = -dd + Math.sqrt(Math.max(0, dd * dd - D.lengthSq() + reach * reach));
    const P = base.clone().addScaledVector(fwd, r);
    const G = this.aimPoint.clone().sub(P);
    if (G.lengthSq() < 1) G.copy(fwd);
    G.normalize();
    // recoil: the muzzle flips up, the hands come back a little, and it settles (this.recoil decays fast)
    const rc = this.recoil;
    G.addScaledVector(upA, 0.22 * rc).normalize();
    P.addScaledVector(upA, 0.018 * rc).addScaledVector(fwd, -0.035 * rc);
    const Yg = up.clone().addScaledVector(G, -up.dot(G)).normalize();
    const h = this.rightHandFor(P, G, Yg);
    const poleR = right.clone().multiplyScalar(0.55).addScaledVector(up, -1).addScaledVector(fwd, -0.25);
    reachArm(ik.R, h.wrist, poleR, handQuat(ik.R, h.F, h.U), w);
    // The support hand: the left palm against the grip's open left side, heel to heel with the right hand, its
    // fingers wrapped over the front of the right hand's (pointing down and across), the wrist canted down; thumbs
    // forward along the frame (gripThumbs). Not while it holds the cigar.
    if (this.puffArm === ik.L) return;
    const gl = Yg.clone().cross(G).normalize();   // the gun's left
    const palm = P.clone().addScaledVector(gl, SUPPORT.left).addScaledVector(Yg, SUPPORT.down).addScaledVector(G, SUPPORT.fwd);
    const FL = G.clone().multiplyScalar(SUPPORT.fG).addScaledVector(Yg, -SUPPORT.fY).addScaledVector(gl, -SUPPORT.fX).normalize();
    const UL = Yg.clone().addScaledVector(G, SUPPORT.uG); UL.addScaledVector(FL, -UL.dot(FL)).normalize();
    const poleL = right.clone().multiplyScalar(-0.55).addScaledVector(up, -1).addScaledVector(fwd, -0.25);
    reachArm(ik.L, palm.addScaledVector(FL, -SUPPORT.wrist), poleL, handQuat(ik.L, FL, UL), w);
    curlFingers(ik.L, w, C_SUPPORT);
  }
  /**
   * The pistol out but not aimed: low ready, the gun hand by the right thigh, elbow a little bent, muzzle at the ground
   * ahead; sprinting it comes up close to the chest. Drawing (drawT 0 -> DRAW_SHOW) the hand first goes to the holster
   * at the right hip, then up to the carry. The chest leans ~3 deg forward and the free arm swings less. w: how much.
   */
  private carryArms(ik: Arms, w: number) {
    if (w <= 0.005) return;
    const up = new THREE.Vector3(0, 1, 0), mq = this.mesh.getWorldQuaternion(new THREE.Quaternion());
    const fwd = new THREE.Vector3(0, 0, 1).applyQuaternion(mq); fwd.y = 0; fwd.normalize();
    const right = new THREE.Vector3(-fwd.z, 0, fwd.x);
    const d = this.drawT, inHand = THREE.MathUtils.smoothstep(d, DRAW_SHOW, 1);
    const cw = w * inHand;
    for (const b of ik.spine) rotW(b, right, -0.026 * cw * (1 - this.sprintW));   // ~3 deg over the two bones
    // Steady carry (as the aim): the gun hangs off the shoulder's place in the body's own frame, low-passed, so the
    // run's bob and shoulder roll don't shake it (it swung ~35 x 57 px on screen running); the arm takes them up.
    const SRnow = ik.R.up.getWorldPosition(new THREE.Vector3()), loc = this.mesh.worldToLocal(SRnow.clone());
    if (!this.carryBaseOk) { this.carryBase.copy(loc); this.carryBaseOk = true; }
    this.carryBase.lerp(loc, 1 - Math.exp(-this.aimDt * 3));
    const SR = this.mesh.localToWorld(this.carryBase.clone());
    const at = (x: number, y: number, z: number) => SR.clone().addScaledVector(right, x).addScaledVector(up, y).addScaledVector(fwd, z);
    // [grip point, muzzle direction] for holster, carry, sprint-carry
    const hip = { P: at(0.02, -0.6, 0.02), G: fwd.clone().multiplyScalar(0.15).addScaledVector(up, -1) };
    const sw = this.sprintW;
    const carry = { P: at(0.0, -0.52, 0.2).lerp(at(-0.16, -0.3, 0.24), sw), G: fwd.clone().multiplyScalar(0.55 + 0.1 * sw).addScaledVector(up, -0.85).addScaledVector(right, -0.15 - 0.35 * sw) };
    const P = hip.P.clone().lerp(carry.P, inHand), G = hip.G.clone().lerp(carry.G, inHand).normalize();
    // the lag of the aim spring swings the carried gun a little too (weight)
    const lag = new THREE.Quaternion().setFromUnitVectors(this.aimDir, this.swayDir);
    G.applyQuaternion(new THREE.Quaternion().slerp(lag, 0.5)).normalize();
    const Yg = fwd.clone().addScaledVector(G, -fwd.dot(G)).normalize();
    const h = this.rightHandFor(P, G, Yg);
    const poleR = right.clone().multiplyScalar(0.6).addScaledVector(fwd, -1).addScaledVector(up, -0.3);
    reachArm(ik.R, h.wrist, poleR, handQuat(ik.R, h.F, h.U), w * THREE.MathUtils.smoothstep(d, 0, DRAW_SHOW * 0.8));
    // the free (left) arm: its swing pulled 40% (sprint 50%) toward a hang beside the thigh
    if (this.puffArm === ik.L || cw < 0.01) return;
    const L = ik.L, SL = L.up.getWorldPosition(new THREE.Vector3());
    const cur = L.hand.getWorldPosition(new THREE.Vector3());
    const hang = SL.clone().addScaledVector(up, -0.5).addScaledVector(fwd, 0.04).addScaledVector(right, -0.04);
    const poleL = right.clone().multiplyScalar(-0.6).addScaledVector(fwd, -1);
    reachArm(L, cur.lerp(hang, 0.4 + 0.1 * sw), poleL, L.hand.getWorldQuaternion(new THREE.Quaternion()), cw);
  }
  /** Where the right wrist goes, and the hand's frame, to hold the gun at P (grip) with the muzzle along G, top Yg. */
  private rightHandFor(P: THREE.Vector3, G: THREE.Vector3, Yg: THREE.Vector3) {
    const F = G.clone().multiplyScalar(Math.cos(GRIP_A)).addScaledVector(Yg, -Math.sin(GRIP_A));
    const U = G.clone().multiplyScalar(Math.sin(GRIP_A)).addScaledVector(Yg, Math.cos(GRIP_A));
    const N = U.clone().cross(F);
    return { wrist: P.clone().addScaledVector(F, -GRIP.f).addScaledVector(N, -GRIP.n).addScaledVector(U, -GRIP.u), F, U };
  }
  /** The gun's frame in the world as the right hand holds it: grip origin, its left, up, muzzle, rotation. */
  private gunFrame(ik: Arms) {
    const hq = ik.R.hand.getWorldQuaternion(new THREE.Quaternion());
    const F = ik.R.f.clone().applyQuaternion(hq), U = ik.R.u.clone().applyQuaternion(hq), N = U.clone().cross(F);
    const z = F.clone().multiplyScalar(Math.cos(GRIP_A)).addScaledVector(U, Math.sin(GRIP_A));
    const y = F.clone().multiplyScalar(-Math.sin(GRIP_A)).addScaledVector(U, Math.cos(GRIP_A));
    const o = ik.R.hand.getWorldPosition(new THREE.Vector3()).addScaledVector(F, GRIP.f).addScaledVector(N, GRIP.n).addScaledVector(U, GRIP.u);
    const x = y.clone().cross(z);
    return { o, x, y, z, q: new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z)) };
  }
  /** The gun follows the right hand (aiming, carried, or in a move); the slide kicks back on a shot. */
  private placeGun(gm: GunModel, ik: Arms) {
    const g = this.gunFrame(ik);
    gm.root.position.copy(this.mesh.worldToLocal(g.o.clone()));
    gm.root.quaternion.copy(this.mesh.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(g.q));
    gm.root.updateMatrixWorld(true);
    if (gm.slide) gm.slide.position.copy(gm.slideRest).addScaledVector(this.slideKick, Math.max(0, this.slideT / 0.08));
  }
  /** The right thumb along the gun's left side under the slide (a real firing grip, not a fist beside the gun). */
  private gripThumb(ik: Arms, gm: GunModel) {
    const r = gm.root;
    aimThumb(ik.R, 1, r.localToWorld(new THREE.Vector3(0.024, 0.016, -0.004)), r.localToWorld(new THREE.Vector3(0.022, 0.02, 0.036)));
  }
  /** Fists: both hands clenched, the thumb across the index and middle fingers (not open flat hands). */
  private fists(ik: Arms) {
    for (const arm of [ik.R, ik.L]) {
      if (arm === this.puffArm) continue;   // holding the cigar
      if (this.held && arm === ik.R) continue;   // holding food / the binoculars
      curlFingers(arm, 1, C_FIST);
      const hq = arm.hand.getWorldQuaternion(new THREE.Quaternion());
      const F = arm.f.clone().applyQuaternion(hq), U = arm.u.clone().applyQuaternion(hq);
      const N = U.clone().cross(F).multiplyScalar(arm.side);   // palm side
      const mid = (d: number) => arm.fingers.find((f) => f.d === d && f.j === 1)?.bone.getWorldPosition(new THREE.Vector3());
      const a = mid(0), b = mid(1);
      if (a && b) aimThumb(arm, 1, a.addScaledVector(N, 0.012).addScaledVector(F, -0.01), b.addScaledVector(N, 0.012).addScaledVector(F, -0.014));
    }
  }
  /** The chest's frame for the two-handed moves: Spine2, up along the spine to the neck (so it leans with the torso
   *  at a run), forward the way the body faces; x is his left. */
  private chestFrame() {
    const o = this.bones.Bip01_Spine2!.getWorldPosition(new THREE.Vector3());
    const y = this.bones.Bip01_Neck!.getWorldPosition(new THREE.Vector3()).sub(o).normalize();
    const z = new THREE.Vector3(0, 0, 1).applyQuaternion(this.mesh.getWorldQuaternion(new THREE.Quaternion()));
    z.addScaledVector(y, -z.dot(y)).normalize();
    const x = y.clone().cross(z);
    return { o, x, y, z, q: new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z)) };
  }
  /** The suppressor turns at t: the hand's angle round the bore (each turn, then the regrip back; the last one held),
   *  how far the can itself has turned, and how loose the grip is (regripping). Unscrewing turns it anticlockwise
   *  seen from the muzzle. */
  private twist(t: number, off: boolean) {
    let hand = 0, can = 0, loose = 0;
    TURNS.forEach((Te, i) => {
      const last = i === TURNS.length - 1;
      const turn = THREE.MathUtils.smoothstep(t, Te - 0.16, Te + 0.02);
      hand += turn - (last ? 0 : THREE.MathUtils.smoothstep(t, Te + 0.06, Te + 0.2));
      can += turn;
      if (!last) loose += bump(t, Te + 0.03, Te + 0.1, Te + 0.22);
    });
    const s = off ? 1.1 : -1.1;
    return { hand: hand * s, can: can * s, loose };
  }
  /**
   * A two-handed move on top of whatever the legs are doing. The gun is held in front of the chest (in the chest's
   * frame, so it works at a walk, a jog and a sprint) and the right arm reaches it; then the left hand works on the
   * gun where the right hand really holds it (magazine well, slide, suppressor) or at the belt. Returns the left
   * hand's fingers and how much of them (the right hand stays round the grip).
   */
  private workArms(ik: Arms, gm: GunModel): { curl: Curl; w: number } {
    const A = this.act!, t = A.t, k = (a: number, b: number) => THREE.MathUtils.smoothstep(t, a, b);
    const B = this.chestFrame();
    const at = (x: number, y: number, z: number) => B.o.clone().addScaledVector(B.x, x).addScaledVector(B.y, y).addScaledVector(B.z, z);
    // the gun: [left, up, forward] from the chest, then yaw (muzzle to his left), pitch (up), roll (top to his right)
    let g: number[], wR: number;
    if (A.kind === 'reload') {
      const flick = bump(t, RL.release - 0.03, RL.release + 0.03, RL.release + 0.2);
      const jolt = bump(t, RL.seat - 0.02, RL.seat + 0.01, RL.seat + 0.12);
      const push = bump(t, RL.over, RL.slam - 0.03, RL.slam + 0.12);
      const kick = bump(t, RL.slam - 0.01, RL.slam + 0.02, RL.slam + 0.14);
      const flat = bump(t, RL.flat - 0.12, RL.flat + 0.04, RL.flat + 0.3);
      g = [-0.04 - 0.025 * flick, 0.04 - 0.035 * flick + 0.02 * jolt + 0.03 * flat, 0.3 + 0.035 * push + 0.06 * flat,
        0.3 - 0.2 * flat, 0.55 + 0.12 * jolt + 0.12 * kick - 0.5 * flat, 0.3 + 0.4 * flick - 1.75 * flat];
      wR = k(0, RL.up) * (1 - k(RL.flat + 0.14, RL.end));
    } else {
      const E = A.kind === 'canOff' ? CN : CO;
      g = [-0.02, 0.0, 0.22, 0.9, 0.1, -0.08 * Math.abs(this.twist(t, true).hand)];
      wR = k(0, E.up) * (1 - k(E.end - 0.42, E.end));
    }
    const gq = B.q.clone().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(-g[4], g[3], g[5], 'YXZ')));
    const rh = this.rightHandFor(at(g[0], g[1], g[2]), new THREE.Vector3(0, 0, 1).applyQuaternion(gq), new THREE.Vector3(0, 1, 0).applyQuaternion(gq));
    const poleR = B.x.clone().multiplyScalar(-0.8).addScaledVector(B.y, -1).addScaledVector(B.z, -0.3);
    reachArm(ik.R, rh.wrist, poleR, handQuat(ik.R, rh.F, rh.U), wR);
    // the left hand, on the gun as the right hand really holds it now
    const gf = this.gunFrame(ik), L = ik.L;
    const toW = (v: THREE.Vector3) => gf.o.clone().addScaledVector(gf.x, v.x).addScaledVector(gf.y, v.y).addScaledVector(gf.z, v.z);
    type Pose = { w: THREE.Vector3; q: THREE.Quaternion };
    const pose = (wrist: THREE.Vector3, F: THREE.Vector3, U: THREE.Vector3): Pose => ({ w: wrist, q: handQuat(L, F, U) });
    const mix = (a: Pose, b: Pose, s: number): Pose => (s <= 0 ? a : s >= 1 ? b : { w: a.w.clone().lerp(b.w, s), q: a.q.clone().slerp(b.q, s) });
    // at the belt, palm in, fingers down
    const hip = pose(at(0.19, -0.2, 0.06), B.y.clone().negate(), B.z);
    // round a magazine whose base is s below the seated position: palm on its left side, fingers round its front
    const Mu = gm.gripUp.clone().applyQuaternion(gf.q), Mf = gf.z.clone().addScaledVector(Mu, -gf.z.dot(Mu)).normalize();
    const Nm = Mf.clone().cross(Mu), well = toW(gm.well);
    const magAt = (s: number) => pose(well.clone().addScaledVector(Mu, 0.035 - s).addScaledVector(Nm, -0.03).addScaledVector(Mf, -0.045), Mf, Mu);
    // over the top of the slide at its rear serrations, palm down, fingers down its right side, pulled back by `pull`
    const rack = toW(gm.rack);
    const slideAt = (pull: number) => pose(rack.clone().addScaledVector(gf.y, 0.018).addScaledVector(gf.x, 0.045).addScaledVector(gf.z, -pull), gf.x.clone().negate(), gf.z.clone().negate());
    // round the suppressor from its left, fingers over the top, `dz` forward along the bore, turned `phi` round it
    const canAt = (dz: number, phi: number) => {
      const ax = toW(new THREE.Vector3(0, gm.canBase.y, gm.canBase.z + 0.07 + dz));
      const off = gf.x.clone().multiplyScalar(0.0315).addScaledVector(gf.y, -0.045).applyAxisAngle(gf.z, phi);
      return pose(ax.add(off), gf.y.clone().applyAxisAngle(gf.z, phi), gf.z.clone().negate());
    };
    let tgt: Pose, wL: number, curl: Curl;
    if (A.kind === 'reload') {
      wL = k(0.12, 0.36) * (1 - k(RL.slam + 0.12, RL.end - 0.12));
      tgt = mix(hip, magAt(0.15), k(RL.grab + 0.02, RL.under));
      const s = kf(t, [[RL.under, 0.15], [RL.seat - 0.07, 0.045], [RL.seat - 0.045, 0.052], [RL.seat, 0], [RL.seat + 0.09, 0.03]]);
      if (t > RL.under) tgt = magAt(s);
      if (t > RL.seat + 0.04) tgt = mix(magAt(s), slideAt(0), k(RL.seat + 0.04, RL.over));
      if (t > RL.over) {
        const sl = slideAt(kf(t, [[RL.pull, 0], [RL.slam - 0.02, 0.062]])), f = k(RL.slam, RL.slam + 0.14);
        tgt = { w: sl.w.addScaledVector(gf.x, 0.09 * f).addScaledVector(gf.y, 0.035 * f).addScaledVector(gf.z, -0.04 * f), q: sl.q };
      }
      curl = lerpCurl(C_REST, C_HOLD, k(RL.grab - 0.07, RL.grab));
      curl = lerpCurl(curl, C_REST, k(RL.seat - 0.05, RL.seat - 0.01));
      curl = lerpCurl(curl, C_HOLD, k(RL.over - 0.06, RL.over));
      curl = lerpCurl(curl, C_OPEN, k(RL.slam, RL.slam + 0.06));
    } else if (A.kind === 'canOff') {
      const tw = this.twist(t, true);
      wL = k(0.12, CN.grip) * (1 - k(CN.stow, CN.end - 0.05));
      tgt = canAt(0.075 * k(CN.pull, CN.off), tw.hand);
      if (t > CN.off) tgt = mix(tgt, hip, k(CN.off, CN.stow));
      curl = lerpCurl(C_REST, C_HOLD, k(CN.grip - 0.1, CN.grip));
      curl = lerpCurl(curl, C_REST, Math.max(tw.loose, k(CN.stow - 0.03, CN.stow + 0.1)));
    } else {
      const tw = this.twist(t, false);
      wL = k(0, 0.2) * (1 - k(CO.away, CO.end - 0.1));
      tgt = mix(hip, canAt(0.075 * (1 - k(CO.at, CO.on)), tw.hand), k(CO.take, CO.at));
      curl = lerpCurl(C_REST, C_HOLD, k(CO.take - 0.08, CO.take));
      curl = lerpCurl(curl, C_REST, Math.max(tw.loose, k(CO.seated, CO.away)));
    }
    const poleL = B.x.clone().multiplyScalar(0.8).addScaledVector(B.y, -1).addScaledVector(B.z, -0.3);
    reachArm(L, tgt.w, poleL, tgt.q, wL);
    return { curl, w: wL };
  }
  /** Put an object (a child of the body) at a world position / rotation. */
  private setLocal(o: THREE.Object3D, p: THREE.Vector3, q: THREE.Quaternion) {
    o.position.copy(this.mesh.worldToLocal(p.clone()));
    o.quaternion.copy(this.mesh.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(q));
  }
  /** The magazines and the suppressor through a move: in the left hand, on the gun, falling, or put away. */
  private actProps(gm: GunModel, ik: Arms) {
    const A = this.act!, t = A.t;
    const hq = ik.L.hand.getWorldQuaternion(new THREE.Quaternion()), hp = ik.L.hand.getWorldPosition(new THREE.Vector3());
    const f = ik.L.f.clone().applyQuaternion(hq), u = ik.L.u.clone().applyQuaternion(hq), n = f.clone().cross(u);
    const gq = gm.root.getWorldQuaternion(new THREE.Quaternion());
    const Mu = gm.gripUp.clone().applyQuaternion(gq), G = new THREE.Vector3(0, 0, 1).applyQuaternion(gq);
    const Mf = G.clone().addScaledVector(Mu, -G.dot(Mu)).normalize();
    const magQ = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(Mu.clone().cross(Mf), Mu, Mf));
    if (A.kind === 'reload') {
      // the empty one: out of the grip, flicked down and away
      if (t >= RL.release && !A.did.has('drop')) {
        A.did.add('drop');
        const v = this.vel.clone().addScaledVector(Mu, -1.4).addScaledVector(new THREE.Vector3(-1, 0, 0).applyQuaternion(gq), 0.35);
        this.onMagDrop?.(gm.root.localToWorld(gm.well.clone()), magQ.clone(), v, this.footY ?? this.position().y);
      }
      // the fresh one: in the fist (base in the palm, sticking up past the index), then lined up with the grip, going in
      const mag = this.magHand;
      if (mag) {
        mag.visible = t > RL.grab - 0.04 && t < RL.seat;
        if (mag.visible) {
          const inHandP = hp.clone().addScaledVector(u, -0.035).addScaledVector(n, 0.03).addScaledVector(f, 0.045);
          const inHandQ = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(u.clone().cross(f), u, f));
          const s = kf(t, [[RL.under, 0.15], [RL.seat - 0.07, 0.045], [RL.seat - 0.045, 0.052], [RL.seat, 0]]);
          const atGun = gm.root.localToWorld(gm.well.clone()).addScaledVector(Mu, -s);
          const b = THREE.MathUtils.smoothstep(t, RL.under - 0.1, RL.under);
          this.setLocal(mag, inHandP.lerp(atGun, b), inHandQ.slerp(magQ, b));
        }
      }
      return;
    }
    // the suppressor: threaded on the barrel (turning with the hand), or carried in the left hand
    const can = gm.can, off = A.kind === 'canOff', tw = this.twist(t, off);
    const onGun = off ? t < CN.pull : t >= CO.on;
    can.visible = off ? t < CN.stow : t > CO.take - 0.02;
    if (onGun) { can.position.copy(gm.canBase); can.quaternion.setFromAxisAngle(new THREE.Vector3(0, 0, 1), tw.can); return; }
    const p = hp.clone().addScaledVector(n, 0.0315).addScaledVector(f, 0.045).addScaledVector(u, 0.07);
    const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(n.clone().negate(), f, u.clone().negate()));
    can.position.copy(gm.root.worldToLocal(p));
    can.quaternion.copy(gq.clone().invert().multiply(q));
  }

  // ---- The cigar. Now and then, standing about, a drag on it with the free hand (the left while the pistol is out,
  // the right otherwise): up to the lips, a draw (the lit end glows), taken away, the smoke blown out chin up, back in
  // the corner of the mouth. A thin wisp rises off the lit end all the time. Aiming, a reload or a punch cuts it. ----
  /** Smoke: a wisp off the lit end, or blown out of the mouth (exhale). The game draws it. */
  onSmoke?: (p: THREE.Vector3, v: THREE.Vector3, exhale: boolean) => void;
  private cigar: THREE.Object3D | null = null;
  private ember: THREE.MeshStandardMaterial | null = null;
  /** The cigar's place in the corner of the mouth (its matrix on the head bone). */
  private cigarRest = new THREE.Matrix4();
  /** The face's forward and the middle of the mouth, in the head bone's frame. */
  private faceLocal = new THREE.Vector3(0, 0, 1);
  private mouthLocal = new THREE.Vector3();
  /** Seconds into a drag (-1: none), and the wait (standing about) until the next one. */
  private puffT = -1;
  private puffWait = 6 + Math.random() * 5;
  private puffArm: Arm | null = null;
  /** The cigar in the hand (relative to the hand bone), from the moment it's taken. */
  private cigInHand: THREE.Matrix4 | null = null;
  private wispAcc = 0;
  private blowAcc = 0;
  /** A lit cigar in the corner of the mouth (the wheel's items page throws it away or lights a new one: they never
   *  run out). */
  private smokingOn = true;
  get smoking() { return this.smokingOn; }
  /** A cigar move under way: 'drop' takes it out of the mouth and lets it fall, 'light' takes a new one out of the
   *  trouser pocket, puts it in the corner of the mouth and draws on it. */
  private cigAct: { kind: 'drop' | 'light'; t: number; prev: THREE.Vector3 | null; v: THREE.Vector3 } | null = null;
  /** Thrown-away cigars: falling, then on the ground still smoking, gone a second after they land (as the mags). */
  private cigDrops: { obj: THREE.Object3D; v: THREE.Vector3; w: THREE.Vector3; s0: THREE.Vector3; floor: number; t: number; hitT: number; hits: number; rest: boolean; wisp: number }[] = [];

  /** Set by the game: a ball in the hands or at the feet (src/sim/balls.ts); no drag on the cigar meanwhile. */
  handsFull = false;
  /** The sports (src/sim/balls.ts): pace on a pitch, a heading to turn to, a take-off, the air's drift, a side step,
   *  standing still, and the pose layer over the gait (applied after the foot IK). */
  sport: SportBody = body0();
  /** The gait cycle's phase (0 = left foot forward, 0.5 = right): the dribble's touches go with the strides. */
  get gaitPhase() { return this.loco?.phase ?? 0; }
  get onGround() { return this.grounded; }
  private foot0 = 1.1;
  private foot0Ok = false;
  /**
   * The sports pose (SportPose) on the bones, after the foot IK: both knees bent for a crouch (the body lowered so
   * the feet stay down), the trunk leant / twisted / tilted, then each leg and arm swung to its key (absolute in the
   * body's side view, or added to the gait's own), each by its weight. Bones are reset to the clip every step.
   */
  private sportLayer() {
    const P = this.sport.pose, B = this.legs, m = this.model;
    if (!P || !m || !this.active || this.down || !B.LT || !B.RT || !B.LC || !B.RC || !B.LFoot || !B.RFoot) return;
    if (!this.crToes.length) this.crToes = [m.getObjectByName('Bip01_L_Toe0'), m.getObjectByName('Bip01_R_Toe0')];
    this.mesh.updateMatrixWorld(true);
    const F = new THREE.Vector3(Math.sin(this.facing), 0, Math.cos(this.facing)), Y = UP, Rt = F.clone().cross(Y);
    const va = new THREE.Vector3(), vb = new THREE.Vector3();
    const ang = (b: THREE.Object3D, c: THREE.Object3D) => { const v = c.getWorldPosition(va).sub(b.getWorldPosition(vb)); return Math.atan2(v.dot(F), -v.dot(Y)); };
    const swing = (b: THREE.Object3D, c: THREE.Object3D, to: number, w: number) => rotW(b, Rt, wrap(to - ang(b, c)) * w);
    // the foot's rest angle on the shin, measured once standing
    const toeR = this.crToes[1];
    if (!this.foot0Ok && toeR && this.grounded && this.loco?.state === 'idle') { this.foot0 = ang(B.RFoot, toeR) - ang(B.RC, B.RFoot); this.foot0Ok = true; }
    const sp = [this.bones.Bip01_Spine, this.bones.Bip01_Spine1, this.bones.Bip01_Spine2], share = [0.4, 0.35, 0.25];
    sp.forEach((b, i) => {
      if (!b) return;
      if (P.lean) rotW(b, Rt, -P.lean * share[i]);
      if (P.twist) rotW(b, Y, P.twist * share[i]);
      if (P.tilt) rotW(b, F, P.tilt * share[i]);
    });
    for (const s of ['L', 'R'] as const) {
      const T = B[s + 'T']!, C = B[s + 'C']!, Fo = B[s + 'Foot']!, toe = this.crToes[s === 'L' ? 0 : 1], sg = s === 'L' ? 1 : -1;
      if (P.crouch > 0.001) { rotW(T, Rt, P.crouch); rotW(C, Rt, -2 * P.crouch); rotW(Fo, Rt, P.crouch); }
      const k = P[s];
      if (!k || k.w < 0.001) continue;
      if (k.rel) {
        if (k.hip) rotW(T, Rt, k.hip * k.w);
        if (k.out) rotW(T, F, sg * k.out * k.w);
        if (k.knee) rotW(C, Rt, -k.knee * k.w);
        if (k.ankle) rotW(Fo, Rt, k.ankle * k.w);
        if (k.turn) rotW(Fo, Y, sg * k.turn * k.w);
      } else {
        swing(T, C, k.hip, k.w);
        if (k.out) rotW(T, F, sg * k.out * k.w);
        swing(C, Fo, ang(T, C) - k.knee, k.w);
        if (toe) swing(Fo, toe, ang(C, Fo) + this.foot0 + k.ankle, k.w);
        if (k.turn) rotW(Fo, Y, sg * k.turn * k.w);
      }
    }
    for (const s of ['L', 'R'] as const) {
      const k = P[(s + 'A') as 'LA' | 'RA'], U = B[s + 'U'], Fa = B[s + 'F'], H = B[s + 'H'], sg = s === 'L' ? 1 : -1;
      if (!k || k.w < 0.001 || !U || !Fa || !H) continue;
      swing(U, Fa, k.fwd, k.w);
      if (k.out) rotW(U, F, sg * k.out * k.w);
      swing(Fa, H, ang(U, Fa) + k.elbow, k.w);
    }
    m.position.y += P.lift - 0.9 * (1 - Math.cos(P.crouch));
  }
  // ---- Held items (the wheel's items page): food or a drink in the right hand, eaten / drunk with the left click;
  // the binoculars, raised to the eyes with both hands while the left button is held (the game zooms the view). ----
  private held: { obj: THREE.Object3D; kind: 'eat' | 'drink' | 'binoc'; w: number; useT: number; offN: number; done: (() => void) | null } | null = null;
  /** Set by the game: the binoculars up (left button held), and the view's yaw / direction to turn to and look along. */
  scoping = false;
  scopeYaw: number | null = null;
  scopeDir = new THREE.Vector3(0, 0, 1);
  /** How far the binoculars are up at the eyes (0..1): the game zooms when it reaches 1. */
  scopeW = 0;
  get holding() { return this.held?.kind ?? null; }
  get using() { return !!this.held && this.held.useT >= 0; }
  /** Put `obj` (a model standing on y = 0) in the right hand; null puts away what's held. */
  holdItem(obj: THREE.Object3D | null, kind: 'eat' | 'drink' | 'binoc' = 'eat') {
    if (this.held) this.mesh.remove(this.held.obj);
    this.held = null; this.scopeW = 0;
    if (!obj) return;
    const piv = new THREE.Group();
    const box = new THREE.Box3().setFromObject(obj), c = box.getCenter(new THREE.Vector3()), sz = box.getSize(new THREE.Vector3());
    obj.position.sub(c); piv.add(obj);
    piv.traverse((o) => { o.castShadow = true; });
    this.mesh.add(piv);
    this.held = { obj: piv, kind, w: 0, useT: -1, offN: THREE.MathUtils.clamp(Math.min(sz.x, sz.z) / 2 + 0.012, 0.03, 0.065), done: null };
    this.endPuff();
  }
  /** Eat / drink what's held: `done` runs once it's gone (the game takes it out of the inventory). */
  useHeld(done: () => void): boolean {
    const h = this.held;
    if (!h || h.kind === 'binoc' || h.useT >= 0 || !this.active || this.down || h.w < 0.9) return false;
    h.useT = 0; h.done = done;
    return true;
  }
  private updateHeld(dt: number) {
    const h = this.held, ik = this.ik, head = this.bones.Bip01_Head;
    if (!h) return;
    const on = this.active && !this.down && !!ik && !!head && !!this.model && !this.inCarSeq;
    h.obj.visible = on;
    if (!on || !ik || !head) { h.w = 0; return; }
    h.w = Math.min(1, h.w + dt * 4);
    const w = THREE.MathUtils.smoothstep(h.w, 0, 1);
    const up = new THREE.Vector3(0, 1, 0), mq = this.mesh.getWorldQuaternion(new THREE.Quaternion());
    const fwd = new THREE.Vector3(0, 0, 1).applyQuaternion(mq); fwd.y = 0; fwd.normalize();
    const right = new THREE.Vector3(-fwd.z, 0, fwd.x);
    const SR = ik.R.up.getWorldPosition(new THREE.Vector3());
    const face = this.faceLocal.clone().applyQuaternion(head.getWorldQuaternion(new THREE.Quaternion())); face.y *= 0.3; face.normalize();
    const mouth = head.localToWorld(this.mouthLocal.clone());
    const basis = (x: THREE.Vector3, y: THREE.Vector3, z: THREE.Vector3) => new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z));
    // the carry: in front of the right side of the chest, forearm forward, fingers round it
    let C = SR.clone().addScaledVector(right, -0.08).addScaledVector(up, -0.36).addScaledVector(fwd, 0.3);
    let F = fwd.clone().multiplyScalar(0.85).addScaledVector(right, -0.5).normalize(), U = up.clone();
    let O = basis(up.clone().cross(fwd), up, fwd);
    let gone = false;
    if (h.kind === 'binoc') {
      this.scopeW = THREE.MathUtils.clamp(this.scopeW + (this.scoping ? dt : -dt) * 3.5, 0, 1);
      const s = THREE.MathUtils.smoothstep(this.scopeW, 0, 1);
      if (s > 0) {
        const d = this.scopeDir.clone().normalize(), x = up.clone().cross(d).normalize(), y = d.clone().cross(x);
        const eyes = mouth.clone().addScaledVector(up, 0.075).addScaledVector(face, 0.02);
        C.lerp(eyes.addScaledVector(d, 0.08), s);
        F.lerp(d.clone().addScaledVector(x, 0.35).normalize(), s).normalize(); U.lerp(y, s).normalize();
        O = O.slerp(basis(x, y, d), s);
        // the left hand on the other tube
        const L = ik.L, FL = d.clone().addScaledVector(x, -0.35).normalize(), NL = y.clone().cross(FL).multiplyScalar(L.side);
        const CL = C.clone().addScaledVector(x, 0.06);
        const poleL = up.clone().negate().addScaledVector(right, -0.7);
        reachArm(L, CL.addScaledVector(FL, -0.07).addScaledVector(NL, -0.035), poleL, handQuat(L, FL, y), s);
        curlFingers(L, s, C_HOLD);
        C.addScaledVector(x, -0.06);   // the right hand on the right tube
        rotW(head, x, 0.04 * s);
      }
    } else if (h.useT >= 0) {
      const t = (h.useT += dt), k = (a: number, b: number) => THREE.MathUtils.smoothstep(t, a, b);
      if (h.kind === 'eat') {
        // up to the mouth, two bites (it gets smaller), down again empty
        const at = k(0.05, 0.55) * (1 - k(1.55, 2.0));
        const bite = bump(t, 0.6, 0.72, 0.85) + bump(t, 1.05, 1.17, 1.3);
        const M = mouth.clone().addScaledVector(face, h.offN - 0.005 - 0.03 * bite).addScaledVector(up, -0.01);
        C.lerp(M, at);
        // held from underneath at the mouth: palm up, fingers forward and across
        const Fe = fwd.clone().multiplyScalar(0.6).addScaledVector(right, -0.8).normalize(), Ue = Fe.clone().cross(up).multiplyScalar(ik.R.side).normalize();
        F.lerp(Fe, at).normalize(); U.lerp(Ue, at); U.addScaledVector(F, -U.dot(F)).normalize();
        h.obj.scale.setScalar(1 - 0.25 * k(0.7, 0.75) - 0.3 * k(1.15, 1.2));
        gone = t > 1.45;
        if (t > 2.05) { const d = h.done; this.holdItem(null); d?.(); return; }
      } else {
        // to the lips, tipped up while he drinks (head back), down again
        const at = k(0.05, 0.5) * (1 - k(1.85, 2.3)), tilt = k(0.45, 0.8) * 0.9 + k(0.9, 1.6) * 0.5;
        const tq = new THREE.Quaternion().setFromAxisAngle(right, tilt * at);
        const Ut = up.clone().applyQuaternion(tq);
        const M = mouth.clone().addScaledVector(face, 0.03).addScaledVector(Ut, -0.075);
        C.lerp(M, at);
        F.applyQuaternion(new THREE.Quaternion().slerp(tq, 1)); U.copy(Ut);
        O = tq.multiply(O);
        rotW(head, right, -0.25 * k(0.5, 1.0) * (1 - k(1.6, 1.9)));
        gone = t > 1.8;
        if (t > 2.35) { const d = h.done; this.holdItem(null); d?.(); return; }
      }
    }
    // the hand: palm against the item's side, fingers round it
    const R = ik.R, N = U.clone().cross(F).multiplyScalar(R.side);
    const Q = handQuat(R, F, U), W = C.clone().addScaledVector(F, -0.07).addScaledVector(N, -h.offN);
    const pole = up.clone().negate().addScaledVector(right, 0.7).addScaledVector(fwd, -0.3);
    reachArm(R, W, pole, Q, w);
    curlFingers(R, w, C_HOLD);
    // the item follows the hand where it actually got to
    R.hand.updateMatrixWorld(true);
    const Wa = R.hand.getWorldPosition(new THREE.Vector3()), Qa = R.hand.getWorldQuaternion(new THREE.Quaternion());
    const dq = Qa.multiply(Q.invert());
    const Cw = Wa.add(C.sub(W).applyQuaternion(dq)), Ow = dq.multiply(O);
    h.obj.visible = !gone;
    if (this.cigar && h.useT >= 0 && h.kind !== 'binoc') this.cigar.visible = false;
    h.obj.position.copy(this.mesh.worldToLocal(Cw));
    h.obj.quaternion.copy(mq.clone().invert().multiply(Ow));
  }

  /** The items page's cigar: throw the one he's smoking away, or light a new one. False if he can't right now. */
  useCigar(): boolean {
    const ik = this.ik;
    if (!this.cigar || !ik || !this.active || this.cigAct || this.act || this.aimingNow || this.blow !== -1 || this.down || this.handsFull) return false;
    this.endPuff();
    this.cigAct = { kind: this.smokingOn ? 'drop' : 'light', t: 0, prev: null, v: new THREE.Vector3() };
    this.cigInHand = null;
    this.puffArm = this.weapon === 'pistol' || this.held ? ik.L : ik.R;
    return true;
  }

  private updateCigar(dt: number) {
    const cig = this.cigar, ik = this.ik, head = this.bones.Bip01_Head;
    this.tickCigDrops(dt);
    if (!cig || !ik || !head || !this.model || !this.active) return;
    const free = !this.act && !this.aimingNow && this.aimW < 0.02 && this.blow === -1 && !this.crouched && this.crW < 0.02 && !this.handsFull;
    if (this.cigAct) {
      // a cigar move goes on walking, crouched or with the gun out; aiming, a reload, a punch or a ball cuts it
      if (this.act || this.aimingNow || this.blow !== -1 || this.handsFull) this.endCigMove();
      else { const glow = this.cigMove(dt, head, cig); if (this.ember) this.ember.emissiveIntensity = 2.5 + glow * (4.5 + Math.sin(this.cigAct ? this.cigAct.t * 37 : 0) * 0.7); }
    }
    cig.visible = this.smokingOn || !!this.cigAct && this.cigAct.kind === 'light' && this.cigAct.t >= CL.take;
    if (!this.smokingOn || this.cigAct) return;
    if (this.puffT >= 0 && !free) this.endPuff();
    if (this.puffT < 0 && free && this.grounded && this.loco?.state === 'idle' && (this.puffWait -= dt) <= 0) {
      this.puffT = 0; this.cigInHand = null;
      this.puffArm = this.weapon === 'pistol' || this.held ? ik.L : ik.R;
    }
    const glow = this.puffT >= 0 ? this.puff(dt, head, cig) : 0;
    if (this.ember) this.ember.emissiveIntensity = 2.5 + glow * (4.5 + Math.sin(this.puffT * 37) * 0.7);
    // the wisp off the lit end (thicker while he draws on it)
    cig.updateMatrixWorld(true);
    this.wispAcc += dt * (3 + 7 * glow);
    while (this.wispAcc >= 1) {
      this.wispAcc -= 1;
      const v = new THREE.Vector3((Math.random() - 0.5) * 0.04, 0.09 + Math.random() * 0.07, (Math.random() - 0.5) * 0.04);
      this.onSmoke?.(cig.localToWorld(new THREE.Vector3(0, 0, 0.11)), v, false);
    }
  }
  /** One drag on the cigar, at its time; returns how hard he's drawing on it (the lit end's glow, 0..1). */
  private puff(dt: number, head: THREE.Object3D, cig: THREE.Object3D): number {
    const t = (this.puffT += dt), arm = this.puffArm!;
    if (t >= PF.end) { this.endPuff(); return 0; }
    const k = (a: number, b: number) => THREE.MathUtils.smoothstep(t, a, b);
    const mq = this.mesh.getWorldQuaternion(new THREE.Quaternion());
    const up = new THREE.Vector3(0, 1, 0), fwd = new THREE.Vector3(0, 0, 1).applyQuaternion(mq);
    const left = new THREE.Vector3(1, 0, 0).applyQuaternion(mq), out = left.clone().multiplyScalar(-arm.side);   // the hand's own side
    // chin up a little to blow the smoke out
    const lift = bump(t, PF.blow0 - 0.15, PF.blow0 + 0.15, PF.blow1);
    if (lift > 0) rotW(head, left.clone().negate(), 0.12 * lift);
    // where the cigar sits in the mouth right now
    const restW = head.matrixWorld.clone().multiply(this.cigarRest);
    const co = new THREE.Vector3(), cq = new THREE.Quaternion();
    restW.decompose(co, cq, new THREE.Vector3());
    const cz = new THREE.Vector3(0, 0, 1).applyQuaternion(cq);   // from the lips out to the lit end
    // a hand holding the cigar at P between the index and middle fingers, palm toward N, fingers along Fd
    const pose = (P: THREE.Vector3, N: THREE.Vector3, Fd: THREE.Vector3) => {
      const F = Fd.clone().addScaledVector(N, -Fd.dot(N)).normalize(), U = F.clone().cross(N).multiplyScalar(arm.side);
      return { w: P.clone().addScaledVector(F, -0.1).addScaledVector(U, -0.012), q: handQuat(arm, F, U) };
    };
    const lips = pose(co.clone().addScaledVector(cz, 0.04), cz.clone().negate(), up.clone().addScaledVector(out, -0.5));
    // away from the lips: out to the side at chin height, palm toward the face, the lit end pointing out and forward
    const awayP = co.clone().addScaledVector(out, 0.16).addScaledVector(fwd, 0.13).addScaledVector(up, -0.17 - 0.02 * k(PF.away1, PF.back0));
    const toFace = co.clone().sub(awayP); toFace.y *= 0.4;
    const away = pose(awayP, toFace.normalize(), up.clone().addScaledVector(out, 0.2).addScaledVector(fwd, -0.25));
    const s = k(PF.away0, PF.away1) * (1 - k(PF.back0, PF.back1));
    const w = k(0, PF.at - 0.08) * (1 - k(PF.let, PF.end - 0.04));
    const pole = up.clone().negate().addScaledVector(out, 0.7).addScaledVector(fwd, -0.2);
    reachArm(arm, lips.w.lerp(away.w, s), pole, lips.q.slerp(away.q, s), w);
    curlFingers(arm, w, lerpCurl(C_REST, C_CIG, k(PF.at - 0.25, PF.grip)));
    // the cigar: in the mouth until it's taken, then in the hand, back in the mouth when he lets go
    arm.hand.updateMatrixWorld(true);
    if (t >= PF.grip && t < PF.let) {
      if (!this.cigInHand) this.cigInHand = arm.hand.matrixWorld.clone().invert().multiply(restW);
      head.matrixWorld.clone().invert().multiply(arm.hand.matrixWorld).multiply(this.cigInHand).decompose(cig.position, cig.quaternion, cig.scale);
    } else this.cigarRest.decompose(cig.position, cig.quaternion, cig.scale);
    // the smoke blown out: a strong stream that tails off
    if (t > PF.blow0 && t < PF.blow1) {
      const e = 1 - (t - PF.blow0) / (PF.blow1 - PF.blow0);
      this.blowAcc += dt * 46 * e;
      const face = this.faceLocal.clone().applyQuaternion(head.getWorldQuaternion(new THREE.Quaternion()));
      const mouth = head.localToWorld(this.mouthLocal.clone()).addScaledVector(face, 0.015);
      while (this.blowAcc >= 1) {
        this.blowAcc -= 1;
        const v = face.clone().multiplyScalar(0.6 + 0.5 * e + Math.random() * 0.25).addScaledVector(up, 0.05).add(this.vel)
          .add(new THREE.Vector3((Math.random() - 0.5) * 0.12, (Math.random() - 0.5) * 0.08, (Math.random() - 0.5) * 0.12));
        this.onSmoke?.(mouth, v, true);
      }
    }
    return bump(t, PF.at - 0.05, PF.grip + 0.2, PF.away0 + 0.1);
  }
  /** The drag is over or cut short: the cigar back in the corner of the mouth, the next one in a while. */
  private endPuff() {
    if (this.cigAct) { this.endCigMove(); return; }
    if (this.cigar) this.cigarRest.decompose(this.cigar.position, this.cigar.quaternion, this.cigar.scale);
    this.puffT = -1; this.puffArm = null; this.cigInHand = null; this.blowAcc = 0;
    this.puffWait = 9 + Math.random() * 9;
    if (this.ember) this.ember.emissiveIntensity = 2.5;
  }

  /** A hand holding the cigar at P between the index and middle fingers, palm toward N, fingers along Fd: the
   *  wrist's place and turn. */
  private cigHand(arm: Arm, P: THREE.Vector3, N: THREE.Vector3, Fd: THREE.Vector3) {
    const F = Fd.clone().addScaledVector(N, -Fd.dot(N)).normalize(), U = F.clone().cross(N).multiplyScalar(arm.side);
    return { w: P.clone().addScaledVector(F, -0.1).addScaledVector(U, -0.012), q: handQuat(arm, F, U) };
  }
  /** One frame of a cigar move; returns how hard he's drawing on it (the lit end's glow, 0..1). */
  private cigMove(dt: number, head: THREE.Object3D, cig: THREE.Object3D): number {
    const A = this.cigAct!, t = (A.t += dt), arm = this.puffArm!;
    const k = (a: number, b: number) => THREE.MathUtils.smoothstep(t, a, b);
    const mq = this.mesh.getWorldQuaternion(new THREE.Quaternion());
    const up = new THREE.Vector3(0, 1, 0), fwd = new THREE.Vector3(0, 0, 1).applyQuaternion(mq);
    const out = new THREE.Vector3(1, 0, 0).applyQuaternion(mq).multiplyScalar(-arm.side);   // the hand's own side
    const restW = head.matrixWorld.clone().multiply(this.cigarRest);
    const co = new THREE.Vector3(), cq = new THREE.Quaternion();
    restW.decompose(co, cq, new THREE.Vector3());
    const cz = new THREE.Vector3(0, 0, 1).applyQuaternion(cq);
    const lips = this.cigHand(arm, co.clone().addScaledVector(cz, 0.04), cz.clone().negate(), up.clone().addScaledVector(out, -0.5));
    const pole = up.clone().negate().addScaledVector(out, 0.7).addScaledVector(fwd, -0.2);
    const inHand = () => head.matrixWorld.clone().invert().multiply(arm.hand.matrixWorld).multiply(this.cigInHand!).decompose(cig.position, cig.quaternion, cig.scale);
    const atRest = () => this.cigarRest.decompose(cig.position, cig.quaternion, cig.scale);
    if (A.kind === 'drop') {
      // takes it out of the mouth, out to the side a little below the chin, and lets it go
      const awayP = co.clone().addScaledVector(out, 0.2).addScaledVector(fwd, 0.16).addScaledVector(up, -0.2);
      const toFace = co.clone().sub(awayP); toFace.y *= 0.4;
      const away = this.cigHand(arm, awayP, toFace.normalize(), up.clone().addScaledVector(out, 0.2).addScaledVector(fwd, -0.25));
      const s = k(CD.away0, CD.away1), w = k(0, CD.at - 0.06) * (1 - k(CD.let + 0.06, CD.end - 0.02));
      reachArm(arm, lips.w.lerp(away.w, s), pole, lips.q.slerp(away.q, s), w);
      curlFingers(arm, w, t < CD.let ? lerpCurl(C_REST, C_CIG, k(CD.at - 0.2, CD.grip)) : lerpCurl(C_CIG, C_OPEN, k(CD.let, CD.let + 0.08)));
      arm.hand.updateMatrixWorld(true);
      if (t >= CD.grip && t < CD.let) {
        if (!this.cigInHand) this.cigInHand = arm.hand.matrixWorld.clone().invert().multiply(restW);
        inHand();
        cig.updateMatrixWorld(true);
        const p = cig.getWorldPosition(new THREE.Vector3());
        if (A.prev && dt > 0) A.v.lerp(p.clone().sub(A.prev).divideScalar(dt), 0.5);
        A.prev = p;
      } else if (t >= CD.let && this.smokingOn) this.releaseCigar(cig, A.v.clone().clampLength(0, 1.5).addScaledVector(out, 0.35).addScaledVector(up, -0.4).add(this.vel));
      else if (t < CD.grip) atRest();
      if (t >= CD.end) this.endCigMove();
      return 0;
    }
    // a new one: the hand down to the trouser pocket, the cigar between the fingers, up to the corner of the mouth,
    // lets go; a draw on it (the lit end glows) and the smoke blown out
    const thigh = this.model!.getObjectByName(`Bip01_${arm.side > 0 ? 'R' : 'L'}_Thigh`);
    const th = thigh ? thigh.getWorldPosition(new THREE.Vector3()) : this.position();
    const pocket = this.cigHand(arm, th.addScaledVector(out, 0.11).addScaledVector(fwd, 0.05).addScaledVector(up, -0.12), out.clone().negate(), up.clone().negate().addScaledVector(fwd, 0.3));
    const s = k(CL.take + 0.04, CL.lips), w = k(0, CL.pocket - 0.04) * (1 - k(CL.let + 0.06, CL.let + 0.6));
    reachArm(arm, pocket.w.lerp(lips.w, s), pole, pocket.q.slerp(lips.q, s), w);
    curlFingers(arm, w, t < CL.let ? lerpCurl(C_REST, C_CIG, k(CL.pocket - 0.12, CL.take)) : lerpCurl(C_CIG, C_REST, k(CL.let, CL.let + 0.15)));
    arm.hand.updateMatrixWorld(true);
    if (t >= CL.take && t < CL.let) {
      // held as the hand will hold it at the lips
      if (!this.cigInHand) this.cigInHand = new THREE.Matrix4().compose(lips.w, lips.q, arm.hand.getWorldScale(new THREE.Vector3())).invert().multiply(restW);
      inHand();
    } else if (t >= CL.let) { atRest(); this.smokingOn = true; }
    if (t > CL.blow0 && t < CL.blow1) {
      const e = 1 - (t - CL.blow0) / (CL.blow1 - CL.blow0);
      this.blowAcc += dt * 40 * e;
      const face = this.faceLocal.clone().applyQuaternion(head.getWorldQuaternion(new THREE.Quaternion()));
      const mouth = head.localToWorld(this.mouthLocal.clone()).addScaledVector(face, 0.015);
      while (this.blowAcc >= 1) {
        this.blowAcc -= 1;
        const v = face.clone().multiplyScalar(0.55 + 0.5 * e + Math.random() * 0.25).addScaledVector(up, 0.06).add(this.vel)
          .add(new THREE.Vector3((Math.random() - 0.5) * 0.12, (Math.random() - 0.5) * 0.08, (Math.random() - 0.5) * 0.12));
        this.onSmoke?.(mouth, v, true);
      }
    }
    if (t >= CL.end) this.endCigMove();
    return bump(t, CL.let - 0.05, CL.let + 0.2, CL.draw1);
  }
  /** The move is over or cut short: a cigar already out of the mouth is let go, one already out of the pocket goes
   *  in (so a move cut short never leaves a cigar hanging in the air). */
  private endCigMove() {
    const A = this.cigAct, cig = this.cigar;
    this.cigAct = null; this.puffArm = null; this.cigInHand = null; this.blowAcc = 0;
    this.puffWait = 9 + Math.random() * 9;
    if (this.ember) this.ember.emissiveIntensity = 2.5;
    if (!A || !cig) return;
    if (A.kind === 'drop' && this.smokingOn && A.t >= CD.grip) this.releaseCigar(cig, A.v.clone().clampLength(0, 1.5).add(this.vel));
    if (A.kind === 'light' && A.t >= CL.take) this.smokingOn = true;
    this.cigarRest.decompose(cig.position, cig.quaternion, cig.scale);
  }
  /** Lets the cigar go where it is: a copy falls into the world (the one on the head is hidden until the next). */
  private releaseCigar(cig: THREE.Object3D, v: THREE.Vector3) {
    const world = this.mesh.parent;
    this.smokingOn = false;
    if (!world) return;
    cig.updateMatrixWorld(true);
    const obj = cig.clone(true);
    cig.matrixWorld.decompose(obj.position, obj.quaternion, obj.scale);
    obj.updateMatrix();
    world.attach(obj);
    obj.visible = true;
    if (this.cigDrops.length >= 3) { this.cigDrops[0].obj.removeFromParent(); this.cigDrops.shift(); }
    const w = new THREE.Vector3((Math.random() - 0.5) * 9, (Math.random() - 0.5) * 6, (Math.random() - 0.5) * 9);
    this.cigDrops.push({ obj, v, w, s0: obj.scale.clone(), floor: this.footY ?? this.position().y, t: 0, hitT: -1, hits: 0, rest: false, wisp: 0 });
    cig.visible = false;
    this.cigarRest.decompose(cig.position, cig.quaternion, cig.scale);
  }
  /** Thrown-away cigars: fall turning over, a small bounce, then flat on the ground still smoking; a second after
   *  the first touch they shrink away. */
  private tickCigDrops(dt: number) {
    if (!this.cigDrops.length) return;
    const a = new THREE.Vector3(), b = new THREE.Vector3(), q = new THREE.Quaternion(), eu = new THREE.Euler();
    const ends = (o: THREE.Object3D) => { o.updateMatrixWorld(true); o.localToWorld(a.set(0, 0, 0)); o.localToWorld(b.set(0, 0, 0.11)); };
    for (const d of this.cigDrops) {
      d.t += dt;
      if (d.hitT >= 0) d.hitT += dt;
      if (!d.rest) {
        d.v.y -= 9.81 * dt;
        d.obj.position.addScaledVector(d.v, dt);
        d.obj.quaternion.multiply(q.setFromEuler(eu.set(d.w.x * dt, d.w.y * dt, d.w.z * dt)));
        ends(d.obj);
        const low = Math.min(a.y, b.y);
        if (low < d.floor + 0.012) {
          d.obj.position.y += d.floor + 0.012 - low;
          if (d.hitT < 0) d.hitT = 0;
          if (d.v.y < -0.8 && d.hits++ < 1) { d.v.y *= -0.22; d.v.x *= 0.4; d.v.z *= 0.4; d.w.multiplyScalar(0.4); }
          else {
            // flat on the ground along the way it came down
            d.rest = true;
            const along = b.clone().sub(a).normalize(), flat = along.clone().setY(0);
            if (flat.lengthSq() < 1e-6) flat.set(1, 0, 0);
            d.obj.quaternion.premultiply(q.setFromUnitVectors(along, flat.normalize()));
            ends(d.obj);
            d.obj.position.y += d.floor + 0.012 - Math.min(a.y, b.y);
          }
        }
      }
      // it keeps smoking where it lies, then is cleared away
      const gone = d.hitT >= 0 ? THREE.MathUtils.smoothstep(d.hitT, 1, 1.2) : 0;
      d.obj.scale.copy(d.s0).multiplyScalar(Math.max(0.001, 1 - gone));
      d.wisp += dt * 4 * (1 - gone);
      if (d.wisp >= 1) {
        d.wisp -= 1;
        ends(d.obj);
        this.onSmoke?.(b.clone(), new THREE.Vector3((Math.random() - 0.5) * 0.04, 0.08 + Math.random() * 0.06, (Math.random() - 0.5) * 0.04), false);
      }
    }
    this.cigDrops = this.cigDrops.filter((d) => {
      const done = d.hitT >= 1.2 || d.t > 8;
      if (done) d.obj.removeFromParent();
      return !done;
    });
  }

  /**
   * Left click: throw the combo's next blow (jab, cross, hook, then the jab again). A click while a blow is still
   * out is kept and thrown as soon as it can be, so clicking in rhythm strings the combo together.
   */
  punch(): boolean {
    const loco = this.loco;
    if (!this.active || this.down || this.swimming || !loco?.act.Punch || this.aimingNow || this.weapon !== 'fists') return false;
    if (this.blow >= 0) { this.blowQueued = true; return true; }
    if (!this.grounded || loco.state === 'air') return false;
    this.crouched = false;   // a punch from a crouch: he comes up into it
    if (this.dodgeS) this.dodgeS = null;
    // a punch right after a dodged jab: the counter; a punch at someone unaware from behind: the takedown
    if (loco.act.Power) {
      if (this.counterT > 0) { this.counterT = 0; this.startBlow(2, 'counter'); return true; }
      const tk = this.takedownTarget?.(this.position(), this.facing);
      if (tk) { this.startBlow(2, 'takedown', tk); return true; }
    }
    // Freeflow (Arkham): with the fight moves loaded, the target is whoever is the way the keys point (or ahead) up to
    // FREE_RANGE, the move picked by how far they are, dashing in first when they're far
    if (COMBO.length > 3) {
      const t = this.meleeTarget?.(this.position(), this.keyYaw ?? this.facing, FREE_RANGE) ?? null;
      this.startBlow(this.pickMove(t), 'combo', t ?? undefined);
      return true;
    }
    this.startBlow(this.comboGrace > 0 ? this.comboNext : 0);
    return true;
  }
  /** Freeflow move choice: lunges for someone far, close blows near; kicks come in as the combo grows (2+), the
   *  knockdown blows from 4; never one of the last two thrown (it reads as one fighter, not a loop). */
  private pickMove(t: THREE.Vector3 | null): number {
    const me = this.position(), d = t ? Math.hypot(t.x - me.x, t.z - me.z) : 0;
    const far = d > DASH_MIN - 0.6;
    const ok: number[] = [];
    COMBO.forEach((B, i) => {
      if (!this.loco?.act[B.clip] || this.lastMoves.includes(i)) return;
      // (far: the dash brings him in, so anything goes, the kicks thrown from range first; near: no range kicks)
      if (!far && B.range === 'lunge') return;
      if (B.kick && this.combo < 2) return;
      if (B.knock && i !== 2 && this.combo < 4) return;
      ok.push(i);
    });
    const pick = ok.length ? ok[Math.floor(Math.random() * ok.length)] : (far ? COMBO.findIndex((B) => B.range === 'lunge') : 0);
    const i = pick < 0 ? 0 : pick;
    this.lastMoves.push(i); if (this.lastMoves.length > 2) this.lastMoves.shift();
    return i;
  }
  /** Right click with fists (Arkham's counter): an enemy winding up within reach is hit first, hard. */
  counter(): boolean {
    const loco = this.loco;
    if (!this.active || this.down || !loco || this.weapon !== 'fists' || this.aimingNow || !this.grounded) return false;
    const t = this.counterTarget?.(this.position());
    if (!t) return false;
    this.dodgeS = null; this.blow = -1;
    // (the power straight: the hook it used was dropped, Diogo 7 Dec)
    const i = COMBO.findIndex((B) => B.clip === 'Power');
    this.startBlow(i >= 0 ? i : 2, 'counter', t);
    return true;
  }
  /** Q (Arkham's ground takedown): a knocked-down enemy within reach is finished. */
  finisher(): boolean {
    const loco = this.loco;
    if (!this.active || this.down || !loco || this.weapon !== 'fists' || !this.grounded || this.blowKind === 'finisher' && this.blow >= 0) return false;
    const t = this.finisherTarget?.(this.position());
    if (!t) return false;
    this.dodgeS = null; this.blow = -1;   // (cuts into a strike, as Arkham's takedown does)
    // (a kick at the man on the ground, as GTA does: a standing punch over him hit the air, filmed)
    const i = COMBO.findIndex((B) => B.clip === 'Fight_frontkick');
    this.startBlow(i >= 0 ? i : 2, 'finisher', t);
    return true;
  }
  /** Set by the game: the point on the man at `near` a blow at height `h` (m over the ground) should land on (his
   *  face, chest, belly or nearer thigh, on the side facing `from`), or null (no contact IK). */
  meleeAim?: (near: THREE.Vector3, h: number, from: THREE.Vector3) => THREE.Vector3 | null;
  /** Set by the game: where the man nearest `near` stands now (the blow follows him), or null. */
  meleeTrack?: (near: THREE.Vector3) => THREE.Vector3 | null;
  /** The part that hits for a striking bone, in the world now: a hand's knuckles (the middle finger's base), else
   *  null (feet and knees strike with the bone itself). */
  private strikePoint(limb: string): THREE.Vector3 | null {
    if (!/Hand$/.test(limb) || !this.model) return null;
    const k = this.model.getObjectByName(limb.replace('Hand', 'Finger2'));
    return k ? k.getWorldPosition(new THREE.Vector3()) : null;
  }
  /** Tools: where the last blow landed (the striking bone's world position at contact). */
  lastContact: THREE.Vector3 | null = null;
  /** The man last struck at, for 3 s (the fight camera keeps him in view), else null. */
  get fightFoe() { return this.foeT < 3 ? this.foe : null; }
  private foe: THREE.Vector3 | null = null;
  private foeT = 99;
  /** What the current blow is: a combo blow, the counter after a dodge, or the takedown from behind. */
  private blowKind: 'combo' | 'counter' | 'takedown' | 'finisher' = 'combo';
  get lastBlowKind() { return this.blowKind; }
  private startBlow(i: number, kind: 'combo' | 'counter' | 'takedown' | 'finisher' = 'combo', tgt?: THREE.Vector3) {
    this.blowKind = kind;
    const loco = this.loco!;
    if (!loco.act[COMBO[i].clip]) i = 0;   // the finisher's file didn't load: jab and cross only
    const B = COMBO[i], a = loco.act[B.clip];
    a.time = 0; a.timeScale = 0;
    loco.setTarget({ [B.clip]: 1 }, this.blow >= 0 ? 0.08 : 0.1);
    this.blow = i; this.blowT = 0; this.blowQueued = false; this.blowLanded = false; this.hitIdx = 0;
    const t = tgt ?? this.meleeTarget?.(this.position(), this.facing, LOCK_RANGE);
    this.blowTgt = t ?? null;
    if (t) { this.foe = t.clone(); this.foeT = 0; }
    this.blowYaw = t ? Math.atan2(t.x - this.mesh.position.x, t.z - this.mesh.position.z) : null;
    // far away: dash in first (Arkham's flying approach), the strike starts once in range
    const me = this.position();
    this.dashing = !!t && Math.hypot(t.x - me.x, t.z - me.z) > DASH_MIN; this.dashT = 0;
  }
  /** The fist lands: tell the game where (in front of the chest), how hard, and whether it's the knockdown. */
  private land(B: Blow, H?: FightContact) {
    const f = new THREE.Vector3(Math.sin(this.facing), 0, Math.cos(this.facing));
    // where the blow lands: the striking bone itself, where the pose has it now (else a point ahead of the chest)
    const bone = H && this.model ? this.model.getObjectByName(H.limb) : null;
    const at = bone && this.blowKind !== 'finisher' ? (this.strikePoint(H!.limb) ?? bone.getWorldPosition(new THREE.Vector3())) : this.position().addScaledVector(f, 0.9);
    if (!bone || this.blowKind === 'finisher') at.y = this.position().y + (this.blowKind === 'finisher' ? 0.35 : B.aim === 'head' ? 1.55 : 1.1);   // (the finisher: at the man on the ground)
    this.lastContact = at.clone();
    const k = this.blowKind, heavy = k !== 'combo';
    const stop = k === 'counter' ? 0.18 : k === 'takedown' ? 0.15 : k === 'finisher' ? 0.22 : B.stop;
    const r = this.onStrike?.(at, f.multiplyScalar(heavy ? 7 : B.push).setY(B.knock || heavy ? 2.5 : 0.5), B.knock || heavy, stop, this.blow);
    // freeflow: a hit counts on, a whiff ends the run (a blow taken does too: takeHit)
    if (r === 'hit' || r === 'down') { this.combo++; this.comboT = 2.5; this.onCombo?.(this.combo); }
    else if (r === 'miss' && this.combo) { this.combo = 0; this.onCombo?.(0); }
  }

  // ---- The fist-fight dodge (Space), counter and takedown (crouch is the Ctrl-held layer above) ----
  private dodgeS: { t: number; dir: THREE.Vector3; face: number | null; roll?: boolean; big?: boolean } | null = null;
  /** Seconds left in which a punch is the counter (set when a jab was dodged). */
  private counterT = 0;
  /** Set by the game: someone standing unaware with their back to us within reach, or null. */
  takedownTarget?: (from: THREE.Vector3, facing: number) => THREE.Vector3 | null;
  /** In the invulnerable part of a dodge (0.05-0.3 s): a jab landing now misses. */
  get dodging() { return !!this.dodgeS && (this.dodgeS.roll ? this.dodgeS.t <= EVADE_T : this.dodgeS.big ? this.dodgeS.t >= 0.03 && this.dodgeS.t <= STEP_OUT_T : this.dodgeS.t >= 0.05 && this.dodgeS.t <= 0.3); }
  get inDodge() { return !!this.dodgeS; }
  get inCombo() { return this.blow >= 0 || this.comboGrace > 0; }
  /** A jab was slipped: the next punch within 0.6 s is the counter. */
  dodged() { this.counterT = 0.6; }
  /** Space in a fist fight: sidestep / lean back away from `from` (the fighter), keys pick the side. */
  dodge(from: THREE.Vector3 | null, right: number): boolean {
    const loco = this.loco;
    if (!this.active || this.down || !loco || this.trav || this.cover || !this.grounded || this.dodgeS || this.aimingNow) return false;
    this.crouched = false;
    this.blow = -1; this.blowQueued = false; this.comboGrace = 0;
    const me = this.mesh.position;
    const away = from ? new THREE.Vector3(me.x - from.x, 0, me.z - from.z) : new THREE.Vector3(-Math.sin(this.facing), 0, -Math.cos(this.facing));
    if (away.lengthSq() < 1e-4) away.set(-Math.sin(this.facing), 0, -Math.cos(this.facing));
    away.normalize();
    const side = new THREE.Vector3(away.z, 0, -away.x).multiplyScalar(right !== 0 ? Math.sign(right) : (Math.random() < 0.5 ? -1 : 1));
    const dir = side.multiplyScalar(0.8).addScaledVector(away, 0.6).normalize();
    this.dodgeS = { t: 0, dir, face: from ? Math.atan2(from.x - me.x, from.z - me.z) : null };
    return true;
  }
  /** Double Space (the evade): a fast step out ~2 m to the side (the keys' way, else past the attacker, a little away
   *  from him), still facing him and untouchable through it; a fighter's step-out, not a roll (the roll flipped end over
   *  end and ended with his back to the attacker, QA 7 Dec). */
  evade(from: THREE.Vector3 | null): boolean {
    const loco = this.loco;
    if (!this.active || this.down || !loco || this.trav || this.cover || !this.grounded || this.aimingNow || this.dodgeS?.big) return false;
    this.crouched = false; this.blow = -1; this.blowQueued = false; this.comboGrace = 0; this.dashing = false;
    const me = this.mesh.position;
    // the keys' way, else sideways past the attacker (a little away from him), else back
    let dir: THREE.Vector3;
    if (this.keyYaw !== null) dir = new THREE.Vector3(Math.sin(this.keyYaw), 0, Math.cos(this.keyYaw));
    else if (from) { const away = new THREE.Vector3(me.x - from.x, 0, me.z - from.z).normalize(); dir = new THREE.Vector3(away.z, 0, -away.x).multiplyScalar(Math.random() < 0.5 ? -1 : 1).addScaledVector(away, 0.35).normalize(); }
    else dir = new THREE.Vector3(-Math.sin(this.facing), 0, -Math.cos(this.facing));
    this.dodgeS = { t: 0, dir, face: from ? Math.atan2(from.x - me.x, from.z - me.z) : this.facing, big: true };
    return true;
  }
  private resetMoves() { this.dodgeS = null; this.counterT = 0; }
}

/** VRSA on-foot camera: mouse orbit (no auto-recentre), wheel zoom, pulls in in front of walls. */
export class FootCam {
  // Default framing, solved against the reference shot at 1920x1080 (56 deg): ~2.64 m behind, the lens at
  // ~1.56 m (just under eye height), looking ~3.4 deg down, 0.34 m right of the body: hair at 37% from the top,
  // soles at 98.6%, the body centred at 43% across, the horizon at 44.6%. The wheel still zooms 1.8..9 m.
  static PITCH = 0.0211;
  /**
   * Where the camera sits for each mode, solved against reference shots (1920x1080, at the default pitch): `d` m
   * back along the view, `side` m right of the body, `h` m above the body's camera point (~1.62 m standing, lower
   * crouched), vertical `fov`. walk: the default above. armed (pistol out, not aiming): closer and a little over
   * the head, the player at ~37% across. aim: ~1.4 m off the head, 0.39 m right, just under the hair line, the
   * player's back filling the lower left. aimLow / armedLow: the same crouched, closer in and lower. `tilt`
   * (rad): how far the view looks below the orbit line: the walk's horizon at 44.6%; with a gun out at ~41%, the
   * same aiming or not, so the crosshair doesn't jump when the aim comes up.
   */
  // (solved for the 1.83 m player: every distance and height scales with him)
  F = {
    walk: { d: 2.724, side: 0.355, h: -0.006, fov: 56, tilt: 0.0784 },
    armed: { d: 1.545, side: 0.443, h: 0.007, fov: 56, tilt: 0.1136 },
    armedLow: { d: 1.13, side: 0.33, h: 0.039, fov: 56, tilt: 0.1136 },
    aim: { d: 1.41, side: 0.4, h: 0.121, fov: 53, tilt: 0.1136 },
    aimLow: { d: 0.98, side: 0.33, h: 0.142, fov: 53, tilt: 0.1136 },
    // a fist fight (Arkham's freeflow camera: further out, higher, wider, both men in frame; at the walk's 2.7 m a
    // man between the lens and the player hid the fight, and one falling filled the screen, QA 7 Dec)
    // (0.6 m to his right: straight behind him his own back hid the swing, the counter and the finisher, QA 7 Dec)
    fight: { d: 4.0, side: 0.6, h: 0.3, fov: 60, tilt: 0.15 },
  };
  /** Set by the game each frame: a fist fight on (eased into `fightE`), and the man to keep in view across it. */
  fight = false;
  fightE = 0;
  focus: THREE.Vector3 | null = null;
  /** seconds since the mouse last turned the view (the fight framing only turns it after a moment's rest) */
  private lookT = 9;
  yaw = 0;
  pitch = FootCam.PITCH;
  /** The wheel's zoom: the walking distance (the other framings scale with it, aiming excepted). */
  dist = 2.724;
  /** Set by the game each frame: aiming a gun (over-the-shoulder close-up). `aim` is the eased 0..1 blend. */
  aiming = false;
  aim = 0;
  /** Set by the game each frame: a gun in hand (eased into `armedE`), and how far down the crouch is (0..1). */
  armed = false;
  armedE = 0;
  low = 0;
  /** Recoil on the view: kicked up (and a little sideways) by a shot, settles back. */
  private kickP = 0;
  private kickY = 0;
  constructor(private camera: THREE.PerspectiveCamera, private phys: Physics) {}

  look(dx: number, dy: number, wheel: number) {
    const s = 0.0022 * (1 - 0.45 * this.aim);   // finer while aiming
    if (dx || dy) this.lookT = 0;
    this.yaw -= dx * s;
    this.pitch = THREE.MathUtils.clamp(this.pitch - dy * s, -0.9, 1.2);
    if (!this.aiming) this.dist = THREE.MathUtils.clamp(this.dist + wheel * 0.4, 1.8, 9);
  }
  kick(up: number, side: number) { this.kickP += up; this.kickY += side; }
  /** Put the camera behind a heading (e.g. after leaving the car). */
  behind(heading: number, target: THREE.Vector3) {
    this.yaw = heading + Math.PI; this.pitch = FootCam.PITCH;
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
    // a fight: the man in focus stays ahead, past the player (turned to within ~25 deg of the view's middle, gently,
    // and only while the mouse rests: it never fights the hand)
    this.lookT += dt;
    this.fightE += ((this.fight ? 1 : 0) - this.fightE) * Math.min(1, dt * 3);
    if (this.fight && this.focus && this.lookT > 0.8 && this.aim < 0.05) {
      const fx = this.focus.x - target.x, fz = this.focus.z - target.z;
      if (fx * fx + fz * fz > 0.64) {
        const off = Math.atan2(Math.sin(Math.atan2(fx, fz) - this.lookYaw), Math.cos(Math.atan2(fx, fz) - this.lookYaw));
        const ex = Math.abs(off) > 0.45 ? off - Math.sign(off) * 0.45 : 0;
        this.yaw += ex * (1 - Math.exp(-dt * 2.5));
      }
    }
    const dir = this.dir();
    // The framing: walk (or the fight's) / armed by the gun, then the aim (standing / crouched) over it.
    this.armedE += ((this.armed ? 1 : 0) - this.armedE) * Math.min(1, dt * 5);
    const ae = this.armedE * this.armedE * (3 - 2 * this.armedE), F = this.F, L = THREE.MathUtils.lerp, k = this.dist / F.walk.d;
    const mode = (key: 'd' | 'side' | 'h' | 'fov' | 'tilt', zoom: boolean) => {
      const z = zoom ? k : 1, c = this.low, fe = this.fightE * this.fightE * (3 - 2 * this.fightE);
      return L(L(L(F.walk[key], F.fight[key], fe) * z, L(F.armed[key], F.armedLow[key], c) * z, ae), L(F.aim[key], F.aimLow[key], c), e);
    };
    const d0 = mode('d', true), h0 = mode('h', false);
    const right = new THREE.Vector3(Math.cos(this.yaw), 0, -Math.sin(this.yaw));
    const up = new THREE.Vector3(0, 1, 0);
    // the orbit's centre: at the default pitch the camera then sits h0 above the body's camera point
    const lift = h0 + d0 * Math.sin(FootCam.PITCH);
    let side = mode('side', false);
    // The body point glides after the body (starting, stopping and A-D turns don't jerk the view) but carries the
    // body's own smoothed walking velocity, so a steady strafe has no lag: the player stays where the framing
    // puts him (left of the crosshair) whichever way he walks. Snaps on teleports. The shoulder offset then goes
    // on rigidly, turned with the view: a flick swings the camera round the body, the body (and the gun) stay put
    // on the screen. The view direction always stays exactly the mouse's, so the crosshair never drifts.
    if (dt > 0 && this.pivOk) {
      const vx = (target.x - this.tPrev.x) / dt, vz = (target.z - this.tPrev.z) / dt;
      if (vx * vx + vz * vz < 900) { const a = 1 - Math.exp(-dt * 14); this.vS.x += (vx - this.vS.x) * a; this.vS.z += (vz - this.vS.z) * a; }
      else this.vS.set(0, 0, 0);
    }
    this.tPrev.copy(target);
    const kp = 1 - Math.exp(-Math.max(dt, 0) * THREE.MathUtils.lerp(26, 10, e));
    if (!this.pivOk || !(this.body.distanceToSquared(target) < 9)) { this.body.copy(target); this.pivOk = true; this.vS.set(0, 0, 0); }
    else this.body.addScaledVector(this.vS, Math.max(dt, 0)).lerp(target, kp);
    if (side > 0.01) {
      // only a wall really at the shoulder pulls the view in toward the head (the camera keeps 12 cm off it)
      const sh = this.phys.world.castRay(new this.phys.R.Ray(this.body, right), side + 0.12, true, undefined, undefined, undefined, undefined, (c) => c.parent() === null);
      if (sh) side = Math.max(0, sh.timeOfImpact - 0.12);
    }
    this.piv.copy(this.body).addScaledVector(right, side).addScaledVector(up, lift);
    let d = d0;
    const ray = new this.phys.R.Ray(this.piv, dir);
    const hit = this.phys.world.castRay(ray, d, true, undefined, undefined, undefined, undefined, (c) => c.parent() === null);
    if (hit) d = Math.max(0.45 - 0.2 * e, hit.timeOfImpact - 0.25);
    // in front of a wall at once, back out smoothly
    if (!(this.dCur > 0) || d < this.dCur) this.dCur = d;
    else this.dCur += (d - this.dCur) * (1 - Math.exp(-Math.max(dt, 0) * 9));
    this.camera.position.copy(this.piv).addScaledVector(dir, this.dCur);
    // the view: back along the orbit line, tilted down by `tilt` (the crosshair is the view's centre)
    const el = this.pitch - mode('tilt', false), ce = Math.cos(el);
    this.camera.lookAt(this.camera.position.x - Math.sin(this.yaw) * ce, this.camera.position.y + Math.sin(el), this.camera.position.z - Math.cos(this.yaw) * ce);
    const fov = mode('fov', false);
    if (Math.abs(this.camera.fov - fov) > 0.01) { this.camera.fov = fov; this.camera.updateProjectionMatrix(); }
  }
  private piv = new THREE.Vector3();
  private body = new THREE.Vector3();
  private pivOk = false;
  private dCur = 0;
  private tPrev = new THREE.Vector3();
  private vS = new THREE.Vector3();
}
