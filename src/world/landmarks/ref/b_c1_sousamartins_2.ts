// Rua Dr. Sousa Martins, the WEST side from Rua General Humberto Delgado to Rua dos Combatentes da Grande Guerra, every
// front rebuilt from Diogo's Street View photos (2018-08 / 2019-08 / 2024-09) on the align.json outlines (their front
// corners all sit on one straight line, 7.5 m west of the east side's line at the north end, 8.4 m at the south end),
// north to south:
//  - 282945836 (nº 35): the Humberto Delgado corner. One storey, white, a moulded band and a parapet with a stained
//    coping; on Humberto Delgado a small and a big window in thin grey stone frames, roller shutters down; on Sousa
//    Martins the glazed door at the south end (the rest of that front is in no photo: plain wall).
//  - 282945835 (nº 33): ochre cornice band, white parapet with a welded-mesh railing round the roof terrace; the narrow
//    aluminium door in a granite panel, a window with dark louvred shutters.
//  - 282945834 (nº 31): the deep concrete canopy over the whole front, a parapet over it; the grey metal door nº 31,
//    a window behind grey bars with its brown shutter, grey dado.
//  - 282945833 (garage): grey stone lintel band, cornice and a jointed parapet; the green ribbed garage door and a
//    green window behind green bars.
//  - 282945832 (nº 29): two storeys, white with broad grey surrounds, honey wooden door, brown windows; upstairs brown
//    French windows on black iron Juliet rails.
//  - 282945831 (nº 27): two storeys, green double door and green window in grey surrounds; upstairs green French
//    windows behind green iron balconies.
//  - 282945830 (nº 25): one storey with a tiled roof on little wooden brackets and a white mirante set back on it (its
//    window under a wooden pent hood, a shelf under it); red-brown glazed door and a brown window in limestone frames.
//  - 282945829 (nº 23): green mosaic-tiled ground floor (white marble frames: barred window, dark door, roller
//    shutter), a canopy slab, the beige upper floor with three stepped grille windows and a terracotta planter box at
//    each end.
//  - 282945828 (nº 21): pale pink two storeys, blue-grey stone: segmental-arched door and window, dado, string course,
//    pilaster, the windows upstairs.
//  - 282945827 (nº 19): the Combatentes corner. White, one tall storey: segmental-arched door and window (dark green
//    louvred shutters under a fanlight), a stucco entablature with ochre ornaments, tiled roof.
// Faces not in any photo get plain walls and roofs, nothing invented on them.
import * as THREE from 'three';
import { CB, Fr, type P, ccw, door, front, glassMat, hipRoof, paintMat, plasterMat, shade, textTex, tileMat } from './kit';
import type { RefModule } from './index';

// ---------------------------------------------------------------- the street frame (same as round 1's)
const A: P = [-25.9, 116.1];          // the east side's Humberto Delgado corner
const B: P = [-11.7, 167.7];
// north-based s along the street, o = west of the east front line; the west fronts run from (0.6, 7.5) to (53.0, 8.4)
const SN = 0.6, SS = 53.0, ON = 7.5, OS = 8.4;
// party lines, north to south
const L0 = 0.6, L1 = 6.1, L2 = 11.2, L3 = 16.6, L4 = 22.05, L5 = 27.0, L6 = 33.2, L7 = 37.7, L8 = 42.8, L9 = 48.7, L10 = 53.0;

// ---------------------------------------------------------------- helpers
const rng = (seed: number) => () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const lazy = <T>(f: () => T) => { let v: T | null = null; return () => (v ??= f()); };
type V3 = [number, number, number];

function quads(qs: V3[][]): THREE.BufferGeometry {
  const pos: number[] = [];
  const v = (p: V3) => pos.push(p[0], p[2], p[1]);
  for (const q of qs) {
    const tri = (a: V3, b: V3, c: V3) => { v(a); v(b); v(c); v(a); v(c); v(b); };
    tri(q[0], q[1], q[2]); if (q.length === 4) tri(q[0], q[2], q[3]);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}
function eaveTiles(cb: CB, F: Fr, s0: number, s1: number, o: number, y: number, col = '#b86f55') {
  const m = tileMat(col), mortar = paintMat('#ece9e1', 0.9, 0);
  cb.box(mortar, F, s0, s1, o - 0.3, o - 0.02, y - 0.06, y);
  const n = Math.max(1, Math.round((s1 - s0) / 0.21));
  for (let i = 0; i < n; i++) {
    const s = s0 + ((i + 0.5) * (s1 - s0)) / n;
    const g = new THREE.CylinderGeometry(0.085, 0.085, 0.32, 8, 1, true, -Math.PI / 2, Math.PI);
    g.rotateX(Math.PI / 2);
    cb.geo(m, g, F, s, o - 0.16, y);
  }
}
function louvres(cb: CB, F: Fr, s0: number, s1: number, y0: number, y1: number, col: string, o0 = 0.01) {
  const fr = paintMat(col, 0.6, 0.05), sl = paintMat(shade(col, 0.8), 0.6, 0.05);
  const mid = (s0 + s1) / 2, st = 0.05;
  for (const [a, b] of [[s0, mid - 0.005], [mid + 0.005, s1]]) {
    cb.box(fr, F, a, a + st, o0, o0 + 0.04, y0, y1); cb.box(fr, F, b - st, b, o0, o0 + 0.04, y0, y1);
    cb.box(fr, F, a, b, o0, o0 + 0.04, y0, y0 + st); cb.box(fr, F, a, b, o0, o0 + 0.04, y1 - st, y1);
    cb.box(sl, F, a + st, b - st, o0, o0 + 0.012, y0 + st, y1 - st);
    for (let y = y0 + st + 0.03; y < y1 - st - 0.01; y += 0.065) cb.box(fr, F, a + st, b - st, o0 + 0.012, o0 + 0.03, y, y + 0.03);
  }
}
function grille(cb: CB, m: THREE.Material, F: Fr, s0: number, s1: number, y0: number, y1: number, o: number, n: number, rails = 2) {
  for (let i = 0; i <= n; i++) { const s = s0 + ((s1 - s0) * i) / n; cb.box(m, F, s - 0.013, s + 0.013, o, o + 0.026, y0, y1); }
  for (let j = 0; j < rails; j++) { const y = y0 + ((y1 - y0) * (j + 0.5)) / rails; cb.box(m, F, s0, s1, o, o + 0.026, y - 0.013, y + 0.013); }
  cb.box(m, F, s0 - 0.02, s1 + 0.02, o, o + 0.03, y0, y0 + 0.03); cb.box(m, F, s0 - 0.02, s1 + 0.02, o, o + 0.03, y1 - 0.03, y1);
}
/** Jambs, head and (optionally) a sill round an opening, proud of the wall. */
function surround(cb: CB, m: THREE.Material, F: Fr, s0: number, s1: number, y0: number, y1: number, w: number, p = 0.05, sill = true) {
  cb.box(m, F, s0 - w, s0, 0, p, sill ? y0 - w : y0, y1 + w);
  cb.box(m, F, s1, s1 + w, 0, p, sill ? y0 - w : y0, y1 + w);
  cb.box(m, F, s0 - w, s1 + w, 0, p, y1, y1 + w);
  if (sill) cb.box(m, F, s0 - w - 0.02, s1 + w + 0.02, 0, p + 0.03, y0 - w, y0);
}
/** A casement: dark reveal, frame, mullion, transoms (rows), glass; on the wall face. */
function casement(cb: CB, F: Fr, s: number, y: number, w: number, h: number, col: string, rows: number, glass: THREE.Material, leaves = 2) {
  const fr = paintMat(col, 0.55, 0.05), ft = 0.065;
  cb.box(paintMat('#26292b', 0.9, 0), F, s - w / 2, s + w / 2, 0, 0.004, y, y + h);
  cb.box(glass, F, s - w / 2, s + w / 2, 0.004, 0.012, y, y + h);
  const b = (a: number, c: number, d: number, e: number) => cb.box(fr, F, a, c, 0.004, 0.06, d, e);
  b(s - w / 2, s - w / 2 + ft, y, y + h); b(s + w / 2 - ft, s + w / 2, y, y + h); b(s - w / 2, s + w / 2, y, y + ft); b(s - w / 2, s + w / 2, y + h - ft, y + h);
  for (let k = 1; k < leaves; k++) { const m = s - w / 2 + (w * k) / leaves; b(m - 0.035, m + 0.035, y, y + h); }
  for (let j = 1; j < rows; j++) { const yy = y + (h * j) / rows; b(s - w / 2, s + w / 2, yy - 0.015, yy + 0.015); }
}
/** A French window whose lower part is panelled (behind a balcony) and upper part glazed in `rows` panes per leaf. */
function frenchWin(cb: CB, F: Fr, s: number, y: number, w: number, h: number, col: string, rows: number, glass: THREE.Material) {
  const fr = paintMat(col, 0.55, 0.05), pn = paintMat(shade(col, 1.15), 0.6, 0.05), ft = 0.07, pH = 0.95;
  cb.box(paintMat('#26292b', 0.9, 0), F, s - w / 2, s + w / 2, 0, 0.004, y, y + h);
  cb.box(glass, F, s - w / 2, s + w / 2, 0.004, 0.012, y + pH, y + h);
  cb.box(fr, F, s - w / 2, s + w / 2, 0.004, 0.03, y, y + pH);
  for (const e of [-1, 1]) cb.box(pn, F, s + e * w / 4 - w / 4 + 0.08, s + e * w / 4 + w / 4 - 0.08, 0.03, 0.045, y + 0.12, y + pH - 0.1);
  const b = (a: number, c: number, d: number, e: number) => cb.box(fr, F, a, c, 0.004, 0.06, d, e);
  b(s - w / 2, s - w / 2 + ft, y, y + h); b(s + w / 2 - ft, s + w / 2, y, y + h); b(s - w / 2, s + w / 2, y + h - ft, y + h); b(s - w / 2, s + w / 2, y + pH - 0.03, y + pH + 0.03);
  b(s - 0.035, s + 0.035, y, y + h);
  for (let j = 1; j < rows; j++) { const yy = y + pH + ((h - pH) * j) / rows; b(s - w / 2, s + w / 2, yy - 0.015, yy + 0.015); }
}
/** Flush iron balcony rail in front of a French window: verticals, a top band of X's, handrail, a thin stone slab. */
function julietRail(cb: CB, F: Fr, s: number, y: number, w: number, col: string, slab: THREE.Material | null, d = 0.16) {
  const m = paintMat(col, 0.5, 0.45), H = 0.98;
  if (slab) cb.box(slab, F, s - w / 2 - 0.06, s + w / 2 + 0.06, 0, d + 0.05, y - 0.08, y);
  cb.solid(F, s - w / 2, s + w / 2, 0, d + 0.05, y, y + H);
  cb.box(m, F, s - w / 2, s + w / 2, d - 0.02, d + 0.02, y + H - 0.04, y + H);
  cb.box(m, F, s - w / 2, s + w / 2, d - 0.015, d + 0.015, y + H - 0.26, y + H - 0.23);
  cb.box(m, F, s - w / 2, s + w / 2, d - 0.015, d + 0.015, y + 0.04, y + 0.07);
  const n = Math.max(3, Math.round(w / 0.13));
  for (let i = 0; i <= n; i++) { const ss = s - w / 2 + (w * i) / n; cb.box(m, F, ss - 0.01, ss + 0.01, d - 0.01, d + 0.01, y + 0.04, y + H - 0.04); }
  const cells = Math.max(2, Math.round(w / 0.24)), cw = w / cells, hh = 0.19, len = Math.hypot(cw, hh), ang = Math.atan2(hh, cw);
  for (let i = 0; i < cells; i++) for (const sg of [1, -1]) {
    const g = new THREE.BoxGeometry(len, 0.016, 0.016); g.rotateZ(sg * ang);
    cb.geo(m, g, F, s - w / 2 + cw * (i + 0.5), d, y + H - 0.135);
  }
  for (const e of [-1, 1]) { cb.box(m, F, s + e * w / 2 - 0.015, s + e * w / 2 + 0.015, 0, d + 0.02, y + H - 0.04, y + H); cb.box(m, F, s + e * w / 2 - 0.01, s + e * w / 2 + 0.01, 0, d, y + 0.04, y + 0.07); }
}
/** Segmental arch band (a curved head) over an opening s0..s1 springing at yS, rising `rise`, bw wide, proud p. */
function segArch(cb: CB, m: THREE.Material, F: Fr, s0: number, s1: number, yS: number, rise: number, bw: number, p: number) {
  const c = (s1 - s0) / 2, R = (c * c + rise * rise) / (2 * rise), mS = (s0 + s1) / 2, cy = yS + rise - R;
  const a0 = Math.atan2(yS - cy, s0 - mS), a1 = Math.atan2(yS - cy, s1 - mS), n = 14;
  const sh = new THREE.Shape();
  for (let i = 0; i <= n; i++) { const t = a0 + ((a1 - a0) * i) / n; const x = mS + R * Math.cos(t), y = cy + R * Math.sin(t); if (i === 0) sh.moveTo(x, y); else sh.lineTo(x, y); }
  const Rb = R + bw;
  for (let i = n; i >= 0; i--) { const t = a0 + ((a1 - a0) * i) / n; sh.lineTo(mS + Rb * Math.cos(t), cy + Rb * Math.sin(t)); }
  sh.closePath();
  cb.geo(m, new THREE.ExtrudeGeometry(sh, { depth: p, bevelEnabled: false, curveSegments: 4 }), F, 0, 0, 0);
}
/** The fill between a segmental arch and its springing line (a fanlight, or wall). */
function segFill(cb: CB, m: THREE.Material, F: Fr, s0: number, s1: number, yS: number, rise: number, o: number) {
  const c = (s1 - s0) / 2, R = (c * c + rise * rise) / (2 * rise), mS = (s0 + s1) / 2, cy = yS + rise - R;
  const a0 = Math.atan2(yS - cy, s0 - mS), a1 = Math.atan2(yS - cy, s1 - mS), n = 14;
  const sh = new THREE.Shape(); sh.moveTo(s0, yS);
  for (let i = 0; i <= n; i++) { const t = a0 + ((a1 - a0) * i) / n; sh.lineTo(mS + R * Math.cos(t), cy + R * Math.sin(t)); }
  sh.closePath();
  cb.geo(m, new THREE.ShapeGeometry(sh), F, 0, o, 0);
}
function tube(cb: CB, m: THREE.Material, F: Fr, pts: V3[], r: number, seg = 10) {
  const c = new THREE.CatmullRomCurve3(pts.map(([s, o, y]) => new THREE.Vector3(s, y, o)));
  cb.geo(m, new THREE.TubeGeometry(c, seg, r, 4, false), F, 0, 0, 0);
}

// ---------------------------------------------------------------- textures
const curtainM = lazy(() => new THREE.MeshStandardMaterial({ roughness: 0.9, transparent: true, opacity: 0.85, map: textTex(128, 128, (x) => {
  const g = x.createLinearGradient(0, 0, 128, 0); g.addColorStop(0, '#d6d2c8'); g.addColorStop(0.5, '#f2efe9'); g.addColorStop(1, '#d6d2c8');
  x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 128; i += 10) { x.fillStyle = 'rgba(150,145,135,0.25)'; x.fillRect(i, 0, 3, 128); }
}) }));
const mosaicM = lazy(() => {
  // 0.64 m tile of 2 cm glass mosaic, pale sage with lighter and darker chips (nº 23's ground floor)
  const t = textTex(512, 512, (x) => {
    const r = rng(77); x.fillStyle = '#e7e5dc'; x.fillRect(0, 0, 512, 512);
    for (let j = 0; j < 32; j++) for (let i = 0; i < 32; i++) {
      const k = r(), g = 168 + r() * 30;
      x.fillStyle = k < 0.15 ? `rgb(${g + 22},${g + 22},${g + 8})` : k < 0.3 ? `rgb(${g - 30},${g - 20},${g - 45})` : `rgb(${g - 8},${g + 2},${g - 28})`;
      x.fillRect(i * 16 + 1, j * 16 + 1, 14, 14);
    }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return new THREE.MeshStandardMaterial({ map: t, roughness: 0.35, metalness: 0.05 });
});
const meshRailM = lazy(() => new THREE.MeshStandardMaterial({ transparent: true, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.5, metalness: 0.3, map: textTex(256, 128, (x) => {
  // welded mesh: 5 x 20 cm cells at the 1 m panel (the texture is stretched over the whole run: 64 x 4 cells)
  x.clearRect(0, 0, 256, 128); x.fillStyle = '#f1f1ee';
  for (let i = 0; i <= 256; i += 4) x.fillRect(i, 0, 1, 128);
  for (let j = 0; j <= 128; j += 26) x.fillRect(0, j, 256, 2);
  x.fillRect(0, 0, 256, 4); x.fillRect(0, 124, 256, 4);
}) }));
const ornamentTex = lazy(() => textTex(512, 160, (x) => {
  // the ochre stucco scrollwork in nº 19's frieze
  x.clearRect(0, 0, 512, 160); x.strokeStyle = '#c98f3e'; x.fillStyle = '#d9a250'; x.lineCap = 'round'; x.lineWidth = 14;
  x.beginPath(); x.ellipse(256, 80, 26, 34, 0, 0, Math.PI * 2); x.fill();
  for (const e of [-1, 1]) {
    x.beginPath(); x.moveTo(256 + e * 30, 80); x.bezierCurveTo(256 + e * 90, 20, 256 + e * 150, 30, 256 + e * 170, 80); x.stroke();
    x.beginPath(); x.moveTo(256 + e * 30, 90); x.bezierCurveTo(256 + e * 90, 150, 256 + e * 160, 140, 256 + e * 200, 100); x.stroke();
    x.beginPath(); x.arc(256 + e * 185, 70, 22, 0, Math.PI * 2); x.stroke();
    for (const k of [0, 1, 2]) { x.beginPath(); x.ellipse(256 + e * (95 + k * 30), 60 + k * 18, 12, 7, e * 0.6, 0, Math.PI * 2); x.fill(); }
  }
}));
const smallOrnTex = lazy(() => textTex(128, 192, (x) => {
  x.clearRect(0, 0, 128, 192); x.fillStyle = '#eef0ef'; x.strokeStyle = '#d5dad9'; x.lineWidth = 8;
  for (const [cx, cy, r] of [[64, 50, 30], [38, 110, 22], [90, 110, 22], [64, 160, 22]] as [number, number, number][]) { x.beginPath(); x.arc(cx, cy, r, 0, Math.PI * 2); x.fill(); x.stroke(); }
}));
const latticeM = lazy(() => new THREE.MeshStandardMaterial({ roughness: 0.6, map: textTex(128, 256, (x) => {
  x.fillStyle = '#2b2620'; x.fillRect(0, 0, 128, 256);
  x.strokeStyle = '#c6a868'; x.lineWidth = 3;
  for (let k = -256; k < 384; k += 16) { x.beginPath(); x.moveTo(k, 0); x.lineTo(k + 256, 256); x.stroke(); x.beginPath(); x.moveTo(k + 256, 0); x.lineTo(k, 256); x.stroke(); }
}) }));

// ---------------------------------------------------------------- the build
function build(cb: CB) {
  const F0 = Fr.on(A, B);
  const { F } = front(A, B, [F0.W(0, 0), F0.W(LEN(), 0), F0.W(LEN(), -9), F0.W(0, -9)]);   // the east side's frame (o + = west)
  // the west fronts' own frame: s runs NORTH from the Combatentes corner, n out east to the street
  const PN = F.W(SN, ON), PS = F.W(SS, OS);
  const ring32 = ccw([[27.0, 16.1], [22.0, 16.1], [22.1, 7.8], [27.3, 7.9]].map(([s, o]) => F.W(s, o)) as P[]);
  const { F: FW, L: LW } = front(PS, PN, ring32);
  const k = LW / (SS - SN);
  const w = (s: number) => (SS - s) * k;          // north-based street s -> FW's s
  // outline points within 0.35 m of the front line are snapped onto it (align's corners wander a few cm either side,
  // which buried the window frames in the wall)
  const oLine = (s: number) => ON + ((s - SN) * (OS - ON)) / (SS - SN);
  const R = (pts: [number, number][]): P[] => ccw(pts.map(([s, o]) => F.W(s, Math.abs(o - oLine(s)) < 0.35 ? oLine(s) : o)));
  const gF = (s0: number, s1: number) => Math.min(cb.ground(FW.W(w(s0 + 0.3), 0.6)), cb.ground(FW.W(w((s0 + s1) / 2), 0.6)), cb.ground(FW.W(w(s1 - 0.3), 0.6)));
  const X = { F, FW, w, R, gF };

  const white = plasterMat('#f5f4f0'), flat = paintMat('#cfcac0', 0.95, 0), glass = glassMat('#2b3339');
  cb.b.setUV(mosaicM(), 0.64);
  n35(cb, X, white, flat, glass);
  n33(cb, X, white, flat);
  n31(cb, X, white, flat);
  nGar(cb, X, white, flat);
  n29(cb, X, white, glass);
  n27(cb, X, white, glass);
  n25(cb, X, white, glass);
  n23(cb, X, glass);
  n21(cb, X, glass);
  n19(cb, X, white, glass);
}
const LEN = () => Math.hypot(B[0] - A[0], B[1] - A[1]);
interface Ctx { F: Fr; FW: Fr; w: (s: number) => number; R: (pts: [number, number][]) => P[]; gF: (s0: number, s1: number) => number }

/** A parapet front: wall up to y1 on the line, a coping on top (stops on the party lines). */
function parapetFront(cb: CB, FW: Fr, a: number, b: number, y0: number, y1: number, wallM: THREE.Material, cope: THREE.Material) {
  cb.box(wallM, FW, a, b, -0.22, 0, y0, y1);
  cb.box(cope, FW, a, b, -0.24, 0.05, y1, y1 + 0.06);
}

// ================================================================ 282945836 (nº 35): the Humberto Delgado corner
function n35(cb: CB, X: Ctx, white: THREE.Material, flat: THREE.Material, glass: THREE.Material) {
  const { F, FW, w, R, gF } = X;
  const g = gF(L0, L1), ROOF = 3.2, PAR = 3.68;
  // (the align ring's 2 m notch in the north wall is not in the photo: a straight wall there)
  const ring = R([[0.6, 7.5], [6.1, 7.7], [6.1, 14.0], [6.1, 17.9], [1.6, 17.9], [1.5, 17.0], [0.5, 17.0]]);
  const g0 = Math.min(cb.base(ring), g);
  cb.mass(white, ring, g0 - 0.5, g + ROOF);
  cb.mass(flat, R([[0.8, 7.75], [5.9, 7.9], [5.9, 17.7], [1.7, 17.7], [0.8, 16.8]]), g + ROOF - 0.02, g + ROOF + 0.01, false);
  const band = paintMat('#ecebe6', 0.85, 0), cope = paintMat('#d8d5cc', 0.9, 0), stoneG = paintMat('#a7abaa', 0.6, 0.05);
  // the north front (Humberto Delgado): frame from the corner westward
  const FN = Fr.on(F.W(0.6, 7.5), F.W(0.5, 17.0));
  const gN = Math.min(cb.ground(FN.W(0.5, 0.6)), cb.ground(FN.W(4.7, 0.6)), cb.ground(FN.W(9.0, 0.6)));
  const LN = 9.5;
  for (const [Fx, a, b, x0, x1] of [[FN, 0, LN, 1, 0], [FW, w(L1), w(L0), 0, 1]] as [Fr, number, number, number, number][]) {
    parapetFront(cb, Fx, a - 0.05 * x0, b + 0.05 * x1, g + ROOF, g + PAR, white, cope);
    cb.box(band, Fx, a - 0.08 * x0, b + 0.08 * x1, 0, 0.07, g + 2.92, g + 3.02);       // the moulded band: two steps
    cb.box(band, Fx, a - 0.13 * x0, b + 0.13 * x1, 0, 0.13, g + 3.02, g + 3.12);
    cb.box(paintMat('#e9e8e3', 0.85, 0), Fx, a, b, 0, 0.025, g - 0.25, g + 0.3);       // plinth wash
  }
  // Humberto Delgado: the small window near the corner and the big one at the west end, thin grey stone frames,
  // white roller shutters (the small one part-up)
  const roll = paintMat('#efede8', 0.6, 0.05), slat = paintMat('#dcdad3', 0.6, 0.05);
  const rollerWin = (Fx: Fr, s: number, y: number, ww: number, h: number, frac: number) => {
    surround(cb, stoneG, Fx, s - ww / 2, s + ww / 2, y, y + h, 0.08, 0.04, true);
    const yb = y + h * (1 - frac);
    cb.box(paintMat('#2b2e30', 0.9, 0), Fx, s - ww / 2, s + ww / 2, 0, 0.005, y, yb + 0.01);
    if (frac < 1) casement(cb, Fx, s, y, ww, yb - y, '#f1f0ec', 1, glass);
    cb.box(roll, Fx, s - ww / 2, s + ww / 2, 0, 0.022, yb, y + h);
    for (let yy = yb + 0.045; yy < y + h - 0.01; yy += 0.045) cb.box(slat, Fx, s - ww / 2, s + ww / 2, 0.022, 0.027, yy, yy + 0.008);
  };
  rollerWin(FN, 1.45, gN + 1.32, 0.82, 1.05, 0.62);
  rollerWin(FN, 7.6, gN + 0.98, 1.65, 1.3, 1);
  // Sousa Martins: the glazed door at the south end (beside nº 33), in a grey stone frame
  door(cb, FW, w(5.35), g, 0.82, 2.25, { kind: 'glazed', leaf: '#9fb1ad', surround: stoneG, sw: 0.13, depth: 0.08 });
  cb.box(glassMat('#c9d2d2'), FW, w(5.35) - 0.3, w(5.35) + 0.3, 0.02, 0.025, g + 0.55, g + 2.1);
  for (let y = g + 0.75; y < g + 2.1; y += 0.22) cb.box(paintMat('#9fb1ad', 0.5, 0.2), FW, w(5.35) - 0.33, w(5.35) + 0.33, 0.025, 0.04, y, y + 0.025);
  // potted plants on the roof behind the parapet (the greenery over the north wall in the photo)
  const leaf = new THREE.MeshStandardMaterial({ color: '#5d7a3c', roughness: 0.9 });
  for (const [s, o] of [[1.3, 10.5], [1.4, 13.0], [1.5, 15.6]] as [number, number][]) {
    const [x, z] = F.W(s, o);
    cb.b.add(leaf, new THREE.IcosahedronGeometry(0.4, 0), new THREE.Matrix4().compose(new THREE.Vector3(x, g + ROOF + 0.5, z), new THREE.Quaternion(), new THREE.Vector3(1, 1.3, 1)));
  }
}

// ================================================================ 282945835 (nº 33): ochre band, terrace railing
function n33(cb: CB, X: Ctx, white: THREE.Material, flat: THREE.Material) {
  const { FW, w, R, gF } = X;
  const g = gF(L1, L2), ROOF = 3.2, PAR = 3.7;
  const ring = R([[11.2, 14.0], [6.1, 14.0], [6.1, 7.7], [11.3, 7.8]]);
  const g0 = Math.min(cb.base(ring), g);
  cb.mass(white, ring, g0 - 0.5, g + ROOF);
  cb.mass(flat, R([[11.1, 13.9], [6.2, 13.9], [6.2, 7.95], [11.1, 8.05]]), g + ROOF - 0.02, g + ROOF + 0.01, false);
  const a = w(L2), b = w(L1);
  const ochre = paintMat('#e8c27a', 0.7, 0);
  parapetFront(cb, FW, a, b, g + ROOF, g + PAR, white, paintMat('#dcd9d0', 0.9, 0));
  cb.box(ochre, FW, a, b, 0, 0.1, g + 3.02, g + 3.14); cb.box(ochre, FW, a, b, 0, 0.17, g + 3.14, g + 3.3);   // the ochre cornice
  cb.box(paintMat('#e9e8e3', 0.85, 0), FW, a, b, 0, 0.025, g - 0.25, g + 0.3);
  // the narrow aluminium door in its granite panel
  const gran = paintMat('#b9b8b2', 0.55, 0.05), ds = w(7.95);
  cb.box(gran, FW, ds - 0.68, ds + 0.68, 0, 0.04, g - 0.05, g + 2.78);
  door(cb, FW, ds, g, 0.72, 2.25, { kind: 'glazed', leaf: '#3a3a39', surround: gran, sw: 0.08, depth: 0.06, threshold: null });
  for (let y = g + 0.62; y < g + 2.05; y += 0.24) cb.box(paintMat('#e9ebea', 0.4, 0.1), FW, ds - 0.27, ds + 0.27, 0.025, 0.03, y, y + 0.18);
  // the window with its dark louvred shutters closed (white frame, sill)
  const ws = w(10.05), y0 = g + 1.2, y1 = g + 2.36;
  surround(cb, paintMat('#f2f1ed', 0.6, 0.05), FW, ws - 0.52, ws + 0.52, y0, y1, 0.05, 0.03, false);
  cb.box(paintMat('#f2f1ed', 0.6, 0.05), FW, ws - 0.6, ws + 0.6, 0, 0.09, y0 - 0.06, y0);
  louvres(cb, FW, ws - 0.52, ws + 0.52, y0, y1, '#3e3128', 0.01);
  // the welded-mesh railing round the roof terrace, on the parapet
  const posts = paintMat('#f1f1ee', 0.5, 0.2);
  cb.plane(meshRailM(), FW, (a + b) / 2, -0.12, g + PAR + 0.06 + 0.48, b - a - 0.1, 0.95);
  for (let s = a + 0.08; s <= b; s += (b - a - 0.16) / 3) { cb.box(posts, FW, s - 0.04, s + 0.04, -0.16, -0.08, g + PAR, g + PAR + 1.08); cb.cyl(posts, FW, s, -0.12, 0.05, 0.05, g + PAR + 1.08, g + PAR + 1.16, 8); }
}

// ================================================================ 282945834 (nº 31): the deep canopy
function n31(cb: CB, X: Ctx, white: THREE.Material, flat: THREE.Material) {
  const { FW, w, R, gF } = X;
  const g = gF(L2, L3), ROOF = 3.35, PAR = 4.12;
  const ring = R([[16.6, 10.6], [15.7, 10.5], [15.7, 13.4], [16.2, 13.5], [16.3, 17.7], [11.1, 17.6], [11.2, 14.0], [11.3, 7.8], [16.6, 7.9]]);
  const g0 = Math.min(cb.base(ring), g);
  cb.mass(white, ring, g0 - 0.5, g + ROOF);
  cb.mass(flat, R([[16.5, 8.15], [16.5, 10.5], [15.6, 10.4], [15.6, 13.5], [16.1, 17.5], [11.25, 17.5], [11.3, 8.05]]), g + ROOF - 0.02, g + ROOF + 0.01, false);
  const a = w(L3), b = w(L2);
  // the concrete canopy over the whole front (thick lip), the parapet standing over it
  const conc = paintMat('#efeeea', 0.85, 0);
  cb.box(conc, FW, a, b, 0, 0.88, g + 2.98, g + 3.12);
  cb.box(conc, FW, a, b, 0.72, 0.9, g + 3.12, g + 3.3);
  cb.box(paintMat('#e2e0da', 0.9, 0), FW, a, b, 0, 0.72, g + 3.12, g + 3.14);
  cb.solid(FW, a, b, 0, 0.9, g + 2.98, g + 3.3);
  parapetFront(cb, FW, a, b, g + ROOF, g + PAR, white, paintMat('#dad7ce', 0.9, 0));
  cb.box(paintMat('#a3a8a8', 0.75, 0.05), FW, a, b, 0, 0.025, g - 0.25, g + 0.5);                      // grey dado
  // the grey-green metal door nº 31: frame, leaf in three panels, the lock plate
  const ds = w(12.4), dw = 0.95, dh = 2.32, metal = paintMat('#c3cbc6', 0.5, 0.3), rail = paintMat('#aeb7b2', 0.5, 0.3);
  surround(cb, paintMat('#dfe0dc', 0.7, 0.05), FW, ds - dw / 2, ds + dw / 2, g, g + dh, 0.1, 0.06, false);
  cb.box(paintMat('#1d1f20', 0.9, 0), FW, ds - dw / 2, ds + dw / 2, 0, 0.004, g, g + dh);
  cb.box(metal, FW, ds - dw / 2 + 0.01, ds + dw / 2 - 0.01, 0.02, 0.05, g, g + dh - 0.01);
  for (const y of [0.85, 1.6]) cb.box(rail, FW, ds - dw / 2 + 0.02, ds + dw / 2 - 0.02, 0.05, 0.07, g + y, g + y + 0.05);
  cb.box(paintMat('#2a2b2b', 0.5, 0.4), FW, ds - dw / 2 + 0.06, ds - dw / 2 + 0.14, 0.05, 0.07, g + 0.95, g + 1.1);
  // the window: brown wooden shutter behind the grey bars, grey sill
  const ws = w(14.0), ww = 1.15, y0 = g + 1.18, y1 = g + 2.25;
  cb.box(paintMat('#f1f0ec', 0.6, 0.05), FW, ws - ww / 2 - 0.05, ws + ww / 2 + 0.05, 0, 0.03, y0 - 0.05, y1 + 0.05);
  louvres(cb, FW, ws - ww / 2, ws + ww / 2, y0, y1, '#7d4d30', 0.03);
  grille(cb, paintMat('#9ea4a4', 0.5, 0.4), FW, ws - ww / 2 - 0.04, ws + ww / 2 + 0.04, y0 - 0.02, y1 + 0.03, 0.08, 11, 1);
  cb.box(paintMat('#c9cbc8', 0.7, 0), FW, ws - ww / 2 - 0.1, ws + ww / 2 + 0.1, 0, 0.12, y0 - 0.07, y0 - 0.02);
}

// ================================================================ 282945833 (garage)
function nGar(cb: CB, X: Ctx, white: THREE.Material, flat: THREE.Material) {
  const { FW, w, R, gF } = X;
  const g = gF(L3, L4), ROOF = 3.25, PAR = 3.95;
  const ring = R([[22.0, 15.5], [18.2, 15.6], [18.3, 13.4], [16.2, 13.5], [15.7, 13.4], [15.7, 10.5], [16.6, 10.6], [16.6, 7.9], [22.1, 7.8]]);
  const g0 = Math.min(cb.base(ring), g);
  cb.mass(white, ring, g0 - 0.5, g + ROOF);
  cb.mass(flat, R([[21.9, 15.4], [18.25, 15.5], [18.3, 13.3], [15.8, 13.3], [15.8, 10.6], [16.7, 10.7], [16.7, 8.1], [21.95, 8.0]]), g + ROOF - 0.02, g + ROOF + 0.01, false);
  const a = w(L4), b = w(L3), stone = paintMat('#b4b6b2', 0.75, 0.05);
  parapetFront(cb, FW, a, b, g + ROOF, g + PAR, white, paintMat('#c9c8c2', 0.9, 0));
  cb.box(stone, FW, a, b, 0, 0.13, g + 3.0, g + 3.16);                                                // grey cornice
  for (const s of [w(18.0), w(20.7)]) cb.box(paintMat('#dcdbd5', 0.9, 0), FW, s - 0.015, s + 0.015, 0, 0.012, g + 3.16, g + PAR);   // parapet joints
  cb.box(stone, FW, w(21.9), w(16.75), 0, 0.05, g + 2.55, g + 2.68);                                  // the stone lintel band
  cb.box(paintMat('#a9adac', 0.75, 0.05), FW, a, b, 0, 0.022, g - 0.25, g + 0.45);
  // the green ribbed garage door
  const gs = w(19.75), gw = 2.25, gh = 2.45, green = paintMat('#3f7a52', 0.55, 0.15), rib = paintMat('#356a47', 0.55, 0.15);
  cb.box(paintMat('#1d1f20', 0.9, 0), FW, gs - gw / 2, gs + gw / 2, 0, 0.004, g, g + gh);
  cb.box(green, FW, gs - gw / 2 + 0.02, gs + gw / 2 - 0.02, 0.004, 0.03, g, g + gh - 0.02);
  for (let s = gs - gw / 2 + 0.07; s < gs + gw / 2 - 0.04; s += 0.085) cb.box(rib, FW, s, s + 0.03, 0.03, 0.045, g + 0.02, g + gh - 0.04);
  cb.box(paintMat('#e4e3df', 0.8, 0), FW, gs - gw / 2 - 0.1, gs - gw / 2, 0, 0.05, g, g + 2.55); cb.box(paintMat('#e4e3df', 0.8, 0), FW, gs + gw / 2, gs + gw / 2 + 0.1, 0, 0.05, g, g + 2.55);
  // the green window behind its green bars, grey sill
  const ws = w(17.45), ww = 1.15, y0 = g + 1.08, y1 = g + 2.28;
  casement(cb, FW, ws, y0, ww, y1 - y0, '#3f7a52', 3, glassMat('#4b5960'));
  grille(cb, green, FW, ws - ww / 2 - 0.06, ws + ww / 2 + 0.06, y0 - 0.02, y1 + 0.04, 0.1, 7, 0);
  cb.box(green, FW, ws - ww / 2 - 0.06, ws + ww / 2 + 0.06, 0.02, 0.13, y0 - 0.02, y0 + 0.01);
  cb.box(stone, FW, ws - ww / 2 - 0.12, ws + ww / 2 + 0.12, 0, 0.16, y0 - 0.1, y0 - 0.02);
}

// ================================================================ 282945832 (nº 29): two storeys, grey surrounds
function n29(cb: CB, X: Ctx, white: THREE.Material, glass: THREE.Material) {
  const { FW, w, R, gF } = X;
  const g = gF(L4, L5), EAVE = 7.0;
  const ring = R([[27.0, 16.1], [22.0, 16.1], [22.0, 15.5], [22.1, 7.8], [27.3, 7.9]]);
  const g0 = Math.min(cb.base(ring), g);
  cb.mass(white, ring, g0 - 0.5, g + EAVE);
  const a = w(L5), b = w(L4), grey = paintMat('#c3c6c5', 0.75, 0.03);
  cb.box(grey, FW, a, b, 0, 0.025, g - 0.25, g + 0.45);
  cb.box(paintMat('#ecebe6', 0.85, 0), FW, a, b, 0, 0.1, g + EAVE - 0.3, g + EAVE - 0.15); cb.box(paintMat('#ecebe6', 0.85, 0), FW, a, b, 0, 0.18, g + EAVE - 0.15, g + EAVE);
  const brown = '#7a4a2b';
  // ground: the brown window (north), the honey wooden door (south), broad grey surrounds
  const wn = w(23.4), dn = w(25.85);
  surround(cb, grey, FW, wn - 0.48, wn + 0.48, g + 0.92, g + 2.28, 0.2, 0.035, true);
  casement(cb, FW, wn, g + 0.92, 0.96, 1.36, brown, 1, glass);
  surround(cb, grey, FW, dn - 0.52, dn + 0.52, g, g + 2.32, 0.2, 0.035, false);
  cb.box(paintMat('#1c1d1e', 0.9, 0), FW, dn - 0.52, dn + 0.52, 0, 0.004, g, g + 2.32);
  cb.box(paintMat('#a7682f', 0.6, 0.05), FW, dn - 0.52, dn + 0.26, 0.004, 0.035, g, g + 2.3);                // the leaf: horizontal boards
  for (let y = g + 0.08; y < g + 2.28; y += 0.09) cb.box(paintMat('#94592a', 0.6, 0.05), FW, dn - 0.5, dn + 0.24, 0.035, 0.04, y, y + 0.012);
  cb.box(glassMat('#cfd5d6'), FW, dn + 0.3, dn + 0.48, 0.004, 0.02, g + 0.1, g + 2.25);                    // the side light
  cb.box(paintMat('#a7682f', 0.6, 0.05), FW, dn + 0.26, dn + 0.3, 0.004, 0.04, g, g + 2.3);
  cb.box(paintMat('#c8a25a', 0.3, 0.8), FW, dn - 0.3, dn - 0.06, 0.04, 0.05, g + 0.9, g + 0.94);            // letter slot
  // upstairs: brown French windows on black Juliet rails, grey surrounds
  for (const s of [wn, dn]) {
    surround(cb, grey, FW, s - 0.45, s + 0.45, g + 3.85, g + 5.95, 0.2, 0.035, true);
    frenchWin(cb, FW, s, g + 3.85, 0.9, 2.1, brown, 2, glass);
    julietRail(cb, FW, s, g + 3.85, 0.9, '#1d1e1f', null, 0.12);
  }
  cb.geo(tileMat('#b9805f'), hipRoof(LW5() - 0.64, 7.9, 2.4, 0.32), FW, (a + b) / 2, -3.95, g + EAVE);   // eaves stop on the party lines
  eaveTiles(cb, FW, a, b, 0.33, g + EAVE, '#b9805f');
}
const LW5 = () => L5 - L4;

// ================================================================ 282945831 (nº 27): two storeys, green joinery
function n27(cb: CB, X: Ctx, white: THREE.Material, glass: THREE.Material) {
  const { FW, w, R, gF } = X;
  const g = gF(L5, L6), EAVE = 6.95;
  const ring = R([[33.2, 8.0], [33.0, 11.6], [32.9, 18.1], [27.0, 17.9], [27.0, 16.1], [27.3, 7.9]]);
  const g0 = Math.min(cb.base(ring), g);
  cb.mass(white, ring, g0 - 0.5, g + EAVE);
  const a = w(L6), b = w(L5), grey = paintMat('#b9bdbb', 0.75, 0.03), raised = plasterMat('#fbfbf8');
  cb.box(paintMat('#c3c6c5', 0.75, 0.03), FW, a, b, 0, 0.025, g - 0.25, g + 0.42);
  cb.box(paintMat('#ecebe6', 0.85, 0), FW, a, b, 0, 0.1, g + EAVE - 0.3, g + EAVE - 0.15); cb.box(paintMat('#ecebe6', 0.85, 0), FW, a, b, 0, 0.18, g + EAVE - 0.15, g + EAVE);
  const green = '#22603f', ds = w(28.05), ws = w(30.6);
  // ground: the green double door (north) and the green window, broad grey surrounds
  door(cb, FW, ds, g, 1.1, 2.38, { kind: 'double-glazed', leaf: green, surround: grey, sw: 0.22, depth: 0.05 });
  for (const e of [-1, 1]) for (const y of [1.32, 1.72]) cb.box(paintMat(green, 0.5, 0.2), FW, ds + e * 0.27 - 0.24, ds + e * 0.27 + 0.24, 0.03, 0.05, g + y, g + y + 0.035);
  surround(cb, grey, FW, ws - 0.53, ws + 0.53, g + 0.95, g + 2.3, 0.22, 0.035, true);
  casement(cb, FW, ws, g + 0.95, 1.06, 1.35, green, 3, glass);
  cb.plane(curtainM(), FW, ws, 0.006, g + 1.62, 0.95, 1.25);
  // upstairs: green French windows behind green iron balconies, raised white frames
  for (const s of [ds, ws]) {
    cb.box(raised, FW, s - 0.73, s + 0.73, 0, 0.04, g + 3.7, g + 6.12);
    frenchWin(cb, FW, s, g + 3.85, 1.1, 2.15, green, 3, glass);
    cb.plane(curtainM(), FW, s, 0.006, g + 5.4, 1.0, 1.0);
    julietRail(cb, FW, s, g + 3.85, 1.16, '#2f6a45', paintMat('#eeede8', 0.8, 0), 0.14);
  }
  cb.geo(tileMat('#b8836a'), hipRoof(L6 - L5 - 0.64, 8.2, 2.0, 0.32), FW, (a + b) / 2, -4.1, g + EAVE);
  eaveTiles(cb, FW, a, b, 0.33, g + EAVE, '#b8836a');
}

// ================================================================ 282945830 (nº 25): tiled cottage with a mirante
function n25(cb: CB, X: Ctx, white: THREE.Material, glass: THREE.Material) {
  const { FW, w, R, gF } = X;
  const g = gF(L6, L7), EAVE = 3.02, RID = 4.25;
  const ring = R([[37.7, 11.6], [33.0, 11.6], [33.2, 8.0], [37.8, 8.1]]);
  const g0 = Math.min(cb.base(ring), g);
  cb.mass(white, ring, g0 - 0.5, g + EAVE);
  const a = w(L7), b = w(L6), lime = paintMat('#ddd6c6', 0.8, 0), beige = paintMat('#e2d6be', 0.7, 0);
  cb.box(beige, FW, a, b, 0, 0.04, g - 0.25, g + 0.6);
  cb.box(lime, FW, b - 0.22, b, 0, 0.06, g - 0.25, g + EAVE - 0.1);                                  // stone pier at nº 27
  // the red-brown glazed door with its ironwork, limestone frame
  const ds = w(33.75);
  door(cb, FW, ds, g, 0.8, 2.32, { kind: 'glazed', leaf: '#7d2a1e', surround: lime, sw: 0.15, depth: 0.1 });
  for (let y = g + 0.62; y < g + 2.18; y += 0.26) for (const e of [-1, 1]) cb.box(paintMat('#2a2321', 0.5, 0.4), FW, ds + e * 0.13 - 0.09, ds + e * 0.13 + 0.09, 0.025, 0.04, y + 0.02, y + 0.2);
  // the brown window (two leaves under a transom), limestone frame
  const ws = w(36.0);
  surround(cb, lime, FW, ws - 0.55, ws + 0.55, g + 0.98, g + 2.2, 0.16, 0.05, true);
  casement(cb, FW, ws, g + 0.98, 1.1, 1.22, '#4a3326', 2, glass);
  cb.plane(curtainM(), FW, ws, 0.006, g + 1.5, 1.0, 0.9);
  // the roof: eave over the street on little wooden brackets, ridge 2.3 m back
  const tile = tileMat('#ab7a62');
  cb.geo(tile, quads([[[a, 0.3, g + EAVE - 0.04], [b, 0.3, g + EAVE - 0.04], [b, -2.3, g + RID], [a, -2.3, g + RID]], [[a, -2.3, g + RID], [b, -2.3, g + RID], [b, -3.65, g + EAVE + 0.4], [a, -3.65, g + EAVE + 0.4]]]), FW, 0, 0, 0);
  eaveTiles(cb, FW, a + 0.02, b - 0.02, 0.32, g + EAVE - 0.02, '#ab7a62');
  for (const s of [a + 0.6, (a + b) / 2, b - 0.6]) cb.box(paintMat('#6a4a33', 0.8, 0), FW, s - 0.05, s + 0.05, 0, 0.28, g + EAVE - 0.28, g + EAVE - 0.12);
  // the mirante: a white room rising behind the eave, gable to the street, its window under a wooden pent hood
  const mc = w(35.05), mw = 2.15, oF = -1.0, mTop = g + 5.45, mR = g + 6.0;
  cb.box(white, FW, mc - mw / 2, mc + mw / 2, -3.6, oF, g + EAVE, mTop);
  cb.geo(white, quads([[[mc - mw / 2, oF, mTop], [mc + mw / 2, oF, mTop], [mc, oF, mR]]]), FW, 0, 0, 0);
  cb.geo(tile, quads([[[mc - mw / 2 - 0.15, oF + 0.2, mTop - 0.06], [mc, oF + 0.2, mR], [mc, -3.6, mR], [mc - mw / 2 - 0.15, -3.6, mTop - 0.06]], [[mc + mw / 2 + 0.15, oF + 0.2, mTop - 0.06], [mc, oF + 0.2, mR], [mc, -3.6, mR], [mc + mw / 2 + 0.15, -3.6, mTop - 0.06]]]), FW, 0, 0, 0);
  const Fm = FW.sub(0, oF, 0), wood = paintMat('#7b5a3c', 0.85, 0);
  surround(cb, plasterMat('#fbfbf8'), Fm, mc - 0.33, mc + 0.33, g + 3.95, g + 4.85, 0.12, 0.04, false);
  casement(cb, Fm, mc, g + 3.95, 0.66, 0.9, '#3a2a20', 3, glass);
  cb.geo(wood, quads([[[mc - 0.62, 0, g + 5.18], [mc + 0.62, 0, g + 5.18], [mc + 0.62, 0.62, g + 4.98], [mc - 0.62, 0.62, g + 4.98]]]), Fm, 0, 0, 0);   // the pent hood
  for (const e of [-1, 1]) cb.box(wood, Fm, mc + e * 0.5 - 0.03, mc + e * 0.5 + 0.03, 0, 0.5, g + 4.95, g + 5.0);
  cb.box(wood, Fm, mc - 0.55, mc + 0.55, 0, 0.45, g + 3.8, g + 3.86);                                // the shelf under it
  for (const e of [-1, 1]) cb.box(wood, Fm, mc + e * 0.42 - 0.03, mc + e * 0.42 + 0.03, 0, 0.35, g + 3.6, g + 3.8);
}

// ================================================================ 282945829 (nº 23): mosaic tiles, beige upper floor
function n23(cb: CB, X: Ctx, glass: THREE.Material) {
  const { FW, w, R, gF } = X;
  const g = gF(L7, L8), CAN = 2.95, TOP = 6.2;
  const ring = R([[42.8, 14.9], [37.5, 14.8], [37.7, 11.6], [37.8, 8.1], [43.0, 8.2]]);
  const g0 = Math.min(cb.base(ring), g);
  const beigeW = plasterMat('#ecdcc4');
  cb.mass(beigeW, ring, g0 - 0.5, g + TOP);
  const a = w(L8), b = w(L7), marble = paintMat('#f1f0ec', 0.35, 0.05);
  cb.box(mosaicM(), FW, a, b, 0, 0.02, g - 0.25, g + CAN);
  cb.box(marble, FW, a, a + 0.22, 0, 0.05, g - 0.25, g + CAN); cb.box(marble, FW, b - 0.18, b, 0, 0.05, g - 0.25, g + CAN);   // marble pilasters
  // the canopy slab over the ground floor, the cornice at the top
  const cream = paintMat('#f1ece2', 0.85, 0);
  cb.box(cream, FW, a, b, 0, 0.58, g + CAN, g + CAN + 0.24); cb.solid(FW, a, b, 0, 0.58, g + CAN, g + CAN + 0.24);
  cb.box(cream, FW, a, b, -0.02, 0.14, g + TOP - 0.18, g + TOP);
  cb.geo(tileMat('#a88a73'), hipRoof(L8 - L7 - 0.4, 6.4, 1.6, 0), FW, (a + b) / 2, -3.5, g + TOP);
  // ground floor, south -> north: roller-shuttered window, the dark door nº 23, the barred window (white marble frames)
  const rs = w(41.75), ds = w(40.2), bs = w(38.75);
  surround(cb, marble, FW, rs - 0.48, rs + 0.48, g + 1.0, g + 2.22, 0.1, 0.05, true);
  cb.box(paintMat('#efede8', 0.6, 0.05), FW, rs - 0.48, rs + 0.48, 0, 0.025, g + 1.1, g + 2.22);
  for (let y = g + 1.15; y < g + 2.2; y += 0.045) cb.box(paintMat('#dcdad3', 0.6, 0.05), FW, rs - 0.48, rs + 0.48, 0.025, 0.03, y, y + 0.008);
  cb.box(glass, FW, rs - 0.44, rs + 0.44, 0.004, 0.01, g + 1.0, g + 1.1);
  door(cb, FW, ds, g, 1.0, 2.32, { kind: 'panels', leaf: '#2a1f1a', surround: marble, sw: 0.11, depth: 0.08 });
  cb.box(paintMat('#c8a25a', 0.3, 0.8), FW, ds + 0.36, ds + 0.39, 0.06, 0.09, g + 0.95, g + 1.35);       // brass handle
  surround(cb, marble, FW, bs - 0.42, bs + 0.42, g + 1.0, g + 2.3, 0.1, 0.05, true);
  casement(cb, FW, bs, g + 1.0, 0.84, 1.3, '#4a3428', 2, glass);
  cb.plane(curtainM(), FW, bs, 0.015, g + 1.65, 0.78, 1.24);
  const wbar = paintMat('#f3f3f0', 0.5, 0.3);
  grille(cb, wbar, FW, bs - 0.38, bs + 0.38, g + 1.03, g + 2.27, 0.07, 4, 0);
  for (const y of [1.3, 1.95]) for (const e of [-1, 1]) tube(cb, wbar, FW, [[bs + e * 0.1, 0.08, g + y - 0.12], [bs + e * 0.17, 0.08, g + y], [bs + e * 0.1, 0.08, g + y + 0.12]], 0.012, 6);
  // the upper floor: three stepped grille windows (the stair behind), terracotta planter boxes at both ends
  const grilleWin = (s: number, y: number, ww: number, h: number, shutter: boolean) => {
    cb.box(paintMat('#f4efe6', 0.8, 0), FW, s - ww / 2 - 0.12, s + ww / 2 + 0.12, 0, 0.04, y - 0.12, y + h + 0.12);
    cb.box(shutter ? paintMat('#8f8f8b', 0.6, 0.1) : paintMat('#3a3c3d', 0.9, 0), FW, s - ww / 2, s + ww / 2, 0, 0.045, y, y + h);
    const bars = paintMat('#f7f6f2', 0.5, 0.2), n = Math.round(ww / 0.13);
    for (let i = 0; i <= n; i++) { const ss = s - ww / 2 + (ww * i) / n; cb.box(bars, FW, ss - 0.017, ss + 0.017, 0.045, 0.08, y, y + h); }
    cb.box(bars, FW, s - ww / 2, s + ww / 2, 0.045, 0.085, y, y + 0.04); cb.box(bars, FW, s - ww / 2, s + ww / 2, 0.045, 0.085, y + h - 0.04, y + h);
  };
  grilleWin(w(41.55), g + 3.72, 0.9, 0.55, false);
  grilleWin(w(40.15), g + 4.02, 1.05, 0.62, false);
  grilleWin(w(38.75), g + 4.38, 1.3, 0.72, true);
  const terra = paintMat('#d98a74', 0.8, 0);
  for (const s of [w(42.35), w(38.15)]) {
    cb.box(terra, FW, s - 0.4, s + 0.4, 0, 0.5, g + 3.62, g + 4.22);
    cb.box(paintMat('#c47662', 0.8, 0), FW, s - 0.4, s + 0.4, 0.46, 0.52, g + 3.62, g + 4.22);
    for (const e of [-0.15, 0.15]) cb.box(paintMat('#2a2b2b', 0.6, 0.3), FW, s + e - 0.012, s + e + 0.012, 0.52, 0.55, g + 4.0, g + 4.12);   // the drain spouts
  }
}

// ================================================================ 282945828 (nº 21): pale pink, blue-grey stone
function n21(cb: CB, X: Ctx, glass: THREE.Material) {
  const { FW, w, R, gF } = X;
  const g = gF(L8, L9), EAVE = 7.1;
  const ring = R([[42.6, 18.9], [42.8, 14.9], [43.0, 8.2], [48.7, 8.3], [48.6, 15.7], [47.9, 15.8], [47.9, 19.0]]);
  const g0 = Math.min(cb.base(ring), g);
  const pink = plasterMat('#f4d9d0'), stone = paintMat('#aeb9bb', 0.7, 0.05);
  cb.mass(pink, ring, g0 - 0.5, g + EAVE);
  const a = w(L9), b = w(L8);
  cb.box(paintMat('#bfc3c2', 0.6, 0.05), FW, a, b, 0, 0.04, g - 0.25, g + 0.88);                          // stone dado
  cb.box(stone, FW, a, b, 0, 0.07, g + 3.42, g + 3.56);                                                  // string course
  cb.box(stone, FW, a, a + 0.38, 0, 0.07, g + 0.88, g + EAVE - 0.3);                                     // pilaster at nº 19
  cb.box(stone, FW, a - 0.02, b, 0, 0.12, g + EAVE - 0.32, g + EAVE - 0.14); cb.box(stone, FW, a - 0.02, b, 0, 0.22, g + EAVE - 0.14, g + EAVE);
  // the arched door (north) and the tall arched window, blue-grey frames with segmental heads
  const ds = w(43.9), wsx = w(46.6);
  const archOpen = (s: number, y0: number, ww: number, h: number) => {
    cb.box(stone, FW, s - ww / 2 - 0.16, s - ww / 2, 0, 0.05, y0, y0 + h);
    cb.box(stone, FW, s + ww / 2, s + ww / 2 + 0.16, 0, 0.05, y0, y0 + h);
    segArch(cb, stone, FW, s - ww / 2, s + ww / 2, g + 0 + (y0 - g) + h, 0.26, 0.16, 0.05);
    segFill(cb, paintMat('#1c1d1e', 0.9, 0), FW, s - ww / 2, s + ww / 2, y0 + h, 0.26, 0.004);
  };
  archOpen(ds, g, 0.92, 2.35);
  door(cb, FW, ds, g, 0.92, 2.35, { kind: 'double-panels', leaf: '#4b2a1d', surround: stone, sw: 0.0001, depth: 0.05, threshold: paintMat('#cfcfcb', 0.8, 0) });
  segFill(cb, paintMat('#4b2a1d', 0.6, 0.05), FW, ds - 0.46, ds + 0.46, g + 2.35, 0.26, 0.01);
  for (const e of [-1, 1]) cb.box(glassMat('#3b4248'), FW, ds + e * 0.23 - 0.08, ds + e * 0.23 + 0.08, 0.06, 0.065, g + 1.35, g + 2.05);
  archOpen(wsx, g + 0.72, 1.0, 1.9);
  casement(cb, FW, wsx, g + 0.72, 1.0, 1.9, '#5a3826', 2, glass);
  segFill(cb, glassMat('#3b4248'), FW, wsx - 0.5, wsx + 0.5, g + 2.62, 0.26, 0.008);
  cb.box(paintMat('#5a3826', 0.6, 0.05), FW, wsx - 0.5, wsx + 0.5, 0.008, 0.06, g + 2.56, g + 2.64);
  louvres(cb, FW, wsx - 0.44, wsx + 0.44, g + 0.8, g + 2.5, '#f2f1ed', 0.005);                              // white inner shutters
  // upstairs: white casements (two leaves, three panes) in blue-grey frames over each opening
  for (const s of [ds, wsx]) {
    surround(cb, stone, FW, s - 0.48, s + 0.48, g + 4.15, g + 5.75, 0.15, 0.05, true);
    casement(cb, FW, s, g + 4.15, 0.96, 1.6, '#f3f3ef', 3, glass);
    cb.plane(curtainM(), FW, s, 0.006, g + 4.95, 0.9, 1.5);
  }
  cb.geo(tileMat('#b07a5c'), hipRoof(L9 - L8 - 0.6, 7.0, 2.5, 0.3), FW, (a + b) / 2, -3.5, g + EAVE);
  eaveTiles(cb, FW, a, b, 0.32, g + EAVE, '#b07a5c');
}

// ================================================================ 282945827 (nº 19): the Combatentes corner, stucco
function n19(cb: CB, X: Ctx, white: THREE.Material, glass: THREE.Material) {
  const { F, FW, w, R, gF } = X;
  const g = gF(L9, L10), CO = 3.4, TOP = 4.45;
  const ring = R([[48.6, 15.7], [48.7, 8.3], [53.0, 8.4], [52.9, 15.8]]);
  const g0 = Math.min(cb.base(ring), g);
  cb.mass(white, ring, g0 - 0.5, g + TOP);
  const a = w(L10), b = w(L9), band = paintMat('#eeeeea', 0.8, 0), grey = paintMat('#c9d2d3', 0.7, 0.05);
  // the south front (Combatentes, no photo of it): frame from its west end (party with 282945817) to the corner
  const FS = Fr.on(F.W(52.9, 15.8), F.W(53.0, 8.4));
  const gS = Math.min(cb.ground(FS.W(0.5, 0.6)), cb.ground(FS.W(3.7, 0.6)), cb.ground(FS.W(7.0, 0.6)));
  // the entablature on both fronts: cornice, frieze, top cornice (run out past the corner only)
  for (const [Fx, s0, s1, x0, x1, gx] of [[FW, a, b, 1, 0, g], [FS, 0, 7.4, 0, 1, gS]] as [Fr, number, number, number, number, number][]) {
    cb.box(band, Fx, s0 - 0.12 * x0, s1 + 0.12 * x1, 0, 0.1, g + CO - 0.12, g + CO);
    cb.box(band, Fx, s0 - 0.2 * x0, s1 + 0.2 * x1, 0, 0.2, g + CO, g + CO + 0.14);
    cb.box(band, Fx, s0 - 0.14 * x0, s1 + 0.14 * x1, 0, 0.12, g + TOP - 0.22, g + TOP - 0.1);
    cb.box(band, Fx, s0 - 0.22 * x0, s1 + 0.22 * x1, 0, 0.22, g + TOP - 0.1, g + TOP + 0.04);
    cb.box(paintMat('#e6e6e2', 0.85, 0), Fx, s0, s1, 0, 0.03, gx - 0.25, g + 0.4);
  }
  cb.box(band, FW, a, a + 0.32, 0, 0.06, g + 0.4, g + CO - 0.12);                                         // corner pilaster strip
  cb.box(grey, FW, b - 0.36, b, 0, 0.08, g - 0.25, g + TOP);                                              // blue-grey pilaster at nº 21
  // the ochre scrollwork in the frieze over the door, small ochre ornaments at the pilaster head
  const ds = w(50.0), wsx = w(51.95);
  cb.plane(new THREE.MeshStandardMaterial({ map: ornamentTex(), transparent: true, alphaTest: 0.35, roughness: 0.8 }), FW, ds - 0.2, 0.012, g + CO + 0.48, 1.7, 0.53);
  cb.plane(new THREE.MeshStandardMaterial({ map: ornamentTex(), transparent: true, alphaTest: 0.35, roughness: 0.8 }), FW, b - 0.18, 0.09, g + CO + 0.45, 0.32, 0.4);
  // the arched door: dark leaves with lattice panels under a dark fanlight, white moulded arch, a stucco drop over it
  const archMould = (s: number, y0: number, ww: number, h: number) => {
    cb.box(band, FW, s - ww / 2 - 0.2, s - ww / 2, 0, 0.06, y0, y0 + h);
    cb.box(band, FW, s + ww / 2, s + ww / 2 + 0.2, 0, 0.06, y0, y0 + h);
    segArch(cb, band, FW, s - ww / 2, s + ww / 2, y0 + h, 0.3, 0.2, 0.07);
  };
  archMould(ds, g, 0.95, 2.4);
  door(cb, FW, ds, g, 0.95, 2.4, { kind: 'double-panels', leaf: '#2b241f', surround: band, sw: 0.0001, depth: 0.05, threshold: paintMat('#d0d0cc', 0.8, 0) });
  segFill(cb, paintMat('#2b241f', 0.6, 0.05), FW, ds - 0.475, ds + 0.475, g + 2.4, 0.3, 0.01);
  for (const e of [-1, 1]) cb.plane(latticeM(), FW, ds + e * 0.22, 0.06, g + 1.55, 0.3, 0.85);
  cb.plane(new THREE.MeshStandardMaterial({ map: smallOrnTex(), transparent: true, alphaTest: 0.35, roughness: 0.8 }), FW, ds - 0.85, 0.04, g + 2.85, 0.32, 0.48);
  // the window: dark green louvred shutters under a two-pane ochre fanlight, white moulded arch
  archMould(wsx, g + 0.62, 1.3, 1.95);
  louvres(cb, FW, wsx - 0.65, wsx + 0.65, g + 0.62, g + 2.27, '#2d3a2e', 0.005);
  cb.box(paintMat('#2d3a2e', 0.6, 0.05), FW, wsx - 0.65, wsx + 0.65, 0.005, 0.06, g + 2.27, g + 2.35);
  segFill(cb, new THREE.MeshStandardMaterial({ color: '#d7b77a', roughness: 0.3, metalness: 0.2, emissive: '#3a2a10', emissiveIntensity: 0.2 }), FW, wsx - 0.65, wsx + 0.65, g + 2.57, 0.3, 0.01);
  cb.box(paintMat('#2d3a2e', 0.6, 0.05), FW, wsx - 0.65, wsx + 0.65, 0.01, 0.05, g + 2.35, g + 2.57);
  cb.box(paintMat('#2d3a2e', 0.6, 0.05), FW, wsx - 0.025, wsx + 0.025, 0.01, 0.05, g + 2.35, g + 2.85);
  void glass;
  // tiled hip roof behind the entablature
  cb.geo(tileMat('#a5806a'), hipRoof(L10 - L9 - 0.3, 7.2, 1.35, 0), FW, (a + b) / 2, -3.75, g + TOP);
}

const mod: RefModule = {
  name: 'c1-sousamartins-2',
  ids: [282945836, 282945835, 282945834, 282945833, 282945832, 282945831, 282945830, 282945829, 282945828, 282945827, 287889310],
  build,
};
export default mod;
