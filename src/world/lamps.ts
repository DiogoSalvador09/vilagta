// Street lamps + night lighting. Lamps are placed procedurally along the real streets (lamps/place.ts),
// drawn as instanced iron + glowing glass with two LODs, given camera-facing halos (one draw for the
// whole town), and paint the "lamp map" (lighting.ts contract) that ground/road/facade shaders sample
// for the pools of light. The few lamps nearest the camera also get real PointLights so cars and walls
// next to them are lit properly.
import * as THREE from 'three';
import type { World } from './data';
import type { Terrain } from './ground';
import { setLampMap, setLampMapNear, nightUniforms } from './lighting';
import { placeLamps, WALL, CLASSIC, MODERN, GLOBE, type LampKind, type LampSpot } from './lamps/place';
import { lampModels, IRON_COLOUR } from './lamps/models';
import { LampMapPainter } from './lamps/map';
import { buildHalos } from './lamps/halos';
import { Occluder } from './lamps/occlude';
import { lampFog } from './rain/shared';

export interface Lamps { group: THREE.Group; update(camera: THREE.Camera, night: number): void; prewarm(renderer: THREE.WebGLRenderer, x: number, z: number): void }

const HI_R = 95; // detailed model within this distance
const LO_R = 480; // simple model within this distance (beyond: halo only)
const N_POINT = 6;
const OCC_R = 170; // halos nearer than this are tested for occlusion by buildings
const NEAR_PX = 1536; // sharp lamp-map window: 1536 px at 0.4 m = 614 m, re-centred every ~120 m
const NEAR_MPP = 0.4;

/** `fit`: a last pass over the placed lamps before anything is built from them (main.ts: the wall lanterns onto the
 *  walls as built, world/wallSnap.ts). */
export function buildLamps(world: World, terrain: Terrain, fit?: (spots: LampSpot[]) => LampSpot[]): Lamps {
  const t0 = performance.now();
  const placed = placeLamps(world, terrain);
  const spots = fit ? fit(placed) : placed;
  // every lamp gets its post (out of the near box too: a glow alone floated; main.ts keeps only the towns' out there)
  const near = spots;
  const t1 = performance.now();
  const group = new THREE.Group();
  group.name = 'lamps';
  group.userData.spots = spots; // debug / tests
  group.userData.night = nightUniforms;

  // ---------- lamp map (GPU-painted cascades) ----------
  const painter = new LampMapPainter(spots, (x, z) => terrain.heightAt(x, z));
  const nb = terrain.box;
  const coarseMpp = 2;
  const coarse = LampMapPainter.target(Math.ceil((nb.maxx - nb.minx) / coarseMpp), Math.ceil((nb.maxz - nb.minz) / coarseMpp));
  setLampMap(coarse.texture, nb);
  const fine = LampMapPainter.target(NEAR_PX, NEAR_PX);
  const fineBox = { minx: 0, minz: 0, maxx: 0, maxz: 0 };
  let coarseDone = false, fineDirty = true;
  const want = new THREE.Vector2(), fineCentre = new THREE.Vector2(1e9, 1e9);
  // The painter needs the renderer: a degenerate, always-drawn mesh does the painting from its
  // onBeforeRender (drawn first, so the ground samples this frame's map).
  const hook = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 0, 0, 0, 0, 0, 0], 3)), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, depthTest: false }));
  hook.frustumCulled = false;
  hook.renderOrder = -1e6;
  hook.name = 'lamp-map-painter';
  let rendererRef: THREE.WebGLRenderer | null = null;
  // Only capture the renderer here: rendering inside another render corrupts its state (the map came
  // out empty). The painting itself happens in update(), between frames.
  hook.onBeforeRender = (renderer) => { rendererRef = renderer; };
  const paintMaps = (renderer: THREE.WebGLRenderer, force = false) => {
    if (!force && nightUniforms.uNight.value < 0.01) return;
    if (!coarseDone) { painter.paint(renderer, coarse, nb); coarseDone = true; }
    if (fineDirty) {
      const half = (NEAR_PX * NEAR_MPP) / 2;
      fineBox.minx = fineCentre.x - half; fineBox.maxx = fineCentre.x + half;
      fineBox.minz = fineCentre.y - half; fineBox.maxz = fineCentre.y + half;
      painter.paint(renderer, fine, fineBox);
      setLampMapNear(fine.texture, fineBox);
      fineDirty = false;
    }
  };
  group.add(hook);
  const t2 = performance.now();

  // ---------- models ----------
  const models = lampModels();
  const glowU = { uGlow: { value: 0 } };
  const glowMat = new THREE.MeshStandardMaterial({ color: '#3a3f44', roughness: 0.08, metalness: 0.15, emissive: 0xffffff });
  glowMat.onBeforeCompile = (s) => {
    s.uniforms.uGlow = glowU.uGlow;
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float glow; varying float vGlow;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvGlow = glow;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uGlow; varying float vGlow;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance = vColor.rgb * vGlow * uGlow;');
  };
  const ironMats: Record<number, THREE.MeshStandardMaterial> = {};
  for (const k of [WALL, CLASSIC, MODERN, GLOBE] as LampKind[]) {
    ironMats[k] = new THREE.MeshStandardMaterial({
      color: IRON_COLOUR[k], roughness: k === MODERN ? 0.42 : 0.5, metalness: k === MODERN ? 0.75 : 0.55,
    });
  }

  interface Bucket { iron: THREE.InstancedMesh; glow: THREE.InstancedMesh; n: number }
  const byKind: Record<number, LampSpot[]> = { [WALL]: [], [CLASSIC]: [], [MODERN]: [], [GLOBE]: [] };
  for (const l of near) if (!l.noModel) byKind[l.kind].push(l);
  const buckets: Record<string, Bucket> = {};
  const mkBucket = (k: LampKind, lod: 'hi' | 'lo') => {
    const cap = Math.max(1, byKind[k].length);
    const m = models[k];
    const iron = new THREE.InstancedMesh(lod === 'hi' ? m.iron : m.ironLo, ironMats[k], cap);
    const glow = new THREE.InstancedMesh(lod === 'hi' ? m.glow : m.glowLo, glowMat, cap);
    for (const im of [iron, glow]) {
      im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      im.frustumCulled = false;
      im.count = 0;
      group.add(im);
    }
    glow.setColorAt(0, new THREE.Color(1, 0.6, 0.3));
    glow.instanceColor!.setUsage(THREE.DynamicDrawUsage);
    iron.castShadow = lod === 'hi';
    iron.receiveShadow = true;
    iron.name = `lamps-${k}-${lod}-iron`;
    glow.name = `lamps-${k}-${lod}-glow`;
    buckets[`${k}${lod}`] = { iron, glow, n: 0 };
  };
  for (const k of [WALL, CLASSIC, MODERN, GLOBE] as LampKind[]) { mkBucket(k, 'hi'); mkBucket(k, 'lo'); }

  // Per-lamp world matrix + glow colour (normalised so the brightest channel is ~1).
  const mats = new Float32Array(near.length * 16);
  const cols = new Float32Array(near.length * 3);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
  near.forEach((l, i) => {
    q.setFromAxisAngle(up, l.yaw);
    m4.compose(new THREE.Vector3(l.x, l.y, l.z), q, new THREE.Vector3(l.scale, l.scale, l.scale));
    m4.toArray(mats, i * 16);
    const mx = Math.max(l.r, l.g, l.b);
    cols.set([l.r / mx, l.g / mx, l.b / mx], i * 3);
  });

  // ---------- halos ----------
  const halos = buildHalos(spots);
  group.add(halos.mesh);
  const occ = new Occluder(world, terrain);
  group.userData.occ = occ;
  group.userData.maps = { coarse, fine, fineBox };
  const visTarget = new Float32Array(spots.length).fill(1);
  const visArr = halos.vis.array as Float32Array;

  // ---------- point lights for the nearest lamps ----------
  const lights: THREE.PointLight[] = [];
  for (let i = 0; i < N_POINT; i++) {
    const pl = new THREE.PointLight(0xffc080, 0, 28, 2);
    pl.castShadow = false;
    lights.push(pl);
    group.add(pl);
  }

  const t3 = performance.now();
  const counts = { total: spots.length, near: near.length, wall: byKind[WALL].length, classic: byKind[CLASSIC].length, modern: byKind[MODERN].length };
  console.info(`[lamps] ${JSON.stringify(counts)} place ${(t1 - t0).toFixed(0)}ms map ${(t2 - t1).toFixed(0)}ms (coarse ${coarse.width}x${coarse.height}) build ${(t3 - t2).toFixed(0)}ms`);

  const frustum = new THREE.Frustum(), pv = new THREE.Matrix4(), sphere = new THREE.Sphere();
  const camPos = new THREE.Vector3();
  const nearIdx = near.map((_, i) => i);
  const best: { d: number; i: number }[] = [];
  let frame = 0, occCursor = 0;
  const col = new THREE.Color();

  function update(camera: THREE.Camera, night: number) {
    if (rendererRef) paintMaps(rendererRef);
    frame++;
    const on = THREE.MathUtils.smoothstep(night, 0.25, 0.6);
    camera.getWorldPosition(camPos);
    const cx = camPos.x, cy = camPos.y, cz = camPos.z;
    // Re-centre the sharp lamp-map window (snapped to its texel grid so pools don't shimmer).
    want.set(Math.round(cx / NEAR_MPP) * NEAR_MPP, Math.round(cz / NEAR_MPP) * NEAR_MPP);
    if (Math.abs(want.x - fineCentre.x) > 120 || Math.abs(want.y - fineCentre.y) > 120) { fineCentre.copy(want); fineDirty = true; }

    // Glass + halo brightness.
    glowU.uGlow.value = on * 3.2;
    halos.uniforms.uOn.value = on;
    const pc = camera as THREE.PerspectiveCamera;
    if (pc.isPerspectiveCamera) {
      const hPx = innerHeight * Math.min(devicePixelRatio, 1.5);
      halos.uniforms.uPx.value = hPx / (2 * Math.tan(THREE.MathUtils.degToRad(pc.fov) / 2));
    }
    // the halos' haze: the dry sky's, and the rain's own extinction (lights carry through rain: rain/shared.ts lampFog)
    const fog = (group.parent as THREE.Scene | null)?.fog;
    if (lampFog.base !== null) halos.uniforms.uFog.value = lampFog.base;
    else if (fog && (fog as THREE.FogExp2).isFogExp2) halos.uniforms.uFog.value = (fog as THREE.FogExp2).density;
    halos.uniforms.uExt.value = lampFog.ext;
    halos.mesh.visible = on > 0.001;

    // LOD buckets, frustum culled per lamp.
    camera.updateMatrixWorld();
    pv.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    frustum.setFromProjectionMatrix(pv);
    for (const k in buckets) buckets[k].n = 0;
    best.length = 0;
    for (let i = 0; i < near.length; i++) {
      const l = near[i];
      const dx = l.lx - cx, dy = l.ly - cy, dz = l.lz - cz;
      const d = Math.sqrt(dx * dx + dy * dy + dz * dz);
      if (on > 0.001 && d < 60) {
        // Keep the N nearest (insertion into a tiny sorted list).
        if (best.length < N_POINT + 1 || d < best[best.length - 1].d) {
          let j = best.length < N_POINT + 1 ? best.length : best.length - 1;
          while (j > 0 && best[j - 1].d > d) { best[j] = best[j - 1]; j--; }
          best[j] = { d, i };
          if (best.length > N_POINT + 1) best.length = N_POINT + 1;
        }
      }
      if (d > LO_R || l.noModel) continue;   // light-only spots (riverfront masts) have their own model
      sphere.center.set(l.x, l.y + (l.kind === WALL ? 0 : 3.5), l.z);
      sphere.radius = l.kind === WALL ? 1.2 : 5;
      if (!frustum.intersectsSphere(sphere)) continue;
      const b = buckets[`${l.kind}${d < HI_R ? 'hi' : 'lo'}`];
      (b.iron.instanceMatrix.array as Float32Array).set(mats.subarray(i * 16, i * 16 + 16), b.n * 16);
      (b.glow.instanceMatrix.array as Float32Array).set(mats.subarray(i * 16, i * 16 + 16), b.n * 16);
      (b.glow.instanceColor!.array as Float32Array).set(cols.subarray(i * 3, i * 3 + 3), b.n * 3);
      b.n++;
    }
    for (const k in buckets) {
      const b = buckets[k];
      b.iron.count = b.glow.count = b.n;
      if (b.n) {
        b.iron.instanceMatrix.clearUpdateRanges(); b.iron.instanceMatrix.addUpdateRange(0, b.n * 16); b.iron.instanceMatrix.needsUpdate = true;
        b.glow.instanceMatrix.clearUpdateRanges(); b.glow.instanceMatrix.addUpdateRange(0, b.n * 16); b.glow.instanceMatrix.needsUpdate = true;
        b.glow.instanceColor!.clearUpdateRanges(); b.glow.instanceColor!.addUpdateRange(0, b.n * 3); b.glow.instanceColor!.needsUpdate = true;
      }
    }

    // Point lights: the N nearest, faded by rank distance so swapping one in/out never pops.
    const edge = best.length > N_POINT ? best[N_POINT].d : 60;
    for (let j = 0; j < N_POINT; j++) {
      const pl = lights[j];
      const e = best[j];
      if (!e || on < 0.001) { pl.intensity = 0; continue; }
      const l = near[e.i];
      const fade = 1 - THREE.MathUtils.smoothstep(e.d, edge * 0.7, edge);
      const h = Math.max(3, l.ly - terrain.heightAt(l.lx, l.lz));
      const mx = Math.max(l.r, l.g, l.b);
      col.setRGB(l.r / mx, l.g / mx, l.b / mx);
      pl.color.copy(col);
      pl.position.set(l.lx, l.ly - 0.15, l.lz);
      // ~0.5x the lamp-map pool under the lamp (the map already lights the ground), enough for cars/walls.
      pl.intensity = on * fade * mx * 0.5 * 1.6 * Math.PI * h * h * nightUniforms.uLampGain.value;
      pl.distance = 24;   // white (modern) poles light exactly like the black lanterns
    }

    // Halo occlusion for nearby lamps (a slice per frame), then ease toward the target.
    if (on > 0.001) {
      const slice = Math.ceil(nearIdx.length / 6);
      for (let s = 0; s < slice; s++) {
        const i = (occCursor + s) % nearIdx.length;
        const l = near[i];
        const d2 = (l.lx - cx) ** 2 + (l.lz - cz) ** 2;
        visTarget[nearIdx[i]] = d2 > OCC_R * OCC_R ? 1 : occ.blocked(cx, cy, cz, l.lx, l.ly, l.lz) ? 0 : 1;
      }
      occCursor = (occCursor + slice) % Math.max(1, nearIdx.length);
      let changed = false;
      for (const si of nearIdx) {
        const v = visArr[si], t = visTarget[si];
        if (v !== t) { visArr[si] = Math.abs(t - v) < 0.02 ? t : v + (t - v) * 0.35; changed = true; }
      }
      if (changed) halos.vis.needsUpdate = true;
    }
  }

  /** Paint the lamp maps now (behind the loading screen): the first paint allocates two large render targets
   *  and used to land in the middle of play at the first dusk (a ~100-250 ms hitch on T). */
  function prewarm(renderer: THREE.WebGLRenderer, x: number, z: number) {
    want.set(Math.round(x / NEAR_MPP) * NEAR_MPP, Math.round(z / NEAR_MPP) * NEAR_MPP);
    fineCentre.copy(want); fineDirty = true;
    paintMaps(renderer, true);
  }
  return { group, update, prewarm };
}
