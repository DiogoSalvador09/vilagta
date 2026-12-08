// The wire fences along Estrada da Mata through the Mata Nacional's pines (8 Dec 2026, Street View rd011 / rd012 /
// rd017-rd020, Mapillary Dec 2026: three wires on round wooden posts both sides of the road, set back past the verge;
// on the cycle track's side just behind the track). The game had open ground. Each side: posts every 3 m, 1.2 m high,
// three wires; on a side with a cycle track within 9 m, 1 m beyond the track's outer edge, otherwise 4 m back from the
// road's edge. Open where any other road, track or path meets the Mata (8 m either side), x -600 to -2450. Solid.
import * as THREE from 'three';
import type { World } from './data';
import type { Terrain } from './ground';

const X0 = -2450, X1 = -600, STEP = 3, H = 1.2;
type Rd = World['roads'][number];
const segNear = (x: number, z: number, p: Float32Array) => { let b = { d: 1e9, px: 0, pz: 0 }; for (let i = 2; i < p.length; i += 2) {
  const ax = p[i - 2], az = p[i - 1], ex = p[i] - ax, ez = p[i + 1] - az, L2 = ex * ex + ez * ez || 1, t = Math.max(0, Math.min(1, ((x - ax) * ex + (z - az) * ez) / L2));
  const px = ax + ex * t, pz = az + ez * t, d = Math.hypot(x - px, z - pz); if (d < b.d) b = { d, px, pz }; } return b; };

export function buildMataFence(worlds: World[], terrain: Terrain): { group: THREE.Group; collider: { verts: Float32Array; idx: Uint32Array } } | null {
  const all: Rd[] = worlds.flatMap((w) => w.roads);
  const mata = all.filter((r) => r.drivable && r.name === 'Estrada da Mata');
  if (!mata.length) return null;
  const cyc = all.filter((r) => r.cls === 'cycleway');
  const others = all.filter((r) => r.name !== 'Estrada da Mata' && r.cls !== 'cycleway' && r.cls !== 'ferry');
  const lines: [number, number][][] = [];   // fence runs
  for (const r of mata) {
    const p = r.pts, hw = r.width / 2;
    for (const side of [1, -1]) {
      let run: [number, number][] = [];
      let acc = 0;
      for (let i = 2; i < p.length; i += 2) {
        const ax = p[i - 2], az = p[i - 1], bx = p[i], bz = p[i + 1], L = Math.hypot(bx - ax, bz - az); if (L < 0.5) continue;
        const tx = (bx - ax) / L, tz = (bz - az) / L, nx = -tz * side, nz = tx * side;
        for (let s = acc; s < L; s += STEP) {
          const cx = ax + tx * s, cz = az + tz * s;
          // where the cycle track runs on this side, behind it
          let off = hw + 4;
          for (const c of cyc) { const q = segNear(cx + nx * (hw + 4), cz + nz * (hw + 4), c.pts); if (q.d < 5) { const o = (q.px - cx) * nx + (q.pz - cz) * nz; if (o > 0 && o < hw + 9) off = Math.max(off, o + Math.max(1.2, c.width / 2) + 1); } }
          const x = cx + nx * off, z = cz + nz * off;
          const open = x < X0 || x > X1 || others.some((o) => segNear(x, z, o.pts).d < 8 + o.width / 2) || mata.some((m) => m !== r && segNear(x, z, m.pts).d < off - 1);
          if (open) { if (run.length >= 2) lines.push(run); run = []; continue; }
          run.push([x, z]);
        }
        acc = ((acc - L) % STEP + STEP) % STEP;
      }
      if (run.length >= 2) lines.push(run);
    }
  }
  if (!lines.length) return null;
  const nPosts = lines.reduce((n, l) => n + l.length, 0);
  const wood = new THREE.MeshStandardMaterial({ color: 0x6b5843, roughness: 0.9 });
  const posts = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.05, 0.06, H, 6).translate(0, H / 2, 0), wood, nPosts);
  const M = new THREE.Matrix4(); let k = 0;
  const wire: number[] = [], cv: number[] = [], ci: number[] = [];
  for (const l of lines) {
    const ys = l.map(([x, z]) => terrain.heightAt(x, z));
    l.forEach(([x, z], i) => { M.makeTranslation(x, ys[i], z); posts.setMatrixAt(k++, M); });
    for (let i = 1; i < l.length; i++) {
      const [ax, az] = l[i - 1], [bx, bz] = l[i];
      for (const h of [0.35, 0.7, 1.05]) wire.push(ax, ys[i - 1] + h, az, bx, ys[i] + h, bz);
      // collider: a thin wall per span
      const b = cv.length / 3; cv.push(ax, ys[i - 1], az, bx, ys[i], bz, bx, ys[i] + H, bz, ax, ys[i - 1] + H, az); ci.push(b, b + 1, b + 2, b, b + 2, b + 3, b, b + 2, b + 1, b, b + 3, b + 2);
    }
  }
  posts.castShadow = true; posts.receiveShadow = true;
  const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.Float32BufferAttribute(wire, 3));
  const wires = new THREE.LineSegments(wg, new THREE.LineBasicMaterial({ color: 0x8a8d8f, transparent: true, opacity: 0.8 }));
  const group = new THREE.Group(); group.name = 'mata-fence'; group.add(posts, wires);
  console.info('[mata] fence posts', nPosts, 'runs', lines.length);
  return { group, collider: { verts: new Float32Array(cv), idx: new Uint32Array(ci) } };
}
