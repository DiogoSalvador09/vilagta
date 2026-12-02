// Skid marks and tyre smoke, driven by real tyre slip from the Rapier vehicle (side impulse and
// wheel-spin vs ground speed). Marks are a ring buffer of quads laid on the road; smoke is pooled
// camera-facing sprites that rise, grow and fade.
import * as THREE from 'three';
import type { Car } from './vehicle';

const MAX_MARKS = 1600;
const MAX_PUFFS = 160;

export class Skids {
  readonly group = new THREE.Group();
  private marks: THREE.InstancedMesh;
  private next = 0;
  private last: (THREE.Vector3 | null)[] = [null, null, null, null];
  private puffs: THREE.InstancedMesh;
  private puffData: { pos: THREE.Vector3; vel: THREE.Vector3; age: number; life: number; size: number }[] = [];
  private dummy = new THREE.Object3D();
  private markAge = new Float32Array(MAX_MARKS);

  constructor() {
    const mg = new THREE.PlaneGeometry(1, 1);
    mg.rotateX(-Math.PI / 2);
    const mm = new THREE.MeshBasicMaterial({ color: 0x0b0b0b, transparent: true, opacity: 0.55, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 });
    this.marks = new THREE.InstancedMesh(mg, mm, MAX_MARKS);
    this.marks.frustumCulled = false;
    this.marks.count = 0;
    const cv = document.createElement('canvas'); cv.width = cv.height = 64;
    const g = cv.getContext('2d')!;
    const grad = g.createRadialGradient(32, 32, 2, 32, 32, 30);
    grad.addColorStop(0, 'rgba(235,235,235,0.9)'); grad.addColorStop(1, 'rgba(235,235,235,0)');
    g.fillStyle = grad; g.fillRect(0, 0, 64, 64);
    const pm = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv), transparent: true, depthWrite: false, opacity: 0.5 });
    this.puffs = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), pm, MAX_PUFFS);
    this.puffs.frustumCulled = false;
    this.puffs.count = 0;
    this.group.add(this.marks, this.puffs);
  }

  update(car: Car, dt: number, camera: THREE.Camera) {
    const ctrl = car.ctrl;
    const speed = Math.abs(car.speed);
    for (let i = 0; i < 4; i++) {
      const contact = ctrl.wheelIsInContact(i);
      const side = Math.abs(ctrl.wheelSideImpulse(i) ?? 0);
      const fwd = Math.abs(ctrl.wheelForwardImpulse(i) ?? 0);
      const slip = contact ? side * 0.012 + (car.brakeLights && speed > 4 ? 0.6 : 0) + fwd * 0.004 : 0;
      const p = ctrl.wheelContactPoint(i);
      if (slip > 0.5 && p && speed > 2.5) {
        const cur = new THREE.Vector3(p.x, p.y + 0.02, p.z);
        const prev = this.last[i];
        if (prev && prev.distanceTo(cur) > 0.15 && prev.distanceTo(cur) < 3) this.addMark(prev, cur);
        if (!prev || prev.distanceTo(cur) > 0.15) this.last[i] = cur;
        if (i >= 2 && Math.random() < Math.min(1, slip * 0.6)) this.addPuff(cur);
      } else this.last[i] = null;
    }
    // smoke
    const q = camera.quaternion;
    let n = 0;
    for (const s of this.puffData) {
      s.age += dt;
      if (s.age > s.life) continue;
      s.pos.addScaledVector(s.vel, dt);
      const k = s.age / s.life;
      this.dummy.position.copy(s.pos);
      this.dummy.quaternion.copy(q);
      this.dummy.scale.setScalar(s.size * (1 + k * 3));
      this.dummy.updateMatrix();
      this.puffs.setMatrixAt(n++, this.dummy.matrix);
    }
    this.puffData = this.puffData.filter((s) => s.age <= s.life);
    this.puffs.count = n;
    this.puffs.instanceMatrix.needsUpdate = true;
    (this.puffs.material as THREE.MeshBasicMaterial).opacity = 0.35;
  }

  private addMark(a: THREE.Vector3, b: THREE.Vector3) {
    const mid = a.clone().add(b).multiplyScalar(0.5);
    this.dummy.position.copy(mid);
    this.dummy.rotation.set(0, Math.atan2(b.x - a.x, b.z - a.z), 0);
    this.dummy.scale.set(0.24, 1, a.distanceTo(b) + 0.05);
    this.dummy.updateMatrix();
    this.marks.setMatrixAt(this.next, this.dummy.matrix);
    this.markAge[this.next] = performance.now();
    this.next = (this.next + 1) % MAX_MARKS;
    this.marks.count = Math.max(this.marks.count, this.next === 0 ? MAX_MARKS : this.next);
    this.marks.instanceMatrix.needsUpdate = true;
  }

  private addPuff(p: THREE.Vector3) {
    if (this.puffData.length >= MAX_PUFFS) return;
    this.puffData.push({
      pos: p.clone().setY(p.y + 0.25),
      vel: new THREE.Vector3((Math.random() - 0.5) * 0.8, 0.6 + Math.random() * 0.5, (Math.random() - 0.5) * 0.8),
      age: 0, life: 1.4 + Math.random(), size: 0.6 + Math.random() * 0.4,
    });
  }
}
