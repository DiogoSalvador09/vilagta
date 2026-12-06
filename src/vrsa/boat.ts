import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { WATER_LEVEL } from '../world/ground';

let BOAT_TEMPLATE: THREE.Group | null = null;

function stripRed(mat: THREE.Material) {
  const m = mat as THREE.MeshStandardMaterial;
  if (m.color && m.color.r > m.color.g * 1.4 && m.color.r > m.color.b * 1.4) {
    m.color.setHex(0x2c343e);
  }
  if (m.map && m.map.image) {
    const img = m.map.image as HTMLImageElement | HTMLCanvasElement;
    const w = img.width || 0, h = img.height || 0;
    if (w > 0 && h > 0) {
      const c = document.createElement('canvas'); c.width = w; c.height = h;
      const ctx = c.getContext('2d');
      if (ctx) {
        ctx.drawImage(img, 0, 0);
        const d = ctx.getImageData(0, 0, w, h), px = d.data;
        for (let i = 0; i < px.length; i += 4) {
          const r = px[i], g = px[i + 1], b = px[i + 2];
          if (r > g * 1.35 && r > b * 1.35 && r > 60) {
            const lum = Math.round(r * 0.25 + g * 0.5 + b * 0.25);
            px[i] = Math.round(lum * 0.85);
            px[i + 1] = Math.round(lum * 0.92);
            px[i + 2] = Math.min(255, Math.round(lum * 1.05));
          }
        }
        ctx.putImageData(d, 0, 0);
        const nt = new THREE.CanvasTexture(c);
        nt.colorSpace = m.map.colorSpace;
        nt.flipY = m.map.flipY;
        m.map = nt;
        m.needsUpdate = true;
      }
    }
  }
}

export class Boat {
  readonly root = new THREE.Group();
  readonly pos: THREE.Vector3;
  h = 0;
  vel = new THREE.Vector2();
  private enginePivot = new THREE.Group();
  private steerA = 0;
  private thrA = 0;
  private t = 0;

  static async preload() {
    if (BOAT_TEMPLATE) return;
    const gl = await new GLTFLoader().loadAsync('/assets/vehicles/boat/motor_boat.glb');
    BOAT_TEMPLATE = gl.scene;
  }

  constructor(pos: THREE.Vector3, heading = 0) {
    this.pos = pos.clone();
    this.h = heading;
    this.root.position.copy(this.pos);
    this.root.rotation.y = this.h;
    if (BOAT_TEMPLATE) this.build(BOAT_TEMPLATE.clone(true));
  }

  private build(model: THREE.Group) {
    model.scale.setScalar(0.55);
    model.rotation.y = Math.PI / 2;
    model.updateMatrixWorld(true);

    // Remove crossed paddles (Object_8) and recolor any red materials/textures
    const engineParts: THREE.Object3D[] = [];
    const toRemove: THREE.Object3D[] = [];
    model.traverse((o) => {
      if (o.name === 'Object_8') { toRemove.push(o); return; }
      if (o.name === 'Object_2' || o.name === 'Object_3' || o.name === 'Object_7' || o.name === 'Object_14') {
        engineParts.push(o);
      }
      const mesh = o as THREE.Mesh;
      if (mesh.isMesh) {
        mesh.castShadow = true; mesh.receiveShadow = true;
        const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        for (const m of mats) if (m) stripRed(m);
      }
    });

    for (const r of toRemove) r.parent?.remove(r);
    this.root.add(model);
    this.root.updateMatrixWorld(true);

    // Pivot outboard engine right at the stern transom
    this.enginePivot.position.set(0, 0.25, -1.25);
    this.root.add(this.enginePivot);
    this.root.updateMatrixWorld(true);
    for (const p of engineParts) this.enginePivot.attach(p);
  }

  speed() {
    return this.vel.x * Math.sin(this.h) + this.vel.y * Math.cos(this.h);
  }

  update(dt: number, input: { thr?: boolean; brk?: boolean; st?: number } | null) {
    this.t += dt;
    const thr = input?.thr ? 1 : 0;
    const brk = input?.brk ? 1 : 0;
    const st = input?.st ?? 0;

    this.steerA += (st - this.steerA) * Math.min(1, dt * 8);
    this.thrA += (thr - this.thrA) * Math.min(1, dt * 6);

    const fwdX = Math.sin(this.h), fwdZ = Math.cos(this.h);
    const fwdSpd = this.vel.x * fwdX + this.vel.y * fwdZ;

    // Thrust & reverse
    const accel = thr ? 8.5 : brk ? (fwdSpd > 0.5 ? -9.0 : -3.5) : 0;
    this.vel.x += fwdX * accel * dt;
    this.vel.y += fwdZ * accel * dt;

    // Water drag (stronger laterally so the boat carves turns)
    const latX = Math.cos(this.h), latZ = -Math.sin(this.h);
    const latSpd = this.vel.x * latX + this.vel.y * latZ;
    const newFwd = (this.vel.x * fwdX + this.vel.y * fwdZ) * Math.exp(-0.55 * dt);
    const newLat = latSpd * Math.exp(-3.2 * dt);
    this.vel.x = fwdX * newFwd + latX * newLat;
    this.vel.y = fwdZ * newFwd + latZ * newLat;

    // Steering turns the boat proportional to forward/reverse speed
    const turnRate = -this.steerA * 1.45 * Math.min(1, Math.abs(newFwd) / 3.5) * (newFwd >= -0.2 ? 1 : -1);
    this.h += turnRate * dt;

    this.pos.x += this.vel.x * dt;
    this.pos.z += this.vel.y * dt;
    // Keep inside the 80x80m water basin (x: 42..118, z: -98..-22)
    this.pos.x = THREE.MathUtils.clamp(this.pos.x, 42, 118);
    this.pos.z = THREE.MathUtils.clamp(this.pos.z, -98, -22);
    this.pos.y = WATER_LEVEL + 0.48 + Math.sin(this.t * 2.1) * 0.035;

    this.root.position.copy(this.pos);
    this.root.rotation.y = this.h;
    this.root.rotation.x = -this.thrA * 0.06 + Math.sin(this.t * 1.7) * 0.012;
    this.root.rotation.z = -this.steerA * Math.min(1, Math.abs(newFwd) / 10) * 0.14;

    // Outboard engine animation: turns opposite to bow direction + vibrates/tilts under throttle
    this.enginePivot.rotation.y = -this.steerA * 0.45;
    this.enginePivot.rotation.x = -this.thrA * 0.08 + Math.sin(this.t * 45) * 0.006 * this.thrA;
  }

  poseDriver(mesh: THREE.Object3D) {
    mesh.visible = true;
    mesh.position.copy(this.root.position).add(new THREE.Vector3(0.18, -0.08, -0.72).applyEuler(this.root.rotation));
    mesh.rotation.copy(this.root.rotation);
    const rot = (name: string, x: number, y = 0, z = 0) => {
      const b = mesh.getObjectByName(name);
      if (b) b.rotation.set(x, y, z);
    };
    rot('Bip01_L_Thigh', -1.35, 0.1, 0.1);
    rot('Bip01_R_Thigh', -1.35, -0.1, -0.1);
    rot('Bip01_L_Calf', 1.45, 0, 0);
    rot('Bip01_R_Calf', 1.45, 0, 0);
    // Left arm reaches back to the outboard tiller handle and steers with enginePivot
    rot('Bip01_L_UpperArm', 0.55 - this.steerA * 0.35, 0.25 + this.steerA * 0.45, -0.25);
    rot('Bip01_L_Forearm', -0.95 - this.thrA * 0.08, 0, this.steerA * 0.25);
    rot('Bip01_R_UpperArm', 0.25, -0.15, 0.2);
    rot('Bip01_R_Forearm', -0.65, 0, 0);
    rot('Bip01_Head', 0.05, -this.steerA * 0.25, 0);
  }
}
