// Dry grass clumps on the west strip's verges and pinewood floor (8 Dec 2026, Diogo: "do the floor and surroundings
// also ... polyhaven"). Street View along the EN125 and Estrada da Mata: summer-dry grass on every verge and under the
// pines; the game drew flat photo. Where: public/world/oeste-verge.png (tools/bake-oeste-verges.mjs: a 1 m density
// grid from the 2023 photo and the class mask, roads / cycle tracks / buildings cut out). What: the five dry clumps of
// Poly Haven's "Grass Medium 01" (CC0), as two crossed cards each. Round the camera only: a jittered 0.8 m lattice in
// a 50 m disc, kept where the grid's density beats a hash, rebuilt when the camera has moved 5 m; clumps shrink into
// the ground over the last 14 m. Sway with the trees' wind.
import * as THREE from 'three';
import type { Terrain } from '../ground';
import { treeUniforms } from '../trees/materials';
import { hash3 } from './grass';

const R = 50, FADE = 14, STEP = 0.8, MOVE = 5, MAX = 16000;

interface Card { u0: number; v0: number; u1: number; v1: number; aspect: number }

export async function buildVerges(terrain: Terrain):
  Promise<{ group: THREE.Group; update(cam: THREE.Camera): void } | null> {
  let dens: Uint8ClampedArray, W: number, H: number, cards: Card[], tex: THREE.Texture, box: { minx: number; minz: number; maxx: number; maxz: number };
  try {
    const [img, meta, om] = await Promise.all([
      fetch('/world/oeste-verge.png').then((r) => r.blob()).then((b) => createImageBitmap(b)),
      fetch('/assets/vegetation/dry_grass_cards.json').then((r) => r.json() as Promise<{ cards: Card[] }>),
      fetch('/world/oeste.json').then((r) => r.json() as Promise<{ box: { minx: number; minz: number; maxx: number; maxz: number } }>),
    ]);
    box = om.box;
    W = img.width; H = img.height;
    const cv = new OffscreenCanvas(W, H), g = cv.getContext('2d', { willReadFrequently: true })!;
    g.drawImage(img, 0, 0); img.close();
    const rgba = g.getImageData(0, 0, W, H).data; dens = new Uint8ClampedArray(W * H);
    for (let i = 0; i < W * H; i++) dens[i] = rgba[i * 4];
    cards = meta.cards;
    tex = await new THREE.TextureLoader().loadAsync('/assets/vegetation/dry_grass_cards.webp');
  } catch (e) { console.warn('[verges] no ground cover', e); return null; }
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const sx = W / (box.maxx - box.minx), sz = H / (box.maxz - box.minz);
  const densAt = (x: number, z: number) => { const i = Math.floor((x - box.minx) * sx), j = Math.floor((z - box.minz) * sz); return i < 0 || j < 0 || i >= W || j >= H ? 0 : dens[j * W + i] / 255; };

  const mat = new THREE.MeshStandardMaterial({ map: tex, alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.95, metalness: 0 });
  mat.onBeforeCompile = (s) => {
    s.uniforms.uTime = treeUniforms.uTime; s.uniforms.uWind = treeUniforms.uWind;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime; uniform vec4 uWind;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
      // sway: the card's top moves with the wind, the root stays (uv.y 0 at the top of the atlas cell = position.y high)
      vec4 wp0 = instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
      float k = clamp(position.y, 0.0, 1.0);
      float ph = uTime * 1.7 + dot(wp0.xz, vec2(0.31, 0.27));
      transformed.x += (sin(ph) * 0.06 + sin(ph * 2.3) * 0.025) * uWind.z * k * k;
      transformed.z += cos(ph * 0.9) * 0.04 * uWind.z * k * k;`)
      // lit like the ground under it (cards facing every way shade wrong): normal straight up
      .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nobjectNormal = vec3(0.0, 1.0, 0.0);');
  };
  // one instanced mesh per clump: two crossed unit cards (1 m tall, aspect wide), root at y 0
  const group = new THREE.Group(); group.name = 'verges';
  const meshes = cards.map((c) => {
    const g = new THREE.BufferGeometry(), pos: number[] = [], uv: number[] = [], idx: number[] = [];
    for (let q = 0; q < 2; q++) {
      const a = q * Math.PI / 2, dx = Math.cos(a) * c.aspect / 2, dz = Math.sin(a) * c.aspect / 2, b = q * 4;
      pos.push(-dx, 0, -dz, dx, 0, dz, dx, 1, dz, -dx, 1, -dz);
      uv.push(c.u0, 1 - c.v1, c.u1, 1 - c.v1, c.u1, 1 - c.v0, c.u0, 1 - c.v0);
      idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
    }
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(new Array(16).fill(0).map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); g.setIndex(idx);
    const m = new THREE.InstancedMesh(g, mat, Math.ceil(MAX / cards.length) + 64);
    m.count = 0; m.frustumCulled = false; m.receiveShadow = true; m.castShadow = false;
    group.add(m); return m;
  });
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), S = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
  let lx = 1e9, lz = 1e9;
  const rebuild = (cx: number, cz: number) => {
    for (const m of meshes) m.count = 0;
    const i0 = Math.floor((cx - R) / STEP), i1 = Math.ceil((cx + R) / STEP), j0 = Math.floor((cz - R) / STEP), j1 = Math.ceil((cz + R) / STEP);
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const x = (i + 0.15 + hash3(i, j, 31) * 0.7) * STEP, z = (j + 0.15 + hash3(i, j, 32) * 0.7) * STEP;
      const d = Math.hypot(x - cx, z - cz); if (d > R) continue;
      const den = densAt(x, z); if (den <= 0 || hash3(i, j, 33) > den) continue;
      const k = Math.floor(hash3(i, j, 34) * meshes.length), m = meshes[k];
      if (m.count >= m.instanceMatrix.count) continue;
      // 0.3-0.65 m tall; shrinks into the ground over the last FADE m
      const h = (0.38 + 0.4 * hash3(i, j, 35)) * Math.min(1, (R - d) / FADE);
      if (h < 0.04) continue;
      V.set(x, terrain.heightAt(x, z) - 0.03, z); Q.setFromAxisAngle(UP, hash3(i, j, 36) * Math.PI); S.set(h * (0.85 + 0.3 * hash3(i, j, 37)), h, h);
      m.setMatrixAt(m.count++, M.compose(V, Q, S));
    }
    for (const m of meshes) m.instanceMatrix.needsUpdate = true;
  };
  return {
    group,
    update(cam) {
      const p = cam.position;
      // only inside the west box, and not from high above (aerial cameras, the map)
      const inside = p.x > box.minx - R && p.x < box.maxx + R && p.z > box.minz - R && p.z < box.maxz + R && p.y < terrain.heightAt(p.x, p.z) + 60;
      group.visible = inside; if (!inside) return;
      if (Math.hypot(p.x - lx, p.z - lz) < MOVE) return;
      lx = p.x; lz = p.z; rebuild(p.x, p.z);
    },
  };
}
