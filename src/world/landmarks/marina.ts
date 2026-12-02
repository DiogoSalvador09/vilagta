// Porto de Recreio do Guadiana: floating pontoons where OSM + the 2023 ortho put them, and the boats moored
// along them, one per hull detected in the 30 cm photo (tools/landmark-marina.mjs): position, heading (bow =
// narrow end), length, beam and deck/cover colours all come from the photo. Plus the VRSA-Ayamonte ferry
// docked at its floating terminal. Boats are instanced (a handful of draw calls) and bob on the swell.
import * as THREE from 'three';
import type { Terrain } from '../ground';
import { WATER_LEVEL } from '../ground';
import type { Physics } from '../../sim/physics';
import { hash01 } from '../data';
import { nightUniforms } from '../lighting';
import { Batch, beam, paintMat, plasterMat, prism, stoneMat, textures, trs } from './kit';
import { BOATS, PONTOON_AREAS, PONTOON_LINES } from './marinaData';

const DECK_Y = WATER_LEVEL + 0.35; // floating pontoon deck top
const FIXED_Y = 0.12; // fixed pier deck top (quay level)

export interface Marina { group: THREE.Group; update(t: number): void }

export function buildMarina(terrain: Terrain, phys: Physics): Marina {
  const group = new THREE.Group();
  group.name = 'marina';
  group.add(buildPontoons(terrain, phys));
  const boats = buildBoats();
  group.add(boats.group);
  const ferry = buildFerry();
  group.add(ferry.group);
  return {
    group,
    update(t) { boats.update(t); ferry.update(t); },
  };
}

// ---------------------------------------------------------------- pontoons
function buildPontoons(terrain: Terrain, phys: Physics): THREE.Group {
  const b = new Batch();
  const t = textures();
  const deck = new THREE.MeshStandardMaterial({ color: '#a89c8c', map: t.deck, bumpMap: t.deckBump, bumpScale: 0.8, roughness: 0.88 });
  const float = stoneMat('#8f9090', false, 0.95);
  const fender = paintMat('#2b2a28', 0.8, 0);
  const steel = paintMat('#a7abad', 0.35, 0.8);
  const white = paintMat('#eeeeea', 0.5, 0.05);
  const lampMat = new THREE.MeshStandardMaterial({ color: '#fff4d8', emissive: '#ffd9a0', emissiveIntensity: 0.1, roughness: 0.3 });
  b.setUV(deck, 2.1); b.setUV(float, 1.5);
  const R = phys.R;
  const lamps: THREE.Vector3[] = [];

  const segment = (ax: number, az: number, bx: number, bz: number, w: number, top: number, floating: boolean, finger: boolean) => {
    const len = Math.hypot(bx - ax, bz - az);
    if (len < 0.2) return;
    const ang = Math.atan2(bz - az, bx - ax);
    const cx = (ax + bx) / 2, cz = (az + bz) / 2, ry = -ang;
    const ux = (bx - ax) / len, uz = (bz - az) / len, nx = -uz, nz = ux;
    // Deck planks run across the pontoon: rotate the geometry so its local x is along the segment.
    b.add(deck, new THREE.BoxGeometry(len, 0.1, w), trs(cx, top - 0.05, cz, ry));
    if (floating) {
      b.add(float, new THREE.BoxGeometry(len, 0.5, w - 0.12), trs(cx, top - 0.35, cz, ry));
      for (const s of [-1, 1]) b.add(fender, new THREE.BoxGeometry(len, 0.18, 0.1), trs(cx + nx * s * (w / 2 + 0.03), top - 0.12, cz + nz * s * (w / 2 + 0.03), ry));
    } else {
      // Fixed pier on piles.
      b.add(float, new THREE.BoxGeometry(len, 0.35, w), trs(cx, top - 0.27, cz, ry));
      for (let d = 0.4; d < len; d += 3) for (const s of [-1, 1]) b.cyl(float, 0.16, 0.16, 3.4, ax + ux * d + nx * s * (w / 2 - 0.25), top - 3.6, az + uz * d + nz * s * (w / 2 - 0.25), 8);
    }
    // Cleats and service pedestals (water + power, with a small lamp) along the fingers.
    if (finger) {
      for (let d = 1.6; d < len - 0.5; d += 3.3) for (const s of [-1, 1]) {
        const x = ax + ux * d + nx * s * (w / 2 - 0.12), z = az + uz * d + nz * s * (w / 2 - 0.12);
        b.add(steel, new THREE.BoxGeometry(0.32, 0.06, 0.06), trs(x, top + 0.07, z, ry));
        b.box(steel, 0.06, 0.06, 0.06, x, top, z, ry);
      }
      for (let d = 6; d < len - 2; d += 11) {
        const x = ax + ux * d, z = az + uz * d;
        b.box(white, 0.28, 0.95, 0.28, x, top, z, ry);
        b.box(steel, 0.32, 0.06, 0.32, x, top + 0.95, z, ry);
        b.box(lampMat, 0.2, 0.12, 0.2, x, top + 1.01, z, ry);
        lamps.push(new THREE.Vector3(x, top + 1.07, z));
      }
    }
    phys.world.createCollider(R.ColliderDesc.cuboid(len / 2, 0.3, w / 2).setTranslation(cx, top - 0.3, cz)
      .setRotation(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), ry)));
  };

  for (const L of PONTOON_LINES) {
    const p = L.pts;
    const top = L.floating ? DECK_Y : FIXED_Y;
    for (let i = 0; i < p.length - 2; i += 2) segment(p[i], p[i + 1], p[i + 2], p[i + 3], L.w, top, L.floating, L.floating && L.w < 2.2);
  }
  // The main spine reaches the north quay: a hinged gangway down from the promenade.
  {
    const p = PONTOON_LINES[0].pts;
    const len = Math.hypot(p[2] - p[0], p[3] - p[1]);
    const ux = (p[2] - p[0]) / len, uz = (p[3] - p[1]) / len;
    const a = new THREE.Vector3(p[0] - ux * 1.5, 0.15, p[1] - uz * 1.5), c = new THREE.Vector3(p[0] + ux * 6, DECK_Y + 0.03, p[1] + uz * 6);
    b.add(steel, beam(a, c, 1.6, 0.08));
    for (const s of [-1, 1]) {
      const o = new THREE.Vector3(-uz * s * 0.8, 0, ux * s * 0.8);
      b.add(steel, beam(a.clone().add(o).setY(a.y + 1.0), c.clone().add(o).setY(c.y + 1.0), 0.05));
      for (let k = 0; k <= 4; k++) { const q = a.clone().lerp(c, k / 4).add(o); b.add(steel, beam(q, q.clone().setY(q.y + 1.0), 0.04)); }
    }
  }
  // Area pontoons (breakwater pontoon, south basin, ferry platform) and fixed piers.
  for (const A of PONTOON_AREAS) {
    const top = A.floating ? DECK_Y : FIXED_Y;
    b.add(deck, prism(A.pts, top - 0.1, top));
    b.add(float, prism(A.pts, A.floating ? top - 0.75 : top - 0.45, top - 0.1));
    let cx = 0, cz = 0;
    const n = A.pts.length / 2;
    for (let i = 0; i < A.pts.length; i += 2) { cx += A.pts[i]; cz += A.pts[i + 1]; }
    cx /= n; cz /= n;
    // Collider: per-edge-pair cuboids are overkill; a trimesh slab of the outline.
    const verts: number[] = [];
    const idx: number[] = [];
    for (let i = 0; i < n; i++) verts.push(A.pts[i * 2], top, A.pts[i * 2 + 1]);
    verts.push(cx, top, cz);
    for (let i = 0; i < n; i++) idx.push(n, i, (i + 1) % n);
    phys.addStaticMesh(new Float32Array(verts), new Uint32Array(idx));
    // Railings along the long edges of fixed piers (ferry gangway).
    if (!A.floating) {
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n;
        const ax = A.pts[i * 2], az = A.pts[i * 2 + 1], bx = A.pts[j * 2], bz = A.pts[j * 2 + 1];
        const len = Math.hypot(bx - ax, bz - az);
        if (len < 6) continue;
        const a = new THREE.Vector3(ax, top + 1.05, az), c = new THREE.Vector3(bx, top + 1.05, bz);
        const inx = (cx - (ax + bx) / 2), inz = (cz - (az + bz) / 2), il = Math.hypot(inx, inz);
        const o = new THREE.Vector3((inx / il) * 0.12, 0, (inz / il) * 0.12);
        a.add(o); c.add(o);
        b.add(steel, beam(a, c, 0.05));
        b.add(steel, beam(a.clone().setY(top + 0.55), c.clone().setY(top + 0.55), 0.035));
        for (let k = 0; k <= Math.ceil(len / 1.5); k++) { const q = a.clone().lerp(c, k / Math.ceil(len / 1.5)); b.add(steel, beam(q.clone().setY(top), q, 0.045)); }
      }
    }
    if (A.ferry) {
      // Waiting shelter on the ferry platform: steel posts, a white canopy, benches.
      const ang = Math.atan2(A.pts[3] - A.pts[1], A.pts[2] - A.pts[0]);
      for (const [dx, dz] of [[-2.4, -1.6], [2.4, -1.6], [-2.4, 1.6], [2.4, 1.6]]) {
        const x = cx + dx * Math.cos(ang) - dz * Math.sin(ang), z = cz + dx * Math.sin(ang) + dz * Math.cos(ang);
        b.cyl(steel, 0.07, 0.07, 2.6, x, top, z, 8);
      }
      b.add(white, new THREE.BoxGeometry(6.0, 0.18, 4.4), trs(cx, top + 2.65, cz, -ang + Math.PI / 2));
      b.add(paintMat('#2f5f8a', 0.6, 0.1), new THREE.BoxGeometry(5.0, 0.45, 0.5), trs(cx, top, cz, -ang + Math.PI / 2));
    }
  }
  const grp = b.build('pontoons');
  // Pedestal lamps: one instanced glow sprite-mesh per lamp head, brightened at night in update via the material.
  void terrain;
  lampMat.onBeforeCompile = (s) => {
    s.uniforms.uNight = nightUniforms.uNight;
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uNight;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance *= 1.0 + uNight * 60.0;');
  };
  return grp;
}

// ---------------------------------------------------------------- boats
interface BoatParts { hull: THREE.BufferGeometry; white: THREE.BufferGeometry; glass: THREE.BufferGeometry; canvas: THREE.BufferGeometry; metal?: THREE.BufferGeometry }

// Unit boat: x = -0.5 (stern) .. 0.5 (bow), z = beam -0.5..0.5, y in units of length (waterline at 0).
const halfBeam = (s: number) => (s < 0.5 ? 0.5 * (0.86 + 0.14 * (s / 0.5)) : 0.5 * Math.pow(Math.max(0, 1 - Math.pow((s - 0.5) / 0.5, 2.0)), 0.6));
const sheer = (s: number, base: number) => base + 0.035 * s * s;

function hullGeo(free: number): { hull: THREE.BufferGeometry; deck: THREE.BufferGeometry } {
  const ST = 18;
  const sec = (s: number) => {
    const b = Math.max(0.004, halfBeam(s)), top = sheer(s, free);
    const keel = -0.05 * (0.3 + 0.7 * Math.sin(Math.PI * Math.min(1, s * 1.1)));
    return [[-b, top], [-b * 0.98, top * 0.35], [-b * 0.8, -0.015], [-b * 0.35, keel * 0.8], [0, keel], [b * 0.35, keel * 0.8], [b * 0.8, -0.015], [b * 0.98, top * 0.35], [b, top]];
  };
  const pos: number[] = [];
  const quad = (a: number[], b: number[], c: number[], d: number[]) => pos.push(...a, ...b, ...c, ...a, ...c, ...d);
  for (let i = 0; i < ST; i++) {
    const s0 = i / ST, s1 = (i + 1) / ST;
    const x0 = s0 - 0.5, x1 = s1 - 0.5;
    const A = sec(s0), B = sec(s1);
    for (let k = 0; k < A.length - 1; k++) quad([x0, A[k][1], A[k][0]], [x0, A[k + 1][1], A[k + 1][0]], [x1, B[k + 1][1], B[k + 1][0]], [x1, B[k][1], B[k][0]]);
  }
  // Transom.
  const T = sec(0);
  for (let k = 1; k < T.length - 1; k++) pos.push(-0.5, T[0][1], T[0][0], -0.5, T[k + 1][1], T[k + 1][0], -0.5, T[k][1], T[k][0]);
  pos.push(-0.5, T[0][1], T[0][0], -0.5, T[T.length - 1][1], T[T.length - 1][0], -0.5, T[4][1], T[4][0]);
  const hull = new THREE.BufferGeometry();
  hull.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  hull.computeVertexNormals();
  // Deck: flat-ish surface between the sheer lines, inset a touch so a hull-coloured rail shows.
  const dp: number[] = [];
  for (let i = 0; i < ST; i++) {
    const s0 = i / ST, s1 = (i + 1) / ST;
    const b0 = halfBeam(s0) * 0.97, b1 = halfBeam(s1) * 0.97, y0 = sheer(s0, free) - 0.003, y1 = sheer(s1, free) - 0.003;
    const c0 = y0 + 0.006, c1 = y1 + 0.006; // camber
    const x0 = s0 - 0.5, x1 = s1 - 0.5;
    dp.push(x0, y0, -b0, x0, c0, 0, x1, c1, 0, x0, y0, -b0, x1, c1, 0, x1, y1, -b1);
    dp.push(x0, c0, 0, x0, y0, b0, x1, y1, b1, x0, c0, 0, x1, y1, b1, x1, c1, 0);
  }
  const deck = new THREE.BufferGeometry();
  deck.setAttribute('position', new THREE.Float32BufferAttribute(dp, 3));
  deck.computeVertexNormals();
  return { hull, deck };
}

const merge = (list: THREE.BufferGeometry[]) => {
  const b = new Batch();
  const m = new THREE.MeshBasicMaterial();
  b.setUV(m, 1, true);
  for (const g of list) b.add(m, g);
  const grp = b.build('tmp');
  return (grp.children[0] as THREE.Mesh).geometry;
};
const box = (w: number, h: number, d: number, x: number, y: number, z: number, taperFront = 0) => {
  const g = new THREE.BoxGeometry(w, h, d);
  if (taperFront) {
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) if (p.getX(i) > 0 && p.getY(i) > 0) p.setX(i, p.getX(i) - taperFront);
  }
  g.translate(x, y + h / 2, z);
  return g;
};

/** Side profile (x, y) extruded across the beam (z), centred. */
function profile(pts: [number, number][], width: number, y0: number): THREE.BufferGeometry {
  const g = new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y))), { depth: width, bevelEnabled: false });
  g.translate(0, y0, -width / 2);
  return g;
}

/** Thin boot-top stripe round the hull just above the waterline. */
function bootStripe(y0: number, y1: number, sheerBase = -1): THREE.BufferGeometry {
  const pos: number[] = [];
  const ST = 18;
  for (const side of [-1, 1]) for (let i = 0; i < ST; i++) {
    const s0 = i / ST, s1 = (i + 1) / ST;
    const b0 = Math.max(0.004, halfBeam(s0)) * 0.985 + 0.004, b1 = Math.max(0.004, halfBeam(s1)) * 0.985 + 0.004;
    const x0 = s0 - 0.5, x1 = s1 - 0.5;
    const o0 = sheerBase >= 0 ? sheer(s0, sheerBase) : 0, o1 = sheerBase >= 0 ? sheer(s1, sheerBase) : 0;
    const a = [x0, y0 + o0, side * b0], b = [x0, y1 + o0, side * b0], c = [x1, y1 + o1, side * b1], d = [x1, y0 + o1, side * b1];
    if (side > 0) pos.push(...a, ...b, ...c, ...a, ...c, ...d); else pos.push(...a, ...c, ...b, ...a, ...d, ...c);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}

function motorParts(): BoatParts {
  const { hull, deck } = hullGeo(0.1);
  const top = 0.105;
  // Cabin with a raked windscreen, hardtop overhanging the cockpit on two struts.
  const cabin: [number, number][] = [[-0.2, 0], [0.24, 0], [0.24, 0.012], [0.1, 0.07], [-0.2, 0.074]];
  const glassBand: [number, number][] = [[-0.17, 0.03], [0.17, 0.03], [0.108, 0.064], [-0.17, 0.068]];
  return {
    hull,
    white: merge([deck, profile(cabin, 0.6, top), box(0.3, 0.008, 0.56, -0.2, top + 0.074, 0), box(0.11, 0.018, 0.82, -0.445, top - 0.035, 0)]),
    glass: merge([profile(glassBand, 0.614, top), bootStripe(-0.012, -0.004, 0.1)]),
    canvas: merge([bootStripe(0.006, 0.02), box(0.016, 0.07, 0.014, -0.33, top + 0.004, 0.25), box(0.016, 0.07, 0.014, -0.33, top + 0.004, -0.25), box(0.14, 0.03, 0.5, -0.38, top - 0.01, 0)]),
  };
}

function sailParts(): BoatParts {
  const { hull, deck } = hullGeo(0.075);
  const top = 0.08, mx = 0.1, mh = 1.32, zs = 0.034; // mast x, mast height, z-size compensating beam scale
  const rig = (a: number[], c: number[], w = 0.0025) => beam(new THREE.Vector3(...a), new THREE.Vector3(...c), w, w * 2.8);
  return {
    hull,
    white: merge([deck, box(0.34, 0.032, 0.52, 0.0, top, 0, 0.06)]),
    glass: merge([box(0.3, 0.012, 0.53, 0.0, top + 0.012, 0, 0.05), bootStripe(-0.01, -0.003, 0.075)]),
    // Furled mainsail cover along the boom + sprayhood.
    canvas: merge([bootStripe(0.006, 0.018), box(0.36, 0.022, 0.07, mx - 0.2, top + 0.13, 0), box(0.08, 0.04, 0.42, -0.13, top + 0.03, 0)]),
    metal: merge([
      box(0.012, mh, zs, mx, top, 0), // mast
      box(0.4, 0.008, 0.02, mx - 0.2, top + 0.115, 0), // boom
      box(0.006, 0.006, 0.55, mx, top + mh * 0.55, 0), // spreaders
      rig([mx, top + mh, 0], [0.5, top + 0.035, 0]), // forestay
      rig([mx, top + mh, 0], [-0.5, top, 0]), // backstay
      rig([mx, top + mh, 0], [mx - 0.02, top + mh * 0.55, 0.27]), rig([mx - 0.02, top + mh * 0.55, 0.27], [mx - 0.03, top, 0.47]),
      rig([mx, top + mh, 0], [mx - 0.02, top + mh * 0.55, -0.27]), rig([mx - 0.02, top + mh * 0.55, -0.27], [mx - 0.03, top, -0.47]),
      box(0.02, 0.02, 0.92, -0.42, top + 0.06, 0), // pushpit rail
      box(0.02, 0.06, 0.02, -0.42, top, 0.45), box(0.02, 0.06, 0.02, -0.42, top, -0.45),
    ]),
  };
}

const HULL_PALETTE = ['#f4f3ef', '#f4f3ef', '#f1efe8', '#f4f3ef', '#f4f3ef', '#eceae2', '#1f2c45', '#24456c', '#7d2222', '#2d4a3c', '#e5dcc4', '#f4f3ef', '#f4f3ef', '#3b4f63'];
const CANVAS_PALETTE = ['#203556', '#2a4d7a', '#d8d1bf', '#8b8f93', '#1e3f5a', '#c9c1ab', '#4a6b8a'];

function buildBoats(): { group: THREE.Group; update(t: number): void } {
  const group = new THREE.Group();
  group.name = 'boats';
  const mats = {
    hull: new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.22, metalness: 0.05, envMapIntensity: 1.2 }),
    white: new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.38, metalness: 0.0 }),
    glass: new THREE.MeshStandardMaterial({ color: '#16222b', roughness: 0.08, metalness: 0.7 }),
    canvas: new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.85, metalness: 0 }),
    metal: new THREE.MeshStandardMaterial({ color: '#c9cdd0', roughness: 0.3, metalness: 0.85 }),
  };
  type Kind = 'motor' | 'sail';
  const kinds: Record<Kind, BoatParts> = { motor: motorParts(), sail: sailParts() };
  const list: { kind: Kind; x: number; z: number; h: number; len: number; beam: number; hull: THREE.Color; deck: THREE.Color; canvas: THREE.Color; ph: number }[] = [];
  const c1 = new THREE.Color(), c2 = new THREE.Color();
  BOATS.forEach(([x, z, h, len, bm, hi, lo, alongside], i) => {
    const r = hash01(i * 13 + 7), r2 = hash01(i * 31 + 5), r3 = hash01(i * 17 + 1);
    const sailP = len < 6.2 ? 0 : len > 15 ? 0.15 : alongside ? 0.3 : 0.42;
    const kind: Kind = r < sailP ? 'sail' : 'motor';
    // Deck/cabin tone from the photo (lifted toward white: the photo is shaded), canvas from the photo when it's
    // clearly coloured, else a typical navy/beige.
    c1.set(hi); c1.lerp(new THREE.Color('#ffffff'), 0.45);
    c2.set(lo);
    const hsl = { h: 0, s: 0, l: 0 }; c2.getHSL(hsl);
    const canvas = hsl.s > 0.18 && hsl.l > 0.15 ? c2.clone().multiplyScalar(1.25) : new THREE.Color(CANVAS_PALETTE[Math.floor(r2 * CANVAS_PALETTE.length)]);
    list.push({ kind, x, z, h, len, beam: Math.max(bm, len * (kind === 'sail' ? 0.3 : 0.33)), hull: new THREE.Color(HULL_PALETTE[Math.floor(r3 * HULL_PALETTE.length)]), deck: c1.clone(), canvas, ph: r * 100 });
  });

  const meshes: { kind: Kind; mesh: THREE.InstancedMesh; ids: number[] }[] = [];
  for (const kind of ['motor', 'sail'] as Kind[]) {
    const ids = list.map((b, i) => (b.kind === kind ? i : -1)).filter((i) => i >= 0);
    if (!ids.length) continue;
    const parts = kinds[kind];
    for (const part of ['hull', 'white', 'glass', 'canvas', 'metal'] as const) {
      const geo = parts[part];
      if (!geo) continue;
      const mesh = new THREE.InstancedMesh(geo, mats[part], ids.length);
      mesh.castShadow = part !== 'glass'; mesh.receiveShadow = true;
      mesh.name = `boats-${kind}-${part}`;
      ids.forEach((id, k) => {
        const b = list[id];
        if (part === 'hull') mesh.setColorAt(k, b.hull);
        else if (part === 'white') mesh.setColorAt(k, b.deck);
        else if (part === 'canvas') mesh.setColorAt(k, b.canvas);
      });
      meshes.push({ kind, mesh, ids });
      group.add(mesh);
    }
  }
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3();
  const place = (t: number) => {
    for (const { mesh, ids } of meshes) {
      ids.forEach((id, k) => {
        const b = list[id];
        const sw = Math.min(1, 6 / b.len); // small boats move more
        // Yaw to the heading, then roll about the boat's length (local x) and pitch about its beam (local z).
        q.setFromEuler(new THREE.Euler(0, -b.h, 0)).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.sin(t * 0.83 + b.ph * 1.7) * 0.03 * sw, 0, Math.sin(t * 1.1 + b.ph) * 0.012 * sw)));
        p.set(b.x, WATER_LEVEL + Math.sin(t * 1.3 + b.ph * 2.3) * 0.035 * sw, b.z);
        s.set(b.len, b.len, b.beam);
        mesh.setMatrixAt(k, m.compose(p, q, s));
      });
      mesh.instanceMatrix.needsUpdate = true;
    }
  };
  place(0);
  for (const { mesh } of meshes) mesh.computeBoundingSphere();
  let last = -1;
  return {
    group,
    update(t) {
      if (t - last < 1 / 30) return; // bobbing at 30 Hz is plenty
      last = t;
      place(t);
    },
  };
}

// ---------------------------------------------------------------- ferry
function buildFerry(): { group: THREE.Group; update(t: number): void } {
  // Docked on the east side of the VRSA terminal platform, bow north (wheelhouse end), as in the 2023 photo.
  const X = 184.2, Z = -263.7, H = Math.atan2(-19.2, -2.7);
  const b = new Batch();
  const hullM = paintMat('#22403a', 0.5, 0.15);
  const band = paintMat('#f2f1ec', 0.45, 0.05);
  const deckM = paintMat('#4f7a72', 0.8, 0.05);
  const white = plasterMat('#f1f0ea');
  const glass = new THREE.MeshStandardMaterial({ color: '#1a252c', roughness: 0.1, metalness: 0.6 });
  const rail = paintMat('#e9e9e4', 0.4, 0.4);
  const tyre = paintMat('#1b1b1b', 0.9, 0);
  const L = 21, Bm = 6.4;
  // Hull: lofted, scaled from the unit hull.
  const { hull, deck } = hullGeo(0.075);
  b.setUV(hullM, 2);
  b.add(hullM, hull, new THREE.Matrix4().makeScale(L, L * 0.85, Bm));
  b.add(deckM, deck, new THREE.Matrix4().makeScale(L, L * 0.85, Bm));
  b.add(band, new THREE.BoxGeometry(L * 0.8, 0.22, Bm + 0.06), trs(-0.8, 1.05, 0));
  // Passenger saloon (centre), wheelhouse on top toward the bow, mast with lights.
  b.box(white, 10.5, 2.2, 5.0, -1.8, 1.3, 0);
  b.box(glass, 10.6, 0.85, 5.08, -1.8, 2.25, 0);
  b.box(white, 11.0, 0.18, 5.6, -1.8, 3.5, 0);
  b.box(white, 3.2, 1.7, 3.6, 2.2, 3.68, 0);
  b.add(glass, new THREE.BoxGeometry(3.25, 0.7, 3.66), trs(2.2, 4.75, 0));
  b.box(white, 3.6, 0.15, 4.0, 2.2, 5.38, 0);
  b.cyl(rail, 0.06, 0.06, 3.0, 2.0, 5.5, 0, 6);
  for (const s of [-1, 1]) {
    // upper-deck railings
    b.add(rail, beam(new THREE.Vector3(-7, 4.6, s * 2.75), new THREE.Vector3(3.5, 4.6, s * 2.75), 0.05));
    for (let x = -7; x <= 0.3; x += 1.2) b.add(rail, beam(new THREE.Vector3(x, 3.6, s * 2.75), new THREE.Vector3(x, 4.6, s * 2.75), 0.04));
    // tyre fenders along the side
    for (let x = -8; x <= 6; x += 2.8) b.add(tyre, new THREE.TorusGeometry(0.32, 0.13, 6, 12), trs(x, 0.5, s * (Bm / 2 + 0.1)));
  }
  const grp = b.build('ferry');
  const root = new THREE.Group();
  root.add(grp);
  root.position.set(X, WATER_LEVEL, Z);
  root.rotation.y = -H;
  const ph = 1.7;
  return {
    group: root,
    update(t) {
      root.position.y = WATER_LEVEL + Math.sin(t * 0.9 + ph) * 0.03;
      grp.rotation.x = Math.sin(t * 0.7) * 0.006;
    },
  };
}
