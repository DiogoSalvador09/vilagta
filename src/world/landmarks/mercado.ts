// Centro Cultural António Aleixo: the former municipal market (Mercado 1.º de Maio, SIPA IPA.00017023), the block
// between the Rua Dr. Teófilo Braga (N), Rua Almirante Cândido dos Reis (W), Rua Dr. Sousa Martins (E) and the Rua
// 5 de Outubro (S). OSM maps it as four ways (282061298, 282061301, 282061302, 284589758), its four corner pavilions
// and 27 of its arcade shops (one way each); all are drawn here instead of by the generic pass.
//
// Plan, from the 2023 DGT ortho and the 2024 LiDAR (the OSM pieces are sketchy): a rectangle 22 x 57.6 m turned
// 15.2 deg like the street grid, centred in its block; the tall central hall (15 x 48.6 m under a hipped roof of
// corrugated sheet, eaves ~7.9 m, ridge 12 m) inside a single-storey ring of arcaded shops (cornice ~5 m) under
// lean-to tile roofs; a round two-storey pavilion with a dome on each corner (dome tops ~10.6 m); a gabled entrance
// body in the middle of each short side and an arched one under a double hipped roof in the middle of each long
// side (SIPA: "corpos E. e O. em dupla cobertura de três águas").
// Looks, from the Commons photos (48715691013 Vitor Oliveira CC BY-SA 2.0; the Rua Almirante Cândido dos Reis
// elevation CC BY-SA 4.0), PhotoLanda's frontal view and the SIPA record photos (reference only): white pilasters
// with red-and-white banded capitals between ochre-yellow wall fields; round arches with white archivolts and bottle
// green panelled doors with louvred fanlights; a stone plinth; white cornices carrying red-and-white scalloped tile
// eaves ("beirais"); a ring of green-framed windows high on the hall; the corner drums with their ochre band, green
// windows and mustard domes; "CENTRO CULTURAL ANTÓNIO ALEIXO" on the north gable.
import * as THREE from 'three';
import type { Terrain } from '../ground';
import type { Physics } from '../../sim/physics';
import { Batch, beam, paintMat, plasterMat, prism, stoneMat, tileMat, trs } from './kit';
import { glowMat } from './church';
import { LAMP_GLSL, bindNight } from '../lighting';
import { buildHallInterior, buildPresepio, presepioColliders } from './presepio';

const V3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const I4 = new THREE.Matrix4();
const mul = (a: THREE.Matrix4, c: THREE.Matrix4) => new THREE.Matrix4().multiplyMatrices(a, c);

// ---------- helpers ----------
/** Street lamps light the walls at night (same contract as the generic facades and the church). */
function lit<M extends THREE.MeshStandardMaterial>(m: M): M {
  m.onBeforeCompile = (s) => {
    bindNight(s);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vPwL;')
      .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvPwL = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>\n${LAMP_GLSL}\nvarying vec3 vPwL;`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += lampLight(vPwL) * diffuseColor.rgb;');
  };
  m.customProgramCacheKey = () => 'vila-landmark-lit';
  return m;
}

function canvasTex(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void): THREE.CanvasTexture {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}

/** A frame on a wall: x along it, y up from the building's base, z out of the wall (0 = wall face). */
class Wall {
  constructor(readonly b: Batch, readonly M: THREE.Matrix4) {}
  /** Frame at world point (x, z), height y0, with +x along (dx, dz); +z is then (-dz, dx) normalised. */
  static along(b: Batch, x: number, y0: number, z: number, dx: number, dz: number): Wall {
    return new Wall(b, trs(x, y0, z, Math.atan2(-dz, dx)));
  }
  /** Frame tangent to a circle (centre cx, cz) at angle a (x = cos a, z = sin a), +z pointing out of the circle. */
  static tangent(b: Batch, cx: number, cz: number, r: number, a: number, y0: number): Wall {
    return new Wall(b, trs(cx + r * Math.cos(a), y0, cz + r * Math.sin(a), Math.atan2(Math.cos(a), Math.sin(a))));
  }
  add(mat: THREE.Material, geo: THREE.BufferGeometry, m: THREE.Matrix4 = I4): this { this.b.add(mat, geo, mul(this.M, m)); return this; }
  box(mat: THREE.Material, w: number, h: number, d: number, x: number, y: number, z: number, ry = 0): this {
    return this.add(mat, new THREE.BoxGeometry(w, h, d), trs(x, y + h / 2, z, ry));
  }
  /** Box between x0..x1, y0..y1, z0..z1. */
  span(mat: THREE.Material, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number): this {
    return this.box(mat, x1 - x0, y1 - y0, z1 - z0, (x0 + x1) / 2, y0, (z0 + z1) / 2);
  }
  bar(mat: THREE.Material, a: [number, number, number], c: [number, number, number], w: number, h = w): this {
    return this.add(mat, beam(V3(...a), V3(...c), w, h));
  }
  world(x: number, y: number, z: number): THREE.Vector3 { return V3(x, y, z).applyMatrix4(this.M); }
}

interface Hole { x0: number; x1: number; y0: number; y1: number; arch?: boolean }

/** A flat wall x0..x1, y0..y1 with rectangular / round-arched holes (arch: semicircle above y1), face at z=0, `t` deep. */
function holedWall(W: Wall, mat: THREE.Material, x0: number, x1: number, y0: number, y1: number, holes: Hole[], t = 0.35) {
  const s = new THREE.Shape();
  s.moveTo(x0, y0); s.lineTo(x1, y0); s.lineTo(x1, y1); s.lineTo(x0, y1); s.lineTo(x0, y0);
  for (const h of holes) {
    const p = new THREE.Path();
    p.moveTo(h.x0, h.y0); p.lineTo(h.x1, h.y0); p.lineTo(h.x1, h.y1);
    if (h.arch) p.absarc((h.x0 + h.x1) / 2, h.y1, (h.x1 - h.x0) / 2, 0, Math.PI, false);
    else p.lineTo(h.x0, h.y1);
    p.lineTo(h.x0, h.y0);
    s.holes.push(p);
  }
  W.add(mat, new THREE.ExtrudeGeometry(s, { depth: t, bevelEnabled: false, curveSegments: 14 }), trs(0, 0, -t));
}

/** Runs of x0..x1 not interrupted by holes reaching below `y` (plinths and dados stop at the doorways). */
function gaps(x0: number, x1: number, holes: Hole[], y: number): [number, number][] {
  const cut = holes.filter((h) => h.y0 < y).sort((p, q) => p.x0 - q.x0);
  const out: [number, number][] = [];
  let a = x0;
  for (const h of cut) { if (h.x1 <= x0) continue; if (h.x0 >= x1) break; if (h.x0 > a) out.push([a, h.x0]); a = Math.max(a, h.x1); }
  if (x1 > a) out.push([a, x1]);
  return out;
}



/** A curved wall: annulus sector r0..r1 between angles a0..a1, from y0 to y1 (world). */
function shell(cx: number, cz: number, r0: number, r1: number, a0: number, a1: number, y0: number, y1: number): THREE.BufferGeometry {
  const n = Math.max(2, Math.ceil((a1 - a0) / 0.035)), s = new THREE.Shape();
  for (let i = 0; i <= n; i++) { const a = a0 + ((a1 - a0) * i) / n; const v = new THREE.Vector2(cx + r1 * Math.cos(a), -(cz + r1 * Math.sin(a))); if (i) s.lineTo(v.x, v.y); else s.moveTo(v.x, v.y); }
  for (let i = n; i >= 0; i--) { const a = a0 + ((a1 - a0) * i) / n; s.lineTo(cx + r0 * Math.cos(a), -(cz + r0 * Math.sin(a))); }
  const g = new THREE.ExtrudeGeometry(s, { depth: y1 - y0, bevelEnabled: false });
  g.rotateX(-Math.PI / 2); g.translate(0, y0, 0);
  return g;
}

/** Flat ring sector r0..r1 over angles a0..a1 (in the x/y plane), `d` deep along +z: archivolts, arched frames. */
function ringArc(r0: number, r1: number, a0: number, a1: number, d: number): THREE.BufferGeometry {
  const s = new THREE.Shape();
  s.absarc(0, 0, r1, a0, a1, false);
  s.absarc(0, 0, r0, a1, a0, true);
  return new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 18 });
}

/** Planar roof facet with tile UVs: u along the eaves, v down the slope (1 unit = 2 m, the tile texture's size). */
function facet(pts: THREE.Vector3[], eaveDir: THREE.Vector3): THREE.BufferGeometry {
  const e = eaveDir.clone().setY(0).normalize();
  const n = new THREE.Vector3().subVectors(pts[1], pts[0]).cross(new THREE.Vector3().subVectors(pts[2], pts[0])).normalize();
  if (n.y < 0) { pts = [...pts].reverse(); n.negate(); }
  const s = new THREE.Vector3().crossVectors(n, e).normalize();
  if (s.y > 0) s.negate();
  const pos: number[] = [], uv: number[] = [];
  for (let i = 1; i < pts.length - 1; i++) for (const p of [pts[0], pts[i], pts[i + 1]]) { pos.push(p.x, p.y, p.z); uv.push(p.dot(e) / 2, p.dot(s) / 2); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  return g;
}


/** OSM ways drawn here instead of by the generic building pass (data.ts adds them to LANDMARK_BUILDINGS). */
export const MERCADO_BUILDINGS = [
  282061298, 282061301, 282061302, 284589758,                                   // the hall and the ring
  282061299, 282061300, 282223526, 282223528,                                   // the corner pavilions (NW, NE, SE, SW)
  282223501, 282223504, 282223505, 282223507, 282223508, 282223510, 287892042,  // west arcade shops
  282083101, 282083102, 282083103, 282083104, 287889312, 287897757,
  282223513, 282223516, 282223518, 282223520, 282223521, 282223522, 282223524,  // east arcade shops (OSM ~1.3 m east)
  282083095, 282083096, 282083097, 282083098, 282083099, 282083100, 287897754, 287897755, 287897756, 287897758, 287897759,
];

// Frame: the block's centre; x across (towards the Rua Dr. Sousa Martins, east), z along (south).
const ROT = (15.2 * Math.PI) / 180;
const O = { x: -70 + Math.cos(ROT) * 1.1 + Math.sin(ROT) * -0.5, z: 27 - Math.sin(ROT) * 1.1 + Math.cos(ROT) * -0.5 };
const HX = 11.0, HZ = 28.8;            // outer walls of the arcade ring
const IX = 7.5, IZ = 24.3;             // the hall's clerestory walls
const TX = 8.5, TZ = 26.0;             // corner pavilion centres
const R1 = 3.0, R2 = 2.7, RD = 2.55;    // pavilion: lower register, drum, dome
// heights
const PL = 0.72, IMP_L = 2.95, FRZ = 4.3, COR = 4.62, EAV = 4.98, LEAN = 6.25, CW0 = 6.45, CW1 = 7.45, HEAVE = 7.9, HRIDGE = 12.0;
const DR0 = 4.98, DRB = 5.62, DW0 = 6.12, DW1 = 7.55, DTOP = 8.0, DOME = 8.42;
const BOT = -1.2;
/** The hall's floor (and the corridor's), above the building's base. */
let FLOOR = 0.12;   // (set in buildMercado: over the highest ground inside, the street's at the door)
/** Half-width of the corridor in from the north door. */
const CW = 1.15;

const CORR = (): THREE.CanvasTexture => {
  const t = canvasTex(256, 256, (g) => {
    for (let i = 0; i < 26; i++) {
      const x = (i * 256) / 26, w = 256 / 26;
      const gr = g.createLinearGradient(x, 0, x + w, 0);
      gr.addColorStop(0, '#8c8c8c'); gr.addColorStop(0.5, '#e6e6e6'); gr.addColorStop(1, '#7a7a7a');
      g.fillStyle = gr; g.fillRect(x, 0, w + 1, 256);
    }
    // lichen and rust streaks down the slope
    let s = 7;
    const r = () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
    for (let k = 0; k < 260; k++) {
      const x = r() * 256, y = r() * 256, rad = 4 + r() * 18;
      g.fillStyle = r() < 0.5 ? 'rgba(200,175,80,0.13)' : 'rgba(110,100,80,0.12)';
      g.beginPath(); g.ellipse(x, y, rad, rad * (0.6 + r()), 0, 0, Math.PI * 2); g.fill();
    }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
};

const inscription = () => canvasTex(512, 384, (g) => {
  g.fillStyle = '#d29a2c'; g.fillRect(0, 0, 512, 384);
  g.fillStyle = '#3b2a12'; g.textAlign = 'center'; g.textBaseline = 'middle';
  const lines = ['CENTRO', 'CULTURAL', 'ANTÓNIO', 'ALEIXO'];
  lines.forEach((t, i) => {
    g.font = '700 74px "Arial Narrow", Arial, sans-serif';
    const w = g.measureText(t).width;
    g.save(); g.translate(256, 64 + i * 86); g.scale(Math.min(1, 400 / w), 1); g.fillText(t, 0, 0); g.restore();
  });
});

export function buildMercado(terrain: Terrain, phys: Physics): THREE.Group {
  const b = new Batch();
  const doorLeaves: THREE.Group[] = [], doorAt = new THREE.Vector3(), doorFrame = new THREE.Matrix4();
  const M = trs(O.x, 0, O.z, ROT);
  const toW = (x: number, z: number) => new THREE.Vector3(x, 0, z).applyMatrix4(M);
  const gy = Math.min(...[[-HX, -HZ], [HX, -HZ], [HX, HZ], [-HX, HZ], [0, 0]].map(([x, z]) => { const p = toW(x, z); return terrain.heightAt(p.x, p.z); }));
  const L = trs(O.x, gy, O.z, ROT);                     // the building's frame at its base
  {
    let top = -Infinity;
    for (let x = -IX; x <= IX; x += 1.5) for (let z = -HZ - 1; z <= IZ; z += 1.5) { const p = toW(x, z); top = Math.max(top, terrain.heightAt(p.x, p.z)); }
    FLOOR = top - gy + 0.04;
  }
  const frame = (x: number, z: number, rot: number) => new Wall(b, new THREE.Matrix4().multiplyMatrices(L, trs(x, 0, z, rot)));
  const add = (mat: THREE.Material, g: THREE.BufferGeometry, m?: THREE.Matrix4) => b.add(mat, g, m ? new THREE.Matrix4().multiplyMatrices(L, m) : L);

  // ---------- materials ----------
  const white = lit(plasterMat('#f3f1ea'));
  const ochre = lit(plasterMat('#cf9426'));
  const redBand = lit(paintMat('#9c160e', 0.7, 0));
  const stone = lit(stoneMat('#bdb19b', true));
  const green = paintMat('#1b5f42', 0.5, 0.1);
  const greenDark = paintMat('#123f2c', 0.55, 0.1);
  const glass = new THREE.MeshStandardMaterial({ color: '#0d1316', roughness: 0.3, metalness: 0.25 });
  const iron = paintMat('#1c2420', 0.5, 0.55);
  const tileRed = lit(paintMat('#b4563a', 0.85, 0));
  tileRed.side = THREE.DoubleSide;
  const tileWhite = lit(paintMat('#ece8de', 0.85, 0));
  tileWhite.side = THREE.DoubleSide;
  const leanTile = lit(tileMat('#a95a3e'));
  const domeMat = lit(plasterMat('#c99a3a'));
  const sheet = lit(new THREE.MeshStandardMaterial({ color: '#aeac9f', map: CORR(), roughness: 0.62, metalness: 0.35 }));
  const glow = glowMat();
  b.setUV(white, 3); b.setUV(ochre, 3); b.setUV(sheet, 2, true); b.setUV(stone, 1.6); b.setUV(leanTile, 2, true);

  // ---------- reusable pieces ----------
  /** Canal-tile eave ("beiral"): red cover tiles over white mortar, along x0..x1 at y, sticking out `o` past z=0. */
  // cover tiles (convex, red) and channel tiles (concave, whitewashed) along local z, their outer ends tipped down
  const tileGeo = (() => { const g = new THREE.CylinderGeometry(0.1, 0.12, 0.5, 6, 1, true, 0, Math.PI); g.rotateX(Math.PI / 2); g.rotateZ(Math.PI / 2); g.rotateX(0.32); return g; })();
  const chanGeo = (() => { const g = new THREE.CylinderGeometry(0.12, 0.14, 0.5, 6, 1, true, 0, Math.PI); g.rotateX(Math.PI / 2); g.rotateZ(-Math.PI / 2); g.rotateX(0.32); return g; })();
  const STEP = 0.3;
  const beiral = (W: Wall, x0: number, x1: number, y: number, o = 0.55) => {
    W.span(tileWhite, x0, x1, y - 0.1, y - 0.02, -0.15, o - 0.3);
    const n = Math.max(1, Math.round((x1 - x0) / STEP));
    for (let k = 0; k <= n; k++) {
      const x = x0 + ((x1 - x0) * k) / n;
      W.add(tileRed, tileGeo, trs(x, y + 0.04, o - 0.24));
      if (k < n) W.add(tileWhite, chanGeo, trs(x + (x1 - x0) / n / 2, y + 0.05, o - 0.26));
    }
  };
  const beiralRing = (cx: number, cz: number, r: number, a0: number, a1: number, y: number) => {
    const n = Math.max(2, Math.round(((a1 - a0) * r) / STEP));
    for (let k = 0; k <= n; k++) {
      for (const [g, m, f, dy] of [[tileGeo, tileRed, 0, 0.04], [chanGeo, tileWhite, 0.5, 0.05]] as [THREE.BufferGeometry, THREE.Material, number, number][]) {
        if (f && k === n) continue;
        const a = a0 + ((a1 - a0) * (k + f)) / n, rr = r + 0.02;
        add(m, g, trs(cx + Math.cos(a) * rr, y + dy, cz + Math.sin(a) * rr, Math.atan2(Math.cos(a), Math.sin(a))));
      }
    }
    add(tileWhite, shell(cx, cz, r - 0.3, r - 0.05, a0, a1, y - 0.1, y - 0.02));
  };
  /** Pilaster with the red-and-white banded capital and a stone base. */
  const pilaster = (W: Wall, x: number, w = 0.7, top = COR, p = 0.12) => {
    W.box(white, w, top - PL, p, x, PL, p / 2);
    W.box(stone, w + 0.1, PL - BOT, p + 0.06, x, BOT, (p + 0.06) / 2);
    for (let k = 0; k < 3; k++) W.box(redBand, w + 0.02, 0.075, p + 0.02, x, top - 0.85 + k * 0.17, p / 2 + 0.01);
    W.box(white, w + 0.1, 0.12, p + 0.08, x, top - 0.38, (p + 0.08) / 2);
  };
  /** Green panelled doors (two leaves) in an opening x±w/2 from 0 to h, louvred fanlight in the arch above. */
  const arcadeDoor = (W: Wall, x: number, w: number, h: number, arch: boolean) => {
    const r = w / 2, z = -0.22;
    W.box(green, w, h, 0.06, x, 0, z);
    for (const s of [-1, 1]) {
      const lx = x + s * (w / 4);
      const lw = w / 2 - 0.2;
      // raised bottom panel, glazed upper part in small panes (two columns, three rows)
      W.box(greenDark, lw, 0.95, 0.03, lx, 0.2, z + 0.045);
      W.box(green, lw - 0.12, 0.83, 0.03, lx, 0.26, z + 0.06);
      const g0 = 1.35, g1 = arch ? h - 0.2 : h - (h > 3 ? 1.2 : 0.3);
      W.box(glass, lw, g1 - g0, 0.02, lx, g0, z + 0.04);
      W.box(green, 0.04, g1 - g0, 0.05, lx, g0, z + 0.07);
      for (let j = 1; j < 3; j++) W.box(green, lw, 0.04, 0.05, lx, g0 + ((g1 - g0) * j) / 3, z + 0.07);
      for (const e of [-1, 1]) W.box(green, 0.08, h, 0.07, lx + e * (lw / 2 + 0.04), 0, z + 0.05);
      W.box(green, lw, 0.1, 0.07, lx, g0 - 0.1, z + 0.05);
    }
    W.box(greenDark, 0.05, h, 0.04, x, 0, z + 0.05);
    W.box(green, w, 0.12, 0.12, x, h - 0.12, z + 0.03);
    if (!arch && h > 3) {
      // tall square doors (the pavilions'): a louvred transom panel over the leaves
      W.box(greenDark, w - 0.1, 0.85, 0.05, x, h - 1.0, z + 0.06);
      for (let y = h - 0.95; y < h - 0.2; y += 0.085) W.box(green, w - 0.16, 0.045, 0.06, x, y, z + 0.09);
      W.box(green, w, 0.1, 0.1, x, h - 1.08, z + 0.07);
    }
    if (arch) {
      W.add(greenDark, new THREE.CircleGeometry(r, 18, 0, Math.PI), trs(x, h, z));
      for (let y = 0.06; y < r - 0.05; y += 0.085) {
        const c = Math.sqrt(r * r - y * y) * 2 - 0.08;
        W.box(green, c, 0.05, 0.06, x, h + y, z + 0.03, 0);
      }
      W.add(green, ringArc(r - 0.08, r, 0, Math.PI, 0.1), trs(x, h, z - 0.02));
    }
  };
  /** One arcade bay's opening: white jambs, archivolt, door. */
  const arcadeBay = (W: Wall, x: number, w: number) => {
    const r = w / 2;
    for (const s of [-1, 1]) W.span(white, x + s * r - (s > 0 ? 0 : 0.2), x + s * r + (s > 0 ? 0.2 : 0), PL, IMP_L, 0, 0.06);
    W.add(white, ringArc(r, r + 0.24, 0, Math.PI, 0.07), trs(x, IMP_L, 0));
    for (const s of [-1, 1]) W.box(white, 0.3, 0.1, 0.1, x + s * (r + 0.1), IMP_L - 0.1, 0.05);
    arcadeDoor(W, x, w, IMP_L, true);
    W.box(stone, w + 0.1, 0.12, 0.6, x, 0, 0.15);            // threshold
  };
  /** Green-framed clerestory window (three lights). */
  const clereWindow = (W: Wall, x: number, w: number) => {
    const z = -0.18, h = CW1 - CW0;
    W.box(glass, w, h, 0.03, x, CW0, z - 0.05);
    W.box(green, w, 0.08, 0.08, x, CW0, z); W.box(green, w, 0.08, 0.08, x, CW1 - 0.08, z);
    for (let k = 0; k <= 3; k++) W.box(green, 0.07, h, 0.08, x - w / 2 + 0.035 + ((w - 0.07) * k) / 3, CW0, z);
    W.box(green, w, 0.04, 0.05, x, CW0 + h * 0.55, z + 0.01);
    W.box(white, w + 0.3, 0.08, 0.16, x, CW0 - 0.08, 0.06);
  };

  // ====================================================================================================================
  // ARCADE RING: four sides (frames with +z out of the building), x along each side from its middle
  // ====================================================================================================================
  // long sides: E (x = +HX) and W (x = -HX); short: N (z = -HZ) and S (z = +HZ)
  const sides = [
    { W: frame(HX, 0, Math.PI / 2), half: TZ - Math.sqrt(R1 * R1 - (HX - TX) ** 2), long: true, name: 'E' },
    { W: frame(-HX, 0, -Math.PI / 2), half: TZ - Math.sqrt(R1 * R1 - (HX - TX) ** 2), long: true, name: 'W' },
    { W: frame(0, -HZ, Math.PI), half: TX - Math.sqrt(R1 * R1 - (HZ - TZ) ** 2), long: false, name: 'N' },
    { W: frame(0, HZ, 0), half: TX - Math.sqrt(R1 * R1 - (HZ - TZ) ** 2), long: false, name: 'S' },
  ];
  for (const sd of sides) {
    const W = sd.W, half = sd.half;
    const cb = sd.long ? 2.8 : 2.6;                       // central body half-width
    const nb = sd.long ? 7 : 2, bw = (half - cb) / nb;   // bays per wing, bay width
    const ow = sd.long ? 1.98 : 1.5;                      // arch opening width
    const holes: Hole[] = [];
    const bayX: number[] = [];
    for (const s of [-1, 1]) for (let k = 0; k < nb; k++) { const x = s * (cb + bw * (k + 0.5)); bayX.push(x); holes.push({ x0: x - ow / 2, x1: x + ow / 2, y0: 0, y1: IMP_L, arch: true }); }
    holedWall(W, ochre, -half, -cb, BOT, FRZ, holes.filter((h) => h.x1 < 0));
    holedWall(W, ochre, cb, half, BOT, FRZ, holes.filter((h) => h.x0 > 0));
    for (const [a, c] of [[-half, -cb], [cb, half]] as [number, number][]) {
      W.span(white, a, c, FRZ, COR, -0.35, 0.03);                                                          // frieze
      for (const [p, q] of gaps(a, c, holes, PL)) W.span(stone, p, q, BOT, PL, 0, 0.1);                   // plinth
      W.span(white, a, c, COR, COR + 0.16, 0, 0.14); W.span(white, a, c, COR + 0.14, EAV - 0.06, 0, 0.3);   // cornice
    }
    for (const x of bayX) arcadeBay(W, x, ow);
    for (const s of [-1, 1]) for (let k = 0; k < nb; k++) pilaster(W, s * (cb + bw * k), k ? 0.58 : 0.7);
    beiral(W, -half, -cb, EAV); beiral(W, cb, half, EAV);

    // ---- central body
    if (sd.long) {
      // round-arched portal with a stone frame, iron gate, fluted pilasters, curved pediment
      const ph = 6.0, w = 2.4, r = w / 2, imp = 2.95;
      // (its front stands 0.3 proud of the arcade)
      const F = new Wall(b, new THREE.Matrix4().multiplyMatrices(W.M, trs(0, 0, 0.3)));
      holedWall(F, white, -cb, cb, BOT, ph, [{ x0: -r, x1: r, y0: 0, y1: imp, arch: true }], 0.65);
      F.add(stone, ringArc(r, r + 0.3, 0, Math.PI, 0.1), trs(0, imp, 0));
      F.add(white, ringArc(r + 0.45, r + 0.7, 0, Math.PI, 0.06), trs(0, imp, 0));
      for (const s of [-1, 1]) {
        F.span(stone, s * r - (s > 0 ? 0 : 0.3), s * r + (s > 0 ? 0.3 : 0), 0, imp, 0, 0.1);
        const px = s * (cb - 0.35);
        F.box(white, 0.7, 4.6 - PL, 0.14, px, PL, 0.07);
        F.box(stone, 0.8, PL - BOT, 0.2, px, BOT, 0.1);
        for (const f of [-0.17, 0, 0.17]) F.box(paintMat('#d8d3c6', 0.8, 0), 0.06, 1.3, 0.03, px + f, 3.0, 0.155);   // fluted cartouche
        for (let k = 0; k < 3; k++) F.box(redBand, 0.72, 0.075, 0.16, px, 2.3 + k * 0.17, 0.08);
        F.add(white, new THREE.SphereGeometry(0.1, 8, 6), trs(px, 2.85, 0.17));                         // pendant
      }
      // the iron gate: bars, a crossbar and diagonal lozenges, the fanlight's radial bars
      F.box(greenDark, w, imp, 0.04, 0, 0, -0.25);
      for (let k = 0; k <= 12; k++) F.box(iron, 0.03, imp, 0.04, -r + (w * k) / 12, 0, -0.2);
      for (const y of [0.15, 1.2, imp - 0.1]) F.box(iron, w, 0.05, 0.05, 0, y, -0.19);
      for (let k = 0; k < 4; k++) { const cx2 = -r + w * (k + 0.5) / 4; F.bar(iron, [cx2 - 0.3, 1.9, -0.18], [cx2, 2.4, -0.18], 0.03); F.bar(iron, [cx2, 2.4, -0.18], [cx2 + 0.3, 1.9, -0.18], 0.03); F.bar(iron, [cx2 - 0.3, 1.9, -0.18], [cx2, 1.4, -0.18], 0.03); F.bar(iron, [cx2, 1.4, -0.18], [cx2 + 0.3, 1.9, -0.18], 0.03); }
      F.add(glass, new THREE.CircleGeometry(r, 18, 0, Math.PI), trs(0, imp, -0.25));
      for (let k = 1; k < 8; k++) { const a = (k * Math.PI) / 8; F.bar(iron, [0, imp, -0.2], [Math.cos(a) * r, imp + Math.sin(a) * r, -0.2], 0.03); }
      F.add(iron, ringArc(r * 0.35, r * 0.35 + 0.04, 0, Math.PI, 0.04), trs(0, imp, -0.21));
      // cornice and the curved (segmental) pediment
      F.span(white, -cb - 0.1, cb + 0.1, 4.6, 4.95, 0, 0.3);
      const seg = new THREE.Shape(); seg.moveTo(-cb, 0); seg.quadraticCurveTo(0, 2.0, cb, 0); seg.lineTo(-cb, 0);
      F.add(white, new THREE.ExtrudeGeometry(seg, { depth: 0.3, bevelEnabled: false, curveSegments: 16 }), trs(0, 4.95, -0.3));
      for (let i = 0; i < 12; i++) {
        const t0 = i / 12, t1 = (i + 1) / 12, q = (t: number) => { const u = -cb + 2 * cb * t; return 4.95 + 1.0 * (1 - (u / cb) ** 2); };
        F.bar(white, [-cb + 2 * cb * t0, q(t0) + 0.08, 0.05], [-cb + 2 * cb * t1, q(t1) + 0.08, 0.05], 0.18, 0.3);
      }
      F.box(white, cb * 2 + 0.4, 0.12, 0.42, 0, 4.88, 0.05);
      // the double three-pitched roof behind it, against the hall (a square lantern over the side entrance)
      const back = HX - IX + 0.3;                       // depth from the front skin to the hall wall
      for (const [y0, y1, hw, d0] of [[EAV + 0.25, 7.2, cb + 0.35, 0.2], [7.35, 9.0, cb - 0.6, -1.0]] as [number, number, number, number][]) {
        const zf = 0.3 + d0, zb = -back;
        const p = (x: number, y: number, z: number) => F.world(x, y, z);
        const ax = F.world(1, 0, 0).sub(F.world(0, 0, 0));
        b.add(leanTile, facet([p(-hw, y0, zf), p(hw, y0, zf), p(hw * 0.25, y1, zb + 1.2), p(-hw * 0.25, y1, zb + 1.2)], ax));
        for (const s of [-1, 1]) b.add(leanTile, facet([p(s * hw, y0, zf), p(s * hw, y0, zb), p(s * hw * 0.25, y1, zb + 1.2)], F.world(0, 0, 1).sub(F.world(0, 0, 0))));
        b.add(leanTile, facet([p(-hw * 0.25, y1, zb + 1.2), p(hw * 0.25, y1, zb + 1.2), p(hw * 0.25, y1, zb), p(-hw * 0.25, y1, zb)], ax));
        F.span(white, -hw + 0.3, hw - 0.3, y0 - 0.6, y0 + 0.05, zb, zf - 0.3);
        beiral(F, -hw, hw, y0, zf + 0.15);
      }
    } else {
      // gabled entrance body: straight-headed doorway with an iron gate, the tympanum panel, tile roof
      const F = new Wall(b, new THREE.Matrix4().multiplyMatrices(W.M, trs(0, 0, 0.25)));
      const w = 2.3, dh = 3.55, top = 5.75, apex = 7.0;
      holedWall(F, white, -cb, cb, BOT, top, [{ x0: -w / 2, x1: w / 2, y0: 0, y1: dh }], 0.6);
      for (const s of [-1, 1]) {
        const px = s * (cb - 0.32);
        F.box(white, 0.64, top - PL, 0.14, px, PL, 0.07);
        F.box(stone, 0.74, PL - BOT, 0.2, px, BOT, 0.1);
        for (let k = 0; k < 3; k++) F.box(redBand, 0.66, 0.075, 0.16, px, 3.2 + k * 0.17, 0.08);
        for (const f of [-0.15, 0, 0.15]) F.box(paintMat('#d8d3c6', 0.8, 0), 0.05, 1.1, 0.03, px + f, top - 1.5, 0.155);
      }
      F.box(stone, w + 0.5, 0.35, 0.12, 0, dh, 0.06);
      if (sd.name === 'N') {
        // the way in (the Presépio Gigante): the gate's two leaves, hinged on the jambs, swing in (see update)
        for (const sg of [-1, 1]) {
          const lb = new Batch(), lw = w / 2 - 0.02, X = (x: number) => -sg * x;   // leaf frame: hinge at 0, leaf toward the middle
          lb.box(greenDark, lw, dh - 0.02, 0.04, X(lw / 2), 0.01, 0.02);
          for (let k = 0; k <= 5; k++) lb.box(iron, 0.03, dh - 0.02, 0.04, X(0.04 + ((lw - 0.08) * k) / 5), 0.01, 0.07);
          for (const y of [0.15, 1.3, 2.6, dh - 0.12]) lb.box(iron, lw, 0.05, 0.05, X(lw / 2), y, 0.07);
          lb.add(iron, new THREE.TorusGeometry(0.28, 0.02, 4, 4), trs(X(lw / 2), 1.95, 0.08, 0, 1, 1, 1, 0, Math.PI / 4));
          lb.box(iron, 0.04, 0.22, 0.05, X(lw - 0.12), 1.0, 0.1);   // handle
          const g = lb.build('mercado-door');
          const pv = new THREE.Group();
          new THREE.Matrix4().multiplyMatrices(F.M, trs(sg * w / 2, 0, -0.38)).decompose(pv.position, pv.quaternion, pv.scale);
          pv.add(g); pv.userData.side = sg;
          doorLeaves.push(pv);
        }
        doorAt.copy(F.world(0, 0, 1.5));
        doorFrame.copy(F.M);
      } else {
        F.box(greenDark, w, dh, 0.04, 0, 0, -0.35);
        for (let k = 0; k <= 10; k++) F.box(iron, 0.03, dh, 0.04, -w / 2 + (w * k) / 10, 0, -0.3);
        for (const y of [0.15, 1.3, 2.6, dh - 0.1]) F.box(iron, w, 0.05, 0.05, 0, y, -0.29);
        for (let k = 0; k < 3; k++) { const cx2 = -w / 2 + (w * (k + 0.5)) / 3; F.add(iron, new THREE.TorusGeometry(0.28, 0.02, 4, 4), trs(cx2, 1.95, -0.28, 0, 1, 1, 1, 0, Math.PI / 4)); }
      }
      // tympanum: ochre panel in a white frame (lettered on the north front), cornice and pediment
      if (sd.name === 'N') {
        const m = new THREE.Mesh(new THREE.PlaneGeometry(1.75, 1.3), new THREE.MeshStandardMaterial({ map: inscription(), roughness: 0.85 }));
        m.position.copy(F.world(0, 4.55, 0.025)); m.quaternion.setFromRotationMatrix(F.M); extras.push(m);
        F.box(white, 1.95, 0.1, 0.06, 0, 3.85, 0.03); F.box(white, 1.95, 0.1, 0.06, 0, 5.2, 0.03);
        for (const s of [-1, 1]) F.box(white, 0.1, 1.45, 0.06, s * 0.93, 3.85, 0.03);
        // the round lamp over the panel
        F.add(iron, new THREE.CylinderGeometry(0.03, 0.03, 0.3, 6), trs(0, 5.45, 0.18, 0, 1, 1, 1, Math.PI / 2));
        F.add(glow, new THREE.SphereGeometry(0.16, 12, 8), trs(0, 5.42, 0.38));
      } else {
        F.span(ochre, -0.9, 0.9, 3.9, 5.2, 0, 0.02);
      }
      F.span(white, -cb - 0.08, cb + 0.08, top - 0.12, top + 0.08, 0, 0.22);
      const tri = new THREE.Shape([new THREE.Vector2(-cb, 0), new THREE.Vector2(cb, 0), new THREE.Vector2(0, apex - top)]);
      F.add(white, new THREE.ExtrudeGeometry(tri, { depth: 0.3, bevelEnabled: false }), trs(0, top + 0.08, -0.3));
      // gable roof, ridge running back to the hall
      const p = (x: number, y: number, z: number) => F.world(x, y, z);
      const zf = 0.55, zb = -(HZ - IZ) - 0.3, ov = cb + 0.45, ey = top + 0.08 - 0.45 * ((apex - top) / cb);
      const dir = F.world(0, 0, 1).sub(F.world(0, 0, 0));
      for (const s of [-1, 1]) b.add(leanTile, facet([p(s * ov, ey, zf), p(s * ov, ey, zb), p(0, apex + 0.2, zb), p(0, apex + 0.2, zf)], dir));
      for (const s of [-1, 1]) F.bar(white, [s * (cb + 0.1), top + 0.08, 0.1], [0, apex + 0.12, 0.1], 0.3, 0.2);   // raking cornice
    }
  }

  // ====================================================================================================================
  // LEAN-TO ROOFS over the shops, and the HALL
  // ====================================================================================================================
  {
    const P = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z).applyMatrix4(L);
    const ex = HX + 0.22, ez = HZ + 0.22;
    const Lz = sides[0].half, Lx = sides[2].half;
    for (const s of [-1, 1]) {
      b.add(leanTile, facet([P(s * ex, EAV, -Lz), P(s * ex, EAV, Lz), P(s * IX, LEAN, Lz), P(s * IX, LEAN, -Lz)], P(0, 0, 1).sub(P(0, 0, 0))));
      b.add(leanTile, facet([P(-Lx, EAV, s * ez), P(Lx, EAV, s * ez), P(Lx, LEAN, s * IZ), P(-Lx, LEAN, s * IZ)], P(1, 0, 0).sub(P(0, 0, 0))));
    }
    // the hall's clerestory walls (stopping at the drums) with their green windows, cornice and beiral
    const jz = TZ - Math.sqrt(R2 * R2 - (TX - IX) ** 2), jx = TX - Math.sqrt(R2 * R2 - (TZ - IZ) ** 2);
    const hall = [
      { W: frame(IX, 0, Math.PI / 2), half: jz, xs: [-1, 1].flatMap((s) => Array.from({ length: 7 }, (_, k) => s * (2.8 + ((sides[0].half - 2.8) / 7) * (k + 0.5)))), w: 1.7 },
      { W: frame(-IX, 0, -Math.PI / 2), half: jz, xs: [-1, 1].flatMap((s) => Array.from({ length: 7 }, (_, k) => s * (2.8 + ((sides[0].half - 2.8) / 7) * (k + 0.5)))), w: 1.7 },
      { W: frame(0, -IZ, Math.PI), half: jx, xs: [-4.3, 0, 4.3], w: 1.5 },
      { W: frame(0, IZ, 0), half: jx, xs: [-4.3, 0, 4.3], w: 1.5 },
    ];
    for (const hw of hall) {
      const xs = hw.xs.filter((x) => Math.abs(x) + hw.w / 2 < hw.half - 0.2);
      holedWall(hw.W, white, -hw.half, hw.half, EAV - 0.5, HEAVE - 0.3, xs.map((x) => ({ x0: x - hw.w / 2, x1: x + hw.w / 2, y0: CW0, y1: CW1 })), 0.3);
      for (const x of xs) clereWindow(hw.W, x, hw.w);
      hw.W.span(white, -hw.half, hw.half, HEAVE - 0.3, HEAVE, -0.3, 0.12);
      beiral(hw.W, -hw.half, hw.half, HEAVE, 0.32);
    }
    // corrugated hipped roof
    const ox = IX + 0.35, oz = IZ + 0.35, rz = oz - ox;
    const r0 = P(0, HRIDGE, -rz), r1 = P(0, HRIDGE, rz);
    const ax = P(0, 0, 1).sub(P(0, 0, 0)), az = P(1, 0, 0).sub(P(0, 0, 0));
    b.add(sheet, facet([P(ox, HEAVE, -oz), P(ox, HEAVE, oz), r1, r0], ax));
    b.add(sheet, facet([P(-ox, HEAVE, -oz), P(-ox, HEAVE, oz), r1, r0], ax));
    b.add(sheet, facet([P(-ox, HEAVE, -oz), P(ox, HEAVE, -oz), r0], az));
    b.add(sheet, facet([P(-ox, HEAVE, oz), P(ox, HEAVE, oz), r1], az));
    for (const [a, c] of [[r0, r1], [P(ox, HEAVE, -oz), r0], [P(-ox, HEAVE, -oz), r0], [P(ox, HEAVE, oz), r1], [P(-ox, HEAVE, oz), r1]] as [THREE.Vector3, THREE.Vector3][]) {
      const g = new THREE.CylinderGeometry(0.12, 0.12, a.distanceTo(c), 6, 1, true, -Math.PI / 2, Math.PI);
      g.rotateX(-Math.PI / 2);
      const m = new THREE.Matrix4().lookAt(a, c, new THREE.Vector3(0, 1, 0)); m.setPosition(a.clone().add(c).multiplyScalar(0.5));
      b.add(paintMat('#8e8c80', 0.5, 0.5), g.applyMatrix4(m));
    }
    // ceiling plate under the lean-tos (closes the ring between the hall and the shops' walls)
    for (const r of [[-HX, -HZ, -IX, HZ], [IX, -HZ, HX, HZ], [-IX, -HZ, IX, -IZ], [-IX, IZ, IX, HZ]]) {
      const ring: number[] = [];
      for (const [x, z] of [[r[0], r[1]], [r[2], r[1]], [r[2], r[3]], [r[0], r[3]]]) { const p = toW(x, z); ring.push(p.x, p.z); }
      b.add(white, prism(ring, gy + COR - 0.3, gy + COR - 0.2));
    }
  }

  // ====================================================================================================================
  // CORNER PAVILIONS
  // ====================================================================================================================
  for (const [sx, sz] of [[1, -1], [1, 1], [-1, 1], [-1, -1]] as [number, number][]) {
    const cx = sx * TX, cz = sz * TZ;
    let aD = Math.atan2(sz, sx);                                // outward diagonal
    // where the arcade walls meet the lower register (their angles round the pavilion's centre)
    const aLong = Math.atan2(sz * -Math.sqrt(R1 * R1 - (HX - TX) ** 2), sx * (HX - TX));
    const aShort = Math.atan2(sz * (HZ - TZ), sx * -Math.sqrt(R1 * R1 - (HZ - TZ) ** 2));
    let a0 = Math.min(aLong, aShort), a1 = Math.max(aLong, aShort);
    if (a1 - a0 > Math.PI) { const t = a0 + Math.PI * 2; a0 = a1; a1 = t; }
    while (aD < a0) aD += Math.PI * 2;
    const sh = (mat: THREE.Material, r0: number, r1: number, b0: number, b1: number, y0: number, y1: number) => { if (b1 > b0 + 1e-3 && y1 > y0) add(mat, shell(cx, cz, r0, r1, b0, b1, y0, y1)); };
    const tw = (a: number, r: number) => new Wall(b, new THREE.Matrix4().multiplyMatrices(L, trs(cx + r * Math.cos(a), 0, cz + r * Math.sin(a), Math.atan2(Math.cos(a), Math.sin(a)))));
    // lower register: big door on the diagonal, small doors either side, pilaster strips, ochre panels
    const ops: [number, number, number][] = [[aD, 0.33, 3.3], [aD - 0.78, 0.17, 2.75], [aD + 0.78, 0.17, 2.75]];
    let a = a0;
    for (const [ac, ha, top] of [...ops].sort((p, q) => p[0] - q[0])) { sh(white, R1 - 0.35, R1, a, ac - ha, BOT, COR); sh(white, R1 - 0.35, R1, ac - ha, ac + ha, top, COR); a = ac + ha; }
    sh(white, R1 - 0.35, R1, a, a1, BOT, COR);
    sh(stone, R1, R1 + 0.08, a0, a1, BOT, PL);
    ops.forEach(([ac, ha, top], k) => {
      const W = tw(ac, R1), w = ha * 2 * R1 - 0.05;
      arcadeDoor(W, 0, w, top, false);
      if (k === 0) { for (const s of [-1, 1]) W.box(white, 0.22, top + 0.22, 0.1, s * (w / 2 + 0.11), 0, 0.05); sh(white, R1, R1 + 0.08, ac - ha - 0.08, ac + ha + 0.08, top, top + 0.22); }
      W.box(stone, w + 0.1, 0.12, 0.5, 0, 0, 0.2);
      // ochre panel above
      sh(ochre, R1, R1 + 0.03, ac - ha, ac + ha, top + (k ? 0.45 : 0.4), COR - 0.25);
    });
    for (const ap of [aD - 0.5, aD + 0.5, aD - 1.05, aD + 1.05]) if (ap > a0 + 0.05 && ap < a1 - 0.05) pilaster(tw(ap, R1), 0, 0.5);
    add(white, new THREE.LatheGeometry([new THREE.Vector2(R1, 0), new THREE.Vector2(R1 + 0.14, 0), new THREE.Vector2(R1 + 0.14, 0.16), new THREE.Vector2(R1 + 0.3, 0.2), new THREE.Vector2(R1 + 0.3, EAV - COR - 0.06), new THREE.Vector2(R2, EAV - COR - 0.06)], 48, Math.PI / 2 - a1 - 0.02, a1 - a0 + 0.04), trs(cx, COR, cz));
    beiralRing(cx, cz, R1 + 0.3, a0 - 0.02, a1 + 0.02, EAV - 0.02);
    // the drum: white base, ochre band, a ring of green windows, cornice, beiral and the dome
    const dops: [number, number][] = [[aD, 0.37], [aD - 1.0, 0.12], [aD + 1.0, 0.12]];
    a = aD - Math.PI;
    for (const [ac, ha] of [...dops].sort((p, q) => p[0] - q[0])) { sh(white, R2 - 0.3, R2, a, ac - ha, DR0, DTOP); sh(white, R2 - 0.3, R2, ac - ha, ac + ha, DR0, DW0); sh(white, R2 - 0.3, R2, ac - ha, ac + ha, DW1, DTOP); a = ac + ha; }
    sh(white, R2 - 0.3, R2, a, aD + Math.PI, DR0, DTOP);
    for (const [ac, ha] of dops) {
      sh(ochre, R2, R2 + 0.03, ac - ha - 0.06, ac + ha + 0.06, DRB, DW0 - 0.12);
      const W = tw(ac, R2), w = ha * 2 * R2 - 0.04, h = DW1 - DW0, z = -0.12, nl = ha > 0.2 ? 5 : 1;
      W.box(glass, w, h, 0.03, 0, DW0, z - 0.06);
      W.box(green, w, 0.08, 0.08, 0, DW0, z); W.box(green, w, 0.08, 0.08, 0, DW1 - 0.08, z);
      for (let k = 0; k <= nl; k++) W.box(green, 0.07, h, 0.08, -w / 2 + 0.035 + ((w - 0.07) * k) / nl, DW0, z);
      for (const f of [0.3, 0.6, 0.85]) W.box(green, w, 0.035, 0.05, 0, DW0 + h * f, z + 0.01);
      if (nl > 1) for (let k = 0; k < nl; k++) W.box(green, 0.025, h, 0.05, -w / 2 + ((w - 0.07) * (k + 0.5)) / nl + 0.035, DW0, z + 0.01);
      W.box(white, w + 0.24, 0.08, 0.16, 0, DW0 - 0.08, 0.04);
    }
    add(white, new THREE.LatheGeometry([new THREE.Vector2(R2, 0), new THREE.Vector2(R2 + 0.1, 0), new THREE.Vector2(R2 + 0.12, 0.12), new THREE.Vector2(R2 + 0.32, 0.22), new THREE.Vector2(R2 + 0.34, 0.36), new THREE.Vector2(0.01, 0.36)], 48), trs(cx, DTOP, cz));
    beiralRing(cx, cz, R2 + 0.34, 0, Math.PI * 2, DTOP + 0.38);
    add(domeMat, new THREE.SphereGeometry(RD, 36, 14, 0, Math.PI * 2, 0, Math.PI / 2), trs(cx, DOME, cz, 0, 1, 0.86, 1));
    add(white, new THREE.CylinderGeometry(RD + 0.05, RD + 0.08, DOME - DTOP - 0.36, 36), trs(cx, DTOP + 0.36 + (DOME - DTOP - 0.36) / 2, cz));
    // wall lanterns on scrolled brackets either side of the big door
    for (const s of [-1, 1]) {
      const W = tw(aD + s * 0.62, R1);
      W.box(iron, 0.06, 0.5, 0.04, 0, 3.0, 0.02);
      W.bar(iron, [0, 3.45, 0.02], [0, 3.45, 0.5], 0.04);
      W.add(iron, new THREE.TorusGeometry(0.22, 0.02, 4, 10, Math.PI / 2), trs(0, 3.23, 0.24, Math.PI / 2, 1, 1, 1, 0, 0));
      W.add(iron, new THREE.CylinderGeometry(0.09, 0.16, 0.12, 6), trs(0, 3.25, 0.5));
      W.add(glow, new THREE.CylinderGeometry(0.15, 0.11, 0.38, 6), trs(0, 3.5, 0.5));
      W.add(iron, new THREE.ConeGeometry(0.21, 0.2, 6), trs(0, 3.78, 0.5));
    }
  }

  // ---------- colliders: the ring and the hall as closed trimeshes, the pavilions as cylinders ----------
  let blocker: { setEnabled(on: boolean): void } | null = null;
  {
    const solid = (pts: [number, number][], y1: number) => {
      const ring: number[] = [];
      for (const [x, z] of pts) { const p = toW(x, z); ring.push(p.x, p.z); }
      const geo = prism(ring, gy + BOT, gy + y1);
      const pos = (geo.index ? geo.toNonIndexed() : geo).attributes.position.array as Float32Array;
      phys.addStaticMesh(new Float32Array(pos), new Uint32Array(pos.length / 3).map((_, i) => i));
    };
    // the ring of shops round the hall (hollow inside: the Presépio Gigante), cut by the corridor from the north door
    for (const [x0, z0, x1, z1] of [[-HX, -HZ + 1.5, -IX + 0.3, HZ - 1.5], [IX - 0.3, -HZ + 1.5, HX, HZ - 1.5], [-HX + 1.5, IZ - 0.3, HX - 1.5, HZ],
      [-HX + 1.5, -HZ, -CW, -IZ + 0.3], [CW, -HZ, HX - 1.5, -IZ + 0.3]]) solid([[x0, z0], [x1, z0], [x1, z1], [x0, z1]], EAV);
    // the hall's roof (nothing walks up there), the corridor's ceiling, the floors, the door's blocker
    const box = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) => {
      const c = toW((x0 + x1) / 2, (z0 + z1) / 2), q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), ROT);
      return phys.world.createCollider(phys.R.ColliderDesc.cuboid((x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2).setTranslation(c.x, gy + (y0 + y1) / 2, c.z).setRotation({ x: q.x, y: q.y, z: q.z, w: q.w }));
    };
    box(-IX, IX, HEAVE - 0.3, HEAVE + 0.5, -IZ, IZ);
    box(-CW, CW, 3.55, EAV, -HZ, -IZ);
    box(-IX, IX, FLOOR - 0.6, FLOOR, -IZ, IZ); box(-CW, CW, FLOOR - 0.6, FLOOR, -HZ - 0.4, -IZ);
    blocker = box(-CW, CW, 0, 3.55, -HZ - 0.1, -HZ + 0.3);
    presepioColliders(box, FLOOR);
    for (const [sx, sz] of [[1, -1], [1, 1], [-1, 1], [-1, -1]]) {
      const p = toW(sx * TX, sz * TZ);
      phys.world.createCollider(phys.R.ColliderDesc.cylinder((DOME + BOT * -1) / 2, R1).setTranslation(p.x, gy + (DOME + BOT) / 2, p.z));
    }
  }

  // the hall inside and the Presépio Gigante (landmarks/presepio.ts), in the building's frame at its base
  const inner = buildHallInterior({ IX, IZ, HX, HZ, EAV, HEAVE, FLOOR, CW, bayZ: [-1, 1].flatMap((s) => Array.from({ length: 7 }, (_, k) => s * (2.8 + ((sides[0].half - 2.8) / 7) * (k + 0.5)))) });
  const pres = buildPresepio(FLOOR);
  const g = b.build('mercado');
  for (const e of extras) { e.castShadow = false; e.receiveShadow = true; g.add(e); }
  extras.length = 0;
  for (const o of [inner, pres]) { L.decompose(o.position, o.quaternion, o.scale); g.add(o); }
  for (const l of doorLeaves) { l.userData.keep = true; g.add(l); }   // (they swing: landmarks/mergeStatic.ts leaves them whole)
  // the north door opens for someone on foot coming up to it (or inside), as the church's; shut, it blocks the way
  let open = 0;
  g.userData.frame = L; g.userData.door = doorAt;   // (tests: the building's frame, the spot outside the door)
  g.userData.update = (_t: number, _cam?: THREE.Camera, ctx?: { pos: THREE.Vector3; onFoot: boolean }) => {
    const want = !!ctx && ctx.onFoot && ctx.pos.distanceTo(doorAt) < 7;
    const dt = 1 / 60;
    open = THREE.MathUtils.clamp(open + (want ? dt : -dt) * 1.2, 0, 1);
    const e = open * open * (3 - 2 * open);
    for (const l of doorLeaves) l.rotation.y = (l.userData.side as number) * e * 1.5;
    blocker?.setEnabled(open < 0.55);
  };
  return g;
}

const extras: THREE.Object3D[] = [];
