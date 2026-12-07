// The E46's body as a solid and as metal (Diogo 7 Dec 2026: "if he climbs onto the hood the hitbox is all the same",
// "a reactive chassis: when it crashes it bends in").
//
// Hitbox: two convex hulls fitted to the car's own paint and window glass, the lower body (bumpers, wings, hood, boot,
// doors: everything under the windows) and the cabin (pillars, glass, roof). Their union follows the silhouette: you
// stand on the hood at hood height, slide off the windscreen, stand on the roof. (It replaced one 1.84 x 0.84 x 4.1 m box
// whose flat top was at roof height everywhere.) Each hull is trimmed to the farthest point in ~150 directions, so the
// collision stays cheap.
//
// Crumple: a hit pushes every vertex near the contact inward along the contact's normal, deeper for a harder hit,
// over a patch that widens with it, with a little noise so it reads as crumpled sheet metal; hits add up to a cap.
// Every part there moves by the same field (it's a function of position), so paint, lamps, glass and the interior stay
// together. Normals are re-smoothed only where it moved, welded across the model's seams.
import * as THREE from 'three';

/** A mesh with the matrix that takes its vertices into the car body's frame. */
export interface BodyPart { mesh: THREE.Mesh; toBody: THREE.Matrix4 }

const key = (x: number, y: number, z: number) => `${x.toFixed(4)},${y.toFixed(4)},${z.toFixed(4)}`;

/**
 * The parts of a mesh that stay inside the doors' width (the mirrors are separate islands of the paint and stick out):
 * a per-vertex mask (1 = keep) and the kept triangles' indices.
 */
export function keepInsideWidth(g: THREE.BufferGeometry, toBody: THREE.Matrix4, groundY: number) {
  const pos = g.attributes.position, n = pos.count, v = new THREE.Vector3();
  const bx = new Float32Array(n);
  // the doors' half width: the widest point between ~0.35 and ~0.8 m up (below the mirrors)
  let halfW = 0;
  for (let i = 0; i < n; i++) { v.fromBufferAttribute(pos, i).applyMatrix4(toBody); bx[i] = Math.abs(v.x); if (v.y > groundY + 0.35 && v.y < groundY + 0.8) halfW = Math.max(halfW, bx[i]); }
  // islands: vertices welded by position (glTF splits them at seams), triangles joined
  const weld = new Map<string, number>(), id = new Int32Array(n);
  for (let i = 0; i < n; i++) { const k = key(pos.getX(i), pos.getY(i), pos.getZ(i)); let w = weld.get(k); if (w === undefined) weld.set(k, w = weld.size); id[i] = w; }
  const par = new Int32Array(weld.size).map((_, i) => i);
  const root = (a: number) => { while (par[a] !== a) a = par[a] = par[par[a]]; return a; };
  const idx = g.index, triN = (idx ? idx.count : n) / 3, at = (j: number) => idx ? idx.getX(j) : j;
  for (let t = 0; t < triN; t++) { const a = root(id[at(3 * t)]); par[root(id[at(3 * t + 1)])] = a; par[root(id[at(3 * t + 2)])] = a; }
  const reach = new Map<number, number>();
  for (let i = 0; i < n; i++) { const r = root(id[i]); reach.set(r, Math.max(reach.get(r) ?? 0, bx[i])); }
  const mask = new Uint8Array(n);
  for (let i = 0; i < n; i++) mask[i] = (reach.get(root(id[i])) ?? 0) <= halfW + 0.02 ? 1 : 0;
  const tris: number[] = [];
  for (let t = 0; t < triN; t++) { const a = at(3 * t); if (mask[a]) tris.push(a, at(3 * t + 1), at(3 * t + 2)); }
  return { mask, tris, halfW };
}

/** Fibonacci directions on the sphere (the hull trim's probes). */
const DIRS = (() => {
  const out: THREE.Vector3[] = [], N = 150, ga = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < N; i++) { const y = 1 - (i + 0.5) * 2 / N, r = Math.sqrt(1 - y * y); out.push(new THREE.Vector3(Math.cos(ga * i) * r, y, Math.sin(ga * i) * r)); }
  return out;
})();

/** The farthest point in each probe direction (a hull of these is the full hull, trimmed). */
function trim(pts: Float32Array, count: number): Float32Array {
  const pick = new Set<number>();
  for (const d of DIRS) {
    let best = -Infinity, bi = -1;
    for (let i = 0; i < count; i++) { const s = pts[3 * i] * d.x + pts[3 * i + 1] * d.y + pts[3 * i + 2] * d.z; if (s > best) { best = s; bi = i; } }
    if (bi >= 0) pick.add(bi);
  }
  const out = new Float32Array(pick.size * 3); let k = 0;
  for (const i of pick) { out[k++] = pts[3 * i]; out[k++] = pts[3 * i + 1]; out[k++] = pts[3 * i + 2]; }
  return out;
}

/**
 * The hitbox's hulls (car body frame): the car cut into ~0.4 m slices front to back, each slice's paint and window glass
 * (mirrors left out) as one small convex hull, its floor flat at `floorY` (kerb clearance). One hull for the whole cabin
 * couldn't follow the dip between the rear window and the boot lid (stood on, the boot was ~10 cm high, measured); a
 * slice is nearly straight-sided, so together they follow the windscreen, hood, roof and boot.
 */
export function fitHulls(paint: BodyPart[], windows: BodyPart[], groundY: number, floorY: number, slice = 0.4): Float32Array[] {
  const v = new THREE.Vector3(), all: number[] = [];
  let z0 = Infinity, z1 = -Infinity;
  const add = (p: BodyPart, isPaint: boolean) => {
    const g = p.mesh.geometry, pos = g.attributes.position;
    const mask = isPaint ? keepInsideWidth(g, p.toBody, groundY).mask : null;
    for (let i = 0; i < pos.count; i++) {
      if (mask && !mask[i]) continue;
      v.fromBufferAttribute(pos, i).applyMatrix4(p.toBody);
      all.push(v.x, Math.max(v.y, floorY), v.z);
      z0 = Math.min(z0, v.z); z1 = Math.max(z1, v.z);
    }
  };
  for (const p of paint) add(p, true);
  for (const p of windows) add(p, false);
  const n = Math.max(1, Math.round((z1 - z0) / slice)), L = (z1 - z0) / n, pad = 0.03;
  const bins: number[][] = Array.from({ length: n }, () => []);
  for (let i = 0; i < all.length; i += 3) {
    const z = all[i + 2];
    for (let k = Math.max(0, Math.floor((z - z0 - pad) / L)); k <= Math.min(n - 1, Math.floor((z - z0 + pad) / L)); k++) bins[k].push(all[i], all[i + 1], z);
  }
  return bins.filter((bn) => bn.length >= 12).map((bn) => trim(new Float32Array(bn), bn.length / 3));
}

/** A cheap repeatable hash of a position (the crumple's noise: the same at a seam's split copies). */
function hash3(x: number, y: number, z: number) {
  const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453;
  return s - Math.floor(s);
}

/**
 * Crumple the body at `P` (car body frame), pushing in along `N` (unit, into the car) by up to `depth` over `radius`.
 * Each mesh gets its own copy of its geometry the first time (the original kept for a repair); nothing moves more than
 * `cap` from new in total. Returns how far the deepest vertex moved.
 */
export function crumple(parts: BodyPart[], P: THREE.Vector3, N: THREE.Vector3, depth: number, radius: number, cap = 0.35): number {
  const v = new THREE.Vector3(), o = new THREE.Vector3(), inv = new THREE.Matrix4();
  // a sideways buckle direction (perpendicular to the push) for the wrinkles
  const side = new THREE.Vector3().crossVectors(N, Math.abs(N.y) < 0.9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0)).normalize();
  let deepest = 0;
  for (const { mesh: m, toBody } of parts) {
    const g0 = m.geometry, pos0 = g0.attributes.position as THREE.BufferAttribute;
    if (!pos0) continue;
    // only meshes that reach the patch
    if (!g0.boundingSphere) g0.computeBoundingSphere();
    const bs = g0.boundingSphere!.clone().applyMatrix4(toBody);
    if (bs.center.distanceTo(P) > bs.radius + radius) continue;
    inv.copy(toBody).invert();
    let pos = pos0, orig: THREE.BufferAttribute | null = (m.userData.origGeo as THREE.BufferGeometry | undefined)?.attributes.position as THREE.BufferAttribute ?? null;
    const moved = new Uint8Array(pos0.count);
    let any = false;
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i).applyMatrix4(toBody);
      const d = v.distanceTo(P);
      if (d >= radius) continue;
      const f = (1 - d / radius) ** 2;
      const h = hash3(Math.round(v.x * 18), Math.round(v.y * 18), Math.round(v.z * 18));
      const k = depth * f * (0.7 + 0.6 * h);
      if (k < 1e-4) continue;
      if (!any) {
        any = true;
        if (!m.userData.ownGeo) { m.userData.origGeo = g0; m.geometry = g0.clone(); m.userData.ownGeo = true; orig = pos0; }
        pos = m.geometry.attributes.position as THREE.BufferAttribute;
        v.fromBufferAttribute(pos, i).applyMatrix4(toBody);
      }
      v.addScaledVector(N, k).addScaledVector(side, (h - 0.5) * 0.35 * k);
      // the cap: never more than `cap` from new
      if (orig) {
        o.fromBufferAttribute(orig, i).applyMatrix4(toBody);
        const off = v.clone().sub(o), len = off.length();
        if (len > cap) v.copy(o).addScaledVector(off, cap / len);
        deepest = Math.max(deepest, Math.min(len, cap));
      }
      v.applyMatrix4(inv);
      pos.setXYZ(i, v.x, v.y, v.z);
      moved[i] = 1;
    }
    if (any) {
      pos.needsUpdate = true;
      smoothNormals(m.geometry, moved);
      m.geometry.computeBoundingSphere(); m.geometry.computeBoundingBox();
    }
  }
  return deepest;
}

/** Normals re-made from the faces for the vertices that moved, welded by position across the model's seams (a plain
 *  recompute leaves a hard line on every UV seam of the gloss paint). */
export function smoothNormals(g: THREE.BufferGeometry, moved: Uint8Array) {
  const pos = g.attributes.position, nrm = g.attributes.normal as THREE.BufferAttribute | undefined;
  if (!nrm) return;
  const n = pos.count, idx = g.index, triN = (idx ? idx.count : n) / 3, at = (j: number) => idx ? idx.getX(j) : j;
  const slot = new Map<string, number>(), id = new Int32Array(n);
  for (let i = 0; i < n; i++) { const k = key(pos.getX(i), pos.getY(i), pos.getZ(i)); let s = slot.get(k); if (s === undefined) slot.set(k, s = slot.size); id[i] = s; }
  const acc = new Float32Array(slot.size * 3);
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), e1 = new THREE.Vector3(), e2 = new THREE.Vector3();
  for (let t = 0; t < triN; t++) {
    const i0 = at(3 * t), i1 = at(3 * t + 1), i2 = at(3 * t + 2);
    if (!moved[i0] && !moved[i1] && !moved[i2]) continue;
    a.fromBufferAttribute(pos, i0); b.fromBufferAttribute(pos, i1); c.fromBufferAttribute(pos, i2);
    e1.subVectors(b, a); e2.subVectors(c, a); e1.cross(e2);   // area-weighted face normal
    for (const i of [i0, i1, i2]) { const s = id[i] * 3; acc[s] += e1.x; acc[s + 1] += e1.y; acc[s + 2] += e1.z; }
  }
  for (let i = 0; i < n; i++) {
    if (!moved[i]) continue;
    const s = id[i] * 3; a.set(acc[s], acc[s + 1], acc[s + 2]);
    if (a.lengthSq() < 1e-20) continue;
    a.normalize();
    // keep the side the model's own normal faces (some of its panels are wound the other way)
    if (a.x * nrm.getX(i) + a.y * nrm.getY(i) + a.z * nrm.getZ(i) < 0) a.negate();
    nrm.setXYZ(i, a.x, a.y, a.z);
  }
  nrm.needsUpdate = true;
}
