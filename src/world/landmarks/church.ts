// Igreja Matriz de Nossa Senhora da Encarnação (Pombaline, 1770s): the whole church, drawn here instead of the
// generic extrusion of its OSM footprint (way 285873597, marked as a landmark in data.ts). Plan from the footprint,
// the DGT 2023 ortho and Google's photogrammetry (sections sampled every 0.25 m): nave 15.9 m wide over the eaves
// and 22.4 m long, the narrower chancel behind it under a hipped roof, the bell tower at its north-east corner and
// a low sacristy annex. Heights from the DGT LiDAR (ridge 17.4 m), the same sections (nave ridge 17.5, chancel
// eaves 12 / ridge 15, tower top ~19.7) and Marc Ryckaert's frontal photo scaled by the 15 m facade (cornice 14.85,
// pediment apex 18.9, cross 22.6). Facade after the Commons photos (Ryckaert, Vitor Oliveira, Manuel Correia, Peter
// Broster): limestone ashlar corner pilasters, architrave/frieze/cornice running round the flanks, pediment with
// its oval oculus, flame urns, the iron cross on its scrolled pedestal, the carved door frame with its segmental
// pediment and cartouche, the grilled window, two wall lanterns. Flanks with their two tall windows each; tower with
// round-arched belfry openings, its bell, cornice, attic and bell-cast cap with a ball finial.
import * as THREE from 'three';
import type { Terrain } from '../ground';
import type { Physics } from '../../sim/physics';
import { LAMP_GLSL, bindNight } from '../lighting';
import { Batch, beam, lathe, paintMat, plasterMat, stoneMat, tileMat, trs } from './kit';

/** Local frame: origin = midpoint of the footprint's front edge, +x along it (west->east), +z out to the square. */
const F = { x: -3.95, z: -28.55, rot: 0.274 };

const FZ = -0.5;          // facade wall plane
const HW = 7.45;          // nave side walls (outer faces)
const FH = HW + 0.06;     // facade half-width at the corner pilasters (photos: width ~1.04 x cornice height)
const NZ = -22.4;         // nave rear wall (outer face)
const EAVE = 14.85, RIDGE = 17.5; // cornice top / nave ridge
const CH = { x0: -5.45, x1: 4.62, z0: -36.15, eave: 11.95, ridge: 15.0 };
const TW = { x0: 4.75, x1: 8.75, z0: -36.15, z1: -32.15 };
const AN = { x0: 4.62, x1: 9.18, z0: -32.15, z1: -29.6, h: 8.9 };
const BOT = -1.5;         // walls run below the terrain

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/** Street lamps light the walls at night (same contract as the generic facades). */
export function lit<M extends THREE.MeshStandardMaterial>(m: M): M {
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

/** Lantern glass: a faint sheen by day, warm glow at night. */
export function glowMat(): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ color: '#f3ead2', emissive: '#ffc985', emissiveIntensity: 1, roughness: 0.25, metalness: 0.1 });
  m.onBeforeCompile = (s) => {
    bindNight(s);
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uNight;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance = emissive * (0.02 + uNight * 5.0);');
  };
  m.customProgramCacheKey = () => 'vila-landmark-glow';
  return m;
}

/** Planar roof facet with tile UVs: u along the eaves, v down the slope (1 unit = 2 m, the tile texture's size). */
export function facet(pts: THREE.Vector3[], eaveDir: THREE.Vector3): THREE.BufferGeometry {
  const e = eaveDir.clone().setY(0).normalize();
  const n = new THREE.Vector3().subVectors(pts[1], pts[0]).cross(new THREE.Vector3().subVectors(pts[2], pts[0])).normalize();
  if (n.y < 0) { pts = [...pts].reverse(); n.negate(); }
  const s = new THREE.Vector3().crossVectors(n, e).normalize();
  if (s.y > 0) s.negate();
  const pos: number[] = [], uv: number[] = [];
  for (let i = 1; i < pts.length - 1; i++) for (const p of [pts[0], pts[i], pts[i + 1]]) {
    pos.push(p.x, p.y, p.z); uv.push(p.dot(e) / 2, p.dot(s) / 2);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  return g;
}

/** Half-round ridge/hip tiles between two points. */
export function capTiles(a: THREE.Vector3, b: THREE.Vector3, r = 0.15): THREE.BufferGeometry {
  const g = new THREE.CylinderGeometry(r, r, a.distanceTo(b), 8, 1, true, -Math.PI / 2, Math.PI);
  g.rotateX(-Math.PI / 2);
  const m = new THREE.Matrix4().lookAt(a, b, V(0, 1, 0));
  m.setPosition(a.clone().add(b).multiplyScalar(0.5));
  return g.applyMatrix4(m);
}

/** Wall above a round-arched opening (opening width w, springing at y=0, up to `top`), extruded `depth` along +z. */
function spandrel(w: number, top: number, depth: number): THREE.BufferGeometry {
  const r = w / 2, s = new THREE.Shape();
  s.moveTo(-r, 0); s.lineTo(-r, top); s.lineTo(r, top); s.lineTo(r, 0);
  s.absarc(0, 0, r, 0, Math.PI, false);
  return new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 12 });
}

export function buildChurch(terrain: Terrain, phys?: Physics): THREE.Group {
  const b = new Batch();
  const wall = lit(plasterMat('#f4f2ea'));
  const lime = lit(stoneMat('#e8dec8'));
  const rustic = lit(stoneMat('#e2d6bc', true));
  const cupola = lit(stoneMat('#cfc6b2'));
  const iron = paintMat('#1b1c1d', 0.55, 0.55);
  const door = paintMat('#24463a', 0.55, 0.05);
  const doorPanel = paintMat('#2e5244', 0.5, 0.05);
  const glass = new THREE.MeshStandardMaterial({ color: '#141a1e', roughness: 0.18, metalness: 0.55 });
  const stained = new THREE.MeshStandardMaterial({ color: '#1d2430', roughness: 0.25, metalness: 0.4 });
  const dark = new THREE.MeshStandardMaterial({ color: '#2a2622', roughness: 0.95 });
  const bronze = paintMat('#6b5532', 0.42, 0.85);
  const roof = lit(tileMat('#85634a')); // roofs.json colour #756050 through the generic tile mapping (buildings.ts)
  const glow = glowMat();
  b.setUV(rustic, 2.2); b.setUV(wall, 3); b.setUV(roof, 2, true);

  /** A box in a wall's own frame: (u along the wall, y up, n out of it), wall surface point (px, pz), outward angle rot. */
  const onWall = (px: number, pz: number, rot: number) => (mat: THREE.Material, w: number, h: number, d: number, u: number, y: number, n: number) =>
    b.add(mat, new THREE.BoxGeometry(w, h, d), new THREE.Matrix4().multiplyMatrices(trs(px, 0, pz, rot), trs(u, y + h / 2, n)));
  /** Framed window: glass + jambs, sill and lintel in limestone (band width k, projection p). */
  const framedWindow = (px: number, pz: number, rot: number, w: number, y: number, h: number, glassMat: THREE.Material, k = 0.2, p = 0.12) => {
    const box = onWall(px, pz, rot);
    box(glassMat, w, h, 0.04, 0, y, 0.0);
    for (const s of [-1, 1]) box(lime, k, h + 0.1, p, s * (w / 2 + k / 2), y - 0.05, p / 2);
    box(lime, w + k * 2 + 0.24, 0.17, p + 0.06, 0, y - 0.17, (p + 0.06) / 2);
    box(lime, w + k * 2 + 0.1, 0.24, p + 0.02, 0, y + h, (p + 0.02) / 2);
  };

  // ================= NAVE =================
  // Facade wall, the two flanks, rear wall with its gable closing under the roof.
  b.box(wall, HW * 2, EAVE - 0.45 - BOT, 0.9, 0, BOT, FZ - 0.45);
  for (const s of [-1, 1]) b.box(wall, 0.9, EAVE - 0.45 - BOT, FZ - NZ, s * (HW - 0.45), BOT, (NZ + FZ) / 2);
  b.box(wall, HW * 2, EAVE - BOT, 0.9, 0, BOT, NZ + 0.45);
  const slope = (RIDGE - EAVE - 0.05) / 8.05; // roof rise per metre
  const he = EAVE + 0.05 + (8.05 - HW) * slope - EAVE - 0.06;
  const gable = new THREE.Shape([new THREE.Vector2(-HW, 0), new THREE.Vector2(HW, 0), new THREE.Vector2(HW, he), new THREE.Vector2(0, RIDGE - EAVE - 0.06), new THREE.Vector2(-HW, he)]);
  b.add(wall, new THREE.ExtrudeGeometry(gable, { depth: 0.9, bevelEnabled: false }), trs(0, EAVE, NZ));

  // Base course (limestone plinth) across the facade between the pilasters.
  b.box(lime, (FH - 1.72) * 2 + 0.1, 1.1 - BOT, 0.1, 0, BOT, FZ + 0.04);
  // Corner pilasters (photos: smooth limestone ashlar 1.7 m wide, a main face and a recessed outer strip):
  // pedestals, shafts, the entablature block breaking forward over them; each wraps round onto the flank.
  const CAP = EAVE - 1.25; // top of the pilaster shafts = architrave line
  for (const s of [-1, 1]) {
    const pc = s * (FH - 0.86);
    b.box(lime, 1.88, 1.6 - BOT, 0.42, pc, BOT, FZ + 0.21);
    b.box(lime, 0.14, 1.6 - BOT, 1.67, s * (HW + 0.07), BOT, FZ - 0.415);
    b.box(lime, 2.0, 0.2, 0.5, pc, 1.55, FZ + 0.25);
    b.box(lime, 0.2, 0.2, 1.75, s * (HW + 0.1), 1.55, FZ - 0.375);
    b.box(rustic, 1.3, CAP - 1.75, 0.3, s * (FH - 1.07), 1.75, FZ + 0.15);
    b.box(rustic, 0.42, CAP - 1.75, 0.2, s * (FH - 0.21), 1.75, FZ + 0.1);
    b.box(rustic, 0.06, CAP - 1.75, 1.25, s * (HW + 0.03), 1.75, FZ - 0.425);
    b.box(lime, 1.88, EAVE - 0.55 - CAP, 0.38, pc, CAP, FZ + 0.19);
    b.box(lime, 0.14, EAVE - 0.55 - CAP, 1.51, s * (HW + 0.07), CAP, FZ - 0.395);
    b.box(lime, 0.1, CAP - 0.25 - 1.1, 0.06, s * 5.35, 1.1, FZ + 0.03); // inner frame moulding of the wall panel
    b.box(lime, 0.1, EAVE - 0.55 - BOT, 0.95, s * (HW + 0.05), BOT, NZ + 0.475); // rear corner quoins
  }
  b.box(lime, 10.8, 0.1, 0.06, 0, CAP - 0.25, FZ + 0.03);
  // Entablature: architrave line, plaster frieze, three-step cornice — across the facade, along both flanks and,
  // at the rear, up to where the chancel roof rises through it.
  const steps: [number, number, number][] = [[CAP, 0.15, 0.1], [EAVE - 0.55, 0.13, 0.24], [EAVE - 0.42, 0.14, 0.38], [EAVE - 0.28, 0.28, 0.53]];
  b.box(wall, HW * 2 + 0.3, EAVE - 0.55 - CAP - 0.15, 0.1, 0, CAP + 0.15, FZ + 0.05);
  const chSlope = (CH.ridge - CH.eave) / ((CH.x1 - CH.x0) / 2 + 0.32);
  for (const [y, h, p] of steps) {
    const pf = p + 0.07; // facade steps stand a little prouder
    b.box(lime, (HW + p) * 2, h, pf + 0.3, 0, y, FZ + pf / 2 - 0.15);
    for (const s of [-1, 1]) {
      b.box(lime, p + 0.6, h, FZ - NZ + p, s * (HW + p / 2 - 0.3), y, (FZ + NZ - p) / 2);
      // rear returns, stopping where the chancel roof rises through them
      const d = (CH.x1 - CH.x0) / 2 + 0.32 - (y - CH.eave) / chSlope + 0.1;
      const xin = (CH.x0 + CH.x1) / 2 + s * d, xo = s * (HW + p), w = Math.abs(xo - xin);
      b.box(lime, w, h, p + 0.3, (xo + xin) / 2, y, NZ - p / 2 + 0.15);
    }
  }

  // Pediment (Ryckaert's frontal photo: raking cornice top 18.9 m at the apex, ~28° pitch): tympanum, inner
  // moulding, raking cornice + bed moulding, oval oculus.
  const PB = EAVE, APX = 18.9, XR = 7.6, HB = 0.55;
  const kR = (APX - PB - 0.05) / XR, vH = (HB / 2) * Math.hypot(1, kR); // rake slope, half-thickness measured vertically
  const yc0 = PB + 0.05 - vH, yc1 = APX - vH; // raking cornice centre line at the ends / apex
  const tym = new THREE.Shape([new THREE.Vector2(-XR, 0), new THREE.Vector2(XR, 0), new THREE.Vector2(0, yc1 - 0.12 - PB)]);
  b.add(wall, new THREE.ExtrudeGeometry(tym, { depth: 0.75, bevelEnabled: false }), trs(0, PB, FZ - 0.73));
  {
    const ya = APX - 1.2, yb = PB + 0.4, xb = (ya - yb) / kR, z = FZ + 0.05;
    b.add(lime, beam(V(-xb, yb, z), V(xb, yb, z), 0.07, 0.07));
    for (const s of [-1, 1]) b.add(lime, beam(V(s * xb, yb, z), V(0, ya, z), 0.07, 0.07));
  }
  for (const s of [-1, 1]) {
    b.add(lime, beam(V(s * XR, yc0, FZ + 0.27), V(0, yc1, FZ + 0.27), 0.62, HB));
    b.add(lime, beam(V(s * XR, yc0 - 0.33, FZ + 0.2), V(0, yc1 - 0.33, FZ + 0.2), 0.46, 0.2));
  }
  const OC = 16.7;
  b.add(lime, new THREE.TorusGeometry(0.42, 0.09, 8, 24), trs(0, OC, FZ + 0.1, 0, 1, 0.78, 1));
  b.add(glass, new THREE.CylinderGeometry(0.36, 0.36, 0.06, 20), trs(0, OC, FZ + 0.03, 0, 1, 1, 0.78, Math.PI / 2));

  // Flame urns on pedestals standing on the raking cornice near its ends (photos: vase + carved flame, top ~18.2 m).
  for (const s of [-1, 1]) {
    const x = s * 6.25, z = FZ + 0.12, u0 = PB + 1.45;
    b.box(lime, 0.72, u0 - PB, 0.72, x, PB, z);
    b.box(lime, 0.84, 0.14, 0.84, x, u0, z);
    b.add(lime, lathe([[0, 0], [0.3, 0], [0.32, 0.09], [0.2, 0.18], [0.18, 0.32], [0.33, 0.5], [0.36, 0.68], [0.27, 0.82], [0.16, 0.86], [0.24, 0.95], [0.28, 1.17], [0.2, 1.4], [0.09, 1.58], [0, 1.64]], 14), trs(x, u0 + 0.14, z, 0, 1, 1.15, 1));
    for (let k = 0; k < 6; k++) {
      const a = (k * Math.PI) / 3;
      b.add(lime, new THREE.TorusGeometry(0.18, 0.045, 5, 10, Math.PI), trs(x + Math.cos(a) * 0.07, u0 + 1.49, z + Math.sin(a) * 0.07, a, 1, 1.7, 1, 0, Math.PI / 2));
    }
  }
  // Apex: pedestal (top 20.6 m) with scrolled wings at its foot, iron cross (top ~22.6 m).
  const AP = APX - 0.45, PT2 = 20.45;
  b.box(lime, 1.12, PT2 - AP, 0.95, 0, AP, FZ + 0.05);
  b.box(lime, 1.22, 0.12, 1.02, 0, AP + 1.05, FZ + 0.05);
  b.box(lime, 1.32, 0.16, 1.1, 0, PT2, FZ + 0.05);
  for (const s of [-1, 1]) {
    const top = APX + 0.5, yc = APX - kR * 1.25, ry = top - yc - 0.06, pts: THREE.Vector2[] = [];
    pts.push(new THREE.Vector2(s * 0.5, APX - kR * 0.5 - 0.06), new THREE.Vector2(s * 1.25, yc - 0.06));
    for (let i = 0; i <= 8; i++) { // concave cove from the outer foot back up to the pedestal
      const a = 1.5 * Math.PI - (i / 8) * 0.5 * Math.PI;
      pts.push(new THREE.Vector2(s * (1.25 + 0.75 * Math.cos(a)), top + ry * Math.sin(a)));
    }
    b.add(lime, new THREE.ExtrudeGeometry(new THREE.Shape(pts), { depth: 0.5, bevelEnabled: false }), trs(0, 0, FZ - 0.2));
    b.add(lime, new THREE.TorusGeometry(0.1, 0.045, 5, 10, Math.PI * 1.5), trs(s * 1.2, yc + 0.08, FZ + 0.05));
  }
  {
    const cy = PT2 + 0.16, z = FZ + 0.05;
    b.box(iron, 0.08, 2.0, 0.08, 0, cy, z);
    b.box(iron, 0.92, 0.08, 0.08, 0, cy + 1.42, z);
    for (const [x, y] of [[0.48, cy + 1.46], [-0.48, cy + 1.46], [0, cy + 2.04]]) {
      b.add(iron, new THREE.SphereGeometry(0.065, 8, 6), trs(x, y, z));
      for (const r of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) b.add(iron, new THREE.SphereGeometry(0.04, 6, 4), trs(x + Math.cos(r) * 0.07, y + Math.sin(r) * 0.07, z));
    }
  }

  // Main door: green leaves with raised panels in the carved limestone frame, segmental pediment + cartouche.
  {
    const z0 = FZ, dy = 0.15, dh = 5.0;
    b.box(door, 2.5, dh, 0.08, 0, dy, z0 + 0.03);
    b.box(doorPanel, 0.06, dh, 0.04, 0, dy, z0 + 0.09);
    for (const s of [-1, 1]) {
      const px = s * 0.62;
      b.box(doorPanel, 0.84, 3.0, 0.05, px, dy + 0.42, z0 + 0.09);
      b.box(door, 0.58, 2.5, 0.05, px, dy + 0.67, z0 + 0.12);
      b.box(doorPanel, 0.84, 0.9, 0.05, px, dy + 3.75, z0 + 0.09);
      b.box(door, 0.56, 0.62, 0.05, px, dy + 3.89, z0 + 0.12);
      b.box(doorPanel, 1.16, 0.12, 0.04, px, dy + 3.52, z0 + 0.09);
      // jambs: inner architrave band, outer pilaster strip with "ears", plinth blocks
      b.box(lime, 0.3, dh, 0.18, s * 1.4, dy, z0 + 0.09);
      b.box(lime, 0.42, dh + 0.4, 0.24, s * 1.76, dy, z0 + 0.12);
      b.box(lime, 0.58, 0.42, 0.3, s * 1.8, dy + dh, z0 + 0.15);
      b.box(lime, 0.8, 0.75, 0.3, s * 1.62, 0, z0 + 0.15);
    }
    b.box(lime, 3.1, 0.4, 0.18, 0, dy + dh, z0 + 0.09);
    b.box(lime, 4.0, 0.3, 0.22, 0, 5.55, z0 + 0.11);
    b.box(lime, 0.5, 0.6, 0.28, 0, 5.3, z0 + 0.14); // keystone
    b.box(lime, 4.7, 0.25, 0.42, 0, 5.85, z0 + 0.21);
    // segmental pediment: arc moulding springing from the cornice ends, tympanum segment, cartouche, scrolls
    const top = 7.25, half = 2.3, rise = top - 6.1, R = (half * half + rise * rise) / (2 * rise), cyA = top - R, ang = Math.asin(half / R);
    b.add(lime, new THREE.TorusGeometry(R, 0.16, 8, 28, ang * 2), trs(0, cyA, z0 + 0.2, 0, 1, 1, 1.3, 0, Math.PI / 2 - ang));
    const Rin = R - 0.16, th = Math.asin((6.1 - cyA) / Rin), seg = new THREE.Shape();
    seg.moveTo(Rin * Math.cos(th), 6.1);
    seg.absarc(0, cyA, Rin, th, Math.PI - th, false);
    seg.lineTo(Rin * Math.cos(th), 6.1);
    b.add(lime, new THREE.ExtrudeGeometry(seg, { depth: 0.16, bevelEnabled: false, curveSegments: 16 }), trs(0, 0, z0 + 0.02));
    b.add(lime, new THREE.SphereGeometry(0.3, 14, 10), trs(0, 6.78, z0 + 0.18, 0, 1, 0.8, 0.35));
    b.add(lime, new THREE.TorusGeometry(0.3, 0.05, 6, 18), trs(0, 6.78, z0 + 0.22, 0, 1, 0.8, 1));
    for (const s of [-1, 1]) { // the carved ribbon: a wave of C-scrolls either side of the medallion
      b.add(lime, new THREE.TorusGeometry(0.2, 0.055, 6, 10, Math.PI), trs(s * 0.5, 6.4, z0 + 0.2));
      b.add(lime, new THREE.TorusGeometry(0.2, 0.055, 6, 10, Math.PI), trs(s * 0.9, 6.4, z0 + 0.2, 0, 1, 1, 1, 0, Math.PI));
      b.add(lime, new THREE.SphereGeometry(0.08, 8, 6), trs(s * 1.12, 6.36, z0 + 0.2));
    }
    b.box(lime, 3.3, 0.15, 0.95, 0, 0, z0 + 0.48); // threshold step
  }

  // Window above the door: limestone frame with sill + drops, frieze, cornice and pediment; iron grille.
  {
    const z0 = FZ, wy = 8.3, ww = 1.8, wh = 3.25;
    b.box(glass, ww, wh, 0.05, 0, wy, z0 + 0.02);
    for (const s of [-1, 1]) {
      b.box(lime, 0.32, wh + 0.5, 0.16, s * (ww / 2 + 0.16), wy, z0 + 0.08);
      b.box(lime, 0.26, 0.25, 0.22, s * 1.12, wy - 0.55, z0 + 0.11);
    }
    b.box(lime, ww + 0.84, 0.3, 0.3, 0, wy - 0.3, z0 + 0.15);
    b.box(lime, ww + 0.64, 0.42, 0.18, 0, wy + wh + 0.08, z0 + 0.09);
    b.box(lime, ww + 1.04, 0.18, 0.34, 0, wy + wh + 0.5, z0 + 0.17);
    const wp = new THREE.Shape([new THREE.Vector2(-ww / 2 - 0.52, 0), new THREE.Vector2(ww / 2 + 0.52, 0), new THREE.Vector2(0, 0.68)]);
    b.add(lime, new THREE.ExtrudeGeometry(wp, { depth: 0.22, bevelEnabled: false }), trs(0, wy + wh + 0.68, z0));
    for (const s of [-1, 1]) b.add(lime, beam(V(s * (ww / 2 + 0.56), wy + wh + 0.72, z0 + 0.27), V(0, wy + wh + 1.42, z0 + 0.27), 0.12, 0.12));
    for (let k = 0; k <= 8; k++) b.box(iron, 0.03, wh, 0.03, -ww / 2 + 0.1 + (k * (ww - 0.2)) / 8, wy, z0 + 0.1);
    for (let k = 1; k < 7; k++) b.box(iron, ww, 0.03, 0.03, 0, wy + (k * wh) / 7, z0 + 0.1);
    b.add(iron, new THREE.TorusGeometry(0.42, 0.025, 5, 24), trs(0, wy + wh / 2, z0 + 0.12));
    b.add(iron, new THREE.TorusGeometry(0.22, 0.02, 5, 18), trs(0, wy + wh / 2, z0 + 0.12));
  }

  // Wall lanterns on the pilasters' outer strips (photos: six-sided lanterns standing on scrolled iron brackets).
  for (const s of [-1, 1]) {
    const x = s * 7.28, zf = FZ + 0.2, ly = 4.6, lz = zf + 0.58;
    b.box(iron, 0.2, 0.42, 0.05, x, ly - 0.75, zf + 0.025);
    b.add(iron, beam(V(x, ly - 0.03, zf), V(x, ly - 0.03, lz), 0.045, 0.045));
    b.add(iron, new THREE.TorusGeometry(0.58, 0.025, 5, 14, Math.PI / 2), trs(x, ly - 0.03, zf, -Math.PI / 2, 1, 1, 1, 0, -Math.PI / 2));
    b.add(iron, new THREE.TorusGeometry(0.12, 0.018, 5, 10, Math.PI * 1.6), trs(x, ly - 0.28, zf + 0.32, -Math.PI / 2));
    b.add(iron, lathe([[0, -0.12], [0.03, -0.1], [0.12, 0.0], [0.15, 0.04]], 6), trs(x, ly, lz));
    b.add(glow, lathe([[0.15, 0], [0.19, 0.42], [0.2, 0.44]], 6), trs(x, ly + 0.04, lz));
    b.add(iron, lathe([[0.24, 0], [0.24, 0.03], [0.13, 0.16], [0.05, 0.22], [0.02, 0.32], [0, 0.34]], 6), trs(x, ly + 0.48, lz));
    for (let k = 0; k < 6; k++) { const a = (k * Math.PI) / 3; b.add(iron, beam(V(x + Math.cos(a) * 0.15, ly + 0.04, lz + Math.sin(a) * 0.15), V(x + Math.cos(a) * 0.2, ly + 0.48, lz + Math.sin(a) * 0.2), 0.018, 0.018)); }
  }

  // Flank windows: two tall windows high on each side (above the neighbouring roofs), limestone frames.
  for (const s of [-1, 1]) for (const zc of [-10.3, -16.9]) framedWindow(s * HW, zc, s * Math.PI / 2, 1.15, 9.0, 2.4, stained);

  // Nave roof: two slopes from the eaves on the cornice to the ridge, behind the pediment to the rear gable.
  {
    const ex = 8.05, ey = EAVE + 0.05, z1 = FZ - 0.05, z0 = NZ - 0.25;
    for (const s of [-1, 1]) b.add(roof, facet([V(s * ex, ey, z1), V(s * ex, ey, z0), V(0, RIDGE, z0), V(0, RIDGE, z1)], V(0, 0, 1)));
    b.add(roof, capTiles(V(0, RIDGE + 0.02, z1), V(0, RIDGE + 0.02, z0), 0.16));
    for (const s of [-1, 1]) b.add(roof, beam(V(s * ex, ey - 0.06, z0 + 0.06), V(0, RIDGE - 0.06, z0 + 0.06), 0.12, 0.14)); // verge
  }

  // ================= CHANCEL =================
  const cx = (CH.x0 + CH.x1) / 2;
  b.box(wall, CH.x1 - CH.x0, CH.eave - 0.35 - BOT, NZ + 0.2 - CH.z0, cx, BOT, (NZ + 0.2 + CH.z0) / 2);
  b.box(lime, 0.3, 0.35, NZ - CH.z0, CH.x0 - 0.15, CH.eave - 0.35, (NZ + CH.z0) / 2);
  b.box(lime, 0.3, 0.35, NZ - CH.z0, CH.x1 + 0.15, CH.eave - 0.35, (NZ + CH.z0) / 2);
  b.box(lime, CH.x1 - CH.x0 + 0.6, 0.35, 0.3, cx, CH.eave - 0.35, CH.z0 - 0.15);
  b.box(lime, 0.12, CH.eave - 0.35 - BOT, 0.6, CH.x0 - 0.03, BOT, CH.z0 + 0.3);
  b.box(lime, 0.12, CH.eave - 0.35 - BOT, 0.6, CH.x1 + 0.03, BOT, CH.z0 + 0.3);
  {
    const o = 0.32, xa = CH.x0 - o, xb = CH.x1 + o, za = CH.z0 - o, zf = NZ + 0.25, ey = CH.eave;
    const zr = za + (xb - xa) / 2, r0 = V(cx, CH.ridge, zf), r1 = V(cx, CH.ridge, zr);
    b.add(roof, facet([V(xa, ey, zf), V(xa, ey, za), r1, r0], V(0, 0, 1)));
    b.add(roof, facet([V(xb, ey, za), V(xb, ey, zf), r0, r1], V(0, 0, 1)));
    b.add(roof, facet([V(xa, ey, za), V(xb, ey, za), r1], V(1, 0, 0)));
    b.add(roof, capTiles(V(cx, CH.ridge + 0.02, zf), V(cx, CH.ridge + 0.02, zr), 0.15));
    for (const x of [xa, xb]) b.add(roof, capTiles(V(x, ey + 0.02, za), V(cx, CH.ridge + 0.02, zr), 0.13));
  }
  // one high window on each side wall (stained glass inside), two small ones and an oculus on the rear wall
  framedWindow(CH.x0, -26.8, -Math.PI / 2, 1.1, 9.4, 1.5, stained);
  framedWindow(CH.x1, -26.8, Math.PI / 2, 1.1, 9.4, 1.5, stained);
  for (const x of [-3.0, 2.0]) framedWindow(x, CH.z0, Math.PI, 0.7, 5.4, 1.0, glass, 0.16, 0.1);
  b.add(lime, new THREE.TorusGeometry(0.38, 0.09, 8, 20), trs(cx, 9.3, CH.z0 - 0.06));
  b.add(glass, new THREE.CylinderGeometry(0.32, 0.32, 0.05, 18), trs(cx, 9.3, CH.z0 - 0.03, 0, 1, 1, 1, Math.PI / 2));

  // ================= SACRISTY ANNEX (in front of the tower) =================
  b.box(wall, AN.x1 - AN.x0, AN.h - BOT, AN.z1 - AN.z0, (AN.x0 + AN.x1) / 2, BOT, (AN.z0 + AN.z1) / 2);
  const wedge = new THREE.Shape([new THREE.Vector2(AN.x0, AN.h), new THREE.Vector2(AN.x1, AN.h), new THREE.Vector2(AN.x0, AN.h + 0.68)]);
  b.add(wall, new THREE.ExtrudeGeometry(wedge, { depth: AN.z1 - AN.z0, bevelEnabled: false }), trs(0, 0, AN.z0));
  b.add(roof, facet([V(AN.x0, AN.h + 0.7, AN.z1 + 0.3), V(AN.x0, AN.h + 0.7, AN.z0), V(AN.x1 + 0.3, AN.h - 0.05, AN.z0), V(AN.x1 + 0.3, AN.h - 0.05, AN.z1 + 0.3)], V(0, 0, 1)));
  framedWindow(AN.x1, (AN.z0 + AN.z1) / 2, Math.PI / 2, 0.6, 5.6, 0.9, glass, 0.16, 0.1);

  // ================= BELL TOWER =================
  {
    const x0 = TW.x0, x1 = TW.x1, z0 = TW.z0, z1 = TW.z1, tx = (x0 + x1) / 2, tz = (z0 + z1) / 2, hw = (x1 - x0) / 2;
    const SH = 12.6, B0 = 12.9, B1 = 16.7, OW = 1.3, SILL = 13.4, SPR = 15.3, T = 0.6;
    b.box(wall, x1 - x0, SH - BOT, z1 - z0, tx, BOT, tz);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { // corner quoins
      b.box(lime, 0.46, SH - BOT, 0.06, tx + sx * (hw - 0.23), BOT, tz + sz * (hw + 0.03));
      b.box(lime, 0.06, SH - BOT, 0.46, tx + sx * (hw + 0.03), BOT, tz + sz * (hw - 0.23));
    }
    b.box(lime, x1 - x0 + 0.26, 0.3, z1 - z0 + 0.26, tx, SH, tz); // string course
    // belfry: on each face two piers + sill wall + arched spandrel, corner pilasters, imposts, archivolt
    const face = (rot: number) => {
      const m = (lx: number, ly: number, lz: number) => trs(tx + Math.sin(rot) * lz + Math.cos(rot) * lx, ly, tz + Math.cos(rot) * lz - Math.sin(rot) * lx, rot);
      const pw = (hw * 2 - OW) / 2, out = hw - T / 2;
      for (const s of [-1, 1]) b.add(wall, new THREE.BoxGeometry(pw, B1 - B0, T), m(s * (OW / 2 + pw / 2), (B0 + B1) / 2, out));
      b.add(wall, new THREE.BoxGeometry(OW, SILL - B0, T), m(0, (B0 + SILL) / 2, out));
      b.add(wall, spandrel(OW, B1 - SPR, T), new THREE.Matrix4().multiplyMatrices(m(0, SPR, out), trs(0, 0, -T / 2)));
      b.add(lime, new THREE.BoxGeometry(OW + 0.3, 0.12, T + 0.12), m(0, SILL - 0.06, out + 0.02));
      for (const s of [-1, 1]) {
        b.add(lime, new THREE.BoxGeometry(0.5, B1 - B0, 0.08), m(s * (hw - 0.25), (B0 + B1) / 2, hw + 0.04));
        b.add(lime, new THREE.BoxGeometry(0.22, 0.16, 0.1), m(s * (OW / 2 + 0.11), SPR - 0.05, hw + 0.03));
      }
      b.add(lime, new THREE.TorusGeometry(OW / 2 + 0.06, 0.07, 6, 14, Math.PI), m(0, SPR, hw + 0.02));
    };
    for (const r of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) face(r);
    b.box(dark, x1 - x0 - 0.4, 0.1, z1 - z0 - 0.4, tx, SILL - 0.12, tz);
    b.box(dark, x1 - x0 - 0.4, 0.12, z1 - z0 - 0.4, tx, B1 - 0.2, tz);
    // the bell on its wooden headstock
    b.box(dark, 2.6, 0.22, 0.26, tx, 15.05, tz);
    b.add(bronze, lathe([[0.02, 0], [0.5, 0], [0.52, 0.06], [0.46, 0.14], [0.36, 0.34], [0.32, 0.62], [0.3, 0.8], [0.22, 0.88], [0.08, 0.92], [0.06, 1.02], [0, 1.04]], 18), trs(tx, 14.02, tz));
    // cornice
    b.box(lime, x1 - x0 + 0.28, 0.2, z1 - z0 + 0.28, tx, B1, tz);
    b.box(lime, x1 - x0 + 0.54, 0.2, z1 - z0 + 0.54, tx, B1 + 0.2, tz);
    b.box(lime, x1 - x0 + 0.8, 0.15, z1 - z0 + 0.8, tx, B1 + 0.4, tz);
    // top stage (Broster's photo): square attic with its own small cornice, a low four-sided bell-cast cap,
    // neck and ball finial, iron spike
    const C0 = B1 + 0.55, AT = C0 + 1.0, ah = hw - 0.35;
    b.box(cupola, ah * 2, AT - C0, ah * 2, tx, C0, tz);
    b.box(lime, ah * 2 + 0.2, 0.1, ah * 2 + 0.2, tx, AT, tz);
    b.box(lime, ah * 2 + 0.44, 0.12, ah * 2 + 0.44, tx, AT + 0.1, tz);
    const capProfile: [number, number][] = [[1.82, 0], [1.8, 0.06], [1.58, 0.17], [1.34, 0.32], [1.13, 0.5], [0.92, 0.68], [0.68, 0.85], [0.44, 0.97], [0.22, 1.04], [0.001, 1.07]];
    const cap = new THREE.LatheGeometry(capProfile.map(([r, y]) => new THREE.Vector2(r * Math.SQRT2, y)), 4, Math.PI / 4);
    cap.deleteAttribute('normal'); // flat faces
    b.add(cupola, cap, trs(tx, AT + 0.22, tz));
    b.add(cupola, lathe([[0.16, 0], [0.1, 0.12], [0.09, 0.22], [0.14, 0.27], [0, 0.29]], 10), trs(tx, AT + 1.25, tz));
    b.add(cupola, new THREE.SphereGeometry(0.24, 12, 8), trs(tx, AT + 1.76, tz));
    b.add(iron, new THREE.CylinderGeometry(0.02, 0.03, 0.5, 5), trs(tx, AT + 2.2, tz));
  }

  const grp = b.build('church');
  grp.position.set(F.x, terrain.heightAt(F.x, F.z), F.z);
  grp.rotation.y = F.rot;

  // ---- colliders: convex hulls of the nave, chancel, tower, annex and the door step
  if (phys) {
    grp.updateMatrixWorld(true);
    const M = grp.matrixWorld, w = new THREE.Vector3();
    const hull = (pts: number[][]) => {
      const arr = new Float32Array(pts.length * 3);
      pts.forEach(([x, y, z], i) => { w.set(x, y, z).applyMatrix4(M); arr[i * 3] = w.x; arr[i * 3 + 1] = w.y; arr[i * 3 + 2] = w.z; });
      const d = phys.R.ColliderDesc.convexHull(arr);
      if (d) phys.world.createCollider(d);
    };
    const box = (xa: number, xb: number, ya: number, yb: number, za: number, zb: number) =>
      [[xa, ya, za], [xb, ya, za], [xa, ya, zb], [xb, ya, zb], [xa, yb, za], [xb, yb, za], [xa, yb, zb], [xb, yb, zb]];
    hull([...box(-FH, FH, BOT, EAVE, NZ, FZ + 0.3), [0, RIDGE, NZ], [0, RIDGE, FZ - 0.5]]);
    hull([...box(CH.x0, CH.x1, BOT, CH.eave, CH.z0, NZ + 0.2), [cx, CH.ridge, NZ], [cx, CH.ridge, CH.z0 + 5]]);
    hull([...box(TW.x0, TW.x1, BOT, 17.25, TW.z0, TW.z1), [(TW.x0 + TW.x1) / 2, 19.8, (TW.z0 + TW.z1) / 2]]);
    hull(box(AN.x0, AN.x1, BOT, AN.h + 0.5, AN.z0, AN.z1));
    hull(box(-1.65, 1.65, BOT, 0.15, FZ, FZ + 0.95));
  }
  return grp;
}
