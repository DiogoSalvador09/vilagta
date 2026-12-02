// The riverfront quay: a dressed-stone wall where the town meets the Guadiana (land ~0, water -0.9), with a
// granite coping, a tide stain at the waterline, a paved apron that hides the terrain's soft bank, railings
// along the promenades and cast-iron mooring bitts on the working quay north of the ferry. Traced along the
// river polygon the terrain is cut from; the rip-rap / sand beach between the commercial quay and the ferry
// (photo) is left alone.
import * as THREE from 'three';
import type { Terrain } from '../ground';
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
      const mx = (ax + bx) / 2, mz = (az + bz) / 2;
      if (!terrain.isWater(mx + nx * 5, mz + nz * 5) && terrain.isWater(mx - nx * 5, mz - nz * 5)) { nx = -nx; nz = -nz; }
      const ry = -Math.atan2(uz, ux);
      const q = new THREE.Quaternion().setFromAxisAngle(up, ry);
      const ext = len + 0.9; // overlap the corners
      // Apron width: walk inland until the terrain is back at quay level.
      let apronW = 1.5;
      for (let s = 0; s <= len; s += 3) {
        const x = ax + ux * s, z = az + uz * s;
        let d = 0.5;
        while (d < 9 && terrain.heightAt(x - nx * d, z - nz * d) < -0.03) d += 0.5;
        apronW = Math.max(apronW, d + 0.8);
      }
      const at = (off: number) => [mx - nx * off, mz - nz * off] as const;
      // Wall body (outer face on the edge), stain band, coping, apron.
      let [x, z] = at(0.45);
      b.add(wall, new THREE.BoxGeometry(ext, 3.3, 0.9), trs(x, -1.55, z, ry));
      [x, z] = at(-0.02);
      b.add(stain, new THREE.BoxGeometry(ext, 0.75, 0.06), trs(x, -1.05, z, ry));
      [x, z] = at(0.4);
      b.add(coping, new THREE.BoxGeometry(ext, 0.22, 1.0), trs(x, 0.06, z, ry));
      [x, z] = at(0.9 + apronW / 2);
      b.add(apron, new THREE.BoxGeometry(len + 0.2, 0.3, apronW), trs(x, -0.13, z, ry));

      if (run.railing) {
        const steps = Math.max(1, Math.round(len / 1.8));
        let prev: THREE.Vector3 | null = null;
        for (let k = 0; k <= steps; k++) {
          const t = k / steps;
          const px = ax + (bx - ax) * t - nx * 0.3, pz = az + (bz - az) * t - nz * 0.3;
          if (inGap(px, pz)) { prev = null; continue; }
          const base = new THREE.Vector3(px, 0.17, pz), top = new THREE.Vector3(px, 1.12, pz);
          b.add(railM, beam(base, top, 0.06));
          if (prev) {
            b.add(railM, beam(prev, top, 0.06, 0.05));
            b.add(railM, beam(prev.clone().setY(0.62), top.clone().setY(0.62), 0.03));
            b.add(railM, beam(prev.clone().setY(0.32), top.clone().setY(0.32), 0.03));
          }
          prev = top;
        }
      }
      if (run.bitts) {
        for (let s = 6; s < len - 3; s += 14) {
          const px = ax + ux * s - nx * 0.7, pz = az + uz * s - nz * 0.7;
          b.cyl(iron, 0.17, 0.22, 0.45, px, 0.17, pz, 12);
          b.add(iron, new THREE.SphereGeometry(0.2, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), trs(px, 0.62, pz, 0, 1.15, 0.6, 1.15));
        }
      }
      // Collider: the wall's top (a kerb on the working quay, a railing-height barrier on the promenades).
      const hh = run.railing ? 0.6 : 0.3;
      const [cx, cz] = at(0.35);
      phys.world.createCollider(R.ColliderDesc.cuboid(ext / 2, hh, 0.35).setTranslation(cx, 0.15 + hh - 0.3, cz).setRotation({ x: q.x, y: q.y, z: q.z, w: q.w }));
    }
  }
  return b.build('quay');
}
