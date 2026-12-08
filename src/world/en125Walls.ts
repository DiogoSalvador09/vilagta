// Front walls of the houses along the EN125 (8 Dec 2026, Street View / Mapillary rd063-rd065 and the house fronts read
// on Street View this morning: a low white rendered wall with a coping at the back of the pavement, a gate in it, the
// yard behind; the game had open sand / paving up to the walls). For every building whose Street View spec says
// ground 'house' (facade-specs.json, src 'streetview-2026') and whose front stands 4.5-20 m from the EN125's edge:
// a wall 1.1 m high on the line 2.8 m from the road edge (the pavement's back), as long as the house's front plus
// 1 m each side, with a 1.2 m gate opening in the middle. Solid.
import * as THREE from 'three';
import type { World } from './data';
import type { Terrain } from './ground';

const H = 1.1, T = 0.2, BACK = 2.8;
type Spec = { ground?: string; src?: string; edges?: number[] };

export async function buildEn125Walls(world: World, terrain: Terrain): Promise<{ group: THREE.Group; collider: { verts: Float32Array; idx: Uint32Array } } | null> {
  let specs: Record<string, Spec>;
  try { specs = await (await fetch('/world/facade-specs.json')).json(); } catch { return null; }
  const roads = world.roads.filter((r) => r.drivable && r.cls === 'primary' && !r.roundabout);
  const near = (x: number, z: number) => { let b: { d: number; px: number; pz: number; tx: number; tz: number; hw: number } | null = null;
    for (const r of roads) for (let i = 2; i < r.pts.length; i += 2) { const ax = r.pts[i - 2], az = r.pts[i - 1], ex = r.pts[i] - ax, ez = r.pts[i + 1] - az, L2 = ex * ex + ez * ez || 1, t = Math.max(0, Math.min(1, ((x - ax) * ex + (z - az) * ez) / L2));
      const px = ax + ex * t, pz = az + ez * t, d = Math.hypot(x - px, z - pz); if (!b || d < b.d) { const L = Math.sqrt(L2); b = { d, px, pz, tx: ex / L, tz: ez / L, hw: r.width / 2 }; } }
    return b; };
  const runs: [number, number, number, number][] = [];   // wall pieces: ax, az, bx, bz
  for (const b of world.buildings) {
    const s = specs[String(b.id)]; if (!s || s.src !== 'streetview-2026' || s.ground !== 'house') continue;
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
    const ux = (B[0] - A[0]) / L, uz = (B[1] - A[1]) / L, g0 = L / 2 - 0.6, g1 = L / 2 + 0.6;
    runs.push([A[0], A[1], A[0] + ux * g0, A[1] + uz * g0], [A[0] + ux * g1, A[1] + uz * g1, B[0], B[1]]);
  }
  if (!runs.length) return null;
  const white = new THREE.MeshStandardMaterial({ color: 0xefede6, roughness: 0.9 }), cap = new THREE.MeshStandardMaterial({ color: 0xd9d6cc, roughness: 0.8 });
  const gW: THREE.BufferGeometry[] = [], gC: THREE.BufferGeometry[] = [], cv: number[] = [], ci: number[] = [];
  for (const [ax, az, bx, bz] of runs) {
    const L = Math.hypot(bx - ax, bz - az); if (L < 0.3) continue;
    const mx = (ax + bx) / 2, mz = (az + bz) / 2, y = Math.min(terrain.heightAt(ax, az), terrain.heightAt(bx, bz)), rot = Math.atan2(-(bz - az), bx - ax);
    gW.push(new THREE.BoxGeometry(L, H + 0.3, T).rotateY(rot).translate(mx, y - 0.3 + (H + 0.3) / 2, mz));
    gC.push(new THREE.BoxGeometry(L + 0.04, 0.06, T + 0.06).rotateY(rot).translate(mx, y + H + 0.03, mz));
    const k = cv.length / 3; cv.push(ax, y - 0.3, az, bx, y - 0.3, bz, bx, y + H, bz, ax, y + H, az); ci.push(k, k + 1, k + 2, k, k + 2, k + 3, k, k + 2, k + 1, k, k + 3, k + 2);
  }
  const merge = (gs: THREE.BufferGeometry[]) => { const pos: number[] = [], nor: number[] = [], idx: number[] = []; let o = 0; for (const g of gs) { const P = g.getAttribute('position'), N = g.getAttribute('normal'), I = g.index!; for (let i = 0; i < P.count; i++) { pos.push(P.getX(i), P.getY(i), P.getZ(i)); nor.push(N.getX(i), N.getY(i), N.getZ(i)); } for (let i = 0; i < I.count; i++) idx.push(I.getX(i) + o); o += P.count; } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx); return g; };
  const group = new THREE.Group(); group.name = 'en125-walls';
  const mw = new THREE.Mesh(merge(gW), white), mc = new THREE.Mesh(merge(gC), cap); mw.castShadow = mw.receiveShadow = true; mc.receiveShadow = true; group.add(mw, mc);
  console.info('[en125] house front walls', runs.length / 2);
  return { group, collider: { verts: new Float32Array(cv), idx: new Uint32Array(ci) } };
}
