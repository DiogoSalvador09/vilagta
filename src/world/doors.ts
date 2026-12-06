// Hinged doors the player opens and shuts with E (Rua Reinaldo nº 15's street door and the owner's flat door).
// A landmark builds the leaf in a pivot's local frame (hinge at the origin, +Y up) and registers it here; the leaf
// swings between 0 (shut) and `openAngle` about the hinge, and its collider is on only while it is shut.
import * as THREE from 'three';
import type { Physics } from '../sim/physics';
import { openKeypad, keypadOpen } from '../ui/keypad';

interface Door {
  pivot: THREE.Object3D; base: number; openAngle: number; ang: number; open: boolean;
  col: { setEnabled(on: boolean): void } | null;
  at: THREE.Vector3;   // where the player stands to use it (the doorway's middle)
  /** a keypad lock: the code's SHA-256 (salt + code) only, never the code; open for the session once it's typed */
  lock?: { salt: string; hash: string; unlocked: boolean };
}
const DOORS: Door[] = [];
const REACH = 2.1;

/** `leafBox`: the shut leaf's extent in the pivot frame [x0, x1, y0, y1, z0, z1], for the collider. */
export function addDoor(phys: Physics | null, parent: THREE.Object3D, o: {
  hinge: THREE.Vector3; rot: number; leaf: THREE.Object3D; openAngle: number; leafBox: [number, number, number, number, number, number]; open?: boolean;
  lock?: { salt: string; hash: string };
}) {
  const pivot = new THREE.Group();
  pivot.position.copy(o.hinge); pivot.rotation.y = o.rot; pivot.add(o.leaf);
  parent.add(pivot);
  const [x0, x1, y0, y1, z0, z1] = o.leafBox;
  const mid = new THREE.Vector3((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2).applyAxisAngle(new THREE.Vector3(0, 1, 0), o.rot).add(o.hinge);
  let col: Door['col'] = null;
  if (phys) {
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, o.rot, 0));
    col = phys.world.createCollider(phys.R.ColliderDesc.cuboid(Math.abs(x1 - x0) / 2, Math.abs(y1 - y0) / 2, Math.abs(z1 - z0) / 2)
      .setTranslation(mid.x, mid.y, mid.z).setRotation({ x: q.x, y: q.y, z: q.z, w: q.w }));
  }
  const d: Door = { pivot, base: o.rot, openAngle: o.openAngle, ang: 0, open: false, col, at: new THREE.Vector3(mid.x, o.hinge.y, mid.z),
    lock: o.lock ? { ...o.lock, unlocked: false } : undefined };
  if (o.open) set(d, true, true);
  DOORS.push(d);
}

function set(d: Door, open: boolean, snap = false) {
  d.open = open;
  d.col?.setEnabled(!open);
  if (snap) { d.ang = open ? d.openAngle : 0; d.pivot.rotation.y = d.base + d.ang; }
}

/** Every frame: swings the leaves; `foot` is the player on foot (null otherwise). Returns the prompt to show. */
export function updateDoors(dt: number, foot: THREE.Vector3 | null, use: () => boolean): 'Abrir porta' | 'Fechar porta' | 'Introduzir código' | null {
  let best: Door | null = null, bd = REACH;
  for (const d of DOORS) {
    const target = d.open ? d.openAngle : 0;
    if (d.ang !== target) {
      const step = dt * 2.6 * Math.sign(target - d.ang);
      d.ang = Math.abs(target - d.ang) <= Math.abs(step) ? target : d.ang + step;
      d.pivot.rotation.y = d.base + d.ang;
    }
    if (!foot || Math.abs(foot.y - d.at.y - 0.9) > 1.4) continue;
    const dist = Math.hypot(foot.x - d.at.x, foot.z - d.at.z);
    if (dist < bd) { bd = dist; best = d; }
  }
  if (!best || keypadOpen()) return null;
  const L = best.lock, d = best;
  if (L && !L.unlocked && !d.open) {
    if (use()) openKeypad(L.salt, L.hash, (ok) => { if (ok) { L.unlocked = true; set(d, true); } });
    return 'Introduzir código';
  }
  if (use()) set(best, !best.open);
  return best.open ? 'Fechar porta' : 'Abrir porta';
}
