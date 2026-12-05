// Rain on the windscreen, seen from the driver's seat (first person: sim/firstPerson.ts), the wipers that clear it
// (sim/car/wipers.ts) and the cabin's sounds (audio/cabin.ts).
//  - Where: a post pass right after TAA (linear HDR, before grade / bloom / tone mapping), so the drops stay crisp
//    and never ghost. Every pixel's view ray is intersected with the windscreen (the body's glass, fitted in the
//    car's shell frame: wipers.ts GLASS), so the water sticks to the glass as the head and the car move; pixels whose
//    depth is nearer than the glass (dashboard, pillars, hands) get none.
//  - The drops: a small CPU simulation in glass coordinates (metres): rain lands (more of it the faster you drive),
//    drops grow by merging; standing still the big ones slide down the glass, meandering, leaving a trail of beads;
//    on the move the airflow holds them, then pushes them up and out toward the pillars. They are splatted each
//    frame into a glass-space water map (1024 x 656: slope and thickness) as little caps, and the pass turns each
//    into a lens: it refracts the scene behind as real drops do (an inverted, wide view; total internal reflection
//    darkens the rim).
//  - Beads: the fine drops between them are procedural (two hashed layers in glass space), each landing at its own
//    moment after the glass was last cleared, so they build up again behind every wipe.
//  - A glass-space "age" map (384 x 248, ping-pong) keeps the seconds since each spot was last cleared (by a blade,
//    or a drop running through it): the beads come back and heavy rain's water film thickens with it.
//  - Night: lamps and headlights glint softly through the drops (each drop's view is soft-clamped below the bloom
//    threshold and slightly blurred: no glitter); the film spreads lights into a faint halo.
//  - The glass dries a few minutes after the rain stops (the drops shrink and go, the beads thin out).
// Only active while first person is (firstPerson.k > 0): otherwise the pass is skipped and the sim sleeps.
import * as THREE from 'three';
import { FullScreenQuad, Pass } from 'three/addons/postprocessing/Pass.js';
import { firstPerson } from '../sim/firstPerson';
import { GLASS, GLASS_VTOP, WIPERS, Wipers, bladeSpan, glassEdge, wipedBetween } from '../sim/car/wipers';
import { CabinSound } from '../audio/cabin';

/** Glass-space extent of the maps (u across, v up the glass, metres). */
const U0 = -0.76, U1 = 0.76, V0 = -0.03, V1 = 0.95;
const MAP_W = 1024, MAP_H = 656;
const AGE_W = 384, AGE_H = 248;
/** Never cleared (s): the age map's ceiling. */
const AGE_MAX = 600;
const MAX_DROPS = 900, MAX_SPLATS = 256;
/** The drops' neighbour grid over the glass map's extent (12 mm cells). */
const GCELL = 0.012, GC_U = Math.ceil((U1 - U0) / GCELL), GC_V = Math.ceil((V1 - V0) / GCELL);
const cellOf = (u: number, v: number) => Math.min(GC_V - 1, Math.max(0, Math.floor((v - V0) / GCELL))) * GC_U + Math.min(GC_U - 1, Math.max(0, Math.floor((u - U0) / GCELL)));
/** Drop radius (m) at which a drop slides down the glass on a parked car; drop evaporation when dry (m/s). */
const RC = 0.0032, EVAP = 0.000016;

interface Drop { u: number; v: number; r: number; vu: number; vv: number; trail: number; wander: number; stick: number }

const VS = /* glsl */ `varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

/** Drops into the water map (additive): RG = the water surface's slope (glass axes), B = cap shape (1 at the top). */
const DROP_VS = /* glsl */ `
  attribute vec4 aDrop; attribute vec2 aDir;
  uniform vec4 uMap;
  varying vec2 vQ; varying float vS; varying vec4 vAxes;
  void main() {
    float r = aDrop.z, s = aDrop.w;
    vec2 q = position.xy;
    float along = q.x > 0.0 ? q.x : q.x * s;   // a running drop trails a tail behind it
    vec2 dir = aDir, perp = vec2(-dir.y, dir.x);
    vec2 g = aDrop.xy + (dir * along + perp * q.y) * r * 1.04;
    vQ = vec2(along, q.y) * 1.04; vS = s; vAxes = vec4(dir, perp);
    gl_Position = vec4(((g - uMap.xy) * uMap.zw) * 2.0 - 1.0, 0.0, 1.0);
  }`;
const DROP_FS = /* glsl */ `
  varying vec2 vQ; varying float vS; varying vec4 vAxes;
  void main() {
    vec2 q = vec2(vQ.x > 0.0 ? vQ.x : vQ.x / vS, vQ.y);
    float d2 = dot(q, q);
    if (d2 >= 1.0) discard;
    // a cap h = 0.58 r (1 - d^2): its slope points to the top, 1.15 at the rim (~49 deg contact angle)
    vec2 sl = -1.15 * vec2(vQ.x > 0.0 ? q.x : q.x / vS, q.y);
    gl_FragColor = vec4(vAxes.xy * sl.x + vAxes.zw * sl.y, 1.0 - d2, 0.0);
  }`;

/** The age map, one step: + dt everywhere, 0 wherever a blade passed this frame. */
const AGE_FS = /* glsl */ `
  #define tex0(s, uv) textureLod(s, uv, 0.0)
  uniform sampler2D tPrev; uniform float uDt; uniform float uInit;
  uniform vec4 uPiv[2]; uniform vec4 uSw[2]; uniform vec4 uMap;
  varying vec2 vUv;
  void main() {
    float age = uInit > 0.5 ? ${AGE_MAX.toFixed(1)} : tex0(tPrev, vUv).r + uDt;
    vec2 g = uMap.xy + vUv / uMap.zw;
    for (int i = 0; i < 2; i++) {
      vec4 P = uPiv[i], S = uSw[i];   // pivot (u, v), blade offset, _ / swept angles a0..a1, blade from..to
      if (S.x == S.y) continue;
      vec2 p = g - P.xy;
      float x = sqrt(max(dot(p, p) - P.z * P.z, 1e-8));
      if (x < S.z - 0.004 || x > S.w + 0.004) continue;
      float phi = atan(p.y, p.x) - atan(P.z, x), pad = 0.006 / max(x, 0.05);
      if (phi >= min(S.x, S.y) - pad && phi <= max(S.x, S.y) + pad) age = 0.0;
    }
    gl_FragColor = vec4(min(age, ${AGE_MAX.toFixed(1)}), 0.0, 0.0, 1.0);
  }`;
/** Running drops sweep their path clean (MIN-blended zeros). */
const SPLAT_VS = /* glsl */ `
  attribute vec3 aSplat; uniform vec4 uMap;
  void main() { vec2 g = aSplat.xy + position.xy * aSplat.z; gl_Position = vec4(((g - uMap.xy) * uMap.zw) * 2.0 - 1.0, 0.0, 1.0); }`;
const SPLAT_FS = /* glsl */ `void main() { gl_FragColor = vec4(0.0); }`;

const COMPOSITE = /* glsl */ `
  #define tex0(s, uv) textureLod(s, uv, 0.0)
  uniform sampler2D tDiffuse; uniform highp sampler2D tDepth; uniform sampler2D tWater; uniform sampler2D tAge;
  uniform mat4 uVP; uniform mat4 uInvVP; uniform mat4 uW2S; uniform mat4 uS2W;
  uniform vec3 uEye; uniform vec3 uFwd; uniform vec2 uNearFar; uniform float uHasDepth; uniform vec2 uRes; uniform float uPxA;
  uniform float uK; uniform vec2 uBeads; uniform float uFilm; uniform float uTime; uniform float uFlow; uniform float uNight;
  uniform float uGlint; uniform vec4 uMap; uniform vec4 uPivC[2]; uniform float uWetK;
  varying vec2 vUv;

  const float GA = ${GLASS.A}, GB = ${GLASS.B}, GC = ${GLASS.C}, GD = ${GLASS.D}, ZB = ${GLASS.zBot}, ZT = ${GLASS.zTop}, VK = ${GLASS.vk};

  float luma(vec3 c) { return dot(c, vec3(0.2126, 0.7152, 0.0722)); }
  float linD(float d) { float n = uNearFar.x, f = uNearFar.y; return 2.0 * n * f / (f + n - (d * 2.0 - 1.0) * (f - n)); }
  vec3 rayW(vec2 uv) { vec4 h = uInvVP * vec4(uv * 2.0 - 1.0, 1.0, 1.0); return normalize(h.xyz / h.w - uEye); }
  vec2 toUv(vec3 dirW) { vec4 c = uVP * vec4(uEye + dirW * 40.0, 1.0); return c.xy / c.w * 0.5 + 0.5; }
  // distance along a shell-frame ray to the windscreen (y = GA + GB z + GC z^2 + GD x^2), < 0: none
  float hitGlass(vec3 o, vec3 d) {
    float a = GC * d.z * d.z + GD * d.x * d.x;
    float b = GB * d.z + 2.0 * GC * o.z * d.z + 2.0 * GD * o.x * d.x - d.y;
    float c = GA + GB * o.z + GC * o.z * o.z + GD * o.x * o.x - o.y;
    if (abs(a) < 1e-7) return -c / b;
    float disc = b * b - 4.0 * a * c;
    if (disc < 0.0) return -1.0;
    float s = sqrt(disc), t1 = (-b - s) / (2.0 * a), t2 = (-b + s) / (2.0 * a);
    float t = min(t1, t2);
    return t > 0.0 ? t : max(t1, t2);
  }
  float edgeOf(vec3 p) {
    float hw = 0.7 - 0.22 * max(0.0, p.y - 1.0);
    return max(max(abs(p.x) - hw, p.z - ZB), max(ZT - p.z, 0.96 - p.y));
  }
  // the view out through the glass along a world direction: false where the cabin is in the way there
  bool clearAt(vec2 uv, vec3 dirW, vec3 o) {
    if (any(lessThan(uv, vec2(0.002))) || any(greaterThan(uv, vec2(0.998)))) return false;
    vec3 d = mat3(uW2S) * dirW;
    float t = hitGlass(o, d);
    if (t <= 0.0 || edgeOf(o + t * d) > 0.0) return false;
    return uHasDepth < 0.5 || linD(tex0(tDepth, uv).r) > t * dot(dirW, uFwd) - 0.03;
  }
  vec4 hash4(vec2 p) {
    vec4 q = fract(vec4(p.xyxy) * vec4(0.1031, 0.1030, 0.0973, 0.1099));
    q += dot(q, q.wzxy + 33.33);
    return fract((q.xxyz + q.yzzw) * q.zywx);
  }
  // a layer of beads: cells of 'cs' m, radius r0..r1, each landing at its own phase of a 'per' s period (after a
  // clean it reappears at its next landing); 'den' of the cells hold one
  float beads(vec2 g, float cs, float r0, float r1, float per, float den, float age, float px, float salt, out vec2 slope) {
    slope = vec2(0.0);
    vec2 cg = g / cs, cell = floor(cg), f = cg - cell - 0.5;
    vec4 h = hash4(cell + salt), h2 = hash4(cell * 1.7 + salt + 19.1);
    if (h.x > den) return 0.0;
    float r = mix(r0, r1, h.y * h.y) / cs;
    vec2 c = (h.zw - 0.5) * (1.0 - 2.0 * r) * 0.95;
    if (mod(uTime - h2.x * per, per) > age) return 0.0;
    vec2 q = (f - c) / r;
    float d2 = dot(q, q);
    if (d2 >= 1.0) return 0.0;
    float rp = r * cs / px;   // its radius in pixels: sub-pixel beads fade to nothing (no glitter)
    slope = -1.15 * q * (0.8 + 0.3 * h2.y);
    return smoothstep(0.5, 1.8, rp) * smoothstep(1.0, 1.0 - min(1.0, 1.2 / max(rp, 0.1)), sqrt(d2));
  }
  // highlights seen through water are soft-clipped (by night below the bloom's threshold: lamps glint, never sparkle);
  // ordinary light passes as it is
  vec3 soft(vec3 c) { float l = luma(c), cap = mix(8.0, 1.2, uNight) * uGlint; return l > 1e-4 ? c * min(1.0, cap * (1.0 - exp(-l / cap)) / l) : c; }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    float a = hash4(i).x, b = hash4(i + vec2(1, 0)).x, c = hash4(i + vec2(0, 1)).x, d = hash4(i + vec2(1, 1)).x;
    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
  }

  void main() {
    vec4 base = tex0(tDiffuse, vUv);
    gl_FragColor = base;
    vec3 dW = rayW(vUv);
    vec3 o = (uW2S * vec4(uEye, 1.0)).xyz, d = mat3(uW2S) * dW;
    float t = hitGlass(o, d);
    if (t <= 0.0 || t > 4.0) return;
    vec3 p = o + t * d;
    float edge = edgeOf(p);
    if (edge > 0.0) return;
    float zg = t * dot(dW, uFwd);
    if (uHasDepth > 0.5 && linD(tex0(tDepth, vUv).r) < zg - 0.03) return;   // the cabin is in front
    float inner = smoothstep(0.0, -0.025, edge);
    vec2 g = vec2(p.x, (ZB - p.z) * VK);
    vec2 mu = (g - uMap.xy) * uMap.zw;
    float age = tex0(tAge, mu).r;
    // glass axes and normal (shell frame), and metres of glass per pixel here
    float yz = GB + 2.0 * GC * p.z;
    vec3 eU = normalize(vec3(1.0, 2.0 * GD * p.x, 0.0)), eV = normalize(vec3(0.0, -yz, -1.0));
    vec3 nS = normalize(vec3(-2.0 * GD * p.x, 1.0, -yz));
    float px = t * uPxA / sqrt(max(abs(dot(d, nS)), 0.05));

    // drops (the simulation's) and beads; the drops hide the beads under them
    vec4 w = tex0(tWater, mu);
    float dm = smoothstep(0.0, 0.08, w.b);
    vec2 s1, s2;
    vec2 gb = g + vec2(0.0, -uFlow);
    float b1 = beads(gb, 0.0072, 0.0007, 0.0023, 2.6, uBeads.x, age, px, 3.1, s1);
    float b2 = beads(gb + 0.37, 0.017, 0.0018, 0.0052, 6.5, uBeads.y, age, px, 11.7, s2);
    float bm = max(b1, b2) * (1.0 - dm);
    vec2 slope = dm > 0.0 ? w.rg : (b2 > b1 ? s2 : s1);
    float m = max(dm, bm) * inner;

    // heavy rain's water film: thickens with the time since this spot was cleared; a slow, flowing ripple and a blur
    float film = uFilm * smoothstep(0.15, 4.0, age) * inner;
    vec3 col = base.rgb;
    if (film > 0.004) {
      vec2 fp = g * vec2(26.0, 18.0) + vec2(0.0, uTime * 0.35 - uFlow * 18.0);
      vec2 fo = vec2(noise(fp) - 0.5, noise(fp + 7.3) - 0.5) * film * 9.0 / uRes;
      vec2 r1 = vec2(1.6, 0.0) * film / uRes * 2.0, r2 = vec2(0.0, 1.6) * film / uRes * 2.0;
      vec2 c0 = vUv + fo;
      vec3 fc = tex0(tDiffuse, c0).rgb * 0.36 + (tex0(tDiffuse, c0 + r1).rgb + tex0(tDiffuse, c0 - r1).rgb
        + tex0(tDiffuse, c0 + r2).rgb + tex0(tDiffuse, c0 - r2).rgb) * 0.16;
      // lights spread into the film: a faint halo (night)
      if (uNight > 0.05) {
        vec3 halo = vec3(0.0);
        for (int i = 0; i < 6; i++) {
          float a = float(i) * 1.0472 + 0.5;
          halo += max(tex0(tDiffuse, vUv + vec2(cos(a), sin(a)) * 11.0 / uRes).rgb - 0.8, 0.0);
        }
        fc += soft(halo) * 0.035 * film * uNight;
      }
      col = mix(col, fc, min(1.0, film * 1.4));
    }
    // just wiped: the blade leaves a thin, streaky film along its arc that dries off within a second
    float fresh = (1.0 - smoothstep(0.0, 0.8, age)) * uWetK * inner;
    if (fresh > 0.01) {
      float r0 = length(g - uPivC[0].xy), r1 = length(g - uPivC[1].xy);
      float rr = (r0 > 0.1 && r0 < 0.7) ? r0 : r1;
      float st = noise(vec2(rr * 260.0, 0.5)) - 0.5 + 0.6 * (noise(vec2(rr * 70.0, 3.1)) - 0.5);
      vec2 off = vec2(0.0, st * fresh * 2.4) / uRes;
      col = mix(col, tex0(tDiffuse, vUv + off).rgb * (1.0 + st * 0.06), fresh * 0.85);
    }

    if (m > 0.002) {
      // a lens: the ray leaves the water bent toward the top of the cap (asin(1.33 sin a) - a), past ~49 deg it
      // reflects back (the dark rim)
      float sl = length(slope), a = atan(sl);
      float sn = 1.33 * sin(a);
      float dev = sn < 1.0 ? asin(sn) - a : 0.62;
      float tir = smoothstep(0.97, 1.03, sn);
      vec3 gS = sl > 1e-5 ? normalize(eU * slope.x + eV * slope.y) : vec3(0.0);
      vec3 gW = mat3(uS2W) * gS;
      vec3 side = gW - dot(gW, dW) * dW;
      vec3 d2 = normalize(dW + side * tan(min(dev, 0.6)));
      vec2 uv2 = toUv(d2);
      if (!clearAt(uv2, d2, o)) {
        d2 = normalize(dW + side * tan(min(dev, 0.6)) * 0.35);
        uv2 = toUv(d2);
        if (!clearAt(uv2, d2, o)) uv2 = vUv;
      }
      vec2 bl = vec2(1.2, 0.9) / uRes;
      vec3 dc = (tex0(tDiffuse, uv2).rgb * 2.0 + tex0(tDiffuse, uv2 + bl).rgb + tex0(tDiffuse, uv2 - bl).rgb
        + tex0(tDiffuse, uv2 + vec2(bl.x, -bl.y)).rgb + tex0(tDiffuse, uv2 - vec2(bl.x, -bl.y)).rgb) / 6.0;
      dc = soft(dc) * 0.97;
      // the rim: reflection of the dim inside, a little of the sky's grey
      vec3 rimC = col * 0.22 + vec3(luma(col) * 0.06);
      dc = mix(dc, rimC, tir);
      col = mix(col, dc, m);
    }
    gl_FragColor = vec4(mix(base.rgb, col, uK), base.a);
  }`;

const _v = new THREE.Vector3(), _q = new THREE.Vector3();

/** The post pass (post.ts adds it right after TAA). Its CPU side is FpGlass (below). */
export class WindscreenPass extends Pass {
  /** Fed by FpGlass each frame. */
  readonly drops: { data: Float32Array; dir: Float32Array; count: number };
  readonly splats: { data: Float32Array; count: number };
  readonly sweep = [new THREE.Vector4(), new THREE.Vector4()];
  readonly pivots = WIPERS.map((w) => new THREE.Vector4(w.pu, w.pv, w.off, 0));
  dt = 0;
  /** The car's body-shell frame (car/shape.ts), world matrix. */
  shell: THREE.Object3D | null = null;
  /** Tests: a camera at the driver's eye (car-root frame) instead of the game's. */
  testEye: { root: THREE.Object3D; eye: number[]; pitch?: number; yaw?: number; fov?: number } | null = null;
  readonly u: Record<string, THREE.IUniform>;
  private quad: FullScreenQuad;
  private water: THREE.WebGLRenderTarget;
  private age: [THREE.WebGLRenderTarget, THREE.WebGLRenderTarget];
  private ageQuad: FullScreenQuad;
  private dropMesh: THREE.Mesh;
  private splatMesh: THREE.Mesh;
  private dropGeo: THREE.InstancedBufferGeometry;
  private splatGeo: THREE.InstancedBufferGeometry;
  private cam0 = new THREE.Camera();
  private needInit = true;

  constructor(private depth: () => THREE.Texture | null) {
    super();
    const map = new THREE.Vector4(U0, V0, 1 / (U1 - U0), 1 / (V1 - V0));
    const rt = (w: number, h: number) => new THREE.WebGLRenderTarget(w, h, {
      type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter,
      wrapS: THREE.ClampToEdgeWrapping, wrapT: THREE.ClampToEdgeWrapping,
    });
    this.water = rt(MAP_W, MAP_H);
    this.age = [rt(AGE_W, AGE_H), rt(AGE_W, AGE_H)];
    // drops: instanced quads into the water map, added up
    const quadPos = new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3);
    this.dropGeo = new THREE.InstancedBufferGeometry();
    this.dropGeo.setAttribute('position', quadPos);
    this.dropGeo.setIndex([0, 1, 2, 0, 2, 3]);
    this.drops = { data: new Float32Array(MAX_DROPS * 4), dir: new Float32Array(MAX_DROPS * 2), count: 0 };
    this.dropGeo.setAttribute('aDrop', new THREE.InstancedBufferAttribute(this.drops.data, 4).setUsage(THREE.DynamicDrawUsage));
    this.dropGeo.setAttribute('aDir', new THREE.InstancedBufferAttribute(this.drops.dir, 2).setUsage(THREE.DynamicDrawUsage));
    this.dropMesh = new THREE.Mesh(this.dropGeo, new THREE.ShaderMaterial({
      uniforms: { uMap: { value: map } }, vertexShader: DROP_VS, fragmentShader: DROP_FS,
      depthTest: false, depthWrite: false, transparent: true,
      blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
      blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneFactor,
    }));
    this.dropMesh.frustumCulled = false;
    this.splatGeo = new THREE.InstancedBufferGeometry();
    this.splatGeo.setAttribute('position', quadPos);
    this.splatGeo.setIndex([0, 1, 2, 0, 2, 3]);
    this.splats = { data: new Float32Array(MAX_SPLATS * 3), count: 0 };
    this.splatGeo.setAttribute('aSplat', new THREE.InstancedBufferAttribute(this.splats.data, 3).setUsage(THREE.DynamicDrawUsage));
    this.splatMesh = new THREE.Mesh(this.splatGeo, new THREE.ShaderMaterial({
      uniforms: { uMap: { value: map } }, vertexShader: SPLAT_VS, fragmentShader: SPLAT_FS,
      depthTest: false, depthWrite: false, transparent: true,
      blending: THREE.CustomBlending, blendEquation: THREE.MinEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
      blendEquationAlpha: THREE.MinEquation, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneFactor,
    }));
    this.splatMesh.frustumCulled = false;
    this.ageQuad = new FullScreenQuad(new THREE.ShaderMaterial({
      uniforms: { tPrev: { value: null }, uDt: { value: 0 }, uInit: { value: 1 }, uPiv: { value: this.pivots }, uSw: { value: this.sweep }, uMap: { value: map } },
      vertexShader: VS, fragmentShader: AGE_FS, depthTest: false, depthWrite: false,
    }));
    this.u = {
      tDiffuse: { value: null }, tDepth: { value: null }, tWater: { value: this.water.texture }, tAge: { value: this.age[0].texture },
      uVP: { value: new THREE.Matrix4() }, uInvVP: { value: new THREE.Matrix4() }, uW2S: { value: new THREE.Matrix4() }, uS2W: { value: new THREE.Matrix4() },
      uEye: { value: new THREE.Vector3() }, uFwd: { value: new THREE.Vector3() }, uNearFar: { value: new THREE.Vector2(0.1, 1000) },
      uHasDepth: { value: 0 }, uRes: { value: new THREE.Vector2(1, 1) }, uPxA: { value: 0.001 },
      uK: { value: 0 }, uBeads: { value: new THREE.Vector2() }, uFilm: { value: 0 }, uTime: { value: 0 }, uFlow: { value: 0 }, uNight: { value: 0 },
      uGlint: { value: 1 }, uMap: { value: map }, uPivC: { value: this.pivots }, uWetK: { value: 0 },
    };
    this.quad = new FullScreenQuad(new THREE.ShaderMaterial({ uniforms: this.u, vertexShader: VS, fragmentShader: COMPOSITE, depthTest: false, depthWrite: false }));
  }

  /** Forget where the glass was cleared (it is as wet as the weather everywhere). */
  resetAge() { this.needInit = true; }

  /** Post.render, before TAA jitters the camera: the view as it really is (and the tests' driver's-eye camera). */
  prepare(cam: THREE.PerspectiveCamera) {
    const te = this.testEye;   // (tests only: held with the pass on or off, so both are timed from the same view)
    if (te) {
      const M = te.root.matrixWorld;
      cam.position.fromArray(te.eye).applyMatrix4(M);
      const p = te.pitch ?? -0.06, y = te.yaw ?? 0;
      _v.set(te.eye[0] + Math.sin(y) * Math.cos(p), te.eye[1] + Math.sin(p), te.eye[2] + Math.cos(y) * Math.cos(p)).applyMatrix4(M);
      _q.set(0, 1, 0).transformDirection(M);
      cam.up.copy(_q); cam.lookAt(_v); cam.up.set(0, 1, 0);
      if (te.fov && cam.fov !== te.fov) { cam.fov = te.fov; cam.updateProjectionMatrix(); }
      cam.updateMatrixWorld();
    }
    if (!this.enabled) return;
    cam.updateMatrixWorld();
    const u = this.u;
    (u.uVP.value as THREE.Matrix4).multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
    (u.uInvVP.value as THREE.Matrix4).copy(u.uVP.value).invert();
    cam.getWorldPosition(u.uEye.value); cam.getWorldDirection(u.uFwd.value);
    (u.uNearFar.value as THREE.Vector2).set(cam.near, cam.far);
    u.uPxA.value = 2 / (cam.projectionMatrix.elements[5] * (u.uRes.value as THREE.Vector2).y);
    if (this.shell) {
      (u.uS2W.value as THREE.Matrix4).copy(this.shell.matrixWorld);
      (u.uW2S.value as THREE.Matrix4).copy(this.shell.matrixWorld).invert();
    }
  }

  setSize(w: number, h: number) { (this.u.uRes.value as THREE.Vector2).set(Math.max(1, w), Math.max(1, h)); }

  render(r: THREE.WebGLRenderer, write: THREE.WebGLRenderTarget, read: THREE.WebGLRenderTarget) {
    const autoClear = r.autoClear, clearAlpha = r.getClearAlpha();
    const cc = _cc; r.getClearColor(cc);
    // the water map: this frame's drops
    r.setRenderTarget(this.water);
    r.setClearColor(0x000000, 0); r.clear(true, false, false);
    r.autoClear = false;
    const n = this.drops.count;
    if (n > 0) {
      const a = this.dropGeo.attributes.aDrop as THREE.InstancedBufferAttribute, b = this.dropGeo.attributes.aDir as THREE.InstancedBufferAttribute;
      a.clearUpdateRanges(); a.addUpdateRange(0, n * 4); a.needsUpdate = true;
      b.clearUpdateRanges(); b.addUpdateRange(0, n * 2); b.needsUpdate = true;
      this.dropGeo.instanceCount = n;
      r.render(this.dropMesh, this.cam0);
    }
    // the age map: older by dt, cleared under the blades, then where drops ran
    const am = this.ageQuad.material as THREE.ShaderMaterial;
    am.uniforms.tPrev.value = this.age[0].texture; am.uniforms.uDt.value = this.dt; am.uniforms.uInit.value = this.needInit ? 1 : 0;
    this.needInit = false;
    r.setRenderTarget(this.age[1]); this.ageQuad.render(r);
    const ns = this.splats.count;
    if (ns > 0) {
      const s = this.splatGeo.attributes.aSplat as THREE.InstancedBufferAttribute;
      s.clearUpdateRanges(); s.addUpdateRange(0, ns * 3); s.needsUpdate = true;
      this.splatGeo.instanceCount = ns;
      r.render(this.splatMesh, this.cam0);
    }
    this.age.reverse();
    r.autoClear = autoClear; r.setClearColor(cc, clearAlpha);
    // the composite
    const u = this.u;
    u.tDiffuse.value = read.texture; u.tAge.value = this.age[0].texture;
    const d = this.depth(); u.tDepth.value = d; u.uHasDepth.value = d ? 1 : 0;
    r.setRenderTarget(this.renderToScreen ? null : write);
    this.quad.render(r);
  }

  dispose() {
    this.water.dispose(); for (const t of this.age) t.dispose();
    this.quad.dispose(); this.ageQuad.dispose(); this.dropGeo.dispose(); this.splatGeo.dispose();
  }
}
const _cc = new THREE.Color();

/** What the glass needs of the rain (world/rain.ts). */
export interface GlassRain { intensity: number; mesh?: THREE.Object3D }
/** What it needs of the car (sim/vehicle.ts Car). */
export interface GlassCar { root: THREE.Object3D; speed: number }

/** The CPU side: the drops' simulation, the wipers, the cabin sound; feeds the pass. */
export class FpGlass {
  readonly wipers: Wipers | null = null;
  readonly sound = new CabinSound();
  /** The shared first-person flag (tests: fpGlass.fp.on / .k). */
  readonly fp = firstPerson;
  /** Tests: drive the drops as if at this speed (m/s), null = the car's. */
  testSpeed: number | null = null;
  readonly drops: Drop[] = [];
  /** 0..1: how wet the glass is (rain on it now or not long ago); the beads' and film's memory of the rain. */
  wet = 0;
  private rainMem = 0;
  private filmMem = 0;
  private time = 0;
  private flow = 0;
  private active = false;
  /** Drops bucketed by 12 mm glass cells (counting sort, rebuilt twice a frame): cellAt -> [start, start + count). */
  private gStart = new Int32Array(GC_U * GC_V + 1);
  private gItems = new Int32Array(MAX_DROPS);
  private gCount = 0;
  private layers: { u: THREE.Vector4; z: number; w: number }[] | null = null;

  constructor(readonly pass: WindscreenPass, private car: GlassCar) {
    const shell = car.root.getObjectByName('car-visual')?.children[0] ?? null;
    if (shell) { this.wipers = new Wipers(shell); pass.shell = shell; }
  }

  /** Every frame (after the rain): `inCar` the player drives this car; `night` 0..1. */
  update(dt: number, rain: GlassRain, inCar: boolean, night: number) {
    dt = Math.min(dt, 0.1);
    const r = rain.intensity, raining = r > 0.01;
    this.wipers?.update(dt, r, inCar);
    this.sound.update(dt, this.wipers, firstPerson.k, inCar);
    this.wet = raining ? Math.min(1, this.wet + dt * 0.4) : Math.max(0, this.wet - dt / 150);
    this.rainMem = raining ? Math.max(r, this.rainMem - dt / 30) : Math.max(0, this.rainMem - dt / 200);
    this.filmMem = raining ? r : Math.max(0, this.filmMem - dt / 25);
    const on = firstPerson.k > 0.001 && inCar && !!this.pass.shell;
    this.cabinRain(rain, inCar && firstPerson.k > 0.5);
    this.pass.enabled = on;
    if (!on) { this.active = false; return; }
    if (!this.active) { this.active = true; this.warm(r); this.pass.resetAge(); }
    const speed = this.testSpeed ?? this.car.speed;
    this.time += dt;
    // fine beads creep up the glass at speed (above ~50 km/h)
    this.flow += dt * 0.07 * THREE.MathUtils.clamp((speed - 14) / 16, 0, 1.5);
    this.step(dt, r, speed);
    this.feed(dt, night);
  }

  /** No rain falling inside the car: in first person the falling streaks' nearest layers (rain/streaks.ts uLayer:
   *  half size, height, fade-in from .. to) only start past the bonnet. */
  private cabinRain(rain: GlassRain, inside: boolean) {
    if (!this.layers && rain.mesh) {
      const L: { u: THREE.Vector4; z: number; w: number }[] = (this.layers = []);
      rain.mesh.traverse((o) => { const v = ((o as THREE.Mesh).material as THREE.ShaderMaterial | undefined)?.uniforms?.uLayer?.value; if (v instanceof THREE.Vector4) L.push({ u: v, z: v.z, w: v.w }); });
    }
    for (const l of this.layers ?? []) { l.u.z = inside ? Math.max(l.z, 2.5) : l.z; l.u.w = inside ? Math.max(l.w, 3.2) : l.w; }
  }

  /** Into first person in the rain: the glass already as wet as it would be. */
  private warm(r: number) {
    this.drops.length = 0; this.gCount = 0; this.gStart.fill(0);
    const n = Math.round(260 * Math.pow(r, 1.1) * this.wet);
    for (let i = 0; i < n; i++) this.land(Math.pow(Math.random(), 2) * 0.0024 + 0.0008);
  }

  /** A raindrop lands somewhere on the glass (merging into a drop it hits). */
  private land(rad: number) {
    let u = 0, v = 0;
    for (let k = 0; k < 6; k++) { u = (Math.random() * 2 - 1) * 0.7; v = Math.random() * GLASS_VTOP; if (glassEdge(u, v) < -0.004) break; }
    const j = this.touching(u, v, rad, -1, 0.9);
    if (j >= 0) { const e = this.drops[j]; e.r = Math.cbrt(e.r ** 3 + rad ** 3); return; }
    if (this.drops.length >= MAX_DROPS) return;
    this.drops.push({ u, v, r: rad, vu: 0, vv: 0, trail: 0, wander: Math.random() * 6.28, stick: Math.random() * 0.5 });
  }

  private rebuildGrid() {
    const S = this.gStart, I = this.gItems, drops = this.drops, n = Math.min(drops.length, MAX_DROPS);
    S.fill(0);
    for (let i = 0; i < n; i++) S[cellOf(drops[i].u, drops[i].v) + 1]++;
    for (let c = 0; c < GC_U * GC_V; c++) S[c + 1] += S[c];
    const fill = this.gFill.length === S.length ? this.gFill : (this.gFill = new Int32Array(S.length));
    fill.set(S);
    for (let i = 0; i < n; i++) I[fill[cellOf(drops[i].u, drops[i].v)]++] = i;
    this.gCount = n;
  }
  private gFill = new Int32Array(0);
  private dead = new Uint8Array(MAX_DROPS);
  private moving: number[] = [];
  /** The first drop (index) within the grid's 3 x 3 cells round (u, v) that a drop of radius r there touches. */
  private touching(u: number, v: number, r: number, skip: number, k: number, dead?: Uint8Array) {
    if (!this.gCount) return -1;
    const cu = Math.min(GC_U - 1, Math.max(0, Math.floor((u - U0) / GCELL))), cv = Math.min(GC_V - 1, Math.max(0, Math.floor((v - V0) / GCELL)));
    const S = this.gStart, I = this.gItems, drops = this.drops;
    for (let b = Math.max(0, cv - 1); b <= Math.min(GC_V - 1, cv + 1); b++) {
      const c0 = b * GC_U + Math.max(0, cu - 1), c1 = b * GC_U + Math.min(GC_U - 1, cu + 1);
      for (let q = S[c0]; q < S[c1 + 1]; q++) {
        const j = I[q];
        if (j === skip || (dead && dead[j])) continue;
        const e = drops[j];
        if (!e) continue;
        const du = e.u - u, dv = e.v - v, s = (e.r + r) * k;
        if (du * du + dv * dv < s * s) return j;
      }
    }
    return -1;
  }

  private step(dt: number, rain: number, speed: number) {
    const drops = this.drops;
    this.rebuildGrid();
    // rain landing: more of it the faster you drive into it
    const fwd = Math.max(0, speed);
    const rate = 260 * Math.pow(rain, 1.2) * (1 + fwd / 7);
    let n = Math.floor(rate * dt + Math.random());
    while (n-- > 0) this.land(0.0009 + 0.0021 * Math.pow(Math.random(), 2) + (Math.random() < 0.08 ? 0.0013 : 0));
    // gravity down the glass against the airflow up it (normalised so 1 = what pins a drop): a drop of RC slides on
    // a parked car; at ~50 km/h the air holds the drops; faster, it drives them up and out toward the pillars
    const air = (fwd / 15) ** 2;
    const splats = this.pass.splats;
    splats.count = 0;
    for (const d of drops) {
      const x = d.r / RC, net = air * x * 1.15 - x * x, thr = 1 + d.stick;
      let tu = 0, tv = 0;
      if (Math.abs(net) > thr) {
        const sp = Math.min(0.9, 0.045 * Math.pow(Math.abs(net) - thr + 0.2, 1.3));
        tv = Math.sign(net) * sp;
        tu = (net > 0 ? 0.6 * sp * (d.u / 0.7) : 0) + Math.sin(d.wander) * sp * 0.35;
        d.wander += (Math.random() - 0.5) * dt * 9;
      }
      const k = Math.min(1, dt * (tv === 0 ? 14 : 6));
      d.vu += (tu - d.vu) * k; d.vv += (tv - d.vv) * k;
      if (Math.random() < dt * 0.6) d.stick = Math.random() * 0.6;   // snags and lets go (stick-slip)
      d.u += d.vu * dt; d.v += d.vv * dt;
      const spd = Math.sqrt(d.vu * d.vu + d.vv * d.vv);
      if (spd > 0.004) {
        if (splats.count < MAX_SPLATS) { const o = splats.count++ * 3; splats.data[o] = d.u; splats.data[o + 1] = d.v; splats.data[o + 2] = d.r * 0.9; }
        d.trail += spd * dt;
        if (d.r > 0.0016 && d.trail > d.r * 1.7) {
          // a bead left behind
          d.trail = 0;
          const rt = d.r * (0.26 + 0.14 * Math.random());
          if (drops.length < MAX_DROPS) drops.push({ u: d.u - (d.vu / spd) * d.r * 1.1, v: d.v - (d.vv / spd) * d.r * 1.1, r: rt, vu: 0, vv: 0, trail: 0, wander: 0, stick: 0.5 + Math.random() * 0.5 });
          d.r = Math.cbrt(Math.max(d.r ** 3 - 0.7 * rt ** 3, 1e-12));
        }
      }
      if (rain < 0.01) d.r -= dt * EVAP;
    }
    // merge the drops that touch (the bigger takes the smaller)
    this.rebuildGrid();
    const dead = this.dead; dead.fill(0, 0, drops.length);
    for (let i = 0; i < drops.length; i++) {
      if (dead[i]) continue;
      const a = drops[i];
      for (let guard = 0; guard < 6; guard++) {
        const j = this.touching(a.u, a.v, a.r, i, 0.85, dead);
        if (j < 0) break;
        const b = drops[j], aBig = a.r >= b.r, big = aBig ? a : b, small = aBig ? b : a;
        const vb = big.r ** 3, vs = small.r ** 3, t = vs / (vb + vs);
        big.u += (small.u - big.u) * t; big.v += (small.v - big.v) * t; big.r = Math.cbrt(vb + vs);
        dead[aBig ? j : i] = 1;
        if (!aBig) break;
      }
    }
    // off the glass, dried up, or under a blade this frame
    const w = this.wipers, moving = this.moving;
    moving.length = 0;
    if (w) for (let k = 0; k < WIPERS.length; k++) if (w.prevAngle[k] !== w.angle[k]) moving.push(k);
    let o = 0;
    for (let i = 0; i < drops.length; i++) {
      const d = drops[i];
      if (dead[i] || d.r < 0.00045 || glassEdge(d.u, d.v) > -0.002) continue;
      let wiped = false;
      for (const k of moving) if (wipedBetween(WIPERS[k], d.u, d.v, w!.prevAngle[k], w!.angle[k])) { wiped = true; break; }
      if (wiped) continue;
      drops[o++] = d;
    }
    drops.length = o;
  }

  /** This frame's drops, blade sweeps and settings to the pass. */
  private feed(dt: number, night: number) {
    const p = this.pass, D = p.drops;
    let n = 0;
    for (const d of this.drops) {
      if (n >= MAX_DROPS) break;
      const spd = Math.sqrt(d.vu * d.vu + d.vv * d.vv), o = n * 4, o2 = n * 2;
      D.data[o] = d.u; D.data[o + 1] = d.v; D.data[o + 2] = d.r; D.data[o + 3] = 1 + Math.min(2.2, spd * 9);
      if (spd > 1e-4) { D.dir[o2] = d.vu / spd; D.dir[o2 + 1] = d.vv / spd; } else { D.dir[o2] = 0; D.dir[o2 + 1] = 1; }
      n++;
    }
    D.count = n;
    const w = this.wipers;
    WIPERS.forEach((s, i) => {
      const [x0, x1] = bladeSpan(s);
      p.sweep[i].set(w ? w.prevAngle[i] : 0, w ? w.angle[i] : 0, x0, x1);
    });
    p.dt = dt;
    const u = p.u, rm = this.rainMem * this.wet, ss = THREE.MathUtils.smoothstep;
    (u.uBeads.value as THREE.Vector2).set(rm > 0.002 ? 0.18 + 0.6 * ss(rm, 0.05, 0.7) : 0, 0.55 * ss(rm, 0.3, 0.95) * this.wet);
    u.uFilm.value = 0.85 * ss(this.filmMem, 0.4, 0.95);
    u.uWetK.value = Math.min(1, rm * 3);
    u.uTime.value = this.time; u.uFlow.value = this.flow;
    u.uNight.value = night; u.uK.value = firstPerson.k;
  }
}
