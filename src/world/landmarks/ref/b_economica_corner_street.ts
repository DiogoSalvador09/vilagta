// The street furniture at the Teófilo Braga / Av. Ministro Duarte Pacheco corner by A Económica, from Diogo's photos
// (Street View 2024-09 / 2026-05): along the curve's inside kerb (the A Económica corner) black cast-iron pilaretes;
// along its outside (the plaza at the mouth of the pedestrian Teófilo Braga) the grey stone bollards with domed tops.
// Positions follow the curve the road now takes (roadFixes.ts ECONOMICA_CORNER).
import * as THREE from 'three';
import { CB, paintMat } from './kit';
import { ECONOMICA_CORNER, offsetLine } from '../../roadFixes';
import type { RefModule } from './index';

function along(pts: [number, number][], step: number, from = 0, to = 1): [number, number][] {
  const seg: number[] = [0]; for (let i = 1; i < pts.length; i++) seg.push(seg[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const L = seg[seg.length - 1], out: [number, number][] = [];
  for (let s = from * L; s <= to * L + 1e-6; s += step) {
    let i = 1; while (i < seg.length - 1 && seg[i] < s) i++;
    const t = (s - seg[i - 1]) / (seg[i] - seg[i - 1] || 1);
    out.push([pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * t, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * t]);
  }
  return out;
}

function build(cb: CB) {
  const C = ECONOMICA_CORNER, half = C.width / 2;
  // inside of the curve = to the right of travel (the corner turns right, toward the south): negative offset
  const inside = offsetLine(C.pts, -(half + 0.45)), outside = offsetLine(C.pts, half + 0.45);
  const iron = paintMat('#1b1c1e', 0.45, 0.55), ring = paintMat('#2a2b2d', 0.35, 0.7);
  const stone = paintMat('#c4bfb5', 0.85, 0.02);
  const pil = new THREE.CylinderGeometry(0.055, 0.07, 0.9, 12), cap = new THREE.SphereGeometry(0.075, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), band = new THREE.TorusGeometry(0.066, 0.012, 6, 16).rotateX(Math.PI / 2);
  for (const [x, z] of along(inside, 1.8, 0.35, 1)) {
    const y = cb.ground([x, z]);
    cb.b.add(iron, pil, new THREE.Matrix4().makeTranslation(x, y + 0.45, z));
    cb.b.add(iron, cap, new THREE.Matrix4().makeTranslation(x, y + 0.9, z));
    cb.b.add(ring, band, new THREE.Matrix4().makeTranslation(x, y + 0.72, z));
    cb.phys?.world.createCollider(cb.phys.R.ColliderDesc.cylinder(0.45, 0.07).setTranslation(x, y + 0.45, z));
  }
  const body = new THREE.CylinderGeometry(0.14, 0.16, 0.62, 16), dome = new THREE.SphereGeometry(0.14, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2);
  // the plaza's kerb round the curve, then on along the avenue's east kerb in front of A Económica (to the crossing)
  const av: [number, number][] = [C.pts[C.pts.length - 1], [-267.8 + 0.239 * 11, 55.6 + 0.971 * 11]];
  const stones = [...along(outside, 2.3, 0.05, 1), ...along(offsetLine(av, half + 0.45), 2.4, 0.2, 1)];
  for (const [x, z] of stones) {
    const y = cb.ground([x, z]);
    cb.b.add(stone, body, new THREE.Matrix4().makeTranslation(x, y + 0.31, z));
    cb.b.add(stone, dome, new THREE.Matrix4().makeTranslation(x, y + 0.62, z));
    cb.phys?.world.createCollider(cb.phys.R.ColliderDesc.cylinder(0.38, 0.16).setTranslation(x, y + 0.38, z));
  }
}

const mod: RefModule = { name: 'economica-corner-street', ids: [], build };
export default mod;
