// Rua General Humberto Delgado, north side, from the Avenida da República corner west to Rua Jornal do Algarve,
// rebuilt from Diogo's photos (Street View 2026-05 / 2024-09; the Look Around 2019 views of this street face the
// OTHER side of the street from what their headings say). Wall lines from the 2024 LiDAR: the north front runs
// straight on v = -4.75 of the street frame below (the OSM ways here stick out ~1.5 m with little 2 x 1.5 m "notch"
// ways at each door), the avenida front on s = 14.75 (as esplanadasFacades straightens it).
//  - 285870771 (Av. da República 107-117): the Pombaline corner building. Stone ashlar quoin, two storeys, a long
//    terracotta hip roof along the avenida with three gabled dormers (the LiDAR's three bumps). Avenida front: six bays
//    of French windows in limestone surrounds on wrought-iron balconies; ground floor (south to north): Pombalina Real
//    Estate glass door under its sign box, the Generali window (red vinyl) under the long Generali Tranquilidade
//    fascia, a glazed double door, the segmental arch with the red window and louvred door (Solavento sign), the café
//    door; the sixth bay is not in any photo (a plain panelled door, the dormer over it is in the LiDAR). Its short
//    Humberto Delgado front: the estate agent's listings window, two windows upstairs.
//  - 285870770 (nº 4): long plain two-storey, peeling white render, limestone surrounds, two green doors and the small
//    listings window, four casements upstairs with dark-green frames, hip roof.
//  - 285870769 (nº 6, and its L along Rua da Princesa): single storey with a roof terrace: grey parapet band, white
//    posts and lattice; three-light window, the green door with the diamond grille, the azulejo of the Sacred Heart.
//  - 285244767 (nº 8, corner of Rua da Princesa): two storeys, white with grey trims (plinth, string course, eared
//    window surrounds), dark-green glazed double door with iron scrolls, hip roof.
//  - 285240722 + 285240721 (Casa Pisa, corner of Rua Jornal do Algarve): single storey restaurant, grey corner pilaster
//    and plinth, moulded cornice, balustered parapet with pedestals, medallions and pine-cone urns; green casements in
//    grey surrounds, the menu boards, the blue "pratos do dia" window, louvred door with the TAKE AWAY board, the
//    arched door with its grille; three beige SICAL awnings. A raised flat roof part behind the parapet, a low hip roof.
import * as THREE from 'three';
import { CB, Fr, type P, ccw, door, glassMat, paintMat, plasterMat, stoneMat, textTex, hipRoof, tileMat, ironBalcony } from './kit';
import type { RefModule } from './index';

// ---------------------------------------------------------------- the street frame
// s along Rua General Humberto Delgado (east = +s), v across it (south = +v). Origin mid-street at Rua da Princesa.
const O: P = [105, 77], U: P = [0.9676, -0.2524], N: P = [0.2524, 0.9676];
const Q = (s: number, v: number): P => [O[0] + U[0] * s + N[0] * v, O[1] + U[1] * s + N[1] * v];
const R = (pts: [number, number][]): P[] => ccw(pts.map(([s, v]) => Q(s, v)));
const VN = -4.75;            // the north front
const SA = 14.6;             // the avenida front (11.35 m west of the avenida's centreline, as esplanadasFacades)
const AV_END = -29.9;        // party wall with 285870772 (on the avenida)

// ---------------------------------------------------------------- small helpers
const lazy = <T>(f: () => T) => { let v: T | null = null; return () => (v ??= f()); };
const rng = (seed: number) => () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const pic = (t: THREE.Texture, glow = 0.08) => new THREE.MeshStandardMaterial({ map: t, roughness: 0.85, metalness: 0, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: glow });
const cut = (t: THREE.Texture) => new THREE.MeshStandardMaterial({ map: t, transparent: true, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.55, metalness: 0.3 });
const darkM = () => paintMat('#1c1d1e', 0.9, 0);

interface SashOpt {
  outer: THREE.Material;          // outer frame (the colour that outlines the window)
  sash?: THREE.Material;          // glazing bars (default: the outer colour)
  cols: number; rows: number;
  ft?: number;
  surround?: THREE.Material; sw?: number; sp?: number; ears?: boolean;
  sill?: THREE.Material;
  glass?: THREE.Material;
  inner?: THREE.Material;         // a picture behind the glass (interior, listings, curtains)
  topLight?: number;              // a fixed light over the casements, this tall
}
/** A window as they sit here: surround standing proud, frame and bars just behind its face, glass, a dark reveal. */
function sash(cb: CB, F: Fr, s: number, y: number, w: number, h: number, o: SashOpt) {
  const s0 = s - w / 2, s1 = s + w / 2, top = y + h, sw = o.sw ?? 0.14, sp = o.sp ?? 0.07, ft = o.ft ?? 0.05;
  if (o.surround) {
    const low = o.sill ? y : y - sw;
    cb.box(o.surround, F, s0 - sw, s0, 0, sp, low, top + sw);
    cb.box(o.surround, F, s1, s1 + sw, 0, sp, low, top + sw);
    cb.box(o.surround, F, s0 - sw, s1 + sw, 0, sp, top, top + sw);
    if (!o.sill) cb.box(o.surround, F, s0 - sw, s1 + sw, 0, sp, y - sw, y);
    if (o.ears) for (const e of [-1, 1]) cb.box(o.surround, F, e < 0 ? s0 - sw - 0.07 : s1 + sw, e < 0 ? s0 - sw : s1 + sw + 0.07, 0, sp, top - 0.12, top + sw);
  }
  if (o.sill) cb.box(o.sill, F, s0 - sw - 0.05, s1 + sw + 0.05, 0, sp + 0.06, y - 0.07, y);
  cb.box(darkM(), F, s0, s1, 0, 0.004, y, top);
  if (o.inner) cb.plane(o.inner, F, s, 0.006, y + h / 2, w, h);
  cb.box(o.glass ?? (o.inner ? clearGlass() : glassMat('#2b343a')), F, s0, s1, 0.012, 0.018, y, top);
  const fr = (a: number, b: number, c: number, d: number, m: THREE.Material, o0 = 0.0, o1 = 0.05) => cb.box(m, F, a, b, o0, o1, c, d);
  fr(s0, s0 + ft, y, top, o.outer); fr(s1 - ft, s1, y, top, o.outer); fr(s0, s1, y, y + ft, o.outer); fr(s0, s1, top - ft, top, o.outer);
  const bar = o.sash ?? o.outer, mb = 0.03;
  const yC = o.topLight ? top - ft - o.topLight : top - ft;         // casements below the top light
  if (o.topLight) fr(s0, s1, yC - mb / 2, yC + mb / 2, o.outer);
  for (let i = 1; i < o.cols; i++) { const ss = s0 + (w * i) / o.cols; fr(ss - mb, ss + mb, y, yC, o.sash ?? o.outer, 0.0, 0.045); }   // meeting stiles
  // the sashes' own inner frame (white bars inside a coloured outline when they differ)
  if (o.sash && o.sash !== o.outer) for (let i = 0; i < o.cols; i++) {
    const a = s0 + ft + ((w - 2 * ft) * i) / o.cols, b = s0 + ft + ((w - 2 * ft) * (i + 1)) / o.cols, bw = 0.035;
    fr(a, a + bw, y + ft, yC, bar, 0.005, 0.04); fr(b - bw, b, y + ft, yC, bar, 0.005, 0.04);
    fr(a, b, y + ft, y + ft + bw, bar, 0.005, 0.04); fr(a, b, yC - bw, yC, bar, 0.005, 0.04);
  }
  for (let j = 1; j < o.rows; j++) { const yy = y + ft + ((yC - y - ft) * j) / o.rows; fr(s0, s1, yy - 0.015, yy + 0.015, bar, 0.005, 0.04); }
}
let clearGlassM: THREE.Material | null = null;
const clearGlass = () => clearGlassM ??= new THREE.MeshStandardMaterial({ color: '#b7c4c9', transparent: true, opacity: 0.25, roughness: 0.05, metalness: 0.6, depthWrite: false });

/** Ashlar quoin: alternating long and short limestone blocks with dark joints, on both faces of a corner.
 *  F1 runs along face 1 with the corner at s = c1 (blocks go toward -s), F2 likewise for face 2 (toward +s). */
function quoin(cb: CB, F1: Fr, c1: number, F2: Fr, c2: number, y0: number, y1: number, m: THREE.Material, joint: THREE.Material) {
  cb.box(joint, F1, c1 - 0.85, c1, 0, 0.03, y0, y1); cb.box(joint, F2, c2, c2 + 0.85, 0, 0.03, y0, y1);
  const n = Math.max(1, Math.round((y1 - y0) / 0.46)), hh = (y1 - y0) / n;
  for (let k = 0; k < n; k++) {
    const long = k % 2 === 0, a = y0 + k * hh + 0.012, b = y0 + (k + 1) * hh - 0.012;
    cb.box(m, F1, c1 - (long ? 0.82 : 0.5), c1, 0, 0.05, a, b);
    cb.box(m, F2, c2, c2 + (long ? 0.5 : 0.82), 0, 0.05, a, b);
  }
}

/** A white moulded eave cornice under the tiles (s0..s1 of a frame). */
function eave(cb: CB, F: Fr, s0: number, s1: number, y: number, m: THREE.Material) {
  cb.box(m, F, s0, s1, 0, 0.08, y - 0.3, y - 0.16);
  cb.box(m, F, s0 - 0.04, s1 + 0.04, 0, 0.17, y - 0.16, y - 0.06);
  cb.box(m, F, s0 - 0.08, s1 + 0.08, 0, 0.27, y - 0.06, y + 0.02);
}

/** A hip roof whose far end (+L) is a gable against a party wall: ridge from the hip at s = 0 to the gable at s = L. */
function hipGable(L: number, d: number, h: number, over: number): THREE.BufferGeometry {
  const D = d / 2 + over, H = h * (D / (d / 2)), x0 = -L / 2 - over, x1 = L / 2, r0 = x0 + D;
  const t = [
    x0, 0, -D, r0, H, 0, x1, 0, -D, x1, 0, -D, r0, H, 0, x1, H, 0,     // back slope
    x1, 0, D, x1, H, 0, x0, 0, D, x0, 0, D, x1, H, 0, r0, H, 0,         // front slope
    x0, 0, D, r0, H, 0, x0, 0, -D,                                       // hip end
  ];
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(t, 3)); g.computeVertexNormals();
  return g;
}

/** A gabled dormer standing in a roof: front wall at o = -set (behind the eave), cheeks going back `dep`, a 2-leaf
 *  window in a stone frame, the front gable closed in white with a cornice, tiles on both slopes. */
function dormer(cb: CB, F: Fr, s: number, set: number, y0: number, w: number, hw: number, dep: number, wall: THREE.Material, stone: THREE.Material, tile: THREE.Material, frame: THREE.Material) {
  const Fd = F.sub(0, -set);
  cb.box(wall, Fd, s - w / 2, s + w / 2, -dep, 0, y0, y0 + hw);
  sash(cb, Fd, s, y0 + hw - 1.25, 0.78, 1.05, { outer: frame, cols: 2, rows: 3, surround: stone, sw: 0.09, sp: 0.04, sill: stone });
  const gh = 0.75;   // gable rise
  const tri = new THREE.Shape([new THREE.Vector2(-w / 2 - 0.06, 0), new THREE.Vector2(w / 2 + 0.06, 0), new THREE.Vector2(0, gh + 0.05)]);
  const tg = new THREE.ExtrudeGeometry(tri, { depth: 0.12, bevelEnabled: false }); tg.translate(0, 0, -0.06);
  cb.geo(wall, tg, Fd, s, 0, y0 + hw);
  cb.box(wall, Fd, s - w / 2 - 0.08, s + w / 2 + 0.08, -0.02, 0.1, y0 + hw - 0.1, y0 + hw);      // cornice under the gable
  // the two slopes: a gable roof with its ridge running back into the main roof
  const roof = new THREE.BufferGeometry();
  const W = w / 2 + 0.18, d0 = 0.12, d1 = -dep;
  const p = (ss: number, o: number, y: number) => { const [x, z] = Fd.W(s + ss, o); return [x, y, z]; };
  roof.setAttribute('position', new THREE.Float32BufferAttribute([
    ...p(-W, d0, y0 + hw - 0.05), ...p(0, d0, y0 + hw + gh + 0.06), ...p(0, d1, y0 + hw + gh + 0.06),
    ...p(-W, d0, y0 + hw - 0.05), ...p(0, d1, y0 + hw + gh + 0.06), ...p(-W, d1, y0 + hw - 0.05),
    ...p(W, d0, y0 + hw - 0.05), ...p(0, d1, y0 + hw + gh + 0.06), ...p(0, d0, y0 + hw + gh + 0.06),
    ...p(W, d0, y0 + hw - 0.05), ...p(W, d1, y0 + hw - 0.05), ...p(0, d1, y0 + hw + gh + 0.06),
  ], 3));
  roof.computeVertexNormals();
  cb.b.add(tile, roof);
}

/** Folding awning: cassette at the wall, sloping cloth, front bar and a printed valance. */
function awning(cb: CB, F: Fr, s0: number, s1: number, yT: number, yF: number, proj: number, cloth: string, valance: THREE.Texture) {
  const cm = new THREE.MeshStandardMaterial({ color: cloth, roughness: 0.9, side: THREE.DoubleSide });
  cb.box(paintMat('#e9e4d8', 0.5, 0.2), F, s0, s1, 0, 0.18, yT - 0.12, yT + 0.08);
  const p = (s: number, o: number, y: number) => { const [x, z] = F.W(s, o); return [x, y, z]; };
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute([...p(s0, 0.16, yT), ...p(s1, 0.16, yT), ...p(s1, proj, yF), ...p(s0, proj, yF)], 3));
  geo.setIndex([0, 1, 2, 0, 2, 3]); geo.computeVertexNormals();
  cb.b.add(cm, geo);
  cb.box(paintMat('#ece6d8', 0.5, 0.3), F, s0, s1, proj - 0.04, proj + 0.02, yF - 0.05, yF + 0.02);
  cb.plane(new THREE.MeshStandardMaterial({ map: valance, roughness: 0.9, side: THREE.DoubleSide }), F, (s0 + s1) / 2, proj + 0.025, yF - 0.14, s1 - s0, 0.26);
  const len = Math.hypot(proj - 0.2, yT - yF - 0.1), ang = Math.asin((yT - yF - 0.1) / len);
  for (const sa of [s0 + 0.15, s1 - 0.15]) { const g = new THREE.BoxGeometry(0.04, 0.04, len); g.rotateX(ang); cb.geo(paintMat('#dcd6c8', 0.4, 0.4), g, F, sa, (proj + 0.16) / 2, (yT - 0.1 + yF) / 2); }
}

/** Split air-con outdoor unit: case, round fan grille, brackets (y = bottom). */
function aircon(cb: CB, F: Fr, s: number, y: number, w = 0.78, h = 0.55) {
  cb.box(paintMat('#f0f0ed', 0.5, 0.1), F, s - w / 2, s + w / 2, 0.02, 0.3, y, y + h);
  cb.plane(fanTex(), F, s - w * 0.12, 0.305, y + h / 2, h * 0.85, h * 0.85);
  for (const e of [-1, 1]) cb.box(paintMat('#8d8f8e', 0.5, 0.5), F, s + e * w * 0.35 - 0.02, s + e * w * 0.35 + 0.02, 0, 0.33, y - 0.04, y);
}

// ---------------------------------------------------------------- textures (drawn once)
const fanTex = lazy(() => new THREE.MeshStandardMaterial({ roughness: 0.6, map: textTex(128, 128, (x) => {
  x.fillStyle = '#e9e9e6'; x.fillRect(0, 0, 128, 128); x.fillStyle = '#3a3c3d'; x.beginPath(); x.arc(64, 64, 56, 0, Math.PI * 2); x.fill();
  x.strokeStyle = '#9a9c9b'; x.lineWidth = 3; for (let r = 12; r < 56; r += 8) { x.beginPath(); x.arc(64, 64, r, 0, Math.PI * 2); x.stroke(); }
}) }));
/** Estate agent's window: rows of property listings on a dark backing. */
const listingsTex = lazy(() => textTex(256, 384, (x) => {
  x.fillStyle = '#3c3f42'; x.fillRect(0, 0, 256, 384);
  const r = rng(11);
  for (let j = 0; j < 4; j++) for (let i = 0; i < 2; i++) {
    const X = 22 + i * 118, Y = 26 + j * 90;
    x.fillStyle = '#f4f4f2'; x.fillRect(X, Y, 96, 70);
    const g = x.createLinearGradient(0, Y + 6, 0, Y + 44); g.addColorStop(0, '#8fb6dc'); g.addColorStop(1, '#e6e1d6'); x.fillStyle = g; x.fillRect(X + 6, Y + 6, 84, 38);
    x.fillStyle = ['#d9d4c7', '#b8a58c', '#efe9dc'][Math.floor(r() * 3)]; x.fillRect(X + 18, Y + 22, 56, 22);
    x.fillStyle = '#1f5f97'; x.fillRect(X + 6, Y + 50, 50, 5); x.fillStyle = '#6a6a6a'; x.fillRect(X + 6, Y + 59, 70, 3);
  }
}));
const generaliTex = lazy(() => textTex(2048, 128, (x) => {
  x.fillStyle = '#ffffff'; x.fillRect(0, 0, 2048, 128);
  x.fillStyle = '#c8202b'; x.fillRect(560, 0, 1488, 128);                       // the red band
  x.fillStyle = '#3f9a45'; x.beginPath(); x.moveTo(480, 128); x.lineTo(700, 0); x.lineTo(760, 0); x.lineTo(540, 128); x.fill();   // green swoosh
  x.fillStyle = '#ffffff'; x.beginPath(); x.moveTo(540, 128); x.lineTo(760, 0); x.lineTo(800, 0); x.lineTo(580, 128); x.fill();
  x.fillStyle = '#c8202b'; x.fillRect(20, 16, 120, 96); x.fillStyle = '#ffffff'; x.beginPath(); x.moveTo(40, 96); x.lineTo(56, 50); x.lineTo(80, 36); x.lineTo(118, 30); x.lineTo(96, 52); x.lineTo(112, 60); x.lineTo(88, 66); x.lineTo(104, 96); x.closePath(); x.fill(); x.textBaseline = 'middle';
  x.fillStyle = '#c8202b'; x.textAlign = 'left'; x.font = '700 50px Georgia, "Times New Roman", serif'; x.fillText('GENERALI', 160, 42);
  x.font = '700 46px Georgia, "Times New Roman", serif'; x.fillText('TRANQUILIDADE', 160, 96);
}));
const pombalinaTex = lazy(() => textTex(512, 112, (x) => {
  x.fillStyle = '#f7f7f5'; x.fillRect(0, 0, 512, 112);
  x.strokeStyle = '#d5d5d1'; x.lineWidth = 4; x.strokeRect(2, 2, 508, 108);
  x.fillStyle = '#e07a2a'; x.beginPath(); x.roundRect(22, 22, 66, 66, 10); x.fill();
  x.strokeStyle = '#ffffff'; x.lineWidth = 6; x.beginPath(); x.moveTo(36, 58); x.lineTo(55, 40); x.lineTo(74, 58); x.moveTo(42, 54); x.lineTo(42, 74); x.lineTo(68, 74); x.lineTo(68, 54); x.stroke();
  x.fillStyle = '#3c3c3c'; x.font = '600 58px "Bahnschrift", Arial'; x.textBaseline = 'middle'; x.fillText('Pombalina', 112, 50);
  x.fillStyle = '#7a7a7a'; x.font = '400 20px Arial'; x.fillText('Real Estate', 116, 92);
}));
const solaventoTex = lazy(() => textTex(512, 128, (x) => {
  x.fillStyle = '#ffffff'; x.fillRect(0, 0, 512, 128);
  x.fillStyle = '#c8202b'; x.fillRect(400, 0, 112, 128);
  x.strokeStyle = '#2b3a55'; x.lineWidth = 5; x.beginPath(); x.moveTo(30, 100); x.lineTo(70, 30); x.lineTo(110, 100); x.moveTo(70, 30); x.lineTo(70, 100); x.stroke();
  x.fillStyle = '#2b3a55'; x.font = 'italic 600 44px Georgia, serif'; x.textBaseline = 'middle'; x.fillText('Solavento', 128, 54);
  x.font = '400 24px Arial'; x.fillText('Seguros', 200, 98);
}));
/** The red vinyl of the insurers' windows ("O SEU LUGAR SEGURO" over a white lower panel). */
const redVinylTex = lazy(() => textTex(256, 512, (x) => {
  x.fillStyle = '#d42a2f'; x.fillRect(0, 0, 256, 330);
  x.fillStyle = '#f3f3f1'; x.fillRect(0, 330, 256, 182);
  x.fillStyle = '#ffffff'; x.font = '700 30px Arial'; x.fillText('O SEU LUGAR', 22, 60); x.fillText('SEGURO', 22, 96);
  x.strokeStyle = '#2b3a55'; x.lineWidth = 4; x.beginPath(); x.moveTo(70, 450); x.lineTo(100, 380); x.lineTo(130, 450); x.stroke();
  x.fillStyle = '#2b3a55'; x.font = 'italic 600 26px Georgia, serif'; x.fillText('Solavento', 70, 490);
}));
const redWindowTex = lazy(() => textTex(256, 256, (x) => {
  x.fillStyle = '#d42a2f'; x.fillRect(0, 0, 256, 256);
  x.fillStyle = '#efe7dc'; x.fillRect(60, 70, 136, 90); x.fillStyle = '#7aa04a'; x.fillRect(80, 86, 96, 30);
  x.fillStyle = '#ffffff'; x.font = '700 18px Arial'; x.fillText('seguro', 96, 140);
}));
const cafeTex = lazy(() => textTex(256, 512, (x) => {
  const g = x.createLinearGradient(0, 0, 0, 512); g.addColorStop(0, '#2d2624'); g.addColorStop(1, '#151313'); x.fillStyle = g; x.fillRect(0, 0, 256, 512);
  x.fillStyle = '#7b2a22'; x.fillRect(30, 260, 196, 120); x.fillStyle = '#c9b9a0'; x.fillRect(30, 250, 196, 12);
  for (let k = 0; k < 6; k++) { x.fillStyle = ['#a33', '#d9a45b', '#eee'][k % 3]; x.fillRect(40 + k * 30, 120, 18, 40); }
}));
const interiorTex = lazy(() => textTex(256, 512, (x) => {
  const g = x.createLinearGradient(0, 0, 0, 512); g.addColorStop(0, '#4a4743'); g.addColorStop(1, '#25231f'); x.fillStyle = g; x.fillRect(0, 0, 256, 512);
  x.fillStyle = 'rgba(230,226,216,0.35)'; x.fillRect(30, 70, 90, 110); x.fillStyle = '#5d554b'; x.fillRect(20, 330, 216, 80); x.fillStyle = '#a49a8a'; x.fillRect(20, 322, 216, 10);
  for (let k = 0; k < 4; k++) { x.fillStyle = 'rgba(255,255,255,0.06)'; x.fillRect(k * 64 + 10, 0, 20, 512); }
}));
/** White net curtains behind a window (folds, a darker lower edge). */
const curtainTex = lazy(() => textTex(128, 128, (x) => {
  x.fillStyle = '#e9e7e1'; x.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 128; i += 8) { x.fillStyle = 'rgba(120,115,105,0.16)'; x.fillRect(i, 0, 3, 128); x.fillStyle = 'rgba(255,255,255,0.25)'; x.fillRect(i + 4, 0, 2, 128); }
  x.fillStyle = 'rgba(80,75,70,0.25)'; x.fillRect(0, 0, 128, 10);
}));
/** Valance print of the Casa Pisa awnings (beige cloth, brown lettering, the SICAL coffee logo). */
const pisaValance = (words: string, sicalLeft: boolean, sicalRight: boolean) => textTex(1024, 72, (x) => {
  x.fillStyle = '#ece2c9'; x.fillRect(0, 0, 1024, 72);
  x.fillStyle = '#4a3a2c'; x.textBaseline = 'middle'; x.textAlign = 'center';
  (x as unknown as { letterSpacing: string }).letterSpacing = '4px';
  x.font = '600 40px "Bahnschrift", Arial'; x.fillText(words, 512, 38);
  x.font = '700 30px "Bahnschrift", Arial';
  if (sicalLeft) x.fillText('✶ SICAL', 110, 38);
  if (sicalRight) x.fillText('✶ SICAL', 920, 38);
});
const takeAwayTex = lazy(() => textTex(512, 220, (x) => {
  x.fillStyle = '#ffffff'; x.fillRect(0, 0, 512, 220);
  x.fillStyle = '#d3242b'; x.font = '800 74px "Arial Black", Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('TAKE AWAY', 256, 56);
  x.fillStyle = '#222'; x.font = '700 32px Arial'; x.fillText('ESPECIALIDADES NO CARVÃO', 256, 128);
  x.font = '700 30px Arial'; x.fillText('281 543 157 · 935 460 543', 256, 184);
}));
const menuTex = lazy(() => textTex(512, 420, (x) => {
  x.fillStyle = '#fbfaf6'; x.fillRect(0, 0, 512, 420);
  x.fillStyle = '#2c4b7a'; x.font = 'italic 600 46px Georgia, serif'; x.fillText('Casa Pisa II', 150, 60);
  x.font = '400 18px Arial'; x.fillStyle = '#555'; x.fillText('Restaurante · Grelhados', 170, 88);
  const r = rng(3);
  for (let j = 0; j < 9; j++) { x.fillStyle = '#6d6d6d'; x.fillRect(30, 120 + j * 30, 120 + r() * 80, 6); x.fillRect(290, 120 + j * 30, 110 + r() * 80, 6); }
  for (const [X, Y] of [[60, 20], [420, 300], [230, 330]] as [number, number][]) { x.fillStyle = '#c98a4a'; x.beginPath(); x.ellipse(X, Y, 40, 26, 0, 0, Math.PI * 2); x.fill(); x.fillStyle = '#e9d6a6'; x.beginPath(); x.ellipse(X - 6, Y - 4, 20, 12, 0, 0, Math.PI * 2); x.fill(); }
}));
const pratosTex = lazy(() => textTex(256, 320, (x) => {
  x.fillStyle = '#1d1f22'; x.fillRect(0, 0, 256, 320);
  x.fillStyle = '#f0f0ec'; x.font = '700 24px Arial'; x.textAlign = 'center'; x.fillText('PRATOS DO DIA', 128, 40);
  x.fillStyle = 'rgba(240,240,236,0.75)'; for (let j = 0; j < 7; j++) x.fillRect(40 + (j % 2) * 20, 80 + j * 30, 150 - (j % 3) * 20, 4);
}));
const azulejoTex = lazy(() => textTex(96, 128, (x) => {
  x.fillStyle = '#f4f6fa'; x.fillRect(0, 0, 96, 128);
  x.strokeStyle = '#2a4d9a'; x.lineWidth = 5; x.strokeRect(4, 4, 88, 120);
  x.fillStyle = '#2f58a8'; x.beginPath(); x.arc(48, 42, 14, 0, Math.PI * 2); x.fill();          // head
  x.beginPath(); x.moveTo(24, 120); x.quadraticCurveTo(48, 50, 72, 120); x.fill();               // robe
  x.fillStyle = '#c8392f'; x.beginPath(); x.arc(48, 78, 7, 0, Math.PI * 2); x.fill();            // the heart
  x.strokeStyle = '#e0b84a'; x.lineWidth = 2; x.beginPath(); x.arc(48, 42, 20, 0, Math.PI * 2); x.stroke();
}));
const plaqueTex = lazy(() => textTex(160, 96, (x) => {
  x.fillStyle = '#f4f3ef'; x.fillRect(0, 0, 160, 96); x.strokeStyle = '#3a4f7a'; x.lineWidth = 4; x.strokeRect(3, 3, 154, 90);
  x.fillStyle = '#3a4f7a'; x.font = 'italic 22px Georgia, serif'; x.textAlign = 'center'; x.fillText('Casa', 80, 38); x.fillText('Doutor Nunes', 80, 68);
}));
/** Diamond lattice of the roof-terrace railing (white, see-through). */
const latticeTex = lazy(() => textTex(256, 128, (x) => {
  x.clearRect(0, 0, 256, 128); x.strokeStyle = '#f3f3f0'; x.lineWidth = 9; x.lineCap = 'square';
  x.strokeRect(4, 4, 248, 120);
  for (let i = -4; i < 8; i++) { x.beginPath(); x.moveTo(i * 64, 128); x.lineTo(i * 64 + 128, 0); x.stroke(); x.beginPath(); x.moveTo(i * 64, 0); x.lineTo(i * 64 + 128, 128); x.stroke(); }
}));
/** Iron diamond grille over a door's glass. */
const diamondGrille = lazy(() => textTex(128, 256, (x) => {
  x.clearRect(0, 0, 128, 256); x.strokeStyle = '#1f2420'; x.lineWidth = 4;
  for (let i = -6; i < 8; i++) { x.beginPath(); x.moveTo(i * 32, 256); x.lineTo(i * 32 + 128, 0); x.stroke(); x.beginPath(); x.moveTo(i * 32, 0); x.lineTo(i * 32 + 128, 256); x.stroke(); }
  x.lineWidth = 8; x.strokeRect(2, 2, 124, 252);
}));
/** Iron scrolls over the glazed leaves of nº 8's door. */
const scrollGrille = lazy(() => textTex(128, 256, (x) => {
  x.clearRect(0, 0, 128, 256); x.strokeStyle = '#1d2220'; x.lineWidth = 5; x.lineCap = 'round';
  x.strokeRect(4, 4, 120, 248); x.beginPath(); x.moveTo(64, 6); x.lineTo(64, 250); x.stroke();
  for (const Y of [60, 128, 196]) for (const d of [-1, 1]) { x.beginPath(); x.arc(64 + d * 26, Y, 22, 0, Math.PI * 2); x.stroke(); x.beginPath(); x.arc(64 + d * 26, Y, 9, 0, Math.PI * 1.5); x.stroke(); }
}));
const barGrille = lazy(() => textTex(128, 256, (x) => {
  x.clearRect(0, 0, 128, 256); x.strokeStyle = '#1d1f20'; x.lineWidth = 6;
  for (let i = 1; i < 6; i++) { x.beginPath(); x.moveTo(i * 21.3, 0); x.lineTo(i * 21.3, 256); x.stroke(); }
  x.lineWidth = 5; for (const Y of [70, 150]) { x.beginPath(); x.moveTo(0, Y); x.lineTo(128, Y); x.stroke(); }
  x.lineWidth = 8; x.strokeRect(2, 2, 124, 252);
}));

// ---------------------------------------------------------------- the build
function build(cb: CB) {
  const white = plasterMat('#fdfdfb'), whiteOld = plasterMat('#f4f3ed');
  const lime = stoneMat('#ddd7c8'), quoinM = stoneMat('#d3cdbe'), joint = paintMat('#9d978a', 0.9, 0);
  const grey = paintMat('#6c7175', 0.85, 0), greyD = paintMat('#53585c', 0.85, 0), greyP = paintMat('#878c90', 0.85, 0);
  const cornice = paintMat('#f3f2ee', 0.75, 0), sashW = paintMat('#f4f4f1', 0.5, 0.05);
  const green = paintMat('#2c5643', 0.55, 0.05), patch = paintMat('#d9d2c2', 0.95, 0), patch2 = paintMat('#c9c3b6', 0.95, 0);
  const tile = tileMat('#c4653f');
  const curtain = pic(curtainTex(), 0.1);
  const FN = Fr.on(Q(0, VN), Q(1, VN));                 // north front: local s = street s, o out to the street (south)
  const FA = Fr.on(Q(SA, VN), Q(SA, VN - 1));           // avenida front: local a = VN - v (north from the corner), o east
  const gAt = (F: Fr, s0: number, s1: number) => Math.min(cb.ground(F.W(s0 + 0.3, 0.8)), cb.ground(F.W((s0 + s1) / 2, 0.8)), cb.ground(F.W(s1 - 0.3, 0.8)));

  // ======================================================= 285870771: the Pombaline corner building
  {
    const ring = R([[8.0, VN], [SA, VN], [SA, AV_END], [6.5, AV_END], [6.5, -10.1], [8.0, -10.1]]);
    const g0 = cb.base(ring), gH = gAt(FN, 8, SA), gA = gAt(FA, 0, VN - AV_END), g = Math.min(gH, gA);
    const EAVE = 7.0, LA = VN - AV_END;   // 25.15 m of avenida front
    cb.mass(white, ring, g0 - 0.5, g + EAVE);
    // roof: hip at the Humberto Delgado end, gable against the neighbour; the back part flat
    cb.geo(tile, hipGable(LA, SA - 8.0, 2.3, 0.35), FA, LA / 2, -(SA - 8.0) / 2, g + EAVE);
    cb.mass(paintMat('#b9b2a7', 0.95, 0), R([[6.5, -10.1], [8.0, -10.1], [8.0, AV_END], [6.5, AV_END]]), g + EAVE - 0.02, g + EAVE + 0.02, false);
    { // gable infill at the party wall (only the part above the eave)
      const d = SA - 8.0, sh = new THREE.Shape([new THREE.Vector2(-d / 2, 0), new THREE.Vector2(d / 2, 0), new THREE.Vector2(0, 2.3)]);
      const tg = new THREE.ExtrudeGeometry(sh, { depth: 0.2, bevelEnabled: false }); tg.translate(0, 0, -0.1);
      const Fe = Fr.on(Q(SA, AV_END), Q(8.0, AV_END));
      cb.geo(white, tg, Fe, d / 2, 0, g + EAVE);
    }
    quoin(cb, FN, SA, FA, 0, g, g + EAVE - 0.3, quoinM, joint);
    eave(cb, FN, 8.0, SA, g + EAVE, cornice); eave(cb, FA, 0, LA, g + EAVE, cornice);
    // plinth strip
    cb.box(lime, FN, 8.0, SA - 0.85, 0, 0.03, g0 - 0.3, g + 0.3);

    // -- the Humberto Delgado front: listings window, two windows upstairs, air-con, conduit
    sash(cb, FN, 9.4, g + 4.3, 1.0, 1.5, { outer: green, sash: sashW, cols: 2, rows: 2, surround: lime, sw: 0.13, sp: 0.05, sill: lime, inner: curtain });
    sash(cb, FN, 12.85, g + 3.95, 1.05, 2.0, { outer: green, sash: sashW, cols: 2, rows: 3, surround: lime, sw: 0.2, sp: 0.07, sill: lime, inner: curtain });
    sash(cb, FN, 12.9, g + 0.95, 1.05, 1.5, { outer: paintMat('#e8e8e4', 0.4, 0.3), cols: 1, rows: 1, surround: lime, sw: 0.22, sp: 0.08, sill: lime, inner: pic(listingsTex(), 0.12) });
    aircon(cb, FN, 13.3, g + 3.25);
    cb.box(paintMat('#8a8d8f', 0.6, 0.2), FN, 13.98, 14.03, 0.03, 0.08, g + 0.4, g + EAVE - 0.3);
    // peeling render patches (the photos' grey-beige scars)
    cb.box(patch, FN, 9.0, 11.4, 0, 0.004, g + 2.55, g + 3.2); cb.box(patch2, FN, 10.2, 11.9, 0, 0.005, g + 2.7, g + 3.05);

    // -- the avenida front: six bays
    const bays = [0, 1, 2, 3, 4, 5].map((k) => 2.15 + 3.85 * k);
    for (const a of bays) {
      sash(cb, FA, a, g + 3.65, 1.15, 2.35, { outer: sashW, cols: 2, rows: 4, surround: lime, sw: 0.2, sp: 0.07, topLight: 0.45, inner: curtain });
      ironBalcony(cb, FA, a, g + 3.65, 1.75, 0.45, lime, null);
    }
    // ground floor openings: a stone surround on each, then what fills it
    const gOpen = (a: number, w: number, h: number) => {
      cb.box(lime, FA, a - w / 2 - 0.2, a - w / 2, 0, 0.07, g0 - 0.3, g + h + 0.2);
      cb.box(lime, FA, a + w / 2, a + w / 2 + 0.2, 0, 0.07, g0 - 0.3, g + h + 0.2);
      cb.box(lime, FA, a - w / 2 - 0.2, a + w / 2 + 0.2, 0, 0.07, g + h, g + h + 0.2);
      cb.box(darkM(), FA, a - w / 2, a + w / 2, 0, 0.004, g, g + h);
    };
    // plinth between the openings
    { let s = 0.85; for (const [a, w] of [[bays[0], 1.3], [bays[1], 1.3], [bays[2], 1.3], [bays[3], 2.3], [bays[4], 1.2], [bays[5], 1.3]] as [number, number][]) { cb.box(lime, FA, s, a - w / 2 - 0.2, 0, 0.03, g0 - 0.3, g + 0.3); s = a + w / 2 + 0.2; } cb.box(lime, FA, s, LA, 0, 0.03, g0 - 0.3, g + 0.3); }
    const alu = paintMat('#e9e9e6', 0.4, 0.4), black = paintMat('#2a2b2c', 0.4, 0.4);
    // bay 1: Pombalina's glazed door
    gOpen(bays[0], 1.3, 2.55);
    sash(cb, FA, bays[0], g + 0.02, 1.3, 2.53, { outer: black, cols: 1, rows: 1, ft: 0.06, inner: pic(interiorTex(), 0.1) });
    cb.box(black, FA, bays[0] - 0.65, bays[0] + 0.65, 0, 0.05, g + 1.0, g + 1.06);
    // bay 2: the Generali window, red vinyl over a white lower panel
    gOpen(bays[1], 1.3, 2.55);
    cb.plane(pic(redVinylTex(), 0.06), FA, bays[1], 0.008, g + 1.3, 1.3, 2.4);
    sash(cb, FA, bays[1], g + 0.08, 1.3, 2.45, { outer: alu, cols: 1, rows: 1, ft: 0.05, glass: clearGlass() });
    // bay 3: glazed double door, white aluminium
    gOpen(bays[2], 1.3, 2.55);
    sash(cb, FA, bays[2], g + 0.02, 1.3, 2.53, { outer: alu, cols: 2, rows: 1, ft: 0.07, topLight: 0.5, inner: pic(interiorTex(), 0.08) });
    // bay 4: the segmental arch: red window (left) and a louvred door (right), a round vent over the door
    {
      const a = bays[3], w = 2.3, ys = 2.25, yc = 2.62;
      const c = w / 2, r = yc - ys, Rr = (c * c + r * r) / (2 * r), cy = yc - Rr;
      const shape = new THREE.Shape(); const sw = 0.2;
      // the stone arch ring (outer = R + sw), as an extruded band
      const outer: THREE.Vector2[] = [], inner: THREE.Vector2[] = [];
      const ta = Math.atan2(ys - cy, -c), tb = Math.atan2(ys - cy, c);
      for (let i = 0; i <= 16; i++) { const t = ta + ((tb - ta) * i) / 16; inner.push(new THREE.Vector2(Math.cos(t) * Rr, cy + Math.sin(t) * Rr)); outer.push(new THREE.Vector2(Math.cos(t) * (Rr + sw), cy + Math.sin(t) * (Rr + sw))); }
      shape.moveTo(-c - sw, ys); for (const p of outer.slice(1, -1)) shape.lineTo(p.x, p.y); shape.lineTo(c + sw, ys); shape.lineTo(c, ys);
      for (const p of [...inner].reverse().slice(1, -1)) shape.lineTo(p.x, p.y); shape.lineTo(-c, ys); shape.closePath();
      const ag = new THREE.ExtrudeGeometry(shape, { depth: 0.07, bevelEnabled: false, curveSegments: 4 });
      cb.geo(lime, ag, FA, a, 0, g);
      cb.box(lime, FA, a - c - sw, a - c, 0, 0.07, g0 - 0.3, g + ys); cb.box(lime, FA, a + c, a + c + sw, 0, 0.07, g0 - 0.3, g + ys);
      // the tympanum (white) and the fill
      const tym = new THREE.Shape(); tym.moveTo(-c, 0); for (const p of inner) tym.lineTo(p.x, p.y - ys); tym.lineTo(c, 0); tym.closePath();
      cb.geo(white, new THREE.ExtrudeGeometry(tym, { depth: 0.02, bevelEnabled: false }), FA, a, 0, g + ys);
      cb.box(darkM(), FA, a - c, a + c, 0, 0.004, g, g + ys);
      const sp = a - c + 1.4;          // mullion between window and door
      cb.plane(pic(redWindowTex(), 0.06), FA, (a - c + sp) / 2, 0.008, g + 1.4, sp - (a - c) - 0.1, 1.7);
      sash(cb, FA, (a - c + sp) / 2, g + 0.55, sp - (a - c), 1.7, { outer: alu, cols: 1, rows: 1, ft: 0.05, glass: clearGlass() });
      cb.box(paintMat('#f0f0ec', 0.6, 0), FA, a - c, sp, 0, 0.04, g, g + 0.55);
      cb.box(alu, FA, sp - 0.04, sp + 0.04, 0, 0.06, g, g + ys);
      // louvred door: white leaf with horizontal slats
      const louvre = paintMat('#f2f2ef', 0.55, 0.05);
      cb.box(louvre, FA, sp + 0.04, a + c, 0.0, 0.04, g, g + 2.1);
      for (let y = 0.15; y < 2.0; y += 0.07) cb.box(paintMat('#dcdcd8', 0.6, 0.05), FA, sp + 0.1, a + c - 0.06, 0.04, 0.07, g + y, g + y + 0.03);
      cb.box(alu, FA, sp, a + c, 0, 0.05, g + 2.1, g + 2.16);
      cb.cyl(paintMat('#7a7c7d', 0.5, 0.3), FA, (sp + a + c) / 2, 0.02, 0.16, 0.16, g + 2.24, g + 2.26, 16);
    }
    // bay 5: the café door (dark interior, red frame), its number plaque
    gOpen(bays[4], 1.2, 2.55);
    sash(cb, FA, bays[4], g + 0.02, 1.2, 2.53, { outer: paintMat('#b3262b', 0.5, 0.2), cols: 1, rows: 1, ft: 0.08, inner: pic(cafeTex(), 0.06), glass: clearGlass() });
    cb.plane(textTex(64, 64, (x) => { x.fillStyle = '#f2efe6'; x.fillRect(0, 0, 64, 64); x.fillStyle = '#333'; x.font = '700 38px Georgia'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('5', 32, 34); }), FA, bays[4] - 0.95, 0.02, g + 2.35, 0.16, 0.16);
    // bay 6 (in no photo): a panelled double door in the same surround
    gOpen(bays[5], 1.3, 2.55);
    door(cb, FA, bays[5], g, 1.3, 2.55, { kind: 'double-panels', leaf: '#3d5a49', surround: lime, sw: 0.0001, depth: 0.1, threshold: null });
    // fascias: Pombalina's sign box, the long Generali Tranquilidade fascia, Solavento's sign
    const box = paintMat('#f4f4f2', 0.5, 0.1);
    cb.box(box, FA, 1.0, 3.4, 0, 0.1, g + 2.72, g + 3.2); cb.plane(pic(pombalinaTex(), 0.1), FA, 2.2, 0.105, g + 2.96, 2.36, 0.46);
    cb.box(box, FA, 4.4, 11.2, 0, 0.08, g + 2.78, g + 3.18); cb.plane(pic(generaliTex(), 0.1), FA, 7.8, 0.085, g + 2.98, 6.78, 0.38);
    cb.box(box, FA, 11.3, 13.0, 0, 0.08, g + 2.78, g + 3.18); cb.plane(pic(solaventoTex(), 0.1), FA, 12.15, 0.085, g + 2.98, 1.68, 0.38);
    // dormers over bays 2, 4, 6 (the LiDAR's bumps at 6.0, 13.75 and 21.0 m from the corner)
    for (const a of [bays[1], bays[3], bays[5]]) dormer(cb, FA, a, 0.6, g + EAVE, 1.7, 1.95, 2.2, white, lime, tile, sashW);
  }

  // ======================================================= 285870770: nº 4
  {
    const s0 = -2.7, s1 = 8.0, D = 10.1;
    const ring = R([[s0, VN], [s1, VN], [s1, -D], [s0, -D]]);
    const g0 = cb.base(ring), g = gAt(FN, s0, s1), EAVE = 7.0;
    cb.mass(white, ring, g0 - 0.5, g + EAVE);
    cb.geo(tile, hipRoof(s1 - s0, D + VN, 1.75, 0.35), FN, (s0 + s1) / 2, -(VN + D) / 2, g + EAVE);
    eave(cb, FN, s0, s1, g + EAVE, cornice);
    // the lower, rougher render (to about door-head height), slightly greyer, and the peeling scars
    for (const [a, b] of [[s0, -0.375], [1.075, 2.775], [4.125, 5.955], [7.045, s1], [s1, 12.155]] as [number, number][]) cb.box(whiteOld, FN, a, b, 0, 0.012, g0 - 0.3, g + 2.75);
    for (const [a, b, c, d, m] of [[-2.2, -1.0, 2.6, 3.2, patch], [4.0, 5.1, 2.85, 3.2, patch], [5.9, 8.0, 2.45, 3.25, patch], [6.8, 7.9, 2.75, 3.05, patch2], [1.6, 2.1, 3.0, 3.25, patch], [8.0, 8.9, 2.5, 3.0, patch]] as [number, number, number, number, THREE.Material][]) cb.box(m, FN, a, b, 0, 0.016, g + c, g + d);
    // stone corner strip where nº 4 rises over nº 6
    cb.box(lime, FN, s0, s0 + 0.3, 0, 0.04, g + 3.95, g + EAVE - 0.3);
    // upstairs: four casements (the fourth, at 9.4, is the corner building's)
    for (const s of [0.35, 3.45, 6.5]) sash(cb, FN, s, g + 4.3, 1.0, 1.5, { outer: green, sash: sashW, cols: 2, rows: 2, surround: lime, sw: 0.13, sp: 0.05, sill: lime, inner: s === 0.35 ? pic(interiorTex(), 0.05) : curtain });
    // ground floor: two green doors, the small listings window, meter boxes
    door(cb, FN, 0.35, g, 1.15, 2.3, { kind: 'double-panels', leaf: '#3e5f4d', surround: lime, sw: 0.15, depth: 0.12 });
    door(cb, FN, 3.45, g, 1.05, 2.3, { kind: 'double-panels', leaf: '#28533f', surround: lime, sw: 0.15, depth: 0.12 });
    sash(cb, FN, 6.5, g + 1.05, 0.85, 1.15, { outer: paintMat('#e8e8e4', 0.4, 0.3), cols: 1, rows: 1, surround: lime, sw: 0.12, sp: 0.06, sill: lime, inner: pic(listingsTex(), 0.12) });
    for (const y of [1.0, 1.55]) cb.box(paintMat('#ecebe6', 0.6, 0), FN, -1.55, -1.2, 0.012, 0.13, g + y, g + y + 0.32);
    cb.box(paintMat('#f6f6f4', 0.6, 0), FN, 0.05, 0.6, 0.012, 0.03, g + 2.62, g + 2.95);   // the small company plate over door 1
  }

  // ======================================================= 285870769: nº 6 and its L along Rua da Princesa
  {
    const s0 = -8.4, s1 = -2.7, TOP = 3.95;
    const ring = R([[s0, VN], [s1, VN], [s1, -10.1], [2.2, -10.1], [2.2, -19.0], [s0, -19.0]]);
    const g0 = cb.base(ring), g = gAt(FN, s0, s1);
    cb.mass(white, ring, g0 - 0.5, g + TOP);
    cb.mass(paintMat('#bdb6aa', 0.95, 0), ring, g + TOP - 0.02, g + TOP + 0.02, false);
    const FP = Fr.on(Q(s0, -19.0), Q(s0, VN));          // the Rua da Princesa face (west), local 0 at the north end
    const LP = VN + 19.0;
    // the HD front: three-light window, the green door with the diamond grille, the azulejo and the name plate
    sash(cb, FN, -6.75, g + 1.15, 1.6, 1.15, { outer: sashW, cols: 3, rows: 1, surround: lime, sw: 0.14, sp: 0.06, sill: lime, inner: curtain });
    door(cb, FN, -3.95, g, 0.92, 2.3, { kind: 'glazed', leaf: '#284a3a', surround: lime, sw: 0.2, depth: 0.12 });
    cb.plane(cut(diamondGrille()), FN, -3.95, 0.03, g + 1.45, 0.72, 1.55);
    cb.plane(pic(azulejoTex(), 0.05), FN, -5.15, 0.012, g + 2.95, 0.3, 0.42);
    cb.plane(pic(plaqueTex(), 0.05), FN, -4.7, 0.012, g + 2.62, 0.48, 0.3);
    cb.box(greyD, FN, s0, s1, 0, 0.02, g0 - 0.3, g + 0.12);
    // the roof terrace: a solid parapet with its grey face, white posts and pier, the lattice railing on top
    const pT = TOP + 0.6;
    cb.box(white, FN, s0, s1, -0.2, 0, g + TOP, g + pT);
    cb.box(grey, FN, -7.75, -3.05, 0, 0.012, g + TOP - 0.03, g + pT - 0.02);
    cb.box(white, FP, 0, LP, -0.2, 0, g + TOP, g + pT - 0.15);
    cb.box(cornice, FP, 0, LP, -0.2, 0.03, g + pT - 0.15, g + pT - 0.1);
    const posts: [number, number][] = [[s0, s0 + 0.38], [-5.42, -5.05], [-3.75, s1]];
    for (const [a, b] of posts) { cb.box(white, FN, a, b, -0.3, 0, g + pT, g + pT + 0.5); cb.box(cornice, FN, a - 0.02, b + 0.02, -0.32, 0.03, g + pT + 0.5, g + pT + 0.56); }
    const lat = cut(latticeTex());
    for (let i = 0; i < posts.length - 1; i++) {
      const a = posts[i][1], b = posts[i + 1][0];
      cb.plane(lat, FN, (a + b) / 2, -0.15, g + pT + 0.2, b - a, 0.4);
      cb.box(cornice, FN, a, b, -0.19, -0.11, g + pT + 0.38, g + pT + 0.43);
    }
    cb.solid(FN, s0, s1, -0.3, 0, g + pT, g + pT + 0.56);
  }

  // ======================================================= 285244767: nº 8 (corner of Rua da Princesa)
  {
    const s0 = -24.0, s1 = -16.35, EAVE = 6.9;
    const ring = R([[s0, VN], [s1, VN], [s1, -13.7], [-20.0, -13.7], [-20.0, -11.3], [s0, -11.3]]);
    const g0 = cb.base(ring), g = gAt(FN, s0, s1);
    cb.mass(white, R([[s0, VN], [s1, VN], [s1, -11.3], [s0, -11.3]]), g0 - 0.5, g + EAVE);
    cb.mass(white, R([[-20.0, -11.3], [s1, -11.3], [s1, -13.7], [-20.0, -13.7]]), g0 - 0.5, g + 3.8);
    cb.mass(paintMat('#bdb6aa', 0.95, 0), R([[-20.0, -11.3], [s1, -11.3], [s1, -13.7], [-20.0, -13.7]]), g + 3.78, g + 3.82, false);
    cb.geo(tile, hipRoof(s1 - s0, 11.3 + VN, 1.6, 0.35), FN, (s0 + s1) / 2, -(VN + 11.3) / 2, g + EAVE);
    const FE = Fr.on(Q(s1, VN), Q(s1, -13.7));            // Rua da Princesa face (east), local 0 at the HD corner
    eave(cb, FN, s0, s1, g + EAVE, cornice); eave(cb, FE, 0, 11.3 + VN, g + EAVE, cornice);
    // grey plinth and string course, round the corner
    cb.box(greyD, FN, s0, -22.52, 0, 0.03, g0 - 0.3, g + 0.5); cb.box(greyD, FN, -20.88, s1, 0, 0.03, g0 - 0.3, g + 0.5);
    cb.box(greyD, FE, 0, 8.95, 0, 0.03, g0 - 0.3, g + 0.5);
    cb.box(grey, FN, s0, s1, 0, 0.04, g + 3.5, g + 3.66); cb.box(grey, FE, 0, 8.95, 0, 0.04, g + 3.5, g + 3.66);
    // door: dark-green glazed double door with iron scrolls, grey surround
    door(cb, FN, -21.7, g, 1.2, 2.35, { kind: 'double-glazed', leaf: '#21382f', surround: grey, sw: 0.22, depth: 0.12 });
    for (const e of [-1, 1]) cb.plane(cut(scrollGrille()), FN, -21.7 + e * 0.3, 0.03, g + 1.45, 0.42, 1.55);
    // windows: eared grey surrounds; dark-green casement downstairs, white upstairs
    sash(cb, FN, -18.1, g + 0.85, 1.25, 1.45, { outer: paintMat('#1f3a2e', 0.55, 0.05), cols: 2, rows: 1, surround: grey, sw: 0.22, sp: 0.06, ears: true, sill: grey, topLight: 0.35, inner: curtain });
    for (const s of [-21.7, -18.1]) sash(cb, FN, s, g + 4.35, 1.05, 1.35, { outer: sashW, cols: 2, rows: 2, surround: grey, sw: 0.22, sp: 0.06, ears: true, sill: grey, inner: curtain });
    cb.plane(textTex(64, 64, (x) => { x.fillStyle = '#3a3a3a'; x.beginPath(); x.arc(32, 32, 30, 0, Math.PI * 2); x.fill(); x.fillStyle = '#d8d8d8'; x.font = '700 30px Georgia'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('8', 32, 34); }), FN, -21.7, 0.07, g + 2.95, 0.16, 0.16, { transparent: true });
  }

  // ======================================================= 285240722 + 285240721: Casa Pisa
  {
    const s0 = -39.2, s1 = -24.0, D = 13.7, CT = 3.9;
    const ring = R([[s0, VN], [s1, VN], [s1, -D], [s0, -D]]);
    const g0 = cb.base(ring), g = gAt(FN, s0, s1);
    cb.mass(white, ring, g0 - 0.5, g + CT);
    cb.mass(paintMat('#bdb6aa', 0.95, 0), R([[-33.0, VN], [s1, VN], [s1, -D], [-33.0, -D]]), g + CT - 0.02, g + CT + 0.02, false);
    // the raised flat part behind the parapet (LiDAR 5.5 m) and the low hip roof over the west part (ridge 6.1)
    cb.mass(white, R([[-33.0, VN - 0.5], [-27.95, VN - 0.5], [-27.95, -D + 0.3], [-33.0, -D + 0.3]]), g + CT - 0.1, g + 5.45);
    cb.mass(greyP, R([[-33.0, VN - 0.5], [-27.95, VN - 0.5], [-27.95, -D + 0.3], [-33.0, -D + 0.3]]), g + 5.45, g + 5.55);
    cb.geo(tile, hipRoof(-33.0 - s0 - 0.4, D + VN - 0.4, 1.9, 0.1), FN, (s0 - 33.0) / 2, -(VN + D) / 2, g + 4.2);
    const FW = Fr.on(Q(s0, -D), Q(s0, VN));            // Rua Jornal do Algarve face (west), local 0 at the north end
    const LW = D + VN;
    // grey corner pilaster, plinth; moulded cornice
    for (const [F, a, b] of [[FN, s0, s0 + 0.5], [FW, LW - 0.5, LW]] as [Fr, number, number][]) cb.box(greyP, F, a, b, 0, 0.06, g0 - 0.3, g + CT - 0.35);
    cb.box(greyD, FN, s0, s1, 0, 0.035, g0 - 0.3, g + 0.45); cb.box(greyD, FW, 0, LW, 0, 0.035, g0 - 0.3, g + 0.45);
    for (const [F, a, b] of [[FN, s0, s1], [FW, 0, LW]] as [Fr, number, number][]) {
      cb.box(cornice, F, a, b, 0, 0.1, g + CT - 0.35, g + CT - 0.2);
      cb.box(cornice, F, a - 0.03, b + 0.03, 0, 0.2, g + CT - 0.2, g + CT - 0.08);
      cb.box(cornice, F, a - 0.06, b + 0.06, 0, 0.27, g + CT - 0.08, g + CT);
    }
    // the parapet: over the west part and the raised part, with pedestals, medallions and pine-cone urns
    const pE = -27.95, PT = CT + 0.75;
    cb.box(white, FN, s0, pE, -0.25, 0, g + CT, g + PT); cb.box(cornice, FN, s0, pE, -0.28, 0.06, g + PT, g + PT + 0.08);
    cb.box(white, FW, 0, LW, -0.25, 0, g + CT, g + PT); cb.box(cornice, FW, 0, LW, -0.28, 0.06, g + PT, g + PT + 0.08);
    cb.box(white, FN, pE, s1, -0.2, 0, g + CT, g + CT + 0.3); cb.box(cornice, FN, pE, s1, -0.23, 0.04, g + CT + 0.3, g + CT + 0.35);
    // recessed panels along the parapet face
    for (let a = s0 + 0.6; a < pE - 0.6; a += 1.6) { const b = Math.min(a + 1.3, pE - 0.55); if (b - a < 0.5) continue; cb.box(paintMat('#ebe9e3', 0.85, 0), FN, a, b, 0, 0.012, g + CT + 0.15, g + PT - 0.15); }
    const pedM = white, medal = paintMat('#8b8f93', 0.8, 0);
    const pedestal = (F: Fr, s: number, w: number, urn: boolean) => {
      cb.box(pedM, F, s - w / 2, s + w / 2, -0.3, 0.06, g + CT, g + PT + 0.35);
      cb.box(cornice, F, s - w / 2 - 0.04, s + w / 2 + 0.04, -0.34, 0.1, g + PT + 0.35, g + PT + 0.43);
      // a grey-framed oval medallion on its face
      const ring2 = new THREE.RingGeometry(0.13, 0.17, 20); ring2.scale(1, 1.35, 1);
      cb.geo(medal, ring2, F, s, 0.065, g + CT + 0.52);
      if (urn) {
        const [x, z] = F.W(s, -0.12), stoneU = paintMat('#efede6', 0.8, 0);
        cb.b.add(stoneU, new THREE.CylinderGeometry(0.1, 0.14, 0.1, 12), new THREE.Matrix4().makeTranslation(x, g + PT + 0.48, z));
        const cone = new THREE.SphereGeometry(0.16, 12, 10); cone.scale(1, 1.55, 1);
        cb.b.add(stoneU, cone, new THREE.Matrix4().makeTranslation(x, g + PT + 0.75, z));
        cb.b.add(stoneU, new THREE.SphereGeometry(0.05, 8, 6), new THREE.Matrix4().makeTranslation(x, g + PT + 1.02, z));
      }
    };
    pedestal(FN, s0 + 0.27, 0.6, true); pedestal(FN, -35.6, 0.5, false); pedestal(FN, -32.6, 0.5, false); pedestal(FN, -28.2, 0.55, true);
    for (const s of [-37.3]) { const rs = new THREE.CircleGeometry(0.15, 16); cb.geo(paintMat('#f1efe9', 0.8, 0), rs, FN, s, 0.02, g + CT + 0.38); cb.geo(medal, new THREE.RingGeometry(0.15, 0.19, 18), FN, s, 0.021, g + CT + 0.38); }
    // grey pilaster strips at the east (rusticated, with white joints)
    for (const [a, b] of [[-28.4, -27.95], [-24.45, -24.0]] as [number, number][]) {
      cb.box(greyP, FN, a, b, 0, 0.05, g0 - 0.3, g + CT - 0.35);
      for (let y = 0.6; y < CT - 0.4; y += 0.42) cb.box(white, FN, a - 0.002, b + 0.002, 0.04, 0.052, g + y, g + y + 0.025);
    }
    // the windows: green casements with a top light in grey surrounds
    const gwin = (s: number, y: number, w: number, h: number) => sash(cb, FN, s, g + y, w, h, { outer: paintMat('#23573f', 0.55, 0.05), sash: sashW, cols: 2, rows: 1, surround: greyP, sw: 0.17, sp: 0.06, sill: greyP, topLight: 0.32, inner: pic(textTex(64, 64, (x) => { x.fillStyle = '#efe9df'; x.fillRect(0, 0, 64, 64); x.fillStyle = 'rgba(120,100,80,0.25)'; x.fillRect(0, 40, 64, 24); }), 0.06) });
    gwin(-36.6, 0.95, 1.05, 1.5); gwin(-34.15, 0.95, 1.05, 1.5); gwin(-30.85, 0.75, 1.05, 1.95);
    // the menu board between them
    cb.box(paintMat('#f4f3ef', 0.6, 0), FN, -33.45, -31.95, 0, 0.04, g + 0.95, g + 2.2); cb.plane(pic(menuTex(), 0.08), FN, -32.7, 0.045, g + 1.575, 1.46, 1.2);
    // the blue-framed "pratos do dia" window
    cb.box(paintMat('#1f6fba', 0.5, 0.1), FN, -29.8, -28.6, 0, 0.06, g + 0.9, g + 2.32);
    cb.plane(pic(pratosTex(), 0.06), FN, -29.2, 0.065, g + 1.61, 1.0, 1.24);
    cb.box(greyP, FN, -29.85, -28.55, 0, 0.08, g + 0.84, g + 0.9);
    // louvred white double door with the TAKE AWAY board over it
    {
      const a = -27.45, b = -26.25, h = 2.0;
      cb.box(darkM(), FN, a, b, 0, 0.004, g, g + h);
      const lv = paintMat('#f3f3f0', 0.55, 0.05), sl = paintMat('#dcdcd8', 0.6, 0.05);
      cb.box(lv, FN, a, b, 0.004, 0.04, g, g + h);
      for (const [p, q] of [[a + 0.06, (a + b) / 2 - 0.03], [(a + b) / 2 + 0.03, b - 0.06]]) {
        for (let y = 0.95; y < h - 0.1; y += 0.075) cb.box(sl, FN, p, q, 0.04, 0.065, g + y, g + y + 0.03);
        cb.box(sl, FN, p, q, 0.04, 0.05, g + 0.12, g + 0.85);
      }
      cb.box(paintMat('#e7e7e3', 0.6, 0), FN, (a + b) / 2 - 0.01, (a + b) / 2 + 0.01, 0.04, 0.07, g, g + h);
      cb.box(paintMat('#fbfbf9', 0.6, 0), FN, -27.6, -26.05, 0, 0.03, g + 2.1, g + 2.76); cb.plane(pic(takeAwayTex(), 0.1), FN, -26.825, 0.035, g + 2.43, 1.53, 0.64);
      cb.box(paintMat('#e9e9e6', 0.6, 0), FN, -26.95, -26.7, 0.0, 0.1, g + 0.2, g + 0.55);   // meter box under it
    }
    // the arched door with its grille, grey surround
    {
      const s = -25.2, w = 1.1, hs = 2.15, r = w / 2;
      const sw = 0.16;
      cb.box(greyP, FN, s - r - sw, s - r, 0, 0.06, g0 - 0.3, g + hs); cb.box(greyP, FN, s + r, s + r + sw, 0, 0.06, g0 - 0.3, g + hs);
      cb.geo(greyP, new THREE.RingGeometry(r, r + sw, 20, 1, 0, Math.PI), FN, s, 0.06, g + hs);
      cb.box(darkM(), FN, s - r, s + r, 0, 0.004, g, g + hs);
      cb.geo(darkM(), new THREE.CircleGeometry(r, 20, 0, Math.PI), FN, s, 0.004, g + hs);
      const wood = paintMat('#6b4a33', 0.6, 0.05);
      cb.box(wood, FN, s - r, s + r, 0.004, 0.035, g, g + 0.45);
      cb.box(wood, FN, s - r, s - r + 0.07, 0.004, 0.035, g, g + hs); cb.box(wood, FN, s + r - 0.07, s + r, 0.004, 0.035, g, g + hs);
      cb.plane(cut(barGrille()), FN, s, 0.04, g + 1.225, w - 0.1, 1.55);
      cb.geo(cut(textTex(128, 64, (x) => { x.clearRect(0, 0, 128, 64); x.strokeStyle = '#1d1f20'; x.lineWidth = 6; for (let i = 0; i < 7; i++) { const a = Math.PI * (i / 6); x.beginPath(); x.moveTo(64, 64); x.lineTo(64 + Math.cos(a) * 64, 64 - Math.sin(a) * 64); x.stroke(); } x.beginPath(); x.arc(64, 64, 20, Math.PI, 0); x.stroke(); })), new THREE.CircleGeometry(r - 0.03, 20, 0, Math.PI), FN, s, 0.03, g + hs);
    }
    // the three beige awnings
    awning(cb, FN, -39.0, -35.75, g + 3.45, g + 3.0, 1.15, '#e8dcbf', pisaValance('RESTAURANTE PISA', false, true));
    awning(cb, FN, -35.55, -29.4, g + 3.45, g + 3.0, 1.15, '#e8dcbf', pisaValance('ESPECIALIDADES ALGARVIAS', false, true));
    awning(cb, FN, -29.2, -24.15, g + 3.45, g + 3.0, 1.15, '#e8dcbf', pisaValance('ESPECIALIDADES ALGARVIAS', true, true));
  }
}

const mod: RefModule = {
  name: 'c4-humberto-1',
  ids: [285870771, 285911478, 285911482, 285911486, 606750469, 285870770, 285870769, 606750470, 285244767, 606750474, 285240722, 285240721, 606750476],
  build,
};
export default mod;
