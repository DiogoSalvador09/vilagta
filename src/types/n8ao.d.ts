// Types for the parts of n8ao (ISC, github.com/N8python/n8ao) used by src/core/post.ts.
declare module 'n8ao' {
  import type * as THREE from 'three';
  import { Pass } from 'three/addons/postprocessing/Pass.js';
  export class N8AOPass extends Pass {
    constructor(scene: THREE.Scene, camera: THREE.Camera, width?: number, height?: number);
    configuration: {
      aoSamples: number; aoRadius: number; denoiseSamples: number; denoiseRadius: number; distanceFalloff: number;
      intensity: number; denoiseIterations: number; renderMode: 0 | 1 | 2 | 3 | 4; color: THREE.Color;
      gammaCorrection: boolean; screenSpaceRadius: boolean; halfRes: boolean; depthAwareUpsampling: boolean;
      autoRenderBeauty: boolean; colorMultiply: boolean; transparencyAware: boolean; accumulate: boolean;
    };
    setSize(width: number, height: number): void;
    setQualityMode(mode: 'Performance' | 'Low' | 'Medium' | 'High' | 'Ultra'): void;
  }
}
