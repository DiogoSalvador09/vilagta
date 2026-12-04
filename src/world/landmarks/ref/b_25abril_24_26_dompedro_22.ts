// Rua 25 de Abril 24 / 26, Rua Doutor António Passos 20, Rua Dom Pedro V 22, Rua Almirante Cândido dos Reis 22 and the
// Jacinto José de Andrade prédios w377497684 / w377497685, from Diogo's photos (Street View 2026-05 / 2024-09), on the
// align.json fronts. Openings in the order the photos show them.
//  - 25 de Abril 24 (289693846), south front (s from the west): a modern yellow house: portholes, the dark grey door,
//    big dark grey roller windows.
//  - 25 de Abril 26 (289693847): white single storey under a tiled roof, stained: a window in a grey frame, the door.
//  - António Passos 20 (289693849), west front: a building site: a raw concrete shell behind a fence hung with blue
//    netting.
//  - Dom Pedro V 22 (289698511), west front (s from the north): white, two storeys, grey strips and a dark grey plinth:
//    roller windows, the glazed white door; a balcony with a white lattice front; a green garage door in a pink frame.
//  - Cândido 22 (285193138), west front (s from the north): an ochre ground floor with a recessed door, a glass balcony
//    above.
//  - w377497684: under works, wrapped in green netting on scaffolding.
//  - w377497685, west front (s from the north): white with light-blue frames: a window, the door; balconettes upstairs.
import * as THREE from 'three';
import { paintMat, rangeRoof } from './kit';
import type { CB } from './kit';
import type { RefModule } from './index';
import { house, mats, type Opening } from './facade';

function build(cb: CB) {
  const W = mats.plaster('#f6f6f2'), gr = '#8f9496', wf = { c: '#ecebe6', w: 0.08 };
  const dark = '#4a4f52';
  const porthole = (F: Parameters<typeof cb.box>[1], g: number, s: number, y: number) => {
    cb.geo(paintMat('#f3f2ee', 0.6, 0), new THREE.TorusGeometry(0.28, 0.05, 6, 20), F, s, 0.02, g + y);
    cb.geo(new THREE.MeshStandardMaterial({ color: '#2c3034', roughness: 0.2, metalness: 0.3 }), new THREE.CircleGeometry(0.26, 20), F, s, 0.0, g + y);
  };
  // ---- 25 de Abril 24 (south front, s from the west) ----
  const h24 = house(cb, {
    a: [-73.9, 248.8], b: [-69.4, 247.6], ring: [[-73.9, 248.8], [-69.4, 247.6], [-70.1, 244.8], [-70.9, 241.7], [-71.4, 241.8], [-74.3, 242.5], [-74.1, 243.4], [-75.2, 243.7], [-75.0, 244.4]],
    eave: 9.0, wall: mats.plaster('#e8c450'), plinth: { y: 0.2, c: '#c9a840' },
    openings: [
      { kind: 'door', s: 2.2, w: 0.9, y0: 0.05, h: 2.5, col: dark, fill: 'panels', frame: { c: dark, w: 0.04 } },
      { kind: 'win', s: 3.8, w: 1.4, y0: 0.9, h: 1.4, col: dark, fill: 'louvres', frame: { c: dark, w: 0.04 } },
      { kind: 'win', s: 2.2, w: 0.8, y0: 3.8, h: 2.2, col: dark, fill: 'louvres', frame: { c: dark, w: 0.04 } },
      { kind: 'win', s: 3.8, w: 1.4, y0: 4.2, h: 1.6, col: dark, fill: 'louvres', frame: { c: dark, w: 0.04 } },
    ],
  });
  porthole(h24.F, h24.g, 1.0, 1.6); porthole(h24.F, h24.g, 1.0, 5.0);
  // ---- 25 de Abril 26 (south front, s from the west) ----
  const h26 = house(cb, {
    a: [-78.5, 250.0], b: [-73.9, 248.8], ring: [[-78.5, 250.0], [-73.9, 248.8], [-75.0, 244.4], [-76.0, 244.6], [-76.2, 244.0], [-77.2, 244.2], [-77.5, 243.3], [-79.8, 243.9], [-80.1, 244.0], [-80.0, 244.5]],
    eave: 3.1, wall: mats.weathered('#f0eee8'), wallUV: 2.5, plinth: { y: 0.3, c: '#d8c8c0' }, roof: false,
    openings: [
      { kind: 'win', s: 0.9, w: 0.8, y0: 1.0, h: 1.2, col: '#c86a70', fill: 'panels', frame: { c: '#c4c8ca', w: 0.16 } },
      { kind: 'door', s: 3.6, w: 0.75, y0: 0.05, h: 2.2, col: '#f3f3ef', fill: 'panels', frame: wf },
    ],
  });
  rangeRoof(cb, h26.F, h26.L, 5.0, h26.g + 3.1, 1.4, 0.3, '#b5654a');
  // ---- António Passos 20: building site (west front, s from the north) ----
  const h20 = house(cb, {
    a: [-88.3, 240.4], b: [-86.7, 246.3], ring: [[-88.3, 240.4], [-86.7, 246.3], [-80.0, 244.5], [-80.1, 244.0], [-79.8, 243.9], [-80.3, 241.8], [-81.2, 242.0], [-82.1, 238.7]],
    eave: 6.0, wall: mats.weathered('#c9c6be'), wallUV: 3, plinth: { y: 0.1, c: '#a9a6a0' },
    openings: [1.8, 4.4].flatMap((s) => [0.4, 3.4].map((y0): Opening => ({ kind: 'win', s, w: 1.6, y0, h: 2.2, col: '#3a3c3e', fill: 'panels', frame: 'none' }))),
  });
  const net = new THREE.MeshStandardMaterial({ color: '#2a5fc0', transparent: true, opacity: 0.8, side: THREE.DoubleSide, depthWrite: false, roughness: 0.8 });
  cb.box(net, h20.F, 0, h20.L, 1.18, 1.22, h20.g, h20.g + 2.1);
  cb.solid(h20.F, 0, h20.L, 1.1, 1.3, h20.g, h20.g + 2.1);
  // ---- Dom Pedro V 22 (west front, s from the north) ----
  const h22 = house(cb, {
    a: [-52.6, 251.0], b: [-50.1, 259.9], ring: [[-52.6, 251.0], [-50.1, 259.9], [-40.3, 257.3], [-42.7, 248.3]],
    eave: 6.6, wall: W, plinth: { y: 0.5, c: '#5f6467', stone: true },
    bands: [{ y0: 0, y1: 6.6, c: '#c4c8ca', s0: 2.4, s1: 2.6 }, { y0: 0, y1: 6.6, c: '#c4c8ca', s0: 7.6, s1: 7.8 }],
    openings: [
      { kind: 'win', s: 3.6, w: 1.0, y0: 1.0, h: 1.0, col: '#efefea', frame: { c: '#d8d8d4', w: 0.08 }, shutter: 0.95 },
      { kind: 'door', s: 5.2, w: 0.8, y0: 0.05, h: 2.3, col: '#f3f3ef', fill: 'glass', cols: 1, rows: 3, frame: wf },
      { kind: 'win', s: 6.8, w: 1.0, y0: 1.0, h: 1.0, col: '#efefea', frame: { c: '#d8d8d4', w: 0.08 }, shutter: 0.95 },
      { kind: 'door2', s: 8.6, w: 1.4, y0: 0.05, h: 2.3, col: '#2f7a4a', fill: 'panels', frame: { c: '#e8a898', w: 0.16 } },
      ...[3.6, 5.2, 6.8].map((s): Opening => ({ kind: 'win', s, w: 0.9, y0: 4.0, h: 1.1, col: '#efefea', frame: wf, shutter: 0.8 })),
    ],
    balconies: [{ s0: 4.4, s1: 6.0, y: 3.3, d: 0.8, rail: '#f2f2ee', edge: '#ecebe6', front: '#f2f2ee', solid: 0.9 }],
  });
  void h22;
  // ---- Cândido 22 (west front, s from the north) ----
  house(cb, {
    a: [-19.7, 255.3], b: [-18.4, 259.8], ring: [[-19.7, 255.3], [-18.4, 259.8], [-12.6, 258.3], [-7.8, 257.0], [-9.0, 252.5], [-10.3, 252.8]],
    eave: 9.4, wall: W, base: { y: 3.0, m: mats.plaster('#e8a84a') }, plinth: { y: 0.4, c: '#c9883a' },
    openings: [
      { kind: 'door', s: 1.5, w: 0.9, y0: 0.05, h: 2.4, col: '#f3f3ef', fill: 'glass', cols: 1, rows: 2, frame: { c: '#e8a84a', w: 0.3 } },
      { kind: 'win', s: 3.4, w: 1.1, y0: 1.0, h: 1.2, col: '#efefea', frame: wf, shutter: 0.6 },
      ...[1.5, 3.4].flatMap((s) => [3.4, 6.2].map((y0): Opening => ({ kind: 'french', s, w: 1.1, y0, h: 2.0, col: '#efefea', frame: { c: '#3a3c3e', w: 0.06 } }))),
    ],
    balconies: [3.3, 6.1].map((y) => ({ s0: 0.3, s1: 4.4, y, d: 0.9, rail: '#c9d8e0', edge: '#ecebe6', glass: true })),
  });
  // ---- Jacinto prédios (west fronts, s from the north) ----
  const h684 = house(cb, {
    a: [-130.1, 220.1], b: [-128.6, 225.7], ring: [[-130.1, 220.1], [-128.6, 225.7], [-115.7, 222.4], [-117.2, 216.8]],
    eave: 7.0, wall: mats.weathered('#c9c6be'), wallUV: 3, plinth: { y: 0.1, c: '#a9a6a0' }, openings: [],
  });
  const green = new THREE.MeshStandardMaterial({ color: '#2f5a3b', transparent: true, opacity: 0.8, side: THREE.DoubleSide, depthWrite: false, roughness: 0.8 });
  cb.box(green, h684.F, -0.2, h684.L + 0.2, 0.7, 0.75, h684.g, h684.g + 7.4);
  for (let s = 0; s <= h684.L; s += 1.5) cb.box(paintMat('#7a7d80', 0.5, 0.6), h684.F, s - 0.03, s + 0.03, 0.6, 0.66, h684.g, h684.g + 7.4);
  house(cb, {
    a: [-128.6, 225.7], b: [-127.2, 230.7], ring: [[-128.6, 225.7], [-127.2, 230.7], [-113.5, 227.1], [-114.9, 222.2], [-115.7, 222.4]],
    eave: 6.6, wall: W, plinth: { y: 0.4, c: '#8fb0c8' },
    openings: [
      { kind: 'win', s: 1.5, w: 1.0, y0: 1.0, h: 1.2, col: '#efefea', cols: 2, rows: 1, frame: { c: '#8fb0c8', w: 0.14 } },
      { kind: 'door', s: 3.3, w: 0.75, y0: 0.05, h: 2.3, col: '#f3f3ef', fill: 'panels', frame: { c: '#8fb0c8', w: 0.12 } },
      ...[1.5, 3.4].map((s): Opening => ({ kind: 'win', s, w: 1.0, y0: 3.9, h: 1.2, col: '#efefea', frame: wf, shutter: 0.8 })),
    ],
    balconies: [1.5, 3.4].map((s) => ({ s0: s - 0.65, s1: s + 0.65, y: 3.8, d: 0.35, rail: '#f2f2ee', edge: '#ecebe6' })),
  });
  void gr;
}

const mod: RefModule = { name: '25abril-24-26-dompedro-22', ids: [289693846, 289693847, 289693849, 289698511, 285193138, 377497684, 377497685], build };
export default mod;
