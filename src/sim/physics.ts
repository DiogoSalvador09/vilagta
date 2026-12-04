// Rapier world: ground heightfield + one static trimesh for every building.
import RAPIER from '@dimforge/rapier3d-compat';
import type { Terrain } from '../world/ground';

export type Rapier = typeof RAPIER;

export class Physics {
  readonly R: Rapier;
  readonly world: RAPIER.World;
  private acc = 0;
  static readonly DT = 1 / 60;

  private constructor(R: Rapier) {
    this.R = R;
    this.world = new R.World({ x: 0, y: -9.81, z: 0 });
    this.world.timestep = Physics.DT;
    // Rapier runs mapNewSoftBodies() after EVERY world.step(): it walks every collider in the town through a JS
    // callback and copies the whole collider map into a fresh array, only to notice colliders / bodies the Rust side
    // added or dropped. Ours never appear that way (createCollider / createRigidBody map them at once), so each
    // step made ~25 MB/s of garbage for nothing, and the GC paid it back as 200-380 ms freezes every few seconds
    // (perf probe, 4 Dec). Now it runs only after something was removed (a removal can take colliders with it).
    const w = this.world as unknown as Record<string, (...a: unknown[]) => unknown>;
    const sync = w.mapNewSoftBodies.bind(w);
    let dirty = true;
    w.mapNewSoftBodies = () => { if (dirty) { dirty = false; sync(); } };
    for (const k of ['removeRigidBody', 'removeCollider', 'removeImpulseJoint', 'removeMultibodyJoint', 'removeCharacterController']) {
      const f = w[k]; if (typeof f !== 'function') continue;
      w[k] = (...a: unknown[]) => { dirty = true; return f.apply(w, a); };
    }
  }

  static async create(): Promise<Physics> {
    await RAPIER.init();
    return new Physics(RAPIER);
  }

  addTerrain(t: Terrain) {
    const hf = t.heightfield();
    const desc = this.R.ColliderDesc.heightfield(hf.nrows, hf.ncols, hf.heights, hf.scale)
      .setTranslation(hf.centre.x, 0, hf.centre.z)
      .setFriction(1.0);
    this.world.createCollider(desc);
  }

  addStaticMesh(verts: Float32Array, idx: Uint32Array) {
    const desc = this.R.ColliderDesc.trimesh(verts, idx).setFriction(0.6);
    this.world.createCollider(desc);
  }

  /** Fixed-step integration; `pre` runs before every sub-step (vehicle controllers need that). */
  step(dt: number, pre: (dt: number) => void): number {
    this.acc += Math.min(dt, 0.1);
    let steps = 0;
    while (this.acc >= Physics.DT && steps < 5) {
      pre(Physics.DT);
      this.world.step();
      this.acc -= Physics.DT;
      steps++;
    }
    return this.acc / Physics.DT; // interpolation alpha
  }

  groundY(x: number, z: number, fromY = 60): number | null {
    const ray = new this.R.Ray({ x, y: fromY, z }, { x: 0, y: -1, z: 0 });
    const hit = this.world.castRay(ray, 200, true);
    return hit ? fromY - hit.timeOfImpact : null;
  }
}
