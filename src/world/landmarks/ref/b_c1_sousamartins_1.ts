// Rua Dr. Sousa Martins, the east side from Rua General Humberto Delgado to Rua dos Combatentes da Grande Guerra
// (the block west of Rua 1º de Maio), every front rebuilt from Diogo's Street View photos (2018-08 / 2019-08) on one
// LiDAR wall line (all the align.json party corners sit on it within 0.2 m), north to south:
//  - 282277569 (+ the slices 287866163, 287889309): the corner house, Sousa Martins nº 34 / Humberto Delgado nº 29.
//    White, two storeys and a terracotta mansard with three dormers (white, cream surrounds, brown roller shutters,
//    little hip roofs with flared corners); cream limestone quoins, plinth and string course, a stepped white cornice;
//    French windows with brown roller shutters on bellied iron balconies (red flowers tied on); ground floor: two
//    windows with venetian blinds and green film, the iron-grilled glazed double door; an air-con box. The Humberto
//    Delgado front: three balconies, the green glazed door and the carved wooden double door nº 29.
//  - 282277570 (nº 36): one storey under a high parapet with a moulded band, grey-veined marble dado, a wide window
//    with a cream venetian blind and an aluminium door, both in marble frames; on the terrace a rooftop room with
//    striped awnings, its stair and a railing on top.
//  - 282277571 (nº 34): one storey, old tiled roof with a scalloped eave, grey dado and broad grey surrounds, white
//    louvred shutters in a brown frame, a brown double door.
//  - 282277573 (nº 32): one storey with a frieze over a moulded band, red tiles hipped at the north end, beige stone
//    dado and surrounds, aluminium door behind an iron grille, window with its roller shutter down.
//  - 282277575 (nº 30, Pousada da Juventude): two storeys, white with slate-green corner pilasters, string band,
//    coping and plinth; wide many-paned casements (side lights) in shallow frames, the brown double door.
//  - 282277576 (nº 28): one storey, moulded band and a parapet with two open balustrade panels, orange-brown glazed
//    double door and dark louvred shutters in grey surrounds.
//  - 282277578 (nº 26): one storey, old tiled roof, weathered limestone surrounds, dark double door, lattice window.
//  - 282277580: the beige two-storey corner on Combatentes: granite ashlar plinth, banded window frames with white
//    roller shutters, a concrete slab cornice and an open parapet.
// Faces not in any photo get plain walls and roofs, nothing invented on them.
import * as THREE from 'three';
import { CB, Fr, type P, ccw, door, front, glassMat, hipRoof, paintMat, plasterMat, shade, textTex, tileMat } from './kit';
import type { RefModule } from './index';

// ---------------------------------------------------------------- the street line and the party lines
const A: P = [-25.9, 116.1];          // the Humberto Delgado corner
const B: P = [-11.7, 167.7];          // the Combatentes corner
const LEN = Math.hypot(B[0] - A[0], B[1] - A[1]);
const S1 = 11.38, S2 = 16.03, S3 = 21.32, S4 = 26.61, S5 = 37.5, S6 = 42.79, S7 = 48.64, S8 = LEN;   // 53.52
const NLEN = 13.4;                     // the corner house's Humberto Delgado front

// ---------------------------------------------------------------- shared helpers
const rng = (seed: number) => () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const lazy = <T>(f: () => T) => { let v: T | null = null; return () => (v ??= f()); };
type V3 = [number, number, number];      // [s, o, y] in a frame

/** Geometry from quads given in frame coordinates [s, o, y], both windings (so no face is lost to culling). */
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
/** A tube through frame points [s, o, y]. */
function tube(cb: CB, m: THREE.Material, F: Fr, pts: V3[], r: number, seg = 8) {
  const c = new THREE.CatmullRomCurve3(pts.map(([s, o, y]) => new THREE.Vector3(s, y, o)));
  cb.geo(m, new THREE.TubeGeometry(c, seg, r, 4, false), F, 0, 0, 0);
}
/** Truncated pyramid (mansard / hip skirt) over the rect s0..s1 x o1..o0 (o0 = the front, o1 behind), insets per side. */
function frustum(s0: number, s1: number, o0: number, o1: number, y0: number, y1: number, iN: number, iS: number, iF: number, iB: number): THREE.BufferGeometry {
  const b: V3[] = [[s0, o0, y0], [s1, o0, y0], [s1, o1, y0], [s0, o1, y0]];
  const t: V3[] = [[s0 + iN, o0 - iF, y1], [s1 - iS, o0 - iF, y1], [s1 - iS, o1 + iB, y1], [s0 + iN, o1 + iB, y1]];
  return quads([[b[0], b[1], t[1], t[0]], [b[1], b[2], t[2], t[1]], [b[2], b[3], t[3], t[2]], [b[3], b[0], t[0], t[3]], [t[0], t[1], t[2], t[3]]]);
}
/** Duo-pitch tiled roof between s0 and s1: front eave at (oF, yE), ridge at (oR, yR), back eave at (oB, yB). */
function duoRoof(s0: number, s1: number, oF: number, yE: number, oR: number, yR: number, oB: number, yB: number): THREE.BufferGeometry {
  return quads([[[s0, oF, yE], [s1, oF, yE], [s1, oR, yR], [s0, oR, yR]], [[s0, oR, yR], [s1, oR, yR], [s1, oB, yB], [s0, oB, yB]]]);
}
/** The gable-end triangles under a duo roof (walls up to it). */
function gableEnds(s0: number, s1: number, oF: number, yE: number, oR: number, yR: number, oB: number, yB: number): THREE.BufferGeometry {
  return quads([[[s0, oF, yE], [s0, oR, yR], [s0, oB, yB]], [[s1, oF, yE], [s1, oR, yR], [s1, oB, yB]]]);
}
/** Scalloped eave: a row of round tile ends (cut along o) along s0..s1 at (o, y), with the mortar bed under. */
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
/** Two louvred shutter leaves filling an opening (on the wall face, o0 .. o0 + 0.04). */
function louvres(cb: CB, F: Fr, s0: number, s1: number, y0: number, y1: number, col: string, o0 = 0.01) {
  const fr = paintMat(col, 0.6, 0.05), sl = paintMat(shade(col, 0.82), 0.6, 0.05);
  const mid = (s0 + s1) / 2, st = 0.05;
  for (const [a, b] of [[s0, mid - 0.005], [mid + 0.005, s1]]) {
    cb.box(fr, F, a, a + st, o0, o0 + 0.04, y0, y1); cb.box(fr, F, b - st, b, o0, o0 + 0.04, y0, y1);
    cb.box(fr, F, a, b, o0, o0 + 0.04, y0, y0 + st); cb.box(fr, F, a, b, o0, o0 + 0.04, y1 - st, y1);
    cb.box(sl, F, a + st, b - st, o0, o0 + 0.012, y0 + st, y1 - st);
    for (let y = y0 + st + 0.03; y < y1 - st - 0.01; y += 0.065) cb.box(fr, F, a + st, b - st, o0 + 0.012, o0 + 0.03, y, y + 0.03);
  }
}
/** Vertical iron bars (a grille) over s0..s1, y0..y1 at o. */
function grille(cb: CB, F: Fr, s0: number, s1: number, y0: number, y1: number, o: number, n: number, rails = 2) {
  const m = paintMat('#232425', 0.5, 0.5);
  for (let i = 0; i <= n; i++) { const s = s0 + ((s1 - s0) * i) / n; cb.box(m, F, s - 0.012, s + 0.012, o, o + 0.024, y0, y1); }
  for (let j = 0; j < rails; j++) { const y = y0 + ((y1 - y0) * (j + 0.5)) / rails; cb.box(m, F, s0, s1, o, o + 0.024, y - 0.012, y + 0.012); }
  cb.box(m, F, s0, s1, o, o + 0.024, y0, y0 + 0.025); cb.box(m, F, s0, s1, o, o + 0.024, y1 - 0.025, y1);
}
/** A simple surround (two jambs and a head, optional sill) proud of the wall. */
function surround(cb: CB, m: THREE.Material, F: Fr, s0: number, s1: number, y0: number, y1: number, w: number, p = 0.05, sill = true) {
  cb.box(m, F, s0 - w, s0, 0, p, sill ? y0 - w : y0, y1 + w);
  cb.box(m, F, s1, s1 + w, 0, p, sill ? y0 - w : y0, y1 + w);
  cb.box(m, F, s0 - w, s1 + w, 0, p, y1, y1 + w);
  if (sill) cb.box(m, F, s0 - w, s1 + w, 0, p + 0.03, y0 - w, y0);
}
let fanM: THREE.Material | null = null;
/** A split air-con unit on the wall (y = bottom). */
function aircon(cb: CB, F: Fr, s: number, y: number, w = 0.8, h = 0.55) {
  cb.box(paintMat('#efefec', 0.5, 0.1), F, s - w / 2, s + w / 2, 0.04, 0.32, y, y + h);
  fanM ??= new THREE.MeshStandardMaterial({ roughness: 0.6, map: textTex(128, 128, (x) => {
    x.fillStyle = '#e9e9e6'; x.fillRect(0, 0, 128, 128); x.fillStyle = '#3a3c3d'; x.beginPath(); x.arc(64, 64, 56, 0, Math.PI * 2); x.fill();
    x.strokeStyle = '#9a9c9b'; x.lineWidth = 3; for (let r = 12; r < 56; r += 8) { x.beginPath(); x.arc(64, 64, r, 0, Math.PI * 2); x.stroke(); }
  }) });
  cb.plane(fanM, F, s - w * 0.14, 0.325, y + h / 2, h * 0.82, h * 0.82);
  for (const e of [-1, 1]) cb.box(paintMat('#8d8f8e', 0.5, 0.5), F, s + e * w * 0.35 - 0.02, s + e * w * 0.35 + 0.02, 0, 0.34, y - 0.04, y);
}

// ---------------------------------------------------------------- textures
const pic = (t: THREE.Texture, glow = 0.08) => new THREE.MeshStandardMaterial({ map: t, roughness: 0.8, metalness: 0, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: glow });
const marbleM = lazy(() => {
  const t = textTex(256, 512, (x) => {
    // 2 x 4 slabs (0.7 m square at the 1.4 m UV tile), each its own cloud and veins
    const r = rng(41);
    for (let j = 0; j < 4; j++) for (let i = 0; i < 2; i++) {
      const X = i * 128, Y = j * 128, b = 196 + r() * 26;
      x.fillStyle = `rgb(${b},${b + 4},${b + 8})`; x.fillRect(X, Y, 128, 128);
      x.save(); x.beginPath(); x.rect(X, Y, 128, 128); x.clip();
      for (let k = 0; k < 6; k++) { const g = 150 + r() * 70; x.fillStyle = `rgba(${g},${g + 4},${g + 8},0.3)`; x.beginPath(); x.ellipse(X + r() * 128, Y + r() * 128, 15 + r() * 40, 20 + r() * 50, r() * 3, 0, Math.PI * 2); x.fill(); }
      for (let k = 0; k < 5; k++) {
        const dark = r() < 0.5; x.strokeStyle = dark ? `rgba(95,100,104,${0.3 + r() * 0.3})` : `rgba(240,242,244,${0.5 + r() * 0.4})`; x.lineWidth = 0.8 + r() * 2;
        const x0 = X + r() * 128; x.beginPath(); x.moveTo(x0, Y); x.bezierCurveTo(x0 + 40 - r() * 80, Y + 40, x0 - 40 + r() * 80, Y + 90, x0 + 50 - r() * 100, Y + 128); x.stroke();
      }
      x.restore();
    }
    x.fillStyle = 'rgba(80,84,86,0.85)';
    for (let k = 0; k <= 2; k++) x.fillRect(k * 128 - 1, 0, 2, 512);
    for (let k = 0; k <= 4; k++) x.fillRect(0, k * 128 - 1, 256, 2);
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return new THREE.MeshStandardMaterial({ map: t, roughness: 0.3, metalness: 0.05 });
});
const ashlarM = lazy(() => {
  // 1.2 x 0.9 m tile of granite blocks 0.6 x 0.45, running bond (the beige corner house's plinth)
  const t = textTex(512, 384, (x) => {
    const r = rng(7); x.fillStyle = '#c3c0b7'; x.fillRect(0, 0, 512, 384);
    for (let k = 0; k < 6000; k++) { const v = 150 + r() * 90; x.fillStyle = `rgba(${v},${v - 2},${v - 8},0.5)`; x.fillRect(r() * 512, r() * 384, 1 + r() * 2, 1 + r() * 2); }
    x.fillStyle = 'rgba(120,116,108,0.9)';
    for (let j = 0; j <= 2; j++) x.fillRect(0, j * 192 - 2, 512, 4);
    for (let j = 0; j < 2; j++) for (let i = 0; i <= 2; i++) x.fillRect(i * 256 + (j % 2) * 128 - 2, j * 192, 4, 192);
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return new THREE.MeshStandardMaterial({ map: t, roughness: 0.85, metalness: 0 });
});
const blindTex = lazy(() => textTex(256, 256, (x) => {
  for (let j = 0; j < 256; j += 8) { x.fillStyle = '#e6dfc6'; x.fillRect(0, j, 256, 8); x.fillStyle = '#c9c1a6'; x.fillRect(0, j + 6, 256, 2); }
  x.fillStyle = 'rgba(255,255,255,0.12)'; x.fillRect(0, 0, 256, 256);
}));
const greenBlindTex = lazy(() => textTex(256, 256, (x) => {
  for (let j = 0; j < 256; j += 8) { x.fillStyle = '#e8e4d6'; x.fillRect(0, j, 256, 8); x.fillStyle = '#cbc6b5'; x.fillRect(0, j + 6, 256, 2); }
  x.fillStyle = '#3fae5a'; x.fillRect(0, 128, 256, 128);                                     // the green film on the lower half
  x.fillStyle = 'rgba(255,255,255,0.1)'; x.fillRect(0, 128, 256, 10);
}));
const laceTex = lazy(() => textTex(128, 256, (x) => {
  x.fillStyle = '#e9e6de'; x.fillRect(0, 0, 128, 256);
  x.strokeStyle = 'rgba(170,165,150,0.7)'; x.lineWidth = 2;
  for (let j = 0; j < 256; j += 16) for (let i = 0; i < 128; i += 16) { x.beginPath(); x.arc(i + 8, j + 8, 5, 0, Math.PI * 2); x.stroke(); }
}));
const latticeTex = lazy(() => textTex(128, 160, (x) => {
  x.fillStyle = '#d7d4cb'; x.fillRect(0, 0, 128, 160);
  x.strokeStyle = 'rgba(120,112,100,0.8)'; x.lineWidth = 3;
  for (let k = -160; k < 288; k += 18) { x.beginPath(); x.moveTo(k, 0); x.lineTo(k + 160, 160); x.stroke(); x.beginPath(); x.moveTo(k + 160, 0); x.lineTo(k, 160); x.stroke(); }
}));
const curtainTex = lazy(() => textTex(128, 128, (x) => {
  const g = x.createLinearGradient(0, 0, 128, 0); g.addColorStop(0, '#d9d5cc'); g.addColorStop(0.5, '#f1eee8'); g.addColorStop(1, '#d9d5cc');
  x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 128; i += 10) { x.fillStyle = 'rgba(150,145,135,0.25)'; x.fillRect(i, 0, 3, 128); }
}));
const reedTex = lazy(() => textTex(256, 128, (x) => {
  const r = rng(23); x.fillStyle = '#8c7350'; x.fillRect(0, 0, 256, 128);
  for (let i = 0; i < 256; i += 4) { const v = 120 + r() * 60; x.fillStyle = `rgb(${v + 20},${v},${v - 40})`; x.fillRect(i, 0, 3, 128); }
  x.fillStyle = 'rgba(60,45,30,0.6)'; x.fillRect(0, 30, 256, 3); x.fillRect(0, 96, 256, 3);
}));
const reedM = lazy(() => new THREE.MeshStandardMaterial({ map: reedTex(), roughness: 0.9, side: THREE.DoubleSide }));
const awningTex = lazy(() => { const t = textTex(256, 64, (x) => {
  for (let i = 0; i < 256; i += 32) { x.fillStyle = '#f2d36a'; x.fillRect(i, 0, 16, 64); x.fillStyle = '#f4f1e6'; x.fillRect(i + 16, 0, 16, 64); }
}); t.wrapS = THREE.RepeatWrapping; return t; });

// ---------------------------------------------------------------- the build
function build(cb: CB) {
  const F0 = Fr.on(A, B);
  const { F } = front(A, B, [F0.W(0, 0), F0.W(LEN, 0), F0.W(LEN, -9), F0.W(0, -9)]);   // s north -> south, o > 0 = the street (west)
  const R = (pts: [number, number][]): P[] => ccw(pts.map(([s, o]) => F.W(s, o)));
  const gF = (s0: number, s1: number) => Math.min(cb.ground(F.W(s0 + 0.3, 0.6)), cb.ground(F.W((s0 + s1) / 2, 0.6)), cb.ground(F.W(s1 - 0.3, 0.6)));

  const white = plasterMat('#f5f4f0'), flat = paintMat('#cfcac0', 0.95, 0);
  const glass = glassMat('#2b3339');
  cb.b.setUV(marbleM(), 1.4); cb.b.setUV(ashlarM(), 1.2);

  corner(cb, F, R, gF, white, flat, glass);
  n36(cb, F, R, gF, white, flat, glass);
  n34(cb, F, R, gF, white);
  n32(cb, F, R, gF, white, glass);
  n30(cb, F, R, gF, white, flat, glass);
  n28(cb, F, R, gF, white, flat, glass);
  n26(cb, F, R, gF, white);
  n24(cb, F, R, gF, flat, glass);
}
type RFn = (pts: [number, number][]) => P[];
type GFn = (s0: number, s1: number) => number;

// ================================================================ 282277569: the corner house with the mansard
function corner(cb: CB, F: Fr, R: RFn, gF: GFn, white: THREE.Material, flat: THREE.Material, glass: THREE.Material) {
  const g = gF(0, S1), EAVE = 6.35, CT = 6.95, MT = 9.25, RIDGE = 10.9;
  const ring = R([[0, 0], [S1, 0], [S1, -8.8], [9.0, -8.8], [9.0, -13.3], [0, -13.4]]);
  const g0 = Math.min(cb.base(ring), g);
  const cream = paintMat('#e9dfcb', 0.75, 0), creamS = plasterMat('#ebe2cf');
  const brownRoll = paintMat('#5d4636', 0.6, 0.05), frameB = paintMat('#5a4434', 0.55, 0.05);
  cb.mass(white, ring, g0 - 0.5, g + CT);

  // ---- the Humberto Delgado front: its own frame, s from the east end (party with 282320643) to the corner
  const E: P = F.W(0, -NLEN);
  const FN = Fr.on(E, F.W(0, 0));
  const gN = Math.min(cb.ground(FN.W(0.5, 0.6)), cb.ground(FN.W(NLEN / 2, 0.6)), cb.ground(FN.W(NLEN - 0.5, 0.6)));
  const tN = (t: number) => NLEN - t;     // distance from the corner -> s on FN

  // ---- dressings on both fronts: plinth, string course, the stepped cornice, quoins
  // (the cornice runs out past the corner only; at the party walls it stops on the line)
  const dress = (Fx: Fr, s0: number, s1: number, gx: number, x0: number, x1: number) => {
    cb.box(creamS, Fx, s0, s1, 0, 0.05, gx - 0.3, g + 0.55);
    cb.box(cream, Fx, s0, s1, 0, 0.07, g + 3.38, g + 3.52);
    const steps: [number, number, number][] = [[EAVE, EAVE + 0.12, 0.05], [EAVE + 0.12, EAVE + 0.22, 0.1], [EAVE + 0.22, EAVE + 0.32, 0.15], [EAVE + 0.32, EAVE + 0.42, 0.21], [EAVE + 0.42, EAVE + 0.52, 0.27], [EAVE + 0.52, CT, 0.34]];
    for (const [y0, y1, p] of steps) cb.box(white, Fx, s0 - p * x0, s1 + p * x1, 0, p, g + y0, g + y1);
    for (let y = EAVE + 0.12; y < CT; y += 0.1) { const p = 0.012 + (y - EAVE) * 0.62; cb.box(paintMat('#dcd8cf', 0.9, 0), Fx, s0 - p * x0, s1 + p * x1, 0, p, g + y - 0.006, g + y + 0.006); }
  };
  dress(F, 0, S1, g, 1, 0); dress(FN, 0, NLEN, gN, 0, 1);
  cb.box(creamS, F, 0, 0.4, 0, 0.07, g + 0.55, g + EAVE);                 // corner quoin (both faces)
  cb.box(creamS, FN, NLEN - 0.4, NLEN, 0, 0.07, g + 0.55, g + EAVE);
  cb.box(creamS, F, S1 - 0.38, S1, 0, 0.08, g - 0.3, g + EAVE);           // party pilaster with nº 36
  cb.box(creamS, FN, 0, 0.3, 0, 0.07, gN + 0.55, g + EAVE);

  // ---- the mansard: steep terracotta skirt round the main range, a low hip on top; the back wing flat
  const tile = tileMat('#cf6d45');
  cb.geo(tile, frustum(-0.32, S1, 0.32, -8.8, g + CT - 0.05, g + MT, 0.95, 0.95, 0.95, 0.9), F, 0, 0, 0);
  cb.geo(tile, hipRoof(9.8, 7.27, RIDGE - MT, 0), F, 5.53, -4.265, g + MT);
  cb.geo(tile, frustum(-0.32, 9.0, -8.8, -13.35, g + CT - 0.05, g + MT, 0.95, 0.9, 0, 0.9), F, 0, 0, 0);   // stops on 282320643's line
  cb.mass(flat, R([[0.63, -8.6], [8.1, -8.6], [8.1, -12.82], [0.63, -12.82]]), g + MT - 0.02, g + MT, false);

  // ---- Sousa Martins front: three bays
  const bays = [2.5, 6.15, 9.8];
  const slab = paintMat('#e6dcc7', 0.7, 0);
  bays.forEach((s, k) => {
    // French window: brown frame, roller shutter part-down, cream surround; the bellied balcony
    cb.win(F, s, g + 3.86, 1.05, 2.2, { frame: frameB, glass, cols: 2, rows: 1, ft: 0.06, surround: cream, sw: 0.13, sp: 0.05, reveal: paintMat('#2a2624', 0.9, 0), blind: brownRoll, blindFrac: [0.55, 0.42, 0.62][k] });
    cb.box(brownRoll, F, s - 0.6, s + 0.6, 0, 0.12, g + 6.06, g + 6.2);                          // roller box under the head
    belliedBalcony(cb, F, s, g + 3.82, 1.45, slab, 11 + k);
  });
  // ground floor: window | door | window
  for (const s of [bays[0], bays[2]]) {
    const w = 1.15, y0 = g + 1.0, y1 = g + 2.36;
    surround(cb, cream, F, s - w / 2, s + w / 2, y0, y1, 0.14, 0.05);
    cb.plane(pic(greenBlindTex(), 0.12), F, s, 0.012, (y0 + y1) / 2, w, y1 - y0);
    cb.win(F, s, y0, w, y1 - y0, { frame: paintMat('#dcdcd7', 0.4, 0.4), glass: new THREE.MeshStandardMaterial({ color: '#c3cdd2', transparent: true, opacity: 0.18, roughness: 0.05, metalness: 0.5, depthWrite: false }), cols: 1, rows: 1, ft: 0.05 });
  }
  door(cb, F, bays[1], g, 1.15, 2.55, { kind: 'double-glazed', leaf: '#2b2b2a', surround: cream, sw: 0.14, depth: 0.12 });
  grille(cb, F, bays[1] - 0.5, bays[1] + 0.5, g + 0.55, g + 2.45, 0.05, 8, 3);
  aircon(cb, F, 8.05, g + 3.55);

  // dormers in the mansard over the three bays
  for (const s of bays) dormer(cb, F, s, g + CT - 0.05, frameB, brownRoll, cream, white, glass, tile);

  // ---- Humberto Delgado front (photos from the corner eastward): balconied windows at 3.9, 8.9 and 12.2 m
  for (const t of [3.9, 8.9, 12.2]) {
    const s = tN(t);
    cb.win(FN, s, gN + 3.86 + (g - gN), 1.05, 2.2, { frame: frameB, glass, cols: 2, rows: 1, ft: 0.06, surround: cream, sw: 0.13, sp: 0.05, reveal: paintMat('#2a2624', 0.9, 0), blind: brownRoll, blindFrac: 0.6 });
    cb.box(brownRoll, FN, s - 0.6, s + 0.6, 0, 0.12, g + 6.06, g + 6.2);
    belliedBalcony(cb, FN, s, g + 3.82, t === 8.9 ? 1.7 : 1.45, slab, 31 + t);
  }
  // the green glazed double door behind its grille, and the carved wooden double door nº 29 with a moulded lintel
  door(cb, FN, tN(6.4), gN, 1.05, 2.45, { kind: 'double-glazed', leaf: '#2f4a36', surround: cream, sw: 0.13, depth: 0.12 });
  grille(cb, FN, tN(6.4) - 0.45, tN(6.4) + 0.45, gN + 0.55, gN + 2.35, 0.05, 6, 3);
  door(cb, FN, tN(11.0), gN, 1.3, 2.6, { kind: 'double-panels', leaf: '#6a2f22', surround: cream, sw: 0.16, depth: 0.14 });
  for (const e of [-1, 1]) {                       // its glazed upper panels with the iron scroll behind
    const c = tN(11.0) + e * 0.32;
    cb.box(paintMat('#4f2219', 0.6, 0.05), FN, c - 0.2, c + 0.2, 0.05, 0.065, gN + 1.35, gN + 2.3);
    cb.box(glassMat('#30373c'), FN, c - 0.15, c + 0.15, 0.065, 0.07, gN + 1.42, gN + 2.22);
    grille(cb, FN, c - 0.15, c + 0.15, gN + 1.42, gN + 2.22, 0.07, 3, 2);
  }
  cb.box(cream, FN, tN(11.0) - 0.95, tN(11.0) + 0.95, 0, 0.2, gN + 2.76, gN + 2.88);
}

/** A bellied wrought-iron balcony (slab top at y): bars bowing out low down, flared sides, red flowers tied on. */
function belliedBalcony(cb: CB, F: Fr, s: number, y: number, w: number, slab: THREE.Material, seed: number) {
  const iron = paintMat('#1c1d1f', 0.5, 0.55), d = 0.36, H = 0.98;
  cb.box(slab, F, s - w / 2 - 0.08, s + w / 2 + 0.08, 0, d + 0.06, y - 0.13, y);
  cb.box(slab, F, s - w / 2 - 0.02, s + w / 2 + 0.02, 0, d, y - 0.2, y - 0.13);
  cb.solid(F, s - w / 2, s + w / 2, 0, d + 0.25, y - 0.13, y + H);
  const prof: [number, number][] = [[0.0, d - 0.02], [0.16, d + 0.2], [0.38, d + 0.22], [0.64, d + 0.08], [H - 0.04, d - 0.02]];   // [y, o]
  const n = Math.round(w / 0.115);
  for (let i = 0; i <= n; i++) { const sb = s - w / 2 + (w * i) / n; tube(cb, iron, F, prof.map(([yy, o]) => [sb, o, y + yy] as V3), 0.009); }
  for (const e of [-1, 1]) for (const o of [0.08, 0.2, 0.31]) {
    const se = s + e * (w / 2);
    tube(cb, iron, F, prof.map(([yy, oo]) => [se + e * (oo - d + 0.02) * 0.9, o, y + yy] as V3), 0.009);
  }
  // the cane screen tied behind the bars (front and sides)
  const reed = reedM();
  cb.plane(reed, F, s, d - 0.06, y + 0.5, w - 0.06, 0.88);
  for (const e of [-1, 1]) cb.plane(reed, F.sub(s + e * (w / 2 - 0.04), (d - 0.06) / 2, e > 0 ? 3 : 1), 0, 0, y + 0.5, d - 0.08, 0.88);
  // top rail (front and sides), the belly rail
  cb.box(iron, F, s - w / 2, s + w / 2, d - 0.045, d + 0.005, y + H - 0.04, y + H);
  for (const e of [-1, 1]) cb.box(iron, F, s + e * (w / 2) - 0.02, s + e * (w / 2) + 0.02, 0, d, y + H - 0.04, y + H);
  tube(cb, iron, F, [[s - w / 2 - 0.14, 0.2, y + 0.38], [s - w / 2 - 0.05, d + 0.12, y + 0.38], [s, d + 0.22, y + 0.38], [s + w / 2 + 0.05, d + 0.12, y + 0.38], [s + w / 2 + 0.14, 0.2, y + 0.38]], 0.012, 16);
  // red artificial flowers tied to the bars
  const r = rng(seed * 97 + 13), red = paintMat('#c8323a', 0.7, 0), leaf = paintMat('#3f6b35', 0.8, 0);
  for (let k = 0; k < 7; k++) {
    const sf = s - w / 2 + 0.1 + r() * (w - 0.2), yy = 0.2 + r() * 0.55;
    const o = yy < 0.3 ? d + 0.2 : yy < 0.6 ? d + 0.14 : d + 0.04;
    cb.geo(red, new THREE.IcosahedronGeometry(0.045, 0), F, sf, o + 0.02, y + yy);
    cb.geo(leaf, new THREE.IcosahedronGeometry(0.03, 0), F, sf + 0.05, o + 0.01, y + yy - 0.05);
  }
}

/** A mansard dormer: white front and cheeks, cream surround, a window with its brown roller shutter, a hip roof with
 *  flared corner tips. y = the mansard's foot. */
function dormer(cb: CB, F: Fr, s: number, y: number, frame: THREE.Material, roll: THREE.Material, cream: THREE.Material, white: THREE.Material, glass: THREE.Material, tile: THREE.Material) {
  const w = 1.8, h = 2.05, o0 = 0.2, dep = 1.6, top = y + h;
  cb.box(white, F, s - w / 2, s + w / 2, o0 - dep, o0, y, top);
  cb.win(F.sub(0, o0, 0), s, y + 0.4, 0.86, 1.2, { frame, glass, cols: 2, rows: 1, ft: 0.05, surround: cream, sw: 0.13, sp: 0.05, sill: cream, blind: roll, blindFrac: 0.85 });
  cb.box(white, F, s - w / 2 - 0.06, s + w / 2 + 0.06, o0 - 0.06, o0 + 0.1, top - 0.16, top);            // little cornice
  cb.box(white, F, s - w / 2 - 0.1, s + w / 2 + 0.1, o0 - 0.1, o0 + 0.14, top - 0.04, top + 0.02);
  cb.geo(tile, hipRoof(w + 0.1, dep, 0.78, 0.14), F, s, o0 - dep / 2, top);
  // the turned-up tile tips at the front corners of its roof
  const tip = tileMat('#cf6d45');
  for (const e of [-1, 1]) cb.geo(tip, quads([[[s + e * (w / 2 + 0.19), o0 + 0.2, top + 0.02], [s + e * (w / 2 - 0.15), o0 + 0.2, top + 0.12], [s + e * (w / 2 - 0.05), o0 - 0.05, top + 0.2]]]), F, 0, 0, 0);
  cb.box(white, F, s - 0.03, s + 0.03, o0 - dep / 2 - 0.03, o0 - dep / 2 + 0.03, top + 0.6, top + 0.95);   // finial
}

// ================================================================ 282277570 (nº 36): parapet, marble dado, rooftop room
function n36(cb: CB, F: Fr, R: RFn, gF: GFn, white: THREE.Material, flat: THREE.Material, glass: THREE.Material) {
  const s0 = S1, s1 = S2, g = gF(s0, s1), TER = 3.85, PAR = 4.28;
  const ring = R([[s0, 0], [s1, 0], [s1, -3.8], [s0, -3.8]]);
  const g0 = Math.min(cb.base(ring), g);
  cb.mass(white, ring, g0 - 0.5, g + TER);
  cb.mass(flat, R([[s0 + 0.05, -0.25], [s1 - 0.05, -0.25], [s1 - 0.05, -3.8], [s0 + 0.05, -3.8]]), g + TER - 0.02, g + TER + 0.01, false);
  // parapet with its moulded band and coping (the stained top), returns at the ends
  cb.box(white, F, s0, s1, -0.22, 0, g + TER, g + PAR);
  const band = paintMat('#eeede8', 0.8, 0);
  cb.box(band, F, s0, s1 - 0.05, 0, 0.06, g + 3.12, g + 3.22); cb.box(band, F, s0, s1 - 0.05, 0, 0.1, g + 3.22, g + 3.32);
  cb.box(paintMat('#dfdcd3', 0.9, 0), F, s0, s1, -0.24, 0.05, g + PAR, g + PAR + 0.06);
  // grey marble dado, the marble-framed window and door
  cb.box(marbleM(), F, s0, s1, 0, 0.03, g - 0.2, g + 0.86);
  const mf = marbleM();
  const w0 = 13.1, w1 = 14.76, y0 = g + 0.88, y1 = g + 2.42;
  cb.box(mf, F, w0 - 0.08, w1 + 0.08, 0, 0.05, y1, y1 + 0.08); cb.box(mf, F, w0 - 0.08, w0, 0, 0.05, y0, y1); cb.box(mf, F, w1, w1 + 0.08, 0, 0.05, y0, y1);
  cb.plane(pic(blindTex(), 0.1), F, (w0 + w1) / 2, 0.012, (y0 + y1) / 2, w1 - w0, y1 - y0);
  const alu = paintMat('#c9cbc8', 0.35, 0.5);
  cb.win(F, (w0 + w1) / 2, y0, w1 - w0, y1 - y0, { frame: alu, glass: new THREE.MeshStandardMaterial({ color: '#c3cdd2', transparent: true, opacity: 0.16, roughness: 0.05, metalness: 0.5, depthWrite: false }), cols: 1, rows: 1, ft: 0.05 });
  const d0 = 15.1, d1 = 15.85;
  cb.box(mf, F, d0 - 0.08, d0, 0, 0.06, g, g + 2.3); cb.box(mf, F, d1, d1 + 0.08, 0, 0.06, g, g + 2.3); cb.box(mf, F, d0 - 0.08, d1 + 0.08, 0, 0.06, g + 2.22, g + 2.3);
  cb.box(paintMat('#1b1c1d', 0.9, 0), F, d0, d1, 0, 0.004, g, g + 2.22);
  cb.box(alu, F, d0 + 0.01, d1 - 0.01, 0.004, 0.03, g, g + 2.2);
  cb.plane(pic(blindTex(), 0.1), F, (d0 + d1) / 2, 0.035, g + 1.51, d1 - d0 - 0.14, 1.22);
  cb.box(alu, F, d0 + 0.01, d1 - 0.01, 0.03, 0.04, g + 0.85, g + 0.9);
  cb.box(paintMat('#2b2b2b', 0.5, 0.4), F, d0 + 0.05, d0 + 0.13, 0.03, 0.05, g + 1.0, g + 1.12);   // the lock plate

  // the rooftop: a room set back on the terrace (LiDAR ~7 m over the back of the lot), its front with a window and a
  // door under striped awnings, the stair up to the top and a pipe railing round the roof
  const r0 = s0 + 0.2, r1 = s1 - 0.25, oR = -2.3, top = g + 6.85;
  cb.mass(white, R([[r0, oR], [r1, oR], [r1, -8.5], [r0, -8.5]]), g0 - 0.5, top);
  cb.mass(flat, R([[r0, oR], [r1, oR], [r1, -8.5], [r0, -8.5]]), top - 0.01, top + 0.01, false);
  const Fr2 = F.sub(0, oR, 0);
  cb.win(Fr2, 12.8, g + TER + 0.5, 1.2, 1.1, { frame: paintMat('#efefec', 0.5, 0.1), glass, cols: 2, rows: 1, ft: 0.05, blind: paintMat('#e8e6df', 0.6, 0.05), blindFrac: 0.7 });
  cb.box(paintMat('#efefec', 0.5, 0.1), Fr2, 12.4, 13.2, 0, 0.3, g + TER, g + TER + 0.42);                    // the air vent box under it
  for (let y = g + TER + 0.08; y < g + TER + 0.38; y += 0.06) cb.box(paintMat('#b9b9b5', 0.6, 0.1), Fr2, 12.45, 13.15, 0.3, 0.31, y, y + 0.02);
  louvres(cb, Fr2, 14.9, 15.55, g + TER, g + TER + 2.0, '#c9cbc8');
  const aw = new THREE.MeshStandardMaterial({ map: awningTex(), roughness: 0.9, side: THREE.DoubleSide });
  for (const [a, b] of [[r0 + 0.1, 14.0], [14.1, r1 - 0.1]] as [number, number][]) {
    const P0 = F.W(a, oR), P1 = F.W(b, oR), Q1 = F.W(b, oR + 1.15), Q0 = F.W(a, oR + 1.15), ya = g + 6.15, yb = g + 5.75;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute([P0[0], ya, P0[1], P1[0], ya, P1[1], Q1[0], yb, Q1[1], Q0[0], yb, Q0[1]], 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute([0, 1, (b - a) / 1.0, 1, (b - a) / 1.0, 0, 0, 0], 2));
    geo.setIndex([0, 1, 2, 0, 2, 3]); geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, aw); cb.extras.push(m);
    cb.plane(aw, F, (a + b) / 2, oR + 1.16, yb - 0.1, b - a, 0.2);
  }
  const iron = paintMat('#2a2b2c', 0.5, 0.5);
  for (const s of [12.2, 14.05, 15.6]) cb.box(iron, F, s - 0.02, s + 0.02, oR + 1.1, oR + 1.14, g + TER, g + 6.15);   // awning posts
  // the stair rising northward along the room's front to its roof (a white flight on a sloping wall), its handrail,
  // and the pipe railing round the north half of the roof
  const st0 = 14.65, st1 = 12.2;                                      // foot (south) -> head (north)
  const flight: V3[][] = [[[st0, oR, g + TER], [st1, oR, top], [st1, oR + 0.85, top], [st0, oR + 0.85, g + TER]]];
  cb.geo(white, quads(flight), F, 0, 0, 0);
  cb.geo(white, quads([[[st0, oR + 0.85, g + TER], [st1, oR + 0.85, top], [st1, oR + 0.85, top - 0.25], [st0 - 0.3, oR + 0.85, g + TER]]]), F, 0, 0, 0);
  tube(cb, iron, F, [[st0, oR + 0.82, g + TER + 0.95], [st1, oR + 0.82, top + 0.95]], 0.02, 2);
  for (let k = 0; k <= 7; k++) { const s = st0 + ((st1 - st0) * k) / 7, y = g + TER + ((top - g - TER) * k) / 7; cb.box(iron, F, s - 0.012, s + 0.012, oR + 0.8, oR + 0.84, y, y + 0.95); }
  const pipe = paintMat('#d9dad7', 0.4, 0.5);
  cb.box(pipe, F, r0, 13.0, oR - 0.03, oR + 0.01, top + 1.0, top + 1.04);
  for (let s = r0; s <= 13.01; s += 0.35) cb.box(pipe, F, s - 0.012, s + 0.012, oR - 0.03, oR + 0.01, top, top + 1.0);
  cb.box(pipe, F, r0, r0 + 0.04, -5.0, oR, top + 1.0, top + 1.04);
  for (const o of [-3.2, -4.1, -5.0]) cb.box(pipe, F, r0, r0 + 0.04, o - 0.012, o + 0.012, top, top + 1.0);
}

// ================================================================ 282277571 (nº 34): tiled cottage, grey dressings
function n34(cb: CB, F: Fr, R: RFn, gF: GFn, white: THREE.Material) {
  const s0 = S2, s1 = S3, g = gF(s0, s1), EAVE = 3.12, RID = 4.7;
  const ring = R([[s0, 0], [s1, 0], [s1, -4.0], [s0 + 0.8, -4.0], [s0 + 0.8, -4.8], [s0 + 0.1, -4.8]]);
  const g0 = Math.min(cb.base(ring), g);
  cb.mass(white, ring, g0 - 0.5, g + EAVE);
  const grey = paintMat('#8f9497', 0.75, 0.05);
  cb.box(grey, F, s0, s1, 0, 0.03, g - 0.2, g + 0.48);                          // grey dado
  // window: broad grey surround, brown frame, white louvred shutters closed behind the glass line
  const wc = 17.32, ww = 1.08, wy0 = g + 0.98, wy1 = g + 2.33;
  surround(cb, grey, F, wc - ww / 2, wc + ww / 2, wy0, wy1, 0.23, 0.035, false);
  cb.box(grey, F, wc - ww / 2 - 0.23, wc + ww / 2 + 0.23, 0, 0.035, wy0 - 0.23, wy0);
  const brown = paintMat('#7a3f2c', 0.6, 0.05);
  cb.box(brown, F, wc - ww / 2, wc + ww / 2, 0, 0.05, wy0, wy0 + 0.07); cb.box(brown, F, wc - ww / 2, wc + ww / 2, 0, 0.05, wy1 - 0.07, wy1);
  cb.box(brown, F, wc - ww / 2, wc - ww / 2 + 0.07, 0, 0.05, wy0, wy1); cb.box(brown, F, wc + ww / 2 - 0.07, wc + ww / 2, 0, 0.05, wy0, wy1);
  louvres(cb, F, wc - ww / 2 + 0.07, wc + ww / 2 - 0.07, wy0 + 0.07, wy1 - 0.07, '#efeeea', 0.005);
  for (const e of [-1, 1]) cb.box(glassMat('#4a555c'), F, wc + (e < 0 ? -ww / 2 + 0.12 : 0.03), wc + (e < 0 ? -0.03 : ww / 2 - 0.12), 0.046, 0.05, wy1 - 0.5, wy1 - 0.12);
  // the brown double door
  door(cb, F, 19.98, g, 1.12, 2.28, { kind: 'double-panels', leaf: '#7b3d2a', surround: grey, sw: 0.22, depth: 0.04, threshold: paintMat('#cfccc4', 0.8, 0) });
  // the old roof: eave over the street, ridge ~2 m back, the back slope down to the rear wall
  const tile = tileMat('#765a47');
  cb.geo(tile, duoRoof(s0, s1, 0.32, g + EAVE - 0.05, -2.0, g + RID, -4.15, g + EAVE + 0.15), F, 0, 0, 0);
  cb.geo(white, gableEnds(s0 + 0.01, s1 - 0.01, 0, g + EAVE, -2.0, g + RID - 0.05, -4.0, g + EAVE + 0.15), F, 0, 0, 0);
  eaveTiles(cb, F, s0 + 0.05, s1 - 0.05, 0.34, g + EAVE - 0.02, '#9a7a62');
  cb.box(paintMat('#f0efe9', 0.8, 0), F, s0, s1, 0, 0.12, g + EAVE - 0.22, g + EAVE - 0.08);   // whitewashed eave course
  // 7570's parapet end stands up over the roof's north end (the white gable in the photos)
  cb.box(white, F, s0 - 0.01, s0 + 0.18, -3.8, 0, g + EAVE, g + 4.28);
  cb.geo(white, quads([[[s0 - 0.01, 0, g + 4.28], [s0 - 0.01, -2.0, g + RID + 0.25], [s0 - 0.01, -3.8, g + 4.28]], [[s0 + 0.18, 0, g + 4.28], [s0 + 0.18, -2.0, g + RID + 0.25], [s0 + 0.18, -3.8, g + 4.28]], [[s0 - 0.01, 0, g + 4.28], [s0 + 0.18, 0, g + 4.28], [s0 + 0.18, -2.0, g + RID + 0.25], [s0 - 0.01, -2.0, g + RID + 0.25]]]), F, 0, 0, 0);
}

// ================================================================ 282277573 (nº 32): frieze, red hipped roof
function n32(cb: CB, F: Fr, R: RFn, gF: GFn, white: THREE.Material, glass: THREE.Material) {
  const s0 = S3, s1 = S4, g = gF(s0, s1), TOP = 4.18;
  const ring = R([[s0, 0], [s1, 0], [s1, -5.7], [25.3, -5.7], [25.3, -8.0], [s0, -8.0]]);
  const g0 = Math.min(cb.base(ring), g);
  cb.mass(white, ring, g0 - 0.5, g + TOP);
  const beige = paintMat('#e6d8bd', 0.65, 0), band = paintMat('#efede7', 0.8, 0);
  cb.box(beige, F, s0, s1, 0, 0.04, g - 0.2, g + 0.62);                                   // stone dado
  cb.box(band, F, s0, s1, 0, 0.06, g + 3.2, g + 3.3); cb.box(band, F, s0, s1, 0, 0.11, g + 3.3, g + 3.4);   // moulding
  cb.box(band, F, s0, s1, 0, 0.08, g + TOP - 0.12, g + TOP);                                // frieze top
  // the door: aluminium leaf glazed behind a grille, beige stone surround
  door(cb, F, 23.07, g, 0.86, 2.3, { kind: 'glazed', leaf: '#b9bdbe', surround: beige, sw: 0.16, depth: 0.1 });
  cb.plane(new THREE.MeshStandardMaterial({ map: curtainTex(), roughness: 0.9 }), F, 23.07, 0.024, g + 1.55, 0.58, 1.3);
  grille(cb, F, 22.7, 23.44, g + 0.55, g + 2.2, 0.05, 6, 2);
  // the window, its roller shutter right down
  cb.win(F, 25.55, g + 0.98, 1.05, 1.28, { frame: paintMat('#f1f1ee', 0.5, 0.1), glass, cols: 2, rows: 1, ft: 0.05, surround: beige, sw: 0.17, sp: 0.05, sill: beige, blind: paintMat('#ecebe6', 0.6, 0.05), blindFrac: 1 });
  // red tiles hipped at the north end (the south end runs into nº 30's wall)
  // (front and back slopes stop square on nº 30's wall, the hip at the north end over nº 34)
  const tile = tileMat('#c8603f'), E = g + TOP - 0.03, Rg = E + 1.6, oF = 0.28, oB = -5.48, oR = (oF + oB) / 2, sA = s0 + 0.0, sR = sA + (oF - oR);
  cb.geo(tile, quads([[[sA, oF, E], [s1, oF, E], [s1, oR, Rg], [sR, oR, Rg]], [[sR, oR, Rg], [s1, oR, Rg], [s1, oB, E], [sA, oB, E]], [[sA, oF, E], [sR, oR, Rg], [sA, oB, E]]]), F, 0, 0, 0);
  cb.geo(white, quads([[[s1 - 0.02, oF, E], [s1 - 0.02, oR, Rg], [s1 - 0.02, oB, E]]]), F, 0, 0, 0);
  cb.mass(paintMat('#cfcac0', 0.95, 0), ring, g + TOP - 0.02, g + TOP + 0.005, false);
  eaveTiles(cb, F, s0 + 0.1, s1, 0.3, g + TOP - 0.03, '#c8603f');
}

// ================================================================ 282277575 (nº 30): two storeys, slate-green trims
function n30(cb: CB, F: Fr, R: RFn, gF: GFn, white: THREE.Material, flat: THREE.Material, glass: THREE.Material) {
  const s0 = S4, s1 = S5, g = gF(s0, s1), PAR = 7.2;
  const ring = R([[s0, 0], [s1, 0], [s1, -9.3], [37.5, -10.2], [31.9, -10.2], [30.8, -8.8], [s0, -8.8]]);
  const g0 = Math.min(cb.base(ring), g);
  cb.mass(white, ring, g0 - 0.5, g + PAR - 0.6);
  cb.box(white, F, s0, s1, -0.25, 0, g + PAR - 0.6, g + PAR);                               // parapet
  const slate = paintMat('#4d5c5f', 0.7, 0.05);
  cb.box(slate, F, s0, s1, 0, 0.04, g - 0.2, g + 0.82);                                    // plinth
  cb.box(slate, F, s0, s0 + 0.3, 0, 0.07, g - 0.2, g + PAR + 0.05);                         // corner pilasters
  cb.box(slate, F, s1 - 0.3, s1, 0, 0.07, g - 0.2, g + PAR + 0.05);
  cb.box(slate, F, s0, s1, 0, 0.05, g + 3.6, g + 3.72);                                     // string band
  cb.box(slate, F, s0 - 0.02, s1 + 0.02, -0.28, 0.07, g + PAR, g + PAR + 0.08);             // coping
  // roof behind the parapet (LiDAR ridge 9.3)
  cb.mass(flat, R([[s0 + 0.2, -0.25], [s1 - 0.2, -0.25], [s1 - 0.2, -8.8], [s0 + 0.2, -8.8]]), g + PAR - 0.62, g + PAR - 0.6, false);
  cb.geo(tileMat('#9b7b66'), hipRoof(s1 - s0 - 1.0, 8.2, 2.6, 0), F, (s0 + s1) / 2, -4.6, g + PAR - 0.6);
  // the casements: a narrow side light each end and two leaves in the middle, small panes, white frames, net
  // curtains; each in a shallow raised frame
  const wf = paintMat('#f6f6f3', 0.45, 0.08), frm = plasterMat('#fbfbf8');
  const casement = (s: number, y: number, w: number, h: number) => {
    cb.box(frm, F, s - w / 2 - 0.16, s + w / 2 + 0.16, 0, 0.04, y - 0.16, y + h + 0.16);
    cb.box(paintMat('#2b3035', 0.9, 0), F, s - w / 2, s + w / 2, 0.04, 0.045, y, y + h);
    cb.plane(new THREE.MeshStandardMaterial({ map: curtainTex(), roughness: 0.9, transparent: true, opacity: 0.55 }), F, s, 0.047, y + h / 2, w - 0.1, h - 0.1);
    const side = w * 0.17;
    const ft = 0.05, at = (a: number, b: number, c: number, d: number) => cb.box(wf, F, a, b, 0.04, 0.1, c, d);
    at(s - w / 2, s - w / 2 + ft, y, y + h); at(s + w / 2 - ft, s + w / 2, y, y + h); at(s - w / 2, s + w / 2, y, y + ft); at(s - w / 2, s + w / 2, y + h - ft, y + h);
    for (const m of [s - w / 2 + side, s, s + w / 2 - side]) at(m - 0.03, m + 0.03, y, y + h);
    for (let j = 1; j < 4; j++) { const yy = y + (h * j) / 4; at(s - w / 2, s - w / 2 + side, yy - 0.012, yy + 0.012); at(s + w / 2 - side, s + w / 2, yy - 0.012, yy + 0.012); }
    for (let j = 1; j < 3; j++) { const yy = y + (h * j) / 3; at(s - w / 2 + side, s + w / 2 - side, yy - 0.012, yy + 0.012); }
    for (const c of [s - w / 4 + side / 4, s + w / 4 - side / 4]) at(c - 0.012, c + 0.012, y, y + h);
    cb.box(frm, F, s - w / 2 - 0.16, s + w / 2 + 0.16, 0, 0.08, y - 0.2, y - 0.16);
  };
  casement(28.0, g + 1.28, 1.6, 1.12); casement(29.85, g + 1.28, 1.6, 1.12);
  casement(28.1, g + 4.9, 1.5, 1.05); casement(29.9, g + 4.9, 1.5, 1.05);
  casement(33.12, g + 4.9, 1.32, 1.0); casement(35.15, g + 4.9, 1.32, 1.0);
  door(cb, F, 35.1, g, 1.4, 2.62, { kind: 'double-panels', leaf: '#4a2f24', surround: frm, sw: 0.14, depth: 0.12, fanlight: 0.45 });
}

// ================================================================ 282277576 (nº 28): parapet with open panels
function n28(cb: CB, F: Fr, R: RFn, gF: GFn, white: THREE.Material, flat: THREE.Material, glass: THREE.Material) {
  const s0 = S5, s1 = S6, g = gF(s0, s1), ROOF = 3.9, PAR = 4.55;
  const ring = R([[s0, 0], [s1, 0], [s1, -3.2], [40.8, -3.2], [40.8, -5.7], [39.7, -5.7], [39.7, -9.4], [s0, -9.3]]);
  const g0 = Math.min(cb.base(ring), g);
  cb.mass(white, ring, g0 - 0.5, g + ROOF);
  cb.mass(flat, R([[s0 + 0.05, -0.22], [s1 - 0.05, -0.22], [s1 - 0.05, -3.2], [s0 + 0.05, -3.2]]), g + ROOF - 0.02, g + ROOF + 0.01, false);
  cb.mass(white, R([[s0 + 0.05, -3.4], [39.65, -3.4], [39.65, -9.3], [s0 + 0.05, -9.3]]), g + ROOF, g + 5.6);
  const band = paintMat('#ebe9e3', 0.85, 0), grey = paintMat('#9a9fa2', 0.72, 0.05);
  // moulded band, the parapet over it with two open balustrade panels, coping
  cb.box(band, F, s0, s1, 0, 0.07, g + 3.28, g + 3.4); cb.box(band, F, s0, s1, 0, 0.13, g + 3.4, g + 3.5);
  const op: [number, number][] = [[38.0, 39.6], [40.3, 41.95]], oy0 = g + 3.86, oy1 = g + 4.26;
  let a = s0;
  for (const [b0, b1] of op) { cb.box(white, F, a, b0, -0.2, 0, g + ROOF, g + PAR); a = b1; }
  cb.box(white, F, a, s1, -0.2, 0, g + ROOF, g + PAR);
  for (const [b0, b1] of op) {
    cb.box(white, F, b0, b1, -0.2, 0, g + ROOF, oy0); cb.box(white, F, b0, b1, -0.2, 0, oy1, g + PAR);
    const n = Math.round((b1 - b0) / 0.24);
    for (let k = 1; k < n; k++) { const s = b0 + ((b1 - b0) * k) / n; cb.box(white, F, s - 0.04, s + 0.04, -0.2, 0, oy0, oy1); }
  }
  cb.box(paintMat('#dedbd3', 0.9, 0), F, s0, s1, -0.22, 0.04, g + PAR, g + PAR + 0.06);
  // orange-brown glazed double door (lace behind the glass), grey surround
  door(cb, F, 38.32, g, 1.12, 2.32, { kind: 'double-glazed', leaf: '#a4552c', surround: grey, sw: 0.2, depth: 0.04, threshold: paintMat('#d4d1c9', 0.8, 0) });
  for (const e of [-1, 1]) cb.plane(new THREE.MeshStandardMaterial({ map: laceTex(), roughness: 0.9 }), F, 38.32 + e * 0.28, 0.026, g + 1.45, 0.3, 1.4);
  // the window: dark louvred shutters closed, red sill strip, grey surround
  const wc = 41.15, ww = 1.12, wy0 = g + 1.0, wy1 = g + 2.32;
  surround(cb, grey, F, wc - ww / 2, wc + ww / 2, wy0, wy1, 0.22, 0.035, false);
  cb.box(grey, F, wc - ww / 2 - 0.22, wc + ww / 2 + 0.22, 0, 0.035, wy0 - 0.22, wy0);
  cb.box(paintMat('#a8473a', 0.6, 0), F, wc - ww / 2, wc + ww / 2, 0, 0.06, wy0, wy0 + 0.1);
  louvres(cb, F, wc - ww / 2, wc + ww / 2, wy0 + 0.1, wy1, '#4a3428', 0.005);
}

// ================================================================ 282277578 (nº 26): tiled cottage, limestone dressings
function n26(cb: CB, F: Fr, R: RFn, gF: GFn, white: THREE.Material) {
  const s0 = S6, s1 = S7, g = gF(s0, s1), EAVE = 3.25, RID = 4.45;
  const ring = R([[s0, 0], [s1, 0], [s1, -4.75], [s0, -4.6]]);
  const g0 = Math.min(cb.base(ring), g);
  cb.mass(white, ring, g0 - 0.5, g + EAVE);
  const lime = paintMat('#d3d0c6', 0.85, 0), grey = paintMat('#b9bcbc', 0.75, 0.05);
  cb.box(grey, F, s0, s1, 0, 0.03, g - 0.2, g + 0.5);                                      // grey dado
  cb.box(lime, F, s1 - 0.32, s1, 0, 0.06, g - 0.2, g + EAVE - 0.1);                         // limestone pilaster at nº 24
  // dark double door, glazed above behind bars, limestone frame
  door(cb, F, 43.88, g, 1.0, 2.3, { kind: 'double-panels', leaf: '#3a2a22', surround: lime, sw: 0.19, depth: 0.1 });
  cb.box(glassMat('#3b4248'), F, 43.42, 44.34, 0.06, 0.07, g + 1.45, g + 2.15);
  grille(cb, F, 43.42, 44.34, g + 1.45, g + 2.15, 0.07, 6, 1);
  // the lattice window in its limestone frame
  const wc = 46.4, ww = 1.0, wy0 = g + 0.98, wy1 = g + 2.2;
  surround(cb, lime, F, wc - ww / 2, wc + ww / 2, wy0, wy1, 0.19, 0.06, true);
  cb.plane(new THREE.MeshStandardMaterial({ map: latticeTex(), roughness: 0.8 }), F, wc, 0.01, (wy0 + wy1) / 2, ww, wy1 - wy0);
  cb.win(F, wc, wy0, ww, wy1 - wy0, { frame: paintMat('#4a3127', 0.6, 0.05), glass: new THREE.MeshStandardMaterial({ color: '#c3cdd2', transparent: true, opacity: 0.15, roughness: 0.05, metalness: 0.5, depthWrite: false }), cols: 2, rows: 2, ft: 0.06 });
  cb.box(paintMat('#efefec', 0.5, 0.1), F, 44.95, 45.33, 0, 0.05, g + 0.95, g + 1.25);       // the meter box
  // old roof, eave over the street
  const tile = tileMat('#a9876f');
  cb.geo(tile, duoRoof(s0, s1, 0.32, g + EAVE - 0.05, -2.3, g + RID, -4.75, g + EAVE + 0.1), F, 0, 0, 0);
  cb.geo(white, gableEnds(s0 + 0.01, s1 - 0.01, 0, g + EAVE, -2.3, g + RID - 0.05, -4.6, g + EAVE + 0.1), F, 0, 0, 0);
  eaveTiles(cb, F, s0 + 0.03, s1 - 0.03, 0.34, g + EAVE - 0.02, '#b3907a');
  cb.box(paintMat('#f0efe9', 0.8, 0), F, s0, s1, 0, 0.1, g + EAVE - 0.2, g + EAVE - 0.08);
}

// ================================================================ 282277580: the beige corner on Combatentes
function n24(cb: CB, F: Fr, R: RFn, gF: GFn, flat: THREE.Material, glass: THREE.Material) {
  const s0 = S7, s1 = S8, g = gF(s0, s1), TOP = 6.05;
  const ring = R([[s0, 0], [s1, 0], [s1, -8.5], [50.5, -8.4], [50.6, -2.8], [s0, -2.8]]);
  const g0 = Math.min(cb.base(ring), g);
  const beige = plasterMat('#d9d4c8'), bandM = paintMat('#e2ddd2', 0.8, 0), cornM = paintMat('#cbc7bd', 0.9, 0);
  cb.mass(beige, ring, g0 - 0.5, g + TOP);
  cb.mass(flat, R([[s0 + 0.1, -0.1], [s1 - 0.1, -0.1], [s1 - 0.1, -8.4], [50.6, -8.3], [50.7, -2.7], [s0 + 0.1, -2.7]]), g + TOP - 0.01, g + TOP + 0.01, false);
  // the south front (Rua dos Combatentes): frame from its east end (party with 282277583) to the corner
  const FS = Fr.on(F.W(s1, 0), F.W(s1, -8.5));     // s from the corner eastward, n out to the south
  const gS = Math.min(cb.ground(FS.W(0.4, 0.6)), cb.ground(FS.W(4.2, 0.6)), cb.ground(FS.W(8.1, 0.6)));
  const ROLL = paintMat('#f1efea', 0.6, 0.05);
  // a window shut behind its white roller shutter (fine slats, the guide rails), a dark strip of window under it
  // when it isn't quite down, all inside a raised plaster band and a sill
  const roller = (Fx: Fr, s: number, y: number, w: number, h: number, frac: number) => {
    const a = s - w / 2, b = s + w / 2, bw = 0.14, sl = paintMat('#e3e1da', 0.6, 0.05);
    cb.box(bandM, Fx, a - bw, a, 0, 0.06, y, y + h + bw); cb.box(bandM, Fx, b, b + bw, 0, 0.06, y, y + h + bw);
    cb.box(bandM, Fx, a - bw, b + bw, 0, 0.06, y + h, y + h + bw);
    cb.box(bandM, Fx, a - bw - 0.03, b + bw + 0.03, 0, 0.11, y - 0.09, y);                     // sill
    const yb = y + h * (1 - frac);
    cb.box(paintMat('#2f3132', 0.6, 0.1), Fx, a, b, 0, 0.01, y, yb + 0.01);
    if (frac < 1) cb.box(glass, Fx, a + 0.05, b - 0.05, 0.01, 0.02, y + 0.04, yb);
    cb.box(ROLL, Fx, a, b, 0, 0.025, yb, y + h);
    for (let yy = yb + 0.045; yy < y + h - 0.01; yy += 0.045) cb.box(sl, Fx, a, b, 0.025, 0.03, yy, yy + 0.008);
    cb.box(ROLL, Fx, a, b, 0, 0.045, yb, yb + 0.04);                                         // bottom bar
    for (const e of [a, b - 0.035]) cb.box(paintMat('#d9d8d2', 0.4, 0.4), Fx, e, e + 0.035, 0, 0.04, y, y + h);
  };
  // (x0 / x1: run out past the corner, stop on the party line)
  const dressF = (Fx: Fr, a: number, b: number, gx: number, x0: number, x1: number) => {
    cb.box(ashlarM(), Fx, a, b, 0, 0.06, gx - 0.3, g + 0.92);                                  // granite ashlar plinth
    cb.box(cornM, Fx, a - 0.32 * x0, b + 0.32 * x1, 0, 0.32, g + TOP - 0.24, g + TOP + 0.02);   // the slab cornice
    // open parapet: posts and a top rail over the slab
    cb.box(cornM, Fx, a - 0.27 * x0, b + 0.27 * x1, 0.05, 0.27, g + TOP + 0.02, g + TOP + 0.14);
    const n = Math.round((b - a) / 0.42);
    for (let k = 0; k <= n; k++) { const s = a + 0.08 + ((b - a - 0.16) * k) / n; cb.box(cornM, Fx, s - 0.07, s + 0.07, 0.09, 0.25, g + TOP + 0.14, g + TOP + 0.62); }
    cb.box(cornM, Fx, a - 0.27 * x0, b + 0.27 * x1, 0.06, 0.28, g + TOP + 0.62, g + TOP + 0.76);
  };
  dressF(F, s0, s1, g, 0, 1); dressF(FS, 0, 8.5, gS, 1, 0);
  // Sousa Martins: the door (lace behind its glass) and a window; two windows upstairs
  door(cb, F, 49.32, g, 0.8, 2.28, { kind: 'glazed', leaf: '#3a2820', surround: bandM, sw: 0.13, depth: 0.08 });
  cb.plane(new THREE.MeshStandardMaterial({ map: laceTex(), roughness: 0.9 }), F, 49.32, 0.025, g + 1.5, 0.5, 1.2);
  roller(F, 51.75, g + 1.0, 1.22, 1.22, 0.85);
  roller(F, 49.5, g + 4.0, 1.05, 1.12, 1); roller(F, 51.6, g + 4.0, 1.12, 1.12, 1);
  // Combatentes: two bays (windows on both floors)
  for (const t of [1.5, 5.95]) { roller(FS, t, g + 1.0, 1.22, 1.22, 0.9); roller(FS, t, g + 4.0, 1.12, 1.12, 1); }
}

const mod: RefModule = {
  name: 'c1-sousamartins-1',
  ids: [282277569, 287866163, 287889309, 282277570, 282277571, 282277573, 282277575, 282277576, 282277578, 282277580],
  build,
};
export default mod;
