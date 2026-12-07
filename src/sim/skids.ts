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
  private shards: THREE.InstancedMesh;
  private debris: { mesh: THREE.Mesh; vel: THREE.Vector3; spin: THREE.Vector3; age: number }[] = [];
  private shardData: { pos: THREE.Vector3; vel: THREE.Vector3; rot: THREE.Euler; spin: THREE.Vector3; age: number }[] = [];

  constructor() {
    const mg = new THREE.PlaneGeometry(1, 1);
    mg.rotateX(-Math.PI / 2);
    // Procedural rubber skid-mark texture: soft feathered edges + subtle tread grooves + asphalt grain
    const sc = document.createElement('canvas'); sc.width = 64; sc.height = 64;
    const sg2 = sc.getContext('2d')!;
    const sGrad = sg2.createLinearGradient(0, 0, 64, 0);
    sGrad.addColorStop(0.0, 'rgba(14,14,14,0)');
    sGrad.addColorStop(0.14, 'rgba(14,14,14,0.85)');
    sGrad.addColorStop(0.32, 'rgba(14,14,14,0.45)');
    sGrad.addColorStop(0.50, 'rgba(14,14,14,0.8)');
    sGrad.addColorStop(0.68, 'rgba(14,14,14,0.45)');
    sGrad.addColorStop(0.86, 'rgba(14,14,14,0.85)');
    sGrad.addColorStop(1.0, 'rgba(14,14,14,0)');
    sg2.fillStyle = sGrad; sg2.fillRect(0, 0, 64, 64);
    for (let i = 0; i < 180; i++) {
      sg2.fillStyle = `rgba(0,0,0,${(0.08 + Math.random() * 0.18).toFixed(2)})`;
      sg2.fillRect(6 + Math.random() * 52, Math.random() * 64, 1 + Math.random() * 2, 2 + Math.random() * 5);
    }
    const skidTex = new THREE.CanvasTexture(sc);
    const mm = new THREE.MeshBasicMaterial({ map: skidTex, transparent: true, opacity: 0.72, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 });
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
    // Glass shards: tiny glossy triangles that fly, bounce and settle.
    const sg = new THREE.BufferGeometry();
    sg.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 0.06, 0, 0.02, 0.02, 0, 0.07], 3));
    sg.computeVertexNormals();
    this.shards = new THREE.InstancedMesh(sg, new THREE.MeshStandardMaterial({ color: '#cfe6ee', roughness: 0.05, metalness: 0.2, side: THREE.DoubleSide, transparent: true, opacity: 0.8 }), 600);
    this.shards.frustumCulled = false; this.shards.count = 0;
    this.group.add(this.marks, this.puffs, this.shards);
  }

  /** wet: 0 dry .. 1 soaked (spray.ts k): a tyre on a water film doesn't smoke (the spray takes over). */
  update(car: Car, dt: number, camera: THREE.Camera, wet = 0) {
    const ctrl = car.ctrl;
    const speed = Math.abs(car.speed);
    for (let i = 0; i < 4; i++) {
      const contact = ctrl.wheelIsInContact(i);
      // (a car on its own tyre model reports its slide; Rapier's side impulse is ~0 there: no marks on a handbrake turn)
      const side = car.ownTyres ? car.tyreSlide[i] * 100 : Math.abs(ctrl.wheelSideImpulse(i) ?? 0);
      const fwd = Math.abs(ctrl.wheelForwardImpulse(i) ?? 0);
      // (a car on its own tyre model: only a real sideways slide or wheelspin marks the road; the engine's push and
      // plain braking left marks on every straight, Diogo 7 Dec)
      // (own tyres: a mark from ~4 m/s of real slide, a drift, a handbrake, hard understeer, a burnout; a tyre working
      // near its grip always slides a little and left marks in every hard corner, Diogo 7 Dec: "too many skid marks")
      const slip = !contact ? 0 : car.ownTyres ? Math.max(0, car.tyreSlide[i] - 2.5) * 0.5 + (i >= 2 ? car.burnHeat * 2 : 0) : side * 0.0055 + (car.brakeLights && speed > 4 ? 0.6 : 0) + fwd * 0.004;
      const p = ctrl.wheelContactPoint(i);
      if (slip > 0.75 && p && speed > 2.5) {
        const cur = new THREE.Vector3(p.x, p.y + 0.02, p.z);
        const prev = this.last[i];
        if (prev && prev.distanceTo(cur) > 0.15 && prev.distanceTo(cur) < 3) this.addMark(prev, cur);
        if (!prev || prev.distanceTo(cur) > 0.15) this.last[i] = cur;
        if (i >= 2 && Math.random() < Math.min(1, slip * 0.6) * (1 - wet)) this.addPuff(cur);
      } else this.last[i] = null;
    }
    this.updateShards(dt, car.position.y + 0.02);
    const gy = car.position.y + 0.02;
    for (const d of this.debris) {
      d.age += dt;
      if (d.mesh.position.y > gy + 0.08) {
        d.vel.y -= 9.8 * dt; d.mesh.position.addScaledVector(d.vel, dt);
        d.mesh.rotation.x += d.spin.x * dt; d.mesh.rotation.y += d.spin.y * dt; d.mesh.rotation.z += d.spin.z * dt;
      } else { d.mesh.position.y = gy + 0.08; d.vel.multiplyScalar(0); d.mesh.rotation.x = 0; d.mesh.rotation.z = 0; }
    }
    // Compact debris in place and dispose expired GPU geometry/material to prevent long-session leaks.
    let dw = 0;
    for (let i = 0; i < this.debris.length; i++) {
      const d = this.debris[i];
      if (d.age > 60) {
        this.group.remove(d.mesh);
        d.mesh.geometry.dispose();
        (d.mesh.material as THREE.Material).dispose();
      } else {
        this.debris[dw++] = d;
      }
    }
    this.debris.length = dw;
    // engine smoke from the bonnet (thin grey < 300 health, thick < 100)
    const lvl = car.smokeLevel;
    // (these sprites grow as they rise: a thin plume, not a wall: 22/s at 1.1 whited out the whole view)
    if (lvl > 0 && Math.random() < dt * (lvl === 2 ? 8 : 4)) this.smoke(car.bonnetPoint(this.tmpB), lvl === 2 ? 0.45 : 0.22);
    // smoke
    const q = camera.quaternion;
    let n = 0;
    for (const s of this.puffData) {
      s.age += dt;
      if (s.age > s.life) continue;
      s.pos.addScaledVector(s.vel, dt);
      s.vel.x *= Math.exp(-1.2 * dt); s.vel.z *= Math.exp(-1.2 * dt);   // air drag: thrown smoke slows into a drifting cloud
      const k = s.age / s.life;
      this.dummy.position.copy(s.pos);
      this.dummy.quaternion.copy(q);
      this.dummy.scale.setScalar(s.size * (1 + k * 3));
      this.dummy.updateMatrix();
      this.puffs.setMatrixAt(n++, this.dummy.matrix);
    }
    // Compact puffData in place (zero per-frame array allocation).
    let pw = 0;
    for (let i = 0; i < this.puffData.length; i++) {
      const s = this.puffData[i];
      if (s.age <= s.life) this.puffData[pw++] = s;
    }
    this.puffData.length = pw;
    this.puffs.count = n;
    this.puffs.instanceMatrix.needsUpdate = true;
    (this.puffs.material as THREE.MeshBasicMaterial).opacity = 0.35;
  }

  /** Burst of glass where a car hit something. */
  /** Bumper/trim chunks flung off on very hard hits (car-coloured, physics-lite). */
  breakParts(at: THREE.Vector3, strength: number, colour: THREE.Color) {
    const n = strength > 12 ? 3 : 1;
    for (let i = 0; i < n; i++) {
      const big = i === 0;
      const m = new THREE.Mesh(new THREE.BoxGeometry(big ? 1.4 : 0.45, big ? 0.22 : 0.1, big ? 0.18 : 0.35),
        new THREE.MeshStandardMaterial({ color: big ? colour : new THREE.Color('#151617'), roughness: 0.4, metalness: 0.2 }));
      m.position.copy(at).add(new THREE.Vector3((Math.random() - 0.5) * 1.5, 0.6, (Math.random() - 0.5) * 3));
      m.castShadow = true;
      this.group.add(m);
      this.debris.push({ mesh: m, vel: new THREE.Vector3((Math.random() - 0.5) * 7, 2 + Math.random() * 3, (Math.random() - 0.5) * 7), spin: new THREE.Vector3(Math.random() * 8, Math.random() * 8, Math.random() * 8), age: 0 });
    }
  }

  shatter(at: THREE.Vector3, strength: number) {
    const n = Math.min(160, Math.floor(strength * 10));
    for (let i = 0; i < n && this.shardData.length < 600; i++) {
      this.shardData.push({
        pos: at.clone().add(new THREE.Vector3((Math.random() - 0.5) * 1.6, 0.9 + Math.random() * 0.4, (Math.random() - 0.5) * 3)),
        vel: new THREE.Vector3((Math.random() - 0.5) * 6, 1 + Math.random() * 3, (Math.random() - 0.5) * 6),
        rot: new THREE.Euler(Math.random() * 6, Math.random() * 6, 0), spin: new THREE.Vector3(Math.random() * 20, Math.random() * 20, 0), age: 0,
      });
    }
  }

  private updateShards(dt: number, groundY: number) {
    let n = 0;
    for (const s of this.shardData) {
      s.age += dt;
      if (s.pos.y > groundY + 0.02) { s.vel.y -= 9.8 * dt; s.pos.addScaledVector(s.vel, dt); s.rot.x += s.spin.x * dt; s.rot.y += s.spin.y * dt; }
      if (s.pos.y <= groundY + 0.02) { s.pos.y = groundY + 0.02; s.vel.set(0, 0, 0); s.rot.x = 0; }
      this.dummy.position.copy(s.pos); this.dummy.rotation.copy(s.rot); this.dummy.scale.setScalar(1); this.dummy.updateMatrix();
      this.shards.setMatrixAt(n++, this.dummy.matrix);
    }
    // Compact shardData in place (zero per-frame array allocation).
    let sw = 0;
    for (let i = 0; i < this.shardData.length; i++) {
      const s = this.shardData[i];
      if (s.age < 25) this.shardData[sw++] = s;
    }
    this.shardData.length = sw;
    this.shards.count = n;
    this.shards.instanceMatrix.needsUpdate = true;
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

  private burnLast = new WeakMap<object, THREE.Vector3>();
  private burnAcc = 0;
  /** A spinning tyre that isn't going anywhere (bike burnout): a rubber mark wherever the contact patch moves (a
   *  dark patch when it doesn't, an arc when the tail swings round) and smoke from heat > 0, thickening with it. */
  burnEnd(key: object) { this.burnLast.delete(key); }
  burn(key: object, x: number, y: number, z: number, heat: number, dt: number, back?: { x: number; y: number }) {
    const cur = new THREE.Vector3(x, y, z), prev = this.burnLast.get(key);
    if (!prev || prev.distanceTo(cur) > 0.12) {
      if (prev && prev.distanceTo(cur) < 2) this.addMark(prev, cur);
      this.burnLast.set(key, cur);
    } else if ((this.burnAcc += dt) > 0.35) {   // standing still: build up a patch
      this.burnAcc = 0;
      const j = new THREE.Vector3(x + (Math.random() - 0.5) * 0.12, y, z + (Math.random() - 0.5) * 0.12);
      this.addMark(cur, j.addScaledVector(j.clone().sub(cur).normalize(), 0.15));
    }
    // burnout smoke is THROWN back off the tyre and rolls low along the ground before it lifts and drifts (a tall
    // column straight up read as a chimney, and a dense one whited the screen out when the camera sat in it)
    if (heat > 0 && this.puffData.length < MAX_PUFFS && Math.random() < Math.min(1, dt * (4 + 10 * Math.min(1, heat / 2)))) {
      const bx = back?.x ?? 0, bz = back?.y ?? 0, sp = 1.5 + Math.random() * 2;
      this.puffData.push({
        pos: cur.clone().setY(y + 0.18),
        vel: new THREE.Vector3(bx * sp + (Math.random() - 0.5) * 1.2, 0.15 + Math.random() * 0.35, bz * sp + (Math.random() - 0.5) * 1.2),
        age: 0, life: 2.4 + Math.random() * 1.4, size: 0.45 + 0.4 * Math.min(1, heat / 2.5) * (0.7 + Math.random() * 0.6),
      });
    }
  }

  private tmpB = new THREE.Vector3();
  /** One rising smoke puff at a point (size ~0.4 thin .. 1.2 thick). */
  smoke(p: THREE.Vector3, size: number) {
    if (this.puffData.length >= MAX_PUFFS) return;
    this.puffData.push({
      pos: p.clone(),
      vel: new THREE.Vector3((Math.random() - 0.5) * 0.4, 1.2 + Math.random() * 0.6, (Math.random() - 0.5) * 0.4),
      age: 0, life: 1.2 + Math.random() * (size > 0.8 ? 1.5 : 0.6), size: size * (0.7 + Math.random() * 0.6),
    });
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
