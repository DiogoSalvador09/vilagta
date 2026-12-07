// The car's own physics (Diogo 7 Dec 2026: "a full rebuild of the physics of the car only"). It replaces Rapier's
// DynamicRayCastVehicleController, whose built-in tyre friction, suspension and engine impulses fought the tyre model
// layered on top of it (front tyres scrubbing in plain turns, a rear wheel lifted off under braking, a ~40 km/h cap
// accelerating through a turn). Rapier now only carries the body, its collisions and the rays.
//
// The method, as game cars are built (Toyful Games, "Making Custom Car Physics in Unity (for Very Very Valet)"; GTA V's
// handling as the modding docs describe it: a rigid body on four sprung wheels, a slip-curve tyre, grip by load):
// one rigid body; at each wheel a ray down to the road and three forces applied at that wheel:
//   1. suspension: a preloaded damped spring along the ray (offset x stiffness - velocity x damping), with real droop
//      (the wheel can hang ~12 cm below its ride height before it leaves the road), a bump stop, anti-roll bars;
//   2. sideways grip: the force that cancels the tyre's sideways velocity, limited to grip x the load on that tyre;
//      the grip comes from a curve of how much of the tyre's velocity is sideways (full while it rolls, falling off
//      once it really slides);
//   3. drive / brake along the rolling direction (engine force on the driven wheels; brakes cancel the rolling
//      velocity up to a maximum), sharing the tyre's grip with the sideways force (friction circle).
// The accessors mirror the Rapier controller's (wheelIsInContact, wheelContactPoint, wheelSuspensionLength...) so the
// car's visuals, the skid marks, the cockpit and the rest read it unchanged.
import * as THREE from 'three';
import type RAPIER from '@dimforge/rapier3d-compat';
import type { Physics } from './physics';

/** The car's chassis and tyres (metres, newtons, kg; per wheel unless said). */
export interface RayCarTune {
  /** the spring's free length (preloaded: longer than the ride length), the most it extends (droop), the bump stop */
  springLen: number; maxLen: number; bumpLen: number;
  /** spring stiffness N/m, damper N s/m (front, rear) */
  kF: number; kR: number; cF: number; cR: number;
  /** anti-roll bars, N per metre of difference across the axle */
  arbF: number; arbR: number;
  /** peak grip (x load), front / rear */
  muF: number; muR: number;
  /** grip factor by how much of the tyre's velocity is sideways (0 rolling .. 1 fully sideways) */
  curve: [number, number][];
  /** handbrake force per rear wheel (it locks them: a locked tyre slides and loses its sideways grip) */
  handF: number;
  /** grip share of the rears while the handbrake holds them locked (GTA: they slide on the low side of the curve, so
   *  the tail swings without the car stopping dead) */
  handMu: number;
  /** the sideways tyre force acts this far above the road (GTA's roll-centre height: less body roll, no tipping
   *  onto two wheels at GTA grip) */
  rcH: number;
  /** the drive / brake force acts this far above the road (anti-dive / anti-squat: GTA's cars barely nod) */
  pcH: number;
  /** most brake force per wheel, front / rear */
  brakeF: number; brakeR: number;
  /** rolling resistance (x load) */
  roll: number;
}

interface Wheel {
  conn: THREE.Vector3; radius: number; front: boolean; driven: boolean;
  steer: number; engine: number; brake: number;
  contact: boolean; len: number; point: THREE.Vector3; normal: THREE.Vector3; load: number;
  rot: number; sideImp: number; fwdImp: number; slideV: number; spinning: boolean;
  /** driven wheels: the tyre's surface speed (m/s) and whether it's sliding on the road (wheelspin / locked) */
  ws: number; sliding: boolean;
  /** driven wheels: wheel + drivetrain inertia at the wheel (kg m^2; the engine's share depends on the gear) */
  inertia: number;
}

const _hp = new THREE.Vector3(), _up = new THREE.Vector3(), _fw = new THREE.Vector3(), _wf = new THREE.Vector3(), _ws = new THREE.Vector3();
const _r = new THREE.Vector3(), _v = new THREE.Vector3(), _v2 = new THREE.Vector3(), _q = new THREE.Quaternion();

export class RayCar {
  readonly wheels: Wheel[] = [];
  /** grip multiplier per wheel from the surface under it (sim/surface.ts), set each step by the car */
  surface = [1, 1, 1, 1];
  handbrake = false;
  /** the rears' grip while they slide sideways (drift mode on the throttle, set by the car; 1 = normal) */
  rearSlideGrip = 1;
  /** the rears' grip on top of everything (GTA's low-speed traction loss: a little wheelspin off the line) */
  rearGripMul = 1;
  /** wheelspin limit for a slide (a keyboard can't feather the throttle): the driven tyre's surface speed stays under
   *  road speed x this + 3 m/s (0 = no limit; set by the car in drift mode) */
  spinCap = 0;
  /** traction control: the drive never asks a tyre for more than its grip (off for a burnout) */
  tc = true;
  constructor(private phys: Physics, private body: RAPIER.RigidBody, public tune: RayCarTune) {}

  addWheel(conn: { x: number; y: number; z: number }, radius: number, front: boolean, driven: boolean) {
    this.wheels.push({
      conn: new THREE.Vector3(conn.x, conn.y, conn.z), radius, front, driven, steer: 0, engine: 0, brake: 0,
      contact: false, len: this.tune.maxLen, point: new THREE.Vector3(), normal: new THREE.Vector3(0, 1, 0), load: 0,
      rot: 0, sideImp: 0, fwdImp: 0, slideV: 0, spinning: false, ws: 0, sliding: false, inertia: 1.2,
    });
  }

  /** The length the suspension rests at under `load` N (for the ride height). */
  restLen(load: number, front: boolean) { return this.tune.springLen - load / (front ? this.tune.kF : this.tune.kR); }

  step(dt: number) {
    const T = this.tune, R = this.phys.R, world = this.phys.world, body = this.body;
    const t = body.translation(), rq = body.rotation(), lv = body.linvel(), av = body.angvel(), com = body.worldCom();
    const q = _q.set(rq.x, rq.y, rq.z, rq.w);
    const up = _up.set(0, 1, 0).applyQuaternion(q), fwdC = _fw.set(0, 0, 1).applyQuaternion(q);
    const mass = body.mass(), Iy = Math.max(1, body.principalInertia().y);
    const pv = (p: THREE.Vector3, out: THREE.Vector3) => {   // the body's velocity at a point (v + w x r)
      _r.set(p.x - com.x, p.y - com.y, p.z - com.z);
      return out.set(lv.x + av.y * _r.z - av.z * _r.y, lv.y + av.z * _r.x - av.x * _r.z, lv.z + av.x * _r.y - av.y * _r.x);
    };
    // ---- 1. rays and springs ----
    const force = [0, 0, 0, 0];
    for (let i = 0; i < this.wheels.length; i++) {
      const w = this.wheels[i];
      _hp.copy(w.conn).applyQuaternion(q).add(_v.set(t.x, t.y, t.z));
      const ray = new R.Ray({ x: _hp.x, y: _hp.y, z: _hp.z }, { x: -up.x, y: -up.y, z: -up.z });
      const hit = world.castRayAndGetNormal(ray, T.maxLen + w.radius, true, undefined, undefined, undefined, body);
      if (hit) {
        w.contact = true;
        w.len = Math.max(0, hit.timeOfImpact - w.radius);
        w.point.copy(_hp).addScaledVector(up, -hit.timeOfImpact);
        w.normal.set(hit.normal.x, hit.normal.y, hit.normal.z);
        const vUp = pv(_hp, _v).dot(up);
        const k = w.front ? T.kF : T.kR, c = w.front ? T.cF : T.cR;
        let f = k * (T.springLen - w.len) - c * vUp;
        if (w.len < T.bumpLen) f += k * 6 * (T.bumpLen - w.len);   // bump stop
        force[i] = Math.max(0, f);
      } else { w.contact = false; w.len = T.maxLen; force[i] = 0; }
    }
    // anti-roll bars: the more compressed side of an axle pushed up, the other pulled down by the difference
    for (const [a, b, k] of [[0, 1, T.arbF], [2, 3, T.arbR]] as const) {
      const A = this.wheels[a], B = this.wheels[b];
      if (!A || !B || !A.contact || !B.contact) continue;
      const d = (B.len - A.len) * k;
      force[a] = Math.max(0, force[a] + d); force[b] = Math.max(0, force[b] - d);
    }
    let sumLoad = 0;
    for (let i = 0; i < this.wheels.length; i++) {
      const w = this.wheels[i];
      w.load = force[i]; sumLoad += force[i];
      if (force[i] > 0) {
        _hp.copy(w.conn).applyQuaternion(q).add(_v.set(t.x, t.y, t.z));
        const j = force[i] * dt;
        body.applyImpulseAtPoint({ x: up.x * j, y: up.y * j, z: up.z * j }, { x: _hp.x, y: _hp.y, z: _hp.z }, true);
      }
    }
    // ---- 2 + 3. tyres: sideways grip, drive and brakes, one grip budget each ----
    // A tyre either grips (its surface turns with the road: the forces are what keeps it rolling straight, up to the
    // grip) or slides. A driven wheel slides when the engine or the handbrake asks more than the grip: it then spins
    // at its own speed (ws, from the engine's torque, the road's drag and the brakes), and the road's force points
    // against the patch's slide, so a wheel spinning hard has little sideways grip left. That is a drift: more
    // throttle, more wheelspin, more angle; lift and the rears hook up again.
    for (let i = 0; i < this.wheels.length; i++) {
      const w = this.wheels[i];
      w.sideImp = 0; w.fwdImp = 0; w.slideV = 0; w.spinning = false;
      if (!w.contact || w.load <= 0) {   // in the air: a driven wheel spins up / down freely
        if (w.driven) w.ws += (w.engine - Math.sign(w.ws) * Math.min(Math.abs(w.ws) * w.inertia / (w.radius * w.radius) / dt, w.brake * T.brakeR + (this.handbrake ? T.handF : 0))) * w.radius * w.radius / w.inertia * dt;
        w.rot += (w.driven ? w.ws : 0) / w.radius * dt;
        continue;
      }
      const n = w.normal;
      _wf.copy(fwdC).applyAxisAngle(up, w.steer); _wf.addScaledVector(n, -_wf.dot(n)).normalize();
      _ws.crossVectors(n, _wf).normalize();   // the wheel's left
      const vp = pv(w.point, _v);
      const vF = vp.dot(_wf), vS = vp.dot(_ws);
      const share = sumLoad > 0 ? mass * w.load / sumLoad : mass / 4;   // the mass this tyre carries
      // the effective mass for a push across / along the tyre: its share of the mass AND the car's turn about its
      // centre (a sideways push at a wheel also yaws the car: without the inertia the four corrections overshot the
      // yaw together and it spun, measured)
      _r.set(w.point.x - com.x, w.point.y - com.y, w.point.z - com.z);
      const lS = _v2.crossVectors(_r, _ws).dot(up), lF = _v2.crossVectors(_r, _wf).dot(up);
      const mS = 1 / (1 / share + lS * lS / Iy), mF = 1 / (1 / share + lF * lF / Iy);
      const peak = (w.front ? T.muF : T.muR * this.rearGripMul) * this.surface[i];
      const hand = this.handbrake && !w.front;
      const bMax = (w.brake * (w.front ? T.brakeF : T.brakeR)) + (hand ? T.handF : 0);
      let fL = 0, fS = 0;
      if (!w.sliding) {
        // ---- gripping ----
        const slipX = Math.abs(vS) / Math.max(1.5, Math.hypot(vF, vS));
        const fMax = peak * curve(T.curve, slipX) * w.load * (!w.front && slipX > 0.15 ? this.rearSlideGrip : 1);
        fS = -vS * mS / dt;   // sideways: cancel the slide
        let drive = w.engine;
        if (w.driven && this.tc && Math.abs(drive) > fMax * 0.95) drive = Math.sign(drive) * fMax * 0.95;
        const stop = -vF * mF / dt;   // brakes cancel the rolling velocity, up to their maximum
        let fB = THREE.MathUtils.clamp(stop, -bMax, bMax);
        if (w.engine === 0 && bMax === 0) fB += THREE.MathUtils.clamp(stop, -T.roll * w.load, T.roll * w.load);
        fL = drive + fB;
        if (w.driven && ((Math.abs(fL) > fMax && Math.abs(drive) > fMax) || (hand && Math.abs(vF) > 1))) {
          w.sliding = true; w.ws = vF;   // asks more than the grip: it breaks loose (the slide below takes over)
        } else {
          // the friction circle: along and across share one grip. Under power the drive keeps its share and the side
          // gets what's left (past the grip it's wheelspin: the slide above). Braking scales both down together, as ABS
          // keeps a tyre working (the E46 has it): with the brake taking all the grip, a steered front wheel became a
          // pure brake pointing across the car and pushed the nose the OTHER way (Diogo 7 Dec: "S + D at speed, it goes
          // the opposite direction when the front wheels lock up").
          if (Math.hypot(fL, fS) > fMax) {
            if (Math.abs(drive) > Math.abs(fB)) {
              if (Math.abs(fL) >= fMax) { fL = Math.sign(fL) * fMax; fS = 0; }
              else fS = Math.sign(fS) * Math.sqrt(fMax * fMax - fL * fL);
            } else {
              // (ABS: up to 80% of the grip brakes, the rest, at least 60%, still steers; scaled evenly the steering
              // demand took nearly all of it and the car barely slowed in a turn, 0.6 g measured)
              fL = Math.sign(fL) * Math.min(Math.abs(fL), 0.8 * fMax);
              fS = Math.sign(fS) * Math.min(Math.abs(fS), Math.sqrt(fMax * fMax - fL * fL));
            }
          }
          if (slipX > 0.3) w.slideV = Math.abs(vS);   // (a tyre at its working angle doesn't mark)
          w.ws = vF;
        }
      }
      if (w.sliding) {
        // ---- sliding (driven wheel spinning or locked) ----
        const sx = vF - w.ws;   // the patch's slide along the road (negative = wheelspin)
        const slip = Math.hypot(sx, vS);
        const x = Math.min(1, slip / Math.max(2, Math.abs(w.ws), Math.hypot(vF, vS)));
        const fMax = peak * curve(T.curve, Math.max(0.18, x)) * w.load * (Math.abs(vS) > 0.15 * Math.hypot(vF, vS) ? this.rearSlideGrip : 1) * (hand ? T.handMu : 1);
        fL = slip > 1e-3 ? -fMax * sx / slip : 0;
        fS = slip > 1e-3 ? -fMax * vS / slip : 0;
        fS = THREE.MathUtils.clamp(fS, -Math.abs(vS) * mS / dt, Math.abs(vS) * mS / dt);   // never past stopping it
        // the wheel: engine torque in, the road's drag and the brakes out (as forces at the tyre's radius)
        const mw = w.inertia / (w.radius * w.radius);
        const before = w.ws - vF;
        w.ws += (w.engine - fL) / mw * dt;
        if (this.spinCap > 0 && w.engine > 0) w.ws = Math.min(w.ws, Math.hypot(vF, vS) * this.spinCap + 1.5);
        const bd = bMax / mw * dt;
        w.ws = Math.abs(w.ws) <= bd ? 0 : w.ws - Math.sign(w.ws) * bd;
        // back to gripping once it turns with the road again and isn't asked for more than the grip
        const after = w.ws - vF;
        if ((Math.sign(after) !== Math.sign(before) || Math.abs(after) < 0.3) && Math.abs(w.engine) <= fMax && !(hand && Math.abs(vF) > 1)) {
          w.sliding = false; w.ws = vF;
        }
        w.spinning = w.ws - vF > 1.5;
        w.slideV = slip;
      }
      w.sideImp = fS * dt; w.fwdImp = fL * dt;
      // along: at the contact patch; across: at the roll centre (rcH up)
      _hp.copy(w.point).addScaledVector(up, T.pcH);
      body.applyImpulseAtPoint({ x: _wf.x * fL * dt, y: _wf.y * fL * dt, z: _wf.z * fL * dt }, { x: _hp.x, y: _hp.y, z: _hp.z }, true);
      _hp.copy(w.point).addScaledVector(up, T.rcH);
      body.applyImpulseAtPoint({ x: _ws.x * fS * dt, y: _ws.y * fS * dt, z: _ws.z * fS * dt }, { x: _hp.x, y: _hp.y, z: _hp.z }, true);
      w.rot += w.ws / w.radius * dt;
    }
  }

  // ---- the Rapier controller's accessors (read by the car's visuals, skids, cockpit, spray, police) ----
  currentVehicleSpeed() { const v = this.body.linvel(), r = this.body.rotation(); _fw.set(0, 0, 1).applyQuaternion(_q.set(r.x, r.y, r.z, r.w)); return v.x * _fw.x + v.y * _fw.y + v.z * _fw.z; }
  wheelIsInContact(i: number) { return !!this.wheels[i]?.contact; }
  wheelContactPoint(i: number) { const w = this.wheels[i]; return w?.contact ? { x: w.point.x, y: w.point.y, z: w.point.z } : null; }
  wheelContactNormal(i: number) { const w = this.wheels[i]; return w ? { x: w.normal.x, y: w.normal.y, z: w.normal.z } : null; }
  wheelChassisConnectionPointCs(i: number) { const w = this.wheels[i]; return w ? { x: w.conn.x, y: w.conn.y, z: w.conn.z } : null; }
  setWheelChassisConnectionPointCs(i: number, p: { x: number; y: number; z: number }) { this.wheels[i]?.conn.set(p.x, p.y, p.z); }
  wheelSuspensionLength(i: number) { return this.wheels[i]?.len ?? null; }
  wheelSuspensionRestLength(i: number) { return this.tune.springLen; }
  wheelSuspensionForce(i: number) { return this.wheels[i]?.load ?? null; }
  wheelSteering(i: number) { return this.wheels[i]?.steer ?? null; }
  setWheelSteering(i: number, a: number) { const w = this.wheels[i]; if (w) w.steer = a; }
  wheelRotation(i: number) { return this.wheels[i]?.rot ?? null; }
  wheelRadius(i: number) { return this.wheels[i]?.radius ?? null; }
  setWheelRadius(i: number, r: number) { const w = this.wheels[i]; if (w) w.radius = r; }
  wheelEngineForce(i: number) { return this.wheels[i]?.engine ?? null; }
  setWheelEngineForce(i: number, f: number) { const w = this.wheels[i]; if (w) w.engine = f; }
  wheelBrake(i: number) { return this.wheels[i]?.brake ?? null; }
  setWheelBrake(i: number, b: number) { const w = this.wheels[i]; if (w) w.brake = b; }
  wheelSideImpulse(i: number) { return this.wheels[i]?.sideImp ?? null; }
  wheelForwardImpulse(i: number) { return this.wheels[i]?.fwdImp ?? null; }
}

/** A piecewise-linear lookup (x ascending). */
function curve(c: [number, number][], x: number): number {
  if (x <= c[0][0]) return c[0][1];
  for (let i = 1; i < c.length; i++) if (x <= c[i][0]) { const [a, fa] = c[i - 1], [b, fb] = c[i]; return fa + (fb - fa) * (x - a) / (b - a); }
  return c[c.length - 1][1];
}
