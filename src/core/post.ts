// Post-processing with three.js's own composer (pmndrs bloom produced black blocks on this GPU):
// N8AO ambient occlusion (ported from VRSA: built from the depth of the one beauty render, half resolution,
// so the city is drawn once per frame, not twice as with GTAO's normal pass), Unreal bloom on true
// highlights, a warm-highlight / cool-shadow grade with extra saturation and contrast, vignette, then tone
// mapping (TonePass: Neutral while the sun is high, AgX from the golden hour on). Anti-aliasing: TAA (taa.ts) on the lit HDR frame, before grade and bloom; SMAA only
// when TAA is off (post.taa.enabled = false, or AO off: TAA needs N8AO's depth).
// Safety: if the composer ever presents black frames, fall back to direct rendering.
import * as THREE from 'three';
import { TAAPass } from './taa';
import { BeamPass } from './beams';
import { WindscreenPass } from './windscreen';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { N8AOPass } from 'n8ao';
import { SSRPass } from 'three/addons/postprocessing/SSRPass.js';
import { FullScreenQuad, Pass } from 'three/addons/postprocessing/Pass.js';
import { CopyShader } from 'three/addons/shaders/CopyShader.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { SMAAPass } from 'three/addons/postprocessing/SMAAPass.js';

const _v1 = new THREE.Vector3(), _v2 = new THREE.Vector3();

/** HDR sanitize + grade, before tone mapping: kills NaN/Inf, then saturation/contrast/split-tone/vignette. */
const GradeShader = {
  uniforms: { tDiffuse: { value: null }, uSat: { value: 1.16 }, uContrast: { value: 1.1 }, uVignette: { value: 0.42 }, uSplit: { value: 1 } },
  vertexShader: /* glsl */ `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse; uniform float uSat; uniform float uContrast; uniform float uVignette; uniform float uSplit; varying vec2 vUv;
    void main() {
      vec3 c = texture2D(tDiffuse, vUv).rgb;
      uvec3 b = floatBitsToUint(c);
      bvec3 special = equal(b & uvec3(0x7f800000u), uvec3(0x7f800000u));
      for (int i = 0; i < 3; i++) if (special[i]) c[i] = 0.0;
      c = clamp(c, 0.0, 32.0);
      float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
      c = max(mix(vec3(l), c, uSat), 0.0);
      c = pow(c / 0.18, vec3(uContrast)) * 0.18;
      float t = smoothstep(0.05, 0.6, l);
      c *= pow(mix(vec3(0.93, 0.99, 1.07), vec3(1.05, 1.0, 0.92), t), vec3(uSplit));
      vec2 d = vUv - 0.5;
      c *= 1.0 - uVignette * smoothstep(0.3, 0.85, length(d * vec2(1.25, 1.0)));
      gl_FragColor = vec4(c, 1.0);
    }`,
};

/**
 * Screen-space light scattering ("god rays", Mitchell, GPU Gems 3 ch. 13): from every pixel, march towards the
 * sun on screen and gather the open sky met on the way (the depth says what is sky; the frame's own sky colour,
 * clamped, is the light). Gaps between houses, trees and lamp posts throw shafts into the haze; the buildings'
 * edges leave darker wedges. Half resolution, 40 jittered taps, then added over the HDR frame, tinted by the sun.
 */
class RaysPass extends Pass {
  readonly sunUV = new THREE.Vector2();
  /** 0 = off; set each frame from the sun (low sun and on-screen = strongest). */
  strength = 0;
  readonly tint = new THREE.Color(1, 0.9, 0.75);
  private rt: THREE.WebGLRenderTarget;
  private march: FullScreenQuad;
  private comp: FullScreenQuad;
  constructor(w: number, h: number, private depth: () => THREE.Texture | null) {
    super();
    this.rt = new THREE.WebGLRenderTarget(Math.max(1, w >> 1), Math.max(1, h >> 1), { type: THREE.HalfFloatType, depthBuffer: false });
    const vs = /* glsl */ `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
    this.march = new FullScreenQuad(new THREE.ShaderMaterial({
      uniforms: { tDiffuse: { value: null }, tDepth: { value: null }, uSun: { value: this.sunUV }, uAspect: { value: w / Math.max(1, h) } },
      vertexShader: vs, depthTest: false, depthWrite: false,
      fragmentShader: /* glsl */ `
        uniform sampler2D tDiffuse; uniform highp sampler2D tDepth; uniform vec2 uSun; uniform float uAspect; varying vec2 vUv;
        void main() {
          const int N = 40;
          vec2 dl = (vUv - uSun) * (0.92 / float(N));
          float j = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
          vec2 p = vUv - dl * j;
          // only the sky round the sun shines (open sky elsewhere would only veil the frame): the shafts are where
          // that glow reaches past the houses and trees, the wedges where it doesn't
          float sum = 0.0, w = 1.0;
          for (int i = 0; i < N; i++) {
            p -= dl;
            if (p.x < 0.0 || p.y < 0.0 || p.x > 1.0 || p.y > 1.0) break;
            float sky = step(0.99999, texture2D(tDepth, p).r);
            vec2 q = (p - uSun) * vec2(uAspect, 1.0);
            float glow = exp(-dot(q, q) * 22.0);
            float l = min(dot(texture2D(tDiffuse, p).rgb, vec3(0.2126, 0.7152, 0.0722)), 2.5);
            sum += l * glow * sky * w;
            w *= 0.965;
          }
          gl_FragColor = vec4(vec3(sum / float(N)), 1.0);
        }`,
    }));
    this.comp = new FullScreenQuad(new THREE.ShaderMaterial({
      uniforms: { tDiffuse: { value: null }, tRays: { value: this.rt.texture }, uK: { value: 0 }, uTint: { value: this.tint } },
      vertexShader: vs, depthTest: false, depthWrite: false,
      fragmentShader: /* glsl */ `
        uniform sampler2D tDiffuse; uniform sampler2D tRays; uniform float uK; uniform vec3 uTint; varying vec2 vUv;
        void main() {
          vec3 r = texture2D(tRays, vUv).rgb;
          float l = dot(r, vec3(0.2126, 0.7152, 0.0722));
          gl_FragColor = vec4(texture2D(tDiffuse, vUv).rgb + uTint * l * uK, 1.0);
        }`,
    }));
  }
  setSize(w: number, h: number) {
    this.rt.setSize(Math.max(1, w >> 1), Math.max(1, h >> 1));
    (this.march.material as THREE.ShaderMaterial).uniforms.uAspect.value = w / Math.max(1, h);
  }
  render(r: THREE.WebGLRenderer, write: THREE.WebGLRenderTarget, read: THREE.WebGLRenderTarget) {
    const d = this.depth();
    const mm = this.march.material as THREE.ShaderMaterial, cm = this.comp.material as THREE.ShaderMaterial;
    mm.uniforms.tDiffuse.value = read.texture; mm.uniforms.tDepth.value = d;
    r.setRenderTarget(this.rt); this.march.render(r);
    cm.uniforms.tDiffuse.value = read.texture; cm.uniforms.uK.value = d ? this.strength : 0;
    r.setRenderTarget(this.renderToScreen ? null : write); this.comp.render(r);
  }
}

/**
 * Tone mapping + sRGB out (in place of OutputPass), blended by daylight: Khronos PBR Neutral while the sun is high
 * (true colour: a deep sky, real terracotta, bright whitewash, where AgX greys and desaturates bright daylight)
 * into AgX from the golden hour on (its soft roll-off is what makes the low sun, the lamps and the night glow).
 */
class TonePass extends Pass {
  readonly uniforms = { tDiffuse: { value: null as THREE.Texture | null }, toneMappingExposure: { value: 1 }, uDay: { value: 0 } };
  /** The player's brightness on top of the sky's exposure (Definições › Ecrã › Brilho; 1 = as lit). */
  exposure = 1;
  private quad: FullScreenQuad;
  constructor() {
    super();
    this.quad = new FullScreenQuad(new THREE.RawShaderMaterial({
      name: 'TonePass', uniforms: this.uniforms, depthTest: false, depthWrite: false,
      vertexShader: /* glsl */ `
        precision highp float;
        uniform mat4 modelViewMatrix; uniform mat4 projectionMatrix;
        attribute vec3 position; attribute vec2 uv; varying vec2 vUv;
        void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: /* glsl */ `
        precision highp float;
        uniform sampler2D tDiffuse; uniform float uDay; varying vec2 vUv;
        #include <tonemapping_pars_fragment>
        #include <colorspace_pars_fragment>
        void main() {
          vec4 c = texture2D(tDiffuse, vUv);
          vec3 a = AgXToneMapping(c.rgb);
          c.rgb = uDay > 0.0 ? mix(a, NeutralToneMapping(c.rgb), uDay) : a;
          gl_FragColor = sRGBTransferOETF(c);
        }`,
    }));
  }
  render(r: THREE.WebGLRenderer, write: THREE.WebGLRenderTarget, read: THREE.WebGLRenderTarget) {
    this.uniforms.tDiffuse.value = read.texture;
    this.uniforms.toneMappingExposure.value = r.toneMappingExposure * this.exposure;
    r.setRenderTarget(this.renderToScreen ? null : write);
    if (this.clear) r.clear();
    this.quad.render(r);
  }
  dispose() { this.quad.material.dispose(); this.quad.dispose(); }
}

export class Post {
  /** The HDR grade (saturation, contrast, split tone, vignette). */
  readonly grade: ShaderPass;
  /** Daytime grade targets (night keeps the base grade): saturation, contrast, split-tone strength. */
  dayGrade = { sat: 1.32, contrast: 1.18, split: 1.9 };
  /** The grade under the daylight (Neutral) tone mapping: it keeps colour by itself, so only a touch. */
  neutralGrade = { sat: 1.0, contrast: 1.05, split: 1.0, vignette: 0.22 };
  /** The tone mapping and sRGB output (Neutral by day blended into AgX). */
  readonly tone: TonePass;
  /** Each frame: blend the grade between the day targets and the base by how much it is day (0..1), and the
   *  tone mapping (with its own grade) by how high the sun is (`tone`, 0..1). */
  setDay(k: number, tone = 0) {
    const u = this.grade.uniforms, L = THREE.MathUtils.lerp, n = this.neutralGrade;
    u.uSat.value = L(L(1.16, this.dayGrade.sat, k), n.sat, tone);
    u.uContrast.value = L(L(1.1, this.dayGrade.contrast, k), n.contrast, tone);
    u.uSplit.value = L(L(1, this.dayGrade.split, k), n.split, tone);
    u.uVignette.value = L(0.42, n.vignette, tone);
    this.tone.uniforms.uDay.value = tone;
  }
  /** Sun shafts (set from the sky each frame: Post.sunRays). */
  readonly rays: RaysPass;
  /** Headlight beams in the rain (beams.ts). */
  readonly beams: BeamPass;
  /** Temporal anti-aliasing (A/B: post.taa.enabled). */
  readonly taa: TAAPass;
  /** Rain on the windscreen in first person (windscreen.ts; right after TAA, so the drops stay crisp). */
  readonly windscreen: WindscreenPass;
  private smaa: SMAAPass;
  readonly composer: EffectComposer;
  readonly bloom: UnrealBloomPass;
  private ao: N8AOPass;
  private plain: RenderPass;
  /** Screen-space reflections on selected surfaces (the wet roads), laid over the AO-shaded frame. */
  readonly ssr: SSRPass;
  private ssrLayer: THREE.WebGLRenderTarget;
  /**
   * Skinned crowds and traffic: left out of the reflection pass's own scene renders (expensive there, and N8AO
   * draws the scene only once, so the AO no longer needs them skipped), but kept in its reflectivity mask so no
   * reflection is painted over a person or a car standing on the road.
   */
  readonly skipInAO: THREE.Object3D[] = [];
  // (frame counter removed: the black-frame check runs only in the loading warm-up now)
  /** Called every frame with the lit HDR frame (after AO, before grade/bloom): the rain keeps a copy for the
   *  wet street's reflections. Draws nothing itself. */
  onBeauty: ((r: THREE.WebGLRenderer, frame: THREE.WebGLRenderTarget) => void) | null = null;
  private blackFrames = 0;
  private _direct = false;

  constructor(private renderer: THREE.WebGLRenderer, private scene: THREE.Scene, private camera: THREE.PerspectiveCamera) {
    const size = renderer.getSize(new THREE.Vector2()).multiplyScalar(renderer.getPixelRatio());
    const rt = new THREE.WebGLRenderTarget(size.x, size.y, { type: THREE.HalfFloatType });
    this.composer = new EffectComposer(renderer, rt);
    // N8AO draws the scene itself (beauty + depth) and shades it; the plain RenderPass stands in when AO is off.
    this.ao = new N8AOPass(scene, camera, size.x, size.y);
    const c = this.ao.configuration;
    c.transparencyAware = false;          // no extra transparency renders of the scene
    c.gammaCorrection = false;            // linear HDR out: the grade and the tone pass come after
    c.halfRes = true;
    c.aoSamples = 16; c.denoiseSamples = 8; c.denoiseRadius = 10;
    c.aoRadius = 2.2; c.distanceFalloff = 1.2; c.intensity = 2.4;
    c.color = new THREE.Color(0.06, 0.05, 0.045);
    this.plain = new RenderPass(scene, camera);
    this.plain.enabled = false;
    this.composer.addPass(this.ao);
    this.composer.addPass(this.plain);
    const tap = new Pass();
    tap.needsSwap = false;
    tap.render = (r: THREE.WebGLRenderer, _w: THREE.WebGLRenderTarget, read: THREE.WebGLRenderTarget) => { this.onBeauty?.(r, read); };
    this.composer.addPass(tap);

    // Reflections (SSRPass). On its own it draws a half-resolution copy of the scene and replaces the frame with
    // it (no AO, half resolution, the skipped crowds gone): here it only makes the reflection layer, which is
    // laid over the incoming full-resolution frame.
    this.ssr = new SSRPass({ renderer, scene, camera, width: size.x / 2, height: size.y / 2, selects: [], groundReflector: null });
    this.ssr.thickness = 0.02; this.ssr.maxDistance = 60; this.ssr.opacity = 0.55;
    this.ssr.infiniteThick = false; this.ssr.fresnel = true; this.ssr.distanceAttenuation = true;
    this.ssr.output = SSRPass.OUTPUT.SSR;
    this.ssr.enabled = false;
    this.ssrLayer = new THREE.WebGLRenderTarget(size.x / 2, size.y / 2, { type: THREE.HalfFloatType });
    const over = new FullScreenQuad(new THREE.ShaderMaterial({
      uniforms: THREE.UniformsUtils.clone(CopyShader.uniforms), vertexShader: CopyShader.vertexShader, fragmentShader: CopyShader.fragmentShader,
      transparent: true, depthTest: false, depthWrite: false,
    }));
    const overMat = over.material as THREE.ShaderMaterial;
    let was: boolean[] = [];
    const setVis = (v: boolean[] | null) => this.skipInAO.forEach((o, i) => (o.visible = v ? v[i] : false));
    const inner = this.ssr as unknown as { _renderMetalness: (...a: unknown[]) => void };
    const metalness = inner._renderMetalness.bind(this.ssr);
    inner._renderMetalness = (...a: unknown[]) => { setVis(was); metalness(...a); setVis(null); };
    const ssrRender = this.ssr.render.bind(this.ssr);
    this.ssr.render = (...args: Parameters<SSRPass['render']>) => {
      const [r, writeBuffer, readBuffer] = args;
      was = this.skipInAO.map((o) => o.visible);
      setVis(null);
      args[1] = this.ssrLayer;
      ssrRender(...args);
      setVis(was);
      r.setRenderTarget(this.ssr.renderToScreen ? null : writeBuffer);
      overMat.uniforms.tDiffuse.value = readBuffer.texture; overMat.blending = THREE.NoBlending; over.render(r);
      overMat.uniforms.tDiffuse.value = this.ssrLayer.texture; overMat.blending = THREE.NormalBlending; over.render(r);
    };
    this.composer.addPass(this.ssr);
    const depth = () => (this.ao.enabled ? (this.ao as unknown as { beautyRenderTarget: THREE.WebGLRenderTarget }).beautyRenderTarget?.depthTexture ?? null : null);
    this.rays = new RaysPass(size.x, size.y, depth);
    this.rays.enabled = false;
    this.composer.addPass(this.rays);
    this.beams = new BeamPass(depth, camera);   // headlight beams in the rain (beams.ts); main.ts turns it on
    this.beams.enabled = false;
    this.composer.addPass(this.beams);
    this.taa = new TAAPass(size.x, size.y, depth);
    this.taa.enabled = new URLSearchParams(location.search).get('taa') !== '0';   // ?taa=0: back to SMAA
    this.taa.movers = () => this.skipInAO;   // crowds and traffic; main.ts adds the player, the car, the bikes
    this.composer.addPass(this.taa);
    this.windscreen = new WindscreenPass(depth);
    this.windscreen.enabled = false;   // FpGlass turns it on in first person
    this.composer.addPass(this.windscreen);
    this.grade = new ShaderPass(GradeShader);
    this.composer.addPass(this.grade);
    this.bloom = new UnrealBloomPass(new THREE.Vector2(size.x, size.y), 0.28, 0.45, 5.0);
    this.composer.addPass(this.bloom);
    this.tone = new TonePass();
    this.composer.addPass(this.tone);
    this.smaa = new SMAAPass();
    this.composer.addPass(this.smaa);
    this.directRender = false;
  }

  get directRender() { return this._direct; }
  set directRender(v: boolean) { this._direct = v; this.renderer.toneMapping = THREE.AgXToneMapping; }

  get aoEnabled() { return this.ao.enabled; }
  set aoEnabled(v: boolean) { this.ao.enabled = v; this.plain.enabled = !v; }

  /**
   * Every material the post chain owns (N8AO, SSR, grade, bloom, output, SMAA, ...), found by walking the passes.
   * Used to compile them in parallel during loading instead of one by one, blocking, on the first frame.
   */
  materials(): THREE.Material[] {
    const out = new Set<THREE.Material>(), seen = new Set<object>();
    const walk = (o: unknown, depth: number) => {
      if (!o || typeof o !== 'object' || seen.has(o) || depth > 4) return;
      seen.add(o);
      if ((o as THREE.Material).isMaterial) { out.add(o as THREE.Material); return; }
      if ((o as THREE.Object3D).isObject3D && !(o as THREE.Mesh).isMesh) return;   // never the scene / cameras
      if (o instanceof THREE.WebGLRenderer || (o as THREE.Texture).isTexture || (o as THREE.WebGLRenderTarget).isWebGLRenderTarget || ArrayBuffer.isView(o)) return;
      for (const v of Array.isArray(o) ? o : Object.values(o)) walk(v, depth + 1);
    };
    for (const p of this.composer.passes) walk(p, 0);
    return [...out];
  }

  setSize(w: number, h: number) { this.composer.setSize(w, h); this.ssr.setSize(w / 2, h / 2); this.ssrLayer.setSize(w / 2, h / 2); }

  /**
   * Sun shafts for this frame: `dir` towards the sun, `k` how much (0 at night / overcast). Strongest when the sun is
   * low and on screen; off (pass skipped) when it is behind the camera.
   */
  sunRays(dir: THREE.Vector3, k: number) {
    const cam = this.camera, f = cam.getWorldDirection(_v1);
    const facing = THREE.MathUtils.smoothstep(f.dot(dir), 0.05, 0.55);
    const low = 1 - 0.55 * THREE.MathUtils.smoothstep(dir.y, 0.35, 0.85);
    const s = k * facing * low * this.raysGain;
    this.rays.enabled = s > 0.002 && !this._direct;
    if (!this.rays.enabled) return;
    _v2.copy(cam.position).addScaledVector(dir, 500).project(cam);
    this.rays.sunUV.set(_v2.x * 0.5 + 0.5, _v2.y * 0.5 + 0.5);
    this.rays.strength = s;
  }
  /** Overall sun-shaft strength (tuning). */
  raysGain = 0.3;

  render(_dt: number) {
    if (this._direct) { this.renderer.render(this.scene, this.camera); return; }
    // TAA: the camera is jittered only for the composer's renders (begin/end); without the AO's depth it can't
    // reproject, so SMAA stands in.
    const taa = this.taa, want = taa.enabled, on = want && this.ao.enabled;
    taa.enabled = on; this.smaa.enabled = !on;
    this.windscreen.prepare(this.camera);   // (the view before the jitter)
    if (on) taa.begin(this.camera); else taa.reset();
    try { this.composer.render(); } finally { taa.end(this.camera); taa.enabled = want; }
  }

  /**
   * Black-frame safety check (falls back to direct rendering if the post chain outputs black). gl.readPixels
   * stalls the CPU until the GPU has finished everything queued, so this ran as 9 forced syncs every 10th frame
   * for the first 240 frames: the ~4 s stutter right after entering the game. Now it is called only from the
   * loading screen's warm-up frames (main.ts), where a stall costs nothing, and never during play.
   */
  checkBlack() {
    if (this._direct) return;
    const gl = this.renderer.getContext();
    const px = new Uint8Array(4);
    let sum = 0;
    for (let i = 1; i <= 3; i++) for (let j = 1; j <= 3; j++) {
      gl.readPixels((gl.drawingBufferWidth * i) >> 2, (gl.drawingBufferHeight * j) >> 2, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
      sum += px[0] + px[1] + px[2];
    }
    if (sum < 10) { if (++this.blackFrames >= 4) { console.warn('post: black frames, falling back to direct rendering'); this.directRender = true; } }
    else this.blackFrames = 0;
  }
}
