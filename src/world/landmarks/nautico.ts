// 818 Centro Náutico, Ponta da Areia (Avenida Ville La Baule): the nautical centre's barrel-vaulted boat hangar,
// the restaurant with its roof-top esplanada, the twelve cabins on two levels (the lower row opens onto the pool
// deck, its roofs almost flush with the upper terrace behind a retaining wall), the infinity pool on the rock
// revetment and the floating jetty with its kayak landing.
// Footprints and ways are OSM (hangar 678375760, restaurant 1348052533, cabins 1348052534..546, pool 1348052529,
// pier 1414352469/70, walls 1348052531/44/50/51); heights come from the DGT 2024 LiDAR (heights.json, dtm.bin);
// everything else (the two ground levels, the pool outline and its infinity edge, every parasol, the roof-terrace
// layout, the revetment crest and toe) was measured on the DGT 2023 30 cm ortho and checked against Google 3D
// tiles views (barrel roof, arched hangar door, slit windows, corten-brown cabins with white or brown roofs).
import * as THREE from 'three';
import type { Terrain } from '../ground';
import { WATER_LEVEL } from '../ground';
import type { Physics } from '../../sim/physics';
import { nightUniforms } from '../lighting';
import { Batch, beam, paintMat, plasterMat, prism, stoneMat, textures, trs } from './kit';

type V2 = [number, number];
type V3 = [number, number, number];

const DECK_Y = -0.05;               // lower level: pool deck, restaurant, east cabin row (DTM -0.1..0)
const UP_Y = 1.85;                  // upper level: parking, west cabin row, south units (DTM 1.6..2.1)
const PONTOON_Y = WATER_LEVEL + 0.65;

// ---------------------------------------------------------------- measured layout (game metres, x east, z south)
const HANGAR: V2[] = [[416.4, 1422], [411.8, 1411], [444.8, 1397.3], [449.4, 1408.3]];
const REST: V2[] = [[469.8, 1412.4], [478.2, 1431.8], [464, 1437.4], [453.6, 1413.7], [462.4, 1410], [464.5, 1414.7]];
/** The restaurant's upper storey (north-west corner) and the plain roof over the kitchen (ortho). */
const REST_UPPER: V2[] = [[456.46, 1413.8], [462.88, 1411.1], [464.95, 1415.87], [458.53, 1418.57]];
const REST_KITCHEN: V2[] = [[464.5, 1414.7], [469.8, 1412.4], [474.0, 1422.1], [468.7, 1424.4]];
/** White parasols on the roof terrace (ortho, ~3.5 m). */
const ROOF_PARASOLS: V2[] = [[460.25, 1421.0], [462.75, 1427.25], [467.75, 1429.25], [466.0, 1424.5]];
/** Taupe parasols on the pool deck (dark discs on the ortho). */
const DECK_PARASOLS: V2[] = [[477.9, 1434.8], [474.6, 1436.7], [471.2, 1436.3], [468.4, 1437.6], [466.2, 1439.0], [464.6, 1440.7],
  [461.4, 1442.0], [462.9, 1444.5], [460.6, 1446.2], [463.6, 1446.6], [462.0, 1450.2], [465.4, 1450.9], [462.8, 1453.0], [464.4, 1457.1], [465.6, 1459.1]];
/** Pool coping (ortho; OSM 1348052529 is the same shape, looser). Edge 1 (1 -> 2) is the infinity edge over the rocks. */
const POOL: V2[] = [[475.5, 1442.3], [481.6, 1444.2], [476.1, 1463.0], [468.6, 1463.6], [469.9, 1452.0]];
/** Lower deck: from the restaurant to the south retaining wall, the revetment crest on the east, the pool notched out. */
const DECK: V2[] = [[447.7, 1429.8], [459.0, 1427.0], [478.2, 1431.8], [482.0, 1434.3], [484.4, 1436.6], [484.6, 1439.2], [481.6, 1444.2],
  [475.5, 1442.3], [469.9, 1452.0], [468.6, 1463.6], [476.1, 1463.0], [476.6, 1465.9], [455.0, 1470.3], [452.0, 1463.5], [441.4, 1439.5], [440.6, 1436.2]];
/** Retaining wall between the deck and the upper level (parking edge, behind the east row, south wall 1348052551). */
const STEP_WALL: V2[] = [[447.7, 1429.8], [440.6, 1436.2], [441.4, 1439.5], [452.0, 1463.5], [455.0, 1470.3], [476.6, 1465.9]];
/** Upper-level paving behind the retaining walls (hides the 4 m terrain grid's ramp across the step). */
const UPPER_STRIPS: { p: V2[]; top: number }[] = [
  { p: [[447.7, 1429.8], [440.6, 1436.2], [437.8, 1433.1], [444.9, 1426.7]], top: UP_Y + 0.1 },
  { p: [[440.6, 1436.2], [441.4, 1439.5], [452.0, 1463.5], [455.0, 1470.3], [449.6, 1471.0], [435.1, 1442.5], [436.5, 1437.6]], top: UP_Y },
  { p: [[455.0, 1470.3], [476.6, 1465.9], [477.4, 1470.0], [455.8, 1474.4]], top: UP_Y },
];
/** Boundary walls (OSM barrier=wall): along the avenue and between the south units. */
const WALLS: [V2, V2][] = [[[415.6, 1429.5], [422.4, 1441.8]], [[423.2, 1443.1], [448.6, 1487.8]], [[465.8, 1479.7], [476.4, 1476.0]]];
/** Rock revetment, north to south: crest (x, z, y) on the deck edge, toe (x, z, y) on the OSM coastline. */
const CREST: V3[] = [[466.0, 1408.0, 0.0], [470.0, 1411.6, -0.05], [478.3, 1431.6, -0.05], [482.0, 1434.3, -0.05], [484.4, 1436.6, -0.1],
  [484.6, 1439.2, -0.15], [481.6, 1444.2, -0.2], [476.1, 1463.0, -0.35], [476.6, 1465.9, -0.35], [477.4, 1474.0, 1.2], [479.6, 1481.0, 1.6],
  [480.2, 1491.5, 1.7], [477.0, 1499.0, 1.5], [470.0, 1503.5, 1.0]];
const TOE: V3[] = [[469.0, 1405.5, -3.7], [473.0, 1412.0, -3.7], [481.8, 1430.0, -3.7], [485.0, 1434.0, -3.7], [487.6, 1437.3, -3.7],
  [487.4, 1441.2, -3.7], [485.0, 1446.0, -3.7], [481.6, 1462.4, -3.7], [482.4, 1467.8, -3.7], [483.4, 1474.5, -3.4], [484.2, 1481.5, -2.4],
  [484.0, 1492.5, -2.0], [481.0, 1502.0, -2.0], [472.5, 1508.0, -1.8]];
/** Jetty: gangway (OSM 1414352469) down to the floating pontoon (1414352470), kayak landing beside it (ortho). */
const GANGWAY: [V2, V2] = [[465.6, 1408.7], [488.6, 1398.4]];
const PONTOON = { a: [488.8, 1395.7] as V2, b: [497.2, 1413.7] as V2, w: 3.2 };
const LANDING = { c: [486.6, 1402.6] as V2, l: 4.6, w: 3.2 };

interface Unit { p: V2[]; base: number; roof: 'deck' | 'white' }
const low = (...p: V2[]): Unit => ({ p, base: DECK_Y, roof: 'deck' });
const high = (...p: V2[]): Unit => ({ p, base: UP_Y, roof: 'white' });
/** Cabins 1348052534..538 (east row, on the deck), 539..543 (west row, upper level), 545/546 (south units). */
const UNITS: Unit[] = [
  low([450.3, 1437.9], [442.1, 1441.2], [440.7, 1437.9], [448.9, 1434.6]),
  low([453.1, 1444], [444.9, 1447.3], [443.5, 1444], [451.8, 1440.7]),
  low([455.5, 1449.9], [447.3, 1453.2], [446, 1449.9], [454.2, 1446.6]),
  low([458.2, 1455.8], [450, 1459.1], [448.6, 1455.9], [456.9, 1452.6]),
  low([460.9, 1461.8], [452.7, 1465.2], [451.4, 1461.9], [459.6, 1458.6]),
  high([448.9, 1468.4], [440.7, 1471.7], [439.3, 1468.5], [447.6, 1465.2]),
  high([445.7, 1462.9], [437.5, 1466.2], [436.2, 1463], [444.4, 1459.6]),
  high([442.8, 1457.1], [434.6, 1460.4], [433.3, 1457.2], [441.5, 1453.9]),
  high([439.5, 1451.6], [431.3, 1454.9], [430, 1451.7], [438.2, 1448.3]),
  high([436.7, 1445.9], [428.5, 1449.2], [427.2, 1446], [435.4, 1442.6]),
  high([449.8, 1483.5], [448.5, 1477.1], [456.9, 1475.3], [458.3, 1481.7]),
  high([474.2, 1475.4], [465.4, 1477.5], [463.8, 1470.7], [472.6, 1468.6]),
];

// ---------------------------------------------------------------- polygon helpers
const flat = (p: V2[]) => p.flatMap(([x, z]) => [x, z]);
const dist = (a: readonly number[], b: readonly number[]) => Math.hypot(b[0] - a[0], b[1] - a[1]);
const lerp = THREE.MathUtils.lerp;
const heading = (a: V2, b: V2) => Math.atan2(-(b[1] - a[1]), b[0] - a[0]);
function area2(p: V2[]) {
  let a = 0;
  for (let i = 0; i < p.length; i++) { const [x0, z0] = p[i], [x1, z1] = p[(i + 1) % p.length]; a += x0 * z1 - x1 * z0; }
  return a;
}
function centroid(p: V2[]): V2 {
  let x = 0, z = 0;
  for (const q of p) { x += q[0]; z += q[1]; }
  return [x / p.length, z / p.length];
}
/** Offsets every edge inward by d (or d[i] for edge i; negative = outward) and rebuilds the corners. */
function inset(p: V2[], d: number | number[]): V2[] {
  const n = p.length, s = area2(p) > 0 ? 1 : -1;
  const L = p.map((a, i) => {
    const b = p[(i + 1) % n], len = dist(a, b), ex = (b[0] - a[0]) / len, ez = (b[1] - a[1]) / len, k = typeof d === 'number' ? d : d[i];
    return { px: a[0] - ez * s * k, pz: a[1] + ex * s * k, ex, ez };
  });
  return L.map((l1, i) => {
    const l0 = L[(i + n - 1) % n], den = l0.ex * l1.ez - l0.ez * l1.ex;
    if (Math.abs(den) < 1e-6) return [l1.px, l1.pz] as V2;
    const t = ((l1.px - l0.px) * l1.ez - (l1.pz - l0.pz) * l1.ex) / den;
    return [l0.px + l0.ex * t, l0.pz + l0.ez * t] as V2;
  });
}
function inside(x: number, z: number, p: V2[]) {
  let c = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const [xi, zi] = p[i], [xj, zj] = p[j];
    if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) c = !c;
  }
  return c;
}
function near(x: number, z: number, p: V2[], d: number) {
  if (inside(x, z, p)) return true;
  for (let i = 0; i < p.length; i++) {
    const a = p[i], b = p[(i + 1) % p.length], ux = b[0] - a[0], uz = b[1] - a[1];
    const t = THREE.MathUtils.clamp(((x - a[0]) * ux + (z - a[1]) * uz) / (ux * ux + uz * uz), 0, 1);
    if (Math.hypot(x - a[0] - ux * t, z - a[1] - uz * t) < d) return true;
  }
  return false;
}
interface Edge { a: V2; len: number; ux: number; uz: number; nx: number; nz: number; rot: number }
/** Edge i of a ring, with its outward normal. */
function edge(p: V2[], i: number): Edge {
  const a = p[i], b = p[(i + 1) % p.length], len = dist(a, b), ux = (b[0] - a[0]) / len, uz = (b[1] - a[1]) / len, s = area2(p) > 0 ? 1 : -1;
  return { a, len, ux, uz, nx: uz * s, nz: -ux * s, rot: Math.atan2(-uz, ux) };
}

/** A local frame: origin (cx, cz), turned `rot` about y (local +x = heading), y stays absolute. */
function frame(cx: number, cz: number, rot: number) {
  const base = trs(cx, 0, cz, rot), c = Math.cos(rot), s = Math.sin(rot);
  return {
    rot,
    m: (x: number, y: number, z: number, ry = 0, sx = 1, sy = 1, sz = 1, rx = 0, rz = 0) => base.clone().multiply(trs(x, y, z, ry, sx, sy, sz, rx, rz)),
    w: (x: number, z: number): V2 => [cx + x * c + z * s, cz - x * s + z * c],
  };
}
type Frame = ReturnType<typeof frame>;
/** Box in a local frame, `y0` = its bottom. */
const lbox = (b: Batch, mat: THREE.Material, F: Frame, w: number, h: number, d: number, x: number, y0: number, z: number, ry = 0) =>
  b.add(mat, new THREE.BoxGeometry(w, h, d), F.m(x, y0 + h / 2, z, ry));
/** Box laid along a ring edge from t0 to t1 (metres from its start), centred `off` metres outward. */
function ebox(b: Batch, mat: THREE.Material, e: Edge, t0: number, t1: number, y0: number, h: number, off: number, depth: number) {
  const t = (t0 + t1) / 2;
  b.add(mat, new THREE.BoxGeometry(t1 - t0, h, depth), trs(e.a[0] + e.ux * t + e.nx * off, y0 + h / 2, e.a[1] + e.uz * t + e.nz * off, e.rot));
}
/** Glass wall with mullions every ~pitch, sill and head. */
function glazing(b: Batch, glass: THREE.Material, fr: THREE.Material, e: Edge, t0: number, t1: number, y0: number, y1: number, pitch: number) {
  ebox(b, glass, e, t0, t1, y0, y1 - y0, 0.03, 0.04);
  const n = Math.max(1, Math.round((t1 - t0) / pitch));
  for (let k = 0; k <= n; k++) { const t = t0 + ((t1 - t0) * k) / n; ebox(b, fr, e, t - 0.04, t + 0.04, y0, y1 - y0, 0.05, 0.08); }
  ebox(b, fr, e, t0 - 0.04, t1 + 0.04, y0 - 0.06, 0.08, 0.05, 0.1);
  ebox(b, fr, e, t0 - 0.04, t1 + 0.04, y1 - 0.02, 0.08, 0.05, 0.1);
}

// ---------------------------------------------------------------- colliders
class Solids {
  constructor(private phys: Physics) {}
  box(hx: number, hy: number, hz: number, x: number, y: number, z: number, rotY: number) {
    const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), rotY);
    this.phys.world.createCollider(this.phys.R.ColliderDesc.cuboid(hx, hy, hz).setTranslation(x, y, z).setRotation({ x: q.x, y: q.y, z: q.z, w: q.w }));
  }
  mesh(g: THREE.BufferGeometry) {
    const geo = g.index ? g.toNonIndexed() : g;
    const pos = geo.attributes.position.array as Float32Array;
    this.phys.addStaticMesh(new Float32Array(pos), Uint32Array.from({ length: pos.length / 3 }, (_, i) => i));
  }
}

// ---------------------------------------------------------------- textures + materials
function rng(seed: number) {
  let s = seed >>> 0;
  return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
}
function canvasTex(size: number, draw: (g: CanvasRenderingContext2D, S: number) => void): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  draw(c.getContext('2d')!, size);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}
let texCache: { paver: THREE.Texture; clad: THREE.Texture; corr: THREE.Texture } | null = null;
function nauticoTextures() {
  if (texCache) return texCache;
  const r = rng(818);
  // Pool-deck pavers: 1.0 x 0.5 m light limestone slabs in running bond (tile = 2 m).
  const paver = canvasTex(256, (g, S) => {
    const m = S / 2, shade = [219, 210, 224, 206, 215, 222, 209, 216];
    g.fillStyle = '#aaa395'; g.fillRect(0, 0, S, S);
    for (let row = 0; row < 4; row++) for (let k = -1; k < 3; k++) {
      const v = shade[(row * 2 + (((k % 2) + 2) % 2)) % 8];
      g.fillStyle = `rgb(${v},${v - 5},${v - 14})`;
      g.fillRect((k + (row % 2) * 0.5) * m + 1, (row * m) / 2 + 1, m - 2, m / 2 - 2);
    }
    for (let i = 0; i < 2600; i++) { const v = 150 + r() * 100; g.fillStyle = `rgba(${v},${v - 6},${v - 16},0.16)`; g.fillRect(r() * S, r() * S, 1.5, 1.5); }
  });
  // Cabin cladding: vertical corten-brown boards, 0.12 m wide (tile = 2.4 m).
  const clad = canvasTex(256, (g, S) => {
    const n = 20, w = S / n;
    for (let i = 0; i < n; i++) {
      const v = 0.85 + r() * 0.3;
      g.fillStyle = `rgb(${Math.round(124 * v)},${Math.round(76 * v)},${Math.round(51 * v)})`;
      g.fillRect(i * w, 0, w, S);
      for (let k = 0; k < 30; k++) {
        const q = 0.72 + r() * 0.55;
        g.fillStyle = `rgba(${Math.round(112 * q)},${Math.round(63 * q)},${Math.round(40 * q)},0.35)`;
        g.fillRect(i * w + r() * w, r() * S, 1, 10 + r() * 60);
      }
      g.fillStyle = 'rgba(28,16,10,0.85)'; g.fillRect(i * w, 0, 1.3, S);
    }
  });
  // Fibre-cement corrugated sheet: 6 waves per metre along the vault, weather streaks down the slope.
  const corr = canvasTex(128, (g, S) => {
    for (let x = 0; x < S; x++) { const v = Math.round(205 + 38 * Math.sin((x / S) * Math.PI * 12)); g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(x, 0, 1, S); }
    for (let i = 0; i < 70; i++) { g.fillStyle = `rgba(92,86,76,${0.04 + r() * 0.08})`; g.fillRect(r() * S, r() * S, 1 + r() * 2, 20 + r() * 90); }
  });
  texCache = { paver, clad, corr };
  return texCache;
}

function materials() {
  const tx = nauticoTextures(), kt = textures();
  return {
    white: plasterMat('#f2f0e9'),
    slab: paintMat('#ebe7de', 0.75, 0),
    concrete: stoneMat('#b7b1a5', false, 0.9),
    wet: stoneMat('#8e897f', false, 0.92),
    coping: stoneMat('#ebe7dc', false, 0.7),
    paver: new THREE.MeshStandardMaterial({ map: tx.paver, roughness: 0.86 }),
    deck: new THREE.MeshStandardMaterial({ color: '#b39878', map: kt.deck, bumpMap: kt.deckBump, bumpScale: 0.8, roughness: 0.85 }),
    clad: new THREE.MeshStandardMaterial({ map: tx.clad, roughness: 0.78, metalness: 0.12 }),
    roof: new THREE.MeshStandardMaterial({ color: '#ebe6da', map: tx.corr, bumpMap: tx.corr, bumpScale: 1.5, roughness: 0.86 }),
    under: paintMat('#7f7c76', 0.9, 0),
    inside: new THREE.MeshStandardMaterial({ color: '#2a2a28', roughness: 0.95, side: THREE.BackSide }),
    glass: new THREE.MeshStandardMaterial({ color: '#1a242b', roughness: 0.08, metalness: 0.6 }),
    litGlass: new THREE.MeshStandardMaterial({ color: '#1e2b34', roughness: 0.07, metalness: 0.65, emissive: '#ffcf8f', emissiveIntensity: 0 }),
    frame: paintMat('#2c2e30', 0.5, 0.4),
    steel: paintMat('#aab0b3', 0.35, 0.85),
    dark: paintMat('#26292b', 0.6, 0.3),
    rubber: paintMat('#1f1f1e', 0.85, 0),
    taupe: new THREE.MeshStandardMaterial({ color: '#6f6252', roughness: 0.9, side: THREE.DoubleSide }),
    canvas: new THREE.MeshStandardMaterial({ color: '#f1efe8', roughness: 0.85, side: THREE.DoubleSide }),
    plastic: paintMat('#f3f2ee', 0.55, 0),
    rattan: paintMat('#4b3a2b', 0.85, 0),
    plant: paintMat('#9a9c98', 0.6, 0.3),
    pontoon: stoneMat('#c8c5be', false, 0.92),
    bed: stoneMat('#4c4943', false, 0.95),
    balGlass: new THREE.MeshStandardMaterial({ color: '#cfe5ea', roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.28, depthWrite: false }),
  };
}
type Mats = ReturnType<typeof materials>;

// ---------------------------------------------------------------- the hangar
/** Barrel vault (outer skin + end fascias + eave edges, or the underside), local x = length, uv in metres. */
function vaultGeo(len: number, r: number, cy: number, half: number, thick: number, seg: number, under: boolean): THREE.BufferGeometry {
  const pos: number[] = [], nor: number[] = [], uv: number[] = [], idx: number[] = [];
  const quad = (p: V3[], n: V3[], u: V2[]) => {
    const k = pos.length / 3;
    for (let i = 0; i < 4; i++) { pos.push(...p[i]); nor.push(...n[i]); uv.push(...u[i]); }
    const e1 = [p[1][0] - p[0][0], p[1][1] - p[0][1], p[1][2] - p[0][2]], e2 = [p[2][0] - p[0][0], p[2][1] - p[0][1], p[2][2] - p[0][2]];
    const c = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
    if (c[0] * n[0][0] + c[1] * n[0][1] + c[2] * n[0][2] >= 0) idx.push(k, k + 1, k + 2, k, k + 2, k + 3);
    else idx.push(k, k + 2, k + 1, k, k + 3, k + 2);
  };
  const am = Math.asin(Math.min(0.999, half / r)), X0 = -len / 2, X1 = len / 2, sg = under ? -1 : 1;
  const P = (x: number, a: number, rad: number): V3 => [x, cy + rad * Math.cos(a), rad * Math.sin(a)];
  const N = (a: number): V3 => [0, sg * Math.cos(a), sg * Math.sin(a)];
  for (let i = 0; i < seg; i++) {
    const a = -am + (2 * am * i) / seg, b = -am + (2 * am * (i + 1)) / seg;
    quad([P(X0, a, r), P(X1, a, r), P(X1, b, r), P(X0, b, r)], [N(a), N(a), N(b), N(b)], [[X0, (r * a) / 4], [X1, (r * a) / 4], [X1, (r * b) / 4], [X0, (r * b) / 4]]);
    if (!under) for (const [x, s] of [[X0, -1], [X1, 1]] as const) {
      quad([P(x, a, r), P(x, b, r), P(x, b, r - thick), P(x, a, r - thick)], [[s, 0, 0], [s, 0, 0], [s, 0, 0], [s, 0, 0]], [[0, 0], [0.1, 0], [0.1, 0.1], [0, 0.1]]);
    }
  }
  if (!under) for (const a of [-am, am]) {
    const n: V3 = [0, -Math.sin(Math.abs(a)), Math.sign(a) * Math.cos(a)];
    quad([P(X0, a, r), P(X1, a, r), P(X1, a, r - thick), P(X0, a, r - thick)], [n, n, n, n], [[0, 0], [1, 0], [1, 0.1], [0, 0.1]]);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}

/** Old shipyard hangar: white walls with tall slit windows, fibre-cement barrel vault (eaves 6.5, crown 8.3 = LiDAR),
 *  the river gable open in a big arched boat door. */
function hangar(b: Batch, M: Mats, terrain: Terrain, S: Solids) {
  const [A, B, C, D] = HANGAR;
  const w0: V2 = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2], e0: V2 = [(C[0] + D[0]) / 2, (C[1] + D[1]) / 2];
  const L = dist(w0, e0), W = dist(A, B), rot = heading(w0, e0);
  const F = frame((w0[0] + e0[0]) / 2, (w0[1] + e0[1]) / 2, rot);
  const YB = -0.9, YE = 6.5, YC = 8.3, rise = YC - YE;
  const R = ((W / 2) ** 2 + rise ** 2) / (2 * rise), cy = YC - R, a0 = Math.asin(W / 2 / R);
  for (const s of [-1, 1]) lbox(b, M.white, F, L, YE - YB, 0.3, 0, YB, s * (W / 2 - 0.15));
  const gable = (door: boolean) => {
    const sh = new THREE.Shape();
    sh.moveTo(-W / 2, YB); sh.lineTo(W / 2, YB); sh.lineTo(W / 2, YE);
    sh.absarc(0, cy, R, Math.PI / 2 - a0, Math.PI / 2 + a0, false);
    sh.lineTo(-W / 2, YB);
    if (door) {
      const hw = 4.3, ys = 5.6, top = 7.2, rr = (hw * hw + (top - ys) ** 2) / (2 * (top - ys)), ccy = top - rr, a = Math.atan2(ys - ccy, hw);
      const h = new THREE.Path();
      h.moveTo(-hw, YB + 0.1); h.lineTo(hw, YB + 0.1); h.lineTo(hw, ys);
      h.absarc(0, ccy, rr, a, Math.PI - a, false);
      h.lineTo(-hw, YB + 0.1);
      sh.holes.push(h);
    }
    return new THREE.ExtrudeGeometry(sh, { depth: 0.3, bevelEnabled: false, curveSegments: 20 });
  };
  b.add(M.white, gable(true), F.m(L / 2, 0, 0, -Math.PI / 2));
  b.add(M.white, gable(false), F.m(-L / 2 + 0.3, 0, 0, -Math.PI / 2));
  b.add(M.roof, vaultGeo(L + 0.6, R, cy, W / 2 + 0.35, 0.12, 24, false), F.m(0, 0, 0));
  b.add(M.under, vaultGeo(L + 0.6, R - 0.12, cy, W / 2 + 0.35, 0, 24, true), F.m(0, 0, 0));
  // Arch trim round the boat door, slit windows with concrete sills along both long walls, the west door.
  for (const s of [-1, 1]) lbox(b, M.concrete, F, 0.12, 5.2, 0.35, L / 2 + 0.04, -0.6, s * 4.45);
  const nSlit = 7;
  for (const s of [-1, 1]) for (let k = 0; k < nSlit; k++) {
    const x = -L / 2 + ((k + 0.5) * L) / nSlit;
    lbox(b, M.glass, F, 0.55, 2.4, 0.05, x, 2.7, s * (W / 2 + 0.01));
    lbox(b, M.concrete, F, 0.8, 0.1, 0.16, x, 2.6, s * (W / 2 + 0.04));
  }
  const gw = terrain.heightAt(...F.w(-L / 2, 2));
  lbox(b, M.dark, F, 0.06, 2.3, 1.3, -L / 2 - 0.02, gw - 0.05, 2);
  // Dark interior seen through the open door.
  lbox(b, M.inside, F, L - 0.7, YE + 0.4 - YB, W - 0.7, 0, YB, 0);
  const c = F.w(0, 0);
  S.box(L / 2, (YE - YB) / 2, W / 2, c[0], (YB + YE) / 2, c[1], rot);
  S.box(L / 2, (YC - YE) / 2, W * 0.32, c[0], (YE + YC) / 2, c[1], rot);
}

// ---------------------------------------------------------------- the restaurant
function parasol(b: Batch, fabric: THREE.Material, pole: THREE.Material, x: number, y: number, z: number, r: number, h: number, seg: number) {
  b.cyl(pole, 0.035, 0.035, h, x, y, z, 6);
  const ch = r * 0.3;
  b.add(fabric, new THREE.ConeGeometry(r, ch, seg, 1, true), trs(x, y + h - ch / 2 - 0.05, z));
  b.add(pole, new THREE.SphereGeometry(0.06, 6, 4), trs(x, y + h, z));
}
/** Round table with rattan chairs round it. */
function cafeSet(b: Batch, M: Mats, x: number, y: number, z: number, n: number, a0: number) {
  b.cyl(M.plastic, 0.42, 0.42, 0.04, x, y + 0.72, z, 16);
  b.cyl(M.dark, 0.05, 0.22, 0.72, x, y, z, 8);
  for (let k = 0; k < n; k++) {
    const a = a0 + (k * Math.PI * 2) / n, F = frame(x + Math.cos(a) * 0.85, z + Math.sin(a) * 0.85, -a);
    lbox(b, M.rattan, F, 0.4, 0.4, 0.4, 0, y, 0);
    lbox(b, M.rattan, F, 0.48, 0.06, 0.48, 0, y + 0.4, 0);
    lbox(b, M.rattan, F, 0.07, 0.42, 0.48, 0.21, y + 0.46, 0);
  }
}

/** One storey glazed to the river and the deck, an upper storey (stairs + bar) and a roof-top esplanada with white
 *  parasols behind a glass balustrade; the kitchen's plain roof carries the plant. */
function restaurant(b: Batch, bt: Batch, M: Mats, S: Solids) {
  const Y0 = DECK_Y, Y1 = 3.3, Y2 = 3.58, Y3 = 3.62;
  b.add(M.white, prism(flat(REST), Y0 - 0.02, Y1));
  b.add(M.wet, prism(flat(inset(REST, -0.03)), -1.8, Y0));
  b.add(M.slab, prism(flat(inset(REST, -0.25)), Y1, Y2));
  b.add(M.paver, prism(flat(inset(REST, 0.1)), Y2, Y3));
  b.add(M.slab, prism(flat(REST_KITCHEN), Y2, 4.15));
  const kc = centroid(REST_KITCHEN), FK = frame(kc[0], kc[1], heading(REST_KITCHEN[1], REST_KITCHEN[2]));
  lbox(b, M.plant, FK, 1.7, 1.0, 1.0, -2.0, 4.15, 0.3);
  lbox(b, M.plant, FK, 1.2, 0.8, 0.9, 1.8, 4.15, -0.6);
  lbox(b, M.steel, FK, 0.35, 1.6, 0.35, 3.4, 4.15, 0.9);
  // upper storey, corten-clad like the cabins (3D imagery), with a white parapet
  b.add(M.clad, prism(flat(REST_UPPER), Y2, 6.55));
  const up = inset(REST_UPPER, -0.2);
  b.add(M.slab, prism(flat(up), 6.55, 6.8));
  for (let i = 0; i < up.length; i++) { const e = edge(up, i); ebox(b, M.white, e, -0.1, e.len + 0.1, 6.8, 0.35, -0.1, 0.2); }
  // facades: glass to the river (edge 0) and the deck (edge 1); windows and doors on the land sides
  const e0 = edge(REST, 0), e1 = edge(REST, 1), e2 = edge(REST, 2), e5 = edge(REST, 5);
  glazing(b, M.litGlass, M.frame, e0, 0.6, e0.len - 0.6, Y0 + 0.12, 2.95, 1.6);
  glazing(b, M.litGlass, M.frame, e1, 0.6, e1.len - 0.6, Y0 + 0.12, 2.95, 1.6);
  for (const t of [3.5, 8.0, 12.5]) glazing(b, M.glass, M.frame, e2, t, t + 1.5, 1.0, 2.3, 1.5);
  ebox(b, M.dark, e2, 17.5, 18.6, Y0, 2.25, 0.03, 0.05);
  ebox(b, M.dark, e5, e5.len / 2 - 0.6, e5.len / 2 + 0.6, Y0, 2.3, 0.03, 0.05);
  const u1 = edge(REST_UPPER, 1), u2 = edge(REST_UPPER, 2);
  glazing(b, M.litGlass, M.frame, u2, u2.len / 2 - 1.3, u2.len / 2 + 1.3, Y3 + 0.1, 6.0, 1.3);
  glazing(b, M.litGlass, M.frame, u1, 0.8, u1.len - 0.8, 4.9, 6.1, 1.3);
  // roof terrace: glass balustrade, parasols with tables and chairs
  const bal = (e: Edge, t0: number, t1: number) => {
    ebox(bt, M.balGlass, e, t0, t1, Y3 + 0.08, 1.0, -0.12, 0.02);
    ebox(b, M.steel, e, t0, t1, Y3 + 1.06, 0.05, -0.12, 0.07);
    ebox(b, M.dark, e, t0, t1, Y3, 0.1, -0.12, 0.12);
  };
  bal(e0, 10.9, e0.len - 0.15); bal(e1, 0.15, e1.len - 0.15); bal(e2, 0.15, 19.2);
  ROOF_PARASOLS.forEach(([x, z], i) => { parasol(b, M.canvas, M.steel, x, Y3, z, 1.75, 2.6, 16); cafeSet(b, M, x, Y3, z, 4, 0.3 + i); });
  S.mesh(prism(flat(REST), -1.8, Y3));
  S.mesh(prism(flat(REST_UPPER), Y2, 6.8));
  S.mesh(prism(flat(REST_KITCHEN), Y2, 4.15));
}

// ---------------------------------------------------------------- cabins
/** Corten-clad box (LiDAR: 2.4 m walls, 2.6-2.7 m top) glazed toward the river, with a side window; white roofs on
 *  the upper row, timber decks on the lower row's roofs. */
function cabin(b: Batch, M: Mats, u: Unit, S: Solids) {
  const p = u.p, long0 = dist(p[0], p[1]) > dist(p[1], p[2]);
  const sA: [V2, V2] = long0 ? [p[1], p[2]] : [p[0], p[1]], sB: [V2, V2] = long0 ? [p[3], p[0]] : [p[2], p[3]];
  const mA: V2 = [(sA[0][0] + sA[1][0]) / 2, (sA[0][1] + sA[1][1]) / 2], mB: V2 = [(sB[0][0] + sB[1][0]) / 2, (sB[0][1] + sB[1][1]) / 2];
  const front = mA[0] > mB[0] ? mA : mB, back = front === mA ? mB : mA;
  const len = dist(mA, mB), wid = (dist(sA[0], sA[1]) + dist(sB[0], sB[1])) / 2, y = u.base;
  const F = frame((mA[0] + mB[0]) / 2, (mA[1] + mB[1]) / 2, heading(back, front));
  lbox(b, M.concrete, F, len - 0.02, 1.6, wid - 0.02, 0, y - 1.6, 0);
  lbox(b, M.clad, F, len, 2.42, wid, 0, y, 0);
  lbox(b, M.slab, F, len + 0.36, 0.24, wid + 0.36, 0, y + 2.42, 0);
  if (u.roof === 'deck') lbox(b, M.deck, F, len - 0.1, 0.04, wid - 0.1, 0, y + 2.66, 0);
  // river end: sliding glass doors in a white frame
  const gx = len / 2;
  lbox(b, M.litGlass, F, 0.05, 2.12, wid - 0.7, gx + 0.02, y + 0.12, 0);
  lbox(b, M.slab, F, 0.1, 0.14, wid - 0.42, gx + 0.04, y + 2.24, 0);
  lbox(b, M.slab, F, 0.12, 0.12, wid - 0.42, gx + 0.04, y, 0);
  for (const s of [-1, 1]) lbox(b, M.slab, F, 0.1, 2.26, 0.14, gx + 0.04, y + 0.12, s * (wid / 2 - 0.28));
  for (const s of [-1, 1]) lbox(b, M.frame, F, 0.07, 2.12, 0.05, gx + 0.06, y + 0.12, (s * (wid - 0.7)) / 6);
  // side window toward the south, a small high window at the back, the air-con box
  lbox(b, M.litGlass, F, 2.2, 1.25, 0.05, gx - 2.0, y + 0.95, wid / 2 + 0.02);
  lbox(b, M.slab, F, 2.4, 0.08, 0.12, gx - 2.0, y + 0.87, wid / 2 + 0.05);
  if (u.roof === 'white') {
    lbox(b, M.glass, F, 0.05, 0.5, 1.4, -len / 2 - 0.02, y + 1.7, 0);
    lbox(b, M.plant, F, 0.8, 0.55, 0.3, -len / 2 + 1.3, y + 0.3, -(wid / 2 + 0.16));
  }
  const c = F.w(0, 0);
  S.box(len / 2, 2.15, wid / 2, c[0], y + 0.55, c[1], F.rot);
}

// ---------------------------------------------------------------- grounds: deck, upper strips, walls
function grounds(b: Batch, M: Mats, terrain: Terrain, S: Solids) {
  const deck = prism(flat(DECK), DECK_Y - 0.5, DECK_Y);
  b.add(M.paver, deck); S.mesh(deck);
  // concrete edge beam where the deck meets the rocks
  for (const i of [2, 3, 4, 5, 7]) {
    const a = CREST[i], c = CREST[i + 1], t = TOE[i], len = dist(a, c);
    const mx = (a[0] + c[0]) / 2, mz = (a[1] + c[1]) / 2, tx = t[0] - a[0], tz = t[1] - a[1];
    const nx = -(c[1] - a[1]) / len, nz = (c[0] - a[0]) / len, s = nx * tx + nz * tz > 0 ? 1 : -1;
    b.add(M.wet, new THREE.BoxGeometry(len + 0.2, 0.55, 0.3), trs(mx + nx * s * 0.1, DECK_Y - 0.25, mz + nz * s * 0.1, heading([a[0], a[1]], [c[0], c[1]])));
  }
  for (const st of UPPER_STRIPS) { const g = prism(flat(st.p), DECK_Y - 0.4, st.top); b.add(M.paver, g); S.mesh(g); }
  for (let i = 0; i < STEP_WALL.length - 1; i++) {
    const a = STEP_WALL[i], c = STEP_WALL[i + 1], len = dist(a, c), top = (i === 0 ? UP_Y + 0.1 : UP_Y) + 0.06, y0 = DECK_Y - 0.4;
    const mx = (a[0] + c[0]) / 2, mz = (a[1] + c[1]) / 2, rot = heading(a, c);
    b.add(M.white, new THREE.BoxGeometry(len + 0.3, top - y0, 0.3), trs(mx, (top + y0) / 2, mz, rot));
    b.add(M.coping, new THREE.BoxGeometry(len + 0.36, 0.07, 0.4), trs(mx, top + 0.035, mz, rot));
    S.box((len + 0.3) / 2, (top - y0) / 2, 0.15, mx, (top + y0) / 2, mz, rot);
  }
  for (const [a, c] of WALLS) {
    const len = dist(a, c), mx = (a[0] + c[0]) / 2, mz = (a[1] + c[1]) / 2, rot = heading(a, c);
    let lo = Infinity;
    for (let k = 0; k <= 8; k++) lo = Math.min(lo, terrain.heightAt(lerp(a[0], c[0], k / 8), lerp(a[1], c[1], k / 8)));
    const y0 = lo - 0.3, top = UP_Y + 1.05;
    b.add(M.white, new THREE.BoxGeometry(len, top - y0, 0.25), trs(mx, (top + y0) / 2, mz, rot));
    b.add(M.coping, new THREE.BoxGeometry(len + 0.06, 0.08, 0.36), trs(mx, top + 0.04, mz, rot));
    S.box(len / 2, (top - y0) / 2, 0.13, mx, (top + y0) / 2, mz, rot);
  }
}

// ---------------------------------------------------------------- the infinity pool
const POOL_GLSL = /* glsl */ `
uniform float uTime; uniform float uNight; varying vec2 vPw;
float plH(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float plN(vec2 p) { vec2 i = floor(p), f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(plH(i), plH(i + vec2(1.0, 0.0)), u.x), mix(plH(i + vec2(0.0, 1.0)), plH(i + vec2(1.0, 1.0)), u.x), u.y); }
float plWave(vec2 p) { float t = uTime * 0.55; return plN(p * 1.3 + vec2(t, t * 0.7)) + 0.5 * plN(p * 2.7 - vec2(t * 1.2, -t * 0.9)); }
// Moving caustic web on the pool floor: distance between the two nearest jittered cell centres.
float plCaustic(vec2 p) {
  vec2 i = floor(p), f = fract(p); float d1 = 8.0, d2 = 8.0;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec2 g = vec2(float(x), float(y));
    vec2 o = 0.5 + 0.42 * sin(uTime * 0.9 + 6.2831 * vec2(plH(i + g), plH(i + g + 17.31)));
    float d = length(g + o - f);
    if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d;
  }
  return 1.0 - smoothstep(0.0, 0.11, d2 - d1);
}`;

function poolMaterial(uTime: { value: number }): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ color: '#33bfcc', roughness: 0.06, metalness: 0.05 });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = uTime;
    sh.uniforms.uNight = nightUniforms.uNight;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vPw;')
      .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvPw = (modelMatrix * vec4(transformed, 1.0)).xz;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\n' + POOL_GLSL)
      .replace('#include <normal_fragment_begin>', `#include <normal_fragment_begin>
      { float h0 = plWave(vPw), hx = plWave(vPw + vec2(0.04, 0.0)), hz = plWave(vPw + vec2(0.0, 0.04));
        vec3 nW = normalize(vec3(-(hx - h0) * 1.6, 1.0, -(hz - h0) * 1.6));
        normal = normalize((viewMatrix * vec4(nW, 0.0)).xyz); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      diffuseColor.rgb *= 0.9 + 0.3 * plCaustic(vPw * 1.9 + 0.35 * vec2(plWave(vPw), plWave(vPw + 3.1)) + vec2(uTime * 0.05, 0.0)) * (1.0 - 0.7 * uNight);`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      totalEmissiveRadiance += uNight * vec3(0.02, 0.2, 0.24) * (0.8 + 0.4 * plCaustic(vPw * 1.4));`);
  };
  return m;
}

function pool(b: Batch, M: Mats, uTime: { value: number }): THREE.Mesh {
  b.add(M.concrete, prism(flat(POOL), -3.9, -0.62));
  for (const i of [0, 2, 3, 4]) { const e = edge(POOL, i); ebox(b, M.coping, e, -0.22, e.len + 0.22, -0.65, 0.65, -0.225, 0.45); }
  // infinity edge: weir at the water line, the overflow gutter, its low outer wall over the rocks
  const ew = inset(POOL, [0.45, 1.05, 0.45, 0.45, 0.45]), eo = inset(POOL, [0.45, 0.3, 0.45, 0.45, 0.45]);
  const ex = edge(POOL, 1);
  ebox(b, M.coping, ex, 0.3, ex.len - 0.3, -0.64, 0.55, -1.0, 0.12);
  ebox(b, M.coping, ex, -0.1, ex.len + 0.1, -0.62, 0.32, -0.15, 0.3);
  // stainless ladder on the west side
  const lw = edge(POOL, 3), lt = lw.len * 0.55;
  for (const s of [-0.25, 0.25]) {
    const bx = lw.a[0] + lw.ux * (lt + s), bz = lw.a[1] + lw.uz * (lt + s);
    const p0 = new THREE.Vector3(bx - lw.nx * 0.6, -1.0, bz - lw.nz * 0.6), p1 = p0.clone().setY(0.75);
    const p2 = new THREE.Vector3(bx + lw.nx * 0.3, 0.75, bz + lw.nz * 0.3), p3 = p2.clone().setY(DECK_Y);
    b.add(M.steel, beam(p0, p1, 0.045)); b.add(M.steel, beam(p1, p2, 0.045)); b.add(M.steel, beam(p2, p3, 0.045));
  }
  const water = new THREE.Shape(ew.map(([x, z]) => new THREE.Vector2(x, -z)));
  const gutter = new THREE.Shape([eo[1], eo[2], ew[2], ew[1]].map(([x, z]) => new THREE.Vector2(x, -z)));
  const g1 = new THREE.ShapeGeometry(water), g2 = new THREE.ShapeGeometry(gutter);
  g1.rotateX(-Math.PI / 2); g1.translate(0, -0.1, 0);
  g2.rotateX(-Math.PI / 2); g2.translate(0, -0.42, 0);
  const geo = new THREE.BufferGeometry();
  const merged = [g1, g2].map((g) => g.toNonIndexed());
  const n = merged.reduce((s, g) => s + g.attributes.position.count, 0), pos = new Float32Array(n * 3), nor = new Float32Array(n * 3);
  let o = 0;
  for (const g of merged) { pos.set(g.attributes.position.array as Float32Array, o * 3); nor.set(g.attributes.normal.array as Float32Array, o * 3); o += g.attributes.position.count; }
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  const mesh = new THREE.Mesh(geo, poolMaterial(uTime));
  mesh.name = 'nautico-pool';
  mesh.receiveShadow = true;
  return mesh;
}

/** Sun loungers in pairs beside each deck parasol, feet toward the pool. */
function deckFurniture(b: Batch, M: Mats) {
  const rot = -0.26;
  for (const [x, z] of DECK_PARASOLS) {
    parasol(b, M.taupe, M.steel, x, DECK_Y, z, 1.1, 2.45, 8);
    const F = frame(x, z, rot);
    for (const s of [-1, 1]) {
      const zc = s * 0.78;
      lbox(b, M.plastic, F, 1.95, 0.06, 0.66, 0.25, DECK_Y + 0.26, zc);
      for (const lx of [-0.6, 1.1]) lbox(b, M.plastic, F, 0.06, 0.26, 0.6, lx, DECK_Y, zc);
      lbox(b, M.plastic, F, 1.25, 0.07, 0.62, 0.55, DECK_Y + 0.32, zc);
      b.add(M.plastic, new THREE.BoxGeometry(0.7, 0.07, 0.62), F.m(-0.48, DECK_Y + 0.55, zc, 0, 1, 1, 1, 0, -0.65));
    }
  }
}

// ---------------------------------------------------------------- rock revetment
function rockGeometry(): THREE.BufferGeometry {
  const g = new THREE.IcosahedronGeometry(1, 1);
  const p = g.attributes.position as THREE.BufferAttribute, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const f = 0.84 + 0.2 * Math.sin(v.x * 3.1 + 1.3) * Math.sin(v.y * 2.7 + 0.4) * Math.sin(v.z * 3.3 + 2.1) + 0.07 * Math.sin(v.x * 7.0 + v.z * 5.0);
    v.multiplyScalar(f);
    v.y *= 0.72;
    p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  const uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) { uv[i * 2] = p.getX(i) * 0.6 + p.getZ(i) * 0.25; uv[i * 2 + 1] = p.getY(i) * 0.6 + p.getZ(i) * 0.3; }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return g;
}

/** Armour stones from the crest down past the toe, on a dark rock bed; both ride over the terrain where the 4 m
 *  ground grid bulges above the revetment's slope. */
function revetment(b: Batch, M: Mats, terrain: Terrain): THREE.InstancedMesh {
  const r = rng(1818);
  const items: { m: THREE.Matrix4; c: THREE.Color }[] = [];
  const dry = ['#6f6a62', '#7d776d', '#5f5a52', '#8a8173', '#6b6152', '#77736b'].map((c) => new THREE.Color(c));
  const wet = new THREE.Color('#45443e'), q = new THREE.Quaternion(), e = new THREE.Euler();
  for (let i = 0; i < CREST.length - 1; i++) {
    const c0 = CREST[i], c1 = CREST[i + 1], t0 = TOE[i], t1 = TOE[i + 1];
    const at = (s: number, t: number, drop: number): THREE.Vector3 => {
      const cx = lerp(c0[0], c1[0], s), cz = lerp(c0[1], c1[1], s), cy = lerp(c0[2], c1[2], s);
      const x = lerp(cx, lerp(t0[0], t1[0], s), t), z = lerp(cz, lerp(t0[1], t1[1], s), t), y = lerp(cy, lerp(t0[2], t1[2], s), t);
      return new THREE.Vector3(x, Math.max(y - drop, terrain.heightAt(x, z) + 0.06), z);
    };
    // rock bed under the stones: a grid over the slope, never under the terrain
    const nS = Math.max(1, Math.round(Math.max(dist(c0, c1), dist(t0, t1)) / 0.85)), nB = 6, pts: THREE.Vector3[] = [];
    const up = new THREE.Vector3().crossVectors(at(1, 0, 0).sub(at(0, 0, 0)), at(0, 1, 0).sub(at(0, 0, 0))).y > 0;
    for (let a = 0; a < nS; a++) for (let k = 0; k < nB; k++) {
      const p00 = at(a / nS, k / nB, 0.3), p10 = at((a + 1) / nS, k / nB, 0.3), p01 = at(a / nS, (k + 1) / nB, 0.3), p11 = at((a + 1) / nS, (k + 1) / nB, 0.3);
      if (up) pts.push(p00, p10, p11, p00, p11, p01); else pts.push(p00, p11, p10, p00, p01, p11);
    }
    const bed = new THREE.BufferGeometry().setFromPoints(pts);
    bed.computeVertexNormals();
    b.add(M.bed, bed);
    for (let a = 0; a < nS; a++) {
      const s = (a + 0.5 + (r() - 0.5) * 0.5) / nS;
      const nT = Math.max(2, Math.round(at(s, 0, 0).distanceTo(at(s, 1, 0)) / 0.85));
      for (let k = 0; k <= nT + 1; k++) {
        const t = Math.max(0.04, (k + (r() - 0.5) * 0.6) / nT), tc = Math.min(t, 1.2);
        const sc = (k === 0 ? 0.5 : 0.6) + r() * 0.5;
        const p = at(s + (r() - 0.5) * 0.4 / nS, tc, 0);
        const x = p.x + (r() - 0.5) * 0.3, z = p.z + (r() - 0.5) * 0.3, y = p.y - 0.12 + sc * 0.12;
        e.set((r() - 0.5) * 0.7, r() * Math.PI * 2, (r() - 0.5) * 0.7);
        q.setFromEuler(e);
        const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), q, new THREE.Vector3(sc * (0.85 + r() * 0.45), sc * (0.7 + r() * 0.35), sc * (0.85 + r() * 0.45)));
        const col = y < WATER_LEVEL + 0.7 ? wet.clone().multiplyScalar(0.85 + r() * 0.3) : dry[Math.floor(r() * dry.length)].clone().multiplyScalar(0.88 + r() * 0.24);
        items.push({ m, c: col });
      }
    }
  }
  const kt = textures();
  const mat = new THREE.MeshStandardMaterial({ map: kt.stone, bumpMap: kt.stoneBump, bumpScale: 2, roughness: 0.93, flatShading: true });
  const rocks = new THREE.InstancedMesh(rockGeometry(), mat, items.length);
  items.forEach((it, i) => { rocks.setMatrixAt(i, it.m); rocks.setColorAt(i, it.c); });
  rocks.instanceMatrix.needsUpdate = true;
  if (rocks.instanceColor) rocks.instanceColor.needsUpdate = true;
  rocks.computeBoundingSphere();
  rocks.castShadow = true; rocks.receiveShadow = true;
  rocks.name = 'nautico-revetment';
  return rocks;
}

// ---------------------------------------------------------------- the jetty
function jetty(b: Batch, M: Mats, S: Solids): THREE.InstancedMesh {
  const [g0, g1] = GANGWAY;
  const A = new THREE.Vector3(g0[0], DECK_Y + 0.05, g0[1]), Bv = new THREE.Vector3(g1[0], PONTOON_Y + 0.05, g1[1]);
  const len = A.distanceTo(Bv), dx = (g1[0] - g0[0]) / dist(g0, g1), dz = (g1[1] - g0[1]) / dist(g0, g1), nx = -dz, nz = dx;
  const deck = beam(A, Bv, 1.9, 0.08);
  b.add(M.deck, deck);
  S.mesh(deck);
  // galvanised trusses either side: chords, posts, diagonals
  const at = (t: number, side: number, h: number) => A.clone().lerp(Bv, t).add(new THREE.Vector3(nx * side * 1.0, h, nz * side * 1.0));
  const nP = Math.round(len / 1.6);
  for (const s of [-1, 1]) {
    b.add(M.steel, beam(at(0, s, 1.1), at(1, s, 1.1), 0.06));
    b.add(M.steel, beam(at(0, s, -0.12), at(1, s, -0.12), 0.12, 0.2));
    b.add(M.steel, beam(at(0, s, 0.55), at(1, s, 0.55), 0.035));
    for (let k = 0; k <= nP; k++) {
      b.add(M.steel, beam(at(k / nP, s, -0.1), at(k / nP, s, 1.1), 0.05));
      if (k < nP) b.add(M.steel, beam(at(k / nP, s, -0.1), at((k + 1) / nP, s, 1.1), 0.035));
    }
  }
  // mid support: two piles and a cross head; the shore abutment
  const pm = A.clone().lerp(Bv, 0.55);
  for (const s of [-1, 1]) b.cyl(M.steel, 0.17, 0.17, pm.y - 0.25 + 5.2, pm.x + nx * s * 1.15, -5.2, pm.z + nz * s * 1.15, 10);
  b.add(M.steel, beam(new THREE.Vector3(pm.x - nx * 1.3, pm.y - 0.3, pm.z - nz * 1.3), new THREE.Vector3(pm.x + nx * 1.3, pm.y - 0.3, pm.z + nz * 1.3), 0.2, 0.22));
  b.box(M.concrete, 2.4, 1.6, 1.2, A.x - dx * 0.3, DECK_Y - 1.6, A.z - dz * 0.3, Math.atan2(-dz, dx));
  // floating pontoon: concrete float, rubber rub-rails, cleats, two guide piles
  const pa = PONTOON.a, pb = PONTOON.b, pl = dist(pa, pb), prot = heading(pa, pb);
  const PF = frame((pa[0] + pb[0]) / 2, (pa[1] + pb[1]) / 2, prot);
  lbox(b, M.pontoon, PF, pl, 0.95, PONTOON.w, 0, PONTOON_Y - 0.95, 0);
  for (const s of [-1, 1]) lbox(b, M.rubber, PF, pl - 0.3, 0.2, 0.12, 0, PONTOON_Y - 0.42, s * (PONTOON.w / 2 + 0.06));
  for (let k = 0; k < 5; k++) for (const s of [-1, 1]) lbox(b, M.steel, PF, 0.3, 0.1, 0.08, -pl / 2 + 2 + k * ((pl - 4) / 4), PONTOON_Y, s * (PONTOON.w / 2 - 0.15));
  for (const x of [-pl / 2 + 1.2, pl / 2 - 1.2]) {
    const [px, pz] = PF.w(x, PONTOON.w / 2 + 0.45);
    b.cyl(M.steel, 0.24, 0.24, PONTOON_Y + 3.2 + 6, px, -6, pz, 12);
    b.cyl(M.dark, 0.3, 0.3, 0.12, px, PONTOON_Y + 3.2, pz, 12);
    lbox(b, M.steel, PF, 0.5, 0.15, 0.6, x, PONTOON_Y - 0.2, PONTOON.w / 2 + 0.25);
  }
  S.box(pl / 2, 0.45, PONTOON.w / 2, PF.w(0, 0)[0], PONTOON_Y - 0.45, PF.w(0, 0)[1], prot);
  // kayak landing beside it, with three sit-on-top kayaks
  const LF = frame(LANDING.c[0], LANDING.c[1], prot), ly = PONTOON_Y - 0.12;
  lbox(b, M.pontoon, LF, LANDING.l, 0.7, LANDING.w, 0, ly - 0.7, 0);
  for (const s of [-1, 1]) lbox(b, M.rubber, LF, LANDING.l - 0.2, 0.16, 0.1, 0, ly - 0.3, s * (LANDING.w / 2 + 0.05));
  S.box(LANDING.l / 2, 0.35, LANDING.w / 2, LANDING.c[0], ly - 0.35, LANDING.c[1], prot);
  const hull = new THREE.LatheGeometry([[0, -1.75], [0.17, -1.5], [0.31, -0.9], [0.37, 0], [0.33, 0.9], [0.19, 1.5], [0, 1.75]].map(([x, y]) => new THREE.Vector2(x, y)), 12);
  hull.rotateZ(Math.PI / 2);
  const kayaks = new THREE.InstancedMesh(hull, new THREE.MeshStandardMaterial({ roughness: 0.4, metalness: 0.05 }), 3);
  ['#c8302a', '#e8b81f', '#e8701f'].forEach((c, i) => {
    const [kx, kz] = LF.w(0.1 * i, (i - 1) * 0.85);
    kayaks.setMatrixAt(i, new THREE.Matrix4().compose(new THREE.Vector3(kx, ly + 0.13, kz), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), prot + (i - 1) * 0.04), new THREE.Vector3(1, 0.42, 1)));
    kayaks.setColorAt(i, new THREE.Color(c));
  });
  kayaks.castShadow = true;
  kayaks.name = 'nautico-kayaks';
  return kayaks;
}

// ---------------------------------------------------------------- terrain + entry point
/** Lowers the 4 m terrain grid under the deck and the pool (its blur smeared the 1.9 m step across the deck) and
 *  under the upper-level paving strips. Called before the terrain is meshed and handed to the physics. */
export function flattenNautico(t: Terrain) {
  const ix0 = Math.max(0, Math.floor((430 - t.box.minx) / t.step)), ix1 = Math.min(t.nx - 1, Math.ceil((490 - t.box.minx) / t.step));
  const iz0 = Math.max(0, Math.floor((1420 - t.box.minz) / t.step)), iz1 = Math.min(t.nz - 1, Math.ceil((1478 - t.box.minz) / t.step));
  for (let iz = iz0; iz <= iz1; iz++) for (let ix = ix0; ix <= ix1; ix++) {
    const x = t.box.minx + ix * t.step, z = t.box.minz + iz * t.step, i = iz * t.nx + ix;
    if (near(x, z, DECK, 0.6) || inside(x, z, POOL)) t.h[i] = Math.min(t.h[i], inside(x, z, POOL) ? -0.75 : DECK_Y - 0.12);
    else for (const s of UPPER_STRIPS) if (inside(x, z, s.p)) t.h[i] = Math.min(t.h[i], s.top - 0.06);
  }
}

export interface Nautico { group: THREE.Group; update(t: number): void }

export function buildNautico(terrain: Terrain, phys: Physics): Nautico {
  const group = new THREE.Group();
  group.name = 'nautico';
  const M = materials(), S = new Solids(phys);
  const b = new Batch(), bt = new Batch();
  b.setUV(M.white, 3); b.setUV(M.paver, 2); b.setUV(M.clad, 2.4); b.setUV(M.roof, 1, true); b.setUV(M.deck, 2.1);
  b.setUV(M.concrete, 1.6); b.setUV(M.wet, 1.6); b.setUV(M.pontoon, 1.6); b.setUV(M.bed, 2.5);
  hangar(b, M, terrain, S);
  restaurant(b, bt, M, S);
  for (const u of UNITS) cabin(b, M, u, S);
  grounds(b, M, terrain, S);
  const uTime = { value: 0 };
  group.add(pool(b, M, uTime));
  deckFurniture(b, M);
  group.add(revetment(b, M, terrain));
  group.add(jetty(b, M, S));
  group.add(b.build('nautico-structures'), bt.build('nautico-glass', false));
  return {
    group,
    update(t: number) {
      uTime.value = t;
      M.litGlass.emissiveIntensity = 1.3 * nightUniforms.uNight.value;
    },
  };
}
