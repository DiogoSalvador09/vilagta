// Hotel Quinta da Rosa Linda on the EN125 (OSM 676264020), from Google Street View (May 2026, reference only; the
// photo stays in data/): a white two-storey block whose street front runs between two round towers with terracotta
// conical caps; the front's ground floor is glazed and set back under a projecting terrace slab, two windows above;
// a tiled hip roof (LiDAR eave 6.7 m, ridge 9.2 m; the 2023 photo's roof tile). The other walls plain white.
import { paintMat, tileMat, hipRoof, front } from './kit';
import { house, type Opening } from './facade';
import type { CB, P } from './kit';
import type { RefModule } from './index';

const RING: P[] = [[-2526.1, 686.8], [-2527.5, 685.3], [-2527.3, 683.2], [-2525.8, 682.4], [-2524, 683.2], [-2520.5, 681.2], [-2516.5, 679], [-2516.2, 677.3], [-2514.2, 676.3], [-2512.8, 677.7], [-2512.6, 679.6], [-2504, 693.1], [-2517.6, 701.2]];
const TOWERS: [number, number, number][] = [[-2525.7, 684.6, 2.1], [-2514.5, 678.3, 2.0]];
const EAVE = 6.7, RIDGE = 9.2, TOWER = 8.0;

function build(cb: CB) {
  const white = paintMat('#f1efe9', 0.85, 0), glass = paintMat('#2c3a42', 0.15, 0.3), frame = paintMat('#d9dcdf', 0.5, 0.4);
  const tile = tileMat('#c47a54');
  const g = cb.base(RING), Y = (v: number) => g + v;
  // ---- the street front between the towers ----
  const a: P = [-2524, 683.2], b: P = [-2516.5, 679];
  const openings: Opening[] = [
    { kind: 'french', s: 4.3, w: 7.0, y0: 0, h: 2.7, fill: 'glass', cols: 6, rows: 1, frame: { c: '#d9dcdf', w: 0.06 }, depth: 1.6 },
    { kind: 'win', s: 2.4, w: 1.7, y0: 3.7, h: 1.3, fill: 'glass', cols: 2, rows: 1, frame: { c: '#d9dcdf', w: 0.08 } },
    { kind: 'win', s: 6.2, w: 1.7, y0: 3.7, h: 1.3, fill: 'glass', cols: 2, rows: 1, frame: { c: '#d9dcdf', w: 0.08 } },
  ];
  let F;
  try { ({ F } = house(cb, { a, b, ring: RING, eave: EAVE, wall: white, openings, mass: false, roof: false })); }
  catch { ({ F } = house(cb, { a: b, b: a, ring: RING, eave: EAVE, wall: white, openings, mass: false, roof: false })); }
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
  // the terrace slab over the glazed ground floor, and its parapet
  cb.box(white, F, -0.4, L + 0.4, 0, 1.3, Y(2.9), Y(3.2)); cb.solid(F, -0.4, L + 0.4, 0, 1.3, Y(2.9), Y(3.2));
  cb.box(white, F, -0.4, L + 0.4, 1.15, 1.3, Y(3.2), Y(3.55));
  // ---- the other walls (plain white), skipping the towers' arcs and the front ----
  const inTower = (p: P) => TOWERS.some(([x, z, r]) => Math.hypot(p[0] - x, p[1] - z) < r + 0.4);
  for (let i = 0; i < RING.length; i++) {
    const p = RING[i], q = RING[(i + 1) % RING.length];
    if (inTower(p) && inTower(q)) continue;
    if ((p[0] === a[0] && p[1] === a[1]) || (q[0] === b[0] && q[1] === b[1]) || (p[0] === -2520.5)) continue;   // the front
    let Fw, Lw;
    try { ({ F: Fw, L: Lw } = front(p, q, RING)); } catch { ({ F: Fw, L: Lw } = front(q, p, RING)); }
    cb.box(white, Fw, 0, Lw, -0.25, 0, Y(-0.4), Y(EAVE)); cb.solid(Fw, 0, Lw, -0.25, 0, Y(-0.4), Y(EAVE));
  }
  // ---- the hip roof over the main block, in the front's frame ----
  const st = RING.filter((p) => !inTower(p)).map((p) => { const dx = p[0] - a[0], dz = p[1] - a[1]; return [dx * (b[0] - a[0]) / L + dz * (b[1] - a[1]) / L]; });
  const s0 = Math.min(0, ...st.map((v) => v[0])), s1 = Math.max(L, ...st.map((v) => v[0]));
  // depth: the block's far side from the front line
  const nx = F.W(0, 1)[0] - F.W(0, 0)[0], nz = F.W(0, 1)[1] - F.W(0, 0)[1];
  const os = RING.filter((p) => !inTower(p)).map((p) => (p[0] - a[0]) * nx + (p[1] - a[1]) * nz);
  const o0 = Math.min(...os), o1 = Math.max(0, ...os);
  const rg = hipRoof(s1 - s0, o1 - o0, RIDGE - EAVE, 0.4);
  cb.geo(tile, rg, F, (s0 + s1) / 2, (o0 + o1) / 2, Y(EAVE));
  // ---- the two round towers with their conical tile caps and windows facing the road ----
  for (const [x, z, r] of TOWERS) {
    const dx = x - a[0], dz = z - a[1], s = dx * (b[0] - a[0]) / L + dz * (b[1] - a[1]) / L, o = dx * nx + dz * nz;
    cb.cyl(white, F, s, o, r, r, Y(-0.4), Y(TOWER), 24);
    cb.solid(F, s - r * 0.8, s + r * 0.8, o - r * 0.8, o + r * 0.8, Y(-0.4), Y(TOWER));
    cb.cyl(white, F, s, o, r + 0.15, r + 0.15, Y(TOWER - 0.12), Y(TOWER + 0.05), 24);
    cb.cyl(tile, F, s, o, r + 0.35, 0.06, Y(TOWER + 0.05), Y(TOWER + 1.5), 24);
    for (const y0 of [0.9, 3.8]) for (const ds of [-0.7, 0.7]) {
      cb.box(glass, F, s + ds - 0.35, s + ds + 0.35, o + r - 0.05, o + r + 0.02, Y(y0), Y(y0 + 1.25));
      cb.box(frame, F, s + ds - 0.4, s + ds + 0.4, o + r - 0.06, o + r + 0.03, Y(y0 - 0.06), Y(y0));
    }
  }
}

const mod: RefModule = { name: 'en125-rosa-linda', ids: [676264020], build };
export default mod;
