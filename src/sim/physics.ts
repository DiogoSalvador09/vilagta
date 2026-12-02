// Rapier world: ground heightfield + one static trimesh for every building.
import RAPIER from '@dimforge/rapier3d-compat';
import type { Terrain } from '../world/ground';

export type Rapier = typeof RAPIER;

/**
 * Collision group of the drawn ground surfaces that lie a few cm above the terrain (road ribbons 3.4-5 cm, the
 * Teófilo Braga paving 2.2 cm). Without them feet stood on the terrain under the road, shoes sunk into it.
 * Vehicles leave them out (NOT_SURFACE): their wheels keep the ground they were tuned on.
 */
export const SURFACE = 0x0008;
/** Query groups: every collider except the drawn surfaces. */
export const NOT_SURFACE = ((0xffff << 16) | (0xffff & ~SURFACE)) >>> 0;

export class Physics {
  readonly R: Rapier;
  readonly world: RAPIER.World;
  private acc = 0;
  static readonly DT = 1 / 60;

  private constructor(R: Rapier) {
    this.R = R;
    this.world = new R.World({ x: 0, y: -9.81, z: 0 });
    this.world.timestep = Physics.DT;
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

  /** A drawn ground surface (world-space vertices: roads, paving) as a collider in the SURFACE group. */
  addSurfaceMesh(verts: ArrayLike<number>, idx: ArrayLike<number> | undefined) {
    if (!idx || !idx.length) return;
    const desc = this.R.ColliderDesc.trimesh(Float32Array.from(verts), Uint32Array.from(idx))
      .setFriction(1.0).setCollisionGroups(((SURFACE << 16) | 0xffff) >>> 0);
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
