// Post-processing: screen-space ambient occlusion, bloom on true highlights, ACES tone mapping, a light
// vignette, then SMAA. Rendering happens in half-float so lamps and the sun can exceed 1 before bloom.
// (N8AO was tried first: with postprocessing 6.39 it output nothing, silently.)
import * as THREE from 'three';
import {
  EffectComposer, RenderPass, EffectPass, NormalPass, DepthDownsamplingPass, SSAOEffect, BloomEffect,
  ToneMappingEffect, ToneMappingMode, VignetteEffect, SMAAEffect, SMAAPreset, BlendFunction,
} from 'postprocessing';

export class Post {
  readonly composer: EffectComposer;
  readonly ssao: SSAOEffect;
  readonly bloom: BloomEffect;
  private aoPass: EffectPass;
  private normalPass: NormalPass;
  private depthDown: DepthDownsamplingPass;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  directRender = true;

  constructor(renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.PerspectiveCamera) {
    this.renderer = renderer;
    this.scene = scene;
    this.camera = camera;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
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
      radius: 0.08, intensity: 2.2, bias: 0.025, fade: 0.02,
      resolutionScale: 0.5,
    });
    this.composer.addPass(this.normalPass);
    this.composer.addPass(this.depthDown);
    this.aoPass = new EffectPass(camera, this.ssao);
    this.composer.addPass(this.aoPass);
    // Disable SSAO by default to avoid GPU driver black-screen issues; toggle with F9.
    this.aoEnabled = false;
    this.bloom = new BloomEffect({ luminanceThreshold: 1.1, luminanceSmoothing: 0.3, intensity: 0.55, mipmapBlur: true, radius: 0.7 });
    const tone = new ToneMappingEffect({ mode: ToneMappingMode.ACES_FILMIC });
    const vignette = new VignetteEffect({ offset: 0.32, darkness: 0.38 });
    this.composer.addPass(new EffectPass(camera, this.bloom, tone, vignette));
    this.composer.addPass(new EffectPass(camera, new SMAAEffect({ preset: SMAAPreset.HIGH })));
  }

  get aoEnabled() { return this.aoPass.enabled; }
  set aoEnabled(v: boolean) { this.aoPass.enabled = v; this.normalPass.enabled = v; this.depthDown.enabled = v; }

  setSize(w: number, h: number) { this.composer.setSize(w, h); }
  render(dt: number) {
    if (this.directRender) this.renderer.render(this.scene, this.camera);
    else this.composer.render(dt);
  }
}
