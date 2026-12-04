// Where the drops land: short-lived splashes on whatever the occlusion map says is there (calçada, asphalt,
// roofs, café umbrellas), and rings on the river and the marina. Small, translucent and short: each instance lives
// ~0.2 s, then reappears at a new random spot (world-fixed for its life, so they don't slide when you move).
// Two sets: a dense one at your feet and a sparser one out to 18 m.
import * as THREE from 'three';
import { RAIN_GLSL, rainUniforms } from './shared';

const NEAR = { n: 2400, r: 6 };
const FAR = { n: 2600, r: 18 };
const LIFE = 0.2;

const vertexShader = /* glsl */ `
${RAIN_GLSL}
attribute vec4 aSeed;
attribute float aRange;
varying vec2 vQ;
varying vec4 vCol;
varying vec3 vInfo;   // phase, on water, random

void main() {
  float t = uRainTime / ${LIFE.toFixed(2)} + aSeed.w;
  float cyc = floor(t);
  float ph = t - cyc;
  vec2 r = rh22(aSeed.xy * 1731.3 + cyc * vec2(0.3127, 0.7319));
  vec2 r2 = rh22(r * 97.1 + aSeed.zw * 13.7);
  bool gone = r2.x > uRain;
  // A world-fixed spot for this life, inside the square that follows the camera.
  vec2 org = cameraPosition.xz - aRange;
  vec2 xz = org + mod(r * 4096.0 - org, vec2(2.0 * aRange));
  float g = rainSurface(xz);
  float water = step(g, uWaterY + 0.03);
  vec3 base = vec3(xz.x, g, xz.y);
  vec3 toEye = cameraPosition - base;
  float dist = max(length(toEye), 1e-3);
  float sz = (0.035 + 0.03 * aSeed.z) * mix(1.0, 2.2, water) * (0.4 + 0.6 * uRainDrop);   // a drizzle's are tiny
  vec3 pos;
  if (water > 0.5) {
    pos = base + vec3(position.x * sz, 0.03, (position.y * 2.0 - 1.0) * sz);       // a ring lying on the water
    vQ = vec2(position.x, position.y * 2.0 - 1.0);
  } else {
    vec3 fl = normalize(vec3(toEye.x, 0.0, toEye.z) + 1e-5);
    vec3 right = vec3(fl.z, 0.0, -fl.x);
    // Standing up, facing the eye, nudged towards it so the surface it stands on doesn't cut it.
    pos = base + right * (position.x * sz) + vec3(0.0, position.y * sz * 1.2, 0.0) + fl * 0.04;
    vQ = vec2(position.x, position.y * 1.2);
  }
  float px = sz / (dist / uRainPx);              // its size on screen, pixels
  float rad = length(xz - cameraPosition.xz) / aRange;
  float a = smoothstep(1.2, 3.5, px) * (1.0 - smoothstep(0.8, 1.0, rad)) * exp(-uRainFog * uRainFog * dist * dist) * smoothstep(0.6, 1.6, dist);
  vCol = vec4(rainLight(base + vec3(0.0, 0.06, 0.0), toEye / dist) * 1.4, a);
  vInfo = vec3(ph, water, r2.y);
  gl_Position = projectionMatrix * viewMatrix * vec4(pos, 1.0);
  if (gone || a < 0.003) gl_Position = vec4(0.0, 0.0, 2.0, 1.0);
}`;

const fragmentShader = /* glsl */ `
varying vec2 vQ;
varying vec4 vCol;
varying vec3 vInfo;
float sh(float n) { return fract(sin(n) * 43758.5453); }
void main() {
  float t = vInfo.x, rnd = vInfo.z;
  float a = 0.0;
  if (vInfo.y > 0.5) {
    // Rings spreading on the water.
    float r = length(vQ);
    float R = 0.1 + 0.9 * sqrt(t);
    a = smoothstep(0.05, 0.0, abs(r - R)) * (1.0 - t);
    float R2 = 0.5 * sqrt(max(t - 0.3, 0.0));
    a = max(a, smoothstep(0.04, 0.0, abs(r - R2)) * (1.0 - t) * 0.5 * step(0.3, t));
    a *= 0.4;
  } else {
    vec2 q = vQ;   // x -1..1 across, y 0..1.2 up
    // The crown: a thin sheet flaring up and out, gone after the first third.
    float tc = clamp(t / 0.45, 0.0, 1.0);
    float ch = 0.5 * sin(3.14159 * tc);
    float yy = clamp(q.y / max(ch, 1e-3), 0.0, 1.0);
    float wx = (0.1 + 0.45 * tc) * (0.55 + 0.45 * yy);
    a = smoothstep(0.09, 0.0, abs(abs(q.x) - wx)) * step(q.y, ch) * (1.0 - tc);
    // Its foot: a little film spreading on the stone.
    a = max(a, smoothstep(0.07, 0.0, q.y) * smoothstep(0.75, 0.25, abs(q.x)) * (1.0 - smoothstep(0.0, 0.5, t)) * 0.35);
    // Droplets flung out of the crown, falling back.
    float tt = t * 0.95;
    for (int k = 0; k < 4; k++) {
      float fk = float(k);
      float vx = (sh(rnd * 91.7 + fk * 13.1) * 2.0 - 1.0) * 1.5;
      float vy = 1.4 + 1.3 * sh(rnd * 37.3 + fk * 7.9);
      vec2 dp = vec2(vx * tt, vy * tt - 3.0 * tt * tt);
      if (dp.y < -0.02) continue;
      float rr = 0.07 * (1.0 - 0.45 * t);
      a = max(a, smoothstep(rr, rr * 0.2, length(q - dp)) * (1.0 - smoothstep(0.65, 1.0, t)));
    }
  }
  a *= vCol.a;
  if (a < 0.003) discard;
  a *= 0.5;   // translucent water, not paint
  gl_FragColor = vec4(vCol.rgb * a, a * 0.5);
}`;

export function buildSplashes(): THREE.Mesh {
  const n = NEAR.n + FAR.n;
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, -1, 1, 0, 1, 1, 0], 3));
  g.setIndex([0, 1, 2, 2, 1, 3]);
  const seed = new Float32Array(n * 4), range = new Float32Array(n);
  for (let i = 0; i < seed.length; i++) seed[i] = Math.random();
  for (let i = 0; i < n; i++) range[i] = i < NEAR.n ? NEAR.r : FAR.r;
  g.setAttribute('aSeed', new THREE.InstancedBufferAttribute(seed, 4));
  g.setAttribute('aRange', new THREE.InstancedBufferAttribute(range, 1));
  g.instanceCount = n;
  const m = new THREE.ShaderMaterial({
    name: 'rain-splashes',
    uniforms: { ...rainUniforms },
    vertexShader, fragmentShader,
    transparent: true, depthWrite: false, depthTest: true, fog: false, side: THREE.DoubleSide,
    blending: THREE.CustomBlending,
    blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor,
  });
  const mesh = new THREE.Mesh(g, m);
  mesh.name = 'rain-splashes';
  mesh.frustumCulled = false;
  mesh.renderOrder = 19;
  return mesh;
}
