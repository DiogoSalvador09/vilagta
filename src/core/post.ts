// Post-processing for a modern open-world look: SSAO, bloom on true highlights, ACES tone mapping,
// a warm-highlight / cool-shadow grade with extra saturation and contrast, vignette, SMAA.
// Safety: if the composer ever presents black frames on this GPU, fall back to direct rendering.
import * as THREE from 'three';
import {
  EffectComposer, RenderPass, EffectPass, NormalPass, DepthDownsamplingPass, SSAOEffect, BloomEffect,
  ToneMappingEffect, ToneMappingMode, VignetteEffect, SMAAEffect, SMAAPreset, BlendFunction,
  HueSaturationEffect, BrightnessContrastEffect, Effect,
} from 'postprocessing';

/** Split-tone grade: warm highlights, teal-ish shadows (the sunny "postcard" look). Runs after tone mapping. */
class GradeEffect extends Effect {
  constructor() {
    super('GradeEffect', /* glsl */ `
      uniform float strength;
      void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
        vec3 c = inputColor.rgb;
        float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
        vec3 warm = vec3(1.06, 1.0, 0.9), cool = vec3(0.9, 0.98, 1.07);
        vec3 tint = mix(cool, warm, smoothstep(0.15, 0.75, l));
        c = mix(c, c * tint, strength);
        // gentle S-curve
        c = mix(c, c * c * (3.0 - 2.0 * c), 0.25 * strength);
        outputColor = vec4(c, inputColor.a);
      }`, { uniforms: new Map([['strength', new THREE.Uniform(1)]]) });
  }
}

/** Replaces NaN/Inf (half-float overflow from tiny, very bright specular glints) before bloom spreads them. */
class SanitizeEffect extends Effect {
  constructor() {
    super('SanitizeEffect', /* glsl */ `
      void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
        vec3 c = inputColor.rgb;
        // Bit test: ANGLE/D3D optimises isnan()/isinf() away, this it cannot.
        uvec3 e = floatBitsToUint(c) & uvec3(0x7f800000u);
        if (any(equal(e, uvec3(0x7f800000u)))) c = vec3(0.0);
        outputColor = vec4(min(c, vec3(64.0)), inputColor.a);
      }`);
  }
}

export class Post {
  readonly composer: EffectComposer;
  readonly ssao: SSAOEffect;
  readonly bloom: BloomEffect;
  private aoPass: EffectPass;
  private normalPass: NormalPass;
  private depthDown: DepthDownsamplingPass;
  private frames = 0;
  private blackFrames = 0;
  private _direct = false;

  constructor(private renderer: THREE.WebGLRenderer, private scene: THREE.Scene, private camera: THREE.PerspectiveCamera) {
    this.composer = new EffectComposer(renderer, { frameBufferType: THREE.HalfFloatType, multisampling: 0 });
    this.composer.addPass(new RenderPass(scene, camera));
    this.normalPass = new NormalPass(scene, camera);
    this.depthDown = new DepthDownsamplingPass({ normalBuffer: this.normalPass.texture, resolutionScale: 0.5 });
    this.ssao = new SSAOEffect(camera, this.normalPass.texture, {
      blendFunction: BlendFunction.MULTIPLY,
      normalDepthBuffer: this.depthDown.texture,
      samples: 16, rings: 5,
      worldDistanceThreshold: 60, worldDistanceFalloff: 20,
      worldProximityThreshold: 1.2, worldProximityFalloff: 0.6,
      luminanceInfluence: 0.55,
      radius: 0.08, intensity: 2.0, bias: 0.025, fade: 0.02,
      resolutionScale: 0.5,
    });
    this.composer.addPass(this.normalPass);
    this.composer.addPass(this.depthDown);
    this.aoPass = new EffectPass(camera, this.ssao);
    this.composer.addPass(this.aoPass);
    this.composer.addPass(new EffectPass(camera, new SanitizeEffect()));
    this.bloom = new BloomEffect({ luminanceThreshold: 0.95, luminanceSmoothing: 0.35, intensity: 0.8, mipmapBlur: false, kernelSize: 3 });
    const tone = new ToneMappingEffect({ mode: ToneMappingMode.ACES_FILMIC });
    const sat = new HueSaturationEffect({ saturation: 0.16 });
    const bc = new BrightnessContrastEffect({ contrast: 0.08 });
    const vignette = new VignetteEffect({ offset: 0.3, darkness: 0.42 });
    this.composer.addPass(new EffectPass(camera, this.bloom));
    this.composer.addPass(new EffectPass(camera, tone));
    this.composer.addPass(new EffectPass(camera, sat, bc, new GradeEffect(), vignette));
    this.composer.addPass(new EffectPass(camera, new SMAAEffect({ preset: SMAAPreset.HIGH })));
    this.directRender = false;
  }

  /** Direct = no composer (fallback). Tone mapping then happens in the renderer instead. */
  get directRender() { return this._direct; }
  set directRender(v: boolean) {
    this._direct = v;
    this.renderer.toneMapping = v ? THREE.ACESFilmicToneMapping : THREE.NoToneMapping;
    this.scene.traverse((o) => { const m = (o as THREE.Mesh).material as THREE.Material | undefined; if (m) m.needsUpdate = true; });
  }

  get aoEnabled() { return this.aoPass.enabled; }
  set aoEnabled(v: boolean) { this.aoPass.enabled = v; this.normalPass.enabled = v; this.depthDown.enabled = v; }

  setSize(w: number, h: number) { this.composer.setSize(w, h); }

  render(dt: number) {
    if (this._direct) { this.renderer.render(this.scene, this.camera); return; }
    this.composer.render(dt);
    // Black-frame watchdog for the first seconds: sample the centre of the screen.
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
