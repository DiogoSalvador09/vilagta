// Sky light that knows the town. The environment (the photographed sky) and the hemisphere bounce used to light
// the bottom of a 9 m Pombaline street as brightly as the open praça: flat, "everything lit the same" ambient.
// Here the real buildings decide it: a top-down height render of the static town (the same proxies-of-the-real-
// meshes trick as the rain's map), then, once at load, for every 2 m cell and every height slice, how much open
// sky that point sees (the horizon's elevation over its surroundings in 12 directions, cosine-weighted), stored
// in a 3D texture. Every lit material looks it up just out from its surface (one texture fetch): street floors,
// lower floors, courtyards and arcades get less sky light, roofs and squares keep it all, and the light the sunlit
// whitewash throws back fills the shade in proportion to how much of the view is walls (warm, from the sun).
import * as THREE from 'three';

/** Metres per cell (horizontal); the most cells per side; height slices and their spacing (m). */
const TEXEL = 2, MAXN = 2048, LEVELS = 12, DY = 3.5;
/** The horizon search: directions, steps (distance 0.75 m x 1.5^i: to ~43 m). */
const DIRS = 12, STEPS = 11;

export const skyLightUniforms = {
  tSLVis: { value: null as THREE.Texture | null },
  /** minx, minz, size x, size z (m). */
  uSLBox: { value: new THREE.Vector4(0, 0, 1, 1) },
  /** The first slice's height, the spacing, the slice count. */
  uSLY: { value: new THREE.Vector3(0, DY, LEVELS) },
  /** How much of the sky light the occlusion takes away (0 off .. 1 all). */
  uSLK: { value: 1 },
  /** Irradiance thrown back by sunlit walls into a fully enclosed spot (set from the sun each frame). */
  uSLBounce: { value: new THREE.Color(0, 0, 0) },
  /** Debug: show the sky visibility itself (grey = open sky). */
  uSLDbg: { value: 0 },
};

const GLSL = /* glsl */ `
uniform highp sampler3D tSLVis; uniform vec4 uSLBox; uniform vec3 uSLY; uniform float uSLK; uniform vec3 uSLBounce; uniform float uSLDbg;
float slVis(vec3 p) {
  vec3 q = vec3((p.x - uSLBox.x) / uSLBox.z, 1.0 - (p.z - uSLBox.y) / uSLBox.w, ((p.y - uSLY.x) / uSLY.y + 0.5) / uSLY.z);
  if (q.x <= 0.0 || q.y <= 0.0 || q.x >= 1.0 || q.y >= 1.0) return 1.0;
  return texture(tSLVis, vec3(q.xy, clamp(q.z, 0.0, 1.0))).r;
}
`;

const APPLY = /* glsl */ `
if (uSLK > 0.001) {
  vec3 slN = inverseTransformDirection(normal, viewMatrix);
  vec3 slP = cameraPosition + (vec4(-vViewPosition, 0.0) * viewMatrix).xyz;
  float slV0 = slVis(slP + slN * 1.1), slV = slV0 * slV0;
  reflectedLight.indirectDiffuse = reflectedLight.indirectDiffuse * mix(1.0, slV, uSLK) + (1.0 - slV0) * uSLK * uSLBounce * BRDF_Lambert(material.diffuseColor);
  reflectedLight.indirectSpecular *= mix(1.0, slV, uSLK * 0.7);
  if (uSLDbg > 0.5) { reflectedLight.directDiffuse = vec3(0.0); reflectedLight.directSpecular = vec3(0.0); reflectedLight.indirectSpecular = vec3(0.0); reflectedLight.indirectDiffuse = vec3(slV * 0.3); }
}
`;

const TAG = '|skylight1';
const baseKey = THREE.Material.prototype.customProgramCacheKey;
const AO = '#include <aomap_fragment>';

function patch(m: THREE.Material) {
  if (m.userData.skyLight) return;
  m.userData.skyLight = true;
  const prev = m.onBeforeCompile;
  // (the program cache keys on customProgramCacheKey: keep the material's own, frozen before it is wrapped, so
  // materials with different patches never share a program; rain/wetWorld.ts does the same)
  const own = m.customProgramCacheKey !== baseKey ? m.customProgramCacheKey.bind(m) : null;
  const k0 = own ? '' : prev.toString();
  m.customProgramCacheKey = () => (own ? own() : k0) + TAG;
  m.onBeforeCompile = (s, r) => {
    prev.call(m, s, r);
    const f = s.fragmentShader;
    if (!f.includes(AO) || !f.includes('vViewPosition') || !f.includes('#include <lights_fragment_end>')) return;
    Object.assign(s.uniforms, skyLightUniforms);
    s.fragmentShader = f.replace('#include <common>', `#include <common>\n${GLSL}`).replace(AO, `${AO}\n${APPLY}`);
  };
}

/** Every lit material under these roots (the town, the cars, the people). Call before the first compile. */
export function skyLightMaterials(roots: THREE.Object3D[]) {
  let n = 0;
  for (const root of roots) root.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh) return;
    for (const m of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) {
      const lit = (m as THREE.MeshStandardMaterial).isMeshStandardMaterial || (m as THREE.MeshLambertMaterial).isMeshLambertMaterial || (m as THREE.MeshPhongMaterial).isMeshPhongMaterial;
      // (materials with an environment of their own, e.g. a captured interior, are lit their own way)
      if (lit && !(m as THREE.MeshStandardMaterial).envMap && !m.userData.skyLight) { patch(m); n++; }
    }
  });
  return n;
}

const COMPUTE_VS = /* glsl */ `varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
const COMPUTE_FS = /* glsl */ `
precision highp float;
uniform highp sampler2D tH; uniform vec4 uBox; uniform float uTop; uniform float uFar; uniform float uY;
varying vec2 vUv;
float H(vec2 xz) {
  vec2 uv = vec2((xz.x - uBox.x) / uBox.z, 1.0 - (xz.y - uBox.y) / uBox.w);
  if (uv.x < 0.0 || uv.y < 0.0 || uv.x > 1.0 || uv.y > 1.0) return -1e4;
  return uTop - textureLod(tH, uv, 0.0).r * uFar;
}
float hash(vec2 p) { vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
void main() {
  vec2 xz = vec2(uBox.x + vUv.x * uBox.z, uBox.y + (1.0 - vUv.y) * uBox.w);
  float y = uY;
  // Inside a building (a cell under its roof): each direction is measured from where the ray comes out of it,
  // so the cells along a wall hold about what the street just outside sees (the lookups blend across cells).
  bool inside = H(xz) > y + 0.3;
  float a0 = hash(xz) * 6.2831853 / float(${DIRS});
  float vis = 0.0;
  for (int k = 0; k < ${DIRS}; k++) {
    float a = a0 + float(k) * 6.2831853 / float(${DIRS});
    vec2 d = vec2(cos(a), sin(a));
    float out0 = inside ? -1.0 : 0.0, t = 0.0, dist = 0.75;
    for (int s = 0; s < ${STEPS}; s++) {
      float h = H(xz + d * dist);
      if (out0 < 0.0) { if (h <= y + 0.3) out0 = dist; }
      else t = max(t, (h - y) / max(dist - out0, 0.5));
      dist *= 1.5;
    }
    // cosine-weighted sky above a horizon at elevation atan(t): cos^2
    vis += out0 < 0.0 ? 0.0 : 1.0 / (1.0 + t * t);
  }
  gl_FragColor = vec4(vis / float(${DIRS}), 0.0, 0.0, 1.0);
}
`;

/**
 * Build the sky-visibility volume over the town (behind the loading screen): `roots` are the static occluders
 * (terrain, buildings, landmarks, furniture), `bounds` the meshes whose extent it covers (the buildings).
 */
export function buildSkyLight(renderer: THREE.WebGLRenderer, roots: THREE.Object3D[], bounds: THREE.Object3D[]) {
  const t0 = performance.now();
  const box = new THREE.Box3();
  for (const o of bounds) box.expandByObject(o);
  if (box.isEmpty()) return null;
  box.min.x -= 60; box.min.z -= 60; box.max.x += 60; box.max.z += 60;
  const sx = box.max.x - box.min.x, sz = box.max.z - box.min.z;
  const nx = Math.min(MAXN, Math.ceil(sx / TEXEL)), nz = Math.min(MAXN, Math.ceil(sz / TEXEL));
  const top = box.max.y + 30, far = top - (box.min.y - 30);

  // the heights: a depth render looking straight down (orthographic: depth is linear in height)
  const scene = new THREE.Scene();
  scene.matrixWorldAutoUpdate = false;
  const mat = new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide });
  for (const r of roots) r.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh || (m as unknown as THREE.BatchedMesh).isBatchedMesh || (m as THREE.SkinnedMesh).isSkinnedMesh) return;
    for (let a: THREE.Object3D | null = m; a; a = a.parent) if (!a.visible) return;
    const im = m as THREE.InstancedMesh;
    let p: THREE.Mesh;
    if (im.isInstancedMesh) { const q = new THREE.InstancedMesh(m.geometry, mat, im.count); q.instanceMatrix = im.instanceMatrix; p = q; }
    else p = new THREE.Mesh(m.geometry, mat);
    p.matrixAutoUpdate = false; p.matrixWorldAutoUpdate = false; p.matrixWorld = m.matrixWorld; p.frustumCulled = false;
    scene.add(p);
  });
  const cam = new THREE.OrthographicCamera(-sx / 2, sx / 2, sz / 2, -sz / 2, 0, far);
  const cx = box.min.x + sx / 2, cz = box.min.z + sz / 2;
  cam.up.set(0, 0, -1);
  cam.position.set(cx, top, cz); cam.lookAt(cx, top - 1, cz); cam.updateMatrixWorld();
  const hrt = new THREE.WebGLRenderTarget(nx, nz, {
    depthBuffer: true, generateMipmaps: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter,
    depthTexture: new THREE.DepthTexture(nx, nz, THREE.FloatType),
  });
  const prevTarget = renderer.getRenderTarget(), prevAuto = renderer.autoClear;
  renderer.autoClear = false;
  renderer.setRenderTarget(hrt);
  renderer.clear(true, true, false);
  renderer.render(scene, cam);

  // the volume: one pass per height slice
  const vol = new THREE.WebGL3DRenderTarget(nx, nz, LEVELS, { depthBuffer: false });
  const vt = vol.texture;
  vt.format = THREE.RedFormat; vt.type = THREE.UnsignedByteType;
  vt.minFilter = vt.magFilter = THREE.LinearFilter; vt.generateMipmaps = false;
  vt.wrapS = vt.wrapT = vt.wrapR = THREE.ClampToEdgeWrapping;
  const cm = new THREE.ShaderMaterial({
    uniforms: { tH: { value: hrt.depthTexture }, uBox: { value: new THREE.Vector4(box.min.x, box.min.z, sx, sz) }, uTop: { value: top }, uFar: { value: far }, uY: { value: 0 } },
    vertexShader: COMPUTE_VS, fragmentShader: COMPUTE_FS, depthTest: false, depthWrite: false,
  });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), cm);
  quad.frustumCulled = false;
  const qs = new THREE.Scene(); qs.add(quad);
  const y0 = box.min.y;
  for (let l = 0; l < LEVELS; l++) {
    cm.uniforms.uY.value = y0 + l * DY;
    renderer.setRenderTarget(vol, l);
    renderer.render(qs, cam);
  }
  renderer.setRenderTarget(prevTarget);
  renderer.autoClear = prevAuto;
  hrt.dispose(); cm.dispose(); quad.geometry.dispose(); mat.dispose();

  const u = skyLightUniforms;
  u.tSLVis.value = vt;
  u.uSLBox.value.set(box.min.x, box.min.z, sx, sz);
  u.uSLY.value.set(y0, DY, LEVELS);
  console.info(`sky light: ${nx}x${nz}x${LEVELS} cells (${(sx / nx).toFixed(2)} m) in ${Math.round(performance.now() - t0)} ms`);
  return { box, nx, nz };
}

/** Each frame: the bounce follows the sun (its colour and strength on the walls); nothing at night. */
export function updateSkyLight(sun: THREE.DirectionalLight, sunUp: boolean) {
  const b = skyLightUniforms.uSLBounce.value;
  if (!sunUp) { b.setRGB(0, 0, 0); return; }
  // ~0.6 albedo whitewash, about half the walls in view sunlit at a ~0.4 cosine: ~0.12 of the sun's irradiance
  b.copy(sun.color).multiplyScalar(sun.intensity * 0.07);
}
