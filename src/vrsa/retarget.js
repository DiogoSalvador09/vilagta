// Runtime retargeting: Quaternius Universal Animation Library (Rigify DEF-* skeleton, CC0)
// -> our Rocketbox character (3ds Max Biped Bip01_* skeleton).
// Method: per bone, carry over the WORLD-space rotation delta from the source rest pose (A_TPose)
// onto the target rest pose, with a yaw alignment between the two rigs' facing directions.
import * as THREE from 'three';

const MAP = {
  'DEF-hips': 'Bip01_Pelvis', 'DEF-spine.001': 'Bip01_Spine', 'DEF-spine.002': 'Bip01_Spine1', 'DEF-spine.003': 'Bip01_Spine2',
  'DEF-neck': 'Bip01_Neck', 'DEF-head': 'Bip01_Head',
  'DEF-shoulder.L': 'Bip01_L_Clavicle', 'DEF-upper_arm.L': 'Bip01_L_UpperArm', 'DEF-forearm.L': 'Bip01_L_Forearm', 'DEF-hand.L': 'Bip01_L_Hand',
  'DEF-shoulder.R': 'Bip01_R_Clavicle', 'DEF-upper_arm.R': 'Bip01_R_UpperArm', 'DEF-forearm.R': 'Bip01_R_Forearm', 'DEF-hand.R': 'Bip01_R_Hand',
  'DEF-thigh.L': 'Bip01_L_Thigh', 'DEF-shin.L': 'Bip01_L_Calf', 'DEF-foot.L': 'Bip01_L_Foot', 'DEF-toe.L': 'Bip01_L_Toe0',
  'DEF-thigh.R': 'Bip01_R_Thigh', 'DEF-shin.R': 'Bip01_R_Calf', 'DEF-foot.R': 'Bip01_R_Foot', 'DEF-toe.R': 'Bip01_R_Toe0',
};

// Quaternius UAL2 ships an Unreal-mannequin-style skeleton instead
const MAP_UE = {
  pelvis: 'Bip01_Pelvis', spine_01: 'Bip01_Spine', spine_02: 'Bip01_Spine1', spine_03: 'Bip01_Spine2', neck_01: 'Bip01_Neck', Head: 'Bip01_Head',
  clavicle_l: 'Bip01_L_Clavicle', upperarm_l: 'Bip01_L_UpperArm', lowerarm_l: 'Bip01_L_Forearm', hand_l: 'Bip01_L_Hand',
  clavicle_r: 'Bip01_R_Clavicle', upperarm_r: 'Bip01_R_UpperArm', lowerarm_r: 'Bip01_R_Forearm', hand_r: 'Bip01_R_Hand',
  thigh_l: 'Bip01_L_Thigh', calf_l: 'Bip01_L_Calf', foot_l: 'Bip01_L_Foot', ball_l: 'Bip01_L_Toe0',
  thigh_r: 'Bip01_R_Thigh', calf_r: 'Bip01_R_Calf', foot_r: 'Bip01_R_Foot', ball_r: 'Bip01_R_Toe0',
};
// Mixamo (X Bot) skeleton; FBXLoader strips the ':' from 'mixamorig:Hips'
const MAP_MIXAMO = {
  mixamorigHips: 'Bip01_Pelvis', mixamorigSpine: 'Bip01_Spine', mixamorigSpine1: 'Bip01_Spine1', mixamorigSpine2: 'Bip01_Spine2', mixamorigNeck: 'Bip01_Neck', mixamorigHead: 'Bip01_Head',
  mixamorigLeftShoulder: 'Bip01_L_Clavicle', mixamorigLeftArm: 'Bip01_L_UpperArm', mixamorigLeftForeArm: 'Bip01_L_Forearm', mixamorigLeftHand: 'Bip01_L_Hand',
  mixamorigRightShoulder: 'Bip01_R_Clavicle', mixamorigRightArm: 'Bip01_R_UpperArm', mixamorigRightForeArm: 'Bip01_R_Forearm', mixamorigRightHand: 'Bip01_R_Hand',
  mixamorigLeftUpLeg: 'Bip01_L_Thigh', mixamorigLeftLeg: 'Bip01_L_Calf', mixamorigLeftFoot: 'Bip01_L_Foot', mixamorigLeftToeBase: 'Bip01_L_Toe0',
  mixamorigRightUpLeg: 'Bip01_R_Thigh', mixamorigRightLeg: 'Bip01_R_Calf', mixamorigRightFoot: 'Bip01_R_Foot', mixamorigRightToeBase: 'Bip01_R_Toe0',
};
// BVH mocap (Ubisoft LaFAN1 'LeftToe', CMU 'LeftToeBase'): plain names, no fingers. Pass a one-frame 'A_TPose' clip of
// the actor standing as the rest pose: a BVH's zero pose is not a posture.
const MAP_BVH = {
  Hips: 'Bip01_Pelvis', Spine: 'Bip01_Spine', Spine1: 'Bip01_Spine1', Spine2: 'Bip01_Spine2', Neck: 'Bip01_Neck', Head: 'Bip01_Head',
  LeftShoulder: 'Bip01_L_Clavicle', LeftArm: 'Bip01_L_UpperArm', LeftForeArm: 'Bip01_L_Forearm', LeftHand: 'Bip01_L_Hand',
  RightShoulder: 'Bip01_R_Clavicle', RightArm: 'Bip01_R_UpperArm', RightForeArm: 'Bip01_R_Forearm', RightHand: 'Bip01_R_Hand',
  LeftUpLeg: 'Bip01_L_Thigh', LeftLeg: 'Bip01_L_Calf', LeftFoot: 'Bip01_L_Foot', LeftToe: 'Bip01_L_Toe0', LeftToeBase: 'Bip01_L_Toe0',
  RightUpLeg: 'Bip01_R_Thigh', RightLeg: 'Bip01_R_Calf', RightFoot: 'Bip01_R_Foot', RightToe: 'Bip01_R_Toe0', RightToeBase: 'Bip01_R_Toe0',
};
// Motifect's BVH skeleton (SMPL-like: 'LeftLeg' is the thigh, 'LeftShin' the calf)
const MAP_MOTIFECT = {
  Hips: 'Bip01_Pelvis', Spine1: 'Bip01_Spine', Spine2: 'Bip01_Spine1', Chest: 'Bip01_Spine2', Neck1: 'Bip01_Neck', Head: 'Bip01_Head',
  LeftShoulder: 'Bip01_L_Clavicle', LeftArm: 'Bip01_L_UpperArm', LeftForeArm: 'Bip01_L_Forearm', LeftHand: 'Bip01_L_Hand',
  RightShoulder: 'Bip01_R_Clavicle', RightArm: 'Bip01_R_UpperArm', RightForeArm: 'Bip01_R_Forearm', RightHand: 'Bip01_R_Hand',
  LeftLeg: 'Bip01_L_Thigh', LeftShin: 'Bip01_L_Calf', LeftFoot: 'Bip01_L_Foot', LeftToeBase: 'Bip01_L_Toe0',
  RightLeg: 'Bip01_R_Thigh', RightShin: 'Bip01_R_Calf', RightFoot: 'Bip01_R_Foot', RightToeBase: 'Bip01_R_Toe0',
};
const RIG = {
  motifect: { map: MAP_MOTIFECT, hips: 'Hips', feet: ['LeftFoot', 'RightFoot', 'LeftToeBase', 'RightToeBase'], fingers: ['LeftHandMiddle1', 'RightHandMiddle1'] },
  mixamo: { map: MAP_MIXAMO, hips: 'mixamorigHips', feet: ['mixamorigLeftFoot', 'mixamorigRightFoot', 'mixamorigLeftToeBase', 'mixamorigRightToeBase'], fingers: ['mixamorigLeftHandMiddle1', 'mixamorigRightHandMiddle1'] },
  def: { map: MAP, hips: 'DEF-hips', feet: ['DEF-foot.L', 'DEF-foot.R', 'DEF-toe.L', 'DEF-toe.R'], fingers: ['DEF-f_middle.01.L', 'DEF-f_middle.01.R'] },
  ue: { map: MAP_UE, hips: 'pelvis', feet: ['foot_l', 'foot_r', 'ball_l', 'ball_r'], fingers: ['middle_01_l', 'middle_01_r'] },
  bvh: { map: MAP_BVH, hips: 'Hips', feet: ['LeftFoot', 'RightFoot', 'LeftToe', 'RightToe'], fingers: ['LeftHandMiddle1', 'RightHandMiddle1'] },
};
// Limb bones of the target and the joint each one points at, parents first (see the rest-pose match below).
const LIMBS = [
  ['Bip01_L_UpperArm', 'Bip01_L_Forearm'], ['Bip01_L_Forearm', 'Bip01_L_Hand'], ['Bip01_L_Hand', 'Bip01_L_Finger2'],
  ['Bip01_R_UpperArm', 'Bip01_R_Forearm'], ['Bip01_R_Forearm', 'Bip01_R_Hand'], ['Bip01_R_Hand', 'Bip01_R_Finger2'],
  ['Bip01_L_Thigh', 'Bip01_L_Calf'], ['Bip01_L_Calf', 'Bip01_L_Foot'], ['Bip01_L_Foot', 'Bip01_L_Toe0'],
  ['Bip01_R_Thigh', 'Bip01_R_Calf'], ['Bip01_R_Calf', 'Bip01_R_Foot'], ['Bip01_R_Foot', 'Bip01_R_Toe0'],
];

const wq = (o) => o.getWorldQuaternion(new THREE.Quaternion());
const wp = (o) => o.getWorldPosition(new THREE.Vector3());
function facingYaw(get, L, R, LT, RT) {
  const d = wp(get(LT)).sub(wp(get(L))).add(wp(get(RT)).sub(wp(get(R))));
  return Math.atan2(d.x, d.z);
}

// src: gltf.scene (source rig), srcClips: its AnimationClips; tgt: our character model (already scaled)
// opts.root[name]: 'full' (default) | 'inplace' (no horizontal travel) | 'still' (no travel at all, the hips stay at
//   their rest height: the game moves the body along clip.userData.rootPath itself) | 'jump' (no travel, hips may dip below
//   standing height but never rise above it: physics flies the body, and the clip's own lift came on top of it)
// opts.narrow[name]: 0..1, how much of each leg's sideways spread to keep (the whole leg swings about the hip,
//   so the knees point forward): UAL's jumps throw the knees out sideways, the "froggy" jump
// opts.mirror[name]: play it mirrored left-right (each bone takes its opposite twin's motion, reflected)
export function retargetClips(src, srcClips, tgt, names, fps = 30, opts = {}) {
  const sGet = (n) => src.getObjectByName(THREE.PropertyBinding.sanitizeNodeName(n)), tGet = (n) => tgt.getObjectByName(n);
  const rig0 = src.getObjectByName('mixamorigHips') ? RIG.mixamo : src.getObjectByName('pelvis') ? RIG.ue : src.getObjectByName('LeftShin') ? RIG.motifect : src.getObjectByName('Hips') ? RIG.bvh : RIG.def;
  // (CMU names its toes 'LeftToeBase')
  const rig = rig0 === RIG.bvh && !src.getObjectByName('LeftToe') ? { ...rig0, feet: ['LeftFoot', 'RightFoot', 'LeftToeBase', 'RightToeBase'] } : rig0;
  // (BVH: only the bones this skeleton has, so LaFAN's 'LeftToe' and CMU's 'LeftToeBase' don't shadow each other)
  const MAPR = rig0 === RIG.bvh ? Object.fromEntries(Object.entries(rig.map).filter(([s]) => sGet(s))) : rig.map;
  const pairs = Object.entries(MAPR).map(([s, t]) => [sGet(s), tGet(t), t]).filter(([s, t]) => s && t);
  const missing = Object.entries(MAPR).filter(([s, t]) => !sGet(s) || !tGet(t)).map(([s, t]) => `${s}->${t}`);
  if (missing.length) console.warn('retarget: unmapped', missing);
  const holderS = new THREE.Group(); holderS.add(src);
  const holderT = new THREE.Group(); const tParent = tgt.parent; holderT.add(tgt);
  const sMix = new THREE.AnimationMixer(src);
  // --- rest poses ---
  const tpose = srcClips.find((c) => c.name === 'A_TPose');
  if (tpose) { sMix.clipAction(tpose).play(); sMix.setTime(0); }
  holderS.updateMatrixWorld(true);
  const sRest = new Map(pairs.map(([s]) => [s, wq(s)]));
  const sYaw = facingYaw(sGet, ...rig.feet);
  const sHip0 = wp(sGet(rig.hips));
  const sFoot0 = Math.min(wp(sGet(rig.feet[0])).y, wp(sGet(rig.feet[1])).y);
  // Where each source limb points in its rest pose (for the rest-pose match below).
  const srcOf = Object.fromEntries(Object.entries(MAPR).map(([s, t]) => [t, s]));
  srcOf.Bip01_L_Finger2 = rig.fingers[0]; srcOf.Bip01_R_Finger2 = rig.fingers[1];
  const limbDirs = [];
  for (const [tn, tc] of LIMBS) {
    if (!srcOf[tn] || !srcOf[tc]) continue;
    const sb = sGet(srcOf[tn]), sc = sGet(srcOf[tc]), tb = tGet(tn), tcb = tGet(tc);
    if (sb && sc && tb && tcb) limbDirs.push([tb, tcb, wp(sc).sub(wp(sb)).normalize()]);
  }
  sMix.stopAllAction();
  // target rest = bind pose (T-pose)
  // (target rest = the model's own default node pose, a T-pose; skeleton.pose() is NOT used: the model was rescaled)
  const saved = []; tgt.traverse((o) => { if (o.isBone) saved.push([o, o.position.clone(), o.quaternion.clone()]); });
  holderT.updateMatrixWorld(true);
  const tLocalRest = new Map(); tgt.traverse((o) => { if (o.isBone) tLocalRest.set(o, o.quaternion.clone()); });
  const tYaw = facingYaw(tGet, 'Bip01_L_Foot', 'Bip01_R_Foot', 'Bip01_L_Toe0', 'Bip01_R_Toe0');
  const A = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), tYaw - sYaw), Ai = A.clone().invert();
  // Rest-pose match. The method carries each bone's rotation AWAY FROM THE REST POSE, so both rests must be the
  // same posture; the UAL rest is a true T-pose, the Rocketbox bind pose an A-pose (upper arms ~44° down, toes
  // out). Unmatched, every arm came out 44° too low and twisted in: hands clasped at the belly when landing, the
  // jab's fist across the chest. So swing each limb of the target until it points where the source's limb points
  // (parents first; the swing is the shortest arc, which is exactly the A-to-T raise of the arms).
  for (const [tb, tcb, sd] of limbDirs) {
    holderT.updateMatrixWorld(true);
    const cur = wp(tcb).sub(wp(tb)).normalize();
    const swing = new THREE.Quaternion().setFromUnitVectors(cur, sd.clone().applyQuaternion(A));
    tb.quaternion.copy(wq(tb.parent).invert().multiply(swing.multiply(wq(tb))));
  }
  holderT.updateMatrixWorld(true);
  const tRest = new Map(pairs.map(([, t]) => [t, wq(t)]));
  const tPelvis = tGet('Bip01_Pelvis'), tRoot = tGet('Bip01');
  const tHip0 = wp(tPelvis);
  const tFoot0 = Math.min(wp(tGet('Bip01_L_Foot')).y, wp(tGet('Bip01_R_Foot')).y);
  const tToe0 = Math.min(wp(tGet('Bip01_L_Toe0')).y, wp(tGet('Bip01_R_Toe0')).y);
  const hScale = (tHip0.y - tFoot0) / Math.max(1e-3, sHip0.y - sFoot0);
  // root bone's parent frame (to express the hip offset as a Bip01 local position)
  const rootParentInv = new THREE.Matrix4().copy(tRoot.parent.matrixWorld).invert();
  const rootRestPos = tRoot.position.clone();
  // For opts.narrow: each leg as a chain (source thigh -> calf joints, the target bones that swing together),
  // and the character's sideways axis.
  const sOpt = (n) => (n ? sGet(n) : null);
  const legs = ['Bip01_L_', 'Bip01_R_'].map((p) => ({
    s0: sOpt(srcOf[p + 'Thigh']), s1: sOpt(srcOf[p + 'Calf']),
    bones: [p + 'Thigh', p + 'Calf', p + 'Foot', p + 'Toe0'].map(tGet).filter(Boolean),
  })).filter((l) => l.s0 && l.s1);
  const side = new THREE.Vector3(Math.cos(tYaw), 0, -Math.sin(tYaw));
  // For opts.mirror: each source bone's opposite-side twin (centre bones are their own).
  const swapLR = (n) => n.replace(/_(l|r)$/, (m, s) => (s === 'l' ? '_r' : '_l')).replace(/\.(L|R)$/, (m, s) => (s === 'L' ? '.R' : '.L'))
    .replace(/Left|Right/, (m) => (m === 'Left' ? 'Right' : 'Left'));
  const twin = new Map(pairs.map(([s]) => { const m = sGet(swapLR(s.name)); return [s, m && sRest.has(m) ? m : s]; }));
  // Reflect a world-space rotation (or offset) across the body's left-right mirror plane.
  const mirrorQ = (q) => { const v = new THREE.Vector3(q.x, q.y, q.z); v.addScaledVector(side, -2 * v.dot(side)); return q.set(-v.x, -v.y, -v.z, q.w); };

  const out = {};
  for (const name of names) {
    const clip = srcClips.find((c) => c.name === name); if (!clip) { console.warn('retarget: no clip', name); continue; }
    sMix.stopAllAction(); const act = sMix.clipAction(clip); act.play();
    const n = Math.max(2, Math.round(clip.duration * fps) + 1);
    const times = new Float32Array(n);
    const qv = new Map(pairs.map(([, t]) => [t, new Float32Array(n * 4)]));
    const pv = new Float32Array(n * 3); let this0 = null;
    // the hips' own path (target scale, before the root mode strips it) and the lower foot's height over the rest
    // feet in the pose as stored: what a game needs to move the body along the clip itself ('still' clips)
    let turn0 = 0;
    const pathH = new Float32Array(n * 2), pathY = new Float32Array(n), feetY = new Float32Array(n), handF = new Float32Array(n), handY = new Float32Array(n), footF = new Float32Array(n * 2), footY = new Float32Array(n * 2);
    for (let k = 0; k < n; k++) {
      const t = Math.min(clip.duration, k / fps); times[k] = t;
      // Just inside the end (a looping action wraps t = duration to 0: the clip's last key was its first pose,
      // so a landing held on its last frame showed the crouch it starts with, and the jab's end the guard).
      sMix.setTime(Math.min(t, clip.duration - 1e-4)); holderS.updateMatrixWorld(true);
      // reset target to rest, then solve top-down (pairs are in hierarchy order)
      for (const [b, q] of tLocalRest) b.quaternion.copy(q);
      tRoot.position.copy(rootRestPos);
      // hips translation: source hip offset from its rest, rotated + scaled into the target
      const dh = wp(sGet(rig.hips)).sub(sHip0).applyQuaternion(A).multiplyScalar(hScale);
      const mirror = !!opts.mirror?.[name];
      if (mirror) dh.addScaledVector(side, -2 * dh.dot(side));
      const mode = opts.root?.[name] || 'full';
      pathH.set([dh.x, dh.z], k * 2); const dhY = dh.y;
      if (mode !== 'full') { if (k === 0) { this0 = dh.clone(); } dh.x = this0.x; dh.z = this0.z; if (mode === 'jump') dh.y = Math.min(dh.y, 0); if (mode === 'still') { dh.x = 0; dh.z = 0; dh.y = this0.y; } }   // ('still': horizontally on the rest spot, a clip cut from a long take started metres from its T-pose)
      pathY[k] = dhY;
      // Legs pulled in toward the body's forward plane (see opts.narrow): one swing per leg, about the hip.
      const keep = opts.narrow?.[name];
      const legSwing = new Map();
      if (keep !== undefined) for (const l of legs) {
        const d = wp(l.s1).sub(wp(l.s0)).normalize().applyQuaternion(A);
        const n = d.clone().addScaledVector(side, -d.dot(side) * (1 - keep)).normalize();
        const sw = new THREE.Quaternion().setFromUnitVectors(d, n);
        for (const b of l.bones) legSwing.set(b, sw);
      }
      const wantHip = tHip0.clone().add(dh);
      holderT.updateMatrixWorld(true);
      const curHip = wp(tPelvis);
      const rootW = wp(tRoot).add(wantHip.sub(curHip));
      tRoot.position.copy(rootW.applyMatrix4(rootParentInv));
      holderT.updateMatrixWorld(true);
      pv.set([tRoot.position.x, tRoot.position.y, tRoot.position.z], k * 3);
      for (const [s0, tb] of pairs) {
        // world target = A * (srcWorld * srcRest^-1) * A^-1 * tgtRest
        // (mirrored: the opposite-side twin's motion, reflected, so the left hand throws what the right threw)
        const s = mirror ? twin.get(s0) : s0;
        const delta = wq(s).multiply(sRest.get(s).clone().invert());
        const D = A.clone().multiply(delta).multiply(Ai);
        const want = (mirror ? mirrorQ(D) : D).multiply(tRest.get(tb));
        const sw = legSwing.get(tb); if (sw) want.premultiply(sw);
        const pq = wq(tb.parent);
        tb.quaternion.copy(pq.invert().multiply(want));
        tb.updateMatrixWorld(true);
        qv.get(tb).set([tb.quaternion.x, tb.quaternion.y, tb.quaternion.z, tb.quaternion.w], k * 4);
      }
      // (the lower of the ankles over their rest height and the toes over theirs: crouched on the balls of the feet the
      // ankles lift while the toes stay down)
      // height of the feet over the ground the model stands on (its origin), the sole taken as ~3 cm under the ball of
      // the foot and the ankle as high over it as in the rest pose: 0 = standing on the ground. (Not relative to the
      // rest pose's feet: the Rocketbox bind pose stands 0.44 m below its origin.)
      feetY[k] = Math.min(Math.min(wp(tGet('Bip01_L_Foot')).y, wp(tGet('Bip01_R_Foot')).y) - (tFoot0 - tToe0) - 0.03, Math.min(wp(tGet('Bip01_L_Toe0')).y, wp(tGet('Bip01_R_Toe0')).y) - 0.03);
      // which way the body faces on the first frame, from the rest facing (a clip cut out of a long mocap take
      // faces wherever the actor faced): the game turns it back by this
      if (k === 0) turn0 = facingYaw(tGet, 'Bip01_L_Foot', 'Bip01_R_Foot', 'Bip01_L_Toe0', 'Bip01_R_Toe0') - tYaw;
      {  // the hands (mean of both wrists): ahead of the hips along the body's facing, and height over the ground
        const hm = wp(tGet('Bip01_L_Hand')).add(wp(tGet('Bip01_R_Hand'))).multiplyScalar(0.5), pe = wp(tPelvis);
        handF[k] = (hm.x - pe.x) * Math.sin(tYaw) + (hm.z - pe.z) * Math.cos(tYaw); handY[k] = hm.y;
        // each foot (L, R): ahead of the hips along the facing, height over the rest feet
        ['Bip01_L_Foot', 'Bip01_R_Foot'].forEach((bn, j) => { const f = wp(tGet(bn)); footF[k * 2 + j] = (f.x - pe.x) * Math.sin(tYaw) + (f.z - pe.z) * Math.cos(tYaw); footY[k * 2 + j] = f.y - (tFoot0 - tToe0) - 0.03; });
      }
    }
    const tracks = [new THREE.VectorKeyframeTrack('Bip01.position', times, pv)];
    for (const [, tb] of pairs) tracks.push(new THREE.QuaternionKeyframeTrack(`${tb.name}.quaternion`, times, qv.get(tb)));
    out[name] = new THREE.AnimationClip(name, clip.duration, tracks);
    // rootPath: per sample, how far the hips have travelled forward (along the clip's overall horizontal travel, so
    // the rigs' facing alignment can't turn it) and risen since the first frame; feet = the lower foot over the rest
    // feet, in the pose as stored. All in metres at our character's scale.
    {
      const ex = pathH[(n - 1) * 2] - pathH[0], ez = pathH[(n - 1) * 2 + 1] - pathH[1], el = Math.hypot(ex, ez) || 1;
      const fwd = new Float32Array(n), up = new Float32Array(n);
      for (let k = 0; k < n; k++) { fwd[k] = ((pathH[k * 2] - pathH[0]) * ex + (pathH[k * 2 + 1] - pathH[1]) * ez) / el; up[k] = pathY[k] - pathY[0]; }
      out[name].userData = { rootPath: { times, fwd, up, feet: feetY, handF, handY, footF, footY, turn: Math.atan2(Math.sin(turn0), Math.cos(turn0)) } };
    }
  }
  sMix.stopAllAction();
  for (const [b, p, q] of saved) { b.position.copy(p); b.quaternion.copy(q); }
  holderT.remove(tgt); if (tParent) tParent.add(tgt);
  return out;
}
