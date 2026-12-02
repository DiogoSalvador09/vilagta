// Types for retarget.js (ported from VRSA as plain JS): retargets clips between humanoid skeletons by bone mapping.
import type * as THREE from 'three';

export function retargetClips(
  src: THREE.Object3D,
  srcClips: THREE.AnimationClip[],
  tgt: THREE.Object3D,
  names: string[],
  fps?: number,
  opts?: Record<string, unknown>,
): Record<string, THREE.AnimationClip>;
