// Buildings rebuilt one by one from Diogo's reference photos (data/refs/sv, his Street View / Look Around set), on
// the outlines the 2024 LiDAR measures, each as its own model (the approved MIRAMIRA corner process,
// landmarks/miramira.ts). One function per building; REF_BUILDINGS lists the OSM ways they replace.
//  - Casa Coroa, Rua Almirante Cândido dos Reis 128 (OSM 281794248; photos 2018-08 .. 2026-05): narrow two-storey
//    house, white with salmon-pink pilasters, base band and cornice; ground floor: a wide shop opening (sheeted over)
//    in a pink panel with grooved bands, a door in a pink surround; upstairs: two brown-framed windows in pink
//    surrounds on small wrought-iron balconies carried by pink corbels; little stone brackets under the floor line.
//  - its neighbours, as in the same photos: nº 126 (281794233), single storey, white over a grey-blue plinth, a grey
//    glazed door in a grey surround, a grey pilaster at the far party line, a moulding band and a parapet with
//    coping, tiled roof behind; nº 130 (281794251), single storey, white over a pale stone plinth, a dark wooden door
//    in a stone surround, a lattice-glazed window in a grey surround, terracotta roof with its eave over the street.
import * as THREE from 'three';
import type { Terrain } from '../ground';
import type { Physics } from '../../sim/physics';
import { CB, Fr, type P, glassMat, paintMat, plasterMat, textTex } from './civicKit';
import { hipRoof, tileMat } from './kit';

/** OSM ways drawn here instead of by the generic pass (data.ts adds them to LANDMARK_BUILDINGS). */
export const REF_BUILDINGS = [281794248, 281794233, 281794251];

const ccw = (r: P[]): P[] => { let a = 0; for (let i = 0; i < r.length; i++) { const j = (i + 1) % r.length; a += r[i][0] * r[j][1] - r[j][0] * r[i][1]; } return a < 0 ? [...r].reverse() : r; };

/** A small wrought-iron balcony: stone slab, scroll panel front and sides, handrail; carried by two corbels. */
function ironBalcony(cb: CB, F: Fr, s: number, y: number, w: number, d: number, slab: THREE.Material, corbel: THREE.Material, iron: THREE.Material, scroll: THREE.Material) {
  cb.box(slab, F, s - w / 2, s + w / 2, 0, d, y - 0.1, y);
  cb.solid(F, s - w / 2, s + w / 2, 0, d, y - 0.1, y + 0.9);
  for (const e of [-1, 1]) { const c = s + e * (w / 2 - 0.16); cb.box(corbel, F, c - 0.05, c + 0.05, 0, d - 0.08, y - 0.22, y - 0.1); cb.box(corbel, F, c - 0.05, c + 0.05, 0, d * 0.45, y - 0.36, y - 0.22); }
  cb.box(iron, F, s - w / 2, s + w / 2, d - 0.04, d - 0.01, y + 0.86, y + 0.9);
  cb.plane(scroll, F, s, d - 0.025, y + 0.44, w - 0.04, 0.8);
  for (const e of [-1, 1]) cb.plane(scroll, F.sub(s + e * (w / 2 - 0.02), d / 2, e > 0 ? 3 : 1), 0, 0, y + 0.44, d - 0.04, 0.8);
}

function scrollTex() {
  return textTex(512, 256, (x) => {
    x.clearRect(0, 0, 512, 256); x.strokeStyle = '#1d1f21'; x.lineCap = 'round';
    x.lineWidth = 10; x.strokeRect(6, 6, 500, 244);
    x.lineWidth = 5; for (let i = 1; i < 10; i++) { x.beginPath(); x.moveTo(i * 51, 10); x.lineTo(i * 51, 246); x.stroke(); }
    x.lineWidth = 4;
    for (let i = 0; i < 5; i++) { const cx = 51 + i * 102; x.beginPath(); x.arc(cx, 70, 26, 0, Math.PI * 1.7); x.stroke(); x.beginPath(); x.arc(cx, 186, 26, Math.PI, Math.PI * 2.7); x.stroke(); }
  });
}

export function buildRefBuildings(terrain: Terrain, phys: Physics): THREE.Group {
  const g = new THREE.Group(); g.name = 'ref-builds';
  const cb = new CB(terrain, phys);
  const scroll = new THREE.MeshStandardMaterial({ map: scrollTex(), transparent: true, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.5, metalness: 0.5 });
  const iron = paintMat('#1d1f21', 0.5, 0.55);
  const fns: [string, () => void][] = [['casa-coroa', () => casaCoroa(cb, scroll, iron)], ['candido-126', () => candido126(cb)], ['candido-130', () => candido130(cb)]];
  for (const [name, f] of fns) { try { f(); } catch (e) { console.error(`ref build ${name} failed`, e); } }
  g.add(cb.build('ref-builds'));
  return g;
}

// ================================================================ Casa Coroa, Rua Almirante Cândido dos Reis 128
function casaCoroa(cb: CB, scroll: THREE.Material, iron: THREE.Material) {
  // LiDAR-registered outline (align.json): the front is the west wall, north end first
  const ring: P[] = [[-111.5, -82.4], [-103.8, -84.5], [-102.8, -80.8], [-104.7, -80.3], [-104.4, -78.8], [-110.1, -77.3]];
  const g0 = cb.base(ring), H = 6.6;
  const white = plasterMat('#f4f3ef'), pink = plasterMat('#f6b8a2'), pinkP = paintMat('#f3b19b', 0.75, 0);
  const groove = paintMat('#f6eee8', 0.7, 0);
  cb.mass(white, ccw(ring), g0 - 0.5, g0 + H);
  cb.mass(paintMat('#cfc9bd', 0.95, 0), ccw(ring), g0 + H - 0.02, g0 + H, false);
  const F = Fr.on([-111.5, -82.4], [-110.1, -77.3]), L = Math.hypot(1.4, 5.1);   // s from the north end (left in the photos)
  // pilasters at both edges, base band, cornice and a pink coping on the parapet
  cb.box(pink, F, 0, 0.3, 0, 0.06, g0, g0 + H - 0.3);
  cb.box(pink, F, L - 0.3, L, 0, 0.06, g0, g0 + H - 0.3);
  cb.box(pink, F, 0, L, 0, 0.05, g0 - 0.2, g0 + 0.42);
  cb.box(pinkP, F, -0.05, L + 0.05, 0, 0.18, g0 + H - 0.55, g0 + H - 0.32);
  cb.box(pinkP, F, -0.05, L + 0.05, 0, 0.1, g0 + H - 0.08, g0 + H + 0.06);
  // ground floor: the shop's pink panel with grooved bands, the sheeted opening, a white plate under its right side
  const p0 = 0.72, p1 = 3.95, op0 = 1.38, op1 = 3.25, yT = 2.95;
  // the panel round the opening (left, right, head), not over it
  cb.box(pink, F, p0, op0, 0, 0.05, g0 + 0.42, g0 + yT); cb.box(pink, F, op1, p1, 0, 0.05, g0 + 0.42, g0 + yT); cb.box(pink, F, op0, op1, 0, 0.05, g0 + 2.66, g0 + yT);
  for (let y = 0.75; y < yT - 0.1; y += 0.34) { cb.box(groove, F, p0, op0 - 0.02, 0.05, 0.058, g0 + y, g0 + y + 0.025); cb.box(groove, F, op1 + 0.02, p1, 0.05, 0.058, g0 + y, g0 + y + 0.025); }
  cb.box(white, F, op1 + 0.1, p1 - 0.08, 0.05, 0.06, g0 + 0.5, g0 + 0.82);
  cb.box(paintMat('#f2f1ec', 0.5, 0.1), F, op0 - 0.06, op1 + 0.06, 0, 0.07, g0 + 2.58, g0 + 2.66);       // the frame's head
  const sheet = new THREE.MeshStandardMaterial({ color: '#b9b2a0', roughness: 0.95, side: THREE.DoubleSide, emissive: '#3a372f', emissiveIntensity: 0.25 });
  cb.box(paintMat('#2b2e31', 0.5, 0.2), F, op0, op1, -0.12, -0.08, g0 + 0.42, g0 + 2.58);                // dark inside
  cb.box(paintMat('#f2f1ec', 0.5, 0.1), F, op0 - 0.06, op0, 0, 0.07, g0 + 0.42, g0 + 2.66); cb.box(paintMat('#f2f1ec', 0.5, 0.1), F, op1, op1 + 0.06, 0, 0.07, g0 + 0.42, g0 + 2.66);
  cb.plane(sheet, F, (op0 + op1) / 2, 0.03, g0 + 1.52, op1 - op0 - 0.04, 2.2);
  // the door to the right, in a pink surround, glazed and sheeted the same way
  const d0 = 4.15, d1 = 4.88;
  cb.box(pink, F, d0 - 0.14, d1 + 0.14, 0, 0.05, g0, g0 + 2.55);
  cb.box(paintMat('#f2f1ec', 0.45, 0.1), F, d0, d1, 0.0, 0.06, g0, g0 + 2.35);
  cb.plane(sheet, F, (d0 + d1) / 2, 0.065, g0 + 1.35, d1 - d0 - 0.16, 1.7);
  // floor line: a row of little stone brackets
  for (const s of [1.2, 2.3, 3.4, 4.5]) cb.box(paintMat('#f0c3b2', 0.7, 0), F, s - 0.05, s + 0.05, 0, 0.07, g0 + 3.1, g0 + 3.24);
  // upstairs: two windows in pink surrounds with brown frames, on iron balconies on pink corbels
  const frame = paintMat('#6b4630', 0.6, 0.05), glass = glassMat('#2a3036');
  for (const [s, w, bw] of [[2.25, 0.95, 1.4], [4.45, 0.8, 1.05]] as [number, number, number][]) {
    cb.win(F, s, g0 + 3.75, w, 1.5, { frame, glass, cols: 2, rows: 3, ft: 0.06, surround: pink, sw: 0.14, sp: 0.05 });
    ironBalcony(cb, F, s, g0 + 3.72, bw, 0.42, pinkP, pinkP, iron, scroll);
  }
}

/** The part of a ring that is a simple box behind a front: for roofs over a front range. */
function rangeRoof(cb: CB, F: Fr, L: number, depth: number, y: number, rise: number, over = 0.35) {
  cb.geo(tileMat('#b9705a'), hipRoof(L, depth, rise, over), F, L / 2, -depth / 2, y);
}

// ================================================================ nº 126 (south of Casa Coroa)
function candido126(cb: CB) {
  const ring: P[] = [[-104.4, -78.8], [-100.9, -79.8], [-99.8, -75.9], [-103.5, -74.9], [-103.2, -73.8], [-108.8, -72.4], [-110.1, -77.3]];
  const g0 = cb.base(ring), PAR = 3.55;
  const white = plasterMat('#f4f3ef'), grey = paintMat('#6e7781', 0.7, 0.05), band = paintMat('#e9e7e1', 0.7, 0);
  cb.mass(white, ccw(ring), g0 - 0.5, g0 + 3.1);
  const F = Fr.on([-110.1, -77.3], [-108.8, -72.4]), L = Math.hypot(1.3, 4.9);      // s from Casa Coroa's corner
  // the front stands up as a parapet over the roof's eave; a moulding band under it
  cb.box(white, F, 0, L, -0.25, 0, g0 + 3.1, g0 + PAR);
  cb.box(band, F, -0.02, L + 0.02, 0, 0.1, g0 + 2.85, g0 + 3.02);
  cb.box(band, F, -0.02, L + 0.02, -0.25, 0.06, g0 + PAR - 0.02, g0 + PAR + 0.06);
  cb.box(grey, F, 0, L, 0, 0.05, g0 - 0.2, g0 + 0.62);                                // grey-blue plinth
  cb.box(grey, F, L - 0.32, L, 0, 0.06, g0, g0 + PAR);                                // pilaster at the far party line
  // the door: grey surround, pale aluminium leaf with a glazed upper half
  const ds = 1.35;
  cb.box(grey, F, ds - 0.55, ds + 0.55, 0, 0.05, g0, g0 + 2.42);
  cb.box(paintMat('#c9ccce', 0.4, 0.5), F, ds - 0.4, ds + 0.4, 0.04, 0.08, g0, g0 + 2.22);
  cb.win(F.sub(0, 0.085, 0), ds, g0 + 1.1, 0.56, 0.95, { frame: paintMat('#b7bbbe', 0.4, 0.5), glass: glassMat('#3b4248'), cols: 1, rows: 1, ft: 0.04 });
  rangeRoof(cb, F, L - 0.1, 5.6, g0 + 3.08, 1.9, 0.0);
}

// ================================================================ nº 130 (north of Casa Coroa)
function candido130(cb: CB) {
  const ring: P[] = [[-112.8, -87.2], [-105.9, -89.0], [-106.0, -89.2], [-103.0, -90.0], [-102.0, -86.4], [-103.2, -86.1], [-102.8, -84.7], [-103.8, -84.5], [-111.5, -82.4]];
  const g0 = cb.base(ring), EAVE = 3.2;
  const white = plasterMat('#f4f3ef'), stone = paintMat('#d9d7d0', 0.8, 0), grey = paintMat('#a7acaf', 0.7, 0.05);
  cb.mass(white, ccw(ring), g0 - 0.5, g0 + EAVE);
  const F = Fr.on([-112.8, -87.2], [-111.5, -82.4]), L = Math.hypot(1.3, 4.8);      // s from the north end (left in the photo)
  cb.box(stone, F, 0, L, 0, 0.05, g0 - 0.2, g0 + 0.5);                                // pale stone plinth
  cb.box(paintMat('#ecebe6', 0.7, 0), F, -0.02, L + 0.02, 0, 0.12, g0 + EAVE - 0.22, g0 + EAVE - 0.05);   // eave band
  // dark wooden door in a stone surround
  const ds = 0.85;
  cb.box(stone, F, ds - 0.6, ds + 0.6, 0, 0.05, g0, g0 + 2.45);
  cb.box(paintMat('#3e2a1e', 0.65, 0.05), F, ds - 0.43, ds + 0.43, 0.04, 0.08, g0, g0 + 2.2);
  for (const k of [-1, 1]) cb.box(paintMat('#4a3324', 0.65, 0.05), F, ds + k * 0.21 - 0.15, ds + k * 0.21 + 0.15, 0.08, 0.1, g0 + 0.35, g0 + 1.9);
  // the window: dark wooden frame with lattice glazing, grey surround
  cb.win(F, 2.75, g0 + 0.95, 1.0, 1.25, { frame: paintMat('#2d211a', 0.6, 0.05), glass: glassMat('#2b3136'), cols: 2, rows: 3, ft: 0.07, surround: grey, sw: 0.17, sp: 0.04, sill: grey });
  // terracotta roof, its eave over the street
  rangeRoof(cb, F, L, 5.2, g0 + EAVE - 0.02, 1.8, 0.4);
}
