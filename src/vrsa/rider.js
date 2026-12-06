// Ported from VRSA: the rider on the motorbike and the bike camera.
// The riding pose is solved once with IK (pelvis on the seat, fists on the grips, feet on the pegs) and the rider
// is parented to the bike; every frame body language is layered on top: hanging off into corners, tucking in at
// speed, weight over the front in wheelies, the left foot down at a standstill, paddling backwards in reverse.
import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
import { tickMount } from './mount.js';
import { firstPerson } from '../sim/firstPerson';

function spring(s, target, dt, w, z) {
  const n = Math.max(1, Math.ceil(dt / 0.008)), h = dt / n;
  for (let i = 0; i < n; i++) { s.v += (w * w * (target - s.x) - 2 * z * w * s.v) * h; s.x += s.v * h; }
  return s.x;
}

function riderKit(root) {
  const cache = (root.userData.boneCache ||= {});
  const bone = (n) => (cache[n] ||= root.getObjectByName(n));
  const W = (o) => { const v = new THREE.Vector3(); o.getWorldPosition(v); return v; };
  const aim = (b0, b1, target) => {
    const p0 = W(b0), cur = W(b1).sub(p0).normalize(), want = target.clone().sub(p0).normalize();
    const dq = new THREE.Quaternion().setFromUnitVectors(cur, want);
    const wq = new THREE.Quaternion(); b0.getWorldQuaternion(wq);
    const pq = new THREE.Quaternion(); b0.parent.getWorldQuaternion(pq);
    b0.quaternion.copy(pq.invert().multiply(dq.multiply(wq))); b0.updateMatrixWorld(true);
  };
  const ik = (a, m, e, target, hint) => {
    if (!a || !m || !e) return;
    const pa = W(a), l1 = pa.distanceTo(W(m)), l2 = W(m).distanceTo(W(e));
    const toT = target.clone().sub(pa); const d = Math.max(0.05, Math.min(toT.length(), (l1 + l2) * 0.999)); toT.normalize();
    const cosA = THREE.MathUtils.clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1);
    const bend = hint.clone().sub(toT.clone().multiplyScalar(hint.dot(toT))).normalize();
    const mid = pa.clone().addScaledVector(toT, l1 * cosA).addScaledVector(bend, l1 * Math.sqrt(1 - cosA * cosA));
    aim(a, m, mid); aim(m, e, target);
  };
  const rotW = (o, axis, ang) => {
    const pq = new THREE.Quaternion(); o.parent.getWorldQuaternion(pq);
    const dq = new THREE.Quaternion().setFromAxisAngle(axis, ang);
    const wq = pq.clone().multiply(o.quaternion);
    o.quaternion.copy(pq.invert().multiply(dq.multiply(wq))); o.updateMatrixWorld(true);
  };
  return { bone, W, aim, ik, rotW };
}

function lerpAngle(a, b, t) { let d = ((b - a + Math.PI) % (2 * Math.PI)) - Math.PI; if (d < -Math.PI) d += 2 * Math.PI; return a + d * t; }

export class Rider {
  /** player: the character root (holds the Bip01 skeleton); charModel: the skinned model inside it. */
  constructor({ player, charModel, loco, scene, camera, phys }) {
    Object.assign(this, { player, charModel, loco, scene, camera, phys });
    this.mounted = null; this.riderLocked = false; this.carYawOff = 0; this.bikeView = 1;
  }
  /** Mouse look while riding: free orbit, both axes, like the car; recentres after a pause (bikeCam). */
  look(dx, dy = 0) {
    if (!dx && !dy) return;
    this.carYawOff -= dx * 0.0022;
    this.camPitchOff = THREE.MathUtils.clamp((this.camPitchOff || 0) + dy * 0.0022, -0.3, 1.05);
    this.lookIdle = 0;
  }
  /** Mouse wheel / V: close, standard, far. */
  nextView(dir = 1) { this.bikeView = ((this.bikeView ?? 1) + (dir > 0 ? 1 : 2)) % 3; }
  resetCam() { this.bikeCamYaw = undefined; this.camTY = undefined; this._camD = undefined; this.carYawOff = 0; this.camPitchOff = 0; this.lookIdle = 10; this.thrE = 0; }
  /** Sole flat on the peg: after the foot is aimed (ankle -> toe), turn it about its own length so the sole faces the
   *  bike's up. Aiming alone left the roll free and the feet came out twisted on the pegs (Diogo, 3 Dec). The sole's
   *  "up" is read once from the skeleton's bind pose (standing: soles face down). */
  levelSole(K, fa, ft, n, up) {
    const su = (this._soleUp ||= {});
    if (!su[n]) {
      let mesh = null; this.charModel.traverse((o) => { if (!mesh && o.isSkinnedMesh) mesh = o; });
      const i = mesh ? mesh.skeleton.bones.indexOf(fa) : -1;
      if (i < 0) return;
      const bindQ = new THREE.Quaternion(); new THREE.Matrix4().copy(mesh.skeleton.boneInverses[i]).invert().decompose(new THREE.Vector3(), bindQ, new THREE.Vector3());
      const rootUp = new THREE.Vector3(0, 1, 0).applyQuaternion(this.player.getWorldQuaternion(new THREE.Quaternion()));
      const meshUp = rootUp.applyQuaternion(mesh.getWorldQuaternion(new THREE.Quaternion()).invert());
      su[n] = meshUp.applyQuaternion(bindQ.invert()).normalize();
    }
    const d = K.W(ft).sub(K.W(fa)).normalize();
    const cur = su[n].clone().applyQuaternion(fa.getWorldQuaternion(new THREE.Quaternion()));
    const want = up.clone().addScaledVector(d, -up.dot(d)), curP = cur.addScaledVector(d, -cur.dot(d));
    if (want.lengthSq() < 1e-6 || curP.lengthSq() < 1e-6) return;
    want.normalize(); curP.normalize();
    const ang = Math.atan2(d.dot(new THREE.Vector3().crossVectors(curP, want)), curP.dot(want));
    K.rotW(fa, d, ang);
  }
  mountBike(b, animate = true) {
    if (this.mounted) this.dismount();
    this.trans = null;
    if (this.rd) this.rd.gk = 0;   // (the grip roll eases in again once on: animateRider)
    // where the walk up to the bike ended (world): the get-on starts from there, not from a fixed spot
    this.player.updateMatrixWorld(true);
    const startPos = this.player.position.clone(), startQ = this.player.quaternion.clone();
    const fL = this.player.getObjectByName('Bip01_L_Foot'), fR = this.player.getObjectByName('Bip01_R_Foot');
    const startFeet = fL && fR ? { L: fL.getWorldPosition(new THREE.Vector3()), R: fR.getWorldPosition(new THREE.Vector3()) } : null;
    const lean = b.leanA, pitch = b.pitch, steer = b.steer;
    b.leanA = 0; b.pitch = 0; b.steer = 0; b.sync(); b.root.updateMatrixWorld(true);
    this.loco.mixer.stopAllAction();
    // base = neutral standing pose (clean, forward-facing); IK builds the riding pose from it
    const sit = this.loco.act.Idle; sit.reset().setEffectiveWeight(1).play(); sit.time = 0; sit.timeScale = 0;
    this.charModel.rotation.y = 0;
    this.loco.mixer.update(0);
    this.player.visible = true;
    // the standing pose and place beside the bike (left side): the mount blends from it into the riding pose
    const standPose = new Map();
    this.player.traverse((o) => { if (o.isBone) standPose.set(o, o.quaternion.clone()); });
    const standRoot = this.player.getObjectByName('Bip01')?.position.clone();
    const groundY = this.player.position.y;
    const sp = new THREE.Vector3(); b.seat.getWorldPosition(sp);
    const sq = new THREE.Quaternion(); b.seat.getWorldQuaternion(sq);
    this.player.quaternion.copy(sq); this.player.position.copy(sp);
    this.poseRider(b, sp);
    b.model.attach(this.player);                 // rider becomes part of the bike
    { const pb = this.player.getObjectByName('Bip01_Pelvis'); if (pb) this._ridePelL = b.model.worldToLocal(pb.getWorldPosition(new THREE.Vector3())); }
    this.mounted = b; this.riderLocked = true;
    this._standPose = standPose; this._standRoot = standRoot;   // kept for the get-off even when put on without the get-on (test ground R / 1 / 2)
    b.leanA = lean; b.pitch = pitch; b.steer = steer; b.sync();
    this.trans = animate ? { t: 0, dur: 2.0, out: false, standPose, standRoot, groundY, startPos, startQ, startFeet, ...this.standPlace(b, groundY), ridePos: this.player.position.clone(), rideQuat: this.player.quaternion.clone() } : null;
    if (this.trans) this.tickTrans(b, 0);
  }
  /** Getting on / off (GTA): playing; the bike shouldn't take input meanwhile. */
  get busy() { return !!this.trans; }
  /** Where the rider stands beside the bike (left side, facing along it), in the bike model's frame. */
  standPlace(b, groundY) {
    b.root.updateMatrixWorld(true);
    const left = new THREE.Vector3(Math.cos(b.h), 0, -Math.sin(b.h)).multiplyScalar(this.mountSide ?? 1);   // his side (mount.js)   // the bike's LEFT: forward (sin h, cos h) x up gives (-cos h, sin h) = its RIGHT (he used to get on from the right)
    const sp = new THREE.Vector3(); b.seat.getWorldPosition(sp);
    const w = sp.addScaledVector(left, 0.62); w.y = groundY;
    const wq = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), b.h);
    const mq = b.model.getWorldQuaternion(new THREE.Quaternion()).invert();
    return { standPos: b.model.worldToLocal(w), standQuat: mq.multiply(wq) };
  }
  /** Get off (the reverse of the mount): left foot down, right leg over the seat, stand beside it. `groundY` = the
   *  road beside the bike (world); `done` once standing (the rider is still parented to the bike until then). */
  startDismount(b, groundY, done) {
    if (!this.riderBase || this.mounted !== b) { done(); return; }
    const standPose = this._standPose;
    if (!standPose) { done(); return; }
    this.trans = { t: 0, dur: 1.05, out: true, done, standPose, standRoot: this._standRoot, groundY, ...this.standPlace(b, groundY), ridePos: this.player.position.clone(), rideQuat: this.player.quaternion.clone() };
  }
  /** The mount / dismount (src/vrsa/mount.js): keyed body moves on the standing pose with IK (planted feet, the
   *  right leg swung over the tail, hands to the grips), blended into Rider's own riding pose at the end. */
  tickTrans(b, dt) {
    const T = this.trans;
    this._standPose = T.standPose; this._standRoot = T.standRoot;
    const r = tickMount(this, b, T, dt);
    if (r.done) {
      this.trans = null;
      if (T.out) T.done?.(r.stand);
    }
  }
  dismount() {
    if (!this.mounted) return;
    this.trans = null;
    for (const n of ['Bip01_L_Thigh', 'Bip01_R_Thigh']) this.player.getObjectByName(n)?.scale.setScalar(1);
    this.scene.attach(this.player);
    this.mounted = null; this.riderLocked = false;
  }
  poseRider(b, seatPos) {
    for (const n of ['Bip01_L_Thigh', 'Bip01_R_Thigh']) this.player.getObjectByName(n)?.scale.setScalar(1.06);   // Rocketbox legs are short for 1.84 m: lets the feet reach the road beside a superbike
    const bone = (n) => (this._bones ||= {})[n] ||= this.player.getObjectByName(n);
    const pelvis = bone('Bip01_Pelvis');
    this.player.updateMatrixWorld(true);
    const pw = new THREE.Vector3(); pelvis.getWorldPosition(pw);
    this.player.position.add(seatPos.clone().sub(pw));
    this.player.updateMatrixWorld(true);
    const aim = (b0, b1, target) => {
      const p0 = new THREE.Vector3(), p1 = new THREE.Vector3();
      b0.getWorldPosition(p0); b1.getWorldPosition(p1);
      const cur = p1.sub(p0).normalize(), want = target.clone().sub(p0).normalize();
      const dq = new THREE.Quaternion().setFromUnitVectors(cur, want);
      const wq = new THREE.Quaternion(); b0.getWorldQuaternion(wq);
      const pq = new THREE.Quaternion(); b0.parent.getWorldQuaternion(pq);
      b0.quaternion.copy(pq.invert().multiply(dq.multiply(wq)));
      b0.updateMatrixWorld(true);
    };
    // two-bone IK with a bend hint
    const ik = (a, m, e, target, hint) => {
      const pa = new THREE.Vector3(), pm = new THREE.Vector3(), pe = new THREE.Vector3();
      a.getWorldPosition(pa); m.getWorldPosition(pm); e.getWorldPosition(pe);
      const l1 = pa.distanceTo(pm), l2 = pm.distanceTo(pe);
      const toT = target.clone().sub(pa); const d = Math.min(toT.length(), (l1 + l2) * 0.999); toT.normalize();
      const cosA = THREE.MathUtils.clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1);
      const bendAxisDir = hint.clone().sub(toT.clone().multiplyScalar(hint.dot(toT))).normalize();
      const mid = pa.clone().addScaledVector(toT, l1 * cosA).addScaledVector(bendAxisDir, l1 * Math.sqrt(1 - cosA * cosA));
      aim(a, m, mid); aim(m, e, target);
    };
    const W = (o) => { const v = new THREE.Vector3(); o.getWorldPosition(v); return v; };
    const q = new THREE.Quaternion(); b.seat.getWorldQuaternion(q);
    const up = new THREE.Vector3(0, 1, 0).applyQuaternion(q), fw = new THREE.Vector3(0, 0, 1).applyQuaternion(q);
    // rotate a bone about a WORLD axis (correct for rotated parents, unlike Object3D.rotateOnWorldAxis)
    const rotW = (o, axis, ang) => {
      const pq = new THREE.Quaternion(); o.parent.getWorldQuaternion(pq);
      const dq = new THREE.Quaternion().setFromAxisAngle(axis, ang);
      const wq = pq.clone().multiply(o.quaternion);
      o.quaternion.copy(pq.invert().multiply(dq.multiply(wq)));
      o.updateMatrixWorld(true);
    };
    const side = new THREE.Vector3(1, 0, 0).applyQuaternion(q);
    // the side axis that tilts the torso FORWARD: pick the sign that moves the head toward +fw
    const headB = bone('Bip01_Head'), spine = bone('Bip01_Spine') || bone('Bip01_Spine1'), spineUp = bone('Bip01_Spine2');
    let fold = 1;
    if (spine && headB) {
      const h0 = W(headB); rotW(spine, side, 0.1); const h1 = W(headB); rotW(spine, side, -0.1);
      fold = h1.sub(h0).dot(fw) > 0 ? 1 : -1;
    }
    // sport-bike posture: lean from the hips with a FLAT back (fold at the lowest spine bone, chest slightly opened)
    if (spine) rotW(spine, side, 0.42 * fold);
    if (spineUp) rotW(spineUp, side, -0.1 * fold);
    if (headB) rotW(headB, side, -0.28 * fold);
    // fold the torso forward exactly as much as needed so both grips are within ~92% of arm length
    const shL = bone('Bip01_L_UpperArm'), faL = bone('Bip01_L_Forearm'), hdL = bone('Bip01_L_Hand');
    if (shL && spine) {
      this._armLen ||= W(shL).distanceTo(W(faL)) + W(faL).distanceTo(W(hdL));
      const reach = this._armLen * 0.96;
      const ls = W(shL).sub(W(b.seat)).dot(side) > 0;
      const far = () => Math.max(W(shL).distanceTo(W(ls ? b.gripL : b.gripR)), W(bone('Bip01_R_UpperArm')).distanceTo(W(ls ? b.gripR : b.gripL)));
      for (let k = 0; k < 20 && far() > reach; k++) { rotW(spine, side, 0.04 * fold); if (headB) rotW(headB, side, -0.03 * fold); }
    }
    // each limb goes to the grip/peg on ITS side (the skeleton's L side is the bike's -x side)
    const sideOf = (o) => { const v = W(o).sub(W(b.seat)); return v.dot(new THREE.Vector3(1, 0, 0).applyQuaternion(q)) > 0 ? 1 : -1; };
    const lSide = sideOf(bone('Bip01_L_UpperArm'));
    const gL = lSide > 0 ? b.gripL : b.gripR, gR = lSide > 0 ? b.gripR : b.gripL;
    const pL = lSide > 0 ? b.pegL : b.pegR, pR = lSide > 0 ? b.pegR : b.pegL;
    const out = (s) => new THREE.Vector3(s, 0, 0).applyQuaternion(q);
    ik(bone('Bip01_L_UpperArm'), bone('Bip01_L_Forearm'), bone('Bip01_L_Hand'), W(gL), up.clone().multiplyScalar(-1).sub(fw.clone().multiplyScalar(0.35)).add(out(lSide * 0.12)));
    ik(bone('Bip01_R_UpperArm'), bone('Bip01_R_Forearm'), bone('Bip01_R_Hand'), W(gR), up.clone().multiplyScalar(-1).sub(fw.clone().multiplyScalar(0.35)).add(out(-lSide * 0.12)));
    ik(bone('Bip01_L_Thigh'), bone('Bip01_L_Calf'), bone('Bip01_L_Foot'), W(pL), fw.clone().add(up).add(out(lSide * 0.3)));
    ik(bone('Bip01_R_Thigh'), bone('Bip01_R_Calf'), bone('Bip01_R_Foot'), W(pR), fw.clone().add(up).add(out(-lSide * 0.3)));
    this._fold = fold; this._lSide = lSide;
    // fists closed around the grips (not palmed): curl every finger joint toward the bar
    {
      const V = THREE.Vector3, wp = (o) => o.getWorldPosition(new V());
      for (const n of ['L', 'R']) {
        const hand = this.player.getObjectByName('Bip01_' + n + '_Hand'); if (!hand) continue;
        const grip = [b.gripL, b.gripR].sort((a, c) => wp(a).distanceTo(wp(hand)) - wp(c).distanceTo(wp(hand)))[0];
        const gp = wp(grip);
        for (let f = 0; f <= 4; f++) {
          const chain = ['', '1', '2'].map((k) => this.player.getObjectByName('Bip01_' + n + '_Finger' + f + k)).filter(Boolean);
          if (chain.length < 2) continue;
          const tip = chain[chain.length - 1], amt = f === 0 ? [0.35, 0.3, 0.2] : [0.85, 1.0, 0.7];
          // which way is 'closing'? try both on the base joint, keep the one that brings the tip to the bar
          let best = 1, bd = 1e9;
          for (const sg of [1, -1]) { const q0 = chain[0].quaternion.clone(); chain[0].rotateZ(sg * 0.6); chain[0].updateMatrixWorld(true); const d = wp(tip).distanceTo(gp); if (d < bd) { bd = d; best = sg; } chain[0].quaternion.copy(q0); chain[0].updateMatrixWorld(true); }
          chain.forEach((bn, i) => { bn.rotateZ(best * amt[i]); bn.updateMatrixWorld(true); });
        }
      }
    }    // remember the solved riding pose; animateRider() layers body language on top of it every frame
    this.riderBase = new Map();
    this.player.traverse((o) => { if (o.isBone) this.riderBase.set(o, o.quaternion.clone()); });
    this.riderRootPos = this.player.getObjectByName('Bip01')?.position.clone();
  }
  animateRider(b, dt, input) {
    if (!this.riderBase) return;
    if (this.trans) { this.tickTrans(b, dt); return; }
    for (const [bn, q0] of this.riderBase) bn.quaternion.copy(q0);
    if (this.riderRootPos) this.player.getObjectByName('Bip01')?.position.copy(this.riderRootPos);
    this.player.updateMatrixWorld(true);
    const K = riderKit(this.player);
    const av = Math.abs(b.speed());
    const R = (this.rd ||= { hang: 0, tuck: 0, back: 0, look: 0, foot: 0, bob: 0 });
    const k = 1 - Math.exp(-9 * dt);
    // the rider LEADS: his weight shifts the instant you steer, the bike's roll follows
    R.lead = (R.lead || 0) + ((input.st || 0) - (R.lead || 0)) * (1 - Math.exp(-12 * dt));
    // dirt bike (b.kind === 'dirt'): motocross style at every speed: never leans in, always counterweights (torso
    // upright / outside while the bike leans under him), no hang-off / knee / tuck, taller elbows-up stance.
    const dirt = b.kind === 'dirt';
    const turnAmt = dirt ? 0 : THREE.MathUtils.smoothstep(av, 16, 23);    // body leans in only from ~60 km/h; below, he counter-leans
    // hips lead into the corner (spring, slight overshoot), chest and head follow through a beat later
    const RS = (R.spr ||= { h: { x: 0, v: 0 }, c: { x: 0, v: 0 }, hd: { x: 0, v: 0 } });
    // MotoGP hang-off: keep the turn held at speed and the rider commits more and more (hips off the seat,
    // chest + head down to the inside, knee out). Builds over ~0.6 s, releases quickly.
    // (4 Dec, docs/MOTORCYCLE_RESEARCH.md §5) it grows WITH the lean (from ~17 deg, full by ~37), not only after a held
    // hard turn: a real rider is already off the seat for any proper corner at speed
    const holdT = dirt ? 0 : THREE.MathUtils.smoothstep(Math.abs(b.roll || 0), 0.3, 0.65) * THREE.MathUtils.smoothstep(av, 12, 20);
    R.hold = (R.hold || 0) + (holdT - (R.hold || 0)) * (1 - Math.exp(-(holdT > (R.hold || 0) ? 3 : 5) * dt));
    b.hangOff = R.hold;
    // 'hug the bike': at high speed and in wheelies the rider drops onto the tank (hips forward, chest down, head up)
    const hugT = dirt ? 0 : THREE.MathUtils.smoothstep(av, 14, 34);
    R.wh = (R.wh || 0) + (THREE.MathUtils.clamp(((b.pitch || 0) - 0.05) / 0.22, 0, 1) - (R.wh || 0)) * (1 - Math.exp(-7 * dt));   // wheelie: throw the weight over the front
    R.hug = (R.hug || 0) + (hugT - (R.hug || 0)) * (1 - Math.exp(-4 * dt));
    // town speeds: the rider keeps his torso upright while the bike leans under him (counter-lean);
    // at speed he leans with it and, held long enough, hangs off.
    // dirt: counterweight, capped at ~7 deg off the bike (Diogo 5 Dec screenshot: at full lock the bike leans ~28 deg;
    // a torso kept fully vertical put the outside shoulder ON the outside grip, that arm folded flat (elbow 6 deg) and
    // he hunched over the bars). Real MX riders sit only a little more upright than the bike (weight on the outside peg), not straight up.
    const counter = (dirt ? THREE.MathUtils.clamp((b.roll || 0) * 0.95, -0.12, 0.12) : (b.roll || 0) * 0.55) * (1 - turnAmt) * THREE.MathUtils.smoothstep(av, 0.5, 2);
    const hangT = (-(b.roll || 0) * (0.14 + 0.3 * R.hold) - R.lead * 0.14) * turnAmt + counter;
    R.hang = spring(RS.h, hangT, dt, 14, 0.76);
    R.chest = spring(RS.c, R.hang, dt, 10.5, 0.72);
    R.headF = spring(RS.hd, R.chest, dt, 9, 0.8);
    R.bar = (R.bar || 0) + ((b.barAngle || 0) * (1 - turnAmt) - (R.bar || 0)) * k;   // slow: shoulders follow the bars
    // the head follows the camera only when you really look round (past ~20 deg): a nudge of the mouse turned it
    const yo = Math.atan2(Math.sin(this.carYawOff || 0), Math.cos(this.carYawOff || 0)), yd = Math.sign(yo) * Math.max(0, Math.abs(yo) - 0.35) * 1.3;
    R.headYaw = (R.headYaw || 0) + (THREE.MathUtils.clamp(yd, -1.1, 1.1) - (R.headYaw || 0)) * k;
    R.thr = (R.thr || 0) + ((input.thr ? 1 : 0) - (R.thr || 0)) * (1 - Math.exp(-14 * dt));
    R.shiftFoot = b.shiftT > 0 ? 1 : (R.shiftFoot || 0) * Math.exp(-14 * dt);
    // tuck: on the gas the chest drops over the tank (GTA VI and real riders: tuck on the throttle, sit up when idling),
    // and at open-road speed it stays down
    R.tuck += ((dirt ? 0 : Math.max(THREE.MathUtils.smoothstep(av, 16, 40), R.thr * THREE.MathUtils.smoothstep(av, 5, 18))) - R.tuck) * (1 - Math.exp(-3 * dt));
    R.burn = (R.burn || 0) + ((b.burnout ? 1 : 0) - (R.burn || 0)) * (1 - Math.exp(-6 * dt));   // burnout stance
    const surge = THREE.MathUtils.clamp((b.accel || 0) * 0.012, -0.14, 0.08);   // throttle pushes him back, brakes throw him forward
    const sitUp = dirt ? 0 : 0.12 * (1 - R.thr) * (1 - THREE.MathUtils.smoothstep(av, 2, 6));   // sport: sits up when idling along
    R.back += ((b.pitch > 0 ? b.pitch * 0.85 * (1 - (R.wh || 0)) : b.pitch * 0.7) + surge + 0.32 * (R.foot || 0) + sitUp - R.back) * k;
    R.back = THREE.MathUtils.clamp(R.back, -0.18, 0.25);
    R.look += ((b.steer || 0) - R.look) * k;                              // look where you're going
    const stopped = av < 0.7 && !input.thr;
    R.foot += ((stopped ? 1 : 0) - R.foot) * (1 - Math.exp(-(stopped ? 5 : 10) * dt));   // foot down at a standstill
    if (dirt) {
      // MOTOCROSS POSES (dirt only), each smoothed:
      // legOut: inside leg kicked forward/out in turns at ~3-60 km/h, or in a rear-brake slide
      const st = Math.abs(input.st || 0), slid = Math.abs(b.beta || 0) > 0.12;
      // Leg out like real riders: only for a SUSTAINED, TIGHT turn, not for every steer. The steer must be held
      // hard (> 0.75) for > 0.35 s at ~12-40 km/h with the bike actually leaned / turning tightly. Quick
      // corrections, lane changes, gentle bends, crawling (< ~10 km/h) and > ~45 km/h keep the feet on the
      // pegs. Dropping the steer below 0.5 brings the foot straight back. A rear-brake slide still allows it.
      if (st > 0.75) R.hardT = (R.hardT || 0) + dt; else if (st < 0.5) R.hardT = 0;
      const loWin = THREE.MathUtils.smoothstep(av, 3.0, 3.6) * (1 - THREE.MathUtils.smoothstep(av, 11.1, 12.5));
      const loTight = Math.max(THREE.MathUtils.smoothstep(Math.abs(b.roll || 0), 0.12, 0.2), THREE.MathUtils.smoothstep(Math.abs(b.w || 0), 0.5, 0.8));
      // HYSTERESIS (it flapped 0.99 -> 0.08 -> 0.6 -> 1 within a second): separate on / off thresholds, a minimum
      // time out once kicked out, and a pause before it can come out again
      R.loT0 = (R.loT0 || 0) + dt;
      const kmhNow = av * 3.6;
      if (!R.loOn) {
        const onOk = (R.hardT || 0) > 0.35 && st > 0.75 && kmhNow > 12 && kmhNow < 38 && loTight > 0.5;
        if ((onOk || slid) && R.loT0 > 0.5 && !(b.air && (b.airT || 0) > 0.12)) { R.loOn = true; R.loT0 = 0; }
      } else {
        const offNow = st < 0.45 || kmhNow < 9 || kmhNow > 45 || (b.air && (b.airT || 0) > 0.12);
        if (offNow && !slid && R.loT0 > 0.6) { R.loOn = false; R.loT0 = 0; }
      }
      void loWin;
      const loT = R.loOn ? 1 : 0;
      R.legOut = (R.legOut || 0) + (loT - (R.legOut || 0)) * (1 - Math.exp(-(loT > (R.legOut || 0) ? 9 : 6) * dt));   // ~0.25 s in, ~0.4 s out
      if (st > 0.3) R.loSide = Math.sign(input.st);                  // inside of the turn (was the outside); kept while the leg retracts
      // stand (attack position): fast straights, bumps / kerbs, airborne
      // bump = the GROUND under the wheels steps up fast (kerb, rock), not the soft suspension moving under load
      // a real hit = the ground under the front wheel rises >= 6 cm within ~0.15 s (kerb, rock) or real air time;
      // cobbles and the soft fork moving under load don't count
      const gF = b.S ? b.S.yF : 0, dyF = gF - (R.prevGF ?? gF); R.prevGF = gF;
      R.rise = (R.rise || 0) * Math.exp(-dt / 0.15) + Math.max(0, dyF);
      const realAir = b.air && (b.airT || 0) > 0.12;
      if ((R.rise > 0.06 && av > 4) || realAir) R.bumpT = 0.45; else R.bumpT = Math.max(0, (R.bumpT || 0) - dt);
      // stand on the pegs ONLY for a real bump / kerb / air (Diogo: never just because of speed)
      const stT = (R.bumpT > 0 ? 1 : 0) * (1 - (R.legOut || 0)) * (1 - (R.foot || 0)) * THREE.MathUtils.smoothstep(av, 1.5, 3.5) * (b.crash > 0 ? 0 : 1);
      R.stand = (R.stand || 0) + (stT - (R.stand || 0)) * (1 - Math.exp(-(stT > (R.stand || 0) ? 6 : 3) * dt));
      // landing: knees soak the hit, then recover
      if (R.wasAir && !b.air) R.land = 1; R.wasAir = !!b.air;
      R.land = (R.land || 0) * Math.exp(-5 * dt);
      // ---- SECONDARY MOTION (from riding footage): the body is a mass on springs, not a statue ----
      // body lag: riders lean INTO the throttle (upper body connected to the throttle) and their weight goes
      // back under braking; a spring-damper with a little overshoot so it rocks and settles
      const aT = THREE.MathUtils.clamp((b.accel || 0) / 9, -1, 1);
      R.mLag = spring(RS.mLag ||= { v: 0, x: 0 }, aT, dt, 7, 0.55);
      // arms soak the fork: as the front dives the elbows bend and the chest drops toward the bars;
      // legs soak the shock
      const cF = THREE.MathUtils.clamp((b.compF || 0) / 0.2, -0.5, 1.2), cR = THREE.MathUtils.clamp((b.compR || 0) / 0.2, -0.5, 1.2);
      R.mArm = spring(RS.mArm ||= { v: 0, x: 0 }, cF, dt, 11, 0.6);
      R.mLeg = spring(RS.mLeg ||= { v: 0, x: 0 }, cR, dt, 11, 0.6);
      // steering: the outside elbow comes up
      R.mElb = (R.mElb || 0) + (THREE.MathUtils.clamp(Math.abs(input.st || 0), 0, 1) * THREE.MathUtils.smoothstep(av, 1, 6) - (R.mElb || 0)) * (1 - Math.exp(-8 * dt));
      R.mSide = input.st ? Math.sign(input.st) : (R.mSide || 1);
      R.mT = (R.mT || 0) + dt;                                                // breathing clock
    }
    R.bob += dt * (8 + (b.rpm || 0) / 600);
    const vRev = b.speed();
    // the glance back only on a real reverse (backing up for 0.6 s): S held a moment past the stop creeps the bike
    // back and the head snapped over the left shoulder every time you braked
    R.revT = vRev < -0.3 ? (R.revT || 0) + dt : 0;
    R.rev = (R.rev || 0) + ((R.revT > 0.6 ? 1 : 0) - (R.rev || 0)) * (1 - Math.exp(-6 * dt));
    R.revPh = (R.revPh || 0) + Math.min(0, vRev) * dt / 0.32 * Math.PI;
    const q = new THREE.Quaternion(); b.seat.getWorldQuaternion(q);
    const up = new THREE.Vector3(0, 1, 0).applyQuaternion(q), fw = new THREE.Vector3(0, 0, 1).applyQuaternion(q), side = new THREE.Vector3(1, 0, 0).applyQuaternion(q);
    const fold = this._fold || 1, lSide = this._lSide || 1;
    const spineLow = K.bone('Bip01_Spine'), spine = K.bone('Bip01_Spine1'), neck = K.bone('Bip01_Neck'), head = K.bone('Bip01_Head');
    const vib = Math.sin(R.bob) * 0.006 * (0.3 + (b.rpm || 0) / 11500);  // engine vibration through the body
    // hips slide off the seat toward the inside of the corner
    const inSide = -Math.sign(b.roll || 0);                                // +1 = bike's +x side is the inside
    const rootB = K.bone('Bip01');
    if (rootB && R.rev > 0.01) {
      // reversing: both feet flat on the road beside the bike with the knees bent. Drop the hips only as much as
      // the legs need to reach (tall dirt seat a few cm, the sport bike ~0), so no leg is ever locked / on tiptoe.
      const th = K.bone('Bip01_L_Thigh'), ca = K.bone('Bip01_L_Calf'), fo = K.bone('Bip01_L_Foot');
      let drop = 0.01;
      if (th && ca && fo) {
        const legLen = K.W(th).distanceTo(K.W(ca)) + K.W(ca).distanceTo(K.W(fo));
        const dy = K.W(th).y - ((b.root.position.y + (b.groundOff || 0)) + 0.087), lat = 0.08;
        // never below the seat: the pelvis anchor sits ~9 cm over the seat SURFACE, so at most ~3 cm of foam
        // squash (the tall dirt seat used to sink him into the seat; there the feet go to the balls instead)
        drop = THREE.MathUtils.clamp(Math.hypot(dy, lat + 0.1, 0.08) - legLen * 0.9, 0.01, dirt ? 0.03 : 0.06);   // knees ~145-150 deg (both bikes reverse like the dirt bike: Diogo liked it); sport seat sits lower over its foam
      }
      // dirt: tall seat, at most ~3 cm; sport: straddling at the FRONT of the seat, hips just low enough for both
      // soles to reach the road with the knees ~145-150 deg (the 'stand up' version left the legs hanging
      // locked in the air with the torso bowed 90 deg over the tank)
      const wp1 = K.W(rootB).addScaledVector(up, -drop * Math.min(1, R.rev * 2));
      // sport: scoot forward toward the tank so the low, far clip-ons are in reach with the torso UP (otherwise the
      // reach fold laid him flat over the tank, looking like he was standing bent over the bike)
      if (!dirt) wp1.addScaledVector(fw, 0.2 * Math.min(1, R.rev * 2));
      rootB.position.copy(rootB.parent.worldToLocal(wp1)); rootB.updateMatrixWorld(true);
    }
    const whS = dirt ? 0 : R.wh;   // sport: wheelie = weight over the front; dirt handled below (weight back)
    if (rootB && (R.hug > 0.01 || whS > 0.01)) { const wp2 = K.W(rootB).addScaledVector(up, -0.02 * R.hug - 0.02 * whS).addScaledVector(fw, 0.05 * whS); rootB.position.copy(rootB.parent.worldToLocal(wp2)); rootB.updateMatrixWorld(true); }
    if (rootB && R.foot > 0.01) { const wp3 = K.W(rootB).addScaledVector(side, lSide * (dirt ? 0.07 : 0.06) * R.foot * (1 - R.rev)).addScaledVector(up, -(dirt ? 0.04 : 0.015) * R.foot * (1 - R.rev)); /* backside slides off onto the planted foot */ rootB.position.copy(rootB.parent.worldToLocal(wp3)); rootB.updateMatrixWorld(true); }
    if (rootB && R.foot > 0.01 && R.rev < 0.5) {
      // ...and only as low as the planted leg needs to put the foot FLAT on the road with the knee a little bent
      const th = K.bone('Bip01_L_Thigh'), ca = K.bone('Bip01_L_Calf'), fo = K.bone('Bip01_L_Foot');
      if (th && ca && fo) {
        const legLen = K.W(th).distanceTo(K.W(ca)) + K.W(ca).distanceTo(K.W(fo));
        const need = Math.hypot(K.W(th).y - ((b.root.position.y + (b.groundOff || 0)) + 0.087), 0.1, 0.14) - legLen * 0.93;
        // never INTO the seat (it sank 16 cm on the sport bike): at most ~3-5 cm; the bike tips further onto the foot instead
        const drop = THREE.MathUtils.clamp(need, 0, dirt ? 0.03 : 0.05) * R.foot * (1 - R.rev);
        if (drop > 0.002) { const wp4 = K.W(rootB).addScaledVector(up, -drop); rootB.position.copy(rootB.parent.worldToLocal(wp4)); rootB.updateMatrixWorld(true); }
      }
    }
    // burnout: half standing, weight forward over the bars so the rear is light and spins (docs §2: 'stand up / bum
    // off the seat to unload the rear')
    if (rootB && (R.burn || 0) > 0.01) { const wpb = K.W(rootB).addScaledVector(up, 0.07 * R.burn).addScaledVector(fw, 0.07 * R.burn); rootB.position.copy(rootB.parent.worldToLocal(wpb)); rootB.updateMatrixWorld(true); }
    // dirt seated: in the POCKET of the seat, forward by the tank (he sat far back over the rear fender)
    if (dirt && rootB) { const pk = (1 - (R.stand || 0)) * (1 - (R.foot || 0)) * (1 - (R.rev || 0)) * (1 - (R.wh || 0)) * THREE.MathUtils.smoothstep(av, 0.5, 2.5); if (pk > 0.01) { const wpp = K.W(rootB).addScaledVector(fw, 0.09 * pk); rootB.position.copy(rootB.parent.worldToLocal(wpp)); rootB.updateMatrixWorld(true); } }
    if (rootB && R.hold > 0.01) {
      const off = side.clone().multiplyScalar(-inSide * 0.22 * R.hold * turnAmt).addScaledVector(up, -0.05 * R.hold);   // ~22 cm off the seat (research: ~25)
      const wp0 = K.W(rootB).add(off); rootB.position.copy(rootB.parent.worldToLocal(wp0)); rootB.updateMatrixWorld(true);
    }
    // tucked, the hips slide back a little on the seat and drop (racers sit back, chest on the tank)
    if (!dirt && rootB && R.tuck > 0.01) { const w = K.W(rootB).addScaledVector(fw, -0.05 * R.tuck).addScaledVector(up, -0.015 * R.tuck); rootB.position.copy(rootB.parent.worldToLocal(w)); rootB.updateMatrixWorld(true); }
    // the helmet view (first person, cockpit.ts): he sits back on the seat (and up straighter, below), the eyes behind
    // the bars instead of over them. On the dirt bike the grips were right under the eyes (69 deg below them standing,
    // 84 on the gas) and the view had only the fender (the user, 5 Dec: "i want to see the bike"). Nothing of him is in
    // that view but his arms.
    R.fp = (R.fp || 0) + ((firstPerson.helmet ? 1 : 0) - (R.fp || 0)) * (1 - Math.exp(-6 * dt));
    if (rootB && R.fp > 0.01) { const w = K.W(rootB).addScaledVector(fw, -firstPerson.back * R.fp); rootB.position.copy(rootB.parent.worldToLocal(w)); rootB.updateMatrixWorld(true); }
    if (dirt && rootB) {
      const sd = R.stand || 0, lo = R.legOut || 0, wh = R.wh || 0, ld = R.land || 0;
      const brkW = THREE.MathUtils.clamp(-(b.accel || 0) / 12, 0, 1) * sd;   // braking while standing: hips back and down
      // attack position: hips ~22 cm up, over the pegs; leg out: slide into the seat pocket by the tank
      const ml = R.mLag || 0, mg = Math.max(0, R.mLeg || 0);   // legs only soak COMPRESSION (an extending shock under braking must not lift the hips)
      const wpd = K.W(rootB).addScaledVector(up, 0.19 * sd - 0.07 * brkW - 0.06 * ld - 0.01 * lo - 0.035 * mg * (0.4 + 0.6 * sd)).addScaledVector(fw, 0.1 * sd - 0.09 * brkW + 0.06 * lo - 0.08 * wh + 0.025 * ml);
      rootB.position.copy(rootB.parent.worldToLocal(wpd)); rootB.updateMatrixWorld(true);
    }
    if (spineLow) { K.rotW(spineLow, fw, R.hang); K.rotW(spineLow, up, R.bar * 0.45 + inSide * 0.12 * R.hold * turnAmt); }
    if (spineLow) K.rotW(spineLow, side, fold * (0.12 * R.hold * turnAmt + 0.15 * (R.hug || 0) + 0.24 * (whS || 0)));     // chest down to the tank / apex
    const sp2 = K.bone('Bip01_Spine2'); if (sp2) K.rotW(sp2, fw, (R.chest - R.hang) * 1.0 + R.hang * 0.2);
    // a knock into a wall: the upper body lurches forward over the bars and back (~0.4 s, GTA's front shunt)
    const lurch = b._bumpT > 0 ? (b.bumpK || 0) * Math.sin(Math.PI * (1 - b._bumpT / 0.4)) : 0;
    // full tuck (Diogo 5 Dec: looked unrealistic, ~45 deg upright with the head over the screen): chest down to the tank
    if (spineLow) K.rotW(spineLow, side, fold * (0.85 * (dirt ? 0 : R.tuck) + 0.22 * (R.burn || 0) - R.back * 0.7 + 0.6 * lurch + (dirt ? 0.04 + 0.03 * R.thr * (1 - (R.wh || 0)) : 0)));   // tuck: chest to the tank; dirt: relaxed upright stance
    if (spine) K.rotW(spine, side, fold * (0.28 * (dirt ? 0 : R.tuck) - R.back * 0.3 + vib));
    // the folds above ADD UP (tuck + hug + hang-off + wheelie + braking): at speed they put the chest through the tank
    // and the head under the screen (Diogo 5 Dec screenshot). Cap the torso (spine base -> neck) at a real racing
    // tuck: back ~20 deg above horizontal, chest on the tank, not below it.
    let torsoBack = 0;
    if (!dirt && spineLow && neck) {
      const tv = K.W(neck).sub(K.W(spineLow)).normalize();
      const ang = Math.atan2(tv.dot(fw), tv.dot(up));                     // 0 = upright, pi/2 = flat along the tank
      const maxA = THREE.MathUtils.degToRad(70);
      if (ang > maxA) { torsoBack = ang - maxA; K.rotW(spineLow, side, -fold * torsoBack); }
    }
    if (dirt && spineLow) {
      // attack position: chest forward, head over the bars; wheelie: lean back; landing: fold forward
      K.rotW(spineLow, side, fold * (0.55 * (R.stand || 0) - 0.04 * (R.legOut || 0) - 0.2 * (R.wh || 0) + 0.18 * (R.land || 0)));
      if (head) K.rotW(head, side, -fold * (0.36 * (R.stand || 0) + 0.05 * (R.legOut || 0) + 0.1 * R.thr));   // chin up, eyes on the track
      // secondary motion: lean into the throttle / back under brakes, chest drops as the arms soak the fork dive,
      // breathing at a stop; the head counter-rotates so the gaze stays level while the bike pitches and rolls
      const breath = Math.sin((R.mT || 0) * 1.7) * 0.012 * (R.foot || 0);
      K.rotW(spineLow, side, fold * (0.09 * (R.mLag || 0) + 0.07 * (R.mArm || 0) + breath));
      if (head) {
        // undo the torso's extra fold (chin up) and the bike's pitch (nose-up bike -> chin down) so the gaze stays level;
        // roll is already handled: the dirt torso counter-leans to vertical
        K.rotW(head, side, -fold * (0.09 * (R.mLag || 0) + 0.07 * (R.mArm || 0)) + fold * (0.7 * (b.pitch || 0) + 0.5 * (b.terrainPitch || 0)));
        K.rotW(head, up, 0.35 * (R.look || 0));                                  // looks through the turn
      }
    }
    // the helmet view: the torso at most firstPerson.sit degrees forward of upright (against the world's vertical, so
    // a wheelie keeps its look): the attack fold, the tuck and the hug lean the eyes out over the bars. Measured in the
    // bike's own fore-and-aft plane: against the plain vertical, a corner's lean read as a fold (at 45 deg it took a
    // 40 deg torso for 63, past 90 at full lean) and the cap threw him back onto the tail, the head into the bike
    // (the user, 5 Dec).
    if (R.fp > 0.01 && spineLow && neck) {
      const s = side.clone().normalize(), tv = K.W(neck).sub(K.W(spineLow));
      tv.addScaledVector(s, -tv.dot(s));
      const u = new THREE.Vector3(0, 1, 0).addScaledVector(s, -s.y).normalize();
      const f = fw.clone().addScaledVector(s, -fw.dot(s)); f.addScaledVector(u, -f.dot(u)).normalize();
      const over = Math.atan2(tv.dot(f), tv.dot(u)) - THREE.MathUtils.degToRad(firstPerson.sit);
      if (over > 0) K.rotW(spineLow, side, -fold * over * R.fp);
    }
    // Where he looks: the mouse look, plus a glance over the shoulder (~43 deg, head + neck) when paddling
    // backwards, on the side the view is turned to (straight back = his left). One total, capped at ~85 deg either
    // way (the glance used to stack on top of a left mouse look). The neck takes a third of it, the head the rest,
    // and the clavicles (children of the neck in this skeleton) are turned back so the torso and shoulders stay
    // square on the bars (twisted with the neck they dragged the hands off the grips and the reach fold laid him
    // flat on the tank).
    const lookSgn = Math.abs(R.headYaw) > 0.05 ? Math.sign(R.headYaw) : 1;
    const lookYaw = THREE.MathUtils.clamp(R.headYaw + lookSgn * 0.75 * R.rev, -1.48, 1.48);
    if (neck) {
      K.rotW(neck, up, lookYaw * 0.33);
      for (const s of ['L', 'R']) { const c = K.bone('Bip01_' + s + '_Clavicle'); if (c && c.parent === neck) K.rotW(c, up, -lookYaw * 0.33); }
    }
    if (spineLow && R.rev > 0.01) K.rotW(spineLow, side, -fold * -0.12 * R.rev);   // a little forward, like walking a bike back   // sport: torso ~35 deg forward (not folded on the tank); dirt: a little forward
    if (spineLow && R.rev > 0.01) K.rotW(spineLow, fw, 0.05 * Math.sin(R.revPh || 0) * R.rev);   // dirt reverse: body sways with the steps   // sits up to look behind; sport: torso up, standing (the reach fold then leans him just enough to keep the bars)
    if (head) {
      K.rotW(head, side, -fold * ((1.0 * R.tuck - R.back) * 0.85 + 0.15 * (R.hug || 0) + 0.2 * (R.wh || 0) + 0.2 * (R.burn || 0)));   // eyes up the road when tucked
      if (torsoBack) K.rotW(head, side, fold * torsoBack);   // the tilt above assumed the uncapped fold: give back what the cap lifted
      K.rotW(head, up, R.look * (0.35 + 0.25 * (R.hold || 0)) * (1 - R.rev) + lookYaw * 0.67);   // looks into the turn / at the apex
      K.rotW(head, fw, -R.hang * 0.75 - (R.headF - R.hang) * 0.5);       // eyes level-ish, settles last
    }
    // hands stay on the grips; right wrist rolls the throttle
    const gL = lSide > 0 ? b.gripL : b.gripR, gR = lSide > 0 ? b.gripR : b.gripL;
    // Sport reverse: the low, far clip-ons are out of reach for this short-armed character sitting UP, so the
    // reach fold laid him flat over the tank. While walking it back, the arms get ~10% longer (bone offsets,
    // eased with R.rev) and the torso sits up like on the dirt bike; back to normal as soon as he rides.
    {
      // (also, riding, R.armX: the grips still out of reach after the reach below, last frame)
      const k = dirt ? 0 : Math.max(R.rev || 0, R.armX || 0);
      for (const n of ['L', 'R']) {
        for (const [bn, gain] of [['Bip01_' + n + '_Forearm', 0.12], ['Bip01_' + n + '_Hand', 0.08]]) {
          const bo = K.bone(bn); if (!bo) continue;
          bo.userData.p0 ||= bo.position.clone();
          bo.position.copy(bo.userData.p0).multiplyScalar(1 + gain * k);
        }
      }
      if (k > 0.01 && spineLow) K.rotW(spineLow, side, -fold * 0.35 * (R.rev || 0));   // sit up before the reach check
      if (k > 0.01) this.player.updateMatrixWorld(true);
    }
    // REACH: every frame, after all the body moves above (stand, leg out, foot down, wheelie...), fold the upper
    // body forward just enough that both grips are within ~95% of arm length, so the hands always close on
    // the grips (a shorter-armed character or a taller bike used to leave them hanging short).
    {
      const sL = K.bone('Bip01_L_UpperArm'), fL = K.bone('Bip01_L_Forearm'), hL = K.bone('Bip01_L_Hand'), sR = K.bone('Bip01_R_UpperArm');
      if (sL && fL && hL && sR && spineLow) {
        const arm = K.W(sL).distanceTo(K.W(fL)) + K.W(fL).distanceTo(K.W(hL));
        // measured to where the WRIST goes (5 cm behind, 4.5 cm above the grip: the IK target below), not the grip
        const wr = (g) => (dirt ? K.W(g).addScaledVector(fw, -0.05).addScaledVector(up, 0.045) : K.W(g));   // sport: unchanged (its tuned tuck)
        const dL = () => K.W(sL).distanceTo(wr(gL)), dR = () => K.W(sR).distanceTo(wr(gR));
        // One grip far and the other close (bars at full lock on a leaned bike: the inside grip low and far, the
        // outside one high and near): folding forward to reach the far one pushed the near shoulder down ONTO its
        // grip, the arm folded flat and he hunched over the bars (Diogo 5 Dec screenshot). A rider tilts toward the
        // far grip instead: sideways first (up to ~26 deg), forward only while both are far. Each shoulder is kept
        // >= ~44% of the arm from its grip (riding straight: ~45-50%). The head takes the tilt back (eyes level).
        // the tilt stops at the balance point (the tighter arm stops gaining room), else it overshot and crushed the
        // other arm
        // Sport: the fold stops with the chest on the tank (torso ~78 deg off the bike's up). In a corner the inside
        // grip goes low and far, and folding on to it put his head below the seat, inside the tank (the user, 5 Dec:
        // "the head is sinking inside the bike when leaning"): past the tank he slides forward on the seat instead
        // (up to 18 cm), and only then do the arms give (a few % longer, R.armX, next frame).
        const torsoA = () => { const tv = K.W(neck).sub(K.W(spineLow)); return Math.atan2(tv.dot(fw), tv.dot(up)); };
        let tilt = 0, dirT = 0, tiltDone = false, slid = 0;
        for (let k = 0; k < 40; k++) {
          const l = dL(), r = dR(), hi = Math.max(l, r), lo = Math.min(l, r);
          const tooFar = hi > arm * (dirt ? 0.97 : 0.95), tooNear = dirt && lo < arm * 0.44;
          if (!tooFar && !tooNear) break;
          if (tooNear && !tiltDone && Math.abs(tilt) < 0.45) {
            if (!dirT) { K.rotW(spineLow, fw, 0.02); dirT = Math.min(dL(), dR()) > lo ? 1 : -1; K.rotW(spineLow, fw, -0.02); }
            K.rotW(spineLow, fw, 0.02 * dirT);
            if (Math.min(dL(), dR()) <= lo) { K.rotW(spineLow, fw, -0.02 * dirT); tiltDone = true; } else tilt += 0.02 * dirT;
          } else if (tooFar && !dirt && neck && rootB && torsoA() > 1.36) {
            if (slid >= 0.18) break;
            const w = K.W(rootB).addScaledVector(fw, 0.015); rootB.position.copy(rootB.parent.worldToLocal(w)); rootB.updateMatrixWorld(true);
            slid += 0.015;
          } else if (tooFar) { K.rotW(spineLow, side, 0.03 * fold); if (head) K.rotW(head, side, -0.022 * fold); }
          else break;
        }
        if (head && tilt) K.rotW(head, fw, -tilt);
        if (!dirt) {
          const arm0 = arm / (1 + 0.1 * (R.armX || 0)), short = Math.max(dL(), dR()) / (arm0 * 0.95) - 1;
          R.armX = (R.armX || 0) + (THREE.MathUtils.clamp(short / 0.1, 0, 1) - (R.armX || 0)) * (1 - Math.exp(-8 * dt));
        }
      }
    }
    // Sport: the helmet never inside the bike. Over the tank and under the screen the head keeps ~17 cm over the seat
    // (the tank's top, plus the helmet) unless it's out to the side of it; when it isn't, he slides: sideways off the
    // seat (to the side his head is on) when that's the shorter way out, else up.
    if (!dirt && head && rootB) {
      const hv = K.W(head).sub(b.seat.getWorldPosition(new THREE.Vector3()));
      const lat = hv.dot(side), clear = 0.17 - hv.dot(up), room = 0.3 - Math.abs(lat), f = hv.dot(fw);
      if (f > -0.1 && f < 0.8 && clear > 0 && room > 0) {
        const w = K.W(rootB);
        if (room < clear) w.addScaledVector(side, (Math.sign(lat) || inSide || 1) * room); else w.addScaledVector(up, clear);
        rootB.position.copy(rootB.parent.worldToLocal(w)); rootB.updateMatrixWorld(true);
      }
    }
    const out = (s) => side.clone().multiplyScalar(s);
    const elbow = dirt
      ? (s) => { const o = s === -(R.mSide || 1) ? R.mElb || 0 : 0;   // OUTSIDE elbow rises in a turn; elbows bend out/down as the fork dives
          return fw.clone().multiplyScalar(-0.45).addScaledVector(up, -0.12 + 0.15 * o - 0.2 * (R.mArm || 0)).add(out(s * (0.85 + 0.1 * o))); }   // motocross: ELBOWS UP and out, about level with the bars (they hung down)
      : (s) => up.clone().multiplyScalar(-1).sub(fw.clone().multiplyScalar(0.35)).add(out(s * 0.12));   // elbows tucked in, pointing down at the tank
    // The IK end bone is the WRIST: put it ~5 cm behind and ~4.5 cm above the grip so the PALM closes over the
    // bar from above ("doorknob" grip, knuckles forward-down), then aim the knuckles over the far side of the bar.
    // Throttle: the right hand rolls back AROUND the bar (wrist drops, knuckles come up), ~35 deg at full gas.
    const roll = (v, a) => v.clone().multiplyScalar(Math.cos(a)).add(side.clone().cross(v).multiplyScalar(Math.sin(a))).addScaledVector(side, side.dot(v) * (1 - Math.cos(a)));
    // Sport: the grip point is the rubber's axis (bike.js), and the bar sits under the knuckles, ~3 cm below the
    // wrist-knuckle line (palm + rubber radius), where the fixed finger curl closes round it: forearm line ~25 deg
    // down, wrist 6.7 cm behind and 6.4 cm above the axis, knuckles 2 cm ahead and 2.4 cm above. (Its old grip point
    // floated 2 cm over and 3.8 cm ahead of the bar; the wrist dropped to 1.5 cm to make up for it put the bar
    // under the heel of the hand and the fingers round the lever: "not grabbing handles well", the user 5 Dec.)
    const wristRel = dirt ? fw.clone().multiplyScalar(-0.05).addScaledVector(up, 0.045) : fw.clone().multiplyScalar(-0.067).addScaledVector(up, 0.064);
    const knRel = dirt ? fw.clone().multiplyScalar(0.045) : fw.clone().multiplyScalar(0.02).addScaledVector(up, 0.024);
    const thA = -0.6 * R.thr;
    // Sport: then each fist is rolled about its wrist->knuckle line until its index side points inboard along the
    // clip-on (to the grip's .userData.inner, bike.js): the palm down over the bar, the fingers round its front, the
    // back of the hand up at the eyes. The aims leave that roll free, and the arm's path left both fists 61-71 deg
    // round, as if on an upright pole: the palms to the side and the bar across them the wrong way (the user, 5 Dec:
    // "superbike still doesnt grab handles"). Half goes to the forearm (about its own line: the wrist stays put), the
    // rest to the hand, so neither the elbow's skin nor the wrist's twists far. Eased in after the get-on (R.gk).
    R.gk = (R.gk || 0) + (1 - (R.gk || 0)) * (1 - Math.exp(-10 * dt));
    const rollOff = (hb, kn, f1, f4, gp, gin) => {
      const d = K.W(kn).sub(K.W(hb)).normalize();
      const want = K.W(gin).sub(gp), cur = K.W(f1).sub(K.W(f4));
      want.addScaledVector(d, -want.dot(d)); cur.addScaledVector(d, -cur.dot(d));
      if (want.lengthSq() < 1e-8 || cur.lengthSq() < 1e-8) return { d, a: 0 };
      want.normalize(); cur.normalize();
      return { d, a: Math.atan2(d.dot(new THREE.Vector3().crossVectors(cur, want)), cur.dot(want)) };
    };
    const handTo = (n, g, a) => {
      const gp = K.W(g);
      if (!dirt && g.userData.inner) gp.lerp(K.W(g.userData.inner), 0.35);
      const knT = gp.clone().add(roll(knRel, a));
      const fa = K.bone('Bip01_' + n + '_Forearm'), hb = K.bone('Bip01_' + n + '_Hand'), kn = K.bone('Bip01_' + n + '_Finger2');
      K.ik(K.bone('Bip01_' + n + '_UpperArm'), fa, hb, gp.clone().add(roll(wristRel, a)), elbow(n === 'L' ? lSide : -lSide));
      if (hb && kn) K.aim(hb, kn, knT);
      const f1 = K.bone('Bip01_' + n + '_Finger1'), f4 = K.bone('Bip01_' + n + '_Finger4'), gin = g.userData.inner;
      if (dirt || !fa || !hb || !kn || !f1 || !f4 || !gin) return;
      K.rotW(fa, K.W(hb).sub(K.W(fa)).normalize(), rollOff(hb, kn, f1, f4, gp, gin).a * 0.5 * R.gk);
      K.aim(hb, kn, knT);
      const r = rollOff(hb, kn, f1, f4, gp, gin);
      K.rotW(hb, r.d, r.a * R.gk);
    };
    handTo('L', gL, 0); handTo('R', gR, thA);
    // throttle: the right wrist visibly rolls back on the twist grip as you accelerate (~35 deg at full throttle)
    // legs: feet on the pegs, inside knee pushed out in corners, left toe flicks the lever on each shift,
    // and at a standstill the left foot goes down and the bike rests on it
    b.standLean = -lSide * (dirt ? 0.2 : 0.2) * R.foot * (1 - R.rev);   // dirt: ~11.5 deg onto the planted foot so it reaches the road flat   // dirt: tall seat, tipped further onto a tiptoe   // reversing: bike tilted onto the paddling foot                                // bike rests ~14 deg onto the planted foot
    const inside = Math.sign(b.roll || 0) ? Math.sign(b.roll) : 1;                               // +side = the bike's +x side
    const kneeOut = dirt ? 0 : 0.45 * THREE.MathUtils.smoothstep(Math.abs(b.roll || 0), 0.48, 0.64) * THREE.MathUtils.smoothstep(av, 12, 20) + (R.hold || 0) * 0.18;   // knee out: real lean AND real speed, without clipping the road
    const legHint = dirt
      ? (s) => fw.clone().add(up).add(out(s * (0.08 + 0.12 * (R.stand || 0))))   // motocross: knees squeeze the shrouds
      : (s) => fw.clone().add(up).add(out(s * (0.1 + (Math.sign(s) === inside ? kneeOut * 1.4 : 0))));   // knees forward and in toward the tank
    // Feet: the IK end bone is the ANKLE; the ball of the foot (Toe0 joint, ~3 cm above the sole) goes on top of
    // the peg, so the ankle sits behind and above it along the foot. Seated the toe is a bit below the ankle; on
    // the pegs standing the heels drop (foot nearer level).
    const fA = K.bone('Bip01_L_Foot'), fT = K.bone('Bip01_L_Toe0');
    const footLen = fA && fT ? K.W(fA).distanceTo(K.W(fT)) : 0.17;
    const toeDrop = dirt ? THREE.MathUtils.lerp(0.90, 0.06, R.stand || 0) : 0.90;   // toes pointed down like a real rider
    const fdir = fw.clone().multiplyScalar(Math.cos(toeDrop)).addScaledVector(up, -Math.sin(toeDrop));
    // ball of the foot = 65% of the way ankle -> toe joint; it sits just above the peg centre
    // toes point straight forward, heels / inner ankles hug the frame
    const fdirFor = (s) => fdir.clone().addScaledVector(side, -s * 0.03).normalize();   // toes straight ahead (a hair in)
    const fdL = fdirFor(lSide), fdR = fdirFor(-lSide);
    const toeL = K.W(lSide > 0 ? b.pegL : b.pegR).addScaledVector(up, 0.02).addScaledVector(fdL, 0.35 * footLen).addScaledVector(side, lSide * 0.035);
    const toeR = K.W(lSide > 0 ? b.pegR : b.pegL).addScaledVector(up, 0.02).addScaledVector(fdR, 0.35 * footLen).addScaledVector(side, -lSide * 0.035);
    toeL.addScaledVector(up, R.shiftFoot * 0.07).addScaledVector(fw, R.shiftFoot * 0.04);
    // the boot stands ON the peg, ~3.5 cm out from its root (Diogo 4 Dec: feet looked wrong: pulled 1.5 cm IN to 'hug the
    // frame', the boots sank into the fairing / engine cases and no foot showed on the pegs)
    const pegL = toeL.clone().addScaledVector(fdL, -footLen), pegR = toeR.clone().addScaledVector(fdR, -footLen);
    // dirt: slow tight turn -> inside foot comes off the peg, forward and out (motocross 'foot out')
    if (dirt && (R.legOut || 0) > 0.01) {
      // leg out: inside foot kicked forward ~0.4 m and out ~0.25 m, sole skimming ~8-14 cm above the dirt
      const lo = R.legOut, ins = R.loSide || inside;
      const insidePeg = (ins > 0) === (lSide > 0) ? pegL : pegR;
      const fwFlat = new THREE.Vector3(Math.sin(b.h), 0, Math.cos(b.h)), sideFlat = new THREE.Vector3(Math.cos(b.h), 0, -Math.sin(b.h)).multiplyScalar(ins);
      const tgt = b.root.position.clone().addScaledVector(fwFlat, 0.42).addScaledVector(sideFlat, 0.58);   // clearly out to the side, well clear of the front wheel
      tgt.y = (b.root.position.y + (b.groundOff || 0)) + 0.14;
      {
        // never a straight 'pencil leg': keep the target within ~84% of the leg's length from the hip (knee
        // ~125-135 deg); pull it back along the hip->target line, keeping it low
        const thN = (ins > 0) === (lSide > 0) ? 'Bip01_L_Thigh' : 'Bip01_R_Thigh', caN = thN.replace('Thigh', 'Calf'), foN = thN.replace('Thigh', 'Foot');
        const th = K.bone(thN), ca = K.bone(caN), fo = K.bone(foN);
        if (th && ca && fo) {
          const legLen = K.W(th).distanceTo(K.W(ca)) + K.W(ca).distanceTo(K.W(fo)), hp = K.W(th);
          const d = tgt.distanceTo(hp), maxD = legLen * 0.9;
          if (d > maxD) tgt.sub(hp).multiplyScalar(maxD / d).add(hp);
        }
      }    // ankle ~20 cm up: sole ~11 cm off the ground; knee stays bent (hint below)   // a HINGE (knee ~125 deg, high by the shroud), not a straight 'pencil leg'; sole ~20 cm up with this leg length                                                                  // ankle ~15 cm up: sole ~6 cm off the dirt
      insidePeg.lerp(tgt, lo);
    }
    if (R.foot > 0.02) {
      // plant point on the actual ground beside the bike (horizontal offset, not along the tilted bike axis)
      const flatSide = new THREE.Vector3(1, 0, 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), b.h).multiplyScalar(lSide);
      const fwFlat0 = new THREE.Vector3(Math.sin(b.h), 0, Math.cos(b.h)); const ground = K.W(K.bone('Bip01_L_Thigh')).addScaledVector(fwFlat0, 0.1); { const latNow = ground.clone().sub(b.root.position).dot(flatSide); ground.addScaledVector(flatSide, 0.27 - latNow); }   /* foot ~27 cm out from the centreline, not splayed like a kickstand */ ground.y = (b.root.position.y + (b.groundOff || 0)) + 0.087;   // ankle height: sole flat on the road (dirt too: no tiptoe)   // under his own hip, a touch out and forward: knee bends   // ankle height: the sole is on the road
      pegL.lerp(ground, R.foot);
    }
    if (R.rev > 0.02) {
      // Reversing = walking the bike back while seated. A planted foot stays FIXED on the road (it pushes, so
      // relative to the bike it drifts forward as the bike rolls back); when it gets ~16 cm ahead of the hip it
      // lifts ~6 cm and swings back to plant ~14 cm behind the hip. One foot swings at a time; flat soles.
      const flat = new THREE.Vector3(Math.cos(b.h), 0, -Math.sin(b.h)), fwFlat = new THREE.Vector3(Math.sin(b.h), 0, Math.cos(b.h));
      const hip = K.W(b.seat), gy = (b.root.position.y + (b.groundOff || 0));
      const LAT = dirt ? 0.17 : 0.18, FRONT = 0.14, BACK = -0.13;
      const SWING = THREE.MathUtils.clamp(0.75 * (FRONT - BACK) / Math.max(0.3, Math.abs(vRev)), 0.14, 0.32);   // quicker steps when backing faster
      const RF = (R.rf ||= {});
      const home = (s, along) => hip.clone().addScaledVector(flat, s * LAT).addScaledVector(fwFlat, along).setY(gy);
      const feet = [['L', lSide], ['R', -lSide]];
      for (const [n, s] of feet) {
        let f = RF[n];
        if (!f) f = RF[n] = { p: home(s, n === 'L' ? 0.1 : -0.06), sw: 0, lift: 0 };
        const other = RF[n === 'L' ? 'R' : 'L'];
        if (f.sw > 0) {
          f.sw = Math.max(0, f.sw - dt / SWING); const k = 1 - f.sw;
          f.to = home(s, BACK); f.p.lerpVectors(f.from, f.to, k * k * (3 - 2 * k)); f.lift = Math.sin(Math.PI * k) * 0.06;
        } else {
          f.lift = 0;
          const rel = f.p.clone().sub(hip).dot(fwFlat);
          if ((rel > FRONT && !(other && other.sw > 0) && vRev < -0.05) || rel > FRONT + 0.12) { f.sw = 1; f.from = f.p.clone(); }   // never left trailing
          // keep it beside the bike (it may have turned while backing up)
          const latNow = f.p.clone().sub(hip).dot(flat), want = s * LAT;
          f.p.addScaledVector(flat, (want - latNow) * Math.min(1, dt * 4));
        }
        const tgt = f.p.clone(); tgt.y = gy + 0.087 + f.lift;
        if (dirt) {
          // tall seat: the ankle goes only as low as the leg reaches (knee almost straight); the ball of the foot,
          // not the heel, then meets the road (toe aim below)
          const th = K.bone(n === 'L' ? 'Bip01_L_Thigh' : 'Bip01_R_Thigh'), ca = K.bone(n === 'L' ? 'Bip01_L_Calf' : 'Bip01_R_Calf'), fo = K.bone(n === 'L' ? 'Bip01_L_Foot' : 'Bip01_R_Foot');
          if (th && ca && fo) {
            const legLen = K.W(th).distanceTo(K.W(ca)) + K.W(ca).distanceTo(K.W(fo));
            const hp = K.W(th), dxz = Math.hypot(tgt.x - hp.x, tgt.z - hp.z);
            const lowest = hp.y - Math.sqrt(Math.max(0, (legLen * 0.96) ** 2 - dxz * dxz));
            tgt.y = Math.max(tgt.y, lowest + f.lift);
          }
        }
        (n === 'L' ? pegL : pegR).lerp(tgt, Math.min(1, R.rev * 2.2));
      }
    } else if (R.rf) R.rf = null;
    const loIns = dirt && (R.legOut || 0) > 0.01 ? (((R.loSide || inside) > 0) === (lSide > 0) ? 'L' : 'R') : null;
    const hintFor = (n, s) => (loIns === n ? legHint(s).lerp(up.clone().multiplyScalar(1.4).addScaledVector(fw, 0.2).add(out(s * 0.2)), R.legOut) : legHint(s));
    K.ik(K.bone('Bip01_L_Thigh'), K.bone('Bip01_L_Calf'), K.bone('Bip01_L_Foot'), pegL, hintFor('L', lSide));
    K.ik(K.bone('Bip01_R_Thigh'), K.bone('Bip01_R_Calf'), K.bone('Bip01_R_Foot'), pegR, hintFor('R', -lSide));
    // point each foot: on the pegs the ball sits on the peg top; leg out = toe forward and a little up
    for (const [n, toeT] of [['L', toeL], ['R', toeR]]) {
      const fa = K.bone('Bip01_' + n + '_Foot'), ft = K.bone('Bip01_' + n + '_Toe0'); if (!fa || !ft) continue;
      const planted = n === 'L' ? Math.max(R.foot, R.rev) : R.rev;
      if (loIns === n) { if (R.legOut > 0.3) K.aim(fa, ft, K.W(fa).addScaledVector(new THREE.Vector3(Math.sin(b.h), 0, Math.cos(b.h)), 0.2).addScaledVector(new THREE.Vector3(0, 1, 0), 0.03)); }
      else if (planted < 0.3) { K.aim(fa, ft, toeT); this.levelSole(K, fa, ft, n, up); }
    }
    {
      // planted feet (stop: left; reverse: both): sole flat on the road, toes forward and a touch out. Aim the
      // foot so the toe joint sits ~3 cm up, level with the heel: never on tiptoe, never through the road.
      const gy = (b.root.position.y + (b.groundOff || 0)), fwFlat = new THREE.Vector3(Math.sin(b.h), 0, Math.cos(b.h)), flatS = new THREE.Vector3(Math.cos(b.h), 0, -Math.sin(b.h));
      for (const [n, s, w] of [['L', lSide, Math.max(R.foot * (1 - R.rev), Math.min(1, R.rev * 2.2))], ['R', -lSide, Math.min(1, R.rev * 2.2)]]) {
        if (w < 0.3) continue;
        const fa = K.bone('Bip01_' + n + '_Foot'), ft = K.bone('Bip01_' + n + '_Toe0'); if (!fa || !ft) continue;
        const a0 = K.W(fa), lift = Math.max(0, a0.y - (gy + 0.087));
        const horiz = Math.sqrt(Math.max(0.01, footLen * footLen - 0.057 * 0.057));
        const t = a0.clone().addScaledVector(fwFlat, horiz * 0.985).addScaledVector(flatS, s * horiz * 0.17);
        t.y = gy + 0.03 + (R.rev > 0.3 ? 0 : lift);   // dirt reverse: a foot that can't reach flat goes onto its ball
        if (R.rev > 0.3 && lift > 0.005) {
          // point the toe down onto the road (ball-of-foot contact) instead of reaching forward level
          const drop = Math.min(footLen * 0.98, a0.y - (gy + 0.025));
          const hz = Math.sqrt(Math.max(0.0004, footLen * footLen - drop * drop));
          t.copy(a0).addScaledVector(fwFlat, hz * 0.985).addScaledVector(flatS, s * hz * 0.17); t.y = a0.y - drop;
        }
        K.aim(fa, ft, t);
      }
    }
  }
  // The default chase framing, solved against the reference shots (sport bike on a straight road, 16:9): the rider
  // dead centre, head top ~53% down the frame, rear tyre ~84%, horizon ~42.5% = a 56 deg lens 5.5 m behind and
  // 2.15 m up, looking 4.6 deg down. As an orbit: a pivot 1.2 m over the bike, the camera 5.56 m from it at 9.8 deg
  // elevation, the view tilted 5.2 deg up from the pivot. The wheel scales the distance (close / standard / far).
  static CAM = { pivot: 1.2, L: 5.56, elev: 0.1705, tilt: 0.0909, fov: 56, thrFov: 3, spdFov: 5, views: [0.74, 1, 1.38] };   // spdFov 7 -> 5: the bike stays bigger in frame flat out (QA)
  /** thr: the throttle is held (W): the lens opens a little while it is, and more with speed. */
  bikeCam(dt, b, speed, thr = false) {
    const C = Rider.CAM, av = Math.abs(speed);
    // free look (both axes) like the car: held where the mouse puts it, recentred after 1.5 s without input
    this.lookIdle = (this.lookIdle ?? 10) + dt;
    if (this.lookIdle > 1.5) {
      const k = 1 - Math.exp(-(av > 3 ? 2.5 : 0.6) * dt);
      this.carYawOff -= Math.atan2(Math.sin(this.carYawOff), Math.cos(this.carYawOff)) * k;
      this.camPitchOff = (this.camPitchOff || 0) * (1 - k);
    }
    if (this.bikeCamYaw === undefined) this.bikeCamYaw = b.h;
    this.bikeCamYaw = lerpAngle(this.bikeCamYaw, b.h, 1 - Math.exp(-(4 + av * 0.12) * dt));
    const h = this.bikeCamYaw + this.carYawOff;
    const back = new THREE.Vector3(-Math.sin(h), 0, -Math.cos(h));
    const zv = C.views[this.bikeView ?? 1];
    this.bvZ = this.bvZ === undefined ? zv : this.bvZ + (zv - this.bvZ) * (1 - Math.exp(-6 * dt));
    const target = b.root.position.clone(); target.y += C.pivot;
    // in the air the aim leads the fall a little, so the bike stays in the middle of the frame coming down (QA)
    // in the air the camera's height lags the bike (it rises in the frame: the jump reads as a jump, not a flat
    // glide, QA round 6), and leads only a fast fall so the bike doesn't drop out of the bottom
    if (b.air && (b.vy || 0) < -3) target.y += THREE.MathUtils.clamp(((b.vy || 0) + 3) * 0.3, -2.5, 0);
    this.camTY = this.camTY === undefined ? target.y : this.camTY + (target.y - this.camTY) * (1 - Math.exp(-(b.air ? 3 : 10) * dt));
    target.y = this.camTY;
    const el = C.elev + (this.camPitchOff || 0), L = C.L * this.bvZ;
    const dir = back.clone().multiplyScalar(Math.cos(el)); dir.y = Math.sin(el);
    const want = target.clone().addScaledVector(dir, L);
    // walls: five rays (centre + 0.35 m left / right / up / down), the nearest hit wins, so scraping along a wall
    // can't slide the lens into it (one ray let it through, QA 4 Dec)
    const side = new THREE.Vector3(-back.z, 0, back.x);
    // Only walls count: a hit facing up (the road, a ramp's deck behind the bike at the lip) is ignored; that pulled
    // the lens into the rider's back for ~0.1 s at every ramp (QA round 2). The distance moves at a limited rate (in
    // 8 m/s, out 3 m/s), never closer than 2.2 m, and a blocked camera first rises (up to 1.5 m) before coming in.
    let near = L + 0.5;
    for (const [sx, sy] of [[0, 0], [0.35, 0], [-0.35, 0], [0, 0.35], [0, -0.35]]) {
      const o = target.clone().addScaledVector(side, sx); o.y += sy;
      const hit = this.phys.castRayAndGetNormal(new RAPIER.Ray(o, dir), L + 0.5, true, undefined, undefined, undefined, undefined, (c) => c.parent() === null);
      if (hit && hit.normal.y < 0.5) near = Math.min(near, hit.timeOfImpact);
    }
    const wantD = near < L + 0.3 ? Math.max(2.2, near - 0.3) : L;
    this._camD = this._camD === undefined ? wantD : this._camD + THREE.MathUtils.clamp(wantD - this._camD, -8 * dt, 3 * dt);
    const lift = THREE.MathUtils.clamp((L - this._camD) * 0.5, 0, 1.5);
    want.copy(target).addScaledVector(dir, this._camD); want.y += lift;
    // touchdown: heavy GTA-style camera dip + impact thud scaled by drop velocity (vImp)
    if (b.landDbg && b.landDbg !== this._camLand) {
      if (this._camLand !== undefined) {
        const imp = Math.abs(b.landDbg.vImp ?? 0);
        this._dipV = -Math.min(4.8, imp * 0.34);
        this._landSh = Math.min(1, Math.max(0, (imp - 3.5) / 10));
      }
      this._camLand = b.landDbg;
    }
    if (this._camLand === undefined) this._camLand = b.landDbg ?? null;
    this._dipV = (this._dipV || 0) - (this._dip || 0) * 95 * dt - (this._dipV || 0) * 13 * dt;
    this._dip = Math.max(-0.55, (this._dip || 0) + this._dipV * dt);
    want.y += this._dip;
    if ((this._landSh || 0) > 0.005) {
      this._landSh *= Math.exp(-9 * dt);
      want.y += Math.sin((this._t || 0) * 68) * 0.045 * this._landSh;
      want.x += Math.sin((this._t || 0) * 51 + 1.3) * 0.025 * this._landSh;
    }
    // GTA-style high-speed micro-shake: layered road undulation + wind buffet starting gently ~100 km/h
    const hiSpd = THREE.MathUtils.smoothstep(av * 3.6, 100, 270);
    const sh = hiSpd * 0.014;
    this._t = (this._t || 0) + dt;
    want.x += (Math.sin(this._t * 37) * 0.65 + Math.sin(this._t * 19 + 0.7) * 0.35) * sh;
    want.y += (Math.sin(this._t * 53 + 1) * 0.65 + Math.sin(this._t * 23 + 2.1) * 0.35) * sh;
    // gear-change jolt: camera lags back a touch on upshift, nudges forward on downshift
    want.addScaledVector(back, (b.shiftKick || 0) * 0.12);
    if (b._bumpT > 0) { const k = (b.bumpK || 0) * (b._bumpT / 0.4); want.y += Math.sin(this._t * 61) * 0.06 * k; want.addScaledVector(back, -0.12 * k); }   // a knock into a wall jolts the view
    this.camera.position.copy(want);
    // look along the orbit toward the pivot, tilted up a touch (the bike sits low in the frame, road ahead above it)
    const lp = el - C.tilt, cl = Math.cos(lp);
    this.camera.lookAt(want.x + Math.sin(h) * cl, want.y - Math.sin(lp), want.z + Math.cos(h) * cl);
    this.camera.rotateZ(b.leanA * 0.06 + Math.sin(this._t * 41 + 0.4) * hiSpd * 0.0025);   // lean roll + tiny wind-buffet roll at high speed
    // The sense of speed: the lens opens on the throttle and keeps opening with speed (+3 deg extra 100->280 km/h),
    // eased slowly enough to be felt rather than seen
    this.thrE = (this.thrE || 0) + ((thr ? 1 : 0) - (this.thrE || 0)) * (1 - Math.exp(-(thr ? 1.6 : 1.1) * dt));
    const fov = C.fov + C.thrFov * this.thrE + Math.min(C.spdFov, av * 3.6 / 18) + 3 * hiSpd;
    if (Math.abs(this.camera.fov - fov) > 0.01) { this.camera.fov += (fov - this.camera.fov) * Math.min(1, dt * 2.5); this.camera.updateProjectionMatrix(); }
  }
}
