// Street life at its real places (OpenStreetMap, as surveyed): benches, litter bins, bike racks, bus shelters,
// recycling points (ecopontos), phone booths, the CTT postbox, drinking fountains and kiosks; café, restaurant
// and bar terraces in front of the real cafés (white monobloc chairs, square white parasols, planters and menu
// boards, as on photos of the praça and Rua Teófilo Braga); and the summer shade sails over Rua Doutor Teófilo
// Braga. Objects are modelled to the photographed ones (dimensions in metres), instanced (one draw call per
// kind), and only those near the camera are drawn. Big ones are solid.
import { FAROL_KIOSK_OSM } from './landmarks/quiosqueFarol';
import * as THREE from 'three';
import type { Physics } from '../sim/physics';
import type RAPIER from '@dimforge/rapier3d-compat';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { hash01, type Building, type World } from './data';
import type { Terrain } from './ground';
import { roadNetwork } from './roads';
import { LAMP_GLSL, bindNight } from './lighting';
import { buildPaving } from './paving';
import { buildStreetFurniture } from './streetFurniture';
import { handMadeEsplanada } from './landmarks/esplanadas';
import { MIRAMIRA_WALLS } from './landmarks/miramira';

// ---------------------------------------------------------------------------------------------------------
// Modelling kit: parts with a colour, roughness and metalness each, merged into one geometry per object kind.

type V3 = [number, number, number];
class Kit {
  private parts: THREE.BufferGeometry[] = [];
  add(g: THREE.BufferGeometry, color: string, rough: number, metal: number, p: V3 = [0, 0, 0], r: V3 = [0, 0, 0], s: V3 = [1, 1, 1]): this {
    const geo = g.index ? g.toNonIndexed() : g;
    geo.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), new THREE.Vector3(...s)));
    const n = geo.attributes.position.count, c = new THREE.Color(color);
    const ca = new Float32Array(n * 3), rm = new Float32Array(n * 2);
    for (let i = 0; i < n; i++) { ca[i * 3] = c.r; ca[i * 3 + 1] = c.g; ca[i * 3 + 2] = c.b; rm[i * 2] = rough; rm[i * 2 + 1] = metal; }
    geo.setAttribute('color', new THREE.BufferAttribute(ca, 3));
    geo.setAttribute('aRM', new THREE.BufferAttribute(rm, 2));
    if (!geo.attributes.uv) geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
    for (const k of Object.keys(geo.attributes)) if (!['position', 'normal', 'uv', 'color', 'aRM'].includes(k)) geo.deleteAttribute(k);
    this.parts.push(geo);
    return this;
  }
  box(w: number, h: number, d: number, color: string, rough: number, metal: number, p: V3, r?: V3) { return this.add(new THREE.BoxGeometry(w, h, d), color, rough, metal, p, r); }
  cyl(rt: number, rb: number, h: number, seg: number, color: string, rough: number, metal: number, p: V3, r?: V3) { return this.add(new THREE.CylinderGeometry(rt, rb, h, seg), color, rough, metal, p, r); }
  build(): THREE.BufferGeometry { const g = mergeGeometries(this.parts, false)!; g.computeBoundingSphere(); return g; }
}

/** Vertex-coloured PBR material: roughness/metalness per vertex, lit by the street lamps at night. */
function propMaterial(opts: { side?: THREE.Side; transparent?: boolean; opacity?: number } = {}) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, side: opts.side ?? THREE.FrontSide, transparent: opts.transparent ?? false, opacity: opts.opacity ?? 1 });
  m.onBeforeCompile = (s) => {
    bindNight(s);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec2 aRM; varying vec2 vRM; varying vec3 vPw;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvRM = aRM;')
      .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\n{ vec4 pw = vec4(transformed, 1.0);\n#ifdef USE_INSTANCING\n pw = instanceMatrix * pw;\n#endif\n vPw = (modelMatrix * pw).xyz; }');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>\n${LAMP_GLSL}\nvarying vec2 vRM; varying vec3 vPw;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vRM.x;')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vRM.y;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += lampLight(vPw) * diffuseColor.rgb;');
  };
  m.customProgramCacheKey = () => `vila-prop-${opts.side ?? 0}-${opts.transparent ? 1 : 0}`;
  return m;
}

// ---------------------------------------------------------------------------------------------------------
// The objects. Local frame: y up, front (where you sit / face) towards +z.

const IRON = '#121314', ALU = '#b4b7bb';

/** Praça bench: hardwood slats on black cast-iron sides with armrests (photos of the praça). */
function benchGeo() {
  const k = new Kit(), W = '#5a301c';
  for (let i = 0; i < 4; i++) k.box(1.8, 0.03, 0.075, W, 0.72, 0, [0, 0.44, -0.17 + i * 0.112]);
  for (let i = 0; i < 3; i++) k.box(1.8, 0.075, 0.025, W, 0.72, 0, [0, 0.57 + i * 0.12, -0.27 - i * 0.03], [-0.25, 0, 0]);
  for (const sx of [-0.8, 0.8]) {
    k.box(0.05, 0.44, 0.05, IRON, 0.45, 0.5, [sx, 0.22, 0.17]);
    k.box(0.05, 0.88, 0.05, IRON, 0.45, 0.5, [sx, 0.44, -0.27], [-0.12, 0, 0]);
    k.box(0.05, 0.04, 0.5, IRON, 0.45, 0.5, [sx, 0.415, -0.03]);
    k.box(0.05, 0.035, 0.46, IRON, 0.45, 0.5, [sx, 0.66, -0.02]);
    k.box(0.04, 0.24, 0.04, IRON, 0.45, 0.5, [sx, 0.54, 0.17]);
  }
  return k.build();
}

/** Tall white "egg" litter bin on a foot (Rua Teófilo Braga photos). */
function binGeo() {
  const k = new Kit(), prof: THREE.Vector2[] = [];
  for (let i = 0; i <= 12; i++) { const t = i / 12; prof.push(new THREE.Vector2(0.02 + 0.27 * Math.pow(Math.sin(Math.PI * (0.12 + 0.82 * t)), 0.7), 0.08 + t * 0.92)); }
  prof.push(new THREE.Vector2(0.0, 1.0));
  k.add(new THREE.LatheGeometry(prof, 18), '#e8e7e2', 0.42, 0);
  k.cyl(0.12, 0.16, 0.08, 14, '#cfceca', 0.5, 0, [0, 0.04, 0]);
  k.add(new THREE.CircleGeometry(0.1, 14), '#1b1b1b', 0.9, 0, [0, 0.8, 0.262], [-0.3, 0, 0], [1, 0.62, 1]);
  return k.build();
}

/** Café table: white compact top on an aluminium pedestal with a cross foot. */
function tableGeo() {
  const k = new Kit();
  k.box(0.7, 0.022, 0.7, '#e6e4de', 0.3, 0.05, [0, 0.74, 0]);
  k.box(0.72, 0.028, 0.72, ALU, 0.35, 0.85, [0, 0.716, 0]);
  k.cyl(0.03, 0.03, 0.7, 10, ALU, 0.35, 0.85, [0, 0.36, 0]);
  k.box(0.62, 0.025, 0.06, ALU, 0.4, 0.85, [0, 0.0125, 0]);
  k.box(0.06, 0.025, 0.62, ALU, 0.4, 0.85, [0, 0.0125, 0]);
  return k.build();
}

/** Square café parasol (2.6 m), white canvas with a valance, on a weighted base. */
function parasolGeo() {
  const k = new Kit(), size = 2.6, h = 2.42, apex = 2.86, F = '#f0eee7';
  k.add(new THREE.ConeGeometry(size / Math.SQRT2, apex - h, 4, 1, true), F, 0.93, 0, [0, (h + apex) / 2, 0], [0, Math.PI / 4, 0]);
  for (const [x, z, ry] of [[0, size / 2, 0], [0, -size / 2, 0], [size / 2, 0, Math.PI / 2], [-size / 2, 0, Math.PI / 2]] as V3[]) k.box(size, 0.2, 0.008, F, 0.93, 0, [x, h - 0.1, z], [0, ry, 0]);
  for (let i = 0; i < 4; i++) { const a = Math.PI / 4 + (i * Math.PI) / 2; k.box(0.015, 0.015, size * 0.69, '#d9d9d9', 0.4, 0.6, [Math.sin(a) * size * 0.345, h + 0.2, Math.cos(a) * size * 0.345], [0.3, a, 0]); }
  k.cyl(0.024, 0.024, apex, 8, '#c9cacc', 0.35, 0.8, [0, apex / 2, 0]);
  k.box(0.5, 0.07, 0.5, '#36373a', 0.6, 0.3, [0, 0.035, 0]);
  return k.build();
}

/**
 * Praça kiosk (photos of the praça): white stall, solid lower half, glazed display cases above full of
 * magazines and sweets, under a big flat white canopy with a valance on four slim posts.
 */
function kioskGeo() {
  const k = new Kit(), Wt = '#f2f1ec', W = 2.8, D = 2.0;
  k.box(W, 1.0, D, Wt, 0.6, 0, [0, 0.5, 0]);
  k.box(W + 0.12, 0.05, D + 0.12, '#dcdad3', 0.5, 0, [0, 1.025, 0]);
  k.box(W, 0.1, D, '#c9c7c0', 0.7, 0, [0, 0.05, 0]);
  // display cases: dark backing, rows of goods, white mullions, roof slab
  k.box(W - 0.1, 1.0, D - 0.1, '#2b2e30', 0.5, 0, [0, 1.55, 0]);
  const goods = ['#b83227', '#2a6fb0', '#e6b91e', '#2c8a4a', '#7d3c98', '#d9772b', '#f3f0e8', '#1d1d1d', '#e05a8a'];
  let g = 0;
  for (const [fx, fz, len, ry] of [[0, D / 2 - 0.03, W - 0.2, 0], [0, -D / 2 + 0.03, W - 0.2, Math.PI], [W / 2 - 0.03, 0, D - 0.2, Math.PI / 2], [-W / 2 + 0.03, 0, D - 0.2, -Math.PI / 2]] as [number, number, number, number][]) {
    const n = Math.floor(len / 0.2), c = Math.cos(ry), s = Math.sin(ry);
    for (let row = 0; row < 3; row++) for (let i = 0; i < n; i++) {
      const u = -len / 2 + 0.1 + i * (len / n), y = 1.2 + row * 0.3 + ((i * 7 + row) % 3) * 0.015;
      k.box(0.17, 0.24, 0.03, goods[(g++ * 5 + row) % goods.length], 0.6, 0, [fx + u * c, y, fz - u * s], [0, ry, 0]);
    }
    for (let m = 0; m <= 3; m++) { const u = -len / 2 + (m * len) / 3; k.box(0.05, 1.0, 0.05, Wt, 0.5, 0.1, [fx + u * c, 1.55, fz - u * s], [0, ry, 0]); }
  }
  k.box(W + 0.05, 0.1, D + 0.05, Wt, 0.55, 0, [0, 2.1, 0]);
  // canopy: low pyramid 4.2 x 3.6 m with a deep valance, on four posts
  const CW = 4.2, CD = 3.6, H = 2.55;
  k.add(new THREE.ConeGeometry(Math.SQRT1_2, 1, 4, 1, true).rotateY(Math.PI / 4), Wt, 0.92, 0, [0, H + 0.25, 0], [0, 0, 0], [CW, 0.5, CD]);
  for (const [x, z, ry, w] of [[0, CD / 2, 0, CW], [0, -CD / 2, 0, CW], [CW / 2, 0, Math.PI / 2, CD], [-CW / 2, 0, Math.PI / 2, CD]] as [number, number, number, number][]) k.box(w, 0.3, 0.01, Wt, 0.92, 0, [x, H - 0.15, z], [0, ry, 0]);
  for (const [x, z] of [[-CW / 2 + 0.1, -CD / 2 + 0.1], [CW / 2 - 0.1, -CD / 2 + 0.1], [-CW / 2 + 0.1, CD / 2 - 0.1], [CW / 2 - 0.1, CD / 2 - 0.1]]) k.cyl(0.035, 0.035, H, 8, '#e9e9e6', 0.4, 0.5, [x, H / 2, z]);
  // newspapers on a rack by the front corner
  k.box(0.5, 0.9, 0.3, '#c9cacc', 0.4, 0.6, [W / 2 + 0.35, 0.45, D / 2 - 0.2]);
  for (let i = 0; i < 3; i++) k.box(0.42, 0.02, 0.28, i === 1 ? '#e8e4d8' : '#d7d2c4', 0.8, 0, [W / 2 + 0.35, 0.3 + i * 0.25, D / 2 - 0.2], [0.12, 0, 0]);
  return k.build();
}

/** Inverted-U bike stands, five in a row along x (bikes park along z). */
function bikeRackGeo() {
  const k = new Kit();
  const path = new THREE.CatmullRomCurve3([[0, 0, -0.35], [0, 0.62, -0.35], [0, 0.77, -0.22], [0, 0.8, 0], [0, 0.77, 0.22], [0, 0.62, 0.35], [0, 0, 0.35]].map((p) => new THREE.Vector3(...(p as V3))));
  for (let i = 0; i < 5; i++) k.add(new THREE.TubeGeometry(path, 14, 0.025, 6, false), '#a3a6aa', 0.35, 0.85, [(i - 2) * 0.8, 0, 0]);
  return k.build();
}

/** Ecoponto: the three recycling containers (embalagens / papel e cartão / vidro). */
function ecopontoGeo() {
  const k = new Kit(), DARK = '#141414';
  ['#e3b51f', '#1f5ea8', '#2a7a3c'].forEach((c, i) => {
    const x = (i - 1) * 1.32;
    // body, slightly tapered lid with an overhang, plinth and lifting hook
    k.box(1.2, 1.3, 1.1, c, 0.5, 0.2, [x, 0.75, 0]);
    k.box(1.26, 0.07, 1.18, c, 0.45, 0.2, [x, 1.435, 0.01]);
    k.box(1.1, 0.05, 1.0, c, 0.45, 0.2, [x, 1.495, 0]);
    k.cyl(0.07, 0.07, 0.12, 10, '#3a3c3f', 0.5, 0.7, [x, 1.58, 0]);
    k.box(1.18, 0.1, 1.08, '#2b2b2b', 0.85, 0.1, [x, 0.05, 0]);
    // horizontal pressed ribs on the sides
    for (const ry of [0.45, 0.85]) k.box(1.22, 0.035, 1.12, c, 0.55, 0.2, [x, ry, 0]);
    // openings on the front: glass = two round holes, paper = a wide slot, packaging = one big round hole
    if (i === 2) for (const hx of [-0.25, 0.25]) k.add(new THREE.CircleGeometry(0.1, 16), DARK, 0.9, 0, [x + hx, 1.18, 0.552]);
    else if (i === 1) k.box(0.6, 0.07, 0.012, DARK, 0.9, 0, [x, 1.2, 0.552]);
    else k.add(new THREE.CircleGeometry(0.16, 18), DARK, 0.9, 0, [x, 1.15, 0.552]);
    // white pictogram label and the municipality strip
    k.box(0.34, 0.34, 0.01, '#f1f1ee', 0.6, 0, [x, 0.78, 0.553]);
    k.box(0.16, 0.16, 0.012, c, 0.6, 0, [x, 0.8, 0.556]);
    k.box(1.0, 0.06, 0.01, '#f1f1ee', 0.6, 0, [x, 0.36, 0.553]);
  });
  return k.build();
}

/** OSM bus stops (world x, z) whose Street View shows only the stop pole, no shelter: Rua Mestre Manuel Cabanas,
 *  both on Av. Fernando Salgueiro Maia at the west end, the school stop by Rotações, the north-bound one at the
 *  Comunidades roundabout, Duarte Pacheco by the tennis club (its real shelter is b_audit_r24). */
const POLE_ONLY: [number, number][] = [[-581.1, 121.4], [-1611.2, 409.8], [-1609.3, 418.3], [-1322.6, 332.3], [-879.8, 221.2], [-94.8, 764.1]];

/** Bus shelter: frame, roof, bench and stop pole (glass separately). */
function shelterGeo() {
  const f = new Kit(), G = '#3b3f45';
  for (const x of [-1.75, 1.75]) for (const z of [-0.6, 0.6]) f.box(0.07, 2.4, 0.07, G, 0.4, 0.7, [x, 1.2, z]);
  f.box(3.7, 0.1, 1.5, G, 0.4, 0.6, [0, 2.45, 0]);
  f.box(2.8, 0.05, 0.36, '#7a7d81', 0.5, 0.6, [0, 0.46, -0.4]);
  for (const x of [-1.2, 1.2]) f.box(0.05, 0.46, 0.05, G, 0.4, 0.7, [x, 0.23, -0.4]);
  f.cyl(0.03, 0.03, 2.8, 8, '#9c9fa3', 0.4, 0.8, [2.15, 1.4, 0.5]);
  f.box(0.45, 0.6, 0.03, '#1d4f9c', 0.45, 0.1, [2.15, 2.55, 0.5]);
  f.box(0.33, 0.33, 0.035, '#f2f2f2', 0.45, 0.1, [2.15, 2.6, 0.5]);
  // glass frames, the top rail and the frosted safety band (what makes the panes read as glass)
  f.box(3.43, 0.05, 0.05, G, 0.4, 0.6, [0, 2.2, -0.62]);
  f.box(3.43, 0.05, 0.05, G, 0.4, 0.6, [0, 0.32, -0.62]);
  f.box(0.05, 0.05, 1.1, G, 0.4, 0.6, [-1.74, 2.2, 0]);
  f.box(0.05, 0.05, 1.1, G, 0.4, 0.6, [-1.74, 0.32, 0]);
  for (let i = 0; i < 34; i++) f.box(0.06, 0.06, 0.024, '#e9eef0', 0.6, 0, [-1.65 + i * 0.1, 1.45, -0.62]);
  for (let i = 0; i < 10; i++) f.box(0.024, 0.06, 0.06, '#e9eef0', 0.6, 0, [-1.74, 1.45, -0.45 + i * 0.1]);
  const g = new Kit();
  g.box(3.43, 1.85, 0.02, '#6f8d99', 0.03, 0, [0, 1.26, -0.62]);
  g.box(0.02, 1.85, 1.1, '#6f8d99', 0.03, 0, [-1.74, 1.26, 0]);
  return { frame: f.build(), glass: g.build() };
}

/** Bus stop without a shelter: the pole with its sign and timetable box. */
function stopPoleGeo() {
  const k = new Kit();
  k.cyl(0.03, 0.03, 2.8, 8, '#9c9fa3', 0.4, 0.8, [0, 1.4, 0]);
  k.box(0.45, 0.6, 0.03, '#1d4f9c', 0.45, 0.1, [0, 2.55, 0]);
  k.box(0.33, 0.33, 0.035, '#f2f2f2', 0.45, 0.1, [0, 2.6, 0]);
  k.box(0.3, 0.42, 0.06, '#d8d9db', 0.5, 0.3, [0, 1.55, 0.05]);
  k.cyl(0.12, 0.12, 0.05, 12, '#55585c', 0.6, 0.5, [0, 0.025, 0]);
  return k.build();
}

/** CTT postbox: red pillar with a domed cap and a slot. */
function postboxGeo() {
  const k = new Kit(), R = '#b3121a';
  k.cyl(0.22, 0.23, 1.15, 18, R, 0.38, 0.3, [0, 0.575, 0]);
  k.add(new THREE.SphereGeometry(0.235, 18, 8, 0, Math.PI * 2, 0, Math.PI / 2), R, 0.38, 0.3, [0, 1.15, 0]);
  k.box(0.22, 0.03, 0.05, '#1a1a1a', 0.7, 0, [0, 0.95, 0.215]);
  k.cyl(0.26, 0.26, 0.06, 18, '#2a2a2a', 0.6, 0.4, [0, 0.03, 0]);
  return k.build();
}

/** Public phone: pole with a hood and the handset box. */
function phoneGeo() {
  const k = new Kit();
  k.cyl(0.05, 0.05, 2.1, 10, '#6c7178', 0.4, 0.7, [0, 1.05, -0.12]);
  k.box(0.75, 0.9, 0.5, '#5b8fc7', 0.4, 0.3, [0, 1.75, 0.08]);
  k.box(0.68, 0.85, 0.02, '#20252c', 0.3, 0.2, [0, 1.73, -0.16]);
  k.box(0.3, 0.42, 0.14, '#c9ccd1', 0.4, 0.5, [0, 1.48, -0.08]);
  return k.build();
}

/** Drinking fountain: limestone pillar with a small basin. */
function fountainGeo() {
  const k = new Kit(), S = '#d6d0c2';
  k.box(0.34, 0.95, 0.34, S, 0.7, 0, [0, 0.475, 0]);
  k.box(0.5, 0.12, 0.5, S, 0.7, 0, [0, 0.06, 0]);
  k.box(0.4, 0.1, 0.3, S, 0.6, 0, [0, 0.8, 0.28]);
  k.cyl(0.015, 0.015, 0.12, 8, '#b08d57', 0.3, 0.9, [0, 1.0, 0.2], [0.9, 0, 0]);
  return k.build();
}

/** Pilarete: the dark cast-iron bollard of the old grid's pavements, ~0.9 m, rounded cap. */
function bollardGeo() {
  const k = new Kit(), C = '#2a2c2e';
  k.cyl(0.065, 0.075, 0.82, 10, C, 0.5, 0.45, [0, 0.41, 0]);
  k.add(new THREE.SphereGeometry(0.07, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), C, 0.45, 0.5, [0, 0.82, 0]);
  k.cyl(0.078, 0.078, 0.05, 10, '#d9d7d0', 0.5, 0.1, [0, 0.7, 0]);
  k.cyl(0.095, 0.1, 0.06, 10, C, 0.55, 0.45, [0, 0.03, 0]);
  return k.build();
}

/** Parked 50/125 cc scooter (front towards +z). */
function scooterGeo() {
  const k = new Kit(), body = '#d8d6d0', D = '#151515';
  for (const z of [-0.62, 0.62]) k.cyl(0.24, 0.24, 0.1, 14, D, 0.9, 0, [0, 0.24, z], [0, 0, Math.PI / 2]);
  k.box(0.32, 0.32, 0.8, body, 0.4, 0.1, [0, 0.5, -0.25]);
  k.box(0.28, 0.1, 0.62, D, 0.8, 0, [0, 0.71, -0.3]);
  k.box(0.26, 0.12, 0.5, body, 0.4, 0.1, [0, 0.32, 0.25]);
  k.box(0.3, 0.6, 0.12, body, 0.4, 0.1, [0, 0.68, 0.5], [-0.25, 0, 0]);
  k.cyl(0.02, 0.02, 0.62, 6, '#888888', 0.4, 0.8, [0, 1.02, 0.56], [0, 0, Math.PI / 2]);
  k.box(0.14, 0.16, 0.06, '#e8e8e0', 0.2, 0.1, [0, 0.9, 0.6]);
  return k.build();
}

/** Terrace planter: wooden trough with a shrub and red geraniums. */
function planterGeo() {
  const k = new Kit();
  k.box(0.9, 0.4, 0.38, '#6e4d31', 0.8, 0, [0, 0.2, 0]);
  for (let i = 0; i < 5; i++) k.add(new THREE.IcosahedronGeometry(0.2, 1), i % 2 ? '#2d5622' : '#3c6a2a', 0.85, 0, [-0.32 + i * 0.16, 0.5 + (i % 2) * 0.05, 0], [i, i * 0.7, 0], [1, 0.8, 0.9]);
  for (let i = 0; i < 9; i++) k.add(new THREE.IcosahedronGeometry(0.045, 0), i % 3 ? '#c2152b' : '#e8e3d9', 0.7, 0, [-0.36 + i * 0.09, 0.63 + 0.05 * Math.sin(i * 2.1), 0.11 * Math.cos(i * 1.7)]);
  return k.build();
}

const GARMENTS = [
  ['#f2efe6', '#1f3b73', '#c23b33', '#e8c35a', '#7aa6c8', '#2c2c2e', '#e9a7b8', '#5b8c5a'],
  ['#ffffff', '#ffffff', '#86c5d8', '#f4d6c6', '#0f5c8c', '#d94f3d', '#f7e7a1', '#b8b8bd'],
  ['#3a3f4b', '#6a4b3a', '#c9b49a', '#2f5d50', '#8e2b3d', '#d8d2c4', '#4b6a8e', '#e07a3f'],
];

/** Shop clothes rail on castors, a dozen garments on hangers (colour set = variant). */
function railGeo(variant: number) {
  const k = new Kit(), CH = '#c7cacd', set = GARMENTS[variant % GARMENTS.length];
  for (const x of [-0.7, 0.7]) {
    k.cyl(0.015, 0.015, 1.5, 6, CH, 0.25, 0.9, [x, 0.8, 0]);
    k.box(0.04, 0.03, 0.5, CH, 0.25, 0.9, [x, 0.06, 0]);
    for (const z of [-0.22, 0.22]) k.cyl(0.03, 0.03, 0.03, 8, '#202020', 0.6, 0, [x, 0.03, z], [0, 0, Math.PI / 2]);
  }
  k.cyl(0.013, 0.013, 1.44, 6, CH, 0.25, 0.9, [0, 1.55, 0], [0, 0, Math.PI / 2]);
  for (let i = 0; i < 13; i++) {
    const x = -0.62 + i * 0.103, h = 0.7 + ((i * 37) % 5) * 0.06, c = set[(i * 3 + variant) % set.length];
    k.box(0.035, h, 0.44, c, 0.85, 0, [x, 1.5 - h / 2, 0], [0, (((i * 13) % 7) - 3) * 0.03, 0]);
    k.box(0.01, 0.06, 0.3, '#8a8d90', 0.4, 0.6, [x, 1.53, 0]);
  }
  return k.build();
}

/** Beach-towel stand: an A-frame with striped towels hung over three bars on each face. */
function towelStandGeo(variant: number) {
  const k = new Kit(), set = GARMENTS[(variant + 1) % GARMENTS.length];
  for (const s of [-1, 1]) for (const x of [-0.5, 0.5]) k.box(0.03, 1.75, 0.03, '#b9bcbf', 0.3, 0.85, [x, 0.85, s * 0.28], [s * -0.17, 0, 0]);
  for (let r = 0; r < 3; r++) for (const s of [-1, 1]) {
    const y = 1.55 - r * 0.48, z = s * (0.05 + r * 0.08);
    for (let st = 0; st < 5; st++) k.box(0.92, 0.12, 0.012, set[(r * 5 + st + (s > 0 ? 2 : 0)) % set.length], 0.9, 0, [0, y - 0.06 - st * 0.12, z + s * 0.01], [s * -0.17, 0, 0]);
  }
  return k.build();
}

/** Dressed shop mannequin (headless dress form) on a chrome stand. */
function mannequinGeo(variant: number) {
  const k = new Kit(), skin = '#e9e6e1', set = GARMENTS[variant % GARMENTS.length], c = set[(variant * 2 + 1) % set.length];
  k.cyl(0.18, 0.2, 0.025, 16, '#c7cacd', 0.25, 0.9, [0, 0.0125, 0]);
  k.cyl(0.015, 0.015, 0.5, 6, '#c7cacd', 0.25, 0.9, [0, 0.27, 0]);
  k.add(new THREE.CapsuleGeometry(0.15, 0.42, 4, 12), skin, 0.4, 0, [0, 1.22, 0], [0, 0, 0], [1.05, 1, 0.72]);
  k.cyl(0.045, 0.055, 0.12, 10, skin, 0.4, 0, [0, 1.62, 0]);
  k.add(new THREE.SphereGeometry(0.1, 12, 8), skin, 0.4, 0, [0, 1.75, 0], [0, 0, 0], [0.85, 1.1, 0.95]);
  // dress over the torso and a skirt flaring down
  k.add(new THREE.CapsuleGeometry(0.16, 0.36, 4, 12), c, 0.85, 0, [0, 1.2, 0], [0, 0, 0], [1.08, 1, 0.76]);
  k.add(new THREE.CylinderGeometry(0.18, 0.32, 0.55, 14, 1, true), c, 0.85, 0, [0, 0.78, 0], [0, 0, 0], [1, 1, 0.8]);
  return k.build();
}

/** Wicker baskets of rolled beach mats and hats. */
function basketGeo() {
  const k = new Kit(), WK = '#a67c4a';
  k.cyl(0.32, 0.26, 0.38, 14, WK, 0.95, 0, [0, 0.19, 0]);
  k.add(new THREE.TorusGeometry(0.31, 0.025, 6, 16), '#8d6638', 0.9, 0, [0, 0.38, 0], [Math.PI / 2, 0, 0]);
  const c = ['#2a6fb0', '#e6b91e', '#c23b33', '#5b8c5a', '#f2efe6', '#e07a3f', '#7d3c98'];
  for (let i = 0; i < 7; i++) { const a = i * 0.9; k.cyl(0.05, 0.05, 0.75, 8, c[i], 0.9, 0, [Math.cos(a) * 0.16, 0.5, Math.sin(a) * 0.16], [Math.sin(a) * 0.18, 0, Math.cos(a) * 0.18]); }
  k.cyl(0.1, 0.22, 0.08, 16, '#e3cf9a', 0.95, 0, [0.42, 0.04, 0.05]);
  k.cyl(0.1, 0.1, 0.1, 16, '#e3cf9a', 0.95, 0, [0.42, 0.12, 0.05]);
  return k.build();
}

/** A-frame menu board (chalkboard). */
function menuBoardGeo() {
  const k = new Kit();
  for (const s of [-1, 1]) {
    k.box(0.55, 0.85, 0.025, '#5a3b22', 0.7, 0, [0, 0.42, s * 0.12], [s * 0.15, 0, 0]);
    k.box(0.46, 0.7, 0.005, '#1d2420', 0.85, 0, [0, 0.45, s * 0.137], [s * 0.15, 0, 0]);
  }
  return k.build();
}

// ---------------------------------------------------------------------------------------------------------
// Placement helpers.

function pip(x: number, z: number, p: Float32Array): boolean {
  let c = false;
  for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) {
    const xi = p[i], zi = p[i + 1], xj = p[j], zj = p[j + 1];
    if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) c = !c;
  }
  return c;
}

interface Edge { b: Building; px: number; pz: number; tx: number; tz: number; nx: number; nz: number; len: number; t: number; d: number }

export function buildingIndex(bs: Building[]) {
  const C = 24, grid = new Map<number, Building[]>();
  const key = (cx: number, cz: number) => cx * 73856093 ^ cz * 19349663;
  for (const b of bs) {
    let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
    for (let i = 0; i < b.pts.length; i += 2) { x0 = Math.min(x0, b.pts[i]); x1 = Math.max(x1, b.pts[i]); z0 = Math.min(z0, b.pts[i + 1]); z1 = Math.max(z1, b.pts[i + 1]); }
    for (let cz = Math.floor(z0 / C); cz <= Math.floor(z1 / C); cz++) for (let cx = Math.floor(x0 / C); cx <= Math.floor(x1 / C); cx++) {
      const k = key(cx, cz); let l = grid.get(k); if (!l) grid.set(k, (l = [])); l.push(b);
    }
  }
  const near = (x: number, z: number, r: number) => {
    const out = new Set<Building>();
    for (let cz = Math.floor((z - r) / C); cz <= Math.floor((z + r) / C); cz++) for (let cx = Math.floor((x - r) / C); cx <= Math.floor((x + r) / C); cx++) for (const b of grid.get(key(cx, cz)) ?? []) out.add(b);
    return out;
  };
  const inside = (x: number, z: number) => { for (const b of grid.get(key(Math.floor(x / C), Math.floor(z / C))) ?? []) if (pip(x, z, b.pts)) return b; return null; };
  /** Nearest building wall to a point: the closest point on it, the wall direction and its outward normal. */
  const nearestEdge = (x: number, z: number, maxD: number): Edge | null => {
    let best: Edge | null = null;
    for (const b of near(x, z, maxD)) {
      const n = b.pts.length / 2;
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n;
        const ax = b.pts[i * 2], az = b.pts[i * 2 + 1], bx = b.pts[j * 2], bz = b.pts[j * 2 + 1];
        const dx = bx - ax, dz = bz - az, len = Math.hypot(dx, dz);
        if (len < 1.5) continue;
        const tx = dx / len, tz = dz / len;
        const t = Math.max(0, Math.min(len, (x - ax) * tx + (z - az) * tz));
        const px = ax + tx * t, pz = az + tz * t, d = Math.hypot(x - px, z - pz);
        if (d >= (best?.d ?? maxD)) continue;
        let nx = -tz, nz = tx;
        if (pip(ax + tx * len * 0.5 + nx * 0.3, az + tz * len * 0.5 + nz * 0.3, b.pts)) { nx = -nx; nz = -nz; }
        best = { b, px, pz, tx, tz, nx, nz, len, t, d };
      }
    }
    return best;
  };
  return { inside, nearestEdge };
}

/** Nearest point on any mapped way (roads, streets, footpaths): to face benches and shelters onto the street. */
function wayIndex(world: World) {
  const C = 20, grid = new Map<number, number[]>();
  const key = (cx: number, cz: number) => cx * 73856093 ^ cz * 19349663;
  const segs: number[] = [], segW: number[] = [];
  for (const r of world.roads) for (let i = 0; i < r.pts.length / 2 - 1; i++) {
    const s = segs.length / 4;
    segs.push(r.pts[i * 2], r.pts[i * 2 + 1], r.pts[i * 2 + 2], r.pts[i * 2 + 3]);
    segW.push(r.drivable ? r.width : 0);
    const x0 = Math.min(r.pts[i * 2], r.pts[i * 2 + 2]), x1 = Math.max(r.pts[i * 2], r.pts[i * 2 + 2]);
    const z0 = Math.min(r.pts[i * 2 + 1], r.pts[i * 2 + 3]), z1 = Math.max(r.pts[i * 2 + 1], r.pts[i * 2 + 3]);
    for (let cz = Math.floor(z0 / C); cz <= Math.floor(z1 / C); cz++) for (let cx = Math.floor(x0 / C); cx <= Math.floor(x1 / C); cx++) {
      const k = key(cx, cz); let l = grid.get(k); if (!l) grid.set(k, (l = [])); l.push(s);
    }
  }
  return (x: number, z: number) => {
    let bd = Infinity, bx = x, bz = z, tx = 1, tz = 0, width = 0;
    for (let cz = Math.floor(z / C) - 1; cz <= Math.floor(z / C) + 1; cz++) for (let cx = Math.floor(x / C) - 1; cx <= Math.floor(x / C) + 1; cx++) for (const s of grid.get(key(cx, cz)) ?? []) {
      const ax = segs[s * 4], az = segs[s * 4 + 1], dx = segs[s * 4 + 2] - ax, dz = segs[s * 4 + 3] - az, l2 = dx * dx + dz * dz;
      if (l2 < 1e-6) continue;
      const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2));
      const px = ax + dx * t, pz = az + dz * t, d = Math.hypot(x - px, z - pz);
      if (d < bd) { bd = d; bx = px; bz = pz; const l = Math.sqrt(l2); tx = dx / l; tz = dz / l; width = segW[s]; }
    }
    return { d: bd, x: bx, z: bz, tx, tz, width };
  };
}

// ---------------------------------------------------------------------------------------------------------
// Instancing with distance culling: every kind keeps all its placements; each refresh writes only those within
// range of the camera into the GPU buffer (one draw call per kind, shadows included).

class Batch {
  mesh!: THREE.InstancedMesh;
  private m: number[] = [];
  private c: number[] = [];
  private xz: number[] = [];
  private tinted = false;
  constructor(private geo: THREE.BufferGeometry, private mat: THREE.Material, private range: number, private shadow = true) {}
  add(x: number, y: number, z: number, yaw: number, tint?: THREE.Color, scale = 1) {
    const mm = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(THREE.Object3D.DEFAULT_UP, yaw), new THREE.Vector3(scale, scale, scale));
    this.m.push(...mm.elements);
    this.xz.push(x, z);
    const t = tint ?? new THREE.Color(1, 1, 1);
    if (tint) this.tinted = true;
    this.c.push(t.r, t.g, t.b);
  }
  get size() { return this.xz.length / 2; }
  get spots() { return this.xz; }
  /** Placement i as a matrix (breakables: where it stands, to spawn a loose copy). */
  matrix(i: number) { return new THREE.Matrix4().fromArray(this.m, i * 16); }
  private cx = 0; private cz = 0;
  /** Remove placement i from view for good (knocked loose: a physics copy takes over). */
  hide(i: number) { for (let e = 0; e < 16; e++) this.m[i * 16 + e] = 0; this.xz[i * 2] = 1e9; if (this.mesh) this.cull(this.cx, this.cz); }
  get geometry() { return this.geo; }
  get material() { return this.mat; }
  finish(group: THREE.Group, name: string) {
    const n = Math.max(1, this.size);
    this.mesh = new THREE.InstancedMesh(this.geo, this.mat, n);
    this.mesh.name = name;
    this.mesh.count = 0;
    this.mesh.frustumCulled = false;
    this.mesh.castShadow = this.shadow; this.mesh.receiveShadow = true;
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    if (this.tinted) { this.mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3); this.mesh.instanceColor.setUsage(THREE.DynamicDrawUsage); }
    group.add(this.mesh);
  }
  cull(cx: number, cz: number) {
    this.cx = cx; this.cz = cz;
    const r2 = this.range * this.range, im = this.mesh.instanceMatrix.array as Float32Array, ic = this.mesh.instanceColor?.array as Float32Array | undefined;
    let k = 0;
    for (let i = 0; i < this.size; i++) {
      const dx = this.xz[i * 2] - cx, dz = this.xz[i * 2 + 1] - cz;
      if (dx * dx + dz * dz > r2) continue;
      for (let e = 0; e < 16; e++) im[k * 16 + e] = this.m[i * 16 + e];
      if (ic) { ic[k * 3] = this.c[i * 3]; ic[k * 3 + 1] = this.c[i * 3 + 1]; ic[k * 3 + 2] = this.c[i * 3 + 2]; }
      k++;
    }
    this.mesh.count = k;
    this.mesh.instanceMatrix.needsUpdate = true;
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
  }
}

// ---------------------------------------------------------------------------------------------------------

export interface StreetLife {
  group: THREE.Group;
  update(camera: THREE.Vector3): void;
  /** The view camera (set by main.ts): parked-car chunks off screen are not drawn. */
  camera?: THREE.Camera;
  counts: Record<string, number>;
  /** Placements of one kind as x,z pairs (tests and debugging). */
  where(kind: string): number[];
  /** Every terrace chair: where to sit (y = ground), facing its table (yaw), and that table. */
  seats: Seat[];
  /** Small furniture a vehicle can knock loose (see breakables.ts). */
  breakables: BreakableSpot[];
}
export interface BreakableSpot {
  kind: string; i: number; x: number; y: number; z: number; yaw: number;
  hx: number; hy: number; hz: number; mass: number; thr: number;
  collider: RAPIER.Collider | null;
  batch: { matrix(i: number): THREE.Matrix4; hide(i: number): void; geometry: THREE.BufferGeometry; material: THREE.Material };
}
/** A terrace chair: its origin on the ground (x, y, z), the way it faces (yaw: towards its table), the chair's own
 *  turn as placed (cyaw: yaw plus the random skew it was set down with; the sitter follows the chair), the seat top
 *  above the ground (sh) and where the backrest's front face meets the seat, along the chair's facing (back, m, < 0),
 *  and its table (tx, ty, tz). */
export interface Seat { x: number; y: number; z: number; yaw: number; cyaw: number; sh: number; back: number; tx: number; ty: number; tz: number }

type GroundAt = (x: number, z: number) => number;

/**
 * Walking-surface height: the top of the raised sidewalk slabs where there are some (their collider
 * triangles, bucketed on a 4 m grid), the LiDAR terrain everywhere else.
 */
export function walkSurface(terrain: Terrain, solids: { verts: Float32Array; idx: Uint32Array }[]): GroundAt {
  const C = 4, grid = new Map<number, number[]>();
  const key = (cx: number, cz: number) => cx * 73856093 ^ cz * 19349663;
  const tri: number[] = [];                 // 9 floats per triangle: a, b, c (x, y, z)
  for (const s of solids) {
    const v = s.verts, ix = s.idx;
    for (let t = 0; t < ix.length; t += 3) {
      const id = tri.length / 9;
      for (let k = 0; k < 3; k++) { const o = ix[t + k] * 3; tri.push(v[o], v[o + 1], v[o + 2]); }
      const o = id * 9;
      const x0 = Math.min(tri[o], tri[o + 3], tri[o + 6]), x1 = Math.max(tri[o], tri[o + 3], tri[o + 6]);
      const z0 = Math.min(tri[o + 2], tri[o + 5], tri[o + 8]), z1 = Math.max(tri[o + 2], tri[o + 5], tri[o + 8]);
      for (let cz = Math.floor(z0 / C); cz <= Math.floor(z1 / C); cz++) for (let cx = Math.floor(x0 / C); cx <= Math.floor(x1 / C); cx++) {
        const k = key(cx, cz); let l = grid.get(k); if (!l) grid.set(k, (l = [])); l.push(id);
      }
    }
  }
  return (x, z) => {
    let y = terrain.heightAt(x, z);
    const l = grid.get(key(Math.floor(x / C), Math.floor(z / C)));
    if (!l) return y;
    for (const id of l) {
      const o = id * 9;
      const ax = tri[o], az = tri[o + 2], bx = tri[o + 3], bz = tri[o + 5], cx = tri[o + 6], cz = tri[o + 8];
      const d = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz);
      if (Math.abs(d) < 1e-9) continue;   // vertical faces (kerb fronts)
      const w0 = ((bz - cz) * (x - cx) + (cx - bx) * (z - cz)) / d, w1 = ((cz - az) * (x - cx) + (ax - cx) * (z - cz)) / d, w2 = 1 - w0 - w1;
      if (w0 < -1e-4 || w1 < -1e-4 || w2 < -1e-4) continue;
      const h = w0 * tri[o + 1] + w1 * tri[o + 4] + w2 * tri[o + 7];
      // Only surfaces at foot level (kerb tops, sidewalk slabs), never anything overhead.
      if (h > y && h < y + 0.6) y = h;
    }
    return y;
  };
}

/** Seeded random from a position (stable layouts between runs). */
function rng(seed: number) { let s = (seed >>> 0) || 1; return () => { s = (Math.imul(s ^ (s >>> 15), 0x2c1b3c6d) + 0x9e3779b9) >>> 0; return hash01(s); }; }

/** Real tree trunks on a 4 m grid: is there one within r of (x, z), or inside an oriented box? */
function trunkIndex(t?: { n: number; x: Float32Array; z: Float32Array }) {
  const C = 4, grid = new Map<number, number[]>();
  const key = (cx: number, cz: number) => cx * 73856093 ^ cz * 19349663;
  if (t) for (let i = 0; i < t.n; i++) { const k = key(Math.floor(t.x[i] / C), Math.floor(t.z[i] / C)); let l = grid.get(k); if (!l) grid.set(k, (l = [])); l.push(i); }
  const each = (x: number, z: number, r: number, f: (tx: number, tz: number) => boolean) => {
    if (!t) return false;
    for (let cz = Math.floor((z - r) / C); cz <= Math.floor((z + r) / C); cz++) for (let cx = Math.floor((x - r) / C); cx <= Math.floor((x + r) / C); cx++)
      for (const i of grid.get(key(cx, cz)) ?? []) if (f(t.x[i], t.z[i])) return true;
    return false;
  };
  return {
    near: (x: number, z: number, r: number) => each(x, z, r, (tx, tz) => Math.hypot(tx - x, tz - z) < r),
    /** Any trunk inside the box centred at (x, z), turned by yaw, half-sizes hx (local x) and hz (local z)? */
    inBox: (x: number, z: number, yaw: number, hx: number, hz: number) => {
      const c = Math.cos(yaw), s = Math.sin(yaw);
      return each(x, z, Math.hypot(hx, hz), (tx, tz) => {
        const dx = tx - x, dz = tz - z;
        const lx = dx * c - dz * s, lz = dx * s + dz * c;   // world -> local (inverse of the yaw turn)
        return Math.abs(lx) < hx && Math.abs(lz) < hz;
      });
    },
  };
}

export async function buildStreetLife(world: World, terrain: Terrain, groundAt: GroundAt, phys?: Physics, trunks?: { n: number; x: Float32Array; z: Float32Array }): Promise<StreetLife> {
  const group = new THREE.Group();
  group.name = 'streetlife';
  const idx = buildingIndex(world.buildings);
  // Rua Teófilo Braga's tiled paving (not calçada: cream tiles, pink grid, iron drain).
  const paving = buildPaving(world, terrain, idx.inside);
  if (paving) group.add(paving);
  const way = wayIndex(world);
  const net = roadNetwork(world);
  const trees = trunkIndex(trunks);
  const play = world.play;
  const inPlay = (x: number, z: number) => x > play.minx && x < play.maxx && z > play.minz && z < play.maxz;
  /** Signed distance to the asphalt of the drivable roads (negative on the road). */
  const sdf = (x: number, z: number) => net.sdfOthers(x, z, -1);
  const onAsphalt = (x: number, z: number, margin: number) => sdf(x, z) < margin;
  /** Unit direction away from the asphalt. */
  const away = (x: number, z: number): [number, number] => {
    const e = 0.2, gx = sdf(x + e, z) - sdf(x - e, z), gz = sdf(x, z + e) - sdf(x, z - e), l = Math.hypot(gx, gz);
    return l > 1e-6 ? [gx / l, gz / l] : [0, 0];
  };
  /** Slide a point across the kerb until it is `target` m from the asphalt edge (negative = on the road). */
  const toEdge = (x: number, z: number, target: number): [number, number] => {
    for (let i = 0; i < 30; i++) {
      const d = sdf(x, z);
      if (Math.abs(d - target) < 0.04) break;
      const [gx, gz] = away(x, z);
      if (!gx && !gz) break;
      const s = Math.max(-0.7, Math.min(0.7, target - d));
      x += gx * s; z += gz * s;
    }
    return [x, z];
  };
  const solid = phys ? (x: number, y: number, z: number, yaw: number, hx: number, hy: number, hz: number) => {
    const q = new THREE.Quaternion().setFromAxisAngle(THREE.Object3D.DEFAULT_UP, yaw);
    return phys.world.createCollider(phys.R.ColliderDesc.cuboid(hx, hy, hz).setTranslation(x, y + hy, z).setRotation({ x: q.x, y: q.y, z: q.z, w: q.w }));
  } : (..._a: number[]): RAPIER.Collider | null => null;
  const breakables: BreakableSpot[] = [];
  const brk = (kind: string, b: Batch, x: number, y: number, z: number, yaw: number, hx: number, hy: number, hz: number, mass: number, thr: number, collider: RAPIER.Collider | null = null) =>
    breakables.push({ kind, i: b.size - 1, x, y, z, yaw, hx, hy, hz, mass, thr, collider, batch: b });

  // Materials and kinds.
  const solidMat = propMaterial(), twoSided = propMaterial({ side: THREE.DoubleSide }), glassMat = propMaterial({ transparent: true, opacity: 0.28 });
  glassMat.depthWrite = false;
  const shelter = shelterGeo();
  const B = {
    bench: new Batch(benchGeo(), solidMat, 140),
    bin: new Batch(binGeo(), solidMat, 110),
    table: new Batch(tableGeo(), solidMat, 120),
    parasol: new Batch(parasolGeo(), twoSided, 170),
    kiosk: new Batch(kioskGeo(), twoSided, 220),
    rack: new Batch(bikeRackGeo(), solidMat, 110),
    eco: new Batch(ecopontoGeo(), solidMat, 170),
    shelter: new Batch(shelter.frame, solidMat, 200),
    glass: new Batch(shelter.glass, glassMat, 200, false),
    stop: new Batch(stopPoleGeo(), solidMat, 140),
    post: new Batch(postboxGeo(), solidMat, 120),
    phone: new Batch(phoneGeo(), solidMat, 120),
    fountain: new Batch(fountainGeo(), solidMat, 120),
    planter: new Batch(planterGeo(), solidMat, 120),
    menu: new Batch(menuBoardGeo(), solidMat, 90),
    rail0: new Batch(railGeo(0), solidMat, 100), rail1: new Batch(railGeo(1), solidMat, 100), rail2: new Batch(railGeo(2), solidMat, 100),
    towel0: new Batch(towelStandGeo(0), solidMat, 100), towel1: new Batch(towelStandGeo(1), solidMat, 100),
    dummy0: new Batch(mannequinGeo(0), solidMat, 90), dummy1: new Batch(mannequinGeo(1), solidMat, 90), dummy2: new Batch(mannequinGeo(2), solidMat, 90),
    basket: new Batch(basketGeo(), solidMat, 80),
    bollard: new Batch(bollardGeo(), solidMat, 110),
    scooter: new Batch(scooterGeo(), solidMat, 110),
  };
  // Café chair: Poly Haven "Plastic Monobloc Chair 01" (CC0), the white plastic chair of every esplanada.
  let chair: Batch | null = null;
  try {
    const gl = await new GLTFLoader().loadAsync('/assets/props/plastic_monobloc_chair_01/plastic_monobloc_chair_01.gltf');
    gl.scene.updateMatrixWorld(true);
    const geos: THREE.BufferGeometry[] = []; let mat: THREE.Material | null = null;
    gl.scene.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh) return; const g = m.geometry.clone(); g.applyMatrix4(m.matrixWorld); for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k); geos.push(g); mat ??= m.material as THREE.Material; });
    const g = mergeGeometries(geos, false)!;
    g.computeBoundingBox(); g.translate(0, -g.boundingBox!.min.y, 0);
    chair = new Batch(g, mat!, 110);
  } catch (e) { console.warn('streetlife: chair model', e); }

  const counts: Record<string, number> = {};
  const count = (k: string) => { counts[k] = (counts[k] ?? 0) + 1; };

  // ---- OSM street furniture at its surveyed spot, facing the nearest street ----
  for (const p of world.props) {
    if (!inPlay(p.x, p.z) || idx.inside(p.x, p.z)) continue;
    if (p.kind === 'bin' && Math.hypot(p.x + 252.8, p.z - 36.5) < 1.5) continue;   // not there in Street View (May 2026): the Escola de Hotelaria corner has its own bin
    let x = p.x, z = p.z;
    // Mapped a little into the carriageway: small furniture goes back onto the pavement behind the kerb.
    if (['bench', 'bin', 'postbox', 'phone', 'fountain'].includes(p.kind) && sdf(x, z) < 0.45) [x, z] = toEdge(x, z, 0.6);
    const w = way(x, z);
    // Face the street: the way runs along tx,tz; turn to face it (away from the nearest wall if on it).
    let fx = w.x - x, fz = w.z - z;
    const fl = Math.hypot(fx, fz);
    if (fl < 0.4) { fx = -w.tz; fz = w.tx; } else { fx /= fl; fz /= fl; }
    // snap to the way's perpendicular so rows of benches line up
    const side = Math.sign(fx * -w.tz + fz * w.tx) || 1;
    const yaw = Math.atan2(-w.tz * side, w.tx * side);
    const y = groundAt(x, z);
    const along = Math.atan2(w.tx, w.tz);
    switch (p.kind) {
      case 'bench': B.bench.add(x, y, z, yaw); brk('bench', B.bench, x, y, z, yaw, 0.9, 0.42, 0.28, 40, 4, solid(x, y, z, yaw, 0.9, 0.42, 0.28)); count('bench'); break;
      case 'bin': B.bin.add(x, y, z, yaw); brk('bin', B.bin, x, y, z, yaw, 0.25, 0.5, 0.25, 15, 2.5, solid(x, y, z, yaw, 0.25, 0.5, 0.25)); count('bin'); break;
      case 'bikerack': {
        // On the road: in the parking lane against the kerb; otherwise where mapped.
        if (sdf(x, z) < 0.3) [x, z] = w.width >= 8.4 ? toEdge(x, z, -0.55) : toEdge(x, z, 0.75);
        B.rack.add(x, groundAt(x, z), z, along + Math.PI / 2); count('bikerack'); break;
      }
      case 'recycling': {
        // Ecopontos stand in a parking bay against the kerb on wide streets (clear of the traffic lane),
        // on the pavement behind the kerb on narrow ones, openings towards the pavement.
        let ey = yaw;
        if (sdf(x, z) < 0.8) {
          const wide = w.width >= 8.4;
          [x, z] = toEdge(x, z, wide ? -0.7 : 0.8);
          const [gx, gz] = away(x, z);
          if (!wide && idx.inside(x + gx * 0.75, z + gz * 0.75)) [x, z] = toEdge(x, z, -0.7);
          if (gx || gz) ey = Math.atan2(gx, gz);
        }
        const gy = groundAt(x, z);
        B.eco.add(x, gy, z, ey); solid(x, gy, z, ey, 2.0, 0.74, 0.6); count('recycling'); break;
      }
      case 'busstop': {
        // Shelter set back from the kerb with its open side to the road, slid along the kerb to clear
        // the real trees; where no spot is clear only the stop pole stands.
        // stops Street View shows with a pole only, no shelter (bus-stop pass, 9 Dec 2026: data/sv-look bus_*)
        let done = POLE_ONLY.some(([px, pz]) => Math.hypot(px - x, pz - z) < 4);
        if (!done) for (const shift of [0, 1, -1, 2, -2, 3, -3, 4, -4]) {
          let sx = x - fx * 0.6 + w.tx * shift, sz = z - fz * 0.6 + w.tz * shift;
          if (sdf(sx, sz) < 0.95) [sx, sz] = toEdge(sx, sz, 0.95);
          if (idx.inside(sx, sz) || trees.inBox(sx, sz, yaw, 2.1, 0.95)) continue;
          // the back must not go into a wall
          if (idx.inside(sx - fx * 0.8, sz - fz * 0.8) || idx.inside(sx - fx * 0.8 + w.tx * 1.8, sz - fz * 0.8 + w.tz * 1.8) || idx.inside(sx - fx * 0.8 - w.tx * 1.8, sz - fz * 0.8 - w.tz * 1.8)) continue;
          const sy = groundAt(sx, sz);
          B.shelter.add(sx, sy, sz, yaw); B.glass.add(sx, sy, sz, yaw);
          solid(sx, sy, sz, yaw, 1.85, 1.25, 0.1);
          done = true; break;
        }
        const poleOnly = POLE_ONLY.some(([px, pz]) => Math.hypot(px - x, pz - z) < 4);
        if (!done || poleOnly) { let sx = x, sz = z; if (sdf(sx, sz) < 0.5) [sx, sz] = toEdge(sx, sz, 0.5); B.stop.add(sx, groundAt(sx, sz), sz, yaw); }
        count(done && !poleOnly ? 'busstop' : 'busstop-pole'); break;
      }
      case 'postbox': B.post.add(x, y, z, yaw); solid(x, y, z, yaw, 0.24, 0.62, 0.24); count('postbox'); break;
      case 'phone': B.phone.add(x, y, z, yaw); solid(x, y, z, yaw, 0.38, 1.1, 0.3); count('phone'); break;
      case 'fountain': B.fountain.add(x, y, z, yaw); solid(x, y, z, yaw, 0.25, 0.5, 0.35); count('fountain'); break;
      default: break;
    }
  }

  // ---- Kiosks standing in the open (OSM shop=kiosk outside any building) ----
  for (const s of world.shops) {
    if (s.kind !== 'kiosk' || !inPlay(s.x, s.z) || idx.inside(s.x, s.z) || onAsphalt(s.x, s.z, 1.6)) continue;
    if (Math.hypot(s.x - FAROL_KIOSK_OSM[0], s.z - FAROL_KIOSK_OSM[1]) < 2) continue;   // Quiosque O Farol: built in full (landmarks/quiosqueFarol.ts)
    const w = way(s.x, s.z);
    const yaw = Math.atan2(w.x - s.x, w.z - s.z);
    const y = groundAt(s.x, s.z);
    B.kiosk.add(s.x, y, s.z, yaw); solid(s.x, y, s.z, yaw, 1.42, 1.1, 1.02); count('kiosk');
  }

  // ---- Terraces (esplanadas) in front of the real cafés, restaurants and bars ----
  const seats: Seat[] = [];
  const TERRACE = new Set(['cafe', 'restaurant', 'bar', 'pub', 'ice_cream', 'pastry', 'fast_food', 'bakery', 'confectionery']);
  const taken = new Set<number>();
  const cellK = (x: number, z: number) => Math.floor(x / 0.9) * 73856093 ^ Math.floor(z / 0.9) * 19349663;
  const free = (x: number, z: number, r: number) => {
    for (let dz = -r; dz <= r; dz += 0.9) for (let dx = -r; dx <= r; dx += 0.9) if (taken.has(cellK(x + dx, z + dz))) return false;
    return true;
  };
  const occupy = (x: number, z: number, r: number) => { for (let dz = -r; dz <= r; dz += 0.45) for (let dx = -r; dx <= r; dx += 0.45) taken.add(cellK(x + dx, z + dz)); };
  const parasolAt: [number, number][] = [];
  // Mostly white monoblocs; the praça also has terraces with red ones (photos), and a few dark/green sets.
  const CHAIR_TINTS = [new THREE.Color(1, 1, 1), new THREE.Color(1, 1, 1), new THREE.Color(1, 1, 1), new THREE.Color(0.96, 0.95, 0.92), new THREE.Color(0.78, 0.07, 0.05), new THREE.Color(0.26, 0.32, 0.26), new THREE.Color(0.36, 0.25, 0.18), new THREE.Color(0.2, 0.2, 0.21)];
  const PARASOL_TINTS = [new THREE.Color(1, 1, 1), new THREE.Color(1, 1, 1), new THREE.Color(1, 1, 1), new THREE.Color(0.95, 0.9, 0.8), new THREE.Color(0.78, 0.72, 0.62)];
  for (const s of world.shops) {
    if (!TERRACE.has(s.kind) || !inPlay(s.x, s.z)) continue;
    if (handMadeEsplanada(s.x, s.z)) continue;   // modelled from the real one in landmarks/esplanadas.ts
    const r = rng(Math.floor(s.x * 31 + s.z * 977));
    if ((s.kind === 'bakery' || s.kind === 'confectionery') && r() < 0.5) continue;
    const e = idx.nearestEdge(s.x, s.z, 12);
    if (!e) continue;
    // How far out the pavement goes in front of this wall (stop at asphalt or the next building).
    const depthAt = (px: number, pz: number) => {
      for (let d = 0.6; d <= 7.5; d += 0.2) { const x = px + e.nx * d, z = pz + e.nz * d; if (onAsphalt(x, z, 0.55) || idx.inside(x, z)) return d - 0.25; }
      return 7.5;
    };
    const depth = Math.min(depthAt(e.px, e.pz), 6.5);
    if (depth < 1.6) continue;
    const chairs = chair && r() < 0.92;
    const span = Math.min(e.len - 0.8, 3.5 + r() * 5.5);
    const t0 = Math.max(0.4, Math.min(e.len - 0.4 - span, e.t - span / 2));
    const rows = depth >= 4.6 ? 2 : 1;
    const parasols = depth >= 2.3 && r() < 0.8;
    const pTint = PARASOL_TINTS[Math.floor(r() * PARASOL_TINTS.length)];
    const cTint = CHAIR_TINTS[Math.floor(r() * CHAIR_TINTS.length)];
    const yawWall = Math.atan2(e.tx, e.tz);
    let placed = 0;
    for (let row = 0; row < rows; row++) {
      const d = depth < 2.4 ? 0.75 : rows === 1 ? Math.min(depth * 0.5, 2.2) : 1.3 + row * 2.0;
      for (let u = t0 + 0.9; u <= t0 + span - 0.6; u += 2.0) {
        const ax = e.px + e.tx * (u - e.t), az = e.pz + e.tz * (u - e.t);
        const x = ax + e.nx * d, z = az + e.nz * d;
        if (!inPlay(x, z) || onAsphalt(x, z, 0.9) || idx.inside(x, z) || !free(x, z, 0.9) || trees.near(x, z, 0.8)) continue;
        occupy(x, z, 0.95);
        const y = groundAt(x, z);
        const tyaw = yawWall + (r() - 0.5) * 0.12;
        B.table.add(x, y, z, tyaw);
        brk('table', B.table, x, y, z, tyaw, 0.36, 0.38, 0.36, 12, 2.5, solid(x, y, z, yawWall, 0.36, 0.38, 0.36));
        placed++;
        if (chair && chairs) {
          // two chairs along the wall-parallel sides (narrow pavements) or four round the table
          const four = depth >= 2.4 && r() < 0.75;
          const offs: [number, number][] = four ? [[0.62, 0], [-0.62, 0], [0, 0.62], [0, -0.62]] : [[0.62, 0], [-0.62, 0]];
          for (const [ou, ov] of offs) {
            if (r() < 0.12) continue;                       // a chair taken to another table
            const pull = 1 + r() * 0.25;
            const cx = x + (e.tx * ou + e.nx * ov) * pull, cz = z + (e.tz * ou + e.nz * ov) * pull;
            if (idx.inside(cx, cz) || onAsphalt(cx, cz, 0.3) || trees.near(cx, cz, 0.45)) continue;
            const face = Math.atan2(x - cx, z - cz) + (r() - 0.5) * 0.5;
            chair.add(cx, groundAt(cx, cz), cz, face, cTint);
            brk('chair', chair, cx, groundAt(cx, cz), cz, face, 0.25, 0.4, 0.25, 4, 1.5);
            // monobloc (measured on the glTF): seat top 0.45 m, backrest meets the seat 0.26 m behind the origin
            seats.push({ x: cx, y: groundAt(cx, cz), z: cz, yaw: Math.atan2(x - cx, z - cz), cyaw: face, sh: 0.45, back: -0.26, tx: x, ty: y, tz: z });
          }
        }
        if (parasols && (placed % 2 === 1 || depth < 3)) {
          // Between two tables, far enough from the wall for the 2.6 m canopy, clear of trees, other parasols
          // and the walls round the corner.
          const pd = Math.max(d, 1.4), px = ax + e.tx * 0.95 + e.nx * pd, pz = az + e.tz * 0.95 + e.nz * pd;
          const corners = [[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([a, b]) => [px + (e.tx * a + e.nx * b) * 1.3, pz + (e.tz * a + e.nz * b) * 1.3]);
          const fits = pd <= depth - 0.3 && !trees.near(px, pz, 1.7) && !parasolAt.some(([qx, qz]) => Math.hypot(qx - px, qz - pz) < 2.75)
            && !corners.some(([cx, cz]) => idx.inside(cx, cz)) && sdf(px + e.nx * 1.3, pz + e.nz * 1.3) > -0.4;
          if (fits) { B.parasol.add(px, groundAt(px, pz), pz, yawWall, pTint); parasolAt.push([px, pz]); }
        }
      }
    }
    if (!placed) continue;
    count('terrace');
    // Menu board by the door, planters at the ends on wider pavements.
    const mx = e.px + e.nx * 0.55 + e.tx * (e.t > t0 + span / 2 ? -0.8 : 0.8), mz = e.pz + e.nz * 0.55 + e.tz * (e.t > t0 + span / 2 ? -0.8 : 0.8);
    if (r() < 0.7 && !idx.inside(mx, mz) && free(mx, mz, 0)) { const my = yawWall + Math.PI / 2 + (r() - 0.5) * 0.4; B.menu.add(mx, groundAt(mx, mz), mz, my); brk('menu', B.menu, mx, groundAt(mx, mz), mz, my, 0.28, 0.43, 0.18, 8, 2); }
    if (depth >= 2.6 && r() < 0.65) for (const end of [t0, t0 + span]) {
      const ex = e.px + e.tx * (end - e.t) + e.nx * Math.min(depth - 0.4, 2.2), ez = e.pz + e.tz * (end - e.t) + e.nz * Math.min(depth - 0.4, 2.2);
      if (idx.inside(ex, ez) || onAsphalt(ex, ez, 0.4) || !free(ex, ez, 0)) continue;
      B.planter.add(ex, groundAt(ex, ez), ez, yawWall + Math.PI / 2); solid(ex, groundAt(ex, ez), ez, yawWall + Math.PI / 2, 0.45, 0.32, 0.2);
    }
  }

  // ---- Shop displays on the pedestrian streets: clothes rails, towel stands, mannequins, baskets ----
  // (Rua Teófilo Braga and the streets off the praça, photos: every clothes/linen/gift shop puts stock out.)
  const DISPLAY: Record<string, string[]> = {
    clothes: ['rail', 'rail', 'dummy', 'rail', 'dummy'], boutique: ['dummy', 'rail', 'dummy'], fashion_accessories: ['rail', 'basket'],
    household_linen: ['towel', 'towel', 'rail', 'basket'], gift: ['towel', 'basket', 'rail'], variety_store: ['basket', 'towel', 'rail', 'basket'],
    shoes: ['rail', 'basket'], bag: ['rail', 'basket'], toys: ['basket', 'basket', 'towel'], handicraft: ['basket', 'towel'], pottery: ['basket'],
    sports: ['rail', 'dummy'], department_store: ['rail', 'dummy', 'towel'], bridal: ['dummy', 'dummy'], fabric: ['towel', 'rail'],
  };
  for (const s of world.shops) {
    const set = DISPLAY[s.kind];
    if (!set || !inPlay(s.x, s.z)) continue;
    const e = idx.nearestEdge(s.x, s.z, 10);
    // not in front of a landmark (the nearest wall to a shop point was the Centro Cultural's front: rails of clothes there)
    if (!e || e.b.landmark) continue;
    const r = rng(Math.floor(s.x * 53 + s.z * 1009));
    const out = (u: number, d: number): [number, number] => [e.px + e.tx * u + e.nx * d, e.pz + e.tz * u + e.nz * d];
    // only where cars don't go (well away from any drivable asphalt) and the pavement is deep enough
    const [cx0, cz0] = out(0, 1.2);
    if (sdf(cx0, cz0) < 1.9 || idx.inside(...out(0, 2.1))) continue;
    const n = 1 + Math.floor(r() * Math.min(3, set.length));
    let placedAny = false;
    for (let i = 0, tries = 0; i < n && tries < 8; tries++) {
      const side = (i + tries) % 2 ? -1 : 1;
      const u = side * (0.9 + Math.floor(i / 2) * 1.7 + r() * 0.5);
      if (e.t + u < 0.4 || e.t + u > e.len - 0.4) continue;
      const kind = set[(i + Math.floor(r() * set.length)) % set.length];
      const d = kind === 'rail' ? 0.62 : kind === 'towel' ? 0.75 : 0.55;
      const [x, z] = out(u, d);
      if (idx.inside(x, z) || sdf(x, z) < 1.2 || !free(x, z, 0) || trees.near(x, z, 0.5)) continue;
      occupy(x, z, 0.5);
      const yaw = Math.atan2(e.tx, e.tz) + Math.PI / 2 + (r() - 0.5) * 0.15;   // long side along the wall
      const y = groundAt(x, z), v = Math.floor(r() * 3);
      if (kind === 'rail') { (v === 0 ? B.rail0 : v === 1 ? B.rail1 : B.rail2).add(x, y, z, yaw); solid(x, y, z, yaw, 0.72, 0.8, 0.25); }
      else if (kind === 'towel') { (v % 2 ? B.towel1 : B.towel0).add(x, y, z, yaw); solid(x, y, z, yaw, 0.5, 0.85, 0.35); }
      else if (kind === 'dummy') { (v === 0 ? B.dummy0 : v === 1 ? B.dummy1 : B.dummy2).add(x, y, z, yaw + Math.PI / 2 + (r() - 0.5) * 0.8); solid(x, y, z, 0, 0.22, 0.9, 0.22); }
      else B.basket.add(x, y, z, yaw + r() * 6);
      placedAny = true; i++;
    }
    if (placedAny) count('display');
  }

  // ---- WP6: parked cars, bollards, avenue benches/planters, extra ecopontos, scooters (streetFurniture.ts) ----
  const extra = await buildStreetFurniture({ world, net, idx, trees, groundAt, sdf, away, toEdge, solid, brk, B, count, group, phys, inPlay });

  // ---- Shade sails over Rua Doutor Teófilo Braga (white with blue dots, tensioned at first-floor height) ----
  const sails = shadeSails(world, idx, groundAt);
  if (sails) { group.add(sails); count('sails'); }

  const all = { ...B, ...(chair ? { chair } : {}) } as Record<string, Batch>;
  for (const [k, b] of Object.entries(all)) { b.finish(group, k); counts['n_' + k] = b.size; }
  let lx = Infinity, lz = Infinity;
  const update = (cam: THREE.Vector3) => {
    // parked cars: every frame (cheap chunk frustum test; buffers rewritten only when the visible set changes)
    extra?.update(cam.x, cam.z, life.camera);
    if (Math.hypot(cam.x - lx, cam.z - lz) < 6) return;
    lx = cam.x; lz = cam.z;
    for (const b of Object.values(all)) b.cull(cam.x, cam.z);
  };
  console.info('[streetlife]', JSON.stringify(counts));
  const life: StreetLife = { group, update, counts, where: (k) => all[k]?.spots.slice() ?? [], seats, breakables };
  return life;
}

/** The summer "toldos": white fabric panels with blue dots stretched across Rua Teófilo Braga at ~6 m. */
function shadeSails(world: World, idx: ReturnType<typeof buildingIndex>, groundAt: GroundAt): THREE.Mesh | null {
  const ways = world.roads.filter((r) => r.name && /Te[oó]filo Braga/i.test(r.name) && !r.drivable);
  if (!ways.length) return null;
  const pos: number[] = [], uv: number[] = [], ind: number[] = [];
  // hand-built landmarks whose real walls differ from their OSM ways (the MIRAMIRA corner) count too
  const inPoly = (x: number, z: number, r: [number, number][]) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [xi, zi] = r[i], [xj, zj] = r[j]; if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) c = !c; } return c; };
  const march = (x: number, z: number, nx: number, nz: number) => {
    for (let d = 0.5; d <= 9; d += 0.25) {
      const px = x + nx * d, pz = z + nz * d;
      const w = MIRAMIRA_WALLS.find((q) => inPoly(px, pz, q.ring));
      if (w) return { d, b: { height: w.h } };
      const b = idx.inside(px, pz); if (b) return { d, b };
    }
    return null;
  };
  // ropes from each sail's corners to eye bolts on the walls (the real sails are tied off, not floating)
  const rp: number[] = [], ri: number[] = [];
  const rope = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number) => {
    const b = rp.length / 3, r = 0.012;
    // two crossed thin ribbons along the rope
    const dx = x1 - x0, dz = z1 - z0, L = Math.hypot(dx, dz) || 1, sx = (-dz / L) * r, sz = (dx / L) * r;
    rp.push(x0 + sx, y0, z0 + sz, x0 - sx, y0, z0 - sz, x1 - sx, y1, z1 - sz, x1 + sx, y1, z1 + sz);
    rp.push(x0, y0 + r, z0, x0, y0 - r, z0, x1, y1 - r, z1, x1, y1 + r, z1);
    for (const o of [b, b + 4]) ri.push(o, o + 1, o + 2, o, o + 2, o + 3);
  };
  const bolts: number[] = [];   // eye-bolt plates: x, y, z, nx, nz
  const LEN = 3.9, STEP = 4.7, A = 4, Bn = 6;
  for (const w of ways) {
    let carry = 1.5;
    for (let s = 0; s < w.pts.length / 2 - 1; s++) {
      const ax = w.pts[s * 2], az = w.pts[s * 2 + 1], bx = w.pts[s * 2 + 2], bz = w.pts[s * 2 + 3];
      const L = Math.hypot(bx - ax, bz - az);
      if (L < 0.5) continue;
      const tx = (bx - ax) / L, tz = (bz - az) / L, nx = -tz, nz = tx;
      let d = carry;
      for (; d < L; d += STEP) {
        const cx = ax + tx * d, cz = az + tz * d;
        const l = march(cx, cz, nx, nz), rr = march(cx, cz, -nx, -nz);
        if (!l || !rr) continue;
        // the whole sail between two fronts: walls on both sides at both of its ends too (none poking out at a corner)
        const ends = [-1, 1].map((e) => [cx + tx * e * (LEN / 2 + 0.6), cz + tz * e * (LEN / 2 + 0.6)]);
        if (ends.some(([ex, ez]) => !march(ex, ez, nx, nz) || !march(ex, ez, -nx, -nz))) continue;
        const hl = l.b.height, hr = rr.b.height;
        const top = Math.min(6.2, Math.min(hl, hr) - 0.7);
        if (top < 4.2) continue;
        const GAP = 0.6;   // canvas stops short of each wall, the rope takes up the rest
        const width = l.d + rr.d - 2 * GAP;
        const mx = cx + nx * (l.d - rr.d) * 0.5, mz = cz + nz * (l.d - rr.d) * 0.5;
        const y0 = groundAt(cx, cz) + top;
        const base = pos.length / 3;
        for (let i = 0; i <= A; i++) for (let j = 0; j <= Bn; j++) {
          const u = -LEN / 2 + (LEN * i) / A, v = -width / 2 + (width * j) / Bn;
          const sv = (2 * j) / Bn - 1, su = (2 * i) / A - 1;
          const y = y0 - 0.32 * (1 - sv * sv) - 0.05 * (1 - su * su);
          pos.push(mx + tx * u + nx * v, y, mz + tz * u + nz * v);
          uv.push(u, v);
        }
        for (let i = 0; i < A; i++) for (let j = 0; j < Bn; j++) {
          const a = base + i * (Bn + 1) + j, b = a + Bn + 1;
          ind.push(a, b, a + 1, b, b + 1, a + 1);
        }
        // the four corners, tied to the walls a little higher up
        for (const iu of [-1, 1]) for (const jv of [-1, 1]) {
          const u = (iu * LEN) / 2, v = (jv * width) / 2;
          const cxp = mx + tx * u + nx * v, czp = mz + tz * u + nz * v, cy = y0 - 0.05;
          const wd = jv > 0 ? GAP : GAP, ax2 = cxp + nx * jv * wd, az2 = czp + nz * jv * wd, ay = y0 + 0.25;
          rope(cxp, cy, czp, ax2, ay, az2);
          bolts.push(ax2, ay, az2, nx * jv, nz * jv);
        }
      }
      carry = d - L;
    }
  }
  if (!pos.length) return null;
  const ropeGeo = new THREE.BufferGeometry();
  // eye-bolt plates on the wall: a small dark square each
  for (let k = 0; k < bolts.length; k += 5) {
    const [x, y, z, nx, nz] = bolts.slice(k, k + 5), sx = -nz * 0.05, sz = nx * 0.05, b = rp.length / 3;
    rp.push(x + sx, y - 0.05, z + sz, x - sx, y - 0.05, z - sz, x - sx, y + 0.05, z - sz, x + sx, y + 0.05, z + sz);
    ri.push(b, b + 1, b + 2, b, b + 2, b + 3);
  }
  ropeGeo.setAttribute('position', new THREE.Float32BufferAttribute(rp, 3));
  ropeGeo.setIndex(ri); ropeGeo.computeVertexNormals();
  const ropes = new THREE.Mesh(ropeGeo, new THREE.MeshStandardMaterial({ color: '#3b3d40', roughness: 0.6, metalness: 0.3, side: THREE.DoubleSide }));
  ropes.name = 'shade-sail-ropes';
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(ind);
  g.computeVertexNormals();
  const m = new THREE.MeshStandardMaterial({ color: '#f3f2ec', roughness: 0.92, side: THREE.DoubleSide });
  m.onBeforeCompile = (s) => {
    bindNight(s);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vSu;').replace('#include <uv_vertex>', '#include <uv_vertex>\nvSu = uv;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>\n${LAMP_GLSL}\nvarying vec2 vSu;`)
      .replace('#include <color_fragment>', `#include <color_fragment>
{ vec2 q = fract(vSu / 0.42) - 0.5; float dot_ = 1.0 - smoothstep(0.07, 0.09, length(q));
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.16, 0.36, 0.66), dot_); }`)
      // Thin canvas: the sun shines through, so the underside glows instead of going grey.
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * 0.42 * uDay * (1.0 - uNight);');
  };
  m.customProgramCacheKey = () => 'vila-sail';
  const mesh = new THREE.Mesh(g, m);
  mesh.name = 'shade-sails';
  mesh.castShadow = true; mesh.receiveShadow = true;
  mesh.add(ropes);
  return mesh;
}
