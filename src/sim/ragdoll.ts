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

interface Part { def: PartDef; bone: THREE.Bone; body: RB; qOff: THREE.Quaternion; pOff: THREE.Vector3; q0: THREE.Quaternion; p0: THREE.Vector3 }

export class Ragdoll {
  parts: Part[] = [];
  age = 0;
  still = 0;
  alive = true;
  private skinned: THREE.SkinnedMesh[] = [];

  /** `hard`: the blow lands on the legs (a car) instead of the chest/head. */
  constructor(private phys: Physics, root: THREE.Object3D, vel: THREE.Vector3, hard: boolean) {
    const R = phys.R, W = phys.world;
    const bones = new Map<string, THREE.Bone>();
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
      const body = W.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(mid.x, mid.y, mid.z).setRotation(q)
        .setLinearDamping(0.12).setAngularDamping(3.5).setCcdEnabled(d.name === 'pelvis' || d.name === 'chest'));
      const hh = Math.max(0.01, len / 2 - d.r);
      const vol = Math.PI * d.r * d.r * (2 * hh + (4 / 3) * d.r);
      W.createCollider(R.ColliderDesc.capsule(hh, d.r).setDensity(d.mass / vol).setFriction(0.8).setRestitution(0.05).setCollisionGroups(GROUPS), body);
      const bone = bones.get(d.bone)!;
      const bq = bone.getWorldQuaternion(new THREE.Quaternion());
      const qOff = q.clone().invert().multiply(bq);
      const pOff = wp(d.bone).sub(mid).applyQuaternion(q.clone().invert());
      const part: Part = { def: d, bone, body, qOff, pOff, q0: bone.quaternion.clone(), p0: bone.position.clone() };
      this.parts.push(part); byName.set(d.name, part);
      // Joint at the segment's start, anchored in both bodies' frames.
      if (d.parent) {
        const pp = byName.get(d.parent)!;
        const pt = pp.body.translation(), pr = pp.body.rotation();
        const pq = new THREE.Quaternion(pr.x, pr.y, pr.z, pr.w);
        const jointAt = a;
        const a1 = jointAt.clone().sub(new THREE.Vector3(pt.x, pt.y, pt.z)).applyQuaternion(pq.clone().invert());
        const a2 = jointAt.clone().sub(mid).applyQuaternion(q.clone().invert());
        if (d.hinge) {
          const jd = R.JointData.revolute(a1, a2, { x: 1, y: 0, z: 0 });
          const j = W.createImpulseJoint(jd, pp.body, body, true) as unknown as { setLimits(a: number, b: number): void; configureMotorVelocity(v: number, f: number): void };
          j.configureMotorVelocity(0, d.hinge === 'hip' ? 2 : 2.5);       // joint friction (muscle tone), not rag-floppy
          // Knees only bend backward, elbows only forward (sign from the frame convention above, checked in QA).
          // Hips swing forward/back only (no splits): flexion up to ~110 deg, extension ~30 deg.
          if (d.hinge === 'knee') j.setLimits(-2.4, 0.05); else if (d.hinge === 'hip') j.setLimits(-0.5, 1.9); else j.setLimits(-0.05, 2.5);
        } else {
          W.createImpulseJoint(R.JointData.spherical(a1, a2), pp.body, body, true);
        }
      }
    }
    // The blow: everyone moves with the hit; the struck part a bit more (legs for a car, else chest and head).
    for (const p of this.parts) {
      const n = p.def.name;
      if (hard) {
        // A vehicle: the whole body is carried along (legs a little more), no extra spin: thrown, then tumbles.
        const k = /thigh|calf/.test(n) ? 1 : 0.85;
        p.body.setLinvel({ x: vel.x * k, y: vel.y * k, z: vel.z * k }, true);
      } else {
        // A shot / punch: the legs give way and the hips drop, the trunk takes the small push: they crumple.
        const k = /chest|head/.test(n) ? 1 : /upperarm|lowerarm/.test(n) ? 0.6 : 0.15;
        const down = /pelvis|thigh/.test(n) ? -0.9 : 0;
        p.body.setLinvel({ x: vel.x * k, y: vel.y * k + down, z: vel.z * k }, true);
        if (/calf/.test(n)) p.body.setLinvel({ x: -vel.x * 0.25, y: -0.3, z: -vel.z * 0.25 }, true);   // knees buckle forward
      }
    }
    for (const m of this.skinned) m.frustumCulled = false;
  }

  /** Copy the bodies onto the bones. The body stays physical after it lands (Rapier puts it to sleep, which
   *  costs nothing): a wheel, a car or the player hitting it wakes it again. */
  update(dt: number): boolean {
    if (!this.alive) return false;
    this.age += dt;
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
