// Rua da Princesa 102 / 107, Rua José Barão 58, Rua Barão do Rio Zêzere 14 / 16, Rua Dr. Sousa Martins 108 / 127 /
// 129 and Rua Almirante Cândido dos Reis 150, from Diogo's photos (Street View 2026-05), on the align.json fronts.
// Openings in the order the photos show them.
//  - Princesa 102 (OSM 286087795), west front (s from the north): white, three storeys over a slate plinth: the wide
//    arched window behind bars, the grilled window over a patch of new render; stone-framed windows upstairs.
//  - Princesa 107 (287033947), east front (s from the south): white under a tiled eave, grey plinth: the grey grille
//    door in a grey frame, the window behind white louvres.
//  - José Barão 58 (287033932), west front (s from the north): white, two storeys, a scalloped tile row between them,
//    a grey plinth: the wooden casement window and the brown double door in stone frames; windows upstairs.
//  - Rio Zêzere 14 (287037313), west front: the yellow-green glazed door, an ochre strip at the south end.
//  - Rio Zêzere 16 (287037311): the hairdresser's glass door "16" and a window, in grey frames, over a grey plinth.
//  - Sousa Martins 108 (282020997), west front: salmon pink: the arched garage door of orange slats in a white surround
//    at the corner, the pink wall running on north-west.
//  - Sousa Martins 127 (281803678), east front (s from the south): single storey under tiles, grey plinth: the window
//    behind brown louvres and the brown door with its scrolled grille, in grey frames; a lantern on the corner.
//  - Sousa Martins 129 (281803677): white, a parapet of white balusters, dark marble plinth: the white muntined window,
//    the green panelled door under a transom in a stone frame.
//  - Cândido dos Reis 150 (281794256), west front (s from the north): white under a tiled eave, grey plinth: the wooden
//    window and the wooden door in wide grey frames, at the south end.
import * as THREE from 'three';
import { type Fr, paintMat } from './kit';
import type { CB } from './kit';
import type { RefModule } from './index';
import { house, insetRing, mats, type Opening } from './facade';

export const RING108: [number, number][] = [[-101.9, -167.7], [-100.2, -162.7], [-91.6, -165.2], [-92.9, -170.1], [-87.9, -171.4], [-86.5, -166.4], [-79.5, -168.3], [-82.2, -178.4], [-84.6, -177.7], [-85.3, -180.0], [-82.8, -180.7], [-83.4, -183.0], [-94.5, -180.0], [-104.5, -177.3]];

function build(cb: CB) {
  const W = mats.plaster('#f6f6f2'), gr = '#8f9496', grey = { c: gr, w: 0.26 }, wf = { c: '#ecebe6', w: 0.08 }, stone = { c: '#d8d6cf', w: 0.18, stone: true };
  const eave = (F: Fr, g: number, L: number, y: number) => {
    cb.geo(new THREE.MeshStandardMaterial({ color: '#b5654a', roughness: 0.85 }), new THREE.BoxGeometry(L, 0.05, 0.45).rotateX(-0.3), F, L / 2, 0.1, g + y + 0.1);
    for (let s = 0.1; s < L; s += 0.2) cb.geo(paintMat('#efe7d8', 0.8, 0), new THREE.CylinderGeometry(0.08, 0.08, 0.05, 8, 1, false, 0, Math.PI).rotateX(Math.PI / 2), F, s, 0.3, g + y - 0.02);
  };
  // ---- Princesa 102 (west front, s from the north) ----
  const h102 = house(cb, {
    a: [23.1, -194.2], b: [25.5, -184.8], ring: [[23.1, -194.2], [23.6, -192.1], [25.7, -192.7], [26.2, -190.5], [24.2, -190.0], [25.5, -184.8], [33.2, -186.9], [32.0, -191.4], [30.7, -196.2]],
    eave: 10.0, wall: W, plinth: { y: 0.55, c: '#6f7a86' },
    bands: [{ y0: 0, y1: 10.0, c: '#e4e1d8', s0: 8.0, s1: 8.4 }],
    openings: [
      { kind: 'win', s: 1.8, w: 1.7, y0: 0.6, h: 1.9, col: '#2a2c2e', fill: 'iron', frame: { c: '#ecebe6', w: 0.1 }, arch: 0.35 },
      { kind: 'win', s: 6.6, w: 0.75, y0: 1.4, h: 0.9, col: '#efefea', fill: 'iron', frame: stone },
      ...[3.6, 6.8].flatMap((y0) => [0.7, 2.8, 4.8, 6.6].map((s): Opening => ({ kind: 'win', s, w: 0.8, y0, h: 1.4, col: '#efefea', cols: 2, rows: 3, frame: { ...stone, sill: true } }))),
    ],
  });
  cb.box(mats.plaster('#d9cbb2'), h102.F, 6.1, 7.1, -0.01, 0.02, h102.g + 0.55, h102.g + 1.35);
  // ---- Princesa 107 (east front, s from the south) ----
  const h107 = house(cb, {
    a: [15.5, -192.0], b: [14.2, -196.8], ring: [[15.5, -192.0], [14.2, -196.8], [6.7, -194.9], [8.0, -190.0]],
    eave: 3.4, wall: W, plinth: { y: 0.5, c: gr }, roof: false,
    openings: [
      { kind: 'door', s: 0.9, w: 0.75, y0: 0.05, h: 2.3, col: '#c9ccce', fill: 'iron', frame: { c: gr, w: 0.18 } },
      { kind: 'win', s: 2.5, w: 0.8, y0: 1.0, h: 1.2, col: '#f2f2ee', fill: 'louvres', frame: wf },
    ],
  });
  eave(h107.F, h107.g, h107.L, 3.4);
  // ---- José Barão 58 (west front, s from the north) ----
  const h58 = house(cb, {
    a: [-9.4, -196.4], b: [-7.9, -190.9], ring: [[-9.4, -196.4], [-7.9, -190.9], [0.3, -193.2], [-1.1, -198.6]],
    eave: 6.2, wall: W, plinth: { y: 0.8, c: gr },
    openings: [
      { kind: 'win', s: 1.6, w: 1.0, y0: 1.0, h: 1.3, col: '#4a2e20', cols: 2, rows: 2, frame: stone },
      { kind: 'door2', s: 3.6, w: 1.0, y0: 0.05, h: 2.4, col: '#4a2a22', fill: 'panels', frame: stone },
      { kind: 'win', s: 1.6, w: 0.75, y0: 4.2, h: 1.1, col: '#4a2e20', cols: 2, rows: 2, frame: { c: '#ecebe6', w: 0.14 } },
      { kind: 'win', s: 3.6, w: 0.75, y0: 4.2, h: 1.1, col: '#efefea', frame: { c: '#ecebe6', w: 0.14 }, shutter: 0.5 },
    ],
  });
  for (let s = 0.1; s < h58.L; s += 0.2) cb.geo(paintMat('#efe7d8', 0.8, 0), new THREE.CylinderGeometry(0.08, 0.08, 0.05, 8, 1, false, 0, Math.PI).rotateX(Math.PI / 2), h58.F, s, 0.06, h58.g + 3.15);
  // ---- Rio Zêzere 14 and 16 (west fronts, s from the north) ----
  const h14 = house(cb, {
    a: [-42.0, -190.0], b: [-41.3, -187.6], ring: [[-42.0, -190.0], [-41.3, -187.6], [-30.6, -190.8], [-31.3, -193.3], [-32.0, -193.1]],
    eave: 3.3, wall: W, plinth: { y: 0.5, c: gr }, roof: false, bands: [{ y0: 0, y1: 3.3, c: '#e2b14a', s0: 2.2, s1: 2.5 }],
    openings: [{ kind: 'door', s: 1.05, w: 0.75, y0: 0.05, h: 2.3, col: '#c9c46a', fill: 'glass', cols: 1, rows: 3, frame: { c: '#efe2c0', w: 0.14 } }],
  });
  eave(h14.F, h14.g, h14.L, 3.3);
  house(cb, {
    a: [-43.0, -193.2], b: [-42.0, -190.0], ring: [[-43.0, -193.2], [-42.0, -190.0], [-32.0, -193.1], [-33.0, -196.2], [-34.2, -195.8]],
    eave: 3.3, parapet: 3.7, wall: W, plinth: { y: 0.6, c: gr },
    openings: [
      { kind: 'door', s: 0.95, w: 0.9, y0: 0.05, h: 2.35, col: '#dfe6ea', fill: 'glass', cols: 1, rows: 1, frame: { c: gr, w: 0.16 } },
      { kind: 'win', s: 2.6, w: 0.6, y0: 1.0, h: 1.2, col: '#efefea', frame: { c: gr, w: 0.16 } },
    ],
  });
  // ---- Sousa Martins 108 (west front, s from the north) ----
  const h108 = house(cb, {
    a: [-101.9, -167.7], b: [-100.2, -162.7], ring: [[-101.9, -167.7], [-100.2, -162.7], [-91.6, -165.2], [-92.9, -170.1], [-87.9, -171.4], [-86.5, -166.4], [-79.5, -168.3], [-82.2, -178.4], [-84.6, -177.7], [-85.3, -180.0], [-82.8, -180.7], [-83.4, -183.0], [-94.5, -180.0], [-104.5, -177.3]],
    mass: false, eave: 4.6, wall: mats.plaster('#e2927c'), plinth: { y: 0.15, c: '#d6b2a2' }, cornice: '#f3f0ea',
    openings: [{ kind: 'door2', s: 1.6, w: 2.4, y0: 0.05, h: 2.6, col: '#c67a4a', fill: 'louvres', frame: { c: '#f3f0ea', w: 0.3 }, arch: 0.4 }],
  });
  // the same pink wall carries on north-west from the garage corner
  house(cb, {
    a: [-104.5, -177.3], b: [-101.9, -167.7], ring: [[-101.9, -167.7], [-100.2, -162.7], [-91.6, -165.2], [-92.9, -170.1], [-87.9, -171.4], [-86.5, -166.4], [-79.5, -168.3], [-82.2, -178.4], [-84.6, -177.7], [-85.3, -180.0], [-82.8, -180.7], [-83.4, -183.0], [-94.5, -180.0], [-104.5, -177.3]],
    mass: false, roof: false, eave: 4.6, wall: mats.plaster('#e2927c'), plinth: { y: 0.15, c: '#d6b2a2' }, cornice: '#f3f0ea', openings: [],
  });
  // the mass sits behind both fronts (this one and the António Capa side in b_riozezere_17_princesa_109.ts)
  cb.mass(paintMat('#e3ded2', 0.9, 0), insetRing(RING108, 0.3), h108.g - 0.5, h108.g + 4.6);
  // ---- Sousa Martins 127 and 129 (east fronts, s from the south) ----
  const h127 = house(cb, {
    a: [-107.6, -156.3], b: [-108.7, -160.7], ring: [[-107.6, -156.3], [-108.7, -160.7], [-115.3, -158.8], [-118.8, -157.8], [-117.6, -153.6]],
    eave: 3.2, wall: W, plinth: { y: 0.45, c: gr }, roof: false,
    openings: [
      { kind: 'win', s: 1.2, w: 0.8, y0: 1.0, h: 1.2, col: '#7a4a2a', fill: 'louvres', frame: grey },
      { kind: 'door', s: 3.2, w: 0.8, y0: 0.05, h: 2.3, col: '#8a4a22', fill: 'iron', frame: grey },
    ],
  });
  eave(h127.F, h127.g, h127.L, 3.2);
  cb.geo(paintMat('#26282a', 0.5, 0.4), new THREE.BoxGeometry(0.22, 0.36, 0.22), h127.F, 4.3, 0.45, h127.g + 2.9);
  const h129 = house(cb, {
    a: [-108.7, -160.7], b: [-110.0, -165.4], ring: [[-108.7, -160.7], [-110.0, -165.4], [-116.6, -163.5], [-115.3, -158.8]],
    eave: 3.5, parapet: 4.4, wall: W, plinth: { y: 0.55, c: '#4f5457', stone: true }, cornice: '#ecebe6',
    openings: [
      { kind: 'win', s: 1.4, w: 0.85, y0: 1.0, h: 1.25, col: '#f2f2ee', cols: 2, rows: 3, frame: wf },
      { kind: 'door', s: 3.6, w: 0.9, y0: 0.05, h: 2.35, col: '#1f4d38', fill: 'panels', frame: stone },
      { kind: 'win', s: 3.6, w: 0.9, y0: 2.5, h: 0.4, col: '#efefea', cols: 2, rows: 1, frame: stone },
    ],
  });
  for (let s = 0.9; s < h129.L - 0.5; s += 0.3) cb.geo(paintMat('#f3f2ee', 0.7, 0), new THREE.CylinderGeometry(0.07, 0.09, 0.55, 8), h129.F, s, 0.0, h129.g + 3.95);
  cb.box(paintMat('#f3f2ee', 0.7, 0), h129.F, 0.8, h129.L - 0.4, -0.1, 0.1, h129.g + 4.22, h129.g + 4.35);
  // ---- Cândido dos Reis 150 (west front, s from the north) ----
  const h150 = house(cb, {
    a: [-130.2, -150.4], b: [-128.1, -142.7], ring: [[-130.2, -150.4], [-128.1, -142.7], [-121.6, -144.5], [-122.8, -149.0], [-120.5, -149.6], [-121.3, -152.8], [-123.1, -152.3]],
    eave: 3.3, wall: W, plinth: { y: 0.5, c: gr }, roof: false,
    openings: [
      { kind: 'win', s: 5.4, w: 0.7, y0: 1.0, h: 1.2, col: '#8a5a2a', cols: 1, rows: 2, frame: grey },
      { kind: 'door', s: 7.0, w: 0.8, y0: 0.05, h: 2.35, col: '#9a6a32', fill: 'panels', frame: grey },
    ],
  });
  eave(h150.F, h150.g, h150.L, 3.3);
}

const mod: RefModule = { name: 'princesa-102-sousamartins-127', ids: [286087795, 287033947, 287033932, 287037313, 287037311, 282020997, 281803678, 281803677, 281794256, 374256597], build };
export default mod;
