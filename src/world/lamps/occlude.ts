// Cheap line-of-sight against building footprints (2.5D): is a lamp hidden behind a building from the
// camera? Used to fade the halos of nearby lamps that are round a corner, so their glow doesn't leak
// over rooftops and walls (the halo is a lens effect: no direct view of the bulb, no halo).
import type { World } from '../data';
import type { Terrain } from '../ground';

export class Occluder {
  private cell = 10;
  private cells = new Map<number, number[]>(); // cell -> edge indices
  private e: Float32Array; // ax, az, bx, bz, top, bottom per edge
  private stamp: Uint32Array;
  private q = 1;

  constructor(world: World, terrain: Terrain) {
    const e: number[] = [];
    const b = terrain.box;
    for (const bd of world.buildings) {
      const p = bd.pts, n = p.length / 2;
      if (n < 3 || p[0] < b.minx || p[0] > b.maxx || p[1] < b.minz || p[1] > b.maxz) continue;
      let ground = Infinity;
      for (let i = 0; i < n; i++) ground = Math.min(ground, terrain.heightAt(p[i * 2], p[i * 2 + 1]));
      ground = Math.max(ground, -0.5);
      const top = ground + bd.height + 0.5, bottom = ground - 0.4 + bd.minHeight;
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n;
        const id = e.length / 6;
        e.push(p[i * 2], p[i * 2 + 1], p[j * 2], p[j * 2 + 1], top, bottom);
        const c = this.cell;
        const x0 = Math.floor(Math.min(p[i * 2], p[j * 2]) / c), x1 = Math.floor(Math.max(p[i * 2], p[j * 2]) / c);
        const z0 = Math.floor(Math.min(p[i * 2 + 1], p[j * 2 + 1]) / c), z1 = Math.floor(Math.max(p[i * 2 + 1], p[j * 2 + 1]) / c);
        for (let iz = z0; iz <= z1; iz++) for (let ix = x0; ix <= x1; ix++) {
          const k = key(ix, iz);
          let a = this.cells.get(k);
          if (!a) this.cells.set(k, (a = []));
          a.push(id);
        }
      }
    }
    this.e = new Float32Array(e);
    this.stamp = new Uint32Array(this.e.length / 6);
  }

  /** True if a building blocks the segment from (ax,ay,az) to (bx,by,bz), ignoring the last `skip` metres. */
  blocked(ax: number, ay: number, az: number, bx: number, by: number, bz: number, skip = 0.6): boolean {
    const dx = bx - ax, dz = bz - az;
    const len = Math.hypot(dx, dz);
    if (len < 0.5) return false;
    const tEnd = Math.max(0, 1 - skip / len);
    const q = ++this.q;
    const steps = Math.ceil(len / (this.cell * 0.5));
    const c = this.cell, E = this.e;
    for (let s = 0; s <= steps; s++) {
      const t = s / steps;
      const cx = Math.floor((ax + dx * t) / c), cz = Math.floor((az + dz * t) / c);
      for (let oz = -1; oz <= 1; oz++) for (let ox = -1; ox <= 1; ox++) {
        if (ox !== 0 && oz !== 0) continue;
        const a = this.cells.get(key(cx + ox, cz + oz));
        if (!a) continue;
        for (const id of a) {
          if (this.stamp[id] === q) continue;
          this.stamp[id] = q;
          const o = id * 6;
          const ex = E[o + 2] - E[o], ez = E[o + 3] - E[o + 1];
          const den = dx * ez - dz * ex;
          if (Math.abs(den) < 1e-9) continue;
          const wx = E[o] - ax, wz = E[o + 1] - az;
          const tt = (wx * ez - wz * ex) / den;
          const u = (wx * dz - wz * dx) / den;
          if (tt < 0 || tt > tEnd || u < 0 || u > 1) continue;
          const y = ay + (by - ay) * tt;
          if (y < E[o + 4] && y > E[o + 5]) return true;
        }
      }
    }
    return false;
  }
}

const key = (ix: number, iz: number) => (ix + 32768) * 65536 + (iz + 32768);
