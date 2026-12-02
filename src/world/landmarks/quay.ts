// The riverfront quay: a dressed-stone wall where the town meets the Guadiana (top at the surveyed promenade level), with a
// granite coping, a tide stain at the waterline, a paved apron that hides the terrain's soft bank, railings
// along the promenades and cast-iron mooring bitts on the working quay north of the ferry. Traced along the
// river polygon the terrain is cut from; the rip-rap / sand beach between the commercial quay and the ferry
// (photo) is left alone.
import * as THREE from 'three';
import { WATER_LEVEL, type Terrain } from '../ground';
import type { Physics } from '../../sim/physics';
import { Batch, beam, paintMat, stoneMat, trs } from './kit';

interface Run { pts: number[]; railing: boolean; bitts: boolean; gaps?: number[] }

const RUNS: Run[] = [
  // Commercial quay (Avenida da República north), working edge with bitts.
  { pts: [99.9, -642, 139.1, -388], railing: false, bitts: true },
  // Ferry terminal -> marina north quay -> marina west quay (promenade).
  { pts: [157.3, -262.5, 157.6, -260.7, 157.8, -259.4, 160.9, -225.3, 160, -215.9, 161.4, -209.1, 163, -203.1, 102.3, -186.7, 85.6, -182.2, 161.5, 99], railing: true, bitts: false, gaps: [101.4, -187.3, 2.4, 157.4, -261.2, 3.2] },
  // South of the marina: the riverside garden promenade.
  { pts: [188, 100, 197.8, 129.5, 198.8, 133.1, 225.2, 214.1, 226.3, 217.9, 236.5, 250.9, 298.6, 465.6, 305.4, 644.1, 307.2, 690], railing: true, bitts: false, gaps: [237.5, 214, 2.5] },
];

const CHUNK = 4; // metres of quay per height sample

/**
 * The surveyed land level behind the quay at (x, z): walk inland from the wall until the terrain stops
 * climbing out of the river bank. `width` is how far that is (the apron covers it), `level` the height there.
 */
function landBehind(terrain: Terrain, x: number, z: number, nx: number, nz: number): { level: number; width: number } {
  const h = (d: number) => terrain.heightAt(x - nx * d, z - nz * d);
  let d = 2;
  while (d < 9 && h(d + 1.5) - h(d) > 0.08) d += 0.5;
  return { level: h(d), width: d + 0.3 };
}
export function buildQuay(terrain: Terrain, phys: Physics): THREE.Group {
  const b = new Batch();
  const wall = stoneMat('#b7ae9c', true, 0.9);
  const coping = stoneMat('#d2cbbb', false, 0.75);
  const stain = stoneMat('#56604f', false, 0.95);
  const apron = stoneMat('#cfc8b7', true, 0.85);
  const railM = paintMat('#2d3b37', 0.45, 0.55);
  const iron = paintMat('#1d1e1f', 0.6, 0.5);
  b.setUV(wall, 1.2); b.setUV(apron, 1.2); b.setUV(stain, 2);
  const R = phys.R;
  const up = new THREE.Vector3(0, 1, 0);

  for (const run of RUNS) {
    const p = run.pts;
    const inGap = (x: number, z: number) => {
      const g = run.gaps ?? [];
      for (let i = 0; i < g.length; i += 3) if (Math.hypot(x - g[i], z - g[i + 1]) < g[i + 2]) return true;
      return false;
    };
    for (let i = 0; i < p.length - 2; i += 2) {
      const ax = p[i], az = p[i + 1], bx = p[i + 2], bz = p[i + 3];
      const len = Math.hypot(bx - ax, bz - az);
      if (len < 0.3) continue;
      const ux = (bx - ax) / len, uz = (bz - az) / len;
      // Outward (water-side) normal.
      let nx = -uz, nz = ux;
      const mx0 = (ax + bx) / 2, mz0 = (az + bz) / 2;
      if (!terrain.isWater(mx0 + nx * 5, mz0 + nz * 5) && terrain.isWater(mx0 - nx * 5, mz0 - nz * 5)) { nx = -nx; nz = -nz; }
      const ry = -Math.atan2(uz, ux);
      const q = new THREE.Quaternion().setFromAxisAngle(up, ry);
      // The quay follows the surveyed land behind it (LiDAR), piece by piece: the top sits at the level of
      // the promenade, and the apron covers only the soft bank between the wall and that level.
      const n = Math.max(1, Math.round(len / CHUNK));
      const land = Array.from({ length: n }, (_, c) => {
        const sm = ((c + 0.5) / n) * len;
        return landBehind(terrain, ax + ux * sm, az + uz * sm, nx, nz);
      });
      const lv = land.map((_, c) => (land[Math.max(0, c - 1)].level + 2 * land[c].level + land[Math.min(n - 1, c + 1)].level) / 4);
      const levelAt = (s: number) => lv[Math.min(n - 1, Math.max(0, Math.floor((s / len) * n)))];

      for (let c = 0; c < n; c++) {
        const L = lv[c], W = land[c].width;
        // Overlap the outer corners like before; inner joins only touch.
        const s0 = (c / n) * len - (c === 0 ? 0.45 : 0.01), s1 = ((c + 1) / n) * len + (c === n - 1 ? 0.45 : 0.01);
        const ext = s1 - s0, sm = (s0 + s1) / 2;
        const mx = ax + ux * sm, mz = az + uz * sm;
        const at = (off: number) => [mx - nx * off, mz - nz * off] as const;
        // Wall body (outer face on the edge, from below the waterline up to the coping), stain band, coping, apron.
        const wTop = L + 0.1, wBot = WATER_LEVEL - 0.5;
        let [x, z] = at(0.45);
        b.add(wall, new THREE.BoxGeometry(ext, wTop - wBot, 0.9), trs(x, (wTop + wBot) / 2, z, ry));
        [x, z] = at(-0.02);
        b.add(stain, new THREE.BoxGeometry(ext, 0.75, 0.06), trs(x, WATER_LEVEL + 0.22, z, ry));
        [x, z] = at(0.4);
        b.add(coping, new THREE.BoxGeometry(ext, 0.22, 1.0), trs(x, L + 0.06, z, ry));
        // Apron: flush with the promenade (top 1 cm above it), deep enough to close off the bank below.
        const aw = Math.max(0.6, W - 0.9 + 0.3), aTop = L + 0.01;
        let lo = aTop - 0.3;
        for (let d = 1; d <= W; d += 1) lo = Math.min(lo, terrain.heightAt(mx - nx * d, mz - nz * d) - 0.05);
        [x, z] = at(0.9 + aw / 2);
        b.add(apron, new THREE.BoxGeometry(ext - 0.0, aTop - lo, aw), trs(x, (aTop + lo) / 2, z, ry));
        // Colliders: the apron's walkable top, and the wall's top (a kerb on the working quay, a
        // railing-height barrier on the promenades).
        phys.world.createCollider(R.ColliderDesc.cuboid(ext / 2, 0.15, aw / 2).setTranslation(x, aTop - 0.15, z).setRotation({ x: q.x, y: q.y, z: q.z, w: q.w }));
        const hh = run.railing ? 0.6 : 0.3;
        const [cx, cz] = at(0.35);
        phys.world.createCollider(R.ColliderDesc.cuboid(ext / 2, hh, 0.35).setTranslation(cx, L + 0.15 + hh - 0.3, cz).setRotation({ x: q.x, y: q.y, z: q.z, w: q.w }));
      }

      if (run.railing) {
        const steps = Math.max(1, Math.round(len / 1.8));
        let prev: THREE.Vector3 | null = null;
        for (let k = 0; k <= steps; k++) {
          const t = k / steps, y0 = levelAt(t * len);
          const px = ax + (bx - ax) * t - nx * 0.3, pz = az + (bz - az) * t - nz * 0.3;
          if (inGap(px, pz)) { prev = null; continue; }
          const base = new THREE.Vector3(px, y0 + 0.17, pz), top = new THREE.Vector3(px, y0 + 1.12, pz);
          b.add(railM, beam(base, top, 0.06));
          if (prev) {
            b.add(railM, beam(prev, top, 0.06, 0.05));
            b.add(railM, beam(prev.clone().setY(prev.y - 0.5), top.clone().setY(y0 + 0.62), 0.03));
            b.add(railM, beam(prev.clone().setY(prev.y - 0.8), top.clone().setY(y0 + 0.32), 0.03));
          }
          prev = top;
        }
      }
      if (run.bitts) {
        for (let s = 6; s < len - 3; s += 14) {
          const px = ax + ux * s - nx * 0.7, pz = az + uz * s - nz * 0.7, y0 = levelAt(s);
          b.cyl(iron, 0.17, 0.22, 0.45, px, y0 + 0.17, pz, 12);
          b.add(iron, new THREE.SphereGeometry(0.2, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), trs(px, y0 + 0.62, pz, 0, 1.15, 0.6, 1.15));
        }
      }
    }
  }
  return b.build('quay');
}
