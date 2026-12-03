// Street features that make places recognisable, modelled by hand from open photos (Flickr CC, Mapillary,
// Panoramax; reference only, no photo pixels shipped):
//  - Rotunda Poeta António Aleixo (west end of Rua Teófilo Braga, by the old fire station and the supermarket):
//    the poet in bronze in front of a tall angular concrete stele, on a cobbled mound in grey and cream wedges;
//    the mound is cut on the south side by a low curved wall lettered "Poeta António Aleixo", with a white
//    paved strip and two rows of floor-fountain grates in front of it. The island's footprint, the 24-wedge
//    plan, the wall arc and the jet rows are the ones read off the 2023 ortho (statues.ts draws the flat dial
//    under it; the stele stands over its gnomon).
import * as THREE from 'three';
import { hash01, type World } from '../data';
import type { Terrain } from '../ground';
import type { Physics } from '../../sim/physics';
import { LIFT } from '../ground/network';
import { nightUniforms } from '../lighting';
import { Batch, paintMat, stoneMat, trs } from './kit';

const D = Math.PI / 180;

// ---------- helpers ----------

interface Ring { x: number; z: number; inner: number; lift: number }
/** Centre (least-squares circle through the ring's nodes), island radius and kerb lift of the roundabout near (x, z). */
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
  // Kåsa circle fit: x² + z² = a x + b z + c
  let sxx = 0, sxz = 0, szz = 0, sx = 0, sz = 0, sxr = 0, szr = 0, sr = 0;
  for (const [a, b] of pts) { const q = a * a + b * b; sx += a; sz += b; sxx += a * a; szz += b * b; sxz += a * b; sxr += a * q; szr += b * q; sr += q; }
  const n = pts.length, A = [[sxx, sxz, sx], [sxz, szz, sz], [sx, sz, n]], B = [sxr, szr, sr];
  const det = (m: number[][]) => m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) - m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) + m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0]);
  const d = det(A);
  if (Math.abs(d) < 1e-9) return null;
  const sol = [0, 1, 2].map((k) => det(A.map((row, i) => row.map((v, j) => (j === k ? B[i] : v)))) / d);
  const cx = sol[0] / 2, cz = sol[1] / 2;
  let inner = Infinity;
  for (const s of segs) {
    const dx = s[2] - s[0], dz = s[3] - s[1], l2 = dx * dx + dz * dz;
    const u = l2 > 0 ? Math.max(0, Math.min(1, ((cx - s[0]) * dx + (cz - s[1]) * dz) / l2)) : 0;
    inner = Math.min(inner, Math.hypot(s[0] + dx * u - cx, s[1] + dz * u - cz));
  }
  return { x: cx, z: cz, inner: inner - half, lift: LIFT[cls] ?? 0.04 };
}

function canvasTex(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, srgb = true): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}

let cobble: { map: THREE.Texture; bump: THREE.Texture } | null = null;
/** Small square setts (~10 cm) in loose courses, near-white so the material colour sets the stone. Tile = 1 m. */
function cobbleTex() {
  if (cobble) return cobble;
  let s = 7;
  const r = () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
  const S = 256, N = 10, k = S / N;
  const stones: [number, number, number, number, number][] = [];
  for (let j = 0; j < N; j++) {
    const off = (j % 2) * k * 0.5 + r() * 4;
    for (let i = 0; i < N + 1; i++) stones.push([i * k + off + (r() - 0.5) * 3, j * k + (r() - 0.5) * 3, k * (0.82 + r() * 0.1), k * (0.8 + r() * 0.12), r()]);
  }
  const draw = (bump: boolean) => (g: CanvasRenderingContext2D) => {
    g.fillStyle = bump ? '#202020' : '#8a8680'; g.fillRect(0, 0, S, S);
    for (const [x, y, w, h, v] of stones) for (const dx of [-S, 0]) {
      const c = bump ? 150 + v * 90 : 200 + v * 50;
      g.fillStyle = `rgb(${c},${c},${c * 0.98})`;
      const X = x + dx, rr = 3;
      g.beginPath();
      g.moveTo(X + rr, y); g.lineTo(X + w - rr, y); g.quadraticCurveTo(X + w, y, X + w, y + rr);
      g.lineTo(X + w, y + h - rr); g.quadraticCurveTo(X + w, y + h, X + w - rr, y + h);
      g.lineTo(X + rr, y + h); g.quadraticCurveTo(X, y + h, X, y + h - rr);
      g.lineTo(X, y + rr); g.quadraticCurveTo(X, y, X + rr, y); g.fill();
    }
  };
  cobble = { map: canvasTex(S, S, draw(false)), bump: canvasTex(S, S, draw(true), false) };
  return cobble;
}
function cobbleMat(color: THREE.ColorRepresentation): THREE.MeshStandardMaterial {
  const t = cobbleTex();
  return new THREE.MeshStandardMaterial({ color, map: t.map, bumpMap: t.bump, bumpScale: 1.2, roughness: 0.9, metalness: 0 });
}

/** A tapered round limb between two points (open-ended cylinder with caps). */
function limb(a: THREE.Vector3, b: THREE.Vector3, ra: number, rb: number, seg = 10): THREE.BufferGeometry {
  const len = a.distanceTo(b);
  const g = new THREE.CylinderGeometry(rb, ra, len, seg);
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
  g.applyMatrix4(new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(0.5), q, new THREE.Vector3(1, 1, 1)));
  return g;
}
const v3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

// ---------- Rotunda Poeta António Aleixo ----------

/** The poet (1899-1949) in patinated bronze, ~1.95 m: thin, a little stooped, jacket and wide trousers, his right
 *  hand on his chest, the left holding his hat at his side, a cloth bag over his shoulder. Front = +z. */
function poet(b: Batch, bronze: THREE.Material, m: THREE.Matrix4) {
  const add = (g: THREE.BufferGeometry, l?: THREE.Matrix4) => { if (l) g.applyMatrix4(l); b.add(bronze, g, m); };
  // shoes
  for (const s of [-1, 1]) add(new THREE.BoxGeometry(0.11, 0.08, 0.27), trs(s * 0.1, 0.04, 0.05, s * 0.08));
  // trousers (wide, slightly flared) and legs
  for (const s of [-1, 1]) add(limb(v3(s * 0.1, 0.07, 0.02), v3(s * 0.095, 0.93, -0.01), 0.088, 0.105, 12));
  // jacket body: hips to shoulders, a bit flattened front-back, leaning forward
  const body = new THREE.LatheGeometry([[0.001, 0.86], [0.175, 0.88], [0.18, 1.02], [0.17, 1.18], [0.19, 1.36], [0.2, 1.46], [0.15, 1.52], [0.06, 1.55], [0.001, 1.555]].map(([r, y]) => new THREE.Vector2(r, y)), 16);
  body.scale(1, 1, 0.68);
  add(body, new THREE.Matrix4().makeRotationX(0.06));
  // jacket skirt flaps at the front
  add(new THREE.BoxGeometry(0.34, 0.24, 0.05), trs(0, 0.86, 0.1, 0, 1, 1, 1, -0.08));
  // neck, head (bent forward a little), cap of hair, nose, ears
  add(limb(v3(0, 1.52, 0.04), v3(0, 1.62, 0.07), 0.055, 0.05, 8));
  const head = new THREE.SphereGeometry(0.105, 14, 12); head.scale(0.9, 1.12, 1);
  add(head, trs(0, 1.72, 0.08));
  const hair = new THREE.SphereGeometry(0.108, 14, 8, 0, Math.PI * 2, 0, Math.PI * 0.5); hair.scale(0.92, 0.9, 1.02);
  add(hair, trs(0, 1.75, 0.07, 0, 1, 1, 1, -0.2));
  add(new THREE.ConeGeometry(0.022, 0.06, 6), trs(0, 1.71, 0.185, 0, 1, 1, 1, Math.PI / 2));
  for (const s of [-1, 1]) add(new THREE.SphereGeometry(0.025, 6, 6), trs(s * 0.095, 1.72, 0.07, 0, 0.5, 1, 0.8));
  // right arm: hand flat on the chest
  const rs = v3(-0.2, 1.45, 0.02), re = v3(-0.22, 1.18, 0.1), rh = v3(-0.04, 1.33, 0.16);
  add(limb(rs, re, 0.065, 0.055)); add(limb(re, rh, 0.055, 0.045));
  add(new THREE.BoxGeometry(0.09, 0.11, 0.035), trs(rh.x + 0.02, rh.y + 0.02, rh.z + 0.01, -0.3));
  // left arm hanging, holding the hat by its brim against the thigh
  const ls = v3(0.2, 1.45, 0.02), le = v3(0.25, 1.17, 0.0), lh = v3(0.23, 0.93, 0.08);
  add(limb(ls, le, 0.065, 0.055)); add(limb(le, lh, 0.055, 0.045));
  add(new THREE.SphereGeometry(0.045, 8, 6), trs(lh.x, lh.y - 0.03, lh.z));
  add(new THREE.CylinderGeometry(0.16, 0.16, 0.02, 18), trs(lh.x + 0.03, lh.y - 0.12, lh.z + 0.06, 0, 1, 1, 1, 0, 1.35));
  add(new THREE.CylinderGeometry(0.09, 0.1, 0.1, 14), trs(lh.x + 0.07, lh.y - 0.12, lh.z + 0.06, 0, 1, 1, 1, 0, 1.35));
  // cloth bag on a strap over the left shoulder, hanging at the right hip behind
  add(new THREE.BoxGeometry(0.06, 0.62, 0.025), trs(0.03, 1.2, -0.05, 0, 1, 1, 1, 0.08, 0.62));
  const bag = new THREE.SphereGeometry(0.15, 10, 8); bag.scale(1, 0.95, 0.55);
  add(bag, trs(-0.2, 0.98, -0.12));
}

/** The stele's outline in its own plane (u across, y up, metres above its base). Read off the two photos: the
 *  left edge leans in, the right edge is upright to a little wing at 3.2 m, then steps in and runs to a slanted
 *  top at ~8.6 m. */
const STELE: [number, number][] = [
  [-0.62, 0], [0.72, 0], [0.72, 3.0], [1.1, 3.38], [0.98, 3.5], [0.42, 3.5], [0.1, 8.25], [-0.12, 8.65], [-0.2, 8.5],
];

function buildAleixo(world: World, terrain: Terrain, phys: Physics): THREE.Group | null {
  const ring = ringAt(world, -468.1, 101.0);
  if (!ring) return null;
  const { x: cx, z: cz } = ring;
  const R = ring.inner - 0.16;            // statues.ts paves the island to here
  const top = ring.lift + 0.131;          // kerb slab top
  const gy = (x: number, z: number) => terrain.heightAt(x, z) + top;
  const APEX = 2.0, RW = 3.9;             // mound height at the centre; wall radius
  const W0 = 128, W1 = 282;               // the cut (wall) arc, bearings in degrees (0 = north, clockwise)
  const H = (r: number) => APEX * Math.max(0, 1 - r / R);
  const P = (bDeg: number, r: number, dy = 0) => {
    const x = cx + Math.sin(bDeg * D) * r, z = cz - Math.cos(bDeg * D) * r;
    return new THREE.Vector3(x, gy(x, z) + dy, z);
  };
  const inCut = (bDeg: number) => bDeg > W0 - 1e-6 && bDeg < W1 + 1e-6;

  const b = new Batch();
  const cream = cobbleMat('#cdbb8c'), slate = cobbleMat('#7b8184');
  const concrete = stoneMat('#9d9f9b', false, 0.85), white = stoneMat('#ecebe6', false, 0.6);
  const steel = paintMat('#2c2f31', 0.5, 0.6), bronze = paintMat('#4d6b5f', 0.55, 0.65);
  b.setUV(cream, 1); b.setUV(slate, 1); b.setUV(concrete, 2.5);

  // Collision trimesh for the mound + wall (cars mount the kerb and climb it like the real thing).
  const cv: number[] = [], ci: number[] = [];
  const tri = (a: THREE.Vector3, c: THREE.Vector3, d: THREE.Vector3) => { const k = cv.length / 3; cv.push(a.x, a.y, a.z, c.x, c.y, c.z, d.x, d.y, d.z); ci.push(k, k + 1, k + 2); };

  // Mound: 24 wedges of 15 deg, alternating stone, each 3 sub-sectors, rings every ~0.6 m; cut outside the wall.
  const NR = Math.ceil(R / 0.6), SUB = 3;
  const pos = new Map<THREE.Material, number[]>();
  for (let w = 0; w < 24; w++) {
    const mat = w % 2 ? slate : cream;
    let arr = pos.get(mat); if (!arr) pos.set(mat, (arr = []));
    for (let s = 0; s < SUB; s++) {
      const b0 = w * 15 + (s * 15) / SUB, b1 = b0 + 15 / SUB, mid = (b0 + b1) / 2;
      const rMax = inCut(mid) ? RW : R;
      const radii: number[] = [];
      for (let i = 0; i <= NR; i++) { const r = (R * i) / NR; if (r < rMax - 1e-6) radii.push(r); }
      radii.push(rMax);
      for (let i = 0; i + 1 < radii.length; i++) {
        const r0 = radii[i], r1 = radii[i + 1];
        const a = P(b0, r0, H(r0)), c = P(b1, r0, H(r0)), e = P(b0, r1, H(r1)), f = P(b1, r1, H(r1));
        const quad = r0 === 0 ? [a, f, e] : [a, c, f, a, f, e];
        for (const p of quad) arr.push(p.x, p.y, p.z);
        tri(a, f, e); if (r0 > 0) tri(a, c, f);
      }
    }
  }
  for (const [mat, arr] of pos) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(arr, 3));
    g.computeVertexNormals();
    b.add(mat, g);
  }

  // The wall: outer face along the arc, a concrete lip on top, and the two triangular end faces where the cone is cut.
  const face = (q: THREE.Vector3[], mat: THREE.Material, both = false) => {
    const arr: number[] = [];
    const push = (i: number[]) => { for (const k of i) arr.push(q[k].x, q[k].y, q[k].z); };
    if (q.length === 4) { push([0, 1, 2, 0, 2, 3]); if (both) push([0, 2, 1, 0, 3, 2]); }
    else { push([0, 1, 2]); if (both) push([0, 2, 1]); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(arr, 3));
    g.computeVertexNormals();
    b.add(mat, g);
  };
  const hw = H(RW), NW = 40;
  for (let i = 0; i < NW; i++) {
    const b0 = W0 + ((W1 - W0) * i) / NW, b1 = W0 + ((W1 - W0) * (i + 1)) / NW;
    const lo0 = P(b0, RW, -0.05), lo1 = P(b1, RW, -0.05), hi0 = P(b0, RW, hw + 0.03), hi1 = P(b1, RW, hw + 0.03);
    face([lo0, hi0, hi1, lo1], concrete);
    tri(lo0, lo1, hi1); tri(lo0, hi1, hi0);
    // lip: 0.22 m wide band sloping into the mound
    const in0 = P(b0, RW - 0.22, H(RW - 0.22) + 0.03), in1 = P(b1, RW - 0.22, H(RW - 0.22) + 0.03);
    face([hi0, in0, in1, hi1], concrete);
  }
  for (const be of [W0, W1]) {
    const n = 8;
    for (let i = 0; i < n; i++) {
      const r0 = RW + ((R - RW) * i) / n, r1 = RW + ((R - RW) * (i + 1)) / n;
      const q = [P(be, r0, -0.05), P(be, r1, -0.05), P(be, r1, H(r1) + 0.02), P(be, r0, H(r0) + 0.03)];
      face(q, concrete, true);
      tri(q[0], q[1], q[2]); tri(q[0], q[2], q[3]);
    }
  }

  // White stone strip in front of the wall (the photos show pale slabs there, not the dial's wedges) and the two rows
  // of floor-fountain grates.
  {
    const arr: number[] = [];
    const NS = 40, r0 = RW, r1 = R - 0.02;
    for (let i = 0; i < NS; i++) {
      const b0 = W0 + ((W1 - W0) * i) / NS, b1 = W0 + ((W1 - W0) * (i + 1)) / NS;
      const a = P(b0, r0, 0.012), c = P(b1, r0, 0.012), e = P(b0, r1, 0.012), f = P(b1, r1, 0.012);
      for (const p of [a, c, f, a, f, e]) arr.push(p.x, p.y, p.z);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(arr, 3));
    g.computeVertexNormals();
    b.add(white, g);
  }
  const grate = (bDeg: number, r: number) => {
    const p = P(bDeg, r, 0.004);
    b.add(steel, new THREE.BoxGeometry(0.62, 0.02, 0.26), trs(p.x, p.y, p.z, -bDeg * D));
  };
  for (let i = 0; i < 11; i++) grate(140 + (i * 122) / 10, 5.0);
  for (let i = 0; i < 13; i++) grate(138 + (i * 126) / 12, 5.95);

  // The stele at the centre (over the dial's gnomon), broad face to the south-south-west like the wall.
  const FACE = 205;
  const yaw = Math.PI - FACE * D;
  const base = P(0, 0, APEX - 0.25);
  {
    const s = new THREE.Shape();
    s.moveTo(STELE[0][0], STELE[0][1]);
    for (const [u, y] of STELE.slice(1)) s.lineTo(u, y);
    const T = 0.72;
    const g = new THREE.ExtrudeGeometry(s, { depth: T, bevelEnabled: false });
    g.translate(0, 0, -T / 2);
    b.add(concrete, g, trs(base.x, base.y, base.z, yaw));
    const q = new THREE.Quaternion().setFromAxisAngle(v3(0, 1, 0), yaw);
    phys.world.createCollider(phys.R.ColliderDesc.cuboid(0.68, 4.2, T / 2).setTranslation(base.x, base.y + 4.2, base.z).setRotation({ x: q.x, y: q.y, z: q.z, w: q.w }));
  }

  // The poet, a pace in front of the stele on a low bronze plate, looking out over the wall.
  {
    const p = P(FACE + 8, 1.45);
    const y = gy(p.x, p.z) + H(1.45) - 0.02;
    b.add(bronze, new THREE.BoxGeometry(0.62, 0.06, 0.55), trs(p.x, y, p.z, yaw));
    poet(b, bronze, trs(p.x, y + 0.05, p.z, yaw - 0.25));
    phys.world.createCollider(phys.R.ColliderDesc.cylinder(1.0, 0.3).setTranslation(p.x, y + 1.0, p.z));
  }

  const grp = b.build('rotunda-poeta-antonio-aleixo');

  // Raised letters along the wall, "Poeta António Aleixo", read from outside, centred on the arc.
  {
    const TXT = 'Poeta António Aleixo';
    const tex = canvasTex(2048, 128, (g) => {
      g.clearRect(0, 0, 2048, 128);
      g.fillStyle = '#fff';
      g.font = '600 104px Bahnschrift, "DIN Alternate", Arial, sans-serif';
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(TXT, 1024, 68);
    }, false);
    tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
    const span = 98, mid = (W0 + W1) / 2 + 2;   // degrees of arc the lettering covers
    const hgt = 0.5, cy = hw * 0.52;
    const mat = new THREE.MeshStandardMaterial({ color: '#7d7f7c', roughness: 0.5, metalness: 0.5, alphaMap: tex, alphaTest: 0.5 });
    for (const [dr, col] of [[0.035, null], [0.02, '#3a3b39']] as const) {
      const m = col ? new THREE.MeshStandardMaterial({ color: col, roughness: 0.9, alphaMap: tex, alphaTest: 0.5 }) : mat;
      const g = new THREE.CylinderGeometry(RW + dr, RW + dr, hgt, 64, 1, true, Math.PI - (mid + span / 2) * D, span * D);
      const mesh = new THREE.Mesh(g, m);
      const y0 = terrain.heightAt(cx, cz) + top;
      mesh.position.set(cx + (col ? 0.008 : 0), y0 + cy - (col ? 0.012 : 0), cz);
      mesh.castShadow = !col; mesh.receiveShadow = true;
      grp.add(mesh);
    }
  }

  // The mound is solid (a trimesh of the cone, the wall and its ends).
  phys.world.createCollider(phys.R.ColliderDesc.trimesh(new Float32Array(cv), new Uint32Array(ci)));
  return grp;
}

// ---------- Riverfront garden, Avenida da República ----------

/** Two shallow rectangular fountain pools in the garden strip between the avenue and the marina (2023 ortho: 5.3 m
 *  by 12.4 m, long side 9.5 deg east of south; photo: low limestone rim, pale blue tiled floor, black jet heads). */
const POOLS: [number, number][] = [[113.7, -40.0], [121.7, -10.0]];
const POOL_YAW = 9.5 * D;

function buildPools(terrain: Terrain, phys: Physics): THREE.Group {
  const b = new Batch();
  const rim = stoneMat('#e0d3b4', false, 0.7), floor = paintMat('#8fd0df', 0.6, 0), nozzle = paintMat('#1e2224', 0.4, 0.6);
  const water = new THREE.MeshStandardMaterial({ color: '#3aa7c4', roughness: 0.04, metalness: 0.1, transparent: true, opacity: 0.55, depthWrite: false });
  const W = 5.3, L = 12.4, T = 0.42, HR = 0.36;
  const tiles = canvasTex(256, 256, (g) => {
    g.fillStyle = '#e8f6fa'; g.fillRect(0, 0, 256, 256);
    g.strokeStyle = '#9fc9d4'; g.lineWidth = 3;
    for (let i = 0; i <= 8; i++) { g.beginPath(); g.moveTo(i * 32, 0); g.lineTo(i * 32, 256); g.stroke(); g.beginPath(); g.moveTo(0, i * 32); g.lineTo(256, i * 32); g.stroke(); }
  });
  floor.map = tiles; b.setUV(floor, 1.2);
  const grp = new THREE.Group();
  grp.name = 'fontes-avenida';
  for (const [x, z] of POOLS) {
    const y = terrain.heightAt(x, z);
    const m = (lx: number, ly: number, lz: number) => trs(x + Math.sin(POOL_YAW) * lz + Math.cos(POOL_YAW) * lx, y + ly, z + Math.cos(POOL_YAW) * lz - Math.sin(POOL_YAW) * lx, POOL_YAW);
    // rim: four limestone kerbs
    b.add(rim, new THREE.BoxGeometry(W, HR, T), m(0, HR / 2 - 0.05, L / 2 - T / 2));
    b.add(rim, new THREE.BoxGeometry(W, HR, T), m(0, HR / 2 - 0.05, -L / 2 + T / 2));
    b.add(rim, new THREE.BoxGeometry(T, HR, L - 2 * T), m(W / 2 - T / 2, HR / 2 - 0.05, 0));
    b.add(rim, new THREE.BoxGeometry(T, HR, L - 2 * T), m(-W / 2 + T / 2, HR / 2 - 0.05, 0));
    b.add(floor, new THREE.PlaneGeometry(W - 2 * T, L - 2 * T).rotateX(-Math.PI / 2), m(0, 0.02, 0));
    // jet heads in two lines down the middle
    for (let i = 0; i < 5; i++) for (const s of [-1, 1]) b.add(nozzle, new THREE.CylinderGeometry(0.09, 0.11, 0.12, 8), m(s * 0.9, 0.08, -4.4 + i * 2.2));
    const wm = new THREE.Mesh(new THREE.PlaneGeometry(W - 2 * T, L - 2 * T).rotateX(-Math.PI / 2), water);
    wm.position.set(x, y + HR - 0.12, z); wm.rotation.y = POOL_YAW; wm.renderOrder = 2;
    grp.add(wm);
    const q = new THREE.Quaternion().setFromAxisAngle(v3(0, 1, 0), POOL_YAW);
    phys.world.createCollider(phys.R.ColliderDesc.cuboid(W / 2, 0.2, L / 2).setTranslation(x, y + 0.11, z).setRotation({ x: q.x, y: q.y, z: q.z, w: q.w }));
  }
  grp.add(b.build('fontes-avenida-pedra'));
  return grp;
}

/** Faceted solid from a list of points (convex hull), flat-shaded: for the cubist marble pieces. */
function facet(pts: number[][]): THREE.BufferGeometry {
  const ConvexHull = hullFn();
  return ConvexHull(pts.map(([x, y, z]) => v3(x, y, z)));
}
/** Tiny 3D convex hull (gift-wrapping over all triples; fine for a dozen points). */
function hullFn() {
  return (P: THREE.Vector3[]): THREE.BufferGeometry => {
    const out: number[] = [];
    const n = P.length;
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) for (let k = j + 1; k < n; k++) {
      const a = P[i], b = P[j], c = P[k];
      const nrm = b.clone().sub(a).cross(c.clone().sub(a));
      if (nrm.lengthSq() < 1e-10) continue;
      let pos = 0, neg = 0;
      for (let m = 0; m < n; m++) {
        if (m === i || m === j || m === k) continue;
        const d = nrm.dot(P[m].clone().sub(a));
        if (d > 1e-7) pos++; else if (d < -1e-7) neg++;
      }
      if (pos && neg) continue;
      if (pos) out.push(a.x, a.y, a.z, c.x, c.y, c.z, b.x, b.y, b.z);
      else out.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(out, 3));
    g.computeVertexNormals();
    return g;
  };
}

/** The two white marble sculptures in the garden (photos 2013-2016 + Mapillary 2025; positions: the ortho's
 *  shadow and the 2025 street photo). Front = +z, turned to face the avenue (west). */
function buildSculptures(terrain: Terrain, phys: Physics): THREE.Group {
  const b = new Batch();
  const marble = stoneMat('#f3f1ec', false, 0.38), veined = stoneMat('#ebe8e1', true, 0.42);
  b.setUV(veined, 0.7);
  const place = (x: number, z: number, yaw: number, build: (add: (mat: THREE.Material, g: THREE.BufferGeometry, m?: THREE.Matrix4) => void) => void, r: number, h: number) => {
    const y = terrain.heightAt(x, z);
    const M = trs(x, y, z, yaw);
    build((mat, g, m) => { if (m) g.applyMatrix4(m); b.add(mat, g, M); });
    phys.world.createCollider(phys.R.ColliderDesc.cylinder(h / 2, r).setTranslation(x, y + h / 2, z));
  };
  // (a) Cubist woman in a long skirt, ~2.2 m, standing straight on the calçada in front of the Millennium bank.
  // Position (river.fixes[0], photo 421 + ortho): on the garden in line with Rua Dr. Teófilo Braga, facing west up it.
  place(110, -56, -Math.PI / 2, (add) => {
    add(marble, facet([[-0.5, 0, -0.35], [0.5, 0, -0.35], [0.55, 0, 0.3], [-0.45, 0, 0.38], [-0.3, 0.95, -0.22], [0.32, 0.95, -0.2], [0.3, 0.95, 0.2], [-0.28, 0.95, 0.24]]));
    add(marble, facet([[-0.3, 0.9, -0.22], [0.32, 0.9, -0.2], [0.3, 0.9, 0.22], [-0.28, 0.9, 0.24], [-0.22, 1.25, -0.16], [0.2, 1.25, -0.15], [0.24, 1.25, 0.2], [-0.25, 1.25, 0.16]]));
    // torso, broad shoulders cut in planes, arms folded behind
    add(marble, facet([[-0.24, 1.2, -0.17], [0.24, 1.2, -0.15], [0.22, 1.2, 0.19], [-0.22, 1.2, 0.17], [-0.36, 1.68, -0.12], [0.36, 1.66, -0.13], [0.3, 1.72, 0.14], [-0.31, 1.7, 0.12], [0, 1.78, 0]]));
    add(marble, facet([[0.22, 1.05, -0.28], [0.36, 1.05, -0.12], [0.38, 1.6, -0.18], [0.26, 1.62, -0.3], [0.3, 1.3, -0.36]]));
    add(marble, facet([[-0.22, 1.05, -0.28], [-0.36, 1.05, -0.12], [-0.38, 1.6, -0.18], [-0.26, 1.62, -0.3], [-0.3, 1.3, -0.36]]));
    // neck and the angular head with a high collar
    add(marble, facet([[-0.08, 1.7, -0.06], [0.08, 1.7, -0.06], [0.08, 1.7, 0.08], [-0.08, 1.7, 0.08], [-0.06, 1.84, -0.05], [0.06, 1.84, -0.05], [0, 1.84, 0.07]]));
    add(marble, facet([[-0.13, 1.82, -0.12], [0.13, 1.82, -0.12], [0.11, 1.84, 0.13], [-0.11, 1.84, 0.13], [-0.15, 2.02, -0.1], [0.14, 2.04, -0.1], [0.12, 2.0, 0.15], [-0.04, 2.2, 0.0], [0.08, 2.18, -0.05]]));
  }, 0.55, 2.2);
  // (b) "Marquês" in stacked travertine-veined blocks, ~4.3 m: three base slabs, two drums, three blocks with a
  // folded cloak, and the curly wig of little cubes on top.
  // Position (river.fixes[0], photos 52/418): the ortho shadow blob north of the south pool, where the woman stood before.
  place(119, -25, -Math.PI / 2, (add) => {
    const slab = (w: number, h: number, d: number, x: number, y: number, z: number, r = 0) => add(veined, new THREE.BoxGeometry(w, h, d), trs(x, y + h / 2, z, r));
    slab(1.7, 0.42, 1.05, 0, 0, 0, 0.04); slab(1.6, 0.42, 1.0, 0.04, 0.42, 0.02, -0.05); slab(1.5, 0.4, 0.95, -0.03, 0.84, 0, 0.06);
    add(veined, new THREE.CylinderGeometry(0.32, 0.32, 0.85, 14), trs(-0.38, 1.24 + 0.425, 0));
    add(veined, new THREE.CylinderGeometry(0.3, 0.3, 0.85, 14), trs(0.36, 1.24 + 0.425, 0));
    slab(1.55, 0.4, 0.95, 0, 2.09, 0, 0.05); slab(1.3, 0.42, 0.85, 0.05, 2.49, 0.03, -0.08); slab(1.1, 0.4, 0.8, -0.02, 2.91, 0, 0.1);
    slab(0.62, 0.42, 0.6, -0.1, 3.31, 0.05);
    add(marble, facet([[0.12, 2.5, -0.35], [0.48, 2.5, -0.3], [0.5, 3.6, -0.25], [0.2, 3.62, -0.38], [0.32, 3.0, -0.48], [0.45, 2.9, 0.3], [0.2, 3.5, 0.3]]));
    let s = 3;
    const rr = () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
    for (let i = 0; i < 70; i++) {
      const a = rr() * Math.PI * 2, el = rr() * Math.PI * 0.55, R = 0.34 + rr() * 0.08;
      const cx = Math.cos(a) * Math.cos(el) * R, cz = Math.sin(a) * Math.cos(el) * R * 0.85, cy = 3.98 + Math.sin(el) * R * 1.1 - 0.15 * (1 - Math.sin(el));
      const k = 0.07 + rr() * 0.05;
      add(marble, new THREE.BoxGeometry(k, k * (1 + rr()), k), trs(cx - 0.05, cy, cz, rr() * 3, 1, 1, 1, rr() * 0.6, rr() * 0.6));
    }
    add(marble, new THREE.SphereGeometry(0.3, 10, 8), trs(-0.05, 3.95, 0));
  }, 0.85, 4.3);
  return b.build('esculturas-avenida');
}

/** The riverfront's white lamp masts: a ~9 m white pole with a dome lamp on a bracket over the road at ~5 m and, near
 *  the top, a curved yard like a caravel's with stays to the masthead (photos 2013 and Mapillary 2025). They stand on
 *  the river side of Avenida da República, one per span of the lamp row (lamps/place.ts spacing and phase), between
 *  the lamps that row puts on that side. Instanced: two draw calls. */
function buildMasts(world: World, terrain: Terrain, phys: Physics, hash01: (n: number) => number): THREE.Group {
  const white = paintMat('#f4f4f1', 0.45, 0.15);
  const glass = new THREE.MeshStandardMaterial({ color: '#fbfaf2', roughness: 0.3, emissive: '#ffe2b0', emissiveIntensity: 0.0 });
  // ---- one mast, local frame: +x = toward the road ----
  const parts: THREE.BufferGeometry[] = [], glow: THREE.BufferGeometry[] = [];
  const put = (arr: THREE.BufferGeometry[], g: THREE.BufferGeometry, m?: THREE.Matrix4) => { const n = g.index ? g.toNonIndexed() : g; if (m) n.applyMatrix4(m); for (const k of Object.keys(n.attributes)) if (k !== 'position' && k !== 'normal') n.deleteAttribute(k); arr.push(n); };
  put(parts, new THREE.CylinderGeometry(0.12, 0.15, 0.5, 12), trs(0, 0.25, 0));
  put(parts, new THREE.CylinderGeometry(0.055, 0.09, 9.2, 10), trs(0, 4.6, 0));
  put(parts, new THREE.SphereGeometry(0.07, 8, 6), trs(0, 9.22, 0));
  // dome lamp on a short curved bracket toward the road
  put(parts, limb(v3(0, 5.0, 0), v3(0.45, 5.35, 0), 0.035, 0.03, 6));
  put(parts, limb(v3(0.45, 5.35, 0), v3(0.62, 5.25, 0), 0.03, 0.03, 6));
  const dome = new THREE.SphereGeometry(0.3, 14, 6, 0, Math.PI * 2, 0, Math.PI / 2); dome.scale(1, 0.55, 1);
  put(parts, dome, trs(0.65, 5.0, 0));
  put(glow, new THREE.CylinderGeometry(0.29, 0.22, 0.08, 14), trs(0.65, 4.97, 0));
  // the yard: a crescent of two curved tubes (hull and its top rail) ~2.6 m long, its tips swept up; it spans
  // across the avenue (Mapillary 2025, looking along the road: the masts end in a T)
  const y0 = parts.length, g0 = glow.length;
  const crescent = (dip: number, r: number) => {
    const c = new THREE.QuadraticBezierCurve3(v3(0, 7.95, -1.3), v3(0, 7.95 - dip, 0), v3(0, 7.95, 1.3));
    put(parts, new THREE.TubeGeometry(c, 16, r, 5, false));
  };
  crescent(0.75, 0.05); crescent(0.42, 0.035);
  // floodlights clipped under the hull (photo c106: a row of small square projectors)
  const hull = new THREE.QuadraticBezierCurve3(v3(0, 7.95, -1.3), v3(0, 7.2, 0), v3(0, 7.95, 1.3));
  for (const t of [0.14, 0.27, 0.4, 0.6, 0.73, 0.86]) {
    const p = hull.getPoint(t);
    put(parts, new THREE.BoxGeometry(0.16, 0.1, 0.13), trs(0.02, p.y - 0.09, p.z));
    put(glow, new THREE.PlaneGeometry(0.12, 0.09).rotateX(Math.PI / 2), trs(0.02, p.y - 0.141, p.z));
  }
  for (const s of [-1, 1]) {
    put(parts, limb(v3(0, 9.15, 0), v3(0, 7.97, s * 1.28), 0.008, 0.008, 3));       // stays
    put(parts, new THREE.SphereGeometry(0.06, 6, 5), trs(0, 7.97, s * 1.3));
    put(parts, limb(v3(0, 7.6, 0), v3(0, 7.72, s * 0.62), 0.025, 0.025, 5));       // struts from the pole to the hull
  }
  for (const g of parts.slice(y0)) g.rotateY(Math.PI / 2);
  for (const g of glow.slice(g0)) g.rotateY(Math.PI / 2);
  const mergeAll = (gs: THREE.BufferGeometry[]) => {
    let n = 0; for (const g of gs) n += g.attributes.position.count;
    const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3);
    let o = 0;
    for (const g of gs) { pos.set(g.attributes.position.array as Float32Array, o); nor.set(g.attributes.normal.array as Float32Array, o); o += g.attributes.position.count * 3; }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    return g;
  };
  const mastGeo = mergeAll(parts), glowGeo = mergeAll(glow);

  // ---- where: the same walk lamps/place.ts does along Avenida da República, river side, offset half a span ----
  const spots: { x: number; z: number; yaw: number }[] = [];
  world.roads.forEach((r, ri) => {
    if (r.name !== 'Avenida da República' || r.bridge) return;
    const p = r.pts, n = p.length / 2, hw = r.width / 2, spacing = 24;
    let total = 0;
    for (let i = 1; i < n; i++) total += Math.hypot(p[i * 2] - p[i * 2 - 2], p[i * 2 + 1] - p[i * 2 - 1]);
    if (total < 6) return;
    const start = spacing * (0.3 + 0.4 * hash01(ri * 13 + 1));
    let seg = 0, segStart = 0;
    for (let s = start; s < total - 2; s += spacing) {
      while (seg < n - 2) {
        const l = Math.hypot(p[seg * 2 + 2] - p[seg * 2], p[seg * 2 + 3] - p[seg * 2 + 1]);
        if (segStart + l >= s) break;
        segStart += l; seg++;
      }
      const ax = p[seg * 2], az = p[seg * 2 + 1], bx = p[seg * 2 + 2], bz = p[seg * 2 + 3];
      const sl = Math.hypot(bx - ax, bz - az) || 1, f = Math.min(1, (s - segStart) / sl);
      const cx = ax + (bx - ax) * f, cz = az + (bz - az) * f, dx = (bx - ax) / sl, dz = (bz - az) / sl;
      // the river is to the east: pick the normal pointing east
      let nx = -dz, nz = dx;
      if (nx < 0) { nx = -nx; nz = -nz; }
      const off = hw + 1.25;
      const x = cx + nx * off, z = cz + nz * off;
      if (z < -240 || z > 275) continue;                    // the town riverfront (photos), not the commercial quay / south
      if (terrain.isWater(x, z) || terrain.isWater(x + nx * 1.5, z + nz * 1.5) && terrain.isWater(x + nx * 0.5, z + nz * 0.5)) continue;
      if (spots.some((q) => Math.hypot(q.x - x, q.z - z) < 10)) continue;
      spots.push({ x, z, yaw: Math.atan2(nz, -nx) });           // local +x toward the road (-n)
    }
  });
  const grp = new THREE.Group();
  grp.name = 'mastros-avenida';
  if (!spots.length) return grp;
  const im = new THREE.InstancedMesh(mastGeo, white, spots.length), ig = new THREE.InstancedMesh(glowGeo, glass, spots.length);
  spots.forEach((s, i) => {
    const y = terrain.heightAt(s.x, s.z), m = trs(s.x, y, s.z, s.yaw);
    im.setMatrixAt(i, m); ig.setMatrixAt(i, m);
    phys.world.createCollider(phys.R.ColliderDesc.cylinder(1.5, 0.14).setTranslation(s.x, y + 1.5, s.z));
  });
  im.castShadow = true; im.receiveShadow = true;
  im.computeBoundingSphere(); ig.computeBoundingSphere();
  // the lamps light up with the town's (sky presets drive uNight)
  ig.onBeforeRender = () => { glass.emissiveIntensity = 2.2 * nightUniforms.uNight.value; };
  grp.add(im, ig);
  return grp;
}

// ---------- entry ----------

export function buildPlaces(world: World, terrain: Terrain, phys: Physics): THREE.Group {
  const group = new THREE.Group();
  group.name = 'places';
  const safe = (name: string, f: () => THREE.Object3D | null) => {
    try { const o = f(); if (o) group.add(o); } catch (e) { console.error(`place ${name} failed`, e); }
  };
  safe('aleixo', () => buildAleixo(world, terrain, phys));
  safe('fontes-avenida', () => buildPools(terrain, phys));
  safe('esculturas-avenida', () => buildSculptures(terrain, phys));
  safe('mastros-avenida', () => buildMasts(world, terrain, phys, hash01));
  return group;
}
