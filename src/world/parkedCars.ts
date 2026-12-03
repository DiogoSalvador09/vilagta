// Parked cars along the kerbs and in the mapped car parks: the Kenney car models (already used by the player car and
// traffic, so the .glb files come from the browser cache), flattened to low-detail vertex-coloured meshes and drawn
// together in ONE BatchedMesh (one draw call, plus its shadow pass). The body paint comes per instance from a
// realistic Portuguese street palette (lots of white, silver, grey and black). Static: each car gets a fixed box
// collider so you can't drive through it, nothing more.
import * as THREE from 'three';
import type RAPIER from '@dimforge/rapier3d-compat';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Physics } from '../sim/physics';
import { hash01 } from './data';
import { LAMP_GLSL, bindNight } from './lighting';

export interface ParkSlot { x: number; y: number; z: number; yaw: number }

/** Model, target size (width, height, length) in metres, how common. */
const MODELS: [string, number, number, number, number][] = [
  ['sedan', 1.8, 1.45, 4.5, 4],
  ['hatchback-sports', 1.75, 1.42, 4.05, 4],
  ['suv', 1.88, 1.68, 4.55, 2],
  ['sedan-sports', 1.8, 1.38, 4.6, 1],
  ['van', 1.95, 1.95, 4.9, 1],
];
/** Paint mix of a Portuguese street: mostly white / silver / grey / black, some blue and red, the odd beige or green. */
const PALETTE: [string, number][] = [
  ['#ecebe7', 14], ['#f6f6f3', 6], ['#b9bcc0', 10], ['#9a9ea3', 6], ['#6c7075', 8], ['#44474c', 6], ['#141517', 11],
  ['#1c2a48', 5], ['#33507a', 3], ['#8e1d1b', 4], ['#b7342b', 2], ['#5b4a3a', 2], ['#cbbb9b', 2], ['#2c473a', 2], ['#6e1f2c', 1],
];

function pick<T>(list: [T, number][] | [T, ...unknown[]][], wIdx: number, r: number): T {
  let tot = 0; for (const e of list) tot += e[wIdx] as number;
  let a = r * tot;
  for (const e of list) { a -= e[wIdx] as number; if (a <= 0) return e[0]; }
  return list[list.length - 1][0];
}

/** One car model: meshes merged, colormap sampled into vertex colours, paint vertices flagged (aPaint = 1). */
function flatten(scene: THREE.Object3D, w: number, h: number, l: number): THREE.BufferGeometry | null {
  scene.updateMatrixWorld(true);
  const parts: { g: THREE.BufferGeometry; body: boolean; map: THREE.Texture | null }[] = [];
  scene.traverse((o) => {
    const m = o as THREE.Mesh; if (!m.isMesh) return;
    const g = (m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone()).applyMatrix4(m.matrixWorld);
    parts.push({ g, body: !/wheel/i.test(m.name), map: ((m.material as THREE.MeshStandardMaterial).map ?? null) });
  });
  if (!parts.length) return null;
  const img = parts[0].map?.image as CanvasImageSource & { width: number; height: number } | undefined;
  let px: Uint8ClampedArray | null = null, W = 1, H = 1;
  if (img && img.width) {
    W = img.width; H = img.height;
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const cx = cv.getContext('2d', { willReadFrequently: true })!; cx.drawImage(img, 0, 0);
    px = cx.getImageData(0, 0, W, H).data;
  }
  const sample = (u: number, v: number): [number, number, number] => {
    if (!px) return [200, 200, 200];
    const x = Math.min(W - 1, Math.max(0, Math.floor((u - Math.floor(u)) * W))), y = Math.min(H - 1, Math.max(0, Math.floor((v - Math.floor(v)) * H)));
    const o = (y * W + x) * 4; return [px[o], px[o + 1], px[o + 2]];
  };
  // Body paint = the most common bright texel on the body (glass, tyres and trim are dark or rare).
  const hist = new Map<number, number>();
  const keys: number[][] = [];
  for (const p of parts) {
    const uv = p.g.attributes.uv, n = p.g.attributes.position.count, ks: number[] = [];
    for (let i = 0; i < n; i++) {
      const [r, g, b] = uv ? sample(uv.getX(i), uv.getY(i)) : [200, 200, 200];
      const k = (r << 16) | (g << 8) | b; ks.push(k);
      // Kenney bodies are saturated colours; glass (pale blue-grey), tyres and trim are not.
      const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
      const lum = 0.3 * r + 0.59 * g + 0.11 * b;
      if (p.body && mx > 60 && (mx - mn) / mx > 0.3 && lum < 175 && !(b > r && b > g && lum > 120)) hist.set(k, (hist.get(k) ?? 0) + 1);
    }
    keys.push(ks);
  }
  let paintKey = -1, best = 0; for (const [k, c] of hist) if (c > best) { best = c; paintKey = k; }
  const geos: THREE.BufferGeometry[] = [];
  const c = new THREE.Color(), hsl = { h: 0, s: 0, l: 0 }, ph = { h: 0, s: 0, l: 0 };
  new THREE.Color().setRGB(((paintKey >> 16) & 255) / 255, ((paintKey >> 8) & 255) / 255, (paintKey & 255) / 255).getHSL(ph);
  /** Same hue family as the paint (the body is drawn in several shades of it): its shade relative to the paint. */
  const shadeOf = (k: number) => {
    if (paintKey < 0) return 0;
    new THREE.Color().setRGB(((k >> 16) & 255) / 255, ((k >> 8) & 255) / 255, (k & 255) / 255).getHSL(hsl);
    const dh = Math.min(Math.abs(hsl.h - ph.h), 1 - Math.abs(hsl.h - ph.h));
    return dh < 0.045 && hsl.s > 0.25 ? Math.min(1.25, Math.max(0.55, hsl.l / Math.max(0.05, ph.l))) : 0;
  };
  parts.forEach((p, pi) => {
    const n = p.g.attributes.position.count, col = new Float32Array(n * 3), paint = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const k = keys[pi][i];
      const sh = p.body ? shadeOf(k) : 0;
      if (sh) { col[i * 3] = col[i * 3 + 1] = col[i * 3 + 2] = sh * sh; paint[i] = 1; continue; }
      c.setRGB(((k >> 16) & 255) / 255, ((k >> 8) & 255) / 255, (k & 255) / 255, THREE.SRGBColorSpace);
      col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', p.g.attributes.position);
    if (p.g.attributes.normal) g.setAttribute('normal', p.g.attributes.normal); else g.computeVertexNormals();
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.setAttribute('aPaint', new THREE.BufferAttribute(paint, 1));
    geos.push(g);
  });
  const g = mergeGeometries(geos, false)!;
  // Normalise: bottom at y = 0, centred, length along +z at the real size of the car.
  g.computeBoundingBox();
  const bb = g.boundingBox!, sz = bb.getSize(new THREE.Vector3()), ctr = bb.getCenter(new THREE.Vector3());
  const along = sz.z >= sz.x;
  g.translate(-ctr.x, -bb.min.y, -ctr.z);
  if (!along) g.rotateY(Math.PI / 2);
  const s2 = new THREE.Vector3(along ? sz.x : sz.z, sz.y, along ? sz.z : sz.x);
  g.scale(w / s2.x, h / s2.y, l / s2.z);
  g.computeBoundingSphere(); g.computeBoundingBox();
  return g;
}

function carMaterial() {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0.15 });
  m.onBeforeCompile = (s) => {
    bindNight(s);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aPaint; varying vec3 vPw; varying float vPaint;')
      .replace('#include <color_vertex>', `vColor = vec4(1.0);
#ifdef USE_COLOR
vColor.rgb *= color;
#endif
#ifdef USE_BATCHING_COLOR
vColor.rgb = mix(vColor.rgb, vColor.rgb * getBatchingColor( getIndirectIndex( gl_DrawID ) ).rgb, aPaint);
#endif
vPaint = aPaint;`)
      .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\n{ vec4 pw = vec4(transformed, 1.0);\n#ifdef USE_BATCHING\n pw = batchingMatrix * pw;\n#endif\n vPw = (modelMatrix * pw).xyz; }');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>\n${LAMP_GLSL}\nvarying vec3 vPw; varying float vPaint;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(0.7, 0.3, vPaint);')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += lampLight(vPw) * diffuseColor.rgb;');
  };
  m.customProgramCacheKey = () => 'vila-parked-car';
  return m;
}

export async function buildParkedCars(slots: ParkSlot[], group: THREE.Group, phys?: Physics, range = 190) {
  if (!slots.length) return null;
  const loader = new GLTFLoader();
  const loaded = await Promise.all(MODELS.map(async ([name, w, h, l]) => {
    try { return flatten((await loader.loadAsync(`/assets/cars/${name}.glb`)).scene, w, h, l); } catch (e) { console.warn('parked car', name, e); return null; }
  }));
  const ok = MODELS.map((m, i) => [m, loaded[i]] as const).filter(([, g]) => g);
  if (!ok.length) return null;
  let verts = 0; for (const [, g] of ok) verts += g!.attributes.position.count;
  const mesh = new THREE.BatchedMesh(slots.length, verts, 0, carMaterial());
  mesh.name = 'parkedCars';
  mesh.castShadow = true; mesh.receiveShadow = true;
  const ids = ok.map(([, g]) => mesh.addGeometry(g!));
  const weights = ok.map(([m], i) => [i, m[4]] as [number, number]);
  const q = new THREE.Quaternion(), mat = new THREE.Matrix4(), one = new THREE.Vector3(1, 1, 1), col = new THREE.Color();
  const inst: { id: number; x: number; z: number }[] = [];
  slots.forEach((s, i) => {
    const mi = pick(weights, 1, hash01(i * 7919 + 13));
    const [m] = ok[mi];
    const id = mesh.addInstance(ids[mi]);
    q.setFromAxisAngle(THREE.Object3D.DEFAULT_UP, s.yaw);
    mesh.setMatrixAt(id, mat.compose(new THREE.Vector3(s.x, s.y, s.z), q, one));
    mesh.setColorAt(id, col.set(pick(PALETTE, 1, hash01(i * 104729 + 7))));
    inst.push({ id, x: s.x, z: s.z });
    if (phys) {
      const hy = m[2] * 0.42;
      phys.world.createCollider(phys.R.ColliderDesc.cuboid(m[1] / 2 - 0.04, hy, m[3] / 2 - 0.08).setTranslation(s.x, s.y + hy + 0.08, s.z).setRotation({ x: q.x, y: q.y, z: q.z, w: q.w })) as RAPIER.Collider;
    }
  });
  group.add(mesh);
  const r2 = range * range;
  const update = (cx: number, cz: number) => {
    for (const p of inst) { const dx = p.x - cx, dz = p.z - cz; mesh.setVisibleAt(p.id, dx * dx + dz * dz < r2); }
  };
  update(1e9, 1e9);
  return { mesh, update, count: inst.length };
}
