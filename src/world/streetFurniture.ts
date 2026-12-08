// WP6 (city realism audit): the everyday street kit outside the praça, placed by rule on the real road network.
// - Parked cars along the kerbs of the town's residential/tertiary streets (both sides on wide streets, one side on
//   the narrow one-way streets of the grid), never within reach of a junction, over another road (driveways, service
//   entrances), in a building, on a tree, a bus stop or an ecoponto; plus rows of cars in the mapped OSM car parks.
// - Pilaretes (cast-iron bollards) along the pavement edge of the old Pombaline grid on the sides without parking.
// - Benches, planters and bins along the avenues; extra ecoponto clusters where OSM has none nearby.
// - A few scooters parked at the kerb in the gaps between cars.
// Benches, bins, planters, ecopontos, bollards and scooters are knockable (breakables.ts); cars are static boxes.
import { handPlaced, noParkHere, parkSideFromPhotos } from './roadFixes';
import { spawnPoint } from './spawn';
import * as THREE from 'three';
import type RAPIER from '@dimforge/rapier3d-compat';
import type { Physics } from '../sim/physics';
import type { Building, World } from './data';
import type { Network } from './ground/network';
import { buildParkedCars, type ParkSlot } from './parkedCars';
import { onEsplanada } from './landmarks/esplanadas';
import { insideComplexo } from './landmarks/complexo';

interface BatchLike { add(x: number, y: number, z: number, yaw: number, tint?: THREE.Color, scale?: number): void; readonly size: number }
type Kinds = 'bench' | 'bin' | 'planter' | 'eco' | 'bollard' | 'scooter';

export interface FurnitureCtx<T extends BatchLike> {
  world: World; net: Network;
  idx: { inside(x: number, z: number): Building | null };
  trees: { near(x: number, z: number, r: number): boolean; inBox(x: number, z: number, yaw: number, hx: number, hz: number): boolean };
  groundAt(x: number, z: number): number;
  sdf(x: number, z: number): number;
  away(x: number, z: number): [number, number];
  toEdge(x: number, z: number, target: number): [number, number];
  solid(x: number, y: number, z: number, yaw: number, hx: number, hy: number, hz: number): RAPIER.Collider | null;
  brk(kind: string, b: T, x: number, y: number, z: number, yaw: number, hx: number, hy: number, hz: number, mass: number, thr: number, collider?: RAPIER.Collider | null): number;
  B: Record<Kinds, T>;
  count(k: string): void;
  group: THREE.Group; phys?: Physics;
  inPlay(x: number, z: number): boolean;
}

/** The Pombaline grid of the old town (bollard-lined pavements). */
const GRID = { minx: -270, maxx: 225, minz: -240, maxz: 270 };
/** Cars parked along the kerbs (off until the streets have their real parking lanes and bays; see below). */
const KERB_PARKING = false;

// The extra ecopontos below were placed every ~130 m of residential street on a random side, invented. Checked against
// Google Street View (May 2026, every one, 8 Dec: tools/sv-look.mjs), only these three stand where the photos show
// recycling containers; the rest stood in empty parking bays and pavements ("bins where they make no sense", Diogo's
// roadmap). The rule still runs (so every other piece of furniture keeps its place) but only draws these.
const ECO_SEEN: [number, number][] = [[-596.74, -304.17], [-813.3, 74.37], [-785.9, 219.52]];
const inGrid = (x: number, z: number) => x > GRID.minx && x < GRID.maxx && z > GRID.minz && z < GRID.maxz;

function rand(seed: number) { let s = (seed >>> 0) || 1; return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return ((s >>> 0) % 100000) / 100000; }; }

/** Points on a 10 m hash grid, for "is anything within r" checks. */
function pointSet() {
  const C = 10, g = new Map<number, number[]>();
  const key = (cx: number, cz: number) => cx * 73856093 ^ cz * 19349663;
  return {
    add(x: number, z: number) { const k = key(Math.floor(x / C), Math.floor(z / C)); let a = g.get(k); if (!a) g.set(k, (a = [])); a.push(x, z); },
    near(x: number, z: number, r: number) {
      for (let cz = Math.floor((z - r) / C); cz <= Math.floor((z + r) / C); cz++) for (let cx = Math.floor((x - r) / C); cx <= Math.floor((x + r) / C); cx++) {
        const a = g.get(key(cx, cz)); if (!a) continue;
        for (let i = 0; i < a.length; i += 2) if ((a[i] - x) ** 2 + (a[i + 1] - z) ** 2 < r * r) return true;
      }
      return false;
    },
  };
}

function pip(x: number, z: number, p: Float32Array) {
  let c = false;
  for (let i = 0, j = p.length / 2 - 1; i < p.length / 2; j = i++) {
    const xi = p[i * 2], zi = p[i * 2 + 1], xj = p[j * 2], zj = p[j * 2 + 1];
    if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) c = !c;
  }
  return c;
}

export async function buildStreetFurniture<T extends BatchLike>(c: FurnitureCtx<T>) {
  // the real start (the player's car and both bikes stand there): no parked cars or props within 25 m
  const sp0 = spawnPoint(c.world), SPAWN = [sp0.x, sp0.z];
  const { world, net, idx, trees, groundAt, sdf, B } = c;
  // Junction centres (degree >= 3) with their radius.
  const junc: number[] = [];
  const jset = pointSet(); const jr: Map<string, number> = new Map();
  for (const r of net.roads) for (let i = 0; i < r.pts.length; i += 2) {
    const j = net.junctionAt(r.pts[i], r.pts[i + 1]);
    if (j) { const k = `${Math.round(r.pts[i])},${Math.round(r.pts[i + 1])}`; if (!jr.has(k)) { jr.set(k, j.maxHalf); junc.push(r.pts[i], r.pts[i + 1], j.maxHalf); jset.add(r.pts[i], r.pts[i + 1]); } }
  }
  const nearJunction = (x: number, z: number, extra: number) => {
    if (!jset.near(x, z, 9 + extra)) return false;
    for (let i = 0; i < junc.length; i += 3) if (Math.hypot(junc[i] - x, junc[i + 1] - z) < junc[i + 2] + extra) return true;
    return false;
  };
  // Things that stand in the parking lane or at the kerb already (OSM bus stops, ecopontos, bike racks).
  const busy = pointSet(), stops = pointSet(), ecos = pointSet();
  for (const p of world.props) {
    if (p.kind === 'busstop') stops.add(p.x, p.z);
    if (p.kind === 'recycling') ecos.add(p.x, p.z);
    if (p.kind === 'recycling' || p.kind === 'bikerack' || p.kind === 'busstop' || p.kind === 'phone' || p.kind === 'postbox') busy.add(p.x, p.z);
  }

  const slots: ParkSlot[] = [];
  const PARK_CLS = new Set(['residential', 'tertiary', 'secondary', 'unclassified', 'living_street']);
  const AVENUE = (r: Network['roads'][number]) => r.cls === 'primary' || r.cls === 'secondary' || /^Avenida/i.test(r.name ?? '');
  let ecoAcc = 60;

  net.roads.forEach((r, ri) => {
    const urban = net.urban[ri] || (r.cls === 'living_street' && net.inTown(r.pts[0], r.pts[1]));
    if (!urban) return;
    const rnd = rand(ri * 2654435761 + 17);
    const w = r.width;
    // narrow old-grid streets (4.4 m+ since pavementsFromWalls) still park on one side, as in the photos
    const parkable = PARK_CLS.has(r.cls) && !r.bridge && !r.roundabout && w >= 4.4;
    // Which sides park: both on wide streets, one (fixed per street) on narrow ones.
    let oneSide = rnd() < 0.5 ? 1 : -1;
    const parkSide = (s: number) => parkable && (w >= 8.4 || s === oneSide);
    const avenue = AVENUE(r);
    const roadOneSide = oneSide;
    for (let si = 0; si < r.pts.length / 2 - 1; si++) {
      const ax = r.pts[si * 2], az = r.pts[si * 2 + 1], bx = r.pts[si * 2 + 2], bz = r.pts[si * 2 + 3];
      const L = Math.hypot(bx - ax, bz - az);
      if (L < 6) continue;
      const tx = (bx - ax) / L, tz = (bz - az) / L, nx = -tz, nz = tx;
      // the side the photos show cars parked on (roadFixes PARK_SIDES), else the street's random one
      const ps = parkSideFromPhotos(r.name ?? '', (ax + bx) / 2, (az + bz) / 2, nx, nz);
      oneSide = ps || roadOneSide;
      for (const s of [1, -1]) {
        // ---- parked cars ----
        if (parkSide(s)) {
          const off = w / 2 - 1.05;
          let gap = 0;
          for (let t = 3.2 + rnd() * 1.5; t < L - 3; t += 5.2 + rnd() * 0.6) {
            const x = ax + tx * t + nx * off * s + nx * s * (rnd() - 0.5) * 0.12, z = az + tz * t + nz * off * s;
            if (gap > 0) { gap--; continue; }
            if (rnd() < 0.12) { gap = 1 + Math.floor(rnd() * 2); continue; }      // a free stretch now and then
            // clear of the junction box and its zebra crossing (roads.ts paints it 0.4-3.9 m past the box)
            if (nearJunction(x, z, 10) || Math.hypot(x - SPAWN[0], z - SPAWN[1]) < 25 || noParkHere(x, z)) continue;
            if (busy.near(x, z, 5) || stops.near(x, z, 13) || !c.inPlay(x, z)) continue;
            let bad = false;
            for (const [u, v] of [[2.5, 1.05], [2.5, -1.05], [-2.5, 1.05], [-2.5, -1.05], [0, 0]]) {
              const px = x + tx * u + nx * v, pz = z + tz * u + nz * v;
              if (idx.inside(px, pz) || net.sdfOthers(px, pz, ri) < 0.4) { bad = true; break; }
            }
            const yaw = Math.atan2(tx * s, tz * s);   // right-hand traffic: facing the flow of its side
            if (bad || trees.inBox(x, z, yaw, 1.0, 2.4)) continue;
            if (inGrid(x, z) && rnd() < 0) {   // scooters off until there's a proper model (the box stand-in looked crude)
              // two scooters across the slot instead of a car
              for (const u of [-0.7, 0.7]) {
                const sx = x + tx * u + nx * s * 0.3, sz = z + tz * u + nz * s * 0.3, sy = groundAt(sx, sz), sw = yaw + Math.PI / 2 * s + 0.15;
                B.scooter.add(sx, sy, sz, sw); c.brk('scooter', B.scooter, sx, sy, sz, sw, 0.18, 0.55, 0.85, 95, 3.5, c.solid(sx, sy, sz, sw, 0.18, 0.55, 0.85)); c.count('scooter');
              }
              continue;
            }
            slots.push({ x, y: groundAt(x, z), z, yaw: yaw + (rnd() - 0.5) * 0.04 });
          }
        }
        // ---- bollards on the grid's pavement edges where nobody parks ----
        if (!parkSide(s) && inGrid(ax, az) && w < 12 && r.cls !== 'primary') {
          for (let t = 2.5; t < L - 2.5; t += 2.1) {
            let x = ax + tx * t + nx * (w / 2) * s, z = az + tz * t + nz * (w / 2) * s;
            [x, z] = c.toEdge(x, z, 0.32);
            if (handPlaced(x, z) || nearJunction(x, z, 3.5) || idx.inside(x, z) || net.sdfOthers(x, z, ri) < 0.25 || trees.near(x, z, 0.6) || busy.near(x, z, 2.5)) continue;
            // only where there is a real pavement behind (not a wall right at the kerb, not open ground)
            const [gx, gz] = c.away(x, z);
            if (idx.inside(x + gx * 0.9, z + gz * 0.9)) continue;
            const y = groundAt(x, z);
            B.bollard.add(x, y, z, 0); c.brk('bollard', B.bollard, x, y, z, 0, 0.08, 0.44, 0.08, 30, 6, c.solid(x, y, z, 0, 0.08, 0.44, 0.08)); c.count('bollard');
          }
        }
        // ---- avenues: bench / planter (+ bin) every ~26 m on each pavement ----
        if (avenue) {
          for (let t = 8 + rnd() * 8; t < L - 6; t += 24 + rnd() * 6) {
            let x = ax + tx * t + nx * (w / 2) * s, z = az + tz * t + nz * (w / 2) * s;
            [x, z] = c.toEdge(x, z, 1.5);
            const [gx, gz] = c.away(x, z);
            if (!gx && !gz) continue;
            if (sdf(x, z) < 1.2 || nearJunction(x, z, 5) || idx.inside(x, z) || idx.inside(x + gx * 1.0, z + gz * 1.0) || trees.near(x, z, 1.0) || busy.near(x, z, 4) || !c.inPlay(x, z)) continue;
            if (onEsplanada(x, z)) continue;   // the hand-made esplanadas fill that pavement (landmarks/esplanadas.ts)
            const y = groundAt(x, z), face = Math.atan2(-gx, -gz), along = Math.atan2(tx, tz) + Math.PI / 2;
            if (rnd() < 0.55) {
              B.bench.add(x, y, z, face); c.brk('bench', B.bench, x, y, z, face, 0.9, 0.42, 0.28, 40, 4, c.solid(x, y, z, face, 0.9, 0.42, 0.28)); c.count('wp6-bench');
              if (rnd() < 0.5) {
                const bx2 = x + tx * 1.6, bz2 = z + tz * 1.6;
                if (!idx.inside(bx2, bz2) && sdf(bx2, bz2) > 0.6) { const by = groundAt(bx2, bz2); B.bin.add(bx2, by, bz2, face); c.brk('bin', B.bin, bx2, by, bz2, face, 0.25, 0.5, 0.25, 15, 2.5, c.solid(bx2, by, bz2, face, 0.25, 0.5, 0.25)); c.count('wp6-bin'); }
              }
            } else {
              B.planter.add(x, y, z, along); c.brk('planter', B.planter, x, y, z, along, 0.45, 0.35, 0.2, 45, 4, c.solid(x, y, z, along, 0.45, 0.35, 0.2)); c.count('wp6-planter');
            }
          }
        }
      }
      // ---- extra ecopontos on residential streets (OSM maps only a few) ----
      if (r.cls === 'residential' || r.cls === 'tertiary') {
        ecoAcc += L;
        if (ecoAcc > 130) {
          const s = rnd() < 0.5 ? 1 : -1;
          let x = ax + tx * L * 0.5 + nx * (w / 2) * s, z = az + tz * L * 0.5 + nz * (w / 2) * s;
          if (!handPlaced(x, z) && !ecos.near(x, z, 120) && c.inPlay(x, z) && !nearJunction(x, z, 6) && !stops.near(x, z, 15)) {
            const wide = w >= 8.4;
            [x, z] = c.toEdge(x, z, wide ? -0.7 : 0.8);
            const [gx, gz] = c.away(x, z);
            const ok = !idx.inside(x, z) && !idx.inside(x + gx * 0.75, z + gz * 0.75) && !trees.inBox(x, z, Math.atan2(gx, gz), 2.0, 0.6) && net.sdfOthers(x, z, ri) > 1 && !onEsplanada(x, z);
            if (ok && (gx || gz)) {
              const ey = Math.atan2(gx, gz), y = groundAt(x, z);
              if (ECO_SEEN.some(([ex, ez]) => Math.hypot(ex - x, ez - z) < 3)) { B.eco.add(x, y, z, ey); c.brk('eco', B.eco, x, y, z, ey, 2.0, 0.74, 0.6, 60, 3.5, c.solid(x, y, z, ey, 2.0, 0.74, 0.6)); c.count('wp6-eco'); }
              ecos.add(x, z); busy.add(x, z);
              ecoAcc = 0;
            }
          }
        }
      }
    }
  });
  // Courts and pitches (OSM pitches, plus the Complexo Desportivo's courts and structures, some newer than OSM):
  // no parked car on one or on its fence. Each car is tested at its corners grown by 0.5 m.
  const pitches = world.areas.filter((a) => a.kind === 'pitch').map((a) => {
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    for (let i = 0; i < a.pts.length; i += 2) { x0 = Math.min(x0, a.pts[i]); x1 = Math.max(x1, a.pts[i]); z0 = Math.min(z0, a.pts[i + 1]); z1 = Math.max(z1, a.pts[i + 1]); }
    return { p: a.pts, x0, x1, z0, z1 };
  });
  const onCourt = (x: number, z: number) => insideComplexo(x, z) || pitches.some((q) => x >= q.x0 && x <= q.x1 && z >= q.z0 && z <= q.z1 && pip(x, z, q.p));
  const carOnCourt = (s: { x: number; z: number; yaw: number }) => {
    const fx = Math.sin(s.yaw), fz = Math.cos(s.yaw);
    for (const [u, v] of [[2.9, 1.5], [2.9, -1.5], [-2.9, 1.5], [-2.9, -1.5], [0, 1.5], [0, -1.5]]) if (onCourt(s.x + fx * u + fz * v, s.z + fz * u - fx * v)) return true;
    return false;
  };
  // Remove kerb slots that ended up next to a new ecoponto or on a court.
  // KERB_PARKING off: the streets have no real parking lanes / bays yet, so kerbside cars stood in the traffic lane and
  // blocked the roads. Back on once the streets get their real parking (car parks below are unaffected).
  const kerb = KERB_PARKING ? slots.filter((s) => !busy.near(s.x, s.z, 4) && !carOnCourt(s)) : [];

  // ---- OSM car parks: rows of cars (back to back, 2.6 m bays, 6 m aisles), about two thirds full ----
  let lot = 0;
  for (const a of world.areas) {
    if (a.kind !== 'parking') continue;
    const p = a.pts, n = p.length / 2;
    if (n < 3 || !c.inPlay(p[0], p[1])) continue;
    let bl = 0, tx = 1, tz = 0, x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, dx = p[j * 2] - p[i * 2], dz = p[j * 2 + 1] - p[i * 2 + 1], l = Math.hypot(dx, dz);
      if (l > bl) { bl = l; tx = dx / l; tz = dz / l; }
    }
    const nx = -tz, nz = tx;
    for (let i = 0; i < n; i++) { const u = p[i * 2] * tx + p[i * 2 + 1] * tz, v = p[i * 2] * nx + p[i * 2 + 1] * nz; x0 = Math.min(x0, u); x1 = Math.max(x1, u); z0 = Math.min(z0, v); z1 = Math.max(z1, v); }
    if ((x1 - x0) * (z1 - z0) > 40000) continue;   // huge polygons (port, stadium surroundings): skip
    const rnd = rand(Math.floor(p[0] * 13 + p[1] * 7919));
    const yaw = Math.atan2(nx, nz);
    for (let v = z0 + 3; v < z1 - 2.4; v += 0) {
      for (const dv of [0, 5]) {
        const vv = v + dv; if (vv > z1 - 2.4) break;
        for (let u = x0 + 1.6; u < x1 - 1.4; u += 2.6) {
          if (rnd() > 0.66) continue;
          const x = tx * u + nx * vv, z = tz * u + nz * vv;
          let bad = false;
          for (const [du, dv2] of [[1.0, 2.4], [-1.0, 2.4], [1.0, -2.4], [-1.0, -2.4]]) {
            const px = x + tx * du + nx * dv2, pz = z + tz * du + nz * dv2;
            if (!pip(px, pz, p) || idx.inside(px, pz) || sdf(px, pz) < 0.3) { bad = true; break; }
          }
          if (bad || trees.inBox(x, z, yaw, 1.0, 2.4) || Math.hypot(x - SPAWN[0], z - SPAWN[1]) < 25) continue;
          const slot = { x, y: groundAt(x, z), z, yaw: yaw + (dv ? Math.PI : 0) + (rnd() - 0.5) * 0.08 };
          if (carOnCourt(slot)) continue;
          kerb.push(slot);
          lot++;
        }
      }
      v += 16;
    }
  }
  const cars = await buildParkedCars(kerb, c.group, c.phys);
  c.count('wp6-cars'); console.info(`[streetfurniture] parked cars: ${kerb.length - lot} kerb + ${lot} car park`);
  return cars ? { update: cars.update } : null;
}
