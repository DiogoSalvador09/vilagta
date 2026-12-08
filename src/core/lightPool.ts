// A few real point lights shared by every point light the town asks for (perf, 8 Dec 2026).
//
// three.js writes every point light in the scene into every lit shader, as an unrolled loop: the town had 12 (the 6
// street-lamp lights near the camera, 3 in the flat at Reinaldo nº 15, 2 in Bloco D, the pistol's muzzle flash), so
// every lit pixel in town ran the lighting 12 times and every lit shader carried 12 copies of the code, though the
// flats' 5 only ever light anything when you're inside them (and the lamps only at night). Here the scene keeps N
// real lights; the others are taken out of the scene graph and their owners go on setting intensity / colour /
// position / distance on them exactly as before. Each frame the N most relevant ones that are on (nearest for
// their reach) are copied onto the real ones. Outside at night that is the 6 lamps, as before; in the flat at night
// its 3 room lights + the 3 nearest lamps.
import * as THREE from 'three';

interface Virt { l: THREE.PointLight; parent: THREE.Object3D }

export class LightPool {
  readonly real: THREE.PointLight[] = [];
  private virt: Virt[] = [];
  private readonly v = new THREE.Vector3();
  private readonly cand: { e: Virt; k: number; x: number; y: number; z: number }[] = [];

  constructor(scene: THREE.Scene, n: number) {
    for (let i = 0; i < n; i++) {
      const pl = new THREE.PointLight(0xffffff, 0, 10, 2);
      pl.castShadow = false; pl.name = 'light-pool';
      scene.add(pl);
      this.real.push(pl);
    }
  }

  /** Every PointLight under `root` except the pool's own and `except` stops being a scene light and is fed through the
   *  pool. Returns how many. */
  adoptAll(root: THREE.Object3D, except: THREE.Object3D[] = []): number {
    const found: THREE.PointLight[] = [];
    root.traverse((o) => { const l = o as THREE.PointLight; if (l.isPointLight && !this.real.includes(l) && !except.includes(l) && !l.castShadow) found.push(l); });
    for (const l of found) { const parent = l.parent!; l.removeFromParent(); this.virt.push({ l, parent }); }
    return found.length;
  }

  /** After the owners have updated their lights and the scene's world matrices are current. */
  update(cam: THREE.Vector3) {
    const c = this.cand; c.length = 0;
    for (const e of this.virt) {
      if (!(e.l.intensity > 0) || !e.l.visible) continue;
      let shown = true; for (let a: THREE.Object3D | null = e.parent; a; a = a.parent) if (!a.visible) { shown = false; break; }
      if (!shown) continue;
      this.v.copy(e.l.position).applyMatrix4(e.parent.matrixWorld);
      const reach = e.l.distance > 0 ? e.l.distance : 50;
      c.push({ e, k: this.v.distanceTo(cam) / reach, x: this.v.x, y: this.v.y, z: this.v.z });
    }
    c.sort((a, b) => a.k - b.k);
    for (let i = 0; i < this.real.length; i++) {
      const r = this.real[i], s = c[i];
      if (!s) { r.intensity = 0; continue; }
      r.position.set(s.x, s.y, s.z);
      r.color.copy(s.e.l.color); r.intensity = s.e.l.intensity; r.distance = s.e.l.distance; r.decay = s.e.l.decay;
      r.updateMatrixWorld();
    }
  }
}
