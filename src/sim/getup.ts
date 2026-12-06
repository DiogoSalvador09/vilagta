// Getting up after a non-fatal knockdown, for NPCs and the player alike. The ragdoll is frozen, the character's
// root is re-placed at the pelvis (facing the feet when lying on the back: they sit up toward them; facing the
// head when face down: they push up) WITHOUT moving a bone, and the lying pose is blended into a crouch, then the
// crouch into standing. The crouch clip (Quaternius UAL, retargeted) carries the hips lower than these legs, so the
// root is lifted to keep the lower foot on the ground, faded in with the animation's weight.
import * as THREE from 'three';
import type { Ragdoll } from './ragdoll';

const ease = (x: number) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
/** Crouch -> standing, and how far into the crouch blend the standing one starts. */
const STAND = 0.62, OVERLAP = 0.78;

export class GetUp {
  t = 0;
  readonly dur: number;
  readonly heading: number;
  private snap: { b: THREE.Object3D; q: THREE.Quaternion; p: THREE.Vector3; root: boolean }[] = [];
  private feet: THREE.Object3D[];
  private tq = new THREE.Quaternion();
  private tv = new THREE.Vector3();

  /**
   * `holder`: the object whose position / yaw places the character (its feet origin); `ground`: the height of the
   * ground at a point; `baseAbove`: how far above the ground the holder normally stands (peds 0.13, player 0).
   * The ragdoll is frozen here; the caller drops its own reference to it.
   */
  constructor(private holder: THREE.Object3D, rag: Ragdoll, private crouch: THREE.AnimationAction, private idle: THREE.AnimationAction,
    ground: (x: number, z: number) => number, private baseAbove: number, others: THREE.AnimationAction[] = []) {
    const up = rag.faceUp(), pel = rag.partPos('pelvis');
    const to = up ? rag.partPos('calf_l').add(rag.partPos('calf_r')).multiplyScalar(0.5) : rag.partPos('head');
    let hd = Math.atan2(to.x - pel.x, to.z - pel.z);
    if (!isFinite(hd)) hd = holder.rotation.y;
    this.heading = hd;
    this.dur = up ? 1.05 : 0.90;
    rag.freeze();
    // re-root without moving anything: keep the pelvis bone's world transform
    const pb = rag.pelvis; pb.updateWorldMatrix(true, false); this.pb = pb;
    const mw = pb.matrixWorld.clone();
    this.ground = ground(pel.x, pel.z);
    holder.position.set(pel.x, this.ground + baseAbove, pel.z);
    holder.rotation.set(0, hd, 0);
    holder.updateMatrixWorld(true);
    pb.parent!.updateWorldMatrix(true, false);
    new THREE.Matrix4().copy(pb.parent!.matrixWorld).invert().multiply(mw).decompose(pb.position, pb.quaternion, this.tv);
    holder.traverse((o) => { if ((o as THREE.Bone).isBone) this.snap.push({ b: o, q: o.quaternion.clone(), p: o.position.clone(), root: o === pb || o.name === 'Bip01' }); });
    this.feet = ['Bip01_L_Foot', 'Bip01_R_Foot'].map((n) => holder.getObjectByName(n)).filter((o): o is THREE.Object3D => !!o);
    for (const a of others) a.setEffectiveWeight(0);
    for (const a of [crouch, idle]) { a.reset(); a.timeScale = 1; a.play(); }
    crouch.setEffectiveWeight(1); idle.setEffectiveWeight(0);
  }
  private ground: number;
  private pb: THREE.Object3D;

  /** Advance; `mixer` is the character's. True once standing. */
  tick(dt: number, mixer: THREE.AnimationMixer): boolean {
    this.t += dt;
    const a = ease((this.t - this.dur * OVERLAP) / STAND);
    this.crouch.setEffectiveWeight(1 - a); this.idle.setEffectiveWeight(a);
    mixer.update(dt);
    const p = this.t / this.dur;
    const w = ease(p);
    // 3-stage athletic get-up: upper torso/arms push up first, legs tuck under next, pelvis lifts last
    const wUpper = ease(p * 1.35);
    const wLegs = ease((p - 0.12) * 1.2);
    const wPelvis = ease((p - 0.18) * 1.25);
    const base = this.ground + this.baseAbove;
    this.holder.position.y = base; this.holder.updateMatrixWorld(true);
    if (this.feet.length) {
      let lo = Infinity; for (const f of this.feet) lo = Math.min(lo, f.getWorldPosition(this.tv).y);
      this.holder.position.y = base + (this.ground + 0.08 - lo) * wPelvis;
    }
    if (w < 1) for (const s of this.snap) {
      const n = s.b.name;
      const bw = s.root ? wPelvis : /Thigh|Calf|Foot|Toe/.test(n) ? wLegs : wUpper;
      this.tq.copy(s.b.quaternion); s.b.quaternion.copy(s.q).slerp(this.tq, bw);   // (slerpQuaternions into its own operand aliases)
      if (s.root) s.b.position.lerpVectors(s.p, s.b.position, wPelvis);
    }
    // never through the floor: at the hand-over from the ragdoll the body sank out of sight for ~0.3 s before
    // the feet caught up (QA round 2)
    this.holder.updateMatrixWorld(true);
    let low = this.pb.getWorldPosition(this.tv).y - 0.12;   // the pelvis: at least lying height
    for (const sn of this.snap) low = Math.min(low, sn.b.getWorldPosition(this.tv).y - 0.03);   // and no bone (shins, feet, hands) through the floor (QA round 3)
    if (low < this.ground) { this.holder.position.y += this.ground - low; this.holder.updateMatrixWorld(true); }
    return this.t > this.dur * OVERLAP + STAND;
  }

  /** Stop the two clips (the caller restarts its own animation). */
  end() { this.crouch.stop(); this.idle.stop(); }
}
