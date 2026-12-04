// Av. Ministro Duarte Pacheco, the arcaded block south of the A Económica/MEO corner ("Papelarte", OSM 374059538).
// From Diogo's Street View photos (2023-08, 2024-09, 2026-05) and Look Around (2019-04), on the 2024 LiDAR wall
// lines: the OSM outline sits ~1.8 m east / 1 m south of the real walls and is too short, so the front here
// continues the MEO block's west front straight on from its south corner, and the north wall IS MEO's south party
// wall (SW -> E3), so the two meet with no slot.
//  - Ground floor: an arcade of six segmental arches on square white piers (beige stone bases), each arch edged with
//    an ochre band that runs flat across the pier tops. Behind it, the shops: a beauty shop behind a white lattice
//    grille (red fascia), a clothes shop, a second clothes window (Papelarte's old unit), the open passage to the
//    stairs (blue-and-white tiled dado, "LOTE 1"), and the optician (dark fascia) over two bays.
//  - Above: white render, French windows with white roller shutters in flat ochre surrounds, wrought-iron balconies
//    on ochre slabs. The front steps: the two bays next to MEO (A) and the two at the south end (C) are one storey
//    over the arcade with an ochre-framed parapet panel, the 2nd floor set back ~1.6 m behind it; the two middle
//    bays (B) carry the 2nd floor on the front line. A top floor set back ~3.4 m, a stair/plant house over it.
import * as THREE from 'three';
import { CB, Fr, type P, ccw, front, glassMat, paintMat, plasterMat, textTex, door, hipRoof, tileMat } from './kit';
import type { RefModule } from './index';

// ---------------------------------------------------------------- shared helpers
type Arch = [number, number];

/** Segmental arch: points from (a, ys) over the crown at yc to (b, ys), radius grown by `grow`. */
function archPts(a: number, b: number, ys: number, yc: number, grow = 0, n = 14): [number, number][] {
  const c = (b - a) / 2, r = yc - ys, R = (c * c + r * r) / (2 * r), m = (a + b) / 2, cy = yc - R;
  const Rg = R + grow;
  const ta = Math.atan2(ys - cy, a - m), tb = Math.atan2(ys - cy, b - m);
  const out: [number, number][] = [];
  for (let i = 0; i <= n; i++) { const t = ta + ((tb - ta) * i) / n; out.push([m + Rg * Math.cos(t), cy + Rg * Math.sin(t)]); }
  return out;
}
/** Where the arch's grown circle crosses the line y = yl: [left x, right x, angle left, angle right]. */
function archCross(a: number, b: number, ys: number, yc: number, grow: number, yl: number) {
  const c = (b - a) / 2, r = yc - ys, R = (c * c + r * r) / (2 * r), m = (a + b) / 2, cy = yc - R, Rg = R + grow;
  const dy = yl - cy, dx = Math.sqrt(Math.max(0, Rg * Rg - dy * dy));
  return { m, cy, Rg, xl: m - dx, xr: m + dx, tl: Math.atan2(dy, -dx), tr: Math.atan2(dy, dx) };
}

/** The arcade's front wall (local s/y, extruded `depth` into the building): piers and spandrels in one piece. */
function arcadeWall(L: number, yb: number, yt: number, arches: Arch[], ys: number, yc: number, depth: number): THREE.BufferGeometry {
  const sh = new THREE.Shape();
  sh.moveTo(0, yb);
  for (const [a, b] of arches) {
    sh.lineTo(a, yb); sh.lineTo(a, ys);
    for (const [x, y] of archPts(a, b, ys, yc).slice(1, -1)) sh.lineTo(x, y);
    sh.lineTo(b, ys); sh.lineTo(b, yb);
  }
  sh.lineTo(L, yb); sh.lineTo(L, yt); sh.lineTo(0, yt); sh.closePath();
  const g = new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: false, curveSegments: 4 });
  g.translate(0, 0, -depth);
  return g;
}
/** The ochre band: follows each arch's intrados, runs flat across the pier tops, bw wide. */
function archBand(s0: number, s1: number, arches: Arch[], ys: number, yc: number, bw: number, proud: number): THREE.BufferGeometry {
  const sh = new THREE.Shape();
  sh.moveTo(s0, ys);
  for (const [a, b] of arches) { sh.lineTo(a, ys); for (const [x, y] of archPts(a, b, ys, yc).slice(1, -1)) sh.lineTo(x, y); sh.lineTo(b, ys); }
  sh.lineTo(s1, ys); sh.lineTo(s1, ys + bw);
  for (const [a, b] of [...arches].reverse()) {
    const k = archCross(a, b, ys, yc, bw, ys + bw);
    sh.lineTo(k.xr, ys + bw);
    for (let i = 1; i < 14; i++) { const t = k.tr + ((k.tl - k.tr) * i) / 14; sh.lineTo(k.m + k.Rg * Math.cos(t), k.cy + k.Rg * Math.sin(t)); }
    sh.lineTo(k.xl, ys + bw);
  }
  sh.lineTo(s0, ys + bw); sh.closePath();
  return new THREE.ExtrudeGeometry(sh, { depth: proud, bevelEnabled: false, curveSegments: 4 });
}

let fanM: THREE.Material | null = null;
/** A split air-con unit on the wall: white case, the round fan grille, two brackets. y = bottom. */
function aircon(cb: CB, F: Fr, s: number, o: number, y: number, w = 0.8, h = 0.55) {
  const caseM = paintMat('#f1f1ee', 0.5, 0.1);
  cb.box(caseM, F, s - w / 2, s + w / 2, o, o + 0.28, y, y + h);
  fanM ??= new THREE.MeshStandardMaterial({
    map: textTex(128, 128, (x) => {
      x.fillStyle = '#e9e9e6'; x.fillRect(0, 0, 128, 128);
      x.fillStyle = '#3a3c3d'; x.beginPath(); x.arc(64, 64, 56, 0, Math.PI * 2); x.fill();
      x.strokeStyle = '#9a9c9b'; x.lineWidth = 3; for (let r = 12; r < 56; r += 8) { x.beginPath(); x.arc(64, 64, r, 0, Math.PI * 2); x.stroke(); }
      x.fillStyle = '#cfd0ce'; x.beginPath(); x.arc(64, 64, 9, 0, Math.PI * 2); x.fill();
    }), roughness: 0.6,
  });
  cb.plane(fanM, F, s - w * 0.12, o + 0.285, y + h / 2, h * 0.85, h * 0.85);
  const br = paintMat('#8d8f8e', 0.5, 0.5);
  for (const e of [-1, 1]) cb.box(br, F, s + e * w * 0.35 - 0.02, s + e * w * 0.35 + 0.02, o - 0.01, o + 0.32, y - 0.04, y);
}

// ---------------------------------------------------------------- textures
function lattice(): THREE.CanvasTexture {
  return textTex(512, 512, (x) => {
    x.fillStyle = '#6b665d'; x.fillRect(0, 0, 512, 512);
    x.fillStyle = 'rgba(190,175,160,0.3)'; for (let i = 0; i < 8; i++) x.fillRect(20 + i * 62, 60, 30, 380);
    x.fillStyle = 'rgba(200,80,90,0.35)'; x.fillRect(40, 380, 90, 60); x.fillRect(380, 360, 80, 70);
    x.strokeStyle = '#efefeb'; x.lineWidth = 5;
    for (let j = 0; j < 14; j++) for (let i = 0; i < 12; i++) { x.beginPath(); x.ellipse(i * 44 + (j % 2) * 22, j * 38, 18, 15, 0, 0, Math.PI * 2); x.stroke(); }
  });
}
let railM: THREE.Material | null = null;
/** The wrought-iron balcony front of the photos: rails, close verticals, a row of small C-scrolls under the top rail
 *  and a row of big S-scrolls along the foot (transparent between). */
function railTex(): THREE.Material {
  if (railM) return railM;
  const t = textTex(512, 256, (x) => {
    x.clearRect(0, 0, 512, 256); x.strokeStyle = '#1c1e1f'; x.fillStyle = '#1c1e1f'; x.lineCap = 'round';
    x.fillRect(0, 0, 512, 12); x.fillRect(0, 244, 512, 12); x.fillRect(0, 58, 512, 5); x.fillRect(0, 168, 512, 5);
    x.fillRect(0, 0, 10, 256); x.fillRect(502, 0, 10, 256);
    x.lineWidth = 4; for (let k = 32; k < 512; k += 32) { x.beginPath(); x.moveTo(k, 60); x.lineTo(k, 170); x.stroke(); }
    const spiral = (cx: number, cy: number, r: number, dir: number, rot: number) => { x.beginPath(); for (let a = 0; a < Math.PI * 2.6; a += 0.12) { const rr = r * (1 - a / (Math.PI * 3)); const px = cx + dir * rr * Math.cos(a + rot), py = cy + rr * Math.sin(a + rot); if (a === 0) x.moveTo(px, py); else x.lineTo(px, py); } x.stroke(); };
    x.lineWidth = 4;
    for (let k = 0; k < 16; k++) { const cx = 16 + k * 32; spiral(cx - 7, 34, 13, 1, Math.PI); spiral(cx + 7, 34, 13, -1, Math.PI); }
    x.lineWidth = 5;
    for (let k = 0; k < 8; k++) { const cx = 32 + k * 64; spiral(cx - 15, 200, 26, 1, -Math.PI / 2); spiral(cx + 15, 214, 22, -1, Math.PI / 2); }
  });
  railM = new THREE.MeshStandardMaterial({ map: t, transparent: true, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.5, metalness: 0.5 });
  return railM;
}
/** Iron balcony on a slab (slab top at y): the scroll front and sides, the slab in `slab`. */
function scrollBalcony(cb: CB, F: Fr, s: number, y: number, w: number, d: number, slab: THREE.Material) {
  const iron = paintMat('#1d1f21', 0.5, 0.55), m = railTex(), h = 0.95;
  cb.box(slab, F, s - w / 2, s + w / 2, 0, d, y - 0.1, y);
  cb.solid(F, s - w / 2, s + w / 2, 0, d, y - 0.1, y + h);
  cb.box(iron, F, s - w / 2, s + w / 2, d - 0.06, d - 0.02, y + h - 0.04, y + h);
  cb.plane(m, F, s, d - 0.05, y + h / 2, w - 0.06, h);
  for (const e of [-1, 1]) {
    cb.plane(m, F.sub(s + e * (w / 2 - 0.04), d / 2, e > 0 ? 3 : 1), 0, 0, y + h / 2, d - 0.08, h);
    cb.box(iron, F, s + e * (w / 2 - 0.04) - 0.02, s + e * (w / 2 - 0.04) + 0.02, 0, d - 0.03, y + h - 0.04, y + h);
  }
}
function clothesTex(seed: number, green = false): THREE.CanvasTexture {
  return textTex(512, 256, (x) => {
    let s = seed; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    const g = x.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, '#c9c3b8'); g.addColorStop(1, '#8e877c');
    x.fillStyle = g; x.fillRect(0, 0, 512, 256);
    x.fillStyle = '#6d665d'; x.fillRect(0, 214, 512, 42);
    x.fillStyle = '#4b4741'; x.fillRect(0, 60, 512, 4);
    for (let i = 0; i < 22; i++) {          // garments on the rail
      const X = 6 + i * 23 + r() * 6, c = ['#e8e4dc', '#c33a3a', '#2f3a55', '#e7d84a', '#6f8f6a', '#d9b6c4', '#1e1f22', '#e3a64b'][Math.floor(r() * 8)];
      x.fillStyle = c; x.fillRect(X, 64, 18, 70 + r() * 50);
    }
    for (const X of [110, 300, 420]) {      // mannequins
      x.fillStyle = '#ddd6ca'; x.beginPath(); x.arc(X, 70, 12, 0, Math.PI * 2); x.fill();
      x.fillStyle = ['#e7d84a', '#c33a3a', '#f1efe9'][Math.floor(r() * 3)]; x.fillRect(X - 22, 84, 44, 90);
      x.fillStyle = '#3a3a3c'; x.fillRect(X - 14, 174, 10, 40); x.fillRect(X + 4, 174, 10, 40);
    }
    if (green) { x.fillStyle = '#6fa36a'; x.fillRect(0, 196, 512, 18); }
    for (let k = 0; k < 5; k++) { x.fillStyle = 'rgba(255,255,255,0.09)'; x.fillRect(r() * 480, 0, 30 + r() * 40, 256); }
  });
}
function opticTex(): THREE.CanvasTexture {
  return textTex(512, 256, (x) => {
    x.fillStyle = '#e8e6e0'; x.fillRect(0, 0, 512, 256);
    for (let col = 0; col < 8; col++) for (let row = 0; row < 7; row++) {
      const X = 10 + col * 62, Y = 18 + row * 32;
      x.fillStyle = '#ffffff'; x.fillRect(X, Y, 54, 26);
      x.strokeStyle = ['#2b2b2e', '#7a3b2a', '#26476b', '#3a3a3a'][(col + row) % 4]; x.lineWidth = 3;
      x.beginPath(); x.ellipse(X + 15, Y + 13, 10, 7, 0, 0, Math.PI * 2); x.stroke(); x.beginPath(); x.ellipse(X + 39, Y + 13, 10, 7, 0, 0, Math.PI * 2); x.stroke();
      x.beginPath(); x.moveTo(X + 25, Y + 12); x.lineTo(X + 29, Y + 12); x.stroke();
    }
    x.fillStyle = '#b9b2a6'; x.fillRect(0, 236, 512, 20);
    x.fillStyle = 'rgba(40,60,90,0.6)'; x.fillRect(200, 60, 90, 120);
  });
}
function fascia(text: string, bg: string, fg: string, px: number, extra?: (x: CanvasRenderingContext2D) => void): THREE.CanvasTexture {
  return textTex(1024, 128, (x) => {
    x.fillStyle = bg; x.fillRect(0, 0, 1024, 128);
    x.fillStyle = fg; x.font = `600 ${px}px "Bahnschrift", Arial, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillText(text, 512, 68);
    extra?.(x);
  });
}
function tilesTex(): THREE.CanvasTexture {
  return textTex(256, 256, (x) => {
    x.fillStyle = '#f3f1ea'; x.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
      const X = i * 64 + 32, Y = j * 64 + 32;
      x.fillStyle = (i + j) % 2 ? '#2c4f8f' : '#a8341f';
      x.beginPath(); x.moveTo(X, Y - 26); x.lineTo(X + 26, Y); x.lineTo(X, Y + 26); x.lineTo(X - 26, Y); x.closePath(); x.fill();
    }
    x.strokeStyle = 'rgba(120,120,120,0.5)'; x.lineWidth = 2; for (let k = 0; k <= 256; k += 64) { x.beginPath(); x.moveTo(k, 0); x.lineTo(k, 256); x.stroke(); x.beginPath(); x.moveTo(0, k); x.lineTo(256, k); x.stroke(); }
  });
}
const pic = (t: THREE.Texture, glow = 0.12) => new THREE.MeshStandardMaterial({ map: t, roughness: 0.85, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: glow });
let clearM: THREE.Material | null = null;
const clearGlass = () => clearM ??= new THREE.MeshStandardMaterial({ color: '#b9c8cf', transparent: true, opacity: 0.25, roughness: 0.05, metalness: 0.5, depthWrite: false });

/** Offset a ring inward by d (mitred). */
function insetRing(r: P[], d: number): P[] {
  let a = 0; for (let i = 0; i < r.length; i++) { const j = (i + 1) % r.length; a += r[i][0] * r[j][1] - r[j][0] * r[i][1]; }
  const sg = Math.sign(a), n = r.length, out: P[] = [];
  const line = (i: number) => { const p = r[i], q = r[(i + 1) % n], L = Math.hypot(q[0] - p[0], q[1] - p[1]); const dx = (q[0] - p[0]) / L, dz = (q[1] - p[1]) / L; const nx = -dz * sg, nz = dx * sg; return { p: [p[0] + nx * d, p[1] + nz * d] as P, dx, dz }; };
  for (let i = 0; i < n; i++) {
    const A = line((i - 1 + n) % n), B = line(i), den = A.dx * B.dz - A.dz * B.dx;
    if (Math.abs(den) < 1e-6) { out.push(B.p); continue; }
    const t = ((B.p[0] - A.p[0]) * B.dz - (B.p[1] - A.p[1]) * B.dx) / den;
    out.push([A.p[0] + A.dx * t, A.p[1] + A.dz * t]);
  }
  return out;
}

// ================================================================ 374059538: the arcaded block ("Papelarte")
// MEO's south-west corner (its builder's LiDAR line) and the direction of that west front, carried on south.
const PSW: P = [-258.07, 69.3];
const PU: P = [0.25397, 0.96729];
const PL = 18.75;        // to the pier between the 2nd and 3rd optician bays (the lot line; the next bays are 374059526)
const PDEPTH = 14.5;     // the 14 m roof ends ~14.5 m behind the front (LiDAR)

function buildPapelarte(cb: CB) {
  const E: P = [PSW[0] + PU[0] * PL, PSW[1] + PU[1] * PL];
  const NE: P = [PSW[0] + PU[1] * PDEPTH, PSW[1] - PU[0] * PDEPTH];
  const SE: P = [E[0] + PU[1] * PDEPTH, E[1] - PU[0] * PDEPTH];
  const ring = ccw([PSW, E, SE, NE]);
  const { F, L } = front(PSW, E, ring);                 // s from MEO's corner southward, o out west to the avenue
  const F0 = Math.max(cb.ground(F.W(0.5, 0.5)), cb.ground(F.W(L / 2, 0.5)), cb.ground(F.W(L - 0.5, 0.5)));
  const g0 = cb.base(ring);
  const at = (o: number): P[] => ccw([F.W(0, o), F.W(L, o), SE, NE]);

  const white = plasterMat('#fdfcf9'), soffit = plasterMat('#efeee9');
  const ochre = paintMat('#efbf78', 0.8, 0), stone = paintMat('#e6d8bd', 0.45, 0.05);
  const frameW = paintMat('#f4f4f1', 0.5, 0.1), roller = paintMat('#efefeb', 0.6, 0.1), boxW = paintMat('#f6f6f3', 0.6, 0.05);
  const glass = glassMat('#2a3238'), alu = paintMat('#c3c6c5', 0.35, 0.55), dark = paintMat('#1c1d1e', 0.9, 0);
  const pipeM = paintMat('#efefec', 0.5, 0);

  // ---- levels (above the floor line F0)
  const YS = 2.1, YC = 2.85, BW = 0.2;          // arch springing, crown, ochre band
  const Y1 = 3.45, Y2 = 6.5, Y3 = 9.55, YR = 13.5;  // floors and the top roof
  const GAL = 1.9, WALL = 0.45;                 // arcade depth to the shop fronts, front wall thickness
  const SB2 = -1.6, SB3 = -3.4;                 // set-backs of the 2nd floor (bays A, C) and of the top floor
  const A0 = 0, A1 = 6.2, B1 = 12.3;            // sections: A = MEO .. A1, B = A1 .. B1, C = B1 .. L
  const arches: Arch[] = [[0.5, 3.2], [3.7, 5.95], [6.45, 8.9], [9.4, 12.05], [12.55, 15.25], [15.75, 18.5]];
  const bays = arches.map(([a, b]) => (a + b) / 2);
  const PASS: Arch = arches[3];                  // the open passage to the stairs
  const PASS_D = 6.5;

  // ---- masses: ground floor behind the gallery (with the passage cut in), the floors above on their set-backs
  const core: P[] = ccw([F.W(0, -GAL), F.W(PASS[0], -GAL), F.W(PASS[0], -PASS_D), F.W(PASS[1], -PASS_D), F.W(PASS[1], -GAL), F.W(L, -GAL), SE, NE]);
  cb.mass(white, core, g0 - 0.5, F0 + Y1);
  cb.mass(white, at(0), F0 + Y1, F0 + Y2);
  cb.mass(white, at(SB2), F0 + Y2, F0 + Y3);
  cb.mass(white, at(SB3), F0 + Y3, F0 + YR);
  cb.mass(paintMat('#a98a76', 0.95, 0), insetRing(at(SB3), 0.2), F0 + YR, F0 + YR + 0.02, false);   // roof terrace tiles
  cb.box(white, F, A1, B1, SB2, 0, F0 + Y2, F0 + Y3);                                                 // B: 2nd floor on the front line
  cb.box(white, F, 7.6, 13.6, -7.6, -5.0, F0 + YR, F0 + 16.9);                                       // stair / lift house
  cb.box(boxW, F, 7.55, 13.65, -7.65, -4.95, F0 + 16.9, F0 + 17.0);

  // ---- the arcade
  cb.geo(white, arcadeWall(L, -0.6 + (g0 - F0), Y1, arches, YS, YC, WALL), F, 0, 0, F0);
  cb.geo(ochre, archBand(0, L, arches, YS, YC, BW, 0.025), F, 0, 0, F0);
  cb.box(soffit, F, 0, L, -GAL, -WALL + 0.01, F0 + 3.15, F0 + Y1);                                   // gallery ceiling
  cb.box(paintMat('#d8d1c3', 0.85, 0), F, 0, L, -PASS_D, 0.02, F0 - 0.3, F0 + 0.02);                 // gallery floor
  for (let i = 0; i <= arches.length; i++) {                                                          // pier bases
    const p0 = i === 0 ? 0 : arches[i - 1][1], p1 = i === arches.length ? L : arches[i][0];
    cb.box(stone, F, p0 - 0.02, p1 + 0.02, -WALL - 0.02, 0.03, F0 - 0.3, F0 + 0.45);
    cb.solid(F, p0, p1, -WALL, 0, F0 - 0.3, F0 + YS);
  }

  // ---- shop fronts on the back wall of the gallery
  const Fg = F.sub(0, -GAL);
  const plinth = (s0: number, s1: number, h = 0.5) => cb.box(stone, Fg, s0, s1, 0, 0.05, F0 - 0.05, F0 + h);
  const shopWin = (s0: number, s1: number, y0: number, y1: number, panes: number, back: THREE.Material, fr = alu) => {
    cb.plane(back, Fg, (s0 + s1) / 2, 0.012, F0 + (y0 + y1) / 2, s1 - s0, y1 - y0);
    cb.box(clearGlass(), Fg, s0, s1, 0.1, 0.11, F0 + y0, F0 + y1);
    const ft = 0.06;
    cb.box(fr, Fg, s0, s1, 0, 0.14, F0 + y0, F0 + y0 + ft); cb.box(fr, Fg, s0, s1, 0, 0.14, F0 + y1 - ft, F0 + y1);
    for (let k = 0; k <= panes; k++) { const s = s0 + ((s1 - s0) * k) / panes; cb.box(fr, Fg, Math.max(s0, s - ft / 2), Math.min(s1, s + ft / 2), 0, 0.14, F0 + y0, F0 + y1); }
  };
  const sign = (s0: number, s1: number, y0: number, y1: number, t: THREE.Texture, box = '#2a2b2d') => {
    cb.box(paintMat(box, 0.6, 0.1), Fg, s0, s1, 0, 0.08, F0 + y0, F0 + y1);
    cb.plane(new THREE.MeshStandardMaterial({ map: t, roughness: 0.6, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: 0.1 }), Fg, (s0 + s1) / 2, 0.082, F0 + (y0 + y1) / 2, s1 - s0, y1 - y0);
  };
  // A1: the beauty shop, shut behind a white lattice grille, red fascia
  {
    const [a, b] = [0.75, 3.15];
    plinth(a, b, 0.55);
    cb.plane(pic(lattice(), 0.05), Fg, (a + b) / 2, 0.02, F0 + 1.55, b - a, 1.98);
    cb.box(frameW, Fg, a, b, 0, 0.1, F0 + 2.52, F0 + 2.6);
    sign(a, b, 2.6, 2.92, fascia('Produtos de beleza e bem estar', '#c8262c', '#f6f3ee', 54), '#c8262c');
  }
  // A2: clothes: a glazed door and a window
  {
    plinth(4.85, 5.9, 0.45);
    shopWin(4.85, 5.9, 0.45, 2.55, 1, pic(clothesTex(7)));
    door(cb, Fg, 4.3, F0, 0.95, 2.4, { kind: 'glazed', leaf: '#c9ccca', surround: alu, sw: 0.06, depth: 0.08, threshold: null });
    cb.plane(pic(clothesTex(3)), Fg, 4.3, 0.004, F0 + 1.2, 0.93, 2.38);
    cb.box(frameW, Fg, 3.7, 5.95, 0, 0.06, F0 + 2.55, F0 + 2.95);
  }
  // B1: the second clothes window (green-framed display), white fascia
  {
    plinth(6.5, 8.85, 0.4);
    shopWin(6.5, 8.85, 0.4, 2.55, 2, pic(clothesTex(19, true)), paintMat('#8fae86', 0.5, 0.1));
    cb.box(frameW, Fg, 6.45, 8.9, 0, 0.06, F0 + 2.55, F0 + 2.95);
  }
  // B2: the passage to the stairs: tiled dado, a sign panel on the back wall, a glazed door to the stair hall
  {
    const [a, b] = PASS, Fb = F.sub(0, -PASS_D);
    const tileM = new THREE.MeshStandardMaterial({ map: tilesTex(), roughness: 0.3 });
    tileM.map!.wrapS = tileM.map!.wrapT = THREE.RepeatWrapping;
    cb.b.setUV(tileM, 0.5);
    for (const [s, turn, k] of [[a, 3, 1], [b, 1, -1]] as [number, number, number][]) {
      const Fs = F.sub(s, -GAL, turn);   // side walls of the passage, facing into it
      const d0 = k > 0 ? 0 : -(PASS_D - GAL), d1 = k > 0 ? PASS_D - GAL : 0;
      cb.box(tileM, Fs, d0, d1, 0, 0.02, F0, F0 + 1.15);
      cb.box(tileM, Fs, d0, d1, 0, 0.03, F0 + 1.15, F0 + 1.2);
    }
    cb.box(tileM, Fb, a, b, 0, 0.02, F0, F0 + 1.15);
    cb.box(soffit, F, a, b, -PASS_D, -GAL, F0 + 3.1, F0 + Y1);
    door(cb, Fb, (a + b) / 2 + 0.35, F0, 1.0, 2.25, { kind: 'glazed', leaf: '#8b6a4a', surround: paintMat('#e9e5dc', 0.6, 0), sw: 0.12 });
    cb.plane(textTex(512, 160, (x) => {
      x.fillStyle = '#f5f2ea'; x.fillRect(0, 0, 512, 160); x.strokeStyle = '#2c4f8f'; x.lineWidth = 12; x.strokeRect(8, 8, 496, 144);
      x.fillStyle = '#2c4f8f'; x.font = '700 50px Georgia, serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('SAPATARIA', 256, 56); x.fillText('DELFIM', 256, 110);
    }), Fb, a + 0.55, 0.01, F0 + 1.75, 0.8, 0.25);
    const Fr2 = F.sub(b, -GAL, 1);
    cb.plane(textTex(128, 48, (x) => { x.fillStyle = '#f7f7f4'; x.fillRect(0, 0, 128, 48); x.strokeStyle = '#333'; x.lineWidth = 3; x.strokeRect(3, 3, 122, 42); x.fillStyle = '#222'; x.font = '700 26px Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('LOTE 1', 64, 26); }), Fr2, -0.4, 0.01, F0 + 2.1, 0.32, 0.12);
    // the framed poster on the passage's south wall, near the mouth
    cb.plane(pic(textTex(256, 384, (x) => {
      const g = x.createLinearGradient(0, 0, 0, 384); g.addColorStop(0, '#d9e2df'); g.addColorStop(1, '#7c8f6a'); x.fillStyle = g; x.fillRect(0, 0, 256, 384);
      x.fillStyle = '#3b2f2a'; x.beginPath(); x.ellipse(128, 130, 60, 72, 0, 0, Math.PI * 2); x.fill(); x.fillStyle = '#c8a088'; x.beginPath(); x.ellipse(128, 150, 44, 54, 0, 0, Math.PI * 2); x.fill();
      x.fillStyle = '#1d1d1d'; x.fillRect(86, 128, 84, 16); x.fillStyle = '#f4f1e8'; x.font = 'italic 40px Georgia'; x.textAlign = 'center'; x.fillText('Mini Gim', 128, 320);
    }), 0.08), Fr2, -0.75, 0.012, F0 + 1.35, 0.75, 1.15);
  }
  // C1, C2: the optician: glazed fronts full of frames under a dark fascia
  {
    const optic = pic(opticTex());
    plinth(12.65, 15.15, 0.45);
    shopWin(12.65, 14.25, 0.45, 2.45, 2, optic);
    door(cb, Fg, 14.7, F0, 0.85, 2.3, { kind: 'glazed', leaf: '#2e3133', surround: dark, sw: 0.05, depth: 0.08, threshold: null });
    cb.plane(optic, Fg, 14.7, 0.004, F0 + 1.15, 0.83, 2.28);
    plinth(15.85, 18.4, 0.45);
    shopWin(15.85, 18.4, 0.45, 2.45, 3, optic);
    const deiras = (x: CanvasRenderingContext2D) => {
      x.clearRect(0, 0, 1024, 128); x.fillStyle = '#26292b'; x.fillRect(0, 0, 1024, 128);
      x.fillStyle = '#f2f2ee'; x.font = '600 46px "Bahnschrift", Arial, sans-serif'; x.textAlign = 'left'; x.textBaseline = 'middle'; x.fillText('ÓPTICA MÉDICA DEIRAS', 40, 66);
      x.fillStyle = '#f2f2ee'; x.fillRect(640, 22, 3, 84);
      x.font = '700 58px "Bahnschrift", Arial, sans-serif'; x.fillText('optivisão', 690, 66);
    };
    sign(12.6, 15.2, 2.5, 2.88, fascia('', '#26292b', '#fff', 10, deiras));
    sign(15.8, 18.45, 2.5, 2.88, fascia('', '#26292b', '#fff', 10, deiras));
  }

  // ---- upper floors: French windows (white frames, roller shutters, shutter box) in flat ochre surrounds
  const SW_ = 0.16;
  const frWin = (Fx: Fr, s: number, y: number, w: number, h: number, frac: number, surround = true) => {
    cb.win(Fx, s, y, w, h - 0.24, { frame: frameW, glass, cols: 2, rows: 1, ft: 0.05, blind: roller, blindFrac: frac });
    cb.box(boxW, Fx, s - w / 2, s + w / 2, 0, 0.03, y + h - 0.24, y + h);
    cb.box(dark, Fx, s - w / 2, s + w / 2, -0.02, 0.002, y, y + h);
    if (surround) {
      cb.box(ochre, Fx, s - w / 2 - SW_, s - w / 2, 0, 0.025, y - 0.05, y + h + SW_);
      cb.box(ochre, Fx, s + w / 2, s + w / 2 + SW_, 0, 0.025, y - 0.05, y + h + SW_);
      cb.box(ochre, Fx, s - w / 2 - SW_, s + w / 2 + SW_, 0, 0.025, y + h, y + h + SW_);
    }
  };
  const balc = (Fx: Fr, s: number, y: number, w = 1.7, d = 0.55) => {
    scrollBalcony(cb, Fx, s, y, w, d, ochre);
    cb.box(ochre, Fx, s - w / 2, s + w / 2, 0, d, y - 0.22, y - 0.1);
  };
  const fracs = [0.97, 0.96, 0.97, 0.9, 0.97, 0.75];
  // 1st floor, all six bays on the front line
  bays.forEach((s, i) => { frWin(F, s, F0 + Y1 + 0.12, 1.0, 2.2, fracs[i]); balc(F, s, F0 + Y1 + 0.12); });
  // 2nd floor: B on the front, A and C on the set-back wall with small balconies
  const Fs2 = F.sub(0, SB2);
  bays.forEach((s, i) => {
    const onFront = s > A1 && s < B1;
    const Fx = onFront ? F : Fs2;
    frWin(Fx, s, F0 + Y2 + 0.12, 1.0, 2.2, fracs[(i + 2) % 6]);
    balc(Fx, s, F0 + Y2 + 0.12, onFront ? 1.7 : 1.3, onFront ? 0.55 : 0.45);
  });
  // top floor: plain windows with shutters on the set-back wall
  const Fs3 = F.sub(0, SB3);
  bays.forEach((s, i) => frWin(Fs3, s, F0 + Y3 + 0.1, 1.0, 2.15, fracs[(i + 4) % 6], false));

  // ---- parapets with their ochre-framed panels
  const panel = (Fx: Fr, s0: number, s1: number, y0: number, y1: number) => {
    const e = 0.17;
    cb.box(ochre, Fx, s0, s1, 0, 0.025, y0, y0 + e); cb.box(ochre, Fx, s0, s1, 0, 0.025, y1 - e, y1);
    cb.box(ochre, Fx, s0, s0 + e, 0, 0.025, y0, y1); cb.box(ochre, Fx, s1 - e, s1, 0, 0.025, y0, y1);
  };
  const parapet = (Fx: Fr, s0: number, s1: number, y0: number, y1: number, cap: THREE.Material) => {
    cb.box(white, Fx, s0, s1, -0.22, 0, y0, y1);
    cb.box(cap, Fx, s0 - 0.01, s1 + 0.01, -0.26, 0.04, y1, y1 + 0.07);
    cb.solid(Fx, s0, s1, -0.22, 0, y0, y1);
  };
  // A and C: one storey over the arcade, a panel from just over the window heads to the coping
  for (const [s0, s1] of [[A0, A1], [B1, L]]) { parapet(F, s0, s1, F0 + Y2, F0 + 7.3, ochre); panel(F, s0 + 0.02, s1 - 0.02, F0 + 6.1, F0 + 7.3); }
  // B: the same over its 2nd floor
  parapet(F, A1, B1, F0 + Y3, F0 + 10.5, ochre); panel(F, A1 + 0.02, B1 - 0.02, F0 + 9.15, F0 + 10.5);
  for (const s of [A1, B1 - 0.17]) cb.box(ochre, F, s, s + 0.17, 0, 0.025, F0 + 7.3, F0 + 9.15);   // B's corners, up from A/C's coping
  // the set-back 2nd floor's own parapet (the top floor's terrace) over A and C, and the top floor's
  for (const [s0, s1] of [[A0, A1], [B1, L]]) parapet(Fs2, s0, s1, F0 + Y3, F0 + 10.6, boxW);
  parapet(Fs3, 0, L, F0 + YR, F0 + YR + 0.25, boxW);

  // ---- the striped awning over the set-back terrace door in C
  {
    const s0 = 12.7, s1 = 16.3, yT = F0 + 9.35, yF = F0 + 8.55, oF = 1.25;
    const stripe = textTex(256, 64, (x) => { for (let i = 0; i < 16; i++) { x.fillStyle = i % 2 ? '#e9dcc3' : '#7d5a3c'; x.fillRect(i * 16, 0, 16, 64); } });
    stripe.wrapS = THREE.RepeatWrapping; stripe.repeat.set(3, 1);
    const cloth = new THREE.MeshStandardMaterial({ map: stripe, roughness: 0.9, side: THREE.DoubleSide });
    const p = (ss: number, o: number, y: number) => { const [x, z] = Fs2.W(ss, o); return [x, y, z]; };
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute([...p(s0, 0.05, yT), ...p(s1, 0.05, yT), ...p(s1, oF, yF), ...p(s0, oF, yF)], 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute([0, 1, 1, 1, 1, 0, 0, 0], 2));
    geo.setIndex([0, 1, 2, 0, 2, 3]); geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, cloth); cb.extras.push(m);
    cb.box(paintMat('#6f4f35', 0.8, 0), Fs2, s0, s1, oF - 0.03, oF + 0.02, yF - 0.22, yF + 0.02);
    cb.box(paintMat('#d9d9d6', 0.5, 0.3), Fs2, s0, s1, 0, 0.14, yT - 0.05, yT + 0.1);
  }

  // ---- downpipes at both ends of B, air-con units where the photos have them, the iris blade sign at MEO
  for (const s of [A1 - 0.12, B1 + 0.12]) cb.cyl(pipeM, F, s, 0.07, 0.045, 0.045, F0 + 0.1, F0 + 10.6, 10);
  aircon(cb, F, 3.45, 0.02, F0 + 2.85);
  aircon(cb, F, 3.4, 0.02, F0 + 4.55);
  aircon(cb, F, 5.85, 0.02, F0 + 2.85, 0.75, 0.5);
  aircon(cb, F, 6.75, 0.02, F0 + 6.1, 0.75, 0.5);
  aircon(cb, F, 15.5, 0.02, F0 + 2.85);
  aircon(cb, F, 15.55, 0.02, F0 + 5.05, 0.75, 0.5);
  {
    const s = 0.35, Fb = F.sub(s, 0, 1);   // the blade sign stands out from the end pier, square to the wall
    cb.box(paintMat('#b4285a', 0.6, 0.1), F, s - 0.04, s + 0.04, 0.02, 0.62, F0 + 2.75, F0 + 3.5);
    const t = textTex(128, 160, (x) => { x.fillStyle = '#b4285a'; x.fillRect(0, 0, 128, 160); x.fillStyle = '#fff'; x.font = 'italic 700 54px Georgia'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('íris', 64, 66); x.font = '16px Arial'; x.fillText('óptica', 64, 120); });
    cb.plane(new THREE.MeshStandardMaterial({ map: t, roughness: 0.6 }), Fb, 0.32, 0.045, F0 + 3.12, 0.58, 0.73);
    cb.plane(new THREE.MeshStandardMaterial({ map: t, roughness: 0.6 }), Fb, 0.32, -0.045, F0 + 3.12, 0.58, 0.73, { back: true });
  }
}

// ================================================================ Teófilo Braga, south side, east of the MEO block:
// the white three-storey house nº 53-A (OSM 374299001 + the front of 374298998, one house in the photos and the
// LiDAR) and, next to it, the photographed west half of the grey granite-clad block (51-C: OSM 374298996, the
// little square OSM cuts out of its front). Built from the 2026-05 Street View photos taken across the street
// (from the mouth of Rua Camilo Castelo Branco), on MEO's north front line carried on east (the LiDAR agrees; OSM
// sits ~1 m south). Positions along the street are measured off those photos (camera checked on MEO's corner).
//  - 53-A: cream ground floor on a grey plinth (door nº 11, a shop window, the panelled door nº 11-A, each with a
//    transom light), two full-width balconies with solid white parapets (small vents, a grille block), French windows
//    with a pale-yellow panel over each, a terracotta hip roof on a white eave.
//  - The grey block: a column of paired French windows over the Vilanova shop, then a column of recessed loggias
//    with cream back walls, the shops under them; 4 storeys, granite panels.
const W0: P = [-248.45, 45.18];          // MEO's north-east corner (its builder's LiDAR line)
const WF: P = [0.9657, -0.2599];         // along MEO's north front, eastward
const WM: P = [0.2599, 0.9657];          // into the block (south)

function granite(): THREE.MeshStandardMaterial {
  const t = textTex(256, 256, (x) => {
    let s = 3; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    x.fillStyle = '#bdbdb9'; x.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 2600; i++) { const v = 120 + r() * 120; x.fillStyle = `rgba(${v},${v},${v - 4},0.55)`; x.fillRect(r() * 256, r() * 256, 1 + r() * 2, 1 + r() * 2); }
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { const v = r() * 14 - 7; x.fillStyle = `rgba(${v > 0 ? 255 : 0},${v > 0 ? 255 : 0},${v > 0 ? 255 : 0},${Math.abs(v) / 100})`; x.fillRect(i * 128, j * 128, 128, 128); }
    x.fillStyle = 'rgba(90,90,88,0.55)'; for (const k of [0, 128]) { x.fillRect(k, 0, 2, 256); x.fillRect(0, k, 256, 2); }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return new THREE.MeshStandardMaterial({ map: t, color: '#f2f2ef', roughness: 0.75, metalness: 0.02 });
}
function shelvesTex(seed: number): THREE.CanvasTexture {
  return textTex(512, 256, (x) => {
    let s = seed; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    x.fillStyle = '#9f968a'; x.fillRect(0, 0, 512, 256);
    for (let i = 0; i < 5; i++) {
      x.fillStyle = '#e9e4da'; x.fillRect(0, 30 + i * 46, 512, 5);
      for (let k = 0; k < 26; k++) { const v = 80 + r() * 150; x.fillStyle = `rgb(${v},${v * (0.7 + r() * 0.4)},${v * (0.6 + r() * 0.5)})`; x.fillRect(4 + k * 19.5, 30 + i * 46 - 12 - r() * 22, 14, 12 + r() * 20); }
    }
    for (let k = 0; k < 5; k++) { x.fillStyle = 'rgba(255,255,255,0.1)'; x.fillRect(r() * 480, 0, 30 + r() * 40, 256); }
  });
}

function buildTeofiloSouth(cb: CB) {
  const at = (e: number, o: number): P => [W0[0] + WF[0] * e - WM[0] * o, W0[1] + WF[1] * e - WM[1] * o];
  const LW = 8.3, D = 13.2, E1: P = [-245.2, 58.0];
  const ringW = ccw([at(0, 0), at(LW, 0), at(LW, -D), E1]);
  const ringG = ccw([at(LW, 0), at(19.2, 0), at(19.2, -2.6), at(15.8, -2.6), at(15.8, -4.8), at(12.3, -4.8), at(12.3, -2.6), at(11.3, -2.6), at(11.3, -D), at(LW, -D)]);
  const SS = 20;                                             // the frame runs from e = 20 back west to MEO's corner
  const { F } = front(at(SS, 0), at(0, 0), ringW);
  const S = (e: number) => SS - e;
  const bx = (m: THREE.Material, e0: number, e1: number, o0: number, o1: number, y0: number, y1: number) => cb.box(m, F, S(e1), S(e0), o0, o1, y0, y1);
  const F0 = Math.max(cb.ground(at(0.5, 0.5)), cb.ground(at(9, 0.5)), cb.ground(at(18, 0.5)));
  const g0 = Math.min(cb.base(ringW), cb.base(ringG));

  const white = plasterMat('#fbfaf6'), cream = plasterMat('#f1e7d2'), panelY = paintMat('#f3dfaa', 0.85, 0);
  const plinthG = paintMat('#a9aaa6', 0.7, 0.05), frameW = paintMat('#f4f4f1', 0.5, 0.1), roller = paintMat('#eeeeea', 0.6, 0.1);
  const glassC = glassMat('#7d878c'), glass = glassMat('#2a3238'), dark = paintMat('#1c1d1e', 0.9, 0);
  const gran = granite(), granL = paintMat('#c9c9c5', 0.7, 0.03), cremeL = plasterMat('#efe3c4');
  cb.b.setUV(gran, 1.2);

  // ======== 53-A
  cb.mass(cream, ringW, g0 - 0.5, F0 + 3.55);
  cb.mass(white, ringW, F0 + 3.55, F0 + 10.6);
  bx(plinthG, -0.02, LW, 0, 0.04, F0 - 0.2, F0 + 0.32);
  // ground floor: door nº 11 (open, the shop inside), the shop window, door nº 11-A; transom lights over each
  const Fx = F;
  {
    const inner = pic(shelvesTex(5));
    // nº 11: a white aluminium frame round an open doorway
    const [a, b] = [7.15, 8.05];
    bx(dark, a, b, -0.02, 0.002, F0, F0 + 2.25);
    cb.plane(inner, F, S((a + b) / 2), 0.004, F0 + 1.12, b - a - 0.08, 2.2);
    for (const e of [a, b - 0.06]) bx(frameW, e, e + 0.06, 0, 0.08, F0, F0 + 2.25);
    bx(frameW, a, b, 0, 0.08, F0 + 2.19, F0 + 2.25);
    // the shop window
    const [c, d] = [2.85, 5.6];
    cb.plane(inner, F, S((c + d) / 2), 0.004, F0 + 1.35, d - c, 2.0);
    cb.box(clearGlass(), F, S(d), S(c), 0.04, 0.05, F0 + 0.35, F0 + 2.35);
    bx(frameW, c, d, 0, 0.08, F0 + 0.32, F0 + 0.4); bx(frameW, c, d, 0, 0.08, F0 + 2.3, F0 + 2.36);
    for (const e of [c, (c + d) / 2 - 0.03, d - 0.06]) bx(frameW, e, e + 0.06, 0, 0.08, F0 + 0.32, F0 + 2.36);
    // nº 11-A: white panelled door
    door(cb, Fx, S(1.25), F0, 0.85, 2.2, { kind: 'panels', leaf: '#f0f0ec', surround: frameW, sw: 0.06, depth: 0.07, threshold: null });
    // transom lights and the little number boxes
    for (const [p, q] of [[7.05, 8.15], [2.85, 5.6], [0.75, 1.75]]) {
      cb.win(F, S((p + q) / 2), F0 + 2.68, q - p, 0.5, { frame: frameW, glass, cols: p > 3 && q < 7 ? 3 : 1, rows: 1, ft: 0.05 });
    }
    for (const [e, t] of [[7.6, '11'], [1.25, '11-A']] as [number, string][]) {
      bx(frameW, e - 0.55, e + 0.55, 0, 0.08, F0 + 2.36, F0 + 2.56);
      cb.plane(textTex(256, 48, (x) => { x.fillStyle = '#f5f5f2'; x.fillRect(0, 0, 256, 48); x.fillStyle = '#333'; x.font = '700 30px Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(t, 128, 26); }), F, S(e), 0.082, F0 + 2.46, 1.08, 0.16);
    }
  }
  // the two balconies (full width, solid parapets with vents) and the French windows behind them
  for (const ys of [3.55, 6.9]) {
    const y = F0 + ys, D1 = 1.0, t = 0.12;
    bx(white, -0.02, LW, 0, D1, y, y + 0.25);
    bx(white, -0.02, LW, D1 - t, D1, y + 0.25, y + 1.3);
    bx(white, -0.02, 0.1, 0, D1 - t, y + 0.25, y + 1.3);
    bx(paintMat('#f0efeb', 0.7, 0), -0.04, LW, -0.02, D1 + 0.03, y + 1.3, y + 1.36);
    cb.solid(F, S(LW), S(0), 0, D1, y, y + 1.3);
    for (const e of [2.6, 2.85]) bx(dark, e - 0.06, e + 0.06, D1, D1 + 0.005, y + 0.55, y + 0.95);       // the little vents
    bx(paintMat('#8f9290', 0.5, 0.4), 0.45, 1.25, D1, D1 + 0.01, y + 0.55, y + 0.95);                      // grille block
    for (let e = 0.5; e < 1.25; e += 0.1) bx(frameW, e, e + 0.03, D1 + 0.01, D1 + 0.02, y + 0.55, y + 0.95);
    const fy = y + 0.25;
    for (const [e, frac] of [[2.35, ys < 5 ? 0.12 : 0.0], [6.1, ys < 5 ? 0.15 : 0.08]] as [number, number][]) {
      cb.win(F, S(e), fy, 1.15, 1.98, { frame: frameW, glass: glassC, cols: 2, rows: 1, ft: 0.05, blind: roller, blindFrac: frac });
      bx(frameW, e - 0.575, e + 0.575, 0, 0.03, fy + 1.98, fy + 2.2);
      bx(dark, e - 0.575, e + 0.575, -0.02, 0.002, fy, fy + 2.2);
      bx(panelY, e - 0.575, e + 0.575, 0, 0.01, fy + 2.2, ys < 5 ? F0 + 6.9 : F0 + 10.3);
    }
  }
  // eave and hip roof
  bx(white, -0.3, LW + 0.05, 0, 0.4, F0 + 10.3, F0 + 10.58);
  cb.geo(tileMat('#c66f4c'), hipRoof(LW, D, 1.7, 0.55), F, S(LW / 2), -D / 2, F0 + 10.54);

  // ======== the grey block's west half (51-C)
  const GT = 12.2;
  cb.mass(gran, ringG, g0 - 0.5, F0 + 3.2);
  const ringG2 = ccw([at(LW, 0), at(14.0, 0), at(14.0, -1.2), at(19.2, -1.2), at(19.2, -2.6), at(15.8, -2.6), at(15.8, -4.8), at(12.3, -4.8), at(12.3, -2.6), at(11.3, -2.6), at(11.3, -D), at(LW, -D)]);
  cb.mass(gran, ringG2, F0 + 3.2, F0 + GT);
  bx(gran, 19.1, 19.2, -1.2, 0, F0 + 3.2, F0 + GT);
  cb.mass(paintMat('#9d9a95', 0.95, 0), insetRing(ringG, 0.2), F0 + GT + 0.2, F0 + GT + 0.22, false);
  bx(granL, LW, 19.2, -0.2, 0.06, F0 + GT, F0 + GT + 0.25);
  // ground floor: granite piers and a beam, the shops recessed a little behind them
  {
    const piers: [number, number][] = [[8.3, 10.6], [13.7, 14.15], [15.5, 15.9], [17.3, 17.7], [19.0, 19.2]];
    for (const [a, b] of piers) bx(gran, a, b, 0, 0.12, F0 - 0.2, F0 + 2.75);
    bx(gran, LW, 19.2, 0, 0.12, F0 + 2.75, F0 + 3.2);
    const shopW = (a: number, b: number, back: THREE.Material) => {
      cb.plane(back, F, S((a + b) / 2), 0.004, F0 + 1.2, b - a, 2.3);
      cb.box(clearGlass(), F, S(b), S(a), 0.04, 0.05, F0 + 0.1, F0 + 2.45);
      bx(alu2(), a, b, 0, 0.07, F0 + 2.4, F0 + 2.48);
      bx(alu2(), a, b, 0, 0.07, F0 - 0.05, F0 + 0.1);
      cb.win(F, S((a + b) / 2), F0 + 2.48, b - a, 0.27, { frame: alu2(), glass, cols: 3, rows: 1, ft: 0.04 });
    };
    shopW(10.6, 13.7, pic(shelvesTex(21)));                       // Vilanova
    cb.plane(new THREE.MeshStandardMaterial({ map: textTex(512, 96, (x) => { x.clearRect(0, 0, 512, 96); x.fillStyle = '#ffffff'; x.font = '300 64px "Bahnschrift Light", "Segoe UI Light", Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('Vilanova', 256, 52); }), transparent: true, alphaTest: 0.3 }), F, S(12.15), 0.055, F0 + 2.15, 1.5, 0.28);
    shopW(14.15, 15.5, pic(shelvesTex(33)));                      // the open door beside it
    bx(alu2(), 14.15, 14.2, 0, 0.07, F0, F0 + 2.45); bx(alu2(), 15.45, 15.5, 0, 0.07, F0, F0 + 2.45);
    shopW(15.9, 17.3, paintMat('#e9e9e5', 0.7, 0));                // shut behind white panels
    shopW(17.7, 19.0, paintMat('#e4e4df', 0.7, 0));
    bx(frameW, 9.85, 10.35, 0, 0.13, F0 + 0.7, F0 + 1.15);         // meter boxes
    bx(frameW, 9.85, 10.35, 0, 0.13, F0 + 1.25, F0 + 1.6);
    cb.cyl(paintMat('#e6e6e2', 0.5, 0), F, S(8.42), 0.08, 0.045, 0.045, F0, F0 + GT, 10);
  }
  // the window column: paired French windows, grey shutters, granite surrounds; a rail on the 1st floor
  const greyRoll = paintMat('#c8cac8', 0.55, 0.2);
  for (const [k, fy] of [3.2, 6.2, 9.2].entries()) {
    for (const [j, e] of [11.1, 12.2].entries()) {
      const y = F0 + fy + 0.15, fr = [[0.15, 0.55], [0.45, 0.95], [0.4, 0.7]][k][j];
      cb.win(F, S(e), y, 0.95, 2.0, { frame: frameW, glass, cols: 2, rows: 1, ft: 0.05, blind: greyRoll, blindFrac: fr, surround: granL, sw: 0.1, sp: 0.03 });
      bx(frameW, e - 0.475, e + 0.475, 0, 0.02, y + 2.0, y + 2.2);
      if (k === 0) { bx(frameW, e - 0.45, e + 0.45, 0.04, 0.07, y + 0.85, y + 0.9); for (let b = -0.4; b <= 0.41; b += 0.2) bx(frameW, e + b - 0.01, e + b + 0.01, 0.04, 0.07, y, y + 0.88); }
    }
  }
  // the loggia column: recessed balconies with cream back walls, solid granite parapets, a glass rail on top
  {
    const a = 14.0, b = 19.1, dep = 1.2;
    for (const fy of [3.2, 6.2, 9.2]) {
      const y = F0 + fy;
      bx(cremeL, a, b, -dep, -dep + 0.02, y, y + 2.85);                       // the back wall, lit
      bx(paintMat('#3b3e40', 0.9, 0), a, b, -dep - 0.05, -dep, y, y + 2.85);
      for (const [e, w, fr] of [[15.0, 1.1, 0.9], [17.6, 1.6, 0.85]] as [number, number, number][]) {
        cb.win(F.sub(0, -dep + 0.02), S(e), y + 0.1, w, 2.0, { frame: frameW, glass, cols: 2, rows: 1, ft: 0.05, blind: greyRoll, blindFrac: fr });
      }
      bx(paintMat('#d9d6d0', 0.9, 0), a, b, -dep, -0.18, y + 2.85, y + 3.0);   // loggia ceiling
      bx(gran, a, b, -0.18, 0, y + 2.85, y + 3.0);
      bx(gran, a, b, -0.18, 0, y + (fy > 9 ? 0 : 0), y + (fy > 9 ? 0.3 : 0.95));
      if (fy > 9) cb.box(clearGlass(), F, S(b), S(a), -0.1, -0.08, y + 0.3, y + 1.15);
    }
  }
}
let alu2M: THREE.Material | null = null;
const alu2 = () => alu2M ??= paintMat('#cfd1cf', 0.35, 0.5);

// ================================================================ 373901305: Rua Camilo Castelo Branco, the tall white
// block north of the LAR row. One 2026-05 Street View photo, close, of the ground and 1st floors of the west front:
// a white-tiled ground floor (big square tiles) with two wide shop openings glazed in pale green film, a white door
// with a low rail at the north end and a narrow curtained window at the south end; white render above with grey
// roller-shuttered windows and two balconies on terracotta-pink slabs (the south one screened in green mesh).
// The LiDAR has four storeys on the front line and a top floor set back ~2 m. The upper floors repeat the 1st
// floor's openings (only the 1st is in the photo); the front's south third has no photo: tiles and windows on the
// same rhythm, no shop invented there.
function buildCamilo305(cb: CB) {
  const Q0: P = [-246.5, 4.1], Q1: P = [-242.9, 17.9];
  const ring = ccw([Q0, [-233.6, 0.6], [-230.4, -0.3], [-226.8, 13.5], Q1]);
  const { F, L } = front(Q0, Q1, ring);
  const F0 = Math.max(cb.ground(F.W(0.5, 0.5)), cb.ground(F.W(L / 2, 0.5)), cb.ground(F.W(L - 0.5, 0.5)));
  const g0 = cb.base(ring);
  const tileT = textTex(256, 256, (x) => {
    x.fillStyle = '#ecedeb'; x.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { const v = 236 + ((i + j) % 2) * 6; x.fillStyle = `rgb(${v},${v + 1},${v})`; x.fillRect(i * 128 + 2, j * 128 + 2, 124, 124); }
    x.fillStyle = '#b9bab8'; for (const k of [0, 128]) { x.fillRect(k, 0, 3, 256); x.fillRect(0, k, 256, 3); }
  });
  tileT.wrapS = tileT.wrapT = THREE.RepeatWrapping;
  const tiles = new THREE.MeshStandardMaterial({ map: tileT, roughness: 0.25, metalness: 0.05 });
  cb.b.setUV(tiles, 1.1);
  const white = plasterMat('#fbfbf8'), salmon = paintMat('#eab69c', 0.8, 0), frameG = paintMat('#d7d9d8', 0.5, 0.2);
  const shutter = paintMat('#b9bcbb', 0.5, 0.35), glass = glassMat('#2a3238');
  const filmT = textTex(256, 256, (x) => {
    const g = x.createLinearGradient(0, 0, 256, 0); g.addColorStop(0, '#c5d8c6'); g.addColorStop(0.5, '#d4e4d3'); g.addColorStop(1, '#bfd3c0');
    x.fillStyle = g; x.fillRect(0, 0, 256, 256);
    for (let k = 0; k < 9; k++) { x.fillStyle = 'rgba(255,255,255,0.12)'; x.fillRect(k * 29, 0, 3, 256); }
  });
  const film = new THREE.MeshStandardMaterial({ map: filmT, roughness: 0.15, metalness: 0.2, emissive: '#ffffff', emissiveMap: filmT, emissiveIntensity: 0.08 });
  const GF = 2.95, FL = [3.7, 6.7, 9.7], TOP = 12.7, SET = -2.0, YR = 15.5;

  // the tiled ground floor: a core set 0.2 m back, the tiled front built round the real openings
  cb.mass(tiles, ccw([F.W(0, -0.2), [-233.6, 0.6], [-230.4, -0.3], [-226.8, 13.5], F.W(L, -0.2)]), g0 - 0.5, F0 + GF);
  for (const [a, b, y0, y1] of [[0, 0.9, -0.3, GF], [1.9, 2.7, -0.3, GF], [5.0, 5.5, -0.3, GF], [7.6, 8.65, -0.3, GF], [10.0, L, -0.3, GF],
    [0.9, 1.9, 2.38, GF], [2.7, 5.0, 2.25, GF], [5.5, 7.6, 2.25, GF], [8.65, 10.0, 2.25, GF], [8.65, 10.0, -0.3, 0.4], [2.7, 5.0, -0.3, 0.1], [5.5, 7.6, -0.3, 0.1]] as [number, number, number, number][])
    cb.box(tiles, F, a, b, -0.2, 0, F0 + y0, F0 + y1);
  cb.solid(F, 0, L, -0.2, 0, F0 - 0.3, F0 + GF);
  cb.mass(white, ring, F0 + GF, F0 + TOP);
  // the top floor, set back from the front only
  {
    const top = ccw([F.W(0, SET), [-233.6, 0.6], [-230.4, -0.3], [-226.8, 13.5], F.W(L, SET)]);
    cb.mass(white, top, F0 + TOP, F0 + YR);
    cb.box(white, F, 0, L, -0.2, 0, F0 + TOP, F0 + TOP + 1.0);                       // terrace parapet on the front
    cb.box(paintMat('#efefec', 0.6, 0), F, -0.02, L + 0.02, -0.24, 0.04, F0 + TOP + 1.0, F0 + TOP + 1.06);
    for (const s of [2.2, 4.6, 7.3, 10.6, 12.6]) cb.win(F.sub(0, SET), s, F0 + TOP + 0.1, 1.0, 2.1, { frame: frameG, glass, cols: 2, rows: 1, ft: 0.05, blind: shutter, blindFrac: 0.7 });
  }
  cb.box(paintMat('#c9cac7', 0.6, 0.05), F, 0, L, 0, 0.03, F0 - 0.2, F0 + 0.12);       // skirting at the foot

  // ground floor (s from the north end)
  const recess = (a: number, b: number, y0: number, y1: number) => cb.box(paintMat('#2b2d2e', 0.9, 0), F, a, b, -0.18, -0.16, F0 + y0, F0 + y1);
  const lining = (a: number, b: number, y0: number, y1: number) => {
    const m = paintMat('#dcdedc', 0.4, 0.3);
    cb.box(m, F, a - 0.05, a, -0.18, 0.02, F0 + y0, F0 + y1 + 0.05); cb.box(m, F, b, b + 0.05, -0.18, 0.02, F0 + y0, F0 + y1 + 0.05);
    cb.box(m, F, a - 0.05, b + 0.05, -0.18, 0.02, F0 + y1, F0 + y1 + 0.05); cb.box(m, F, a - 0.05, b + 0.05, -0.18, 0.04, F0 + y0 - 0.04, F0 + y0);
  };
  // the two shop openings: green-film glazing set back in a thin metal lining
  for (const [a, b] of [[2.7, 5.0], [5.5, 7.6]]) {
    recess(a, b, 0.1, 2.2); lining(a, b, 0.1, 2.2);
    cb.plane(film, F.sub(0, -0.15), (a + b) / 2, 0, F0 + 1.15, b - a, 2.1);
    cb.box(paintMat('#c9ccca', 0.35, 0.5), F, a, b, -0.15, -0.12, F0 + 0.1, F0 + 0.22);
    cb.box(paintMat('#4a4c4b', 0.6, 0.1), F, b + 0.1, b + 0.25, 0.0, 0.02, F0 + 2.05, F0 + 2.25);   // the little plaque
    for (const s of [a + (b - a) * 0.3]) cb.box(paintMat('#3c3e3f', 0.5, 0.4), F, s - 0.1, s + 0.1, 0, 0.12, F0 + 2.5, F0 + 2.62);   // wall lamp
  }
  // the white door at the north end, with its low white rail, and the narrow window at the south end
  door(cb, F, 1.4, F0, 0.95, 2.3, { kind: 'glazed', leaf: '#f2f2ef', surround: paintMat('#e4e5e3', 0.5, 0.1), sw: 0.06, depth: 0.12, threshold: null });
  for (let s = 0.98; s < 1.85; s += 0.11) cb.box(paintMat('#f4f4f1', 0.5, 0.1), F, s, s + 0.025, 0.12, 0.15, F0, F0 + 0.75);
  cb.box(paintMat('#f4f4f1', 0.5, 0.1), F, 0.95, 1.87, 0.12, 0.15, F0 + 0.72, F0 + 0.78);
  {
    const [a, b] = [8.65, 10.0];
    recess(a, b, 0.4, 2.2); lining(a, b, 0.4, 2.2);
    cb.plane(pic(textTex(128, 256, (x) => { const g = x.createLinearGradient(0, 0, 128, 0); g.addColorStop(0, '#b9d2c9'); g.addColorStop(1, '#e8efe9'); x.fillStyle = g; x.fillRect(0, 0, 128, 256); for (let k = 0; k < 128; k += 10) { x.fillStyle = 'rgba(255,255,255,0.25)'; x.fillRect(k, 0, 4, 256); } })), F.sub(0, -0.15), (a + b) / 2, 0, F0 + 1.3, b - a, 1.8);
  }

  // upper floors: grey roller-shuttered windows; balconies at the north end and at the south of the photo
  const wins = [3.3, 4.62, 6.02, 7.3, 11.0, 12.4];
  const fr = [0.62, 0.7, 0.66, 0.64, 0.7, 0.6];
  for (const [k, fy] of FL.entries()) {
    const y = F0 + fy;
    wins.forEach((s, i) => {
      cb.win(F, s, y + 0.75, 0.9, 1.4, { frame: frameG, glass, cols: 2, rows: 1, ft: 0.05, blind: shutter, blindFrac: Math.min(0.95, fr[(i + k) % 6] + k * 0.08) });
      cb.box(paintMat('#ecece8', 0.7, 0), F, s - 0.5, s + 0.5, 0, 0.06, y + 0.69, y + 0.75);
    });
    // north balcony (glass-fronted window behind it) and the south one with green mesh on its rail
    for (const [a, b, mesh] of [[0, 2.6, false], [8.0, 10.1, true]] as [number, number, boolean][]) {
      cb.box(salmon, F, a, b, 0, 1.15, y - 0.22, y);
      cb.solid(F, a, b, 0, 1.15, y - 0.22, y + 1.0);
      cb.box(paintMat('#2b2d2e', 0.5, 0.4), F, a, b, 1.1, 1.13, y + 0.95, y + 1.0);
      for (const e of [a + 0.02, b - 0.05]) cb.box(paintMat('#2b2d2e', 0.5, 0.4), F, e, e + 0.03, 0.05, 1.13, y, y + 1.0);
      if (mesh) cb.box(new THREE.MeshStandardMaterial({ color: '#6f8a62', roughness: 0.9, transparent: true, opacity: 0.88 }), F, a + 0.03, b - 0.03, 1.1, 1.11, y + 0.02, y + 0.95);
      else cb.box(clearGlass(), F, a + 0.05, b - 0.05, 1.1, 1.11, y + 0.02, y + 0.95);
      cb.win(F, (a + b) / 2 + (mesh ? 0.3 : 0), y + 0.05, mesh ? 1.0 : 1.8, 2.1, { frame: frameG, glass, cols: 2, rows: 1, ft: 0.05, blind: shutter, blindFrac: 0.55 });
    }
  }
  cb.box(paintMat('#efefec', 0.6, 0), F, -0.02, L + 0.02, -0.03, 0.05, F0 + GF - 0.05, F0 + GF + 0.02);
}

function build(cb: CB) {
  buildPapelarte(cb);
  buildTeofiloSouth(cb);
  buildCamilo305(cb);
}

const mod: RefModule = {
  name: 'teofilo-papelarte-51-53',
  ids: [374059538, 374299001, 374298998, 374298996, 373901305],
  build,
};
export default mod;
