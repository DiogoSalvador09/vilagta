// Temporal anti-aliasing (replaces SMAA): every frame the camera is shifted by a sub-pixel Halton(2,3) offset,
// and the frame is blended with the last ~10, reprojected to where each pixel was. Thin things that fall between
// pixels (balcony railings, cables, glazing bars, palm fronds, far roof edges) are sampled at 8 positions inside
// each pixel over 8 frames instead of shimmering on and off, and the half-resolution AO noise is averaged away.
//  - Motion: the town is reprojected through the depth and the camera's previous view-projection. Things that move
//    on their own (registered `movers`: the player, the car, bikes, traffic, people, police) are drawn once more
//    into a small velocity buffer (previous model matrix and previous bone matrices), so a passing car or a running
//    player is followed exactly instead of smearing.
//  - Resolve (one full-res pass, linear HDR, before grade/bloom/tone mapping): the current 3x3 is re-centred on the
//    output pixel (Gaussian weights round the jittered sample positions); history is read with a 5-tap Catmull-Rom
//    and clipped to the current neighbourhood's colour spread (variance clip in YCoCg); all of it in a reversible
//    luminance-compressed space (c / (1 + luma)), so a lone bright pixel can't flash or leave trails. Where the
//    history's stored depth disagrees with where the surface should have been (disocclusion), it is dropped.
//  - Sharpen (second pass, also the copy out of the history): AMD CAS-style contrast-adaptive sharpening.
// The jitter is applied only while the post chain renders (Post.render): shadow maps, raycasts, the HUD, the sun
// shafts' sun position, culling and the river mirror all see the camera as it is.
import * as THREE from 'three';
import { FullScreenQuad, Pass } from 'three/addons/postprocessing/Pass.js';

const VS = /* glsl */ `varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

const halton = (i: number, b: number) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; };
/** 8 sub-pixel offsets in pixels, in [-0.5, 0.5]. */
const JITTER = Array.from({ length: 8 }, (_, i) => [halton(i + 1, 2) - 0.5, halton(i + 1, 3) - 0.5]);

const RESOLVE = /* glsl */ `
  uniform sampler2D tCur; uniform sampler2D tHist; uniform highp sampler2D tDepth; uniform sampler2D tVel;
  uniform vec2 uSize; uniform vec2 uJitter; uniform vec2 uNearFar;
  uniform mat4 uInvVP; uniform mat4 uPrevVP;
  uniform float uHistory; uniform float uFeedback; uniform float uStillFeedback; uniform float uGamma; uniform float uFilter; uniform float uReject;
  uniform int uDebug;
  varying vec2 vUv;

  float luma(vec3 c) { return dot(c, vec3(0.2126, 0.7152, 0.0722)); }
  // NaN / Inf to 0, capped like the grade (one bad pixel would otherwise live in the history for ever)
  vec3 clean(vec3 c) {
    bvec3 bad = equal(floatBitsToUint(c) & uvec3(0x7f800000u), uvec3(0x7f800000u));
    return clamp(mix(c, vec3(0.0), vec3(bad)), 0.0, 32.0);
  }
  vec3 toT(vec3 c) { return c / (1.0 + luma(c)); }
  vec3 fromT(vec3 t) { return t / max(1.0 - luma(t), 1e-3); }
  vec3 toY(vec3 c) { return vec3(0.25 * c.r + 0.5 * c.g + 0.25 * c.b, 0.5 * c.r - 0.5 * c.b, -0.25 * c.r + 0.5 * c.g - 0.25 * c.b); }
  vec3 fromY(vec3 c) { return vec3(c.x + c.y - c.z, c.x + c.z, c.x - c.y - c.z); }
  float lin(float d) { float n = uNearFar.x, f = uNearFar.y; return 2.0 * n * f / (f + n - (d * 2.0 - 1.0) * (f - n)); }

  // Catmull-Rom from 5 bilinear taps (Jimenez): sharp history, no bilinear blur build-up when the view moves
  vec3 historyCR(vec2 uv) {
    vec2 sp = uv * uSize, t1 = floor(sp - 0.5) + 0.5, f = sp - t1;
    vec2 w0 = f * (-0.5 + f * (1.0 - 0.5 * f)), w1 = 1.0 + f * f * (-2.5 + 1.5 * f);
    vec2 w2 = f * (0.5 + f * (2.0 - 1.5 * f)), w3 = f * f * (-0.5 + 0.5 * f);
    vec2 w12 = w1 + w2, t12 = (t1 + w2 / w12) / uSize, t0 = (t1 - 1.0) / uSize, t3 = (t1 + 2.0) / uSize;
    vec3 r = texture2D(tHist, vec2(t12.x, t0.y)).rgb * (w12.x * w0.y)
           + texture2D(tHist, vec2(t0.x, t12.y)).rgb * (w0.x * w12.y)
           + texture2D(tHist, t12).rgb * (w12.x * w12.y)
           + texture2D(tHist, vec2(t3.x, t12.y)).rgb * (w3.x * w12.y)
           + texture2D(tHist, vec2(t12.x, t3.y)).rgb * (w12.x * w3.y);
    float ws = w12.x * w0.y + w0.x * w12.y + w12.x * w12.y + w3.x * w12.y + w12.x * w3.y;
    return max(r / ws, 0.0);
  }
  vec3 clipBox(vec3 q, vec3 lo, vec3 hi) {
    vec3 c = 0.5 * (hi + lo), e = 0.5 * (hi - lo) + 1e-5, v = q - c, u = abs(v / e);
    float m = max(u.x, max(u.y, u.z));
    return m > 1.0 ? c + v / m : q;
  }

  void main() {
    ivec2 ip = ivec2(gl_FragCoord.xy), last = ivec2(uSize) - 1;
    vec3 cs[9];
    vec3 m1 = vec3(0.0), m2 = vec3(0.0);
    float dNear = 1.0, dFar = 0.0;
    int ni = 4;
    for (int i = 0; i < 9; i++) {
      ivec2 q = clamp(ip + ivec2(i % 3 - 1, i / 3 - 1), ivec2(0), last);
      vec3 c = toY(toT(clean(texelFetch(tCur, q, 0).rgb)));
      cs[i] = c; m1 += c; m2 += c * c;
      float d = texelFetch(tDepth, q, 0).r;
      if (d < dNear) { dNear = d; ni = i; }
      dFar = max(dFar, d);
    }
    // a wider look for the nearest depth (thin bars that the jitter moves in and out of the 3x3)
    float dWide = dNear;
    dWide = min(dWide, texelFetch(tDepth, clamp(ip + ivec2(2, 0), ivec2(0), last), 0).r);
    dWide = min(dWide, texelFetch(tDepth, clamp(ip + ivec2(-2, 0), ivec2(0), last), 0).r);
    dWide = min(dWide, texelFetch(tDepth, clamp(ip + ivec2(0, 2), ivec2(0), last), 0).r);
    dWide = min(dWide, texelFetch(tDepth, clamp(ip + ivec2(0, -2), ivec2(0), last), 0).r);
    vec3 mean = m1 / 9.0, sigma = sqrt(max(m2 / 9.0 - mean * mean, 0.0));
    float near = lin(dNear), far = lin(dFar), span = far - near;

    // Where this pixel was last frame, from the nearest surface round it (edges move with the foreground):
    // a mover's own velocity where one is drawn there, else the camera's motion through the depth.
    ivec2 nq = clamp(ip + ivec2(ni % 3 - 1, ni / 3 - 1), ivec2(0), last);
    vec4 mv = texelFetch(tVel, nq, 0);
    bool mover = mv.b > 0.0 && abs(mv.b - near) < 0.02 * near + 0.05;
    vec2 puv; float expect, unknown = 0.0;
    if (mover && mv.a >= 0.0) { puv = vUv - mv.rg; expect = mv.a; }
    else {
      vec4 h = uInvVP * vec4(vUv * 2.0 - 1.0, dNear * 2.0 - 1.0, 1.0);
      vec4 pc = uPrevVP * vec4(h.xyz / h.w, 1.0);
      puv = pc.w > 0.0 ? pc.xy / pc.w * 0.5 + 0.5 : vec2(-1.0);
      expect = pc.w;
      if (mover) unknown = 1.0;   // a mover whose motion isn't known (instanced): keep little history
    }
    bool on = all(greaterThanEqual(puv, vec2(0.0))) && all(lessThanEqual(puv, vec2(1.0)));
    float px = length((vUv - puv) * uSize);

    // depth check: the history's nearest depth there against the depths this surface could have had then
    float hd = texelFetch(tHist, clamp(ivec2(puv * uSize), ivec2(0), last), 0).a;
    float lo = min(expect, lin(dWide) + expect - near) - 0.5 * span - 0.03 * expect - 0.05;
    float hi = expect + 1.5 * span + 0.03 * expect + 0.05;
    float miss = max(lo - hd, hd - hi) / max(expect, 0.3);
    float rej = max(smoothstep(0.0, 0.04, miss) * uReject, unknown * 0.7);

    // still pixels average a little longer (fine railings settle); fast moves keep a little less (each resample softens)
    float fb = mix(uStillFeedback, uFeedback, smoothstep(0.05, 0.5, px)) * (1.0 - 0.2 * smoothstep(2.0, 40.0, px));
    float hw = on ? uHistory * fb * (1.0 - rej) : 0.0;

    // the current frame re-centred on the output pixel: sample (x, y) shows the scene at (x, y) - jitter; where
    // the history is dropped the filter widens (soft instead of jagged edges on what just appeared)
    float k = mix(uFilter, 1.4, 1.0 - hw / max(fb, 1e-3));
    vec3 acc = vec3(0.0); float wsum = 0.0;
    for (int i = 0; i < 9; i++) {
      vec2 o = vec2(float(i % 3 - 1), float(i / 3 - 1)) - uJitter;
      float w = exp(-k * dot(o, o));
      acc += cs[i] * w; wsum += w;
    }
    vec3 cur = acc / wsum;

    vec3 hist = toY(toT(clean(historyCR(on ? puv : vUv))));
    // clip to the colour spread round the pixel; a still view (no reprojection error) keeps a looser box
    float g = mix(uGamma * 1.25, uGamma, smoothstep(0.1, 1.5, px)) * (1.0 - 0.3 * rej);
    vec3 lo3 = min(mean - g * sigma, cur), hi3 = max(mean + g * sigma, cur);
    hist = clipBox(hist, lo3, hi3);

    vec3 res = fromT(fromY(mix(cur, hist, hw)));
    if (uDebug == 1) res = vec3(rej, mover ? 1.0 : 0.0, hw) * 0.6;
    gl_FragColor = vec4(clean(res), near);
  }`;

// Contrast-adaptive sharpening (after AMD FidelityFX CAS), per channel on c / (1 + c): undoes the softness of the
// re-centring filter and of the history resampling without haloing high-contrast edges.
const SHARPEN = /* glsl */ `
  uniform sampler2D tSrc; uniform highp sampler2D tDepth; uniform sampler2D tVel;
  uniform mat4 uInvVP; uniform mat4 uPrevVP; uniform float uSharp; uniform float uMotionSharp; varying vec2 vUv;
  vec3 T(vec3 c) { return c / (1.0 + c); }
  vec3 at(ivec2 p, ivec2 last) { return T(texelFetch(tSrc, clamp(p, ivec2(0), last), 0).rgb); }
  void main() {
    ivec2 p = ivec2(gl_FragCoord.xy), last = textureSize(tSrc, 0) - 1;
    vec3 e = at(p, last);
    // how far this pixel slid since last frame (a mover's own velocity, else the camera's): moving pixels were
    // resampled from the history and get more sharpening
    vec2 size = vec2(last + 1);
    vec4 mv = texelFetch(tVel, p, 0);
    vec2 vel;
    if (mv.b > 0.0 && mv.a >= 0.0) vel = mv.rg;
    else {
      vec4 h = uInvVP * vec4(vUv * 2.0 - 1.0, texelFetch(tDepth, p, 0).r * 2.0 - 1.0, 1.0);
      vec4 pc = uPrevVP * vec4(h.xyz / h.w, 1.0);
      vel = pc.w > 0.0 ? vUv - (pc.xy / pc.w * 0.5 + 0.5) : vec2(0.0);
    }
    float sharp = min(1.0, uSharp + uMotionSharp * smoothstep(0.5, 6.0, length(vel * size)));
    if (sharp <= 0.0) { gl_FragColor = vec4(e / max(1.0 - e, 1e-3), 1.0); return; }
    vec3 b = at(p + ivec2(0, 1), last), d = at(p + ivec2(-1, 0), last), f = at(p + ivec2(1, 0), last), h = at(p + ivec2(0, -1), last);
    vec3 mn = min(e, min(min(b, d), min(f, h))), mx = max(e, max(max(b, d), max(f, h)));
    vec3 amp = sqrt(clamp(min(mn, 1.0 - mx) / max(mx, 1e-4), 0.0, 1.0));
    vec3 w = -amp / mix(8.0, 5.0, sharp);
    vec3 r = clamp((e + (b + d + f + h) * w) / (1.0 + 4.0 * w), 0.0, 0.995);
    gl_FragColor = vec4(r / (1.0 - r), 1.0);
  }`;

// Velocity of the movers: where each fragment was last frame (previous model matrix, previous bones), as a
// screen-space offset, with its current and previous view depth (the resolve checks the depth to know the mover
// is what the pixel shows). Instanced movers have no previous instance matrices: marked unknown (a = -1).
const VEL_VS = /* glsl */ `
  #include <common>
  #include <skinning_pars_vertex>
  uniform mat4 uPrevModel; uniform mat4 uCurVP; uniform mat4 uPrevVP;
  #ifdef USE_SKINNING
    uniform highp sampler2D uPrevBones;
    mat4 prevBone(const in float i) {
      int size = textureSize(uPrevBones, 0).x, j = int(i) * 4, x = j % size, y = j / size;
      return mat4(texelFetch(uPrevBones, ivec2(x, y), 0), texelFetch(uPrevBones, ivec2(x + 1, y), 0),
                  texelFetch(uPrevBones, ivec2(x + 2, y), 0), texelFetch(uPrevBones, ivec2(x + 3, y), 0));
    }
  #endif
  varying vec4 vCur; varying vec4 vPrev;
  void main() {
    vec3 cur = position, prev = position;
    #ifdef USE_SKINNING
      vec4 sv = bindMatrix * vec4(position, 1.0);
      vec4 sc = getBoneMatrix(skinIndex.x) * sv * skinWeight.x + getBoneMatrix(skinIndex.y) * sv * skinWeight.y
              + getBoneMatrix(skinIndex.z) * sv * skinWeight.z + getBoneMatrix(skinIndex.w) * sv * skinWeight.w;
      vec4 sp = prevBone(skinIndex.x) * sv * skinWeight.x + prevBone(skinIndex.y) * sv * skinWeight.y
              + prevBone(skinIndex.z) * sv * skinWeight.z + prevBone(skinIndex.w) * sv * skinWeight.w;
      cur = (bindMatrixInverse * sc).xyz; prev = (bindMatrixInverse * sp).xyz;
    #endif
    vec4 lc = vec4(cur, 1.0), lp = vec4(prev, 1.0);
    #ifdef USE_INSTANCING
      lc = instanceMatrix * lc; lp = instanceMatrix * lp;
    #endif
    vec4 wc = modelMatrix * lc;
    vCur = uCurVP * wc; vPrev = uPrevVP * (uPrevModel * lp);
    gl_Position = projectionMatrix * viewMatrix * wc;
  }`;
const VEL_FS = /* glsl */ `
  uniform float uUnknown; varying vec4 vCur; varying vec4 vPrev;
  void main() {
    vec2 c = vCur.xy / vCur.w, p = vPrev.xy / max(vPrev.w, 1e-4);
    gl_FragColor = vec4((c - p) * 0.5, vCur.w, uUnknown > 0.5 ? -1.0 : vPrev.w);
  }`;

const _color = new THREE.Color();
const _v = new THREE.Vector3();

export class TAAPass extends Pass {
  /** History weight per frame (~0.9: the last ~10 frames); `stillFeedback` where the pixel hasn't moved. */
  feedback = 0.9;
  stillFeedback = 0.94;
  /** Variance-clip width in standard deviations (smaller = less ghosting, more shimmer). */
  gamma = 1.1;
  /** Re-centring filter sharpness for the current frame (Gaussian exp(-k d^2); ~Blackman-Harris at 2.3). */
  filter = 3;
  /** How much a depth mismatch drops the history (0..1). */
  reject = 0.85;
  /** CAS sharpening, 0..1 (0 = off), plus `motionSharpness` more while the view moves (history resampling softens). */
  sharpness = 0.45;
  motionSharpness = 0.4;
  /** A camera move larger than this in one frame (m) or a turn larger than `cutAngle` (rad) restarts the history. */
  cutDistance = 12;
  cutAngle = 1.0;
  /** Things that move on their own (their roots); drawn into the velocity buffer when within `moverDist` m. */
  movers: () => Iterable<THREE.Object3D | null | undefined> = () => [];
  moverDist = 250;
  /** 1 = show rejection (red), mover velocity (green), history weight (blue). */
  debug = 0;
  /** This frame's sub-pixel offset, in pixels. */
  readonly jitter = new THREE.Vector2();

  private hist: [THREE.WebGLRenderTarget, THREE.WebGLRenderTarget];
  private vel: THREE.WebGLRenderTarget;
  private velMats: { plain: THREE.ShaderMaterial; skinned: THREE.ShaderMaterial; instanced: THREE.ShaderMaterial };
  private proxies = new WeakMap<THREE.Mesh, { obj: THREE.Mesh; mesh: THREE.Mesh; prev: THREE.Matrix4 }>();
  private prevBones = new WeakMap<THREE.Skeleton, THREE.DataTexture>();
  private seen = new Set<THREE.Skeleton>();
  /** The movers' stand-ins (their matrices are the originals': never recomputed here). */
  private velScene = (() => { const s = new THREE.Scene(); s.matrixWorldAutoUpdate = false; s.matrixAutoUpdate = false; return s; })();
  private resolve: FullScreenQuad;
  private sharpen: FullScreenQuad;
  private w: number;
  private h: number;
  private index = 0;
  private valid = false;
  private vp = new THREE.Matrix4();
  private invVP = new THREE.Matrix4();
  private prevVP = new THREE.Matrix4();
  private prevPos = new THREE.Vector3();
  private prevFwd = new THREE.Vector3();
  private pos = new THREE.Vector3();
  private fwd = new THREE.Vector3();
  private savedP = new THREE.Matrix4();
  private savedPI = new THREE.Matrix4();
  private cam: THREE.PerspectiveCamera | null = null;

  constructor(w: number, h: number, private depth: () => THREE.Texture | null) {
    super();
    this.w = Math.max(1, w); this.h = Math.max(1, h);
    const rt = () => new THREE.WebGLRenderTarget(this.w, this.h, {
      type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter,
      wrapS: THREE.ClampToEdgeWrapping, wrapT: THREE.ClampToEdgeWrapping,
    });
    this.hist = [rt(), rt()];
    this.vel = new THREE.WebGLRenderTarget(this.w, this.h, { type: THREE.HalfFloatType, depthBuffer: true, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
    const velMat = () => new THREE.ShaderMaterial({
      uniforms: { uPrevModel: { value: new THREE.Matrix4() }, uCurVP: { value: this.vp }, uPrevVP: { value: this.prevVP }, uPrevBones: { value: null }, uUnknown: { value: 0 } },
      vertexShader: VEL_VS, fragmentShader: VEL_FS, side: THREE.DoubleSide,
    });
    this.velMats = { plain: velMat(), skinned: velMat(), instanced: velMat() };
    this.velMats.instanced.uniforms.uUnknown.value = 1;
    this.resolve = new FullScreenQuad(new THREE.ShaderMaterial({
      uniforms: {
        tCur: { value: null }, tHist: { value: null }, tDepth: { value: null }, tVel: { value: this.vel.texture },
        uSize: { value: new THREE.Vector2(this.w, this.h) }, uJitter: { value: this.jitter }, uNearFar: { value: new THREE.Vector2(0.1, 1000) },
        uInvVP: { value: this.invVP }, uPrevVP: { value: this.prevVP },
        uHistory: { value: 0 }, uFeedback: { value: this.feedback }, uStillFeedback: { value: this.stillFeedback }, uGamma: { value: this.gamma },
        uFilter: { value: this.filter }, uReject: { value: this.reject }, uDebug: { value: 0 },
      },
      vertexShader: VS, fragmentShader: RESOLVE, depthTest: false, depthWrite: false,
    }));
    this.sharpen = new FullScreenQuad(new THREE.ShaderMaterial({
      uniforms: {
        tSrc: { value: null }, tDepth: { value: null }, tVel: { value: this.vel.texture }, uInvVP: { value: this.invVP }, uPrevVP: { value: this.prevVP },
        uSharp: { value: this.sharpness }, uMotionSharp: { value: this.motionSharpness },
      },
      vertexShader: VS, fragmentShader: SHARPEN, depthTest: false, depthWrite: false,
    }));
  }

  /** Forget the history (camera cut, resize, toggled on). */
  reset() { this.valid = false; }

  /**
   * Before the frame's renders: note the camera's real view-projection, restart on a cut, then shift the projection
   * by this frame's sub-pixel offset. `end` must follow (the rest of the game never sees the jitter).
   */
  begin(cam: THREE.PerspectiveCamera) {
    cam.updateMatrixWorld();
    const m = cam.matrixWorld.elements;
    this.pos.set(m[12], m[13], m[14]);
    this.fwd.set(-m[8], -m[9], -m[10]).normalize();
    if (this.pos.distanceTo(this.prevPos) > this.cutDistance || this.fwd.dot(this.prevFwd) < Math.cos(this.cutAngle)) this.valid = false;
    this.vp.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
    this.invVP.copy(this.vp).invert();
    this.index = (this.index + 1) % JITTER.length;
    const [jx, jy] = JITTER[this.index];
    this.jitter.set(jx, jy);
    this.savedP.copy(cam.projectionMatrix); this.savedPI.copy(cam.projectionMatrixInverse);
    const e = cam.projectionMatrix.elements;
    e[8] -= (2 * jx) / this.w; e[9] -= (2 * jy) / this.h;   // the image moves by (+jx, +jy) pixels
    cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
    (this.resolve.material as THREE.ShaderMaterial).uniforms.uNearFar.value.set(cam.near, cam.far);
    this.cam = cam;
  }

  /** After the frame's renders: the camera's own projection back, this view kept for the next frame. */
  end(cam: THREE.PerspectiveCamera) {
    if (this.cam !== cam) return;
    this.cam = null;
    cam.projectionMatrix.copy(this.savedP); cam.projectionMatrixInverse.copy(this.savedPI);
    this.prevVP.copy(this.vp);
    this.prevPos.copy(this.pos); this.prevFwd.copy(this.fwd);
  }

  setSize(w: number, h: number) {
    this.w = Math.max(1, w); this.h = Math.max(1, h);
    for (const t of this.hist) t.setSize(this.w, this.h);
    this.vel.setSize(this.w, this.h);
    (this.resolve.material as THREE.ShaderMaterial).uniforms.uSize.value.set(this.w, this.h);
    this.valid = false;
  }

  /**
   * The movers into the velocity buffer (with the jittered camera, so they line up with the frame's depth). Each
   * mover mesh gets a stand-in that shares its geometry, world matrix and skeleton, drawn with the velocity
   * material in a small scene of its own.
   */
  private renderVelocity(r: THREE.WebGLRenderer, cam: THREE.PerspectiveCamera) {
    const camPos = this.pos, maxD2 = this.moverDist * this.moverDist, seen = this.seen, scene = this.velScene;
    seen.clear();
    scene.children.length = 0;
    for (const root of this.movers()) {
      if (!root) continue;
      root.traverseVisible((o) => {
        const mesh = o as THREE.Mesh;
        if (!mesh.isMesh) return;
        let px = this.proxies.get(mesh);
        if (!px) { px = this.proxy(mesh); this.proxies.set(mesh, px); }
        const mm = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material;
        if (this.valid && mm && mm.visible && mm.depthWrite && mm.colorWrite
          && _v.setFromMatrixPosition(mesh.matrixWorld).distanceToSquared(camPos) < maxD2) {
          if ((mesh as THREE.InstancedMesh).isInstancedMesh) (px.obj as THREE.InstancedMesh).count = (mesh as THREE.InstancedMesh).count;
          px.obj.parent = scene; scene.children.push(px.obj);
        } else px.prev.copy(mesh.matrixWorld);
        const sk = (mesh as THREE.SkinnedMesh).isSkinnedMesh ? (mesh as THREE.SkinnedMesh).skeleton : null;
        if (sk) {
          if (!sk.boneTexture) sk.computeBoneTexture();
          if (!this.prevBones.has(sk)) this.prevBones.set(sk, this.boneCopy(sk));
          seen.add(sk);
        }
      });
    }
    const clearAlpha = r.getClearAlpha(), autoClear = r.autoClear; r.getClearColor(_color);
    r.setRenderTarget(this.vel);
    r.setClearColor(0x000000, 0); r.clear(true, true, false);
    if (scene.children.length) { r.autoClear = false; r.render(scene, cam); r.autoClear = autoClear; }
    r.setClearColor(_color, clearAlpha);
    for (const o of scene.children) { const px = this.proxies.get(o.userData.src as THREE.Mesh); px?.prev.copy(px.mesh.matrixWorld); }
    // this frame's bones become the previous ones (after every mesh of a shared skeleton was drawn)
    for (const sk of seen) {
      const pb = this.prevBones.get(sk);
      if (!pb || !sk.boneMatrices) continue;
      if ((pb.image.data as Float32Array).length !== sk.boneMatrices.length) { pb.dispose(); this.prevBones.set(sk, this.boneCopy(sk)); continue; }
      (pb.image.data as Float32Array).set(sk.boneMatrices);
      pb.needsUpdate = true;
    }
  }

  private proxy(mesh: THREE.Mesh) {
    const m = this.velMats;
    let obj: THREE.Mesh;
    if ((mesh as THREE.SkinnedMesh).isSkinnedMesh) {
      const src = mesh as THREE.SkinnedMesh, s = new THREE.SkinnedMesh(src.geometry, m.skinned);
      s.skeleton = src.skeleton; s.bindMode = src.bindMode;
      s.bindMatrix = src.bindMatrix; s.bindMatrixInverse = src.bindMatrixInverse;   // shared: follow the original
      s.frustumCulled = false;
      obj = s;
    } else if ((mesh as THREE.InstancedMesh).isInstancedMesh) {
      const src = mesh as THREE.InstancedMesh, im = new THREE.InstancedMesh(src.geometry, m.instanced, 0);
      im.instanceMatrix = src.instanceMatrix; im.count = src.count; im.frustumCulled = false;
      obj = im;
    } else {
      obj = new THREE.Mesh(mesh.geometry, m.plain);
      obj.frustumCulled = mesh.frustumCulled;
    }
    obj.matrixAutoUpdate = false; obj.matrixWorldAutoUpdate = false;
    obj.matrixWorld = mesh.matrixWorld;   // shared
    obj.userData.src = mesh;
    const px = { obj, mesh, prev: mesh.matrixWorld.clone() };
    const mat = obj.material as THREE.ShaderMaterial;
    const skinned = (mesh as THREE.SkinnedMesh).isSkinnedMesh ? (mesh as THREE.SkinnedMesh) : null;
    obj.onBeforeRender = () => {
      // attached skins: the bones already carry the mesh's world motion (modelMatrix x bindMatrixInverse = I)
      mat.uniforms.uPrevModel.value.copy(skinned && skinned.bindMode === THREE.AttachedBindMode ? mesh.matrixWorld : px.prev);
      if (skinned) mat.uniforms.uPrevBones.value = this.prevBones.get(skinned.skeleton) ?? null;
      mat.uniformsNeedUpdate = true;
    };
    return px;
  }

  private boneCopy(sk: THREE.Skeleton) {
    const src = sk.boneMatrices ?? new Float32Array(16 * 4);
    const size = Math.max(4, Math.ceil(Math.sqrt(src.length / 4)));
    const data = new Float32Array(size * size * 4); data.set(src.subarray(0, data.length));
    const t = new THREE.DataTexture(data, size, size, THREE.RGBAFormat, THREE.FloatType);
    t.needsUpdate = true;
    return t;
  }

  render(r: THREE.WebGLRenderer, write: THREE.WebGLRenderTarget, read: THREE.WebGLRenderTarget) {
    const cam = this.cam;
    if (cam) this.renderVelocity(r, cam);
    const [prev, next] = this.hist;
    const u = (this.resolve.material as THREE.ShaderMaterial).uniforms;
    u.tCur.value = read.texture; u.tHist.value = prev.texture; u.tDepth.value = this.depth();
    u.uHistory.value = this.valid && cam ? 1 : 0;
    u.uFeedback.value = this.feedback; u.uStillFeedback.value = this.stillFeedback; u.uGamma.value = this.gamma;
    u.uFilter.value = this.filter; u.uReject.value = this.reject; u.uDebug.value = this.debug;
    r.setRenderTarget(next); this.resolve.render(r);
    const s = (this.sharpen.material as THREE.ShaderMaterial).uniforms;
    s.tSrc.value = next.texture; s.tDepth.value = u.tDepth.value;
    s.uSharp.value = this.sharpness; s.uMotionSharp.value = cam && this.valid ? this.motionSharpness : 0;
    r.setRenderTarget(this.renderToScreen ? null : write); this.sharpen.render(r);
    this.hist = [next, prev];
    this.valid = !!cam;
  }

  dispose() {
    for (const t of this.hist) t.dispose();
    this.vel.dispose(); this.resolve.dispose(); this.sharpen.dispose();
    for (const m of Object.values(this.velMats)) m.dispose();
  }
}
