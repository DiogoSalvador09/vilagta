// EN125 in town (Avenida Fernando Salgueiro Maia) x -975 .. -1065, from Diogo's Street View shots (data/refs/sv,
// 2026-05; reference only). Openings in the order the photos show.
// South side (north-facing fronts, s from the east), each behind its front wall on the pavement:
//  - 374530434: a yellow two-storey house under a tile hip roof: a green door and a window below, a balcony of white
//    balusters upstairs; a low wall with a black railing, a green gate and yellow gate piers.
//  - 374530435: a white single-storey house with a tile roof, two windows; grey sliding gates between white piers.
//  - 374530436: a white cottage, a white door, and the covered drive on its west side; a grey railing on a low wall.
//  - 374530437 / 374530438: one long white single-storey front trimmed in yellow (cornice band, window surrounds):
//    windows with white roller shutters and two white doors under fanlights; a white wall with a dark green railing
//    and green gates in front.
//  - 374530439: a peach two-storey house: a wide glazed shopfront in dark frames under a pale yellow band, two
//    windows on small balconies upstairs either side of a tall white blind arch; a white balustrade in front.
//  - 374530440: a white cottage with ochre surrounds: a white glazed door and a roller-shuttered window, a small gate.
//  - 374530441: white, a long plain front with one roller-shuttered window.
// North side (south-facing fronts, s from the west), at the back of the pavement:
//  - 374530442: an old white cottage on a blue plinth: a window, a white door, a green door.
//  - 374530443: an ochre cottage on a plinth of stone slips: two arched windows with dark brown shutters either side
//    of an arched dark door.
//  - 374530444: a white flat-roofed shop: a wide window of vertical blinds in grey frames, a parapet.
import * as THREE from 'three';
import { paintMat } from './kit';
import type { CB } from './kit';
import type { RefModule } from './index';
import { house, mats, type Opening } from './facade';
import { gardenWall, tileEave } from './en125Kit';

const W = '#f3f2ee', YEL = '#e5c25c', OCHRE = '#e3bf67';

function build(cb: CB) {
  const wf = { c: '#eeeeea', w: 0.07 }, yf = { c: YEL, w: 0.16, p: 0.02 };
  // ---- 374530434: the yellow house ----
  const r434: [number, number][] = [[-976.8, 254.2], [-973.8, 283.4], [-983.4, 284.3], [-984.8, 272.6], [-986.8, 257.0]];
  const h434 = house(cb, {
    a: [-976.8, 254.2], b: [-986.8, 257.0], ring: r434, eave: 6.4, wall: mats.plaster('#ecd27a'), plinth: { y: 0.3, c: '#d8bb63' }, cornice: '#f4f1e6',
    bands: [{ y0: 3.0, y1: 3.2, c: '#f4f1e6', p: 0.04 }],
    openings: [
      { kind: 'win', s: 2.4, w: 1.1, y0: 0.9, h: 1.2, col: '#2f6a3c', fill: 'louvres', frame: wf },
      { kind: 'door', s: 4.6, w: 1.0, y0: 0.05, h: 2.3, col: '#2f6a3c', fill: 'panels', frame: wf },
      { kind: 'win', s: 7.6, w: 1.2, y0: 0.9, h: 1.2, col: '#2f6a3c', fill: 'louvres', frame: wf },
      { kind: 'french', s: 3.0, w: 1.0, y0: 3.25, h: 2.1, col: '#2f6a3c', fill: 'louvres', frame: wf },
      { kind: 'french', s: 6.4, w: 1.6, y0: 3.25, h: 2.1, col: '#3b3d3e', fill: 'glass', cols: 2, rows: 2, frame: wf },
    ],
  });
  // the balcony of white balusters across the upper floor
  const bal = paintMat('#f6f5f0', 0.7, 0);
  cb.box(bal, h434.F, 1.6, 8.4, 0, 1.0, h434.g + 3.05, h434.g + 3.22); cb.solid(h434.F, 1.6, 8.4, 0, 1.0, h434.g + 3.05, h434.g + 4.2);
  cb.box(bal, h434.F, 1.6, 8.4, 0.88, 1.02, h434.g + 4.05, h434.g + 4.17);
  for (let s = 1.7; s < 8.35; s += 0.2) cb.cyl(bal, h434.F, s, 0.95, 0.05, 0.05, h434.g + 3.22, h434.g + 4.05, 6);
  gardenWall(cb, [-977.9, 250.4], [-987.9, 253.2], { h: 0.6, c: W, rail: 1.4, gaps: [[3.6, 5.0, '#2f5a3a']] });
  // ---- 374530435: the white house behind grey sliding gates ----
  const h435 = house(cb, {
    a: [-986.6, 258.2], b: [-994.5, 260.0], ring: [[-994.5, 260.0], [-986.6, 258.2], [-984.8, 272.6], [-992.9, 273.9]],
    eave: 2.9, wall: mats.plaster(W), plinth: { y: 0.3, c: '#dcdad3' },
    openings: [
      { kind: 'win', s: 2.2, w: 1.1, y0: 0.9, h: 1.1, col: '#efefeb', frame: wf, shutter: 0.3 },
      { kind: 'win', s: 5.6, w: 1.1, y0: 0.9, h: 1.1, col: '#efefeb', frame: wf, shutter: 0.3 },
    ],
  });
  tileEave(cb, h435.F, 8.1, h435.g + 2.9, '#c0634a', 1.2, 0.5);
  gardenWall(cb, [-987.9, 253.2], [-995.4, 255.3], { h: 1.0, c: W, gaps: [[0.5, 4.2, '#8f9295'], [4.4, 7.6, '#8f9295']] });
  // ---- 374530436: the white cottage and its covered drive ----
  const r436: [number, number][] = [[-996.1, 265.2], [-996.8, 275.7], [-1000.9, 275.5], [-1000.8, 273.8], [-1004.5, 273.6], [-1004.3, 275.1], [-1006.9, 275.4], [-1009.4, 265.5], [-1004.0, 264.8]];
  const h436 = house(cb, {
    a: [-996.1, 265.2], b: [-1004.0, 264.8], ring: r436, eave: 2.8, wall: mats.plaster(W), plinth: { y: 0.25, c: '#dcdad3' },
    openings: [
      { kind: 'door', s: 2.6, w: 0.8, y0: 0.05, h: 2.1, col: '#f2f2ef', fill: 'panels', frame: wf },
      { kind: 'win', s: 5.6, w: 1.0, y0: 0.9, h: 1.0, col: '#efefeb', frame: wf, shutter: 0.3 },
    ],
  });
  tileEave(cb, h436.F, 7.9, h436.g + 2.8, '#c0634a', 1.1, 0.45);
  gardenWall(cb, [-995.4, 255.3], [-1009.0, 258.5], { h: 0.7, c: W, rail: 1.3, railC: '#55585a', gaps: [[4.0, 9.5, '#55585a']] });
  // ---- 374530437 + 374530438: the long yellow-trimmed front ----
  const yb = [{ y0: 2.65, y1: 2.9, c: YEL, p: 0.03 }];
  const fan = (s: number): Opening => ({ kind: 'door', s, w: 0.85, y0: 0.05, h: 2.3, col: '#f3f3f0', fill: 'panels', frame: yf, arch: 0.2 });
  const rw = (s: number): Opening => ({ kind: 'win', s, w: 0.95, y0: 0.95, h: 1.1, col: '#f1f1ee', frame: yf, shutter: 0.95 });
  house(cb, {
    a: [-1009.4, 265.5], b: [-1018.6, 267.8], ring: [[-1006.9, 275.4], [-1016.2, 277.5], [-1018.6, 267.8], [-1009.4, 265.5]],
    eave: 3.1, wall: mats.plaster(W), plinth: { y: 0.3, c: YEL }, bands: yb, openings: [rw(1.3), fan(3.1), rw(5.0), rw(7.6)],
  });
  house(cb, {
    a: [-1018.6, 267.8], b: [-1027.4, 270.1], ring: [[-1016.2, 277.5], [-1024.9, 279.7], [-1027.4, 270.1], [-1018.6, 267.8]],
    eave: 3.0, wall: mats.plaster(W), plinth: { y: 0.3, c: YEL }, bands: yb, openings: [fan(1.3), rw(3.2), rw(5.4), fan(7.2)],
  });
  gardenWall(cb, [-1009.0, 258.5], [-1028.6, 264.0], { h: 1.0, c: W, rail: 1.75, railC: '#1f4a35', gaps: [[2.2, 3.4, '#1f4a35'], [9.8, 11.0, '#1f4a35'], [14.2, 18.0, '#1f4a35']] });
  // ---- 374530439: the peach house ----
  const peach = mats.plaster('#ecc9ad');
  const h439 = house(cb, {
    a: [-1033.3, 262.3], b: [-1039.0, 263.8], ring: [[-1033.3, 262.3], [-1030.1, 276.5], [-1035.4, 277.6], [-1036.3, 273.9], [-1037.2, 274.0], [-1038.6, 266.0], [-1039.0, 263.8]],
    eave: 6.5, wall: peach, plinth: { y: 0.3, c: '#d6ad90' }, cornice: '#f2e6da',
    bands: [{ y0: 2.65, y1: 3.15, c: '#f2ebb4', p: 0.04 }, { y0: 3.15, y1: 3.3, c: '#f2e6da', p: 0.08 }],
    openings: [
      { kind: 'door2', s: 2.95, w: 3.3, y0: 0.05, h: 2.5, col: '#3b2a20', fill: 'glass', cols: 4, rows: 2, frame: { c: '#3b2a20', w: 0.08 } },
      { kind: 'win', s: 1.0, w: 0.9, y0: 3.75, h: 1.25, col: '#f2f2ef', frame: wf, shutter: 0.9 },
      { kind: 'win', s: 4.9, w: 0.9, y0: 3.75, h: 1.25, col: '#f2f2ef', frame: wf, shutter: 0.9 },
    ],
    balconies: [{ s0: 0.2, s1: 1.8, y: 3.35, d: 0.6, rail: '#3a3a38', edge: '#efe3d6' }, { s0: 4.1, s1: 5.7, y: 3.35, d: 0.6, rail: '#3a3a38', edge: '#efe3d6' }],
  });
  // the tall white blind arch upstairs
  cb.box(paintMat('#f6f1ea', 0.85, 0), h439.F, 2.2, 3.7, 0, 0.04, h439.g + 3.4, h439.g + 5.4);
  cb.geo(paintMat('#f6f1ea', 0.85, 0), new THREE.CircleGeometry(0.75, 16, 0, Math.PI), h439.F, 2.95, 0.04, h439.g + 5.4);
}

const mod: RefModule = {
  name: 'en125-t2',
  ids: [374530434, 374530435, 374530436, 374530437, 374530438, 374530439, 374530440, 374530441, 374530442, 374530443, 374530444],
  build: (cb) => { build(cb); build2(cb); },
};
export default mod;

function build2(cb: CB) {
  const wf = { c: '#eeeeea', w: 0.07 }, of = { c: OCHRE, w: 0.18, p: 0.02 };
  // the white balustrade in front of 439 and the low wall and gate of 440
  gardenWall(cb, [-1033.0, 260.9], [-1038.6, 262.4], { h: 0.25, c: W, rail: 0.9, bal: true });
  // ---- 374530440 ----
  const h440 = house(cb, {
    a: [-1038.6, 266.0], b: [-1042.9, 267.0], ring: [[-1037.2, 274.0], [-1037.1, 274.8], [-1041.0, 275.5], [-1041.5, 273.1], [-1042.9, 267.0], [-1038.6, 266.0]],
    eave: 3.7, wall: mats.plaster(W), plinth: { y: 0.3, c: '#dcdad3' }, bands: [{ y0: 3.25, y1: 3.45, c: OCHRE, p: 0.03 }],
    openings: [
      { kind: 'door', s: 1.0, w: 0.85, y0: 0.05, h: 2.3, col: '#f6f6f3', fill: 'glass', cols: 2, rows: 4, frame: of },
      { kind: 'win', s: 2.95, w: 0.9, y0: 0.95, h: 1.15, col: '#f1f1ee', frame: of, shutter: 0.8 },
    ],
  });
  tileEave(cb, h440.F, 4.4, h440.g + 3.7, '#c0634a', 1.0, 0.4);
  gardenWall(cb, [-1038.6, 262.4], [-1043.2, 263.5], { h: 0.85, c: W, gaps: [[0.3, 1.2, '#3a2a22']] });
  // ---- 374530441 ----
  house(cb, {
    a: [-1043.7, 264.9], b: [-1053.4, 267.4], ring: [[-1043.7, 264.9], [-1042.9, 267.0], [-1041.5, 273.1], [-1047.8, 274.6], [-1046.9, 278.8], [-1050.7, 279.7], [-1053.4, 267.4]],
    eave: 3.8, parapet: 4.3, wall: mats.plaster('#f5f5f2'), plinth: { y: 0.3, c: '#dedcd5' },
    openings: [{ kind: 'win', s: 2.0, w: 1.1, y0: 0.9, h: 1.1, col: '#f1f1ee', frame: wf, shutter: 1 }],
  });
  // ---- north side: 374530442 ----
  const h442 = house(cb, {
    a: [-1062.0, 255.4], b: [-1053.4, 253.2], ring: [[-1055.7, 244.4], [-1053.4, 253.2], [-1062.0, 255.4], [-1064.2, 246.6]],
    eave: 2.9, wall: mats.plaster('#f4f3ef'), plinth: { y: 0.5, c: '#6f93bd' },
    openings: [
      { kind: 'win', s: 3.0, w: 0.75, y0: 1.0, h: 0.95, col: '#6d6a64', fill: 'glass', cols: 2, rows: 2, frame: wf },
      { kind: 'door', s: 4.6, w: 0.85, y0: 0.05, h: 2.15, col: '#f6f6f3', fill: 'panels', frame: wf },
      { kind: 'door', s: 6.7, w: 0.75, y0: 0.05, h: 2.1, col: '#a8b74a', fill: 'panels', frame: wf },
    ],
  });
  tileEave(cb, h442.F, 8.9, h442.g + 2.9, '#a8664e', 1.0, 0.4);
  // its west end on the side street (audit round 26, pano (-1065.7, 264.8) looking 345): white, a white door right of
  // the middle and a small window at the south corner (the shells drew it blank grey)
  house(cb, { a: [-1064.2, 246.6], b: [-1062.0, 255.4], ring: [[-1055.7, 244.4], [-1053.4, 253.2], [-1062.0, 255.4], [-1064.2, 246.6]], mass: false, roof: false,
    eave: 2.9, wall: mats.plaster('#f4f3ef'), plinth: { y: 0.3, c: '#dedcd5' },
    openings: [{ kind: 'door', s: 5.6, w: 0.85, y0: 0.05, h: 2.1, col: '#f6f6f3', fill: 'panels', frame: wf }, { kind: 'win', s: 8.2, w: 0.6, y0: 1.2, h: 0.8, col: '#6d6a64', fill: 'glass', frame: wf }] });
  // ---- 374530443: the ochre cottage ----
  const slips = paintMat('#b9a08e', 0.85, 0), brownD = '#3a2a20';
  const h443 = house(cb, {
    a: [-1053.4, 253.2], b: [-1047.0, 251.5], ring: [[-1055.7, 244.4], [-1049.0, 242.7], [-1047.0, 251.5], [-1053.4, 253.2]],
    eave: 3.4, wall: mats.plaster('#e4b65f'), base: { y: 0.85, m: slips }, bands: [{ y0: 3.1, y1: 3.4, c: '#f3efe2', p: 0.03 }],
    openings: [
      { kind: 'win', s: 1.4, w: 1.1, y0: 1.05, h: 1.2, col: brownD, fill: 'louvres', frame: { c: '#f3efe2', w: 0.1 }, arch: 0.25 },
      { kind: 'door', s: 3.3, w: 0.9, y0: 0.05, h: 2.35, col: brownD, fill: 'panels', frame: { c: '#f3efe2', w: 0.1 }, arch: 0.25 },
      { kind: 'win', s: 5.2, w: 1.1, y0: 1.05, h: 1.2, col: brownD, fill: 'louvres', frame: { c: '#f3efe2', w: 0.1 }, arch: 0.25 },
    ],
  });
  tileEave(cb, h443.F, 6.6, h443.g + 3.4, '#c45f43', 1.2, 0.5);
  // ---- 374530444: the white shop ----
  house(cb, {
    a: [-1047.0, 251.5], b: [-1039.3, 249.6], ring: [[-1049.0, 242.7], [-1051.2, 233.2], [-1042.5, 233.9], [-1039.3, 249.6], [-1047.0, 251.5]],
    eave: 3.7, parapet: 4.4, wall: mats.plaster('#f6f6f3'), base: { y: 0.5, m: slips },
    bands: [{ y0: 2.75, y1: 2.85, c: '#e9e9e5', p: 0.05 }],
    openings: [{ kind: 'win', s: 3.8, w: 5.6, y0: 0.6, h: 1.6, col: '#2e3236', fill: 'glass', cols: 3, rows: 1, frame: { c: '#7d8084', w: 0.1 } }],
  });
}
