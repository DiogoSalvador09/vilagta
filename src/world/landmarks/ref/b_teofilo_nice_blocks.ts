// Five blocks round the Teófilo Braga / José Sequeira Colaço Fernandes area, each rebuilt from Diogo's photos:
//  - 1537677051 "Nice": the cream 4-storey block on Rua Dr. José Sequeira Colaço Fernandes (west front). Ground floor
//    in cream limestone ashlar: the dental clinic's two frosted windows, its glass door "A", the recessed "Lote 12"
//    entrance, then Pastelaria Nice (glass door, two windows, its white awning with "PASTELARIA NICE" on the valance,
//    the "Nice" panel in the big window's head, the terrace). Upstairs: two wings either side of the entrance, each
//    with a long balcony on the 1st floor, a shorter one on the inner half on the 2nd and a long one on the 3rd, all
//    on heavy moulded white slabs with dark-green X railings; white-framed windows with roller shutters. The LiDAR puts
//    the front ~2.5 m west of the OSM/align outline (kerb at x -319, parked cars at -324): the model sits on it.
//  - 376977555: the white 4-storey with the rounded solid balconies (east front): grey granite ground floor with a
//    glazed unit with green transoms, the SCR office window under its light-box fascia and door 7A.
//  - 376977556: the white block with yellow pilaster strips (east front): pink-beige mosaic ground floor with a salon
//    window, a garage door, a glazed double door and the stair door; yellow balcony slabs under bellied iron railings.
//  - 376977560: the white 4-storey with the cream bay balconies (west front): grey-veined marble piers, a shop window
//    and a three-leaf glazed door, the small doors at the north end.
//  - 1537677038: the white 5-storey on the car park (east front): plain ground floor with stone-framed windows, full
//    width balconies with dark X railings (the 1st-floor south one glazed in), two pale-yellow pilaster strips up the
//    middle.
// Faces not in any photo get the same walls, cornices and roofs, without invented openings.
import * as THREE from 'three';
import { CB, Fr, type P, ccw, door, front, glassMat, paintMat, plasterMat, rangeRoof, textTex } from './kit';
import { mosaicMat } from '../civicKit';
import type { RefModule } from './index';

// ======================================================================= shared bits
const rng = (seed: number) => () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const lazy = <T>(f: () => T) => { let v: T | null = null; return () => (v ??= f()); };

const limestone = lazy(() => {
  // 1.8 x 1.8 m tile of 0.9 x 0.45 m slabs, stack bonded (the Nice block's ground floor)
  const t = textTex(512, 512, (x) => {
    const r = rng(17);
    for (let j = 0; j < 4; j++) for (let i = 0; i < 2; i++) {
      const v = 238 + r() * 12;
      x.fillStyle = `rgb(${v},${v - 6},${v - 20})`; x.fillRect(i * 256, j * 128, 256, 128);
      for (let k = 0; k < 160; k++) { const g = v - 14 + r() * 26; x.fillStyle = `rgba(${g},${g - 8},${g - 22},0.35)`; x.fillRect(i * 256 + r() * 254, j * 128 + r() * 126, 1 + r() * 3, 1 + r() * 2); }
    }
    x.fillStyle = 'rgba(150,138,112,0.9)';
    for (let j = 0; j <= 4; j++) x.fillRect(0, j * 128 - 1, 512, 2);
    for (let i = 0; i <= 2; i++) x.fillRect(i * 256 - 1, 0, 2, 512);
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return new THREE.MeshStandardMaterial({ map: t, roughness: 0.72, metalness: 0 });
});
const granite = lazy(() => {
  const t = textTex(256, 256, (x) => {
    const r = rng(5); x.fillStyle = '#8e9091'; x.fillRect(0, 0, 256, 256);
    for (let k = 0; k < 5200; k++) { const v = r() < 0.5 ? 60 + r() * 40 : 190 + r() * 60; x.fillStyle = `rgba(${v},${v},${v + 2},0.75)`; x.fillRect(r() * 256, r() * 256, 1 + r() * 2, 1 + r() * 2); }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return new THREE.MeshStandardMaterial({ map: t, roughness: 0.4, metalness: 0.05 });
});
const greyMarble = lazy(() => {
  const t = textTex(256, 512, (x) => {
    const r = rng(29); x.fillStyle = '#c9cccd'; x.fillRect(0, 0, 256, 512);
    for (let k = 0; k < 18; k++) { const g = 150 + r() * 90; x.fillStyle = `rgba(${g},${g + 2},${g + 4},0.25)`; x.beginPath(); x.ellipse(r() * 256, r() * 512, 20 + r() * 60, 40 + r() * 120, r(), 0, Math.PI * 2); x.fill(); }
    for (let k = 0; k < 14; k++) {
      const dark = r() < 0.6; x.strokeStyle = dark ? `rgba(95,100,104,${0.3 + r() * 0.4})` : `rgba(245,246,246,${0.4 + r() * 0.4})`; x.lineWidth = 0.8 + r() * 2.5;
      const x0 = r() * 256; x.beginPath(); x.moveTo(x0, -10); x.bezierCurveTo(x0 + 60 - r() * 120, 170, x0 - 60 + r() * 120, 340, x0 + 80 - r() * 160, 520); x.stroke();
    }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return new THREE.MeshStandardMaterial({ map: t, roughness: 0.3, metalness: 0.05 });
});
/** Small square window grille: white frame, a diamond in the middle (the rounded and bay balconies' side lights). */
const grilleTex = lazy(() => textTex(128, 160, (x) => {
  x.clearRect(0, 0, 128, 160); x.strokeStyle = '#f2f2ee'; x.lineWidth = 7; x.strokeRect(4, 4, 120, 152);
  x.lineWidth = 4; for (const X of [34, 64, 94]) { x.beginPath(); x.moveTo(X, 6); x.lineTo(X, 154); x.stroke(); }
  x.beginPath(); x.moveTo(64, 40); x.lineTo(94, 80); x.lineTo(64, 120); x.lineTo(34, 80); x.closePath(); x.stroke();
}));
const pic = (t: THREE.Texture, glow = 0.1) => new THREE.MeshStandardMaterial({ map: t, roughness: 0.85, metalness: 0, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: glow });
let clearGlassM: THREE.Material | null = null;
const clearGlass = () => clearGlassM ??= new THREE.MeshStandardMaterial({ color: '#b7c4c9', transparent: true, opacity: 0.28, roughness: 0.05, metalness: 0.6, depthWrite: false });
const darkM = () => paintMat('#1d1e1f', 0.9, 0);

/** A dim interior seen through shop glass. */
const interior = lazy(() => textTex(512, 256, (x) => {
  const g = x.createLinearGradient(0, 0, 512, 0); g.addColorStop(0, '#4a4540'); g.addColorStop(0.5, '#6f665c'); g.addColorStop(1, '#4a4540');
  x.fillStyle = g; x.fillRect(0, 0, 512, 256); x.fillStyle = '#3a3633'; x.fillRect(0, 200, 512, 56);
  const r = rng(9);
  for (let i = 0; i < 3; i++) { x.fillStyle = '#5a534b'; x.fillRect(30, 60 + i * 40, 160, 4); for (let k = 0; k < 8; k++) { const v = 80 + r() * 90; x.fillStyle = `rgb(${v},${v - 8},${v - 16})`; x.fillRect(34 + k * 19, 40 + i * 40, 13, 20); } }
  x.fillStyle = '#7b6a58'; x.fillRect(260, 140, 200, 60); x.fillStyle = '#c9c2b6'; x.fillRect(260, 134, 200, 8);
  for (let k = 0; k < 6; k++) { x.fillStyle = 'rgba(255,255,255,0.07)'; x.fillRect(r() * 480, 0, 20 + r() * 40, 256); }
}));

/** Extrude a plan drawn in frame coordinates ([s, o] points) between y0 and y1 (holes: inner [s, o] loops). */
function planBlock(cb: CB, m: THREE.Material, F: Fr, pts: [number, number][], y0: number, y1: number, holes: [number, number][][] = []) {
  const sh = new THREE.Shape(pts.map(([s, o]) => new THREE.Vector2(s, -o)));
  for (const h of holes) sh.holes.push(new THREE.Path(h.map(([s, o]) => new THREE.Vector2(s, -o))));
  const g = new THREE.ExtrudeGeometry(sh, { depth: y1 - y0, bevelEnabled: false, curveSegments: 8 });
  g.rotateX(-Math.PI / 2);
  cb.geo(m, g, F, 0, 0, y0);
}

/** A railing of verticals with an X in every cell, handrail and bottom rail (in the plane o of frame F). */
function xRail(cb: CB, m: THREE.Material, F: Fr, s0: number, s1: number, o: number, y: number, h: number, cell: number, postEvery = 0, bar = 0.011) {
  const L = s1 - s0, n = Math.max(1, Math.round(L / cell)), cw = L / n;
  cb.box(m, F, s0 - 0.02, s1 + 0.02, o - 0.03, o + 0.03, y + h - 0.045, y + h);
  cb.box(m, F, s0, s1, o - 0.014, o + 0.014, y + 0.05, y + 0.08);
  const y0 = y + 0.08, y1 = y + h - 0.045, hh = y1 - y0, len = Math.hypot(cw, hh) - 0.01, ang = Math.atan2(hh, cw);
  for (let i = 0; i <= n; i++) {
    const s = s0 + i * cw, post = postEvery > 0 && (i % postEvery === 0 || i === n), r = post ? 0.028 : bar;
    cb.box(m, F, s - r, s + r, o - r, o + r, post ? y : y + 0.05, y + h - 0.02);
  }
  for (let i = 0; i < n; i++) {
    const sc = s0 + (i + 0.5) * cw;
    for (const sg of [1, -1]) { const g = new THREE.BoxGeometry(len, bar * 1.2, bar * 0.9); g.rotateZ(sg * ang); cb.geo(m, g, F, sc, o, (y0 + y1) / 2); }
  }
}

/** Upper-floor window: white frame and roller shutter in a moulded surround. */
function upWin(cb: CB, F: Fr, s: number, y: number, w: number, h: number, frac: number, surround: THREE.Material, sw = 0.12, cols = 2, frame = paintMat('#f3f3f0', 0.5, 0.1)) {
  cb.win(F, s, y, w, h, { frame, glass: glassMat('#2b3339'), cols, rows: 1, ft: 0.06, surround, sw, sp: 0.04, reveal: darkM(), blind: paintMat('#f1f0eb', 0.6, 0.05), blindFrac: frac });
}

/** Shop glazing set back in a reveal: an interior picture at the back, a frame and glass at o = -set. */
function shopGlass(cb: CB, F: Fr, s0: number, s1: number, y0: number, y1: number, o: { back: THREE.Material | null; frame: THREE.Material; set?: number; deep?: number; mull?: number[]; trans?: number[]; ft?: number; glass?: THREE.Material }) {
  const set = o.set ?? 0.12, deep = o.deep ?? 0.25, ft = o.ft ?? 0.05;
  if (o.back) cb.box(o.back, F, s0, s1, -deep, -deep + 0.005, y0, y1);
  else cb.box(darkM(), F, s0, s1, -deep, -deep + 0.005, y0, y1);
  cb.box(paintMat('#2a2a2a', 0.9, 0), F, s0 - 0.001, s1 + 0.001, -deep, -set, y1 - 0.004, y1);   // head of the reveal
  cb.box(o.glass ?? clearGlass(), F, s0, s1, -set - 0.006, -set, y0, y1);
  const fr = (a: number, b: number, c: number, d: number) => cb.box(o.frame, F, a, b, -set - 0.04, -set + 0.02, c, d);
  fr(s0, s0 + ft, y0, y1); fr(s1 - ft, s1, y0, y1); fr(s0, s1, y0, y0 + ft); fr(s0, s1, y1 - ft, y1);
  for (const m of o.mull ?? []) fr(m - ft / 2, m + ft / 2, y0, y1);
  for (const t of o.trans ?? []) fr(s0, s1, t - ft / 2, t + ft / 2);
}

/** A folding awning: cassette at the wall, sloping cloth on two arms, front bar and a printed valance. */
function awning(cb: CB, F: Fr, s0: number, s1: number, yT: number, yF: number, proj: number, valance: THREE.Texture) {
  const cloth = new THREE.MeshStandardMaterial({ color: '#f3f3ef', roughness: 0.9, side: THREE.DoubleSide });
  cb.box(paintMat('#efefeb', 0.5, 0.2), F, s0, s1, 0, 0.2, yT - 0.12, yT + 0.1);
  const p = (s: number, o: number, y: number) => { const [x, z] = F.W(s, o); return [x, y, z]; };
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute([...p(s0, 0.18, yT), ...p(s1, 0.18, yT), ...p(s1, proj, yF), ...p(s0, proj, yF)], 3));
  geo.setIndex([0, 1, 2, 0, 2, 3]); geo.computeVertexNormals();
  cb.b.add(cloth, geo);
  cb.box(paintMat('#f0f0ec', 0.45, 0.3), F, s0, s1, proj - 0.05, proj + 0.02, yF - 0.05, yF + 0.03);
  cb.plane(new THREE.MeshStandardMaterial({ map: valance, roughness: 0.9, side: THREE.DoubleSide }), F, (s0 + s1) / 2, proj + 0.025, yF - 0.13, s1 - s0, 0.26);
  const len = Math.hypot(proj - 0.25, yT - yF - 0.1), ang = Math.asin((yT - yF - 0.1) / len);
  for (const sa of [s0 + 0.2, s1 - 0.2]) { const g = new THREE.BoxGeometry(0.045, 0.045, len); g.rotateX(ang); cb.geo(paintMat('#e6e6e2', 0.4, 0.4), g, F, sa, (proj + 0.2) / 2, (yT - 0.1 + yF) / 2); }
}

// ======================================================================= 1537677051 — the Nice block
// L ends on the party wall with the SUSHICO/TINTAS block (its west front starts at z 94.8): 15.7 ran 0.8 m into it
const NICE = { A: [-317.75, 80.5] as P, u: [0.2722, 0.9623] as P, L: 15.0, D: 11.5 };

const dentalTex = lazy(() => textTex(512, 384, (x) => {
  x.fillStyle = '#b4cfcb'; x.fillRect(0, 0, 512, 384);
  const g = x.createLinearGradient(0, 0, 512, 384); g.addColorStop(0, 'rgba(255,255,255,0.18)'); g.addColorStop(1, 'rgba(40,70,70,0.15)'); x.fillStyle = g; x.fillRect(0, 0, 512, 384);
  // the clinic's logo: a tooth over a smile
  x.strokeStyle = '#3c6d55'; x.lineWidth = 9; x.lineCap = 'round';
  x.beginPath(); x.moveTo(200, 160); x.quadraticCurveTo(260, 240, 340, 150); x.stroke();
  x.fillStyle = '#5c8f6a'; x.beginPath(); x.moveTo(240, 95); x.quadraticCurveTo(268, 80, 296, 95); x.lineTo(292, 150); x.lineTo(278, 150); x.lineTo(268, 125); x.lineTo(258, 150); x.lineTo(244, 150); x.closePath(); x.fill();
  x.fillStyle = '#4a6f64'; x.font = '600 24px "Segoe UI", Arial'; x.textAlign = 'center'; x.fillText('Consultório Dentário', 270, 230);
}));
const blindsTex = lazy(() => textTex(256, 256, (x) => {
  for (let i = 0; i < 256; i += 16) { x.fillStyle = '#a9c4d4'; x.fillRect(i, 0, 16, 256); x.fillStyle = '#93b1c4'; x.fillRect(i + 13, 0, 3, 256); }
  x.fillStyle = 'rgba(255,255,255,0.12)'; x.fillRect(0, 0, 256, 256);
}));
const frostTex = lazy(() => textTex(128, 256, (x) => { x.fillStyle = '#b9c9c9'; x.fillRect(0, 0, 128, 256); x.fillStyle = 'rgba(255,255,255,0.2)'; x.fillRect(0, 0, 128, 70); }));
const cafeTex = lazy(() => textTex(512, 256, (x) => {
  const g = x.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, '#6d5c52'); g.addColorStop(1, '#3d3430'); x.fillStyle = g; x.fillRect(0, 0, 512, 256);
  x.fillStyle = '#c9b8a2'; x.fillRect(40, 130, 300, 70); x.fillStyle = '#e9e2d6'; x.fillRect(40, 122, 300, 10);   // display counter
  for (let k = 0; k < 6; k++) { x.fillStyle = ['#d9a45b', '#b46f4c', '#efd9b0'][k % 3]; x.fillRect(55 + k * 46, 140, 34, 16); }
  x.fillStyle = '#d2a7b8'; x.fillRect(380, 40, 90, 60);   // pink menu board
  x.fillStyle = '#2b2522'; for (let k = 0; k < 4; k++) x.fillRect(370 + k * 34, 150, 6, 80);   // chairs inside
  for (let k = 0; k < 5; k++) { x.fillStyle = 'rgba(255,255,255,0.08)'; x.fillRect(k * 110 + 10, 0, 30, 256); }
}));
const niceSignTex = lazy(() => textTex(1024, 192, (x) => {
  x.fillStyle = '#f7f4f1'; x.fillRect(0, 0, 1024, 192);
  x.fillStyle = '#d9739a'; x.beginPath(); x.moveTo(40, 170); x.lineTo(150, 18); x.lineTo(260, 170); x.closePath(); x.fill();   // the pink cake-slice mark
  x.fillStyle = '#f7f4f1'; for (const [a, b] of [[120, 120], [160, 90], [185, 140]]) { x.beginPath(); x.arc(a, b, 11, 0, Math.PI * 2); x.fill(); }
  x.fillStyle = '#b8336a'; x.font = 'italic 700 132px "Segoe Script", "Brush Script MT", "Bahnschrift", cursive'; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillText('Nice', 610, 82);
  x.fillStyle = '#8a8a8a'; x.font = '500 26px "Bahnschrift", Arial'; (x as unknown as { letterSpacing: string }).letterSpacing = '6px'; x.fillText('PASTELARIA & CAFETARIA', 620, 165);
}));
const niceValance = lazy(() => textTex(2048, 128, (x) => {
  x.fillStyle = '#efeeea'; x.fillRect(0, 0, 2048, 128);
  for (let i = 0; i < 2048; i += 6) { x.fillStyle = i % 12 ? 'rgba(0,0,0,0.025)' : 'rgba(255,255,255,0.05)'; x.fillRect(i, 0, 3, 128); }
  x.fillStyle = '#3d3d3d'; x.textBaseline = 'middle'; x.textAlign = 'right';
  (x as unknown as { letterSpacing: string }).letterSpacing = '6px';
  x.font = '300 76px "Bahnschrift Light", "Bahnschrift", Arial'; x.fillText('PASTELARIA', 1560, 70);
  x.textAlign = 'left'; x.font = '700 84px "Bahnschrift", Arial'; x.fillText('NICE', 1590, 70);
}));
const loteTex = lazy(() => textTex(512, 80, (x) => {
  x.clearRect(0, 0, 512, 80); x.fillStyle = '#8a6a3c'; x.font = '600 56px "Times New Roman", serif'; x.textBaseline = 'middle';
  (x as unknown as { letterSpacing: string }).letterSpacing = '8px'; x.fillText('LOTE', 30, 42); x.fillText('12', 380, 42);
}));

function buildNice(cb: CB) {
  const { A, u, L, D } = NICE;
  const SW: P = [A[0] + u[0] * L, A[1] + u[1] * L];
  const { F } = front(A, SW, [A, SW, [SW[0] + 11.5 * 0.9623, SW[1] - 11.5 * 0.2722], [A[0] + 11.5 * 0.9623, A[1] - 11.5 * 0.2722]]);
  const ring = ccw([F.W(0, 0), F.W(L, 0), F.W(L, -D), F.W(0, -D)]);
  const g0 = cb.base(ring);
  const g = Math.min(cb.ground(F.W(1, 0.6)), cb.ground(F.W(L / 2, 0.6)), cb.ground(F.W(L - 1, 0.6)));
  const T = 0.22;                                 // the ground floor's stone sits on a wall set back this far
  const Y1 = 3.4, P1 = 2.9, EAVE = 12.1, CL = 2.92;   // 1st floor, storey pitch, eave, top of the stone cladding
  const yF = (k: number) => g + Y1 + (k - 1) * P1;

  const render = plasterMat('#fff5da'), white = paintMat('#f7f5ef', 0.7, 0), lime = limestone();
  cb.b.setUV(lime, 1.8);
  const rail = paintMat('#295a48', 0.5, 0.45), surround = paintMat('#f8f6f0', 0.7, 0);
  const alu = paintMat('#eceae4', 0.4, 0.4);

  // ---- masses: ground floor (set back, with the Lote 12 recess), the upper floors on the full outline, the roof
  const RS0 = 6.6, RS1 = 8.6, RD = 1.45;
  cb.mass(render, ccw([F.W(0, -T), F.W(RS0, -T), F.W(RS0, -RD), F.W(RS1, -RD), F.W(RS1, -T), F.W(L, -T), F.W(L, -D), F.W(0, -D)]), g0 - 0.5, g + Y1);
  cb.box(render, F, 0, L, -T, 0, g + CL, g + Y1);
  cb.mass(render, ring, g + Y1, g + EAVE);
  // eave: a white fascia, the north wing's eave runs out over its 3rd-floor balcony (LiDAR: 12 m, 0.9 m out)
  cb.box(white, F, -0.05, L + 0.05, 0, 0.12, g + EAVE - 0.3, g + EAVE);
  cb.box(white, F, 0.1, RS0, 0, 1.12, g + EAVE - 0.22, g + EAVE);
  cb.box(white, F, 0.1, RS0, 1.05, 1.15, g + EAVE - 0.32, g + EAVE);
  rangeRoof(cb, F, L, D, g + EAVE, 3.2, 0.45, '#b98366');

  // ---- ground floor: stone piers and bands round real openings
  type Op = [number, number, number, number];     // s0, s1, sill, head (above the pavement)
  const W1: Op = [0.45, 2.35, 0.6, 2.55], W2: Op = [2.95, 4.75, 0.6, 2.55], DA: Op = [5.15, 6.05, 0, 2.55];
  const ND: Op = [9.05, 10.1, 0, 2.55], NW1: Op = [10.55, 11.95, 0.45, 2.55], NW2: Op = [12.45, 15.25, 0.45, 2.55];
  const REC: Op = [RS0, RS1, 0, 2.5];
  let s = 0;
  for (const [a, b, y0, y1] of [W1, W2, DA, REC, ND, NW1, NW2]) {
    cb.box(lime, F, s, a, -T, 0.03, g0 - 0.3, g + CL);                     // pier
    if (y0 > 0) cb.box(lime, F, a, b, -T, 0.03, g0 - 0.3, g + y0);         // under the sill
    cb.box(lime, F, a, b, -T, 0.03, g + y1, g + CL);                       // band over the opening
    if (y0 > 0) cb.box(paintMat('#efe6d2', 0.5, 0), F, a - 0.03, b + 0.03, 0, 0.07, g + y0 - 0.04, g + y0);   // stone sill
    s = b;
  }
  cb.box(lime, F, s, L, -T, 0.03, g0 - 0.3, g + CL);
  cb.solid(F, 0, L, -T, 0.03, g0 - 0.3, g + 0.4);

  // the dental clinic: two frosted windows (logo, blue blinds) and the frameless glass door "A"
  shopGlass(cb, F, W1[0], W1[1], g + W1[2], g + W1[3], { back: pic(dentalTex(), 0.15), frame: alu, set: 0.1, deep: T });
  shopGlass(cb, F, W2[0], W2[1], g + W2[2], g + W2[3], { back: pic(blindsTex(), 0.12), frame: alu, set: 0.1, deep: T });
  shopGlass(cb, F, DA[0], DA[1], g, g + DA[3], { back: pic(frostTex(), 0.12), frame: paintMat('#bfc1bf', 0.3, 0.7), set: 0.1, deep: T, ft: 0.02 });
  cb.box(paintMat('#c9cbc9', 0.25, 0.9), F, DA[0] + 0.1, DA[0] + 0.13, -0.08, -0.03, g + 0.75, g + 1.25);   // bar handle
  cb.box(paintMat('#ece7dd', 0.6, 0), F, 4.15, 4.55, 0.03, 0.06, g + 0.25, g + 0.5);                      // meter box under W2
  cb.plane(textTex(64, 64, (x) => { x.fillStyle = '#ede4d0'; x.fillRect(0, 0, 64, 64); x.fillStyle = '#5a4a32'; x.font = '600 44px serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('A', 32, 34); }), F, 4.95, 0.035, g + 2.25, 0.16, 0.16);

  // the Lote 12 entrance: a recess lined in stone, a white aluminium door with a fanlight and the letter boxes
  {
    const Fb = F.sub(0, -RD);
    cb.box(paintMat('#e3ddd0', 0.4, 0.05), F, RS0, RS1, -RD, 0.03, g - 0.1, g + 0.03);          // marble floor
    cb.box(white, F, RS0, RS1, -RD, -T, g + REC[3], g + Y1);                                    // ceiling
    cb.box(lime, F, RS0, RS0 + 0.03, -RD, -T, g, g + REC[3]); cb.box(lime, F, RS1 - 0.03, RS1, -RD, -T, g, g + REC[3]);
    // the door: white aluminium jambs and head proud of the back wall, the glazed leaf set back between them, a
    // fanlight over it, the lit hall seen through the glass (door() style, kept by hand for the light hall)
    const wf = paintMat('#f4f4f1', 0.5, 0.1), d0 = 6.62 + 0.18, d1 = d0 + 0.86, top = g + 2.42;
    cb.box(wf, Fb, d0 - 0.07, d0, 0, 0.09, g, top + 0.07); cb.box(wf, Fb, d1, d1 + 0.07, 0, 0.09, g, top + 0.07); cb.box(wf, Fb, d0 - 0.07, d1 + 0.07, 0, 0.09, top, top + 0.07);
    cb.box(pic(textTex(64, 128, (x) => { const gg = x.createLinearGradient(0, 0, 0, 128); gg.addColorStop(0, '#d9d4cb'); gg.addColorStop(1, '#a59f96'); x.fillStyle = gg; x.fillRect(0, 0, 64, 128); x.fillStyle = '#7d776f'; x.fillRect(20, 30, 24, 60); }), 0.25), Fb, d0, d1, -0.3, -0.29, g, top);
    cb.box(clearGlass(), Fb, d0, d1, 0.02, 0.026, g, top);
    for (const [a, b, c, d] of [[d0, d0 + 0.06, g, g + 2.05], [d1 - 0.06, d1, g, g + 2.05], [d0, d1, g, g + 0.12], [d0, d1, g + 2.0, g + 2.06], [d0, d1, top - 0.05, top], [d0, d0 + 0.05, g + 2.06, top], [d1 - 0.05, d1, g + 2.06, top]] as [number, number, number, number][]) cb.box(wf, Fb, a, b, 0.01, 0.05, c, d);
    cb.box(paintMat('#c9cbc9', 0.25, 0.9), Fb, d1 - 0.12, d1 - 0.09, 0.05, 0.09, g + 0.95, g + 1.15);
    cb.box(paintMat('#f3efe6', 0.9, 0), Fb, d0, d1, -0.3, 0.0, g - 0.02, g + 0.0);
    cb.box(paintMat('#f4f4f1', 0.5, 0.1), Fb, 7.78, 8.3, 0, 0.06, g + 0.2, g + 2.42);         // letter-box panel
    for (let k = 0; k < 7; k++) cb.box(paintMat('#d8d6d0', 0.5, 0.2), Fb, 7.82, 8.28, 0.06, 0.075, g + 0.45 + k * 0.2, g + 0.6 + k * 0.2);
    for (let k = 0; k < 6; k++) cb.box(paintMat('#e2e1dc', 0.5, 0.1), Fb, 7.8, 8.3, 0.06, 0.07, g + 1.95 + k * 0.065, g + 1.98 + k * 0.065);   // louvre top
    cb.plane(new THREE.MeshStandardMaterial({ map: loteTex(), transparent: true, alphaTest: 0.3, roughness: 0.4, metalness: 0.6 }), F, 7.4, 0.04, g + 2.73, 1.45, 0.22);
  }

  // Pastelaria Nice: the glass door, two windows with the pink band, the "Nice" panel in the big window's head
  const cafe = pic(cafeTex(), 0.14);
  shopGlass(cb, F, ND[0], ND[1], g, g + ND[3], { back: cafe, frame: alu, set: 0.1, deep: T, trans: [g + 2.05] });
  cb.box(paintMat('#cfd0cd', 0.3, 0.8), F, ND[1] - 0.16, ND[1] - 0.13, -0.08, -0.03, g + 0.8, g + 1.4);
  shopGlass(cb, F, NW1[0], NW1[1], g + NW1[2], g + NW1[3], { back: cafe, frame: alu, set: 0.1, deep: T });
  shopGlass(cb, F, NW2[0], NW2[1], g + NW2[2], g + NW2[3], { back: cafe, frame: alu, set: 0.1, deep: T, trans: [g + 1.95] });
  for (const [a, b] of [[NW1[0], NW1[1]], [NW2[0], NW2[1]]]) cb.box(paintMat('#d86d98', 0.6, 0), F, a + 0.05, b - 0.05, -0.105, -0.095, g + 0.55, g + 0.62);
  cb.box(paintMat('#f6f3f0', 0.6, 0), F, NW2[0] + 0.05, NW2[1] - 0.05, -0.2, -0.19, g + 1.97, g + 2.4);
  cb.plane(pic(niceSignTex(), 0.18), F, (NW2[0] + NW2[1]) / 2, -0.185, g + 2.185, NW2[1] - NW2[0] - 0.12, 0.42);
  awning(cb, F, 8.8, 12.45, g + 2.86, g + 2.12, 2.5, niceValance());

  // the terrace: light wood tables, beige stacking chairs
  {
    const top = paintMat('#d1b48d', 0.7, 0), chair = paintMat('#d6c7ab', 0.7, 0), leg = paintMat('#b9b7b1', 0.4, 0.6);
    const table = (ts: number, to: number) => {
      cb.box(top, F, ts - 0.36, ts + 0.36, to - 0.36, to + 0.36, g + 0.72, g + 0.76);
      for (const [a, b] of [[-0.3, -0.3], [0.3, -0.3], [-0.3, 0.3], [0.3, 0.3]]) cb.box(leg, F, ts + a - 0.015, ts + a + 0.015, to + b - 0.015, to + b + 0.015, g, g + 0.72);
      for (const [ds, dz, face] of [[-0.62, 0, 0], [0.62, 0, 1], [0, 0.62, 2]] as [number, number, number][]) {
        const cs = ts + ds, co = to + dz;
        cb.box(chair, F, cs - 0.22, cs + 0.22, co - 0.22, co + 0.22, g + 0.43, g + 0.47);
        if (face === 0) cb.box(chair, F, cs - 0.24, cs - 0.2, co - 0.22, co + 0.22, g + 0.47, g + 0.85);
        else if (face === 1) cb.box(chair, F, cs + 0.2, cs + 0.24, co - 0.22, co + 0.22, g + 0.47, g + 0.85);
        else cb.box(chair, F, cs - 0.22, cs + 0.22, co + 0.2, co + 0.24, g + 0.47, g + 0.85);
        for (const [a, b] of [[-0.18, -0.18], [0.18, -0.18], [-0.18, 0.18], [0.18, 0.18]]) cb.box(chair, F, cs + a - 0.02, cs + a + 0.02, co + b - 0.02, co + b + 0.02, g, g + 0.43);
      }
    };
    table(10.4, 0.95); table(12.3, 1.15); table(14.2, 0.95);
  }

  // ---- upstairs: windows (white surrounds, roller shutters), balconies on heavy moulded slabs, X railings
  const slab = (s0: number, s1: number, Dp: number, y: number) => {
    // a tall front face, then a deep cove stepping back into the wall in small steps (reads as one curve)
    cb.box(white, F, s0, s1, 0, Dp, y - 0.22, y); cb.solid(F, s0, s1, 0, Dp, y - 0.22, y);
    cb.box(white, F, s0 - 0.02, s1 + 0.02, Dp - 0.04, Dp + 0.03, y - 0.04, y + 0.03);          // the lip
    cb.box(white, F, s0 - 0.01, s1 + 0.01, Dp - 0.03, Dp + 0.015, y - 0.2, y - 0.17);           // a bead on the face
    const cove = [[0.04, 0.05], [0.09, 0.12], [0.15, 0.21], [0.22, 0.32], [0.3, 0.45], [0.4, 0.6]];
    let yy = y - 0.22;
    for (const [ins, back] of cove) { cb.box(white, F, s0 + ins, s1 - ins, 0, Dp - back, yy - 0.05, yy); yy -= 0.05; }
    xRail(cb, rail, F, s0 + 0.05, s1 - 0.05, Dp - 0.06, y, 1.0, 0.3, 5);
    for (const se of [s0 + 0.05, s1 - 0.05]) xRail(cb, rail, F.sub(se, 0, 1), 0.05, Dp - 0.06, 0, y, 1.0, 0.3, 0);
  };
  const shutters = [0.7, 0.95, 0.85, 1, 0.9, 0.75, 0.95, 0.8, 1, 0.9, 0.85, 0.7];
  let si = 0;
  for (let k = 1; k <= 3; k++) {
    const y = yF(k);
    upWin(cb, F, 1.4, y + 0.95, 1.05, 1.2, shutters[si++ % 12], surround);
    upWin(cb, F, 3.95, y + 0.02, 1.45, 2.15, shutters[si++ % 12], surround, 0.12, 2);
    upWin(cb, F, 10.1, y + 0.95, 1.05, 1.2, shutters[si++ % 12], surround);
    upWin(cb, F, 13.45, y + 0.02, 1.45, 2.15, shutters[si++ % 12], surround, 0.12, 2);
  }
  slab(0.3, RS0, 1.0, yF(1)); slab(8.75, 14.75, 1.05, yF(1));
  slab(3.0, RS0, 1.0, yF(2)); slab(8.75, 12.2, 1.0, yF(2));
  slab(0.3, RS0, 1.0, yF(3)); slab(8.75, 14.75, 1.25, yF(3));
  // a downpipe at the north corner, a small security lamp over the café, the corner of the eave
  cb.cyl(paintMat('#f1f1ed', 0.5, 0), F, 0.12, 0.1, 0.045, 0.045, g, g + EAVE - 0.3, 10);
}

// ======================================================================= 376977555 — SCR, rounded balconies
const scrFascia = lazy(() => textTex(1024, 192, (x) => {
  x.fillStyle = '#f8f8f6'; x.fillRect(0, 0, 1024, 192);
  x.fillStyle = '#3aa23a'; x.beginPath(); x.moveTo(0, 0); x.lineTo(70, 0); x.lineTo(0, 120); x.fill();
  x.beginPath(); x.moveTo(1024, 192); x.lineTo(940, 192); x.lineTo(1024, 40); x.fill();
  x.fillStyle = '#4a4a4a'; for (const [X, h] of [[240, 70], [262, 110], [284, 90], [306, 130], [328, 60]] as [number, number][]) x.fillRect(X, 150 - h, 12, h);
  x.font = '600 120px "Bahnschrift", Arial'; x.textBaseline = 'alphabetic'; x.fillText('SCR', 370, 130);
  x.fillStyle = '#5a5a5a'; x.font = '400 26px Arial'; x.fillText('construção e remodelações', 370, 172);
}));
function buildSCR(cb: CB) {
  const RING: P[] = [[-313.5, 35.4], [-314.5, 31.5], [-315.7, 31.8], [-316.9, 26.7], [-304.2, 23.7], [-302.1, 32.4]];
  const ring = ccw(RING);
  const { F, L } = front([-302.1, 32.4], [-304.2, 23.7], ring);   // east front, s from the south end (Papoila's side)
  const g0 = cb.base(ring), g = Math.min(cb.ground(F.W(0.5, 0.6)), cb.ground(F.W(L / 2, 0.6)), cb.ground(F.W(L - 0.5, 0.6)));
  const T = 0.2, Y1 = 3.4, P1 = 2.9, TOP = 12.1, GT = 3.0;
  const white = plasterMat('#f1f2f0'), cream = plasterMat('#ece0bb'), gr = granite(), bal = plasterMat('#efece0');
  cb.b.setUV(gr, 0.9);
  const coping = paintMat('#f2f2ef', 0.7, 0);

  cb.mass(white, ccw([F.W(0, -T), F.W(L, -T), RING[3], RING[2], RING[1], RING[0]]), g0 - 0.5, g + Y1);
  cb.mass(white, ring, g + Y1, g + TOP);
  cb.box(white, F, 0, L, -T, 0, g + GT, g + Y1);
  cb.box(coping, F, -0.02, L + 0.02, -0.25, 0.06, g + TOP, g + TOP + 0.3);                     // parapet + coping
  cb.mass(paintMat('#b9b2a8', 0.95, 0), ring, g + TOP - 0.02, g + TOP + 0.01, false);
  // the stair housing on the roof (LiDAR 15 m at the back)
  { const r: P[] = [[-317.2, 27.2], [-314.4, 27.9], [-315.1, 30.8], [-317.9, 30.1]]; cb.mass(white, ccw(r), g + TOP - 0.1, g + 14.9); }

  // ground floor: granite piers, a granite band, the openings
  const ops: [number, number][] = [[0.5, 2.95], [3.4, 6.3], [6.75, 7.7]];
  let s = 0;
  for (const [a, b] of ops) { cb.box(gr, F, s, a, -T, 0.04, g0 - 0.3, g + GT); cb.box(gr, F, a, b, -T, 0.04, g + 2.85, g + GT); s = b; }
  cb.box(gr, F, s, L, -T, 0.04, g0 - 0.3, g + GT);
  cb.box(paintMat('#e7e6e1', 0.5, 0), F, -0.02, L + 0.02, -T, 0.07, g - 0.05, g + 0.04);       // marble threshold strip
  cb.solid(F, 0, L, -T, 0.04, g0 - 0.3, g + 0.4);
  const fr = paintMat('#d9dbd9', 0.4, 0.5), green = paintMat('#3e9b45', 0.5, 0.1);
  // the glazed unit: three leaves, green opaque transoms
  shopGlass(cb, F, 0.5, 2.95, g + 0.05, g + 2.85, { back: pic(interior(), 0.08), frame: fr, set: 0.1, deep: T, mull: [1.32, 2.13], trans: [g + 2.2, g + 0.5] });
  cb.box(green, F, 0.52, 2.93, -0.115, -0.105, g + 2.22, g + 2.83);
  // the SCR window: roller blind behind the glass, the light-box fascia on top
  shopGlass(cb, F, 3.4, 6.3, g + 0.05, g + 2.85, { back: paintMat('#e9ebec', 0.6, 0), frame: fr, set: 0.1, deep: T, trans: [g + 0.6, g + 2.25] });
  for (let y = g + 0.7; y < g + 2.2; y += 0.12) cb.box(paintMat('#cfd2d3', 0.6, 0), F, 3.45, 6.25, -T + 0.006, -T + 0.012, y, y + 0.015);
  cb.box(paintMat('#f6f6f4', 0.5, 0), F, 3.42, 6.28, -0.08, -0.07, g + 2.27, g + 2.83);
  cb.plane(pic(scrFascia(), 0.25), F, 4.85, -0.065, g + 2.55, 2.84, 0.54);
  cb.box(paintMat('#2b2b2b', 0.5, 0.3), F, 4.8, 4.95, 0.04, 0.3, g + 3.05, g + 3.2);         // lamp over the sign
  // door 7A: white aluminium door with a blind, a louvred panel with the number above
  shopGlass(cb, F, 6.75, 7.7, g + 0.05, g + 2.25, { back: paintMat('#e4e6e6', 0.6, 0), frame: paintMat('#eeeeec', 0.4, 0.3), set: 0.1, deep: T, ft: 0.07, trans: [g + 0.8] });
  cb.box(paintMat('#e9e9e7', 0.5, 0.2), F, 6.75, 7.7, -0.12, -0.06, g + 0.12, g + 0.8);
  for (let k = 0; k < 8; k++) cb.box(paintMat('#dcdcda', 0.5, 0.2), F, 6.78, 7.67, -0.1, -0.05, g + 2.3 + k * 0.065, g + 2.33 + k * 0.065);
  cb.plane(textTex(96, 64, (x) => { x.clearRect(0, 0, 96, 64); x.fillStyle = '#3a3a3a'; x.font = '700 40px Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('7A', 48, 34); }), F, 7.25, -0.045, g + 2.6, 0.22, 0.14, { transparent: true });
  cb.cyl(paintMat('#f0f0ee', 0.5, 0), F, 7.85, 0.09, 0.04, 0.04, g, g + TOP, 10);

  // upstairs: a rounded solid balcony at each end, the plain window between (cream panels over the heads)
  const roundBal = (sq: number, rd: number, y: number, Dp: number) => {
    const r = 0.62, dir = Math.sign(rd - sq), pts: [number, number][] = [[sq, 0], [sq, Dp]];
    const cs = rd - dir * r, co = Dp - r;
    for (let i = 0; i <= 8; i++) { const a = (Math.PI / 2) * (i / 8); pts.push([cs + dir * Math.sin(a) * r, co + Math.cos(a) * r]); }
    pts.push([rd, 0]);
    planBlock(cb, bal, F, pts, y - 0.22, y);
    const inner: [number, number][] = [[sq + dir * 0.02, 0.02], [sq + dir * 0.02, Dp - 0.1]];
    for (let i = 0; i <= 8; i++) { const a = (Math.PI / 2) * (i / 8); inner.push([cs + dir * Math.sin(a) * (r - 0.1), co + Math.cos(a) * (r - 0.1)]); }
    inner.push([rd - dir * 0.1, 0.02]);
    planBlock(cb, bal, F, pts, y, y + 1.05, [inner]);
    planBlock(cb, coping, F, pts.map(([a, b]) => [a, b + (b > 0.01 ? 0.015 : 0)] as [number, number]), y + 1.05, y + 1.09, [inner]);
    cb.solid(F, Math.min(sq, rd), Math.max(sq, rd), 0, Dp, y - 0.22, y + 1.05);
    // the small grilled light in the curve
    const a = Math.PI / 4, px = cs + dir * Math.sin(a) * r, po = co + Math.cos(a) * r;
    const Fc = Fr.out(F.W(px - dir * 0.2 * Math.cos(a), po + 0.2 * Math.sin(a)), F.W(px + dir * 0.2 * Math.cos(a), po - 0.2 * Math.sin(a)), F.W(cs, 0));
    cb.box(darkM(), Fc, 0.02, 0.38, 0.004, 0.012, y + 0.3, y + 0.85);
    cb.plane(new THREE.MeshStandardMaterial({ map: grilleTex(), transparent: true, alphaTest: 0.4, roughness: 0.5 }), Fc, 0.2, 0.02, y + 0.575, 0.36, 0.55);
  };
  for (let k = 1; k <= 3; k++) {
    const y = g + Y1 + (k - 1) * P1;
    roundBal(0, 3.1, y, 0.9); roundBal(L, 6.95, y, 0.9);
    upWin(cb, F, 1.6, y + 0.02, 1.1, 2.1, [0.9, 0.6, 1][k - 1], white, 0.05);
    cb.box(cream, F, 1.0, 2.2, 0, 0.02, y + 2.17, y + 2.6);
    upWin(cb, F, 4.65, y + 0.95, 1.5, 1.25, [0, 0.4, 0.8][k - 1], white, 0.05);
    cb.box(cream, F, 3.85, 5.45, 0, 0.02, y + 2.25, y + 2.65);
    cb.box(paintMat('#ecece8', 0.6, 0), F, 3.85, 5.45, 0, 0.1, y + 0.88, y + 0.95);           // sill
    upWin(cb, F, 8.0, y + 0.02, 1.0, 2.1, [0.5, 0.95, 0.7][k - 1], white, 0.05);
    cb.box(cream, F, 7.45, 8.55, 0, 0.02, y + 2.17, y + 2.6);
  }
}

// ======================================================================= 376977556 — yellow pilasters, bellied iron
function bellyRail(cb: CB, m: THREE.Material, F: Fr, s0: number, s1: number, y: number, Dp: number) {
  const h = 0.95, bulge = 0.2;
  const off = (t: number) => (t < 0.72 ? bulge * Math.sin((Math.PI * t) / 0.72) : 0);
  const bar = (pts: THREE.Vector3[], r = 0.009) => cb.b.add(m, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 10, r, 4));
  const at = (s: number, o: number, yy: number) => { const [x, z] = F.W(s, o); return new THREE.Vector3(x, yy, z); };
  const ts = [0, 0.15, 0.3, 0.45, 0.6, 0.72, 0.85, 1];
  const n = Math.round((s1 - s0) / 0.13);
  for (let i = 0; i <= n; i++) { const s = s0 + ((s1 - s0) * i) / n; bar(ts.map((t) => at(s, Dp + off(t), y + 0.04 + t * (h - 0.06)))); }
  for (const [se, dir] of [[s0, -1], [s1, 1]] as [number, number][]) for (let j = 1; j <= 4; j++) {
    const o = (Dp * j) / 5; bar(ts.map((t) => at(se + dir * off(t), o, y + 0.04 + t * (h - 0.06))));
  }
  // rails: bottom and belly rails follow the bulge, the handrail is straight
  for (const t of [0, 0.36, 0.72]) {
    const yy = y + 0.04 + t * (h - 0.06), b = off(t);
    bar([at(s0 - b, 0, yy), at(s0 - b, Dp + b, yy), at(s1 + b, Dp + b, yy), at(s1 + b, 0, yy)].flatMap((p, i, a) => (i === 0 ? [p] : [a[i - 1].clone().lerp(p, 0.5), p])), 0.012);
  }
  cb.box(m, F, s0 - 0.02, s1 + 0.02, Dp - 0.03, Dp + 0.03, y + h - 0.04, y + h);
  for (const se of [s0, s1]) cb.box(m, F, se - 0.03, se + 0.03, 0, Dp + 0.03, y + h - 0.04, y + h);
  // a band of scrolls just under the handrail
  for (let i = 0; i < n; i += 2) {
    const s = s0 + ((s1 - s0) * (i + 1)) / n, [x, z] = F.W(s, Dp);
    const t = new THREE.TorusGeometry(0.05, 0.007, 4, 10); const mm = new THREE.Matrix4().makeRotationY(F.rot).setPosition(x, y + h - 0.14, z);
    cb.b.add(m, t, mm);
  }
}
function buildYellow(cb: CB) {
  const RING: P[] = [[-316.9, 26.7], [-321.1, 9.2], [-308.6, 6.1], [-304.2, 23.7]];
  const ring = ccw(RING);
  const { F, L } = front([-304.2, 23.7], [-308.6, 6.1], ring);    // east front, s from the south (SCR's side)
  const g0 = cb.base(ring), g = Math.min(cb.ground(F.W(1, 0.6)), cb.ground(F.W(L / 2, 0.6)), cb.ground(F.W(L - 1, 0.6)));
  const T = 0.2, Y1 = 3.3, P1 = 2.9, EAVE = 12.0, GT = 3.0;
  const white = plasterMat('#f5f5f2'), yellow = paintMat('#f1cf62', 0.8, 0), mos = mosaicMat('#ecd0c0'), iron = paintMat('#22392f', 0.5, 0.5);
  cb.b.setUV(mos, 0.6);
  const skirt = paintMat('#efe5df', 0.4, 0.05);

  cb.mass(white, ccw([F.W(0, -T), F.W(L, -T), RING[1], RING[0]]), g0 - 0.5, g + GT);
  cb.mass(white, ring, g + GT, g + EAVE);
  cb.box(white, F, 0, L, -T, 0, g + GT - 0.3, g + GT);
  cb.box(yellow, F, 0, L, 0, 0.05, g + GT - 0.05, g + GT + 0.25);                              // the yellow band over the shops
  cb.box(paintMat('#f4f3ef', 0.7, 0), F, -0.05, L + 0.05, 0, 0.35, g + EAVE - 0.25, g + EAVE);   // eave
  rangeRoof(cb, F, L, 12.9, g + EAVE, 3.0, 0.4, '#b88a6c');

  // ground floor: mosaic piers on a pale stone skirting, the openings between
  type Op = [number, number, string];
  const ops: Op[] = [[1.8, 3.5, 'salon'], [4.1, 7.1, 'garage'], [7.7, 8.9, 'double'], [10.1, 10.8, 'stair'], [12.1, 15.1, 'garage'], [15.7, 17.4, 'salon']];
  let s = 0;
  for (const [a, b] of ops) { cb.box(mos, F, s, a, -T, 0.03, g + 0.35, g + GT - 0.3); cb.box(skirt, F, s, a, -T, 0.05, g0 - 0.3, g + 0.35); cb.box(mos, F, a, b, -T, 0.03, g + 2.62, g + GT - 0.3); s = b; }
  cb.box(mos, F, s, L, -T, 0.03, g + 0.35, g + GT - 0.3); cb.box(skirt, F, s, L, -T, 0.05, g0 - 0.3, g + 0.35);
  cb.solid(F, 0, L, -T, 0.05, g0 - 0.3, g + 0.4);
  const fr = paintMat('#f0f0ee', 0.4, 0.3), grn = paintMat('#2f5a46', 0.5, 0.3), frost = paintMat('#cfdcd8', 0.5, 0.1);
  for (const [a, b, k] of ops) {
    if (k === 'salon') {
      shopGlass(cb, F, a, b, g + 0.12, g + 2.62, { back: pic(blindsTex(), 0.1), frame: fr, set: 0.1, deep: T, trans: [g + 2.05] });
      for (let y = g + 2.1; y < g + 2.58; y += 0.06) cb.box(paintMat('#e8e8e4', 0.5, 0.1), F, a + 0.05, a + (b - a) * 0.5, -0.11, -0.07, y, y + 0.025);
    } else if (k === 'garage') {
      shopGlass(cb, F, a, b, g + 0.02, g + 2.62, { back: frost, frame: grn, set: 0.08, deep: T, ft: 0.06, mull: [(a + b) / 2], trans: [g + 2.1] });
      for (let y = g + 2.15; y < g + 2.58; y += 0.06) cb.box(paintMat('#e8e8e4', 0.5, 0.1), F, a + (b - a) * 0.4, a + (b - a) * 0.72, -0.09, -0.05, y, y + 0.025);
    } else if (k === 'double') {
      shopGlass(cb, F, a, b, g + 0.02, g + 2.62, { back: frost, frame: fr, set: 0.1, deep: T, ft: 0.07, mull: [(a + b) / 2], trans: [g + 2.1, g + 0.4] });
    } else {
      // the stair door, set back in its own little recess
      cb.box(mos, F, a - 0.05, a, -0.7, -T, g, g + 2.62); cb.box(mos, F, b, b + 0.05, -0.7, -T, g, g + 2.62);
      cb.box(white, F, a, b, -0.7, -T, g + 2.62, g + GT - 0.3);
      door(cb, F.sub(0, -0.7), (a + b) / 2, g + 0.03, b - a - 0.14, 2.2, { kind: 'glazed', leaf: '#f2f2ef', surround: fr, sw: 0.07, depth: 0.06, fanlight: 0.32 });
    }
  }

  // upstairs: yellow pilaster strips, balconies on yellow slabs with bellied iron railings, yellow panels over the doors
  for (const sp of [1.4, 7.4, 11.8, 17.8]) cb.box(yellow, F, sp - 0.1, sp + 0.1, 0, 0.04, g + GT + 0.25, g + EAVE - 0.25);
  type Bal = [number, number, number, number];   // balcony s0, s1, door centre, door width
  const bals: Bal[] = [[1.8, 3.6, 2.65, 1.25], [4.5, 7.1, 5.95, 1.5], [9.0, 10.9, 9.7, 0.85], [12.1, 14.7, 13.25, 1.5], [15.6, 17.4, 16.55, 1.25]];
  const fracs = [0.2, 0.9, 0.6, 1, 0.4, 0.75, 0.95, 0.5, 0.85, 0.3, 1, 0.7, 0.55, 0.9, 0.65];
  let fi = 0;
  for (let k = 1; k <= 3; k++) {
    const y = g + Y1 + (k - 1) * P1;
    for (const [a, b, c, w] of bals) {
      cb.box(yellow, F, a, b, 0, 0.62, y - 0.38, y); cb.solid(F, a, b, 0, 0.62, y - 0.38, y);
      cb.box(paintMat('#f6f6f2', 0.8, 0), F, a + 0.02, b - 0.02, 0, 0.6, y - 0.4, y - 0.38);
      bellyRail(cb, iron, F, a + 0.04, b - 0.04, y, 0.58);
      upWin(cb, F, c, y + 0.02, w, 2.12, fracs[fi++ % 15], paintMat('#f4f4f1', 0.7, 0), 0.04);
      if (y + 2.18 < g + EAVE - 0.6) cb.box(yellow, F, c - w / 2 - 0.12, c + w / 2 + 0.12, 0, 0.02, y + 2.18, Math.min(y + P1 - 0.38, g + EAVE - 0.3));
    }
    for (const sw of [8.02, 11.35]) upWin(cb, F, sw, y + 1.15, 0.5, 0.75, 0, paintMat('#f4f4f1', 0.7, 0), 0.06, 1, paintMat('#2f5a46', 0.5, 0.2));
  }
}

// ======================================================================= 376977560 — the cream bay balconies
function buildBays(cb: CB) {
  const RING: P[] = [[-322.2, 28.5], [-321.0, 33.2], [-318.5, 32.5], [-317.5, 36.4], [-329.9, 39.7], [-332.2, 31.0]];
  const ring = ccw(RING);
  const { F, L } = front([-332.2, 31.0], [-329.9, 39.7], ring);   // west front, s from the north end
  const g0 = cb.base(ring), g = Math.min(cb.ground(F.W(0.5, 0.6)), cb.ground(F.W(L / 2, 0.6)), cb.ground(F.W(L - 0.5, 0.6)));
  const T = 0.18, Y1 = 3.3, P1 = 2.85, TOP = 11.85, GT = 2.75;
  const white = plasterMat('#f6f6f3'), cream = plasterMat('#f7eac6'), mar = greyMarble();
  cb.b.setUV(mar, 1.2);
  const coping = paintMat('#f3f3f0', 0.7, 0);

  cb.mass(white, ccw([F.W(0, -T), F.W(L, -T), RING[3], RING[2], RING[1], RING[0]]), g0 - 0.5, g + Y1);
  cb.mass(white, ring, g + Y1, g + TOP);
  cb.box(white, F, 0, L, -T, 0, g + GT, g + Y1);
  cb.box(coping, F, -0.02, L + 0.02, -0.25, 0.06, g + TOP, g + TOP + 0.3);
  cb.mass(paintMat('#b9b2a8', 0.95, 0), ring, g + TOP - 0.02, g + TOP + 0.01, false);
  { const r: P[] = [[-324.2, 29.1], [-321.6, 29.8], [-322.4, 33.0], [-325.0, 32.3]]; cb.mass(white, ccw(r), g + TOP - 0.1, g + 14.8); }

  // ground floor: marble piers between the openings (north -> south)
  const ops: [number, number][] = [[0.25, 1.05], [1.3, 1.75], [2.1, 4.95], [5.4, 8.2]];
  let s = 0;
  for (const [a, b] of ops) { cb.box(mar, F, s, a, -T, 0.04, g0 - 0.3, g + GT); cb.box(mar, F, a, b, -T, 0.04, g + 2.62, g + GT); s = b; }
  cb.box(mar, F, s, 8.6, -T, 0.04, g0 - 0.3, g + GT);
  cb.box(paintMat('#dad3c4', 0.6, 0), F, 8.6, L, -T, 0.03, g0 - 0.3, g + 0.55);              // stone base of the white end strip
  cb.box(white, F, 8.6, L, -T, 0, g + 0.55, g + GT);
  cb.solid(F, 0, L, -T, 0.04, g0 - 0.3, g + 0.4);
  const alu = paintMat('#c9cbca', 0.4, 0.5), frost = paintMat('#c3c9c8', 0.4, 0.2);
  // the ornamental door (dark, a scroll grille over its glass) and the narrow louvred door
  door(cb, F.sub(0, -T), 0.65, g + 0.02, 0.62, 2.25, { kind: 'glazed', leaf: '#2c302d', surround: paintMat('#f0f0ed', 0.5, 0.1), sw: 0.06, depth: 0.08, fanlight: 0.3 });
  for (let y = g + 0.15; y < g + 2.5; y += 0.07) cb.box(paintMat('#ecebe7', 0.5, 0.1), F, 1.32, 1.73, -0.12, -0.08, y, y + 0.03);
  cb.box(darkM(), F, 1.3, 1.75, -T, -T + 0.005, g, g + 2.62);
  // the shop window: three transom lights, the big pane, an aluminium kick panel
  shopGlass(cb, F, 2.1, 4.95, g + 0.03, g + 2.62, { back: paintMat('#aeb5b4', 0.5, 0.1), frame: alu, set: 0.1, deep: T, ft: 0.06, trans: [g + 2.05, g + 0.75] });
  for (const m of [3.05, 4.0]) cb.box(alu, F, m - 0.03, m + 0.03, -0.14, -0.08, g + 2.05, g + 2.62);
  cb.box(alu, F, 2.12, 4.93, -0.12, -0.08, g + 0.05, g + 0.75);
  for (const y of [g + 1.15, g + 1.55]) cb.box(alu, F, 2.12, 4.93, -0.12, -0.09, y, y + 0.025);
  // the three-leaf glazed door
  shopGlass(cb, F, 5.4, 8.2, g + 0.03, g + 2.62, { back: frost, frame: alu, set: 0.1, deep: T, ft: 0.07, mull: [6.33, 7.27], trans: [g + 2.05, g + 0.75] });
  cb.box(alu, F, 5.42, 8.18, -0.12, -0.08, g + 0.05, g + 0.75);
  for (const h of [6.2, 7.4]) cb.box(paintMat('#2b2b2b', 0.4, 0.5), F, h - 0.02, h + 0.02, -0.08, -0.03, g + 1.0, g + 1.25);

  // upstairs: two cream bays with chamfered ends and grilled side lights per floor, windows, cream panels
  const grille = new THREE.MeshStandardMaterial({ map: grilleTex(), transparent: true, alphaTest: 0.4, roughness: 0.5 });
  const bay = (s0: number, s1: number, Dp: number, c: number, y: number, frontGrille: number | null) => {
    const out: [number, number][] = [[s0, 0], [s0 + c, Dp], [s1 - c, Dp], [s1, 0]];
    const inn: [number, number][] = [[s0 + 0.12, 0.02], [s0 + c + 0.05, Dp - 0.1], [s1 - c - 0.05, Dp - 0.1], [s1 - 0.12, 0.02]];
    planBlock(cb, white, F, out, y - 0.3, y - 0.18);
    planBlock(cb, cream, F, out, y - 0.18, y);
    planBlock(cb, cream, F, out, y, y + 1.0, [inn]);
    planBlock(cb, coping, F, out.map(([a, b]) => [a, b > 0 ? b + 0.02 : b] as [number, number]), y + 1.0, y + 1.05, [inn]);
    cb.solid(F, s0, s1, 0, Dp, y - 0.3, y + 1.0);
    for (const [a, b] of [[out[0], out[1]], [out[2], out[3]]]) {
      const Fc = Fr.out(F.W(a[0], a[1] + 0.005), F.W(b[0], b[1] + 0.005), F.W((s0 + s1) / 2, 0));
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      cb.box(darkM(), Fc, l / 2 - 0.17, l / 2 + 0.17, 0, 0.012, y + 0.3, y + 0.8);
      cb.plane(grille, Fc, l / 2, 0.02, y + 0.55, 0.32, 0.48);
    }
    if (frontGrille != null) { cb.box(darkM(), F, frontGrille - 0.25, frontGrille + 0.25, Dp, Dp + 0.012, y + 0.3, y + 0.8); cb.plane(grille, F, frontGrille, Dp + 0.02, y + 0.55, 0.46, 0.48); }
  };
  for (let k = 1; k <= 3; k++) {
    const y = g + Y1 + (k - 1) * P1;
    bay(0.15, 2.1, 0.6, 0.4, y, null);
    bay(5.35, 8.75, 0.78, 0.5, y, 8.0);
    upWin(cb, F, 1.1, y + 1.0, 0.85, 1.25, [0.3, 0.8, 0.5][k - 1], paintMat('#f3f3f0', 0.6, 0), 0.04);
    upWin(cb, F, 3.9, y + 0.95, 1.4, 1.3, [0, 0.35, 0.9][k - 1], paintMat('#f3f3f0', 0.6, 0), 0.06, 2, paintMat('#d4d6d5', 0.4, 0.4));
    upWin(cb, F, 7.05, y + 1.0, 1.3, 1.3, [0.95, 0.7, 0.4][k - 1], paintMat('#f3f3f0', 0.6, 0), 0.04, 2, paintMat('#bfc3c3', 0.4, 0.4));
    if (k < 3) { cb.box(cream, F, 0.6, 1.6, 0, 0.02, y + 2.3, y + P1 - 0.3); cb.box(cream, F, 6.3, 7.8, 0, 0.02, y + 2.35, y + P1 - 0.3); }
  }
}

// ======================================================================= 1537677038 — the car-park block
function buildCarPark(cb: CB) {
  const RING: P[] = [[-304.2, 158.9], [-313.2, 172.9], [-321.0, 167.8], [-311.9, 153.9]];
  const ring = ccw(RING);
  const { F, L } = front([-313.2, 172.9], [-304.2, 158.9], ring);   // east front, s from the south corner
  const g0 = cb.base(ring), g = Math.min(cb.ground(F.W(1, 0.6)), cb.ground(F.W(L / 2, 0.6)), cb.ground(F.W(L - 1, 0.6)));
  const Y1 = 3.45, P1 = 2.65, EAVE = 14.05, DEP = 9.3;
  const white = plasterMat('#f6f6f3'), beige = paintMat('#ead7aa', 0.75, 0), yel = paintMat('#eedba8', 0.8, 0);
  const rail = paintMat('#26493c', 0.5, 0.45), soffit = paintMat('#47534c', 0.8, 0), frameG = paintMat('#2f5e48', 0.45, 0.3);
  const yF = (k: number) => g + Y1 + (k - 1) * P1;

  cb.mass(white, ring, g0 - 0.5, g + EAVE);
  cb.box(paintMat('#9c9c98', 0.8, 0), F, -0.02, L + 0.02, 0, 0.03, g0 - 0.3, g + 0.25);           // grey plinth
  rangeRoof(cb, F, L, DEP, g + EAVE, 2.5, 0.35, '#bb8a69');

  // ground floor: four stone-framed windows with shutters down, the meter niche, two downpipes
  for (const [c, f] of [[1.8, 1], [5.05, 0.8], [10.65, 1], [13.9, 0.85]] as [number, number][]) upWin(cb, F, c, g + 1.55, 1.15, 1.05, f, beige, 0.15);
  cb.box(beige, F, 6.95, 8.65, 0, 0.05, g + 0.3, g + 1.5);
  cb.box(darkM(), F, 7.1, 8.5, 0.05, 0.055, g + 0.4, g + 1.4);
  for (let x = 7.15; x < 8.5; x += 0.09) cb.box(frameG, F, x, x + 0.025, 0.055, 0.07, g + 0.4, g + 1.4);
  for (const sp of [6.0, 9.7]) cb.cyl(paintMat('#f0f0ed', 0.5, 0), F, sp, 0.07, 0.04, 0.04, g, g + Y1 - 0.45, 10);

  // the two pale-yellow pilaster strips up the middle (stepped feet over the 1st-floor band)
  for (const [a, b] of [[6.84, 7.23], [8.32, 8.71]]) {
    cb.box(yel, F, a, b, 0, 0.05, g + Y1 + 0.55, g + EAVE - 0.2);
    cb.box(yel, F, a - 0.06, b + 0.06, 0, 0.06, g + Y1 + 0.25, g + Y1 + 0.55);
    cb.box(yel, F, a - 0.12, b + 0.12, 0, 0.07, g + Y1 - 0.05, g + Y1 + 0.25);
  }
  // balconies: a tall white fascia on each slab, a dark soffit, an X railing on top; the 1st-floor south one glazed in
  const halves: [number, number][] = [[-0.4, 5.87], [9.74, L + 0.25]];
  const Dp = 1.2;
  for (let k = 1; k <= 4; k++) {
    const y = yF(k);
    for (const [a, b] of halves) {
      cb.box(white, F, a, b, 0, Dp, y - 0.3, y + 0.25); cb.solid(F, a, b, 0, Dp, y - 0.3, y + 0.25);
      cb.box(k === 1 ? paintMat('#ecece8', 0.8, 0) : soffit, F, a + 0.01, b - 0.01, 0.01, Dp - 0.01, y - 0.31, y - 0.3);
      if (a < 0) cb.box(white, F, a, 0, -0.01, 0, y - 0.3, y + 0.25);
      xRail(cb, rail, F, a + 0.04, b - 0.04, Dp - 0.05, y + 0.25, 0.58, 0.62, 1, 0.014);
      for (const se of [a + 0.04, b - 0.04]) xRail(cb, rail, F.sub(se, 0, 1), 0.05, Dp - 0.05, 0, y + 0.25, 0.58, 0.55, 1, 0.014);
    }
    // the middle strip: a shallow band at each floor
    cb.box(white, F, 5.87, 9.74, 0, 0.14, y - 0.3, y + 0.05);
    // windows (French windows with beige surrounds and shutters)
    for (const [c, w, f] of [[2.05, 1.05, 0.55], [5.1, 1.05, 0.85], [10.4, 1.1, 0.7], [13.35, 1.1, 0.9]] as [number, number, number][]) upWin(cb, F, c, y + 0.05, w, 2.1, Math.min(1, f + 0.08 * k) % 1.01, beige, 0.13);
  }
  // the eave slab over the top-floor balconies
  for (const [a, b] of halves) { cb.box(white, F, a, b, 0, Dp, g + EAVE - 0.3, g + EAVE); cb.box(soffit, F, a + 0.01, b - 0.01, 0.01, Dp - 0.01, g + EAVE - 0.31, g + EAVE - 0.3); }
  // the glazed-in 1st-floor balcony (south half): green aluminium frames from the railing to the slab above
  {
    const y = yF(1), y0 = y + 0.83, y1 = yF(2) - 0.31, a = -0.36, b = 5.83, o = Dp - 0.08;
    cb.box(glassMat('#56707a'), F, a, b, o - 0.01, o, y0, y1);
    const n = 7;
    for (let i = 0; i <= n; i++) { const sx = a + ((b - a) * i) / n; cb.box(frameG, F, sx - 0.035, sx + 0.035, o - 0.04, o + 0.02, y0, y1); }
    for (const yy of [y0, y + 2.25, y1 - 0.05]) cb.box(frameG, F, a, b, o - 0.04, o + 0.02, yy, yy + 0.05);
    const Fs = F.sub(a, 0, 1);
    cb.box(glassMat('#56707a'), Fs, 0, o, 0, 0.01, y0, y1);
    for (const sx of [0.05, o / 2, o - 0.05]) cb.box(frameG, Fs, sx - 0.03, sx + 0.03, -0.02, 0.03, y0, y1);
  }
}

// ======================================================================= the module
function build(cb: CB) {
  buildNice(cb);
  buildSCR(cb);
  buildYellow(cb);
  buildBays(cb);
  buildCarPark(cb);
}

const mod: RefModule = {
  name: 'teofilo-nice-blocks',
  ids: [1537677051, 376977555, 376977556, 376977560, 1537677038],
  build,
};
export default mod;
