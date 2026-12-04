// Casa Coroa (Rua Almirante Cândido dos Reis 128, OSM 281794248) and its two single-storey neighbours nº 126
// (281794233) and nº 130 (281794251), from Diogo's photos 2018-08 .. 2026-05, on the LiDAR-registered outlines.
//  - Casa Coroa: narrow two-storey house, white with salmon-pink pilasters, base band and cornice; ground floor: a wide
//    shop opening (sheeted over) in a pink panel with grooved bands, a glazed door in a pink surround; upstairs: two
//    brown-framed windows in pink surrounds on small wrought-iron balconies carried by pink corbels.
//  - nº 126: white over a grey-blue plinth, a grey glazed door in a grey surround, grey party pilaster, moulding band
//    and parapet, tiled roof behind. nº 130: pale stone plinth, dark panelled door in a stone surround, lattice window
//    in a grey surround, terracotta roof with its eave over the street.
import * as THREE from 'three';
import { CB, Fr, type P, ccw, door, glassMat, ironBalcony, paintMat, plasterMat, rangeRoof } from './kit';
import type { RefModule } from './index';

function casaCoroa(cb: CB) {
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
  door(cb, F, (d0 + d1) / 2, g0, d1 - d0, 2.35, { kind: 'glazed', leaf: '#eeeeea', surround: pink, sw: 0.14, depth: 0.12 });
  cb.plane(sheet, F, (d0 + d1) / 2, 0.022, g0 + 1.4, d1 - d0 - 0.2, 1.5);        // the sheet taped inside the glass
  // floor line: a row of little stone brackets
  for (const s of [1.2, 2.3, 3.4, 4.5]) cb.box(paintMat('#f0c3b2', 0.7, 0), F, s - 0.05, s + 0.05, 0, 0.07, g0 + 3.1, g0 + 3.24);
  // upstairs: two windows in pink surrounds with brown frames, on iron balconies on pink corbels
  const frame = paintMat('#6b4630', 0.6, 0.05), glass = glassMat('#2a3036');
  for (const [s, w, bw] of [[2.25, 0.95, 1.4], [4.45, 0.8, 1.05]] as [number, number, number][]) {
    cb.win(F, s, g0 + 3.75, w, 1.5, { frame, glass, cols: 2, rows: 3, ft: 0.06, surround: pink, sw: 0.14, sp: 0.05 });
    ironBalcony(cb, F, s, g0 + 3.72, bw, 0.42, pinkP, pinkP);
  }
}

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
  door(cb, F, 1.35, g0, 0.82, 2.22, { kind: 'glazed', leaf: '#c3c7ca', surround: grey, sw: 0.15, depth: 0.12 });
  rangeRoof(cb, F, L - 0.1, 5.6, g0 + 3.08, 1.9, 0.0);
}

function candido130(cb: CB) {
  const ring: P[] = [[-112.8, -87.2], [-105.9, -89.0], [-106.0, -89.2], [-103.0, -90.0], [-102.0, -86.4], [-103.2, -86.1], [-102.8, -84.7], [-103.8, -84.5], [-111.5, -82.4]];
  const g0 = cb.base(ring), EAVE = 3.2;
  const white = plasterMat('#f4f3ef'), stone = paintMat('#d9d7d0', 0.8, 0), grey = paintMat('#a7acaf', 0.7, 0.05);
  cb.mass(white, ccw(ring), g0 - 0.5, g0 + EAVE);
  const F = Fr.on([-112.8, -87.2], [-111.5, -82.4]), L = Math.hypot(1.3, 4.8);      // s from the north end (left in the photo)
  cb.box(stone, F, 0, L, 0, 0.05, g0 - 0.2, g0 + 0.5);                                // pale stone plinth
  cb.box(paintMat('#ecebe6', 0.7, 0), F, -0.02, L + 0.02, 0, 0.12, g0 + EAVE - 0.22, g0 + EAVE - 0.05);   // eave band
  // dark wooden door in a stone surround
  door(cb, F, 0.85, g0, 0.86, 2.2, { kind: 'panels', leaf: '#3e2a1e', surround: stone, sw: 0.17, depth: 0.14 });
  // the window: dark wooden frame with lattice glazing, grey surround
  cb.win(F, 2.75, g0 + 0.95, 1.0, 1.25, { frame: paintMat('#2d211a', 0.6, 0.05), glass: glassMat('#2b3136'), cols: 2, rows: 3, ft: 0.07, surround: grey, sw: 0.17, sp: 0.04, sill: grey });
  // terracotta roof, its eave over the street
  rangeRoof(cb, F, L, 5.2, g0 + EAVE - 0.02, 1.8, 0.4);
}

const mod: RefModule = {
  name: 'candido-126-130',
  ids: [281794248, 281794233, 281794251],
  build: (cb) => { casaCoroa(cb); candido126(cb); candido130(cb); },
};
export default mod;
