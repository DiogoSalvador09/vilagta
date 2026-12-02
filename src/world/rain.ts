// Rain: wind-slanted streaks in a box around the camera, and a smooth wet/dry transition that the
// ground and road shaders read through nightUniforms.uWet (darker, glossier surfaces, puddles).
import * as THREE from 'three';
import { nightUniforms } from './lighting';

const N = 9000;
const BOX = 38;

export class Rain {
  readonly mesh: THREE.LineSegments;
  raining = false;
  intensity = 0; // 0..1, eased
  private pos: Float32Array;
  private speed: Float32Array;

  constructor() {
    this.pos = new Float32Array(N * 6);
    this.speed = new Float32Array(N);
    for (let i = 0; i < N; i++) {
      const x = (Math.random() - 0.5) * BOX * 2, y = Math.random() * 30, z = (Math.random() - 0.5) * BOX * 2;
      this.pos.set([x, y, z, x, y - 0.6, z], i * 6);
      this.speed[i] = 16 + Math.random() * 8;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage));
    const m = new THREE.LineBasicMaterial({ color: 0xc8d2dc, transparent: true, opacity: 0, depthWrite: false });
    this.mesh = new THREE.LineSegments(g, m);
    this.mesh.frustumCulled = false;
  }

  toggle() { this.raining = !this.raining; return this.raining; }

  update(dt: number, cam: THREE.Vector3) {
    const target = this.raining ? 1 : 0;
    this.intensity += (target - this.intensity) * Math.min(1, dt * 0.5);
    // Ground soaks faster than it dries.
    const wet = nightUniforms.uWet;
    wet.value += ((this.raining ? 1 : 0) - wet.value) * Math.min(1, dt * (this.raining ? 0.25 : 0.05));
    const mat = this.mesh.material as THREE.LineBasicMaterial;
    mat.opacity = 0.32 * this.intensity;
    this.mesh.visible = this.intensity > 0.01;
    if (!this.mesh.visible) return;
    const wind = 2.5;
    for (let i = 0; i < N; i++) {
      const o = i * 6;
      let x = this.pos[o], y = this.pos[o + 1], z = this.pos[o + 2];
      const s = this.speed[i] * dt;
      y -= s; x += wind * dt;
      // keep the box around the camera
      if (y < cam.y - 2 || x - cam.x > BOX || x - cam.x < -BOX || z - cam.z > BOX || z - cam.z < -BOX) {
        x = cam.x + (Math.random() - 0.5) * BOX * 2; z = cam.z + (Math.random() - 0.5) * BOX * 2; y = cam.y + 8 + Math.random() * 22;
      }
      this.pos[o] = x; this.pos[o + 1] = y; this.pos[o + 2] = z;
      this.pos[o + 3] = x - wind * 0.03; this.pos[o + 4] = y - 0.55; this.pos[o + 5] = z;
    }
    (this.mesh.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;
  }
}
