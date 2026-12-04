// Avenida da República 199-215 (the riverfront between Rua Dr. Manuel d'Arriaga and the street before Casa Folque),
// rebuilt from Diogo's Street View photos (2023-08 .. 2026-05) and Look Around (2019-04) on the 2024 LiDAR wall line
// (the same straight front as round 1, x = 57.95 + 0.263 (z + 150); the OSM/align fronts are combs of porch
// "houses" up to 0.9 m out on the pavement, not drawn).
//  - Nº 199-207 (OSM 286087791, being turned into the "Quinta Santo António" flats in 2026): long two-storey house,
//    28.4 m, 7 bays 3.78 m apart round a centre bay; French windows in limestone frames on iron Juliet balconies (the
//    centre one wider), three white dormers with hipped tile caps over bays 2/4/6 (LiDAR 31.2 / 38.3 / 45.8), moulded
//    eave under a double row of tiles, a rusticated quoin at the Rua Dr. Manuel d'Arriaga corner; ground floor as in
//    2026: a green barred gate, a boarded doorway, a green panelled double door, the gutted centre doorway behind its
//    tarpaulin, Campismo e Caravanismo's glazed door (its name on the rolled-up awning's valance), Desportos Vasques'
//    glass door and window, the corner shop's door. The renovation banners hung over the upper floor are left out.
//  - Nº 209-213, Café Cabo Verde (286087792): the taller house with the mansard: rusticated limestone pilasters at
//    both ends, three bays of tall green-framed French windows in scalloped limestone surrounds on green iron
//    balconies, the blue-and-white azulejo diamond, a green double door, the café's open shopfront and its glazed
//    door; tile mansard (eave 8.1 m, ridge 13.5 m) with three green dormers to the avenue and three on the north side.
//  - The garden of nº 215 (286087794, flat/open behind its walls): the two-tier white garden wall on the avenue with
//    its green door, the same wall round the corner and along Rua da Princesa, the low outbuilding on Rua da Princesa
//    (LiDAR 3.8 m). The palm and shrubs inside are the tree layer's.
import * as THREE from 'three';
import { CB, Fr, type P, ccw, front, glassMat, paintMat, plasterMat, stoneMat, textTex, tileMat, hipRoof } from './kit';
import type { RefModule } from './index';

// ======================================================================= frame and measures (as round 1)
const A: P = [57.95, -149.99], U: P = [-0.2543, -0.9671];
const F = new Fr(A[0], A[1], U[0], U[1]);          // s north along the avenue, o out (east)
const T = 0.4;                                     // street wall thickness
// nº 199-207
const A0 = 24.35, A1 = 52.7, AD = 7.0;
const AB = [27.2, 30.975, 34.75, 38.525, 42.3, 46.075, 49.85];
// Café Cabo Verde
const B0 = A1, B1 = 64.25, BD = 12.2;
const BB = [55.18, 58.48, 61.78];
// garden of nº 215
const G1 = 77.5, GW = 22.6;

const rng = (seed: number) => () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const lazy = <V>(f: () => V) => { let v: V | null = null; return () => (v ??= f()); };
type Hole = [number, number][];
const rect = (s0: number, s1: number, y0: number, y1: number): Hole => [[s0, y0], [s1, y0], [s1, y1], [s0, y1]];

// ======================================================================= textures
const scrollCache = new Map<string, THREE.Material>();
/** Iron Juliet balcony panel (one ~0.9 m bay): frame, top/bottom bars, a lyre of C/S scrolls. */
function scrollMat(col: string): THREE.Material {
  let m = scrollCache.get(col);
  if (m) return m;
  const t = textTex(256, 256, (x) => {
    x.clearRect(0, 0, 256, 256); x.strokeStyle = col; x.fillStyle = col; x.lineCap = 'round';
    x.lineWidth = 9; x.beginPath(); x.moveTo(0, 5); x.lineTo(256, 5); x.moveTo(0, 251); x.lineTo(256, 251); x.moveTo(3, 0); x.lineTo(3, 256); x.moveTo(253, 0); x.lineTo(253, 256); x.stroke();
    x.lineWidth = 5; x.beginPath(); x.moveTo(0, 34); x.lineTo(256, 34); x.stroke();
    x.lineWidth = 4;
    for (const sg of [-1, 1]) {
      x.beginPath(); x.moveTo(128, 40); x.bezierCurveTo(128 + sg * 110, 50, 128 + sg * 110, 150, 128 + sg * 30, 140); x.stroke();
      x.beginPath(); x.arc(128 + sg * 52, 112, 22, 0, Math.PI * 2 * 0.8); x.stroke();
      x.beginPath(); x.moveTo(128, 245); x.bezierCurveTo(128 + sg * 100, 240, 128 + sg * 105, 170, 128 + sg * 40, 175); x.stroke();
      x.beginPath(); x.arc(128 + sg * 70, 200, 14, Math.PI, Math.PI * 2.8); x.stroke();
    }
    x.beginPath(); x.moveTo(128, 34); x.lineTo(128, 251); x.stroke();
    x.beginPath(); x.ellipse(128, 150, 12, 22, 0, 0, Math.PI * 2); x.stroke();
  });
  m = new THREE.MeshStandardMaterial({ map: t, transparent: true, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.55, metalness: 0.45 });
  scrollCache.set(col, m);
  return m;
}
/** Glass with the closed white inner shutters behind it (nº 199-207 in 2026). */
const shutterGlass = lazy(() => new THREE.MeshStandardMaterial({ map: textTex(128, 256, (x) => {
  x.fillStyle = '#e7e6e1'; x.fillRect(0, 0, 128, 256);
  x.strokeStyle = 'rgba(90,90,90,0.35)'; x.lineWidth = 3; x.strokeRect(8, 8, 50, 240); x.strokeRect(70, 8, 50, 240);
  x.strokeRect(16, 30, 34, 80); x.strokeRect(78, 30, 34, 80); x.strokeRect(16, 140, 34, 90); x.strokeRect(78, 140, 34, 90);
  x.fillStyle = 'rgba(80,90,100,0.18)'; x.fillRect(0, 0, 128, 256);
}), roughness: 0.3, metalness: 0.1 }));
/** Net-curtained glass (the café house's windows). */
const curtainGlass = lazy(() => new THREE.MeshStandardMaterial({ map: textTex(128, 256, (x) => {
  const g = x.createLinearGradient(0, 0, 128, 0); g.addColorStop(0, '#cfd2d2'); g.addColorStop(0.5, '#eceeed'); g.addColorStop(1, '#c6caca'); x.fillStyle = g; x.fillRect(0, 0, 128, 256);
  for (let i = 0; i < 128; i += 8) { x.fillStyle = 'rgba(120,130,135,0.12)'; x.fillRect(i, 0, 3, 256); }
}), roughness: 0.25, metalness: 0.15 }));
const interiorMat = lazy(() => new THREE.MeshStandardMaterial({ map: textTex(256, 256, (x) => {
  const g = x.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, '#2c2826'); g.addColorStop(1, '#4b443e'); x.fillStyle = g; x.fillRect(0, 0, 256, 256);
  const r = rng(4); for (let k = 0; k < 14; k++) { x.fillStyle = `rgba(${150 + r() * 90},${120 + r() * 80},${90 + r() * 60},0.3)`; x.fillRect(r() * 230, 60 + r() * 150, 10 + r() * 30, 20 + r() * 60); }
}), roughness: 0.9 }));
/** The café inside: counter, the red drinks fridge, shelves. */
const cafeMat = lazy(() => new THREE.MeshStandardMaterial({ map: textTex(512, 256, (x) => {
  x.fillStyle = '#4a3f38'; x.fillRect(0, 0, 512, 256);
  x.fillStyle = '#6b5d52'; x.fillRect(0, 0, 512, 70);
  for (let k = 0; k < 10; k++) { x.fillStyle = ['#d8c9a8', '#a3442f', '#e0dfdb', '#3d6a8a'][k % 4]; x.fillRect(20 + k * 48, 30, 30, 26); }
  x.fillStyle = '#c4202b'; x.fillRect(300, 120, 90, 136); x.fillStyle = '#efefef'; x.fillRect(310, 132, 70, 40);
  x.fillStyle = '#b9b2a6'; x.fillRect(30, 170, 230, 86); x.fillStyle = '#e8e4dc'; x.fillRect(30, 162, 230, 10);
}), roughness: 0.9 }));
/** The grey tarpaulin over nº 205's gutted doorway (2026). */
const tarpMat = lazy(() => new THREE.MeshStandardMaterial({ map: textTex(256, 256, (x) => {
  x.fillStyle = '#c9cbc8'; x.fillRect(0, 0, 256, 256);
  const r = rng(12); for (let i = 0; i < 40; i++) { const xx = r() * 256; x.fillStyle = `rgba(${r() < 0.5 ? '90,95,95' : '240,240,238'},${0.15 + r() * 0.2})`; x.fillRect(xx, 0, 2 + r() * 8, 256); }
}), roughness: 0.6, side: THREE.DoubleSide }));
/** Plywood boarding over a doorway. */
const plyMat = lazy(() => new THREE.MeshStandardMaterial({ map: textTex(128, 256, (x) => {
  x.fillStyle = '#a58a6c'; x.fillRect(0, 0, 128, 256);
  const r = rng(3); for (let i = 0; i < 60; i++) { x.strokeStyle = `rgba(${r() < 0.5 ? '120,95,70' : '190,170,140'},0.5)`; x.lineWidth = 1 + r() * 2; x.beginPath(); const y0 = r() * 256; x.moveTo(0, y0); x.bezierCurveTo(40, y0 + 20 - r() * 40, 90, y0 - 20 + r() * 40, 128, y0); x.stroke(); }
}), roughness: 0.85 }));
const campValance = lazy(() => textTex(1024, 96, (x) => {
  x.fillStyle = '#f2f1ec'; x.fillRect(0, 0, 1024, 96);
  x.fillStyle = '#4c4c4a'; x.textAlign = 'center'; x.textBaseline = 'middle';
  (x as unknown as { letterSpacing: string }).letterSpacing = '6px';
  x.font = '600 50px "Bahnschrift", Arial'; x.fillText('CAMPISMO E CARAVANISMO', 512, 52);
}));
const azulejoTex = lazy(() => textTex(128, 128, (x) => {
  x.fillStyle = '#f3f3f0'; x.fillRect(0, 0, 128, 128);
  x.strokeStyle = '#2f5ea8'; x.lineWidth = 6; x.strokeRect(8, 8, 112, 112);
  x.fillStyle = '#2f5ea8'; x.beginPath(); x.arc(64, 64, 30, 0, Math.PI * 2); x.fill();
  x.fillStyle = '#f3f3f0'; x.beginPath(); x.arc(64, 64, 18, 0, Math.PI * 2); x.fill();
  x.fillStyle = '#2f5ea8'; for (let k = 0; k < 4; k++) { const a = (k * Math.PI) / 2 + Math.PI / 4; x.beginPath(); x.arc(64 + Math.cos(a) * 40, 64 + Math.sin(a) * 40, 7, 0, Math.PI * 2); x.fill(); }
}));
const wallWash = lazy(() => {
  const t = textTex(512, 512, (x) => {
    const r = rng(41); x.fillStyle = '#efeeea'; x.fillRect(0, 0, 512, 512);
    for (let k = 0; k < 220; k++) { const cx = r() * 512, cy = r() * 512, rad = 6 + r() * 30, g = x.createRadialGradient(cx, cy, 0, cx, cy, rad); const c = r() < 0.7 ? 'rgba(150,152,150,' : 'rgba(190,175,140,'; g.addColorStop(0, c + (0.15 + r() * 0.2) + ')'); g.addColorStop(1, c + '0)'); x.fillStyle = g; x.beginPath(); x.arc(cx, cy, rad, 0, Math.PI * 2); x.fill(); }
    for (let k = 0; k < 30; k++) { x.fillStyle = 'rgba(120,120,115,0.1)'; x.fillRect(r() * 512, r() * 300, 2 + r() * 3, 60 + r() * 150); }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return new THREE.MeshStandardMaterial({ map: t, roughness: 0.95 });
});

// ======================================================================= helpers
function slab(cb: CB, m: THREE.Material, Fr_: Fr, pts: [number, number][], o: number, depth: number, holes: Hole[] = []) {
  const sh = new THREE.Shape(pts.map(([s, y]) => new THREE.Vector2(s, y)));
  for (const h of holes) sh.holes.push(new THREE.Path(h.map(([s, y]) => new THREE.Vector2(s, y))));
  cb.geo(m, new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: false, curveSegments: 12 }), Fr_, 0, o, 0);
}
function wall(cb: CB, m: THREE.Material, Fr_: Fr, s0: number, s1: number, y0: number, y1: number, holes: Hole[], t = T) {
  slab(cb, m, Fr_, rect(s0, s1, y0, y1), -t, t, holes);
  cb.solid(Fr_, s0, s1, -t, 0, y0, y1);
}
function moulding(cb: CB, m: THREE.Material, Fr_: Fr, s0: number, s1: number, layers: [number, number, number][], ext = 0) {
  for (const [y0, y1, p] of layers) cb.box(m, Fr_, s0 - p * ext, s1 + p * ext, -0.02, p, y0, y1);
}
/** Eave "beirado": a moulded cornice and two rows of overhanging tiles (rounded nibs along the edge). */
function beirado(cb: CB, Fr_: Fr, s0: number, s1: number, y: number, cornice: THREE.Material, tile: THREE.Material) {
  moulding(cb, cornice, Fr_, s0, s1, [[y - 0.3, y - 0.18, 0.07], [y - 0.18, y - 0.08, 0.16], [y - 0.08, y, 0.24]]);
  cb.box(tile, Fr_, s0 - 0.1, s1 + 0.1, 0, 0.42, y, y + 0.07);
  cb.box(tile, Fr_, s0 - 0.1, s1 + 0.1, 0, 0.3, y + 0.07, y + 0.14);
  const nib = new THREE.CylinderGeometry(0.06, 0.06, 0.18, 8); nib.rotateX(Math.PI / 2);
  for (let s = s0 - 0.05; s <= s1 + 0.05; s += 0.22) cb.geo(tile, nib, Fr_, s, 0.36, y + 0.06);
}
function balcony(cb: CB, Fr_: Fr, s: number, w: number, y: number, d: number, slabM: THREE.Material, rail: THREE.Material, panel: THREE.Material, H = 1.0) {
  cb.box(slabM, Fr_, s - w / 2, s + w / 2, 0, d, y - 0.12, y);
  cb.box(slabM, Fr_, s - w / 2 + 0.05, s + w / 2 - 0.05, 0, d - 0.05, y - 0.2, y - 0.12);
  cb.solid(Fr_, s - w / 2, s + w / 2, 0, d, y - 0.12, y + H);
  cb.box(rail, Fr_, s - w / 2 + 0.02, s + w / 2 - 0.02, d - 0.06, d - 0.01, y + H - 0.05, y + H);
  for (const e of [-1, 1]) {
    cb.box(rail, Fr_, s + e * (w / 2 - 0.04) - 0.02, s + e * (w / 2 - 0.04) + 0.02, 0.02, d - 0.01, y + H - 0.05, y + H);
    const [x, z] = Fr_.W(s + e * (w / 2 - 0.04), d - 0.035);
    cb.b.add(rail, new THREE.SphereGeometry(0.045, 8, 6), new THREE.Matrix4().makeTranslation(x, y + H + 0.05, z));     // the finials
  }
  const n = Math.max(1, Math.round((w - 0.06) / 0.9)), pw = (w - 0.06) / n;
  for (let i = 0; i < n; i++) cb.plane(panel, Fr_, s - (w - 0.06) / 2 + pw * (i + 0.5), d - 0.035, y + (H - 0.05) / 2, pw, H - 0.05);
  for (const e of [-1, 1]) cb.plane(panel, Fr_.sub(s + e * (w / 2 - 0.035), d / 2, e > 0 ? 3 : 1), 0, 0, y + (H - 0.05) / 2, d - 0.06, H - 0.05);
}
function surround(cb: CB, m: THREE.Material, Fr_: Fr, s: number, y0: number, w: number, h: number, sw: number, p: number, ears = 0, sill = false) {
  const s0 = s - w / 2, s1 = s + w / 2;
  cb.box(m, Fr_, s0 - sw, s0, -0.01, p, y0, y0 + h + sw);
  cb.box(m, Fr_, s1, s1 + sw, -0.01, p, y0, y0 + h + sw);
  cb.box(m, Fr_, s0 - sw - ears, s1 + sw + ears, -0.01, p, y0 + h, y0 + h + sw);
  if (ears) cb.box(m, Fr_, s0 - sw - ears, s1 + sw + ears, -0.01, p + 0.05, y0 + h + sw, y0 + h + sw + 0.07);
  if (sill) cb.box(m, Fr_, s0 - sw - 0.05, s1 + sw + 0.05, -0.01, p + 0.06, y0 - 0.08, y0);
}
function sash(cb: CB, Fr_: Fr, s: number, y: number, w: number, h: number, frame: THREE.Material, cols: number, rows: number, transom = 0, d = 0.18, glass: THREE.Material = glassMat('#323a40')) {
  cb.box(glass, Fr_, s - w / 2, s + w / 2, -d - 0.01, -d, y, y + h);
  const ft = 0.065, o0 = -d - 0.02, o1 = -d + 0.04;
  cb.box(frame, Fr_, s - w / 2, s - w / 2 + ft, o0, o1, y, y + h); cb.box(frame, Fr_, s + w / 2 - ft, s + w / 2, o0, o1, y, y + h);
  cb.box(frame, Fr_, s - w / 2, s + w / 2, o0, o1, y, y + ft); cb.box(frame, Fr_, s - w / 2, s + w / 2, o0, o1, y + h - ft, y + h);
  const hb = h - transom;
  if (transom) cb.box(frame, Fr_, s - w / 2, s + w / 2, o0, o1, y + hb - 0.035, y + hb + 0.035);
  for (let i = 1; i < cols; i++) { const ss = s - w / 2 + (w * i) / cols, mid = i * 2 === cols; cb.box(frame, Fr_, ss - (mid ? 0.04 : 0.018), ss + (mid ? 0.04 : 0.018), o0, o1 + 0.005, y, y + hb); }
  for (let j = 1; j < rows; j++) { const yy = y + (hb * j) / rows; cb.box(frame, Fr_, s - w / 2, s + w / 2, o0, o1 - 0.01, yy - 0.018, yy + 0.018); }
  if (transom) cb.box(frame, Fr_, s - 0.02, s + 0.02, o0, o1, y + hb, y + h);
}
type LeafKind = 'glazed2' | 'lattice2' | 'panels2' | 'bars2' | 'glazed1';
/** A door set back in its reveal: leaves with panels / glazing / lattice / bars set into them, optional transom. */
function leafDoor(cb: CB, Fr_: Fr, s: number, y: number, w: number, h: number, kind: LeafKind, leafCol: string, transom = 0, d = 0.22, glass: THREE.Material = glassMat('#2a3136')) {
  const leaf = paintMat(leafCol, 0.6, 0.05), dk = paintMat('#1b1a19', 0.9, 0), mould = paintMat(new THREE.Color(leafCol).multiplyScalar(0.72).getStyle(), 0.65, 0.05);
  cb.box(dk, Fr_, s - w / 2, s + w / 2, -d - 0.06, -d - 0.05, y, y + h);
  cb.box(paintMat('#cfc6b4', 0.85, 0), Fr_, s - w / 2 - 0.05, s + w / 2 + 0.05, -T, 0.16, y - 0.06, y + 0.02);
  const hb = h - transom;
  if (transom) {
    cb.box(leaf, Fr_, s - w / 2, s + w / 2, -d - 0.05, -d + 0.02, y + hb - 0.03, y + hb + 0.04);
    cb.box(glass, Fr_, s - w / 2, s + w / 2, -d - 0.04, -d - 0.03, y + hb, y + h);
    for (const f of [0.33, 0.67]) cb.box(leaf, Fr_, s - w / 2 + w * f - 0.02, s - w / 2 + w * f + 0.02, -d - 0.04, -d + 0.01, y + hb, y + h);
  }
  const n = kind === 'glazed1' ? 1 : 2, lw = w / n;
  for (let k = 0; k < n; k++) {
    const a0 = s - w / 2 + k * lw + 0.005, a1 = a0 + lw - 0.01;
    if (kind === 'panels2') {
      cb.box(leaf, Fr_, a0, a1, -d - 0.05, -d, y, y + hb);
      const mg = 0.09, ph = (hb - mg * 4) / 3;
      for (let j = 0; j < 3; j++) { const q0 = y + mg + j * (ph + mg); cb.box(mould, Fr_, a0 + mg - 0.02, a1 - mg + 0.02, -d, -d + 0.012, q0 - 0.02, q0 + ph + 0.02); cb.box(leaf, Fr_, a0 + mg, a1 - mg, -d, -d + 0.025, q0, q0 + ph); }
    } else if (kind === 'lattice2') {
      cb.box(leaf, Fr_, a0, a1, -d - 0.05, -d, y, y + hb);
      cb.box(dk, Fr_, a0 + 0.1, a1 - 0.1, -d, -d + 0.005, y + hb * 0.42, y + hb - 0.12);
      for (let i = 0; i < 6; i++) { const yy = y + hb * 0.42 + ((hb * 0.58 - 0.12) * (i + 0.5)) / 6; cb.box(leaf, Fr_, a0 + 0.1, a1 - 0.1, -d, -d + 0.02, yy - 0.015, yy + 0.015); }
      for (let i = 1; i < 4; i++) { const ss = a0 + 0.1 + ((a1 - a0 - 0.2) * i) / 4; cb.box(leaf, Fr_, ss - 0.015, ss + 0.015, -d, -d + 0.02, y + hb * 0.42, y + hb - 0.12); }
      cb.box(mould, Fr_, a0 + 0.1, a1 - 0.1, -d, -d + 0.015, y + 0.12, y + hb * 0.38);
    } else if (kind === 'bars2') {
      cb.box(paintMat('#2a2624', 0.9, 0), Fr_, a0, a1, -d - 0.05, -d - 0.04, y, y + hb);
      cb.box(leaf, Fr_, a0, a0 + 0.06, -d - 0.04, -d, y, y + hb); cb.box(leaf, Fr_, a1 - 0.06, a1, -d - 0.04, -d, y, y + hb);
      for (const yy of [0.05, hb / 2, hb - 0.06]) cb.box(leaf, Fr_, a0, a1, -d - 0.04, -d, y + yy - 0.03, y + yy + 0.03);
      for (let i = 1; i < 6; i++) { const ss = a0 + ((a1 - a0) * i) / 6; cb.box(leaf, Fr_, ss - 0.012, ss + 0.012, -d - 0.035, -d - 0.005, y, y + hb); }
    } else {
      const st = 0.08, kick = kind === 'glazed1' ? 0.15 : 0.55;
      cb.box(leaf, Fr_, a0, a0 + st, -d - 0.05, -d, y, y + hb); cb.box(leaf, Fr_, a1 - st, a1, -d - 0.05, -d, y, y + hb);
      cb.box(leaf, Fr_, a0, a1, -d - 0.05, -d, y + hb - st, y + hb); cb.box(leaf, Fr_, a0, a1, -d - 0.05, -d, y, y + kick);
      cb.box(glass, Fr_, a0 + st, a1 - st, -d - 0.04, -d - 0.03, y + kick, y + hb - st);
      for (const f of [0.35, 0.68]) { const yy = y + kick + (hb - kick - st) * f; cb.box(leaf, Fr_, a0 + st, a1 - st, -d - 0.04, -d - 0.01, yy - 0.02, yy + 0.02); }
    }
    const hs = n === 2 ? (k === 0 ? a1 - 0.07 : a0 + 0.07) : a1 - 0.1;
    cb.box(paintMat('#b9b5aa', 0.3, 0.9), Fr_, hs - 0.015, hs + 0.015, -d, -d + 0.04, y + 1.0, y + 1.16);
  }
}
function quoin(cb: CB, m: THREE.Material, Fr_: Fr, s0: number, s1: number, y0: number, y1: number, p = 0.06, course = 0.5) {
  cb.box(m, Fr_, s0, s1, -0.01, p, y0, y1);
  const joint = paintMat('#a49a84', 0.9, 0);
  for (let y = y0 + course; y < y1 - 0.1; y += course) cb.box(joint, Fr_, s0 - 0.002, s1 + 0.002, p, p + 0.004, y - 0.012, y + 0.012);
}
function shopGlass(cb: CB, Fr_: Fr, s0: number, s1: number, y0: number, y1: number, frame: THREE.Material, back: THREE.Material = interiorMat()) {
  cb.plane(back, Fr_, (s0 + s1) / 2, -T + 0.01, (y0 + y1) / 2, s1 - s0, y1 - y0);
  cb.box(new THREE.MeshStandardMaterial({ color: '#a9b8bf', transparent: true, opacity: 0.3, roughness: 0.05, metalness: 0.6, depthWrite: false }), Fr_, s0, s1, -0.205, -0.2, y0, y1);
  const ft = 0.05, fb = (a: number, b: number, c: number, d: number) => cb.box(frame, Fr_, a, b, -0.23, -0.17, c, d);
  fb(s0, s0 + ft, y0, y1); fb(s1 - ft, s1, y0, y1); fb(s0, s1, y0, y0 + ft); fb(s0, s1, y1 - ft, y1);
}
/** Roof over the range s0..s1, o 0..-d: hipped at the ends asked for, closed vertically (a gable) at the others. */
function rangeRoof2(cb: CB, tile: THREE.Material, s0: number, s1: number, d: number, yE: number, rise: number, hip0: boolean, hip1: boolean, ov = 0.4) {
  const p = (s: number, o: number, y: number) => { const [x, z] = F.W(s, o); return [x, y, z]; };
  const H = rise * ((d / 2 + ov) / (d / 2)), ye = yE + rise - H, yR = ye + H, oo = -d / 2;
  const sA = hip0 ? s0 - ov : s0, sB = hip1 ? s1 + ov : s1;
  const rA = hip0 ? s0 + d / 2 : s0, rB = hip1 ? s1 - d / 2 : s1;
  const r0 = p(rA, oo, yR), r1 = p(rB, oo, yR);
  const v = [
    ...p(sA, ov, ye), ...p(sB, ov, ye), ...r1, ...p(sA, ov, ye), ...r1, ...r0,
    ...p(sB, -d - ov, ye), ...p(sA, -d - ov, ye), ...r0, ...p(sB, -d - ov, ye), ...r0, ...r1,
  ];
  if (hip0) v.push(...p(sA, -d - ov, ye), ...p(sA, ov, ye), ...r0);
  if (hip1) v.push(...p(sB, ov, ye), ...p(sB, -d - ov, ye), ...r1);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.computeVertexNormals();
  cb.b.add(tile, g);
  return yR;
}

// ======================================================================= nº 199-207
function buildA(cb: CB, g0: number) {
  const y = (v: number) => g0 + v;
  const wallM = plasterMat('#f5f4f0'), stone = stoneMat('#e4d7bb'), stoneStain = stoneMat('#d8c39c');
  const cornice = paintMat('#f3f2ee', 0.6, 0), tile = tileMat('#cf7a52'), iron = paintMat('#202524', 0.55, 0.45), panel = scrollMat('#202524');
  const frame = paintMat('#6e4231', 0.6, 0.05), EAVE = 7.15;
  const WW = 1.1, WS = 3.9, WH = 2.55;
  const FS = Fr.on(F.W(A0, -AD), F.W(A0, 0));                    // the Rua Dr. Manuel d'Arriaga end (out = south)
  // ground-floor openings (2026)
  const gO: [number, number, number][] = [[AB[0], 1.3, 2.6], [AB[1], 1.3, 2.6], [AB[2], 1.3, 2.6], [AB[3], 2.3, 2.9], [AB[4], 1.3, 2.75], [AB[5], 1.15, 2.6], [AB[6], 1.2, 2.6]];
  const holes: Hole[] = [
    ...AB.map((s) => rect(s - WW / 2, s + WW / 2, y(WS), y(WS + WH))),
    ...gO.map(([s, w, h]) => rect(s - w / 2, s + w / 2, y(0), y(h))),
    rect(AB[5] + 0.85, AB[5] + 2.0, y(0.7), y(2.45)),               // Desportos Vasques' window
  ];
  wall(cb, wallM, F, A0, A1, y(-0.6), y(EAVE), holes);
  wall(cb, wallM, FS, 0, AD - T, y(-0.6), y(EAVE), [rect(AD - 3.6, AD - 2.3, y(0.9), y(2.4)), rect(AD - 3.5, AD - 2.4, y(WS + 0.4), y(WS + WH))]);
  cb.mass(plasterMat('#ecebe6'), ccw([F.W(A0 + T, -T), F.W(A1, -T), F.W(A1, -AD), F.W(A0 + T, -AD)]), y(-0.6), y(EAVE));
  // plinth (ochre-stained limestone), the corner quoin, the eave
  cb.box(stoneStain, F, A0, A1, -0.01, 0.05, y(-0.3), y(0.55));
  cb.box(stoneStain, FS, 0, AD, -0.01, 0.05, y(-0.3), y(0.55));
  quoin(cb, stone, F, A0, A0 + 0.7, y(0.55), y(EAVE - 0.3), 0.07);
  quoin(cb, stone, FS, AD - 0.7, AD, y(0.55), y(EAVE - 0.3), 0.07);
  beirado(cb, F, A0, A1, y(EAVE), cornice, tile);
  beirado(cb, FS, 0, AD, y(EAVE), cornice, tile);
  // upper floor: French windows (white inner shutters closed) in limestone frames, Juliet balconies
  AB.forEach((s, k) => {
    surround(cb, stone, F, s, y(WS), WW, WH, 0.22, 0.07, 0.06);
    sash(cb, F, s, y(WS), WW, WH, frame, 2, 1, 0.55, 0.16, shutterGlass());
    balcony(cb, F, s, k === 3 ? 2.7 : 1.9, y(WS), k === 3 ? 0.55 : 0.45, stone, iron, panel);
  });
  // ground floor, south -> north
  const gs = (s: number, w: number, h: number) => surround(cb, stoneStain, F, s, y(0), w, h, 0.22, 0.07, 0.08);
  gs(AB[0], 1.3, 2.6); leafDoor(cb, F, AB[0], y(0), 1.3, 2.6, 'bars2', '#2e4a37');
  gs(AB[1], 1.3, 2.6); cb.plane(plyMat(), F, AB[1], -0.18, y(1.3), 1.3, 2.6);
  cb.box(paintMat('#1b1a19', 0.9, 0), F, AB[1] - 0.65, AB[1] + 0.65, -0.21, -0.2, y(0), y(2.6));
  gs(AB[2], 1.3, 2.6); leafDoor(cb, F, AB[2], y(0), 1.3, 2.6, 'panels2', '#3d6047');
  cb.box(paintMat('#e8e7e2', 0.6, 0.1), F, (AB[0] + AB[1]) / 2 - 0.4, (AB[0] + AB[1]) / 2 + 0.4, 0, 0.32, y(0), y(0.95));     // electrical cabinet
  cb.solid(F, (AB[0] + AB[1]) / 2 - 0.4, (AB[0] + AB[1]) / 2 + 0.4, 0, 0.32, y(0), y(0.95));
  // the gutted centre doorway: ragged reveal, the tarpaulin hung over it
  cb.box(paintMat('#2a2623', 0.95, 0), F, AB[3] - 1.15, AB[3] + 1.15, -T + 0.01, -T + 0.02, y(0), y(2.9));
  for (const e of [-1, 1]) cb.box(paintMat('#b7a58a', 0.95, 0), F, AB[3] + e * 1.15 - 0.12, AB[3] + e * 1.15 + 0.12, -0.02, 0.04, y(0), y(2.95));
  const tarp = new THREE.PlaneGeometry(2.4, 2.8, 12, 1); const pos = tarp.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) pos.setZ(i, 0.06 * Math.sin(pos.getX(i) * 7.5));
  tarp.computeVertexNormals();
  cb.geo(tarpMat(), tarp, F, AB[3], 0.08, y(1.45));
  // Campismo e Caravanismo: glazed double door with a transom, the rolled-up awning (its name on the valance)
  gs(AB[4], 1.3, 2.75); leafDoor(cb, F, AB[4], y(0), 1.3, 2.75, 'glazed2', '#f1f0ec', 0.55, 0.22, interiorMat());
  cb.box(paintMat('#ecebe6', 0.5, 0.2), F, AB[4] - 1.2, AB[4] + 1.2, 0, 0.24, y(3.0), y(3.25));
  cb.plane(new THREE.MeshStandardMaterial({ map: campValance(), roughness: 0.8 }), F, AB[4], 0.245, y(3.1), 2.4, 0.2);
  // Desportos Vasques: green-framed glass door and its shop window; the corner shop's glazed door
  gs(AB[5], 1.15, 2.6); leafDoor(cb, F, AB[5], y(0), 1.15, 2.6, 'glazed1', '#2f4b3a', 0.4, 0.22, interiorMat());
  surround(cb, stoneStain, F, AB[5] + 1.425, y(0.7), 1.15, 1.75, 0.18, 0.06, 0, true);
  shopGlass(cb, F, AB[5] + 0.85, AB[5] + 2.0, y(0.7), y(2.45), paintMat('#2f4b3a', 0.5, 0.2));
  gs(AB[6], 1.2, 2.6); leafDoor(cb, F, AB[6], y(0), 1.2, 2.6, 'glazed1', '#e9e8e3', 0.4, 0.22, interiorMat());
  cb.box(paintMat('#ecebe6', 0.5, 0.2), F, AB[5] - 0.9, AB[6] + 0.9, 0, 0.22, y(3.0), y(3.22));          // rolled-up awnings
  // the Rua Dr. Manuel d'Arriaga end: a stone-framed window downstairs, a French window upstairs
  surround(cb, stone, FS, AD - 2.95, y(0.9), 1.3, 1.5, 0.2, 0.06, 0.06, true);
  sash(cb, FS, AD - 2.95, y(0.9), 1.3, 1.5, frame, 2, 2, 0, 0.18, shutterGlass());
  surround(cb, stone, FS, AD - 2.95, y(WS + 0.4), 1.1, WH - 0.4, 0.22, 0.07, 0.06, true);
  sash(cb, FS, AD - 2.95, y(WS + 0.4), 1.1, WH - 0.4, frame, 2, 1, 0.5, 0.16, shutterGlass());
  // roof: hipped at the south end, against Café Cabo Verde's wall at the north; dormers over bays 2, 4, 6
  rangeRoof2(cb, tile, A0, A1, AD, y(EAVE + 0.07), 2.85, true, false, 0.42);
  for (const s of [AB[1], AB[3], AB[5]]) dormer(cb, s, y(EAVE - 0.3), wallM, cornice, tile, frame);
  // chimney
  cb.box(wallM, F, 33.0, 33.5, -4.6, -4.1, y(9.0), y(10.7));
  cb.box(wallM, F, 32.9, 33.6, -4.7, -4.0, y(10.7), y(10.85));
}
/** White dormer standing on the wall line: cheeks, a cornice, a 2 x 2 sash, hipped tile cap. */
function dormer(cb: CB, s: number, y0: number, white: THREE.Material, cornice: THREE.Material, tile: THREE.Material, frame: THREE.Material) {
  const w = 1.85, d = 2.6, h = 2.05;
  cb.box(white, F, s - w / 2, s + w / 2, -d, 0.02, y0, y0 + h);
  cb.box(cornice, F, s - w / 2 - 0.08, s + w / 2 + 0.08, -d, 0.12, y0 + h - 0.14, y0 + h);
  surround(cb, cornice, F.sub(0, 0.02, 0), s, y0 + 0.75, 0.9, 1.05, 0.1, 0.03);
  sash(cb, F.sub(0, 0.02, 0), s, y0 + 0.75, 0.9, 1.05, frame, 2, 2, 0, -0.05, glassMat('#3a4248'));
  cb.geo(tile, hipRoof(w + 0.1, d, 0.95, 0.24), F, s, -d / 2 + 0.02, y0 + h);
}

// ======================================================================= Café Cabo Verde
function buildB(cb: CB, g0: number) {
  const y = (v: number) => g0 + v;
  const wallM = plasterMat('#f6f5f1'), stone = stoneMat('#e2cfa6'), stoneLt = stoneMat('#e6dccb');
  const cornice = paintMat('#f3f2ee', 0.6, 0), mansard = tileMat('#b45b44'), tile = tileMat('#c87250');
  const green = paintMat('#1f3b2d', 0.5, 0.2), iron = paintMat('#1f3b2d', 0.5, 0.45), panel = scrollMat('#1f3b2d');
  const EAVE = 8.1, WS = 4.05, WW = 1.28, WH = 2.95;
  const FN = Fr.on(F.W(B1, 0), F.W(B1, -BD));                   // the north face (over the garden wall), out = north
  const gO: [number, number, number][] = [[BB[0], 1.3, 2.7], [BB[1], 2.1, 2.85], [BB[2], 1.35, 2.85]];
  wall(cb, wallM, F, B0, B1, y(-0.6), y(EAVE), [...BB.map((s) => rect(s - WW / 2, s + WW / 2, y(WS), y(WS + WH))), ...gO.map(([s, w, h]) => rect(s - w / 2, s + w / 2, y(0), y(h)))]);
  wall(cb, wallM, FN, T, BD, y(-0.6), y(EAVE), [rect(3.2, 4.4, y(WS + 0.3), y(WS + WH)), rect(7.6, 8.8, y(WS + 0.3), y(WS + WH))]);
  cb.mass(plasterMat('#ecebe6'), ccw([F.W(B0, -T), F.W(B1 - T, -T), F.W(B1 - T, -BD), F.W(B0, -BD)]), y(-0.6), y(EAVE));
  // the rear wing and the part behind nº 207 (plain, behind the street walls)
  cb.mass(plasterMat('#e9e8e2'), ccw([F.W(58.4, -BD), F.W(63.9, -BD), F.W(63.9, -15.7), F.W(58.4, -15.7)]), y(-0.6), y(6.4));
  cb.mass(plasterMat('#e9e8e2'), ccw([F.W(46.7, -AD), F.W(B0, -AD), F.W(B0, -14.55), F.W(46.7, -14.55)]), y(-0.6), y(7.0));
  cb.geo(tileMat('#a8684e'), hipRoof(63.9 - 58.4, 15.7 - BD, 0.9, 0.3), F, (58.4 + 63.9) / 2, -(BD + 15.7) / 2, y(6.4));
  cb.mass(paintMat('#c9c3b8', 0.95, 0), ccw([F.W(46.7, -AD), F.W(B0, -AD), F.W(B0, -14.55), F.W(46.7, -14.55)]), y(7.0), y(7.04), false);
  // plinth, the rusticated pilasters at both ends (round the north corner too), eave
  cb.box(stoneLt, F, B0, B1, -0.01, 0.05, y(-0.3), y(0.5));
  for (const [a, b] of [[B0, B0 + 0.75], [B1 - 0.8, B1]]) { quoin(cb, stone, F, a, b, y(0.5), y(EAVE - 0.35), 0.1, 0.55); cb.box(stone, F, a - 0.05, b + 0.05, -0.01, 0.16, y(EAVE - 0.45), y(EAVE - 0.3)); }
  quoin(cb, stone, FN, 0, 0.8, y(0.5), y(EAVE - 0.35), 0.1, 0.55);
  beirado(cb, F, B0, B1, y(EAVE), cornice, tile);
  beirado(cb, FN, 0, BD, y(EAVE), cornice, tile);
  // upper floor: tall green-framed French windows in scalloped limestone surrounds, green balconies, the azulejo
  const crest = (Fr_: Fr, s: number, yTop: number, w: number) => {
    // a lambrequin head: the lintel rises in two concave curves to a peak, with little volutes at the ends
    const pts: [number, number][] = [[s - w / 2, yTop - 0.05], [s + w / 2, yTop - 0.05], [s + w / 2, yTop + 0.12]];
    for (let i = 1; i <= 10; i++) { const t = i / 10; pts.push([s + w / 2 - (w / 2) * t, yTop + 0.12 + 0.28 * t * t]); }
    for (let i = 1; i <= 10; i++) { const t = 1 - i / 10; pts.push([s - (w / 2) * (1 - t), yTop + 0.12 + 0.28 * t * t]); }
    slab(cb, stoneLt, Fr_, pts, -0.01, 0.08);
    for (const e of [-1, 1]) cb.cyl(stoneLt, Fr_, s + e * (w / 2 - 0.05), 0.05, 0.07, 0.07, yTop + 0.1, yTop + 0.2, 8);
  };
  BB.forEach((s) => {
    surround(cb, stoneLt, F, s, y(WS), WW, WH, 0.2, 0.07);
    crest(F, s, y(WS + WH + 0.2), WW + 0.4);
    sash(cb, F, s, y(WS), WW, WH, green, 2, 2, 0.75, 0.16, curtainGlass());
    balcony(cb, F, s, WW + 0.85, y(WS), 0.42, stoneLt, iron, panel);
  });
  cb.plane(azulejoTex(), F, (BB[1] + BB[2]) / 2, 0.012, y(6.35), 0.34, 0.34).rotation.z = Math.PI / 4;
  // the north face's two windows (seen over the garden wall)
  for (const s of [3.8, 8.2]) { surround(cb, stoneLt, FN, s, y(WS + 0.3), 1.2, WH - 0.3, 0.2, 0.07); crest(FN, s, y(WS + WH + 0.2), 1.6); sash(cb, FN, s, y(WS + 0.3), 1.2, WH - 0.3, green, 2, 2, 0.7, 0.16, curtainGlass()); }
  // ground floor: the green lattice double door, the café's open shopfront, its glazed door; the rolled-up awning
  surround(cb, stoneLt, F, BB[0], y(0), 1.3, 2.7, 0.2, 0.07, 0.06);
  leafDoor(cb, F, BB[0], y(0), 1.3, 2.7, 'lattice2', '#1f3b2d');
  surround(cb, stoneLt, F, BB[1], y(0), 2.1, 2.85, 0.22, 0.07, 0.06);
  cb.plane(cafeMat(), F, BB[1], -T + 0.01, y(1.425), 2.1, 2.85);
  cb.box(green, F, BB[1] - 1.05, BB[1] - 0.95, -0.25, -0.15, y(0), y(2.85)); cb.box(green, F, BB[1] + 0.95, BB[1] + 1.05, -0.25, -0.15, y(0), y(2.85));
  cb.box(green, F, BB[1] - 1.05, BB[1] + 1.05, -0.25, -0.15, y(2.4), y(2.48));
  cb.box(paintMat('#cfc6b4', 0.85, 0), F, BB[1] - 1.1, BB[1] + 1.1, -T, 0.16, y(-0.06), y(0.02));
  surround(cb, stoneLt, F, BB[2], y(0), 1.35, 2.85, 0.2, 0.07, 0.06);
  leafDoor(cb, F, BB[2], y(0), 1.35, 2.85, 'glazed1', '#1f3b2d', 0.55, 0.22, interiorMat());
  cb.box(paintMat('#ecebe6', 0.5, 0.2), F, BB[1] - 1.3, BB[2] + 0.9, 0, 0.24, y(3.0), y(3.25));
  // mansard: steep tile slopes to 12.3 m, a low hip to the 13.5 m ridge; dormers to the avenue and to the north
  const d = BD, y1 = y(EAVE + 0.1), y2 = y(12.3), y3 = y(13.5), inset = 1.75;
  const q = (s: number, o: number, yy: number) => { const [x, z] = F.W(s, o); return [x, yy, z]; };
  const c0 = [B0, 0.15], c1 = [B1 + 0.15, 0.15], c2 = [B1 + 0.15, -d - 0.15], c3 = [B0, -d - 0.15];
  const i0 = [B0 + inset * 0.2, -inset], i1 = [B1 - inset, -inset], i2 = [B1 - inset, -d + inset], i3 = [B0 + inset * 0.2, -d + inset];
  const v: number[] = [];
  const quad = (a: number[], b: number[], ya: number, yb: number, c: number[], e: number[]) => v.push(...q(a[0], a[1], ya), ...q(b[0], b[1], ya), ...q(c[0], c[1], yb), ...q(a[0], a[1], ya), ...q(c[0], c[1], yb), ...q(e[0], e[1], yb));
  quad(c0, c1, y1, y2, i1, i0);                                             // front
  quad(c1, c2, y1, y2, i2, i1);                                             // north
  quad(c2, c3, y1, y2, i3, i2);                                             // back
  quad(c3, c0, y1, y2, i0, i3);                                             // south (against nº 207)
  const rS0 = B0 + inset * 0.2 + (d - 2 * inset) / 2, rS1 = B1 - inset - (d - 2 * inset) / 2;
  v.push(...q(i0[0], i0[1], y2), ...q(i1[0], i1[1], y2), ...q(rS1, -d / 2, y3), ...q(i0[0], i0[1], y2), ...q(rS1, -d / 2, y3), ...q(rS0, -d / 2, y3));
  v.push(...q(i2[0], i2[1], y2), ...q(i3[0], i3[1], y2), ...q(rS0, -d / 2, y3), ...q(i2[0], i2[1], y2), ...q(rS0, -d / 2, y3), ...q(rS1, -d / 2, y3));
  v.push(...q(i1[0], i1[1], y2), ...q(i2[0], i2[1], y2), ...q(rS1, -d / 2, y3));
  v.push(...q(i3[0], i3[1], y2), ...q(i0[0], i0[1], y2), ...q(rS0, -d / 2, y3));
  const mg = new THREE.BufferGeometry(); mg.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); mg.computeVertexNormals();
  const mm = mansard.clone(); mm.side = THREE.DoubleSide; cb.b.setUV(mm, 1.2);
  cb.b.add(mm, mg);
  // the hip on the corner (the photos show a tiled arris rising from the corner): a ridge piece along each hip
  for (const [a, b] of [[c0, i0], [c1, i1], [c2, i2]] as number[][][]) {
    const P0 = new THREE.Vector3(...(q(a[0], a[1], y1) as [number, number, number])), P1 = new THREE.Vector3(...(q(b[0], b[1], y2) as [number, number, number]));
    const g = new THREE.CylinderGeometry(0.09, 0.09, P0.distanceTo(P1), 6); g.translate(0, P0.distanceTo(P1) / 2, 0);
    const m4 = new THREE.Matrix4().lookAt(P1, P0, new THREE.Vector3(0, 1, 0)).multiply(new THREE.Matrix4().makeRotationX(Math.PI / 2)); m4.setPosition(P0);
    cb.b.add(tile, g, m4);
  }
  const mDormer = (Fr_: Fr, s: number) => {
    const w = 1.45, dd = 1.9, yb = y(EAVE + 0.15), yt = y(EAVE + 2.25);
    cb.box(wallM, Fr_, s - w / 2, s + w / 2, -0.55 - dd, -0.55, yb, yt);
    cb.box(green, Fr_, s - w / 2, s - w / 2 + 0.12, -0.56, -0.5, yb, yt); cb.box(green, Fr_, s + w / 2 - 0.12, s + w / 2, -0.56, -0.5, yb, yt);
    cb.box(cornice, Fr_, s - w / 2 - 0.06, s + w / 2 + 0.06, -0.6, -0.45, yt - 0.14, yt);
    sash(cb, Fr_.sub(0, -0.5, 0), s, y(EAVE + 0.55), 0.85, 1.25, cornice, 2, 2, 0, -0.03, glassMat('#3a4248'));
    cb.box(green, Fr_.sub(0, -0.5, 0), s - 0.48, s + 0.48, -0.01, 0.03, y(EAVE + 0.5), y(EAVE + 0.55));
    cb.geo(tile, hipRoof(w + 0.1, dd, 0.75, 0.22), Fr_, s, -0.55 - dd / 2, yt);
  };
  for (const s of BB) mDormer(F, s);
  for (const s of [3.4, 6.5, 9.6]) mDormer(FN, s);
}

// ======================================================================= garden of nº 215
function buildC(cb: CB, g0: number) {
  const y = (v: number) => g0 + v;
  const wm = wallWash(); cb.b.setUV(wm, 4);
  const coping = paintMat('#e6e4de', 0.8, 0), door = '#2e4a37';
  const FN = Fr.on(F.W(G1, 0), F.W(G1, -GW));                   // the side street, out = north
  const FW = Fr.on(F.W(G1, -GW), F.W(51.62, -GW));              // Rua da Princesa, out = west
  // the avenue wall: lower tier 2.6 m with a sloped coping, the parapet set back over it to 3.65 m; the green door
  const dS = 73.25;
  slab(cb, wm, F, rect(B1, G1, y(-0.6), y(2.6)), -0.45, 0.45, [rect(dS - 0.6, dS + 0.6, y(0), y(1.95))]);
  cb.solid(F, B1, G1, -0.45, 0, y(-0.6), y(3.65));
  const cop = new THREE.BufferGeometry(); const p = (s: number, o: number, yy: number) => { const [x, z] = F.W(s, o); return [x, yy, z]; };
  cop.setAttribute('position', new THREE.Float32BufferAttribute([...p(B1, 0.06, y(2.6)), ...p(G1, 0.06, y(2.6)), ...p(G1, -0.3, y(2.85)), ...p(B1, 0.06, y(2.6)), ...p(G1, -0.3, y(2.85)), ...p(B1, -0.3, y(2.85))], 3)); cop.computeVertexNormals();
  cb.b.add(coping, cop);
  cb.box(coping, F, B1, G1, -0.02, 0.07, y(2.5), y(2.6));
  cb.box(wm, F, B1, G1, -0.55, -0.3, y(2.85), y(3.55));
  cb.box(coping, F, B1, G1, -0.58, -0.25, y(3.55), y(3.65));
  surround(cb, coping, F, dS, y(0), 1.2, 1.95, 0.15, 0.05);
  leafDoor(cb, F, dS, y(0), 1.2, 1.95, 'panels2', door, 0, 0.3);
  // the sloped buttress against the café's corner
  slab(cb, wm, Fr.on(F.W(B1, 0.5), F.W(B1 + 1.2, 0.5)), [[0, y(0)], [1.2, y(0)], [0, y(1.4)]], -0.5, 0.5);
  // round the corner and along the side street, then Rua da Princesa (plain, the same height)
  const side = (Fr_: Fr, a: number, b: number) => { cb.box(wm, Fr_, a, b, -0.45, 0, y(-0.6), y(3.55)); cb.solid(Fr_, a, b, -0.45, 0, y(-0.6), y(3.55)); cb.box(coping, Fr_, a, b, -0.5, 0.05, y(3.55), y(3.65)); };
  side(FN, 0, GW);
  side(FW, 0, G1 - 73.6);                                            // north of the outbuilding
  side(FW, G1 - 64.4, G1 - 51.62);                                   // south of it, to nº 207's back
  // the outbuilding on Rua da Princesa (LiDAR 3.8 m; no photo of it: plain walls, flat roof)
  const ob = ccw([F.W(64.4, -15.6), F.W(73.6, -15.6), F.W(73.6, -GW), F.W(64.4, -GW)]);
  cb.mass(plasterMat('#ecebe6'), ob, y(-0.6), y(3.8));
  cb.mass(paintMat('#bdb6aa', 0.95, 0), ob, y(3.8), y(3.95), false);
  // the garden floor (paving / earth) inside the walls
  cb.mass(paintMat('#8d8471', 0.98, 0), ccw([F.W(B1, -0.45), F.W(G1 - 0.45, -0.45), F.W(G1 - 0.45, -GW + 0.45), F.W(73.6, -GW + 0.45), F.W(73.6, -15.6), F.W(64.4, -15.6), F.W(64.4, -GW + 0.45), F.W(58.4, -GW + 0.45), F.W(58.4, -15.7), F.W(B1, -15.7)]), y(-0.2), y(0.25), false);
}

function build(cb: CB) {
  front(F.W(A0, 0), F.W(G1, 0), [F.W(A0, 0), F.W(G1, 0), F.W(G1, -8), F.W(A0, -8)]);
  const gA = Math.min(cb.ground(F.W(A0 + 1, 1)), cb.ground(F.W(38, 1)), cb.ground(F.W(A1 - 1, 1)), cb.ground(F.W(A0 - 1, -4)));
  const gB = Math.min(cb.ground(F.W(B0 + 1, 1)), cb.ground(F.W(B1 - 1, 1)));
  const gC = Math.min(cb.ground(F.W(B1 + 1, 1)), cb.ground(F.W(G1 - 1, 1)), cb.ground(F.W(G1 + 1, -10)));
  buildA(cb, gA);
  buildB(cb, gB);
  buildC(cb, gC);
  photoLamps(cb, gA, gB);
}

/** The lamps on these fronts in the photos (their light comes from roadFixes PHOTO_WALL_LAMPS, no model there): two
 *  black floodlights over Desportos Vasques, a small black wall lamp by the café's glazed door, and the small blue oval
 *  wall lights by the doors (one on the café's north pilaster, one between bays 1 and 2 of nº 199-207). */
function photoLamps(cb: CB, gA: number, gB: number) {
  const black = paintMat('#1a1b1d', 0.4, 0.55), blueGlass = new THREE.MeshStandardMaterial({ color: '#2f6fc0', roughness: 0.2, metalness: 0.1, emissive: '#16345c', emissiveIntensity: 0.25 });
  const rim = paintMat('#f2f2ee', 0.5, 0.2);
  for (const s of [48.7, 49.2]) {                         // floodlights: wall plate, arm, the tilted head
    cb.box(black, F, s - 0.06, s + 0.06, 0, 0.03, gA + 3.5, gA + 3.66);
    cb.box(black, F, s - 0.02, s + 0.02, 0.03, 0.14, gA + 3.56, gA + 3.6);
    cb.box(black, F, s - 0.1, s + 0.1, 0.12, 0.26, gA + 3.5, gA + 3.66);
  }
  // the café's small black wall lamp: a plate and a little square lantern
  cb.box(black, F, 60.55, 60.65, 0, 0.03, gB + 2.75, gB + 3.05);
  cb.box(black, F, 60.52, 60.68, 0.03, 0.2, gB + 2.78, gB + 2.98);
  // blue ovals: a white rim and a domed blue glass
  const dome = new THREE.SphereGeometry(0.5, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(Math.PI / 2);
  for (const [sv, g, h] of [[63.7, gB, 2.9], [32.6, gA, 2.6]] as const) {
    cb.box(rim, F, sv - 0.11, sv + 0.11, 0, 0.025, g + h - 0.15, g + h + 0.15);
    cb.geo(blueGlass, dome, F, sv, 0.025, g + h, 0, 0.18, 0.27, 0.12);
  }
}

const mod: RefModule = {
  name: 'c2-avenida-199-215',
  ids: [286087791, 374256590, 374256591, 374256592, 374256593, 286087792, 374256594, 374256595, 286087794, 374256596],
  build,
};
export default mod;
