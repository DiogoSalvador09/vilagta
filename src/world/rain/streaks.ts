// Falling rain: GPU-instanced motion-blurred streaks. Every drop follows its own world-space trajectory (fall
// speed, wind), wrapped into a box that travels with the camera, so nothing pops as you move: drops leave at the
// far edges (faded) and come back on the other side. The vertex shader cuts each streak where it meets the
// town (occlusion map) so the rain reaches the street and the roofs and stops there, and lights it from the
// sky, the lamps and the headlights. Thin far drops fade with their pixel coverage instead of shimmering.
import * as THREE from 'three';
import { RAIN_GLSL, rainUniforms } from './shared';

export const STREAKS = 24000;
export const STREAK_HALF = 20;    // box half-width (m)
const HEIGHT = 24;                // box height (m), from just under the ground (uRainBelow under the eye)

const vertexShader = /* glsl */ `
${RAIN_GLSL}
attribute vec4 aSeed;
varying vec2 vC;
varying vec4 vCol;
const float HALF = ${STREAK_HALF.toFixed(1)};
const float HEIGHT = ${HEIGHT.toFixed(1)};

void main() {
  float BELOW = uRainBelow;
  vec4 s = aSeed;
  vec2 h = rh22(s.xy * 311.7 + s.zw * 17.3);
  // Light rain is fewer drops, not fainter ones.
  bool gone = h.x > uRain;
  float speed = 8.0 + 3.5 * s.w;
  float wk = 0.75 + 0.5 * h.y;
  vec3 size = vec3(2.0 * HALF, HEIGHT, 2.0 * HALF);
  vec3 origin = cameraPosition - vec3(HALF, BELOW, HALF);
  vec3 q = vec3(s.x * size.x + uRainWindOff.x * wk, s.y * HEIGHT - speed * uRainTime, s.z * size.z + uRainWindOff.y * wk);
  vec3 p = origin + mod(q - origin, size);

  // The streak is the drop's path over the exposure, as the (moving) eye sees it.
  vec3 vel = vec3(uRainWind.x * wk, -speed, uRainWind.y * wk);
  vec3 rel = vel - uRainCamVel;
  float rl = max(length(rel), 1e-3);
  vec3 axis = rel / rl;
  float len = clamp(rl * 0.048, 0.2, 2.4) * (0.75 + 0.5 * s.z);
  vec3 head = p, tail = p - axis * len;
  // Into the street or a roof: cut there; fully under it: gone (it comes back at the top of the box).
  float ground = rainSurface(p.xz);
  if (max(head.y, tail.y) <= ground) gone = true;
  if (head.y < ground) head = tail + (head - tail) * clamp((tail.y - ground) / max(tail.y - head.y, 1e-4), 0.0, 1.0);
  if (tail.y < ground) tail = head + (tail - head) * clamp((head.y - ground) / max(head.y - tail.y, 1e-4), 0.0, 1.0);

  vec3 mid = 0.5 * (head + tail);
  vec3 toEye = cameraPosition - mid;
  float dist = max(length(toEye), 1e-3);
  vec3 side = cross(head - tail, toEye);
  float sl = length(side);
  side = sl > 1e-6 ? side / sl : vec3(1.0, 0.0, 0.0);
  // A drop is ~3-6 mm wide. Never drawn thinner than ~1.3 px: thinner than that it gets fainter instead.
  float phys = 0.004 + 0.003 * h.x;
  float w = max(phys, dist / uRainPx * 1.3);
  float cover = phys / w;
  vec3 pos = mix(head, tail, position.y) + side * (position.x * 0.5 * w);

  vec3 d = p - cameraPosition;
  float edge = 1.0 - smoothstep(0.72, 1.0, max(abs(d.x), abs(d.z)) / HALF);
  float hy = p.y - origin.y;
  float vf = smoothstep(0.0, 1.0, hy) * (1.0 - smoothstep(HEIGHT - 6.0, HEIGHT, hy));
  float nearF = smoothstep(0.35, 1.3, dist);
  float fogF = exp(-uRainFog * uRainFog * dist * dist);
  float a = cover * edge * vf * nearF * fogF * (0.6 + 0.4 * s.z);
  vCol = vec4(rainLight(mid, toEye / dist), a);
  vC = position.xy;
  gl_Position = projectionMatrix * viewMatrix * vec4(pos, 1.0);
  if (gone || a < 0.002) gl_Position = vec4(0.0, 0.0, 2.0, 1.0);   // past the far plane: not drawn
}`;

const fragmentShader = /* glsl */ `
varying vec2 vC;
varying vec4 vCol;
void main() {
  float across = 1.0 - vC.x * vC.x;
  // Soft at both ends, a little brighter at the drop (the lower end) than along its trail.
  float along = smoothstep(0.0, 0.07, vC.y) * (1.0 - smoothstep(0.55, 1.0, vC.y)) * (1.0 - 0.35 * vC.y);
  float a = vCol.a * across * along * 0.75;
  if (a < 0.0015) discard;
  // Premultiplied: drops add the light they carry and only slightly dim what is behind them.
  gl_FragColor = vec4(vCol.rgb * a, a * 0.45);
}`;

export function buildStreaks(): THREE.Mesh {
  const g = new THREE.InstancedBufferGeometry();
  // x: across (-1..1), y: 0 at the drop .. 1 at the end of its trail.
  g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, -1, 1, 0, 1, 1, 0], 3));
  g.setIndex([0, 1, 2, 2, 1, 3]);
  const seed = new Float32Array(STREAKS * 4);
  for (let i = 0; i < seed.length; i++) seed[i] = Math.random();
  g.setAttribute('aSeed', new THREE.InstancedBufferAttribute(seed, 4));
  g.instanceCount = STREAKS;
  const m = new THREE.ShaderMaterial({
    name: 'rain-streaks',
    uniforms: { ...rainUniforms },
    vertexShader, fragmentShader,
    transparent: true, depthWrite: false, depthTest: true, fog: false, side: THREE.DoubleSide,
    blending: THREE.CustomBlending,
    blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor,
  });
  const mesh = new THREE.Mesh(g, m);
  mesh.name = 'rain-streaks';
  mesh.frustumCulled = false;
  mesh.renderOrder = 20;
  return mesh;
}
