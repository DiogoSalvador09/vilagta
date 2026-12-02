// The player car's visual: a procedural modern 5-door hatchback (see car/shape.ts for the body field).
// Contract: returns a root Object3D whose origin is on the ground between the wheels, +z forward,
// plus 4 wheel Object3Ds (FL +x+z, FR -x+z, BL +x-z, BR -x-z) that the physics positions each frame
// (their local origin = wheel centre), and light controls.
import * as THREE from 'three';
import { sampleGrid, zonesAt, surfaceX, surfaceZ, surfaceY, TOP } from './car/shape';
import { surfaceNets } from './car/mesher';
import { makeBodyMaterial, type BodyUniforms } from './car/bodyMaterial';
import { makeWheel } from './car/wheel';
import { makePlate, randomPlate } from './car/plate';
import { nightUniforms } from '../world/lighting';

export interface CarVisual {
  body: THREE.Object3D;
  wheels: THREE.Object3D[];
  /** Optional per-wheel spinning child (when present the pivot only steers). */
  spins?: THREE.Object3D[];
  setBrake(on: boolean): void;
  setHeadlights(on: boolean): void;
  /** Per-frame: eases the lights and follows the day/night cycle. */
  update?(dt: number): void;
}

/** Wheel visuals sit this much inboard of the physics contact point so the tyres stay inside the arches. */
const WHEEL_INSET = 0.024;

const bodyGeos = new Map<number, THREE.BufferGeometry>();
/** Hi-detail body for close cars. */
export const BODY_HI = 0.021;
/** Low-detail body for distant traffic (same zones, coarser shell). */
export const BODY_LO = 0.05;

/** Body shell geometry sampled at grid step `h` (cached). */
export function buildBodyGeometry(h = BODY_HI): THREE.BufferGeometry {
  const hit = bodyGeos.get(h);
  if (hit) return hit;
  const m = surfaceNets(sampleGrid(h));
  const n = m.positions.length / 3;
  const zones = new Float32Array(n * 8);
  for (let i = 0; i < n; i++) zonesAt(m.positions[i * 3], m.positions[i * 3 + 1], m.positions[i * 3 + 2], zones, i * 8);
  const za = new Float32Array(n * 4), zb = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) for (let c = 0; c < 4; c++) { za[i * 4 + c] = zones[i * 8 + c]; zb[i * 4 + c] = zones[i * 8 + 4 + c]; }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(m.positions, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(m.normals, 3));
  g.setAttribute('zoneA', new THREE.BufferAttribute(za, 4));
  g.setAttribute('zoneB', new THREE.BufferAttribute(zb, 4));
  g.setIndex(new THREE.BufferAttribute(m.indices, 1));
  g.computeBoundingSphere();
  bodyGeos.set(h, g);
  return g;
}

let housingGeo: THREE.BufferGeometry | null = null;
/** Door-mirror housing geometry + its transform on each side (shell frame, ground at y = 0). */
export function mirrorParts() {
  if (!housingGeo) {
    const g = new THREE.SphereGeometry(1, 32, 18);
    const p = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) { if (p.getZ(i) < -0.3) p.setZ(i, -0.3); }
    g.scale(0.105, 0.062, 0.078);
    g.computeVertexNormals();
    housingGeo = g;
  }
  const z = 0.5, y = 1.06, xs = surfaceX(1.0, z);
  const mats = [1, -1].map((s) => new THREE.Matrix4().compose(
    new THREE.Vector3(s * (xs + 0.1), y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, s * 0.12, 0)), new THREE.Vector3(1, 1, 1)));
  return { housing: housingGeo, matrices: mats, xs, y, z };
}

let plateMats: THREE.Matrix4[] | null = null;
/** Front and rear number-plate transforms (plate faces +z of its own frame). */
export function plateMatrices(): THREE.Matrix4[] {
  if (plateMats) return plateMats;
  const one = (y: number, dir: 1 | -1) => {
    const zc = surfaceZ(0, y, dir), zt = surfaceZ(0, y + 0.05, dir), zb = surfaceZ(0, y - 0.05, dir);
    const z = zc + dir * 0.006 + (dir > 0 ? Math.max(0, zt - zc, zb - zc) : Math.min(0, zt - zc, zb - zc));
    return new THREE.Matrix4().compose(new THREE.Vector3(0, y, z),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.atan2(zt - zb, 0.1), dir > 0 ? 0 : Math.PI, 0)), new THREE.Vector3(1, 1, 1));
  };
  return (plateMats = [one(0.55, 1), one(0.7, -1)]);
}

/**
 * Build the car synchronously. `groundY` = where the ground sits in the physics body's frame (the body
 * shell is modelled with the ground at y = 0).
 */
export function buildCarVisual(paint: THREE.Color, groundY = 0): CarVisual {
  const root = new THREE.Group();
  root.name = 'car-visual';
  const shell = new THREE.Group();
  shell.position.y = groundY;
  root.add(shell);

  const { mat, uniforms } = makeBodyMaterial(paint);
  const body = new THREE.Mesh(buildBodyGeometry(BODY_HI), mat);
  body.castShadow = true; body.receiveShadow = true;
  shell.add(body);

  const paintMat = new THREE.MeshPhysicalMaterial({ color: paint, metalness: 0.05, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.035 });
  const gloss = new THREE.MeshPhysicalMaterial({ color: 0x0a0a0b, metalness: 0, roughness: 0.15, clearcoat: 1, clearcoatRoughness: 0.04 });
  const mirrorGlass = new THREE.MeshStandardMaterial({ color: 0x9aa0a6, metalness: 1, roughness: 0.03 });

  // Door mirrors.
  const mp = mirrorParts();
  const mirrorFace = new THREE.CircleGeometry(1, 32);
  mirrorFace.scale(0.095, 0.052, 1);
  [1, -1].forEach((s, i) => {
    const g = new THREE.Group();
    mp.matrices[i].decompose(g.position, g.quaternion, g.scale);
    const h = new THREE.Mesh(mp.housing, gloss); h.castShadow = true;
    const f = new THREE.Mesh(mirrorFace, mirrorGlass); f.position.z = -0.3 * 0.078 - 0.002; f.rotation.y = Math.PI;
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.03, 0.05), gloss);
    arm.position.set(-s * 0.075, -0.03, 0.01);
    g.add(h, f, arm);
    shell.add(g);
  });

  // Flush door handles.
  const handleGeo = new THREE.CapsuleGeometry(0.014, 0.11, 4, 12);
  handleGeo.rotateX(Math.PI / 2);
  handleGeo.scale(0.6, 1, 1);
  for (const s of [1, -1] as const) for (const z of [0.12, -0.95]) {
    const y = 0.925;
    const hm = new THREE.Mesh(handleGeo, paintMat);
    hm.position.set(s * (surfaceX(y, z) + 0.002), y, z);
    shell.add(hm);
  }

  // Number plates.
  const plateText = randomPlate();
  for (const m of plateMatrices()) {
    const p = makePlate(plateText);
    m.decompose(p.position, p.quaternion, p.scale);
    shell.add(p);
  }

  // Shark-fin antenna.
  {
    const fin = new THREE.ConeGeometry(0.03, 0.06, 18);
    fin.scale(0.8, 1, 2.6);
    const m = new THREE.Mesh(fin, gloss);
    m.position.set(0, surfaceY(0, -1.3) + 0.022, -1.3);
    m.rotation.x = -0.25;
    shell.add(m);
  }

  // Wheels.
  const wheels: THREE.Object3D[] = [], spins: THREE.Object3D[] = [];
  for (const side of [1, -1, 1, -1] as const) {
    const w = makeWheel(side);
    w.pivot.children[0].position.x = -side * WHEEL_INSET;
    root.add(w.pivot);
    wheels.push(w.pivot); spins.push(w.spin);
  }

  // Headlight beams (always in the scene so the light count never changes; dark by day).
  const beams: THREE.SpotLight[] = [];
  for (const s of [1, -1]) {
    const L = new THREE.SpotLight(0xfff1dc, 0, 70, 0.48, 0.55, 1.4);
    L.position.set(s * 0.6, groundY + 0.68, 2.0);
    L.target.position.set(s * 0.6, groundY - 0.6, 18);
    L.castShadow = false;
    root.add(L, L.target);
    beams.push(L);
  }

  return makeController(root, wheels, spins, uniforms, beams);
}

function makeController(root: THREE.Group, wheels: THREE.Object3D[], spins: THREE.Object3D[], u: BodyUniforms, beams: THREE.SpotLight[]): CarVisual {
  let brakeTarget = 0, headForce: boolean | null = null;
  return {
    body: root, wheels, spins,
    setBrake(on) { brakeTarget = on ? 1 : 0; },
    setHeadlights(on) { headForce = on; },
    update(dt) {
      const k = Math.min(1, dt * 18);
      u.uBrake.value += (brakeTarget - u.uBrake.value) * k;
      const night = nightUniforms.uNight.value;
      const on = headForce ?? night > 0.3;
      const target = on ? 1 : 0;
      u.uHead.value += (target - u.uHead.value) * Math.min(1, dt * 8);
      u.uTail.value = u.uHead.value;
      u.uDrl.value = 1;
      for (const b of beams) b.intensity = u.uHead.value * 260 * Math.max(0.35, night);
    },
  };
}

export async function loadCarVisual(paint: THREE.Color, groundY = 0): Promise<CarVisual | null> {
  try { return buildCarVisual(paint, groundY); } catch (e) { console.error('car visual failed', e); return null; }
}

// Exposed for debugging tools.
export const carProfile = { TOP };
