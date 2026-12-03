// Parked cars along the kerbs and in the mapped car parks: static instanced copies of the game's own procedural
// hatchback (the same body shell, body material, wheels and mirrors as the player car and the traffic fleet,
// src/sim/carModel.ts + src/sim/car/fleet.ts), so they match the realistic town. Wheels and mirrors are baked in
// place into one geometry each (static cars). Paint is per instance (instanceColor on the body only), from a
// realistic Portuguese street palette.
//
// Six InstancedMeshes for every parked car in town: body (hi / lo detail), tyres, alloys, wheel internals, mirrors.
// Within 60 m a car gets the fine shell, alloys, internals and mirrors; 60-190 m the coarse shell and tyres only;
// beyond 190 m nothing. Cars are bucketed into 100 m chunks and only chunks in the camera frustum are written to
// the GPU buffers (rebuilt only when the visible chunk set changes or the camera moves a few metres).
// Static: each car has a fixed box collider so you can't drive through it.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Physics } from '../sim/physics';
import { buildBodyGeometry, mirrorParts, BODY_LO } from '../sim/carModel';
import { makeBodyMaterial } from '../sim/car/bodyMaterial';
import { wheelPartsLite } from '../sim/car/wheel';
import { hash01 } from './data';

export interface ParkSlot { x: number; y: number; z: number; yaw: number }

/** Paint mix of a Portuguese street: mostly white / silver / grey / black, some blue and red, the odd beige or green. */
const PALETTE: [string, number][] = [
  ['#ecebe7', 14], ['#f6f6f3', 6], ['#b9bcc0', 10], ['#9a9ea3', 6], ['#6c7075', 8], ['#44474c', 6], ['#141517', 11],
  ['#1c2a48', 5], ['#33507a', 3], ['#8e1d1b', 4], ['#b7342b', 2], ['#5b4a3a', 2], ['#cbbb9b', 2], ['#2c473a', 2], ['#6e1f2c', 1],
];
function paint(r: number) {
  let tot = 0; for (const e of PALETTE) tot += e[1];
  let a = r * tot;
  for (const e of PALETTE) { a -= e[1]; if (a <= 0) return e[0]; }
  return PALETTE[0][0];
}

/** Same wheel placement as the traffic fleet (fleet.ts). */
const WHEEL_X = 0.776, WHEEL_Y = 0.34, WHEEL_Z = 1.3;
const NEAR = 30, CHUNK = 100;
/** Far shell grid step: much coarser than the traffic's BODY_LO (static, seen from 45 m+). */
const BODY_FAR = 0.14;

/** Four copies of a wheel part baked at the wheel positions (right side turned round instead of mirrored). */
function fourWheels(g: THREE.BufferGeometry) {
  const parts: THREE.BufferGeometry[] = [];
  const base = g.index ? g.toNonIndexed() : g.clone();
  for (const k of Object.keys(base.attributes)) if (k !== 'position' && k !== 'normal') base.deleteAttribute(k);
  for (const [side, front] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) {
    const c = base.clone();
    if (side < 0) c.rotateY(Math.PI);
    c.translate(side * WHEEL_X, WHEEL_Y, front * WHEEL_Z);
    parts.push(c);
  }
  return mergeGeometries(parts)!;
}

export function buildParkedCars(slots: ParkSlot[], group: THREE.Group, phys?: Physics, range = 110) {
  if (!slots.length) return null;
  const n = slots.length;
  const meshes: THREE.InstancedMesh[] = [];
  const mk = (g: THREE.BufferGeometry, mat: THREE.Material, name: string, shadow: boolean) => {
    const m = new THREE.InstancedMesh(g, mat, n);
    m.name = name; m.count = 0; m.frustumCulled = false;
    m.castShadow = shadow; m.receiveShadow = true;
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    group.add(m); meshes.push(m);
    return m;
  };
  // Body shells: the player car's zoned body material (glass, lights, trim from the shell's zones), white base
  // tinted per instance. aBrake = 0 (parked: lights off).
  const body = (h: number, name: string) => {
    const g = buildBodyGeometry(h).clone();
    g.setAttribute('aBrake', new THREE.InstancedBufferAttribute(new Float32Array(n), 1));
    const { mat } = makeBodyMaterial(new THREE.Color(1, 1, 1), true);
    const m = mk(g, mat, name, true);
    m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3);
    m.instanceColor.setUsage(THREE.DynamicDrawUsage);
    return m;
  };
  const bodyHi = body(BODY_LO, 'parked-body-hi'), bodyLo = body(BODY_FAR, 'parked-body-lo');
  bodyLo.castShadow = false;   // far cars: no shadow pass
  const w = wheelPartsLite();
  const tyres = mk(fourWheels(w.tyre), w.rubber, 'parked-tyres', true);
  // far: four plain 10-sided tyres
  const farTyre = new THREE.CylinderGeometry(0.33, 0.33, 0.21, 10); farTyre.rotateZ(Math.PI / 2);
  const tyresFar = mk(fourWheels(farTyre), w.rubber, 'parked-tyres-far', false);
  const rims = mk(fourWheels(w.alloy), w.alloyMat, 'parked-alloys', false);
  const darks = mk(fourWheels(w.dark), w.darkMat, 'parked-wheel-dark', false);
  const mp = mirrorParts();
  const mirrorGeo = mergeGeometries(mp.matrices.map((m) => { const g = mp.housing.clone(); for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k); return g.applyMatrix4(m); }))!;
  const mirrors = mk(mirrorGeo, new THREE.MeshPhysicalMaterial({ color: 0x0a0a0b, metalness: 0, roughness: 0.15, clearcoat: 1, clearcoatRoughness: 0.04 }), 'parked-mirrors', false);

  // Per car: matrix, colour; chunks.
  const mats = new Float32Array(n * 16), cols = new Float32Array(n * 3), xz = new Float32Array(n * 2);
  const q = new THREE.Quaternion(), m4 = new THREE.Matrix4(), one = new THREE.Vector3(1, 1, 1), col = new THREE.Color();
  const chunks = new Map<number, { box: THREE.Box3; ids: number[] }>();
  slots.forEach((s, i) => {
    q.setFromAxisAngle(THREE.Object3D.DEFAULT_UP, s.yaw);
    m4.compose(new THREE.Vector3(s.x, s.y, s.z), q, one).toArray(mats, i * 16);
    col.set(paint(hash01(i * 104729 + 7))); cols[i * 3] = col.r; cols[i * 3 + 1] = col.g; cols[i * 3 + 2] = col.b;
    xz[i * 2] = s.x; xz[i * 2 + 1] = s.z;
    const k = Math.floor(s.x / CHUNK) * 4096 + Math.floor(s.z / CHUNK);
    let c = chunks.get(k);
    if (!c) chunks.set(k, (c = { box: new THREE.Box3(), ids: [] }));
    c.ids.push(i);
    c.box.expandByPoint(new THREE.Vector3(s.x - 2.5, s.y - 0.5, s.z - 2.5)).expandByPoint(new THREE.Vector3(s.x + 2.5, s.y + 2, s.z + 2.5));
    if (phys) phys.world.createCollider(phys.R.ColliderDesc.cuboid(0.9, 0.62, 2.05).setTranslation(s.x, s.y + 0.72, s.z).setRotation({ x: q.x, y: q.y, z: q.z, w: q.w }));
  });
  const chunkList = [...chunks.values()];

  const frustum = new THREE.Frustum(), pv = new THREE.Matrix4();
  let lastKey = '', lx = Infinity, lz = Infinity;
  const r2 = range * range, n2 = NEAR * NEAR;
  const copy = (m: THREE.InstancedMesh, k: number, i: number) => { (m.instanceMatrix.array as Float32Array).set(mats.subarray(i * 16, i * 16 + 16), k * 16); };
  const update = (cx: number, cz: number, camera?: THREE.Camera) => {
    // which chunks are in range and on screen
    let key = '';
    const vis: number[] = [];
    if (camera) { camera.updateMatrixWorld(); pv.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); frustum.setFromProjectionMatrix(pv); }
    chunkList.forEach((c, ci) => {
      const b = c.box;
      const dx = Math.max(b.min.x - cx, 0, cx - b.max.x), dz = Math.max(b.min.z - cz, 0, cz - b.max.z);
      if (dx * dx + dz * dz > r2) return;
      if (camera && !frustum.intersectsBox(b)) return;
      vis.push(ci); key += ci + ',';
    });
    if (key === lastKey && Math.hypot(cx - lx, cz - lz) < 5) return;
    lastKey = key; lx = cx; lz = cz;
    let nh = 0, nl = 0;
    const ch = bodyHi.instanceColor!.array as Float32Array, cl = bodyLo.instanceColor!.array as Float32Array;
    for (const ci of vis) for (const i of chunkList[ci].ids) {
      const dx = xz[i * 2] - cx, dz = xz[i * 2 + 1] - cz, d2 = dx * dx + dz * dz;
      if (d2 > r2) continue;
      if (d2 < n2) {
        copy(bodyHi, nh, i); copy(tyres, nh, i); copy(rims, nh, i); copy(darks, nh, i); copy(mirrors, nh, i);
        ch.set(cols.subarray(i * 3, i * 3 + 3), nh * 3); nh++;
      } else {
        copy(bodyLo, nl, i); copy(tyresFar, nl, i); cl.set(cols.subarray(i * 3, i * 3 + 3), nl * 3); nl++;
      }
    }
    bodyHi.count = tyres.count = rims.count = darks.count = mirrors.count = nh; bodyLo.count = tyresFar.count = nl;
    for (const m of meshes) m.instanceMatrix.needsUpdate = true;
    bodyHi.instanceColor!.needsUpdate = true; bodyLo.instanceColor!.needsUpdate = true;
  };
  return { update, count: n };
}
