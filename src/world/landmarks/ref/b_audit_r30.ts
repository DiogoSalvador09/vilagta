// Rua da Leitaria nº 12 (audit round 30, 9 Dec 2026; Google Street View at the real pano (-1043.5, 337.9) looking 258,
// 2026-05, reference only; data/sv-look r30_3, r30_9): the east end of the machine-detected block -482 (a plain grey
// wall with three windows in the game). Street View: a single-storey cream house, a tall parapet with four ochre-yellow
// diamonds between two yellow bands, yellow-framed openings left to right a roller window, the glazed door (nº 12) on a
// step, a roller window; a stone-tile base by the door. s runs from the south end (right in the photo) northwards.
import type { CB, P } from './kit';
import type { RefModule } from './index';
import { house, mats } from './facade';
import * as THREE from 'three';
import { paintMat, rangeRoof } from './kit';
import { lineFrame, tilesAt } from './en125Kit';

const RING: P[] = [[-1064.1, 365], [-1065.6, 355.6], [-1055.6, 354.1], [-1056.6, 347.2], [-1062.3, 348.1], [-1064, 337.4], [-1057.8, 336.5], [-1058.1, 334.5], [-1049.5, 333.2], [-1049.47, 333.4], [-1047.99, 342.69], [-1045, 362]];   // the east edge split at the front's ends

function build(cb: CB) {
  const A: P = [-1049.5, 333.2], u: P = [4.5 / 29.15, 28.8 / 29.15], at = (s: number): P => [A[0] + u[0] * s, A[1] + u[1] * s];
  const y = '#e6c25a', yf = { c: y, w: 0.14, p: 0.02 };
  const h = house(cb, { a: at(9.8), b: at(0.2), ring: RING, eave: 3.3, parapet: 4.6, wall: mats.plaster('#f2ead2'),
    plinth: { y: 0.5, c: '#c9b8a4', stone: true },
    bands: [{ y0: 3.3, y1: 3.48, c: y, p: 0.05 }, { y0: 4.45, y1: 4.6, c: y, p: 0.04 }],
    openings: [{ kind: 'win', s: 1.9, w: 1.1, y0: 1.0, h: 1.3, col: '#efefeb', frame: yf, shutter: 0.75 },
      { kind: 'door', s: 5.0, w: 0.9, y0: 0.15, h: 2.3, col: '#f4f4f1', fill: 'glass', cols: 2, rows: 3, frame: yf },
      { kind: 'win', s: 8.0, w: 1.1, y0: 1.0, h: 1.3, col: '#efefeb', frame: yf, shutter: 0.75 }] });
  for (const s of [1.4, 4.4, 7.4]) cb.box(mats.plaster(y), h.F, s, s + 1.4, 0, 0.02, h.g + 3.75, h.g + 4.2);
}

// The building site on Rua São Gonçalo de Lagos (audit round 31, pano (68.3, 365.4) looking 345): corrugated galvanised
// hoarding ~2.5 m along the pavement ~6 m out with a yellow "ATENÇÃO OBRAS" notice, the site behind (scaffolded blocks
// and a crane: not built, they change).
function hoarding(cb: CB) {
  const h = 345 * Math.PI / 180, fx = Math.sin(h), fz = -Math.cos(h), rx = -fz, rz = fx, at = (f: number, r: number): P => [68.3 + fx * f + rx * r, 365.4 + fz * f + rz * r];
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d')!; for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? '#a9adb0' : '#d0d4d6'; x.fillRect(0, i * 8, 64, 8); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping;
  const { F, L } = lineFrame(at(6.5, -16), at(6.5, 18)), g = cb.ground(at(6.5, 0)), post = paintMat('#8a8e90', 0.5, 0.6);
  cb.box(new THREE.MeshStandardMaterial({ map: t, roughness: 0.4, metalness: 0.6, side: THREE.DoubleSide }), F, 0, L, -0.01, 0.01, g + 0.05, g + 2.5); cb.solid(F, 0, L, -0.05, 0.05, g, g + 2.5);
  for (let s = 0; s <= L; s += 3.4) cb.box(post, F, s - 0.03, s + 0.03, -0.06, 0.06, g, g + 2.55);
  cb.box(paintMat('#e8d23a', 0.6, 0), F, 22.5, 24.3, -0.03, -0.015, g + 1.3, g + 2.0);
}

// The vacant lot on Rua Montemor-o-Novo (audit round 32, pano (117.7, 590.8) looking 75): a black tarp fence on posts
// across its back (~1.6 m), and on its south side the ruin of a two-storey house: a rubble-stone and brick wall with
// patches of white and red render, its top crumbled.
function montemor(cb: CB) {
  const tarp = lineFrame([124.3, 578.7], [127.9, 592.2]), g = cb.ground([126, 585]);
  cb.box(paintMat('#1f2422', 0.9, 0), tarp.F, 0, tarp.L, -0.02, 0.02, g + 0.05, g + 1.6); cb.solid(tarp.F, 0, tarp.L, -0.05, 0.05, g, g + 1.6);
  for (let s = 0; s <= tarp.L; s += 2.4) cb.box(paintMat('#6a5a44', 0.9, 0), tarp.F, s - 0.04, s + 0.04, -0.06, 0.02, g, g + 1.7);
  const ru = lineFrame([122.5, 595.3], [128.8, 593.6]), g2 = cb.ground([125.6, 594.5]), stone = mats.weathered('#b8a48a');
  for (let s = 0, k = 0; s < ru.L; s += 0.7, k++) { const top = 4.2 + Math.sin(k * 2.3) * 0.6 + (s < 1 ? 1.4 : 0); cb.box(stone, ru.F, s, Math.min(ru.L, s + 0.7), -0.25, 0.25, g2, g2 + top); }
  cb.box(mats.plaster('#ece8de'), ru.F, -0.4, 0.9, -0.27, 0.27, g2, g2 + 5.6);
  cb.box(mats.weathered('#c0625a'), ru.F, 1.2, 4.0, -0.27, -0.25, g2 + 2.6, g2 + 3.8);
  cb.solid(ru.F, 0, ru.L, -0.25, 0.25, g2, g2 + 4);
}

// The field on Rua da Palmeira (audit round 34, pano (-1519.4, -148.6) looking 351): a roofless white ruin (~5 x 4 m,
// ~2.7 m) left of centre ~14 m in, two timber utility poles (~8 m) right of centre, a sagging post-and-wire fence with
// a torn green screen along the back of the pavement.
function palmeira(cb: CB) {
  const h = 351 * Math.PI / 180, fx = Math.sin(h), fz = -Math.cos(h), rx = -fz, rz = fx, at = (f: number, r: number): P => [-1519.4 + fx * f + rx * r, -148.6 + fz * f + rz * r];
  const ruin = mats.weathered('#ece8de');
  for (const [a, b, top] of [[[14, -9], [14, -4], 2.7], [[14, -4], [18, -4], 2.5], [[18, -4], [18, -9], 2.2], [[18, -9], [14, -9], 2.6]] as [[number, number], [number, number], number][]) {
    const { F, L } = lineFrame(at(...a), at(...b)), g = cb.ground(at(...a)); cb.box(ruin, F, 0, L, -0.15, 0.15, g, g + top); cb.solid(F, 0, L, -0.15, 0.15, g, g + top); }
  const timber = paintMat('#7a6248', 0.9, 0);
  for (const [f, r] of [[6, 4.2], [24, 1.5]]) { const p = at(f, r), m = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 8.5, 8), timber); m.position.set(p[0], cb.ground(p) + 4.25, p[1]); m.castShadow = true; cb.extras.push(m); }
  const { F, L } = lineFrame(at(2.2, -6), at(2.2, 16)), g = cb.ground(at(2.2, 4));
  for (let q = 0; q <= L; q += 3.2) cb.box(timber, F, q - 0.05, q + 0.05, -0.05, 0.05, g, g + 1.2);
  for (const y of [0.4, 0.8, 1.15]) cb.box(paintMat('#8a8e90', 0.4, 0.6), F, 0, L, -0.005, 0.005, g + y, g + y + 0.01);
  cb.box(paintMat('#2f4a3a', 0.9, 0), F, 8.5, 12.5, -0.01, 0.01, g + 0.05, g + 0.6);
}

// 375903467 on Av. Município de Playa (audit round 37, pano (-927.3, -90.9) looking 245; the game drew a flat grey box):
// a derelict single-storey cottage, walls of exposed rubble stone and red brick with old render patches, three doorways
// bricked up and rendered over, a terracotta hipped roof.
function playaRuin(cb: CB) {
  const ring: P[] = [[-936.7, -90.9], [-934.5, -85.9], [-943.4, -82], [-953.3, -78.2], [-954.7, -81.3], [-956, -84.3], [-944.2, -87.6]];
  const h = house(cb, { a: [-943.4, -82], b: [-934.5, -85.9], ring, eave: 3.1, wall: mats.weathered('#a8705a'),
    bands: [1.6, 4.3, 7.4].map((q) => ({ y0: 0.4, y1: 2.5, c: '#bcb4a6', s0: q - 0.7, s1: q + 0.7, p: 0.02, mat: mats.weathered('#c4bcae') })), openings: [] });
  for (let k = 0; k < 14; k++) { const q = 0.3 + k * 0.68, y = 0.3 + ((k * 7) % 5) * 0.5; cb.box(mats.weathered(k % 3 ? '#b85a44' : '#8a7a6a'), h.F, q, q + 0.45, 0, 0.02, h.g + y, h.g + y + 0.3); }
  // the terracotta hipped roof over both wings (10 Dec: the first covered only the east wing, so the aerial roof, read
  // wrongly as flat brown, was drawn too; with both wings covered ref/index.ts oneRoof keeps only this one)
  rangeRoof(cb, h.F, 9.7, 4.6, h.g + 3.1, 1.3, 0.35, '#c06a48');
  { const { F } = lineFrame([-943.4, -82], [-953.3, -78.2]); rangeRoof(cb, F, 10.6, 5.8, h.g + 3.1, 1.3, 0.35, '#c06a48'); }
  // its east end and south side, what the street sees (round 42, pano (-927.3, -90.9) looking 245): the same rubble and
  // brick, a bricked-up doorway on each
  for (const [a, b, q] of [[[-934.5, -85.9], [-936.7, -90.9], 2.7], [[-936.7, -90.9], [-944.2, -87.6], 4.1]] as [P, P, number][])
    house(cb, { a, b, ring, mass: false, roof: false, eave: 3.1, wall: mats.weathered('#a8705a'), bands: [{ y0: 0.4, y1: 2.5, c: '#bcb4a6', s0: q - 0.7, s1: q + 0.7, p: 0.02, mat: mats.weathered('#c4bcae') }], openings: [] });
}

// The row of timber sheds on Beco do Forcado (audit rounds 23 / 44, pano (-554.6, -125.3) looking 255): the LiDAR
// footprint -2042 drawn as a grey block with three windows. Street View: a long single-storey row of vertical-board sheds
// painted in bays, salmon, pink, sage green, pink, then white, each with its louvred door or shuttered window, under one
// deep terracotta tile roof.
function forcado(cb: CB) {
  const ring: P[] = [[-565.8, -123.8], [-561.2, -105.4], [-564.1, -104.6], [-568.7, -123.1]];
  const boards = (c: string) => { const cv = document.createElement('canvas'); cv.width = cv.height = 64; const x = cv.getContext('2d')!; x.fillStyle = c; x.fillRect(0, 0, 64, 64); x.fillStyle = 'rgba(0,0,0,0.1)'; for (let i = 0; i < 64; i += 8) x.fillRect(i, 0, 1, 64);
    const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return new THREE.MeshStandardMaterial({ map: t, roughness: 0.85 }); };
  const L = Math.hypot(4.6, 18.4), pink = '#e4b4a8', lf = { c: '#f2f1ec', w: 0.06 };
  const bandAt = (s0: number, s1: number, c: string) => ({ y0: 0, y1: 2.6, c, s0, s1, p: 0.01, mat: boards(c) });
  const h = house(cb, { a: [-561.2, -105.4], b: [-565.8, -123.8], ring, eave: 2.6, wall: mats.plaster('#f2f1ec'),
    bands: [bandAt(0, 4.0, '#e8c0aa'), bandAt(4.0, 8.0, pink), bandAt(8.0, 12.8, '#c8deaa'), bandAt(12.8, 15.6, pink)],
    openings: [{ kind: 'door2', s: 1.6, w: 1.3, y0: 0.05, h: 2.1, col: '#eab8ae', fill: 'louvres', frame: lf }, { kind: 'win', s: 9.0, w: 1.2, y0: 0.9, h: 1.0, col: '#8ab4c8', fill: 'louvres', frame: lf },
      { kind: 'win', s: 13.6, w: 1.2, y0: 0.9, h: 1.0, col: '#e4a8a8', fill: 'louvres', frame: lf }] });
  rangeRoof(cb, h.F, L, 4.0, h.g + 2.6, 0.9, 0.6, '#c87040');
}

// Rua da Leitaria, the east side (round 48, pano (-1043.5, 337.9) looking 78; the machine-detected footprint -405 drawn
// as a grey single-storey house): two storeys. The north part white with brown mosaic-tile panels, a four-leaf grey
// sectional garage door and a barred door over a grey marble base, two railed balconies above; the south part white
// with yellow panels, a white roller garage door and a window, roller windows in yellow panels above. s from the north.
function leitariaEast(cb: CB) {
  const ring: P[] = [[-1031.4, 334.6], [-1029.5, 344.7], [-1036.9, 346.1], [-1040.1, 329.1], [-1026.1, 326.5], [-1027.3, 319.8], [-1023.3, 319.1], [-1020.8, 332.6]];
  const brown = tilesAt('#a8582c', 0.08), yellow = '#f0d08a', fr = { c: '#d9d7d0', w: 0.08 };
  const h = house(cb, { a: [-1040.1, 329.1], b: [-1036.9, 346.1], ring, eave: 6.3, wall: mats.plaster('#f4f4f1'), base: { y: 0.6, m: mats.stone('#c4c8ca') },
    bands: [{ y0: 0.6, y1: 2.8, c: '#a8582c', s0: 0, s1: 0.5, p: 0.02, mat: brown }, { y0: 0.6, y1: 2.8, c: '#a8582c', s0: 4.2, s1: 8.6, p: 0.02, mat: brown },
      { y0: 2.7, y1: 3.0, c: yellow, s0: 9.4, s1: 17.3, p: 0.02 }, { y0: 0.6, y1: 1.0, c: yellow, s0: 14.2, s1: 16.2, p: 0.02 }, { y0: 3.0, y1: 5.2, c: yellow, s0: 10.0, s1: 11.6, p: 0.01 }, { y0: 3.0, y1: 5.2, c: yellow, s0: 14.2, s1: 16.2, p: 0.01 }],
    openings: [{ kind: 'door2', s: 2.3, w: 3.4, y0: 0.05, h: 2.6, col: '#d9dbdc', fill: 'panels', frame: fr }, { kind: 'door', s: 7.1, w: 1.0, y0: 0.05, h: 2.4, col: '#d9dbdc', fill: 'bars', frame: fr },
      { kind: 'door2', s: 11.4, w: 2.6, y0: 0.05, h: 2.5, col: '#f2f2ee', fill: 'alu', shutter: 1, frame: fr }, { kind: 'win', s: 15.2, w: 1.3, y0: 1.1, h: 1.3, col: '#f4f4f1', fill: 'glass', cols: 2, rows: 1, frame: fr },
      { kind: 'french', s: 2.3, w: 1.4, y0: 3.2, h: 2.1, col: '#f4f4f1', fill: 'glass', cols: 2, rows: 2, frame: fr }, { kind: 'french', s: 6.3, w: 1.4, y0: 3.2, h: 2.1, col: '#f4f4f1', fill: 'glass', cols: 2, rows: 2, frame: fr },
      { kind: 'win', s: 10.8, w: 1.1, y0: 3.6, h: 1.2, col: '#efefeb', frame: fr, shutter: 0.8 }, { kind: 'win', s: 15.2, w: 1.1, y0: 3.6, h: 1.2, col: '#efefeb', frame: fr, shutter: 0.8 }],
    balconies: [{ s0: 0.2, s1: 4.3, y: 3.1, d: 0.6, rail: '#e8e8e4', edge: '#f2f2ee' }, { s0: 4.5, s1: 8.6, y: 3.1, d: 0.6, rail: '#e8e8e4', edge: '#f2f2ee' }] });
  void h;
}

const mod: RefModule = { name: 'audit-r30', ids: [375903467], dropExtras: [-482, -2042, -405], build: (cb) => { build(cb); hoarding(cb); montemor(cb); palmeira(cb); playaRuin(cb); forcado(cb); leitariaEast(cb); } };
export default mod;
