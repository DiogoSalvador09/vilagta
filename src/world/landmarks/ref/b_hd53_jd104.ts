// Rua General Humberto Delgado 53/55 (OSM 377478570) and Rua João de Deus 104 (OSM 377478571), the rest of the
// Junta de Freguesia's block, from Diogo's photos (Street View 2026-05 / 2018-08; the Look Around 2019 views indexed
// to them show the arcade house across Humberto Delgado). Wall lines: the map outlines, which the LiDAR agrees with.
//  - 53/55: cream, three storeys (LiDAR 11.5 m). On João de Deus: a grey stone plinth, the ground-floor window in a
//    wide grey surround with its roller shutter, the first floor's French window over a bellied green iron balcony on
//    a white slab, the second floor's window. On Humberto Delgado: the recessed entrance nº 55 (white door), the
//    window beside it, the bellied balconies upstairs.
//  - João de Deus 104: the freguesia's single-storey white hall on a limestone plinth: the "Sala Multiusos" door
//    (green glazed double door in a limestone surround, the yellow sign over it) at the north end, then a pair of
//    windows and a single one, all white casements in limestone frames.
import * as THREE from 'three';
import { CB, Fr, type P, ccw, front, glassMat, paintMat, plasterMat, stoneMat, textTex } from './kit';
import type { RefModule } from './index';

type Hole = [number, number][];
const rect = (s0: number, s1: number, y0: number, y1: number): Hole => [[s0, y0], [s1, y0], [s1, y1], [s0, y1]];
const T = 0.3;
const lazy = <V>(f: () => V) => { let v: V | null = null; return () => (v ??= f()); };

const NE: P = [-169.9, 158.0], NW: P = [-181.3, 161.0], SW53: P = [-179.5, 167.6], SE53: P = [-168.1, 164.7];
const SW104: P = [-176.4, 179.1];
const RING53: P[] = [NE, SE53, SW53, NW];
const RING104: P[] = [SE53, [-163.8, 163.6], [-162.8, 168.4], [-164.8, 168.9], [-168.7, 169.9], [-166.9, 176.7], SW104, SW53];

function slab(cb: CB, m: THREE.Material, F: Fr, pts: [number, number][], o: number, depth: number, holes: Hole[] = []) {
  const sh = new THREE.Shape(pts.map(([s, y]) => new THREE.Vector2(s, y)));
  for (const h of holes) sh.holes.push(new THREE.Path(h.map(([s, y]) => new THREE.Vector2(s, y))));
  cb.geo(m, new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: false, curveSegments: 12 }), F, 0, o, 0);
}
function sash(cb: CB, F: Fr, s: number, y: number, w: number, h: number, frame: THREE.Material, cols: number, rows: number, glass: THREE.Material, d = 0.18) {
  cb.box(glass, F, s - w / 2, s + w / 2, -d - 0.01, -d, y, y + h);
  const ft = 0.06, o0 = -d - 0.02, o1 = -d + 0.035;
  cb.box(frame, F, s - w / 2, s - w / 2 + ft, o0, o1, y, y + h); cb.box(frame, F, s + w / 2 - ft, s + w / 2, o0, o1, y, y + h);
  cb.box(frame, F, s - w / 2, s + w / 2, o0, o1, y, y + ft); cb.box(frame, F, s - w / 2, s + w / 2, o0, o1, y + h - ft, y + h);
  for (let i = 1; i < cols; i++) { const ss = s - w / 2 + (w * i) / cols; cb.box(frame, F, ss - 0.025, ss + 0.025, o0, o1, y, y + h); }
  for (let j = 1; j < rows; j++) { const yy = y + (h * j) / rows; cb.box(frame, F, s - w / 2, s + w / 2, o0, o1 - 0.01, yy - 0.016, yy + 0.016); }
}
function frameAround(cb: CB, m: THREE.Material, F: Fr, s: number, y0: number, w: number, h: number, sw: number, p: number, sill: boolean) {
  const s0 = s - w / 2, s1 = s + w / 2;
  cb.box(m, F, s0 - sw, s0, -0.01, p, y0, y0 + h + sw); cb.box(m, F, s1, s1 + sw, -0.01, p, y0, y0 + h + sw);
  cb.box(m, F, s0 - sw, s1 + sw, -0.01, p, y0 + h, y0 + h + sw);
  if (sill) cb.box(m, F, s0 - sw - 0.04, s1 + sw + 0.04, -0.01, p + 0.05, y0 - 0.08, y0);
}
const shutter = lazy(() => new THREE.MeshStandardMaterial({ roughness: 0.5, metalness: 0.1, map: textTex(64, 128, (x) => {
  x.fillStyle = '#ecebe5'; x.fillRect(0, 0, 64, 128); for (let y = 0; y < 128; y += 6) { x.fillStyle = '#cbcac3'; x.fillRect(0, y, 64, 1); }
}) }));
/** A bellied wrought-iron balcony (green): the front bowed out in vertical bars, a top rail, the white slab under it. */
function bellied(cb: CB, F: Fr, s: number, y: number, w: number, d: number) {
  const iron = paintMat('#2c5a3e', 0.5, 0.45), slabM = paintMat('#f2f0ea', 0.7, 0);
  cb.box(slabM, F, s - w / 2 - 0.08, s + w / 2 + 0.08, 0, d + 0.08, y - 0.16, y);
  cb.box(slabM, F, s - w / 2, s + w / 2, 0, d, y - 0.26, y - 0.16);
  cb.solid(F, s - w / 2, s + w / 2, 0, d + 0.3, y - 0.16, y + 1.0);
  const n = Math.round(w / 0.11);
  for (let i = 0; i <= n; i++) {
    const ss = s - w / 2 + (w * i) / n, t = (i / n) * 2 - 1, belly = 0.28 * (1 - t * t * 0.4);
    // each bar bows out: three short pieces (foot, belly, top)
    const pts: [number, number][] = [[d - 0.04, 0], [d + belly, 0.45], [d + 0.03, 1.0]];   // from the slab's edge, bowing out
    for (let k = 0; k < 2; k++) {
      const [o0, h0] = pts[k], [o1, h1] = pts[k + 1];
      const [x0, z0] = F.W(ss, o0), [x1, z1] = F.W(ss, o1);
      const a = new THREE.Vector3(x0, y + h0, z0), b = new THREE.Vector3(x1, y + h1, z1);
      const len = a.distanceTo(b), g = new THREE.CylinderGeometry(0.009, 0.009, len, 5).translate(0, len / 2, 0);
      cb.b.add(iron, g, new THREE.Matrix4().compose(a, new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize()), new THREE.Vector3(1, 1, 1)));
    }
  }
  cb.box(iron, F, s - w / 2, s + w / 2, d + 0.02, d + 0.08, y + 0.97, y + 1.02);
  cb.box(iron, F, s - w / 2, s + w / 2, d + 0.25, d + 0.31, y + 0.42, y + 0.47);
  for (const e of [-1, 1]) cb.box(iron, F, s + e * w / 2 - 0.015, s + e * w / 2 + 0.015, 0, d + 0.08, y + 0.97, y + 1.02);
}

function build53(cb: CB) {
  const ring = ccw(RING53);
  const { F: FW, L: LW } = front(NW, SW53, ring);     // João de Deus front: s from the north corner south (out = west)
  const { F: FN, L: LN } = front(NE, NW, ring);       // Humberto Delgado front: s from the Junta west (out = north)
  const g = cb.base(ring), y = (v: number) => g + v;
  const cream = plasterMat('#f3ecd2'), grey = stoneMat('#b8b9b4'), greyS = paintMat('#a9aaa6', 0.7, 0), white = paintMat('#f2f0ea', 0.7, 0);
  const alu = paintMat('#efefea', 0.4, 0.2), glass = glassMat('#2f3a42');
  const F1 = 3.1, F2 = 6.1, EAVE = 9.4;
  cb.mass(paintMat('#e8e2cf', 0.9, 0), ccw([FW.W(0, -T), FW.W(LW, -T), SE53, FN.W(0, -T), FN.W(LN - T, -T)]), y(-0.5), y(EAVE));
  // João de Deus: ground window (s 3.2), first-floor French window over the balcony (s 3.2), second-floor window
  const wGs = 3.2;
  slab(cb, cream, FW, [[0, y(-0.5)], [LW, y(-0.5)], [LW, y(EAVE)], [0, y(EAVE)]], -T, T, [rect(wGs - 0.65, wGs + 0.65, y(1.0), y(2.35)), rect(wGs - 0.6, wGs + 0.6, y(F1), y(F1 + 2.2)), rect(wGs - 0.6, wGs + 0.6, y(F2 + 0.9), y(F2 + 2.2))]);
  cb.box(grey, FW, -0.02, LW + 0.02, -0.01, 0.04, y(-0.3), y(0.62));
  cb.box(greyS, FW, wGs - 0.85, wGs + 0.85, -0.01, 0.04, y(0.8), y(2.55));
  cb.box(cream, FW, wGs - 0.65, wGs + 0.65, -0.01, 0.045, y(1.0), y(2.35));            // (the surround's inner edge)
  sash(cb, FW, wGs, y(1.0), 1.3, 1.35, alu, 2, 1, glass);
  cb.box(shutter(), FW, wGs - 0.65, wGs + 0.65, -0.12, -0.1, y(1.65), y(2.35));
  sash(cb, FW, wGs, y(F1), 1.2, 2.2, alu, 2, 2, glass);
  cb.box(shutter(), FW, wGs - 0.6, wGs + 0.6, -0.12, -0.1, y(F1 + 1.5), y(F1 + 2.2));
  bellied(cb, FW, wGs, y(F1), 1.8, 0.35);
  sash(cb, FW, wGs, y(F2 + 0.9), 1.2, 1.3, alu, 2, 1, glass);
  cb.box(shutter(), FW, wGs - 0.6, wGs + 0.6, -0.12, -0.1, y(F2 + 1.6), y(F2 + 2.2));
  // the downpipe at the south end, the eave
  cb.cyl(paintMat('#f0f0ec', 0.5, 0), FW, LW - 0.25, 0.08, 0.05, 0.05, y(0), y(EAVE), 10);
  cb.box(white, FW, -0.05, LW + 0.05, -0.01, 0.2, y(EAVE - 0.15), y(EAVE + 0.05));
  // Humberto Delgado: the recessed entrance nº 55 next to the Junta, a window; bellied balconies on both floors
  const eS = 1.3, wS = 4.6, bS = [2.2, 6.0];
  slab(cb, cream, FN, [[0, y(-0.5)], [LN, y(-0.5)], [LN, y(EAVE)], [0, y(EAVE)]], -T, T, [rect(eS - 0.9, eS + 0.9, y(0), y(2.6)), rect(wS - 0.65, wS + 0.65, y(1.0), y(2.35)), ...bS.flatMap((s) => [rect(s - 0.6, s + 0.6, y(F1), y(F1 + 2.2)), rect(s - 0.6, s + 0.6, y(F2), y(F2 + 2.2))])]);
  cb.box(grey, FN, eS + 0.95, LN + 0.02, -0.01, 0.04, y(-0.3), y(0.62));
  cb.box(paintMat('#efe9d4', 0.9, 0), FN, eS - 0.9, eS + 0.9, -1.3, -1.28, y(0), y(2.6));            // the recess's back wall
  cb.box(white, FN, eS - 0.75, eS + 0.05, -1.28, -1.24, y(0.02), y(2.3));                            // the white door
  cb.box(glassMat('#6d7c84'), FN, eS + 0.25, eS + 0.55, -1.28, -1.25, y(0.4), y(2.1));
  cb.box(paintMat('#c7c3b6', 0.8, 0), FN, eS - 0.9, eS + 0.9, -1.3, 0, y(-0.05), y(0.02));
  sash(cb, FN, wS, y(1.0), 1.3, 1.35, alu, 2, 1, glass);
  cb.box(greyS, FN, wS - 0.85, wS + 0.85, -0.01, 0.04, y(0.8), y(2.55));
  cb.box(cream, FN, wS - 0.65, wS + 0.65, -0.01, 0.045, y(1.0), y(2.35));
  for (const s of bS) for (const fy of [F1, F2]) {
    sash(cb, FN, s, y(fy), 1.2, 2.2, alu, 2, 2, glass);
    cb.box(shutter(), FN, s - 0.6, s + 0.6, -0.12, -0.1, y(fy + 1.5), y(fy + 2.2));
    bellied(cb, FN, s, y(fy), 1.6, 0.3);
  }
  cb.box(white, FN, -0.05, LN + 0.05, -0.01, 0.2, y(EAVE - 0.15), y(EAVE + 0.05));
  cb.mass(paintMat('#bdb8ad', 0.95, 0), ring, y(EAVE - 0.02), y(EAVE + 0.01), false);
}

function build104(cb: CB) {
  const ring = ccw(RING104);
  const { F, L } = front(SW53, SW104, ring);          // João de Deus: s from HD 53 south (out = west)
  const g = cb.base(ring), y = (v: number) => g + v;
  const white = plasterMat('#f6f6f2'), lime = stoneMat('#d9cdb4'), alu = paintMat('#f4f4f0', 0.4, 0.15), glass = glassMat('#2f3a42');
  const EAVE = 3.3;
  cb.mass(paintMat('#e8e7e2', 0.9, 0), ccw([F.W(0, -T), F.W(L, -T), ...RING104.slice(0, 6)]), y(-0.5), y(EAVE));
  const door = 0.95, wins: [number, number][] = [[4.55, 0.82], [5.6, 0.82], [8.95, 0.95]];
  slab(cb, white, F, [[0, y(-0.5)], [L, y(-0.5)], [L, y(EAVE)], [0, y(EAVE)]], -T, T, [rect(door - 0.5, door + 0.5, y(0.15), y(2.45)), ...wins.map(([s, w]) => rect(s - w / 2, s + w / 2, y(1.0), y(2.3)))]);
  cb.solid(F, 0, L, -T, 0, y(-0.5), y(EAVE));
  cb.box(lime, F, -0.02, L + 0.02, -0.01, 0.06, y(-0.3), y(0.62));
  // the Sala Multiusos door: limestone surround, green glazed double door, the yellow sign
  frameAround(cb, lime, F, door, y(0.15), 1.0, 2.3, 0.16, 0.07, false);
  const leaf = paintMat('#1d4a33', 0.5, 0.1);
  cb.box(paintMat('#1b1a19', 0.9, 0), F, door - 0.5, door + 0.5, -0.23, -0.22, y(0.15), y(2.45));
  for (const k of [-1, 1]) {
    const a0 = door + (k < 0 ? -0.49 : 0.01), a1 = a0 + 0.48;
    cb.box(leaf, F, a0, a0 + 0.07, -0.22, -0.17, y(0.15), y(2.45)); cb.box(leaf, F, a1 - 0.07, a1, -0.22, -0.17, y(0.15), y(2.45));
    cb.box(leaf, F, a0, a1, -0.22, -0.17, y(0.15), y(0.75)); cb.box(leaf, F, a0, a1, -0.22, -0.17, y(2.38), y(2.45));
    cb.box(glassMat('#56636a'), F, a0 + 0.07, a1 - 0.07, -0.21, -0.2, y(0.75), y(2.38));
  }
  cb.plane(textTex(512, 256, (x) => {
    x.fillStyle = '#f2c933'; x.fillRect(0, 0, 512, 256);
    x.fillStyle = '#7a5a12'; x.beginPath(); x.arc(70, 128, 48, 0, 7); x.fill();
    x.fillStyle = '#2c2a24'; x.font = '26px Arial'; x.textAlign = 'left'; x.fillText('Freguesia de', 140, 80); x.fillText('Vila Real de Santo António', 140, 112);
    x.font = 'bold 40px Arial'; x.fillText('Sala Multiusos', 140, 190);
  }), F, door + 0.35, 0.02, y(2.95), 0.95, 0.45);
  // the windows: white casements in limestone frames (the pair shares its middle jamb)
  frameAround(cb, lime, F, 5.075, y(1.0), 1.87, 1.3, 0.14, 0.06, true);
  cb.box(lime, F, 5.03, 5.12, -0.01, 0.06, y(1.0), y(2.3));
  frameAround(cb, lime, F, 8.95, y(1.0), 0.95, 1.3, 0.14, 0.06, true);
  for (const [s, w] of wins) sash(cb, F, s, y(1.0), w, 1.3, alu, 2, 3, glass, 0.15);
  cb.box(paintMat('#f2f1ec', 0.7, 0), F, -0.05, L + 0.05, -0.01, 0.12, y(EAVE - 0.12), y(EAVE + 0.04));
  cb.mass(paintMat('#bdb8ad', 0.95, 0), ring, y(EAVE - 0.02), y(EAVE + 0.01), false);
}

const mod: RefModule = { name: 'hd53-jd104', ids: [377478570, 377478571], build: (cb) => { build53(cb); build104(cb); } };
export default mod;
