// The player car's visual: a procedural modern 5-door hatchback (see car/shape.ts for the body field).
// Contract: returns a root Object3D whose origin is on the ground between the wheels, +z forward,
// plus 4 wheel Object3Ds (FL +x+z, FR -x+z, BL +x-z, BR -x-z) that the physics positions each frame
// (their local origin = wheel centre), and light controls.
import * as THREE from 'three';
import { sampleGrid, zonesAt, surfaceX, surfaceZ, surfaceY, TOP, BELT } from './car/shape';
import { surfaceNets } from './car/mesher';
import { makeBodyMaterial, type BodyUniforms } from './car/bodyMaterial';
import { makeWheel } from './car/wheel';
import { makePlate, randomPlate } from './car/plate';
import { nightUniforms } from '../world/lighting';
import { HeadGlow } from './car/headGlow';

export interface CarVisual {
  body: THREE.Object3D;
  wheels: THREE.Object3D[];
  /** Optional per-wheel spinning child (when present the pivot only steers). */
  spins?: THREE.Object3D[];
  setBrake(on: boolean): void;
  setHeadlights(on: boolean): void;
  /** Per-frame: eases the lights and follows the day/night cycle. */
  update?(dt: number): void;
  /** Loose body panels (each mesh in its own pivot group at its hinge, shell frame). */
  panels?: CarPanel[];
  /** The dark inner lining (hidden in first person: from inside it would black out the windows). */
  lining?: THREE.Mesh;
}

export type PanelName = 'bonnet' | 'boot' | 'bumperF' | 'bumperR' | 'doorFL' | 'doorFR' | 'doorRL' | 'doorRR';
export interface CarPanel { name: PanelName; pivot: THREE.Group; mesh: THREE.Mesh; geo: THREE.BufferGeometry }

/** Which panel a body triangle (centroid, shell frame, ground y = 0) belongs to, or null = fixed body. */
function panelAt(x: number, y: number, z: number): PanelName | null {
  const ax = Math.abs(x), top = TOP.at(z);
  if (z > 0.86 && z < 2.04 && ax < 0.7 && y > top - 0.06) return 'bonnet';
  if (z > 1.8 && y < Math.min(0.68, top - 0.08)) return 'bumperF';
  if (z < -1.9 && y < 0.6) return 'bumperR';
  if (z < -1.68 && y >= 0.64 && y < 1.34 && ax < 0.74) return 'boot';
  if (ax > 0.62 && y > 0.4 && y < BELT.at(z) - 0.03) {
    if (z > -0.4 && z < 0.84) return x > 0 ? 'doorFL' : 'doorFR';
    if (z > -1.26 && z < -0.46 && (z > -0.86 || y > 0.8)) return x > 0 ? 'doorRL' : 'doorRR';
  }
  return null;
}

/** Hinge (pivot) of each panel in the shell frame. */
const HINGES: Record<PanelName, [number, number, number]> = {
  bonnet: [0, 0.96, 0.84], boot: [0, 1.36, -1.64], bumperF: [0.86, 0.45, 2.0], bumperR: [0.86, 0.45, -1.95],
  doorFL: [0.86, 0.65, 0.86], doorFR: [-0.86, 0.65, 0.86], doorRL: [0.86, 0.65, -0.43], doorRR: [-0.86, 0.65, -0.43],
};

let liningGeo: THREE.BufferGeometry | null = null;
/** Inner lining: the coarse shell pulled 4 cm inward, drawn from inside only (BackSide). Hidden behind the paint
 *  until a panel comes off; then the opening shows a dark door aperture / engine bay / crash-bar area instead of
 *  a hole through the car. One extra draw call per car. */
function buildLining(): THREE.BufferGeometry {
  if (liningGeo) return liningGeo;
  const src = buildBodyGeometry(BODY_LO);
  const g = new THREE.BufferGeometry();
  const p = (src.attributes.position.array as Float32Array).slice(), n = src.attributes.normal.array as Float32Array;
  for (let i = 0; i < p.length; i++) p[i] -= n[i] * 0.04;
  g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  g.setIndex(src.index!.clone());
  g.computeVertexNormals(); g.computeBoundingSphere();
  return (liningGeo = g);
}
const liningMat = new THREE.MeshStandardMaterial({ color: 0x1c1d20, roughness: 0.85, metalness: 0.2, side: THREE.BackSide });

let cabinGeo: THREE.BufferGeometry | null = null;
/** Half-width (m, across x) of the cabin's A-pillar trim about the windscreen's side edge. */
const A_PILLAR = 0.05;
/** The inside of the cabin for the first-person view (sim/cockpit.ts): the body shell pulled `inset` inward, drawn
 *  from inside, with the glass cut out along the glass zone's own distance field (triangles clipped at the iso-line
 *  `edge` m outside the glass, so the edge is a clean line, not the mesh's steps; the inner trims sit inside the outer
 *  black surround, so the pillars read slimmer from inside, as in a real car). Coloured by where it is: the roof lining
 *  light, the pillars and door tops dark like the dash. Only the cabin (no engine bay or boot). */
export function buildCabinShell(inset = 0.035, edge = 0.014): THREE.BufferGeometry {
  if (cabinGeo) return cabinGeo;
  const src = buildBodyGeometry(0.025);
  const P = src.attributes.position.array as Float32Array, N = src.attributes.normal.array as Float32Array;
  const Z = src.attributes.zoneA.array as Float32Array, idx = src.index!.array;
  const n = P.length / 3, vp = new Float32Array(n * 3), vc = new Float32Array(n * 3), G = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2];
    for (let k = 0; k < 3; k++) vp[i * 3 + k] = P[i * 3 + k] - N[i * 3 + k] * inset;
    // the A-pillar: outside, the windscreen and the side glass all but meet (the black surround reads as the
    // pillar); inside it's a whole trim, 10 cm across the windscreen's side edge (shape.zonesAt's wsHalf), base to roof
    const wsHalf = 0.7 - 0.22 * Math.max(0, y - 1.0), dp = Math.abs(Math.abs(x) - wsHalf), aZone = z > -0.3 && z < 0.75;
    G[i] = aZone ? Math.max(Z[i * 4], A_PILLAR - dp) : Z[i * 4];
    const belt = BELT.at(z), top = TOP.at(z) - 0.09;
    const roof = THREE.MathUtils.smoothstep(y, top - 0.03, top + 0.01) * THREE.MathUtils.smoothstep(Math.abs(x), 0.8, 0.6);
    const low = 1 - THREE.MathUtils.smoothstep(y, belt - 0.03, belt + 0.01);
    const pillar = aZone ? 1 - THREE.MathUtils.smoothstep(dp, A_PILLAR - 0.012, A_PILLAR + 0.012) : 0;
    // the trims dark like the dash (mid grey caught the sun through the glass: a flat pale slab in the corner of the view)
    const c = THREE.MathUtils.lerp(THREE.MathUtils.lerp(THREE.MathUtils.lerp(0.06, 0.52, roof), 0.035, pillar), 0.035, low);
    vc[i * 3] = c * 1.02; vc[i * 3 + 1] = c; vc[i * 3 + 2] = c * 0.96;
  }
  const pos: number[] = [], col: number[] = [], nrm: number[] = [];
  const poly: number[][] = [], out: number[][] = [];
  // position, colour, the field's smooth normal (outward: BackSide flips it), glass distance
  const vert = (i: number) => [vp[i * 3], vp[i * 3 + 1], vp[i * 3 + 2], vc[i * 3], vc[i * 3 + 1], vc[i * 3 + 2], N[i * 3], N[i * 3 + 1], N[i * 3 + 2], G[i] - edge];
  for (let t = 0; t < idx.length; t += 3) {
    const a = idx[t], b = idx[t + 1], c = idx[t + 2];
    const y = (P[a * 3 + 1] + P[b * 3 + 1] + P[c * 3 + 1]) / 3, z = (P[a * 3 + 2] + P[b * 3 + 2] + P[c * 3 + 2]) / 3;
    if (y < 0.62 || z > 0.95 || z < -1.75) continue;
    const ga = G[a] - edge, gb = G[b] - edge, gc = G[c] - edge;
    if (ga < 0 && gb < 0 && gc < 0) continue;
    poly.length = 0; poly.push(vert(a), vert(b), vert(c));
    out.length = 0;
    if (ga >= 0 && gb >= 0 && gc >= 0) out.push(...poly);
    else for (let k = 0; k < 3; k++) {   // keep the side outside the glass (Sutherland-Hodgman on the field)
      const p = poly[k], q = poly[(k + 1) % 3];
      if (p[9] >= 0) out.push(p);
      if ((p[9] >= 0) !== (q[9] >= 0)) { const s = p[9] / (p[9] - q[9]); out.push(p.map((v, j) => v + (q[j] - v) * s)); }
    }
    for (let k = 1; k + 1 < out.length; k++) for (const v of [out[0], out[k], out[k + 1]]) { pos.push(v[0], v[1], v[2]); col.push(v[3], v[4], v[5]); nrm.push(v[6], v[7], v[8]); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
  g.computeBoundingSphere();
  return (cabinGeo = g);
}

const splitCache = new Map<number, { rest: THREE.BufferGeometry; panels: [PanelName, THREE.BufferGeometry][] }>();
/** The body shell split into the fixed body and the 8 panels by triangle position (cached, shared by cars). */
export function splitBodyGeometry(h = BODY_HI) {
  const hit = splitCache.get(h);
  if (hit) return hit;
  const src = buildBodyGeometry(h);
  const idx = src.index!.array, pos = src.attributes.position as THREE.BufferAttribute;
  const buckets = new Map<PanelName | null, number[]>();
  for (let t = 0; t < idx.length; t += 3) {
    const a = idx[t], b = idx[t + 1], c = idx[t + 2];
    const x = (pos.getX(a) + pos.getX(b) + pos.getX(c)) / 3, y = (pos.getY(a) + pos.getY(b) + pos.getY(c)) / 3, z = (pos.getZ(a) + pos.getZ(b) + pos.getZ(c)) / 3;
    const k = panelAt(x, y, z);
    let l = buckets.get(k); if (!l) buckets.set(k, (l = [])); l.push(a, b, c);
  }
  const sub = (tris: number[]) => {
    const map = new Int32Array(pos.count).fill(-1); let n = 0;
    const out = new Uint32Array(tris.length);
    for (let i = 0; i < tris.length; i++) { const v = tris[i]; if (map[v] < 0) map[v] = n++; out[i] = map[v]; }
    const g = new THREE.BufferGeometry();
    for (const [name, attr] of Object.entries(src.attributes)) {
      const a = attr as THREE.BufferAttribute, s = a.itemSize, arr = new Float32Array(n * s);
      for (let v = 0; v < pos.count; v++) if (map[v] >= 0) for (let c = 0; c < s; c++) arr[map[v] * s + c] = a.array[v * s + c];
      g.setAttribute(name, new THREE.BufferAttribute(arr, s));
    }
    g.setIndex(new THREE.BufferAttribute(out, 1));
    g.computeBoundingSphere(); g.computeBoundingBox();
    return g;
  };
  const res = { rest: sub(buckets.get(null) ?? []), panels: [] as [PanelName, THREE.BufferGeometry][] };
  for (const [k, tris] of buckets) if (k && tris.length) res.panels.push([k, sub(tris)]);
  splitCache.set(h, res);
  return res;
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
  // The shell minus its panels, then each panel (bonnet, boot, bumpers, doors) in a pivot group at its hinge
  // so it can bend / swing / come off (Car.dent in vehicle.ts).
  const split = splitBodyGeometry(BODY_HI);
  const body = new THREE.Mesh(split.rest, mat);
  body.castShadow = true; body.receiveShadow = true;
  shell.add(body);
  const lining = new THREE.Mesh(buildLining(), liningMat);
  lining.receiveShadow = true;
  shell.add(lining);
  const panels: CarPanel[] = [];
  for (const [name, geo] of split.panels) {
    const pivot = new THREE.Group(); pivot.name = 'panel-' + name;
    const [hx, hy, hz] = HINGES[name];
    pivot.position.set(hx, hy, hz);
    const m = new THREE.Mesh(geo, mat); m.position.set(-hx, -hy, -hz);
    m.castShadow = true; m.receiveShadow = true;
    pivot.add(m); shell.add(pivot);
    panels.push({ name, pivot, mesh: m, geo });
  }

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
  // their glow at night, seen from in front (sim/car/headGlow.ts)
  const glow = new HeadGlow(1);
  glow.mesh.position.y = groundY;
  glow.begin(); glow.car(new THREE.Matrix4()); glow.end();
  root.add(glow.mesh);

  const c = makeController(root, wheels, spins, uniforms, beams, glow);
  c.panels = panels;
  lining.name = 'car-lining';
  c.lining = lining;
  return c;
}

function makeController(root: THREE.Group, wheels: THREE.Object3D[], spins: THREE.Object3D[], u: BodyUniforms, beams: THREE.SpotLight[], glow: HeadGlow): CarVisual {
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
      // about as bright on the road as the street lamps: any more and the lit patch ahead sets off the night bloom
      // (threshold 1.6) and veils the whole screen
      for (const b of beams) b.intensity = u.uHead.value * 38 * Math.max(0.35, night);
      glow.mesh.visible = u.uHead.value > 0.05 && night > 0.3;
    },
  };
}

export async function loadCarVisual(paint: THREE.Color, groundY = 0): Promise<CarVisual | null> {
  try { return buildCarVisual(paint, groundY); } catch (e) { console.error('car visual failed', e); return null; }
}

// Exposed for debugging tools.
export const carProfile = { TOP };
