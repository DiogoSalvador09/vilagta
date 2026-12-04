// Where the street lamps go. OSM has almost no lamp nodes for Vila Real, so they are laid out the way the
// town actually lights its streets:
//  - Pombaline grid (the old centre): black iron wall lanterns on the facades, alternating sides.
//  - Riverfront Avenida da República + pedestrian streets: classic cast-iron posts topped by a lantern.
//  - Avenues (primary/secondary/tertiary) elsewhere: tall modern LED poles on both sides.
//  - Residential streets elsewhere: modern poles on one side.
// Lamps outside the near box only get a halo (the far town / Ayamonte across the river at night).
import { PHOTO_GLOBE_LAMPS, PHOTO_WALL_LAMPS, noLampHere } from '../roadFixes';
import { hash01, type World } from '../data';
import type { Terrain } from '../ground';
import { REINALDO_LAMPS, REINALDO_STREET } from '../landmarks/reinaldo';

export const WALL = 0, CLASSIC = 1, MODERN = 2, GLOBE = 3;
export type LampKind = typeof WALL | typeof CLASSIC | typeof MODERN | typeof GLOBE;

export interface LampSpot {
  kind: LampKind;
  /** Light only (the model belongs to someone else, e.g. the riverfront masts in landmarks/places.ts). */
  noModel?: boolean;
  /** Model base (wall point for wall lanterns, pole foot otherwise). */
  x: number; y: number; z: number;
  /** Rotation about Y: model +X (the arm / outward from the wall) points along (cos yaw, -sin yaw). */
  yaw: number;
  scale: number;
  /** Light centre (lantern glass / LED panel). */
  lx: number; ly: number; lz: number;
  /** Linear light colour, already multiplied by the lamp's power. */
  r: number; g: number; b: number;
  /** Has a model and paints the lamp map (inside the near box). */
  near: boolean;
}

// Light colours (linear). Warm 2200-2400 K for the historic lanterns, ~3000 K LED for avenues,
// a few old sodium heads left on the outskirts.
const WARM: [number, number, number] = [1.0, 0.56, 0.25];

const CENTRE_R = 450; // Pombaline grid radius around the praça
const MOUNT = 4.4; // wall lantern bracket height

interface Edge { ax: number; az: number; bx: number; bz: number; bi: number }

class Grid<T> {
  private cells = new Map<number, T[]>();
  constructor(private cell: number) {}
  private key(ix: number, iz: number) { return (ix + 32768) * 65536 + (iz + 32768); }
  addBox(minx: number, minz: number, maxx: number, maxz: number, v: T) {
    const c = this.cell;
    for (let iz = Math.floor(minz / c); iz <= Math.floor(maxz / c); iz++)
      for (let ix = Math.floor(minx / c); ix <= Math.floor(maxx / c); ix++) {
        const k = this.key(ix, iz);
        let a = this.cells.get(k);
        if (!a) this.cells.set(k, (a = []));
        a.push(v);
      }
  }
  at(x: number, z: number): T[] | undefined { return this.cells.get(this.key(Math.floor(x / this.cell), Math.floor(z / this.cell))); }
  near(x: number, z: number, r: number, out: Set<T>) {
    const c = this.cell;
    for (let iz = Math.floor((z - r) / c); iz <= Math.floor((z + r) / c); iz++)
      for (let ix = Math.floor((x - r) / c); ix <= Math.floor((x + r) / c); ix++) {
        const a = this.cells.get(this.key(ix, iz));
        if (a) for (const v of a) out.add(v);
      }
  }
}

export function placeLamps(world: World, terrain: Terrain): LampSpot[] {
  const nb = terrain.box;
  const inNear = (x: number, z: number) => x > nb.minx + 2 && x < nb.maxx - 2 && z > nb.minz + 2 && z < nb.maxz - 2;

  // Building edges (for facades + rays) and footprints (inside tests).
  const edges = new Grid<Edge>(8);
  const foot = new Grid<number>(16);
  world.buildings.forEach((b, bi) => {
    const p = b.pts, n = p.length / 2;
    if (n < 3) return;
    let minx = Infinity, minz = Infinity, maxx = -Infinity, maxz = -Infinity;
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      const e = { ax: p[i * 2], az: p[i * 2 + 1], bx: p[j * 2], bz: p[j * 2 + 1], bi };
      // no wall lamps on hand-made landmarks (their walls aren't where the OSM outline is)
      if (!b.landmark) edges.addBox(Math.min(e.ax, e.bx), Math.min(e.az, e.bz), Math.max(e.ax, e.bx), Math.max(e.az, e.bz), e);
      minx = Math.min(minx, p[i * 2]); maxx = Math.max(maxx, p[i * 2]); minz = Math.min(minz, p[i * 2 + 1]); maxz = Math.max(maxz, p[i * 2 + 1]);
    }
    foot.addBox(minx, minz, maxx, maxz, bi);
  });
  const insideBuilding = (x: number, z: number, pad = 0.6) => {
    const set = new Set<number>();
    foot.near(x, z, pad, set);
    for (const bi of set) {
      const p = world.buildings[bi].pts, n = p.length / 2;
      let inside = false;
      for (let i = 0, j = n - 1; i < n; j = i++) {
        const xi = p[i * 2], zi = p[i * 2 + 1], xj = p[j * 2], zj = p[j * 2 + 1];
        if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) inside = !inside;
      }
      if (inside) return true;
      // Too close to a wall also counts (a pole glued to a facade looks wrong).
      for (let i = 0, j = n - 1; i < n; j = i++) if (segDist(x, z, p[j * 2], p[j * 2 + 1], p[i * 2], p[i * 2 + 1]) < pad) return true;
    }
    return false;
  };

  // Drivable road segments (keep poles off the asphalt).
  interface Seg { ax: number; az: number; bx: number; bz: number; hw: number }
  const segs = new Grid<Seg>(16);
  for (const r of world.roads) {
    if (!r.drivable || r.cls === 'track' || r.bridge) continue;
    const p = r.pts;
    for (let i = 2; i < p.length; i += 2) {
      const s = { ax: p[i - 2], az: p[i - 1], bx: p[i], bz: p[i + 1], hw: r.width / 2 };
      segs.addBox(Math.min(s.ax, s.bx) - 8, Math.min(s.az, s.bz) - 8, Math.max(s.ax, s.bx) + 8, Math.max(s.az, s.bz) + 8, s);
    }
  }
  const onRoad = (x: number, z: number, margin: number) => {
    const a = segs.at(x, z);
    if (a) for (const s of a) if (segDist(x, z, s.ax, s.az, s.bx, s.bz) < s.hw + margin) return true;
    return false;
  };

  // First facade hit along a ray from the road centre.
  const rayFacade = (x: number, z: number, dx: number, dz: number, tmin: number, tmax: number) => {
    const set = new Set<Edge>();
    for (let t = 0; t <= tmax + 4; t += 4) edges.near(x + dx * t, z + dz * t, 4, set);
    let best: { t: number; e: Edge } | null = null;
    for (const e of set) {
      const ex = e.bx - e.ax, ez = e.bz - e.az;
      const den = dx * ez - dz * ex;
      if (Math.abs(den) < 1e-6) continue;
      const wx = e.ax - x, wz = e.az - z;
      const t = (wx * ez - wz * ex) / den;
      const u = (wx * dz - wz * dx) / den;
      if (u < 0.05 || u > 0.95 || t < tmin || t > tmax) continue;
      // Facade must roughly face the street.
      const el = Math.hypot(ex, ez);
      if (Math.abs(dx * ez - dz * ex) / el < 0.55) continue;
      if (!best || t < best.t) best = { t, e };
    }
    return best;
  };

  const out: LampSpot[] = [];
  const taken = new Grid<LampSpot>(8);
  const free = (x: number, z: number, d: number) => {
    const set = new Set<LampSpot>();
    taken.near(x, z, d, set);
    for (const l of set) if ((l.x - x) ** 2 + (l.z - z) ** 2 < d * d) return false;
    return true;
  };
  let seq = 0;
  const push = (l: Omit<LampSpot, 'r' | 'g' | 'b' | 'near'>, col: [number, number, number], power: number) => {
    const h = hash01(seq++ * 7919 + 17);
    const p = power * (0.88 + 0.24 * h);
    const tint = (hash01(seq * 31 + 5) - 0.5) * 0.06;
    const spot: LampSpot = { ...l, r: col[0] * p, g: col[1] * p * (1 + tint), b: col[2] * p * (1 + tint * 2), near: inNear(l.x, l.z) };
    out.push(spot);
    taken.addBox(l.x, l.z, l.x, l.z, spot);
  };

  const pole = (kind: LampKind, x: number, z: number, tx: number, tz: number, scale: number, col: [number, number, number], power: number, minGap: number) => {
    if (!free(x, z, minGap) || noLampHere(x, z)) return false;
    if (onRoad(x, z, 0.35)) return false;
    if (inNear(x, z) && (terrain.isWater(x, z) || insideBuilding(x, z, 0.5))) return false;
    // tx,tz: unit vector from the pole toward the road.
    const yaw = Math.atan2(-tz, tx);
    const y = terrain.heightAt(x, z);
    if (kind === CLASSIC) push({ kind, x, y, z, yaw, scale, lx: x, ly: y + 4.53 * scale, lz: z }, col, power);
    else if (kind === GLOBE) push({ kind, x, y, z, yaw, scale, lx: x, ly: y + 3.95 * scale, lz: z }, col, power);
    else push({ kind, x, y, z, yaw, scale, lx: x + tx * 1.72 * scale, ly: y + 7.86 * scale, lz: z + tz * 1.72 * scale }, col, power);
    return true;
  };

  // Order: avenues first so they win the spacing, then pedestrian streets, then the rest.
  const rank = (c: string, name: string | null) => (name === 'Avenida da República' ? 0 : c === 'primary' || c === 'secondary' || c === 'trunk' ? 1 : c === 'tertiary' ? 2 : c === 'pedestrian' ? 3 : 4);
  const roads = world.roads
    .map((r, i) => ({ r, i }))
    .filter(({ r }) => !r.bridge && ['primary', 'secondary', 'trunk', 'tertiary', 'residential', 'unclassified', 'living_street', 'pedestrian', 'footway'].includes(r.cls))
    .sort((a, b) => rank(a.r.cls, a.r.name) - rank(b.r.cls, b.r.name));

  // Rua Reinaldo Manuel dos Santos: white globes on posts along the east pavement (the owner's street, landmarks/reinaldo.ts)
  for (const [x, z, tx, tz] of REINALDO_LAMPS()) pole(GLOBE, x, z, tx, tz, 1, WARM, 1.1, 6);
  for (const [x, z, tx, tz] of PHOTO_GLOBE_LAMPS) pole(GLOBE, x, z, tx, tz, 1, WARM, 1.1, 6);   // from Diogo's photos (roadFixes.ts)
  for (const [x, z, h, ox, oz, lightOnly] of PHOTO_WALL_LAMPS) {   // wall lamps from the photos (roadFixes.ts)
    const y = terrain.heightAt(x, z);
    if (lightOnly) push({ kind: WALL, x, y: y + h, z, yaw: Math.atan2(-oz, ox), scale: 1, lx: x + ox * 0.25, ly: y + h, lz: z + oz * 0.25, noModel: true }, WARM, 0.7);
    else push({ kind: WALL, x, y: y + h, z, yaw: Math.atan2(-oz, ox), scale: 1, lx: x + ox * 0.52, ly: y + h + 0.33, lz: z + oz * 0.52 }, WARM, 1.0);
  }

  for (const { r, i: ri } of roads) {
    if (r.name === REINALDO_STREET) continue;
    const p = r.pts, n = p.length / 2;
    if (n < 2) continue;
    const hw = r.width / 2;
    const riverfront = r.name === 'Avenida da República';
    const avenue = r.cls === 'primary' || r.cls === 'secondary' || r.cls === 'trunk' || r.cls === 'tertiary';
    const ped = r.cls === 'pedestrian' || r.cls === 'footway';
    // Footways only near town (promenades); they are everywhere in the far data.
    if (r.cls === 'footway' && !inNear(p[0], p[1])) continue;
    let total = 0;
    for (let i = 1; i < n; i++) total += Math.hypot(p[i * 2] - p[i * 2 - 2], p[i * 2 + 1] - p[i * 2 - 1]);
    if (total < 6) continue;

    let spacing: number;
    if (riverfront) spacing = 24;
    else if (avenue) spacing = 28;
    else if (ped) spacing = 19;
    else spacing = 19; // grid streets (alternating) / residential poles (one side, see below)
    const start = spacing * (0.3 + 0.4 * hash01(ri * 13 + 1));

    let seg = 0, segStart = 0, k = 0;
    for (let s = start; s < total - 2; s += spacing, k++) {
      while (seg < n - 2) {
        const l = Math.hypot(p[seg * 2 + 2] - p[seg * 2], p[seg * 2 + 3] - p[seg * 2 + 1]);
        if (segStart + l >= s) break;
        segStart += l; seg++;
      }
      const ax = p[seg * 2], az = p[seg * 2 + 1], bx = p[seg * 2 + 2], bz = p[seg * 2 + 3];
      const sl = Math.hypot(bx - ax, bz - az) || 1;
      const f = Math.min(1, (s - segStart) / sl);
      const cx = ax + (bx - ax) * f, cz = az + (bz - az) * f;
      const dx = (bx - ax) / sl, dz = (bz - az) / sl;
      const nx = -dz, nz = dx; // left normal
      const dCentre = Math.hypot(cx, cz);
      const centre = dCentre < CENTRE_R;

      if (riverfront || (avenue && !centre)) {
        // Both sides, staggered a little so the two rows don't mirror exactly.
        for (const side of [1, -1]) {
          const off = hw + 0.85 + (riverfront ? 0.4 : 0);
          const sx = cx + nx * off * side + dx * (side > 0 ? 0 : spacing * 0.5), sz = cz + nz * off * side + dz * (side > 0 ? 0 : spacing * 0.5);
          // the river (east) side of Av. da República has the white masts instead (landmarks/places.ts, 2025 photos)
          if (riverfront && nx * side > 0.3) continue;
          if (riverfront) pole(CLASSIC, sx, sz, -nx * side, -nz * side, 1.0, WARM, 1.25, 9);
          else pole(MODERN, sx, sz, -nx * side, -nz * side, 1.0, WARM, 1.1, 10);   // same light as the black lanterns (Diogo)
        }
        continue;
      }

      if (centre) {
        // Wall lantern on the facade, alternating sides; a classic post where there is no facade.
        const side = (k + ri) % 2 === 0 ? 1 : -1;
        const order = [side, -side];
        let placed = false;
        for (const sd of order) {
          const rx = nx * sd, rz = nz * sd;
          const hit = rayFacade(cx, cz, rx, rz, Math.max(1.2, hw - 1.5), hw + (ped ? 9 : 6.5));
          if (!hit) continue;
          const b = world.buildings[hit.e.bi];
          const mount = Math.min(MOUNT, b.height - 0.9);
          if (mount < 2.7) continue;
          const wx = cx + rx * (hit.t - 0.04), wz = cz + rz * (hit.t - 0.04);
          if (!free(wx, wz, 8) || noLampHere(wx, wz)) { placed = true; break; }
          const y = terrain.heightAt(wx, wz);
          // Outward = back toward the street, perpendicular to the facade.
          const ex = hit.e.bx - hit.e.ax, ez = hit.e.bz - hit.e.az, el = Math.hypot(ex, ez);
          let ox = ez / el, oz = -ex / el;
          if (ox * rx + oz * rz > 0) { ox = -ox; oz = -oz; }
          push({ kind: WALL, x: wx, y: y + mount, z: wz, yaw: Math.atan2(-oz, ox), scale: 1, lx: wx + ox * 0.52, ly: y + mount + 0.33, lz: wz + oz * 0.52 }, WARM, 1.0);
          placed = true;
          break;
        }
        if (!placed && (ped || k % 2 === 0)) {
          const off = ped ? Math.min(hw + 0.6, 2.2) : hw + 0.8;
          if (ped && hw < 2.5) {
            // Narrow path or square: post at the centre line.
            pole(CLASSIC, cx + nx * 0.9, cz + nz * 0.9, -nx, -nz, 0.95, WARM, 1.1, 9);
          } else pole(CLASSIC, cx + nx * off * side, cz + nz * off * side, -nx * side, -nz * side, 0.95, WARM, 1.1, 9);
        }
        continue;
      }

      // Residential outside the centre: one side, every other station (≈38 m), a few old sodium heads.
      if (k % 2 === 1 || ped) continue;
      const side = hash01(ri * 3 + 7) < 0.5 ? 1 : -1;
      const off = hw + 0.8;
      pole(MODERN, cx + nx * off * side, cz + nz * off * side, -nx * side, -nz * side, 0.86, WARM, 1.1, 12);   // same light as the black lanterns (Diogo)
    }
  }

  // OSM lamp nodes, if any.
  for (const pr of world.props) {
    if (pr.kind !== 'lamp') continue;
    pole(CLASSIC, pr.x, pr.z, 1, 0, 1, WARM, 1.1, 6);
  }
  // The riverfront's white masts (landmarks/places.ts buildMasts) carry a dome lamp at ~5 m on a bracket toward
  // the road: they now LIGHT like the black lanterns (Diogo), not just glow. Same walk as buildMasts (keep in
  // sync); added last so no other lamp's placement or hash changes.
  world.roads.forEach((r, ri) => {
    if (r.name !== 'Avenida da República' || r.bridge) return;
    const p = r.pts, n = p.length / 2, hw = r.width / 2, spacing = 24;
    let total = 0;
    for (let i = 1; i < n; i++) total += Math.hypot(p[i * 2] - p[i * 2 - 2], p[i * 2 + 1] - p[i * 2 - 1]);
    if (total < 6) return;
    const start = spacing * (0.3 + 0.4 * hash01(ri * 13 + 1));
    let seg = 0, segStart = 0;
    const mine: { x: number; z: number }[] = [];
    for (let s = start; s < total - 2; s += spacing) {
      while (seg < n - 2) {
        const l = Math.hypot(p[seg * 2 + 2] - p[seg * 2], p[seg * 2 + 3] - p[seg * 2 + 1]);
        if (segStart + l >= s) break;
        segStart += l; seg++;
      }
      const ax = p[seg * 2], az = p[seg * 2 + 1], bx = p[seg * 2 + 2], bz = p[seg * 2 + 3];
      const sl = Math.hypot(bx - ax, bz - az) || 1, f = Math.min(1, (s - segStart) / sl);
      const cx = ax + (bx - ax) * f, cz = az + (bz - az) * f, dx = (bx - ax) / sl, dz = (bz - az) / sl;
      let nx = -dz, nz = dx;
      if (nx < 0) { nx = -nx; nz = -nz; }
      const off = hw + 1.25;
      const x = cx + nx * off, z = cz + nz * off;
      if (z < -240 || z > 275) continue;
      if (terrain.isWater(x, z) || terrain.isWater(x + nx * 1.5, z + nz * 1.5) && terrain.isWater(x + nx * 0.5, z + nz * 0.5)) continue;
      if (mine.some((q) => Math.hypot(q.x - x, q.z - z) < 10)) continue;
      mine.push({ x, z });
      const y = terrain.heightAt(x, z);
      // dome lamp: 0.65 m toward the road (-n) at 4.97 m
      push({ kind: CLASSIC, x, y, z, yaw: Math.atan2(nz, -nx), scale: 1, lx: x - nx * 0.65, ly: y + 4.97, lz: z - nz * 0.65, noModel: true }, WARM, 1.1);
    }
  });
  return out;
}

function segDist(px: number, pz: number, ax: number, az: number, bx: number, bz: number): number {
  const dx = bx - ax, dz = bz - az;
  const l2 = dx * dx + dz * dz;
  let t = l2 > 0 ? ((px - ax) * dx + (pz - az) * dz) / l2 : 0;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(px - ax - dx * t, pz - az - dz * t);
}
