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
const RIG = { mixamo: { map: MAP_MIXAMO, hips: 'mixamorigHips', feet: ['mixamorigLeftFoot', 'mixamorigRightFoot', 'mixamorigLeftToeBase', 'mixamorigRightToeBase'] }, def: { map: MAP, hips: 'DEF-hips', feet: ['DEF-foot.L', 'DEF-foot.R', 'DEF-toe.L', 'DEF-toe.R'] }, ue: { map: MAP_UE, hips: 'pelvis', feet: ['foot_l', 'foot_r', 'ball_l', 'ball_r'] } };

const wq = (o) => o.getWorldQuaternion(new THREE.Quaternion());
const wp = (o) => o.getWorldPosition(new THREE.Vector3());
function facingYaw(get, L, R, LT, RT) {
  const d = wp(get(LT)).sub(wp(get(L))).add(wp(get(RT)).sub(wp(get(R))));
  return Math.atan2(d.x, d.z);
}

// src: gltf.scene (source rig), srcClips: its AnimationClips; tgt: our character model (already scaled)
// opts.root[name]: 'full' (default) | 'inplace' (no horizontal travel) | 'jump' (no travel, hips may dip but never rise: physics flies the body)
export function retargetClips(src, srcClips, tgt, names, fps = 30, opts = {}) {
  const sGet = (n) => src.getObjectByName(THREE.PropertyBinding.sanitizeNodeName(n)), tGet = (n) => tgt.getObjectByName(n);
  const rig = src.getObjectByName('mixamorigHips') ? RIG.mixamo : src.getObjectByName('pelvis') ? RIG.ue : RIG.def, MAPR = rig.map;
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
  sMix.stopAllAction();
  // target rest = bind pose (T-pose)
  // (target rest = the model's own default node pose, a T-pose; skeleton.pose() is NOT used: the model was rescaled)
  const saved = []; tgt.traverse((o) => { if (o.isBone) saved.push([o, o.position.clone(), o.quaternion.clone()]); });
  holderT.updateMatrixWorld(true);
  const tRest = new Map(pairs.map(([, t]) => [t, wq(t)]));
  const tLocalRest = new Map(); tgt.traverse((o) => { if (o.isBone) tLocalRest.set(o, o.quaternion.clone()); });
  const tYaw = facingYaw(tGet, 'Bip01_L_Foot', 'Bip01_R_Foot', 'Bip01_L_Toe0', 'Bip01_R_Toe0');
  const tPelvis = tGet('Bip01_Pelvis'), tRoot = tGet('Bip01');
  const tHip0 = wp(tPelvis);
  const tFoot0 = Math.min(wp(tGet('Bip01_L_Foot')).y, wp(tGet('Bip01_R_Foot')).y);
  const hScale = (tHip0.y - tFoot0) / Math.max(1e-3, sHip0.y - sFoot0);
  const A = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), tYaw - sYaw), Ai = A.clone().invert();
  // root bone's parent frame (to express the hip offset as a Bip01 local position)
  const rootParentInv = new THREE.Matrix4().copy(tRoot.parent.matrixWorld).invert();
  const rootRestPos = tRoot.position.clone();

  const out = {};
  for (const name of names) {
    const clip = srcClips.find((c) => c.name === name); if (!clip) { console.warn('retarget: no clip', name); continue; }
    sMix.stopAllAction(); const act = sMix.clipAction(clip); act.play();
    const n = Math.max(2, Math.round(clip.duration * fps) + 1);
    const times = new Float32Array(n);
    const qv = new Map(pairs.map(([, t]) => [t, new Float32Array(n * 4)]));
    const pv = new Float32Array(n * 3); let this0 = null;
    for (let k = 0; k < n; k++) {
      const t = Math.min(clip.duration, k / fps); times[k] = t;
      sMix.setTime(t); holderS.updateMatrixWorld(true);
      // reset target to rest, then solve top-down (pairs are in hierarchy order)
      for (const [b, q] of tLocalRest) b.quaternion.copy(q);
      tRoot.position.copy(rootRestPos);
      // hips translation: source hip offset from its rest, rotated + scaled into the target
      const dh = wp(sGet(rig.hips)).sub(sHip0).applyQuaternion(A).multiplyScalar(hScale);
      const mode = opts.root?.[name] || 'full';
      if (mode !== 'full') { if (k === 0) { this0 = dh.clone(); } dh.x = this0.x; dh.z = this0.z; if (mode === 'jump') dh.y = Math.min(dh.y, this0.y); }
      const wantHip = tHip0.clone().add(dh);
      holderT.updateMatrixWorld(true);
      const curHip = wp(tPelvis);
      const rootW = wp(tRoot).add(wantHip.sub(curHip));
      tRoot.position.copy(rootW.applyMatrix4(rootParentInv));
      holderT.updateMatrixWorld(true);
      pv.set([tRoot.position.x, tRoot.position.y, tRoot.position.z], k * 3);
      for (const [s, tb] of pairs) {
        // world target = A * (srcWorld * srcRest^-1) * A^-1 * tgtRest
        const delta = wq(s).multiply(sRest.get(s).clone().invert());
        const want = A.clone().multiply(delta).multiply(Ai).multiply(tRest.get(tb));
        const pq = wq(tb.parent);
        tb.quaternion.copy(pq.invert().multiply(want));
        tb.updateMatrixWorld(true);
        qv.get(tb).set([tb.quaternion.x, tb.quaternion.y, tb.quaternion.z, tb.quaternion.w], k * 4);
      }
    }
    const tracks = [new THREE.VectorKeyframeTrack('Bip01.position', times, pv)];
    for (const [, tb] of pairs) tracks.push(new THREE.QuaternionKeyframeTrack(`${tb.name}.quaternion`, times, qv.get(tb)));
    out[name] = new THREE.AnimationClip(name, clip.duration, tracks);
  }
  sMix.stopAllAction();
  for (const [b, p, q] of saved) { b.position.copy(p); b.quaternion.copy(q); }
  holderT.remove(tgt); if (tParent) tParent.add(tgt);
  return out;
}
