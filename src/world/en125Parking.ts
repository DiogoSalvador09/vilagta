// Cars parked along the EN125 out west (8 Dec 2026, Street View / Mapillary rd059, rd063-rd065: through the built-up
// stretches cars stand parallel along the road's edge, on the paving outside the carriageway; the west strip had none).
// North side only (the south side has the red cycle lane at the edge, en125Lane.ts): spots 5-9 m apart, parallel, their
// middle ~1 m outside the carriageway's edge, where a building stands within 20 m on that side; 35-85% taken by stretch (a
// hash, so it stays the same). Kept clear of junctions (8 m), zebras (7 m), lamp posts (3.5 m) and the roundabouts.
// Static, solid: the town's parked cars (parkedCars.ts).
import * as THREE from 'three';
import type { World } from './data';
import type { Terrain } from './ground';
import type { Physics } from '../sim/physics';
import { buildParkedCars, type ParkSlot } from './parkedCars';
import { hash01 } from './data';
import { islandRings } from './roundaboutIslands';

const STEP = 6, OUT = 1.0;
const segD = (x: number, z: number, p: Float32Array) => { let b = 1e9; for (let i = 2; i < p.length; i += 2) { const ax = p[i - 2], az = p[i - 1], ex = p[i] - ax, ez = p[i + 1] - az, L2 = ex * ex + ez * ez || 1, t = Math.max(0, Math.min(1, ((x - ax) * ex + (z - az) * ez) / L2)); b = Math.min(b, Math.hypot(x - ax - ex * t, z - az - ez * t)); } return b; };

export async function buildEn125Parking(world: World, terrain: Terrain, group: THREE.Group, phys: Physics, lamps: { x: number; z: number }[]): Promise<{ update: (cam: THREE.Camera) => void } | null> {
  let zebras: number[][] = [];
  try { zebras = ((await (await fetch('/world/oeste-crossings.json')).json()) as { list: number[][] }).list; } catch { /* none */ }
  const rings = islandRings([world]);
  const en = world.roads.filter((r) => r.drivable && r.cls === 'primary' && !r.roundabout);
  const others = world.roads.filter((r) => r.drivable && r.cls !== 'primary');
  const slots: ParkSlot[] = [];
  for (const r of en) {
    const p = r.pts, hw = r.width / 2; let acc = 3;
    for (let i = 2; i < p.length; i += 2) {
      const ax = p[i - 2], az = p[i - 1], bx = p[i], bz = p[i + 1], L = Math.hypot(bx - ax, bz - az); if (L < 1) continue;
      const tx = (bx - ax) / L, tz = (bz - az) / L; let nx = -tz, nz = tx; if (nz > 0) { nx = -nx; nz = -nz; }   // north
      // (real kerbside parking is irregular: gaps of 5-9 m, a car's spot jittered along and off the kerb, fuller in some
      //  stretches than others)
      for (let s = acc; s < L; s += 5 + 4 * hash01(Math.round((ax + s) * 13) + Math.round(az * 7))) {
        const j = (hash01(Math.round(s * 17) + 5) - 0.5) * 1.2, o = OUT + (hash01(Math.round(s * 11) + 9) - 0.5) * 0.3;
        const x = ax + tx * (s + j) + nx * (hw + o), z = az + tz * (s + j) + nz * (hw + o);
        const fill = 0.35 + 0.5 * hash01(Math.floor((ax + tx * s) / 40) * 31 + Math.floor((az + tz * s) / 40));
        if (hash01(Math.round(x * 3) * 7919 + Math.round(z * 3)) > fill) continue;
        // built-up: a building within 20 m on this side
        const built = world.buildings.some((b) => { for (let k = 0; k < b.pts.length; k += 2) { const dx = b.pts[k] - x, dz = b.pts[k + 1] - z; if (dx * dx + dz * dz < 400 && dx * nx + dz * nz > 0) return true; } return false; });
        if (!built) continue;
        if (others.some((o) => segD(x, z, o.pts) < 8 + o.width / 2)) continue;
        if (zebras.some((c) => Math.hypot(c[0] - x, c[1] - z) < 7)) continue;
        if (lamps.some((l) => Math.hypot(l.x - x, l.z - z) < 3.5)) continue;
        if (rings.some((q) => Math.hypot(q.cx - x, q.cz - z) < q.R + 22)) continue;
        if (world.buildings.some((b) => { const q = b.pts; let c = false; for (let a = 0, j = q.length - 2; a < q.length; j = a, a += 2) { if ((q[a + 1] > z) !== (q[j + 1] > z) && x < ((q[j] - q[a]) * (z - q[a + 1])) / (q[j + 1] - q[a + 1]) + q[a]) c = !c; } return c; })) continue;
        slots.push({ x, y: terrain.heightAt(x, z), z, yaw: Math.atan2(tx, tz) + (hash01(Math.round(x * 5) + 3) < 0.5 ? Math.PI : 0) + (hash01(Math.round(z * 5)) - 0.5) * 0.04 });
      }
      acc = ((acc - L) % STEP + STEP) % STEP;
    }
  }
  console.info('[en125] kerbside parked cars', slots.length);
  const cars = await buildParkedCars(slots, group, phys);
  return cars ? { update: (cam: THREE.Camera) => cars.update(cam.position.x, cam.position.z, cam) } : null;
}
