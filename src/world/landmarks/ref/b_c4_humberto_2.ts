// Rua General Humberto Delgado, SOUTH side, from Rua Jornal do Algarve to the Avenida da República, and the first
// stretch of Rua da Princesa south of it, rebuilt from Diogo's photos (Street View 2026-05 / 2024-09; the Look Around
// 2019 views of Humberto Delgado face the opposite side from their headings). Wall lines from the 2024 LiDAR in the
// street frame of b_c4_humberto_1 (s east along Humberto Delgado, v south): the south front on v = 4.1, Rua da
// Princesa's walls on s = -16.4 (west side) and s = -8.5 (east side), the avenida front 11.05 m west of its centreline
// (s = 14.95, as esplanadasFacades straightens it).
//  - 285865514 (nº 9 / 11): two storeys, white with grey plinth, string course and window surrounds, flat roof behind
//    a cornice; the crockery shop's two cream-framed windows and open door (nº 9), nº 11's dark double door and its
//    big dark window in a heavy grey frame; barred casements upstairs; grey corner pilaster on Rua Jornal do Algarve.
//  - 285865516 (nº 7 and Rua da Princesa 41/43): on Humberto Delgado a two-storey gable end behind a straight parapet,
//    grey corner pilaster, the bronze door; along Rua da Princesa a single storey under a tiled roof with two dormers,
//    the white French window, two wooden doors.
//  - 285865521 (nº 5): single storey, grey plinth and eave band, the frosted glass door and the big window in a heavy
//    grey frame, the ramped parapet up to nº 3; its Rua da Princesa side with one window under the scalloped eave.
//  - 285870784 (nº 1/3 and Av. da República 93-103): the long Pombaline block on the corner: stone quoin, grey plinth and
//    string course on Humberto Delgado (the stone-framed shop window, glazed doors), on the avenida seven bays of
//    French windows on iron balconies, three dormers (the LiDAR bumps), the shop fronts and the Kazami Sushi signs.
//  - 285865522 / 285865523 (Rua da Princesa 32-34): single-storey houses, grey plinths and surrounds, green doors,
//    tiled roofs with scalloped eaves.
//  - 285865517 (Rua da Princesa 37/39): ground floor with two green doors, the upper storey set back behind a terrace
//    edge with a loggia of square pillars.
import * as THREE from 'three';
import { CB, Fr, type P, ccw, door, glassMat, paintMat, plasterMat, stoneMat, textTex, hipRoof, tileMat, ironBalcony } from './kit';
import type { RefModule } from './index';

// ---------------------------------------------------------------- the street frame (same as b_c4_humberto_1)
const O: P = [105, 77], U: P = [0.9676, -0.2524], N: P = [0.2524, 0.9676];
const Q = (s: number, v: number): P => [O[0] + U[0] * s + N[0] * v, O[1] + U[1] * s + N[1] * v];
const R = (pts: [number, number][]): P[] => ccw(pts.map(([s, v]) => Q(s, v)));
const VS = 4.1;              // the south front of Humberto Delgado
const SA = 14.95;            // the avenida front of the south block
const PW = -16.4, PE = -8.5; // Rua da Princesa: west side wall (faces east), east side wall (faces west)
const JW = -39.3;            // Rua Jornal do Algarve: the east side wall (faces west)

// frames (o > 0 is out to the street), with their local coordinate
const FS = Fr.on(Q(40, VS), Q(-40, VS)); const fs = (s: number) => 40 - s;          // Humberto Delgado south front, faces north
const FA = Fr.on(Q(SA, 40), Q(SA, 0)); const fa = (v: number) => 40 - v;            // avenida front, faces east
const FPE = Fr.on(Q(PW, 40), Q(PW, 0)); const fpe = (v: number) => 40 - v;          // Princesa west side, faces east
const FPW = Fr.on(Q(PE, 0), Q(PE, 40)); const fpw = (v: number) => v;               // Princesa east side, faces west
const FJ = Fr.on(Q(JW, 0), Q(JW, 40)); const fj = (v: number) => v;                 // Jornal do Algarve, faces west

// ---------------------------------------------------------------- helpers
const lazy = <T>(f: () => T) => { let v: T | null = null; return () => (v ??= f()); };
const rng = (seed: number) => () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const pic = (t: THREE.Texture, glow = 0.08) => new THREE.MeshStandardMaterial({ map: t, roughness: 0.85, metalness: 0, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: glow });
const cut = (t: THREE.Texture) => new THREE.MeshStandardMaterial({ map: t, transparent: true, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.55, metalness: 0.3 });
const darkM = () => paintMat('#1c1d1e', 0.9, 0);
let clearGlassM: THREE.Material | null = null;
const clearGlass = () => clearGlassM ??= new THREE.MeshStandardMaterial({ color: '#b7c4c9', transparent: true, opacity: 0.25, roughness: 0.05, metalness: 0.6, depthWrite: false });

interface SashOpt {
  outer: THREE.Material; sash?: THREE.Material; cols: number; rows: number; ft?: number;
  surround?: THREE.Material; sw?: number; sp?: number; sill?: THREE.Material;
  glass?: THREE.Material; inner?: THREE.Material; topLight?: number; grille?: THREE.Material;
}
/** Window: surround standing proud, frame and bars just behind its face, glass, a picture behind, a grille in front. */
function sash(cb: CB, F: Fr, s: number, y: number, w: number, h: number, o: SashOpt) {
  const s0 = s - w / 2, s1 = s + w / 2, top = y + h, sw = o.sw ?? 0.14, sp = o.sp ?? 0.07, ft = o.ft ?? 0.05;
  if (o.surround) {
    const low = o.sill ? y : y - sw;
    cb.box(o.surround, F, s0 - sw, s0, 0, sp, low, top + sw); cb.box(o.surround, F, s1, s1 + sw, 0, sp, low, top + sw);
    cb.box(o.surround, F, s0 - sw, s1 + sw, 0, sp, top, top + sw);
    if (!o.sill) cb.box(o.surround, F, s0 - sw, s1 + sw, 0, sp, y - sw, y);
  }
  if (o.sill) cb.box(o.sill, F, s0 - sw - 0.05, s1 + sw + 0.05, 0, sp + 0.06, y - 0.07, y);
  cb.box(darkM(), F, s0, s1, 0, 0.004, y, top);
  if (o.inner) cb.plane(o.inner, F, s, 0.006, y + h / 2, w, h);
  cb.box(o.glass ?? (o.inner ? clearGlass() : glassMat('#2b343a')), F, s0, s1, 0.012, 0.018, y, top);
  const fr = (a: number, b: number, c: number, d: number, m: THREE.Material, o0 = 0.0, o1 = 0.05) => cb.box(m, F, a, b, o0, o1, c, d);
  fr(s0, s0 + ft, y, top, o.outer); fr(s1 - ft, s1, y, top, o.outer); fr(s0, s1, y, y + ft, o.outer); fr(s0, s1, top - ft, top, o.outer);
  const bar = o.sash ?? o.outer, mb = 0.03;
  const yC = o.topLight ? top - ft - o.topLight : top - ft;
  if (o.topLight) fr(s0, s1, yC - mb / 2, yC + mb / 2, o.outer);
  for (let i = 1; i < o.cols; i++) { const ss = s0 + (w * i) / o.cols; fr(ss - mb, ss + mb, y, yC, bar, 0.0, 0.045); }
  for (let j = 1; j < o.rows; j++) { const yy = y + ft + ((yC - y - ft) * j) / o.rows; fr(s0, s1, yy - 0.015, yy + 0.015, bar, 0.005, 0.04); }
  if (o.grille) cb.plane(o.grille, F, s, 0.075, y + h / 2, w - 0.02, h - 0.02);
}

/** Ashlar quoin on both faces of a corner (F1 runs toward -s from c1, F2 toward +s from c2). */
function quoin(cb: CB, F1: Fr, c1: number, F2: Fr, c2: number, y0: number, y1: number, m: THREE.Material, joint: THREE.Material) {
  cb.box(joint, F1, c1 - 0.85, c1, 0, 0.03, y0, y1); cb.box(joint, F2, c2, c2 + 0.85, 0, 0.03, y0, y1);
  const n = Math.max(1, Math.round((y1 - y0) / 0.46)), hh = (y1 - y0) / n;
  for (let k = 0; k < n; k++) {
    const long = k % 2 === 0, a = y0 + k * hh + 0.012, b = y0 + (k + 1) * hh - 0.012;
    cb.box(m, F1, c1 - (long ? 0.82 : 0.5), c1, 0, 0.05, a, b);
    cb.box(m, F2, c2, c2 + (long ? 0.5 : 0.82), 0, 0.05, a, b);
  }
}
/** White moulded eave cornice under the tiles. */
function eave(cb: CB, F: Fr, s0: number, s1: number, y: number, m: THREE.Material) {
  cb.box(m, F, s0, s1, 0, 0.08, y - 0.3, y - 0.16);
  cb.box(m, F, s0 - 0.04, s1 + 0.04, 0, 0.17, y - 0.16, y - 0.06);
  cb.box(m, F, s0 - 0.08, s1 + 0.08, 0, 0.27, y - 0.06, y + 0.02);
}
/** Algarve "beirado": a band under the eave and a scalloped row of tile ends sticking out over it. */
function beirado(cb: CB, F: Fr, s0: number, s1: number, y: number, band: THREE.Material, tile: THREE.Material) {
  cb.box(band, F, s0, s1, 0, 0.03, y - 0.28, y - 0.02);
  cb.box(band, F, s0, s1, 0, 0.22, y - 0.04, y + 0.02);
  const n = Math.round((s1 - s0) / 0.22);
  for (let i = 0; i < n; i++) {
    const s = s0 + ((i + 0.5) * (s1 - s0)) / n;
    const g = new THREE.CylinderGeometry(0.09, 0.09, 0.34, 8, 1, false, Math.PI / 2, Math.PI); g.rotateX(Math.PI / 2);
    cb.geo(tile, g, F, s, 0.17, y + 0.02);
  }
}
/** Hip roof over a rectangle given in the street frame (s0..s1 x v0..v1). */
function hipOver(cb: CB, tile: THREE.Material, s0: number, s1: number, v0: number, v1: number, y: number, rise: number, over = 0.3) {
  const F = Fr.on(Q(s0, v0), Q(s1, v0));
  cb.geo(tile, hipRoof(s1 - s0, v1 - v0, rise, over), F, (s1 - s0) / 2, (v1 - v0) / 2, y);   // n points to +v, into the rectangle
}
/** A gable roof along v (ridge parallel to the v axis) over s0..s1 x v0..v1, ridge at s = sr, open ends. */
function gableAlongV(cb: CB, tile: THREE.Material, s0: number, s1: number, sr: number, v0: number, v1: number, yE0: number, yE1: number, yR: number, over = 0.3) {
  const p = (s: number, v: number, y: number) => { const [x, z] = Q(s, v); return [x, y, z]; };
  const k0 = (yR - yE0) / (sr - s0), k1 = (yR - yE1) / (s1 - sr);
  const a0 = s0 - over, a1 = s1 + over, ya0 = yE0 - k0 * over, ya1 = yE1 - k1 * over;
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute([
    ...p(a0, v0, ya0), ...p(sr, v0, yR), ...p(sr, v1, yR), ...p(a0, v0, ya0), ...p(sr, v1, yR), ...p(a0, v1, ya0),
    ...p(a1, v0, ya1), ...p(sr, v1, yR), ...p(sr, v0, yR), ...p(a1, v0, ya1), ...p(a1, v1, ya1), ...p(sr, v1, yR),
  ], 3));
  geo.computeVertexNormals();
  cb.b.add(tile, geo);
  // make both faces visible whatever the winding: add the reversed copy
  const back = geo.clone(); const pa = back.getAttribute('position') as THREE.BufferAttribute;
  for (let i = 0; i < pa.count; i += 3) { const t = [pa.getX(i), pa.getY(i), pa.getZ(i)]; pa.setXYZ(i, pa.getX(i + 2), pa.getY(i + 2), pa.getZ(i + 2)); pa.setXYZ(i + 2, t[0], t[1], t[2]); }
  back.computeVertexNormals(); cb.b.add(tile, back);
}
/** Gabled dormer in a roof: front wall at o = -set, a two-leaf window in a stone frame, white gable, tiled slopes. */
function dormer(cb: CB, F: Fr, s: number, set: number, y0: number, w: number, hw: number, dep: number, wall: THREE.Material, stone: THREE.Material, tile: THREE.Material, frame: THREE.Material, grille?: THREE.Material) {
  const Fd = F.sub(0, -set);
  cb.box(wall, Fd, s - w / 2, s + w / 2, -dep, 0, y0, y0 + hw);
  sash(cb, Fd, s, y0 + hw - 1.2, w * 0.5, 0.98, { outer: frame, cols: 2, rows: 3, surround: stone, sw: 0.09, sp: 0.04, sill: stone, grille });
  const gh = 0.7;
  const tri = new THREE.Shape([new THREE.Vector2(-w / 2 - 0.06, 0), new THREE.Vector2(w / 2 + 0.06, 0), new THREE.Vector2(0, gh + 0.05)]);
  const tg = new THREE.ExtrudeGeometry(tri, { depth: 0.12, bevelEnabled: false }); tg.translate(0, 0, -0.06);
  cb.geo(wall, tg, Fd, s, 0, y0 + hw);
  cb.box(wall, Fd, s - w / 2 - 0.08, s + w / 2 + 0.08, -0.02, 0.1, y0 + hw - 0.1, y0 + hw);
  const W = w / 2 + 0.18, d0 = 0.12, d1 = -dep;
  const p = (ss: number, o: number, y: number) => { const [x, z] = Fd.W(s + ss, o); return [x, y, z]; };
  const roof = new THREE.BufferGeometry();
  roof.setAttribute('position', new THREE.Float32BufferAttribute([
    ...p(-W, d0, y0 + hw - 0.05), ...p(0, d0, y0 + hw + gh + 0.06), ...p(0, d1, y0 + hw + gh + 0.06),
    ...p(-W, d0, y0 + hw - 0.05), ...p(0, d1, y0 + hw + gh + 0.06), ...p(-W, d1, y0 + hw - 0.05),
    ...p(W, d0, y0 + hw - 0.05), ...p(0, d1, y0 + hw + gh + 0.06), ...p(0, d0, y0 + hw + gh + 0.06),
    ...p(W, d0, y0 + hw - 0.05), ...p(W, d1, y0 + hw - 0.05), ...p(0, d1, y0 + hw + gh + 0.06),
  ], 3));
  roof.computeVertexNormals(); cb.b.add(tile, roof);
}
/** Plank door (green or wood), vertical boards set in a leaf, a horizontal rail; in its surround via door() style. */
function plankDoor(cb: CB, F: Fr, s: number, y: number, w: number, h: number, leaf: string, surround: THREE.Material, sw: number, leaves = 2) {
  const s0 = s - w / 2, s1 = s + w / 2, top = y + h, dp = 0.12;
  cb.box(surround, F, s0 - sw, s0, 0, dp, y, top + sw); cb.box(surround, F, s1, s1 + sw, 0, dp, y, top + sw); cb.box(surround, F, s0 - sw, s1 + sw, 0, dp, top, top + sw);
  cb.box(darkM(), F, s0, s1, 0, 0.005, y, top);
  const lm = paintMat(leaf, 0.7, 0.05), gm = paintMat(new THREE.Color(leaf).multiplyScalar(0.7).getStyle(), 0.8, 0);
  cb.box(lm, F, s0 + 0.01, s1 - 0.01, 0.005, 0.035, y, top);
  for (let x = s0 + 0.09; x < s1 - 0.05; x += 0.09) cb.box(gm, F, x - 0.006, x + 0.006, 0.035, 0.04, y + 0.02, top - 0.02);
  if (leaves === 2) cb.box(gm, F, s - 0.012, s + 0.012, 0.035, 0.045, y, top);
  cb.box(gm, F, s0 + 0.02, s1 - 0.02, 0.035, 0.045, y + h * 0.42, y + h * 0.45);
  cb.box(paintMat('#b9b9b5', 0.3, 0.8), F, s + (leaves === 2 ? 0.07 : w / 2 - 0.12), s + (leaves === 2 ? 0.1 : w / 2 - 0.09), 0.045, 0.08, y + 1.0, y + 1.12);
  cb.box(paintMat('#d8d5cd', 0.8, 0), F, s0 - sw, s1 + sw, 0, dp + 0.15, y - 0.04, y + 0.03);
}

// ---------------------------------------------------------------- textures
const curtainTex = lazy(() => textTex(128, 128, (x) => {
  x.fillStyle = '#e9e7e1'; x.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 128; i += 8) { x.fillStyle = 'rgba(120,115,105,0.12)'; x.fillRect(i, 0, 3, 128); }
  x.fillStyle = 'rgba(80,75,70,0.2)'; x.fillRect(0, 0, 128, 10);
}));
const darkShopTex = lazy(() => textTex(256, 256, (x) => {
  const g = x.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, '#3a3836'); g.addColorStop(1, '#1d1c1b'); x.fillStyle = g; x.fillRect(0, 0, 256, 256);
  x.fillStyle = 'rgba(255,255,255,0.08)'; x.fillRect(20, 0, 30, 256); x.fillRect(150, 0, 18, 256);
  x.fillStyle = '#4b4239'; x.fillRect(30, 170, 190, 50);
}));
/** The crockery shop's windows: glass shelves of plates, bowls and jugs. */
const crockeryTex = lazy(() => textTex(512, 320, (x) => {
  x.fillStyle = '#e9ece9'; x.fillRect(0, 0, 512, 320);
  const r = rng(21);
  for (const Y of [95, 195, 300]) { x.fillStyle = '#cfd3d0'; x.fillRect(0, Y, 512, 6); }
  for (let k = 0; k < 3; k++) for (let i = 0; i < 9; i++) {
    const X = 20 + i * 55 + r() * 8, Y = [90, 190, 295][k];
    const c = ['#f3f1ec', '#8fb4d6', '#e2a54a', '#c9dbe8', '#5d86b6', '#f0e2c4', '#d76b4a'][Math.floor(r() * 7)];
    x.fillStyle = c; x.beginPath(); x.ellipse(X + 20, Y - 22, 22, 20, 0, 0, Math.PI * 2); x.fill();
    x.strokeStyle = 'rgba(0,0,0,0.15)'; x.lineWidth = 2; x.stroke();
  }
  x.fillStyle = 'rgba(255,255,255,0.15)'; x.fillRect(60, 0, 40, 320); x.fillRect(330, 0, 25, 320);
}));
const frostTex = lazy(() => textTex(64, 128, (x) => { x.fillStyle = '#c8d3d1'; x.fillRect(0, 0, 64, 128); x.fillStyle = 'rgba(255,255,255,0.25)'; x.fillRect(8, 50, 48, 30); }));
/** White iron grille of the barred windows (verticals, a band of squares at mid height). */
const barsTex = lazy(() => textTex(128, 160, (x) => {
  x.clearRect(0, 0, 128, 160); x.strokeStyle = '#f2f2ee'; x.lineWidth = 5;
  for (let i = 1; i < 5; i++) { x.beginPath(); x.moveTo(i * 25.6, 0); x.lineTo(i * 25.6, 160); x.stroke(); }
  for (const Y of [40, 80, 120]) { x.beginPath(); x.moveTo(0, Y); x.lineTo(128, Y); x.stroke(); }
  x.lineWidth = 7; x.strokeRect(2, 2, 124, 156);
}));
const crossGrille = lazy(() => textTex(128, 160, (x) => {
  x.clearRect(0, 0, 128, 160); x.strokeStyle = '#f2f2ee'; x.lineWidth = 6;
  x.beginPath(); x.moveTo(64, 0); x.lineTo(64, 160); x.moveTo(0, 54); x.lineTo(128, 54); x.moveTo(0, 108); x.lineTo(128, 108); x.stroke();
  x.lineWidth = 4; x.beginPath(); x.moveTo(0, 0); x.lineTo(64, 54); x.lineTo(128, 0); x.moveTo(0, 160); x.lineTo(64, 108); x.lineTo(128, 160); x.stroke();
}));
const kazamiRound = lazy(() => textTex(256, 256, (x) => {
  x.clearRect(0, 0, 256, 256);
  x.fillStyle = '#ffffff'; x.beginPath(); x.arc(128, 128, 124, 0, Math.PI * 2); x.fill();
  x.strokeStyle = '#e0412b'; x.lineWidth = 14; x.beginPath(); x.arc(128, 128, 112, 0, Math.PI * 2); x.stroke();
  x.fillStyle = '#e0412b'; x.font = '800 46px Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('KAZAMI', 128, 92);
  x.fillStyle = '#f08c2a'; x.beginPath(); x.ellipse(128, 140, 70, 20, 0, 0, Math.PI * 2); x.fill();
  x.fillStyle = '#e0412b'; x.font = '800 40px Arial'; x.fillText('SUSHI', 128, 194);
}));
const kazamiFascia = lazy(() => textTex(512, 96, (x) => {
  x.fillStyle = '#ee6b2a'; x.fillRect(0, 0, 512, 96);
  x.fillStyle = '#ffffff'; x.font = '800 54px Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('KAZAMI SUSHI', 256, 50);
}));
const glassShopTex = lazy(() => textTex(256, 256, (x) => {
  const g = x.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, '#61707a'); g.addColorStop(1, '#2d3236'); x.fillStyle = g; x.fillRect(0, 0, 256, 256);
  x.fillStyle = '#4f7a4a'; for (let i = 0; i < 6; i++) x.fillRect(10 + i * 42, 150, 26, 106);
  x.fillStyle = 'rgba(255,255,255,0.12)'; x.fillRect(40, 0, 30, 256);
}));

// ---------------------------------------------------------------- the build
function build(cb: CB) {
  const white = plasterMat('#fdfdfb');
  const lime = stoneMat('#ddd7c8'), quoinM = stoneMat('#d3cdbe'), joint = paintMat('#9d978a', 0.9, 0);
  const grey = paintMat('#6c7175', 0.85, 0), greyD = paintMat('#53585c', 0.85, 0);
  const cornice = paintMat('#f3f2ee', 0.75, 0), sashW = paintMat('#f4f4f1', 0.5, 0.05);
  const tile = tileMat('#c4653f'), curtain = pic(curtainTex(), 0.1), bars = cut(barsTex());
  const gAt = (F: Fr, a: number, b: number) => Math.min(cb.ground(F.W(a + 0.3, 0.8)), cb.ground(F.W((a + b) / 2, 0.8)), cb.ground(F.W(b - 0.3, 0.8)));

  // ======================================================= 285865514: nº 9 / 11
  {
    const s0 = JW, s1 = -22.0, D = 10.3;
    const ring = R([[s0, VS], [s1, VS], [s1, 17.3], [-25.6, 17.3], [-25.6, D], [s0, D]]);
    const g0 = cb.base(ring), g = gAt(FS, fs(s1), fs(s0)), TOP = 7.0;
    cb.mass(white, ring, g0 - 0.5, g + TOP - 0.1);
    cb.mass(paintMat('#bcb5aa', 0.95, 0), ring, g + TOP - 0.12, g + TOP - 0.08, false);
    // cornice and the low parapet, front and Jornal do Algarve side
    for (const [F, a, b] of [[FS, fs(s1), fs(s0)], [FJ, fj(VS), fj(D)]] as [Fr, number, number][]) {
      cb.box(cornice, F, a, b, 0, 0.1, g + 6.5, g + 6.65); cb.box(cornice, F, a - 0.03, b + 0.03, 0, 0.2, g + 6.65, g + 6.78);
      cb.box(white, F, a, b, -0.22, 0, g + 6.78, g + TOP + 0.05); cb.box(cornice, F, a - 0.02, b + 0.02, -0.25, 0.04, g + TOP + 0.05, g + TOP + 0.11);
    }
    // grey plinth, string course, the corner pilaster on Rua Jornal do Algarve
    cb.box(greyD, FS, fs(s1), fs(s0), 0, 0.03, g0 - 0.3, g + 0.55); cb.box(greyD, FJ, fj(VS), fj(D), 0, 0.03, g0 - 0.3, g + 0.55);
    cb.box(grey, FS, fs(s1), fs(s0), 0, 0.05, g + 3.2, g + 3.36); cb.box(grey, FJ, fj(VS), fj(D), 0, 0.05, g + 3.2, g + 3.36);
    cb.box(grey, FS, fs(s0 + 0.5), fs(s0), 0, 0.06, g0 - 0.3, g + 6.5); cb.box(grey, FJ, fj(VS), fj(VS + 0.5), 0, 0.06, g0 - 0.3, g + 6.5);
    // nº 11: the big dark window in its heavy grey frame and the dark double door
    sash(cb, FS, fs(-35.4), g + 0.6, 2.2, 1.95, { outer: paintMat('#3b2a22', 0.6, 0.05), cols: 2, rows: 1, surround: grey, sw: 0.38, sp: 0.07, sill: grey, inner: pic(darkShopTex(), 0.04) });
    door(cb, FS, fs(-32.8), g, 1.1, 2.45, { kind: 'double-glazed', leaf: '#3a2a22', surround: paintMat('#ece6d8', 0.7, 0), sw: 0.12, depth: 0.1 });
    // nº 9, the crockery shop: big cream-framed window, the open door, the small window
    const cream = paintMat('#ece1c8', 0.6, 0.05);
    sash(cb, FS, fs(-28.2), g + 0.55, 2.7, 1.85, { outer: cream, cols: 1, rows: 1, ft: 0.09, surround: cream, sw: 0.08, sp: 0.06, sill: cream, inner: pic(crockeryTex(), 0.12) });
    { // the open door: cream frame, dark interior with shelves
      const s = fs(-25.4), w = 1.05, h = 2.5;
      cb.box(cream, FS, s - w / 2 - 0.1, s - w / 2, 0, 0.08, g, g + h + 0.1); cb.box(cream, FS, s + w / 2, s + w / 2 + 0.1, 0, 0.08, g, g + h + 0.1); cb.box(cream, FS, s - w / 2 - 0.1, s + w / 2 + 0.1, 0, 0.08, g + h, g + h + 0.1);
      cb.plane(pic(darkShopTex(), 0.05), FS, s, 0.006, g + h / 2, w, h);
      cb.box(paintMat('#8b6a4d', 0.6, 0.05), FS, s - w / 2, s - w / 2 + 0.09, 0.006, 0.4, g, g + h);   // the leaf swung in
    }
    sash(cb, FS, fs(-23.45), g + 0.8, 1.95, 1.55, { outer: cream, cols: 1, rows: 1, ft: 0.08, surround: cream, sw: 0.08, sp: 0.06, sill: cream, inner: pic(crockeryTex(), 0.12) });
    // upstairs: barred casements in grey surrounds
    for (const s of [-23.45, -25.4, -28.2, -32.8, -35.4]) sash(cb, FS, fs(s), g + 3.95, 0.95, 1.3, { outer: sashW, cols: 2, rows: 1, surround: grey, sw: 0.2, sp: 0.06, sill: grey, inner: curtain, grille: bars });
    // white downpipe
    cb.box(paintMat('#efefec', 0.5, 0), FS, fs(-30.35), fs(-30.25), 0.02, 0.1, g + 1.6, g + 6.5);
  }

  // ======================================================= 285865516: nº 7 and its Rua da Princesa front
  {
    const s0 = -22.0, s1 = PW, V1 = 21.5;
    const ring = R([[s0, VS], [s1, VS], [s1, V1], [s0, V1]]);
    const g0 = cb.base(ring), g = gAt(FS, fs(s1), fs(s0)), gP = gAt(FPE, fpe(V1), fpe(VS));
    const EAVE_P = 3.35, RIDGE = 6.1, SR = -19.2, PAR = 6.45;
    cb.mass(white, ring, g0 - 0.5, g + EAVE_P);
    // the gable roof along Rua da Princesa (west eave in the valley against nº 9/11)
    gableAlongV(cb, tile, s0 + 0.05, s1, SR, VS + 0.25, V1, g + 4.4, gP + EAVE_P, g + RIDGE, 0.3);
    { // the gable wall up to the parapet on Humberto Delgado (the whole front, flat top) and the far gable end
      const L = s1 - s0;
      cb.box(white, FS, fs(s1), fs(s0), -0.3, 0, g + EAVE_P, g + PAR);
      cb.box(paintMat('#8a8f93', 0.85, 0), FS, fs(s1) - 0.02, fs(s0) + 0.02, -0.34, 0.06, g + PAR, g + PAR + 0.1);
      const sh = new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(L, 0), new THREE.Vector2(L, 4.4 - EAVE_P), new THREE.Vector2(s1 - SR, RIDGE - EAVE_P), new THREE.Vector2(0, 0.05)]);
      const gg = new THREE.ExtrudeGeometry(sh, { depth: 0.25, bevelEnabled: false });
      cb.geo(white, gg, Fr.on(Q(s1, V1), Q(s0, V1)), 0, 0, g + EAVE_P);
    }
    // HD front: grey corner pilaster (both faces), plinth, string course, the bronze door, windows
    cb.box(grey, FS, fs(s1), fs(s1 - 0.55), 0, 0.07, g0 - 0.3, g + PAR); cb.box(grey, FPE, fpe(VS + 0.55), fpe(VS), 0, 0.07, g0 - 0.3, gP + EAVE_P - 0.3);
    cb.box(greyD, FS, fs(s1), fs(-18.0), 0, 0.03, g0 - 0.3, g + 0.6); cb.box(greyD, FS, fs(-19.4), fs(s0), 0, 0.03, g0 - 0.3, g + 0.6);
    cb.box(grey, FS, fs(s1), fs(s0), 0, 0.05, g + 3.45, g + 3.62);
    door(cb, FS, fs(-18.7), g, 1.0, 2.45, { kind: 'double-glazed', leaf: '#3a332e', surround: grey, sw: 0.25, depth: 0.12 });
    sash(cb, FS, fs(-20.9), g + 0.95, 0.9, 1.45, { outer: sashW, cols: 2, rows: 2, surround: grey, sw: 0.2, sp: 0.06, sill: grey, inner: curtain });
    for (const s of [-18.7, -20.9]) sash(cb, FS, fs(s), g + 4.15, 0.95, 1.25, { outer: sashW, cols: 2, rows: 2, surround: grey, sw: 0.2, sp: 0.06, sill: grey, inner: curtain, grille: bars });
    // Rua da Princesa front: plinth, the eave, door, French window, door, two dormers
    cb.box(greyD, FPE, fpe(V1), fpe(VS), 0, 0.03, g0 - 0.3, gP + 0.5);
    beirado(cb, FPE, fpe(V1), fpe(VS + 0.55), gP + EAVE_P, cornice, tile);
    const stoneG = paintMat('#c9c7c0', 0.8, 0);
    plankDoor(cb, FPE, fpe(7.0), gP, 0.9, 2.1, '#6b4a33', stoneG, 0.16, 1);
    sash(cb, FPE, fpe(11.9), gP + 0.75, 1.4, 1.6, { outer: sashW, cols: 2, rows: 3, surround: stoneG, sw: 0.2, sp: 0.07, sill: stoneG, inner: curtain, grille: cut(crossGrille()) });
    plankDoor(cb, FPE, fpe(17.4), gP, 1.4, 2.2, '#6b4a33', stoneG, 0.18, 2);
    dormer(cb, FPE, fpe(10.2), 0.9, gP + EAVE_P + 0.2, 1.55, 1.55, 1.8, white, cornice, tile, sashW, cut(crossGrille()));
    dormer(cb, FPE, fpe(15.2), 0.9, gP + EAVE_P + 0.2, 1.2, 1.3, 1.6, white, cornice, tile, sashW);
  }

  // ======================================================= 285865521: nº 5 (and its Rua da Princesa side)
  {
    const s0 = PE, s1 = 2.6, V1 = 14.45, EAVE = 3.9;
    const ring = R([[s0, VS], [s1, VS], [s1, V1], [s0, V1]]);
    const g0 = cb.base(ring), g = gAt(FS, fs(s1), fs(s0)), gP = gAt(FPW, fpw(VS), fpw(V1));
    cb.mass(white, ring, g0 - 0.5, g + EAVE);
    hipOver(cb, tile, s0, s1 - 0.1, VS, V1, g + EAVE, 1.0, 0.3);
    cb.box(greyD, FS, fs(s1), fs(0.25), 0, 0.03, g0 - 0.3, g + 0.6); cb.box(greyD, FS, fs(-0.95), fs(s0), 0, 0.03, g0 - 0.3, g + 0.6);
    cb.box(greyD, FPW, fpw(VS), fpw(V1), 0, 0.03, g0 - 0.3, gP + 0.6);
    beirado(cb, FS, fs(0.9), fs(s0), g + EAVE, cornice, tile);
    beirado(cb, FPW, fpw(VS), fpw(V1), gP + EAVE, cornice, tile);
    // frosted glass door, the big window in its heavy grey frame
    sash(cb, FS, fs(-0.35), g + 0.02, 0.85, 2.3, { outer: paintMat('#c9cccb', 0.4, 0.5), cols: 1, rows: 1, ft: 0.05, surround: grey, sw: 0.24, sp: 0.07, inner: pic(frostTex(), 0.1), glass: clearGlass() });
    sash(cb, FS, fs(-4.6), g + 0.95, 1.7, 1.45, { outer: paintMat('#d9dbda', 0.4, 0.4), cols: 1, rows: 1, ft: 0.05, surround: grey, sw: 0.32, sp: 0.08, sill: grey, inner: pic(darkShopTex(), 0.05) });
    // the ramped parapet up to nº 3
    {
      const sh = new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(1.7, 0), new THREE.Vector2(1.7, 0.25), new THREE.Vector2(0, 1.45)]);
      cb.geo(white, new THREE.ExtrudeGeometry(sh, { depth: 0.3, bevelEnabled: false }), FS, fs(s1), -0.3, g + EAVE);
      const cop = new THREE.Shape([new THREE.Vector2(-0.05, 1.45), new THREE.Vector2(1.75, 0.25), new THREE.Vector2(1.75, 0.35), new THREE.Vector2(-0.05, 1.55)]);
      cb.geo(grey, new THREE.ExtrudeGeometry(cop, { depth: 0.36, bevelEnabled: false }), FS, fs(s1), -0.31, g + EAVE);
      cb.box(white, FS, fs(0.9), fs(s1), -0.3, 0, g + EAVE - 0.3, g + EAVE + 0.25);
    }
    // its Rua da Princesa window
    sash(cb, FPW, fpw(11.4), gP + 1.35, 0.95, 1.1, { outer: sashW, cols: 1, rows: 1, surround: grey, sw: 0.24, sp: 0.07, sill: grey, inner: pic(frostTex(), 0.08) });
  }

  // ======================================================= 285865522 + 285865523: Rua da Princesa 34 and 32
  {
    const V0 = 14.45, V1 = 30.5, EAVE = 3.85, s1 = -2.6;
    for (const [a, b] of [[V0, 20.7], [20.7, V1]] as [number, number][]) {
      const ring = R([[PE, a], [s1, a], [s1, b], [PE, b]]);
      const g0 = cb.base(ring), gP = gAt(FPW, fpw(a), fpw(b));
      cb.mass(white, ring, g0 - 0.5, gP + EAVE);
      hipOver(cb, tile, PE, s1, a, b, gP + EAVE, 0.95, 0.3);
      cb.box(greyD, FPW, fpw(a), fpw(b), 0, 0.03, g0 - 0.3, gP + 0.55);
      beirado(cb, FPW, fpw(a), fpw(b), gP + EAVE, cornice, tile);
    }
    const gP = gAt(FPW, fpw(V0), fpw(V1));
    // 34: a pair of narrow green doors in one grey surround (a pier between them)
    {
      const c = fpw(18.8), sw = 0.22;
      cb.box(grey, FPW, c - 0.75, c + 0.75, 0, 0.08, gP + 2.3, gP + 2.55);
      cb.box(grey, FPW, c - 0.75, c - 0.55, 0, 0.08, gP, gP + 2.3); cb.box(grey, FPW, c + 0.55, c + 0.75, 0, 0.08, gP, gP + 2.3); cb.box(grey, FPW, c - 0.08, c + 0.08, 0, 0.08, gP, gP + 2.3);
      plankDoor(cb, FPW, c - 0.315, gP, 0.47, 2.1, '#2f6b45', grey, 0.001, 1); plankDoor(cb, FPW, c + 0.315, gP, 0.47, 2.1, '#2f6b45', grey, 0.001, 1);
      void sw;
    }
    cb.box(paintMat('#d9cdb8', 0.95, 0), FPW, fpw(19.7), fpw(20.2), 0, 0.01, gP + 1.5, gP + 1.85);   // the bare patch in the render
    // 32: the big green plank door, the meter box, the door with the iron gate
    plankDoor(cb, FPW, fpw(22.25), gP, 1.25, 2.45, '#2f6b45', grey, 0.24, 2);
    cb.box(paintMat('#eeeeea', 0.6, 0), FPW, fpw(23.1), fpw(23.45), 0.01, 0.1, gP + 1.15, gP + 1.4);
    plankDoor(cb, FPW, fpw(24.4), gP, 0.95, 2.3, '#2f6b45', grey, 0.22, 2);
    cb.plane(cut(barsTexDark()), FPW, fpw(24.4), 0.09, gP + 1.15, 0.9, 2.25);
    for (const v of [27.6, 29.6]) cb.box(paintMat('#ecebe6', 0.6, 0), FPW, fpw(v) - 0.05, fpw(v) + 0.05, 0.02, 0.09, gP + 0.6, gP + EAVE - 0.3);   // downpipes
  }

  // ======================================================= 285865517: Rua da Princesa 37/39 (loggia upstairs)
  {
    const s0 = -22.8, V0 = 21.5, V1 = 32.9;
    const ring = R([[s0, V0], [PW, V0], [PW, V1], [s0, V1]]);
    const g0 = cb.base(ring), gP = gAt(FPE, fpe(V1), fpe(V0)), Y1 = 4.1, TOP = 8.2, SET = 1.0;
    cb.mass(white, ring, g0 - 0.5, gP + Y1);
    cb.mass(white, R([[s0, V0], [PW - SET - 0.9, V0], [PW - SET - 0.9, V1], [s0, V1]]), gP + Y1, gP + TOP);
    cb.box(paintMat('#c99c68', 0.95, 0), Fr.on(Q(PW, V0), Q(s0, V0)), 0, PW - s0, 0, 0.03, gP + Y1, gP + TOP);   // its bare ochre side over nº 7's roof
    cb.box(cornice, FPE, fpe(V1), fpe(V0), 0, 0.12, gP + Y1 - 0.15, gP + Y1 + 0.05);
    cb.box(white, FPE, fpe(V1), fpe(V0), -0.2, 0, gP + Y1, gP + Y1 + 0.55); cb.box(cornice, FPE, fpe(V1), fpe(V0), -0.22, 0.03, gP + Y1 + 0.55, gP + Y1 + 0.62);
    cb.box(greyD, FPE, fpe(V1), fpe(V0), 0, 0.02, g0 - 0.3, gP + 0.35);
    // ground floor: the wide double door (39) with a grilled transom, the narrow one
    plankDoor(cb, FPE, fpe(23.4), gP, 1.5, 2.1, '#3e6b4b', white, 0.001, 2);
    cb.plane(cut(barsTexDark()), FPE, fpe(23.4), 0.05, gP + 2.28, 1.5, 0.32);
    cb.box(darkM(), FPE, fpe(23.4) - 0.75, fpe(23.4) + 0.75, 0, 0.004, gP + 2.1, gP + 2.45);
    plankDoor(cb, FPE, fpe(27.6), gP, 0.85, 2.15, '#3e6b4b', white, 0.001, 2);
    for (const [v, w] of [[26.0, 0.5], [30.0, 0.55]] as [number, number][]) sash(cb, FPE, fpe(v), gP + 1.4, w, 0.75, { outer: sashW, cols: 1, rows: 1, inner: curtain });
    cb.box(paintMat('#d8ccb7', 0.95, 0), FPE, fpe(22.2) - 0.3, fpe(22.2) + 0.2, 0, 0.01, gP + 1.6, gP + 2.1);
    // upstairs: the loggia: square pillars along the setback line, a recessed wall with windows, the top coping
    const Fu = FPE.sub(0, -SET);
    const LOG = 0.9;
    for (const v of [V0, V1]) { const Fe = Fr.on(Q(PW - SET, v), Q(PW - SET - LOG, v)); void Fe; }   // depth of the loggia behind the pillars
    cb.box(paintMat('#ece9e1', 0.9, 0), Fu, fpe(V1), fpe(V0), -LOG - 0.02, -LOG, gP + Y1, gP + TOP - 0.6);
    cb.box(white, Fu, fpe(V1), fpe(V0), -LOG, 0, gP + TOP - 0.6, gP + TOP);
    cb.box(cornice, Fu, fpe(V1) - 0.05, fpe(V0) + 0.05, -0.05, 0.1, gP + TOP - 0.05, gP + TOP + 0.08);
    for (const v of [21.75, 24.6, 27.5, 30.4, 32.65]) cb.box(white, Fu, fpe(v) - 0.25, fpe(v) + 0.25, -0.5, 0, gP + Y1, gP + TOP - 0.6);
    for (const v of [23.2, 26.0, 29.0]) sash(cb, Fu.sub(0, -LOG), fpe(v), gP + Y1 + 1.1, 1.0, 1.0, { outer: sashW, cols: 2, rows: 1, inner: curtain });
    cb.box(grey, Fu, fpe(V1), fpe(V0), -LOG, -0.3, gP + Y1 + 0.02, gP + Y1 + 0.04);
  }

  // ======================================================= 285870784: the Pombaline block, nº 1/3 and Av. 93-103
  {
    const s0 = 2.6, V1 = 30.5, EAVE = 7.0;
    const ring = R([[s0, VS], [SA, VS], [SA, V1], [s0, V1]]);
    const g0 = cb.base(ring), gH = gAt(FS, fs(SA), fs(s0)), gA = gAt(FA, fa(V1), fa(VS)), g = Math.min(gH, gA);
    cb.mass(white, ring, g0 - 0.5, g + EAVE);
    // roof: the avenida range (ridge at s 10.7, hip at the Humberto Delgado end, open against the next block), the back flat
    {
      const F = Fr.on(Q(SA, VS), Q(SA, VS + 1));   // t = south, n = west (into the block)
      const D = SA - 6.4, L = V1 - VS, over = 0.35, H = 2.9;
      const Dd = D / 2 + over, Hh = H * (Dd / (D / 2)), x0 = -over, x1 = L, r0 = x0 + Dd;
      const p = (l: number, o: number, y: number) => { const [x, z] = F.W(l, o); return [x, g + EAVE + y, z]; };
      // o = +Dd is the back (west), o = -Dd... place the centre line at o = D/2 (the ridge)
      const c = D / 2;
      const t = [
        ...p(x0, c - Dd, 0), ...p(x1, c - Dd, 0), ...p(r0, c, Hh), ...p(x1, c - Dd, 0), ...p(x1, c, Hh), ...p(r0, c, Hh),
        ...p(x0, c + Dd, 0), ...p(r0, c, Hh), ...p(x1, c + Dd, 0), ...p(x1, c + Dd, 0), ...p(r0, c, Hh), ...p(x1, c, Hh),
        ...p(x0, c - Dd, 0), ...p(r0, c, Hh), ...p(x0, c + Dd, 0),
      ];
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(t, 3)); geo.computeVertexNormals();
      cb.b.add(tile, geo);
      const back = geo.clone(); const pa = back.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < pa.count; i += 3) { const q = [pa.getX(i), pa.getY(i), pa.getZ(i)]; pa.setXYZ(i, pa.getX(i + 2), pa.getY(i + 2), pa.getZ(i + 2)); pa.setXYZ(i + 2, q[0], q[1], q[2]); }
      back.computeVertexNormals(); cb.b.add(tile, back);
      cb.mass(paintMat('#bcb5aa', 0.95, 0), R([[s0, VS], [6.4, VS], [6.4, V1], [s0, V1]]), g + EAVE - 0.02, g + EAVE + 0.02, false);
    }
    quoin(cb, FA, fa(VS), FS, fs(SA), g, g + EAVE - 0.3, quoinM, joint);
    eave(cb, FS, fs(SA), fs(s0), g + EAVE, cornice); eave(cb, FA, fa(V1), fa(VS), g + EAVE, cornice);
    // Humberto Delgado front: grey plinth and string course, the stone-framed shop window, glazed doors, upstairs windows
    cb.box(greyD, FS, fs(SA - 0.85), fs(s0), 0, 0.03, g0 - 0.3, g + 0.55);
    cb.box(grey, FS, fs(SA - 0.85), fs(s0), 0, 0.05, g + 3.3, g + 3.45);
    sash(cb, FS, fs(12.75), g + 0.7, 1.55, 1.75, { outer: paintMat('#c9cccb', 0.4, 0.5), cols: 1, rows: 1, surround: lime, sw: 0.32, sp: 0.09, sill: lime, inner: pic(darkShopTex(), 0.05) });
    for (const [s, w] of [[9.6, 0.9], [7.6, 0.9]] as [number, number][]) sash(cb, FS, fs(s), g + 0.02, w, 2.35, { outer: paintMat('#c9cccb', 0.4, 0.5), cols: 1, rows: 1, surround: grey, sw: 0.22, sp: 0.07, inner: pic(glassShopTex(), 0.05), glass: clearGlass() });
    sash(cb, FS, fs(5.6), g + 0.02, 1.35, 2.4, { outer: paintMat('#c9cccb', 0.3, 0.6), cols: 2, rows: 1, ft: 0.03, surround: grey, sw: 0.3, sp: 0.08, inner: pic(glassShopTex(), 0.06), glass: clearGlass() });
    for (const s of [9.6, 7.6, 5.6]) sash(cb, FS, fs(s), g + 4.0, 1.0, 1.55, { outer: sashW, cols: 2, rows: 3, surround: lime, sw: 0.16, sp: 0.06, sill: lime, inner: curtain });
    // avenida front: seven bays, French windows on balconies; the ground floor's shop fronts
    const bays = [0, 1, 2, 3, 4, 5, 6].map((k) => 6.25 + 3.75 * k);   // v
    for (const v of bays) {
      sash(cb, FA, fa(v), g + 3.65, 1.15, 2.35, { outer: sashW, cols: 2, rows: 4, surround: lime, sw: 0.2, sp: 0.07, topLight: 0.45, inner: curtain });
      ironBalcony(cb, FA, fa(v), g + 3.65, 1.75, 0.45, lime, null);
    }
    cb.box(greyD, FA, fa(V1), fa(VS + 0.85), 0, 0.025, g0 - 0.3, g + 0.35);
    const gOpen = (v: number, w: number, h: number) => {
      const a = fa(v);
      cb.box(lime, FA, a - w / 2 - 0.2, a - w / 2, 0, 0.07, g0 - 0.3, g + h + 0.2); cb.box(lime, FA, a + w / 2, a + w / 2 + 0.2, 0, 0.07, g0 - 0.3, g + h + 0.2);
      cb.box(lime, FA, a - w / 2 - 0.2, a + w / 2 + 0.2, 0, 0.07, g + h, g + h + 0.2);
      cb.box(darkM(), FA, a - w / 2, a + w / 2, 0, 0.004, g, g + h);
    };
    const alu = paintMat('#d9dbda', 0.4, 0.4);
    // bay 1 (6.25): a stone-framed door; bay 2 (10): the shop window with plants; bay 3 (13.75): Kazami's glazed door
    gOpen(bays[0], 1.2, 2.55); door(cb, FA, fa(bays[0]), g, 1.2, 2.55, { kind: 'double-glazed', leaf: '#4a3a30', surround: lime, sw: 0.0001, depth: 0.1, threshold: null });
    gOpen(bays[1], 1.6, 2.55); sash(cb, FA, fa(bays[1]), g + 0.5, 1.6, 2.05, { outer: alu, cols: 1, rows: 1, inner: pic(glassShopTex(), 0.06), glass: clearGlass() });
    gOpen(bays[2], 1.2, 2.55); sash(cb, FA, fa(bays[2]), g + 0.02, 1.2, 2.53, { outer: paintMat('#2a2b2c', 0.4, 0.4), cols: 1, rows: 1, ft: 0.07, inner: pic(darkShopTex(), 0.05), glass: clearGlass() });
    cb.box(paintMat('#ee6b2a', 0.6, 0), FA, fa(bays[2]) - 1.3, fa(bays[2]) + 1.3, 0, 0.1, g + 2.85, g + 3.3);
    cb.plane(pic(kazamiFascia(), 0.15), FA, fa(bays[2]), 0.105, g + 3.075, 2.56, 0.43);
    // bay 4 (17.5): the glazed shop front under a segmental head; bay 5 (21.25): the brown double door; the round sign
    gOpen(bays[3], 1.8, 2.6); sash(cb, FA, fa(bays[3]), g + 0.3, 1.8, 2.3, { outer: alu, cols: 2, rows: 1, ft: 0.05, inner: pic(glassShopTex(), 0.07), glass: clearGlass() });
    gOpen(bays[4], 1.25, 2.55); door(cb, FA, fa(bays[4]), g, 1.25, 2.55, { kind: 'double-panels', leaf: '#5a3b28', surround: lime, sw: 0.0001, depth: 0.1, threshold: null });
    cb.plane(cut(kazamiRound()), FA, fa(23.0), 0.03, g + 2.0, 1.05, 1.05);
    cb.box(paintMat('#1f2021', 0.5, 0.4), FA, fa(22.3) - 0.12, fa(22.3) + 0.12, 0.05, 0.3, g, g + 2.2);   // the black light pillar
    // bay 6 (25): the shop window; bay 7 (28.75): a door
    gOpen(bays[5], 1.6, 2.55); sash(cb, FA, fa(bays[5]), g + 0.6, 1.6, 1.95, { outer: paintMat('#2a2b2c', 0.4, 0.4), cols: 1, rows: 1, inner: pic(darkShopTex(), 0.05) });
    gOpen(bays[6], 1.2, 2.55); door(cb, FA, fa(bays[6]), g, 1.2, 2.55, { kind: 'double-glazed', leaf: '#3d3a36', surround: lime, sw: 0.0001, depth: 0.1, threshold: null });
    // air-con box over bay 1, dormers over bays 2, 4, 6 (the LiDAR's bumps at 10, 17.5, 25)
    cb.box(paintMat('#f0f0ed', 0.5, 0.1), FA, fa(8.2) - 0.4, fa(8.2) + 0.4, 0.02, 0.3, g + 2.95, g + 3.5);
    for (const v of [bays[1], bays[3], bays[5]]) dormer(cb, FA, fa(v), 0.6, g + EAVE, 1.7, 1.95, 2.2, white, lime, tile, sashW);
  }
}

const barsTexDark = lazy(() => textTex(128, 256, (x) => {
  x.clearRect(0, 0, 128, 256); x.strokeStyle = '#1d1f20'; x.lineWidth = 6;
  for (let i = 1; i < 8; i++) { x.beginPath(); x.moveTo(i * 16, 0); x.lineTo(i * 16, 256); x.stroke(); }
  x.lineWidth = 5; for (const Y of [6, 128, 250]) { x.beginPath(); x.moveTo(0, Y); x.lineTo(128, Y); x.stroke(); }
}));

const mod: RefModule = {
  name: 'c4-humberto-2',
  ids: [285865514, 285876320, 606750473, 606750472, 285865516, 606750471, 287017796, 285865521, 606747571,
    285865522, 285865523, 285865517, 287017795, 285870784, 606747569, 606747570, 285908040, 285908041, 285908042, 285908043, 285908044],
  build,
};
export default mod;
