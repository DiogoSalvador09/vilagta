// Street furniture placed from Diogo's photos along kerbs computed from the final road geometry (roadFixes.ts):
// black cast-iron pilaretes, like the old-town grid's, where the photos show them outside the grid.
import * as THREE from 'three';
import { CB, paintMat } from './kit';
import { IRON_BOLLARD_RUNS } from '../../roadFixes';
import type { RefModule } from './index';

function build(cb: CB) {
  const iron = paintMat('#1b1c1e', 0.45, 0.55), ring = paintMat('#2a2b2d', 0.35, 0.7);
  const pil = new THREE.CylinderGeometry(0.055, 0.07, 0.9, 12), cap = new THREE.SphereGeometry(0.075, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2);
  const band = new THREE.TorusGeometry(0.066, 0.012, 6, 16).rotateX(Math.PI / 2);
  for (const [a, b] of IRON_BOLLARD_RUNS) {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.floor(L / 1.9);
    for (let i = 0; i <= n; i++) {
      const x = a[0] + ((b[0] - a[0]) * i) / n, z = a[1] + ((b[1] - a[1]) * i) / n, y = cb.ground([x, z]);
      cb.b.add(iron, pil, new THREE.Matrix4().makeTranslation(x, y + 0.45, z));
      cb.b.add(iron, cap, new THREE.Matrix4().makeTranslation(x, y + 0.9, z));
      cb.b.add(ring, band, new THREE.Matrix4().makeTranslation(x, y + 0.72, z));
      cb.phys?.world.createCollider(cb.phys.R.ColliderDesc.cylinder(0.45, 0.07).setTranslation(x, y + 0.45, z));
    }
  }
}

const mod: RefModule = { name: 'photo-street', ids: [], build };
export default mod;
