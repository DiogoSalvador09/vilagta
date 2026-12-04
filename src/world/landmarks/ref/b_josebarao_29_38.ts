// Rua José Barão 29 - 38, from Diogo's photos (Street View 2026-05), on the align.json fronts: the west side's east
// fronts (s from the south) and the east side's west fronts (s from the north). All white under tiled eaves.
//  - 29 (OSM 282035235): the brown door, the window between open brown louvred shutters.
//  - 31 (282035236): the brown door under its glazed transom, the window behind closed brown louvres; a dormer behind.
//  - 33 (282035237): the green double door, the green-framed window, stone surrounds; a dormer.
//  - 32 (286415006): the white glazed door.
//  - 36 (286402181): the window and the grey door with its grilles in stone frames.
//  - 38 (286402182 with the sliver 286415005 in its front): the window behind white louvres and the window in grey frames.
import * as THREE from 'three';
import { type Fr, paintMat, rangeRoof } from './kit';
import type { CB } from './kit';
import type { RefModule } from './index';
import { house, mats } from './facade';

function build(cb: CB) {
  const W = mats.plaster('#f6f6f2'), stone = { c: '#d5cdba', w: 0.16, stone: true }, grey = { c: '#8f9496', w: 0.24 }, br = '#4f2f20';
  const plinth = { y: 0.5, c: '#9a9e9f' };
  const shutters = (F: Fr, g: number, s: number, w: number, open: boolean) => {
    for (const e of [-1, 1]) {
      const s0 = open ? s + e * (w / 2) + (e < 0 ? -w / 2 : 0) : s + (e < 0 ? -w / 2 : 0);
      for (let y = 1.0; y < 2.2; y += 0.07) cb.box(paintMat(br, 0.6, 0), F, s0 + 0.02, s0 + w / 2 - 0.02, open ? 0.03 : -0.1, open ? 0.05 : -0.08, g + y, g + y + 0.035);
    }
  };
  const dormer = (F: Fr, g: number, s: number, y: number) => {
    cb.box(W, F, s - 0.6, s + 0.6, -3.2, -2.4, g + y, g + y + 1.3);
    cb.box(paintMat('#2f3a42', 0.15, 0.4), F, s - 0.35, s + 0.35, -2.4, -2.38, g + y + 0.2, g + y + 1.1);
    cb.geo(new THREE.MeshStandardMaterial({ color: '#b5654a', roughness: 0.85 }), new THREE.ConeGeometry(0.85, 0.6, 4, 1).rotateY(Math.PI / 4), F, s, -2.8, g + y + 1.6);
  };
  // ---- 29 ----
  const h29 = house(cb, {
    a: [2.5, -118.4], b: [1.0, -123.6], ring: [[2.5, -118.4], [1.0, -123.6], [-2.6, -122.6], [-2.4, -122.0], [-3.9, -121.6], [-3.3, -119.5], [-2.6, -119.7], [-1.9, -117.2]],
    eave: 3.4, wall: W, plinth, roof: false,
    openings: [
      { kind: 'door', s: 1.0, w: 0.8, y0: 0.05, h: 2.2, col: br, fill: 'panels', frame: { c: '#ecebe6', w: 0.1 } },
      { kind: 'win', s: 3.3, w: 1.0, y0: 0.95, h: 1.3, col: '#f2f2ee', cols: 2, rows: 3, frame: { c: '#a9adae', w: 0.18, sill: true } },
    ],
  });
  shutters(h29.F, h29.g, 3.3, 1.0, true);
  rangeRoof(cb, h29.F, h29.L, 5.6, h29.g + 3.4, 1.3, 0.35, '#b5654a');
  // ---- 31 ----
  const h31 = house(cb, {
    a: [1.3, -123.7], b: [0.0, -128.9], ring: [[1.3, -123.7], [0.0, -128.9], [-5.1, -127.5], [-3.7, -122.3], [-2.6, -122.6]],
    eave: 3.7, parapet: 4.2, wall: W, plinth, cornice: '#ece8dd',
    openings: [
      { kind: 'door', s: 1.5, w: 0.85, y0: 0.05, h: 2.55, col: br, fill: 'panels', frame: { ...stone, w: 0.12 } },
      { kind: 'win', s: 3.6, w: 0.9, y0: 1.0, h: 1.3, col: br, fill: 'louvres', frame: { ...stone, w: 0.12 } },
    ],
  });
  dormer(h31.F, h31.g, 2.6, 4.2);
  // ---- 33 ----
  const h33 = house(cb, {
    a: [0.9, -129.1], b: [-0.8, -135.3], ring: [[0.9, -129.1], [-0.8, -135.3], [-7.0, -133.6], [-6.4, -131.4], [-5.6, -131.6], [-5.2, -130.1], [-6.1, -129.9], [-5.4, -127.4]],
    eave: 3.6, wall: W, plinth, roof: false,
    openings: [
      { kind: 'door2', s: 1.8, w: 1.0, y0: 0.05, h: 2.4, col: '#1f5a3e', fill: 'glass', cols: 2, rows: 3, frame: stone },
      { kind: 'win', s: 4.6, w: 1.0, y0: 0.95, h: 1.3, col: '#1f5a3e', cols: 2, rows: 3, frame: { ...stone, sill: true } },
    ],
  });
  cb.box(paintMat('#efeee8', 0.6, 0), h33.F, 2.9, 3.2, -0.01, 0.07, h33.g + 1.3, h33.g + 1.6);
  rangeRoof(cb, h33.F, h33.L, 6.4, h33.g + 3.6, 1.4, 0.35, '#b5654a');
  dormer(h33.F, h33.g, 4.6, 4.3);
  // ---- 32, 36, 38: the east side (west fronts, s from the north) ----
  house(cb, {
    a: [10.1, -123.5], b: [10.7, -120.8], ring: [[10.1, -123.5], [10.7, -120.8], [13.3, -121.5], [12.6, -124.1]],
    eave: 4.9, wall: W, plinth,
    openings: [{ kind: 'door', s: 1.4, w: 0.8, y0: 0.05, h: 2.4, col: '#f1f1ed', fill: 'glass', cols: 2, rows: 4, frame: { c: '#ecebe6', w: 0.1 } }],
  });
  const h36 = house(cb, {
    a: [7.1, -135.3], b: [8.3, -130.3], ring: [[7.1, -135.3], [8.3, -130.3], [17.8, -132.7], [16.5, -137.6], [13.6, -136.9]],
    eave: 3.4, wall: W, plinth, roof: false,
    openings: [
      { kind: 'win', s: 1.6, w: 1.1, y0: 0.95, h: 1.3, col: '#f2f2ee', cols: 2, rows: 2, frame: { ...stone, w: 0.22, sill: true } },
      { kind: 'door', s: 3.8, w: 0.85, y0: 0.05, h: 2.35, col: '#9aa1a4', fill: 'iron', frame: { ...stone, w: 0.18 } },
    ],
  });
  rangeRoof(cb, h36.F, h36.L, 6.5, h36.g + 3.4, 1.4, 0.35, '#b5654a');
  const h38 = house(cb, {
    a: [5.6, -141.1], b: [7.1, -135.3], ring: [[5.6, -141.1], [7.1, -135.3], [13.6, -136.9], [12.1, -142.7]],
    eave: 3.4, wall: W, plinth, roof: false,
    openings: [
      { kind: 'win', s: 2.4, w: 0.85, y0: 0.95, h: 1.3, col: '#f2f2ee', fill: 'louvres', frame: grey },
      { kind: 'win', s: 4.6, w: 1.0, y0: 0.95, h: 1.3, col: '#f2f2ee', cols: 2, rows: 2, frame: { ...stone, w: 0.22, sill: true } },
    ],
  });
  rangeRoof(cb, h38.F, h38.L, 6.5, h38.g + 3.4, 1.4, 0.35, '#b5654a');
}

const mod: RefModule = { name: 'josebarao-29-38', ids: [282035235, 282035236, 282035237, 286415006, 286402181, 286402182, 286415005], build };
export default mod;
