// OSM registered to the 2024 LiDAR (public/world/align.json, tools/bake-align.mjs): applied to the raw world before
// anything is built, so roads, kerbs, pavements, traffic, buildings and clutter all follow.
//  - buildings: corrected rings (OSM outlines were slid ~1 m off the survey; edges still sticking out past the
//    LiDAR pulled in). Same vertices in the same order, so facade specs and shop-sign edge indices stay valid.
//  - roads: nodes moved onto the measured kerb midline (shared nodes move once, junctions stay joined) and the
//    measured kerb-to-kerb width; a way whose width changes along it is split there.
// Left as they are: hand-built landmarks and every block that holds one, the Rua Reinaldo block (its own module),
// the riverfront fronts set by esplanadasFacades, and any road passing within 6 m of a landmark (their terraces,
// paving and kerbs were placed against today's road lines).
import type { RawWorld } from './data';
import { applyRoadFixes } from './roadFixes';
import { applyZebraShifts } from './zebraShifts';
import { applyDualCarriageways } from './dualCarriageways';
import { applyFootprintTrims } from './footprintTrims';
import { applyRoadPhotoFixes } from './roadPhotoFixes';

interface Align { b: Record<string, number[]>; g: Record<string, number>; nodes: Record<string, [number, number]>; w: Record<string, number | number[]> }

/** Roads kept on their OSM line and width whatever the survey says (hand-built against them). */
const PIN_ROADS = new Set(['Avenida da República', 'Rua Reinaldo Manuel dos Santos']);
const LANDMARK_CLEARANCE = 6;

export async function applyAlign(r: RawWorld, keepB: (id: number, pts: Float32Array) => boolean): Promise<void> {
  let A: Align;
  try { const res = await fetch('/world/align.json'); if (!res.ok) return; A = (await res.json()) as Align; } catch { return; }

  // ---- buildings ----
  const kept = new Set<number>();
  for (const b of r.buildings) if (keepB(b.id, Float32Array.from(b.p, (v) => v / 10))) kept.add(b.id);
  const keep = (id: number) => kept.has(id);
  const heldBlocks = new Set<number>();
  for (const b of r.buildings) if (keep(b.id) && A.g[b.id] !== undefined) heldBlocks.add(A.g[b.id]);
  const orig = new Map<RawWorld['buildings'][number], number[]>();
  for (const b of r.buildings) {
    const ring = A.b[b.id];
    if (!ring || ring.length !== b.p.length || keep(b.id) || heldBlocks.has(A.g[b.id])) continue;
    orig.set(b, b.p); b.p = ring;
  }

  // ---- roads: pin those near landmarks (40 m spatial hash + per-landmark AABB + squared distance) ----
  const CELL = 40, C2 = LANDMARK_CLEARANCE * LANDMARK_CLEARANCE;
  interface LmBox { p: Float32Array; x0: number; z0: number; x1: number; z1: number }
  const lmGrid = new Map<number, LmBox[]>();
  const lkey = (cx: number, cz: number) => (cx + 32768) * 65536 + (cz + 32768);
  for (const b of r.buildings) {
    if (!keep(b.id)) continue;
    const p = Float32Array.from(b.p, (v) => v / 10);
    let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
    for (let i = 0; i < p.length; i += 2) {
      const x = p[i], z = p[i + 1];
      if (x < x0) x0 = x; if (x > x1) x1 = x;
      if (z < z0) z0 = z; if (z > z1) z1 = z;
    }
    const box: LmBox = { p, x0: x0 - LANDMARK_CLEARANCE, z0: z0 - LANDMARK_CLEARANCE, x1: x1 + LANDMARK_CLEARANCE, z1: z1 + LANDMARK_CLEARANCE };
    const cx0 = Math.floor(box.x0 / CELL), cx1 = Math.floor(box.x1 / CELL);
    const cz0 = Math.floor(box.z0 / CELL), cz1 = Math.floor(box.z1 / CELL);
    for (let cx = cx0; cx <= cx1; cx++) for (let cz = cz0; cz <= cz1; cz++) {
      const k = lkey(cx, cz);
      let l = lmGrid.get(k); if (!l) lmGrid.set(k, (l = []));
      l.push(box);
    }
  }
  const nearLandmark = (x: number, z: number) => {
    const list = lmGrid.get(lkey(Math.floor(x / CELL), Math.floor(z / CELL)));
    if (!list) return false;
    for (let bi = 0; bi < list.length; bi++) {
      const box = list[bi];
      if (x < box.x0 || x > box.x1 || z < box.z0 || z > box.z1) continue;
      const p = box.p, n = p.length >> 1;
      let inside = false;
      for (let i = 0, j = n - 1; i < n; j = i++) {
        const xi = p[i * 2], zi = p[i * 2 + 1], xj = p[j * 2], zj = p[j * 2 + 1];
        if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) inside = !inside;
        const dx = xi - xj, dz = zi - zj, L2 = dx * dx + dz * dz;
        const t = L2 ? Math.max(0, Math.min(1, ((x - xj) * dx + (z - zj) * dz) / L2)) : 0;
        const ex = x - xj - dx * t, ez = z - zj - dz * t;
        if (ex * ex + ez * ez < C2) return true;
      }
      if (inside) return true;
    }
    return false;
  };
  // a road is pinned if it's named in PIN_ROADS or passes within LANDMARK_CLEARANCE of a landmark (nodes and every 2 m)
  const pinnedRoads = new Set<RawWorld['roads'][number]>(), pinned = new Set<string>();
  for (const rd of r.roads) {
    let pin = PIN_ROADS.has(rd.n >= 0 ? r.names[rd.n] : '');
    for (let i = 0; i + 1 < rd.p.length && !pin; i += 2) {
      const x = rd.p[i] / 10, z = rd.p[i + 1] / 10;
      if (nearLandmark(x, z)) pin = true;
      if (i + 3 < rd.p.length) {
        const bx = rd.p[i + 2] / 10, bz = rd.p[i + 3] / 10, L = Math.hypot(bx - x, bz - z);
        for (let s = 2; s < L && !pin; s += 2) if (nearLandmark(x + ((bx - x) * s) / L, z + ((bz - z) * s) / L)) pin = true;
      }
    }
    if (pin) { pinnedRoads.add(rd); for (let i = 0; i < rd.p.length; i += 2) pinned.add(`${rd.p[i]},${rd.p[i + 1]}`); }
  }

  // ---- roads: widths (split where they change), then node moves ----
  const out: RawWorld['roads'] = [];
  let widened = 0, split = 0;
  for (const rd of r.roads) {
    const key = `${rd.p[0]},${rd.p[1]},${rd.p[rd.p.length - 2]},${rd.p[rd.p.length - 1]}`;
    const W = A.w[key];
    if (W === undefined || pinnedRoads.has(rd)) { out.push(rd); continue; }
    if (typeof W === 'number') { out.push({ ...rd, w: W }); widened++; continue; }
    if (W.length !== rd.p.length / 2 - 1) { out.push(rd); continue; }
    let s0 = 0;
    for (let s = 1; s <= W.length; s++) {
      if (s < W.length && W[s] === W[s0]) continue;
      out.push({ ...rd, w: W[s0], p: rd.p.slice(s0 * 2, s * 2 + 2) });
      s0 = s;
    }
    widened++; split++;
  }
  let nm = 0;
  for (const rd of out) {
    for (let i = 0; i < rd.p.length; i += 2) {
      const k = `${rd.p[i]},${rd.p[i + 1]}`;
      const d = A.nodes[k];
      if (!d || pinned.has(k)) continue;
      rd.p[i] += d[0]; rd.p[i + 1] += d[1]; nm++;
    }
  }
  r.roads = out;
  applyRoadFixes(r);   // corners the photos show differently (roadFixes.ts)
  await applyZebraShifts(r);   // road lines slid onto the measured zebra paint (zebraShifts.ts)
  applyDualCarriageways(r);   // twin one-way carriageways keep their median (dualCarriageways.ts)
  applyRoadPhotoFixes(r);   // roads put back on the photo's asphalt (roadPhotoFixes.ts)
  applyFootprintTrims(r);   // a few house outlines pulled out of the lane (footprintTrims.ts)

  // A block slid onto a road that kept its line (pinned by a landmark, or not measured) goes back where OSM had it.
  const segs: number[][] = [];
  for (const rd of out) if (rd.d) for (let i = 0; i + 3 < rd.p.length; i += 2) segs.push([rd.p[i] / 10, rd.p[i + 1] / 10, rd.p[i + 2] / 10, rd.p[i + 3] / 10, rd.w / 2]);
  const grid = new Map<string, number[][]>();
  for (const sg of segs) { const k = `${Math.floor((sg[0] + sg[2]) / 120)},${Math.floor((sg[1] + sg[3]) / 120)}`; let l = grid.get(k); if (!l) grid.set(k, (l = [])); l.push(sg); }
  const onRoad = (p: number[]) => {
    const n = p.length / 2;
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      for (let t = 0; t <= 1; t += 0.25) {
        const x = (p[i * 2] + (p[j * 2] - p[i * 2]) * t) / 10, z = (p[i * 2 + 1] + (p[j * 2 + 1] - p[i * 2 + 1]) * t) / 10;
        for (let a = -1; a <= 1; a++) for (let c = -1; c <= 1; c++) for (const sg of grid.get(`${Math.floor(x / 120) + a},${Math.floor(z / 120) + c}`) ?? []) {
          const dx = sg[2] - sg[0], dz = sg[3] - sg[1], L2 = dx * dx + dz * dz, u = L2 ? Math.max(0, Math.min(1, ((x - sg[0]) * dx + (z - sg[1]) * dz) / L2)) : 0;
          if (sg[4] - Math.hypot(x - sg[0] - dx * u, z - sg[1] - dz * u) > 0.3) return true;
        }
      }
    }
    return false;
  };
  const revert = new Set<number>();
  for (const [b] of orig) if (onRoad(b.p)) revert.add(A.g[b.id]);
  for (const [b, p] of orig) if (revert.has(A.g[b.id])) { b.p = p; orig.delete(b); }
  const moved = orig.size;
  // Narrow residential streets without a LiDAR width (e.g. Rua dos Flamingos, Travessa da Cegonha):
  // clamp road width against flanking building facades so house walls & doorsteps never cut into the asphalt.
  const bGrid = new Map<number, number[]>();
  const bkey = (cx: number, cz: number) => (cx + 32768) * 65536 + (cz + 32768);
  for (const b of r.buildings) {
    for (let i = 0; i < b.p.length; i += 2) {
      const bx = b.p[i] / 10, bz = b.p[i + 1] / 10;
      const k = bkey(Math.floor(bx / 30), Math.floor(bz / 30));
      let arr = bGrid.get(k); if (!arr) bGrid.set(k, (arr = []));
      arr.push(bx, bz);
    }
  }
  let narrowed = 0;
  for (const rd of r.roads) {
    if (!rd.d || (rd.c !== 'residential' && rd.c !== 'living_street' && rd.c !== 'unclassified') || rd.w <= 4.0) continue;
    let minD = rd.w / 2;
    for (let i = 0; i + 3 < rd.p.length; i += 2) {
      const ax = rd.p[i] / 10, az = rd.p[i + 1] / 10, bx = rd.p[i + 2] / 10, bz = rd.p[i + 3] / 10;
      const dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz;
      const cx0 = Math.floor((Math.min(ax, bx) - 6) / 30), cx1 = Math.floor((Math.max(ax, bx) + 6) / 30);
      const cz0 = Math.floor((Math.min(az, bz) - 6) / 30), cz1 = Math.floor((Math.max(az, bz) + 6) / 30);
      for (let cx = cx0; cx <= cx1; cx++) for (let cz = cz0; cz <= cz1; cz++) {
        const pts = bGrid.get(bkey(cx, cz)); if (!pts) continue;
        for (let k = 0; k < pts.length; k += 2) {
          const px = pts[k], pz = pts[k + 1];
          const t = L2 ? Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / L2)) : 0;
          const d = Math.hypot(px - ax - dx * t, pz - az - dz * t);
          if (d < minD) minD = d;
        }
      }
    }
    const maxW = Math.max(3.6, (minD - 0.55) * 2);
    if (maxW < rd.w - 0.2) { rd.w = +maxW.toFixed(2); narrowed++; }
  }
  console.info(`align: ${moved} buildings on the LiDAR (${revert.size} blocks left on OSM: they'd stand on a road), ${widened} roads to measured width (${split} split), ${narrowed} narrow alleys clamped to facades, ${nm} road points moved, ${pinnedRoads.size} roads pinned by landmarks`);
}
