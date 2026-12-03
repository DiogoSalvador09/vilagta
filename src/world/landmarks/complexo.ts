// Complexo Desportivo around the Estádio Municipal, from the Google 3D tiles (heights, shapes, colours) and the DGT
// 2023 ortho (ground-level positions; it agrees with the tiles at ground level):
//  - Pavilhão João Ilídio Setúbal: a sports hall under a white barrel vault (eaves 8.0 m, crown 11.5 m), clerestory
//    windows under the eaves, flat-roofed annexes along both long sides (the south one roofed in brown, a row of
//    solar panels against the hall), the gable ends glazed high up;
//  - the two handball/futsal courts beside it (dark-green turf; blue with a green surround), lines and goals;
//  - the Clube de Ténis: four hard courts (blue in green), five clay courts, three padel courts, windscreened fences
//    and nets;
//  - the training field west of the stadium: two marked pitches and their goals.
// Everything is merged per material; the courts' paint is one vertex-coloured mesh, the lines another.
import * as THREE from 'three';
import type { Terrain } from '../ground';
import type { Physics } from '../../sim/physics';
import { Batch, beam, paintMat, trs } from './kit';

const D2R = Math.PI / 180;

/** A local frame: origin (cx, cz); `a` runs along `deg` (from +x toward +z), `b` 90 degrees further round. */
interface Frame { cx: number; cz: number; ux: number; uz: number; deg: number }
const frame = (cx: number, cz: number, deg: number): Frame => ({ cx, cz, ux: Math.cos(deg * D2R), uz: Math.sin(deg * D2R), deg });
const toW = (f: Frame, a: number, b: number): [number, number] => [f.cx + a * f.ux - b * f.uz, f.cz + a * f.uz + b * f.ux];
/** Frame -> world matrix (local x = a, y up, local z = b) standing at height y. */
const frameM = (f: Frame, y: number) => new THREE.Matrix4().makeRotationY(-f.deg * D2R).setPosition(f.cx, y, f.cz);

// ---------------------------------------------------------------- the pavilion (OSM 473361657)
// Frame: the hall's long axis (ENE), b toward SSE. Sizes from the 3D tiles' height samples.
const PAV = frame(-233.35, 541.82, -14.3);
const HALL = { a0: -25.7, a1: 25.6, hb: 13.45, eave: 8.0, crown: 11.5 };
const NORTH = { a0: -25.7, a1: 22.5, b0: -19.45, h: 3.8 };
const SOUTH = { a0: -25.4, a1: 25.3, b1: 19.55, h: 3.8 };
const VAULT_R = (HALL.hb ** 2 + (HALL.crown - HALL.eave) ** 2) / (2 * (HALL.crown - HALL.eave));
const vaultY = (b: number) => HALL.crown - (VAULT_R - Math.sqrt(VAULT_R * VAULT_R - b * b));

// ---------------------------------------------------------------- courts
// Handball / futsal courts (OSM 315987662, 717492239): 40 x 20 m courts centred in their OSM boxes.
const H1 = { f: frame(-282.65, 546.52, -14.2), L: 42.91, W: 23.21 };
const H2 = { f: frame(-182.6, 528.15, -14.7), L: 43.94, W: 23.33 };
// Tennis: the court centres (hard: the blue fields fitted in the ortho; clay: the OSM boxes, which fit the clay)
// and each enclosure (OSM).
type Quad = [number, number][];
const HARD: { c: [number, number]; q: Quad }[] = [
  { c: [-172.33, 755.75], q: [[-185.7, 739.7], [-168.1, 735], [-159.4, 769.4], [-176.8, 774.1]] },
  { c: [-154.39, 750.91], q: [[-168.1, 735], [-150, 730.3], [-141.2, 764.7], [-159.4, 769.4]] },
  { c: [-140.91, 729.28], q: [[-154.1, 713.5], [-135.8, 709.1], [-127.1, 743.5], [-145.4, 748.3]] },
  { c: [-125.69, 714.48], q: [[-138.6, 697.9], [-120.1, 693.3], [-111.5, 728.6], [-129.6, 733.4]] },
];
const HARD_DEG = 75.5;
const CLAY: { c: [number, number]; q: Quad }[] = [
  { c: [-197.2, 822.2], q: [[-210.7, 807.2], [-193.4, 802.3], [-183.8, 836.7], [-201, 842.1]] },
  { c: [-179.98, 817.11], q: [[-193.4, 802.3], [-176.1, 797.5], [-166.7, 831.4], [-183.8, 836.7]] },
  { c: [-156.29, 799.72], q: [[-171.5, 783.4], [-161.5, 821.3], [-141.6, 815.6], [-152, 777.8]] },
  { c: [-131.47, 791.19], q: [[-144.7, 777.4], [-135.8, 809.2], [-119, 804.2], [-127.5, 772.7]] },
  { c: [-114.46, 786.07], q: [[-127.5, 772.7], [-119, 804.2], [-101.6, 798.9], [-109.9, 767.6]] },
];
const CLAY_DEG = 74.6;
// Padel (20 x 10 m): terracotta, blue, green (OSM); two more blue ones end to end west of the first two (fitted on
// a top view of the 3D tiles, newer than the 2023 ortho); one under the white tent (OSM 1348052523, its roof
// 23.7 x 10.8 m on the ortho).
const PADEL: { c: [number, number]; deg: number; col: string }[] = [
  { c: [-216.35, 814.64], deg: 74.4, col: '#a84b3b' },
  { c: [-208.95, 839.9], deg: 74.4, col: '#2f62b0' },
  { c: [-193.61, 761.25], deg: 74.4, col: '#3a9a5c' },
  { c: [-229.84, 817.11], deg: 73.5, col: '#2f62b0' },
  { c: [-223.0, 840.2], deg: 73.5, col: '#2f62b0' },
  { c: [-229.54, 792.09], deg: -14.0, col: '#2f62b0' },
];
const PADEL_F = PADEL.map((p) => frame(p.c[0], p.c[1], p.deg));
/** The tent over the covered padel court: a barrel of white membrane on six steel arches, open below the skirt. */
const TENT = { f: PADEL_F[5], ha: 11.87, hb: 5.6, eave: 3.0, crown: 7.2, skirt: 1.6 };
/** The padel courts' kiosk (its tan roof on the 3D tiles) and the two portakabins north of the blue court (white
 *  15.6 m roofs on the ortho at a = 10.0 and -9.8, just outside the court's fence). */
const KIOSK = { f: frame(-212.66, 826.01, -16.1), ha: 5.2, hb: 1.6, h: 2.9 };
const CABINS = [10.0, -9.8].map((a) => ({ f: frame(...toW(H2.f, a, -14.35), H2.f.deg), ha: 7.8, hb: 2.5 }));
// Training field (OSM 80653794): two 69.5 x 36 m pitches, measured on an axis-aligned top view of the 3D tiles.
const TRAIN = [
  { f: frame(-480.81, 742.65, -77.0), L: 69.7, W: 35.93, cr: 4.8, side: 1, boxes: [[5.0, 14.9], [-15.1, -5.0]], inner: [20.5, 22.84] },
  { f: frame(-413.6, 757.48, -77.0), L: 69.24, W: 36.12, cr: 5.1, side: -1, boxes: [[4.3, 14.6], [-15.2, -5.1]], inner: [20.4, 22.75] },
];

// ---------------------------------------------------------------- small textures
function meshTexture(): THREE.CanvasTexture {
  // chain-link: two diagonal families of wires, 4 diamonds per tile
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d')!;
  g.strokeStyle = '#ffffff'; g.lineWidth = 2.2;
  for (let k = -64; k <= 128; k += 16) {
    g.beginPath(); g.moveTo(k, 0); g.lineTo(k + 64, 64); g.stroke();
    g.beginPath(); g.moveTo(k, 64); g.lineTo(k + 64, 0); g.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
function netTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = c.height = 32;
  const g = c.getContext('2d')!;
  g.strokeStyle = '#ffffff'; g.lineWidth = 2;
  for (let i = 0; i <= 32; i += 8) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 32); g.stroke(); g.beginPath(); g.moveTo(0, i); g.lineTo(32, i); g.stroke(); }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
function pvTexture(): THREE.CanvasTexture {
  // solar cells: 6 x 10 dark-blue cells per 1 x 1.6 m module, silver gaps and frame
  const c = document.createElement('canvas');
  c.width = 64; c.height = 64;
  const g = c.getContext('2d')!;
  g.fillStyle = '#c9ced4'; g.fillRect(0, 0, 64, 64);
  for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) {
    g.fillStyle = (i + j) % 2 ? '#1d3460' : '#1a3058';
    g.fillRect(i * 10.66 + 0.8, j * 10.66 + 0.8, 9.1, 9.1);
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// ---------------------------------------------------------------- geometry helpers
/** Grid surface over (u, w) in [0,1]^2 -> point; `n` cells along u, `m` along w; normal = du x dw (flip reverses). */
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

/** Painted ground: vertex-coloured quads lying on the terrain `lift` m up. */
class Paint {
  pos: number[] = []; col: number[] = []; idx: number[] = [];
  private c = new THREE.Color();
  constructor(private t: Terrain, private lift: number) {}
  private vert(x: number, z: number) {
    this.pos.push(x, this.t.heightAt(x, z) + this.lift, z);
    this.col.push(this.c.r, this.c.g, this.c.b);
  }
  /** Any convex quad (world x/z corners in order), bilinear grid of cells <= 2 m, facing up. */
  quad(q: Quad, color: THREE.ColorRepresentation) {
    this.c.set(color);
    const [p0, p1, p2, p3] = q;
    const n = Math.max(1, Math.ceil(Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) / 2)), m = Math.max(1, Math.ceil(Math.hypot(p3[0] - p0[0], p3[1] - p0[1]) / 2));
    const base = this.pos.length / 3;
    for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) {
      const s = i / n, t = j / m;
      const x = (1 - s) * (1 - t) * p0[0] + s * (1 - t) * p1[0] + s * t * p2[0] + (1 - s) * t * p3[0];
      const z = (1 - s) * (1 - t) * p0[1] + s * (1 - t) * p1[1] + s * t * p2[1] + (1 - s) * t * p3[1];
      this.vert(x, z);
    }
    // facing: the y of (p1 - p0) x (p3 - p0)
    const up = (p1[1] - p0[1]) * (p3[0] - p0[0]) - (p1[0] - p0[0]) * (p3[1] - p0[1]) > 0;
    for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) {
      const p = base + j * (n + 1) + i, r = p + n + 1;
      if (up) this.idx.push(p, p + 1, r, p + 1, r + 1, r); else this.idx.push(p, r, p + 1, p + 1, r, r + 1);
    }
  }
  rect(f: Frame, a0: number, a1: number, b0: number, b1: number, color: THREE.ColorRepresentation) {
    this.quad([toW(f, a0, b0), toW(f, a1, b0), toW(f, a1, b1), toW(f, a0, b1)], color);
  }
  /** A straight painted line of width w between frame points, split every <= 3 m to follow the ground. */
  seg(f: Frame, a0: number, b0: number, a1: number, b1: number, w: number, color: THREE.ColorRepresentation = '#f4f4f0') {
    this.c.set(color);
    const da = a1 - a0, db = b1 - b0, l = Math.hypot(da, db) || 1;
    const na = (-db / l) * (w / 2), nb = (da / l) * (w / 2);
    const k = Math.max(1, Math.ceil(l / 3));
    for (let s = 0; s < k; s++) {
      const A = [a0 + (da * s) / k, b0 + (db * s) / k], B = [a0 + (da * (s + 1)) / k, b0 + (db * (s + 1)) / k];
      const base = this.pos.length / 3;
      for (const [a, b] of [[A[0] + na, A[1] + nb], [A[0] - na, A[1] - nb], [B[0] + na, B[1] + nb], [B[0] - na, B[1] - nb]]) this.vert(...toW(f, a, b));
      // (c0, c2, c1) faces up when the frame is right-handed seen from above (b = a turned toward +z)
      this.idx.push(base, base + 2, base + 1, base + 1, base + 2, base + 3);
    }
  }
  arc(f: Frame, ca: number, cb: number, r: number, t0: number, t1: number, w: number, color?: THREE.ColorRepresentation) {
    const n = Math.max(6, Math.ceil((Math.abs(t1 - t0) * r) / 0.7));
    for (let i = 0; i < n; i++) {
      const s0 = t0 + ((t1 - t0) * i) / n, s1 = t0 + ((t1 - t0) * (i + 1)) / n;
      this.seg(f, ca + Math.cos(s0) * r, cb + Math.sin(s0) * r, ca + Math.cos(s1) * r, cb + Math.sin(s1) * r, w, color);
    }
  }
  box(f: Frame, a0: number, a1: number, b0: number, b1: number, w: number) {
    this.seg(f, a0, b0, a1, b0, w); this.seg(f, a1, b0, a1, b1, w); this.seg(f, a1, b1, a0, b1, w); this.seg(f, a0, b1, a0, b0, w);
  }
  mesh(name: string, mat: THREE.Material): THREE.Mesh {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    g.setIndex(this.idx);
    g.computeVertexNormals();
    g.computeBoundingSphere();
    const m = new THREE.Mesh(g, mat);
    m.name = name; m.receiveShadow = true;
    return m;
  }
}

// ---------------------------------------------------------------- build
export function buildComplexo(terrain: Terrain, phys: Physics): THREE.Group {
  const group = new THREE.Group();
  group.name = 'complexo';
  const H = (x: number, z: number) => terrain.heightAt(x, z);

  // ---- materials
  const roofWhite = paintMat('#eef0ec', 0.62, 0.0);
  const wall = paintMat('#e0e3e2', 0.78, 0.0);
  const trim = paintMat('#f3f4f2', 0.6, 0.0);
  const glass = new THREE.MeshStandardMaterial({ color: '#17212b', roughness: 0.14, metalness: 0.5, envMapIntensity: 0.5 });
  const annexRoof = paintMat('#b3b4ae', 0.92, 0.0);
  const brownRoof = paintMat('#8a7360', 0.92, 0.0);
  const door = paintMat('#3a434d', 0.55, 0.25);
  const pv = new THREE.MeshStandardMaterial({ color: '#ffffff', map: pvTexture(), roughness: 0.25, metalness: 0.35 });
  const steel = paintMat('#c9ced2', 0.4, 0.6);
  const green = paintMat('#2f4a39', 0.55, 0.35);            // fence posts and rails
  const screen = paintMat('#203a2b', 0.92, 0.0);            // windscreen fabric
  screen.side = THREE.DoubleSide;
  const chain = new THREE.MeshStandardMaterial({ color: '#7b847f', map: meshTexture(), alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.5, metalness: 0.55 });
  const goalWhite = paintMat('#f2f2ef', 0.45, 0.1);
  const netWhite = new THREE.MeshStandardMaterial({ color: '#f0f0ee', map: netTexture(), alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.85 });
  const netDark = new THREE.MeshStandardMaterial({ color: '#2a2d2c', map: netTexture(), alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.85 });
  const padelGlass = new THREE.MeshStandardMaterial({ color: '#cfe3e6', transparent: true, opacity: 0.22, roughness: 0.05, metalness: 0.1, depthWrite: false, side: THREE.DoubleSide });
  const black = paintMat('#1d1f21', 0.5, 0.4);
  const membrane = paintMat('#f1f2ee', 0.8, 0.0);            // the padel tent's PVC
  membrane.side = THREE.DoubleSide;
  const kioskRoof = paintMat('#d6a684', 0.85, 0.0);

  const b = new Batch();
  b.setUV(roofWhite, 6); b.setUV(wall, 4); b.setUV(annexRoof, 4); b.setUV(brownRoof, 4);
  b.setUV(pv, 1.0); b.setUV(chain, 0.5); b.setUV(netWhite, 0.4); b.setUV(netDark, 0.2);

  const colTris: number[] = [];   // collider triangles, world space
  const solid = (g: THREE.BufferGeometry, m?: THREE.Matrix4) => {
    const gg = g.index ? g.toNonIndexed() : g.clone();
    if (m) gg.applyMatrix4(m);
    const p = gg.attributes.position.array as ArrayLike<number>;
    for (let i = 0; i < p.length; i++) colTris.push(p[i]);
  };
  const q = new THREE.Quaternion(), e = new THREE.Euler();
  /** Thin wall collider between two ground points (world). */
  const wallCollider = (x0: number, z0: number, x1: number, z1: number, h: number) => {
    const len = Math.hypot(x1 - x0, z1 - z0);
    if (len < 0.2) return;
    const yb = Math.min(H(x0, z0), H(x1, z1));
    q.setFromEuler(e.set(0, -Math.atan2(z1 - z0, x1 - x0), 0));
    phys.world.createCollider(phys.R.ColliderDesc.cuboid(len / 2, h / 2 + 0.2, 0.06)
      .setTranslation((x0 + x1) / 2, yb + h / 2 - 0.2, (z0 + z1) / 2).setRotation({ x: q.x, y: q.y, z: q.z, w: q.w }));
  };

  // ================================================================ the pavilion
  {
    const gy = H(PAV.cx, PAV.cz);
    const M = frameM(PAV, gy);
    const L = (m: THREE.Matrix4) => M.clone().multiply(m);
    /** Box in the hall frame: a0..a1 x b0..b1, y0..y1. */
    const box = (mat: THREE.Material, a0: number, a1: number, b0: number, b1: number, y0: number, y1: number, col = false) => {
      const g = new THREE.BoxGeometry(a1 - a0, y1 - y0, b1 - b0);
      const m = L(trs((a0 + a1) / 2, (y0 + y1) / 2, (b0 + b1) / 2));
      b.add(mat, g, m);
      if (col) solid(g, m);
    };
    const { a0, a1, hb, eave } = HALL;
    // hall walls (long sides up to under the vault; the annexes hide their lower part)
    box(wall, a0, a1, -hb, -hb + 0.3, -0.6, eave - 0.1, true);
    box(wall, a0, a1, hb - 0.3, hb, -0.6, eave - 0.1, true);
    // gable ends: the arch shape, extruded 0.3 m
    for (const [ax, sgn] of [[a0, -1], [a1, 1]] as const) {
      const s = new THREE.Shape();
      s.moveTo(-hb, -0.6); s.lineTo(hb, -0.6);
      for (let i = 0; i <= 24; i++) { const bb = hb - (2 * hb * i) / 24; s.lineTo(bb, vaultY(bb) - 0.18); }
      const g = new THREE.ExtrudeGeometry(s, { depth: 0.3, bevelEnabled: false });
      g.rotateY(-Math.PI / 2);                       // shape x -> local b, extrusion -> -a
      g.translate(sgn > 0 ? ax : ax + 0.3, 0, 0);
      b.add(wall, g, M); solid(g, M);
      // two glazed bands high in the gable, a mullion every 1.15 m
      const face = sgn > 0 ? ax + 0.02 : ax - 0.02;
      for (const [w0, w1] of [[-7.6, -0.6], [0.6, 7.6]]) {
        box(glass, face - 0.03, face + 0.03, w0, w1, 5.7, 7.5);
        for (let k = 0; k <= 6; k++) { const bb = w0 + ((w1 - w0) * k) / 6; box(trim, face - 0.06, face + 0.06, bb - 0.05, bb + 0.05, 5.7, 7.5); }
        box(trim, face - 0.07, face + 0.07, w0 - 0.1, w1 + 0.1, 5.55, 5.7);
        box(trim, face - 0.07, face + 0.07, w0 - 0.1, w1 + 0.1, 7.5, 7.65);
      }
      // panel joints
      for (const bb of [-hb + 0.2, -10.3, 0, 10.3, hb - 0.2]) box(trim, face - 0.05, face + 0.05, bb - 0.06, bb + 0.06, 0, Math.min(5.55, vaultY(bb) - 0.3));
      box(trim, face - 0.05, face + 0.05, -hb, hb, 3.95, 4.08);
    }
    // the vault: top (solid), white underside, eave and gable edges, 0.4 m eave overhang, 0.3 m at the gables
    const B0 = -(hb + 0.4), B1 = hb + 0.4, A0 = a0 - 0.3, A1 = a1 + 0.3, TH = 0.2;
    const vault = (dy: number, flip: boolean) => sheet((u, w) => { const bb = B0 + (B1 - B0) * w; return new THREE.Vector3(A0 + (A1 - A0) * u, vaultY(bb) + dy, bb); }, 1, 28, flip);
    const top = vault(0, true);
    b.add(roofWhite, top, M); solid(top, M);
    b.add(trim, vault(-TH, false), M);
    for (const [bb, flip] of [[B0, false], [B1, true]] as const) {
      const y = vaultY(bb);
      b.add(trim, sheet((u, w) => new THREE.Vector3(A0 + (A1 - A0) * u, y - TH + TH * w, bb), 1, 1, !flip), M);
    }
    for (const [aa, flip] of [[A0, false], [A1, true]] as const) {
      b.add(trim, sheet((u, w) => { const bb = B0 + (B1 - B0) * u; return new THREE.Vector3(aa, vaultY(bb) - TH + TH * w, bb); }, 28, 1, flip), M);
    }
    // clerestory: a dark band under the eaves on both long walls, white pilasters at 10 bays
    for (const sb of [-1, 1]) {
      const f0 = sb * hb, out = sb * 0.04;
      box(glass, a0 + 0.5, a1 - 0.5, Math.min(f0, f0 + out), Math.max(f0, f0 + out), 6.45, 7.55);
      for (let k = 0; k <= 10; k++) {
        const aa = a0 + 0.5 + ((a1 - a0 - 1) * k) / 10;
        box(trim, aa - 0.22, aa + 0.22, Math.min(f0, f0 + 2 * out), Math.max(f0, f0 + 2 * out), 4.05, 7.75);
      }
      box(trim, a0, a1, Math.min(f0, f0 + 2.5 * out), Math.max(f0, f0 + 2.5 * out), 7.55, 7.8);
      box(trim, a0, a1, Math.min(f0, f0 + 2.5 * out), Math.max(f0, f0 + 2.5 * out), 6.3, 6.45);
    }
    // north annex: one storey along the street, a ribbon of windows, two entrances
    {
      const { a0: n0, a1: n1, b0: nb0, h } = NORTH;
      box(wall, n0, n1, nb0, -hb, -0.6, h, true);
      box(annexRoof, n0 + 0.2, n1 - 0.2, nb0 + 0.2, -hb, h, h + 0.04);
      box(trim, n0, n1, nb0, nb0 + 0.22, h, h + 0.4); box(trim, n0, n0 + 0.22, nb0, -hb, h, h + 0.4); box(trim, n1 - 0.22, n1, nb0, -hb, h, h + 0.4);
      const fb = nb0 - 0.03;
      box(glass, n0 + 1.0, n1 - 1.0, fb, fb + 0.06, 1.15, 2.75);
      for (let aa = n0 + 1.0; aa <= n1 - 0.99; aa += 2.4) box(trim, aa - 0.06, aa + 0.06, fb - 0.03, fb + 0.06, 1.15, 2.75);
      for (const da of [-9.0, 6.0]) {
        box(door, da - 1.2, da + 1.2, fb - 0.02, fb + 0.06, 0, 2.6);
        box(trim, da - 1.5, da + 1.5, fb - 1.4, fb, 2.7, 2.9);            // canopy over the door
      }
    }
    // south annex: brown roof, a row of solar panels against the hall wall
    {
      const { a0: s0, a1: s1, b1: sb1, h } = SOUTH;
      box(wall, s0, s1, hb, sb1, -0.6, h, true);
      box(brownRoof, s0 + 0.2, s1 - 0.2, hb, sb1 - 0.2, h, h + 0.04);
      box(trim, s0, s1, sb1 - 0.22, sb1, h, h + 0.4); box(trim, s0, s0 + 0.22, hb, sb1, h, h + 0.4); box(trim, s1 - 0.22, s1, hb, sb1, h, h + 0.4);
      const fb = sb1 + 0.03;
      for (let aa = s0 + 2.0; aa < s1 - 2; aa += 4.2) box(glass, aa, aa + 2.6, fb - 0.06, fb, 1.5, 2.7);
      for (const da of [-17.0, 2.0, 18.0]) box(door, da - 1.0, da + 1.0, fb - 0.06, fb + 0.02, 0, 2.4);
      // panels: 4 groups of 7 m, 1.6 m modules tilted 30 degrees to the south
      for (let k = 0; k < 4; k++) {
        const ac = -16.3 + 3.5 + k * 7.55;
        b.add(pv, new THREE.BoxGeometry(7.0, 0.05, 1.6), L(trs(ac, h + 0.55, hb + 0.95, 0, 1, 1, 1, 30 * D2R)));
        for (const da of [-3.2, 0, 3.2]) box(steel, ac + da - 0.04, ac + da + 0.04, hb + 0.4, hb + 1.6, h + 0.04, h + 0.45);
      }
    }
  }

  // ================================================================ court paint and lines
  // three layers (court fill, inset fields, lines), each pulled a step further forward by its polygon offset
  const paint = new Paint(terrain, 0.025);
  const inset = new Paint(terrain, 0.03);
  const lines = new Paint(terrain, 0.035);
  const LW = 0.08;

  /** A fence along a world polyline: posts every <= 3 m, top rail, windscreen up to `ws` m, chain-link to `h`. */
  const fence = (pts: [number, number][], h: number, ws = 0, wallMat: THREE.Material | null = null) => {
    for (let i = 0; i < pts.length - 1; i++) {
      const [x0, z0] = pts[i], [x1, z1] = pts[i + 1];
      const len = Math.hypot(x1 - x0, z1 - z0);
      if (len < 0.1) continue;
      const n = Math.max(1, Math.ceil(len / 3));
      for (let k = 0; k <= n; k++) {
        if (k === 0 && i > 0) continue;
        const x = x0 + ((x1 - x0) * k) / n, z = z0 + ((z1 - z0) * k) / n;
        b.cyl(green, 0.035, 0.035, h + 0.3, x, H(x, z) - 0.3, z, 6);
      }
      for (let k = 0; k < n; k++) {
        const xa = x0 + ((x1 - x0) * k) / n, za = z0 + ((z1 - z0) * k) / n, xb = x0 + ((x1 - x0) * (k + 1)) / n, zb = z0 + ((z1 - z0) * (k + 1)) / n;
        const ya = H(xa, za), yb = H(xb, zb);
        const panel = (mat: THREE.Material, y0: number, y1: number) => {
          const g = new THREE.BufferGeometry();
          g.setAttribute('position', new THREE.Float32BufferAttribute([xa, ya + y0, za, xb, yb + y0, zb, xa, ya + y1, za, xb, yb + y0, zb, xb, yb + y1, zb, xa, ya + y1, za], 3));
          g.computeVertexNormals();
          b.add(mat, g);
        };
        if (wallMat) b.add(wallMat, beam(new THREE.Vector3(xa, ya + (ws - 0.3) / 2, za), new THREE.Vector3(xb, yb + (ws - 0.3) / 2, zb), 0.2, ws + 0.3));
        else if (ws > 0) panel(screen, 0.02, ws);
        if (h > ws + 0.05) panel(chain, Math.max(ws, 0.02), h);
        b.add(green, beam(new THREE.Vector3(xa, ya + h, za), new THREE.Vector3(xb, yb + h, zb), 0.045));
      }
      wallCollider(x0, z0, x1, z1, h);
    }
  };
  /** Fence round a set of quads, an edge shared by two quads fenced once. */
  const fenceQuads = (qs: Quad[], h: number, ws: number) => {
    const edges: [[number, number], [number, number]][] = [];
    const same = (p: [number, number], r: [number, number]) => Math.hypot(p[0] - r[0], p[1] - r[1]) < 0.6;
    for (const qd of qs) for (let i = 0; i < 4; i++) {
      const p = qd[i], r = qd[(i + 1) % 4];
      if (!edges.some(([s, t]) => (same(s, p) && same(t, r)) || (same(s, r) && same(t, p)))) edges.push([p, r]);
    }
    for (const [p, r] of edges) fence([p, r], h, ws);
  };
  /** Goal frame (posts w apart, height gh, depth d) on the goal line at frame point (a, b), opening toward -dir*a. */
  const goal = (f: Frame, a: number, bc: number, dir: number, w: number, gh: number, d: number, r: number) => {
    const P = (da: number, db: number, y: number) => { const [x, z] = toW(f, a + dir * da, bc + db); return new THREE.Vector3(x, H(x, z) + y, z); };
    for (const s of [-1, 1]) {
      b.add(goalWhite, beam(P(0, s * w / 2, -0.1), P(0, s * w / 2, gh + r), r * 2));
      b.add(goalWhite, beam(P(0, s * w / 2, gh), P(d * 0.6, s * w / 2, gh - 0.2), r * 1.2));
      b.add(goalWhite, beam(P(d * 0.6, s * w / 2, gh - 0.2), P(d, s * w / 2, 0.02), r * 1.2));
      b.add(goalWhite, beam(P(0, s * w / 2, 0.02), P(d, s * w / 2, 0.02), r * 1.2));
    }
    b.add(goalWhite, beam(P(0, -w / 2 - r, gh + r), P(0, w / 2 + r, gh + r), r * 2));
    b.add(goalWhite, beam(P(d, -w / 2, 0.02), P(d, w / 2, 0.02), r * 1.2));
    // net: roof, back and sides
    const quad = (pa: THREE.Vector3, pb: THREE.Vector3, pc: THREE.Vector3, pd: THREE.Vector3) => {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute([pa, pb, pc, pa, pc, pd].flatMap((v) => [v.x, v.y, v.z]), 3));
      g.computeVertexNormals();
      b.add(netWhite, g);
    };
    quad(P(0, -w / 2, gh), P(0, w / 2, gh), P(d * 0.6, w / 2, gh - 0.2), P(d * 0.6, -w / 2, gh - 0.2));
    quad(P(d * 0.6, -w / 2, gh - 0.2), P(d * 0.6, w / 2, gh - 0.2), P(d, w / 2, 0.02), P(d, -w / 2, 0.02));
    for (const s of [-1, 1]) {
      const g = new THREE.BufferGeometry();
      const v = [P(0, s * w / 2, gh), P(d * 0.6, s * w / 2, gh - 0.2), P(d, s * w / 2, 0.02), P(0, s * w / 2, 0.02)];
      g.setAttribute('position', new THREE.Float32BufferAttribute([v[0], v[1], v[2], v[0], v[2], v[3]].flatMap((p) => [p.x, p.y, p.z]), 3));
      g.computeVertexNormals();
      b.add(netWhite, g);
    }
  };

  // ---- handball / futsal courts
  const handball = (f: Frame, nineM: boolean) => {
    lines.box(f, -20, 20, -10, 10, LW);
    lines.seg(f, 0, -10, 0, 10, LW);
    lines.arc(f, 0, 0, 3, 0, Math.PI * 2, LW);
    for (const s of [-1, 1]) {
      const g = s * 20;
      // 6 m goal area: quarter circles round the posts joined by a 3 m straight
      lines.arc(f, g, 1.5, 6, s > 0 ? Math.PI / 2 : 0, s > 0 ? Math.PI : Math.PI / 2, LW);
      lines.arc(f, g, -1.5, 6, s > 0 ? Math.PI : -Math.PI / 2, s > 0 ? 1.5 * Math.PI : 0, LW);
      lines.seg(f, g - s * 6, -1.5, g - s * 6, 1.5, LW);
      lines.seg(f, g - s * 7, -0.5, g - s * 7, 0.5, LW);           // 7 m line
      lines.seg(f, g - s * 10.0, -0.06, g - s * 10.0, 0.06, 0.12);   // 10 m mark
      if (nineM) {
        // 9 m free-throw line, dashed, stopping at the side lines
        for (let t = 0; t < 1; t += 0.06) {
          const t0 = (Math.PI / 2) * t, t1 = (Math.PI / 2) * Math.min(1, t + 0.03);
          for (const [cb, base] of [[1.5, s > 0 ? Math.PI / 2 : 0], [-1.5, s > 0 ? Math.PI : -Math.PI / 2]]) {
            const tm = base + (t0 + t1) / 2;
            if (Math.abs(cb + 9 * Math.sin(tm)) > 9.9) continue;
            lines.arc(f, g, cb, 9, base + t0, base + t1, LW);
          }
        }
        lines.seg(f, g - s * 9, -1.5, g - s * 9, -0.5, LW); lines.seg(f, g - s * 9, 0.5, g - s * 9, 1.5, LW);
      }
      goal(f, g, 0, s, 3.0, 2.0, 1.0, 0.04);
    }
  };
  // H1: dark-green turf, walls on the north and west, mesh on the south and east (next to the pavilion)
  paint.rect(H1.f, -H1.L / 2, H1.L / 2, -H1.W / 2, H1.W / 2, '#2b463f');
  handball(H1.f, false);
  {
    const f = H1.f, a = H1.L / 2, w = H1.W / 2;
    fence([toW(f, a, -w), toW(f, -a, -w), toW(f, -a, w)], 3.2, 2.4, wall);
    fence([toW(f, -a, w), toW(f, a, w), toW(f, a, -w)], 3.2, 0);
  }
  // H2: blue court in a green surround, mesh fence all round
  paint.rect(H2.f, -H2.L / 2, H2.L / 2, -H2.W / 2, H2.W / 2, '#2f9466');
  inset.rect(H2.f, -20.3, 20.3, -10.3, 10.3, '#33589c');
  handball(H2.f, true);
  {
    const f = H2.f, a = H2.L / 2, w = H2.W / 2;
    fence([toW(f, -a, -w), toW(f, a, -w), toW(f, a, w), toW(f, -a, w), toW(f, -a, -w)], 3.5, 0);
  }

  // ---- tennis
  const tennis = (f: Frame) => {
    const BL = 11.885, DS = 5.485, SS = 4.115, SV = 6.4;
    lines.seg(f, -BL, -DS, -BL, DS, 0.1); lines.seg(f, BL, -DS, BL, DS, 0.1);
    for (const s of [-DS, -SS, SS, DS]) lines.seg(f, -BL, s, BL, s, 0.06);
    lines.seg(f, -SV, -SS, -SV, SS, 0.06); lines.seg(f, SV, -SS, SV, SS, 0.06);
    lines.seg(f, -SV, 0, SV, 0, 0.06);
    lines.seg(f, -BL, 0, -BL + 0.12, 0, 0.06); lines.seg(f, BL, 0, BL - 0.12, 0, 0.06);
    // net: posts 0.914 m outside the doubles lines, 1.07 m at the posts, 0.914 m in the middle
    const NP = DS + 0.914;
    const P = (bb: number, y: number) => { const [x, z] = toW(f, 0, bb); return new THREE.Vector3(x, H(x, z) + y, z); };
    for (const s of [-1, 1]) b.add(green, beam(P(s * NP, -0.2), P(s * NP, 1.1), 0.08));
    const top = (bb: number) => 1.07 - (1.07 - 0.914) * (1 - (bb / NP) ** 2);
    const pts: number[] = [];
    const N = 8;
    for (let i = 0; i < N; i++) {
      const b0 = -NP + (2 * NP * i) / N, b1 = -NP + (2 * NP * (i + 1)) / N;
      const v = [P(b0, 0.03), P(b1, 0.03), P(b1, top(b1) - 0.06), P(b0, top(b0) - 0.06)];
      for (const k of [0, 1, 2, 0, 2, 3]) pts.push(v[k].x, v[k].y, v[k].z);
      b.add(goalWhite, beam(P(b0, top(b0) - 0.03), P(b1, top(b1) - 0.03), 0.06));
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    g.computeVertexNormals();
    b.add(netDark, g);
    b.add(goalWhite, beam(P(0, 0.02), P(0, 0.88), 0.05));
  };
  for (const c of HARD) {
    const f = frame(c.c[0], c.c[1], HARD_DEG);
    paint.quad(c.q, '#3a9867');
    inset.rect(f, -12.6, 12.6, -6.15, 6.15, '#3e66ad');
    tennis(f);
  }
  for (const c of CLAY) {
    paint.quad(c.q, '#c2653f');
    tennis(frame(c.c[0], c.c[1], CLAY_DEG));
  }
  fenceQuads(HARD.map((c) => c.q), 3.4, 2.3);
  fenceQuads(CLAY.slice(0, 2).map((c) => c.q), 3.4, 2.3);
  fenceQuads([CLAY[2].q], 3.4, 2.3);
  fenceQuads(CLAY.slice(3).map((c) => c.q), 3.4, 2.3);

  // ---- padel: 20 x 10 m, glass back walls (3 m + mesh to 4 m), glass returns, mesh along the sides
  for (const p of PADEL) {
    const f = frame(p.c[0], p.c[1], p.deg);
    paint.rect(f, -10, 10, -5, 5, p.col);
    lines.seg(f, -6.95, -5, -6.95, 5, 0.05); lines.seg(f, 6.95, -5, 6.95, 5, 0.05);
    lines.seg(f, -6.95, 0, 6.95, 0, 0.05);
    const P = (a: number, bb: number, y: number) => { const [x, z] = toW(f, a, bb); return new THREE.Vector3(x, H(x, z) + y, z); };
    const pane = (mat: THREE.Material, a0: number, b0: number, a1: number, b1: number, y0: number, y1: number) => {
      const v = [P(a0, b0, y0), P(a1, b1, y0), P(a1, b1, y1), P(a0, b0, y1)];
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute([v[0], v[1], v[2], v[0], v[2], v[3]].flatMap((t) => [t.x, t.y, t.z]), 3));
      g.computeVertexNormals();
      b.add(mat, g);
    };
    for (const s of [-1, 1]) {
      pane(padelGlass, s * 10, -5, s * 10, 5, 0, 3);
      pane(chain, s * 10, -5, s * 10, 5, 3, 4);
      for (const sb of [-1, 1]) {
        pane(padelGlass, s * 10, sb * 5, s * 8, sb * 5, 0, 3);
        pane(padelGlass, s * 8, sb * 5, s * 6, sb * 5, 0, 2);
        pane(chain, s * 8, sb * 5, s * 6, sb * 5, 2, 3);
        pane(chain, s * 6, sb * 5, s * 1.2, sb * 5, 0, 3);
      }
      for (const bb of [-5, -2.5, 0, 2.5, 5]) b.add(black, beam(P(s * 10, bb, -0.1), P(s * 10, bb, 4), 0.07));
      for (const aa of [8, 6, 4, 2]) for (const sb of [-1, 1]) b.add(black, beam(P(s * aa, sb * 5, -0.1), P(s * aa, sb * 5, 3), 0.06));
      b.add(black, beam(P(s * 10, -5, 4), P(s * 10, 5, 4), 0.06));
      b.add(black, beam(P(s * 10, -5, 3), P(s * 6, -5, 3), 0.05)); b.add(black, beam(P(s * 10, 5, 3), P(s * 6, 5, 3), 0.05));
      b.add(black, beam(P(s * 6, -5, 3), P(s * 1.2, -5, 3), 0.05)); b.add(black, beam(P(s * 6, 5, 3), P(s * 1.2, 5, 3), 0.05));
      wallCollider(...toW(f, s * 10, -5), ...toW(f, s * 10, 5), 4);
      for (const sb of [-1, 1]) wallCollider(...toW(f, s * 10, sb * 5), ...toW(f, s * 1.2, sb * 5), 3);
    }
    // net 0.88 m in the middle, 0.92 m at the posts
    const pts: number[] = [];
    const v = [P(0, -5, 0.03), P(0, 5, 0.03), P(0, 5, 0.9), P(0, -5, 0.9)];
    for (const k of [0, 1, 2, 0, 2, 3]) pts.push(v[k].x, v[k].y, v[k].z);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    g.computeVertexNormals();
    b.add(netDark, g);
    b.add(goalWhite, beam(P(0, -5, 0.9), P(0, 5, 0.9), 0.05));
    for (const sb of [-1, 1]) b.add(black, beam(P(0, sb * 5.02, -0.1), P(0, sb * 5.02, 0.95), 0.07));
  }

  /** A box in frame f standing on the ground at its centre: a0..a1 x b0..b1, y0..y1. */
  const fbox = (f: Frame, mat: THREE.Material, a0: number, a1: number, b0: number, b1: number, y0: number, y1: number, col = false) => {
    const g = new THREE.BoxGeometry(a1 - a0, y1 - y0, b1 - b0);
    const m = frameM(f, H(f.cx, f.cz)).multiply(trs((a0 + a1) / 2, (y0 + y1) / 2, (b0 + b1) / 2));
    b.add(mat, g, m);
    if (col) solid(g, m);
  };

  // ---- the tent over the covered padel court
  {
    const { f, ha, hb, eave, crown, skirt } = TENT;
    const M = frameM(f, H(f.cx, f.cz));
    const R = (hb * hb + (crown - eave) ** 2) / (2 * (crown - eave));
    const y = (bb: number) => crown - (R - Math.sqrt(R * R - bb * bb));
    const top = sheet((u, w) => { const bb = -hb + 2 * hb * w; return new THREE.Vector3(-ha + 2 * ha * u, y(bb), bb); }, 1, 24, true);
    b.add(membrane, top, M); solid(top, M);
    for (const sb of [-1, 1]) {
      const g = sheet((u, w) => new THREE.Vector3(-ha + 2 * ha * u, skirt + (eave - skirt) * w, sb * hb), 1, 1);
      b.add(membrane, g, M); solid(g, M);
    }
    for (const sa of [-1, 1]) {
      // the gable: membrane down to 2.4 m, open below
      const s = new THREE.Shape();
      s.moveTo(-hb, 2.4); s.lineTo(hb, 2.4);
      for (let i = 0; i <= 24; i++) { const bb = hb - (2 * hb * i) / 24; s.lineTo(bb, y(bb)); }
      const g = new THREE.ShapeGeometry(s);
      g.rotateY(Math.PI / 2); g.translate(sa * ha, 0, 0);
      b.add(membrane, g, M);
    }
    // six arches: posts to the eave, then the arch, a little proud of the membrane
    for (let k = 0; k < 6; k++) {
      const a = -ha + (2 * ha * k) / 5;
      const V = (bb: number, yy: number) => new THREE.Vector3(a, yy, bb).applyMatrix4(M);
      for (const sb of [-1, 1]) b.add(steel, beam(V(sb * (hb + 0.08), -0.2), V(sb * (hb + 0.08), eave), 0.14));
      for (let i = 0; i < 12; i++) {
        const b0 = -hb + (2 * hb * i) / 12, b1 = -hb + (2 * hb * (i + 1)) / 12;
        b.add(steel, beam(V(b0 * 1.012, y(b0) + 0.08), V(b1 * 1.012, y(b1) + 0.08), 0.12));
      }
    }
  }

  // ---- the padel courts' kiosk (light walls, tan roof) and the two portakabins north of the blue handball court
  {
    const { f, ha, hb, h } = KIOSK;
    fbox(f, wall, -ha, ha, -hb, hb, -0.5, h, true);
    fbox(f, kioskRoof, -ha - 0.2, ha + 0.2, -hb - 0.2, hb + 0.2, h, h + 0.18);
    for (const sb of [-1, 1]) {
      fbox(f, door, -3.6, -2.6, sb * hb - 0.03, sb * hb + 0.03, 0, 2.1);
      fbox(f, glass, -1.2, 3.8, sb * hb - 0.03, sb * hb + 0.03, 1.0, 2.2);
    }
  }
  for (const c of CABINS) {
    const { f, ha, hb } = c;
    fbox(f, wall, -ha, ha, -hb, hb, -0.5, 2.9, true);
    fbox(f, trim, -ha - 0.06, ha + 0.06, -hb - 0.06, hb + 0.06, 2.9, 3.05);
    for (const sb of [-1, 1]) {
      for (let k = 0; k < 4; k++) { const a = -ha + 1.6 + k * 3.9; fbox(f, glass, a, a + 1.3, sb * hb - 0.03, sb * hb + 0.03, 1.05, 2.05); }
      fbox(f, door, ha - 1.6, ha - 0.7, sb * hb - 0.03, sb * hb + 0.03, 0, 2.05);
    }
  }

  // ---- training field: two pitches with their lines, the marked boxes between them, two portable goals
  for (const t of TRAIN) {
    const f = t.f, a = t.L / 2, w = t.W / 2;
    lines.box(f, -a, a, -w, w, 0.1);
    lines.seg(f, 0, -w, 0, w, 0.1);
    lines.arc(f, 0, 0, t.cr, 0, Math.PI * 2, 0.1);
    for (const s of [-1, 1]) lines.arc(f, s * (a - 10), 0, 3.1, 0, Math.PI * 2, 0.1);
    for (const [p0, p1] of t.boxes) {
      const bb0 = t.side * w, bb1 = t.side * (w + 9.8);
      lines.box(f, p0, p1, Math.min(bb0, bb1), Math.max(bb0, bb1), 0.1);
      for (const bi of t.inner) lines.seg(f, p0, t.side * bi, p1, t.side * bi, 0.1);
    }
  }
  goal(TRAIN[0].f, -1.3, 0.3, 1, 7.32, 2.44, 2.5, 0.06);
  {
    // the second one stands across the right pitch, facing east
    const f = TRAIN[1].f, g = frame(...toW(f, -12.8, -5.1), f.deg + 90);
    goal(g, 0, 0, -1, 7.32, 2.44, 2.0, 0.06);
  }

  // ---- meshes
  // (the ground decals draw at factor/units -4: the court fill sits above them and one step further forward)
  const layer = (k: number, rough: number) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: rough, metalness: 0, polygonOffset: true, polygonOffsetFactor: k, polygonOffsetUnits: k });
  group.add(paint.mesh('complexo-courts', layer(-5, 0.88)));
  group.add(inset.mesh('complexo-insets', layer(-6, 0.85)));
  group.add(lines.mesh('complexo-lines', layer(-8, 0.7)));
  const built = b.build('complexo-structures');
  built.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    const thin = m.material === chain || m.material === netWhite || m.material === netDark || m.material === padelGlass;
    m.castShadow = !thin;
  });
  group.add(built);

  if (colTris.length) phys.addStaticMesh(Float32Array.from(colTris), Uint32Array.from({ length: colTris.length / 3 }, (_, i) => i));
  return group;
}

// ---------------------------------------------------------------- footprints for the rest of the game
/** The world box the courts and the structures below lie in. */
export const COMPLEXO_BOUNDS = { minx: -310, minz: 495, maxx: -95, maxz: 860 };
const rectSD = (f: Frame, ha: number, hb: number, x: number, z: number) => {
  const dx = x - f.cx, dz = z - f.cz;
  const a = Math.abs(dx * f.ux + dz * f.uz) - ha, b = Math.abs(-dx * f.uz + dz * f.ux) - hb;
  return Math.hypot(Math.max(a, 0), Math.max(b, 0)) + Math.min(Math.max(a, b), 0);
};
const quadSD = (q: Quad, x: number, z: number) => {
  let area = 0, d = -Infinity;
  for (let i = 0; i < q.length; i++) { const [ax, az] = q[i], [bx, bz] = q[(i + 1) % q.length]; area += ax * bz - bx * az; }
  for (let i = 0; i < q.length; i++) {
    const [ax, az] = q[i], [bx, bz] = q[(i + 1) % q.length];
    d = Math.max(d, (Math.sign(area) * ((bz - az) * (x - ax) - (bx - ax) * (z - az))) / Math.hypot(bx - ax, bz - az));
  }
  return d;
};
/** The courts as a signed distance (m, < 0 inside): main.ts keeps the lawn map's grass off them. */
export function complexoHardSD(x: number, z: number): number {
  let d = Math.min(rectSD(H1.f, H1.L / 2, H1.W / 2, x, z), rectSD(H2.f, H2.L / 2, H2.W / 2, x, z));
  for (const c of HARD) d = Math.min(d, quadSD(c.q, x, z));
  for (const c of CLAY) d = Math.min(d, quadSD(c.q, x, z));
  for (const f of PADEL_F) d = Math.min(d, rectSD(f, 10.3, 5.3, x, z));
  return d;
}
// the padel block (both columns of courts and the kiosk between them) and the strip north of the blue court
const PADEL_BLOCK = frame(-219.49, 828.5, 74.4), CABIN_STRIP = frame(...toW(H2.f, 1, -15.9), H2.f.deg);
/**
 * Inside what this module draws itself (the pavilion with its annexes, the courts, the tent, the kiosk, the
 * portakabins): data.ts drops the machine-detected footprints (extra-buildings.json) lying there, a 12 m block
 * over the pavilion's low south annex, a house standing on a padel court, the cabins and kiosk at the wrong size.
 */
export function insideComplexo(x: number, z: number): boolean {
  if (x < COMPLEXO_BOUNDS.minx || x > COMPLEXO_BOUNDS.maxx || z < COMPLEXO_BOUNDS.minz || z > COMPLEXO_BOUNDS.maxz) return false;
  return rectSD(PAV, 26.2, 20.1, x, z) < 0 || rectSD(PADEL_BLOCK, 24, 12.25, x, z) < 0 || rectSD(CABIN_STRIP, 23, 4.6, x, z) < 0
    || rectSD(TENT.f, TENT.ha + 0.3, TENT.hb + 0.3, x, z) < 0 || complexoHardSD(x, z) < 0;
}
