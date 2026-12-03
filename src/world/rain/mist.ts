// Spray haze: heavy rain fills the air just above the street with fine spray from millions of splashes. Soft,
// faint, low puffs (camera-facing, world-fixed, drifting with the wind) sitting on whatever the rain lands on
// (street, roofs, the river), lit like the drops: grey under the clouds by day, pools of light under the lamps
// and in front of headlights at night. Fades out close to the eye and into the fog.
import * as THREE from 'three';
import { RAIN_GLSL, rainUniforms } from './shared';

const COUNT = 260;
const R = 34;          // half-width of the square that follows the camera (m)

const vertexShader = /* glsl */ `
${RAIN_GLSL}
attribute vec4 aSeed;
varying vec2 vQ;
varying vec4 vCol;
varying vec2 vN;
void main() {
  vec2 org = cameraPosition.xz - ${R.toFixed(1)};
  vec2 xz = org + mod(aSeed.xy * ${(2 * R * 7).toFixed(1)} + uRainWindOff * 0.7 - org, vec2(${(2 * R).toFixed(1)}));
  float g = rainSurface(xz);
  float w = 2.6 + 2.4 * aSeed.z, ht = 0.6 + 0.5 * aSeed.w;
  vec3 base = vec3(xz.x, g, xz.y);
  vec3 toEye = cameraPosition - base;
  float dist = max(length(toEye), 1e-3);
  vec3 fl = normalize(vec3(toEye.x, 0.0, toEye.z) + 1e-5);
  vec3 right = vec3(fl.z, 0.0, -fl.x);
  // Its foot dips a little under the surface so where it meets the ground there is no line.
  vec3 pos = base + right * (position.x * w * 0.5) + vec3(0.0, (position.y - 0.12) * ht, 0.0);
  float rad = max(abs(xz.x - cameraPosition.x), abs(xz.y - cameraPosition.z)) / ${R.toFixed(1)};
  float a = uRain * smoothstep(3.0, 8.0, dist) * (1.0 - smoothstep(0.7, 1.0, rad)) * exp(-uRainFog * uRainFog * dist * dist) * (0.55 + 0.45 * aSeed.w);
  vCol = vec4(rainLight(base + vec3(0.0, 0.3, 0.0), toEye / dist), a);
  vQ = position.xy;
  vN = aSeed.zw * 37.0 + vec2(uRainTime * 0.11, uRainTime * 0.03);
  gl_Position = projectionMatrix * viewMatrix * vec4(pos, 1.0);
  if (a < 0.003) gl_Position = vec4(0.0, 0.0, 2.0, 1.0);
}`;

const fragmentShader = /* glsl */ `
varying vec2 vQ;
varying vec4 vCol;
varying vec2 vN;
float mh(vec2 p) { vec3 p3 = fract(vec3(p.xyx) * .1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
float mn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mh(i), mh(i + vec2(1.0, 0.0)), f.x), mix(mh(i + vec2(0.0, 1.0)), mh(i + vec2(1.0, 1.0)), f.x), f.y); }
void main() {
  float x = vQ.x, y = vQ.y;
  float prof = smoothstep(0.0, 0.26, y) * (1.0 - smoothstep(0.3, 1.0, y));
  float side = 1.0 - x * x;
  float n = mn(vec2(x * 1.6, y * 2.2) + vN) * 0.6 + mn(vec2(x * 3.9, y * 5.0) + vN * 1.7) * 0.4;
  float a = vCol.a * prof * side * side * (0.35 + 0.65 * n) * 0.15;
  if (a < 0.0008) discard;
  gl_FragColor = vec4(vCol.rgb * a, a * 0.7);
}`;

export function buildMist(): THREE.Mesh {
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, -1, 1, 0, 1, 1, 0], 3));
  g.setIndex([0, 1, 2, 2, 1, 3]);
  const seed = new Float32Array(COUNT * 4);
  for (let i = 0; i < seed.length; i++) seed[i] = Math.random();
  g.setAttribute('aSeed', new THREE.InstancedBufferAttribute(seed, 4));
  g.instanceCount = COUNT;
  const m = new THREE.ShaderMaterial({
    name: 'rain-mist',
    uniforms: { ...rainUniforms },
    vertexShader, fragmentShader,
    transparent: true, depthWrite: false, depthTest: true, fog: false, side: THREE.DoubleSide,
    blending: THREE.CustomBlending,
    blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor,
  });
  const mesh = new THREE.Mesh(g, m);
  mesh.name = 'rain-mist';
  mesh.frustumCulled = false;
  mesh.renderOrder = 18;
  return mesh;
}
