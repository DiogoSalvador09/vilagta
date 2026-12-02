// Post-processing with three.js's own addons (pmndrs bloom produced black blocks on this GPU):
// GTAO ambient occlusion, Unreal bloom on true highlights, a warm-highlight / cool-shadow grade with
// extra saturation and contrast, ACES tone mapping (OutputPass), vignette, SMAA.
// Safety: if the composer ever presents black frames, fall back to direct rendering.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { SSRPass } from 'three/addons/postprocessing/SSRPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { SMAAPass } from 'three/addons/postprocessing/SMAAPass.js';

/** HDR sanitize + grade, before tone mapping: kills NaN/Inf, then saturation/contrast/split-tone/vignette. */
const GradeShader = {
  uniforms: { tDiffuse: { value: null }, uSat: { value: 1.16 }, uContrast: { value: 1.06 }, uVignette: { value: 0.42 } },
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
  private gtao: GTAOPass;
  /** Screen-space reflections on selected surfaces (water, roads). */
  readonly ssr: SSRPass;
  /** Objects skipped by the AO pass's extra scene render (skinned crowds are expensive there). */
  readonly skipInAO: THREE.Object3D[] = [];
  private frames = 0;
  private blackFrames = 0;
  private _direct = false;

  constructor(private renderer: THREE.WebGLRenderer, private scene: THREE.Scene, private camera: THREE.PerspectiveCamera) {
    const size = renderer.getSize(new THREE.Vector2());
    const rt = new THREE.WebGLRenderTarget(size.x, size.y, { type: THREE.HalfFloatType });
    this.composer = new EffectComposer(renderer, rt);
    this.composer.addPass(new RenderPass(scene, camera));
    this.gtao = new GTAOPass(scene, camera, size.x, size.y);
    this.gtao.updateGtaoMaterial({ radius: 1.2, distanceExponent: 1.5, thickness: 2.0, scale: 1.0, samples: 8 });
    this.gtao.updatePdMaterial({ samples: 8, rings: 2, radius: 6 });
    this.gtao.blendIntensity = 0.85;
    const gtaoRender = this.gtao.render.bind(this.gtao);
    this.gtao.render = (...args: Parameters<GTAOPass['render']>) => {
      const was = this.skipInAO.map((o) => o.visible);
      this.skipInAO.forEach((o) => (o.visible = false));
      gtaoRender(...args);
      this.skipInAO.forEach((o, i) => (o.visible = was[i]));
    };
    this.composer.addPass(this.gtao);
    this.ssr = new SSRPass({ renderer, scene, camera, width: size.x / 2, height: size.y / 2, selects: [], groundReflector: null });
    this.ssr.thickness = 0.02; this.ssr.maxDistance = 60; this.ssr.opacity = 0.55;
    this.ssr.infiniteThick = false; this.ssr.fresnel = true; this.ssr.distanceAttenuation = true;
    const ssrRender = this.ssr.render.bind(this.ssr);
    this.ssr.render = (...args: Parameters<SSRPass['render']>) => {
      const was = this.skipInAO.map((o) => o.visible);
      this.skipInAO.forEach((o) => (o.visible = false));
      ssrRender(...args);
      this.skipInAO.forEach((o, i) => (o.visible = was[i]));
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
  set directRender(v: boolean) { this._direct = v; this.renderer.toneMapping = THREE.ACESFilmicToneMapping; }

  get aoEnabled() { return this.gtao.enabled; }
  set aoEnabled(v: boolean) { this.gtao.enabled = v; }

  setSize(w: number, h: number) { this.composer.setSize(w, h); this.gtao.setSize(w, h); this.ssr.setSize(w / 2, h / 2); }

  render(_dt: number) {
    if (this._direct) { this.renderer.render(this.scene, this.camera); return; }
    this.composer.render();
    if (this.frames++ < 240 && this.frames > 20 && this.frames % 10 === 0) {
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
}
