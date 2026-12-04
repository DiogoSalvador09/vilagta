// The motorbike as a REAL rigid body (Diogo, 3 Dec: "we need real physics … no clipping, well done hitboxes").
// Bike (bike.js) keeps the model, the drivetrain (gears / rpm / sound), the crash rules and the profiles; this class
// replaces its kinematic proxy with:
//  - a dynamic Rapier body with the real mass, centre of mass and inertia (bike + rider);
//  - a bike-shaped compound hitbox (engine, tank, tail, nose, bars, pegs; wheel discs for crashes), so the front
//    wheel and the tail hit walls, cars, bins and posts, and the bars / pegs touch the road when it goes down;
//  - two raycast wheels with real suspension and tyre friction (Rapier's vehicle controller, as the car uses);
//  - a RIDER: steering angle for the wanted turn (kinematic: tan d = w L / v) and a balance torque that holds the
//    lean the turn needs (tan phi = v w / g): the lean you see is the physical one;
//  - wheelie / stoppie / slides from the forces at the contact patches; crashes are the body falling and sliding.
// Interface kept: pos, vel, h, speed(), fwd(), roll, leanA, pitch, air, airT, w, accel, compF/R, groundOff, S,
// downed, crash, fall(), place(), update(), interp(), sync(), ragdollContact().
import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
import { Bike } from './bike.js';
import { gripAt, surfaceAt } from '../sim/surface';

const G = 9.81;
const GROUPS = (0x0004 << 16) | 0xfffd, GROUPS_NO_RAG = (0x0004 << 16) | (0xfffd & ~0x0008);
const _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _e = new THREE.Euler();
const _v = new THREE.Vector3(), _fw = new THREE.Vector3(), _up = new THREE.Vector3(), _pp = new THREE.Vector3(), _a = new THREE.Vector3();

export class BikeSim extends Bike {
  constructor(game, pos, heading, color, kind = 'sport') {
    super(game, pos, heading, color, kind);
    const W = game.phys;
    // the kinematic proxy of Bike goes
    W.removeCharacterController(this.kcc); this.kcc = null;
    W.removeRigidBody(this.body);
    for (const b of this.wheelBodies || []) W.removeRigidBody(b);
    this.wheelBodies = null; this.wheelCols = [];
    this.W = W;
    const dirt = kind === 'dirt';
    const L = this.WB * this.SC, RW = this.R * this.SC, ys = dirt ? 1.12 : 1;
    this.L = L; this.RW = RW;
    // Published geometry: Panigale V4 S 1.469 m wheelbase, 198 kg wet; YZ450F 1.485 m, 111 kg. CoM with a seated
    // rider ~0.60 m up and ~0.70 m ahead of the rear axle (sport), 0.68 / 0.62 (MX, standing-ish rider).
    this.massBike = dirt ? 111 : 198; this.massRider = 75;
    this.comRidden = new THREE.Vector3(0, dirt ? 0.68 : 0.6, -L / 2 + (dirt ? 0.62 : 0.7));
    this.comAlone = new THREE.Vector3(0, dirt ? 0.55 : 0.5, -L / 2 + (dirt ? 0.66 : 0.72));
    this.body = W.createRigidBody(RAPIER.RigidBodyDesc.dynamic()
      .setTranslation(pos.x, pos.y + 0.02, pos.z)
      .setRotation({ x: 0, y: Math.sin(heading / 2), z: 0, w: Math.cos(heading / 2) })
      .setCcdEnabled(true).setCanSleep(true).setLinearDamping(0).setAngularDamping(0.05));
    // hitbox (bike frame: +z forward, +y up, origin on the road under the middle of the wheelbase)
    const box = (hx, hy, hz, x, y, z, fr = 0.5) => W.createCollider(RAPIER.ColliderDesc.cuboid(hx, hy, hz)
      .setTranslation(x, y, z).setFriction(fr).setRestitution(0.15).setDensity(0).setCollisionGroups(GROUPS), this.body);
    this.cols = [
      // engine / sump: narrow at the bottom like the real thing; the old 32 cm-wide box's corner touched the road at
      // ~42 deg of lean (less with the suspension loaded): every fast corner scraped and ran wide (Diogo 'hard to turn')
      box(0.11, 0.14 * ys, 0.3, 0, 0.32 * ys, 0.02),        // ~18 cm clearance, touches down at ~58 deg
      box(0.17, 0.12 * ys, 0.3, 0, 0.74 * ys, 0.12),        // tank / frame
      box(0.12, 0.09 * ys, 0.36, 0, 0.84 * ys, -0.42),      // seat / tail
      box(0.17, 0.2 * ys, 0.12, 0, 0.86 * ys, 0.55),        // fork, headlight, fairing nose
      box(0.36, 0.035, 0.05, 0, 0.98 * ys, 0.42, 0.4),      // bars (touch the road when it lies down)
      box(0.22, 0.03, 0.05, 0, 0.345 * ys, -0.18, 0.4),     // footpegs (touch down at ~54 deg, like a sports bike's)
    ];
    // wheel discs: only collide when the bike is down (riding, the raycast wheels carry it)
    const zq = { x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 };
    this.discs = [L / 2, -L / 2].map((z) => W.createCollider(RAPIER.ColliderDesc.cylinder(0.055, RW * 0.92)
      .setTranslation(0, RW, z).setRotation(zq).setFriction(0.8).setRestitution(0.2).setDensity(0).setCollisionGroups(0), this.body));
    // mass carrier at the body origin (a collider's mass properties are in its own frame): no contacts of its own
    this.massCol = W.createCollider(RAPIER.ColliderDesc.ball(0.01).setCollisionGroups(0), this.body);
    this._massRidden = null; this.setMass(false);
    // Suspension: our own spring-damper per wheel (Rapier's car controller let a throttle chop bottom the fork at
    // 11.8 kN and bounce the bike 20 cm into the air). Rates from the real sag under bike + rider: ~35 mm road,
    // ~100 mm MX; ~0.6 of critical damping; force along the road normal at the contact patch.
    const sag = dirt ? 0.1 : 0.035, mR = this.massBike + this.massRider, travel = this.P.bump + this.P.droop;
    this.restLen = sag + this.P.droop + 0.02; this.staticLen = this.restLen - sag;
    const connY = RW + this.staticLen;
    this.wheels = [L / 2, -L / 2].map((z, i) => {
      const share = i === 0 ? 0.48 : 0.52, kN = mR * G * share / sag, cN = 2 * 0.6 * Math.sqrt(kN * mR * share);
      return { z, connY, kN, cN, travel, inC: false, s: this.staticLen, sPrev: this.staticLen, P: null, n: new THREE.Vector3(0, 1, 0), N: 0 };
    });
    this.wheelFilter = (c) => { const p = c.parent(); return p !== this.body && (c.collisionGroups() >>> 16) !== 0x0008; };
    this._sim = true;
    this._curT = new THREE.Vector3(pos.x, pos.y, pos.z); this._prevT = this._curT.clone();
    this._curQ = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), heading); this._prevQ = this._curQ.clone();
    this._drawPos = this._curT.clone();
    this.pitchB = 0; this.delta = 0; this.barAngle = 0;
    this.sync();
  }

  /** Bike alone or with its rider: mass, centre of mass and inertia (box-like bodies, kg m^2). */
  setMass(ridden) {
    if (this._massRidden === ridden) return;
    this._massRidden = ridden;
    const m = this.massBike + (ridden ? this.massRider : 0), c = ridden ? this.comRidden : this.comAlone;
    const L = this.L, H = ridden ? 1.25 : 0.95, Wd = 0.5;
    const I = { x: m * (L * L + H * H) / 12, y: m * (L * L + Wd * Wd) / 12, z: m * (H * H + Wd * Wd) / 12 };   // pitch, yaw, roll
    this.massCol.setMassProperties(m, { x: c.x, y: c.y, z: c.z }, I, { x: 0, y: 0, z: 0, w: 1 });
    this.mass = m; this.comH = c.y;
  }

  get pos() { const t = this.body.translation(); return new THREE.Vector3(t.x, t.y, t.z); }

  ragdollContact(on) {
    if (!this._sim) return super.ragdollContact?.(on);
    for (const c of this.cols) c.setCollisionGroups(on ? GROUPS : GROUPS_NO_RAG);
  }

  update(dt, input) {
    if (!this._sim) return super.update(dt, input);
    this.ridden = !!input;
    const B = this.body;
    // something slowed the bike from outside (breakables.ts scales bike.vel when it knocks a bin over)
    if (this._vSet) {
      const was = Math.hypot(this._vSet.x, this._vSet.y), now = this.vel.length();
      if (was > 0.5 && now < was * 0.999) { const k = now / was, lv = B.linvel(); B.setLinvel({ x: lv.x * k, y: lv.y, z: lv.z * k }, true); }
    }
    this.setMass(this.ridden);
    if (this.ridden) B.wakeUp();
    const { thr = 0, brk = 0, st = 0, back = 0, frontLean = 0, hand = 0 } = input || {};
    // ---- state from the body
    const t = B.translation(), r = B.rotation(), lv = B.linvel(), av3 = B.angvel();
    this._prevT.copy(this._curT); this._prevQ.copy(this._curQ);
    this._curT.set(t.x, t.y, t.z); this._curQ.set(r.x, r.y, r.z, r.w);
    _fw.set(0, 0, 1).applyQuaternion(this._curQ); _up.set(0, 1, 0).applyQuaternion(this._curQ);
    if (Math.hypot(_fw.x, _fw.z) > 0.2) this.h = Math.atan2(_fw.x, _fw.z);
    const fx = Math.sin(this.h), fz = Math.cos(this.h), lx = Math.cos(this.h), lz = -Math.sin(this.h);   // flat forward / left
    const vF = lv.x * fx + lv.z * fz, av = Math.abs(vF), kmh = av * 3.6;
    this.vel.set(lv.x, lv.z);
    const rollL = Math.asin(THREE.MathUtils.clamp(_up.x * lx + _up.z * lz, -1, 1));      // + = leaning to its left
    const rollRate = -(av3.x * _fw.x + av3.y * _fw.y + av3.z * _fw.z);
    this.pitchB = Math.asin(THREE.MathUtils.clamp(_fw.y, -1, 1));
    this.w = av3.y;
    this.gripMul = gripAt(t.x, t.z);
    if (this.kind === 'dirt') { const k = surfaceAt(t.x, t.z); if (k === 'dirt' || k === 'grass') this.gripMul = Math.max(this.gripMul, 0.8); }
    const inF = this.wheels[0].inC, inR = this.wheels[1].inC;
    this.air = !inF && !inR;
    this.airT = this.air ? (this.airT || 0) + dt : 0;
    // ---- getting a fallen bike back up (someone got on): lifted upright over ~1 s, then it rides
    if (this.downed && input) this.startRaise();
    if (this.raise > 0) { this.tickRaise(dt); this.after(dt, vF); return vF; }
    const crashed = this.crash > 0 || this.downed;
    if (crashed) {
      this.crash = Math.max(0, this.crash - dt);
      this.after(dt, vF);
      return vF;
    }
    const m = this.mass;
    // ---- longitudinal: the drivetrain says what acceleration the engine / brakes / drag give; as forces at the tyres
    // (a settling creep backwards counts as stopped: the drivetrain only drives from >= 0)
    const v0 = thr && vF > -0.6 ? Math.max(0, vF) : vF;
    const vF2 = this.ridden ? this.drivetrain(dt, v0, thr, brk, hand, frontLean, back) : vF;
    const a = this.ridden ? (vF2 - v0) / Math.max(dt, 1e-3) : 0;
    this.aLong = (this.aLong || 0) + (a - (this.aLong || 0)) * Math.min(1, dt * 25);
    let fF = 0, fR = 0;
    // cornering traction control (lean-sensitive, as on modern superbikes): leaned over, the drive is cut to the grip the
    // corner leaves, a <= g sqrt(mu^2 - tan^2 phi): held W mid-corner keeps the line instead of unloading the front
    const tcA = G * Math.sqrt(Math.max(0, Math.pow(1.05 * this.gripMul, 2) - Math.pow(Math.tan(Math.min(1.2, Math.abs(rollL))), 2))) * 0.8;
    // and W held while leaned is a rider's part throttle that holds the speed (full drive unloaded the front to ~15 % of
    // the weight and the front washed wide): full drive upright, ~1.2 m/s^2 from ~30 deg of lean
    const leanCap = THREE.MathUtils.lerp(99, 1.2, THREE.MathUtils.smoothstep(Math.abs(rollL), 0.17, 0.52));
    if (a >= 0) fR = m * Math.min(a, Math.max(0.6, tcA), leanCap);
    else {
      // S alone: the rider (and ABS) brake to ~1 g, just under the stoppie point (x_front / h ~1.08 g);
      // Shift+S asks for everything and lifts the rear
      const F = m * (brk && !frontLean ? Math.max(a, -0.98 * G * Math.min(1, this.gripMul)) : a);
      const front = brk && frontLean ? 0.92 : brk ? (this.pitchB - (this.terrainPitch || 0) > 0.03 ? 0 : 0.85) : 0;   // hard braking: the load is on the front (~85 %)   // front wheel up: rear brake only
      fF = F * front; fR = F * (1 - front);
    }
    // S held at a standstill: the drivetrain paddles backwards (vF2 < 0): the rear wheel walks it back at ~2.5 km/h
    const reversing = this.ridden && brk && !thr && vF2 < -0.02;
    const hold = this.ridden ? (!reversing && ((av < 0.4 && !thr) || (brk && !thr && av < 0.9)) ? 1 : 0) : 1;   // braked to a crawl: stop and hold (it crept at 2 km/h)
    if (av < 0.6 && a < 0 && !reversing) { fF = 0; fR = 0; }
    if (reversing) { fF = 0; fR = m * THREE.MathUtils.clamp((Math.min(vF2, -0.7) - vF) * 4, -3, 3); }
    // ---- the rider: wanted turn -> steering angle; lean held at the angle that turn needs
    const P = this.P, dir = Math.sign(vF || 1);
    const want = st;
    const rate = want !== 0 && Math.sign(want) === Math.sign(this.steer || want) ? 5.5 : 9;
    this.steer += THREE.MathUtils.clamp(want - this.steer, -rate * dt, rate * dt);
    const R_BAR = P.rBar[0] + P.rBar[1] * av * av;
    // max lean asked for: ~34 deg at 40 km/h, ~40 at 70 (the old bike's 25 / 32 turned wide in town: Diogo 'hard to turn')
    const MAXB = (8 + 36 * (1 - Math.exp(-Math.pow(kmh / 32, 1.4)))) / 57.3;
    const wBar = Math.min(av / R_BAR, P.wBarMax);
    const wLean = G * Math.tan(MAXB) * 1.15 / Math.max(av, 0.5);
    const slow = P.barTo ? 1 - THREE.MathUtils.smoothstep(kmh, P.barTo[0], P.barTo[1]) : 1;
    let wMax = THREE.MathUtils.lerp(wLean, wBar, slow);
    wMax = Math.min(wMax, 1.2 * G * this.gripMul / Math.max(av, 0.5));             // within the tyres' grip (~1.2 g)
    const steerMul = this.pitchB - (this.terrainPitch || 0) > 0.12 ? 0.35 : 1;
    const wT = this.steer * steerMul * wMax * dir;
    const LOCK = P.barLock;
    // Steering. Bars (slow): the angle for the wanted turn. Leaning (fast): the angle the CURRENT lean balances,
    // tan(phi) = v w / g -> w = g tan(phi) / v, tan(d) = w L / v: the turn follows the lean (a bike that turned before
    // it leaned spun out: yaw 2.7 rad/s on a 0.8 command).
    const geoBar = Math.atan(wT * this.L / Math.max(av, 0.3)) * dir;
    const geoLean = Math.atan(this.L * G * Math.tan(THREE.MathUtils.clamp(rollL, -1.1, 1.1)) / Math.max(av * av, 1)) * dir;
    // physics: above jogging pace a turn can only be as tight as the bike is already leaned (steering harder
    // upright slid the rear out), so the bars steer directly only below ~20 km/h
    const barsOnly = 1 - THREE.MathUtils.smoothstep(kmh, 12, 22);
    const geo = THREE.MathUtils.lerp(geoLean, geoBar, barsOnly);
    this.delta = THREE.MathUtils.clamp(THREE.MathUtils.lerp(this.steer * LOCK * 0.9, geo, THREE.MathUtils.smoothstep(av, 0.4, 2.5)), -LOCK, LOCK);
    this.barAngle = this.delta;
    // rear-brake / Space slide: the rear lets go sideways
    const slide = hand && av > 5;
    // balance: the lean this turn needs (physics), less at walking pace (the rider counterweights), the stand / foot
    // lean to the equilibrium of the turn the tyres are ACTUALLY making (tan phi = v w / g): lean and turn always agree;
    // a little of the wanted turn leads it so the bike tips in as you steer
    // the lean: fast, the input asks for the lean of the wanted turn (and the steering follows it); slow (bars), the lean
    // of the turn the tyres are actually making, so lean and turn always balance
    let phiT = THREE.MathUtils.lerp(Math.atan(av * wT / G), Math.atan(av * av3.y / G), barsOnly);
    // MX: the BIKE leans hard under an upright rider (the old bike's 25 deg cap also capped the turn at ~0.47 g: wide
    // corners on the dirt bike); nearly upright only at walking pace
    if (P.leanCapDeg) { const cap = THREE.MathUtils.lerp(P.leanCapDeg[0], 45, THREE.MathUtils.smoothstep(kmh, 8, 35)) / 57.3; phiT = THREE.MathUtils.clamp(phiT, -cap, cap); }
    phiT *= THREE.MathUtils.lerp(1, 0.6, slow * (1 - THREE.MathUtils.smoothstep(kmh, 5, 25)));
    if (!this.ridden) phiT = 0.14;                                  // parked on its side stand
    else if (av < 1.2) phiT = THREE.MathUtils.lerp(-(this.standLean || 0), phiT, av / 1.2);   // a foot down
    // The lean is servoed at the ROLL RATE (velocity level), with the tuned lean spring of Bike (quick when slow,
    // deliberate when fast, a touch of overshoot): a torque-driven lean fought the tyres and weaved. Yaw, pitch,
    // translation, collisions and crashes stay fully physical; while airborne the rider can't hold it as well.
    if (this.ridden || !this.air) {
      const om = (this.air ? 3 : 9.0 / (1 + av / 38)) * (this.ridden ? 1 : 0.6), zeta = 0.62, rateMax = 3.2 / (1 + av / 32);
      this.rollV = this.rollV ?? 0;
      this.rollV = THREE.MathUtils.clamp(this.rollV + (om * om * (phiT - rollL) - 2 * zeta * om * this.rollV) * dt, -rateMax, rateMax);
      const w3 = B.angvel(), along = w3.x * _fw.x + w3.y * _fw.y + w3.z * _fw.z, want = -this.rollV, d = want - along;
      B.setAngvel({ x: w3.x + _fw.x * d, y: w3.y + _fw.y * d, z: w3.z + _fw.z * d }, true);
      // ...about the tyres' contact line, not the centre of mass: the CoM moves with the roll (dv = dw x r), the
      // contact patches stay put (rolling about the CoM dragged the tyres sideways and upset the yaw)
      if (!this.air) {
        const com = B.worldCom(), lv2 = B.linvel(), rx = com.x - t.x, ry = com.y - t.y, rz = com.z - t.z;
        const dx = _fw.x * d, dy = _fw.y * d, dz = _fw.z * d;
        B.setLinvel({ x: lv2.x + (dy * rz - dz * ry), y: lv2.y + (dz * rx - dx * rz), z: lv2.z + (dx * ry - dy * rx) }, true);
      }
    }
    this.roll = rollL;
    // pitch: the rider's weight (Shift back = lift the front; leaning forward over the bars saves a high wheelie)
    _a.set(1, 0, 0).applyQuaternion(this._curQ);                     // the bike's left axis: + torque about it = nose down
    const pitchRel = this.pitchB - (this.terrainPitch || 0);
    let tp = 0;
    if (!this.air) {
      // weight back + clutch slip: the drive's lifting moment ~x1.75 (sport) -> the front comes up from ~6.5 m/s^2 of drive (1st, 2nd)
      if (back && thr && inR) tp -= m * Math.max(0, this.aLong) * ((P.wheelieLift || 1.3) - 1) * 2.5 * this.comH;
      if (back && thr && P.pop && !this._popArmed && av > 1 && pitchRel < 0.15) { this._popArmed = true; tp -= m * P.pop * this.comH * 3; }
      if (!(back && thr)) this._popArmed = false;
      if (pitchRel > 0.3 && !back) tp += m * G * 0.34 * Math.cos(this.pitchB);   // rider over the bars: balance point ~60 deg, not ~49
      // off the gas: his weight goes forward at once (Diogo: the front came down too slowly); eased off over the last
      // ~15 deg and not while the nose already falls fast, so the front lands instead of slamming (it pitched to -26 deg)
      if (!thr && pitchRel > 0.04) {
        const w3 = B.angvel(), fall = w3.x * _a.x + w3.y * _a.y + w3.z * _a.z;   // + = nose going down
        tp += m * G * 0.3 * Math.cos(this.pitchB) * THREE.MathUtils.smoothstep(pitchRel, 0.04, 0.3) * (1 - THREE.MathUtils.smoothstep(fall, 1.5, 3));
      }
    } else {
      tp += (frontLean ? 1 : 0) * m * 2.2 - (back ? 1 : 0) * m * 2.2;   // air: lean back / forward
    }
    if (tp) B.applyTorqueImpulse({ x: _a.x * tp * dt, y: _a.y * tp * dt, z: _a.z * tp * dt }, true);
    // the rider feathers the clutch: the front climbs at most ~45 deg/s (Diogo: wheelies climbed too fast); it slows the
    // rise, it never holds an angle (gravity and the throttle still decide where it goes)
    if (!this.air && pitchRel > 0.05) {
      const w3 = B.angvel(), up = -(w3.x * _a.x + w3.y * _a.y + w3.z * _a.z), cap = thr ? (P.pitchUp ?? 0.8) : 0;   // off the gas it stops rising at once
      if (up > cap) { const d = up - cap; B.setAngvel({ x: w3.x + _a.x * d, y: w3.y + _a.y * d, z: w3.z + _a.z * d }, true); }
    }
    // ---- wheels: suspension, then the tyres
    this.suspension(dt);
    this.tyres(dt, [fF, fR], hold, slide);
    // ---- crashes: the rules of Bike (low-side / high-side), plus what the body itself does
    this.crashChecks(dt, vF, brk);
    const dv = this._lastV ? Math.hypot(lv.x - this._lastV.x, lv.z - this._lastV.z) : 0;
    this._lastV = { x: lv.x, z: lv.z };
    if (!this.downed && this.ridden) {
      if (dv > 6.5 && kmh > 25) this.fall('tumble');                 // hit something hard (wall, car): ~0.66 g in one step = a crash
      else if (Math.abs(rollL) > 1.15 && av > 1) this.fall('low');   // laid down past the tyres
      else if (pitchRel > 1.45) this.fall('tumble');                 // looped
    }
    this.after(dt, vF);
    return vF;
  }

  /** Tyre forces at the two contact patches. Sideways: the impulse that stops the patch sliding (a tyre that rolls
   *  where it points), longitudinal: drive / brakes; together limited by mu x the wheel's load (friction circle).
   *  Rapier's car friction let the yaw run away on two inline wheels (2.2 rad/s on a 0.67 command). */
  /** Each wheel: a ray along the chassis' down from its mount; spring + damper on the compression, pushed into the body
   *  at the contact patch along the road's normal (never pulls). Bump stop at full travel. */
  suspension(dt) {
    const B = this.body, q = this._curQ, t = B.translation();
    const down = new THREE.Vector3(0, -1, 0).applyQuaternion(q), fwd = new THREE.Vector3(0, 0, 1).applyQuaternion(q);
    const RW = this.RW, maxD = this.restLen + RW;
    for (const w of this.wheels) {
      const hp = new THREE.Vector3(0, w.connY, w.z).applyQuaternion(q).add(new THREE.Vector3(t.x, t.y, t.z));
      // The tyre is a CIRCLE: probe its whole footprint (7 rays fore and aft) and keep the shortest suspension any of
      // them allows, so it rolls up a kerb as its edge meets it (one ray hit the kerb face at full speed: 15.7 kN).
      let best = null;
      for (const d of [-0.85, -0.55, -0.25, 0, 0.25, 0.55, 0.85]) {
        const dz = d * RW, o = hp.clone().addScaledVector(fwd, dz);
        const hit = this.W.castRayAndGetNormal(new RAPIER.Ray({ x: o.x, y: o.y, z: o.z }, { x: down.x, y: down.y, z: down.z }), maxD + 0.3, true, undefined, undefined, undefined, B, this.wheelFilter);
        if (!hit) continue;
        const lift = RW - Math.sqrt(RW * RW - dz * dz);              // the circle's edge sits this much above its bottom
        const sLen = hit.timeOfImpact - RW + lift;
        if (sLen < -0.05) continue;                                    // a wall / step taller than the axle: not a contact
        if (!best || sLen < best.s) best = { s: sLen, toi: hit.timeOfImpact, o, n: hit.normal, dz };
      }
      w.sPrev = w.s;
      if (!best || best.s > this.restLen) { w.inC = false; w.s = this.restLen; w.N = 0; w.P = null; continue; }
      w.inC = true;
      w.s = Math.max(this.restLen - w.travel, best.s);
      w.P = best.o.clone().addScaledVector(down, best.toi);
      w.n.set(best.n.x, best.n.y, best.n.z);
      const x = this.restLen - best.s, vC = (w.sPrev - w.s) / dt;    // compression, compression speed
      // digressive damper: full rate to 1 m/s, a third of it beyond (real forks / shocks blow off on sharp hits)
      const av = Math.abs(vC), damp = w.cN * Math.sign(vC) * (Math.min(av, 1) + 0.33 * Math.max(0, av - 1));
      let F = w.kN * x + damp;
      if (best.s < this.restLen - w.travel) F += (this.restLen - w.travel - best.s) * w.kN * 6;   // bump stop
      const along = Math.max(0.2, -down.dot(w.n));
      w.N = Math.max(0, Math.min(F, 2.5e4)) * along;
      if (w.N > 0) B.applyImpulseAtPoint({ x: w.n.x * w.N * dt, y: w.n.y * w.N * dt, z: w.n.z * w.N * dt }, { x: w.P.x, y: w.P.y, z: w.P.z }, true);
    }
  }

  tyres(dt, drive, hold, slide) {
    const B = this.body, m = this.mass, rq = this._curQ;
    const fwB = new THREE.Vector3(0, 0, 1).applyQuaternion(rq), upB = new THREE.Vector3(0, 1, 0).applyQuaternion(rq);
    const com0 = B.worldCom(), com = new THREE.Vector3(com0.x, com0.y, com0.z);
    const W = [];
    for (let i = 0; i < 2; i++) {
      const wh = this.wheels[i];
      if (!wh.inC || !wh.P) continue;
      const P = wh.P, n = wh.n, N = wh.N;
      // wheel heading: the chassis' forward, steered about the chassis' up (front), flattened onto the road
      const f = fwB.clone(); if (i === 0 && this.delta) f.applyAxisAngle(upB, this.delta);
      f.addScaledVector(n, -f.dot(n)).normalize();
      const sd = new THREE.Vector3().crossVectors(n, f).normalize();
      const pt = new THREE.Vector3(P.x, P.y, P.z), r = pt.clone().sub(com);
      // effective mass at the patch along d, MEASURED: a test impulse, the patch's velocity change, taken back (exact
      // whatever Rapier's inertia frame is; computed from principalInertia it came out wrong and the solver blew up)
      const vAt = () => { const lv = B.linvel(), w = B.angvel(); return new THREE.Vector3(lv.x, lv.y, lv.z).add(new THREE.Vector3(w.x, w.y, w.z).cross(r)); };
      const meff = (d) => {
        const v0 = vAt(); B.applyImpulseAtPoint({ x: d.x, y: d.y, z: d.z }, { x: pt.x, y: pt.y, z: pt.z }, true);
        const k = vAt().sub(v0).dot(d); B.applyImpulseAtPoint({ x: -d.x, y: -d.y, z: -d.z }, { x: pt.x, y: pt.y, z: pt.z }, true);
        return k > 1e-6 ? 1 / k : m;
      };
      const mu = (i === 1 && slide ? 0.55 : 1.15) * this.gripMul;
      // the load the tyre grips with: smoothed over ~50 ms (a contact patch doesn't lose its grip in one frame when the
      // suspension rebounds), never below a third of its static share while it touches the road
      const Nst = m * G * (i === 0 ? 0.48 : 0.52);
      this._Ns = this._Ns || [Nst, Nst];
      this._Ns[i] += (N - this._Ns[i]) * Math.min(1, dt / 0.05);
      const Ng = Math.max(this._Ns[i], Nst / 3);
      W.push({ i, pt, r, f, sd, mS: meff(sd), mF: meff(f), lim: mu * Ng * dt, jS: 0, jF: drive[i] * dt, drv: drive[i] * dt });
    }
    // sequential impulses (Gauss-Seidel): each pass re-reads the body's velocity, accumulated impulse clamped to mu N dt
    for (let it = 0; it < 4; it++) {
      for (const T of W) {
        const lv = B.linvel(), w = B.angvel();
        const vP = new THREE.Vector3(lv.x, lv.y, lv.z).add(new THREE.Vector3(w.x, w.y, w.z).cross(T.r));
        let nS = T.jS - vP.dot(T.sd) * T.mS;
        let nF = hold ? T.jF - vP.dot(T.f) * T.mF : T.drv;
        // friction circle, cornering first (traction control / ABS: drive and brakes get the grip that's left, so a
        // held throttle mid-corner doesn't spin the rear out); a Space slide lets the rear go on purpose
        const mag = Math.hypot(nS, nF);
        if (slide && T.i === 1) { if (mag > T.lim) { nS *= T.lim / mag; nF *= T.lim / mag; } }
        else {
          nS = THREE.MathUtils.clamp(nS, -T.lim, T.lim);
          const left = Math.sqrt(Math.max(0, T.lim * T.lim - nS * nS)) * 0.95;
          nF = THREE.MathUtils.clamp(nF, -left, left);
        }
        const dS = nS - T.jS, dF = it === 0 && !hold ? nF : nF - T.jF;
        T.jS = nS; T.jF = nF;
        B.applyImpulseAtPoint({ x: T.sd.x * dS + T.f.x * dF, y: T.sd.y * dS + T.f.y * dF, z: T.sd.z * dS + T.f.z * dF }, { x: T.pt.x, y: T.pt.y, z: T.pt.z }, true);
        if (T.i === 1) this.rearSlip = mag > T.lim;
      }
    }
  }

  /** Book-keeping shared by every state: suspension read-out, wheelie score, spin, what breakables may scale. */
  after(dt, vF) {
    const sF = this.wheels[0].s, sR = this.wheels[1].s;
    this.compF = THREE.MathUtils.clamp(this.staticLen - sF, -this.P.droop, this.P.bump);
    this.compR = THREE.MathUtils.clamp(this.staticLen - sR, -this.P.droop, this.P.bump);
    const cF = this.wheels[0].inC ? this.wheels[0].P : null, cR = this.wheels[1].inC ? this.wheels[1].P : null;
    const t = this._curT;
    this.S = { yF: cF ? cF.y : t.y, yR: cR ? cR.y : t.y, hF: t.y, hR: t.y };
    this.terrainPitch = cF && cR ? Math.atan2(cF.y - cR.y, this.L) : (this.terrainPitch || 0) * 0.9;
    this.pitch = this.downed ? 0 : this.pitchB - this.terrainPitch;
    this.groundOff = (cF && cR ? (cF.y + cR.y) / 2 : t.y) - t.y;
    this.spin += vF / this.RW * dt;
    this.accel = this.aLong || 0;
    if (!this.downed && this.pitch > 0.12) {
      this.wheelieT = (this.wheelieT || 0) + dt; this.wheelieM = (this.wheelieM || 0) + Math.abs(vF) * dt;
      if (this.wheelieT > 0.6 && (this._wToastT = (this._wToastT || 0) - dt) <= 0) { this._wToastT = 0.1; this.game.toast?.(`Cavalo ${this.wheelieT.toFixed(1)} s · ${Math.round(this.wheelieM)} m`); }
    } else if (this.wheelieT > 1) {
      const best = Bike.bestWheelie = Math.max(Bike.bestWheelie || 0, this.wheelieT);
      this.game.toast?.(`Cavalo ${this.wheelieT.toFixed(1)} s · ${Math.round(this.wheelieM)} m${best === this.wheelieT ? ' · novo recorde!' : ` · recorde ${best.toFixed(1)} s`}`);
      this.wheelieT = 0; this.wheelieM = 0;
    } else { this.wheelieT = 0; this.wheelieM = 0; }
    this._vSet = this.vel.clone();
  }

  fall(kind = 'tumble') {
    if (!this._sim) return super.fall(kind);
    if (this.crash > 0 || this.downed) return;
    const lean = this.roll || 0;
    super.fall(kind);
    // the animation fields of the old bike stay at rest: the body does the falling
    this.tumbling = false; this.tumbleR = 0; this.tumbleP = 0; this.hop = 0;
    for (const d of this.discs) d.setCollisionGroups(GROUPS);
    const B = this.body, f = _fw.set(0, 0, 1).applyQuaternion(this._curQ), m = this.mass;
    // high-side: the bike snaps upright and over the outside; low-side: it lies down to the inside (it already leans)
    const k = kind === 'high' ? -Math.sign(lean || 1) * 1.6 : Math.sign(lean || 1) * 0.5;
    B.applyTorqueImpulse({ x: -f.x * k * m * 0.6, y: -f.y * k * m * 0.6, z: -f.z * k * m * 0.6 }, true);
  }

  startRaise() {
    this.downed = false; this.crash = 0; this.raise = 1.0;
    this.ragdollContact(true);
    for (const d of this.discs) d.setCollisionGroups(0);
    const t = this.body.translation(), r = this.body.rotation();
    const gy = this.groundAt(t.x, t.y + 0.5, t.z) ?? t.y;
    this._raise = { from: new THREE.Vector3(t.x, t.y, t.z), q0: new THREE.Quaternion(r.x, r.y, r.z, r.w), to: new THREE.Vector3(t.x, gy + 0.02, t.z),
      q1: new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), this.h) };
    this.body.setBodyType(RAPIER.RigidBodyType.KinematicPositionBased, true);
  }
  tickRaise(dt) {
    this.raise -= dt;
    const R = this._raise, s = THREE.MathUtils.smoothstep(1 - Math.max(0, this.raise), 0, 1);
    const p = R.from.clone().lerp(R.to, s), q = R.q0.clone().slerp(R.q1, s);
    this.body.setNextKinematicTranslation(p); this.body.setNextKinematicRotation(q);
    if (this.raise <= 0) {
      this.body.setBodyType(RAPIER.RigidBodyType.Dynamic, true);
      this.body.setLinvel({ x: 0, y: 0, z: 0 }, true); this.body.setAngvel({ x: 0, y: 0, z: 0 }, true);
      this.raise = 0; this._lastV = null;
    }
  }

  groundAt(x, y, z) {
    const hit = this.W.castRay(new RAPIER.Ray({ x, y: y + 1.4, z }, { x: 0, y: -1, z: 0 }), 6, true, undefined, undefined, undefined, this.body, (c) => !c.parent() || c.parent().isFixed());
    return hit ? y + 1.4 - hit.timeOfImpact : null;
  }

  /** Blend the drawn bike between the last two physics states. */
  interp(alpha) {
    if (!this._sim) return super.interp(alpha);
    this._drawPos.copy(this._prevT).lerp(this._curT, alpha);
    _q.copy(this._prevQ).slerp(this._curQ, alpha);
    _e.setFromQuaternion(_q, 'YZX');            // root yaw -> lean (about forward) -> pitch (about the side axis)
    this.h = _e.y; this.leanA = _e.z;
    this._pitchDraw = -_e.x;
    this.sync();
  }

  place(pos, heading) {
    if (!this._sim) return super.place(pos, heading);
    const B = this.body;
    if (B.bodyType() !== RAPIER.RigidBodyType.Dynamic) B.setBodyType(RAPIER.RigidBodyType.Dynamic, true);
    const q = { x: 0, y: Math.sin(heading / 2), z: 0, w: Math.cos(heading / 2) };
    B.setTranslation({ x: pos.x, y: pos.y + 0.02, z: pos.z }, true); B.setRotation(q, true);
    B.setLinvel({ x: 0, y: 0, z: 0 }, true); B.setAngvel({ x: 0, y: 0, z: 0 }, true);
    this.h = heading; this.vel.set(0, 0); this.crash = 0; this.downed = false; this.raise = 0; this.roll = 0; this.pitch = 0; this.leanA = 0;
    for (const d of this.discs) d.setCollisionGroups(0);
    this.ragdollContact(true);
    this._curT.set(pos.x, pos.y, pos.z); this._prevT.copy(this._curT); this._curQ.set(q.x, q.y, q.z, q.w); this._prevQ.copy(this._curQ);
    this._drawPos.copy(this._curT); this._pitchDraw = 0; this._lastV = null; this._vSet = null;
    this.sync();
  }

  /** Draw: root (position, yaw) -> lean -> pivot (pitch at the rear axle) -> model, placed so that the drawn bike
   *  is exactly the body's transform (the pitch pivot sits at the rear axle, the body turns about its origin). */
  sync() {
    if (!this._sim) return super.sync();
    const pitchD = this._pitchDraw ?? 0;
    // rider.js zeroes leanA / pitch for a moment to measure poses on an upright bike: honour that
    const lean = this.leanA, pz = this.pitch === 0 && this.leanA === 0 ? 0 : pitchD;
    const HL = this.L / 2;
    this.pivot.position.set(0, 0, -HL); this.model.position.set(0, 0, HL);
    this.lean.rotation.set(0, 0, lean);
    this.pivot.rotation.set(-pz, 0, 0);
    this.root.rotation.set(0, this.h, 0);
    // root = body origin - Ryz * pp + Rfull * pp  (pp = the pivot's offset in the lean frame)
    _pp.set(0, 0, -HL);
    _q.setFromEuler(_e.set(-pz, this.h, lean, 'YZX'));
    _q2.setFromEuler(_e.set(0, this.h, lean, 'YZX'));
    _v.copy(_pp).applyQuaternion(_q2).negate().add(_a.copy(_pp).applyQuaternion(_q));
    this.root.position.copy(this._drawPos).add(_v);
    this.front.position.y = this.front.userData.y0 + (this.compF || 0) / this.SC;
    this.rear.position.y = this.rear.userData.y0 + (this.compR || 0) / this.SC;
    this.front.userData.spin.rotation.x = this.spin; this.rear.userData.spin.rotation.x = this.spin;
    if (!this.model.userData.real) this.front.rotation.y = this.barAngle || 0;
    if (this.bars) this.bars.rotation.y = this.barAngle || 0;
  }
}
