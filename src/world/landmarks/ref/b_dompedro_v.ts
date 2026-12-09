// Rua Dom Pedro V, from Diogo's photos (Street View 2026-05), on the align.json fronts. Openings in the order the
// photos show them.
//  - 33 (OSM 283131033, south front, s from the west): a long white single storey, a stone corner pilaster, a frieze of
//    grey panels along the parapet: the window with its roller shutter, the grille door, the teal door, a window; a lantern.
//  - 50 (293080323, west front, s from the north): white, two storeys: the white door, the window with its roller
//    shutter; a black iron balcony upstairs.
//  - 48 (283131047): white under a tiled roof with a dormer, grey plinth: the brown louvred window and the carved brown
//    double door in grey frames.
//  - 45 (288484407, south front): four storeys clad in cream tiles, green panels between the windows, roller shutters,
//    the lettering "ALOJAMENTO LOCAL  RECEPÇÃO →" over the ground floor.
//  - 43-A (293080320, east front): a tall blank wall of small grey-green mosaic tiles over a marble plinth.
import * as THREE from 'three';
import { paintMat, rangeRoof, textTex } from './kit';
import type { CB } from './kit';
import type { RefModule } from './index';
import { house, mats, type Opening } from './facade';

const rep = (t: THREE.Texture) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };

function build(cb: CB) {
  const W = mats.plaster('#f6f6f2'), stone = { c: '#d7cfbc', w: 0.16, stone: true }, gr = '#8f9496', grey = { c: gr, w: 0.22 };
  // ---- 33 ----
  const h33 = house(cb, {
    a: [-87.1, 125.3], b: [-78.4, 122.9], ring: [[-87.1, 125.3], [-78.4, 122.9], [-79.2, 119.7], [-84.3, 121.1], [-84.5, 120.4], [-88.1, 121.4]],
    eave: 3.4, parapet: 4.0, wall: W, plinth: { y: 0.45, c: gr }, cornice: '#ecebe6',
    bands: [{ y0: 0, y1: 4.0, c: '#d7cfbc', s0: 0, s1: 0.45 }],
    openings: [
      { kind: 'win', s: 2.5, w: 0.85, y0: 1.0, h: 1.3, col: '#efefea', frame: { ...stone, sill: true }, shutter: 0.85 },
      { kind: 'door', s: 4.0, w: 0.75, y0: 0.05, h: 2.3, col: '#2c2a28', fill: 'bars', frame: stone },
      { kind: 'door', s: 5.6, w: 0.75, y0: 0.05, h: 2.3, col: '#2f6b6a', fill: 'panels', frame: stone },
      { kind: 'win', s: 7.3, w: 0.7, y0: 1.0, h: 1.2, col: '#efefea', cols: 2, rows: 2, frame: { ...stone, sill: true } },
    ],
  });
  for (let s = 0.7; s < h33.L - 0.9; s += 1.6) cb.box(paintMat('#c3c6c4', 0.7, 0), h33.F, s, s + 1.3, -0.01, 0.03, h33.g + 3.45, h33.g + 3.85);
  cb.geo(paintMat('#26282a', 0.5, 0.4), new THREE.BoxGeometry(0.22, 0.36, 0.22), h33.F, 3.2, 0.45, h33.g + 2.9);
  // ---- 50 and 48 (west fronts, s from the north) ----
  const h50 = house(cb, {
    a: [-84.0, 135.9], b: [-83.2, 138.4], ring: [[-84.0, 135.9], [-83.2, 138.4], [-78.4, 137.1], [-79.1, 134.5], [-81.1, 135.0]],
    eave: 6.4, wall: W, plinth: { y: 0.4, c: '#d6d3cb' },
    openings: [
      { kind: 'door', s: 0.75, w: 0.7, y0: 0.05, h: 2.2, col: '#f3f3ef', fill: 'glass', cols: 1, rows: 3, frame: { c: '#ecebe6', w: 0.08 } },
      { kind: 'win', s: 1.95, w: 0.75, y0: 1.0, h: 1.2, col: '#efefea', frame: { c: '#ecebe6', w: 0.08 }, shutter: 0.85 },
      { kind: 'french', s: 1.3, w: 0.9, y0: 3.3, h: 2.1, col: '#efefea', frame: 'none', shutter: 0.6 },
    ],
    balconies: [{ s0: 0.0, s1: 2.6, y: 3.25, d: 0.8, rail: '#1d1e20', edge: '#ecebe6' }],
  });
  void h50;
  const h48 = house(cb, {
    a: [-83.2, 138.4], b: [-82.0, 143.1], ring: [[-83.2, 138.4], [-82.0, 143.1], [-77.1, 141.8], [-78.4, 137.1]],
    eave: 3.3, wall: W, plinth: { y: 0.5, c: gr }, roof: false,
    openings: [
      { kind: 'win', s: 1.2, w: 0.9, y0: 1.0, h: 1.2, col: '#4a2e20', fill: 'louvres', frame: grey },
      { kind: 'door2', s: 3.4, w: 1.0, y0: 0.05, h: 2.35, col: '#3a2a20', fill: 'bars', frame: grey },
    ],
  });
  rangeRoof(cb, h48.F, h48.L, 4.8, h48.g + 3.3, 1.3, 0.35, '#8f5a44');
  cb.box(mats.plaster('#ece0bf'), h48.F, 1.2, 3.4, -3.0, -2.0, h48.g + 3.6, h48.g + 5.0);
  // ---- 45: cream tiles, green panels, the lettering ----
  const creamTiles = new THREE.MeshStandardMaterial({ roughness: 0.4, map: rep(textTex(64, 64, (x) => { x.fillStyle = '#e8dcc0'; x.fillRect(0, 0, 64, 64); x.strokeStyle = '#d2c4a6'; x.lineWidth = 2; x.strokeRect(1, 1, 62, 30); x.strokeRect(1, 33, 62, 30); })) });
  cb.b.setUV(creamTiles, 0.6);
  const ups: Opening[] = [];
  for (const y0 of [3.8, 6.6, 9.4]) for (const s of [1.5, 4.0, 6.5, 9.0, 11.5, 14.0]) ups.push({ kind: 'win', s, w: 1.0, y0, h: 1.3, col: '#efefea', frame: { c: '#f1f0ea', w: 0.08, sill: true }, shutter: 0.5 });
  const h45 = house(cb, {
    a: [-109.7, 130.7], b: [-95.2, 126.8], ring: [[-109.7, 130.7], [-95.2, 126.8], [-98.7, 113.5], [-107.1, 115.8], [-105.6, 121.0], [-107.9, 121.6], [-109.4, 116.3], [-113.5, 117.4], [-111.7, 123.6]],
    eave: 12.1, wall: creamTiles, plinth: { y: 0.4, c: '#d6cfbe', stone: true },
    openings: [
      ...[1.5, 6.5, 11.5].map((s): Opening => ({ kind: 'win', s, w: 1.1, y0: 0.9, h: 1.0, col: '#efefea', frame: { c: '#f1f0ea', w: 0.08 }, shutter: 0.9 })),
      { kind: 'door', s: 9.0, w: 1.0, y0: 0.05, h: 2.3, col: '#c9ccce', fill: 'glass', cols: 1, rows: 2, frame: { c: '#f1f0ea', w: 0.08 } },
      ...ups,
    ],
  });
  for (const s of [2.75, 7.75, 12.75]) cb.box(mats.plaster('#5e8a6a'), h45.F, s - 0.35, s + 0.35, -0.005, 0.01, h45.g + 3.4, h45.g + 12.1);
  cb.plane(textTex(1024, 64, (x) => { x.clearRect(0, 0, 1024, 64); x.fillStyle = '#6a5a48'; x.font = 'bold italic 44px serif'; x.fillText('ALOJAMENTO LOCAL   RECEPÇÃO  ➜', 30, 48); }), h45.F, 7.5, 0.03, h45.g + 2.85, 13.0, 0.8, { transparent: true });
  // ---- 43-A: the blank mosaic wall (east front, s from the south) ----
  const mosaic = new THREE.MeshStandardMaterial({ roughness: 0.35, map: rep(textTex(64, 64, (x) => { for (let i = 0; i < 16; i++) for (let j = 0; j < 16; j++) { x.fillStyle = ['#5a6c62', '#6b7d72', '#4f6058', '#748a7c'][(i * 7 + j * 3) % 4]; x.fillRect(i * 4, j * 4, 3.4, 3.4); } })) });
  cb.b.setUV(mosaic, 0.3);
  house(cb, {
    a: [-91.3, 139.1], b: [-92.3, 135.4], ring: [[-91.3, 139.1], [-92.3, 135.4], [-95.1, 136.2], [-94.1, 139.8]],
    eave: 11.0, wall: mosaic, plinth: { y: 0.8, c: '#8e9599', stone: true }, openings: [],
  });
}

const mod: RefModule = { name: 'dompedro-v', ids: [283131033, 293080323, 283131047, 288484407, 293080320], build };
export default mod;
