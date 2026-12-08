// Road network analysis shared by roads.ts and kerbs: which roads are in town (get kerbs + sidewalks),
// where the junctions are (markings stop, zebras start), and exact distance to other roads' asphalt.
import type { Road, World } from '../data';
import { drivableRibbonRoads, isMataWood } from './masks';

const TOWN_CELL = 10;

export interface Junction { deg: number; maxHalf: number }

export interface Network {
  roads: Road[];
  urban: boolean[];
  inTown(x: number, z: number): boolean;
  junctionAt(x: number, z: number): Junction | undefined;
  /** Signed distance to the asphalt of any road except `self` (flat caps at road ends). */
  sdfOthers(x: number, z: number, self: number): number;
}

const key = (x: number, z: number) => `${Math.round(x * 10)},${Math.round(z * 10)}`;

export function analyseNetwork(world: World): Network {
  const roads = drivableRibbonRoads(world);

  // Town mask: cells near building corners, dilated.
  const occ = new Set<string>();
  for (const b of world.buildings) for (let i = 0; i < b.pts.length; i += 2) occ.add(`${Math.floor(b.pts[i] / TOWN_CELL)},${Math.floor(b.pts[i + 1] / TOWN_CELL)}`);
  const town = new Set<string>();
  for (const c of occ) {
    const [cx, cz] = c.split(',').map(Number);
    for (let dz = -2; dz <= 2; dz++) for (let dx = -2; dx <= 2; dx++) town.add(`${cx + dx},${cz + dz}`);
  }
  const inTown = (x: number, z: number) => town.has(`${Math.floor(x / TOWN_CELL)},${Math.floor(z / TOWN_CELL)}`);
  const KERB_CLS = new Set(['residential', 'tertiary', 'secondary', 'primary', 'unclassified', 'trunk']);
  const urban = roads.map((r) => {
    if (!KERB_CLS.has(r.cls) || r.bridge || isMataWood(r)) return false;   // (the Mata's road through the pines: no kerbs)
    let n = 0;
    for (let i = 0; i < r.pts.length; i += 2) if (inTown(r.pts[i], r.pts[i + 1])) n++;
    return n / (r.pts.length / 2) >= 0.5;
  });

  // Junction degree: interior vertices count 2, ends 1.
  const deg = new Map<string, Junction>();
  roads.forEach((r) => {
    const n = r.pts.length / 2;
    for (let i = 0; i < n; i++) {
      const k = key(r.pts[i * 2], r.pts[i * 2 + 1]);
      const j = deg.get(k) ?? { deg: 0, maxHalf: 0 };
      j.deg += i === 0 || i === n - 1 ? 1 : 2;
      j.maxHalf = Math.max(j.maxHalf, r.width / 2);
      deg.set(k, j);
    }
  });
  const junctionAt = (x: number, z: number) => { const j = deg.get(key(x, z)); return j && j.deg >= 3 ? j : undefined; };

  // Segment bucket grid for exact distance queries.
  const CELL = 16;
  const segs: { r: number; ax: number; az: number; bx: number; bz: number; half: number; capA: boolean; capB: boolean }[] = [];
  const grid = new Map<string, number[]>();
  roads.forEach((r, ri) => {
    const n = r.pts.length / 2;
    for (let s = 0; s < n - 1; s++) {
      const ax = r.pts[s * 2], az = r.pts[s * 2 + 1], bx = r.pts[s * 2 + 2], bz = r.pts[s * 2 + 3];
      const idx = segs.length;
      segs.push({ r: ri, ax, az, bx, bz, half: r.width / 2, capA: s === 0, capB: s === n - 2 });
      const pad = r.width / 2 + 2;
      for (let cz = Math.floor((Math.min(az, bz) - pad) / CELL); cz <= Math.floor((Math.max(az, bz) + pad) / CELL); cz++)
        for (let cx = Math.floor((Math.min(ax, bx) - pad) / CELL); cx <= Math.floor((Math.max(ax, bx) + pad) / CELL); cx++) {
          const k = `${cx},${cz}`;
          let l = grid.get(k); if (!l) grid.set(k, (l = []));
          l.push(idx);
        }
    }
  });
  const sdfOthers = (x: number, z: number, self: number) => {
    const l = grid.get(`${Math.floor(x / CELL)},${Math.floor(z / CELL)}`);
    let best = 2;
    if (!l) return best;
    for (const i of l) {
      const s = segs[i];
      if (s.r === self) continue;
      const dx = s.bx - s.ax, dz = s.bz - s.az, len = Math.hypot(dx, dz);
      if (len < 1e-3) continue;
      const ux = dx / len, uz = dz / len, px = x - s.ax, pz = z - s.az;
      const t = px * ux + pz * uz;
      const lat = Math.abs(-px * uz + pz * ux) - s.half;
      let d: number;
      if (t < 0 && s.capA) { const o = -t; d = o > 0 && lat > 0 ? Math.hypot(o, lat) : Math.max(o, lat); }
      else if (t > len && s.capB) { const o = t - len; d = o > 0 && lat > 0 ? Math.hypot(o, lat) : Math.max(o, lat); }
      else if (t < 0) d = Math.hypot(px, pz) - s.half;
      else if (t > len) d = Math.hypot(px - dx, pz - dz) - s.half;
      else d = lat;
      if (d < best) best = d;
    }
    return best;
  };
  return { roads, urban, inTown, junctionAt, sdfOthers };
}

/** Mitred left-normal offsets for a polyline (same rule as the road ribbons). */
export function mitres(p: Float32Array): { nx: number; nz: number; k: number; tx: number; tz: number }[] {
  const n = p.length / 2, out = [];
  for (let i = 0; i < n; i++) {
    const x = p[i * 2], z = p[i * 2 + 1];
    const px = i > 0 ? p[i * 2 - 2] : x, pz = i > 0 ? p[i * 2 - 1] : z;
    const qx = i < n - 1 ? p[i * 2 + 2] : x, qz = i < n - 1 ? p[i * 2 + 3] : z;
    let d1x = x - px, d1z = z - pz, d2x = qx - x, d2z = qz - z;
    const l1 = Math.hypot(d1x, d1z) || 1, l2 = Math.hypot(d2x, d2z) || 1;
    d1x /= l1; d1z /= l1; d2x /= l2; d2z /= l2;
    if (i === 0) { d1x = d2x; d1z = d2z; }
    if (i === n - 1) { d2x = d1x; d2z = d1z; }
    let tx = d1x + d2x, tz = d1z + d2z;
    const tl = Math.hypot(tx, tz) || 1; tx /= tl; tz /= tl;
    const nx = -tz, nz = tx;
    const cos = Math.max(0.35, nx * -d2z + nz * d2x);
    out.push({ nx, nz, k: 1 / cos, tx, tz });
  }
  return out;
}

/** Height of each road class's ribbon above the terrain (also the base of its kerbs). */
export const LIFT: Record<string, number> = { primary: 0.05, trunk: 0.05, secondary: 0.048, tertiary: 0.046, residential: 0.042, unclassified: 0.042, living_street: 0.04, service: 0.036, track: 0.034 };
