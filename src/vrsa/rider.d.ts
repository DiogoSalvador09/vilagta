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
  look(dx: number): void;
  nextView(dir?: number): void;
  resetCam(): void;
  mountBike(b: Bike): void;
  dismount(): void;
  animateRider(b: Bike, dt: number, input: BikeInput): void;
  bikeCam(dt: number, b: Bike, speed: number): void;
}
