// Physics ragdolls for knocked-down people (car hits, shots, the punch finisher). Built from the person's
// CURRENT animated pose: 11 capsules (pelvis, chest, head, upper/lower arms, thighs, calves) on Rapier
// joints, spherical at the hips, shoulders, waist and neck, hinges with limits at the knees and elbows (they
// only fold the human way). Mass split per Dempster's segment table (~70 kg). Each frame the bones' world
// rotations are copied back from the bodies; fingers and feet keep their last pose. Ragdoll parts collide
// with the town (terrain heightfield, buildings) and vehicles, not with each other.
import * as THREE from 'three';
import type { Physics } from './physics';

type RB = ReturnType<Physics['world']['createRigidBody']>;

interface PartDef { name: string; bone: string; from: string; to: string | null; r: number; mass: number; parent: string | null; hinge?: 'knee' | 'elbow' | 'hip' }
const PARTS: PartDef[] = [
  { name: 'pelvis', bone: 'pelvis', from: 'pelvis', to: 'spine_02', r: 0.13, mass: 11, parent: null },
  { name: 'chest', bone: 'spine_02', from: 'spine_02', to: 'neck_01', r: 0.14, mass: 24, parent: 'pelvis' },
  { name: 'head', bone: 'neck_01', from: 'neck_01', to: null, r: 0.1, mass: 5.5, parent: 'chest' },
  { name: 'thigh_l', bone: 'thigh_l', from: 'thigh_l', to: 'calf_l', r: 0.075, mass: 7, parent: 'pelvis', hinge: 'hip' },
  { name: 'thigh_r', bone: 'thigh_r', from: 'thigh_r', to: 'calf_r', r: 0.075, mass: 7, parent: 'pelvis', hinge: 'hip' },
  { name: 'calf_l', bone: 'calf_l', from: 'calf_l', to: 'foot_l', r: 0.058, mass: 4, parent: 'thigh_l', hinge: 'knee' },
  { name: 'calf_r', bone: 'calf_r', from: 'calf_r', to: 'foot_r', r: 0.058, mass: 4, parent: 'thigh_r', hinge: 'knee' },
  { name: 'upperarm_l', bone: 'upperarm_l', from: 'upperarm_l', to: 'lowerarm_l', r: 0.05, mass: 2, parent: 'chest' },
  { name: 'upperarm_r', bone: 'upperarm_r', from: 'upperarm_r', to: 'lowerarm_r', r: 0.05, mass: 2, parent: 'chest' },
  { name: 'lowerarm_l', bone: 'lowerarm_l', from: 'lowerarm_l', to: 'hand_l', r: 0.045, mass: 1.6, parent: 'upperarm_l', hinge: 'elbow' },
  { name: 'lowerarm_r', bone: 'lowerarm_r', from: 'lowerarm_r', to: 'hand_r', r: 0.045, mass: 1.6, parent: 'upperarm_r', hinge: 'elbow' },
];
/** Biped (Rocketbox Bip01) bone -> the part names above (Quaternius / UE mannequin). */
const BIPED: Record<string, string> = {
  Bip01_Pelvis: 'pelvis', Bip01_Spine1: 'spine_02', Bip01_Neck: 'neck_01', Bip01_Head: 'Head',
  Bip01_L_Thigh: 'thigh_l', Bip01_L_Calf: 'calf_l', Bip01_L_Foot: 'foot_l', Bip01_R_Thigh: 'thigh_r', Bip01_R_Calf: 'calf_r', Bip01_R_Foot: 'foot_r',
  Bip01_L_UpperArm: 'upperarm_l', Bip01_L_Forearm: 'lowerarm_l', Bip01_L_Hand: 'hand_l', Bip01_R_UpperArm: 'upperarm_r', Bip01_R_Forearm: 'lowerarm_r', Bip01_R_Hand: 'hand_r',
};
/** Ragdoll membership bit 3 (0x0008); collides with everything (town, cars, bike wheels, the player) except
 *  other ragdoll parts. Exported so the bike's wheel rays can treat bodies as ground. */
export const RAGDOLL_BIT = 0x0008;
const GROUPS = (RAGDOLL_BIT << 16) | (0xffff & ~RAGDOLL_BIT);

interface Part {
  def: PartDef; bone: THREE.Bone; body: RB; qOff: THREE.Quaternion; pOff: THREE.Vector3; q0: THREE.Quaternion; p0: THREE.Vector3;
  /** Active ragdoll: the parent part, this segment's axis in the parent's frame at the hit (the pose the muscles
   *  hold), rough inertia about the joint (kg m^2) and the joint's peak torque (N m). */
  parent: Part | null; rest: THREE.Vector3; I: number; maxT: number;
  /** This segment's frame in its body's frame (X right, Y along the segment) and its direction there: the trunk,
   *  head and arms are built in the pelvis's orientation (see ALIGNED), their capsules turned inside them. */
  seg: THREE.Quaternion; axis: THREE.Vector3;
}

/** Built in the pelvis's orientation at the hit, so every joint between them starts at zero and Rapier's own joint
 *  limits (measured from where the two bodies' frames line up) mean "this far from the pose at the hit". */
const ALIGNED = new Set(['chest', 'head', 'upperarm_l', 'upperarm_r', 'lowerarm_l', 'lowerarm_r']);
/** Ball-joint ranges from the pose at the hit (rad, +-), per axis of the pelvis frame (X across the hips, Y along
 *  the body, Z front-back), a little inside adult ranges of motion. Without limits the head, trunk and arms spun
 *  freely (QA: head twisted 150-165 deg, arms 170-180, trunk 120): the body twisted like a rag. */
const RANGE: Record<string, [number, number, number]> = { chest: [0.6, 0.5, 0.4], head: [0.75, 0.9, 0.55], upperarm: [1.5, 1.0, 1.4] };

/** What hit them, where, and whether it was fatal (fatal: the muscles let go; otherwise they fight it and get up). */
export interface HitOpts { at?: THREE.Vector3; lethal?: boolean; kind?: 'car' | 'shot' | 'punch' | 'thrown'; spin?: THREE.Vector3 }

/** Peak joint torques (N m), from adult isometric strength data (knee extension ~200, hip ~150-250, trunk ~200,
 *  shoulder ~50-60, elbow ~40-60, neck ~20-30), a little under the maxima: people reacting, not lifting. */
const MAX_T: Record<string, number> = { chest: 170, head: 22, thigh: 150, calf: 110, upperarm: 45, lowerarm: 28 };
const Y = new THREE.Vector3(0, 1, 0);
type Mode = 'stagger' | 'air' | 'fall' | 'ground';

export class Ragdoll {
  parts: Part[] = [];
  age = 0;
  still = 0;
  alive = true;
  private skinned: THREE.SkinnedMesh[] = [];
  /** Behaviour (Euphoria-style): stagger (muscles + balance fight the blow) -> air (thrown: arms and legs flail)
   *  -> fall (arms reach out to break it, chin tucked on a backward fall) -> ground (fatal: limp; else writhing,
   *  holding the hurt part, until they get up). */
  mode: Mode = 'stagger';
  modeT = 0;
  readonly lethal: boolean;
  /** Muscle tone 0..1 (eased), pelvis height over the ground, seconds the body has lain still. */
  tone = 0.85;
  clear = 1;
  calm = 0;
  private tStag: number;
  private buckle: 'l' | 'r' | null = null;
  private hitPart = '';
  private seed = Math.random() * 10;
  private thrown = false;
  private landed = false;
  private landedT = 0;
  private allBones: THREE.Object3D[] = [];
  private lift = 0;

  /** `hard`: the blow lands on the legs (a car) instead of the chest/head. */
  constructor(private phys: Physics, root: THREE.Object3D, vel: THREE.Vector3, hard: boolean, opts: HitOpts = {}) {
    const kind = opts.kind ?? (hard ? 'car' : 'punch');
    this.thrown = kind === 'thrown';
    this.lethal = !!opts.lethal;
    // a slow car shoves (they stagger, fighting for balance); a fast one takes the legs at once
    this.tStag = kind === 'punch' ? 0.4 : kind === 'shot' ? (this.lethal ? 0.14 : 0.3) : vel.length() < 6 ? 0.35 : 0.1;
    const R = phys.R, W = phys.world;
    const bones = new Map<string, THREE.Bone>();
    root.traverse((o) => { if ((o as THREE.Bone).isBone) this.allBones.push(o); });
    root.traverse((o) => {
      // Rocketbox (Biped) skeletons answer to the same part names (ALIAS)
      if ((o as THREE.Bone).isBone && !bones.has(o.name)) { bones.set(o.name, o as THREE.Bone); if (BIPED[o.name] && !bones.has(BIPED[o.name])) bones.set(BIPED[o.name], o as THREE.Bone); }
      if ((o as THREE.SkinnedMesh).isSkinnedMesh) this.skinned.push(o as THREE.SkinnedMesh);
    });
    for (const d of PARTS) if (!bones.get(d.bone) || !bones.get(d.from) || (d.to && !bones.get(d.to))) throw new Error('ragdoll: missing bone ' + d.name);
    root.updateMatrixWorld(true);
    // Walkers stand on the LiDAR terrain + 13 cm, but the physical pavement slabs can sit higher: feet that start
    // inside a kerb get shot out by the solver (legs whipping up at 20+ rad/s). Lift the whole body just clear of
    // the real ground under every limb first.
    const raw = (n: string) => bones.get(n)!.getWorldPosition(new THREE.Vector3());
    const fixedOnly = (c: { parent(): { isFixed(): boolean } | null }) => { const p = c.parent(); return !p || p.isFixed(); };
    let lift = 0;
    for (const d of PARTS) {
      for (const n of [d.from, d.to]) {
        if (!n) continue;
        const pt = raw(n);
        const hit = W.castRay(new R.Ray({ x: pt.x, y: pt.y + 1.2, z: pt.z }, { x: 0, y: -1, z: 0 }), 2.5, true, undefined, undefined, undefined, undefined, fixedOnly as never);
        if (hit) lift = Math.max(lift, pt.y + 1.2 - hit.timeOfImpact - (pt.y - d.r) + 0.015);
      }
    }
    lift = Math.min(lift, 0.5);
    const wp = (n: string) => raw(n).add(new THREE.Vector3(0, lift, 0));
    // Body frames: Y along the segment, X = the person's right, so knee/elbow hinges share one local axis.
    const pel = wp('pelvis'), up = wp('neck_01').sub(pel).normalize();
    const right = wp('thigh_r').sub(wp('thigh_l')).normalize();
    const fwd = new THREE.Vector3().crossVectors(right, up).normalize();
    const byName = new Map<string, Part>();
    let pelvisQ: THREE.Quaternion | null = null;
    const xOf = new Map<string, THREE.Vector3>();
    for (const d of PARTS) {
      const a = wp(d.from);
      let b: THREE.Vector3;
      if (d.to) b = wp(d.to);
      else b = wp('Head').add(wp('Head').sub(a).normalize().multiplyScalar(0.2));   // head: neck to crown
      const seg = b.clone().sub(a), len = Math.max(0.05, seg.length());
      // The pelvis frame points DOWN (a capsule is symmetric), like the thighs: so a hip hinge's angle is 0
      // standing straight and its limits mean flexion / extension, not angles near 180 deg.
      let y = seg.normalize().multiplyScalar(d.name === 'pelvis' ? -1 : 1);
      let x: THREE.Vector3;
      if (d.hinge && d.parent && xOf.has(d.parent)) {
        // A hinge child uses its parent's EXACT hinge axis, its capsule laid in the plane that axis allows: if the
        // two axes differ at all at creation the solver snaps them together (limbs whipping at 40-80 rad/s).
        x = xOf.get(d.parent)!.clone();
        y = y.addScaledVector(x, -y.dot(x));
        if (y.lengthSq() < 1e-4) y = up.clone().negate();
        y.normalize();
        b = a.clone().addScaledVector(y, len);
      } else {
        x = right.clone().addScaledVector(y, -right.dot(y));
        if (x.lengthSq() < 1e-4) x.copy(fwd).addScaledVector(y, -fwd.dot(y));
        x.normalize();
      }
      xOf.set(d.name, x);
      const z = new THREE.Vector3().crossVectors(x, y);
      const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z));
      const mid = a.clone().add(b).multiplyScalar(0.5);
      // the body's orientation: its segment's frame, or for ALIGNED parts the pelvis's (the capsule turned inside it)
      const qb = ALIGNED.has(d.name) && pelvisQ ? pelvisQ.clone() : q;
      if (d.name === 'pelvis') pelvisQ = q.clone();
      const segQ = qb.clone().invert().multiply(q);
      const body = W.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(mid.x, mid.y, mid.z).setRotation(qb)
        .setLinearDamping(0.12).setAngularDamping(3.5).setCcdEnabled(true));   // every part: fast limbs went through the floor (QA)
      // extra solver passes for the ragdoll's own joints: thrown into a wall at speed the limbs pulled apart and
      // twisted (rubbery legs, QA 4 Dec); only these ~14 bodies, only while someone is down
      (body as unknown as { setAdditionalSolverIterations?: (n: number) => void }).setAdditionalSolverIterations?.(6);
      const hh = Math.max(0.01, len / 2 - d.r);
      const vol = Math.PI * d.r * d.r * (2 * hh + (4 / 3) * d.r);
      W.createCollider(R.ColliderDesc.capsule(hh, d.r).setRotation({ x: segQ.x, y: segQ.y, z: segQ.z, w: segQ.w }).setDensity(d.mass / vol).setFriction(0.8).setRestitution(0.05).setCollisionGroups(GROUPS), body);
      const bone = bones.get(d.bone)!;
      const bq = bone.getWorldQuaternion(new THREE.Quaternion());
      const qOff = qb.clone().invert().multiply(bq);
      const pOff = wp(d.bone).sub(mid).applyQuaternion(qb.clone().invert());
      const parent = d.parent ? byName.get(d.parent)! : null;
      const rest = y.clone();
      if (parent) { const r = parent.body.rotation(); rest.applyQuaternion(new THREE.Quaternion(r.x, r.y, r.z, r.w).invert()); }
      const kids = PARTS.filter((c) => c.parent === d.name).reduce((m, c) => m + c.mass, 0) + (d.name === 'chest' ? 7.2 : d.name === 'thigh_l' || d.name === 'thigh_r' ? 1.2 : 0);
      const part: Part = { def: d, bone, body, qOff, pOff, q0: bone.quaternion.clone(), p0: bone.position.clone(),
        parent, rest, I: Math.max(0.03, (d.mass + kids) * len * len * 0.35), maxT: MAX_T[d.name.replace(/_[lr]$/, '')] ?? 40,
        seg: segQ, axis: new THREE.Vector3(0, 1, 0).applyQuaternion(segQ) };
      this.parts.push(part); byName.set(d.name, part);
      // Joint at the segment's start, anchored in both bodies' frames.
      if (d.parent) {
        const pp = byName.get(d.parent)!;
        const pt = pp.body.translation(), pr = pp.body.rotation();
        const pq = new THREE.Quaternion(pr.x, pr.y, pr.z, pr.w);
        const jointAt = a;
        const a1 = jointAt.clone().sub(new THREE.Vector3(pt.x, pt.y, pt.z)).applyQuaternion(pq.clone().invert());
        const a2 = jointAt.clone().sub(mid).applyQuaternion(qb.clone().invert());
        if (d.hinge === 'elbow') {
          // upper and lower arm share the pelvis's orientation: one hinge axis (the arm's own, X) in both, so the joint
          // reads 0 at the hit; the elbow's range shifted by its bend then (flexion positive, as before)
          const ax = x.clone().applyQuaternion(qb.clone().invert());
          const j = W.createImpulseJoint(R.JointData.revoluteWithAxes(a1, a2, ax, ax), pp.body, body, true) as unknown as { setLimits(a: number, b: number): void; configureMotorVelocity(v: number, f: number): void };
          j.configureMotorVelocity(0, 2.5);
          const py = new THREE.Vector3(0, 1, 0).applyQuaternion(pq.clone().multiply(pp.seg));
          const bend = Math.atan2(x.dot(new THREE.Vector3().crossVectors(py, y)), py.dot(y));
          j.setLimits(-0.05 - bend, 2.5 - bend);
        } else if (d.hinge) {
          const jd = R.JointData.revolute(a1, a2, { x: 1, y: 0, z: 0 });
          const j = W.createImpulseJoint(jd, pp.body, body, true) as unknown as { setLimits(a: number, b: number): void; configureMotorVelocity(v: number, f: number): void };
          j.configureMotorVelocity(0, d.hinge === 'hip' ? 2 : 2.5);       // joint friction (muscle tone), not rag-floppy
          // Knees only bend backward, elbows only forward (sign from the frame convention above, checked in QA).
          // Hips swing forward/back only (no splits): flexion up to ~110 deg, extension ~30 deg.
          if (d.hinge === 'knee') j.setLimits(-2.4, 0.05); else if (d.hinge === 'hip') j.setLimits(-0.5, 1.9); else j.setLimits(-0.05, 2.5);
        } else {
          const j = W.createImpulseJoint(R.JointData.spherical(a1, a2), pp.body, body, true);
          const rg = RANGE[d.name.replace(/_[lr]$/, '')];
          // Rapier's own angular limits (AngX/Y/Z = 3/4/5): the frames line up at the hit, so these are ranges about
          // that pose; and some joint friction (zero-speed motors), like the hinges have (through the raw set: this
          // build hands back a plain ImpulseJoint for a spherical one, without the motor methods)
          const raw = (W.impulseJoints as unknown as { raw: { jointSetLimits(h: number, a: number, lo: number, hi: number): void; jointConfigureMotorVelocity(h: number, a: number, v: number, f: number): void } }).raw;
          for (let i = 0; i < 3; i++) { if (rg) raw.jointSetLimits(j.handle, 3 + i, -rg[i], rg[i]); raw.jointConfigureMotorVelocity(j.handle, 3 + i, 0, 1.5); }
        }
      }
    }
    // The blow: everyone moves with the hit; the struck part a bit more (legs for a car, else chest and head).
    for (const p of this.parts) {
      const n = p.def.name;
      if (kind === 'thrown') {
        // Thrown off a motorbike (GTA V: over the bars): the feet were on the pegs and the knees against the tank, so
        // the legs are held back while the trunk, arms and head carry on and up: he pitches forward, head first, and
        // tumbles (a car's bumper does the opposite: legs swept, trunk lagging, which is what this used to get).
        const k = /head/.test(n) ? 1.12 : /chest|upperarm|lowerarm/.test(n) ? 1.05 : n === 'pelvis' ? 0.95 : /thigh/.test(n) ? 0.8 : 0.62;
        const up = /head|chest/.test(n) ? 0.8 : /calf/.test(n) ? -0.3 : 0;
        p.body.setLinvel({ x: vel.x * k, y: vel.y + up, z: vel.z * k }, true);
        // and the whole body pitches forward over the bars: a somersault spin about the axis across the direction of
        // travel (~290 deg/s at speed; he flew upright with arms raised for 0.5-0.8 s, QA round 5)
        // (the caller may give it from the bike's own travel: into a wall most of the throw goes up, not forward)
        const sp = Math.hypot(vel.x, vel.z);
        if (opts.spin) p.body.setAngvel({ x: opts.spin.x, y: opts.spin.y, z: opts.spin.z }, true);
        else if (sp > 0.5) { const w = 5 * Math.min(1, sp / 10); p.body.setAngvel({ x: (vel.z / sp) * w, y: 0, z: (-vel.x / sp) * w }, true); }
      } else if (hard) {
        // A vehicle: the bumper sweeps the legs (full speed, scooped up a little) while the trunk and head lag behind:
        // the body folds over the front and the car's own body carries it onto the bonnet / windscreen (the "wrap" of
        // real pedestrian impacts); very fast hits throw it (kept: legs 1, upper body 0.85).
        const sp = Math.hypot(vel.x, vel.z), wrap = sp > 4 && sp < 16;
        const k = /thigh|calf/.test(n) ? 1 : !wrap ? 0.85 : n === 'pelvis' ? 0.7 : /arm/.test(n) ? 0.45 : n === 'chest' ? 0.35 : 0.25;
        const up = wrap && /calf/.test(n) ? sp * 0.12 : wrap && /thigh/.test(n) ? sp * 0.07 : 0;
        p.body.setLinvel({ x: vel.x * k, y: vel.y * k + up, z: vel.z * k }, true);
      } else {
        // A shot / punch: the legs give way and the hips drop, the trunk takes the small push: they crumple.
        const k = /chest|head/.test(n) ? 1 : /upperarm|lowerarm/.test(n) ? 0.6 : 0.15;
        const down = /pelvis|thigh/.test(n) ? -0.9 : 0;
        p.body.setLinvel({ x: vel.x * k, y: vel.y * k + down, z: vel.z * k }, true);
        if (/calf/.test(n)) p.body.setLinvel({ x: -vel.x * 0.08, y: -0.3, z: -vel.z * 0.08 }, true);   // knees give a little (more pivoted the body over its planted feet: a backflip)
      }
    }
    // Where it landed: the struck part takes an extra shove; a leg shot buckles that leg, a shoulder hit spins them.
    if (opts.at) {
      let best: Part | null = null, bd = Infinity;
      for (const p of this.parts) { const t = p.body.translation(); const d = opts.at.distanceToSquared(new THREE.Vector3(t.x, t.y, t.z)); if (d < bd) { bd = d; best = p; } }
      if (best) {
        this.hitPart = best.def.name;
        const dir = vel.clone().setY(0); if (dir.lengthSq() > 1e-6) dir.normalize();
        const J = kind === 'shot' ? 3 : kind === 'punch' ? 2 : 0;   // a 9 mm round carries ~4 N s; a heavy punch ~3-5 N s at the head
        if (J) best.body.applyImpulse({ x: dir.x * J, y: 0, z: dir.z * J }, true);
        const m = /^(thigh|calf)_([lr])$/.exec(this.hitPart);
        if (m && kind === 'shot') {
          this.buckle = m[2] as 'l' | 'r';
          // the leg goes, the trunk barely moves: they drop onto that knee instead of being thrown back
          for (const p of this.parts) if (!/thigh|calf/.test(p.def.name)) { const v = p.body.linvel(); p.body.setLinvel({ x: v.x * 0.25, y: v.y, z: v.z * 0.25 }, true); }
        }
        if (/upperarm|lowerarm/.test(this.hitPart) || (this.hitPart === 'chest' && kind === 'shot')) {
          const ch = this.parts[1].body, t = ch.translation();
          const side = Math.sign((opts.at.x - t.x) * right.x + (opts.at.z - t.z) * right.z) || 1;   // hit on the right: spun clockwise
          ch.applyTorqueImpulse({ x: 0, y: -side * (kind === 'shot' ? 3.5 : 2.5), z: 0 }, true);
        }
      }
    }
    if ((kind === 'car' && vel.length() > 8) || kind === 'thrown') this.mode = 'air';   // thrown off a bike: never the punch stagger
    for (const m of this.skinned) m.frustumCulled = false;
  }

  private v1 = new THREE.Vector3(); private v2 = new THREE.Vector3(); private v3 = new THREE.Vector3();
  private qa = new THREE.Quaternion(); private qb = new THREE.Quaternion();
  private q(b: RB, out: THREE.Quaternion) { const r = b.rotation(); return out.set(r.x, r.y, r.z, r.w); }

  /**
   * The muscles, run on every 60 Hz physics step: each joint is a strength-limited PD controller (stiffness from
   * the tone, peak torque from MAX_T) pulling its segment toward a target direction, the reaction going to the
   * parent. Targets come from the behaviour: the pose at the hit (stagger), flailing (thrown), arms reaching to
   * where the body is falling (catch-fall), a curled, clutching writhe on the ground. Cheap: ~10 torques a body.
   */
  control(h: number) {
    if (!this.alive) return;
    this.modeT += h;
    const P = this.parts;
    const pel = P[0].body, ch = P[1].body;
    // transitions
    if (this.mode === 'stagger' && this.modeT > this.tStag) this.go('fall');
    else if (this.mode === 'air' && this.modeT > 0.15 && this.clear < 0.75) this.go('fall');
    else if (this.mode === 'fall' && (this.clear < 0.3 || this.modeT > 2.5)) this.go('ground');
    if (this.mode === 'ground' && this.lethal && this.modeT > 1.2) return;   // limp: let it sleep
    const want = this.mode === 'stagger' ? (this.lethal ? 0.5 : 0.85) : this.mode === 'air' ? (this.thrown ? 0.22 : 0.45) : this.mode === 'fall' ? (this.lethal ? 0.22 : 0.55)   // thrown off a bike: loose in the air (it flew in a stiff T-pose)
      : this.lethal ? 0.06 : 0.36;   // (dead: a body still holding together, not a rag; 0.02 flopped)
    this.tone += (want - this.tone) * Math.min(1, h * (this.mode === 'ground' ? 3 : 8));
    // body frames: pelvis (legs) and chest (arms); x = right, chest y = up, pelvis y = down, z = forward
    const qp = this.q(pel, this.qa), qc = this.q(ch, this.qb).multiply(P[1].seg);   // (the chest's SEGMENT frame)
    const Rp = new THREE.Vector3(1, 0, 0).applyQuaternion(qp), Up = new THREE.Vector3(0, -1, 0).applyQuaternion(qp), Fp = new THREE.Vector3().crossVectors(Rp, Up);
    const Rc = new THREE.Vector3(1, 0, 0).applyQuaternion(qc), Uc = new THREE.Vector3(0, 1, 0).applyQuaternion(qc), Fc = new THREE.Vector3(0, 0, 1).applyQuaternion(qc);
    const t = this.modeT + this.seed;
    for (const p of P) {
      if (!p.parent) continue;
      const n = p.def.name, side = n.endsWith('_l') ? -1 : 1;
      let des: THREE.Vector3 | null = null;
      let k = 1;
      if (this.mode === 'fall' && /arm/.test(n)) {
        // catch-fall: hands out toward where the head is going, down, a little wide
        const tip = this.v1.set(Uc.x, 0, Uc.z);
        if (tip.lengthSq() < 0.04) { const v = ch.linvel(); tip.set(v.x, 0, v.z); }
        if (tip.lengthSq() > 1e-6) tip.normalize();
        des = this.v2.copy(tip).multiplyScalar(0.75).add(this.v3.set(0, -0.65, 0)).addScaledVector(Rc, side * 0.3).normalize();
        if (n.startsWith('lower')) des.addScaledVector(Fc, 0.2).normalize();
        k = 0.6;                                         // braced, not pushing the body back up off the ground
      } else if (this.mode === 'fall' && n === 'head') {
        const tip = Uc.x * Fc.x + Uc.z * Fc.z;
        if (tip < -0.25) des = this.v2.copy(Uc).addScaledVector(Fc, 0.7).normalize();          // backward: chin to chest
      } else if (this.mode === 'air') {
        if (/upperarm|lowerarm/.test(n)) { const a = t * 9 + (side > 0 ? 0 : Math.PI); des = this.v2.copy(Uc).multiplyScalar(Math.cos(a) * 0.8).addScaledVector(Fc, Math.sin(a)).addScaledVector(Rc, side * 0.7).normalize(); }
        else if (/thigh/.test(n)) { const a = 0.45 + 0.4 * Math.sin(t * 7 + (side > 0 ? 0 : Math.PI)); des = this.v2.copy(Up).multiplyScalar(-Math.cos(a)).addScaledVector(Fp, Math.sin(a)).normalize(); }
      } else if (this.mode === 'ground' && !this.lethal) {
        // writhing: knees drawn up a little and rocking, hands to the belly (or to the hurt leg), trunk curled
        const s = Math.sin(t * 1.6);
        if (/thigh/.test(n)) { const a = 0.75 + 0.3 * s * side; des = this.v2.copy(Up).multiplyScalar(-Math.cos(a)).addScaledVector(Fp, Math.sin(a)).normalize(); }
        else if (/calf/.test(n)) { const a = 0.75 + 0.3 * s * side; const td = this.v1.copy(Up).multiplyScalar(-Math.cos(a)).addScaledVector(Fp, Math.sin(a)); const tf = this.v3.copy(Fp).multiplyScalar(Math.cos(a)).addScaledVector(Up, Math.sin(a)); des = this.v2.copy(td).multiplyScalar(Math.cos(1.2)).addScaledVector(tf, -Math.sin(1.2)).normalize(); }
        else if (/upperarm/.test(n)) des = this.v2.copy(Uc).multiplyScalar(-0.8).addScaledVector(Fc, 0.55).addScaledVector(Rc, -side * 0.05).normalize();
        else if (/lowerarm/.test(n)) des = this.v2.copy(Fc).multiplyScalar(0.45).addScaledVector(Rc, -side * 0.85).addScaledVector(Uc, 0.25 + 0.1 * s).normalize();
        else if (n === 'chest') des = this.v2.copy(Up).addScaledVector(Fp, 0.5 + 0.1 * s).normalize();
        else if (n === 'head') des = this.v2.copy(Uc).addScaledVector(Fc, 0.45).normalize();
      }
      // a shot leg gives way: no strength in it, the knee folds
      if (this.buckle && n.endsWith('_' + this.buckle) && /thigh|calf/.test(n) && this.mode !== 'ground') {
        k = 0.12;
        if (/calf/.test(n)) { const pd = this.v1.copy(p.parent.axis).applyQuaternion(this.q(p.parent.body, new THREE.Quaternion())); des = this.v2.copy(pd).multiplyScalar(Math.cos(1.4)).addScaledVector(Fp, -Math.sin(1.4)).normalize(); k = 0.5; }
      }
      this.muscle(p, des, k, h);
    }
    // balance (stagger only): the trunk is held up against the blow, giving way over tStag
    if (this.mode === 'stagger' && !this.lethal && !this.buckle) {
      const bal = 1 - this.modeT / this.tStag;
      for (const [b, u] of [[pel, Up], [ch, Uc]] as [RB, THREE.Vector3][]) {
        const ax = new THREE.Vector3().crossVectors(u, Y), s = ax.length(), th = Math.atan2(s, u.dot(Y));
        if (s > 1e-5) ax.multiplyScalar(1 / s);
        const w = b.angvel(), I = 9, wn = 7;
        const tq = ax.multiplyScalar(I * wn * wn * th).addScaledVector(new THREE.Vector3(w.x, w.y, w.z), -I * 2 * 0.9 * wn);
        if (tq.length() > 90) tq.setLength(90);   // a nudge toward upright, never a hand lifting them
        tq.multiplyScalar(bal * h);
        b.applyTorqueImpulse({ x: tq.x, y: tq.y, z: tq.z }, true);
      }
    }
  }
  private go(m: Mode) { this.mode = m; this.modeT = 0; }

  /** One joint: a strength-limited PD torque turning `p`'s segment toward `des` (world; null = the held pose). */
  private muscle(p: Part, des: THREE.Vector3 | null, k: number, h: number) {
    const tone = this.tone * k;
    if (tone < 0.01) return;
    const cq = this.q(p.body, new THREE.Quaternion()), pq = this.q(p.parent!.body, new THREE.Quaternion());
    const cur = p.axis.clone().applyQuaternion(cq);
    const tgt = des ? des : new THREE.Vector3().copy(p.rest).applyQuaternion(pq);
    const ax = new THREE.Vector3().crossVectors(cur, tgt), s = ax.length(), th = Math.atan2(s, cur.dot(tgt));
    if (s > 1e-6) ax.multiplyScalar(1 / s); else ax.set(0, 0, 0);
    const wn = 15 * Math.sqrt(tone), ze = 0.9;
    const wc = p.body.angvel(), wp = p.parent!.body.angvel();
    const tq = ax.multiplyScalar(p.I * wn * wn * th).add(new THREE.Vector3(wc.x - wp.x, wc.y - wp.y, wc.z - wp.z).multiplyScalar(-p.I * 2 * ze * wn));
    const lim = p.maxT * tone + 2, L = tq.length();
    if (L > lim) tq.multiplyScalar(lim / L);
    tq.multiplyScalar(h);
    p.body.applyTorqueImpulse({ x: tq.x, y: tq.y, z: tq.z }, true);
    p.parent!.body.applyTorqueImpulse({ x: -tq.x, y: -tq.y, z: -tq.z }, true);
  }

  /** Lying on its back (chest facing the sky)? */
  faceUp() { const q = this.q(this.parts[1].body, new THREE.Quaternion()).multiply(this.parts[1].seg); return new THREE.Vector3(0, 0, 1).applyQuaternion(q).y > 0; }

  /** QA: how far each joint of the trunk, head and arms has turned from the pose at the hit (deg): swing of the
   *  segment and twist about it (those bodies' frames lined up at the hit, so their relative rotation IS the change). */
  jointAngles() {
    return this.parts.filter((p) => p.parent && /chest|head|upperarm/.test(p.def.name)).map((p) => {
      const D = this.q(p.parent!.body, new THREE.Quaternion()).invert().multiply(this.q(p.body, new THREE.Quaternion()));
      const a = p.axis, d = D.x * a.x + D.y * a.y + D.z * a.z;
      const tw = new THREE.Quaternion(a.x * d, a.y * d, a.z * d, D.w).normalize(), sw = D.clone().multiply(tw.clone().invert());
      const deg = (w: number) => Math.round(THREE.MathUtils.radToDeg(2 * Math.acos(Math.min(1, Math.abs(w)))));
      return [p.def.name, deg(sw.w), deg(tw.w)] as [string, number, number];
    });
  }
  /** QA: each elbow's bend (deg; flexion positive, under 0 = bent backwards). */
  elbowBends() {
    return this.parts.filter((p) => p.def.hinge === 'elbow').map((p) => {
      const pa = p.parent!, uq = this.q(pa.body, new THREE.Quaternion()).multiply(pa.seg), lq = this.q(p.body, new THREE.Quaternion()).multiply(p.seg);
      const x = new THREE.Vector3(1, 0, 0).applyQuaternion(uq), py = new THREE.Vector3(0, 1, 0).applyQuaternion(uq), cy = new THREE.Vector3(0, 1, 0).applyQuaternion(lq);
      return Math.round(THREE.MathUtils.radToDeg(Math.atan2(x.dot(new THREE.Vector3().crossVectors(py, cy)), py.dot(cy))));
    });
  }
  /** World position of a part's body (pelvis, chest, head, calf_l...). */
  partPos(name: string) { const p = this.parts.find((x) => x.def.name === name)!; const t = p.body.translation(); return new THREE.Vector3(t.x, t.y, t.z); }

  /** Copy the bodies onto the bones. The body stays physical after it lands (Rapier puts it to sleep, which
   *  costs nothing): a wheel, a car or the player hitting it wakes it again. */
  update(dt: number): boolean {
    if (!this.alive) return false;
    this.age += dt;
    if (this.thrown) {
      // the first 0.25 s: nothing flies up faster than a hop off the bike (a rig started partly under the road was
      // fired 13 m straight up by the depenetration, QA round 6)
      if (this.age < 0.25) for (const p of this.parts) { const v = p.body.linvel(); if (v.y > 4.5) p.body.setLinvel({ x: v.x, y: 4.5, z: v.z }, true); }
      // first touch of the ground: the somersault is spent (he cartwheeled on like a stiff plank and skated upright)
      // after it: no bouncing back up off the ground (it rebounded 1-2 m and cartwheeled through the air, QA round 7)
      if (this.landed && (this.landedT += dt) < 0.8) for (const p of this.parts) { const v = p.body.linvel(); if (v.y > 2.5) p.body.setLinvel({ x: v.x, y: 2.5, z: v.z }, true); }
      // standing on its head near the ground (legs straight up): a shove at the hips topples it (QA: headstand plants)
      { const hd = this.partPos('head'), pl = this.partPos('pelvis');
        if (hd.y < pl.y - 0.5 && hd.y < (pl.y - this.clear) + 0.5 && this.age > 0.2) { const pv = this.parts[0].body.linvel(); const hs = Math.hypot(pv.x, pv.z); if (hs < 2) this.parts[0].body.applyImpulse({ x: (pv.x / (hs || 1)) * 15 + 5, y: 0, z: (pv.z / (hs || 1)) * 15 }, true); } }
      if (!this.landed && this.clear < 0.4 && this.age > 0.15) {
        this.landed = true;
        for (const p of this.parts) { const w = p.body.angvel(); p.body.setAngvel({ x: w.x * 0.3, y: w.y * 0.3, z: w.z * 0.3 }, true); }
      }
    }
    {
      const pb = this.parts[0].body, t = pb.translation(), v = pb.linvel();
      const W = this.phys.world, R = this.phys.R;
      const hit = W.castRay(new R.Ray({ x: t.x, y: t.y, z: t.z }, { x: 0, y: -1, z: 0 }), 4, true, undefined, undefined, undefined, undefined, ((c: { parent(): { isFixed(): boolean } | null }) => { const p = c.parent(); return !p || p.isFixed(); }) as never);
      this.clear = hit ? hit.timeOfImpact : 4;
      const sp = Math.hypot(v.x, v.y, v.z);
      this.calm = sp < 0.35 ? this.calm + dt : 0;
    }
    if (this.parts[0].body.isSleeping() && this.parts[1].body.isSleeping()) return true;
    const q = new THREE.Quaternion(), pq = new THREE.Quaternion(), v = new THREE.Vector3();
    for (const p of this.parts) {
      const t = p.body.translation(), r = p.body.rotation();
      q.set(r.x, r.y, r.z, r.w);
      const parent = p.bone.parent!;
      parent.updateWorldMatrix(true, false);
      parent.getWorldQuaternion(pq);
      p.bone.quaternion.copy(pq.invert().multiply(q.clone().multiply(p.qOff)));
      if (p.def.name === 'pelvis') {
        v.copy(p.pOff).applyQuaternion(q).add(new THREE.Vector3(t.x, t.y, t.z));
        p.bone.position.copy(parent.worldToLocal(v));
      }
      p.bone.updateMatrixWorld(true);
    }
    // the skin never under the floor: falling or lying, if a bone (head, hand, foot) ends up below the ground under
    // the pelvis (the capsules are slimmer than the mesh), the whole skeleton is lifted by the gap (QA: a head or an
    // arm buried 15-37 cm in 25-50 % of the frames)
    // (eased: it rises at most ~3 cm a frame and lets go slowly, so it never pops; in the air near the ground too,
    // where a head-first plant buried the head 0.38 m, QA round 9)
    if (this.clear < 1.5) {
      const pb = this.parts[0].bone, pt = this.parts[0].body.translation(), g = pt.y - this.clear;
      let low = Infinity; for (const b of this.allBones) low = Math.min(low, b.getWorldPosition(v).y);
      // (the bones were just rebuilt from the bodies, so `low` has no lift in it: subtracting the old lift again made it
      // grow every frame and floated the body 2-5 m up, QA round 10; capped at 0.3 m)
      const need = Math.min(0.3, Math.max(0, g + 0.03 - low));
      this.lift = need > this.lift ? Math.min(need, this.lift + 2 * dt) : Math.max(need, this.lift - 0.5 * dt);
      if (this.lift > 0.001) { const parent = pb.parent!; pb.getWorldPosition(v); v.y += this.lift; pb.position.copy(parent.worldToLocal(v)); pb.updateMatrixWorld(true); }
    }
    return true;
  }

  /** Stop simulating: the pose stays, the bodies go. */
  freeze() {
    if (!this.alive) return;
    this.alive = false;
    for (const p of this.parts) this.phys.world.removeRigidBody(p.body);
  }

  /** Back to normal (recycled ped): culling on again. */
  dispose() {
    this.freeze();
    for (const m of this.skinned) m.frustumCulled = true;
    // Bones back where the animation had them (a clip without a pelvis position track would leave it lying).
    for (const p of this.parts) { p.bone.quaternion.copy(p.q0); p.bone.position.copy(p.p0); }
  }

  /** Where the body lies (pelvis), for the camera / recycling. */
  get pelvis() { return this.parts[0].bone; }
}
