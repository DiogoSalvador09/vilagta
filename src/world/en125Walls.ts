// Front walls of the houses along the EN125 (8 Dec 2026, Street View / Mapillary rd063-rd065 and the house fronts read
// on Street View this morning: a low white rendered wall with a coping at the back of the pavement, a gate in it, the
// yard behind; the game had open sand / paving up to the walls). For every building whose Street View spec says
// ground 'house' (facade-specs.json, src 'streetview-2026'), whose reading notes a front wall / fence / gate, and whose
// front stands 4.5-20 m from the EN125's edge (low wall + railings where the notes say railings / mesh / lattice):
// a wall 1.1 m high on the line 2.8 m from the road edge (the pavement's back), as long as the house's front plus
// 1 m each side, with a 1.2 m gate opening in the middle. Solid.
import * as THREE from 'three';
import type { World } from './data';
import type { Terrain } from './ground';

const H = 1.1, T = 0.2, BACK = 2.8;
type Spec = { ground?: string; src?: string; edges?: number[]; notes?: string };
/** The Street View reading says there's a front wall / fence / gate (not every house has one: many stand on the pavement). */
const HAS_WALL = /(behind|front)[^.;]*(wall|fence|railing|gate)|(wall|fence|gate)[^.;]*(in front|front)/i;
/** ...and it's a low wall with railings / mesh / lattice on top, not a solid one. */
const OPEN_TOP = /railing|mesh|lattice|balustrade|fence/i;
/** Gates read off each house's Street View frame (8 Dec 2026): [centre as a fraction of the wall from the left as seen
 *  from the road, width m] (car gates ~3 m, pedestrian ~1.1 m). Houses not listed: one 1.2 m gate in the middle. */
const GATES: Record<number, [number, number][]> = {
  375090674: [[0.15, 3], [0.85, 1.2]], 375090683: [[0.3, 3]], 375090691: [[0.4, 1.1]], 375090696: [[0.1, 3], [0.5, 1.1], [0.88, 1.6]],
  375090697: [[0.37, 1.1], [0.8, 3]], 375092867: [], 375092868: [[0.3, 3]], 375094299: [[0.45, 3.5]], 375094303: [[0.5, 1.2], [0.75, 1.2]],
  375094308: [[0.68, 3.5]], 375094309: [[0.4, 3]], 564115853: [[0.5, 1.1]], 831296894: [[0.45, 1.1]], 1031037560: [[0.85, 1.2]],
  1031038270: [[0.1, 1.2], [0.75, 3.5]], 1031038271: [[0.6, 3.5]], 1031038545: [[0.55, 1.2]], 1031038546: [[0.45, 1.1]], 1031038552: [[0.78, 2]],
  1031038555: [[0.7, 3]], 1293419389: [[0.6, 3]], 1300740763: [[0.2, 3]], 1300740829: [[0.2, 1.2]], 1300740917: [[0.75, 3]],
};
/** The frames show no front wall after all (the house stands on the pavement; an empty field; an open yard). */
const NO_WALL = new Set([1031037751, 1031037755, 1031037764, 831296892, 375094311, 1300740751]);

export async function buildEn125Walls(world: World, terrain: Terrain): Promise<{ group: THREE.Group; collider: { verts: Float32Array; idx: Uint32Array } } | null> {
  let specs: Record<string, Spec>;
  try { specs = await (await fetch('/world/facade-specs.json')).json(); } catch { return null; }
  const roads = world.roads.filter((r) => r.drivable && r.cls === 'primary' && !r.roundabout);
  const near = (x: number, z: number) => { let b: { d: number; px: number; pz: number; tx: number; tz: number; hw: number } | null = null;
    for (const r of roads) for (let i = 2; i < r.pts.length; i += 2) { const ax = r.pts[i - 2], az = r.pts[i - 1], ex = r.pts[i] - ax, ez = r.pts[i + 1] - az, L2 = ex * ex + ez * ez || 1, t = Math.max(0, Math.min(1, ((x - ax) * ex + (z - az) * ez) / L2));
      const px = ax + ex * t, pz = az + ez * t, d = Math.hypot(x - px, z - pz); if (!b || d < b.d) { const L = Math.sqrt(L2); b = { d, px, pz, tx: ex / L, tz: ez / L, hw: r.width / 2 }; } }
    return b; };
  const runs: [number, number, number, number, number][] = [];   // wall pieces: ax, az, bx, bz, open top (0/1)
  for (const b of world.buildings) {
    const s = specs[String(b.id)]; if (!s || s.src !== 'streetview-2026' || s.ground !== 'house' || !HAS_WALL.test(s.notes ?? '') || NO_WALL.has(b.id)) continue;
    const open = OPEN_TOP.test(s.notes ?? '');
    const p = b.pts, n = p.length / 2; let cx = 0, cz = 0; for (let i = 0; i < n; i++) { cx += p[i * 2]; cz += p[i * 2 + 1]; } cx /= n; cz /= n;
    const q = near(cx, cz); if (!q) continue;
    // the house's nearest point to the road and its extent along it
    let dmin = 1e9, s0 = 1e9, s1 = -1e9;
    for (let i = 0; i < n; i++) { const x = p[i * 2], z = p[i * 2 + 1], o = Math.hypot(x - q.px, z - q.pz), a = (x - q.px) * q.tx + (z - q.pz) * q.tz; const r = near(x, z); if (r) dmin = Math.min(dmin, r.d - r.hw); s0 = Math.min(s0, a); s1 = Math.max(s1, a); void o; }
    if (dmin < BACK + 1.7 + (cz > q.pz ? 2.3 : 0) || dmin > 20) continue;
    // (on the south side the red cycle lane runs first, en125Lane.ts: 0.3 + 2 m more before the pavement)
    const nx = (cx - q.px) / (Math.hypot(cx - q.px, cz - q.pz) || 1), nz = (cz - q.pz) / (Math.hypot(cx - q.px, cz - q.pz) || 1), off = q.hw + BACK + (nz > 0 ? 2.3 : 0);
    const A = [q.px + q.tx * (s0 - 1) + nx * off, q.pz + q.tz * (s0 - 1) + nz * off], B = [q.px + q.tx * (s1 + 1) + nx * off, q.pz + q.tz * (s1 + 1) + nz * off];
    const L = Math.hypot(B[0] - A[0], B[1] - A[1]); if (L < 3) continue;
    // the wall from the left end as seen from the road (facing the house: right = (-nz, nx)), cut at its gates
    let [P0, P1] = [A, B]; if ((B[0] - A[0]) * -nz + (B[1] - A[1]) * nx < 0) [P0, P1] = [B, A];
    const ux = (P1[0] - P0[0]) / L, uz = (P1[1] - P0[1]) / L;
    const gates = (GATES[b.id] ?? [[0.5, 1.2]]).map(([f, w]) => [Math.max(0, f * L - w / 2), Math.min(L, f * L + w / 2)]).sort((a, c) => a[0] - c[0]);
    let t = 0;
    for (const [g0, g1] of [...gates, [L, L]]) { if (g0 - t > 0.3) runs.push([P0[0] + ux * t, P0[1] + uz * t, P0[0] + ux * g0, P0[1] + uz * g0, open ? 1 : 0]); t = Math.max(t, g1); }
  }
  if (!runs.length) return null;
  const white = new THREE.MeshStandardMaterial({ color: 0xefede6, roughness: 0.9 }), cap = new THREE.MeshStandardMaterial({ color: 0xd9d6cc, roughness: 0.8 });
  const gW: THREE.BufferGeometry[] = [], gC: THREE.BufferGeometry[] = [], gR: THREE.BufferGeometry[] = [], cv: number[] = [], ci: number[] = [];
  for (const [ax, az, bx, bz, open] of runs) {
    const L = Math.hypot(bx - ax, bz - az); if (L < 0.3) continue;
    const mx = (ax + bx) / 2, mz = (az + bz) / 2, y = Math.min(terrain.heightAt(ax, az), terrain.heightAt(bx, bz)), rot = Math.atan2(-(bz - az), bx - ax);
    const wh = open ? 0.6 : H;   // (a low wall under railings)
    gW.push(new THREE.BoxGeometry(L, wh + 0.3, T).rotateY(rot).translate(mx, y - 0.3 + (wh + 0.3) / 2, mz));
    gC.push(new THREE.BoxGeometry(L + 0.04, 0.06, T + 0.06).rotateY(rot).translate(mx, y + wh + 0.03, mz));
    if (open) {   // railings: a top rail and bars every 12 cm up to 1.2 m
      gR.push(new THREE.BoxGeometry(L, 0.04, 0.04).rotateY(rot).translate(mx, y + 1.2, mz));
      const ux = (bx - ax) / L, uz = (bz - az) / L;
      for (let t = 0.06; t < L; t += 0.12) gR.push(new THREE.BoxGeometry(0.02, 1.2 - wh - 0.06, 0.02).translate(ax + ux * t, y + wh + 0.06 + (1.2 - wh - 0.06) / 2, az + uz * t));
    }
    const k = cv.length / 3; cv.push(ax, y - 0.3, az, bx, y - 0.3, bz, bx, y + H, bz, ax, y + H, az); ci.push(k, k + 1, k + 2, k, k + 2, k + 3, k, k + 2, k + 1, k, k + 3, k + 2);
  }
  const merge = (gs: THREE.BufferGeometry[]) => { const pos: number[] = [], nor: number[] = [], idx: number[] = []; let o = 0; for (const g of gs) { const P = g.getAttribute('position'), N = g.getAttribute('normal'), I = g.index!; for (let i = 0; i < P.count; i++) { pos.push(P.getX(i), P.getY(i), P.getZ(i)); nor.push(N.getX(i), N.getY(i), N.getZ(i)); } for (let i = 0; i < I.count; i++) idx.push(I.getX(i) + o); o += P.count; } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx); return g; };
  const group = new THREE.Group(); group.name = 'en125-walls';
  const mw = new THREE.Mesh(merge(gW), white), mc = new THREE.Mesh(merge(gC), cap); mw.castShadow = mw.receiveShadow = true; mc.receiveShadow = true; group.add(mw, mc);
  if (gR.length) { const mr = new THREE.Mesh(merge(gR), new THREE.MeshStandardMaterial({ color: 0x2e3a33, roughness: 0.5, metalness: 0.4 })); mr.castShadow = true; group.add(mr); }
  console.info('[en125] house front wall pieces', runs.length);
  return { group, collider: { verts: new Float32Array(cv), idx: new Uint32Array(ci) } };
}
