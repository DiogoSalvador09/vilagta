// Junta de Freguesia de Vila Real de Santo António (OSM 377478576, with 377497697, the bit of it the map draws
// separately round its side door): the white single-storey corner house on Rua General Humberto Delgado x Rua
// Jacinto José de Andrade, from Diogo's photos (Street View 2026-05, 2019-08, 2018-08; the Look Around 2019 views
// indexed to it show the yellow arcade house across the street). Wall lines: the align.json north and east fronts,
// which the 2024 LiDAR confirms (5.1 m to the coping, 6 m at the roof boxes).
//  - Humberto Delgado front (east -> west): a narrow window in a limestone frame, the glazed notice board, the main
//    door (green glazed double door in a heavy limestone surround) under "JUNTA DE FREGUESIA" in raised stone letters
//    and the parish arms, then the big window with its green roller shutter down, in a thick limestone frame over a
//    panel of green glazed tiles laid like bricks; two white flagpoles over the door.
//  - Jacinto José de Andrade front (north -> south): four arched windows (white casements, green lattice fanlights)
//    over a strip of the green tiles and a limestone band with a scalloped edge; the two plaques (the parish arms, the
//    EU-funds board), the side door with the wall lantern beside it, the tall narrow window; the red ramp with its
//    steel handrails along the front up to the side door.
//  - All round: limestone plinth, a moulded cornice, a parapet with a green glazed coping, small vents under it.
import * as THREE from 'three';
import { CB, Fr, type P, ccw, front, glassMat, paintMat, plasterMat, stoneMat, textTex } from './kit';
import { letters } from '../civicKit';
import type { RefModule } from './index';

type Hole = [number, number][];
const rect = (s0: number, s1: number, y0: number, y1: number): Hole => [[s0, y0], [s1, y0], [s1, y1], [s0, y1]];
const arch = (s: number, w: number, y0: number, ys: number): Hole => {
  const r = w / 2, pts: Hole = [[s - r, y0], [s + r, y0], [s + r, ys]];
  for (let i = 1; i < 16; i++) { const a = (i / 16) * Math.PI; pts.push([s + r * Math.cos(a), ys + r * Math.sin(a)]); }
  pts.push([s - r, ys]);
  return pts;
};
const T = 0.32;                                   // wall thickness at the openings
const lazy = <V>(f: () => V) => { let v: V | null = null; return () => (v ??= f()); };

// ---- the wall lines (align.json, LiDAR-checked) ----
const W: P = [-169.9, 158.0];                     // the north front's west end (party wall with Humberto Delgado 53)
const E: P = [-156.6, 154.4];                     // the corner
const S: P = [-153.55, 165.6];                    // the east front's south end (Jacinto José de Andrade 103)
const RING: P[] = [W, E, S, [-162.8, 168.4], [-163.8, 163.6], [-168.1, 164.7]];

function slab(cb: CB, m: THREE.Material, F: Fr, pts: [number, number][], o: number, depth: number, holes: Hole[] = []) {
  const sh = new THREE.Shape(pts.map(([s, y]) => new THREE.Vector2(s, y)));
  for (const h of holes) sh.holes.push(new THREE.Path(h.map(([s, y]) => new THREE.Vector2(s, y))));
  cb.geo(m, new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: false, curveSegments: 16 }), F, 0, o, 0);
}

/** Green glazed tiles laid like bricks (0.6 m per repeat): ~20 x 7.5 cm, glossy, a little uneven in colour. */
const tileGreen = lazy(() => {
  const t = textTex(256, 256, (x) => {
    x.fillStyle = '#d6dacd'; x.fillRect(0, 0, 256, 256);
    let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (let r = 0; r < 8; r++) for (let c = -1; c < 4; c++) {
      const x0 = c * 85 + (r % 2) * 42 + 3, y0 = r * 32 + 3;
      const g = 0.85 + rnd() * 0.3;
      x.fillStyle = `rgb(${Math.round(38 * g)},${Math.round(122 * g)},${Math.round(70 * g)})`; x.fillRect(x0, y0, 79, 26);
      x.fillStyle = 'rgba(255,255,255,0.18)'; x.fillRect(x0 + 2, y0 + 2, 75, 5);
    }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;               // the batch maps it in world metres (setUV 0.6)
  const m = new THREE.MeshStandardMaterial({ map: t, roughness: 0.25, metalness: 0.05 });
  return m;
});
const shutterGreen = lazy(() => new THREE.MeshStandardMaterial({ roughness: 0.55, metalness: 0.2, map: textTex(64, 256, (x) => {
  x.fillStyle = '#1f5b3b'; x.fillRect(0, 0, 64, 256);
  for (let y = 0; y < 256; y += 8) { x.fillStyle = '#174a2f'; x.fillRect(0, y, 64, 2); x.fillStyle = '#2b7049'; x.fillRect(0, y + 2, 64, 1); }
}) }));
const lattice = lazy(() => new THREE.MeshStandardMaterial({ transparent: true, alphaTest: 0.4, roughness: 0.6, side: THREE.DoubleSide, map: textTex(256, 128, (x) => {
  x.clearRect(0, 0, 256, 128); x.strokeStyle = '#1e5a3a'; x.lineWidth = 6;
  x.beginPath(); x.arc(128, 128, 122, Math.PI, 0); x.stroke();
  for (let k = -12; k < 14; k++) { x.beginPath(); x.moveTo(k * 20, 128); x.lineTo(k * 20 + 128, 0); x.stroke(); x.beginPath(); x.moveTo(k * 20, 128); x.lineTo(k * 20 - 128, 0); x.stroke(); }
  x.globalCompositeOperation = 'destination-in'; x.beginPath(); x.arc(128, 128, 125, Math.PI, 0); x.fill();
}) }));
const armsTex = lazy(() => textTex(256, 320, (x) => {
  // the parish arms in relief: crown, shield with a ship and waves, a scroll; stone on stone (shadow lines)
  x.clearRect(0, 0, 256, 320);
  const stone = '#d7c7a2', dark = 'rgba(90,70,40,0.55)';
  x.fillStyle = stone; x.strokeStyle = dark; x.lineWidth = 4;
  x.beginPath(); x.moveTo(60, 70); for (let i = 0; i <= 5; i++) { x.lineTo(60 + i * 27, i % 2 ? 40 : 70); } x.lineTo(196, 90); x.lineTo(60, 90); x.closePath(); x.fill(); x.stroke();
  x.beginPath(); x.moveTo(50, 100); x.lineTo(206, 100); x.lineTo(206, 200); x.quadraticCurveTo(206, 270, 128, 300); x.quadraticCurveTo(50, 270, 50, 200); x.closePath(); x.fill(); x.stroke();
  x.beginPath(); x.moveTo(80, 190); x.lineTo(176, 190); x.lineTo(160, 215); x.lineTo(96, 215); x.closePath(); x.stroke();
  x.beginPath(); x.moveTo(128, 120); x.lineTo(128, 188); x.moveTo(128, 125); x.lineTo(165, 180); x.lineTo(128, 180); x.stroke();
  for (let k = 0; k < 3; k++) { x.beginPath(); for (let i = 0; i <= 8; i++) x.lineTo(72 + i * 14, 235 + k * 14 + (i % 2) * 6); x.stroke(); }
}));
const plaqueArms = lazy(() => textTex(200, 240, (x) => {
  x.fillStyle = '#f4f4f0'; x.fillRect(0, 0, 200, 240); x.strokeStyle = '#c9c9c4'; x.lineWidth = 6; x.strokeRect(3, 3, 194, 234);
  x.fillStyle = '#2f8a3e'; x.beginPath(); x.moveTo(55, 50); x.lineTo(145, 50); x.lineTo(145, 120); x.quadraticCurveTo(145, 160, 100, 175); x.quadraticCurveTo(55, 160, 55, 120); x.closePath(); x.fill();
  x.fillStyle = '#e8c33c'; x.fillRect(70, 30, 60, 16); x.fillStyle = '#ffffff'; x.fillRect(80, 85, 40, 30);
  x.fillStyle = '#333'; x.font = 'bold 15px Arial'; x.textAlign = 'center'; x.fillText('JUNTA DE FREGUESIA', 100, 205); x.font = '12px Arial'; x.fillText('V. R. S. ANTÓNIO', 100, 222);
}));
const plaqueEU = lazy(() => textTex(240, 160, (x) => {
  x.fillStyle = '#ffffff'; x.fillRect(0, 0, 240, 160); x.fillStyle = '#1d4f9c'; x.fillRect(0, 0, 240, 40); x.fillRect(0, 128, 240, 32);
  x.fillStyle = '#f2c41c'; for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; x.beginPath(); x.arc(30 + 12 * Math.cos(a), 20 + 12 * Math.sin(a), 2.2, 0, 7); x.fill(); }
  x.fillStyle = '#1d4f9c'; for (let r = 0; r < 4; r++) x.fillRect(20, 55 + r * 16, 200 - r * 30, 7);
}));
const postersTex = lazy(() => textTex(256, 300, (x) => {
  x.fillStyle = '#e8e6df'; x.fillRect(0, 0, 256, 300);
  const cs = ['#f2f2f2', '#d9e8f5', '#fff3c2', '#f6d9d0', '#ffffff', '#e0f0d8'];
  let seed = 3; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 7; i++) { const w = 70 + rnd() * 50, h = 80 + rnd() * 60, px = rnd() * (256 - w), py = rnd() * (300 - h); x.fillStyle = cs[i % cs.length]; x.fillRect(px, py, w, h); x.fillStyle = 'rgba(40,40,60,0.6)'; for (let l = 0; l < 6; l++) x.fillRect(px + 8, py + 12 + l * 11, w - 16 - (l % 3) * 10, 4); }
}));

function build(cb: CB) {
  const ring = ccw(RING);
  const { F: FN, L: LN } = front(E, W, ring);          // Humberto Delgado: s from the corner west
  const { F: FE, L: LE } = front(S, E, ring);          // Jacinto José de Andrade: s from the south end north
  const g0 = cb.base(ring);
  const y = (v: number) => g0 + v;
  const wallM = plasterMat('#f7f6f1'), lime = stoneMat('#e0cfa8'), limeLt = stoneMat('#e6d9bd');
  const tiles = tileGreen(); cb.b.setUV(tiles, 0.6);
  const white = paintMat('#f4f3ee', 0.7, 0), frameW = paintMat('#f1f1ec', 0.45, 0.1), glass = glassMat('#2b3640');
  const CORN = 4.4, PAR = 5.05;

  // ---- the house: walls with real openings, a flat roof inside the parapet ----
  // the inside volume stops T behind the two fronts (the fronts are their own walls, with the openings cut through)
  cb.mass(paintMat('#eeede8', 0.9, 0), ccw([FN.W(LN, -T), FN.W(T, -T), FE.W(0, -T), ...RING.slice(3)]), y(-0.5), y(CORN - 0.02));
  // north front openings (s from the corner; positions from a two-photo camera fit, 2018-08 + 2026-05): three arched
  // windows, the narrow window, the main door, the big window
  const nArch = [0.95, 2.6, 4.25];
  const nHoles = [...nArch.map((t) => arch(t, 1.1, y(1.25), y(2.5))), rect(5.1, 5.6, y(1.0), y(2.35)), rect(7.65, 8.85, y(0.3), y(2.7)), rect(10.81, 12.22, y(1.2), y(2.7))];
  slab(cb, wallM, FN, [[0, y(-0.5)], [LN, y(-0.5)], [LN, y(CORN)], [0, y(CORN)]], -T, T + 0.01, nHoles);
  // east front openings (s from the south end): the tall narrow window, the side door, four arched windows
  const t2s = (t: number) => LE - t;                  // distance from the corner -> s
  const archT = [1.3, 3.05, 4.8, 6.55];
  const eHoles = [rect(t2s(10.95) - 0.3, t2s(10.95) + 0.3, y(0.6), y(2.6)), rect(t2s(9.3) - 0.62, t2s(9.3) + 0.62, y(0.22), y(2.72)), ...archT.map((t) => arch(t2s(t), 1.1, y(1.25), y(2.5)))];
  slab(cb, wallM, FE, [[0, y(-0.5)], [LE, y(-0.5)], [LE, y(CORN)], [0, y(CORN)]], -T, T + 0.01, eHoles);
  for (const [F, L] of [[FN, LN], [FE, LE]] as const) {
    cb.solid(F, 0, L, -T, 0, y(-0.5), y(PAR));
    cb.box(lime, F, -0.02, F === FN ? 12.45 : L + 0.02, -0.01, 0.05, y(-0.3), y(0.5));       // rough limestone plinth
    // cornice, parapet, the green glazed coping, small vents under the cornice
    cb.box(white, F, -0.06, L + 0.06, -0.01, 0.1, y(CORN), y(CORN + 0.14));
    cb.box(white, F, -0.1, L + 0.1, -0.01, 0.16, y(CORN + 0.14), y(CORN + 0.24));
    cb.box(wallM, F, 0, L, -0.22, 0.02, y(CORN + 0.24), y(PAR));
    // the eave: a sloped run of green glazed roof tiles (two stepped courses), round-nosed at the edge
    const gt = paintMat('#2f7d4c', 0.3, 0.05);
    cb.box(gt, F, -0.12, L + 0.12, -0.3, 0.2, y(PAR - 0.02), y(PAR + 0.07));
    cb.box(gt, F, -0.1, L + 0.1, -0.3, 0.05, y(PAR + 0.07), y(PAR + 0.16));
    const nib = new THREE.CylinderGeometry(0.055, 0.055, 0.12, 8).rotateX(Math.PI / 2);
    for (let s = 0.05; s < L; s += 0.21) cb.geo(gt, nib, F, s, 0.16, y(PAR + 0.0));
  }
  cb.mass(paintMat('#bdb8ad', 0.95, 0), ccw(RING), y(CORN - 0.05), y(CORN), false);       // the roof deck
  for (const t of archT) cb.box(paintMat('#3b3a37', 0.9, 0), FE, t2s(t) - 0.07, t2s(t) + 0.07, -0.05, 0.005, y(3.62), y(3.85));
  for (const s of [0.95, 2.6, 4.25, 11.5]) cb.box(paintMat('#3b3a37', 0.9, 0), FN, s - 0.07, s + 0.07, -0.05, 0.005, y(3.62), y(3.85));

  // ---- Humberto Delgado front ----
  // the arched windows at the corner end, over the green tile strip and the scalloped limestone band (as round the corner)
  archRow(cb, FN, nArch, y, lime, tiles, white, frameW, glass, 0.35, 4.85);
  // the narrow window (green roller shutter half down) in a limestone frame, the glazed notice board beside it
  frameAround(cb, lime, FN, 5.35, y(1.0), 0.5, 1.35, 0.12, 0.05, true);
  sash(cb, FN, 5.35, y(1.0), 0.5, 1.35, frameW, 1, 3, 0, glass);
  cb.box(shutterGreen(), FN, 5.1, 5.6, -0.12, -0.1, y(1.75), y(2.35));
  cb.box(paintMat('#1e4a33', 0.5, 0.2), FN, 5.72, 6.22, 0, 0.08, y(1.05), y(2.15));
  cb.plane(postersTex(), FN, 5.97, 0.065, y(1.6), 0.42, 1.0);
  cb.box(glassMat('#9fb2bb'), FN, 5.76, 6.18, 0.075, 0.08, y(1.09), y(2.11));
  // the main door: deep limestone surround with its reveal, two steps, the green glazed double door
  frameAround(cb, lime, FN, 8.25, y(0.3), 1.2, 2.4, 0.42, 0.12, false);
  cb.box(lime, FN, 8.25 - 1.08, 8.25 + 1.08, -0.01, 0.17, y(2.98), y(3.08));
  for (const [o1, yy] of [[0.55, 0.15], [0.3, 0.3]] as const) cb.box(limeLt, FN, 8.25 - 0.85 + (yy > 0.2 ? 0.15 : 0), 8.25 + 0.85 - (yy > 0.2 ? 0.15 : 0), -T, o1, y(-0.1), y(yy));
  leafDoor(cb, FN, 8.25, y(0.3), 1.2, 2.4, '#1e4a34', glass);
  // "JUNTA DE FREGUESIA" in raised stone letters, the parish arms over it
  const lt = letters('JUNTA DE FREGUESIA', { color: '#cdb98d', font: 'bold {px}px "Times New Roman", serif', w: 1024, h: 96, shadow: 'rgba(70,55,30,0.7)' });
  cb.plane(lt, FN, 8.25, 0.03, y(3.3), 2.3, 0.22, { transparent: true });
  cb.plane(armsTex(), FN, 8.25, 0.04, y(3.9), 0.6, 0.75, { transparent: true });
  // the plaque and the meter boxes between the door and the big window
  cb.box(paintMat('#eeeeea', 0.5, 0.1), FN, 9.55, 9.95, 0, 0.02, y(1.9), y(2.25));
  cb.box(paintMat('#e5e4df', 0.6, 0.1), FN, 9.6, 9.85, 0, 0.06, y(1.25), y(1.55));
  cb.box(paintMat('#e5e4df', 0.6, 0.1), FN, 9.55, 9.95, 0, 0.06, y(0.5), y(0.82));
  // the big window: limestone frame, the green roller shutter down; its stone sill runs on as a ledge over the tiles
  frameAround(cb, lime, FN, 11.515, y(1.2), 1.41, 1.5, 0.18, 0.08, false);
  cb.box(shutterGreen(), FN, 10.81, 12.22, -0.12, -0.1, y(1.2), y(2.7));
  cb.box(lime, FN, 10.55, LN, -0.01, 0.14, y(1.08), y(1.2));
  cb.box(tiles, FN, 12.45, LN - 0.02, -0.01, 0.025, y(0.02), y(1.08));
  // three white flagpoles slanting out over the door
  const poleM = paintMat('#eceeef', 0.4, 0.5);
  for (const s of [7.6, 8.3, 9.0]) pole(cb, poleM, FN, s, y(4.35), 3.0, 0.55);
  // the white pyramid pinnacles on the eave
  for (const s of [6.4, 10.0]) pinnacle(cb, white, FN, s, y(PAR + 0.05));

  // ---- Jacinto José de Andrade front ----
  archRow(cb, FE, archT.map(t2s), y, lime, tiles, white, frameW, glass, t2s(7.15), t2s(0.7));
  // the plaques: the parish arms and the EU-funds board
  cb.plane(plaqueArms(), FE, t2s(7.6), 0.02, y(1.7), 0.5, 0.6);
  cb.plane(plaqueEU(), FE, t2s(8.25), 0.02, y(1.75), 0.5, 0.34);
  // the side door: limestone surround, green glazed double door over a step
  frameAround(cb, lime, FE, t2s(9.3), y(0.22), 1.24, 2.5, 0.18, 0.08, false);
  leafDoor(cb, FE, t2s(9.3), y(0.22), 1.24, 2.5, '#1e4a34', glass);
  // the tall narrow window
  frameAround(cb, lime, FE, t2s(10.95), y(0.6), 0.6, 2.0, 0.13, 0.05, true);
  sash(cb, FE, t2s(10.95), y(0.6), 0.6, 2.0, frameW, 1, 4, 0, glass);
  // the ramp: red concrete up along the front to the side door, steel handrails on posts at its edge
  const red = paintMat('#a8412f', 0.85, 0), steel = paintMat('#c7cacc', 0.3, 0.85);
  const r0 = t2s(8.6), r1 = t2s(2.4), N = 10;
  for (let i = 0; i < N; i++) {
    const s0 = r0 + ((r1 - r0) * i) / N, s1 = r0 + ((r1 - r0) * (i + 1)) / N, h = 0.22 * (1 - (i + 0.5) / N);
    cb.box(red, FE, s0, s1, 0, 1.25, y(-0.2), y(h));
    cb.solid(FE, s0, s1, 0, 1.25, y(-0.2), y(h));
  }
  cb.box(red, FE, t2s(10.0), r0, 0, 1.25, y(-0.2), y(0.22));                               // the landing at the door
  for (let s = r1; s <= t2s(9.95) + 0.01; s += (t2s(9.95) - r1) / 5) {
    const h = 0.22 * Math.min(1, Math.max(0, (s - r1) / (r0 - r1)));
    cb.cyl(steel, FE, s, 1.22, 0.025, 0.025, y(h - 0.1), y(h + 0.95), 8);
  }
  for (const yy of [0.5, 0.92]) rail(cb, steel, FE, r1, t2s(9.95), 1.22, (s) => y(0.22 * Math.min(1, Math.max(0, (s - r1) / (r0 - r1))) + yy));
}

/** A row of arched windows (white casements, green lattice fanlights) over the green tile strip and the limestone band
 *  with the scalloped edge, between s0 and s1. */
function archRow(cb: CB, F: Fr, centres: number[], y: (v: number) => number, lime: THREE.Material, tiles: THREE.Material, white: THREE.Material, frameW: THREE.Material, glass: THREE.Material, s0: number, s1: number) {
  const a0 = Math.min(s0, s1), a1 = Math.max(s0, s1);
  cb.box(tiles, F, a0, a1, -0.01, 0.025, y(0.92), y(1.25));
  cb.box(lime, F, a0 - 0.05, a1 + 0.05, -0.01, 0.07, y(0.8), y(0.92));
  const half = new THREE.CylinderGeometry(0.11, 0.11, 0.06, 12, 1, false, -Math.PI / 2, Math.PI).rotateX(Math.PI / 2);
  for (let s = a0 + 0.13; s < a1 - 0.05; s += 0.26) cb.geo(lime, half, F, s, 0.04, y(0.8));
  for (const s of centres) {
    cb.box(white, F, s - 0.62, s + 0.62, -0.02, 0.06, y(1.19), y(1.25));
    sash(cb, F, s, y(1.25), 1.1, 1.25, frameW, 2, 3, 0, glass);
    cb.plane(lattice(), F, s, -0.2, y(2.5) + 0.275, 1.1, 0.55, { transparent: true });
    cb.box(frameW, F, s - 0.55, s + 0.55, -0.24, -0.17, y(2.46), y(2.52));
  }
}

/** A white pyramid pinnacle on a square plinth. */
function pinnacle(cb: CB, m: THREE.Material, F: Fr, s: number, y: number) {
  cb.box(m, F, s - 0.16, s + 0.16, -0.22, 0.1, y, y + 0.3);
  const g = new THREE.ConeGeometry(0.17, 0.75, 4).rotateY(Math.PI / 4);
  cb.geo(m, g, F, s, -0.06, y + 0.3 + 0.375);
}

/** A frame round an opening: jambs, head (and a sill), proud of the wall. */
function frameAround(cb: CB, m: THREE.Material, F: Fr, s: number, y0: number, w: number, h: number, sw: number, p: number, sill: boolean) {
  const s0 = s - w / 2, s1 = s + w / 2;
  cb.box(m, F, s0 - sw, s0, -0.01, p, y0, y0 + h + sw);
  cb.box(m, F, s1, s1 + sw, -0.01, p, y0, y0 + h + sw);
  cb.box(m, F, s0 - sw, s1 + sw, -0.01, p, y0 + h, y0 + h + sw);
  if (sill) cb.box(m, F, s0 - sw - 0.04, s1 + sw + 0.04, -0.01, p + 0.05, y0 - 0.08, y0);
  // the reveal (the wall's thickness, lit inside the opening)
  cb.box(paintMat('#e8e6df', 0.9, 0), F, s0, s0 + 0.01, -T, 0, y0, y0 + h); cb.box(paintMat('#e8e6df', 0.9, 0), F, s1 - 0.01, s1, -T, 0, y0, y0 + h);
}

function sash(cb: CB, F: Fr, s: number, y: number, w: number, h: number, frame: THREE.Material, cols: number, rows: number, transom: number, glass: THREE.Material) {
  const d = 0.2;
  cb.box(glass, F, s - w / 2, s + w / 2, -d - 0.01, -d, y, y + h);
  const ft = 0.06, o0 = -d - 0.02, o1 = -d + 0.035;
  cb.box(frame, F, s - w / 2, s - w / 2 + ft, o0, o1, y, y + h); cb.box(frame, F, s + w / 2 - ft, s + w / 2, o0, o1, y, y + h);
  cb.box(frame, F, s - w / 2, s + w / 2, o0, o1, y, y + ft); cb.box(frame, F, s - w / 2, s + w / 2, o0, o1, y + h - ft, y + h);
  const hb = h - transom;
  if (transom) cb.box(frame, F, s - w / 2, s + w / 2, o0, o1, y + hb - 0.03, y + hb + 0.03);
  for (let i = 1; i < cols; i++) { const ss = s - w / 2 + (w * i) / cols, mid = i * 2 === cols; cb.box(frame, F, ss - (mid ? 0.035 : 0.016), ss + (mid ? 0.035 : 0.016), o0, o1 + 0.005, y, y + hb); }
  for (let j = 1; j < rows; j++) { const yy = y + (hb * j) / rows; cb.box(frame, F, s - w / 2, s + w / 2, o0, o1 - 0.01, yy - 0.016, yy + 0.016); }
}

/** A green glazed double door set back in its reveal (stiles, rails, glass with a cross bar, kick panels). */
function leafDoor(cb: CB, F: Fr, s: number, y: number, w: number, h: number, col: string, glass: THREE.Material) {
  const d = 0.22, leaf = paintMat(col, 0.5, 0.1), dk = paintMat('#1b1a19', 0.9, 0);
  cb.box(dk, F, s - w / 2, s + w / 2, -d - 0.06, -d - 0.05, y, y + h);
  for (let k = 0; k < 2; k++) {
    const a0 = s - w / 2 + k * (w / 2) + 0.005, a1 = a0 + w / 2 - 0.01, st = 0.08, kick = 0.6;
    cb.box(leaf, F, a0, a0 + st, -d - 0.05, -d, y, y + h); cb.box(leaf, F, a1 - st, a1, -d - 0.05, -d, y, y + h);
    cb.box(leaf, F, a0, a1, -d - 0.05, -d, y + h - st, y + h); cb.box(leaf, F, a0, a1, -d - 0.05, -d, y, y + kick);
    cb.box(glass, F, a0 + st, a1 - st, -d - 0.04, -d - 0.03, y + kick, y + h - st);
    // the ornamental iron grille in the glass: a frame and a diamond
    const gm = paintMat('#173a28', 0.5, 0.4), m = (a0 + a1) / 2, ym = y + kick + (h - kick - st) / 2;
    cb.box(gm, F, a0 + st + 0.04, a1 - st - 0.04, -d - 0.03, -d - 0.015, ym - 0.012, ym + 0.012);
    cb.box(gm, F, m - 0.012, m + 0.012, -d - 0.03, -d - 0.015, y + kick + 0.05, y + h - st - 0.05);
    const hs = k === 0 ? a1 - 0.07 : a0 + 0.07;
    cb.box(paintMat('#c9c6bd', 0.3, 0.9), F, hs - 0.012, hs + 0.012, -d, -d + 0.05, y + 1.0, y + 1.2);
  }
}

/** A thin pole from the wall at (s, y), slanting out (angle from the vertical, radians), length L. */
function pole(cb: CB, m: THREE.Material, F: Fr, s: number, y: number, L: number, tilt: number) {
  const [x0, z0] = F.W(s, 0.05), [x1, z1] = F.W(s, 1.05);
  const nx = x1 - x0, nz = z1 - z0;
  const dir = new THREE.Vector3(nx * Math.sin(tilt), Math.cos(tilt), nz * Math.sin(tilt)).normalize();
  const g = new THREE.CylinderGeometry(0.022, 0.03, L, 8).translate(0, L / 2, 0);
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
  cb.b.add(m, g, new THREE.Matrix4().compose(new THREE.Vector3(x0, y, z0), q, new THREE.Vector3(1, 1, 1)));
  cb.b.add(m, new THREE.SphereGeometry(0.04, 8, 6), new THREE.Matrix4().makeTranslation(x0 + dir.x * L, y + dir.y * L, z0 + dir.z * L));
}

/** A steel rail from s0 to s1 at offset o, following yAt(s). */
function rail(cb: CB, m: THREE.Material, F: Fr, s0: number, s1: number, o: number, yAt: (s: number) => number) {
  const n = 8;
  for (let i = 0; i < n; i++) {
    const a = s0 + ((s1 - s0) * i) / n, b = s0 + ((s1 - s0) * (i + 1)) / n;
    const [xa, za] = F.W(a, o), [xb, zb] = F.W(b, o), ya = yAt(a), yb = yAt(b);
    const len = Math.hypot(xb - xa, yb - ya, zb - za), dir = new THREE.Vector3(xb - xa, yb - ya, zb - za).normalize();
    const g = new THREE.CylinderGeometry(0.022, 0.022, len, 8).translate(0, len / 2, 0);
    cb.b.add(m, g, new THREE.Matrix4().compose(new THREE.Vector3(xa, ya, za), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir), new THREE.Vector3(1, 1, 1)));
  }
}

const mod: RefModule = { name: 'junta-freguesia', ids: [377478576, 377497697], build };
export default mod;
