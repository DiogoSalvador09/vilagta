// Rua Jacinto José de Andrade, east side, nº 90 down to nº 84 (across from the Junta de Freguesia), from Diogo's
// photos (Street View 2026-05), on the align.json fronts (LiDAR-checked: 2 storeys ~7.5 m, then single storeys).
//  - 90 + 90-A (OSM 606411054 + 606411053): one long two-storey house, weathered white over a grey plinth, graffiti on
//    the ground floor: a window with its shutter, the green glazed door in a limestone frame, two windows, then on
//    90-A's part two more; upstairs four windows and, over 90-A, a balcony on a solid slab with an iron balustrade.
//  - 88 (606411052): a ruin: broken brick walls to either side, a green mesh fence with its gate along the street.
//  - 86 (606411051): single storey, peach, a white aluminium door, the window with green louvred shutters; the white
//    parapet with a lattice panel and blue-and-white star azulejos; a small white mirante set back on the roof with a
//    band of azulejos and a star tile.
//  - 84 (606411050): single storey, white; the white door, a window with white louvred shutters; a parapet with a row
//    of little red-tiled vents.
import * as THREE from 'three';
import { CB, Fr, type P, ccw, front, glassMat, paintMat, plasterMat, stoneMat, textTex } from './kit';
import type { RefModule } from './index';

type Hole = [number, number][];
const rect = (s0: number, s1: number, y0: number, y1: number): Hole => [[s0, y0], [s1, y0], [s1, y1], [s0, y1]];
const T = 0.3;
const lazy = <V>(f: () => V) => { let v: V | null = null; return () => (v ??= f()); };
const rep = (t: THREE.Texture) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };

const N90: P = [-147.4, 155.1], S90: P = [-144.5, 165.3], S88: P = [-143.2, 169.6], S86: P = [-141.8, 174.6], S84: P = [-140.6, 179.1];
const RING90: P[] = [N90, [-135.4, 151.8], [-134.2, 156.4], [-132.5, 162.1], S90];
const RING88: P[] = [S90, [-132.5, 162.1], [-131.2, 166.4], S88];
const RING86: P[] = [S88, [-131.2, 166.4], [-129.6, 171.7], S86];
const RING84: P[] = [S86, [-129.6, 171.7], [-128.7, 176.1], S84];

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
function louvres(cb: CB, F: Fr, s: number, y: number, w: number, h: number, col: string) {
  const m = paintMat(col, 0.6, 0.05), dk = paintMat('#1d1c1b', 0.9, 0);
  cb.box(dk, F, s - w / 2, s + w / 2, -0.17, -0.16, y, y + h);
  for (const k of [-1, 1]) {
    const a0 = s + (k < 0 ? -w / 2 : 0.005), a1 = a0 + w / 2 - 0.005;
    cb.box(m, F, a0, a0 + 0.05, -0.16, -0.12, y, y + h); cb.box(m, F, a1 - 0.05, a1, -0.16, -0.12, y, y + h);
    for (let yy = y + 0.05; yy < y + h - 0.04; yy += 0.065) cb.box(m, F, a0 + 0.05, a1 - 0.05, -0.155, -0.125, yy, yy + 0.04);
  }
}
const grimy = lazy(() => new THREE.MeshStandardMaterial({ roughness: 0.95, map: rep(textTex(256, 256, (x) => {
  x.fillStyle = '#f2e6db'; x.fillRect(0, 0, 256, 256);
  x.strokeStyle = 'rgba(150,130,115,0.35)'; x.lineWidth = 1;
  { let sd = 4; const rr = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 40; i++) { let px = rr() * 256, py = rr() * 256; x.beginPath(); x.moveTo(px, py); for (let k = 0; k < 5; k++) { px += (rr() - 0.5) * 30; py += (rr() - 0.5) * 30; x.lineTo(px, py); } x.stroke(); } }
  let seed = 11; const r = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 260; i++) { x.fillStyle = `rgba(${210 + r() * 30},${190 + r() * 30},${180 + r() * 30},${0.08 + r() * 0.1})`; x.beginPath(); x.ellipse(r() * 256, r() * 256, 6 + r() * 30, 3 + r() * 18, r() * 3, 0, 7); x.fill(); }
})) }));
/** The graffiti, as in the photo: a circled black "WOO HOO!" tag, and thin red lettering in two lines. */
const tagWoo = lazy(() => textTex(256, 256, (x) => {
  x.clearRect(0, 0, 256, 256); x.strokeStyle = '#1c1c1c'; x.lineWidth = 7;
  x.beginPath(); x.ellipse(128, 128, 110, 104, 0, 0, 7); x.stroke();
  x.lineWidth = 5; x.font = 'bold 62px "Comic Sans MS", Arial'; x.textAlign = 'center'; x.strokeText('WOO', 128, 115); x.strokeText('HOO!', 132, 180);
}));
const tagRed = lazy(() => textTex(1024, 128, (x) => {
  x.clearRect(0, 0, 1024, 128); x.strokeStyle = '#b3332f'; x.lineWidth = 2.5; x.font = '40px "Segoe Print", "Comic Sans MS", Arial';
  x.strokeText('O PANELEIRO PUTIN E O CHAVETA', 20, 50); x.strokeText('NATAL LADRÃO BUFO DA PJ', 20, 108);
}));
const tagRed2 = lazy(() => textTex(512, 128, (x) => {
  x.clearRect(0, 0, 512, 128); x.strokeStyle = '#b3332f'; x.lineWidth = 2.5; x.font = '42px "Segoe Print", "Comic Sans MS", Arial';
  x.strokeText('LUIS ...', 260, 50); x.strokeText('MOSHEN O IMPOSTO', 10, 108);
}));
const azul = lazy(() => textTex(64, 64, (x) => {
  x.fillStyle = '#f4f6f8'; x.fillRect(0, 0, 64, 64); x.fillStyle = '#1f4f9e';
  x.beginPath(); for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2, r = i % 2 ? 10 : 26; x.lineTo(32 + Math.cos(a) * r, 32 + Math.sin(a) * r); } x.closePath(); x.fill();
  x.strokeStyle = '#1f4f9e'; x.lineWidth = 4; x.strokeRect(2, 2, 60, 60);
}));
const latticeW = lazy(() => new THREE.MeshStandardMaterial({ transparent: true, alphaTest: 0.4, roughness: 0.8, map: textTex(256, 64, (x) => {
  x.clearRect(0, 0, 256, 64); x.strokeStyle = '#f3f2ee'; x.lineWidth = 7;
  for (let k = -8; k < 24; k++) { x.beginPath(); x.moveTo(k * 16, 0); x.lineTo(k * 16 + 64, 64); x.stroke(); x.beginPath(); x.moveTo(k * 16, 64); x.lineTo(k * 16 + 64, 0); x.stroke(); }
  x.strokeRect(3, 3, 250, 58);
}) }));
const brick = lazy(() => new THREE.MeshStandardMaterial({ roughness: 0.95, map: rep(textTex(128, 128, (x) => {
  x.fillStyle = '#b8a493'; x.fillRect(0, 0, 128, 128);
  for (let r = 0; r < 8; r++) for (let c = -1; c < 3; c++) { x.fillStyle = (r + c) % 3 ? '#a4553c' : '#b56a4c'; x.fillRect(c * 64 + (r % 2) * 32 + 2, r * 16 + 2, 60, 12); }
})) }));

function wallWith(cb: CB, m: THREE.Material, F: Fr, L: number, y0: number, y1: number, holes: Hole[]) {
  slab(cb, m, F, [[0, y0], [L, y0], [L, y1], [0, y1]], -T, T, holes);
  cb.solid(F, 0, L, -T, 0, y0, y1);
}

function build90(cb: CB) {
  const ring = ccw(RING90), { F, L } = front(N90, S90, ring), g = cb.base(ring), y = (v: number) => g + v;
  const wm = grimy(); cb.b.setUV(wm, 2.5);
  const grey = stoneMat('#9b9c98'), lime = stoneMat('#d6cdb8'), white = paintMat('#f0efe9', 0.7, 0), alu = paintMat('#efefea', 0.45, 0.1), glass = glassMat('#2f3a42');
  const F1 = 3.6, EAVE = 7.2;
  cb.mass(paintMat('#e4e2db', 0.9, 0), ccw([F.W(0, -T), F.W(L, -T), ...RING90.slice(1, 4)]), y(-0.5), y(EAVE));
  // laid out from the photo: ground floor (north -> south) the narrow shuttered window, the tag, the door, three windows;
  // upstairs three windows, then the balcony with two French windows
  const gw = [0.55, 4.2, 6.3, 8.3], uw = [0.6, 3.9, 6.0], door = 2.35, bal: [number, number] = [6.75, 10.3];
  wallWith(cb, wm, F, L, y(-0.5), y(EAVE + 0.4), [
    ...gw.map((s, i) => (i === 0 ? rect(s - 0.35, s + 0.35, y(1.0), y(2.3)) : rect(s - 0.45, s + 0.45, y(1.0), y(2.3)))), rect(door - 0.5, door + 0.5, y(0.1), y(2.45)),
    ...uw.map((s) => rect(s - 0.45, s + 0.45, y(F1 + 0.9), y(F1 + 2.2))), rect(7.25, 8.15, y(F1), y(F1 + 2.2)), rect(9.15, 10.05, y(F1), y(F1 + 2.2))]);
  cb.box(grey, F, -0.02, L + 0.02, -0.01, 0.04, y(-0.3), y(0.6));
  gw.forEach((s, i) => { const w = i === 0 ? 0.7 : 0.9; sash(cb, F, s, y(1.0), w, 1.3, alu, 2, 2, glass); cb.box(white, F, s - w / 2 - 0.07, s + w / 2 + 0.07, -0.01, 0.06, y(0.93), y(1.0)); });
  cb.box(paintMat('#e8e7e2', 0.5, 0.1), F, 0.2, 0.9, -0.12, -0.1, y(1.0), y(2.3));          // the first window's shutter, down
  for (const s of uw) sash(cb, F, s, y(F1 + 0.9), 0.9, 1.3, alu, 2, 2, glass);
  for (const s of [7.7, 9.6]) sash(cb, F, s, y(F1), 0.9, 2.2, alu, 2, 3, glass);   // behind the balcony
  // the door: limestone frame, green glazed door, its number
  cb.box(lime, F, door - 0.65, door - 0.5, -0.01, 0.06, y(0.1), y(2.6)); cb.box(lime, F, door + 0.5, door + 0.65, -0.01, 0.06, y(0.1), y(2.6));
  cb.box(lime, F, door - 0.65, door + 0.65, -0.01, 0.06, y(2.45), y(2.6));
  const gd = paintMat('#3f7a58', 0.55, 0.1);
  cb.box(paintMat('#1b1a19', 0.9, 0), F, door - 0.5, door + 0.5, -0.24, -0.23, y(0.1), y(2.45));
  cb.box(gd, F, door - 0.49, door + 0.49, -0.23, -0.19, y(0.1), y(0.75)); cb.box(gd, F, door - 0.49, door + 0.49, -0.23, -0.19, y(2.35), y(2.45));
  cb.box(gd, F, door - 0.49, door - 0.41, -0.23, -0.19, y(0.75), y(2.35)); cb.box(gd, F, door + 0.41, door + 0.49, -0.23, -0.19, y(0.75), y(2.35));
  cb.box(glassMat('#7c8c84'), F, door - 0.41, door + 0.41, -0.22, -0.21, y(0.75), y(2.35));
  for (let yy = 0.95; yy < 2.3; yy += 0.22) cb.box(gd, F, door - 0.41, door + 0.41, -0.21, -0.195, y(yy), y(yy + 0.03));
  // the balcony: solid slab, iron balustrade
  cb.box(white, F, bal[0], bal[1], 0, 0.85, y(F1 - 0.18), y(F1));
  cb.box(white, F, bal[0] + 0.05, bal[1] - 0.05, 0, 0.8, y(F1 - 0.3), y(F1 - 0.18));
  const iron = paintMat('#3a3c3d', 0.5, 0.45);
  cb.box(iron, F, bal[0], bal[1], 0.78, 0.84, y(F1 + 0.95), y(F1 + 1.0));
  for (let s = bal[0] + 0.05; s < bal[1]; s += 0.12) cb.box(iron, F, s - 0.01, s + 0.01, 0.8, 0.82, y(F1), y(F1 + 0.97));
  for (const e of [bal[0], bal[1]]) cb.box(iron, F, e - 0.02, e + 0.02, 0, 0.84, y(F1 + 0.95), y(F1 + 1.0));
  cb.solid(F, bal[0], bal[1], 0, 0.85, y(F1 - 0.3), y(F1 + 1.0));
  // the graffiti on the bare wall, never over an opening: the tag between the first window and the door, the red
  // lettering under the window sills (which sit at 1.0 m)
  cb.plane(tagWoo(), F, 1.38, 0.012, y(1.2), 0.56, 0.56, { transparent: true });          // 1.10-1.66: clear of 0.90 and 1.88
  cb.plane(tagRed(), F, 4.75, 0.012, y(0.72), 3.4, 0.4, { transparent: true });          // 3.05-6.45, under the sills (1.0)
  cb.plane(tagRed2(), F, 8.9, 0.012, y(0.72), 1.9, 0.42, { transparent: true });         // 7.95-9.85, under the sills
  cb.box(white, F, -0.05, L + 0.05, -0.01, 0.12, y(EAVE), y(EAVE + 0.14));
  cb.mass(paintMat('#bdb8ad', 0.95, 0), ring, y(EAVE - 0.02), y(EAVE + 0.01), false);
}

function build88(cb: CB) {
  const ring = ccw(RING88), { F, L } = front(S90, S88, ring), g = cb.base(ring), y = (v: number) => g + v;
  const b = brick(); cb.b.setUV(b, 0.9);
  // the broken brick walls left standing on both sides (ragged tops), the rubble floor
  for (const [a, c] of [[RING88[0], RING88[1]], [RING88[3], RING88[2]]] as const) {
    const Fw = Fr.on(a, c), Lw = Math.hypot(c[0] - a[0], c[1] - a[1]);
    for (let s = 0; s < Lw - 0.5; s += 1.0) { const h = 1.6 + 1.4 * Math.abs(Math.sin(s * 1.7 + a[0])); cb.box(b, Fw, s, Math.min(Lw, s + 1.0), -0.12, 0.12, y(-0.2), y(h)); cb.solid(Fw, s, Math.min(Lw, s + 1.0), -0.12, 0.12, y(-0.2), y(h)); }
  }
  cb.mass(paintMat('#8f8473', 0.98, 0), ring, y(-0.2), y(0.05), false);
  // the green mesh fence and its gate along the street
  const post = paintMat('#2f5d3c', 0.5, 0.4);
  const mesh = new THREE.MeshStandardMaterial({ color: '#3c7a4c', transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false, roughness: 0.6 });
  for (let s = 0; s <= L + 0.01; s += L / 3) cb.box(post, F, s - 0.03, s + 0.03, -0.03, 0.03, y(0), y(2.0));
  cb.panel(mesh, F, 0, L, y(0.05), y(1.95));
  cb.box(post, F, 0, L, -0.02, 0.02, y(1.94), y(1.98));
  cb.solid(F, 0, L, -0.05, 0.05, y(0), y(2.0));
}

function build86(cb: CB) {
  const ring = ccw(RING86), { F, L } = front(S88, S86, ring), g = cb.base(ring), y = (v: number) => g + v;
  const peach = plasterMat('#f7dcbd'), white = paintMat('#f3f2ee', 0.7, 0), alu = paintMat('#f1f1ec', 0.4, 0.2);
  const EAVE = 3.5, PAR = 4.25;
  cb.mass(paintMat('#e8e2d8', 0.9, 0), ccw([F.W(0, -T), F.W(L, -T), RING86[2], RING86[1]]), y(-0.5), y(EAVE));
  const door = 0.75, win = 2.75;
  wallWith(cb, peach, F, L, y(-0.5), y(EAVE), [rect(door - 0.45, door + 0.45, y(0.05), y(2.3)), rect(win - 0.6, win + 0.6, y(0.85), y(2.35))]);
  cb.box(paintMat('#e7d9c4', 0.9, 0), F, -0.02, L + 0.02, -0.01, 0.03, y(-0.3), y(0.35));
  // the white aluminium door (frosted), the green louvred window with its white sill
  cb.box(alu, F, door - 0.44, door + 0.44, -0.22, -0.18, y(0.05), y(2.3));
  cb.box(glassMat('#c9d0d2'), F, door - 0.3, door + 0.3, -0.18, -0.175, y(1.0), y(2.15));
  louvres(cb, F, win, y(0.85), 1.2, 1.5, '#2e6e46');
  cb.box(white, F, win - 0.68, win + 0.68, -0.01, 0.07, y(0.78), y(0.85));
  // parapet: white, a lattice panel over the door, star azulejos
  cb.box(white, F, -0.02, L + 0.02, -0.01, 0.1, y(EAVE), y(EAVE + 0.12));
  cb.box(white, F, 0, L, -0.2, 0.02, y(EAVE + 0.12), y(PAR));
  cb.box(paintMat('#3c3b38', 0.9, 0), F, 0.5, 1.7, -0.06, -0.05, y(EAVE + 0.3), y(EAVE + 0.6));
  cb.plane(latticeW(), F, 1.1, 0.025, y(EAVE + 0.45), 1.2, 0.3, { transparent: true });
  for (const s of [2.25, 3.25]) cb.plane(azul(), F, s, 0.025, y(EAVE + 0.45), 0.3, 0.3);
  // the little white mirante set back on the roof: an azulejo band and a star tile
  const Fm = F.sub(1.0, -1.6, 0);
  cb.box(white, Fm, 0, 2.0, -1.8, 0, y(PAR - 0.6), y(PAR + 1.55));
  cb.box(white, Fm, -0.06, 2.06, -1.86, 0.06, y(PAR + 1.55), y(PAR + 1.7));
  for (let s = 0.15; s < 1.9; s += 0.3) cb.plane(azul(), Fm, s + 0.15, 0.01, y(PAR + 1.3), 0.28, 0.28);
  cb.plane(azul(), Fm, 1.0, 0.01, y(PAR + 0.6), 0.45, 0.45);
  cb.mass(paintMat('#bdb8ad', 0.95, 0), ring, y(EAVE - 0.02), y(EAVE + 0.01), false);
}

function build84(cb: CB) {
  const ring = ccw(RING84), { F, L } = front(S86, S84, ring), g = cb.base(ring), y = (v: number) => g + v;
  const white = plasterMat('#f6f5f1'), whiteP = paintMat('#f3f2ee', 0.7, 0), alu = paintMat('#f1f1ec', 0.4, 0.2);
  const EAVE = 3.5, PAR = 4.1;
  cb.mass(paintMat('#e8e7e2', 0.9, 0), ccw([F.W(0, -T), F.W(L, -T), RING84[2], RING84[1]]), y(-0.5), y(EAVE));
  const door = 1.3, win = 3.2;
  wallWith(cb, white, F, L, y(-0.5), y(PAR), [rect(door - 0.45, door + 0.45, y(0.05), y(2.3)), rect(win - 0.55, win + 0.55, y(0.85), y(2.3))]);
  cb.box(paintMat('#dedbd2', 0.9, 0), F, -0.02, L + 0.02, -0.01, 0.03, y(-0.3), y(0.35));
  cb.box(alu, F, door - 0.44, door + 0.44, -0.22, -0.18, y(0.05), y(2.3));
  cb.box(glassMat('#c9d0d2'), F, door - 0.28, door + 0.28, -0.18, -0.175, y(1.05), y(2.1));
  louvres(cb, F, win, y(0.85), 1.1, 1.45, '#f1f0ea');
  cb.box(whiteP, F, -0.02, L + 0.02, -0.01, 0.1, y(EAVE), y(EAVE + 0.1));
  // the parapet's row of little red-tiled vents
  for (let s = 1.1; s < L - 0.8; s += 0.45) cb.box(paintMat('#b5523c', 0.8, 0), F, s - 0.13, s + 0.13, -0.06, -0.05, y(EAVE + 0.2), y(EAVE + 0.42));
  cb.mass(paintMat('#bdb8ad', 0.95, 0), ring, y(EAVE - 0.02), y(EAVE + 0.01), false);
}

const mod: RefModule = {
  name: 'jacinto-east-84-90',
  ids: [606411054, 606411053, 606411052, 606411051, 606411050],
  build: (cb) => { build90(cb); build88(cb); build86(cb); build84(cb); },
};
export default mod;
