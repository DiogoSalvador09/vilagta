// The esplanadas of the riverfront Avenida da República, where the 2023 DGT ortho and the Google 3D tiles (heights
// sampled over the pavement) show them: Os Arcos' parasols along its front, O Pescador's closed esplanada (glass walls,
// a canvas roof ~3 m up), the white awning on legs just north of it, Pizzaria Honoratos' row of white parasols inside
// low wooden screens and Snack-bar Jardim's two big ones over a terrace closed by glass wind screens. Restaurant
// furniture (aluminium, rattan and resin chairs, laminate or clothed tables), lit by the street lamps at night like
// streetlife's props. streetlife.ts skips its generic terrace at these cafés (and at two the 3D tiles show none).
// South of Os Arcos the terraces stand where they really are, measured from the avenida's centreline: on the kerb
// side of the pavement, with the real walking strip left between them and the house fronts (Commons photo of the
// Honoratos terrace from nº 131; the house fronts themselves: esplanadasFacades.ts). The avenida's lamp posts stay
// where they are, clear of them. The closed esplanada is seen through its glass but is not walk-in (door shut,
// colliders all round).
import * as THREE from 'three';
import type { World } from '../data';
import type { Physics } from '../../sim/physics';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type RAPIER from '@dimforge/rapier3d-compat';
import { LAMP_GLSL, bindNight } from '../lighting';
import type { BreakableSpot, Seat } from '../streetlife';
import { Batch, beam, trs } from './kit';

type V2 = [number, number];
type GroundAt = (x: number, z: number) => number;
type ChairKind = 'alu' | 'rattan' | 'resin';

interface Parasol { z: number; size: number; tables: 1 | 2 }
interface Spec {
  name: string;
  kind: 'parasols' | 'enclosure' | 'awning';
  /** Along the avenida: game z of the first and last metre (parasols: z of each canopy centre, as in the ortho). */
  z0: number; z1: number;
  parasols?: Parasol[];
  canvas: string;
  chair: ChairKind;
  cloth: boolean;
  /** Red tablecloths instead of white. */
  redCloth?: boolean;
  /** Where it really stands across the pavement, metres west of the avenida's centreline (horizontally): kerb side and
   *  walk side (parasols); front and, if freestanding, back (covered; the closed one runs back to the house wall). */
  w?: [number, number?];
  /** Parasol centre line (metres west of the centreline). */
  pw?: number;
  /** Roof height at the front and at the back (covered). */
  roof?: [number, number];
  /** Screens round the terrace from z0 to z1: on the walk side (the way in at the door), the ends and, if `kerb`, the
   *  kerb side; low wooden ones or glass wind screens. */
  screens?: { kind: 'wood' | 'glass'; z0: number; z1: number; kerb?: boolean };
  /** Runs of tables along the avenida (game z), if not z0-z1 in one. */
  runs?: [number, number][];
  /** Menu board [z, metres west of the centreline]. */
  board?: [number, number];
  /** Planters against the house wall (game z). */
  planters?: number[];
  /** Parasols against the facade (a walkway left along the kerb) instead of across the whole pavement. */
  againstFacade?: boolean;
  /** The restaurant's door (game z): menu board at that end; the closed esplanada's (shut) glass door. */
  door?: number;
}

const SPECS: Spec[] = [
  // Os Arcos (nº 71): square parasols along its front; the 2023 ortho has the one by the door open (~2.5 m), the 3D
  // tiles the others closed (2-2.6 m spikes about every 2.8 m from z 143 to 154).
  { name: 'arcos', kind: 'parasols', z0: 142, z1: 155.3, canvas: '#eee4cf', chair: 'alu', cloth: true, door: 150.4, againstFacade: true,
    parasols: [{ z: 143.3, size: 2.5, tables: 1 }, { z: 146.1, size: 2.5, tables: 1 }, { z: 148.8, size: 2.5, tables: 1 }, { z: 151.2, size: 2.5, tables: 1 }, { z: 154.0, size: 2.5, tables: 1 }] },
  // O Pescador (nº 48): closed esplanada from z 101.5 to 116.8 against the house wall, its glass front 7.0 m west of the
  // centreline, the canvas roof 2.7 m up there and 3.2 m at the wall (3D tiles); the walk is on the kerb side.
  { name: 'pescador', kind: 'enclosure', z0: 101.5, z1: 116.8, w: [7.0], roof: [2.7, 3.2], canvas: '#ebe3d0', chair: 'rattan', cloth: true, door: 113.6 },
  // A freestanding white awning on legs (2023 ortho: z 84.3-96.5, 6.2-8.6 m out) over one row of tables (0.4-1.2 m
  // clutter in the 3D tiles); the walk between it and the houses.
  { name: 'toldo', kind: 'awning', z0: 84.3, z1: 96.5, w: [6.2, 8.6], roof: [2.45, 2.4], canvas: '#f5f4ef', chair: 'alu', cloth: false, door: 90 },
  // Pizzaria Honoratos: four white parasols (2023 ortho) over tables with red cloths inside low dark wooden screens, the
  // menu board at the north end of the walk, pots by the door (Commons photo from nº 131); 2.35 m of walk left.
  { name: 'honoratos', kind: 'parasols', z0: 26.7, z1: 42.3, w: [5.6, 9.0], pw: 7.3, canvas: '#f4f2ec', chair: 'rattan', cloth: true, redCloth: true, door: 36,
    screens: { kind: 'wood', z0: 26.7, z1: 42.3 }, board: [25.8, 9.5], planters: [33.2, 38.6],
    parasols: [{ z: 28.5, size: 3.6, tables: 2 }, { z: 33.3, size: 3.6, tables: 2 }, { z: 38.0, size: 3.6, tables: 2 }, { z: 41.1, size: 2.4, tables: 1 }] },
  // Snack-bar Jardim: two big parasols (ortho) over a terrace closed by 1.2-1.9 m glass screens from z 45.6 to 52.6 and
  // 5.0 to 9.2 m out (3D tiles), with tables under the north one outside them too; the way in on the walk side.
  { name: 'jardim', kind: 'parasols', z0: 42.9, z1: 52.6, w: [5.0, 9.2], pw: 7.2, canvas: '#f0ebdf', chair: 'resin', cloth: false, door: 50,
    screens: { kind: 'glass', z0: 45.6, z1: 52.6, kerb: true }, runs: [[42.9, 45.4], [45.6, 52.6]], board: [53.3, 9.6],
    parasols: [{ z: 45.1, size: 4.2, tables: 2 }, { z: 50.8, size: 4.2, tables: 2 }] },
];

/** Metres west of the avenida's centreline at the same z (horizontally; the frame the real ones were measured in). */
const west = (x: number, z: number) => 116.5 + 0.2628 * (z - 20) - x;

/** The cafés and restaurants whose terrace is drawn here (streetlife's generic terraces skip them), and the two on
 *  this stretch where the 3D tiles show no terrace at all (Restaurante Jardim, Di Vino). */
const SHOPS: V2[] = [[140.9, 150.4], [131.1, 113.6], [112.3, 36.0], [115.5, 50.0], [118.3, 58.1], [134.7, 126.8]];
export function handMadeEsplanada(x: number, z: number): boolean {
  return SHOPS.some(([a, b]) => Math.hypot(a - x, b - z) < 2.5);
}
/** On the avenida's building-side pavement along one of these esplanadas: other street furniture keeps off. */
export function onEsplanada(x: number, z: number): boolean {
  const w = west(x, z);
  return w > 3 && w < 14 && SPECS.some((s) => z > s.z0 - 2.5 && z < s.z1 + 2.5);
}
/** On the floor of one of the terraces south of Os Arcos (people walking the avenida go round: sim/peds.ts). */
export function inEsplanada(x: number, z: number): boolean {
  if (x < 100 || x > 150 || z < 20 || z > 125) return false;
  const w = west(x, z);
  return SPECS.some((s) => s.w !== undefined && z > s.z0 - 0.2 && z < s.z1 + 0.2 && w > s.w[0] && w < (s.w[1] ?? 11.4));
}

// ---------------------------------------------------------------- the avenida: kerb line and pavement depth
interface Frame { kx: number; kz: number; ux: number; uz: number; wx: number; wz: number }

/** Kerb frame at a (centreline) z: kerb point, u along the avenida (southwards), w across towards the facades. */
function avenida(world: World): (z: number) => Frame | null {
  const segs: number[][] = [];
  for (const r of world.roads) {
    if (r.name !== 'Avenida da República') continue;
    const p = r.pts;
    for (let i = 0; i + 3 < p.length; i += 2) segs.push([p[i], p[i + 1], p[i + 2], p[i + 3], r.width / 2]);
  }
  return (z) => {
    for (const [ax, az, bx, bz, hw] of segs) {
      if ((az - z) * (bz - z) > 0 || az === bz) continue;
      const x = ax + ((bx - ax) * (z - az)) / (bz - az);
      if (x < 95 || x > 165) continue;
      let ux = bx - ax, uz = bz - az;
      const l = Math.hypot(ux, uz); ux /= l; uz /= l;
      if (uz < 0) { ux = -ux; uz = -uz; }
      const wx = -uz, wz = ux;
      return { kx: x + wx * hw, kz: z + wz * hw, ux, uz, wx, wz };
    }
    return null;
  };
}

/** Distance from a point along a direction to the first building wall (the game's footprints). */
function wallCaster(world: World): (x: number, z: number, wx: number, wz: number, max?: number) => number {
  const s: number[] = [];
  for (const b of world.buildings) {
    const p = b.pts, n = p.length / 2;
    let near = false;
    for (let i = 0; i < p.length && !near; i += 2) near = p[i] > 95 && p[i] < 165 && p[i + 1] > 15 && p[i + 1] < 170;
    if (!near) continue;
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; s.push(p[2 * i], p[2 * i + 1], p[2 * j], p[2 * j + 1]); }
  }
  return (x, z, wx, wz, max = 14) => {
    let best = max;
    for (let k = 0; k < s.length; k += 4) {
      const ex = s[k + 2] - s[k], ez = s[k + 3] - s[k + 1], den = wx * ez - wz * ex;
      if (Math.abs(den) < 1e-9) continue;
      const qx = s[k] - x, qz = s[k + 1] - z;
      const t = (qx * ez - qz * ex) / den, u = (qx * wz - qz * wx) / den;
      if (t > 0 && t < best && u >= 0 && u <= 1) best = t;
    }
    return best;
  };
}

// ---------------------------------------------------------------- materials and textures
function canvasTex(size: number, draw: (g: CanvasRenderingContext2D, s: number) => void, repeat = 1): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  draw(c.getContext('2d')!, size);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeat, repeat);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/** Lit by the street lamps at night (the lamp map, as streetlife's props). `glow`: thin canvas the sun shines through
 *  (its underside glows instead of going grey); `warm`: lit from inside at night. */
function lampLit<T extends THREE.MeshStandardMaterial>(m: T, glow = 0, warm = 0): T {
  m.onBeforeCompile = (s) => {
    bindNight(s);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vPw;')
      .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\n{ vec4 pw = vec4(transformed, 1.0);\n#ifdef USE_INSTANCING\n pw = instanceMatrix * pw;\n#endif\n vPw = (modelMatrix * pw).xyz; }');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>\n${LAMP_GLSL}\nvarying vec3 vPw;`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
totalEmissiveRadiance += lampLight(vPw) * diffuseColor.rgb + diffuseColor.rgb * ${glow.toFixed(2)} * uDay * (1.0 - uNight) + vec3(1.0, 0.7, 0.42) * ${warm.toFixed(2)} * uNight;`);
  };
  m.customProgramCacheKey = () => `vila-esplanada-${glow}-${warm}`;
  return m;
}

function materials() {
  // basket weave for the rattan and the chair slings
  const weave = canvasTex(64, (g, s) => {
    g.fillStyle = '#8a8a8a'; g.fillRect(0, 0, s, s);
    for (let y = 0; y < s; y += 8) for (let x = 0; x < s; x += 8) {
      const h = ((x + y) / 8) % 2 === 0;
      const gr = g.createLinearGradient(x, y, h ? x + 8 : x, h ? y : y + 8);
      gr.addColorStop(0, '#5c5c5c'); gr.addColorStop(0.5, '#d0d0d0'); gr.addColorStop(1, '#5c5c5c');
      g.fillStyle = gr; g.fillRect(x + 0.5, y + 0.5, 7, 7);
    }
  }, 6);
  weave.colorSpace = THREE.NoColorSpace;
  // canvas: faint warp and weft, a seam at the tile edge
  const cloth = canvasTex(128, (g, s) => {
    g.fillStyle = '#f2f2f2'; g.fillRect(0, 0, s, s);
    for (let i = 0; i < s; i += 2) { g.fillStyle = `rgba(0,0,0,${0.025 + (i % 4) * 0.008})`; g.fillRect(i, 0, 1, s); g.fillRect(0, i, s, 1); }
    g.fillStyle = 'rgba(0,0,0,0.07)'; g.fillRect(0, 0, s, 2); g.fillRect(0, 0, 2, s);
  }, 1);
  const std = (o: THREE.MeshStandardMaterialParameters, glow = 0, warm = 0) => lampLit(new THREE.MeshStandardMaterial(o), glow, warm);
  return {
    alu: std({ color: '#c3c6c8', metalness: 0.75, roughness: 0.32 }),
    aluWhite: std({ color: '#eef0ef', metalness: 0.25, roughness: 0.4 }),
    aluDark: std({ color: '#3b3d40', metalness: 0.55, roughness: 0.45 }),
    sling: std({ color: '#4a4d50', roughness: 0.92, map: weave }),
    rattan: std({ color: '#7a5d3e', roughness: 0.88, map: weave, bumpMap: weave, bumpScale: 1.2 }),
    cushion: std({ color: '#e9e1cf', roughness: 0.95 }),
    resin: std({ color: '#efefea', roughness: 0.5 }),
    laminate: std({ color: '#d8d3c8', roughness: 0.55 }),
    tablecloth: std({ color: '#f7f6f2', roughness: 0.93 }),
    tableclothRed: std({ color: '#c0442c', roughness: 0.93 }),
    screenWood: std({ color: '#4a3324', roughness: 0.82 }),
    canvas: std({ color: '#ffffff', roughness: 0.96, side: THREE.DoubleSide, map: cloth }, 0.42),
    // the covered esplanadas' canvas roof: lit from under by the bulbs at night
    roof: std({ color: '#ffffff', roughness: 0.96, side: THREE.DoubleSide, map: cloth }, 0.42, 0.5),
    glass: std({ color: '#d6e3e5', transparent: true, opacity: 0.2, roughness: 0.04, metalness: 0.3, depthWrite: false }, 0, 0.05),
    frosted: std({ color: '#dde2e1', transparent: true, opacity: 0.6, roughness: 0.6 }),
    frostedIn: std({ color: '#dde2e1', transparent: true, opacity: 0.6, roughness: 0.6 }, 0, 0.3),
    // warm light on the floor under the covered esplanadas at night (additive, nothing by day)
    pool: (() => {
      const m = new THREE.MeshBasicMaterial({ color: '#ffb45e', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, map: canvasTex(64, (g, s) => {
        const gr = g.createLinearGradient(0, 0, 0, s);
        gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.25, 'rgba(255,255,255,1)'); gr.addColorStop(0.6, 'rgba(255,255,255,0.75)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
        g.fillStyle = gr; g.fillRect(0, 0, s, s);
        const ends = g.createLinearGradient(0, 0, s, 0);
        ends.addColorStop(0, 'rgba(0,0,0,1)'); ends.addColorStop(0.12, 'rgba(0,0,0,0)'); ends.addColorStop(0.88, 'rgba(0,0,0,0)'); ends.addColorStop(1, 'rgba(0,0,0,1)');
        g.globalCompositeOperation = 'destination-out'; g.fillStyle = ends; g.fillRect(0, 0, s, s);
      }) });
      m.onBeforeCompile = (s) => {
        bindNight(s);
        s.fragmentShader = s.fragmentShader
          .replace('#include <common>', '#include <common>\nuniform float uNight;')
          .replace('#include <opaque_fragment>', 'diffuseColor.a *= 0.55 * uNight;\n#include <opaque_fragment>');
      };
      m.customProgramCacheKey = () => 'vila-esplanada-pool';
      return m;
    })(),
    bulb: std({ color: '#fff2d6', roughness: 0.3 }, 0, 3.0),
    planter: std({ color: '#55575a', roughness: 0.75 }),
    shrub: std({ color: '#4d6a37', roughness: 0.9, flatShading: true }),
    board: std({ color: '#26282a', roughness: 0.85 }),
    wood: std({ color: '#7b5b3b', roughness: 0.8 }),
    base: std({ color: '#5d5f61', roughness: 0.7, metalness: 0.2 }),
  };
}
type Mats = ReturnType<typeof materials>;

// ---------------------------------------------------------------- furniture geometry (local: the sitter faces +z)
function mergeGeo(list: THREE.BufferGeometry[], keepUV = false): THREE.BufferGeometry {
  const b = new Batch(), m = new THREE.MeshBasicMaterial();
  b.setUV(m, 1.2, keepUV);
  for (const g of list) b.add(m, g);
  return (b.build('tmp').children[0] as THREE.Mesh).geometry;
}
const bx = (w: number, h: number, d: number, x: number, y: number, z: number, rx = 0) => {
  const g = new THREE.BoxGeometry(w, h, d);
  g.applyMatrix4(trs(x, y, z, 0, 1, 1, 1, rx));
  return g;
};
type Parts = [THREE.BufferGeometry, THREE.Material][];

/** Each chair's seat top and where its backrest meets the seat (local z), from chairParts below: the café customers
 *  sit on these (sim/peds.ts). */
const SEAT_OF: Record<ChairKind, { sh: number; back: number }> = {
  alu: { sh: 0.457, back: -0.21 }, rattan: { sh: 0.455, back: -0.13 }, resin: { sh: 0.4575, back: -0.19 },
};

function chairParts(kind: ChairKind, M: Mats): Parts {
  if (kind === 'alu') {
    const f: THREE.BufferGeometry[] = [];
    for (const sx of [-0.2, 0.2]) {
      f.push(bx(0.024, 0.45, 0.024, sx, 0.225, 0.19));                                           // front leg
      f.push(beam(new THREE.Vector3(sx, 0, -0.19), new THREE.Vector3(sx, 0.86, -0.25), 0.024));   // back leg + upright
      f.push(bx(0.024, 0.024, 0.42, sx, 0.44, 0));                                               // seat rail
      f.push(bx(0.045, 0.022, 0.4, sx * 1.08, 0.66, -0.02));                                     // armrest
      f.push(bx(0.022, 0.22, 0.022, sx * 1.08, 0.55, 0.16));                                     // arm post
    }
    f.push(bx(0.42, 0.024, 0.024, 0, 0.44, 0.19), bx(0.42, 0.024, 0.024, 0, 0.84, -0.245));
    const s = [bx(0.38, 0.012, 0.38, 0, 0.445, 0), bx(0.38, 0.32, 0.012, 0, 0.64, -0.225, -0.07)];
    return [[mergeGeo(f), M.alu], [mergeGeo(s), M.sling]];
  }
  if (kind === 'rattan') {
    const r = [
      bx(0.56, 0.38, 0.5, 0, 0.2, 0),                                       // woven base
      bx(0.58, 0.44, 0.09, 0, 0.62, -0.22, -0.1),                           // back
      bx(0.08, 0.24, 0.5, -0.25, 0.5, 0), bx(0.08, 0.24, 0.5, 0.25, 0.5, 0), // arms
    ];
    const c = [bx(0.42, 0.07, 0.42, 0, 0.42, 0.03), bx(0.42, 0.3, 0.06, 0, 0.62, -0.16, -0.1)];
    return [[mergeGeo(r), M.rattan], [mergeGeo(c), M.cushion]];
  }
  const g = [
    bx(0.44, 0.035, 0.42, 0, 0.44, 0),
    bx(0.44, 0.38, 0.03, 0, 0.66, -0.215, -0.12),
    bx(0.04, 0.03, 0.4, -0.22, 0.62, -0.01), bx(0.04, 0.03, 0.4, 0.22, 0.62, -0.01),
  ];
  for (const sx of [-0.19, 0.19]) for (const sz of [-0.18, 0.18]) g.push(bx(0.04, 0.45, 0.04, sx, 0.215, sz, sz * 0.25));
  for (const sx of [-0.22, 0.22]) g.push(bx(0.03, 0.2, 0.03, sx, 0.53, 0.17));
  return [[mergeGeo(g), M.resin]];
}

function tableParts(cloth: boolean, M: Mats, clothMat: THREE.Material = M.tablecloth): Parts {
  const leg = mergeGeo([
    new THREE.CylinderGeometry(0.03, 0.03, 0.72, 8).translate(0, 0.36, 0),
    bx(0.56, 0.03, 0.06, 0, 0.015, 0), bx(0.06, 0.03, 0.56, 0, 0.015, 0),
  ]);
  if (!cloth) return [[bx(0.72, 0.03, 0.72, 0, 0.735, 0), M.laminate], [leg, M.aluDark]];
  const c = mergeGeo([
    bx(0.8, 0.012, 0.8, 0, 0.756, 0),
    bx(0.8, 0.17, 0.004, 0, 0.67, 0.4), bx(0.8, 0.17, 0.004, 0, 0.67, -0.4),
    bx(0.004, 0.17, 0.8, 0.4, 0.67, 0), bx(0.004, 0.17, 0.8, -0.4, 0.67, 0),
  ]);
  return [[c, clothMat], [leg, M.aluDark]];
}

/** Square market parasol of 1 m (scaled per instance in x/z): canvas with a valance and a slight sag between the
 *  ribs, the ribs and stretchers under it; the pole and its base are not scaled. */
function parasolParts(M: Mats): { canopy: Parts; pole: Parts } {
  const rise = 0.42, val = 0.2;
  const P = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
  const corners = [P(-0.5, 0, -0.5), P(0.5, 0, -0.5), P(0.5, 0, 0.5), P(-0.5, 0, 0.5)];
  const apex = P(0, rise, 0);
  const pos: number[] = [], uv: number[] = [];
  for (let i = 0; i < 4; i++) {
    const a = corners[i], b = corners[(i + 1) % 4];
    const m = a.clone().add(b).multiplyScalar(0.5); m.y -= 0.025;
    const mc = m.clone().lerp(apex, 0.5); mc.y -= 0.03;
    for (const [p, q, r] of [[a, m, mc], [a, mc, apex], [m, b, mc], [mc, b, apex]] as THREE.Vector3[][]) {
      pos.push(p.x, p.y, p.z, r.x, r.y, r.z, q.x, q.y, q.z);
      uv.push(p.x + 0.5, p.z + 0.5, r.x + 0.5, r.z + 0.5, q.x + 0.5, q.z + 0.5);
    }
    for (const [p, q, r] of [[a, b, P(b.x, -val, b.z)], [a, P(b.x, -val, b.z), P(a.x, -val, a.z)]] as THREE.Vector3[][]) {
      pos.push(p.x, p.y, p.z, q.x, q.y, q.z, r.x, r.y, r.z);
      const ua = i % 2 ? p.z : p.x, ub = i % 2 ? q.z : q.x, uc = i % 2 ? r.z : r.x;
      uv.push(ua + 0.5, p.y * 4, ub + 0.5, q.y * 4, uc + 0.5, r.y * 4);
    }
  }
  const canvas = new THREE.BufferGeometry();
  canvas.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  canvas.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  canvas.computeVertexNormals();
  const vent = new THREE.ConeGeometry(0.05, 0.12, 4, 1, true).rotateY(Math.PI / 4).translate(0, rise + 0.07, 0);
  // (the instance scale stretches their width ~3x: thin here)
  const ribs = mergeGeo([
    ...corners.map((c) => beam(P(0, -0.38, 0), P(c.x * 0.98, -0.01, c.z * 0.98), 0.007, 0.018)),
    ...corners.map((c) => beam(P(0, rise - 0.02, 0), P(c.x * 0.98, 0.0, c.z * 0.98), 0.006, 0.016)),
  ]);
  return {
    canopy: [[mergeGeo([canvas, vent], true), M.canvas], [ribs, M.aluWhite]],
    pole: [
      [mergeGeo([new THREE.CylinderGeometry(0.024, 0.024, 2.72, 8).translate(0, 1.36, 0), new THREE.CylinderGeometry(0.045, 0.045, 0.14, 8).translate(0, 1.95, 0)]), M.aluWhite],
      [bx(0.5, 0.07, 0.5, 0, 0.035, 0), M.base],
    ],
  };
}

function boardParts(M: Mats): Parts {
  const face = mergeGeo([bx(0.5, 0.72, 0.012, 0, 0.5, 0.1, 0.2), bx(0.5, 0.72, 0.012, 0, 0.5, -0.1, -0.2)]);
  const frame = mergeGeo([
    bx(0.56, 0.04, 0.03, 0, 0.86, 0.03, 0.2), bx(0.56, 0.04, 0.03, 0, 0.86, -0.03, -0.2),
    bx(0.04, 0.88, 0.03, -0.27, 0.44, 0.1, 0.2), bx(0.04, 0.88, 0.03, 0.27, 0.44, 0.1, 0.2),
    bx(0.04, 0.88, 0.03, -0.27, 0.44, -0.1, -0.2), bx(0.04, 0.88, 0.03, 0.27, 0.44, -0.1, -0.2),
  ]);
  return [[face, M.board], [frame, M.wood]];
}
function planterParts(M: Mats): Parts {
  const shrub = new THREE.IcosahedronGeometry(0.4, 1);
  const p = shrub.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const k = 1 + 0.18 * Math.sin(p.getX(i) * 11 + p.getZ(i) * 7) * Math.cos(p.getY(i) * 9);
    p.setXYZ(i, p.getX(i) * 1.25 * k, p.getY(i) * 0.75 * k, p.getZ(i) * 0.55 * k);
  }
  shrub.computeVertexNormals();
  return [[bx(1.0, 0.42, 0.4, 0, 0.21, 0), M.planter], [shrub.translate(0, 0.62, 0), M.shrub]];
}

/** Instances of a multi-material object; also the "batch" of streetlife's breakables (a knocked piece is hidden here
 *  and a loose copy takes over). */
class Kind {
  private m: THREE.Matrix4[] = [];
  private c: THREE.Color[] = [];
  private ims: THREE.InstancedMesh[] = [];
  private whole: THREE.BufferGeometry | null = null;
  constructor(private parts: Parts, private name: string, private shadows = true) {}
  /** Returns the instance index. */
  add(m: THREE.Matrix4, c?: THREE.Color) { this.m.push(m); if (c) this.c.push(c); return this.m.length - 1; }
  matrix(i: number) { return this.m[i].clone(); }
  hide(i: number) {
    const zero = new THREE.Matrix4().makeScale(0, 0, 0);
    for (const im of this.ims) { im.setMatrixAt(i, zero); im.instanceMatrix.needsUpdate = true; }
  }
  /** All the parts in one geometry (a group each), drawn with the parts' materials: the loose copy. */
  get geometry() {
    return (this.whole ??= mergeGeometries(this.parts.map(([g]) => (g.index ? g.toNonIndexed() : g)), true)!);
  }
  get material() { return this.parts.map(([, mat]) => mat) as unknown as THREE.Material; }
  meshes(): THREE.InstancedMesh[] {
    if (!this.m.length) return [];
    return (this.ims = this.parts.map(([g, mat], i) => {
      const im = new THREE.InstancedMesh(g, mat, this.m.length);
      this.m.forEach((m, k) => im.setMatrixAt(k, m));
      if (this.c.length === this.m.length) this.c.forEach((c, k) => im.setColorAt(k, c));
      im.computeBoundingSphere();
      im.castShadow = this.shadows; im.receiveShadow = true;
      im.name = `${this.name}-${i}`;
      return im;
    }));
  }
}

// Chair places round a table, (along, across) in metres: across = towards the facade (+) or the kerb (-).
const ACROSS: V2[] = [[0, 0.64], [0, -0.64]];
const FOUR: V2[] = [...ACROSS, [-0.64, 0], [0.64, 0]];

// ---------------------------------------------------------------- the build
/** `lampSpots`: the lamps module's placed lamps (lamps.group.userData.spots); the posts among them are kept clear.
 *  `seats` / `breakables`: streetlife's lists, extended with these chairs (café customers sit on them) and the
 *  chairs, tables and menu boards a vehicle can knock loose. */
export function buildEsplanadas(world: World, groundAt: GroundAt, phys?: Physics, lampSpots?: { x: number; y: number; z: number }[],
  seats?: Seat[], breakables?: BreakableSpot[]): THREE.Group {
  const group = new THREE.Group();
  group.name = 'esplanadas';
  const at = avenida(world), cast = wallCaster(world);
  const posts: V2[] = (lampSpots ?? []).filter((l) => l.y - groundAt(l.x, l.z) < 1).map((l) => [l.x, l.z]);
  const M = materials();
  const b = new Batch(), glassB = new Batch(), poolB = new Batch();
  b.setUV(M.roof, 1.0); b.setUV(M.frosted, 2); b.setUV(M.frostedIn, 2); b.setUV(M.aluWhite, 2);
  poolB.setUV(M.pool, 1, true);
  M.pool.side = THREE.DoubleSide;
  const pp = parasolParts(M);
  const K = {
    canopy: new Kind(pp.canopy, 'parasol-canopy'), pole: new Kind(pp.pole, 'parasol-pole'),
    chair: { alu: new Kind(chairParts('alu', M), 'chair-alu'), rattan: new Kind(chairParts('rattan', M), 'chair-rattan'), resin: new Kind(chairParts('resin', M), 'chair-resin') },
    table: new Kind(tableParts(false, M), 'table'), tableCloth: new Kind(tableParts(true, M), 'table-cloth'),
    tableRed: new Kind(tableParts(true, M, M.tableclothRed), 'table-cloth-red'),
    board: new Kind(boardParts(M), 'menu-board'), planter: new Kind(planterParts(M), 'planter'),
    bulb: new Kind([[new THREE.SphereGeometry(0.045, 8, 6), M.bulb]], 'esplanada-bulbs', false),
  };
  const log: string[] = [];
  const solid = (x: number, y: number, z: number, yaw: number, hx: number, hy: number, hz: number): RAPIER.Collider | null => {
    if (!phys) return null;
    const q = new THREE.Quaternion().setFromAxisAngle(THREE.Object3D.DEFAULT_UP, yaw);
    return phys.world.createCollider(phys.R.ColliderDesc.cuboid(hx, hy, hz).setTranslation(x, y + hy, z).setRotation({ x: q.x, y: q.y, z: q.z, w: q.w }));
  };
  // knockable like streetlife's pieces (same sizes, masses and speed thresholds)
  const brk = (kind: string, k: Kind, i: number, x: number, z: number, yaw: number, hx: number, hy: number, hz: number, mass: number, thr: number, collider: RAPIER.Collider | null = null) =>
    breakables?.push({ kind, i, x, y: groundAt(x, z), z, yaw, hx, hy, hz, mass, thr, collider, batch: k });

  for (const S of SPECS) {
    try {
      const f0 = at((S.z0 + S.z1) / 2);
      if (!f0) continue;
      const { ux, uz, wx, wz } = f0;
      const yaw = Math.atan2(-uz, ux);                 // local +x along the avenida, +z towards the facades
      const toW = (s: number, d: number): V2 => [f0.kx + ux * s + wx * d, f0.kz + uz * s + wz * d];
      const sOf = (z: number, d: number) => (z - f0.kz - wz * d) / uz;  // s of the point at depth d with world z
      const depth = (s: number) => { const [x, z] = toW(s, 0); return cast(x, z, wx, wz); };
      const minDepth = (sa: number, sb: number) => { let m = 99; for (let s = sa; s <= sb + 1e-6; s += 0.4) m = Math.min(m, depth(s)); return m; };
      const maxDepth = (sa: number, sb: number) => { let m = 0; for (let s = sa; s <= sb + 1e-6; s += 0.4) m = Math.max(m, Math.min(depth(s), 12)); return m; };
      // the lamp posts in local (s, d)
      const lp = posts.map(([x, z]) => ({ s: (x - f0.kx) * ux + (z - f0.kz) * uz, d: (x - f0.kx) * wx + (z - f0.kz) * wz }));
      const nearPost = (s: number, d: number, r: number) => lp.some((p) => Math.hypot(p.s - s, p.d - d) < r);
      let seed = S.name.length * 7919 + Math.round(S.z0 * 13);
      const r = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
      const tint = new THREE.Color(S.canvas);
      const chairK = K.chair[S.chair], tableK = S.redCloth ? K.tableRed : S.cloth ? K.tableCloth : K.table;
      // depth from the kerb of a line measured in metres west of the centreline (w is constant along s in this frame)
      const wk = west(f0.kx, f0.kz), dwdd = 0.2628 * wz - wx;
      const dW = (w: number) => (w - wk) / dwdd;
      const put = (k: Kind, s: number, d: number, rot: number, y = 0, c?: THREE.Color, sx = 1, sz = 1): [number, number, number] => {
        const [x, z] = toW(s, d);
        return [x, z, k.add(trs(x, groundAt(x, z) + y, z, yaw + rot, sx, 1, sz), c)];
      };
      const board = (s: number, d: number) => { const [x, z, i] = put(K.board, s, d, Math.PI / 2); brk('menu', K.board, i, x, z, yaw + Math.PI / 2, 0.28, 0.43, 0.18, 8, 2); };
      // walls across the pavement (screen and glass ends, constant s) and the nearest-the-kerb and farthest lines seats
      // may reach
      const walls: { s: number; d0: number; d1: number }[] = [];
      let dLo = 0.3, dHi = 99;
      /** A table with its chairs (see ACROSS / FOUR), clear of the lamp posts and the walls. */
      const tableSet = (s: number, d: number, places: V2[]) => {
        for (const w of walls) if (d > w.d0 - 0.5 && d < w.d1 + 0.5 && Math.abs(s - w.s) < 0.85) s = w.s + (s >= w.s ? 0.85 : -0.85);
        const p = lp.find((q) => Math.hypot(q.s - s, q.d - d) < 0.75);
        if (p) s += p.s > s ? -0.6 : 0.6;
        const tyaw = yaw + (r() - 0.5) * 0.06, [x, z, ti] = put(tableK, s, d, tyaw - yaw), ty = groundAt(x, z);
        brk('table', tableK, ti, x, z, tyaw, 0.37, 0.38, 0.37, 12, 2.5, solid(x, ty, z, yaw, 0.37, 0.38, 0.37));
        for (const [os, od] of places) {
          if (r() < 0.08) continue;
          const pull = 1 + r() * 0.18, cs = s + os * pull, hi = Math.min(depth(cs) - 0.3, dHi);
          let cd = d + od * pull;
          if (cd < dLo) { if (dLo - cd > 0.2) continue; cd = dLo; }
          if (cd > hi) { if (cd - hi > 0.2) continue; cd = hi; }
          if (nearPost(cs, cd, 0.45) || walls.some((w) => Math.abs(cs - w.s) < 0.38 && cd > w.d0 - 0.3 && cd < w.d1 + 0.3)) continue;
          const rot = Math.atan2(-os, -od) + (r() - 0.5) * 0.35;   // the chair's +z towards the table
          const [cx, cz, ci] = put(chairK, cs, cd, rot), cy = groundAt(cx, cz);
          brk('chair', chairK, ci, cx, cz, yaw + rot, 0.25, 0.4, 0.25, 4, 1.5);
          seats?.push({ x: cx, y: cy, z: cz, yaw: Math.atan2(x - cx, z - cz), cyaw: yaw + rot, ...SEAT_OF[S.chair], tx: x, ty, tz: z });
        }
      };

      // ---- screens: straight runs of bays (~1.8 m) between two (s, d) points, skipping the way in and lamp posts
      type Panel = (sa: number, sb: number, da: number, db: number) => void;
      const span = (sa: number, sb: number, da: number, db: number) => {
        const [ax, az] = toW(sa, da), [bx2, bz2] = toW(sb, db);
        return { ax, az, bx2, bz2, len: Math.hypot(bx2 - ax, bz2 - az), rot: Math.atan2(-(bz2 - az), bx2 - ax), cx: (ax + bx2) / 2, cz: (az + bz2) / 2 };
      };
      // glass wind screens: frosted below, clear above, white aluminium frame
      const glassPanel: Panel = (sa, sb, da, db) => {
        const { ax, az, bx2, bz2, len, rot, cx, cz } = span(sa, sb, da, db);
        if (len < 0.3) return;
        const g = groundAt(cx, cz);
        b.add(M.frosted, new THREE.BoxGeometry(len, 0.62, 0.03), trs(cx, g + 0.36, cz, rot));
        glassB.add(M.glass, new THREE.BoxGeometry(len, 0.92, 0.012), trs(cx, g + 1.14, cz, rot));
        b.add(M.aluWhite, new THREE.BoxGeometry(len, 0.04, 0.05), trs(cx, g + 1.62, cz, rot));
        b.add(M.aluWhite, new THREE.BoxGeometry(len, 0.05, 0.06), trs(cx, g + 0.05, cz, rot));
        for (const [x, z] of [[ax, az], [bx2, bz2]]) b.add(M.aluWhite, new THREE.BoxGeometry(0.05, 1.64, 0.05), trs(x, groundAt(x, z) + 0.82, z, rot));
        solid(cx, g, cz, rot, len / 2, 0.82, 0.04);
      };
      // low screens: a dark wooden panel with a black rail over it (~1 m, the Honoratos photo)
      const woodPanel: Panel = (sa, sb, da, db) => {
        const { ax, az, bx2, bz2, len, rot, cx, cz } = span(sa, sb, da, db);
        if (len < 0.3) return;
        const g = groundAt(cx, cz);
        b.add(M.screenWood, new THREE.BoxGeometry(len, 0.6, 0.05), trs(cx, g + 0.34, cz, rot));
        b.add(M.aluDark, new THREE.BoxGeometry(len, 0.03, 0.04), trs(cx, g + 0.81, cz, rot));
        b.add(M.aluDark, new THREE.BoxGeometry(len, 0.045, 0.06), trs(cx, g + 0.98, cz, rot));
        for (const [x, z] of [[ax, az], [bx2, bz2]]) b.add(M.aluDark, new THREE.BoxGeometry(0.045, 1.0, 0.045), trs(x, groundAt(x, z) + 0.5, z, rot));
        solid(cx, g, cz, rot, len / 2, 0.5, 0.04);
      };
      const screenRun = (panel: Panel, sa: number, da: number, sb: number, db: number, gap?: number) => {
        const n = Math.max(1, Math.round(Math.hypot(sb - sa, db - da) / 1.8));
        for (let i = 0; i < n; i++) {
          const s1 = sa + ((sb - sa) * i) / n, s2 = sa + ((sb - sa) * (i + 1)) / n, d1 = da + ((db - da) * i) / n, d2 = da + ((db - da) * (i + 1)) / n;
          const lo = Math.min(s1, s2), hi = Math.max(s1, s2);
          if (gap !== undefined && gap > lo - 0.2 && gap < hi + 0.2 && Math.abs((s1 + s2) / 2 - gap) < Math.max(hi - lo, 0.01) * 0.75) continue;   // the way in
          if (lp.some((q) => q.s > lo - 0.2 && q.s < hi + 0.2 && q.d > Math.min(d1, d2) - 0.25 && q.d < Math.max(d1, d2) + 0.25)) continue;
          panel(s1, s2, d1, d2);
        }
      };

      if (S.kind === 'parasols' && S.w) {
        // ---- a terrace where it really stands across the pavement: screens, parasols, two rows of tables
        const dA = dW(S.w[0]), dB = dW(S.w[1] ?? S.w[0] + 3), dm = (dA + dB) / 2, sc = S.screens;
        if (sc) {
          const panel = sc.kind === 'glass' ? glassPanel : woodPanel;
          const sa = sOf(sc.z0, dm), sb = sOf(sc.z1, dm);
          screenRun(panel, sa, dB, sb, dB, S.door !== undefined ? sOf(S.door, dB) : undefined);
          if (sc.kerb) screenRun(panel, sa, dA, sb, dA);
          for (const s of [sa, sb]) { screenRun(panel, s, dA, s, dB); walls.push({ s, d0: dA, d1: dB }); }
        }
        dLo = dA + (sc?.kerb ? 0.3 : 0.2); dHi = dB - 0.3;
        const dc = dW(S.pw ?? (S.w[0] + (S.w[1] ?? S.w[0])) / 2);
        for (const p of S.parasols ?? []) {
          let s = sOf(p.z, dc);
          const half = p.size / 2, hit = lp.find((q) => Math.abs(q.s - s) < half + 0.15 && Math.abs(q.d - dc) < half + 0.15);
          if (hit) { s = hit.s > s ? hit.s - 0.18 - half : hit.s + 0.18 + half; log.push(`${S.name} parasol z${p.z} moved off a lamp post`); }
          put(K.canopy, s, dc, 0, 2.28, tint, p.size, p.size);
          const [px, pz] = put(K.pole, s, dc, 0);
          solid(px, groundAt(px, pz), pz, yaw, 0.06, 1.3, 0.06);
          lp.push({ s, d: dc });   // tables and chairs keep off the pole
        }
        // two rows: chairs on the outer side of each and along; a deep terrace has them on the inner side too
        const wide = dB - dA >= 3.9, k0 = dA + (sc?.kerb ? 0.95 : 0.85), k1 = dB - (wide ? 0.95 : 0.85);
        const rows: [number, V2[]][] = [[k0, wide ? FOUR : [[0, -0.64], [-0.64, 0], [0.64, 0]]], [k1, wide ? FOUR : [[0, 0.64], [-0.64, 0], [0.64, 0]]]];
        let nT = 0;
        for (const [za, zb] of S.runs ?? [[S.z0, S.z1]]) {
          const sa = sOf(za, dm), sb = sOf(zb, dm), L = sb - sa, n = Math.max(1, Math.round((L - 0.6) / 2.1));
          for (const [d, places] of rows) for (let i = 0; i < n; i++, nT++) tableSet(sa + (L * (i + 0.5)) / n, d, places);
        }
        for (const z of S.planters ?? []) { const s = sOf(z, dB + 1.5); put(K.planter, s, depth(s) - 0.28, 0); }
        if (S.board) { const d = dW(S.board[1]); board(sOf(S.board[0], d), d); }
        log.push(`${S.name} d ${dA.toFixed(2)}-${dB.toFixed(2)} parasols at d${dc.toFixed(2)} tables ${nT} walk ${(depth(sOf((S.z0 + S.z1) / 2, dB)) - dB).toFixed(2)}`);
        continue;
      }

      if (S.kind === 'parasols') {
        // ---- Os Arcos: parasols against the facade, sized to the pavement
        let sMin = 1e9, sMax = -1e9, pav = 99;
        for (const p of S.parasols ?? []) {
          let sc = sOf(p.z, 2);
          const half = p.size / 2, P = minDepth(sc - half, sc + half);
          pav = Math.min(pav, P);
          let across = Math.min(p.size, P - 0.15);
          let dc = S.againstFacade ? P - across / 2 - 0.25 : Math.max(across / 2 + 0.05, Math.min(P / 2, 2.4));
          // a lamp post under the canvas: slide along the kerb, else pull the kerb edge in behind it
          const hit = lp.find((q) => Math.abs(q.s - sc) < half + 0.15 && Math.abs(q.d - dc) < across / 2 + 0.15);
          if (hit) {
            const slide = hit.s > sc ? hit.s - 0.18 - half - sc : hit.s + 0.18 + half - sc;
            const clearAt = sc + slide;
            const free = !lp.some((q) => q !== hit && Math.abs(q.s - clearAt) < half + 0.15 && Math.abs(q.d - dc) < across / 2 + 0.15);
            if (Math.abs(slide) <= 1.4 && free) sc = clearAt;
            else { const a2 = P - 0.1 - (hit.d + 0.2); if (a2 >= 2.2) { across = Math.min(across, a2); dc = P - 0.1 - across / 2; } else continue; }
          }
          put(K.canopy, sc, dc, 0, 2.28, tint, p.size, across);
          const [px, pz] = put(K.pole, sc, dc, 0);
          solid(px, groundAt(px, pz), pz, yaw, 0.06, 1.3, 0.06);
          // the tables towards the facade under the canvas: the kerb side stays clear for people walking by
          const dt = S.againstFacade ? dc : Math.max(dc, Math.min(P - 1.1, dc + across / 2 - 0.55));
          if (p.tables === 2) {
            const off = p.size / 4 + 0.05;
            tableSet(sc - off, dt, [...ACROSS, [-0.64, 0]]); tableSet(sc + off, dt, [...ACROSS, [0.64, 0]]);
          } else tableSet(sc, dt, p.size >= 2.4 ? FOUR : ACROSS);
          sMin = Math.min(sMin, sc - half); sMax = Math.max(sMax, sc + half);
          log.push(`${S.name} parasol z${p.z} s${sc.toFixed(1)} d${dc.toFixed(2)} across${across.toFixed(2)} pav${P.toFixed(2)}`);
        }
        if (S.door !== undefined && sMax > sMin) {
          const sd = sOf(S.door, 0.5), end = Math.abs(sd - sMin) < Math.abs(sd - sMax) ? sMin - 0.5 : sMax + 0.5;
          if (!nearPost(end, 0.75, 0.6)) board(end, Math.min(pav - 0.5, 0.75));
        }
        continue;
      }

      // ---- covered esplanadas: O Pescador's closed one against the house wall and the freestanding awning, where the
      // real ones stand (`w`; else behind the lamp posts)
      const dRef = S.w ? dW(S.w[0]) + 1 : 2;
      const sa = sOf(S.z0, dRef), sb = sOf(S.z1, dRef), L = sb - sa;
      const closed = S.kind === 'enclosure';
      let dF = closed ? 0.45 : 0.3;                                     // front line, from the kerb
      if (S.w) dF = dW(S.w[0]);
      else for (const q of lp) if (q.s > sa - 0.4 && q.s < sb + 0.4 && q.d > dF - 0.37 && q.d < 2.6) dF = Math.max(dF, q.d + 0.37);
      const pMin = minDepth(sa, sb), pMax = maxDepth(sa, sb);
      // freestanding: its back line (posts and a valance there too), else the house wall
      const dBack = S.w?.[1] !== undefined ? dW(S.w[1]) : undefined, inner = dBack ?? pMin;
      log.push(`${S.name} front d${dF.toFixed(2)} back ${inner.toFixed(2)} pav ${pMin.toFixed(2)}-${pMax.toFixed(2)} len ${L.toFixed(1)}`);
      const hF = S.roof ? S.roof[0] : closed ? 2.72 : 2.42;           // roof height at the front, rise per m
      const slope = S.roof ? (S.roof[1] - S.roof[0]) / Math.max(0.5, inner - dF) : closed ? 0.075 : 0.11;
      const gF = (s: number) => groundAt(...toW(s, dF));
      const roofY = (s: number, d: number) => gF(s) + hF + (d - dF) * slope;
      const corner = (s: number, d: number) => { const [x, z] = toW(s, d); return new THREE.Vector3(x, roofY(s, d), z); };
      // the roof plane from the front to the back line or the deepest facade (it runs into walls standing further out)
      const back = dBack ?? pMax + 0.2;
      {
        const a = corner(sa, dF), c = corner(sb, dF), e = corner(sb, back), g = corner(sa, back);
        const up = new THREE.Vector3().subVectors(c, a).cross(new THREE.Vector3().subVectors(g, a)).y > 0;
        const roof = new THREE.BufferGeometry().setFromPoints(up ? [a, c, e, a, e, g] : [a, e, c, a, g, e]);
        roof.computeVertexNormals();
        b.add(M.roof, roof);
        for (const d of dBack !== undefined ? [dF, dBack] : [dF]) {
          const out = d === dF ? -0.02 : 0.02, [fx, fz] = toW((sa + sb) / 2, d + out), vy = (gF(sa) + gF(sb)) / 2 + hF + (d - dF) * slope;
          b.add(M.roof, new THREE.BoxGeometry(L + 0.04, closed ? 0.22 : 0.28, 0.01), trs(fx, vy - (closed ? 0.06 : 0.12), fz, yaw));   // valance
          b.add(M.aluWhite, new THREE.BoxGeometry(L, 0.1, 0.08), trs(fx, vy + 0.02, fz, yaw));                                         // beam
        }
        const down = new THREE.Vector3(0, -0.05, 0);
        for (let s = sa + 2.2; s < sb - 0.5; s += 2.2) b.add(M.aluWhite, beam(corner(s, dF).add(down), corner(s, inner).add(down), 0.05, 0.08));
      }
      // posts along the front (and the back); the closed esplanada gets glass walls (its door shut: not walk-in)
      const bays = Math.max(3, Math.round(L / (closed ? 2.7 : 4.0)));
      const sDoor = S.door !== undefined ? sOf(S.door, dF) : (sa + sb) / 2;
      for (const d of dBack !== undefined ? [dF, dBack] : [dF]) for (let i = 0; i <= bays; i++) {
        const s = sa + (L * i) / bays, [x, z] = toW(s, d), g = groundAt(x, z), h = roofY(s, d) - g;
        b.add(M.aluWhite, new THREE.BoxGeometry(0.08, h, 0.08), trs(x, g + h / 2, z, yaw));
        solid(x, g, z, yaw, 0.05, h / 2, 0.05);
      }
      const glassWall = (s1: number, d1: number, s2: number, d2: number, door: boolean) => {
        const [ax, az] = toW(s1, d1), [bx2, bz2] = toW(s2, d2);
        const len = Math.hypot(bx2 - ax, bz2 - az), rot = Math.atan2(-(bz2 - az), bx2 - ax);
        if (len < 0.2) return;
        const cx = (ax + bx2) / 2, cz = (az + bz2) / 2, g = groundAt(cx, cz), top = roofY((s1 + s2) / 2, (d1 + d2) / 2);
        if (door) {
          // a shut glass double door: full-height glass in white frames, two bar handles
          glassB.add(M.glass, new THREE.BoxGeometry(len - 0.08, 2.12, 0.012), trs(cx, g + 1.1, cz, rot));
          for (const k of [-0.5, 0, 0.5]) b.add(M.aluWhite, new THREE.BoxGeometry(0.05, 2.18, 0.06), trs(cx + Math.cos(rot) * k * (len - 0.05), g + 1.09, cz - Math.sin(rot) * k * (len - 0.05), rot));
          b.add(M.aluWhite, new THREE.BoxGeometry(len, 0.06, 0.06), trs(cx, g + 0.03, cz, rot));
          for (const k of [-0.1, 0.1]) b.add(M.alu, new THREE.BoxGeometry(0.025, 0.7, 0.025), trs(cx + Math.cos(rot) * k + Math.sin(rot) * 0.05, g + 1.05, cz - Math.sin(rot) * k + Math.cos(rot) * 0.05, rot));
        } else {
          b.add(M.frostedIn, new THREE.BoxGeometry(len, 0.86, 0.035), trs(cx, g + 0.47, cz, rot));
          b.add(M.aluWhite, new THREE.BoxGeometry(len, 0.05, 0.06), trs(cx, g + 0.92, cz, rot));
          glassB.add(M.glass, new THREE.BoxGeometry(len, 1.25, 0.012), trs(cx, g + 1.56, cz, rot));
        }
        b.add(M.aluWhite, new THREE.BoxGeometry(len, 0.05, 0.06), trs(cx, g + 2.2, cz, rot));
        b.add(M.aluWhite, new THREE.BoxGeometry(len, 0.06, 0.06), trs(cx, top - 0.03, cz, rot));
        glassB.add(M.glass, new THREE.BoxGeometry(len, Math.max(0.05, top - g - 2.25), 0.012), trs(cx, (g + 2.22 + top) / 2, cz, rot));
        solid(cx, g, cz, rot, len / 2, 1.35, 0.05);
      };
      if (closed) {
        for (let i = 0; i < bays; i++) {
          const s1 = sa + (L * i) / bays, s2 = sa + (L * (i + 1)) / bays;
          if (sDoor > s1 && sDoor < s2) {
            // the door bay: fixed glass either side of a 1.6 m double door
            const d0 = Math.max(s1, sDoor - 0.8), d1 = Math.min(s2, sDoor + 0.8);
            glassWall(s1, dF, d0, dF, false); glassWall(d0, dF, d1, dF, true); glassWall(d1, dF, s2, dF, false);
          } else glassWall(s1, dF, s2, dF, false);
        }
        for (const s of [sa, sb]) {
          const end = depth(s) - 0.05, n = Math.max(1, Math.round((end - dF) / 2.2));
          for (let i = 0; i < n; i++) glassWall(s, dF + ((end - dF) * i) / n, s, dF + ((end - dF) * (i + 1)) / n, false);
          for (let i = 1; i < n; i++) { const d = dF + ((end - dF) * i) / n, [x, z] = toW(s, d), g = groundAt(x, z), h = roofY(s, d) - g; b.add(M.aluWhite, new THREE.BoxGeometry(0.06, h, 0.06), trs(x, g + h / 2, z, yaw)); }
          walls.push({ s, d0: dF, d1: end });
        }
        dLo = dF + 0.32;
      } else if (dBack !== undefined) {
        dLo = dF + 0.15; dHi = dBack - 0.15;
      } else {
        put(K.planter, sa + 0.6, dF + 0.3, 0); put(K.planter, sb - 0.6, dF + 0.3, 0);
        dLo = dF + 0.15;
      }
      // warm bulbs under the front beam, one a metre, and their light on the floor
      for (let s = sa + 0.5; s < sb - 0.3; s += 1.0) { const [x, z] = toW(s, dF + 0.35); K.bulb.add(trs(x, roofY(s, dF + 0.35) - 0.16, z)); }
      {
        const d0 = dF + 0.08, d1 = Math.min(inner, dF + 4.5) - 0.05, n = Math.max(2, Math.ceil(L / 2));
        const pos: number[] = [], uv: number[] = [], idx: number[] = [];
        for (let i = 0; i <= n; i++) {
          const s = sa + (L * i) / n;
          for (const [j, d] of [[0, d0], [1, d1]] as V2[]) { const [x, z] = toW(s, d); pos.push(x, groundAt(x, z) + 0.03, z); uv.push(i / n, j); }
          if (i) { const k = (i - 1) * 2; idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); }
        }
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
        g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
        g.setIndex(idx);
        poolB.add(M.pool, g);
      }
      // tables in rows across the depth that is free all along: far apart, chairs all round; close, chairs on the
      // outer side and the ends (the aisle between the rows stays clear); under the freestanding awning, one row
      const free = inner - dF - 0.3;
      const rows: [number, V2[]][] = dBack !== undefined ? [[(dF + dBack) / 2, FOUR]]
        : free >= 4.2 ? [[dF + 1.1, FOUR], [dF + free - 0.85, FOUR]]
        : free >= 2.6 ? [[dF + 1.0, [[0, -0.64], [-0.64, 0], [0.64, 0]]], [dF + free - 0.7, [[0, 0.64], [-0.64, 0], [0.64, 0]]]]
        : [[dF + Math.max(0.9, free / 2), FOUR]];
      for (const [ri, [d, seats]] of rows.entries()) {
        const n = Math.max(1, Math.floor((L - 1.2) / 2.3));
        for (let i = 0; i < n; i++) {
          const s = sa + 0.6 + ((L - 1.2) * (i + 0.5 + (ri % 2) * 0.25)) / n;
          if (closed && ri === 0 && Math.abs(s - sDoor) < 1.1) continue;
          tableSet(s, d, seats);
        }
      }
      if (S.door !== undefined) {
        // the menu board out on the walk in front (by the kerb if it stands behind the lamp posts)
        const sB = sDoor + (sDoor - sa < 2 ? 1.3 : -1.3), dBd = S.w ? dF - 0.55 : 0.75;
        if (!nearPost(sB, dBd, 0.6)) board(sB, dBd);
      }
    } catch (e) { console.error(`esplanada ${S.name} failed`, e); }
  }

  // everything under a LOD centred on the avenida: nothing is drawn (or cast into the shadow map) from far away
  const content = new THREE.Group();
  content.add(b.build('esplanada-structures'));
  content.add(glassB.build('esplanada-glass', false));
  const pool = poolB.build('esplanada-light', false);
  pool.traverse((o) => { o.receiveShadow = false; });
  content.add(pool);
  for (const k of [K.canopy, K.pole, K.chair.alu, K.chair.rattan, K.chair.resin, K.table, K.tableCloth, K.tableRed, K.board, K.planter, K.bulb]) for (const m of k.meshes()) content.add(m);
  const box = new THREE.Box3().setFromObject(content), mid = box.getCenter(new THREE.Vector3());
  const lod = new THREE.LOD();
  lod.name = 'esplanadas-lod';
  lod.position.copy(mid);
  content.position.copy(mid).negate();
  lod.addLevel(content, 0);
  lod.addLevel(new THREE.Object3D(), box.getSize(new THREE.Vector3()).length() / 2 + 220);
  group.add(lod);
  console.info('[esplanadas]', log.join(' | '));
  return group;
}
