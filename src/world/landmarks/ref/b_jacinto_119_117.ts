// Rua Jacinto José de Andrade, the two houses south of the Junta de Freguesia's side door (Diogo's photos, Street
// View 2026-05; the door numbers in the photos are 119 and 117, the map's addresses say 103 and 101). Fronts on the
// 2024 LiDAR (119 stands ~0.6 m west of its map outline, 117 steps ~0.3 m east of 119).
//  - 119 (OSM 377478578): two storeys. Ground floor in dark green glossy relief tiles over a grey marble dado laid in
//    a herringbone, a window with a white roller shutter half down, the white aluminium door with its grille at the
//    north end; a column of the Junta's green brick-tiles at the junction. A balcony along the first floor: its
//    front faced in the green tiles over a dark green fascia, a black railing; the cream upper floor behind it, a
//    French window and a window, an AC unit; a deep white roof slab on top.
//  - 117 (OSM 377478579): single storey, white over a green painted plinth; green pilasters at both ends with white
//    lozenges and drops; the window, the door, the window, each in a green surround with a segmental head; a green
//    line under the cornice, the parapet with its green coping line, the tiled roof behind.
import * as THREE from 'three';
import { CB, Fr, type P, ccw, front, glassMat, paintMat, plasterMat, textTex } from './kit';
import type { RefModule } from './index';

type Hole = [number, number][];
const rect = (s0: number, s1: number, y0: number, y1: number): Hole => [[s0, y0], [s1, y0], [s1, y1], [s0, y1]];
const T = 0.3;
const lazy = <V>(f: () => V) => { let v: V | null = null; return () => (v ??= f()); };

// ---- wall lines (LiDAR 2024): 119's front from the Junta's south end; 117's a little east ----
const A: P = [-153.55, 165.6], B: P = [-151.9, 172.6];      // 119
const C: P = [-151.4, 172.7], D: P = [-150.0, 178.5];       // 117
const RING119: P[] = [A, B, [-157.7, 174.4], [-163.0, 175.8], [-164.8, 168.9], [-162.8, 168.4]];
const RING117: P[] = [C, D, [-156.2, 180.2], [-157.7, 174.4]];

function slab(cb: CB, m: THREE.Material, F: Fr, pts: [number, number][], o: number, depth: number, holes: Hole[] = []) {
  const sh = new THREE.Shape(pts.map(([s, y]) => new THREE.Vector2(s, y)));
  for (const h of holes) sh.holes.push(new THREE.Path(h.map(([s, y]) => new THREE.Vector2(s, y))));
  cb.geo(m, new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: false, curveSegments: 12 }), F, 0, o, 0);
}
const rep = (t: THREE.Texture) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };

/** The dark green glossy relief tiles (15 cm, a ring and a four-leaf rosette on each), 0.6 m per repeat. */
const reliefTile = lazy(() => new THREE.MeshStandardMaterial({ roughness: 0.22, metalness: 0.05, map: rep(textTex(256, 256, (x) => {
  for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) {
    const x0 = c * 64, y0 = r * 64, g = 0.85 + ((r * 7 + c * 3) % 5) * 0.06;
    x.fillStyle = `rgb(${Math.round(33 * g)},${Math.round(80 * g)},${Math.round(38 * g)})`; x.fillRect(x0, y0, 64, 64);
    x.strokeStyle = 'rgba(150,200,140,0.35)'; x.lineWidth = 2;
    x.beginPath(); x.arc(x0 + 32, y0 + 32, 22, 0, 7); x.stroke();
    for (let k = 0; k < 4; k++) { const a = (k * Math.PI) / 2; x.beginPath(); x.ellipse(x0 + 32 + Math.cos(a) * 10, y0 + 32 + Math.sin(a) * 10, 7, 4, a, 0, 7); x.stroke(); }
    x.strokeStyle = 'rgba(10,30,15,0.8)'; x.lineWidth = 2; x.strokeRect(x0 + 1, y0 + 1, 62, 62);
  }
})) }));
/** Grey veined marble in a herringbone (the dado). */
const herring = lazy(() => new THREE.MeshStandardMaterial({ roughness: 0.4, metalness: 0.05, map: rep(textTex(256, 128, (x) => {
  x.fillStyle = '#8f969a'; x.fillRect(0, 0, 256, 128);
  for (let c = 0; c < 8; c++) {
    x.save(); x.translate(c * 32 + 16, 64); x.rotate(c % 2 ? 0.5 : -0.5);
    const g = x.createLinearGradient(-20, -70, 20, 70); g.addColorStop(0, '#a9b0b4'); g.addColorStop(0.5, '#7d858a'); g.addColorStop(1, '#b4babd');
    x.fillStyle = g; x.fillRect(-15, -80, 30, 160); x.strokeStyle = 'rgba(60,64,68,0.6)'; x.lineWidth = 2; x.strokeRect(-15, -80, 30, 160);
    x.restore();
  }
})) }));
const brickTile = lazy(() => new THREE.MeshStandardMaterial({ roughness: 0.25, metalness: 0.05, map: rep(textTex(256, 256, (x) => {
  x.fillStyle = '#d6dacd'; x.fillRect(0, 0, 256, 256);
  for (let r = 0; r < 8; r++) for (let c = -1; c < 4; c++) { const x0 = c * 85 + (r % 2) * 42 + 3, y0 = r * 32 + 3; x.fillStyle = r % 3 ? '#2d7a46' : '#33864f'; x.fillRect(x0, y0, 79, 26); }
})) }));
const shutterWhite = lazy(() => new THREE.MeshStandardMaterial({ roughness: 0.5, metalness: 0.1, map: textTex(64, 128, (x) => {
  x.fillStyle = '#eeeee9'; x.fillRect(0, 0, 64, 128); for (let y = 0; y < 128; y += 6) { x.fillStyle = '#cfcfc9'; x.fillRect(0, y, 64, 1); }
}) }));

function sash(cb: CB, F: Fr, s: number, y: number, w: number, h: number, frame: THREE.Material, cols: number, rows: number, glass: THREE.Material, d = 0.18) {
  cb.box(glass, F, s - w / 2, s + w / 2, -d - 0.01, -d, y, y + h);
  const ft = 0.06, o0 = -d - 0.02, o1 = -d + 0.035;
  cb.box(frame, F, s - w / 2, s - w / 2 + ft, o0, o1, y, y + h); cb.box(frame, F, s + w / 2 - ft, s + w / 2, o0, o1, y, y + h);
  cb.box(frame, F, s - w / 2, s + w / 2, o0, o1, y, y + ft); cb.box(frame, F, s - w / 2, s + w / 2, o0, o1, y + h - ft, y + h);
  for (let i = 1; i < cols; i++) { const ss = s - w / 2 + (w * i) / cols; cb.box(frame, F, ss - 0.025, ss + 0.025, o0, o1, y, y + h); }
  for (let j = 1; j < rows; j++) { const yy = y + (h * j) / rows; cb.box(frame, F, s - w / 2, s + w / 2, o0, o1 - 0.01, yy - 0.016, yy + 0.016); }
}

// ======================================================================= 119
function build119(cb: CB) {
  const ring = ccw(RING119);
  const { F, L } = front(B, A, ring);                // s from the south end north (out = east); m(s) = from the Junta
  const m = (v: number) => L - v;
  const g = cb.base(ring), y = (v: number) => g + v;
  const tile = reliefTile(), marble = herring(), cream = plasterMat('#efe6cc'), white = paintMat('#f3f2ee', 0.7, 0);
  cb.b.setUV(tile, 0.6); cb.b.setUV(marble, 0.6);
  const alu = paintMat('#e9e9e5', 0.35, 0.4), glass = glassMat('#303a42');
  const G1 = 2.95, TOP = 6.4;
  cb.mass(paintMat('#e7e3d8', 0.9, 0), ccw([F.W(0, -T), F.W(L, -T), ...RING119.slice(2)]), y(-0.5), y(TOP));
  // ground floor: door at the north end, the window
  const door: [number, number] = [m(1.85), m(0.95)], win: [number, number] = [m(4.45), m(3.0)];
  slab(cb, tile, F, [[0, y(0.62)], [m(0.55), y(0.62)], [m(0.55), y(G1)], [0, y(G1)]], -T, T, [rect(door[0], door[1], y(0.62), y(2.75)), rect(win[0], win[1], y(1.25), y(2.35))]);
  cb.box(marble, F, 0, m(0.55), -T, 0.01, y(-0.4), y(0.62));
  cb.box(marble, F, door[0], door[1], -T, 0.01, y(-0.4), y(0.12));                                 // the door step
  cb.solid(F, 0, L, -T, 0, y(-0.5), y(TOP));
  // the Junta's brick-tile column at the junction
  cb.box(brickTile(), F, m(0.55), L, -T, 0.03, y(0.0), y(5.0)); cb.b.setUV(brickTile(), 0.6);
  // the door: white aluminium with a grille, set back
  const dk = paintMat('#1b1a19', 0.9, 0);
  cb.box(dk, F, door[0], door[1], -0.24, -0.23, y(0.12), y(2.75));
  cb.box(alu, F, door[0] + 0.02, door[1] - 0.02, -0.22, -0.18, y(0.12), y(2.7));
  for (let i = 1; i < 6; i++) { const ss = door[0] + ((door[1] - door[0]) * i) / 6; cb.box(paintMat('#5c5f61', 0.4, 0.6), F, ss - 0.015, ss + 0.015, -0.18, -0.16, y(1.2), y(2.55)); }
  for (const yy of [1.2, 1.85, 2.55]) cb.box(paintMat('#5c5f61', 0.4, 0.6), F, door[0] + 0.05, door[1] - 0.05, -0.18, -0.16, y(yy - 0.02), y(yy + 0.02));
  cb.box(glassMat('#b9c3c8'), F, door[0] + 0.08, door[1] - 0.08, -0.2, -0.19, y(1.2), y(2.55));
  // the window: white frame, the roller shutter half down
  cb.box(white, F, win[0] - 0.08, win[1] + 0.08, -0.01, 0.04, y(1.17), y(1.25));
  sash(cb, F, (win[0] + win[1]) / 2, y(1.25), win[1] - win[0], 1.1, alu, 2, 1, glass);
  cb.box(shutterWhite(), F, win[0], win[1], -0.12, -0.1, y(1.75), y(2.35));
  cb.box(white, F, win[0] - 0.05, win[1] + 0.05, -0.01, 0.05, y(2.35), y(2.42));
  // the balcony: slab, its front faced in the green tiles over a dark green fascia, a black railing
  const bd = 0.9;
  cb.box(paintMat('#1f4f33', 0.5, 0.05), F, 0, m(0.6), 0, bd, y(G1), y(G1 + 0.16));
  cb.box(tile, F, 0, m(0.6), bd - 0.04, bd, y(G1 + 0.16), y(G1 + 0.62));
  cb.box(tile, F, m(0.64), m(0.6), 0, bd, y(G1 + 0.16), y(G1 + 0.62)); cb.box(tile, F, 0, 0.04, 0, bd, y(G1 + 0.16), y(G1 + 0.62));
  cb.box(paintMat('#e9e6dc', 0.8, 0), F, 0.04, m(0.64), 0, bd - 0.04, y(G1 + 0.16), y(G1 + 0.6));
  cb.solid(F, 0, m(0.6), 0, bd, y(G1), y(G1 + 1.6));
  const rail = paintMat('#1d1f22', 0.45, 0.5);
  cb.box(rail, F, 0, m(0.6), bd - 0.05, bd - 0.01, y(G1 + 1.55), y(G1 + 1.6));
  for (let s = 0.05; s < m(0.6); s += 0.12) cb.box(rail, F, s - 0.008, s + 0.008, bd - 0.04, bd - 0.025, y(G1 + 0.62), y(G1 + 1.56));
  // the upper floor: cream wall set back, a French window, a window, an AC unit; the deep roof slab
  slab(cb, cream, F, [[0, y(G1)], [L, y(G1)], [L, y(TOP)], [0, y(TOP)]], -T, T, [rect(m(2.6), m(1.6), y(G1 + 0.62), y(G1 + 2.75)), rect(m(5.6), m(4.6), y(G1 + 1.3), y(G1 + 2.5))]);
  sash(cb, F, m(2.1), y(G1 + 0.62), 1.0, 2.13, alu, 2, 1, glass);
  sash(cb, F, m(5.1), y(G1 + 1.3), 1.0, 1.2, alu, 2, 1, glass);
  cb.box(shutterWhite(), F, m(2.6), m(1.6), -0.12, -0.1, y(G1 + 2.2), y(G1 + 2.75));
  cb.box(paintMat('#e7e7e3', 0.5, 0.1), F, m(4.2), m(3.4), 0, 0.3, y(G1 + 1.9), y(G1 + 2.45));
  cb.cyl(paintMat('#3d4042', 0.6, 0.3), F, m(3.7), 0.305, 0.18, 0.18, y(G1 + 1.95), y(G1 + 2.4), 14);
  cb.box(white, F, -0.05, L + 0.05, -T, 0.55, y(TOP - 0.25), y(TOP));
  cb.mass(paintMat('#bdb8ad', 0.95, 0), ring, y(TOP - 0.02), y(TOP + 0.01), false);
}

// ======================================================================= 117
function build117(cb: CB) {
  const ring = ccw(RING117);
  const { F, L } = front(D, C, ring);                // s from the south end north (out = east)
  const g = cb.base(ring), y = (v: number) => g + v;
  const wallM = plasterMat('#f5f4ef'), green = paintMat('#56b27f', 0.75, 0), greenDk = paintMat('#2f6f4a', 0.6, 0.05);
  const white = paintMat('#f4f3ee', 0.7, 0), alu = paintMat('#f0f0ec', 0.4, 0.2), glass = glassMat('#303a42');
  const EAVE = 4.3, PAR = 4.9;
  // window, door, window (segmental heads)
  // (north -> south in the photo: window, door, window; s here runs south -> north)
  const ops: [number, number, number, number][] = [[L - 4.45, 0.95, 1.05, 2.35], [L - 2.85, 0.95, 0.12, 2.6], [L - 1.25, 0.95, 1.05, 2.35]];   // s, w, y0, h
  const head = (s: number, w: number, y0: number, h: number): Hole => {
    const pts: Hole = [[s - w / 2, y0], [s + w / 2, y0], [s + w / 2, y0 + h - 0.12]];
    for (let i = 1; i < 8; i++) { const t = i / 8; pts.push([s + w / 2 - w * t, y0 + h - 0.12 + Math.sin(t * Math.PI) * 0.12]); }
    pts.push([s - w / 2, y0 + h - 0.12]);
    return pts;
  };
  cb.mass(paintMat('#e7e3d8', 0.9, 0), ccw([F.W(0, -T), F.W(L, -T), ...RING117.slice(2)]), y(-0.5), y(EAVE));
  slab(cb, wallM, F, [[0, y(-0.4)], [L, y(-0.4)], [L, y(PAR)], [0, y(PAR)]], -T, T, ops.map(([s, w, y0, h]) => head(s, w, y(y0), h)));
  cb.solid(F, 0, L, -T, 0, y(-0.5), y(PAR));
  cb.box(green, F, -0.01, L + 0.01, -0.01, 0.02, y(-0.3), y(0.55));                                   // green plinth
  // the pilasters at both ends: green, a white lozenge and a white drop on each
  for (const s0 of [0, L - 0.45]) {
    cb.box(green, F, s0, s0 + 0.45, -0.01, 0.07, y(0.55), y(EAVE));
    cb.box(white, F, s0 + 0.13, s0 + 0.32, 0.07, 0.08, y(2.8), y(3.6));
    cb.geo(white, new THREE.BoxGeometry(0.16, 0.16, 0.02).rotateZ(Math.PI / 4), F, s0 + 0.225, 0.08, y(3.95));
    cb.box(white, F, s0 + 0.13, s0 + 0.32, 0.07, 0.08, y(1.0), y(2.4));
  }
  // green surrounds with segmental heads, white sills; the windows and the door
  for (const [s, w, y0, h] of ops) {
    const sw = 0.14;
    cb.box(green, F, s - w / 2 - sw, s - w / 2, -0.01, 0.05, y(y0), y(y0 + h));
    cb.box(green, F, s + w / 2, s + w / 2 + sw, -0.01, 0.05, y(y0), y(y0 + h));
    const arcG = new THREE.TorusGeometry(w / 2 + sw / 2, sw / 2, 4, 16, Math.PI).scale(1, 0.3, 1);
    cb.geo(green, arcG, F, s, 0.0, y(y0 + h - 0.12));
    if (y0 > 0.5) cb.box(white, F, s - w / 2 - 0.08, s + w / 2 + 0.08, -0.01, 0.07, y(y0 - 0.07), y(y0));
  }
  sash(cb, F, L - 1.25, y(1.05), 0.95, 2.2, alu, 2, 3, glass, 0.15);
  sash(cb, F, L - 4.45, y(1.05), 0.95, 2.2, alu, 2, 3, glass, 0.15);
  // the door: dark green panelled, a glazed lattice light in its top
  cb.box(paintMat('#1b1a19', 0.9, 0), F, L - 3.325, L - 2.375, -0.22, -0.21, y(0.12), y(2.6));
  cb.box(greenDk, F, L - 3.31, L - 2.39, -0.2, -0.16, y(0.12), y(2.55));
  cb.box(glassMat('#9fb0b6'), F, L - 3.1, L - 2.6, -0.16, -0.155, y(1.7), y(2.35));
  for (const yy of [0.4, 1.05]) cb.box(paintMat('#265d3e', 0.6, 0.05), F, L - 3.2, L - 2.5, -0.16, -0.14, y(yy), y(yy + 0.45));
  // the cornice line, the parapet's green coping line
  cb.box(white, F, -0.05, L + 0.05, -0.01, 0.12, y(EAVE), y(EAVE + 0.14));
  cb.box(green, F, -0.05, L + 0.05, -0.01, 0.13, y(EAVE - 0.08), y(EAVE));
  cb.box(green, F, -0.05, L + 0.05, -0.18, 0.06, y(PAR - 0.08), y(PAR));
  cb.mass(paintMat('#bdb8ad', 0.95, 0), ring, y(EAVE - 0.02), y(EAVE + 0.01), false);
}

const mod: RefModule = {
  name: 'jacinto-119-117',
  ids: [377478578, 377478579],
  build: (cb) => { build119(cb); build117(cb); },
};
export default mod;
