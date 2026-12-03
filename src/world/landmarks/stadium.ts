// Estádio Municipal de Vila Real de Santo António, the heart of the Complexo Desportivo (Centro de Alto
// Rendimento). The 400 m track, the pitch (fitted to the painted lines) and the four floodlight masts (from their
// shadows) were measured on the DGT 2023 30 cm ortho. Both roofs come from the Google 3D tiles, sampled every
// 1-1.5 m (heights above the pitch centre): on the ortho their high edges lean 2.5-3.5 m off, while the tiles'
// track and pitch lines sit on the ortho's. Shapes follow the user's drone photos, Google 3D tiles views and two
// Commons photos (Anders Henrikson, CC BY 2.0; Lusitano FC 2016, CC BY-SA 4.0): the main stand's white roof,
// its cantilever rising to the front edge, hung from a row of masts with zig-zag stays, light seats split by red
// stairways and two vomitories; the curved south stand, a glazed two-storey building under an arched white roof
// with a blue stripe along its crest (the Centro Médico in its west end: a taller flat-topped block behind a
// canopy, joined to the rest by a light-blue glazed bay), white masts leaning over the track. It replaces the
// generic extrusions of OSM ways 292210648, 686641189 and 473305055 (see data.ts).
//
// Stadium frame: origin = track centre; local z runs along the axis toward the south bend (14.3° east of south),
// local x across toward the east side. The main stand is at x < 0; the curved stand wraps the south bend.
import * as THREE from 'three';
import type { Terrain } from '../ground';
import type { Physics } from '../../sim/physics';
import type { Box } from '../data';
import { Batch, beam, paintMat } from './kit';
import { BALL_SPOTS, CAGES, GOALS, LIFTS, PITCHES } from '../sport';
import { bindNight, nightUniforms } from '../lighting';

export const STADIUM = { x: -286.1, z: 670.9, rot: (14.3 * Math.PI) / 180 };
const HALF = 42.195;                     // half straight: the curve centres are at z = ±HALF
const RI = 36.5, LANE = 1.22, RO = RI + 8 * LANE;
const D2R = Math.PI / 180;

/** Smooth curve through (x, y) knots with x increasing; monotone between knots (Fritsch-Carlson cubic Hermite). */
function smoothCurve(k: [number, number][]): (x: number) => number {
  const n = k.length, d: number[] = [], m: number[] = [];
  for (let i = 0; i < n - 1; i++) d.push((k[i + 1][1] - k[i][1]) / (k[i + 1][0] - k[i][0]));
  m.push(d[0]);
  for (let i = 1; i < n - 1; i++) m.push(d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2);
  m.push(d[n - 2]);
  for (let i = 0; i < n - 1; i++) {
    if (d[i] === 0) { m[i] = 0; m[i + 1] = 0; continue; }
    const a = m[i] / d[i], b = m[i + 1] / d[i], s = a * a + b * b;
    if (s > 9) { const t = 3 / Math.sqrt(s); m[i] = t * a * d[i]; m[i + 1] = t * b * d[i]; }
  }
  return (x: number) => {
    if (x <= k[0][0]) return k[0][1];
    if (x >= k[n - 1][0]) return k[n - 1][1];
    let i = 0;
    while (x > k[i + 1][0]) i++;
    const h = k[i + 1][0] - k[i][0], t = (x - k[i][0]) / h, t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * k[i][1] + (t3 - 2 * t2 + t) * h * m[i] + (-2 * t3 + 3 * t2) * k[i + 1][1] + (t3 - t2) * h * m[i + 1];
  };
}

// Main stand: the seating's front wall on the track apron (edge); the roof outline (front, back, z0..z1) and
// its section from the 3D tiles: a gutter line 13.65 m up 9 m in from the back edge, the cantilever rising to
// 16.6 m at the front edge, the back edge turned up to 14.5 m. Behind a concourse at the top of the rows, the
// back of the stand is closed up to the roof (rooms, the blue-glazed press/VIP band in the middle).
const MS = { z0: -51.0, z1: 56.8, edge: -47.2, front: -50.5, back: -73.0 };
const msRoofY = smoothCurve([[-73.0, 14.5], [-71.5, 14.15], [-67.5, 13.7], [-63.5, 13.65], [-60.0, 14.1], [-56.5, 14.95], [-53.5, 15.8], [-50.5, 16.6]]);
const ROWS = 16, TREAD = 0.85, RISE = 0.45, X0 = -48.9, Y1 = 1.5;
const rowX = (k: number) => X0 - TREAD * k;          // front edge of row k
const rowY = (k: number) => Y1 + RISE * k;           // top of row k
const TOP = rowY(ROWS - 1), BLOCK = -67.5;           // concourse level; front wall of the closed back block
const SECT = 9, AISLE = 1.2, SEAT = 0.5;
const SEAT0 = MS.z0 + 0.6, SECT_W = (MS.z1 - MS.z0 - 1.2 - (SECT - 1) * AISLE) / SECT;
const sectStart = (s: number) => SEAT0 + s * (SECT_W + AISLE);
const VOMS = [3, 5].map((s) => sectStart(s) + SECT_W / 2);   // vomitories mid-section, rows 3..8
const VOM_W = 3.0, VOM_K0 = 3, VOM_K1 = 8;

// Curved stand, polar about the south curve centre: phi from +z toward +x; radii and heights from the 3D tiles.
// Central part (phiJ..phi1): the glazed front under an arched wing, 5.75 m at its front edge, cresting at 10.35 m
// two-thirds back and curling down to 5.35 m over the back wall. West part (phi0..phiJ, the Centro Médico): a 6 m
// canopy in front of a taller block whose roof is flat at 10.85 m; its last 7.5° (phiA..phiJ) are a light-blue
// glazed bay. 15 masts, 8.2° apart, their tops 1 m in front of the roof edge and 11.2-11.4 m up.
const CS = { phi0: -60.7 * D2R, phiA: -31 * D2R, phiJ: -23.5 * D2R, phi1: 61 * D2R };
const CR = { front: 52.0, glass: 53.4, back: 81.4 };
const WR = { canopy: 50.6, front: 55.8, back: 79.3 };
const centralY = smoothCurve([[52.0, 5.75], [54.0, 6.15], [56.0, 6.45], [58.0, 7.0], [60.0, 7.75], [62.0, 8.6], [64.0, 9.35], [66.0, 9.95],
  [68.0, 10.25], [70.0, 10.35], [72.0, 10.25], [74.0, 9.85], [76.0, 9.1], [78.0, 8.35], [79.3, 7.5], [80.4, 6.4], [81.0, 5.75], [81.4, 5.35]]);
const westY = smoothCurve([[55.8, 9.5], [57.0, 9.85], [58.5, 10.3], [60.0, 10.7], [62.0, 10.85], [67.0, 10.85], [69.0, 10.65], [71.0, 10.15],
  [73.0, 9.45], [75.0, 8.8], [76.5, 8.1], [77.8, 7.1], [78.7, 6.1], [79.3, 5.4]]);
const canopyY = (r: number) => 5.9 + (0.5 * (r - WR.canopy)) / (WR.front - WR.canopy);
/** Roof top height at (r, phi), whichever part is there. */
const curveRoofY = (r: number, phi: number) => (phi < CS.phiJ ? (r < WR.front ? canopyY(r) : westY(r)) : centralY(r));
const STRIPE_C: [number, number] = [69.0, 70.9], STRIPE_W: [number, number] = [64.0, 65.9];
const TH = 0.32;                         // curved roof sheet thickness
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

/** The four floodlights at night: illuminance on the floor from each mast head (35.6 m up), inverse square x
 *  incidence cosine (E = I h / d^3), inside a beam aimed at the centre spot; ~1 at the centre spot. */
const FLOOD_H = 35.6;
const FLOOD_GLSL = /* glsl */ `
uniform float uNight;
float stadiumFlood(vec2 p) {
  float e = 0.0;
  ${FLOODS.map(([x, z]) => `{
    vec3 L = vec3(${x.toFixed(2)}, ${FLOOD_H.toFixed(1)}, ${z.toFixed(2)});
    vec3 d = vec3(p.x, 0.0, p.y) - L; float r = length(d);
    vec3 aim = normalize(-L);
    float cone = smoothstep(0.62, 0.86, dot(d / r, aim));
    e += cone * ${FLOOD_H.toFixed(1)} / (r * r * r);
  }`).join(' ')}
  return min(e * 7600.0, 2.2);
}`;

function floorMaterial(): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.9, metalness: 0, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  m.onBeforeCompile = (s) => {
    bindNight(s);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vSt;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvSt = position.xz;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\n' + FLOOR_GLSL + FLOOD_GLSL)
      // floodlit at night: cool-white light on the albedo, on top of the scene's own lighting
      .replace('#include <opaque_fragment>', 'outgoingLight += diffuseColor.rgb * vec3(1.0, 0.97, 0.92) * stadiumFlood(vSt) * uNight * 0.9;\n#include <opaque_fragment>')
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
let haloTex: THREE.Texture | null = null;
function haloMat() {
  if (!haloTex) {
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const g = c.getContext('2d')!, gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, 'rgba(255,250,240,1)'); gr.addColorStop(0.12, 'rgba(255,248,235,0.75)'); gr.addColorStop(0.4, 'rgba(255,245,230,0.18)'); gr.addColorStop(1, 'rgba(255,245,230,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    haloTex = new THREE.CanvasTexture(c); haloTex.colorSpace = THREE.SRGBColorSpace;
  }
  return new THREE.SpriteMaterial({ map: haloTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0, fog: false });
}
/** The stepped section of the main stand (x/y), extruded along z. `vom` cuts rows VOM_K0..VOM_K1 down to a landing. */
function standSection(vom: boolean): THREE.Shape {
  const s = new THREE.Shape();
  s.moveTo(MS.edge, -0.6);
  s.lineTo(MS.edge, 1.25);
  s.lineTo(MS.edge - 0.3, 1.25);
  s.lineTo(MS.edge - 0.3, 1.05);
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
  s.lineTo(BLOCK, TOP);
  for (const x of [BLOCK, -69.5, -71.5, MS.back]) s.lineTo(x, msRoofY(x) - 0.35);   // closed up to the roof's underside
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
  const atrium = paintMat('#8db9de', 0.22, 0.35);
  const cladding = paintMat('#dde3e8', 0.6, 0.05);
  const rail = paintMat('#9fb4c4', 0.4, 0.5);
  const glass = new THREE.MeshStandardMaterial({ color: '#0f1a22', roughness: 0.12, metalness: 0.55, envMapIntensity: 0.45 });
  const dark = new THREE.MeshStandardMaterial({ color: '#1b1d20', roughness: 0.9 });
  const lampHouse = paintMat('#5c6166', 0.5, 0.6);
  const lens = new THREE.MeshStandardMaterial({ color: '#e4e9ec', roughness: 0.15, metalness: 0.2 });
  // the 120 floodlight lenses blaze at night
  lens.onBeforeCompile = (s) => {
    bindNight(s);
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uNight;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance = vec3(1.0, 0.97, 0.9) * 7.0 * uNight;');
  };
  lens.customProgramCacheKey = () => 'stadium-flood-lens';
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
    b.box(red, X0 - (MS.edge - 0.3), 0.02, AISLE, (X0 + MS.edge - 0.3) / 2, 1.05, z);
  }
  // Front parapet rail; blue panels behind the top rows in the middle (press/VIP band).
  b.box(rail, 0.06, 0.06, MS.z1 - MS.z0, MS.edge - 0.15, 2.22, (MS.z0 + MS.z1) / 2);
  for (let z = MS.z0 + 1; z < MS.z1; z += 2.5) b.box(rail, 0.05, 0.97, 0.05, MS.edge - 0.15, 1.25, z);
  b.box(blueBand, 0.05, 2.6, 37.4, BLOCK + 0.03, TOP, 2.3);
  // Back facade (west): glazed ground floor and window bands between the masts.
  const NM = 22, mastZ = (i: number) => MS.z0 + 2.4 + (i * (MS.z1 - MS.z0 - 4.8)) / (NM - 1);
  for (let i = 0; i < NM - 1; i++) {
    const za = mastZ(i) + 0.45, zb = mastZ(i + 1) - 0.45, zm = (za + zb) / 2;
    b.box(glass, 0.08, 2.6, zb - za, MS.back - 0.03, 0.4, zm);
    b.box(glass, 0.08, 1.5, zb - za, MS.back - 0.03, 4.4, zm);
    b.box(glass, 0.08, 1.2, zb - za, MS.back - 0.03, 8.4, zm);
    b.box(glass, 0.08, 1.0, zb - za, MS.back - 0.03, 11.6, zm);
  }
  // Roof: a white slab following the measured section (seen from below from the pitch), a deep front fascia, a
  // low upstand along the back edge, ribs under it at every mast. (u runs along z, w from the back to the front:
  // unflipped faces up.)
  const msSheet = (dy: number, up: boolean) => sheet((u, w) => {
    const x = MS.back + (MS.front - MS.back) * w;
    return new THREE.Vector3(x, msRoofY(x) + dy, MS.z0 + (MS.z1 - MS.z0) * u);
  }, 1, 18, !up);
  const msTop = msSheet(0, true);
  b.add(roofTop, msTop); solid(msTop);
  b.add(white, msSheet(-0.35, false));
  for (const [z, flip] of [[MS.z0, false], [MS.z1, true]] as [number, boolean][]) {
    b.add(white, ribbon(Array.from({ length: 19 }, (_, j) => {
      const x = MS.back + ((MS.front - MS.back) * j) / 18;
      return [new THREE.Vector3(x, msRoofY(x) - 0.35, z), new THREE.Vector3(x, msRoofY(x), z)] as [THREE.Vector3, THREE.Vector3];
    }), flip));
  }
  b.box(white, 0.3, 1.0, MS.z1 - MS.z0 + 0.3, MS.front + 0.1, msRoofY(MS.front) - 0.92, (MS.z0 + MS.z1) / 2);
  b.box(white, 0.25, 0.55, MS.z1 - MS.z0 + 0.3, MS.back + 0.1, msRoofY(MS.back) - 0.4, (MS.z0 + MS.z1) / 2);
  const ribX = [BLOCK, -63.5, -60, -56.5, -53.5, MS.front + 0.3];
  for (let i = 0; i < NM; i++) {
    const z = mastZ(i);
    for (let k = 0; k < ribX.length - 1; k++) {
      const xa = ribX[k], xb = ribX[k + 1];
      b.add(steel, beam(new THREE.Vector3(xa, msRoofY(xa) - 0.55, z), new THREE.Vector3(xb, msRoofY(xb) - 0.55, z), 0.22, 0.4));
    }
  }
  // Masts behind the back wall, their zig-zag stays down to the back edge and a tie to the front edge.
  const mastTop = 21.0, xM = MS.back - 0.32, xA = MS.back - 4.5;
  for (let i = 0; i < NM; i++) {
    const z = mastZ(i), gm = ground(xM, z), ga = ground(xA, z);
    b.cyl(steel, 0.16, 0.2, mastTop + 0.6 - gm, xM, gm - 0.6, z, 10);
    b.cyl(steel, 0.05, 0.16, 0.6, xM, mastTop, z, 8);
    const top = new THREE.Vector3(xM, mastTop - 0.2, z);
    const sp = (MS.z1 - MS.z0 - 4.8) / (NM - 1);
    // the zig-zag: each mast top is stayed down to the roof's back edge half a bay either side
    for (const side of [-1, 1]) {
      const zz = THREE.MathUtils.clamp(z + side * sp / 2, MS.z0 + 0.4, MS.z1 - 0.4);
      b.add(steel, beam(top, new THREE.Vector3(MS.back + 0.9, msRoofY(MS.back + 0.9) + 0.02, zz), 0.09));
    }
    // and a tie from the top to the front edge, carrying the cantilever
    b.add(cable, beam(top, new THREE.Vector3(MS.front + 0.6, msRoofY(MS.front + 0.6) + 0.02, z), 0.04));
    b.add(cable, beam(top, new THREE.Vector3(xA, ga + 0.1, z), 0.05));   // back stay to its anchor
    b.box(concrete, 0.8, 0.5, 0.8, xA, ga - 0.2, z);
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
  const gAt = (v: THREE.Vector3) => ground(v.x, v.z);
  const footAt = (r: number) => (phi: number) => gAt(cs(r, phi)) + 0.25;
  // (sheet winding: u along phi, w outward -> unflipped faces down; ribbons along phi unflipped face the pitch,
  // ribbons along r unflipped face increasing phi)
  // radial samples crowd toward the back edge, where the roofs curl down
  const warp = (w: number) => 1 - Math.pow(1 - w, 1.5);
  const roofSheet = (pa: number, pb: number, ra: number, rb: number, Y: (r: number) => number, dy: number, n: number, m: number, up: boolean, wf = (w: number) => w) =>
    sheet((u, w) => { const r = ra + (rb - ra) * wf(w), v = cs(r, pa + (pb - pa) * u); v.y = Y(r) + dy; return v; }, n, m, up);
  /** A roof slab over phi pa..pb, r ra..rb: top, white underside, fascias along both edges, both ends capped. */
  const roofPart = (pa: number, pb: number, ra: number, rb: number, Y: (r: number) => number, n: number, m: number, top: THREE.Material) => {
    const tg = roofSheet(pa, pb, ra, rb, Y, 0, n, m, true, warp);
    b.add(top, tg); solid(tg);
    b.add(white, roofSheet(pa, pb, ra, rb, Y, -TH, n, m, false, warp));
    for (const [r, flip] of [[ra, false], [rb, true]] as [number, boolean][]) {
      b.add(white, ribbon(Array.from({ length: n + 1 }, (_, i) => {
        const lo = cs(r, pa + ((pb - pa) * i) / n), hi = lo.clone();
        lo.y = Y(r) - TH - 0.02; hi.y = Y(r) + 0.02;
        return [lo, hi] as [THREE.Vector3, THREE.Vector3];
      }), flip));
    }
    for (const [phi, flip] of [[pa, true], [pb, false]] as [number, boolean][]) {
      b.add(white, ribbon(Array.from({ length: m + 1 }, (_, j) => {
        const r = ra + (rb - ra) * warp(j / m), lo = cs(r, phi), hi = lo.clone();
        lo.y = Y(r) - TH; hi.y = Y(r);
        return [lo, hi] as [THREE.Vector3, THREE.Vector3];
      }), flip));
    }
  };
  roofPart(CS.phiJ, CS.phi1, CR.front, CR.back, centralY, 56, 22, roofTop);
  roofPart(CS.phi0, CS.phiA, WR.front, WR.back, westY, 22, 18, roofTop);
  roofPart(CS.phiA, CS.phiJ, WR.front, WR.back, westY, 5, 18, atrium);
  roofPart(CS.phi0, CS.phiJ, WR.canopy, WR.front, canopyY, 28, 1, roofTop);
  // the blue stripe along the crest (and along the front of the west block's roof)
  b.add(blueStripe, roofSheet(CS.phiJ + 1 * D2R, 59 * D2R, STRIPE_C[0], STRIPE_C[1], centralY, 0.03, 64, 2, true));
  b.add(blueStripe, roofSheet(CS.phi0 + 1 * D2R, CS.phiA, STRIPE_W[0], STRIPE_W[1], westY, 0.03, 24, 2, true));
  // rooftop plant on the west block
  for (let k = 0; k < 4; k++) { const phi = (-52 + k * 5) * D2R, p = cs(66, phi); b.box(concrete, 1.6, 0.9, 1.1, p.x, westY(66) - 0.05, p.z, phi); }

  /** A vertical band at radius r over phi pa..pb, from y0(phi) to y1(phi); faces the pitch unless `out`. */
  const band = (r: number, pa: number, pb: number, y0f: (phi: number) => number, y1f: (phi: number) => number, n: number, out = false) =>
    ribbon(Array.from({ length: n + 1 }, (_, i) => {
      const phi = pa + ((pb - pa) * i) / n, lo = cs(r, phi), hi = lo.clone();
      lo.y = y0f(phi); hi.y = y1f(phi);
      return [lo, hi] as [THREE.Vector3, THREE.Vector3];
    }), out);
  /** Glazed front: glass from a plinth up to `top`, white floor-slab bands, mullions every other step. */
  const front = (r: number, pa: number, pb: number, top: number, n: number, slabs: [number, number][]) => {
    const foot = footAt(r);
    const g = band(r, pa, pb, foot, () => top, n);
    b.add(glass, g); solid(g);
    for (const [ya, yb] of slabs) b.add(white, band(r - 0.08, pa, pb, () => ya, () => yb, n));
    b.add(concrete, band(r - 0.05, pa, pb, (p) => foot(p) - 0.7, foot, n));
    for (let i = 0; i <= n; i += 2) {
      const phi = pa + ((pb - pa) * i) / n, p = cs(r - 0.06, phi), y = foot(phi);
      b.box(white, 0.12, top - y, 0.12, p.x, y, p.z, phi);
    }
  };
  front(CR.glass, CS.phiJ, CS.phi1, centralY(CR.glass) - TH, 60, [[2.85, 3.3]]);
  // the west block: glazed under the canopy, clad in pale panels from the canopy up to its roof (3D tiles views)
  const yCan = canopyY(WR.front) - TH;
  front(WR.front, CS.phi0, CS.phiJ, yCan, 36, [[2.85, 3.3]]);
  const clad = band(WR.front, CS.phi0, CS.phiJ, () => yCan, () => westY(WR.front) - TH, 36);
  b.add(cladding, clad); solid(clad);
  // back walls (low, white; the bay's glazed) with a few small windows and doors
  const backWall = (r: number, pa: number, pb: number, Y: (r: number) => number, n: number, mat: THREE.Material) => {
    const g = band(r, pa, pb, () => -0.4, () => Y(r) - TH, n, true);
    b.add(mat, g); solid(g);
    if (mat !== white) return;
    for (let i = 2; i < n - 1; i += 5) {
      const phi = pa + ((pb - pa) * (i + 0.5)) / n, p = cs(r + 0.05, phi), gy = gAt(p), door = i % 10 === 2;
      b.box(door ? dark : glass, 2.2, door ? 2.3 : 1.1, 0.1, p.x, door ? gy : gy + 2.2, p.z, phi);
    }
  };
  backWall(CR.back - 0.4, CS.phiJ, CS.phi1, centralY, 60, white);
  backWall(WR.back - 0.4, CS.phi0, CS.phiA, westY, 24, white);
  backWall(WR.back - 0.4, CS.phiA, CS.phiJ, westY, 6, atrium);
  /** A wall in the radial plane at phi, from the ground up to the roof's underside over the radii `rs`. */
  const endWall = (phi: number, rs: number[], Y: (r: number) => number) => {
    const sh = new THREE.Shape();
    sh.moveTo(rs[0], -0.4);
    for (const r of rs) sh.lineTo(r, Y(r) - TH);
    sh.lineTo(rs[rs.length - 1], -0.4);
    sh.closePath();
    const g = new THREE.ExtrudeGeometry(sh, { depth: 0.3, bevelEnabled: false });
    g.rotateY(-Math.PI / 2); g.rotateY(phi); g.translate(0, 0, HALF);   // shape x = radius, y = height
    b.add(white, g); solid(g);
  };
  const steps = (ra: number, rb: number, extra: number[] = []) => {
    const out = [...extra];
    for (let k = 0; k <= 24; k++) out.push(ra + ((rb - ra) * k) / 24);
    return [...new Set(out.map((v) => +v.toFixed(3)))].filter((v) => v >= ra && v <= rb).sort((p, q) => p - q);
  };
  endWall(CS.phi0, steps(WR.front, WR.back - 0.4), westY);
  endWall(CS.phi1, steps(CR.glass, CR.back - 0.4), centralY);
  // the joint between the two parts: one wall under whichever roof is higher
  endWall(CS.phiJ, steps(CR.glass, CR.back - 0.4, [WR.front - 0.01, WR.front + 0.01, WR.back]),
    (r) => (r >= WR.front && r <= WR.back ? Math.max(centralY(r), westY(r)) : centralY(r)));
  // the east end wall is glazed high up (Commons photo)
  {
    const rm = 67.5, t = new THREE.Vector3(Math.cos(CS.phi1), 0, -Math.sin(CS.phi1)), p = cs(rm, CS.phi1).addScaledVector(t, 0.06);
    b.box(glass, 18, 3.2, 0.1, p.x, 3.4, p.z, CS.phi1 + Math.PI / 2);
  }
  // masts: narrow A-frames standing in front of the glass and leaning out over the track, stayed back over the
  // roof (the thin lines on the roof in the photos), the roof's front edge tied to them
  for (let k = 0; k < 15; k++) {
    const phi = (-57 + 8.2 * k) * D2R, west = phi < CS.phiJ;
    const rf = west ? WR.canopy : CR.front, yf = west ? canopyY(WR.canopy) : centralY(CR.front);
    const top = cs(rf - 1.0, phi); top.y = west ? 11.2 : 11.4;
    const rb = rf + 0.45, baseMid = new THREE.Vector3();
    for (const side of [-1, 1]) {
      const base = cs(rb, phi + (side * 1.15) / rb); base.y = gAt(base) - 0.3;
      b.add(steel, beam(base, top, 0.2));
      baseMid.addScaledVector(base, 0.5);
    }
    for (const side of [-1, 1]) {
      const ph = phi + side * 3.2 * D2R, r = ph < CS.phiJ ? WR.front + 6 : CR.front + 10;
      const at = cs(r, ph); at.y = curveRoofY(r, ph) + 0.02;
      b.add(cable, beam(top, at, 0.05));
    }
    const kk = (yf - 0.25 - baseMid.y) / (top.y - baseMid.y), mid = baseMid.clone().lerp(top, kk);
    const edge = cs(rf, phi); edge.y = mid.y;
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
    // night glow around the lamp head (additive halo)
    const halo = new THREE.Sprite(haloMat());
    halo.position.set(fx, gy + H + 1.6, fz); halo.scale.setScalar(22);
    halo.onBeforeRender = () => { (halo.material as THREE.SpriteMaterial).opacity = 0.75 * nightUniforms.uNight.value; };
    halo.renderOrder = 5;
    group.add(halo);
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

  // ---- the goals (Google 3D tiles: a full-size white goal with its net on each goal line), and the match ball
  {
    const W = 7.32, GH = 2.44, D = 2.0, R = 0.06;
    const goalWhite = paintMat('#f2f2ef', 0.45, 0.1);
    const net = new THREE.MeshStandardMaterial({ color: '#f0f0ee', map: netTexture(), alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.85 });
    b.setUV(net, 0.4);
    const toWorld = (v: THREE.Vector3) => v.clone().applyMatrix4(M);
    for (const sz of [-1, 1]) {
      const z0 = sz * 52.5;
      const P = (x: number, dz: number, y: number) => new THREE.Vector3(x, ground(x, z0 + sz * dz) + y, z0 + sz * dz);
      const hw = W / 2 + R;
      for (const sx of [-1, 1]) {
        b.add(goalWhite, beam(P(sx * hw, 0, -0.1), P(sx * hw, 0, GH + R), R * 2));
        b.add(goalWhite, beam(P(sx * hw, 0, GH), P(sx * hw, D * 0.6, GH - 0.2), R * 1.1));
        b.add(goalWhite, beam(P(sx * hw, D * 0.6, GH - 0.2), P(sx * hw, D, 0.02), R * 1.1));
        b.add(goalWhite, beam(P(sx * hw, 0, 0.02), P(sx * hw, D, 0.02), R * 1.1));
      }
      b.add(goalWhite, beam(P(-hw - R, 0, GH + R), P(hw + R, 0, GH + R), R * 2));
      b.add(goalWhite, beam(P(-hw, D, 0.02), P(hw, D, 0.02), R * 1.1));
      const quad = (v: THREE.Vector3[]) => {
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute([v[0], v[1], v[2], v[0], v[2], v[3]].flatMap((p) => [p.x, p.y, p.z]), 3));
        g.computeVertexNormals();
        b.add(net, g);
      };
      quad([P(-hw, 0, GH), P(hw, 0, GH), P(hw, D * 0.6, GH - 0.2), P(-hw, D * 0.6, GH - 0.2)]);
      quad([P(-hw, D * 0.6, GH - 0.2), P(hw, D * 0.6, GH - 0.2), P(hw, D, 0.02), P(-hw, D, 0.02)]);
      for (const sx of [-1, 1]) quad([P(sx * hw, 0, GH), P(sx * hw, D * 0.6, GH - 0.2), P(sx * hw, D, 0.02), P(sx * hw, 0, 0.02)]);
      // posts and bar solid to a ball (world colliders); the net is the balls' own
      const pole = (a: THREE.Vector3, c: THREE.Vector3) => {
        const p0 = toWorld(a), p1 = toWorld(c), ax = p1.clone().sub(p0), len = ax.length();
        const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), ax.normalize()), m = p0.add(p1).multiplyScalar(0.5);
        phys.world.createCollider(phys.R.ColliderDesc.capsule(len / 2, R).setTranslation(m.x, m.y, m.z).setRotation({ x: q.x, y: q.y, z: q.z, w: q.w }).setRestitution(0.5));
      };
      for (const sx of [-1, 1]) pole(P(sx * hw, 0, 0), P(sx * hw, 0, GH + R));
      pole(P(-hw - R, 0, GH + R), P(hw + R, 0, GH + R));
      const c0 = toWorld(P(0, 0, 0)), n = toWorld(P(0, 1, 0)).sub(c0).setY(0).normalize(), t = toWorld(P(1, 0, 0)).sub(c0).setY(0).normalize();
      GOALS.push({ c: c0, n, t, w: W, h: GH, d: D, home: toWorld(new THREE.Vector3(0, ground(0, 0), 0)) });
    }
    // balls on the centre spot, both penalty spots and out on the grass
    for (const [x, z] of [[0, 0], [0, -41.5], [0, 41.5], [-14, -22], [16, 19]]) BALL_SPOTS.push({ kind: 'foot', x: STADIUM.x + c * x + s * z, z: STADIUM.z - s * x + c * z });
    // the floor (grass and track) stands 4.5 cm over the terrain: the balls are drawn on it
    LIFTS.push((wx, wz) => {
      const dx = wx - STADIUM.x, dz = wz - STADIUM.z, x = c * dx - s * dz, z = s * dx + c * dz;
      return Math.hypot(x, Math.max(Math.abs(z) - HALF, 0)) < (z > 40 ? 54.5 : 50.6) ? 0.045 : 0;
    });
    // the balls stay on the grass: an invisible wall (balls only) where the green meets the track (the floor
    // shader's edge: inside the track's inner kerb, RI round the bends, and short of the tartan past |z| 55.5)
    CAGES.push({ cx: STADIUM.x, cz: STADIUM.z, ux: c, uz: -s, top: 60, sd: (x, z) => Math.max(Math.hypot(x, Math.max(Math.abs(z) - HALF, 0)) - RI, Math.abs(z) - 55.5) });
    // the grass (and a little round it): he runs like a player there
    PITCHES.push((wx, wz) => {
      const dx = wx - STADIUM.x, dz = wz - STADIUM.z, x = c * dx - s * dz, z = s * dx + c * dz;
      return Math.abs(x) < 38 && Math.abs(z) < 56;
    });
  }

  const built = b.build('stadium-structure');
  built.traverse((o) => { if ((o as THREE.Mesh).isMesh) (o as THREE.Mesh).castShadow = true; });
  group.add(built);

  // ---- colliders: the stands' shells and both roofs as one trimesh, a smooth ramp over the seating rows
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

  return { group };
}

/**
 * The stadium's hard ground as a signed distance (m, < 0 inside): the floor (track, kerbs, aprons, infield, pitch)
 * and the ground under both stands. The aerial saw lawn on the north bend's outer lanes and apron, and the grass
 * cards grew through the tartan: main.ts takes this out of the lawn map (vegetation/green.ts carveGreen).
 */
export function stadiumHardSD(x: number, z: number): number {
  const c = Math.cos(STADIUM.rot), s = Math.sin(STADIUM.rot);
  const dx = x - STADIUM.x, dz = z - STADIUM.z;
  const lx = c * dx - s * dz, lz = s * dx + c * dz;
  const floor = Math.hypot(lx, Math.max(Math.abs(lz) - HALF, 0)) - (lz > 40 ? 54.5 : 50.6);
  const qx = Math.abs(lx - (MS.back + MS.edge) / 2) - (MS.edge - MS.back) / 2, qz = Math.abs(lz - (MS.z0 + MS.z1) / 2) - (MS.z1 - MS.z0) / 2;
  const main = Math.hypot(Math.max(qx, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qz), 0);
  const r = Math.hypot(lx, lz - HALF), phi = Math.atan2(lx, lz - HALF);
  const curved = Math.max(WR.canopy - r, r - CR.back, Math.max(CS.phi0 - phi, phi - CS.phi1) * r);
  return Math.min(floor, main, curved);
}
/** The world box stadiumHardSD's surface fits in. */
export function stadiumHardBounds(): Box {
  const c = Math.cos(STADIUM.rot), s = Math.sin(STADIUM.rot);
  const b: Box = { minx: Infinity, minz: Infinity, maxx: -Infinity, maxz: -Infinity };
  for (const [x, z] of [[MS.back, -HALF - 50.6], [72, -HALF - 50.6], [MS.back, HALF + CR.back], [72, HALF + CR.back]]) {
    const wx = STADIUM.x + c * x + s * z, wz = STADIUM.z - s * x + c * z;
    b.minx = Math.min(b.minx, wx); b.maxx = Math.max(b.maxx, wx); b.minz = Math.min(b.minz, wz); b.maxz = Math.max(b.maxz, wz);
  }
  return b;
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
