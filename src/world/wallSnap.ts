// Things hung on walls (wall lanterns, street-name plates) put on the wall the game really has there. They were placed
// against the map's outlines, but many walls now stand elsewhere: the photo-rebuilt houses (landmarks/ref) and the
// blocks the LiDAR slid (align.json) put their fronts up to ~2 m from the outline, so lanterns and plates hung in the
// air or sank into the plaster (the friend, 4 Dec: "flying chandeliers and street name signs"). The physics colliders
// are the walls as built (generic blocks, the rebuilt fronts and volumes, the landmarks' shells): a few rays find the
// face behind each one and its normal.
import type RAPIER from '@dimforge/rapier3d-compat';
import type { Physics } from '../sim/physics';
import { WALL, type LampSpot } from './lamps/place';

export interface WallHit { x: number; z: number; nx: number; nz: number; gap: number }
/** The wall behind a point at height y that faces (ox, oz): its face on the facing line, its outward normal and the
 *  gap (+ = the wall is behind the point: hanging in the air; - = in front of it: buried), or null when fewer than
 *  three of the five rays find one facing that way within `reach` behind (or 1.2 m in front). */
export type WallFinder = (x: number, y: number, z: number, ox: number, oz: number, reach?: number) => WallHit | null;

const START = 1.2;   // the rays start this far in front, so a buried fitting finds the face in front of it
const PROBES: [number, number][] = [[0, 0], [-0.3, 0], [0.3, 0], [0, -0.4], [0, 0.3]];   // along the wall, up

/** Needs the colliders in the physics' query tree: Rapier only adds new ones there on a world.step() (main.ts). */
export function physWalls(phys: Physics): WallFinder {
  const { R, world: W } = phys;
  const fixed = (c: RAPIER.Collider) => { const b = c.parent(); return !b || b.isFixed(); };
  const ray = new R.Ray({ x: 0, y: 0, z: 0 }, { x: 1, y: 0, z: 0 });
  return (x, y, z, ox, oz, reach = 2.5) => {
    const tx = -oz, tz = ox, ds: number[] = [];
    let nx = 0, nz = 0;
    for (const [s, dy] of PROBES) {
      ray.origin = { x: x + ox * START + tx * s, y: y + dy, z: z + oz * START + tz * s };
      ray.dir = { x: -ox, y: 0, z: -oz };
      const h = W.castRayAndGetNormal(ray, START + reach, true, undefined, undefined, undefined, undefined, fixed);
      if (!h || h.timeOfImpact < 0.03) continue;                           // (started inside something)
      const n = h.normal, nl = Math.hypot(n.x, n.z);
      if (nl < 0.7 || (n.x * ox + n.z * oz) / nl < 0.6) continue;          // a wall facing our way, not a sill or a back
      ds.push(h.timeOfImpact); nx += n.x / nl; nz += n.z / nl;
    }
    if (ds.length < 3) return null;
    ds.sort((a, b) => a - b);
    const t = ds[ds.length >> 1], nl = Math.hypot(nx, nz);
    return { x: x + ox * (START - t), z: z + oz * (START - t), nx: nx / nl, nz: nz / nl, gap: t - START };
  };
}

/** The wall nearest a fitting facing (ox, oz) that has none behind it: further behind (up to 4 m: a front rebuilt
 *  set back), or any other way round it (up to 3 m, 16 directions: baked facing the wrong way, standing past the
 *  corner of its building, a rounded corner), the fitting then facing out of that wall. Null: nothing near, it
 *  hangs in the air. (Five rays must agree, so a post or a bollard doesn't count as a wall.) */
export function nearestWall(wall: WallFinder, x: number, y: number, z: number, ox: number, oz: number): WallHit | null {
  const back = wall(x, y, z, ox, oz, 4);
  if (back && back.gap < 2.5) return back;
  let best = back, bd = back ? back.gap - 0.5 : Infinity;   // (a little in favour of the facing it was given)
  for (let k = 1; k < 16; k++) {
    const a = (k / 16) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
    const h = wall(x, y, z, ox * c - oz * s, ox * s + oz * c, 3);
    if (h && Math.abs(h.gap) < bd) { best = h; bd = Math.abs(h.gap); }
  }
  return best;
}

/** Wall lanterns onto their walls, facing out of them; the ones with no wall near (hanging in the air) go.
 *  Light-only spots (no model) stay as they are. */
export function snapWallLamps(spots: LampSpot[], wall: WallFinder): LampSpot[] {
  let moved = 0, turned = 0, dropped = 0;
  const out = spots.filter((l) => {
    if (l.kind !== WALL || l.noModel) return true;
    const ox = Math.cos(l.yaw), oz = -Math.sin(l.yaw);
    const h = wall(l.x, l.y, l.z, ox, oz) ?? wall(l.x, l.y, l.z, ox, oz, 4);   // (lanterns only further back: they face their street)
    if (!h) { dropped++; return false; }
    let nx = ox, nz = oz;
    if (h.nx * ox + h.nz * oz < 0.995) { nx = h.nx; nz = h.nz; turned++; }   // more than ~6 degrees off the wall
    if (Math.abs(h.gap) > 0.04) moved++;
    l.x = h.x + nx * 0.03; l.z = h.z + nz * 0.03; l.yaw = Math.atan2(-nz, nx);
    l.lx = l.x + nx * 0.52; l.lz = l.z + nz * 0.52;
    return true;
  });
  console.info('wall lamps on their walls', { moved, turned, dropped });
  return out;
}
