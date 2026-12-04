// Avenida da República 175-197 (the riverfront between Rua Conselheiro Frederico Ramirez and Rua Dr. Manuel
// d'Arriaga), rebuilt from Diogo's Street View photos (2018-09 .. 2026-05) and Look Around (2019-04), on the 2024
// LiDAR wall line: the OSM/align fronts here are a comb of porch "houses" ~1.6-2 m out on the pavement (the LiDAR
// sees nothing standing there); the real front is one straight line, x = 57.95 + 0.263 (z + 150), for both buildings.
//  - Casa Centenária (OSM 286066328 + 286066327, nº 189-197): the two-storey Pombaline palace on the corner of Rua
//    Dr. Manuel d'Arriaga. Avenue front 26.6 m, 7 bays at 3.6 m: a centre group of 3 (the long wrought-iron balcony,
//    the main door between white Tuscan pilasters, three "pagoda" dormers with lunettes behind the balustrade) and
//    2 bays either side on single balconies; French windows in cream stone surrounds under triangular pediments;
//    stone pilasters at the corners and either side of the centre group; string course, full entablature and a
//    balustrade with ball finials over the piers. Ground floor: glazed brown doors in stone surrounds, the window
//    and the Casa Nordika shop (white awning) at the south end. Weathered limewash with the blue-grey wash coming
//    through. The Rua Dr. Manuel d'Arriaga side (21.5 m, to Rua da Princesa): the same entablature and balustrade,
//    rusticated quoins, six windows with eared lintels over stone-framed ground-floor windows and a door.
//  - Nº 175-187 (OSM 286066320): the renovated white house south of it: 7 bays at 3.65 m, French windows with
//    segmental heads in stone surrounds on white Juliet balconies, ground floor (2026): the Mobile House shop, the
//    green glazed double door, Engel & Völkers between its two display windows, the shop behind a folding grille,
//    two dark-green gallery doors and the green double door; stone plinth and quoin, moulded eave under a tiled hip
//    roof with three white dormers (LiDAR: s -30.8 / -23.7 / -16.3, tops 10.5 m), a chimney.
//  - The porch "houses" of the comb (286066329-334, 286074297, 286078590/591, 286087790) are not drawn.
// The street walls are real slabs with the openings cut through them (windows and doors sit back in their reveals).
import * as THREE from 'three';
import { CB, Fr, type P, ccw, front, glassMat, paintMat, plasterMat, stoneMat, textTex, tileMat, hipRoof } from './kit';
import type { RefModule } from './index';

// ======================================================================= frame and measures
// s runs north along the avenue front (0 at A), o is out of the wall (east, to the river).
const A: P = [57.95, -149.99], U: P = [-0.2543, -0.9671];
const F = new Fr(A[0], A[1], U[0], U[1]);
// Casa Centenária: front range, north range (to Rua da Princesa), the back strip between them (286066327)
const C0 = -10.1, C1 = 15.95, CD = 7.6, NR0 = 12.0, NRW = 21.5, BK0 = -3.4, BKW = 11.8;
// nº 175-187
const W0 = -36.65, WD = 5.65;
const T = 0.4;                                   // street wall thickness (the reveals)

const rng = (seed: number) => () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const lazy = <T>(f: () => T) => { let v: T | null = null; return () => (v ??= f()); };
type Hole = [number, number][];
const rect = (s0: number, s1: number, y0: number, y1: number): Hole => [[s0, y0], [s1, y0], [s1, y1], [s0, y1]];

// ======================================================================= textures / materials
/** Old limewash: off-white, the grey-blue under-coat and a few ochre stains showing through in patches. */
const washTex = (base: string, amount: number, seed: number, rgb: [number, number, number]) => {
  const t = textTex(512, 512, (x) => {
    const r = rng(seed);
    x.fillStyle = base; x.fillRect(0, 0, 512, 512);
    for (let k = 0; k < 140 * amount; k++) {
      const cx = r() * 512, cy = r() * 512, rad = 6 + r() * 34;
      const g = x.createRadialGradient(cx, cy, 0, cx, cy, rad);
      const c = r() < 0.8 ? `rgba(${rgb[0] + r() * 25},${rgb[1] + r() * 20},${rgb[2] + r() * 15},` : 'rgba(205,188,150,';
      g.addColorStop(0, c + (0.18 + r() * 0.2) + ')'); g.addColorStop(0.6, c + '0.08)'); g.addColorStop(1, c + '0)');
      x.fillStyle = g; x.beginPath(); x.ellipse(cx, cy, rad, rad * (0.5 + r() * 0.9), r() * 3, 0, Math.PI * 2); x.fill();
    }
    for (let k = 0; k < 3000; k++) { const v = 205 + r() * 50; x.fillStyle = `rgba(${v},${v},${v - 6},0.22)`; x.fillRect(r() * 512, r() * 512, 1 + r() * 3, 1 + r() * 3); }
    for (let k = 0; k < 40; k++) { x.fillStyle = `rgba(${rgb[0]},${rgb[1]},${rgb[2]},0.08)`; x.fillRect(r() * 512, r() * 380, 2 + r() * 4, 40 + r() * 120); }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return new THREE.MeshStandardMaterial({ map: t, roughness: 0.92, metalness: 0 });
};
const frontWash = lazy(() => washTex('#efeadc', 1.7, 11, [138, 148, 156]));
const sideWash = lazy(() => washTex('#e4e3de', 1.8, 23, [128, 136, 142]));

/** Cast-iron balcony panel (one ~0.9 m bay): frame, bars, lyres of C-scrolls, rosettes; transparent elsewhere. */
const scrollCache = new Map<string, THREE.Material>();
function scrollMat(col: string, rich: boolean): THREE.Material {
  const key = col + rich;
  let m = scrollCache.get(key);
  if (m) return m;
  const t = textTex(256, 256, (x) => {
    x.clearRect(0, 0, 256, 256); x.strokeStyle = col; x.fillStyle = col; x.lineCap = 'round';
    x.lineWidth = 9; x.beginPath(); x.moveTo(0, 5); x.lineTo(256, 5); x.moveTo(0, 251); x.lineTo(256, 251); x.moveTo(3, 0); x.lineTo(3, 256); x.moveTo(253, 0); x.lineTo(253, 256); x.stroke();
    if (rich) {
      x.lineWidth = 5; x.beginPath(); x.moveTo(0, 40); x.lineTo(256, 40); x.moveTo(0, 216); x.lineTo(256, 216); x.stroke();
      for (let i = 0; i < 8; i++) { x.beginPath(); x.arc(16 + i * 32, 22, 9, 0, Math.PI * 2); x.stroke(); x.beginPath(); x.arc(16 + i * 32, 234, 9, 0, Math.PI * 2); x.stroke(); }
      x.lineWidth = 4;
      for (const cx of [64, 192]) {
        for (const sg of [-1, 1]) {
          x.beginPath(); x.moveTo(cx, 44); x.bezierCurveTo(cx + sg * 70, 60, cx + sg * 70, 125, cx + sg * 22, 128); x.stroke();
          x.beginPath(); x.arc(cx + sg * 30, 110, 16, 0, Math.PI * 2); x.stroke();
          x.beginPath(); x.moveTo(cx, 212); x.bezierCurveTo(cx + sg * 70, 196, cx + sg * 70, 131, cx + sg * 22, 128); x.stroke();
          x.beginPath(); x.arc(cx + sg * 30, 146, 16, 0, Math.PI * 2); x.stroke();
        }
        x.beginPath(); x.arc(cx, 128, 10, 0, Math.PI * 2); x.fill();
      }
      x.lineWidth = 5; x.beginPath(); x.moveTo(128, 40); x.lineTo(128, 216); x.stroke();
    } else {
      x.lineWidth = 4;
      for (const X of [64, 128, 192]) { x.beginPath(); x.moveTo(X, 0); x.lineTo(X, 256); x.stroke(); }
      x.lineWidth = 4;
      for (const cx of [64, 192]) for (const sg of [-1, 1]) {
        x.beginPath(); x.moveTo(cx, 60); x.bezierCurveTo(cx + sg * 55, 40, cx + sg * 60, 120, cx + sg * 15, 128); x.stroke();
        x.beginPath(); x.moveTo(cx, 196); x.bezierCurveTo(cx + sg * 55, 216, cx + sg * 60, 136, cx + sg * 15, 128); x.stroke();
      }
    }
  });
  m = new THREE.MeshStandardMaterial({ map: t, transparent: true, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.55, metalness: 0.45 });
  scrollCache.set(key, m);
  return m;
}

/** Old sash glass with the white net curtains behind it (Casa Centenária's windows and doors). */
const curtainMat = lazy(() => new THREE.MeshStandardMaterial({ map: textTex(128, 256, (x) => {
  const g = x.createLinearGradient(0, 0, 128, 0); g.addColorStop(0, '#6f777c'); g.addColorStop(0.5, '#a3a8a8'); g.addColorStop(1, '#666e73'); x.fillStyle = g; x.fillRect(0, 0, 128, 256);
  for (let i = 0; i < 128; i += 9) { x.fillStyle = 'rgba(255,255,255,0.12)'; x.fillRect(i, 0, 4, 256); }
  x.fillStyle = 'rgba(40,45,50,0.25)'; x.fillRect(0, 0, 128, 40);
}), roughness: 0.25, metalness: 0.15 }));
/** A dim interior behind glass. */
const interiorMat = lazy(() => new THREE.MeshStandardMaterial({ map: textTex(256, 256, (x) => {
  const g = x.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, '#2c2826'); g.addColorStop(1, '#4b443e'); x.fillStyle = g; x.fillRect(0, 0, 256, 256);
  const r = rng(4); for (let k = 0; k < 14; k++) { x.fillStyle = `rgba(${150 + r() * 90},${120 + r() * 80},${90 + r() * 60},0.25)`; x.fillRect(r() * 230, 60 + r() * 150, 10 + r() * 30, 20 + r() * 60); }
}), roughness: 0.9 }));
/** Towels and beach goods hanging in the souvenir shop's doors (Casa Nordika). */
const goodsMat = lazy(() => new THREE.MeshStandardMaterial({ map: textTex(512, 512, (x) => {
  x.fillStyle = '#2b2624'; x.fillRect(0, 0, 512, 512);
  const r = rng(31), cols = ['#d23b3b', '#2c7fc1', '#f0c23a', '#3c9a5b', '#e7e3da', '#7b3fa0', '#ee7d2e', '#1f2f6b', '#e85b9a'];
  for (let i = 0; i < 9; i++) { x.fillStyle = cols[i % cols.length]; const w = 50 + r() * 15; x.fillRect(i * 57, 20 + r() * 30, w, 300 + r() * 120); x.fillStyle = 'rgba(255,255,255,0.3)'; x.fillRect(i * 57 + 8, 120 + r() * 100, w - 16, 30 + r() * 40); }
  for (let i = 0; i < 12; i++) { x.fillStyle = cols[(i * 5) % cols.length]; x.fillRect(r() * 480, 380 + r() * 90, 40 + r() * 30, 30 + r() * 40); }
}), roughness: 0.9 }));

const nordikaValance = lazy(() => textTex(1024, 96, (x) => {
  x.fillStyle = '#f2f1ec'; x.fillRect(0, 0, 1024, 96);
  x.fillStyle = '#6b6b68'; x.textAlign = 'center'; x.textBaseline = 'middle';
  (x as unknown as { letterSpacing: string }).letterSpacing = '10px';
  x.font = '300 52px "Bahnschrift Light", "Bahnschrift", Arial'; x.fillText('CASA NORDIKA', 512, 52);
}));
const evTex = lazy(() => textTex(512, 64, (x) => {
  x.fillStyle = '#efefec'; x.fillRect(0, 0, 512, 64);
  x.fillStyle = '#1c1c1c'; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.font = '700 40px "Bahnschrift", Arial'; x.fillText('ENGEL', 165, 34); x.fillText('VÖLKERS', 360, 34);
  x.fillStyle = '#c8102e'; x.beginPath(); x.arc(256, 33, 14, 0, Math.PI * 2); x.fill();
}));
const azulejoTex = lazy(() => textTex(128, 128, (x) => {
  x.fillStyle = '#f3f3f0'; x.fillRect(0, 0, 128, 128);
  x.strokeStyle = '#2f5ea8'; x.lineWidth = 5; x.strokeRect(10, 10, 108, 108);
  x.fillStyle = '#2f5ea8'; x.beginPath(); x.moveTo(64, 22); x.lineTo(106, 64); x.lineTo(64, 106); x.lineTo(22, 64); x.closePath(); x.fill();
  x.fillStyle = '#f3f3f0'; x.beginPath(); x.arc(64, 64, 18, 0, Math.PI * 2); x.fill();
}));

// ======================================================================= helpers
/** Extrude a shape drawn in the frame's (s, y) plane out from o to o + depth (holes: inner (s, y) loops). */
function slab(cb: CB, m: THREE.Material, Fr_: Fr, pts: [number, number][], o: number, depth: number, holes: Hole[] = []) {
  const sh = new THREE.Shape(pts.map(([s, y]) => new THREE.Vector2(s, y)));
  for (const h of holes) sh.holes.push(new THREE.Path(h.map(([s, y]) => new THREE.Vector2(s, y))));
  cb.geo(m, new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: false, curveSegments: 12 }), Fr_, 0, o, 0);
}
/** A street wall: the slab s0..s1 x y0..y1, T thick (o -T..0), with the openings cut through it. */
function wall(cb: CB, m: THREE.Material, Fr_: Fr, s0: number, s1: number, y0: number, y1: number, holes: Hole[]) {
  slab(cb, m, Fr_, rect(s0, s1, y0, y1), -T, T, holes);
  cb.solid(Fr_, s0, s1, -T, 0, y0, y1);
}
/** Segmental arch from (a, ys) over the crown yc to (b, ys), grown by `grow`. */
function arc(a: number, b: number, ys: number, yc: number, grow = 0, n = 12): [number, number][] {
  const c = (b - a) / 2, r = yc - ys, R = (c * c + r * r) / (2 * r), m = (a + b) / 2, cy = yc - R, Rg = R + grow;
  const ta = Math.atan2(ys - cy, a - m), tb = Math.atan2(ys - cy, b - m);
  const out: [number, number][] = [];
  for (let i = 0; i <= n; i++) { const t = ta + ((tb - ta) * i) / n; out.push([m + Rg * Math.cos(t), cy + Rg * Math.sin(t)]); }
  return out;
}
/** The outline of an arch-headed opening (s centre, width w, from y0 up to the springing ys, crown yc). */
const archHole = (s: number, w: number, y0: number, ys: number, yc: number): Hole => [[s - w / 2, y0], [s + w / 2, y0], ...arc(s - w / 2, s + w / 2, ys, yc).reverse()];
/** Stacked mouldings: each layer [y0, y1, proud] over s0..s1 (a cornice, a string course). */
function moulding(cb: CB, m: THREE.Material, Fr_: Fr, s0: number, s1: number, layers: [number, number, number][], ext = 0) {
  for (const [y0, y1, p] of layers) cb.box(m, Fr_, s0 - p * ext, s1 + p * ext, -0.02, p, y0, y1);
}
let balusterG: THREE.BufferGeometry | null = null;
const baluster = () => balusterG ??= new THREE.LatheGeometry([[0.001, 0], [0.065, 0], [0.065, 0.04], [0.04, 0.07], [0.05, 0.13], [0.08, 0.25], [0.075, 0.31], [0.045, 0.37], [0.035, 0.4], [0.06, 0.43], [0.06, 0.46], [0.001, 0.46]].map(([r, y]) => new THREE.Vector2(r, y)), 8);
/** Stone balustrade on a parapet line: plinth, balusters, top rail; piers (with ball finials where asked). */
function balustrade(cb: CB, m: THREE.Material, Fr_: Fr, s0: number, s1: number, o: number, y: number, piers: number[], finials: number[]) {
  const H = 0.74, pw = 0.42;
  cb.box(m, Fr_, s0, s1, o - 0.3, o, y, y + 0.14);
  cb.box(m, Fr_, s0, s1, o - 0.32, o + 0.03, y + H - 0.13, y + H);
  cb.solid(Fr_, s0, s1, o - 0.3, o, y, y + H);
  const P = [...piers].sort((a, b) => a - b);
  for (const p of P) cb.box(m, Fr_, p - pw / 2, p + pw / 2, o - 0.34, o + 0.04, y, y + H + 0.05);
  for (let s = s0 + 0.25; s < s1 - 0.15; s += 0.25) {
    if (P.some((p) => Math.abs(p - s) < pw / 2 + 0.08)) continue;
    cb.geo(m, baluster(), Fr_, s, o - 0.15, y + 0.14, 0, 1, (H - 0.27) / 0.46, 1);
  }
  for (const p of finials) {
    cb.box(m, Fr_, p - 0.16, p + 0.16, o - 0.32, o, y + H + 0.05, y + H + 0.18);
    const [x, z] = Fr_.W(p, o - 0.16);
    cb.b.add(m, new THREE.SphereGeometry(0.17, 10, 8), new THREE.Matrix4().makeTranslation(x, y + H + 0.36, z));
  }
}
/** Triangular pediment over a window: base cornice, raking cornices, recessed tympanum, two little consoles. */
function pediment(cb: CB, m: THREE.Material, Fr_: Fr, s: number, y: number, w: number, h: number) {
  cb.box(m, Fr_, s - w / 2, s + w / 2, 0, 0.18, y, y + 0.12);
  cb.box(m, Fr_, s - w / 2 + 0.08, s + w / 2 - 0.08, 0, 0.12, y - 0.07, y);
  for (const e of [-1, 1]) cb.box(m, Fr_, s + e * (w / 2 - 0.2) - 0.07, s + e * (w / 2 - 0.2) + 0.07, 0, 0.16, y - 0.28, y);
  slab(cb, m, Fr_, [[s - w / 2 + 0.12, y + 0.12], [s + w / 2 - 0.12, y + 0.12], [s, y + 0.12 + h * 0.86]], 0, 0.05);
  const len = Math.hypot(w / 2, h), ang = Math.atan2(h, w / 2);
  for (const e of [-1, 1]) {
    const g = new THREE.BoxGeometry(len + 0.08, 0.13, 0.17); g.rotateZ(e * -ang); g.translate(e * w / 4, h / 2, 0.085);
    cb.geo(m, g, Fr_, s, 0, y + 0.1);
  }
}
/** An iron balcony: moulded stone slab, scroll panels (one per ~0.9 m) front and sides, handrail. */
function balcony(cb: CB, Fr_: Fr, s: number, w: number, y: number, d: number, slabM: THREE.Material, rail: THREE.Material, panel: THREE.Material, H = 1.0) {
  cb.box(slabM, Fr_, s - w / 2, s + w / 2, 0, d, y - 0.12, y);
  cb.box(slabM, Fr_, s - w / 2 + 0.04, s + w / 2 - 0.04, 0, d - 0.05, y - 0.2, y - 0.12);
  cb.solid(Fr_, s - w / 2, s + w / 2, 0, d, y - 0.12, y + H);
  cb.box(rail, Fr_, s - w / 2 + 0.02, s + w / 2 - 0.02, d - 0.06, d - 0.01, y + H - 0.05, y + H);
  for (const e of [-1, 1]) cb.box(rail, Fr_, s + e * (w / 2 - 0.04) - 0.02, s + e * (w / 2 - 0.04) + 0.02, 0.02, d - 0.01, y + H - 0.05, y + H);
  const n = Math.max(1, Math.round((w - 0.06) / 0.9)), pw = (w - 0.06) / n;
  for (let i = 0; i < n; i++) cb.plane(panel, Fr_, s - (w - 0.06) / 2 + pw * (i + 0.5), d - 0.035, y + (H - 0.05) / 2, pw, H - 0.05);
  for (const e of [-1, 1]) cb.plane(panel, Fr_.sub(s + e * (w / 2 - 0.035), d / 2, e > 0 ? 3 : 1), 0, 0, y + (H - 0.05) / 2, d - 0.06, H - 0.05);
}
/** Stone surround round an opening (jambs + lintel, optional ears and sill), proud by p. */
function surround(cb: CB, m: THREE.Material, Fr_: Fr, s: number, y0: number, w: number, h: number, sw: number, p: number, ears = 0, sill = false) {
  const s0 = s - w / 2, s1 = s + w / 2;
  cb.box(m, Fr_, s0 - sw, s0, -0.01, p, y0, y0 + h + sw);
  cb.box(m, Fr_, s1, s1 + sw, -0.01, p, y0, y0 + h + sw);
  cb.box(m, Fr_, s0 - sw - ears, s1 + sw + ears, -0.01, p, y0 + h, y0 + h + sw);
  if (ears) cb.box(m, Fr_, s0 - sw - ears, s1 + sw + ears, -0.01, p + 0.05, y0 + h + sw, y0 + h + sw + 0.07);
  if (sill) cb.box(m, Fr_, s0 - sw - 0.05, s1 + sw + 0.05, -0.01, p + 0.06, y0 - 0.08, y0);
}
/** Window glazing set back d in its reveal: glass (or curtained glass), frame, glazing bars, optional transom. */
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
type LeafKind = 'glazed2' | 'grille2' | 'panels2' | 'panel1';
/** A door sitting back in its reveal (the hole in the wall slab): one or two leaves, panels or glazing set into them,
 *  an optional transom light; the threshold step in front. */
function leafDoor(cb: CB, Fr_: Fr, s: number, y: number, w: number, h: number, kind: LeafKind, leafCol: string, transom = 0, d = 0.22) {
  const leaf = paintMat(leafCol, 0.6, 0.05), dk = paintMat('#1b1a19', 0.9, 0), mould = paintMat(new THREE.Color(leafCol).multiplyScalar(0.7).getStyle(), 0.65, 0.05);
  const glass = kind === 'glazed2' ? curtainMat() : glassMat('#2a3136');
  cb.box(dk, Fr_, s - w / 2, s + w / 2, -d - 0.06, -d - 0.05, y, y + h);
  cb.box(paintMat('#cfcac0', 0.85, 0), Fr_, s - w / 2 - 0.05, s + w / 2 + 0.05, -T, 0.18, y - 0.06, y + 0.02);   // stone step
  const hb = h - transom;
  if (transom) {
    cb.box(leaf, Fr_, s - w / 2, s + w / 2, -d - 0.05, -d + 0.02, y + hb - 0.03, y + hb + 0.04);
    cb.box(glassMat('#2a3136'), Fr_, s - w / 2, s + w / 2, -d - 0.04, -d - 0.03, y + hb, y + h);
    cb.box(leaf, Fr_, s - 0.02, s + 0.02, -d - 0.04, -d + 0.01, y + hb, y + h);
  }
  const n = kind === 'panel1' ? 1 : 2, lw = w / n;
  for (let k = 0; k < n; k++) {
    const a0 = s - w / 2 + k * lw + 0.005, a1 = a0 + lw - 0.01;
    if (kind === 'panels2' || kind === 'panel1') {
      cb.box(leaf, Fr_, a0, a1, -d - 0.05, -d, y, y + hb);
      const mg = 0.09, ph = (hb - mg * 4) / 3;
      for (let j = 0; j < 3; j++) {
        const q0 = y + mg + j * (ph + mg), ph2 = j === 2 ? ph * 1.1 : j === 0 ? ph * 0.8 : ph * 1.1;
        cb.box(mould, Fr_, a0 + mg - 0.02, a1 - mg + 0.02, -d, -d + 0.012, q0 - 0.02, q0 + ph2 + 0.02);
        cb.box(leaf, Fr_, a0 + mg, a1 - mg, -d, -d + 0.025, q0, q0 + ph2);
      }
    } else {
      const st = 0.08, kick = 0.75;
      cb.box(leaf, Fr_, a0, a0 + st, -d - 0.05, -d, y, y + hb); cb.box(leaf, Fr_, a1 - st, a1, -d - 0.05, -d, y, y + hb);
      cb.box(leaf, Fr_, a0, a1, -d - 0.05, -d, y + hb - st, y + hb); cb.box(leaf, Fr_, a0, a1, -d - 0.05, -d, y, y + kick);
      cb.box(mould, Fr_, a0 + 0.1, a1 - 0.1, -d, -d + 0.015, y + 0.12, y + kick - 0.12);
      cb.box(glass, Fr_, a0 + st, a1 - st, -d - 0.04, -d - 0.03, y + kick, y + hb - st);
      if (kind === 'grille2') {
        const gm = paintMat('#1e1e1e', 0.5, 0.5), gy0 = y + kick, gy1 = y + hb - st;
        for (let i = 1; i < 4; i++) { const ss = a0 + st + ((a1 - a0 - 2 * st) * i) / 4; cb.box(gm, Fr_, ss - 0.01, ss + 0.01, -d - 0.03, -d - 0.01, gy0, gy1); }
        for (let i = 1; i < 6; i++) { const yy = gy0 + ((gy1 - gy0) * i) / 6; cb.box(gm, Fr_, a0 + st, a1 - st, -d - 0.03, -d - 0.01, yy - 0.01, yy + 0.01); }
      } else cb.box(leaf, Fr_, a0 + st, a1 - st, -d - 0.04, -d - 0.01, y + kick + (hb - kick - st) * 0.5 - 0.025, y + kick + (hb - kick - st) * 0.5 + 0.025);
    }
    const hs = n === 2 ? (k === 0 ? a1 - 0.07 : a0 + 0.07) : a1 - 0.1;
    cb.box(paintMat('#b9b5aa', 0.3, 0.9), Fr_, hs - 0.015, hs + 0.015, -d, -d + 0.04, y + 1.0, y + 1.16);
  }
}
/** A folding shop awning: cassette, sloping cloth on two arms, front bar and the printed valance. */
function awning(cb: CB, Fr_: Fr, s0: number, s1: number, yT: number, yF: number, proj: number, valance: THREE.Texture | null) {
  const cloth = new THREE.MeshStandardMaterial({ color: '#f1f0ea', roughness: 0.9, side: THREE.DoubleSide });
  cb.box(paintMat('#ecebe6', 0.5, 0.2), Fr_, s0, s1, 0, 0.18, yT - 0.12, yT + 0.08);
  const p = (s: number, o: number, y: number) => { const [x, z] = Fr_.W(s, o); return [x, y, z]; };
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute([...p(s0, 0.16, yT), ...p(s1, 0.16, yT), ...p(s1, proj, yF), ...p(s0, proj, yF)], 3));
  geo.setIndex([0, 1, 2, 0, 2, 3]); geo.computeVertexNormals();
  cb.b.add(cloth, geo);
  cb.box(paintMat('#efeee9', 0.45, 0.3), Fr_, s0, s1, proj - 0.05, proj + 0.02, yF - 0.05, yF + 0.03);
  const vm = valance ? new THREE.MeshStandardMaterial({ map: valance, roughness: 0.9, side: THREE.DoubleSide }) : cloth;
  cb.plane(vm, Fr_, (s0 + s1) / 2, proj + 0.025, yF - 0.13, s1 - s0, 0.24);
  const len = Math.hypot(proj - 0.2, yT - yF - 0.1), ang = Math.asin((yT - yF - 0.1) / len);
  for (const sa of [s0 + 0.15, s1 - 0.15]) { const g = new THREE.BoxGeometry(0.045, 0.045, len); g.rotateX(ang); cb.geo(paintMat('#dcdcd7', 0.4, 0.4), g, Fr_, sa, (proj + 0.16) / 2, (yT - 0.1 + yF) / 2); }
}
/** Rusticated quoin strip: stone blocks with dark joints every `course`, on frame F at s0..s1. */
function quoin(cb: CB, m: THREE.Material, Fr_: Fr, s0: number, s1: number, y0: number, y1: number, p = 0.06, course = 0.5) {
  cb.box(m, Fr_, s0, s1, -0.01, p, y0, y1);
  const joint = paintMat('#a59e8f', 0.9, 0);
  for (let y = y0 + course; y < y1 - 0.1; y += course) cb.box(joint, Fr_, s0, s1, p, p + 0.004, y - 0.012, y + 0.012);
}
/** Shop glazing in a reveal: an interior at the back, the glass and its frame. */
function shopGlass(cb: CB, Fr_: Fr, s0: number, s1: number, y0: number, y1: number, frame: THREE.Material) {
  cb.box(interiorMat(), Fr_, s0, s1, -T + 0.005, -T + 0.015, y0, y1);
  cb.box(new THREE.MeshStandardMaterial({ color: '#a9b8bf', transparent: true, opacity: 0.3, roughness: 0.05, metalness: 0.6, depthWrite: false }), Fr_, s0, s1, -0.205, -0.2, y0, y1);
  const ft = 0.05, fb = (a: number, b: number, c: number, d: number) => cb.box(frame, Fr_, a, b, -0.23, -0.17, c, d);
  fb(s0, s0 + ft, y0, y1); fb(s1 - ft, s1, y0, y1); fb(s0, s1, y0, y0 + ft); fb(s0, s1, y1 - ft, y1);
}

// ======================================================================= Casa Centenária
function buildCasa(cb: CB, g0: number) {
  const wash = frontWash(), side = sideWash();
  cb.b.setUV(wash, 5); cb.b.setUV(side, 5);
  const stone = stoneMat('#e8dcc0'), stoneDk = stoneMat('#d8ccb2'), white = plasterMat('#f3f1ea');
  const winFrame = paintMat('#ece9e1', 0.6, 0.05), iron = paintMat('#3b2b22', 0.55, 0.45), rust = scrollMat('#3a2a21', true);
  const tile = tileMat('#a9725c'), reveal = plasterMat('#e2ded5');
  const y = (v: number) => g0 + v;
  const FN = Fr.on(F.W(C1, 0), F.W(C1, -NRW));                 // Rua Dr. Manuel d'Arriaga: s' west from the avenue corner

  // ---- masses (behind the street walls) ----
  cb.mass(reveal, ccw([F.W(C0, -T), F.W(C1 - T, -T), F.W(C1 - T, -CD), F.W(C0, -CD)]), y(-0.6), y(7.8));
  cb.mass(side, ccw([F.W(C1 - T, -CD), F.W(C1 - T, -NRW), F.W(NR0, -NRW), F.W(NR0, -CD)]), y(-0.6), y(7.8));
  cb.mass(plasterMat('#e9e8e2'), ccw([F.W(BK0, -CD), F.W(NR0, -CD), F.W(NR0, -BKW), F.W(BK0, -BKW)]), y(-0.6), y(7.3));

  // ---- AVENUE FRONT ----
  const bays = [-8.35, -4.75, -1.15, 2.45, 6.05, 9.65, 13.25];
  const pil = [-2.95, 7.85];
  const WW = 1.25, WS = 3.62, WH = 2.45;                        // upper French windows: width, sill, height
  const gHoles: Hole[] = [
    rect(-8.35 - 0.675, -8.35 + 0.675, 0, 2.7), rect(-4.75 - 0.675, -4.75 + 0.675, 0, 2.7),
    rect(-1.75, -0.55, 0.85, 2.7), rect(2.45 - 0.69, 2.45 + 0.69, 0, 2.78),
    ...[6.05, 9.65, 13.25].map((s) => rect(s - 0.625, s + 0.625, 0, 2.6)),
  ].map((h) => h.map(([s, v]) => [s, y(v)] as [number, number]));
  wall(cb, white, F, C0, C1, y(-0.6), y(3.3), gHoles);
  wall(cb, wash, F, C0, C1, y(3.3), y(7.8), bays.map((s) => rect(s - WW / 2, s + WW / 2, y(WS), y(WS + WH))));
  // plinth, string course, entablature
  cb.box(stoneDk, F, C0, C1, -0.01, 0.05, y(-0.3), y(0.42));
  moulding(cb, stone, F, C0, C1, [[3.22, 3.36, 0.1], [3.36, 3.5, 0.18], [3.5, 3.56, 0.12]]);
  moulding(cb, stone, F, C0, C1, [[7.08, 7.3, 0.06], [7.3, 7.44, 0.03], [7.44, 7.54, 0.16], [7.54, 7.68, 0.3], [7.68, 7.8, 0.42]], 1);
  // corner pilasters (rusticated) and the two that frame the centre group (upper floor), Tuscan pilasters at the door
  quoin(cb, stone, F, C0, C0 + 0.7, y(0.42), y(7.08), 0.07);
  quoin(cb, stone, F, C1 - 0.7, C1, y(0.42), y(7.08), 0.07);
  for (const p of pil) { cb.box(stone, F, p - 0.3, p + 0.3, -0.01, 0.06, y(3.56), y(7.08)); cb.box(stone, F, p - 0.36, p + 0.36, -0.01, 0.09, y(6.95), y(7.08)); }
  for (const e of [-1, 1]) {
    const p = 2.45 + e * 1.27;
    cb.box(white, F, p - 0.26, p + 0.26, -0.01, 0.1, y(0), y(3.22));
    cb.box(white, F, p - 0.33, p + 0.33, -0.01, 0.15, y(0), y(0.42));          // base
    cb.box(white, F, p - 0.31, p + 0.31, -0.01, 0.14, y(2.98), y(3.12));       // capital
    cb.box(white, F, p - 0.29, p + 0.29, -0.01, 0.12, y(0.42), y(0.5));
  }
  // upper floor: French windows in surrounds, frieze panel, pediment; balconies
  for (const s of bays) {
    surround(cb, stone, F, s, y(WS), WW, WH, 0.19, 0.07);
    sash(cb, F, s, y(WS), WW, WH, winFrame, 2, 3, 0.55, 0.16, curtainMat());
    cb.box(stone, F, s - 0.95, s + 0.95, -0.01, 0.04, y(6.26), y(6.4));
    pediment(cb, stone, F, s, y(6.42), 2.3, 0.5);
  }
  balcony(cb, F, 2.45, 9.7, y(WS), 0.62, stone, iron, rust);
  for (const s of [-8.35, -4.75, 9.65, 13.25]) balcony(cb, F, s, 2.0, y(WS), 0.58, stone, iron, rust);
  // entablature top: the balustrade, piers over the pilasters (ball finials) and between the bays
  balustrade(cb, stone, F, C0, C1, 0.3, y(7.8), [C0 + 0.21, -6.55, pil[0], 0.65, 4.25, pil[1], 11.45, C1 - 0.21], [C0 + 0.21, pil[0], pil[1], C1 - 0.21]);

  // ground floor (south -> north): the Casa Nordika shop (2 open doors under its awning), a window, the electrical
  // cabinet, the main door, three glazed doors
  for (const s of [-8.35, -4.75]) {
    surround(cb, stone, F, s, y(0), 1.35, 2.7, 0.2, 0.06);
    cb.plane(goodsMat(), F, s, -T + 0.01, y(1.35), 1.35, 2.7);
    cb.box(paintMat('#cfcac0', 0.85, 0), F, s - 0.72, s + 0.72, -T, 0.18, y(-0.06), y(0.02));
  }
  awning(cb, F, C0 + 0.75, -2.1, y(3.05), y(2.45), 1.9, nordikaValance());
  surround(cb, stone, F, -1.15, y(0.85), 1.2, 1.85, 0.18, 0.06, 0, true);
  sash(cb, F, -1.15, y(0.85), 1.2, 1.85, winFrame, 2, 3, 0, 0.16, curtainMat());
  cb.box(paintMat('#e6e4de', 0.6, 0.1), F, -0.55, 0.75, 0, 0.38, y(0), y(0.95));     // the white electrical cabinet
  cb.solid(F, -0.55, 0.75, 0, 0.38, y(0), y(0.95));
  surround(cb, stone, F, 2.45, y(0), 1.38, 2.78, 0.2, 0.08);
  leafDoor(cb, F, 2.45, y(0), 1.38, 2.78, 'grille2', '#4a3325', 0);
  cb.box(stone, F, 2.45 - 0.2, 2.45 + 0.2, -0.01, 0.12, y(2.98), y(3.2));            // keystone with the number
  for (const s of [6.05, 9.65, 13.25]) {
    surround(cb, stone, F, s, y(0), 1.25, 2.6, 0.2, 0.07);
    leafDoor(cb, F, s, y(0), 1.25, 2.6, 'glazed2', '#5d4130', 0.45);
    cb.box(stone, F, s - 0.85, s + 0.85, -0.01, 0.16, y(2.8), y(2.9));                  // the lintel's cornice
    cb.box(paintMat('#d8d3c6', 0.6, 0), F, s + 0.8, s + 0.98, 0, 0.03, y(2.55), y(2.73)); // number plaque
  }
  // dormers: three "pagoda" dormers right behind the balustrade over the centre group, lunette windows
  for (const s of [-1.15, 2.45, 6.05]) dormer(cb, F, s, y(7.75), white, stone, tileMat('#e0cbb4'));
  // ---- roof: tile hips behind the balustrade (eave hidden at 7.8 m, ridge 10.6 m) ----
  cb.geo(tile, hipRoof(C1 - C0, CD, 2.8, 0), F, (C0 + C1) / 2, -CD / 2, y(7.8));

  // ---- RUA DR. MANUEL D'ARRIAGA (north) FRONT: FN, s' from the avenue corner west to Rua da Princesa ----
  const sw = [2.4, 5.85, 9.3, 12.75, 16.2, 19.4];
  const nUp = sw.map((s) => rect(s - 0.5, s + 0.5, y(4.3), y(5.95)));
  const nGr = sw.map((s, k) => (k === 3 ? rect(s - 0.575, s + 0.575, y(0), y(2.55)) : rect(s - 0.475, s + 0.475, y(1.05), y(2.45))));
  wall(cb, side, FN, T, NRW, y(-0.6), y(7.8), [...nUp, ...nGr]);
  cb.box(stoneDk, FN, 0, NRW, -0.01, 0.05, y(-0.3), y(0.42));
  moulding(cb, stone, FN, 0, NRW, [[3.22, 3.36, 0.08], [3.36, 3.48, 0.13]]);
  moulding(cb, stone, FN, 0, NRW, [[7.08, 7.3, 0.06], [7.3, 7.44, 0.03], [7.44, 7.54, 0.16], [7.54, 7.68, 0.3], [7.68, 7.8, 0.42]], 1);
  quoin(cb, stone, FN, 0, 0.7, y(0.42), y(7.08), 0.07);
  quoin(cb, stone, FN, NRW - 0.6, NRW, y(0.42), y(7.08), 0.07);
  sw.forEach((s, k) => {
    surround(cb, stone, FN, s, y(4.3), 1.0, 1.65, 0.17, 0.06, 0.1, true);
    sash(cb, FN, s, y(4.3), 1.0, 1.65, winFrame, 2, 3, 0, 0.16, curtainMat());
    cb.box(stone, FN, s - 0.75, s + 0.75, -0.01, 0.16, y(6.12), y(6.24));                // the lintel's cornice cap
    if (k === 3) { surround(cb, stone, FN, s, y(0), 1.15, 2.55, 0.18, 0.07); leafDoor(cb, FN, s, y(0), 1.15, 2.55, 'panels2', '#5b3f2e'); }
    else { surround(cb, stone, FN, s, y(1.05), 0.95, 1.4, 0.16, 0.06, 0.08, true); sash(cb, FN, s, y(1.05), 0.95, 1.4, winFrame, 2, 2, 0, 0.16, curtainMat()); }
  });
  balustrade(cb, stone, FN, 0, NRW, 0.3, y(7.8), [0.21, 4.1, 7.6, 11.0, 14.5, 17.9, NRW - 0.21], [0.21, NRW - 0.21]);
  // the west end on Rua da Princesa: quoin and cornice round the corner, a parapet
  const FW = Fr.on(F.W(C1, -NRW), F.W(NR0, -NRW));
  quoin(cb, stone, FW, 0, 0.6, y(0.42), y(7.08), 0.07);
  moulding(cb, stone, FW, 0, C1 - NR0, [[7.08, 7.3, 0.06], [7.44, 7.54, 0.16], [7.54, 7.68, 0.3], [7.68, 7.8, 0.42]], 0);
  cb.box(stone, FW, 0, C1 - NR0, -0.3, 0.02, y(7.8), y(8.5));
  // roofs of the north range and the back strip (low hips behind the parapet)
  const FNr = Fr.on(F.W(C1, -CD), F.W(C1, -NRW));
  cb.geo(tile, hipRoof(NRW - CD, C1 - NR0, 1.5, 0), FNr, (NRW - CD) / 2, -(C1 - NR0) / 2, y(7.8));
  cb.geo(tileMat('#9f6e5a'), hipRoof(NR0 - BK0, BKW - CD, 1.4, 0.25), F, (BK0 + NR0) / 2, -(CD + BKW) / 2, y(7.3));
}

/** "Pagoda" dormer: square white body, lunette window, flared pyramid roof with a spike. */
function dormer(cb: CB, Fr_: Fr, s: number, y0: number, white: THREE.Material, stone: THREE.Material, tile: THREE.Material) {
  const w = 1.3, o0 = -0.15, d = 1.2, h = 1.35;
  cb.box(white, Fr_, s - w / 2, s + w / 2, o0 - d, o0, y0, y0 + h);
  cb.box(stone, Fr_, s - w / 2 - 0.05, s + w / 2 + 0.05, o0 - 0.02, o0 + 0.04, y0 + h - 0.12, y0 + h);
  // lunette: half-round window with radial bars over a short sill
  const r = 0.42, yc = y0 + 0.55;
  cb.geo(glassMat('#2c3338'), new THREE.CircleGeometry(r, 18, 0, Math.PI), Fr_, s, o0 + 0.01, yc);
  cb.geo(stone, new THREE.RingGeometry(r, r + 0.1, 18, 1, 0, Math.PI), Fr_, s, o0 + 0.03, yc);
  cb.box(stone, Fr_, s - r - 0.1, s + r + 0.1, o0, o0 + 0.06, yc - 0.08, yc);
  for (let i = 1; i < 4; i++) { const a = (Math.PI * i) / 4; const g = new THREE.BoxGeometry(0.03, r, 0.03); g.translate(0, r / 2, 0); g.rotateZ(a - Math.PI / 2); cb.geo(paintMat('#ebe7dd', 0.6, 0), g, Fr_, s, o0 + 0.02, yc); }
  // the roof: a flared skirt, a steep pyramid, upturned corner tips, a ball and spike
  const [x, z] = Fr_.W(s, o0 - d / 2), top = y0 + h;
  const rot = Fr_.rot + Math.PI / 4;
  const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, rot, 0)), one = new THREE.Vector3(1, 1, 1);
  cb.b.add(tile, new THREE.ConeGeometry(1.08, 0.3, 4, 1, true), new THREE.Matrix4().compose(new THREE.Vector3(x, top + 0.16, z), q, one));
  cb.b.add(tile, new THREE.ConeGeometry(0.85, 0.75, 4), new THREE.Matrix4().compose(new THREE.Vector3(x, top + 0.32 + 0.37, z), q, one));
  for (const k of [0, 1, 2, 3]) {
    const a = rot + (k * Math.PI) / 2, rr = 1.05;
    const tip = new THREE.ConeGeometry(0.06, 0.28, 5); tip.rotateZ(-0.9);
    cb.b.add(tile, tip, new THREE.Matrix4().compose(new THREE.Vector3(x + Math.cos(a) * rr, top + 0.06, z - Math.sin(a) * rr), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, a, 0)), one));
  }
  cb.b.add(paintMat('#d9d2c2', 0.7, 0), new THREE.ConeGeometry(0.05, 0.4, 6), new THREE.Matrix4().makeTranslation(x, top + 1.25, z));
  cb.b.add(paintMat('#d9d2c2', 0.7, 0), new THREE.SphereGeometry(0.07, 8, 6), new THREE.Matrix4().makeTranslation(x, top + 1.05, z));
}

// ======================================================================= nº 175-187
function buildWhite(cb: CB, g0: number) {
  const y = (v: number) => g0 + v;
  const wallM = plasterMat('#f7f6f2'), stone = stoneMat('#ddd6c6'), plinth = stoneMat('#bdb8ad');
  const white = paintMat('#f6f6f3', 0.6, 0.05), cornice = paintMat('#f1f0eb', 0.6, 0);
  const frameOld = paintMat('#f0efea', 0.5, 0.05), frameNew = paintMat('#1f2b33', 0.45, 0.2);
  const ironW = paintMat('#ecebe7', 0.45, 0.3), tile = tileMat('#c27b5e');
  const bays = [-34.07, -30.45, -26.83, -23.21, -19.59, -15.97, -12.35];
  const S1 = C0;                                              // the party wall with Casa Centenária
  const EV = bays[2];
  const ww = 1.05, ys0 = 3.72, ysp = 5.92, ycr = 6.27, DH = 2.63;
  const EAVE = 7.4;
  // the street walls with their openings, the mass behind
  const up: Hole[] = bays.map((s) => archHole(s, ww, y(ys0), y(ysp), y(ycr)));
  const EVw = 1.55;                                           // half width of the Engel & Völkers frame's opening
  const gr: Hole[] = [
    rect(bays[0] - 1.0, bays[0] + 1.0, y(0), y(2.6)),
    rect(bays[1] - 0.65, bays[1] + 0.65, y(0), y(DH)),
    rect(EV - EVw, EV + EVw, y(0), y(2.75)),
    rect(bays[3] - 1.2, bays[3] + 1.2, y(0), y(2.5)),
    rect(bays[4] - 0.55, bays[4] + 0.55, y(0), y(DH)), rect(bays[5] - 0.55, bays[5] + 0.55, y(0), y(DH)),
    rect(bays[6] - 0.65, bays[6] + 0.65, y(0), y(DH)),
  ];
  wall(cb, wallM, F, W0, S1, y(-0.6), y(EAVE), [...up, ...gr]);
  cb.mass(plasterMat('#ecebe6'), ccw([F.W(W0 + T, -T), F.W(S1, -T), F.W(S1, -WD), F.W(W0 + T, -WD)]), y(-0.6), y(EAVE));
  // plinth, quoin at the south corner, the eave: moulded cornice under the tiles
  cb.box(plinth, F, W0, S1, -0.01, 0.05, y(-0.3), y(0.45));
  quoin(cb, stone, F, W0, W0 + 0.6, y(0.45), y(7.0), 0.05, 0.55);
  moulding(cb, cornice, F, W0, S1, [[7.0, 7.15, 0.06], [7.15, 7.25, 0.14], [7.25, EAVE, 0.24]]);
  // upper floor: French windows with segmental heads in stone surrounds (keystone), white Juliet balconies
  bays.forEach((s, k) => {
    const fr = k < 3 ? frameOld : frameNew, sw = 0.24;
    // the surround as one U-shaped band: down the outside, up the inside and over the arch
    const band: [number, number][] = [[s - ww / 2 - sw, y(ys0)], [s - ww / 2, y(ys0)], ...arc(s - ww / 2, s + ww / 2, y(ysp), y(ycr)),
      [s + ww / 2, y(ys0)], [s + ww / 2 + sw, y(ys0)], ...arc(s - ww / 2 - sw, s + ww / 2 + sw, y(ysp), y(ycr) + sw * 0.95).reverse()];
    slab(cb, stone, F, band, -0.01, 0.07);
    cb.box(stone, F, s - 0.1, s + 0.1, -0.01, 0.1, y(ycr) - 0.02, y(ycr) + 0.25);        // keystone
    // the glass under the arch and the arched head of the frame
    const gl = glassMat(k < 3 ? '#6f8797' : '#3a4b58');
    slab(cb, gl, F, archHole(s, ww, y(ysp - 0.05), y(ysp), y(ycr)), -0.2, 0.01);
    slab(cb, fr, F, [[s - ww / 2, y(ysp - 0.03)], [s + ww / 2, y(ysp - 0.03)], ...arc(s - ww / 2, s + ww / 2, y(ysp - 0.03), y(ycr)).reverse()], -0.21, 0.06,
      [[[s - ww / 2 + 0.065, y(ysp + 0.03)], [s + ww / 2 - 0.065, y(ysp + 0.03)], ...arc(s - ww / 2 + 0.065, s + ww / 2 - 0.065, y(ysp + 0.03), y(ycr) - 0.065).reverse()]]);
    sash(cb, F, s, y(ys0), ww, ysp - ys0 - 0.03, fr, 2, k < 3 ? 2 : 3, 0, 0.18, gl);
    balcony(cb, F, s, 2.0, y(ys0), 0.34, stone, ironW, scrollMat('#efeeea', false), 0.95);
  });
  // the azulejo diamond between the first two bays
  cb.plane(azulejoTex(), F, (bays[0] + bays[1]) / 2, 0.012, y(5.1), 0.32, 0.32);
  // ground floor (2026), south -> north
  const gs = (s: number, w: number, h: number) => surround(cb, stone, F, s, y(0), w, h, 0.2, 0.06, 0.08);
  const cassette = (s0: number, s1: number) => { cb.box(paintMat('#ecebe6', 0.5, 0.2), F, s0, s1, 0, 0.22, y(2.88), y(3.1)); };
  // b1: the Mobile House shop: glazed door and display under its white awning
  gs(bays[0], 2.0, 2.6);
  shopGlass(cb, F, bays[0] - 1.0, bays[0] + 1.0, y(0), y(2.6), frameNew);
  cb.box(frameNew, F, bays[0] - 0.12, bays[0] - 0.07, -0.23, -0.17, y(0), y(2.6));
  cb.box(paintMat('#e9eef2', 0.7, 0), F, bays[0] - 0.95, bays[0] - 0.4, -0.25, -0.24, y(0.4), y(2.4));     // poster panel
  awning(cb, F, W0 + 0.3, bays[0] + 1.45, y(3.05), y(2.45), 1.7, null);
  // b2: the green double door with glazed grille panels
  surround(cb, stone, F, bays[1], y(0), 1.3, DH, 0.2, 0.07, 0.08);
  leafDoor(cb, F, bays[1], y(0), 1.3, DH, 'grille2', '#2d3b31');
  // b3: Engel & Völkers: the glass door under its fascia between two display windows, white infill, wide stone frame
  gs(EV, EVw * 2, 2.75);
  cb.box(white, F, EV - EVw, EV - 0.68, -0.12, -0.1, y(0), y(2.75)); cb.box(white, F, EV + 0.68, EV + EVw, -0.12, -0.1, y(0), y(2.75));
  cb.box(white, F, EV - 0.68, EV + 0.68, -0.12, -0.1, y(2.62), y(2.75));
  for (const e of [-1, 1]) {
    const c = EV + e * 1.1;
    cb.box(interiorMat(), F, c - 0.33, c + 0.33, -0.1, -0.09, y(1.15), y(2.5));
    cb.box(paintMat('#f4f4f2', 0.5, 0), F, c - 0.27, c + 0.27, -0.09, -0.085, y(1.3), y(2.35));     // the listings in the window
    for (const [a0, a1, b0, b1] of [[c - 0.33, c - 0.29, 1.15, 2.5], [c + 0.29, c + 0.33, 1.15, 2.5], [c - 0.33, c + 0.33, 1.15, 1.19], [c - 0.33, c + 0.33, 2.46, 2.5]]) cb.box(white, F, a0, a1, -0.1, -0.05, y(b0), y(b1));
  }
  shopGlass(cb, F, EV - 0.62, EV + 0.62, y(0), y(2.25), paintMat('#9ea3a6', 0.4, 0.6));
  cb.plane(new THREE.MeshStandardMaterial({ map: evTex(), roughness: 0.6 }), F, EV, -0.09, y(2.42), 1.25, 0.26);
  cassette(EV - EVw - 0.2, EV + EVw + 0.2);
  // b4: the shop behind its folding grille, its awning rolled up
  gs(bays[3], 2.4, 2.5);
  shopGlass(cb, F, bays[3] - 1.2, bays[3] + 1.2, y(0), y(2.5), frameNew);
  const grille = paintMat('#8f9396', 0.4, 0.7);
  for (let k = 0; k <= 16; k++) { const ss = bays[3] - 1.17 + (2.34 * k) / 16; cb.box(grille, F, ss - 0.012, ss + 0.012, -0.12, -0.09, y(0.05), y(2.4)); }
  for (let k = 0; k < 16; k++) {                                    // the lattice's diagonals
    const ss = bays[3] - 1.17 + (2.34 * (k + 0.5)) / 16, g = new THREE.BoxGeometry(0.014, 0.42, 0.012);
    for (let j = 0; j < 6; j++) { const gg = g.clone(); gg.rotateZ((k + j) % 2 ? 0.28 : -0.28); cb.geo(grille, gg, F, ss, -0.105, y(0.25 + j * 0.38)); }
  }
  cb.box(paintMat('#3c3f41', 0.5, 0.4), F, bays[3] - 1.2, bays[3] + 1.2, -0.14, -0.06, y(2.4), y(2.5));
  cassette(bays[3] - 1.45, bays[3] + 1.45);
  // b5, b6: the dark-green gallery doors; b7: the green double door
  for (const s of [bays[4], bays[5]]) { surround(cb, stone, F, s, y(0), 1.1, DH, 0.2, 0.07, 0.08); leafDoor(cb, F, s, y(0), 1.1, DH, 'panel1', '#2c3a32'); }
  surround(cb, stone, F, bays[6], y(0), 1.3, DH, 0.2, 0.07, 0.08);
  leafDoor(cb, F, bays[6], y(0), 1.3, DH, 'grille2', '#2d3b31');
  // the south end on the side street: quoin, a barred window downstairs, a French window on a balcony upstairs
  const FS = Fr.on(F.W(W0, -WD), F.W(W0, 0));
  wall(cb, wallM, FS, 0, WD - T, y(-0.6), y(EAVE), [rect(2.9 - 0.575, 2.9 + 0.575, y(0.8), y(2.4)), rect(2.9 - 0.55, 2.9 + 0.55, y(ys0), y(ycr))]);
  cb.box(plinth, FS, 0, WD, -0.01, 0.05, y(-0.3), y(0.45));
  quoin(cb, stone, FS, WD - 0.6, WD, y(0.45), y(7.0), 0.05, 0.55);
  moulding(cb, cornice, FS, 0, WD, [[7.0, 7.15, 0.06], [7.15, 7.25, 0.14], [7.25, EAVE, 0.24]]);
  surround(cb, stone, FS, 2.9, y(0.8), 1.15, 1.6, 0.18, 0.06, 0, true);
  sash(cb, FS, 2.9, y(0.8), 1.15, 1.6, paintMat('#5a4636', 0.6, 0.05), 1, 1, 0, 0.2);
  for (let k = 1; k < 5; k++) cb.box(paintMat('#2a2a2a', 0.5, 0.5), FS, 2.9 - 0.575 + (1.15 * k) / 5 - 0.01, 2.9 - 0.575 + (1.15 * k) / 5 + 0.01, -0.08, -0.06, y(0.8), y(2.4));
  surround(cb, stone, FS, 2.9, y(ys0), 1.1, ycr - ys0, 0.2, 0.06);
  sash(cb, FS, 2.9, y(ys0), 1.1, ycr - ys0, frameOld, 2, 3, 0.5, 0.18);
  balcony(cb, FS, 2.9, 2.6, y(ys0), 0.75, paintMat('#9a8a72', 0.8, 0), ironW, scrollMat('#efeeea', true), 0.95);
  // roof: hipped to the south, against Casa Centenária's wall to the north (its gable end), three dormers, a chimney
  const rise = 3.2, yE = y(EAVE), ov = 0.42, oo = -WD / 2;
  const p = (s: number, o: number, yy: number) => { const [x, z] = F.W(s, o); return [x, yy, z]; };
  const sA = W0 - ov, sB = S1, oF = ov, oB = -WD - ov, Hh = rise * ((WD / 2 + ov) / (WD / 2)), ye = yE - (Hh - rise);
  const yR = ye + Hh;                                                   // ridge
  const r0 = p(W0 + WD / 2, oo, yR), r1 = p(sB, oo, yR);
  const roof = new THREE.BufferGeometry();
  const v = [
    ...p(sA, oF, ye), ...p(sB, oF, ye), ...r1, ...p(sA, oF, ye), ...r1, ...r0,         // front slope
    ...p(sB, oB, ye), ...p(sA, oB, ye), ...r0, ...p(sB, oB, ye), ...r0, ...r1,         // back slope
    ...p(sA, oB, ye), ...p(sA, oF, ye), ...r0,                                         // the south hip
  ];
  roof.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); roof.computeVertexNormals();
  cb.b.add(tile, roof);
  // the gable end against Casa Centenária (above its balustrade)
  slab(cb, wallM, Fr.on(F.W(S1, 0), F.W(S1, -WD)), [[0, y(EAVE)], [WD, y(EAVE)], [WD / 2, yR - 0.05]], -0.3, 0.3);
  for (const s of [bays[1], bays[3], bays[5]]) {
    const w = 1.6, o0 = -0.3, dd = 2.2, yb = y(7.2), yt = y(9.55);
    cb.box(white, F, s - w / 2, s + w / 2, o0 - dd, o0, yb, yt);
    cb.box(cornice, F, s - w / 2 - 0.08, s + w / 2 + 0.08, o0 - 0.05, o0 + 0.1, yt - 0.16, yt);
    const FD = F.sub(0, o0, 0);
    cb.box(cornice, FD, s - 0.52, s + 0.52, -0.01, 0.06, y(7.95), y(9.38));
    sash(cb, FD, s, y(8.03), 0.82, 1.28, frameOld, 3, 4, 0, -0.07);
    cb.geo(tile, hipRoof(w + 0.1, dd, 0.9, 0.22), F, s, o0 - dd / 2, yt);
  }
  // chimney (white, capped) behind the north bays
  cb.box(white, F, -14.4, -13.75, -4.2, -3.55, y(9.0), y(11.2));
  cb.box(white, F, -14.5, -13.65, -4.3, -3.45, y(11.2), y(11.32));
}

function build(cb: CB) {
  // check the front's outward side once against the whole outline
  front(F.W(W0, 0), F.W(C1, 0), [F.W(W0, 0), F.W(C1, 0), F.W(C1, -8), F.W(W0, -8)]);
  const g0 = Math.min(cb.ground(F.W(-30, 1)), cb.ground(F.W(-15, 1)), cb.ground(F.W(0, 1)), cb.ground(F.W(14, 1)), cb.ground(F.W(C1 + 1, -10)));
  buildCasa(cb, g0);
  buildWhite(cb, g0);
}

const mod: RefModule = {
  name: 'c2-avenida-175-197',
  ids: [286066328, 286066327, 286066320, 286066329, 286066330, 286066331, 286066332, 286066333, 286066334, 286074297, 286078590, 286078591, 286087790],
  build,
};
export default mod;
