// What really stands on the town's roundabouts, each checked on the 2023 DGT ortho (30 cm, RGB + infrared), the
// Google photorealistic 3D tiles (through Cesium) and photos on Wikimedia Commons. Roundabouts in the map area
// with nothing on them (lawn, shrubs, a pine, a sign post, a white-stone bed) are left as they are.
//  - Rotunda dos Atuns, south end of Av. da República: "Thunnus thynnus", tuna carved out of a stack of white
//    marble blocks, signed "Escultor Rufino" (photo by Vitor Oliveira on Commons).
//  - Rotunda Norte, the town's north entrance: Santo António, a ~7.3 m figure made of flat steel strips, holding the
//    Child on a book with a branch of leaves, the knotted cord at his side (photo by Vitor Oliveira on Commons); it
//    stands in the island's north-west quarter and faces the roads coming in from the west.
//  - Av. dos Bombeiros Portugueses / Rua Francisco Sá Carneiro: a sundial laid over the whole island, a white
//    calçada dial with 24 grey hour wedges round a steel gnomon, a basalt arc and two rows of floor-fountain jets.
//  - Rua do Comércio / Av. Álvaro Cunhal: an eight-point compass rose in calçada over the whole island.
//  - Rotunda do Encalhe: a round fountain, a white stone rim round a terracotta floor with rings of jets.
//  - Av. das Comunidades Portuguesas / Rua Combatentes da Grande Guerra: a copper-brown pyramid on a white
//    limestone slab (the slab is OSM's artwork outline).
// The paved dials are drawn with the ground's own calçada stones; everything else is batched per material.
import * as THREE from 'three';
import { CALC_TEX, type Terrain } from '../ground';
import type { World } from '../data';
import type { Physics } from '../../sim/physics';
import { CALCADA, patchStandard } from '../ground/glsl';
import { LIFT } from '../ground/network';
import { Batch, lathe, paintMat, stoneMat, trs } from './kit';

const v3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const hash = (i: number) => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

function segDist(ax: number, az: number, bx: number, bz: number, x: number, z: number): number {
  const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz;
  const u = l2 > 0 ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2)) : 0;
  return Math.hypot(ax + dx * u - x, az + dz * u - z);
}

interface Ring { x: number; z: number; inner: number; lift: number }
/** The roundabout ring near (x, z): its centre (circle through its nodes), the island's radius to the asphalt edge
 *  and the kerb lift of its road class (ground/kerbs.ts builds the island's kerb and calçada slab from these). */
function ringAt(world: World, x: number, z: number): Ring | null {
  const pts: [number, number][] = [], segs: number[][] = [];
  let half = 0, cls = 'tertiary';
  for (const r of world.roads) {
    if (!r.roundabout) continue;
    const p = r.pts;
    let near = false;
    for (let i = 0; i < p.length && !near; i += 2) near = Math.hypot(p[i] - x, p[i + 1] - z) < 40;
    if (!near) continue;
    if (r.width / 2 > half) { half = r.width / 2; cls = r.cls; }
    for (let i = 0; i < p.length; i += 2) pts.push([p[i], p[i + 1]]);
    for (let i = 0; i + 3 < p.length; i += 2) segs.push([p[i], p[i + 1], p[i + 2], p[i + 3]]);
  }
  if (pts.length < 6) return null;
  let sx = 0, sz = 0, sxx = 0, szz = 0, sxz = 0, sxr = 0, szr = 0, sr = 0;
  for (const [a, b] of pts) { const q = a * a + b * b; sx += a; sz += b; sxx += a * a; szz += b * b; sxz += a * b; sxr += a * q; szr += b * q; sr += q; }
  const n = pts.length, A = [[sxx, sxz, sx], [sxz, szz, sz], [sx, sz, n]], B = [sxr, szr, sr];
  const det = (m: number[][]) => m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) - m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) + m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0]);
  const d = det(A);
  if (Math.abs(d) < 1e-9) return null;
  const sol = [0, 1, 2].map((k) => det(A.map((row, i) => row.map((v, j) => (j === k ? B[i] : v)))) / d);
  const cx = sol[0] / 2, cz = sol[1] / 2;
  let inner = Infinity;
  for (const s of segs) inner = Math.min(inner, segDist(s[0], s[1], s[2], s[3], cx, cz));
  return { x: cx, z: cz, inner: inner - half, lift: LIFT[cls] ?? 0.04 };
}

// ---------- calçada dials (pattern masks drawn in metres, laid with the ground's photographed stones) ----------

/** 1-channel mask, 0 = white limestone, 255 = black basalt (grey between), north up, `R` metres to the edge. */
function patternTexture(S: number, R: number, draw: (g: CanvasRenderingContext2D, P: (bearing: number, r: number) => [number, number], k: number) => void): THREE.DataTexture {
  const c = document.createElement('canvas');
  c.width = c.height = S;
  const g = c.getContext('2d')!;
  g.fillStyle = '#000'; g.fillRect(0, 0, S, S);
  const k = S / (2 * R), C = S / 2;
  draw(g, (b, r) => [C + Math.sin(b) * r * k, C - Math.cos(b) * r * k], k);
  const src = g.getImageData(0, 0, S, S).data, d = new Uint8Array(S * S);
  for (let i = 0; i < S * S; i++) d[i] = src[i * 4];
  const t = new THREE.DataTexture(d, S, S, THREE.RedFormat, THREE.UnsignedByteType);
  t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter;
  t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true;
  return t;
}
const grey = (v: number) => `rgb(${v},${v},${v})`;
function ringStroke(g: CanvasRenderingContext2D, k: number, r: number, w: number, v = 255, b0 = 0, b1 = Math.PI * 2) {
  const C = g.canvas.width / 2;
  g.strokeStyle = grey(v); g.lineWidth = w * k;
  g.beginPath(); g.arc(C, C, r * k, b0 - Math.PI / 2, b1 - Math.PI / 2); g.stroke();
}
function dot(g: CanvasRenderingContext2D, [x, y]: [number, number], r: number, v = 255) {
  g.fillStyle = grey(v); g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
}

const DISC_SURFACE = /* glsl */ `
uniform sampler2D tPat; uniform vec3 uPat;   // centre x, z; 1 / (2 R)
void surface() {
  vec2 p = vWp.xz;
  gDx = dFdx(p); gDy = dFdy(p); gFp = max(length(gDx), length(gDy));
  float pat = texture2D(tPat, (p - uPat.xy) * uPat.z + 0.5).r;
  vec2 suv = toGrid(p) / 1.6;
  float l = dot(texture2D(tCalc, suv).rgb, vec3(0.333));
  float lm = dot(textureLod(tCalc, vec2(0.5), 12.0).rgb, vec3(0.333));
  float k = clamp(l / max(lm, 1e-3), 0.0, 1.6);
  vec3 white = vec3(0.60, 0.585, 0.545) * (0.42 + 0.58 * k);
  vec3 basalt = vec3(0.060, 0.058, 0.060) * (0.55 + 0.6 * k);
  gAlb = mix(white, basalt, pat) * (0.9 + 0.18 * fbm3(p * 0.35));
  vec3 tn = texture2D(tCalcN, suv).xyz * 2.0 - 1.0;
  vec2 ng = tn.xy / max(tn.z, 0.35) * 0.9;
  float cs = cos(GA), sn = sin(GA);
  gN = perturb(normalize(vNw), vec2(cs * ng.x - sn * ng.y, sn * ng.x + cs * ng.y));
  gRough = mix(0.95, 0.72 - 0.08 * pat, smoothstep(0.5, 1.0, k));
  gMetal = 0.0;
}
`;

/** The island paved over at the height of its kerb's calçada slab, the pattern laid in the ground's stones. */
function calcadaDisc(ring: Ring, R: number, pattern: THREE.Texture, terrain: Terrain, phys: Physics, name: string): THREE.Mesh {
  const top = ring.lift + 0.131;   // kerbs.ts: slab top at lift + 0.128
  const pos: number[] = [], idx: number[] = [];
  const RINGS = Math.ceil(R / 0.6), SEG = 96;
  pos.push(ring.x, terrain.heightAt(ring.x, ring.z) + top, ring.z);
  for (let i = 1; i <= RINGS; i++) {
    const r = (R * i) / RINGS;
    for (let j = 0; j < SEG; j++) {
      const a = (j / SEG) * Math.PI * 2, x = ring.x + Math.cos(a) * r, z = ring.z + Math.sin(a) * r;
      pos.push(x, terrain.heightAt(x, z) + top, z);
    }
  }
  for (let j = 0; j < SEG; j++) idx.push(0, 1 + ((j + 1) % SEG), 1 + j);
  for (let i = 1; i < RINGS; i++) for (let j = 0; j < SEG; j++) {
    const a = 1 + (i - 1) * SEG + j, b = 1 + (i - 1) * SEG + ((j + 1) % SEG), c = a + SEG, d = b + SEG;
    idx.push(a, b, c, b, d, c);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, metalness: 0, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 });
  mat.onBeforeCompile = (s) => {
    s.uniforms.tCalc = { value: CALC_TEX.map };
    s.uniforms.tCalcN = { value: CALC_TEX.normal };
    s.uniforms.tPat = { value: pattern };
    s.uniforms.uPat = { value: new THREE.Vector3(ring.x, ring.z, 1 / (2 * R)) };
    patchStandard(s, CALCADA + DISC_SURFACE);
  };
  mat.customProgramCacheKey = () => 'calcada-disc';
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = name; mesh.receiveShadow = true;
  // The island's walkable top: the slab ring already has its collider, this covers the middle. The same surface as the
  // paving (it follows the terrain): a flat cylinder at the centre's height stood up to 0.7 m over the road where the
  // ground falls away (Rotunda Poeta António Aleixo: an invisible step the bikes crashed into, Diogo 5 Dec).
  phys.world.createCollider(phys.R.ColliderDesc.trimesh(new Float32Array(pos), new Uint32Array(idx)));
  return mesh;
}

function sundialPattern(R: number): THREE.DataTexture {
  return patternTexture(1024, R, (g, P, k) => {
    const C = g.canvas.width / 2, D = Math.PI / 180;
    // 24 hour wedges, every other one in grey limestone.
    for (let i = 0; i < 24; i += 2) {
      const b0 = i * 15 * D, b1 = (i + 1) * 15 * D;
      g.fillStyle = grey(125);
      g.beginPath(); g.arc(C, C, 7.75 * k, b0 - Math.PI / 2, b1 - Math.PI / 2); g.arc(C, C, 0.65 * k, b1 - Math.PI / 2, b0 - Math.PI / 2, true); g.closePath(); g.fill();
    }
    ringStroke(g, k, 7.78, 0.12);
    ringStroke(g, k, 0.62, 0.08);
    // The basalt arc and the two rows of fountain jets on the south side.
    ringStroke(g, k, 3.9, 0.11, 255, 128 * D, 282 * D);
    for (let i = 0; i < 11; i++) dot(g, P((140 + (i * 122) / 10) * D, 5.0), 0.1 * k);
    for (let i = 0; i < 13; i++) dot(g, P((138 + (i * 126) / 12) * D, 5.95), 0.1 * k);
  });
}

function rosePattern(R: number): THREE.DataTexture {
  return patternTexture(1024, R, (g, P, k) => {
    const D = Math.PI / 180;
    ringStroke(g, k, 4.92, 0.1);
    // Eight points, the four cardinal ones long, each split into a grey and a white half with a basalt outline.
    for (const long of [false, true]) for (let i = long ? 0 : 1; i < 8; i += 2) {
      const b = i * 45 * D, tip = long ? 4.6 : 3.05, side = long ? 1.2 : 0.9;
      const c = P(0, 0), t = P(b, tip), l = P(b - 22.5 * D, side), r = P(b + 22.5 * D, side);
      for (const [s, v] of [[l, 150], [r, 0]] as const) {
        g.fillStyle = grey(v);
        g.beginPath(); g.moveTo(c[0], c[1]); g.lineTo(t[0], t[1]); g.lineTo(s[0], s[1]); g.closePath(); g.fill();
      }
      g.strokeStyle = grey(255); g.lineWidth = 0.05 * k; g.lineJoin = 'miter';
      g.beginPath(); g.moveTo(l[0], l[1]); g.lineTo(t[0], t[1]); g.lineTo(r[0], r[1]); g.moveTo(c[0], c[1]); g.lineTo(t[0], t[1]); g.stroke();
    }
    dot(g, P(0, 0), 0.2 * k);
    // Three dark spots on the west side (ortho).
    for (const [b, r] of [[280, 4.5], [294, 4.55], [303, 3.45]]) dot(g, P(b * D, r), 0.13 * k);
  });
}

// ---------- marble tuna ----------

function fin(pts: number[][], t: number, zc = 0): THREE.BufferGeometry {
  const s = new THREE.Shape();
  s.moveTo(pts[0][0], pts[0][1]);
  for (const p of pts.slice(1)) s.lineTo(p[0], p[1]);
  const g = new THREE.ExtrudeGeometry(s, { depth: t, bevelEnabled: false });
  g.translate(0, 0, zc - t / 2);
  return g;
}
/** A carved tuna, faceted like the sculptor's, length L along +x (snout at +x), tail at x = 0. */
function tuna(L: number): THREE.BufferGeometry[] {
  const body = lathe([[0, 0], [0.03 * L, 0.02 * L], [0.055 * L, 0.12 * L], [0.11 * L, 0.3 * L], [0.15 * L, 0.48 * L], [0.155 * L, 0.6 * L], [0.135 * L, 0.76 * L], [0.09 * L, 0.89 * L], [0.04 * L, 0.97 * L], [0, L]], 8);
  body.rotateZ(-Math.PI / 2);
  body.scale(1, 1, 0.62);
  const parts = [body];
  parts.push(fin([[0.03 * L, 0], [-0.2 * L, 0.3 * L], [-0.12 * L, 0.07 * L], [-0.15 * L, 0], [-0.12 * L, -0.07 * L], [-0.2 * L, -0.3 * L]], 0.025 * L));
  parts.push(fin([[0.42 * L, 0.12 * L], [0.6 * L, 0.33 * L], [0.66 * L, 0.13 * L]], 0.02 * L));
  parts.push(fin([[0.4 * L, -0.11 * L], [0.5 * L, -0.24 * L], [0.56 * L, -0.11 * L]], 0.02 * L));
  for (let i = 0; i < 4; i++) {
    const x = (0.12 + i * 0.06) * L;
    parts.push(fin([[x, 0.05 * L], [x + 0.02 * L, 0.11 * L], [x + 0.045 * L, 0.05 * L]], 0.015 * L));
    parts.push(fin([[x, -0.05 * L], [x + 0.02 * L, -0.1 * L], [x + 0.045 * L, -0.05 * L]], 0.015 * L));
  }
  for (const s of [-1, 1]) parts.push(fin([[0.72 * L, 0], [0.5 * L, -0.08 * L], [0.68 * L, -0.05 * L]], 0.015 * L, s * 0.085 * L));
  return parts;
}
/** A rough-hewn block: a box whose corners and edges wander a few cm (coincident vertices move together). */
function roughBox(w: number, h: number, d: number, seed: number, amp = 0.04): THREE.BufferGeometry {
  const g = new THREE.BoxGeometry(w, h, d, 3, 2, 2);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const k = Math.round(x * 100) * 7 + Math.round(y * 100) * 131 + Math.round(z * 100) * 1009 + seed * 17;
    p.setXYZ(i, x + (hash(k) - 0.5) * amp * 2, y + (hash(k + 1) - 0.5) * amp, z + (hash(k + 2) - 0.5) * amp * 2);
  }
  g.computeVertexNormals();
  return g;
}

function buildTuna(phys: Physics, terrain: Terrain, x: number, z: number, yaw: number): THREE.Group {
  const b = new Batch();
  const marble = stoneMat('#e3dfd7', false, 0.6), pink = stoneMat('#e6d2c8', false, 0.6), slab = stoneMat('#d9d5cc', false, 0.7);
  const carved = stoneMat('#f6f4f0', false, 0.38);
  b.setUV(marble, 1.1); b.setUV(pink, 1.1); b.setUV(carved, 0.7);
  // Front = +z (towards the riverside avenue), x to the viewer's right; blocks bottom to top (photo, 1 m ~ 238 px).
  b.box(slab, 3.5, 0.1, 2.2, 0, -0.05, 0);
  b.add(pink, roughBox(0.92, 0.76, 1.5, 1), trs(-1.04, 0.43, -0.05));
  b.add(marble, roughBox(2.08, 0.76, 1.7, 2), trs(0.46, 0.43, 0));
  b.add(marble, roughBox(2.95, 0.72, 1.6, 3, 0.07), trs(-0.48, 1.17, 0.02, 0.04));
  b.add(marble, roughBox(1.62, 0.82, 1.35, 4), trs(-0.41, 1.94, -0.05, -0.06));
  b.add(marble, roughBox(1.3, 0.62, 1.15, 5), trs(-0.25, 2.66, -0.1, 0.08));
  b.add(marble, roughBox(0.9, 0.4, 0.8, 6), trs(-0.1, 3.16, -0.12, -0.1));
  // Five tuna coming out of the stone: leaping on top, lying on the fourth block, and from the sides.
  const fish: [number, number, number, number, number, number, number][] = [
    // L, x, y, z, yaw, pitch (about z), roll
    [1.2, -0.45, 3.42, -0.05, 0.15, -0.28, 0],
    [1.3, -1.05, 2.5, 0.55, -0.35, 0.05, 0.15],
    [1.0, -0.9, 1.96, 0.2, Math.PI, 0.08, 0],
    [0.9, 0.12, 1.98, 0.42, -0.5, 0.35, 0],
    [1.15, 0.95, 1.12, 0.55, Math.PI + 0.25, -0.1, 0],
  ];
  for (const [L, fx, fy, fz, fyaw, pitch, roll] of fish) {
    const m = new THREE.Matrix4().compose(v3(fx, fy, fz), new THREE.Quaternion().setFromEuler(new THREE.Euler(roll, fyaw, pitch, 'YZX')), v3(1, 1, 1));
    // centre the fish on its own middle
    const c = new THREE.Matrix4().makeTranslation(-L * 0.5, 0, 0);
    for (const g of tuna(L)) b.add(carved, g, m.clone().multiply(c));
  }
  const grp = b.build('monument-atuns');
  const gy = terrain.heightAt(x, z);
  grp.position.set(x, gy, z);
  grp.rotation.y = yaw;
  const q = new THREE.Quaternion().setFromAxisAngle(v3(0, 1, 0), yaw);
  phys.world.createCollider(phys.R.ColliderDesc.cuboid(1.6, 1.75, 0.95).setTranslation(x, gy + 1.75, z).setRotation({ x: q.x, y: q.y, z: q.z, w: q.w }));
  return grp;
}

// ---------- Santo António, flat steel strips ----------

/** A flat strip through points `p`, its width along `dir(i)`. */
function strip(p: THREE.Vector3[], dir: (i: number) => THREE.Vector3, w: number): THREE.BufferGeometry {
  const pos: number[] = [], idx: number[] = [];
  p.forEach((q, i) => {
    const d = dir(i).clone().normalize().multiplyScalar(w / 2);
    pos.push(q.x - d.x, q.y - d.y, q.z - d.z, q.x + d.x, q.y + d.y, q.z + d.z);
  });
  for (let i = 0; i < p.length - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
/** Strips laid lengthwise round a tube along `path` (a sleeve), radius r0 -> r1. */
function stripTube(b: Batch, mat: THREE.Material, path: THREE.Vector3[], r0: number, r1: number, n: number, w: number, twist = 0) {
  const T: THREE.Vector3[] = [], N: THREE.Vector3[] = [], Bn: THREE.Vector3[] = [];
  path.forEach((_, i) => {
    const t = path[Math.min(i + 1, path.length - 1)].clone().sub(path[Math.max(i - 1, 0)]).normalize();
    const nrm = Math.abs(t.y) > 0.95 ? v3(1, 0, 0).cross(t).normalize() : v3(0, 1, 0).cross(t).normalize();
    T.push(t); N.push(nrm); Bn.push(t.clone().cross(nrm).normalize());
  });
  for (let j = 0; j < n; j++) {
    const th = (j / n) * Math.PI * 2 + twist;
    const pts: THREE.Vector3[] = [], dirs: THREE.Vector3[] = [];
    path.forEach((c, i) => {
      const r = r0 + ((r1 - r0) * i) / (path.length - 1);
      pts.push(c.clone().addScaledVector(N[i], Math.cos(th) * r).addScaledVector(Bn[i], Math.sin(th) * r));
      dirs.push(N[i].clone().multiplyScalar(-Math.sin(th)).addScaledVector(Bn[i], Math.cos(th)));
    });
    b.add(mat, strip(pts, (i) => dirs[i], w));
  }
  return { T, N, B: Bn };
}
function hoop(b: Batch, mat: THREE.Material, c: THREE.Vector3, N: THREE.Vector3, B: THREE.Vector3, T: THREE.Vector3, r: number, w: number) {
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i <= 20; i++) { const a = (i / 20) * Math.PI * 2; pts.push(c.clone().addScaledVector(N, Math.cos(a) * r).addScaledVector(B, Math.sin(a) * r)); }
  b.add(mat, strip(pts, () => T, w));
}
function limb(a: THREE.Vector3, c: THREE.Vector3, r: number): [THREE.BufferGeometry, THREE.Matrix4] {
  const len = a.distanceTo(c);
  const g = new THREE.CapsuleGeometry(r, Math.max(0.01, len), 3, 8);
  const q = new THREE.Quaternion().setFromUnitVectors(v3(0, 1, 0), c.clone().sub(a).normalize());
  return [g, new THREE.Matrix4().compose(a.clone().add(c).multiplyScalar(0.5), q, v3(1, 1, 1))];
}
function curve(pts: THREE.Vector3[], n: number): THREE.Vector3[] {
  return new THREE.CatmullRomCurve3(pts).getPoints(n);
}

function buildSantoAntonio(phys: Physics, terrain: Terrain, x: number, z: number, yaw: number): THREE.Group {
  const b = new Batch();
  const steel = paintMat('#34302c', 0.6, 0.7); steel.side = THREE.DoubleSide;
  const rust = paintMat('#7a3a22', 0.75, 0.35); rust.side = THREE.DoubleSide;
  const bronze = paintMat('#9a7438', 0.45, 0.8);
  const rope = paintMat('#b8b0a2', 0.9, 0);
  // Front = +z; the right hand (held out, open) on -x, the Child on the left arm (+x). ~7.3 m to the crown.
  const habit = (y: number): [number, number] => {
    const K: [number, number, number][] = [[0, 1.15, 0.72], [2, 1.0, 0.66], [4, 0.86, 0.56], [5, 0.82, 0.5], [5.9, 0.74, 0.42], [6.2, 0.5, 0.3], [6.32, 0.26, 0.22]];
    for (let i = 0; i < K.length - 1; i++) if (y <= K[i + 1][0]) { const t = (y - K[i][0]) / (K[i + 1][0] - K[i][0]); return [K[i][1] + (K[i + 1][1] - K[i][1]) * t, K[i][2] + (K[i + 1][2] - K[i][2]) * t]; }
    return [K[K.length - 1][1], K[K.length - 1][2]];
  };
  for (let i = 0; i < 24; i++) {
    const phi = (i / 24) * Math.PI * 2 + 0.05, hem = 0.03 + 0.14 * hash(i);
    const pts: THREE.Vector3[] = [], dirs: THREE.Vector3[] = [];
    for (let k = 0; k <= 16; k++) {
      const y = hem + (6.32 - hem) * (k / 16);
      const [a, c] = habit(y);
      const ph = phi + (Math.sin(y * 1.7 + i * 2.3) * 0.035) / Math.max(a, 0.3);
      pts.push(v3(a * Math.cos(ph), y, c * Math.sin(ph)));
      dirs.push(v3(-a * Math.sin(ph), 0, c * Math.cos(ph)));
    }
    b.add(steel, strip(pts, (k) => dirs[k], 0.085));
  }
  // Cord round the waist, the knotted end hanging on the left.
  const belt: THREE.Vector3[] = [];
  for (let i = 0; i <= 32; i++) { const a = (i / 32) * Math.PI * 2; belt.push(v3(0.88 * Math.cos(a), 4.05, 0.58 * Math.sin(a))); }
  b.add(rope, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(belt, true), 48, 0.03, 5, true));
  b.add(rope, new THREE.TubeGeometry(new THREE.CatmullRomCurve3([v3(0.72, 4.05, 0.42), v3(0.8, 3.4, 0.5), v3(0.78, 2.8, 0.55), v3(0.82, 2.3, 0.56)]), 20, 0.035, 5));
  for (const y of [3.55, 3.0, 2.5]) b.add(rope, new THREE.SphereGeometry(0.07, 8, 6), trs(0.79, y, 0.53));
  // Right arm held out, open hand.
  const ra = curve([v3(-0.66, 5.95, 0.02), v3(-1.45, 5.02, 0.45), v3(-2.12, 4.18, 0.85)], 9);
  const rf = stripTube(b, steel, ra, 0.34, 0.3, 9, 0.09, 0.2);
  const rw = ra[ra.length - 1], rT = rf.T[rf.T.length - 1], rN = rf.N[rf.N.length - 1], rB = rf.B[rf.B.length - 1];
  hoop(b, steel, rw, rN, rB, rT, 0.31, 0.12);
  for (let f = 0; f < 5; f++) {
    const a = -0.9 + f * 0.45;
    const tipDir = rT.clone().addScaledVector(rN, Math.cos(a) * 0.32).addScaledVector(rB, Math.sin(a) * 0.32).normalize();
    const pts = curve([rw.clone().addScaledVector(rT, 0.05), rw.clone().addScaledVector(tipDir, 0.32), rw.clone().addScaledVector(tipDir, 0.55).add(v3(0, -0.08, 0))], 5);
    b.add(steel, strip(pts, () => rN.clone().cross(tipDir), 0.045));
  }
  // Left arm bent, the forearm across the chest under the book.
  const la = curve([v3(0.66, 5.95, 0.02), v3(1.0, 4.95, 0.3), v3(0.46, 4.72, 0.8)], 9);
  const lf = stripTube(b, steel, la, 0.34, 0.28, 9, 0.09, 0.5);
  hoop(b, steel, la[la.length - 1], lf.N[lf.N.length - 1], lf.B[lf.B.length - 1], lf.T[lf.T.length - 1], 0.29, 0.1);
  b.add(rust, new THREE.BoxGeometry(0.75, 0.15, 0.55), trs(0.3, 4.9, 0.74, 0.2, 1, 1, 1, -0.15));
  // The Child sitting on the book, holding up the branch.
  for (const [g, m] of [limb(v3(0.3, 5.05, 0.74), v3(0.32, 5.45, 0.74), 0.15), limb(v3(0.2, 5.03, 0.8), v3(0.2, 5.0, 1.02), 0.065), limb(v3(0.4, 5.03, 0.8), v3(0.42, 5.0, 1.02), 0.065),
    limb(v3(0.2, 5.0, 1.04), v3(0.2, 4.73, 1.07), 0.055), limb(v3(0.42, 5.0, 1.04), v3(0.44, 4.73, 1.07), 0.055), limb(v3(0.18, 5.42, 0.76), v3(0.42, 5.42, 0.92), 0.05),
    limb(v3(0.46, 5.42, 0.72), v3(0.5, 5.4, 0.9), 0.05)] as const) b.add(bronze, g, m);
  b.add(bronze, new THREE.SphereGeometry(0.15, 12, 9), trs(0.33, 5.72, 0.75));
  const stem = new THREE.CatmullRomCurve3([v3(0.5, 5.35, 0.9), v3(0.58, 6.3, 0.85), v3(0.62, 7.25, 0.68)]);
  b.add(rust, new THREE.TubeGeometry(stem, 12, 0.022, 5));
  const leaf = new THREE.Shape();
  leaf.moveTo(0, 0); leaf.quadraticCurveTo(0.06, 0.16, 0, 0.34); leaf.quadraticCurveTo(-0.06, 0.16, 0, 0);
  for (let i = 0; i < 9; i++) {
    const t = 0.38 + i * 0.075, p = stem.getPoint(Math.min(1, t)), s = i % 2 ? 1 : -1;
    b.add(rust, new THREE.ShapeGeometry(leaf, 3), trs(p.x, p.y, p.z, 0.4 + i * 0.7, 1, 1, 1, 0, s * (0.7 + hash(i) * 0.4)));
  }
  // Head: a cap of strips over a band, the face open, drawn with a jaw line and the nose.
  const hc = v3(0, 6.82, 0.06), rx = 0.4, ry = 0.47, rz = 0.42;
  const band: THREE.Vector3[] = [];
  for (let i = 0; i <= 24; i++) { const a = (i / 24) * Math.PI * 2; band.push(v3(hc.x + rx * Math.cos(a), 6.98, hc.z + rz * Math.sin(a))); }
  b.add(steel, strip(band, () => v3(0, 1, 0), 0.09));
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2, pts: THREE.Vector3[] = [];
    for (let k = 0; k <= 6; k++) { const lat = 0.33 + (k / 6) * 1.12, c = Math.cos(lat); pts.push(v3(hc.x + rx * c * Math.cos(a), hc.y + ry * Math.sin(lat), hc.z + rz * c * Math.sin(a))); }
    b.add(steel, strip(pts, () => v3(-Math.sin(a), 0, Math.cos(a)), 0.06));
  }
  b.add(steel, new THREE.TubeGeometry(new THREE.CatmullRomCurve3([v3(-0.38, 6.97, 0.14), v3(-0.33, 6.55, 0.3), v3(0, 6.33, 0.42), v3(0.33, 6.55, 0.3), v3(0.38, 6.97, 0.14)]), 16, 0.02, 4));
  b.add(steel, new THREE.TubeGeometry(new THREE.CatmullRomCurve3([v3(0, 6.86, 0.45), v3(0.01, 6.72, 0.5), v3(-0.03, 6.66, 0.48)]), 6, 0.015, 4));
  for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; b.add(steel, strip([v3(0.17 * Math.cos(a), 6.2, 0.17 * Math.sin(a)), v3(0.16 * Math.cos(a), 6.42, 0.16 * Math.sin(a))], () => v3(-Math.sin(a), 0, Math.cos(a)), 0.07)); }
  // Base plate.
  b.add(steel, new THREE.CylinderGeometry(1, 1, 0.05, 28), trs(0, 0.0, 0, 0, 1.25, 1, 0.8));
  const grp = b.build('monument-santo-antonio');
  const gy = terrain.heightAt(x, z);
  grp.position.set(x, gy, z);
  grp.rotation.y = yaw;
  phys.world.createCollider(phys.R.ColliderDesc.cylinder(3.6, 1.0).setTranslation(x, gy + 3.6, z));
  return grp;
}

// ---------- sundial gnomon, fountain, pyramid ----------

function buildGnomon(phys: Physics, x: number, y: number, z: number): THREE.Group {
  const b = new Batch();
  const stone = stoneMat('#e8e3d8'), inox = paintMat('#c7cacd', 0.3, 0.9);
  b.cyl(stone, 0.5, 0.56, 0.28, 0, -0.02, 0, 24);
  b.cyl(inox, 0.012, 0.3, 6.4, 0, 0.26, 0, 16);
  const grp = b.build('monument-relogio-de-sol');
  grp.position.set(x, y, z);
  phys.world.createCollider(phys.R.ColliderDesc.cylinder(3.3, 0.34).setTranslation(x, y + 3.3, z));
  return grp;
}

function fountainFloor(R: number): THREE.CanvasTexture {
  const S = 512, c = document.createElement('canvas');
  c.width = c.height = S;
  const g = c.getContext('2d')!, k = S / (2 * R), C = S / 2;
  g.fillStyle = '#7a4a3b'; g.fillRect(0, 0, S, S);
  g.strokeStyle = '#a5684f'; g.lineWidth = 0.06 * k;
  for (const r of [4.45, 3.35, 2.1, 0.9]) { g.beginPath(); g.arc(C, C, r * k, 0, Math.PI * 2); g.stroke(); }
  const jet = (a: number, r: number) => { g.fillStyle = '#e6e1d7'; g.beginPath(); g.arc(C + Math.cos(a) * r * k, C + Math.sin(a) * r * k, 0.09 * k, 0, Math.PI * 2); g.fill(); };
  for (let i = 0; i < 28; i++) jet((i / 28) * Math.PI * 2, 4.05);
  for (let i = 0; i < 16; i++) jet((i / 16 + 1 / 32) * Math.PI * 2, 2.75);
  g.strokeStyle = '#b77d62'; g.lineWidth = 0.08 * k;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    g.beginPath(); g.moveTo(C + Math.cos(a) * 0.3 * k, C + Math.sin(a) * 0.3 * k); g.lineTo(C + Math.cos(a) * 1.55 * k, C + Math.sin(a) * 1.55 * k); g.stroke();
    jet(a, 1.6);
  }
  g.fillStyle = '#e6e1d7'; g.beginPath(); g.arc(C, C, 0.24 * k, 0, Math.PI * 2); g.fill();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}

function buildFountain(phys: Physics, terrain: Terrain, x: number, z: number): THREE.Group {
  const b = new Batch();
  const rim = stoneMat('#ece8e0', false, 0.7);
  const floor = new THREE.MeshStandardMaterial({ map: fountainFloor(4.86), roughness: 0.7, metalness: 0 });
  b.setUV(floor, 1, true);
  b.add(rim, lathe([[5.45, -0.06], [5.45, 0.38], [5.42, 0.43], [5.35, 0.46], [4.95, 0.46], [4.88, 0.43], [4.86, 0.38], [4.86, 0.1]], 72));
  b.add(floor, new THREE.CircleGeometry(4.87, 72).rotateX(-Math.PI / 2), trs(0, 0.1, 0));
  const grp = b.build('monument-fonte-encalhe');
  const gy = terrain.heightAt(x, z);
  grp.position.set(x, gy, z);
  phys.world.createCollider(phys.R.ColliderDesc.cylinder(0.25, 5.45).setTranslation(x, gy + 0.21, z));
  return grp;
}

function buildPyramid(phys: Physics, terrain: Terrain, x: number, z: number, yaw: number): THREE.Group {
  const b = new Batch();
  const lime = stoneMat('#e7e2d7', false, 0.8), copper = paintMat('#8c4a2c', 0.5, 0.55);
  b.box(lime, 7.6, 0.4, 4.2, 0, -0.08, 0);
  b.add(copper, new THREE.CylinderGeometry(0, 2.2 / Math.SQRT2, 3.0, 4, 1), trs(0, 0.32 + 1.5, 0, Math.PI / 4));
  const grp = b.build('monument-piramide');
  const gy = terrain.heightAt(x, z);
  grp.position.set(x, gy, z);
  grp.rotation.y = yaw;
  const q = new THREE.Quaternion().setFromAxisAngle(v3(0, 1, 0), yaw);
  const R_ = phys.R;
  phys.world.createCollider(R_.ColliderDesc.cuboid(3.8, 0.2, 2.1).setTranslation(x, gy + 0.12, z).setRotation({ x: q.x, y: q.y, z: q.z, w: q.w }));
  phys.world.createCollider(R_.ColliderDesc.cone(1.5, 1.45).setTranslation(x, gy + 0.32 + 1.5, z));
  return grp;
}

/** All the roundabout monuments, as one group (keep it out of the water reflection: none of them is by the river). */
export function buildRoundaboutMonuments(world: World, terrain: Terrain, phys: Physics): THREE.Group {
  const group = new THREE.Group();
  group.name = 'roundabout-monuments';
  const safe = (name: string, f: () => void) => { try { f(); } catch (e) { console.error(`monument ${name} failed`, e); } };
  safe('atuns', () => {
    const r = ringAt(world, 286.4, 723.3);
    // Centred on the island like the real one, its front to the riverside avenue (ENE).
    if (r) group.add(buildTuna(phys, terrain, r.x, r.z, Math.atan2(0.857, -0.515)));
  });
  safe('santo-antonio', () => {
    const r = ringAt(world, -1011.9, -317.2);
    // 3.7 m west and 2.5 m north of the island's centre (ortho), facing the roads in from the west.
    if (r) group.add(buildSantoAntonio(phys, terrain, r.x - 3.7, r.z - 2.5, Math.atan2(-0.952, -0.307)));
  });
  safe('relogio-de-sol', () => {
    const r = ringAt(world, -468.1, 101.0);
    if (!r) return;
    const R = r.inner - 0.16;
    group.add(calcadaDisc(r, R, sundialPattern(R), terrain, phys, 'monument-relogio-de-sol-mostrador'));
    group.add(buildGnomon(phys, r.x, terrain.heightAt(r.x, r.z) + r.lift + 0.13, r.z));
  });
  safe('rosa-dos-ventos', () => {
    const r = ringAt(world, -408.5, -404.2);
    if (r) group.add(calcadaDisc(r, r.inner - 0.16, rosePattern(r.inner - 0.16), terrain, phys, 'monument-rosa-dos-ventos'));
  });
  safe('fonte-encalhe', () => {
    const r = ringAt(world, -790.3, 192.1);
    if (r) group.add(buildFountain(phys, terrain, r.x, r.z));
  });
  safe('piramide', () => {
    const r = ringAt(world, -769.8, 351.5);
    // The slab: OSM artwork outline 1257857454, 1.2 m north of the island's centre, long side 12.4 deg off east.
    if (r) group.add(buildPyramid(phys, terrain, r.x - 0.01, r.z - 1.2, 0.216));
  });
  return group;
}
