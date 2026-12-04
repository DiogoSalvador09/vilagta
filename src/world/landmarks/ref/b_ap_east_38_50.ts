// Rua Dr. António Passos, east side, nº 50 down to nº 38, from Diogo's photos (Street View 2026-05), on the align.json
// fronts. Openings in the order the photos show them (north -> south along each front).
//  - 50 (OSM 294792778): dark green small-mosaic tiles, a dark stone plinth, a window behind a white grille, an AC unit.
//  - 48 (289693826): light blue; a window with its roller shutter, the grey door, the white meter cabinet.
//  - 46 (289693827): white over a beige base, a zigzag dentil parapet; the grey ribbed door, the white door of "Casa das
//    Bonecas" with its sign, a window in a beige frame.
//  - 44 (289693828): pale yellow, a brown plinth, brown surrounds and a brown band under the dentil parapet; the white
//    grille door, the window with its green roller shutter.
//  - 42 (289693829): white, two storeys: the green panelled door, a window with green louvred shutters; upstairs a
//    green French window on a bellied iron balcony and green-shuttered windows.
//  - 40 (289693830): yellow, two storeys over a white plinth: the grey aluminium door "112", grey-shuttered windows.
//  - 38 (289693831): white single storey: the green door, a green louvred window.
import * as THREE from 'three';
import { type P, paintMat } from './kit';
import type { CB, Fr } from './kit';
import type { RefModule } from './index';
import { house, mats } from './facade';

/** The zigzag dentil cresting along a parapet top (white triangles). */
function dentils(cb: CB, F: Fr, L: number, y: number, col = '#f4f3ee') {
  const m = paintMat(col, 0.7, 0), g = new THREE.BoxGeometry(0.2, 0.2, 0.16).rotateZ(Math.PI / 4);
  for (let s = 0.15; s < L - 0.1; s += 0.3) cb.geo(m, g, F, s, -0.1, y);
}

function build(cb: CB) {
  const white = mats.plaster('#f6f5f1'), grey = '#a9adb0', green = '#2f6a4a';
  // ---- 50 ----
  house(cb, {
    a: [-114.2, 147.8], b: [-113.3, 151.4], ring: [[-114.2, 147.8], [-113.3, 151.4], [-109.5, 150.3], [-110.5, 146.8]],
    eave: 12.2, wall: mats.tiles('#3b5a36', 0.05), wallUV: 0.05, plinth: { y: 0.9, c: '#3c4441', stone: true },
    openings: [{ kind: 'win', s: 2.0, w: 1.0, y0: 1.3, h: 0.9, col: '#efefea', fill: 'iron', frame: { c: '#e8e8e3', w: 0.06 } }],
  });
  // ---- 48 ----
  const h48 = house(cb, {
    a: [-112.8, 153.0], b: [-111.2, 158.9], ring: [[-112.8, 153.0], [-111.2, 158.9], [-101.7, 156.2], [-101.8, 149.9]],
    eave: 6.3, wall: mats.plaster('#bcd4e8'), plinth: { y: 0.3, c: '#a8bccd' },
    openings: [
      { kind: 'win', s: 2.6, w: 0.9, y0: 0.95, h: 1.25, col: '#eeeee9', frame: { c: '#f1f1ec', w: 0.09, sill: true }, shutter: 0.95 },
      { kind: 'door', s: 4.5, w: 0.95, y0: 0.05, h: 2.25, col: grey, fill: 'panels', frame: 'none' },
      { kind: 'win', s: 2.6, w: 0.9, y0: 4.0, h: 1.2, col: '#eeeee9', frame: { c: '#f1f1ec', w: 0.09, sill: true }, shutter: 0.8 },
    ],
  });
  cb.box(paintMat('#f2f2ee', 0.6, 0), h48.F, 5.35, 5.95, -0.01, 0.06, h48.g + 0.55, h48.g + 1.45);
  // ---- 46 ----
  const h46 = house(cb, {
    a: [-111.2, 158.9], b: [-109.8, 164.0], ring: [[-111.2, 158.9], [-109.8, 164.0], [-100.3, 161.4], [-101.7, 156.2]],
    eave: 3.2, parapet: 3.75, wall: white, base: { y: 1.05, m: mats.plaster('#e8d6b4') },
    bands: [{ y0: 3.05, y1: 3.16, c: '#d9b57a' }],
    openings: [
      { kind: 'door', s: 0.75, w: 0.95, y0: 0.05, h: 2.25, col: '#b7babb', fill: 'louvres', frame: 'none' },
      { kind: 'door', s: 2.6, w: 0.95, y0: 0.05, h: 2.25, col: '#f4f4f1', fill: 'panels', frame: { c: '#e6d6b6', w: 0.12 } },
      { kind: 'win', s: 4.3, w: 0.8, y0: 1.0, h: 1.15, col: '#f2f2ee', frame: { c: '#e6d6b6', w: 0.12, sill: true }, shutter: 0.3 },
    ],
  });
  dentils(cb, h46.F, h46.L, h46.g + 3.85);
  cb.plane(paintMat('#2c2b29', 0.6, 0), h46.F, 2.6, 0.02, h46.g + 2.55, 0.8, 0.16);
  // ---- 44 ----
  const brown = '#8a4a34';
  const h44 = house(cb, {
    a: [-109.8, 164.0], b: [-108.4, 168.8], ring: [[-109.8, 164.0], [-108.4, 168.8], [-99.0, 166.2], [-100.3, 161.4]],
    eave: 3.2, parapet: 3.75, wall: mats.plaster('#f2dfb0'), plinth: { y: 0.55, c: brown },
    bands: [{ y0: 2.95, y1: 3.12, c: brown }],
    openings: [
      { kind: 'door', s: 1.5, w: 0.9, y0: 0.05, h: 2.2, col: '#f1f1ed', fill: 'glass', cols: 2, rows: 4, frame: { c: brown, w: 0.14 } },
      { kind: 'win', s: 3.6, w: 1.2, y0: 0.95, h: 1.25, col: '#2f6a4a', frame: { c: brown, w: 0.14, sill: true }, shutter: 1.0, fill: 'alu' },
    ],
  });
  dentils(cb, h44.F, h44.L, h44.g + 3.85, '#f2dfb0');
  // ---- 42 ----
  house(cb, {
    a: [-108.4, 168.8], b: [-107.0, 174.0], ring: [[-108.4, 168.8], [-107.0, 174.0], [-99.9, 172.0], [-96.3, 171.0], [-97.6, 165.9], [-99.0, 166.2]],
    eave: 7.6, wall: white, plinth: { y: 0.45, c: '#e3e0d6' }, cornice: '#f1f0ea',
    openings: [
      { kind: 'door', s: 1.7, w: 0.95, y0: 0.05, h: 2.3, col: green, fill: 'panels', frame: { c: '#e7e4da', w: 0.1 } },
      { kind: 'win', s: 3.8, w: 1.1, y0: 0.95, h: 1.3, col: green, fill: 'louvres', frame: { c: '#e7e4da', w: 0.1, sill: true } },
      { kind: 'french', s: 1.9, w: 1.0, y0: 3.45, h: 2.15, col: green, fill: 'louvres', frame: 'none' },
      { kind: 'win', s: 4.0, w: 0.95, y0: 4.1, h: 1.35, col: green, fill: 'louvres', frame: { c: '#e7e4da', w: 0.1, sill: true } },
    ],
    balconies: [{ s0: 1.05, s1: 2.75, y: 3.45, d: 0.5, rail: '#26382e' }],
  });
  // ---- 40 ----
  house(cb, {
    a: [-107.0, 174.0], b: [-105.8, 178.2], ring: [[-107.0, 174.0], [-105.8, 178.2], [-98.7, 176.2], [-99.9, 172.0]],
    eave: 6.4, wall: mats.plaster('#f2c766'), plinth: { y: 0.5, c: '#efeee8' }, cornice: '#f1f0ea',
    openings: [
      { kind: 'door', s: 1.5, w: 0.95, y0: 0.05, h: 2.3, col: grey, fill: 'panels', frame: { c: '#f1f0ea', w: 0.12 } },
      { kind: 'win', s: 3.4, w: 0.9, y0: 0.95, h: 1.3, col: '#9a9ea1', fill: 'louvres', frame: { c: '#f1f0ea', w: 0.12, sill: true } },
      { kind: 'win', s: 1.5, w: 0.9, y0: 3.8, h: 1.3, col: '#9a9ea1', fill: 'louvres', frame: { c: '#f1f0ea', w: 0.12, sill: true } },
      { kind: 'win', s: 3.4, w: 0.9, y0: 3.8, h: 1.3, col: '#9a9ea1', fill: 'louvres', frame: { c: '#f1f0ea', w: 0.12, sill: true } },
    ],
  });
  // ---- 38 ----
  const p38: P[] = [[-105.8, 178.2], [-104.4, 183.2], [-94.6, 180.4], [-95.9, 175.5]];
  house(cb, {
    a: p38[0], b: p38[1], ring: p38, eave: 3.6, parapet: 4.1, wall: white, plinth: { y: 0.45, c: '#e1ded4' },
    openings: [
      { kind: 'door', s: 1.6, w: 0.9, y0: 0.05, h: 2.25, col: green, fill: 'panels', frame: { c: '#e7e4da', w: 0.1 } },
      { kind: 'win', s: 3.5, w: 0.8, y0: 0.95, h: 1.25, col: green, fill: 'louvres', frame: { c: '#e7e4da', w: 0.1, sill: true } },
    ],
  });
}

const mod: RefModule = { name: 'ap-east-38-50', ids: [294792778, 289693826, 289693827, 289693828, 289693829, 289693830, 289693831], build };
export default mod;
