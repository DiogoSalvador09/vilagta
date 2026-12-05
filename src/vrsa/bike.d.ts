// Types for bike.js (ported from VRSA as plain JS): arcade superbike with a kinematic controller, its own
// tyre/lean/wheelie/stoppie dynamics, two-wheel suspension and an automatic 6-speed box.
import type * as THREE from 'three';
import type RAPIER from '@dimforge/rapier3d-compat';

export interface BikeGame {
  phys: RAPIER.World;
  scene: THREE.Scene;
  setup?: (m: THREE.Material) => void;
  toast?: (msg: string) => void;
  onBikeCrash?: (b: Bike) => void;
}

export interface BikeInput {
  thr?: boolean | number;
  brk?: boolean | number;
  st?: number;        // +1 left, -1 right
  back?: boolean;     // lean back (wheelie)
  frontLean?: boolean; // lean forward (stoppie with the brake)
  hand?: boolean;     // rear brake slide
}

export class Bike {
  static preload(): Promise<void>;
  /** jump / flight tuning (the test ground's panel; the game uses the defaults) */
  static G: number;
  static landTol: number;
  static launch: number;
  static airTurn: number;
  constructor(game: BikeGame, pos: THREE.Vector3, heading: number, color?: number, kind?: 'sport' | 'dirt');
  readonly kind: 'sport' | 'dirt';
  root: THREE.Group;
  model: THREE.Group;
  seat: THREE.Object3D;
  body: RAPIER.RigidBody;
  col: RAPIER.Collider;
  vel: THREE.Vector2;
  h: number;
  gear?: number;
  rpm?: number;
  pitch: number;
  roll?: number;
  crash: number;
  /** Tyre grip multiplier at the bike (1 = dry asphalt), sim/surface.ts. */
  gripMul: number;
  readonly pos: THREE.Vector3;
  speed(): number;
  /** Engine sound (src/audio/bikeEngine.ts): bike.js calls update() every physics step and shift() on gear changes. */
  audio?: { update(rpm: number, thr: number, gear: number, shifting: boolean): void; shift(d: number): void; setRunning(on: boolean): void; setSpeed?(v: number): void; setPose?(p: { x: number; y: number; z: number }, cam?: unknown, aboard?: boolean): void };
  update(dt: number, input: BikeInput | null): number;
  interp(alpha: number): void;
  place(pos: THREE.Vector3, heading: number): void;
  fall(kind?: 'tumble' | 'high' | 'low'): void;
  /** last crash: 'tumble' (wall / loop / landing), 'high' (high-side flick), 'low' (front tucked) */
  crashKind?: 'tumble' | 'high' | 'low';
  /** +1 / -1: the side the bike goes down on (sign of leanA) */
  downSide?: number;
  leanA: number;
  sync(): void;
}
