// Post-processing with three.js's own composer (pmndrs bloom produced black blocks on this GPU):
// N8AO ambient occlusion (ported from VRSA: built from the depth of the one beauty render, half resolution,
// so the city is drawn once per frame, not twice as with GTAO's normal pass), Unreal bloom on true
// highlights, a warm-highlight / cool-shadow grade with extra saturation and contrast, AgX tone mapping
// (OutputPass), vignette, SMAA.
// Safety: if the composer ever presents black frames, fall back to direct rendering.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { N8AOPass } from 'n8ao';
import { SSRPass } from 'three/addons/postprocessing/SSRPass.js';
import { FullScreenQuad, Pass } from 'three/addons/postprocessing/Pass.js';
import { CopyShader } from 'three/addons/shaders/CopyShader.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { SMAAPass } from 'three/addons/postprocessing/SMAAPass.js';

/** HDR sanitize + grade, before tone mapping: kills NaN/Inf, then saturation/contrast/split-tone/vignette. */
const GradeShader = {
  uniforms: { tDiffuse: { value: null }, uSat: { value: 1.16 }, uContrast: { value: 1.1 }, uVignette: { value: 0.42 } },
  vertexShader: /* glsl */ `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse; uniform float uSat; uniform float uContrast; uniform float uVignette; varying vec2 vUv;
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
      c *= mix(vec3(0.93, 0.99, 1.07), vec3(1.05, 1.0, 0.92), t);
      vec2 d = vUv - 0.5;
      c *= 1.0 - uVignette * smoothstep(0.3, 0.85, length(d * vec2(1.25, 1.0)));
      gl_FragColor = vec4(c, 1.0);
    }`,
};

export class Post {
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
    c.gammaCorrection = false;            // linear HDR out: the grade and OutputPass come after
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
    this.composer.addPass(new ShaderPass(GradeShader));
    this.bloom = new UnrealBloomPass(new THREE.Vector2(size.x, size.y), 0.28, 0.45, 5.0);
    this.composer.addPass(this.bloom);
    this.composer.addPass(new OutputPass());
    this.composer.addPass(new SMAAPass());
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

  render(_dt: number) {
    if (this._direct) { this.renderer.render(this.scene, this.camera); return; }
    this.composer.render();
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
