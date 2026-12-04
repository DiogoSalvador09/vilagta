// The Pombaline corner of Av. da República and Rua Dr. Teófilo Braga (north side of Teófilo Braga): the MIRAMIRA
// shop (Cantinho da Mariana) on the corner. Built from Diogo's reference photos (Street View 2024-09 and 2026-05 from
// the avenue) on the wall lines the 2024 LiDAR measures (the OSM ways here, 286064029 / 030 / 033, are a comb of
// mapping notches that stuck out past the real fronts; they're replaced, 031 trimmed behind the fronts).
//  - Corner building: two storeys, white render, stone quoins, plinth, string course and moulded cornice; avenue
//    front 5 bays: tall sash windows in stone surrounds, each on a wrought-iron balcony; one dormer; ground floor:
//    the MIRAMIRA shop door and window under white awnings (their valance carries the shop's name, the real sign),
//    a green double door, two roller shutters; potted climbers by the shop door. Teófilo Braga front 8 bays: plain
//    sash windows, shopfronts with white awnings near the corner. Terracotta hip roofs (LiDAR ridge ~9.8 m).
//  - The taller house next to it on the avenue (8.4 m of front, its own dormer), and the back parts of the block as
//    plain masses behind the fronts.
import * as THREE from 'three';
import type { World } from '../data';
import type { Terrain } from '../ground';
import type { Physics } from '../../sim/physics';
import { hipRoof, tileMat } from './kit';
import { CB, Fr, type P, glassMat, paintMat, plasterMat, stoneMat, textTex } from './civicKit';

/** OSM ways drawn here instead of by the generic pass (data.ts adds them to LANDMARK_BUILDINGS). */
export const MIRAMIRA_BUILDINGS = [286064029, 286064030, 286064031, 286064033];

// ---- the measured lines (LiDAR 2024): the corner, the avenue front going north, the Teófilo Braga front going west
const C: P = [83.8, -54.6];
const dE: P = [-0.1885, -0.9821];                 // along the avenue front, north
const dS: P = [-0.9643, 0.2648];                  // along the Teófilo Braga front, west
const LE = 15.0, LN = 8.4, LS = 22.6;             // corner building's avenue front, the neighbour's, the Teófilo front
const DE = 7.5, DSd = 7.0;                        // depths of the two ranges
const EAVE = 7.6, RIDGE = 10.4, EAVE_N = 8.6;
const at = (o: P, d: P, s: number): P => [o[0] + d[0] * s, o[1] + d[1] * s];
const E2 = at(C, dE, LE), E3 = at(C, dE, LE + LN), S2 = at(C, dS, LS);
const nE: P = [-dE[1], dE[0]];                    // = (0.98, -0.19): out of the avenue front (Fr.on right-hand normal)
const nS: P = [-dS[1] * -1, dS[0] * -1];          // out of the Teófilo front (toward the street, +z)

function lineX(p1: P, d1: P, p2: P, d2: P): P {
  const den = d1[0] * d2[1] - d1[1] * d2[0];
  const t = ((p2[0] - p1[0]) * d2[1] - (p2[1] - p1[1]) * d2[0]) / den;
  return [p1[0] + d1[0] * t, p1[1] + d1[1] * t];
}
/** Sutherland-Hodgman: keep the part of a ring where dot(p - o, n) <= -m. */
function clip(ring: P[], o: P, n: P, m: number): P[] {
  const f = (p: P) => (p[0] - o[0]) * n[0] + (p[1] - o[1]) * n[1] + m;
  const out: P[] = [];
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i], b = ring[(i + 1) % ring.length], fa = f(a), fb = f(b);
    if (fa <= 0) out.push(a);
    if ((fa <= 0) !== (fb <= 0)) { const t = fa / (fa - fb); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); }
  }
  return out;
}
/** Counter-clockwise in x/z (positive shoelace), as the OSM rings are. */
const ccw = (r: P[]): P[] => (area(r) < 0 ? [...r].reverse() : r);
const area = (r: P[]) => { let a = 0; for (let i = 0; i < r.length; i++) { const j = (i + 1) % r.length; a += r[i][0] * r[j][1] - r[j][0] * r[i][1]; } return a / 2; };

/** The corner building's and its neighbour's real outlines (for anything that needs the true walls: the shade
 *  sails over Teófilo Braga tie to them), with their eave heights. */
export const MIRAMIRA_WALLS: { ring: P[]; h: number }[] = [
  { ring: [C, S2, at(S2, nS, -DSd), lineX(at(S2, nS, -DSd), dS, at(E2, nE, -DE), dE), at(E2, nE, -DE), E2], h: EAVE },
  { ring: [E2, E3, at(E3, nE, -DE), at(E2, nE, -DE)], h: EAVE_N },
];

export function buildMiramira(world: World, terrain: Terrain, phys: Physics): THREE.Group {
  const g = new THREE.Group(); g.name = 'miramira';
  const cb = new CB(terrain, phys);
  const wall = plasterMat('#f3f2ee'), stone = stoneMat('#dcd8ce'), quoin = stoneMat('#e2ded4');
  const cornice = paintMat('#e9e6de', 0.7, 0), frame = paintMat('#f5f5f2', 0.4, 0.1), glass = glassMat('#28313a');
  const iron = paintMat('#1c1e20', 0.5, 0.55), door = paintMat('#4f6b4a', 0.6, 0.05), shutter = paintMat('#ededea', 0.6, 0.15);
  const tile = tileMat('#b5735a'), shopGlass = new THREE.MeshStandardMaterial({ color: '#39434a', roughness: 0.1, metalness: 0.3, emissive: '#fff2dc', emissiveIntensity: 0.05 });

  // ground: the lowest pavement under the corner building
  const foot: P[] = [C, S2, at(S2, nS, -DSd), lineX(at(S2, nS, -DSd), dS, at(E2, nE, -DE), dE), at(E2, nE, -DE), E2];
  const g0 = cb.base(foot.concat([E3]));
  const neigh: P[] = [E2, E3, at(E3, nE, -DE), at(E2, nE, -DE)];

  // ---- masses ----
  cb.mass(wall, ccw(foot), g0 - 0.6, g0 + EAVE);
  cb.mass(wall, ccw(neigh), g0 - 0.6, g0 + EAVE_N);
  // the back of the block (OSM pieces) trimmed 0.25 m behind both fronts, plain, flat-roofed at the LiDAR's 7 m
  const byId = new Map(world.buildings.map((b) => [b.id, b]));
  const backRings: P[][] = [];
  for (const id of [286064029, 286064030, 286064031]) {
    const b = byId.get(id); if (!b) continue;
    let r: P[] = []; for (let i = 0; i < b.pts.length; i += 2) r.push([b.pts[i], b.pts[i + 1]]);
    r = clip(clip(r, C, nE, 0.25), C, nS, 0.25);
    if (r.length >= 3 && Math.abs(area(r)) > 3) backRings.push(ccw(r));
  }
  const back = plasterMat('#efeee9'), roofFlat = paintMat('#c9c3b8', 0.95, 0);
  const winF = paintMat('#f2f2ee', 0.45, 0.1);
  const inRing = ([x, y]: P, poly: P[]) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, yi] = poly[i], [xj, yj] = poly[j]; if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c; } return c; };
  const others: P[][] = world.buildings.filter((b) => !MIRAMIRA_BUILDINGS.includes(b.id)).map((b) => { const r: P[] = []; for (let i = 0; i < b.pts.length; i += 2) r.push([b.pts[i], b.pts[i + 1]]); return r; });
  for (const r of backRings) {
    cb.mass(back, r, g0 - 0.6, g0 + 7.0);
    cb.mass(roofFlat, r, g0 + 6.98, g0 + 7.0, false);
    // its walls that face an open street (Rua da Princesa side): plain windows on two floors
    for (let i = 0; i < r.length; i++) {
      const a = r[i], b = r[(i + 1) % r.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 3) continue;
      let F = Fr.on(a, b); if (inRing(F.W(L / 2, 0.4), r)) F = Fr.on(b, a);
      const m = F.W(L / 2, 1.0);
      if (inRing(m, foot) || inRing(m, neigh) || backRings.some((o) => o !== r && inRing(m, o)) || others.some((o) => inRing(m, o))) continue;
      if ((m[0] - C[0]) * nE[0] + (m[1] - C[1]) * nE[1] > -1 || (m[0] - C[0]) * nS[0] + (m[1] - C[1]) * nS[1] > -1) continue;   // not on the fronts
      const n = Math.max(1, Math.floor((L - 1) / 2.8));
      for (let k = 0; k < n; k++) for (const y of [1.0, 4.5]) cb.win(F, (L * (k + 0.5)) / n, g0 + y, 1.0, 1.7, { frame: winF, glass, cols: 2, rows: 3, surround: stone, sw: 0.12, sp: 0.04, sill: stone });
    }
  }

  // ---- fronts ----
  const FE = Fr.on(C, E3);            // avenue: s from the corner northward, n out to the avenue
  const FS = Fr.on(S2, C);            // Teófilo Braga: s from the west end to the corner, n out to the street
  const yG = g0;
  const dress = (F: Fr, s0: number, s1: number, eave: number) => {
    cb.box(stone, F, s0, s1, 0, 0.05, yG - 0.3, yG + 0.45);                                   // plinth
    cb.box(cornice, F, s0, s1, 0, 0.07, yG + 4.0, yG + 4.14);                                 // string course
    cb.box(cornice, F, s0 - 0.05, s1 + 0.05, 0, 0.16, yG + eave - 0.42, yG + eave - 0.22);    // cornice: fascia
    cb.box(cornice, F, s0 - 0.1, s1 + 0.1, 0, 0.3, yG + eave - 0.22, yG + eave - 0.02);       // and its overhang
  };
  dress(FE, 0, LE, EAVE); dress(FS, 0, LS, EAVE); dress(FE, LE, LE + LN, EAVE_N);
  // quoins at the corner (both faces) and the party line with the neighbour
  cb.box(quoin, FE, 0, 0.62, 0, 0.06, yG + 0.45, yG + EAVE - 0.42);
  cb.box(quoin, FS, LS - 0.62, LS, 0, 0.06, yG + 0.45, yG + EAVE - 0.42);
  cb.box(quoin, FE, LE - 0.25, LE + 0.25, 0, 0.06, yG + 0.45, yG + EAVE_N - 0.42);

  // ornate wrought-iron balcony panel (scrolls), drawn once
  const scroll = textTex(512, 256, (x) => {
    x.clearRect(0, 0, 512, 256); x.strokeStyle = '#1c1e20'; x.lineCap = 'round';
    x.lineWidth = 10; x.strokeRect(6, 6, 500, 244);
    x.lineWidth = 6; for (let i = 1; i < 8; i++) { x.beginPath(); x.moveTo(i * 64, 10); x.lineTo(i * 64, 246); x.stroke(); }
    x.lineWidth = 5;
    for (let i = 0; i < 4; i++) {
      const cx = 64 + i * 128;
      for (const s of [-1, 1]) { x.beginPath(); x.arc(cx + s * 30, 128, 30, s > 0 ? Math.PI : 0, s > 0 ? Math.PI * 2.6 : Math.PI * 1.6, s < 0); x.stroke(); x.beginPath(); x.arc(cx + s * 30, 128, 14, 0, Math.PI * 1.5); x.stroke(); }
      x.beginPath(); x.moveTo(cx - 60, 60); x.quadraticCurveTo(cx, 20, cx + 60, 60); x.stroke();
      x.beginPath(); x.moveTo(cx - 60, 196); x.quadraticCurveTo(cx, 236, cx + 60, 196); x.stroke();
    }
  });
  const scrollM = new THREE.MeshStandardMaterial({ map: scroll, transparent: true, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.5, metalness: 0.5 });
  const balcony = (F: Fr, s: number) => {
    const w = 1.7, d = 0.5, y = yG + 4.42;
    cb.box(stone, F, s - w / 2, s + w / 2, 0, d, y - 0.13, y);                                   // stone slab
    cb.solid(F, s - w / 2, s + w / 2, 0, d, y - 0.13, y + 0.95);
    cb.box(iron, F, s - w / 2, s + w / 2, d - 0.05, d - 0.02, y + 0.92, y + 0.97);              // handrail
    cb.plane(scrollM, F, s, d - 0.035, y + 0.47, w - 0.04, 0.9);                               // front panel
    for (const e of [-1, 1]) cb.plane(scrollM, F.sub(s + e * (w / 2 - 0.02), d / 2, e > 0 ? 3 : 1), 0, 0, y + 0.47, d - 0.04, 0.9);
  };
  const upperWin = (F: Fr, s: number) => cb.win(F, s, yG + 4.45, 1.3, 2.45, { frame, glass, cols: 2, rows: 4, ft: 0.06, surround: stone, sw: 0.16, sp: 0.05, reveal: paintMat('#cfcbc2', 0.8, 0) });

  // avenue front, 5 bays
  const bE = [2.3, 5.0, 7.7, 10.4, 13.1];
  for (const s of bE) { upperWin(FE, s); balcony(FE, s); }
  // ground floor, left to right: MIRAMIRA door, MIRAMIRA window, green double door, two roller shutters
  // a stone surround round a ground-floor opening: two jambs and a lintel
  const gOpen = (F: Fr, s: number, w: number, h: number) => {
    cb.box(stone, F, s - w / 2 - 0.18, s - w / 2, 0, 0.05, yG + 0.0, yG + h + 0.18);
    cb.box(stone, F, s + w / 2, s + w / 2 + 0.18, 0, 0.05, yG + 0.0, yG + h + 0.18);
    cb.box(stone, F, s - w / 2 - 0.18, s + w / 2 + 0.18, 0, 0.05, yG + h, yG + h + 0.18);
  };
  gOpen(FE, bE[0], 1.25, 2.85); cb.win(FE, bE[0], yG + 0.05, 1.25, 2.8, { frame, glass: shopGlass, cols: 1, rows: 2, ft: 0.07 });
  gOpen(FE, bE[1], 1.7, 2.85); cb.win(FE, bE[1], yG + 0.55, 1.7, 2.3, { frame, glass: shopGlass, cols: 1, rows: 1, ft: 0.07 });
  gOpen(FE, bE[2], 1.3, 2.85);
  cb.box(door, FE, bE[2] - 0.65, bE[2] + 0.65, 0.0, 0.06, yG, yG + 2.8);
  cb.box(paintMat('#3d5539', 0.6, 0.05), FE, bE[2] - 0.015, bE[2] + 0.015, 0.06, 0.08, yG, yG + 2.8);
  for (const k of [-1, 1]) for (const y of [0.4, 1.4]) cb.box(paintMat('#5d7a57', 0.6, 0.05), FE, bE[2] + k * 0.33 - 0.25, bE[2] + k * 0.33 + 0.25, 0.06, 0.09, yG + y, yG + y + 0.8);
  for (const s of [bE[3], bE[4]]) {
    gOpen(FE, s, 1.9, 2.85);
    cb.box(shutter, FE, s - 0.95, s + 0.95, 0.0, 0.05, yG, yG + 2.85);
    for (let y = 0.1; y < 2.8; y += 0.09) cb.box(paintMat('#d9d9d5', 0.6, 0.1), FE, s - 0.95, s + 0.95, 0.05, 0.055, yG + y, yG + y + 0.012);
  }
  // white awnings with the shop's name on the valance (the real MIRAMIRA sign)
  const valance = textTex(1024, 96, (x) => { x.fillStyle = '#f6f6f3'; x.fillRect(0, 0, 1024, 96); x.fillStyle = '#2c4f8e'; x.font = '600 62px "Bahnschrift", "Arial Narrow", Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('MIRAMIRA', 512, 52); });
  const awning = (F: Fr, s0: number, s1: number, label: boolean) => {
    const y = yG + 3.05, out = 1.45, drop = 0.5;
    const P0 = F.W(s0, 0.05), P1 = F.W(s1, 0.05), Q1 = F.W(s1, out), Q0 = F.W(s0, out);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute([P0[0], y, P0[1], P1[0], y, P1[1], Q1[0], y - drop, Q1[1], Q0[0], y - drop, Q0[1]], 3));
    geo.setIndex([0, 1, 2, 0, 2, 3]); geo.computeVertexNormals();
    cb.b.add(new THREE.MeshStandardMaterial({ color: '#f4f4f1', roughness: 0.85, side: THREE.DoubleSide }), geo);
    const vm = label ? new THREE.MeshStandardMaterial({ map: valance, roughness: 0.85, side: THREE.DoubleSide }) : new THREE.MeshStandardMaterial({ color: '#f4f4f1', roughness: 0.85, side: THREE.DoubleSide });
    const v = cb.plane(vm, F, (s0 + s1) / 2, out, y - drop - 0.14, s1 - s0, 0.28);
    void v;
    for (const s of [s0 + 0.05, s1 - 0.05]) cb.box(iron, F, s - 0.015, s + 0.015, 0.05, out, y - drop - 0.02, y - drop + 0.01);
  };
  awning(FE, 1.3, 6.1, true);
  awning(FE, 6.8, 9.1, true);
  // potted climbers either side of the shop door
  const pot = paintMat('#2a2c2e', 0.6, 0.1), leaf = new THREE.MeshStandardMaterial({ color: '#3f6b2f', roughness: 0.9 }), flower = new THREE.MeshStandardMaterial({ color: '#e46a8a', roughness: 0.8 });
  for (const s of [bE[0] - 1.0, bE[0] + 1.05]) {
    cb.box(pot, FE, s - 0.22, s + 0.22, 0.25, 0.69, yG, yG + 0.5);
    const [x, z] = FE.W(s, 0.47);
    // a climber trained up a cane: overlapping leafy clumps, narrowing upward, a few pink flowers
    cb.b.add(paintMat('#6b5a44', 0.9, 0), new THREE.CylinderGeometry(0.012, 0.012, 1.9, 5), new THREE.Matrix4().makeTranslation(x, yG + 1.4, z));
    for (let k = 0; k < 9; k++) {
      const yy = yG + 0.65 + k * 0.17, r = 0.2 - k * 0.012, a = k * 2.4;
      const m = new THREE.Matrix4().compose(new THREE.Vector3(x + Math.sin(a) * 0.05, yy, z + Math.cos(a) * 0.05), new THREE.Quaternion().setFromEuler(new THREE.Euler(k, a, k * 0.5)), new THREE.Vector3(r, r * 0.8, r));
      cb.b.add(leaf, new THREE.IcosahedronGeometry(1, 0), m);
    }
    for (let k = 0; k < 7; k++) cb.b.add(flower, new THREE.SphereGeometry(0.045, 6, 4), new THREE.Matrix4().makeTranslation(x + Math.sin(k * 2.1) * 0.17, yG + 0.8 + k * 0.2, z + Math.cos(k * 2.1) * 0.17));
  }

  // Teófilo Braga front, 8 bays (s from the corner = LS - s)
  const bS = [2.0, 4.7, 7.4, 10.1, 12.8, 15.5, 18.2, 20.9].map((s) => LS - s);
  bS.forEach((s, k) => {
    upperWin(FS, s);
    cb.box(stone, FS, s - 0.65, s + 0.65, 0, 0.09, yG + 4.36, yG + 4.46);                       // window sill
    gOpen(FS, s, 1.7, 2.85);
    if (k % 3 === 2) { cb.box(door, FS, s - 0.6, s + 0.6, 0, 0.06, yG, yG + 2.8); }
    else cb.win(FS, s, yG + (k === 0 ? 0.05 : 0.55), 1.7, k === 0 ? 2.8 : 2.3, { frame, glass: shopGlass, cols: 1, rows: 1, ft: 0.07 });
  });
  awning(FS, bS[0] - 1.1, bS[0] + 1.1, false);
  awning(FS, bS[1] - 1.1, bS[1] + 1.1, false);
  awning(FS, bS[3] - 1.1, bS[3] + 1.1, false);

  // the neighbour on the avenue: 3 bays, iron balconies, the taller white parapet line
  for (const s of [LE + 1.7, LE + 4.2, LE + 6.7]) {
    cb.win(FE, s, yG + 4.5, 1.1, 2.3, { frame, glass, cols: 2, rows: 4, ft: 0.06, surround: stone, sw: 0.15, sp: 0.05 });
    balcony(FE, s);
    gOpen(FE, s, 1.5, 2.85);
    cb.win(FE, s, yG + 0.55, 1.5, 2.3, { frame, glass: shopGlass, cols: 1, rows: 1, ft: 0.07 });
  }

  // ---- roofs: terracotta hips over the two ranges and the neighbour; dormers ----
  const rise = RIDGE - EAVE;
  cb.geo(tile, hipRoof(LE + 0.2, DE, rise, 0.35), FE, LE / 2, -DE / 2, yG + EAVE - 0.02);
  cb.geo(tile, hipRoof(LS + 0.2, DSd, rise * (DSd / DE), 0.35), FS, LS / 2, -DSd / 2, yG + EAVE - 0.02);
  cb.geo(tile, hipRoof(LN, DE, 2.0, 0.3), FE, LE + LN / 2, -DE / 2, yG + EAVE_N - 0.02);
  // a Pombaline dormer: white cheeks and front, a small window, its own little hip roof
  const dormer = (F: Fr, s: number, base: number, setback: number) => {
    const w = 1.95, h = 2.2, dep = 2.4;
    cb.box(wall, F, s - w / 2, s + w / 2, -setback - dep, -setback, yG + base, yG + base + h);
    cb.win(F.sub(0, -setback, 0), s, yG + base + 0.4, 1.12, 1.4, { frame, glass, cols: 3, rows: 4, ft: 0.05, surround: cornice, sw: 0.1, sp: 0.03 });
    cb.box(cornice, F, s - w / 2 - 0.05, s + w / 2 + 0.05, -setback - 0.05, -setback + 0.08, yG + base + h - 0.12, yG + base + h);
    cb.geo(tile, hipRoof(w + 0.1, dep, 1.0, 0.18), F, s, -setback - dep / 2, yG + base + h - 0.02);
  };
  dormer(FE, bE[1], EAVE - 0.1, 0.9);
  dormer(FE, LE + 4.2, EAVE_N - 0.1, 0.8);

  g.add(cb.build('miramira'));
  return g;
}
