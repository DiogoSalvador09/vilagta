// Types for locomotion.js (ported from VRSA as plain JS): GTA-style on-foot animation controller for the
// Rocketbox (Bip01) character: phase-locked gait blend space + root-motion start/stop/turn clips + jumps.
import type * as THREE from 'three';

export interface ClipMeta { kind: string; dur: number; speed?: number; mixamo?: boolean; [k: string]: unknown }

export function prepareClips(
  model: THREE.Object3D,
  raw: Record<string, THREE.AnimationClip>,
  kinds: Record<string, string>,
): { clips: Record<string, THREE.AnimationClip>; meta: Record<string, ClipMeta> };

export interface LocoInput {
  dir: THREE.Vector3 | null;
  gait: 'walk' | 'jog' | 'sprint';
  facing: number;
  speed: number;
  grounded: boolean;
  air: number;
  jumpNow: boolean;
  /** Aiming and stepping backwards: the walk cycle runs in reverse. */
  back?: boolean;
  /** Aiming: straight into / out of the walk cycle (no start, stop or turn clips). */
  strafe?: boolean;
  /** Pace multiplier for the run and sprint (on a pitch / court), the clips sped up with it. */
  boost?: number;
}

export class Locomotion {
  constructor(model: THREE.Object3D, clips: Record<string, THREE.AnimationClip>, meta: Record<string, ClipMeta>);
  mixer: THREE.AnimationMixer;
  act: Record<string, THREE.AnimationAction>;
  state: string;
  /** Current blend weight per action (eased toward the target each update). */
  w: Map<THREE.AnimationAction, number>;
  t: number;
  /** In the air: 'hop' (standing), 'leap' (running), 'start' / 'loop' (falling). */
  airPhase: string;
  /** The landing clip, or null for a light landing shaped by the player code. */
  landClip: string | null;
  /** Shared gait-cycle phase (0 = left foot forward, 0.5 = right). */
  phase: number;
  /** Put every gait clip at the shared phase (no blend change). */
  placeGaits(): void;
  reset(): void;
  setTarget(weights: Record<string, number>, fade?: number): void;
  applyWeights(dt: number): void;
  update(dt: number, I: LocoInput): { facing: number; speed: number; rm: THREE.Vector3 | null };
  getUp(pose: THREE.AnimationAction): void;
}
