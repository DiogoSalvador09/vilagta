// EN125 x -1485 .. -1640 (Avenida Fernando Salgueiro Maia), from Diogo's shots (data/refs/sv) and Street View from the
// road (data/sv-look en-b049..b058, 2026-05; reference only). s runs left to right as seen from the road.
// North side (south-facing):
//  - 375090643: a white cottage under a wavy parapet: two windows and a door, an overgrown front garden behind a low
//    wall with brown panels.
//  - 375090642: white, two storeys at the back of the pavement: a wide white garage door and a small door, a balustrade
//    balcony upstairs, a roof-terrace balustrade; a strip of dark granite slabs at its east end round a door.
//  - Burger King (1030995878): glass in red frames, the timber sign tower centre-left with the round sign, PLAY KING.
//  - 375090658: an Algarve villa: cream, green shutters, an arched porch, behind a rubble-stone wall with a railing.
//  - 375090659: a terrace of two-storey cream houses, a dark brown arcade along the upper floor, behind a cream wall
//    with brown triangle cut-outs.
// South side (north-facing, the road in front):
//  - 375090646: a white two-storey villa behind a hedge on a low white wall with piers and brown rails.
//  - 375090647: a white cottage with blue-edged windows behind green mesh on a fence.
//  - 375090648: a cream modern house: a flat roof slab overhanging, a black-railed balcony, a dark grey garage door,
//    behind a fence of black horizontal slats with a cream pier of letterboxes.
//  - 375090651: a white office box: a grilled door, a roller-shuttered window (its sign names a person: left off).
//  - 375090652: a white cottage beside it under a tile roof.
import * as THREE from 'three';
import { paintMat, textTex } from './kit';
import type { CB, Fr } from './kit';
import type { RefModule } from './index';
import { house, mats } from './facade';
import { gardenWall, sign, panel, tileEave, lineFrame , tilesAt } from './en125Kit';

const W = '#f4f3ef';

function build(cb: CB) {
  const wf = { c: '#eeeeea', w: 0.07 };
  // ---- 643 ----
  const h43 = house(cb, {
    a: [-1493.2, 367.3], b: [-1485.4, 365.3], ring: [[-1495.4, 359.9], [-1487.5, 357.7], [-1485.4, 365.3], [-1493.2, 367.3]],
    eave: 3.1, parapet: 3.7, wall: mats.plaster('#f6f6f3'), plinth: { y: 0.3, c: '#dedcd5' }, bands: [{ y0: 2.9, y1: 3.05, c: '#5b7fb5', p: 0.02 }],
    openings: [
      { kind: 'win', s: 1.5, w: 1.0, y0: 0.95, h: 1.1, col: '#f2f2ee', frame: wf, shutter: 0.4 },
      { kind: 'door', s: 4.0, w: 0.85, y0: 0.05, h: 2.2, col: '#f2f2ee', fill: 'glass', cols: 1, rows: 3, frame: { c: '#5b7fb5', w: 0.1 } },
      { kind: 'win', s: 6.4, w: 1.0, y0: 0.95, h: 1.1, col: '#f2f2ee', frame: wf, shutter: 0.4 },
    ],
  });
  for (let s = 0.6; s < 7.8; s += 1.6) cb.cyl(mats.plaster('#f6f6f3'), h43.F, s, -0.2, 0.45, 0.45, h43.g + 3.6, h43.g + 3.9, 10);
  gardenWall(cb, [-1494.6, 372.9], [-1484.4, 370.6], { h: 0.75, c: W, gaps: [[3.6, 4.6, '#6a4a33']] });
  // ---- 642 ----
  const h42 = house(cb, {
    a: [-1500.7, 375.8], b: [-1494, 373.8], ring: [[-1505.4, 355.1], [-1505.8, 353], [-1498, 351.1], [-1495.7, 358.8], [-1493.2, 367.3], [-1493, 367.9], [-1495.6, 368.8], [-1494, 373.8], [-1500.7, 375.8], [-1507.5, 356.1]],
    eave: 7.4, parapet: 7.6, wall: mats.plaster('#f6f6f3'), plinth: { y: 0.3, c: '#dedcd5' }, bands: [{ y0: 3.0, y1: 3.2, c: '#ecebe6', p: 0.06 }],
    openings: [
      { kind: 'door2', s: 3.0, w: 2.6, y0: 0.05, h: 2.5, col: '#f4f4f1', fill: 'panels', frame: wf },
      { kind: 'door', s: 5.0, w: 0.8, y0: 0.05, h: 2.2, col: '#f4f4f1', fill: 'panels', frame: wf },
      { kind: 'french', s: 3.0, w: 1.4, y0: 3.3, h: 2.1, col: '#f4f4f1', frame: wf, shutter: 0.5 },
      { kind: 'door', s: 6.35, w: 0.8, y0: 0.05, h: 2.2, col: '#2a2a2a', fill: 'glass', cols: 1, rows: 3, frame: 'none' },
    ],
  });
  cb.box(tilesAt('#2b2d31', 0.6), h42.F, 5.8, 7.0, 0, 0.05, h42.g, h42.g + 7.6);
  bal(cb, h42.F, h42.g + 3.2, 1.4, 4.8, 0.7);
  bal(cb, h42.F, h42.g + 7.6, 0.0, 5.8, 0.0);
  // ---- Burger King ----
  const timber = tilesAt('#7a4a2e', 0.18), red = paintMat('#d42a1e', 0.5, 0);
  // (Street View pano r6_16 at (-1549.3, 397.6) looking 343, 9 Dec 2026: glass in red frames either side of the timber
  //  sign tower, which stands centre-left; PLAY KING on the left; a grey parapet band over a thin red line)
  const rf = { c: '#c8282a', w: 0.07 };
  const bk = house(cb, {
    a: [-1560.9, 380.9], b: [-1549.2, 378], ring: [[-1549.2, 378], [-1560.9, 380.9], [-1567.7, 354.1], [-1556.1, 351.1]],
    eave: 4.6, parapet: 5.2, wall: mats.plaster('#ecebe8'), plinth: { y: 0.2, c: '#3a3a3a' }, bands: [{ y0: 3.1, y1: 5.2, c: '#8a8e92', p: 0.04 }],
    openings: [
      { kind: 'french', s: 2.2, w: 3.8, y0: 0.05, h: 2.9, col: '#c8282a', fill: 'glass', cols: 4, rows: 2, frame: rf },
      { kind: 'french', s: 8.8, w: 5.4, y0: 0.05, h: 2.9, col: '#c8282a', fill: 'glass', cols: 6, rows: 2, frame: rf },
    ],
  });
  cb.box(red, bk.F, 0, 11.7, 0, 0.06, bk.g + 2.95, bk.g + 3.1);   // the red line under the parapet band
  sign(cb, bk.F, bk.g, 2.2, 3.4, 3.0, 0.55, panel('#f4f4f2', [{ t: 'PLAY KING', c: '#e33a26', s: 0.75, font: '800 {px}px Arial, sans-serif' }], 512, 96), 0.06);
  // the sign tower, centre-left, with the round logo
  cb.box(timber, bk.F, 4.4, 5.8, -0.6, 0.9, bk.g, bk.g + 7.2); cb.solid(bk.F, 4.4, 5.8, -0.6, 0.9, bk.g, bk.g + 7.2);
  cb.plane(logo(), bk.F, 5.1, 0.92, bk.g + 6.2, 1.2, 1.2, { transparent: true });
  // ---- 658: the Algarve villa ----
  const gs = '#2f6a3c';
  const h58 = house(cb, {
    a: [-1606.4, 396.4], b: [-1598, 394.7], ring: [[-1600.6, 380.6], [-1598, 394.7], [-1606.4, 396.4], [-1609.2, 382.3]],
    eave: 5.9, wall: mats.plaster('#efdfb8'), plinth: { y: 0.35, c: '#d9c49a' }, cornice: '#f6f0e2', bands: [{ y0: 2.85, y1: 3.0, c: '#f6f0e2', p: 0.05 }],
    openings: [
      { kind: 'door', s: 2.4, w: 1.8, y0: 0.05, h: 2.5, col: gs, fill: 'glass', cols: 2, rows: 3, frame: 'none', arch: 0.5, depth: 1.2 },
      { kind: 'win', s: 5.0, w: 0.8, y0: 1.0, h: 1.0, col: gs, fill: 'louvres', frame: { c: '#f6f0e2', w: 0.1 } },
      { kind: 'win', s: 2.6, w: 1.3, y0: 3.7, h: 1.2, col: gs, fill: 'louvres', frame: { c: '#f6f0e2', w: 0.1 } },
    ],
    balconies: [{ s0: 1.6, s1: 3.6, y: 3.6, d: 0.35, rail: '#1e1f21', edge: '#f6f0e2' }],
  });
  cb.cyl(mats.plaster('#efdfb8'), h58.F, 7.4, -1.0, 1.3, 1.3, h58.g, h58.g + 6.6, 16);   // the round tower
  tileEave(cb, h58.F, 8.6, h58.g + 5.9, '#c25b3c', 1.0, 0.5);
  cb.box(mats.plaster('#f6f0e2'), h58.F, 6.4, 7.0, -3.0, -2.4, h58.g + 6.0, h58.g + 8.2);   // the Algarve chimney
  const rubble = '#c9b28e';
  gardenWall(cb, [-1606.9, 399.3], [-1597.4, 397.6], { h: 0.9, c: rubble, cap: '#efe6d4', rail: 1.5, railC: '#2f4a3a', gaps: [[6.2, 7.2, '#2f4a3a']] });
  // audit round 19: the wall is natural rubble stone, not render, with taller stone piers at the gate and the corner
  { const A: [number, number] = [-1606.9, 399.3], B: [number, number] = [-1597.4, 397.6], { F, L } = lineFrame(A, B), g = Math.min(cb.ground(A), cb.ground(B)), st = mats.stone('#cbb48e');
    for (const [s0, s1] of [[0, 6.2], [7.2, L]]) cb.box(st, F, s0, s1, -0.15, 0.15, g, g + 0.9);
    for (const s of [0, 5.8, 7.2, L - 0.4]) { cb.box(st, F, s, s + 0.45, -0.25, 0.25, g, g + 1.75); cb.solid(F, s, s + 0.45, -0.25, 0.25, g, g + 1.75); } }
  // ---- 659: the arcaded terrace ----
  const dk = '#4a3a33';
  const h59 = house(cb, {
    a: [-1637.8, 407.6], b: [-1630.2, 405.6], ring: [[-1637.8, 407.6], [-1641.5, 394.8], [-1632.7, 392.4], [-1630.6, 400], [-1631.6, 400.3], [-1630.2, 405.6]],
    eave: 6.1, wall: mats.plaster('#efdcb0'), plinth: { y: 0.35, c: dk }, cornice: '#f4ead2', bands: [{ y0: 2.7, y1: 3.0, c: dk, p: 0.05 }],
    openings: [
      { kind: 'win', s: 1.6, w: 1.1, y0: 1.0, h: 1.2, col: '#f2f2ee', frame: wf, shutter: 0.5 },
      { kind: 'door', s: 4.2, w: 0.9, y0: 0.05, h: 2.2, col: '#4a3326', fill: 'panels', frame: wf },
      { kind: 'win', s: 6.3, w: 1.1, y0: 1.0, h: 1.2, col: '#f2f2ee', frame: wf, shutter: 0.5 },
      { kind: 'french', s: 2.0, w: 1.3, y0: 3.15, h: 2.1, col: '#f2f2ee', frame: wf, shutter: 0.5 },
      { kind: 'win', s: 5.6, w: 1.1, y0: 3.8, h: 1.2, col: '#f2f2ee', frame: wf, shutter: 0.5 },
    ],
    balconies: [{ s0: 0.2, s1: 7.7, y: 3.1, d: 1.4, rail: '#1e1f21', edge: '#efdcb0' }],
  });
  // the arcade: brown piers and round arches over the balcony
  const ar = paintMat(dk, 0.8, 0);
  for (const s of [0.1, 3.9, 7.6]) cb.box(ar, h59.F, s, s + 0.35, 1.1, 1.45, h59.g + 3.1, h59.g + 5.9);
  cb.box(ar, h59.F, 0.1, 7.95, 1.1, 1.45, h59.g + 5.4, h59.g + 6.1);
  tileEave(cb, h59.F, 7.9, h59.g + 6.1, '#c25b3c', 1.0, 0.5);
  gardenWall(cb, [-1637.0, 410.5], [-1629.4, 408.5], { h: 1.0, c: '#efdcb0', base: dk, cap: dk, gaps: [[3.8, 4.8, '#1e1f21']] });
  // ---- south side ----
  gardenWall(cb, [-1532.6, 400.8], [-1541.6, 403.3], { h: 0.5, c: W, rail: 1.3, screen: '#3d5a2c' });   // the hedge over its wall
  house(cb, {
    a: [-1537.6, 406.8], b: [-1545.4, 408.6], ring: [[-1542.5, 424.2], [-1545.4, 408.6], [-1537.6, 406.8], [-1534.8, 422.7]],
    eave: 6.1, wall: mats.plaster('#f6f6f3'), plinth: { y: 0.3, c: '#dedcd5' },
    openings: [
      { kind: 'win', s: 2.0, w: 1.1, y0: 1.0, h: 1.2, col: '#f2f2ee', frame: wf, shutter: 0.4 },
      { kind: 'door', s: 4.6, w: 0.9, y0: 0.05, h: 2.2, col: '#5a3a28', fill: 'panels', frame: wf },
      { kind: 'french', s: 5.4, w: 1.6, y0: 3.15, h: 2.1, col: '#2c3136', fill: 'glass', cols: 2, rows: 1, frame: wf },
    ],
    balconies: [{ s0: 4.2, s1: 7.6, y: 3.1, d: 0.8, rail: '#1e1f21' }],
  });
  // audit round 16 (pano (-1549.3, 397.6) looking 163): a rubble-stone pier wall with the letterboxes first, then
  // chain-link on posts hung with teal privacy mesh
  { const A: [number, number] = [-1543.7, 403.9], B: [number, number] = [-1555.7, 407.5], k = 3.5 / Math.hypot(B[0] - A[0], B[1] - A[1]), M: [number, number] = [A[0] + (B[0] - A[0]) * k, A[1] + (B[1] - A[1]) * k];
    gardenWall(cb, A, M, { h: 1.3, c: '#c8b496', cap: '#bfae92', t: 0.35 });
    gardenWall(cb, M, B, { h: 0.25, c: '#d7d4cc', rail: 1.9, railC: '#4a4e50', screen: '#5aae96' }); }
  const h47 = house(cb, {
    a: [-1545.4, 408.6], b: [-1558.2, 411.3], ring: [[-1545.4, 408.6], [-1542.3, 425.1], [-1554.2, 427.7], [-1558.2, 411.3]],
    eave: 3.0, wall: mats.plaster('#f6f6f3'), plinth: { y: 0.3, c: '#dedcd5' },
    openings: [
      { kind: 'win', s: 3.5, w: 1.0, y0: 1.0, h: 1.1, col: '#f2f2ee', frame: { c: '#3d6fb5', w: 0.1 }, shutter: 0.3 },
      { kind: 'door', s: 6.0, w: 0.85, y0: 0.05, h: 2.2, col: '#f2f2ee', fill: 'panels', frame: { c: '#3d6fb5', w: 0.1 } },
      { kind: 'win', s: 8.5, w: 1.0, y0: 1.0, h: 1.1, col: '#f2f2ee', frame: { c: '#3d6fb5', w: 0.1 }, shutter: 0.3 },
    ],
  });
  tileEave(cb, h47.F, 13.1, h47.g + 3.0, '#c25b3c', 1.0, 0.45);
  const cream = '#ecdcae';
  const h48 = house(cb, {
    a: [-1558.2, 411.3], b: [-1569.6, 414.2], ring: [[-1554.5, 426.3], [-1565.9, 429], [-1569.6, 414.2], [-1558.2, 411.3]],
    eave: 5.9, wall: mats.plaster(cream), plinth: { y: 0.3, c: '#cdbb8c' },
    openings: [
      { kind: 'door2', s: 2.2, w: 2.6, y0: 0.05, h: 2.3, col: '#3a3d40', fill: 'alu', shutter: 1, frame: 'none' },
      { kind: 'door', s: 6.6, w: 1.0, y0: 0.05, h: 2.3, col: '#3a3d40', fill: 'glass', cols: 1, rows: 3, frame: 'none' },
      { kind: 'french', s: 4.5, w: 2.2, y0: 3.05, h: 2.2, col: '#2c3136', fill: 'glass', cols: 2, rows: 1, frame: 'none' },
      { kind: 'win', s: 9.4, w: 1.2, y0: 3.8, h: 1.2, col: '#2c3136', fill: 'glass', frame: 'none' },
    ],
    balconies: [{ s0: 3.0, s1: 8.0, y: 3.0, d: 1.0, rail: '#1e1f21', edge: cream }],
  });
  cb.box(paintMat('#f4efe2', 0.7, 0), h48.F, -0.6, 12.4, -1.0, 1.4, h48.g + 5.9, h48.g + 6.2);   // the flat roof slab overhang
  const slats = { h: 0.3, c: cream, rail: 1.6, screen: '#26282a' };
  gardenWall(cb, [-1555.7, 407.5], [-1567.9, 410.9], { ...slats, gaps: [[4.0, 4.6]] });
  cb.box(paintMat(cream, 0.85, 0), lineFrame([-1555.7, 407.5], [-1567.9, 410.9]).F, 4.0, 4.6, -0.3, 0.3, cb.ground([-1560, 409]), cb.ground([-1560, 409]) + 1.6);   // the letterbox pier
  // 651 / 652
  house(cb, {
    a: [-1611, 426], b: [-1618.4, 427.9], ring: [[-1611, 426], [-1608.9, 434.5], [-1616.3, 436.4], [-1618.4, 427.9]],
    eave: 3.3, parapet: 4.0, wall: mats.plaster('#f8f8f6'), plinth: { y: 0.3, c: '#dedcd5' },
    openings: [
      { kind: 'door', s: 2.2, w: 0.9, y0: 0.05, h: 2.3, col: '#ecece8', fill: 'bars', frame: wf },
      { kind: 'win', s: 4.6, w: 1.2, y0: 0.9, h: 1.2, col: '#f2f2ee', frame: wf, shutter: 1 },
    ],
  });
  const h52 = house(cb, {
    a: [-1621.2, 436], b: [-1629.8, 438.1], ring: [[-1621.2, 436], [-1615.9, 458.5], [-1624.1, 460.5], [-1629.8, 438.1]],
    eave: 3.2, wall: mats.plaster('#f6f6f3'), plinth: { y: 0.3, c: '#dedcd5' },
    openings: [
      { kind: 'win', s: 2.2, w: 1.0, y0: 1.0, h: 1.1, col: '#f2f2ee', frame: wf, shutter: 0.4 },
      { kind: 'door', s: 4.5, w: 0.85, y0: 0.05, h: 2.2, col: '#f2f2ee', fill: 'panels', frame: wf },
      { kind: 'win', s: 6.8, w: 1.0, y0: 1.0, h: 1.1, col: '#f2f2ee', frame: wf, shutter: 0.4 },
    ],
  });
  tileEave(cb, h52.F, 8.9, h52.g + 3.2, '#c25b3c', 1.0, 0.45);
  gardenWall(cb, [-1619.5, 425.2], [-1633.5, 429.0], { h: 0.5, c: W, rail: 1.1, railC: '#2c2f31', gaps: [[4.4, 5.4, '#2c2f31']] });
}

function bal(cb: CB, F: Fr, y: number, s0: number, s1: number, d: number) {
  const m = paintMat('#f6f5f0', 0.7, 0);
  if (d > 0) { cb.box(m, F, s0, s1, 0, d, y - 0.18, y); cb.solid(F, s0, s1, 0, d, y - 0.18, y + 1.0); }
  const o = Math.max(d, 0) - 0.07;
  cb.box(m, F, s0, s1, o - 0.07, o + 0.07, y + 0.85, y + 0.97);
  for (let s = s0 + 0.1; s < s1 - 0.05; s += 0.2) cb.cyl(m, F, s, o, 0.05, 0.05, y, y + 0.85, 6);
}
function logo(): THREE.Texture {
  return textTex(256, 256, (x) => {
    x.clearRect(0, 0, 256, 256); x.fillStyle = '#f2b23a'; x.beginPath(); x.arc(128, 128, 124, 0, Math.PI * 2); x.fill();
    x.fillStyle = '#d42a1e'; x.fillRect(16, 100, 224, 56);
    x.fillStyle = '#ffffff'; x.font = '900 40px Arial Black, Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillText('BURGER', 128, 116); x.fillText('KING', 128, 146);
  });
}

const mod: RefModule = {
  name: 'en125-t6',
  ids: [375090643, 375090642, 1030995878, 375090658, 375090659, 375090646, 375090647, 375090648, 375090651, 375090652],
  build,
};
export default mod;
