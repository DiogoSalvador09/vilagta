// Lived-in clutter on the real buildings: wall AC units on upper floors, striped awnings over shops,
// satellite dishes and solar water heaters on flat terraces. All instanced (a few draw calls).
import * as THREE from 'three';
import { FOOD_WALLS } from './landmarks/foodData';
import { hash01, type Building, type World } from './data';
import type { Terrain } from './ground';
import { PLAIN_FRONTS } from './landmarks/esplanadasFacades';

function pip(x: number, z: number, p: Float32Array): boolean {
  let inside = false;
  for (let i = 0, j = p.length / 2 - 1; i < p.length / 2; j = i++) {
    const xi = p[i * 2], zi = p[i * 2 + 1], xj = p[j * 2], zj = p[j * 2 + 1];
    if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) inside = !inside;
  }
  return inside;
}

export async function buildClutter(world: World, terrain: Terrain): Promise<THREE.Group> {
  const group = new THREE.Group();
  group.name = 'clutter';
  let heights: Record<string, [number, number]> = {}, roofs: Record<string, { k: string }> = {};
  try { heights = await (await fetch('/world/heights.json')).json(); roofs = await (await fetch('/world/roofs.json')).json(); } catch { /* optional */ }

  // Spatial grid to skip walls that touch a neighbour (party walls).
  const C = 40, grid = new Map<string, Building[]>();
  for (const b of world.buildings) {
    const k = `${Math.floor(b.pts[0] / C)},${Math.floor(b.pts[1] / C)}`;
    let a = grid.get(k); if (!a) grid.set(k, (a = [])); a.push(b);
  }
  const blocked = (self: number, x: number, z: number) => {
    const gx = Math.floor(x / C), gz = Math.floor(z / C);
    for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++)
      for (const o of grid.get(`${gx + dx},${gz + dz}`) ?? []) if (o.id !== self && pip(x, z, o.pts)) return true;
    return false;
  };
  const shopNear = new Set<number>();
  for (const s of world.shops) {
    let best: Building | null = null, bd = 14;
    for (const b of grid.get(`${Math.floor(s.x / C)},${Math.floor(s.z / C)}`) ?? []) {
      const d = Math.hypot(b.pts[0] - s.x, b.pts[1] - s.z);
      if (d < bd) { bd = d; best = b; }
    }
    if (best) shopNear.add(best.id);
  }

  const ac: THREE.Matrix4[] = [], awn: { m: THREE.Matrix4; c: THREE.Color }[] = [], dish: THREE.Matrix4[] = [], solar: THREE.Matrix4[] = [];
  const AWNING = ['#2f5e8e', '#b03a2e', '#2e7d4f', '#d8a23e', '#6b4f8a', '#1f1f1f'].map((c) => new THREE.Color(c));
  const play = world.play;
  const tmp = new THREE.Object3D();

  for (const b of world.buildings) {
    const n = b.pts.length / 2;
    if (n < 3 || b.landmark || b.shell) continue;
    const x0 = b.pts[0], z0 = b.pts[1];
    if (x0 < play.minx || x0 > play.maxx || z0 < play.minz || z0 > play.maxz) continue;
    if (b.type === 'carport' || b.type === 'tomb' || b.type === 'storage_tank' || b.type === 'wall') continue;
    const h = heights[b.id]?.[0] ?? b.heights?.[0] ?? b.height;
    const ground = terrain.heightAt(x0, z0);
    let a2 = 0;
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; a2 += b.pts[i * 2] * b.pts[j * 2 + 1] - b.pts[j * 2] * b.pts[i * 2 + 1]; }
    const sgn = a2 > 0 ? 1 : -1;
    const shop = shopNear.has(b.id);
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      const ax = b.pts[i * 2], az = b.pts[i * 2 + 1], bx = b.pts[j * 2], bz = b.pts[j * 2 + 1];
      const len = Math.hypot(bx - ax, bz - az);
      if (len < 4) continue;
      const tx = (bx - ax) / len, tz = (bz - az) / len, nx = tz * sgn, nz = -tx * sgn;
      const mx = (ax + bx) / 2, mz = (az + bz) / 2;
      if (blocked(b.id, mx + nx * 0.8, mz + nz * 0.8)) continue;
      const yaw = Math.atan2(nx, nz);
      const seed = hash01(b.id * 31 + i);
      // AC units: on upper floors of taller buildings, a couple per wall.
      if (h > 5.5) {
        const count = Math.floor(seed * 3);
        for (let k = 0; k < count; k++) {
          const u = 1 + hash01(b.id + i * 7 + k * 13) * (len - 2);
          const floor = 1 + Math.floor(hash01(b.id * 3 + k) * Math.max(1, Math.floor((h - 3.4) / 3.1)));
          // floors counted from the ground at this spot, not the building's first corner (a slope put units on the fascias)
          const gl = terrain.heightAt(ax + tx * u + nx * 0.3, az + tz * u + nz * 0.3);
          const y = gl + 3.4 + (floor - 1) * 3.1 + 0.4;
          if (y > ground + h - 0.8 || y < gl + 3.6) continue;
          if ((shop || FOOD_WALLS.has(b.id + ':' + i)) && floor === 1) continue;   // first floor over a shopfront: that's where the fascia is
          tmp.position.set(ax + tx * u + nx * 0.22, y, az + tz * u + nz * 0.22);
          tmp.rotation.set(0, yaw, 0); tmp.scale.set(1, 1, 1); tmp.updateMatrix();
          ac.push(tmp.matrix.clone());
        }
      }
      // Awnings over shopfronts (fold-out, striped), roughly every 3 m along the front.
      if (shop && seed < 0.7 && !PLAIN_FRONTS.has(b.id) && !FOOD_WALLS.has(b.id + ':' + i)) {   // food fronts bring their own (landmarks/food.ts)
        const c = AWNING[Math.floor(hash01(b.id * 5) * AWNING.length)];
        for (let u = 1.6; u < len - 1.2; u += 3.1) {
          // on the ground under it (the building's first corner can stand a storey higher on a slope)
          const wx = ax + tx * u, wz = az + tz * u;
          tmp.position.set(wx + nx * 0.6, terrain.heightAt(wx + nx * 0.3, wz + nz * 0.3) + 2.95, wz + nz * 0.6);
          tmp.rotation.set(0, yaw, 0); tmp.scale.set(1, 1, 1); tmp.updateMatrix();
          awn.push({ m: tmp.matrix.clone(), c });
        }
      }
    }
    // Roof kit on flat terraces: satellite dish, solar water heater.
    if ((roofs[b.id] ?? b.roof)?.k === 'flat' && h > 2.5) {
      let cx = 0, cz = 0; for (let i = 0; i < n; i++) { cx += b.pts[i * 2]; cz += b.pts[i * 2 + 1]; } cx /= n; cz /= n;
      const s = hash01(b.id * 17);
      const px = cx + (b.pts[0] - cx) * 0.45, pz = cz + (b.pts[1] - cz) * 0.45;
      if (s < 0.45 && pip(px, pz, b.pts)) { tmp.position.set(px, ground + h + 0.05, pz); tmp.rotation.set(0, s * 20, 0); tmp.updateMatrix(); dish.push(tmp.matrix.clone()); }
      const qx = cx + (b.pts[2] - cx) * 0.4, qz = cz + (b.pts[3] - cz) * 0.4;
      if (s > 0.35 && s < 0.8 && pip(qx, qz, b.pts)) { tmp.position.set(qx, ground + h + 0.05, qz); tmp.rotation.set(0, Math.PI, 0); tmp.updateMatrix(); solar.push(tmp.matrix.clone()); }
    }
  }

  const inst = (geo: THREE.BufferGeometry, mat: THREE.Material, ms: THREE.Matrix4[]) => {
    const m = new THREE.InstancedMesh(geo, mat, Math.max(1, ms.length));
    ms.forEach((x, i) => m.setMatrixAt(i, x));
    m.count = ms.length; m.castShadow = true; m.receiveShadow = true;
    group.add(m);
    return m;
  };
  // AC unit: box with a dark fan grille on the front.
  const acGeo = new THREE.BoxGeometry(0.85, 0.58, 0.32);
  inst(acGeo, new THREE.MeshStandardMaterial({ color: '#d9d9d4', roughness: 0.6, metalness: 0.2 }), ac);
  const grille = new THREE.CircleGeometry(0.2, 16); grille.translate(0.12, 0, 0.165);
  inst(grille, new THREE.MeshStandardMaterial({ color: '#3a3d40', roughness: 0.8 }), ac);
  // Awning: sloped striped canvas (stripes drawn in the shader from world position).
  const awnGeo = new THREE.PlaneGeometry(2.9, 1.25, 1, 1); awnGeo.rotateX(-Math.PI / 2 + 0.42); awnGeo.translate(0, -0.25, 0.55);
  const awnMat = new THREE.MeshStandardMaterial({ roughness: 0.85, side: THREE.DoubleSide });
  awnMat.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vAU;').replace('#include <uv_vertex>', '#include <uv_vertex>\nvAU = uv;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vAU;')
      .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.95, 0.94, 0.9), step(0.5, fract(vAU.x * 7.0)));');
  };
  const am = inst(awnGeo, awnMat, awn.map((a) => a.m));
  awn.forEach((a, i) => am.setColorAt(i, a.c));
  if (am.instanceColor) am.instanceColor.needsUpdate = true;
  // Satellite dish: tilted dish on a short mast.
  const dishGeo = new THREE.SphereGeometry(0.45, 14, 6, 0, Math.PI * 2, 0, 0.6); dishGeo.rotateX(-1.1); dishGeo.translate(0, 0.9, 0);
  inst(dishGeo, new THREE.MeshStandardMaterial({ color: '#e9e9e6', roughness: 0.45, side: THREE.DoubleSide }), dish);
  const mast = new THREE.CylinderGeometry(0.03, 0.03, 0.9); mast.translate(0, 0.45, 0);
  inst(mast, new THREE.MeshStandardMaterial({ color: '#777', metalness: 0.6, roughness: 0.4 }), dish);
  // Solar water heater: tilted dark panel + white tank on top.
  const panel = new THREE.BoxGeometry(1.1, 0.06, 1.9); panel.rotateX(0.6); panel.translate(0, 0.65, 0);
  inst(panel, new THREE.MeshStandardMaterial({ color: '#1d2836', roughness: 0.15, metalness: 0.5 }), solar);
  const tank = new THREE.CylinderGeometry(0.28, 0.28, 1.3, 12); tank.rotateZ(Math.PI / 2); tank.translate(0, 1.32, -0.62);
  inst(tank, new THREE.MeshStandardMaterial({ color: '#e8e6df', roughness: 0.5 }), solar);
  console.info(`clutter: ${ac.length} AC, ${awn.length} awnings, ${dish.length} dishes, ${solar.length} solar`);
  return group;
}
