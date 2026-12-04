// Falling rain: GPU-instanced motion-blurred streaks in four depth layers that travel with the camera:
// - near: a few big, out-of-focus drops right in front of the eye (soft, wide, faint);
// - close and mid: the bulk, thin and faint (a drop is 3-6 mm), each with its own length, brightness and
//   speed, densest within ~9 m where they are big enough to see;
// - far: a light veil of long streaks from ~18 m out to ~60 m, so the rain has depth.
// Every drop follows its own world-space trajectory (fall speed, wind), wrapped into its layer's box, so nothing
// pops as you move: drops leave at the far edges (faded) and come back on the other side. The vertex shader cuts
// each streak where it meets the town (occlusion map) so the rain reaches the street and the roofs and stops
// there, and lights it from the clouds (slightly blue-grey), the lamps and the headlights. Drops thinner than a
// pixel fade with their coverage instead of shimmering.
import * as THREE from 'three';
import { RAIN_GLSL, rainUniforms } from './shared';

interface Layer {
  name: string; count: number;
  half: number; height: number;     // box half-width and height (m)
  near: [number, number];           // fade in between these distances (m)
  alpha: number;                    // opacity scale
  blur: number;                     // extra width when close (out of focus, m)
  len: number;                      // streak length scale
}

export const STREAK_LAYERS: Layer[] = [
  { name: 'near', count: 900, half: 3.5, height: 7, near: [0.25, 0.7], alpha: 0.5, blur: 0.016, len: 1.3 },
  { name: 'close', count: 20000, half: 9, height: 14, near: [0.7, 1.6], alpha: 1, blur: 0, len: 1 },
  { name: 'mid', count: 24000, half: 22, height: 24, near: [7, 10], alpha: 1, blur: 0, len: 1.1 },
  { name: 'far', count: 14000, half: 60, height: 36, near: [18, 24], alpha: 1.1, blur: 0, len: 1.7 },
];

const vertexShader = /* glsl */ `
${RAIN_GLSL}
attribute vec4 aSeed;
uniform vec4 uLayer;    // half, height, fade-in start, fade-in end
uniform vec3 uLayer2;   // alpha, blur, length
varying vec2 vC;
varying vec4 vCol;

void main() {
  float HALF = uLayer.x, HEIGHT = uLayer.y;
  float BELOW = uRainBelow;
  vec4 s = aSeed;
  vec2 h = rh22(s.xy * 311.7 + s.zw * 17.3);
  vec2 h2 = rh22(s.zw * 191.3 + s.xy * 7.1);
  // Light rain is fewer drops, not fainter ones.
  bool gone = h.x > uRain;
  // A downpour's drops fall at 7.5-11.5 m/s; smaller drops slower (a drizzle's ~3 m/s), uRainFall integrates it.
  float speed = 7.5 + 4.0 * s.w;
  float slow = 0.3 + 0.7 * uRainDrop;
  float wk = 0.75 + 0.5 * h.y;
  vec3 size = vec3(2.0 * HALF, HEIGHT, 2.0 * HALF);
  vec3 origin = cameraPosition - vec3(HALF, BELOW, HALF);
  vec3 q = vec3(s.x * size.x + uRainWindOff.x * wk, s.y * HEIGHT - speed * uRainFall, s.z * size.z + uRainWindOff.y * wk);
  vec3 p = origin + mod(q - origin, size);

  // The streak is the drop's path over the exposure, as the (moving) eye sees it.
  vec3 vel = vec3(uRainWind.x * wk, -speed * slow, uRainWind.y * wk);
  vec3 rel = vel - uRainCamVel;
  float rl = max(length(rel), 1e-3);
  vec3 axis = rel / rl;
  float len = clamp(rl * 0.036, 0.15, 2.4) * (0.55 + 0.9 * h2.x) * uLayer2.z;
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
  // A drop is ~3-6 mm wide (wider when out of focus up close). Never drawn thinner than ~1.2 px: thinner than
  // that it gets fainter instead (less than its coverage would say, or the far rain would vanish).
  float phys = (0.003 + 0.003 * h2.y) * uRainDrop + uLayer2.y * uRainDrop * (1.0 - smoothstep(0.4, 3.0, dist));
  float w = max(phys, dist / uRainPx * 1.2);
  float cover = phys / w;
  vec3 pos = mix(head, tail, position.y) + side * (position.x * 0.5 * w);

  vec3 d = p - cameraPosition;
  float edge = 1.0 - smoothstep(0.75, 1.0, max(abs(d.x), abs(d.z)) / HALF);
  float hy = p.y - origin.y;
  float vf = smoothstep(0.0, 1.0, hy) * (1.0 - smoothstep(HEIGHT * 0.75, HEIGHT, hy));
  float nearF = smoothstep(uLayer.z, uLayer.w, dist);
  float fogF = exp(-uRainFog * uRainFog * dist * dist);
  // Each drop its own brightness: faint (0.12-0.32), as rain is.
  float a = sqrt(cover) * edge * vf * nearF * fogF * (0.12 + 0.2 * h2.x * h2.x + 0.06 * s.z) * uLayer2.x;
  vCol = vec4(rainLight(mid, toEye / dist), a);
  vC = position.xy;
  gl_Position = projectionMatrix * viewMatrix * vec4(pos, 1.0);
  if (gone || a < 0.0015) gl_Position = vec4(0.0, 0.0, 2.0, 1.0);   // past the far plane: not drawn
}`;

const fragmentShader = /* glsl */ `
varying vec2 vC;
varying vec4 vCol;
void main() {
  float across = 1.0 - vC.x * vC.x;
  // Soft at both ends, a little brighter at the drop (the lower end) than along its trail.
  float along = smoothstep(0.0, 0.08, vC.y) * (1.0 - smoothstep(0.5, 1.0, vC.y)) * (1.0 - 0.4 * vC.y);
  float a = vCol.a * across * along;
  if (a < 0.001) discard;
  // Premultiplied: drops add the light they carry and only slightly dim what is behind them.
  gl_FragColor = vec4(vCol.rgb * a, a * 0.5);
}`;

function buildLayer(L: Layer): THREE.Mesh {
  const g = new THREE.InstancedBufferGeometry();
  // x: across (-1..1), y: 0 at the drop .. 1 at the end of its trail.
  g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, -1, 1, 0, 1, 1, 0], 3));
  g.setIndex([0, 1, 2, 2, 1, 3]);
  const seed = new Float32Array(L.count * 4);
  for (let i = 0; i < seed.length; i++) seed[i] = Math.random();
  g.setAttribute('aSeed', new THREE.InstancedBufferAttribute(seed, 4));
  g.instanceCount = L.count;
  const m = new THREE.ShaderMaterial({
    name: `rain-streaks-${L.name}`,
    uniforms: {
      ...rainUniforms,
      uLayer: { value: new THREE.Vector4(L.half, L.height, L.near[0], L.near[1]) },
      uLayer2: { value: new THREE.Vector3(L.alpha, L.blur, L.len) },
    },
    vertexShader, fragmentShader,
    transparent: true, depthWrite: false, depthTest: true, fog: false, side: THREE.DoubleSide,
    blending: THREE.CustomBlending,
    blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor,
  });
  const mesh = new THREE.Mesh(g, m);
  mesh.name = `rain-streaks-${L.name}`;
  mesh.frustumCulled = false;
  mesh.renderOrder = 20;
  return mesh;
}

/** The layers, far to near (drawn in that order). */
export function buildStreaks(): THREE.Group {
  const grp = new THREE.Group();
  grp.name = 'rain-streaks';
  [...STREAK_LAYERS].reverse().forEach((L, i) => { const m = buildLayer(L); m.renderOrder = 20 + i; grp.add(m); });
  return grp;
}
