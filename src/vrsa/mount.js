// Getting onto / off the motorbikes (GTA / real riders): keyed body moves played on top of the standing idle pose
// with IK, then blended into Rider's own riding pose. Kept out of bike.js (the riding physics) and mostly out of
// rider.js (the riding pose): Rider.tickTrans() hands each frame to tickMount().
//
// Get on (~1.1 s): a step in beside the left footpeg, left hand on the left grip, weight on the left foot, the right
// leg swung up behind and over the seat (knee bent, foot clearing the tail), the right hand to its grip as the hips
// come over, settle onto the seat with both feet on the road, then into the riding pose (right foot up to its peg).
// Get off (~1.05 s): right foot down, swing the right leg back over the tail, stand beside the bike, let go of the
// bars, step away. Feet are planted (no sliding), the bike stays where it is.
import * as THREE from 'three';
import { sample, sample1, win, S, twoBone, rotW, setWorldQ, wpos, FootRest } from '../sim/seqKit';

// keys in the bike's flat frame: l = metres to the bike's left, h = above the road, f = forward of the seat;
// pelvis keys: t, l, f, seat (0 standing .. 1 on the seat), lift (m, over the straight line between the two)
// feet: t, l, h, f; lean: torso forward (rad); ride: blend into the riding pose
// Timed on real mounts (YouTube "How to get on and off a motorcycle (like a horse)" side view, a CBR500 mount /
// dismount from behind, Georgia DDS / ACTS manuals): ~2 s. Step in, left hand then right hand to the grips (front brake),
// weight onto the near leg (knee soft), torso pitched ~35 deg over the tank, hips turning in; the far leg lifts back
// with the knee bent, arcs HIGH behind the tail (~1 m back) and comes down the far side; hips drop onto the seat,
// the torso comes up, feet find the road.
const MOUNT = {
  dur: 2.0,
  pel: [[0, 0.55, -0.05, 0, 0], [0.28, 0.55, -0.05, 0, 0], [0.5, 0.5, -0.1, 0, -0.06], [0.78, 0.45, -0.14, 0.06, -0.04], [0.98, 0.36, -0.12, 0.3, 0.08], [1.14, 0.2, -0.08, 0.62, 0.1], [1.3, 0.06, -0.04, 0.9, 0.05], [1.46, 0, 0, 1, 0]],   // the hips travel over the seat WITH the leg (they lagged and dropped in at the end)
  lean: [[0, 0], [0.25, 0.22], [0.5, 0.55], [0.8, 0.76], [1.12, 0.76], [1.36, 0.66], [1.65, 0.45], [2.0, 0.3]],   // stays over the tank while astride (it stood up straight and the arms reached out stiff)   // leaning over as the hands go out (arms reached out stiff before the lean came)
  roll: [[0, 0], [0.5, 0.05], [0.9, 0.18], [1.2, 0.15], [1.5, 0.04], [1.8, 0]],
  yaw: [[0, 0], [0.6, 0.1], [0.95, 0.35], [1.2, 0.3], [1.5, 0.08], [1.8, 0]],
  // Diogo 5 Dec: the leg "pushed up very unnaturally": the swinging foot went ~1 m up and ~1 m BEHIND the tail, out
  // of reach, so the leg kicked out straight like a ballet kick; and the planted foot sat 65 cm out while the hips
  // rose to the seat, beyond the leg's length, so it lifted and the knee buckled. Now the planted foot stays by the
  // peg (~43 cm out), and the far leg goes over CLOSE: heel up behind with the knee folded, the foot passing just over
  // the back of the seat (<= ~45 cm behind it, ~1 m up), down the far side to the road.
  L: [[0, 0.58, 0, -0.05], [0.3, 0.56, 0, -0.05], [0.7, 0.46, 0, -0.04], [1.1, 0.43, 0.02, -0.03], [1.4, 0.42, 0.02, -0.02], [1.62, 0.38, 0.04, 0.02], [1.8, 0.32, 0, 0.05]],
  R: [[0, 0.45, 0, -0.05], [0.5, 0.45, 0, -0.05], [0.64, 0.48, 0.12, -0.22], [0.78, 0.44, 0.5, -0.42], [0.92, 0.2, 0.92, -0.44], [1.04, -0.12, 0.98, -0.38], [1.16, -0.36, 0.62, -0.24], [1.3, -0.44, 0.2, -0.1], [1.45, -0.32, 0, -0.05]],
  hL: [0.3, 0.6, 2, 3], hR: [0.55, 0.85, 2, 3],   // the hands go to the grips as the body leans over the tank, not before (stiff, zombie arms)
  ride: [1.45, 2.0],
};
const DISMOUNT = {
  dur: 1.05,
  pel: [[0, 0, 0, 1, 0], [0.18, 0, 0, 1, 0], [0.34, 0.1, -0.04, 0.85, 0.04], [0.52, 0.32, -0.08, 0.35, 0.08], [0.68, 0.52, -0.06, 0, 0.02], [0.78, 0.55, -0.05, 0, 0], [1.0, 0.95, -0.1, 0, 0]],
  lean: [[0, 0.1], [0.25, 0.22], [0.45, 0.32], [0.7, 0.12], [0.9, 0]],
  L: [[0, 0.3, 0, 0.05], [0.2, 0.3, 0, 0.05], [0.3, 0.48, 0.06, 0.0], [0.4, 0.65, 0, -0.05], [0.8, 0.65, 0, -0.05], [0.9, 1.0, 0.08, -0.1], [0.98, 1.05, 0, -0.1]],
  R: [[0, -0.3, 0, -0.05], [0.24, -0.3, 0, -0.05], [0.34, -0.3, 0.3, -0.2], [0.44, -0.16, 0.95, -0.5], [0.54, 0.12, 1.0, -0.62], [0.64, 0.4, 0.3, -0.42], [0.72, 0.45, 0, -0.05], [0.86, 0.45, 0, -0.05], [0.95, 0.85, 0.08, -0.1], [1.04, 0.85, 0, -0.1]],
  hL: [-1, 0, 0.82, 0.96], hR: [-1, 0, 0.46, 0.62],
  ride: [0.25, 0],   // blend OUT of the riding pose over the first 0.25 s
};

/** Called by Rider.tickTrans. T: the transition (out = getting off); returns true when finished. */
export function tickMount(rider, b, T, dt) {
  const K = (T.k ||= setup(rider, b, T));
  // the get-on plays 1.35x (real riders take ~2 s; GTA V's is quicker, ~1.5 s: Diogo 4 Dec, 'within 90% of GTA')
  T.t += dt * (T.out ? 1 : 1.35);
  const clip = T.out ? DISMOUNT : MOUNT, u = Math.min(T.t, clip.dur);
  const P = rider.player, model = b.model;
  // 1. the standing idle pose (skeleton root back where the idle has it)
  for (const [bn, q] of T.standPose) bn.quaternion.copy(q);
  const root = P.getObjectByName('Bip01');
  if (root && T.standRoot) root.position.copy(T.standRoot);
  for (const n of ['Bip01_L_Thigh', 'Bip01_R_Thigh']) P.getObjectByName(n)?.scale.setScalar(1);
  // 2. the body: yaw (from where he arrived to along the bike), pelvis on its path
  const yawW = T.out ? 0 : 1 - S(0.0, 0.34, u);
  const q = K.bikeQ.clone().slerp(K.startQ, yawW);
  // hips turn in toward the bike while the leg goes over (the bike is on his inner side: -sideK)
  if (clip.yaw) q.multiply(new THREE.Quaternion().setFromAxisAngle(K.up, -K.sideK * sample1(clip.yaw, u)));
  const pel = sample(clip.pel, u);
  const seatPel = K.ridePelW();
  const standPel = K.at(pel[0], K.nat, pel[1]);
  const want = standPel.lerp(seatPel.clone().add(K.fw.clone().multiplyScalar(pel[1])), pel[2]).addScaledVector(K.up, pel[3]);
  if (!T.out && u < 0.3 && K.startPel) {
    // the step in from wherever the walk stopped
    const s = S(0, 0.3, u), from = K.startPel.clone();
    want.lerp(from, 1 - s);
  }
  placeWorld(P, model, want, q, K.pelB);
  // 3. torso lean, legs, hands
  const side = new THREE.Vector3(1, 0, 0).applyQuaternion(q), fwdB = new THREE.Vector3(0, 0, 1).applyQuaternion(q);
  const lean = sample1(clip.lean, u);
  // pitch spread down the spine (one bone bent 35 deg read as a kink), and a lean in over the bike
  const roll = clip.roll ? sample1(clip.roll, u) : 0;
  const sp = [[K.spine, 0.4], [K.spine1, 0.35], [K.spine2, 0.25]].filter(([bn]) => bn);
  const tot = sp.reduce((a, [, w]) => a + w, 0) || 1;
  for (const [bn, w] of sp) { rotW(bn, side, K.fold * lean * w / tot); if (roll) rotW(bn, fwdB, K.sideK * roll * w / tot); }
  if (K.head) rotW(K.head, side, -K.fold * lean * 0.6);
  for (const [n, keys] of [[K.near, clip.L], [K.far, clip.R]]) {   // clip.L = the near (planted) leg, clip.R = the one swung over
    const th = K.b(`Bip01_${n}_Thigh`), ca = K.b(`Bip01_${n}_Calf`), fo = K.b(`Bip01_${n}_Foot`);
    if (!th || !ca || !fo) continue;
    let k = sample(keys, u);
    if (!T.out && u < 0.24 && K.startFeet[n]) {
      // the first steps start from where the feet really were when the walk ended
      const s = S(n === K.near ? 0.0 : 0.1, n === K.near ? 0.14 : 0.24, u), lf = K.startFeet[n];
      k = [lf[0] + (k[0] - lf[0]) * s, k[1] + Math.sin(Math.PI * s) * 0.07, lf[2] + (k[2] - lf[2]) * s];
    }
    // the swinging foot clears the tail: a taller bike (dirt, ~0.95 m seat) lifts the arc
    const hk = n === K.far ? k[1] + K.tallE * S(0.25, 0.8, k[1]) : k[1];
    const tgt = K.at(k[0], K.ankle + hk, k[2]);
    // knee forward and out to its own side; while the leg is up behind, the bent knee points DOWN (hip extended)
    const pole = fwdB.clone().addScaledVector(K.up, 0.3).addScaledVector(K.left, n === K.near ? 0.25 : -0.25);
    const sw = n === K.far ? S(0.08, 0.35, k[1]) : 0;
    if (sw > 0) pole.lerp(K.up.clone().negate().addScaledVector(fwdB, 0.35), sw);
    twoBone(th, ca, fo, tgt, pole);
    const fq = K.feet.flat(fo, K.bikeQ);
    if (fq) setWorldQ(fo, fq);
  }
  for (const [n, w4] of [[K.near, clip.hL], [K.far, clip.hR]]) {
    const grip = n === 'L' ? K.gripL : K.gripR;   // each hand to its own grip; the near one gets there first
    const w = w4[0] < 0 ? 1 - S(w4[2], w4[3], u) : win(w4[0], w4[1], 9, 10, u);
    if (w <= 0.001) continue;
    const up = K.b(`Bip01_${n}_UpperArm`), fa = K.b(`Bip01_${n}_Forearm`), hd = K.b(`Bip01_${n}_Hand`);
    if (!up || !fa || !hd) continue;
    // wrist just behind and above the grip, elbow down and out
    const gp = wpos(grip).addScaledVector(K.fw, -0.05).addScaledVector(K.up, 0.045);
    twoBone(up, fa, hd, gp, K.up.clone().negate().addScaledVector(K.fw, -0.35).addScaledVector(K.left, n === K.near ? 0.3 : -0.3), w);
  }
  // 4. into / out of the riding pose
  const rw = T.out ? 1 - S(0, clip.ride[0], u) : S(clip.ride[0], clip.ride[1], u);
  if (rw > 0.001) {
    for (const [bn, q0] of rider.riderBase) bn.quaternion.slerp(q0, rw);
    if (root && rider.riderRootPos) root.position.lerp(rider.riderRootPos, rw);
    for (const n of ['Bip01_L_Thigh', 'Bip01_R_Thigh']) P.getObjectByName(n)?.scale.setScalar(1 + 0.06 * rw);
    P.position.lerp(T.ridePos, rw); P.quaternion.slerp(T.rideQuat, rw);
    P.updateMatrixWorld(true);
  }
  if (T.t >= clip.dur) {
    if (T.out) {
      const e = sample(clip.pel, clip.dur);
      return { done: true, stand: K.at(e[0], 0, e[1]) };
    }
    return { done: true };
  }
  return { done: false };
}

/** Put the character (a child of the bike model) so its pelvis is at `pelW` and it faces `qW` (world). */
function placeWorld(P, model, pelW, qW, pelB) {
  model.updateMatrixWorld(true);
  const mq = model.getWorldQuaternion(new THREE.Quaternion());
  P.quaternion.copy(mq.invert().multiply(qW));
  P.updateMatrixWorld(true);
  const off = wpos(pelB).sub(P.getWorldPosition(new THREE.Vector3()));
  P.position.copy(model.worldToLocal(pelW.clone().sub(off)));
  P.updateMatrixWorld(true);
}

function setup(rider, b, T) {
  const P = rider.player, B = (n) => P.getObjectByName(n);
  b.root.updateMatrixWorld(true);
  // getting on / off from whichever side he's on (rider.mountSide: +1 the bike's left, -1 its right). The keys are
  // written for the left; on the right everything is mirrored: `left` points to HIS side, and the near leg / hand
  // (the planted foot, the first hand on the bars) is the skeleton's right one.
  const sideK = rider.mountSide ?? 1;
  const fw = new THREE.Vector3(Math.sin(b.h), 0, Math.cos(b.h)), left = new THREE.Vector3(Math.cos(b.h), 0, -Math.sin(b.h)).multiplyScalar(sideK), up = new THREE.Vector3(0, 1, 0);   // the bike's LEFT: forward (sin h, cos h) x up gives (-cos h, sin h) = its RIGHT (he used to get on from the right)
  const sp = wpos(b.seat);
  const O = new THREE.Vector3(sp.x, T.groundY, sp.z);
  const at = (l, h, f) => O.clone().addScaledVector(left, l).addScaledVector(fw, f).setY(T.groundY + h);
  const bikeQ = new THREE.Quaternion().setFromAxisAngle(up, b.h);
  const pelB = B('Bip01_Pelvis');
  // measured on the standing idle pose: pelvis and ankle heights
  for (const [bn, q] of T.standPose) bn.quaternion.copy(q);
  const root = B('Bip01'); if (root && T.standRoot) root.position.copy(T.standRoot);
  P.updateMatrixWorld(true);
  const base = P.getWorldPosition(new THREE.Vector3());
  const lf = B('Bip01_L_Foot'), rf = B('Bip01_R_Foot');
  const groundAt = (v) => v.y - base.y;
  const K = {
    fw, left, up, O, at, bikeQ, pelB, b: B, sideK, tallE: THREE.MathUtils.clamp(sp.y - T.groundY - 0.84, 0, 0.3), spine1: B('Bip01_Spine1'), spine2: B('Bip01_Spine2'), near: sideK > 0 ? 'L' : 'R', far: sideK > 0 ? 'R' : 'L',
    nat: groundAt(wpos(pelB)), ankle: Math.min(groundAt(wpos(lf)), groundAt(wpos(rf))),
    spine: B('Bip01_Spine'), head: B('Bip01_Head'), fold: rider._fold || 1,
    gripL: (rider._lSide ?? 1) > 0 ? b.gripL : b.gripR, gripR: (rider._lSide ?? 1) > 0 ? b.gripR : b.gripL,
    feet: rider._footRest ||= new FootRest(P, rider.charModel),
    ridePelW: () => model2w(b, rider._ridePelL),
    startQ: T.startQ || bikeQ, startPel: null, startFeet: {},
  };
  // the leg the skeleton calls L is on the bike's left (rider._lSide > 0 means L is on the bike's +x side)
  if (T.startPos) {
    // where the walk ended: pelvis and feet in the bike frame
    K.startPel = T.startPos.clone().setY(T.groundY + K.nat);
    for (const [n, v] of [['L', T.startFeet?.L], ['R', T.startFeet?.R]]) if (v) {
      const d = v.clone().sub(O);
      K.startFeet[n] = [d.dot(left), 0, d.dot(fw)];
    }
  }
  return K;
}
const model2w = (b, v) => b.model.localToWorld(v.clone());
