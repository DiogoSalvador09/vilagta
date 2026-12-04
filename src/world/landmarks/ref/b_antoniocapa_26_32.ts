// Rua António Capa 26 - 32 and 27, and Rua Dr. Sousa Martins 96, from Diogo's photos (Street View 2026-05), on the
// align.json fronts. Openings in the order the photos show them.
//  - 26 (OSM 282035226), the GNR post, west front (s from the north): pink over a cream stone base, white-framed
//    windows with roller shutters, a lantern, the blue-and-white azulejo plaque, the grey grille door.
//  - 28 (282035225): white, stone frames: the brown door, the window; French windows on iron balconettes upstairs.
//  - 30 (282035223, with the sliver 294796866 in its front): white, two storeys, stone frames: two brown doors, a
//    window, the big brown grille door; windows and a white iron balcony upstairs.
//  - 27 (282061295), east front (s from the south): weathered white over a black plinth: the narrow green door, the
//    window, the green double door, all in stone frames.
//  - Sousa Martins 96 (282061293), west front (s from the north): white, two storeys: roller-shutter windows, the brown
//    door, the louvred window, the orange door, a lantern; upstairs windows and a grid of little square windows.
import * as THREE from 'three';
import { paintMat, textTex } from './kit';
import type { CB } from './kit';
import type { RefModule } from './index';
import { house, mats, type Opening } from './facade';

function build(cb: CB) {
  const W = mats.plaster('#f6f6f2'), stone = { c: '#d8cfba', w: 0.15, stone: true }, br = '#5a3826';
  const rs = (s: number, y0: number, w = 0.85): Opening => ({ kind: 'win', s, w, y0, h: 1.2, col: '#efefea', frame: { ...stone, sill: true }, shutter: 0.6 });
  // ---- 26: the GNR post ----
  const h26 = house(cb, {
    a: [-55.5, -112.8], b: [-52.8, -102.7], ring: [[-55.5, -112.8], [-52.8, -102.7], [-45.8, -104.5], [-48.5, -114.7]],
    eave: 7.0, wall: mats.plaster('#e3a7a2'), base: { y: 1.0, m: mats.stone('#e6dcc4') }, cornice: '#efe9dc',
    openings: [
      rs(2.0, 1.2, 1.0), rs(4.8, 1.2, 1.0),
      { kind: 'door', s: 8.6, w: 0.9, y0: 0.05, h: 2.4, col: '#bfc3c4', fill: 'glass', cols: 2, rows: 5, frame: stone },
      rs(2.0, 4.2, 1.0), rs(4.8, 4.2, 1.0), rs(7.6, 4.2, 1.0),
    ],
  });
  cb.plane(textTex(128, 64, (x) => { x.fillStyle = '#f3f2ec'; x.fillRect(0, 0, 128, 64); x.strokeStyle = '#2a5aa0'; x.lineWidth = 4; x.strokeRect(3, 3, 122, 58); x.fillStyle = '#2a5aa0'; x.font = 'bold 15px serif'; x.fillText('LARGO ANTÓNIO', 6, 28); x.fillText('ALEIXO', 36, 48); }), h26.F, 6.5, 0.02, h26.g + 2.6, 0.7, 0.35);
  cb.geo(paintMat('#26282a', 0.5, 0.4), new THREE.BoxGeometry(0.22, 0.36, 0.22), h26.F, 3.3, 0.45, h26.g + 2.9);
  // ---- 28 ----
  house(cb, {
    a: [-56.9, -117.7], b: [-55.5, -112.8], ring: [[-56.9, -117.7], [-55.5, -112.8], [-48.5, -114.7], [-46.8, -115.1], [-47.6, -118.4], [-48.6, -118.1], [-49.1, -119.8]],
    eave: 8.1, wall: W, plinth: { y: 0.4, c: '#d6d3cb' },
    openings: [
      { kind: 'door', s: 1.5, w: 0.8, y0: 0.05, h: 2.35, col: br, fill: 'glass', cols: 2, rows: 3, frame: stone },
      { kind: 'win', s: 3.4, w: 0.85, y0: 1.0, h: 1.3, col: '#efefea', cols: 2, rows: 2, frame: { ...stone, sill: true } },
      { kind: 'french', s: 1.5, w: 0.85, y0: 3.6, h: 2.0, col: '#efefea', cols: 2, rows: 3, frame: stone },
      { kind: 'french', s: 3.4, w: 0.85, y0: 3.6, h: 2.0, col: '#efefea', cols: 2, rows: 3, frame: stone },
    ],
    balconies: [{ s0: 1.0, s1: 2.0, y: 3.6, d: 0.35, rail: '#1d1e20', edge: '#e6dcc4' }, { s0: 2.9, s1: 3.9, y: 3.6, d: 0.35, rail: '#1d1e20', edge: '#e6dcc4' }],
  });
  // ---- 30 ----
  house(cb, {
    a: [-58.9, -125.0], b: [-56.9, -117.7], ring: [[-58.9, -125.0], [-56.9, -117.7], [-49.1, -119.8], [-47.1, -120.4], [-49.0, -127.7], [-51.5, -127.0]],
    eave: 7.3, wall: W, plinth: { y: 0.4, c: '#d6d3cb' },
    openings: [
      { kind: 'door', s: 0.8, w: 0.8, y0: 0.05, h: 2.3, col: br, fill: 'glass', cols: 2, rows: 3, frame: stone },
      { kind: 'win', s: 2.4, w: 0.85, y0: 1.0, h: 1.3, col: br, cols: 2, rows: 2, frame: { ...stone, sill: true } },
      { kind: 'door', s: 3.9, w: 0.85, y0: 0.05, h: 2.35, col: br, fill: 'glass', cols: 2, rows: 3, frame: stone },
      { kind: 'door2', s: 5.9, w: 1.25, y0: 0.05, h: 2.6, col: '#4a2e20', fill: 'glass', cols: 4, rows: 6, frame: stone },
      ...[0.8, 2.4, 3.9].map((s): Opening => ({ kind: 'win', s, w: 0.8, y0: 4.0, h: 1.3, col: br, cols: 2, rows: 2, frame: { ...stone, sill: true } })),
      { kind: 'french', s: 5.9, w: 1.0, y0: 3.6, h: 2.1, col: '#efefea', cols: 2, rows: 3, frame: stone },
    ],
    balconies: [{ s0: 5.1, s1: 6.8, y: 3.6, d: 0.55, rail: '#f2f2ee', edge: '#e6dcc4' }],
  });
  // ---- 27 (east front, s from the south) ----
  house(cb, {
    a: [-61.5, -102.9], b: [-63.3, -109.7], ring: [[-61.5, -102.9], [-63.3, -109.7], [-70.7, -107.7], [-69.8, -104.4], [-68.9, -101.0]],
    eave: 4.6, parapet: 5.0, wall: mats.weathered('#f3f1ea'), wallUV: 3, plinth: { y: 0.6, c: '#2d2c2a' },
    openings: [
      { kind: 'door', s: 1.0, w: 0.7, y0: 0.05, h: 2.4, col: '#6c8a3a', fill: 'panels', frame: stone },
      { kind: 'win', s: 3.0, w: 0.8, y0: 1.0, h: 1.3, col: '#efefea', cols: 2, rows: 2, frame: { ...stone, sill: true } },
      { kind: 'door2', s: 5.4, w: 1.3, y0: 0.05, h: 2.7, col: '#2c5a3c', fill: 'panels', frame: { ...stone, w: 0.2 } },
    ],
  });
  // ---- Sousa Martins 96 (west front, s from the north) ----
  const ring96: [number, number][] = [[-85.5, -106.5], [-80.6, -88.3], [-71.8, -90.6], [-73.0, -94.9], [-71.3, -95.4], [-70.7, -95.5], [-72.0, -100.1], [-73.1, -104.6], [-75.0, -104.1], [-76.3, -109.0], [-76.9, -108.8]];
  const plain = { c: '#ecebe6', w: 0.1, sill: true };
  const h96 = house(cb, {
    a: ring96[0], b: ring96[1], ring: ring96, eave: 7.0, wall: W, plinth: { y: 0.4, c: '#d6d3cb' },
    openings: [
      { kind: 'win', s: 2.0, w: 0.8, y0: 1.0, h: 1.1, col: '#efefea', frame: plain, shutter: 0.75 },
      { kind: 'win', s: 4.0, w: 0.8, y0: 1.0, h: 1.1, col: '#efefea', frame: plain, shutter: 0.75 },
      { kind: 'win', s: 5.2, w: 0.6, y0: 1.0, h: 1.1, col: '#efefea', cols: 2, rows: 2, frame: plain },
      { kind: 'door', s: 8.0, w: 0.85, y0: 0.05, h: 2.3, col: br, fill: 'glass', cols: 2, rows: 3, frame: { c: '#ecebe6', w: 0.1 } },
      { kind: 'win', s: 10.5, w: 1.0, y0: 1.0, h: 1.1, col: '#efefea', fill: 'louvres', frame: plain },
      { kind: 'door', s: 12.5, w: 0.75, y0: 0.05, h: 2.2, col: '#d5875a', fill: 'panels', frame: { c: '#ecebe6', w: 0.1 } },
      { kind: 'win', s: 13.6, w: 0.6, y0: 1.0, h: 1.1, col: '#efefea', cols: 2, rows: 2, frame: plain },
      { kind: 'win', s: 4.6, w: 1.4, y0: 3.9, h: 1.2, col: '#efefea', frame: plain, shutter: 0.6 },
      { kind: 'win', s: 10.4, w: 1.0, y0: 3.9, h: 1.2, col: '#efefea', frame: plain, shutter: 0.6 },
      { kind: 'win', s: 13.6, w: 0.9, y0: 3.9, h: 1.2, col: '#efefea', frame: plain, shutter: 0.6 },
    ],
  });
  for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) cb.box(paintMat('#2f3a42', 0.15, 0.4), h96.F, 7.0 + i * 0.4, 7.3 + i * 0.4, -0.05, -0.04, h96.g + 4.1 + j * 0.45, h96.g + 4.4 + j * 0.45);
  cb.geo(paintMat('#26282a', 0.5, 0.4), new THREE.BoxGeometry(0.22, 0.36, 0.22), h96.F, 1.2, 0.45, h96.g + 3.2);
}

const mod: RefModule = { name: 'antoniocapa-26-32', ids: [282035226, 282035225, 282035223, 294796866, 282061295, 282061293], build };
export default mod;
