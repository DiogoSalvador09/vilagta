// Shared toolkit for the hand-modelled landmarks: procedural PBR-ish textures (limestone, whitewash, decking),
// a geometry batcher that merges parts per material (one draw call per material per landmark) with world-space
// box-projected UVs, and small shape helpers.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// ---------- procedural textures ----------
function rng(seed: number) {
  let s = seed >>> 0;
  return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
}

function canvas(size: number) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  return { c, g: c.getContext('2d')! };
}

function tex(c: HTMLCanvasElement, srgb: boolean, repeat = true): THREE.CanvasTexture {
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}

/** Value-noise splotches: a soft multi-octave grey field around `base` (0..255). */
function splotch(g: CanvasRenderingContext2D, size: number, base: number, amp: number, seed: number) {
  const r = rng(seed);
  g.fillStyle = `rgb(${base},${base},${base})`;
  g.fillRect(0, 0, size, size);
  for (let oct = 0; oct < 4; oct++) {
    const n = 30 * (oct + 1) * (oct + 1);
    const rad = size / (4 + oct * 6);
    for (let i = 0; i < n; i++) {
      const x = r() * size, y = r() * size, v = (r() - 0.5) * amp / (oct + 1);
      const c = Math.round(base + v);
      const grd = g.createRadialGradient(x, y, 0, x, y, rad);
      grd.addColorStop(0, `rgba(${c},${c},${c},0.35)`);
      grd.addColorStop(1, `rgba(${c},${c},${c},0)`);
      g.fillStyle = grd;
      // Draw wrapped so the tile repeats seamlessly.
      for (const dx of [-size, 0, size]) for (const dy of [-size, 0, size]) {
        if (x + dx + rad < 0 || x + dx - rad > size || y + dy + rad < 0 || y + dy - rad > size) continue;
        g.fillRect(x + dx - rad, y + dy - rad, rad * 2, rad * 2);
      }
    }
  }
  // Fine grain.
  const img = g.getImageData(0, 0, size, size);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = (r() - 0.5) * amp * 0.25;
    img.data[i] += v; img.data[i + 1] += v; img.data[i + 2] += v;
  }
  g.putImageData(img, 0, 0);
}

export interface Textures {
  stone: THREE.Texture; stoneBump: THREE.Texture;
  ashlar: THREE.Texture; // stone blocks with joints
  plaster: THREE.Texture;
  deck: THREE.Texture; deckBump: THREE.Texture;
}

let cached: Textures | null = null;
export function textures(): Textures {
  if (cached) return cached;
  const S = 256;
  // Limestone: warm grey field, near-white average so material.color sets the hue.
  const st = canvas(S); splotch(st.g, S, 222, 60, 11);
  const sb = canvas(S); splotch(sb.g, S, 128, 120, 12);
  // Ashlar: same stone with 0.6 m x 0.3 m coursing (tile = 1.2 m x 1.2 m).
  const as = canvas(S); as.g.drawImage(st.c, 0, 0);
  as.g.strokeStyle = 'rgba(90,85,75,0.55)'; as.g.lineWidth = 2;
  for (let row = 0; row < 4; row++) {
    const y = (row * S) / 4;
    as.g.beginPath(); as.g.moveTo(0, y + 1); as.g.lineTo(S, y + 1); as.g.stroke();
    const off = row % 2 ? S / 4 : 0;
    for (let k = 0; k < 2; k++) { const x = off + (k * S) / 2; as.g.beginPath(); as.g.moveTo(x, y); as.g.lineTo(x, y + S / 4); as.g.stroke(); }
  }
  // Whitewash: very subtle, slightly blotchy.
  const pl = canvas(S); splotch(pl.g, S, 238, 26, 13);
  // Decking: planks across (tile = 2 m along u, planks along v every 0.15 m).
  const dk = canvas(S), db = canvas(S);
  const r = rng(14);
  for (let i = 0; i < 14; i++) {
    const y0 = (i * S) / 14, h = S / 14;
    const v = 150 + r() * 70;
    dk.g.fillStyle = `rgb(${v},${v * 0.86},${v * 0.72})`;
    dk.g.fillRect(0, y0, S, h);
    for (let k = 0; k < 40; k++) { // grain streaks
      const gv = v * (0.8 + r() * 0.3);
      dk.g.fillStyle = `rgba(${gv},${gv * 0.85},${gv * 0.7},0.5)`;
      dk.g.fillRect(r() * S, y0 + r() * h, 20 + r() * 80, 1);
    }
    dk.g.fillStyle = 'rgba(30,25,20,0.9)'; dk.g.fillRect(0, y0, S, 2);
    db.g.fillStyle = '#9a9a9a'; db.g.fillRect(0, y0, S, h);
    db.g.fillStyle = '#202020'; db.g.fillRect(0, y0, S, 2);
    const cut = r() * S; // butt joint
    dk.g.fillStyle = 'rgba(30,25,20,0.8)'; dk.g.fillRect(cut, y0, 2, h);
    db.g.fillStyle = '#202020'; db.g.fillRect(cut, y0, 2, h);
  }
  cached = {
    stone: tex(st.c, true), stoneBump: tex(sb.c, false), ashlar: tex(as.c, true),
    plaster: tex(pl.c, true), deck: tex(dk.c, true), deckBump: tex(db.c, false),
  };
  return cached;
}

// ---------- materials ----------
export function stoneMat(color: THREE.ColorRepresentation, blocks = false, rough = 0.82): THREE.MeshStandardMaterial {
  const t = textures();
  return new THREE.MeshStandardMaterial({ color, map: blocks ? t.ashlar : t.stone, bumpMap: t.stoneBump, bumpScale: 0.6, roughness: rough, metalness: 0 });
}
export function plasterMat(color: THREE.ColorRepresentation): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({ color, map: textures().plaster, roughness: 0.9, metalness: 0 });
}
export function paintMat(color: THREE.ColorRepresentation, rough = 0.45, metal = 0.2): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal });
}

// ---------- batching ----------
const _v = new THREE.Vector3(), _n = new THREE.Vector3();

/** World-space UV for vertex i: the plane the normal faces most (top: x/z, east-west: z/y, north-south: x/y). */
function projectUV(uv: Float32Array, i: number, x: number, y: number, z: number, nx: number, ny: number, nz: number, s: number) {
  const ax = Math.abs(nx), ay = Math.abs(ny), az = Math.abs(nz);
  let u: number, v: number;
  if (ay >= ax && ay >= az) { u = x; v = z; } else if (ax >= az) { u = z; v = y; } else { u = x; v = y; }
  uv[i * 2] = u / s; uv[i * 2 + 1] = v / s;
}

/** A unit BoxGeometry, non-indexed (Batch.box scales, turns and moves its 36 vertices). */
let BOX: { pos: Float32Array; nor: Float32Array; uv: Float32Array } | null = null;
function boxTemplate() {
  if (!BOX) {
    const g = new THREE.BoxGeometry(1, 1, 1).toNonIndexed();
    BOX = { pos: g.attributes.position.array as Float32Array, nor: g.attributes.normal.array as Float32Array, uv: g.attributes.uv.array as Float32Array };
  }
  return BOX;
}

/** Collects geometry per material and merges it; UVs are re-projected in world space (1 texture tile per `uvScale` m). */
export class Batch {
  private parts = new Map<THREE.Material, THREE.BufferGeometry[]>();
  private uvScale = new Map<THREE.Material, number>();
  private keepUV = new Set<THREE.Material>();

  /** Tile size in metres for a material's world-space UVs (default 1.2); `keep` = keep the geometry's own UVs. */
  setUV(mat: THREE.Material, scale: number, keep = false) { this.uvScale.set(mat, scale); if (keep) this.keepUV.add(mat); }

  add(mat: THREE.Material, geo: THREE.BufferGeometry, m?: THREE.Matrix4): this {
    let g = geo.index ? geo.toNonIndexed() : geo.clone();
    if (m) g.applyMatrix4(m);
    for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal' && k !== 'uv') g.deleteAttribute(k);
    if (!g.attributes.normal) g.computeVertexNormals();
    if (!this.keepUV.has(mat) || !g.attributes.uv) {
      const pos = g.attributes.position, nor = g.attributes.normal;
      const uv = new Float32Array(pos.count * 2);
      for (let i = 0; i < pos.count; i++) {
        _v.fromBufferAttribute(pos, i); _n.fromBufferAttribute(nor, i);
        projectUV(uv, i, _v.x, _v.y, _v.z, _n.x, _n.y, _n.z, this.uvScale.get(mat) ?? 1.2);
      }
      g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    }
    this.push(mat, g);
    return this;
  }

  private push(mat: THREE.Material, g: THREE.BufferGeometry) {
    let list = this.parts.get(mat);
    if (!list) this.parts.set(mat, (list = []));
    list.push(g);
  }

  /** The same triangles, normals and UVs as add(mat, new BoxGeometry(w, h, d), trs(x, y + h / 2, z, rotY)), written
   *  straight into arrays (perf 7 Dec: building ~100k boxes that way, through BoxGeometry, toNonIndexed and
   *  applyMatrix4, was ~4 s of one long freeze of the loading screen). */
  box(mat: THREE.Material, w: number, h: number, d: number, x: number, y: number, z: number, rotY = 0): this {
    const T = boxTemplate(), n = T.pos.length / 3;
    const c = Math.cos(rotY), s = Math.sin(rotY);
    // Positions with three.js's own arithmetic, step for step (BoxGeometry's float32 corners, then the trs() matrix
    // as Quaternion.setFromEuler + Matrix4.compose build it, then Vector3.applyMatrix4), so every vertex is
    // bit-identical: walls that share a plane with another (a partition's end against a wall) are drawn by whichever
    // wins the depth test, and a last-bit difference flipped that in places (a yellow strip in Montepio's lobby).
    const qy = Math.sin(rotY / 2), qw = Math.cos(rotY / 2), y2 = qy + qy, yy = qy * y2, wy = qw * y2;
    const e0 = 1 - yy, e2 = 0 - wy, e8 = 0 + wy, e10 = 1 - yy, e13 = y + h / 2;
    const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const px = Math.fround(T.pos[i * 3] * w), py = Math.fround(T.pos[i * 3 + 1] * h), pz = Math.fround(T.pos[i * 3 + 2] * d);
      pos[i * 3] = e0 * px + e8 * pz + x; pos[i * 3 + 1] = py + e13; pos[i * 3 + 2] = e2 * px + e10 * pz + z;
      // (as BoxGeometry: a face's normal points along its axis times the sign of that size, so a box given a negative
      // width / height / depth (mirrored frames) keeps BoxGeometry's normals; a zero size gives -1)
      const tx = T.nor[i * 3], ty = T.nor[i * 3 + 1], tz = T.nor[i * 3 + 2];
      const nx = tx === 0 ? 0 : tx * w > 0 ? 1 : -1, ny = ty === 0 ? 0 : ty * h > 0 ? 1 : -1, nz = tz === 0 ? 0 : tz * d > 0 ? 1 : -1;
      nor[i * 3] = c * nx + s * nz; nor[i * 3 + 1] = ny; nor[i * 3 + 2] = -s * nx + c * nz;
    }
    let uv: Float32Array;
    if (this.keepUV.has(mat)) uv = T.uv.slice();
    else {
      uv = new Float32Array(n * 2);
      const sc = this.uvScale.get(mat) ?? 1.2;
      for (let i = 0; i < n; i++) projectUV(uv, i, pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2], nor[i * 3], nor[i * 3 + 1], nor[i * 3 + 2], sc);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    this.push(mat, g);
    return this;
  }

  cyl(mat: THREE.Material, rTop: number, rBot: number, h: number, x: number, y: number, z: number, seg = 16, rotY = 0): this {
    return this.add(mat, new THREE.CylinderGeometry(rTop, rBot, h, seg), trs(x, y + h / 2, z, rotY));
  }

  build(name: string, shadows = true): THREE.Group {
    const grp = new THREE.Group();
    grp.name = name;
    for (const [mat, list] of this.parts) {
      const geo = mergeGeometries(list, false);
      if (!geo) continue;
      geo.computeBoundingSphere();
      const mesh = new THREE.Mesh(geo, mat);
      mesh.castShadow = shadows; mesh.receiveShadow = true;
      grp.add(mesh);
    }
    return grp;
  }
}

export function trs(x: number, y: number, z: number, rotY = 0, sx = 1, sy = 1, sz = 1, rotX = 0, rotZ = 0): THREE.Matrix4 {
  return new THREE.Matrix4().compose(
    new THREE.Vector3(x, y, z),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(rotX, rotY, rotZ, 'YXZ')),
    new THREE.Vector3(sx, sy, sz),
  );
}

/** Lathe from a (radius, height) profile, bottom to top. */
export function lathe(profile: [number, number][], seg = 32): THREE.BufferGeometry {
  return new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), seg);
}

/** A straight prism between two points (thin rails, chains, rigging) with a square section. */
export function beam(a: THREE.Vector3, b: THREE.Vector3, w: number, h = w): THREE.BufferGeometry {
  const len = a.distanceTo(b);
  const g = new THREE.BoxGeometry(w, h, len);
  const vertical = Math.abs(b.y - a.y) > len * 0.98;
  const m = new THREE.Matrix4().lookAt(a, b, vertical ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0));
  m.setPosition(a.clone().add(b).multiplyScalar(0.5));
  g.applyMatrix4(m);
  return g;
}

/** Extruded footprint (x/z ring) between y0 and y1. */
export function prism(pts: number[], y0: number, y1: number): THREE.BufferGeometry {
  const s = new THREE.Shape();
  s.moveTo(pts[0], -pts[1]);
  for (let i = 2; i < pts.length; i += 2) s.lineTo(pts[i], -pts[i + 1]);
  const g = new THREE.ExtrudeGeometry(s, { depth: y1 - y0, bevelEnabled: false });
  g.rotateX(-Math.PI / 2);
  g.translate(0, y0, 0);
  return g;
}

// ---------- roofs ----------
let tileTex: THREE.Texture | null = null;
/** Terracotta "telha" roof: courses every 0.33 m along v, wavy channels along u (tile = 2 m). */
export function tileMat(color: THREE.ColorRepresentation = '#c4673f'): THREE.MeshStandardMaterial {
  if (!tileTex) {
    const S = 256, { c, g } = canvas(S);
    const r = rng(21);
    g.fillStyle = '#d8d8d8'; g.fillRect(0, 0, S, S);
    const rows = 6, cols = 12;
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      const x = (i * S) / cols, y = (j * S) / rows, w = S / cols, h = S / rows;
      const v = 175 + r() * 70;
      const grd = g.createLinearGradient(x, 0, x + w, 0);
      grd.addColorStop(0, `rgb(${v * 0.62},${v * 0.62},${v * 0.62})`);
      grd.addColorStop(0.5, `rgb(${v},${v},${v})`);
      grd.addColorStop(1, `rgb(${v * 0.55},${v * 0.55},${v * 0.55})`);
      g.fillStyle = grd; g.fillRect(x, y, w, h);
      g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(x, y + h - 3, w, 3);
    }
    tileTex = tex(c, true);
  }
  return new THREE.MeshStandardMaterial({ color, map: tileTex, roughness: 0.85, metalness: 0 });
}

/** Hipped roof over a w (x) by d (z) rectangle centred on the origin, eaves at y=0, ridge at y=h, with overhang. */
export function hipRoof(w: number, d: number, h: number, over = 0.35): THREE.BufferGeometry {
  const W = w / 2 + over, D = d / 2 + over;
  const rr = Math.max(0, W - D); // ridge half-length
  const H = h * (D / (d / 2)) ; // keep the pitch with the overhang
  const a = [-W, 0, -D], b = [W, 0, -D], c = [W, 0, D], e = [-W, 0, D];
  const r0 = [-rr, H, 0], r1 = [rr, H, 0];
  const tris = [
    ...a, ...r0, ...b, ...b, ...r0, ...r1, // north
    ...c, ...r1, ...e, ...e, ...r1, ...r0, // south
    ...b, ...r1, ...c, // east
    ...e, ...r0, ...a, // west
  ];
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(tris, 3));
  g.computeVertexNormals();
  g.translate(0, -(H - h) * 0, 0);
  return g;
}

/** Gabled roof: ridge along x, eaves at y=0, ridge at y=h, with gable ends closed. */
export function gableRoof(w: number, d: number, h: number, over = 0.3): THREE.BufferGeometry {
  const W = w / 2 + over, D = d / 2 + over;
  const t = [
    -W, 0, -D, -W, h, 0, W, 0, -D, W, 0, -D, -W, h, 0, W, h, 0,
    W, 0, D, W, h, 0, -W, 0, D, -W, 0, D, W, h, 0, -W, h, 0,
  ];
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(t, 3));
  g.computeVertexNormals();
  return g;
}
