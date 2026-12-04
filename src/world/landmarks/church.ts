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
import { IN, interiorBoxes, vaultHulls } from './churchPlan';
// (bundled, not a lazy chunk: every deploy renames chunks, so a game left open across a push got a 404 here and the
// doors never opened; it is still only built when the camera comes near)
import { buildChurchInterior, type ChurchInterior } from './churchInterior';

/** What the interior needs from the game: the renderer (env-map capture, async compile), scene and camera. */
export interface ChurchGfx { renderer: THREE.WebGLRenderer; scene: THREE.Scene; camera: THREE.PerspectiveCamera }
/** Per frame: the camera, the player (or vehicle) position, whether the player is on foot, and what must still be
 *  drawn when the church seals itself off (the player, weapon effects). */
export interface ChurchCtx { camera: THREE.Camera; pos: THREE.Vector3; onFoot: boolean; keep?: readonly THREE.Object3D[] }
/** Indoors with the doorway out of the frame the camera drops layer 0 (the town) and draws only the interior
 *  (layer 3) and what is also put on this layer: the church shell, the player, every light (so no light count
 *  changes and no shader recompiles). */
const SEALED = 4;
export interface Church {
  group: THREE.Group;
  update(time: number, ctx?: ChurchCtx): void;
  /** Debug / screenshots: force the door open (true) or shut (false); null = automatic. */
  door: boolean | null;
  readonly state: { loaded: boolean; inside: boolean; open: number; visible: boolean; sealed: boolean };
  interior: ChurchInterior | null;
  /** Build the interior now (behind the loading screen); resolves when it is ready. */
  preload(): Promise<void>;
}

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

export function buildChurch(terrain: Terrain, phys?: Physics, gfx?: ChurchGfx): Church {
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
  // Facade wall pierced by the main door (its leaves swing in), the two flanks, the rear wall opened by the
  // triumphal arch into the chancel, with its gable closing under the roof.
  const { hw: DW, y1: DY1 } = IN.DOOR, { hw: AW, spr: AS } = IN.ARCH, ACX = IN.CX;
  for (const s of [-1, 1]) b.box(wall, HW - DW, EAVE - 0.45 - BOT, 0.9, s * (HW + DW) / 2, BOT, FZ - 0.45);
  b.box(wall, DW * 2, EAVE - 0.45 - DY1, 0.9, 0, DY1, FZ - 0.45);
  b.box(lime, DW * 2, IN.FL - BOT, 0.9, 0, BOT, FZ - 0.45); // threshold
  for (const s of [-1, 1]) b.box(wall, 0.9, EAVE - 0.45 - BOT, FZ - NZ, s * (HW - 0.45), BOT, (NZ + FZ) / 2);
  b.box(wall, ACX - AW + HW, EAVE - BOT, 0.9, (ACX - AW - HW) / 2, BOT, NZ + 0.45);
  b.box(wall, HW - ACX - AW, EAVE - BOT, 0.9, (ACX + AW + HW) / 2, BOT, NZ + 0.45);
  b.add(wall, spandrel(AW * 2, EAVE - AS, 0.9), trs(ACX, AS, NZ));
  const slope = (RIDGE - EAVE - 0.05) / 8.05; // roof rise per metre
  const he = EAVE + 0.05 + (8.05 - HW) * slope - EAVE - 0.06;
  const gable = new THREE.Shape([new THREE.Vector2(-HW, 0), new THREE.Vector2(HW, 0), new THREE.Vector2(HW, he), new THREE.Vector2(0, RIDGE - EAVE - 0.06), new THREE.Vector2(-HW, he)]);
  b.add(wall, new THREE.ExtrudeGeometry(gable, { depth: 0.9, bevelEnabled: false }), trs(0, EAVE, NZ));

  // Base course (limestone plinth) across the facade between the pilasters.
  { // either side of the doorway (it stops behind the door frame's plinth blocks)
    const xo = FH - 1.72 + 0.05, xi = 1.3;
    for (const s of [-1, 1]) b.box(lime, xo - xi, 1.1 - BOT, 0.1, s * (xo + xi) / 2, BOT, FZ + 0.04);
  }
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
  // The two leaves are their own meshes, hinged on the jambs, swinging inwards (panelled on both faces).
  const leaves: THREE.Group[] = [];
  {
    const z0 = FZ, dy = 0.15, dh = 5.0, lw = DW - 0.03;
    for (const s of [-1, 1]) {
      const lb = new Batch(), hx = s * lw, X = (x: number) => x - hx;
      lb.box(door, lw, DY1 - 0.22, 0.08, X(s * lw / 2), 0.22, 0);
      if (s > 0) lb.box(doorPanel, 0.06, DY1 - 0.22, 0.04, X(0.03), 0.22, 0.06);
      for (const f of [1, -1]) {
        const px = X(s * 0.62);
        lb.box(doorPanel, 0.84, 3.0, 0.05, px, dy + 0.42, f * 0.06);
        lb.box(door, 0.58, 2.5, 0.05, px, dy + 0.67, f * 0.09);
        lb.box(doorPanel, 0.84, 0.9, 0.05, px, dy + 3.75, f * 0.06);
        lb.box(door, 0.56, 0.62, 0.05, px, dy + 3.89, f * 0.09);
        lb.box(doorPanel, 1.16, 0.12, 0.04, px, dy + 3.52, f * 0.06);
      }
      lb.box(iron, 0.05, 0.3, 0.05, X(s * 0.12), 2.3, 0.1); // ring pull
      const g = lb.build('church-door');
      g.position.set(hx, 0, z0 + 0.03);
      g.userData.side = s;
      leaves.push(g);
    }
    for (const s of [-1, 1]) {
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
  // Hollow: side walls and the rear wall (0.8 m) round the sanctuary, open to the nave through the arch.
  const cx = (CH.x0 + CH.x1) / 2, chH = CH.eave - 0.35 - BOT, cxa = IN.CX - IN.CA, cxb = IN.CX + IN.CA;
  b.box(wall, cxa - CH.x0, chH, NZ - CH.z0, (CH.x0 + cxa) / 2, BOT, (NZ + CH.z0) / 2);
  b.box(wall, CH.x1 - cxb, chH, NZ - CH.z0, (CH.x1 + cxb) / 2, BOT, (NZ + CH.z0) / 2);
  b.box(wall, cxb - cxa, chH, IN.CZ1 - CH.z0, IN.CX, BOT, (IN.CZ1 + CH.z0) / 2);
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

  for (const l of leaves) grp.add(l);

  // ---- colliders: the hollow shell (walls round the door gap and the arch, roof slabs), the vaults seen from
  // below (the foot camera stops under them), the furnishings, tower, annex and the door step. A blocker fills
  // the doorway while the leaves are shut (they only open for someone on foot, so no car drives in).
  let blocker: { setEnabled(on: boolean): void } | null = null;
  if (phys) {
    grp.updateMatrixWorld(true);
    const M = grp.matrixWorld, w = new THREE.Vector3();
    const hull = (pts: number[][]) => {
      const arr = new Float32Array(pts.length * 3);
      pts.forEach(([x, y, z], i) => { w.set(x, y, z).applyMatrix4(M); arr[i * 3] = w.x; arr[i * 3 + 1] = w.y; arr[i * 3 + 2] = w.z; });
      const d = phys.R.ColliderDesc.convexHull(arr);
      return d ? phys.world.createCollider(d) : null;
    };
    const box = (xa: number, xb: number, ya: number, yb: number, za: number, zb: number) =>
      [[xa, ya, za], [xb, ya, za], [xa, ya, zb], [xb, ya, zb], [xa, yb, za], [xb, yb, za], [xa, yb, zb], [xb, yb, zb]];
    const slab = (pts: THREE.Vector3[], t = 0.35) => hull(pts.flatMap((p) => [[p.x, p.y, p.z], [p.x, p.y - t, p.z]]));
    // facade either side of the door and over it, the threshold
    hull(box(-FH, -DW, BOT, EAVE, IN.Z0, FZ + 0.3));
    hull(box(DW, FH, BOT, EAVE, IN.Z0, FZ + 0.3));
    hull(box(-DW, DW, DY1, EAVE, IN.Z0, FZ + 0.3));
    hull(box(-DW, DW, BOT, IN.FL, IN.Z0, FZ));
    hull([[-XR, PB, FZ - 0.73], [XR, PB, FZ - 0.73], [0, APX, FZ - 0.73], [-XR, PB, FZ + 0.3], [XR, PB, FZ + 0.3], [0, APX, FZ + 0.3]]);
    // flanks (to the inner lining), the arch wall either side of the arch and over it in slices
    hull(box(-FH, -IN.X, BOT, EAVE, NZ, IN.Z0));
    hull(box(IN.X, FH, BOT, EAVE, NZ, IN.Z0));
    hull(box(-FH, ACX - AW, BOT, EAVE, NZ, IN.Z1));
    hull(box(ACX + AW, FH, BOT, EAVE, NZ, IN.Z1));
    for (let k = 0; k < 6; k++) {
      const a0 = (Math.PI * k) / 6, a1 = (Math.PI * (k + 1)) / 6, pts: number[][] = [];
      for (const a of [a0, a1]) for (const z of [NZ, IN.Z1]) pts.push([ACX + Math.cos(a) * AW, AS + Math.sin(a) * AW, z], [ACX + Math.cos(a) * AW, EAVE, z]);
      hull(pts);
    }
    {
      const ex = 8.05, ey = EAVE + 0.05, z1 = FZ - 0.05, z0 = NZ - 0.25;
      for (const s of [-1, 1]) slab([V(s * ex, ey, z1), V(s * ex, ey, z0), V(0, RIDGE, z0), V(0, RIDGE, z1)]);
    }
    // chancel walls and roof
    hull(box(CH.x0, cxa, BOT, CH.eave, CH.z0, NZ));
    hull(box(cxb, CH.x1, BOT, CH.eave, CH.z0, NZ));
    hull(box(CH.x0, CH.x1, BOT, CH.eave, CH.z0, IN.CZ1));
    {
      const o = 0.32, xa = CH.x0 - o, xb = CH.x1 + o, za = CH.z0 - o, zf = NZ + 0.25, ey = CH.eave;
      const zr = za + (xb - xa) / 2, r0 = V(cx, CH.ridge, zf), r1 = V(cx, CH.ridge, zr);
      slab([V(xa, ey, zf), V(xa, ey, za), r1, r0]);
      slab([V(xb, ey, za), V(xb, ey, zf), r0, r1]);
      slab([V(xa, ey, za), V(xb, ey, za), r1]);
    }
    for (const h of vaultHulls()) hull(h);
    for (const a of interiorBoxes()) hull(box(...a));
    hull([...box(TW.x0, TW.x1, BOT, 17.25, TW.z0, TW.z1), [(TW.x0 + TW.x1) / 2, 19.8, (TW.z0 + TW.z1) / 2]]);
    hull(box(AN.x0, AN.x1, BOT, AN.h + 0.5, AN.z0, AN.z1));
    hull(box(-1.65, 1.65, BOT, 0.15, FZ, FZ + 0.95));
    blocker = hull(box(-DW, DW, IN.FL, DY1, IN.Z0 + 0.25, FZ - 0.15));
  }

  // ---- the interior: built behind the loading screen (main.ts calls preload(); otherwise when the camera first
  // comes within ~60 m), drawn only from inside or from in front of the open door; the door opens for the player
  // on foot; the eye adapts indoors. Built on the way in, its 17 MB of geometry went up to the GPU in one frame and
  // its shaders compiled mid-drive: 0.2 s and 0.07 s freezes as you first neared the praça (perf, 4 Dec).
  let building: Promise<void> | null = null;
  const build = () => building ??= gfx
    ? buildChurchInterior(gfx, grp).then((i) => { church.interior = i; church.state.loaded = true; }).catch((e) => console.error('church interior failed', e))
    : Promise.resolve();
  const church: Church = { group: grp, door: null, interior: null, state: { loaded: false, inside: false, open: 0, visible: false, sealed: false }, update: () => {}, preload: build };
  const inv = new THREE.Matrix4(), loc = new THREE.Vector3(), pl = new THREE.Vector3();
  const doorBox = new THREE.Box3(), fr = new THREE.Frustum(), pm = new THREE.Matrix4();
  let invReady = false, lastT = -1, open = 0, adapt = 1, baseExp = 1, lastExp = -1;
  let sealed = false, shellMarked = false;
  const markShell = (o: THREE.Object3D, skip: THREE.Object3D) => { if (o === skip) return; o.layers.enable(SEALED); for (const c of o.children) markShell(c, skip); };
  church.update = (time, ctx) => {
    const dt = lastT < 0 ? 0 : Math.min(0.1, Math.max(0, time - lastT));
    lastT = time;
    if (!ctx || !gfx) return;
    if (!invReady) {
      grp.updateMatrixWorld(true); inv.copy(grp.matrixWorld).invert(); invReady = true;
      // the doorway (through the wall's thickness, a little wider), world-aligned: what must be out of the frame
      for (const x of [-DW - 0.2, DW + 0.2]) for (const y of [IN.FL - 0.1, DY1 + 0.1]) for (const z of [IN.Z0 - 0.05, FZ + 0.05]) doorBox.expandByPoint(V(x, y, z).applyMatrix4(grp.matrixWorld));
    }
    loc.copy(ctx.camera.position).applyMatrix4(inv);
    const away = Math.hypot(Math.max(0, Math.abs(loc.x) - 8), Math.max(0, loc.z), Math.max(0, -37 - loc.z));
    if (!building && away < 60) void build();
    const I = church.interior;
    // the door: standing open (the church is open: its gilt shows from the praça) while the player, on foot or
    // driving, is anywhere in front within ~50 m or inside; shut when he's gone (hysteresis)
    pl.copy(ctx.pos).applyMatrix4(inv);
    const dd = Math.hypot(pl.x, Math.max(0, pl.z - IN.Z0 + 0.5), Math.max(0, Math.abs(pl.y - 1) - 2));
    const inFront = pl.z > IN.Z0 - 0.5 || (Math.abs(pl.x) < IN.XO + 0.5 && pl.z > IN.CZ1 - 0.5);
    const want = church.door ?? (I !== null && ((ctx.onFoot && dd < 10) || (inFront && (dd < 50 || (open > 0.3 && dd < 60)))));
    open = church.door !== null ? (church.door ? 1 : 0) : THREE.MathUtils.clamp(open + (want ? dt * 0.95 : -dt * 0.6), 0, 1);
    const e = open * open * (3 - 2 * open);
    for (const l of leaves) l.rotation.y = -(l.userData.side as number) * e * 1.45;
    blocker?.setEnabled(open < 0.55);
    // where the eye is
    const inNave = Math.abs(loc.x) < IN.XO + 0.1 && loc.z < IN.Z0 + 0.05 && loc.z > IN.ZR && loc.y < 16;
    const inCh = Math.abs(loc.x - IN.CX) < IN.CA + 0.1 && loc.z <= IN.ZR && loc.z > IN.CZ1 - 0.1 && loc.y < 14;
    const inside = inNave || inCh;
    const front = open > 0.01 && loc.z >= IN.Z0 + 0.05 && loc.z < 90 && Math.abs(loc.x) < 70;
    const vis = I !== null && (inside || front);
    church.state.inside = inside; church.state.open = open; church.state.visible = vis;
    if (I) I.update(time, dt, loc, vis, inside);
    // sealed off: indoors with the door shut or the doorway out of the frame, the town is not drawn at all
    const cam = ctx.camera;
    let seal = false;
    if (inside && I) {
      if (open < 0.02) seal = true;
      else {
        cam.updateMatrixWorld();
        fr.setFromProjectionMatrix(pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
        seal = !fr.intersectsBox(doorBox);
      }
    }
    if (seal) {
      if (!sealed) {
        if (!shellMarked && I) { markShell(grp, I.group); shellMarked = true; }
        gfx.scene.traverse((o) => { if ((o as THREE.Light).isLight) o.layers.enable(SEALED); });
      }
      if (ctx.keep) for (const k of ctx.keep) k.traverse((o) => o.layers.enable(SEALED));
      cam.layers.enable(SEALED); cam.layers.disable(0);
    } else if (sealed) { cam.layers.enable(0); cam.layers.disable(SEALED); }
    sealed = seal;
    church.state.sealed = seal;
    // eye adaptation: the sky sets the exposure; scale it while inside (and only then)
    const r = gfx.renderer;
    if (r.toneMappingExposure !== lastExp) baseExp = r.toneMappingExposure;
    const goal = inside && I ? I.exposure : 1;
    adapt += (goal - adapt) * (1 - Math.exp(-dt * 2.2));
    if (Math.abs(adapt - 1) < 1e-3 && goal === 1) adapt = 1;
    lastExp = r.toneMappingExposure = baseExp * adapt;
  };
  return church;
}
