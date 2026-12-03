// Types for rider.js (ported from VRSA as plain JS): the rider IK on the motorbike and the bike camera.
import type * as THREE from 'three';
import type RAPIER from '@dimforge/rapier3d-compat';
import type { Bike, BikeInput } from './bike.js';
import type { Locomotion } from './locomotion.js';

export class Rider {
  constructor(o: {
    player: THREE.Object3D; charModel: THREE.Object3D; loco: Locomotion;
    scene: THREE.Scene; camera: THREE.PerspectiveCamera; phys: RAPIER.World;
  });
  mounted: Bike | null;
  carYawOff: number;
  look(dx: number, dy?: number): void;
  nextView(dir?: number): void;
  resetCam(): void;
  /** Seat the rider; animate = play the get-on (GTA, ~0.9 s) into the riding pose. */
  mountBike(b: Bike, animate?: boolean): void;
  /** Getting on / off is playing. */
  readonly busy: boolean;
  /** Play the get-off; groundY = the road beside the bike (world y); done once standing (call dismount() then). */
  startDismount(b: Bike, groundY: number, done: (stand: THREE.Vector3) => void): void;
  dismount(): void;
  animateRider(b: Bike, dt: number, input: BikeInput): void;
  /** thr: throttle held (the lens opens a few degrees). */
  bikeCam(dt: number, b: Bike, speed: number, thr?: boolean): void;
}
