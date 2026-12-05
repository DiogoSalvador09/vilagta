// Ponta da Areia: the spit between the Mata, the Guadiana and the sea, south of the near box (tools/bake-ponta.mjs:
// DGT 2023 aerial photos + OpenStreetMap; heights modelled, levels measured on the reference imagery).
//  - its own ground grid (4 m) with the aerial photo for colour and tiling detail by what the photo shows (sand,
//    shrubs, salt marsh, the sand road, the molhe's concrete), solid (a heightfield like the near ground), its
//    north edge laid onto the near box's last LiDAR row
//  - the molhe: the river side of the training wall and the jetty out to sea in rough orange-grey boulders
//    (Commons photos), walkable on the crest out to the tip
//  - the two boardwalks (passadiços) from the sand road through the dunes to the beach, timber posts and rails
//  - the marsh's pools on the river's water surface
// The far ring is fitted round it and made solid beyond the near box and here, so nothing falls out of the world.
import * as THREE from 'three';
import type { Box, World } from './data';
import { Terrain, WATER_LEVEL } from './ground';
import { patchStandard } from './ground/glsl';
import { refreshGridMesh } from './sea';
import type { Physics } from '../sim/physics';

export interface PontaMeta {
  box: Box; step: number; nx: number; nz: number;
  /** The molhe's centreline: the road on the wall, then the jetty's crest (x, z pairs). */
  molhe: number[]; molheRoadLen: number; molheLen: number;
  boardwalks: number[][];
  sandRoads: { pts: number[]; half: number }[];
  pools: number[][];
}

export interface Ponta {
  meta: PontaMeta;
  terrain: Terrain;
  group: THREE.Group;
  inside(x: number, z: number): boolean;
  heightAt(x: number, z: number): number;
  isWater(x: number, z: number): boolean;
  /** The marsh's pools, for the water surface. */
  pools: Float32Array[];
  /** Shrub cover the photo sees (0..1), 0 on roads, boardwalks, the molhe and the open beach. */
  vegAt(x: number, z: number): number;
  addColliders(phys: Physics): void;
  update(camera: THREE.Camera): void;
}

const smooth = (a: number, b: number, v: number) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const hash = (a: number, b: number, c: number) => {
  let h = Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263) + Math.imul(c | 0, 2147483647);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
const srgb = (r: number, g: number, b: number) => new THREE.Color().setRGB(r, g, b, THREE.SRGBColorSpace);

/** A polyline (x, z pairs) with arclength lookups. */
class Line {
  readonly p: number[][];
  readonly acc: number[] = [0];
  readonly len: number;
  constructor(flat: number[]) {
    this.p = [];
    for (let i = 0; i < flat.length; i += 2) this.p.push([flat[i], flat[i + 1]]);
    for (let i = 1; i < this.p.length; i++) this.acc.push(this.acc[i - 1] + Math.hypot(this.p[i][0] - this.p[i - 1][0], this.p[i][1] - this.p[i - 1][1]));
    this.len = this.acc[this.acc.length - 1];
  }
  /** Point and unit direction at arclength s. */
  at(s: number): { x: number; z: number; dx: number; dz: number } {
    s = Math.min(this.len, Math.max(0, s));
    let i = 0;
    while (i < this.p.length - 2 && this.acc[i + 1] < s) i++;
    const [ax, az] = this.p[i], [bx, bz] = this.p[i + 1];
    const L = this.acc[i + 1] - this.acc[i] || 1e-6, t = (s - this.acc[i]) / L;
    return { x: ax + (bx - ax) * t, z: az + (bz - az) * t, dx: (bx - ax) / L, dz: (bz - az) / L };
  }
  /** Nearest point: distance, arclength, offset (+ left of the direction: east of the molhe = the river). */
  near(x: number, z: number): { d: number; s: number; off: number } {
    let best = Infinity, s = 0, off = 0;
    for (let i = 0; i < this.p.length - 1; i++) {
      const [ax, az] = this.p[i], [bx, bz] = this.p[i + 1];
      const dx = bx - ax, dz = bz - az, L = Math.hypot(dx, dz) || 1e-6;
      const t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (L * L)));
      const d = Math.hypot(x - ax - dx * t, z - az - dz * t);
      if (d < best) { best = d; s = this.acc[i] + t * L; off = ((x - ax) * dz - (z - az) * dx) / L; }
    }
    return { d: best, s, off };
  }
}

// ------------------------------------------------------------------------------------------------ ground shader
const PONTA_SURFACE = /* glsl */ `
uniform sampler2D tPhoto; uniform sampler2D tPMask; uniform vec4 uPBox;
void surface() {
  vec2 p = vWp.xz;
  gDx = dFdx(p); gDy = dFdy(p);
  gFp = max(length(gDx), length(gDy));
  vec3 Ng = normalize(vNw);
  vec2 uv = (p - uPBox.xy) / uPBox.zw;
  vec3 ph = texture2D(tPhoto, uv).rgb;
  vec3 mk = texture2D(tPMask, uv).rgb;
  float veg = mk.r, marsh = mk.g, road = mk.b;
  float lum = dot(ph, vec3(0.2126, 0.7152, 0.0722));
  float macro = fbm3(p * 0.045);
  Det ds = detS(p, 4.0, L_SAND);
  Det ds2 = detS(p, 1.3, L_SAND);
  Det dg = detAT(p, 2.2, L_GRASS);
  Det df = detAT(p, 2.4, L_FOREST);
  Det dd = detAT(p, 3.0, L_DIRT);
  Det dc = detAT(p, 4.0, L_CONCRETE);
  // the photo (0.6 m), broken up a little at mid frequency
  vec3 a = ph * 0.95 * (0.9 + 0.2 * vn(p * 0.6));
  vec2 n = vec2(0.0); float r = 0.95;
  // bare sand: grain and wind ripples
  float sandy = smoothstep(0.1, 0.2, lum) * (1.0 - veg) * (1.0 - marsh);
  a = mix(a, a * mix(1.0, ds.rel * mix(1.0, ds2.rel, 0.5), 0.6), sandy);
  n += (ds.n * 0.55 + ds2.n * 0.3) * sandy; r = mix(r, 0.93, sandy);
  // under the shrubs: leaf litter and needles in their shade, low herbs (the bushes stand on it, shrubs.ts)
  vec3 litter = mix(vec3(0.045, 0.05, 0.022), vec3(0.085, 0.064, 0.036), fbm3(p * 0.4)) * mix(1.0, df.rel, 0.85);
  a = mix(a, mix(a * mix(1.0, dg.rel, 0.7), litter, 0.5), veg);
  n = mix(n, mix(dg.n, df.n, 0.5), veg); r = mix(r, df.rough, veg);
  // glasswort marsh: the photo's purple-brown, matted; dark mud and creeks glossy
  a = mix(a, ph * mix(1.0, dg.rel, 0.8) * 0.95, marsh);
  n = mix(n, dg.n * 0.8, marsh);
  float wet = marsh * (1.0 - smoothstep(0.035, 0.075, lum));
  r = mix(r, mix(0.85, 0.25, wet), marsh);
  // the sand road (ruts and gravel), the molhe's concrete road
  float sRoad = smoothstep(0.3, 0.5, road) * (1.0 - smoothstep(0.7, 0.9, road));
  float cRoad = smoothstep(0.75, 0.95, road);
  a = mix(a, ph * mix(1.0, dd.rel, 0.75), sRoad);
  n = mix(n, dd.n, sRoad); r = mix(r, 0.96, sRoad);
  a = mix(a, mix(ph, vec3(0.36, 0.345, 0.32), 0.45) * mix(1.0, dc.rel, 0.8), cRoad);
  n = mix(n, dc.n * 0.5, cRoad); r = mix(r, 0.86, cRoad);
  gAlb = a * (0.92 + 0.16 * macro);
  gN = perturb(Ng, n);
  gRough = clamp(r, 0.05, 1.0);
  gMetal = 0.0;
}
`;

function pontaMaterial(photo: THREE.Texture, mask: THREE.Texture, box: Box): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95, metalness: 0 });
  m.onBeforeCompile = (s) => {
    s.uniforms.tPhoto = { value: photo };
    s.uniforms.tPMask = { value: mask };
    s.uniforms.uPBox = { value: new THREE.Vector4(box.minx, box.minz, box.maxx - box.minx, box.maxz - box.minz) };
    patchStandard(s, PONTA_SURFACE);
  };
  m.customProgramCacheKey = () => 'ponta-ground';
  return m;
}

// ------------------------------------------------------------------------------------------------ the molhe's rocks
const ROCK_COLS = [srgb(0.56, 0.42, 0.32), srgb(0.5, 0.47, 0.43), srgb(0.62, 0.52, 0.41), srgb(0.47, 0.36, 0.29), srgb(0.4, 0.38, 0.36)];

/** The wall's cross-section at arclength s, offset o (+ river side): the rock surface's height. `jetty` past the
 *  road's end the rocks are on both sides (crest a ridge of boulders), before it only on the river side. */
function molheSection(meta: PontaMeta, s: number, o: number): number | null {
  const road = meta.molheRoadLen, jettyFrom = road + 40;
  const crown = s < road - 160 ? 0.6 : s < road ? 0.6 - ((s - (road - 160)) / 160) * 0.9 : -0.3;
  const BED = WATER_LEVEL - 1.7;
  if (s < jettyFrom) {
    if (o < 3.4) return null;
    return Math.max(BED - 0.4, o < 6.5 ? crown + 0.1 - (o - 3.4) * 0.12 : crown - 0.25 - (o - 6.5) * 1.35);
  }
  // the jetty: a ridge ~7 m wide at the top, 1:1.3 slopes into the sea
  const a = Math.abs(o);
  return a < 3.5 ? crown + 0.15 : crown + 0.15 - (a - 3.5) / 1.3;
}

interface Rocks { mesh: THREE.Mesh; collider: { verts: Float32Array; idx: Uint32Array }; boulders: THREE.InstancedMesh; refill(c: THREE.Vector3): void }

function buildRocks(meta: PontaMeta, line: Line, ground: (x: number, z: number) => number, box: Box): Rocks {
  const pos: number[] = [], col: number[] = [], idx: number[] = [];
  const cpos: number[] = [], cidx: number[] = [];
  const road = meta.molheRoadLen, jettyFrom = road + 40;
  // where the wall enters the box (its first metres are the near box's, round the Grand Beach Club)
  let s0 = 0;
  while (s0 < line.len && line.at(s0).z < box.minz + 2) s0 += 2;
  const DS = 1.6;
  const band = [3.4, 4.6, 6.0, 7.4, 8.8, 10.2, 11.6, 13];
  const ridge = [-14, -11.5, -9, -7, -5.2, -3.5, -1.7, 0, 1.7, 3.5, 5.2, 7, 9, 11.5, 14];
  // The river side's lower slope stays 0.5 m over the ground (eased out by the band's outer edge, where they meet).
  // The ground model has a ledge at the slope's foot, ~0.5 m above the water 8-10 m out before it drops to the bed,
  // and the section passes under it: the ledge's triangles stuck out of the rocks and the water there.
  const rockY = (s: number, o: number, x: number, z: number) => {
    const sec = molheSection(meta, s, o);
    if (sec === null || s >= jettyFrom || o <= 6.5) return sec;
    return Math.max(sec, ground(x, z) + 0.5 * Math.min(1, Math.max(0, (13 - o) / 2.8)));
  };
  const sweep = (sA: number, sB: number, offs: number[], solid: boolean) => {
    const rows = Math.ceil((sB - sA) / DS) + 1, base = pos.length / 3, cbase = cpos.length / 3;
    for (let r = 0; r < rows; r++) {
      const s = Math.min(sB, sA + r * DS), P = line.at(s), nx = P.dz, nz = -P.dx;   // n: + offset = left of direction
      for (let k = 0; k < offs.length; k++) {
        const o = offs[k], x = P.x + nx * o, z = P.z + nz * o;
        let y = rockY(s, o, x, z) ?? ground(x, z);
        const end = s > line.len - 1 ? 0 : 1;
        // the rough surface of boulders: up to ±0.35 m, none on the crest's collider
        const jit = (hash(r, k, 7) - 0.5) * 0.7 * end, jx = (hash(r, k, 8) - 0.5) * 0.9, jz = (hash(r, k, 9) - 0.5) * 0.9;
        pos.push(x + jx, y + jit, z + jz);
        const c = ROCK_COLS[Math.floor(hash(r, k, 3) * ROCK_COLS.length)], wet = y < WATER_LEVEL + 0.6 ? 0.55 : 1, v = 0.8 + 0.35 * hash(k, r, 4);
        col.push(c.r * v * wet, c.g * v * wet, c.b * v * wet);
        if (solid) cpos.push(x, y - 0.05, z);
      }
    }
    for (let r = 0; r < rows - 1; r++) for (let k = 0; k < offs.length - 1; k++) {
      const a = base + r * offs.length + k, c = a + offs.length;
      // facing up whichever way the offsets run (left to right of the direction)
      idx.push(a, c, a + 1, a + 1, c, c + 1);
      if (solid) { const ca = cbase + r * offs.length + k, cc = ca + offs.length; cidx.push(ca, cc, ca + 1, ca + 1, cc, cc + 1); }
    }
  };
  sweep(s0, jettyFrom + 2, band, false);
  sweep(jettyFrom, line.len, ridge, true);
  // the round head at the tip
  {
    const P = line.at(line.len), base = pos.length / 3, cbase = cpos.length / 3;
    const crest = molheSection(meta, line.len, 0)!;
    pos.push(P.x, crest + 0.1, P.z); col.push(ROCK_COLS[0].r, ROCK_COLS[0].g, ROCK_COLS[0].b); cpos.push(P.x, crest - 0.05, P.z);
    const R = [3.5, 7, 11, 15], segs = 18;
    for (let ri = 0; ri < R.length; ri++) for (let k = 0; k <= segs; k++) {
      const a = -Math.PI / 2 + (k / segs) * Math.PI;   // the half circle ahead of the tip
      const ux = Math.cos(a) * P.dx + Math.sin(a) * P.dz, uz = Math.cos(a) * P.dz - Math.sin(a) * P.dx;
      const y = ri === 0 ? crest : crest - (R[ri] - 3.5) / 1.3;
      pos.push(P.x + ux * R[ri] + (hash(ri, k, 5) - 0.5) * 0.8, y + (hash(ri, k, 6) - 0.5) * 0.6, P.z + uz * R[ri] + (hash(ri, k, 11) - 0.5) * 0.8);
      const c = ROCK_COLS[Math.floor(hash(ri, k, 12) * ROCK_COLS.length)], wet = y < WATER_LEVEL + 0.6 ? 0.55 : 1;
      col.push(c.r * wet, c.g * wet, c.b * wet);
      cpos.push(P.x + ux * R[ri], y - 0.05, P.z + uz * R[ri]);
    }
    const ring = (ri: number) => base + 1 + ri * (segs + 1);
    for (let k = 0; k < segs; k++) { idx.push(base, ring(0) + k, ring(0) + k + 1); cidx.push(cbase, cbase + 1 + k, cbase + 1 + k + 1); }
    for (let ri = 0; ri < R.length - 1; ri++) for (let k = 0; k < segs; k++) {
      const a = ring(ri) + k, c = ring(ri + 1) + k;
      idx.push(a, c, a + 1, a + 1, c, c + 1);
      const ca = a - base + cbase, cc = c - base + cbase;
      cidx.push(ca, cc, ca + 1, ca + 1, cc, cc + 1);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  const flat = g.toNonIndexed();
  flat.computeVertexNormals();
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.93, metalness: 0, flatShading: true });
  const mesh = new THREE.Mesh(flat, mat);
  mesh.name = 'molhe-rocks';
  mesh.receiveShadow = true; mesh.castShadow = true;

  // boulders round the camera: the photos' big rough blocks, 1-2.5 m, piled on the crest and the slopes
  const geos = [0, 1, 2].map((v) => {
    const b = new THREE.IcosahedronGeometry(1, 1);
    const p = b.getAttribute('position') as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      const k = 0.72 + 0.45 * hash(Math.round(x * 50) + v * 7, Math.round(y * 50), Math.round(z * 50));
      p.setXYZ(i, x * k * 1.15, y * k * 0.72, z * k);
    }
    return b;
  });
  const bg = geos[0].toNonIndexed();
  bg.computeVertexNormals();
  const CAP = 5000;
  const boulders = new THREE.InstancedMesh(bg, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.92, metalness: 0, flatShading: true }), CAP);
  boulders.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  boulders.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(CAP * 3), 3);
  boulders.count = 0; boulders.frustumCulled = false;
  boulders.castShadow = true; boulders.receiveShadow = true;
  boulders.name = 'molhe-boulders';
  // placements on an (s, o) lattice, computed once
  const B: number[] = [];   // x, y, z, scale, yaw, tilt, colour
  const lat = 1.5;
  for (let s = s0; s < line.len + 6; s += lat) {
    const P = line.at(Math.min(s, line.len)), jetty = s >= jettyFrom, nx = P.dz, nz = -P.dx;
    const oMin = jetty ? -12 : 3.6, oMax = jetty ? 12 : 11;
    for (let o = oMin; o <= oMax; o += lat) {
      const i = Math.round(s / lat), k = Math.round(o / lat);
      const oo = o + (hash(i, k, 21) - 0.5) * lat * 0.8, ss = s + (hash(i, k, 22) - 0.5) * lat * 0.8;
      if (ss > line.len + 4) continue;
      const Q = line.at(Math.min(ss, line.len)), over = Math.max(0, ss - line.len);
      const x = Q.x + nx * oo + Q.dx * over, z = Q.z + nz * oo + Q.dz * over;
      const y = rockY(Math.min(ss, line.len), over > 0 ? Math.hypot(oo, over) : oo, x, z);
      if (y === null || y < WATER_LEVEL - 0.4) continue;
      const sc = 0.55 + 0.6 * hash(i, k, 23);
      const c = ROCK_COLS[Math.floor(hash(i, k, 24) * ROCK_COLS.length)], v = 0.8 + 0.35 * hash(i, k, 25), wet = y < WATER_LEVEL + 0.5 ? 0.55 : 1;
      B.push(x, y - sc * 0.25, z, sc, hash(i, k, 26) * 6.283, (hash(i, k, 27) - 0.5) * 0.6, c.r * v * wet, c.g * v * wet, c.b * v * wet);
    }
  }
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), pv = new THREE.Vector3(), sv = new THREE.Vector3();
  const RANGE = 150;
  const refill = (c: THREE.Vector3) => {
    let n = 0;
    const ic = boulders.instanceColor!.array as Float32Array;
    for (let o = 0; o < B.length && n < CAP; o += 9) {
      const dx = B[o] - c.x, dz = B[o + 2] - c.z;
      const d = Math.hypot(dx, dz, Math.max(0, c.y - B[o + 1] - 40));
      if (d > RANGE) continue;
      const s = B[o + 3] * Math.min(1, (RANGE - d) / 20);
      m4.compose(pv.set(B[o], B[o + 1], B[o + 2]), q.setFromEuler(e.set(B[o + 5], B[o + 4], B[o + 5] * 0.7)), sv.set(s, s, s));
      boulders.setMatrixAt(n, m4);
      ic[n * 3] = B[o + 6]; ic[n * 3 + 1] = B[o + 7]; ic[n * 3 + 2] = B[o + 8];
      n++;
    }
    boulders.count = n;
    boulders.visible = n > 0;
    boulders.instanceMatrix.needsUpdate = true;
    boulders.instanceColor!.needsUpdate = true;
  };
  return { mesh, boulders, refill, collider: { verts: Float32Array.from(cpos), idx: Uint32Array.from(cidx) } };
}

// ------------------------------------------------------------------------------------------------ boardwalks
interface Walks { mesh: THREE.Mesh; collider: { verts: Float32Array; idx: Uint32Array }; clear(x: number, z: number): number }

function buildBoardwalks(meta: PontaMeta, ground: (x: number, z: number) => number): Walks {
  const pos: number[] = [], col: number[] = [], nrm: number[] = [];
  const cpos: number[] = [], cidx: number[] = [];
  const lines = meta.boardwalks.map((b) => new Line(b)).filter((l) => l.len > 2);
  const HALF = 1.0, PLANK = 0.16, GAP = 0.025;
  const plank = srgb(0.56, 0.53, 0.48), timber = srgb(0.42, 0.36, 0.3);
  // a box from 8 corners (bottom 4, top 4) as flat-shaded quads
  const quad = (a: number[], b: number[], c: number[], d: number[], cl: THREE.Color) => {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    for (const p of [a, b, c, a, c, d]) { pos.push(p[0], p[1], p[2]); nrm.push(nx, ny, nz); col.push(cl.r, cl.g, cl.b); }
  };
  const beam = (p0: number[], p1: number[], w: number, h: number, cl: THREE.Color) => {
    // a timber from p0 to p1 (centre line of its top face), w wide, h deep
    const dx = p1[0] - p0[0], dz = p1[2] - p0[2], L = Math.hypot(dx, dz) || 1, sx = (-dz / L) * w / 2, sz = (dx / L) * w / 2;
    const t = [[p0[0] - sx, p0[1], p0[2] - sz], [p0[0] + sx, p0[1], p0[2] + sz], [p1[0] + sx, p1[1], p1[2] + sz], [p1[0] - sx, p1[1], p1[2] - sz]];
    const b = t.map((v) => [v[0], v[1] - h, v[2]]);
    quad(t[0], t[1], t[2], t[3], cl);
    quad(b[0], b[1], t[1], t[0], cl); quad(b[1], b[2], t[2], t[1], cl); quad(b[2], b[3], t[3], t[2], cl); quad(b[3], b[0], t[0], t[3], cl);
  };
  const post = (x: number, z: number, y0: number, y1: number, cl: THREE.Color) => {
    const r = 0.06;
    const c = [[x - r, z - r], [x + r, z - r], [x + r, z + r], [x - r, z + r]];
    for (let i = 0; i < 4; i++) {
      const [ax, az] = c[i], [bx, bz] = c[(i + 1) % 4];
      quad([ax, y0, az], [ax, y1, az], [bx, y1, bz], [bx, y0, bz], cl);
    }
    quad([x - r, y1, z - r], [x - r, y1, z + r], [x + r, y1, z + r], [x + r, y1, z - r], cl);
  };
  for (const L of lines) {
    // the deck: 40 cm over the highest ground across it, smoothed along; down to the ground at both ends
    const n = Math.max(2, Math.ceil(L.len / 1.0));
    const S: { x: number; z: number; dx: number; dz: number; g: number; y: number }[] = [];
    for (let i = 0; i <= n; i++) {
      const P = L.at((L.len * i) / n), nx = -P.dz, nz = P.dx;
      const g = Math.max(ground(P.x, P.z), ground(P.x + nx * 1.1, P.z + nz * 1.1), ground(P.x - nx * 1.1, P.z - nz * 1.1));
      S.push({ ...P, g, y: g + 0.4 });
    }
    for (let pass = 0; pass < 3; pass++) {
      const y = S.map((p) => p.y);
      for (let i = 0; i <= n; i++) { let a = 0, c = 0; for (let j = -4; j <= 4; j++) { a += y[Math.min(n, Math.max(0, i + j))]; c++; } S[i].y = Math.max(S[i].g + 0.22, a / c); }
    }
    for (let i = 0; i <= n; i++) {
      const sEnd = Math.min(i, n - i) * (L.len / n);
      if (sEnd < 4) S[i].y = S[i].g + 0.06 + (S[i].y - S[i].g - 0.06) * smooth(0, 4, sEnd);
    }
    const yAt = (s: number) => { const f = (s / L.len) * n, i = Math.min(n - 1, Math.floor(f)), t = f - i; return S[i].y + (S[i + 1].y - S[i].y) * t; };
    // planks across, with gaps
    for (let s = 0.02; s + PLANK < L.len; s += PLANK + GAP) {
      const P = L.at(s), Q = L.at(s + PLANK), y0 = yAt(s), y1 = yAt(s + PLANK);
      const nx = -P.dz, nz = P.dx, v = 0.82 + 0.3 * hash(Math.round(s * 10), 1, 3), cl = plank.clone().multiplyScalar(v);
      quad([P.x - nx * HALF, y0, P.z - nz * HALF], [P.x + nx * HALF, y0, P.z + nz * HALF], [Q.x + nx * HALF, y1, Q.z + nz * HALF], [Q.x - nx * HALF, y1, Q.z - nz * HALF], cl);
    }
    // edge boards, posts every 2 m both sides, two rails
    const NS = Math.max(1, Math.round(L.len / 2));
    for (let i = 0; i <= NS; i++) {
      const s = (L.len * i) / NS, P = L.at(s), nx = -P.dz, nz = P.dx, y = yAt(s);
      const sEnd = Math.min(s, L.len - s);
      for (const side of [-1, 1]) {
        const x = P.x + nx * (HALF + 0.08) * side, z = P.z + nz * (HALF + 0.08) * side;
        if (sEnd > 1.5) post(x, z, ground(x, z) - 0.3, y + 1.0, timber.clone().multiplyScalar(0.85 + 0.3 * hash(i, side + 5, 9)));
        if (i < NS) {
          const s2 = (L.len * (i + 1)) / NS, Q = L.at(s2), y2 = yAt(s2), x2 = Q.x + -Q.dz * (HALF + 0.08) * side, z2 = Q.z + Q.dx * (HALF + 0.08) * side;
          beam([x, y - 0.01, z], [x2, y2 - 0.01, z2], 0.05, 0.2, timber);
          if (Math.min(s2, L.len - s2) > 1.5 && sEnd > 1.5) {
            beam([x, y + 0.5, z], [x2, y2 + 0.5, z2], 0.05, 0.1, timber);
            beam([x, y + 0.95, z], [x2, y2 + 0.95, z2], 0.06, 0.1, timber);
          }
        }
      }
    }
    // collider: the deck, and the rails as walls (not at the open ends)
    const base = cpos.length / 3;
    for (let i = 0; i <= n; i++) {
      const s = (L.len * i) / n, P = L.at(s), nx = -P.dz, nz = P.dx, y = S[i].y;
      cpos.push(P.x - nx * (HALF + 0.1), y, P.z - nz * (HALF + 0.1), P.x + nx * (HALF + 0.1), y, P.z + nz * (HALF + 0.1),
        P.x - nx * (HALF + 0.1), y + 1.0, P.z - nz * (HALF + 0.1), P.x + nx * (HALF + 0.1), y + 1.0, P.z + nz * (HALF + 0.1));
    }
    for (let i = 0; i < n; i++) {
      const a = base + i * 4, c = a + 4;
      cidx.push(a, a + 1, c, a + 1, c + 1, c);
      const sEnd = Math.min(i, n - 1 - i) * (L.len / n);
      if (sEnd > 1.5) { cidx.push(a, a + 2, c, c, a + 2, c + 2); cidx.push(a + 1, c + 1, a + 3, a + 3, c + 1, c + 3); }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeBoundingSphere();
  const mesh = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.88, metalness: 0, side: THREE.DoubleSide }));
  mesh.name = 'boardwalks';
  mesh.castShadow = true; mesh.receiveShadow = true;
  const clear = (x: number, z: number) => { let d = Infinity; for (const L of lines) d = Math.min(d, L.near(x, z).d); return d; };
  return { mesh, collider: { verts: Float32Array.from(cpos), idx: Uint32Array.from(cidx) }, clear };
}

// ------------------------------------------------------------------------------------------------ loading
async function bitmap(url: string): Promise<ImageBitmap> {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`${url} ${r.status}`);
  return createImageBitmap(await r.blob(), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' });
}

export async function loadPonta(world: World, near: Terrain, maxAniso: number): Promise<Ponta | null> {
  let meta: PontaMeta, heights: Float32Array, photoBm: ImageBitmap, maskBm: ImageBitmap;
  try {
    const [j, b, p, m] = await Promise.all([
      fetch('/world/ponta.json').then((r) => { if (!r.ok) throw new Error(`ponta.json ${r.status}`); return r.json(); }),
      fetch('/world/ponta.bin').then((r) => { if (!r.ok) throw new Error(`ponta.bin ${r.status}`); return r.arrayBuffer(); }),
      bitmap('/world/ponta.webp'), bitmap('/world/ponta-mask.png'),
    ]);
    meta = j; heights = new Float32Array(b); photoBm = p; maskBm = m;
  } catch (e) {
    console.warn('[ponta] not baked, no Ponta da Areia', e);
    return null;
  }
  const box = meta.box;
  const terrain = new Terrain(world, box, meta.step);
  if (terrain.nx !== meta.nx || terrain.nz !== meta.nz || heights.length !== meta.nx * meta.nz) { console.warn('[ponta] grid mismatch'); return null; }
  terrain.h = heights;
  // the north edge lies on the near box's last LiDAR row, blended in over 40 m
  const nRow = (near.nz - 1) * near.nx, nzEdge = near.box.minz + (near.nz - 1) * near.step, nxMax = near.box.minx + (near.nx - 1) * near.step;
  if (Math.abs(nzEdge - box.minz) < 0.01) {
    for (let iz = 0; iz < meta.nz; iz++) {
      const dz = iz * meta.step;
      if (dz > 40) break;
      const t = smooth(0, 40, dz);
      for (let ix = 0; ix < meta.nx; ix++) {
        const x = box.minx + ix * meta.step;
        if (x > nxMax) break;
        const ny = near.h[nRow + Math.round((x - near.box.minx) / near.step)];
        const i = iz * meta.nx + ix;
        terrain.h[i] = ny + (terrain.h[i] - ny) * t;
      }
    }
  }
  const heightAt = (x: number, z: number) => terrain.heightAt(x, z);
  const inside = (x: number, z: number) => x >= box.minx && x < box.maxx && z >= box.minz && z < box.maxz;

  // textures: the photo, and the class mask (also read on the CPU for the shrubs)
  const photo = new THREE.Texture(photoBm as unknown as HTMLImageElement);
  photo.colorSpace = THREE.SRGBColorSpace; photo.flipY = false; photo.anisotropy = maxAniso;
  photo.minFilter = THREE.LinearMipmapLinearFilter; photo.generateMipmaps = true; photo.needsUpdate = true;
  const mask = new THREE.Texture(maskBm as unknown as HTMLImageElement);
  mask.colorSpace = THREE.NoColorSpace; mask.flipY = false; mask.anisotropy = maxAniso;
  mask.minFilter = THREE.LinearMipmapLinearFilter; mask.generateMipmaps = true; mask.needsUpdate = true;
  const mw = maskBm.width, mh = maskBm.height;
  const cv = document.createElement('canvas');
  cv.width = mw; cv.height = mh;
  const cx = cv.getContext('2d', { willReadFrequently: true })!;
  cx.drawImage(maskBm, 0, 0);
  const mpx = cx.getImageData(0, 0, mw, mh).data;
  const maskAt = (x: number, z: number, ch: number) => {
    const i = Math.floor(((x - box.minx) / (box.maxx - box.minx)) * mw), j = Math.floor(((z - box.minz) / (box.maxz - box.minz)) * mh);
    return i < 0 || j < 0 || i >= mw || j >= mh ? 0 : mpx[(j * mw + i) * 4 + ch] / 255;
  };
  // the photo's brightness on the mask's grid (bare sand is bright, scrub dark): no bush on open sand
  cx.drawImage(photoBm, 0, 0, mw, mh);
  const ppx = cx.getImageData(0, 0, mw, mh).data, luma = new Uint8Array(mw * mh);
  for (let k = 0; k < luma.length; k++) luma[k] = (ppx[k * 4] * 77 + ppx[k * 4 + 1] * 150 + ppx[k * 4 + 2] * 29) >> 8;
  const lumaAt = (x: number, z: number) => {
    const i = Math.floor(((x - box.minx) / (box.maxx - box.minx)) * mw), j = Math.floor(((z - box.minz) / (box.maxz - box.minz)) * mh);
    return i < 0 || j < 0 || i >= mw || j >= mh ? 255 : luma[j * mw + i];
  };

  const group = new THREE.Group();
  group.name = 'ponta';
  // the ground in 96-cell tiles (384 m), leaving out the ones wholly under the water
  const mat = pontaMaterial(photo, mask, box);
  const tiles = terrain.meshTiles(mat, 96);
  for (const t of [...tiles.children]) {
    const p = (t as THREE.Mesh).geometry.getAttribute('position') as THREE.BufferAttribute;
    let top = -Infinity;
    for (let i = 0; i < p.count; i++) top = Math.max(top, p.getY(i));
    if (top < WATER_LEVEL - 0.6) tiles.remove(t);
  }
  tiles.name = 'ponta-ground';
  group.add(tiles);

  const line = new Line(meta.molhe);
  const rocks = buildRocks(meta, line, heightAt, box);
  group.add(rocks.mesh, rocks.boulders);
  const walks = buildBoardwalks(meta, heightAt);
  group.add(walks.mesh);
  const roads = meta.sandRoads.map((r) => ({ l: new Line(r.pts), half: r.half }));

  const vegAt = (x: number, z: number) => {
    if (!inside(x, z)) return 0;
    // not in the water (the marsh's pools, the sea off the tip: the photo sees weed and wet sand there as green)
    if (heightAt(x, z) < WATER_LEVEL + 0.35) return 0;
    if (maskAt(x, z, 2) > 0.05 || walks.clear(x, z) < 1.7) return 0;
    const mo = line.near(x, z);
    if (mo.off > -6.5 && mo.d < 30) return 0;
    // where the molhe runs out into the sea: its sandy foot and the beach's tip are wet, nothing grows there
    if (mo.s > meta.molheRoadLen && mo.d < 45 && heightAt(x, z) < WATER_LEVEL + 1.2) return 0;
    for (const r of roads) if (r.l.near(x, z).d < r.half + 0.8) return 0;
    // only inside the scrub, never on the open sand round it: the cover all round the bush's footprint, and the
    // photo not bright sand under it
    let v = maskAt(x, z, 0);
    for (const [ox, oz] of [[1.6, 0], [-1.6, 0], [0, 1.6], [0, -1.6]]) v = Math.min(v, maskAt(x + ox, z + oz, 0));
    if (v < 0.05) return 0;
    let L = 0;
    for (const [ox, oz] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) L += lumaAt(x + ox, z + oz);
    if (L / 5 > 100) return 0;
    return v * (1 - maskAt(x, z, 1) * 0.8);
  };
  const last = new THREE.Vector3(1e9, 0, 0), cp = new THREE.Vector3();
  return {
    meta, terrain, group, inside, heightAt,
    isWater: (x, z) => inside(x, z) && terrain.heightAt(x, z) < WATER_LEVEL - 0.15,
    pools: meta.pools.map((p) => Float32Array.from(p)),
    vegAt,
    addColliders(phys) {
      phys.addTerrain(terrain);
      phys.addStaticMesh(rocks.collider.verts, rocks.collider.idx);
      phys.addStaticMesh(walks.collider.verts, walks.collider.idx);
    },
    update(camera) {
      camera.getWorldPosition(cp);
      if (cp.distanceToSquared(last) > 25) { last.copy(cp); rocks.refill(cp); }
    },
  };
}

// ------------------------------------------------------------------------------------------------ the far ring
/** Sink the far ring under Ponta da Areia and bring it to the edges' heights round it (its mesh too). */
export function fitFar(far: Terrain, farMesh: THREE.Mesh, p: Ponta) {
  const b = p.meta.box, M = 45, { nx, nz, step, h } = far;
  for (let iz = 0; iz < nz; iz++) for (let ix = 0; ix < nx; ix++) {
    const x = far.box.minx + ix * step, z = far.box.minz + iz * step, i = iz * nx + ix;
    if (z < b.minz) continue;   // north of it: the near box's (or the river)
    if (x > b.minx && x < b.maxx && z < b.maxz) { h[i] = Math.min(h[i], p.heightAt(x, z) - 2.5); continue; }
    const dx = Math.max(b.minx - x, 0, x - b.maxx), dz = Math.max(0, z - b.maxz), d = Math.hypot(dx, dz);
    if (d > M) continue;
    let ye = p.heightAt(Math.min(b.maxx - 0.5, Math.max(b.minx + 0.5, x)), Math.min(b.maxz - 0.5, Math.max(b.minz + 0.5, z)));
    // south and east of it there is only the sea and the river: the molhe's road where it crosses the edge mustn't
    // lift the far ground out of the water (its rocks carry on past the box on their own)
    if (x > b.maxx || z > b.maxz) ye = Math.min(ye, WATER_LEVEL - 1.5);
    h[i] = ye + (h[i] - ye) * smooth(0, M, d);
  }
  refreshGridMesh(far, farMesh);
}

/**
 * The far ring made solid where nothing else is: a triangle mesh on its 40 m grid, split along the edges of the
 * near box and Ponta da Areia (whose own heightfields hold the ground there) so it meets them exactly.
 */
export function farCollider(far: Terrain, solid: Terrain[]): { verts: Float32Array; idx: Uint32Array } {
  const ext = (t: Terrain) => ({ minx: t.box.minx, minz: t.box.minz, maxx: t.box.minx + (t.nx - 1) * t.step, maxz: t.box.minz + (t.nz - 1) * t.step });
  const boxes = solid.map(ext), fb = ext(far);
  const xs = new Set<number>(), zs = new Set<number>();
  for (let i = 0; i < far.nx; i++) xs.add(fb.minx + i * far.step);
  for (let i = 0; i < far.nz; i++) zs.add(fb.minz + i * far.step);
  for (const b of boxes) { for (const v of [b.minx, b.maxx]) if (v > fb.minx && v < fb.maxx) xs.add(v); for (const v of [b.minz, b.maxz]) if (v > fb.minz && v < fb.maxz) zs.add(v); }
  const X = [...xs].sort((a, b) => a - b), Z = [...zs].sort((a, b) => a - b);
  const H = (x: number, z: number) => {
    for (let k = 0; k < solid.length; k++) {
      const b = boxes[k];
      if (x >= b.minx && x <= b.maxx && z >= b.minz && z <= b.maxz) return solid[k].heightAt(Math.min(x, b.maxx - 1e-3), Math.min(z, b.maxz - 1e-3));
    }
    return far.heightAt(Math.min(x, fb.maxx - 1e-3), Math.min(z, fb.maxz - 1e-3));
  };
  const verts = new Float32Array(X.length * Z.length * 3);
  for (let j = 0; j < Z.length; j++) for (let i = 0; i < X.length; i++) {
    const k = (j * X.length + i) * 3;
    verts[k] = X[i]; verts[k + 1] = H(X[i], Z[j]); verts[k + 2] = Z[j];
  }
  const idx: number[] = [];
  for (let j = 0; j < Z.length - 1; j++) for (let i = 0; i < X.length - 1; i++) {
    const cx = (X[i] + X[i + 1]) / 2, cz = (Z[j] + Z[j + 1]) / 2;
    if (boxes.some((b) => cx > b.minx && cx < b.maxx && cz > b.minz && cz < b.maxz)) continue;
    const a = j * X.length + i, c = a + X.length;
    idx.push(a, c, a + 1, a + 1, c, c + 1);
  }
  return { verts, idx: Uint32Array.from(idx) };
}
