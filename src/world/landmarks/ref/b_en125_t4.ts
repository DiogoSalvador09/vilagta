// EN125 in town (Avenida Fernando Salgueiro Maia) x -1181 .. -1295: the row of houses on the north side, from Diogo's
// Street View shots (data/refs/sv, 2026-05; reference only). South-facing fronts, s from the west, at the back of the
// pavement; openings in the order the photos show.
//  - 374543822: ochre-yellow, two storeys: an arched porch with a green half gate, green shutters upstairs.
//  - 374543823: two storeys: a grey stippled ground floor on a black plinth (a grey door with a diamond light, a white
//    louvred window), white upstairs behind a white railed balcony.
//  - 374543825: an old cottage on a flaking green plinth: two red arched doors either side of the white "RENT A BIKE"
//    board with its red arrow, a green-framed window, a door in the recess at its east end.
//  - 374543826: white: a window and a white door.
//  - 374543827: BikeBox: a red fascia, a brown door and a window behind a diamond iron grille over black marble;
//    upstairs a white balustrade balcony.
//  - 374543835: an old white house, the plaster coming away: a boarded window, a worn timber door, meter boxes, a
//    white iron grille door, a window.
//  - 374543834: a white cottage: a narrow glazed door and a roller-shuttered window.
//  - 374543833: two storeys: a brown door and a wide brown glazed double door; upstairs a loggia of two arches with
//    black railings, a hip roof.
//  - 374543832: white with a yellow cornice band: two windows and a glazed door.
//  - 374543831: pink: the door in an arched porch, a louvred window.
//  - 374543830: white under a crenellated parapet, thin blue bands framing its windows and door.
//  - 374543829: a white cottage behind a low white wall with a green gate: two louvred windows either side of the door.
// South side: 374538439, a white cottage in its garden behind a white wall with balusters and brown gates.
import * as THREE from 'three';
import { paintMat } from './kit';
import type { CB } from './kit';
import type { RefModule } from './index';
import { house, mats, type Opening } from './facade';
import { gardenWall, tileEave, sign, panel } from './en125Kit';

const W = '#f4f3ef';

function build(cb: CB) {
  const wf = { c: '#eeeeea', w: 0.07 };
  const lw = (s: number, w = 0.9, col = '#f6f6f3', frame: Opening['frame'] = wf): Opening => ({ kind: 'win', s, w, y0: 1.0, h: 1.15, col, fill: 'louvres', frame });
  // ---- 3822 ----
  const gr = '#2f6a3c';
  house(cb, {
    a: [-1219.8, 296], b: [-1213.6, 295], ring: [[-1211.5, 294.6], [-1211.9, 292.2], [-1214, 292.5], [-1213.6, 295], [-1219.8, 296], [-1221.7, 284.1], [-1218, 283.5], [-1217.2, 287.8], [-1212.5, 287], [-1211, 294.6]],
    eave: 6.7, wall: mats.plaster('#ecd08a'), plinth: { y: 0.45, c: '#c9915e' }, cornice: '#f3ecd8',
    openings: [
      { kind: 'door', s: 1.3, w: 1.3, y0: 0.05, h: 2.6, col: gr, fill: 'bars', frame: { c: '#f3ecd8', w: 0.12 }, arch: 0.6, depth: 1.0 },
      { kind: 'win', s: 4.4, w: 1.0, y0: 1.0, h: 1.15, col: gr, fill: 'louvres', frame: wf },
      { ...lw(1.4, 0.9, gr), y0: 3.9 }, { ...lw(4.4, 0.9, gr), y0: 3.9 },
    ],
  });
  // ---- 3823 ----
  const grey = paintMat('#b6b2ad', 0.9, 0);
  const h23 = house(cb, {
    a: [-1225.2, 296.8], b: [-1219.8, 296], ring: [[-1219.8, 296], [-1225.2, 296.8], [-1226.3, 288.6], [-1227.4, 281.6], [-1222.2, 280.8], [-1221.7, 284.1]],
    eave: 5.9, wall: mats.plaster('#f5f5f2'), base: { y: 2.9, m: grey }, plinth: { y: 0.6, c: '#1f2022', stone: true },
    openings: [
      { kind: 'door', s: 1.4, w: 0.95, y0: 0.05, h: 2.25, col: '#5d6064', fill: 'bars', frame: { c: '#e9e9e5', w: 0.06 } },
      lw(3.6, 1.1),
      { kind: 'french', s: 1.6, w: 0.9, y0: 3.15, h: 2.1, col: '#f6f6f3', fill: 'louvres', frame: wf },
      { kind: 'win', s: 3.7, w: 1.0, y0: 3.8, h: 1.1, col: '#f6f6f3', fill: 'louvres', frame: wf },
    ],
    balconies: [{ s0: 0.3, s1: 5.2, y: 3.1, d: 0.6, rail: '#f2f2ee', edge: '#f2f2ee' }],
  });
  void h23;
  // ---- 3825: Rent a bike ----
  const redD = '#9c3424', grn = '#7f9a6c';
  const h25 = house(cb, {
    a: [-1236.8, 298.4], b: [-1228.4, 297.2], ring: [[-1225.2, 296.8], [-1226.2, 296.9], [-1226.5, 294.4], [-1228.8, 294.7], [-1228.4, 297.2], [-1236.8, 298.4], [-1237.9, 290.5], [-1237.9, 290.2], [-1226.3, 288.6]],
    eave: 3.3, wall: mats.plaster('#efe9d8'), base: { y: 0.8, m: paintMat(grn, 0.9, 0) },
    openings: [
      { kind: 'door', s: 1.3, w: 1.0, y0: 0.05, h: 2.3, col: redD, fill: 'panels', frame: 'none', arch: 0.25 },
      { kind: 'door', s: 4.5, w: 1.0, y0: 0.05, h: 2.3, col: redD, fill: 'panels', frame: 'none', arch: 0.25 },
      { kind: 'win', s: 6.4, w: 0.8, y0: 1.0, h: 1.05, col: '#e6e6e0', fill: 'glass', cols: 2, rows: 2, frame: { c: grn, w: 0.1 } },
      { kind: 'door', s: 7.9, w: 0.8, y0: 0.05, h: 2.15, col: '#d8c38a', fill: 'panels', frame: 'none' },
    ],
  });
  cb.plane(textBoard(), h25.F, 2.9, 0.04, h25.g + 1.55, 1.5, 1.0);
  tileEave(cb, h25.F, 8.5, h25.g + 3.3, '#b5603f', 1.0, 0.4);
  // ---- 3826 ----
  house(cb, {
    a: [-1241, 299.1], b: [-1236.8, 298.4], ring: [[-1236.8, 298.4], [-1241, 299.1], [-1241.3, 297.1], [-1243.1, 297.3], [-1242.8, 299.3], [-1243.1, 299.4], [-1244.3, 291.4], [-1237.9, 290.5]],
    eave: 3.5, parapet: 4.0, wall: mats.plaster('#f6f6f3'), plinth: { y: 0.3, c: '#dedcd5' },
    openings: [lw(1.2, 0.9, '#f2f2ee'), { kind: 'door', s: 3.1, w: 0.85, y0: 0.05, h: 2.2, col: '#f2f2ee', fill: 'bars', frame: wf }],
  });
  // ---- 3827: BikeBox ----
  const h27 = house(cb, {
    a: [-1248.2, 300.2], b: [-1243.1, 299.4], ring: [[-1243.1, 299.4], [-1248.2, 300.2], [-1249.5, 291], [-1251.1, 291.2], [-1251.3, 289.9], [-1252.3, 282.9], [-1245.9, 281.9], [-1244.3, 291.4]],
    eave: 6.9, wall: mats.plaster('#f6f6f3'), plinth: { y: 0.7, c: '#232527', stone: true }, cornice: '#efeeea',
    openings: [
      { kind: 'door', s: 1.1, w: 0.95, y0: 0.05, h: 2.3, col: '#4a3326', fill: 'glass', cols: 1, rows: 3, frame: { c: '#3a2a20', w: 0.08 } },
      { kind: 'win', s: 3.4, w: 1.9, y0: 0.75, h: 1.6, col: '#2e2e2e', fill: 'bars', frame: { c: '#3a2a20', w: 0.08 } },
      { kind: 'french', s: 2.6, w: 1.1, y0: 3.6, h: 2.0, col: '#f6f6f3', fill: 'glass', cols: 2, rows: 2, frame: wf },
    ],
  });
  sign(cb, h27.F, h27.g, 2.6, 2.6, 5.0, 0.55, panel('#d8322b', [{ t: 'BIKEBOX', c: '#ffffff', s: 0.6 }], 1024, 112));
  balustrade(cb, h27.F, h27.g + 3.5, 0.2, 5.0, 0.8);
  // ---- 3835 ----
  house(cb, {
    a: [-1258.2, 301.9], b: [-1248.2, 300.2], ring: [[-1259.4, 293.6], [-1259.6, 291.2], [-1256.1, 290.7], [-1255.8, 293.5], [-1253.9, 293.3], [-1254.3, 290.4], [-1251.3, 289.9], [-1251.1, 291.2], [-1249.5, 291], [-1248.2, 300.2], [-1258.2, 301.9]],
    eave: 3.1, parapet: 3.5, wall: mats.plaster('#ebe6da'), plinth: { y: 0.3, c: '#d2c9b4' },
    openings: [
      { kind: 'win', s: 2.0, w: 1.0, y0: 0.95, h: 1.2, col: '#7a6a5a', fill: 'panels', frame: { c: '#6d4b32', w: 0.1 } },
      { kind: 'door', s: 4.6, w: 0.9, y0: 0.05, h: 2.2, col: '#6e6a50', fill: 'panels', frame: { c: '#6d4b32', w: 0.08 } },
      { kind: 'door', s: 7.4, w: 0.85, y0: 0.05, h: 2.2, col: '#f2f2ee', fill: 'bars', frame: wf },
      { kind: 'win', s: 9.0, w: 0.9, y0: 1.0, h: 1.1, col: '#f2f2ee', frame: wf, shutter: 0.4 },
    ],
  });
  // ---- 3834 ----
  const h34 = house(cb, {
    a: [-1263.9, 302.8], b: [-1258.2, 301.9], ring: [[-1264.9, 294.4], [-1259.4, 293.6], [-1258.2, 301.9], [-1263.9, 302.8]],
    eave: 3.4, wall: mats.plaster('#f6f6f3'), plinth: { y: 0.35, c: '#dedcd5' },
    openings: [
      { kind: 'door', s: 1.6, w: 0.7, y0: 0.05, h: 2.25, col: '#f2f2ee', fill: 'glass', cols: 1, rows: 4, frame: wf },
      { kind: 'win', s: 3.9, w: 1.2, y0: 0.95, h: 1.15, col: '#f2f2ee', frame: wf, shutter: 0.9 },
    ],
  });
  tileEave(cb, h34.F, 5.8, h34.g + 3.4, '#c25b3c', 1.0, 0.4);
  // ---- 3833 ----
  const brown = '#4a3326';
  const h33 = house(cb, {
    a: [-1268.5, 303.6], b: [-1263.9, 302.8], ring: [[-1269.8, 295.7], [-1270.4, 292.1], [-1265.4, 291.4], [-1264.9, 294.4], [-1263.9, 302.8], [-1268.5, 303.6]],
    eave: 6.1, wall: mats.plaster('#f6f6f3'), plinth: { y: 0.3, c: '#d9d7d0' }, bands: [{ y0: 2.85, y1: 3.05, c: '#ecebe6', p: 0.05 }],
    openings: [
      { kind: 'door', s: 0.75, w: 0.8, y0: 0.05, h: 2.3, col: brown, fill: 'glass', cols: 1, rows: 3, frame: wf },
      { kind: 'door2', s: 3.0, w: 1.9, y0: 0.05, h: 2.4, col: brown, fill: 'glass', cols: 2, rows: 3, frame: wf },
      { kind: 'french', s: 1.2, w: 1.5, y0: 3.15, h: 2.4, col: '#2c2c2c', fill: 'glass', frame: 'none', arch: 0.35, depth: 1.0 },
      { kind: 'french', s: 3.4, w: 1.5, y0: 3.15, h: 2.4, col: '#2c2c2c', fill: 'glass', frame: 'none', arch: 0.35, depth: 1.0 },
    ],
    balconies: [{ s0: 0.4, s1: 4.3, y: 3.1, d: 0.3, rail: '#1e1f21', edge: '#f0efea' }],
  });
  tileEave(cb, h33.F, 4.7, h33.g + 6.1, '#c25b3c', 1.0, 0.5);
  // ---- 3832 ----
  const yel = '#e3c25d';
  const h32 = house(cb, {
    a: [-1274.7, 304.7], b: [-1268.5, 303.6], ring: [[-1276, 296.7], [-1269.8, 295.7], [-1268.5, 303.6], [-1274.7, 304.7]],
    eave: 3.6, parapet: 4.0, wall: mats.plaster('#f6f6f3'), plinth: { y: 0.3, c: '#dedcd5' }, bands: [{ y0: 3.6, y1: 4.0, c: yel, p: 0.02 }],
    openings: [
      { kind: 'win', s: 1.3, w: 1.1, y0: 1.0, h: 1.1, col: '#f2f2ee', frame: { c: yel, w: 0.08 }, shutter: 0.5 },
      { kind: 'door', s: 3.0, w: 0.8, y0: 0.05, h: 2.2, col: '#f2f2ee', fill: 'glass', cols: 1, rows: 3, frame: { c: yel, w: 0.08 } },
      { kind: 'win', s: 4.7, w: 1.1, y0: 1.0, h: 1.1, col: '#f2f2ee', frame: { c: yel, w: 0.08 }, shutter: 0.5 },
    ],
  });
  void h32;
  // ---- 3831: the pink arched porch ----
  const h31 = house(cb, {
    a: [-1280.3, 305.5], b: [-1274.7, 304.7], ring: [[-1282.1, 294], [-1282.5, 291.4], [-1277.1, 290.7], [-1276, 296.7], [-1274.7, 304.7], [-1280.3, 305.5]],
    eave: 3.2, wall: mats.plaster('#efc8b8'), plinth: { y: 0.35, c: '#d9a996' },
    openings: [
      { kind: 'door', s: 2.0, w: 1.6, y0: 0.05, h: 2.55, col: '#f2f2ee', fill: 'panels', frame: 'none', arch: 0.6, depth: 1.1 },
      lw(4.3, 0.9),
    ],
  });
  tileEave(cb, h31.F, 5.7, h31.g + 3.2, '#c25b3c', 1.0, 0.4);
  // ---- 3830: the crenellated parapet ----
  const bl = { c: '#4a78b8', w: 0.06 };
  const h30 = house(cb, {
    a: [-1286.8, 306.6], b: [-1280.3, 305.5], ring: [[-1288.5, 295.5], [-1288.6, 294.9], [-1282.1, 294], [-1280.3, 305.5], [-1286.8, 306.6]],
    eave: 3.2, parapet: 3.8, wall: mats.plaster('#f7f7f5'), plinth: { y: 0.3, c: '#e2e0da' },
    openings: [lw(1.3, 0.9, '#f2f2ee', bl), lw(2.9, 0.9, '#f2f2ee', bl), { kind: 'door', s: 4.6, w: 0.85, y0: 0.05, h: 2.2, col: '#f2f2ee', fill: 'panels', frame: bl }],
  });
  // a flat parapet pierced by a row of small openings (audit round 15: not crenellated)
  cb.box(mats.plaster('#f7f7f5'), h30.F, 0, 6.6, -0.22, -0.02, h30.g + 3.8, h30.g + 4.2);
  for (let s = 0.4; s < 6.2; s += 0.55) cb.box(paintMat('#5a5e62', 0.9, 0), h30.F, s, s + 0.3, -0.24, -0.22, h30.g + 3.9, h30.g + 4.08);
  // ---- 3829 behind its wall ----
  const h29 = house(cb, {
    a: [-1294.7, 308], b: [-1286.8, 306.6], ring: [[-1295.9, 299.7], [-1291.9, 299.1], [-1292.3, 296.1], [-1288.5, 295.5], [-1286.8, 306.6], [-1294.7, 308]],
    eave: 3.5, wall: mats.plaster('#f6f6f3'), plinth: { y: 0.3, c: '#e8e6df' }, bands: [{ y0: 3.2, y1: 3.5, c: '#f2f1ec', p: 0.03 }],
    openings: [lw(2.3), { kind: 'door', s: 3.95, w: 0.85, y0: 0.05, h: 2.2, col: '#f2f2ee', fill: 'glass', cols: 1, rows: 3, frame: wf }, lw(5.5)],
  });
  tileEave(cb, h29.F, 8.0, h29.g + 3.5, '#c25b3c', 1.0, 0.4);
  const n = (p: [number, number], d: number): [number, number] => { const t = [7.9 / 8.02, -1.4 / 8.02]; return [p[0] + -t[1] * d, p[1] + t[0] * d]; };
  gardenWall(cb, n([-1294.7, 308], 2.4), n([-1286.8, 306.6], 2.4), { h: 1.0, c: W, base: '#cfcfcb', gaps: [[3.4, 4.5, gr]] });
  // ---- 8439 (south side) ----
  const h39 = house(cb, {
    a: [-1181.2, 317.9], b: [-1195.2, 322.1], ring: [[-1181.2, 317.9], [-1178.5, 327.1], [-1192.4, 331.2], [-1195.2, 322.1]],
    eave: 3.3, wall: mats.plaster('#f7f7f5'), plinth: { y: 0.3, c: '#e2e0da' },
    openings: [lw(4.4, 1.0), { kind: 'door', s: 7.3, w: 0.9, y0: 0.05, h: 2.2, col: '#5a3a28', fill: 'panels', frame: wf }, lw(10.2, 1.0)],
  });
  tileEave(cb, h39.F, 14.6, h39.g + 3.3, '#c25b3c', 1.0, 0.45);
  const m = (p: [number, number], d: number): [number, number] => { const L = 14.62, tx = -14 / L, tz = 4.2 / L; return [p[0] - tz * d, p[1] + tx * d]; };
  gardenWall(cb, m([-1181.2, 317.9], 7.5), m([-1195.2, 322.1], 7.5), { h: 0.45, c: W, rail: 1.0, bal: true, gaps: [[7.0, 9.6, '#5a3a28']] });
}

/** The "RENT A BIKE" board: red arrow, BikeBox under it. */
function textBoard(): THREE.Texture {
  return panel('#ffffff', [{ t: 'RENT A BIKE', c: '#d8322b', s: 0.3 }, { t: '←', c: '#d8322b', s: 0.4 }, { t: 'BIKEBOX', c: '#333', s: 0.18 }], 384, 256);
}
/** A balustrade of white turned balusters on a balcony slab. */
function balustrade(cb: CB, F: import('./kit').Fr, y: number, s0: number, s1: number, d: number) {
  const m = paintMat('#f6f5f0', 0.7, 0);
  cb.box(m, F, s0, s1, 0, d, y - 0.18, y); cb.solid(F, s0, s1, 0, d, y - 0.18, y + 1.0);
  cb.box(m, F, s0, s1, d - 0.14, d, y + 0.85, y + 0.97);
  for (let s = s0 + 0.1; s < s1 - 0.05; s += 0.2) cb.cyl(m, F, s, d - 0.07, 0.05, 0.05, y, y + 0.85, 6);
}

const mod: RefModule = {
  name: 'en125-t4',
  ids: [374543822, 374543823, 374543825, 374543826, 374543827, 374543835, 374543834, 374543833, 374543832, 374543831, 374543830, 374543829, 374538439],
  build,
};
export default mod;
