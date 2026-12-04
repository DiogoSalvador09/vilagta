// The white factory on Avenida Engenheiro Sebastião Ramirez by the pine wood (OSM 264601557, a 2014 outline tagged
// industrial). b_rota_casa.ts drew it as one long flat-roofed white shed with a row of small windows; the friend, 4 Dec:
// "this doesnt exist irl its another type of building". From the Google Photorealistic 3D Tiles (a top view and the
// four elevations, Dec 2026): four white gabled halls side by side, ridges running east-west, their gable ends on the
// east and west fronts, eaves ~7 m and ridges ~9.5 m (heights.json 7.3 / 9.5). Their south slopes carry the solar
// panels (the north hall only a small array at its west end). Between the second and the third hall a flat two-storey
// block round an open patio with a round fountain, its plant deck beside it; on the wood side the green glass entrance
// (green curtain wall, green glass roof), a dark glazed lobby door further south and a roller door in the south hall.
// Plain white plaster all round: four slit windows high on the east front, a steel door and two vents on the north one.
// Frame F: s along the north front from the west corner (0..W), d = depth south from it (0..D), y above the lowest
// corner. Everything is drawn here (house() fronts with mass and roof off), so refShells adds nothing over it.
import * as THREE from 'three';
import { Fr, glassMat, paintMat, textTex, ccw, type P } from './kit';
import type { CB } from './kit';
import type { RefModule } from './index';
import { house, mats, HIDDEN, type Opening } from './facade';

const NW: P = [105.4, 780.6], NE: P = [162.4, 765.7], SE: P = [187.1, 859.4], SW: P = [130.1, 874.3];
const RING: P[] = [NW, NE, SE, SW];
const T = 0.3;                                   // wall thickness (facade.ts's)
const E = 7.0;                                   // the halls' eaves
const PITCH = Math.tan((15 * Math.PI) / 180);
/** the halls, north to south: [d0, d1] */
const HALLS: [number, number][] = [[0, 16.7], [16.7, 33.3], [57.5, 78.2], [78.2, 96.9]];
const M0 = 33.3, M1 = 57.5, MD = 7.4, MP = 7.8;  // the middle block: north / south walls, deck, parapet top
const PAT = { s0: 16.1, s1: 34.7, d0: 35.3, d1: 50.4 };   // its open patio
/** solar fields on the halls' south slopes, [s0, s1, d0, d1] as the top view shows them */
const SOLAR: [number, number, number, number][] = [
  [3.5, 10.1, 9.1, 15.8],
  [1.0, 16.6, 26.1, 33.0], [18.1, 28.7, 26.1, 33.0], [29.2, 35.2, 26.1, 33.0], [36.0, 57.9, 26.1, 33.0],
  [1.5, 16.6, 68.3, 73.8], [17.6, 29.2, 68.3, 73.8], [30.7, 57.4, 68.3, 73.8],
  [0.8, 28.2, 88.7, 95.8], [29.4, 58.1, 88.7, 95.8],
];

const UP = new THREE.Vector3(0, 1, 0);
/** A slab on a sloping plane over s0..s1 of F, from (dLo, yLo) up to (dHi, yHi) (d along F's normal, y absolute): its
 *  top face `lift` over the plane, `th` thick; uv in metres / (tu, tv) along s and up the slope (textures kept as laid). */
function slope(cb: CB, mat: THREE.Material, F: Fr, s0: number, s1: number, dLo: number, yLo: number, dHi: number, yHi: number, th: number, lift = 0, tu = 1, tv = 1) {
  const run = dHi - dLo, rise = yHi - yLo, L = Math.hypot(run, rise), w = Math.abs(s1 - s0);
  const X = new THREE.Vector3(F.tx, 0, F.tz), Y = new THREE.Vector3(F.nx, 0, F.nz).multiplyScalar(run / L).addScaledVector(UP, rise / L);
  const Z = new THREE.Vector3().crossVectors(X, Y);
  if (Z.y < 0) { X.negate(); Z.negate(); }   // (a slope rising the other way: keep its face up)
  const g = new THREE.BoxGeometry(w, L, th);
  g.translate(0, 0, lift - th / 2);
  const pos = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < pos.count; i++) uv.setXY(i, (pos.getX(i) + w / 2) / tu, (pos.getY(i) + L / 2) / tv);
  const [x, z] = F.W((s0 + s1) / 2, (dLo + dHi) / 2);
  cb.b.add(mat, g, new THREE.Matrix4().makeBasis(X, Y, Z).setPosition(x, (yLo + yHi) / 2, z));
}

/** A gable end over s0..s1 of a front, from y0 up `rise` at the middle; 5 cm under the roof plane, in the wall's depth. */
function gableTop(cb: CB, mat: THREE.Material, F: Fr, s0: number, s1: number, y0: number, rise: number) {
  const sh = new THREE.Shape([new THREE.Vector2(s0, y0 - 0.05), new THREE.Vector2(s1, y0 - 0.05), new THREE.Vector2((s0 + s1) / 2, y0 + rise - 0.05)]);
  cb.geo(mat, new THREE.ExtrudeGeometry(sh, { depth: T, bevelEnabled: false }), F, 0, -T, 0);
}

/** 1.0 x 1.7 m panels, one per tile: dark blue cells in an aluminium frame. */
function solarMat(cb: CB): THREE.Material {
  const t = textTex(64, 108, (x) => {
    x.fillStyle = '#c3c7cc'; x.fillRect(0, 0, 64, 108);
    const g = x.createLinearGradient(0, 0, 64, 108); g.addColorStop(0, '#2b3b5e'); g.addColorStop(1, '#172139');
    x.fillStyle = g; x.fillRect(2, 2, 60, 104);
    x.strokeStyle = 'rgba(160,178,210,0.32)'; x.lineWidth = 1;
    for (let i = 1; i < 6; i++) { const xx = 2 + (60 * i) / 6; x.beginPath(); x.moveTo(xx, 2); x.lineTo(xx, 106); x.stroke(); }
    for (let j = 1; j < 10; j++) { const yy = 2 + (104 * j) / 10; x.beginPath(); x.moveTo(2, yy); x.lineTo(62, yy); x.stroke(); }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  const m = new THREE.MeshStandardMaterial({ map: t, roughness: 0.22, metalness: 0.35 });
  cb.b.setUV(m, 1, true);
  return m;
}

function build(cb: CB) {
  const F = Fr.on(NW, NE), W = Math.hypot(NE[0] - NW[0], NE[1] - NW[1]), D = Math.hypot(SE[0] - NE[0], SE[1] - NE[1]);
  const g = cb.base(RING), y = (v: number) => g + v;
  const q = (s0: number, s1: number, d0: number, d1: number): P[] => ccw([F.W(s0, d0), F.W(s1, d0), F.W(s1, d1), F.W(s0, d1)]);
  const wall = mats.plaster('#f2f1ec'), plinth = { y: 0.35, c: '#dedcd5' };
  const mullion = paintMat('#3b4045', 0.45, 0.5), green = new THREE.MeshStandardMaterial({ color: '#2f7d58', roughness: 0.12, metalness: 0.3 });

  // ---- the four fronts (s from a to b; house() cuts the openings), the gable ends over the walls
  house(cb, { a: NE, b: NW, ring: RING, eave: E, wall, plinth, mass: false, roof: false, openings: [   // north, s from the east
    { kind: 'door', s: 14.5, w: 0.9, y0: 0, h: 2.15, col: '#5d6367', fill: 'panels', frame: 'none' },
    { kind: 'win', s: 51.3, w: 0.8, y0: 2.75, h: 0.35, col: '#d4d4cf', fill: 'louvres', frame: 'none' },
    { kind: 'win', s: 52.6, w: 0.8, y0: 2.75, h: 0.35, col: '#d4d4cf', fill: 'louvres', frame: 'none' },
  ] });
  const west = house(cb, { a: NW, b: SW, ring: RING, eave: E, wall, plinth, mass: false, roof: false, openings: [   // s = d
    { kind: 'win', s: 37.6, w: 4.6, y0: 0, h: 6.4, col: '#3b4045', fill: 'glass', cols: 1, rows: 1, frame: 'none', depth: 0.12 },
    { kind: 'door2', s: 53.5, w: 4.4, y0: 0, h: 3.0, col: '#30353a', fill: 'glass', cols: 4, rows: 2, frame: 'none' },
    { kind: 'door2', s: 84.5, w: 4.2, y0: 0, h: 4.4, col: '#a9adb0', fill: 'alu', shutter: 1, frame: 'none' },
  ] });
  const slit = (s: number): Opening => ({ kind: 'win', s, w: 0.9, y0: 4.9, h: 0.5, col: '#e6e6e1', fill: 'alu', cols: 1, rows: 1, frame: 'none' });
  const east = house(cb, { a: SE, b: NE, ring: RING, eave: E, wall, plinth, mass: false, roof: false, openings: [48.5, 52.3, 53.9, 57.4].map(slit) });   // s = D - d
  house(cb, { a: SW, b: SE, ring: RING, eave: E, wall, plinth, mass: false, roof: false, openings: [] });   // south, on the old sheds
  for (const [d0, d1] of HALLS) {
    const r = ((d1 - d0) / 2) * PITCH;
    gableTop(cb, wall, west.F, d0, d1, y(E), r);
    gableTop(cb, wall, east.F, D - d1, D - d0, y(E), r);
  }
  // the green curtain wall in its opening, its double glass door
  const WF = west.F;
  cb.box(green, WF, 35.32, 39.88, -0.07, -0.04, y(0), y(6.4));
  for (let k = 0; k <= 4; k++) { const s = 35.3 + k * 1.15; cb.box(mullion, WF, s - 0.035, s + 0.035, -0.06, 0, y(0), y(6.4)); }
  for (const yy of [0.035, 2.4, 4.4, 6.365]) cb.box(mullion, WF, 35.3, 39.9, -0.06, 0, y(yy - 0.035), y(yy + 0.035));
  cb.box(glassMat('#26303a'), WF, 36.5, 38.7, -0.045, -0.035, y(0.07), y(2.365));
  cb.box(mullion, WF, 37.57, 37.63, -0.06, 0, y(0.07), y(2.365));

  // ---- the middle block: its walls over the halls' gutters, the deck round the patio and the green box, the patio
  cb.box(wall, F, 0.15, W - 0.15, M0, M0 + 0.25, y(E - 0.1), y(MP));
  cb.box(wall, F, 0.15, W - 0.15, M1 - 0.25, M1, y(E - 0.1), y(MP));
  cb.box(wall, WF, M0, M1, -T, 0, y(E), y(MP));
  cb.box(wall, east.F, D - M1, D - M0, -T, 0, y(E), y(MP));
  const deck = paintMat('#d9d8d3', 0.9, 0), i = 0.1;
  for (const [s0, s1, d0, d1] of [
    [0.15, PAT.s0 - i, M0 + i, 35.3], [4.5, PAT.s0 - i, 35.3, 39.9], [0.15, PAT.s0 - i, 39.9, M1 - i],
    [PAT.s0 - i, PAT.s1 + i, M0 + i, PAT.d0 - i], [PAT.s0 - i, PAT.s1 + i, PAT.d1 + i, M1 - i], [PAT.s1 + i, W - 0.15, M0 + i, M1 - i],
  ] as const) cb.box(deck, F, s0, s1, d0, d1, y(MD - 0.2), y(MD));
  cb.box(green, F, 0.3, 4.5, 35.3, 39.9, y(MD - 0.15), y(MD - 0.05));                    // the green box's glass roof
  cb.box(glassMat('#273036'), F, 0.6, 5.0, 51.0, 56.0, y(MD), y(MD + 0.06));              // the lobby's dark skylight
  cb.box(paintMat('#b4b5b1', 0.9, 0), F, 7.5, 15.6, 35.6, 50.0, y(MD), y(MD + 0.03));    // the plant deck
  // the patio: four walls with two floors of windows facing in, light stone paving, the round fountain
  const ws = { frame: paintMat('#d9d9d4', 0.4, 0.3), glass: glassMat('#2d3840'), cols: 2, rows: 1, ft: 0.06, reveal: paintMat('#1d2024', 0.9, 0) };
  for (const [a, b] of [[[PAT.s0, PAT.d0], [PAT.s1, PAT.d0]], [[PAT.s1, PAT.d1], [PAT.s0, PAT.d1]], [[PAT.s0, PAT.d1], [PAT.s0, PAT.d0]], [[PAT.s1, PAT.d0], [PAT.s1, PAT.d1]]] as const) {
    const A = F.W(a[0], a[1]), B = F.W(b[0], b[1]), Fp = Fr.on(A, B), L = Math.hypot(B[0] - A[0], B[1] - A[1]);
    cb.box(wall, Fp, -T, L + T, -T, 0, y(-0.3), y(MP));
    const n = Math.floor((L - 1.2) / 3.1), s0 = (L - (n - 1) * 3.1) / 2;
    for (let k = 0; k < n; k++) for (const yy of [0.9, 4.2]) cb.win(Fp, s0 + k * 3.1, y(yy), 1.3, 1.5, ws);
  }
  const [fx, fz] = F.W(25.4, 43.9), fy = Math.max(g, cb.ground([fx, fz])) + 0.06, stone = mats.stone('#d8d0c0');
  cb.box(mats.stone('#cdbfa6'), F, PAT.s0, PAT.s1, PAT.d0, PAT.d1, fy - 0.2, fy);
  cb.b.add(stone, new THREE.CylinderGeometry(1.62, 1.68, 0.45, 32), new THREE.Matrix4().makeTranslation(fx, fy + 0.225, fz));
  cb.b.add(glassMat('#2b5563'), new THREE.CircleGeometry(1.45, 32).rotateX(-Math.PI / 2), new THREE.Matrix4().makeTranslation(fx, fy + 0.455, fz));
  cb.b.add(stone, new THREE.CylinderGeometry(0.22, 0.3, 0.8, 16), new THREE.Matrix4().makeTranslation(fx, fy + 0.4, fz));

  // ---- the halls' roofs: two slopes each (eaves overhanging on the north and south fronts), ridge caps, valley
  // gutters, the solar fields on the south slopes
  const roof = paintMat('#e4e3de', 0.55, 0.1), cap = paintMat('#d3d2cc', 0.5, 0.2), gutter = paintMat('#8e9294', 0.5, 0.4);
  HALLS.forEach(([d0, d1], k) => {
    const dm = (d0 + d1) / 2, r = (dm - d0) * PITCH;
    const n0 = k === 0 ? d0 - 0.35 : d0, n1 = k === HALLS.length - 1 ? d1 + 0.35 : d1;
    slope(cb, roof, F, -0.25, W + 0.25, n0, y(E - (d0 - n0) * PITCH), dm, y(E + r), 0.16);
    slope(cb, roof, F, -0.25, W + 0.25, n1, y(E - (n1 - d1) * PITCH), dm, y(E + r), 0.16);
    cb.box(cap, F, -0.3, W + 0.3, dm - 0.18, dm + 0.18, y(E + r - 0.06), y(E + r + 0.07));
  });
  for (const d of [16.7, 78.2]) cb.box(gutter, F, -0.25, W + 0.25, d - 0.2, d + 0.2, y(E - 0.08), y(E + 0.03));
  const solar = solarMat(cb);
  for (const [s0, s1, a, b] of SOLAR) {
    const hall = HALLS.find(([d0, d1]) => a >= (d0 + d1) / 2 - 0.01 && b <= d1 + 0.01);
    if (!hall) continue;
    const at = (d: number) => y(E + (hall[1] - d) * PITCH);
    slope(cb, solar, F, s0, s1, b, at(b), a, at(a), 0.05, 0.12, 1.0, 1.7);
  }

  // ---- colliders: the halls up into their roofs, the middle block round the open patio
  cb.mass(HIDDEN, q(0, W, 0, M0), y(-0.5), y(E + 1.1));
  cb.mass(HIDDEN, q(0, W, M1, D), y(-0.5), y(E + 1.3));
  for (const [s0, s1, d0, d1] of [[0, PAT.s0, M0, M1], [PAT.s1, W, M0, M1], [PAT.s0, PAT.s1, M0, PAT.d0], [PAT.s0, PAT.s1, PAT.d1, M1]] as const) cb.mass(HIDDEN, q(s0, s1, d0, d1), y(-0.5), y(MP));
}

const mod: RefModule = { name: 'ramirez-fabrica', ids: [264601557], build };
export default mod;
