// Small kit for hand-authored body sequences (getting into / out of the car, onto / off the bikes):
// keyframe tracks with smooth (Hermite) interpolation that hold still on repeated keys, two-bone leg / arm IK with a
// pole, and flat feet from the skeleton's bind pose. Everything is solved on top of the idle clip every frame.
import * as THREE from 'three';

/** A key: time (s) and a value vector (any length). */
export type Key = [number, ...number[]];

/**
 * Sample a track at t. Between keys: cubic Hermite with Catmull-Rom tangents, except that a key next to a held
 * stretch (the same value twice) or at either end gets a zero tangent, so planted feet don't drift and moves ease
 * in and out. Values before the first / after the last key are held.
 */
export function sample(keys: readonly Key[], t: number, out: number[] = []): number[] {
  const n = keys.length, dim = keys[0].length - 1;
  if (t <= keys[0][0] || n === 1) { for (let d = 0; d < dim; d++) out[d] = keys[0][d + 1]; return out; }
  if (t >= keys[n - 1][0]) { for (let d = 0; d < dim; d++) out[d] = keys[n - 1][d + 1]; return out; }
  let i = 0; while (i < n - 2 && t > keys[i + 1][0]) i++;
  const a = keys[i], b = keys[i + 1], h = b[0] - a[0], s = (t - a[0]) / h;
  const same = (p: Key, q: Key) => { for (let d = 1; d <= dim; d++) if (Math.abs(p[d] - q[d]) > 1e-5) return false; return true; };
  const tan = (k: number, d: number) => {
    if (k === 0 || k === n - 1) return 0;
    const p = keys[k - 1], q = keys[k + 1];
    if (same(p, keys[k]) || same(q, keys[k])) return 0;
    return (q[d + 1] - p[d + 1]) / (q[0] - p[0]);
  };
  const s2 = s * s, s3 = s2 * s;
  const h00 = 2 * s3 - 3 * s2 + 1, h10 = s3 - 2 * s2 + s, h01 = -2 * s3 + 3 * s2, h11 = s3 - s2;
  for (let d = 0; d < dim; d++) out[d] = h00 * a[d + 1] + h10 * h * tan(i, d) + h01 * b[d + 1] + h11 * h * tan(i + 1, d);
  return out;
}
export const sample1 = (keys: readonly Key[], t: number) => sample(keys, t)[0];
export const S = (a: number, b: number, x: number) => THREE.MathUtils.smoothstep(x, a, b);
/** A 0..1 window: up over [a, b], down over [c, d]. */
export const win = (a: number, b: number, c: number, d: number, x: number) => S(a, b, x) * (1 - S(c, d, x));

const _v1 = new THREE.Vector3(), _v2 = new THREE.Vector3(), _q = new THREE.Quaternion();
export const wpos = (o: THREE.Object3D, out = new THREE.Vector3()) => o.getWorldPosition(out);
/** Turn bone o so its direction `from` (world) points along `to` (world). */
export function aimBone(o: THREE.Object3D, from: THREE.Vector3, to: THREE.Vector3) {
  const dq = new THREE.Quaternion().setFromUnitVectors(from.clone().normalize(), to.clone().normalize());
  const pq = o.parent!.getWorldQuaternion(new THREE.Quaternion());
  const wq = pq.clone().multiply(o.quaternion);
  o.quaternion.copy(pq.invert().multiply(dq.multiply(wq))); o.updateMatrixWorld(true);
}
/** Rotate a bone about a WORLD axis. */
export function rotW(o: THREE.Object3D, axis: THREE.Vector3, ang: number) {
  const pq = o.parent!.getWorldQuaternion(new THREE.Quaternion());
  const dq = new THREE.Quaternion().setFromAxisAngle(axis, ang);
  const wq = pq.clone().multiply(o.quaternion);
  o.quaternion.copy(pq.invert().multiply(dq.multiply(wq))); o.updateMatrixWorld(true);
}
/** Set a bone's WORLD rotation. */
export function setWorldQ(o: THREE.Object3D, q: THREE.Quaternion) {
  const pq = o.parent!.getWorldQuaternion(_q);
  o.quaternion.copy(pq.invert().multiply(q)); o.updateMatrixWorld(true);
}
/**
 * Two-bone IK: the end bone (`c`) to `target`, the middle joint bent toward `pole` (world direction), blended over
 * the current pose by w. Lengths come from the bones themselves; out-of-reach targets get a straight (99.9%) limb.
 */
export function twoBone(a: THREE.Object3D, b: THREE.Object3D, c: THREE.Object3D, target: THREE.Vector3, pole: THREE.Vector3, w = 1) {
  if (w <= 0.001) return;
  const keep = [a.quaternion.clone(), b.quaternion.clone()];
  const A = wpos(a), B0 = wpos(b), C0 = wpos(c);
  const l1 = A.distanceTo(B0), l2 = B0.distanceTo(C0);
  const dir = target.clone().sub(A);
  const d = THREE.MathUtils.clamp(dir.length(), Math.abs(l1 - l2) + 0.01, (l1 + l2) * 0.999);
  dir.normalize();
  const cosA = THREE.MathUtils.clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1), sinA = Math.sqrt(1 - cosA * cosA);
  const perp = pole.clone().addScaledVector(dir, -pole.dot(dir));
  if (perp.lengthSq() < 1e-8) perp.set(0, 0, 1).addScaledVector(dir, -dir.z);
  perp.normalize();
  const K = A.clone().addScaledVector(dir, l1 * cosA).addScaledVector(perp, l1 * sinA);
  aimBone(a, B0.clone().sub(A), K.clone().sub(A));
  const B1 = wpos(b, _v1), C1 = wpos(c, _v2);
  aimBone(b, C1.clone().sub(B1), A.clone().addScaledVector(dir, d).sub(B1));
  if (w < 0.999) {
    a.quaternion.copy(keep[0].slerp(a.quaternion, w));
    b.quaternion.copy(keep[1].slerp(b.quaternion, w));
    a.updateMatrixWorld(true);
  }
}

/**
 * Feet from the bind pose (standing, soles flat, toes forward): `flat(foot, frameQ)` returns the foot's world
 * rotation for a sole flat on a surface whose frame is frameQ (yaw included), as in the bind pose.
 */
export class FootRest {
  private bind = new Map<THREE.Object3D, THREE.Quaternion>();
  private mesh: THREE.SkinnedMesh | null = null;
  constructor(private root: THREE.Object3D, model: THREE.Object3D) {
    model.traverse((o) => { if (!this.mesh && (o as THREE.SkinnedMesh).isSkinnedMesh) this.mesh = o as THREE.SkinnedMesh; });
  }
  /** World rotation of `foot` for a flat foot in the frame `frameQ` (the frame's +z = where the toes point). */
  flat(foot: THREE.Object3D, frameQ: THREE.Quaternion): THREE.Quaternion | null {
    const m = this.mesh; if (!m) return null;
    let bq = this.bind.get(foot);
    if (!bq) {
      const i = m.skeleton.bones.indexOf(foot as THREE.Bone); if (i < 0) return null;
      bq = new THREE.Quaternion();
      new THREE.Matrix4().copy(m.skeleton.boneInverses[i]).invert().decompose(new THREE.Vector3(), bq, new THREE.Vector3());
      this.bind.set(foot, bq);
    }
    // the skinned mesh's frame relative to the character root (fixed), then the bind rotation inside it
    const rootQ = this.root.getWorldQuaternion(new THREE.Quaternion());
    const rel = rootQ.invert().multiply(m.getWorldQuaternion(new THREE.Quaternion()));
    return frameQ.clone().multiply(rel).multiply(bq);
  }
}

/** Saves bones' local rotations and puts them back (so solves never stack frame after frame). */
export class PoseSnap {
  private q: THREE.Quaternion[] = [];
  constructor(private bones: THREE.Object3D[]) {}
  save() { this.bones.forEach((b, i) => { (this.q[i] ??= new THREE.Quaternion()).copy(b.quaternion); }); }
  restore() { if (this.q.length) this.bones.forEach((b, i) => b.quaternion.copy(this.q[i])); }
}
