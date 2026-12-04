// Rua Doutor Manuel d'Arriaga 37 (shops under portholes) and prédios w376995285 / w376995220, the Exército arcade
// block's north end (w376092888), the Exército prédios w376222511 / w376998985, Rua Dr. José Guimarães w376217303 /
// w376217334, Rua 5 de Outubro w263129384, Rua Jacinto José de Andrade w377307031 and 65, Rua João de Deus 68 and Rua
// Almirante Cândido dos Reis 8, from Diogo's photos (Street View 2026-05), on the align.json fronts.
//  - Arriaga 37 (376995206), north front (s from the east): cream with yellow frames: shop windows and the glazed door
//    over marble; portholes, windows and a railed balcony above.
//  - w376995285, north front (s from the east): white under a blue band, grey stone dado: louvred windows and the blue
//    door.
//  - w376995220, west front (s from the north): a white single storey: an arched green grille door, a grilled window, a
//    high roller window, a brown door.
//  - The arcade block's north end (376092888), west front (s from the north): green columns before shop fronts up green
//    steps; yellow above, windows behind green iron guards.
//  - w376222511, west front (s from the north): blue mosaic tiles below: a wide roller window, the white grille door;
//    white above with a balcony slab.
//  - w376998985, south front (s from the west): white over pale blue tiles under a parapet with blue blocks: roller
//    windows.
//  - w376217303, east front (s from the south): white with yellow frames: a roller window, the white door, a green door;
//    windows and a curved iron balcony above.
//  - w376217334, west front (s from the north): white with grey bands over marble under a tiled roof: blue louvred
//    windows either side of the blue door.
//  - w263129384, east front (s from the south): white, four storeys, stone frames: roller windows; green-framed
//    enclosed balconies and green-railed balconies above.
//  - w377307031, west front (s from the north): cream over tan banded render: roller windows; white curved balconies
//    above.
//  - João de Deus 68 (377303027), west front (s from the north): sage green then pink: white doors, a roller window, a
//    window.
//  - Jacinto 65 (377303035), east front (s from the south): white under a tiled roof: a red-framed casement and the red
//    double door, both in grey stone frames.
//  - Cândido 8 (291739048), west front: a derelict wall with a boarded door under a broken tile coping.
import * as THREE from 'three';
import { paintMat, rangeRoof } from './kit';
import type { CB } from './kit';
import type { RefModule } from './index';
import { house, mats, type Opening } from './facade';

function build(cb: CB) {
  const W = mats.plaster('#f6f6f2'), wf = { c: '#ecebe6', w: 0.08 };
  // ---- Arriaga 37 (north front, s from the east) ----
  const yf = { c: '#e0b850', w: 0.14 };
  const h37 = house(cb, {
    a: [-327.0, -63.0], b: [-340.3, -59.5],
    ring: [[-327.0, -63.0], [-340.3, -59.5], [-339.8, -57.7], [-337.8, -58.2], [-337.6, -57.2], [-334.3, -58.1], [-333.4, -54.7], [-332.7, -54.9], [-325.4, -56.8]],
    eave: 6.8, wall: mats.plaster('#f2e2b8'), plinth: { y: 0.6, c: '#d8d4ca', stone: true },
    openings: [
      ...[2.6, 5.2, 9.8].map((s): Opening => ({ kind: 'win', s, w: 2.4, y0: 0.6, h: 2.0, col: '#c9ccce', cols: 2, rows: 1, frame: yf })),
      { kind: 'door', s: 7.4, w: 0.9, y0: 0.05, h: 2.6, col: '#d8dcde', fill: 'glass', cols: 1, rows: 1, frame: yf },
      { kind: 'win', s: 12.4, w: 1.0, y0: 1.0, h: 1.2, col: '#efefea', frame: wf, shutter: 0.8 },
      ...[6.0, 11.6].map((s): Opening => ({ kind: 'win', s, w: 1.0, y0: 4.0, h: 1.2, col: '#2a4a9a', frame: wf })),
      { kind: 'french', s: 2.2, w: 1.0, y0: 3.6, h: 2.0, col: '#efefea', frame: wf, shutter: 0.5 },
    ],
    balconies: [{ s0: 1.0, s1: 3.4, y: 3.4, d: 0.8, rail: '#f2f2ee', edge: '#ecebe6' }],
  });
  for (const s of [4.0, 9.6]) {
    cb.geo(paintMat('#f3f2ee', 0.6, 0), new THREE.TorusGeometry(0.38, 0.07, 6, 20), h37.F, s, 0.03, h37.g + 4.6);
    cb.geo(new THREE.MeshStandardMaterial({ color: '#c9d8e0', roughness: 0.2, metalness: 0.2 }), new THREE.CircleGeometry(0.34, 20), h37.F, s, 0.0, h37.g + 4.6);
  }
  cb.box(paintMat('#e0b850', 0.8, 0), h37.F, 0, h37.L, 0, 0.3, h37.g + 2.8, h37.g + 3.0);
  // ---- w376995285 (north front, s from the east) ----
  house(cb, {
    a: [-309.8, -130.1], b: [-321.2, -127.1], ring: [[-309.8, -130.1], [-321.2, -127.1], [-319.2, -119.4], [-307.7, -122.4]],
    eave: 3.8, wall: W, plinth: { y: 0.8, c: '#a89a8a', stone: true }, cornice: '#3a6ab8',
    bands: [{ y0: 3.3, y1: 3.5, c: '#3a6ab8', p: 0.03 }],
    openings: [
      { kind: 'win', s: 2.0, w: 1.1, y0: 1.0, h: 1.2, col: '#f2f2ee', fill: 'louvres', frame: wf },
      { kind: 'win', s: 4.0, w: 1.6, y0: 1.0, h: 1.3, col: '#f2f2ee', fill: 'louvres', frame: { c: '#d8d6cf', w: 0.12 } },
      { kind: 'door', s: 6.2, w: 0.85, y0: 0.05, h: 2.4, col: '#2a4a8a', fill: 'glass', cols: 1, rows: 3, frame: wf },
      { kind: 'win', s: 7.6, w: 0.7, y0: 1.0, h: 1.3, col: '#f2f2ee', fill: 'louvres', frame: wf },
      { kind: 'win', s: 10.0, w: 1.1, y0: 1.0, h: 1.2, col: '#efefea', frame: wf, shutter: 0.9 },
    ],
  });
  // ---- w376995220 (west front, s from the north) ----
  house(cb, {
    a: [-345.5, -22.3], b: [-343.1, -13.3], ring: [[-345.5, -22.3], [-343.1, -13.3], [-330.2, -16.8], [-332.7, -25.8], [-338.6, -24.2]],
    eave: 3.2, wall: W, plinth: { y: 0.4, c: '#d8d4ca' }, cornice: '#ecebe6',
    openings: [
      { kind: 'door', s: 1.2, w: 0.9, y0: 0.05, h: 2.3, col: '#2f6a4a', fill: 'iron', frame: wf, arch: 0.35 },
      { kind: 'win', s: 2.8, w: 0.8, y0: 1.0, h: 1.1, col: '#efefea', fill: 'iron', frame: wf },
      { kind: 'win', s: 6.8, w: 1.2, y0: 1.6, h: 1.0, col: '#efefea', frame: wf, shutter: 0.95 },
      { kind: 'door', s: 8.4, w: 0.9, y0: 0.05, h: 1.4, col: '#7a5a3a', fill: 'panels', frame: wf },
    ],
  });
  // ---- the arcade block's north end (west front, s from the north) ----
  const ga = '#4a8a5a';
  const oa: Opening[] = [];
  for (const s of [3.0, 7.0, 11.0, 15.0, 19.0]) oa.push({ kind: 'win', s, w: 3.2, y0: 0.6, h: 2.4, col: '#5a6a60', cols: 3, rows: 2, frame: { c: '#2f5a3e', w: 0.06 } });
  for (let s = 1.6; s < 21; s += 3.0) for (const y0 of [4.0, 7.0, 9.8, 12.6, 15.4]) oa.push({ kind: 'win', s, w: 1.1, y0, h: 1.3, col: '#efefea', fill: 'iron', frame: { c: '#f2f2ee', w: 0.1 } });
  const ha = house(cb, {
    a: [-16.8, -344.1], b: [-11.5, -323.5],
    ring: [[-16.8, -344.1], [-11.5, -323.5], [10.3, -329.2], [10.0, -330.4], [9.4, -332.7], [9.1, -333.9], [8.4, -336.4], [7.3, -341.0], [6.6, -343.6], [6.2, -344.9], [5.5, -347.6], [5.0, -349.7]],
    eave: 18.6, wall: mats.plaster('#f0c070'), base: { y: 3.2, m: mats.plaster('#f4f2ec') }, plinth: { y: 0.1, c: '#3a5a42' }, openings: oa,
  });
  for (const s of [1.0, 5.0, 9.0, 13.0, 17.0, 21.0]) cb.geo(paintMat(ga, 0.5, 0.1), new THREE.CylinderGeometry(0.22, 0.22, 3.2, 12), ha.F, s, 0.5, ha.g + 1.6);
  for (let i = 0; i < 3; i++) cb.box(paintMat('#3a6a4a', 0.6, 0), ha.F, 0.4, ha.L - 0.4, 0.15 * i, 0.15 * i + 0.15, ha.g, ha.g + 0.6 - i * 0.2);
  cb.box(paintMat('#f2f2ee', 0.8, 0), ha.F, 0, ha.L, 0, 0.8, ha.g + 3.2, ha.g + 3.45);
  // ---- w376222511 (west front, s from the north) ----
  const blueM = mats.tiles('#5a7ab8', 0.12);
  const h511 = house(cb, {
    a: [-293.1, -184.3], b: [-291.5, -178.1], ring: [[-293.1, -184.3], [-291.5, -178.1], [-280.8, -181.0], [-275.9, -182.3], [-277.5, -188.2], [-277.9, -188.1]],
    eave: 6.8, wall: W, base: { y: 3.0, m: blueM, uv: 0.12 }, plinth: { y: 0.05, c: '#3a4a7a' },
    openings: [
      { kind: 'win', s: 1.8, w: 2.4, y0: 0.6, h: 1.8, col: '#efefea', frame: wf, shutter: 0.95 },
      { kind: 'door', s: 4.4, w: 0.85, y0: 0.05, h: 2.4, col: '#f3f3ef', fill: 'iron', frame: wf },
      ...[1.8, 4.4].map((s): Opening => ({ kind: 'win', s, w: 1.4, y0: 4.2, h: 1.2, col: '#efefea', frame: wf, shutter: 0.6 })),
    ],
  });
  cb.b.setUV(blueM, 0.12);
  cb.box(paintMat('#f2f2ee', 0.9, 0), h511.F, 0, h511.L, 0, 0.9, h511.g + 3.0, h511.g + 3.3);
  // ---- w376998985 (south front, s from the west) ----
  const lb = '#9ac8d8';
  const h985 = house(cb, {
    a: [-309.5, -139.1], b: [-292.6, -143.4], ring: [[-309.5, -139.1], [-292.6, -143.4], [-296.3, -157.1], [-313.2, -152.7]],
    eave: 3.6, parapet: 4.4, wall: W, base: { y: 1.2, m: mats.tiles(lb, 0.3) }, plinth: { y: 0.05, c: '#7aa8b8' }, cornice: lb,
    bands: [{ y0: 3.6, y1: 3.75, c: lb, p: 0.04 }],
    openings: [2.4, 6.0, 10.0, 13.4, 16.0].map((s): Opening => ({ kind: 'win', s, w: 1.6, y0: 1.3, h: 1.1, col: '#efefea', frame: wf, shutter: 0.95 })),
  });
  for (let s = 0.4; s < h985.L; s += 1.6) cb.box(paintMat(lb, 0.8, 0), h985.F, s, s + 0.4, 0, 0.1, h985.g + 3.75, h985.g + 4.4);
  // ---- w376217303 (east front, s from the south) ----
  const yfr = { c: '#e8c060', w: 0.16 };
  house(cb, {
    a: [-146.4, -299.4], b: [-147.7, -304.6], ring: [[-146.4, -299.4], [-147.7, -304.6], [-156.7, -302.3], [-156.1, -299.8], [-153.7, -300.3], [-153.1, -297.8]],
    eave: 10.4, wall: W, plinth: { y: 0.4, c: '#e8c060' },
    openings: [
      { kind: 'win', s: 1.4, w: 1.1, y0: 1.0, h: 1.2, col: '#efefea', frame: yfr, shutter: 0.9 },
      { kind: 'door', s: 3.2, w: 0.8, y0: 0.05, h: 2.4, col: '#f3f3ef', fill: 'panels', frame: yfr },
      { kind: 'door', s: 4.7, w: 0.75, y0: 0.05, h: 2.3, col: '#2f6a4a', fill: 'panels', frame: yfr },
      ...[1.4, 3.6].flatMap((s) => [3.8, 6.8].map((y0): Opening => ({ kind: 'french', s, w: 1.0, y0, h: 2.0, col: '#efefea', frame: yfr, shutter: 0.5 }))),
    ],
    balconies: [3.7, 6.7].map((y) => ({ s0: 2.8, s1: 4.4, y, d: 0.5, rail: '#f2f2ee', edge: '#ecebe6' })),
  });
  // ---- w376217334 (west front, s from the north) ----
  const bl = '#1f4ab8', gy = '#5c6164';
  const h334 = house(cb, {
    a: [-225.4, -258.2], b: [-223.6, -251.8], ring: [[-225.4, -258.2], [-223.6, -251.8], [-214.9, -254.2], [-216.8, -260.5]],
    eave: 3.6, wall: W, plinth: { y: 0.8, c: '#8a8e92', stone: true }, roof: false,
    bands: [{ y0: 2.9, y1: 3.1, c: gy, p: 0.03 }, ...[1.4, 3.6, 5.4].map((s) => ({ y0: 2.4, y1: 2.9, c: gy, s0: s - 0.75, s1: s + 0.75 }))],
    openings: [
      { kind: 'win', s: 1.4, w: 1.4, y0: 1.0, h: 1.3, col: bl, fill: 'louvres', frame: wf },
      { kind: 'door', s: 3.6, w: 0.85, y0: 0.05, h: 2.3, col: bl, fill: 'panels', frame: wf },
      { kind: 'win', s: 5.4, w: 1.0, y0: 1.0, h: 1.3, col: bl, fill: 'louvres', frame: wf },
    ],
  });
  rangeRoof(cb, h334.F, h334.L, 6.6, h334.g + 3.6, 1.5, 0.3, '#b5654a');
  // ---- w263129384 (east front, s from the south) ----
  const gr = '#2f6a4a';
  const o384: Opening[] = [];
  for (let s = 1.6; s < 16; s += 2.8) {
    o384.push({ kind: 'win', s, w: 1.3, y0: 1.0, h: 1.2, col: '#efefea', frame: { c: '#e2dccc', w: 0.16 }, shutter: 0.9 });
    for (const y0 of [3.8, 6.6, 9.4, 12.2]) o384.push({ kind: 'french', s, w: 1.2, y0, h: 2.0, col: '#efefea', frame: { c: gr, w: 0.08 } });
  }
  const h384 = house(cb, {
    a: [-303.8, 159.2], b: [-294.7, 145.6], ring: [[-303.8, 159.2], [-294.7, 145.6], [-303.2, 140.2], [-311.9, 153.9]],
    eave: 14.6, wall: W, plinth: { y: 0.4, c: '#c9c4b8' }, openings: o384,
    balconies: [3.6, 6.4, 9.2, 12.0].map((y) => ({ s0: 0.4, s1: 6.0, y, d: 1.0, rail: gr, edge: '#ecebe6' })),
  });
  const gl = new THREE.MeshStandardMaterial({ color: '#9ab4c4', roughness: 0.1, metalness: 0.3, transparent: true, opacity: 0.6 });
  for (const y of [3.6, 6.4, 9.2]) { cb.box(gl, h384.F, 7.0, 13.6, 0.9, 1.0, h384.g + y, h384.g + y + 2.4); cb.box(paintMat(gr, 0.6, 0), h384.F, 7.0, 13.6, 0, 1.0, h384.g + y - 0.15, h384.g + y); }
  // ---- w377307031 (west front, s from the north) ----
  const h031 = house(cb, {
    a: [-103.8, 314.3], b: [-98.4, 334.3], ring: [[-103.8, 314.3], [-98.4, 334.3], [-89.3, 332.0], [-91.1, 325.0], [-94.7, 312.0]],
    eave: 11.0, wall: mats.plaster('#f2e2c8'), base: { y: 3.0, m: mats.plaster('#e2c898') }, plinth: { y: 0.4, c: '#c9b890' },
    openings: [
      ...[2.0, 4.6, 7.6, 11.0, 14.4, 17.6].map((s): Opening => ({ kind: 'win', s, w: 1.3, y0: 1.0, h: 1.2, col: '#efefea', frame: { c: '#f2f2ee', w: 0.16 }, shutter: 0.9 })),
      ...[2.0, 5.6, 9.2, 12.8, 16.4, 19.6].flatMap((s) => [3.8, 6.8].map((y0): Opening => ({ kind: 'french', s, w: 1.1, y0, h: 2.0, col: '#efefea', frame: wf, shutter: 0.5 }))),
    ],
    balconies: [3.6, 6.6].flatMap((y) => [2.0, 9.2, 16.4].map((s) => ({ s0: s - 0.9, s1: s + 0.9, y, d: 0.6, rail: '#f2f2ee', edge: '#ecebe6' }))),
  });
  for (const y of [1.0, 1.8, 2.6]) cb.box(paintMat('#f6f2e6', 0.8, 0), h031.F, 0, h031.L, -0.01, 0.02, h031.g + y, h031.g + y + 0.06);
  // ---- João de Deus 68 (west front, s from the north) ----
  house(cb, {
    a: [-140.4, 312.4], b: [-138.1, 320.1], ring: [[-140.4, 312.4], [-138.1, 320.1], [-130.3, 318.1], [-131.5, 313.7], [-126.3, 312.4], [-127.3, 308.8], [-127.8, 309.0], [-128.9, 309.3]],
    eave: 3.6, parapet: 4.0, wall: mats.plaster('#b8c4a8'), plinth: { y: 0.6, c: '#7d858a', stone: true }, cornice: '#ecebe6',
    bands: [{ y0: 0.6, y1: 4.0, c: '#e8789a', s0: 4.6, s1: 8.0 }],
    openings: [
      { kind: 'door', s: 1.2, w: 0.75, y0: 0.05, h: 2.3, col: '#f3f3ef', fill: 'glass', cols: 1, rows: 3, frame: wf },
      { kind: 'win', s: 3.0, w: 1.0, y0: 1.0, h: 1.1, col: '#efefea', frame: wf, shutter: 0.8 },
      { kind: 'door', s: 6.0, w: 0.9, y0: 0.05, h: 2.4, col: '#f3f3ef', fill: 'glass', cols: 2, rows: 3, frame: { c: '#d8d6cf', w: 0.14 }, arch: 0.3 },
      { kind: 'win', s: 7.4, w: 0.6, y0: 1.4, h: 0.7, col: '#efefea', frame: wf },
    ],
  });
  // ---- Jacinto 65 (east front, s from the south) ----
  const gsf = { c: '#9a9ea0', w: 0.24, stone: true };
  const h65 = house(cb, {
    a: [-111.4, 319.1], b: [-112.8, 314.0], ring: [[-111.4, 319.1], [-112.8, 314.0], [-120.1, 315.8], [-124.9, 317.0], [-123.5, 322.3]],
    eave: 3.4, wall: W, plinth: { y: 0.4, c: '#c9c4b8' }, roof: false,
    openings: [
      { kind: 'win', s: 1.4, w: 0.9, y0: 1.0, h: 1.3, col: '#efefea', cols: 2, rows: 3, frame: gsf },
      { kind: 'door2', s: 3.6, w: 1.2, y0: 0.05, h: 2.6, col: '#c81a1a', fill: 'glass', cols: 2, rows: 3, frame: gsf },
    ],
  });
  rangeRoof(cb, h65.F, h65.L, 7.4, h65.g + 3.4, 1.6, 0.3, '#b5654a');
  // ---- Cândido 8 (west front): a derelict wall ----
  const h8 = house(cb, {
    a: [0.9, 331.6], b: [4.4, 344.8], ring: [[0.9, 331.6], [4.4, 344.8], [13.9, 342.1], [10.3, 329.2]],
    eave: 3.2, wall: mats.weathered('#ecebe6'), wallUV: 3, plinth: { y: 0.3, c: '#c9c4b8' }, roof: false,
    openings: [{ kind: 'door', s: 9.0, w: 1.0, y0: 0.05, h: 2.2, col: '#7a5a3a', fill: 'panels', frame: 'none' }],
  });
  cb.box(paintMat('#b5654a', 0.9, 0), h8.F, 0, h8.L, -0.05, 0.25, h8.g + 3.2, h8.g + 3.35);
}

const mod: RefModule = {
  name: 'arriaga-37-shops-exercito-arcade-north',
  ids: [376995206, 376995285, 376995220, 376092888, 376222511, 376998985, 376217303, 376217334, 263129384, 377307031, 377303027, 377303035, 291739048],
  build,
};
export default mod;
