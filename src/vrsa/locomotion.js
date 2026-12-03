// GTA-style on-foot animation controller for the Rocketbox (Bip01) character.
//  * gait blend space: Walk / Jog / Run / Sprint mocap loops, phase-locked (feet always in step)
//  * transitions are REAL mocap clips driven by their own root motion (no foot sliding):
//      start (walk/run), stop (walk/run), start-at-an-angle (60 / 180 turn-to-walk), 180 pivot while moving
//  * idle variations, jump (take-off / air / land), get-up blend from a ragdoll pose
import * as THREE from 'three';

const FPS = 30;
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

// ---------- clip preparation (runs once at load) ----------
// kind 'loop': strip the linear travel -> in-place cycle, measure speed + foot phase curve
// kind 'rm'  : extract a smoothed root trajectory (+ yaw for turns) -> in-place clip + root-motion track
export function prepareClips(model, raw, kinds) {
  const holder = new THREE.Group(); const parent0 = model.parent; holder.add(model);
  model.position.set(0, 0, 0); model.rotation.set(0, 0, 0);
  const mixer = new THREE.AnimationMixer(model);
  const root = model.getObjectByName('Bip01'), P = root.parent;
  const get = (n) => model.getObjectByName(n);
  const thL = get('Bip01_L_Thigh'), thR = get('Bip01_R_Thigh'), ftL = get('Bip01_L_Foot'), ftR = get('Bip01_R_Foot');
  const toL = get('Bip01_L_Toe0') || ftL, toR = get('Bip01_R_Toe0') || ftR;
  const v = (o) => o.getWorldPosition(new THREE.Vector3());
  const out = {}, meta = {};
  for (const [name, clip] of Object.entries(raw)) {
    const kind = kinds[name] || 'static';
    mixer.stopAllAction(); const act = mixer.clipAction(clip); act.play();
    const n = Math.max(2, Math.round(clip.duration * FPS) + 1);
    const T = [], pos = [], q = [], yaw = [], dz = [], fL = [], fR = [], tL = [], tR = [];
    for (let k = 0; k < n; k++) {
      const t = Math.min(clip.duration, k / FPS); T.push(t);
      // Just inside the end: on a looping action three.js wraps t = duration back to 0, so the "last frame" was the
      // first. That left the Jog cycle travelling 1.4 m and snapping back every loop (the body surging ahead of
      // the capsule and jumping back: the "teleport" when changing keys fast) and bent every start/stop/turn
      // trajectory back toward its start at the end (the slide back after stopping, and wild exit speeds).
      mixer.setTime(Math.min(t, clip.duration - 1e-4)); holder.updateMatrixWorld(true);
      pos.push(v(root)); q.push(root.getWorldQuaternion(new THREE.Quaternion()));
      const lat = v(thL).sub(v(thR)); yaw.push(Math.atan2(lat.x, lat.z));
      dz.push(v(ftL).z - v(ftR).z); fL.push(v(ftL)); fR.push(v(ftR)); tL.push(v(toL)); tR.push(v(toR));
    }
    // unwrap yaw
    for (let k = 1; k < n; k++) yaw[k] = yaw[k - 1] + wrap(yaw[k] - yaw[k - 1]);
    const tr = [], ty = [];
    if (kind === 'loop') {
      const d = pos[n - 1].clone().sub(pos[0]); d.y = 0;
      for (let k = 0; k < n; k++) { tr.push(pos[0].clone().addScaledVector(d, k / (n - 1)).setY(0)); ty.push(0); }
      // ground speed = speed of the planted (lowest) foot relative to the body: works for in-place clips too
      let sv = 0, cnt = 0;
      for (let k = 1; k < n; k++) {
        const F = fL[k].y < fR[k].y ? fL : fR;
        const rel1 = F[k].clone().sub(pos[k]), rel0 = F[k - 1].clone().sub(pos[k - 1]);
        const vv = Math.hypot(rel1.x - rel0.x, rel1.z - rel0.z) * FPS;
        if (Math.abs(F[k].y - F[k - 1].y) * FPS < 0.4) { sv += vv; cnt++; }
      }
      const footSpeed = cnt ? sv / cnt : 0, travel = d.length() / clip.duration;
      // Stride speed, the number the playback rate is matched to (m of ground per second of clip): how fast the foot
      // ON THE GROUND moves back past the body in the in-place cycle. Its contact point is the ankle while the heel
      // is down and the toe once the heel is up, on the ground while within 2.5 cm of its lowest. (The root's travel
      // is not it: the sprint's planted foot moves 8% slower than its root, so a body moved at the root's speed
      // dragged it forward.) Also the lowest ankle / toe heights: where the sole meets the ground.
      const dir = d.length() > 1e-4 ? d.clone().normalize() : new THREE.Vector3(0, 0, 1);
      const ftPts = [fL, tL, fR, tR], lo = ftPts.map((P) => Math.min(...P.map((p) => p.y)));
      let sb = 0, cb = 0;
      for (let k = 1; k < n; k++) for (const s of [0, 2]) {
        const h = (kk, i) => ftPts[i][kk].y - lo[i];
        const iN = h(k, s) <= h(k, s + 1) ? s : s + 1, iP = h(k - 1, s) <= h(k - 1, s + 1) ? s : s + 1;
        if (iN !== iP || h(k, iN) > 0.025 || h(k - 1, iP) > 0.025) continue;
        const r1 = ftPts[iN][k].clone().sub(tr[k]), r0 = ftPts[iN][k - 1].clone().sub(tr[k - 1]);
        sb -= r1.sub(r0).dot(dir) * FPS; cb++;
      }
      const stance = cb > 4 && sb / cb > 0.3 ? sb / cb : travel;
      meta[name] = { kind, dur: clip.duration, speed: travel > 0.5 ? travel : footSpeed, footSpeed, travel, stance, stride: stance * clip.duration, ankleH: Math.min(lo[0], lo[2]), toeH: Math.min(lo[1], lo[3]), dz };
      // phase: time of max left-foot-forward
      let bi = 0; for (let k = 0; k < n; k++) if (dz[k] > dz[bi]) bi = k;
      meta[name].phase0 = T[bi] / clip.duration;
    } else if (kind === 'rm' || kind === 'rmturn') {
      // Centred moving average whose window shrinks evenly at both ends, so the path starts and ends exactly on
      // the root. (A window clipped on one side ran ~half its span ahead at the start; re-anchoring that shifted
      // the whole path, which left the in-place pose 0.2-0.5 m ahead of the body through every stop and start:
      // a lurch forward on stopping, then the slide back into idle.)
      const W = Math.round(0.3 * FPS);
      for (let k = 0; k < n; k++) {
        const r = Math.min(W, k, n - 1 - k);
        let sx = 0, sz = 0, sy = 0, c = 0;
        for (let j = k - r; j <= k + r; j++) { sx += pos[j].x; sz += pos[j].z; sy += yaw[j]; c++; }
        tr.push(new THREE.Vector3(sx / c, 0, sz / c)); ty.push(kind === 'rmturn' ? sy / c : 0);
      }
      const y0 = ty[0]; for (let k = 0; k < n; k++) ty[k] -= y0;
      // re-anchor so the trajectory starts where the root starts
      const off = new THREE.Vector3(pos[0].x - tr[0].x, 0, pos[0].z - tr[0].z);
      for (const p of tr) p.add(off);
      const x = [], z = [];
      for (let k = 0; k < n; k++) { x.push(tr[k].x - tr[0].x); z.push(tr[k].z - tr[0].z); }
      const last = n - 1, prev = Math.max(0, n - 1 - 4);
      const endSpeed = Math.hypot(x[last] - x[prev], z[last] - z[prev]) / Math.max(1e-3, T[last] - T[prev]);
      meta[name] = { kind, dur: clip.duration, rm: { T, x, z, yaw: ty }, endSpeed, dz, totalYaw: ty[last] };
    } else {
      for (let k = 0; k < n; k++) { tr.push(pos[0].clone().setY(0)); ty.push(0); }
      meta[name] = { kind, dur: clip.duration, dz };
    }
    // rebuild the root's tracks: pose minus trajectory (and minus trajectory yaw, about the trajectory point)
    const Pm = P.matrixWorld.clone(), Pi = Pm.clone().invert();
    const Pq = P.getWorldQuaternion(new THREE.Quaternion()), Pqi = Pq.clone().invert();
    const pv = new Float32Array(n * 3), qv = new Float32Array(n * 4);
    const Y = new THREE.Vector3(0, 1, 0);
    for (let k = 0; k < n; k++) {
      const ry = new THREE.Quaternion().setFromAxisAngle(Y, -ty[k]);
      const rel = pos[k].clone().sub(tr[k]); const yy = rel.y; rel.y = 0; rel.applyQuaternion(ry);
      const wpos = new THREE.Vector3(tr[0].x + rel.x, pos[k].y, tr[0].z + rel.z);
      const lp = wpos.applyMatrix4(Pi); pv.set([lp.x, lp.y, lp.z], k * 3);
      const lq = Pqi.clone().multiply(ry.clone().multiply(q[k])); qv.set([lq.x, lq.y, lq.z, lq.w], k * 4);
    }
    const times = new Float32Array(T);
    const tracks = clip.tracks.filter((t) => t.name !== 'Bip01.position' && t.name !== 'Bip01.quaternion');
    tracks.push(new THREE.VectorKeyframeTrack('Bip01.position', times, pv), new THREE.QuaternionKeyframeTrack('Bip01.quaternion', times, qv));
    out[name] = new THREE.AnimationClip(name, clip.duration, tracks);
  }
  mixer.stopAllAction(); mixer.uncacheRoot(model);
  holder.remove(model); if (parent0) parent0.add(model);
  return { clips: out, meta };
}

function sampleRM(rm, t) {
  const T = rm.T, n = T.length;
  if (t <= 0) return { x: 0, z: 0, yaw: 0 };
  if (t >= T[n - 1]) return { x: rm.x[n - 1], z: rm.z[n - 1], yaw: rm.yaw[n - 1] };
  const f = t * FPS, i = Math.min(n - 2, Math.floor(f)), a = f - i;
  return { x: rm.x[i] + (rm.x[i + 1] - rm.x[i]) * a, z: rm.z[i] + (rm.z[i + 1] - rm.z[i]) * a, yaw: rm.yaw[i] + (rm.yaw[i + 1] - rm.yaw[i]) * a };
}

// ---------- runtime controller ----------
export class Locomotion {
  constructor(model, clips, meta) {
    this.model = model; this.meta = meta;
    this.mixer = new THREE.AnimationMixer(model);
    this.act = {};
    for (const [n, c] of Object.entries(clips)) this.act[n] = this.mixer.clipAction(c);
    this.gaits = ['Walk', 'Jog', 'Run', 'Sprint'].filter((n) => this.act[n] && meta[n]?.speed > 0.3)
      .sort((a, b) => meta[a].speed - meta[b].speed);
    this.speeds = Object.fromEntries(this.gaits.map((g) => [g, meta[g].speed]));
    this.reset();
  }
  reset() {
    this.mixer.stopAllAction();
    this.w = new Map(); this.tw = new Map(); this.fade = 0.25;
    for (const a of Object.values(this.act)) { a.reset(); a.play(); a.setEffectiveWeight(0); a.timeScale = 0; this.w.set(a, 0); }
    this.state = 'idle'; this.phase = 0; this.t = 0; this.cur = null; this.idleT = 0; this.idleVar = null;
    /** In the air: 'hop' (standing), 'leap' (running), 'start'/'loop' (clips: falling). Landing: the clip, or null (light). */
    this.airPhase = ''; this.landClip = null;
    this.setTarget({ Idle: 1 }, 0); this.applyWeights(1);
  }
  setTarget(obj, fade = this.fade) {
    this.fade = fade;
    for (const a of Object.values(this.act)) this.tw.set(a, 0);
    for (const [n, wt] of Object.entries(obj)) if (this.act[n]) this.tw.set(this.act[n], wt);
  }
  applyWeights(dt) {
    const r = this.fade <= 0 ? 1 : Math.min(1, dt / this.fade);
    let sum = 0;
    for (const [a, w] of this.w) {
      const t = this.tw.get(a) || 0;
      const nw = w + Math.sign(t - w) * Math.min(Math.abs(t - w), r);
      this.w.set(a, nw); sum += nw;
    }
    // weights must always add up to 1: anything missing is filled with the BIND pose by three.js
    // (hips at floor level = the character sinking into the ground during transitions)
    const k = sum > 1e-4 ? 1 / sum : 0;
    for (const [a, w] of this.w) a.setEffectiveWeight(w * k);
  }
  // blend-space weights for a speed (2 neighbouring gaits) + idle under walking pace
  gaitWeights(s) {
    const G = this.gaits, V = G.map((g) => this.speeds[g]);
    const out = {};
    if (s <= V[0]) { const k = Math.min(1, s / (V[0] * 0.6)); out.Idle = 1 - k; out[G[0]] = k; return out; }
    for (let i = 0; i < G.length - 1; i++) if (s <= V[i + 1]) { const t = (s - V[i]) / (V[i + 1] - V[i]); out[G[i]] = 1 - t; out[G[i + 1]] = t; return out; }
    out[G[G.length - 1]] = 1; return out;
  }
  // phase of a pose given its left-right foot spacing and whether the left foot is moving forward
  matchPhase(gait, dz0, rising) {
    const M = this.meta[gait], d = M.dz, n = d.length;
    let best = 0, be = 1e9;
    for (let k = 0; k < n - 1; k++) { const up = d[k + 1] > d[k]; if (up !== rising) continue; const e = Math.abs(d[k] - dz0); if (e < be) { be = e; best = k; } }
    return ((best / (n - 1)) - M.phase0 + 1) % 1;
  }
  // rate: the clip's (and its root motion's) speed; t0: seconds of its start skipped (the slow weight shift before
  // the first step: the start from standing read heavy)
  playRM(name, yawScale = 1, fade = 0.2, rate = 1, t0 = 0) {
    const a = this.act[name]; if (!a) return false;
    this.state = 'rm'; this.cur = name; this.t = t0; this.yawScale = yawScale; this.rate = rate;
    this.prevRM = sampleRM(this.meta[name].rm, t0);
    a.time = t0; this.setTarget({ [name]: 1 }, fade);
    return true;
  }
  // in: { dir (unit world vec or null), gait 'walk'|'jog'|'sprint', facing, speed, grounded, air, jumpNow }
  // out: { facing, speed, rm (world displacement or null) }
  update(dt, I) {
    let facing = I.facing, speed = I.speed, rm = null;
    this.back = !!I.back;   // aiming and stepping backwards: the walk cycle runs in reverse
    const want = I.dir ? Math.atan2(I.dir.x, I.dir.z) : facing;
    const need = wrap(want - facing);
    const gv = this.speeds;
    // Pace: walk ~1.4 m/s, run ~4.6 m/s (17 km/h, a run/sprint clip blend at natural rate), sprint ~7.4 m/s
    // (27 km/h, the sprint clip at 1.24x). Clips are time-scaled to match, max 1.4x, so the feet never slide.
    // (I.boost: on a pitch / court the run and sprint go quicker, the clips with them)
    this.boost = I.boost || 1;
    const target = (!I.dir ? 0 : I.gait === 'walk' ? Math.min(1.4, gv.Walk * 1.4) : I.gait === 'sprint' ? (gv.Sprint || gv.Run) * 1.24 : Math.min(4.6, gv.Run * 1.6)) * (I.gait === 'walk' ? 1 : this.boost);
    // ---- airborne ----
    // Running (GTA): a leap off the run cycle itself (see startLeap); standing: the hop clips.
    const leapOK = this.gaits.length > 0 && speed > 2.2 && this.state === 'move';
    if (I.jumpNow && leapOK) this.startLeap(speed);
    else if (I.jumpNow) {
      // Standing hop: the body stays on the standing pose; the player code shapes the jump on top of it (knees
      // tucked, arms up and forward). The library hop clips threw the arms out sideways in the air.
      this.state = 'air'; this.airPhase = 'hop'; this.t = 0; this.setTarget({ Idle: 1 }, 0.12);
    }
    else if (this.state !== 'air' && this.state !== 'getup' && !I.grounded && I.air > 0.3) {
      if (leapOK) this.startLeap(speed);   // ran off an edge: the same stride, held
      else if (this.act.JumpLoop) { this.state = 'air'; this.airPhase = 'loop'; this.t = 0; this.setTarget({ JumpLoop: 1 }, 0.25); }
    }
    if (this.state === 'air') {
      this.t += dt;
      if (this.airPhase === 'leap') {
        // Ease the shared gait phase onto the stride (~0.1 s), then let it creep so the legs aren't frozen dead.
        const d = this.leapPhase - this.phase;
        this.phase += THREE.MathUtils.clamp(d, -3 * dt, 3 * dt);
        if (Math.abs(d) < 0.02) this.leapPhase += 0.1 * dt;
        this.placeGaits();
        if (this.t > 0.9 && this.act.JumpLoop) { this.airPhase = 'loop'; this.setTarget({ JumpLoop: 1 }, 0.5); }   // a long drop: falling pose
      }
      if (this.airPhase === 'start') { const js = this.jumpClip || 'JumpStart'; this.act[js].time = Math.min(this.meta[js].dur, this.act[js].time + dt); if (this.t > Math.min(0.55, this.meta[js].dur * 0.6)) { this.airPhase = 'loop'; this.setTarget({ JumpLoop: 1 }, 0.25); } }
      if (this.airPhase === 'hop' && this.t > 0.9 && this.act.JumpLoop) { this.airPhase = 'loop'; this.setTarget({ JumpLoop: 1 }, 0.5); }   // a long drop: falling pose
      if (this.act.JumpLoop) this.act.JumpLoop.time = (this.act.JumpLoop.time + dt) % this.meta.JumpLoop.dur;
      if (I.grounded && this.t > 0.1 && this.airPhase === 'leap') {
        // Landing in stride: the front foot comes down and the run carries on from there, no stop.
        this.state = 'move'; this.phase = ((this.phase % 1) + 1) % 1; speed *= 0.94; this.fade = 0.12;
      } else if (I.grounded && this.t > 0.1) {
        const heavy = I.air > 0.9;   // a long drop lands deep; a hop lands light
        this.state = 'land'; this.t = 0;
        if (heavy && (this.act.LandHard || this.act.JumpLand)) {
          this.landClip = this.act.LandHard ? 'LandHard' : 'JumpLand';
          const a = this.act[this.landClip]; if (a) a.time = (this.meta[this.landClip].mixamo ? (speed > 3 ? 0.35 : 0.2) : 0.12) * this.meta[this.landClip].dur;
          this.setTarget({ [this.landClip]: 1 }, 0.08);
        } else {
          // a hop lands light: standing pose, the player code bends the knees to take the weight
          this.landClip = null; this.setTarget({ Idle: 1 }, 0.1);
        }
      }
      if (I.dir) facing += THREE.MathUtils.clamp(need, -2 * dt, 2 * dt);
    } else if (this.state === 'land') {
      this.t += dt; const lc = this.landClip || 'JumpLand', a = this.act[lc]; if (a) a.time = Math.min(this.meta[lc].dur, a.time + dt);
      speed *= Math.exp(-(I.dir ? 1 : 6) * dt);
      if (this.t > (speed > 3 ? 0.2 : this.landClip === 'LandHard' ? 0.7 : 0.3)) {
        // Hand over with a real blend. Switching the state alone left the landing clip as the only weight: the
        // body held the last landing frame (crouched, hands together) until the next key press.
        if (I.dir && speed > 0.5) { this.cur = lc; this.t = a ? a.time : 0; this.toMove(I, speed, 0.2); }
        else { this.state = 'idle'; this.setTarget({ Idle: 1 }, 0.3); speed = 0; }
      }
    } else if (this.state === 'rm') {
      // ---- root-motion transition clip ----
      const a = this.act[this.cur], M = this.meta[this.cur];
      this.t += dt * (this.rate || 1); a.time = Math.min(M.dur, this.t);
      const s = sampleRM(M.rm, this.t), p = this.prevRM;
      const dx = s.x - p.x, dz = s.z - p.z, dy = (s.yaw - p.yaw) * this.yawScale;
      this.prevRM = s;
      // trajectory is in the clip's start frame; rotate it by the facing at clip start
      const f0 = this.rmFacing0;
      const c = Math.cos(f0), sn = Math.sin(f0);
      rm = new THREE.Vector3(dx * c + dz * sn, 0, -dx * sn + dz * c);
      facing += dy; speed = Math.hypot(dx, dz) / Math.max(dt, 1e-4);
      const isStop = /Stop/.test(this.cur), isStart = /Start|Turn/.test(this.cur);
      const remain = M.dur - this.t;
      if (isStop && I.dir) {
        this.toMove(I, Math.max(speed, 1.2), 0.15);  // changed mind: go again at once (GTA cancels the stop)
      } else if (isStart && !I.dir && this.t < M.dur * 0.45) {
        this.state = 'idle'; this.setTarget({ Idle: 1 }, 0.35); speed = 0;
      } else if (remain < (isStop ? 0.3 : this.cur === 'WalkStart' ? 0.3 : 0.22) || (isStop && this.t > (this.cur === 'RunStop' ? 0.8 : 0.9))) {   // stops settle fast, then idle
        if (isStop || !I.dir) { this.state = 'idle'; this.setTarget({ Idle: 1 }, 0.3); speed = 0; }
        else this.toMove(I, M.endSpeed, 0.22);
      }
    } else if (this.state === 'idle') {
      speed = 0;
      if (I.dir && I.strafe) this.toMove(I, 0.5, 0.2);   // aiming: straight into the walk cycle (no start/turn clips)
      else if (I.dir) {
        const ang = Math.abs(need), run = I.gait !== 'walk';
        this.rmFacing0 = facing;
        // (start and turn clips a third quicker, their first beat skipped: the first step comes at once)
        if (!run && ang > 2.2 && this.playRM(need > 0 ? 'TurnL180' : 'TurnR180', Math.abs(need) / Math.abs(this.meta[need > 0 ? 'TurnL180' : 'TurnR180']?.totalYaw || Math.PI), 0.12, 1.3, 0.08)) {}
        else if (!run && ang > 0.6 && this.playRM(need > 0 ? 'TurnL60' : 'TurnR60', Math.abs(need) / Math.abs(this.meta[need > 0 ? 'TurnL60' : 'TurnR60']?.totalYaw || 1.05), 0.12, 1.3, 0.08)) {}
        else if (run) { this.toMove(I, 1.0, 0.12); }   // GTA: jog/sprint just goes, the body swings round on the move
        else { facing = want; this.rmFacing0 = facing; if (!this.playRM('WalkStart', 1, 0.1, 1.35, 0.21)) this.toMove(I, 0.5, 0.2); }
      } else {
        // idle variations every ~6-10 s
        this.idleT += dt;
        const base = this.act.Idle; base.time = (base.time + dt) % this.meta.Idle.dur;
        if (this.idleVar) {
          const a = this.act[this.idleVar]; a.time += dt;
          if (a.time > this.meta[this.idleVar].dur - 0.5) { this.setTarget({ Idle: 1 }, 0.5); this.idleVar = null; this.idleT = 0; }
        } else if (this.idleT > 7 && (this.act.IdleLook || this.act.IdleBreathe)) {
          { const pool = ['IdleLook', 'IdleBreathe', 'IdleShake'].filter((n) => this.act[n]); this.idleVar = pool[Math.floor(Math.random() * pool.length)]; }
          this.act[this.idleVar].time = 0; this.setTarget({ [this.idleVar]: 1 }, 0.6);
        }
      }
    } else if (this.state === 'move') {
      if (!I.dir) {
        const stop = speed > (gv.Walk + (gv.Jog || gv.Run)) / 2 ? 'RunStop' : 'WalkStop';
        this.rmFacing0 = facing;
        if (!I.strafe && speed > 0.7 && this.playRM(stop, 1, 0.2, 1, this.stopStart(stop))) {}
        else { this.state = 'idle'; this.setTarget({ Idle: 1 }, 0.3); speed = 0; }
      } else if (!I.strafe && I.gait === 'walk' && Math.abs(need) > 2.4 && speed > 1.2 && this.act.TurnL180) {
        this.rmFacing0 = facing;                          // planted 180 pivot
        const n = need > 0 ? 'TurnL180' : 'TurnR180';
        this.playRM(n, Math.abs(need) / Math.abs(this.meta[n].totalYaw || Math.PI), 0.15);
      } else {
        const acc = target > speed ? (I.gait === 'sprint' ? 4.6 : 3.8) : 5.5;
        speed += THREE.MathUtils.clamp(target - speed, -acc * dt, acc * dt);
        // rad/s: wide arcs when sprinting, but a hard reverse plants and swings round quickly. The turn eases
        // out as it reaches the new heading (a constant rate stopped dead on it: W then D looked like a snap).
        let rate = speed > 5 ? 3.4 : speed > 2.5 ? 5.0 : 7.5;
        if (Math.abs(need) > 2.0) { rate = 9; speed = Math.max(0.8, speed - 14 * dt); }
        facing += THREE.MathUtils.clamp(need * Math.min(1, 11 * dt), -rate * dt, rate * dt);
        this.drive(dt, speed);
      }
    } else if (this.state === 'getup') {
      this.t += dt;
      const base = this.act.Idle; base.time = (base.time + dt) % this.meta.Idle.dur;
      const G = this.act.GetUp, gd = G ? this.meta.GetUp.dur : 1;
      const gr = this.meta.GetUp?.mixamo ? 1.15 : 0.85;
      if (G) { G.time = Math.min(gd, this.t * gr); if (this.t * gr > gd - 0.35 && !this.guOut) { this.guOut = true; this.setTarget({ Idle: 1 }, 0.4); } }   // real mocap get-up, a touch slower (heavier man)
      if (this.t * (G ? gr : 1) > (G ? gd : 1.0)) this.state = 'idle';
      speed = 0;
    }
    this.applyWeights(dt);
    this.mixer.update(0);       // times are driven explicitly above
    return { facing: wrap(facing), speed, rm };
  }
  // Running jump. A runner's flight is a stride: front leg reaching, back leg trailing, arms swung the other way.
  // The run clips already hold that pose at their widest stride (phase 0 = left foot forward, 0.5 = right), so
  // the leap eases the phase-locked gait blend onto the nearer one and holds it through the air.
  startLeap(speed) {
    this.state = 'air'; this.airPhase = 'leap'; this.t = 0;
    const p = ((this.phase % 1) + 1) % 1;
    this.leapPhase = p < 0.25 ? 0 : p < 0.75 ? 0.5 : 1;
    this.phase = p;
    this.setTarget(this.gaitWeights(Math.max(speed, 2.5)), 0.12);
  }
  placeGaits() {
    for (const g of this.gaits) { const M = this.meta[g]; this.act[g].time = ((((this.phase + M.phase0) % 1) + 1) % 1) * M.dur; }
  }
  toMove(I, speed, fade) {
    this.state = 'move';
    const w = this.gaitWeights(Math.max(0.6, speed));
    const g = Object.keys(w).filter((k) => k !== 'Idle').sort((a, b) => w[b] - w[a])[0] || this.gaits[0];
    // phase-match: where are the feet in the clip we're leaving? find the same moment in the gait cycle
    const M = this.cur && this.meta[this.cur];
    if (M && M.dz) {
      const n = M.dz.length, k = Math.min(n - 2, Math.max(0, Math.round(this.t * 30)));
      this.phase = this.matchPhase(g, M.dz[k], M.dz[k + 1] > M.dz[k]);
    } else this.phase = 0;
    this.fade = fade;
    this.drive(0, speed);
  }  // advance the shared gait phase and place every gait clip on it
  drive(dt, speed) {
    const w = this.gaitWeights(speed);
    // Stride-matched playback: the gait cycles at the ground speed over the stride of the pose being SHOWN (metres
    // of ground per cycle, each clip's measured stride weighted by its blend weight, the idle's stride 0). The
    // phase-locked clips all cover one cycle per cycle, so their strides add up by weight: dividing the speed by
    // an averaged speed and an averaged duration (the old rate) came out ~9% slow at a walk (walk + jog blend) and
    // left the planted foot gliding forward with the body.
    const cur = (g) => this.w.get(this.act[g]) || 0;
    let L = 0, sw = cur('Idle'), D = 0, dw = 0;
    for (const g of this.gaits) { const k = cur(g); L += this.stride(g) * k; sw += k; D += this.meta[g].dur * k; dw += k; }
    if (dw < 0.2) {   // just coming in (a start or stop clip still holds the body): the blend it is fading to
      L = 0; sw = w.Idle || 0; D = 0; dw = 0;
      for (const g of this.gaits) { const k = w[g] || 0; L += this.stride(g) * k; sw += k; D += this.meta[g].dur * k; dw += k; }
    }
    if (dw < 1e-3) { D = this.meta[this.gaits[0]].dur; L = this.stride(this.gaits[0]); sw = dw = 1; }
    L /= sw; D /= dw;
    // cycles per second; held within 0.5-1.45x the blend's own pace (the foot lock covers what's left)
    const rate = THREE.MathUtils.clamp(speed / Math.max(0.05, L), 0.5 / D, 1.45 * Math.max(1, this.boost || 1) / D);   // (boost: the quicker first step from standing)
    this.phase = (((this.phase + (this.back ? -rate : rate) * dt) % 1) + 1) % 1;
    for (const g of this.gaits) { const M = this.meta[g]; this.act[g].time = ((this.phase + M.phase0) % 1) * M.dur; }
    const base = this.act.Idle; base.time = (base.time + dt) % this.meta.Idle.dur;
    this.setTarget(w, this.fade);
  }
  // Where to come into a stop clip: the moment its feet are where the gait has them now (same spacing, the same
  // foot swinging forward). The stops all begin on the left foot's step; started on the right one (half of all
  // stops) the feet swapped places under the body during the blend: the planted foot slid ~0.3 m. Searched only
  // through the clip's stepping part (before it settles).
  stopStart(name) {
    const S = this.meta[name]?.dz; if (!S) return 0;
    let g = this.gaits[0], gw = -1;
    for (const k of this.gaits) { const x = this.w.get(this.act[k]) || 0; if (x > gw) { gw = x; g = k; } }
    const G = this.meta[g], n = G.dz.length;
    const k = Math.min(n - 2, Math.round(((((this.phase + G.phase0) % 1) + 1) % 1) * (n - 1)));
    const dz0 = G.dz[k], up = G.dz[k + 1] > G.dz[k];
    const kmax = Math.min(S.length - 2, Math.round((name === 'RunStop' ? 0.45 : 0.75) * FPS));
    let best = 0, be = Infinity;
    for (let j = 0; j <= kmax; j++) { if ((S[j + 1] > S[j]) !== up) continue; const e = Math.abs(S[j] - dz0); if (e < be) { be = e; best = j; } }
    return best / FPS;
  }
  /** Metres of ground one gait cycle covers (the planted foot's measured stride). */
  stride(g) { const M = this.meta[g]; return M.stride ?? M.speed * M.dur; }
  // blend out of a frozen ragdoll pose
  getUp(poseAction) {
    this.state = 'getup'; this.t = 0;
    for (const a of Object.values(this.act)) { a.setEffectiveWeight(0); this.w.set(a, 0); }   // nothing standing may leak in on the first frames
    if (poseAction) { this.act.RagPose = poseAction; poseAction.play(); poseAction.setEffectiveWeight(1); this.w.set(poseAction, 1); }
    this.guOut = false;
    if (this.act.GetUp) { this.act.GetUp.time = 0; this.setTarget({ GetUp: 1 }, 0.45); } else this.setTarget({ Idle: 1 }, 0.9);
  }
}
