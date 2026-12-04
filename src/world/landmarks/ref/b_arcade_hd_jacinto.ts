// The arcade block on Rua General Humberto Delgado x Rua Jacinto José de Andrade (north of the Junta de Freguesia):
// Mobile House, Soluções Luminosas, Humberto Delgado 42-44 and Jacinto José de Andrade 107 (OSM 290039667,
// 290039666, 290039668 and the porch / pier slivers the map draws round them), from Diogo's photos (Street View
// 2026-05, 2019-08, 2018-08). One building: pale yellow, a white arcade along both fronts (round arches on white
// piers with a brick-tiled skirting, the shops set back in the gallery), a white band over it, three floors of
// French windows in white surrounds, each on a small balcony with a dark green railing, a white cornice.
// The arcade carries on west along Humberto Delgado 46-48 (OSM 290039665, 290039664 and their pier slivers: the
// Clínica Dentária, café Gioso) to the corner. Fronts on the map's outer pier line (the LiDAR's roof edge agrees: 11.8 m eave, 14.6 m top).
import * as THREE from 'three';
import { CB, Fr, type P, ccw, front, glassMat, paintMat, plasterMat, textTex } from './kit';
import type { RefModule } from './index';

type Hole = [number, number][];
const T = 0.32, GAL = 2.6;                       // wall thickness, gallery depth
const lazy = <V>(f: () => V) => { let v: V | null = null; return () => (v ??= f()); };
const rep = (t: THREE.Texture) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };

const SE: P = [-159.0, 144.4], SW: P = [-186.5, 151.8], NE: P = [-165.7, 119.4];
const BACK: P[] = [[-190.8, 135.5], [-181.4, 133.0], [-180.0, 123.4]];
const RING: P[] = [SE, SW, ...BACK, NE];
// the western stretch (Humberto Delgado 46-48): its front runs on from SW to the corner W2, its back from BACK[0]
const W2: P = [-216.6, 159.6];
const BACK2: P[] = [[-190.8, 135.5], [-204.6, 139.0], [-220.8, 143.3]];
const RING2: P[] = [W2, SW, ...BACK2];

function slab(cb: CB, m: THREE.Material, F: Fr, pts: [number, number][], o: number, depth: number, holes: Hole[] = []) {
  const sh = new THREE.Shape(pts.map(([s, y]) => new THREE.Vector2(s, y)));
  for (const h of holes) sh.holes.push(new THREE.Path(h.map(([s, y]) => new THREE.Vector2(s, y))));
  cb.geo(m, new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: false, curveSegments: 14 }), F, 0, o, 0);
}
const rect = (s0: number, s1: number, y0: number, y1: number): Hole => [[s0, y0], [s1, y0], [s1, y1], [s0, y1]];
const archHole = (s0: number, s1: number, y0: number, ys: number): Hole => {
  const r = (s1 - s0) / 2, c = (s0 + s1) / 2, pts: Hole = [[s0, y0], [s1, y0], [s1, ys]];
  for (let i = 1; i < 18; i++) { const a = (i / 18) * Math.PI; pts.push([c + r * Math.cos(a), ys + r * Math.sin(a)]); }
  pts.push([s0, ys]);
  return pts;
};
const brickTiles = lazy(() => new THREE.MeshStandardMaterial({ roughness: 0.45, map: rep(textTex(128, 128, (x) => {
  x.fillStyle = '#c7b9a8'; x.fillRect(0, 0, 128, 128);
  for (let r = 0; r < 8; r++) for (let c = -1; c < 3; c++) { x.fillStyle = (r * 3 + c) % 4 ? '#8f4b36' : '#9d5640'; x.fillRect(c * 64 + (r % 2) * 32 + 2, r * 16 + 2, 60, 12); }
})) }));
const shopsTex = lazy(() => textTex(512, 256, (x) => {
  // goods behind the glass: shelves, racks, a few bright shapes (towels, clothes, lamps)
  x.fillStyle = '#3d3a36'; x.fillRect(0, 0, 512, 256);
  let seed = 5; const r = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const cs = ['#d8d2c4', '#b84a3c', '#3c6fa8', '#e2c35a', '#7a9c6a', '#f0efe9', '#a46aa0'];
  for (let i = 0; i < 70; i++) { x.fillStyle = cs[Math.floor(r() * cs.length)]; x.fillRect(r() * 500, 60 + r() * 180, 8 + r() * 26, 14 + r() * 40); }
  x.fillStyle = 'rgba(255,240,210,0.25)'; x.fillRect(0, 0, 512, 40);
}));

/** One front: the arcade (piers, round arches, gallery, shopfronts behind), the band, three floors of balconies. */
function frontage(cb: CB, F: Fr, L: number, g: number, bays: number) {
  const y = (v: number) => g + v;
  const yellow = plasterMat('#f1dfa8'), white = paintMat('#f5f4ef', 0.7, 0), whiteP = plasterMat('#f6f5f0');
  const brick = brickTiles(); cb.b.setUV(brick, 0.8);
  const iron = paintMat('#22432f', 0.5, 0.45), alu = paintMat('#eeeee9', 0.4, 0.2), glass = glassMat('#2c3740');
  const shutter = paintMat('#e9e8e2', 0.5, 0.1);
  const PIER = 0.6, ARCH_TOP = 3.85, BAND0 = 3.95, BAND1 = 4.3, FL = [4.3, 7.0, 9.7], EAVE = 12.1;
  const bay = L / bays;
  // the arcade wall: piers between round arches (white), brick skirting on each pier
  const holes: Hole[] = [];
  for (let i = 0; i < bays; i++) {
    const s0 = i * bay + PIER / 2, s1 = (i + 1) * bay - PIER / 2, r = (s1 - s0) / 2;
    holes.push(archHole(s0, s1, y(-0.3), y(ARCH_TOP - r)));
  }
  slab(cb, whiteP, F, [[0, y(-0.3)], [L, y(-0.3)], [L, y(BAND1)], [0, y(BAND1)]], -0.45, 0.45, holes);
  for (let i = 0; i <= bays; i++) {
    const s = i * bay, a = Math.max(0, s - PIER / 2), b = Math.min(L, s + PIER / 2);
    cb.box(brick, F, a - 0.01, b + 0.01, -0.46, 0.01, y(-0.2), y(0.62));
    cb.solid(F, a, b, -0.45, 0, y(-0.3), y(BAND1));
  }
  // the gallery: its ceiling, a tiled floor, the shop wall at the back with shopfronts in every bay
  cb.box(white, F, 0, L, -GAL, -0.45, y(ARCH_TOP + 0.05), y(ARCH_TOP + 0.12));
  cb.box(paintMat('#d9d2c4', 0.85, 0), F, 0, L, -GAL, -0.3, y(-0.05), y(0.02));
  cb.box(yellow, F, 0, L, -GAL - T, -GAL, y(0.6), y(ARCH_TOP + 0.1));
  cb.box(brick, F, 0, L, -GAL - 0.01, -GAL + 0.005, y(-0.05), y(0.62));
  cb.solid(F, 0, L, -GAL - T, -GAL, y(-0.3), y(ARCH_TOP));
  const shops = new THREE.MeshStandardMaterial({ map: shopsTex(), roughness: 0.7, emissive: '#2a241c', emissiveIntensity: 0.25 });
  const shopGlass = new THREE.MeshStandardMaterial({ color: '#cfe0e6', transparent: true, opacity: 0.18, roughness: 0.05, metalness: 0.2, depthWrite: false });
  for (let i = 0; i < bays; i++) {
    const c = (i + 0.5) * bay, w = bay - PIER - 0.5;
    cb.plane(shops, F, c, -GAL + 0.02, y(0.62 + 1.25), w, 2.4);
    cb.box(shopGlass, F, c - w / 2, c + w / 2, -GAL + 0.06, -GAL + 0.065, y(0.62), y(3.1));   // see-through: the goods show
    const fr = paintMat('#43413d', 0.5, 0.4);
    for (const s of [c - w / 2, c - w / 6, c + w / 6, c + w / 2]) cb.box(fr, F, s - 0.03, s + 0.03, -GAL + 0.04, -GAL + 0.09, y(0.62), y(3.1));
    cb.box(fr, F, c - w / 2, c + w / 2, -GAL + 0.04, -GAL + 0.09, y(3.05), y(3.12));
  }
  // the white band over the arcade, the yellow upper floors with their windows and balconies
  cb.box(white, F, -0.05, L + 0.05, -0.01, 0.1, y(BAND0), y(BAND1));
  const uHoles: Hole[] = [];
  for (let i = 0; i < bays; i++) for (const fy of FL) {
    const c = (i + 0.5) * bay;
    uHoles.push(rect(c - 0.5, c + 0.5, y(fy + 0.05), y(fy + 2.2)));
    if (i % 2 === 0 && bay > 3.2) uHoles.push(rect(c + 1.05, c + 1.6, y(fy + 0.95), y(fy + 2.05)));
  }
  slab(cb, yellow, F, [[0, y(BAND1)], [L, y(BAND1)], [L, y(EAVE)], [0, y(EAVE)]], -T, T, uHoles);
  for (let i = 0; i < bays; i++) for (const fy of FL) {
    const c = (i + 0.5) * bay;
    // white surround, the French window, its shutter half down, the balcony
    cb.box(white, F, c - 0.64, c + 0.64, -0.01, 0.05, y(fy + 2.2), y(fy + 2.34));
    cb.box(white, F, c - 0.64, c - 0.5, -0.01, 0.05, y(fy + 0.05), y(fy + 2.34)); cb.box(white, F, c + 0.5, c + 0.64, -0.01, 0.05, y(fy + 0.05), y(fy + 2.34));
    cb.box(glass, F, c - 0.5, c + 0.5, -0.2, -0.19, y(fy + 0.05), y(fy + 2.2));
    cb.box(alu, F, c - 0.03, c + 0.03, -0.19, -0.16, y(fy + 0.05), y(fy + 2.2));
    for (const e of [-0.47, 0.47]) cb.box(alu, F, c + e - 0.03, c + e + 0.03, -0.19, -0.16, y(fy + 0.05), y(fy + 2.2));
    cb.box(shutter, F, c - 0.5, c + 0.5, -0.12, -0.1, y(fy + 1.3 + ((i + fy) % 3) * 0.2), y(fy + 2.2));
    cb.box(white, F, c - 0.75, c + 0.75, 0, 0.5, y(fy - 0.08), y(fy + 0.05));
    cb.box(iron, F, c - 0.73, c + 0.73, 0.44, 0.48, y(fy + 0.95), y(fy + 1.0));
    for (const e of [-0.73, 0.73]) { cb.box(iron, F, c + e - 0.02, c + e + 0.02, 0, 0.48, y(fy + 0.95), y(fy + 1.0)); cb.box(iron, F, c + e - 0.02, c + e + 0.02, 0.44, 0.48, y(fy + 0.05), y(fy + 1.0)); }
    for (let s = c - 0.6; s <= c + 0.61; s += 0.11) cb.box(iron, F, s - 0.008, s + 0.008, 0.45, 0.47, y(fy + 0.05), y(fy + 0.96));
    cb.box(iron, F, c - 0.73, c + 0.73, 0.44, 0.48, y(fy + 0.5), y(fy + 0.53));
    if (i % 2 === 0 && bay > 3.2) {
      const d = c + 1.325;
      cb.box(white, F, d - 0.39, d + 0.39, -0.01, 0.05, y(fy + 0.85), y(fy + 2.17));
      cb.box(glass, F, d - 0.275, d + 0.275, -0.2, -0.19, y(fy + 0.95), y(fy + 2.05));
      cb.box(shutter, F, d - 0.275, d + 0.275, -0.12, -0.1, y(fy + 1.5), y(fy + 2.05));
    }
  }
  // the white cornice and a low parapet
  cb.box(white, F, -0.08, L + 0.08, -0.01, 0.18, y(EAVE), y(EAVE + 0.16));
  cb.box(white, F, -0.08, L + 0.08, -0.25, 0.08, y(EAVE + 0.16), y(EAVE + 0.75));
  return { EAVE };
}

function build(cb: CB) {
  const ring = ccw(RING);
  // (a front's outward side is to the right of its direction: Humberto Delgado runs west -> east, Jacinto south -> north)
  const { F: FS, L: LS } = front(SW, SE, ring);      // Humberto Delgado: s from the west end east to the corner (out = south)
  const { F: FE, L: LE } = front(SE, NE, ring);      // Jacinto José de Andrade: s from the corner north (out = east)
  const g = cb.base(ring);
  const { EAVE } = frontage(cb, FS, LS, g, 8);
  frontage(cb, FE, LE, g, 7);
  // the building behind the galleries (the inner corner is where the two gallery backs meet)
  const d = GAL + T, inner: P = FS.W(LS - d, -d);
  const back = BACK.slice().reverse();                // from the north end's side round to the west end's
  cb.mass(plasterMat('#ece2c2'), ccw([FS.W(0, -d), inner, FE.W(LE, -d), ...back]), g - 0.5, g + 4.3);
  cb.mass(plasterMat('#ece2c2'), ccw([FS.W(0, -T), FS.W(LS - T, -T), FE.W(LE, -T), ...back]), g + 4.3, g + EAVE);
  cb.mass(paintMat('#bdb8ad', 0.95, 0), ring, g + EAVE - 0.02, g + EAVE + 0.01, false);

  // ---- the same arcade carrying on west: Humberto Delgado 46-48 (Clínica Dentária, café Gioso), to the corner ----
  const ring2 = ccw(RING2);
  const { F: F2, L: L2 } = front(W2, SW, ring2);     // s from the west corner east to the first block (out = south)
  const g2 = cb.base(ring2);
  frontage(cb, F2, L2, g2, 9);
  const back2 = BACK2.slice().reverse();
  cb.mass(plasterMat('#ece2c2'), ccw([F2.W(0, -d), F2.W(L2, -d), ...back2]), g2 - 0.5, g2 + 4.3);
  cb.mass(plasterMat('#ece2c2'), ccw([F2.W(0, -T), F2.W(L2, -T), ...back2]), g2 + 4.3, g2 + EAVE);
  // the west end wall over the gallery's end (no photo of the west face: plain, yellow, the band carried round)
  const Fw = front(BACK2[2], W2, ring2).F;
  cb.box(plasterMat('#f1dfa8'), Fw, 0, Math.hypot(W2[0] - BACK2[2][0], W2[1] - BACK2[2][1]), -T, 0, g2 - 0.3, g2 + EAVE);
  cb.mass(paintMat('#bdb8ad', 0.95, 0), ring2, g2 + EAVE - 0.02, g2 + EAVE + 0.01, false);
  // café Gioso's terrace under the arches (photos 2026-05: round tables, rattan-brown chairs, bays 3-5 from the corner)
  const bay2 = L2 / 9;
  for (const b of [3, 4, 5]) for (const k of [0.3, 0.7]) terraceSet(cb, F2, (b + k) * bay2, -1.45, g2);
}

/** A café table (round, white) with four rattan-brown chairs round it. */
function terraceSet(cb: CB, F: Fr, s: number, o: number, g: number) {
  const top = paintMat('#efeeea', 0.4, 0.1), leg = paintMat('#2c2c2e', 0.4, 0.6), chair = paintMat('#a8693a', 0.75, 0);
  cb.cyl(top, F, s, o, 0.36, 0.36, g + 0.72, g + 0.75, 16);
  cb.cyl(leg, F, s, o, 0.03, 0.03, g, g + 0.72, 6);
  for (const [ds, dob] of [[0.62, 0], [-0.62, 0], [0, 0.62], [0, -0.62]] as const) {
    const cs = s + ds, co = o + dob, sx = Math.abs(ds) > 0 ? 0.42 : 0.44, sz = Math.abs(dob) > 0 ? 0.42 : 0.44;
    cb.box(chair, F, cs - sx / 2, cs + sx / 2, co - sz / 2, co + sz / 2, g + 0.43, g + 0.48);
    // the back on the side away from the table
    const bs = ds ? cs + Math.sign(ds) * 0.2 : cs, bo = dob ? co + Math.sign(dob) * 0.2 : co;
    cb.box(chair, F, bs - (ds ? 0.025 : sx / 2), bs + (ds ? 0.025 : sx / 2), bo - (dob ? 0.025 : sz / 2), bo + (dob ? 0.025 : sz / 2), g + 0.48, g + 0.88);
    for (const [a, b] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) cb.box(chair, F, cs + a * (sx / 2 - 0.03) - 0.015, cs + a * (sx / 2 - 0.03) + 0.015, co + b * (sz / 2 - 0.03) - 0.015, co + b * (sz / 2 - 0.03) + 0.015, g, g + 0.43);
  }
}

const mod: RefModule = {
  name: 'arcade-hd-jacinto',
  ids: [290039667, 290039666, 290039668, 290498737, 290498736, 290498733, 290498743, 290498740, 290498747, 290498745,
    290039665, 290039664, 290498718, 290498721, 290498723, 290498726, 290498731, 290498728],   // (the last two: pier slivers in the gallery)
  build,
};
export default mod;
