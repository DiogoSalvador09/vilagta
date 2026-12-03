// The Atlantic off the town: Praia de Santo António and Monte Gordo's beach to the west of the Guadiana's
// breakwaters, Isla Canela's to the east. The coastline is OpenStreetMap's (tools/bake-coast.mjs ->
// public/world/coast.json), all of it in the far ring (the near box stops ~600 m short of the sea).
//  - the far ground is shaped into a beach along it: a berm, a 1:15 beach face down to the waterline, a
//    shallow shelf and the sea floor (only ever lowered, so dunes and the pinewood behind stay as they are)
//  - the sea is the river's own water surface (water.ts): the same planar mirror, normal maps and sun glints,
//    so it costs no second reflection render
//  - along the beaches, one ribbon draws the dry sand of the upper beach, the dark wet band the tide leaves,
//    the swash running up and back, and the lines of foam of the waves breaking in
import * as THREE from 'three';
import { WATER_LEVEL, type Terrain } from './ground';

export interface Coast {
  /** Coastline (x, z pairs, game metres), sea on the right of its direction, ends carried 30 km on. */
  line: Float32Array;
  /** The sand-beach stretches of it. */
  beaches: Float32Array[];
  /** The Guadiana's mouth between the two breakwaters (polygon), and the breakwaters (polylines). */
  mouth: Float32Array;
  jetties: Float32Array[];
}

export async function loadCoast(): Promise<Coast | null> {
  try {
    const r = await fetch('/world/coast.json');
    if (!r.ok) throw new Error(`coast.json ${r.status}`);
    const j: { line: number[]; beaches: number[][]; mouth: number[]; jetties: number[][] } = await r.json();
    return { line: Float32Array.from(j.line), beaches: j.beaches.map((b) => Float32Array.from(b)), mouth: Float32Array.from(j.mouth ?? []), jetties: (j.jetties ?? []).map((b) => Float32Array.from(b)) };
  } catch (e) {
    console.warn('[sea] no coastline, no sea', e);
    return null;
  }
}

/** Signed distance (m) to a polyline: positive on its right (the sea). */
function signedDistance(l: Float32Array, x: number, z: number): number {
  let best = Infinity, sign = 1;
  const n = l.length / 2;
  for (let i = 0; i < n - 1; i++) {
    const ax = l[i * 2], az = l[i * 2 + 1], bx = l[i * 2 + 2], bz = l[i * 2 + 3];
    const dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz || 1;
    const t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / L2));
    const px = ax + dx * t, pz = az + dz * t;
    const d = Math.hypot(x - px, z - pz);
    if (d < best - 1e-6) {
      best = d;
      // right of the direction (x east, z south: right of (dx, dz) is (-dz, dx)); at a vertex, the mean of
      // the two segments' sides
      let nx = -dz, nz = dx;
      if (t >= 1 && i < n - 2) { nx += -(l[i * 2 + 5] - bz); nz += l[i * 2 + 4] - bx; }
      else if (t <= 0 && i > 0) { nx += -(az - l[i * 2 - 1]); nz += ax - l[i * 2 - 2]; }
      sign = (x - px) * nx + (z - pz) * nz >= 0 ? 1 : -1;
    }
  }
  return best * sign;
}

/** Beach profile (height over the praça) at signed distance d from the waterline. */
function profile(d: number): number {
  if (d < -22) return WATER_LEVEL + 1.5 + (-22 - d) * 0.07;   // the berm, rising into the dunes
  if (d < 0) return WATER_LEVEL + 1.5 * (-d / 22);             // the beach face
  if (d < 50) return WATER_LEVEL - 2.2 * (d / 50);             // the surf zone
  if (d < 400) return WATER_LEVEL - 2.2 - 5 * ((d - 50) / 350);
  return WATER_LEVEL - 7.2;
}

function inPolygon(p: Float32Array, x: number, z: number): boolean {
  let inside = false;
  for (let i = 0, j = p.length / 2 - 1; i < p.length / 2; j = i++) {
    const xi = p[i * 2], zi = p[i * 2 + 1], xj = p[j * 2], zj = p[j * 2 + 1];
    if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) inside = !inside;
  }
  return inside;
}

/** Lower the far ground into beach and sea floor along the coast (its mesh too: built from the same grid). */
export function shapeCoast(far: Terrain, farMesh: THREE.Mesh, coast: Coast) {
  const { nx, nz, step, box, h } = far;
  let changed = 0;
  for (let iz = 0; iz < nz; iz++) for (let ix = 0; ix < nx; ix++) {
    const x = box.minx + ix * step, z = box.minz + iz * step;
    const d = signedDistance(coast.line, x, z);
    const i = iz * nx + ix;
    // between the breakwaters: the river's channel out to sea
    const y = coast.mouth.length >= 6 && inPolygon(coast.mouth, x, z) ? WATER_LEVEL - 3 : d < -80 ? h[i] : profile(d);
    if (y < h[i]) { h[i] = y; changed++; }
  }
  if (changed) refreshGridMesh(far, farMesh);
}

/** Rewrite a one-piece grid mesh (Terrain.mesh) from its terrain's heights: positions and normals. */
export function refreshGridMesh(t: Terrain, mesh: THREE.Mesh) {
  const { nx, nz, step, h } = t;
  const pos = mesh.geometry.getAttribute('position') as THREE.BufferAttribute, nrm = mesh.geometry.getAttribute('normal') as THREE.BufferAttribute;
  if (pos.count !== nx * nz) return;
  const H = (ix: number, iz: number) => h[Math.min(nz - 1, Math.max(0, iz)) * nx + Math.min(nx - 1, Math.max(0, ix))];
  for (let iz = 0; iz < nz; iz++) for (let ix = 0; ix < nx; ix++) {
    const k = iz * nx + ix;
    pos.setY(k, h[k]);
    const gx = (H(ix + 1, iz) - H(ix - 1, iz)) / (2 * step), gz = (H(ix, iz + 1) - H(ix, iz - 1)) / (2 * step);
    const l = Math.hypot(gx, 1, gz);
    nrm.setXYZ(k, -gx / l, 1 / l, -gz / l);
  }
  pos.needsUpdate = nrm.needsUpdate = true;
  mesh.geometry.computeBoundingSphere(); mesh.geometry.computeBoundingBox();
}

/** The sea's polygons for the water surface: the coastline closed far out to the south, and the river's mouth. */
export function seaPolygons(coast: Coast): Float32Array[] {
  const l = coast.line, n = l.length / 2;
  const far = 60000;
  const out = [Float32Array.from([...l, l[(n - 1) * 2], far, l[0], far])];
  if (coast.mouth.length >= 6) out.push(Float32Array.from(coast.mouth));
  return out;
}

/** The breakwaters at the Guadiana's mouth: rubble mounds of grey stone along OSM's line, over the water.
 *  `only`: which of coast.jetties (0 Portuguese, 1 Spanish); Ponta da Areia (ponta.ts) builds the Portuguese one. */
export function buildJetties(coast: Coast, only?: number[]): THREE.Mesh | null {
  if (!coast.jetties.length) return null;
  const XS = [-8, -5, -2.8, -1, 1, 2.8, 5, 8], YS = [-1.6, 0.6, 2.4, 2.9, 2.9, 2.4, 0.6, -1.6];
  const pos: number[] = [], col: number[] = [], idx: number[] = [];
  const hash = (a: number, b: number) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
  for (const [ji, j] of coast.jetties.entries()) {
    if (only && !only.includes(ji)) continue;
    const pts: number[][] = [];
    for (let i = 0; i < j.length / 2 - 1; i++) {
      const ax = j[i * 2], az = j[i * 2 + 1], bx = j[i * 2 + 2], bz = j[i * 2 + 3];
      const L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.ceil(L / 4));
      for (let k = 0; k < n; k++) pts.push([ax + ((bx - ax) * k) / n, az + ((bz - az) * k) / n]);
    }
    pts.push([j[j.length - 2], j[j.length - 1]]);
    if (pts.length < 2) continue;
    const base = pos.length / 3;
    for (let i = 0; i < pts.length; i++) {
      const a = pts[Math.max(0, i - 1)], c = pts[Math.min(pts.length - 1, i + 1)];
      const dx = c[0] - a[0], dz = c[1] - a[1], L = Math.hypot(dx, dz) || 1, nx = -dz / L, nz = dx / L;
      // the mound dips at its two ends into the water
      const end = Math.min(1, i / 3, (pts.length - 1 - i) / 3);
      for (let k = 0; k < XS.length; k++) {
        const r1 = hash(i, k), r2 = hash(k + 17, i);
        const off = XS[k] + (r1 - 0.5) * 1.2;
        pos.push(pts[i][0] + nx * off, WATER_LEVEL + YS[k] * (0.55 + 0.45 * end) + (r2 - 0.5) * 0.7, pts[i][1] + nz * off);
        const g = 0.36 + 0.16 * r2 - (k === 0 || k === XS.length - 1 ? 0.1 : 0);
        col.push(g, g * 0.97, g * 0.92);
      }
    }
    for (let i = 0; i < pts.length - 1; i++) for (let k = 0; k < XS.length - 1; k++) {
      const a = base + i * XS.length + k, c = a + XS.length;
      idx.push(a, a + 1, c, a + 1, c + 1, c);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0, flatShading: true, side: THREE.DoubleSide }));
  m.name = 'jetties';
  m.receiveShadow = true;
  return m;
}

const SHORE_V = /* glsl */`
attribute vec2 aShore;
attribute float aKeep;
varying vec2 vShore;
varying float vKeep;
`;
const SHORE_F = /* glsl */`
uniform float uSeaTime;
varying vec2 vShore;
varying float vKeep;
float seaHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float seaNoise(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(seaHash(i), seaHash(i + vec2(1.0, 0.0)), f.x), mix(seaHash(i + vec2(0.0, 1.0)), seaHash(i + vec2(1.0, 1.0)), f.x), f.y);
}
`;
// After <color_fragment>: d = metres from the waterline (sea > 0), s = metres along the beach.
const SHORE_COLOUR = /* glsl */`
float sd = vShore.x, ss = vShore.y;
float tN = seaNoise(vec2(ss * 0.03, 3.0)) - 0.5;
// the swash: each wave's sheet of water runs up the beach face and slides back
float swPh = fract(uSeaTime / 8.5 + seaNoise(vec2(ss * 0.004, 9.0)) * 0.6);
float reach = -1.5 - 6.0 * sin(3.14159 * min(1.0, swPh * 1.6)) * (0.7 + 0.6 * seaNoise(vec2(ss * 0.02, floor(uSeaTime / 8.5))));
float sheet = smoothstep(reach - 0.6, reach + 0.4, sd) * (1.0 - smoothstep(0.0, 2.0, sd));
// the dunes behind the beach: low green scrub with sand between (3D tiles / Commons: the Mata reaches the beach)
float scrubN = seaNoise(vec2(ss, sd) * 0.06) * 0.6 + seaNoise(vec2(ss, sd) * 0.21) * 0.4;
float scrub = smoothstep(0.38, 0.62, scrubN) * (1.0 - smoothstep(-120.0, -92.0, sd));
vec3 dune = mix(vec3(0.62, 0.53, 0.32), vec3(0.075, 0.1, 0.045) * (0.8 + 0.5 * seaNoise(vec2(ss, sd) * 0.5)), scrub);
// sand: dry above the tide line, a dark, glossy band below it
vec3 dry = vec3(0.70, 0.60, 0.38) * (0.92 + 0.16 * seaNoise(vec2(ss, sd) * 0.15));
dry = mix(dune, dry, smoothstep(-112.0, -95.0, sd));
float wetK = smoothstep(-13.0 + tN * 5.0, -5.0, sd);
vec3 sand = mix(dry, vec3(0.25, 0.19, 0.11) * (0.9 + 0.2 * seaNoise(vec2(ss, sd) * 0.3)), wetK);
sand = mix(sand, vec3(0.14, 0.13, 0.1), sheet * 0.8);
float sandA = smoothstep(-215.0, -180.0, sd) * mix(0.8, 1.0, smoothstep(-112.0, -95.0, sd)) * (1.0 - smoothstep(0.5, 3.0, sd));
// where the ground is already the real beach (Ponta da Areia's photo), only the wet band and the water
sandA *= mix(smoothstep(-24.0, -14.0, sd), 1.0, vKeep);
// shallow water over the sand: turquoise fading out to the deep blue past the bar
float shallow = smoothstep(-0.5, 2.0, sd) * (1.0 - smoothstep(20.0, 170.0, sd)) * 0.55;
sand = mix(sand, vec3(0.03, 0.2, 0.19), step(0.5, sd));
sandA = max(sandA, shallow);
// breaking waves: foam lines rolling in from the bar, widening as they come
float waves = 0.0;
for (int k = 0; k < 3; k++) {
  float fk = float(k), T = 8.5 + fk * 1.7;
  float ph = fract(uSeaTime / T + fk * 0.37), cyc = floor(uSeaTime / T + fk * 0.37);
  float front = mix(52.0, 1.0, ph) + (seaNoise(vec2(ss * 0.012, cyc * 3.1 + fk * 11.0)) - 0.5) * 16.0;
  float x = sd - front;
  float ln = smoothstep(-1.4, 0.0, x) * (1.0 - smoothstep(0.0, mix(3.0, 16.0, ph), x));
  waves = max(waves, ln * smoothstep(0.0, 0.12, ph) * (1.0 - 0.45 * ph));
}
// the swash's leading edge, and the lacy foam it leaves on the water's edge
float edge = smoothstep(reach - 0.9, reach, sd) * (1.0 - smoothstep(reach, reach + 1.6, sd));
float lace = (1.0 - smoothstep(0.0, 9.0, sd)) * smoothstep(-1.0, 0.5, sd) * 0.55;
float tex = seaNoise(vec2(ss, sd) * 0.5 + vec2(0.0, uSeaTime * 0.35)) * 0.6 + seaNoise(vec2(ss, sd) * 1.7 - uSeaTime * 0.2) * 0.4;
float foam = max(waves, max(edge, lace));
foam *= smoothstep(0.28, 0.62, tex + foam * 0.3);
foam *= 1.0 - smoothstep(48.0, 64.0, sd);
diffuseColor.rgb = mix(sand, vec3(0.92, 0.95, 0.96), foam);
diffuseColor.a = max(sandA, foam);
float seaRough = mix(mix(0.95, 0.35, wetK), 0.12, max(sheet, step(0.5, sd)));
seaRough = mix(seaRough, 0.6, foam);
`;

export interface Shore { mesh: THREE.Mesh; update(time: number): void }

/** The beach ribbons: upper beach, wet band, swash and surf, on the shaped ground and the water.
 *  `ground`: the surface they lie on (default the far ground); `keep`: 1 = draw the dunes and the dry sand too,
 *  0 = only the wet band, swash and surf (where the ground already shows the real beach). */
export function buildShore(coast: Coast, far: Terrain, ground: (x: number, z: number) => number = (x, z) => far.heightAt(x, z), keep: (x: number, z: number) => number = () => 1): Shore {
  const OFF = [-215, -180, -150, -125, -105, -90, -75, -60, -45, -32, -22, -15, -9, -5, -2.5, 0, 2, 5, 9, 15, 24, 36, 50, 66, 90, 125, 170];
  const fb = far.box, M = 60;
  const pos: number[] = [], shore: number[] = [], kept: number[] = [], idx: number[] = [];
  const rows = OFF.length;
  for (const b of coast.beaches) {
    // resample every 8 m
    const pts: number[][] = [];
    let s0 = 0;
    for (let i = 0; i < b.length / 2 - 1; i++) {
      const ax = b[i * 2], az = b[i * 2 + 1], bx = b[i * 2 + 2], bz = b[i * 2 + 3];
      const L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.ceil(L / 8));
      for (let k = 0; k < n; k++) pts.push([ax + ((bx - ax) * k) / n, az + ((bz - az) * k) / n, s0 + (L * k) / n]);
      s0 += L;
    }
    pts.push([b[b.length - 2], b[b.length - 1], s0]);
    // only where the far ground is (past it there is nothing to lie on)
    for (let i = pts.length - 1; i >= 0; i--) {
      const p = pts[i];
      if (p[0] < fb.minx + M || p[0] > fb.maxx - M || p[1] < fb.minz + M || p[1] > fb.maxz - M) pts.splice(i, 1);
    }
    if (pts.length < 2) continue;
    // sea-side normals, smoothed along the beach so the ribbon doesn't fold at corners
    const N: number[][] = pts.map((_, i) => {
      const a = pts[Math.max(0, i - 1)], c = pts[Math.min(pts.length - 1, i + 1)];
      const dx = c[0] - a[0], dz = c[1] - a[1], L = Math.hypot(dx, dz) || 1;
      return [-dz / L, dx / L];
    });
    for (let pass = 0; pass < 6; pass++) for (let i = 1; i < N.length - 1; i++) {
      const x = N[i - 1][0] + 2 * N[i][0] + N[i + 1][0], z = N[i - 1][1] + 2 * N[i][1] + N[i + 1][1], L = Math.hypot(x, z) || 1;
      N[i] = [x / L, z / L];
    }
    // where a beach ends on a breakwater, its last rows swing round to run along the wall, so the shallows reach
    // it (no straight-cut wedge of deep water between the beach's end and the molhe)
    for (const end of [0, pts.length - 1]) {
      const e = pts[end];
      for (const j of coast.jetties) {
        const n = j.length / 2, atStart = Math.hypot(j[0] - e[0], j[1] - e[1]) < 20, atEnd = Math.hypot(j[(n - 1) * 2] - e[0], j[(n - 1) * 2 + 1] - e[1]) < 20;
        if (!atStart && !atEnd) continue;
        const r = atStart ? 0 : n - 1, s = atStart ? 1 : -1;
        let k = r + s;
        while (k > 0 && k < n - 1 && Math.hypot(j[k * 2] - j[r * 2], j[k * 2 + 1] - j[r * 2 + 1]) < 50) k += s;
        let dx = j[k * 2] - j[r * 2], dz = j[k * 2 + 1] - j[r * 2 + 1];
        const L = Math.hypot(dx, dz) || 1;
        dx /= L; dz /= L;
        if (dx * N[end][0] + dz * N[end][1] <= 0) continue;   // the wall runs inland: nothing to reach
        for (let i = 0; i < pts.length; i++) {
          const along = Math.abs(pts[i][2] - e[2]);
          if (along > 160) continue;
          const w = (1 - along / 160) ** 2, x = N[i][0] + (dx - N[i][0]) * w, z = N[i][1] + (dz - N[i][1]) * w, l = Math.hypot(x, z) || 1;
          N[i] = [x / l, z / l];
        }
        break;
      }
    }
    const base = pos.length / 3;
    for (let i = 0; i < pts.length; i++) for (let r = 0; r < rows; r++) {
      const d = OFF[r], x = pts[i][0] + N[i][0] * d, z = pts[i][1] + N[i][1] * d;
      pos.push(x, Math.max(ground(x, z) + 0.14, WATER_LEVEL + 0.04), z);
      shore.push(d, pts[i][2]);
      kept.push(keep(x, z));
    }
    for (let i = 0; i < pts.length - 1; i++) for (let r = 0; r < rows - 1; r++) {
      const a = base + i * rows + r, c = a + rows;
      idx.push(a, a + 1, c, a + 1, c + 1, c);   // facing up (rows run seaward, to the right of the beach's direction)
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(new Float32Array(pos.length).map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
  g.setAttribute('aShore', new THREE.Float32BufferAttribute(shore, 2));
  g.setAttribute('aKeep', new THREE.Float32BufferAttribute(kept, 1));
  g.setIndex(idx);
  g.computeBoundingSphere();
  const uSeaTime = { value: 0 };
  const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, metalness: 0, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
  mat.onBeforeCompile = (s) => {
    s.uniforms.uSeaTime = uSeaTime;
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${SHORE_V}`)
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvShore = aShore; vKeep = aKeep;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${SHORE_F}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\n${SHORE_COLOUR}`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = seaRough;');
  };
  const mesh = new THREE.Mesh(g, mat);
  mesh.name = 'shore';
  mesh.renderOrder = 2;
  mesh.receiveShadow = false; mesh.castShadow = false;
  return { mesh, update(t: number) { uSeaTime.value = t; } };
}
