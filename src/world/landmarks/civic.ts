// Civic buildings, hand-modelled on their real OSM footprints and LiDAR heights (heights.json), looks from
// open photos (Wikimedia Commons, Mapillary CC BY-SA, Openverse) and the 2023 DGT ortho:
//  - Estação Ferroviária (173661316): Estado Novo modernist station, central tower with three slit windows and
//    four fins on top, flat entrance canopy, two-storey wings, blue ground floor and long canopy on the track side,
//    platform and two Iberian-gauge tracks.
//  - Antiga Estação do Guadiana (173661434): single-storey station with hipped tile roof, cream pilasters,
//    "VILA REAL DE Sto ANTONIO-GUADIANA" frieze, loggia at the south-east corner, low garden wall.
//  - Tribunal (315873741): "DOMVS IVSTITIAE", limestone-panelled stepped blocks, recessed portico, wide steps.
//  - Biblioteca Municipal (686639719): white volume on red pilotis, rounded corner, louvred blue-green glazed band.
//  - Escola Básica Prof. Caldeira Alexandre (537766032): hipped tile-roofed school, white perimeter wall with pierced
//    screens, blue base band and the curved white-and-blue gate portal.
//  - Bombeiros Voluntários: the HQ is OSM 686639720 (the batch listed 686639718, the long hall to its west, but
//    Mapillary 2022 shows the towers and the "Bombeiros" lettering on 686639720): three storeys, gabled corner towers
//    with arched windows, maroon frames, grey bands, ochre panels, eagle relief monument and flags.
// Civic2 (civic2.ts): GNR, former PSP esquadra, Conservatório, Edifício do Glória, Hotel Apolo.
import * as THREE from 'three';
import type { Terrain } from '../ground';
import type { Physics } from '../../sim/physics';
import { hipRoof } from './kit';
import { CB, Fr, type P, glassMat, letters, panelMat, textTex, flagpole, paintMat, plasterMat, stoneMat, tileMat } from './civicKit';
import { CIVIC2_PARTS, CIVIC2_BUILDINGS } from './civic2';
import { CIVIC3_BUILDINGS, CIVIC3_DROPPED_EXTRAS } from './civic3';

/** OSM ways drawn here instead of by the generic building pass (data.ts adds them to LANDMARK_BUILDINGS). */
/** Machine-detected footprints (extra-buildings.json) that are not buildings: -259 is the school's fenced court. */
export const CIVIC_DROPPED_EXTRAS = [-259, ...CIVIC3_DROPPED_EXTRAS];

export const CIVIC_BUILDINGS = [173661316, 173661434, 315873741, 686639719, 537766032, 686639720, ...CIVIC2_BUILDINGS, ...CIVIC3_BUILDINGS];

const centroid = (pts: P[]): P => [pts.reduce((a, p) => a + p[0], 0) / pts.length, pts.reduce((a, p) => a + p[1], 0) / pts.length];

export function buildCivic(terrain: Terrain, phys: Physics): THREE.Group {
  const g = new THREE.Group(); g.name = 'civic';
  const parts: [string, (cb: CB) => void][] = [
    ['estacao', station], ['guadiana', guadiana], ['tribunal', tribunal], ['biblioteca', biblioteca],
    ['escola', escola], ['bombeiros', bombeiros], ...CIVIC2_PARTS,
  ];
  // one batch for all of them: materials are shared, so the eleven buildings cost one draw call per material
  const cb = new CB(terrain, phys);
  for (const [name, f] of parts) {
    try { f(cb); } catch (e) { console.error(`civic ${name} failed`, e); }
  }
  g.add(cb.build('civic-buildings'));
  return g;
}

// ---------------------------------------------------------------- shared materials
const M = {
  white: () => plasterMat('#f3f1ea'),
  cream: () => plasterMat('#e9e2cf'),
  frameWhite: () => paintMat('#f4f4f1', 0.5, 0.05),
  dark: () => paintMat('#202326', 0.6, 0.2),
  steel: () => paintMat('#8e959b', 0.45, 0.6),
  roofFlat: (c = '#a69989') => new THREE.MeshStandardMaterial({ color: c, roughness: 0.95 }),
};

// ================================================================ Estação Ferroviária
function station(cb: CB) {
  // Frame on the straight track-side edge: s along the tracks (WSW -> ENE), v toward the road (SE).
  const F = Fr.on([-529.6, -544.9], [-495.8, -568.5]);
  const L = 41.25;
  const fp: P[] = [[0, 0], [L, 0], [L, 8.85], [0, 8.4]].map(([s, v]) => F.W(s, v));
  const g = cb.base(fp);
  const white = M.white(), cream = M.cream(), stone = stoneMat('#ddd4bf', true), blue = plasterMat('#2c5cb8');
  const frameW = M.frameWhite(), glass = glassMat(), dark = M.dark(), roof = M.roofFlat('#a69989');
  const grey = paintMat('#c9c6bb', 0.6, 0.05), concrete = plasterMat('#bdb8ad'), steel = M.steel();
  cb.b.setUV(white, 2.4); cb.b.setUV(blue, 2.4);

  // Massing: [s0, s1, depth toward the road, height] from the OSM outline's steps.
  const parts: [number, number, number, number][] = [
    [0, 3.77, 8.4, 4.6], [3.77, 9.71, 10.2, 7.8], [9.71, 15.2, 12.3, 7.2], [15.2, 25.4, 14.56, 10.3],
    [25.4, 32.1, 12.0, 7.2], [32.1, 37.5, 10.4, 7.2], [37.5, L, 8.85, 5.6],
  ];
  for (const [s0, s1, d, h] of parts) {
    cb.box(white, F, s0, s1, 0, d, g - 0.8, g + h);
    cb.solid(F, s0, s1, 0, d, g - 0.8, g + h);
    cb.box(cream, F, s0 - 0.3, s1 + 0.3, -0.35, d + 0.35, g + h, g + h + 0.26);              // cornice slab
    cb.box(cream, F, s0 - 0.05, s1 + 0.05, -0.06, d + 0.06, g + h - 0.5, g + h - 0.4);       // string under it
    cb.box(roof, F, s0 + 0.1, s1 - 0.1, 0.1, d - 0.1, g + h + 0.26, g + h + 0.3);
    cb.box(stone, F, s0 - 0.04, s1 + 0.04, -0.04, d + 0.04, g - 0.2, g + 0.85);              // limestone plinth
  }

  // ---- road side ----
  const win2 = { frame: frameW, glass, cols: 2, rows: 2, surround: cream, sw: 0.14, sp: 0.05, sill: cream } as const;
  const pair = (Fr_: Fr, s: number, y: number) => {          // the wings' double windows under one surround
    cb.win(Fr_, s - 0.62, y, 1.0, 1.4, { ...win2, surround: undefined, sill: undefined });
    cb.win(Fr_, s + 0.62, y, 1.0, 1.4, { ...win2, surround: undefined, sill: undefined });
    cb.box(cream, Fr_, s - 1.3, s + 1.3, 0, 0.06, y - 0.16, y);
    cb.box(cream, Fr_, s - 1.3, s + 1.3, 0, 0.06, y + 1.4, y + 1.55);
    cb.box(cream, Fr_, s - 1.3, s - 1.14, 0, 0.06, y, y + 1.4);
    cb.box(cream, Fr_, s + 1.14, s + 1.3, 0, 0.06, y, y + 1.4);
    cb.box(cream, Fr_, s - 0.1, s + 0.1, 0, 0.05, y, y + 1.4);
    cb.box(cream, Fr_, s - 1.38, s + 1.38, 0, 0.13, y - 0.24, y - 0.14);
  };
  for (const [s0, s1, d, h] of parts) {
    if (h < 7 || h > 9) continue;
    const R = F.sub(0, d);
    pair(R, (s0 + s1) / 2, g + 1.3);
    pair(R, (s0 + s1) / 2, g + 4.5);
  }
  // tower front
  {
    const T = F.sub(15.2, 14.56), W = 10.2;
    cb.box(stone, T, 0, W, 0, 0.05, g, g + 3.75);
    for (const s of [0.4, 3.75, 6.45, 9.8]) cb.box(stone, T, s - 0.4, s + 0.4, 0, 0.12, g, g + 3.75);      // stone piers
    const door = { frame: frameW, glass, cols: 4, rows: 7, ft: 0.09 };
    cb.win(T, 2.08, g + 0.1, 2.5, 3.25, door);
    cb.win(T, 8.12, g + 0.1, 2.5, 3.25, door);
    cb.box(dark, T, 4.15, 6.05, -0.02, 0.02, g, g + 3.4);                                                 // open centre bay
    cb.win(T, 5.1, g + 0.05, 1.9, 2.45, { frame: frameW, glass: glassMat('#3a4650'), cols: 2, rows: 3, ft: 0.08 });
    cb.win(T, 5.1, g + 2.6, 1.9, 0.8, { frame: frameW, glass, cols: 3, rows: 1 });
    // entrance canopy: flat slab wider than the tower, thick cream edge
    cb.box(cream, F, 13.4, 27.2, 14.56, 17.5, g + 3.75, g + 4.05);
    cb.box(cream, F, 13.35, 27.25, 17.3, 17.55, g + 3.6, g + 4.12);
    cb.box(grey, F, 13.5, 27.1, 14.6, 17.25, g + 3.72, g + 3.75);
    const nm = letters(['Vila Real de Stº António'], { color: '#1d2a44', font: '600 {px}px Arial, sans-serif', w: 1024, h: 128, px: 70 });
    const sign = textTex(1024, 160, (x) => {
      x.fillStyle = '#f7f7f4'; x.fillRect(0, 0, 1024, 160); x.fillStyle = '#1f4d9e'; x.fillRect(16, 20, 120, 120);
      x.fillStyle = '#fff'; x.font = '900 90px Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('IP', 76, 84);
      x.drawImage(nm.image as HTMLCanvasElement, 120, 16, 900, 128);
    });
    cb.plane(sign, F.sub(0, 17.56), 22.6, 0, g + 3.86, 2.6, 0.4);
    // three slit windows between fins
    for (const s of [3.95, 5.1, 6.25]) cb.win(T, s, g + 4.45, 0.78, 4.85, { frame: grey, glass, cols: 1, rows: 9, ft: 0.06 });
    for (const s of [3.45, 4.52, 5.68, 6.75]) cb.box(white, T, s - 0.1, s + 0.1, 0, 0.28, g + 4.2, g + 9.6);
    cb.box(white, T, 3.1, 7.1, 0, 0.12, g + 9.6, g + 10.3);
    cb.box(white, T, 3.1, 3.35, 0, 0.2, g + 4.1, g + 10.3); cb.box(white, T, 6.85, 7.1, 0, 0.2, g + 4.1, g + 10.3);
    // four fins on the roof, above the slit panel
    for (let k = 0; k < 4; k++) { const s = 15.2 + 3.35 + k * 1.1; cb.box(white, F, s, s + 0.62, 10.2, 13.6, g + 10.3, g + 11.45); cb.box(cream, F, s - 0.03, s + 0.65, 10.17, 13.63, g + 11.45, g + 11.55); }
    // IP logo on the tower, right of the slits
    const ip = letters('IP', { color: '#1f56b8', font: '900 {px}px Arial, sans-serif', w: 256, h: 256, px: 200 });
    cb.plane(ip, T, 8.5, 0.04, g + 6.9, 1.2, 1.2, { transparent: true });
    flagpole(cb, steel, T, 1.4, 0.5, g + 4.1, 3.6, 'pt', -0.5);
  }
  // east end: porthole + door with steps
  {
    const E = F.sub(37.5, 8.85);
    const ring = new THREE.RingGeometry(0.42, 0.58, 28);
    cb.geo(cream, ring, E, 1.9, 0.06, g + 4.0);
    cb.geo(glass, new THREE.CircleGeometry(0.43, 24), E, 1.9, 0.03, g + 4.0);
    cb.box(frameW, E, 1.86, 1.94, 0.03, 0.07, g + 3.58, g + 4.42); cb.box(frameW, E, 1.48, 2.32, 0.03, 0.07, g + 3.96, g + 4.04);
    cb.win(E, 1.9, g + 0.45, 1.1, 2.3, { frame: frameW, glass: paintMat('#e8e6e0', 0.5, 0.05), cols: 2, rows: 1, surround: cream, sw: 0.16 });
    cb.box(stone, E, 1.0, 2.8, 0, 0.6, g, g + 0.22); cb.box(stone, E, 1.1, 2.7, 0, 0.32, g + 0.22, g + 0.44);
  }
  // west end low annex: door + window
  {
    const Wf = F.sub(0, 0, 1);
    cb.win(Wf, 2.4, g + 0.1, 1.0, 2.2, { frame: frameW, glass: paintMat('#2b5aa8', 0.5, 0.1), cols: 1, rows: 1, surround: cream });
    cb.win(Wf, 5.8, g + 1.3, 1.0, 1.3, win2);
    const Ar = F.sub(0, 8.4);
    cb.win(Ar, 1.9, g + 1.3, 1.0, 1.3, win2);
  }

  // ---- track side (faces NW, s' = L - s) ----
  const K = F.sub(L, 0, 2);
  cb.box(blue, K, L - 37.5, L - 3.77, 0, 0.03, g + 0.85, g + 3.45);
  cb.box(cream, K, L - 37.5, L - 3.77, 0, 0.08, g + 3.45, g + 3.6);
  for (let k = 0; k < 10; k++) {
    const s = 5.4 + k * 3.45, sp = L - s;
    if (s > 15.4 && s < 25.2 && k % 2) { cb.win(K, sp, g + 0.95, 0.75, 1.6, { frame: frameW, glass, cols: 1, rows: 2, surround: cream }); continue; }
    if (k === 6) { cb.win(K, sp, g + 0.05, 1.2, 2.6, { frame: dark, glass: dark, cols: 1, rows: 1 }); continue; }
    cb.win(K, sp, g + 0.05, 1.9, 2.95, { frame: frameW, glass, cols: 4, rows: 6, ft: 0.08 });
  }
  for (let s = 4.7; s < 37; s += 2.3) {
    if (s > 15.0 && s < 25.6) continue;
    cb.win(K, L - s, g + 4.5, 1.0, 1.35, win2);
  }
  for (const s of [19.15, 20.3, 21.45]) cb.win(K, L - s, g + 4.6, 0.7, 4.6, { frame: grey, glass, cols: 1, rows: 8, ft: 0.06 });
  {
    const ip = letters('IP', { color: '#1f56b8', font: '900 {px}px Arial, sans-serif', w: 256, h: 256, px: 200 });
    cb.plane(ip, K, L - 17.0, 0.04, g + 6.6, 1.3, 1.3, { transparent: true });
    const nm = letters(['VILA REAL', 'DE Sto ANTÓNIO'], { color: '#16181a', font: '900 {px}px "Arial Black", Arial, sans-serif', w: 1024, h: 360, px: 130 });
    cb.plane(nm, K, L - 6.7, 0.04, g + 6.0, 4.8, 1.7, { transparent: true });
  }
  // platform canopy: cantilevered slab with ribs, thin cream fascia
  {
    const c0 = L - 36.6, c1 = L - 3.2, Dp = 5.6, y = g + 3.7;
    cb.box(grey, K, c0, c1, 0, Dp, y, y + 0.18);
    cb.box(white, K, c0 - 0.05, c1 + 0.05, Dp - 0.15, Dp + 0.02, y - 0.12, y + 0.34);
    for (let s = c0 + 0.3; s <= c1; s += 3.45) { cb.box(grey, K, s - 0.09, s + 0.09, 0, Dp - 0.2, y - 0.25, y); cb.box(grey, K, s - 0.09, s + 0.09, 0, 1.6, y - 0.55, y - 0.25); }
    if (cb.phys) cb.solid(K, c0, c1, 0, Dp, y, y + 0.18);
  }
  // platform, edge and two tracks
  {
    const p0 = -12, p1 = 62, edge = -6.6, top = g + 0.32;
    cb.box(concrete, F, p0, p1, edge, 0, g - 0.6, top);
    cb.box(paintMat('#ecebe5', 0.7, 0), F, p0, p1, edge - 0.02, edge + 0.4, top - 0.02, top + 0.02);
    cb.box(paintMat('#f2c618', 0.6, 0), F, p0, p1, edge + 0.55, edge + 0.68, top, top + 0.012);
    cb.solid(F, p0, p1, edge, 0, g - 0.6, top);
    const ballast = stoneMat('#8f8778', false, 0.95), sleeper = paintMat('#6f6a62', 0.9, 0), rail = paintMat('#7b7470', 0.35, 0.8);
    for (const v of [-8.6, -13.2]) {
      const a = -45, b = 90;
      cb.box(ballast, F, a, b, v - 1.7, v + 1.7, g - 0.5, g + 0.08);
      for (let s = a + 0.3; s < b; s += 0.62) cb.box(sleeper, F, s - 0.12, s + 0.12, v - 1.3, v + 1.3, g + 0.08, g + 0.2);
      for (const d of [-0.835, 0.835]) { cb.box(rail, F, a, b, v + d - 0.035, v + d + 0.035, g + 0.2, g + 0.36); cb.box(rail, F, a, b, v + d - 0.07, v + d + 0.07, g + 0.2, g + 0.24); }
    }
    // benches and the blue station-name boards along the platform
    const bench = paintMat('#2d5d9f', 0.5, 0.3);
    for (const s of [11, 22, 31]) { cb.box(bench, F, s - 0.9, s + 0.9, -2.0, -1.6, top + 0.42, top + 0.47); cb.box(bench, F, s - 0.9, s + 0.9, -1.62, -1.56, top + 0.47, top + 0.9); for (const e of [-0.75, 0.75]) cb.box(steel, F, s + e - 0.03, s + e + 0.03, -1.95, -1.6, top, top + 0.42); }
    const board = textTex(1024, 192, (x) => { x.fillStyle = '#1f4d9e'; x.fillRect(0, 0, 1024, 192); x.strokeStyle = '#fff'; x.lineWidth = 6; x.strokeRect(10, 10, 1004, 172); x.fillStyle = '#fff'; x.font = '600 74px Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('Vila Real de Santo António', 512, 100); });
    for (const s of [2, 46]) {
      for (const e of [-1.3, 1.3]) cb.box(steel, F, s + e - 0.04, s + e + 0.04, -4.84, -4.76, top, top + 2.6);
      const pl = F.sub(s, -4.8, 2);
      cb.plane(board, pl, 0, 0.03, top + 2.25, 2.8, 0.52);
      cb.plane(board, pl, 0, -0.03, top + 2.25, 2.8, 0.52, { back: true });
    }
  }
}

// ================================================================ Antiga Estação do Guadiana
function guadiana(cb: CB) {
  // s along the north edge (east), v toward the south (the lettered front).
  const F = Fr.on([74.2, -319.5], [83.3, -321.9]);
  const Ws = 9.41, D = 18.63, H = 4.4;
  const fp: P[] = [[0, 0], [Ws, 0], [Ws, D], [0, D]].map(([s, v]) => F.W(s, v));
  const g = cb.base(fp);
  const white = M.white(), cream = plasterMat('#e6dcc3'), frameW = M.frameWhite(), glass = glassMat();
  const doorM = paintMat('#3e5b4a', 0.6, 0.1), tile = tileMat('#c0623a');
  cb.b.setUV(white, 2.4);
  const LOG_S = 6.7, LOG_V = 15.5;                       // loggia: open south-east corner
  cb.box(white, F, 0, Ws, 0, LOG_V, g - 0.6, g + H); cb.solid(F, 0, Ws, 0, LOG_V, g - 0.6, g + H);
  cb.box(white, F, 0, LOG_S, LOG_V, D, g - 0.6, g + H); cb.solid(F, 0, LOG_S, LOG_V, D, g - 0.6, g + H);
  cb.box(white, F, LOG_S, Ws, LOG_V, D, g + H - 0.85, g + H);                                        // lintel over the loggia
  cb.box(cream, F, LOG_S, Ws, LOG_V, D, g - 0.3, g + 0.12);                                           // loggia floor
  for (const [s, v] of [[LOG_S + 0.3, D - 0.3], [Ws - 0.3, D - 0.3], [Ws - 0.3, LOG_V + 0.3]] as P[]) { cb.box(cream, F, s - 0.3, s + 0.3, v - 0.3, v + 0.3, g, g + H - 0.85); cb.solid(F, s - 0.3, s + 0.3, v - 0.3, v + 0.3, g, g + H); }
  // entablature, plinth, corner pilasters
  cb.box(white, F, -0.12, Ws + 0.12, -0.12, D + 0.12, g + H - 0.55, g + H);
  cb.box(cream, F, -0.14, Ws + 0.14, -0.14, D + 0.14, g + H - 0.62, g + H - 0.55);
  cb.box(cream, F, -0.05, Ws + 0.05, -0.05, LOG_V + 0.05, g - 0.2, g + 0.6);
  cb.box(cream, F, -0.05, LOG_S + 0.05, LOG_V, D + 0.05, g - 0.2, g + 0.6);
  for (const [s, v] of [[0, 0], [Ws, 0], [0, D], [LOG_S, D]] as P[]) cb.box(cream, F, s - 0.32, s + 0.32, v - 0.32, v + 0.32, g, g + H - 0.62);
  // hipped tile roof, ridge along v
  const roofG = hipRoof(D, Ws, 1.6, 0.55);
  cb.geo(tile, roofG, F, Ws / 2, D / 2, g + H, Math.PI / 2);
  cb.box(paintMat('#c0623a', 0.8, 0), F, Ws / 2 - 0.1, Ws / 2 + 0.1, D / 2 - 4.0, D / 2 + 4.0, g + H + 1.6, g + H + 1.72);
  // two solar panels on the south hip (2025 photo)
  const pv = paintMat('#1b2533', 0.25, 0.5);
  { const pg = new THREE.BoxGeometry(1.0, 0.04, 1.6); pg.rotateX(0.33); for (const s of [Ws / 2 - 0.6, Ws / 2 + 0.6]) cb.geo(pv, pg, F, s, D - 2.7, g + H + 1.12); }
  // south front: lettering, two doors, a two-light window
  const S = F.sub(0, D);
  const frieze = letters('VILA REAL DE Sto ANTONIO-GUADIANA', { color: '#1d1e20', font: '700 {px}px Arial, sans-serif', w: 2048, h: 128, px: 96 });
  cb.plane(frieze, S, 3.75, 0.03, g + 3.45, 4.9, 0.34, { transparent: true });
  cb.plane(letters('HOMENS', { color: '#2a2a2a', font: '600 {px}px Arial', w: 256, h: 64, px: 44 }), S, 1.25, 0.03, g + 3.05, 0.55, 0.14, { transparent: true });
  for (const s of [1.85, 3.85]) cb.win(S, s, g + 0.55, 1.2, 2.05, { frame: cream, glass: doorM, cols: 2, rows: 3, ft: 0.1, surround: cream, sw: 0.14 });
  cb.win(S, 5.55, g + 1.9, 1.75, 0.72, { frame: frameW, glass, cols: 2, rows: 1, sill: cream });
  // west side windows, north side door + window
  const Wf = F.sub(0, 0, 1);
  for (const v of [3.2, 7.4, 11.6, 15.8]) cb.win(Wf, v, g + 1.3, 0.9, 1.5, { frame: frameW, glass, cols: 2, rows: 2, surround: cream, sill: cream });
  const N = F.sub(Ws, 0, 2);
  cb.win(N, 3.0, g + 0.3, 1.1, 2.3, { frame: cream, glass: doorM, cols: 2, rows: 3, surround: cream });
  cb.win(N, 6.4, g + 1.3, 0.9, 1.4, { frame: frameW, glass, cols: 2, rows: 2, surround: cream, sill: cream });
  const Ef = F.sub(Ws, D, 3);
  for (const v of [6.2, 10.4, 14.4]) cb.win(Ef, v, g + 1.3, 0.9, 1.4, { frame: frameW, glass, cols: 2, rows: 2, surround: cream, sill: cream });
  // low garden wall in front, with pyramid-capped piers
  const wallG = (s0: number, v0: number, s1: number, v1: number) => {
    const a = F.W(s0, v0), b = F.W(s1, v1), mid: P = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]), Fw = Fr.on(a, b), yy = cb.ground(mid);
    cb.box(white, Fw, 0, len, -0.13, 0.13, yy - 0.3, yy + 0.95); cb.box(cream, Fw, -0.02, len + 0.02, -0.16, 0.16, yy + 0.95, yy + 1.02);
    cb.solid(Fw, 0, len, -0.13, 0.13, yy - 0.3, yy + 1.0);
  };
  const fv = D + 3.6;
  wallG(-0.6, fv, Ws + 0.6, fv); wallG(-0.6, D, -0.6, fv); wallG(Ws + 0.6, D, Ws + 0.6, fv);
  const pyr = new THREE.ConeGeometry(0.36, 0.7, 4).toNonIndexed(); pyr.rotateY(Math.PI / 4); pyr.computeVertexNormals();
  for (const s of [-0.6, Ws + 0.6]) { const yy = cb.ground(F.W(s, fv)); cb.box(white, F, s - 0.3, s + 0.3, fv - 0.3, fv + 0.3, yy - 0.3, yy + 1.25); cb.geo(cream, pyr, F, s, fv, yy + 1.6); }
}

// ================================================================ Tribunal
function tribunal(cb: CB) {
  // s along the east side toward the south front, v toward the west.
  const F = Fr.on([-627.8, 83.9], [-617.1, 123.2]);
  const Ls = 40.8, Dv = 35.0;
  const fp: P[] = [[0, 0], [Ls, 0], [Ls, Dv], [0, Dv]].map(([s, v]) => F.W(s, v));
  const g = cb.base(fp);
  const stone = panelMat('#efe6d3'), roof = M.roofFlat('#978c80'), dark = M.dark(), glass = glassMat('#2c3338');
  const shutter = paintMat('#b9bcbe', 0.5, 0.4), steel = M.steel();
  cb.b.setUV(stone, 2.4);
  const blk = (s0: number, s1: number, v0: number, v1: number, h: number) => {
    cb.box(stone, F, s0, s1, v0, v1, g - 0.6, g + h); cb.solid(F, s0, s1, v0, v1, g - 0.6, g + h);
    cb.box(stone, F, s0 - 0.04, s1 + 0.04, v0 - 0.04, v1 + 0.04, g + h - 0.02, g + h + 0.12);           // coping
    cb.box(roof, F, s0 + 0.15, s1 - 0.15, v0 + 0.15, v1 - 0.15, g + h + 0.02, g + h + 0.06);
  };
  // stepped massive volumes
  blk(0, 25.2, 0, Dv, 8.5);                         // north/back block
  blk(-6.3, 0.1, 14.0, 22.6, 6.0);                  // north annex
  blk(9.0, 25.0, 8.0, 27.0, 11.6);                  // taller core
  blk(25.2, Ls, 31.4, Dv, 8.5);                     // low west strip
  // front block with the recessed portico (entrance centred on v = 18.5)
  const R0 = 13.6, R1 = 23.4, DEEP = 2.6, FL = 0.9, PH = 4.7;
  blk(25.2, Ls, 0, R0, 10.9); blk(25.2, Ls, R1, 31.4, 10.9);
  cb.box(stone, F, 25.2, Ls, R0, R1, g + PH, g + 10.9); cb.solid(F, 25.2, Ls, R0, R1, g + PH, g + 10.9);
  cb.box(stone, F, 25.2, Ls - DEEP, R0, R1, g - 0.6, g + PH); cb.solid(F, 25.2, Ls - DEEP, R0, R1, g - 0.6, g + PH);
  cb.box(stone, F, Ls - DEEP, Ls, R0, R1, g - 0.6, g + FL);                                         // portico floor
  cb.box(roof, F, 25.35, Ls - 0.15, R0, R1, g + 10.92, g + 10.96);
  for (const v of [R0 + (R1 - R0) / 3, R0 + (2 * (R1 - R0)) / 3]) { cb.box(stone, F, Ls - 0.8, Ls - 0.05, v - 0.38, v + 0.38, g + FL, g + PH); cb.solid(F, Ls - 0.8, Ls - 0.05, v - 0.38, v + 0.38, g + FL, g + PH); }
  // back of the portico: two roller shutters and a glazed door
  const back = F.sub(Ls - DEEP, R1, 3);                                             // faces the street, s' = R1 - v
  const bw = (R1 - R0) / 3;
  for (let i = 0; i < 3; i++) {
    const c = bw * (i + 0.5);
    if (i === 1) { cb.win(back, c, g + FL, 2.0, 2.7, { frame: steel, glass, cols: 2, rows: 1 }); continue; }
    cb.box(shutter, back, c - 1.3, c + 1.3, 0, 0.04, g + FL, g + PH - 0.6);
    for (let y = g + FL + 0.12; y < g + PH - 0.6; y += 0.12) cb.box(paintMat('#a6a9ab', 0.5, 0.4), back, c - 1.3, c + 1.3, 0.04, 0.05, y, y + 0.02);
    cb.box(dark, back, c - 1.3, c + 1.3, 0, 0.06, g + PH - 0.6, g + PH - 0.3);
  }
  // wide flight of steps up to the portico
  for (let k = 0; k < 5; k++) {
    const top = g + 0.18 * (k + 1);
    cb.box(stone, F, Ls - 0.1, Ls + 2.4 - k * 0.48, 9.5, 27.5, g - 0.4, top);
  }
  cb.solid(F, Ls, Ls + 2.4, 9.5, 27.5, g - 0.4, g + 0.45);
  // lettering in bronze over the portico
  const front = F.sub(Ls, Dv, 3);                                                   // south face, s' = Dv - v
  const dom = letters('DOMVS IVSTITIÆ', { color: '#6a5634', font: '500 {px}px "Times New Roman", Georgia, serif', w: 2048, h: 192, px: 150, spacing: 30, shadow: 'rgba(40,30,20,0.55)' });
  cb.plane(dom, front, Dv - 18.5, 0.05, g + 6.2, 9.2, 0.86, { transparent: true });
  // floodlights on brackets along the top of the east face, a louvred grille low down
  const E = F.sub(Ls, 0, 2);
  for (const s of [3.5, 7.5, 11.5]) { cb.box(steel, E, s - 0.03, s + 0.03, 0, 0.55, g + 10.0, g + 10.06); cb.box(dark, E, s - 0.12, s + 0.12, 0.45, 0.7, g + 9.85, g + 10.1); }
  const Eb = F.sub(25.2, 0, 2);
  cb.box(dark, Eb, 2, 6.5, 0, 0.04, g + 0.1, g + 1.5);
  for (let y = g + 0.2; y < g + 1.5; y += 0.16) cb.box(steel, Eb, 2, 6.5, 0.04, 0.12, y, y + 0.05);
  // dome skylight on the core
  const dome = new THREE.SphereGeometry(3.4, 24, 10, 0, Math.PI * 2, 0, Math.PI / 2);
  cb.geo(paintMat('#8d9a96', 0.35, 0.45), dome, F, 15.5, 15.8, g + 11.7, 0, 1, 0.5, 1);
  cb.cyl(stone, F, 15.5, 15.8, 3.6, 3.6, g + 11.6, g + 11.9, 28);
  // a few slit windows on the west and north faces (service side)
  const Wf = F.sub(0, Dv);
  for (const s of [4, 8, 12, 16, 20]) cb.win(Wf, s, g + 1.2, 0.6, 2.6, { frame: steel, glass, cols: 1, rows: 1 });
  const N = F.sub(-6.3, 14.0, 1);
  cb.win(N, 4.3, g + 0.05, 1.6, 2.4, { frame: steel, glass, cols: 2, rows: 1 });
}

// ================================================================ Biblioteca Municipal
/** Offsets a closed polygon's edges inward by d[i] (edge i = pts[i] -> pts[i+1]). */
function inset(pts: P[], d: number[]): P[] {
  const n = pts.length;
  let area = 0; for (let i = 0; i < n; i++) { const a = pts[i], b = pts[(i + 1) % n]; area += a[0] * b[1] - b[0] * a[1]; }
  const sgn = area > 0 ? 1 : -1;
  const line = (i: number) => {
    const a = pts[i], b = pts[(i + 1) % n], tx = b[0] - a[0], tz = b[1] - a[1], l = Math.hypot(tx, tz);
    const nx = (-tz / l) * sgn, nz = (tx / l) * sgn;          // inward normal (for x-east/z-south rings)
    return { px: a[0] + nx * d[i], pz: a[1] + nz * d[i], tx: tx / l, tz: tz / l };
  };
  const out: P[] = [];
  for (let i = 0; i < n; i++) {
    const A = line((i - 1 + n) % n), B = line(i);
    const den = A.tx * B.tz - A.tz * B.tx;
    if (Math.abs(den) < 1e-6) { out.push([B.px, B.pz]); continue; }
    const t = ((B.px - A.px) * B.tz - (B.pz - A.pz) * B.tx) / den;
    out.push([A.px + A.tx * t, A.pz + A.tz * t]);
  }
  return out;
}

function biblioteca(cb: CB) {
  const E4: P = [-404.3, 367.3], E0: P = [-392.4, 411.3], E1: P = [-395.4, 417.9], E2: P = [-423.3, 424.8], E3: P = [-436.3, 375.9];
  // corner where the east and south facade lines meet; the chamfer becomes a curve through it (Bezier)
  const ix = (a: P, b: P, c: P, d: P): P => {
    const r = [b[0] - a[0], b[1] - a[1]], s = [d[0] - c[0], d[1] - c[1]], den = r[0] * s[1] - r[1] * s[0];
    const t = ((c[0] - a[0]) * s[1] - (c[1] - a[1]) * s[0]) / den; return [a[0] + r[0] * t, a[1] + r[1] * t];
  };
  const C = ix(E4, E0, E2, E1);
  const A0: P = [E0[0] + (E4[0] - E0[0]) * 0.2, E0[1] + (E4[1] - E0[1]) * 0.2];       // start the curve ~9 m back
  const B0: P = [E1[0] + (E2[0] - E1[0]) * 0.25, E1[1] + (E2[1] - E1[1]) * 0.25];
  const curve: P[] = [];
  for (let i = 1; i < 12; i++) { const t = i / 12, u = 1 - t; curve.push([u * u * A0[0] + 2 * u * t * C[0] + t * t * B0[0], u * u * A0[1] + 2 * u * t * C[1] + t * t * B0[1]]); }
  const ring: P[] = [E4, A0, ...curve, B0, E2, E3];
  const front = ring.length - 2;                         // edges 0 .. front-1 are the street front (east, curve, south)
  const g = cb.base(ring);
  const white = plasterMat('#f4f4f1'), red = paintMat('#b8322c', 0.5, 0.1), stoneG = stoneMat('#8f8c85', false, 0.8);
  const glassB = glassMat('#244a4e'), glassD = glassMat('#1e2528'), frame = paintMat('#d9dcdc', 0.4, 0.5), roof = M.roofFlat('#a0978b');
  cb.b.setUV(white, 3);
  const Y1 = 3.8, TOP = 9.4;
  // recessed ground floor (inset 2.6 m along the front), the white upper volume over it
  const gr = inset(ring, ring.map((_, i) => (i < front ? 2.6 : 0)));
  cb.mass(stoneG, gr, g - 0.6, g + Y1);
  cb.mass(white, ring, g + Y1, g + TOP);
  cb.mass(roof, inset(ring, ring.map(() => 0.25)), g + TOP, g + TOP + 0.04, false);
  const inner = centroid(ring);
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i], b = ring[(i + 1) % ring.length], Fe = Fr.out(a, b, inner), len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (i < front) {
      // glazed band with louvres on the upper volume, from the curve back along both streets
      const along = i === 0 ? [Math.max(0, len - 24), len] : i === front - 1 ? [0, Math.min(len, 13)] : [0, len];
      if (along[1] > along[0] + 0.3) {
        const [s0, s1] = along;
        cb.box(glassB, Fe, s0, s1, 0, 0.03, g + 5.0, g + 7.6);
        const n = Math.max(1, Math.round((s1 - s0) / 1.6));
        for (let k = 0; k <= n; k++) { const s = s0 + ((s1 - s0) * k) / n; cb.box(frame, Fe, s - 0.05, s + 0.05, 0, 0.1, g + 5.0, g + 7.6); }
        for (const y of [5.0, 6.3, 7.6]) cb.box(frame, Fe, s0, s1, 0, 0.08, g + y - 0.04, g + y + 0.04);
        for (const y of [5.55, 6.15, 6.85, 7.4]) cb.box(white, Fe, s0, s1, 0.2, 0.55, g + y, g + y + 0.05);     // louvre blades
        for (let k = 0; k <= n; k += 2) { const s = s0 + ((s1 - s0) * k) / n; cb.box(white, Fe, s - 0.03, s + 0.03, 0.05, 0.6, g + 4.95, g + 7.7); }
        cb.box(white, Fe, s0 - 0.02, s1 + 0.02, 0, 0.62, g + 4.86, g + 4.95);
        cb.box(white, Fe, s0 - 0.02, s1 + 0.02, 0, 0.62, g + 7.72, g + 7.8);
      }
      // red pilotis along the outer line
      const m = Math.max(1, Math.round(len / 5.5));
      if (len < 3 && i % 4 !== 2) continue;
      for (let k = i === 0 ? 1 : 0; k < m; k++) { const s = (len * (k + 0.5)) / m; cb.cyl(red, Fe, s, -0.6, 0.27, 0.27, g - 0.2, g + Y1, 14); cb.solid(Fe, s - 0.27, s + 0.27, -0.87, -0.33, g, g + Y1); }
    } else {
      // plain sides: two rows of strip windows
      for (let s = 3; s < len - 2; s += 4.2) { cb.win(Fe, s, g + 1.0, 1.6, 1.5, { frame, glass: glassD, cols: 2 }); cb.win(Fe, s, g + 5.2, 1.6, 1.5, { frame, glass: glassD, cols: 2 }); }
    }
  }
  // ground-floor glazing behind the pilotis
  for (let i = 0; i < front; i++) {
    const a = gr[i], b = gr[(i + 1) % gr.length], Fe = Fr.out(a, b, inner), len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (len < 0.5) continue;
    cb.box(glassD, Fe, 0.1, len - 0.1, 0, 0.03, g + 0.35, g + Y1 - 0.35);
    const n = Math.max(1, Math.round(len / 1.8));
    for (let k = 0; k <= n; k++) { const s = (len * k) / n; cb.box(frame, Fe, s - 0.04, s + 0.04, 0, 0.07, g + 0.35, g + Y1 - 0.35); }
    cb.box(frame, Fe, 0, len, 0, 0.07, g + 2.6, g + 2.66);
  }
  // lettering on the white band above the glazing, near the curve, and three bare flagpoles at the corner
  const Fe = Fr.out(E4, A0, inner), lenE = Math.hypot(A0[0] - E4[0], A0[1] - E4[1]);
  cb.plane(letters('BIBLIOTECA MUNICIPAL', { color: '#30353a', font: '600 {px}px Arial, sans-serif', w: 2048, h: 160, px: 110, spacing: 12 }), Fe, lenE - 11, 0.04, g + 8.55, 7.5, 0.58, { transparent: true });
  const pole = paintMat('#f2f2f0', 0.4, 0.3);
  const Fc = Fr.out(curve[5], curve[6], inner);
  for (const s of [-3.2, -1.6, 0]) cb.cyl(pole, Fc, s, 3.8, 0.07, 0.05, g, g + 11.5, 10);
}

// ================================================================ Escola Básica Prof. Caldeira Alexandre
function escola(cb: CB) {
  const F = Fr.on([-255.2, 317.6], [-236.3, 313.2]);   // s east, v south
  const white = plasterMat('#f2f0ea'), cream = plasterMat('#e3d7b8'), stone = stoneMat('#cbbfa5', true);
  const frameW = M.frameWhite(), glass = glassMat(), tile = tileMat('#b98664'), blue = paintMat('#2457b5', 0.6, 0.05);
  cb.b.setUV(white, 2.4);
  const fp: P[] = [[0, 0], [19.41, 0], [19.45, 25.37], [23.87, 25.37], [23.87, 34.61], [4.66, 34.66], [4.78, 42.08], [0.05, 42.11]].map(([s, v]) => F.W(s, v));
  const g = cb.base(fp);
  const H = 6.1;
  const ranges: [number, number, number, number, number][] = [   // s0, s1, v0, v1, roof rise
    [0, 19.43, 0, 25.37, 4.6], [0, 23.87, 25.37, 34.63, 3.0], [0, 4.72, 34.63, 42.1, 1.6],
  ];
  for (const [s0, s1, v0, v1, rise] of ranges) {
    cb.box(white, F, s0, s1, v0, v1, g - 0.6, g + H); cb.solid(F, s0, s1, v0, v1, g - 0.6, g + H);
    cb.box(stone, F, s0 - 0.04, s1 + 0.04, v0 - 0.04, v1 + 0.04, g - 0.2, g + 0.7);
    cb.box(cream, F, s0 - 0.18, s1 + 0.18, v0 - 0.18, v1 + 0.18, g + H - 0.3, g + H);
    const w = s1 - s0, d = v1 - v0;
    const roof = w >= d ? hipRoof(w, d, rise, 0.5) : hipRoof(d, w, rise, 0.5);
    cb.geo(tile, roof, F, (s0 + s1) / 2, (v0 + v1) / 2, g + H, w >= d ? 0 : Math.PI / 2);
  }
  // classroom windows on every outward face, two storeys
  const cls = { frame: frameW, glass, cols: 3, rows: 2, surround: cream, sw: 0.16, sill: cream } as const;
  const run = (Fe: Fr, len: number, door?: number) => {
    const n = Math.max(1, Math.floor((len - 1.5) / 3.6));
    for (let k = 0; k < n; k++) {
      const s = (len * (k + 0.5)) / n;
      if (door !== undefined && k === door) cb.win(Fe, s, g + 0.15, 1.8, 2.5, { frame: frameW, glass, cols: 2, rows: 3, surround: cream, sw: 0.2 });
      else cb.win(Fe, s, g + 1.0, 2.0, 1.7, cls);
      cb.win(Fe, s, g + 3.9, 2.0, 1.6, cls);
    }
  };
  run(F.sub(19.43, 0, 2), 19.43);                                        // north
  run(F.sub(19.43, 25.37, 3), 25.37, 3);                                     // east of the main block
  run(F.sub(23.87, 34.63, 3), 9.26);                                     // east of the south range
  run(F.sub(0, 0, 1), 42.1, 5);                                          // west
  run(F.sub(4.72, 34.63), 19.15);                                        // south of the south range
  // the fenced sports court in the yard (on the ortho; the ML footprint -259 had made it a 6 m block)
  {
    const c0: P = [-231, 304], c1: P = [-220.5, 302.2], c2: P = [-215, 325], c3: P = [-226.5, 327];
    const Fc = Fr.on(c0, c1), W = Math.hypot(c1[0] - c0[0], c1[1] - c0[1]), Lc = 23.4, yy = cb.ground(Fc.W(W / 2, Lc / 2));
    void c2; void c3;
    const court = new THREE.MeshStandardMaterial({ color: '#3d6b45', roughness: 0.9 }), line = paintMat('#f1f1ec', 0.8, 0);
    cb.box(court, Fc, 0, W, 0, Lc, yy - 0.3, yy + 0.06);
    const ln = (s0: number, s1: number, o0: number, o1: number) => cb.box(line, Fc, s0, s1, o0, o1, yy + 0.06, yy + 0.07);
    ln(0.5, W - 0.5, 0.5, 0.6); ln(0.5, W - 0.5, Lc - 0.6, Lc - 0.5); ln(0.5, 0.6, 0.5, Lc - 0.5); ln(W - 0.6, W - 0.5, 0.5, Lc - 0.5); ln(0.5, W - 0.5, Lc / 2 - 0.05, Lc / 2 + 0.05);
    const ring = new THREE.RingGeometry(1.45, 1.55, 32); ring.rotateX(-Math.PI / 2); cb.geo(line, ring, Fc, W / 2, Lc / 2, yy + 0.075);
    const goalM = paintMat('#f4f4f2', 0.4, 0.2);
    for (const o of [0.6, Lc - 0.6]) { for (const s of [W / 2 - 1.5, W / 2 + 1.5]) cb.cyl(goalM, Fc, s, o, 0.05, 0.05, yy, yy + 2.0, 8); cb.box(goalM, Fc, W / 2 - 1.55, W / 2 + 1.55, o - 0.05, o + 0.05, yy + 1.95, yy + 2.05); }
    const fenceM = new THREE.MeshStandardMaterial({ color: '#2f4a3a', roughness: 0.6, metalness: 0.4, transparent: true, opacity: 0.35, side: THREE.DoubleSide, depthWrite: false });
    const fpost = paintMat('#2d3f33', 0.5, 0.5);
    const sides: [number, number, number, number][] = [[0, 0, W, 0], [W, 0, W, Lc], [W, Lc, 0, Lc], [0, Lc, 0, 0]];
    for (const [s0, o0, s1, o1] of sides) {
      const a = Fc.W(s0, o0), b = Fc.W(s1, o1), Fe = Fr.on(a, b), len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      for (let s = 0; s <= len + 0.01; s += len / Math.round(len / 3)) cb.box(fpost, Fe, s - 0.04, s + 0.04, -0.04, 0.04, yy, yy + 4.5);
      cb.box(fpost, Fe, 0, len, -0.03, 0.03, yy + 4.45, yy + 4.52);
      cb.box(paintMat('#2f4a3a', 0.6, 0.3), Fe, 0, len, -0.02, 0.02, yy, yy + 1.0);
      cb.panel(fenceM, Fe, 0, len, yy + 1.0, yy + 4.5);
      cb.solid(Fe, 0, len, -0.05, 0.05, yy, yy + 4.5);
    }
  }
  // perimeter wall round the yard (read off the ortho), pierced screens, blue base band, mesh fence on top
  const yard: P[] = [[-257.5, 373.5], [-258.5, 304.5], [-212.5, 300.5], [-205.5, 371.5]];
  const gate = { edge: 2, at: 0, w: 4.2 };                                 // on the east wall, near the north corner
  const gateAt: P = [-210.8, 317.4];                                        // (Mapillary 2024, heading 240 from the street)
  const screenTex = textTex(256, 128, (x) => {
    x.fillStyle = '#f1f0ea'; x.fillRect(0, 0, 256, 128); x.fillStyle = '#4b4f52';
    for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) {
      const cx = 32 + i * 64, cy = 32 + j * 64;
      x.beginPath(); x.moveTo(cx, cy - 22); x.lineTo(cx + 22, cy + 18); x.lineTo(cx - 22, cy + 18); x.closePath(); x.fill();
      x.beginPath(); x.moveTo(cx + 32, cy + 22 - 32); x.lineTo(cx + 32 + 14, cy - 10 - 0); x.lineTo(cx + 32 - 14, cy - 10); x.closePath(); x.fill();
    }
  });
  const screen = new THREE.MeshStandardMaterial({ map: screenTex, roughness: 0.9 });
  cb.b.setUV(screen, 1, true);
  const mesh = new THREE.MeshStandardMaterial({ color: '#2f4a3a', roughness: 0.6, metalness: 0.4, transparent: true, opacity: 0.35, side: THREE.DoubleSide, depthWrite: false });
  const post = paintMat('#2d3f33', 0.5, 0.5);
  const inner = centroid(yard);
  for (let i = 0; i < yard.length; i++) {
    const a = yard[i], b = yard[(i + 1) % yard.length], Fe = Fr.out(a, b, inner), len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (i === gate.edge) gate.at = (gateAt[0] - Fe.ox) * Fe.tx + (gateAt[1] - Fe.oz) * Fe.tz;     // along this frame
    const segs: [number, number][] = i === gate.edge ? [[0, gate.at - gate.w / 2 - 0.5], [gate.at + gate.w / 2 + 0.5, len]] : [[0, len]];
    for (const [s0, s1] of segs) {
      for (let s = s0; s < s1 - 0.01; s += 4) {
        const e = Math.min(s1, s + 4), mid = Fe.W((s + e) / 2, 0), yy = cb.ground(mid);
        cb.box(white, Fe, s, e, -0.12, 0.12, yy - 0.4, yy + 1.9);
        cb.box(blue, Fe, s, e, -0.13, 0.13, yy - 0.4, yy + 0.65);
        cb.box(white, Fe, s - 0.02, e + 0.02, -0.16, 0.16, yy + 1.9, yy + 2.0);
        cb.box(white, Fe, e - 0.2, e, -0.17, 0.17, yy, yy + 2.05);                           // pier
        if (e - s > 2.4) cb.box(screen, Fe, (s + e) / 2 - 1.4, (s + e) / 2 + 1.2, -0.135, 0.135, yy + 0.975, yy + 1.725);
        cb.solid(Fe, s, e, -0.13, 0.13, yy - 0.4, yy + 2.0);
        if (i === gate.edge || i === 1) {                                                     // mesh fence on the street walls
          cb.box(post, Fe, e - 0.04, e + 0.04, -0.04, 0.04, yy + 2.0, yy + 4.4);
          cb.panel(mesh, Fe, s, e, yy + 2.0, yy + 4.4);
          cb.box(post, Fe, s, e, -0.03, 0.03, yy + 4.35, yy + 4.42);
        }
      }
    }
    if (i === gate.edge) {
      // curved white portal with blue trim: two piers, a wavy lintel with a tile panel, gates
      const s0 = gate.at - gate.w / 2, s1 = gate.at + gate.w / 2, yy = cb.ground(Fe.W(gate.at, 0));
      for (const s of [s0 - 0.35, s1 + 0.35]) { cb.box(white, Fe, s - 0.4, s + 0.4, -0.35, 0.35, yy - 0.4, yy + 2.9); cb.box(cream, Fe, s - 0.3, s + 0.3, -0.36, 0.36, yy, yy + 2.6); cb.box(blue, Fe, s - 0.41, s + 0.41, -0.36, 0.36, yy - 0.4, yy + 0.3); cb.solid(Fe, s - 0.4, s + 0.4, -0.35, 0.35, yy, yy + 2.9); }
      const shape = new THREE.Shape();
      const hw = gate.w / 2 + 0.75;
      shape.moveTo(-hw, 0); shape.lineTo(hw, 0); shape.lineTo(hw, 0.9);
      shape.bezierCurveTo(hw - 0.8, 0.9, hw - 1.0, 1.75, 0, 1.75);
      shape.bezierCurveTo(-hw + 1.0, 1.75, -hw + 0.8, 0.9, -hw, 0.9); shape.closePath();
      const hole = new THREE.Path(); hole.moveTo(-gate.w / 2, -0.01); hole.lineTo(gate.w / 2, -0.01); hole.lineTo(gate.w / 2, 0.15);
      hole.quadraticCurveTo(0, 0.75, -gate.w / 2, 0.15); hole.closePath(); shape.holes.push(hole);
      const lint = new THREE.ExtrudeGeometry(shape, { depth: 0.6, bevelEnabled: false }); lint.translate(0, 0, -0.3);
      cb.geo(white, lint, Fe, gate.at, 0, yy + 2.9);
      // blue trim following the top curve
      const trim = new THREE.Shape();
      trim.moveTo(hw + 0.05, 0.85); trim.bezierCurveTo(hw - 0.8, 0.85, hw - 1.0, 1.7, 0, 1.7); trim.bezierCurveTo(-hw + 1.0, 1.7, -hw + 0.8, 0.85, -hw - 0.05, 0.85);
      trim.lineTo(-hw - 0.05, 0.97); trim.bezierCurveTo(-hw + 0.8, 0.97, -hw + 1.0, 1.84, 0, 1.84); trim.bezierCurveTo(hw - 1.0, 1.84, hw - 0.8, 0.97, hw + 0.05, 0.97); trim.closePath();
      const trimG = new THREE.ExtrudeGeometry(trim, { depth: 0.66, bevelEnabled: false }); trimG.translate(0, 0, -0.33);
      cb.geo(blue, trimG, Fe, gate.at, 0, yy + 2.9);
      cb.box(blue, Fe, gate.at - hw - 0.05, gate.at + hw + 0.05, -0.33, 0.33, yy + 2.86, yy + 2.94);
      const azul = textTex(128, 128, (x) => { x.fillStyle = '#eef1f6'; x.fillRect(0, 0, 128, 128); x.strokeStyle = '#2457b5'; x.lineWidth = 6; x.strokeRect(8, 8, 112, 112); x.beginPath(); x.arc(64, 64, 34, 0, Math.PI * 2); x.stroke(); x.beginPath(); x.moveTo(64, 20); x.lineTo(64, 108); x.moveTo(20, 64); x.lineTo(108, 64); x.stroke(); });
      for (const side of [1, -1]) cb.plane(azul, Fe, gate.at, 0.31 * side, yy + 3.85, 0.7, 0.7, { back: side < 0 });
      // the gate leaves: dark green bars
      for (const side of [-1, 1]) {
        const sa = gate.at + (side * gate.w) / 4;
        cb.box(post, Fe, sa - gate.w / 4 + 0.05, sa + gate.w / 4 - 0.05, -0.03, 0.03, yy + 0.1, yy + 0.16);
        cb.box(post, Fe, sa - gate.w / 4 + 0.05, sa + gate.w / 4 - 0.05, -0.03, 0.03, yy + 2.4, yy + 2.46);
        for (let s = sa - gate.w / 4 + 0.1; s < sa + gate.w / 4; s += 0.14) cb.box(post, Fe, s - 0.015, s + 0.015, -0.015, 0.015, yy + 0.1, yy + 2.46);
      }
    }
  }
}

// ================================================================ Bombeiros Voluntários (HQ, OSM 686639720)
function bombeiros(cb: CB) {
  const H0: P = [-453, 304.7], H1: P = [-428.8, 299.1], H2: P = [-422.4, 322.9], H3: P = [-439.9, 327.4], H4: P = [-442.1, 320.3], H5: P = [-448.8, 321.6];
  const ring: P[] = [H0, H1, H2, H3, H4, H5];
  const inner: P = [-436, 312];
  const g = cb.base(ring);
  const white = plasterMat('#f3f2ee'), grey = plasterMat('#a3a5a6'), ochre = plasterMat('#d9cb98'), tile = tileMat('#b27c5c');
  const maroon = paintMat('#7b1e2c', 0.5, 0.15), glass = glassMat('#323a42'), red = paintMat('#c9242c', 0.5, 0.1);
  const steel = M.steel();
  cb.b.setUV(white, 2.4);
  const EAVE = 11.6;
  cb.mass(white, ring, g - 0.6, g + EAVE);
  cb.mass(grey, inset(ring, ring.map(() => -0.05)), g - 0.3, g + 0.9, false);                        // grey plinth
  // hipped tile roofs over the L
  const F = Fr.on(H0, H1);                                                                            // s east, v south
  cb.box(white, F, -0.3, 25.5, -0.3, 17.8, g + EAVE - 0.3, g + EAVE);
  cb.box(white, F, 7.2, 26.0, 17.5, 25.1, g + EAVE - 0.3, g + EAVE);
  cb.geo(tile, hipRoof(25.3, 17.5, 1.55, 0.45), F, 12.6, 8.75, g + EAVE);
  cb.geo(tile, hipRoof(18.4, 12.5, 1.4, 0.45), F, 16.6, 18.6, g + EAVE);

  const wm = { frame: maroon, glass, cols: 2, rows: 3, ft: 0.07 } as const;
  /** Window rows of a plain section: ground, first (in a grey frame) and second floors, "Bombeiros" between. */
  const section = (Fe: Fr, s0: number, s1: number, word?: string) => {
    const n = Math.max(1, Math.round((s1 - s0) / 1.28)), step = (s1 - s0) / n;
    for (let k = 0; k < n; k++) {
      const s = s0 + step * (k + 0.5);
      cb.win(Fe, s, g + 1.35, 0.92, 1.35, wm);
      cb.win(Fe, s, g + 4.35, 0.92, 2.1, wm);
      cb.win(Fe, s, g + 8.45, 0.92, 2.1, wm);
    }
    const fr = (y0: number, y1: number) => {
      cb.box(grey, Fe, s0 + 0.1, s1 - 0.1, 0, 0.07, y0, y0 + 0.32); cb.box(grey, Fe, s0 + 0.1, s1 - 0.1, 0, 0.07, y1 - 0.32, y1);
      cb.box(grey, Fe, s0 + 0.1, s0 + 0.42, 0, 0.07, y0, y1); cb.box(grey, Fe, s1 - 0.42, s1 - 0.1, 0, 0.07, y0, y1);
    };
    fr(g + 0.9, g + 3.05); fr(g + 3.95, g + 6.8);
    for (let k = 1; k < n; k++) cb.box(grey, Fe, s0 + step * k - 0.06, s0 + step * k + 0.06, 0, 0.05, g + 4.0, g + 6.75);
    if (word) cb.plane(letters(word, { color: '#c4232b', font: word === word.toUpperCase() ? '700 {px}px "Bahnschrift", Arial, sans-serif' : '700 {px}px "Bahnschrift", "Arial Rounded MT Bold", Arial, sans-serif', w: 1024, h: 160, px: 120, spacing: word === word.toUpperCase() ? 6 : 26 }), Fe, (s0 + s1) / 2, 0.04, g + 7.6, Math.min(6.4, s1 - s0 - 0.8), 1.0, { transparent: true });
  };
  /** A gabled tower bay on a face: proud body, chamfered gable top, grey outline, tall arched window, ochre panels. */
  const tower = (Fe: Fr, s0: number, s1: number, door = false) => {
    const w = s1 - s0, c = (s0 + s1) / 2, P0 = 0.3;
    cb.box(white, Fe, s0, s1, 0, P0, g - 0.3, g + EAVE);
    const sh = new THREE.Shape(), hw = w / 2;
    sh.moveTo(-hw, 0); sh.lineTo(hw, 0); sh.lineTo(hw, 0.7); sh.lineTo(hw - 1.1, 1.85); sh.lineTo(-hw + 1.1, 1.85); sh.lineTo(-hw, 0.7); sh.closePath();
    const gable = new THREE.ExtrudeGeometry(sh, { depth: 2.4 + P0, bevelEnabled: false }); gable.translate(0, 0, -2.4);
    cb.geo(white, gable, Fe, c, 0, g + EAVE);
    // grey outline: sides and the chamfered top
    cb.box(grey, Fe, s0 - 0.02, s0 + 0.45, P0, P0 + 0.05, g + 0.9, g + EAVE + 0.7);
    cb.box(grey, Fe, s1 - 0.45, s1 + 0.02, P0, P0 + 0.05, g + 0.9, g + EAVE + 0.7);
    const sl = Math.hypot(1.1, 1.15);
    const bar = (x: number, y: number, rz: number, len: number) => { const bg = new THREE.BoxGeometry(len, 0.42, 0.05); bg.rotateZ(rz); cb.geo(grey, bg, Fe, x, P0 + 0.025, y); };
    bar(c - hw + 0.62, g + EAVE + 1.2, Math.atan2(1.15, 1.1), sl - 0.15);
    bar(c + hw - 0.62, g + EAVE + 1.2, -Math.atan2(1.15, 1.1), sl - 0.15);
    bar(c, g + EAVE + 1.64, 0, w - 2.0);
    cb.box(grey, Fe, s0, s1, P0, P0 + 0.04, g + EAVE + 1.85, g + EAVE + 1.95);
    // tall arched window with a grey arch band
    const aw = Math.min(2.7, w - 1.6), ay = g + 7.9, ah = 2.2;
    cb.box(ochre, Fe, c - aw / 2 - 0.2, c + aw / 2 + 0.2, P0, P0 + 0.03, g + 7.0, ay);
    cb.win(Fe.sub(0, P0), c, ay, aw, ah, { frame: maroon, glass, cols: 4, rows: 3, arch: true, surround: grey, sw: 0.3, sp: 0.05 });
    // lower floors: three-light windows with ochre panels between
    for (const [y, h] of [[1.35, 1.35], [4.35, 2.1]] as [number, number][]) {
      if (door && y < 2) { cb.win(Fe.sub(0, P0), c, g + 0.15, 1.7, 2.7, { frame: maroon, glass, cols: 2, rows: 3, surround: grey, sw: 0.2 }); continue; }
      for (const d of [-0.95, 0, 0.95]) cb.win(Fe.sub(0, P0), c + d, g + y, 0.82, h, wm);
    }
    cb.box(ochre, Fe, c - aw / 2 - 0.2, c + aw / 2 + 0.2, P0, P0 + 0.03, g + 2.8, g + 4.2);
    cb.solid(Fe, s0, s1, -0.5, P0, g, g + EAVE + 1.8);
  };
  // north face (street), runs east -> west: NE tower, "Bombeiros" section, arched bay, NW tower
  const N = Fr.out(H0, H1, inner);
  const lenN = Math.hypot(H1[0] - H0[0], H1[1] - H0[1]);
  tower(N, 0, 6.2); section(N, 6.2, lenN - 10.4, 'Bombeiros'); tower(N, lenN - 6.2, lenN);
  {
    // arched bay next to the NW tower: ochre spandrels, arched top window
    const s0 = lenN - 10.4, s1 = lenN - 6.2, c = (s0 + s1) / 2;
    for (const [y, h] of [[1.35, 1.35], [4.35, 2.1]] as [number, number][]) for (const d of [-0.95, 0, 0.95]) cb.win(N, c + d, g + y, 0.82, h, wm);
    cb.box(ochre, N, s0 + 0.2, s1 - 0.2, 0, 0.03, g + 2.8, g + 4.2); cb.box(ochre, N, s0 + 0.2, s1 - 0.2, 0, 0.03, g + 6.55, g + 7.9);
    cb.win(N, c, g + 7.9, 2.9, 2.0, { frame: maroon, glass, cols: 4, rows: 2, arch: true, surround: grey, sw: 0.3 });
    cb.box(grey, N, s0, s0 + 0.35, 0, 0.05, g + 0.9, g + EAVE); cb.box(grey, N, s1 - 0.35, s1, 0, 0.05, g + 0.9, g + EAVE);
  }
  // east face, runs south -> north: SE tower with the entrance, section, NE tower (shared corner)
  const E = Fr.out(H1, H2, inner);
  const lenE = Math.hypot(H2[0] - H1[0], H2[1] - H1[1]);
  tower(E, 0, 6.4, true); section(E, 6.4, lenE - 6.2, 'Bombeiros'); tower(E, lenE - 6.2, lenE);
  {
    const em = textTex(256, 256, (x) => { x.fillStyle = '#c9242c'; x.beginPath(); x.arc(128, 128, 120, 0, Math.PI * 2); x.fill(); x.strokeStyle = '#f3e3b0'; x.lineWidth = 10; x.beginPath(); x.arc(128, 128, 96, 0, Math.PI * 2); x.stroke(); x.fillStyle = '#f3e3b0'; x.font = '900 70px Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('BV', 128, 132); });
    cb.plane(em, E, 7.2, 0.08, g + 3.4, 0.8, 0.8, { transparent: true });
  }
  // west face, runs north -> south: NW tower and a "BOMBEIROS" section
  const Wf = Fr.out(H5, H0, inner);
  const lenW = Math.hypot(H0[0] - H5[0], H0[1] - H5[1]);
  tower(Wf, 0, 6.2); section(Wf, 6.2, lenW - 0.3, 'BOMBEIROS');
  // south (yard) face: the engine bays, red sectional doors
  const S = Fr.out(H2, H3, inner);
  const lenS = Math.hypot(H3[0] - H2[0], H3[1] - H2[1]);
  for (let k = 0; k < 3; k++) {
    const c = 2.6 + k * 4.6;
    if (c + 2 > lenS) break;
    cb.box(grey, S, c - 2.0, c + 2.0, 0, 0.08, g + 4.1, g + 4.35);
    cb.box(red, S, c - 1.8, c + 1.8, 0, 0.04, g, g + 4.1);
    for (let y = g + 0.5; y < g + 4.1; y += 0.5) cb.box(paintMat('#a91d24', 0.5, 0.1), S, c - 1.8, c + 1.8, 0.04, 0.06, y - 0.02, y);
    cb.box(glass, S, c - 1.6, c + 1.6, 0.04, 0.07, g + 2.5, g + 2.9);
  }
  for (let s = 1.2; s < lenS - 0.6; s += 1.3) { cb.win(S, s, g + 5.0, 0.9, 1.6, wm); cb.win(S, s, g + 8.5, 0.9, 1.6, wm); }
  const S2 = Fr.out(H4, H5, inner), S3 = Fr.out(H3, H4, inner);
  for (const [Fe, len] of [[S2, Math.hypot(H5[0] - H4[0], H5[1] - H4[1])], [S3, Math.hypot(H4[0] - H3[0], H4[1] - H3[1])]] as [Fr, number][]) {
    for (let s = 1.0; s < len - 0.5; s += 1.3) { cb.win(Fe, s, g + 1.4, 0.9, 1.4, wm); cb.win(Fe, s, g + 5.0, 0.9, 1.6, wm); cb.win(Fe, s, g + 8.5, 0.9, 1.6, wm); }
  }
  // eagle relief monument on its grey pedestal in front of the east front's corner tower by the roundabout (Postal
  // 2021-03 photo, Street View 2024-09 / 2026-05, Ricardo's marks 5 Dec), facing east; three flags along the north
  // front just past the same corner (Ricardo's marks). N runs from the north-east corner, E towards it.
  {
    const Mf = E.sub(lenE - 3.0, 2.2);
    const mg = (a: number, b: number, o0: number, o1: number, y0: number, y1: number) => cb.box(grey, Mf, a, b, o0, o1, y0, y1);
    const yy = cb.ground(Mf.W(0, 0));
    mg(-1.5, 1.5, -0.6, 0.6, yy - 0.3, yy + 0.35); mg(-1.3, 1.3, -0.45, 0.45, yy + 0.35, yy + 1.9);
    const plaque = textTex(512, 512, (x) => {
      const gr = x.createLinearGradient(0, 0, 512, 512); gr.addColorStop(0, '#3f6b58'); gr.addColorStop(1, '#2a4a3c'); x.fillStyle = gr; x.fillRect(0, 0, 512, 512);
      x.fillStyle = '#5e8f78'; x.strokeStyle = '#1e352b'; x.lineWidth = 6;
      x.beginPath(); x.moveTo(256, 120); x.lineTo(300, 170); x.lineTo(470, 90); x.lineTo(420, 210); x.lineTo(470, 230); x.lineTo(330, 280);
      x.lineTo(300, 420); x.lineTo(256, 470); x.lineTo(212, 420); x.lineTo(182, 280); x.lineTo(42, 230); x.lineTo(92, 210); x.lineTo(42, 90); x.lineTo(212, 170); x.closePath(); x.fill(); x.stroke();
      x.beginPath(); x.arc(256, 110, 34, 0, Math.PI * 2); x.fill(); x.stroke();
      for (let i = 0; i < 6; i++) { x.beginPath(); x.moveTo(100 + i * 20, 120 + i * 18); x.lineTo(230, 230); x.moveTo(412 - i * 20, 120 + i * 18); x.lineTo(282, 230); x.stroke(); }
      x.fillStyle = '#7fb39a'; x.fillRect(222, 300, 68, 90);
    });
    cb.box(paintMat('#2f5446', 0.4, 0.6), Mf, -1.15, 1.15, 0.45, 0.5, yy + 1.9, yy + 4.1);
    cb.plane(plaque, Mf, 0, 0.51, yy + 3.0, 2.25, 2.15);
    const txt = textTex(512, 128, (x) => { x.fillStyle = '#2a2c2e'; x.fillRect(0, 0, 512, 128); x.fillStyle = '#c9c3b2'; x.font = '600 30px Georgia'; x.textAlign = 'center'; x.fillText('AOS BOMBEIROS VOLUNTÁRIOS', 256, 56); x.fillText('DE VILA REAL DE SANTO ANTÓNIO', 256, 96); });
    cb.plane(txt, Mf, 0, 0.46, yy + 1.0, 1.9, 0.48);
    cb.solid(Mf, -1.3, 1.3, -0.6, 0.6, yy, yy + 4.1);
    flagpole(cb, steel, N, 4.1, 1.6, g, 9.5, 'pt');
    flagpole(cb, steel, N, 6.4, 1.6, g, 9.0, 'red-white');
    flagpole(cb, steel, N, 8.7, 1.6, g, 9.0, 'white');
  }
}
