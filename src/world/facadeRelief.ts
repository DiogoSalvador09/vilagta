// Real 3D relief on the facades, laid out with exactly the facade shader's maths (buildings.ts), so it sits on
// the painted bands and surrounds that the far town still shows:
//  - window, door and shopfront surrounds (dressed stone on the Pombaline fronts, painted bands elsewhere) with
//    projecting sills, the Pombaline caps and "orelhas", stone door steps: one instanced 9-slice mesh per kind,
//    each instance stretched to its opening in the vertex shader;
//  - continuous mouldings along every street wall: stone plinth (cut at the doors), string courses, a stepped
//    cornice, corner pilasters, the houses' barra, corner bands, eave moulding, platibanda and coping: instances
//    of one unit box.
// Everything is kept on the CPU sorted by 32 m cell; each set is one draw call holding the cells around the
// camera (nearest first, so the shadow pass can take just those), and the far town costs what it did: the
// shader still paints all of it.
import * as THREE from 'three';
import { LAMP_GLSL, bindNight } from './lighting';
import { facadeTex, FACADE_TEX_GLSL } from './facadeTextures';
import { storeyGrid, bayGrid, hasBalcony, isShop, isBlockStyle, winHalf, NO_SPEC, GROUND_ARCADE, type WallSpec } from './facadeLayout';

const S = { House: 0, Block: 1, Industrial: 3, Canopy: 4, Pombaline: 5, Party: 6 } as const;
const fract = (x: number) => x - Math.floor(x);
const STONE = [0.79, 0.76, 0.69];
const STONE_DARK = [0.74, 0.71, 0.645];
const WHITE = [0.95, 0.94, 0.9];
const COPING = [0.9, 0.89, 0.85];
const PARAPET = 0.6;
const CELL = 32;

/** One opening as the facade shader lays it out. `base` = floor level above the building's ground. */
interface Opening { u: number; base: number; kind: 0 | 1 | 2; hw: number; sill: number; top: number; fw: number }
const WIN = 0, DOOR = 1, SHOP = 2;

/** The shader's bay grid along a run (buildings.ts, "window grid along the run"). */
function layout(runLen: number, height: number, seed: number, style: number, shopIn: boolean, out: Opening[], spec: WallSpec = NO_SPEC) {
  out.length = 0;
  if (style === S.Industrial) return;
  const pomb = style === S.Pombaline;
  const shop = isShop(shopIn, spec[3]);
  const { sp, count, marg } = bayGrid(runLen, pomb, false, seed, spec[0]);
  if (count < 1) return;
  const { gH, storey, nUp } = storeyGrid(height, pomb, shop, spec[1]);
  const upTop = Math.min(pomb ? 2.55 : 2.4, storey - 0.4);
  for (let k = 0; k < count; k++) {
    const u = marg + (k + 0.5) * sp;
    for (let fl = 0; fl <= nUp; fl++) {
      const base = fl === 0 ? 0 : gH + (fl - 1) * storey;
      if (fl === 0 && gH > height - 0.15) break;
      if (fl === 0 && spec[3] === GROUND_ARCADE) continue;   // the ground floor is the arcade (landmarks/arcade.ts)
      if (fl === 0) {
        let isDoor = fract(seed * 91.3 + k * 0.37) <= (shop ? 0.4 : pomb ? 0.3 : 0.22);
        if (pomb && nUp === 0 && !shop) isDoor = Math.floor(k) % 2 === 0;   // single-storey plots: door + window (shader twin)
        if (shop) out.push({ u, base, kind: SHOP, hw: sp / 2 - 0.3, sill: 0, top: 2.75, fw: 0.12 });
        else if (isDoor) out.push({ u, base, kind: DOOR, hw: 0.55, sill: 0, top: 2.5, fw: 0.17 });
        else out.push({ u, base, kind: WIN, hw: pomb ? 0.6 : 0.55, sill: pomb ? 1.05 : 1.0, top: 2.45, fw: 0.15 });
      } else {
        const french = hasBalcony(fl, pomb, style, seed, spec[2], k);
        out.push({ u, base, kind: WIN, hw: winHalf(pomb, isBlockStyle(style)), sill: french ? 0.12 : 0.95, top: upTop, fw: pomb ? 0.17 : 0.12 });
      }
    }
  }
}

// ---------------------------------------------------------------- 9-slice kits
/** A bound in 9-slice space: s * (half-width or height) + k * frameWidth + o (metres). */
type B = [number, number, number];
class SliceKit {
  pos: number[] = []; nor: number[] = []; st: number[] = []; dd: number[] = []; idx: number[] = [];
  /** Box between x0..x1, y0..y1 (9-slice bounds) and z0..z1 (metres out of the wall). No back face. */
  box(x0: B, x1: B, y0: B, y1: B, z0: number, z1: number) {
    const X = [x0, x1], Y = [y0, y1], Z = [z0, z1];
    const face = (c: number[][], n: number[]) => {
      const base = this.pos.length / 3;
      for (const [i, j, k] of c) {
        this.pos.push(X[i][2], Y[j][2], Z[k]); this.nor.push(n[0], n[1], n[2]);
        this.st.push(X[i][0], Y[j][0], X[i][1], Y[j][1]);
        this.dd.push(z1 - z0);
      }
      this.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
    };
    face([[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]], [0, 0, 1]);   // front
    face([[0, 1, 1], [1, 1, 1], [1, 1, 0], [0, 1, 0]], [0, 1, 0]);   // top
    face([[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]], [0, -1, 0]);  // bottom
    face([[0, 0, 0], [0, 0, 1], [0, 1, 1], [0, 1, 0]], [-1, 0, 0]);  // left
    face([[1, 0, 1], [1, 0, 0], [1, 1, 0], [1, 1, 1]], [1, 0, 0]);   // right
  }
  geometry(sliced = true): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute('aD', new THREE.Float32BufferAttribute(this.dd, 1));
    if (sliced) g.setAttribute('aS', new THREE.Float32BufferAttribute(this.st, 4));
    g.setIndex(this.idx);
    return g;
  }
}
/** Pixels per radian at the centre of the view (set every frame). */
const reliefUniforms = { uPx: { value: 800 } };
// x: -1/+1 = the opening's left/right edge; y: 0 = sill (bottom of the opening), 1 = its top.
const L = (k: number, o = 0): B => [-1, k, o], R = (k: number, o = 0): B => [1, k, o];
const Y0 = (k: number, o = 0): B => [0, k, o], Y1 = (k: number, o = 0): B => [1, k, o];
const Z = (o: number): B => [0, 0, o];

/** Unit box (0..1 on each axis, open at the back): every moulding is one, scaled by its instance matrix. */
function unitBox(): THREE.BufferGeometry {
  const k = new SliceKit();
  k.box(Z(0), Z(1), Z(0), Z(1), 0, 1);
  return k.geometry(false);
}
/** Pombaline window: stone jambs, head, bottom rail, a projecting sill, the cap with its ears. */
function pombWindow(): THREE.BufferGeometry {
  const k = new SliceKit(), dz = 0.06;
  k.box(L(-1), L(0), Y0(0), Y1(0), 0, dz);                                // jambs
  k.box(R(0), R(1), Y0(0), Y1(0), 0, dz);
  k.box(L(-1), R(1), Y1(0), Y1(1), 0, dz);                                 // head
  k.box(L(-1), R(1), Y0(-1), Y0(0, -0.06), 0, dz);                         // bottom rail
  k.box(L(-1, -0.05), R(1, 0.05), Y0(0, -0.065), Y0(0, 0.005), 0, 0.13);  // sill
  k.box(L(-1, -0.1), R(1, 0.1), Y1(1), Y1(1, 0.085), 0, 0.11);            // cap
  k.box(L(-1, -0.1), L(-1), Y1(0, -0.05), Y1(1), 0, dz);                   // "orelhas"
  k.box(R(1), R(1, 0.1), Y1(0, -0.05), Y1(1), 0, dz);
  return k.geometry();
}
/** Painted window band of the Algarve houses and blocks: a slight relief, and a thin sill. */
function plainWindow(): THREE.BufferGeometry {
  const k = new SliceKit(), dz = 0.025;
  k.box(L(-1), L(0), Y0(0), Y1(0), 0, dz);
  k.box(R(0), R(1), Y0(0), Y1(0), 0, dz);
  k.box(L(-1), R(1), Y1(0), Y1(1), 0, dz);
  k.box(L(-1), R(1), Y0(-1), Y0(0, -0.04), 0, dz);
  k.box(L(-1, -0.03), R(1, 0.03), Y0(0, -0.045), Y0(0, 0.005), 0, 0.07);
  return k.geometry();
}
/** Door or shopfront: jambs and head from the pavement, and (doors) a stone step. */
function doorFrame(step: boolean): THREE.BufferGeometry {
  const k = new SliceKit(), dz = 0.06;
  k.box(L(-1), L(0), Y0(0, -0.3), Y1(0), 0, dz);
  k.box(R(0), R(1), Y0(0, -0.3), Y1(0), 0, dz);
  k.box(L(-1), R(1), Y1(0), Y1(1), 0, dz);
  if (step) k.box(L(-1, -0.04), R(1, 0.04), Y0(0, -0.35), Y0(0, 0.07), 0, 0.3);
  return k.geometry();
}

// ---------------------------------------------------------------- shared look (stone / paint)
function trimMaterial(sliced: boolean): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.82, metalness: 0 });
  // three.js keys its program cache on onBeforeCompile's source text, which is the same for both variants:
  // without a key of their own the stretched kits would get the plain boxes' program and collapse to a cube.
  m.customProgramCacheKey = () => (sliced ? 'facade-relief-sliced' : 'facade-relief-box');
  const grow = '\ntransformed.x += aS.x * aSz.x + aS.z * aSz.z;\ntransformed.y += aS.y * aSz.y + aS.w * aSz.z;';
  m.onBeforeCompile = (s) => {
    bindNight(s);
    s.uniforms.uPx = reliefUniforms.uPx;
    s.uniforms.tFacade = facadeTex;
    s.vertexShader = s.vertexShader
      .replace('#include <common>', `#include <common>
varying vec3 vRw; uniform float uPx; attribute float aD;${sliced ? '\nattribute vec4 aS; attribute vec3 aSz;' : ''}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>${sliced ? grow : ''}
// The faces round a moulding (top, underside, ends) shrink to slivers with distance and at grazing angles; under
// a pixel they would only alias into dotted lines, so fold them flat against the wall (the front face stays).
if (objectNormal.z < 0.5) {
  mat4 im = mat4(1.0);
#ifdef USE_INSTANCING
  im = instanceMatrix;
#endif
  vec3 toC = cameraPosition - (modelMatrix * im * vec4(transformed, 1.0)).xyz;
  float D2 = max(dot(toC, toC), 1e-4);
  vec3 nW = normalize(mat3(modelMatrix) * (mat3(im) * objectNormal));
  if (aD * length(im[2].xyz) * abs(dot(toC, nW)) / D2 * uPx < 1.0) transformed.z = 0.0;
}`)
      .replace('#include <worldpos_vertex>', `#include <worldpos_vertex>
{ vec4 wq = vec4(transformed, 1.0);
#ifdef USE_INSTANCING
  wq = instanceMatrix * wq;
#endif
  vRw = (modelMatrix * wq).xyz; }`);
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>
${LAMP_GLSL}
${FACADE_TEX_GLSL}
varying vec3 vRw;
float th(vec3 p){ p = fract(p * 0.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
float tn(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(th(i), th(i + vec3(1,0,0)), f.x), mix(th(i + vec3(0,1,0)), th(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(th(i + vec3(0,0,1)), th(i + vec3(1,0,1)), f.x), mix(th(i + vec3(0,1,1)), th(i + vec3(1,1,1)), f.x), f.y), f.z); }
Fx gTrim; vec3 gTrimT = vec3(1.0, 0.0, 0.0), gTrimB = vec3(0.0, 1.0, 0.0);`)
      .replace('#include <color_fragment>', `#include <color_fragment>
{
  // Painted stone: the photo scans (Poly Haven, the facades' texture array) projected on the face's own plane at
  // their real size: the painted render's light / shade and relief over the dressed stone's grain (paint fills most
  // of it), soft mottling, grime settling on the top faces. (It used to be value noise up to 37 cycles a metre: a
  // stipple from a few metres off.)
  vec3 wn = normalize(cross(dFdx(vRw), dFdy(vRw)));
  vec3 an = abs(wn);
  bool top = an.y > max(an.x, an.z), side = !top && an.x > an.z;
  vec2 tp = top ? vRw.xz : side ? vRw.zy : vRw.xy;
  tp.y = top ? tp.y : -tp.y;   // image up = up
  gTrimT = top || !side ? vec3(1.0, 0.0, 0.0) : vec3(0.0, 0.0, 1.0); gTrimB = top ? vec3(0.0, 0.0, 1.0) : vec3(0.0, 1.0, 0.0);
  vec2 tq = tp / 2.0 + 0.37, ts = tp / 1.25 + 0.71;
  Fx fp = fxSample(tq, 0.0, dFdx(tq), dFdy(tq));
  Fx fs = fxSample(ts, 3.0, dFdx(ts), dFdy(ts));
  gTrim.d = mix(1.0, fp.d, 0.9) * mix(1.0, fs.d, 0.3);
  gTrim.n = fp.n * 0.7 + fs.n * 0.18;
  gTrim.r = mix(fp.r, fs.r, 0.3);
  diffuseColor.rgb *= gTrim.d * (0.95 + 0.08 * tn(vRw * 0.9));
  diffuseColor.rgb *= 1.0 - 0.12 * smoothstep(0.6, 0.95, an.y) * tn(vRw * 1.7);
  diffuseColor.rgb *= 1.0 - 0.3 * uWet;
}`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
{
  vec3 nW = inverseTransformDirection(normal, viewMatrix);
  vec3 pw = normalize(nW + gTrimT * gTrim.n.x + gTrimB * gTrim.n.y);
  normal = normalize((viewMatrix * vec4(pw, 0.0)).xyz);
}`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(clamp(gTrim.r, 0.6, 1.0), 0.35, uWet);')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += lampLight(vRw) * diffuseColor.rgb;');
  };
  return m;
}
function sliceDepth(): THREE.MeshDepthMaterial {
  const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec4 aS; attribute vec3 aSz;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed.x += aS.x * aSz.x + aS.z * aSz.z;\ntransformed.y += aS.y * aSz.y + aS.w * aSz.z;');
  };
  return m;
}

// ---------------------------------------------------------------- instance sets culled by cell
const cellKey = (x: number, z: number) => (Math.floor(x / CELL) + 2048) * 4096 + (Math.floor(z / CELL) + 2048);
class Culled {
  private m: number[] = []; private c: number[] = []; private s: number[] = []; private key: number[] = [];
  private M = new Float32Array(0); private C = new Float32Array(0); private Sz = new Float32Array(0);
  private ranges = new Map<number, [number, number]>();
  private aSz: THREE.InstancedBufferAttribute | null = null;
  private n = 0; private nNear = 0;
  mesh!: THREE.InstancedMesh;
  /** Drawn within r metres of the camera; only the ones within rShadow cast shadows (0: none). */
  constructor(private geo: THREE.BufferGeometry, private name: string, private sized: boolean, private r: number, private rShadow: number) {}
  get size() { return this.key.length || this.C.length / 3; }
  add(e: ArrayLike<number>, c: ArrayLike<number>, sz?: ArrayLike<number>) {
    for (let k = 0; k < 16; k++) this.m.push(e[k]);
    this.c.push(c[0], c[1], c[2]);
    if (this.sized && sz) this.s.push(sz[0], sz[1], sz[2]);
    this.key.push(cellKey(e[12], e[14]));
  }
  finish(material: THREE.Material, depth: THREE.Material | null) {
    const n = this.key.length;
    const order = Array.from({ length: n }, (_, i) => i).sort((a, b) => this.key[a] - this.key[b]);
    this.M = new Float32Array(n * 16); this.C = new Float32Array(n * 3);
    if (this.sized) this.Sz = new Float32Array(n * 3);
    order.forEach((i, o) => {
      for (let k = 0; k < 16; k++) this.M[o * 16 + k] = this.m[i * 16 + k];
      for (let k = 0; k < 3; k++) { this.C[o * 3 + k] = this.c[i * 3 + k]; if (this.sized) this.Sz[o * 3 + k] = this.s[i * 3 + k]; }
      const key = this.key[i], r = this.ranges.get(key);
      if (r) r[1] = o + 1; else this.ranges.set(key, [o, o + 1]);
    });
    this.m = []; this.c = []; this.s = []; this.key = [];
    const cap = Math.max(1, n);
    if (this.sized) {
      this.aSz = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3), 3);
      this.aSz.setUsage(THREE.DynamicDrawUsage);
      this.geo.setAttribute('aSz', this.aSz);
    }
    this.mesh = new THREE.InstancedMesh(this.geo, material, cap);
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3), 3);
    this.mesh.instanceColor.setUsage(THREE.DynamicDrawUsage);
    if (depth) this.mesh.customDepthMaterial = depth;
    this.mesh.count = 0;
    this.mesh.frustumCulled = false;
    this.mesh.castShadow = this.rShadow > 0; this.mesh.receiveShadow = true;
    this.mesh.name = this.name;
    // The near cells are copied first: the shadow pass draws just those.
    this.mesh.onBeforeShadow = () => { this.mesh.count = this.nNear; };
    this.mesh.onAfterShadow = () => { this.mesh.count = this.n; };
  }
  cull(x: number, z: number) {
    const im = this.mesh.instanceMatrix.array as Float32Array, ic = this.mesh.instanceColor!.array as Float32Array;
    const sz = this.aSz ? (this.aSz.array as Float32Array) : null;
    let n = 0;
    const r = this.r, c0 = Math.floor((x - r) / CELL), c1 = Math.floor((x + r) / CELL), d0 = Math.floor((z - r) / CELL), d1 = Math.floor((z + r) / CELL);
    const rr = (r + CELL * 0.71) ** 2, rs = this.rShadow > 0 ? (this.rShadow + CELL * 0.71) ** 2 : -1;
    for (let pass = 0; pass < 2; pass++) {
      for (let cx = c0; cx <= c1; cx++) for (let cz = d0; cz <= d1; cz++) {
        const d2 = ((cx + 0.5) * CELL - x) ** 2 + ((cz + 0.5) * CELL - z) ** 2;
        if (d2 > rr || (pass === 0) !== (d2 <= rs)) continue;
        const g = this.ranges.get((cx + 2048) * 4096 + (cz + 2048));
        if (!g) continue;
        const [a, b] = g;
        im.set(this.M.subarray(a * 16, b * 16), n * 16);
        ic.set(this.C.subarray(a * 3, b * 3), n * 3);
        if (sz) sz.set(this.Sz.subarray(a * 3, b * 3), n * 3);
        n += b - a;
      }
      if (pass === 0) this.nNear = n;
    }
    this.mesh.count = this.n = n;
    const up = (at: THREE.BufferAttribute, k: number) => { at.clearUpdateRanges(); at.addUpdateRange(0, n * k); at.needsUpdate = true; };
    up(this.mesh.instanceMatrix, 16); up(this.mesh.instanceColor!, 3);
    if (this.aSz) up(this.aSz, 3);
  }
}

export interface FacadeRelief { group: THREE.Group; update(cam: THREE.PerspectiveCamera, viewH: number): void; counts: Record<string, number> }

export class ReliefBuilder {
  private ops: Opening[] = [];
  // Draw / shadow radii by how far a piece sticks out: past ~110 m a 6 cm moulding is under a pixel (the
  // shader still paints it), and its shadow under a pixel well before that.
  private big = new Culled(unitBox(), 'cornices', false, 200, 80);
  private strips = new Culled(unitBox(), 'mouldings', false, 110, 55);
  private flat = new Culled(unitBox(), 'mouldings-flat', false, 70, 0);
  private win = new Culled(pombWindow(), 'surrounds-pombaline', true, 120, 50);
  private plain = new Culled(plainWindow(), 'surrounds-houses', true, 90, 40);
  private door = new Culled(doorFrame(true), 'surrounds-doors', true, 110, 50);
  private shopF = new Culled(doorFrame(false), 'surrounds-shops', true, 110, 50);
  private m = new THREE.Matrix4();
  private X = new THREE.Vector3(); private Y = new THREE.Vector3(0, 1, 0); private N = new THREE.Vector3();
  private k = new THREE.Vector3();
  private sz = [0, 0, 0];
  counts = { walls: 0, windows: 0, doors: 0, shops: 0 };

  /**
   * One wall edge a->b of a building (same arguments as the facade quad). u0/runLen: where the edge sits on its
   * straight street front; height: wall height above `ground` (the eave or terrace level); eave: tiled roof.
   * extS/extE: the mouldings may wrap round the corner at the edge's start/end (no neighbour's facade there).
   */
  wall(ax: number, az: number, bx: number, bz: number, ground: number, nx: number, nz: number, tx: number, tz: number,
    u0: number, runLen: number, height: number, seed: number, style: number, trim: THREE.Color, shop: boolean, eave: boolean,
    extS: boolean, extE: boolean, spec: WallSpec = NO_SPEC) {
    if (style === S.Party || style === S.Canopy || style === S.Industrial || height < 2.4) return;
    const len = Math.hypot(bx - ax, bz - az);
    if (len < 0.6) return;
    const pomb = style === S.Pombaline;
    this.counts.walls++;
    const top = ground + height;
    const trimC = [trim.r, trim.g, trim.b];
    const frameC = pomb ? STONE : isBlockStyle(style) || fract(seed * 4.3) < 0.5 ? WHITE : trimC;
    this.N.set(nx, 0, nz); this.X.set(nz, 0, -nx);   // X = Y x N: a right-handed frame facing out
    const flip = this.X.x * tx + this.X.z * tz < 0;   // X runs b->a

    // How far a moulding of depth d may run past the edge's ends: round a free corner by its own depth, a
    // little across the slight bend between two edges of one street front, not at all into a neighbour.
    const runStart = u0 < 0.01, runEnd = u0 + len > runLen - 0.01;
    const eS = runStart ? (extS ? 1 : 0) : 0.3, eE = runEnd ? (extE ? 1 : 0) : 0.3;
    /** Box along the wall from s to e (metres from a), heights y0..y1, sticking out d. */
    const run = (s: number, e: number, y0: number, y1: number, d: number, c: ArrayLike<number>) => {
      if (e - s < 0.02 || y1 - y0 < 0.005) return;
      const s0 = flip ? e : s;
      this.m.makeBasis(this.X, this.Y, this.N).scale(this.k.set(e - s, y1 - y0, d)).setPosition(ax + tx * s0, y0, az + tz * s0);
      (d >= 0.1 ? this.big : d >= 0.04 ? this.strips : this.flat).add(this.m.elements, c);
    };
    const full = (y0: number, y1: number, d: number, c: ArrayLike<number>) => run(-eS * d, len + eE * d, y0, y1, d, c);

    // openings on this edge (doors and shopfronts break the plinth / barra)
    layout(runLen, height, seed, style, shop, this.ops, spec);
    const cuts: [number, number][] = [];
    for (const o of this.ops) {
      if (o.u < u0 || o.u >= u0 + len) continue;
      const s = o.u - u0, px = ax + tx * s, pz = az + tz * s;
      if (o.kind !== WIN) cuts.push([s - o.hw - o.fw - 0.02, s + o.hw + o.fw + 0.02]);
      this.m.makeBasis(this.X, this.Y, this.N).setPosition(px, ground + o.base + o.sill, pz);
      this.sz[0] = o.hw; this.sz[1] = o.top - o.sill; this.sz[2] = o.fw;
      if (o.kind === WIN) { (pomb ? this.win : this.plain).add(this.m.elements, frameC, this.sz); this.counts.windows++; }
      else if (o.kind === DOOR) { this.door.add(this.m.elements, pomb ? STONE : frameC, this.sz); this.counts.doors++; }
      else { this.shopF.add(this.m.elements, pomb ? STONE : frameC, this.sz); this.counts.shops++; }
    }
    cuts.sort((p, q) => p[0] - q[0]);
    const base = (y1: number, d: number, c: ArrayLike<number>) => {
      if (spec[3] === GROUND_ARCADE) return;   // no plinth / barra on the arcade's piers
      let s = -eS * d;
      for (const [c0, c1] of cuts) { if (c0 > s) run(s, Math.min(c0, len), ground - 0.35, y1, d, c); s = Math.max(s, c1); }
      if (s < len + eE * d) run(s, len + eE * d, ground - 0.35, y1, d, c);
    };
    // pilasters / corner bands where the street front starts or ends on this edge
    const corners = (w: number, y0: number, y1: number, d: number, c: ArrayLike<number>) => {
      if (u0 < w) run(runStart ? -eS * d : 0, Math.min(len, w - u0), y0, y1, d, c);
      if (u0 + len > runLen - w) run(Math.max(0, runLen - w - u0), runEnd ? len + eE * d : len, y0, y1, d, c);
    };

    if (pomb) {
      base(ground + 1.0, 0.05, STONE);                                          // soco
      corners(0.55, ground + 1.0, top - 0.5, 0.05, STONE);                      // cunhais
      const sg = storeyGrid(height, true, isShop(shop, spec[3]), spec[1]);
      for (let k = 1; k <= sg.nUp; k++) {                                       // cordÃµes between the floors
        const y = sg.gH + (k - 1) * sg.storey - 0.08;
        if (y < height - 0.6) full(ground + y, ground + y + 0.18, 0.06, STONE);
      }
      if (eave) {
        // stone cornice tucked under the tiled eave (the roof slopes down past the wall line)
        full(top - 0.5, top - 0.36, 0.05, STONE_DARK);
        full(top - 0.36, top - 0.14, 0.12, STONE);
      } else {
        // frieze, corona (the deep shadow line) and its cap, then the parapet's coping
        full(top - 0.5, top - 0.32, 0.06, STONE_DARK);
        full(top - 0.32, top - 0.08, 0.26, STONE);
        full(top - 0.08, top, 0.32, STONE);
        full(top + PARAPET - 0.07, top + PARAPET + 0.02, 0.05, COPING);
      }
    } else {
      base(ground + 0.85, 0.015, trimC);                                        // barra
      if (runLen < 80) corners(0.32, ground + 0.85, top - (eave ? 0.3 : 0.05), 0.02, trimC);
      if (eave) full(top - 0.28, top - 0.08, 0.08, WHITE);                      // cimalha under the eave
      else {
        full(top - 0.05, top + 0.12, 0.05, trimC);                              // platibanda band
        full(top + PARAPET - 0.07, top + PARAPET + 0.02, 0.05, COPING);
      }
    }
  }

  finish(): FacadeRelief {
    const group = new THREE.Group();
    group.name = 'facade-relief';
    group.userData.uniforms = reliefUniforms;
    const stripMat = trimMaterial(false), sliceMat = trimMaterial(true), depth = sliceDepth();
    const stripSets = [this.big, this.strips, this.flat], sliceSets = [this.win, this.plain, this.door, this.shopF];
    const counts = { ...this.counts, cornices: this.big.size, strips: this.strips.size, flat: this.flat.size };
    for (const s of stripSets) { s.finish(stripMat, null); group.add(s.mesh); }
    for (const s of sliceSets) { s.finish(sliceMat, depth); group.add(s.mesh); }
    const sets = [...stripSets, ...sliceSets];
    let lx = Infinity, lz = Infinity;
    return {
      group,
      counts,
      update(camera: THREE.PerspectiveCamera, viewH: number) {
        reliefUniforms.uPx.value = camera.projectionMatrix.elements[5] * viewH * 0.5;
        const cam = camera.position;
        if ((cam.x - lx) ** 2 + (cam.z - lz) ** 2 < 64) return;
        lx = cam.x; lz = cam.z;
        for (const s of sets) s.cull(cam.x, cam.z);
      },
    };
  }
}
