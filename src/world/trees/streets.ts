// Street rows. A planted row is one species per street (and one size class), not a random mix: each tree whose
// trunk stands within reach of a named street's pavement is grouped with that street, and the street gets the
// species its row really is (checked against the 2023 aerial + infrared photo, Google 3D tiles and Wikimedia
// Commons photos), or, where nobody has checked yet, the species that fits the row's measured LiDAR height and
// crown size. Trees much taller or shorter than their street's row (garden trees leaning over a wall, an old
// survivor) are not part of the row and keep the generic choice. Trees along the Mata are pines like the forest
// next to them (trees.ts decides that before the rows).
import type { World } from '../data';
import { Kind } from './models';
import { clamp } from './util';

type RGB = [number, number, number];
export interface StreetRow {
  name: string;
  kind: number;
  tint: RGB;
  /** Pit (caldeira) side in m when the trunk stands in calçada; 0 = none. */
  pit: number;
  hMed: number;
  /** Checked by eye: the row's species wins over the size rules (a tall narrow crown is not a palm here). */
  checked: boolean;
}
export interface StreetRows {
  /** The row a tree at (x, z) belongs to, given its LiDAR height (<= 0: unknown), or null. */
  rowOf(x: number, z: number, lidar: number): StreetRow | null;
  /** Rows by street name (debugging). */
  rows: Map<string, StreetRow>;
}

/** Streets whose row was checked by eye (see the header); the rest are classed by their measurements. */
const CHECKED: Record<string, Partial<StreetRow> & { kind: number }> = {
  // Commons photos (2007-2019) and the infrared ring: clipped bitter-orange trees round the square.
  'Praça Marquês de Pombal': { kind: Kind.Orange, pit: 0.9 },
  // Shade-sail pedestrian street: a citrus in a round stone planter where it meets the avenue (Commons 2019).
  'Rua Doutor Teófilo Braga': { kind: Kind.Orange, pit: 1.0 },
  // The long double row between the road, the salt marsh and the railway: even, dense, dark blue-green crowns
  // on earth verges (no pits).
  'Avenida de Castro Marím': { kind: Kind.Broad, tint: [0.78, 0.88, 0.92], pit: 0 },
};
/** Left to their own logic: the riverfront palm row (trees.ts). */
const SKIP = new Set(['Avenida da República']);

interface Seg { ax: number; az: number; bx: number; bz: number; hw: number; name: string }

const hashStr = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return ((h >>> 0) % 10007) / 10007; };
const median = (a: number[]) => { if (!a.length) return 0; const b = [...a].sort((x, y) => x - y); return b[b.length >> 1]; };

/**
 * @param trees  raw crowns [x dm, z dm, r dm, forest, lidar dm]
 * @param nearPines  true where a tree stands by the pine forest (it is a pine, not part of a street row)
 */
export function streetRows(world: World, trees: number[][], nearPines: (x: number, z: number) => boolean): StreetRows {
  const segs: Seg[] = [];
  for (const r of world.roads) {
    if (!r.name || r.cls === 'track' || r.cls === 'path' || r.cls === 'ferry' || r.cls === 'service' || r.cls === 'cycleway' || r.cls === 'steps') continue;
    for (let i = 0; i + 3 < r.pts.length; i += 2) segs.push({ ax: r.pts[i], az: r.pts[i + 1], bx: r.pts[i + 2], bz: r.pts[i + 3], hw: r.width / 2, name: r.name.normalize('NFC') });
  }
  const C = 24, grid = new Map<number, Seg[]>();
  const key = (cx: number, cz: number) => cx * 73856093 ^ cz * 19349663;
  for (const s of segs) {
    const pad = s.hw + 6;
    for (let cx = Math.floor((Math.min(s.ax, s.bx) - pad) / C); cx <= Math.floor((Math.max(s.ax, s.bx) + pad) / C); cx++)
      for (let cz = Math.floor((Math.min(s.az, s.bz) - pad) / C); cz <= Math.floor((Math.max(s.az, s.bz) + pad) / C); cz++) {
        const k = key(cx, cz); let l = grid.get(k); if (!l) grid.set(k, (l = [])); l.push(s);
      }
  }
  /** Nearest named street: [name, distance beyond its asphalt edge]. */
  const nearest = (x: number, z: number): [string, number] | null => {
    let best: Seg | null = null, bd = Infinity;
    for (const s of grid.get(key(Math.floor(x / C), Math.floor(z / C))) ?? []) {
      const dx = s.bx - s.ax, dz = s.bz - s.az, L = dx * dx + dz * dz;
      const u = L > 0 ? clamp(((x - s.ax) * dx + (z - s.az) * dz) / L, 0, 1) : 0;
      const d = Math.hypot(x - s.ax - u * dx, z - s.az - u * dz) - s.hw;
      if (d < bd) { bd = d; best = s; }
    }
    return best && bd < 4.5 && bd > -5 ? [best.name, bd] : null;
  };

  // Gather each street's row: LiDAR heights and crown radii of the trees on its pavement.
  const acc = new Map<string, { h: number[]; r: number[]; n: number }>();
  for (const t of trees) {
    if (t[3] === 1) continue;
    const x = t[0] / 10, z = t[1] / 10, lidar = t.length > 4 ? t[4] / 10 : -1;
    if (lidar === 0 || (lidar > 0 && lidar < 1.8) || nearPines(x, z)) continue;
    const hit = nearest(x, z);
    if (!hit) continue;
    let a = acc.get(hit[0]);
    if (!a) acc.set(hit[0], (a = { h: [], r: [], n: 0 }));
    a.n++;
    if (lidar > 0) a.h.push(lidar);
    a.r.push(t[2] / 10);
  }
  const checkedN = new Map(Object.entries(CHECKED).map(([k, v]) => [k.normalize('NFC'), v]));
  const skipN = new Set([...SKIP].map((s) => s.normalize('NFC')));
  const rows = new Map<string, StreetRow>();
  for (const [name, a] of acc) {
    const checked = checkedN.get(name);
    if (skipN.has(name) || a.n < (checked ? 1 : 4)) continue;
    const hMed = median(a.h) || 3.4, rMed = median(a.r) || 1.5, hs = hashStr(name);
    const tintB = 0.9 + 0.12 * hs;
    let row: StreetRow = { name, kind: Kind.Broad, tint: [tintB * 1.01, tintB, tintB * 0.97], pit: 1.2, hMed, checked: false };
    if (checked) row = { ...row, ...checked, checked: true };
    else if (hMed >= 7 && rMed <= 2 && hMed / Math.max(rMed, 0.6) > 3.4) row = { ...row, kind: Kind.Washingtonia, pit: 1.3 };
    else if (hMed < 4.8) row = { ...row, kind: Kind.Orange, pit: 1.0 };
    else if (hMed < 8) row = { ...row, kind: hs < 0.55 ? Kind.Jacaranda : Kind.Broad };
    else if (hMed < 11.5) row = { ...row, kind: hs < 0.5 ? Kind.Broad : Kind.Plane, pit: 1.4 };
    else row = { ...row, kind: rMed > 5 && hs < 0.5 ? Kind.Ficus : Kind.Plane, pit: 1.5 };
    rows.set(name, row);
  }
  return {
    rows,
    rowOf(x, z, lidar) {
      const hit = nearest(x, z);
      if (!hit) return null;
      const row = rows.get(hit[0]);
      if (!row) return null;
      // Not part of the planted row: much taller or shorter than the street's trees.
      if (lidar > 0 && (lidar > row.hMed * 1.8 + 1 || lidar < row.hMed * 0.45)) return null;
      return row;
    },
  };
}
