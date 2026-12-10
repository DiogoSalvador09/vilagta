// EN125 in town (Avenida Fernando Salgueiro Maia) x -1385 .. -1485, from Diogo's shots (data/refs/sv) and Street View
// from the road (data/sv-look en-b041..b049, 2026-05; reference only).
//  - Rotações (374544556, north side, south-facing, s from the west): the car showroom: a band of glossy navy tiles with
//    red letters "ROTAÇÕES" over a wall of glass, a white roller door in the middle, a pink pier at its east end.
//  - 374544557: the white wall west of it with a rounded top over a navy diamond-lattice gate in an arch, on a pink plinth.
//  - The south side's villas face the street behind them; from the EN125 they are seen over their garden walls: white
//    slatted panels on a wall (x -1384 .. -1405), white balustrades with a white gate (-1405 .. -1447), a low stone-faced
//    wall with a dark railing (-1447 .. -1465).
//  - The north side's villas (1031036653, 1031036652, 375090643) stand behind a low stone wall carrying green privacy
//    mesh on posts, broken by the side street at x -1449.
// The villas themselves keep their generic walls and aerial roofs (their photographed fronts are on the back streets).
import * as THREE from 'three';
import { paintMat } from './kit';
import type { CB } from './kit';
import type { RefModule } from './index';
import { house, mats } from './facade';
import { gardenWall, panel , tilesAt, lineFrame } from './en125Kit';

const W = '#f4f3ef';

function build(cb: CB) {
  // ---- Rotações ----
  const navy = tilesAt('#17204c', 0.08);
  const h56 = house(cb, {
    a: [-1408.1, 351.2], b: [-1390.8, 347.4], ring: [[-1408.1, 351.2], [-1411.7, 339.1], [-1409.3, 338.5], [-1409.8, 336.1], [-1406.9, 335.2], [-1406.2, 337.6], [-1398, 335.3], [-1396.9, 338.7], [-1388.3, 336.3], [-1387.6, 336.1], [-1386.7, 339.8], [-1390.8, 347.4]],
    eave: 4.6, wall: navy, plinth: { y: 0.12, c: '#e8e6e0' },   // round 29: navy tiles to the ground, no white band
    openings: [
      { kind: 'french', s: 3.4, w: 6.0, y0: 0.05, h: 2.7, col: '#2a2e33', fill: 'glass', cols: 3, rows: 1, frame: { c: '#c9ccce', w: 0.06 } },
      { kind: 'door2', s: 9.4, w: 4.0, y0: 0.05, h: 2.6, col: '#2a2e33', fill: 'glass', cols: 4, rows: 1, shutter: 0.45, frame: { c: '#c9ccce', w: 0.06 } },   // the showroom glass, its shutter half up
      { kind: 'french', s: 14.5, w: 3.0, y0: 0.05, h: 2.7, col: '#2a2e33', fill: 'glass', cols: 2, rows: 1, frame: { c: '#c9ccce', w: 0.06 } },
    ],
  });
  cb.box(paintMat('#d98c8c', 0.7, 0), h56.F, 16.6, 17.7, -0.02, 0.06, h56.g, h56.g + 4.6);
  cb.box(navy, h56.F, 12.0, 12.9, 0, 0.35, h56.g, h56.g + 4.6);   // the navy pier
  // the red letters fixed straight on the tiles, no panel
  cb.plane(panel('rgba(0,0,0,0)', [{ t: 'ROTAÇÕES', c: '#e0322b', s: 0.75, font: '700 {px}px Bahnschrift, Arial, sans-serif' }], 1536, 192), h56.F, 9.0, 0.06, h56.g + 3.55, 7.0, 0.9, { transparent: true });
  for (const q of [6.5, 12.95]) cb.box(paintMat('#e8909a', 0.7, 0), h56.F, q - 0.18, q + 0.18, 0, 0.12, h56.g + 0.9, h56.g + 4.4);
  // ---- 374544557: the wall with the lattice gate ----
  const h57 = house(cb, {
    a: [-1418.1, 355.2], b: [-1413.6, 354], ring: [[-1418.1, 355.2], [-1419.5, 341.4], [-1417.5, 340.9], [-1417.2, 342.8], [-1415.7, 342.5], [-1413.6, 354]],
    eave: 2.9, wall: mats.plaster('#f7f7f5'), plinth: { y: 0.35, c: '#cf8a86' },
    openings: [{ kind: 'door2', s: 2.35, w: 2.6, y0: 0.05, h: 2.3, col: '#1f2c4a', fill: 'bars', frame: 'none', arch: 0.35 }],
  });
  cb.geo(mats.plaster('#f7f7f5'), new THREE.CircleGeometry(1.7, 16, 0, Math.PI), h57.F, 2.35, 0.02, h57.g + 2.9);   // the curved gable top, flat in the wall
  cb.box(mats.plaster('#f7f7f5'), h57.F, 0.65, 4.05, -0.2, 0, h57.g + 2.9, h57.g + 3.6);
  for (const s0 of [0, 4.4]) cb.box(paintMat('#cf8a86', 0.8, 0), h57.F, s0, s0 + 0.3, 0, 0.04, h57.g, h57.g + 2.9);
  // ---- south side: garden walls along the road (+8 m) ----
  gardenWall(cb, [-1387.5, 367.0], [-1396.0, 365.0], { h: 0.6, c: W, rail: 1.7, screen: '#f2f2ee', gaps: [[6.6, 7.8, '#f2f2ee']] });
  gardenWall(cb, [-1396.0, 365.0], [-1404.5, 365.4], { h: 0.6, c: W, rail: 1.7, screen: '#f2f2ee' });
  gardenWall(cb, [-1405.5, 365.6], [-1414.5, 368.1], { h: 0.5, c: W, rail: 1.05, bal: true, gaps: [[4.0, 5.1, '#f2f2ee']] });
  gardenWall(cb, [-1414.5, 368.1], [-1423.5, 370.6], { h: 0.5, c: W, rail: 1.05, bal: true, gaps: [[4.4, 5.5, '#f2f2ee']] });
  // audit round 59 (pano (-1430.7, 364.4) looking 164, data/sv-look r59_11): no opening between x -1423.5 and -1428.5,
  // a ~1.9 m white wall closes it and stands ~1 m behind the balustrade to the east; west of it the wall is dark slate
  // stone to ~0.9 m with white panels above and a white railing on top to ~1.9 m
  gardenWall(cb, [-1423.5, 370.6], [-1428.5, 372.0], { h: 1.9, c: W });
  gardenWall(cb, [-1414.3, 369.1], [-1423.3, 371.6], { h: 1.9, c: W });
  gardenWall(cb, [-1428.5, 372.0], [-1437.5, 374.5], { h: 1.25, c: W, rail: 1.95, railC: '#f2f2ee', gaps: [[3.9, 5.0, '#f2f2ee']] });
  { const a: [number, number] = [-1428.5, 372.0], b: [number, number] = [-1437.5, 374.5], { F, L } = lineFrame(a, b), g = Math.min(cb.ground(a), cb.ground(b)), slate = paintMat('#8a6e5a', 0.9, 0);
    for (const [s0, s1] of [[0, 3.9], [5.0, L]]) cb.box(slate, F, s0, s1, -0.115, 0.115, g - 0.3, g + 0.9); }
  gardenWall(cb, [-1437.5, 374.5], [-1446.5, 377.0], { h: 0.5, c: W, rail: 1.05, bal: true, gaps: [[4.2, 5.3, '#f2f2ee']] });
  const slip = '#b8a58c';
  gardenWall(cb, [-1447.0, 377.1], [-1455.5, 379.5], { h: 0.7, c: slip, cap: '#e8e4da', rail: 1.4, railC: '#2c2f31' });
  gardenWall(cb, [-1455.5, 379.5], [-1464.5, 382.0], { h: 0.7, c: slip, cap: '#e8e4da', rail: 1.4, railC: '#2c2f31', gaps: [[4.6, 5.8, '#2c2f31']] });
  // ---- north side: stone wall with green mesh (-7.5 m), the side street at x -1449.4 left open ----
  const mesh = { h: 0.8, c: '#cbbda4', cap: '#e2dccf', rail: 2.0, screen: '#2f5a43' } as const;
  gardenWall(cb, [-1425.0, 355.1], [-1436.5, 358.3], mesh);
  gardenWall(cb, [-1436.5, 358.3], [-1447.0, 361.1], mesh);
  gardenWall(cb, [-1452.0, 362.5], [-1466.0, 366.4], mesh);
  gardenWall(cb, [-1466.0, 366.4], [-1479.0, 370.0], mesh);
  // round 42 audit (pano (-1430.7, 364.4) looking 344): the base is natural rubble stone, and a bus shelter stands on
  // the calçada in front at the east end
  for (const [a, b] of [[[-1425.0, 355.1], [-1436.5, 358.3]], [[-1436.5, 358.3], [-1447.0, 361.1]], [[-1452.0, 362.5], [-1466.0, 366.4]], [[-1466.0, 366.4], [-1479.0, 370.0]]] as [[number, number], [number, number]][]) {
    const { F, L } = lineFrame(a, b), g = Math.min(cb.ground(a), cb.ground(b)); for (const o of [-0.115, 0.115]) cb.box(mats.stone('#cbb48e'), F, 0, L, o - 0.01, o + 0.01, g, g + 0.8); }
  { const p0: [number, number] = [-1426.2, 357.3], p1: [number, number] = [-1421.8, 356.1], { F, L } = lineFrame(p0, p1), g = cb.ground(p0), steel = paintMat('#5a5e62', 0.5, 0.5);
    for (const q of [0, L]) cb.box(steel, F, q - 0.05, q + 0.05, 1.4, 1.5, g, g + 2.5);
    cb.box(paintMat('#d9dbdc', 0.5, 0.3), F, -0.1, L + 0.1, 0.2, 1.7, g + 2.5, g + 2.6);
    cb.box(new THREE.MeshStandardMaterial({ color: '#cfe0e6', transparent: true, opacity: 0.4, roughness: 0.2 }), F, 0.2, L - 0.2, 0.24, 0.27, g + 0.2, g + 2.4);
    cb.box(steel, F, 1.2, 3.2, 0.5, 0.8, g + 0.45, g + 0.5); cb.solid(F, 0, L, 0.2, 0.3, g, g + 2.5); }
}

const mod: RefModule = { name: 'en125-t5', ids: [374544556, 374544557], build };
export default mod;
