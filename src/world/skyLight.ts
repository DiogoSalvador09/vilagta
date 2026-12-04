// Sky light that knows the town. The environment (the photographed sky) and the hemisphere bounce used to light
// the bottom of a 9 m Pombaline street as brightly as the open praÃ§a: flat, "everything lit the same" ambient.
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
  uSLY: { value: new THREE.Vector3(0, DY, LEVELS + 1) },
  /** How much of the sky light the occlusion takes away (0 off .. 1 all). */
  uSLK: { value: 1 },
  /** Irradiance thrown back by sunlit walls into a fully enclosed spot (set from the sun each frame). */
  uSLBounce: { value: new THREE.Color(0, 0, 0) },
  /** Debug: show the sky visibility itself (grey = open sky). */
  uSLDbg: { value: 0 },
  /** The town's heights (top-down, for what glossy things reflect) ride in the volume's last slice: lowest, range (m). */
  uSLHr: { value: new THREE.Vector2(0, 1) },
  /** The sun's (or moon's) irradiance and the direction to it, for the reflected street. */
  uSLSun: { value: new THREE.Color(0, 0, 0) },
  uSLL: { value: new THREE.Vector3(0, 1, 0) },
  /** How much glass and paint reflect the street instead of the open sky (0 off .. 1). */
  uSLRefl: { value: 1 },
  /** Cloud shadows drifting over the town: strength (0 off), wind offset x, z (m), coverage threshold. */
  uSLCloud: { value: new THREE.Vector4(0, 0, 0, 0.56) },
};

const GLSL = /* glsl */ `
#define SKYLIGHT 1
uniform highp sampler3D tSLVis; uniform vec4 uSLBox; uniform vec3 uSLY; uniform float uSLK; uniform vec3 uSLBounce; uniform float uSLDbg;
float slVis(vec3 p) {
  vec3 q = vec3((p.x - uSLBox.x) / uSLBox.z, 1.0 - (p.z - uSLBox.y) / uSLBox.w, ((p.y - uSLY.x) / uSLY.y + 0.5) / uSLY.z);
  if (q.x <= 0.0 || q.y <= 0.0 || q.x >= 1.0 || q.y >= 1.0) return 1.0;
  return texture(tSLVis, vec3(q.xy, clamp(q.z, 0.5 / uSLY.z, (uSLY.z - 1.5) / uSLY.z))).r;
}
uniform vec2 uSLHr; uniform vec3 uSLSun; uniform vec3 uSLL; uniform float uSLRefl;
float slH(vec2 xz) {
  vec2 uv = vec2((xz.x - uSLBox.x) / uSLBox.z, 1.0 - (xz.y - uSLBox.y) / uSLBox.w);
  if (uv.x <= 0.0 || uv.y <= 0.0 || uv.x >= 1.0 || uv.y >= 1.0) return -1e4;
  return uSLHr.x + uSLHr.y * textureLod(tSLVis, vec3(uv, (uSLY.z - 0.5) / uSLY.z), 0.0).r;
}
float slHash(vec2 p) { vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
// Cloud shadows: cumulus ~600 m up, their shadow cast along the sun onto everything (value-noise fbm, soft edges).
uniform vec4 uSLCloud;
float slNoise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(slHash(i), slHash(i + vec2(1.0, 0.0)), f.x), mix(slHash(i + vec2(0.0, 1.0)), slHash(i + vec2(1.0, 1.0)), f.x), f.y); }
float slCloud(vec3 p) {
  if (uSLCloud.x < 0.001) return 1.0;
  vec2 q = p.xz + uSLL.xz * ((600.0 - p.y) / max(uSLL.y, 0.12)) + uSLCloud.yz;
  float n = 0.58 * slNoise(q / 330.0) + 0.29 * slNoise(q / 120.0 + 17.0) + 0.13 * slNoise(q / 41.0 + 3.0);
  return 1.0 - uSLCloud.x * smoothstep(uSLCloud.w, uSLCloud.w + 0.13, n);
}
`;

// What window glass and car paint see. The photographed sky made every pane a flat blue card, even at the bottom of
// a street where a real one shows the houses opposite. The reflected ray is marched over the town's height map:
// where it meets a wall, the pane reflects that wall (whitewash, a few ochre fronts, rows of dark windows) lit by the
// sky it sees and by the sun if the map lets the sun reach it; where it meets the ground, the paving; else the sky.
// (needs getIBLIrradiance: goes after the light functions, just before main)
const STREET = /* glsl */ `
#if defined( STANDARD ) && defined( USE_ENVMAP )
vec4 slStreet(vec3 P, vec3 R) {
  if (slH(P.xz) > P.y + 0.5) return vec4(0.0);   // indoors (under a roof): not the street
  float t = 0.6, tp = 0.0, dp = 0.6;
  vec3 qp = P;
  for (int i = 0; i < 12; i++) {
    vec3 q = P + R * t;
    float hq = slH(q.xz), d = q.y - hq;
    if (d < 0.0) {
      vec3 h = P + R * mix(tp, t, dp / max(dp - d, 1e-4));
      bool wall = hq - slH(qp.xz) > 0.8;
      vec3 n = wall ? normalize(vec3(-R.x, 0.0, -R.z) + vec3(1e-5, 0.0, 0.0)) : vec3(0.0, 1.0, 0.0);
      vec3 alb = vec3(0.4, 0.38, 0.35);
      if (wall) {
        float c = slHash(floor(h.xz / 7.0));
        alb = mix(vec3(0.74, 0.72, 0.68), vec3(0.8, 0.64, 0.42), step(0.82, c) * 0.75);
        vec2 al = normalize(vec2(-R.z, R.x) + vec2(1e-5, 0.0));
        // soft rows of darker windows (a reflection seen through old glass, not a stencil)
        float wu = fract(dot(h.xz, al) / 2.8 + c * 3.0), wv = fract(h.y / 3.1 + 0.2);
        float win = smoothstep(0.5, 0.7, wu) * smoothstep(0.32, 0.52, wv) * smoothstep(1.0, 0.9, wv);
        alb *= 1.0 - 0.45 * win;
      }
      float nl = max(dot(n, uSLL), 0.0), sh = 1.0;
      if (nl > 0.0) for (int s = 1; s <= 4; s++) {
        vec3 p2 = h + n * 0.4 + uSLL * (float(s * s) * 2.5);
        if (p2.y < slH(p2.xz) - 0.3) { sh = 0.0; break; }
      }
      vec3 irr = getIBLIrradiance(normalize((viewMatrix * vec4(n, 0.0)).xyz)) * slVis(h + n * 1.1) + uSLSun * nl * sh;
      return vec4(alb * irr * RECIPROCAL_PI, 1.0);
    }
    tp = t; qp = q; dp = d;
    t = t * 1.3 + 0.5;
  }
  return vec4(0.0);
}
#endif
`;
const STREET_APPLY = /* glsl */ `
#if defined( STANDARD ) && defined( USE_ENVMAP )
if (uSLRefl > 0.001 && material.roughness < 0.4) {
  vec3 slNw = inverseTransformDirection(geometryNormal, viewMatrix);
  if (abs(slNw.y) < 0.85) {
    vec3 slRw = inverseTransformDirection(reflect(-geometryViewDir, geometryNormal), viewMatrix);
    vec3 slPw = cameraPosition + (vec4(-vViewPosition, 0.0) * viewMatrix).xyz;
    // three rays in a small cone, averaged: a soft, slightly blurred reflection (glass is never a perfect mirror)
    vec3 slT = normalize(cross(slRw, vec3(0.0, 1.0, 0.0)) + vec3(1e-5, 0.0, 0.0)), slB = cross(slT, slRw);
    vec3 slO = slPw + slNw * 0.25;
    vec4 slS = slStreet(slO, normalize(slRw + slT * 0.09))
             + slStreet(slO, normalize(slRw - slT * 0.045 + slB * 0.075))
             + slStreet(slO, normalize(slRw - slT * 0.045 - slB * 0.075));
    slS /= 3.0;
    vec3 slC = slS.a > 0.0 ? slS.rgb / slS.a : vec3(0.0);
    radiance = mix(radiance, slC, slS.a * 0.75 * uSLRefl * smoothstep(0.4, 0.15, material.roughness));
  }
}
#endif
`;

const APPLY = /* glsl */ `
if (uSLK > 0.001) {
  vec3 slN = inverseTransformDirection(normal, viewMatrix);
  vec3 slP = cameraPosition + (vec4(-vViewPosition, 0.0) * viewMatrix).xyz;
  float slV0 = slVis(slP + slN * 1.1), slV = slV0 * slV0;
  reflectedLight.indirectDiffuse = reflectedLight.indirectDiffuse * mix(1.0, slV, uSLK) + (1.0 - slV0) * uSLK * uSLBounce * BRDF_Lambert(material.diffuseColor);
  reflectedLight.indirectSpecular *= mix(1.0, slV, uSLK * 0.7);
  float slCl = uSLCloud.x > 0.0 ? slCloud(slP) : 1.0;   // the noise costs nothing while cloud shadows are off
  reflectedLight.directDiffuse *= slCl; reflectedLight.directSpecular *= slCl;
  if (uSLDbg > 0.5) { reflectedLight.directDiffuse = vec3(0.0); reflectedLight.directSpecular = vec3(0.0); reflectedLight.indirectSpecular = vec3(0.0); reflectedLight.indirectDiffuse = vec3(slV * 0.3); }
}
`;

const TAG = '|skylight4';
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
    let g = f.replace('#include <common>', `#include <common>\n${GLSL}`).replace(AO, `${AO}\n${APPLY}`);
    const main = g.lastIndexOf('void main()');
    if (main > 0) g = g.slice(0, main) + STREET + g.slice(main);
    s.fragmentShader = g.replace('#include <lights_fragment_end>', `${STREET_APPLY}\n#include <lights_fragment_end>`);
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
  const vol = new THREE.WebGL3DRenderTarget(nx, nz, LEVELS + 1, { depthBuffer: false });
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
  // and the heights themselves in the last slice (8 bits over the town's range: ~0.3 m), for the reflections
  // (a texture of their own would be one too many for the facade shader's 16 units)
  const h0 = box.min.y - 2, hr = box.max.y + 5 - h0;
  const hq = new THREE.ShaderMaterial({
    uniforms: { tH: { value: hrt.depthTexture }, uTop: { value: top }, uFar: { value: far }, uH: { value: new THREE.Vector2(h0, hr) } },
    vertexShader: COMPUTE_VS, depthTest: false, depthWrite: false,
    fragmentShader: `precision highp float; uniform highp sampler2D tH; uniform float uTop; uniform float uFar; uniform vec2 uH; varying vec2 vUv;
      void main() { gl_FragColor = vec4(clamp((uTop - textureLod(tH, vUv, 0.0).r * uFar - uH.x) / uH.y, 0.0, 1.0), 0.0, 0.0, 1.0); }`,
  });
  quad.material = hq;
  renderer.setRenderTarget(vol, LEVELS);
  renderer.render(qs, cam);
  renderer.setRenderTarget(prevTarget);
  renderer.autoClear = prevAuto;
  hrt.dispose(); cm.dispose(); hq.dispose(); quad.geometry.dispose(); mat.dispose();

  const u = skyLightUniforms;
  u.uSLHr.value.set(h0, hr);
  u.tSLVis.value = vt;
  u.uSLBox.value.set(box.min.x, box.min.z, sx, sz);
  u.uSLY.value.set(y0, DY, LEVELS + 1);
  console.info(`sky light: ${nx}x${nz}x${LEVELS} cells (${(sx / nx).toFixed(2)} m) in ${Math.round(performance.now() - t0)} ms`);
  return { box, nx, nz };
}

/** Each frame: the bounce follows the sun (its colour and strength on the walls); nothing at night. */
export function updateSkyLight(sun: THREE.DirectionalLight, sunUp: boolean, bounce = 0.07) {
  const u = skyLightUniforms;
  u.uSLSun.value.copy(sun.color).multiplyScalar(sun.intensity);
  u.uSLL.value.subVectors(sun.position, sun.target.position).normalize();
  const b = u.uSLBounce.value;
  if (!sunUp) { b.setRGB(0, 0, 0); return; }
  // ~0.6 albedo whitewash, about half the walls in view sunlit at a ~0.4 cosine: ~0.12 of the sun's irradiance
  // (0.07 kept for the low sun; the high sun's sunlit pavement and walls throw more: main.ts raises it by day)
  b.copy(sun.color).multiplyScalar(sun.intensity * bounce);
}
