// Estádio Municipal de Vila Real de Santo António, the heart of the Complexo Desportivo (Centro de Alto
// Rendimento). Every position and size below was measured on the DGT 2023 30 cm ortho: the 400 m track and the
// pitch (fitted to the painted lines), both stands' roofs, the four floodlight masts (from their shadows). Shapes
// follow the user's drone photo, Google 3D tiles views and two Commons photos (Anders Henrikson, CC BY 2.0;
// Lusitano FC 2016, CC BY-SA 4.0): the main stand's flat white roof hung from a row of masts with zig-zag stays,
// light seats split by red stairways and two vomitories; the curved south stand (with the Centro Médico in its
// west end) under a white wing-shaped roof with a blue stripe, glazed to the pitch, white masts leaning over the
// track. It replaces the generic extrusions of OSM ways 292210648, 686641189 and 473305055 (see data.ts).
//
// Stadium frame: origin = track centre; local z runs along the axis toward the south bend (14.3° east of south),
// local x across toward the east side. The main stand is at x < 0; the curved stand wraps the south bend.
import * as THREE from 'three';
import type { Terrain } from '../ground';
import type { Physics } from '../../sim/physics';
import { Batch, beam, paintMat } from './kit';

export const STADIUM = { x: -286.1, z: 670.9, rot: (14.3 * Math.PI) / 180 };
const HALF = 42.195;                     // half straight: the curve centres are at z = ±HALF
const RI = 36.5, LANE = 1.22, RO = RI + 8 * LANE;
const D2R = Math.PI / 180;

// Main stand (roof outline on the ortho) and its seating section.
const MS = { z0: -48.4, z1: 58.6, front: -47.2, back: -69.6, roof: 13.4 };
const ROWS = 16, TREAD = 0.85, RISE = 0.45, X0 = -48.9, Y1 = 1.5;
const rowX = (k: number) => X0 - TREAD * k;          // front edge of row k
const rowY = (k: number) => Y1 + RISE * k;           // top of row k
const TOP = rowY(ROWS - 1), BACK_IN = MS.back + 0.4; // concourse level, back wall inner face
const SECT = 9, AISLE = 1.2, SEAT = 0.5;
const SEAT0 = MS.z0 + 0.6, SECT_W = (MS.z1 - MS.z0 - 1.2 - (SECT - 1) * AISLE) / SECT;
const sectStart = (s: number) => SEAT0 + s * (SECT_W + AISLE);
const VOMS = [3, 5].map((s) => sectStart(s) + SECT_W / 2);   // vomitories mid-section, rows 3..8
const VOM_W = 3.0, VOM_K0 = 3, VOM_K1 = 8;

// Curved stand, polar about the south curve centre: phi from +z toward +x.
const CS = { phi0: -57 * D2R, phi1: 59.5 * D2R, boxPhi: 50.5 * D2R, rOut: 83.6 };
const rIn = (phi: number) => (phi > -15 * D2R ? 55.8 : 55.8 - ((-15 * D2R - phi) / (42 * D2R)) * 4.3);
const roofFront = (phi: number) => rIn(phi) - 1.3, roofBack = CS.rOut + 0.4;
const roofY = (t: number) => 8.6 + 1.2 * t - 4.3 * t * t;    // wing section: crest near the front, 5.5 m at the back
const stripe = (phi: number): [number, number] => {
  const k = THREE.MathUtils.clamp((phi - -35 * D2R) / (20 * D2R), 0, 1);
  const r = THREE.MathUtils.lerp(64.5, 71, k);
  return [r, r + 2];
};
const cs = (r: number, phi: number) => new THREE.Vector3(r * Math.sin(phi), 0, HALF + r * Math.cos(phi));

/** Floodlight bases (ortho shadows), stadium frame. */
const FLOODS: [number, number][] = [[-64.66, -69.0], [66.54, -70.76], [-68.81, 75.23], [62.38, 73.48]];

// ---------------------------------------------------------------- floor shader (track, pitch, D zones)
const FLOOR_GLSL = /* glsl */ `
varying vec2 vSt;
float stHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float stNoise(vec2 p) { vec2 i = floor(p), f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(stHash(i), stHash(i + vec2(1.0, 0.0)), u.x), mix(stHash(i + vec2(0.0, 1.0)), stHash(i + vec2(1.0, 1.0)), u.x), u.y); }
float stBand(float d, float hw) { float w = fwidth(d) * 0.8 + 1e-4; return 1.0 - smoothstep(hw - w, hw + w, abs(d)); }
float stPitch(vec2 p) {
  float ax = abs(p.x), sy = abs(p.y), hw = 0.06, c = 0.0;
  c = max(c, stBand(ax - 34.0, hw) * step(sy, 52.56));
  c = max(c, stBand(sy - 52.5, hw) * step(ax, 34.06));
  c = max(c, stBand(p.y, hw) * step(ax, 34.0));
  c = max(c, stBand(length(p) - 9.15, hw));
  c = max(c, 1.0 - smoothstep(0.13, 0.15, length(p)));
  c = max(c, stBand(ax - 20.16, hw) * step(36.0, sy) * step(sy, 52.5));
  c = max(c, stBand(sy - 36.0, hw) * step(ax, 20.16));
  c = max(c, stBand(ax - 9.16, hw) * step(47.0, sy) * step(sy, 52.5));
  c = max(c, stBand(sy - 47.0, hw) * step(ax, 9.16));
  vec2 ps = vec2(p.x, sy - 41.5);
  c = max(c, 1.0 - smoothstep(0.1, 0.12, length(ps)));
  c = max(c, stBand(length(ps) - 9.15, hw) * step(sy, 36.0));
  c = max(c, stBand(length(vec2(ax - 34.0, sy - 52.5)) - 1.0, hw) * step(ax, 34.0) * step(sy, 52.5));
  return c;
}
vec3 stadiumFloor(vec2 p, out float rough) {
  vec2 q = vec2(p.x, max(abs(p.y) - ${HALF.toFixed(3)}, 0.0));
  float r = length(q);
  if (r > (p.y > 40.0 ? 53.5 : 49.6)) discard;
  float n1 = stNoise(p * 1.9), n2 = stNoise(p * 11.0), n3 = stNoise(p * 0.23);
  vec3 tartan = vec3(0.44, 0.083, 0.052) * (0.9 + 0.12 * n1 + 0.08 * n2) * (0.95 + 0.1 * n3);
  vec3 white = vec3(0.8, 0.8, 0.76);
  vec3 col; rough = 0.78;
  if (r >= ${RI.toFixed(2)} || abs(p.y) > 55.5) {
    col = tartan;
    float k = clamp(floor((r - ${RI.toFixed(2)}) / ${LANE.toFixed(2)} + 0.5), 0.0, 8.0);
    float lane = stBand(r - ${RI.toFixed(2)} - k * ${LANE.toFixed(2)}, 0.025) * step(${RI.toFixed(2)} - 0.1, r) * step(r, ${(RO + 0.1).toFixed(2)});
    float fin = stBand(p.y - ${HALF.toFixed(3)}, 0.025) * step(p.x, -${RI.toFixed(2)}) * step(-${RO.toFixed(2)}, p.x);
    col = mix(col, white, max(lane, fin) * 0.9);
  } else {
    float stripe = mod(floor((p.y + 52.5) / 5.25), 2.0);
    vec3 g = mix(vec3(0.052, 0.17, 0.028), vec3(0.068, 0.215, 0.036), stripe);
    g *= 0.84 + 0.2 * n1 + 0.1 * n2 * n2 + 0.1 * (n3 - 0.5);
    col = g; rough = 0.95;
    col = mix(col, white, stPitch(p) * 0.94);
  }
  col = mix(col, white, stBand(r - ${RI.toFixed(2)}, 0.03) * 0.9);   // the kerb line
  return col;
}`;

function floorMaterial(): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.9, metalness: 0, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vSt;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvSt = position.xz;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\n' + FLOOR_GLSL)
      .replace('#include <map_fragment>', 'float stRough; diffuseColor.rgb = stadiumFloor(vSt, stRough);')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = stRough;');
  };
  m.customProgramCacheKey = () => 'stadium-floor';
  return m;
}

/** Track + infield + aprons: a grid in the stadium frame that follows the LiDAR ground 4.5 cm up. */
function floorGeometry(ground: (x: number, z: number) => number): THREE.BufferGeometry {
  const S = 1.25, X = 54, Z = 96;
  const nx = Math.round((2 * X) / S) + 1, nz = Math.round((2 * Z) / S) + 1;
  const pos = new Float32Array(nx * nz * 3);
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const x = -X + i * S, z = -Z + j * S, k = (j * nx + i) * 3;
    pos[k] = x; pos[k + 1] = ground(x, z) + 0.045; pos[k + 2] = z;
  }
  const keep = (x: number, z: number) => Math.hypot(x, Math.max(Math.abs(z) - HALF, 0)) < (z > 40 ? 54.5 : 50.6);
  const idx: number[] = [];
  for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const x = -X + (i + 0.5) * S, z = -Z + (j + 0.5) * S;
    if (!keep(x, z)) continue;
    const a = j * nx + i, b = a + 1, c = a + nx, d = c + 1;
    idx.push(a, c, b, b, c, d);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

// ---------------------------------------------------------------- helpers
/** The stepped section of the main stand (x/y), extruded along z. `vom` cuts rows VOM_K0..VOM_K1 down to a landing. */
function standSection(vom: boolean): THREE.Shape {
  const s = new THREE.Shape();
  s.moveTo(MS.front, -0.6);
  s.lineTo(MS.front, 1.25);
  s.lineTo(MS.front - 0.3, 1.25);
  s.lineTo(MS.front - 0.3, 1.05);
  s.lineTo(X0, 1.05);
  s.lineTo(X0, Y1);
  for (let k = 0; k < ROWS; k++) {
    if (vom && k >= VOM_K0 && k <= VOM_K1) {
      // the landing continues the row in front of the bay at its height, up to the back of the bay
      if (k === VOM_K1) { s.lineTo(rowX(k + 1), rowY(VOM_K0 - 1)); s.lineTo(rowX(k + 1), rowY(k + 1)); }
      continue;
    }
    s.lineTo(rowX(k + 1), rowY(k));
    if (k < ROWS - 1 && !(vom && k === VOM_K0 - 1)) s.lineTo(rowX(k + 1), rowY(k + 1));
  }
  s.lineTo(BACK_IN, TOP);
  s.lineTo(BACK_IN, MS.roof - 0.35);
  s.lineTo(MS.back, MS.roof - 0.35);
  s.lineTo(MS.back, -0.6);
  s.closePath();
  return s;
}

/** A ribbon of quads through a list of (bottom, top) vertex pairs. */
function ribbon(pairs: [THREE.Vector3, THREE.Vector3][], flip = false): THREE.BufferGeometry {
  const pos: number[] = [];
  for (let i = 0; i < pairs.length - 1; i++) {
    const [a, b] = pairs[i], [c, d] = pairs[i + 1];
    const q = flip ? [a, c, b, b, c, d] : [a, b, c, b, d, c];
    for (const v of q) pos.push(v.x, v.y, v.z);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}

/** Grid surface over (u, w) in [0,1]^2 -> point; `n` cells along u, `m` along w. */
function sheet(f: (u: number, w: number) => THREE.Vector3, n: number, m: number, flip = false): THREE.BufferGeometry {
  const pos: number[] = [];
  const P = (i: number, j: number) => f(i / n, j / m);
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) {
    const a = P(i, j), b = P(i + 1, j), c = P(i, j + 1), d = P(i + 1, j + 1);
    const q = flip ? [a, c, b, b, c, d] : [a, b, c, b, d, c];
    for (const v of q) pos.push(v.x, v.y, v.z);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}

function netTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d')!;
  g.clearRect(0, 0, 64, 64);
  g.strokeStyle = 'rgba(245,245,245,1)';
  g.lineWidth = 2;
  for (let i = 0; i <= 64; i += 16) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 64); g.stroke(); g.beginPath(); g.moveTo(0, i); g.lineTo(64, i); g.stroke(); }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// ---------------------------------------------------------------- build
export interface Stadium { group: THREE.Group }

export function buildStadium(terrain: Terrain, phys: Physics): Stadium {
  const group = new THREE.Group();
  group.name = 'stadium';
  const y0 = terrain.heightAt(STADIUM.x, STADIUM.z);
  group.position.set(STADIUM.x, y0, STADIUM.z);
  group.rotation.y = STADIUM.rot;
  group.updateMatrixWorld(true);
  const M = group.matrixWorld.clone();
  const c = Math.cos(STADIUM.rot), s = Math.sin(STADIUM.rot);
  /** Ground height in the stadium frame (local y) under local (x, z). */
  const ground = (x: number, z: number) => terrain.heightAt(STADIUM.x + c * x + s * z, STADIUM.z - s * x + c * z) - y0;

  // ---- materials
  const white = paintMat('#eceeec', 0.72, 0.0);
  const roofTop = paintMat('#f5f6f4', 0.55, 0.0);
  const steel = paintMat('#e9ecef', 0.32, 0.45);
  const cable = paintMat('#b9bec3', 0.3, 0.8);
  const concrete = paintMat('#c9c8c2', 0.9, 0.0);
  const red = paintMat('#b2382f', 0.72, 0.0);
  const blueStripe = paintMat('#1d4d9c', 0.5, 0.05);
  blueStripe.polygonOffset = true; blueStripe.polygonOffsetFactor = -2; blueStripe.polygonOffsetUnits = -2;
  const blueBand = paintMat('#3f77bf', 0.5, 0.05);
  const rail = paintMat('#9fb4c4', 0.4, 0.5);
  const glass = new THREE.MeshStandardMaterial({ color: '#0f1a22', roughness: 0.12, metalness: 0.55, envMapIntensity: 0.45 });
  const dark = new THREE.MeshStandardMaterial({ color: '#1b1d20', roughness: 0.9 });
  const lampHouse = paintMat('#5c6166', 0.5, 0.6);
  const lens = new THREE.MeshStandardMaterial({ color: '#e4e9ec', roughness: 0.15, metalness: 0.2 });
  const matBlue = paintMat('#2b63c4', 0.85, 0.0);

  const b = new Batch();
  b.setUV(white, 4); b.setUV(roofTop, 6); b.setUV(concrete, 3);
  const colTris: number[] = [];   // collider triangles, stadium frame
  const solid = (g: THREE.BufferGeometry, m?: THREE.Matrix4) => {
    const gg = g.index ? g.toNonIndexed() : g.clone();
    if (m) gg.applyMatrix4(m);
    const p = gg.attributes.position.array as ArrayLike<number>;
    for (let i = 0; i < p.length; i++) colTris.push(p[i]);
  };

  // ---- floor
  const floor = new THREE.Mesh(floorGeometry(ground), floorMaterial());
  floor.receiveShadow = true;
  floor.name = 'stadium-floor';
  group.add(floor);

  // ---- main stand: stepped concrete in three runs, the vomitory bays cut down to their landings
  const runs: [number, number, boolean][] = [];
  let zc = MS.z0;
  for (const v of [...VOMS].sort((p, q) => p - q)) {
    runs.push([zc, v - VOM_W / 2, false], [v - VOM_W / 2, v + VOM_W / 2, true]);
    zc = v + VOM_W / 2;
  }
  runs.push([zc, MS.z1, false]);
  for (const [z0, z1, vom] of runs) {
    const g = new THREE.ExtrudeGeometry(standSection(vom), { depth: z1 - z0, bevelEnabled: false, steps: 1 });
    g.translate(0, 0, z0);
    b.add(white, g);
    solid(g);
  }
  // Vomitory mouths (dark tunnel in the landing's back wall) and parapets along both sides.
  for (const v of VOMS) {
    b.box(dark, 0.12, 2.3, VOM_W - 0.6, rowX(VOM_K1 + 1) + 0.07, rowY(VOM_K0 - 1), v);
    for (const side of [-1, 1]) {
      const z = v + side * (VOM_W / 2 - 0.1);
      for (let k = VOM_K0; k <= VOM_K1; k++) b.box(white, TREAD, 1.05, 0.2, rowX(k) - TREAD / 2, rowY(k), z);
    }
  }
  // Red stairways between the sections: painted treads/risers plus the half steps.
  for (let a = 0; a < SECT - 1; a++) {
    const z = sectStart(a) + SECT_W + AISLE / 2;
    for (let k = 0; k < ROWS; k++) {
      b.box(red, TREAD, 0.02, AISLE, rowX(k) - TREAD / 2, rowY(k), z);
      b.box(red, 0.02, RISE, AISLE, rowX(k) - 0.01, rowY(k) - RISE, z);
      if (k > 0) b.box(red, TREAD / 2, RISE / 2, AISLE, rowX(k) + TREAD / 4, rowY(k - 1), z);
    }
    b.box(red, X0 - (MS.front - 0.3), 0.02, AISLE, (X0 + MS.front - 0.3) / 2, 1.05, z);
  }
  // Front parapet rail; blue panels behind the top rows in the middle (press/VIP band).
  b.box(rail, 0.06, 0.06, MS.z1 - MS.z0, MS.front - 0.15, 2.22, (MS.z0 + MS.z1) / 2);
  for (let z = MS.z0 + 1; z < MS.z1; z += 2.5) b.box(rail, 0.05, 0.97, 0.05, MS.front - 0.15, 1.25, z);
  b.box(blueBand, 0.05, 2.6, 37.4, BACK_IN + 0.03, TOP, 2.3);
  // Back facade (west): glazed ground floor and a window band between the masts.
  const NM = 22, mastZ = (i: number) => MS.z0 + 2.4 + (i * (MS.z1 - MS.z0 - 4.8)) / (NM - 1);
  for (let i = 0; i < NM - 1; i++) {
    const za = mastZ(i) + 0.45, zb = mastZ(i + 1) - 0.45, zm = (za + zb) / 2;
    b.box(glass, 0.08, 2.6, zb - za, MS.back - 0.03, 0.4, zm);
    b.box(glass, 0.08, 1.5, zb - za, MS.back - 0.03, 4.4, zm);
    b.box(glass, 0.08, 1.2, zb - za, MS.back - 0.03, 8.4, zm);
  }
  // Roof: flat white slab, a deep front fascia, ribs under it at every mast.
  b.box(roofTop, MS.back - MS.front - 0.2, 0.35, MS.z1 - MS.z0, (MS.front + MS.back) / 2, MS.roof - 0.35, (MS.z0 + MS.z1) / 2);
  b.box(white, 0.3, 0.95, MS.z1 - MS.z0 + 0.3, MS.front - 0.05, MS.roof - 0.8, (MS.z0 + MS.z1) / 2);
  for (let i = 0; i < NM; i++) {
    const z = mastZ(i);
    b.add(steel, beam(new THREE.Vector3(BACK_IN, MS.roof - 1.05, z), new THREE.Vector3(MS.front + 0.3, MS.roof - 0.6, z), 0.22, 0.4));
  }
  // Masts behind the back wall and their zig-zag stays down to the front edge.
  const mastTop = MS.roof + 6.8;
  for (let i = 0; i < NM; i++) {
    const z = mastZ(i);
    b.cyl(steel, 0.16, 0.2, mastTop + 0.6, MS.back - 0.32, -0.6, z, 10);
    b.cyl(steel, 0.05, 0.16, 0.6, MS.back - 0.32, mastTop, z, 8);
    const top = new THREE.Vector3(MS.back - 0.32, mastTop - 0.2, z);
    const sp = (MS.z1 - MS.z0 - 4.8) / (NM - 1);
    // the zig-zag: each mast top is stayed down to the roof's back edge half a bay either side
    for (const side of [-1, 1]) {
      const zz = THREE.MathUtils.clamp(z + side * sp / 2, MS.z0 + 0.4, MS.z1 - 0.4);
      b.add(steel, beam(top, new THREE.Vector3(MS.back + 0.9, MS.roof + 0.02, zz), 0.09));
    }
    // and a tie from the top to the front edge, carrying the cantilever
    b.add(cable, beam(top, new THREE.Vector3(MS.front + 0.6, MS.roof + 0.02, z), 0.04));
    b.add(cable, beam(top, new THREE.Vector3(MS.back - 4.5, -0.2, z), 0.05));   // back stay to its anchor
    b.box(concrete, 0.8, 0.5, 0.8, MS.back - 4.5, -0.3, z);
  }

  // Seats (instanced): light grey, the club's red only on the stairways.
  const seatGeo = (() => {
    const pan = new THREE.BoxGeometry(0.4, 0.06, 0.44); pan.translate(0.02, 0.42, 0);
    const back = new THREE.BoxGeometry(0.05, 0.42, 0.44); back.rotateZ(-0.18); back.translate(-0.19, 0.64, 0);
    const leg = new THREE.BoxGeometry(0.06, 0.4, 0.06); leg.translate(-0.05, 0.2, 0);
    const parts = [pan, back, leg].map((g) => g.toNonIndexed());
    const out = new THREE.BufferGeometry();
    const arr: number[] = [];
    for (const p of parts) arr.push(...(p.attributes.position.array as Float32Array));
    out.setAttribute('position', new THREE.Float32BufferAttribute(arr, 3));
    out.computeVertexNormals();
    return out;
  })();
  const seatXf: THREE.Matrix4[] = [];
  for (let k = 0; k < ROWS; k++) for (let sct = 0; sct < SECT; sct++) {
    const z0 = sectStart(sct), n = Math.floor(SECT_W / SEAT), pad = (SECT_W - n * SEAT) / 2;
    for (let j = 0; j < n; j++) {
      const z = z0 + pad + (j + 0.5) * SEAT;
      if (k >= VOM_K0 && k <= VOM_K1 && VOMS.some((v) => Math.abs(z - v) < VOM_W / 2 + 0.15)) continue;
      seatXf.push(new THREE.Matrix4().makeTranslation(rowX(k) - TREAD / 2 + 0.05, rowY(k), z));
    }
  }
  const seats = new THREE.InstancedMesh(seatGeo, new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.45, metalness: 0 }), seatXf.length);
  const sc = new THREE.Color();
  seatXf.forEach((m, i) => { seats.setMatrixAt(i, m); sc.setHSL(0.58, 0.04, 0.8 + ((i * 7919) % 13) / 13 * 0.05); seats.setColorAt(i, sc); });
  seats.castShadow = true; seats.receiveShadow = true;
  seats.name = 'stadium-seats';
  group.add(seats);

  // ---- curved south stand
  const N = 80, phiAt = (u: number, p0 = CS.phi0, p1 = CS.boxPhi) => p0 + (p1 - p0) * u;
  const roofPt = (u: number, t: number, dy = 0) => {
    const phi = phiAt(u), rf = roofFront(phi);
    const v = cs(rf + (roofBack - rf) * t, phi);
    v.y = roofY(t) + dy;
    return v;
  };
  // (sheet winding: u along phi, w outward -> unflipped faces down; ribbons unflipped face the pitch)
  const roofTopGeo = sheet((u, t) => roofPt(u, t), N, 12, true);
  const roofBotGeo = sheet((u, t) => roofPt(u, t, -0.32), N, 12);
  b.add(roofTop, roofTopGeo); b.add(white, roofBotGeo);
  solid(roofTopGeo);
  // fascia along the front edge and the back edge
  b.add(white, ribbon(Array.from({ length: N + 1 }, (_, i) => [roofPt(i / N, 0, -0.34), roofPt(i / N, 0, 0.02)] as [THREE.Vector3, THREE.Vector3])));
  b.add(white, ribbon(Array.from({ length: N + 1 }, (_, i) => [roofPt(i / N, 1, -0.34), roofPt(i / N, 1, 0.02)] as [THREE.Vector3, THREE.Vector3]), true));
  // the blue stripe on the roof
  b.add(blueStripe, sheet((u, w) => {
    const phi = phiAt(u), [r0, r1] = stripe(phi), rf = roofFront(phi);
    const r = r0 + (r1 - r0) * w, t = (r - rf) / (roofBack - rf);
    const v = cs(r, phi); v.y = roofY(t) + 0.03;
    return v;
  }, N, 1, true));
  // glazed front (two storeys) on a plinth that follows the ground, slab edge, fascia under the roof
  const gAt = (v: THREE.Vector3) => ground(v.x, v.z);
  const foot = (phi: number) => gAt(cs(rIn(phi), phi)) + 0.25;
  const facade = (y0f: (phi: number) => number, y1f: (phi: number) => number, dr = 0) => ribbon(Array.from({ length: N + 1 }, (_, i) => {
    const phi = phiAt(i / N), a = cs(rIn(phi) - dr, phi), bb = a.clone();
    a.y = y0f(phi); bb.y = y1f(phi);
    return [a, bb] as [THREE.Vector3, THREE.Vector3];
  }));
  const glassFront = facade(foot, () => 7.7);
  b.add(glass, glassFront); solid(glassFront);
  b.add(white, facade(() => 3.55, () => 4.1, 0.08));
  b.add(white, facade(() => 7.7, () => roofY(0.05) - 0.3, 0.02));
  b.add(concrete, facade((phi) => foot(phi) - 0.7, foot, 0.05));
  for (let i = 0; i <= N; i += 2) {
    const phi = phiAt(i / N), p = cs(rIn(phi) - 0.06, phi), y = foot(phi);
    b.box(white, 0.12, 7.7 - y, 0.12, p.x, y, p.z, phi);
  }
  // back wall (low, white) with a few small windows and doors
  const backWall = ribbon(Array.from({ length: N + 1 }, (_, i) => {
    const phi = phiAt(i / N), a = cs(CS.rOut, phi), bb = a.clone();
    a.y = -0.4; bb.y = roofY(1) - 0.05;
    return [a, bb] as [THREE.Vector3, THREE.Vector3];
  }), true);
  b.add(white, backWall); solid(backWall);
  for (let i = 3; i < N; i += 6) {
    const phi = phiAt(i / N), p = cs(CS.rOut + 0.05, phi);
    b.box(i % 12 === 3 ? dark : glass, 2.2, i % 12 === 3 ? 2.3 : 1.1, 0.1, p.x, i % 12 === 3 ? 0 : 2.2, p.z, phi);
  }
  // west end wall
  {
    const sh = new THREE.Shape();
    const ri = rIn(CS.phi0), rf = roofFront(CS.phi0);
    sh.moveTo(ri, -0.4);
    const n = 10;
    for (let k = 0; k <= n; k++) { const t = k / n, r = rf + (roofBack - rf) * t; sh.lineTo(Math.max(ri, Math.min(CS.rOut, r)), roofY(t) - 0.33); }
    sh.lineTo(CS.rOut, -0.4);
    sh.closePath();
    const g = new THREE.ExtrudeGeometry(sh, { depth: 0.3, bevelEnabled: false });
    // shape x = radius, y = height; place it in the radial plane at phi0
    g.rotateY(-Math.PI / 2);   // x -> -z? (shape x becomes +z after this, then turn to the radial direction)
    g.rotateY(CS.phi0);
    g.translate(0, 0, HALF);
    b.add(white, g); solid(g);
  }
  // east end: the two-storey glazed block (taller than the roof)
  {
    const n = 8, ring: THREE.Vector2[] = [];
    for (let k = 0; k <= n; k++) { const v = cs(rIn(CS.boxPhi), CS.boxPhi + ((CS.phi1 - CS.boxPhi) * k) / n); ring.push(new THREE.Vector2(v.x, v.z)); }
    for (let k = n; k >= 0; k--) { const v = cs(CS.rOut, CS.boxPhi + ((CS.phi1 - CS.boxPhi) * k) / n); ring.push(new THREE.Vector2(v.x, v.z)); }
    const sh = new THREE.Shape(ring.map((p) => new THREE.Vector2(p.x, -p.y)));
    const g = new THREE.ExtrudeGeometry(sh, { depth: 10.3, bevelEnabled: false });
    g.rotateX(-Math.PI / 2); g.translate(0, -0.4, 0);
    b.add(white, g); solid(g);
    // window band on its outer and end faces
    for (let k = 0; k < n; k++) {
      const phi = CS.boxPhi + ((CS.phi1 - CS.boxPhi) * (k + 0.5)) / n, p = cs(CS.rOut + 0.05, phi);
      b.box(glass, ((CS.phi1 - CS.boxPhi) / n) * CS.rOut - 0.5, 2.4, 0.1, p.x, 5.6, p.z, phi);
    }
    const e0 = cs(rIn(CS.phi1), CS.phi1), e1 = cs(CS.rOut, CS.phi1), em = e0.clone().add(e1).multiplyScalar(0.5);
    b.box(glass, 0.1, 2.4, e0.distanceTo(e1) - 3, em.x, 5.6, em.z, CS.phi1);
    const f0 = cs(rIn(CS.boxPhi) - 0.06, (CS.boxPhi + CS.phi1) / 2);
    b.box(glass, ((CS.phi1 - CS.boxPhi) * rIn(CS.boxPhi)) - 1, 6.2, 0.1, f0.x, 0.6, f0.z, (CS.boxPhi + CS.phi1) / 2);
    for (let k = 0; k < 4; k++) { const p = cs(78 - k * 4, (CS.boxPhi + CS.phi1) / 2 + 0.01 * k); b.box(concrete, 1.6, 0.9, 1.1, p.x, 9.9, p.z, CS.boxPhi); }
  }
  // masts: narrow A-frames standing in front of the glass and leaning out over the track, stayed back
  // over the roof (the thin lines on the roof in the photos), the roof's front edge tied to them
  for (let j = 0; ; j++) {
    const phi = -52 * D2R + j * 7.5 * D2R;
    if (phi > CS.boxPhi - 3 * D2R) break;
    const rb = rIn(phi) - 0.7;
    const top = cs(rIn(phi) - 6.2, phi); top.y = roofY(0) + 4.4;
    const baseMid = new THREE.Vector3();
    for (const side of [-1, 1]) {
      const base = cs(rb, phi + (side * 1.15) / rb); base.y = gAt(base) - 0.3;
      b.add(steel, beam(base, top, 0.2));
      baseMid.addScaledVector(base, 0.5);
    }
    for (const side of [-1, 1]) {
      const ph = phi + side * 3.2 * D2R, r = rIn(ph) + 10, t = (r - roofFront(ph)) / (roofBack - roofFront(ph));
      const at = cs(r, ph); at.y = roofY(t) + 0.02;
      b.add(cable, beam(top, at, 0.05));
    }
    const k = (roofY(0) - 0.25 - baseMid.y) / (top.y - baseMid.y), mid = baseMid.clone().lerp(top, k);
    const edge = cs(roofFront(phi), phi); edge.y = mid.y;
    b.add(steel, beam(mid, edge, 0.12));
  }

  // ---- north end: low barrier, flag poles, the white perimeter wall on top of the grass bank
  const nc = (r: number, a: number) => new THREE.Vector3(r * Math.sin(a), 0, -HALF - r * Math.cos(a));
  const wallRun = (r: number, a0: number, a1: number, h: number, th: number, mat: THREE.Material) => {
    const n = Math.max(2, Math.round(((a1 - a0) * r) / 3));
    for (let k = 0; k < n; k++) {
      const p = nc(r, a0 + ((a1 - a0) * (k + 0.5)) / n), len = ((a1 - a0) * r) / n + 0.05;
      const gy = ground(p.x, p.z);
      const g = new THREE.BoxGeometry(th, h + 0.5, len);
      const m = new THREE.Matrix4().makeRotationY(Math.atan2(p.x, p.z + HALF) + Math.PI / 2).setPosition(p.x, gy - 0.5 + (h + 0.5) / 2, p.z);
      b.add(mat, g, m); solid(g, m);
    }
  };
  wallRun(64.5, -62 * D2R, 78 * D2R, 2.6, 0.25, white);
  wallRun(50.0, -74 * D2R, 90 * D2R, 0.9, 0.15, white);
  for (let a = 18; a <= 78; a += 6) {
    const p = nc(51.2, a * D2R);
    b.cyl(steel, 0.04, 0.06, 9, p.x, ground(p.x, p.z) - 0.2, p.z, 6);
  }
  // east side: low wall between the track apron and the terrace
  {
    const g = new THREE.BoxGeometry(0.15, 1.4, 2 * HALF);
    const m = new THREE.Matrix4().makeTranslation(50.0, 0.2, 0);
    b.add(white, g, m); solid(g, m);
  }

  // ---- floodlights: tubular masts, a frame of 6 x 5 round lamps aimed at the centre spot
  for (const [fx, fz] of FLOODS) {
    const gy = ground(fx, fz), H = 34;
    b.cyl(steel, 0.32, 0.52, H, fx, gy - 0.5, fz, 12);
    b.cyl(concrete, 1.0, 1.1, 0.6, fx, gy - 0.4, fz, 12);
    const yaw = Math.atan2(-fx, -fz);
    const head = new THREE.Matrix4().compose(new THREE.Vector3(fx, gy + H + 1.6, fz), new THREE.Quaternion().setFromEuler(new THREE.Euler(0.42, yaw, 0, 'YXZ')), new THREE.Vector3(1, 1, 1));
    const add = (mat: THREE.Material, g: THREE.BufferGeometry, x: number, y: number, z: number, rx = 0) => {
      g.rotateX(rx); g.translate(x, y, z);
      b.add(mat, g, head);
    };
    add(steel, new THREE.BoxGeometry(5.4, 0.12, 0.12), 0, 2.35, -0.25); add(steel, new THREE.BoxGeometry(5.4, 0.12, 0.12), 0, -2.35, -0.25);
    for (const x of [-2.7, -0.9, 0.9, 2.7]) add(steel, new THREE.BoxGeometry(0.1, 4.8, 0.1), x, 0, -0.25);
    add(steel, new THREE.BoxGeometry(5.6, 0.08, 1.2), 0, -2.75, 0.1);   // service walkway
    for (let i = 0; i < 6; i++) for (let j = 0; j < 5; j++) {
      const x = -2.25 + i * 0.9 + (j % 2) * 0.12, y = -1.9 + j * 0.95;
      add(lampHouse, new THREE.CylinderGeometry(0.34, 0.3, 0.42, 10), x, y, 0.05, Math.PI / 2);
      add(lens, new THREE.CircleGeometry(0.3, 10), x, y, 0.27);
    }
    phys.world.createCollider(phys.R.ColliderDesc.cylinder(H / 2, 0.55).setTranslation(...worldXYZ(M, fx, gy + H / 2, fz)));
  }

  // ---- goals and the high-jump mats
  const netMat = new THREE.MeshStandardMaterial({ map: netTexture(), alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.8 });
  for (const end of [-1, 1]) {
    const zl = end * 52.5, gy = ground(0, zl), dz = end * 0.06;
    for (const x of [-3.72, 3.72]) b.cyl(white, 0.06, 0.06, 2.5, x, gy, zl + dz, 10);
    b.add(white, new THREE.CylinderGeometry(0.06, 0.06, 7.56, 10), new THREE.Matrix4().compose(new THREE.Vector3(0, gy + 2.47, zl + dz), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, Math.PI / 2)), new THREE.Vector3(1, 1, 1)));
    const back = zl + end * 2.0, topB = zl + end * 0.9;
    for (const x of [-3.72, 3.72]) {
      b.add(steel, beam(new THREE.Vector3(x, gy + 2.44, zl + dz), new THREE.Vector3(x, gy + 2.3, topB), 0.04));
      b.add(steel, beam(new THREE.Vector3(x, gy + 2.3, topB), new THREE.Vector3(x, gy + 0.02, back), 0.04));
      b.add(steel, beam(new THREE.Vector3(x, gy + 0.02, zl + dz), new THREE.Vector3(x, gy + 0.02, back), 0.04));
    }
    const P = (x: number, y: number, z: number) => new THREE.Vector3(x, gy + y, z);
    const quads = [
      [P(-3.66, 2.42, zl + dz), P(3.66, 2.42, zl + dz), P(-3.66, 2.3, topB), P(3.66, 2.3, topB)],
      [P(-3.66, 2.3, topB), P(3.66, 2.3, topB), P(-3.66, 0, back), P(3.66, 0, back)],
    ];
    for (const [a, bb, cc, d] of quads) {
      const g = ribbon([[a, cc], [bb, d]]);
      const uv = new Float32Array([0, 0, 0, 1, 7.6, 0, 0, 1, 7.6, 1, 7.6, 0].map((v, i) => (i % 2 ? v * 2.6 : v * 1.3)));
      g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
      const mesh = new THREE.Mesh(g, netMat);
      group.add(mesh);
    }
    for (const x of [-3.66, 3.66]) {
      const g = new THREE.BufferGeometry().setFromPoints([P(x, 2.42, zl + dz), P(x, 2.3, topB), P(x, 0, back), P(x, 2.42, zl + dz), P(x, 0, back), P(x, 0, zl + dz)]);
      g.computeVertexNormals();
      g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array([0, 2.4, 0.9, 2.3, 2, 0, 0, 2.4, 2, 0, 0, 0].map((v) => v * 1.3)), 2));
      group.add(new THREE.Mesh(g, netMat));
    }
  }
  for (const [mx, mz] of [[19.6, -60.5], [0.8, 71.2]]) b.box(matBlue, 5.0, 0.7, 3.2, mx, ground(mx, mz), mz, mz < 0 ? 0.35 : 0);

  const built = b.build('stadium-structure');
  built.traverse((o) => { if ((o as THREE.Mesh).isMesh) (o as THREE.Mesh).castShadow = true; });
  group.add(built);

  // ---- colliders: the stands' shells as one trimesh, a smooth ramp over the seating rows, the roof slab
  const wv = new THREE.Vector3();
  const verts = new Float32Array(colTris.length);
  for (let i = 0; i < colTris.length; i += 3) {
    wv.set(colTris[i], colTris[i + 1], colTris[i + 2]).applyMatrix4(M);
    verts[i] = wv.x; verts[i + 1] = wv.y; verts[i + 2] = wv.z;
  }
  phys.addStaticMesh(verts, Uint32Array.from({ length: verts.length / 3 }, (_, i) => i));
  const q = new THREE.Quaternion();
  const cuboid = (hx: number, hy: number, hz: number, x: number, y: number, z: number, rotZ = 0) => {
    q.setFromEuler(new THREE.Euler(0, STADIUM.rot, rotZ, 'YXZ'));
    phys.world.createCollider(phys.R.ColliderDesc.cuboid(hx, hy, hz).setTranslation(...worldXYZ(M, x, y, z)).setRotation({ x: q.x, y: q.y, z: q.z, w: q.w }));
  };
  const dx = TREAD * ROWS, dy = RISE * (ROWS - 1), len = Math.hypot(dx, dy), ang = Math.atan2(dy, dx);
  cuboid(len / 2, 0.15, (MS.z1 - MS.z0) / 2, X0 - dx / 2, Y1 + dy / 2 - 0.12, (MS.z0 + MS.z1) / 2, -ang);
  cuboid((MS.front - MS.back) / 2, 0.2, (MS.z1 - MS.z0) / 2, (MS.front + MS.back) / 2, MS.roof - 0.17, (MS.z0 + MS.z1) / 2);

  return { group };
}

/**
 * The LiDAR ground model has a 7.5 m hump inside the main stand (local z -36..-12: part of the stand's
 * concrete classified as ground), which pokes through the seats and bulges the outer lanes. The stand hides
 * the real ground there, so that patch is replaced by the slope between its undisturbed north and south
 * edges. Only lowers vertices; call right after Terrain.applyDtm (before the meshes and the physics).
 */
export function flattenStadium(t: Terrain) {
  const c = Math.cos(STADIUM.rot), s = Math.sin(STADIUM.rot);
  const toW = (x: number, z: number): [number, number] => [STADIUM.x + c * x + s * z, STADIUM.z - s * x + c * z];
  const X0 = -84, X1 = -30, Z0 = -46, Z1 = -2;   // the hump's skirt reaches past the back wall
  let minx = Infinity, maxx = -Infinity, minz = Infinity, maxz = -Infinity;
  for (const [x, z] of [[X0, Z0], [X1, Z0], [X0, Z1], [X1, Z1]]) {
    const [wx, wz] = toW(x, z);
    minx = Math.min(minx, wx); maxx = Math.max(maxx, wx); minz = Math.min(minz, wz); maxz = Math.max(maxz, wz);
  }
  const ix0 = Math.max(0, Math.floor((minx - t.box.minx) / t.step)), ix1 = Math.min(t.nx - 1, Math.ceil((maxx - t.box.minx) / t.step));
  const iz0 = Math.max(0, Math.floor((minz - t.box.minz) / t.step)), iz1 = Math.min(t.nz - 1, Math.ceil((maxz - t.box.minz) / t.step));
  const edits: [number, number][] = [];
  for (let iz = iz0; iz <= iz1; iz++) for (let ix = ix0; ix <= ix1; ix++) {
    const dx = t.box.minx + ix * t.step - STADIUM.x, dz = t.box.minz + iz * t.step - STADIUM.z;
    const lx = c * dx - s * dz, lz = s * dx + c * dz;
    if (lx < X0 || lx > X1 || lz < Z0 || lz > Z1) continue;
    const k = (lz - Z0) / (Z1 - Z0);
    const v = t.heightAt(...toW(lx, Z0)) * (1 - k) + t.heightAt(...toW(lx, Z1)) * k + 0.03;
    const i = iz * t.nx + ix;
    if (t.h[i] > v) edits.push([i, v]);
  }
  for (const [i, v] of edits) t.h[i] = v;
}

function worldXYZ(M: THREE.Matrix4, x: number, y: number, z: number): [number, number, number] {
  const v = new THREE.Vector3(x, y, z).applyMatrix4(M);
  return [v.x, v.y, v.z];
}
