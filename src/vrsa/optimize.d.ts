// Types for optimize.js (ported from VRSA): merge a heavy imported model by material, with a simplified far LOD.
import type * as THREE from 'three';

export const optimizerReady: Promise<void>;
export function mergeSubtree(root: THREE.Object3D, key: string, opts?: {
  lodDist?: number; ratios?: number[]; shadow?: boolean; skip?: THREE.Object3D[];
  remap?: ((m: THREE.Material) => THREE.Material) | null;
}): void;
